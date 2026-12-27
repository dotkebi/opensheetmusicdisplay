import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { TestUtils } from "../../../Util/TestUtils";
import Vex from "vexflow";
const VF: any = Vex.Flow;

/**
 * Sperger, Sonata for violone and basso, Basso I m30, 50, 52, 75: eighth-note beams whose notes have their stems in both
 * directions (as the source). The beam has to pass between the two groups of noteheads instead of through the heads of
 * the notes whose stems point the other way (VexFlowPatch beam.js fitMixedStems()). Same as osmd-dart
 * test/beam_mixed_stems_heads_test.dart.
 */
describe("Beam with stems in both directions keeps clear of the noteheads", () => {
    it("passes between the heads on both sides", async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "900px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_beam_mixed_stems_heads.musicxml"));
        osmd.render();
        for (let m: number = 0; m < 4; m++) {
            const measure: any = osmd.GraphicSheet.MeasureList[m][0];
            const notes: any[] = measure.staffEntries
                .map((e: any) => (e.graphicalVoiceEntries[0] as VexFlowVoiceEntry).vfStaveNote)
                .filter((n: any) => !n.isRest());
            const beam: any = notes[0].beam;
            expect(beam, `m${m + 1} beamed`).to.not.equal(undefined);
            const dir: number = beam.stem_direction;
            const space: number = notes[0].getStave().getSpacingBetweenLines();
            const width: number = beam.render_options.beam_width;
            const tip0: number = beam.getBeamYToDraw();
            const x0: number = beam.notes[0].getStemX();
            for (const note of notes) {
                // as drawBeamLines(): from the first stem's (extended) tip along the slope
                const line: number = beam.getSlopeY(note.getStemX(), x0, tip0, beam.slope);
                // the beam block reaches from the line towards the beam direction's heads
                const top: number = dir === VF.Stem.UP ? line : line - width;
                const bottom: number = dir === VF.Stem.UP ? line + width : line;
                for (const y of note.getYs()) {
                    const gap: number = y < top ? top - y : y - bottom;
                    // the head (half a space around its centre) stays outside the beam block
                    expect(y < top || y > bottom, `m${m + 1}: head ${y} outside beam ${top}..${bottom}`).to.equal(true);
                    expect(gap, `m${m + 1}: head ${y} clear of the beam ${top}..${bottom}`).to.be.at.least(space / 2 - 0.01);
                }
            }
        }
    });

    // Telemann, Concerto TWV 51:G9 (the source's stems): the beam came close to the heads beside it, or cut the lower ends of
    //   their sharps.
    it("is clear of the whole heads and of the accidentals beside it", async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "900px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_beam_mixed_stems_touch.musicxml"));
        osmd.render();
        let beams: number = 0;
        for (let m: number = 0; m < 6; m++) {
            const measure: any = osmd.GraphicSheet.MeasureList[m][0];
            const seen: Set<any> = new Set(measure.staffEntries
                .map((e: any) => (e.graphicalVoiceEntries[0].vfStaveNote as any).beam).filter((beam: any) => beam));
            for (const beam of seen) {
                beams++;
                const notes: any[] = beam.notes;
                const dir: number = beam.stem_direction;
                const space: number = notes[0].getStave().getSpacingBetweenLines();
                const width: number = beam.render_options.beam_width;
                const x0: number = notes[0].getStemX();
                const x1: number = notes[notes.length - 1].getStemX();
                const clear: (left: number, right: number, top: number, bottom: number, by: number, what: string) => void =
                    (left, right, top, bottom, by, what) => {
                        for (const x of [left, right].map(v => Math.min(x1, Math.max(x0, v)))) {
                            const line: number = beam.getSlopeY(x, x0, beam.getBeamYToDraw(), beam.slope);
                            const beamTop: number = dir === VF.Stem.UP ? line : line - width;
                            expect(Math.max(beamTop - bottom, top - beamTop - width) / space, `m${m + 1} ${what}`).to.be.at.least(by - 0.01);
                        }
                    };
                for (const note of notes) {
                    const left: number = note.getAbsoluteX() + note.getXShift();
                    const y: number = note.getYs()[0];
                    clear(left, left + note.getGlyphWidth(), y - space / 2, y + space / 2, 0.15, `head ${note.keys}`);
                    for (const sharp of note.getModifiers().filter((mod: any) => mod.getCategory() === "accidentals")) {
                        const right: number = note.getModifierStartXY(VF.Modifier.Position.LEFT, 0).x + sharp.getXShift();
                        if (right >= x0) {
                            clear(right - sharp.getWidth(), right, y - 1.4 * space, y + 1.4 * space, 0.05, `sharp of ${note.keys}`);
                        }
                    }
                }
            }
        }
        expect(beams).to.equal(7);
    });
});
