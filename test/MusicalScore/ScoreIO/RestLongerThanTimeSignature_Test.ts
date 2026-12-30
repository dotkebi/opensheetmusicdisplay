import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { SourceMeasure } from "../../../src/MusicalScore/VoiceData/SourceMeasure";

/**
 * A rest whose <duration> is longer than the time signature and isn't the length of its <type> lasts what is written: an
 * accompaniment's half rest with a fermata for the 31 quarters of the soloist's cadenza (Arends, Viola Concertino m108). It was
 * cut to the time signature, and everything after the cadenza came too early in the piano part. A whole rest of 4 quarters in
 * 3/4 is an exporter's measure rest and is still cut. Same as the osmd-dart test/rest_longer_than_time_signature_test.dart.
 */
describe("Rest longer than the time signature", () => {
    it("keeps a length of its own", async () => {
        const container: HTMLElement = TestUtils.getDivElement(document);
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_rest_longer_than_time_signature.musicxml"));
        const measures: SourceMeasure[] = osmd.Sheet.SourceMeasures;
        expect(measures.map(m => m.Duration.RealValue)).to.deep.equal([7.75, 0.75, 0.75, 0.75]);
        expect(measures.map(m => m.AbsoluteTimestamp.RealValue)).to.deep.equal([0, 7.75, 8.5, 9.25]);
        osmd.clear();
        container.remove();
    });
});
