import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { GraphicalStaffEntry } from "../../../src/MusicalScore/Graphical/GraphicalStaffEntry";
import { BoundingBox } from "../../../src/MusicalScore/Graphical/BoundingBox";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";
import { TestUtils } from "../../Util/TestUtils";

/**
 * The notes inside the staff between a slur's ends are obstacles to it, on the slur's side, as the sky and bottom lines
 * don't hold them (Tchaikovsky, Violin Concerto Op.35, Eulenburg):
 * - above: I solo violin m317, the slur over G#5-D5-D4 sixteenths, stems down, ran through the D5; m249, the one over
 *   C#5-E5-C#5-B4 thirty-seconds through the E5, whose head touches the top line.
 * - below: I solo violin m233, the slur under C5-F#4-A4, stems up, ran through the F#4, whose head rests on the bottom
 *   line (also III flute 2 m393, C5-F#4-G4).
 * - below, far out: I solo violin m105, the slur under C5/A5 - A3/D4 - C5/A5, stems up, through the chord, as the curve
 *   can't go that deep between ends at the C5s; its ends go down to the chord and it wraps it in a short round arc instead
 *   (GraphicalSlur.retryWithEndsOutward()). Not in an arc held that shallow that it grazes a note, though: m214, the slur
 *   over D5-D6-C#6-B5-A5-G5-G4-F#4 sixteenths, stems down, its top note next to its start, moved its ends up (in the app).
 * Same as osmd-dart test/slur_inside_staff_notes_test.dart.
 */
describe("Slur over the notes inside the staff between its ends", () => {
    function note(step: string, alter: number, octave: number, type: string, duration: number, stem: string, slur: string = "",
                  beams: string = ""): string {
        return `<note><pitch><step>${step}</step>${alter ? `<alter>${alter}</alter>` : ""}<octave>${octave}</octave></pitch>` +
            `<duration>${duration}</duration><voice>1</voice><type>${type}</type><stem>${stem}</stem>${beams}` +
            `${slur ? `<notations>${slur}</notations>` : ""}</note>`;
    }

    function score(notes: string, beats: number = 1): string {
        return "<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\">" +
            "<part-list><score-part id=\"P1\"><part-name>Violin</part-name></score-part></part-list><part id=\"P1\">" +
            `<measure number="1"><attributes><divisions>8</divisions><key><fifths>2</fifths></key><time><beats>${beats}</beats>` +
            "<beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>" +
            `${notes}</measure></part></score-partwise>`;
    }

    const start: (placement: string) => string = placement => `<slur type="start" number="1" placement="${placement}"/>`;
    const stop: string = "<slur type=\"stop\" number=\"1\"/>";
    const b: (...beams: string[]) => string = (...beams) => beams.map((beam, i) => `<beam number="${i + 1}">${beam}</beam>`).join("");
    /** I m317: G#5-D5-D4 sixteenths (and a rest), stems down, slur above */
    const overD5: string = score(note("G", 1, 5, "16th", 2, "down", start("above"), b("begin", "begin")) +
        note("D", 0, 5, "16th", 2, "down", "", b("continue", "continue")) +
        note("D", 0, 4, "16th", 2, "down", stop, b("end", "end")) +
        "<note><rest/><duration>2</duration><voice>1</voice><type>16th</type></note>");
    /** I m249: C#5-E5-C#5-B4 thirty-seconds, stems down, slur above (and a dotted eighth rest) */
    const overE5: string = score(note("C", 1, 5, "32nd", 1, "down", start("above"), b("begin", "begin", "begin")) +
        note("E", 0, 5, "32nd", 1, "down", "", b("continue", "continue", "continue")) +
        note("C", 1, 5, "32nd", 1, "down", "", b("continue", "continue", "continue")) +
        note("B", 0, 4, "32nd", 1, "down", stop, b("end", "end", "end")) +
        "<note><rest/><duration>4</duration><voice>1</voice><type>eighth</type></note>");
    /** I m233, solo violin: A4 eighth, C5 sixteenth, rest, C5 32nd, F#4 eighth, A4 sixteenth..., stems up, slur below from
     *  the C5 32nd to the A4 */
    const underFSharp4: string = score(note("A", 0, 4, "eighth", 4, "up", "", b("begin")) +
        note("C", 0, 5, "16th", 2, "up", "", b("continue", "begin")) +
        "<note><rest/><duration>1</duration><voice>1</voice><type>32nd</type></note>" +
        note("C", 0, 5, "32nd", 1, "up", start("below"), b("end", "end", "backward hook")) +
        note("F", 1, 4, "eighth", 4, "up", "", b("begin")) +
        note("A", 0, 4, "16th", 2, "up", stop, b("continue", "begin")) +
        "<note><rest/><duration>1</duration><voice>1</voice><type>32nd</type></note>" +
        note("A", 0, 4, "32nd", 1, "up", "", b("end", "end", "backward hook")), 2);

    /** I m105, solo violin: C5/A5 sixteenths, stems up, the slur below from the second over an A3/D4 chord to the fourth */
    const chordOf: (low: string, high: string, slur: string, beams: string) => string = (low, high, slur, beams) =>
        low.replace("</type>", `</type><stem>up</stem>${beams}${slur ? `<notations>${slur}</notations>` : ""}`) +
        high.replace("<note>", "<note><chord/>").replace("</type>", "</type><stem>up</stem>");
    const sixteenth: (step: string, octave: number) => string = (step, octave) =>
        `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch><duration>2</duration><voice>1</voice><type>16th</type></note>`;
    const c5a5: (slur: string, beams: string) => string = (slur, beams) => chordOf(sixteenth("C", 5), sixteenth("A", 5), slur, beams);
    const fourC5A5: string = c5a5("", b("begin", "begin")) + c5a5("", b("continue", "continue")) +
        c5a5("", b("continue", "continue")) + c5a5("", b("end", "end"));
    // (and three more beats of C5/A5 sixteenths, so that it is as narrow as in the score)
    const underChord: string = score(c5a5("", b("begin", "begin")) + c5a5(start("below"), b("continue", "continue")) +
        chordOf(sixteenth("A", 3), sixteenth("D", 4), "", b("continue", "continue")) + c5a5(stop, b("end", "end")) +
        fourC5A5 + fourC5A5 + fourC5A5, 4);
    /** I m214, solo violin: D6, the slur above from D5 over D6-C#6-B5-A5-G5-G4 to F#4 (and D4-F#4-A4), sixteenths, stems down
     *  to the G4 */
    const sixteenthStem: (step: string, alter: number, octave: number, stem: string, beams: string, slur?: string) => string =
        (step, alter, octave, stem, beams, slur = "") => note(step, alter, octave, "16th", 2, stem, slur, beams);
    const overRun: string = score(sixteenthStem("D", 0, 6, "down", b("begin", "begin")) +
        sixteenthStem("D", 0, 5, "down", b("continue", "continue"), start("above")) +
        sixteenthStem("D", 0, 6, "down", b("continue", "continue")) + sixteenthStem("C", 1, 6, "down", b("end", "end")) +
        sixteenthStem("B", 0, 5, "down", b("begin", "begin")) + sixteenthStem("A", 0, 5, "down", b("continue", "continue")) +
        sixteenthStem("G", 0, 5, "down", b("continue", "continue")) + sixteenthStem("G", 0, 4, "down", b("end", "end")) +
        sixteenthStem("F", 1, 4, "up", b("begin", "begin"), stop) + sixteenthStem("D", 0, 4, "up", b("continue", "continue")) +
        sixteenthStem("F", 1, 4, "up", b("continue", "continue")) + sixteenthStem("A", 0, 4, "up", b("end", "end")), 3);

    async function slurOf(xml: string, width: number = 1000): Promise<GraphicalSlur> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = `${width}px`;
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(xml);
        osmd.render();
        const slurs: GraphicalSlur[] = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0].GraphicalSlurs;
        expect(slurs.length).to.equal(1);
        return slurs[0];
    }

    /** The y of the curve nearest to the voice entry's notes over its box (the lowest point above, the highest below). */
    function curveOver(slur: GraphicalSlur, entry: GraphicalStaffEntry, above: boolean): { curve: number, noteY: number } {
        const box: BoundingBox = entry.graphicalVoiceEntries[0].PositionAndShape;
        const left: number = entry.parentMeasure.PositionAndShape.RelativePosition.x + entry.PositionAndShape.RelativePosition.x +
            box.RelativePosition.x + box.BorderLeft;
        const right: number = left + box.BorderRight - box.BorderLeft;
        let curve: number = above ? -Infinity : Infinity;
        for (let i: number = 0; i <= 400; i++) {
            const point: PointF2D = slur.calculateCurvePointAtIndex(i / 400);
            if (point.x >= left && point.x <= right) {
                curve = above ? Math.max(curve, point.y) : Math.min(curve, point.y);
            }
        }
        expect(Number.isFinite(curve), "the curve passes over the note").to.equal(true);
        const noteY: number = box.RelativePosition.y + (above ? box.BorderTop : box.BorderBottom);
        return { curve, noteY };
    }

    it("goes over the D5 between the G#5 and the D4 (slur above, stems down)", async () => {
        const slur: GraphicalSlur = await slurOf(overD5);
        const { curve, noteY } = curveOver(slur, slur.staffEntries[1], true);
        expect(curve, `the curve over the D5 is at ${curve}, its notehead's top at ${noteY}`).to.be.lessThan(noteY - 0.2);
    });

    it("goes over the E5 on the top line (slur above, stems down)", async () => {
        const slur: GraphicalSlur = await slurOf(overE5);
        const { curve, noteY } = curveOver(slur, slur.staffEntries[1], true);
        expect(noteY).to.be.closeTo(0, 0.01);
        expect(curve, `the curve over the E5 is at ${curve}, its notehead's top at ${noteY}`).to.be.lessThan(noteY - 0.2);
    });

    it("goes under the F#4 on the bottom line (slur below, stems up)", async () => {
        const slur: GraphicalSlur = await slurOf(underFSharp4);
        const { curve, noteY } = curveOver(slur, slur.staffEntries[1], false);
        expect(noteY).to.be.closeTo(4, 0.01);
        expect(curve, `the curve under the F#4 is at ${curve}, its notehead's bottom at ${noteY}`).to.be.greaterThan(noteY + 0.2);
    });

    it("wraps the chord far below its ends in a short round arc, its ends moved down (slur below, stems up)", async () => {
        const slur: GraphicalSlur = await slurOf(underChord);
        const { curve, noteY } = curveOver(slur, slur.staffEntries[1], false);
        expect(noteY, "the A3's bottom").to.be.closeTo(6.5, 0.01);
        // as in Eulenburg's print: the ends a little past the noteheads' middle (0.5 over their bottom), the curve's lowest
        // point 0.8 to 1 space under the notehead, the notehead SlurNoteHeadYOffset plus the curve's thickness off, a round
        // arc (steep tangents at its ends, alike), not a flat line under the chord. Same ranges as osmd-dart's test.
        const shape: string = `ends ${slur.bezierStartPt.y}, ${slur.bezierEndPt.y}; over the note ${curve}; the A3's bottom ${noteY}`;
        for (const end of [slur.bezierStartPt.y, slur.bezierEndPt.y]) {
            expect(noteY - end, `the end over the A3's bottom: ${shape}`).to.be.within(0.1, 0.4);
        }
        expect(curve - noteY, `the curve under the A3: ${shape}`).to.be.within(0.6, 0.85);
        let lowest: number = -Infinity;
        for (let i: number = 0; i <= 400; i++) {
            lowest = Math.max(lowest, slur.calculateCurvePointAtIndex(i / 400).y);
        }
        expect(lowest - noteY, `the curve's lowest point under the A3's bottom: ${shape}`).to.be.within(0.7, 1);
        const angle: (end: PointF2D, control: PointF2D) => number = (end, control) =>
            Math.atan2(Math.abs(control.y - end.y), Math.abs(control.x - end.x)) * 180 / Math.PI;
        const [startAngle, endAngle] = [angle(slur.bezierStartPt, slur.bezierStartControlPt), angle(slur.bezierEndPt, slur.bezierEndControlPt)];
        expect(Math.min(startAngle, endAngle), `the tangents at the ends: ${startAngle}, ${endAngle}`).to.be.at.least(35);
        expect(Math.abs(startAngle - endAngle), `the tangents at the ends: ${startAngle}, ${endAngle}`).to.be.lessThan(2);
    });

    it("does not graze the top note near its start in a shallow arc (slur above, stems down)", async () => {
        // narrow, as in the score. The app moves the ends up to the D6 here, and an arc no deeper than endsOutwardArcMaxDepth
        // over them came 0.19 near it; the curve it had passes it 0.5 off. This curve, its ends at the D5 and the F#4, 0.3
        // off. Same as osmd-dart's test.
        const slur: GraphicalSlur = await slurOf(overRun, 600);
        const { curve, noteY } = curveOver(slur, slur.staffEntries[1], true);
        expect(noteY, "the D6's top").to.be.closeTo(-3, 0.01);
        expect(noteY - curve, `the curve over the D6 at ${curve}, ends ${slur.bezierStartPt.y}, ${slur.bezierEndPt.y}`)
            .to.be.greaterThan(0.25);
    });
});
