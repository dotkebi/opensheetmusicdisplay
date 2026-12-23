import { expect } from "vitest";
import { AccidentalEnum } from "../../../src/Common/DataObjects/Pitch";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { TestUtils } from "../../Util/TestUtils";

/**
 * The second part of a measure written as two (implicit="yes" in the XML) doesn't repeat the accidentals that hold on in it
 * (Lahee, Nativity, m3: G sharp before and after a double bar, one sharp printed).
 * Same rule as osmd-dart, test/split_measure_accidentals_test.dart.
 */
describe("Accidentals in a measure written as two", () => {
    /** The content of a measure, and whether it is implicit. */
    type TestMeasure = [string, boolean];

    function note(step: string, alter: number, beats: number, accidental: string = ""): string {
        const type: string = { 1: "quarter", 2: "half", 3: "half", 4: "whole" }[beats];
        return `<note><pitch><step>${step}</step><alter>${alter}</alter><octave>4</octave></pitch><duration>${beats}</duration>` +
            `<voice>1</voice><type>${type}</type>${beats === 3 ? "<dot/>" : ""}` +
            `${accidental ? `<accidental>${accidental}</accidental>` : ""}</note>`;
    }
    const repeat: string = "<barline location=\"right\"><repeat direction=\"backward\"/></barline>";
    const whole: TestMeasure = [note("C", 0, 4), false];
    const sharp3: string = note("G", 1, 3, "sharp");
    const sharp1: string = note("G", 1, 1);

    /** The accidental of the first note of each measure ("-" for none). */
    async function drawn(measures: TestMeasure[], fifths: number = 0): Promise<string[]> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1400px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        try {
            await osmd.load("<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\">" +
                "<part-list><score-part id=\"P1\"><part-name/></score-part></part-list><part id=\"P1\">" +
                measures.map(([content, implicit], i) => `<measure number="${i + 1}"${implicit ? " implicit=\"yes\"" : ""}>` +
                    (i === 0 ? `<attributes><divisions>1</divisions><key><fifths>${fifths}</fifths></key><time><beats>4</beats>` +
                        "<beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>" : "") +
                    `${content}</measure>`).join("") + "</part></score-partwise>");
            osmd.render();
            return osmd.GraphicSheet.MeasureList.map(measure => {
                const accidental: AccidentalEnum = measure[0].staffEntries[0].graphicalVoiceEntries[0].notes[0].DrawnAccidental;
                return accidental === undefined || accidental === AccidentalEnum.NONE ? "-" : AccidentalEnum[accidental];
            });
        } finally {
            osmd.clear();
            div.remove();
        }
    }

    it("hold on in the second part of the measure", async () => {
        expect(await drawn([whole, [sharp3, false], [sharp1, true], whole])).to.deep.equal(["-", "SHARP", "-", "-"]);
    });

    it("don't hold on after it, nor in a measure of its own", async () => {
        expect(await drawn([whole, [sharp3, false], [sharp1, true], [note("G", 1, 4), false]]))
            .to.deep.equal(["-", "SHARP", "-", "SHARP"]);
        expect(await drawn([whole, [sharp3, false], [sharp1, false]]), "the second one is not implicit")
            .to.deep.equal(["-", "SHARP", "SHARP"]);
        expect(await drawn([whole, [sharp3 + repeat, false], [sharp1, true]]), "a repeat is between them")
            .to.deep.equal(["-", "SHARP", "SHARP"]);
    });

    it("don't hold on from the second part of a measure or a pickup measure into the next one", async () => {
        // 3 + 1 and 3 + 1 beats, all but the first implicit: 1 + 3 last a measure
        const part3: TestMeasure = [note("G", 1, 3), true];
        expect(await drawn([whole, [sharp3, false], [sharp1, true], part3, [sharp1, true]]))
            .to.deep.equal(["-", "SHARP", "-", "SHARP", "-"]);
        expect(await drawn([[note("G", 1, 1, "sharp"), true], part3, [sharp1, true]])).to.deep.equal(["SHARP", "SHARP", "-"]);
    });

    it("are drawn if the XML writes them, or for another alteration", async () => {
        expect(await drawn([whole, [sharp3, false], [note("G", 1, 1, "sharp"), true]])).to.deep.equal(["-", "SHARP", "SHARP"]);
        expect(await drawn([whole, [sharp3, false], [note("D", 1, 1), true]]), "D sharp, first in the second part")
            .to.deep.equal(["-", "SHARP", "SHARP"]);
        // back to the key's E flat, without a sign as at the start of a measure (Fischer, Hankey, m18)
        expect(await drawn([whole, [note("E", 0, 3, "natural"), false], [note("E", -1, 1), true]], -4))
            .to.deep.equal(["-", "NATURAL", "-"]);
    });
});
