import { expect } from "vitest";
import { BoundingBox } from "../../../src/MusicalScore/Graphical/BoundingBox";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { GraphicalUnknownExpression } from "../../../src/MusicalScore/Graphical/GraphicalUnknownExpression";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { TestUtils } from "../../Util/TestUtils";

/**
 * "a tempo." during the last note of a staff line starts at that note and reaches into the page's right margin (Sullivan, The Sun Whose
 * Rays, piano m17): moved left to end at the staff line's end, it started at the note before. The final barline still ends it.
 * Same as osmd-dart's words_over_staff_end_test.
 */
describe("Words at the last note of a staff line", () => {
    it("start at that note", async () => {
        const score: Document = TestUtils.getScore("test_words_at_staff_end.musicxml");
        let lineEnds: number = 0;
        for (const width of [500, 600, 820]) {
            const div: HTMLElement = TestUtils.getDivElement(document);
            div.style.width = `${width}px`;
            const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(div);
            osmd.EngravingRules.PageLeftMargin = 4;
            osmd.EngravingRules.PageRightMargin = 4;
            await osmd.load(score);
            osmd.Zoom = 0.6;
            osmd.render();
            for (const system of osmd.GraphicSheet.MusicPages[0].MusicSystems) {
                const line: StaffLine = system.StaffLines[0];
                const measure: GraphicalMeasure = line.Measures[line.Measures.length - 1];
                const words: BoundingBox = (line.AbstractExpressions.find(expression => expression instanceof GraphicalUnknownExpression &&
                    expression.parentMeasure === measure.parentSourceMeasure) as GraphicalUnknownExpression).Label.PositionAndShape;
                const end: number = words.RelativePosition.x + words.BorderRight;
                const lineEnd: number = line.PositionAndShape.Size.width;
                if (measure.MeasureNumber === 16) {
                    expect(end).toBeLessThanOrEqual(lineEnd);
                    continue;
                }
                lineEnds++;
                const xOf: (fromEnd: number) => number = fromEnd => measure.PositionAndShape.RelativePosition.x +
                    measure.staffEntries[measure.staffEntries.length - fromEnd].PositionAndShape.RelativePosition.x;
                const start: number = words.RelativePosition.x + words.BorderLeft;
                expect(start, `width ${width} m${measure.MeasureNumber}`).toBeGreaterThan((xOf(1) + xOf(2)) / 2 - 0.5);
                expect(end).toBeLessThanOrEqual(lineEnd + osmd.EngravingRules.PageRightMargin);
            }
        }
        expect(lineEnds).toBeGreaterThan(3);
    });
});
