import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Tchaikovsky, Violin Concerto Op.35 III m198 and m202 Oboes: voice 1's slur below from the grace E5 to the D5 goes
 * around the grace notes' arc to the E5, down to voice 2's whole-measure rest drawn in the middle of the measure, and
 * touched it. The rest gives way: it moves down by half lines until the slur is a quarter of a space away. A rest under
 * slurs above keeps its line. On the web only (VexFlowMeasure.moveCenteredRestsClearOfSlurs()).
 */
describe("Whole-measure rest under another voice's slur", () => {
    const measure: (slurPlacement: string) => string = (slurPlacement: string): string => `
<note><rest measure="yes"/><duration>8</duration><voice>2</voice><type>whole</type></note>
<backup><duration>8</duration></backup>
<note><grace slash="no"/><pitch><step>E</step><octave>5</octave></pitch><voice>1</voice><type>16th</type><stem>up</stem>
<beam number="1">begin</beam><beam number="2">begin</beam>
<notations><slur number="1" placement="${slurPlacement}" type="start"/><slur number="2" placement="${slurPlacement}" type="start"/></notations></note>
<note><grace slash="no"/><pitch><step>F</step><alter>1</alter><octave>5</octave></pitch><voice>1</voice><type>16th</type><stem>up</stem>
<beam number="1">end</beam><beam number="2">end</beam></note>
<note><pitch><step>E</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><type>eighth</type><stem>up</stem>
<beam number="1">begin</beam><notations><slur number="1" placement="${slurPlacement}" type="stop"/></notations></note>
<note><pitch><step>D</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><type>eighth</type><stem>up</stem>
<beam number="1">end</beam><notations><slur number="2" placement="${slurPlacement}" type="stop"/></notations></note>
<note><rest/><duration>4</duration><voice>1</voice><type>quarter</type></note>`;
    const score: (slurPlacement: string) => string = (slurPlacement: string): string => `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Oboes</part-name></score-part></part-list>
<part id="P1"><measure number="1">
<attributes><divisions>4</divisions><key><fifths>1</fifths></key><time><beats>2</beats><beat-type>4</beat-type></time>
<clef><sign>G</sign><line>2</line></clef></attributes>
<note><pitch><step>B</step><octave>4</octave></pitch><duration>8</duration><voice>1</voice><type>half</type><stem>down</stem></note>
</measure>
<measure number="2">${measure(slurPlacement)}</measure>
<measure number="3"><note><pitch><step>B</step><octave>4</octave></pitch><duration>8</duration><voice>1</voice><type>half</type>
<stem>down</stem></note></measure>
</part></score-partwise>`;

    let osmd: OpenSheetMusicDisplay;
    async function render(xml: string): Promise<void> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "600px";
        osmd = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(xml);
        osmd.render();
    }

    /** the whole-measure rest of the second measure, and its ink's top and bottom and the slurs' ink over its width
     *  (staff line units, down from the top line) */
    function restAndSlurs(): { line: number, top: number, bottom: number, slurTop: number, slurBottom: number } {
        const second: any = osmd.GraphicSheet.MeasureList[1][0];
        const rest: any = second.staffEntries.flatMap((entry: any) => entry.graphicalVoiceEntries as VexFlowVoiceEntry[])
            .map((gve: VexFlowVoiceEntry) => gve.vfStaveNote).find((note: any) => note.isRest() && note.isCenterAligned());
        expect(rest, "the centered whole-measure rest").to.not.equal(undefined);
        const box: any = rest.getBoundingBox();
        const left: number = (box.getX() + rest.getXShift()) / 10;
        const right: number = left + box.getW() / 10;
        const line: any = second.ParentStaffLine;
        let slurTop: number = Infinity;
        let slurBottom: number = -Infinity;
        for (const slur of line.GraphicalSlurs as GraphicalSlur[]) {
            for (let i: number = 0; i <= 256; i++) {
                const point: PointF2D = slur.calculateCurvePointAtIndex(i / 256);
                const x: number = line.PositionAndShape.AbsolutePosition.x + point.x;
                if (x >= left && x <= right) {
                    slurTop = Math.min(slurTop, point.y - GraphicalSlur.thickness);
                    slurBottom = Math.max(slurBottom, point.y + GraphicalSlur.thickness);
                }
            }
        }
        // a whole rest hangs half a space from its line: line L is 5 - L units down from the top line
        const keyLine: number = rest.getKeyLine(0);
        return { line: keyLine, top: 5 - keyLine, bottom: 5 - keyLine + 0.5, slurTop, slurBottom };
    }

    it("moves the rest down clear of the slur below over it", async () => {
        await render(score("below"));
        const { line, top, slurBottom } = restAndSlurs();
        expect(slurBottom, "a slur runs over the rest").to.be.greaterThan(-Infinity);
        expect(top, `rest on line ${line}`).to.be.at.least(slurBottom + 0.25 - 1e-9);
        expect(line).to.be.lessThan(2);
    });

    it("keeps the rest's line under slurs above", async () => {
        await render(score("above"));
        expect(restAndSlurs().line).to.equal(2);
    });
});
