import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";
import { CrossStaffCurve } from "../../../src/MusicalScore/Graphical/VexFlow/CrossStaffCurve";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/** Excerpts of cello pieces in which a slur, wedge, tuplet number, tenuto or clef lay on something else or away from its place.
 *  As osmd-dart test/cello_pieces_render_test.dart. */
describe("Marks in excerpts of cello pieces", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(() => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    /** Renders the score with a system break before the measure with the index newSystemAt only (0: none). */
    async function render(score: string, newSystemAt: number = 0, width: number = 1024): Promise<void> {
        container.style.width = `${width}px`;
        osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
        await osmd.load(TestUtils.getScore(score));
        osmd.Sheet.SourceMeasures.forEach((source, i) => { source.printNewSystemXml = newSystemAt > 0 && i === newSystemAt; });
        osmd.render();
    }
    function systems(): MusicSystem[] {
        return osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems);
    }
    function measure(index: number, staff: number = 0): VexFlowMeasure {
        return osmd.GraphicSheet.MeasureList[index][staff] as VexFlowMeasure;
    }
    function entries(gMeasure: VexFlowMeasure): VexFlowVoiceEntry[] {
        return gMeasure.staffEntries.flatMap(se => se.graphicalVoiceEntries) as VexFlowVoiceEntry[];
    }
    /** The slurs on the staff line that start at the time. */
    function slursAt(line: StaffLine, time: number): GraphicalSlur[] {
        return line.GraphicalSlurs.filter(slur => Math.abs(slur.slur.StartNote.getAbsoluteTimestamp().RealValue - time) < 1e-6);
    }
    function highest(slur: GraphicalSlur): number {
        return Math.min(...[...Array(65).keys()].map(i => slur.calculateCurvePointAtIndex(i / 64).y));
    }
    /** The wedges of a staff line as drawn: left, right, middle. */
    function wedges(line: StaffLine): { left: number, right: number, middle: number }[] {
        return line.AbstractExpressions.filter((e: any) => e.Lines?.length === 2 && !e.IsVerbal).map((e: any) => {
            const xs: number[] = e.Lines.flatMap((l: any) => [l.Start.x, l.End.x]);
            const ys: number[] = e.Lines.flatMap((l: any) => [l.Start.y, l.End.y]);
            const dy: number = (osmd as any).drawer.CrossStaffWedgeOffsets.get(e) ?? 0;
            return { left: Math.min(...xs), right: Math.max(...xs), middle: (Math.min(...ys) + Math.max(...ys)) / 2 + dy };
        }).sort((a, b) => a.left - b.left);
    }

    it("a slur down to the other staff goes between the staves, then under the lower staff's notes " +
       "(Rachmaninoff, Cello Sonata Op.19 I, piano m72-73)", async () => {
        await render("test_slur_two_arches_between_staves.musicxml");
        const [upper, lower]: StaffLine[] = systems()[0].StaffLines;
        const curve: CrossStaffCurve = slursAt(upper, 0).map(slur => slur.crossStaffCurve).find(c => c);
        expect(curve.followsHull, "a line from corner to corner along the hull before").to.equal(false);
        const points: PointF2D[] = curve.sample(200);
        const yAt: (x: number) => number = x => points.reduce((a, b) => Math.abs(a.x - x) < Math.abs(b.x - x) ? a : b).y;
        const headsOf: (gMeasure: VexFlowMeasure) => PointF2D[] = gMeasure => entries(gMeasure).flatMap(gve => gve.notes)
            .filter(note => !note.sourceNote.isRest()).map(note => note.PositionAndShape.AbsolutePosition);
        const before: PointF2D[] = headsOf(measure(0, 1)).filter(head => head.x > curve.startPoint.x);
        expect(before.length).to.be.greaterThan(2);
        for (const head of before) {
            expect(yAt(head.x), "over the left hand's notes of m72").to.be.lessThan(head.y - 0.5);
        }
        const after: PointF2D[] = headsOf(measure(1, 1)).filter(head => head.x < curve.endPoint.x - 0.5);
        expect(after.length).to.be.greaterThan(8);
        for (const head of after) {
            expect(yAt(head.x), "under the triplets of m73").to.be.greaterThan(head.y + 0.5);
        }
        for (const line of [upper, lower]) {
            const origin: PointF2D = line.PositionAndShape.AbsolutePosition;
            for (const ink of (line.Measures as VexFlowMeasure[]).flatMap(m => m.TupletNumberInk)) {
                expect(points.some(p => p.x > origin.x + ink.left && p.x < origin.x + ink.right &&
                    p.y > origin.y + ink.top && p.y < origin.y + ink.bottom), `through the number at ${ink.left}`).to.equal(false);
            }
        }
    });

    it("a crescendo keeps off a beam between the staves (Rachmaninoff, Cello Sonata Op.19 II, piano m92, m94)", async () => {
        await render("test_wedge_off_cross_staff_beam.musicxml");
        const [first, second]: MusicSystem[] = systems();
        // between the right hand's staff and the beam
        expect(wedges(first.StaffLines[0])[0].middle, "m92: on the beam before").to.be.lessThan(9);
        const ends: Map<any, { tipX: number, openX: number }> = (osmd as any).drawer.crossStaffWedgeEnds;
        const moved: any[] = second.StaffLines[0].AbstractExpressions.filter((e: any) => ends.has(e));
        expect(moved.length, "m94: moved off the beam's end").to.equal(1);
    });

    it("a tenuto isn't in the place of a ledger line (Rachmaninoff, Cello Sonata Op.19 IV, piano m48-49)", async () => {
        await render("test_tenuto_off_ledger_line.musicxml");
        let count: number = 0;
        for (const gve of [1, 2].flatMap(index => entries(measure(index)))) {
            const note: any = gve.vfStaveNote;
            const lines: number[] = note.getKeyProps?.().map((key: any) => key.line) ?? [];
            for (const mark of note.getModifiers().filter((m: any) => m.type === "a-")) {
                // (below a head on a ledger line)
                if (Math.min(...lines) > -1 || Math.min(...lines) % 1 !== 0 || mark.getPosition() !== 4) {
                    continue;
                }
                const glyph: any = mark.glyph;
                let y: number = undefined;
                mark.glyph = Object.create(glyph, { render: { value: (_ctx: any, _x: number, glyphY: number): void => { y = glyphY; } } });
                mark.draw();
                mark.glyph = glyph;
                const distance: number = (y - Math.max(...note.getYs())) / 10;
                expect(distance, `m${gve.parentStaffEntry.parentMeasure.MeasureNumber}: 1 before`).to.be.closeTo(1.3, 0.01);
                count++;
            }
        }
        expect(count).to.be.greaterThan(0);
    });

    it("the number and slur of a triplet under a rest stay in the staff (Rachmaninoff, Cello Sonata Op.19 IV, piano m202)", async () => {
        await render("test_tuplet_number_under_rest.musicxml");
        const line: StaffLine = systems()[0].StaffLines[0];
        const [under, open]: VexFlowMeasure[] = [measure(0), measure(1)];
        expect(under.TupletNumberInk.length).to.equal(2);
        for (const ink of under.TupletNumberInk) {
            expect(ink.top, "over the staff, in the rest, before").to.be.greaterThan(1);
        }
        for (const time of [0.25, 0.75]) {
            expect(highest(slursAt(line, time)[0])).to.be.greaterThan(-0.1);
        }
        // without a rest over it: outside the staff
        for (const ink of open.TupletNumberInk) {
            expect(ink.bottom).to.be.lessThan(0);
        }
    });

    it("a slur under a held note's tie stays under the tie (Rachmaninoff, Cello Sonata Op.19 IV, piano m70)", async () => {
        await render("test_slur_under_tie.musicxml");
        const line: StaffLine = systems()[0].StaffLines[0];
        const slur: GraphicalSlur = slursAt(line, 1)[0];
        expect(slur.IsUnderTie).to.equal(true);
        expect(highest(slur), "over the tie before").to.be.greaterThan(-2.6);
        expect(line.GraphicalSlurs.filter(other => other.IsUnderTie).length).to.equal(1);
    });

    it("the first piece of a slur over the other staff's notes goes over them too " +
       "(Rachmaninoff, Cello Sonata Op.19 IV, piano m22)", async () => {
        await render("test_slur_over_other_staff_system_break.musicxml", 1);
        const [first, second]: MusicSystem[] = systems();
        const lower: StaffLine = first.StaffLines[1];
        const curves: CrossStaffCurve[] = slursAt(lower, 0).map(slur => slur.crossStaffCurve).filter(curve => curve);
        expect(curves.length, "an ordinary piece under the beam before").to.equal(1);
        const upperY: number = first.StaffLines[0].PositionAndShape.AbsolutePosition.y;
        expect(Math.min(...curves[0].sample(100).map(p => p.y)), "over the lower staff")
            .to.be.lessThan(lower.PositionAndShape.AbsolutePosition.y - 2);
        expect(curves[0].endPoint.x, "to the end of the system").to.be.greaterThan(
            lower.PositionAndShape.AbsolutePosition.x + lower.PositionAndShape.Size.width - 1);
        expect(curves[0].endPoint.y).to.be.greaterThan(upperY);
        expect(slursAt(second.StaffLines[1], 0).length, "goes on in the next system").to.equal(1);
    });

    it("the inner of two slurs between chords stays between them where a head is displaced " +
       "(Glazunov, Chant du Ménestrel Op.71, piano m32)", async () => {
        await render("test_slur_inner_chord_displaced_head.musicxml");
        const slurs: GraphicalSlur[] = slursAt(systems()[0].StaffLines[0], 1.25)
            .sort((a, b) => b.bezierStartPt.y - a.bezierStartPt.y);
        expect(slurs.length).to.equal(2);
        // under the outer slur's ends, at the D6 and F6
        expect(highest(slurs[0])).to.be.greaterThan(slurs[1].bezierStartPt.y + 1);
    });

    it("a crescendo's piece after a system break goes to the diminuendo that follows it " +
       "(Beethoven, Cello Sonata Op.69 III, piano m194-195)", async () => {
        await render("test_wedge_pair_system_break.musicxml", 3);
        const [crescendo, diminuendo] = wedges(systems()[1].StaffLines[0]);
        expect(diminuendo.left - crescendo.right, "3.9 before").to.be.within(0.3, 1);
    });

    it("a clef in a beam of a full measure stands off the heads around it (Popper, Hungarian Rhapsody Op.68, m19)", async () => {
        await render("test_clef_in_beam_overfull.musicxml", 0, 820);
        const notes: any[] = entries(measure(0)).filter(gve => gve.notes[0].sourceNote.PrintObject && gve.notes.length === 1)
            .map(gve => gve.vfStaveNote).sort((a: any, b: any) => a.getAbsoluteX() - b.getAbsoluteX());
        let count: number = 0;
        notes.forEach((note, i) => {
            const group: any = note.getModifiers().find((modifier: any) => modifier.getCategory() === "notesubgroup");
            if (!group || i === 0) {
                return;
            }
            const clef: any = group.subNotes[0];
            clef.setStave(note.getStave());
            group.alignSubNotesWithNote(group.subNotes, note);
            const left: number = clef.getAbsoluteX() + clef.glyph.bbox.getX();
            const right: number = left + clef.glyph.bbox.getW();
            // (the width of a full-size head: these are cue notes)
            expect(left - notes[i - 1].getNoteHeadEndX(), `clef ${i}: 3.4 px on the head before it before`).to.be.greaterThan(0);
            expect(note.getNoteHeadBeginX() - right).to.be.greaterThan(0);
            count++;
        });
        expect(count).to.equal(3);
    });
});
