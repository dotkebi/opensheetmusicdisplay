import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Hoffmeister, Viola Concerto in D III m3: a turn with a sharp, both placement="below", of an A4 (alto clef) with its stem
 * up. They are under the staff, the sharp under the turn. Same as osmd-dart test/turn_below_in_staff_test.dart.
 */
describe("Turn below a note inside the staff", () => {
    it("goes under the staff", async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "900px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_turn_below_in_staff.musicxml"));
        osmd.render();
        const entries: any[] = osmd.GraphicSheet.MeasureList[0][0].staffEntries;
        const note: any = (entries[entries.length - 1].graphicalVoiceEntries[0] as any).vfStaveNote;
        const turn: any = note.getModifiers().find((modifier: any) => modifier.getCategory() === "ornaments");
        const space: number = note.getStave().getSpacingBetweenLines();
        expect(turn.layoutInk.top / space).to.be.within(4.9, 5.2);
        expect(turn.accidentalLower).to.not.equal(undefined);
        expect(turn.layoutInk.bottom / space).to.be.within(7.5, 9.5);
    });
});
