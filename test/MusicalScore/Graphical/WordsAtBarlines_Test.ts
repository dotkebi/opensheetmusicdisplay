import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalInstantaneousTempoExpression } from "../../../src/MusicalScore/Graphical/GraphicalInstantaneousTempoExpression";
import { BoundingBox } from "../../../src/MusicalScore/Graphical/BoundingBox";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Words at a barline (Vieuxtemps, Elegie Op.30, piano m110-113, m123) and the tempo word two parts write (Telemann, Viola Concerto
 * TWV 51:G9 III m1). Same as osmd-dart test/words_at_barlines_test.dart.
 */
describe("Words at barlines and tempo words of two parts", () => {
    async function render(name: string): Promise<StaffLine[]> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "800px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore(name));
        osmd.render();
        expect(osmd.GraphicSheet.MusicPages[0].MusicSystems.length).to.equal(1);
        return osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines;
    }
    /** Left and right edge of the words starting with text. */
    function words(line: StaffLine, text: string): [number, number] {
        const box: BoundingBox = line.AbstractExpressions.find(e => e.Label?.Label.text.startsWith(text))?.Label.PositionAndShape;
        const x: number = box?.AbsolutePosition.x - line.PositionAndShape.AbsolutePosition.x;
        return box && [x + box.BorderLeft, x + box.BorderRight];
    }
    function end(line: StaffLine, measure: number): number {
        const box: BoundingBox = line.Measures[measure].PositionAndShape;
        return box.RelativePosition.x + box.Size.width;
    }

    it("keeps words in their measure", async () => {
        const line: StaffLine = (await render("test_words_at_barlines.musicxml"))[0];
        // a sign at the end of its measure, right before the barline
        expect(words(line, "(†)")[1]).to.be.closeTo(end(line, 0) - 0.5, 0.3);
        // a verbal dynamic between the staves ends before the barline and starts at its time
        const cresc: [number, number] = words(line, "cresc");
        expect(cresc[1]).to.be.lessThan(end(line, 1));
        const entries: BoundingBox[] = line.Measures[1].staffEntries.map(entry => entry.PositionAndShape);
        expect(cresc[0]).to.be.closeTo(line.Measures[1].PositionAndShape.RelativePosition.x + entries[entries.length - 1].RelativePosition.x, 1.5);
        // the last word of a piece without a D.C. or D.S.: where it is written
        const fine: number = words(line, "FINE")[0];
        expect(fine).to.be.greaterThan(end(line, 1));
        expect(fine).to.be.lessThan(end(line, 1) + 3);
    });

    it("keeps the tempo word of a lower part below it", async () => {
        const lines: StaffLine[] = await render("test_tempo_word_of_two_parts.musicxml");
        const tempos: (line: StaffLine) => GraphicalInstantaneousTempoExpression[] = (line: StaffLine) =>
            line.AbstractExpressions.filter(e => e instanceof GraphicalInstantaneousTempoExpression) as GraphicalInstantaneousTempoExpression[];
        expect(words(lines[0], "Andante.")).to.not.equal(undefined);
        expect(tempos(lines[0]).length).to.equal(0);
        expect(tempos(lines[2]).length).to.equal(1);
        expect(tempos(lines[2])[0].Label.PositionAndShape.RelativePosition.y).to.be.greaterThan(4);
    });
});
