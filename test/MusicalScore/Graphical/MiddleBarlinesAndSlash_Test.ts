import { expect } from "vitest";
import Vex from "vexflow";
import VF = Vex.Flow;
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { SystemLinesEnum } from "../../../src/MusicalScore/Graphical/SystemLinesEnum";

/**
 * A dotted barline inside a measure and an `<other-articulation>/` (Hoffmeister, Viola Concerto in D, Grahl, I m212, m216).
 * Same as osmd-dart test/middle_barlines_and_slash_test.dart.
 */
describe("Middle barlines and slash articulation", () => {
    async function measures(): Promise<VexFlowMeasure[]> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1200px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_middle_barlines_and_slash.musicxml"));
        osmd.render();
        return osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0].Measures as VexFlowMeasure[];
    }
    /** The heights of the pieces each barline inside the measure is drawn in. */
    function pieces(measure: VexFlowMeasure): [string, number[]][] {
        return (measure as any).inStaffBarlines.map((barline: { timestamp: any, vfNote: VF.BarNote }): [string, number[]] => {
            const heights: number[] = [];
            const context: any = new Proxy({}, { get: (_target: any, name: string | symbol): any => name === "fillRect"
                ? (x: number, y: number, width: number, height: number): any => heights.push(height)
                : (): any => context });
            const stave: any = barline.vfNote.getStave();
            const staveContext: any = stave.context;
            stave.context = context;
            barline.vfNote.setContext(context);
            barline.vfNote.draw();
            stave.context = staveContext;
            const style: SystemLinesEnum = measure.parentSourceMeasure.middleBarlines
                .find(middle => middle.timestamp.Equals(barline.timestamp)).style;
            return [SystemLinesEnum[style], heights];
        });
    }

    it("draws a dotted and a dashed barline inside a measure in pieces", async () => {
        const drawn: VexFlowMeasure[] = await measures();
        expect(drawn.length).to.equal(3); // not a measure of its own
        expect(pieces(drawn[0])).to.deep.equal([["Dotted", Array(8).fill(2)]]);
        const [dashed, regular] = pieces(drawn[1]);
        expect(dashed).to.deep.equal(["Dashed", Array(4).fill(5)]);
        expect(regular[0]).to.equal("SingleThin");
        expect(regular[1].length).to.equal(1);
        expect(regular[1][0]).to.be.greaterThan(40);
    });

    it("draws an <other-articulation>/ as a stroke at its note", async () => {
        const measure: VexFlowMeasure = (await measures())[2];
        const drawn: string[][] = measure.staffEntries.map(entry =>
            ((entry.graphicalVoiceEntries[0] as VexFlowVoiceEntry).vfStaveNote as any).getModifiers()
                .filter((mark: any) => mark.getCategory() === "articulations")
                .map((mark: any) => `${mark.type} ${mark.getPosition() === VF.Modifier.Position.BELOW ? "BELOW" : "ABOVE"}`));
        // (any other text isn't drawn; without a placement: on the head's side)
        expect(drawn).to.deep.equal([["a/ BELOW"], ["a/ BELOW"], [], ["a/ ABOVE"]]);
    });
});
