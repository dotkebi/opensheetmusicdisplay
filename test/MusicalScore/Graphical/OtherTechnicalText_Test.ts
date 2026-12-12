import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalLabel } from "../../../src/MusicalScore/Graphical/GraphicalLabel";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";

/**
 * An <other-technical> given as text (a string or position of a string instrument: "II", "A", "2ª") is drawn as that text
 * in its note's column like a fingering, outside the note's fingerings, on the side its placement gives (without one: the
 * side of the fingerings). It was kept in the model, but not drawn. One with only a SMuFL name that has no sign here
 * (stringsDownBow) still isn't.
 * Same fixture and checks as osmd-dart test/other_technical_text_test.dart.
 */
describe("Other-technical text", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_other_technical_text.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd?.clear();
        container?.remove();
    });
    const labelsOf: (entryIndex: number) => GraphicalLabel[] = (entryIndex: number) => {
        const measure: GraphicalMeasure = osmd.GraphicSheet.MeasureList[0][0];
        return measure.staffEntries[entryIndex].FingeringEntries;
    };

    it("is a label in the note's column, outside its fingering", () => {
        const labels: GraphicalLabel[] = labelsOf(0);
        expect(labels.map(l => l.Label.text)).to.deep.equal(["3", "II"]);
        const fingering: any = labels[0].PositionAndShape;
        const text: any = labels[1].PositionAndShape;
        expect(text.RelativePosition.x, "one column").to.be.closeTo(fingering.RelativePosition.x, 1e-9);
        // stacked on the fingering like a second fingering (at the stacking distance from its top)
        expect(text.RelativePosition.y).to.be.closeTo(
            fingering.RelativePosition.y + fingering.BorderTop - osmd.EngravingRules.FingeringPaddingY, 1e-9);
        expect(text.RelativePosition.y + text.BorderBottom, "over the staff").to.be.lessThan(0);
    });

    it("goes on the side of its placement, without one on the side of the fingerings", () => {
        const above: GraphicalLabel[] = labelsOf(1);
        expect(above.map(l => l.Label.text)).to.deep.equal(["A"]);
        expect(above[0].PositionAndShape.RelativePosition.y, "A above").to.be.lessThan(0);
        const below: GraphicalLabel[] = labelsOf(2);
        expect(below.map(l => l.Label.text)).to.deep.equal(["2ª"]);
        expect(below[0].PositionAndShape.RelativePosition.y, "2ª below the staff").to.be.greaterThan(4);
        // no placement: above, as a fingering in an upper staff. The SMuFL-only one has no label
        const unplaced: GraphicalLabel[] = labelsOf(3);
        expect(unplaced.map(l => l.Label.text)).to.deep.equal(["III"]);
        expect(unplaced[0].PositionAndShape.RelativePosition.y, "III above").to.be.lessThan(0);
    });

    it("is drawn as text", () => {
        const texts: string[] = Array.from(container.querySelectorAll("text")).map(t => t.textContent);
        for (const text of ["II", "A", "2ª", "III"]) {
            expect(texts, text).to.include(text);
        }
    });
});
