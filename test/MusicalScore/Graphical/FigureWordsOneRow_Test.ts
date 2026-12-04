import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalUnknownExpression } from "../../../src/MusicalScore/Graphical/GraphicalUnknownExpression";

/**
 * Figures written as words below the bass, one at each eighth ("6 2 6"), stay on one row when their text doesn't come near:
 * each word reserves its text, not its margin box, in the bottom line (GraphicalUnknownExpression.updateSkyBottomLine()),
 * and only a word whose text would come within the margin of the text of a word already placed goes under it
 * (MusicSheetCalculator.keepWordsClearOfPlacedWords()). In osmd-dart's dense app layout the margin boxes of neighbouring figures
 * went down as stairs (CPE Bach, A major concerto, I/P7 m20, m32, m80); the web kept them on one row, and keeps the same rule.
 * Same as the osmd-dart test/figure_words_one_row_test.dart.
 */
describe("Figure words on one row", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    for (const width of [500, 700, 1024]) {
        it(`keeps the figures on one row unless they come near, at ${width}`, async () => {
            container = TestUtils.getDivElement(document);
            container.style.width = `${width}px`;
            osmd = TestUtils.createOpenSheetMusicDisplay(container);
            await osmd.load(TestUtils.getScore("test_figure_words_one_row.musicxml"));
            osmd.render();
            let clearWords: number = 0;
            for (const system of osmd.GraphicSheet.MusicPages[0].MusicSystems) {
                const words: GraphicalUnknownExpression[] = system.StaffLines[0].AbstractExpressions
                    .filter(e => e instanceof GraphicalUnknownExpression) as GraphicalUnknownExpression[];
                const boxes: { text: string, y: number, left: number, right: number, top: number, bottom: number }[] = words.map(w => {
                    const box: any = w.Label.PositionAndShape;
                    return {
                        text: w.Label.Label.text, y: box.AbsolutePosition.y,
                        left: box.AbsolutePosition.x + box.BorderLeft, right: box.AbsolutePosition.x + box.BorderRight,
                        top: box.AbsolutePosition.y + box.BorderTop, bottom: box.AbsolutePosition.y + box.BorderBottom,
                    };
                }).sort((a, b) => a.left - b.left);
                if (boxes.length === 0) {
                    continue;
                }
                const description: string = boxes.map(b => `${b.text}@${b.y.toFixed(2)} [${b.left.toFixed(2)},${b.right.toFixed(2)}]`).join(", ");
                const row: number = Math.min(...boxes.map(b => b.y));
                for (let i: number = 0; i < boxes.length; i++) {
                    const gapLeft: number = i === 0 ? Infinity : boxes[i].left - boxes[i - 1].right;
                    const gapRight: number = i === boxes.length - 1 ? Infinity : boxes[i + 1].left - boxes[i].right;
                    if (gapLeft > 0.5 && gapRight > 0.5) {
                        clearWords++;
                        expect(boxes[i].y, `word ${i} clear of its neighbours on the row at ${width}: ${description}`).to.be.closeTo(row, 0.01);
                    }
                    for (let j: number = i + 1; j < boxes.length; j++) {
                        const a: any = boxes[i];
                        const b: any = boxes[j];
                        const overlaps: boolean = a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
                        expect(overlaps, `${a.text} and ${b.text} at ${width}: ${description}`).to.equal(false);
                    }
                }
            }
            if (width > 500) {
                expect(clearWords).to.be.greaterThan(10);
            }
        });
    }
});
