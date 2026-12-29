import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { TestUtils } from "../../Util/TestUtils";

/**
 * A trill over the last note of a slur is raised over the slur after the slurs are laid out. The next layout measures its sky
 * lines without that raise: render() took it back, renderAsync() didn't, so the slur of a second render went up over the
 * raised trill, a loop over C6-B5 (Quantz, Flute Concerto QV 5:174 II m48, m55 in the web app, which renders again with
 * renderAsync()).
 */
describe("Slur to a trilled note rendered again", () => {
    const score: string = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <part-list><score-part id="P1"><part-name>Flute</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time>
        <clef><sign>G</sign><line>2</line></clef></attributes>
      <note><pitch><step>C</step><octave>6</octave></pitch><duration>2</duration><voice>1</voice><type>half</type>
        <notations><slur number="1" type="start" placement="above"/></notations></note>
      <note><pitch><step>B</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><type>half</type>
        <notations><slur number="1" type="stop"/><ornaments><trill-mark placement="above"/></ornaments></notations></note>
    </measure>
  </part>
</score-partwise>`;

    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "700px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(score);
        osmd.render();
    });

    function curve(): number[] {
        const [slur]: GraphicalSlur[] = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0].GraphicalSlurs;
        return [slur.bezierStartPt, slur.bezierStartControlPt, slur.bezierEndControlPt, slur.bezierEndPt].map(point => point.y);
    }

    function expectSameCurve(first: number[]): void {
        curve().forEach((y, i) => expect(y, `point ${i}`).to.be.closeTo(first[i], 0.01));
    }

    it("keeps its curve with render()", () => {
        const first: number[] = curve();
        osmd.render();
        expectSameCurve(first);
    });

    it("keeps its curve with renderAsync()", async () => {
        const first: number[] = curve();
        await osmd.renderAsync();
        expectSameCurve(first);
        await osmd.renderAsync();
        expectSameCurve(first);
    });
});
