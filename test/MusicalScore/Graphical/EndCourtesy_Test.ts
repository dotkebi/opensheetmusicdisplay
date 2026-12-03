import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { SourceMeasure } from "../../../src/MusicalScore/VoiceData/SourceMeasure";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { AbstractGraphicalExpression } from "../../../src/MusicalScore/Graphical/AbstractGraphicalExpression";
import { GraphicalUnknownExpression } from "../../../src/MusicalScore/Graphical/GraphicalUnknownExpression";

/** Key, time and words written after the last note of a piece announce what follows (the next movement, attacca): they
 *  are drawn after the final barline, as a courtesy at the end of a system (decision 2026-12-02; as osmd-dart). The words
 *  go there only with a positive default-x (user decision 2026-12-03; without it they stay before the barline, see
 *  WordsBeforeStrongBarline_Test.ts). */
describe("End courtesy after the final barline", (): void => {
    let div: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeEach((): void => {
        div = TestUtils.getDivElement(document);
        div.style.width = "1200px";
        osmd = TestUtils.createOpenSheetMusicDisplay(div);
    });

    afterEach((): void => {
        osmd.clear();
        div.remove();
    });

    it("draws key, time and words after the last note after the final barline", async (): Promise<void> => {
        await osmd.load(TestUtils.getScore("test_end_courtesy_attacca.musicxml"));
        const last: SourceMeasure = osmd.Sheet.SourceMeasures[osmd.Sheet.SourceMeasures.length - 1];
        expect(Array.from(last.EndCourtesyKeys.entries()).map(([staff, key]) => [staff, key.Key])).to.deep.equal([[0, 2]]);
        expect(Array.from(last.EndCourtesyRhythms.entries()).map(([staff, rhythm]) => [staff, rhythm.Rhythm.toString()]))
            .to.deep.equal([[0, "2/4"]]);
        for (const entry of last.FirstInstructionsStaffEntries.concat(last.LastInstructionsStaffEntries)) {
            expect(entry?.Instructions ?? [], "nothing left in the measure").to.have.length(0);
        }
        osmd.render();

        const lastMeasure: GraphicalMeasure = osmd.GraphicSheet.MeasureList[osmd.GraphicSheet.MeasureList.length - 1][0];
        const line: StaffLine = lastMeasure.ParentStaffLine;
        const extra: GraphicalMeasure = line.Measures[line.Measures.length - 1];
        expect(extra.IsExtraGraphicalMeasure).to.equal(true);
        expect(extra.PositionAndShape.RelativePosition.x)
            .to.be.closeTo(lastMeasure.PositionAndShape.RelativePosition.x + lastMeasure.PositionAndShape.Size.width, 1e-6);
        const stave: any = (extra as any).getVFStave();
        expect(stave.getModifiers(undefined, "keysignatures"), "courtesy key").to.have.length(1);
        expect(stave.getModifiers(undefined, "timesignatures"), "courtesy time").to.have.length(1);

        const words: AbstractGraphicalExpression[] = line.AbstractExpressions.filter(
            (e: AbstractGraphicalExpression): boolean =>
                e instanceof GraphicalUnknownExpression && e.Label.Label.text === "Attacca subito",
        );
        expect(words).to.have.length(1);
        const left: number = words[0].Label.PositionAndShape.RelativePosition.x + words[0].Label.PositionAndShape.BorderLeft;
        expect(left, "the words start after the final barline").to.be.closeTo(extra.PositionAndShape.RelativePosition.x + 1.0, 0.01);
    });
});
