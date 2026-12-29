import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { MusicPartManagerIterator } from "../../../src/MusicalScore/MusicParts/MusicPartManagerIterator";

/**
 * A Fine, To Coda or coda that the score doesn't print is a <sound> of the measure: it is played, not drawn
 * (RepetitionInstruction.Implicit). The D.C. or D.S. that found it drew it nevertheless: "Fine" at the end of the first
 * minuet, bourrée or gavotte of Bach's Cello Suites BWV 1008, 1009, 1010 and 1012 (Dörffel). As osmd_dart.
 */
describe("Fine, To Coda and coda of a <sound> of the measure", () => {
    let container: HTMLElement;
    beforeEach(() => {
        container = TestUtils.getDivElement(document);
    });
    afterEach(() => {
        container.remove();
    });

    const fineSound: string = "<sound fine=\"yes\"/>";
    const fineWords: string = "<direction placement=\"above\"><direction-type><words>Fine</words></direction-type><sound fine=\"yes\"/></direction>";
    const daCapo: string = "<direction placement=\"above\"><direction-type><words>D.C.</words></direction-type><sound dacapo=\"yes\"/></direction>";

    /** One part with a whole note in every measure, followed by the given elements. */
    function score(...measures: string[]): Document {
        const xml: string = "<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name>Vc</part-name></score-part></part-list>" +
            "<part id=\"P1\">" + measures.map((elements, i) => `<measure number="${i + 1}">` +
            (i === 0 ? "<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>" : "") +
            `<note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><type>whole</type></note>${elements}</measure>`).join("") +
            "</part></score-partwise>";
        return new DOMParser().parseFromString(xml, "text/xml");
    }

    async function load(xml: Document): Promise<{ drawn: number[], played: number[] }> {
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(xml);
        osmd.render();
        // the number of words and signs drawn in each measure
        const drawn: number[] = osmd.GraphicSheet.MeasureList.map(row => ((row[0] as any).vfRepetitionWords as any[]).length);
        const played: number[] = [];
        const iterator: MusicPartManagerIterator = new MusicPartManagerIterator(osmd.Sheet);
        for (let i: number = 0; i < 100 && !iterator.EndReached; i++) {
            played.push(iterator.CurrentMeasureIndex + 1);
            iterator.moveToNext();
        }
        return { drawn, played };
    }

    it("plays to the Fine without drawing it", async () => {
        const { drawn, played } = await load(score("", fineSound, "", daCapo));
        expect(drawn).to.deep.equal([0, 0, 0, 1]);
        expect(played).to.deep.equal([1, 2, 3, 4, 1, 2]);
    });

    it("draws a printed Fine, also with a <sound> of the measure beside it", async () => {
        for (const fine of [fineWords, fineSound + fineWords, fineWords + fineSound]) {
            const { drawn, played } = await load(score("", fine, "", daCapo));
            expect(drawn).to.deep.equal([0, 1, 0, 1]);
            expect(played).to.deep.equal([1, 2, 3, 4, 1, 2]);
        }
    });

    it("plays two D.C. to the same Fine in the order of a printed one", async () => {
        const printed: number[] = (await load(score("", fineWords, "", daCapo, "", daCapo))).played;
        const { drawn, played } = await load(score("", fineSound, "", daCapo, "", daCapo));
        expect(drawn[1]).to.equal(0);
        expect(played).to.deep.equal(printed);
    });

    it("doesn't draw a To Coda and a coda of the measure", async () => {
        const alCoda: string = daCapo.replace("D.C.", "D.C. al Coda");
        const { drawn, played } = await load(score("", "<sound tocoda=\"c\"/>", "", alCoda, "<sound coda=\"c\"/>"));
        expect(drawn[1], "the To Coda").to.equal(0);
        expect(drawn[4], "the coda").to.equal(0);
        expect(played).to.deep.equal([1, 2, 3, 4, 1, 2, 5]);
    });

    // Schubert, Piano Trio D 898, Scherzo: the To Coda, the coda (in the second ending) and the Fine of the D.C. print nothing
    it("doesn't draw a To Coda and a coda of the measure in a repetition with endings", async () => {
        const ending: (n: number, inner: string) => string = (n, inner) =>
            `<barline location="left"><ending number="${n}" type="start"/></barline>${inner}<barline location="right">` +
            `<ending number="${n}" type="stop"/>${n === 1 ? "<repeat direction=\"backward\"/>" : ""}</barline>`;
        const { drawn } = await load(score("<barline location=\"left\"><repeat direction=\"forward\"/></barline>",
            "<sound tocoda=\"c\"/>", ending(1, ""), ending(2, "<sound coda=\"c\"/>" + fineSound), "", daCapo));
        expect(drawn).to.deep.equal([0, 0, 0, 0, 0, 1]);
    });
});
