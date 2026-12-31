import Vex, { IRenderContext } from "vexflow";
import { FingeringSignGlyph, VexFlowBowGlyph } from "./VexFlowBowGlyph";
import { TextAlignmentEnum } from "../../../Common/Enums/TextAlignment";
import { DashedCurve } from "./DashedCurve";
import VF = Vex.Flow;
import { MusicSheetDrawer } from "../MusicSheetDrawer";
import { RectangleF2D } from "../../../Common/DataObjects/RectangleF2D";
import { VexFlowMeasure } from "./VexFlowMeasure";
import { CrossStaffBeam } from "./CrossStaffBeam";
import { CrossStaffChord } from "./CrossStaffChord";
import { CrossStaffCurve, CrossStaffCurveDrawGeometry } from "./CrossStaffCurve";
import { ClearanceBox, CrossStaffExpressionClearance } from "./CrossStaffExpressionClearance";
import { AbstractGraphicalExpression } from "../AbstractGraphicalExpression";
import { PointF2D } from "../../../Common/DataObjects/PointF2D";
import { GraphicalLabel, LabelLineRun } from "../GraphicalLabel";
import { GraphicalChordFrameLabel } from "../GraphicalChordFrameLabel";
import { ChordFrame } from "../../VoiceData/ChordFrame";
import { VexFlowTextMeasurer } from "./VexFlowTextMeasurer";
import { Fonts } from "../../../Common/Enums/Fonts";
import { FontStyles } from "../../../Common/Enums/FontStyles";
import { MusicSystem } from "../MusicSystem";
import { BoundingBox } from "../BoundingBox";
import { GraphicalObject } from "../GraphicalObject";
import { GraphicalLayers } from "../DrawingEnums";
import { GraphicalStaffEntry } from "../GraphicalStaffEntry";
import { VexFlowBackend } from "./VexFlowBackend";
import { VexFlowOctaveShift } from "./VexFlowOctaveShift";
import { VexFlowInstantaneousDynamicExpression } from "./VexFlowInstantaneousDynamicExpression";
import { VexFlowInstrumentBracket } from "./VexFlowInstrumentBracket";
import { VexFlowInstrumentBrace } from "./VexFlowInstrumentBrace";
import { GraphicalLyricEntry } from "../GraphicalLyricEntry";
import { VexFlowStaffLine } from "./VexFlowStaffLine";
import { StaffLine } from "../StaffLine";
import { GraphicalSlur } from "../GraphicalSlur";
import { MusicSheetCalculator } from "../MusicSheetCalculator";
import { GraphicalNote } from "../GraphicalNote";
import { GraphicalMeasure } from "../GraphicalMeasure";
import { SourceMeasure } from "../../VoiceData/SourceMeasure";
import { PlacementEnum } from "../../VoiceData/Expressions/AbstractExpression";
import { GraphicalInstantaneousTempoExpression } from "../GraphicalInstantaneousTempoExpression";
import { GraphicalInstantaneousDynamicExpression } from "../GraphicalInstantaneousDynamicExpression";
import { log } from "../../../Common/Logging";
import { GraphicalContinuousDynamicExpression } from "../GraphicalContinuousDynamicExpression";
import { VexFlowContinuousDynamicExpression } from "./VexFlowContinuousDynamicExpression";
import { DrawingParameters } from "../DrawingParameters";
import { GraphicalMusicPage } from "../GraphicalMusicPage";
import { GraphicalMusicSheet } from "../GraphicalMusicSheet";
import { CooperativeYielder } from "../../../Util/CooperativeYielder";
import { GraphicalUnknownExpression } from "../GraphicalUnknownExpression";
import { VexFlowPedal } from "./VexFlowPedal";
import { GraphicalGlissando } from "../GraphicalGlissando";
import { GraphicalVoiceLeadingGuide } from "../GraphicalVoiceLeadingGuide";
import { vexFlowVoiceLeadingGuideAnchor } from "./VexFlowVoiceLeadingGuideAnchor";
import { VexFlowGlissando } from "./VexFlowGlissando";
import { VexFlowGraphicalNote } from "./VexFlowGraphicalNote";
import { VexFlowConverter } from "./VexFlowConverter";
import { VexFlowVibratoBracket } from "./VexFlowVibratoBracket";
import { Note, TremoloBetweenNotes } from "../../VoiceData/Note";
import { StemDirectionType, VoiceEntry } from "../../VoiceData/VoiceEntry";
import { GraphicalVoiceEntry } from "../GraphicalVoiceEntry";
import { SkyBottomLineCalculator } from "../SkyBottomLineCalculator";
import { EngravingRules } from "../EngravingRules";
import { CollectionUtil } from "../../../Util/CollectionUtil";

/**
 * This is a global constant which denotes the height in pixels of the space between two lines of the stave
 * (when zoom = 1.0)
 * @type number
 */
export const unitInPixels: number = 10;

/** Maps the VexFlow pixels of a note to units of a frame (see VexFlowMusicSheetDrawer.tremoloStrokesBetweenNotes()). */
export interface ITremoloNoteFrame {
    x: (px: number) => number;
    y: (px: number) => number;
}

/** The strokes of a tremolo between the staves of a system, like a beam between the two stems (see
 *  VexFlowMusicSheetDrawer.crossStaffTremoloBlock()): in units of the anchor staffline (x from its left, y from its staff's top
 *  line), the strokes' top edge at the two stems and their total height. */
export interface ICrossStaffTremoloBlock {
    anchorStaffLine: StaffLine;
    startX: number;
    stopX: number;
    startTop: number;
    stopTop: number;
    totalStrokesHeight: number;
}

/** A slur between notes inside the two chords of a tremolo (VexFlowMusicSheetDrawer.tremoloInnerSlurs()), in units. */
interface ITremoloInnerSlur { startY: number, stopY: number, above: boolean }

/** The strokes of a tremolo between two notes: the line on which they are centered and their total height, in units
 *  (see VexFlowMusicSheetDrawer.tremoloStrokesBetweenNotes()). */
export interface ITremoloStrokes {
    startX: number;
    stopX: number;
    startY: number;
    stopY: number;
    totalStrokesHeight: number;
}

export class VexFlowMusicSheetDrawer extends MusicSheetDrawer {
    private backend: VexFlowBackend;
    private backends: VexFlowBackend[] = [];
    private zoom: number = 1.0;
    private pageIdx: number = 0; // this is a bad solution, should use MusicPage.PageNumber instead.

    constructor(drawingParameters: DrawingParameters = new DrawingParameters()) {
        super(new VexFlowTextMeasurer(drawingParameters.Rules), drawingParameters);
    }

    public get Backends(): VexFlowBackend[] {
        return this.backends;
    }

    public drawSheet(graphicalMusicSheet: GraphicalMusicSheet): void {
        // this instance's sizes and font, which VexFlow has once per page: another instance may have rendered since the layout
        VexFlowConverter.applyRulesToVexFlow(this.rules);

        this.pageIdx = 0;
        for (const graphicalMusicPage of graphicalMusicSheet.MusicPages) {
            if (graphicalMusicPage.PageNumber > this.rules.MaxPageToDrawNumber) {
                break;
            }
            const backend: VexFlowBackend = this.backends[this.pageIdx];
            backend.graphicalMusicPage = graphicalMusicPage;
            backend.scale(this.zoom);
            //backend.resize(graphicalMusicSheet.ParentMusicSheet.pageWidth * unitInPixels * this.zoom,
            //               EngravingRules.Rules.PageHeight * unitInPixels * this.zoom);
            this.pageIdx += 1;
        }

        this.pageIdx = 0;
        this.backend = this.backends[0];
        this.drawnCrossStaffBeams.clear();
        this.drawnCrossStaffCurves.clear();
        this.calculatedCrossStaffCurves.clear();
        this.crossStaffClearances.clear();
        this.crossStaffExpressionOffsets.clear();
        this.crossStaffExpressionShifts.clear();
        this.crossStaffWedgeOffsets.clear();
        this.crossStaffWedgeEnds.clear();
        super.drawSheet(graphicalMusicSheet);
    }

    protected drawPage(page: GraphicalMusicPage): void {
        if (!page) {
            return;
        }
        this.backend = this.backends[page.PageNumber - 1]; // TODO we may need to set this in a couple of other places. this.pageIdx is a bad solution
        if (!this.backend) {
            log.warn(`VexFlowMusicSheetDrawer.drawPage: no render backend for page ${page.PageNumber}, skipping it`);
            this.pageIdx += 1;
            return;
        }
        super.drawPage(page);
        this.pageIdx += 1;
    }

    /** A page is drawable only when a backend was created for its page number (see MusicSheetDrawer.canDrawPage). */
    protected canDrawPage(page: GraphicalMusicPage): boolean {
        return this.backends[page.PageNumber - 1] !== undefined;
    }

    /** Loading-path async mirror of {@link drawSheet}: performs the same per-page backend prep as the sync
     *  override, then delegates to the base async page/system loop, which selects the page backend through
     *  {@link beginDrawPage}. */
    public async drawSheetAsync(graphicalMusicSheet: GraphicalMusicSheet, yielder: CooperativeYielder,
                                onSystemDrawn?: (done: number, total: number) => void,
                                maxPageCount?: number): Promise<void> {
        // vexflow 3.x: change default font
        if (this.rules.DefaultVexFlowNoteFont === "gonville") {
            (Vex.Flow as any).DEFAULT_FONT_STACK = [(Vex.Flow as any).Fonts?.Gonville, (Vex.Flow as any).Fonts?.Bravura, (Vex.Flow as any).Fonts?.Custom];
        }
        (Vex.Flow as any).STAVE_LINE_THICKNESS = this.rules.StaffLineWidth * unitInPixels;
        (Vex.Flow as any).STEM_WIDTH = this.rules.StemWidth * unitInPixels;
        (Vex.Flow as any).DEFAULT_NOTATION_FONT_SCALE = this.rules.VexFlowDefaultNotationFontScale;
        (Vex.Flow as any).DEFAULT_TAB_FONT_SCALE = this.rules.VexFlowDefaultTabFontScale;

        this.pageIdx = 0;
        for (const graphicalMusicPage of graphicalMusicSheet.MusicPages) {
            if (graphicalMusicPage.PageNumber > this.rules.MaxPageToDrawNumber) {
                break;
            }
            const backend: VexFlowBackend = this.backends[this.pageIdx];
            backend.graphicalMusicPage = graphicalMusicPage;
            backend.scale(this.zoom);
            this.pageIdx += 1;
        }

        this.pageIdx = 0;
        this.backend = this.backends[0];
        this.drawnCrossStaffBeams.clear();
        this.drawnCrossStaffCurves.clear();
        this.calculatedCrossStaffCurves.clear();
        this.crossStaffClearances.clear();
        this.crossStaffExpressionOffsets.clear();
        this.crossStaffExpressionShifts.clear();
        this.crossStaffWedgeOffsets.clear();
        this.crossStaffWedgeEnds.clear();
        await super.drawSheetAsync(graphicalMusicSheet, yielder, onSystemDrawn, maxPageCount);
    }

    /** Select the page's render backend before its systems are drawn (async path bypasses {@link drawPage}).
     *  This is the fix for the "late backend" crash: without it, drawMusicSystemAsync would draw into the
     *  wrong (or a cleared) backend. */
    public beginDrawPage(page: GraphicalMusicPage): void {
        if (!page) {
            return;
        }
        this.backend = this.backends[page.PageNumber - 1];
    }

    public endDrawPage(page: GraphicalMusicPage): void {
        this.pageIdx += 1;
    }

    /** Clears what was drawn (the backends), and releases the drawn sheet and its pages, which the drawer only needs while drawing:
     *  their graphical objects reference the drawn SVG elements, so they would keep the whole rendering in memory.
     *  drawSheet() sets them again.
     */
    public clear(): void {
        for (const backend of this.backends) {
            backend.clear();
            backend.graphicalMusicPage = undefined;
        }
        this.graphicalMusicSheet = undefined;
        // the cross-staff maps of the last drawSheet(): their keys (systems, beams, curves) would keep the rendering
        this.drawnCrossStaffBeams.clear();
        this.drawnCrossStaffCurves.clear();
        this.calculatedCrossStaffCurves.clear();
        this.crossStaffClearances.clear();
        this.crossStaffExpressionOffsets.clear();
        this.crossStaffExpressionShifts.clear();
        this.crossStaffWedgeOffsets.clear();
        this.crossStaffWedgeEnds.clear();
    }

    public setZoom(zoom: number): void {
        this.zoom = zoom;
    }

    /**
     * Converts a distance from unit to pixel space.
     * @param unitDistance the distance in units
     * @returns {number} the distance in pixels
     */
    public calculatePixelDistance(unitDistance: number): number {
        return unitDistance * unitInPixels;
    }

    protected drawStaffLine(staffLine: StaffLine): void {
        const ctx: Vex.IRenderContext = this.backend.getContext();
        const stafflineNode: Node = ctx.openGroup();
        if (stafflineNode) {
            (stafflineNode as SVGGElement).classList.add("osmd-staffline");
            // lazy horizontal: each batch draws its part of the staffline into a group of its own, the first one has the id
            if (staffLine.ParentStaff && this.lazyDrawsLeftEdgeOnce()) {
                (stafflineNode as SVGGElement).id = this.getStaffLineSVGGElementId(staffLine);
            }
        }
        super.drawStaffLine(staffLine);
        const absolutePos: PointF2D = staffLine.PositionAndShape.AbsolutePosition;
        if (this.rules.RenderSlurs) {
            this.drawSlurs(staffLine as VexFlowStaffLine, absolutePos);
        }
        if (this.rules.RenderGlissandi) {
            this.drawGlissandi(staffLine as VexFlowStaffLine, absolutePos);
        }
        if (this.rules.RenderKeyboardHandBrackets) {
            this.drawKeyboardHandBrackets(staffLine, absolutePos);
        }
        ctx.closeGroup();
    }

    /** Draws the keyboard hand brackets of a staffline as filled paths (the fonts have no glyph for them). */
    private drawKeyboardHandBrackets(staffLine: StaffLine, absolutePos: PointF2D): void {
        for (const bracket of staffLine.KeyboardHandBrackets) {
            // lazy horizontal: a bracket belongs to the batch that draws its hook's end
            if (!this.lazyDrawsAtX(absolutePos.x + bracket.HookEndX)) {
                continue;
            }
            const points: PointF2D[] = bracket.outline().map((point: PointF2D) =>
                this.applyScreenTransformation(new PointF2D(absolutePos.x + point.x, absolutePos.y + point.y)));
            // filled only (Backend.renderPath() would also stroke the outline, making the lines thicker)
            const ctx: any = this.backend.getContext();
            ctx.save();
            bracket.SVGElement = ctx.openGroup?.("keyboard-hand-bracket");
            ctx.setFillStyle(this.rules.DefaultColorMusic ?? "#000000");
            ctx.beginPath();
            ctx.moveTo(points[0].x, points[0].y);
            for (const point of points.slice(1)) {
                ctx.lineTo(point.x, point.y);
            }
            ctx.closePath();
            ctx.fill();
            ctx.closeGroup?.();
            ctx.restore();
        }
    }

    /**
     * Gets the id of the SVG group a staffline is drawn into (g.osmd-staffline), unique in the sheet's drawing: "osmd-staffline",
     * its system's index (MusicSystem.Id, counted from 0 through the pages), "-" and its staff's index in Sheet.Staves (from 0,
     * as in the measures' ids, see GraphicalMeasure.getSVGGElementId()): "osmd-staffline3-1" is the second staff of the 4th
     * system. Lazy horizontal rendering (renderNext() with RenderSingleHorizontalStaffline) draws a staffline into a group per
     * batch: the first one, which starts the staffline, has the id.
     */
    protected getStaffLineSVGGElementId(staffLine: StaffLine): string {
        return `osmd-staffline${staffLine.ParentMusicSystem.Id}-${staffLine.ParentStaff.idInMusicSheet}`;
    }

    /** Moves the slur off the drawn beams with notes on two staves (GraphicalSlur.clearDrawnBeams()), those of its start or end note
     *  with all their stems to its side. */
    private clearDrawnBeams(staffLine: VexFlowStaffLine, slur: GraphicalSlur, absolutePos: PointF2D): void {
        if (slur.placement !== PlacementEnum.Above && slur.placement !== PlacementEnum.Below || !slur.bezierStartPt || !slur.bezierEndPt) {
            return;
        }
        const direction: number = slur.placement === PlacementEnum.Above ? VF.Stem.UP : VF.Stem.DOWN;
        const beams: { left: number, leftY: number, right: number, rightY: number }[] = [];
        for (const measure of staffLine.Measures as VexFlowMeasure[]) {
            for (const beam of measure.crossStaffBeams ?? []) {
                const notes: VF.StemmableNote[] = (beam as any).notes;
                if (beam.isMixed || notes[0].getStemDirection() !== direction ||
                    !beam.sourceBeam.Notes.some(note => note === slur.slur.StartNote || note === slur.slur.EndNote)) {
                    continue;
                }
                const last: VF.StemmableNote = notes[notes.length - 1];
                beams.push({
                    left: notes[0].getStemX() / unitInPixels - absolutePos.x,
                    leftY: notes[0].getStemExtents().topY / unitInPixels - absolutePos.y,
                    right: last.getStemX() / unitInPixels - absolutePos.x,
                    rightY: last.getStemExtents().topY / unitInPixels - absolutePos.y,
                });
            }
        }
        if (beams.length > 0) {
            slur.clearDrawnBeams(beams);
        }
    }

    private drawSlurs(vfstaffLine: VexFlowStaffLine, absolutePos: PointF2D): void {
        for (const graphicalSlur of vfstaffLine.GraphicalSlurs) {
            // lazy horizontal: gate by the slur's actual note x-positions (forward-stable), not its bezier
            // points. Cross-staff slurs recompute their bezier here (at draw time) and can be degenerate in a
            // partial layout, so a bezier-based gate would let them slip into several batches at once.
            if (!this.lazyDrawsSlur(graphicalSlur)) {
                continue;
            }
            if (graphicalSlur.slur.isCrossed() && !graphicalSlur.isCrossStaffPiece || graphicalSlur.crossStaffCurve) {
                continue; // one curve between two staves is drawn with its measures (drawCrossStaffCurves())
            }
            this.clearDrawnBeams(vfstaffLine, graphicalSlur, absolutePos);
            this.drawSlur(graphicalSlur, absolutePos);
        }
    }

    /** Lazy horizontal rendering: whether a slur belongs in this batch's draw x-window, based on the absolute
     *  x of its start/end notes (forward-stable as the prefix grows). Returns true when not lazy-horizontal, or
     *  when the notes can't be located (don't suppress). See drawSlurs() for why we avoid the bezier points. */
    private lazyDrawsSlur(graphicalSlur: GraphicalSlur): boolean {
        if (this.LazyDrawFromXUnits === Number.NEGATIVE_INFINITY && this.LazyDrawToXUnits === Number.POSITIVE_INFINITY) {
            return true;
        }
        let rightX: number = Number.NEGATIVE_INFINITY;
        const startGNote: GraphicalNote = this.rules.GNote(graphicalSlur.slur.StartNote);
        const endGNote: GraphicalNote = graphicalSlur.slur.EndNote ? this.rules.GNote(graphicalSlur.slur.EndNote) : undefined;
        if (startGNote) {
            rightX = Math.max(rightX, startGNote.PositionAndShape.AbsolutePosition.x);
        }
        if (endGNote) {
            rightX = Math.max(rightX, endGNote.PositionAndShape.AbsolutePosition.x);
        }
        // Fallback (e.g. a slur continuing from another staffline where GNote is unavailable): the slur's
        // graphical staff entries are always present and forward-stable, and bound its x-extent.
        for (const staffEntry of graphicalSlur.staffEntries) {
            rightX = Math.max(rightX, staffEntry.PositionAndShape.AbsolutePosition.x + staffEntry.PositionAndShape.BorderRight);
        }
        if (rightX === Number.NEGATIVE_INFINITY) {
            return true; // couldn't locate the slur at all; don't suppress it
        }
        return this.lazyDrawsAtX(rightX);
    }

    private drawGlissandi(vfStaffLine: VexFlowStaffLine, absolutePos: PointF2D): void {
        for (const gGliss of vfStaffLine.GraphicalGlissandi) {
            if (!this.lazyDrawsGlissando(gGliss)) {
                continue; // lazy horizontal: drawn with the batch whose x-window its end enters, like a slur
            }
            this.drawGlissando(gGliss, absolutePos);
        }
    }

    /**
     * Lazy horizontal rendering: whether a glissando belongs in this batch's draw x-window, by the right edge of its
     * staff entries in this staffline.
     * @param gGliss the glissando (the part of it in one staffline)
     * @returns true when not lazy-horizontal, or when the glissando has no staff entries (don't suppress it)
     */
    private lazyDrawsGlissando(gGliss: GraphicalGlissando): boolean {
        let rightX: number = Number.NEGATIVE_INFINITY;
        for (const staffEntry of gGliss.staffEntries) {
            rightX = Math.max(rightX, staffEntry.PositionAndShape.AbsolutePosition.x + staffEntry.PositionAndShape.BorderRight);
        }
        return rightX === Number.NEGATIVE_INFINITY || this.lazyDrawsAtX(rightX);
    }

    private drawGlissando(gGliss: GraphicalGlissando, abs: PointF2D): void {
        if (!gGliss.StaffLine.ParentStaff.isTab) {
            gGliss.calculateLine(this.rules);
        }
        const vfTie: VF.StaveTie = (gGliss as VexFlowGlissando).vfTie;
        if (!gGliss.Line && !vfTie) {
            return;
        }
        // Draw the glissando in a group with an id from its start note, like a slur or tie, so that the note can find it,
        //   e.g. to hide it (VexFlowGraphicalNote.getGlissandoSVGs()). In a TAB staff, the group holds the line and the label "sl."
        //   that the Vexflow TabSlide draws. The part of a glissando continued in the next system gets the id too,
        //   unlike a Vexflow tie, which would take it from its first note, missing there.
        const context: IRenderContext = this.backend.getContext();
        const startNoteId: string = (this.rules.GNote(gGliss.Glissando.StartNote) as VexFlowGraphicalNote)?.getSVGId();
        context.openGroup("glissando", startNoteId ? `${startNoteId}-glissando` : undefined);
        if (gGliss.Line) {
            const newStart: PointF2D = new PointF2D(gGliss.Line.Start.x + abs.x, gGliss.Line.Start.y);
            const newEnd: PointF2D = new PointF2D(gGliss.Line.End.x + abs.x, gGliss.Line.End.y);
            // note that we do not add abs.y, because GraphicalGlissando.calculateLine() uses AbsolutePosition for y,
            //   because unfortunately RelativePosition seems imprecise.
            gGliss.Line.SVGElement = this.drawLine(newStart, newEnd, gGliss.Color, gGliss.Width);
        } else {
            vfTie.setContext(context);
            vfTie.draw();
        }
        context.closeGroup();
    }

    /** Draws the voice leading guides of a system (visual lines from notehead to notehead, see VoiceLeadingGuide).
     *  Their lines are calculated here, at draw time, when both stafflines of a guide have their final positions. */
    protected drawVoiceLeadingGuides(musicSystem: MusicSystem): void {
        musicSystem.VoiceLeadingGuides = GraphicalVoiceLeadingGuide.calculateForSystem(
            musicSystem, this.rules, vexFlowVoiceLeadingGuideAnchor);
        for (const line of musicSystem.VoiceLeadingGuides) {
            // lazy horizontal: a line belongs to the batch that draws its right end
            if (!this.lazyDrawsAtX(Math.max(line.Start.x, line.End.x))) {
                continue;
            }
            const strokes: [PointF2D, PointF2D][] = line.calculateStrokes(this.rules).map(
                ([start, stop]: [PointF2D, PointF2D]): [PointF2D, PointF2D] =>
                    [this.applyScreenTransformation(start), this.applyScreenTransformation(stop)]);
            line.SVGElement = this.backend.renderStrokes(
                strokes, line.Color ?? this.rules.DefaultColorMusic ?? "#000000", line.Width * unitInPixels, "voice-leading-guide");
        }
    }

    private drawSlur(graphicalSlur: GraphicalSlur, abs: PointF2D): void {
        // lazy horizontal: the x-window gate is applied in drawSlurs() by note position (see lazyDrawsSlur)
        for (const bezierPoint of [graphicalSlur.bezierStartPt, graphicalSlur.bezierStartControlPt,
            graphicalSlur.bezierEndControlPt, graphicalSlur.bezierEndPt]) {
            if (!bezierPoint || !Number.isFinite(bezierPoint.x) || !Number.isFinite(bezierPoint.y)) {
                // would create an invalid SVG path (e.g. NaN coordinates from a degenerate curve calculation)
                log.warn("VexFlowMusicSheetDrawer.drawSlur: skipping slur with invalid bezier points, measure " +
                    graphicalSlur.staffEntries[0]?.parentMeasure?.MeasureNumber);
                return;
            }
        }
        const startMeasure: GraphicalMeasure = graphicalSlur.staffEntries[0]?.parentMeasure;
        if (startMeasure instanceof VexFlowMeasure && startMeasure.curvedTupletDrawsSlur(graphicalSlur.slur)) {
            return; // one arc for the slur and the tuplet
        }
        const curvePointsInPixels: PointF2D[] = [];
        // 1) create inner or original curve:
        const p1: PointF2D = new PointF2D(graphicalSlur.bezierStartPt.x + abs.x, graphicalSlur.bezierStartPt.y + abs.y);
        const p2: PointF2D = new PointF2D(graphicalSlur.bezierStartControlPt.x + abs.x, graphicalSlur.bezierStartControlPt.y + abs.y);
        const p3: PointF2D = new PointF2D(graphicalSlur.bezierEndControlPt.x + abs.x, graphicalSlur.bezierEndControlPt.y + abs.y);
        const p4: PointF2D = new PointF2D(graphicalSlur.bezierEndPt.x + abs.x, graphicalSlur.bezierEndPt.y + abs.y);

        // put screen transformed points into array
        curvePointsInPixels.push(this.applyScreenTransformation(p1));
        curvePointsInPixels.push(this.applyScreenTransformation(p2));
        curvePointsInPixels.push(this.applyScreenTransformation(p3));
        curvePointsInPixels.push(this.applyScreenTransformation(p4));
        //DEBUG: Render control points
        /*
        for (const point of curvePointsInPixels) {
            const pointRect: RectangleF2D = new RectangleF2D(point.x - 2, point.y - 2, 4, 4);
            this.backend.renderRectangle(pointRect, 3, "#000000", 1);
        }*/

        // 2) create second outer curve to create a thickness for the curve:
        if (graphicalSlur.placement === PlacementEnum.Above) {
            p1.y -= 0.05;
            p2.y -= 0.3;
            p3.y -= 0.3;
            p4.y -= 0.05;
        } else {
            p1.y += 0.05;
            p2.y += 0.3;
            p3.y += 0.3;
            p4.y += 0.05;
        }

        // put screen transformed points into array
        curvePointsInPixels.push(this.applyScreenTransformation(p1));
        curvePointsInPixels.push(this.applyScreenTransformation(p2));
        curvePointsInPixels.push(this.applyScreenTransformation(p3));
        curvePointsInPixels.push(this.applyScreenTransformation(p4));
        const startNote: VexFlowGraphicalNote = this.rules.GNote(graphicalSlur.slur.StartNote) as VexFlowGraphicalNote;
        graphicalSlur.SVGElement = this.backend.renderCurve(curvePointsInPixels, true, startNote, graphicalSlur.slur.LineType,
                                                            this.pixelsPerUnit());
        this.addSVGClass(graphicalSlur.SVGElement, "osmd-slur");
    }

    /** The drawing's pixels per staff space (unit), for the dashes of a dashed or dotted curve (DashedCurve). */
    private pixelsPerUnit(): number {
        return this.applyScreenTransformation(new PointF2D(1, 0)).x - this.applyScreenTransformation(new PointF2D(0, 0)).x;
    }

    /** The curves between staves drawn in this drawing (drawSheet / drawSheetAsync). */
    private drawnCrossStaffCurves: Set<CrossStaffCurve> = new Set<CrossStaffCurve>();

    /** Draws the slurs and ties between two staves held by the measure (CrossStaffCurve) after it was drawn, once per
     *  drawing: the curve is calculated between the placed staves, after all its measures have their final positions
     *  and their cross-staff beams are placed. Lazy horizontal rendering draws it in the batch of its right end (as
     *  drawSlurs()). Same as osmd-dart. */
    private drawCrossStaffCurves(measure: VexFlowMeasure): void {
        for (const curve of measure.crossStaffCurves) {
            if (this.drawnCrossStaffCurves.has(curve) || !curve.isTie && !this.rules.RenderSlursAcrossStaves) {
                continue;
            }
            const rightX: number = Math.max(curve.startNote.PositionAndShape.AbsolutePosition.x,
                                            curve.endNote.PositionAndShape.AbsolutePosition.x);
            if (!this.lazyDrawsAtX(rightX)) {
                continue;
            }
            this.drawnCrossStaffCurves.add(curve);
            try {
                if (this.calculateCrossStaffCurve(curve, measure)) {
                    this.drawCurve(curve);
                }
            } catch (ex) {
                log.warn("VexFlowMusicSheetDrawer.drawCrossStaffCurves", ex);
            }
        }
    }

    /** The curves between staves calculated in this drawing (true: drawable), once per drawing: when it is drawn, or
     *  before when a text expression is cleared of it (crossStaffClearanceOf()). */
    private calculatedCrossStaffCurves: Map<CrossStaffCurve, boolean> = new Map<CrossStaffCurve, boolean>();
    /** The cross-staff beams' and curves' ink of a system as drawn, built once per drawing for its text expressions
     *  (undefined: none in the system). */
    private crossStaffClearances: Map<MusicSystem, CrossStaffExpressionClearance | undefined> =
        new Map<MusicSystem, CrossStaffExpressionClearance | undefined>();
    /** The vertical move of a text expression's label off the cross-staff beams and curves, decided once per drawing. */
    private crossStaffExpressionOffsets: Map<GraphicalLabel, number> = new Map<GraphicalLabel, number>();
    /** The sideways move of such a label (none: not in the map). */
    private crossStaffExpressionShifts: Map<GraphicalLabel, number> = new Map<GraphicalLabel, number>();

    /** The vertical move of a wedge beyond the curves between staves as drawn (crossStaffWedgeOffsetOf()), decided once per
     *  drawing. */
    private crossStaffWedgeOffsets: Map<VexFlowContinuousDynamicExpression, number> =
        new Map<VexFlowContinuousDynamicExpression, number>();

    /** The x of the closed and open ends of a wedge moved off a cross-staff beam, cut off its stems (absolute). */
    private crossStaffWedgeEnds: Map<VexFlowContinuousDynamicExpression, { tipX: number, openX: number }> =
        new Map<VexFlowContinuousDynamicExpression, { tipX: number, openX: number }>();

    /** The vertical moves of this drawing's wedges (for tests). */
    public get CrossStaffWedgeOffsets(): Map<VexFlowContinuousDynamicExpression, number> {
        return this.crossStaffWedgeOffsets;
    }

    /** The vertical moves of this drawing's text expressions (for tests). */
    public get CrossStaffExpressionOffsets(): Map<GraphicalLabel, number> {
        return this.crossStaffExpressionOffsets;
    }

    /** The sideways moves of this drawing's text expressions (for tests). */
    public get CrossStaffExpressionShifts(): Map<GraphicalLabel, number> {
        return this.crossStaffExpressionShifts;
    }

    /** Calculates the curve between the placed staves once per drawing: its other measures (than the one being drawn)
     *  at their final positions and their cross-staff beams placed. False: nothing to draw. */
    private calculateCrossStaffCurve(curve: CrossStaffCurve, measure: VexFlowMeasure | undefined): boolean {
        const known: boolean | undefined = this.calculatedCrossStaffCurves.get(curve);
        if (known !== undefined) {
            return known;
        }
        let drawable: boolean = false;
        try {
            for (const participant of curve.participants as VexFlowMeasure[]) {
                if (participant !== measure) {
                    const position: PointF2D = participant.PositionAndShape.AbsolutePosition;
                    participant.setAbsoluteCoordinates(position.x * unitInPixels, position.y * unitInPixels);
                    this.prepareCrossStaffBeams(participant);
                }
            }
            drawable = curve.calculate(this.rules, new CrossStaffCurveDrawGeometry(unitInPixels));
        } catch (ex) {
            log.warn("VexFlowMusicSheetDrawer.calculateCrossStaffCurve", ex);
        }
        this.calculatedCrossStaffCurves.set(curve, drawable);
        return drawable;
    }

    /** How far (in units) over a measure number the sky line's ink can be that is the slur between the staves as laid out, see
     *  raiseMeasureNumbersOverDrawnCurves(). */
    private static readonly inkOverNumber: number = 2;

    /** The layout raised the measure numbers over the slurs between the staves as calculated with the staves' preliminary distance
     *  (VexFlowMusicSheetCalculator.raiseMeasureNumbersOverCrossStaffCurves()): one the slur as drawn runs through goes over it,
     *  where nothing stands over the number (Sitt, Op. 39 No. 6, piano m148, the slur from the left hand's D3 over the right hand).
     *  As in osmd-dart. */
    protected raiseMeasureNumbersOverDrawnCurves(musicSystem: MusicSystem): void {
        const staffLine: StaffLine = musicSystem.StaffLines.find(line => !line.hiddenInSystem);
        if (!staffLine || !this.rules.RenderSlursAcrossStaves || this.rules.SlurGoesOverMeasureNumbers) {
            return;
        }
        const origin: PointF2D = staffLine.PositionAndShape.AbsolutePosition;
        const clearance: number = MusicSheetCalculator.measureNumberClearance;
        const curves: Set<CrossStaffCurve> = new Set<CrossStaffCurve>();
        for (const measure of staffLine.Measures) {
            for (const curve of (measure as VexFlowMeasure).crossStaffCurves ?? []) {
                if (!curve.isTie) {
                    curves.add(curve);
                }
            }
        }
        for (const curve of curves) {
            if (!this.calculateCrossStaffCurve(curve, undefined)) {
                continue;
            }
            const samples: PointF2D[] = curve.sample(48);
            for (const label of musicSystem.MeasureNumberLabels) {
                const box: BoundingBox = label.PositionAndShape;
                const position: PointF2D = box.AbsolutePosition;
                const ys: number[] = samples.filter(p => p.x >= position.x + box.BorderLeft - clearance &&
                    p.x <= position.x + box.BorderRight + clearance).map(p => p.y);
                if (ys.length === 0) {
                    continue;
                }
                const limit: number = Math.min(...ys) - GraphicalSlur.thickness - clearance;
                const move: number = position.y + box.BorderMarginBottom - limit;
                const top: number = position.y + box.BorderMarginTop;
                if (move <= 0.01 || top >= Math.max(...ys) + clearance) {
                    continue;
                }
                const sky: number = staffLine.SkyBottomLineCalculator.getSkyLineMinInRange(
                    position.x + box.BorderLeft - origin.x, position.x + box.BorderRight - origin.x);
                // (the curve as laid out can be the sky line's ink over the number: a text stands higher over it, or is in the way
                //   of the raised number)
                if (origin.y + sky < top - VexFlowMusicSheetDrawer.inkOverNumber || staffLine.AbstractExpressions.some(expression => {
                    const other: BoundingBox = expression.PositionAndShape;
                    const at: PointF2D = other.AbsolutePosition;
                    return at.x + other.BorderRight > position.x + box.BorderLeft && at.x + other.BorderLeft < position.x + box.BorderRight &&
                        at.y + other.BorderBottom > top - move && at.y + other.BorderTop < limit;
                })) {
                    continue;
                }
                box.AbsolutePosition = new PointF2D(position.x, position.y - move);
                box.RelativePosition = new PointF2D(box.RelativePosition.x, box.RelativePosition.y - move);
            }
        }
    }

    /** The cross-staff beams' and curves' ink of the system as this drawing draws it (the curves not drawn yet are
     *  calculated now, the beams post-formatted at the staves' final positions), for its text expressions
     *  (CrossStaffExpressionClearance). Undefined when the system has none. Same as osmd-dart. */
    private crossStaffClearanceOf(system: MusicSystem): CrossStaffExpressionClearance | undefined {
        if (this.crossStaffClearances.has(system)) {
            return this.crossStaffClearances.get(system);
        }
        const measures: VexFlowMeasure[] = [];
        for (const line of system.StaffLines) {
            for (const measure of line.Measures) {
                if (measure instanceof VexFlowMeasure) {
                    measures.push(measure);
                }
            }
        }
        const curves: Set<CrossStaffCurve> = new Set<CrossStaffCurve>();
        const beams: Set<CrossStaffBeam> = new Set<CrossStaffBeam>();
        for (const measure of measures) {
            (measure.crossStaffCurves ?? []).forEach(curve => curves.add(curve));
            (measure.crossStaffBeams ?? []).forEach(beam => beams.add(beam));
        }
        const tremolos: { ink: PointF2D[][], stems: number[] } = VexFlowMusicSheetDrawer.crossStaffTremoloInk(measures, this.rules);
        const chordStems: { ink: PointF2D[][], stems: number[] } = VexFlowMusicSheetDrawer.crossStaffChordStemInk(measures, this.rules);
        tremolos.ink.push(...chordStems.ink);
        tremolos.stems.push(...chordStems.stems);
        let clearance: CrossStaffExpressionClearance | undefined;
        if (curves.size > 0 || beams.size > 0 || tremolos.ink.length > 0) {
            try {
                const drawable: CrossStaffCurve[] = [];
                for (const curve of curves) {
                    if ((curve.isTie || this.rules.RenderSlursAcrossStaves) && this.calculateCrossStaffCurve(curve, undefined)) {
                        drawable.push(curve);
                    }
                }
                for (const measure of measures) {
                    if (measure.crossStaffBeams?.length > 0) {
                        this.prepareCrossStaffBeams(measure);
                    }
                }
                clearance = CrossStaffExpressionClearance.build(drawable, beams, system.StaffLines, this.rules.SamplingUnit, unitInPixels,
                                                                VexFlowMusicSheetDrawer.barlinesBetweenStavesOf(system), tremolos);
                if (clearance.isEmpty) {
                    clearance = undefined;
                }
            } catch (ex) {
                log.warn("VexFlowMusicSheetDrawer.crossStaffClearanceOf", ex);
                clearance = undefined;
            }
        }
        this.crossStaffClearances.set(system, clearance);
        return clearance;
    }

    /** The barlines of the system drawn across the room between two staves of an instrument at the measures' ends
     *  ([x, from the upper staff's top line to the lower staff's bottom line]), for CrossStaffExpressionClearance; not the
     *  line at the system's start (Sibelius m1 "poco f" goes before the first beam a quarter space over it, as S.9336
     *  prints it). */
    private static barlinesBetweenStavesOf(system: MusicSystem): [number, number, number][] {
        const barlines: [number, number, number][] = [];
        const lines: StaffLine[] = system.StaffLines;
        for (let i: number = 0; i + 1 < lines.length; i++) {
            const upper: StaffLine = lines[i];
            const lower: StaffLine = lines[i + 1];
            if (upper.ParentStaff.ParentInstrument !== lower.ParentStaff.ParentInstrument) {
                continue;
            }
            const top: number = upper.PositionAndShape.AbsolutePosition.y;
            const bottom: number = lower.PositionAndShape.AbsolutePosition.y + lower.StaffHeight;
            for (const measure of upper.Measures) {
                const box: BoundingBox = measure.PositionAndShape;
                barlines.push([box.AbsolutePosition.x + box.BorderRight, top, bottom]);
            }
        }
        return barlines;
    }

    /** The box of the label as drawn (its move applied when decided). */
    private drawnBoxOf(label: GraphicalLabel): ClearanceBox {
        const box: any = label.PositionAndShape;
        const dy: number = this.crossStaffExpressionOffsets.get(label) ?? 0;
        const dx: number = this.crossStaffExpressionShifts.get(label) ?? 0;
        return new ClearanceBox(box.AbsolutePosition.x + box.BorderLeft + dx, box.AbsolutePosition.y + box.BorderTop + dy,
                                box.AbsolutePosition.x + box.BorderRight + dx,
                                box.AbsolutePosition.y + box.BorderBottom + dy);
    }

    private static boxOf(box: any): ClearanceBox {
        return new ClearanceBox(box.AbsolutePosition.x + box.BorderLeft, box.AbsolutePosition.y + box.BorderTop,
                                box.AbsolutePosition.x + box.BorderRight, box.AbsolutePosition.y + box.BorderBottom);
    }

    /** The label of a text expression the drawer clears of the cross-staff beams and curves (dynamics, verbal dynamics,
     *  words, tempo texts; not a text followed by dashes, whose dashes would stay behind), else undefined. */
    private static clearableLabelOf(e: AbstractGraphicalExpression): GraphicalLabel | undefined {
        let label: GraphicalLabel | undefined;
        if (e instanceof GraphicalInstantaneousDynamicExpression) {
            label = e.Label;
        } else if (e instanceof GraphicalInstantaneousTempoExpression) {
            label = e.GraphicalLabel;
        } else if (e instanceof GraphicalContinuousDynamicExpression) {
            label = e.IsVerbal ? e.Label : undefined;
        } else if (e instanceof GraphicalUnknownExpression) {
            label = e.Label;
        }
        if (!label || e.ParentStaffLine.ExpressionDashes.some(dashes => dashes.Expression === e.SourceExpression)) {
            return undefined;
        }
        return label;
    }

    /** The boxes in the system a moved text must not overlap: the other text expressions (as drawn), the wedges, lyrics,
     *  pedals and octave shifts. */
    private otherBoxesOf(system: MusicSystem, self: GraphicalLabel, alsoSelf?: GraphicalLabel,
                         selfWedge?: GraphicalContinuousDynamicExpression): ClearanceBox[] {
        const boxes: ClearanceBox[] = [];
        for (const staffLine of system.StaffLines) {
            const origin: PointF2D = staffLine.PositionAndShape.AbsolutePosition;
            for (const e of staffLine.AbstractExpressions) {
                if (e instanceof GraphicalContinuousDynamicExpression && !e.IsVerbal) {
                    if (e === selfWedge) {
                        continue;
                    }
                    // (as drawn; for a wedge, another one not decided yet at its place)
                    const dy: number = selfWedge ? this.crossStaffWedgeOffsets.get(e as VexFlowContinuousDynamicExpression) ?? 0 :
                        this.crossStaffWedgeOffsetOf(e as VexFlowContinuousDynamicExpression);
                    for (const l of e.Lines) {
                        boxes.push(new ClearanceBox(origin.x + Math.min(l.Start.x, l.End.x), origin.y + dy + Math.min(l.Start.y, l.End.y) - 0.05,
                                                    origin.x + Math.max(l.Start.x, l.End.x), origin.y + dy + Math.max(l.Start.y, l.End.y) + 0.05));
                    }
                    continue;
                }
                const label: GraphicalLabel = e instanceof GraphicalInstantaneousTempoExpression ? e.GraphicalLabel : e.Label;
                if (!label || label === self || label === alsoSelf || !label.Label?.text?.trim()) {
                    continue;
                }
                boxes.push(this.drawnBoxOf(label));
            }
            for (const measure of staffLine.Measures) {
                for (const staffEntry of measure.staffEntries) {
                    for (const lyric of staffEntry.LyricsEntries) {
                        boxes.push(VexFlowMusicSheetDrawer.boxOf(lyric.GraphicalLabel.PositionAndShape));
                    }
                }
            }
            for (const pedal of staffLine.Pedals ?? []) {
                boxes.push(VexFlowMusicSheetDrawer.boxOf(pedal.PositionAndShape));
            }
            for (const shift of staffLine.OctaveShifts ?? []) {
                boxes.push(VexFlowMusicSheetDrawer.boxOf(shift.PositionAndShape));
            }
        }
        return boxes;
    }

    /** The left of the measure the expression belongs to on staffLine (absolute units), when it is not the first measure
     *  of the line; else no bound (see CrossStaffExpressionClearance.offset()'s minLeft). Same as osmd-dart. */
    private measureStartOf(expression: AbstractGraphicalExpression, staffLine: StaffLine): number {
        const source: any = (expression as any).SourceExpression;
        const sourceMeasure: SourceMeasure = (expression as any).sourceMultiExpression?.SourceMeasureParent ??
            source?.parentMultiExpression?.SourceMeasureParent ??
            source?.ParentMultiExpression?.SourceMeasureParent ?? source?.ParentMultiTempoExpression?.SourceMeasureParent;
        if (!sourceMeasure) {
            return Number.NEGATIVE_INFINITY;
        }
        const measures: GraphicalMeasure[] = staffLine.Measures;
        for (let i: number = 1; i < measures.length; i++) {
            if (measures[i].parentSourceMeasure === sourceMeasure) {
                return measures[i].PositionAndShape.AbsolutePosition.x;
            }
        }
        return Number.NEGATIVE_INFINITY;
    }

    /** The dynamic that the expression is, or that it qualifies ("più" of "più f"), with the words qualifying it, else undefined. */
    private static qualifiedDynamicOf(expression: AbstractGraphicalExpression,
                                      label: GraphicalLabel): GraphicalInstantaneousDynamicExpression | undefined {
        if (expression instanceof GraphicalInstantaneousDynamicExpression) {
            return expression.QualifyingWords ? expression : undefined;
        }
        return expression.ParentStaffLine.AbstractExpressions.find(e =>
            e instanceof GraphicalInstantaneousDynamicExpression && e.QualifyingWords === label) as GraphicalInstantaneousDynamicExpression;
    }

    /** The vertical move this drawing gives the expression's label off the cross-staff beams and curves of its system
     *  (0: none); its sideways move is kept in crossStaffExpressionShifts. */
    private crossStaffOffsetOf(expression: AbstractGraphicalExpression, label: GraphicalLabel): number {
        const known: number | undefined = this.crossStaffExpressionOffsets.get(label);
        if (known !== undefined) {
            return known;
        }
        // Words qualifying a dynamic and the dynamic go by the first of them: the second one, measured with the first where it
        //   moved to, was clear there and stayed, the f of "poco f" on its o (Brahms, Sonata Op.120 No.2 II piano m1, m141).
        //   Same as osmd-dart.
        const together: GraphicalInstantaneousDynamicExpression | undefined =
            VexFlowMusicSheetDrawer.qualifiedDynamicOf(expression, label);
        const first: GraphicalLabel | undefined = together === expression ? together?.QualifyingWords : together?.Label;
        const firstDy: number | undefined = first && this.crossStaffExpressionOffsets.get(first);
        if (firstDy !== undefined) {
            const firstDx: number | undefined = this.crossStaffExpressionShifts.get(first);
            if (firstDx !== undefined) {
                this.crossStaffExpressionShifts.set(label, firstDx);
            }
            this.crossStaffExpressionOffsets.set(label, firstDy);
            return firstDy;
        }
        let dy: number = 0;
        if (this.rules.CrossStaffTextClearance && VexFlowMusicSheetDrawer.clearableLabelOf(expression) === label) {
            const staffLine: StaffLine = expression.ParentStaffLine;
            const system: MusicSystem = staffLine.ParentMusicSystem;
            const clearance: CrossStaffExpressionClearance | undefined = this.crossStaffClearanceOf(system);
            if (clearance) {
                let box: ClearanceBox = this.drawnBoxOf(label);
                if (expression instanceof GraphicalInstantaneousDynamicExpression) {
                    // its glyphs reach beyond the label's box
                    box = CrossStaffExpressionClearance.dynamicBox(box, label.Label.text);
                }
                // Words qualifying a dynamic and the dynamic move together: the f of "più f" went right and up off a slur alone,
                //   leaving "più" (Vitali, Chaconne, piano m187).
                const phrase: GraphicalInstantaneousDynamicExpression | undefined =
                    VexFlowMusicSheetDrawer.qualifiedDynamicOf(expression, label);
                let partner: GraphicalLabel | undefined;
                if (phrase) {
                    const isDynamic: boolean = phrase === expression;
                    partner = isDynamic ? phrase.QualifyingWords : phrase.Label;
                    let other: ClearanceBox = this.drawnBoxOf(partner);
                    if (!isDynamic) {
                        other = CrossStaffExpressionClearance.dynamicBox(other, partner.Label.text);
                    }
                    box = new ClearanceBox(Math.min(box.left, other.left), Math.min(box.top, other.top),
                                           Math.max(box.right, other.right), Math.max(box.bottom, other.bottom));
                }
                const below: boolean = (box.top + box.bottom) / 2 >
                    staffLine.PositionAndShape.AbsolutePosition.y + staffLine.StaffHeight / 2;
                // not into the neighbouring systems of the page (the first's top, the last's bottom: its own)
                const systems: MusicSystem[] = system.Parent.MusicSystems;
                const index: number = systems.indexOf(system);
                const own: BoundingBox = system.PositionAndShape;
                let ceiling: number = own.AbsolutePosition.y + own.BorderMarginTop;
                let floor: number = own.AbsolutePosition.y + own.BorderMarginBottom;
                if (index > 0) {
                    const previous: BoundingBox = systems[index - 1].PositionAndShape;
                    ceiling = previous.AbsolutePosition.y + previous.BorderMarginBottom + CrossStaffExpressionClearance.TextGap;
                }
                if (index >= 0 && index + 1 < systems.length) {
                    const next: BoundingBox = systems[index + 1].PositionAndShape;
                    floor = next.AbsolutePosition.y + next.BorderMarginTop - CrossStaffExpressionClearance.TextGap;
                }
                const move: { dx: number, dy: number } = clearance.offset(box, below, this.otherBoxesOf(system, label, partner),
                                                                          !!phrase || expression instanceof GraphicalInstantaneousDynamicExpression,
                                                                          ceiling, floor, this.measureStartOf(expression, staffLine));
                dy = move.dy;
                if (move.dx !== 0) {
                    this.crossStaffExpressionShifts.set(label, move.dx);
                }
            }
        }
        this.crossStaffExpressionOffsets.set(label, dy);
        return dy;
    }

    /** Draws the expression's label by draw(), moved off the cross-staff beams and curves when they lie over it
     *  (CrossStaffExpressionClearance); the label's layout position is kept. */
    private drawClearOfCrossStaff<T>(expression: AbstractGraphicalExpression, label: GraphicalLabel, draw: () => T): T {
        const dy: number = this.crossStaffOffsetOf(expression, label);
        const dx: number = this.crossStaffExpressionShifts.get(label) ?? 0;
        if (dy === 0 && dx === 0) {
            return draw();
        }
        const box: any = label.PositionAndShape;
        const saved: PointF2D = box.AbsolutePosition;
        box.AbsolutePosition = new PointF2D(saved.x + dx, saved.y + dy);
        try {
            return draw();
        } finally {
            box.AbsolutePosition = saved;
        }
    }

    /** A curve in absolute units: one Bézier segment as a slur is drawn (drawSlur(): its outer edge's control points 0.3
     *  out, a tie's 0.27 as VexFlow's StaveTie), out across the line from end to end (the curve between staves can be
     *  steep); several segments filled from their outline (CrossStaffCurve.outline()). */
    private drawCurve(curve: CrossStaffCurve): void {
        const thickness: number = curve.isTie ? 0.27 : 0.3;
        const startNote: VexFlowGraphicalNote = curve.startNote as VexFlowGraphicalNote;
        let node: Node;
        if (curve.segments.length === 1) {
            const points: PointF2D[] = curve.segments[0];
            const normal: PointF2D = curve.outerNormal();
            const pixels: PointF2D[] = points.map(point => this.applyScreenTransformation(point));
            points.forEach((point, i) => {
                const out: number = i === 0 || i === 3 ? 0.05 : thickness;
                pixels.push(this.applyScreenTransformation(new PointF2D(point.x + normal.x * out, point.y + normal.y * out)));
            });
            node = this.backend.renderCurve(pixels, !curve.isTie, startNote, curve.lineType, this.pixelsPerUnit());
        } else {
            const ctx: any = this.backend.getContext();
            const outline: PointF2D[] = curve.outline(thickness).map(point => this.applyScreenTransformation(point));
            node = ctx.openGroup("curve", !curve.isTie && startNote?.getSVGId ? `${startNote.getSVGId()}-slur` : undefined);
            if (curve.lineType) {
                // a dashed or dotted curve: each segment stroked along its middle (DashedCurve)
                for (const segment of curve.segments) {
                    DashedCurve.stroke(ctx, segment.map(point => this.applyScreenTransformation(point)), curve.lineType,
                                       this.pixelsPerUnit());
                }
                ctx.closeGroup();
                if (curve.graphicalSlur) {
                    curve.graphicalSlur.SVGElement = node;
                    this.addSVGClass(node, "osmd-slur");
                }
                curve.rendered = true;
                return;
            }
            ctx.beginPath();
            ctx.moveTo(outline[0].x, outline[0].y);
            for (const point of outline.slice(1)) {
                ctx.lineTo(point.x, point.y);
            }
            ctx.closePath();
            ctx.fill();
            ctx.closeGroup();
        }
        if (curve.graphicalSlur) {
            curve.graphicalSlur.SVGElement = node;
        }
        curve.rendered = true;
    }

    /** The cross-staff beams drawn in this drawing (drawSheet / drawSheetAsync). */
    private drawnCrossStaffBeams: Set<CrossStaffBeam> = new Set<CrossStaffBeam>();

    /** Formats the cross-staff beams of the measure before the first of their measures is drawn (a note's modifiers are
     *  placed from its extended stem as it is drawn): the other staves' measures get the stave position their own draw
     *  will give them, the notes' y values are refreshed against it, and the beam is post-formatted anew (the staves
     *  moved since the skyline pass). Same as osmd-dart. */
    private prepareCrossStaffBeams(measure: VexFlowMeasure): void {
        for (const beam of measure.crossStaffBeams) {
            if (this.drawnCrossStaffBeams.has(beam)) {
                continue;
            }
            for (const participant of beam.participants as VexFlowMeasure[]) {
                const position: PointF2D = participant.PositionAndShape.AbsolutePosition;
                participant.setAbsoluteCoordinates(position.x * unitInPixels, position.y * unitInPixels);
            }
            for (const note of (beam as any).notes as VF.StemmableNote[]) {
                if (note.getStave()) {
                    (note as any).setStave(note.getStave());
                }
            }
            const staves: any[] = (beam.participants as VexFlowMeasure[]).map(participant => participant.getVFStave());
            for (const note of (beam as any).notes as VF.StemmableNote[]) {
                for (const modifier of (note as any).getModifiers?.() ?? []) {
                    if (modifier instanceof VF.Articulation) {
                        (modifier as any).beamStaves = staves; // see VexFlowPatch articulation.js offLinesOfBeamStaves()
                    }
                }
            }
            (beam as any).postFormatted = false;
            beam.lowering = 0;
            try {
                beam.postFormat();
                this.lowerBeamUnderText(beam);
            } catch (ex) {
                log.warn("VexFlowMusicSheetDrawer.prepareCrossStaffBeams", ex);
            }
        }
    }

    /** How far (units) a cross-staff beam goes down for a text over it at most. */
    private static readonly beamLoweringMax: number = 2.5;

    /** Words under the upper staff over a cross-staff beam, with no room between that staff's notes and the beam: the beam goes
     *  down for them, as printed (Arends, Concertino op. 7, piano m268: "dim. rit." under the G4's stem, over the beam from the
     *  left hand's D4 up to the E4; in the app it lay on the beam and its stems). Words that have the room are only moved
     *  (crossStaffOffsetOf()). Not where the beam would come nearer than CrossStaffBeam.MinClearStem to a notehead. Same as osmd-dart. */
    private lowerBeamUnderText(beam: CrossStaffBeam): void {
        const anchors: number[] = this.rules.CrossStaffTextClearance ? beam.anchorStemsDown.map(x => x / unitInPixels) : [];
        const lines: StaffLine[] = (beam.participants as VexFlowMeasure[]).map(measure => measure.ParentStaffLine).filter(line => !!line);
        if (anchors.length === 0 || lines.length === 0) {
            return;
        }
        const staffLine: StaffLine = lines.reduce((a, b) => b.PositionAndShape.AbsolutePosition.y < a.PositionAndShape.AbsolutePosition.y ? b : a);
        const origin: PointF2D = staffLine.PositionAndShape.AbsolutePosition;
        const bottomLine: number[] = staffLine.NotesBottomLine;
        if (!bottomLine) {
            return;
        }
        const gap: number = CrossStaffExpressionClearance.Clearance + 0.05;
        const stems: number[] = ((beam as any).notes as VF.StemmableNote[]).map(note => note.getStemX() / unitInPixels);
        const topEdge: (from: number, to: number) => number = (from, to) =>
            Math.min(...[Math.max(from, stems[0]), Math.min(to, stems[stems.length - 1])]
                .map(x => (beam.topEdgeAt(x * unitInPixels) ?? Number.POSITIVE_INFINITY) / unitInPixels));
        let need: number = 0;
        const missing: (box: ClearanceBox) => number = box => {
            // the highest the text can go: under the notes, as far as it is moved
            let top: number = box.top - CrossStaffExpressionClearance.MaxMove;
            for (let x: number = box.left - CrossStaffExpressionClearance.NoteGap; x <= box.right + CrossStaffExpressionClearance.NoteGap;
                x += 1 / this.rules.SamplingUnit) {
                const i: number = Math.floor((x - origin.x) * this.rules.SamplingUnit);
                const at: number = origin.x + (i + 0.5) / this.rules.SamplingUnit;
                if (i >= 0 && i < bottomLine.length && !stems.some(stem => Math.abs(at - stem) <= CrossStaffExpressionClearance.StemReach)) {
                    top = Math.max(top, origin.y + bottomLine[i] + CrossStaffExpressionClearance.Clearance);
                }
            }
            // (and CrossStaffExpressionClearance.Step, by which it is moved, and the one more it is moved off a beam)
            return top + box.bottom - box.top + gap + 2 * CrossStaffExpressionClearance.Step - topEdge(box.left - gap, box.right + gap);
        };
        const boxes: ClearanceBox[] = [];
        for (const expression of staffLine.AbstractExpressions) {
            if (expression instanceof GraphicalInstantaneousDynamicExpression) {
                continue;
            }
            const label: GraphicalLabel | undefined = VexFlowMusicSheetDrawer.clearableLabelOf(expression);
            if (!label?.Label?.text?.trim()) {
                continue;
            }
            const box: ClearanceBox = VexFlowMusicSheetDrawer.boxOf(label.PositionAndShape);
            if (box.top < origin.y + staffLine.StaffHeight || box.right <= stems[0] || box.left >= stems[stems.length - 1] ||
                anchors.some(x => x > box.left - gap && x < box.right + gap)) {
                continue;
            }
            // (it lies on the beam or under it where it was placed; one over the beam stays, and so does the beam)
            if (box.bottom + gap > topEdge(box.left, box.right)) {
                boxes.push(box);
                need = Math.max(need, missing(box));
            }
        }
        if (need <= 0 || need > VexFlowMusicSheetDrawer.beamLoweringMax) {
            return;
        }
        const format: (lowering: number) => void = lowering => {
            beam.lowering = lowering * unitInPixels;
            (beam as any).postFormatted = false;
            beam.postFormat();
        };
        // (the beam's slope may change: once more by what is left)
        format(need);
        let left: number = Math.max(...boxes.map(missing));
        if (left > 0.01 && need + left <= VexFlowMusicSheetDrawer.beamLoweringMax) {
            format(need + left);
            left = Math.max(...boxes.map(missing));
        }
        if (left > 0.01) {
            format(0);
        }
    }

    /** Draws the cross-staff beams of the measure (stems and beam lines) after the first of their measures was drawn,
     *  once per drawing. */
    private drawCrossStaffBeams(measure: VexFlowMeasure): void {
        for (const beam of measure.crossStaffBeams) {
            if (this.drawnCrossStaffBeams.has(beam)) {
                continue;
            }
            this.drawnCrossStaffBeams.add(beam);
            const ctx: Vex.IRenderContext = this.backend.getContext();
            ctx.openGroup("beam");
            try {
                beam.setContext(ctx).draw();
            } catch (ex) {
                log.warn("VexFlowMusicSheetDrawer.drawCrossStaffBeams", ex);
            }
            ctx.closeGroup();
        }
    }

    protected drawMeasure(measure: VexFlowMeasure): void {
        if (!this.lazyDrawsObject(measure.PositionAndShape)) {
            return; // lazy horizontal: this measure is outside the batch's draw x-window
        }
        measure.setAbsoluteCoordinates(
            measure.PositionAndShape.AbsolutePosition.x * unitInPixels,
            measure.PositionAndShape.AbsolutePosition.y * unitInPixels
        );
        try {
            this.prepareCrossStaffBeams(measure);
            this.prepareCrossStaffTremoloStems(measure);
            this.prepareCrossStaffChordStems(measure);
            measure.draw(this.backend.getContext());
            this.drawCrossStaffBeams(measure);
            this.drawCrossStaffCurves(measure);
            // Vexflow errors can happen here. If we don't catch errors, rendering will stop after this measure.
        } catch (ex) {
            log.warn("VexFlowMusicSheetDrawer.drawMeasure", ex);
        }

        let newBuzzRollId: number = 0;
        // Draw the StaffEntries. Their labels (chord symbols, fingerings, lyrics) are drawn with the measure, also where
        //   they reach beyond its right edge: the lazy x-window gated the measure, and the next batch doesn't draw it again.
        const forceLabels: boolean = this.LazyForcePageLabels;
        this.LazyForcePageLabels = true;
        for (const staffEntry of measure.staffEntries) {
            this.drawStaffEntry(staffEntry);
            if (!measure.NotesAreAbbreviated) { // these notes aren't drawn either (EngravingRules.RenderMeasureRepeats)
                newBuzzRollId = this.drawBuzzRolls(staffEntry, newBuzzRollId);
            }
        }
        this.LazyForcePageLabels = forceLabels;
        if (!measure.NotesAreAbbreviated) {
            this.drawTremolosBetweenNotes(measure);
        }
    }

    protected drawBuzzRolls(staffEntry: GraphicalStaffEntry, newBuzzRollId): number {
        for (const gve of staffEntry.graphicalVoiceEntries) {
            for (const note of gve.notes) {
                // not for a note that isn't drawn: hidden (print-object="no") or of a hidden voice, see Note.isVisible()
                if (note.sourceNote.TremoloInfo?.tremoloUnmeasured && note.sourceNote.isVisible()) {
                    const thickness: number = this.rules.TremoloBuzzRollThickness;
                    const baseLength: number = 0.9;
                    const baseHeight: number = 0.5;

                    const vfNote: VexFlowGraphicalNote = note as VexFlowGraphicalNote;
                    const directionSign: number = vfNote.vfnote[0].getStemDirection(); // 1 or -1
                    // the stem's top end (an up stem's tip, a down stem's top notehead) and length, from VexFlow's stem data:
                    //   the same for both backends and in jsdom (browserless export), which has no getBBox() for the stem's SVG element
                    const stemHeight: number = vfNote.vfnote[0].getStemLength() / 10;
                    const stemTip: PointF2D = new PointF2D(
                        (vfNote.vfnote[0].getStem() as any).x_begin / 10,
                        (vfNote.vfnote[0].getStem() as any).y_top / 10,
                    );
                    if (directionSign === 1) {
                        stemTip.y -= stemHeight;
                    }
                    // this.DrawOverlayLine(stemTip, new PointF2D(stemTip.x + 5, stemTip.y), vfNote.ParentMusicPage); // debug

                    let startHeight: number = stemTip.y + stemHeight / 3;
                    if (vfNote.vfnote[0].getBeamCount() > 1) {
                        startHeight = stemTip.y + (stemHeight / 2);
                        if (directionSign === -1) {
                            // downwards stem, z paints in downwards direction, so we need to start further up
                            startHeight -= (baseHeight + 0.2);
                        }
                        // note that buzz rolls usually don't appear on notes smaller than 16ths, rather on longer ones
                    }

                    const buzzStartX: number = stemTip.x - 0.5; // top left start point
                    const buzzStartY: number = startHeight;
                    const pathPoints: PointF2D[] = [];
                    // movements to draw the "z" point by point: (drawing by numbers)
                    const movements: PointF2D[] = [
                        new PointF2D(0, -thickness), // down a bit
                        new PointF2D(baseLength-thickness, 0), // to the right
                        new PointF2D(-baseLength+thickness,-baseHeight), // down left (etc)
                        new PointF2D(0, -thickness),
                        new PointF2D(baseLength, 0),
                        new PointF2D(0, thickness),
                        new PointF2D(-baseLength+thickness, 0),
                        new PointF2D(baseLength-thickness, baseHeight),
                        new PointF2D(0, thickness),
                        new PointF2D(-baseLength, 0)
                    ];
                    let currentPoint: PointF2D = new PointF2D(buzzStartX, buzzStartY);
                    pathPoints.push(currentPoint);
                    for (const movement of movements) {
                        currentPoint = CollectionUtil.getLastElement(pathPoints);
                        pathPoints.push(new PointF2D(currentPoint.x + movement.x, currentPoint.y - movement.y));
                    }
                    const node: Node = this.DrawPath(pathPoints, vfNote.ParentMusicPage, true);
                    this.setSVGId(node, this.getMeasureElementSVGId("buzz", staffEntry.parentMeasure, newBuzzRollId));
                    this.addSVGClass(node, "osmd-tremolo"); // a buzz roll is an unmeasured tremolo (MusicXML)
                    newBuzzRollId++;
                }
            }
        }
        return newBuzzRollId;
    }

    /** Draws the strokes ("tremolo beams") of tremolos between two notes in this measure,
     *  e.g. two alternating half notes with 3 strokes between them, often seen in orchestral string parts.
     *  (Vexflow doesn't support these tremolos, so we draw them ourselves here.)
     *  Also updates the SkyLine/BottomLine where the strokes exceed it.
     *  Not where a note isn't drawn (see Note.isVisible()): the strokes are left out with it, like those of a single-note
     *  tremolo, which Vexflow draws in the style of its notehead (transparent then).
     */
    protected drawTremolosBetweenNotes(measure: VexFlowMeasure): void {
        if (measure.isTabMeasure) {
            return;
        }
        let strokeId: number = 0;
        for (const staffEntry of measure.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                for (const gNote of gve.notes) {
                    const tremolo: TremoloBetweenNotes = gNote.sourceNote.TremoloInfo?.tremoloBetweenNotes;
                    if (!tremolo || tremolo.stopNote !== gNote.sourceNote || !(tremolo.strokes > 0)) {
                        continue;
                        // only draw when reaching the stop note (second note): at this point, both notes have been drawn
                        //   and have their final positions, even if the start note is in a previously drawn measure.
                        //   (Between the staves of a system the strokes go where the layout reserved them, see
                        //   crossStaffTremoloBlock(), whichever of the two measures is drawn first.)
                    }
                    if (tremolo.startNote?.isVisible() === false || !gNote.sourceNote.isVisible()) {
                        continue; // a note isn't drawn: hidden (print-object="no") or of a hidden voice, see Note.isVisible()
                    }
                    try {
                        strokeId = this.drawTremoloBetweenTwoNotes(tremolo, gNote as VexFlowGraphicalNote, measure, strokeId);
                    } catch (ex) {
                        log.warn("VexFlowMusicSheetDrawer.drawTremolosBetweenNotes", ex);
                    }
                }
            }
        }
    }

    /** Whether the two notes of a TremoloBetweenNotes are in different stafflines of the same system (a tremolo between the hands
     *  of a piano score: MusicXML tremolo start and stop in different staves of the part). Same as osmd-dart. */
    public static tremoloAcrossStaves(tremolo: TremoloBetweenNotes, rules: EngravingRules): boolean {
        const startStaffLine: StaffLine = rules.GNote(tremolo.startNote)?.parentVoiceEntry?.parentStaffEntry?.parentMeasure?.ParentStaffLine;
        const stopStaffLine: StaffLine = tremolo.stopNote &&
            rules.GNote(tremolo.stopNote)?.parentVoiceEntry?.parentStaffEntry?.parentMeasure?.ParentStaffLine;
        return !!startStaffLine && !!stopStaffLine && startStaffLine !== stopStaffLine &&
            !!startStaffLine.ParentMusicSystem && startStaffLine.ParentMusicSystem === stopStaffLine.ParentMusicSystem;
    }

    /** The VexFlow pixels of a note to units in its staffline: x from the staffline's left, y from its staff's top line. The
     *  note's y values are taken again from where its stave is now (as drawing the voices does, Voice.draw() sets each note's
     *  stave), so it works before and after the staves are placed on the page. Same as osmd-dart. */
    public static staffLineNoteFrame(graphicalNote: VexFlowGraphicalNote): ITremoloNoteFrame {
        const measure: VexFlowMeasure = graphicalNote.parentVoiceEntry.parentStaffEntry.parentMeasure as VexFlowMeasure;
        const stave: VF.Stave = measure.getVFStave();
        const vfNote: VF.StemmableNote = graphicalNote.vfnote[0];
        if (vfNote.getStave() === stave) {
            vfNote.setStave(stave);
        }
        const left: number = measure.PositionAndShape.RelativePosition.x;
        const top: number = stave.getYForLine(0);
        return {
            x: (px: number): number => left + (px - stave.getX()) / unitInPixels,
            y: (px: number): number => (px - top) / unitInPixels
        };
    }

    /** The room between the upper staff's bottom line and the strokes of a tremolo between the staves, in staff spaces
     *  (crossStaffTremoloBlock()). */
    public static readonly CrossStaffTremoloStaffGap: number = 0.75;
    /** The least length of a stem from its farthest notehead to the strokes of a tremolo between the staves, in staff spaces. */
    public static readonly CrossStaffTremoloMinStem: number = 2.5;

    /**
     * Where the strokes of a tremolo between the staves of a system go (tremoloAcrossStaves()): like a beam between the two stems,
     * from one stem to the other, the stems lengthened to them (Sibelius, Violin Concerto III piano m261-264: a chord in the left
     * hand's staff, stem up, to one in the right hand's, stem down, two strokes under the right hand's staff; Vieuxtemps, Violin
     * Concerto No. 4 Op. 31 piano m86: D4 in the right hand's staff to F3 in the left hand's, both stems up, three strokes at the
     * right hand's stem tip). In units of the anchor staffline (x from its left, y from its staff's top line; frameOf() for each
     * note): with the stems towards each other (the upper staff's down, the lower staff's up) the strokes go under the upper staff,
     * leaving its note's stem at least a stem's usual length from its lowest notehead, and rise a slant towards the note in the
     * upper staff (anchor: the upper staffline); with both stems up they hang from the stem tip of the note in the upper staff
     * (anchor: its staffline), with both down they stand on the tip of the note in the lower staff. Undefined where the notes
     * have no stems, or stems turned away from each other. The layout reserves the strokes in the anchor staffline
     * (VexFlowMusicSheetCalculator.reserveTremolosBetweenNotes()), so that the expressions there make room for them; the drawing
     * lengthens the stems to them (prepareCrossStaffTremoloStems()) and draws them there. Same as osmd-dart.
     */
    public static crossStaffTremoloBlock(tremolo: TremoloBetweenNotes, rules: EngravingRules,
                                         frameOf: (gNote: VexFlowGraphicalNote) => ITremoloNoteFrame): ICrossStaffTremoloBlock {
        if (!tremolo?.stopNote || !VexFlowMusicSheetDrawer.tremoloAcrossStaves(tremolo, rules) ||
            tremolo.startNote.isRest() || tremolo.stopNote.isRest()) {
            return undefined;
        }
        const startGNote: VexFlowGraphicalNote = rules.GNote(tremolo.startNote) as VexFlowGraphicalNote;
        const stopGNote: VexFlowGraphicalNote = rules.GNote(tremolo.stopNote) as VexFlowGraphicalNote;
        if (!startGNote?.vfnote || !stopGNote?.vfnote) {
            return undefined;
        }
        const vfStart: any = startGNote.vfnote[0];
        const vfStop: any = stopGNote.vfnote[0];
        if (!(vfStart instanceof VF.StaveNote) || !(vfStop instanceof VF.StaveNote) || !vfStart.hasStem() || !vfStop.hasStem() ||
            !vfStart.getStem() || !vfStop.getStem()) {
            return undefined;
        }
        const startLine: StaffLine = startGNote.parentVoiceEntry.parentStaffEntry.parentMeasure.ParentStaffLine;
        const stopLine: StaffLine = stopGNote.parentVoiceEntry.parentStaffEntry.parentMeasure.ParentStaffLine;
        const lines: StaffLine[] = startLine.ParentMusicSystem.StaffLines;
        const startIsUpper: boolean = lines.indexOf(startLine) < lines.indexOf(stopLine);
        const upperGNote: VexFlowGraphicalNote = startIsUpper ? startGNote : stopGNote;
        const lowerGNote: VexFlowGraphicalNote = startIsUpper ? stopGNote : startGNote;
        const upper: any = upperGNote.vfnote[0];
        const lower: any = lowerGNote.vfnote[0];
        const height: number = tremolo.strokes * rules.TremoloBetweenNotesStrokeThickness +
            (tremolo.strokes - 1) * rules.TremoloBetweenNotesStrokeGap;
        const startX: number = frameOf(startGNote).x(vfStart.getStemX());
        const stopX: number = frameOf(stopGNote).x(vfStop.getStemX());
        let anchor: StaffLine;
        let upperEndTop: number;
        let lowerEndTop: number;
        if (upper.getStemDirection() === VF.Stem.DOWN && lower.getStemDirection() === VF.Stem.UP) {
            anchor = upperGNote.parentVoiceEntry.parentStaffEntry.parentMeasure.ParentStaffLine;
            const lowestNotehead: number = frameOf(upperGNote).y(Math.max(...upper.getYs()));
            upperEndTop = Math.max(anchor.StaffHeight + VexFlowMusicSheetDrawer.CrossStaffTremoloStaffGap,
                                   lowestNotehead + VexFlowMusicSheetDrawer.CrossStaffTremoloMinStem - height);
            lowerEndTop = upperEndTop + rules.TremoloBetweenNotesMaxSlant;
        } else if (upper.getStemDirection() === VF.Stem.UP && lower.getStemDirection() === VF.Stem.UP) {
            anchor = upperGNote.parentVoiceEntry.parentStaffEntry.parentMeasure.ParentStaffLine;
            upperEndTop = lowerEndTop = frameOf(upperGNote).y(upper.getStemExtents().topY);
        } else if (upper.getStemDirection() === VF.Stem.DOWN && lower.getStemDirection() === VF.Stem.DOWN) {
            anchor = lowerGNote.parentVoiceEntry.parentStaffEntry.parentMeasure.ParentStaffLine;
            upperEndTop = lowerEndTop = frameOf(lowerGNote).y(lower.getStemExtents().topY) - height;
        } else {
            return undefined; // the stems turned away from each other
        }
        return {
            anchorStaffLine: anchor,
            startX: startX,
            stopX: stopX,
            startTop: startIsUpper ? upperEndTop : lowerEndTop,
            stopTop: startIsUpper ? lowerEndTop : upperEndTop,
            totalStrokesHeight: height
        };
    }

    /** How far beside the stem of a tremolo between the staves a text expression is kept, in staff spaces
     *  (crossStaffTremoloInk()): the glyphs of a dynamic reach farther right of its box than CrossStaffExpressionClearance
     *  measures for them (Sibelius, Violin Concerto III piano m261 "mp": the p's bowl half a space past its box, on the left
     *  hand's chord's stem lengthened up to the strokes, at 1024 wide). */
    public static readonly CrossStaffTremoloStemReach: number = 0.5;

    /** The ink of the tremolos between the staves of these measures' system as drawn (crossStaffTremoloBlock()), in units on the
     *  page: their strokes and their two stems, from the noteheads to the strokes (the stems' x also for the clearance's
     *  StemReach), so that the text expressions between the staves move off them as off cross-staff beams (Sibelius, Violin
     *  Concerto III piano m261: "mp" under the right hand's staff on the left hand's chord's stem lengthened up to the strokes;
     *  the print has it left of the stem). Same as osmd-dart. */
    public static crossStaffTremoloInk(measures: VexFlowMeasure[], rules: EngravingRules): { ink: PointF2D[][], stems: number[] } {
        const ink: PointF2D[][] = [];
        const stems: number[] = [];
        for (const measure of measures) {
            for (const staffEntry of measure.staffEntries) {
                for (const gve of staffEntry.graphicalVoiceEntries) {
                    for (const gNote of gve.notes) {
                        const tremolo: TremoloBetweenNotes = gNote.sourceNote.TremoloInfo?.tremoloBetweenNotes;
                        if (!tremolo || tremolo.stopNote !== gNote.sourceNote || !(tremolo.strokes > 0)) {
                            continue;
                        }
                        const block: ICrossStaffTremoloBlock = VexFlowMusicSheetDrawer.crossStaffTremoloBlock(tremolo, rules,
                            VexFlowMusicSheetDrawer.staffLineNoteFrame);
                        if (!block) {
                            continue;
                        }
                        const anchor: PointF2D = block.anchorStaffLine.PositionAndShape.AbsolutePosition;
                        const height: number = block.totalStrokesHeight;
                        ink.push([new PointF2D(anchor.x + block.startX, anchor.y + block.startTop),
                                  new PointF2D(anchor.x + block.stopX, anchor.y + block.stopTop),
                                  new PointF2D(anchor.x + block.stopX, anchor.y + block.stopTop + height),
                                  new PointF2D(anchor.x + block.startX, anchor.y + block.startTop + height)]);
                        for (const [note, x, top] of [[tremolo.startNote, block.startX, block.startTop],
                                                      [tremolo.stopNote, block.stopX, block.stopTop]] as [Note, number, number][]) {
                            const vfNote: any = (rules.GNote(note) as VexFlowGraphicalNote).vfnote[0];
                            const base: number = vfNote.getStemExtents().baseY / unitInPixels;
                            const edge: number = anchor.y + (vfNote.getStemDirection() === VF.Stem.UP ? top : top + height);
                            const stemX: number = anchor.x + x;
                            stems.push(stemX);
                            const reach: number = VexFlowMusicSheetDrawer.CrossStaffTremoloStemReach;
                            ink.push([new PointF2D(stemX - reach, Math.min(base, edge)), new PointF2D(stemX + reach, Math.min(base, edge)),
                                      new PointF2D(stemX + reach, Math.max(base, edge)), new PointF2D(stemX - reach, Math.max(base, edge))]);
                        }
                    }
                }
            }
        }
        return { ink, stems };
    }

    /** The strokes of a crossStaffTremoloBlock() as ITremoloStrokes (their centre line), in its anchor staffline's units. */
    public static crossStaffTremoloStrokes(block: ICrossStaffTremoloBlock): ITremoloStrokes {
        const half: number = block.totalStrokesHeight / 2;
        return {startX: block.startX, stopX: block.stopX, startY: block.startTop + half, stopY: block.stopTop + half,
                totalStrokesHeight: block.totalStrokesHeight};
    }

    /** Lengthens (or shortens) the stems of this measure's notes in tremolos between the staves of their system to the strokes
     *  (crossStaffTremoloBlock()), before the measure draws its notes. Same as osmd-dart. */
    private prepareCrossStaffTremoloStems(measure: VexFlowMeasure): void {
        if (measure.isTabMeasure || measure.NotesAreAbbreviated) {
            return;
        }
        for (const staffEntry of measure.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                for (const gNote of gve.notes) {
                    const tremolo: TremoloBetweenNotes = gNote.sourceNote.TremoloInfo?.tremoloBetweenNotes;
                    if (!tremolo?.stopNote || !(tremolo.strokes > 0) ||
                        tremolo.startNote !== gNote.sourceNote && tremolo.stopNote !== gNote.sourceNote) {
                        continue;
                    }
                    try {
                        const block: ICrossStaffTremoloBlock = VexFlowMusicSheetDrawer.crossStaffTremoloBlock(tremolo, this.rules,
                            VexFlowMusicSheetDrawer.staffLineNoteFrame);
                        if (block) {
                            VexFlowMusicSheetDrawer.stemToCrossStaffTremoloBlock(gNote as VexFlowGraphicalNote, block,
                                                                                 tremolo.startNote === gNote.sourceNote);
                        }
                    } catch (ex) {
                        log.warn("VexFlowMusicSheetDrawer.prepareCrossStaffTremoloStems", ex);
                    }
                }
            }
        }
    }

    /** The two ends of the stem between the staves of a chord on several staves (CrossStaffChord), for its part other than the
     *  one at the stem's end: in units on the page, its x, the part's notehead nearest the other staff and the farthest notehead
     *  of the next part. Undefined if the voice entry is not such a part, or a staff of the chord isn't drawn in this system. */
    public static crossStaffChordStem(part: GraphicalVoiceEntry, rules: EngravingRules): { x: number, from: number, to: number } {
        const source: VoiceEntry = part.parentVoiceEntry;
        const next: VoiceEntry = CrossStaffChord.nextPart(source);
        if (!next) {
            return undefined;
        }
        const up: boolean = CrossStaffChord.stemDirection(source) === StemDirectionType.Up;
        const own: VexFlowGraphicalNote = rules.GNote(source.Notes[0]) as VexFlowGraphicalNote;
        const other: VexFlowGraphicalNote = rules.GNote(next.Notes[0]) as VexFlowGraphicalNote;
        const ownLine: StaffLine = own?.parentVoiceEntry?.parentStaffEntry?.parentMeasure?.ParentStaffLine;
        const otherLine: StaffLine = other?.parentVoiceEntry?.parentStaffEntry?.parentMeasure?.ParentStaffLine;
        const vfOwn: any = own?.vfnote?.[0];
        const vfOther: any = other?.vfnote?.[0];
        if (!ownLine || !otherLine || ownLine.ParentMusicSystem !== otherLine.ParentMusicSystem ||
            !(vfOwn instanceof VF.StaveNote) || !(vfOther instanceof VF.StaveNote)) {
            return undefined;
        }
        const ownFrame: ITremoloNoteFrame = VexFlowMusicSheetDrawer.staffLineNoteFrame(own);
        const otherFrame: ITremoloNoteFrame = VexFlowMusicSheetDrawer.staffLineNoteFrame(other);
        const ownYs: number[] = (vfOwn as any).getYs();
        const otherYs: number[] = (vfOther as any).getYs();
        const ownOrigin: PointF2D = ownLine.PositionAndShape.AbsolutePosition;
        return {
            x: ownOrigin.x + ownFrame.x((vfOwn as any).getStemX()),
            from: ownOrigin.y + ownFrame.y(up ? Math.min(...ownYs) : Math.max(...ownYs)),
            to: otherLine.PositionAndShape.AbsolutePosition.y + otherFrame.y(up ? Math.max(...otherYs) : Math.min(...otherYs))
        };
    }

    /** The ink of the stems between the staves of these measures' chords on several staves (crossStaffChordStem()), as
     *  crossStaffTremoloInk(). */
    public static crossStaffChordStemInk(measures: VexFlowMeasure[], rules: EngravingRules): { ink: PointF2D[][], stems: number[] } {
        const ink: PointF2D[][] = [];
        const stems: number[] = [];
        const reach: number = VexFlowMusicSheetDrawer.CrossStaffTremoloStemReach;
        for (const measure of measures) {
            for (const staffEntry of measure.staffEntries) {
                for (const gve of staffEntry.graphicalVoiceEntries) {
                    const stem: { x: number, from: number, to: number } = VexFlowMusicSheetDrawer.crossStaffChordStem(gve, rules);
                    if (!stem) {
                        continue;
                    }
                    stems.push(stem.x);
                    const top: number = Math.min(stem.from, stem.to);
                    const bottom: number = Math.max(stem.from, stem.to);
                    ink.push([new PointF2D(stem.x - reach, top), new PointF2D(stem.x + reach, top),
                              new PointF2D(stem.x + reach, bottom), new PointF2D(stem.x - reach, bottom)]);
                }
            }
        }
        return { ink, stems };
    }

    /** Lengthens the stems of this measure's parts of chords on several staves to the noteheads of the chord's next part
     *  (crossStaffChordStem()), before the measure draws its notes. Same as osmd-dart. */
    private prepareCrossStaffChordStems(measure: VexFlowMeasure): void {
        if (measure.isTabMeasure || measure.NotesAreAbbreviated) {
            return;
        }
        for (const staffEntry of measure.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                try {
                    const stem: { x: number, from: number, to: number } = VexFlowMusicSheetDrawer.crossStaffChordStem(gve, this.rules);
                    if (!stem) {
                        continue;
                    }
                    const vfNote: any = (gve.notes[0] as VexFlowGraphicalNote).vfnote[0];
                    const direction: number = stem.to < stem.from ? VF.Stem.UP : VF.Stem.DOWN;
                    if (vfNote.getStemDirection() !== direction) {
                        vfNote.setStemDirection(direction);
                    }
                    VexFlowMusicSheetDrawer.stemToPageY(gve.notes[0] as VexFlowGraphicalNote, stem.to);
                } catch (ex) {
                    log.warn("VexFlowMusicSheetDrawer.prepareCrossStaffChordStems", ex);
                }
            }
        }
    }

    /** Sets the stem of a note of a tremolo between the staves to end at the far edge of the strokes (the top edge for a stem up). */
    private static stemToCrossStaffTremoloBlock(gNote: VexFlowGraphicalNote, block: ICrossStaffTremoloBlock, isStart: boolean): void {
        const up: boolean = (gNote.vfnote[0] as any).getStemDirection() === VF.Stem.UP;
        const top: number = isStart ? block.startTop : block.stopTop;
        VexFlowMusicSheetDrawer.stemToPageY(gNote, (up ? top : top + block.totalStrokesHeight) +
            block.anchorStaffLine.PositionAndShape.AbsolutePosition.y);
    }

    /** Sets the stem of the note to end at pageY (units on the page). */
    private static stemToPageY(gNote: VexFlowGraphicalNote, pageY: number): void {
        const vfNote: any = gNote.vfnote[0];
        const ownLine: StaffLine = gNote.parentVoiceEntry.parentStaffEntry.parentMeasure.ParentStaffLine;
        const up: boolean = vfNote.getStemDirection() === VF.Stem.UP;
        const edge: number = pageY - ownLine.PositionAndShape.AbsolutePosition.y; // in the note's own staffline
        const tip: number = VexFlowMusicSheetDrawer.staffLineNoteFrame(gNote).y(vfNote.getStemExtents().topY);
        const lengthen: number = up ? tip - edge : edge - tip;
        if (Math.abs(lengthen) < 0.01) {
            return;
        }
        vfNote.setStemLength(vfNote.getStemLength() + lengthen * unitInPixels);
        vfNote.getStem()?.setExtension(vfNote.getStemExtension());
    }

    /** Draws the strokes between the two notes of a TremoloBetweenNotes (see drawTremolosBetweenNotes). */
    private drawTremoloBetweenTwoNotes(tremolo: TremoloBetweenNotes, stopGNote: VexFlowGraphicalNote,
                                       measure: VexFlowMeasure, strokeId: number): number {
        stopGNote.tremoloBetweenNotesSVGElements = [];
        // in units on the page: the notes are drawn at their final positions
        let strokes: ITremoloStrokes;
        const block: ICrossStaffTremoloBlock = VexFlowMusicSheetDrawer.crossStaffTremoloBlock(tremolo, this.rules,
            VexFlowMusicSheetDrawer.staffLineNoteFrame);
        if (block) {
            // between the staves of a system: where the layout reserved them, in the anchor staffline (to the page)
            const anchor: PointF2D = block.anchorStaffLine.PositionAndShape.AbsolutePosition;
            const inLine: ITremoloStrokes = VexFlowMusicSheetDrawer.crossStaffTremoloStrokes(block);
            strokes = {startX: inLine.startX + anchor.x, stopX: inLine.stopX + anchor.x, startY: inLine.startY + anchor.y,
                       stopY: inLine.stopY + anchor.y, totalStrokesHeight: inLine.totalStrokesHeight};
        } else {
            strokes = VexFlowMusicSheetDrawer.tremoloStrokesBetweenNotes(tremolo, stopGNote, measure.ParentStaffLine,
                this.rules, (): ITremoloNoteFrame => ({x: (px: number): number => px / unitInPixels, y: (px: number): number => px / unitInPixels}));
        }
        if (!strokes) {
            return strokeId;
        }
        const {startX, stopX, startY, stopY, totalStrokesHeight} = strokes;
        const strokeThickness: number = this.rules.TremoloBetweenNotesStrokeThickness;
        const strokePeriod: number = strokeThickness + this.rules.TremoloBetweenNotesStrokeGap;

        // draw the strokes as parallelograms (like beams), stacked vertically around the center line:
        const color: string = this.rules.DefaultColorMusic;
        for (let strokeIndex: number = 0; strokeIndex < tremolo.strokes; strokeIndex++) {
            const strokeStartTopY: number = startY - totalStrokesHeight / 2 + strokeIndex * strokePeriod;
            const strokeStopTopY: number = stopY - totalStrokesHeight / 2 + strokeIndex * strokePeriod;
            const strokePoints: PointF2D[] = [
                new PointF2D(startX, strokeStartTopY),
                new PointF2D(stopX, strokeStopTopY),
                new PointF2D(stopX, strokeStopTopY + strokeThickness),
                new PointF2D(startX, strokeStartTopY + strokeThickness),
                new PointF2D(startX, strokeStartTopY)
            ];
            const node: Node = this.DrawPath(strokePoints, stopGNote.ParentMusicPage, true, undefined, color);
            this.setSVGId(node, this.getMeasureElementSVGId("trem", measure, strokeId));
            this.addSVGClass(node, "osmd-tremolo");
            if (node) {
                stopGNote.tremoloBetweenNotesSVGElements.push(node);
            }
            strokeId++;
        }

        // update SkyLine/BottomLine with the outer edges of the strokes
        //   (calculated geometrically, much cheaper than re-doing the pixel-based skyline calculation;
        //   the layout reserved them already, see VexFlowMusicSheetCalculator.reserveTremolosBetweenNotes()):
        const staffLine: StaffLine = block ? block.anchorStaffLine : measure.ParentStaffLine;
        const staffLineAbsolute: PointF2D = staffLine.PositionAndShape.AbsolutePosition;
        VexFlowMusicSheetDrawer.mergeTremoloStrokesIntoSkyBottomLine(staffLine.SkyBottomLineCalculator, strokes,
                                                                    staffLineAbsolute.x, staffLineAbsolute.y);
        return strokeId;
    }

    /** Merges the outer edges of tremolo strokes (in units, offset by (offsetX, offsetY) from the staffline) into the sky line
     *  (their top edge) and the bottom line (their bottom edge) of a staffline. */
    public static mergeTremoloStrokesIntoSkyBottomLine(skyBottomLineCalculator: SkyBottomLineCalculator, strokes: ITremoloStrokes,
                                                       offsetX: number, offsetY: number): void {
        const {startX, stopX, startY, stopY, totalStrokesHeight} = strokes;
        skyBottomLineCalculator.mergeSkyLineWithLine(
            new PointF2D(startX - offsetX, startY - totalStrokesHeight / 2 - offsetY),
            new PointF2D(stopX - offsetX, stopY - totalStrokesHeight / 2 - offsetY));
        skyBottomLineCalculator.mergeBottomLineWithLine(
            new PointF2D(startX - offsetX, startY + totalStrokesHeight / 2 - offsetY),
            new PointF2D(stopX - offsetX, stopY + totalStrokesHeight / 2 - offsetY));
    }

    /** The least room over and under the strokes of a tremolo between two notes to an accidental that isn't beside them, in
     *  staff spaces (tremoloStrokesBetweenNotes(), VexFlowConverter.tremoloStrokesMeetAccidental()). */
    public static readonly TremoloAccidentalGapY: number = 0.1;

    /** The height (staff spaces) at the stem tips that the beams of `note`, a note of a tremolo between two notes, take, where the
     *  strokes can't go: a beam 0.5, each further one 0.75; 0 without a beam. The first of three strokes lay on the beam of two
     *  eighth notes (Sullivan, Princess Ida No. 10, piano m35). Same as osmd-dart. */
    public static tremoloBeamHeight(note: Note): number {
        const beams: number = note.NoteBeam ? Math.round(Math.log2(0.25 / note.TypeLength.RealValue)) : 0;
        return beams > 0 ? 0.75 * beams - 0.25 : 0;
    }

    /**
     * The centers of the strokes of a tremolo between two notes at its two notes, for notes with stems in the same direction: in
     * staff spaces towards the stem tips, as startTip and stopTip (the tips) and startEdge and stopEdge (the outer edges of the
     * noteheads nearest them, from which the free stems begin). height: of all strokes together; part: the strokes' length as a
     * part of the space between the stems. Used for the drawn notes (tremoloStrokesBetweenNotes()) and, to reserve room before
     * they are laid out, for the notes' lines (VexFlowConverter.tremoloStrokesMeetAccidental()). Same as osmd-dart.
     */
    public static tremoloStrokeHeights(startTip: number, stopTip: number, startEdge: number, stopEdge: number,
                                       height: number, part: number, rules: EngravingRules): [number, number] {
        const maxSlant: number = rules.TremoloBetweenNotesMaxSlant;
        const yPadding: number = rules.TremoloBetweenNotesYPadding;
        let startAnchor: number = (startTip + startEdge) / 2;
        let stopAnchor: number = (stopTip + stopEdge) / 2;
        // Stems of different lengths (VexFlowMeasure.alignTremoloPairStems() lengthens the shorter one to the line of the
        //   tips): the strokes lie in the middle of the stem region both stems share, parallel to the line of the tips,
        //   instead of each end in the middle of its own stem's region, which slanted them from the lower notehead up to the
        //   other stem (Mozart, Bassoon Concerto K.191 I, piano LH m1-4). With stems of the same length, it is the same place.
        const sharedFrom: number = Math.max(startEdge, stopEdge);
        const sharedTo: number = Math.min(startTip, stopTip);
        if (sharedTo - sharedFrom >= height + yPadding) {
            const tipSlant: number = Math.min(maxSlant, Math.max(-maxSlant, stopTip - startTip));
            startAnchor = (sharedFrom + sharedTo - tipSlant) / 2;
            stopAnchor = (sharedFrom + sharedTo + tipSlant) / 2;
        }
        // The slant is limited, and is the rise or fall from one anchor to the other: the strokes lie on that line, so a stroke
        //   shorter than the space between the anchors rises or falls only its part of it. The whole slant over the short,
        //   centred strokes between long notes stood them up steeply (Mozart, K.191 III piano RH m380: A4/C5 and E-flat4 dotted
        //   halves, one unit over about one unit of stroke; the print's strokes run along the line of the stem tips).
        const middle: number = (startAnchor + stopAnchor) / 2;
        const slant: number = part * Math.min(maxSlant, Math.max(-maxSlant, stopAnchor - startAnchor));
        const start: number = middle - slant / 2;
        const stop: number = middle + slant / 2;
        // The strokes keep their distance from the noteheads and don't go past the stem tips: they are moved, e.g. when the
        //   slant was limited above (for notes far apart), which takes them out of the middle of the stems' free regions.
        const minimumShift: number = Math.max(startEdge - start, stopEdge - stop) + yPadding + height / 2;
        const maximumShift: number = Math.min(startTip - start, stopTip - stop) - height / 2;
        const shift: number = minimumShift <= maximumShift
            ? Math.min(Math.max(0, minimumShift), maximumShift) // the smallest shift within both
            : (minimumShift + maximumShift) / 2; // not possible (e.g. very short stems): balance the violations
        return [start + shift, stop + shift];
    }

    /**
     * Where the strokes between the two notes of a TremoloBetweenNotes go: the line on which they are centered, from (startX, startY)
     * to (stopX, stopY), and their total height, in units of the frame of each note (frameOf(), from the notes' VexFlow pixels),
     * or undefined if they are not drawn. The drawing (drawTremoloBetweenTwoNotes(), on the page) and the layout
     * (VexFlowMusicSheetCalculator.reserveTremolosBetweenNotes(), in the staffline, before the expressions are placed) use the same
     * geometry. Same as osmd-dart.
     */
    public static tremoloStrokesBetweenNotes(tremolo: TremoloBetweenNotes, stopGNote: VexFlowGraphicalNote, staffLine: StaffLine,
                                             rules: EngravingRules, frameOf: (gNote: VexFlowGraphicalNote) => ITremoloNoteFrame
    ): ITremoloStrokes {
        if (tremolo.startNote.isRest() || tremolo.stopNote.isRest()) {
            return undefined; // a tremolo between a note and a rest is invalid
        }
        const startGNote: VexFlowGraphicalNote = rules.GNote(tremolo.startNote) as VexFlowGraphicalNote;
        if (!startGNote?.vfnote || !stopGNote.vfnote) {
            return undefined; // e.g. note not rendered (multiple rest measure)
        }
        if (startGNote.parentVoiceEntry.parentStaffEntry.parentMeasure.ParentStaffLine !== staffLine) {
            log.debug("VexFlowMusicSheetDrawer.drawTremoloBetweenTwoNotes: start and stop note are not in the same staffline " +
                "(e.g. tremolo across a system break), not drawing tremolo strokes.");
            return undefined;
        }
        const vfStartNote: VF.StemmableNote = startGNote.vfnote[0];
        const vfStopNote: VF.StemmableNote = stopGNote.vfnote[0];
        if (vfStartNote.getAttribute("type") === "GhostNote" || vfStopNote.getAttribute("type") === "GhostNote") {
            return undefined; // invisible notes (print-object="no")
        }
        const startFrame: ITremoloNoteFrame = frameOf(startGNote);
        const stopFrame: ITremoloNoteFrame = frameOf(stopGNote);

        // stroke dimensions (in units):
        const totalStrokesHeight: number = tremolo.strokes * rules.TremoloBetweenNotesStrokeThickness +
            (tremolo.strokes - 1) * rules.TremoloBetweenNotesStrokeGap;

        // calculate the anchor points of the line on which the strokes are centered (in units):
        let leftX: number;
        let rightX: number;
        // the centers of the strokes at both notes for strokes over a part of the space between the anchors:
        let heights: (part: number) => [number, number];
        // the ink of the second chord's accidentals, for strokes between stems:
        const accidentals: { left: number, top: number, bottom: number }[] = [];
        // the slurs between notes inside the two chords, for strokes between noteheads:
        let innerSlurs: ITremoloInnerSlur[] = [];
        const startNoteHasStem: boolean = (vfStartNote as any).hasStem?.() && !!vfStartNote.getStem();
        const stopNoteHasStem: boolean = (vfStopNote as any).hasStem?.() && !!vfStopNote.getStem();
        if (startNoteHasStem && stopNoteHasStem && vfStartNote.getStemDirection() === vfStopNote.getStemDirection()) {
            // anchor the strokes between the stems, in the middle of the "free" stem region between (inner) notehead and stem tip
            const direction: number = vfStartNote.getStemDirection(); // 1: up, -1: down
            leftX = startFrame.x(vfStartNote.getStemX());
            rightX = stopFrame.x(vfStopNote.getStemX());
            const startYs: number[] = vfStartNote.getYs();
            const stopYs: number[] = vfStopNote.getYs();
            // y of the notehead the free stem region begins at (for chords, the notehead closest to the stem tip):
            const startInnerNoteheadY: number = direction === 1 ? Math.min(...startYs) : Math.max(...startYs);
            const stopInnerNoteheadY: number = direction === 1 ? Math.min(...stopYs) : Math.max(...stopYs);
            // measure the free stem region from the notehead's outer edge (~0.5 units from its center),
            //   so that the strokes get equal visual clearance from notehead and stem tip:
            const noteheadEdgeOffset: number = direction * 0.5;
            const startTipY: number = startFrame.y(vfStartNote.getStemExtents().topY);
            const stopTipY: number = stopFrame.y(vfStopNote.getStemExtents().topY);
            const startNoteheadEdgeY: number = startFrame.y(startInnerNoteheadY) - noteheadEdgeOffset;
            const stopNoteheadEdgeY: number = stopFrame.y(stopInnerNoteheadY) - noteheadEdgeOffset;
            // (from here in units towards the stem tips)
            heights = (part: number): [number, number] => {
                const [start, stop]: [number, number] = VexFlowMusicSheetDrawer.tremoloStrokeHeights(
                    -direction * startTipY - VexFlowMusicSheetDrawer.tremoloBeamHeight(tremolo.startNote),
                    -direction * stopTipY - VexFlowMusicSheetDrawer.tremoloBeamHeight(tremolo.stopNote),
                    -direction * startNoteheadEdgeY, -direction * stopNoteheadEdgeY,
                    totalStrokesHeight, part, rules);
                return [-direction * start, -direction * stop];
            };
            if (vfStopNote instanceof VF.StaveNote) {
                for (let i: number = 0; i < stopYs.length; i++) {
                    for (const box of (VF.GraceNoteGroup as any).accidentalInk(vfStopNote, i)) {
                        accidentals.push({left: stopFrame.x(box.getX()), top: stopFrame.y(box.getY()), bottom: stopFrame.y(box.getY() + box.getH())});
                    }
                }
            }
        } else {
            // stemless notes (e.g. whole notes) or opposite stem directions: anchor the strokes between the noteheads
            const startBoundingBox: VF.BoundingBox = vfStartNote.getBoundingBox();
            const stopBoundingBox: VF.BoundingBox = vfStopNote.getBoundingBox();
            leftX = startFrame.x(startBoundingBox.getX() + startBoundingBox.getW());
            rightX = stopFrame.x(stopBoundingBox.getX()); // starts at the leftmost modifier, so the strokes also avoid e.g. accidentals
            const startNoteheadBounds: {y_top: number, y_bottom: number} = (vfStartNote as any).getNoteHeadBounds();
            const stopNoteheadBounds: {y_top: number, y_bottom: number} = (vfStopNote as any).getNoteHeadBounds();
            const startAnchorY: number = startFrame.y((startNoteheadBounds.y_top + startNoteheadBounds.y_bottom) / 2);
            const stopAnchorY: number = stopFrame.y((stopNoteheadBounds.y_top + stopNoteheadBounds.y_bottom) / 2);
            innerSlurs = VexFlowMusicSheetDrawer.tremoloInnerSlurs(tremolo, rules, startFrame, stopFrame);
            heights = (part: number): [number, number] => {
                const middle: number = (startAnchorY + stopAnchorY) / 2;
                const slant: number = part * Math.min(rules.TremoloBetweenNotesMaxSlant,
                    Math.max(-rules.TremoloBetweenNotesMaxSlant, stopAnchorY - startAnchorY));
                return [middle - slant / 2, middle + slant / 2];
            };
        }

        // horizontal start/end of the strokes (in units), centered between the stems (or noteheads):
        const availableSpace: number = rightX - leftX;
        let strokeLength: number = Math.min(
            availableSpace - 2 * rules.TremoloBetweenNotesXPadding,
            availableSpace * rules.TremoloBetweenNotesMaxLengthFactor);
        // between notes written as quarters or longer the strokes are short and centred, clear of the stems
        //   (TremoloBetweenNotesLongNoteStrokeFactor). Same as osmd-dart.
        const longNotes: boolean = tremolo.startNote.TypeLength.RealValue >= 0.25 && tremolo.stopNote.TypeLength.RealValue >= 0.25;
        if (longNotes) {
            strokeLength = Math.min(strokeLength, availableSpace * rules.TremoloBetweenNotesLongNoteStrokeFactor);
        }
        const minimumStrokeLength: number = 1.0;
        strokeLength = Math.max(strokeLength, Math.min(minimumStrokeLength, availableSpace - 0.2)); // tight layout: allow less padding
        if (strokeLength < 0.5) {
            log.debug("VexFlowMusicSheetDrawer.drawTremoloBetweenTwoNotes: not enough horizontal space to draw tremolo strokes.");
            return undefined;
        }
        const midpoint: number = (leftX + rightX) / 2;
        // An accidental of the second note or chord, whichever of its notes has it, that reaches the strokes' height: they end
        //   before it (Wieniawski Op.17, piano m125-141). One above or below them leaves them centred. As in osmd-dart.
        let accidentalLimit: number = Infinity;
        if (accidentals.length > 0) {
            const [startCenterY, stopCenterY]: [number, number] = heights(strokeLength / availableSpace);
            const half: number = totalStrokesHeight / 2 + VexFlowMusicSheetDrawer.TremoloAccidentalGapY;
            let edge: number = Infinity;
            for (const {left, top, bottom} of accidentals) {
                // (the strokes' center where they come to the accidental)
                const along: number = Math.min(1, Math.max(0, (left - midpoint) / strokeLength + 0.5));
                const centerY: number = startCenterY + (stopCenterY - startCenterY) * along;
                if (bottom > Math.min(centerY, stopCenterY) - half && top < Math.max(centerY, stopCenterY) + half) {
                    edge = Math.min(edge, left);
                }
            }
            if (edge - leftX >= 1.5) {
                accidentalLimit = edge - 0.35; // (0.22 was a pixel in the app: the strokes and the flat's stem ran together)
            }
        }
        // Shorten symmetrically before moving a minimum-length stroke off centre.
        strokeLength = Math.min(strokeLength, Math.max(minimumStrokeLength, 2 * (accidentalLimit - midpoint)));
        const xCenter: number = Math.min(midpoint, accidentalLimit - strokeLength / 2);
        const startX: number = xCenter - strokeLength / 2;
        const stopX: number = xCenter + strokeLength / 2;

        let [startY, stopY]: [number, number] = heights(availableSpace > 0 ? strokeLength / availableSpace : 1);
        for (const slur of innerSlurs) {
            // (y in the direction the slur curves away from)
            const down: number = slur.above ? 1 : -1;
            const slurY: (x: number) => number = x => slur.startY + (slur.stopY - slur.startY) * (x - leftX) / availableSpace;
            const edge: number = totalStrokesHeight / 2 + VexFlowMusicSheetDrawer.TremoloInnerSlurGap;
            const move: number = Math.max(0, (slurY(startX) - startY) * down + edge, (slurY(stopX) - stopY) * down + edge) * down;
            startY += move;
            stopY += move;
        }
        return {startX, stopX, startY, stopY, totalStrokesHeight};
    }

    /** The least room between a slur inside the chords of a tremolo and its strokes, in staff spaces (tremoloInnerSlurs()). */
    public static readonly TremoloInnerSlurGap: number = 0.3;

    /**
     * The slurs from a note of a tremolo's first chord to one of its second that don't leave from the chords' outer notes on
     * their side, with the y of their notes: two slurs one inside the other over a tremolo of thirds. The strokes, centred
     * between the chords, lay on the inner slur; they go to its other side, as printed (Herbert, Ah! Sweet Mystery of Life,
     * piano m29: D7 to F6 and B flat 6 to D6, the strokes under both slurs). Same as osmd-dart (_tremoloInnerSlurs()).
     */
    private static tremoloInnerSlurs(tremolo: TremoloBetweenNotes, rules: EngravingRules,
                                     startFrame: ITremoloNoteFrame, stopFrame: ITremoloNoteFrame): ITremoloInnerSlur[] {
        const result: ITremoloInnerSlur[] = [];
        const stopNotes: Note[] = tremolo.stopNote.ParentVoiceEntry.Notes;
        // the y of a chord's note, and whether another of its notes is on the side of the slur
        const place: (note: Note, frame: ITremoloNoteFrame, above: boolean) => { y: number, inner: boolean } = (note, frame, above) => {
            const vfnote: [VF.StemmableNote, number] = (rules.GNote(note) as VexFlowGraphicalNote)?.vfnote;
            const ys: number[] = vfnote?.[0].getYs();
            const y: number = ys?.[vfnote[1]];
            return y === undefined ? undefined : { y: frame.y(y), inner: ys.some(other => above ? other < y : other > y) };
        };
        for (const note of tremolo.startNote.ParentVoiceEntry.Notes) {
            for (const slur of note.NoteSlurs) {
                if (slur.StartNote !== note || !stopNotes.includes(slur.EndNote) ||
                    slur.PlacementXml !== PlacementEnum.Above && slur.PlacementXml !== PlacementEnum.Below) {
                    continue;
                }
                const above: boolean = slur.PlacementXml === PlacementEnum.Above;
                const start: { y: number, inner: boolean } = place(note, startFrame, above);
                const stop: { y: number, inner: boolean } = place(slur.EndNote, stopFrame, above);
                if (start?.inner && stop?.inner) {
                    result.push({ startY: start.y, stopY: stop.y, above });
                }
            }
        }
        return result;
    }

    /**
     * Gets the id of an SVG element that is drawn for a measure, but outside the measure's group (see
     * GraphicalMeasure.getSVGGElement()), unique in the sheet's drawing: "osmd-", the kind of element, the measure's index in
     * Sheet.SourceMeasures, "-", its staff's index in Sheet.Staves and "-" the element's number among those of its kind in the
     * measure, all counted from 0, the indices as in the measure's own id (see GraphicalMeasure.getSVGGElementId()):
     * "osmd-trem11-1-0" is the first tremolo stroke drawn with the 12th measure of the second staff.
     * @param kind "trem" for the strokes of a tremolo between two notes (drawn with the measure of the second note), "buzz" for
     *   a buzz roll
     * @param measure the measure the element is drawn with
     * @param numberInMeasure the element's number among those of its kind in the measure, from 0, in the order they are drawn
     */
    protected getMeasureElementSVGId(kind: string, measure: GraphicalMeasure, numberInMeasure: number): string {
        return `osmd-${kind}${measure.parentSourceMeasure?.measureListIndex}-${measure.ParentStaff.idInMusicSheet}-${numberInMeasure}`;
    }

    /**
     * Sets the id of the SVG group a drawn element was drawn into, e.g. "osmd-trem11-1-0" for a tremolo stroke drawn with
     * DrawPath(), which would add VexFlow's prefix (vf-) to an id given to it.
     * @param node the group, undefined if nothing was drawn, e.g. with the canvas backend
     * @param id the id, unique in the sheet's drawing
     */
    protected setSVGId(node: Node, id: string): void {
        (node as SVGGElement)?.setAttribute?.("id", id);
    }

    // private drawPixel(coord: PointF2D): void {
    //     coord = this.applyScreenTransformation(coord);
    //     const ctx: any = this.backend.getContext();
    //     const oldStyle: string = ctx.fillStyle;
    //     ctx.fillStyle = "#00FF00FF";
    //     ctx.fillRect( coord.x, coord.y, 2, 2 );
    //     ctx.fillStyle = oldStyle;
    // }

    /** Draws a line in the current backend. Only usable while pages are drawn sequentially, because backend reference is updated in that process.
     *  To add your own lines after rendering, use DrawOverlayLine.
     */
    protected drawLine(start: PointF2D, stop: PointF2D, color: string = "#000000FF", lineWidth: number = 0.2): Node {
        // TODO maybe the backend should be given as an argument here as well, otherwise this can't be used after rendering of multiple pages is done.
        start = this.applyScreenTransformation(start);
        stop = this.applyScreenTransformation(stop);
        /*if (!this.backend) {
            this.backend = this.backends[0];
        }*/
        return this.backend.renderLine(start, stop, color, lineWidth * unitInPixels);
    }

    /** Lets a user/developer draw an overlay line on the score. Use this instead of drawLine, which is for OSMD internally only.
     *  The MusicPage has to be specified, because each page and Vexflow backend has its own relative coordinates.
     *  (the AbsolutePosition of a GraphicalNote is relative to its backend)
     *  To get a MusicPage, use GraphicalNote.ParentMusicPage.
     */
    public DrawOverlayLine(start: PointF2D, stop: PointF2D, musicPage: GraphicalMusicPage,
                           color: string = "#FF0000FF", lineWidth: number = 0.2,
                           id?: string): Node {
        if (!musicPage.PageNumber || musicPage.PageNumber > this.backends.length || musicPage.PageNumber < 1) {
            console.log("VexFlowMusicSheetDrawer.drawOverlayLine: invalid page number / music page number doesn't correspond to an existing backend.");
            return;
        }
        const musicPageIndex: number = musicPage.PageNumber - 1;
        const backendToUse: VexFlowBackend = this.backends[musicPageIndex];

        start = this.applyScreenTransformation(start);
        stop = this.applyScreenTransformation(stop);
        if (!id) {
            id = `overlayLine ${start.x}/${start.y}`;
        }
        return backendToUse.renderLine(start, stop, color, lineWidth * unitInPixels, id);
    }

    public DrawPath(inputPoints: PointF2D[], musicPage: GraphicalMusicPage,
        fill: boolean = true, id?: string, color?: string): Node {
        const musicPageIndex: number = musicPage.PageNumber - 1;
        const backendToUse: VexFlowBackend = this.backends[musicPageIndex];

        const transformedPoints: PointF2D[] = [];
        for (const inputPoint of inputPoints) {
            transformedPoints.push(this.applyScreenTransformation(inputPoint));
        }
        return backendToUse.renderPath(transformedPoints, fill, id, color);
    }

    protected drawSkyLine(staffline: StaffLine): void {
        const startPosition: PointF2D = staffline.PositionAndShape.AbsolutePosition;
        const width: number = staffline.PositionAndShape.Size.width;
        this.drawSampledLine(staffline.SkyLine, startPosition, width);
    }

    protected drawBottomLine(staffline: StaffLine): void {
        const startPosition: PointF2D = new PointF2D(staffline.PositionAndShape.AbsolutePosition.x,
                                                     staffline.PositionAndShape.AbsolutePosition.y);
        const width: number = staffline.PositionAndShape.Size.width;
        this.drawSampledLine(staffline.BottomLine, startPosition, width, "#0000FFFF");
    }

    /**
     * Draw a line with a width and start point in a chosen color (used for skyline/bottom line debugging) from
     * a simple array
     * @param line numeric array. 0 marks the base line. Direction given by sign. Dimensions in units
     * @param startPosition Start position in units
     * @param width Max line width in units
     * @param color Color to paint in. Default is red
     */
    private drawSampledLine(line: number[], startPosition: PointF2D, width: number, color: string = "#FF0000FF"): void {
        const indices: number[] = [];
        let currentValue: number = 0;
        //Loops through bottom line, grabs all indices that don't equal the previously grabbed index
        //Starting with 0 (gets index of all line changes)
        for (let i: number = 0; i < line.length; i++) {
            if (line[i] !== currentValue) {
                indices.push(i);
                currentValue = line[i];
            }
        }

        const absolute: PointF2D = startPosition;
        if (indices.length > 0) {
            const samplingUnit: number = this.rules.SamplingUnit;

            let horizontalStart: PointF2D = new PointF2D(absolute.x, absolute.y);
            let horizontalEnd: PointF2D = new PointF2D(indices[0] / samplingUnit + absolute.x, absolute.y);
            this.drawLine(horizontalStart, horizontalEnd, color);

            let verticalStart: PointF2D;
            let verticalEnd: PointF2D;

            if (line[0] >= 0) {
                verticalStart = new PointF2D(indices[0] / samplingUnit + absolute.x, absolute.y);
                verticalEnd = new PointF2D(indices[0] / samplingUnit + absolute.x, absolute.y + line[indices[0]]);
                this.drawLine(verticalStart, verticalEnd, color);
            }

            for (let i: number = 1; i < indices.length; i++) {
                horizontalStart = new PointF2D(indices[i - 1] / samplingUnit + absolute.x, absolute.y + line[indices[i - 1]]);
                horizontalEnd = new PointF2D(indices[i] / samplingUnit + absolute.x, absolute.y + line[indices[i - 1]]);
                this.drawLine(horizontalStart, horizontalEnd, color);

                verticalStart = new PointF2D(indices[i] / samplingUnit + absolute.x, absolute.y + line[indices[i - 1]]);
                verticalEnd = new PointF2D(indices[i] / samplingUnit + absolute.x, absolute.y + line[indices[i]]);
                this.drawLine(verticalStart, verticalEnd, color);
            }

            if (indices[indices.length - 1] < line.length) {
                horizontalStart = new PointF2D(indices[indices.length - 1] / samplingUnit + absolute.x, absolute.y + line[indices[indices.length - 1]]);
                horizontalEnd = new PointF2D(absolute.x + width, absolute.y + line[indices[indices.length - 1]]);
                this.drawLine(horizontalStart, horizontalEnd, color);
            } else {
                horizontalStart = new PointF2D(indices[indices.length - 1] / samplingUnit + absolute.x, absolute.y);
                horizontalEnd = new PointF2D(absolute.x + width, absolute.y);
                this.drawLine(horizontalStart, horizontalEnd, color);
            }
        } else {
            // Flat line
            const start: PointF2D = new PointF2D(absolute.x, absolute.y);
            const end: PointF2D = new PointF2D(absolute.x + width, absolute.y);
            this.drawLine(start, end, color);
        }
    }

    /** The thumb position, harmonic or bow sign placed as a fingering label (VexFlowBowGlyph.signOfLabel()), drawn as its glyph at
     *  the label's place. */
    private drawFingeringSign(label: GraphicalLabel, sign: FingeringSignGlyph): void {
        const position: PointF2D = this.applyScreenTransformation(label.PositionAndShape.AbsolutePosition);
        // the label's anchor: the middle of its bottom above the notes (CenterBottom), of its top below them (CenterTop)
        const bottom: number = label.Label.textAlignment === TextAlignmentEnum.CenterTop ?
            position.y + this.calculatePixelDistance(sign.Height) : position.y;
        sign.draw(this.backend.getContext(), position.x, bottom);
    }

    private drawStaffEntry(staffEntry: GraphicalStaffEntry): void {
        if (staffEntry.FingeringEntries.length > 0) {
            for (const fingeringEntry of staffEntry.FingeringEntries) {
                const sign: FingeringSignGlyph = VexFlowBowGlyph.signOfLabel(fingeringEntry.Label.text);
                if (sign) {
                    this.drawFingeringSign(fingeringEntry, sign);
                    continue;
                }
                fingeringEntry.SVGNode = this.drawLabel(fingeringEntry, GraphicalLayers.Notes);
            }
        }
        // Draw ChordSymbols
        if (staffEntry.graphicalChordContainers !== undefined && staffEntry.graphicalChordContainers.length > 0) {
            for (const graphicalChordContainer of staffEntry.graphicalChordContainers) {
                const label: GraphicalLabel = graphicalChordContainer.GraphicalLabel;
                label.SVGNode = this.drawLabel(label, <number>GraphicalLayers.Notes);
                if (label instanceof GraphicalChordFrameLabel && this.isVisible(label.PositionAndShape)) {
                    this.drawChordFrame(label);
                }
            }
        }
        if (this.rules.RenderLyrics) {
            if (staffEntry.LyricsEntries.length > 0) {
                this.drawLyrics(staffEntry.LyricsEntries, <number>GraphicalLayers.Notes);
            }
        }
    }

    /**
     * Draws the fretboard diagram of a chord symbol, as printed in songs with ukulele chords (Donaldson, My Baby Just Cares
     * for Me; Romberg, Lover, Come Back to Me): the strings and frets, open at the bottom, a dot for each finger, an arc over
     * a barre, and nothing on an open string.
     */
    private drawChordFrame(label: GraphicalChordFrameLabel): void {
        const spacing: number = GraphicalChordFrameLabel.Spacing;
        const radius: number = GraphicalChordFrameLabel.DotRadius;
        const frame: ChordFrame = label.Frame;
        const at: PointF2D = label.PositionAndShape.AbsolutePosition;
        const left: number = at.x + label.GridLeft;
        const top: number = at.y + label.GridTop;
        const right: number = left + label.GridWidth;
        const color: string = label.ColorXML ?? this.rules.DefaultColorChordSymbol ?? "#000000";
        const xOf: (string: number) => number = string => left + (frame.Strings - string) * spacing;
        const yOf: (fret: number) => number = fret => top + (fret - frame.FirstFret + 0.5) * spacing;
        const line: (x1: number, y1: number, x2: number, y2: number) => void = (x1, y1, x2, y2) => {
            this.drawLine(new PointF2D(x1, y1), new PointF2D(x2, y2), color, 0.1);
        };

        for (let fret: number = 0; fret < frame.Frets; fret++) {
            line(left - 0.05, top + fret * spacing, right + 0.05, top + fret * spacing);
        }
        for (let i: number = 1; i <= frame.Strings; i++) {
            line(xOf(i), top, xOf(i), top + label.GridHeight);
        }
        for (const dot of frame.Dots) {
            const points: PointF2D[] = [];
            for (let i: number = 0; i < 24; i++) {
                points.push(new PointF2D(xOf(dot.string) + radius * Math.cos(i * Math.PI / 12), yOf(dot.fret) + radius * Math.sin(i * Math.PI / 12)));
            }
            this.backend.renderPath(this.applyScreenTransformations(points), true, undefined, color);
        }
        for (const muted of frame.MutedStrings) {
            const x: number = xOf(muted);
            const y: number = top - 0.5;
            line(x - 0.25, y - 0.25, x + 0.25, y + 0.25);
            line(x - 0.25, y + 0.25, x + 0.25, y - 0.25);
        }
        for (const barre of frame.Barres) {
            const x1: number = Math.min(xOf(barre.start), xOf(barre.stop));
            const x2: number = Math.max(xOf(barre.start), xOf(barre.stop));
            const y: number = yOf(barre.fret) - radius - 0.1;
            const dx: number = (x2 - x1) * 0.25;
            const rise: number = 0.5;
            this.backend.renderCurve(this.applyScreenTransformations([
                new PointF2D(x1, y), new PointF2D(x1 + dx, y - rise), new PointF2D(x2 - dx, y - rise), new PointF2D(x2, y),
                new PointF2D(x1, y - 0.03), new PointF2D(x1 + dx, y - rise - 0.13),
                new PointF2D(x2 - dx, y - rise - 0.13), new PointF2D(x2, y - 0.03)]));
        }
        if (frame.FirstFret > 1) {
            const height: number = GraphicalChordFrameLabel.FretNumberHeight;
            const heightInPixel: number = this.calculatePixelDistance(height);
            this.backend.renderText(heightInPixel, label.Label.fontStyle ?? this.rules.DefaultFontStyle, label.Label.font, `${frame.FirstFret}`,
                                    heightInPixel, this.applyScreenTransformation(
                                        new PointF2D(right + radius + 0.3, yOf(frame.FirstFret) - height * 0.65)),
                                    color, label.Label.fontFamily);
        }
    }

    /**
     * Draw all lyrics to the canvas
     * @param lyricEntries Array of lyric entries to be drawn
     * @param layer Number of the layer that the lyrics should be drawn in
     */
    private drawLyrics(lyricEntries: GraphicalLyricEntry[], layer: number): void {
        lyricEntries.forEach(lyricsEntry => {
            const label: GraphicalLabel = lyricsEntry.GraphicalLabel;
            label.Label.colorDefault = this.rules.DefaultColorLyrics;
            label.SVGNode = this.drawLabel(label, layer);
        });
    }

    protected drawInstrumentBrace(brace: GraphicalObject, system: MusicSystem): void {
        if (!this.lazyDrawsLeftEdgeOnce()) {
            return; // lazy horizontal: the brace is a once-only left-edge element, drawn with the first batch
        }
        const ctx: Vex.IRenderContext = this.backend.getContext();
        ctx.openGroup("brace");
        // Draw InstrumentBrackets at beginning of line
        const vexBrace: VexFlowInstrumentBrace = (brace as VexFlowInstrumentBrace);
        vexBrace.draw(ctx);
        ctx.closeGroup();
    }

    protected drawGroupBracket(bracket: GraphicalObject, system: MusicSystem): void {
        if (!this.lazyDrawsLeftEdgeOnce()) {
            return; // lazy horizontal: the group bracket is a once-only left-edge element (first batch only)
        }
        const ctx: Vex.IRenderContext = this.backend.getContext();
        ctx.openGroup("bracket");
        // Draw InstrumentBrackets at beginning of line
        const vexBrace: VexFlowInstrumentBracket = (bracket as VexFlowInstrumentBracket);
        vexBrace.draw(ctx);
        ctx.closeGroup();
    }

    /** Lazy horizontal rendering: whether a spanning element (octave shift, pedal, vibrato, hairpin) belongs
     *  in this batch's draw x-window. It is drawn in the batch where its END MEASURE's right edge first enters
     *  the frontier -- i.e. once its whole span is laid out and stable (same rule as the measure itself).
     *  Returns true when not lazy-horizontal, or when the end measure is unknown (don't suppress). */
    private lazyDrawsSpanToMeasure(endMeasure: GraphicalMeasure): boolean {
        if (this.LazyDrawFromXUnits === Number.NEGATIVE_INFINITY && this.LazyDrawToXUnits === Number.POSITIVE_INFINITY) {
            return true;
        }
        if (!endMeasure) {
            return true; // can't determine the span's end; don't suppress it
        }
        return this.lazyDrawsObject(endMeasure.PositionAndShape);
    }

    protected drawOctaveShifts(staffLine: StaffLine): void {
        for (const graphicalOctaveShift of staffLine.OctaveShifts) {
            if (graphicalOctaveShift) {
                if (!this.lazyDrawsSpanToMeasure(graphicalOctaveShift.endMeasure)) {
                    continue; // lazy horizontal: span not yet fully in the frontier
                }
                const vexFlowOctaveShift: VexFlowOctaveShift = graphicalOctaveShift as VexFlowOctaveShift;
                const ctx: Vex.IRenderContext = this.backend.getContext();
                const textBracket: VF.TextBracket = vexFlowOctaveShift.getTextBracket();
                if (this.rules.DefaultColorMusic) {
                    (textBracket as any).render_options.color = this.rules.DefaultColorMusic;
                }
                VexFlowConverter.setVexFlowTextFontFamily((textBracket as any).font, this.rules);
                textBracket.setContext(ctx);
                (textBracket as any).setAttribute("el", undefined);
                try {
                    textBracket.draw();
                } catch (ex) {
                    log.warn(ex);
                }
                graphicalOctaveShift.SVGElement = this.drawnSVGElement(textBracket);
            }
        }
    }

    /** The SVG element a VexFlow element was drawn as, which its draw() keeps as its attribute "el" (e.g. PedalMarking,
     *  TextBracket, VibratoBracket): undefined for one that drew nothing, and with the canvas backend. */
    private drawnSVGElement(vfElement: any): Node {
        const element: any = vfElement.getAttribute("el");
        return element?.nodeType ? element : undefined;
    }

    protected drawPedals(staffLine: StaffLine): void {
        for (const graphicalPedal of staffLine.Pedals) {
            if (graphicalPedal) {
                const vexFlowPedal: VexFlowPedal = graphicalPedal as VexFlowPedal;
                // the pedal's part on this staffline ends in its end measure, or at the end of the staffline if it goes on
                //   in a later system (the end measure of a part before is the pedal's own, in that system)
                const endMeasure: GraphicalMeasure = vexFlowPedal.endMeasure;
                const endMeasureOnStaffLine: GraphicalMeasure = !endMeasure || endMeasure.ParentStaffLine === staffLine
                    ? endMeasure : CollectionUtil.getLastElement(staffLine.Measures);
                if (!this.lazyDrawsSpanToMeasure(endMeasureOnStaffLine)) {
                    continue; // lazy horizontal: span not yet fully in the frontier
                }
                const ctx: Vex.IRenderContext = this.backend.getContext();
                const pedalMarking: Vex.Flow.PedalMarking = vexFlowPedal.getPedalMarking();
                (pedalMarking as any).render_options.color = this.rules.DefaultColorMusic;
                pedalMarking.setContext(ctx);
                (pedalMarking as any).setAttribute("el", undefined);
                pedalMarking.draw();
                graphicalPedal.SVGElement = this.drawnSVGElement(pedalMarking);
            }
        }
    }

    protected drawWavyLines(staffLine: StaffLine): void {
        for (const graphicalWavyLine of staffLine.WavyLines) {
            if (graphicalWavyLine) {
                const vexFlowVibratoBracket: VexFlowVibratoBracket = graphicalWavyLine as VexFlowVibratoBracket;
                const wavyEndMeasure: GraphicalMeasure = vexFlowVibratoBracket.endVfVoiceEntry?.parentStaffEntry?.parentMeasure;
                if (!this.lazyDrawsSpanToMeasure(wavyEndMeasure)) {
                    continue; // lazy horizontal: span not yet fully in the frontier
                }
                const ctx: Vex.IRenderContext = this.backend.getContext();
                const vfVibratoBracket: Vex.Flow.VibratoBracket = vexFlowVibratoBracket.getVibratoBracket();
                (vfVibratoBracket as any).setContext(ctx);
                (vfVibratoBracket as any).setAttribute("el", undefined);
                graphicalWavyLine.SVGElement = undefined;
                try {
                    vfVibratoBracket.draw();
                } catch (error) {
                    if (String(error).includes("NoTickContext")) {
                        continue;
                    }
                    throw error;
                }
                graphicalWavyLine.SVGElement = this.drawnSVGElement(vfVibratoBracket);
            }
        }
    }

    protected drawExpressions(staffline: StaffLine): void {
        // Draw all Expressions
        for (const abstractGraphicalExpression of staffline.AbstractExpressions) {
            // Draw InstantaneousDynamics
            if (abstractGraphicalExpression instanceof GraphicalInstantaneousDynamicExpression) {
                this.drawClearOfCrossStaff(abstractGraphicalExpression, abstractGraphicalExpression.Label,
                                           () => this.drawInstantaneousDynamic((abstractGraphicalExpression as VexFlowInstantaneousDynamicExpression)));
                // Draw InstantaneousTempo
            } else if (abstractGraphicalExpression instanceof GraphicalInstantaneousTempoExpression) {
                if (abstractGraphicalExpression.SourceExpression.parentMeasure?.MeasureNumber <= 1 &&
                    !this.rules.RenderFirstTempoExpression
                ) {
                    continue;
                }
                const label: GraphicalLabel = (abstractGraphicalExpression as GraphicalInstantaneousTempoExpression).GraphicalLabel;
                label.SVGNode = this.drawClearOfCrossStaff(abstractGraphicalExpression, label, () => this.drawLabel(label, GraphicalLayers.Notes));
                // Draw ContinuousDynamics
            } else if (abstractGraphicalExpression instanceof GraphicalContinuousDynamicExpression) {
                if (abstractGraphicalExpression.IsVerbal) {
                    this.drawClearOfCrossStaff(abstractGraphicalExpression, abstractGraphicalExpression.Label,
                                               () => this.drawContinuousDynamic((abstractGraphicalExpression as VexFlowContinuousDynamicExpression)));
                } else {
                    this.drawContinuousDynamic((abstractGraphicalExpression as VexFlowContinuousDynamicExpression));
                }
                // Draw ContinuousTempo
                // } else if (abstractGraphicalExpression instanceof GraphicalContinuousTempoExpression) {
                //     this.drawLabel((abstractGraphicalExpression as GraphicalContinuousTempoExpression).GraphicalLabel, GraphicalLayers.Notes);
                // // Draw Mood
                // } else if (abstractGraphicalExpression instanceof GraphicalMoodExpression) {
                //     GraphicalMoodExpression; graphicalMood = (GraphicalMoodExpression); abstractGraphicalExpression;
                //     drawLabel(graphicalMood.GetGraphicalLabel, <number>GraphicalLayers.Notes);
            // Draw Unknown
            } else if (abstractGraphicalExpression instanceof GraphicalUnknownExpression) {
                const label: GraphicalLabel = abstractGraphicalExpression.Label;
                label.SVGNode = this.drawClearOfCrossStaff(abstractGraphicalExpression, label, () => this.drawLabel(label, <number>GraphicalLayers.Notes));
            } else {
                log.warn("Unkown type of expression!");
            }
        }
    }

    protected drawExpressionDashes(staffLine: StaffLine): void {
        const staffLinePosition: PointF2D = staffLine.PositionAndShape.AbsolutePosition;
        for (const dashes of staffLine.ExpressionDashes) {
            // lazy horizontal: a line belongs to the batch that draws its right end
            if (!this.lazyDrawsAtX(staffLinePosition.x + dashes.End.x)) {
                continue;
            }
            const strokes: [PointF2D, PointF2D][] = dashes.calculateStrokes(this.rules).map(
                ([start, stop]: [PointF2D, PointF2D]): [PointF2D, PointF2D] => [
                    this.applyScreenTransformation(new PointF2D(staffLinePosition.x + start.x, staffLinePosition.y + start.y)),
                    this.applyScreenTransformation(new PointF2D(staffLinePosition.x + stop.x, staffLinePosition.y + stop.y))]);
            dashes.SVGElement = this.backend.renderStrokes(
                strokes, dashes.Color ?? this.rules.DefaultColorMusic ?? "#000000", dashes.Width * unitInPixels, "expression-dashes");
        }
    }

    protected drawInstantaneousDynamic(instantaneousDynamic: GraphicalInstantaneousDynamicExpression): void {
        const label: GraphicalLabel = (instantaneousDynamic as VexFlowInstantaneousDynamicExpression).Label;
        label.SVGNode = this.drawLabel(label, <number>GraphicalLayers.Notes);
    }

    /**
     * How far the wedge is drawn beyond the slurs' curves between the staves as drawn that cross it: under a curve below its
     * staff (over one above), CrossStaffCurve.wedgeClearance from it, short of the next staff's notes
     * (CrossStaffCurve.wedgeStaffClearance from its sky line; the layout moved the wedge beyond the curve as calculated with
     * the staves' preliminary distance, VexFlowMusicSheetCalculator.wedgeBeyondCrossStaffCurves(), and the staves moved
     * apart for it: the curve, from the other staff, moved with them). 0: none (Bowen, Viola Sonata No. 2 m141-142, the
     * crescendo under the slur from the left hand up to the right hand; user decision 2026-11-16). As in osmd-dart.
     */
    private crossStaffWedgeOffsetOf(wedge: VexFlowContinuousDynamicExpression): number {
        const known: number | undefined = this.crossStaffWedgeOffsets.get(wedge);
        if (known !== undefined) {
            return known;
        }
        let dy: number = 0;
        try {
            dy = this.crossStaffWedgeOffset(wedge);
            dy += this.wedgeOffsetOffBeams(wedge, dy);
        } catch (e) {
            console.warn("[OSMD] cross-staff wedge clearance failed", e);
        }
        this.crossStaffWedgeOffsets.set(wedge, dy);
        return dy;
    }

    /** The further move of the wedge, drawn dy from its place, off the cross-staff beams of its system
     *  (CrossStaffExpressionClearance.wedgeOffset()); its ends are kept in crossStaffWedgeEnds. As in osmd-dart. */
    private wedgeOffsetOffBeams(wedge: VexFlowContinuousDynamicExpression, dy: number): number {
        if (wedge.IsVerbal || wedge.Lines.length !== 2 || !this.rules.CrossStaffTextClearance) {
            return 0;
        }
        const [first, second] = wedge.Lines;
        const opensRight: boolean = (first.Start.x < first.End.x) === (Math.abs(first.Start.y - second.Start.y) < Math.abs(first.End.y - second.End.y));
        const system: MusicSystem = wedge.ParentStaffLine.ParentMusicSystem;
        const clearance: CrossStaffExpressionClearance | undefined = this.crossStaffClearanceOf(system);
        if (!clearance) {
            return 0;
        }
        const origin: PointF2D = wedge.ParentStaffLine.PositionAndShape.AbsolutePosition;
        const left: number = origin.x + Math.min(first.Start.x, first.End.x);
        const right: number = origin.x + Math.max(first.Start.x, first.End.x);
        const ys: number[] = wedge.Lines.flatMap(l => [l.Start.y, l.End.y]);
        const move: { dy: number, tipX: number, openX: number } | undefined = clearance.wedgeOffset(
            left, right, origin.y + dy + Math.min(...ys), origin.y + dy + Math.max(...ys), opensRight ? left : right,
            this.otherBoxesOf(system, undefined, undefined, wedge));
        if (!move) {
            return 0;
        }
        this.crossStaffWedgeEnds.set(wedge, move);
        return move.dy;
    }

    private crossStaffWedgeOffset(wedge: VexFlowContinuousDynamicExpression): number {
        if (wedge.IsVerbal || wedge.IsSplittedPart || wedge.Lines.length < 2 || !this.rules.RenderSlursAcrossStaves) {
            return 0;
        }
        const staffLine: StaffLine = wedge.ParentStaffLine;
        const lines: StaffLine[] = staffLine.ParentMusicSystem.StaffLines;
        const index: number = lines.indexOf(staffLine);
        if (index < 0) {
            return 0;
        }
        const below: boolean = wedge.ContinuousDynamic.Placement === PlacementEnum.Below;
        const neighbour: StaffLine = below ? lines[index + 1] : lines[index - 1];
        if (!neighbour) {
            return 0;
        }
        const curves: Set<CrossStaffCurve> = new Set<CrossStaffCurve>();
        for (const line of [staffLine, neighbour]) {
            for (const measure of line.Measures) {
                for (const curve of (measure as VexFlowMeasure).crossStaffCurves ?? []) {
                    if (!curve.isTie) {
                        curves.add(curve);
                    }
                }
            }
        }
        if (curves.size === 0) {
            return 0;
        }
        const origin: PointF2D = staffLine.PositionAndShape.AbsolutePosition;
        const xs: number[] = wedge.Lines.flatMap(l => [l.Start.x, l.End.x]);
        const ys: number[] = wedge.Lines.flatMap(l => [l.Start.y, l.End.y]);
        const left: number = origin.x + Math.min(...xs);
        const right: number = origin.x + Math.max(...xs);
        const top: number = origin.y + Math.min(...ys);
        const bottom: number = origin.y + Math.max(...ys);
        const samples: PointF2D[][] = [];
        for (const curve of curves) {
            if (this.calculateCrossStaffCurve(curve, undefined)) {
                samples.push(curve.sample());
            }
        }
        const move: number = CrossStaffCurve.wedgeMove(samples, left, right, top, bottom, below, origin.y,
                                                       this.rules.StaffHeight);
        if (move === 0) {
            return 0;
        }
        // short of the next staff's notes: a wedge that can't go beyond the curve there stays
        const neighbourOrigin: PointF2D = neighbour.PositionAndShape.AbsolutePosition;
        const calculator: any = neighbour.SkyBottomLineCalculator;
        const relLeft: number = left - neighbourOrigin.x;
        const relRight: number = right - neighbourOrigin.x;
        if (below) {
            const lowest: number = neighbourOrigin.y + Math.min(0, calculator.getSkyLineMinInRange(relLeft, relRight)) -
                CrossStaffCurve.wedgeStaffClearance;
            return bottom + move <= lowest + 1e-9 ? move : 0;
        }
        const highest: number = neighbourOrigin.y + Math.max(this.rules.StaffHeight, calculator.getBottomLineMaxInRange(relLeft, relRight)) +
            CrossStaffCurve.wedgeStaffClearance;
        return top + move >= highest - 1e-9 ? move : 0;
    }

    protected drawContinuousDynamic(graphicalExpression: VexFlowContinuousDynamicExpression): void {
        if (graphicalExpression.IsVerbal) {
            const label: GraphicalLabel = graphicalExpression.Label;
            label.SVGNode = this.drawLabel(label, <number>GraphicalLayers.Notes); // x-window gated inside drawLabel
        } else {
            if (!this.lazyDrawsSpanToMeasure(graphicalExpression.EndMeasure)) {
                return; // lazy horizontal: hairpin not yet fully in the frontier
            }
            const dy: number = this.crossStaffWedgeOffsetOf(graphicalExpression);
            const ends: { tipX: number, openX: number } | undefined = this.crossStaffWedgeEnds.get(graphicalExpression);
            for (const line of graphicalExpression.Lines) {
                const start: PointF2D = new PointF2D(graphicalExpression.ParentStaffLine.PositionAndShape.AbsolutePosition.x + line.Start.x,
                                                     graphicalExpression.ParentStaffLine.PositionAndShape.AbsolutePosition.y + line.Start.y + dy);
                const end: PointF2D = new PointF2D(graphicalExpression.ParentStaffLine.PositionAndShape.AbsolutePosition.x + line.End.x,
                                                   graphicalExpression.ParentStaffLine.PositionAndShape.AbsolutePosition.y + line.End.y + dy);
                if (ends) {
                    const [first, second] = graphicalExpression.Lines;
                    const opensRight: boolean = (first.Start.x < first.End.x) === (Math.abs(first.Start.y - second.Start.y) < Math.abs(first.End.y - second.End.y));
                    const tipFirst: boolean = opensRight === start.x < end.x;
                    start.x = tipFirst ? ends.tipX : ends.openX;
                    end.x = tipFirst ? ends.openX : ends.tipX;
                }
                const mask: number = graphicalExpression.wedgeBrackets;
                if (mask && line === graphicalExpression.Lines[0] && graphicalExpression.Lines.length === 2) {
                    const other: typeof line = graphicalExpression.Lines[1];
                    const mid: number = start.y + (other.Start.y - line.Start.y) / 2;
                    for (const sign of [-1, 1]) {
                        if (!(mask & (sign < 0 ? 1 : 2))) { continue; }
                        const x: number = sign < 0 ? Math.min(start.x, end.x) : Math.max(start.x, end.x);
                        const at: (v: number) => PointF2D = v => new PointF2D(x + sign * (0.64 - 0.37 * v * v), mid + v);
                        for (let i: number = -4; i < 4; i++) {
                            this.drawLine(at(i / 4), at((i + 1) / 4), line.colorHex ?? "#000000", 0.12);
                        }
                    }
                }
                const ink = this.rules.CrossStaffTextClearance && graphicalExpression.Lines.length === 2 ?
                    this.crossStaffClearances.get(graphicalExpression.ParentStaffLine.ParentMusicSystem) : undefined;
                for (const [a, b] of ink?.wedgeSpans(start, end) ?? [[start, end]]) {
                    line.SVGElement = this.drawLine(a, b, line.colorHex ?? "#000000", line.Width);
                    this.addSVGClass(line.SVGElement, "osmd-wedge");
                }
            }
        }
    }

    /** Draws a line of words in several fonts (GraphicalLabel.lineRuns()) on one baseline. */
    private renderTextRuns(runs: LabelLineRun[], height: number, font: Fonts, fontHeightInPixel: number, position: PointF2D, color: string,
                           fontFamily: string, language: string): Node {
        let node: Node;
        let x: number = position.x;
        for (const run of runs) {
            const runNode: Node = this.backend.renderText(height * run.scale, run.fontStyle, font, run.text, fontHeightInPixel,
                                                          new PointF2D(x, position.y), color, fontFamily, language);
            if (!node) {
                node = runNode;
            } else if (runNode) {
                node.appendChild(runNode);
            }
            x += this.calculatePixelDistance(run.width);
        }
        return node;
    }

    /**
     * Renders a Label to the screen (e.g. Title, composer..)
     * @param graphicalLabel holds the label string, the text height in units and the font parameters
     * @param layer is the current rendering layer. There are many layers on top of each other to which can be rendered. Not needed for now.
     * @param bitmapWidth Not needed for now.
     * @param bitmapHeight Not needed for now.
     * @param heightInPixel the height of the text in screen coordinates
     * @param screenPosition the position of the lower left corner of the text in screen coordinates
     */
    protected renderLabel(graphicalLabel: GraphicalLabel, layer: number, bitmapWidth: number,
                          bitmapHeight: number, fontHeightInPixel: number, screenPosition: PointF2D): Node {
        if (!graphicalLabel.Label.print) {
            return undefined;
        }
        const height: number = graphicalLabel.Label.fontHeight * unitInPixels;
        const { font } = graphicalLabel.Label;
        let color: string;
        if (this.rules.ColoringEnabled) {
            color = graphicalLabel.Label.colorDefault;
            if (graphicalLabel.ColorXML) {
                color = graphicalLabel.ColorXML;
            }
            if (!color) {
                color = this.rules.DefaultColorLabel;
            }
        }
        let { fontStyle, fontFamily } = graphicalLabel.Label;
        if (!fontStyle) {
            fontStyle = this.rules.DefaultFontStyle;
        }
        if (!fontFamily) {
            fontFamily = this.rules.DefaultFontFamily;
        }

        let node: Node;
        for (let i: number = 0; i < graphicalLabel.TextLines?.length; i++) {
            const currLine: {text: string, xOffset: number, width: number, runs?: LabelLineRun[]} = graphicalLabel.TextLines[i];
            const xOffsetInPixel: number = this.calculatePixelDistance(currLine.xOffset);
            const linePosition: PointF2D = new PointF2D(screenPosition.x + xOffsetInPixel, screenPosition.y);
            const figureStroke: string = graphicalLabel.FigureStrokes?.[i];
            // (the "+" of a raised figured bass figure is drawn as the cross on the number's arm, in the room of the "+")
            const lineText: string = figureStroke === "plus" && currLine.text.endsWith("+") ? currLine.text.slice(0, -1) : currLine.text;
            const newNode: Node = currLine.runs ?
                this.renderTextRuns(currLine.runs, height, font, fontHeightInPixel, linePosition, color,
                                    graphicalLabel.Label.fontFamily, graphicalLabel.Label.language) :
                VexFlowMusicSheetDrawer.hasNoteSymbol(lineText) ?
                this.renderTextWithNoteSymbols(height, fontStyle, font, lineText, fontHeightInPixel, linePosition, color,
                                               graphicalLabel.Label.fontFamily, graphicalLabel.Label.language) :
                this.backend.renderText(height, fontStyle, font, lineText, fontHeightInPixel, linePosition, color,
                                        graphicalLabel.Label.fontFamily, graphicalLabel.Label.language);
            if (!node) {
                node = newNode;
            } else {
                node.appendChild(newNode);
            }
            if (figureStroke) {
                // a figured bass figure with a stroke through its number (a raised 6: a 6 with a stroke through its top)
                //   or a cross on its arm (a raised 4 or 5)
                const strokes: [PointF2D, PointF2D][] = VexFlowMusicSheetDrawer.figureStrokeLines(
                    figureStroke, currLine.text, linePosition.x, linePosition.y + fontHeightInPixel, height,
                    (part: string) => this.textMeasurer.computeTextWidthToHeightRatio(part, font, fontStyle, fontFamily) * height);
                for (const stroke of strokes) {
                    const strokeNode: Node = this.backend.renderLine(
                        stroke[0], stroke[1], color ?? "#000000", height * VexFlowMusicSheetDrawer.figureStrokeWidth);
                    if (node && strokeNode) {
                        node.appendChild(strokeNode);
                    }
                }
            }
            screenPosition.y = screenPosition.y + fontHeightInPixel;
            if (graphicalLabel.TextLines.length > 1) {
                screenPosition.y += this.rules.SpacingBetweenTextLines;
            }
        }
        // <words enclosure="rectangle"> (or "square"): a box around the label (Dittersdorf, Double Bass Concerto "CADENZA",
        //   "Optional cut"), at its margins, which keep it clear of what is around. As osmd_dart.
        if (graphicalLabel.Enclosure === "rectangle" || graphicalLabel.Enclosure === "square") {
            const box: BoundingBox = graphicalLabel.PositionAndShape;
            const at: PointF2D = box.AbsolutePosition;
            const corners: PointF2D[] = this.applyScreenTransformations([
                new PointF2D(at.x + box.BorderMarginLeft, at.y + box.BorderMarginTop),
                new PointF2D(at.x + box.BorderMarginRight, at.y + box.BorderMarginTop),
                new PointF2D(at.x + box.BorderMarginRight, at.y + box.BorderMarginBottom),
                new PointF2D(at.x + box.BorderMarginLeft, at.y + box.BorderMarginBottom)]);
            for (let i: number = 0; i < 4; i++) {
                this.backend.renderLine(corners[i], corners[(i + 1) % 4], color ?? "#000000", 1);
            }
        }
        // a finger substitution ("1 2"): a small arc over the digits, from the middle of the first to the middle of the
        //   last, in the room the label's box has over its text (GraphicalLabel.ArcOverRoom). As osmd_dart.
        if (graphicalLabel.ArcOver) {
            const box: BoundingBox = graphicalLabel.PositionAndShape;
            const at: PointF2D = box.AbsolutePosition;
            const textTop: number = at.y + box.BorderTop + GraphicalLabel.ArcOverRoom;
            const width: number = box.BorderRight - box.BorderLeft;
            const digitHalf: number = width / (2 * Math.max(2, graphicalLabel.Label.text.replace(/\s/g, "").length + 1));
            const left: number = at.x + box.BorderLeft + digitHalf;
            const right: number = at.x + box.BorderRight - digitHalf;
            // (a text's box reaches over its digits by about a fifth of its height: the arc's ends come down to them)
            const endY: number = textTop + graphicalLabel.Label.fontHeight * 0.12;
            const rise: number = GraphicalLabel.ArcOverRoom * 0.85;
            const thickness: number = 0.1;
            const dx: number = (right - left) * 0.25;
            this.backend.renderCurve(this.applyScreenTransformations([
                new PointF2D(left, endY), new PointF2D(left + dx, endY - rise),
                new PointF2D(right - dx, endY - rise), new PointF2D(right, endY),
                new PointF2D(left, endY - 0.03), new PointF2D(left + dx, endY - rise - thickness),
                new PointF2D(right - dx, endY - rise - thickness), new PointF2D(right, endY - 0.03)]));
        }
        // font currently unused, replaced by fontFamily
        return node; // alternatively, return Node[] and refactor annotationElementMap to handle node array instead of single node
    }

    /** The width of the stroke through the number of a figured bass figure, in text heights. */
    public static readonly figureStrokeWidth: number = 0.065;

    /**
     * The strokes of a figured bass figure (GraphicalLabel.FigureStrokes): the two ends of each, none if the text has no
     * number. A stroke goes through the part of the number it is printed through: across the top of a 6 (the raised
     * sixth; down to the right, so that it crosses the stem of the 6 instead of lying along it), across the tail of a 9,
     * down through the bar of a 7; through the middle of other numbers. "plus" (a raised 4 or 5, the text ending in
     * "+", which is not drawn) is the cross printed on the number's arm: the bar of a 4 or the top of a 5 drawn on to
     * the right, crossed by a short stroke, in the room of the "+". Same as osmd-dart.
     * @param text the line of the figure, e.g. "6", "\u266F6" or "5+"
     * @param left where the text starts
     * @param baseline the baseline of the text
     * @param height the height of the text (its font size)
     * @param widthOf the width of a part of the text
     */
    public static figureStrokeLines(stroke: string, text: string, left: number, baseline: number, height: number,
                                    widthOf: (part: string) => number): [PointF2D, PointF2D][] {
        const number: RegExpExecArray = /\d+/.exec(text);
        if (!number) {
            return [];
        }
        const x: number = left + (number.index > 0 ? widthOf(text.substring(0, number.index)) : 0);
        const width: number = widthOf(number[0]);
        // (lining figures are about two thirds of the font size high)
        const digit: number = height * 0.66;
        if (stroke === "plus") {
            const right: number = x + width;
            const plusWidth: number = widthOf("+");
            const lastDigit: string = number[0].charAt(number[0].length - 1);
            // (the bar of a 4 is a quarter of its height up, the top of a 5 at its top)
            const y: number = baseline - (lastDigit === "4" ? 0.27 : 0.96) * digit;
            const crossX: number = right + 0.4 * plusWidth;
            return [
                [new PointF2D(right - 0.08 * width, y), new PointF2D(right + 0.8 * plusWidth, y)],
                [new PointF2D(crossX, y - 0.24 * digit), new PointF2D(crossX, y + 0.24 * digit)]];
        }
        // the ends of the stroke: across the width of the number from its left, up the height of a digit from the baseline
        let ends: [number, number, number, number];
        if (stroke === "slash") {
            ends = number[0] === "6" ? [0.0, 1.1, 1.1, 0.66] : [-0.15, 0.22, 1.15, 0.82];
        } else if (stroke === "back-slash") {
            ends = number[0] === "9" ? [-0.05, 0.36, 0.95, -0.1] : [-0.15, 0.82, 1.15, 0.22];
        } else if (stroke === "vertical") {
            ends = number[0] === "7" ? [0.3, 1.2, 0.3, 0.78] : [0.5, 1.2, 0.5, 0.78];
        } else {
            return [];
        }
        return [[new PointF2D(x + ends[0] * width, baseline - ends[1] * digit),
                 new PointF2D(x + ends[2] * width, baseline - ends[3] * digit)]];
    }

    /** The VexFlow durations of the notes of the Unicode Musical Symbols block (U+1D15D-U+1D164) that ExpressionReader gives
     *  the SMuFL note symbols between words (<symbol>metNoteHalfUp</symbol> etc.). Text fonts rarely have them: they were
     *  drawn as a missing-glyph box (Vieuxtemps, Op. 31 m562 "Tempo I.mo Metron:" and a dotted half note). */
    private static readonly noteSymbolDurations: Map<string, string> = new Map([
        ["\u{1D15D}", "w"], ["\u{1D15E}", "h"], ["\u{1D15F}", "q"], ["\u{1D160}", "8"],
        ["\u{1D161}", "16"], ["\u{1D162}", "32"], ["\u{1D163}", "64"], ["\u{1D164}", "128"],
    ]);

    private static hasNoteSymbol(text: string): boolean {
        return /[\u{1D15D}-\u{1D164}]/u.test(text);
    }

    /** Renders a line of text with note symbols (noteSymbolDurations) in it: the text around them as text, each note as the
     *  notation font draws a metronome mark's note (VexFlowPatch StaveTempo), in the room the layout measured for its character,
     *  so the label keeps its size. */
    private renderTextWithNoteSymbols(height: number, fontStyle: FontStyles, font: Fonts, text: string, fontHeightInPixel: number,
                                      position: PointF2D, color: string, fontFamily: string, language: string): Node {
        const width: (part: string) => number = (part: string) =>
            this.textMeasurer.computeTextWidthToHeightRatio(part, font, fontStyle, fontFamily) * height;
        let x: number = position.x;
        let node: Node;
        let run: string = "";
        const flush: () => void = () => {
            if (!run) {
                return;
            }
            // SVG drops a leading space: move past it instead
            const lead: string = run.match(/^\s*/)[0];
            x += lead ? width(lead) : 0;
            const shown: string = run.substring(lead.length);
            if (shown) {
                const newNode: Node = this.backend.renderText(height, fontStyle, font, shown, fontHeightInPixel, new PointF2D(x, position.y),
                                                              color, fontFamily, language);
                if (!node) {
                    node = newNode;
                } else {
                    node.appendChild(newNode);
                }
                x += width(shown);
            }
            run = "";
        };
        for (const character of Array.from(text)) {
            const duration: string = VexFlowMusicSheetDrawer.noteSymbolDurations.get(character);
            if (!duration) {
                run += character;
                continue;
            }
            flush();
            const room: number = width(character);
            this.renderTextNote(duration, x, room, position.y + fontHeightInPixel, fontHeightInPixel, color);
            x += room;
        }
        flush();
        return node;
    }

    /** A note of the notation font in a line of text, centred in the given room, its notehead on the baseline: as VexFlowPatch
     *  StaveTempo draws a metronome mark's note (notehead, stem, flag), sized for the text's height. */
    private renderTextNote(duration: string, x: number, room: number, baseline: number, fontHeightInPixel: number, color: string): void {
        const code: any = (VF as any).getGlyphProps(duration);
        if (!code) {
            return;
        }
        const ctx: any = this.backend.getContext();
        // StaveTempo's glyph_font_scale (30) for its 14 pt text
        const point: number = fontHeightInPixel * 30 / (14 * 4 / 3);
        const scale: number = point / 38;
        const headWidth: number = code.getWidth(point);
        let flagWidth: number = 0;
        if (code.flag) {
            flagWidth = 6 * scale;
        }
        const left: number = x + Math.max(0, (room - headWidth - flagWidth) / 2);
        ctx.save();
        if (color) {
            ctx.setFillStyle(color);
            ctx.setStrokeStyle(color);
        }
        (VF.Glyph as any).renderGlyph(ctx, left, baseline, point, code.code_head);
        if (code.stem) {
            const stemX: number = left + headWidth;
            const stemHeight: number = (30 + (code.beam_count ? 3 * (code.beam_count - 1) : 0)) * scale;
            ctx.fillRect(stemX - scale, baseline - stemHeight, scale, stemHeight);
            if (code.flag) {
                (VF.Glyph as any).renderGlyph(ctx, stemX, baseline - stemHeight, point, code.code_flag_upstem);
            }
        }
        ctx.restore();
    }

    /**
     * Renders a rectangle with the given style to the screen.
     * It is given in screen coordinates.
     * @param rectangle the rect in screen coordinates
     * @param layer is the current rendering layer. There are many layers on top of each other to which can be rendered. Not needed for now.
     * @param styleId the style id
     * @param alpha alpha value between 0 and 1
     */
    protected renderRectangle(rectangle: RectangleF2D, layer: number, styleId: number, colorHex: string, alpha: number): Node {
        return this.backend.renderRectangle(rectangle, styleId, colorHex, alpha);
    }

    /**
     * Converts a point from unit to pixel space.
     * @param point
     * @returns {PointF2D}
     */
    protected applyScreenTransformation(point: PointF2D): PointF2D {
        return new PointF2D(point.x * unitInPixels, point.y * unitInPixels);
    }

    /**
     * Converts a rectangle from unit to pixel space.
     * @param rectangle
     * @returns {RectangleF2D}
     */
    protected applyScreenTransformationForRect(rectangle: RectangleF2D): RectangleF2D {
        return new RectangleF2D(rectangle.x * unitInPixels, rectangle.y * unitInPixels, rectangle.width * unitInPixels, rectangle.height * unitInPixels);
    }
}
