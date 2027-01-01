import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalUnknownExpression } from "../../../src/MusicalScore/Graphical/GraphicalUnknownExpression";
import { RepetitionInstructionEnum } from "../../../src/MusicalScore/VoiceData/Instructions/RepetitionInstruction";
import Vex from "vexflow";
import VF = Vex.Flow;

/**
 * Signs and words of the MusicXML that were left out of the drawing or drawn over each other. Same files and cases as osmd-dart
 * test/written_marks_kept_test.dart.
 */
describe("Written signs and words", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    async function render(file: string, width: number = 1200): Promise<void> {
        container = TestUtils.getDivElement(document);
        container.style.width = `${width}px`;
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg", drawTitle: false });
        await osmd.load(TestUtils.getScore(file));
        osmd.render();
    }
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    const measure: (index: number) => any = index => osmd.GraphicSheet.MeasureList[index][0];
    const notes: (index: number) => any[] = index => measure(index).staffEntries.flatMap((entry: any) =>
        entry.graphicalVoiceEntries.map((gve: any) => gve.vfStaveNote));
    const marks: (note: any) => any[] = note => note.getModifiers().filter((m: any) => m.getCategory() === "articulations");

    describe("inside a multiple rest measure", () => {
        /** The words with their left end, in staff spaces from the start of the measure. */
        const words: (index: number) => [string, number][] = index => measure(index).ParentStaffLine.AbstractExpressions
            .filter((expression: any) => expression instanceof GraphicalUnknownExpression)
            .map((expression: any) => [expression.Label.Label.text, expression.Label.PositionAndShape.RelativePosition.x +
                expression.Label.PositionAndShape.BorderLeft - measure(index).PositionAndShape.RelativePosition.x]);
        beforeEach(async () => render("test_multirest_words_signs.musicxml", 2400));

        it("are drawn at their time in it", () => {
            const width: number = measure(1).PositionAndShape.Size.width;
            const at: Map<string, number> = new Map(words(1));
            expect(at.get("Vi="), "at its start").to.be.within(0, 1.5);
            expect(at.get("allarg."), "under the third of four measures").to.be.within(width * 0.4, width);
            expect(at.get("=de"), "at its end").to.be.within(at.get("Vi=") + 2, width);
            const last: number = measure(6).PositionAndShape.Size.width;
            expect(new Map(words(6)).get("FIN"), "at the last barline").to.be.within(last * 0.5, last);
        });

        it("have the coda sign of its last measure after the words", () => {
            const signs: any[] = measure(1).vfRepetitionWords;
            expect(signs.map(sign => sign.symbol_type)).to.deep.equal([VF.Repetition.type.SEGNO_LEFT]);
            expect(signs[0].anchorX).to.be.greaterThan(new Map(words(1)).get("=de"));
            expect(signs[0].anchorX).to.be.lessThan(measure(1).PositionAndShape.Size.width);
        });

        it("leave the fermata on its last barline", () => {
            expect(measure(6).drawnBarlineFermatas.length).to.equal(1);
            expect(measure(1).drawnBarlineFermatas.length).to.equal(0);
        });

        it("make it as wide as they need", () => {
            expect(measure(1).minimumStaffEntriesWidth).to.be.greaterThan(measure(10).minimumStaffEntriesWidth);
        });
    });

    describe("at a note", () => {
        beforeEach(async () => render("test_note_marks_kept.musicxml", 1600));

        it("reads detached-legato as the dot and the line", () => {
            const [detached, both] = notes(0);
            expect(marks(detached).map(mark => mark.type).sort()).to.deep.equal(marks(both).map(mark => mark.type).sort());
            expect(marks(detached).length).to.equal(2);
        });

        it("draws a fermata above and one below the same note", () => {
            expect(marks(notes(0)[2]).map(mark => mark.getPosition()).sort())
                .to.deep.equal([VF.Modifier.Position.ABOVE, VF.Modifier.Position.BELOW]);
        });

        it("draws a trill on each side of a chord", () => {
            const trills: any[] = notes(2)[0].getModifiers().filter((m: any) => m.getCategory() === "ornaments");
            expect(trills.map(trill => trill.getPosition()).sort())
                .to.deep.equal([VF.Modifier.Position.ABOVE, VF.Modifier.Position.BELOW]);
        });

        it("draws a fermata written between two notes between them", () => {
            const fermatas: any[] = measure(3).directionFermatas;
            expect(fermatas.length).to.equal(1);
            const [, before, after] = measure(3).staffEntries.map((entry: any) => entry.PositionAndShape.RelativePosition.x);
            expect(fermatas[0].x / 10).to.be.within(before + 1, after + 0.5);
            expect(fermatas[0].y).to.be.lessThan(0);
        });

        it("keeps a breath mark off the beam over its rest", () => {
            const comma: any = marks(notes(4)[1])[0];
            const beam: any = notes(4)[0].beam;
            const beamTop: number = Math.min(...beam.notes.map((note: any) => note.getStemExtents().topY));
            expect(comma.drawnInk.bottom).to.be.lessThan(beamTop);
        });

        it("draws a string number above the down bow of its note", () => {
            const [note] = notes(5);
            const bow: any = marks(note)[0];
            const number: any = note.getModifiers().find((m: any) => m.getCategory() === "stringnumber");
            const text: SVGGraphicsElement = Array.from(container.querySelectorAll("text")).find(t => t.textContent === "III") as any;
            expect(number, "string number").to.not.equal(undefined);
            const ink: DOMRect = text.getBBox();
            expect(ink.y + ink.height * 0.8).to.be.lessThan(bow.drawnInk.top);
        });
    });

    it("draws the accents of two voices at the same time each at its own head", async () => {
        await render("test_accents_two_voices_same_time.musicxml");
        const atSecondHalf: any[] = measure(0).staffEntries.find((entry: any) => entry.relInMeasureTimestamp.RealValue === 0.5)
            .graphicalVoiceEntries.map((gve: any) => gve.vfStaveNote);
        const lower: any = atSecondHalf.find(note => note.getStemDirection() === -1);
        const upper: any = atSecondHalf.find(note => note.getStemDirection() === 1);
        const space: number = lower.getStave().getSpacingBetweenLines();
        const own: any = marks(lower)[0].drawnInk;
        expect(lower.getYs()[0] - own.bottom, "over G2").to.be.within(0, 2 * space);
        expect(own.top, "under G3").to.be.greaterThan(upper.getYs()[0]);
        expect(marks(upper)[0].drawnInk.bottom, "over the stem of G3").to.be.lessThan(upper.getStemExtents().topY);
    });

    it("draws a beat-repeat as a sign for each beat it repeats", async () => {
        await render("test_beat_repeats.musicxml");
        const repeats: any[] = osmd.Sheet.SourceMeasures.map(source =>
            source.BeatRepeats.map(repeat => [repeat.staffIndex, repeat.start.RealValue, repeat.end.RealValue, repeat.slashes]));
        expect(repeats).to.deep.equal([[[0, 0.25, 0.75, 2]], [[0, 0.5, 1, 1]], []]);
        expect(container.querySelectorAll(".vf-beat-repeat").length, "two beats in each of the two measures").to.equal(4);
    });

    it("draws dashes without a word at their start", async () => {
        await render("test_dashes_away_from_words.musicxml", 2400);
        const line: any = measure(3).ParentStaffLine;
        const x: (index: number) => number = index => measure(index).PositionAndShape.RelativePosition.x;
        const [first, second] = line.ExpressionDashes.map((dashes: any) => [dashes.Start.x, dashes.End.x]);
        expect(first[0], "from the first note of m4").to.be.within(x(3), x(3) + measure(3).staffEntries[0].PositionAndShape.RelativePosition.x + 1);
        expect(first[1], "to the end of m5").to.be.within(x(4), x(5) + 0.5);
        const sign: any = measure(6).staffEntries[1].FingeringEntries[0].PositionAndShape;
        expect(second[0], "after the string sign of m7").to.be.greaterThan(sign.RelativePosition.x);
        const middle: number = sign.RelativePosition.y + (sign.BorderTop + sign.BorderBottom) / 2;
        expect(line.ExpressionDashes[1].Start.y, "on its line").to.be.closeTo(middle, 0.5);
    });

    it("draws the segno at the end of a measure as a sign, the D.S. there above it", async () => {
        await render("test_segno_beside_named_dal_segno.musicxml", 1600);
        const types: number[][] = [0, 1, 2, 3, 4, 5].map(index => measure(index).vfRepetitionWords.map((word: any) => word.symbol_type));
        const { SEGNO_LEFT, DS } = VF.Repetition.type;
        expect(types).to.deep.equal([[SEGNO_LEFT], [SEGNO_LEFT, DS], [], [SEGNO_LEFT], [SEGNO_LEFT], [DS]]);
        const ink: (selector: (text: string) => boolean) => any = selector =>
            Array.from(container.querySelectorAll("text")).filter(t => selector(t.textContent)).map((t: any) => t.getBBox());
        const [dalSegno] = ink(text => text.startsWith("D.S."));
        const sign: any = measure(1).vfRepetitionWords[0];
        // (the segno glyph is 2.1 staff spaces high, its middle 2.5 under the text line)
        expect(dalSegno.y + dalSegno.height * 0.8, "D.S. over the sign").to.be.lessThan(
            measure(1).getVFStave().getYForTopText(5) + sign.y_shift + 25 - 10);
    });

    it("draws Fine once, below the staff", async () => {
        await render("test_fine_below_two_da_capo.musicxml", 1600);
        const words: any[] = [0, 1, 2, 3, 4].map(index => measure(index).vfRepetitionWords.map((word: any) => word.symbol_type));
        const { FINE, DC_AL_FINE, DC } = VF.Repetition.type;
        expect(words.flat().filter(type => type === FINE)).to.deep.equal([FINE]);
        expect(words.flat().filter(type => type === DC || type === DC_AL_FINE).length).to.equal(2);
        const fine: any = osmd.Sheet.SourceMeasures.flatMap(m => m.LastRepetitionInstructions)
            .find(instruction => instruction.type === RepetitionInstructionEnum.Fine);
        expect(fine.SymbolPlacements[0].below).to.equal(true);
        const text: any = Array.from(container.querySelectorAll("text")).find(t => t.textContent === "Fine");
        expect(text.getBBox().y).to.be.greaterThan(measure(1).getVFStave().getYForLine(4));
    });
});
