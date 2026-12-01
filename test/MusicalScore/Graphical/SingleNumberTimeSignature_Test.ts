import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { RhythmInstruction, RhythmSymbolEnum } from "../../../src/MusicalScore/VoiceData/Instructions/RhythmInstruction";

/**
 * test_time_signature_single_number.musicxml: measure 1 has <time symbol="single-number"> 2/2, measure 2 a normal 3/4.
 * The single-number time signature draws only its numerator, centered on the staff's middle line, and keeps its 2/2 duration.
 */
describe("Single-number time signatures", () => {
    it("draws only the numerator, centered on the staff, and keeps the duration", async () => {
        const container: HTMLElement = TestUtils.getDivElement(document);
        container.style.width = "1000px"; // one system
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(container);
        try {
            await osmd.load(TestUtils.getScore("test_time_signature_single_number.musicxml"));
            osmd.render();
            const rhythms: RhythmInstruction[] = osmd.Sheet.SourceMeasures.map(measure =>
                measure.FirstInstructionsStaffEntries[0].Instructions.find(instruction => instruction instanceof RhythmInstruction) as RhythmInstruction);
            expect(rhythms.map(rhythm => rhythm.SymbolEnum)).to.deep.equal([RhythmSymbolEnum.SINGLE_NUMBER, RhythmSymbolEnum.NONE]);
            expect(osmd.Sheet.SourceMeasures.map(measure => measure.Duration.RealValue)).to.deep.equal([1, 3 / 4]);

            // [measure group id, number of glyphs, vertical center of the glyphs minus the staff's middle line]
            const drawn: [string, number, number][] = Array.from(container.querySelectorAll(".vf-timesignature")).map(time => {
                const measure: Element = time.closest(".vf-measure");
                const staff: SVGGraphicsElement = measure.querySelector(".vf-stave") as SVGGraphicsElement;
                const staffBox: DOMRect = staff.getBBox();
                const timeBox: DOMRect = (time as SVGGraphicsElement).getBBox();
                const offset: number = (timeBox.y + timeBox.height / 2) - (staffBox.y + staffBox.height / 2);
                return [measure.id, time.querySelectorAll("path").length, offset];
            });
            expect(drawn.map(([id, glyphs]) => [id, glyphs])).to.deep.equal([["osmd-m0-0", 1], ["osmd-m1-0", 2]]);
            const staffSpace: number = 10 * osmd.zoom;
            for (const [id, , offset] of drawn) {
                expect(Math.abs(offset), id).to.be.lessThan(staffSpace / 4);
            }
            // the lone "2" is one row high: about half the height of the two-row 3/4
            const heights: number[] = Array.from(container.querySelectorAll(".vf-timesignature"))
                .map(time => (time as SVGGraphicsElement).getBBox().height);
            expect(heights[0]).to.be.lessThan(heights[1] * 0.6);
        } finally {
            osmd.clear();
            container.remove();
        }
    });
});
