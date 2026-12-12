import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalLabel } from "../../../src/MusicalScore/Graphical/GraphicalLabel";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { MusicSheetCalculator } from "../../../src/MusicalScore/Graphical/MusicSheetCalculator";
import { TestUtils } from "../../Util/TestUtils";

/**
 * A measure number is placed at the measure's start before the fingerings, so the fingering over the measure's first note
 * (or a string sign over it) came to stand right beside the number at its height, or in it. The number goes over them.
 * m101: no fingering. m102: "3" over the first note. m103: "2" over the second note (far from the number).
 * m104: "1" and "II" over the first note.
 * Same fixture and checks as osmd-dart test/measure_number_over_fingering_test.dart.
 */
describe("Measure number over the fingering beside it", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    let system: MusicSystem;
    let staffLine: StaffLine;
    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "700px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        osmd.EngravingRules.RenderMeasureNumbersOnlyAtSystemStart = false;
        osmd.EngravingRules.MeasureNumberLabelOffset = 1;
        await osmd.load(TestUtils.getScore("test_measure_number_over_fingering.musicxml"));
        osmd.render();
        system = osmd.GraphicSheet.MusicPages[0].MusicSystems[0];
        staffLine = system.StaffLines[0];
    });
    afterEach(() => {
        osmd?.clear();
        container?.remove();
    });

    function numberBox(text: string): any {
        const label: GraphicalLabel = system.MeasureNumberLabels.find(l => l.Label.text === text);
        expect(label, `number ${text}`).to.not.equal(undefined);
        return label.PositionAndShape;
    }
    /** The fingering labels of the first staff entry of the measure, outermost first. */
    function fingerings(measureIndex: number): any[] {
        return staffLine.Measures[measureIndex].staffEntries[0].FingeringEntries
            .map(label => label.PositionAndShape)
            .sort((a, b) => a.RelativePosition.y - b.RelativePosition.y);
    }
    function expectOver(text: string, fingering: any): void {
        const box: any = numberBox(text);
        const staffX: number = staffLine.PositionAndShape.RelativePosition.x;
        const side: number = MusicSheetCalculator.measureNumberSideClearance;
        // the fingering is beside the number (or under it): within the side clearance of its right edge
        expect(fingering.RelativePosition.x + fingering.BorderLeft, "the fingering is beside the number")
            .to.be.at.most(box.RelativePosition.x + box.BorderMarginRight - staffX + side);
        const bottom: number = box.RelativePosition.y + box.BorderMarginBottom;
        const top: number = fingering.RelativePosition.y + fingering.BorderTop;
        expect(bottom, `number ${text} bottom ${bottom} over the fingering's top ${top}`)
            .to.be.at.most(top - MusicSheetCalculator.measureNumberClearance + 1e-6);
    }

    it("goes over the fingering of the measure's first note", () => {
        expectOver("102", fingerings(1)[0]);
    });

    it("goes over a sign stacked on that fingering", () => {
        const stacked: any[] = fingerings(3);
        expect(stacked.length).to.equal(2);
        expectOver("104", stacked[0]);
    });

    it("stays where it is without a fingering beside it", () => {
        // (m103's fingering is over its second note)
        expect(numberBox("103").RelativePosition.y).to.be.greaterThan(numberBox("102").RelativePosition.y + 0.5);
        const fingeringTop: number = staffLine.Measures[2].staffEntries[1].FingeringEntries[0].PositionAndShape.RelativePosition.y;
        expect(numberBox("103").RelativePosition.y + numberBox("103").BorderMarginBottom, "not raised over the far fingering")
            .to.be.greaterThan(fingeringTop);
    });
});
