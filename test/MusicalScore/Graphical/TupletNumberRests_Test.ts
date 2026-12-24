import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";

/**
 * The number of a triplet with rests. m3 (as Brahms, Sonata Op. 120 No. 2 I, piano m117): a rest in the upper staff and
 * two notes in the lower one; the number is at the notes, not where the layout had them (at the top of the page).
 * m4 (as Joachim, Hebräische Melodien Op. 9 I, piano m60): two rests and a hidden one; the number wasn't drawn.
 * Same as osmd-dart's tuplet_number_rests_test.dart.
 */
describe("Tuplet number with rests", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "900px";
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        osmd.setOptions({ newSystemFromXML: true });
        await osmd.load(TestUtils.getScore("test_tuplet_number_rests.musicxml"));
        osmd.render();
    });
    afterAll(() => {
        osmd.clear();
        container.remove();
    });

    function measure(measureIndex: number, staffIndex: number): VexFlowMeasure {
        return osmd.GraphicSheet.MeasureList[measureIndex][staffIndex] as VexFlowMeasure;
    }
    function vfTuplets(gMeasure: VexFlowMeasure): any[] {
        return Object.values((gMeasure as any).vftuplets as { [voiceID: number]: any[] }).flat().filter(tuplet => tuplet);
    }

    it("is at the notes when only a rest is in the other staff", () => {
        expect(vfTuplets(measure(2, 0)).length).to.equal(0);
        const tuplets: any[] = vfTuplets(measure(2, 1));
        expect(tuplets.length).to.equal(1);
        const upper: any = measure(2, 0).getVFStave();
        const lower: any = measure(2, 1).getVFStave();
        expect(tuplets[0].y_pos).to.be.greaterThan(upper.getYForLine(4));
        expect(tuplets[0].y_pos).to.be.lessThan(lower.getYForLine(0));
    });

    it("is drawn when a rest of the triplet is hidden", () => {
        const tuplets: any[] = vfTuplets(measure(3, 0));
        expect(tuplets.length).to.equal(1);
        const upper: any = measure(3, 0).getVFStave();
        expect(tuplets[0].y_pos).to.be.lessThan(upper.getYForLine(0));
        expect(tuplets[0].y_pos).to.be.greaterThan(upper.getYForLine(0) - 60);
    });
});
