import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { CrossStaffCurve, CrossStaffCurveDrawGeometry, CrossStaffCurveNote } from "../../../src/MusicalScore/Graphical/VexFlow/CrossStaffCurve";
import { GraphicalNote } from "../../../src/MusicalScore/Graphical/GraphicalNote";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";
import { Pitch } from "../../../src/Common/DataObjects/Pitch";

/**
 * Where slurs start and end at chords, beams and grace notes. Same as osmd-dart test/slur_chord_grace_and_beam_ends_test.dart.
 *
 * Fixture test_cross_staff_slur_chords_and_beam_end.musicxml (piano, slurs above from the left hand): m1 from the chord
 * Db2-C3 up to the last of the right hand's sixteenths with their stems down, the first of them hidden (Rubinstein, Viola
 * Sonata Op. 49 II m67); m2-3 from the chord D3-D4 over the right hand's G4 to another D3-D4, m4-7 from D3 over the right
 * hand's sixteenths to its D4, a system break before the last measure, the notes before it back in the left hand's staff
 * (Chopin, Cello Sonata Op. 65 I m209-210, m6-9).
 * Fixture test_cross_staff_slur_over_lower_staff_notes.musicxml: slurs starting below the right hand's first note and ending
 * above the left hand's last, its notes before that higher (Brahms, Cello Sonata No. 2 IV m83, m85).
 * Fixture test_grace_slur_from_main_stem.musicxml: slurs below from a grace note over its main note with its stem down, m1 with
 * a down-bow and a fingering below it (Mozart, Violin Concerto K. 216 I m85, m117).
 * Fixture test_grace_note_over_other_staff_second.musicxml: a grace notes of the right hand, each over a left hand chord with
 * a second (the same concerto, piano m49).
 */
describe("Slur ends at chords, beams and grace notes", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    async function load(score: string): Promise<void> {
        container = TestUtils.getDivElement(document);
        container.style.width = "1600px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg", newSystemFromXML: true });
        await osmd.load(TestUtils.getScore(score));
        osmd.render();
    }
    const measureAt: (index: number, staff: number) => VexFlowMeasure =
        (index: number, staff: number) => osmd.GraphicSheet.MeasureList[index][staff] as VexFlowMeasure;
    const notesOf: (index: number, staff: number) => GraphicalNote[] = (index: number, staff: number) =>
        measureAt(index, staff).staffEntries.flatMap(entry => entry.graphicalVoiceEntries).flatMap(gve => gve.notes)
            .filter(note => !note.sourceNote.isRest());
    const named: (index: number, staff: number, pitch: string) => GraphicalNote[] = (index: number, staff: number, pitch: string) =>
        notesOf(index, staff).filter(note => note.sourceNote.Pitch.ToStringShort(Pitch.OctaveXmlDifference) === pitch);
    const slursStartingIn: (index: number) => GraphicalSlur[] = (index: number) =>
        osmd.GraphicSheet.MusicPages[0].MusicSystems.flatMap(system => system.StaffLines).flatMap(line => line.GraphicalSlurs)
            .filter(slur => slur.slur.StartNote.SourceMeasure.measureListIndex === index);
    const head: (note: GraphicalNote) => CrossStaffCurveNote = (note: GraphicalNote) => new CrossStaffCurveDrawGeometry(10).note(note);

    describe("between the staves", () => {
        beforeAll(async () => await load("test_cross_staff_slur_chords_and_beam_end.musicxml"));
        afterAll(() => {
            osmd.clear();
            container.remove();
        });
        const curveFrom: (index: number) => CrossStaffCurve = (index: number) =>
            slursStartingIn(index).map(slur => slur.crossStaffCurve).find(curve => curve !== undefined);

        it("starts and ends at the upper noteheads of its chords, in one arch", () => {
            const curve: CrossStaffCurve = curveFrom(1);
            const start: CrossStaffCurveNote = head(named(1, 1, "D4")[0]);
            const end: CrossStaffCurveNote = head(named(2, 1, "D4")[1]);
            expect(curve.startPoint.y).to.be.lessThan(start.headY - 0.5);
            expect(curve.endPoint.y).to.be.lessThan(end.headY - 0.5);
            expect(curve.followsHull).to.equal(false);
        });

        it("keeps off the beam along which it comes to its end note's stem", () => {
            const curve: CrossStaffCurve = curveFrom(0);
            expect(curve.startPoint.y).to.be.lessThan(head(named(0, 1, "C3")[1]).headY - 0.5);
            const beamed: any[] = (notesOf(0, 0).map(note => (note as any).vfnote[0]).find(note => note.beam?.getNotes().length === 4) as any)
                .beam.getNotes();
            const tips: PointF2D[] = [beamed[0], beamed[3]].map(note => new PointF2D(note.getStemX() / 10, note.getStemExtents().topY / 10));
            for (const point of curve.sample(32)) {
                const t: number = (point.x - tips[0].x) / (tips[1].x - tips[0].x);
                if (t >= 0 && t <= 1) {
                    expect(point.y - (tips[0].y + t * (tips[1].y - tips[0].y)), `at ${point.x}`).to.be.greaterThan(0.4);
                }
            }
        });

        it("goes on to the end of the system over its voice's notes on the other staff", () => {
            const systems: MusicSystem[] = osmd.GraphicSheet.MusicPages[0].MusicSystems;
            expect(systems.map(system => system.StaffLines[0].Measures[0].MeasureNumber)).to.deep.equal([1, 4, 7]);
            const curve: CrossStaffCurve = curveFrom(3);
            expect(curve, "one curve to the end of the system").to.not.equal(undefined);
            const last: CrossStaffCurveNote = head(named(5, 0, "D4")[3]);
            expect(curve.endPoint.x).to.be.greaterThan(last.headRight);
            const over: PointF2D[] = curve.sample(32);
            for (const note of [...named(3, 0, "D6"), ...named(4, 0, "D6"), ...named(5, 0, "D4")]) {
                const { headLeft, headY } = head(note);
                const at: PointF2D = over.reduce((best, p) => Math.abs(p.x - headLeft) < Math.abs(best.x - headLeft) ? p : best);
                expect(at.y, note.sourceNote.Pitch.ToString()).to.be.lessThan(headY);
            }
        });
    });

    it("runs under the right hand's notes and over the left hand's where the XML places its ends so", async () => {
        await load("test_cross_staff_slur_over_lower_staff_notes.musicxml");
        for (const index of [0, 1]) {
            const curve: CrossStaffCurve = slursStartingIn(index)[0].crossStaffCurve;
            const points: PointF2D[] = curve.sample(64);
            const yAt: (note: CrossStaffCurveNote) => number = ({ headLeft, headRight }) =>
                points.reduce((best, p) => Math.abs(p.x - (headLeft + headRight) / 2) < Math.abs(best.x - (headLeft + headRight) / 2) ? p : best).y;
            const right: CrossStaffCurveNote[] = notesOf(index, 0).map(head);
            const left: CrossStaffCurveNote[] = notesOf(index, 1).filter(note => note.sourceNote.NoteBeam).map(head);
            expect([right.length, left.length]).to.deep.equal([6, 6]);
            right.forEach((note, i) => expect(yAt(note), `m${index + 1}, right hand ${i}`).to.be.greaterThan(note.headY + 0.5));
            left.forEach((note, i) => expect(yAt(note), `m${index + 1}, left hand ${i}`).to.be.lessThan(note.headY - 0.5));
        }
        osmd.clear();
        container.remove();
    });

    describe("from a grace note over its main note", () => {
        beforeAll(async () => await load("test_grace_slur_from_main_stem.musicxml"));
        afterAll(() => {
            osmd.clear();
            container.remove();
        });

        it("starts beside the end of the main note's stem and stays clear of its beam", () => {
            for (const index of [0, 1]) {
                const slur: GraphicalSlur = slursStartingIn(index).find(({ slur: { StartNote } }) => StartNote.IsGraceNote);
                const graces: GraphicalNote[] = notesOf(index, 0);
                const main: any = (graces[graces.findIndex(note => note.sourceNote.IsGraceNote) + 1] as any).vfnote[0];
                const notes: any[] = main.beam.getNotes();
                const top: number = main.getStave().getYForLine(0);
                const tipOf: (note: any) => number = (note: any) => (note.getStemExtents().topY - top) / 10;
                const start: number = slur.bezierStartPt.y;
                expect(start, `m${index + 1}`).to.be.closeTo(tipOf(main) - 0.5, 0.15);
                // the curve at the stems of the beam after it
                for (const note of notes.slice(notes.indexOf(main))) {
                    const x: number = note.getStemX() / 10 - measureAt(index, 0).ParentStaffLine.PositionAndShape.AbsolutePosition.x;
                    if (x > slur.bezierEndPt.x - 0.3) {
                        continue;
                    }
                    const at: PointF2D = slur.calculateCurvePointAtIndex((x - slur.bezierStartPt.x) / (slur.bezierEndPt.x - slur.bezierStartPt.x));
                    expect(at.y, `m${index + 1} at ${x}`).to.be.greaterThan(tipOf(note) + 0.1);
                }
            }
        });
    });

    it("grace notes stand beside their main note whatever the other staff's chord has", async () => {
        await load("test_grace_note_over_other_staff_second.musicxml");
        const notes: any[] = notesOf(0, 0).filter(note => note.sourceNote.IsGraceNote).map(note => (note as any).vfnote[0]);
        expect(notes.length).to.equal(2);
        const distances: number[] = notes.map(note => {
            const all: GraphicalNote[] = notesOf(0, 0);
            const main: any = (all[all.findIndex(other => (other as any).vfnote[0] === note) + 1] as any).vfnote[0];
            return main.getNoteHeadBeginX() - note.getNoteHeadEndX();
        });
        expect(Math.max(...distances), distances.join(", ")).to.be.lessThan(18); // (12 more with the other staff's second)
        osmd.clear();
        container.remove();
    });
});
