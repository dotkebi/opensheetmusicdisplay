import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";

/**
 * <other-notation type="single">(</other-notation> on a note of a chord: a thin curve like an opening parenthesis before the
 * chord, from its lowest to its highest note (Chopin, Cello Sonata Op. 65 II, cello m107-108). Not for the parenthesis of one note
 * head (smufl="noteheadParenthesisLeft", m2), nor for a single note (m3).
 * Same as osmd-dart test/chord_parenthesis_test.dart.
 */
describe("The curve before a chord", () => {
    it("spans the chord, left of it", async () => {
        const container: HTMLElement = TestUtils.getDivElement(document);
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_chord_parenthesis.musicxml"));
        osmd.render();
        const notes: any[] = osmd.GraphicSheet.MeasureList.flatMap(staves => staves[0].staffEntries)
            .map((entry: any) => entry.graphicalVoiceEntries[0].vfStaveNote);
        const strokes: any[] = notes.map(note => note.getModifiers().filter((modifier: any) => modifier.getCategory() === "strokes"));
        expect(strokes.map(list => list.length)).to.deep.equal([1, 0, 0, 0, 0, 0, 0, 0, 0]);
        const box: DOMRect = strokes[0][0].getAttribute("el").getBBox();
        const ys: number[] = notes[0].getYs();
        expect(box.y).to.be.closeTo(Math.min(...ys) - 5, 0.5);
        expect(box.y + box.height).to.be.closeTo(Math.max(...ys) + 5, 0.5);
        expect(box.width, "a curve, not a straight line").to.be.closeTo(5, 1);
        expect(box.x + box.width).to.be.lessThan(notes[0].getNoteHeadBeginX());
        osmd.clear();
        container.remove();
    });
});
