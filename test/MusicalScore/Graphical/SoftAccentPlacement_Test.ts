import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { AbstractGraphicalExpression } from "../../../src/MusicalScore/Graphical/AbstractGraphicalExpression";
import { GraphicalContinuousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalContinuousDynamicExpression";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { PlacementEnum } from "../../../src/MusicalScore/VoiceData/Expressions/AbstractExpression";

/**
 * Soft accents ("<>") of two voices at one time, one above the staff and one below (Schumann, Op. 70, piano m42-43).
 * Same fixture and checks as osmd-dart test/soft_accent_placement_test.dart.
 */
describe("Soft accents above and below a staff at one time", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1000px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_soft_accent_both_sides.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });
    const staffLine: () => StaffLine = () => osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0];
    const dynamics: () => GraphicalContinuousDynamicExpression[] = () => staffLine().AbstractExpressions.filter(
        (e: AbstractGraphicalExpression) => e instanceof GraphicalContinuousDynamicExpression) as GraphicalContinuousDynamicExpression[];
    const accents: (measure: number, placement: PlacementEnum) => GraphicalContinuousDynamicExpression[] = (measure, placement) =>
        dynamics().filter(e => e.IsSoftAccent && e.Placement === placement && e.StartMeasure.MeasureNumber === measure);
    const xs: (e: GraphicalContinuousDynamicExpression) => number[] = e => e.Lines.map(l => l.Start.x).concat(e.Lines.map(l => l.End.x));
    const ys: (e: GraphicalContinuousDynamicExpression) => number[] = e => e.Lines.map(l => l.Start.y).concat(e.Lines.map(l => l.End.y));

    it("draws both with two halves side by side, at the same x", () => {
        for (const measure of [1, 2]) {
            const [above]: GraphicalContinuousDynamicExpression[] = accents(measure, PlacementEnum.Above);
            const [below]: GraphicalContinuousDynamicExpression[] = accents(measure, PlacementEnum.Below);
            for (const accent of [above, below]) {
                expect(accent.Lines.length).to.equal(4);
                const opening: number[] = accent.Lines.slice(0, 2).flatMap(l => [l.Start.x, l.End.x]);
                const closing: number[] = accent.Lines.slice(2).flatMap(l => [l.Start.x, l.End.x]);
                expect(Math.max(...opening) - Math.min(...opening), `m${measure} "<" width`).to.be.greaterThan(0.5);
                expect(Math.max(...closing) - Math.min(...closing), `m${measure} ">" width`).to.be.greaterThan(0.5);
                expect(Math.max(...opening), `m${measure} "<" before ">"`).to.be.lessThan(Math.min(...closing));
            }
            expect(Math.min(...xs(below))).to.be.closeTo(Math.min(...xs(above)), 0.01);
            expect(Math.max(...xs(below))).to.be.closeTo(Math.max(...xs(above)), 0.01);
        }
    });

    it("keeps the lower one between the notes and a word at its note", () => {
        const [below]: GraphicalContinuousDynamicExpression[] = accents(2, PlacementEnum.Below);
        const word: GraphicalContinuousDynamicExpression = dynamics().find(e => e.IsVerbal);
        const wordTop: number = word.PositionAndShape.RelativePosition.y + word.PositionAndShape.BorderTop;
        expect(Math.max(...ys(below))).to.be.lessThan(wordTop);
        // clear of the lower voice's down stem
        expect(Math.min(...ys(below))).to.be.greaterThan(8);
    });
});
