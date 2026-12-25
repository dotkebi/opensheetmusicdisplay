import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Franck, Violin Sonata IV, piano m179-181 (measures 1-3): a slur above half note chords whose last two go on in the lower
 * voice, under a new upper voice (F5 E5 | E5). The print draws it under the upper voice's noteheads to the last chord; it
 * went over all of them and came down through the E5. A slur whose voices only meet at its end note, one without room
 * between the noteheads, one with both voices under its first note and one to a chord with an accidental go over the upper
 * voice as before.
 * Same as osmd-dart test/slur_under_other_voice_test.dart.
 */
describe("Slur above that goes on in a lower voice", () => {
    async function slurs(width: string, newSystemAt: number = 0,
                         score: string = "test_slur_under_other_voice.musicxml"): Promise<Map<number, GraphicalSlur[]>> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = width;
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore(score));
        if (newSystemAt) {
            osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
            osmd.Sheet.SourceMeasures[newSystemAt - 1].printNewSystemXml = true;
        }
        osmd.render();
        const byMeasure: Map<number, GraphicalSlur[]> = new Map();
        for (const system of osmd.GraphicSheet.MusicPages[0].MusicSystems) {
            for (const line of system.StaffLines) {
                for (const slur of line.GraphicalSlurs) {
                    const measure: number = slur.slur.StartNote.SourceMeasure.MeasureNumber;
                    byMeasure.set(measure, [...(byMeasure.get(measure) ?? []), slur]);
                }
            }
        }
        return byMeasure;
    }

    /** The highest point of the curve (its least y, staff line units). */
    function highest(slur: GraphicalSlur): number {
        let y: number = Infinity;
        for (let i: number = 0; i < 64; i++) {
            y = Math.min(y, slur.calculateCurvePointAtIndex(i / 64).y);
        }
        return y;
    }

    it("goes under the upper voice's noteheads to its last chord", async () => {
        const [slur] = (await slurs("2400px")).get(1);
        expect(slur.IsUnderOtherVoice).to.equal(true);
        // over the C5 of measure 2 (its notehead's top at 1), inside the staff; the A4 of the last chord is at 2.5
        expect(highest(slur)).to.be.greaterThan(0);
        expect(highest(slur)).to.be.lessThan(1);
        expect(slur.bezierEndPt.y).to.be.closeTo(2, 0.01);
        // the upper voice's own slur stays over its stems
        expect((await slurs("2400px")).get(2)[0].IsUnderOtherVoice).to.equal(false);
    });

    it("goes under them also in the piece after a system break", async () => {
        const pieces: GraphicalSlur[] = (await slurs("1000px", 2)).get(1);
        expect(pieces.length).to.equal(2);
        expect(pieces.map(piece => piece.IsUnderOtherVoice)).to.deep.equal([false, true]);
        expect(pieces[1].bezierEndPt.y).to.be.closeTo(2, 0.01);
        expect(highest(pieces[1])).to.be.greaterThan(-1);
    });

    it("goes over the upper voice where they only meet at the end, without room, with two voices from the start and to an accidental", async () => {
        const all: Map<number, GraphicalSlur[]> = await slurs("2400px");
        for (const measure of [4, 6, 8, 10]) {
            expect(all.get(measure)[0].IsUnderOtherVoice, `measure ${measure}`).to.equal(false);
            expect(highest(all.get(measure)[0]), `measure ${measure}`).to.be.lessThan(-0.5);
        }
    });

    // Joachim, Hebräische Melodien Op.9 III, piano m163-164: the bass octaves' slur under an upper voice that goes on in the right
    //   hand's staff rose through the upper voice's stem, over the staff
    it("goes under a voice that leaves the staff, where there is space", async () => {
        const all: Map<number, GraphicalSlur[]> = await slurs("2400px", 0, "test_slur_under_leaving_voice.musicxml");
        const [slur] = all.get(1);
        expect(slur.IsUnderOtherVoice).to.equal(true);
        // under the E3 (its notehead's bottom at 2), highest to the right of it, and over the G2 (its top at 3.5)
        expect(highest(slur)).to.be.greaterThan(1.8);
        expect(Math.max(slur.bezierStartPt.y, slur.bezierEndPt.y)).to.be.lessThan(3.5);
        // with less space, or an upper voice that stays, as before
        for (const measure of [3, 5]) {
            expect(all.get(measure)[0].IsUnderOtherVoice, `measure ${measure}`).to.equal(false);
        }
    });

    it("goes under a voice that leaves the staff also in the piece before a system break", async () => {
        const pieces: GraphicalSlur[] = (await slurs("1000px", 2, "test_slur_under_leaving_voice.musicxml")).get(1);
        expect(pieces.map(piece => piece.IsUnderOtherVoice)).to.deep.equal([true, false]);
        expect(highest(pieces[0])).to.be.greaterThan(1.8);
    });
});
