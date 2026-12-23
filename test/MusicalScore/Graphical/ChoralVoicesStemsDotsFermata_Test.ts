import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";

/**
 * Two voices of a hymn's bass staff (Methodist Hymnal 19 m2, 107 m20, 330 m5, 151 m18, 460 m18):
 * - m1: eighths, a quarter and a half a tenth apart, both stems down: one stem from the upper head to the lower note, one flag
 *   (Make His Praise Glorious 123 m2, 146 m3).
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

    const pairAt: (measure: number, entry: number) => any[] = (measure, entry) =>
        notesAt(measure, entry).sort((a, b) => b.getKeyProps()[0].line - a.getKeyProps()[0].line);

    it("joins the stems of two eighths a tenth apart into one with one flag", () => {
        const [upper, lower] = pairAt(0, 0);
        expect(upper.renderFlag, "upper flag").to.equal(false);
        expect(lower.renderFlag, "lower flag").to.equal(true);
    });

    it("draws the upper stem down to the lower head, for eighths, quarters and halves, on every render", () => {
        for (const render of ["first", "second"]) {
            for (const [entry, duration] of [[0, "8"], [1, "8"], [2, "q"], [3, "h"]] as [number, string][]) {
                const [upper, lower] = pairAt(0, entry);
                expect(upper.duration, "duration").to.equal(duration);
                // the end of the stem as it is drawn, not only getStemLength()
                expect(upper.getStemExtents().topY, `${render} render, ${duration}: end of the upper stem`)
                    .to.be.closeTo(lower.getYs()[0], 0.01);
                expect(lower.getStemLength(), `${render} render, ${duration}: lower stem`).to.equal(35);
            }
            osmd.render();
        }
    });

    it("joins the stems too if the lower notes are in the voice that comes first", async () => {
        const score: Document = TestUtils.getScore("test_choral_voices_stems_dots_fermata.musicxml").cloneNode(true) as Document;
        const pitches: Element[] = Array.from(score.querySelector("measure").getElementsByTagName("pitch"));
        for (let i: number = 0; i < 4; i++) { // swap the pitches of the two voices of m1
            const lower: Node = pitches[i + 4].cloneNode(true);
            pitches[i + 4].replaceWith(pitches[i].cloneNode(true));
            pitches[i].replaceWith(lower);
        }
        await osmd.load(score);
        osmd.render();
        for (const entry of [0, 1, 2, 3]) {
            const [upper, lower] = pairAt(0, entry);
            expect(notesAt(0, entry)[0], "the lower note comes first").to.equal(lower);
            expect(upper.getStemExtents().topY, `note ${entry}: end of the upper stem`).to.be.closeTo(lower.getYs()[0], 0.01);
            expect(upper.renderFlag, `note ${entry}: upper flag`).to.equal(false);
            expect(lower.renderFlag, `note ${entry}: lower flag`).to.equal(true);
        }
    });

    it("keeps the stem of a note with tremolo strokes, which are drawn at its end", async () => {
        const score: Document = TestUtils.getScore("test_choral_voices_stems_dots_fermata.musicxml").cloneNode(true) as Document;
        const quarter: Element = Array.from(score.getElementsByTagName("note")).find(note => note.querySelector("type").textContent === "quarter");
        const notations: Element = score.createElement("notations");
        const tremolo: Element = score.createElement("tremolo");
        tremolo.setAttribute("type", "single");
        tremolo.textContent = "3";
        notations.appendChild(score.createElement("ornaments")).appendChild(tremolo);
        quarter.appendChild(notations);
        await osmd.load(score);
        osmd.render();
        const [upper] = pairAt(0, 2);
        expect(upper.getStemLength()).to.equal(35);
        expect(upper.osmdJoinedStem).to.equal(undefined);
    });

    it("keeps the stems of two notes with tremolo strokes between them, which go from stem end to stem end", async () => {
        const score: Document = TestUtils.getScore("test_choral_voices_stems_dots_fermata.musicxml").cloneNode(true) as Document;
        const eighths: Element[] = Array.from(score.getElementsByTagName("note"))
            .filter(note => note.querySelector("type").textContent === "eighth").slice(0, 2);
        for (const [index, type] of ["start", "stop"].entries()) {
            const notations: Element = score.createElement("notations");
            const tremolo: Element = score.createElement("tremolo");
            tremolo.setAttribute("type", type);
            tremolo.textContent = "1";
            notations.appendChild(score.createElement("ornaments")).appendChild(tremolo);
            eighths[index].appendChild(notations);
        }
        await osmd.load(score);
        osmd.render();
        for (const entry of [0, 1]) {
            const [upper] = pairAt(0, entry);
            expect(upper.osmdTremoloBetweenNotes, `note ${entry}`).to.equal(true);
            expect(upper.getStemLength(), `note ${entry}`).to.equal(35);
        }
        expect(pairAt(0, 2)[0].osmdJoinedStem, "the quarters are still joined").to.not.equal(undefined);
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
