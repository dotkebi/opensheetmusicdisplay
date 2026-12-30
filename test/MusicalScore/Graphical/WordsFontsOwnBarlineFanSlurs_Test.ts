import { expect } from "vitest";
import { FontStyles } from "../../../src/Common/Enums/FontStyles";
import { NoteEnum } from "../../../src/Common/DataObjects/Pitch";
import { BoundingBox } from "../../../src/MusicalScore/Graphical/BoundingBox";
import { GraphicalLabel, LabelLineRun } from "../../../src/MusicalScore/Graphical/GraphicalLabel";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { SystemLinesEnum } from "../../../src/MusicalScore/Graphical/SystemLinesEnum";
import { SourceMeasure } from "../../../src/MusicalScore/VoiceData/SourceMeasure";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Words in several fonts, words at a slur and at the start of a system, a thick barline in one part and slurs fanning out to a
 * chord (Herbert, Moonbeams; Cohan, Give My Regards to Broadway; Sullivan, When You're Lying Awake). Same as osmd-dart's
 * words_fonts_own_barline_fan_slurs_test.
 */
describe("Words in several fonts, a part's own barline and slurs from one note", () => {
    const display: (width: number) => Promise<OpenSheetMusicDisplay> = async width => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = `${width}px`;
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(div);
        await osmd.load(TestUtils.getScore("test_words_fonts_own_barline_fan_slurs.musicxml"));
        osmd.Zoom = 0.6;
        osmd.render();
        return osmd;
    };
    const lines: (osmd: OpenSheetMusicDisplay) => StaffLine[] = osmd =>
        osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems.flatMap(system => system.StaffLines));
    const words: (osmd: OpenSheetMusicDisplay, start: string) => [StaffLine, GraphicalLabel] = (osmd, start) => {
        for (const line of lines(osmd)) {
            for (const expression of line.AbstractExpressions) {
                if (expression.Label?.Label.text.startsWith(start)) {
                    return [line, expression.Label];
                }
            }
        }
        throw new Error(start);
    };

    it("keeps names in small capitals in their font within italic words", async () => {
        const osmd: OpenSheetMusicDisplay = await display(1200);
        const label: GraphicalLabel = words(osmd, "During")[1];
        const runs: LabelLineRun[] = label.TextLines[0].runs;
        expect(runs.map(run => run.text)).toEqual(["During the last lines ", "L", "ORDS ", "M", "OUNT ", "A", "RARAT ", "and ", "T",
            "OLLOLLER ", "have entered."]);
        expect(runs.map(run => run.fontStyle === FontStyles.Italic)).toEqual([true, false, false, false, false, false, false, true, false,
            false, true]);
        expect(runs.map(run => run.scale < 1)).toEqual([false, false, true, false, true, false, true, false, false, true, false]);
        expect(label.TextLines[1].runs.map(run => run.text)).toEqual(["They come forward."]);
        expect(label.TextLines[0].width).toBeCloseTo(runs.reduce((sum, run) => sum + run.width, 0));
        expect(words(osmd, "Gypsy")[1].TextLines[0].runs).toBeUndefined();
    });

    it("keeps words clear of the line at the system start and of the slur under them", async () => {
        let atLine: number = 0;
        for (let width: number = 700; width <= 1300; width += 50) {
            const tempo: BoundingBox = words(await display(width), "Allegro")[1].PositionAndShape;
            const start: number = tempo.RelativePosition.x + tempo.BorderLeft;
            expect(start, `width ${width}`).toBeGreaterThanOrEqual(0.5 - 1e-6);
            atLine += start < 0.5 + 1e-6 ? 1 : 0;
        }
        expect(atLine).toBeGreaterThan(0);
        for (const width of [600, 900, 1200]) {
            const [line, label] = words(await display(width), "Gypsy");
            const box: BoundingBox = label.PositionAndShape;
            const left: number = box.RelativePosition.x + box.BorderLeft;
            const top: number = Math.min(...line.GraphicalSlurs[0].topEdge()
                .filter(p => p.x >= left && p.x <= left + label.lineWidth("Gyp")).map(p => p.y));
            expect(top - box.RelativePosition.y, `width ${width}`).toBeGreaterThanOrEqual(0.25);
        }
    });

    it("ends the measure of each part with its own barline", async () => {
        const measures: SourceMeasure[] = (await display(1200)).Sheet.SourceMeasures;
        expect([0, 1, 2].map(staff => measures[1].ownEndBarStyle(staff))).toEqual(
            [SystemLinesEnum.Bold, SystemLinesEnum.DoubleThin, SystemLinesEnum.DoubleThin]);
        expect(measures[measures.length - 1].ownEndBarStyle(0)).toBeUndefined();
    });

    it("ends the inner one of slurs from one note at its own notehead", async () => {
        const slurs: GraphicalSlur[] = lines(await display(1200))[1].GraphicalSlurs;
        const inner: GraphicalSlur = slurs.find(slur => slur.slur.EndNote.Pitch.FundamentalNote === NoteEnum.G);
        const outer: GraphicalSlur = slurs.find(slur => slur.slur.EndNote.Pitch.FundamentalNote === NoteEnum.B);
        expect(inner.bezierEndPt.y - outer.bezierEndPt.y).toBeGreaterThan(1);
        expect(inner.bezierEndPt.x).toBeLessThan(outer.bezierEndPt.x);
    });
});
