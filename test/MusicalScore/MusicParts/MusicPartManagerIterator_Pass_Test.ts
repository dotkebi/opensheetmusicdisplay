import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { MusicPartManagerIterator } from "../../../src/MusicalScore/MusicParts/MusicPartManagerIterator";
import { Note } from "../../../src/MusicalScore/VoiceData/Note";

/**
 * Notes of a single verse (MusicXML note@time-only) and the pass of the repeat they are played in.
 *
 * Sample: a repeat in measures 2 and 3, "Fine" in 4, "D.C. al Fine" in 5. In measure 2, the first verse rests and sings D5,
 * the second sings E5 D5; in measure 3, A5 and the grace note B4 are the second verse's.
 */
describe("Notes of a single pass (time-only)", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(() => {
        container = document.createElement("div");
        document.body.appendChild(container);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
    });
    afterEach(() => {
        container.remove();
    });

    function playedNotes(iterator: MusicPartManagerIterator): string {
        return iterator.CurrentVoiceEntries
            .flatMap(entry => entry.Notes)
            .filter(note => !note.isRest() && note.isPlayedInPass(iterator.CurrentPass))
            .map(note => note.halfTone + 12).join(" ");
    }

    it("plays them in their pass only", async () => {
        await osmd.load(TestUtils.getScore("test_time_only_notes_of_verses.musicxml"));
        const played: string[] = [];
        const iterator: MusicPartManagerIterator = osmd.Sheet.MusicPartManager.getIterator();
        while (!iterator.EndReached) {
            played.push(`m${iterator.CurrentMeasureIndex + 1} pass ${iterator.CurrentPass}: ${playedNotes(iterator)}`);
            expect(iterator.clone().CurrentPass, "pass of the clone").to.equal(iterator.CurrentPass);
            iterator.moveToNext();
        }
        expect(played).to.deep.equal([
            "m1 pass 1: 72",
            "m2 pass 1: ", "m2 pass 1: 74", "m3 pass 1: 77 67",
            "m2 pass 2: 76", "m2 pass 2: 74", "m3 pass 2: 77 81 71 67",
            "m4 pass 1: 69", "m5 pass 1: 71",
            // after the D.C.: the repeat is played once, as its last pass; m1 and m4 are played for the second time
            "m1 pass 2: 72", "m2 pass 2: 76", "m2 pass 2: 74", "m3 pass 2: 77 81 71 67", "m4 pass 2: ",
        ]);
    });

    it("draws the notes of all passes", async () => {
        await osmd.load(TestUtils.getScore("test_time_only_notes_of_verses.musicxml"));
        osmd.render();
        expect(container.querySelectorAll(".vf-stavenote").length).to.equal(10);
    });

    it("reads lists of passes and ignores invalid ones", () => {
        expect(Note.parseTimeOnly("1")).to.deep.equal([1]);
        expect(Note.parseTimeOnly("1,2")).to.deep.equal([1, 2]);
        expect(Note.parseTimeOnly(" 2, 3 ")).to.deep.equal([2, 3]);
        for (const invalid of [undefined, "", "0", "x"]) {
            expect(Note.parseTimeOnly(invalid)).to.equal(undefined);
        }
    });

    /**
     * times="2" at the end of the "1, 2" ending: the repeat is played twice, and the music goes on into the "3" ending, where
     * the third verse is written out. It was played as a third pass before the "3" ending (as without times, or with times="3").
     */
    it("goes on from the ending of the last pass into the one after it", async () => {
        function whole(attributes: string = ""): string {
            return `<note${attributes}><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>whole</type></note>`;
        }
        function score(times: string): Document {
            const contents: string[] = [
                "<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time>" +
                "<clef><sign>G</sign><line>2</line></clef></attributes>" + whole(),
                "<barline location=\"left\"><repeat direction=\"forward\"/></barline>" + whole(" time-only=\"2\""),
                "<barline location=\"left\"><ending number=\"1,2\" type=\"start\"/></barline>" + whole() +
                `<barline location="right"><ending number="1,2" type="stop"/><repeat direction="backward"${times}/></barline>`,
                "<barline location=\"left\"><ending number=\"3\" type=\"start\"/></barline>" + whole() +
                "<barline location=\"right\"><ending number=\"3\" type=\"discontinue\"/></barline>",
                whole(),
            ];
            return new DOMParser().parseFromString("<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\"><part-list>" +
                "<score-part id=\"P1\"><part-name>Voice</part-name></score-part></part-list><part id=\"P1\">" +
                contents.map((content, index) => `<measure number="${index + 1}">${content}</measure>`).join("") +
                "</part></score-partwise>", "application/xml");
        }
        async function played(times: string): Promise<string> {
            await osmd.load(score(times));
            const measures: string[] = [];
            const iterator: MusicPartManagerIterator = osmd.Sheet.MusicPartManager.getIterator();
            while (!iterator.EndReached) {
                measures.push(`${iterator.CurrentMeasureIndex + 1}${playedNotes(iterator) ? "" : "-"}`);
                iterator.moveToNext();
            }
            return measures.join(" ");
        }
        expect(await played(" times=\"2\"")).to.equal("1 2- 3 2 3 4 5");
        expect(await played("")).to.equal("1 2- 3 2 3 2- 4 5");
        expect(await played(" times=\"3\"")).to.equal("1 2- 3 2 3 2- 4 5");
    });
});
