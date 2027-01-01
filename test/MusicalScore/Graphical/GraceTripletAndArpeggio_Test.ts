import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/**
 * A triplet of grace notes has its number and bracket (Hummel, Viola Sonata Op. 5 No. 3 II, piano m25), and a grace chord its
 * arpeggio line (Elgar, Cello Concerto Op. 85 I, piano m59): osmd-dart drew neither. Same as osmd-dart's
 * grace_triplet_and_arpeggio_test.dart.
 */
describe("Tuplet and arpeggio of grace notes", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_grace_triplet_and_arpeggio.musicxml"));
        osmd.render();
    });
    afterAll(() => {
        osmd.clear();
        container.remove();
    });

    it("draws the number and the curved bracket of a grace triplet", () => {
        const measure: VexFlowMeasure = osmd.GraphicSheet.MeasureList[0][0] as VexFlowMeasure;
        const tuplets: any[] = Object.values((measure as any).vftuplets as { [voiceID: number]: any[] }).flat().filter(t => t);
        expect(tuplets.length).to.equal(1);
        expect(tuplets[0].notes.map((note: any) => note.getCategory())).to.deep.equal(["gracenotes", "gracenotes", "gracenotes"]);
        expect(tuplets[0].RenderTupletNumber).to.equal(true);
        expect(tuplets[0].bracketed && tuplets[0].curved).to.equal(true);
    });

    it("draws the arpeggio line of a grace chord", () => {
        const measure: VexFlowMeasure = osmd.GraphicSheet.MeasureList[1][0] as VexFlowMeasure;
        const grace: VexFlowVoiceEntry = measure.staffEntries[1].graphicalVoiceEntries
            .find(gve => gve.parentVoiceEntry.IsGrace) as VexFlowVoiceEntry;
        expect((grace.vfStaveNote as any).getModifiers().filter((m: any) => m.getCategory() === "strokes").length).to.equal(1);
    });
});
