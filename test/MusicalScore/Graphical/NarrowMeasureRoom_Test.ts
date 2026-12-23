import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { AbstractGraphicalExpression } from "../../../src/MusicalScore/Graphical/AbstractGraphicalExpression";
import { BoundingBox } from "../../../src/MusicalScore/Graphical/BoundingBox";
import { GraphicalContinuousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalContinuousDynamicExpression";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { GraphicalUnknownExpression } from "../../../src/MusicalScore/Graphical/GraphicalUnknownExpression";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Room in narrow measures (Kern, Ol' Man River):
 * - a wedge from the last note to the end of the measure gets the room it lacks for WedgeMinReservedLength added to the measure
 *   (m40 "fp >"), but not until it has that length: that widened a measure with a short last note more than twice;
 * - the last measure of a system is as wide as its words, which ran left over the barline before it (m9 "Con sentimento");
 * - a half note chord around a shorter note of the other voice stands beside it (m32: the stem-down quarter A3 between the
 *   stem-up half notes F3 and D4 looked like a note of their chord).
 * The first two are the same as osmd-dart test/narrow_measure_room_test.dart.
 */
describe("Room in narrow measures", () => {
    const attributes: string = "<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time>" +
        "<clef><sign>G</sign><line>2</line></clef></attributes>";
    const note: (pitch: string, duration: number, type: string, voice?: number, extra?: string, chord?: boolean) => string =
        (pitch, duration, type, voice = 1, extra = "", chord = false) => `<note>${chord ? "<chord/>" : ""}<pitch><step>${pitch[0]}</step>` +
            `<octave>${pitch[1]}</octave></pitch><duration>${duration}</duration><voice>${voice}</voice><type>${type}</type>${extra}</note>`;
    const chordOf: () => string = () => note("C4", 1, "quarter") + note("E4", 1, "quarter", 1, "", true) + note("G4", 1, "quarter", 1, "", true);
    const direction: (content: string, placement?: string) => string = (content, placement = "below") =>
        `<direction placement="${placement}"><direction-type>${content}</direction-type></direction>`;

    async function render(measures: string[], width: number): Promise<OpenSheetMusicDisplay> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = `${width}px`;
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load("<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\"><part-list><score-part id=\"P\">" +
            "<part-name>X</part-name></score-part></part-list><part id=\"P\">" + measures.map((measure, index) =>
            `<measure number="${index + 1}">${index === 0 ? attributes : ""}${measure}</measure>`).join("") + "</part></score-partwise>");
        osmd.render();
        return osmd;
    }

    it("gives a wedge to the end of the measure the room it lacks", async () => {
        for (const dynamics of ["", direction("<dynamics><fp/></dynamics>")]) {
            const osmd: OpenSheetMusicDisplay = await render([chordOf().repeat(4), chordOf().repeat(3) + dynamics +
                direction("<wedge type=\"crescendo\" number=\"1\"/>") + chordOf() + direction("<wedge type=\"stop\" number=\"1\"/>")], 1200);
            const widths: number[] = osmd.GraphicSheet.MeasureList.map(column => column[0].minimumStaffEntriesWidth);
            expect(widths[1] - widths[0]).to.be.greaterThan(1.5);
            expect(widths[1] - widths[0]).to.be.lessThan(8);
            // drawn to the end of the measure, also over the piece's last note
            const staffLine: StaffLine = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0];
            const wedge: GraphicalContinuousDynamicExpression = staffLine.AbstractExpressions
                .find(expression => expression instanceof GraphicalContinuousDynamicExpression) as GraphicalContinuousDynamicExpression;
            const last: BoundingBox = staffLine.Measures[1].PositionAndShape;
            expect(Math.max(...wedge.Lines.flatMap(line => [line.Start.x, line.End.x]))).to.be.closeTo(
                last.RelativePosition.x + last.Size.width - osmd.EngravingRules.WedgeHorizontalMargin, 0.1);
        }
    });

    it("makes the last measure of a system as wide as its words", async () => {
        const text: string = "Con sentimento";
        const busy: string = chordOf().repeat(4);
        let checked: number = 0;
        // every width at which the measure with the words ends the first system
        for (let width: number = 500; width <= 1100; width += 40) {
            const osmd: OpenSheetMusicDisplay = await render(
                [busy, busy, direction(`<words>${text}</words>`, "above") + note("C5", 4, "whole"), busy, busy, busy], width);
            const staffLine: StaffLine = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0];
            if (staffLine.Measures.length !== 3) {
                continue;
            }
            // no room for the words: the other measures keep their minimum width
            const fixed: number = staffLine.Measures.slice(0, 2).reduce((sum, m) =>
                sum + m.beginInstructionsWidth + m.minimumStaffEntriesWidth + m.endInstructionsWidth, 0);
            if (staffLine.PositionAndShape.Size.width - fixed <
                osmd.GraphicSheet.GetCalculator.lastMeasureWordsWidth([staffLine.Measures[2]]) + 0.1) {
                continue;
            }
            checked++;
            const label: BoundingBox = (staffLine.AbstractExpressions.find((e: AbstractGraphicalExpression) =>
                e instanceof GraphicalUnknownExpression && e.Label.Label.text === text) as GraphicalUnknownExpression).Label.PositionAndShape;
            const last: BoundingBox = staffLine.Measures[2].PositionAndShape;
            const end: number = last.RelativePosition.x + last.Size.width;
            expect(label.RelativePosition.x + label.BorderLeft, `width ${width}`).to.be.at.least(last.RelativePosition.x - 0.01);
            expect(label.RelativePosition.x + label.BorderRight, `width ${width}`).to.be.at.most(end);
            expect(end, "the system keeps its width").to.be.closeTo(staffLine.PositionAndShape.Size.width, 0.01);
            for (const other of staffLine.Measures.slice(0, 2) as GraphicalMeasure[]) {
                expect(other.PositionAndShape.Size.width).to.be.at.least(
                    other.beginInstructionsWidth + other.minimumStaffEntriesWidth + other.endInstructionsWidth - 0.01);
            }
        }
        expect(checked).to.be.greaterThan(0);
    });

    it("moves a stem-up half note chord right of the stem-down quarter between its heads", async () => {
        const up: string = "<stem>up</stem>";
        const down: string = "<stem>down</stem>";
        const osmd: OpenSheetMusicDisplay = await render([
            note("D4", 2, "half", 1, up) + note("B4", 2, "half", 1, up, true) + // F4 between them, without a second
            note("D4", 2, "half", 1, up) + note("B4", 2, "half", 1, up, true) + // B4 in both voices
            "<backup><duration>4</duration></backup>" +
            note("F4", 1, "quarter", 2, down) + note("F4", 1, "quarter", 2, down) +
            note("B4", 1, "quarter", 2, down) + note("F4", 1, "quarter", 2, down),
            // a half note between the heads of a whole note chord (Schumann, Die beiden Grenadiere m78)
            note("D4", 2, "half", 1, up) + note("F4", 2, "half", 1, up) +
            "<backup><duration>4</duration></backup>" + note("B3", 4, "whole", 2) + note("G4", 4, "whole", 2, "", true)], 900);
        const notes: (timestamp: number, measure?: number) => any[] = (timestamp, measure = 0) =>
            osmd.GraphicSheet.MeasureList[measure][0].staffEntries
            .find(entry => entry.relInMeasureTimestamp.RealValue === timestamp).graphicalVoiceEntries
            .map(entry => (entry as VexFlowVoiceEntry).vfStaveNote);
        const [half, quarter] = notes(0);
        expect(quarter.getXShift()).to.equal(0);
        expect(half.getXShift()).to.be.at.least(quarter.getGlyphWidth());
        for (const shared of notes(0.5)) {
            expect(shared.getXShift(), "a head in both voices").to.equal(0);
        }
        for (const inColumn of notes(0, 1)) {
            expect(inColumn.getXShift(), "a whole note chord").to.equal(0);
        }
    });
});
