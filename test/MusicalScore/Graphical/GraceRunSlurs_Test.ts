import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { TestUtils } from "../../Util/TestUtils";

/**
 * The slur from a grace note to the main note over a run of grace notes, and the slur outside it (Vieuxtemps, Élégie Op.30,
 * viola part m21, m34, m49). Same as osmd-dart test/grace_run_slurs_test.dart.
 */
describe("Slurs of a run of grace notes", () => {
    let osmd: OpenSheetMusicDisplay;

    beforeAll(async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1000px";
        osmd = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_grace_run_slurs.musicxml"));
        osmd.render();
    });

    function group(measure: number): any {
        return osmd.GraphicSheet.MeasureList[measure][0].staffEntries
            .flatMap(entry => entry.graphicalVoiceEntries.flatMap(gve => (gve as any).vfStaveNote?.modifiers ?? []))
            .find((modifier: any) => modifier.grace_notes);
    }

    const samples: number[] = [...Array(33).keys()].map(i => i / 32);

    for (const [measure, where] of [[0, "m21"], [1, "m34"]] as [number, string][]) {
        it(`clears the beam of the grace notes, ${where}`, () => {
            const { grace_notes: notes, arc } = group(measure);
            for (const note of notes.slice(1)) {
                const stem: number = (note.getStemExtents().topY - note.getStave().getYForLine(0)) / 10;
                expect(arc.y((note.getStemX() - notes[0].getStemX()) / 10 / arc.width)).to.be.lessThan(stem);
            }
        });

        it(`has the slur outside it clear it, ${where}`, () => {
            const slur: GraphicalSlur = osmd.GraphicSheet.MeasureList[measure][0].ParentStaffLine.GraphicalSlurs[measure];
            const apex: number = Math.min(...samples.slice(1, 32).map(t => slur.calculateCurvePointAtIndex(t).y));
            expect(apex).to.be.lessThan(Math.min(...samples.map(t => group(measure).arc.y(t))));
        });
    }

    it("starts at the last grace note where that one is slurred, m49", () => {
        const g: any = group(2);
        expect(g.getSlurNote()).to.equal(g.grace_notes[g.grace_notes.length - 1]);
        expect(g.arc.width).to.be.lessThan(6);
    });

    it("moves the fermata over the main note clear of it, m49", () => {
        const ink: any = (osmd.GraphicSheet.MeasureList[2][0] as VexFlowMeasure).FermataInk[0];
        const arc: any = group(2).arc;
        const bottom: number = ink.bottom + (ink.fermata.slurClearanceYShift ?? 0) / 10;
        expect(bottom).to.be.lessThan(arc.y(1 - (ink.right - ink.left) / arc.width));
    });
});
