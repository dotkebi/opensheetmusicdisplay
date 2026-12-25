import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { TestUtils } from "../../Util/TestUtils";

/** Small checks of what one render draws, each with the smallest score that shows it. */
describe("Drawn notation basics", (): void => {
    let div: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeEach((): void => {
        div = TestUtils.getDivElement(document);
        div.style.width = "844px";
        osmd = TestUtils.createOpenSheetMusicDisplay(div);
        osmd.setOptions({ backend: "svg", drawTitle: false });
    });
    afterEach((): void => {
        osmd.clear();
        div.remove();
    });

    async function render(measures: string[], beats: number = 4, staves: number = 1): Promise<void> {
        const clefs: string = Array.from({ length: staves }, (_, i) =>
            `<clef number="${i + 1}"><sign>G</sign><line>2</line></clef>`).join("");
        const attributes: string = "<attributes><divisions>4</divisions>" +
            `<time><beats>${beats}</beats><beat-type>4</beat-type></time><staves>${staves}</staves>${clefs}</attributes>`;
        await osmd.load("<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name>Voice</part-name></score-part></part-list>" +
            "<part id=\"P1\">" + measures.map((content, i) =>
                `<measure number="${i + 1}">${i === 0 ? attributes : ""}${content}</measure>`).join("") + "</part></score-partwise>");
        osmd.render();
    }

    function note(pitch: string, duration: number, type: string, more: string = "", voice: number = 1, staff: number = 1): string {
        return `<note><pitch><step>${pitch[0]}</step><octave>${pitch[1]}</octave></pitch><duration>${duration}</duration>` +
            `<voice>${voice}</voice><type>${type}</type>${more.replace("</staff>", `<staff>${staff}</staff>`)}</note>`;
    }

    it("draws one beam for two voices with the same rhythm and stems, and a response over the staff", async (): Promise<void> => {
        const down: string = "<stem>down</stem>";
        const lyric: (content: string) => string = content => `<lyric number="1" placement="above">${content}</lyric>`;
        await render([
            note("D4", 2, "eighth", `${down}<beam number="1">begin</beam>` +
                lyric("<syllabic>begin</syllabic><text>Re</text><extend type=\"start\"/>")) +
            note("E4", 2, "eighth", `${down}<beam number="1">end</beam>${lyric("<extend type=\"stop\"/>")}`) +
            note("F4", 4, "quarter", down + lyric("<syllabic>end</syllabic><text>joice</text>")) +
            "<backup><duration>8</duration></backup>" +
            note("B3", 2, "eighth", `${down}<beam number="1">begin</beam>`, 2) +
            note("C4", 2, "eighth", `${down}<beam number="1">end</beam>`, 2) + note("D4", 4, "quarter", down, 2),
        ], 2);
        expect(div.querySelectorAll("#osmd-m0-0 .vf-beam")).to.have.length(1);
        const lyricsEntry: any = osmd.GraphicSheet.MeasureList[0][0].staffEntries[0].LyricsEntries[0];
        expect(lyricsEntry.GraphicalLabel.PositionAndShape.RelativePosition.y, "above the staff").to.be.lessThan(0);
        expect(lyricsEntry.LyricsEntry.extend).to.equal(true);
    });

    it("draws heavy barlines three pixels wide, one for heavy and two for heavy-heavy", async (): Promise<void> => {
        const barline: (style: string) => string = style => `<barline location="right"><bar-style>${style}</bar-style></barline>`;
        const rest: string = "<note><rest/><duration>8</duration><voice>1</voice><type>half</type></note>";
        await render([note("G4", 8, "half") + barline("heavy"), rest + barline("heavy-heavy")], 2);
        const heavy: (measure: number) => number = measure =>
            Array.from(div.querySelectorAll(`#osmd-m${measure}-0 rect`)).filter(rect => rect.getAttribute("width") === "3").length;
        expect([heavy(0), heavy(1)]).to.deep.equal([1, 2]);
    });

    it("keeps the durations of a tuplet without <time-modification>", async (): Promise<void> => {
        const tuplet: (type: string) => string = type => `<notations><tuplet type="${type}"/></notations>`;
        await render([note("C4", 4, "quarter", tuplet("start")) + note("D4", 4, "quarter") + note("E4", 4, "quarter", tuplet("stop")) +
            note("F4", 4, "quarter")]);
        const voices: any = (osmd.GraphicSheet.MeasureList[0][0] as any).vfVoices;
        const ticks: any[] = Object.values(voices).flatMap((voice: any) => voice.getTickables()).map((tickable: any) => tickable.getTicks());
        expect(ticks.every(tick => tick.denominator > 0)).to.equal(true);
        expect(ticks.map(tick => tick.value())).to.deep.equal([4096, 4096, 4096, 4096]);
    });

    it("draws the dot of a dotted note under a flag, a beam or neither", async (): Promise<void> => {
        const beam: (first: string, second?: string) => string = (first, second) =>
            `<stem>down</stem><beam number="1">${first}</beam>${second ? `<beam number="2">${second}</beam>` : ""}`;
        await render([
            note("G4", 6, "quarter", "<dot/>") + note("G4", 2, "eighth"),
            note("C5", 3, "eighth", "<dot/>") + note("C5", 1, "16th") + "<forward><duration>4</duration></forward>",
            note("C5", 3, "eighth", `<dot/>${beam("begin")}`) + note("C5", 1, "16th", beam("end", "backward hook")) +
                "<forward><duration>4</duration></forward>",
        ], 2);
        for (const measures of osmd.GraphicSheet.MeasureList) {
            const vfNotes: any[] = measures[0].staffEntries.map(entry => (entry.graphicalVoiceEntries[0] as any).vfStaveNote);
            const dots: any[] = vfNotes.map(vfNote => vfNote.getModifiers().filter((modifier: any) => modifier.getCategory() === "dots"));
            expect(dots[0]).to.have.length(1);
            expect(dots[0][0].isRendered()).to.equal(true);
            expect(dots.slice(1).flat()).to.have.length(0);
        }
        // the dots are the only arcs in the score
        const arcs: string[] = Array.from(div.querySelectorAll("path")).map(path => path.getAttribute("d")).filter(d => /[Aa]/.test(d));
        expect(arcs).to.have.length(3);
        expect(arcs.join("")).to.not.match(/NaN|Infinity/);
    });

    it("draws lyric extenders at the same place when drawn again", async (): Promise<void> => {
        const measure: string = note("C4", 8, "half",
            "<lyric><syllabic>single</syllabic><text>la</text><extend type=\"start\"/></lyric>") + note("D4", 8, "half");
        await render(Array(8).fill(measure));
        const extenders: () => number[][] = () => osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems)
            .flatMap(system => system.StaffLines).flatMap(staffLine => staffLine.LyricLines)
            .map(line => [line.Start.x, line.Start.y, line.End.x, line.End.y]);
        const first: number[][] = extenders();
        expect(first.length).to.be.greaterThan(0);
        osmd.render();
        expect(extenders()).to.deep.equal(first);
    });

    it("ends the bracket of an 8vb with a hook up to the staff", async (): Promise<void> => {
        const shift: (type: string) => string = type =>
            `<direction placement="below"><direction-type><octave-shift type="${type}" size="8"/></direction-type></direction>`;
        await render([shift("up") + note("C4", 16, "whole"), note("D4", 16, "whole") + shift("stop")]);
        const eight: Element = Array.from(div.querySelectorAll("text")).find(text =>
            text.textContent === "8" && text.nextElementSibling?.textContent === "vb");
        const line: Element = eight.nextElementSibling.nextElementSibling;
        const ys: (path: Element) => number[] = path =>
            Array.from(path.getAttribute("d").matchAll(/-?\d+(?:\.\d+)?/g), match => Number(match[0])).filter((_, i) => i % 2 === 1);
        const hook: number[] = ys(line.nextElementSibling);
        expect(hook.length).to.be.greaterThan(1);
        expect(Math.min(...hook)).to.be.lessThan(ys(line)[0] - 1);
        expect(Math.max(...hook)).to.be.at.most(ys(line)[0]);
    });

    it("keeps words under a staff nearer to it than to the next staff", async (): Promise<void> => {
        const words: string = "<direction placement=\"below\"><direction-type><words>cresc.</words></direction-type><staff>1</staff></direction>";
        await render([words + note("G4", 16, "whole", "</staff>") + "<backup><duration>16</duration></backup>" +
            note("G5", 16, "whole", "</staff>", 2, 2)], 4, 2);
        const [upper, lower]: any[] = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines;
        const label: any = upper.AbstractExpressions.find((expression: any) => expression.Label?.Label?.text === "cresc.").Label.PositionAndShape;
        const above: number = label.RelativePosition.y + label.BorderMarginTop - upper.StaffHeight;
        const below: number = lower.PositionAndShape.RelativePosition.y - upper.PositionAndShape.RelativePosition.y -
            (label.RelativePosition.y + label.BorderMarginBottom);
        expect(above).to.be.lessThan(below);
    });
});
