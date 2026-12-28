import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { TestUtils } from "../../Util/TestUtils";

/** Hoffmeister, Viola Concerto in D I. Same as osmd-dart test/two_voices_cue_head_and_fingerings_test.dart. */
describe("Two voices of a viola part", () => {
    async function entriesOf(file: string): Promise<any[]> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "900px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore(file));
        osmd.render();
        osmd.render(); // the places don't add up
        return osmd.GraphicSheet.MeasureList[0][0].staffEntries;
    }

    it("have a cue half note beside the quarter note it is in unison with (m90)", async () => {
        const [quarter, cue]: any[] = (await entriesOf("test_cue_half_unison_quarter.musicxml"))[0].graphicalVoiceEntries
            .map((voiceEntry: any) => voiceEntry.vfStaveNote);
        expect(cue.duration).to.equal("h");
        const gap: number = cue.getNoteHeadBeginX() - quarter.getNoteHeadEndX();
        expect(gap).to.be.within(1, 5);
    });

    it("have the lower voice's fingerings below the staff (m214)", async () => {
        const digits: string[][] = [[], []];
        for (const entry of await entriesOf("test_fingerings_of_two_voices.musicxml")) {
            for (const label of entry.FingeringEntries) {
                digits[label.PositionAndShape.RelativePosition.y > 0 ? 1 : 0].push(label.Label.text);
            }
        }
        expect(digits).to.deep.equal([["2", "2", "1", "2"], ["3", "1"]]);
    });
});
