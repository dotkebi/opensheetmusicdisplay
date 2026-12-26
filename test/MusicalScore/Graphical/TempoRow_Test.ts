import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Tempo words and a metronome mark written in one <direction> are drawn on one line, in document order
 * (Glazunov, Chant du Ménestrel Op. 71 m1; Rachmaninoff, Cello Sonata Op. 19). Written in two directions they
 * are stacked, as before. A mood with font-style="normal" is upright (Glazunov m57 "agitato").
 */
describe("Tempo words and metronome mark of one direction", () => {
    const words: (text: string) => string = text => `<direction-type><words font-weight="bold">${text}</words></direction-type>`;
    const mark: string = "<direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>120</per-minute></metronome></direction-type>";
    const direction: (content: string, sound?: string) => string = (content, sound = "<sound tempo=\"120\"/>") =>
        `<direction placement="above">${content}${sound}</direction>`;

    const note: string = "<note><pitch><step>B</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note>";
    function score(directions: string, lastMeasure: string = ""): string {
        return `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <part-list><score-part id="P1"><part-name>Cello</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
      ${note}</measure>
    <measure number="2">${directions}${note}</measure>
    <measure number="3">${lastMeasure}${note}</measure>
  </part>
</score-partwise>`;
    }

    interface Box { left: number, right: number, baseline: number }
    async function render(xml: string, width: number = 1000): Promise<{ texts: Map<string, Box>, note: Box, staffRight: number, osmd: OpenSheetMusicDisplay }> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = `${width}px`;
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg", drawTitle: false, drawPartNames: false });
        osmd.EngravingRules.StretchLastSystemLine = true;
        await osmd.load(xml);
        osmd.render();
        osmd.render(); // any number of renders draw the same
        const texts: Map<string, Box> = new Map();
        for (const text of Array.from(div.querySelectorAll("text"))) {
            const box: DOMRect = text.getBBox();
            texts.set(text.textContent.trim(), { left: box.x, right: box.x + box.width, baseline: Number(text.getAttribute("y")) });
        }
        const group: SVGGraphicsElement = div.querySelector("g.vf-stavetempo");
        const markBox: DOMRect = group?.getBBox();
        const line: any = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0];
        return { texts, osmd, note: markBox && { left: markBox.x, right: markBox.x + markBox.width, baseline: texts.get("= 120")?.baseline },
            staffRight: (line.PositionAndShape.AbsolutePosition.x + line.PositionAndShape.Size.width) * 10 };
    }

    it("puts the mark after the words on their baseline", async () => {
        const { texts, note: drawn } = await render(score(direction(words("Allegro moderato") + mark)));
        const allegro: Box = texts.get("Allegro moderato");
        expect(Math.abs(drawn.baseline - allegro.baseline)).toBeLessThan(0.1);
        expect(drawn.left - allegro.right).toBeGreaterThan(3);
        expect(drawn.left - allegro.right).toBeLessThan(15);
    });

    it("keeps the document order: words, mark, words and mark, words", async () => {
        const around: { texts: Map<string, Box>, note: Box } = await render(score(direction(words("Adagio [") + mark + words("]"))));
        const closing: Box = around.texts.get("]");
        expect(around.texts.get("Adagio [").right).toBeLessThan(around.note.left);
        expect(closing.left).toBeGreaterThan(around.note.right - 1);
        expect(closing.left - around.note.right).toBeLessThan(6);
        expect(Math.abs(closing.baseline - around.note.baseline)).toBeLessThan(0.1);
        const after: { texts: Map<string, Box>, note: Box } = await render(score(direction(mark + words("circa"))));
        expect(after.texts.get("circa").left).toBeGreaterThan(after.note.right);
        expect(Math.abs(after.texts.get("circa").baseline - after.note.baseline)).toBeLessThan(0.1);
    });

    it("ignores a line break at the end of the words", async () => {
        const { texts, note: drawn } = await render(score(direction(words("più quieto\n") + mark)));
        expect(Math.abs(drawn.baseline - texts.get("più quieto").baseline)).toBeLessThan(0.1);
    });

    it("also without a <sound tempo>", async () => {
        const { texts, note: drawn } = await render(score(direction(words("Allegro") + mark, "")));
        expect(Math.abs(drawn.baseline - texts.get("Allegro").baseline)).toBeLessThan(0.1);
    });

    it("stacks words and a mark of two directions", async () => {
        const { texts, note: drawn } = await render(score(direction(words("Allegro")) + direction(mark)));
        expect(drawn.baseline).toBeLessThan(texts.get("Allegro").baseline - 10);
    });

    it("keeps the line inside the staff line in the last measure of a system", async () => {
        const { texts, note: drawn, staffRight, osmd } =
            await render(score("", direction(words("Allegro molto vivace") + mark)), 700);
        expect(osmd.GraphicSheet.MusicPages[0].MusicSystems.length).toBe(1);
        expect(drawn.right).toBeLessThan(staffRight + 1);
        expect(Math.abs(drawn.baseline - texts.get("Allegro molto vivace").baseline)).toBeLessThan(0.1);
    });

    it("stacks them where the line has no room", async () => {
        const { texts, note: drawn, staffRight } =
            await render(score("", direction(words("Allegro molto vivace e con fuoco, ma non troppo presto") + mark)), 560);
        expect(drawn.right).toBeLessThan(staffRight + 1);
        expect(Math.abs(drawn.baseline - texts.get("Allegro molto vivace e con fuoco, ma non troppo presto").baseline)).toBeGreaterThan(10);
    });

    // Rachmaninoff, Cello Sonata Op.19 I m107
    it("keeps the words on the line of their mark at the end of a dashed line", async () => {
        const rit: string = "<direction placement=\"above\"><direction-type><words font-style=\"italic\">rit.</words></direction-type>" +
            "<direction-type><dashes type=\"start\"/></direction-type></direction>";
        const stop: string = "<direction><direction-type><dashes type=\"stop\"/></direction-type></direction>";
        const xml: string = score(stop + direction(words("Con moto.") + mark))
            .replace(note, rit + note.replace("<octave>4", "<octave>6")); // (the dashed line is higher than the words)
        const { texts, note: drawn, osmd } = await render(xml);
        expect((osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0] as any).ExpressionDashes.length).toBeGreaterThan(0);
        expect(Math.abs(drawn.baseline - texts.get("Con moto.").baseline)).toBeLessThan(0.1);
        expect(texts.get("Con moto.").baseline).toBeGreaterThan(texts.get("rit.").baseline + 10);
    });

    // Rachmaninoff, Cello Sonata Op.19 I, cello m17
    it("gives the line its room in the measure before the last one of a system", async () => {
        const { texts, note: drawn, staffRight, osmd } =
            await render(score(direction(words("Allegro molto vivace") + mark)), 510);
        expect(osmd.GraphicSheet.MusicPages[0].MusicSystems.length).toBe(1);
        expect(drawn.right).toBeLessThan(staffRight + 1);
        expect(Math.abs(drawn.baseline - texts.get("Allegro molto vivace").baseline)).toBeLessThan(0.1);
    });

    it("draws a mood upright only with font-style=\"normal\"", async () => {
        const mood: (style: string) => Promise<string> = async style => {
            const { osmd } = await render(score(`<direction placement="above"><direction-type><words${style}>agitato</words></direction-type></direction>`));
            const text: Element = Array.from((osmd as any).container.querySelectorAll("text") as NodeListOf<Element>)
                .find(t => t.textContent.trim() === "agitato");
            return text.getAttribute("font-style") ?? "normal";
        };
        expect(await mood("")).toBe("italic");
        expect(await mood(" font-style=\"italic\"")).toBe("italic");
        expect(await mood(" font-style=\"normal\"")).toBe("normal");
    });
});
