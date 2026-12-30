import { expect } from "vitest";
import { TestUtils } from "../../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { Beam } from "../../../../src/MusicalScore/VoiceData/Beam";

/* Three and four voices on one staff (Bach, Violin Sonata No. 2 BWV 1003, Partita No. 1 BWV 1002 and Cello Suite No. 3
 * BWV 1009, Bach-Gesellschaft): the beam of an inner voice stands between its own notes and the ones of the voice beyond it.
 * Same fixture as osmd-dart (test/beams_between_voices_test.dart). */
describe("Beams between voices", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1000px";
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_beams_between_voices.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    interface IEntry { voice: number, note: any }
    function entries(measure: number): IEntry[] {
        const result: IEntry[] = [];
        for (const staffEntry of osmd.GraphicSheet.MeasureList[measure - 1][0].staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                result.push({ voice: gve.parentVoiceEntry.ParentVoice.VoiceId, note: (gve as VexFlowVoiceEntry).vfStaveNote });
            }
        }
        return result;
    }
    function notesOf(measure: number, voice: number): any[] {
        return entries(measure).filter(entry => entry.voice === voice && !entry.note.isRest()).map(entry => entry.note);
    }
    /** The keys of other voices' heads that a beam of the measure runs through. */
    function headsOnBeams(measure: number): string[] {
        const all: IEntry[] = entries(measure).filter(entry => !entry.note.isRest());
        const found: string[] = [];
        for (const beam of new Set<any>(all.map(entry => entry.note.beam).filter(b => b))) {
            const own: any[] = beam.getNotes();
            const first: number = own[0].getStemX();
            const last: number = own[own.length - 1].getStemX();
            for (const { note } of all.filter(entry => !own.includes(entry.note))) {
                const left: number = Math.max(note.getAbsoluteX() + note.getXShift(), first);
                const right: number = Math.min(note.getAbsoluteX() + note.getXShift() + note.getGlyphWidth(), last);
                if (left > right) {
                    continue;
                }
                note.getYs().forEach((y: number, i: number) => {
                    // (the first beam line: 5 px towards the heads from the stems' ends)
                    for (const x of [left, right]) {
                        const edge: number = beam.getSlopeY(x, first, beam.getBeamYToDraw(), beam.slope);
                        const middle: number = edge + 2.5 * beam.stem_direction;
                        if (Math.abs(middle - y) < 7) {
                            found.push(note.keys[i]);
                            return;
                        }
                    }
                });
            }
        }
        return found;
    }

    it("run through no head of another voice", () => {
        for (const measure of [1, 2, 3, 4, 5]) {
            expect(headsOnBeams(measure), `m${measure}`).to.deep.equal([]);
        }
    });

    it("leave the voices' stems in one column where they fit in", () => {
        // B4 on a beam over E4, stems down (m4); A4 on a beam over E4 with a flag, an eighth rest over them (m1)
        const upper: any[] = notesOf(4, 2);
        const lower: any[] = notesOf(4, 3);
        expect(Math.abs(upper[0].getStemX() - lower[0].getStemX())).to.be.lessThan(5);
        const a4: any = notesOf(1, 2)[0];
        const all: any[] = entries(1).map(entry => entry.note).filter(note => !note.isRest() && note.getTickContext() === a4.getTickContext());
        const up: any[] = all.filter(note => note.getStemDirection() === 1);
        expect(up).to.have.length(2);
        expect(Math.abs(up[0].getStemX() - up[1].getStemX())).to.be.lessThan(5);
    });

    it("keep a rest of another voice off them", () => {
        const rest: any = entries(3).map(entry => entry.note).filter(note => note.isRest() && note.getDuration() === "q")
            .find(note => !note.osmdInvisible);
        const beam: any = notesOf(3, 3).concat(notesOf(3, 4)).map(note => note.beam).filter(b => b?.stem_direction === -1)
            .sort((a, b) => b.getBeamYToDraw() - a.getBeamYToDraw())[0];
        const top: number = osmd.GraphicSheet.MeasureList[2][0] && (rest.getStave().getYForNote(rest.getKeyLine(0)) - 15);
        expect(top).to.be.greaterThan(beam.getBeamYToDraw());
    });

    it("stay where the lines they have there are clear of the head", () => {
        // m7: D3 F3 E3, an eighth and two 16ths, under a quarter B3: one beam line over D3
        const beam: any = notesOf(7, 2)[0].beam;
        expect(Math.abs(beam.slope)).to.be.lessThan(0.06);
        const first: any = beam.getNotes()[0];
        expect(first.getYs()[0] - beam.getBeamYToDraw()).to.be.greaterThan(30);
    });

    it("draw the same again", () => {
        const state: () => string = () => [1, 2, 4, 5, 6, 7].map(measure => entries(measure).map(({ note }) =>
            [note.keys[0], note.beam ? (note.beam.getBeamYToDraw() - note.getStave().getYForNote(0)).toFixed(1) : "", note.beam?.slope?.toFixed(3),
             note.getKeyLine(0), note.getXShift().toFixed(2)].join()).join(" ")).join("\n");
        const before: string = state();
        osmd.render();
        expect(state()).to.equal(before);
    });
});

describe("A hook of an upper beam level", () => {
    it("breaks that level only before the notes that begin it again", async () => {
        const note: (type: string, beams: string[]) => string = (type, beams) =>
            `<note><pitch><step>C</step><octave>5</octave></pitch><duration>${type === "16th" ? 3 : 1}</duration><voice>1</voice>` +
            `<type>${type}</type>${type === "16th" ? "<dot/>" : ""}` + beams.map((b, i) => `<beam number="${i + 1}">${b}</beam>`).join("") + "</note>";
        const div: HTMLElement = TestUtils.getDivElement(document);
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(div);
        await osmd.load("<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name>Cello</part-name></score-part></part-list>" +
            "<part id=\"P1\"><measure number=\"1\"><attributes><divisions>8</divisions><time><beats>1</beats><beat-type>4</beat-type></time>" +
            "<clef><sign>G</sign><line>2</line></clef></attributes>" + note("16th", ["begin", "begin"]) +
            note("32nd", ["continue", "continue", "backward hook"]) + note("32nd", ["continue", "continue", "begin"]) +
            note("32nd", ["continue", "continue", "continue"]) + note("32nd", ["continue", "continue", "continue"]) +
            note("32nd", ["end", "end", "end"]) + "</measure></part></score-partwise>");
        osmd.render();
        const beam: Beam = osmd.Sheet.SourceMeasures[0].VerticalSourceStaffEntryContainers[0].StaffEntries[0].VoiceEntries[0].Notes[0].NoteBeam;
        expect(beam.SecondaryBreakIndices).to.deep.equal([]);
        expect(beam.LevelBreaks).to.deep.equal([{ noteIndex: 1, level: 3 }]);
        const vfBeam: any = (osmd.GraphicSheet.MeasureList[0][0] as any).vfbeams[1][0];
        expect(vfBeam.getBeamLines("8")).to.have.length(1);
        const lines: { start: number, end: number }[] = vfBeam.getBeamLines("16");
        const stems: number[] = vfBeam.notes.map((vfNote: any) => vfNote.getStemX());
        expect(lines).to.have.length(2);
        expect(Math.min(lines[0].start, lines[0].end)).to.be.lessThan(stems[1] - 5);
        expect(Math.min(lines[1].start, lines[1].end)).to.be.closeTo(stems[2], 1.5);
        osmd.clear();
        div.remove();
    });
});
