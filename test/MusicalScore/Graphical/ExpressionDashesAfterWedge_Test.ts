import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalContinuousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalContinuousDynamicExpression";
import { GraphicalExpressionDashes } from "../../../src/MusicalScore/Graphical/GraphicalExpressionDashes";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { TestUtils } from "../../Util/TestUtils";

/**
 * A dashed line with a wedge at its height ends before the wedge and goes on
 * after it up to its stop, as printed: "cresc. - - < > - - -" (Mendelssohn, Auf
 * Flügeln des Gesanges, voice m14-15; Bach/Wilhelmj, Air, m14-15). It ended at the
 * wedge.
 * Same as osmd-dart test/expression_dashes_after_wedge_test.dart.
 */
describe("A dashed line with wedges at its height", () => {
    const wedgesXml: string = `
<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">
<measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time>
<clef><sign>G</sign><line>2</line></clef></attributes>
<direction placement="below"><direction-type><words>cresc.</words></direction-type></direction>
<direction placement="below"><direction-type><dashes type="start" number="1"/></direction-type></direction>
<note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>
<note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>
<note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>
<note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>
</measure>
<measure number="2"><note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>
<direction placement="below"><direction-type><wedge type="crescendo" number="1"/></direction-type></direction>
<note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>
<direction placement="below"><direction-type><wedge type="stop" number="1"/></direction-type></direction>
<direction placement="below"><direction-type><wedge type="diminuendo" number="1"/></direction-type></direction>
<note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>
<direction placement="below"><direction-type><wedge type="stop" number="1"/></direction-type></direction>
<note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>
</measure>
<measure number="3"><note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>
<note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>
<note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>
<direction placement="below"><direction-type><dashes type="stop" number="1"/></direction-type></direction>
<note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>
</measure>
</part></score-partwise>`;

    async function render(xml: string): Promise<StaffLine> {
        const container: HTMLElement = TestUtils.getDivElement(document);
        container.style.width = "1600px";
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(xml);
        osmd.render();
        expect(osmd.GraphicSheet.MusicPages[0].MusicSystems.length).to.equal(1);
        return osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0];
    }

    it("goes on after the wedges", async () => {
        const line: StaffLine = await render(wedgesXml);
        const wedges: number[][] = [];
        for (const expression of line.AbstractExpressions) {
            if (expression instanceof GraphicalContinuousDynamicExpression && !expression.IsVerbal) {
                const xs: number[] = expression.Lines.flatMap(l => [l.Start.x, l.End.x]);
                wedges.push([Math.min(...xs), Math.max(...xs)]);
            }
        }
        expect(wedges.length).to.equal(2);
        const left: number = Math.min(...wedges.map(w => w[0]));
        const right: number = Math.max(...wedges.map(w => w[1]));
        const dashes: GraphicalExpressionDashes[] = line.ExpressionDashes;
        const last: GraphicalExpressionDashes = dashes[dashes.length - 1];
        expect(dashes[0].End.x).to.be.lessThan(left);
        expect(last.Start.x).to.be.greaterThan(right);
        expect(last.Start.x).to.be.lessThan(right + 2);
        // to its stop in the last measure
        expect(last.End.x).to.be.greaterThan(line.Measures[2].PositionAndShape.RelativePosition.x);
        for (const piece of dashes) {
            expect(piece.Start.y).to.equal(dashes[0].Start.y);
            for (const [wedgeLeft, wedgeRight] of wedges) {
                expect(piece.End.x < wedgeLeft || piece.Start.x > wedgeRight, "no line through a wedge").to.equal(true);
            }
        }
    });
});
