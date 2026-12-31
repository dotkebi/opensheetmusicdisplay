import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { PlacementEnum } from "../../../src/MusicalScore/VoiceData/Expressions/AbstractExpression";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Long slurs, slurs across the staves and their pieces at a system break: off the stems, beams, wedges, dotted notes and measure
 * numbers they pass. The fixtures are the measures named in each test. Same as osmd-dart's test/long_slur_places_test.dart.
 */
describe("Places of long slurs", () => {
    async function systemsOf(name: string, width: number): Promise<MusicSystem[]> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = `${width}px`;
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg", newSystemFromXML: true });
        osmd.EngravingRules.RenderMeasureNumbersOnlyAtSystemStart = false;
        await osmd.load(TestUtils.getScore(`test_${name}.musicxml`));
        osmd.render();
        return osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems);
    }

    /** The slur's curve in the page's units. */
    function curveOf(line: StaffLine, slur: GraphicalSlur): PointF2D[] {
        if (slur.crossStaffCurve) {
            return slur.crossStaffCurve.sample(400);
        }
        const origin: PointF2D = line.PositionAndShape.AbsolutePosition;
        const p: PointF2D[] = [slur.bezierStartPt, slur.bezierStartControlPt, slur.bezierEndControlPt, slur.bezierEndPt];
        const at: (t: number, v: number[]) => number = (t, v) => (1 - t) ** 3 * v[0] + 3 * (1 - t) ** 2 * t * v[1] +
            3 * (1 - t) * t * t * v[2] + t ** 3 * v[3];
        return Array.from({ length: 401 }, (_, i) =>
            new PointF2D(origin.x + at(i / 400, p.map(q => q.x)), origin.y + at(i / 400, p.map(q => q.y))));
    }

    /** How far the curve of a slur above (below) is at least over (under) the ends of the drawn stems of the notes on the lines it
     *  passes, where the beams are. */
    function offStems(slur: GraphicalSlur, curve: PointF2D[], lines: StaffLine[]): number {
        const outward: number = slur.placement === PlacementEnum.Above ? -1 : 1;
        let least: number = Number.POSITIVE_INFINITY;
        for (const line of lines) {
            for (const measure of line.Measures) {
                for (const note of measure.staffEntries.flatMap(entry => entry.graphicalVoiceEntries).flatMap(entry => entry.notes)) {
                    const vfNote: any = (note as any).vfnote?.[0];
                    if (!vfNote || vfNote.isRest() || !vfNote.hasStem()) {
                        continue;
                    }
                    const stave: any = vfNote.getStave();
                    const x: number = measure.PositionAndShape.AbsolutePosition.x + (vfNote.getStemX() - stave.getX()) / 10;
                    if (x < curve[0].x - 0.1 || x > curve[curve.length - 1].x + 0.1) {
                        continue;
                    }
                    const top: number = line.PositionAndShape.AbsolutePosition.y - stave.getYForLine(0) / 10;
                    const extents: any = vfNote.getStemExtents();
                    const end: number = Math.max((top + extents.topY / 10) * outward, (top + extents.baseY / 10) * outward);
                    const y: number = curve.reduce((a, b) => Math.abs(a.x - x) < Math.abs(b.x - x) ? a : b).y;
                    least = Math.min(least, y * outward - end);
                }
            }
        }
        return least;
    }

    /** How far each slur of one system is off the stems it passes. */
    async function allOffStems(name: string, width: number, system: number): Promise<number[]> {
        const at: MusicSystem = (await systemsOf(name, width))[system];
        return at.StaffLines.flatMap(line => line.GraphicalSlurs.map(slur => offStems(slur, curveOf(line, slur), at.StaffLines)));
    }

    // Dvořák, Romantic Pieces Op.75 IV, piano m7: the beam to a note of the lower staff is drawn elsewhere than the layout had its
    //   stems.
    it("a slur ends off the beam across the staves it ends on", async () => {
        for (const width of [600, 760]) {
            const off: number[] = await allOffStems("slur_end_on_cross_staff_beam", width, 0);
            expect(off.length).to.equal(1);
            expect(off[0], `${width}`).to.be.greaterThan(0.3);
        }
    });

    // Brahms, Cello Sonata No. 1 I, cello m126.
    it("a slur continued from the system before is over the grace notes' beam", async () => {
        expect((await allOffStems("slur_continued_over_grace_beam", 820, 1))[0]).to.be.greaterThan(0.3);
    });

    // Sitt, Op. 39 No. 4, piano m35-36.
    it("a slur from a hidden notehead starts at the end of the stem of the note it shares its place with", async () => {
        const off: number[] = await allOffStems("slur_from_hidden_notehead", 820, 0);
        expect(off.length).to.equal(2);
        expect(Math.min(...off)).to.be.greaterThan(0.3);
    });

    // Sitt, Op. 39 No. 2, piano m32-34: the stem of the last note of a group stood between two of the places where the curve was
    //   looked at (in osmd-dart; clearObstacles() had it here).
    it("a slur goes over the stem between two of its samples", async () => {
        for (const width of [1040, 1200]) {
            const line: StaffLine = (await systemsOf("slur_over_stem_between_samples", width))[0].StaffLines[1];
            const slur: GraphicalSlur = line.GraphicalSlurs[0];
            expect(offStems(slur, curveOf(line, slur), [line]), `${width}`).to.be.greaterThan(0);
        }
    });

    // Brahms, Cello Sonata No. 1 I, piano m180-181.
    it("a slur across the staves goes over the beam across them on the next system", async () => {
        const off: number[] = await allOffStems("cross_staff_slur_continued_over_beam", 820, 1);
        expect(off.length).to.equal(1);
        expect(off[0]).to.be.greaterThan(0.2);
    });

    // Sitt, Op. 39 No. 6, piano m29-32.
    it("a slur across the staves to the end of its system is over the notes before it", async () => {
        for (const width of [600, 640, 680, 720, 760]) {
            const system: MusicSystem = (await systemsOf("cross_staff_slur_to_system_end", width))[0];
            const line: StaffLine = system.StaffLines[1];
            const slur: GraphicalSlur = line.GraphicalSlurs[0];
            expect(offStems(slur, curveOf(line, slur), system.StaffLines), `${width}`).to.be.greaterThan(0.2);
        }
    });

    // Brahms, Cello Sonata No. 1 I, cello m69-70: F#2 is the end of one slur and the start of the next, over its stem.
    it("two slurs that meet over a stem are parted", async () => {
        const slurs: GraphicalSlur[] = [...(await systemsOf("slurs_meeting_over_stem", 640))[1].StaffLines[0].GraphicalSlurs]
            .sort((a, b) => a.bezierStartPt.x - b.bezierStartPt.x);
        expect(slurs.length).to.equal(2);
        expect(slurs[1].bezierStartPt.x - slurs[0].bezierEndPt.x).to.be.greaterThan(0.3);
    });

    // Brahms, Cello Sonata No. 1 I, piano m162-163.
    it("a slur across the staves is off the corner of the wedge it passes over", async () => {
        for (const width of [560, 620]) {
            const system: MusicSystem = (await systemsOf("cross_staff_slur_touching_wedge", width))[1];
            const wedge: any = (system.StaffLines[0] as any).AbstractExpressions.find((e: any) => e.Lines?.length >= 2 && !e.IsVerbal);
            const line: StaffLine = system.StaffLines[1];
            const origin: PointF2D = system.StaffLines[0].PositionAndShape.AbsolutePosition;
            const xs: number[] = wedge.Lines.flatMap((l: any) => [l.Start.x + origin.x, l.End.x + origin.x]);
            const top: number = origin.y + Math.min(...wedge.Lines.flatMap((l: any) => [l.Start.y, l.End.y]));
            const heights: number[] = curveOf(line, line.GraphicalSlurs[0])
                .filter(p => p.x >= Math.min(...xs) && p.x <= Math.max(...xs)).map(p => p.y);
            expect(Math.max(...heights), `${width}`).to.be.lessThan(top - 0.25);
        }
    });

    // Sitt, Op. 39 No. 6, piano m145-148.
    it("a measure number is off the slur across the staves under it", async () => {
        for (const width of [760, 800, 840]) {
            const system: MusicSystem = (await systemsOf("measure_number_under_cross_staff_slur", width))[0];
            const line: StaffLine = system.StaffLines[1];
            const box: any = system.MeasureNumberLabels.find(label => label.Label.text === "3").PositionAndShape;
            const x: number = box.AbsolutePosition.x;
            const heights: number[] = curveOf(line, line.GraphicalSlurs[0])
                .filter(p => p.x >= x + box.BorderLeft && p.x <= x + box.BorderRight).map(p => p.y);
            expect(heights.length).to.be.greaterThan(0);
            expect(Math.min(...heights) - (box.AbsolutePosition.y + box.BorderBottom), `${width}`).to.be.greaterThan(0.45);
        }
    });

    // Saint-Saëns, Introduction et Rondo capriccioso, piano m309-313.
    it("a slur below that runs between the staves is one curve on each system", async () => {
        const systems: MusicSystem[] = await systemsOf("slur_below_between_staves", 760);
        expect(systems.length).to.be.greaterThan(1);
        for (const system of systems) {
            expect(system.StaffLines.flatMap(line => line.GraphicalSlurs).length).to.equal(1);
        }
    });
    it("a slur below between the staves is off the dotted note it passes", async () => {
        const system: MusicSystem = (await systemsOf("slur_below_between_staves", 1100))[0];
        const curve: PointF2D[] = curveOf(system.StaffLines[0], system.StaffLines[0].GraphicalSlurs[0]);
        let least: number = Number.POSITIVE_INFINITY;
        for (const note of system.StaffLines[1].Measures[3].staffEntries.flatMap(entry => entry.graphicalVoiceEntries)
            .flatMap(entry => entry.notes)) {
            if (note.sourceNote.isRest() || !note.numberOfDots) {
                continue;
            }
            const at: PointF2D = note.PositionAndShape.AbsolutePosition;
            least = Math.min(least, ...curve.filter(p => p.x >= at.x - 0.5 && p.x <= at.x + 1.5).map(p => at.y - 0.5 - p.y));
        }
        expect(least).to.be.greaterThan(0.7);
        expect(least).to.be.lessThan(Number.POSITIVE_INFINITY);
    });
});
