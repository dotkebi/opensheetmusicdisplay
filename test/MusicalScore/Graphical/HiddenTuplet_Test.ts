import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";

/**
 * A <tuplet> in a <notations print-object="no"> isn't drawn. After a visible <notations> of the same note (a tie, a slur, a
 * bowing) it was combined into the visible one and read as visible: the hidden number or bracket was drawn (Debussy, String
 * Quartet Op. 10), it counted for EngravingRules.TupletNumberLimitConsecutiveRepetitions, so that later visible numbers were
 * missing, and with only one end after a visible <notations> the groups got wrong. As osmd_dart, which combines a copy.
 * The fixture is one voice with four consecutive eighth-note triplets, without the hidden ones numbered 3 3 - -.
 */
describe("Hidden tuplets", () => {
    let container: HTMLElement;
    beforeEach(() => {
        container = document.createElement("div");
        container.style.width = "1000px";
        document.body.appendChild(container);
    });
    afterEach(() => {
        container.remove();
    });

    interface DrawnTuplet { start: number, notes: number, number: boolean, bracket: boolean }

    /** The score with the given <tuplet>s (0: start of the 1st triplet, 1: its stop, 2: start of the 2nd ...) hidden. */
    function hide(afterVisible: number[], alone: number[] = [], bracket: string = "no"): Document {
        const xml: string = new XMLSerializer().serializeToString(TestUtils.getScore("test_tuplet_show_number_none_given.musicxml"));
        let index: number = -1;
        const hidden: string = xml.replace(/<notations>\s*(<tuplet[^>]*>)\s*<\/notations>/g, (all: string, tuplet: string) => {
            index++;
            if (!afterVisible.includes(index) && !alone.includes(index)) {
                return all;
            }
            const visible: string = afterVisible.includes(index) ? "<notations><technical><up-bow/></technical></notations>" : "";
            return `${visible}<notations print-object="no">${tuplet.replace("bracket=\"no\"", `bracket="${bracket}"`)}</notations>`;
        });
        expect(index).to.equal(7);
        return new DOMParser().parseFromString(hidden, "text/xml");
    }

    async function drawn(xml: Document): Promise<DrawnTuplet[]> {
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(xml);
        osmd.render();
        const result: DrawnTuplet[] = [];
        for (const row of osmd.GraphicSheet.MeasureList) {
            const measure: any = row[0] as VexFlowMeasure;
            for (const voiceId of Object.keys(measure.vftuplets)) {
                measure.vftuplets[voiceId].forEach((vfTuplet: any, i: number) => {
                    const notes: any[] = measure.tuplets[voiceId][i][0].Notes;
                    result.push({
                        bracket: !!vfTuplet.bracketed, notes: notes.length, number: vfTuplet.RenderTupletNumber,
                        start: Math.round(notes[0][0].getAbsoluteTimestamp().RealValue * 4),
                    });
                });
            }
        }
        container.innerHTML = "";
        return result;
    }

    const third: DrawnTuplet = { bracket: false, notes: 3, number: true, start: 2 };
    const fourth: DrawnTuplet = { bracket: false, notes: 3, number: true, start: 3 };

    it("draws the numbers of the first two triplets without hidden ones", async () => {
        expect((await drawn(hide([]))).map(t => t.number)).to.deep.equal([true, true, false, false]);
    });

    it("doesn't draw or count hidden triplets after visible notations", async () => {
        const xml: Document = hide([0, 1, 2, 3]);
        expect(await drawn(xml)).to.deep.equal([third, fourth]);
        expect(await drawn(xml), "the same document again").to.deep.equal([third, fourth]);
    });

    it("doesn't draw their brackets", async () => {
        expect(await drawn(hide([0, 1, 2, 3], [], "yes"))).to.deep.equal([third, fourth]);
    });

    it("keeps the visible triplets whole after hidden ones with only the start after visible notations", async () => {
        expect(await drawn(hide([0, 2], [1, 3]))).to.deep.equal([third, fourth]);
    });

    it("keeps the visible triplets whole after hidden ones with only the stop after visible notations", async () => {
        expect(await drawn(hide([1, 3], [0, 2]))).to.deep.equal([third, fourth]);
    });
});
