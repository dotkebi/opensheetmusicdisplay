import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { BoundingBox } from "../../../src/MusicalScore/Graphical/BoundingBox";
import { GraphicalContinuousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalContinuousDynamicExpression";
import { GraphicalInstantaneousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalInstantaneousDynamicExpression";
import { GraphicalInstantaneousTempoExpression } from "../../../src/MusicalScore/Graphical/GraphicalInstantaneousTempoExpression";
import { GraphicalLabel } from "../../../src/MusicalScore/Graphical/GraphicalLabel";
import { MusicSheetCalculator } from "../../../src/MusicalScore/Graphical/MusicSheetCalculator";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { CrossStaffBeam } from "../../../src/MusicalScore/Graphical/VexFlow/CrossStaffBeam";
import { CrossStaffCurve } from "../../../src/MusicalScore/Graphical/VexFlow/CrossStaffCurve";
import { ClearanceBox, CrossStaffExpressionClearance } from "../../../src/MusicalScore/Graphical/VexFlow/CrossStaffExpressionClearance";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { InstantaneousTempoExpression } from "../../../src/MusicalScore/VoiceData/Expressions/InstantaneousTempoExpression";

/**
 * Places of words, dynamics, dashes and wedges, each as in the prints (same fixtures and checks as osmd-dart
 * test/words_and_dynamics_places_test.dart).
 *
 * test_words_dynamics_places.musicxml (violoncello): m1 "p" and "dol:" a quarter later (Brahms, Sonata Op.38 I m255), m2 "dol"
 * and a crescendo of the same time (I m248), m3 slurs over the first two notes of triplets (I m22), m5 "fp" at the end of a slur
 * (I m229), m6 "f" at the end of the last measure of a line, over an "f" at the start of the next line (Rieding, Concertino
 * op. 21, violin m331), m8-9 a crescendo over a line end up to "sf" (Brahms III m180-181), m10 "Allegretto D. C. sin' al Fine."
 * below (II m115), m11-14 words, their dashes three measures later (Sitt, Albumblätter Op.39 III m73-76).
 *
 * test_words_dynamics_places_piano.musicxml (violin, piano): m2-3 words at the end of a measure, their dashes over a measure of rests (Sitt I m50-51),
 * m4 and m6 crescendos from the first note of a beam rising
 * into the staff above, through its stems or its slur (Sitt I m42, m40), m8 "poco" and the "f" after rests (Brahms III m132).
 */
describe("Places of words, dynamics, dashes and wedges", () => {
    const containers: HTMLElement[] = [];
    afterEach(() => {
        containers.splice(0).forEach(c => c.remove());
    });
    async function render(file: string, width: number = 1200): Promise<OpenSheetMusicDisplay> {
        const container: HTMLElement = TestUtils.getDivElement(document);
        container.style.width = `${width}px`;
        containers.push(container);
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
        await osmd.load(TestUtils.getScore(file));
        osmd.render();
        return osmd;
    }
    const solo: (width?: number) => Promise<OpenSheetMusicDisplay> = width => render("test_words_dynamics_places.musicxml", width);
    const piano: (width?: number) => Promise<OpenSheetMusicDisplay> = width => render("test_words_dynamics_places_piano.musicxml", width);
    const measure: (osmd: OpenSheetMusicDisplay, m: number, staff?: number) => VexFlowMeasure =
        (osmd, m, staff = 0) => osmd.GraphicSheet.MeasureList[m - 1][staff] as VexFlowMeasure;
    const lineOf: (osmd: OpenSheetMusicDisplay, m: number, staff?: number) => StaffLine =
        (osmd, m, staff = 0) => measure(osmd, m, staff).ParentStaffLine;
    function dynamicOf(osmd: OpenSheetMusicDisplay, m: number, staff: number = 0): GraphicalInstantaneousDynamicExpression {
        return lineOf(osmd, m, staff).AbstractExpressions.find(e => e instanceof GraphicalInstantaneousDynamicExpression &&
            e.InstantaneousDynamic.ParentMultiExpression.SourceMeasureParent.MeasureNumber === m) as GraphicalInstantaneousDynamicExpression;
    }
    function label(osmd: OpenSheetMusicDisplay, m: number, text: string, staff: number = 0): GraphicalLabel {
        const labels: GraphicalLabel[] = lineOf(osmd, m, staff).AbstractExpressions
            .map(e => (e as any).GraphicalLabel ?? (e as any).Label).filter(l => l?.Label?.text === text);
        expect(labels.length, text).to.be.greaterThan(0);
        return labels[0];
    }
    const baseline: (l: GraphicalLabel) => number = l =>
        l.PositionAndShape.AbsolutePosition.y + MusicSheetCalculator.labelBaselineOffset(l);
    const left: (b: BoundingBox) => number = b => b.AbsolutePosition.x + b.BorderLeft;
    const right: (b: BoundingBox) => number = b => b.AbsolutePosition.x + b.BorderRight;
    function wedges(osmd: OpenSheetMusicDisplay, m: number, staff: number = 0): GraphicalContinuousDynamicExpression[] {
        return lineOf(osmd, m, staff).AbstractExpressions.filter(e => e instanceof GraphicalContinuousDynamicExpression &&
            !e.IsVerbal && e.Lines.length === 2) as GraphicalContinuousDynamicExpression[];
    }
    const wedgeXs: (w: GraphicalContinuousDynamicExpression) => number[] = w =>
        w.Lines.flatMap(l => [l.Start.x, l.End.x]).map(x => x + w.ParentStaffLine.PositionAndShape.AbsolutePosition.x);
    const wedgeYs: (w: GraphicalContinuousDynamicExpression) => number[] = w =>
        w.Lines.flatMap(l => [l.Start.y, l.End.y]).map(y => y + w.ParentStaffLine.PositionAndShape.AbsolutePosition.y);

    it("puts words at the end of a dynamic shortly before them after it on its line", async () => {
        for (const width of [700, 900, 1200]) {
            const osmd: OpenSheetMusicDisplay = await solo(width);
            const dynamic: GraphicalLabel = dynamicOf(osmd, 1).Label;
            const words: GraphicalLabel = label(osmd, 1, "dol:");
            expect(baseline(words), `${width}`).to.be.closeTo(baseline(dynamic), 0.02);
            expect(left(words.PositionAndShape), `${width}`).to.be.at.least(right(dynamic.PositionAndShape) - 0.01);
        }
    });

    it("puts dol before a crescendo of the same time, on its row", async () => {
        const osmd: OpenSheetMusicDisplay = await solo();
        const words: BoundingBox = label(osmd, 2, "dol").PositionAndShape;
        const wedge: GraphicalContinuousDynamicExpression = wedges(osmd, 2)[0];
        expect(Math.min(...wedgeXs(wedge))).to.be.at.least(right(words) - 0.01);
        const tip: number = (Math.min(...wedgeYs(wedge)) + Math.max(...wedgeYs(wedge))) / 2;
        expect(tip).to.be.greaterThan(words.AbsolutePosition.y + words.BorderTop);
        expect(tip).to.be.lessThan(words.AbsolutePosition.y + words.BorderBottom);
    });

    it("puts poco before the f after rests, on its line", async () => {
        const osmd: OpenSheetMusicDisplay = await piano();
        const words: GraphicalLabel = label(osmd, 8, "poco", 1);
        const dynamic: GraphicalLabel = dynamicOf(osmd, 8, 1).Label;
        expect(baseline(words)).to.be.closeTo(baseline(dynamic), 0.02);
        expect(right(words.PositionAndShape)).to.be.at.most(left(dynamic.PositionAndShape) + 0.01);
    });

    it("keeps a tuplet number off the end of the slur beside it", async () => {
        for (let width: number = 600; width <= 1400; width += 50) {
            const osmd: OpenSheetMusicDisplay = await solo(width);
            const m: VexFlowMeasure = measure(osmd, 3);
            const inks: any[] = m.TupletNumberInk;
            expect(inks.length).to.equal(2);
            for (const ink of inks) {
                const slurs: any[] = m.ParentStaffLine.GraphicalSlurs.filter(s => s.bezierEndPt.x < ink.left &&
                    s.bezierEndPt.x >= ink.left - VexFlowMeasure.TupletNumberSideClearance);
                for (const slur of slurs) {
                    // (as drawn: raised over the slur)
                    expect(ink.bottom - (ink.raise ?? 0), `${width}`).to.be.at.most(slur.bezierEndPt.y);
                }
            }
        }
    });

    it("keeps the glyphs of a dynamic off the slur under them", async () => {
        for (const width of [800, 900, 1000, 1200, 1400]) {
            const osmd: OpenSheetMusicDisplay = await solo(width);
            const dynamic: GraphicalInstantaneousDynamicExpression = dynamicOf(osmd, 5);
            const box: BoundingBox = dynamic.PositionAndShape;
            const origin: PointF2D = box.RelativePosition;
            const glyphs: ClearanceBox = CrossStaffExpressionClearance.dynamicBox(new ClearanceBox(
                origin.x + box.BorderLeft, origin.y + box.BorderTop, origin.x + box.BorderRight, origin.y + box.BorderBottom), "fp");
            const under: PointF2D[] = lineOf(osmd, 5).GraphicalSlurs.flatMap(s => s.topEdge())
                .filter(point => point.x >= glyphs.left && point.x <= glyphs.right);
            expect(under.length).to.be.greaterThan(0);
            expect(glyphs.bottom, `${width}`).to.be.at.most(Math.min(...under.map(point => point.y)) - 0.2);
        }
    });

    it("keeps a dynamic at the end of the last measure of a line there", async () => {
        const osmd: OpenSheetMusicDisplay = await solo();
        const line: StaffLine = lineOf(osmd, 6);
        expect(lineOf(osmd, 7)).not.to.equal(line);
        const dynamic: BoundingBox = dynamicOf(osmd, 6).PositionAndShape;
        const last: BoundingBox = measure(osmd, 6).staffEntries[6].PositionAndShape;
        expect(dynamic.AbsolutePosition.x).to.be.greaterThan(last.AbsolutePosition.x);
        expect(dynamic.AbsolutePosition.x + dynamic.BorderRight).to.be.at.most(
            line.PositionAndShape.AbsolutePosition.x + line.PositionAndShape.Size.width);
    });

    it("ends the second part of a wedge split at a line end before the dynamic at its stop", async () => {
        const osmd: OpenSheetMusicDisplay = await solo();
        expect(lineOf(osmd, 9)).not.to.equal(lineOf(osmd, 8));
        const wedge: GraphicalContinuousDynamicExpression = wedges(osmd, 9)[0];
        const dynamic: BoundingBox = dynamicOf(osmd, 9).PositionAndShape;
        expect(Math.max(...wedgeXs(wedge))).to.be.at.most(left(dynamic));
        const middle: number = (Math.min(...wedgeYs(wedge)) + Math.max(...wedgeYs(wedge))) / 2;
        expect(middle).to.be.greaterThan(dynamic.AbsolutePosition.y + dynamic.BorderTop);
        expect(middle).to.be.lessThan(dynamic.AbsolutePosition.y + dynamic.BorderBottom);
    });

    it("leaves the way back to a section below where it is written", async () => {
        const osmd: OpenSheetMusicDisplay = await solo();
        const line: StaffLine = lineOf(osmd, 10);
        const words: GraphicalInstantaneousTempoExpression = line.AbstractExpressions.find(
            e => e instanceof GraphicalInstantaneousTempoExpression) as GraphicalInstantaneousTempoExpression;
        const box: BoundingBox = words.GraphicalLabel.PositionAndShape;
        expect(box.AbsolutePosition.y + box.BorderTop).to.be.greaterThan(line.PositionAndShape.AbsolutePosition.y + 4);
        for (const jump of ["Allegretto D: C: sin’ al Fine.", "Allegro da capo", "D.S. al Coda", "Tempo I dal segno"]) {
            expect(InstantaneousTempoExpression.isJumpInstruction(jump), jump).to.equal(true);
        }
        for (const tempo of ["Allegretto", "Adagio cantabile", "Andante con moto", "Andante c.s."]) {
            expect(InstantaneousTempoExpression.isJumpInstruction(tempo), tempo).to.equal(false);
        }
    });

    it("draws the dashes of a gradual change that start three measures after the words", async () => {
        const osmd: OpenSheetMusicDisplay = await solo();
        const line: StaffLine = lineOf(osmd, 14);
        expect(line.ExpressionDashes.length).to.equal(1);
        const m: BoundingBox = measure(osmd, 14).PositionAndShape;
        expect(line.ExpressionDashes[0].End.x).to.be.greaterThan(m.RelativePosition.x);
    });

    it("makes room for dashes after words that go on over the barline into a measure of rests", async () => {
        for (const width of [700, 1200]) {
            const osmd: OpenSheetMusicDisplay = await piano(width);
            const line: StaffLine = lineOf(osmd, 3, 1);
            const x: number = measure(osmd, 3, 1).PositionAndShape.RelativePosition.x;
            const dashes: any[] = line.ExpressionDashes.filter(e => e.End.x > x);
            expect(dashes.length, `${width}`).to.equal(1);
            expect(dashes[0].calculateStrokes(osmd.EngravingRules).length, `${width}`).to.be.at.least(1);
        }
    });

    it("starts a crescendo after the stems or the slur of the beam that crosses its start", async () => {
        for (const width of [900, 1200]) {
            const osmd: OpenSheetMusicDisplay = await piano(width);
            for (const m of [4, 6]) {
                const line: StaffLine = lineOf(osmd, m, 1);
                const curves: Set<CrossStaffCurve> = new Set<CrossStaffCurve>();
                const beams: Set<CrossStaffBeam> = new Set<CrossStaffBeam>();
                for (const staffLine of line.ParentMusicSystem.StaffLines) {
                    for (const each of staffLine.Measures as VexFlowMeasure[]) {
                        each.crossStaffCurves.filter(c => c.rendered).forEach(c => curves.add(c));
                        each.crossStaffBeams.forEach(b => beams.add(b));
                    }
                }
                const clearance: CrossStaffExpressionClearance = CrossStaffExpressionClearance.build(
                    curves, beams, line.ParentMusicSystem.StaffLines, osmd.EngravingRules.SamplingUnit, 10);
                const at: BoundingBox = measure(osmd, m, 1).PositionAndShape;
                const wedge: GraphicalContinuousDynamicExpression = wedges(osmd, m, 1).find(w =>
                    Math.max(...wedgeXs(w)) > at.AbsolutePosition.x && Math.max(...wedgeXs(w)) <= at.AbsolutePosition.x + at.Size.width + 0.5);
                const [l, r] = [Math.min(...wedgeXs(wedge)), Math.max(...wedgeXs(wedge))];
                const [top, bottom] = [Math.min(...wedgeYs(wedge)), Math.max(...wedgeYs(wedge))];
                const move: any = clearance.wedgeOffset(l, r, top, bottom, l, []);
                expect(move, `m${m} at ${width}`).not.to.equal(undefined);
                expect(move.dy, `m${m} at ${width}`).to.equal(0);
                expect(move.tipX, `m${m} at ${width}`).to.be.greaterThan(l + 1);
                expect(move.tipX - l, `m${m} at ${width}`).to.be.at.most((r - l) / 2);
                expect((osmd as any).drawer.crossStaffWedgeEnds.get(wedge).tipX).to.be.closeTo(move.tipX, 0.01);
            }
        }
    });

    it("puts words between two stems of chords on both staves with hardly more room than they need", async () => {
        for (let width: number = 700; width <= 1500; width += 50) {
            const osmd: OpenSheetMusicDisplay = await piano(width);
            const words: GraphicalLabel = label(osmd, 9, "ritard.", 1);
            const box: BoundingBox = words.PositionAndShape;
            const dx: number = osmd.Drawer.CrossStaffExpressionShifts.get(words) ?? 0;
            const stems: number[] = [1.5, 2.5].map(beat => (measure(osmd, 9, 1).staffEntries
                .find(e => Math.abs(e.relInMeasureTimestamp.RealValue * 4 - beat) < 1e-6)
                .graphicalVoiceEntries[0] as any).vfStaveNote.getStemX() / 10);
            for (const stem of stems) {
                const gap: number = Math.max(left(box) + dx - stem, stem - right(box) - dx);
                expect(gap, `${width}`).to.be.at.least(0.25);
            }
        }
    });

    it("leaves no unused label in the staff line for words that go beside no dynamic or wedge", async () => {
        // (the label the place beside a dynamic or a wedge is tried with: it stayed at the origin of the staff line)
        for (const osmd of [await solo(), await piano()]) {
            const unused: string[] = osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems).flatMap(system => system.StaffLines)
                .flatMap(line => line.PositionAndShape.ChildElements)
                .filter(box => box.DataObject instanceof GraphicalLabel && box.RelativePosition.x === 0 && box.RelativePosition.y === 0)
                .map(box => (box.DataObject as GraphicalLabel).Label.text);
            expect(unused).to.deep.equal([]);
        }
    });
});
