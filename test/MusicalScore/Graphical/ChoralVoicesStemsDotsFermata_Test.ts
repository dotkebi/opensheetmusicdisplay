import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";

/**
 * Two voices of a hymn's bass staff (Methodist Hymnal 19 m2, 107 m20, 330 m5, 151 m18, 460 m18):
 * - m1: eighths a tenth apart, both stems down: one stem from the upper head to the lower note, one flag.
 * - m2: dotted whole notes in unison side by side: one dot, after the right head.
 * - m4: an inverted fermata at the end of a slur below goes under the slur.
 * Same as the osmd-dart test/choral_voices_stems_dots_fermata_test.dart.
 */
describe("Choral voices: joined stems, unison dots, inverted fermata under a slur", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_choral_voices_stems_dots_fermata.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    const notesAt: (measure: number, entry: number) => any[] = (measure, entry) =>
        osmd.GraphicSheet.MeasureList[measure][0].staffEntries[entry].graphicalVoiceEntries
            .map(gve => (gve as VexFlowVoiceEntry).vfStaveNote as any);

    it("joins the stems of two eighths a tenth apart into one with one flag", () => {
        const [upper, lower] = notesAt(0, 0).sort((a, b) => b.getKeyProps()[0].line - a.getKeyProps()[0].line);
        expect(upper.renderFlag, "upper flag").to.equal(false);
        expect(lower.renderFlag, "lower flag").to.equal(true);
        const gap: number = upper.getKeyProps()[0].line - lower.getKeyProps()[0].line;
        expect(upper.getStemLength(), "upper stem reaches the lower head").to.equal(gap * 10);
        // the quarters and halves keep their own stems
        const quarters: any[] = notesAt(0, 2);
        expect(quarters.every(note => note.osmdJoinedStem === undefined), "quarters").to.equal(true);
    });

    it("draws one dot after two dotted whole notes in unison", () => {
        const notes: any[] = notesAt(1, 0);
        const dots: any[] = notes.flatMap(note => note.getModifiers().filter(modifier => modifier.getCategory() === "dots"));
        expect(dots.length).to.equal(2);
        expect(dots.filter(dot => dot.osmdHidden).length, "hidden dots").to.equal(1);
        const shown: any = dots.find(dot => !dot.osmdHidden);
        const right: any = notes.reduce((a, b) => (b.getXShift() > a.getXShift() ? b : a));
        expect(shown.getNote(), "the right head's dot is drawn").to.equal(right);
    });

    it("moves the inverted fermata at the slur's end under the slur", () => {
        const m4: VexFlowMeasure = osmd.GraphicSheet.MeasureList[3][0] as VexFlowMeasure;
        const [ink] = m4.FermataInk;
        expect(ink.above).to.equal(false);
        expect(ink.fermata.slurClearanceYShift, "drop").to.be.greaterThan(0);
        const slur: any = m4.ParentStaffLine.GraphicalSlurs[0];
        const top: number = ink.top + ink.fermata.slurClearanceYShift / 10;
        let curveBottom: number = -Infinity;
        for (let i: number = 0; i <= 128; i++) {
            const point: PointF2D = i < 128 ? slur.calculateCurvePointAtIndex(i / 128) : slur.bezierEndPt;
            if (point.x >= ink.left && point.x <= ink.right) {
                curveBottom = Math.max(curveBottom, point.y);
            }
        }
        expect(top, `fermata top ${top}, slur bottom ${curveBottom}`).to.be.greaterThan(curveBottom);
    });
});
