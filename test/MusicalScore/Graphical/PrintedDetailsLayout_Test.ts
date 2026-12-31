import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";
import { CrossStaffCurve } from "../../../src/MusicalScore/Graphical/VexFlow/CrossStaffCurve";
import { GraphicalExpressionDashes } from "../../../src/MusicalScore/Graphical/GraphicalExpressionDashes";
import { GraphicalInstantaneousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalInstantaneousDynamicExpression";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";

type Box = { text: string, left: number, right: number, top: number, bottom: number };

/**
 * Details of printed string pieces with piano, each cut from the piece to the measures concerned: where a word, bracket, wedge,
 * rest, tie or slur stands. Same cases and fixtures as osmd-dart's test/printed_details_layout_test.dart.
 */
describe("Details of printed string pieces", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    afterEach(() => {
        osmd?.clear();
        container?.remove();
    });

    async function render(fixture: string, width: number): Promise<void> {
        osmd?.clear();
        container?.remove();
        container = TestUtils.getDivElement(document);
        container.style.width = `${width}px`;
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg", newSystemFromXML: true });
        await osmd.load(TestUtils.getScore(`${fixture}.musicxml`));
        osmd.render();
    }

    const measure: (index: number, staff?: number) => VexFlowMeasure =
        (index, staff = 0) => osmd.GraphicSheet.MeasureList[index][staff] as VexFlowMeasure;

    const systems: () => MusicSystem[] = () => osmd.GraphicSheet.MusicPages[0].MusicSystems;

    /** The texts of a staff line, from its left end and top line. */
    function texts(line: StaffLine): Box[] {
        return line.AbstractExpressions.filter((e: any) => e.Label?.PositionAndShape && (e.IsVerbal ?? true)).map((e: any) => {
            const box: any = e.Label.PositionAndShape;
            return {
                bottom: box.RelativePosition.y + box.BorderBottom, left: box.RelativePosition.x + box.BorderLeft,
                right: box.RelativePosition.x + box.BorderRight, text: e.Label.Label.text, top: box.RelativePosition.y + box.BorderTop,
            };
        });
    }

    /** The x of a staff entry of the measure, from the staff line's left end. */
    const entryX: (m: VexFlowMeasure, entry: number) => number =
        (m, entry) => m.PositionAndShape.RelativePosition.x + m.staffEntries[entry].PositionAndShape.RelativePosition.x;

    /** The wedges of a staff line. */
    const wedges: (line: StaffLine) => any[] =
        line => line.AbstractExpressions.filter((e: any) => e.Lines?.length >= 2 && !e.IsVerbal);

    /** The y of the slur's point nearest to x. */
    function slurYAt(slur: GraphicalSlur, x: number): number {
        const points: PointF2D[] = Array.from({ length: 101 }, (_, i) => slur.calculateCurvePointAtIndex(i / 100));
        return points.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a).y;
    }

    const lastSlur: (line: StaffLine) => GraphicalSlur =
        line => line.GraphicalSlurs.reduce((a, b) => a.bezierEndPt.x > b.bezierEndPt.x ? a : b);

    it("stands tempo words inside the last note of a measure there", async () => {
        // Lalo, Cello Concerto I, m37: "lento" on the last eighth of the C#4
        for (const width of [820, 1366]) {
            await render("test_tempo_words_in_last_note", width);
            const lento: Box = texts(measure(1).ParentStaffLine).find(t => t.text === "lento");
            expect((lento.left + lento.right) / 2, `${width}`).to.be.greaterThan(entryX(measure(1), 4));
        }
    });

    it("stands parentheses around accents beside them", async () => {
        // Wieniawski, Rêverie, m91-92: "(> > >)", the second one before an ff
        await render("test_accent_parentheses", 1000);
        for (const index of [0, 1]) {
            const m: VexFlowMeasure = measure(index);
            const from: number = m.PositionAndShape.RelativePosition.x;
            const to: number = from + m.PositionAndShape.Size.width;
            const own: Box[] = texts(m.ParentStaffLine).filter(t => t.left + t.right > 2 * from && t.left + t.right < 2 * to);
            const open: Box = own.find(t => t.text === "(");
            const close: Box = own.find(t => t.text === ")");
            expect(open.top, "under the notes").to.be.greaterThan(3);
            expect(Math.abs(open.top - close.top)).to.be.lessThan(1.5);
            expect(open.right).to.be.at.most(entryX(m, 0) + 0.3);
            expect(close.left).to.be.greaterThan(entryX(m, 2));
            expect(close.left).to.be.lessThan(entryX(m, 2) + 2.5);
        }
    });

    it("sets \"accel. poco a poco\" in separate directions in one row", async () => {
        // Lalo, Cello Concerto III, piano m307-308
        await render("test_poco_a_poco_one_row", 1000);
        const row: number[] = texts(measure(0).ParentStaffLine).filter(t => ["accel.", "poco", "a"].includes(t.text))
            .map(t => (t.top + t.bottom) / 2);
        expect(row.length).to.equal(4);
        expect(Math.max(...row) - Math.min(...row)).to.be.lessThan(0.05);
    });

    it("draws a short bracket under one chord over its noteheads", async () => {
        // Lalo, Cello Concerto I, piano m153: over the heads of the two voices
        await render("test_short_bracket_one_chord", 1000);
        const m: VexFlowMeasure = measure(0, 1);
        expect(m.ParentStaffLine.ExpressionDashes.length).to.equal(1);
        const line: GraphicalExpressionDashes = m.ParentStaffLine.ExpressionDashes[0];
        expect(line.StartHook).to.not.equal(undefined);
        expect(line.EndHook).to.not.equal(undefined);
        expect(line.End.x - line.Start.x).to.be.within(1.2, 4);
        const entry: number = m.staffEntries.findIndex(e => Math.abs(e.relInMeasureTimestamp.RealValue - 0.75) < 0.001);
        expect(Math.abs(line.Start.x - entryX(m, entry))).to.be.lessThan(1.6);
    });

    it("puts the shorter of two rests on the side of its next note", async () => {
        // Schumann, Volksstücke im Volkston IV, piano m17, left hand: the eighth rest over the quarter rest, before the E#3 with
        //   its stem up; the sharp stands clear of both
        for (const width of [700, 1000]) {
            await render("test_rests_order_before_note", width);
            const m: VexFlowMeasure = measure(0, 1);
            const at: number = m.staffEntries.findIndex(e => e.graphicalVoiceEntries.length === 2 &&
                e.graphicalVoiceEntries.every((v: any) => v.vfStaveNote.isRest()));
            const [shorter, longer]: any[] = [...m.staffEntries[at].graphicalVoiceEntries]
                .sort((a, b) => a.notes[0].sourceNote.Length.RealValue - b.notes[0].sourceNote.Length.RealValue)
                .map((v: any) => v.vfStaveNote);
            expect(shorter.getKeyLine(0) - longer.getKeyLine(0), `${width}`).to.be.within(1.5, 5);
            const note: any = (m.staffEntries[at + 1].graphicalVoiceEntries[0] as any).vfStaveNote;
            const sharp: any = note.getAccidentals()[0];
            expect(note.getNoteHeadBeginX() - 2 + sharp.x_shift - sharp.width, `${width}: the sharp clear of the rests`)
                .to.be.greaterThan(Math.max(shorter.getNoteHeadEndX(), longer.getNoteHeadEndX()));
        }
    });

    it("ends a multiple rest before a measure with a cue", async () => {
        // Lalo, Cello Concerto III, cello part m14-25: <multiple-rest> of 12, the orchestra's cue at the end of the last one
        await render("test_multirest_cue_inside", 1000);
        expect(osmd.Sheet.SourceMeasures[1].multipleRestMeasures).to.equal(11);
        expect(osmd.Sheet.SourceMeasures[12].isReducedToMultiRest).to.equal(false);
        expect(osmd.GraphicSheet.MeasureList[12].length).to.equal(1);
    });

    it("draws tempo words inside a multiple rest at it", async () => {
        // Rieding, Concertino Op.35 III, violin part m55-56: "rit." in m56
        await render("test_multirest_tempo_words", 1000);
        const rest: VexFlowMeasure = measure(1);
        expect(rest.parentSourceMeasure.multipleRestMeasures).to.equal(2);
        const rit: Box = texts(rest.ParentStaffLine).find(t => t.text.startsWith("rit"));
        const left: number = rest.PositionAndShape.RelativePosition.x;
        const width: number = rest.PositionAndShape.Size.width;
        expect(rit.left).to.be.greaterThan(left + width * 0.25);
        expect(rit.right).to.be.at.most(left + width + 0.01);
    });

    it("keeps a wedge going on in the next system clear of its texts", async () => {
        // Dvořák, Rondo Op.94, solo cello m30: "dim." at the start of the system
        await render("test_wedge_part_after_break", 1000);
        const line: StaffLine = measure(2).ParentStaffLine;
        expect(line).to.not.equal(measure(1).ParentStaffLine);
        const word: Box = texts(line).find(t => t.text === "dim.");
        const ends: PointF2D[] = wedges(line)[0].Lines.flatMap((l: any) => [l.Start, l.End]);
        expect(Math.max(...ends.map(p => p.x)), "precondition: over the word").to.be.greaterThan(word.left);
        const top: number = Math.min(...ends.map(p => p.y));
        const bottom: number = Math.max(...ends.map(p => p.y));
        expect(top >= word.bottom - 0.05 || bottom <= word.top + 0.05, `${top}-${bottom}, ${word.top}-${word.bottom}`).to.equal(true);
    });

    it("leaves the wedge after such a wedge in its row", async () => {
        // Rieding, Concertino Op.35 I, violin part m30-31: "< >", the second system from m31
        await render("test_wedges_after_break", 1000);
        const line: StaffLine = measure(2).ParentStaffLine;
        expect(line).to.not.equal(measure(1).ParentStaffLine);
        const middles: number[] = wedges(line).sort((a, b) => a.Lines[0].Start.x - b.Lines[0].Start.x).slice(0, 2)
            .map(w => (w.Lines[0].Start.y + w.Lines[1].Start.y) / 2);
        expect(middles.length).to.equal(2);
        expect(Math.abs(middles[0] - middles[1])).to.be.lessThan(0.5);
    });

    it("takes a slur from over the lower to under the upper staff between them", async () => {
        // Lalo, Cello Concerto I, piano m211: arched over the upper staff, it ran through the rests there
        for (const width of [600, 1000]) {
            await render("test_slur_facing_staves", width);
            const lines: StaffLine[] = systems()[0].StaffLines;
            const curves: CrossStaffCurve[] = lines.flatMap(l => l.GraphicalSlurs).map(s => s.crossStaffCurve).filter(c => c);
            expect(curves.length).to.equal(1);
            const points: PointF2D[] = curves[0].sample(100);
            expect(points[0].y).to.be.lessThan(lines[1].PositionAndShape.AbsolutePosition.y + 4);
            expect(Math.min(...points.slice(15, 85).map(p => p.y)), `${width}: under the upper staff`)
                .to.be.greaterThan(lines[0].PositionAndShape.AbsolutePosition.y + 4);
        }
    });

    it("keeps a slur between staves clear of a wedge and a measure number", async () => {
        // Wieniawski, Rêverie, piano m104-105
        const side: (p: PointF2D, q: PointF2D, r: PointF2D) => number = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
        const cross: (a: PointF2D, b: PointF2D, c: PointF2D, d: PointF2D) => boolean =
            (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
        for (const width of [700, 1000]) {
            await render("test_cross_staff_slur_wedge_number", width);
            for (const system of systems()) {
                const samples: PointF2D[][] = system.StaffLines.flatMap(l => l.GraphicalSlurs).map(s => s.crossStaffCurve)
                    .filter(c => c).map(c => c.sample(200));
                for (const line of system.StaffLines) {
                    const origin: PointF2D = line.PositionAndShape.AbsolutePosition;
                    for (const wedge of wedges(line)) {
                        const dy: number = (osmd as any).drawer.CrossStaffWedgeOffsets.get(wedge) ?? 0;
                        for (const l of wedge.Lines) {
                            const from: PointF2D = new PointF2D(origin.x + l.Start.x, origin.y + l.Start.y + dy);
                            const to: PointF2D = new PointF2D(origin.x + l.End.x, origin.y + l.End.y + dy);
                            expect(samples.some(points => points.some((p, i) => i > 0 && cross(points[i - 1], p, from, to))),
                                   `${width}: the slur runs through the wedge`).to.equal(false);
                        }
                    }
                }
                for (const label of system.MeasureNumberLabels) {
                    const box: any = label.PositionAndShape;
                    expect(samples.some(points => points.some(p =>
                        p.x > box.AbsolutePosition.x + box.BorderLeft && p.x < box.AbsolutePosition.x + box.BorderRight &&
                        p.y > box.AbsolutePosition.y + box.BorderTop && p.y < box.AbsolutePosition.y + box.BorderBottom)),
                           `${width}: the slur runs through the number`).to.equal(false);
                }
            }
        }
    });

    it("takes ties past a clef and a slashed grace note", async () => {
        // Lalo, Cello Concerto III, cello m92-93 and m257
        const wholeTie: () => any = () => osmd.GraphicSheet.MeasureList.flatMap(ms => ms.flatMap((m: VexFlowMeasure) => m.vfTies))
            .find((t: any) => t.first_note && t.last_note);
        for (const width of [900, 1000]) {
            await render("test_tie_over_clef", width);
            expect(measure(1).ParentStaffLine).to.equal(measure(0).ParentStaffLine);
            expect(wholeTie().render_options.last_y_shift, `${width}: it ends at the stem over the treble clef`).to.be.lessThan(-10);
            await render("test_tie_over_slashed_grace", width);
            expect(wholeTie().render_options.last_y_shift, `${width}: it ends higher, over the grace note`).to.be.lessThan(-2);
        }
    });

    it("ends a slur clear of a slashed grace note", async () => {
        // Lalo, Cello Concerto III, cello m256-257
        for (const width of [800, 1000]) {
            await render("test_slur_over_slashed_grace", width);
            const line: StaffLine = measure(1).ParentStaffLine;
            const origin: PointF2D = line.PositionAndShape.AbsolutePosition;
            const grace: any = measure(1).staffEntries.flatMap(e => e.graphicalVoiceEntries)
                .filter(v => v.parentVoiceEntry.IsGrace).map((v: any) => v.vfStaveNote)[0];
            // the slash's end, right of the stem's tip
            const x: number = grace.getStemX() / 10 - origin.x + 0.5;
            const tip: number = grace.getStemExtents().topY / 10 - origin.y;
            expect(slurYAt(lastSlur(line), x), `${width}`).to.be.lessThan(tip - 0.4);
        }
    });

    it("takes a slur back to a repeat start over the dots of the repeat sign", async () => {
        // Schumann, Volksstücke im Volkston III, cello m17
        await render("test_slur_unattached_repeat", 1000);
        const m: VexFlowMeasure = measure(1);
        const end: number = m.PositionAndShape.RelativePosition.x + m.PositionAndShape.Size.width;
        const slur: GraphicalSlur = lastSlur(m.ParentStaffLine);
        expect(end - slur.bezierEndPt.x).to.be.within(0.3, 1.2);
        expect(slur.bezierEndPt.y, "over the staff").to.be.lessThan(-1);
        expect(slur.bezierEndPt.x - slur.bezierStartPt.x, "from over the notehead").to.be.greaterThan(1.5);
    });

    it("takes a dashed line on after a dynamic", async () => {
        // Schumann, Volksstücke im Volkston V, piano m150-156: "cresc. - - sf - - -"
        await render("test_dashes_over_sforzato", 2400);
        const line: StaffLine = measure(0).ParentStaffLine;
        const sf: any = line.AbstractExpressions.find(e => e instanceof GraphicalInstantaneousDynamicExpression).PositionAndShape;
        const left: number = sf.RelativePosition.x + sf.BorderLeft;
        const right: number = sf.RelativePosition.x + sf.BorderRight;
        const pieces: GraphicalExpressionDashes[] = line.ExpressionDashes;
        expect(pieces.some(d => d.End.x < right)).to.equal(true);
        expect(pieces.some(d => d.Start.x > right && d.End.x > right + 5),
               pieces.map(d => `${d.Start.x}-${d.End.x}`).join(" ")).to.equal(true);
        expect(pieces.some(d => d.Start.x < left && d.End.x > right), "through it").to.equal(false);
    });

    it("keeps the dashed lines of two words of one time", async () => {
        // Lalo, Cello Concerto I, cello part m110: "dim. - -" and "ritard. - -"
        await render("test_two_dashes_one_time", 1000);
        const m: VexFlowMeasure = measure(1);
        const left: number = m.PositionAndShape.RelativePosition.x;
        const right: number = left + m.PositionAndShape.Size.width;
        const rows: Set<number> = new Set(m.ParentStaffLine.ExpressionDashes.filter(d => d.Start.x > left && d.Start.x < right)
            .map(d => Math.round(d.Start.y * 2)));
        expect(rows.size).to.equal(2);
    });

    it("does not run a slur with its ends moved out into the stems", async () => {
        // Wieniawski, Rêverie, piano m33, left hand
        for (const width of [500, 700, 1000]) {
            await render("test_slur_outward_ink", width);
            const line: StaffLine = measure(0, 1).ParentStaffLine;
            const slur: GraphicalSlur = line.GraphicalSlurs[0];
            const origin: PointF2D = line.PositionAndShape.AbsolutePosition;
            for (const v of measure(0, 1).staffEntries.flatMap(e => e.graphicalVoiceEntries) as any[]) {
                const note: any = v.vfStaveNote;
                if (note.isRest() || !note.hasStem() || note.getStemDirection() !== 1) {
                    continue;
                }
                const x: number = note.getStemX() / 10 - origin.x;
                if (x > slur.bezierStartPt.x + 0.5 && x < slur.bezierEndPt.x - 0.5) {
                    expect(slurYAt(slur, x), `${width}: over the stem at ${x}`)
                        .to.be.lessThan(note.getStemExtents().topY / 10 - origin.y + 0.1);
                }
            }
        }
    });

    it("keeps a natural beside a note moved right", async () => {
        // Lalo, Cello Concerto I, piano m196: the natural stood away from its note, by the note's own shift twice
        await render("test_natural_beside_shifted_note", 1000);
        const entry: any = osmd.GraphicSheet.MeasureList.flatMap(ms => ms).flatMap(m => m?.staffEntries ?? []).find(e =>
            e.graphicalVoiceEntries.some((v: any) => v.vfStaveNote?.getAccidentals?.()?.length && v.vfStaveNote.getXShift() > 0));
        const notes: any[] = entry.graphicalVoiceEntries.map((v: any) => v.vfStaveNote).filter((n: any) => !n.isRest());
        const natural: any = notes.find(n => n.getXShift() > 0 && n.getAccidentals()?.length).getAccidentals()[0];
        const heads: number = Math.min(...notes.map(n => n.getNoteHeadBeginX() - n.getExtraLeftPx()));
        expect(heads - natural.drawnInk.right).to.be.within(0, 12);
    });
});
