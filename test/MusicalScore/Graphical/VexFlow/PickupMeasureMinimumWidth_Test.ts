import { expect } from "vitest";
import { TestUtils } from "../../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowGraphicalNote } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowGraphicalNote";
import { GraphicalMeasure } from "../../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { unitInPixels } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowMusicSheetDrawer";

/* A pickup measure is scaled down by its share of the time signature. An 8th in 6/8 with a dotted 16th and a 32nd got
 * less room than its notes take, and the last note stood on the barline. */
describe("Pickup measure minimum width", (): void => {
    it("keeps the last note of a short pickup before the barline", async (): Promise<void> => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1024px";
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(div);
        await osmd.load(TestUtils.getScore("test_pickup_measure_minimum_width.musicxml"));
        osmd.render();
        const pickup: GraphicalMeasure = osmd.GraphicSheet.MeasureList[0][0];
        const last: any = (pickup.staffEntries[1].graphicalVoiceEntries[0].notes[0] as VexFlowGraphicalNote).vfnote[0];
        const barline: number = (pickup.PositionAndShape.AbsolutePosition.x + pickup.PositionAndShape.Size.width) * unitInPixels;
        expect(last.getNoteHeadEndX(), `gap ${barline - last.getNoteHeadEndX()}`).to.be.lessThan(barline - 2);
        osmd.clear();
        div.remove();
    });
});
