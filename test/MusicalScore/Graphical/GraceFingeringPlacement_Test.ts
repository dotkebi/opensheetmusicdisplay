import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalLabel } from "../../../src/MusicalScore/Graphical/GraphicalLabel";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { unitInPixels } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMusicSheetDrawer";

/**
 * The fingering of a grace note that the XML places above or below is a label over or under the staff in the grace note's
 * column, like the fingerings of the other notes. It was drawn right under (or over) the grace note's head: for a grace
 * note on ledger lines over the staff, on the ledger lines.
 * m1: E6 (2 below), a grace D sharp 6 (1 below) before E6 (3 below). m2: a grace D6 (1 above) before E6.
 * Same fixture and checks as osmd-dart test/grace_fingering_placement_test.dart.
 */
describe("Grace note fingering placed above or below", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_grace_fingering_below.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd?.clear();
        container?.remove();
    });

    it("is a label under the staff in the grace note's column, in the row of the other fingerings", () => {
        const measure: GraphicalMeasure = osmd.GraphicSheet.MeasureList[0][0];
        const first: GraphicalLabel = measure.staffEntries[0].FingeringEntries[0];
        const entry: any = measure.staffEntries[1];
        const labels: GraphicalLabel[] = entry.FingeringEntries;
        expect(labels.map(l => l.Label.text).sort()).to.deep.equal(["1", "3"]);
        const grace: any = labels.find(l => l.Label.text === "1").PositionAndShape;
        const main: any = labels.find(l => l.Label.text === "3").PositionAndShape;
        expect(grace.RelativePosition.y + grace.BorderTop, "under the staff").to.be.at.least(4);
        expect(grace.RelativePosition.y, "the row of the main note's fingering").to.be.closeTo(main.RelativePosition.y, 1e-6);
        expect(grace.RelativePosition.y, "the row of the first note's fingering")
            .to.be.closeTo(first.PositionAndShape.RelativePosition.y, 1e-6);
        // in the grace note's column: at its head, left of the main note's fingering
        const graceEntry: VexFlowVoiceEntry = entry.graphicalVoiceEntries.find((gve: any) => gve.parentVoiceEntry.IsGrace);
        const head: any = graceEntry.vfStaveNote.getBoundingBox();
        const labelX: number = (grace.AbsolutePosition.x) * unitInPixels;
        expect(labelX, "over the grace note head").to.be.within(head.getX(), head.getX() + head.getW());
        expect(grace.RelativePosition.x).to.be.lessThan(main.RelativePosition.x - 1);
        // no fingering modifier left on the grace note
        const modifiers: string[] = (graceEntry.vfStaveNote as any).getModifiers().map((m: any) => m.getCategory());
        expect(modifiers).to.not.include("stringnumber");
        expect(modifiers).to.not.include("frethandfinger");
    });

    it("is a label over the staff when placed above", () => {
        const measure: GraphicalMeasure = osmd.GraphicSheet.MeasureList[1][0];
        const labels: GraphicalLabel[] = measure.staffEntries[0].FingeringEntries;
        expect(labels.map(l => l.Label.text)).to.deep.equal(["1"]);
        const box: any = labels[0].PositionAndShape;
        expect(box.RelativePosition.y + box.BorderBottom, "over the staff").to.be.lessThan(0);
    });
});
