import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { MusicPartManagerIterator } from "../../../src/MusicalScore/MusicParts/MusicPartManagerIterator";

/**
 * The order the measures are played in: a repeat that starts without a sign for it (<sound forward-repeat="yes">), and
 * the music after a D.C. or D.S. al Fine. As osmd_dart (forward_repeat_of_sound_and_fine_test.dart).
 */
describe("Repeat start of a <sound>, and the music after a D.C. al Fine", () => {
    let container: HTMLElement;
    beforeEach(() => {
        container = TestUtils.getDivElement(document);
    });
    afterEach(() => {
        container.remove();
    });

    const words: (text: string, sound: string) => string = (text, sound) =>
        `<direction placement="above"><direction-type><words>${text}</words></direction-type><sound ${sound}/></direction>`;
    const sign: (sound: string) => string = (sound) =>
        `<direction placement="above"><direction-type><segno/></direction-type>${sound}</direction>`;
    const start: string = "<sound forward-repeat=\"yes\"/>";
    const printedStart: string = "<barline location=\"left\"><repeat direction=\"forward\"/></barline>";
    const end: string = "<barline location=\"right\"><repeat direction=\"backward\"/></barline>";
    const fine: string = words("Fine", "fine=\"yes\"");
    const daCapo: string = words("D.C. al Fine", "dacapo=\"yes\"");

    /** One part with a whole note in every measure, between the elements before and after it. */
    async function load(...measures: [string, string][]): Promise<{ drawnStarts: number[], played: number[] }> {
        const xml: string = "<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name>Vc</part-name></score-part></part-list>" +
            "<part id=\"P1\">" + measures.map(([before, after], i) => `<measure number="${i + 1}">` +
            (i === 0 ? "<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>" : "") +
            `${before}<note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><type>whole</type></note>${after}</measure>`).join("") +
            "</part></score-partwise>";
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(new DOMParser().parseFromString(xml, "text/xml"));
        osmd.render();
        const drawnStarts: number[] = osmd.Sheet.SourceMeasures
            .map((measure, i) => measure.beginsWithLineRepetition() ? i + 1 : 0).filter(number => number > 0);
        const played: number[] = [];
        const iterator: MusicPartManagerIterator = new MusicPartManagerIterator(osmd.Sheet);
        for (let i: number = 0; i < 100 && !iterator.EndReached; i++) {
            played.push(iterator.CurrentMeasureIndex + 1);
            iterator.moveToNext();
        }
        return { drawnStarts, played };
    }

    it("repeats from the <sound> without drawing a barline for it", async () => {
        const { drawnStarts, played } = await load(["", ""], [start, ""], ["", end], ["", ""]);
        expect(played).to.deep.equal([1, 2, 3, 2, 3, 4]);
        expect(drawnStarts).to.deep.equal([]);
    });

    it("reads the <sound> of a direction too", async () => {
        const { drawnStarts, played } = await load(["", ""], [words("Var. I", "forward-repeat=\"yes\""), ""], ["", end], ["", ""]);
        expect(played).to.deep.equal([1, 2, 3, 2, 3, 4]);
        expect(drawnStarts).to.deep.equal([]);
    });

    it("repeats once from a <sound> beside the printed repeat", async () => {
        for (const both of [start + printedStart, printedStart + start]) {
            const { drawnStarts, played } = await load(["", ""], [both, ""], ["", end], ["", ""]);
            expect(played).to.deep.equal([1, 2, 3, 2, 3, 4]);
            expect(drawnStarts).to.deep.equal([2]);
        }
    });

    it("doesn't repeat from a <sound> that no repeat goes back to", async () => {
        expect((await load(["", ""], [start, ""], ["", ""])).played).to.deep.equal([1, 2, 3]);
    });

    // Campagnoli, Caprice No. 21: a theme, and a trio that goes back to it
    it("goes on after the jump when the Fine is reached", async () => {
        expect((await load(["", fine], ["", daCapo], ["", ""], ["", daCapo])).played)
            .to.deep.equal([1, 2, 1, 3, 4, 1]);
        // Caprice No. 32: nothing goes back from the section after the jump
        expect((await load(["", fine], ["", daCapo], ["", ""], ["", ""])).played)
            .to.deep.equal([1, 2, 1, 3, 4]);
    });

    it("ends at the Fine when nothing is written after the jump", async () => {
        expect((await load(["", fine], ["", ""], ["", daCapo])).played).to.deep.equal([1, 2, 3, 1]);
    });

    // Campagnoli, Caprice No. 25: the theme has a segno with a name, each variation goes back to its own segno
    it("passes the theme's Fine in the D.S. of a variation", async () => {
        expect((await load(
            [sign("<sound segno=\"a\"/>"), fine], ["", words("D.S.", "dalsegno=\"a\"")],
            [sign("<sound segno=\"b\"/>"), ""], ["", words("D.S.", "dalsegno=\"b\"")],
            ["", daCapo])).played
        ).to.deep.equal([1, 2, 1, 3, 4, 3, 4, 5, 1]);
    });

    // Saint-Georges, String Quartet Op. 1 No. 6: a rondeau whose Fine is in the 2nd ending, read before any D.C.
    it("plays through the Fine before its D.C. was made", async () => {
        const ending: (number: number, type: string, location: string, repeat?: string) => string =
            (number, type, location, repeat = "") => `<barline location="${location}"><ending number="${number}" type="${type}"/>${repeat}</barline>`;
        expect((await load(
            ["", ""],
            [ending(1, "start", "left"), ending(1, "stop", "right", "<repeat direction=\"backward\"/>")],
            [ending(2, "start", "left"), fine], ["", daCapo + ending(2, "stop", "right")],
            [ending(3, "start", "left"), ""], ["", daCapo + ending(3, "stop", "right")])).played
        ).to.deep.equal([1, 2, 1, 3, 4, 1, 3, 5, 6, 1, 3]);
    });

    // Campagnoli, Caprice No. 23: the D.C. is written at the start of the last measure, inside the 2nd ending
    it("doesn't play the end of the ending with the D.C. after the Fine", async () => {
        expect((await load(
            ["", fine], ["", ""],
            ["<barline location=\"left\"><ending number=\"1\" type=\"start\"/></barline>",
                "<barline location=\"right\"><ending number=\"1\" type=\"stop\"/><repeat direction=\"backward\"/></barline>"],
            ["<barline location=\"left\"><ending number=\"2\" type=\"start\"/></barline>", ""],
            [daCapo, "<barline location=\"right\"><ending number=\"2\" type=\"stop\"/></barline>"])).played
        ).to.deep.equal([1, 2, 3, 1, 2, 4, 1]);
    });
});
