import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Where short slurs, ties and grace notes' slurs begin and end on one staff. Each fixture is the measure named in the test.
 * Same as osmd-dart test/short_slur_and_tie_places_test.dart, which also has the rests under such slurs: the web moved them
 * already (see MeasureRestUnderSlur_Test.ts).
 */
describe("Places of short slurs and ties", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    async function render(name: string, width: number): Promise<void> {
        container = TestUtils.getDivElement(document);
        container.style.width = `${width}px`;
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg", newSystemFromXML: true });
        await osmd.load(TestUtils.getScore(`test_${name}.musicxml`));
        osmd.render();
    }

    function staffLines(staff: number): StaffLine[] {
        return osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems.map(system => system.StaffLines[staff]));
    }

    function slurs(staff: number): GraphicalSlur[] {
        return staffLines(staff).flatMap(line => line.GraphicalSlurs);
    }

    function slurFrom(staff: number, pitch: string): GraphicalSlur {
        return slurs(staff).find(slur => slur.slur.StartNote.Pitch.ToStringShort(3) === pitch);
    }

    function ties(staff: number): any[] {
        return staffLines(staff).flatMap(line => line.Measures.flatMap(measure => (measure as VexFlowMeasure).vfTies));
    }

    function notes(staff: number): any[] {
        return staffLines(staff).flatMap(line => line.Measures.flatMap(measure => measure.staffEntries.flatMap(
            entry => entry.graphicalVoiceEntries.map(gve => (gve as VexFlowVoiceEntry).vfStaveNote))));
    }

    /** The left and right (units, in the staffline) of the drawn noteheads of the staff's first `count` notes. */
    function heads(staff: number, count: number): [number, number][] {
        const x: number = staffLines(staff)[0].PositionAndShape.AbsolutePosition.x;
        return notes(staff).slice(0, count).flatMap(note => (note.note_heads ?? []).map(
            (head: any) => [head.getAbsoluteX() / 10 - x, (head.getAbsoluteX() + head.getWidth()) / 10 - x]));
    }

    it("keeps an inner slur between the chords, under an accidental (Schubert, Arpeggione Sonata III, piano m90)", async () => {
        await render("inner_slur_chord_accidental", 260);
        for (const [staff, pitch, bottom] of [[0, "G#4", 4], [1, "Bn3", 1]] as [number, string, number][]) {
            const slur: GraphicalSlur = slurFrom(staff, pitch);
            expect(slur.bezierStartPt.y, `staff ${staff}`).to.be.lessThan(bottom);
            expect(slur.bezierEndPt.y, `staff ${staff}`).to.be.lessThan(bottom);
            expect(slur.bezierEndPt.x - slur.bezierStartPt.x).to.be.greaterThan(1);
        }
    });

    it("arches a slur past the accidental of the grace notes it ends on (Schubert, Arpeggione Sonata I, m187)", async () => {
        await render("slur_to_after_grace_accidental", 260);
        expect(slurs(0)[0].bezierStartControlPt.y).to.be.greaterThan(4.8);
        expect(slurs(0)[0].bezierEndControlPt.y).to.be.greaterThan(4.8);
    });

    it("ends a slur over a group of grace notes higher over the note after them (Schubert, Arpeggione Sonata II, m7)", async () => {
        await render("slur_end_after_grace_group", 400);
        expect(slurs(0)[0].bezierEndPt.y).to.be.lessThan(0.95);
    });

    it("arches a wide slur over the whole beam of a group of grace notes " +
        "(Schubert, Arpeggione Sonata II, m7 in the full score)", async () => {
        await render("slur_end_after_grace_group", 500);
        const slur: GraphicalSlur = slurs(0)[0];
        const graces: any[] = notes(0).filter(note => note.getCategory() === "gracenotes");
        expect(graces.length).to.equal(3);
        const x0: number = staffLines(0)[0].PositionAndShape.AbsolutePosition.x;
        const y0: number = graces[0].getStave().getYForLine(0);
        for (const grace of graces) {
            const x: number = grace.getStemX() / 10 - x0;
            const top: number = (grace.getStemExtents().topY - y0) / 10;
            const near: PointF2D[] = Array.from({ length: 256 }, (_, i) => slur.calculateCurvePointAtIndex(i / 256))
                .filter(point => Math.abs(point.x - x) < 0.2);
            expect(near.length).to.be.greaterThan(0);
            for (const point of near) {
                expect(point.y, `at the stem at ${x}`).to.be.lessThan(top);
            }
        }
    });

    it("puts a slur from a grace note to the next one beside their heads (Saint-Saëns, Rondo capriccioso, violin m81)", async () => {
        await render("slur_to_next_grace", 400);
        const slur: GraphicalSlur = slurs(0).find(s => s.bezierStartPt.y >= 0);
        expect(slur.bezierStartPt.y).to.be.closeTo(0, 0.1);
        expect(slur.bezierEndPt.y).to.be.closeTo(0, 0.1);
    });

    it("starts a slur at the drawn head of a note moved aside (Saint-Saëns, Rondo capriccioso, piano m24)", async () => {
        await render("slur_start_displaced_head", 500);
        const slur: GraphicalSlur = slurFrom(0, "F3");
        const note: any = notes(0).find(n => n.keys?.includes("fn/3") || n.keys?.includes("f/3"));
        const x: number = slur.bezierStartPt.x + staffLines(0)[0].PositionAndShape.AbsolutePosition.x;
        const centres: number[] = note.note_heads.map((head: any) => (head.getAbsoluteX() + head.getWidth() / 2) / 10);
        expect(Math.min(...centres.map(centre => Math.abs(centre - x))), `${x} of ${centres}`).to.be.lessThan(0.5);
    });

    it("starts a slur whose start is over another voice's head beside that (Brahms, Cello Sonata No. 1 II, piano m11)", async () => {
        await render("slur_start_beside_other_head", 500);
        const slur: GraphicalSlur = slurs(0)[0];
        // at the height of its own note's side, not on the other voice's head
        expect(slur.bezierStartPt.y).to.be.closeTo(1, 0.1);
        const gaps: number[] = heads(0, 2).map(([, right]) => slur.bezierStartPt.x - right);
        expect(gaps.some(gap => gap > 0 && gap < 0.5), `${gaps}`).to.equal(true);
    });

    it("clears the notehead under the start of a slur that falls steeply (Brahms, Cello Sonata No. 1 I, piano m115)", async () => {
        await render("slur_start_steep_fall", 260);
        const slur: GraphicalSlur = slurs(0)[0];
        expect(slur.bezierStartControlPt.y).to.be.lessThan(slur.bezierStartPt.y);
    });

    it("ends a continued tie at the edge of its note with the chord's next note a third under it " +
        "(Schubert, Arpeggione Sonata I, piano m125)", async () => {
        await render("tie_continuation_third", 500);
        const shifts: number[] = ties(0).filter(tie => !tie.first_note && tie.direction === 1 && tie.last_indices[0] === 1)
            .map(tie => tie.render_options.last_x_shift);
        expect(shifts).to.deep.equal([0]);
    });

    it("puts a tie of the second voice, stem up and alone at the top, above (Brahms, Cello Sonata No. 1 III, piano m97)", async () => {
        await render("tie_direction_upper_second_voice", 500);
        // the stem-down D♯4 of the fourth voice below, the second voice's G4 above
        expect(ties(1).map(tie => tie.direction).sort()).to.deep.equal([-1, 1]);
    });

    it("passes a tie under the foot of a treble clef between its notes (Brahms, Cello Sonata No. 1 III, piano m109)", async () => {
        await render("tie_past_clef_foot", 700);
        const lifts: number[] = ties(1).filter(tie => tie.direction === 1).map(tie => tie.render_options.curve_lift ?? 0);
        expect(lifts.filter(lift => lift > 0).length, `${lifts}`).to.equal(1);
    });

    it("ends a grace note's slur leaping up to a chord beside its top head (Dvořák, Romantic Pieces Op.75 II, violin m33)", async () => {
        await render("grace_arc_beside_head", 500);
        const mains: any[] = notes(0).filter(note => note.getModifiers().some((m: any) => m.getCategory() === "gracenotegroups"));
        expect(mains.length).to.equal(2);
        for (const main of mains) {
            const arc: SVGPathElement = document.getElementById("vf-" + main.getAttribute("id") + "-tie").querySelector("path");
            const box: DOMRect = arc.getBBox();
            expect(box.x + box.width).to.be.lessThan(main.note_heads[main.note_heads.length - 1].getAbsoluteX());
        }
    });
});
