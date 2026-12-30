import { expect } from "vitest";
import { IXmlElement } from "../../../src/Common/FileIO/Xml";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { GraphicalMusicSheet } from "../../../src/MusicalScore/Graphical/GraphicalMusicSheet";
import { BoundingBox } from "../../../src/MusicalScore/Graphical/BoundingBox";
import { MusicSheet } from "../../../src/MusicalScore/MusicSheet";
import { MusicSheetReader } from "../../../src/MusicalScore/ScoreIO/MusicSheetReader";
import { VexFlowMusicSheetCalculator } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMusicSheetCalculator";
import { TestUtils } from "../../Util/TestUtils";

/**
 * The <offset> of a <harmony>. Measure 1: G and D7 (3 1/2 beats into the measure) over a whole note; 2: E7 on beat 3; 3: an offset out
 * of the measure; 4: C read at beat 3 with an offset of -1 quarter; 5: Gdim on beat 4, with no
 * note there, over a half note on beat 3. Same as osmd-dart's chord_symbol_offset_test.
 */
describe("Chord symbols with an offset", () => {
    const reader: MusicSheetReader = new MusicSheetReader();
    const score: IXmlElement = new IXmlElement(TestUtils.getPartWiseElement(TestUtils.getScore("test_harmony_offset.musicxml")));
    const sheet: MusicSheet = reader.createMusicSheet(score, "test");
    const graphic: GraphicalMusicSheet = new GraphicalMusicSheet(sheet, new VexFlowMusicSheetCalculator(reader.rules));
    graphic.reCalculate();

    it("are at their position plus the offset", () => {
        const times: number[][] = sheet.SourceMeasures.map(measure => measure.VerticalSourceStaffEntryContainers
            .filter(container => container.StaffEntries[0]?.ChordContainers.length > 0).map(container => container.Timestamp.RealValue));
        expect(times).toEqual([[0, 0.625], [0.5], [0], [0.25], [0, 0.75]]);
    });

    it("are drawn over the other instrument's note at that time", () => {
        const xOf: (box: BoundingBox, end: BoundingBox) => number = (box, end) =>
            !box || box === end ? 0 : box.RelativePosition.x + xOf(box.Parent, end);
        for (const [measureIndex, time] of [[0, 0.625], [1, 0.5], [3, 0.25]]) {
            const [voice, piano] = graphic.MeasureList[measureIndex];
            const chord: BoundingBox = voice.staffEntries.find(entry => entry.relInMeasureTimestamp.RealValue === time)
                .graphicalChordContainers[0].PositionAndShape;
            const note: BoundingBox = piano.staffEntries.find(entry => entry.relInMeasureTimestamp.RealValue === time).PositionAndShape;
            expect(Math.abs(xOf(chord, voice.PositionAndShape) - xOf(note, piano.PositionAndShape)), `measure ${measureIndex + 1}`)
                .toBeLessThan(1);
        }
    });

    it("stand after the note before them, within the measure, next to the chord symbol before", () => {
        const measure: GraphicalMeasure = graphic.MeasureList[4][0];
        const [first, second] = measure.staffEntries.flatMap(entry => entry.graphicalChordContainers);
        const x: number = second.PositionAndShape.RelativePosition.x;
        expect(second.PositionAndShape.Parent.DataObject).toBe(measure);
        expect(x).toBeGreaterThanOrEqual(measure.staffEntries[3].PositionAndShape.RelativePosition.x);
        expect(x + second.PositionAndShape.Size.width).toBeLessThanOrEqual(measure.PositionAndShape.Size.width);
        expect(second.GraphicalLabel.PositionAndShape.RelativePosition.y).toBeCloseTo(first.GraphicalLabel.PositionAndShape.RelativePosition.y, 5);
    });

    it("do not end the extend line of a syllable held under them", () => {
        const voice: GraphicalMeasure = graphic.MeasureList[1][0];
        expect(voice.ParentStaffLine.LyricLines[0].End.x).toBeGreaterThan(voice.PositionAndShape.RelativePosition.x);
    });
});
