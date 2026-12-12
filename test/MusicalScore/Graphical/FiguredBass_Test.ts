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
            [1, 0, "7\n5+", null],
            [1, 0.25, "6", ["slash"]],
            [1, 0.5, "6", null],
            [2, 0, "6\n♭", null],
            [2, 0.25, "4+\n3♭", null],
            [2, 0.5, "♯", null],
            [3, 0.25, "9", ["back-slash"]],
            [3, 0.5, "4", null],
            [3, 0.5, "7\n5", ["vertical", ""]],
        ]);
    });

    it("draw the strokes through their numbers", () => {
        const unit: number = 10 * osmd.zoom;
        const svg: DOMRect = container.querySelector("svg").getBoundingClientRect();
        const lines: DOMRect[] = Array.from(container.querySelectorAll("svg .vf-line")).map(line => line.getBoundingClientRect());
        const stroked: GraphicalUnknownExpression[] = figures().filter(f => f.Label.FigureStrokes);
        expect(stroked.length).to.equal(3);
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
            expect(strokes.length, `one stroke at "${figure.Label.Label.text}"`).to.equal(1);
            // through the first line of the figure (the 7 of 7 over 5; the stroke of a 9 ends under its baseline), not
            //   longer than about the number
            expect(strokes[0].bottom - svg.top).to.be.lessThan(top + figure.Label.Label.fontHeight * unit * 1.25);
            expect(strokes[0].width).to.be.lessThan(width * 1.5);
            expect(strokes[0].right - svg.left, "through the number").to.be.greaterThan(left);
            expect(strokes[0].left - svg.left, "through the number").to.be.lessThan(right);
        }
    });

    it("place the stroke on the part of the number it is printed through", () => {
        const widthOf: (part: string) => number = part => part.length * 10;
        const digit: number = 20 * 0.66;
        // across the top of a 6, down to the right; after the sign before the number
        let ends: any = VexFlowMusicSheetDrawer.figureStrokeLine("slash", "♯6", 10, 100, 20, widthOf);
        expect([ends[0].x, ends[0].y, ends[1].x, ends[1].y].map(value => Math.round(value * 100) / 100)).to.deep.equal(
            [20, Math.round((100 - 1.1 * digit) * 100) / 100, 31, Math.round((100 - 0.66 * digit) * 100) / 100]);
        // across the tail of a 9
        ends = VexFlowMusicSheetDrawer.figureStrokeLine("back-slash", "9", 10, 100, 20, widthOf);
        expect(ends[0].y).to.be.lessThan(ends[1].y);
        expect(ends[1].y, "below the baseline").to.be.greaterThan(100);
        // down through the bar of a 7
        ends = VexFlowMusicSheetDrawer.figureStrokeLine("vertical", "7", 10, 100, 20, widthOf);
        expect(ends[0].x).to.equal(ends[1].x);
        expect(ends[0].y, "from over the number").to.be.lessThan(100 - digit);
        // a slash through another number goes up through its middle
        ends = VexFlowMusicSheetDrawer.figureStrokeLine("slash", "4", 10, 100, 20, widthOf);
        expect(ends[0].y).to.be.greaterThan(ends[1].y);
        expect(VexFlowMusicSheetDrawer.figureStrokeLine("slash", "♯", 10, 100, 20, widthOf)).to.equal(undefined);
        expect(VexFlowMusicSheetDrawer.figureStrokeLine("", "6", 10, 100, 20, widthOf)).to.equal(undefined);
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
