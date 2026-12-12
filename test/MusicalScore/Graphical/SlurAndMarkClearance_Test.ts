import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";


describe("Slurs and ornament marks", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "790px";
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
        await osmd.load(TestUtils.getScore("test_slur_and_mark_clearance.musicxml"));
        osmd.render();
    });
    afterAll(() => {
        osmd.clear();
        container.remove();
    });

    it("prints both marks below a turn in XML order", () => {
        const first = osmd.GraphicSheet.MeasureList[0][0] as VexFlowMeasure;
        const lower = first.OrnamentInk[0].ornament.accidentalLower;
        expect(lower.glyphs.map((g: any) => g.code)).to.deep.equal(["v4e", "v18"]);
    });

    it("starts the outgoing slur on the main note after a grace arc", () => {
        const first = osmd.GraphicSheet.MeasureList[0][0];
        const arc = first.ParentStaffLine.GraphicalSlurs.find(s => s.staffEntries[0].parentMeasure === first);
        expect(Math.abs(arc.bezierStartPt.y - arc.bezierEndPt.y)).to.be.lessThan(1.0);
    });
});
