import { expect } from "vitest";
import { AccidentalEnum } from "../../../src/Common/DataObjects/Pitch";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { CollectionUtil } from "../../../src/Util/CollectionUtil";
import { TestUtils } from "../../Util/TestUtils";

/**
 * The second part of a measure written as two (implicit="yes" in the XML) doesn't repeat the accidentals that hold on in it
 * (Lahee, Nativity, m3: G sharp before and after a double bar, one sharp printed), unless it starts a system: there it is read by
 * its key signature alone, and gets them again.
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

    /** A sheet whose fifth and sixth measures are one measure written as two, the sixth on a new system in the XML.
     *  With `otherPart`, another part before it, with rests. */
    async function loadSplitMeasure(second: string, first: string, fifths: number = 0,
                                    otherPart: boolean = false): Promise<[OpenSheetMusicDisplay, HTMLElement]> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1400px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        const other: TestMeasure = [n("C", 0, 5, 2).repeat(4), false];
        const measures: TestMeasure[] = [other, other, other, other, [first, false], ["<print new-system=\"yes\"/>" + second, true], other, other];
        await osmd.load("<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\">" +
            "<part-list>" + (otherPart ? "<score-part id=\"P0\"><part-name/></score-part>" : "") +
            "<score-part id=\"P1\"><part-name/></score-part></part-list>" + (otherPart ? "<part id=\"P0\">" +
            measures.map(([, implicit], i) => `<measure number="${i + 1}"${implicit ? " implicit=\"yes\"" : ""}>` +
                (i === 0 ? "<attributes><divisions>2</divisions><time><beats>4</beats><beat-type>4</beat-type></time>" +
                    "<clef><sign>G</sign><line>2</line></clef></attributes>" : "") +
                (i === 5 ? "<print new-system=\"yes\"/>" : "") +
                `<note><rest measure="yes"/><duration>${i === 4 || i === 5 ? 4 : 8}</duration><voice>1</voice></note></measure>`).join("") +
            "</part>" : "") + "<part id=\"P1\">" +
            measures.map(([content, implicit], i) => `<measure number="${i + 1}"${implicit ? " implicit=\"yes\"" : ""}>` +
                (i === 0 ? `<attributes><divisions>2</divisions><key><fifths>${fifths}</fifths></key><time><beats>4</beats>` +
                    "<beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>" : "") +
                `${content}</measure>`).join("") + "</part></score-partwise>");
        return [osmd, div];
    }
    function n(step: string, alter: number, octave: number, duration: number, accidental: string = "", extra: string = ""): string {
        return `<note>${extra}<pitch><step>${step}</step><alter>${alter}</alter><octave>${octave}</octave></pitch>` +
            `${duration ? `<duration>${duration}</duration>` : ""}<voice>1</voice><type>${{ 0: "eighth", 1: "eighth", 2: "quarter" }[duration]}</type>` +
            `${accidental ? `<accidental>${accidental}</accidental>` : ""}</note>`;
    }
    const chord: string = "<chord/>";
    const grace: string = "<grace/>";
    /** Two beats with G#4 D#5 and F#5, and two beats with them again (F#5 as a grace note), and without signs. */
    const firstPart: string = n("G", 1, 4, 2, "sharp") + n("D", 1, 5, 2, "sharp", chord) + n("F", 1, 5, 2, "sharp");
    const secondPart: string = n("C", 0, 5, 1) + n("F", 1, 5, 0, "", grace) + n("G", 1, 4, 1) + n("D", 1, 5, 1, "", chord) + n("G", 1, 4, 2);

    interface Layout {
        /** The number of the first measure of each system. */
        systems: number[];
        /** The accidentals Vexflow draws in the sixth measure, with their left edges, and the right edge of the first note's head (px). */
        accidentals: string[];
        left: number[];
        firstHeadRight: number;
        /** The minimum width, position and width of each measure, and the positions of its notes. */
        measures: number[][];
    }
    function layout(osmd: OpenSheetMusicDisplay): Layout {
        const round: (x: number) => number = (x: number): number => Math.round(x * 100) / 100;
        const measures: GraphicalMeasure[] = osmd.GraphicSheet.MeasureList.map(column => CollectionUtil.last(column));
        const notes: (index: number) => any[] = (index: number): any[] => measures[index].staffEntries
            .flatMap(entry => entry.graphicalVoiceEntries).map((gve: any) => gve.vfStaveNote).filter(vfNote => vfNote);
        const drawn6: any[][] = notes(5).flatMap(vfNote => vfNote.modifiers.filter((m: any) => m.getCategory() === "accidentals")
            .map((m: any) => [m.type, vfNote.getModifierStartXY(m.position, m.getIndex()).x + m.x_shift - m.width]));
        const first: any = notes(5)[0];
        return {
            accidentals: drawn6.map(([type]) => type),
            firstHeadRight: round(first.getAbsoluteX() + first.getGlyphWidth()),
            left: drawn6.map(([, x]) => round(x)),
            measures: measures.map((measure, i) => [
                measure.minimumStaffEntriesWidth, measure.PositionAndShape.AbsolutePosition.x, measure.PositionAndShape.Size.width,
                ...notes(i).map(vfNote => vfNote.getAbsoluteX())].map(round)),
            systems: osmd.GraphicSheet.MusicPages[0].MusicSystems.map(system => system.StaffLines[0].Measures[0].MeasureNumber),
        };
    }
    /** The layouts of one sheet, rendered once for each of `newSystem`: with or without the new system of the XML. */
    async function layouts(newSystem: boolean[], second: string = secondPart, first: string = firstPart, fifths: number = 0): Promise<Layout[]> {
        const [osmd, div]: [OpenSheetMusicDisplay, HTMLElement] = await loadSplitMeasure(second, first, fifths);
        try {
            return newSystem.map((value) => {
                osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = value;
                osmd.render();
                return layout(osmd);
            });
        } finally {
            osmd.clear();
            div.remove();
        }
    }

    it("are drawn again in a second part that starts a system, with room for them", async () => {
        const [[inSystem], [atSystemStart]]: Layout[][] = [await layouts([false]), await layouts([true])];
        expect(inSystem.systems).to.deep.equal([1]);
        expect(inSystem.accidentals).to.deep.equal([]);
        expect(atSystemStart.systems).to.deep.equal([1, 6]);
        expect(atSystemStart.accidentals).to.deep.equal(["#", "#", "#"]); // (once for G sharp)
        expect(Math.min(...atSystemStart.left), "clear of the note before").to.be.greaterThan(atSystemStart.firstHeadRight);
        expect(atSystemStart.measures[5][0], "minimum width").to.be.greaterThan(inSystem.measures[5][0]);
        expect(atSystemStart.measures[4][0], "the first part").to.equal(inSystem.measures[4][0]);
    });

    it("don't push the last note onto the barline at the start of a system", async () => {
        /** Two beats of 16th notes, the first of them a chord with three accidentals. */
        const sixteenths: (alter: number, accidental: string) => string = (alter: number, accidental: string): string =>
            "<attributes><divisions>4</divisions></attributes>" +
            (n("F", 0, 4, 1) + n("G", alter, 4, 1, accidental, chord) + n("B", -alter, 4, 1, accidental ? "flat" : "", chord) +
                n("D", alter, 5, 1, accidental, chord) + n("C", 0, 5, 1).repeat(7)).replace(/eighth/g, "16th") +
            "<attributes><divisions>2</divisions></attributes>";
        for (const [alter, otherPart] of [[0, false], [1, false], [1, true]] as [number, boolean][]) {
            const [osmd, div]: [OpenSheetMusicDisplay, HTMLElement] =
                await loadSplitMeasure(sixteenths(alter, ""), sixteenths(alter, alter ? "sharp" : ""), 0, otherPart);
            try {
                osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
                for (const pageWidth of [1400, 700, 640, 600, 560, 520, 480]) {
                    div.style.width = `${pageWidth}px`;
                    osmd.render();
                    const { accidentals, measures, systems } = layout(osmd);
                    const message: string = `${accidentals.length} accidentals, width ${pageWidth}, systems ${systems}`;
                    expect(systems, message).to.include(6);
                    expect(accidentals.length, message).to.equal(alter ? 3 : 0);
                    const [, x, width, ...notes]: number[] = measures[5];
                    expect((x + width) * 10 - notes[notes.length - 1] - 12, message + ": from the last head to the barline").to.be.greaterThan(2);
                }
            } finally {
                osmd.clear();
                div.remove();
            }
        }
    });

    it("are the same with renderAsync()", async () => {
        for (const newSystem of [false, true]) {
            const [osmd, div]: [OpenSheetMusicDisplay, HTMLElement] = await loadSplitMeasure(secondPart, firstPart);
            try {
                osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = newSystem;
                await osmd.renderAsync();
                expect(layout(osmd)).to.deep.equal((await layouts([newSystem]))[0]);
            } finally {
                osmd.clear();
                div.remove();
            }
        }
    });

    it("aren't drawn there for a note of the key signature", async () => {
        // back to the key's E flat after an E natural in the first part (Fischer, Hankey, m18)
        const [atSystemStart]: Layout[] = await layouts([true], n("E", -1, 5, 2) + n("E", -1, 5, 2),
                                                        n("E", 0, 5, 2, "natural") + n("E", 0, 5, 2), -4);
        expect(atSystemStart.systems).to.deep.equal([1, 6]);
        expect(atSystemStart.accidentals).to.deep.equal([]);
    });

    it("change when the sheet is laid out again and the second part goes to another system or back", async () => {
        const [[inSystem], [atSystemStart]]: Layout[][] = [await layouts([false]), await layouts([true])];
        const again: Layout[] = await layouts([false, true, false, true, true, false]);
        expect(again.map(({ accidentals }) => accidentals.length)).to.deep.equal([0, 3, 0, 3, 3, 0]);
        again.forEach((result, i) => {
            expect(result, `render ${i + 1}`).to.deep.equal([1, 3, 4].includes(i) ? atSystemStart : inSystem);
        });
    });

    it("change with the width of the page", async () => {
        const [osmd, div]: [OpenSheetMusicDisplay, HTMLElement] = await loadSplitMeasure(secondPart, firstPart);
        try {
            const seen: Set<boolean> = new Set<boolean>();
            for (const width of [1400, 700, 660, 620, 580, 540, 500, 460, 420, 1400, 500, 700]) {
                div.style.width = `${width}px`;
                osmd.render();
                const { accidentals, systems } = layout(osmd);
                expect(accidentals.length, `width ${width}, systems ${systems}`).to.equal(systems.includes(6) ? 3 : 0);
                seen.add(systems.includes(6));
            }
            expect(seen.size, "the measure started a system at some widths, and not at others").to.equal(2);
        } finally {
            osmd.clear();
            div.remove();
        }
    });
});
