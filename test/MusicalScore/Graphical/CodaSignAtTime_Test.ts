import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { RepetitionInstruction, RepetitionInstructionEnum } from "../../../src/MusicalScore/VoiceData/Instructions/RepetitionInstruction";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { GraphicalLabel } from "../../../src/MusicalScore/Graphical/GraphicalLabel";
import Vex from "vexflow";
import VF = Vex.Flow;

/**
 * A <coda/> without words is a sign at its time, like a segno: at the end of a measure with offset 2/4 and at the start of the coda.
 * It was drawn as the word "Coda" and the sign (VexFlow's CODA_LEFT) at the start of each measure, with words the score doesn't have.
 * Measures numbered "1a", "2a" print their letter.
 *
 * Sample: 2/4, measures "1", "1a" (coda at offset 48 of 24 divisions = after the last note), "2a", "5" (coda at offset 0).
 */
describe("A bare coda sign at its time", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_coda_sign_offset_measure_suffix.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    function codas(): RepetitionInstruction[] {
        return osmd.Sheet.SourceMeasures.flatMap(m => [...m.FirstRepetitionInstructions, ...m.LastRepetitionInstructions])
            .filter(i => i.type === RepetitionInstructionEnum.Coda);
    }

    it("keeps the time of each sign", () => {
        const placements: string[] = codas().map(i =>
            `${i.measureIndex}:${i.Words}:` + i.SymbolPlacements.map(p => `${p.staff.idInMusicSheet}@${p.timestamp.toString()}`).join("+"));
        expect(placements).to.deep.equal(["1:undefined:0@1/2", "3:undefined:0@0/1"]);
    });

    it("draws only the sign, after the last note of 1a and at the start of 5", () => {
        const end: GraphicalMeasure = osmd.GraphicSheet.MeasureList[1][0];
        const endSigns: any[] = (end as any).vfRepetitionWords;
        expect(endSigns.length).to.equal(1);
        expect(endSigns[0].symbol_type).to.equal(VF.Repetition.type.SEGNO_LEFT);
        const lastNoteX: number = end.staffEntries[end.staffEntries.length - 1].PositionAndShape.RelativePosition.x;
        expect(endSigns[0].anchorX).to.be.greaterThan(lastNoteX);

        const start: GraphicalMeasure = osmd.GraphicSheet.MeasureList[3][0];
        const startSigns: any[] = (start as any).vfRepetitionWords;
        expect(startSigns.length).to.equal(1);
        expect(startSigns[0].symbol_type).to.equal(VF.Repetition.type.SEGNO_LEFT);
        const firstNoteX: number = start.staffEntries[0].PositionAndShape.RelativePosition.x;
        expect(startSigns[0].anchorX).to.be.lessThan(firstNoteX + 0.5);

        expect(container.textContent).not.to.contain("Coda");
    });

    it("prints lettered measure numbers as written", () => {
        const labels: string[] = osmd.GraphicSheet.MusicPages
            .flatMap(page => page.MusicSystems)
            .flatMap(system => system.MeasureNumberLabels)
            .map((label: GraphicalLabel) => label.Label.text);
        expect(labels.length).to.be.greaterThan(0);
        expect(labels.filter(text => !["1", "1a", "2a", "5"].includes(text))).to.deep.equal([]);
        expect(labels.some(text => text.endsWith("a")), labels.join(",")).to.equal(true);
    });
});
