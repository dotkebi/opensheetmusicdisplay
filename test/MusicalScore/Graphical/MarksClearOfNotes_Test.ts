import { expect } from "vitest";
import Vex from "vexflow";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalContinuousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalContinuousDynamicExpression";
import { GraphicalInstantaneousTempoExpression } from "../../../src/MusicalScore/Graphical/GraphicalInstantaneousTempoExpression";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { GraphicalUnknownExpression } from "../../../src/MusicalScore/Graphical/GraphicalUnknownExpression";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Slurs, ties, wedges, figures and words that ran through a note's ink or stood away from their note, each in the measures it
 * was found in. Same as osmd-dart test/marks_clear_of_notes_test.dart.
 */
describe("Marks clear of the notes", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    async function render(name: string, width: number = 790): Promise<void> {
        container = TestUtils.getDivElement(document);
        container.style.width = `${width}px`;
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore(`test_marks_${name}.musicxml`));
        osmd.render();
    }
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    const lines: () => StaffLine[] = () => osmd.GraphicSheet.MusicPages.flatMap(p => p.MusicSystems).flatMap(s => s.StaffLines);
    const measures: () => any[] = () => lines().flatMap(line => line.Measures);
    const voiceEntries: () => any[] = () => measures().flatMap(m => m.staffEntries).flatMap(e => e.graphicalVoiceEntries);
    const expressions: () => any[] = () => lines().flatMap(line => line.AbstractExpressions);

    /** The slur between two notes, e.g. "D0>Eb0" (measureNumber: the XML number of its first measure). */
    function slur(ends: string, measureNumber?: number): GraphicalSlur {
        return lines().flatMap(line => line.GraphicalSlurs).find(s => s.slur.StartNote && s.slur.EndNote &&
            `${s.slur.StartNote.ToStringShort(0)}>${s.slur.EndNote.ToStringShort(0)}` === ends &&
            (measureNumber === undefined || s.slur.StartNote.SourceMeasure.MeasureNumberXML === measureNumber));
    }
    const entryX: (entry: any) => number = entry =>
        entry.parentMeasure.PositionAndShape.RelativePosition.x + entry.PositionAndShape.RelativePosition.x;
    const last: <T>(items: T[]) => T = items => items[items.length - 1];
    const startDx: (ends: string) => number = ends => slur(ends).bezierStartPt.x - entryX(slur(ends).staffEntries[0]);
    const endDx: (ends: string) => number = ends => slur(ends).bezierEndPt.x - entryX(last(slur(ends).staffEntries));
    const endY: (ends: string) => number = ends => slur(ends).bezierEndPt.y;
    const startControlY: (ends: string, measureNumber?: number) => number = (ends, measureNumber) =>
        slur(ends, measureNumber).bezierStartControlPt.y;
    /** The height of a slur between the staves at sixth `index` of its length, from the top of the system. */
    const crossY: (ends: string, index: number) => number = (ends, index) =>
        slur(ends).crossStaffCurve.sample(6)[index].y - lines()[0].PositionAndShape.AbsolutePosition.y;
    function crossEndDx(ends: string): number {
        const entry: any = last(slur(ends).staffEntries);
        return last(slur(ends).crossStaffCurve.sample(6)).x -
            entry.parentMeasure.ParentStaffLine.PositionAndShape.AbsolutePosition.x - entryX(entry);
    }

    const wedges: () => any[] = () => expressions().filter(e => e instanceof GraphicalContinuousDynamicExpression && e.Lines.length > 1);
    const left: (wedge: any) => number = wedge => Math.min(...wedge.Lines.flatMap((l: any) => [l.Start.x, l.End.x]));
    const right: (wedge: any) => number = wedge => Math.max(...wedge.Lines.flatMap((l: any) => [l.Start.x, l.End.x]));

    const pedalRelease: () => number = () => Math.max(...lines().flatMap(line => line.Pedals).map((p: any) => p.ReleaseXOffset ?? 0));
    /** How far (px) the * ends past the end of the notes of its measure. */
    const releasePastEnd: () => number = () => {
        const pedal: any = lines().flatMap(line => line.Pedals).slice(-1)[0];
        const marking: any = pedal.getPedalMarking();
        return pedal.endNote.getAbsoluteX() + (pedal.ReleaseXOffset ?? 0) - 2 +
            marking.constructor.releaseGlyphWidth(marking.render_options.glyph_point_size) - pedal.endNote.getStave().getNoteEndX();
    };
    const blankFigureRows: () => number = () =>
        expressions().filter(e => e instanceof GraphicalUnknownExpression && e.Label.Label.text.startsWith(" \n")).length;
    /** The width of the arc of the first grace note as drawn (px / 10). */
    function graceArcWidth(): number {
        const tie: any = (Vex.Flow as any).StaveTie.prototype;
        const renderTie: (params: any) => void = tie.renderTie;
        const widths: number[] = [];
        tie.renderTie = function(params: any): void {
            widths.push((params.first_x_px - params.last_x_px) / 10);
            renderTie.call(this, params);
        };
        try {
            osmd.render();
        } finally {
            tie.renderTie = renderTie;
        }
        return Math.max(...widths);
    }
    const fermataBottom: () => number = () => measures().flatMap(m => m.FermataInk)[0].bottom;
    const swellFirstHalf: () => number = () => right(wedges()[0]) - left(wedges()[0]);
    const tieStart: () => number = () => Math.max(...measures().flatMap(m => m.vfTies).map(t => t.render_options.first_x_shift));
    const shiftedNotes: () => number = () => voiceEntries().filter(v => v.vfStaveNote?.getXShift() > 0).length;
    const tempoWords: () => number = () =>
        expressions().filter(e => e instanceof GraphicalInstantaneousTempoExpression && e.Label.Label.text === "rit.").length;
    const wedgeStart: () => number = () =>
        left(wedges()[0]) - entryX(measures().find(m => m.parentSourceMeasure.MeasureNumberXML === 49).staffEntries[0]);
    function rehearsalDx(): number {
        const mark: any = osmd.Sheet.SourceMeasures.flatMap((m: any) => m.rehearsalExpressions ?? [m.rehearsalExpression]).find(m => m);
        return mark?.timestamp?.RealValue ?? 0;
    }

    it("a slur starts beside the dot of another voice under it (Strauss, Allerseelen m25)", async () => {
        await render("slur_beside_dot");
        expect(startDx("D0>Eb0")).to.be.greaterThan(1);
    });

    it("a slur ends beside the notehead it cannot reach from above (Strauss, Allerseelen m41)", async () => {
        await render("slur_end_beside_rest");
        expect(endDx("Eb-1>Db1")).to.be.lessThan(-2.2);
    });

    it("a pedal release stands at its own beat, not after the other staff (Strauss, Allerseelen m43)", async () => {
        await render("pedal_release_other_voice");
        expect(pedalRelease()).to.be.lessThan(85);
    });

    it("the Ped. makes room for its release before a barline (Strauss, Allerseelen m43)", async () => {
        await render("pedal_release_other_voice", 310);
        expect(releasePastEnd()).to.be.lessThan(-5);
    });

    it("a slur between the staves ends left of the sharp of its last note (Fauré, Op. 16 m10)", async () => {
        await render("cross_slur_end_accidental");
        expect(crossEndDx("A0>E#0")).to.be.lessThan(3.8);
    });

    it("figures after a continuation line stay in their row (Bach, BWV 1035 m4)", async () => {
        await render("figures_continuation_line");
        expect(blankFigureRows()).to.equal(2);
    });

    it("the arc of a single grace note stops at the stem of a leap (Bach, BWV 1035 I m7)", async () => {
        await render("grace_arc_leap");
        expect(graceArcWidth()).to.be.lessThan(3);
    });

    it("a harmonic ring stands inside the fermata (Mendelssohn, Op. 109 m67)", async () => {
        await render("harmonic_in_fermata");
        expect(fermataBottom()).to.be.lessThan(-5);
    });

    it("a slur over grace notes clears them (Mendelssohn, Op. 109 ossia m2)", async () => {
        await render("grace_run_slur");
        expect(startControlY("C#1>B0")).to.be.lessThan(-6.7);
    });

    it("the halves of a swell over one note stand beside each other (Schumann, Op. 113 I m38)", async () => {
        await render("swell_one_note");
        expect(swellFirstHalf()).to.be.lessThan(3);
    });

    it("a tie starts after the accent under its first note (Schumann, Op. 113 II m81)", async () => {
        await render("tie_after_accent");
        expect(tieStart()).to.be.greaterThan(1);
    });

    it("a slur ends at the notehead inside the accent (Schumann, Op. 113 III m84)", async () => {
        await render("slur_end_accent_dot", 500);
        expect(endY("E2>Fn2")).to.be.greaterThan(-3);
    });

    it("a slur ends beside the fingering of its last note (Tchaikovsky, Op. 62 m71)", async () => {
        await render("slur_end_fingering");
        expect(endY("C#1>C#1")).to.be.greaterThan(-4);
    });

    it("a slur ends beside the fingering and ring of its last note (Tchaikovsky, Op. 62 m88)", async () => {
        await render("slur_end_harmonic_fingering", 500);
        expect(endY("D1>A1")).to.be.greaterThan(-4.5);
    });

    it("a slur ends under the fingering below its last note (Tchaikovsky, Op. 62 m166)", async () => {
        await render("slur_end_low_fingering", 1000);
        expect(endY("A#-1>A#0")).to.be.greaterThan(5);
    });

    it("a slur between the staves goes around the tenuto of a note it passes (Elgar, Op. 12 m15)", async () => {
        await render("cross_slur_tenuto");
        expect(crossY("G#0>A1", 2)).to.be.greaterThan(14.8);
    });

    it("a slur runs between the voices, not over the upper one (Elgar, Op. 12 m27-28)", async () => {
        await render("slur_between_voices", 1000);
        expect(startControlY("D0>Dn-1", 28)).to.be.greaterThan(0);
    });

    it("the parts of a chord on two staves stand at one x (Elgar, Op. 12 m68)", async () => {
        await render("cross_chord_shift");
        expect(shiftedNotes()).to.equal(2);
    });

    it("a slur between the staves goes around the crescendo (Elgar, Op. 12 m79-81)", async () => {
        await render("cross_slur_wedge");
        expect(crossY("G#0>G#1", 1)).to.be.lessThan(22);
    });

    it("the tempo word of the small staff is kept beside the same one of the part (Elgar, Op. 12 violin m42)", async () => {
        await render("cue_staff_tempo");
        expect(tempoWords()).to.equal(2);
    });

    it("a slur clears the accidental of a note it passes (Bach, BWV 1035 I m11)", async () => {
        await render("slur_inner_accidental");
        expect(startControlY("B1>A#1")).to.be.greaterThan(4.3);
    });

    it("a crescendo written after a grace note starts at the main note (Elgar, Op. 12 m49)", async () => {
        await render("wedge_after_grace");
        expect(wedgeStart()).to.be.greaterThan(-1);
    });

    it("a rehearsal mark stands at the beat it is written at (Schumann, Op. 113 I m29)", async () => {
        await render("rehearsal_offset");
        expect(rehearsalDx()).to.equal(0.5);
    });

    it("a staccato at a stem to a beam in the other staff stands off that staff's lines (Elgar, Op. 12 m64)", async () => {
        await render("staccato_beam_staff");
        const marks: any[] = voiceEntries().flatMap(v => v.vfStaveNote?.modifiers ?? []).filter(m => m.type === "a." && m.beamStaves);
        expect(marks.length).to.be.greaterThan(0);
        for (const mark of marks) {
            const ys: number[] = [];
            const renderGlyph: (...args: any[]) => void = mark.glyph.render;
            mark.glyph.render = (_ctx: any, _x: number, y: number): void => { ys.push(y); };
            mark.draw();
            mark.glyph.render = renderGlyph;
            for (const stave of mark.beamStaves) {
                const line: number = (ys[0] - stave.getYForLine(0)) / 10;
                if (line > -0.4 && line < 4.4) {
                    expect(Math.abs(line - Math.round(line)), `line ${line}`).to.be.greaterThan(0.2);
                }
            }
        }
    });
});
