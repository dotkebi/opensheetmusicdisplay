import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Where slurs and ties run and end: over a beam, between two staves, between two voices to the end of a system. Each fixture
 * is one or two measures of a published work. Same as osmd-dart's slur_tie_ends_clear_test.dart.
 */
describe("Slurs and ties clear of beams, stems and other voices", () => {
    let osmd: OpenSheetMusicDisplay;
    let container: HTMLElement;

    const render: (fixture: string) => Promise<void> = async (fixture: string) => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1024px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg", newSystemFromXML: true });
        await osmd.load(TestUtils.getScore(fixture));
        osmd.render();
    };
    afterEach(() => {
        osmd.clear();
        container.remove();
    });
    const systems: () => MusicSystem[] = () => osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems);
    const slurs: (system?: number) => GraphicalSlur[] = (system: number = 0) =>
        systems()[system].StaffLines.flatMap(line => line.GraphicalSlurs);

    it("a tie under another voice's beam is lifted over the beam (Joachim, Hebrew Melodies III m177)", async () => {
        await render("test_tie_over_beam.musicxml");
        const lifts: number[] = osmd.GraphicSheet.MeasureList[0].flatMap((m: any) => m.vfTies)
            .map((tie: any) => tie.render_options.curve_lift ?? 0);
        expect(Math.max(...lifts)).to.be.greaterThan(5);
    });

    it("a slur to the other staff ends at a stem that faces its start, between the staves (Bruch, Op. 85 m50)", async () => {
        await render("test_cross_staff_slur_facing_end.musicxml");
        const slur: GraphicalSlur = slurs().find(s => (s as any).crossStaffCurve);
        const note: any = osmd.EngravingRules.GNote(slur.slur.EndNote);
        const line: any = note.parentVoiceEntry.parentStaffEntry.parentMeasure.ParentStaffLine;
        const vfNote: any = note.vfnote[0];
        expect(vfNote.getStemDirection()).to.equal(-1);
        // (it came over the notehead, through the right hand's notes before it)
        const head: number = line.PositionAndShape.AbsolutePosition.y + (vfNote.getYs()[0] - vfNote.getStave().getYForLine(0)) / 10;
        expect(slur.bezierEndPt.y).to.be.greaterThan(head);
    });

    it("a slur between two voices stays between them up to the end of its system (Joachim, Hebrew Melodies III m122)", async () => {
        await render("test_slur_between_voices_at_break.musicxml");
        const slur: GraphicalSlur = slurs(0).find(s => s.IsBetweenVoices);
        expect(slur).to.not.equal(undefined);
        // (within the staff; it ended under the lower voice, 7 spaces below it)
        expect(slur.bezierEndPt.y).to.be.lessThan(4);
    });

    it("a slur to the other staff doesn't run beyond its end and back (Joachim, Hebrew Melodies II m66)", async () => {
        await render("test_cross_staff_slur_staff_edge.musicxml");
        const cross: GraphicalSlur[] = slurs().filter(s => (s as any).crossStaffCurve);
        expect(cross.length).to.equal(2);
        for (const slur of cross) {
            expect(slur.bezierStartControlPt.x).to.be.at.least(slur.bezierStartPt.x);
            expect(slur.bezierEndControlPt.x).to.be.at.most(slur.bezierEndPt.x);
        }
    });

    it("the last piece of a slur goes from the one staff to the other with its voice (Brahms, Op. 120 No. 2 III m36)", async () => {
        await render("test_cross_staff_slur_last_piece.musicxml");
        const last: GraphicalSlur = slurs(1).find(s => s.fromSystemStart);
        expect(last).to.not.equal(undefined);
        expect((last as any).crossStaffCurve).to.not.equal(undefined);
    });
});
