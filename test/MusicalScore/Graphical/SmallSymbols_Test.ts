import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { VexFlowThumbPositionGlyph } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowThumbPositionGlyph";
import { VexFlowBowGlyph } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowBowGlyph";
import { VexFlowHarmonicGlyph } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowHarmonicGlyph";
import { ArticulationEnum } from "../../../src/MusicalScore/VoiceData/VoiceEntry";
import { ClefInstruction } from "../../../src/MusicalScore/VoiceData/Instructions/ClefInstruction";
import { Note } from "../../../src/MusicalScore/VoiceData/Note";
import { SourceMeasure } from "../../../src/MusicalScore/VoiceData/SourceMeasure";
import { GraphicalLabel } from "../../../src/MusicalScore/Graphical/GraphicalLabel";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";

/**
 * Small symbols drawn as in the prints (2026-11-14), each with a synthetic fixture shaped like the case it fixes. Same
 * fixtures and checks as osmd-dart test/render_small_symbols_test.dart (the text signs ♭♯♮‿ are drawn in the app only:
 * the browser falls back on a system font).
 *
 * - test_clef_changes_at_measure_end: piano m2 with an F clef before its last beat and a G clef at its end, both after
 *   <forward>s (Vieuxtemps, Grand Concerto Op. 31, piano m104). The G clef was lost.
 * - test_measure_rest_senza_misura: <rest measure="yes"> in a measure without a time signature (Haydn, Cello Concerto
 *   Hob. VIIb:2 I, cadenza): a whole rest, not a dotted half rest.
 * - test_marcato_thumb_double_stem: a thumb position over a fingering, and notes with <stem>double</stem>.
 * - test_thumb_positions_in_double_stops: thumb positions above and below double stops (Popper, Op. 73 No. 13).
 * - test_fingerings_stacked_from_top_down: fingerings and thumb positions at one note, in the XML from the top down (Popper).
 * - test_harmonics_stacked_with_fingerings: the same with harmonic signs.
 * - test_bows_stacked_with_fingerings: the same with bow signs (Rachmaninoff, Cello Sonata Op. 19 II m55).
 * - test_slur_over_bow_outside_fingering: slurs from and to notes with a bow outside their fingering (Popper, Op. 73 No. 23 m73).
 * - test_beam_across_barline: sixteenths beamed from m1 into m2 (Saint-Saëns, Bassoon Sonata Op. 168 II m46-47).
 * - test_lyric_extend_over_rests: a melisma carried over rests by <extend type="continue"/> (Handel, Care selve).
 */
describe("Small symbols", () => {
    const notesOf: (measure: SourceMeasure) => Note[] = (measure: SourceMeasure) => {
        const notes: Note[] = [];
        for (const verticalContainer of measure.VerticalSourceStaffEntryContainers) {
            for (const entry of verticalContainer.StaffEntries) {
                for (const voiceEntry of entry?.VoiceEntries ?? []) {
                    notes.push(...voiceEntry.Notes);
                }
            }
        }
        return notes;
    };
    const clefName: (clef: ClefInstruction) => string = (clef: ClefInstruction) => `${clef.ClefType}${clef.Line}`;
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    const render: (fixture: string) => Promise<void> = async (fixture: string) => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore(fixture));
        osmd.render();
    };
    afterEach(() => {
        osmd?.clear();
        container?.remove();
    });

    it("a clef at the end of a measure after a clef before its last beat is kept: the next measure is in that clef", async () => {
        await render("test_clef_changes_at_measure_end.musicxml");
        const m2: SourceMeasure = osmd.Sheet.SourceMeasures[1];
        const mid: string[] = [];
        for (const verticalContainer of m2.VerticalSourceStaffEntryContainers) {
            for (const instruction of verticalContainer.StaffEntries[0]?.Instructions ?? []) {
                if (instruction instanceof ClefInstruction) {
                    mid.push(`${verticalContainer.Timestamp.RealValue}:${clefName(instruction)}`);
                }
            }
        }
        const G: string = clefName(new ClefInstruction());
        const F4: string = mid.length === 1 ? mid[0].split(":")[1] : "";
        expect(mid, "the F clef at its time, before the D3").to.deep.equal([`0.75:${F4}`]);
        expect(F4).to.not.equal(G);
        const end: string[] = m2.LastInstructionsStaffEntries[0].Instructions
            .filter(i => i instanceof ClefInstruction).map(i => clefName(i as ClefInstruction));
        expect(end, "the G clef at the end of m2").to.deep.equal([G]);
        const m3: VexFlowMeasure = osmd.GraphicSheet.MeasureList[2][0] as VexFlowMeasure;
        expect(clefName(m3.InitiallyActiveClef), "m3 in the treble clef").to.equal(G);
    });

    it("<rest measure=\"yes\"> is a whole measure rest, also in a measure without a time signature: a whole rest without a dot", async () => {
        await render("test_measure_rest_senza_misura.musicxml");
        for (const index of [1, 2]) {
            const rests: Note[] = notesOf(osmd.Sheet.SourceMeasures[index]);
            expect(rests.length).to.equal(1);
            expect(rests[0].IsWholeMeasureRest, `m${index + 1}`).to.equal(true);
            const measure: VexFlowMeasure = osmd.GraphicSheet.MeasureList[index][0] as VexFlowMeasure;
            const gve: VexFlowVoiceEntry = measure.staffEntries[0].graphicalVoiceEntries[0] as VexFlowVoiceEntry;
            const note: any = gve.vfStaveNote;
            expect(note.getDuration(), `m${index + 1}: a whole rest`).to.equal("w");
            expect(note.getModifiers().filter((m: any) => m.getCategory() === "dots").length, `m${index + 1}: no dot`).to.equal(0);
        }
    });

    it("a thumb position is drawn over the note's fingering", async () => {
        await render("test_marcato_thumb_double_stem.musicxml");
        const measure: VexFlowMeasure = osmd.GraphicSheet.MeasureList[0][0] as VexFlowMeasure;
        const labels: GraphicalLabel[] = measure.staffEntries[1].FingeringEntries;
        expect(labels.map(l => l.Label.text)).to.deep.equal(["2", VexFlowThumbPositionGlyph.LabelText]);
        const fingeringTop: number = labels[0].PositionAndShape.RelativePosition.y + labels[0].PositionAndShape.BorderTop;
        const thumb: any = labels[1].PositionAndShape;
        // stacked on the fingering like a second fingering (at the stacking distance from its top, and the sign's gap)
        expect(thumb.RelativePosition.y).to.be.closeTo(fingeringTop - osmd.EngravingRules.FingeringPaddingY - VexFlowThumbPositionGlyph.Gap, 1e-9);
        expect(thumb.BorderBottom - thumb.BorderTop).to.be.closeTo(VexFlowThumbPositionGlyph.Height, 1e-9);
        // drawn as the glyph, not as text
        expect(container.innerHTML.includes(VexFlowThumbPositionGlyph.LabelText), "no text of the sign").to.equal(false);
    });

    it("thumb positions are drawn on the side they are placed on, one on each side of a double stop", async () => {
        await render("test_thumb_positions_in_double_stops.musicxml");
        const measure: VexFlowMeasure = osmd.GraphicSheet.MeasureList[0][0] as VexFlowMeasure;
        const thumb: string = VexFlowThumbPositionGlyph.LabelText;
        // the labels above the staff and those below it (before, one thumb per double stop, always above)
        const sides: string[][][] = measure.staffEntries.map(entry => [true, false].map(above => entry.FingeringEntries
            .filter(label => label.PositionAndShape.RelativePosition.y < 2 === above).map(label => label.Label.text)));
        expect(sides).to.deep.equal([[["3"], [thumb]], [[thumb], [thumb]], [[thumb], []], [[thumb], []]]);
    });

    it("fingerings and thumb positions at one note are stacked in the XML's order, from the top down", async () => {
        await render("test_fingerings_stacked_from_top_down.musicxml");
        const texts: string[] = osmd.GraphicSheet.MeasureList.flatMap(measures => measures[0].staffEntries).map(entry =>
            [...entry.FingeringEntries].sort((a, b) => a.PositionAndShape.RelativePosition.y - b.PositionAndShape.RelativePosition.y)
                .map(label => label.Label.text === VexFlowThumbPositionGlyph.LabelText ? "T" : label.Label.text).join(" "));
        // (before: "T" always outside, and the first of two fingerings below outside)
        expect(texts).to.deep.equal(["T 0", "0 T", "0 T", "T 0", "3 0", "0 4", "0 T", "0 T T 0"]);
    });

    it("a harmonic sign is stacked with the fingerings and thumb positions of its note in the XML's order", async () => {
        await render("test_harmonics_stacked_with_fingerings.musicxml");
        const signs: Map<string, string> = new Map([[VexFlowThumbPositionGlyph.LabelText, "T"], [VexFlowHarmonicGlyph.LabelText, "o"]]);
        // the labels from the top down, and a "*" where the ring is the note's articulation (next to its note)
        const texts: string[] = osmd.GraphicSheet.MeasureList.flatMap(measures => measures[0].staffEntries).map(entry => [
            ...[...entry.FingeringEntries].sort((a, b) => a.PositionAndShape.RelativePosition.y - b.PositionAndShape.RelativePosition.y)
                .map(label => signs.get(label.Label.text) ?? label.Label.text),
            ...entry.graphicalVoiceEntries.flatMap(voiceEntry => ((voiceEntry as VexFlowVoiceEntry).vfStaveNote as any).modifiers)
                .filter(modifier => modifier.type === "ah").map(() => "*"),
        ].join(" "));
        expect(texts).to.deep.equal([
            "o 3", "3 *", "T *", "o T",
            "3 o", "3 *", "o 3", "T o 3",
            // (a ring on the other side stays at the note; a <harmonic print-object="no"> isn't drawn)
            "3 *", "o 3", "3", "3 o 1 T"]);
        for (const voiceEntry of osmd.Sheet.Instruments[0].Voices[0].VoiceEntries) {
            expect(voiceEntry.Articulations.some(articulation => articulation.articulationEnum === ArticulationEnum.naturalharmonic)).to.equal(true);
        }
    });

    it("a bow sign is stacked with the fingerings, thumb positions and harmonic signs of its note in the XML's order", async () => {
        await render("test_bows_stacked_with_fingerings.musicxml");
        const signs: Map<string, string> = new Map([[VexFlowThumbPositionGlyph.LabelText, "T"], [VexFlowHarmonicGlyph.LabelText, "o"],
            [VexFlowBowGlyph.DownBow.LabelText, "m"], [VexFlowBowGlyph.UpBow.LabelText, "v"]]);
        // the labels from the top down, and "M", "V", "*" where a bow or the ring is the note's articulation (next to its note)
        const articulations: Map<string, string> = new Map([["am", "M"], ["a|", "V"], ["ah", "*"]]);
        const texts: string[] = osmd.GraphicSheet.MeasureList.flatMap(measures => measures[0].staffEntries).map(entry => [
            ...[...entry.FingeringEntries].sort((a, b) => a.PositionAndShape.RelativePosition.y - b.PositionAndShape.RelativePosition.y)
                .map(label => signs.get(label.Label.text) ?? label.Label.text),
            ...entry.graphicalVoiceEntries.flatMap(voiceEntry => ((voiceEntry as VexFlowVoiceEntry).vfStaveNote as any).modifiers)
                .filter(modifier => articulations.has(modifier.type)).map(modifier => articulations.get(modifier.type)),
        ].join(" "));
        expect(texts).to.deep.equal([
            "m 1", "1 M", "v 1", "m 1",
            "m T", "T M", "m *", "o M",
            "1 m", "1 M", "v 2 *", "m 1",
            // (double stops: the bow is the whole chord's)
            "m 3 1", "m 3", "3 1 M", "3 m 1",
            // (a fingering on the other side; <down-bow print-object="no"> as before; the ring over the bow; a bow alone)
            "1 M", "1 M", "o m 3", "M"]);
        // the labels of one entry don't overlap (the text boxes of two digits by their padding)
        for (const entry of osmd.GraphicSheet.MeasureList.flatMap(measures => measures[0].staffEntries)) {
            const labels: GraphicalLabel[] = [...entry.FingeringEntries].sort((a, b) =>
                a.PositionAndShape.RelativePosition.y - b.PositionAndShape.RelativePosition.y);
            const boxes: number[][] = labels.map(label => label.PositionAndShape)
                .map(box => [box.RelativePosition.y + box.BorderTop, box.RelativePosition.y + box.BorderBottom]);
            for (let i: number = 1; i < boxes.length; i++) {
                const areDigits: boolean = !signs.has(labels[i - 1].Label.text) && !signs.has(labels[i].Label.text);
                expect(boxes[i][0]).to.be.at.least(boxes[i - 1][1] + (areDigits ? osmd.EngravingRules.FingeringPaddingY : 0) - 1e-9);
            }
        }
        // every bow stays an articulation of its voice entry
        for (const voiceEntry of osmd.Sheet.Instruments[0].Voices[0].VoiceEntries) {
            expect(voiceEntry.Articulations.some(articulation => articulation.articulationEnum === ArticulationEnum.downbow ||
                articulation.articulationEnum === ArticulationEnum.upbow)).to.equal(true);
        }
    });

    it("a slur goes over a bow sign outside the fingering of its start or end note", async () => {
        await render("test_slur_over_bow_outside_fingering.musicxml");
        const slurs: GraphicalSlur[] = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0].GraphicalSlurs;
        const bows: GraphicalLabel[] = osmd.GraphicSheet.MeasureList.flatMap(measures => measures[0].staffEntries)
            .flatMap(entry => entry.FingeringEntries).filter(label => VexFlowBowGlyph.isBowLabel(label.Label.text));
        expect(slurs.length).to.equal(3);
        expect(bows.length).to.equal(4);
        for (const { PositionAndShape: box } of bows) {
            const [left, right] = [box.RelativePosition.x + box.BorderLeft, box.RelativePosition.x + box.BorderRight];
            const points: PointF2D[] = slurs.flatMap(slur => Array.from({ length: 101 }, (_, i) => slur.calculateCurvePointAtIndex(i / 100)))
                .filter(point => point.x > left && point.x < right);
            expect(points.length).to.be.greaterThan(0);
            for (const point of points) {
                expect(point.y).to.be.lessThan(box.RelativePosition.y + box.BorderTop);
            }
        }
    });

    it("a note with <stem>double</stem> has stems up and down", async () => {
        await render("test_marcato_thumb_double_stem.musicxml");
        // the vertical path segments drawn by the measure (stems: "M x y L x y2", about 3.5 staff spaces)
        const stems: (measureIndex: number, entryIndex: number) => number = (measureIndex: number, entryIndex: number) => {
            const measure: VexFlowMeasure = osmd.GraphicSheet.MeasureList[measureIndex][0] as VexFlowMeasure;
            const note: any = (measure.staffEntries[entryIndex].graphicalVoiceEntries[0] as VexFlowVoiceEntry).vfStaveNote;
            const left: number = note.getAbsoluteX() - 3;
            const right: number = note.getAbsoluteX() + note.getGlyphWidth() + 3;
            let count: number = 0;
            for (const path of Array.from(container.querySelectorAll("path"))) {
                const match: RegExpMatchArray = (path.getAttribute("d") ?? "").trim()
                    .match(/^M\s*([-\d.]+)[\s,]+([-\d.]+)\s*L\s*([-\d.]+)[\s,]+([-\d.]+)\s*$/);
                if (!match) {
                    continue;
                }
                const [x1, y1, x2, y2] = match.slice(1).map(Number);
                const length: number = Math.abs(y2 - y1);
                if (Math.abs(x1 - x2) < 0.01 && length >= 25 && length <= 45 && x1 >= left && x1 <= right) {
                    count++;
                }
            }
            return count;
        };
        expect(stems(0, 0), "m1 A4: one stem").to.equal(1);
        expect(stems(0, 2), "m1 D5: double").to.equal(2);
        expect(stems(1, 0), "m2 C4: double").to.equal(2);
    });

    // Nielsen, Clarinet Concerto Op.57 m426: <scoop line-shape="straight"> on the clarinet's Gb6
    it("a scoop is a straight line rising from the lower left to the notehead, across its accidental", async () => {
        await render("test_scoop_straight.musicxml");
        const measure: VexFlowMeasure = osmd.GraphicSheet.MeasureList[0][0] as VexFlowMeasure;
        const space: number = measure.getVFStave().getSpacingBetweenLines();
        const linesLeftOf: (entryIndex: number) => number = (entryIndex: number) => {
            const note: any = (measure.staffEntries[entryIndex].graphicalVoiceEntries[0] as VexFlowVoiceEntry).vfStaveNote;
            const headLeft: number = note.getAbsoluteX();
            const headY: number = note.getYs()[0];
            let count: number = 0;
            for (const path of Array.from(container.querySelectorAll("path"))) {
                const match: RegExpMatchArray = (path.getAttribute("d") ?? "").trim()
                    .match(/^M\s*([-\d.]+)[\s,]+([-\d.]+)\s*L\s*([-\d.]+)[\s,]+([-\d.]+)\s*$/);
                if (!match) {
                    continue;
                }
                const [x1, y1, x2, y2] = match.slice(1).map(Number);
                if (Math.abs(x2 - x1 - 3 * space) < 0.01 && Math.abs(y1 - y2 - 1.3 * space) < 0.01 &&
                    Math.abs(x2 - headLeft) < 0.5 * space && y2 < headY && y1 > headY) {
                    count++;
                }
            }
            return count;
        };
        expect(linesLeftOf(0), "the scooped Gb5").to.equal(1);
        expect(linesLeftOf(1), "the F5 has none").to.equal(0);
    });

    it("a beam carried over the barline is drawn in each measure, its notes beamed, not flagged", async () => {
        await render("test_beam_across_barline.musicxml");
        for (const index of [0, 1]) {
            const notes: Note[] = notesOf(osmd.Sheet.SourceMeasures[index]);
            expect(notes.length).to.equal(12);
            const beams: Set<any> = new Set(notes.map(n => n.NoteBeam));
            expect(beams.size, `m${index + 1}: one beam`).to.equal(1);
            expect([...beams][0], `m${index + 1}: beamed`).to.not.equal(undefined);
            const measure: VexFlowMeasure = osmd.GraphicSheet.MeasureList[index][0] as VexFlowMeasure;
            for (const entry of measure.staffEntries) {
                const note: any = (entry.graphicalVoiceEntries[0] as VexFlowVoiceEntry).vfStaveNote;
                expect(note.beam, `m${index + 1}: no flag`).to.not.equal(undefined);
                expect(note.beam).to.not.equal(null);
            }
        }
    });

    it("a lyric extend carried over rests by <extend type=\"continue\"/> goes on to its stop note", async () => {
        await render("test_lyric_extend_over_rests.musicxml");
        const line: any = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0];
        expect(line.LyricLines.length).to.equal(1);
        const m2: any = osmd.GraphicSheet.MeasureList[1][0];
        const stopEntry: any = m2.staffEntries[m2.staffEntries.length - 1];
        const stopX: number = m2.PositionAndShape.RelativePosition.x + stopEntry.PositionAndShape.RelativePosition.x;
        expect(line.LyricLines[0].End.x, "past the rests, under the stop note (m2 C5)").to.be.greaterThan(stopX);
    });
});
