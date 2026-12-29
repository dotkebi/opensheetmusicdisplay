import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { CrossStaffCurve, CrossStaffCurveDrawGeometry } from "../../../src/MusicalScore/Graphical/VexFlow/CrossStaffCurve";

/**
 * A slur between staves keeps off the accidentals of the notes it passes, and only a slur that comes too close to one gets
 * room for it. test_cross_staff_slur_accidental_close: Brahms, Violin Sonata Op.78 III, piano m62-63 (the slurs ran along the
 * sharps, 0.32 spaces from them). test_cross_staff_slur_accidental_clear: Viardot, Désespoir, piano m50-51 (OpenScore Lieder,
 * CC0): m50's slur clears the accidentals as it is, and room for them bent it.
 * Same as osmd-dart test/cross_staff_slur_accidental_test.dart.
 */
describe("Slurs between staves beside accidentals", () => {
    async function slurs(name: string, width: number): Promise<CrossStaffCurve[]> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = `${width}px`;
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore(name + ".musicxml"));
        osmd.render();
        const curves: CrossStaffCurve[] = osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems)
            .flatMap(system => system.StaffLines).flatMap(line => line.Measures)
            .flatMap(measure => (measure as VexFlowMeasure).crossStaffCurves ?? []);
        return [...new Set(curves)].filter(curve => !curve.isTie && curve.segments.length > 0);
    }

    /** The least distance of the curve from the accidentals of its measures. */
    function distance(curve: CrossStaffCurve): number {
        const geometry: CrossStaffCurveDrawGeometry = new CrossStaffCurveDrawGeometry(10);
        let result: number = Infinity;
        for (const note of curve.participants.flatMap(m => m.staffEntries).flatMap(e => e.graphicalVoiceEntries).flatMap(e => e.notes)) {
            for (const acc of geometry.note(note)?.accidentals ?? []) {
                for (const p of curve.sample(32)) {
                    if (p.x < curve.startPoint.x + 0.6 || p.x > curve.endPoint.x - 0.6) {
                        continue;
                    }
                    result = Math.min(result, Math.hypot(
                        Math.max(0, acc.left - p.x, p.x - acc.right), Math.max(0, acc.top - p.y, p.y - acc.bottom)));
                }
            }
        }
        return result;
    }

    for (const width of [600, 1000, 1400]) {
        it(`slurs along accidentals get room for them (width ${width})`, async () => {
            const curves: CrossStaffCurve[] = await slurs("test_cross_staff_slur_accidental_close", width);
            expect(curves.some(curve => curve.AccidentalRoom > 0)).toBe(true);
            for (const curve of curves) {
                expect(distance(curve)).toBeGreaterThanOrEqual(0.349);
                expect(curve.followsHull).toBe(false);
            }
        });

        it(`a slur clear of the accidentals keeps its shape (width ${width})`, async () => {
            const curves: CrossStaffCurve[] = await slurs("test_cross_staff_slur_accidental_clear", width);
            const curve: CrossStaffCurve = curves.find(c => c.startNote.sourceNote.SourceMeasure.MeasureNumberXML === 50);
            expect(curve.AccidentalRoom).toBe(0);
            expect(curve.followsHull).toBe(false);
            expect(curve.segments.length).toBe(1);
            expect(distance(curve)).toBeGreaterThan(0.3);
        });
    }
});
