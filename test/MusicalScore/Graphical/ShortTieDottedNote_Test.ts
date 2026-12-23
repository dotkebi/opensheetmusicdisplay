import { expect } from "vitest";
import Vex from "vexflow";
import VF = Vex.Flow;
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";

/**
 * A short tie from a dotted note starts on its head where the dot is not in the tie's way (Sankey, Anywhere with Jesus,
 * m13: two dotted quarters a head apart; the bass' tie below, from after the dot to the down stem of the next note, was a
 * dot in the app). Same rule as osmd-dart, test/short_tie_dotted_note_test.dart.
 */
describe("Short tie from a dotted note", () => {
    interface TieEnds { start: number, end: number, first: any, last: any }

    function tieOf(keys: string[], stem: number, direction: number, index: number): TieEnds {
        const stave: VF.Stave = new VF.Stave(0, 0, 200).addClef("bass");
        const notes: any[] = [0, 1].map(() => {
            const note: any = new VF.StaveNote({ keys, duration: "qd", clef: "bass", stem_direction: stem } as any);
            note.addDotToAll();
            return note.setStave(stave);
        });
        const voice: VF.Voice = new VF.Voice({ num_beats: 4, beat_value: 4, resolution: VF.RESOLUTION } as any);
        voice.setMode(VF.Voice.Mode.SOFT).addTickables(notes);
        // (narrow, but not overfull: there the last note is moved left, off the barline)
        new VF.Formatter().joinVoices([voice]).format([voice], 36);
        const tie: any = new VF.StaveTie({
            first_note: notes[0], last_note: notes[1], first_indices: [index], last_indices: [index] } as any);
        tie.setDirection(direction);
        VexFlowMeasure.fitShortTieToNoteheads(tie);
        return {
            start: notes[0].getTieRightX() + tie.render_options.first_x_shift,
            end: notes[1].getTieLeftX() + tie.render_options.last_x_shift,
            first: notes[0], last: notes[1],
        };
    }

    const middle: (note: any) => number = note => (note.getNoteHeadBeginX() + note.getNoteHeadEndX()) / 2;

    it("below, past the dot of a note on a line, starts on the head", () => {
        const tie: TieEnds = tieOf(["d/3"], VF.Stem.DOWN, 1, 0);
        expect(tie.start).to.be.closeTo(middle(tie.first), 1e-6);
        expect(tie.end, "the down stem is on the side of the tie").to.be.closeTo(tie.last.getNoteHeadBeginX(), 1e-6);
        expect(tie.end - tie.start, "most of a staff space").to.be.greaterThan(8);
    });

    it("above a note in a space passes over its dot", () => {
        const tie: TieEnds = tieOf(["c/3"], VF.Stem.DOWN, -1, 0);
        expect(tie.start).to.be.closeTo(middle(tie.first), 1e-6);
        expect(tie.end).to.be.closeTo(middle(tie.last), 1e-6);
    });

    it("above a note on a line starts after the dot, which is raised", () => {
        const tie: TieEnds = tieOf(["d/3"], VF.Stem.DOWN, -1, 0);
        expect(tie.start).to.be.closeTo(tie.first.getTieRightX(), 1e-6);
    });

    it("at the inner side of a chord starts after the other note's dot", () => {
        const tie: TieEnds = tieOf(["c/3", "e/3"], VF.Stem.DOWN, -1, 0);
        expect(tie.start).to.be.closeTo(tie.first.getTieRightX(), 1e-6);
    });
});
