import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { SystemLinesEnum } from "../../../src/MusicalScore/Graphical/SystemLinesEnum";
import { SourceMeasure } from "../../../src/MusicalScore/VoiceData/SourceMeasure";

/**
 * A movement ends with a double bar, the key and time of the next one, and no barline after them (Schubert, Arpeggione Sonata
 * II m71): `<barline location="middle">` light-light, `<attributes>`, `<barline location="right">` none. The double bar is the
 * measure's barline. Same as osmd-dart test/double_bar_before_end_signs_test.dart.
 */
describe("Double bar before the signs at the end", () => {
    it("is the last measure's barline", async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_double_bar_before_end_signs.musicxml"));
        osmd.render();
        const measure: SourceMeasure = osmd.Sheet.SourceMeasures[0];
        expect(measure.endingBarStyleEnum).to.equal(SystemLinesEnum.DoubleThin);
        expect(Array.from(measure.endBarStyles.values())).to.deep.equal(Array(3).fill(SystemLinesEnum.DoubleThin));
        expect(measure.omittedEndBars.size).to.equal(0);
        div.remove();
    });
});
