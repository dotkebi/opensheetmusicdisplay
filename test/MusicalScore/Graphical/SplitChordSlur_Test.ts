import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";
import { NoteEnum } from "../../../src/Common/DataObjects/Pitch";
import { TestUtils } from "../../Util/TestUtils";

describe("Parallel chord slurs at a system break", () => {
    const xml: string = `<score-partwise version="4.0">
  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>2</divisions>
        <key><fifths>-1</fifths></key>
        <time><beats>2</beats><beat-type>4</beat-type></time>
        <clef><sign>F</sign><line>4</line></clef>
      </attributes>
      <note><rest/><duration>2</duration><type>quarter</type></note>
      <note><pitch><step>C</step><octave>3</octave></pitch>
        <duration>2</duration><type>quarter</type><stem>down</stem>
        <notations><slur type="start" number="4" placement="below"/></notations></note>
      <note><chord/><pitch><step>E</step><octave>3</octave></pitch>
        <duration>2</duration><type>quarter</type><stem>down</stem>
        <notations><slur type="start" number="3" placement="above"/></notations></note>
      <note><chord/><pitch><step>G</step><octave>3</octave></pitch>
        <duration>2</duration><type>quarter</type><stem>down</stem>
        <notations><slur type="start" number="2" placement="above"/></notations></note>
      <note><chord/><pitch><step>B</step><alter>-1</alter><octave>3</octave></pitch>
        <duration>2</duration><type>quarter</type><stem>down</stem>
        <notations><slur type="start" number="1" placement="above"/></notations></note>
    </measure>
    <measure number="2">
      <print new-system="yes"/>
      <note><pitch><step>F</step><octave>3</octave></pitch>
        <duration>1</duration><type>eighth</type><stem>down</stem>
        <notations><slur type="stop" number="3" placement="above"/><slur type="stop" number="4" placement="below"/></notations></note>
      <note><chord/><pitch><step>A</step><octave>3</octave></pitch>
        <duration>1</duration><type>eighth</type><stem>down</stem>
        <notations><slur type="stop" number="1" placement="above"/><slur type="stop" number="2" placement="above"/></notations></note>
      <note><rest/><duration>1</duration><type>eighth</type></note>
      <note><rest/><duration>2</duration><type>quarter</type></note>
    </measure>
  </part>
</score-partwise>`;

    const below: string = xml.replace(/number="([23])" placement="above"/g, 'number="$1" placement="below"')
        .replace(/<stem>down/g, "<stem>up");
    for (const [split, above] of [[true, true], [false, true], [true, false], [false, false]]) {
        it(`uses the head of each note (break=${split}, above=${above})`, async () => {
            const div: HTMLElement = TestUtils.getDivElement(document);
            div.style.width = "820px";
            const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
            osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = split;
            await osmd.load(above ? xml : below);
            osmd.render();
            const systems: MusicSystem[] = osmd.GraphicSheet.MusicPages[0].MusicSystems;
            expect(systems).toHaveLength(split ? 2 : 1);
            const outgoing: GraphicalSlur[] = systems[0].StaffLines[0].GraphicalSlurs;
            const incoming: GraphicalSlur[] = systems[systems.length - 1].StaffLines[0].GraphicalSlurs;
            expect(outgoing).toHaveLength(4);
            expect(incoming).toHaveLength(4);
            // The outer B flat shares the A with the G. Find the matching piece by its slur.
            for (const [from, to, y] of [[NoteEnum.E, NoteEnum.F, 1.2], [NoteEnum.G, NoteEnum.A, 0.2]]) {
                const start: GraphicalSlur = outgoing.find(s => s.slur.StartNote.Pitch.FundamentalNote === from);
                const end: GraphicalSlur = incoming.find(s => s.slur === start.slur);
                expect(end.slur.EndNote.Pitch.FundamentalNote).toBe(to);
                const startY: number = above ? y : y + 0.6;
                expect(start.bezierStartPt.y).toBeCloseTo(startY);
                expect(end.bezierEndPt.y).toBeCloseTo(startY - 0.5);
                for (const piece of [start, end]) {
                    expect(piece.bezierEndPt.x - piece.bezierStartPt.x).toBeGreaterThanOrEqual(0.49);
                }
            }
            expect(outgoing.find(s => s.slur.StartNote.Pitch.FundamentalNote === NoteEnum.B).bezierStartPt.y).toBeLessThan(-0.5);
            expect(incoming.find(s => s.slur.StartNote.Pitch.FundamentalNote === NoteEnum.C).bezierEndPt.y).toBeGreaterThan(1);
        });
    }
});
