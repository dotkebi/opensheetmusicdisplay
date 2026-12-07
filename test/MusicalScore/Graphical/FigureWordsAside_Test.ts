import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalUnknownExpression } from "../../../src/MusicalScore/Graphical/GraphicalUnknownExpression";
import { MusicSheetCalculator } from "../../../src/MusicalScore/Graphical/MusicSheetCalculator";

/**
 * A figured bass figure written as words that starts within reach of the text of the figure before it moves aside, to its
 * margin after that text, where it went under it: the notes' spacing doesn't know the figures, and on two quarters 2.6 units
 * apart "6/5" after "7♮/5" (2.6 units wide) went under the whole stack, the bass reading "7♮ 5 6 5" from top to bottom
 * (C.P.E. Bach, Concerto in A major Wq 172 III m258; II m45, m80). A stacked figure reaches one line's margin to its sides, as
 * a figure of one line (MusicSheetCalculator.wordsReach(), moveFigureAsideOfPlacedWords()). Further than 0.3 font heights it
 * still goes under the text: "6" a quarter after "3♭" at the middle of a half (II m36).
 * Same as the osmd-dart test/figure_words_aside_test.dart.
 */
describe("Figure words within reach of the figure before them", () => {
    interface Word { text: string, system: number, left: number, right: number, top: number, bottom: number, margin: number, fontHeight: number }

    /** The figures of the fixture at the given width, in the order of the music; with aside false, where they are without
     *  moving aside. */
    async function figures(width: number, aside: boolean): Promise<Word[]> {
        const max: number = MusicSheetCalculator.FigureAsideMaxFontHeights;
        if (!aside) {
            MusicSheetCalculator.FigureAsideMaxFontHeights = 0;
        }
        const container: HTMLElement = TestUtils.getDivElement(document);
        container.style.width = `${width}px`;
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(container);
        try {
            await osmd.load(TestUtils.getScore("test_figure_words_aside.musicxml"));
            osmd.render();
            const words: Word[] = [];
            const systems: any[] = osmd.GraphicSheet.MusicPages[0].MusicSystems;
            for (let system: number = 0; system < systems.length; system++) {
                const ofSystem: GraphicalUnknownExpression[] = (systems[system].StaffLines[0].AbstractExpressions
                    .filter((e: any) => e instanceof GraphicalUnknownExpression) as GraphicalUnknownExpression[])
                    .sort((a, b) => a.sourceMultiExpression.AbsoluteTimestamp.RealValue -
                        b.sourceMultiExpression.AbsoluteTimestamp.RealValue);
                for (const word of ofSystem) {
                    const box: any = word.Label.PositionAndShape;
                    const lines: number = word.Label.Label.text.split("\n").length;
                    words.push({
                        text: word.Label.Label.text.replace(/\n/g, "/"), system,
                        left: box.AbsolutePosition.x + box.BorderLeft, right: box.AbsolutePosition.x + box.BorderRight,
                        top: box.AbsolutePosition.y + box.BorderTop, bottom: box.AbsolutePosition.y + box.BorderBottom,
                        margin: (box.BorderLeft - box.BorderMarginLeft) / lines, fontHeight: word.Label.Label.fontHeight,
                    });
                }
            }
            return words;
        } finally {
            MusicSheetCalculator.FigureAsideMaxFontHeights = max;
            osmd.clear();
            container.remove();
        }
    }

    const describeWords: (words: Word[]) => string = (words: Word[]) =>
        words.map(w => `${w.text} x[${w.left.toFixed(2)},${w.right.toFixed(2)}] y ${w.top.toFixed(2)}`).join(", ");

    it("takes figures and accidental signs for figures, not words", () => {
        for (const text of ["6", "7♮\n5", "♯", "6\n5\n♭", "(6)", "4+"]) {
            expect(MusicSheetCalculator.isFigureWords(text), text).to.equal(true);
        }
        for (const text of ["p", "Solo", "a 2", "2 Fl.", "I.", "", " ", "-"]) {
            expect(MusicSheetCalculator.isFigureWords(text), text).to.equal(false);
        }
    });

    let movedAside: number = 0;
    let stackedBeside: number = 0;
    for (const width of [500, 600, 820, 1024]) {
        it(`moves a figure within reach of the one before it aside, at ${width}`, async () => {
            const before: Word[] = await figures(width, false);
            const words: Word[] = await figures(width, true);
            expect(words.length).to.equal(before.length);
            for (let i: number = 0; i < words.length; i++) {
                const word: Word = words[i];
                const was: Word = before[i];
                expect(word.text).to.equal(was.text);
                const others: Word[] = words.filter((other, j) => j !== i && other.system === word.system);
                const reason: string = `${word.text} (was ${describeWords([was])}) at ${width}: ${describeWords([word, ...others])}`;
                // no text in another
                for (const other of others) {
                    const inEachOther: boolean = Math.min(word.right, other.right) > Math.max(word.left, other.left) &&
                        Math.min(word.bottom, other.bottom) > Math.max(word.top, other.top);
                    expect(inEachOther, reason).to.equal(false);
                }
                const shift: number = word.left - was.left;
                if (Math.abs(shift) < 0.0005) {
                    continue;
                }
                // moved aside: no further than 0.3 font heights, nearer the staff than it was, to its margin after the text before it
                movedAside++;
                expect(shift, reason).to.be.greaterThan(0);
                expect(shift, reason).to.be.at.most(0.3 * word.fontHeight + 0.002);
                expect(word.top, reason).to.be.lessThan(was.top - 0.01);
                expect(others.some(other => Math.abs(word.left - (other.right + word.margin)) < 0.002), reason).to.equal(true);
            }
            // a stacked figure one line's margin from the text before it, less than its box's margin (two lines'), is beside it,
            //   not under it
            for (let i: number = 1; i < words.length; i++) {
                const word: Word = words[i];
                const previous: Word = words[i - 1];
                const gap: number = word.left - previous.right;
                if (word.system === previous.system && word.text.includes("/") && gap >= word.margin - 0.001 && gap < 2 * word.margin) {
                    stackedBeside++;
                    expect(word.top, `at ${width}: ${describeWords([previous, word])}`).to.be.lessThan(previous.bottom - 0.01);
                }
            }
        });
    }

    it("had figures within reach that moved aside", () => {
        expect(movedAside).to.be.greaterThan(3);
        expect(stackedBeside).to.be.greaterThan(3);
    });
});
