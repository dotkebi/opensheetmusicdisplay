import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { Instrument } from "../../../src/MusicalScore/Instrument";
import { Note } from "../../../src/MusicalScore/VoiceData/Note";
import { Staff } from "../../../src/MusicalScore/VoiceData/Staff";

/**
 * Parts whose <staves> changes during the piece (see StaffCountChanges): an ossia over the cello for one measure
 * (Saint-Saëns, Cello Concerto No. 1, m522-526), a cut version under the piano (Wieniawski, Violin Concerto No. 2 I, m242-245)
 * and one of the violin's rests (the same, violin part m239). Same as osmd-dart test/staff_count_changes_test.dart.
 */
describe("Parts whose number of staves changes", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    async function render(file: string): Promise<void> {
        container = TestUtils.getDivElement(document);
        container.style.width = "1000px";
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore(file));
        osmd.render();
    }
    afterEach(() => {
        osmd.clear();
        container.remove();
    });
    function notes(staff: Staff): Note[] {
        return [...new Set(staff.Voices)].flatMap(voice => voice.VoiceEntries).flatMap(entry => entry.Notes)
            .filter(note => note.ParentStaff === staff && !note.isRest());
    }
    function pitches(staff: Staff): string {
        return notes(staff).map(note => note.Pitch.ToStringShort(3)).join(" ");
    }
    /** the staves (index in the sheet) drawn with each measure, by measure number */
    function drawnStaves(): Map<number, number[]> {
        const staves: Map<number, number[]> = new Map();
        for (const system of osmd.GraphicSheet.MusicPages.flatMap((page): MusicSystem[] => page.MusicSystems)) {
            for (const line of system.StaffLines as StaffLine[]) {
                for (const measure of line.Measures.filter(m => m.parentSourceMeasure)) {
                    const before: number[] = staves.get(measure.MeasureNumber) ?? [];
                    staves.set(measure.MeasureNumber, [...before, line.ParentStaff.idInMusicSheet]);
                }
            }
        }
        return staves;
    }

    it("draws each staff's notes on a staff of their own, only where the part has it", async () => {
        await render("test_staff_count_changes.musicxml");
        const [cello, piano]: Instrument[] = osmd.Sheet.Instruments;
        // the smaller staff above is the added one: the part goes on in the staff under it
        expect(cello.Staves.map(pitches)).to.deep.equal(["E4", "C3 D3 E3"]);
        expect(piano.Staves.map(pitches)).to.deep.equal(["C5 D5 F5", "C3 D3 F3", "E5", "E3"]);
        const drawn: Map<number, number[]> = drawnStaves();
        expect(drawn.get(1)).to.deep.equal([1, 2, 3]);
        expect(drawn.get(2)).to.deep.equal([0, 1, 2, 3, 4, 5]);
        expect(drawn.get(3)).to.deep.equal([1, 2, 3]);
        expect(cello.StavesAtStart).to.deep.equal([cello.Staves[1]]);
        expect(piano.StavesAtStart).to.deep.equal(piano.Staves.slice(0, 2));
    });

    it("doesn't play a staff with the staff type ossia", async () => {
        await render("test_staff_count_changes.musicxml");
        const piano: Instrument = osmd.Sheet.Instruments[1];
        expect(piano.Staves.map(staff => notes(staff).every(note => note.IsPlaybackCueNote))).to.deep.equal([false, false, true, true]);
    });

    it("divides a multiple rest where the staves change", async () => {
        await render("test_staff_count_changes_multirest.musicxml");
        expect(osmd.Sheet.SourceMeasures.map(measure => measure.multipleRestMeasures ?? 0))
            .to.deep.equal([0, 3, 0, 0, 5, 0, 0, 0, 0, 0]);
        const drawn: Map<number, number[]> = drawnStaves();
        expect(drawn.get(2)).to.deep.equal([0, 1]);
        expect(drawn.get(5)).to.deep.equal([0]);
    });

    it("leaves the document as it is", async () => {
        const score: Document = TestUtils.getScore("test_staff_count_changes.musicxml");
        const before: string = new XMLSerializer().serializeToString(score);
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(score);
        expect(new XMLSerializer().serializeToString(score)).to.equal(before);
    });
});
