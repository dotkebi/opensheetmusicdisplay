import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { SourceMeasure } from "../../../src/MusicalScore/VoiceData/SourceMeasure";

/**
 * A <forward> after the last notes of a measure, to the barline, counts in the measure's duration, up to the time signature
 * (MusicSheetReader.setSourceMeasureDuration()): a measure of an eighth, an eighth rest and a forward of a quarter in 2/4 lasted
 * until its rest and was played a quarter short, and the next measure came a quarter early. Measures with only forwards last a
 * whole measure and stay empty measures, which don't go into a multiple rest measure: no rest is written (Telemann, Viola
 * Concerto TWV 51:G9 III, second violin m5-10, viola m6-10: staves left blank). A forward past the time signature (m6) doesn't
 * make a measure longer than it. Same as the osmd-dart test/forward_to_barline_duration_test.dart.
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

    // Herbert, I Want What I Want When I Want It, piano m11-12: a small B-flat 1 after everything else in the measure, slurred over
    //   the barline.
    it("adds no time for a grace note after a forward to the barline", async () => {
        osmd.clear();
        await osmd.load(TestUtils.getScore("test_grace_alone_before_barline.musicxml"));
        const measures: SourceMeasure[] = osmd.Sheet.SourceMeasures;
        expect(measures.map(m => m.Duration.RealValue)).to.deep.equal([0.75, 0.75, 0.75]);
        expect(measures.map(m => m.AbsoluteTimestamp.RealValue)).to.deep.equal([0, 0.75, 1.5]);
    });

    /** Whether each measure is drawn as one of its own, with a width. */
    function drawnAlone(): boolean[] {
        return osmd.Sheet.SourceMeasures.map((measure, index) => !measure.isReducedToMultiRest && !measure.multipleRestMeasures &&
            osmd.GraphicSheet.MeasureList[index][0]?.PositionAndShape.Size.width > 2);
    }

    it("keeps measures with only forwards as empty measures", () => {
        osmd.render();
        expect(drawnAlone()).to.deep.equal(Array(6).fill(true));
    });

    // Before the first <time> the time signature isn't known (flute part, m1-20 before 3/4 from m21): as above.
    it("keeps measures with only forwards before the first time signature as empty measures", async () => {
        osmd.clear();
        await osmd.load(TestUtils.getScore("test_forward_only_before_time.musicxml"));
        osmd.render();
        const measures: SourceMeasure[] = osmd.Sheet.SourceMeasures;
        expect(measures.map(m => m.Duration.RealValue)).to.deep.equal([0.75, 0.75, 0.75, 0.75]);
        expect(drawnAlone()).to.deep.equal(Array(4).fill(true));
    });
});
