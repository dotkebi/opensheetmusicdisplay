import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalUnknownExpression } from "../../../src/MusicalScore/Graphical/GraphicalUnknownExpression";
import { RhythmInstruction, RhythmSymbolEnum } from "../../../src/MusicalScore/VoiceData/Instructions/RhythmInstruction";

/**
 * Signs, words and rests that lay on each other or too near to each other, and an ossia from the middle of a measure. Same files
 * and cases as osmd-dart test/mark_places_test.dart.
 */
describe("Places of marks", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    async function render(file: string, width: number = 1200, newSystemFromXML: boolean = false): Promise<void> {
        container = TestUtils.getDivElement(document);
        container.style.width = `${width}px`;
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg", drawTitle: false, newSystemFromXML });
        await osmd.load(TestUtils.getScore(file));
        osmd.render();
    }
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    const measure: (index: number, staff?: number) => any = (index, staff = 0) => osmd.GraphicSheet.MeasureList[index][staff];
    const voices: (index: number, staff?: number) => any[] = (index, staff = 0) => measure(index, staff).staffEntries
        .flatMap((entry: any) => entry.graphicalVoiceEntries);
    const notes: (index: number, staff?: number) => any[] = (index, staff = 0) => voices(index, staff).map(gve => gve.vfStaveNote);
    const marks: (note: any) => any[] = note => note.getModifiers().filter((m: any) => m.getCategory() === "articulations");

    describe("on one staff", () => {
        beforeEach(async () => render("test_mark_places.musicxml"));

        it("leaves words over the text of a dashed line in their own row", () => {
            const words: any[] = measure(0).ParentStaffLine.AbstractExpressions.filter((e: any) => e instanceof GraphicalUnknownExpression);
            const box: (text: string) => any = text => words.find(e => e.Label.Label.text === text).Label.PositionAndShape;
            const [before, own]: any[] = [box("(poco f)"), box("II")];
            expect(before.RelativePosition.x + before.BorderRight, "over each other").to.be.greaterThan(own.RelativePosition.x + own.BorderLeft);
            const over: number = Math.min(before.RelativePosition.y + before.BorderBottom, own.RelativePosition.y + own.BorderBottom) -
                Math.max(before.RelativePosition.y + before.BorderTop, own.RelativePosition.y + own.BorderTop);
            expect(over).to.be.lessThan(0.01);
        });

        it("reads the parentheses of an ornament's lower accidental", () => {
            const ornaments: any[] = notes(2).map(note => note.getModifiers().find((m: any) => m.getCategory() === "ornaments"));
            expect(ornaments.map(ornament => !!ornament.lowerParentheses)).to.deep.equal([true, false]);
        });

        it("keeps an accent inside the staff off its notehead", () => {
            const lower: any[] = voices(4).filter(gve => gve.parentVoiceEntry.ParentVoice.VoiceId === 2).map(gve => gve.vfStaveNote);
            for (const note of lower.slice(0, 2)) {
                const [accent]: any[] = marks(note);
                expect(note.getYs()[0] - accent.drawnInk.bottom, "from the head's middle").to.be.greaterThan(6.5);
            }
        });

        it("leaves room between two fermatas one after the other", () => {
            const [note, rest]: any[] = notes(5);
            const middle: (n: any) => number = n => n.getAbsoluteX() + n.getGlyphWidth() / 2;
            expect(middle(rest) - middle(note)).to.be.greaterThan(32);
            expect(note.osmdRoomAfter, "the room asked for in a full measure").to.be.greaterThan(marks(note)[0].getWidth() / 2);
        });
    });

    describe("on a piano's staves", () => {
        beforeEach(async () => render("test_mark_places_piano.musicxml", 900));

        it("puts the rests of voice 3 under voice 1 on the left hand's staff", () => {
            const rests: any[] = voices(2, 1).filter(gve => gve.parentVoiceEntry.ParentVoice.VoiceId === 3).map(gve => gve.vfStaveNote);
            const under: any[] = notes(2, 1).filter(note => !note.isRest());
            expect(rests.length).to.equal(3);
            expect(rests[0].getKeyLine(0)).to.be.lessThan(under[0].getKeyLine(0));
            expect(rests[1].getKeyLine(0)).to.be.lessThan(under[2].getKeyLine(0));
        });
    });

    describe("of an ossia", () => {
        beforeEach(async () => render("test_ossia_from_middle_of_measure.musicxml", 1000));

        it("begins its staff lines at its first note", () => {
            const first: any = measure(2);
            expect(first.ParentStaffLine.Measures[0], "its system begins there").to.equal(first);
            expect(first.ParentStaffLine.lateStart?.RealValue).to.equal(0.75);
            const stave: any = first.getVFStave();
            const note: any = notes(2).find(n => !n.isRest());
            const begin: number = stave.getX() + stave.osmdLateStart;
            expect(begin).to.be.greaterThan(stave.getX() + stave.getWidth() / 3);
            expect(begin).to.be.lessThan(note.getAbsoluteX() - 20);
        });

        it("leaves it out of the brace and the line left of the system", () => {
            const system: any = measure(2).ParentStaffLine.ParentMusicSystem;
            expect(system.InstrumentBrackets[0].FirstStaffLine).to.equal(system.StaffLines[1]);
            expect(system.SystemLines.find((line: any) => line.topMeasure === measure(2, 1)), "the left line").to.not.equal(undefined);
        });

        it("isn't shown in a measure with only a hidden cue note", () => {
            expect(osmd.Sheet.SourceMeasures[5].isHiddenStaffEmpty(0)).to.equal(true);
            expect(measure(6).ParentStaffLine.Measures[0], "its system begins there").to.equal(measure(6));
            expect(measure(6).ParentStaffLine.lateStart).to.equal(undefined);
            expect(measure(6).getVFStave().osmdLateStart).to.equal(0);
        });
    });

    it("moves a rest with a fermata from the fermata before it in a full measure", async () => {
        // (osmd-dart's measures have room for it)
        await render("test_fermatas_in_full_measure.musicxml", 1500);
        const [note, rest]: any[] = notes(0);
        expect(rest.isRest()).to.equal(true);
        const contexts: number = rest.getTickContext().getX() - note.getTickContext().getX();
        expect(contexts, "no room in the measure").to.be.lessThan(28);
        expect(contexts + rest.x_shift).to.be.greaterThan(32);
    });

    it("puts a word of the next system on the dashed line that goes on there", async () => {
        await render("test_dashes_over_word_in_next_system.musicxml", 600, true);
        const line: any = measure(1).ParentStaffLine;
        expect(line, "two systems").to.not.equal(measure(0).ParentStaffLine);
        const box: any = line.AbstractExpressions.find((e: any) => e.Label?.Label.text === "vib.").Label.PositionAndShape;
        const own: any = measure(0).ParentStaffLine.AbstractExpressions.find((e: any) => e.Label?.Label.text === "string.")
            .Label.PositionAndShape;
        expect(box.RelativePosition.x + box.BorderLeft, "over the line's text").to.be.lessThan(own.RelativePosition.x + own.BorderRight);
        // (the line is over the high note at its end)
        expect(box.RelativePosition.y).to.be.lessThan(-3);
    });

    it("keeps C beside a 4/4 that isn't printed", async () => {
        await render("test_common_time_beside_hidden_time.musicxml");
        const signature: any = osmd.Sheet.SourceMeasures[0].FirstInstructionsStaffEntries[0].Instructions
            .find(instruction => instruction instanceof RhythmInstruction);
        expect(signature.SymbolEnum).to.equal(RhythmSymbolEnum.COMMON);
    });
});
