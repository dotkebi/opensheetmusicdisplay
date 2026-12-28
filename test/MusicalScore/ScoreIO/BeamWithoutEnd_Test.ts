import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { Note } from "../../../src/MusicalScore/VoiceData/Note";

/**
 * A beam whose end is missing took the voice's next note as its end, also when that note was in the beam after it: the
 * note was in both beams, drawn 4 + 2 instead of 3 + 3 (Saint-Saëns, Violin Concerto No. 3 I m565). Same fixture and
 * checks as osmd-dart test/beam_without_end_test.dart.
 */
describe("Beam without an end", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_beam_without_end.musicxml"));
        osmd.render();
    });
    afterAll(() => {
        osmd.clear();
        container.remove();
    });
    const notesOf: (measure: number) => Note[] = (measure: number) =>
        osmd.Sheet.SourceMeasures[measure].VerticalSourceStaffEntryContainers
            .flatMap(c => c.StaffEntries).filter(e => !!e)
            .flatMap(e => e.VoiceEntries).flatMap(v => v.Notes).filter(n => !n.isRest());
    const beamSizes: (measure: number) => number[] = (measure: number) =>
        notesOf(measure).map(note => note.NoteBeam?.Notes.length ?? 0);

    it("m1: the beam keeps its three notes, the next one its own", () => {
        expect(beamSizes(0)).toEqual([3, 3, 3, 3, 3, 3]);
        const notes: Note[] = notesOf(0);
        expect(notes[2].NoteBeam).not.toBe(notes[3].NoteBeam);
        expect(notes[3].NoteBeam).toBe(notes[5].NoteBeam);
    });
    it("m2: an eighth without a beam still ends the open one", () => {
        expect(beamSizes(1)).toEqual([3, 3, 3]);
    });
});
