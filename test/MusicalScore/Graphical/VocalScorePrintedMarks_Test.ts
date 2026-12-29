import { expect } from "vitest";
import Vex from "vexflow";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { BoundingBox } from "../../../src/MusicalScore/Graphical/BoundingBox";
import { GraphicalInstantaneousTempoExpression } from "../../../src/MusicalScore/Graphical/GraphicalInstantaneousTempoExpression";
import { GraphicalLyricEntry } from "../../../src/MusicalScore/Graphical/GraphicalLyricEntry";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

const VF: any = Vex.Flow;

/**
 * Marks of printed vocal scores that lay on or over others, one measure or a few of each score.
 * Same fixtures and checks as osmd-dart test/vocal_score_printed_marks_test.dart.
 */
describe("Printed marks of vocal scores", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    async function render(fixture: string, width: number = 1000): Promise<void> {
        container = TestUtils.getDivElement(document);
        container.style.width = `${width}px`;
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
        await osmd.load(TestUtils.getScore(fixture));
        osmd.render();
    }
    afterEach(() => {
        osmd?.clear();
        container?.remove();
    });
    const firstLine: () => StaffLine = () => osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0];

    // Cohan, The Yankee Doodle Boy m21: "CHO." stood twice over itself between the staff and the lyrics.
    it("words written once for each verse stand in the rows of the verses", async () => {
        await render("test_verse_cue.musicxml");
        const line: StaffLine = firstLine();
        const lyrics: GraphicalLyricEntry[] = line.Measures.flatMap(m => m.staffEntries).map(e => e.LyricsEntries)
            .filter(entries => entries.some(lyric => lyric.VerseCue)).flat();
        expect(lyrics.map(lyric => lyric.VerseCue?.Label.text)).to.deep.equal(["CHO.", "CHO."]);
        const cues: BoundingBox[] = line.LyricVerseNumberLabels.filter(label => label.Label.text === "CHO.").map(label => label.PositionAndShape);
        expect(cues.length).to.equal(2);
        expect(Math.abs(cues[0].RelativePosition.y - cues[1].RelativePosition.y), "one in each row").to.be.greaterThan(1);
        expect(line.AbstractExpressions.filter(e => (e.SourceExpression as any)?.Label === "CHO."), "not as words too").to.deep.equal([]);
    });

    // Strauss, Mein Herr Marquis, chorus m28: "a tempo" over and left of "rit."
    it("tempo words over a measure of rests stand in a row, in time", async () => {
        await render("test_tempo_words_over_rests.musicxml");
        for (const line of osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines) {
            const box: (text: string) => BoundingBox = text => (line.AbstractExpressions.find(e =>
                e instanceof GraphicalInstantaneousTempoExpression && e.Label.Label.text === text) as GraphicalInstantaneousTempoExpression)
                .Label.PositionAndShape;
            const rit: BoundingBox = box("rit.");
            const aTempo: BoundingBox = box("a tempo");
            expect(rit.RelativePosition.y).to.be.closeTo(aTempo.RelativePosition.y, 0.01);
            expect(rit.RelativePosition.x + rit.BorderRight).to.be.lessThan(aTempo.RelativePosition.x + aTempo.BorderLeft - 0.5);
            const measure: BoundingBox = line.Measures[1].PositionAndShape;
            expect(rit.RelativePosition.x + rit.BorderLeft).to.be.greaterThan(measure.RelativePosition.x);
            expect(aTempo.RelativePosition.x + aTempo.BorderRight).to.be.lessThan(measure.RelativePosition.x + measure.Size.width);
        }
    });

    // Harris, After the Ball, piano m31: the beam of the small notes ran through the heads of the chords under it.
    it("a beam of cue notes stays off the heads of the voice beyond it", async () => {
        await render("test_cue_beam_over_other_voice.musicxml");
        let checked: number = 0;
        for (const measures of osmd.GraphicSheet.MeasureList) {
            const entries: VexFlowVoiceEntry[] = measures[0].staffEntries.flatMap(e => e.graphicalVoiceEntries) as VexFlowVoiceEntry[];
            const isCue: (gve: VexFlowVoiceEntry) => boolean = gve => gve.notes[0].sourceNote.IsCueNote;
            const beams: Set<any> = new Set(entries.filter(isCue).map(gve => (gve.vfStaveNote as any).beam).filter(beam => beam?.stem_direction < 0));
            for (const beam of beams) {
                const first: number = beam.notes[0].getStemX();
                const last: number = beam.notes[beam.notes.length - 1].getStemX();
                for (const gve of entries.filter(e => !isCue(e) && !e.notes[0].sourceNote.isRest())) {
                    const note: any = gve.vfStaveNote;
                    const x: number = (note.getNoteHeadBeginX() + note.getNoteHeadEndX()) / 2;
                    if (x < first || x > last) {
                        continue;
                    }
                    checked++;
                    expect(beam.getSlopeY(x, first, beam.getBeamYToDraw(), beam.slope), `the beam above the head at x ${x}`)
                        .to.be.lessThan(Math.min(...note.getYs()) - 5);
                }
            }
        }
        expect(checked).to.be.greaterThan(0);
    });

    // Herbert, Ah! Sweet Mystery of Life, piano m29: the strokes lay on the inner of the two slurs above.
    it("the strokes of a tremolo stay off a slur inside its chords", async () => {
        await render("test_tremolo_inner_slur.musicxml", 700);
        const tops: number[] = Array.from(container.querySelectorAll("g[id^=\"osmd-trem0-0-\"]")).map(group =>
            Math.min(...(group.querySelector("path")?.getAttribute("d") ?? "").split(/[MLZ]/).filter(part => part.trim().length > 0)
                .map(part => parseFloat(part.trim().split(" ")[1]))));
        expect(tops.length).to.equal(3);
        const chord: any = (osmd.GraphicSheet.MeasureList[0][0].staffEntries[0].graphicalVoiceEntries[0] as VexFlowVoiceEntry).vfStaveNote;
        // the inner slur leaves from the lower note, B flat 6
        expect(Math.min(...tops)).to.be.greaterThan(Math.max(...chord.getYs()));
    });

    // Herbert, m11: the accent moved out of the slur went into the fermata (in osmd-dart; here the fermata was clear).
    it("a fermata stays outside the accent a slur moved", async () => {
        await render("test_fermata_over_moved_accent.musicxml", 700);
        let checked: number = 0;
        for (const measure of osmd.GraphicSheet.MeasureList[0] as VexFlowMeasure[]) {
            for (const accent of measure.AccentInk) {
                const shift: number = (accent.accent.slurClearanceYShift ?? 0) / 10;
                if (shift >= 0 || !accent.above) {
                    continue;
                }
                const top: number = accent.accent.raisedInkTop?.(accent.accent.slurClearanceYShift) ?? accent.top + shift;
                for (const ink of measure.FermataInk) {
                    if (ink.fermata.getNote() === accent.accent.getNote()) {
                        checked++;
                        expect(ink.bottom + (ink.fermata.slurClearanceYShift ?? 0) / 10).to.be.lessThan(top);
                    }
                }
            }
        }
        expect(checked).to.be.greaterThan(0);
    });

    // Cohan, m84: the segno at the end of the second ending was drawn over its bracket.
    it("a segno at the end of an ending stands above its bracket", async () => {
        await render("test_segno_after_ending_bracket.musicxml", 1400);
        const list: any[] = osmd.GraphicSheet.MeasureList;
        const modifiers: any[] = (list[list.length - 1][0] as VexFlowMeasure).getVFStave().getModifiers();
        const volta: any = modifiers.find(modifier => modifier.getCategory() === "voltas");
        const segno: any = modifiers.find(modifier => modifier instanceof VF.Repetition &&
            [VF.Repetition.type.SEGNO_LEFT, VF.Repetition.type.SEGNO_RIGHT].includes(modifier.symbol_type));
        expect(segno.y_shift, "the sign's height above the bracket").to.be.lessThan(volta.y_shift - 30);
    });

    // Strauss, m58-72: "ha" is held into both endings.
    it("an extend goes on in the later ending that holds it", async () => {
        await render("test_lyric_extend_later_ending.musicxml", 4000);
        const measure: VexFlowMeasure = osmd.GraphicSheet.MeasureList[14][0] as VexFlowMeasure; // m72
        const box: BoundingBox = measure.PositionAndShape;
        const x: number = box.RelativePosition.x;
        const inSecond: any[] = measure.ParentStaffLine.LyricLines.filter(line => line.Start.x > x - 0.5 && line.Start.x < x + box.Size.width / 2);
        expect(inSecond.length).to.equal(1);
        expect(inSecond[0].End.x).to.be.lessThan(x + box.Size.width);
    });

    // Strauss, m53: the chorus comes in; its group has a name only.
    it("a group without an abbreviation shows its name where it comes in", async () => {
        await render("test_group_shown_first_later.musicxml");
        const labels: string[][] = osmd.GraphicSheet.MusicPages[0].MusicSystems.map(system => system.Labels.map(label => label.Label.text));
        expect(labels.length).to.equal(2);
        expect(labels[0]).not.to.include("CHOR.");
        expect(labels[1]).to.include("CHOR.");
    });

    // Sullivan, A Wand'ring Minstrel I, chorus m103: the tie's end ran through the reminder at the tied note.
    it("a tie ends before the accidental of its last note", async () => {
        await render("test_tie_before_accidental.musicxml");
        let checked: number = 0;
        for (const measure of osmd.GraphicSheet.MeasureList.flat()) {
            for (const tie of (measure as VexFlowMeasure).vfTies as any[]) {
                const last: any = tie.last_note;
                if (!tie.first_note || !last?.getModifiers().some((modifier: any) => modifier instanceof VF.Accidental)) {
                    continue;
                }
                const accidental: any = last.getModifiers().find((modifier: any) => modifier instanceof VF.Accidental);
                checked++;
                expect(last.getTieLeftX() + (tie.render_options.last_x_shift ?? 0)).to.be.lessThan(last.getNoteHeadBeginX() - accidental.getWidth());
            }
        }
        expect(checked).to.be.greaterThan(0);
    });
});
