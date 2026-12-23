import { expect } from "vitest";
import { FontStyles } from "../../../src/Common/Enums/FontStyles";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Which verses share a lyric row, how near the lyrics above a staff come to those of the staff over it, and the italics of a
 * refrain line among the verses (LyricRows, LyricsEntry.IsRefrainLine). Same rules as osmd-dart, test/lyric_rows_test.dart.
 */
describe("Lyric rows", () => {
    /** The y in the system and the style of a syllable. */
    interface Syllable { y: number, style: FontStyles }
    interface TestSystem { syllables: Map<string, Syllable>, staffLineYs: number[] }

    const rowHeight: number = 2.5; // LyricsHeight + VerticalBetweenLyricsDistance

    function lyric(verse: string, text: string, syllabic: string = "single", placement: string = "below"): string {
        return `<lyric number="${verse}" placement="${placement}"><syllabic>${syllabic}</syllabic><text>${text}</text></lyric>`;
    }
    function note(step: string, octave: number, lyrics: string = "", staff: number = 1): string {
        return `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch><duration>2</duration><voice>${staff}</voice>` +
            `<type>half</type><staff>${staff}</staff>${lyrics}</note>`;
    }
    /** One part in 4/4, the notes of each measure given. */
    function score(measures: string[], staves: number = 1): string {
        return "<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\">" +
            "<part-list><score-part id=\"P1\"><part-name/></score-part></part-list><part id=\"P1\">" +
            measures.map((measure, i) => `<measure number="${i + 1}">` +
                (i === 0 ? "<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time>" +
                    `<staves>${staves}</staves><clef number="1"><sign>G</sign><line>2</line></clef>` +
                    (staves === 2 ? "<clef number=\"2\"><sign>F</sign><line>4</line></clef>" : "") + "</attributes>" : "") +
                `${measure}</measure>`).join("") + "</part></score-partwise>";
    }

    async function systems(xml: string): Promise<TestSystem[]> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1400px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div,
            { autoResize: false, backend: "svg", newSystemFromXML: true });
        try {
            await osmd.load(xml);
            osmd.render();
            return osmd.GraphicSheet.MusicPages[0].MusicSystems.map((system: MusicSystem) => {
                const syllables: Map<string, Syllable> = new Map<string, Syllable>();
                for (const line of system.StaffLines) {
                    for (const entry of line.Measures.flatMap(measure => measure.staffEntries).flatMap(e => e.LyricsEntries)) {
                        syllables.set(entry.LyricsEntry.Text, {
                            y: line.PositionAndShape.RelativePosition.y + entry.GraphicalLabel.PositionAndShape.RelativePosition.y,
                            style: entry.GraphicalLabel.Label.fontStyle,
                        });
                    }
                }
                return { syllables, staffLineYs: system.StaffLines.map(line => line.PositionAndShape.RelativePosition.y) };
            });
        } finally {
            osmd.clear();
            div.remove();
        }
    }

    const verses: string = note("G", 4, lyric("1", "one") + lyric("2", "two") + lyric("3", "three") + lyric("4", "four"));

    it("are shared by verses that follow each other in a system", async () => {
        // four verses, then a refrain with the two lines of verses 1 and 5
        const [{ syllables }]: TestSystem[] = await systems(score([
            verses + verses,
            note("G", 4, lyric("1", "Only") + lyric("5", "He")) + note("G", 4, lyric("1", "trust") + lyric("5", "will")),
        ]));
        expect(syllables.get("Only").y).to.equal(syllables.get("one").y);
        expect(syllables.get("He").y).to.equal(syllables.get("two").y);
        expect(syllables.get("will").y).to.equal(syllables.get("two").y);
        expect(syllables.get("four").y - syllables.get("one").y).to.be.closeTo(3 * rowHeight, 0.01);
    });

    it("are kept by a verse whose dashes go on", async () => {
        // verse 2's word goes on after the system
        const [{ syllables }]: TestSystem[] = await systems(score([
            note("G", 4, lyric("1", "one") + lyric("2", "two")) + note("G", 4, lyric("1", "ends") + lyric("2", "glo", "begin")),
            note("G", 4, lyric("1", "Only") + lyric("5", "He")) + note("G", 4),
            "<print new-system=\"yes\"/>" + note("G", 4) + note("G", 4, lyric("2", "ry", "end")),
        ]));
        expect(syllables.get("He").y - syllables.get("two").y).to.be.closeTo(rowHeight, 0.01);
    });

    it("are kept by a verse held from the system before", async () => {
        const all: TestSystem[] = await systems(score([
            note("G", 4, lyric("1", "one") + lyric("2", "two")) + note("G", 4, lyric("1", "ends") + lyric("2", "glo", "begin")),
            // the dashes to "ry" pass under "Sing"
            "<print new-system=\"yes\"/>" + note("G", 4, lyric("1", "Sing")) + note("G", 4, lyric("2", "ry", "end")),
        ]));
        expect(all.length).to.equal(2);
        expect(all[1].syllables.get("ry").y - all[1].syllables.get("Sing").y).to.be.closeTo(rowHeight, 0.01);
    });

    it("are shared by a verse that skips the 1st ending with it", async () => {
        const ending: (num: number, type: string, side: string) => string = (num, type, side) =>
            `<barline location="${side}"><ending number="${num}" type="${type}"/>` +
            (type === "stop" && num === 1 ? "<repeat direction=\"backward\"/>" : "") + "</barline>";
        // "sa-" before the endings in the first system, "cred" in the 2nd ending
        const all: TestSystem[] = await systems(score([
            note("G", 4, lyric("1", "did") + lyric("2", "that")) + note("G", 4, lyric("1", "my") + lyric("2", "sa", "begin")),
            "<print new-system=\"yes\"/>" + ending(1, "start", "left") + note("G", 4, lyric("1", "bleed")) +
                note("G", 4, lyric("1", "die")) + ending(1, "stop", "right"),
            ending(2, "start", "left") + note("G", 4, lyric("2", "cred", "end")) + note("G", 4, lyric("2", "head")) +
                ending(2, "stop", "right"),
        ]));
        expect(all.length).to.equal(2);
        expect(all[1].syllables.get("cred").y).to.equal(all[1].syllables.get("die").y);
    });

    /** m1 four verses, m2 "Sun-shine" with an answer of the lower staff. */
    async function answered(upperSecondNote: string): Promise<Map<string, Syllable>> {
        const back: string = "<backup><duration>4</duration></backup>";
        const [{ syllables, staffLineYs }]: TestSystem[] = await systems(score([
            verses + verses + back + note("C", 3, "", 2) + note("C", 3, "", 2),
            note("G", 4, lyric("1", "Sun")) + upperSecondNote + back +
                note("C", 3, lyric("1", "in", "single", "above"), 2) + note("C", 3, lyric("1", "soul", "single", "above"), 2),
        ], 2));
        expect(syllables.get("soul").y).to.equal(syllables.get("in").y);
        expect(syllables.get("in").y, "above the lower staff").to.be.lessThan(staffLineYs[1]);
        return syllables;
    }

    it("above a staff follow those of the staff over it", async () => {
        const syllables: Map<string, Syllable> = await answered(note("G", 4, lyric("1", "shine")));
        expect(syllables.get("Sun").y).to.equal(syllables.get("one").y);
        expect(syllables.get("in").y - syllables.get("Sun").y).to.be.closeTo(rowHeight, 0.01);
    });

    it("above a staff keep clear of a low note between the syllables over them", async () => {
        const syllables: Map<string, Syllable> = await answered(note("D", 3)); // under the row of "Sun"
        expect(syllables.get("in").y - syllables.get("Sun").y).to.be.greaterThan(rowHeight + 1);
    });

    it("have a refrain line sorted before the verses in italics", async () => {
        const [{ syllables }]: TestSystem[] = await systems(score([
            note("G", 4, lyric("0-chorus", "Tis") + lyric("1", "It") + lyric("2", "Makes")),
        ]));
        expect(syllables.get("Tis").style).to.equal(FontStyles.Italic);
        expect(syllables.get("It").style).to.equal(FontStyles.Regular);
        expect(syllables.get("It").y - syllables.get("Tis").y).to.be.closeTo(rowHeight, 0.01);
    });
});
