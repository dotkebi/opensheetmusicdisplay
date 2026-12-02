import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";

// A <print><part-abbreviation-display> changes the abbreviation shown at the start of the systems from its measure on,
//   until the next one (Tchaikovsky, Violin Concerto Op.35 I m114 "Fg" without the period, "Fg." again later; III m532
//   "Vla"; 81sabo A review 12-02). Both engines drew the part list's abbreviation everywhere. Same fixture and
//   expectations as osmd-dart (test/part_abbreviation_display_test.dart).
describe("<part-abbreviation-display>", () => {
    let div: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeEach((): void => {
        div = TestUtils.getDivElement(document);
        div.style.width = "1000px";
        osmd = TestUtils.createOpenSheetMusicDisplay(div);
        osmd.setOptions({newSystemFromXML: true});
    });

    afterEach((): void => {
        osmd.clear();
        div.remove();
    });

    it("shows the abbreviation in force at the first measure of each system", async (): Promise<void> => {
        await osmd.load(TestUtils.getScore("test_part_abbreviation_display.musicxml"));
        osmd.render();
        const systems: MusicSystem[] = osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems);
        expect(systems.map(system => system.Labels.map(label => label.Label.text.trim()))).to.deep.equal([
            ["2 Fagotti", "Violoncello"],
            ["Fg", "Vc."],
            ["Fg", "Vc."],
            ["Fg.", "Vc."],
        ]);
        expect(osmd.Sheet.SourceMeasures[1].PartAbbreviationDisplays.get(osmd.Sheet.Instruments[0].Id)).to.equal("Fg");
    });
});
