import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { ArticulationEnum } from "../../../src/MusicalScore/VoiceData/VoiceEntry";

/**
 * A caesura (MusicXML <articulations><caesura/>) was read (ArticulationEnum.caesura) and drawn nowhere. It is drawn as two
 * strokes across the staff's top line, whatever its note's height, between its note and the next one of its staff (or
 * the barline), most of the way as a breath mark, clear of the stem and of the head of a note at its height after it.
 * It takes no room in the spacing, but after a quarter or a shorter note or rest (EngravingRules.CaesuraNotePaddingRight), and isn't
 * one of the articulations stacked at the note head. Its value (e.g. curved)
 * and placement aren't read: the plain caesura at the same place.
 * Same as osmd-dart's test/caesura_test.dart, with the same fixture.
 */
describe("Caesura", () => {
    type Ink = { left: number, top: number, right: number, bottom: number };
    type Drawn = { measure: number, modifier: any, note: any, next: any, stave: any, ink: Ink };

    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    afterEach(() => {
        osmd?.clear();
        container?.remove();
    });

    async function render(xml: string | Document, room?: number): Promise<void> {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        osmd.EngravingRules.CaesuraNotePaddingRight = room ?? osmd.EngravingRules.CaesuraNotePaddingRight;
        await osmd.load(xml);
        osmd.render();
    }

    /** The notes and rests of a staff (the first one: the violin with the caesuras), by measure. */
    function notesByMeasure(staff: number = 0): any[][] {
        return osmd.GraphicSheet.MeasureList.map(row => {
            const notes: any[] = [];
            for (const staffEntry of row[staff].staffEntries) {
                for (const gve of staffEntry.graphicalVoiceEntries) {
                    notes.push((gve as VexFlowVoiceEntry).vfStaveNote);
                }
            }
            return notes;
        });
    }

    /** The caesuras drawn, with the note each is attached to and the note after it in its measure. */
    function caesuras(): Drawn[] {
        const drawn: Drawn[] = [];
        notesByMeasure().forEach((notes, measure) => {
            notes.forEach((note, index) => {
                for (const modifier of note.getModifiers()) {
                    if (modifier.isCaesura?.()) {
                        drawn.push({
                            measure: measure + 1, modifier, note, next: notes[index + 1], stave: note.getStave(), ink: modifier.drawnInk,
                        });
                    }
                }
            });
        });
        return drawn;
    }

    /**
     * The caesura is the gap (0.2 staff space) away from left and right, what its note and the next one have at its
     * height; where they leave less room than that (it never widens the spacing), it is centred between them.
     */
    function expectBetween(caesura: Drawn, left: number, right: number): void {
        const gap: number = 0.2 * caesura.stave.getSpacingBetweenLines();
        const ink: Ink = caesura.ink;
        if (right - left >= ink.right - ink.left + 2 * gap - 0.01) {
            expect(ink.left, `m${caesura.measure}`).to.be.greaterThan(left + gap - 0.01);
            expect(ink.right, `m${caesura.measure}`).to.be.lessThan(right - gap + 0.01);
        } else {
            expect((ink.left + ink.right) / 2, `m${caesura.measure} centred in the room there is`).to.be.closeTo((left + right) / 2, 0.01);
        }
    }

    /** The fixture with a fermata at the n-th caesura's note, written before or after its articulations. */
    function withFermata(n: number, before: boolean): string {
        const xml: string = new XMLSerializer().serializeToString(TestUtils.getScore("test_caesura.musicxml"));
        const fermata: string = "<fermata type='upright'/>";
        let i: number = 0;
        return xml.replace(/<articulations>.*?<\/articulations>/g, articulations =>
            ++i !== n ? articulations : before ? fermata + articulations : articulations + fermata);
    }

    function fermataAt(caesura: Drawn): Ink {
        return caesura.note.getModifiers().find((m: any) => m.type === "a@a").drawnInk;
    }

    // Vilia (Lehár), piano m4 and m64
    for (const n of [1, 4]) {
        it(`centres a fermata written after the caesura over it (m${n}, a ${n === 1 ? "note" : "rest"})`, async () => {
            await render(withFermata(n, false));
            const caesura: Drawn = caesuras()[n - 1];
            const fermata: Ink = fermataAt(caesura);
            expect((fermata.left + fermata.right) / 2).to.be.closeTo((caesura.ink.left + caesura.ink.right) / 2, 0.01);
            expect(fermata.bottom).to.be.lessThan(caesura.ink.top);
        });
    }

    // Smetana, String Quartet No. 1 I m136 (notes); Schulhoff, String Quartet No. 1 m23 (measure rests)
    for (const n of [1, 4, 7]) {
        it(`leaves a fermata written before the caesura where it is without one (m${n}, a ${n === 1 ? "note" : "rest"})`, async () => {
            await render(withFermata(n, true));
            const caesura: Drawn = caesuras()[n - 1];
            const beside: Ink = fermataAt(caesura);
            const besideX: number = caesura.note.getAbsoluteX();
            const top: number = beside.bottom - caesura.stave.getYForLine(0);
            expect(caesuras().length).to.equal(7);
            await render(withFermata(n, true).replace(/(<fermata[^>]*>)<articulations>.*?<\/articulations>/, "$1"));
            const note: any = notesByMeasure()[n - 1].find(it => it.getModifiers().some((m: any) => m.type === "a@a"));
            const x: number = note.getAbsoluteX();
            const alone: Ink = note.getModifiers().find((m: any) => m.type === "a@a").drawnInk;
            expect(beside.left - besideX).to.be.closeTo(alone.left - x, 0.01);
            expect(top).to.be.closeTo(alone.bottom - note.getStave().getYForLine(0), 0.01);
        });
    }

    it("tells the two apart in separate <notations> too, whether the caesura is hidden or not", async () => {
        const split: (xml: string) => string = xml => xml
            .replace("<fermata type='upright'/><articulations>", "<fermata type='upright'/></notations><notations><articulations>")
            .replace("</articulations><fermata", "</articulations></notations><notations><fermata");
        const offset: () => number = () => {
            const note: any = notesByMeasure()[0][0];
            const ink: Ink = note.getModifiers().find((m: any) => m.type === "a@a").drawnInk;
            return (ink.left + ink.right) / 2 - note.getModifierStartXY(3, 0).x;
        };
        await render(split(withFermata(1, true)));
        expect(offset()).to.be.closeTo(0, 1);
        await render(split(withFermata(1, false)));
        expect(offset()).to.be.greaterThan(10);
        await render(split(withFermata(1, false)).replace("<notations>", "<notations print-object='no'>"));
        expect(offset()).to.be.closeTo(0, 1);
    });

    // Bach, Brandenburg Concerto No. 3 BWV 1048 I m137
    it("doesn't draw a caesura of a hidden <notations> after a visible one", async () => {
        const xml: Document = new DOMParser().parseFromString(withFermata(1, true).replace("<fermata type='upright'/><articulations>",
            "<fermata type='upright'/></notations><notations print-object='no'><articulations>"), "text/xml");
        for (let i: number = 0; i < 2; i++) { // the same document again, too
            await render(xml);
            expect(caesuras().map(c => c.measure)).to.deep.equal([2, 3, 4, 5, 6, 7]);
            const marks: any[] = osmd.Sheet.SourceMeasures[0].VerticalSourceStaffEntryContainers[0].StaffEntries[0].VoiceEntries[0].Articulations;
            expect(marks.map(mark => [ArticulationEnum[mark.articulationEnum], mark.printObject]))
                .to.have.deep.members([["fermata", true], ["caesura", false]]);
        }
    });

    it("draws each caesura as the two strokes, whatever its value and placement", async () => {
        await render(TestUtils.getScore("test_caesura.musicxml"));
        const drawn: Drawn[] = caesuras();
        expect(drawn.map(c => c.measure)).to.deep.equal([1, 2, 3, 4, 5, 6, 7]);
        for (const caesura of drawn) {
            expect(caesura.modifier.articulation.code, `m${caesura.measure}`).to.equal("v34");
            expect(caesura.ink, `m${caesura.measure} drawn`).to.not.equal(undefined);
        }
        // the same size everywhere: m5's <caesura placement="below">curved</caesura> is the plain one too
        const size: (ink: Ink) => string = (ink: Ink): string => `${(ink.right - ink.left).toFixed(2)}x${(ink.bottom - ink.top).toFixed(2)}`;
        expect(new Set(drawn.map(c => size(c.ink))).size).to.equal(1);
    });

    it("draws it across the staff's top line, whatever its note's height", async () => {
        await render(TestUtils.getScore("test_caesura.musicxml"));
        for (const { measure, stave, ink } of caesuras()) {
            const topLine: number = stave.getYForLine(0);
            const space: number = stave.getSpacingBetweenLines();
            expect((ink.top + ink.bottom) / 2, `m${measure} centred on the top line`).to.be.closeTo(topLine, 0.01);
            expect(ink.top, `m${measure} over the top line`).to.be.lessThan(topLine - 0.5 * space);
            expect(ink.bottom, `m${measure} under the top line`).to.be.greaterThan(topLine + 0.5 * space);
            expect(ink.bottom, `m${measure} within the upper spaces`).to.be.lessThan(stave.getYForLine(2));
        }
    });

    it("draws it between its note and the next note or the barline", async () => {
        await render(TestUtils.getScore("test_caesura.musicxml"));
        for (const { measure, note, next, stave, ink } of caesuras()) {
            const centre: number = (ink.left + ink.right) / 2;
            const ownCentre: number = note.getModifierStartXY(3, 0).x; // (Modifier.Position.ABOVE: the centre of the head)
            const end: number = next ? next.getModifierStartXY(3, 0).x : stave.getX() + stave.getWidth();
            expect(ink.left, `m${measure} after its note`).to.be.greaterThan(ownCentre);
            if (note.isRest()) {
                expect(ink.left, `m${measure} clear of the rest it is at`).to.be.greaterThan(note.getNoteHeadEndX());
            }
            // (over a low note after it, it may reach over that note's head: m4)
            expect(next ? centre : ink.right, `m${measure} before the next note or the barline`).to.be.lessThan(end);
            // well on the way to what follows (most of it, less where a stem or a head at its height is in the way: m3)
            expect(centre - ownCentre, `m${measure} towards what follows`).to.be.greaterThan((end - ownCentre) * 0.4);
        }
    });

    it("keeps it clear of the head of a note at its height after it", async () => {
        await render(TestUtils.getScore("test_caesura.musicxml"));
        for (const caesura of caesuras().filter(c => c.measure === 1 || c.measure === 5)) {
            // D5, on the fourth line: its head reaches into the caesura's height
            const space: number = caesura.stave.getSpacingBetweenLines();
            const headY: number = caesura.next.getYs()[0];
            expect(headY - space / 2, `m${caesura.measure}: the head is at the caesura's height`).to.be.lessThan(caesura.ink.bottom);
            // m1: left of the head, from the centre of its own note (C5, under its height); m5: its own note's head, E5,
            //   is at its height too
            const ownCentre: number = caesura.note.getModifierStartXY(3, 0).x;
            expectBetween(caesura,
                caesura.measure === 5 ? caesura.note.getNoteHeadEndX() : ownCentre - (caesura.ink.right - caesura.ink.left) / 2 - 2,
                caesura.next.getNoteHeadBeginX());
        }
    });

    it("keeps it clear of the stem of a high note after it", async () => {
        await render(TestUtils.getScore("test_caesura.musicxml"));
        const m3: Drawn = caesuras().find(c => c.measure === 3);
        // A5 with its stem down, from over the staff through the top line
        const { topY, baseY } = m3.next.getStemExtents();
        expect(Math.min(topY, baseY), "the stem crosses the caesura's height").to.be.lessThan(m3.ink.bottom);
        expect(Math.max(topY, baseY)).to.be.greaterThan(m3.ink.top);
        // left of the stem (and of the head it starts from, on the ledger line over the staff), right of its own note's
        //   stem (G4, up to its height)
        expect(m3.next.getNoteHeadBeginX()).to.be.lessThan(m3.next.getStemX());
        expectBetween(m3, m3.note.getStemX(), m3.next.getNoteHeadBeginX());
    });

    it("goes towards the next note of its own staff, past the notes of another staff", async () => {
        await render(TestUtils.getScore("test_caesura.musicxml"));
        const cello: any[][] = notesByMeasure(1);
        // m6: after a half note, while the cello has eighths: beyond the cello's notes before the violin's next note
        const m6: Drawn = caesuras().find(c => c.measure === 6);
        expect(cello[5].length).to.equal(8);
        expect(m6.ink.left, "right of the cello's last eighth before the next note").to.be.greaterThan(cello[5][3].getAbsoluteX());
        expect(m6.ink.right, "left of the next note").to.be.lessThan(m6.next.getNoteHeadBeginX());
        // m7: at a whole-measure rest, while the cello has quarters: no next note in its staff, so towards the barline
        const m7: Drawn = caesuras().find(c => c.measure === 7);
        expect(m7.note.isRest()).to.equal(true);
        expect(m7.next).to.equal(undefined);
        expect(m7.ink.left, "right of the rest").to.be.greaterThan(m7.note.getNoteHeadEndX());
        expect(m7.ink.left, "in the last part of the measure").to.be.greaterThan(cello[6][2].getAbsoluteX());
        expect(m7.ink.right, "before the barline").to.be.lessThan(m7.stave.getX() + m7.stave.getWidth());
    });

    it("has room after a quarter or a shorter note or rest", async () => {
        await render(TestUtils.getScore("test_caesura.musicxml"));
        // (m6 a half note, m7 a measure rest)
        expect(caesuras().map(caesura => caesura.note.paddingRight ?? 0)).to.deep.equal([10, 10, 10, 10, 10, 0, 0]);
    });

    it("takes no room itself: the notes are where they are without the caesuras", async () => {
        const xml: string = new XMLSerializer().serializeToString(TestUtils.getScore("test_caesura.musicxml"));
        const positions: () => string[] = (): string[] => [0, 1].flatMap(staff => notesByMeasure(staff).map((notes, measure) => {
            const stave: any = (osmd.GraphicSheet.MeasureList[measure][staff] as VexFlowMeasure).getVFStave();
            return `${stave.getX().toFixed(3)}+${stave.getWidth().toFixed(3)}: ` +
                notes.map(note => `${note.getAbsoluteX().toFixed(3)}/${note.getModifiers().filter(
                    (modifier: any) => modifier.getCategory() === "articulations").length}`).join(" ");
        }));
        await render(xml, 0);
        const withCaesuras: string[] = positions();
        expect(caesuras().length).to.equal(7);
        osmd.clear();
        container.remove();
        const without: string = xml.replace(/<notations>\s*<articulations>\s*<caesura[^>]*(\/>|>[^<]*<\/caesura>)\s*<\/articulations>\s*<\/notations>/g, "");
        expect(without).to.not.contain("caesura/>");
        await render(without);
        expect(caesuras().length).to.equal(0);
        // (the count after each x: a caesura isn't among the articulations stacked at the note head)
        expect(withCaesuras).to.deep.equal(positions());
    });
});
