import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";

/**
 * A volta over several measures, drawn in one piece per measure, stays at one height when the next volta raises it: only
 * its last measure was raised (Mendelssohn, Auf Flügeln des Gesanges Op.34 No.2, voice part m25-27).
 * Same as osmd-dart test/volta_height_alignment_test.dart.
 *
 * Fixture test_volta_raised_by_next.musicxml (synthetic, 2/4): first ending m2-4 over low notes, second ending m5 over a C7.
 */
describe("A volta raised by the next one", () => {
    let container: HTMLElement;

    beforeEach(() => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1600px";
    });
    afterEach(() => {
        document.body.removeChild(container);
    });

    it("is raised over all its measures", async () => {
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_volta_raised_by_next.musicxml"));
        osmd.render();

        const systems: any[] = osmd.GraphicSheet.MusicPages[0].MusicSystems;
        expect(systems.length, "systems").to.equal(1);
        const heights: { [measure: number]: number } = {};
        for (const measure of systems[0].StaffLines[0].Measures as VexFlowMeasure[]) {
            for (const modifier of measure.getVFStave().getModifiers() as any[]) {
                if (modifier.getCategory() === "voltas") {
                    heights[measure.MeasureNumber] = modifier.y_shift;
                }
            }
        }
        expect(Object.keys(heights)).to.deep.equal(["2", "3", "4", "5"]);
        expect(heights[5], "raised over the C7").to.be.lessThan(0);
        for (const measure of [2, 3, 4]) {
            expect(heights[measure], `m${measure}`).to.be.closeTo(heights[5], 0.001);
        }
    });
});
