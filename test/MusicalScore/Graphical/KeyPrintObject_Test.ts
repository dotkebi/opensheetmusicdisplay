import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { KeyInstruction } from "../../../src/MusicalScore/VoiceData/Instructions/KeyInstruction";

/**
 * `<key print-object="no">`: the key is in force for the notes (a B flat needs no flat sign), but its signature is drawn
 * nowhere, e.g. for a short example printed without a key signature. It was drawn at the start of every system.
 * m1 hidden F major, m3 starts a system, m4 a visible D major (no naturals for the hidden flat), m5 starts a system,
 * m6 starts a system with a hidden C major (no courtesy key at the end of m5).
 * Same fixture and checks as osmd-dart test/key_print_object_test.dart.
 */
describe("Hidden key signature (print-object=\"no\")", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
        await osmd.load(TestUtils.getScore("test_key_print_object_hidden.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    /** The key signatures of the measure's stave, each as the numbers of its accidental glyphs: [of the key, cancelling naturals]. */
    function keySignatures(measureIndex: number): number[][] {
        const gMeasure: VexFlowMeasure = osmd.GraphicSheet.MeasureList[measureIndex][0] as VexFlowMeasure;
        return gMeasure.getVFStave().getModifiers()
            .filter((modifier: any) => modifier.getCategory() === "keysignatures")
            .map((modifier: any) => {
                modifier.format?.();
                const naturals: number = modifier.accList.filter((acc: any) => acc.type === "n").length;
                return [modifier.accList.length - naturals, naturals];
            })
            .filter(counts => counts[0] + counts[1] > 0);
    }

    it("reads the key as hidden, and in force", () => {
        const key: KeyInstruction = osmd.Sheet.SourceMeasures[0].FirstInstructionsStaffEntries[0].Instructions
            .find((instruction) => instruction instanceof KeyInstruction) as KeyInstruction;
        expect(key.PrintObject).to.equal(false);
        expect(key.Key).to.equal(-1);
        // m1: the B flat has no sign, the B natural has one
        const m1: VexFlowMeasure = osmd.GraphicSheet.MeasureList[0][0] as VexFlowMeasure;
        const accidentals: number[] = m1.staffEntries.map(entry =>
            ((entry.graphicalVoiceEntries[0] as VexFlowVoiceEntry).vfStaveNote as any).getModifiers()
                .filter((modifier: any) => modifier.getCategory() === "accidentals").length);
        expect(accidentals).to.deep.equal([0, 1]);
    });

    it("draws a hidden key nowhere, and the next key without naturals for it", () => {
        expect(keySignatures(0), "m1, the hidden key").to.deep.equal([]);
        expect(keySignatures(1), "m2").to.deep.equal([]);
        expect(keySignatures(2), "m3 at the start of a system").to.deep.equal([]);
        expect(keySignatures(3), "m4: two sharps, no natural").to.deep.equal([[2, 0]]);
        expect(keySignatures(4), "m5 at the start of a system").to.deep.equal([[2, 0]]);
        expect(keySignatures(5), "m6, a hidden key at the start of a system").to.deep.equal([]);
    });

    it("has no courtesy key at the end of a system before a hidden key", () => {
        for (const page of osmd.GraphicSheet.MusicPages) {
            for (const system of page.MusicSystems) {
                for (const measure of system.StaffLines[0].Measures) {
                    expect(measure.IsExtraGraphicalMeasure, "no extra measure").to.not.equal(true);
                }
            }
        }
    });
});
