import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";

/**
 * The last note of a measure doesn't go onto the dots of its end repeat: their room in the measure's width went to the notes
 * (Mendelssohn, Auf Flügeln des Gesanges Op.34 No.2, piano part m26: a 16th note's head on the dots).
 *
 * Fixture test_repeat_end_dots_last_note.musicxml (synthetic, 2/4): 16th notes ending on an A4, between the dots, before a
 * normal barline (m1) and before end repeats (m2, m3 and m4; m3 and m4 start with a repeat, so m2 and m3 end with :||:).
 */
describe("The last note before an end repeat", () => {
    let container: HTMLElement;

    beforeEach(() => {
        container = TestUtils.getDivElement(document);
    });
    afterEach(() => {
        document.body.removeChild(container);
    });

    for (const width of [700, 1000, 1600]) {
        it(`keeps clear of the repeat dots at ${width}px`, async () => {
            container.style.width = `${width}px`;
            const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
            await osmd.load(TestUtils.getScore("test_repeat_end_dots_last_note.musicxml"));
            osmd.render();

            const gaps: number[] = [];
            for (const system of osmd.GraphicSheet.MusicPages[0].MusicSystems) {
                for (const measure of system.StaffLines[0].Measures as VexFlowMeasure[]) {
                    const stave: any = measure.getVFStave();
                    const heads: any[] = measure.staffEntries.flatMap(entry =>
                        entry.graphicalVoiceEntries.flatMap(voiceEntry => (voiceEntry as any).vfStaveNote.note_heads));
                    const right: number = Math.max(...heads.map(head => head.getAbsoluteX() + head.getWidth()));
                    gaps.push(stave.getX() + stave.getWidth() - right);
                }
            }
            expect(gaps.length).to.equal(4);
            for (const gap of gaps.slice(1)) { // the dots reach 10 px to the left of the stave's end
                expect(gap - 10, "from the note to the dots").to.be.greaterThan(gaps[0] - 5); // about as far as to a barline
            }
        });
    }
});
