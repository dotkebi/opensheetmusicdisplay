import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { TestUtils } from "../../../Util/TestUtils";

/** Two quarters of triplets, each with a slur over it, with the given attributes of their <tuplet> and <slur> start elements. */
function score(first: { tuplet: string, slur: string }, second: { tuplet: string, slur: string }): string {
    const note: (step: string, notations: string) => string = (step, notations) =>
        `<note><pitch><step>${step}</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>eighth</type>` +
        "<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification><stem>down</stem>" +
        `<notations>${notations}</notations></note>`;
    const triplet: (marks: { tuplet: string, slur: string }) => string = marks =>
        note("C", `<slur type="start" number="1" ${marks.slur}/><tuplet type="start" ${marks.tuplet}/>`) + note("D", "") +
        note("E", "<slur type=\"stop\" number=\"1\"/><tuplet type=\"stop\"/>");
    return "<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name>Viola</part-name></score-part></part-list>" +
        "<part id=\"P1\"><measure number=\"1\"><attributes><divisions>12</divisions><time><beats>2</beats><beat-type>4</beat-type></time>" +
        `<clef><sign>G</sign><line>2</line></clef></attributes>${triplet(first)}${triplet(second)}</measure></part></score-partwise>`;
}

/** For each tuplet drawn, the numbers of its filled rectangles (straight brackets) and paths (the arc and the number), and the
 *  number of slurs drawn. */
async function drawn(xml: string): Promise<{ rects: number[], paths: number[], slurs: number }> {
    const div: HTMLElement = TestUtils.getDivElement(document);
    div.style.width = "700px";
    const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(div);
    osmd.setOptions({ backend: "svg" });
    await osmd.load(xml);
    osmd.render();
    osmd.render(); // drawing again changes nothing
    const tuplets: Element[] = Array.from(div.querySelectorAll("g.vf-tuplet"));
    const result: { rects: number[], paths: number[], slurs: number } = {
        paths: tuplets.map(tuplet => tuplet.querySelectorAll("path").length),
        rects: tuplets.map(tuplet => tuplet.querySelectorAll("rect").length),
        slurs: div.querySelectorAll(".osmd-slur").length,
    };
    osmd.clear();
    div.remove();
    return result;
}

const curved: string = "bracket=\"yes\" line-shape=\"curved\" placement=\"above\"";
const straight: string = "bracket=\"yes\" line-shape=\"straight\" placement=\"above\"";

describe("Tuplets with a curved bracket (line-shape)", (): void => {
    it("have an arc instead of a straight bracket, which is also the slur over the same notes", async (): Promise<void> => {
        expect(await drawn(score({ slur: "placement=\"above\"", tuplet: curved }, { slur: "placement=\"above\"", tuplet: straight })))
            .to.deep.equal({ paths: [2, 1], rects: [0, 4], slurs: 1 });
    });

    it("keep a slur on the other side or with another line", async (): Promise<void> => {
        expect((await drawn(score({ slur: "placement=\"below\"", tuplet: curved },
                                  { slur: "placement=\"above\" line-type=\"dashed\"", tuplet: curved }))).slurs).to.equal(2);
    });

    it("draw no arc without a bracket", async (): Promise<void> => {
        const noBracket: string = "bracket=\"no\" line-shape=\"curved\" placement=\"above\"";
        const osmdSlurs: { slurs: number } = await drawn(score({ slur: "placement=\"above\"", tuplet: noBracket },
                                                               { slur: "placement=\"above\"", tuplet: noBracket }));
        expect(osmdSlurs.slurs).to.equal(2);
    });

    it("have the arc in the ink that is reserved over the number", async (): Promise<void> => {
        // (Herbert, Art Is Calling for Me, piano m11: a triplet's arc moved over its slur touched the composer's name)
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "700px";
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(div);
        await osmd.load(score({ slur: "placement=\"above\"", tuplet: curved }, { slur: "placement=\"above\"", tuplet: straight }));
        osmd.render();
        const [arc, line] = (osmd.GraphicSheet.MeasureList[0][0] as VexFlowMeasure).TupletNumberInk;
        const lineY: (tuplet: any) => number = tuplet => (tuplet.getYPosition() - tuplet.getNotes()[0].getStave().getYForLine(0)) / 10;
        // its top is at 3/4 of the curve's height (2.65) from its ends (0.7 under the tuplet's line)
        expect(lineY(arc.tuplet) - arc.top).to.be.closeTo(2.65 * 0.75 - 0.7, 0.01);
        expect(lineY(line.tuplet) - line.top).to.be.lessThan(1);
        osmd.clear();
        div.remove();
    });
});
