import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/**
 * A grace note group with a slur to its main note on each side draws both (Kern, Can't Help Lovin' Dat Man m62, piano
 * left hand: each grace B♭1 has an arc below to B♭1 and one above to B♭2 of the octave). The group drew the first slur's
 * arc only. The second one starts at the end of the grace note's stem where that stands on its side, and ends over the main
 * note's outer notehead. Two slurs on the same side stay one arc. Same as osmd-dart test/grace_second_slur_test.dart.
 */
describe("Grace note group with a slur on each side", () => {
    const slur: (type: string, number: number, placement: string) => string = (type: string, number: number, placement: string): string =>
        placement ? `<slur type="${type}" number="${number}" placement="${placement}"/>` : "";
    const grace: (step: string, octave: number, slurs: string) => string = (step: string, octave: number, slurs: string): string => `
<note><grace slash="yes"/><pitch><step>${step}</step><octave>${octave}</octave></pitch><voice>1</voice><type>eighth</type>
<stem>up</stem><notations>${slurs}</notations></note>`;
    const score: (graces: string, second: string) => string = (graces: string, second: string): string =>
        `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
<part id="P1"><measure number="1">
<attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>2</beats><beat-type>4</beat-type></time>
<clef><sign>F</sign><line>4</line></clef></attributes>
<note><rest/><duration>1</duration><voice>1</voice><type>quarter</type></note>
${graces}
<note><pitch><step>B</step><octave>1</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type><stem>up</stem>
<notations><slur type="stop" number="1"/></notations></note>
<note><chord/><pitch><step>B</step><octave>2</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type><stem>up</stem>
<notations>${second ? "<slur type=\"stop\" number=\"2\"/>" : ""}</notations></note>
</measure></part></score-partwise>`;
    /** The slurs of the grace note B1 to B1 (below) and to B2, placed `second` ("": none). */
    const oneGrace: (second: string) => string = (second: string): string =>
        score(grace("B", 1, slur("start", 1, "below") + slur("start", 2, second)), second);

    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    async function render(xml: string): Promise<{ main: any, group: any }> {
        container = TestUtils.getDivElement(document);
        container.style.width = "600px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(xml);
        osmd.render();
        for (const entry of osmd.GraphicSheet.MeasureList[0][0].staffEntries) {
            for (const gve of entry.graphicalVoiceEntries as VexFlowVoiceEntry[]) {
                const note: any = gve.vfStaveNote;
                const group: any = note?.getModifiers().find((m: any) => m.getCategory() === "gracenotegroups");
                if (group) {
                    return { main: note, group };
                }
            }
        }
        throw new Error("no grace note group");
    }

    const arcs: () => SVGPathElement[] = (): SVGPathElement[] =>
        Array.from(container.querySelectorAll<SVGPathElement>("g.vf-stavetie path"));

    it("draws the arc above from the stem's end to the top notehead, and the one below as alone", async () => {
        await render(oneGrace(""));
        const alone: string[] = arcs().map(path => path.getAttribute("d"));
        expect(alone.length).to.equal(1);
        osmd.clear();
        container.remove();

        const { main, group } = await render(oneGrace("above"));
        const drawn: SVGPathElement[] = arcs();
        expect(drawn.length).to.equal(2);
        expect(drawn[0].getAttribute("d")).to.equal(alone[0]);
        const box: DOMRect = drawn[1].getBBox();
        const graceNote: any = group.getGraceNotes()[0];
        const stemEnd: number = graceNote.getStemExtents().topY;
        expect(box.x).to.be.closeTo(graceNote.getStemX(), 0.5);
        expect(box.y + box.height).to.be.at.most(stemEnd, "above the stem's end");
        const top: number = main.getYs().indexOf(Math.min(...main.getYs()));
        const head: any = main.note_heads[top];
        const right: number = box.x + box.width;
        expect(right).to.be.greaterThan(head.getAbsoluteX());
        expect(right).to.be.lessThan(head.getAbsoluteX() + head.getWidth() / 2);
        expect(box.y).to.be.lessThan(main.getYs()[top] - 5, "over the head");
    });

    it("keeps one arc for two slurs on the same side", async () => {
        const { group } = await render(oneGrace("below"));
        expect(group.second_slur).to.equal(null);
        expect(arcs().length).to.equal(1);
    });

    it("starts the arc at the grace note its slur starts at", async () => {
        const { group } = await render(score(
            grace("C", 2, slur("start", 1, "below")) + grace("D", 2, slur("start", 2, "above")), "above"));
        expect(group.second_slur.last_note).to.equal(group.getGraceNotes()[1]);
        expect(arcs().length).to.equal(2);
    });
});
