import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/**
 * Three and more voices on a staff, two or more of them with their stems the same way:
 * - m1: E3, G2, C2, all stems up (Bach, Cello Suite No. 5, Gavotte I m4): a chord, one stem.
 * - m2: F4, A3, D3 with stems up, and a beamed C3 with its stem down (Violin Sonata No. 2, Fuga m107).
 * - m3: A3 and C2, stems down, under beamed eighths (Debussy, Harmonie du soir m33): one stem from the A3 to the C2.
 * - m4: the same with a chord (Franz, Im Sommer m25).
 * - m5: a quarter and a half an octave and more apart, stems down: no common stem.
 * - m6: dotted quarters, all stems up (Cello Suite No. 5, Allemande m38): one stem, the dots in one column.
 * - m7: a beamed dotted eighth over two eighths with flags (Violin Sonata No. 2, Grave m3): the dot to the right of the flags.
 * - m8: two quarters over a dotted quarter, all stems up (Cello Suite No. 5, Allemande m7): each voice keeps its stem and
 *   stands a little to the right of the one above.
 * - m9: four eighths with flags, all stems up, a third and more apart (Cello Suite No. 5, Prelude m217): one stem and one flag.
 * Same as the osmd-dart test/three_voices_same_stems_test.dart.
 */
describe("Three voices with stems the same way", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_three_voices_same_stems.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    /** The Vexflow notes on the first beat of a measure, the highest first. */
    const notes: (measure: number) => any[] = (measure) =>
        osmd.GraphicSheet.MeasureList[measure][0].staffEntries[0].graphicalVoiceEntries
            .map(gve => (gve as VexFlowVoiceEntry).vfStaveNote as any)
            .sort((a, b) => b.getKeyProps()[0].line - a.getKeyProps()[0].line);

    /** Both on the first and on a second render: the stems are formatted anew. */
    const onEveryRender: (check: (render: string) => void) => void = (check) => {
        check("first render");
        osmd.render();
        check("second render");
    };

    it("places three voices of different durations each a little to the right of the one above", () => {
        onEveryRender(render => {
            const voices: any[] = notes(7);
            expect(voices.map(note => note.keys[0]), render).to.deep.equal(["dn/4", "fn/3", "bn/2"]);
            expect(voices.map(note => note.getXShift()), render).to.deep.equal([0, 4, 8]);
            expect(voices.map(note => note.getStemDirection()), render).to.deep.equal([1, 1, 1]);
            expect(voices.map(note => note.getStemLength()), render).to.deep.equal([35, 35, 35]);
        });
    });

    it("draws three and more voices of the same duration with one stem and one flag", () => {
        onEveryRender(render => {
            for (const [measure, count] of [[0, 3], [1, 3], [5, 3], [8, 4]]) {
                const where: string = `${render}, m${measure + 1}`;
                const voices: any[] = notes(measure).slice(0, count);
                expect(voices.map(note => note.getStemDirection()), where).to.deep.equal(voices.map(() => 1));
                expect(voices.map(note => note.getXShift()), where).to.deep.equal(voices.map(() => 0));
                expect(voices[0].getStemLength(), where).to.equal(35);
                voices.slice(1).forEach((note, i) =>
                    expect(note.getStemExtents().topY, `${where}, end of stem ${i + 2}`).to.be.closeTo(voices[i].getYs()[0], 0.01));
                expect(voices.map(note => note.renderFlag), where).to.deep.equal(voices.map((note, i) => i === 0));
            }
        });
    });

    it("places a fourth voice's note a second below them to the right of the lowest", () => {
        onEveryRender(render => {
            const voices: any[] = notes(1);
            expect(voices.map(note => note.keys[0]), render).to.deep.equal(["fn/4", "an/3", "dn/3", "cn/3"]);
            expect(voices[3].getXShift(), render).to.be.closeTo(voices[2].getGlyphWidth(), 0.01);
            expect(voices.map(note => note.getStemDirection()), render).to.deep.equal([1, 1, 1, -1]);
        });
    });

    it("joins the stems of two of three voices, of single notes and of a chord", () => {
        onEveryRender(render => {
            for (const measure of [2, 3]) {
                const [, inner, outer]: any[] = notes(measure);
                expect(inner.getStemExtents().topY, `${render}, m${measure + 1}: end of the inner stem`).to.be.closeTo(outer.getYs()[0], 0.01);
                expect(inner.renderFlag, `${render}, m${measure + 1}: inner flag`).to.equal(false);
                expect(outer.getStemLength(), `${render}, m${measure + 1}: outer stem`).to.equal(35);
            }
        });
    });

    it("places the dots in one column, to the right of the lower voices' stems and flags", () => {
        const dotXs: (voices: any[]) => number[] = voices => voices.flatMap(note => note.getModifiers()
            .filter((modifier: any) => modifier.getCategory() === "dots")
            .map((dot: any) => note.getModifierStartXY(2, 0, { forceFlagRight: true }).x + dot.x_shift)); // 2: RIGHT
        onEveryRender(render => {
            const quarters: any[] = notes(5);
            const [first, second, third]: number[] = dotXs(quarters);
            expect(first, render).to.be.greaterThan(quarters[2].getStemX());
            expect([second, third], render).to.deep.equal([first, first]);
            const eighths: any[] = notes(6);
            expect(eighths.map(note => note.hasFlag()), render).to.deep.equal([false, true, true]);
            expect(dotXs(eighths)[0], render).to.be.greaterThan(eighths[2].getStemX() + eighths[2].flag.getMetrics().width);
        });
    });

    it("doesn't join the stems of a quarter and a half", () => {
        const [, quarter, half]: any[] = notes(4);
        expect([quarter.duration, half.duration]).to.deep.equal(["q", "h"]);
        expect(quarter.getStemLength()).to.equal(35);
        expect(quarter.getStemExtents().topY).to.be.lessThan(half.getYs()[0] - 5);
    });
});
