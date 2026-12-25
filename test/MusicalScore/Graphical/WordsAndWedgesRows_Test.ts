import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { TestUtils } from "../../Util/TestUtils";

/**
 * The rows and places of words, dynamics and wedges below a staff. Most fixtures are a few measures of a published work.
 * Same as osmd-dart's words_and_wedges_rows_test.dart.
 */
describe("Words, dynamics and wedges: rows and places", () => {
    let osmd: OpenSheetMusicDisplay;
    let container: HTMLElement;

    /** closeStaves: with staves as near each other as their ink allows. */
    const render: (fixture: string, width: number, closeStaves?: boolean) => Promise<void> =
        async (fixture: string, width: number, closeStaves: boolean = false) => {
            container = TestUtils.getDivElement(document);
            container.style.width = `${width}px`;
            osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg", newSystemFromXML: true });
            await osmd.load(TestUtils.getScore(fixture));
            if (closeStaves) {
                osmd.EngravingRules.VoiceSpacingMultiplierVexflow = 0.85;
                osmd.EngravingRules.VoiceSpacingAddendVexflow = 3;
                osmd.EngravingRules.MinSkyBottomDistBetweenStaves = 1;
                osmd.EngravingRules.BetweenStaffDistance = 2.5;
                osmd.EngravingRules.StaffDistance = 3.5;
                osmd.EngravingRules.PageLeftMargin = 2;
                osmd.EngravingRules.PageRightMargin = 2;
            }
            osmd.render();
        };
    afterEach(() => {
        osmd.clear();
        container.remove();
    });
    const staffLines: () => StaffLine[] = () =>
        osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems).flatMap(system => system.StaffLines);
    const expressions: () => any[] = () => staffLines().flatMap(line => line.AbstractExpressions);
    const textOf: (e: any) => string = (e: any) => e.Label?.Label?.text;
    /** The left and right end of a wedge. */
    const wedgeEnds: (e: any) => [number, number] = (e: any) => {
        const xs: number[] = e.Lines.flatMap((l: any) => [l.Start.x, l.End.x]);
        return [Math.min(...xs), Math.max(...xs)];
    };
    const wedgeY: (e: any) => number = (e: any) => (e.Lines[0].Start.y + e.Lines[1].Start.y) / 2;

    it("words and the dynamic they qualify move off the beams together (Brahms, Op. 120 No. 2 II m1)", async () => {
        await render("test_dynamic_with_words_moved.musicxml", 260, true);
        const offsets: Map<any, number> = osmd.Drawer.CrossStaffExpressionOffsets;
        const byText: (text: string) => number = (text: string) =>
            Array.from(offsets.entries()).find(([label]) => label.Label.text === text)[1];
        expect(byText("f")).to.not.equal(0);
        expect(byText("poco")).to.equal(byText("f"));
    });

    it("a wedge ends before the words of the dynamic after it (Brahms, Op. 120 No. 1 I m87)", async () => {
        await render("test_wedge_before_words.musicxml", 1024);
        const words: any = expressions().find(e => textOf(e) === "poco").Label.PositionAndShape;
        const dynamic: any = expressions().find(e => textOf(e) === "f").PositionAndShape;
        const wedge: any = expressions().find(e => e.Lines?.length === 2);
        expect(wedgeEnds(wedge)[1]).to.be.at.most(words.RelativePosition.x + words.BorderLeft);
        // left of the dynamic, not under it
        expect(words.RelativePosition.x + words.BorderRight).to.be.at.most(dynamic.RelativePosition.x + dynamic.BorderLeft + 0.5);
    });

    it("wedges inside a long one are on a row of their own (Bruch, Op. 85 m89-90)", async () => {
        await render("test_wedge_inside_wedge.musicxml", 1024);
        const wedges: any[] = staffLines().filter(line => line.ParentStaff.idInMusicSheet === 0)
            .flatMap(line => line.AbstractExpressions as any[]).filter(e => e.Lines?.length === 2);
        const span: (e: any) => number = (e: any) => wedgeEnds(e)[1] - wedgeEnds(e)[0];
        const around: any = wedges.find(outer => wedges.filter(inner => inner !== outer && inner.ParentStaffLine === outer.ParentStaffLine &&
            wedgeEnds(inner)[0] > wedgeEnds(outer)[0] && wedgeEnds(inner)[1] < wedgeEnds(outer)[1] &&
            Math.abs(wedgeY(inner) - wedgeY(outer)) > 1.2).length === 2);
        expect(around, "a wedge around two others").to.not.equal(undefined);
        expect(span(around)).to.be.greaterThan(20);
    });

    it("a wedge on a staff whose voice has gone to the other staff starts at its beat (Brahms, Op. 120 No. 1 I m169)", async () => {
        await render("test_words_on_emptied_staff.musicxml", 1024);
        const wedge: any = expressions().find(e => e.Lines?.length === 2);
        const start: any = wedge.ContinuousDynamic.StartMultiExpression;
        const xs: number[] = osmd.GraphicSheet.MeasureList[start.SourceMeasureParent.measureListIndex]
            .flatMap(m => m.staffEntries).filter(se => se.relInMeasureTimestamp.Equals(start.Timestamp))
            .map(se => se.PositionAndShape.RelativePosition.x + se.parentMeasure.PositionAndShape.RelativePosition.x);
        expect(xs.length).to.be.greaterThan(0);
        expect(Math.abs(wedgeEnds(wedge)[0] - Math.min(...xs))).to.be.lessThan(1);
    });

    it("a direction's syllables are on one row (Joachim, Hebrew Melodies I m16)", async () => {
        await render("test_words_syllables_one_row.musicxml", 300, true);
        const rows: number[] = ["cre -", "scen -", "do."].flatMap(text => expressions().filter(e => textOf(e) === text))
            .map(e => e.Label.PositionAndShape.RelativePosition.y);
        expect(rows.length).to.equal(9);
        for (const row of rows) {
            expect(row).to.be.closeTo(rows[0], 0.01);
        }
    });

    it("the staff below keeps clear of a diminuendo cut off by the end of its system (Brahms, Op. 120 No. 2 III m26)", async () => {
        await render("test_dynamics_point.musicxml", 600, true);
        const [viola, piano] = staffLines();
        const wedge: any = (viola.AbstractExpressions as any[]).find(e => e.Lines?.length === 2);
        const [left] = wedgeEnds(wedge);
        const bottom: number = Math.max(...wedge.Lines.flatMap((l: any) => [l.Start.y, l.End.y]));
        const unit: number = osmd.EngravingRules.SamplingUnit;
        const beam: number = Math.min(...piano.SkyLine.slice(Math.floor(left * unit), Math.floor((left + 1) * unit)));
        expect(piano.PositionAndShape.RelativePosition.y + beam).to.be.greaterThan(viola.PositionAndShape.RelativePosition.y + bottom);
    });
});
