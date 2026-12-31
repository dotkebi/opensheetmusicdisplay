import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";

/**
 * The augmentation dot printed alone after the barline ("♩ | ·"): the note without a head that holds the time is tied to the
 * note before the barline, but only the dot is drawn (Brahms, Cello Sonata No. 1 I m161-163).
 * Same as osmd-dart test/dot_after_barline_test.dart.
 */
describe("Dot after the barline", () => {
    it("draws the dot, not the tie", async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1200px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_dot_after_barline.musicxml"));
        osmd.render();
        const measures: VexFlowMeasure[] = osmd.GraphicSheet.MeasureList.map(list => list[0] as VexFlowMeasure);
        expect(measures.map(m => (m as any).vfTies.length)).to.deep.equal([0, 0, 0]);
        expect(measures.map(m => Array.from(m.parentSourceMeasure.carryDots.values()))).to.deep.equal([[], [[2.5]], [[2.5]]]);
        // (the notes are still tied for the playback)
        expect(measures.map(m => m.staffEntries.reduce((sum, entry) => sum + entry.GraphicalTies.length, 0))).to.deep.equal([0, 0, 0]);
        div.remove();
    });
});
