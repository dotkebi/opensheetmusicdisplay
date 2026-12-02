/* eslint-disable @typescript-eslint/no-unused-expressions */
import { expect } from "vitest";
import { TestUtils } from "../../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { GraphicalStaffEntry } from "../../../../src/MusicalScore/Graphical/GraphicalStaffEntry";

/**
 * Two whole notes in unison in two voices don't share a head (EngravingRules.StaggerSameWholeNotes): they stand side by
 * side. The one with the articulations and ornaments stays left, its symbols over the left head (Tchaikovsky, Violin
 * Concerto Op.35 I m211, the cadenza, Eulenburg p.54 system 8: voice 2's E5 whole note beside voice 1's, which has the
 * sharp trill and the fermata, then voice 1's E5 with the natural trill). Without symbols on just one of them the upper
 * voice stays left, as before. And the next note doesn't run into the head moved right: in the overfull cadenza the E5
 * with the natural trill was drawn on it. Same as osmd-dart's test/voice_unison_whole_symbols_left_test.dart.
 *
 * test_unison_whole_notes_symbols_left_op35_i_m211.musicxml, 9/4: two E5 eighths in both voices, the whole notes at a
 * quarter, the next whole note of voice 1 at 5/4. m1: the symbols on voice 1 (as Op.35), m2: on voice 2, m3: on
 * neither, m4: a trill on both.
 */
describe("Unison whole notes: the one with the symbols on the left", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    async function render(fixedMeasureWidth?: number): Promise<void> {
        container = TestUtils.getDivElement(document);
        container.style.width = "1200px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        if (fixedMeasureWidth !== undefined) {
            osmd.EngravingRules.FixedMeasureWidth = true;
            osmd.EngravingRules.FixedMeasureWidthFixedValue = fixedMeasureWidth;
        }
        await osmd.load(TestUtils.getScore("test_unison_whole_notes_symbols_left_op35_i_m211.musicxml"));
        osmd.render();
    }
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    interface Drawn { head: [number, number], symbols: number[] }

    /** Where the note of the voice at the timestamp is drawn: its head (left, right) and the centres of its articulations
     *  and ornaments, from the SVG, in px. */
    function drawn(measureNumber: number, timestamp: number, voiceId: number): Drawn {
        const staffEntry: GraphicalStaffEntry = osmd.GraphicSheet.MeasureList[measureNumber - 1][0].staffEntries.find(
            (se) => Math.abs(se.sourceStaffEntry.Timestamp.RealValue - timestamp) < 1e-6);
        expect(staffEntry, `m${measureNumber}: a staff entry at ${timestamp}`).to.not.be.undefined;
        const gve: VexFlowVoiceEntry = (staffEntry.graphicalVoiceEntries as VexFlowVoiceEntry[]).find(
            (g) => g.parentVoiceEntry.ParentVoice.VoiceId === voiceId);
        expect(gve, `m${measureNumber}: voice ${voiceId} at ${timestamp}`).to.not.be.undefined;
        const el: SVGGElement = (gve.vfStaveNote as any).getAttribute("el");
        const heads: DOMRect[] = Array.from(el.querySelectorAll(".vf-notehead"))
            .map((h) => (h as SVGGraphicsElement).getBBox());
        expect(heads.length).to.equal(1);
        // the modifiers group: the ornament (with its accidental mark) and the fermata stacked over it, or an articulation
        const symbols: number[] = Array.from(el.querySelectorAll(".vf-modifiers"))
            .map((m) => (m as SVGGraphicsElement).getBBox())
            .filter((b) => b.width > 0)
            .map((b) => b.x + b.width / 2);
        return { head: [heads[0].x, heads[0].x + heads[0].width], symbols };
    }

    function expectLeft(measureNumber: number, leftVoice: number): void {
        const left: Drawn = drawn(measureNumber, 0.25, leftVoice);
        const right: Drawn = drawn(measureNumber, 0.25, 3 - leftVoice);
        const next: Drawn = drawn(measureNumber, 1.25, 1);
        expect(left.head[1], `m${measureNumber}: voice ${leftVoice}'s whole note left, ${left.head} / ${right.head}`)
            .to.be.at.most(right.head[0] + 0.01);
        for (const [note, name] of [[left, "left"], [right, "right"]] as [Drawn, string][]) {
            for (const centre of note.symbols) {
                expect(centre, `m${measureNumber}: a symbol of the ${name} whole note over its head ${note.head}`)
                    .to.be.within(note.head[0], note.head[1]);
            }
        }
        expect(next.head[0], `m${measureNumber}: the next note clear of the right whole note ${right.head}`)
            .to.be.at.least(right.head[1] - 0.01);
    }

    it("keeps the whole note with the trill and the fermata left (Op.35 I m211)", async () => {
        await render();
        expectLeft(1, 1);
        expect(drawn(1, 0.25, 1).symbols.length, "the trill and the fermata over the left head").to.equal(1);
        expect(drawn(1, 0.25, 2).symbols.length).to.equal(0);
        expectLeft(2, 2);
        expect(drawn(2, 0.25, 2).symbols.length).to.equal(1);
        // on neither or on both: the upper voice left
        expectLeft(3, 1);
        expectLeft(4, 1);
        // again on a second render
        osmd.render();
        expectLeft(1, 1);
        expectLeft(2, 2);
    });

    it("keeps the next note clear of the right whole note in an overfull measure", async () => {
        // measures narrower than their notes, like the cadenza on its system
        await render(6);
        for (const [measureNumber, leftVoice] of [[1, 1], [2, 2], [3, 1], [4, 1]]) {
            expectLeft(measureNumber, leftVoice);
        }
    });
});
