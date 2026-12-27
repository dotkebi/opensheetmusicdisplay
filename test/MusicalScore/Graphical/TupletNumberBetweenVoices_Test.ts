import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { TestUtils } from "../../Util/TestUtils";

/**
 * The numbers of two voices' tuplets at the same time: the one on the noteheads' side towards the other voice is between the
 * voices' noteheads (Vieuxtemps, Élégie Op.30, piano m82, m83). Same as osmd-dart test/tuplet_number_between_voices_test.dart.
 */
describe("Tuplet number between two voices", () => {
    let osmd: OpenSheetMusicDisplay;

    beforeAll(async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1000px";
        osmd = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_tuplet_number_between_voices.musicxml"));
        osmd.render();
    });

    const lower: (measure: number) => any = measure => osmd.GraphicSheet.MeasureList[measure][1] as VexFlowMeasure;

    it("puts the lower voice's number under the upper voice's noteheads", () => {
        const inks: any[] = lower(0).TupletNumberInk;
        const upper: any = inks.find(ink => ink.tuplet.notes[0].getStemDirection() === 1);
        const under: any = inks.find(ink => ink !== upper);
        const ys: (ink: any) => number[] = ink => ink.tuplet.notes.map((note: any) =>
            (note.getYs()[0] - note.getStave().getYForLine(0)) / 10);
        expect(under.top).to.be.greaterThan(Math.min(...ys(upper)));
        expect(under.bottom).to.be.lessThan(Math.max(...ys(under)));
        expect(upper.bottom).to.be.lessThan(under.top);
    });

    it("puts the number of a tuplet crossing the staves by its upper notes, beside the stem from the lower staff", () => {
        const measure: any = lower(1);
        const voiceID: string = Object.keys(measure.vftuplets).find(id => measure.vftuplets[id][0]?.notes[0].getStemDirection() === 1);
        const tuplet: any = measure.vftuplets[voiceID][0];
        const { clear }: any = measure.tupletNumberMove(tuplet, measure.tuplets[voiceID][0][0], voiceID);
        const [, , b3, f4]: any[] = tuplet.notes;
        expect(clear.y).to.be.greaterThan(f4.getYs()[0]);
        expect(clear.y + clear.height).to.be.lessThan(b3.getYs()[0]);
        expect(clear.y - f4.getYs()[0]).to.be.lessThan(20);
        expect(clear.x).to.be.greaterThan(b3.getStemX());
    });
});
