import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalLabel } from "../../../src/MusicalScore/Graphical/GraphicalLabel";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { Fraction } from "../../../src/Common/DataObjects/Fraction";

/**
 * Tempo words at a time only another instrument of the system has a note (or rest) at are drawn there
 * (MusicSheetCalculator.otherStaffSameTimeX()). Same fixture and checks as osmd-dart
 * test/tempo_words_other_instrument_time_test.dart. Other words keep to the staves of their instrument
 * (WordsAnchorOtherStaffSameTime_Test.ts).
 *
 * Fixture test_tempo_words_other_instrument_time.musicxml (synthetic, voice and piano, 3/4): the piano holds a dotted half in
 * each measure and has tempo words below its right hand, written with an offset to the second half of the second beat: m1
 * "rall.", where the voice has its second note (Sullivan, Oh, Is There Not One Maiden Breast, full score m54: the "rall." stood
 * under the voice's third note); m3 "rit.", where the voice has a rest.
 */
describe("Tempo words at a time of another instrument's note", () => {
    it("start at that note", async () => {
        const container: HTMLElement = TestUtils.getDivElement(document);
        container.style.width = "1400px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        try {
            await osmd.load(TestUtils.getScore("test_tempo_words_other_instrument_time.musicxml"));
            osmd.render();
            const measures: GraphicalMeasure[][] = osmd.GraphicSheet.MeasureList;
            for (const [text, number] of [["rall.", 1], ["rit.", 3]] as [string, number][]) {
                const labels: GraphicalLabel[] = measures[number - 1][1].ParentStaffLine.AbstractExpressions
                    .map(e => ((e as any).Label ?? (e as any).GraphicalLabel) as GraphicalLabel)
                    .filter(l => l?.Label?.text === text);
                expect(labels.length, `${text} m${number}`).to.equal(1);
                const voiceX: number = measures[number - 1][0].staffEntries
                    .find(se => se.relInMeasureTimestamp.Equals(new Fraction(3, 8))).PositionAndShape.AbsolutePosition.x;
                expect(labels[0].PositionAndShape.AbsolutePosition.x + labels[0].PositionAndShape.BorderLeft, `${text} m${number}`)
                    .to.be.closeTo(voiceX, 1e-6);
            }
        } finally {
            osmd.clear();
            container.remove();
        }
    });
});
