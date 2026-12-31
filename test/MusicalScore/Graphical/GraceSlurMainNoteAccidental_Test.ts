import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import Vex from "vexflow";

/**
 * A grace note group's arc to its main note keeps clear of the main note's accidental (81sabo glyph contact, 10-28
 * decision R1). The arc is drawn from the two noteheads alone; the accidental between them reaches toward the arc and ran
 * into it:
 * - Goltermann, Cello Concerto No. 3 III m187 (RENDER-0002): three grace notes A3 B3 A3 slurred below to G#3 — the
 *   sharp's lower end crossed the arc.
 * - Sibelius, Violin Concerto III m93 (SIB3C-VIS-pages33_36-014): a stem-down grace A5 slurred (above) to Gb5 — the
 *   flat's stem went through the arc.
 * R1: the ends stay at the noteheads; only the arc's bulge grows, by as much as the arc's inner edge needs to pass the
 * accidental's end on its side by GraceNoteGroup.ACCIDENTAL_CLEARANCE. An arc with no accidental in its way, or one that
 * would need more than MAX_ACCIDENTAL_LIFT, keeps its shape. Same as osmd-dart test/grace_slur_main_note_accidental_test.dart.
 * - Tchaikovsky, Violin Concerto Op.35 I m211 cadenza (12-04): grace notes slurred above to a chord with the accidental on
 *   its bottom note. The arc ran from the bottom heads up through the chords and the accidental; it ends at the outer
 *   heads on its side, the top ones, and arches out past any of the main chord's accidentals. Coming up steeply into
 *   the top head, it ran over the head's corner: it ends on the head (GraceNoteGroup.arcRunsIntoHead).
 * - Kern, They Didn't Believe Me m37, left hand (12-31): the stem-up grace F2 slurred above to A3♮. The arc from the end
 *   of the grace note's stem came up through the natural and would have needed more than MAX_ACCIDENTAL_LIFT. It starts
 *   at the main note's height, over the grace note, and ends higher, above the notehead, as printed; so does one over a
 *   flat (Mozart, Violin Concerto No. 1 I m75), whose stem alone reaches up to the arc. Over a larger leap than
 *   MAX_LEVEL_START it is printed from the stem and keeps its shape (Wieniawski, Violin Concerto No. 2 III m342-343).
 */
describe("Grace note arc over the main note's accidental", () => {
    const score: (clef: string, notes: string) => string = (clef: string, notes: string): string =>
        `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Solo</part-name></score-part></part-list>
<part id="P1"><measure number="1">
<attributes><divisions>4</divisions><key><fifths>0</fifths></key><time><beats>2</beats><beat-type>4</beat-type></time>${clef}</attributes>
${notes}
</measure></part></score-partwise>`;
    const bass: string = "<clef><sign>F</sign><line>4</line></clef>";
    const treble: string = "<clef><sign>G</sign><line>2</line></clef>";
    const graces: string = `
<note><grace slash="yes"/><pitch><step>A</step><octave>3</octave></pitch><voice>1</voice><type>16th</type><stem>down</stem>
<beam number="1">begin</beam><beam number="2">begin</beam><notations><slur type="start" number="2" placement="below"/></notations></note>
<note><grace slash="yes"/><pitch><step>B</step><octave>3</octave></pitch><voice>1</voice><type>16th</type><stem>down</stem>
<beam number="1">continue</beam><beam number="2">continue</beam></note>
<note><grace slash="yes"/><pitch><step>A</step><octave>3</octave></pitch><voice>1</voice><type>16th</type><stem>down</stem>
<beam number="1">end</beam><beam number="2">end</beam></note>`;
    const mainNote: (step: string, alter: number, accidental: string) => string = (step: string, alter: number, accidental: string): string => `
<note><pitch><step>${step}</step>${alter === 0 ? "" : `<alter>${alter}</alter>`}<octave>3</octave></pitch><duration>4</duration><voice>1</voice>
<type>quarter</type>${accidental}<stem>down</stem><notations><slur type="stop" number="2"/></notations></note>
<note><pitch><step>A</step><octave>3</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><stem>down</stem></note>`;

    /** Goltermann No. 3 III m187: G#3 after the graces A3 B3 A3, slurred below. */
    const goltermann: string = score(bass, graces + mainNote("G", 1, "<accidental>sharp</accidental>"));
    /** Sibelius III m93: the stem-down grace A5 slurred (no placement: above, opposite its stem) to Gb5. */
    const sibelius: string = score(treble, `
<note><grace slash="yes"/><pitch><step>A</step><octave>5</octave></pitch><voice>1</voice><type>16th</type><stem>down</stem>
<notations><slur number="3" type="start"/></notations></note>
<note><pitch><step>G</step><alter>-1</alter><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type>
<accidental>flat</accidental><stem>down</stem><notations><slur number="3" type="stop"/></notations></note>
<note><pitch><step>A</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><stem>down</stem></note>`);
    /** No accidental: the arc as before. */
    const natural: string = score(bass, graces + mainNote("G", 0, ""));
    /** A flat under an arc below reaches only half a space down: clear already. */
    const flatBelow: string = score(bass, graces + mainNote("G", -1, "<accidental>flat</accidental>"));

    /** Tchaikovsky, Violin Concerto Op.35 I m211 cadenza: grace notes slurred above to a chord with an accidental on its
     *  bottom note — the grace chord F4 D5 to F5♮ D6, and the grace G♯4 to G♯5 E6. */
    const chordAbove: (grace: string, main: string) => string = (grace: string, main: string): string => score(treble, `
${grace}
${main}
<note><pitch><step>A</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><stem>down</stem></note>`);
    const graceNote: (step: string, alter: number, octave: number, chord: boolean, slur: boolean) => string =
        (step: string, alter: number, octave: number, chord: boolean, slur: boolean): string => `
<note><grace slash="yes"/>${chord ? "<chord/>" : ""}<pitch><step>${step}</step>${alter ? `<alter>${alter}</alter>` : ""}<octave>${octave}</octave></pitch>
<voice>1</voice><type>eighth</type>${alter ? `<accidental>${alter > 0 ? "sharp" : "flat"}</accidental>` : ""}<stem>up</stem>
${slur ? "<notations><slur number=\"1\" placement=\"above\" type=\"start\"/></notations>" : ""}</note>`;
    const chordNote: (step: string, alter: string, octave: number, chord: boolean, slur: boolean) => string =
        (step: string, alter: string, octave: number, chord: boolean, slur: boolean): string => `
<note>${chord ? "<chord/>" : ""}<pitch><step>${step}</step>${alter ? `<alter>${alter === "sharp" ? 1 : 0}</alter>` : ""}<octave>${octave}</octave></pitch>
<duration>4</duration><voice>1</voice><type>quarter</type>${alter ? `<accidental>${alter}</accidental>` : ""}<stem>down</stem>
${slur ? "<notations><slur number=\"1\" placement=\"above\" type=\"stop\"/></notations>" : ""}</note>`;
    const graceChordAbove: string = chordAbove(
        graceNote("F", 0, 4, false, true) + graceNote("D", 0, 5, true, false),
        chordNote("F", "natural", 5, false, true) + chordNote("D", "", 6, true, false));
    const graceAboveToChord: string = chordAbove(
        graceNote("G", 1, 4, false, true),
        chordNote("G", "sharp", 5, false, true) + chordNote("E", "", 6, true, false));

    /** A stem-up grace note slurred above to a stem-down main note. */
    const leapUp: (clef: string, grace: [string, number, number], main: [string, number, number], accidental: string) => string =
        (clef: string, grace: [string, number, number], main: [string, number, number], accidental: string): string => score(clef, `
<note><grace slash="yes"/><pitch><step>${grace[0]}</step>${grace[1] ? `<alter>${grace[1]}</alter>` : ""}<octave>${grace[2]}</octave></pitch>
<voice>1</voice><type>eighth</type><stem>up</stem>
<notations><slur number="1" placement="above" type="start"/></notations></note>
<note><pitch><step>${main[0]}</step>${main[1] ? `<alter>${main[1]}</alter>` : ""}<octave>${main[2]}</octave></pitch><duration>8</duration>
<voice>1</voice><type>half</type><accidental>${accidental}</accidental><stem>down</stem>
<notations><slur number="1" placement="above" type="stop"/></notations></note>`);
    /** Kern, They Didn't Believe Me m37, left hand. */
    const tenthUp: string = leapUp(bass, ["F", 0, 2], ["A", 0, 3], "natural");
    /** Mozart, Violin Concerto No. 1 I m75: an octave to a flat. */
    const octaveUpToFlat: string = leapUp(treble, ["A", -1, 4], ["A", -1, 5], "flat");
    const twoOctavesUp: string = leapUp(treble, ["G", 1, 3], ["G", 1, 5], "sharp");

    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    async function render(xml: string): Promise<{ main: any, group: any }> {
        container = TestUtils.getDivElement(document);
        container.style.width = "1000px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(xml);
        osmd.render();
        for (const entry of osmd.GraphicSheet.MeasureList[0][0].staffEntries) {
            for (const gve of entry.graphicalVoiceEntries as VexFlowVoiceEntry[]) {
                const note: any = gve.vfStaveNote;
                const group: any = note?.getModifiers().find((m: any) => m.getCategory() === "gracenotegroups");
                if (group) {
                    return { main: note, group };
                }
            }
        }
        throw new Error("no grace note group");
    }

    /** The smallest distance (staff spaces) from the drawn accidental's box end on the arc's side to the drawn arc's
     *  outline, over the accidental's columns, or its left `part` of them; negative when the arc runs through the box. */
    function gap(main: any, direction: number, part: number = 1): number {
        const noteGroup: SVGGElement = document.getElementById("vf-" + main.getAttribute("id")) as any;
        const modifiers: Element = Array.from(noteGroup.querySelectorAll("g.vf-modifiers"))[0];
        // the modifiers' own paths (the grace notes, their beams and the arc have their groups): the accidental is the
        //   one next to the notehead (a grace note's slash is farther left)
        const paths: SVGPathElement[] = Array.from(modifiers.children).filter(e => e.tagName === "path") as any;
        const head: number = main.getNoteHeadBeginX();
        const boxes: DOMRect[] = paths.map(path => path.getBBox()).filter(b => b.x + b.width <= head + 0.5);
        expect(boxes.length).to.be.greaterThan(0, "the accidental's path");
        const box: DOMRect = boxes.reduce((a, b) => (a.x + a.width >= b.x + b.width ? a : b));
        const end: number = direction > 0 ? box.y + box.height : box.y;
        const arcGroup: Element = document.getElementById("vf-" + main.getAttribute("id") + "-tie");
        const arc: SVGPathElement = arcGroup.querySelector("path");
        const length: number = arc.getTotalLength();
        let closest: number = Infinity;
        for (let i: number = 0; i <= 2000; i++) {
            const point: DOMPoint = arc.getPointAtLength(length * i / 2000);
            if (point.x < box.x || point.x > box.x + box.width * part) {
                continue;
            }
            closest = Math.min(closest, direction * (point.y - end));
        }
        expect(closest).to.not.equal(Infinity, "the arc passes the accidental");
        return closest / 10;
    }

    for (const [name, xml, direction] of [
        ["Goltermann III m187: G#3, arc below", goltermann, 1],
        ["Sibelius III m93: Gb5, arc above", sibelius, -1],
    ] as [string, string, number][]) {
        it(`${name} — the arc clears the accidental`, async () => {
            const { main, group } = await render(xml);
            expect(group.slur.direction ?? group.slur.last_note.getStemDirection()).to.equal(direction);
            const clearance: number = (Vex.Flow as any).GraceNoteGroup.ACCIDENTAL_CLEARANCE;
            // the outline's inner edge, sampled along the path
            expect(gap(main, direction)).to.be.greaterThan(clearance - 0.05, `lift ${group.arcLift}`);
            expect(group.arcLift).to.be.greaterThan(0);
            expect(group.arcLift).to.be.at.most(2 * (Vex.Flow as any).GraceNoteGroup.MAX_ACCIDENTAL_LIFT * 10);
        });
    }

    for (const [name, xml] of [
        ["Op.35 I m211: grace chord F4 D5 to F5♮ D6", graceChordAbove],
        ["Op.35 I m211: grace G♯4 to G♯5 E6", graceAboveToChord],
    ] as [string, string][]) {
        it(`${name}, arc above — the arc ends at the top heads, clear of the accidental below them`, async () => {
            const { main, group } = await render(xml);
            expect(group.slur.direction).to.equal(-1);
            const top: (note: any) => number = (note: any): number => {
                const ys: number[] = note.getYs();
                return ys.indexOf(Math.min(...ys));
            };
            expect(group.slur.first_indices).to.deep.equal([top(main)]);
            expect(group.slur.last_indices).to.deep.equal([top(group.getGraceNotes()[0])]);
            expect(main.getYs().length).to.equal(2);
            expect(gap(main, -1)).to.be.greaterThan((Vex.Flow as any).GraceNoteGroup.ACCIDENTAL_CLEARANCE);
        });

        // the arc came up steeply into the top head and ran over its corner: it ends on the head instead, at the same
        //   height (12-04 decision)
        it(`${name}, arc above — the arc ends on the top head, not over it`, async () => {
            const { main, group } = await render(xml);
            expect(group.arcEndPulled).to.equal(true);
            const index: number = group.slur.first_indices[0];
            const head: any = main.note_heads[index];
            const headLeft: number = head.getAbsoluteX();
            const end: number = headLeft + head.getWidth() * (Vex.Flow as any).GraceNoteGroup.PULLED_END_AT;
            const arc: SVGPathElement = document.getElementById("vf-" + main.getAttribute("id") + "-tie").querySelector("path");
            const length: number = arc.getTotalLength();
            // the top head's drawn path
            const centreY: number = main.getYs()[index];
            const heads: SVGPathElement[] = Array.from(
                document.getElementById("vf-" + main.getAttribute("id")).querySelectorAll(".vf-notehead"))
                .map((e: Element) => (e.tagName === "path" ? e : e.querySelector("path")) as SVGPathElement)
                .filter((path: SVGPathElement) => {
                    const box: DOMRect = path.getBBox();
                    return box.y <= centreY && centreY <= box.y + box.height && box.x <= end && end <= box.x + box.width;
                });
            expect(heads.length).to.equal(1, "the top head's path");
            let right: number = -Infinity;
            let inside: number = 0;
            for (let i: number = 0; i <= 2000; i++) {
                const point: DOMPoint = arc.getPointAtLength(length * i / 2000);
                right = Math.max(right, point.x);
                if (heads[0].isPointInFill(point)) {
                    inside++;
                }
            }
            expect(right).to.be.closeTo(end, 0.5);
            expect(inside).to.equal(0, "points of the arc's outline in the head");
        });
    }

    /** The y (px) of the arc's ends: over the grace note, and at the main note. */
    function arcEndYs(main: any): [number, number] {
        const arc: SVGPathElement = document.getElementById("vf-" + main.getAttribute("id") + "-tie").querySelector("path");
        const length: number = arc.getTotalLength();
        let start: DOMPoint = arc.getPointAtLength(0);
        let end: DOMPoint = start;
        for (let i: number = 1; i <= 2000; i++) {
            const point: DOMPoint = arc.getPointAtLength(length * i / 2000);
            if (point.x < start.x) {
                start = point;
            }
            if (point.x > end.x) {
                end = point;
            }
        }
        return [start.y, end.y];
    }

    for (const [name, xml, columns] of [
        ["Kern m37: F2 to A3♮", tenthUp, 1],
        ["Mozart K. 207 I m75: A♭4 to A♭5", octaveUpToFlat, (Vex.Flow as any).GraceNoteGroup.FLAT_STEM_WIDTH],
    ] as [string, string, number][]) {
        it(`${name} — the arc runs from the main note's height over the accidental to above the notehead`, async () => {
            const { main, group } = await render(xml);
            expect(group.slur.direction).to.equal(-1);
            expect(group.arcEndPulled).to.equal(true);
            expect(gap(main, -1, columns)).to.be.greaterThan((Vex.Flow as any).GraceNoteGroup.ACCIDENTAL_CLEARANCE - 0.05);
            const [start, end] = arcEndYs(main);
            const head: number = main.getYs()[0];
            expect(head - start).to.be.within(-1, 8.5);
            expect(head - end).to.be.closeTo(10 * (Vex.Flow as any).GraceNoteGroup.LEVEL_END_HEIGHT, 1);
            expect(end).to.be.lessThan(start);
        });
    }

    it("two octaves up — the arc starts at the end of the stem", async () => {
        const { main, group } = await render(twoOctavesUp);
        const stemEnd: number = group.getGraceNotes()[0].getStemExtents().topY;
        expect(Math.abs(arcEndYs(main)[0] - stemEnd)).to.be.lessThan(8);
    });

    for (const [name, xml] of [
        ["Goltermann III m187: G#3, arc below", goltermann],
        ["Sibelius III m93: Gb5, arc above", sibelius],
    ]) {
        it(`${name} — the arc ends after the main note`, async () => {
            const { group } = await render(xml);
            expect(group.arcEndPulled).to.equal(false);
        });
    }

    for (const [name, xml] of [
        ["no accidental", natural],
        ["a flat under an arc below", flatBelow],
    ]) {
        it(`${name} — the arc keeps its shape`, async () => {
            const { group } = await render(xml);
            expect(group.slur.direction).to.equal(1);
            expect(group.arcLift).to.equal(0);
        });
    }
});
