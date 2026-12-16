import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { SystemLine } from "../../../src/MusicalScore/Graphical/SystemLine";
import { SystemLinesEnum } from "../../../src/MusicalScore/Graphical/SystemLinesEnum";
import { SystemLinePosition } from "../../../src/MusicalScore/Graphical/SystemLinePosition";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { EngravingRules } from "../../../src/MusicalScore/Graphical/EngravingRules";
import Vex from "vexflow";

const VF: any = Vex.Flow;

/**
 * Four collisions found in Couperin, Concerts royaux (1722), on the web.
 * Same rules as osmd-dart test/couperin_render_fixes_test.dart.
 */
describe("Couperin, Concerts royaux render fixes", () => {
    let div: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeEach(() => {
        div = TestUtils.getDivElement(document);
        div.style.width = "1000px";
        osmd = TestUtils.createOpenSheetMusicDisplay(div);
        osmd.setOptions({ newSystemFromXML: true });
    });

    afterEach(() => {
        osmd.clear();
        div.remove();
    });

    async function render(file: string): Promise<void> {
        await osmd.load(TestUtils.getScore(file));
        osmd.render();
    }

    function measures(): GraphicalMeasure[] {
        return osmd.GraphicSheet.MeasureList.map(list => list[0]).filter(m => m !== undefined);
    }

    function staveNotes(measure: GraphicalMeasure): any[] {
        return measure.staffEntries.flatMap(se => se.graphicalVoiceEntries)
            .map(gve => (gve as VexFlowVoiceEntry).vfStaveNote as any)
            .filter(note => note instanceof VF.StaveNote);
    }

    /** A dotted half (stem up) in unison with a plain eighth or quarter (stem down) whose head differs: the dotted note
     *  moves right, so its dot is right of both heads, at the height of its own head (IV Courante m3, Sarabande m8).
     *  Before, the plain note moved right over the dot, which was lifted above the heads like a staccato. */
    it("moves a dotted upper note right of a plain unison lower note", async () => {
        await render("test_dotted_unison_upper_moves_right.musicxml");
        for (const measure of measures()) {
            const notes: any[] = staveNotes(measure);
            const upper: any = notes.find(n => n.getStemDirection() === 1);
            const lower: any = notes.find(n => n.getStemDirection() === -1);
            expect(upper, `m.${measure.MeasureNumber}: dotted upper note`).to.not.be.undefined;
            expect(upper.getNoteHeadBeginX(), `m.${measure.MeasureNumber}: the dotted note is right of the plain one`)
                .to.be.greaterThan(lower.getNoteHeadBeginX() + 1);
            expect(upper.dots, `m.${measure.MeasureNumber}: the upper note is the dotted one`).to.equal(1);
            const dot: any = upper.getModifiers().find((m: any) => m.getCategory() === "dots");
            expect(dot.y_shift ?? 0, `m.${measure.MeasureNumber}: the dot isn't lifted`).to.be.at.least(-5);
        }
    });

    /** A slide's start note gets 1.5 staff spaces of room after it, so the line between two close heads stays visible
     *  (II Échos m52 at 1366 in the app: the line was hidden between the heads). */
    it("gives a slide's start note room after it", async () => {
        await render("test_slide_start_note_padding.musicxml");
        const rules: EngravingRules = osmd.EngravingRules;
        // the notes' widths (with their padding): where the measure is wide enough for the rhythm anyway, the room
        // changes nothing; in a crowded one it keeps the start note's neighbour away
        const withRoom: number[] = measures().flatMap(m => staveNotes(m)).map(n => n.getWidth());
        expect(rules.GlissandoStartNotePaddingRight).to.equal(1.5);
        rules.GlissandoStartNotePaddingRight = 0;
        osmd.updateGraphic(); // the notes are made when the graphic is
        osmd.render();
        const without: number[] = measures().flatMap(m => staveNotes(m)).map(n => n.getWidth());
        // the slides start on the first note of m.1 and the second of m.2
        expect(withRoom.map((w, i) => Math.round(w - without[i]))).to.deep.equal([15, 0, 0, 0, 0, 15, 0, 0]);
    });

    /** A key change at a double repeat: the end repeat ends m.2 and m.3 begins with the key change and then its start
     *  repeat, not a combined :||: barline whose dots ran into the naturals (III Muzette m18). */
    it("draws a key change between the end and the start repeat", async () => {
        await render("test_key_change_at_double_repeat.musicxml");
        const lines: string[] = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].SystemLines
            .filter((line: SystemLine) => line.lineType !== SystemLinesEnum.SingleThin)
            .map((line: SystemLine) => `m.${line.topMeasure.MeasureNumber} ` +
                `${line.linePosition === SystemLinePosition.MeasureBegin ? "begin" : "end"}: ${SystemLinesEnum[line.lineType]}`);
        expect(lines).to.include("m.2 end: DotsThinBold");
        expect(lines).to.include("m.3 begin: BoldThinDots");
        expect(lines.join()).to.not.include("DotsBoldBoldDots");
        const stave: any = (measures()[2] as VexFlowMeasure).getVFStave();
        const key: any = stave.getModifiers(VF.StaveModifier.Position.BEGIN, VF.KeySignature.CATEGORY)[0];
        const repeat: any = stave.getModifiers(VF.StaveModifier.Position.BEGIN, VF.Barline.CATEGORY)
            .find((b: any) => b.getType() === VF.Barline.type.REPEAT_BEGIN);
        expect(key, "m.3 has the naturals").to.not.be.undefined;
        expect(repeat, "m.3 has the start repeat").to.not.be.undefined;
        expect(repeat.getX(), "the start repeat is right of the naturals").to.be.at.least(key.getX() + key.getWidth() - 0.5);
    });

    /** A slur continued from the previous system to the system's first note, which has an ornament: the note moves
     *  away from the key signature so the slur's piece is long enough to be a curve and the ornament stays low
     *  (II Air contrefugué m15, Air tendre m23). It was 1.5 staff spaces, the minimum length of such a piece. */
    it("makes room for a slur continued to a system's first note", async () => {
        await render("test_slur_continued_to_ornamented_system_start.musicxml");
        const systems: any[] = osmd.GraphicSheet.MusicPages[0].MusicSystems;
        expect(systems.length).to.equal(2);
        const line: StaffLine = systems[1].StaffLines[0];
        const piece: GraphicalSlur = line.GraphicalSlurs[0];
        expect(piece.bezierEndPt.x - piece.bezierStartPt.x).to.be.greaterThan(GraphicalSlur.continuedPieceMinLength + 0.5);
        expect(VexFlowMeasure.SystemStartSlurContinuationLength).to.equal(2.5);
    });

    /** The piece of such a slur to a first note with a turn and a tremblement (II Air tendre m23): it starts 1 space over
     *  its end, as without them. Their ink, reaching left over the key signature, lifted its start to 4.3 spaces over the
     *  staff, and the turn and tremblement went up over the steep piece. */
    it("starts a slur continued to a system's first note out of its own ornaments", async () => {
        await render("test_slur_continued_to_turn_system_start.musicxml");
        const line: StaffLine = osmd.GraphicSheet.MusicPages[0].MusicSystems[1].StaffLines[0];
        const piece: GraphicalSlur = line.GraphicalSlurs[0];
        expect(piece.bezierEndPt.y - piece.bezierStartPt.y).to.be.lessThan(1.5);
    });
});
