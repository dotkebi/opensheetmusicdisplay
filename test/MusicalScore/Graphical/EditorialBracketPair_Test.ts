import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { BoundingBox } from "../../../src/MusicalScore/Graphical/BoundingBox";
import { GraphicalInstantaneousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalInstantaneousDynamicExpression";
import { GraphicalUnknownExpression } from "../../../src/MusicalScore/Graphical/GraphicalUnknownExpression";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";

type Ink = { left: number, right: number, top: number, bottom: number };

/**
 * An editorial "[" and "]" of one time enclose the sign there: they are drawn left and right of it, on its height (Haydn,
 * Cello Concerto No. 1, ed. Pulkert: "[>]", "[3]", "[fz]"). They were placed beyond the sign as words, "[ ]" or "] [".
 * Same as osmd-dart's test/editorial_bracket_pair_test.dart.
 */
describe("An editorial bracket pair", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_editorial_bracket_pair.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    const measure: (number: number) => VexFlowMeasure = number => osmd.GraphicSheet.MeasureList[number - 1][0] as VexFlowMeasure;

    function boxOf(box: BoundingBox): Ink {
        return {
            left: box.RelativePosition.x + box.BorderLeft, right: box.RelativePosition.x + box.BorderRight,
            top: box.RelativePosition.y + box.BorderTop, bottom: box.RelativePosition.y + box.BorderBottom,
        };
    }

    /** The words of the measure, by text: their box from the staff line. */
    function words(number: number): Map<string, Ink> {
        const found: Map<string, Ink> = new Map();
        for (const expression of measure(number).ParentStaffLine.AbstractExpressions) {
            if (expression instanceof GraphicalUnknownExpression &&
                expression.sourceMultiExpression.SourceMeasureParent === measure(number).parentSourceMeasure) {
                found.set(expression.Label.Label.text, boxOf(expression.Label.PositionAndShape));
            }
        }
        return found;
    }

    function inkInside(number: number, above: boolean, withinStaff: boolean): Ink {
        const m: VexFlowMeasure = measure(number);
        return (osmd.GraphicSheet.GetCalculator as any).inkInsideEditorialBrackets(
            m, m.staffEntries[0].relInMeasureTimestamp, above, withinStaff);
    }

    function expectAround(number: number, sign: Ink, centred: boolean = true): void {
        const drawn: Map<string, Ink> = words(number);
        expect([...drawn.keys()].sort(), `m${number}`).to.deep.equal(["[", "]"]);
        const open: Ink = drawn.get("[");
        const close: Ink = drawn.get("]");
        expect(sign.left - open.right, `m${number}`).to.be.within(0, 0.5);
        expect(close.left - sign.right, `m${number}`).to.be.within(0, 0.5);
        expect(open.top, `m${number}`).to.be.closeTo(close.top, 0.01);
        if (centred) {
            expect((open.top + open.bottom) / 2, `m${number}`).to.be.closeTo((sign.top + sign.bottom) / 2, 0.55);
        }
    }

    it("encloses an accent, a rest, a tuplet number, a fermata on a trill", () => {
        for (const [number, above, withinStaff] of
            [[1, true, false], [2, true, true], [3, false, true], [5, true, false]] as [number, boolean, boolean][]) {
            const ink: Ink = inkInside(number, above, withinStaff);
            expect(ink, `m${number}`).to.not.equal(undefined);
            expectAround(number, ink);
        }
        expect(measure(4).TupletNumberInk.length).to.equal(1);
        expectAround(4, measure(4).TupletNumberInk[0]);
        // the fermata, not the trill under it
        expect(inkInside(5, true, false).bottom).to.be.lessThan(measure(5).OrnamentInk[0].bottom - 1);
    });

    it("encloses a dynamic", () => {
        const dynamic: Ink = boxOf(measure(6).ParentStaffLine.AbstractExpressions.find(expression =>
            expression instanceof GraphicalInstantaneousDynamicExpression).PositionAndShape);
        const drawn: Map<string, Ink> = words(6);
        expect(drawn.get("[").right).to.be.lessThan(dynamic.left);
        expect(drawn.get("]").left).to.be.greaterThan(dynamic.right);
        expect((drawn.get("[").top + drawn.get("[").bottom) / 2).to.be.closeTo((dynamic.top + dynamic.bottom) / 2, 0.5);
    });

    it("stays off the notehead around a staccato dot", () => {
        const dot: Ink = inkInside(7, true, false);
        expectAround(7, dot, false);
        const open: Ink = words(7).get("[");
        expect((open.top + open.bottom) / 2).to.be.lessThan((dot.top + dot.bottom) / 2);
    });

    it("without a sign, words in the order of their default-x", () => {
        expect([...words(8).keys()]).to.deep.equal(["[ ]"]);
    });

    it("leaves brackets with a relative-x of their own a row of words", () => {
        const accent: Ink = inkInside(9, true, false);
        for (const word of words(9).values()) {
            expect(word.bottom).to.be.lessThan(accent.bottom);
        }
    });
});
