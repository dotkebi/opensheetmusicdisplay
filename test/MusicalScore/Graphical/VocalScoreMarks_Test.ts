import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalLine } from "../../../src/MusicalScore/Graphical/GraphicalLine";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Marks of vocal scores that were left out or cut short (musical review, 2026-12-30). Same as osmd-dart
 * test/vocal_score_marks_test.dart; the accidental beside a cue and the stem before a system break were missing there only.
 */
describe("Marks of vocal scores", () => {
    let div: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(() => {
        div = TestUtils.getDivElement(document);
    });
    afterEach(() => {
        osmd?.clear();
        div.remove();
    });

    async function render(xml: string | Document, width: number = 1200): Promise<void> {
        div.style.width = `${width}px`;
        osmd = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
        osmd.EngravingRules.RenderPartAbbreviationsForSingleStaff = true;
        await osmd.load(xml);
        osmd.render();
    }
    function measure(index: number, staff: number = 0): VexFlowMeasure {
        return osmd.GraphicSheet.MeasureList[index][staff] as VexFlowMeasure;
    }
    function entries(of: VexFlowMeasure): VexFlowVoiceEntry[] {
        return of.staffEntries.flatMap(entry => entry.graphicalVoiceEntries as VexFlowVoiceEntry[]);
    }
    function staffLines(): StaffLine[] {
        return osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems).flatMap(system => system.StaffLines);
    }
    function score(partList: string, measures: string[], beats: number): string {
        return `<?xml version="1.0" encoding="UTF-8"?><score-partwise version="4.0"><part-list><score-part id="P1">${partList}` +
            "</score-part></part-list><part id=\"P1\">" + measures.map((notes, i) => `<measure number="${i + 1}">` + (i === 0 ?
            `<attributes><divisions>1</divisions><time><beats>${beats}</beats><beat-type>4</beat-type></time>` +
            "<clef><sign>G</sign><line>2</line></clef></attributes>" : "") + notes + "</measure>").join("") + "</part></score-partwise>";
    }

    it("a segno inside a <barline> is drawn (Monaco, You Made Me Love You, m60: over the final barline)", async () => {
        await render(TestUtils.getScore("test_segno_on_final_barline.musicxml"));
        const count: (index: number) => number = index =>
            (measure(index).getVFStave() as any).modifiers.filter((modifier: any) => modifier.getCategory?.() === "repetitions" ||
                modifier.symbol_type !== undefined).length;
        expect(count(0)).to.equal(1);
        expect(count(3)).to.equal(1);
    });

    it("the double barline before a time signature and a begin repeat stays (Monaco, You Made Me Love You, m26-27)", async () => {
        await render(TestUtils.getScore("test_double_barline_time_before_repeat.musicxml"));
        const end: any = (measure(1).getVFStave() as any).modifiers.filter((modifier: any) => modifier.getCategory?.() === "barlines")[1];
        expect(end.type).to.equal(2); // (Barline.type.DOUBLE)
    });

    it("a part without a printed name gets the abbreviation it asks for (Herbert, Italian Street Song: \"M\" from m11)", async () => {
        const note: string = "<note><pitch><step>G</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice>" +
            "<type>whole</type></note>";
        await render(score("<part-name print-object=\"no\">Marietta</part-name><part-abbreviation>Mar.</part-abbreviation>", [
            note, "<print new-system=\"yes\"/>" + note,
            "<print new-system=\"yes\"><part-abbreviation-display><display-text>M</display-text></part-abbreviation-display></print>" + note,
        ], 4));
        expect(osmd.GraphicSheet.MusicPages[0].MusicSystems.map(system =>
            system.Labels.map(label => label.Label.text.trim()).filter(text => text))).to.deep.equal([[], [], ["M"]]);
    });

    it("a part whose name is hidden has none where it is first shown either (Herbert, Ah! Sweet Mystery of Life)", async () => {
        const note: string = "<note><pitch><step>G</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice>" +
            "<type>whole</type></note>";
        const part: (id: string, hidden: boolean) => string = (id, hidden) => `<part id="${id}"><measure number="1"><attributes>` +
            "<divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef>" +
            (hidden ? "<staff-details print-object=\"no\"/></attributes><note print-object=\"no\"><rest measure=\"yes\"/>" +
                "<duration>4</duration><voice>1</voice></note>" : `</attributes>${note}`) +
            "</measure><measure number=\"2\"><print new-system=\"yes\"/>" +
            (hidden ? "<attributes><staff-details print-object=\"yes\"/></attributes>" : "") + `${note}</measure></part>`;
        const names: string = ["Voice", "Piano"].map((name, i) =>
            `<score-part id="P${i + 1}"><part-name print-object="no">${name}</part-name></score-part>`).join("");
        await render("<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\">" +
            `<part-list>${names}</part-list>${part("P1", true)}${part("P2", false)}</score-partwise>`);
        const systems: any[] = osmd.GraphicSheet.MusicPages[0].MusicSystems;
        expect(systems.map(system => system.StaffLines.length)).to.deep.equal([1, 2]);
        expect(systems.flatMap(system => system.Labels.map((label: any) => label.Label.text.trim())).filter(text => text))
            .to.deep.equal([]);
    });

    it("a rest written as a dotted whole one keeps its dot, a measure rest has none (Kern, You Are Love, m153-154)", async () => {
        const note: string = "<note><pitch><step>G</step><octave>4</octave></pitch><duration>6</duration><voice>1</voice>" +
            "<type>whole</type><dot/></note>";
        const rest: (attribute: string) => string = attribute =>
            `<note><rest${attribute}/><duration>6</duration><voice>1</voice><type>whole</type><dot/></note>`;
        await render(score("<part-name>Voice</part-name>", [note, rest(""), note, rest(" measure=\"yes\"")], 6));
        const dots: (index: number) => number = index =>
            (entries(measure(index))[0].vfStaveNote as any).modifiers.filter((modifier: any) => modifier.getCategory() === "dots").length;
        expect(dots(1)).to.equal(1);
        expect(dots(3)).to.equal(0);
    });

    it("a headless unpitched note with a <stem> shows the stem (Herbert, Italian Street Song m92: \"zing,\" shouted)", async () => {
        await render(TestUtils.getScore("test_unpitched_shout_stem.musicxml"));
        const shouts: VexFlowVoiceEntry[] = osmd.GraphicSheet.MeasureList[1]
            .flatMap(of => entries(of as VexFlowMeasure)).filter(gve => gve.notes[0].sourceNote.isUnpitched());
        expect(shouts).to.not.have.length(0);
        for (const gve of shouts) {
            expect((gve.vfStaveNote as any).stem.getStyle?.()?.strokeStyle ?? "#000000").to.not.equal("#00000000");
        }
    });

    it("a second verse held under a new syllable of the first has its line (Herbert, I'm Falling in Love m35-36)", async () => {
        await render(TestUtils.getScore("test_lyric_extend_second_verse_held.musicxml"));
        const lines: GraphicalLine[] = staffLines()[0].LyricLines;
        const rows: number[] = [...new Set(lines.map(line => Math.round(line.Start.y * 10) / 10))].sort((a, b) => a - b);
        expect(rows).to.have.length(2);
        const [first, second] = rows.map(y => Math.max(...lines.filter(line => Math.abs(line.Start.y - y) < 0.1).map(line => line.End.x)));
        expect(second, "both verses are held as long").to.be.closeTo(first, 0.1);
    });

    it("a lyric's line to the first note of a system isn't a dot (Sullivan, The Sun Whose Rays m32)", async () => {
        // (at 200 its measure is too narrow for it: up to the key signature)
        for (const width of [1200, 200]) {
            await render(TestUtils.getScore("test_lyric_extend_first_note_of_system.musicxml"), width);
            const line: StaffLine = staffLines().find(of => of.Measures[0] === measure(1));
            const extend: GraphicalLine = line.LyricLines.reduce((a, b) => a.Start.x < b.Start.x ? a : b);
            const glyphsEnd: number = line.Measures[0].beginGlyphsWidth;
            const minimum: number = osmd.EngravingRules.LyricExtendMinimumLength;
            osmd.clear();
            expect(extend.End.x - extend.Start.x).to.be.at.least(Math.min(minimum - 0.05, extend.End.x - glyphsEnd - 0.21));
            expect(extend.Start.x).to.be.at.least(glyphsEnd + 0.19);
        }
    });

    it("\"cresc.\" at the end of a system has the dash that fits (Sullivan, Oh, Is There Not One Maiden Breast m58)", async () => {
        for (let width: number = 700; width <= 1300; width += 5) {
            await render(TestUtils.getScore("test_expression_dashes_short_end_of_system.musicxml"), width);
            const line: StaffLine = staffLines()[0];
            if (measure(1).ParentStaffLine !== line) {
                osmd.clear();
                continue;
            }
            const box: any = measure(1).PositionAndShape;
            const words: any = line.AbstractExpressions.map(expression => (expression as any).Label?.PositionAndShape)
                .filter(label => label).pop();
            expect(words, "cresc.").to.not.equal(undefined);
            const room: number = box.RelativePosition.x + box.Size.width - words.RelativePosition.x - words.BorderMarginRight;
            if (room > 1.4) {
                expect(line.ExpressionDashes, `${width}: ${room} units`).to.not.have.length(0);
            }
            osmd.clear();
        }
    });
});
