import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";

/**
 * A slur between the staves drawn as two pieces at a system break (decision 10-07), whose voice moves to the end
 * staff before the break: the start piece ends at the voice's last measure on the start staff, not over the measures
 * after it where the start staff has none of its notes (Chausson, La derniere feuille m13-18 on the web at 720 px: the
 * right hand voice on the left hand staff from m16, a system from m16; the start piece's part in that system had no
 * staff entry and threw in GraphicalSlur.calculateCurve). Same as osmd-dart
 * test/slur_across_staves_voice_moves_at_break_test.dart.
 *
 * Fixture test_slur_across_staves_voice_moves_at_break.musicxml (synthetic, piano, 4/4): the slur from the right hand's
 * C5 in m1 to the left hand's A3 on beat 3 of m4, its voice on the right hand in m1-2 (5 notes) and on the left hand in
 * m3-4 (3 notes), a new system at m3; the right hand staff empty in m3-4.
 */
describe("Slur across staves: its voice moves to the other staff at a system break", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1600px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg", newSystemFromXML: true });
        await osmd.load(TestUtils.getScore("test_slur_across_staves_voice_moves_at_break.musicxml"));
        osmd.render();
    });
    afterAll(() => {
        osmd.clear();
        container.remove();
    });

    it("draws a piece on the start staff up to the voice's last measure there, and the rest on the end staff", () => {
        const systems: MusicSystem[] = osmd.GraphicSheet.MusicPages[0].MusicSystems;
        expect(systems.map(s => s.StaffLines[0].Measures.map(m => m.MeasureNumber).join(",")), "m1-2 and m3-4").to.deep.equal(["1,2", "3,4"]);
        const pieces: string[] = [];
        systems.forEach((system, s) => system.StaffLines.forEach((line, l) => {
            for (const slur of line.GraphicalSlurs) {
                expect(slur.staffEntries.length, `piece in system ${s} staff ${l} has staff entries`).to.be.greaterThan(0);
                const measures: number[] = [];
                for (const entry of slur.staffEntries) {
                    if (measures.indexOf(entry.parentMeasure.MeasureNumber) < 0) {
                        measures.push(entry.parentMeasure.MeasureNumber);
                    }
                }
                pieces.push(`${s}:${l}:${measures.join(",")}:${slur.isCrossStaffPiece}`);
            }
        }));
        expect(pieces).to.deep.equal(["0:0:1,2:true", "1:1:3,4:true"]);
    });
});
