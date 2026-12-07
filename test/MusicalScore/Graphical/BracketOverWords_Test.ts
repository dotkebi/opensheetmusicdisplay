import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalUnknownExpression } from "../../../src/MusicalScore/Graphical/GraphicalUnknownExpression";
import { GraphicalExpressionDashes } from "../../../src/MusicalScore/Graphical/GraphicalExpressionDashes";
import { TestUtils } from "../../Util/TestUtils";

/**
 * A bracket that ends before its words do is drawn over the words, its hooks before and after them: C.P.E. Bach, Concerto
 * in A major Wq 172 III m276 (cello), "Vc.Conc.tacet" with a bracket from the second beat to the start of the next measure.
 * The line after the words had no room and the bracket was not drawn at all.
 */
describe("A bracket shorter than its words", () => {
    const xml: string = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <part-list><score-part id="P1"><part-name>Violoncello</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1"><attributes><divisions>24</divisions><time><beats>2</beats><beat-type>4</beat-type></time>
      <clef><sign>G</sign><line>2</line></clef></attributes>
      <note><pitch><step>B</step><octave>4</octave></pitch><duration>48</duration><type>half</type></note></measure>
    <measure number="2">
      <direction placement="above"><direction-type><bracket type="start" number="1" line-end="down" line-type="solid"/></direction-type>
        <offset>24</offset></direction>
      <direction placement="above"><direction-type><words>Vc.Conc.tacet</words></direction-type><offset>24</offset></direction>
      <note><pitch><step>B</step><octave>5</octave></pitch><duration>12</duration><type>eighth</type></note>
      <note><rest/><duration>12</duration><type>eighth</type></note>
      <note><pitch><step>B</step><octave>4</octave></pitch><duration>24</duration><type>quarter</type></note></measure>
    <measure number="3">
      <direction placement="above"><direction-type><bracket type="stop" number="1" line-end="down" line-type="solid"/></direction-type></direction>
      <note><pitch><step>E</step><octave>5</octave></pitch><duration>48</duration><type>half</type></note></measure>
  </part>
</score-partwise>`;

    it("is drawn over the words of Wq 172 III m276 with its hooks", async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1000px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(xml);
        osmd.render();
        const staffLine: any = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0];
        const words: GraphicalUnknownExpression = staffLine.AbstractExpressions.find(
            (e: any) => e instanceof GraphicalUnknownExpression && e.Label.Label.text === "Vc.Conc.tacet");
        const box: any = words.Label.PositionAndShape;
        const lines: GraphicalExpressionDashes[] = staffLine.ExpressionDashes;
        expect(lines.length).to.equal(1);
        const line: GraphicalExpressionDashes = lines[0];
        expect(line.Start.x).to.be.closeTo(box.RelativePosition.x + box.BorderLeft, 0.01);
        expect(line.End.x).to.be.closeTo(box.RelativePosition.x + box.BorderRight, 0.01);
        expect(line.Start.y, "over the text").to.be.lessThan(box.RelativePosition.y + box.BorderTop);
        expect(line.StartHook).to.equal(GraphicalExpressionDashes.HookLength);
        expect(line.EndHook).to.equal(GraphicalExpressionDashes.HookLength);
        osmd.clear();
        div.remove();
    });

    // m280 of the same movement where m281 starts a system: the words reach the end of their system and the bracket stops at
    //   the start of the next one. Neither system had room for a line and the bracket was not drawn.
    it("is drawn over its words at the end of a system when it stops at the start of the next one", async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "520px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
        await osmd.load(xml.replace("<measure number=\"3\">", "<measure number=\"3\"><print new-system=\"yes\"/>"));
        osmd.render();
        const systems: any[] = osmd.GraphicSheet.MusicPages[0].MusicSystems;
        expect(systems.length).to.equal(2);
        const staffLine: any = systems[0].StaffLines[0];
        const words: GraphicalUnknownExpression = staffLine.AbstractExpressions.find(
            (e: any) => e instanceof GraphicalUnknownExpression && e.Label.Label.text === "Vc.Conc.tacet");
        const box: any = words.Label.PositionAndShape;
        const lastMeasure: any = staffLine.Measures[staffLine.Measures.length - 1];
        const measureEnd: number = lastMeasure.PositionAndShape.RelativePosition.x + lastMeasure.PositionAndShape.Size.width;
        expect(measureEnd - (box.RelativePosition.x + box.BorderRight), "the words reach the end of the system").to.be.lessThan(1.5);
        const lines: GraphicalExpressionDashes[] = staffLine.ExpressionDashes;
        expect(lines.length).to.equal(1);
        const line: GraphicalExpressionDashes = lines[0];
        expect(line.Start.x).to.be.closeTo(box.RelativePosition.x + box.BorderLeft, 0.01);
        expect(line.End.x).to.be.closeTo(box.RelativePosition.x + box.BorderRight, 0.01);
        expect(line.Start.y, "over the text").to.be.lessThan(box.RelativePosition.y + box.BorderTop);
        expect(line.StartHook).to.equal(GraphicalExpressionDashes.HookLength);
        expect(line.EndHook).to.equal(GraphicalExpressionDashes.HookLength);
        expect(systems[1].StaffLines[0].ExpressionDashes.length).to.equal(0);
        osmd.clear();
        div.remove();
    });
});
