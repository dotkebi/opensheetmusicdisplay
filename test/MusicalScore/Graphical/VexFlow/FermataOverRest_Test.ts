import { beforeAll, describe, expect, it } from "vitest";
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { TestUtils } from "../../../Util/TestUtils";

/**
 * Franck, Violin Sonata III, piano m13, m16, m21: the rests of two voices, one above the other, each with a fermata. The
 * fermata's place was counted from the rest's line, not from its glyph (a quarter rest reaches 1.5 spaces to both sides),
 * so its dot was drawn on the rest.
 */
describe("Fermata over (under) a rest", () => {
    interface Ink { top: number, bottom: number }
    interface Pair { above: boolean, fermata: Ink, rest: Ink, staffTop: number, staffBottom: number, space: number }
    const pairs: Pair[][] = [];

    beforeAll(async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "900px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_fermata_two_rests.musicxml"));
        osmd.render();
        for (const [measure] of osmd.GraphicSheet.MeasureList) {
            const found: Pair[] = [];
            for (const gve of measure.staffEntries.flatMap(entry => entry.graphicalVoiceEntries)) {
                const note: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                const fermata: any = note.getModifiers().find((m: any) => m.type === "a@a" || m.type === "a@u");
                if (!fermata) {
                    continue;
                }
                const stave: any = note.getStave();
                const box: any = (note.getAttribute("el").querySelector(".vf-notehead") as SVGGElement).getBBox();
                found.push({
                    above: fermata.type === "a@a", fermata: fermata.drawnInk, rest: { top: box.y, bottom: box.y + box.height },
                    staffTop: stave.getYForLine(0), staffBottom: stave.getYForLine(4), space: stave.getSpacingBetweenLines(),
                });
            }
            pairs.push(found);
        }
    });

    it("keeps clear of the glyph of a rest moved up or down", () => {
        for (const measure of pairs.slice(0, 2)) {
            expect(measure.map(pair => pair.above).sort(), "a fermata above and one below").to.deep.equal([false, true]);
            for (const { above, fermata, rest, space } of measure) {
                const gap: number = (above ? rest.top - fermata.bottom : fermata.top - rest.bottom) / space;
                expect(gap, above ? "above" : "below").to.be.greaterThan(0.4);
                expect(gap, above ? "above" : "below").to.be.lessThan(1.1);
            }
        }
    });

    it("stays at the staff over a rest in the middle of it", () => {
        const [{ fermata, staffTop, space }] = pairs[2];
        expect((staffTop - fermata.bottom) / space).to.be.closeTo(0.5, 0.05);
    });
});
