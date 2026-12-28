import { expect } from "vitest";
import Vex from "vexflow";
import VF = Vex.Flow;
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { TestUtils } from "../../Util/TestUtils";

/**
 * C. P. E. Bach, Cello Concerto in A, solo part shown alone: the measures it is left out of the score's systems have bar-style none,
 * and the multiple rest measure they become ended without a barline, so its bar ran into the next note.
 * Same as osmd-dart test/multirest_end_barline_test.dart.
 */
describe("Barline at the end of a multiple rest measure", () => {
    it("is drawn where the file has none at the first or the last of its measures", async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1600px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div,
            { autoResize: false, backend: "svg", autoGenerateMultipleRestMeasuresFromRestMeasures: true });
        await osmd.load(TestUtils.getScore("test_multirest_barline_none.musicxml"));
        osmd.render();
        const { NONE, SINGLE, END } = VF.Barline.type;
        const endBarlines: [number, number, number][] = osmd.GraphicSheet.MeasureList
            .map((measures: GraphicalMeasure[]) => measures[0] as VexFlowMeasure)
            .filter(measure => measure !== undefined)
            .map(measure => [measure.MeasureNumber, measure.parentSourceMeasure.multipleRestMeasures ?? 0,
                (measure.getVFStave().getModifiers(VF.StaveModifier.Position.END, "barlines")[0] as any).getType()]);
        expect(endBarlines, "[first measure, measures of the multirest, barline]").to.deep.equal([
            [1, 0, SINGLE],
            [2, 3, SINGLE], // m2, m3 none, m4 regular
            [5, 0, SINGLE],
            [6, 3, SINGLE], // m6 regular, m7, m8 none
            [9, 0, SINGLE],
            [10, 0, NONE], // one hidden rest stays an empty measure without a barline
            [11, 0, SINGLE],
            [12, 2, SINGLE], // m12, m13 none
            [14, 0, SINGLE],
            [15, 2, SINGLE], // <multiple-rest> in the XML
            [17, 0, END],
        ]);
    });
});
