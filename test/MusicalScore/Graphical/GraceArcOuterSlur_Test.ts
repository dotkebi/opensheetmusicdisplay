import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { TestUtils } from "../../Util/TestUtils";

/**
 * A slur from a grace note group's first grace note to a later note, on the side of the group's arc to its main note,
 * is the outer of the two: it starts SlursStartingAtSameStaffEntryYOffset out, as from a note with two slurs. The arc is
 * drawn by the group, no GraphicalSlur, and the slur started at the arc's start (Tchaikovsky, Violin Concerto Op.35 III
 * m198 and m202, oboes: the grace notes E5 F#5 slurred below to the E5 and on to the D5; in the staff, on the web
 * clampEndPointBelow() had moved the start down already). An arc on the other side keeps the slur at its note. Same as
 * osmd-dart test/grace_arc_outer_slur_test.dart.
 */
describe("Slur from a grace note beside the group's arc", () => {
    const steps: string = "CDEFGAB";
    /** the grace notes low and the one above it, slurred (1) to the main note low and (2) on to the note below it; arc
     *  is slur 1's placement, undefined for no slur 1 */
    function score(low: string, octave: number, arc: string | undefined): string {
        const arcStart: string = arc ? `<slur number="1" placement="${arc}" type="start"/>` : "";
        const arcStop: string = arc ? `<notations><slur number="1" placement="${arc}" type="stop"/></notations>` : "";
        const up: string = steps[(steps.indexOf(low) + 1) % 7];
        const upOctave: number = low === "B" ? octave + 1 : octave;
        const down: string = steps[(steps.indexOf(low) + 6) % 7];
        const downOctave: number = low === "C" ? octave - 1 : octave;
        return `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Oboe</part-name></score-part></part-list>
<part id="P1"><measure number="1">
<attributes><divisions>4</divisions><key><fifths>0</fifths></key><time><beats>2</beats><beat-type>4</beat-type></time>
<clef><sign>G</sign><line>2</line></clef></attributes>
<note><grace slash="no"/><pitch><step>${low}</step><octave>${octave}</octave></pitch><voice>1</voice><type>16th</type>
<stem>up</stem><beam number="1">begin</beam><beam number="2">begin</beam>
<notations>${arcStart}<slur number="2" placement="below" type="start"/></notations></note>
<note><grace slash="no"/><pitch><step>${up}</step><octave>${upOctave}</octave></pitch><voice>1</voice><type>16th</type>
<stem>up</stem><beam number="1">end</beam><beam number="2">end</beam></note>
<note><pitch><step>${low}</step><octave>${octave}</octave></pitch><duration>2</duration><voice>1</voice><type>eighth</type>
<stem>up</stem><beam number="1">begin</beam>${arcStop}</note>
<note><pitch><step>${down}</step><octave>${downOctave}</octave></pitch><duration>2</duration><voice>1</voice>
<type>eighth</type><stem>up</stem><beam number="1">end</beam>
<notations><slur number="2" placement="below" type="stop"/></notations></note>
<note><rest/><duration>4</duration><voice>1</voice><type>quarter</type></note>
</measure></part></score-partwise>`;
    }

    /** the start of the slur to the note after the main note (the only GraphicalSlur: the group draws its arc itself) */
    async function slurStartY(xml: string): Promise<number> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "600px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(xml);
        osmd.render();
        const slurs: GraphicalSlur[] = osmd.GraphicSheet.MeasureList[0][0].ParentStaffLine.GraphicalSlurs;
        expect(slurs.length).to.equal(1);
        return slurs[0].bezierStartPt.y;
    }

    it("starts a slur from the arc's grace note on its side outside the arc (below the staff)", async () => {
        const alone: number = await slurStartY(score("C", 4, undefined));
        const outside: number = await slurStartY(score("C", 4, "below"));
        expect(outside - alone, `start ${outside}, ${alone} without the arc`).to.be.closeTo(0.8, 1e-6);
    });

    it("keeps the slur at its note beside an arc on the other side (below the staff)", async () => {
        const alone: number = await slurStartY(score("C", 4, undefined));
        expect(await slurStartY(score("C", 4, "above"))).to.be.closeTo(alone, 1e-6);
    });

    it("starts the slur from the arc's grace note in the staff, Op.35 III m198, outside the arc", async () => {
        const alone: number = await slurStartY(score("E", 5, undefined));
        const outside: number = await slurStartY(score("E", 5, "below"));
        // clampEndPointBelow() puts both at the staff's lower half; the arc's start is at the grace E5's head
        expect(outside).to.be.at.least(alone - 1e-6);
        expect(outside).to.be.at.least(2.5 - 1e-6);
    });
});
