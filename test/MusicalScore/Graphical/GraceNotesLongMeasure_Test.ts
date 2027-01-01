import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/**
 * Grace notes in a measure of more than 32 voice entries come before their own main note (Paganini, Caprice 17 m5;
 * Mozart, Violin Concerto K.216 I, cadenza): osmd-dart sorted some of them after it. Same as osmd-dart's
 * grace_notes_long_measure_test.dart.
 */
describe("Grace notes of a long measure", () => {
    it("stay before their main note", async () => {
        const container: HTMLElement = TestUtils.getDivElement(document);
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_grace_notes_long_measure.musicxml"));
        osmd.render();
        const measure: VexFlowMeasure = osmd.GraphicSheet.MeasureList[0][0] as VexFlowMeasure;
        expect(measure.staffEntries.length).to.equal(40);
        for (let i: number = 0; i < 40; i += 5) {
            const entries: VexFlowVoiceEntry[] = measure.staffEntries[i].graphicalVoiceEntries as VexFlowVoiceEntry[];
            const main: VexFlowVoiceEntry = entries.find(gve => !gve.parentVoiceEntry.IsGrace);
            const groups: any[] = (main.vfStaveNote as any).getModifiers().filter((m: any) => m.getCategory() === "gracenotegroups");
            expect(groups.length, `note ${i}`).to.equal(1);
            expect(groups[0].getGraceNotes().length, `note ${i}`).to.equal(2);
            for (const grace of entries.filter(gve => gve.parentVoiceEntry.IsGrace)) {
                expect(groups[0].getGraceNotes().includes(grace.vfStaveNote), `note ${i}`).to.equal(true);
            }
        }
        osmd.clear();
        container.remove();
    });
});
