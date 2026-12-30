import { expect } from "vitest";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Where a slur, a grace notes' arc, a measure rest and a barline go beside other ink, as printed. Same as osmd-dart
 * test/slur_rest_barline_places_test.dart.
 */
describe("Slurs, rests and barlines beside other ink", () => {
    let osmd: OpenSheetMusicDisplay;
    let container: HTMLElement;

    const render: (fixture: string) => Promise<void> = async (fixture: string) => {
        container = TestUtils.getDivElement(document);
        container.style.width = "800px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore(fixture));
        osmd.render();
    };
    afterEach(() => {
        osmd.clear();
        container.remove();
    });
    const notes: (measure: number, staff: number) => any[] = (measure: number, staff: number) =>
        osmd.GraphicSheet.MeasureList[measure][staff].staffEntries.flatMap(entry => entry.graphicalVoiceEntries)
            .map(gve => (gve as VexFlowVoiceEntry).vfStaveNote);

    it("a slur to the other staff doesn't go between two voices' heads (Bruch, Op. 85 m67)", async () => {
        await render("test_cross_staff_slur_between_heads.musicxml");
        const slur: GraphicalSlur = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines
            .flatMap(line => line.GraphicalSlurs).find(s => (s as any).crossStaffCurve);
        const note: any = osmd.EngravingRules.GNote(slur.slur.EndNote);
        const staffLine: any = note.parentVoiceEntry.parentStaffEntry.parentMeasure.ParentStaffLine;
        const vfNote: any = note.vfnote[0];
        const head: number = staffLine.PositionAndShape.AbsolutePosition.y + (vfNote.getYs()[0] - vfNote.getStave().getYForLine(0)) / 10;
        // (it came over the end's notehead, over the lower voice's E3 before it and under the upper voice's chord)
        expect(slur.bezierEndPt.y).to.be.greaterThan(head);
    });

    it("the arc of beamed grace notes starts at the stems' ends on their side (Brahms, Op. 120 No. 2 I m63)", async () => {
        await render("test_grace_beam_slur_stem_side.musicxml");
        const arcs: DOMRect[] = Array.from(container.querySelectorAll<SVGPathElement>("g.vf-stavetie path")).map(path => path.getBBox());
        expect(arcs.length).to.equal(2);
        const group: (measure: number) => any = (measure: number) => notes(measure, 0)
            .flatMap(note => note.getModifiers()).find(modifier => modifier.getCategory() === "gracenotegroups");
        const [first, second]: any[] = group(0).getGraceNotes();
        expect(arcs[0].x).to.be.closeTo(first.getStemX(), 0.5);
        expect(arcs[0].y + arcs[0].height).to.be.at.most(first.getStemExtents().topY);
        expect(arcs[0].y).to.be.lessThan(second.getStemExtents().topY);
        // on the noteheads' side: from the notehead, as before
        expect(arcs[1].y + arcs[1].height).to.be.greaterThan(group(1).getGraceNotes()[0].getYs()[0]);
    });

    it("a measure rest under the other staff's voice goes away from that staff (Brahms, Op. 120 No. 2 III m17)", async () => {
        await render("test_measure_rest_under_cross_staff_voice.musicxml");
        const rest: any = notes(0, 1).find(note => note.isRest());
        expect(rest.getKeyLine(0)).to.equal(2); // (4: against the heads)
    });

    it("a barline between the staves is left out behind words across it (Brahms, Op. 120 No. 2 II m194)", async () => {
        await render("test_barline_behind_words.musicxml");
        const gaps: { from: number, to: number }[][] = [0, 1].map(measure =>
            (osmd.GraphicSheet.MeasureList[measure][1] as VexFlowMeasure).Connectors.flatMap((connector: any) => connector.gaps));
        expect(gaps[0].length).to.equal(1);
        expect(gaps[1].length).to.equal(0);
        const [{ from, to }] = gaps[0];
        const upper: any = (osmd.GraphicSheet.MeasureList[0][0] as VexFlowMeasure).getVFStave();
        const lower: any = (osmd.GraphicSheet.MeasureList[0][1] as VexFlowMeasure).getVFStave();
        expect(from).to.be.greaterThan(upper.getYForLine(4));
        expect(to).to.be.lessThan(lower.getYForLine(0));
        // The SVG y is the baseline. Starting a connector there joins the bottom of italic letters to the line.
        const word: SVGTextElement = Array.from(container.querySelectorAll<SVGTextElement>("g.osmd-words text"))
            .find(label => label.textContent === "dolcissimo");
        expect(to).to.be.greaterThan(word.y.baseVal.getItem(0).value + 1);
        // drawn: no part of a barline in the gap at the barline's x
        const x: number = upper.getX() + upper.getWidth();
        const over: DOMRect[] = Array.from(container.querySelectorAll<SVGGraphicsElement>("svg rect")).map(rect => rect.getBBox())
            .filter(box => box.width < 3 && Math.abs(box.x - x) < 3 && box.y < to - 0.5 && box.y + box.height > from + 0.5);
        expect(over.length).to.equal(0);
    });
});
