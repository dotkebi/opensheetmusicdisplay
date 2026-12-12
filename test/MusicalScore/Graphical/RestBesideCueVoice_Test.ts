import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/**
 * The rest of a full-size voice beside the cue notes of another voice keeps its line in the staff: cue notes are a guide
 * written small over (or under) the part, not a voice the rest has to be on the upper or lower side of. The rest of
 * voice 1 was put over the cue notes' up stems and their beam, far above the staff.
 * It still moves out of the way of a cue note it would touch (VexFlowPatch stavenote.js osmdPlaceRests()).
 * m1: voice 1 C4 eighth and two eighth rests, voice 2 the cue notes C5 F5 G5 (beamed, stems up).
 * m2: the same with full-size notes in voice 2: the rests go above them, as before.
 * Same fixture and checks as osmd-dart test/rest_beside_cue_voice_test.dart.
 */
describe("Rest beside the cue notes of another voice", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_rest_beside_cue_voice.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd?.clear();
        container?.remove();
    });

    function restLines(measureIndex: number): number[] {
        const measure: GraphicalMeasure = osmd.GraphicSheet.MeasureList[measureIndex][0];
        const lines: number[] = [];
        for (const entry of measure.staffEntries) {
            for (const gve of entry.graphicalVoiceEntries as VexFlowVoiceEntry[]) {
                if (gve.notes[0].sourceNote.isRest()) {
                    lines.push((gve.vfStaveNote as any).getKeyProps()[0].line);
                }
            }
        }
        return lines;
    }

    it("stays on its line in the staff", () => {
        // an eighth rest's line in the middle of the staff
        expect(restLines(0)).to.deep.equal([3, 3]);
    });

    it("still goes above the full-size notes of another voice", () => {
        const lines: number[] = restLines(1);
        expect(lines.length).to.equal(2);
        for (const line of lines) {
            expect(line).to.be.greaterThan(5);
        }
    });
});
