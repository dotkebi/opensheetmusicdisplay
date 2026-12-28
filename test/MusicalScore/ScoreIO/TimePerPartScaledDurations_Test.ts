import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/**
 * A viola in 4/4 whose durations are written 3/2 as long, to fill the piano's 12/8 measures (Vieuxtemps, Élégie Op. 30
 * m89-109). Its triplet eighths have the duration of their type, but are already reduced.
 * Same as osmd-dart test/time_per_part_scaled_durations_test.dart.
 */
describe("Durations scaled to another part's time signature", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_time_per_part_scaled_durations.musicxml"));
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    it("does not reduce already reduced triplets again", () => {
        const lengths: (measure: number) => number[] = measure =>
            osmd.Sheet.SourceMeasures[measure].VerticalSourceStaffEntryContainers.flatMap(verticalContainer =>
                (verticalContainer.StaffEntries[0]?.VoiceEntries ?? []).map(entry => entry.Notes[0].Length.RealValue));
        expect(lengths(0)).to.deep.equal([1.125, 0.28125, 0.09375]);
        expect(lengths(1)).to.deep.equal([0.1875, 0.1875, 0.375, ...Array(6).fill(0.125)]);
        // a measure of triplets only follows the measure before it
        expect(lengths(2)).to.deep.equal(Array(12).fill(0.125));
        expect(osmd.Sheet.SourceMeasures.map(measure => measure.Duration.RealValue)).to.deep.equal([1.5, 1.5, 1.5]);
    });

    it("keeps the written beam of the dotted eighth and sixteenth", () => {
        osmd.render();
        const viola: VexFlowMeasure = osmd.GraphicSheet.MeasureList[0][0] as VexFlowMeasure;
        const notes: any[] = viola.staffEntries.flatMap(entry => entry.graphicalVoiceEntries)
            .map(entry => (entry as VexFlowVoiceEntry).vfStaveNote);
        expect(notes[1].beam).to.be.an("object");
        expect(notes[1].beam).to.equal(notes[2].beam);
        expect(notes.map(note => note.duration)).to.deep.equal(["h", "8", "16"]);
    });
});
