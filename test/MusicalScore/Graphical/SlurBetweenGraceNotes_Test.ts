import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { GraphicalVoiceEntry } from "../../../src/MusicalScore/Graphical/GraphicalVoiceEntry";
import { Note } from "../../../src/MusicalScore/VoiceData/Note";
import { TestUtils } from "../../Util/TestUtils";

/**
 * A slur below from a grace note to a grace note high in the staff stays under the grace notes: it isn't pulled to the
 * staff's lower half, as a slur between notes in the staff is (Tchaikovsky, Violin Concerto Op.35 II m27, solo violin:
 * the slur under the two grace notes after the measure's last note was drawn at the bottom line, far below them).
 * osmd-dart has no such pull. See test_slur_between_grace_notes_in_staff.musicxml.
 */
describe("Slur between grace notes in the staff", () => {
    let osmd: OpenSheetMusicDisplay;

    beforeAll(async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "800px";
        osmd = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_slur_between_grace_notes_in_staff.musicxml"));
        osmd.render();
    });

    /** The bottom of the grace note's voice entry, relative to the staff line. */
    const graceBottom: (slur: GraphicalSlur, note: Note) => number = (slur: GraphicalSlur, note: Note): number => {
        const entry: GraphicalVoiceEntry = slur.staffEntries.flatMap(staffEntry => staffEntry.graphicalVoiceEntries)
            .find(voiceEntry => voiceEntry.parentVoiceEntry === note.ParentVoiceEntry);
        return entry.PositionAndShape.RelativePosition.y + entry.PositionAndShape.BorderBottom;
    };

    it("draws the slur's ends just under the grace notes", () => {
        const slurs: GraphicalSlur[] = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0].GraphicalSlurs;
        expect(slurs.map(slur => [slur.slur.StartNote.IsGraceNote, slur.slur.EndNote.IsGraceNote])).to.deep.equal([[true, true], [true, true]]);
        for (const slur of slurs) {
            const offsets: number[] = [slur.bezierStartPt.y - graceBottom(slur, slur.slur.StartNote),
                                       slur.bezierEndPt.y - graceBottom(slur, slur.slur.EndNote)];
            for (const offset of offsets) {
                expect(offset).to.be.within(0, 1, `${offsets}`);
            }
            expect(Math.max(slur.bezierStartPt.y, slur.bezierEndPt.y)).to.be.lessThan(2.5);
        }
    });
});
