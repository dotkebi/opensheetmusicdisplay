import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/**
 * Notes of two voices at one time, rests and articulations (Rachmaninoff, Cello Sonata Op. 19; Popper, Hungarian Rhapsody;
 * Fauré, Élégie; Beethoven, Cello Sonata Op. 69; Bruch, Kol Nidrei): test_voices_and_rests_placement.musicxml.
 * Same as osmd-dart's test/voices_and_rests_placement_test.dart.
 */
describe("Voices and rests in one measure", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1600px";
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_voices_and_rests_placement.musicxml"));
        osmd.render();
    });
    afterAll(() => {
        osmd.clear();
        container.remove();
    });
    /** The VexFlow note of the voice at the time (in quarters) in the measure. */
    function note(measure: number, voice: number, time: number): any {
        for (const entry of osmd.GraphicSheet.MeasureList[measure - 1][0].staffEntries) {
            for (const gve of entry.graphicalVoiceEntries) {
                if (gve.parentVoiceEntry.ParentVoice.VoiceId === voice &&
                    Math.abs(gve.parentVoiceEntry.Timestamp.RealValue * 4 - time) < 1e-6) {
                    return (gve as VexFlowVoiceEntry).vfStaveNote;
                }
            }
        }
        throw new Error(`no note of voice ${voice} at ${time} in m${measure}`);
    }

    it("the lower of two stem-up voices stands a little right of the upper one", () => {
        expect(note(1, 1, 0).getXShift()).to.equal(0);
        expect(note(1, 2, 0).getXShift()).to.equal(4);
        expect(note(1, 3, 0).getXShift()).to.equal(0);
    });

    it("C natural and C sharp: the stem-up note right of the other with its natural between them", () => {
        const [natural, sharp] = [note(2, 1, 0), note(2, 2, 0)];
        expect(sharp.getXShift()).to.equal(0);
        const sign: any = natural.getModifiers().find((m: any) => m.getCategory() === "accidentals");
        // (a modifier's x shift goes to the left)
        expect(natural.getNoteHeadBeginX() - sharp.getNoteHeadEndX()).to.be.greaterThan(sign.getWidth());
    });

    it("the half rests of a measure longer than its 2/4 are half rests at their beats", () => {
        const [first, middle, last] = [note(3, 1, 0), note(3, 1, 2), note(3, 1, 3)];
        expect([first.duration, last.duration]).to.deep.equal(["h", "h"]);
        expect(first.getAbsoluteX()).to.be.lessThan(middle.getAbsoluteX());
        expect(last.getAbsoluteX()).to.be.greaterThan(middle.getAbsoluteX());
    });

    it("a rest before the notes of its tuplet stays in the middle of the staff", () => {
        expect(note(4, 1, 0).isRest()).to.equal(true);
        expect(note(4, 1, 0).getKeyLine(0)).to.equal(3);
    });

    it("a rest put over the head of another voice's note is moved off it", () => {
        const rest: any = note(5, 1, 0);
        const line: number = rest.getKeyLine(0);
        const [low, high]: number[] = [0, 1].map(i => note(5, 2, 0).getKeyLine(i));
        expect(line + rest.glyph.line_above <= high - 0.5 && line - rest.glyph.line_below >= low + 0.5 ||
            line - rest.glyph.line_below >= high + 0.5, `rest line ${line}`).to.equal(true);
    });

    it("one measure of rest with its number has a whole rest", () => {
        expect((osmd.GraphicSheet.MeasureList[5][0] as any).multiRestElement.render_options.use_symbols).to.equal(true);
    });

    it("an accent and a tenuto over a note are apart", () => {
        const [a, b] = note(7, 1, 2.25).getModifiers().filter((m: any) => m.getCategory() === "articulations")
            .map((m: any) => m.drawnInk).sort((p: any, q: any) => p.top - q.top);
        expect(b.top - a.bottom).to.be.greaterThan(1);
    });

    it("a quarter under a half, stems the same way, shares its stem", () => {
        expect(note(8, 1, 0).getXShift()).to.equal(0);
        expect(note(8, 2, 0).getXShift()).to.equal(0);
    });

    it("a whole rest in a measure longer than its 3/4 stays in its middle", () => {
        const rest: any = note(9, 1, 1);
        expect(rest.isCenterAligned()).to.equal(true);
        expect(rest.getKeyLine(0)).to.equal(4);
    });
});
