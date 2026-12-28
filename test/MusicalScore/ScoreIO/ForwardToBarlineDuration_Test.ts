import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { SourceMeasure } from "../../../src/MusicalScore/VoiceData/SourceMeasure";

/**
 * A <forward> after the last notes of a measure, to the barline, counts in the measure's duration, up to the time signature
 * (MusicSheetReader.setSourceMeasureDuration()): a measure of an eighth, an eighth rest and a forward of a quarter in 2/4 lasted
 * until its rest and was played a quarter short, and the next measure came a quarter early. Measures with only forwards (a
 * soloist's tutti) last a whole measure, so they are rest measures that go into a multiple rest measure. A forward past the
 * time signature (m6) doesn't make a measure longer than it. Same as the osmd-dart test/forward_to_barline_duration_test.dart.
 */
describe("Forward to the barline", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1024px";
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_forward_to_barline_duration.musicxml"));
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    it("keeps the entire written wait of an implicit cadenza", async () => {
        const score: Document = TestUtils.getScore("test_forward_to_barline_duration.musicxml").cloneNode(true) as Document;
        score.querySelector('measure[number="6"]').setAttribute("implicit", "yes");
        await osmd.load(score);
        expect(osmd.Sheet.SourceMeasures[5].Duration.RealValue).to.equal(0.75);
    });

    it("counts in the measure duration", () => {
        const measures: SourceMeasure[] = osmd.Sheet.SourceMeasures;
        expect(measures.map(m => m.Duration.RealValue)).to.deep.equal([0.5, 0.5, 0.5, 0.5, 0.5, 0.5]);
        expect(measures.map(m => m.AbsoluteTimestamp.RealValue)).to.deep.equal([0, 0.5, 1, 1.5, 2, 2.5]);
    });

    it("makes measures with only forwards a multiple rest measure", () => {
        osmd.render();
        const measures: SourceMeasure[] = osmd.Sheet.SourceMeasures;
        expect(measures[2].multipleRestMeasures).to.equal(3);
        expect(measures[3].isReducedToMultiRest).to.equal(true);
        expect(measures[4].isReducedToMultiRest).to.equal(true);
    });

    // Before the first <time> the time signature isn't known: a measure with only forwards there is still a whole rest
    //   measure (flute part, m1-20 before 3/4 from m21).
    it("makes measures with only forwards before the first time signature a multiple rest measure", async () => {
        osmd.clear();
        await osmd.load(TestUtils.getScore("test_forward_only_before_time.musicxml"));
        osmd.render();
        const measures: SourceMeasure[] = osmd.Sheet.SourceMeasures;
        expect(measures.map(m => m.Duration.RealValue)).to.deep.equal([0.75, 0.75, 0.75, 0.75]);
        expect(measures[0].multipleRestMeasures).to.equal(3);
        expect(measures[3].isReducedToMultiRest).to.equal(false);
    });
});
