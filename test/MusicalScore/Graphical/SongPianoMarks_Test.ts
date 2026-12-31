import { expect } from "vitest";
import Vex from "vexflow";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { VexFlowMusicSheetDrawer } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMusicSheetDrawer";
import { VexFlowNoteheadParenthesis } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowNoteheadParenthesis";
import { PlacementEnum } from "../../../src/MusicalScore/VoiceData/Expressions/AbstractExpression";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Curves, rests, small notes and signs of songs of 1905 to 1929 with piano (Kern, Romberg, Herbert, Gershwin and others), each in
 * the measures it was found in. Same fixtures and checks as osmd-dart test/song_piano_marks_test.dart.
 */
describe("Marks of songs with piano", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    async function render(file: string, width: number = 500): Promise<void> {
        container = TestUtils.getDivElement(document);
        container.style.width = `${width}px`;
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore(`test_song_${file}.musicxml`));
        osmd.render();
    }
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    const lines: () => StaffLine[] = () => osmd.GraphicSheet.MusicPages.flatMap(p => p.MusicSystems).flatMap(s => s.StaffLines);
    const last: <T>(items: T[]) => T = items => items[items.length - 1];
    const slurs: () => GraphicalSlur[] = () => lines().flatMap(line => line.GraphicalSlurs);
    /** The voice entries of the staff (by its number from the top) in the measure (by its XML number), with the vexflow note. */
    function entries(staff: number, measure?: number): { gve: any, note: any, names: string[] }[] {
        return osmd.GraphicSheet.MusicPages.flatMap(p => p.MusicSystems).flatMap(s => s.StaffLines[staff].Measures)
            .filter(m => measure === undefined || m.parentSourceMeasure.MeasureNumberXML === measure)
            .flatMap(m => m.staffEntries).flatMap(e => e.graphicalVoiceEntries)
            .map(gve => ({ gve, note: (gve as any).vfStaveNote, names: gve.notes.map(n => name(n.sourceNote)) }));
    }
    const name: (note: any) => string = note => note.isRest() ? "rest" : note.ToStringShort(3);
    const headXs: (note: any) => number[] = note => note.note_heads.map((head: any) => head.getAbsoluteX() / 10);
    const headRight: (note: any) => number = note => Math.max(...note.note_heads.map((head: any) => head.getAbsoluteX() + head.getWidth())) / 10;
    const slur: (start: string, end: string) => GraphicalSlur = (start, end) => slurs().find(s =>
        s.slur.StartNote && s.slur.EndNote && name(s.slur.StartNote) === start && name(s.slur.EndNote) === end);
    const points: (curve: GraphicalSlur) => { x: number, y: number }[] = curve =>
        Array.from({ length: 100 }, (_, i) => curve.calculateCurvePointAtIndex(i / 100));

    /** The arcs of the grace notes and the ties as drawn: x and y (px / 10) of their ends. */
    function drawnArcs(): { left: number, right: number, leftY: number, rightY: number }[] {
        const tie: any = (Vex.Flow as any).StaveTie.prototype;
        const renderTie: (params: any) => void = tie.renderTie;
        const arcs: { left: number, right: number, leftY: number, rightY: number }[] = [];
        tie.renderTie = function(params: any): void {
            (this.first_indices ?? [0]).forEach((index: number, i: number) => {
                const [first, second] = [
                    { x: (params.first_x_px + this.render_options.first_x_shift) / 10, y: params.first_ys[index] / 10 },
                    { x: (params.last_x_px + this.render_options.last_x_shift) / 10, y: params.last_ys[this.last_indices?.[i] ?? 0] / 10 },
                ].sort((a, b) => a.x - b.x);
                arcs.push({ left: first.x, right: second.x, leftY: first.y, rightY: second.y });
            });
            renderTie.call(this, params);
        };
        try {
            osmd.render();
        } finally {
            tie.renderTie = renderTie;
        }
        return arcs;
    }

    it("slurs from before the endings of a repeat also go into the second ending", async () => {
        await render("slur_second_ending", 1200);
        const pieces: GraphicalSlur[] = slurs().filter(s => s.slur.StartNote.SourceMeasure.MeasureNumberXML === 54 &&
            s.slur.EndNote.SourceMeasure.MeasureNumberXML === 57);
        expect(pieces.length, slurs().map(s => `${s.slur.StartNote.SourceMeasure.MeasureNumberXML}>${s.slur.EndNote.SourceMeasure.MeasureNumberXML}`).join())
            .to.be.greaterThan(1);
        // a short piece from the ending's barline to its first note
        for (const staff of [1, 2].map(n => lines()[n - 1])) {
            const measure: any = staff.Measures.find((m: any) => m.parentSourceMeasure.MeasureNumberXML === 57);
            const left: number = measure.PositionAndShape.RelativePosition.x;
            const piece: GraphicalSlur = staff.GraphicalSlurs.find(s => s.slur.EndNote.SourceMeasure.MeasureNumberXML === 57 &&
                s.bezierStartPt.x > left - 1);
            expect(piece, `staff ${staff.ParentStaff.idInMusicSheet}`).not.to.equal(undefined);
        }
    });

    it("ties and a held syllable from before the endings of a repeat also go into the second ending", async () => {
        await render("second_ending", 2400);
        const chord: any[] = entries(1, 53)[0].gve.notes.map((n: any) => n.sourceNote);
        const direction: (tone: string) => PlacementEnum = tone => chord.find(n => name(n) === tone).TieStopWithoutStartDirection;
        expect(direction("Ab4"), "up as into the first ending").to.equal(PlacementEnum.Above);
        expect(direction("C4"), "down as into the first ending").to.equal(PlacementEnum.Below);
        const voice: StaffLine = lines()[0];
        const [second, end] = [53, 54].map(n => voice.Measures.find((m: any) => m.parentSourceMeasure.MeasureNumberXML === n));
        const from: number = second.PositionAndShape.RelativePosition.x;
        const held: any = voice.LyricLines.find((l: any) => l.Start.x > from - 0.5 && l.Start.x < from + 2);
        expect(held, voice.LyricLines.map((l: any) => `${l.Start.x}-${l.End.x}`).join()).not.to.equal(undefined);
        expect(held.End.x, "to the last held note").to.be.greaterThan(end.PositionAndShape.RelativePosition.x + 3);
    });

    it("only the cue note of a chord with a full-size note is small", async () => {
        await render("cue_note_in_chord");
        const chords: any[] = entries(0, 17).filter(e =>
            e.gve.notes.some((n: any) => n.sourceNote.IsCueNote) && e.gve.notes.some((n: any) => !n.sourceNote.IsCueNote));
        expect(chords.length).to.be.greaterThan(0);
        for (const { gve, note } of chords) {
            const width: (cue: boolean) => number[] = cue => note.note_heads.filter((_: any, i: number) =>
                gve.notes[i].sourceNote.IsCueNote === cue).map((head: any) => head.getWidth());
            expect(Math.max(...width(true)), "the cue head").to.be.lessThan(0.8 * Math.min(...width(false)));
            expect(Math.min(...width(false)), "the other head").to.be.greaterThan(11);
        }
    });

    it("a note without a stem stands in the column of the chord of the voice with one", async () => {
        await render("stemless_heads", 700);
        const stemless: any[] = [0, 1].flatMap(staff => entries(staff, 30).filter(e => e.note.osmdStemless).map(e => ({ staff, ...e })));
        expect(stemless.length).to.be.greaterThan(0);
        for (const { staff, gve, note } of stemless) {
            const others: any[] = entries(staff, 30).filter(e => e.gve !== gve && e.gve.parentStaffEntry === gve.parentStaffEntry && !e.note.isRest());
            const columns: number[] = others.flatMap(e => headXs(e.note));
            expect(Math.min(...columns.map(x => Math.abs(x - headXs(note)[0]))), "beside no column").to.be.lessThan(0.05);
        }
    });

    it("a rest under a held chord with its ties on one side is low in the staff", async () => {
        await render("rest_under_held_chord");
        const rests: any[] = entries(0, 18).filter(e => e.note.isRest() && e.gve.notes[0].sourceNote.PrintObject);
        expect(rests.length).to.equal(1);
        expect(rests[0].note.getKeyProps()[0].line).to.be.lessThan(2);
    });

    it("the last rest of a voice stays by the staff", async () => {
        await render("rest_at_end");
        for (const { note } of [0, 1].flatMap(staff => entries(staff, 71)).filter(e => e.note.isRest() && e.gve.notes[0].sourceNote.PrintObject)) {
            expect(note.getKeyProps()[0].line).to.be.lessThan(5.5);
        }
    });

    it("the rest of an inner voice is clear of the other voices' notes and stems", async () => {
        await render("rest_inner_voice");
        const [first] = entries(0, 40).filter(e => e.note.isRest() && e.gve.notes[0].sourceNote.PrintObject);
        const line: number = first.note.getKeyProps()[0].line;
        expect(line, "not over the top note").to.be.lessThan(5);
        const at: any[] = entries(0, 40).filter(e => e.gve.parentStaffEntry === first.gve.parentStaffEntry && !e.note.isRest());
        const ink: any = first.note.getBoundingBox();
        for (const { note } of at) {
            const { topY, baseY } = note.getStemExtents();
            const crossed: boolean = note.getStemX() > ink.getX() - 1 && note.getStemX() < ink.getX() + ink.getW() + 1 &&
                Math.min(topY, baseY) < first.note.getYs()[0] + 10 && Math.max(topY, baseY) > first.note.getYs()[0] - 10;
            expect(crossed, `the stem at ${note.getStemX()} in the rest from ${ink.getX()}`).to.equal(false);
            for (const key of note.getKeyProps()) {
                expect(Math.abs(key.line - line), "its height from a head").to.be.greaterThan(1.4);
            }
        }
    });

    it("a caesura has room after a flag or a rest", async () => {
        for (const file of ["caesura_after_flag", "caesura_after_rest"]) {
            await render(file, 300);
            const padded: any[] = [0, 1].flatMap(staff => entries(staff)).filter(e => e.note.paddingRight >= 10);
            expect(padded.length, file).to.be.greaterThan(0);
        }
    });

    it("the arc of a grace note ends at the chord's note the slur ends on and starts beside its own stem", async () => {
        await render("grace_arc_chord", 900);
        const arcs: any[] = drawnArcs();
        const graceArcs: any[] = entries(0).filter(e => e.gve.parentVoiceEntry.IsGrace).map(e => {
            const right: number = headRight(e.note);
            return { grace: e.note, arc: arcs.filter(arc => arc.right > right && Math.abs(arc.left - right) < 2).sort((a, b) => a.left - b.left)[0] };
        }).filter(e => e.arc);
        expect(graceArcs.length).to.be.greaterThan(1);
        for (const { grace, arc } of graceArcs) {
            expect(arc.leftY - arc.rightY, "no way down the chord").to.be.greaterThan(-1.6);
            if (arc.leftY < grace.getYs()[0] / 10) { // above, on the stem's side
                expect(arc.left, "right of the stem").to.be.greaterThan(grace.getStemX() / 10);
            }
        }
    });

    it("a tie from the system before is at least two spaces long", async () => {
        await render("tie_system_start");
        const first: any = entries(0, 21)[0].note;
        const arcs: any[] = drawnArcs().filter(arc => Math.abs(arc.right - headXs(first)[0]) < 1);
        expect(arcs.length).to.be.greaterThan(0);
        for (const arc of arcs) {
            expect(arc.right - arc.left).to.be.greaterThan(1.9);
        }
    });

    it("a slur between the heads to a note with an accidental has its room", async () => {
        await render("tie_before_double_flat", 330);
        const curve: GraphicalSlur = slur("Eb4", "Ebb4") ?? slurs().find(s => name(s.slur.EndNote).startsWith("Ebb"));
        expect(curve, slurs().map(s => `${name(s.slur.StartNote)}>${name(s.slur.EndNote)}`).join()).not.to.equal(undefined);
        expect(curve.bezierEndPt.x - curve.bezierStartPt.x).to.be.greaterThan(0.9);
    });

    it("an accent goes over both slurs over its note", async () => {
        await render("accent_over_two_slurs", 480);
        const line: StaffLine = lines()[1];
        const inks: any[] = (line.Measures[0] as any).AccentInk.filter((ink: any) => ink.above);
        expect(inks.length).to.equal(3);
        for (const ink of inks) {
            const shift: number = (ink.accent.slurClearanceYShift ?? 0) / 10;
            for (const curve of line.GraphicalSlurs) {
                for (const point of points(curve).filter(p => p.x > ink.left && p.x < ink.right)) {
                    expect(point.y > ink.bottom + shift || point.y < ink.top + shift, `slur at ${point.y}, accent ${ink.top + shift}`).to.equal(true);
                }
            }
        }
    });

    it("a slur goes outside the shorter slur of the other voice from the same time", async () => {
        await render("slur_outside_other_voice_slur", 1000);
        const inner: GraphicalSlur = slur("D3", "D2");
        const outer: GraphicalSlur = slur("D3", "E2");
        const under: number[] = points(inner).filter((_, i) => i % 11 === 0).map(p =>
            points(outer).reduce((a, b) => Math.abs(b.x - p.x) < Math.abs(a.x - p.x) ? b : a).y - p.y);
        expect(Math.min(...under.slice(1)), under.map(y => y.toFixed(2)).join()).to.be.greaterThan(0);
        expect(last(under), `at the end of the short slur ${last(under)}`).to.be.greaterThan(0.5);
    });

    it("the strokes of a tremolo start below the beam", async () => {
        await render("tremolo_under_beam", 480);
        const notes: any[] = entries(0, 35).flatMap(e => e.gve.notes).map(n => n.sourceNote).filter(n => n.TremoloInfo?.tremoloBetweenNotes);
        expect([...new Set(notes.map(n => (VexFlowMusicSheetDrawer as any).tremoloBeamHeight?.(n)))].sort()).to.deep.equal([0, 0.5]);
        const beamed: any[] = entries(0, 35).filter(e => e.note.beam);
        // 3 strokes, their padding and the beam fit between the stem's tip and the nearest head
        for (const { note } of beamed) {
            const { topY, baseY } = note.getStemExtents();
            expect(Math.abs(baseY - topY) / 10).to.be.greaterThan(3);
        }
    });

    it("two parenthesized heads a second apart are in one pair of parentheses", async () => {
        await render("parentheses_second");
        const chord: any = entries(0, 41).find(e => e.note.note_heads?.length === 3).note;
        const signs: any[] = chord.getModifiers().filter((m: any) => m instanceof VexFlowNoteheadParenthesis);
        expect(signs.length).to.equal(2);
    });

    it("a roll's wave is left of the fermata of the chord in the other hand", async () => {
        await render("roll_beside_fermata", 330);
        const fermata: any = last((lines()[1].Measures[0] as any).FermataInk);
        const stroke: any = entries(0).concat(entries(1)).flatMap(e => e.note.getModifiers().map((m: any) => ({ m, note: e.note })))
            .filter(({ m }) => m.getCategory?.() === "strokes")[0];
        const measure: any = lines()[1].Measures[0];
        const x: number = measure.PositionAndShape.AbsolutePosition.x + fermata.left - measure.PositionAndShape.RelativePosition.x;
        expect(stroke.m.drawn_x / 10, `the fermata from ${x}`).to.be.lessThan(x - 0.2);
    });

    it("words over a trill line are clear of it with their descenders", async () => {
        await render("word_over_trill_line", 330);
        const line: StaffLine = lines()[0];
        const word: any = line.AbstractExpressions.find((e: any) => e.Label?.Label?.text?.startsWith("portato"));
        const wave: any = line.WavyLines[0];
        const box: any = word.Label.PositionAndShape;
        const bottom: number = box.RelativePosition.y + box.BorderBottom;
        expect(bottom, `the wave from ${wave.OverStaffInk?.top}`).to.be.lessThan(wave.OverStaffInk?.top ?? -Infinity);
    });
});
