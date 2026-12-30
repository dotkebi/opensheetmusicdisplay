import { expect } from "vitest";
import Vex from "vexflow";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalExpressionDashes } from "../../../src/MusicalScore/Graphical/GraphicalExpressionDashes";
import { GraphicalInstantaneousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalInstantaneousDynamicExpression";
import { GraphicalLabel } from "../../../src/MusicalScore/Graphical/GraphicalLabel";
import { BoundingBox } from "../../../src/MusicalScore/Graphical/BoundingBox";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { PointF2D } from "../../../src/Common/DataObjects/PointF2D";
import { ArticulationEnum } from "../../../src/MusicalScore/VoiceData/VoiceEntry";
import { CrossStaffCurve } from "../../../src/MusicalScore/Graphical/VexFlow/CrossStaffCurve";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/** Excerpts of four string pieces (Wieniawski, Legende op. 17; Arends, Concertino op. 7; Popper, Elfentanz op. 39; Goens, Scherzo
 *  op. 12 no. 2) in which a mark lay on something else or away from its place. As osmd-dart test/strings4_render_test.dart. */
describe("Marks in excerpts of four string pieces", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(() => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    /** Renders the score with a system break before the measure with the index newSystemAt only (0: none). */
    async function render(score: string, width: number = 1024, newSystemAt: number = 0): Promise<void> {
        container.style.width = `${width}px`;
        osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
        await osmd.load(TestUtils.getScore(`test_${score}.musicxml`));
        osmd.Sheet.SourceMeasures.forEach((source, i) => { source.printNewSystemXml = newSystemAt > 0 && i === newSystemAt; });
        osmd.render();
    }
    function systems(): MusicSystem[] {
        return osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems);
    }
    function line(system: number = 0, staff: number = 0): StaffLine {
        return systems()[system].StaffLines[staff];
    }
    function measure(index: number, staff: number = 0): VexFlowMeasure {
        return osmd.GraphicSheet.MeasureList[index][staff] as VexFlowMeasure;
    }
    function entries(gMeasure: VexFlowMeasure): VexFlowVoiceEntry[] {
        return gMeasure.staffEntries.flatMap(se => se.graphicalVoiceEntries) as VexFlowVoiceEntry[];
    }
    function curves(): CrossStaffCurve[] {
        return systems().flatMap(system => system.StaffLines).flatMap(l => l.GraphicalSlurs).map(slur => slur.crossStaffCurve).filter(c => c);
    }
    /** The edges of a box, relative to its staff line. */
    function edges(box: BoundingBox): { left: number, right: number, top: number, bottom: number } {
        const [x, y]: [number, number] = [box.RelativePosition.x, box.RelativePosition.y];
        return { left: x + box.BorderLeft, right: x + box.BorderRight, top: y + box.BorderTop, bottom: y + box.BorderBottom };
    }

    it("a dashed line goes on past a dynamic at the start of the next system (Popper, cello m101)", async () => {
        await render("dashes_past_dynamic", 1024, 4);
        const dashes: GraphicalExpressionDashes[] = measure(4).ParentStaffLine.ExpressionDashes;
        expect(dashes.length).to.equal(1);
        expect(dashes[0].End.x - dashes[0].Start.x).to.be.greaterThan(5);
    });

    it("a bracket line rises by its relative-y (Popper, cello m111)", async () => {
        await render("bracket_line_sloped");
        const slopes: number[] = line().ExpressionDashes.map(dashes => dashes.Start.y - dashes.End.y);
        expect(slopes.some(slope => Math.abs(slope - 0.6) < 0.01), `${slopes}`).to.equal(true);
    });

    it("a dynamic between the staves starts right of the barline (Popper, piano m85)", async () => {
        await render("dynamic_after_joined_barline", 420);
        const dynamics: GraphicalInstantaneousDynamicExpression[] = systems().flatMap(system => system.StaffLines)
            .flatMap(l => l.AbstractExpressions).filter(e => e instanceof GraphicalInstantaneousDynamicExpression) as any;
        const barline: number = measure(1).PositionAndShape.RelativePosition.x;
        const lefts: number[] = dynamics.map(d => edges(d.PositionAndShape).left).filter(left => left > barline - 2);
        expect(lefts.length).to.equal(1);
        expect(lefts[0] - barline).to.be.at.least(0.29);
    });

    it("fingerings moved apart stand in one row (Arends, viola m106-107)", async () => {
        await render("fingerings_in_row");
        // (those under the staff: m107 has a 4 above it too)
        const pairs: BoundingBox[][] = [0, 1].flatMap(i => measure(i).staffEntries).map(se => se.FingeringEntries
            .map(label => label.PositionAndShape).filter(box => box.RelativePosition.y > 4)).filter(boxes => boxes.length === 2);
        expect(pairs.length).to.equal(2);
        for (const [a, b] of pairs) {
            expect(a.RelativePosition.y).to.be.closeTo(b.RelativePosition.y, 0.01);
            expect(Math.abs(a.RelativePosition.x - b.RelativePosition.x)).to.be.at.least(0.9);
        }
    });

    it("each open string of a chord has its ring (Arends, viola m143)", async () => {
        await render("two_open_strings");
        const rings: number[] = entries(measure(0)).map(gve => gve.parentVoiceEntry.Articulations
            .filter(a => a.articulationEnum === ArticulationEnum.naturalharmonic || (a.articulationEnum as any) === (ArticulationEnum as any).openstring)
            .length);
        expect(Math.max(...rings)).to.equal(2);
    });

    it("fingerings moved to the left of their heads stand beside them (Wieniawski, violin m126)", async () => {
        await render("fingerings_beside_heads");
        const beside: number = entries(measure(0)).flatMap(gve => (gve.vfStaveNote as any).getModifiers())
            .filter((modifier: any) => modifier.getCategory() === "frethandfinger").length;
        expect(beside).to.be.greaterThan(1);
        expect(measure(0).staffEntries.flatMap(se => se.FingeringEntries).filter(f => f.Label.text === "0").length).to.equal(0);
    });

    it("an accent stays at its staff beside a stem on to the other staff (Arends, piano m11)", async () => {
        await render("accent_beside_long_stem");
        const tops: number[] = measure(0, 1).AccentInk.map(ink => ink.top);
        expect(tops.length).to.be.greaterThan(1);
        expect(Math.min(...tops)).to.be.greaterThan(-4);
    });

    it("a tuplet number keeps off a clef within the tuplet (Arends, viola m333)", async () => {
        await render("tuplet_number_past_clef");
        const gMeasure: VexFlowMeasure = measure(1);
        const stave: any = gMeasure.getVFStave();
        const x: number = gMeasure.PositionAndShape.RelativePosition.x - stave.getX() / 10;
        const clefs: any[] = entries(gMeasure).flatMap(gve => (gve.vfStaveNote as any).getModifiers())
            .filter((modifier: any) => modifier.getCategory() === "notesubgroup").flatMap((group: any) => group.subNotes);
        expect(clefs.length).to.equal(1);
        const box: any = clefs[0].glyph.bbox;
        const left: number = x + (clefs[0].getAbsoluteX() + box.getX()) / 10;
        const top: number = (stave.getYForLine(clefs[0].clef.line) - stave.getYForLine(0) + box.getY()) / 10;
        const inks: any[] = gMeasure.TupletNumberInk;
        expect(inks.length).to.equal(1);
        for (const ink of inks) {
            expect(ink.left < left + box.getW() / 10 && ink.right > left && ink.top < top + box.getH() / 10 && ink.bottom > top).to.equal(false);
        }
    });

    it("a sforzato between the staves stands clear of the accent under it (Wieniawski, piano m20)", async () => {
        await render("sforzato_over_accent");
        const dynamic: GraphicalInstantaneousDynamicExpression = [0, 1].flatMap(i => line(0, i).AbstractExpressions)
            .find(e => e instanceof GraphicalInstantaneousDynamicExpression) as any;
        const box: BoundingBox = dynamic.PositionAndShape;
        const bottom: number = dynamic.ParentStaffLine.PositionAndShape.AbsolutePosition.y + edges(box).bottom;
        const lower: number = line(0, 1).PositionAndShape.AbsolutePosition.y;
        const { left, right } = edges(box);
        const accents: number[] = measure(0, 1).AccentInk.filter(ink => ink.above && ink.left < right && ink.right > left).map(ink => ink.top);
        expect(accents.length).to.be.greaterThan(0);
        expect(bottom).to.be.lessThan(lower + Math.min(...accents) + 0.01);
    });

    it("a head right of its stem keeps off the barline (Arends, piano m177)", async () => {
        await render("displaced_head_barline", 400);
        for (const index of [0, 1]) {
            const gMeasure: VexFlowMeasure = measure(index, 1);
            const end: number = gMeasure.PositionAndShape.AbsolutePosition.x + gMeasure.PositionAndShape.Size.width;
            const heads: number[] = entries(gMeasure).flatMap(gve => (gve.vfStaveNote as any).note_heads ?? [])
                .map((head: any) => (head.getAbsoluteX() + head.getWidth()) / 10);
            expect(end - Math.max(...heads), `m${index}`).to.be.greaterThan(0);
        }
    });

    it("a ritard. between the staves ends before the barline (Wieniawski, piano m55)", async () => {
        for (const width of [900, 1024]) {
            await render("ritard_barline", width);
            const box: BoundingBox = measure(2).PositionAndShape;
            const label: GraphicalLabel = measure(2).ParentStaffLine.AbstractExpressions.map(e => (e as any).Label as GraphicalLabel)
                .find(l => l?.Label?.text?.startsWith("ritard"));
            expect(edges(label.PositionAndShape).right, `${width}`).to.be.lessThan(box.RelativePosition.x + box.Size.width - 0.5);
        }
    });

    it("an accent goes beyond the arc of its grace notes (Arends, piano m290)", async () => {
        await render("accent_under_grace_arc");
        const shifts: number[] = [0, 1].flatMap(i => measure(0, i).AccentInk).map(ink => (ink.accent.slurClearanceYShift ?? 0) / 10);
        expect(Math.max(...shifts.map(Math.abs)), `${shifts}`).to.be.greaterThan(1);
    });

    it("an arc from a grace note to the other staff starts beside its head (Arends, piano m59)", async () => {
        await render("grace_arc_across_staves");
        const curve: CrossStaffCurve = curves().find(c => c.startNote.sourceNote.IsGraceNote);
        const head: any = (curve.startNote.parentVoiceEntry as VexFlowVoiceEntry).vfStaveNote;
        const centre: number = (head.getAbsoluteX() + head.getGlyphWidth() / 2) / 10;
        expect(Math.abs(curve.startPoint.x - centre)).to.be.greaterThan(0.5);
    });

    it("a beam between the staves goes down for the words over it (Arends, piano m268)", async () => {
        await render("text_over_cross_staff_beam");
        const beams: any[] = measure(2).crossStaffBeams;
        expect(beams.length).to.equal(1);
        expect(beams[0].lowering).to.be.greaterThan(0);
        expect(beams[0].lowering).to.be.at.most(25);
        const [label, offset]: [any, number] = [...(osmd.Drawer as any).CrossStaffExpressionOffsets.entries()]
            .find(([l]) => l.Label.text.startsWith("dim."));
        const box: BoundingBox = label.PositionAndShape;
        const edge: number = Math.min(...[box.BorderLeft, box.BorderRight].map(x => beams[0].topEdgeAt((box.AbsolutePosition.x + x) * 10) ?? Infinity)) / 10;
        expect(edge - (box.AbsolutePosition.y + box.BorderBottom + offset), "the text off the beam").to.be.greaterThan(0.15);
    });

    it("a slur goes on over the arc of a curved tuplet bracket (Goens, cello m85)", async () => {
        await render("slur_over_curved_bracket", 400);
        const ink: any = measure(0).TupletNumberInk[0];
        const slur: any = line().GraphicalSlurs[0];
        const points: PointF2D[] = [...Array(65).keys()].map(i => slur.calculateCurvePointAtIndex(i / 64));
        expect(Math.min(...points.map(p => p.y)), "over the arc").to.be.lessThan(ink.top);
        expect(ink.bottom, "the bracket close to the notes").to.be.greaterThan(-3.5);
        expect(slur.bezierEndPt.y, "to the notehead inside the arc").to.be.greaterThan(ink.bottom);
        expect(points[0].y, "from the end of the arc").to.be.greaterThan(ink.top - 0.5);
    });

    it("a slur from a notehead under a curved tuplet bracket ends at its notehead (Goens, score m85)", async () => {
        await render("slur_under_curved_bracket", 400);
        const ink: any = measure(0).TupletNumberInk[0];
        const slur: any = line().GraphicalSlurs[0];
        const points: PointF2D[] = [...Array(65).keys()].map(i => slur.calculateCurvePointAtIndex(i / 64));
        expect(Math.min(...points.map(p => p.y)), "under the arc").to.be.greaterThan(ink.top);
        expect(slur.bezierEndPt.y, "to the lower notehead").to.be.greaterThan(slur.bezierStartPt.y);
    });

    it("a measure number over a fingering goes over the slur too (Goens, cello m137, m139)", async () => {
        osmd.EngravingRules.MeasureNumberLabelOffset = 1;
        await render("measure_number_slur_fingering");
        const box: any = edges(systems()[0].MeasureNumberLabels.find(label => label.Label.text === "137").PositionAndShape);
        // (the number's place is in the system, the slur's in the staff line)
        const x: number = line().PositionAndShape.RelativePosition.x;
        const under: number[] = line().GraphicalSlurs.flatMap(slur => [...Array(65).keys()].map(i => slur.calculateCurvePointAtIndex(i / 64)))
            .filter(p => p.x + x > box.left && p.x + x < box.right).map(p => p.y);
        expect(under.length).to.be.greaterThan(0);
        expect(box.bottom).to.be.lessThan(Math.min(...under) - 0.1);
    });

    it("a slur up to the upper staff goes under that staff's upper voice (Arends, piano m326)", async () => {
        await render("slur_under_upper_voice");
        const curve: CrossStaffCurve = curves()[0];
        const top: number = Math.min(...curve.sample(64).map(p => p.y));
        expect(top).to.be.greaterThan(line().PositionAndShape.AbsolutePosition.y - 1);
    });

    it("the strokes of a tremolo end before the flat of its second note (Wieniawski, piano m140)", async () => {
        await render("tremolo_beside_flat");
        const flat: any = entries(measure(1, 1)).map(gve => gve.vfStaveNote as any)[1];
        const flatLeft: number = (Vex.Flow.GraceNoteGroup as any).accidentalInk(flat, 0)[0].getX() / 10;
        const strokes: number[] = (container.querySelector('g[id^="osmd-trem1-"] path').getAttribute("d") ?? "").split(/[MLZ]/)
            .filter(part => part.trim()).map(part => parseFloat(part.trim().split(" ")[0]) / 10);
        expect(flatLeft - Math.max(...strokes)).to.be.closeTo(0.35, 0.02);
    });

    it("a cadenza is as wide as its notes (Arends, viola m108)", async () => {
        await render("cadenza_width");
        const gMeasure: VexFlowMeasure = measure(0);
        const last: any = entries(gMeasure).slice(-1)[0].vfStaveNote;
        expect((last.getAbsoluteX() + last.getGlyphWidth()) / 10).to.be.lessThan(
            gMeasure.PositionAndShape.AbsolutePosition.x + gMeasure.PositionAndShape.Size.width);
    });

    it("the head of a second right of the stem has its room in an overfull measure (Arends, viola m109)", async () => {
        await render("seconds_in_overfull_cadenza");
        const notes: any[] = entries(measure(0)).filter(gve => gve.notes[0].sourceNote.PrintObject && !gve.parentVoiceEntry.IsGrace)
            .map(gve => gve.vfStaveNote).sort((a, b) => a.getAbsoluteX() - b.getAbsoluteX());
        const seconds: any[] = notes.filter(note => note.getExtraRightPx() > 0);
        expect(seconds.length).to.be.greaterThan(1);
        for (let i: number = 0; i + 1 < notes.length; i++) {
            expect(notes[i + 1].getAbsoluteX(), `note ${i + 1}`).to.be.at.least(
                notes[i].getAbsoluteX() + notes[i].getMetrics().noteWidth + notes[i].getExtraRightPx() - 0.1);
        }
    });
});
