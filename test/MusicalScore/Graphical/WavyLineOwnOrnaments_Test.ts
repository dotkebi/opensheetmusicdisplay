import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVibratoBracket } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVibratoBracket";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/**
 * A <notations> can have several <ornaments>: all are read, not only the first (Haydn, Cello Concerto No. 1 III m36: the
 * trill's <wavy-line> is in an <ornaments> of its own, and wasn't drawn). Same as osmd-dart's
 * test/wavy_line_own_ornaments_test.dart.
 */
describe("Several <ornaments> of a note", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_wavy_line_own_ornaments.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    function trills(measureIndex: number): number {
        const entry: VexFlowVoiceEntry =
            osmd.GraphicSheet.MeasureList[measureIndex][0].staffEntries[0].graphicalVoiceEntries[0] as VexFlowVoiceEntry;
        return (entry.vfStaveNote as any).getModifiers()
            .filter((modifier: any) => modifier.getCategory() === "ornaments" && modifier.type === "tr").length;
    }

    it("draws the trill and the line of an <ornaments> of its own", () => {
        const starts: number[] = [];
        for (const page of osmd.GraphicSheet.MusicPages) {
            for (const system of page.MusicSystems) {
                for (const staffLine of system.StaffLines) {
                    for (const line of staffLine.WavyLines as VexFlowVibratoBracket[]) {
                        starts.push(line.startVfVoiceEntry.parentStaffEntry.parentMeasure.MeasureNumber);
                    }
                }
            }
        }
        expect(starts).to.deep.equal([1, 2]);
        expect([trills(0), trills(1)]).to.deep.equal([1, 1]);
    });

    it("keeps an ornament of a hidden <notations> hidden", () => {
        expect(trills(2)).to.equal(0);
    });
});
