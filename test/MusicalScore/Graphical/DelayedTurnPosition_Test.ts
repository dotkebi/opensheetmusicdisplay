import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";

/**
 * A delayed turn (printed between two notes) goes halfway from its note to the next note of the same voice
 * (Bellini, Vanne o rosa fortunata m10 and m48, as in the 1831 and 1935 Ricordi prints). VexFlow measured from the
 * ornament's x, which is off the tick contexts' x by the stave's note start: in a system's first measure the clef, key
 * and time put the turn left of its note (Vanne m10). Inside a system and past another voice's note it was already
 * halfway, and stays so. As in osmd_dart (vexflow_dart Ornament.draw).
 */
describe("Delayed turn position", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_delayed_turn_between_notes.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    /** Where the turn's centre is between its note (0) and the next note of the voice (1). */
    function fraction(measureIndex: number): number {
        const measure: VexFlowMeasure = osmd.GraphicSheet.MeasureList[measureIndex][0] as VexFlowMeasure;
        const inks: any[] = measure.OrnamentInk;
        expect(inks.length).to.equal(1);
        const ornament: any = inks[0].ornament;
        const note: any = ornament.getNote();
        const tickables: any[] = note.getVoice().getTickables();
        const next: any = tickables[tickables.indexOf(note) + 1];
        const stave: any = note.getStave();
        const centre: number = (ornament.layoutInk.left + ornament.layoutInk.right) / 2 + stave.getX();
        const from: number = note.getAbsoluteX() + note.getGlyphWidth() / 2;
        const to: number = next.getAbsoluteX() + next.getGlyphWidth() / 2;
        return (centre - from) / (to - from);
    }

    it("goes halfway to the next note in a system's first measure", () => {
        expect(fraction(0)).to.be.within(0.45, 0.55);
    });

    it("goes halfway to the next note inside the system", () => {
        expect(fraction(1)).to.be.within(0.45, 0.55);
    });

    it("goes halfway to the next note of its own voice, past another voice's note", () => {
        expect(fraction(2)).to.be.within(0.45, 0.55);
    });
});

/**
 * A delayed turn under the upper of two voices is between its note and the next one, over the lower voice (Vieuxtemps,
 * Capriccio Op. 55 m7): below the staff it was read as the lower voice's. In a staff of one voice it stays below the
 * staff. As osmd-dart's delayed_turn_below_test.dart.
 */
describe("Delayed turn below its note", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_delayed_turn_below_two_voices.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    /** The turn's top and bottom (with its sharp) in staff spaces under the staff's top line. */
    function ink(measureIndex: number): { top: number, bottom: number } {
        const measure: VexFlowMeasure = osmd.GraphicSheet.MeasureList[measureIndex][0] as VexFlowMeasure;
        const note: any = (measure.staffEntries[0].graphicalVoiceEntries[0] as VexFlowVoiceEntry).vfStaveNote;
        const layoutInk: any = note.getModifiers().find((modifier: any) => modifier.getCategory() === "ornaments").layoutInk;
        return { top: layoutInk.top / 10, bottom: layoutInk.bottom / 10 };
    }

    it("is right under the heads of the upper voice when there is a lower one", () => {
        // the heads of G4 (half a space over the staff in the alto clef) end at the top line
        expect(ink(0).top).to.be.within(0, 1);
        expect(ink(0).bottom).to.be.lessThan(4.5);
    });

    it("is below the staff in a staff of one voice", () => {
        expect(ink(1).top).to.be.greaterThan(4);
    });
});
