import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";

/**
 * A tuplet opened and closed at a rest has its number with show-number="actual": a triplet whose two beamed notes are a tuplet
 * of their own without a number (Brahms, Cello Sonata No. 2 Op. 99 I, piano m42). Without the attribute it has none, as before.
 * Same as osmd-dart's single_rest_tuplet_number_test.dart.
 */
describe("Tuplet number at a single rest", () => {
    it("is drawn with show-number=\"actual\" only", async () => {
        const container: HTMLElement = TestUtils.getDivElement(document);
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_single_rest_tuplet_number.musicxml"));
        osmd.render();
        const measure: VexFlowMeasure = osmd.GraphicSheet.MeasureList[0][0] as VexFlowMeasure;
        const tuplets: any[] = Object.values((measure as any).vftuplets as { [voiceID: number]: any[] }).flat().filter(t => t);
        const single: any[] = tuplets.filter(t => t.notes.length === 1);
        expect(single.length).to.equal(1);
        expect(single[0].notes[0].isRest()).to.equal(true);
        expect(single[0].RenderTupletNumber).to.equal(true);
        expect(single[0].notes[0] === (measure.staffEntries[0].graphicalVoiceEntries[0] as any).vfStaveNote).to.equal(true);
        expect(tuplets.filter(t => t.notes.length === 2).map(t => t.RenderTupletNumber)).to.deep.equal([false, false]);
        osmd.clear();
        container.remove();
    });
});
