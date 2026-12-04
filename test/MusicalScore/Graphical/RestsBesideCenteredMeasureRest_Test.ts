import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { TestUtils } from "../../Util/TestUtils";

/**
 * A whole-measure rest of one voice is drawn in the middle of the measure, but a shorter rest of the other voice drawn
 * across it was left on the middle line, on it or touching it (Tchaikovsky, Violin Concerto Op.35 II m105 Bassoons:
 * voice 1's second quarter rest on voice 2's whole rest; I m113 Clarinets: a 16th rest of voice 1 on voice 2's whole
 * rest). It moves away from it, a quarter of a space apart; the rests beside it stay. Same as osmd-dart
 * test/rests_beside_centered_measure_rest_test.dart.
 */
describe("Rests beside another voice's whole-measure rest", () => {
    let osmd: OpenSheetMusicDisplay;
    beforeEach(async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "450px"; // narrow, as in a score: a 16th rest is drawn across each whole-measure rest
        osmd = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_rests_beside_centered_measure_rest.musicxml"));
        osmd.render();
    });

    /** how far a rest glyph reaches above and below its line, by VexFlow duration (VexFlowConverter.RestExtents) */
    const extents: { [duration: string]: { above: number, below: number } } = {
        "1": { above: 0, below: 0.5 }, "w": { above: 0, below: 0.5 }, "16": { above: 1, below: 2 },
    };
    const top: (rest: any) => number = (rest: any): number => rest.getKeyLine(0) + extents[rest.getDuration()].above;
    const bottom: (rest: any) => number = (rest: any): number => rest.getKeyLine(0) - extents[rest.getDuration()].below;
    /** whether two notes are drawn across each other's width (VexFlow's bounding boxes leave out the x shifts) */
    const across: (a: any, b: any) => boolean = (a: any, b: any): boolean => {
        const left: (note: any) => number = (note: any): number => note.getBoundingBox().getX() + note.getXShift();
        const right: (note: any) => number = (note: any): number => left(note) + note.getBoundingBox().getW();
        return left(a) < right(b) && left(b) < right(a);
    };

    function vfNotes(measure: number, voice: number): any[] {
        return osmd.GraphicSheet.MeasureList[measure][0].staffEntries
            .flatMap(entry => entry.graphicalVoiceEntries as VexFlowVoiceEntry[])
            .filter(gve => gve.parentVoiceEntry.ParentVoice.VoiceId === voice)
            .map(gve => gve.vfStaveNote);
    }

    /** the 16th rests of restVoice in a measure: the one drawn across measureRestVoice's whole-measure rest is clear of it
     *  on its side, the others stay on the middle line */
    function expectClear(measure: number, measureRestVoice: number, restVoice: number, above: boolean): void {
        const measureRest: any = vfNotes(measure, measureRestVoice).find(note => note.isRest() && note.isCenterAligned());
        expect(measureRest, "the centered whole-measure rest").to.not.equal(undefined);
        const rests: any[] = vfNotes(measure, restVoice).filter(note => note.isRest());
        expect(rests.length).to.equal(4);
        const acrossRests: any[] = rests.filter(rest => across(rest, measureRest));
        expect(acrossRests.length, "16th rests drawn across the whole rest").to.equal(1);
        for (const rest of rests) {
            if (!acrossRests.includes(rest)) {
                expect(rest.getKeyLine(0), "a 16th rest beside the whole rest stays on the middle line").to.equal(3);
            } else if (above) {
                expect(bottom(rest), `16th rest bottom ${bottom(rest)}, whole rest top ${top(measureRest)}`)
                    .to.be.at.least(top(measureRest) + 0.25);
            } else {
                expect(top(rest), `16th rest top ${top(rest)}, whole rest bottom ${bottom(measureRest)}`)
                    .to.be.at.most(bottom(measureRest) - 0.25);
            }
        }
    }

    it("puts the upper voice's rest across the lower voice's whole-measure rest above it", () => {
        expectClear(0, 2, 1, true);
    });

    it("puts the lower voice's rest across the upper voice's whole-measure rest below it", () => {
        expectClear(1, 1, 2, false);
    });
});
