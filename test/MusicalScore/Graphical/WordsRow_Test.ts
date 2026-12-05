import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalUnknownExpression } from "../../../src/MusicalScore/Graphical/GraphicalUnknownExpression";
import { TestUtils } from "../../Util/TestUtils";
import { GraphicalInstantaneousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalInstantaneousDynamicExpression";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";

/**
 * Words of one time written side by side, each in its own direction at a relative-x of its own, are drawn in one row,
 * each at its relative-x, though their fonts differ (which stacks words of one time otherwise): C.P.E. Bach, Concerto in
 * A major Wq 172 III m158a, the bass cue "[", "♯ Fl.Conc." (two lines) and "]" at relative-x -22, 0 and 22, centered, the
 * brackets 26 points, the cue 12. The brackets stood over the cue, stacked as one "[ ]". The cue is wider than the 2.2
 * spaces between the brackets: a bracket that would reach it goes out, the cue staying at its relative-x.
 */
type Box = { text: string, top: number, center: number, left: number, right: number };

describe("Words written side by side", () => {
    function score(directions: string, firstMeasure: string = ""): string {
        return `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <part-list><score-part id="P1"><part-name>Bassi</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1"><attributes><divisions>24</divisions><time><beats>2</beats><beat-type>4</beat-type></time>
      <clef><sign>F</sign><line>4</line></clef></attributes>${firstMeasure}
      <note><pitch><step>A</step><octave>2</octave></pitch><duration>48</duration><type>half</type></note>
    </measure>
    <measure number="2">${directions}
      <note><pitch><step>F</step><alter>1</alter><octave>3</octave></pitch><duration>48</duration><type>half</type></note></measure>
    <measure number="3"><note><pitch><step>A</step><octave>2</octave></pitch><duration>48</duration><type>half</type></note></measure>
  </part>
</score-partwise>`;
    }
    function words(text: string, attributes: string): string {
        return `<direction placement="below"><direction-type><words ${attributes}>${text}</words></direction-type></direction>`;
    }
    const cue: string = words("[", "relative-x=\"-22\" font-size=\"26\" halign=\"center\"") +
        words("♯\nFl.Conc.", "relative-x=\"0\" font-size=\"12\" halign=\"center\"") +
        words("]", "relative-x=\"22\" font-size=\"26\" halign=\"center\"");

    // words narrower than the 2.2 spaces between them
    const narrow: string = words("(", "relative-x=\"-22\" font-size=\"16\" halign=\"center\"") +
        words("a", "relative-x=\"0\" font-size=\"10\" halign=\"center\"") +
        words(")", "relative-x=\"22\" font-size=\"16\" halign=\"center\"");

    async function labels(directions: string, firstMeasure: string = ""): Promise<Box[]> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1000px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(score(directions, firstMeasure));
        osmd.render();
        const staffLine: any = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0];
        const result: Box[] = Array.from(new Set(
            staffLine.AbstractExpressions.filter((e: any) => e instanceof GraphicalUnknownExpression) as GraphicalUnknownExpression[]))
            .map(e => {
                const box: any = e.Label.PositionAndShape;
                return {
                    text: e.Label.Label.text, top: box.RelativePosition.y + box.BorderMarginTop,
                    left: box.RelativePosition.x + box.BorderLeft, right: box.RelativePosition.x + box.BorderRight,
                    center: box.RelativePosition.x + (box.BorderLeft + box.BorderRight) / 2,
                };
            })
            .sort((a, b) => a.center - b.center);
        osmd.clear();
        div.remove();
        return result;
    }

    it("draws the bracketed cue of Wq 172 III m158a in one row", async () => {
        const row: Box[] = await labels(cue);
        expect(row.map(label => label.text.trim())).to.deep.equal(["[", "♯\nFl.Conc.", "]"]);
        // side by side, not over each other: a bracket at its relative-x (2.2 units from the cue's), or, where it would
        //   reach the cue there, moved out to 0.2 units from it; the cue at its relative-x
        for (const [bracket, gap] of [[row[0], row[1].left - row[0].right], [row[2], row[2].left - row[1].right]] as const) {
            expect(gap).to.be.greaterThan(0.19);
            const atRelativeX: boolean = Math.abs(Math.abs(bracket.center - row[1].center) - 2.2) < 0.05;
            expect(atRelativeX || Math.abs(gap - 0.2) < 0.01, `${bracket.text} at ${bracket.center}, gap ${gap}`).to.equal(true);
        }
        // with their tops on one line, under the staff
        expect(row[0].top).to.be.closeTo(row[1].top, 0.01);
        expect(row[2].top).to.be.closeTo(row[1].top, 0.01);
    });

    it("keeps the row's distances at the start of a measure, the row moved right of its begin instructions as one", async () => {
        const row: Box[] = await labels("", narrow);
        expect(row.length).to.equal(3);
        expect(row[1].center - row[0].center).to.be.closeTo(2.2, 0.05);
        expect(row[2].center - row[1].center).to.be.closeTo(2.2, 0.05);
    });

    it("moves brackets that would reach the words between them out, those words at their relative-x", async () => {
        const wide: string = words("[", "relative-x=\"-22\" font-size=\"26\" halign=\"center\"") +
            words("Vc.Conc.tacet", "relative-x=\"0\" font-size=\"12\" halign=\"center\"") +
            words("]", "relative-x=\"22\" font-size=\"26\" halign=\"center\"");
        const row: Box[] = await labels(wide);
        expect(row.map(label => label.text.trim())).to.deep.equal(["[", "Vc.Conc.tacet", "]"]);
        // (wider than the 4.4 units between the brackets' relative-x)
        expect(row[1].right - row[1].left).to.be.greaterThan(4.4);
        expect(row[1].left - row[0].right).to.be.closeTo(0.2, 0.01);
        expect(row[2].left - row[1].right).to.be.closeTo(0.2, 0.01);
        // the words stay at their relative-x: the brackets as far from them on either side
        expect(row[1].center - row[0].center).to.be.closeTo(row[2].center - row[1].center, 0.01);
        expect(row[0].top).to.be.closeTo(row[1].top, 0.01);
        expect(row[2].top).to.be.closeTo(row[1].top, 0.01);
    });

    it("moves a row of words clear of a dynamic together, its tops on one line", async () => {
        // In the app the p after the bass cue went down onto the baseline of the mf before it and over "Fl.Conc."; restacking
        //   the words clear of it moved "Fl.Conc." under it and the "]" under that in turn. Here the p is moved onto the
        //   cue's middle words, clear of its brackets, and the words restacked.
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1000px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(score("<direction placement=\"below\"><direction-type><dynamics><p/></dynamics></direction-type><offset>24</offset></direction>" +
            words("[", "relative-x=\"-22\" font-size=\"26\" halign=\"center\"") +
            words("Vc.Conc.tacet", "relative-x=\"0\" font-size=\"12\" halign=\"center\"") +
            words("]", "relative-x=\"22\" font-size=\"26\" halign=\"center\"")));
        osmd.render();
        const staffLine: any = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0];
        const row: GraphicalUnknownExpression[] = (Array.from(new Set(staffLine.AbstractExpressions
            .filter((e: any) => e instanceof GraphicalUnknownExpression))) as GraphicalUnknownExpression[])
            .sort((a, b) => a.Label.PositionAndShape.RelativePosition.x - b.Label.PositionAndShape.RelativePosition.x);
        expect(row.map(e => e.Label.Label.text.trim())).to.deep.equal(["[", "Vc.Conc.tacet", "]"]);
        const top: (e: GraphicalUnknownExpression) => number = e =>
            e.Label.PositionAndShape.RelativePosition.y + e.Label.PositionAndShape.BorderMarginTop;
        const p: any = staffLine.AbstractExpressions.find((e: any) => e instanceof GraphicalInstantaneousDynamicExpression).PositionAndShape;
        const middle: any = row[1].Label.PositionAndShape;
        p.RelativePosition = new PointF2D(
            middle.RelativePosition.x + (middle.BorderLeft + middle.BorderRight) / 2 - (p.BorderMarginLeft + p.BorderMarginRight) / 2,
            top(row[1]) + 0.5 - p.BorderMarginTop);
        const before: number = top(row[1]);
        (osmd.GraphicSheet.GetCalculator as any).restackWordsClearOfDynamics(staffLine, row);
        // all moved out together, below the p (and its spacer)
        expect(top(row[1])).to.be.greaterThan(before);
        expect(top(row[1])).to.be.at.least(p.RelativePosition.y + p.BorderMarginBottom - 0.01);
        expect(top(row[0])).to.be.closeTo(top(row[1]), 0.01);
        expect(top(row[2])).to.be.closeTo(top(row[1]), 0.01);
        osmd.clear();
        div.remove();
    });

    it("keeps words at their relative-x where they don't reach each other", async () => {
        const row: Box[] = await labels(narrow);
        expect(row.map(label => label.text.trim())).to.deep.equal(["(", "a", ")"]);
        expect(row[1].center - row[0].center).to.be.closeTo(2.2, 0.05);
        expect(row[2].center - row[1].center).to.be.closeTo(2.2, 0.05);
        expect(row[0].top).to.be.closeTo(row[1].top, 0.01);
    });

    it("stacks words of one time in other fonts without relative-x of their own, as before", async () => {
        const stacked: { text: string, top: number }[] = await labels(words("Solo", "font-size=\"12\"") + words("Rondeau", "font-size=\"24\""));
        expect(stacked.length).to.equal(2);
        expect(Math.abs(stacked[0].top - stacked[1].top)).to.be.greaterThan(1);
    });
});
