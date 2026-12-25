import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { TestUtils } from "../../../Util/TestUtils";

/** The box of an SVG element in the coordinates of the score. */
interface Box { left: number, right: number, top: number, bottom: number }

function boxOf(element: Element): Box {
    const box: DOMRect = (element as SVGGraphicsElement).getBBox();
    return { bottom: box.y + box.height, left: box.x, right: box.x + box.width, top: box.y };
}

const attributes: string = "<attributes><divisions>12</divisions><time><beats>1</beats><beat-type>4</beat-type></time>" +
    "<clef><sign>G</sign><line>2</line></clef></attributes>";

async function render(notes: string): Promise<{ osmd: OpenSheetMusicDisplay, div: HTMLElement, numbers: Box[], vfNotes: any[][] }> {
    const div: HTMLElement = TestUtils.getDivElement(document);
    div.style.width = "500px";
    const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(div);
    osmd.setOptions({ backend: "svg" });
    await osmd.load("<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name>Violin</part-name></score-part></part-list>" +
        `<part id="P1"><measure number="1">${attributes}${notes}</measure></part></score-partwise>`);
    osmd.render();
    osmd.render(); // drawing again changes nothing
    const vfNotes: any[][] = osmd.GraphicSheet.MeasureList[0][0].staffEntries.map(entry =>
        entry.graphicalVoiceEntries.map((voice: any) => voice.vfStaveNote));
    return { div, numbers: Array.from(div.querySelectorAll(".vf-tuplet")).map(boxOf).filter(box => box.right > box.left), osmd, vfNotes };
}

function note(pitch: string, duration: number, type: string, more: { voice?: number; stem?: string; beam?: string; ratio?: string;
                                                                     accidental?: string; alter?: number; notations?: string; }): string {
    const [actual, normal] = (more.ratio ?? "3:2").split(":");
    return `<note><pitch><step>${pitch[0]}</step>${more.alter ? `<alter>${more.alter}</alter>` : ""}<octave>${pitch[1]}</octave></pitch>` +
        `<duration>${duration}</duration><voice>${more.voice ?? 1}</voice><type>${type}</type>` +
        (more.accidental ? `<accidental>${more.accidental}</accidental>` : "") +
        `<time-modification><actual-notes>${actual}</actual-notes><normal-notes>${normal}</normal-notes></time-modification>` +
        `<stem>${more.stem ?? "up"}</stem>${more.beam ? `<beam number="1">${more.beam}</beam>` : ""}` +
        `<notations>${more.notations ?? ""}</notations></note>`;
}

describe("Tuplet number placement", (): void => {
    const marks: string[] = ["begin", "continue", "end"];

    it("puts one number of two voices between their noteheads", async (): Promise<void> => {
        const voice: (steps: string[], id: number, stem: string, tuplet: string) => string = (steps, id, stem, tuplet) =>
            steps.map((step, i) => note(step, 4, "eighth", { beam: marks[i], stem, voice: id, notations:
                i === 0 ? `<tuplet type="start" ${tuplet}/>` : i === 2 ? "<tuplet type=\"stop\"/>" : "" })).join("");
        const upper: string = voice(["G5", "A5", "G5"], 1, "up", "bracket=\"no\" placement=\"below\" show-number=\"actual\"");
        const { numbers, vfNotes, div } = await render(upper + "<backup><duration>12</duration></backup>" +
            voice(["E4", "F4", "E4"], 2, "down", "bracket=\"no\" show-number=\"none\""));
        expect(numbers).to.have.length(1);
        const lowestUpper: number = Math.max(...vfNotes.map(([note1]) => note1.getYs()[0]));
        const highestLower: number = Math.min(...vfNotes.map(([, note2]) => note2.getYs()[0]));
        expect((numbers[0].top + numbers[0].bottom) / 2).to.be.closeTo((lowestUpper + highestLower) / 2, 0.6);
        // the staff lines behind it are cleared
        const clear: Element[] = Array.from(div.querySelectorAll("rect")).filter(rect => /^#fff(fff)?$/i.test(rect.getAttribute("fill")));
        expect(clear.map(boxOf).some(box => box.top <= numbers[0].top && box.bottom >= numbers[0].bottom)).to.equal(true);
        div.remove();
    });

    it("keeps the number of a chromatic pair clear of the second note's accidental", async (): Promise<void> => {
        const { numbers, vfNotes, div } = await render(
            note("G5", 8, "quarter", { accidental: "natural", stem: "down",
                                       notations: "<tuplet type=\"start\" bracket=\"no\" placement=\"above\" show-number=\"actual\"/>" }) +
            note("G5", 4, "eighth", { accidental: "flat", alter: -1, stem: "down", notations: "<tuplet type=\"stop\"/>" }));
        expect(numbers).to.have.length(1);
        const second: any = vfNotes[1][0];
        const accidental: any = second.getModifiers().find((modifier: any) => modifier.getCategory() === "accidentals");
        const accidentalLeft: number = second.getModifierStartXY(1, accidental.getIndex()).x - accidental.getWidth() + accidental.getXShift();
        expect(numbers[0].right).to.be.lessThan(accidentalLeft);
        expect(numbers[0].bottom).to.be.lessThan(vfNotes[0][0].getYs()[0] - 10);
        div.remove();
    });

    it("lets the numbers of nested tuplets follow the slope of their beam", async (): Promise<void> => {
        const steps: string[] = ["A5", "G5", "F5", "E5", "D5", "C5"];
        const notes: string = steps.map((step, i) => note(step, 2, "16th", {
            beam: i === 0 ? "begin" : i === 5 ? "end" : "continue", ratio: "6:4", notations:
                (i === 0 ? "<tuplet type=\"start\" number=\"1\" bracket=\"no\" show-number=\"none\"/>" : "") +
                (i % 3 === 0 ? "<tuplet type=\"start\" number=\"2\" bracket=\"no\" placement=\"above\" show-number=\"actual\">" +
                    "<tuplet-actual><tuplet-number>3</tuplet-number></tuplet-actual>" +
                    "<tuplet-normal><tuplet-number>2</tuplet-number></tuplet-normal></tuplet>" : "") +
                (i % 3 === 2 ? "<tuplet type=\"stop\" number=\"2\"/>" : "") + (i === 5 ? "<tuplet type=\"stop\" number=\"1\"/>" : ""),
        })).join("");
        const { numbers, vfNotes, div } = await render(notes);
        expect(numbers).to.have.length(2);
        const tips: number[] = [[0, 2], [3, 5]].map(([from, to]) =>
            (vfNotes[from][0].getStemExtents().topY + vfNotes[to][0].getStemExtents().topY) / 2);
        expect(tips[1] - tips[0]).to.be.greaterThan(2);
        numbers.forEach((number, i) => expect(tips[i] - number.bottom).to.be.closeTo(6.5, 0.6));
        div.remove();
    });
});
