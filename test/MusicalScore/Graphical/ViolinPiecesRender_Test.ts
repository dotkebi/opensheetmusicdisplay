import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalContinuousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalContinuousDynamicExpression";
import { GraphicalInstantaneousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalInstantaneousDynamicExpression";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { GraphicalUnknownExpression } from "../../../src/MusicalScore/Graphical/GraphicalUnknownExpression";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import Vex from "vexflow";
const VF: any = Vex.Flow;

/** Excerpts of violin pieces in which a mark was hidden, on top of another or away from its note. As osmd-dart
 *  test/violin_pieces_render_test.dart. */
describe("Marks in excerpts of violin pieces", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(() => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1024px";
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    async function render(score: string): Promise<void> {
        osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
        await osmd.load(TestUtils.getScore(score));
        osmd.render();
    }
    function measure(index: number, staff: number = 0): VexFlowMeasure {
        return osmd.GraphicSheet.MeasureList[index][staff] as VexFlowMeasure;
    }
    function entries(gMeasure: VexFlowMeasure): VexFlowVoiceEntry[] {
        return gMeasure.staffEntries.flatMap(se => se.graphicalVoiceEntries) as VexFlowVoiceEntry[];
    }
    function systems(): MusicSystem[] {
        return osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems);
    }
    /** [voice, time, line] of the rests of a measure (line 0: the bottom line) */
    function rests(gMeasure: VexFlowMeasure): [number, number, number][] {
        return entries(gMeasure).filter(gve => gve.notes[0].sourceNote.isRest() && gve.notes[0].sourceNote.PrintObject)
            .map(gve => [gve.parentVoiceEntry.ParentVoice.VoiceId, gve.parentVoiceEntry.Timestamp.RealValue,
                (gve.vfStaveNote as any).getKeyLine(0)]);
    }

    it("a rest among other voices' notes stands on its own voice's side, near the staff (Franck, Violin Sonata II, piano m13)", async () => {
        await render("test_rests_among_voices_1.musicxml");
        const last: number[] = rests(measure(0, 1)).find(([voice, time]) => voice === 5 && time === 0.875);
        expect(last[2], "the left hand's last 8th rest, over the staff at line 9 before").to.be.at.most(2);
    });

    it("a rest between two voices' notes stands between their heads (Franck, Violin Sonata II, piano m126)", async () => {
        await render("test_rests_among_voices_1.musicxml");
        const between: [number, number, number][] = rests(measure(1, 1));
        expect(between.length).to.equal(1);
        expect(between[0][2], "between F3 and D4, under the staff before").to.be.within(4.5, 6);
    });

    it("a rest between two voices' heads with little room between stands right of them (Franck, Violin Sonata IV, piano m210)", async () => {
        // not under the lower one at its stem
        await render("test_rest_beside_whole_note.musicxml");
        const notes: Map<number, any> = new Map(entries(measure(0)).filter(gve => gve.parentVoiceEntry.Timestamp.RealValue === 0)
            .map(gve => [gve.parentVoiceEntry.ParentVoice.VoiceId, gve.vfStaveNote]));
        const rest: any = notes.get(4);
        expect(rest.isRest()).to.equal(true);
        expect(rest.getKeyLine(0), "between B3 and G#4, under the B3 before").to.be.within(0, 1.5);
        for (const voice of [1, 2, 3]) {
            expect(rest.getNoteHeadBeginX()).to.be.at.least(notes.get(voice).getNoteHeadEndX());
        }
    });

    it("two voices' rests while a third voice sounds stand on both sides of it (Bach, Chaconne BWV 1004 m10)", async () => {
        await render("test_two_rests_among_voices.musicxml");
        const both: [number, number, number][] = rests(measure(0));
        expect(both.map(([voice, time]) => [voice, time])).to.deep.equal([[1, 0.125], [2, 0.125], [1, 0.375], [2, 0.375]]);
        for (const [voice, , line] of both) {
            if (voice === 1) {
                expect(line).to.be.greaterThan(5);
            } else {
                expect(line).to.be.lessThan(2);
            }
        }
    });

    it("two voices' rests under a third voice's notes stand one over the other under it (Bach, Fuga BWV 1003 m82)", async () => {
        await render("test_two_rests_under_voice.musicxml");
        const both: [number, number, number][] = rests(measure(0));
        for (const time of [0.125, 0.375]) {
            const [lower, upper]: number[] = [2, 3].map(voice => both.find(rest => rest[0] === voice && rest[1] === time)[2]);
            expect(upper, "in the staff, under the first voice").to.be.within(2, 4);
            expect(upper - lower, "clear of each other").to.be.at.least(2);
        }
    });

    it("the lower of two voices' rests stands under a third voice's low note held into it (Lalo, Symphonie espagnole IV m18)", async () => {
        await render("test_two_rests_low_held_voice.musicxml");
        const both: [number, number, number][] = rests(measure(0)).filter(rest => rest[1] === 0.4375);
        expect(both.find(rest => rest[0] === 1)[2], "in the staff").to.be.within(2, 4);
        expect(both.find(rest => rest[0] === 2)[2], "under the held B3").to.be.at.most(-2);
    });

    it("words before a dynamic stay on its line with a \"cresc.\" right after it (Massenet, Meditation, violin m14)", async () => {
        osmd.EngravingRules.DefaultFontFamily = "Times New Roman";
        await render("test_words_before_dynamic.musicxml");
        const expressions: any[] = systems()[0].StaffLines[0].AbstractExpressions;
        const words: any = expressions.find(e => e instanceof GraphicalUnknownExpression).Label.PositionAndShape;
        const dynamic: any = expressions.find(e => e instanceof GraphicalInstantaneousDynamicExpression).PositionAndShape;
        const cresc: any = expressions.find(e => e instanceof GraphicalContinuousDynamicExpression && e.IsVerbal);
        expect(words.RelativePosition.x + words.BorderRight).to.be.at.most(dynamic.RelativePosition.x + dynamic.BorderLeft);
        expect(words.RelativePosition.y, "on the line of the dynamic (their origins: top and baseline)")
            .to.be.lessThan(dynamic.RelativePosition.y);
        expect(cresc.PositionAndShape.RelativePosition.x + cresc.Label.PositionAndShape.RelativePosition.x +
            cresc.Label.PositionAndShape.BorderLeft).to.be.at.least(dynamic.RelativePosition.x + dynamic.BorderRight);
    });

    it("a rest on the other hand's staff stands on the side of its voice's staff (Franck, Violin Sonata IV, piano m180)", async () => {
        await render("test_rests_among_voices_2.musicxml");
        const upper: [number, number, number][] = rests(measure(0, 0));
        expect(upper.length).to.equal(1);
        expect(upper[0][2], "the left hand's rest under the right hand's chord").to.be.at.most(1);
    });

    it("the dot of a note goes past another voice's head that would cover it (Franck, Violin Sonata III, piano m1 and m22)", async () => {
        await render("test_three_voices_covered_dot.musicxml");
        for (const index of [0, 1]) {
            const notes: any[] = entries(measure(index)).map(gve => gve.vfStaveNote);
            const dotted: any = notes.find(note => note.dots > 0);
            const moved: any = notes.find(note => note.getXShift() > 0);
            expect(dotted.osmdDotShift, `measure ${index + 1}`).to.be.at.least(moved.getXShift() - 1e-6);
        }
    });

    it("an accidental stands left of another voice's displaced head (Franck, Violin Sonata IV, piano m57)", async () => {
        await render("test_accidental_other_voice_displaced_head.musicxml");
        const notes: any[] = entries(measure(0)).map(gve => gve.vfStaveNote);
        const second: any = notes.find(note => note.keys.length === 2);
        const sharp: any = notes.find(note => note.keys.join() === "dn/4").modifiers.find((modifier: any) => modifier.getCategory() === "accidentals");
        expect(second.getExtraLeftPx()).to.be.greaterThan(0);
        expect(-sharp.x_shift, "the sharp's shift to the left").to.be.at.least(second.getExtraLeftPx());
    });

    it("a bare cross-staff tuplet number stands at the staff with most of its notes (Vitali, Chaconne, piano m187)", async () => {
        await render("test_cross_staff_tuplet_bare_number.musicxml");
        const counts: number[][] = [0, 1].map(staff => Object.values((measure(0, staff) as any).vftuplets).flat().filter(Boolean)
            .map((tuplet: any) => tuplet.notes.length));
        expect(counts).to.deep.equal([[], [3, 3]]);
    });

    it("a trill's wavy line written below goes below, through its trill mark, and ends with the system (Vitali, Chaconne m59)", async () => {
        await render("test_trill_line_below.musicxml");
        const perSystem: any[][] = systems().map(system => system.StaffLines[0].WavyLines);
        expect(perSystem.map(lines => lines.length), "no fragment in the second system").to.deep.equal([1, 0]);
        const line: any = perSystem[0][0];
        expect(line.belowLine).to.be.greaterThan(4);
        const mark: any = entries(measure(0)).flatMap(gve => (gve.vfStaveNote as any).modifiers).find(modifier => modifier.type === "tr");
        expect(mark.position).to.equal(VF.Modifier.Position.BELOW);
        const markCentre: number = ((mark.layoutInk.top + mark.layoutInk.bottom) / 2 + (mark.slurClearanceYShift ?? 0)) / 10;
        expect(markCentre).to.be.closeTo(line.belowLine, 0.6);
    });

    it("draws the trill marks of a chord's upper and lower note (Vitali, Chaconne m202)", async () => {
        await render("test_two_trills_on_chord.musicxml");
        const marks: any[] = entries(measure(0)).flatMap(gve => (gve.vfStaveNote as any).modifiers).filter(modifier => modifier.type === "tr");
        expect(marks.map(mark => mark.position)).to.deep.equal([VF.Modifier.Position.ABOVE, VF.Modifier.Position.BELOW]);
    });

    it("words and a wedge starting at the same note don't overlap (Wieniawski, Scherzo-Tarantelle m153)", async () => {
        await render("test_words_and_wedge_same_start.musicxml");
        const expressions: any[] = systems()[0].StaffLines[0].AbstractExpressions.filter(e => e instanceof GraphicalContinuousDynamicExpression);
        const wedge: any = expressions.find(e => !e.IsVerbal);
        const words: any = expressions.find(e => e.IsVerbal);
        const wedgeBottom: number = Math.max(...wedge.Lines.flatMap((l: any) => [l.Start.y, l.End.y]));
        expect(words.PositionAndShape.RelativePosition.y + words.PositionAndShape.BorderMarginTop).to.be.at.least(wedgeBottom - 0.05);
    });

    it("a repeat starting after a repeat end and a time change has its sign after the time signature (Monti, Csardas m22)", async () => {
        await render("test_repeat_start_after_time_change.musicxml");
        const end: any = measure(0).getVFStave().getModifiers().filter((modifier: any) => modifier.getCategory() === "barlines")[1];
        expect(end.type, "a repeat end only").to.equal(VF.Barline.type.REPEAT_END);
        const modifiers: any[] = measure(1).getVFStave().getModifiers();
        const begin: any = modifiers.find(modifier => modifier.getCategory() === "barlines");
        const time: any = modifiers.find(modifier => modifier.getCategory() === "timesignatures");
        expect(begin.type).to.equal(VF.Barline.type.REPEAT_BEGIN);
        expect(begin.getX()).to.be.greaterThan(time.getX());
    });

    it("a slur over a beam crossing to the upper staff starts over that beam at a system break (Massenet, Meditation, piano m64)", async () => {
        await render("test_cross_staff_slur_system_break.musicxml");
        const pieces: GraphicalSlur[][] = systems()[0].StaffLines.map((line: StaffLine) => line.GraphicalSlurs);
        expect(pieces.map(slurs => slurs.length), "the lower staff keeps its own slur only").to.deep.equal([1, 1]);
        const piece: GraphicalSlur = pieces[0][0];
        const start: any = piece.slur.StartNote;
        expect(start.ParentStaff.idInMusicSheet, "from a note of the lower staff").to.equal(1);
        expect(Math.max(piece.bezierStartPt.y, piece.bezierEndPt.y), "over the upper staff").to.be.lessThan(0);
        expect(systems()[1].StaffLines[0].GraphicalSlurs.length, "its second piece").to.equal(1);
    });

    it("a slur down to the other staff goes over the notes there in an arch (Franck, Violin Sonata IV, piano m64)", async () => {
        await render("test_cross_staff_slur_blocked.musicxml");
        const slur: GraphicalSlur = systems()[0].StaffLines[0].GraphicalSlurs.find(s =>
            s.slur.StartNote.ParentStaff !== s.slur.EndNote.ParentStaff);
        const { bezierStartPt: a, bezierEndPt: b, bezierEndControlPt: c } = slur;
        const straight: number = a.y + (b.y - a.y) * (c.x - a.x) / (b.x - a.x);
        expect(c.y, "the curve's end over the straight line").to.be.lessThan(straight - 1);
    });
});
