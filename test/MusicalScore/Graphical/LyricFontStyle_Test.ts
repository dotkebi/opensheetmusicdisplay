import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { FontStyles } from "../../../src/Common/Enums/FontStyles";
import { GraphicalLyricEntry } from "../../../src/MusicalScore/Graphical/GraphicalLyricEntry";

/**
 * The font-style of a lyric's <text> (81sabo Sullivan, Major-General's Song B-DISP-02: "Pin-a-fore" in italics within an upright
 * verse; the English verse of Strauss, Die Nacht). It was not read. Same as osmd-dart's test/lyric_font_style_test.dart.
 */
describe("Lyrics: the font-style of a lyric's text", () => {
    it("draws and measures the syllable in its style, over the style of the verse", async () => {
        const container: HTMLElement = TestUtils.getDivElement(document);
        container.style.width = "800px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_lyric_font_style.musicxml"));
        osmd.render();
        const lyrics: Map<string, GraphicalLyricEntry> = new Map();
        for (const staffLine of osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines) {
            for (const measure of staffLine.Measures) {
                for (const staffEntry of measure.staffEntries) {
                    for (const lyric of staffEntry.LyricsEntries) {
                        lyrics.set(`${lyric.LyricsEntry.VerseNumber} ${lyric.LyricsEntry.Text}`, lyric);
                    }
                }
            }
        }
        const styles: { [key: string]: FontStyles } = {};
        lyrics.forEach((lyric, key) => { styles[key] = lyric.GraphicalLabel.Label.fontStyle; });
        expect(styles).to.deep.equal({
            "1 sense,": FontStyles.Regular,
            "1 wonderful": FontStyles.Italic,
            "2 sense,": FontStyles.Regular,
            "2 wonderful": FontStyles.Regular,
            "chorus1 la": FontStyles.Italic,
            "chorus1 lo": FontStyles.Regular,
        });
        const width: (key: string) => number = (key: string) => lyrics.get(key).GraphicalLabel.PositionAndShape.Size.width;
        expect(Math.abs(width("1 wonderful") - width("2 wonderful")), "measured in italics").to.be.greaterThan(1e-3);
        osmd.clear();
        container.remove();
    });
});
