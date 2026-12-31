import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";

/**
 * Turns (Schubert, Arpeggione Sonata III): a delayed turn between a note and a close higher one goes over the second head (m250),
 * and a turn with accidental marks on a high up stem stays clear of the staff above (m255). Same as osmd-dart
 * test/turn_clearance_test.dart.
 */
describe("Turn clearance", () => {
    let osmd: OpenSheetMusicDisplay;
    let div: HTMLElement;
    const render: (score: string, width: number) => Promise<void> = async (score, width) => {
        div = TestUtils.getDivElement(document);
        div.style.width = `${width}px`;
        osmd = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg", drawTitle: false, drawPartNames: false });
        await osmd.load(TestUtils.getScore(score));
        osmd.render();
    };

    it("a delayed turn over the next note's head where it reaches over it", async () => {
        let over: number = 0;
        for (const width of [200, 220, 250, 400, 700]) {
            await render("test_delayed_turn_over_next_head.musicxml", width);
            const measure: any = osmd.GraphicSheet.MeasureList[0][0];
            const ink: any = measure.OrnamentInk[0];
            const next: any = measure.vfVoices[1].getTickables()[1];
            const headLeft: number = (next.getNoteHeadBeginX() - measure.stave.x) / 10 + measure.PositionAndShape.RelativePosition.x;
            const headTop: number = (next.getYs()[0] - measure.stave.getYForLine(0)) / 10 - 0.5;
            if (ink.right > headLeft) {
                over++;
                expect(ink.bottom, `width ${width}`).to.be.at.most(headTop - 0.2);
            }
            osmd.clear(); div.remove();
        }
        expect(over).to.be.greaterThan(0);
    });

    it("a turn's natural stays under the staff above", async () => {
        await render("test_turn_accidentals_between_staves.musicxml", 700);
        const [solo, piano]: any[] = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines;
        const ink: any = osmd.GraphicSheet.MeasureList[0][1]["OrnamentInk"][0];
        const top: number = piano.PositionAndShape.RelativePosition.y + ink.top;
        expect(top - solo.PositionAndShape.RelativePosition.y).to.be.greaterThan(4.5);
        osmd.clear(); div.remove();
    });
});
