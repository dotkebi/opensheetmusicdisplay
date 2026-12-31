import { beforeAll, expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";
import { TestUtils } from "../../Util/TestUtils";

/** A voice entry: its box relative to the staff line, and the key line. */
type Entry = { voice: number, rest: boolean, time: number, left: number, right: number, top: number, line: number };
type Ink = { left: number, right: number, top: number, bottom: number };

/**
 * Beethoven, Romance Op.50, solo violin part with the cue notes of the orchestra as a second voice: m13, m20, m26, m27,
 * m44, m82, m89 and m102 as m1-8. Slurs and rests of the two voices ran into each other, and into the trill, dot and slur
 * next to them. Same as osmd-dart test/cue_voice_slurs_and_rests_test.dart.
 */
describe("Slurs and rests of a voice of cue notes", () => {
    const slurs: Map<number, GraphicalSlur[]> = new Map();
    const entries: Map<number, Entry[]> = new Map();
    const trills: Map<number, Ink[]> = new Map();

    function add<T>(map: Map<number, T[]>, key: number, value: T): void {
        map.set(key, [...(map.get(key) ?? []), value]);
    }

    beforeAll(async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1024px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_cue_voice_slurs_and_rests.musicxml"));
        osmd.render();
        for (const system of osmd.GraphicSheet.MusicPages[0].MusicSystems) {
            for (const line of system.StaffLines) {
                for (const slur of line.GraphicalSlurs) {
                    add(slurs, slur.slur.StartNote.SourceMeasure.MeasureNumber, slur);
                }
                for (const measure of line.Measures as any[]) {
                    for (const ink of measure.OrnamentInk) {
                        const shift: number = (ink.ornament.slurClearanceYShift ?? 0) / 10;
                        add(trills, measure.MeasureNumber, { left: ink.left, right: ink.right, top: ink.top + shift, bottom: ink.bottom + shift });
                    }
                    for (const entry of measure.staffEntries) {
                        for (const voice of entry.graphicalVoiceEntries) {
                            if (voice.parentVoiceEntry.IsGrace) {
                                continue;
                            }
                            const box: any = voice.PositionAndShape;
                            const x: number = measure.PositionAndShape.RelativePosition.x + entry.PositionAndShape.RelativePosition.x +
                                box.RelativePosition.x;
                            add(entries, measure.MeasureNumber, {
                                voice: voice.parentVoiceEntry.ParentVoice.VoiceId, rest: voice.notes[0].sourceNote.isRest(),
                                time: voice.parentVoiceEntry.Timestamp.RealValue, left: x + box.BorderLeft, right: x + box.BorderRight,
                                top: box.RelativePosition.y + box.BorderTop, line: voice.vfStaveNote.getKeyLine(0),
                            });
                        }
                    }
                }
            }
        }
    });

    /** The curve's highest and lowest y (staff line units, up is negative) from left to right. */
    function yOver(slur: GraphicalSlur, left: number = -Infinity, right: number = Infinity): { top: number, bottom: number } {
        let [top, bottom] = [Infinity, -Infinity];
        for (let i: number = 0; i <= 400; i++) {
            const point: PointF2D = i < 400 ? slur.calculateCurvePointAtIndex(i / 400) : slur.bezierEndPt;
            if (point.x >= left && point.x <= right) {
                [top, bottom] = [Math.min(top, point.y), Math.max(bottom, point.y)];
            }
        }
        return { top, bottom };
    }

    it("m13: the cue notes' slur stays under the upper voice's rests", () => {
        const y: { top: number, bottom: number } = yOver(slurs.get(1).slice(-1)[0]); // F4-E4-F4
        // the quarter rest at D5 reaches down to 2.4, the F4s up to 3
        expect(y.top).to.be.greaterThan(2.15);
        expect(y.bottom).to.be.lessThan(2.85);
    });

    it("m102: the slur starts under the half rest and still arches", () => {
        const slur: GraphicalSlur = slurs.get(8)[0]; // C5-A4
        const rest: Entry = entries.get(8).find(e => e.voice === 1 && e.rest && e.time === 0.5);
        expect(rest.line).to.equal(5); // F5: its bottom at 0
        expect(yOver(slur, rest.left, rest.right).top).to.be.greaterThan(0.1);
        // how high it arches over the line from its start to its end
        const [start, end] = [slur.bezierStartPt, slur.bezierEndPt];
        let depth: number = 0;
        for (let i: number = 1; i < 100; i++) {
            const point: PointF2D = slur.calculateCurvePointAtIndex(i / 100);
            depth = Math.max(depth, start.y + (point.x - start.x) / (end.x - start.x) * (end.y - start.y) - point.y);
        }
        expect(depth).to.be.greaterThan(0.1);
    });

    it("m27: the cue rest is on its line, the slur ends over it", () => {
        expect(entries.get(4).find(e => e.voice === 2 && e.rest).line).to.equal(5.5); // display-step G5: from -1.2 to 0.2
        const slur: GraphicalSlur = slurs.get(3).slice(-1)[0]; // D5 to the D5 of m27
        expect(slur.bezierEndPt.y).to.be.lessThan(-1.2);
    });

    it("m27 at the start of a system: the slur ends over the cue rest there, too", async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "860px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_cue_voice_slurs_and_rests.musicxml"));
        osmd.Sheet.SourceMeasures[3].printNewSystemXml = true;
        osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
        osmd.render();
        const line: any = osmd.GraphicSheet.MeasureList[3][0].ParentStaffLine;
        expect(line.Measures[0].MeasureNumber).to.equal(4);
        const slur: GraphicalSlur = line.GraphicalSlurs.find((s: GraphicalSlur) => s.slur.StartNote.SourceMeasure.MeasureNumber === 3);
        expect(slur.bezierEndPt.y).to.be.lessThan(-1.2);
    });

    it("m44: the outer slur goes over the trill of the inner one", () => {
        const trill: Ink = trills.get(5)[0];
        let over: number = 0;
        for (const slur of slurs.get(5)) {
            const y: { top: number, bottom: number } = yOver(slur, trill.left, trill.right);
            if (y.top === Infinity) {
                continue;
            }
            expect(y.bottom < trill.top - 0.1 || y.top > trill.bottom, `${JSON.stringify(y)} through ${JSON.stringify(trill)}`).to.equal(true);
            if (y.bottom < trill.top) {
                over++;
            }
        }
        expect(over).to.equal(1);
    });

    it("m20: the slur from the dotted C6 clears the note's dot", () => {
        const slur: GraphicalSlur = slurs.get(2).reduce((a, b) => a.bezierStartPt.x > b.bezierStartPt.x ? a : b);
        // the dot in the space over the C6's ledger line, at -2.5, right of it (and up to 0.5 short of the note's box)
        const note: Entry = entries.get(2).find(e => e.line === 7);
        expect(yOver(slur, slur.bezierStartPt.x, note.right - 0.5).bottom).to.be.lessThan(-2.85);
    });

    it("m20: a slur going on into the next one at the C6 with hardly a bend ends short of it", () => {
        const pair: GraphicalSlur[] = [...slurs.get(2)].sort((a, b) => a.bezierStartPt.x - b.bezierStartPt.x);
        const [first, second] = pair;
        const x: number = first.bezierEndPt.x;
        expect(second.bezierStartPt.x, "steep ends: they meet").to.be.closeTo(x, 0.01);
        const control: PointF2D = first.bezierEndControlPt;
        try {
            first.bezierEndControlPt = new PointF2D(x - 1, first.bezierEndPt.y - 0.1); // nearly level, as under the turn in the app
            GraphicalSlur.partAtSharedNotes(pair);
            expect(second.bezierStartPt.x - first.bezierEndPt.x).to.be.greaterThan(0.4);
        } finally {
            first.bezierEndControlPt = control;
            first.bezierEndPt = new PointF2D(x, first.bezierEndPt.y);
            second.bezierStartPt = new PointF2D(x, second.bezierStartPt.y);
        }
    });

    it("m82: the inner slur ends apart from the outer one", () => {
        const [inner, outer] = [...slurs.get(6)].sort((a, b) => a.bezierEndPt.x - b.bezierEndPt.x);
        const end: PointF2D = inner.bezierEndPt;
        expect(end.y - yOver(outer, end.x - 0.2, end.x + 0.2).bottom).to.be.greaterThan(0.6);
    });

    it("m89: the stem of the cue note stops short of the rest", () => {
        const first: Entry[] = entries.get(7).filter(e => e.time === 0);
        expect(first.find(e => e.rest).line).to.equal(5.5);
        // the 16th rest at G5 reaches down to 1.5
        expect(first.find(e => !e.rest).top).to.be.greaterThan(1.5);
    });

    /** The slurs of a fixture rendered on its own. */
    async function slursOf(fixture: string, width: number): Promise<GraphicalSlur[]> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = `${width}px`;
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore(fixture));
        osmd.render();
        return osmd.GraphicSheet.MusicPages[0].MusicSystems.flatMap(system => system.StaffLines.flatMap(line => line.GraphicalSlurs));
    }

    it("a slur stays between its notes and a quarter rest", async () => {
        // Couperin, Concerts Royaux II, Echos m17 and m40, left hand: an 8th rest is gone past, but the far end of a quarter rest
        // is 4 from the note
        for (const width of [500, 1024]) {
            const found: GraphicalSlur[] = await slursOf("test_slur_ends_beside_quarter_rest.musicxml", width);
            const maxY: (measure: number) => number = measure => Math.max(...found
                .filter(slur => slur.slur.StartNote.SourceMeasure.MeasureNumber === measure)
                .flatMap(slur => [slur.bezierStartPt.y, slur.bezierEndPt.y]));
            // m17: right hand 4, left hand 2.5 (was 5.7); m40: above the staff (was 2.7)
            expect(maxY(1), `${width}`).to.be.closeTo(4, 0.2);
            expect(maxY(2), `${width}`).to.be.lessThan(0);
        }
    });
});
