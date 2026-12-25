import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { StaffLine } from "../../../../src/MusicalScore/Graphical/StaffLine";
import { VexFlowOctaveShift } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowOctaveShift";
import { VexFlowVibratoBracket } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowVibratoBracket";
import { TestUtils } from "../../../Util/TestUtils";
import { VexFlowMusicSheetCalculator } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowMusicSheetCalculator";
import Vex from "vexflow";

/** Measures with a trill with its wavy line under an 8va, on a quarter in front of a grace note. */
function score(measures: number): string {
    const attributes: string = "<attributes><divisions>2</divisions><time><beats>2</beats><beat-type>4</beat-type></time>" +
        "<clef><sign>G</sign><line>2</line></clef></attributes>";
    const octave: (type: string) => string = type => "<direction placement=\"above\"><direction-type>" +
        `<octave-shift type="${type}" size="8" number="1"/></direction-type></direction>`;
    const f6: string = "<pitch><step>F</step><octave>6</octave></pitch>";
    const music: string = `${octave("down")}<note>${f6}<duration>2</duration><voice>1</voice><type>quarter</type><notations><ornaments>` +
        "<trill-mark placement=\"above\"/><wavy-line type=\"start\" number=\"1\" placement=\"above\"/><wavy-line type=\"stop\" number=\"1\"/>" +
        "</ornaments></notations></note><note><grace slash=\"yes\"/><pitch><step>E</step><alter>1</alter><octave>6</octave></pitch>" +
        "<voice>1</voice><type>eighth</type><accidental>sharp</accidental></note>" +
        `<note>${f6}<duration>1</duration><voice>1</voice><type>eighth</type></note>${octave("stop")}` +
        "<note><rest/><duration>1</duration><voice>1</voice><type>eighth</type></note>";
    return "<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name>Piano</part-name></score-part></part-list>" +
        `<part id="P1">${Array.from({ length: measures }, (_, i) =>
            `<measure number="${i + 1}">${i === 0 ? attributes : ""}${music}</measure>`).join("")}</part></score-partwise>`;
}

/**
 * A trill with its wavy line under an 8va, and in front of a grace note (Herbert, Art Is Calling for Me, piano m38): the trill
 * mark and its line go closer to the notes than the octave sign (Gould, Behind Bars, p. 29), and the line goes on over the grace
 * note where there is no room in front of it. Same as osmd-dart test/wavy_line_before_octave_test.dart.
 */
describe("Trill's wavy line under an 8va", () => {
    async function render(measures: number, width: number, asynchronous: boolean): Promise<StaffLine[]> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = `${width}px`;
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(score(measures));
        if (asynchronous) {
            await osmd.renderAsync();
        } else {
            osmd.render();
        }
        return osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems).flatMap(system => system.StaffLines);
    }

    for (const asynchronous of [false, true]) {
        it(`is under the octave sign (${asynchronous ? "renderAsync" : "render"})`, async () => {
            const lines: StaffLine[] = await render(2, 900, asynchronous);
            const wavy: number[] = lines.flatMap(line => line.WavyLines as VexFlowVibratoBracket[])
                .map(line => line.startNote.getStave().getYForTopText(line.line));
            const octaves: number[] = lines.flatMap(line => line.OctaveShifts as VexFlowOctaveShift[])
                .map(shift => shift.startNote.getStave().getYForTopText((shift.getTextBracket() as any).line));
            expect(wavy.length).to.equal(2);
            expect(octaves.length).to.equal(2);
            octaves.forEach((y, i) => expect(y, `8va ${octaves}, wavy lines ${wavy}`).to.be.lessThan(wavy[i]));
        });
    }

    /** Renders 9 measures at several widths and checks each line; how many go over the grace note, and how many stop before it. */
    async function countLines(): Promise<{ over: number, inFront: number }> {
        const patch: any = Vex.Flow.VibratoBracket;
        let over: number = 0;
        let inFront: number = 0;
        for (const width of [400, 500, 600, 700, 800, 900, 1000, 1100]) {
            for (const line of (await render(9, width, false)).flatMap(staffLine => staffLine.WavyLines as VexFlowVibratoBracket[])) {
                const span: { start_x: number, stop_x: number } = (line.getVibratoBracket() as any).getSpan();
                const next: any = line.nextVfVoiceEntry.vfStaveNote;
                const beforeGrace: number = patch.stopBeforeNextNoteX(next, false);
                const where: string = `width ${width}, ${span.start_x}..${span.stop_x}, grace note ${beforeGrace}, note ${next.getAbsoluteX()}`;
                expect(line.noRoom, where).to.equal(false);
                expect(span.stop_x - span.start_x, where).to.be.greaterThanOrEqual(patch.MINIMUM_WIDTH);
                if (line.overNextGraceNotes) {
                    over++;
                    expect(span.stop_x, where).to.be.greaterThan(beforeGrace + 5);
                    expect(span.stop_x, where).to.be.lessThan(next.getAbsoluteX());
                } else {
                    inFront++;
                    expect(span.stop_x, where).to.be.closeTo(beforeGrace, 0.01);
                }
            }
        }
        return { over, inFront };
    }

    it("stops in front of the grace note, which leaves it the room", async () => {
        const lines: { over: number, inFront: number } = await countLines();
        expect(lines.over).to.equal(0);
        expect(lines.inFront).to.be.greaterThan(0);
    });

    it("goes over the grace note only without room in front of it", async () => {
        const calculator: any = VexFlowMusicSheetCalculator;
        const room: number = calculator.trillLineRoomPx;
        calculator.trillLineRoomPx = 0; // as in a measure that can't give the line its room
        try {
            const lines: { over: number, inFront: number } = await countLines();
            expect(lines.over).to.be.greaterThan(0);
            expect(lines.inFront).to.be.greaterThan(0);
        } finally {
            calculator.trillLineRoomPx = room;
        }
    });
});
