import { expect } from "vitest";
import Vex from "vexflow";
import VF = Vex.Flow;
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";

/**
 * A staff without lines (<staff-lines>0) is text or signs printed without a staff (Haydn, Cello Concerto No. 1, ed. Pulkert,
 * the footnote "c) Orig." with two fermatas): a clef that isn't written or is hidden is not drawn at the start of the system
 * either, and no barlines are. Same as osmd-dart's test/staff_without_lines_test.dart.
 */
describe("A staff without lines", () => {
    it("draws only a clef that is written and no barlines", async () => {
        const container: HTMLElement = TestUtils.getDivElement(document);
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_staff_without_lines.musicxml"));
        osmd.render();
        const clefs: number[] = osmd.GraphicSheet.MeasureList[0].map((measure: GraphicalMeasure) =>
            ((measure as VexFlowMeasure).getVFStave() as any).getModifiers()
                .filter((modifier: any) => modifier.getCategory() === "clefs").length);
        // no <clef>, a hidden one, a written one; then five lines without a <clef>
        expect(clefs).to.deep.equal([0, 0, 1, 1]);
        const endBarlines: boolean[] = osmd.GraphicSheet.MeasureList[0].map((measure: GraphicalMeasure) =>
            ((measure as VexFlowMeasure).getVFStave() as any).getModifiers()
                .some((modifier: any) => modifier.getCategory() === "barlines" && modifier.getType() !== VF.Barline.type.NONE));
        expect(endBarlines).to.deep.equal([false, false, false, true]);
        osmd.clear();
        container.remove();
    });
});
