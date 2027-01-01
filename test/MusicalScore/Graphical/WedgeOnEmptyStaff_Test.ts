import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalContinuousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalContinuousDynamicExpression";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";

/**
 * Wedges under a right hand whose notes go on in the left hand's staff (Rubinstein, Viola Sonata Op. 49 I, piano m48-49).
 *  - m1: a crescendo from the staff's last entry to the end of the measure ended where that entry did.
 *  - m2: nothing on the staff: a diminuendo stopped at the fourth beat went on to the end of the measure.
 * Same as osmd-dart test/wedge_on_empty_staff_test.dart.
 */
describe("Wedges on a staff whose notes are on the other staff", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1000px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_wedge_on_empty_staff.musicxml"));
        osmd.render();
    });
    afterAll(() => {
        osmd.clear();
        container.remove();
    });

    const wedgeEnd: (index: number) => number = (index: number): number => {
        const wedges: GraphicalContinuousDynamicExpression[] = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0]
            .AbstractExpressions.filter(e => e instanceof GraphicalContinuousDynamicExpression) as GraphicalContinuousDynamicExpression[];
        return Math.max(...wedges[index].Lines.flatMap(line => [line.Start.x, line.End.x]));
    };

    it("a stop at the end of the measure goes there", () => {
        const measure: GraphicalMeasure = osmd.GraphicSheet.MeasureList[0][0];
        const end: number = measure.PositionAndShape.RelativePosition.x + measure.PositionAndShape.Size.width;
        expect(wedgeEnd(0)).to.be.closeTo(end - osmd.EngravingRules.WedgeHorizontalMargin, 0.1);
    });

    it("a stop inside the measure is placed by the other staff's notes", () => {
        const left: GraphicalMeasure = osmd.GraphicSheet.MeasureList[1][1];
        const fourthBeat: number = left.PositionAndShape.RelativePosition.x + left.staffEntries[3].PositionAndShape.RelativePosition.x;
        expect(wedgeEnd(1)).to.be.closeTo(fourthBeat - osmd.EngravingRules.WedgeHorizontalMargin, 0.1);
    });
});
