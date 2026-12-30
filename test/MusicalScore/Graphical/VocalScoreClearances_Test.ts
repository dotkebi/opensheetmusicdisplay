import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { BoundingBox } from "../../../src/MusicalScore/Graphical/BoundingBox";
import { GraphicalContinuousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalContinuousDynamicExpression";
import { GraphicalInstantaneousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalInstantaneousDynamicExpression";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { GraphicalUnknownExpression } from "../../../src/MusicalScore/Graphical/GraphicalUnknownExpression";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Curves, rests and words of vocal scores that ran into each other (musical review, 2026-12-30). Same as osmd-dart
 * test/vocal_score_clearances_test.dart.
 */
describe("Clearances in vocal scores", () => {
    let div: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(() => {
        div = TestUtils.getDivElement(document);
    });
    afterEach(() => {
        osmd?.clear();
        div.remove();
    });

    async function render(score: string | Document, width: number = 1200): Promise<void> {
        div.style.width = `${width}px`;
        osmd = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
        await osmd.load(typeof score === "string" ? TestUtils.getScore(score) : score);
        osmd.render();
    }
    function measure(index: number, staff: number = 0): VexFlowMeasure {
        return osmd.GraphicSheet.MeasureList[index][staff] as VexFlowMeasure;
    }
    function notes(of: VexFlowMeasure, rest: boolean): any[] {
        return of.staffEntries.flatMap(entry => entry.graphicalVoiceEntries as VexFlowVoiceEntry[])
            .filter(gve => gve.notes[0].sourceNote.PrintObject).map(gve => gve.vfStaveNote as any).filter(note => note && !!note.isRest() === rest);
    }
    function box(of: BoundingBox): { left: number, right: number, top: number, bottom: number } {
        return {
            left: of.RelativePosition.x + of.BorderLeft, right: of.RelativePosition.x + of.BorderRight,
            top: of.RelativePosition.y + of.BorderTop, bottom: of.RelativePosition.y + of.BorderBottom,
        };
    }
    function words(of: VexFlowMeasure, text: string): { left: number, right: number, top: number, bottom: number } {
        return of.ParentStaffLine.AbstractExpressions.filter(expression => expression instanceof GraphicalUnknownExpression &&
            expression.Label.Label.text.trim() === text).map(expression =>
                box((expression as GraphicalUnknownExpression).Label.PositionAndShape)).sort((a, b) => a.left - b.left)[0];
    }

    it("a tie continued to a chord ends before the accidental in its way (Herbert, I'm Falling in Love, piano m52)", async () => {
        await render("test_tie_continuation_before_accidental.musicxml");
        const signOf: (note: any) => any = note => note.modifiers.find((modifier: any) => modifier.getCategory() === "accidentals");
        const chord: any = notes(measure(1), false).find(note => note.keys.length > 1 && signOf(note));
        const flat: any = signOf(chord);
        const flatLeft: number = chord.getModifierStartXY(3, flat.index).x + flat.x_shift - flat.getWidth();
        const ties: any[] = ((measure(1) as any).vfTies as any[]).filter(tie => !tie.first_note && tie.last_note === chord);
        expect(ties).to.have.length.of.at.least(2);
        const over: any[] = ties.filter(tie => chord.getKeyProps()[tie.last_indices[0]].line > chord.getKeyProps()[flat.index].line);
        expect(over, "the tie below the F, over the flat").to.not.have.length(0);
        for (const tie of over) {
            expect(chord.getTieLeftX() + tie.render_options.last_x_shift).to.be.at.most(flatLeft);
        }
        for (const tie of ties) {
            expect(chord.getTieLeftX() + tie.render_options.last_x_shift - measure(1).getVFStave().getTieStartX() -
                tie.render_options.first_x_shift).to.be.at.least(9.9);
        }
    });

    it("a slur going on from a tuplet stays under its bracket (Kern, Make Believe, piano m11)", async () => {
        await render("test_slur_system_edge_tuplet.musicxml");
        const slur: GraphicalSlur = measure(0).ParentStaffLine.GraphicalSlurs
            .reduce((a, b) => a.bezierStartPt.x > b.bezierStartPt.x ? a : b);
        const top: number = Math.min(...measure(0).staffEntries.flatMap(entry => entry.graphicalVoiceEntries)
            .map(gve => box(gve.PositionAndShape).top));
        expect(slur.bezierEndPt.y).to.be.above(top - 1);
        expect(slur.bezierEndPt.x).to.be.above(slur.bezierStartPt.x + 1);
    });

    it("a slur continued to a note under a rest ends beside the note (Kern, Make Believe, piano m55)", async () => {
        await render("test_slur_system_start_under_rest.musicxml");
        const slur: GraphicalSlur = measure(1).ParentStaffLine.GraphicalSlurs
            .reduce((a, b) => a.bezierStartPt.x < b.bezierStartPt.x ? a : b);
        const half: any = measure(1).staffEntries[0].graphicalVoiceEntries.map(gve => (gve as VexFlowVoiceEntry).vfStaveNote as any)
            .find(note => !note.isRest());
        expect(slur.bezierEndPt.y).to.be.closeTo(5 - half.getKeyProps()[0].line - 0.5, 1);
        const rest: any = notes(measure(1), true)[0];
        expect(slur.bezierEndPt.x).to.be.at.most((rest.getNoteHeadBeginX() - measure(1).getVFStave().getX()) / 10 +
            measure(1).PositionAndShape.RelativePosition.x + 0.3);
    });

    it("words between the staves keep clear of the barlines (Kern, Why Do I Love You, piano m183, m150)", async () => {
        let close: number = 0;
        for (let width: number = 260; width <= 700; width += 10) {
            await render("test_words_between_barlines.musicxml", width);
            const exit: { left: number, right: number } = words(measure(1), "Magnolia exit.");
            const from: number = measure(1).PositionAndShape.RelativePosition.x;
            const to: number = from + measure(1).PositionAndShape.Size.width;
            const spare: number = to - from - 0.2 - (exit.right - exit.left);
            const index: number = measure(1).ParentStaffLine.Measures.indexOf(measure(1));
            const atEdge: boolean = index === 0 || index === measure(1).ParentStaffLine.Measures.length - 1;
            osmd.clear();
            if (spare > 3 || atEdge) {
                continue; // no matter, or by the rules for the ends of a system
            }
            close++;
            expect(exit.left, `${width}`).to.be.at.least(from + 0.4);
            expect(exit.right, `${width}`).to.be.at.most(to - 0.59);
        }
        expect(close).to.be.above(0);

        await render("test_words_last_measure_after_repeat.musicxml", 900);
        const dolce: { left: number, right: number } = words(measure(1), "dolce, con espressione");
        const x: number = measure(1).PositionAndShape.RelativePosition.x;
        expect(dolce.left).to.be.at.least(x + measure(1).beginInstructionsWidth - 0.6);
        expect(dolce.right).to.be.at.most(x + measure(1).PositionAndShape.Size.width);
    });

    it("the \"poco\" of \"poco a poco\" stands under the wedge, not at the dynamic (Herbert, I'm Falling in Love m37)", async () => {
        await render("test_poco_a_poco_wedge.musicxml");
        const dynamic: any = measure(0).ParentStaffLine.AbstractExpressions
            .find(expression => expression instanceof GraphicalInstantaneousDynamicExpression);
        expect(words(measure(0), "poco").top).to.be.above(box(dynamic.PositionAndShape).top + 1);
    });

    it("a voice's rest under another's held, slurred note is on its own side (Kern, Why Do I Love You, piano m4)", async () => {
        await render("test_rest_under_held_slurred_note.musicxml");
        const held: number = Math.min(...measure(1).staffEntries.flatMap(entry => entry.graphicalVoiceEntries as VexFlowVoiceEntry[])
            .filter(gve => !gve.notes[0].sourceNote.isRest() && gve.notes[0].sourceNote.Length.RealValue >= 1)
            .map(gve => (gve.vfStaveNote as any).getKeyProps()[0].line));
        const rests: any[] = notes(measure(1), true);
        expect(rests).to.not.have.length(0);
        for (const rest of rests) {
            expect(rest.getKeyLine(0)).to.be.below(held);
        }
    });

    it("and clear of the cue note under it (Kern, Why Do I Love You, piano m4)", async () => {
        await render("test_rest_under_cue_note.musicxml");
        const lineAt: (time: number, cue: boolean) => number = (time, cue) =>
            (measure(0).staffEntries.flatMap(entry => entry.graphicalVoiceEntries as VexFlowVoiceEntry[]).find(gve =>
                gve.parentVoiceEntry.Timestamp.RealValue === time &&
                (cue ? gve.notes[0].sourceNote.IsCueNote : gve.notes[0].sourceNote.isRest())).vfStaveNote as any).getKeyLine(0);
        for (const time of [0, 0.5]) {
            expect(lineAt(time, false)).to.be.at.most(lineAt(time, true) - 1);
        }
    });

    it("a short word does not go over a barline between the staves (Kern, All the Things You Are, piano m54)", async () => {
        let close: number = 0;
        for (let width: number = 400; width <= 900; width += 10) {
            await render("test_words_past_plain_barline.musicxml", width);
            const rall: { left: number, right: number } = words(measure(1), "rall.");
            const sameLine: boolean = measure(1).ParentStaffLine === measure(2).ParentStaffLine;
            const barline: number = measure(2).PositionAndShape.RelativePosition.x;
            osmd.clear();
            if (!sameLine || rall.right > barline + 2.5) {
                continue; // it goes over the barline
            }
            if (rall.right > barline - 1) {
                close++;
            }
            expect(rall.right, `${width}`).to.be.at.most(barline - 0.49);
        }
        expect(close).to.be.above(0);
    });

    it("but at a note it stays there, past the barline (Sullivan, The Sun Whose Rays, piano m2)", async () => {
        const xml: Document = TestUtils.getScore("test_words_past_plain_barline.musicxml");
        Array.from(xml.getElementsByTagName("offset")).forEach(offset => offset.remove());
        Array.from(xml.getElementsByTagName("words")).forEach(element => element.textContent = "sostenuto");
        let past: number = 0;
        for (let width: number = 400; width <= 900; width += 5) {
            await render(xml, width);
            const text: { left: number, right: number } = words(measure(1), "sostenuto");
            const over: number = text.right - measure(2).PositionAndShape.RelativePosition.x;
            if (measure(1).ParentStaffLine === measure(2).ParentStaffLine && over > 2 && over < 2.5) {
                past++;
            }
            osmd.clear();
        }
        expect(past).to.be.above(0);
    });

    it("but not over a held chord with ties on both sides (Saint-Saëns, Cello Concerto No. 1, piano m330)", async () => {
        await render("test_rest_beside_chord_tied_both_sides.musicxml");
        const rests: any[] = notes(measure(0), true);
        expect(rests).to.have.length(2);
        for (const rest of rests) {
            expect(rest.getKeyLine(0), "over the chord, on the upper tie").to.be.below(5);
        }
    });

    it("a rest on a line between the heads of a chord is left of the chord (Monaco, You Made Me Love You, piano m28)", async () => {
        await render("test_rest_beside_chord_around_it.musicxml");
        let seen: number = 0;
        for (const entry of measure(1).staffEntries) {
            const at: any[] = entry.graphicalVoiceEntries.filter(gve => gve.notes[0].sourceNote.PrintObject)
                .map(gve => (gve as VexFlowVoiceEntry).vfStaveNote as any);
            for (const rest of at.filter(note => note.isRest())) {
                for (const chord of at.filter(note => !note.isRest())) {
                    const lines: number[] = chord.getKeyProps().map((props: any) => props.line);
                    if (lines.some(line => line < rest.getKeyLine(0)) && lines.some(line => line > rest.getKeyLine(0))) {
                        seen++;
                        expect(rest.getNoteHeadEndX()).to.be.below(chord.getNoteHeadBeginX());
                    }
                }
            }
        }
        expect(seen).to.be.above(0);
    });

    it("a diminuendo before a new time signature reaches the barline (Romberg, Softly, As in a Morning Sunrise m20)", async () => {
        await render("test_wedge_before_time_signature.musicxml");
        const left: number = measure(1).PositionAndShape.RelativePosition.x;
        const right: number = left + measure(1).PositionAndShape.Size.width;
        const xs: number[] = measure(1).ParentStaffLine.AbstractExpressions
            .filter(expression => expression instanceof GraphicalContinuousDynamicExpression)
            .flatMap(expression => (expression as GraphicalContinuousDynamicExpression).Lines)
            .flatMap(line => [line.Start.x, line.End.x]).filter(x => x > left && x < right);
        expect(Math.max(...xs)).to.be.above(right - 1.5);
        expect(Math.max(...xs) - Math.min(...xs), "it was as short as an accent").to.be.above(3);
    });
});
