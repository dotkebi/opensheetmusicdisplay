import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { TestUtils } from "../../Util/TestUtils";
import Vex from "vexflow";
import VF = Vex.Flow;

/**
 * The accent of a lower voice placed above (placement="above": without one, two voices put it on its stem side, below,
 * see ArticulationVoicesOutside_Test). When another voice's notes are there, it goes above them and their stem
 * (Schumann, Myrthen 11 m12, left hand: the accent of F#3 was drawn inside the upper voice's chord A3-F#4). And the
 * accent at the start of a slur below no longer moves down when it is above the note (it was pushed further into the
 * chord). Same as osmd-dart test/accent_other_voices_test.dart.
 */
describe("Accent clear of the other voices", () => {
    function score(lowerVoice: string, upper: string): string {
        return "<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\">" +
            "<part-list><score-part id=\"P1\"><part-name>Piano</part-name></score-part></part-list><part id=\"P1\">" +
            "<measure number=\"1\"><attributes><divisions>2</divisions><time><beats>2</beats><beat-type>4</beat-type></time>" +
            "<clef><sign>F</sign><line>4</line></clef></attributes>" + lowerVoice +
            (upper ? "<backup><duration>4</duration></backup>" + upper : "") + "</measure></part></score-partwise>";
    }
    // 11 m12, left hand: voice 5 F#3 (down stem, accent, slur below to B2), voice 6 the chord A3 B3 D#4 F#4 (up stem)
    const lower: string =
        "<note><pitch><step>F</step><alter>1</alter><octave>3</octave></pitch><duration>3</duration><voice>5</voice><type>quarter</type>" +
        "<dot/><stem>down</stem><notations><articulations><accent placement=\"above\"/></articulations>" +
        "<slur type=\"start\" number=\"1\" placement=\"below\"/>" +
        "</notations></note>" +
        "<note><pitch><step>B</step><octave>2</octave></pitch><duration>1</duration><voice>5</voice><type>eighth</type><stem>down</stem>" +
        "<notations><slur type=\"stop\" number=\"1\"/></notations></note>";
    const chord: string = [["A", 0, 3], ["B", 0, 3], ["D", 1, 4], ["F", 1, 4]].map(([step, alter, octave], i) =>
        `<note>${i > 0 ? "<chord/>" : ""}<pitch><step>${step}</step><alter>${alter}</alter><octave>${octave}</octave></pitch>` +
        `<duration>4</duration><voice>6</voice><type>half</type>${i === 0 ? "<stem>up</stem>" : ""}</note>`).join("");

    /** the y of the last drawn accent glyph (the final draw, after the skyline's), recorded while rendering */
    let drawnY: number;
    async function render(xml: string): Promise<OpenSheetMusicDisplay> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "800px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        // (the VexFlow notes and their articulations are created at load)
        const proto: any = (VF as any).Articulation.prototype;
        const draw: any = proto.draw;
        proto.draw = function (): void {
            const glyphRender: any = this.glyph.render;
            this.glyph.render = (ctx: any, x: number, y: number): void => {
                if (this.type === "a>") { drawnY = y; }
                glyphRender.call(this.glyph, ctx, x, y);
            };
            try { draw.call(this); } finally { this.glyph.render = glyphRender; }
        };
        try {
            await osmd.load(xml);
            osmd.render();
        } finally {
            proto.draw = draw;
        }
        return osmd;
    }
    /** the accent's drawn y (its glyph's anchor) and the notes of the first staff entry */
    function accent(osmd: OpenSheetMusicDisplay): { y: number, accented: any, other: any } {
        const entries: VexFlowVoiceEntry[] = osmd.GraphicSheet.MeasureList[0][0].staffEntries[0].graphicalVoiceEntries as VexFlowVoiceEntry[];
        const accented: any = entries.find(e => e.parentVoiceEntry.ParentVoice.VoiceId === 5).vfStaveNote;
        const other: any = entries.find(e => e.parentVoiceEntry.ParentVoice.VoiceId === 6)?.vfStaveNote;
        return { y: drawnY, accented, other };
    }

    it("moves a low note's accent off the first lower ledger line", async () => {
        const low: string = lower.replace("<step>F</step><alter>1</alter><octave>3</octave>", "<step>D</step><octave>2</octave>");
        const { y, accented } = accent(await render(score(low, "")));
        expect(y).to.be.closeTo(accented.getStave().getYForLine(3.5), 0.01);
    });

    it("puts the accent of the lower voice above the upper voice's chord and stem", async () => {
        const osmd: OpenSheetMusicDisplay = await render(score(lower, chord));
        const { y, other } = accent(osmd);
        const stem: any = other.getStemExtents();
        expect(y, `accent at ${y}, chord stem tip at ${stem.topY}`).to.be.lessThan(stem.topY);
    });

    // A re-render took the first render's shift off the restored y shift once more: the accent of the middle one of three
    //   voices with one stem (Glière, Horn Concerto III m305, left hand) went down below their heads.
    it("puts the accent at the same place on every render", async () => {
        const osmd: OpenSheetMusicDisplay = await render(score(lower, chord));
        const first: number = drawnY;
        for (const n of [2, 3]) {
            osmd.render();
            expect(drawnY, `render ${n}`).to.be.closeTo(first, 0.01);
        }
        const voice: (pitch: string, id: number, accented?: boolean) => string = (pitch, id, accented) =>
            `<note><pitch><step>${pitch[0]}</step><octave>${pitch[1]}</octave></pitch><duration>4</duration><voice>${id}</voice>` +
            `<type>half</type><stem>up</stem>${accented ? "<notations><articulations><accent/></articulations></notations>" : ""}</note>`;
        const back: string = "<backup><duration>4</duration></backup>";
        const osmd3: OpenSheetMusicDisplay = await render(score(voice("E3", 6) + back + voice("B3", 7) + back + voice("G3", 5, true), ""));
        const middle: number = drawnY;
        expect(middle).to.be.lessThan(Math.min(...osmd3.GraphicSheet.MeasureList[0][0].staffEntries[0].graphicalVoiceEntries
            .map(entry => (entry as any).vfStaveNote.getStemExtents().topY)));
        osmd3.render();
        expect(drawnY, "middle voice, render 2").to.be.closeTo(middle, 0.01);
    });

    // Schumann, Die beiden Grenadiere m61, piano: the accent over the stem of G3-B3-D4, whose tip is on the fourth line,
    //   hung on the top line of the staff.
    describe("at the end of a stem that ends inside the staff", () => {
        const space: number = 10;
        const note: (pitches: string[], stem: string, notations: string, voice?: number) => string = (pitches, stem, notations, voice = 5) =>
            pitches.map((pitch, i) => `<note>${i ? "<chord/>" : ""}<pitch><step>${pitch[0]}</step><octave>${pitch[1]}</octave></pitch>` +
                `<duration>4</duration><voice>${voice}</voice><type>half</type><stem>${stem}</stem>` +
                `${i ? "" : `<notations><articulations>${notations}</articulations></notations>`}</note>`).join("");
        const accentAt: (placement: string) => string = placement => `<accent placement="${placement}"/>`;

        it("goes just outside the staff", async () => {
            // (bass clef: the stem ends on the fourth line, and on the second one)
            for (const [pitches, stem, placement, line] of [[["D2", "F2"], "up", "above", -0.5], [["B3"], "down", "below", 4.5]] as
                [string[], string, string, number][]) {
                const osmd: OpenSheetMusicDisplay = await render(score(note(pitches, stem, accentAt(placement)), ""));
                const { y, accented } = accent(osmd);
                expect((y - accented.getStave().getYForLine(0)) / space, `${pitches} ${placement}`).to.be.closeTo(line, 0.01);
                osmd.render();
                expect(drawnY, "render 2").to.be.closeTo(y, 0.01);
            }
        });

        it("stays at the notehead, or where something else goes beyond it", async () => {
            const inside: (xml: string) => Promise<void> = async xml => {
                const { y, accented } = accent(await render(xml));
                const line: number = (y - accented.getStave().getYForLine(0)) / space;
                expect(line).to.be.within(0, 4);
            };
            await inside(score(note(["E3"], "down", accentAt("above")), ""));
            // (an up-bow over it)
            await inside(score(note(["F2"], "up", accentAt("above")).replace("</articulations>",
                "</articulations><technical><up-bow placement=\"above\"/></technical>"), ""));
        });
    });

    it("keeps the accent next to its note without another voice, also at a slur below", async () => {
        const osmd: OpenSheetMusicDisplay = await render(score(lower, ""));
        const { y, accented } = accent(osmd);
        const head: number = Math.min(...accented.getYs());
        const space: number = accented.getStave().getSpacingBetweenLines();
        // a space above the notehead at least (not pushed down by the slur below), and not moved away (one and a half at most)
        expect(head - y, `accent ${head - y}px above the notehead`).to.be.at.least(space - 0.01);
        expect(head - y).to.be.lessThan(1.6 * space);
    });
});
