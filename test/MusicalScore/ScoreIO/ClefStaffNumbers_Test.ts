import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { ClefEnum, ClefInstruction } from "../../../src/MusicalScore/VoiceData/Instructions/ClefInstruction";

/**
 * A <clef number="n"> is staff n's, whichever staff's clef came before (it was at most one more than that one's).
 * The cello's second staff begins at the end of m2 with its own clef (Saint-Saëns, Cello Concerto No. 1 m522): it went to the
 * first staff of the piano, which then began with the cello's old clef. The piano's first staff is hidden and has no clef
 * (Chopin, Polonaise brillante Op. 3): the G and F clefs of its staves 2 and 3 went to staves 1 and 2. The clef of staff 4,
 * which begins in m2, is that staff's (Wieniawski, Violin Concerto No. 2 m242).
 * Same as osmd-dart test/clef_staff_numbers_test.dart.
 */
describe("The staff of a clef", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_clef_staff_numbers.musicxml"));
        osmd.render();
    });
    afterAll(() => {
        osmd.clear();
        container.remove();
    });

    const clefsOf: (staff: number) => ClefEnum[] = (staff: number): ClefEnum[] =>
        osmd.Sheet.SourceMeasures.flatMap(measure => [measure.FirstInstructionsStaffEntries[staff], measure.LastInstructionsStaffEntries[staff]])
            .flatMap(entry => entry?.Instructions ?? []).filter(i => i instanceof ClefInstruction).map(i => (i as ClefInstruction).ClefType);

    it("a part's clefs stay on its staves", () => {
        expect(clefsOf(0)).to.deep.equal([ClefEnum.G, ClefEnum.F]);
        expect(clefsOf(1)).to.contain(ClefEnum.G).and.not.to.contain(ClefEnum.F);
    });

    it("a hidden first staff without a clef doesn't shift the clefs of the others", () => {
        expect(clefsOf(3)).to.deep.equal([ClefEnum.G]);
        expect(clefsOf(4), "without that of staff 4").to.deep.equal([ClefEnum.F]);
        expect(clefsOf(5)).to.contain(ClefEnum.C);
    });
});
