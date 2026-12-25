import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { CrossStaffCurve } from "../../../src/MusicalScore/Graphical/VexFlow/CrossStaffCurve";
import { GraphicalUnknownExpression } from "../../../src/MusicalScore/Graphical/GraphicalUnknownExpression";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { BoundingBox } from "../../../src/MusicalScore/Graphical/BoundingBox";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";

/**
 * Notes, rests, articulations and slurs of several voices on one staff (Rachmaninoff, Cello Sonata Op. 19, piano):
 * test_voices_beside_each_other.musicxml, whose measures are IV m72, m120, m202, I m184, m46, IV m66-67, I m234, m72.
 * Same as osmd-dart's test/voices_beside_each_other_test.dart.
 */
describe("Voices beside each other", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1600px";
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_voices_beside_each_other.musicxml"));
        osmd.render();
        osmd.render(); // (each format starts from the places as written)
    });
    afterAll(() => {
        osmd.clear();
        container.remove();
    });

    /** The VexFlow note of the voice on the staff at the time (in quarters) in the measure. */
    function note(measure: number, staff: number, voice: number, time: number): any {
        for (const entry of osmd.GraphicSheet.MeasureList[measure - 1][staff - 1].staffEntries) {
            for (const gve of entry.graphicalVoiceEntries) {
                if (gve.parentVoiceEntry.ParentVoice.VoiceId === voice &&
                    Math.abs(gve.parentVoiceEntry.Timestamp.RealValue * 4 - time) < 1e-6) {
                    return (gve as VexFlowVoiceEntry).vfStaveNote;
                }
            }
        }
        throw new Error(`no note of voice ${voice} at ${time} in m${measure}`);
    }

    /** The slur between the staves that starts in the measure, as drawn (units). */
    function slurFrom(measure: number): PointF2D[] {
        const curves: Set<CrossStaffCurve> = new Set([0, 1].flatMap(staff =>
            (osmd.GraphicSheet.MeasureList[measure - 1][staff] as VexFlowMeasure).crossStaffCurves)
            .filter(curve => curve.startNote.sourceNote.SourceMeasure.MeasureNumber === measure));
        expect(curves.size).to.equal(1);
        return [...curves][0].sample(256);
    }

    /** The y of the top line of the upper staff at the measure (units). */
    function topOf(measure: number): number {
        return osmd.GraphicSheet.MeasureList[measure - 1][0].ParentStaffLine.PositionAndShape.AbsolutePosition.y;
    }

    async function render(xml: string, width: number): Promise<OpenSheetMusicDisplay> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = `${width}px`;
        const display: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(div);
        await display.load(xml);
        display.render();
        div.remove();
        return display;
    }

    it("the dot of a note left of another voice's stays beside its own head", () => {
        const [dotted, octave] = [note(1, 1, 3, 0), note(1, 1, 1, 0)];
        expect(octave.getNoteHeadBeginX()).to.be.greaterThan(dotted.getNoteHeadEndX());
        const dot: any = dotted.getModifiers().find((m: any) => m.getCategory() === "dots");
        const start: number = dotted.getModifierStartXY(dot.position, dot.index, { forceFlagRight: true }).x;
        expect(start + dot.x_shift + dot.width).to.be.lessThan(octave.getNoteHeadBeginX());
    });

    it("a rest on a line of the MusicXML is not moved towards the notes under it", () => {
        expect(note(2, 2, 4, 0).isRest()).to.equal(true);
        expect(note(2, 2, 4, 0).getKeyLine(0)).to.be.at.least(5);
    });

    it("a rest under the accent of another voice's chord goes on below it", () => {
        // written at C4 (line 0) and D2 (line -0.5)
        const [upper, lower] = [note(3, 1, 3, 2), note(3, 2, 4, 2)];
        expect([upper.isRest(), lower.isRest()]).to.deep.equal([true, true]);
        expect(upper.getKeyLine(0)).to.be.within(-2, -0.5);
        expect(lower.getKeyLine(0)).to.be.within(-2.5, -1);
    });

    it("the stem of a tall chord ends before the rest beyond it", () => {
        // the quarter rest at G4 (line 2) or below, below G5 (5.5): a space of stem at least
        const [rest, chord] = [note(4, 1, 3, 0), note(4, 1, 1, 0)];
        expect(rest.getKeyLine(0)).to.be.at.most(2);
        expect(chord.getStemLength()).to.be.at.least(10);
        expect(chord.getKeyLine(0) - chord.getStemLength() / 10).to.be.greaterThan(rest.getKeyLine(0) + rest.glyph.line_above);
    });

    it("the tenuto of a note beside another voice's stays at its own head", () => {
        const tenuto: any = note(5, 1, 3, 1).getModifiers().find((m: any) => m.getCategory() === "articulations");
        const other: any = note(5, 1, 1, 1);
        expect(tenuto.drawnInk.bottom).to.be.greaterThan(Math.min(...other.getYs()));
    });

    it("a stem-down note among another voice's whole notes is right of them", () => {
        expect(note(9, 1, 3, 0).getNoteHeadBeginX()).to.be.greaterThan(note(9, 1, 1, 0).getNoteHeadEndX());
    });

    it("a slur whose voice leaves the staff goes under the other voice's chords there", () => {
        const [slur, top] = [slurFrom(8), topOf(8)];
        // from under G4 (line 2: 3 below the top line)
        expect(slur[0].y - top).to.be.greaterThan(3.4);
        // and on under the F4 of the chords (3.5)
        for (const point of slur.filter(p => p.x > slur[0].x + 6)) {
            expect(point.y - top).to.be.greaterThan(3.9);
        }
    });

    it("a slur whose line another voice takes on goes over that voice's notes", () => {
        // from F#4 in m6 to D3 on the lower staff in m7, over m7's C#5 B4
        const [slur, top] = [slurFrom(6), topOf(6)];
        expect(topOf(7), "one system").to.equal(top);
        for (const [time, headTop] of [[0, 1], [0.25, 1.5]]) {
            const head: any = note(7, 1, 1, time);
            const x: number = (head.getNoteHeadBeginX() + head.getNoteHeadEndX()) / 20;
            const at: PointF2D = slur.reduce((a, b) => Math.abs(a.x - x) < Math.abs(b.x - x) ? a : b);
            expect(Math.abs(at.x - x)).to.be.lessThan(0.5);
            expect(at.y - top, `m7 at ${time}`).to.be.lessThan(headTop);
        }
    });

    it("words at the first note after a time signature start at it", async () => {
        const display: OpenSheetMusicDisplay = await render(pizz, 1000);
        const staffLine: StaffLine = display.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0];
        const label: BoundingBox = (staffLine.AbstractExpressions.find(e => e instanceof GraphicalUnknownExpression) as
            GraphicalUnknownExpression).Label.PositionAndShape;
        expect(label.RelativePosition.x + label.BorderLeft).to.be.lessThan(
            staffLine.Measures[0].staffEntries[0].PositionAndShape.RelativePosition.x + 0.5);
    });

    it("a number right beside an accent over the same slur goes over it", async () => {
        let beside: number = 0;
        for (let width: number = 300; width <= 700; width += 10) {
            const measure: VexFlowMeasure = (await render(accentAndNumber, width)).GraphicSheet.MeasureList[0][0] as VexFlowMeasure;
            const [accent, number] = [measure.AccentInk[0], measure.TupletNumberInk[0]];
            const raise: number = -(accent.accent.slurClearanceYShift ?? 0) / 10;
            const gap: number = number.left - accent.right;
            if (raise <= 0 || gap <= 0 || gap >= VexFlowMeasure.TupletNumberSideClearance) {
                continue;
            }
            beside++;
            expect(number.bottom, `width ${width}`).to.be.lessThan(accent.top - raise);
        }
        expect(beside).to.be.greaterThan(0);
    });
});

const triplet: string = "<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification><stem>down</stem>";
const score: (measure: string) => string = measure => "<?xml version=\"1.0\"?><score-partwise version=\"3.1\"><part-list>" +
    "<score-part id=\"P\"><part-name>X</part-name></score-part></part-list><part id=\"P\"><measure number=\"1\">" + measure +
    "</measure></part></score-partwise>";

/** IV m166 (cello): a quarter with an accent and an eighth, a triplet, under a slur; then a run of sixteenths. */
const accentAndNumber: string = score("<attributes><divisions>12</divisions><time><beats>4</beats><beat-type>4</beat-type></time>" +
    "<clef><sign>F</sign><line>4</line></clef></attributes>" +
    "<note><pitch><step>B</step><octave>3</octave></pitch><duration>8</duration><voice>1</voice><type>quarter</type>" + triplet +
    "<notations><slur type=\"start\" number=\"1\" placement=\"above\"/><tuplet type=\"start\" bracket=\"no\" placement=\"above\"/>" +
    "<articulations><accent placement=\"above\"/></articulations></notations></note>" +
    "<note><pitch><step>A</step><octave>3</octave></pitch><duration>4</duration><voice>1</voice><type>eighth</type>" + triplet +
    "<notations><slur type=\"stop\" number=\"1\" placement=\"above\"/><tuplet type=\"stop\"/></notations></note>" +
    ("<note><pitch><step>A</step><octave>3</octave></pitch><duration>3</duration><voice>1</voice><type>16th</type>" +
        "<stem>down</stem></note>").repeat(12));

/** II m1 (cello), 12/8: "pizz." at the first eighth. */
const pizz: string = score("<attributes><divisions>2</divisions><key><fifths>-3</fifths></key>" +
    "<time><beats>12</beats><beat-type>8</beat-type></time><clef><sign>F</sign><line>4</line></clef></attributes>" +
    "<direction placement=\"above\"><direction-type><words>pizz.</words></direction-type></direction>" +
    ("<note><pitch><step>C</step><octave>2</octave></pitch><duration>1</duration><voice>1</voice><type>eighth</type>" +
        "<stem>up</stem></note>").repeat(12));
