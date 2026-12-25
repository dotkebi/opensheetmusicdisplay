import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/**
 * Several bowings on one note (the bow changes of a long note) are all read, in their order, and stand side by side: Haydn,
 * Cello Concerto in D, Hob. VIIb:2 I m142 (down, up, down, up over a trilled whole note) drew one down-bow with an up-bow over
 * it. A breath mark is drawn in parentheses with `<level parentheses="yes"/>` (its cadenza, m145).
 * Same as osmd-dart's test/bow_row_breath_parentheses_test.dart, with the same fixture.
 */
describe("Bowings side by side and breath marks in parentheses", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1400px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_bow_row_breath_parentheses.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    function note(measure: number, index: number = 0, staff: number = 0): any {
        return (osmd.GraphicSheet.MeasureList[measure - 1][staff].staffEntries[index].graphicalVoiceEntries[0] as VexFlowVoiceEntry).vfStaveNote;
    }

    function bowings(vfNote: any): any[] {
        return vfNote.getModifiers().filter((m: any) => m.type === "am" || m.type === "a|");
    }

    /** The bowings of a note are the `types`, from left to right on one line, the first one centred on the note. */
    function expectRow(vfNote: any, types: string[]): void {
        const signs: any[] = bowings(vfNote);
        expect(signs.map(sign => sign.type)).to.deep.equal(types);
        const centre: number = vfNote.getModifierStartXY(3, 0).x;
        expect((signs[0].drawnInk.left + signs[0].drawnInk.right) / 2).to.be.closeTo(centre, 7);
        for (let i: number = 1; i < signs.length; i++) {
            expect(signs[i].drawnInk.left - signs[i - 1].drawnInk.right).to.be.closeTo(4, 0.01);
            expect(signs[i].drawnInk.bottom).to.be.closeTo(signs[0].drawnInk.bottom, 0.01);
        }
    }

    it("draws several bowings of a note side by side", () => {
        expectRow(note(1), ["am", "a|", "am", "a|"]);
        expectRow(note(2), ["am", "a|"]);
        expectRow(note(3), ["am", "a|"]);
        // (the bowings written on both notes of a chord are its two bowings)
        expectRow(note(3, 1), ["am", "a|"]);
    });

    it("draws placed bowings beyond a trill and the others between it and the note, also redrawn", () => {
        for (let pass: number = 0; pass < 2; pass++) {
            const trill: (vfNote: any) => any = (vfNote: any) => vfNote.getModifiers().find((m: any) => m.type === "tr");
            // the ink of the trill, with the bowings where they are beyond it, over the head
            const beyond: any = trill(note(1)).layoutInk;
            const between: any = trill(note(2)).layoutInk;
            expect(beyond.bottom, "trill under its bowings").to.be.greaterThan(between.bottom + 5);
            expect(bowings(note(1))[0].getCategory()).to.equal("stackedarticulations");
            expect(bowings(note(2))[0].getCategory()).to.equal("articulations");
            osmd.render();
        }
    });

    it("draws a breath mark in parentheses, clear of its note and the next one", () => {
        const breath: (vfNote: any) => any = (vfNote: any) => vfNote.getModifiers().find((m: any) => m.isBreathMark?.());
        expect(breath(note(4, 0)).parentheses).to.equal(false);
        const own: any = note(4, 2);
        const enclosed: any = breath(own);
        expect(enclosed.parentheses).to.equal(true);
        const side: number = 6.1; // the parentheses beside the ink
        expect(enclosed.drawnInk.left - side).to.be.greaterThan(own.getNoteHeadEndX());
        expect(enclosed.drawnInk.right + side).to.be.lessThan(bowings(note(4, 3))[0].drawnInk.left);
        const last: any = breath(note(5));
        expect(last.drawnInk.left - side).to.be.greaterThan(note(5).getNoteHeadEndX());
        expect(last.drawnInk.right + side).to.be.lessThan(note(5).getStave().getNoteEndX());
    });

    it("draws it before a next note at a time of its staff alone", () => {
        // (its note's next time, 1 1/2 beats, comes after the times of the first staff in the formatter's list)
        const own: any = note(6, 0, 1);
        const enclosed: any = own.getModifiers().find((m: any) => m.isBreathMark?.());
        expect(enclosed.drawnInk.left - 6.1).to.be.greaterThan(own.getNoteHeadEndX());
        expect(enclosed.drawnInk.right).to.be.lessThan(note(6, 1, 1).getNoteHeadBeginX());
    });

    it("draws it past hidden rests, at the barline", () => {
        const own: any = note(7, 1);
        const ink: any = own.getModifiers().find((m: any) => m.isBreathMark?.()).drawnInk;
        const endX: number = own.getStave().getNoteEndX();
        // (the hidden rest at the fourth beat is about halfway)
        expect((ink.left + ink.right) / 2).to.be.greaterThan((own.getNoteHeadEndX() + endX) / 2 + 5);
        expect(ink.right).to.be.lessThan(endX);
    });
});
