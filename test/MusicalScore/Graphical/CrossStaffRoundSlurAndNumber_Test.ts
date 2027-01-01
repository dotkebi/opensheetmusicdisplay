import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { CrossStaffCurve } from "../../../src/MusicalScore/Graphical/VexFlow/CrossStaffCurve";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";

/**
 * A triplet from two beamed notes of the lower staff to an unbeamed one of the upper staff, with a slur over it (Chopin, Cello
 * Sonata IV, piano m48), and a slur at the stems of two chords with fingerings (Mozart, Violin Concerto K. 216 I, piano m35).
 * Same as osmd-dart test/cross_staff_round_slur_and_number_test.dart.
 */
describe("Number and slur of a triplet crossing the staves, fingerings beyond a slur", () => {
    for (const width of [450, 700, 1100]) {
        describe(`at ${width}`, () => {
            let div: HTMLElement;
            let osmd: OpenSheetMusicDisplay;
            beforeAll(async () => {
                div = TestUtils.getDivElement(document);
                div.style.width = `${width}px`;
                osmd = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
                await osmd.load(TestUtils.getScore("test_cross_staff_round_slur_and_number.musicxml"));
                osmd.render();
            });
            afterAll(() => {
                osmd.clear();
                div.remove();
            });
            const measure: (index: number, staff: number) => VexFlowMeasure = (index, staff) =>
                osmd.GraphicSheet.MeasureList[index][staff] as VexFlowMeasure;

            it("has the number at the two beamed notes, or at the beam over both staves", () => {
                expect(measure(0, 0).TupletNumberInk.length).to.equal(0);
                const [ink] = measure(0, 1).TupletNumberInk;
                expect(ink.bottom).to.be.lessThan(-0.5); // over the A3 on the top line
                expect(ink.top).to.be.greaterThan(-4);
                expect(measure(1, 0).TupletNumberInk.length).to.equal(1);
                expect(measure(1, 1).TupletNumberInk.length).to.equal(0);
            });

            it("bows the slur round to the end of the upper note's stem", () => {
                const curve: CrossStaffCurve = measure(0, 0).crossStaffCurves[0];
                const [from, to]: PointF2D[] = [curve.startPoint, curve.endPoint];
                const points: PointF2D[] = curve.sample(32);
                const stem: any = (measure(0, 0).staffEntries[0].graphicalVoiceEntries[0] as any).vfStaveNote;
                expect(to.x).to.be.closeTo(stem.getStemX() / 10, 0.05);
                expect(to.y).to.be.lessThan(stem.getStemExtents().topY / 10);
                const length: number = Math.hypot(to.x - from.x, to.y - from.y);
                const off: number[] = points.map(p => ((p.x - from.x) * (to.y - from.y) - (p.y - from.y) * (to.x - from.x)) / length);
                if (from.y - to.y > to.x - from.x) { // higher than wide
                    expect(Math.min(...off)).to.be.greaterThan(-0.01); // on one side of the line from end to end, no S
                    expect(Math.max(...off)).to.be.greaterThan(0.1 * length);
                }
            });

            it("has the fingerings beyond the slur at the stems", () => {
                const slur: GraphicalSlur = measure(2, 1).ParentStaffLine.GraphicalSlurs.find(s => s.staffEntries.length === 2 &&
                    s.staffEntries.every(entry => entry.parentMeasure === measure(2, 1)));
                const points: PointF2D[] = Array.from({ length: 100 }, (_, i) => slur.calculateCurvePointAtIndex(i / 100));
                expect(Math.abs(slur.bezierStartPt.y - slur.bezierEndPt.y)).to.be.lessThan(1);
                for (const entry of slur.staffEntries) {
                    expect(entry.FingeringEntries.length).to.equal(2);
                    for (const {PositionAndShape: box} of entry.FingeringEntries) {
                        const left: number = box.RelativePosition.x + box.BorderLeft;
                        const right: number = box.RelativePosition.x + box.BorderRight;
                        const under: number[] = points.filter(p => p.x >= left && p.x <= right).map(p => p.y);
                        expect(box.RelativePosition.y + box.BorderTop).to.be.greaterThan(Math.max(...under) + 0.25);
                    }
                }
            });
        });
    }
});
