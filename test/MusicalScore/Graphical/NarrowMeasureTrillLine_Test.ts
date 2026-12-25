import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVibratoBracket } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVibratoBracket";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/**
 * A trill before a Nachschlag keeps the room of its wavy line in a narrow measure: the grace notes have no ticks and got no
 * share of the leftover width, so they stood right after the trill mark and the line was left out (Bruch, Kol Nidrei, cello
 * m46). As the osmd-dart test/narrow_measure_note_room_test.dart.
 *
 * m1: eighth triplet, two eighths, a half with a trill line of its own and a Nachschlag. m2: the same on a whole.
 */
describe("Trill line in a narrow measure", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "400px"; // m1 in a system of its own, squeezed
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_narrow_measure_note_room.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    function notes(measureIndex: number): any[] {
        return osmd.GraphicSheet.MeasureList[measureIndex][0].staffEntries.flatMap(
            entry => entry.graphicalVoiceEntries.map(gve => (gve as VexFlowVoiceEntry).vfStaveNote));
    }

    it("has room for the line between the trill mark and the grace notes", () => {
        const lines: VexFlowVibratoBracket[] = osmd.GraphicSheet.MusicPages[0].MusicSystems.flatMap(system =>
            (system.StaffLines as StaffLine[]).flatMap(staffLine => staffLine.WavyLines as VexFlowVibratoBracket[]));
        expect(lines.map(line => line.noRoom)).to.deep.equal([false, false]);
        for (const [measureIndex, trillIndex] of [[0, 5], [1, 0]]) {
            const trill: any = notes(measureIndex)[trillIndex];
            const next: any = notes(measureIndex)[trillIndex + 1];
            expect(next.getAbsoluteX() - next.getMetrics().modLeftPx - trill.getAbsoluteX(), `m${measureIndex + 1}`)
                .to.be.greaterThan(20 + 12 + 5); // trill mark, a wave and a half, the space before the grace notes
        }
    });

    it("keeps the other notes apart and the last one before the barline", () => {
        for (const measureIndex of [0, 1]) {
            const measure: any[] = notes(measureIndex);
            for (let i: number = 1; i < measure.length; i++) {
                expect(measure[i].getAbsoluteX() - measure[i - 1].getAbsoluteX(), `m${measureIndex + 1} ${i}`)
                    .to.be.greaterThan(measure[i - 1].getMetrics().notePx ?? 10);
            }
            const stave: any = (osmd.GraphicSheet.MeasureList[measureIndex][0] as VexFlowMeasure).getVFStave();
            expect(measure[measure.length - 1].getNoteHeadEndX()).to.be.lessThan(stave.getX() + stave.getWidth() - 2);
        }
    });
});
