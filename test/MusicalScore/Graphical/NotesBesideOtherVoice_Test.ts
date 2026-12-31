import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";

/**
 * Notes that the score sets beside another voice's on the same staff at the same time, by a relative-x on all of them: the same
 * pitch by a notehead (Sitt, Album Leaves Op. 39 VI m33), or a second chord with a fermata of its own (II m74). Same as
 * osmd-dart test/notes_beside_other_voice_test.dart.
 */
describe("Notes beside another voice's", () => {
    let osmd: OpenSheetMusicDisplay;
    let div: HTMLElement;
    const render: (score: string, change?: (note: Element) => void) => Promise<any> = async (score, change) => {
        div = TestUtils.getDivElement(document);
        div.style.width = "900px";
        osmd = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        const xml: Document = TestUtils.getScore(score).cloneNode(true) as Document;
        if (change) {
            xml.querySelectorAll("note").forEach(change);
        }
        await osmd.load(xml);
        osmd.render();
        return osmd.GraphicSheet.MeasureList[0][osmd.GraphicSheet.MeasureList[0].length - 1];
    };
    const notes: (measure: any, voice: number) => any[] = (measure, voice) =>
        measure.vfVoices[voice].getTickables().filter((note: any) => note.note_heads && !note.isRest());

    it("a dotted quarter right of the eighth's head, the slur over its stem", async () => {
        const measure: any = await render("test_unison_heads_beside.musicxml");
        const eighths: any[] = notes(measure, 1);
        const quarters: any[] = notes(measure, 2);
        expect(quarters.length).to.equal(2);
        quarters.forEach((quarter, i) => {
            const apart: number = quarter.getNoteHeadBeginX() - eighths[3 * i].getNoteHeadBeginX();
            expect(apart).to.be.closeTo(12, 0.1); // relative-x="12"
        });
        const slur: GraphicalSlur = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0].GraphicalSlurs[0];
        const stemTop: number = (quarters[0].getStemExtents().topY - measure.stave.getYForLine(0)) / 10;
        // level, its ends no further out than the stem, over which the arc goes (the start alone was moved out: it fell to the end)
        expect(slur.bezierEndPt.y).to.be.closeTo(slur.bezierStartPt.y, 0.05);
        expect(slur.bezierStartPt.y).to.be.closeTo(stemTop, 0.25);
        const stemX: number = (quarters[0].getStemX() - eighths[0].getNoteHeadBeginX()) / 10 - 0.6; // from the first head's middle
        const passing: number = slur.calculateCurvePointAtIndex(stemX / (slur.bezierEndPt.x - slur.bezierStartPt.x)).y;
        expect(passing).to.be.lessThan(stemTop - 0.2);
        osmd.clear(); div.remove();
    });

    it("a slur down to a much lower note only starts over the stem", async () => {
        await render("test_unison_heads_beside.musicxml", note => {
            if (note.querySelector("slur[type='stop']")) {
                note.querySelector("step").textContent = "C";
            }
        });
        const slur: GraphicalSlur = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0].GraphicalSlurs[0];
        expect(slur.bezierEndPt.y - slur.bezierStartPt.y).to.be.greaterThan(4);
        osmd.clear(); div.remove();
    });

    it("not by a small or a common relative-x", async () => {
        const xOf: (x: (note: Element) => string) => Promise<number> = async x => {
            const measure: any = await render("test_unison_heads_beside.musicxml", note => note.setAttribute("relative-x", x(note)));
            const apart: number = notes(measure, 2)[0].getNoteHeadBeginX() - notes(measure, 1)[0].getNoteHeadBeginX();
            osmd.clear(); div.remove();
            return apart;
        };
        expect(await xOf(note => note.querySelector("voice").textContent === "2" ? "5" : "0")).to.be.closeTo(0, 0.1);
        expect(await xOf(note => "12")).to.be.closeTo(0, 0.1);
    });

    it("a chord in a column of its own, with its fermata", async () => {
        const measure: any = await render("test_two_chords_beside.musicxml");
        const [upper, tenor, lower, middle] = [3, 5, 4, 6].map(voice => notes(measure, voice)[0]);
        expect(upper.getNoteHeadBeginX()).to.be.closeTo(tenor.getNoteHeadBeginX(), 0.1);
        for (const note of [lower, middle]) {
            expect(note.getNoteHeadBeginX() - upper.getNoteHeadBeginX()).to.be.closeTo(30, 0.1);
        }
        const fermatas: (note: any) => number = note => note.modifiers.filter((mark: any) => mark.type === "a@a").length;
        expect([upper, middle].map(fermatas)).to.deep.equal([1, 1]);
        osmd.clear(); div.remove();
    });
});
