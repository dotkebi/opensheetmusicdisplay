import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { BoundingBox } from "../../../src/MusicalScore/Graphical/BoundingBox";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { VexFlowContinuousDynamicExpression } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowContinuousDynamicExpression";
import { VexFlowChordParenthesis, VexFlowNoteheadParenthesis } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowNoteheadParenthesis";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/**
 * More marks of printed vocal scores that lay on or over others, one case a measure (synthetic, after Sullivan's vocal scores and
 * Bishop, Home, Sweet Home). Same fixture and checks as osmd-dart test/vocal_score_marks_clear_test.dart.
 */
describe("Marks of vocal scores clear of each other", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    let line: StaffLine;

    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "2400px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_vocal_score_marks_clear.musicxml"));
        osmd.render();
        expect(osmd.GraphicSheet.MusicPages[0].MusicSystems.length).to.equal(1);
        line = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0];
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    const note: (gve: any) => any = gve => (gve as VexFlowVoiceEntry).vfStaveNote;
    const slursIn: (measure: number) => GraphicalSlur[] = measure => line.GraphicalSlurs.filter(slur =>
        slur.slur.StartNote.SourceMeasure.MeasureNumber === measure)
        .sort((a, b) => a.bezierStartPt.x - b.bezierStartPt.x);
    const curve: (slur: GraphicalSlur) => number[] = slur =>
        Array.from({ length: 20 }, (_, i) => slur.calculateCurvePointAtIndex(i / 20).y);

    it("a chord with each notehead in parentheses is in one pair", () => {
        const chords: any[] = line.Measures[0].staffEntries.flatMap(e => e.graphicalVoiceEntries).map(note).filter(n => !n.isRest());
        expect(chords.length).to.equal(3);
        for (const chord of chords) {
            const signs: any[] = chord.getModifiers().filter((m: any) => m instanceof VexFlowNoteheadParenthesis);
            expect(signs.length).to.equal(2);
            expect(signs.every(sign => sign instanceof VexFlowChordParenthesis)).to.equal(true);
        }
    });

    it("a slur below between the upper notes stays above the lower one, which repeats", () => {
        const slurs: GraphicalSlur[] = slursIn(2);
        expect(slurs.length).to.equal(1);
        expect(Math.max(...curve(slurs[0])), "above E4").to.be.lessThan(3.5); // C5 at 1.5, E4 at 4
    });

    it("a slur of the lower voice stays under a tie above its end", () => {
        const slurs: GraphicalSlur[] = slursIn(3);
        expect(slurs.length).to.equal(1);
        expect(Math.min(...curve(slurs[0])), "below D5").to.be.greaterThan(1.2); // tied D5 at 1, A4 at 2.5
    });

    it("a slur ends clear of the grace note before its last note", () => {
        const slurs: GraphicalSlur[] = slursIn(4);
        expect(slurs.length).to.equal(2);
        const graces: any[] = line.Measures[3].staffEntries.flatMap(e => e.graphicalVoiceEntries)
            .filter(gve => gve.parentVoiceEntry.IsGrace).map(note);
        expect(graces.length).to.equal(2);
        slurs.forEach((slur, i) => {
            const stemX: number = graces[i].getStemX() / 10 - line.PositionAndShape.AbsolutePosition.x;
            const tip: number = graces[i].getStemExtents().topY / 10 - line.PositionAndShape.AbsolutePosition.y;
            const points: { x: number, y: number }[] = Array.from({ length: 200 }, (_, j) => slur.calculateCurvePointAtIndex(j / 200));
            const over: { x: number, y: number } = points.reduce((a, b) => Math.abs(b.x - stemX) < Math.abs(a.x - stemX) ? b : a);
            expect(Math.abs(over.x - stemX)).to.be.lessThan(0.5);
            expect(over.y, `slur ${i + 1} over the grace note's stem`).to.be.lessThan(tip);
        });
        // the short one arches: its end stays as near to its note as its start
        expect(Math.abs(slurs[1].bezierEndPt.y - slurs[1].bezierStartPt.y)).to.be.lessThan(1.5);
    });

    it("a wedge up to a repeat's end stops before its barline", () => {
        const wedge: VexFlowContinuousDynamicExpression = line.AbstractExpressions.find(e =>
            e instanceof VexFlowContinuousDynamicExpression) as VexFlowContinuousDynamicExpression;
        const box: BoundingBox = line.Measures[4].PositionAndShape;
        const end: number = Math.max(...wedge.Lines.flatMap(l => [l.Start.x, l.End.x]));
        expect(box.RelativePosition.x + box.Size.width - end).to.be.greaterThan(1.8);
    });

    it("the words of an ending stand inside its hook", () => {
        const words: SVGTextElement = Array.from(container.querySelectorAll("text")).find(t => t.textContent === "1st and 2nd verse.");
        const hook: any = (line.Measures[4] as any).getVFStave().getModifiers().find((m: any) => m.getCategory() === "voltas");
        expect(hook).not.to.equal(undefined);
        expect(parseFloat(words.getAttribute("x")) - line.Measures[4].PositionAndShape.AbsolutePosition.x * 10).to.be.greaterThan(3);
    });

    it("an extend ends before the syllable of its verse in the other voice", () => {
        expect(line.LyricLines.length).to.equal(2);
        const entries: any[] = line.Measures[6].staffEntries;
        const label: BoundingBox = entries[3].LyricsEntries.find((lyric: any) => lyric.GraphicalLabel.Label.text === "may").GraphicalLabel.PositionAndShape;
        const next: number = label.AbsolutePosition.x + label.BorderLeft - line.PositionAndShape.AbsolutePosition.x;
        expect(next - line.LyricLines[0].End.x, "before \"may\"").to.be.greaterThan(1);
    });

    it("an extend of a verse that goes on in the other voice only is drawn", () => {
        const entries: any[] = line.Measures[7].staffEntries;
        const x: (index: number) => number = index => entries[index].PositionAndShape.AbsolutePosition.x - line.PositionAndShape.AbsolutePosition.x;
        expect(line.LyricLines[1].Start.x).to.be.greaterThan(x(0)); // after "now"
        expect(line.LyricLines[1].End.x).to.be.greaterThan(x(1));
        expect(line.LyricLines[1].End.x).to.be.lessThan(x(2));
    });
});
