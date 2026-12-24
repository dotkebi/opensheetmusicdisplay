import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { CrossStaffCurve } from "../../../src/MusicalScore/Graphical/VexFlow/CrossStaffCurve";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";

/**
 * A long slur from the upper staff's eighths down to the lower staff's A3 under an A5 of the upper staff (Schumann, Op. 70,
 * piano m58-60). Same fixture and checks as osmd-dart test/cross_staff_slur_past_end_test.dart.
 */
describe("Slur down to the lower staff", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    const load: (nextSlur: boolean) => Promise<CrossStaffCurve> = async (nextSlur: boolean) => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1000px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        const score: Document = TestUtils.getScore("test_cross_staff_slur_down_past_note.musicxml").cloneNode(true) as Document;
        if (!nextSlur) {
            for (const slur of Array.from(score.querySelectorAll("slur[number='2']"))) {
                slur.parentElement.removeChild(slur);
            }
            // (its end an octave lower, A2: the arch would go 1.5 spaces past it)
            score.querySelector("slur[number='1'][type='stop']").closest("note").querySelector("octave").textContent = "2";
        }
        await osmd.load(score);
        osmd.render();
        const curves: CrossStaffCurve[] = (osmd.GraphicSheet.MeasureList[0][0] as VexFlowMeasure).crossStaffCurves;
        expect(curves.length).to.equal(1);
        return curves[0];
    };
    afterEach(() => {
        osmd.clear();
        container.remove();
    });
    const pastEnd: (curve: CrossStaffCurve) => number = (curve: CrossStaffCurve) =>
        Math.max(...curve.sample(64).map(p => p.x)) - curve.endPoint.x;

    it("comes down to its end note, without a hook past it", async () => {
        const curve: CrossStaffCurve = await load(false);
        expect(pastEnd(curve)).to.be.at.most(1.01);
        expect(curve.unclearedObstacles).to.equal(0);
    });

    it("goes under the next slur of its voice", async () => {
        const curve: CrossStaffCurve = await load(true);
        expect(pastEnd(curve)).to.be.at.most(1.01);
        // the last two eighths of measure 2 are the next slur's
        const entries: any[] = (osmd.GraphicSheet.MeasureList[1][0] as VexFlowMeasure).staffEntries;
        for (const entry of entries.slice(-2)) {
            const note: any = entry.graphicalVoiceEntries[0].notes[0].vfnote[0];
            const x: number = (note.getNoteHeadBeginX() + note.getNoteHeadEndX()) / 20;
            const under: PointF2D = curve.sample(64).reduce((best, p) => Math.abs(p.x - x) < Math.abs(best.x - x) ? p : best);
            expect(under.y).to.be.greaterThan(note.getYs()[0] / 10 + 0.5);
        }
    });
});
