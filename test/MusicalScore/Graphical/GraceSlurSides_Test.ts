import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/**
 * A grace note with a slur above to a later note and one below to its main note (Kalliwoda, Nocturnes Op. 186 I, viola m13, m15).
 * The group's arc is the one below; it was also drawn above, on the side of the first slur that starts at the grace note.
 * Same as osmd-dart test/grace_slur_sides_test.dart.
 */
describe("Grace note with a slur above to a later note and one below to its main note", () => {
    it("draws the group's arc below only", async () => {
        const container: HTMLElement = TestUtils.getDivElement(document);
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_grace_slur_sides.musicxml"));
        osmd.render();
        const measure: any = osmd.GraphicSheet.MeasureList[0][0];
        const groups: any[] = measure.staffEntries.flatMap((entry: any) => entry.graphicalVoiceEntries)
            .flatMap((entry: VexFlowVoiceEntry) => (entry.vfStaveNote as any)?.getModifiers() ?? [])
            .filter((modifier: any) => modifier.getCategory() === "gracenotegroups");
        expect(groups.length).to.equal(1);
        expect(groups[0].slur_direction, "a tie for stem up curves below").to.equal(1);
        expect(groups[0].second_slur_options).to.equal(undefined);
        expect(measure.ParentStaffLine.GraphicalSlurs.length, "the slur above").to.equal(1);
        osmd.clear();
        container.remove();
    });
});
