import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";

// A measure of sixteen sixteenth chords under a staff of quarter notes: the room reserved for a chord run
// depends on what its columns hold, not on how many staves the system has.
describe("Minimum width of a chord run", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1024px";
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_chord_run_width.musicxml"));
        osmd.render();
    });
    afterAll(() => {
        osmd.clear();
        container.remove();
    });

    const minimumWidth: (measure: number) => number =
        (measure: number): number => osmd.GraphicSheet.MeasureList[measure][0].minimumStaffEntriesWidth;

    it("keeps the spacing of single heads for a run of plain chords", () => {
        // 3.25 a chord would be 52.
        expect(minimumWidth(0)).to.be.lessThan(40);
    });

    it("gives a run holding seconds room for the heads beside the stem", () => {
        expect(minimumWidth(1)).to.be.at.least(52);
    });
});
