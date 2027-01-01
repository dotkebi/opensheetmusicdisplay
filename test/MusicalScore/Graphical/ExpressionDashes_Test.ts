import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { GraphicalInstantaneousTempoExpression } from "../../../src/MusicalScore/Graphical/GraphicalInstantaneousTempoExpression";
import { GraphicalUnknownExpression } from "../../../src/MusicalScore/Graphical/GraphicalUnknownExpression";
import { GraphicalExpressionDashes } from "../../../src/MusicalScore/Graphical/GraphicalExpressionDashes";
import { GraphicalContinuousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalContinuousDynamicExpression";
import { ContinuousDynamicExpression } from "../../../src/MusicalScore/VoiceData/Expressions/ContinuousExpressions/ContinuousDynamicExpression";
import { UnknownExpression } from "../../../src/MusicalScore/VoiceData/Expressions/UnknownExpression";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { GraphicalStaffEntry } from "../../../src/MusicalScore/Graphical/GraphicalStaffEntry";
import { TestUtils } from "../../Util/TestUtils";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";

/**
 * Dashed lines after words (MusicXML <dashes>, e.g. "rit. - - -" in O cessate di piagarmi, Canto m17):
 * a <dashes> start/stop draws a dashed line from the text to the stop position, whether the dashes are in
 * the words' <direction> or in a separate one (written before or after the words).
 */
describe("Expression dashes", () => {
    const attributes: string = `<attributes><divisions>4</divisions><time><beats>6</beats><beat-type>8</beat-type></time>
        <clef><sign>G</sign><line>2</line></clef></attributes>`;
    // a quarter B4 tied to a 16th B4, a 16th A4 and a dotted quarter G4 (Canto m17)
    const m17Notes: string = `
      <note><pitch><step>B</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
      __WORDS__
      <note><pitch><step>B</step><octave>4</octave></pitch><duration>1</duration><type>16th</type></note>
      <note><pitch><step>A</step><octave>4</octave></pitch><duration>1</duration><type>16th</type></note>
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>6</duration><type>quarter</type><dot/></note>`;
    const filler: string = "<note><pitch><step>G</step><octave>4</octave></pitch><duration>12</duration><type>half</type><dot/></note>";

    function singleStaffScore(measure2: string, leadingDirections: string = "", extraMeasures: string = ""): string {
        return `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <part-list><score-part id="P1"><part-name>Canto</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">${attributes}${filler}</measure>
    <measure number="2">${leadingDirections}${measure2}</measure>
    ${extraMeasures}
  </part>
</score-partwise>`;
    }

    async function render(xml: string, configure?: (osmd: OpenSheetMusicDisplay) => void): Promise<OpenSheetMusicDisplay> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1000px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        configure?.(osmd);
        await osmd.load(xml);
        osmd.render();
        return osmd;
    }

    function staffLines(osmd: OpenSheetMusicDisplay, system: number = 0): StaffLine[] {
        return osmd.GraphicSheet.MusicPages[0].MusicSystems[system].StaffLines;
    }

    function tempoLabels(staffLine: StaffLine): GraphicalInstantaneousTempoExpression[] {
        return Array.from(new Set(staffLine.AbstractExpressions.filter(
            (expression) => expression instanceof GraphicalInstantaneousTempoExpression) as GraphicalInstantaneousTempoExpression[]));
    }

    /** x of a staff entry of measure 2, relative to the staffline */
    function staffEntryX(staffLine: StaffLine, measureNumber: number, entryIndex: number): number {
        const measure: GraphicalMeasure = staffLine.Measures.find((m) => m.MeasureNumber === measureNumber);
        const entry: GraphicalStaffEntry = measure.staffEntries[entryIndex];
        return measure.PositionAndShape.RelativePosition.x + entry.PositionAndShape.RelativePosition.x;
    }

    function labelRight(label: GraphicalInstantaneousTempoExpression | GraphicalUnknownExpression): number {
        return label.Label.PositionAndShape.RelativePosition.x + label.Label.PositionAndShape.BorderMarginRight;
    }

    const separateDashes: string =
        "<direction placement=\"above\"><direction-type><dashes type=\"start\" number=\"1\"/></direction-type><offset>3</offset></direction>" +
        "<direction placement=\"above\"><direction-type><dashes type=\"stop\" number=\"1\"/></direction-type><offset>6</offset></direction>";
    const italicRit: string = "<direction placement=\"above\"><direction-type><words font-style=\"italic\">rit.</words></direction-type>" +
        "<offset>-1</offset></direction>";

    it("draws dashes from a separate direction (written before the words) from the text to the stop position", async () => {
        const osmd: OpenSheetMusicDisplay = await render(singleStaffScore(m17Notes.replace("__WORDS__", italicRit), separateDashes));
        const line: StaffLine = staffLines(osmd)[0];
        const labels: GraphicalInstantaneousTempoExpression[] = tempoLabels(line);
        expect(labels.map((l) => l.Label.Label.text)).to.deep.equal(["rit."]);
        expect(line.ExpressionDashes.length, "one dashed line").to.equal(1);
        const dashes: GraphicalExpressionDashes = line.ExpressionDashes[0];
        expect(dashes.Start.x, "starts after the text").to.be.greaterThan(labelRight(labels[0]));
        const stopX: number = staffEntryX(line, 2, 3); // the dotted quarter G4 at the stop offset
        expect(dashes.End.x, "ends before the stop note").to.be.at.most(stopX);
        expect(dashes.End.x, "reaches the stop note").to.be.at.least(stopX - 1);
        expect(dashes.End.x - dashes.Start.x, "visible length").to.be.greaterThan(1);
        const box: { RelativePosition: { y: number }, BorderTop: number, BorderBottom: number } = labels[0].Label.PositionAndShape;
        expect(dashes.Start.y, "at the height of the text").to.be.within(
            box.RelativePosition.y + box.BorderTop, box.RelativePosition.y + box.BorderBottom);
        expect(dashes.calculateStrokes(osmd.EngravingRules).length, "several dashes").to.be.greaterThan(1);
        const svgDashes: NodeListOf<Element> = (osmd as any).container.querySelectorAll("g.vf-expression-dashes");
        expect(svgDashes.length, "drawn").to.equal(1);
    });

    it("draws dashes given in the same direction as the words", async () => {
        const words: string = "<direction placement=\"above\"><direction-type><words>rit.</words></direction-type>" +
            "<direction-type><dashes type=\"start\" number=\"1\"/></direction-type></direction>";
        const stop: string = "<direction placement=\"above\"><direction-type><dashes type=\"stop\" number=\"1\"/></direction-type></direction>";
        const measure2: string = m17Notes.replace("__WORDS__", "").replace(
            "<note><pitch><step>B</step><octave>4</octave></pitch><duration>4</duration>",
            `${words}<note><pitch><step>B</step><octave>4</octave></pitch><duration>4</duration>`).replace(
            "<note><pitch><step>G</step>", `${stop}<note><pitch><step>G</step>`);
        const osmd: OpenSheetMusicDisplay = await render(singleStaffScore(measure2));
        const line: StaffLine = staffLines(osmd)[0];
        expect(line.ExpressionDashes.length).to.equal(1);
        expect(line.ExpressionDashes[0].Start.x).to.be.greaterThan(labelRight(tempoLabels(line)[0]));
        expect(line.ExpressionDashes[0].End.x).to.be.at.most(staffEntryX(line, 2, 3));
    });

    it("draws dashes after words that are no tempo expression", async () => {
        const words: string = "<direction placement=\"above\"><direction-type><words font-style=\"italic\">poco a poco</words></direction-type>" +
            "<direction-type><dashes type=\"start\" number=\"1\"/></direction-type></direction>";
        const stop: string = "<direction placement=\"above\"><direction-type><dashes type=\"stop\" number=\"1\"/></direction-type></direction>";
        // (the words start at the measure, not left of it, see WordsMeasureStart_Test: the dashes end with the measure)
        const measure2: string = m17Notes.replace("__WORDS__", "").replace(
            "<note><pitch><step>B</step><octave>4</octave></pitch><duration>4</duration>",
            `${words}<note><pitch><step>B</step><octave>4</octave></pitch><duration>4</duration>`) + stop;
        const osmd: OpenSheetMusicDisplay = await render(singleStaffScore(measure2));
        const line: StaffLine = staffLines(osmd)[0];
        const unknown: GraphicalUnknownExpression = line.AbstractExpressions.find(
            (e) => e instanceof GraphicalUnknownExpression) as GraphicalUnknownExpression;
        expect(unknown.Label.Label.text).to.equal("poco a poco");
        expect(line.ExpressionDashes.length).to.equal(1);
        expect(line.ExpressionDashes[0].Start.x).to.be.greaterThan(labelRight(unknown));
    });

    /** A word in measure 2, its dashes in the measure given, stopping at the end of that measure. */
    function dashesInLaterMeasure(startMeasure: number, word: string = "cresc.", placement: string = "below"): string {
        const dashes: (type: string) => string = (type: string): string =>
            `<direction placement="${placement}"><direction-type><dashes type="${type}" number="1"/></direction-type></direction>`;
        const words: string = `<direction placement="${placement}"><direction-type><words font-style="italic">${word}` +
            "</words></direction-type></direction>";
        const measures: string = [3, 4].map(number =>
            `<measure number="${number}">${number === startMeasure ? dashes("start") + filler + dashes("stop") : filler}</measure>`).join("");
        return singleStaffScore(m17Notes.replace("__WORDS__", words), "", measures);
    }

    it("draws dashes that start in the measure after the words (Reger, Suite Op.131d No.1 I m7-8)", async () => {
        const osmd: OpenSheetMusicDisplay = await render(dashesInLaterMeasure(3));
        const line: StaffLine = staffLines(osmd)[0];
        expect(line.ExpressionDashes.length).to.equal(1);
        const measure3: GraphicalMeasure = line.Measures.find(m => m.MeasureNumber === 3);
        const start: number = line.ExpressionDashes[0].Start.x;
        expect(start, "from the start of m3").to.be.greaterThan(measure3.PositionAndShape.RelativePosition.x);
        expect(start, "from the start of m3").to.be.lessThan(staffEntryX(line, 3, 0));
        expect(line.ExpressionDashes[0].End.x, "into m3").to.be.greaterThan(staffEntryX(line, 3, 0));
    });

    it("draws dashes two measures after words as theirs only for a gradual change (Reger, Suite Op.131d No.1 II m96-100)", async () => {
        const cresc: GraphicalExpressionDashes[] = staffLines(await render(dashesInLaterMeasure(4)))[0].ExpressionDashes;
        expect(cresc.length, "cresc.").to.equal(1);
        expect(cresc[0].Expression instanceof UnknownExpression, "cresc.").to.equal(false);
        // (the line alone, as printed, not that of "dolce")
        const dolce: GraphicalExpressionDashes[] = staffLines(await render(dashesInLaterMeasure(4, "dolce")))[0].ExpressionDashes;
        expect(dolce.length, "dolce").to.equal(1);
        expect((dolce[0].Expression as UnknownExpression).Label, "dolce").to.equal("");
        // (read as a tempo word, not as other words)
        expect(staffLines(await render(dashesInLaterMeasure(4, "poco a poco sempre rit.", "above")))[0].ExpressionDashes.length, "rit.").to.equal(1);
    });

    it("continues the dashes over a tuplet number at the start of the next system (Reger, Suite Op.131d No.1 I m23)", async () => {
        const tuplet: (position: number) => string = (position: number): string =>
            "<note><pitch><step>D</step><octave>5</octave></pitch><duration>2</duration><type>eighth</type><time-modification>" +
            "<actual-notes>2</actual-notes><normal-notes>3</normal-notes></time-modification><stem>down</stem>" +
            (position === 0 ? "<beam number=\"1\">begin</beam>" : "<beam number=\"1\">end</beam>") + "<notations>" +
            (position === 0 ? "<tuplet type=\"start\" placement=\"above\" bracket=\"yes\"/>" : "<tuplet type=\"stop\"/>") +
            "</notations></note>";
        const start: string = "<direction placement=\"above\"><direction-type><words font-style=\"italic\">rit.</words></direction-type>" +
            "<direction-type><dashes type=\"start\" number=\"1\"/></direction-type></direction>";
        const stop: string = "<direction placement=\"above\"><direction-type><dashes type=\"stop\" number=\"1\"/></direction-type></direction>";
        const osmd: OpenSheetMusicDisplay = await render(singleStaffScore(filler, start,
            `<measure number="3"><print new-system="yes"/>${tuplet(0)}${tuplet(1)}` +
            `<note><rest/><duration>8</duration><type>half</type></note>${stop}</measure>`), o => {
            o.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
        });
        const second: StaffLine = staffLines(osmd, 1)[0];
        expect(second.ExpressionDashes.length).to.equal(1);
        const dashes: GraphicalExpressionDashes = second.ExpressionDashes[0];
        expect(dashes.End.x).to.be.greaterThan(staffEntryX(second, 3, 2)); // over the whole measure, not cut at the number
    });

    it("continues the dashes over a system break", async () => {
        const words: string = "<direction placement=\"above\"><direction-type><words>rit.</words></direction-type>" +
            "<direction-type><dashes type=\"start\" number=\"1\"/></direction-type></direction>";
        const measure3: string = "<measure number=\"3\"><print new-system=\"yes\"/>" +
            "<note><pitch><step>A</step><octave>4</octave></pitch><duration>6</duration><type>quarter</type><dot/></note>" +
            "<direction placement=\"above\"><direction-type><dashes type=\"stop\" number=\"1\"/></direction-type></direction>" +
            "<note><pitch><step>G</step><octave>4</octave></pitch><duration>6</duration><type>quarter</type><dot/></note></measure>";
        const osmd: OpenSheetMusicDisplay = await render(singleStaffScore(words + filler, "", measure3),
            (o) => { o.EngravingRules.NewSystemAtXMLNewSystemAttribute = true; });
        expect(osmd.GraphicSheet.MusicPages[0].MusicSystems.length).to.equal(2);
        const first: StaffLine = staffLines(osmd, 0)[0];
        const second: StaffLine = staffLines(osmd, 1)[0];
        expect(first.ExpressionDashes.length, "first system part").to.equal(1);
        expect(second.ExpressionDashes.length, "second system part").to.equal(1);
        const lastMeasure: GraphicalMeasure = first.Measures[first.Measures.length - 1];
        expect(first.ExpressionDashes[0].End.x, "runs to the end of the first system").to.be.greaterThan(
            lastMeasure.PositionAndShape.RelativePosition.x + lastMeasure.PositionAndShape.Size.width - 1);
        expect(second.ExpressionDashes[0].End.x, "stops before the stop note").to.be.at.most(staffEntryX(second, 3, 1));
    });

    /** "ritard." in measure 2 with dashes [dashes] up to a stop after the last note of measure 3, the last measure
     *  of the first system (Myrthen 17, Venetianisches Lied I, m29-31: the stop's time is the first note of the next
     *  system, whose x ended the line near the start of the system, so the line was dropped). */
    function stopAtEndOfSystem(dashes: string): string {
        const measure3: string = "<measure number=\"3\">" + filler +
            "<direction placement=\"above\"><direction-type><dashes type=\"stop\" number=\"1\"/></direction-type></direction></measure>" +
            "<measure number=\"4\"><print new-system=\"yes\"/>" + filler + "</measure>";
        return singleStaffScore(dashes, "", measure3);
    }

    function expectDashesToTheEndOfTheFirstSystem(osmd: OpenSheetMusicDisplay): void {
        expect(osmd.GraphicSheet.MusicPages[0].MusicSystems.length).to.equal(2);
        const first: StaffLine = staffLines(osmd, 0)[0];
        expect(first.ExpressionDashes.length, "drawn on the first system").to.equal(1);
        expect(staffLines(osmd, 1)[0].ExpressionDashes.length, "nothing on the second system").to.equal(0);
        const dashes: GraphicalExpressionDashes = first.ExpressionDashes[0];
        expect(dashes.Start.x, "after the text").to.be.greaterThan(labelRight(tempoLabels(first)[0]));
        expect(dashes.End.x, "past the last note of measure 3").to.be.greaterThan(staffEntryX(first, 3, 0));
        const lastMeasure: GraphicalMeasure = first.Measures[first.Measures.length - 1];
        expect(dashes.End.x, "to the end of the first system").to.be.greaterThan(
            lastMeasure.PositionAndShape.RelativePosition.x + lastMeasure.PositionAndShape.Size.width - 2);
    }

    it("draws dashes up to a stop at the end of the last measure of a system", async () => {
        const words: string = "<direction placement=\"above\"><direction-type><words>ritard.</words></direction-type>" +
            "<direction-type><dashes type=\"start\" number=\"1\"/></direction-type></direction>";
        const osmd: OpenSheetMusicDisplay = await render(stopAtEndOfSystem(words + filler),
            (o) => { o.EngravingRules.NewSystemAtXMLNewSystemAttribute = true; });
        expectDashesToTheEndOfTheFirstSystem(osmd);
    });

    it("draws dashes of a separate direction written after the notes with an offset back into the measure", async () => {
        // Myrthen 17 Canto m29: <words>ritard.</words> before the notes, the dashes start after them with a negative offset
        const words: string = "<direction placement=\"above\"><direction-type><words>ritard.</words></direction-type></direction>";
        const start: string = "<direction placement=\"above\"><direction-type><dashes type=\"start\" number=\"1\"/></direction-type>" +
            "<offset>-9</offset></direction>";
        const osmd: OpenSheetMusicDisplay = await render(stopAtEndOfSystem(words + filler + start),
            (o) => { o.EngravingRules.NewSystemAtXMLNewSystemAttribute = true; });
        expectDashesToTheEndOfTheFirstSystem(osmd);
    });

    it("draws no dashes for a start without a stop", async () => {
        const open: string = "<direction placement=\"above\"><direction-type><words>rit.</words></direction-type>" +
            "<direction-type><dashes type=\"start\" number=\"1\"/></direction-type></direction>";
        const osmd: OpenSheetMusicDisplay = await render(singleStaffScore(open + filler));
        expect(staffLines(osmd)[0].ExpressionDashes.length).to.equal(0);
    });

    // Parisotti, Selve amiche m26-27 "cres. - - - assai", Ogni pena m34 "cres. - - -": a verbal dynamic is a text too
    it("draws dashes after a crescendo word up to their stop", async () => {
        const cresc: string = "<direction placement=\"below\"><direction-type><words>cresc.</words></direction-type>" +
            "<direction-type><dashes type=\"start\" number=\"1\"/></direction-type></direction>";
        // the stop is written after the quarter (4 divisions): its offset 2 is the dotted quarter's start. (With offset 6 it was inside
        //   that last note of the piece, which was drawn at the note's x before times inside a last note were placed towards the barline.)
        const stop: string = "<direction placement=\"below\"><direction-type><dashes type=\"stop\" number=\"1\"/></direction-type>" +
            "<offset>2</offset></direction>";
        const osmd: OpenSheetMusicDisplay = await render(singleStaffScore(cresc + m17Notes.replace("__WORDS__", stop)));
        const staffLine: StaffLine = staffLines(osmd)[0];
        expect(staffLine.ExpressionDashes.length).to.equal(1);
        const dashes: GraphicalExpressionDashes = staffLine.ExpressionDashes[0];
        expect(dashes.Expression).to.be.instanceOf(ContinuousDynamicExpression);
        const verbal: GraphicalContinuousDynamicExpression = staffLine.AbstractExpressions.find(
            (e) => e instanceof GraphicalContinuousDynamicExpression) as GraphicalContinuousDynamicExpression;
        const textRight: number = verbal.PositionAndShape.RelativePosition.x + verbal.PositionAndShape.BorderMarginRight;
        expect(dashes.Start.x).to.be.greaterThan(textRight);
        // the stop is 6 divisions (the dotted quarter's start) after the words: the line ends before that note
        const stopX: number = staffEntryX(staffLine, 2, 3);
        expect(dashes.End.x).to.be.lessThan(stopX);
        expect(dashes.End.x).to.be.greaterThan(stopX - 3);
        expect(dashes.Start.y).to.be.closeTo(verbal.PositionAndShape.RelativePosition.y, 1.5);
    });

    // the dashes written in a separate direction before "cres." (Ogni pena m34 writes them in the words' direction)
    it("attaches dashes of a separate direction at the time of a crescendo word", async () => {
        const dashesStart: string = "<direction placement=\"below\"><direction-type><dashes type=\"start\" number=\"1\"/>" +
            "</direction-type></direction>";
        const cresc: string = "<direction placement=\"below\"><direction-type><words>cres.</words></direction-type></direction>";
        const stop: string = "<direction placement=\"below\"><direction-type><dashes type=\"stop\" number=\"1\"/></direction-type>" +
            "<offset>6</offset></direction>";
        const osmd: OpenSheetMusicDisplay = await render(singleStaffScore(dashesStart + cresc + m17Notes.replace("__WORDS__", stop)));
        expect(staffLines(osmd)[0].ExpressionDashes.length).to.equal(1);
        expect(staffLines(osmd)[0].ExpressionDashes[0].Expression).to.be.instanceOf(ContinuousDynamicExpression);
    });
    // Nielsen, Clarinet Concerto Op.57 piano m399: dashes written (with an offset) before "dim." and "poco rall." of their
    // time went with "dim.", which is drawn within the one text "dim. poco rall.", and were lost.
    it("draws dashes written before two words of their time after the text of both words", async () => {
        const words: string = "<direction placement=\"below\"><direction-type><words>dim.</words></direction-type></direction>" +
            "<direction placement=\"below\"><direction-type><words>poco rall.</words></direction-type></direction>";
        const dashesBefore: string = "<direction placement=\"below\"><direction-type><dashes type=\"start\" number=\"3\"/>" +
            "</direction-type><offset>4</offset></direction>";
        const stop: string = "<direction placement=\"below\"><direction-type><dashes type=\"stop\" number=\"3\"/></direction-type></direction>";
        const measure3: string = `<measure number="3">${filler}${stop}</measure>`;
        const osmd: OpenSheetMusicDisplay = await render(singleStaffScore(m17Notes.replace("__WORDS__", words), dashesBefore, measure3));
        const line: StaffLine = staffLines(osmd)[0];
        const unknown: GraphicalUnknownExpression = line.AbstractExpressions.find(
            (e) => e instanceof GraphicalUnknownExpression) as GraphicalUnknownExpression;
        expect(unknown.Label.Label.text).to.contain("poco rall.");
        expect(line.ExpressionDashes.length).to.equal(1);
        expect(line.ExpressionDashes[0].Start.x, "starts after the text").to.be.greaterThan(labelRight(unknown));
    });
    // Nielsen, Clarinet Concerto Op.57 piano m265-284: "8" over a left-hand note with a dashed bracket ending in a hook down,
    // written before the word (bracket start, bracket stop with an offset, then the word).
    function bracketLine(lineType: string): string {
        const bracket: string = "<direction placement=\"above\"><direction-type><bracket type=\"start\" number=\"1\" line-end=\"none\" " +
            `line-type="${lineType}"/></direction-type><offset>4</offset></direction>` +
            "<direction placement=\"above\"><direction-type><bracket type=\"stop\" number=\"1\" line-end=\"down\" " +
            `line-type="${lineType}"/></direction-type><offset>12</offset></direction>`;
        const measure2: string = "<note><pitch><step>B</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>" +
            "<direction placement=\"above\"><direction-type><words font-weight=\"bold\">8</words></direction-type></direction>" +
            "<note><pitch><step>A</step><octave>4</octave></pitch><duration>8</duration><type>half</type></note>";
        return singleStaffScore(measure2, bracket, `<measure number="3">${filler}</measure>`);
    }

    it("draws a dashed bracket after a word from the word to its stop, with the hook of its end", async () => {
        const osmd: OpenSheetMusicDisplay = await render(bracketLine("dashed"));
        const line: StaffLine = staffLines(osmd)[0];
        const unknown: GraphicalUnknownExpression = line.AbstractExpressions.find(
            (e) => e instanceof GraphicalUnknownExpression) as GraphicalUnknownExpression;
        expect(unknown.Label.Label.text).to.equal("8");
        expect(line.ExpressionDashes.length).to.equal(1);
        const dashes: GraphicalExpressionDashes = line.ExpressionDashes[0];
        expect(dashes.Start.x).to.be.greaterThan(labelRight(unknown));
        expect(dashes.StartHook, "line-end none").to.equal(undefined);
        expect(dashes.EndHook, "line-end down").to.equal(1);
        const strokes: [PointF2D, PointF2D][] = dashes.calculateStrokes(osmd.EngravingRules);
        expect(strokes.length, "dashes and the hook").to.be.greaterThan(2);
        const hook: [PointF2D, PointF2D] = strokes[strokes.length - 1];
        expect(hook[0].x).to.equal(dashes.End.x);
        expect(hook[1].y - hook[0].y).to.equal(1);
    });

    it("draws a solid bracket as one line and its hook", async () => {
        const osmd: OpenSheetMusicDisplay = await render(bracketLine("solid"));
        const line: StaffLine = staffLines(osmd)[0];
        expect(line.ExpressionDashes.length).to.equal(1);
        expect(line.ExpressionDashes[0].calculateStrokes(osmd.EngravingRules).length).to.equal(2);
    });

    // An editorial bracket without a word: a solid line over the notes from its start to its stop, with the hook of its
    // end (C.P.E. Bach, Concerto in A major Wq 172 cello part II m44-45, after a "┌" with dashes in m43).
    it("draws a bracket without a word at its start as its line and hook alone", async () => {
        const bracket: string = "<direction placement=\"above\"><direction-type><bracket type=\"start\" number=\"1\" line-end=\"none\" " +
            "line-type=\"solid\"/></direction-type><offset>0</offset></direction>";
        const stop: string = "<direction placement=\"above\"><direction-type><bracket type=\"stop\" number=\"1\" line-end=\"down\" " +
            "line-type=\"solid\"/></direction-type><offset>12</offset></direction>";
        const osmd: OpenSheetMusicDisplay = await render(singleStaffScore(filler, bracket,
            `<measure number="3">${stop}${filler}</measure><measure number="4">${filler}</measure>`));
        const line: StaffLine = staffLines(osmd)[0];
        expect(line.ExpressionDashes.length).to.equal(1);
        const dashes: GraphicalExpressionDashes = line.ExpressionDashes[0];
        expect(dashes.StartHook, "line-end none").to.equal(undefined);
        expect(dashes.EndHook, "line-end down").to.equal(1);
        expect(dashes.calculateStrokes(osmd.EngravingRules).length, "the line and its hook").to.equal(2);
        // from the first note of measure 2 to the end of measure 3
        const measure2: GraphicalMeasure = line.Measures[1];
        const measure3: GraphicalMeasure = line.Measures[2];
        expect(dashes.Start.x).to.be.closeTo(staffEntryX(line, 2, 0), 1.5);
        expect(dashes.End.x).to.be.greaterThan(measure3.PositionAndShape.RelativePosition.x + measure3.PositionAndShape.Size.width - 2);
        expect(dashes.End.x, "the hook at the barline, not after it").to.be.lessThan(
            measure3.PositionAndShape.RelativePosition.x + measure3.PositionAndShape.Size.width);
        // above the notes under the whole line, the hook too, and no text is drawn for it
        const sky: number = line.SkyBottomLineCalculator.getSkyLineMinInRange(measure2.PositionAndShape.RelativePosition.x,
                                                                              dashes.End.x);
        expect(dashes.Start.y + GraphicalExpressionDashes.HookLength).to.be.lessThan(0);
        expect(sky).to.be.closeTo(dashes.Start.y - osmd.EngravingRules.ExpressionDashesLineWidth, 0.01);
        expect(line.AbstractExpressions.filter(e => e instanceof GraphicalUnknownExpression &&
            (e as GraphicalUnknownExpression).Label.Label.text.trim().length > 0).length).to.equal(0);
    });
});
