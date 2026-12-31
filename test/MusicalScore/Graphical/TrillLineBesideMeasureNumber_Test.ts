import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVibratoBracket } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVibratoBracket";

/**
 * A trill's wavy line up to a barline stays at its mark beside the next measure's number, which stands high over a fermata there
 * (Saint-Saëns, Introduction and Rondo Capriccioso m104-105): the number was in the sky line with its margins, and the line went
 * over them, its tr with it. Same as osmd-dart test/trill_line_beside_measure_number_test.dart.
 */
describe("A trill's line beside a measure number", () => {
    it("stays at the height of the trill before it", async () => {
        for (let width: number = 1000; width <= 1600; width += 40) {
            const div: HTMLElement = TestUtils.getDivElement(document);
            div.style.width = `${width}px`;
            const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
            await osmd.load(TestUtils.getScore("test_trill_line_beside_measure_number.musicxml"));
            osmd.render();
            const lines: number[] = (osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0].WavyLines as VexFlowVibratoBracket[])
                .map(bracket => bracket.startNote.getStave().getYForTopText(bracket.line));
            expect(lines.length, `width ${width}`).to.be.greaterThan(1);
            expect(lines[1], `width ${width}`).to.be.closeTo(lines[0], 0.1);
            osmd.clear();
            div.remove();
        }
    });
});
