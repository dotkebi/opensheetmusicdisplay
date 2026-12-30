import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVibratoBracket } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVibratoBracket";

/* Wavy lines without a trill mark (Bach, Violin Sonata No. 2 BWV 1003, Grave m22, and Cello Suite No. 5 BWV 1011, Gigue
 * m55-56, Bach-Gesellschaft): two voices with a line each, the lower one's between the voices, and a line that goes over its
 * last note, also behind a barline. Same fixture as osmd-dart (test/wavy_lines_two_voices_test.dart). */
describe("Wavy lines without a trill mark", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    let lines: VexFlowVibratoBracket[];

    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1200px";
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_wavy_lines_two_voices.musicxml"));
        osmd.render();
        lines = [].concat(...osmd.GraphicSheet.MusicPages.map(page => [].concat(...page.MusicSystems.map(system =>
            [].concat(...system.StaffLines.map(staffLine => staffLine.WavyLines)))))) as VexFlowVibratoBracket[];
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    it("are drawn for both voices, each at its own notes", () => {
        const first: VexFlowVibratoBracket[] = lines.filter(line => line.startVfVoiceEntry.parentStaffEntry.parentMeasure.MeasureNumber === 1);
        expect(first).to.have.length(2);
        expect(first.map(line => line.startVfVoiceEntry.parentVoiceEntry.ParentVoice.VoiceId).sort()).to.deep.equal([1, 2]);
        for (const line of first) {
            expect(line.endVfVoiceEntry.parentVoiceEntry.ParentVoice.VoiceId).to.equal(line.startVfVoiceEntry.parentVoiceEntry.ParentVoice.VoiceId);
        }
        const lower: VexFlowVibratoBracket = first.find(line => line.startVfVoiceEntry.parentVoiceEntry.ParentVoice.VoiceId === 2);
        const upper: VexFlowVibratoBracket = first.find(line => line !== lower);
        expect(lower.belowLine).to.not.equal(undefined);
        expect(upper.belowLine).to.equal(undefined);
        // the mark of the upper voice's last note stands over its line
        expect(upper.underEndTrillMark).to.equal(true);
    });

    it("go on over their last note behind a barline", () => {
        const crossing: VexFlowVibratoBracket[] = lines.filter(line => line.startVfVoiceEntry.parentStaffEntry.parentMeasure.MeasureNumber > 1);
        expect(crossing).to.have.length(1);
        expect(crossing[0].endVfVoiceEntry.parentStaffEntry.parentMeasure.MeasureNumber)
            .to.equal(crossing[0].startVfVoiceEntry.parentStaffEntry.parentMeasure.MeasureNumber + 1);
    });
});
