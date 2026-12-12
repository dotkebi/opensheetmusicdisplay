import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalLabel } from "../../../src/MusicalScore/Graphical/GraphicalLabel";
import { TechnicalInstruction } from "../../../src/MusicalScore/VoiceData/Instructions/TechnicalInstruction";

/**
 * A finger substitution: the finger changes on the held note, printed as the two digits side by side under one small arc.
 * MusicXML gives it as a fingering followed by a <fingering substitution="yes">. The attribute was not read, so the two
 * digits were stacked like two fingerings of one note.
 * m1: E4 with the fingerings 1 and (substitution) 2, E4 with a 3: above the staff (no placement).
 * m2: C5 with the fingerings 2 and (substitution) 1, C5 with a 4: below (placement).
 * Same fixture and checks as osmd-dart test/fingering_substitution_test.dart.
 */
describe("Finger substitution", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_fingering_substitution.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd?.clear();
        container?.remove();
    });
    const labelsOf: (measureIndex: number, entryIndex: number) => GraphicalLabel[] = (measureIndex: number, entryIndex: number) =>
        osmd.GraphicSheet.MeasureList[measureIndex][0].staffEntries[entryIndex].FingeringEntries;

    it("is read as one fingering with the finger it changes to", () => {
        const fingerings: TechnicalInstruction[][] = osmd.GraphicSheet.MeasureList.map(measures =>
            measures[0].staffEntries[0].graphicalVoiceEntries[0].parentVoiceEntry.TechnicalInstructions);
        expect(fingerings.map(list => list.map(fingering => [fingering.value, fingering.substitution]))).to.deep.equal(
            [[["1", "2"]], [["2", "1"]]]);
        expect(fingerings[0][0].DisplayValue).to.equal("1-2");
    });

    it("is one label, the two digits side by side under an arc", () => {
        for (const measureIndex of [0, 1]) {
            const substitution: GraphicalLabel[] = labelsOf(measureIndex, 0);
            const plain: GraphicalLabel[] = labelsOf(measureIndex, 1);
            expect(substitution.map(label => label.Label.text)).to.deep.equal([measureIndex === 0 ? "1 2" : "2 1"]);
            expect(substitution[0].ArcOver).to.equal(true);
            expect(plain.length).to.equal(1);
            expect(plain[0].ArcOver).to.equal(false);
            // the label's box has the room for the arc over its text
            const box: any = substitution[0].PositionAndShape;
            const plainBox: any = plain[0].PositionAndShape;
            expect((box.BorderBottom - box.BorderTop) - (plainBox.BorderBottom - plainBox.BorderTop))
                .to.be.closeTo(GraphicalLabel.ArcOverRoom, 1e-9);
            // and its digits are as far from the notes as a plain fingering's (the two notes of a measure are alike): above
            //   the staff the bottoms of the two labels are level, below it the tops of their texts
            if (measureIndex === 0) {
                expect(box.RelativePosition.y + box.BorderBottom).to.be.closeTo(plainBox.RelativePosition.y + plainBox.BorderBottom, 1e-9);
            } else {
                expect(box.RelativePosition.y).to.be.closeTo(plainBox.RelativePosition.y + GraphicalLabel.ArcOverRoom, 1e-9);
            }
        }
    });

    it("draws the arc over the digits, within the label's box", () => {
        // (the fixture has no slur or tie: the curves are the two arcs)
        const curves: Element[] = Array.from(container.querySelectorAll("svg .vf-curve"));
        expect(curves.length).to.equal(2);
        const svg: DOMRect = container.querySelector("svg").getBoundingClientRect();
        const unit: number = 10 * osmd.zoom;
        curves.forEach((curve: Element, measureIndex: number) => {
            const arc: DOMRect = curve.getBoundingClientRect();
            const label: GraphicalLabel = labelsOf(measureIndex, 0)[0];
            const box: any = label.PositionAndShape;
            const left: number = (box.AbsolutePosition.x + box.BorderLeft) * unit;
            const right: number = (box.AbsolutePosition.x + box.BorderRight) * unit;
            const top: number = (box.AbsolutePosition.y + box.BorderTop) * unit;
            expect(arc.left - svg.left, "starts within the first digit").to.be.greaterThan(left);
            expect(arc.right - svg.left, "ends within the last digit").to.be.lessThan(right);
            expect(arc.width, "spans from one digit to the other").to.be.greaterThan((right - left) * 0.4);
            expect(arc.top - svg.top, "within the room over the text").to.be.greaterThan(top - 0.5);
            expect(arc.bottom - svg.top, "over the digits").to.be.lessThan(top + (GraphicalLabel.ArcOverRoom + label.Label.fontHeight * 0.2) * unit);
        });
    });
});
