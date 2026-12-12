import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVibratoBracket } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVibratoBracket";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { GraphicalContinuousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalContinuousDynamicExpression";

describe("Trills and verbal dynamics", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeEach(() => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    async function render(name: string, width?: number): Promise<VexFlowVibratoBracket[]> {
        if (width) {
            container.style.width = `${width}px`;
        }
        await osmd.load(TestUtils.getScore(`${name}.musicxml`));
        osmd.render();
        const result: VexFlowVibratoBracket[] = [];
        for (const page of osmd.GraphicSheet.MusicPages) {
            for (const system of page.MusicSystems) {
                for (const staffLine of system.StaffLines as StaffLine[]) {
                    result.push(...(staffLine.WavyLines as VexFlowVibratoBracket[]));
                }
            }
        }
        return result;
    }
    function measure(bracket: VexFlowVibratoBracket, start: boolean): number {
        return (start ? bracket.startVfVoiceEntry : bracket.endVfVoiceEntry).parentStaffEntry.parentMeasure.MeasureNumber;
    }
    it("continues over a repeated pitch at the next bar, including across systems", async () => {
        for (const width of [1200, 210]) {
            const lines = await render("test_trill_continuation", width);
            expect(lines.some(line => measure(line, false) === 2)).to.equal(true);
        }
    });

    it("reserves the mark and a visible wave for each half-note trill", async () => {
        await render("test_trill_continuation");
        expect(osmd.GraphicSheet.MeasureList[2][0].minimumStaffEntriesWidth).to.be.at.least(11);
    });

    it("keeps the verbal dynamic opposite the one with dashes", async () => {
        await render("test_trill_continuation");
        const staff = osmd.GraphicSheet.MeasureList[3][0].ParentStaffLine;
        expect(staff.AbstractExpressions.some(e => e instanceof GraphicalContinuousDynamicExpression &&
            e.ContinuousDynamic.Label === "cresc." && e.PositionAndShape.RelativePosition.y <= 0)).to.equal(true);
    });
});
