import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { GraphicalStaffEntry } from "../../../src/MusicalScore/Graphical/GraphicalStaffEntry";
import { BoundingBox } from "../../../src/MusicalScore/Graphical/BoundingBox";
import { TestUtils } from "../../Util/TestUtils";

/**
 * A syllable that doesn't fit before the next one, or before the measure's end, gets the room it lacks added after its note
 * (fitLyricsToFormattedEntries()). The whole measure used to be stretched by the ratio of the needed to the present distance,
 * which is next to nothing for a short note or one near the measure's end: a syllable that lacked 3 units made its measure 2.5
 * times as wide (MaximumLyricsElongationFactor), and it stood alone in its system (Wolf, Fussreise m52-56).
 * Same as osmd-dart (_fitLyricsToFormattedEntries()).
 */
describe("Room for syllables", () => {
    let container: HTMLElement;
    beforeEach(() => {
        container = document.createElement("div");
        container.style.width = "2400px";
        document.body.appendChild(container);
    });
    afterEach(() => {
        container.remove();
    });

    function note(duration: number, type: string, lyric: string, syllabic: string = "single"): string {
        return `<note><pitch><step>A</step><octave>4</octave></pitch><duration>${duration}</duration><voice>1</voice>` +
            `<type>${type}</type>` + (lyric === "" ? "" :
                `<lyric number="1"><syllabic>${syllabic}</syllabic><text>${lyric}</text></lyric>`) + "</note>";
    }
    /** three measures of a voice in quarters over the bass of Wolf's Fussreise (all its short notes in the measure's first half);
     *  measure 2's last quarter sings lastSyllable */
    function score(lastSyllable: string, syllabic: string = "single", secondVoice: boolean = false,
                   thirdSyllable: string = "a"): Document {
        const quarter: (lyric: string, s?: string) => string = (lyric, s = "single") => note(4, "quarter", lyric, s);
        const voice: string[] = [
            quarter("a").repeat(4),
            quarter("a").repeat(2) + quarter(thirdSyllable) + quarter(lastSyllable, syllabic),
            quarter("a", syllabic === "begin" ? "end" : "single") + quarter("a").repeat(3)
        ];
        if (secondVoice) {
            voice.forEach((measure, i) => voice[i] = measure + "<backup><duration>16</duration></backup>" + quarter("").repeat(4)
                .replace(/<step>A/g, "<step>E").replace(/<voice>1/g, "<voice>2"));
        }
        const bass: string = [[2, "eighth", 1], [1, "16th", 0], [1, "16th", 1], [2, "eighth", 1], [1, "16th", 0], [1, "16th", 1],
            [2, "eighth", 1], [2, "eighth", 0], [4, "quarter", 0]].map(([duration, type, sounds]) => "<note>" +
            (sounds ? "<pitch><step>C</step><octave>4</octave></pitch>" : "<rest/>") +
            `<duration>${duration}</duration><voice>1</voice><type>${type}</type></note>`).join("");
        const part: (id: string, measures: string[]) => string = (id, measures) => `<part id="${id}">` + measures.map((m, i) =>
            `<measure number="${i + 1}">` + (i > 0 ? "" : "<attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type>" +
                "</time><clef><sign>G</sign><line>2</line></clef></attributes>") + m + "</measure>").join("") + "</part>";
        return new DOMParser().parseFromString("<?xml version=\"1.0\" encoding=\"UTF-8\"?>" +
            "<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name>V</part-name></score-part>" +
            "<score-part id=\"P2\"><part-name>P</part-name></score-part></part-list>" +
            part("P1", voice) + part("P2", [bass, bass, bass]) + "</score-partwise>", "text/xml");
    }
    async function render(xml: Document, overlapAllowed: number = 0): Promise<OpenSheetMusicDisplay> {
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(container);
        osmd.EngravingRules.LyricOverlapAllowedIntoNextMeasure = overlapAllowed;
        osmd.EngravingRules.StretchLastSystemLine = false;
        await osmd.load(xml);
        osmd.render();
        return osmd;
    }
    function voiceMeasure(osmd: OpenSheetMusicDisplay, index: number): GraphicalMeasure {
        return osmd.GraphicSheet.MeasureList[index][0];
    }
    const width: (osmd: OpenSheetMusicDisplay, index: number) => number = (osmd, index) =>
        voiceMeasure(osmd, index).PositionAndShape.Size.width;
    function lastLabelRight(measure: GraphicalMeasure): number {
        const entry: GraphicalStaffEntry = measure.staffEntries.filter(e => e.LyricsEntries.length > 0).pop();
        const box: BoundingBox = entry.LyricsEntries[0].GraphicalLabel.PositionAndShape;
        return box.AbsolutePosition.x + box.BorderRight;
    }

    it("adds the room the syllable lacks, not a multiple of the measure", async () => {
        const without: OpenSheetMusicDisplay = await render(score(""));
        const withoutWidth: number = width(without, 1);
        // (it was 2.1 times as wide)
        expect(width(await render(score("a")), 1), "a short syllable fits").to.be.closeTo(withoutWidth, 1);
        const long: OpenSheetMusicDisplay = await render(score("streng"));
        const measure: GraphicalMeasure = voiceMeasure(long, 1);
        expect(width(long, 1), "a long one makes the measure wider").to.be.greaterThan(withoutWidth + 1);
        expect(width(long, 1), "by about its own width").to.be.lessThan(withoutWidth * 1.25);
        const end: number = measure.PositionAndShape.AbsolutePosition.x + measure.PositionAndShape.Size.width;
        expect(lastLabelRight(measure), "and ends before the barline").to.be.lessThan(end + 0.01);
    });

    it("adds the room a syllable lacks before the next one after its note only", async () => {
        const short: OpenSheetMusicDisplay = await render(score("a"));
        const long: OpenSheetMusicDisplay = await render(score("a", "single", false, "schlechtes"));
        const xs: (osmd: OpenSheetMusicDisplay) => number[] = osmd => voiceMeasure(osmd, 1).staffEntries.map(e => e.PositionAndShape.RelativePosition.x);
        const [shortXs, longXs]: number[][] = [xs(short), xs(long)];
        expect(longXs[3] - longXs[2], "the gap after the long syllable").to.be.greaterThan(shortXs[3] - shortXs[2] + 1);
        expect(longXs[2] - longXs[0], "the gaps before it").to.be.closeTo(shortXs[2] - shortXs[0], 1);
        const [third, last]: BoundingBox[] = [2, 3].map(i =>
            voiceMeasure(long, 1).staffEntries[i].LyricsEntries[0].GraphicalLabel.PositionAndShape);
        expect(last.AbsolutePosition.x + last.BorderLeft - (third.AbsolutePosition.x + third.BorderRight),
               "the syllables are apart").to.be.greaterThan(long.EngravingRules.HorizontalBetweenLyricsDistance);
    });

    it("doesn't move the syllable with the room after its note when another voice has a note there", async () => {
        // the padded note's bounding box started the padding left of the note, the other voice's didn't: the staff entry and
        // its syllable moved right by the padding, still lacked room, and so on (hymns in four voices: a system per measure)
        const without: number = width(await render(score("", "single", true)), 1);
        const osmd: OpenSheetMusicDisplay = await render(score("streng", "single", true));
        expect(width(osmd, 1)).to.be.lessThan(without * 1.25);
        const entry: GraphicalStaffEntry = voiceMeasure(osmd, 1).staffEntries[3];
        const label: BoundingBox = entry.LyricsEntries[0].GraphicalLabel.PositionAndShape;
        const head: BoundingBox = entry.graphicalVoiceEntries[0].notes[0].PositionAndShape;
        expect(label.AbsolutePosition.x + label.BorderLeft, "the syllable is at its note").to.be.closeTo(
            head.AbsolutePosition.x + head.BorderLeft, 1.5);
    });

    it("leaves the room of the hyphen to the next measure", async () => {
        const osmd: OpenSheetMusicDisplay = await render(score("streng", "begin"));
        const next: BoundingBox = voiceMeasure(osmd, 2).staffEntries[0].LyricsEntries[0].GraphicalLabel.PositionAndShape;
        expect(next.AbsolutePosition.x + next.BorderLeft - lastLabelRight(voiceMeasure(osmd, 1))).to.be.greaterThan(1);
        expect(width(osmd, 1)).to.be.lessThan(width(osmd, 2) * 1.4);
    });

    it("keeps the width when the score is rendered again", async () => {
        const osmd: OpenSheetMusicDisplay = await render(score("streng"));
        const first: number = width(osmd, 1);
        osmd.render();
        osmd.render();
        expect(width(osmd, 1)).to.be.closeTo(first, 0.01);
    });
});
