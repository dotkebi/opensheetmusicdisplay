import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

describe("Vertical clearance in a staff", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1024px";
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
        await osmd.load(TestUtils.getScore("test_vertical_clearance.musicxml"));
        osmd.render();
    });
    afterAll(() => {
        osmd.clear();
        container.remove();
    });

    it("does not lift lower rests to an upper voice beam", () => {
        for (const index of [1, 4]) {
            const entry = osmd.GraphicSheet.MeasureList[0][0].staffEntries[index].graphicalVoiceEntries[0] as VexFlowVoiceEntry;
            expect(entry.vfStaveNote.isRest()).to.equal(true);
            expect((entry.vfStaveNote as any).getKeyLine(0)).to.be.lessThan(3);
        }
    });

    it("reserves space for repeated chord columns", () => {
        expect(osmd.GraphicSheet.MeasureList[5][0].minimumStaffEntriesWidth).to.be.at.least(52);
    });

    it("keeps the number above the central flat", () => {
        const measure = osmd.GraphicSheet.MeasureList[1][0] as VexFlowMeasure;
        expect(measure.TupletNumberInk[0].bottom).to.be.lessThan(-2.6);
    });

    it("continues dashes past a hairpin on the next system", () => {
        const measure = osmd.GraphicSheet.MeasureList[3][0];
        const dashes = measure.ParentStaffLine.ExpressionDashes;
        expect(dashes.length).to.equal(1);
        expect(dashes[0].End.x - dashes[0].Start.x).to.be.greaterThan(measure.PositionAndShape.Size.width * 0.35);
    });
});
