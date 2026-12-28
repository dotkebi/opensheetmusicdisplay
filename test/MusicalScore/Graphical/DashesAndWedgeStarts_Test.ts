import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalContinuousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalContinuousDynamicExpression";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { TestUtils } from "../../Util/TestUtils";

/**
 * A dashed line starts at the time of its <dashes> start, not at the end of its text (Vieuxtemps, Elegie Op.30 viola m42; Schumann,
 * Fuenf Stuecke im Volkston Op.102 I m49-50), and a wedge between grace notes spans the grace notes it is written around (Elegie m49).
 * Same as osmd-dart test/dashes_and_wedge_starts_test.dart.
 */
describe("Dashes and wedges that start after their text or between grace notes", () => {
    async function render(): Promise<StaffLine> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1600px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_dashes_and_wedge_starts.musicxml"));
        osmd.render();
        expect(osmd.GraphicSheet.MusicPages[0].MusicSystems.length).to.equal(1);
        return osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0];
    }
    function entryX(measure: GraphicalMeasure, entry: number): number {
        return measure.PositionAndShape.RelativePosition.x + measure.staffEntries[entry].PositionAndShape.RelativePosition.x;
    }

    it("starts a dashed line at its time", async () => {
        const line: StaffLine = await render();
        const starts: number[] = line.ExpressionDashes.map(dashes => dashes.Start.x).sort((a, b) => a - b);
        expect(starts.length).to.equal(2);
        expect(starts[0]).to.be.closeTo(entryX(line.Measures[0], 2), 1);
        expect(starts[1]).to.be.closeTo(line.Measures[2].PositionAndShape.RelativePosition.x, 1);
    });

    it("draws a wedge along its grace notes", async () => {
        const line: StaffLine = await render();
        const wedge: GraphicalContinuousDynamicExpression = line.AbstractExpressions.find(expression =>
            expression instanceof GraphicalContinuousDynamicExpression && !expression.IsVerbal) as GraphicalContinuousDynamicExpression;
        const measure: GraphicalMeasure = line.Measures[3];
        const graces: number[] = measure.staffEntries[0].graphicalVoiceEntries.filter(gve => gve.parentVoiceEntry.IsGrace)
            .map(gve => entryX(measure, 0) + gve.PositionAndShape.RelativePosition.x);
        expect(graces.length).to.equal(8);
        const xs: number[] = wedge.Lines.flatMap(l => [l.Start.x, l.End.x]).sort((a, b) => a - b);
        expect(xs[0]).to.be.closeTo(graces[4], 0.7);
        expect(xs[xs.length - 1]).to.be.closeTo(graces[7], 0.7);
    });
});
