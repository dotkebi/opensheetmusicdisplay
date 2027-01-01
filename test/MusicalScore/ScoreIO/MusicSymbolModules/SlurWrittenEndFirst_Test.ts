import { expect } from "vitest";
import { TestUtils } from "../../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { Slur } from "../../../../src/MusicalScore/VoiceData/Expressions/ContinuousExpressions/Slur";
import { Note } from "../../../../src/MusicalScore/VoiceData/Note";

/**
 * Slurs whose stop is read before their start:
 *  - m1, m2: from a staff's second voice to its first (Rubinstein, Viola Sonata Op. 49 II, piano m73-80; Paganini, Caprice No. 4
 *    m55-56). The first was left open, and the next one's stop ended it, over the barline.
 *  - m3: a stop without start, at the time of the other voice's slur start: that slur has its own stop.
 *  - m4-6: from the last note before a repeat sign to the repeat's first note (Tchaikovsky, Rococo Variations, cello m39): it is
 *    drawn to the barline. The slur of m7's last note, without a stop anywhere, isn't drawn.
 * Same as osmd-dart test/slur_written_end_first_test.dart.
 */
describe("Slurs written end first", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1600px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_slur_written_end_first.musicxml"));
        osmd.render();
    });
    afterAll(() => {
        osmd.clear();
        container.remove();
    });

    const describeNote: (note: Note) => string = (note: Note): string =>
        note ? `m${note.SourceMeasure.MeasureNumberXML} ${note.Pitch.ToStringShort(3)}` : "barline";

    it("end at the stop of their measure, or at the repeat's barline", () => {
        const slurs: Slur[] = osmd.GraphicSheet.MusicPages[0].MusicSystems.flatMap(system => system.StaffLines)
            .flatMap(line => line.GraphicalSlurs).map(graphicalSlur => graphicalSlur.slur);
        expect([...new Set(slurs)].map(slur => `${describeNote(slur.StartNote)} - ${describeNote(slur.EndNote)}`).sort()).to.deep.equal([
            "m1 C4 - m1 F5", "m2 C4 - m2 F5", "m3 C4 - m3 D4", "m6 A5 - barline"
        ]);
    });
});
