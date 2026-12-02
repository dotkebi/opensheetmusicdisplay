import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Tchaikovsky, Violin Concerto Op.35 III m402 Oboes (also m202, 206, 401, 406, Clarinets 403, 408, Bassoons 412, 415,
 * 416): voice 1's grace notes are written around voice 2's whole-measure rest (grace, rest, backup, grace, main note),
 * all in one staff entry. The grace notes waited in one list for any voice's next main note, so the rest took the first
 * grace note: both grace heads were drawn at the same x, the first one's arc went to the rest, and the grace slur
 * started far left. Grace notes wait for the next main note of their own voice, as in osmd-dart
 * (VexFlowMeasure.graphicalMeasureCreatedCalculations, pending grace entries per voice).
 */
describe("Grace notes before another voice's whole-measure rest", () => {
    it("attaches the grace notes to their own voice's main note, side by side", async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "800px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_grace_before_other_voice_measure_rest.musicxml"));
        osmd.render();

        const entries: VexFlowVoiceEntry[] = osmd.GraphicSheet.MeasureList[0][0].staffEntries
            .flatMap(staffEntry => staffEntry.graphicalVoiceEntries as VexFlowVoiceEntry[]);
        const graces: VexFlowVoiceEntry[] = entries.filter(gve => gve.parentVoiceEntry.IsGrace);
        const mainNote: VexFlowVoiceEntry = entries.find(gve => !gve.parentVoiceEntry.IsGrace &&
            gve.parentVoiceEntry.ParentVoice.VoiceId === 1);
        const measureRest: VexFlowVoiceEntry = entries.find(gve => gve.parentVoiceEntry.ParentVoice.VoiceId === 2);
        expect(graces.length).to.equal(2);

        const graceGroups: (gve: VexFlowVoiceEntry) => any[] = (gve: VexFlowVoiceEntry): any[] =>
            ((gve.vfStaveNote as any).getModifiers() as any[]).filter(modifier => modifier.getCategory() === "gracenotegroups");
        expect(graceGroups(measureRest).length, "no grace note group on voice 2's rest").to.equal(0);
        expect(graceGroups(mainNote).length).to.equal(1);
        expect(graceGroups(mainNote)[0].getGraceNotes()).to.deep.equal(graces.map(gve => gve.vfStaveNote));

        const graceX: number[] = graces.map(gve => gve.vfStaveNote.getAbsoluteX());
        expect(graceX[1] - graceX[0], "the grace heads side by side").to.be.greaterThan(5);
        expect(graceX[1], "the grace notes before their main note").to.be.lessThan(mainNote.vfStaveNote.getAbsoluteX());
    });
});
