import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { BoundingBox } from "../../../src/MusicalScore/Graphical/BoundingBox";
import { GraphicalInstantaneousTempoExpression } from "../../../src/MusicalScore/Graphical/GraphicalInstantaneousTempoExpression";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { ContinuousTempoExpression } from "../../../src/MusicalScore/VoiceData/Expressions/ContinuousExpressions/ContinuousTempoExpression";
import { TestUtils } from "../../Util/TestUtils";

/**
 * The words of a gradual tempo change above the staff start at their note, as below it (Schumann, Die beiden Grenadiere m17, m77:
 * "ritardando" above the voice, centered on its note, began a beat before the piano's below). Other tempo words stay centered, as
 * does a word whose dashed line would have no room after it (Pergolesi, Ogni pena più spietata, voice m126).
 * Same as osmd-dart test/gradual_tempo_words_start_test.dart.
 */
describe("Words of a gradual tempo change", () => {
    it("are told by the words", () => {
        for (const words of ["rit.", "ritardando", "poco rit.", "molto riten.", "rall:", "poco a poco accel.", "Allargando",
                             "stringendo poco a poco"]) {
            expect(ContinuousTempoExpression.isGradualTempoChange(words), words).to.equal(true);
        }
        for (const words of ["a tempo", "meno mosso", "Lento", "Allegro", "spirito", "ritmico", "", undefined]) {
            expect(ContinuousTempoExpression.isGradualTempoChange(words), words).to.equal(false);
        }
    });

    it("start at their note", async () => {
        const note: string = "<note><pitch><step>B</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice>" +
            "<type>quarter</type></note>";
        const words: (text: string) => string = text =>
            `<direction placement="above"><direction-type><words>${text}</words></direction-type></direction>`;
        const dashes: (type: string) => string = type =>
            `<direction placement="above"><direction-type><dashes type="${type}" number="1"/></direction-type></direction>`;
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1000px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load("<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\"><part-list><score-part id=\"P\">" +
            "<part-name>X</part-name></score-part></part-list><part id=\"P\"><measure number=\"1\"><attributes><divisions>1</divisions>" +
            "<time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>" +
            note + note + words("ritardando") + note + note + "</measure><measure number=\"2\">" +
            note + note + words("a tempo") + note + note + "</measure><measure number=\"3\">" +
            note + note + words("poco ritardando") + dashes("start") + note + dashes("stop") + note + "</measure></part></score-partwise>");
        osmd.render();
        const line: StaffLine = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0];
        // (left, right) end of the words from their note
        const extent: (measure: number, text: string) => [number, number] = (measure, text) => {
            const box: BoundingBox = (line.AbstractExpressions.find(e => e instanceof GraphicalInstantaneousTempoExpression &&
                e.Label.Label.text === text) as GraphicalInstantaneousTempoExpression).Label.PositionAndShape;
            const m: GraphicalMeasure = line.Measures[measure];
            const x: number = m.PositionAndShape.RelativePosition.x + m.staffEntries[2].PositionAndShape.RelativePosition.x;
            return [box.RelativePosition.x + box.BorderLeft - x, box.RelativePosition.x + box.BorderRight - x];
        };
        const [left, right] = extent(0, "ritardando");
        expect(left).to.be.within(-1, 1);
        expect(right).to.be.greaterThan(4);
        expect(extent(1, "a tempo")[0], "centered").to.be.lessThan(-1);
        expect(extent(2, "poco ritardando")[0], "no room for its dashes").to.be.lessThan(-2);
    });
});
