import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalExpressionDashes } from "../../../src/MusicalScore/Graphical/GraphicalExpressionDashes";
import { GraphicalUnknownExpression } from "../../../src/MusicalScore/Graphical/GraphicalUnknownExpression";
import { VexFlowMusicSheetDrawer } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMusicSheetDrawer";

/**
 * The figures of a <figured-bass> were not read: a raised 5 ("5+"), a 6 with a stroke through it and an extension line
 * cannot be written as words, so files that write their figures as words give them as <figured-bass> and they were
 * missing from the page.
 * m1: words "7" over an empty line with the figures 7 and raised 5 (the words become the figures); a 6 with a stroke
 *     (no words: a text of its own); words "6" with the same figure 6 (drawn once).
 * m2: over a half note the figures 6 over a flat and, after their <duration>, raised 4 over 3 flat, with the words
 *     "6 over a flat" and "3 flat" (the plain figure only); a sharp with an extension line to the second note of m3.
 * m3: a 9 with a back-slash; words "4" with the figures 7 with a vertical stroke over 5 (not the same: both drawn).
 * Same fixture and checks as osmd-dart test/figured_bass_test.dart.
 */
describe("Figured bass (<figured-bass>)", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_figured_bass.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd?.clear();
        container?.remove();
    });
    const staffLine: () => any = () => osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0];
    const figures: () => GraphicalUnknownExpression[] = () =>
        (staffLine().AbstractExpressions as any[]).filter(e => e instanceof GraphicalUnknownExpression)
            .sort((a, b) => a.sourceMultiExpression.AbsoluteTimestamp.RealValue - b.sourceMultiExpression.AbsoluteTimestamp.RealValue ||
                a.Label.Label.text.localeCompare(b.Label.Label.text));

    it("are read as texts, a line for each figure, at the time of their note", () => {
        expect(figures().map(figure => [
            figure.sourceMultiExpression.SourceMeasureParent.MeasureNumber,
            figure.sourceMultiExpression.Timestamp.RealValue,
            figure.Label.Label.text,
            figure.Label.FigureStrokes ?? null,
        ])).to.deep.equal([
            [1, 0, "7\n5+", ["", "plus"]],
            [1, 0.25, "6", ["slash"]],
            [1, 0.5, "6", null],
            [2, 0, "6\n♭", null],
            [2, 0.25, "4+\n3♭", ["plus", ""]],
            [2, 0.5, "♯", null],
            [3, 0.25, "9", ["back-slash"]],
            [3, 0.5, "4", null],
            [3, 0.5, "7\n5", ["vertical", ""]],
        ]);
    });

    it("draw the strokes through their numbers and the cross of a raised number", () => {
        const unit: number = 10 * osmd.zoom;
        const svg: DOMRect = container.querySelector("svg").getBoundingClientRect();
        const lines: DOMRect[] = Array.from(container.querySelectorAll("svg .vf-line")).map(line => line.getBoundingClientRect());
        const stroked: GraphicalUnknownExpression[] = figures().filter(f => f.Label.FigureStrokes);
        expect(stroked.map(figure => figure.Label.FigureStrokes.join(","))).to.have.members(
            [",plus", "slash", "plus,", "back-slash", "vertical,"]);
        for (const figure of stroked) {
            const box: any = figure.Label.PositionAndShape;
            const left: number = (box.AbsolutePosition.x + box.BorderLeft) * unit;
            const right: number = (box.AbsolutePosition.x + box.BorderRight) * unit;
            const top: number = (box.AbsolutePosition.y + box.BorderTop) * unit;
            const bottom: number = (box.AbsolutePosition.y + box.BorderBottom) * unit;
            const width: number = right - left;
            const strokes: DOMRect[] = lines.filter(line =>
                line.left - svg.left > left - width && line.right - svg.left < right + width &&
                line.top - svg.top > top - unit && line.bottom - svg.top < bottom + unit);
            const text: string = figure.Label.Label.text;
            // a stroke through the number; a raised number ("5+"): its arm drawn on and the short stroke across it
            const plus: boolean = figure.Label.FigureStrokes.includes("plus");
            expect(strokes.length, `the strokes at "${text}"`).to.equal(plus ? 2 : 1);
            for (const stroke of strokes) {
                expect(stroke.width).to.be.lessThan(width * 1.5);
                expect(stroke.right - svg.left, "at the number").to.be.greaterThan(left);
                expect(stroke.left - svg.left, "at the number").to.be.lessThan(right);
            }
            if (plus) {
                // the cross is in the room of the "+", which is not drawn as text: after the number, within the label
                const cross: DOMRect = strokes.find(stroke => stroke.height > stroke.width);
                const arm: DOMRect = strokes.find(stroke => stroke.width > stroke.height);
                expect(cross.left - svg.left).to.be.greaterThan(left + width * 0.4);
                expect(arm.right - svg.left).to.be.lessThan(right + 1);
                expect(cross.top).to.be.lessThan(arm.top);
                expect(cross.bottom).to.be.greaterThan(arm.bottom);
                const drawn: string[] = Array.from(container.querySelectorAll("svg text")).map(node => node.textContent);
                expect(drawn.some(line => line.includes("+")), "no + as text").to.equal(false);
            } else {
                // through the first line of the figure (the stroke of a 9 ends under its baseline)
                expect(strokes[0].bottom - svg.top).to.be.lessThan(top + figure.Label.Label.fontHeight * unit * 1.25);
            }
        }
    });

    it("place the stroke on the part of the number it is printed through", () => {
        const widthOf: (part: string) => number = part => part.length * 10;
        const digit: number = 20 * 0.66;
        const round: (value: number) => number = value => Math.round(value * 100) / 100;
        const one: (stroke: string, text: string) => any = (stroke, text) => {
            const strokes: any[] = VexFlowMusicSheetDrawer.figureStrokeLines(stroke, text, 10, 100, 20, widthOf);
            expect(strokes.length).to.equal(1);
            return strokes[0];
        };
        // across the top of a 6, down to the right; after the sign before the number
        let ends: any = one("slash", "♯6");
        expect([ends[0].x, ends[0].y, ends[1].x, ends[1].y].map(round)).to.deep.equal(
            [20, round(100 - 1.1 * digit), 31, round(100 - 0.66 * digit)]);
        // across the tail of a 9
        ends = one("back-slash", "9");
        expect(ends[0].y).to.be.lessThan(ends[1].y);
        expect(ends[1].y, "below the baseline").to.be.greaterThan(100);
        // down through the bar of a 7
        ends = one("vertical", "7");
        expect(ends[0].x).to.equal(ends[1].x);
        expect(ends[0].y, "from over the number").to.be.lessThan(100 - digit);
        // a slash through another number goes up through its middle
        ends = one("slash", "4");
        expect(ends[0].y).to.be.greaterThan(ends[1].y);
        expect(VexFlowMusicSheetDrawer.figureStrokeLines("slash", "♯", 10, 100, 20, widthOf)).to.deep.equal([]);
        expect(VexFlowMusicSheetDrawer.figureStrokeLines("", "6", 10, 100, 20, widthOf)).to.deep.equal([]);
        // a raised 5: its top drawn on to the right, through the room of the "+", and a short stroke across it;
        //   a raised 4: the same on its bar
        const five: any[] = VexFlowMusicSheetDrawer.figureStrokeLines("plus", "5+", 10, 100, 20, widthOf);
        expect(five.length).to.equal(2);
        expect(five[0][0].y).to.equal(five[0][1].y);
        expect(round(five[0][0].y)).to.equal(round(100 - 0.96 * digit));
        expect(five[0][0].x).to.be.lessThan(20);
        expect(five[0][1].x).to.be.greaterThan(20);
        expect(five[0][1].x).to.be.at.most(30);
        expect(five[1][0].x).to.equal(five[1][1].x);
        expect(five[1][0].x).to.be.greaterThan(20);
        expect(five[1][0].y).to.be.lessThan(five[0][0].y);
        expect(five[1][1].y).to.be.greaterThan(five[0][0].y);
        const four: any[] = VexFlowMusicSheetDrawer.figureStrokeLines("plus", "4+", 10, 100, 20, widthOf);
        expect(round(four[0][0].y)).to.equal(round(100 - 0.27 * digit));
    });

    it("draw the extension line from its figure to the figure that ends it", () => {
        const lines: GraphicalExpressionDashes[] = staffLine().ExpressionDashes;
        expect(lines.length).to.equal(1);
        const line: GraphicalExpressionDashes = lines[0];
        const sharp: GraphicalUnknownExpression = figures().find(figure => figure.Label.Label.text === "♯");
        expect(line.Expression).to.equal(sharp.sourceMultiExpression.UnknownList[0]);
        expect(line.Expression.DashesLineType).to.equal("solid");
        expect(line.StartHook).to.equal(undefined);
        expect(line.EndHook).to.equal(undefined);
        expect(line.calculateStrokes(osmd.EngravingRules).length, "one line, not dashes").to.equal(1);
        const box: any = sharp.Label.PositionAndShape;
        expect(line.Start.x, "after the sharp").to.be.greaterThan(box.RelativePosition.x + box.BorderRight);
        expect(line.Start.y, "at the height of the sharp").to.be.within(
            box.RelativePosition.y + box.BorderTop, box.RelativePosition.y + box.BorderBottom);
        // to the second note of m3 (the figure with the stop), past the first
        const measure: any = osmd.GraphicSheet.MeasureList[2][0];
        const noteX: (index: number) => number = index =>
            measure.PositionAndShape.RelativePosition.x + measure.staffEntries[index].PositionAndShape.RelativePosition.x;
        expect(line.End.x).to.be.greaterThan(noteX(0));
        expect(line.End.x).to.be.lessThan(noteX(1) + 0.5);
    });
});
