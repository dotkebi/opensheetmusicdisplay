import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { BoundingBox } from "../../../src/MusicalScore/Graphical/BoundingBox";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";

/**
 * A slur is clear of the fingerings of the notes between its ends also where its steepest tangents don't bring it out over them:
 * its end next to the fingering moves, or both ends for one in the middle (Saint-Saëns, Introduction et Rondo capriccioso, solo
 * violin m187-190; Sitt, Op. 39 No. 2 m57). Same as osmd-dart test/slur_off_middle_fingering_test.dart.
 */
describe("Slur off the fingerings between its ends", () => {
    for (const [score, count] of [["test_slur_end_off_middle_fingering.musicxml", 4],
                                  ["test_slur_arc_off_middle_fingering.musicxml", 1]] as [string, number][]) {
        for (const width of [500, 700, 900, 1100]) {
            it(`${score} at ${width}`, async () => {
                const div: HTMLElement = TestUtils.getDivElement(document);
                div.style.width = `${width}px`;
                const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
                await osmd.load(TestUtils.getScore(score));
                osmd.render();
                let fingerings: number = 0;
                for (const system of osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems)) {
                    for (const slur of system.StaffLines[0].GraphicalSlurs) {
                        for (const fingering of slur.staffEntries.slice(1, -1).flatMap(entry => entry.FingeringEntries ?? [])) {
                            fingerings++;
                            const box: BoundingBox = fingering.PositionAndShape;
                            const left: number = box.RelativePosition.x + box.BorderLeft;
                            const right: number = box.RelativePosition.x + box.BorderRight;
                            const top: number = box.RelativePosition.y + box.BorderTop;
                            for (let i: number = 1; i < 400; i++) {
                                const point: PointF2D = slur.calculateCurvePointAtIndex(i / 400);
                                if (point.x >= left && point.x <= right) {
                                    expect(point.y).to.be.lessThan(top - 0.15);
                                }
                            }
                        }
                    }
                }
                expect(fingerings).to.be.greaterThanOrEqual(count);
                osmd.clear();
                div.remove();
            });
        }
    }
});
