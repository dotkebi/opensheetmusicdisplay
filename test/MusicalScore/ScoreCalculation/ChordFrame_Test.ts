import { expect } from "vitest";
import { IXmlElement } from "../../../src/Common/FileIO/Xml";
import { ChordFrame, ChordFrameBarre } from "../../../src/MusicalScore/VoiceData/ChordFrame";
import { ChordSymbolContainer } from "../../../src/MusicalScore/VoiceData/ChordSymbolContainer";
import { GraphicalChordFrameLabel } from "../../../src/MusicalScore/Graphical/GraphicalChordFrameLabel";
import { GraphicalChordSymbolContainer } from "../../../src/MusicalScore/Graphical/GraphicalChordSymbolContainer";
import { GraphicalMusicSheet } from "../../../src/MusicalScore/Graphical/GraphicalMusicSheet";
import { BoundingBox } from "../../../src/MusicalScore/Graphical/BoundingBox";
import { MusicSheet } from "../../../src/MusicalScore/MusicSheet";
import { MusicSheetReader } from "../../../src/MusicalScore/ScoreIO/MusicSheetReader";
import { VexFlowMusicSheetCalculator } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMusicSheetCalculator";
import { TransposeCalculator } from "../../../src/Plugins/Transpose/TransposeCalculator";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Fretboard diagrams (<frame> of a <harmony>). Measure 1: a diagram with a barre over each of two half notes and one of open
 * strings with the words "(open)" between them; 2: C with a diagram from the 5th fret and an unplayed string, D whose diagram isn't
 * printed; 3: like 1, the third diagram after the second note. Same as osmd-dart's chord_frame_test.
 */
describe("Fretboard diagrams of chord symbols", () => {
    function calculate(transpose: number = 0): GraphicalMusicSheet {
        const reader: MusicSheetReader = new MusicSheetReader();
        const score: IXmlElement = new IXmlElement(TestUtils.getPartWiseElement(TestUtils.getScore("test_chord_frames.musicxml")));
        const sheet: MusicSheet = reader.createMusicSheet(score, "test");
        const calculator: VexFlowMusicSheetCalculator = new VexFlowMusicSheetCalculator(reader.rules);
        reader.rules.TransposeCalculator = new TransposeCalculator();
        sheet.Transpose = transpose;
        const graphic: GraphicalMusicSheet = new GraphicalMusicSheet(sheet, calculator);
        graphic.reCalculate();
        return graphic;
    }

    /** The chord symbols of a measure, by x. */
    function chords(graphic: GraphicalMusicSheet, measureNumber: number): {chord: GraphicalChordSymbolContainer, x: number, y: number}[] {
        const measure: any = graphic.MeasureList[measureNumber - 1][0];
        return measure.staffEntries.flatMap((entry: any) => entry.graphicalChordContainers)
            .map((chord: GraphicalChordSymbolContainer) => {
                let x: number = 0;
                let y: number = 0;
                for (let box: BoundingBox = chord.GraphicalLabel.PositionAndShape; box && box !== measure.PositionAndShape; box = box.Parent) {
                    x += box.RelativePosition.x;
                    y += box.RelativePosition.y;
                }
                return {chord, x, y};
            }).sort((a: {x: number}, b: {x: number}) => a.x - b.x);
    }

    const symbol: (chord: GraphicalChordSymbolContainer) => ChordSymbolContainer = chord => chord.GetChordSymbolContainer;

    it("are read, also without a chord name", () => {
        const graphic: GraphicalMusicSheet = calculate();
        const frame: ChordFrame = symbol(chords(graphic, 1)[0].chord).Frame;
        expect([frame.Strings, frame.Frets, frame.FirstFret, frame.Unplayed]).to.deep.equal([4, 4, 1, ""]);
        expect(frame.Notes).to.deep.equal([
            {string: 4, fret: 2, barre: ChordFrameBarre.Start}, {string: 1, fret: 2, barre: ChordFrameBarre.Stop}, {string: 3, fret: 3}]);
        expect(frame.Barres).to.deep.equal([{fret: 2, start: 4, stop: 1}]);
        expect(frame.MutedStrings).to.deep.equal([]);
        expect(chords(graphic, 1)[0].chord.GraphicalLabel.Label.text).to.equal("");

        const [c, d] = chords(graphic, 2);
        expect(c.chord.GraphicalLabel.Label.text).to.equal("C");
        expect(symbol(c.chord).Frame.FirstFret).to.equal(5);
        expect(symbol(c.chord).Frame.Dots.length).to.equal(3);
        expect(symbol(c.chord).Frame.MutedStrings).to.deep.equal([4]);
        expect(d.chord.GraphicalLabel.Label.text).to.equal("D");
        expect(symbol(d.chord).Frame, "print-frame=no").to.equal(undefined);
        expect(d.chord.GraphicalLabel).not.to.be.instanceOf(GraphicalChordFrameLabel);
    });

    it("add their height under the chord name", () => {
        const [c, d] = chords(calculate(), 2);
        const label: GraphicalChordFrameLabel = c.chord.GraphicalLabel as GraphicalChordFrameLabel;
        const box: BoundingBox = label.PositionAndShape;
        expect(box.BorderBottom - box.BorderTop).to.be.closeTo(
            d.chord.GraphicalLabel.PositionAndShape.Size.height + label.FrameHeight, 0.01);
        expect(label.GridTop + label.GridHeight).to.be.closeTo(box.BorderBottom, 0.001);
        expect(label.GridLeft).to.be.at.least(box.BorderLeft);
    });

    it("stand next to each other at one height, also those not over a note", () => {
        const graphic: GraphicalMusicSheet = calculate();
        for (const measureNumber of [1, 3]) {
            const row: {chord: GraphicalChordSymbolContainer, x: number, y: number}[] = chords(graphic, measureNumber);
            expect(row.length).to.equal(3);
            for (let i: number = 1; i < row.length; i++) {
                expect(row[i].x - row[i - 1].x, `m${measureNumber} ${i}`).to.be.at.least(
                    row[i - 1].chord.GraphicalLabel.PositionAndShape.Size.width);
                expect(row[i].y, `m${measureNumber} ${i}`).to.be.closeTo(row[0].y, 0.01);
            }
            const last: {chord: GraphicalChordSymbolContainer, x: number} = row[2];
            expect(last.x + last.chord.GraphicalLabel.PositionAndShape.Size.width).to.be.at.most(
                graphic.MeasureList[measureNumber - 1][0].PositionAndShape.Size.width + 0.01);
        }
        const words: any = graphic.MeasureList[0][0].ParentStaffLine.AbstractExpressions.find((e: any) => e.Label?.Label.text === "(open)");
        const openX: number = graphic.MeasureList[0][0].PositionAndShape.RelativePosition.x + chords(graphic, 1)[1].x;
        expect(words.Label.PositionAndShape.RelativePosition.x).to.be.closeTo(openX, 1.5);
    });

    it("aren't shown transposed, except by octaves", () => {
        expect(chords(calculate(2), 2)[0].chord.GraphicalLabel).not.to.be.instanceOf(GraphicalChordFrameLabel);
        expect(chords(calculate(12), 2)[0].chord.GraphicalLabel).to.be.instanceOf(GraphicalChordFrameLabel);
    });

    it("are drawn", async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(div);
        await osmd.load(TestUtils.getScore("test_chord_frames.musicxml"));
        osmd.render();
        const lines: () => number = () => div.querySelectorAll("g.vf-line").length;
        const withFrames: number = lines();
        osmd.EngravingRules.RenderChordSymbols = false;
        osmd.updateGraphic();
        osmd.render();
        // 7 diagrams of 4 strings and 4 frets each, and the two lines of a cross
        expect([withFrames, lines()]).to.deep.equal([7 * 8 + 2, 0]);
        div.remove();
    });
});
