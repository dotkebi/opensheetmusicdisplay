import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalInstantaneousTempoExpression } from "../../../src/MusicalScore/Graphical/GraphicalInstantaneousTempoExpression";
import { GraphicalUnknownExpression } from "../../../src/MusicalScore/Graphical/GraphicalUnknownExpression";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";

/**
 * "Fin" written on the right hand on the third beat, where only the left hand has a note, was interpolated between the
 * right hand's notes of its measure and the next one, so it was drawn near the next measure's first note and stacked
 * with the "1er Couplet" above it (Couperin, Concerts royaux II Échos m16). It is now drawn at the left hand's note.
 */
describe("Words at a time only another staff of the instrument plays", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    let staffLines: StaffLine[];
    let wordsX: Map<string, number>;
    let wordsLeft: Map<string, number>;
    const entryX: (measure: GraphicalMeasure, index: number) => number = (measure, index) =>
        measure.PositionAndShape.RelativePosition.x + measure.staffEntries[index].PositionAndShape.RelativePosition.x;

    beforeAll(async () => {
        container = document.createElement("div");
        container.style.width = "1300px";
        document.body.appendChild(container);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_words_anchor_other_staff_same_time.musicxml"));
        osmd.render();
        staffLines = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines;
        wordsX = new Map();
        wordsLeft = new Map();
        for (const expression of staffLines[1].AbstractExpressions) {
            if (expression instanceof GraphicalUnknownExpression) {
                wordsX.set(expression.Label.Label.text, expression.Label.PositionAndShape.RelativePosition.x);
                wordsLeft.set(expression.Label.Label.text, expression.Label.PositionAndShape.BorderLeft);
            }
        }
    });
    afterAll(() => {
        container.remove();
    });

    it("are drawn at the other staff's note", () => {
        // m1: the left hand's D2 on the third beat
        expect(wordsX.get("Fin")).to.be.closeTo(entryX(staffLines[2].Measures[0], 1), 0.001);
        expect(wordsX.get("Fin")).to.be.lessThan(staffLines[1].Measures[1].PositionAndShape.RelativePosition.x);
    });

    it("stay at a note of their own staff, not left of its measure", () => {
        // (centered on the note, "Couplet" would start left of the barline: it starts at the measure, see
        //   WordsMeasureStart_Test)
        const measure: GraphicalMeasure = staffLines[1].Measures[1];
        const start: number = measure.PositionAndShape.RelativePosition.x + measure.beginInstructionsWidth;
        const expected: number = Math.max(entryX(measure, 0), start - wordsLeft.get("Couplet"));
        expect(wordsX.get("Couplet")).to.be.closeTo(expected, 0.01);
    });

    it("do not use a note of another instrument", () => {
        // m2 third beat: only the violin plays, so the right hand's notes are still interpolated (2/3 of the way to m3)
        const left: number = entryX(staffLines[1].Measures[1], 0);
        const right: number = entryX(staffLines[1].Measures[2], 0);
        expect(wordsX.get("doux")).to.be.closeTo(left + (right - left) * 2 / 3, 0.001);
        expect(Math.abs(wordsX.get("doux") - entryX(staffLines[0].Measures[1], 2))).to.be.greaterThan(0.001);
    });

    // Fauré, Élégie Op. 24, piano part m30: "a tempo" above the right hand at the first 32nd, which is written on the left
    //   hand's staff, was in the middle of the measure on the app. In the full score the words are at the piano's own staff.
    it("tempo words above the system are drawn at the other staff's note", async () => {
        const xml: string =
            "<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name>Piano</part-name></score" +
            "-part></part-list><part id=\"P1\"><measure number=\"1\"><attributes><divisions>4</divisions><time><b" +
            "eats>4</beats><beat-type>4</beat-type></time><staves>2</staves><clef number=\"1\"><sign>G</sign><lin" +
            "e>2</line></clef><clef number=\"2\"><sign>F</sign><line>4</line></clef></attributes><note><pitch><st" +
            "ep>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><staf" +
            "f>1</staff></note><note><pitch><step>D</step><octave>5</octave></pitch><duration>8</duration><voice>" +
            "1</voice><type>half</type><staff>1</staff></note><note><pitch><step>E</step><octave>5</octave></pitc" +
            "h><duration>4</duration><voice>1</voice><type>quarter</type><staff>1</staff></note><backup><duration" +
            ">16</duration></backup><note><pitch><step>C</step><octave>3</octave></pitch><duration>4</duration><v" +
            "oice>5</voice><type>quarter</type><staff>2</staff></note><note><pitch><step>D</step><octave>3</octav" +
            "e></pitch><duration>1</duration><voice>5</voice><type>16th</type><staff>2</staff></note><note><pitch" +
            "><step>E</step><octave>3</octave></pitch><duration>1</duration><voice>5</voice><type>16th</type><sta" +
            "ff>2</staff></note><note><pitch><step>F</step><octave>3</octave></pitch><duration>1</duration><voice" +
            ">5</voice><type>16th</type><staff>2</staff></note><note><pitch><step>G</step><octave>3</octave></pit" +
            "ch><duration>1</duration><voice>5</voice><type>16th</type><staff>2</staff></note><direction placemen" +
            "t=\"above\"><direction-type><words font-style=\"italic\">a tempo</words></direction-type><staff>1</s" +
            "taff></direction><note><pitch><step>A</step><octave>3</octave></pitch><duration>4</duration><voice>5" +
            "</voice><type>quarter</type><staff>2</staff></note><note><pitch><step>B</step><octave>3</octave></pi" +
            "tch><duration>4</duration><voice>5</voice><type>quarter</type><staff>2</staff></note></measure></par" +
            "t></score-partwise>";
        const div: HTMLElement = document.createElement("div");
        div.style.width = "1300px";
        document.body.appendChild(div);
        const display: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(div);
        await display.load(xml);
        display.render();
        const lines: StaffLine[] = display.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines;
        const words: GraphicalInstantaneousTempoExpression = lines[0].AbstractExpressions.find(
            e => e instanceof GraphicalInstantaneousTempoExpression) as GraphicalInstantaneousTempoExpression;
        // the left hand's quarter after its four 16ths
        expect(words.GraphicalLabel.PositionAndShape.RelativePosition.x).to.be.closeTo(entryX(lines[1].Measures[0], 5), 0.001);
        div.remove();
    });
});
