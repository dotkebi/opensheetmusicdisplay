import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { TestUtils } from "../../../Util/TestUtils";

/**
 * A long beam rises or falls no more than its outer stem tips, or two staff spaces (VexFlowPatch beam.js calculateSlope()).
 * Wolf, Fussreise m7, left hand of the full score, stems up: a bass note under three higher ones. Vexflow's search leaves the
 * first note's stem out of its cost and counts a slope the same over any length: in a wide measure the beam rose across the
 * whole staff to spare the higher notes' stems, 10 spaces where the outer tips are 2 apart.
 * Same as vexflow-dart tests/beam_slope_rise_limit_test.dart.
 */
describe("Slope of a long beam", () => {
    const rise: (pitches: [string, number][], width: number) => Promise<[number, number]> = async (pitches, width) => {
        const notes: string = pitches.map(([step, octave], i) =>
            `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch><duration>1</duration><voice>1</voice><type>eighth</type>
<stem>up</stem><beam number="1">${i === 0 ? "begin" : i === pitches.length - 1 ? "end" : "continue"}</beam></note>`).join("");
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = `${width}px`;
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg", stretchLastSystemLine: true });
        await osmd.load(`<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>X</part-name></score-part></part-list>
<part id="P1"><measure number="1">
<attributes><divisions>2</divisions><time><beats>2</beats><beat-type>4</beat-type></time><clef><sign>F</sign><line>4</line></clef></attributes>
${notes}</measure></part></score-partwise>`);
        osmd.render();
        const first: any = (osmd.GraphicSheet.MeasureList[0][0].staffEntries[0].graphicalVoiceEntries[0] as VexFlowVoiceEntry).vfStaveNote;
        const beam: any = first.beam;
        const length: number = beam.getNotes()[pitches.length - 1].getStemX() - first.getStemX();
        return [Math.abs(beam.slope) * length, length];
    };

    it("is limited to two spaces where the outer notes are close", async () => {
        for (const width of [400, 700, 1000]) {
            const [height, length] = await rise([["F", 2], ["A", 3], ["C", 4], ["A", 2]], width);
            expect(length).to.be.greaterThan(80);
            expect(height, `width ${width}`).to.be.at.most(20 + 1e-6);
        }
    });

    it("still follows outer notes further apart", async () => {
        const [height, ] = await rise([["F", 2], ["C", 3], ["G", 3], ["D", 4]], 700);
        expect(height).to.be.greaterThan(20);
    });
});
