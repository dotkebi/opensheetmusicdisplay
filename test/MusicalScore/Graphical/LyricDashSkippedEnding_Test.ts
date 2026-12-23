import { expect } from "vitest";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { TestUtils } from "../../Util/TestUtils";

/**
 * A word that goes on in the 2nd ending has no dashes through the 1st, which its verse doesn't sing (Watts, At the Cross,
 * m2-6: "sa-" before the endings, "cred" in the 2nd). Same rule as osmd-dart, test/lyric_dash_skipped_ending_test.dart.
 */
describe("Lyric dashes and an ending the verse doesn't sing", () => {
    function lyric(verse: string, syllabic: string, text: string): string {
        return `<lyric number="${verse}"><syllabic>${syllabic}</syllabic><text>${text}</text></lyric>`;
    }
    function note(lyrics: string): string {
        return "<note><pitch><step>G</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice><type>half</type>" +
            `${lyrics}</note>`;
    }
    function ending(location: string, number: string, type: string, repeat: string = ""): string {
        return `<barline location="${location}"><ending number="${number}" type="${type}"/>${repeat}</barline>`;
    }

    /** m1 "Sav-"/"sa-", 1st ending m2-3 ("ior bleed, And did"), 2nd ending m4 ("cred head", or "[held] cred" if late). */
    function score(late: boolean): string {
        return "<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\">" +
            "<part-list><score-part id=\"P1\"><part-name/></score-part></part-list><part id=\"P1\">" +
            "<measure number=\"1\"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time>" +
            "<clef><sign>G</sign><line>2</line></clef></attributes>" +
            note(lyric("1", "single", "my") + lyric("2", "single", "that")) +
            note(lyric("1", "begin", "Sav") + lyric("2", "begin", "sa")) + "</measure>" +
            "<measure number=\"2\">" + ending("left", "1", "start") +
            note(lyric("1", "end", "ior")) + note(lyric("1", "single", "bleed,")) + "</measure>" +
            "<measure number=\"3\">" + note(lyric("1", "single", "And")) + note(lyric("1", "single", "did")) +
            ending("right", "1", "stop", "<repeat direction=\"backward\"/>") + "</measure>" +
            "<measure number=\"4\">" + ending("left", "2", "start") +
            note(late ? "" : lyric("2", "end", "cred")) +
            note(late ? lyric("2", "end", "cred") : lyric("2", "single", "head")) +
            ending("right", "2", "stop") + "</measure></part></score-partwise>";
    }

    /** The x of verse 2's dashes and of the four measures, on one system. */
    async function dashesOfVerse2(late: boolean): Promise<{ dashes: number[], measures: number[] }> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1400px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        try {
            await osmd.load(score(late));
            osmd.render();
            const line: StaffLine = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0];
            expect(line.Measures.length, "one system").to.equal(4);
            const lowest: number = Math.max(...line.LyricsDashes.map(dash => dash.PositionAndShape.RelativePosition.y));
            return {
                dashes: line.LyricsDashes.map(dash => dash.PositionAndShape.RelativePosition)
                    .filter(position => position.y === lowest).map(position => position.x),
                measures: line.Measures.map(measure => measure.PositionAndShape.RelativePosition.x),
            };
        } finally {
            osmd.clear();
            div.remove();
        }
    }

    it("has one dash after the syllable, none in the 1st ending", async () => {
        const { dashes, measures } = await dashesOfVerse2(false);
        expect(dashes.length).to.be.greaterThan(0);
        expect(Math.max(...dashes)).to.be.lessThan(measures[1]);
    });

    it("has dashes again in the 2nd ending up to a later syllable", async () => {
        const { dashes, measures } = await dashesOfVerse2(true);
        expect(dashes.filter(x => x < measures[1]), "after \"sa\"").not.to.deep.equal([]);
        expect(dashes.filter(x => x > measures[1] && x < measures[3]), "in the 1st ending").to.deep.equal([]);
        expect(dashes.filter(x => x > measures[3]), "before \"cred\"").not.to.deep.equal([]);
    });
});
