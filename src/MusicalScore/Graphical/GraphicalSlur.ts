
import { PointF2D } from "../../Common/DataObjects/PointF2D";
import { GraphicalNote } from "./GraphicalNote";
import { GraphicalCurve } from "./GraphicalCurve";
import { Slur } from "../VoiceData/Expressions/ContinuousExpressions/Slur";
import { PlacementEnum } from "../VoiceData/Expressions/AbstractExpression";
import { Articulation } from "../VoiceData/Articulation";
import { EngravingRules } from "./EngravingRules";
import { StaffLine } from "./StaffLine";
import { SkyBottomLineCalculator } from "./SkyBottomLineCalculator";
import { Matrix2D } from "../../Common/DataObjects/Matrix2D";
import { LinkedVoice } from "../VoiceData/LinkedVoice";
import { GraphicalVoiceEntry } from "./GraphicalVoiceEntry";
import { GraphicalStaffEntry } from "./GraphicalStaffEntry";
import { GraphicalMeasure } from "./GraphicalMeasure";
import { BoundingBox } from "./BoundingBox";
import { Fraction } from "../../Common/DataObjects/Fraction";
import { ArticulationEnum, StemDirectionType, VoiceEntry } from "../VoiceData/VoiceEntry";
import { VexFlowGraphicalNote, VexFlowMeasure, VexFlowVoiceEntry } from "./VexFlow";
import { VexFlowBowGlyph } from "./VexFlow/VexFlowBowGlyph";
import { VexFlowConverter } from "./VexFlow/VexFlowConverter";
import { CrossStaffCurve } from "./VexFlow/CrossStaffCurve";
import { GraphicalLabel } from "./GraphicalLabel";
import { MusicSystem } from "./MusicSystem";
import { unitInPixels } from "./VexFlow/VexFlowMusicSheetDrawer";
import { Note } from "../VoiceData/Note";
import { NoteHeadShape } from "../VoiceData/Notehead";
import { Pitch } from "../../Common/DataObjects/Pitch";
import { Tie } from "../VoiceData/Tie";
import { Staff } from "../VoiceData/Staff";
import { Voice } from "../VoiceData/Voice";
import Vex from "vexflow";
import VF = Vex.Flow;

/** A voice entry's box relative to the staff line (see GraphicalSlur.betweenVoices()). */
type VoiceEntryBox = { left: number, right: number, top: number, bottom: number, first: boolean, last: boolean, rest: boolean };
/** The slur's own voice's entries and the other voices' entries on the staff under a slur between voices. */
type BetweenVoices = { own: VoiceEntryBox[], others: VoiceEntryBox[] };
/** An articulation or an ornament of a slur's start or end note, relative to the staff line: its left and right, and its near and
 *  far edges as distances outward from the staff on the slur's side (see GraphicalSlur.getOutwardExtent()). */
interface ArticulationExtent {
    left: number;
    right: number;
    near: number;
    far: number;
    /** Whether it goes inside the slur also at the slur's start or end note (see GraphicalSlur.getYPastArticulations()). */
    inside: boolean;
}

/** An articulation or an ornament that GraphicalSlur.getYPastArticulations() left outside the slur, at its start or end note. */
interface ArticulationOutside extends ArticulationExtent {
    isStart: boolean;
    /** The Vexflow articulation or ornament, moved beyond the slur by GraphicalSlur.placeArticulationsOutside(). */
    articulation: any;
    /** Its extent as Vexflow draws it now, e.g. after moving it. */
    measure: () => ArticulationExtent;
}

/** While GraphicalSlur.calculateCurve() calculates the curve again past the fingerings of its start and end notes it ran into
 *  (see GraphicalSlur.retryPastEndFingerings()): those fingerings, how far out the curve got before (see
 *  GraphicalSlur.placePastEndFingerings()), and whether it then went beside them (see GraphicalSlur.retryPastBesideFingerings()):
 *  notBeside is undefined while it may, true while the curve is calculated past them after it ran into what is at its ends beside
 *  them (besideDepth: how far), and false when it went beside them again, as it ran in about as deep past them. */
interface FingeringsRunInto {
    start: EndExtent[];
    end: EndExtent[];
    furthestOut: number;
    besideDepth?: number;
    notBeside?: boolean;
    /** Whether the start and the end went beside them. */
    besideStart?: boolean;
    besideEnd?: boolean;
}

/** A fingering, or another voice's rest (see GraphicalSlur.getRestsBeyondEnd()), of a slur's start or end note, relative to the
 *  staff line: its left and right, its near and far edges as distances outward from the staff on the slur's side (see
 *  GraphicalSlur.getOutwardExtent()), and its box. */
type EndExtent = Pick<ArticulationExtent, "left" | "right" | "near" | "far"> & { box: BoundingBox };

/** The other voices' rests a slur goes under (see GraphicalSlur.restsOverSlur()), and the voice entries of its own notes,
 *  relative to the staff line. */
type RestsOverSlur = { entries: Set<GraphicalVoiceEntry>, rests: { left: number, right: number, edge: number }[], own: VoiceEntryBox[] };

/** An accidental of the chord a slur ends at, relative to the staff line: its left and right, and its far edge as a distance
 *  outward from the staff on the slur's side (see GraphicalSlur.getEndAccidentals()). */
type AccidentalExtent = Pick<ArticulationExtent, "left" | "right" | "far">;

/** While GraphicalSlur.calculateCurve() calculates the curve again with its end further out, past the accidentals of its end note
 *  it ran into (see GraphicalSlur.retryPastEndAccidentals()): those accidentals, how much further out, how many times it went
 *  further, and whether clearObstacles() keeps the curve clear of them, the end being as far out as it goes. */
interface EndPastAccidentals {
    accidentals: AccidentalExtent[];
    shift: number;
    tries: number;
    clearing: boolean;
}

/** A label stacked on the articulations left outside a slur at its start or end note, a fingering or a measure number, which
 *  moves along with them (see GraphicalSlur.placeArticulationsOutside()). */
/** While GraphicalSlur.calculateCurve() calculates the curve again over the measure numbers it ran into, see
 *  GraphicalSlur.retryPastMeasureNumbers(). */
interface PastMeasureNumbers {
    /** The boxes of the numbers it goes over. */
    clearing: BoundingBox[];
    /** The boxes of the numbers it couldn't get over after all: it ignores them, as before. */
    givenUp: BoundingBox[];
}

interface LabelOutside {
    box: BoundingBox;
    isStart: boolean;
    /** Its left and right, relative to the staffline (the box of a measure number is relative to the music system in x, see
     *  MusicSheetCalculator.calculateSingleMeasureNumberPlacement()). */
    left: number;
    right: number;
    /** Whether it is a fingering, not a measure number. */
    isFingering: boolean;
}

export class GraphicalSlur extends GraphicalCurve {
    // private intersection: PointF2D;

    constructor(slur: Slur, rules: EngravingRules) {
        super();
        this.slur = slur;
        this.rules = rules;
    }

    public slur: Slur;
    public staffEntries: GraphicalStaffEntry[] = [];
    public placement: PlacementEnum;
    public graceStart: boolean;
    public graceEnd: boolean;
    /** A piece of a slur between the two staves of an instrument that is drawn as two pieces, one on each staff
     *  (see VexFlowMusicSheetCalculator.crossStaffSlurIsSplit()): its start piece ends at the end of the start note's
     *  measure, its end piece starts at the start of the following measure, instead of at the staff line's ends. */
    public isCrossStaffPiece: boolean = false;
    /** The first piece of a slur between staves going on in the next system, drawn as one curve between the staves to the end
     *  of its system (VexFlowMusicSheetCalculator.crossStaffFirstPiece()): beyond its slur's end note. */
    public toSystemEnd: boolean = false;
    /** The last piece of a slur between staves coming from the system before, drawn as one curve between the staves from the
     *  start of its system (VexFlowMusicSheetCalculator.crossStaffLastPiece()): before its slur's start note. */
    public fromSystemStart: boolean = false;
    /** Whether a cross-staff piece on the end note's staff starts over (under) the start note on the other staff
     *  (VexFlowMusicSheetCalculator.slurStartsAtOtherStaffsBeam()). */
    public fromStartNote: boolean = false;
    /** The side of a cross-staff piece (isCrossStaffPiece) on the end note's staff of a slur that runs between the
     *  staves (the side facing the start staff: CrossStaffCurve.runsBetweenStaves(), Bellini Torna vezzosa Fillide
     *  m2-5 on the web), before the XML's placement. Undefined otherwise. */
    public pieceSide: PlacementEnum | undefined;
    /** The one curve of a slur between two staves of one system (drawn by the drawer with its measures, not with this
     *  slur's staff line). */
    public crossStaffCurve: CrossStaffCurve;
    /** A piece of a slur into a second ending, split where the endings part (see
     *  VexFlowMusicSheetCalculator.splitSlursIntoVoltas()): the end without its note is at its measure's barline. */
    public isVoltaPiece: boolean = false;
    private rules: EngravingRules;
    public SVGElement: Node;
    /** While calculateCurve() calculates the curve again past the fingerings of its start and end notes it ran into, see
     *  FingeringsRunInto. */
    private fingeringsRunInto: FingeringsRunInto;
    /** The far corners of the articulations of the start and end notes the slur clears, for clearObstacles(), see getYPastArticulations(),
     *  and, half SlurNoteHeadYOffset further in, of the accidentals of its end note once its end is as far out past them as it goes,
     *  see retryPastEndAccidentals(). */
    private articulationCorners: PointF2D[] = [];
    /** The articulations of the start and end notes that getYPastArticulations() left outside the slur, from the note outward,
     *  see placeArticulationsOutside(). */
    private articulationsOutside: ArticulationOutside[] = [];
    /** The fingerings and measure numbers stacked on the articulations left outside the slur, see placeArticulationsOutside(). */
    private labelsOutside: LabelOutside[] = [];
    /** While calculateCurve() calculates the curve again with the slur past every articulation of its start or end note (or both),
     *  see retryPastArticulationsOutside(). */
    private clearingEveryArticulationAt: {start: boolean, end: boolean};
    /** While calculateCurve() calculates the curve again with its end further out, see EndPastAccidentals. */
    private endPastAccidentals: EndPastAccidentals;
    /** While calculateCurve() calculates the curve again over the measure numbers it ran into, see retryPastMeasureNumbers(). */
    private pastMeasureNumbers: PastMeasureNumbers;
    /** While calculateCurve() calculates the curve again with its ends moved out, the y they go out to at least and the far
     *  edges of the notes beyond them the curve wraps, see retryWithEndsOutward(). */
    private endsOutward: {level: number, notes: PointF2D[]};

    /**
     * Compares the timespan of two Graphical Slurs
     * @param x
     * @param y
     */
    public static Compare (x: GraphicalSlur, y: GraphicalSlur ): number {
        if (x.staffEntries.length < 1) { // x.staffEntries[i] can return undefined in Beethoven Moonlight Sonata sample
            return -1;
        } else if (y.staffEntries.length < 1) {
            return 1;
        }
        const xTimestampSpan: Fraction = Fraction.minus(x.staffEntries[x.staffEntries.length - 1].getAbsoluteTimestamp(),
                                                        x.staffEntries[0].getAbsoluteTimestamp());
        const yTimestampSpan: Fraction = Fraction.minus(y.staffEntries[y.staffEntries.length - 1].getAbsoluteTimestamp(),
                                                        y.staffEntries[0].getAbsoluteTimestamp());

        if (xTimestampSpan.RealValue > yTimestampSpan.RealValue) {
            return 1;
        }

        if (yTimestampSpan.RealValue > xTimestampSpan.RealValue) {
            return -1;
        }

        // Pieces over the same time: the slur that is longer as a whole is the outer one and is placed after the inner one, as
        // without a system break (Alma del core, piano m89-90: the piece of the slur from m89 continued on the next system and
        // the slur from that system's first note to the same end note - placed first, the continued piece pushed the inner slur
        // up into a high arch over it, crossing it).
        const xSlurSpan: number = GraphicalSlur.slurTimeSpan(x.slur);
        const ySlurSpan: number = GraphicalSlur.slurTimeSpan(y.slur);
        if (xSlurSpan !== undefined && ySlurSpan !== undefined) {
            if (xSlurSpan > ySlurSpan) {
                return 1;
            }
            if (ySlurSpan > xSlurSpan) {
                return -1;
            }
        }

        return 0;
    }

    /** The time from the start note to the end note of the slur (undefined without both notes). */
    private static slurTimeSpan(slur: Slur): number {
        if (!slur.StartNote || !slur.EndNote) {
            return undefined;
        }
        return Fraction.minus(slur.EndNote.getAbsoluteTimestamp(), slur.StartNote.getAbsoluteTimestamp()).RealValue;
    }

    /** The height of this piece at a system edge where it is continued from another system (start) or to the next one (end),
     *  from its last calculateCurve(); undefined with its note there. See outsideContinuedPieces(). */
    private continuedStartY: number;
    private continuedEndY: number;

    /** y (with SlurNoteHeadYOffset) at the system edge at x where this piece is continued from another system (start) or to
     *  the next one, out of every piece placed before it on the staff line (Compare: covering less time - a slur inside it)
     *  continued at the same edge on the same side, by SlursStartingAtSameStaffEntryYOffset as for slurs from the same note.
     *  Such a piece took its height at the edge from its other end only (1 unit out), so the outer piece, ending at a note lower
     *  than the inner one's, started inside it and crossed it (Alma del core, piano m50-51 on the web: the slur from the m49 chord
     *  to the m52 chord over the slur from the m50 E5 to the m51 D5, 1.7 units inside it at m51, and 0.5 at the end of the
     *  system before); in the print the outer one goes over the inner one. */
    private outsideContinuedPieces(staffLine: StaffLine, x: number, y: number, rules: EngravingRules, start: boolean): number {
        const offset: number = rules.SlursStartingAtSameStaffEntryYOffset;
        for (const other of staffLine.GraphicalSlurs) {
            if (other === this || other.placement !== this.placement) {
                continue;
            }
            const otherY: number = start ? other.continuedStartY : other.continuedEndY;
            if (otherY === undefined || GraphicalSlur.Compare(other, this) >= 0) {
                continue;
            }
            const otherX: number = start ? other.bezierStartPt.x : other.bezierEndPt.x;
            if (Math.abs(otherX - x) > 0.5) {
                continue;
            }
            y = this.placement === PlacementEnum.Below ? Math.max(y, otherY + offset) : Math.min(y, otherY - offset);
        }
        return y;
    }

    /**
     *
     * @param rules
     */
    public calculateCurve(rules: EngravingRules): void {
        this.continuedStartY = this.continuedEndY = undefined;

        // single GraphicalSlur means a single Curve, eg each GraphicalSlurObject is meant to be on the same StaffLine
        // a Slur can span more than one GraphicalSlurObjects
        const startStaffEntry: GraphicalStaffEntry = this.staffEntries[0];
        const endStaffEntry: GraphicalStaffEntry = this.staffEntries[this.staffEntries.length - 1];

        // where the Slur (not the graphicalObject) starts and ends (could belong to another StaffLine)
        let slurStartNote: GraphicalNote = startStaffEntry.findGraphicalNoteFromNote(this.slur.StartNote);
        if (!slurStartNote && this.graceStart) {
            slurStartNote = startStaffEntry.findGraphicalNoteFromGraceNote(this.slur.StartNote);
        }
        if (!slurStartNote) {
            slurStartNote = startStaffEntry.findEndTieGraphicalNoteFromNoteWithStartingSlur(this.slur.StartNote, this.slur);
        }
        let slurEndNote: GraphicalNote = endStaffEntry.findGraphicalNoteFromNote(this.slur.EndNote);
        if (!slurEndNote && this.graceEnd) {
            slurEndNote = endStaffEntry.findGraphicalNoteFromGraceNote(this.slur.EndNote);
        }

        const staffLine: StaffLine = startStaffEntry.parentMeasure.ParentStaffLine;
        const skyBottomLineCalculator: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;

        this.calculatePlacement(skyBottomLineCalculator, staffLine);

        if (this.calculateInnerChordCurve(slurStartNote, slurEndNote)) {
            return;
        }
        this.IsUnderTie = this.calculateUnderTieCurve(slurStartNote, slurEndNote, staffLine);
        if (this.IsUnderTie) {
            return;
        }
        this.IsUnderOtherVoice = this.calculateUnderOtherVoiceCurve(slurStartNote, slurEndNote, staffLine);
        if (this.IsUnderOtherVoice) {
            return;
        }
        const outsideShift: number = this.innerChordCurveOutside ?
            (this.placement === PlacementEnum.Below ? 1 : -1) * GraphicalSlur.innerSlurOutsideShift : 0;

        // the Start- and End Reference Points for the Sky-BottomLine
        const headToHead: boolean = this.isHeadToHeadBetweenVoices(slurStartNote, slurEndNote);
        const between: BetweenVoices = headToHead || this.betweenVoicesFallback ? undefined : this.betweenVoices(slurStartNote, slurEndNote);
        this.IsBetweenVoices = false;
        const underRests: RestsOverSlur = headToHead || between || this.underRestsFallback ? undefined :
            this.restsOverSlur(slurStartNote, slurEndNote);
        this.restsPassedUnder = underRests?.entries ?? new Set();
        this.continues = !slurStartNote || !slurEndNote;
        const startEndPoints: {startX: number, startY: number, endX: number, endY: number} = headToHead ?
            this.calculateHeadToHeadStartAndEnd(slurStartNote, slurEndNote) :
            this.calculateStartAndEnd(slurStartNote, slurEndNote, staffLine, rules, skyBottomLineCalculator, between !== undefined);

        let startX: number = startEndPoints.startX;
        let endX: number = startEndPoints.endX;
        if (this.endBesideRest !== undefined) { // see retryBesideEndRest()
            endX = Math.min(endX, this.endBesideRest);
        }
        let startY: number = startEndPoints.startY + outsideShift;
        let endY: number = startEndPoints.endY + outsideShift;
        // In close polyphony an adjacent sustained whole head may occupy
        // the space under the endpoint. Begin just past its right edge.
        // Also past the dots of a dotted note there (Strauss, Allerseelen, piano m25: from the left hand's D3 through the dot of the
        // A2 under it; the print starts right of the dot). As in osmd-dart.
        if (slurStartNote && this.placement === PlacementEnum.Below && !headToHead) {
            const owner: GraphicalVoiceEntry = slurStartNote.parentVoiceEntry;
            for (const entry of owner.parentStaffEntry.graphicalVoiceEntries) {
                if (entry === owner) { continue; }
                for (const other of entry.notes) {
                    if (!other.sourceNote.PrintObject || other.sourceNote.isRest()) { continue; }
                    const whole: boolean = other.sourceNote.Length.RealValue >= 1;
                    const dots: number = other.numberOfDots;
                    if (!whole && !dots) { continue; }
                    const dy: number = GraphicalSlur.noteYInStaffLine(other) - startY;
                    const right: number = GraphicalSlur.noteheadLeftInStaffLine(other) +
                        ((other as VexFlowGraphicalNote).vfnote?.[0] as any)?.getGlyphWidth?.() / unitInPixels +
                        (whole ? 0 : 0.25 + 0.5 * dots);
                    if (Math.abs(dy) < (whole ? 0.85 : 1.1) && right + (whole ? 0 : 0.25) > startX && right + 1 < endX) {
                        startX = right + (whole ? 0.5 : 0.25);
                    }
                }
            }
        }
        const besideHead: PointF2D = headToHead || between ? undefined :
            this.startBesideOtherHead(slurStartNote, startX, startY, endX, rules.SlurNoteHeadYOffset);
        if (besideHead) {
            [startX, startY] = [besideHead.x, besideHead.y];
        }
        const inner: GraphicalSlur = headToHead || between ? undefined : this.innerSlurOfOtherVoice(slurStartNote, staffLine);
        if (inner) {
            const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
            startX = inner.bezierStartPt.x;
            startY = inner.bezierStartPt.y + outward * (GraphicalSlur.outsideInnerSlur - rules.SlurNoteHeadYOffset);
        }
        const pastAccidentals: EndPastAccidentals = this.endPastAccidentals;
        if (pastAccidentals) { // further out, see retryPastEndAccidentals()
            const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
            endY += outward * pastAccidentals.shift;
            if (pastAccidentals.clearing) {
                // clearObstacles() keeps the curve SlurNoteHeadYOffset from the corners: with them half of that further in, it keeps
                //   half of SlurNoteHeadYOffset from the accidentals, like retryPastEndAccidentals()
                const inward: number = rules.SlurNoteHeadYOffset / 2;
                this.articulationCorners.push(...pastAccidentals.accidentals.flatMap(({left, right, far}: AccidentalExtent) =>
                    [new PointF2D(left, (far - inward) * outward), new PointF2D(right, (far - inward) * outward)]));
            }
        }
        // from a note to the next one, in this staffline: nothing between them for the curve to clear (see placePastEndFingerings())
        const toNextNote: boolean = this.staffEntries.length === 2 && slurStartNote !== undefined && slurEndNote !== undefined;

        // Degenerate case: start and end point (nearly) coincide, e.g. for a zero-length slur from a malformed
        // file. The curve calculation below would divide 0 by 0 (start-end angle, tangent slopes) and produce
        // NaN control points, ending up as an invalid SVG path - use a collapsed (invisible) curve instead.
        if (Math.abs(endX - startX) < 0.0001 && Math.abs(endY - startY) < 0.0001) {
            this.bezierStartPt = new PointF2D(startX, startY);
            this.bezierStartControlPt = new PointF2D(startX, startY);
            this.bezierEndControlPt = new PointF2D(endX, endY);
            this.bezierEndPt = new PointF2D(endX, endY);
            return;
        }

        const minAngle: number = rules.SlurTangentMinAngle;
        const maxAngle: number = rules.SlurTangentMaxAngle;
        let points: PointF2D[];

        if (this.placement === PlacementEnum.Above) {
            startY -= rules.SlurNoteHeadYOffset;
            endY -= rules.SlurNoteHeadYOffset;
            if (this.endsOutward) { // see retryWithEndsOutward()
                [startY, endY] = [Math.min(startY, this.endsOutward.level), Math.min(endY, this.endsOutward.level)];
            }
            if (!slurStartNote) {
                startY = this.outsideContinuedPieces(staffLine, startX, startY, rules, true);
            }
            if (!slurEndNote && this.slur.EndNote) {
                endY = this.outsideContinuedPieces(staffLine, endX, endY, rules, false);
            }
            const startUpperRight: PointF2D = new PointF2D(this.staffEntries[0].parentMeasure.PositionAndShape.RelativePosition.x
                                                           + this.staffEntries[0].PositionAndShape.RelativePosition.x,
                                                           startY);
            if (slurStartNote) {
                    startUpperRight.x += this.staffEntries[0].PositionAndShape.BorderRight;
            } else  {
                    // continuing Slur from previous StaffLine - must start after last Instruction of first Measure
                    startUpperRight.x = this.pieceStartX() ?? this.staffEntries[0].parentMeasure.beginInstructionsWidth;
            }

            // must also add the GraceStaffEntry's ParentStaffEntry Position
            if (this.graceStart) {
                startUpperRight.x += endStaffEntry.PositionAndShape.RelativePosition.x;
            }

            const endUpperLeft: PointF2D = new PointF2D(this.staffEntries[this.staffEntries.length - 1].parentMeasure.PositionAndShape.RelativePosition.x
                                                        + this.staffEntries[this.staffEntries.length - 1].PositionAndShape.RelativePosition.x,
                                                        endY);
            if (slurEndNote) {
                    endUpperLeft.x += this.staffEntries[this.staffEntries.length - 1].PositionAndShape.BorderLeft;
            } else if (!this.slur.EndNote) {
                    endUpperLeft.x = this.getUnattachedEndX();
            } else {
                    // Slur continues to next StaffLine - must reach the end of current StaffLine
                    endUpperLeft.x = this.staffEntries[this.staffEntries.length - 1].parentMeasure.PositionAndShape.RelativePosition.x
                    + this.staffEntries[this.staffEntries.length - 1].parentMeasure.PositionAndShape.Size.width;
            }

            // must also add the GraceStaffEntry's ParentStaffEntry Position
            if (this.graceEnd) {
                endUpperLeft.x += endStaffEntry.staffEntryParent.PositionAndShape.RelativePosition.x;
            }

            startUpperRight.x = this.graceRangeStartX(startUpperRight.x, slurStartNote, startX, endX);
            endUpperLeft.x = this.graceRangeEndX(endUpperLeft.x, slurEndNote, startX, endX);

            // above or beside the fingerings of the start and end notes the curve ran into, see retryPastEndFingerings()
            const start: PointF2D = this.placePastEndFingerings(slurStartNote, true, startX, startY, startUpperRight.x, endX,
                                                                this.fingeringsRunInto?.start, toNextNote);
            const end: PointF2D = this.placePastEndFingerings(slurEndNote, false, endX, endY, endUpperLeft.x, startX,
                                                              this.fingeringsRunInto?.end, toNextNote);
            const startBeside: boolean = start.x !== startX;
            const beside: boolean = startBeside || end.x !== endX;
            if (beside) {
                this.fingeringsRunInto.besideStart = startBeside;
                this.fingeringsRunInto.besideEnd = end.x !== endX;
                // the sky line points stay between the start and the end
                startUpperRight.x = Math.max(startUpperRight.x, start.x);
                endUpperLeft.x = Math.min(endUpperLeft.x, end.x);
            }
            [startX, startY, endX, endY] = [start.x, start.y, end.x, end.y];
            startUpperRight.y = startY;
            endUpperLeft.y = endY;

            // SkyLinePointsList between firstStaffEntry startUpperRightPoint and lastStaffentry endUpperLeftPoint
            points = headToHead ? [] : this.calculateTopPoints(startUpperRight, endUpperLeft, staffLine, skyBottomLineCalculator,
                                                                       new PointF2D(startX, startY), new PointF2D(endX, endY));
            points = this.withoutEndOrnaments(points, slurStartNote, slurEndNote);
            const obstacles: PointF2D[] = this.getObstacles(points, skyBottomLineCalculator) // without the point added if there is none
                .concat(this.getStartDotCorners(headToHead || startBeside ? undefined : slurStartNote), this.articulationCorners,
                        this.getMeasureNumberCorners(staffLine));
            const ink: PointF2D[] = this.inkBetweenEnds(points, staffLine);

            if (points.length === 0) {
                const pointF: PointF2D = new PointF2D((endUpperLeft.x - startUpperRight.x) / 2 + startUpperRight.x,
                                                      (endUpperLeft.y - startUpperRight.y) / 2 + startUpperRight.y);
                points.push(pointF);
            }

            // Angle between original x-Axis and Line from Start-Point to End-Point
            const startEndLineAngleRadians: number = (Math.atan((endY - startY) / (endX - startX)));

            // translate origin at Start (positiveY from Bottom to Top => change sign for Y)
            const start2: PointF2D = new PointF2D(0, 0);
            let end2: PointF2D = new PointF2D(endX - startX, -(endY - startY));

            // and Rotate at new Origin startEndLineAngle degrees
                // clockwise/counterclockwise Rotation
                // after Rotation end2.Y must be 0
                // Inverse of RotationMatrix = TransposeMatrix of RotationMatrix
            const rotationMatrix: Matrix2D = Matrix2D.getRotationMatrix(startEndLineAngleRadians);
            const transposeMatrix: Matrix2D = rotationMatrix.getTransposeMatrix();
            end2 = rotationMatrix.vectorMultiplication(end2);
            const transformedPoints: PointF2D[] = this.calculateTranslatedAndRotatedPointListAbove(points, startX, startY, rotationMatrix);

            // calculate tangent Lines maximum Slopes between StartPoint and EndPoint to all Points in SkyLine
                // and tangent Lines characteristica
            const startLineSlope: number = this.calculateMaxLeftSlope(transformedPoints, start2, end2);
            const endLineSlope: number = this.calculateMaxRightSlope(transformedPoints, start2, end2);
            const startLineD: number = start2.y - start2.x * startLineSlope;
            const endLineD: number = end2.y - end2.x * endLineSlope;

            // calculate IntersectionPoint of the 2 Lines
                // if same Slope, then Point.X between Start and End and Point.Y fixed
            const intersectionPoint: PointF2D = new PointF2D();
            let sameSlope: boolean = false;
            if (Math.abs(Math.abs(startLineSlope) - Math.abs(endLineSlope)) < 0.0001) {
                intersectionPoint.x = end2.x / 2;
                intersectionPoint.y = 0;
                sameSlope = true;
            } else {
                intersectionPoint.x = (endLineD - startLineD) / (startLineSlope - endLineSlope);
                intersectionPoint.y = startLineSlope * intersectionPoint.x + startLineD;
            }

            // calculate HeightWidthRatio between the MaxYpoint (from the points between StartPoint and EndPoint)
            // and the X-distance from StartPoint to EndPoint
            const heightWidthRatio: number = this.calculateHeightWidthRatio(end2.x, transformedPoints);

            // Shift start- or endPoint and corresponding controlPoint away from note, if needed:
            // e.g. if there is a close object creating a high slope, better shift it away to reduce the slope:
            // idea is to compare the half heightWidthRatio of the bounding box of the skyline points with the slope (which is also a ratio: k/1)
            // if the slope is greater than the half heightWidthRatio (which will 99% be the case),
            // then add a y-offset to reduce the slope to the same value as the half heightWidthRatio of the bounding box
            const startYOffset: number = 0;
            const endYOffset: number = 0;
            /*if (Math.abs(heightWidthRatio) > 0.001) {
                // 1. start side:
                const startSlopeRatio: number = Math.abs(startLineSlope / (heightWidthRatio * 2));
                const maxLeftYOffset: number = Math.abs(startLineSlope);
                startYOffset = Math.max(0, maxLeftYOffset * (Math.min(10, startSlopeRatio - 1) / 10));
                // slope has to be adapted now due to the y-offset:
                startLineSlope -= startYOffset;

                // 2. end side:
                const endSlopeRatio: number = Math.abs(endLineSlope / (heightWidthRatio * 2));
                const maxRightYOffset: number = Math.abs(endLineSlope);
                endYOffset = Math.max(0, maxRightYOffset * (Math.min(10, endSlopeRatio - 1) / 10));
                // slope has to be adapted now due to the y-offset:
                endLineSlope += endYOffset;
            }*/



            // calculate tangent Lines Angles
                // (using the calculated Slopes and the Ratio from the IntersectionPoint's distance to the MaxPoint in the SkyLine)
            let startAngle: number = minAngle;
            let endAngle: number = -minAngle;
            // if the calculated Slopes (start and end) are equal, then Angles have fixed values
            if (!sameSlope) {
                const result: {startAngle: number, endAngle: number} =
                    this.calculateAngles(minAngle, startLineSlope, endLineSlope, maxAngle);
                startAngle = result.startAngle;
                endAngle = result.endAngle;
            }

            // calculate Curve's Control Points
            const controlPoints: {startControlPoint: PointF2D, endControlPoint: PointF2D} =
                this.calculateControlPoints(end2.x, startAngle, endAngle, transformedPoints, heightWidthRatio, startY, endY);
            this.clearObstacles(controlPoints.startControlPoint, controlPoints.endControlPoint, end2.x,
                                this.calculateTranslatedAndRotatedPointListAbove(obstacles, startX, startY, rotationMatrix),
                                this.getFingeringCorners().map(corners =>
                                    this.calculateTranslatedAndRotatedPointListAbove(corners, startX, startY, rotationMatrix)));

            let startControlPoint: PointF2D = controlPoints.startControlPoint;
            let endControlPoint: PointF2D = controlPoints.endControlPoint;

            // transform ControlPoints to original Coordinate System
                // (rotate back and translate back)
            startControlPoint = transposeMatrix.vectorMultiplication(startControlPoint);
            startControlPoint.x += startX;
            startControlPoint.y = -startControlPoint.y + startY;
            endControlPoint = transposeMatrix.vectorMultiplication(endControlPoint);
            endControlPoint.x += startX;
            endControlPoint.y = -endControlPoint.y + startY;
            // middleControlPoint.x = (startControlPoint.x + endControlPoint.x) / 2;
            // middleControlPoint.y = (startControlPoint.y + endControlPoint.y) / 2 + 1.0;

            /* for DEBUG only */
            // this.intersection = transposeMatrix.vectorMultiplication(intersectionPoint);
            // this.intersection.x += startX;
            // this.intersection.y = -this.intersection.y + startY;
            /* for DEBUG only */

            // set private members
            this.bezierStartPt = new PointF2D(startX, startY - startYOffset);
            this.bezierStartControlPt = new PointF2D(startControlPoint.x, startControlPoint.y - startYOffset);
            this.bezierEndControlPt = new PointF2D(endControlPoint.x, endControlPoint.y - endYOffset);
            this.bezierEndPt = new PointF2D(endX, endY - endYOffset);
            this.keepTangentsInside();
            this.keepOutsideInnerSlur(inner);
            if (underRests && !this.fitUnderRests(underRests)) {
                // no room under the rests: around them as before
                this.underRestsFallback = true;
                try {
                    this.calculateCurve(rules);
                } finally {
                    this.underRestsFallback = false;
                }
                return;
            }
            if (!slurStartNote) {
                this.continuedStartY = this.bezierStartPt.y;
            }
            if (!slurEndNote && this.slur.EndNote) {
                this.continuedEndY = this.bezierEndPt.y;
            }
            this.liftOverOrnaments(staffLine, startUpperRight.x, endUpperLeft.x, slurStartNote, slurEndNote);

            const passedClose: {start: boolean, end: boolean} = this.keepPassedArticulationsInside();
            // the measure numbers first: given up on, the curve is calculated as if it hadn't tried, see retryPastMeasureNumbers()
            if (this.retryPastMeasureNumbers(rules, staffLine) ||
                this.retryPastArticulationsOutside(rules, passedClose) ||
                this.retryPastEndFingerings(rules, slurStartNote, slurEndNote, startUpperRight.x, endUpperLeft.x) ||
                this.retryBesideEndRest(rules, slurEndNote) ||
                this.retryPastBesideFingerings(rules, staffLine, beside, startUpperRight.x, endUpperLeft.x, slurStartNote, slurEndNote) ||
                this.retryPastEndAccidentals(rules, slurEndNote) ||
                this.retryWithEndsOutward(rules, slurStartNote, slurEndNote, ink, headToHead)) {
                return;
            }
            this.betweenOtherVoiceHeads(slurStartNote, slurEndNote, headToHead);
            this.clearAccidentalsBetween(slurStartNote, headToHead);
            this.clearOwnHeads(slurStartNote, slurEndNote, headToHead);
            this.moveEndsOffMiddleFingerings(headToHead);
            if (rules.SlurPlacesArticulationsOutside) {
                this.placeArticulationsOutside(staffLine);
            }

            // calculate slur Curvepoints and update Skyline
            const length: number = staffLine.SkyLine.length;
            const startIndex: number = skyBottomLineCalculator.getLeftIndexForPointX(this.bezierStartPt.x, length);
            const endIndex: number = skyBottomLineCalculator.getLeftIndexForPointX(this.bezierEndPt.x, length);
            const distance: number = this.bezierEndPt.x - this.bezierStartPt.x;
            const samplingUnit: number = skyBottomLineCalculator.SamplingUnit;
            for (let i: number = startIndex; i < endIndex; i++) {
                // get the right distance ratio and index on the curve
                const diff: number = i / samplingUnit - this.bezierStartPt.x;
                const curvePoint: PointF2D = this.calculateCurvePointAtIndex(Math.abs(diff) / distance);

                // update left- and rightIndex for better accuracy
                let index: number = skyBottomLineCalculator.getLeftIndexForPointX(curvePoint.x, length);
                // update SkyLine with final slur curve:
                if (index >= startIndex) {
                    staffLine.SkyLine[index] = Math.min(staffLine.SkyLine[index], curvePoint.y);
                }
                index++;
                if (index < length) {
                    staffLine.SkyLine[index] = Math.min(staffLine.SkyLine[index], curvePoint.y);
                }
            }
        } else {
            startY += rules.SlurNoteHeadYOffset;
            endY += rules.SlurNoteHeadYOffset;
            if (this.endsOutward) { // see retryWithEndsOutward()
                [startY, endY] = [Math.max(startY, this.endsOutward.level), Math.max(endY, this.endsOutward.level)];
            }
            if (!slurStartNote) {
                startY = this.outsideContinuedPieces(staffLine, startX, startY, rules, true);
            }
            if (!slurEndNote && this.slur.EndNote) {
                endY = between ? between.own[between.own.length - 1].bottom + rules.SlurNoteHeadYOffset :
                    this.outsideContinuedPieces(staffLine, endX, endY, rules, false);
            }

            // firstStaffEntry startLowerRightPoint and lastStaffentry endLowerLeftPoint
            const startLowerRight: PointF2D = new PointF2D(this.staffEntries[0].parentMeasure.PositionAndShape.RelativePosition.x
                                                           + this.staffEntries[0].PositionAndShape.RelativePosition.x,
                                                           startY);
            if (slurStartNote) {
                startLowerRight.x += this.staffEntries[0].PositionAndShape.BorderRight;
            } else {
                // continuing Slur from previous StaffLine - must start after last Instruction of first Measure
                startLowerRight.x = this.pieceStartX() ?? this.staffEntries[0].parentMeasure.beginInstructionsWidth;
            }

            // must also add the GraceStaffEntry's ParentStaffEntry Position
            if (this.graceStart) {
                startLowerRight.x += endStaffEntry.PositionAndShape.RelativePosition.x;
            }
            const endLowerLeft: PointF2D = new PointF2D(this.staffEntries[this.staffEntries.length - 1].parentMeasure.PositionAndShape.RelativePosition.x
                                                        + this.staffEntries[this.staffEntries.length - 1].PositionAndShape.RelativePosition.x,
                                                        endY);
            if (slurEndNote) {
                endLowerLeft.x += this.staffEntries[this.staffEntries.length - 1].PositionAndShape.BorderLeft;
            } else if (!this.slur.EndNote) {
                endLowerLeft.x = this.getUnattachedEndX();
            } else {
                // Slur continues to next StaffLine - must reach the end of current StaffLine
                endLowerLeft.x = this.staffEntries[this.staffEntries.length - 1].parentMeasure.PositionAndShape.RelativePosition.x
                    + this.staffEntries[this.staffEntries.length - 1].parentMeasure.PositionAndShape.Size.width;
            }

            // must also add the GraceStaffEntry's ParentStaffEntry Position
            if (this.graceEnd) {
                endLowerLeft.x += endStaffEntry.staffEntryParent.PositionAndShape.RelativePosition.x;
            }

            startLowerRight.x = this.graceRangeStartX(startLowerRight.x, slurStartNote, startX, endX);
            endLowerLeft.x = this.graceRangeEndX(endLowerLeft.x, slurEndNote, startX, endX);

            // below or beside the fingerings of the start and end notes the curve ran into, see retryPastEndFingerings()
            const start: PointF2D = this.placePastEndFingerings(slurStartNote, true, startX, startY, startLowerRight.x, endX,
                                                                this.fingeringsRunInto?.start, toNextNote);
            const end: PointF2D = this.placePastEndFingerings(slurEndNote, false, endX, endY, endLowerLeft.x, startX,
                                                              this.fingeringsRunInto?.end, toNextNote);
            const startBeside: boolean = start.x !== startX;
            const beside: boolean = startBeside || end.x !== endX;
            if (beside) {
                this.fingeringsRunInto.besideStart = startBeside;
                this.fingeringsRunInto.besideEnd = end.x !== endX;
                // the sky line points stay between the start and the end
                startLowerRight.x = Math.max(startLowerRight.x, start.x);
                endLowerLeft.x = Math.min(endLowerLeft.x, end.x);
            }
            [startX, startY, endX, endY] = [start.x, start.y, end.x, end.y];
            startLowerRight.y = startY;
            endLowerLeft.y = endY;

            // BottomLinePointsList between firstStaffEntry startLowerRightPoint and lastStaffentry endLowerLeftPoint
            points = headToHead ? [] : between ? GraphicalSlur.betweenVoicesPoints(between, startLowerRight.x, endLowerLeft.x) :
                this.calculateBottomPoints(startLowerRight, endLowerLeft, staffLine, skyBottomLineCalculator,
                                           new PointF2D(startX, startY), new PointF2D(endX, endY));
            points = this.withoutEndOrnaments(points, slurStartNote, slurEndNote);
            // without the point added if there is none, nor the bare staff, which calculateBottomPoints() keeps (but the notes on
            //   the staff's bottom line it adds, see addInsideStaffPoints())
            const obstacles: PointF2D[] = this.getObstacles(points.filter(point => point.y !== staffLine.BottomLineOffset ||
                                                                                   this.insideStaffPoints.has(point)),
                                                            skyBottomLineCalculator)
                .concat(this.getStartDotCorners(headToHead || startBeside ? undefined : slurStartNote), this.articulationCorners);
            const ink: PointF2D[] = between ? [] : this.inkBetweenEnds(points, staffLine); // (betweenVoices() has its own fit)

            if (points.length === 0) {
                const pointF: PointF2D = new PointF2D((endLowerLeft.x - startLowerRight.x) / 2 + startLowerRight.x,
                                                      (endLowerLeft.y - startLowerRight.y) / 2 + startLowerRight.y);
                points.push(pointF);
            }

            // Angle between original x-Axis and Line from Start-Point to End-Point
            const startEndLineAngleRadians: number = Math.atan((endY - startY) / (endX - startX));
            // translate origin at Start
            const start2: PointF2D = new PointF2D(0, 0);
            let end2: PointF2D = new PointF2D(endX - startX, endY - startY);

            // and Rotate at new Origin startEndLineAngle degrees
            // clockwise/counterclockwise Rotation
            // after Rotation end2.Y must be 0
            // Inverse of RotationMatrix = TransposeMatrix of RotationMatrix
            const rotationMatrix: Matrix2D = Matrix2D.getRotationMatrix(-startEndLineAngleRadians);
            const transposeMatrix: Matrix2D = rotationMatrix.getTransposeMatrix();
            end2 = rotationMatrix.vectorMultiplication(end2);
            const transformedPoints: PointF2D[] = this.calculateTranslatedAndRotatedPointListBelow(points, startX, startY, rotationMatrix);

            // calculate tangent Lines maximum Slopes between StartPoint and EndPoint to all Points in BottomLine
            // and tangent Lines characteristica
            const startLineSlope: number = this.calculateMaxLeftSlope(transformedPoints, start2, end2);
            const endLineSlope: number = this.calculateMaxRightSlope(transformedPoints, start2, end2);
            const startLineD: number = start2.y - start2.x * startLineSlope;
            const endLineD: number = end2.y - end2.x * endLineSlope;

            // calculate IntersectionPoint of the 2 Lines
            // if same Slope, then Point.X between Start and End and Point.Y fixed
            const intersectionPoint: PointF2D = new PointF2D();
            let sameSlope: boolean = false;
            if (Math.abs(Math.abs(startLineSlope) - Math.abs(endLineSlope)) < 0.0001) {
                intersectionPoint.x = end2.x / 2;
                intersectionPoint.y = 0;
                sameSlope = true;
            } else {
                intersectionPoint.x = (endLineD - startLineD) / (startLineSlope - endLineSlope);
                intersectionPoint.y = startLineSlope * intersectionPoint.x + startLineD;
            }

            // calculate HeightWidthRatio between the MaxYpoint (from the points between StartPoint and EndPoint)
            // and the X-distance from StartPoint to EndPoint
            const heightWidthRatio: number = this.calculateHeightWidthRatio(end2.x, transformedPoints);

            // Shift start- or endPoint and corresponding controlPoint away from note, if needed:
            // e.g. if there is a close object creating a high slope, better shift it away to reduce the slope:
            // idea is to compare the half heightWidthRatio of the bounding box of the skyline points with the slope (which is also a ratio: k/1)
            // if the slope is greater than the half heightWidthRatio (which will 99% be the case),
            // then add a y-offset to reduce the slope to the same value as the half heightWidthRatio of the bounding box
            const startYOffset: number = 0;
            const endYOffset: number = 0;
            /*if (Math.abs(heightWidthRatio) > 0.001) {
                // 1. start side:
                const startSlopeRatio: number = Math.abs(startLineSlope / (heightWidthRatio * 2));
                const maxLeftYOffset: number = Math.abs(startLineSlope);
                startYOffset = Math.max(0, maxLeftYOffset * (Math.min(10, startSlopeRatio - 1) / 10));
                // slope has to be adapted now due to the y-offset:
                startLineSlope -= startYOffset;
                // 2. end side:
                const endSlopeRatio: number = Math.abs(endLineSlope / (heightWidthRatio * 2));
                const maxRightYOffset: number = Math.abs(endLineSlope);
                endYOffset = Math.max(0, maxRightYOffset * (Math.min(10, endSlopeRatio - 1) / 10));
                // slope has to be adapted now due to the y-offset:
                endLineSlope += endYOffset;
            } */

            // calculate tangent Lines Angles
            // (using the calculated Slopes and the Ratio from the IntersectionPoint's distance to the MaxPoint in the SkyLine)
            let startAngle: number = minAngle;
            let endAngle: number = -minAngle;
            // if the calculated Slopes (start and end) are equal, then Angles have fixed values
            if (!sameSlope) {
                const result: {startAngle: number, endAngle: number} =
                    this.calculateAngles(minAngle, startLineSlope, endLineSlope, maxAngle);
                startAngle = result.startAngle;
                endAngle = result.endAngle;
            }

            // calculate Curve's Control Points
            const controlPoints: {startControlPoint: PointF2D, endControlPoint: PointF2D} =
                this.calculateControlPoints(end2.x, startAngle, endAngle, transformedPoints, heightWidthRatio, startY, endY);
            this.clearObstacles(controlPoints.startControlPoint, controlPoints.endControlPoint, end2.x,
                                this.calculateTranslatedAndRotatedPointListBelow(obstacles, startX, startY, rotationMatrix),
                                this.getFingeringCorners().map(corners =>
                                    this.calculateTranslatedAndRotatedPointListBelow(corners, startX, startY, rotationMatrix)));
            let startControlPoint: PointF2D = controlPoints.startControlPoint;
            let endControlPoint: PointF2D = controlPoints.endControlPoint;

            // transform ControlPoints to original Coordinate System
            // (rotate back and translate back)
            startControlPoint = transposeMatrix.vectorMultiplication(startControlPoint);
            startControlPoint.x += startX;
            startControlPoint.y += startY;
            endControlPoint = transposeMatrix.vectorMultiplication(endControlPoint);
            endControlPoint.x += startX;
            endControlPoint.y += startY;

            // set private members
            this.bezierStartPt = new PointF2D(startX, startY + startYOffset);
            this.bezierStartControlPt = new PointF2D(startControlPoint.x, startControlPoint.y + startYOffset);
            this.bezierEndControlPt = new PointF2D(endControlPoint.x, endControlPoint.y + endYOffset);
            this.bezierEndPt = new PointF2D(endX, endY + endYOffset);
            this.keepTangentsInside();
            this.keepOutsideInnerSlur(inner);
            if (underRests && !this.fitUnderRests(underRests)) {
                // no room over the rests: around them as before
                this.underRestsFallback = true;
                try {
                    this.calculateCurve(rules);
                } finally {
                    this.underRestsFallback = false;
                }
                return;
            }
            if (!slurStartNote) {
                this.continuedStartY = this.bezierStartPt.y;
            }
            if (!slurEndNote && this.slur.EndNote) {
                this.continuedEndY = this.bezierEndPt.y;
            }
            this.lowerUnderOrnaments(staffLine, startLowerRight.x, endLowerLeft.x, slurStartNote, slurEndNote);
            if (between) {
                if (!this.fitBetweenVoices(between)) {
                    // no room between the voices: around the other voice's notes as before
                    this.betweenVoicesFallback = true;
                    try {
                        this.calculateCurve(rules);
                    } finally {
                        this.betweenVoicesFallback = false;
                    }
                    return;
                }
                this.IsBetweenVoices = true;
            }

            /* for DEBUG only */
            // this.intersection = transposeMatrix.vectorMultiplication(intersectionPoint);
            // this.intersection.x += startX;
            // this.intersection.y += startY;
            /* for DEBUG only */

            const passedClose: {start: boolean, end: boolean} = this.keepPassedArticulationsInside();
            if (this.retryPastArticulationsOutside(rules, passedClose) ||
                this.retryPastEndFingerings(rules, slurStartNote, slurEndNote, startLowerRight.x, endLowerLeft.x) ||
                this.retryBesideEndRest(rules, slurEndNote) ||
                this.retryPastBesideFingerings(rules, staffLine, beside, startLowerRight.x, endLowerLeft.x, slurStartNote, slurEndNote) ||
                this.retryPastEndAccidentals(rules, slurEndNote) ||
                this.retryWithEndsOutward(rules, slurStartNote, slurEndNote, ink, headToHead || between !== undefined)) {
                return;
            }
            this.betweenOtherVoiceHeads(slurStartNote, slurEndNote, headToHead || between !== undefined);
            this.clearAccidentalsBetween(slurStartNote, headToHead || between !== undefined);
            this.clearOwnHeads(slurStartNote, slurEndNote, headToHead || between !== undefined);
            this.moveEndsOffMiddleFingerings(headToHead || between !== undefined);
            if (rules.SlurPlacesArticulationsOutside) {
                this.placeArticulationsOutside(staffLine);
            }

            // calculate CurvePoints
            const length: number = staffLine.BottomLine.length;
            const startIndex: number = skyBottomLineCalculator.getLeftIndexForPointX(this.bezierStartPt.x, length);
            const endIndex: number = skyBottomLineCalculator.getLeftIndexForPointX(this.bezierEndPt.x, length);
            const distance: number = this.bezierEndPt.x - this.bezierStartPt.x;
            const samplingUnit: number = skyBottomLineCalculator.SamplingUnit;
            for (let i: number = startIndex; i < endIndex; i++) {
                // get the right distance ratio and index on the curve
                const diff: number = i / samplingUnit - this.bezierStartPt.x;
                const curvePoint: PointF2D = this.calculateCurvePointAtIndex(Math.abs(diff) / distance);

                // update start- and endIndex for better accuracy
                let index: number = skyBottomLineCalculator.getLeftIndexForPointX(curvePoint.x, length);
                // update BottomLine with final slur curve:
                if (index >= startIndex) {
                    staffLine.BottomLine[index] = Math.max(staffLine.BottomLine[index], curvePoint.y);
                }
                index++;
                if (index < length) {
                    staffLine.BottomLine[index] = Math.max(staffLine.BottomLine[index], curvePoint.y);
                }
            }
        }
    }



    /**
     * This method calculates the Start and End Positions of the Slur Curve.
     * @param slurStartNote
     * @param slurEndNote
     * @param staffLine
     * @param startX
     * @param startY
     * @param endX
     * @param endY
     * @param rules
     * @param skyBottomLineCalculator
     */
    /** Space (in units) a slur keeps from an ornament under or over it. */
    public static readonly ornamentClearance: number = 0.3;
    /** How far (in units) the slur's drawing reaches out from its curve in the middle: VexFlowMusicSheetDrawer.drawSlur
     *  draws an outer curve with control points 0.3 out. */
    public static readonly thickness: number = 0.25;

    /**
     * The curve above follows the sky line only roughly: it can pass through an ornament under the slur. Raise
     * both control points until the curve clears by [[ornamentClearance]] every ornament above the notes in the
     * middle of the slur's sky line range (rangeStartX to rangeEndX, see [[isInMiddleOfSlur]]), when that takes a
     * modest raise: up to 1.5 units and 0.35 of the slur's width. A steeper raise makes a loop over a short slur;
     * such an ornament, as one over the slur's first or last note, stays outside the slur and is raised over it
     * instead (VexFlowMusicSheetCalculator.layoutOrnament()). Raising both control points by d raises the curve
     * at t by 3·t·(1−t)·d.
     * An ornament over an inner slur, which goes up over it afterwards (layoutOrnament()), counts where it goes then: the outer
     * slur cleared the trill at its place at the note, and the trill went up into it (Beethoven, Romance Op.50, solo violin m44,
     * m45 in the app: the trill on the first note of the inner slur). If that takes more than the modest raise, the ornament
     * counts at its note as before.
     */
    private liftOverOrnaments(staffLine: StaffLine, rangeStartX: number, rangeEndX: number,
                              startNote: GraphicalNote, endNote: GraphicalNote): void {
        this.liftStartNote = startNote;
        this.liftEndNote = endNote;
        let lift: number = 0;
        let numberLift: number = 0;
        let ownNumberLift: number = 0;
        // the slurs of the staff line laid out before this one
        const inner: GraphicalSlur[] = staffLine.GraphicalSlurs.slice(0, Math.max(0, staffLine.GraphicalSlurs.indexOf(this)));
        this.TupletNumberLiftTrace = [];
        for (const measure of staffLine.Measures) {
            if (!(measure instanceof VexFlowMeasure)) {
                continue;
            }
            const inks: { left: number; right: number; top: number; number: boolean; own: boolean; covered: boolean; raised: number;
                          delayed?: boolean; }[] = [
                ...measure.OrnamentInk.map(ink => ({
                    delayed: ink.ornament.delayed,
                    left: ink.left, right: ink.right, top: ink.top, number: false, own: false, covered: false,
                    raised: ink.top - GraphicalSlur.raiseOverSlursAbove(ink, inner),
                })),
                ...GraphicalSlur.tupletNumbersInside(measure, true).map(ink => ({
                    left: ink.left, right: ink.right, top: ink.top, number: true,
                    own: GraphicalSlur.isOwnTuplet(ink.tuplet, startNote, endNote),
                    covered: this.coversTuplet(ink.tuplet),
                    raised: ink.top,
                })),
            ];
            for (const ink of inks) {
                const centre: number = (ink.left + ink.right) / 2;
                const middle: boolean = GraphicalSlur.isInMiddleOfSlur(centre, this.bezierStartPt.x, this.bezierEndPt.x,
                                                                       ink.delayed ? GraphicalSlur.delayedOrnamentMiddle : undefined);
                const overlap: (y: number) => number = y => y - (ink.top - GraphicalSlur.ornamentClearance);
                if (ink.number) {
                    // (a tuplet number by the curve alone: the staff entries' boxes that bound the sky line range take in
                    //   their lyrics)
                    const need: number = this.liftToClear(ink.left, ink.right, overlap);
                    this.traceNumber(ink.left, ink.right, centre, middle, need, ink.own);
                    const inside: boolean = middle || ink.covered;
                    if (inside && ink.own) {
                        ownNumberLift = Math.max(ownNumberLift, need);
                    } else if (inside) {
                        numberLift = Math.max(numberLift, need);
                    }
                } else if (centre >= rangeStartX && centre <= rangeEndX && middle) {
                    const raised: number = this.liftToClear(ink.left, ink.right, y => y - (ink.raised - GraphicalSlur.ornamentClearance));
                    lift = Math.max(lift, this.allowedLift(raised, 0, 0) === raised ? raised : this.liftToClear(ink.left, ink.right, overlap));
                }
            }
        }
        lift = Math.max(this.allowedLift(lift, numberLift, ownNumberLift), this.liftOverGraceGroups(staffLine, startNote, endNote));
        this.TupletNumberLiftApplied = lift;
        if (lift !== 0) {
            this.bezierStartControlPt = new PointF2D(this.bezierStartControlPt.x, this.bezierStartControlPt.y - lift);
            this.bezierEndControlPt = new PointF2D(this.bezierEndControlPt.x, this.bezierEndControlPt.y - lift);
        }
        this.moveEndOverGraceNote(staffLine, startNote, endNote);
    }

    /** How far the ends of two slurs meeting at a note move apart, each (see partAtSharedNotes()). */
    private static readonly sharedNoteGap: number = 0.25;
    /** Two slurs meeting at a note with less of a bend than this (degrees) look like one. */
    private static readonly sharedNoteMinBend: number = 45;
    /** As sharedNoteMinBend at the end of the note's stem, where they meet in a V standing on it (Brahms, Cello Sonata No. 1 I, cello
     *  m70: D#3-F#2 and F#2-E2 over the F#2's stem, 55 degrees; the print parts them). */
    private static readonly sharedStemMinBend: number = 65;

    /**
     * Moves the end of a slur and the start of the next one on the same side at the same note apart where the one goes on into
     * the other with hardly a bend, so that they don't look like one slur (Beethoven, Romance Op.50, solo violin m20: A5-C6
     * under a turn, then C6-E5). Same as osmd-dart.
     */
    public static partAtSharedNotes(slurs: GraphicalSlur[]): void {
        for (const ending of slurs) {
            for (const starting of slurs) {
                if (ending === starting || !ending.slur.EndNote || ending.slur.EndNote !== starting.slur.StartNote ||
                    ending.placement !== starting.placement || !ending.bezierEndPt || !starting.bezierStartPt ||
                    Math.abs(ending.bezierEndPt.x - starting.bezierStartPt.x) > 0.1 ||
                    Math.abs(ending.bezierEndPt.y - starting.bezierStartPt.y) > 0.1) {
                    continue;
                }
                const angle: (from: PointF2D, to: PointF2D) => number = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);
                const outward: number = ending.placement === PlacementEnum.Above ? 1 : -1;
                const bend: number = (angle(ending.bezierEndControlPt, ending.bezierEndPt) -
                    angle(starting.bezierStartPt, starting.bezierStartControlPt)) * outward * 180 / Math.PI;
                const atStem: boolean = ending.slur.EndNote.ParentVoiceEntry?.StemDirection ===
                    (ending.placement === PlacementEnum.Above ? StemDirectionType.Up : StemDirectionType.Down);
                if (bend >= (atStem ? GraphicalSlur.sharedStemMinBend : GraphicalSlur.sharedNoteMinBend)) {
                    continue;
                }
                const gap: (slur: GraphicalSlur) => number = slur =>
                    Math.min(GraphicalSlur.sharedNoteGap, (slur.bezierEndPt.x - slur.bezierStartPt.x) / 8);
                ending.bezierEndPt = new PointF2D(ending.bezierEndPt.x - gap(ending), ending.bezierEndPt.y);
                starting.bezierStartPt = new PointF2D(starting.bezierStartPt.x + gap(starting), starting.bezierStartPt.y);
            }
        }
    }

    /** How far ink above the notes goes up to clear those of the slurs above that would touch it, ornamentClearance off their
     *  drawing (0: none). A slur over the ink clears it when it stays inside over its top. */
    public static raiseOverSlursAbove(ink: { left: number, right: number, top: number, bottom: number }, slurs: GraphicalSlur[],
                                      inside: number = GraphicalSlur.ornamentClearance - 0.1,
                                      skip: Set<GraphicalSlur> = new Set()): number {
        const over: number = GraphicalSlur.ornamentClearance + GraphicalSlur.thickness;
        let raise: number = 0;
        for (const slur of slurs) {
            if (slur.placement !== PlacementEnum.Above || !slur.bezierStartPt || skip.has(slur)) {
                continue;
            }
            let curveTop: number = Number.POSITIVE_INFINITY;
            let touches: boolean = false;
            for (let i: number = 0; i <= 128; i++) {
                // (calculateCurvePointAtIndex(1) is (0, 0), not the end point: a slur ending just inside the mark's width touched it unseen)
                const point: PointF2D = i < 128 ? slur.calculateCurvePointAtIndex(i / 128) : slur.bezierEndPt;
                if (point.x < ink.left || point.x > ink.right) {
                    continue;
                }
                curveTop = Math.min(curveTop, point.y);
                if (point.y > ink.top - inside && point.y < ink.bottom + over - 0.1) {
                    touches = true;
                }
            }
            if (touches) {
                raise = Math.max(raise, ink.bottom + over - curveTop);
            }
        }
        return raise;
    }

    /** How far both control points move for the curve to clear ink from left to right: the most overlap (how far the
     *  curve point at y reaches into the ink and its clearance) over 3·t·(1−t); 0 when the curve clears it. Ink narrower than the
     *  samples of a wide slur stand apart, a stem, is taken at the curve's point between two of them. As osmd-dart. */
    private liftToClear(left: number, right: number, overlap: (y: number) => number): number {
        let lift: number = 0;
        let inside: boolean = false;
        for (let i: number = 1; i < 64; i++) {
            const t: number = i / 64;
            const point: PointF2D = this.calculateCurvePointAtIndex(t);
            if (point.x < left || point.x > right) {
                continue;
            }
            inside = true;
            const over: number = overlap(point.y);
            if (over <= 0) {
                continue;
            }
            lift = Math.max(lift, over / (3 * t * (1 - t)));
        }
        const middle: number = (left + right) / 2;
        for (let i: number = 1; i < 63 && !inside; i++) {
            const a: PointF2D = this.calculateCurvePointAtIndex(i / 64);
            const b: PointF2D = this.calculateCurvePointAtIndex((i + 1) / 64);
            if (a.x < middle && b.x >= middle) {
                const part: number = (middle - a.x) / (b.x - a.x);
                const t: number = (i + part) / 64;
                return Math.max(0, overlap(a.y + part * (b.y - a.y))) / (3 * t * (1 - t));
            }
        }
        return lift;
    }

    /** How far (in units) from the end of its stem a slur's end stays when it is moved off a beam (clearDrawnBeams()), how far the
     *  curve, and how far it moves at most. */
    private static readonly beamEndClearance: number = 0.5;
    private static readonly beamCurveClearance: number = 0.3;
    private static readonly beamMaxMove: number = 6;

    /** Moves the slur off the beams with notes on two staves and their stems to the slur's side, as drawn: their outer edges from the
     *  first note to the last (staff line coordinates). The layout knows such a beam only by its notes' own stem lengths
     *  (CrossStaffBeam.reservedStemLength()), the slur ended inside it or ran through it (Dvořák, Romantic Pieces No. 4, piano m7,
     *  m30, m32: the slur over the right hand down to the left hand's D3). Same as osmd-dart. */
    public clearDrawnBeams(beams: { left: number, leftY: number, right: number, rightY: number }[]): void {
        const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
        for (const beam of beams) {
            if (beam.right - beam.left < 0.1) {
                continue;
            }
            const edge: (x: number) => number = x =>
                (beam.leftY + (beam.rightY - beam.leftY) * (x - beam.left) / (beam.right - beam.left)) * outward;
            // (how far the slur's end at the point moves out; its control point stays: the curve is not to rise into the staff above)
            const endMove: (point: PointF2D) => number = point => {
                if (point.x < beam.left - 1 || point.x > beam.right + 1) {
                    return 0;
                }
                const move: number = edge(Math.min(beam.right, Math.max(beam.left, point.x))) + GraphicalSlur.beamEndClearance -
                    point.y * outward;
                return move > 0.1 && move <= GraphicalSlur.beamMaxMove ? move * outward : 0;
            };
            this.bezierStartPt = new PointF2D(this.bezierStartPt.x, this.bezierStartPt.y + endMove(this.bezierStartPt));
            this.bezierEndPt = new PointF2D(this.bezierEndPt.x, this.bezierEndPt.y + endMove(this.bezierEndPt));
            let startLift: number = 0;
            let endLift: number = 0;
            for (let i: number = 4; i <= 60; i++) {
                const t: number = i / 64;
                const point: PointF2D = this.calculateCurvePointAtIndex(t);
                if (point.x < beam.left || point.x > beam.right) {
                    continue;
                }
                const need: number = edge(point.x) + GraphicalSlur.beamCurveClearance - point.y * outward;
                if (t < 0.5) { // (by the control point nearer the place)
                    startLift = Math.max(startLift, need / (3 * t * (1 - t) * (1 - t)));
                } else {
                    endLift = Math.max(endLift, need / (3 * t * t * (1 - t)));
                }
            }
            if (startLift > 0.1 && startLift <= GraphicalSlur.beamMaxMove) {
                this.bezierStartControlPt = new PointF2D(this.bezierStartControlPt.x, this.bezierStartControlPt.y + startLift * outward);
            }
            if (endLift > 0.1 && endLift <= GraphicalSlur.beamMaxMove) {
                this.bezierEndControlPt = new PointF2D(this.bezierEndControlPt.x, this.bezierEndControlPt.y + endLift * outward);
            }
        }
    }

    /** How far (in units) liftOverGraceGroups() moves the control points at most, and of the slur's width. (With 5, a slur over F4 to E4
     *  went through the grace G4 F4 between, close before its end: Mendelssohn, Lied ohne Worte Op.109, cello m31 on the web.) */
    private static readonly graceGroupMaxLift: number = 6;
    private static readonly graceGroupMaxLiftOfWidth: number = 0.8;
    /** How far (in units) outside the grace notes before its end note a piece continued from the system before starts at least. */
    private static readonly gracePieceStart: number = 1.5;

    /**
     * How far both control points move outward for the curve to clear the grace notes before the slur's end note, with their
     * beam and their arc to that note, or, for a slur from the grace note of such an arc to a later note, that arc. They
     * share the end (start) note's staff entry, so the sky (bottom) line points of the curve leave them out: it ran through
     * the beam (Vieuxtemps, Élégie Op.30, viola part m21: G♭5 over the grace F5 G5 A5 to G♭5) or into the arc (m34); the
     * print arches the slur over them. 0 when the curve clears them or would need a loop. As osmd-dart.
     */
    private liftOverGraceGroups(staffLine: StaffLine, startNote: GraphicalNote, endNote: GraphicalNote): number {
        const ranges: number[][] = [];
        const entryX: (note: GraphicalNote) => number = note => {
            const entry: GraphicalStaffEntry = note.parentVoiceEntry.parentStaffEntry;
            return entry.parentMeasure.PositionAndShape.RelativePosition.x + entry.PositionAndShape.RelativePosition.x;
        };
        if (endNote && !endNote.sourceNote.ParentVoiceEntry?.IsGrace) {
            const end: GraphicalStaffEntry = endNote.parentVoiceEntry.parentStaffEntry;
            const xs: number[] = end.graphicalVoiceEntries.filter(gve => gve.parentVoiceEntry.IsGrace && !gve.parentVoiceEntry.GraceAfterMainNote &&
                gve.parentVoiceEntry.ParentVoice === endNote.sourceNote.ParentVoiceEntry.ParentVoice)
                .map(gve => entryX(endNote) + gve.PositionAndShape.RelativePosition.x);
            if (xs.length > 1 && startNote?.parentVoiceEntry.parentStaffEntry !== end) {
                ranges.push([Math.min(...xs), Math.max(...xs) + 0.5]);
            }
        }
        if (startNote && GraphicalSlur.graceArcOnSide(startNote, undefined, this.placement) &&
            entryX(startNote) < this.bezierEndPt.x) {
            ranges.push([this.bezierStartPt.x, entryX(startNote)]);
        }
        if (ranges.length === 0) {
            return 0;
        }
        const above: boolean = this.placement === PlacementEnum.Above;
        const outward: number = above ? -1 : 1;
        const line: number[] = above ? staffLine.SkyLine : staffLine.BottomLine;
        const staffEdge: number = above ? 0 : staffLine.StaffHeight;
        const samplingUnit: number = staffLine.SkyBottomLineCalculator.SamplingUnit;
        // A piece continued from the system before starts at the height of the grace notes' beam, right before them, and came down
        //   through the beam: it starts farther out, and goes over them from there (Brahms, Cello Sonata No. 1 I, cello m123 at the
        //   start of a system: F4 to F2 over the grace B-flat 3 D3).
        if (!startNote) {
            const edge: number = Math.max(...line.slice(Math.max(0, Math.floor(ranges[0][0] * samplingUnit)),
                                                        Math.ceil(ranges[0][1] * samplingUnit)).map(y => y * outward));
            const move: number = edge + GraphicalSlur.gracePieceStart - this.bezierStartPt.y * outward;
            if (edge > staffEdge && move > 0 && move <= GraphicalSlur.graceGroupMaxLift) {
                this.bezierStartPt = new PointF2D(this.bezierStartPt.x, this.bezierStartPt.y + move * outward);
                this.bezierStartControlPt = new PointF2D(this.bezierStartControlPt.x, this.bezierStartControlPt.y + move * outward);
            }
        }
        let lift: number = 0;
        for (let i: number = 8; i <= 56; i++) { // (not near the ends, which hardly move: there the two may meet)
            const t: number = i / 64;
            const point: PointF2D = this.calculateCurvePointAtIndex(t);
            const value: number = line[Math.floor(point.x * samplingUnit)] * outward;
            if (!(value > staffEdge) || !ranges.some(([left, right]: number[]) => point.x >= left && point.x <= right)) {
                continue;
            }
            lift = Math.max(lift, (value + GraphicalSlur.ornamentClearance - point.y * outward) / (3 * t * (1 - t)));
        }
        return lift > Math.min(GraphicalSlur.graceGroupMaxLift,
                               GraphicalSlur.graceGroupMaxLiftOfWidth * (this.bezierEndPt.x - this.bezierStartPt.x)) ? 0 : lift;
    }

    /** The width (in units) of a grace note with its stem and flag, from its notehead's left edge. */
    private static readonly graceStemRange: number = 1.6;
    /** graceStemRange of a slashed one: the slash's end stands out beyond the flag (Lalo, Cello Concerto I m67, III m140 and m148 in
     *  the app: the slur's end ran through it). */
    private static readonly graceSlashRange: number = 2;
    /** The width (in units) of the last of several grace notes with its stem, at the end of their beam. */
    private static readonly graceBeamRange: number = 1;
    /** How far (in units) moveEndOverGraceNote() moves the slur's end at most. */
    private static readonly graceNoteMaxEndMove: number = 3;
    /** A slur narrower than this (in units) has its control points moved first, by up to graceNoteShortSlurArch. */
    private static readonly graceNoteShortSlur: number = 8;
    private static readonly graceNoteShortSlurArch: number = 3;
    /** Over several grace notes the slur arches higher as well, by up to graceBeamMaxArch, where its end would move farther than this. */
    private static readonly graceBeamEndMove: number = 2.25;
    private static readonly graceBeamMaxArch: number = 3;

    /**
     * Moves the slur's end (and the control point before it) outward for the curve to clear the single grace note before its end
     * note, with the stem on the slur's side: the slur ran through the stem and flag (Sullivan, Take a Pair of Sparkling Eyes,
     * voice m30: slurs above to D♭5 with the slashed E♭5 before it; the print has them over it). So close to the end the control
     * points alone hardly move the curve. Nor do they over the end of the beam of several grace notes, where liftOverGraceGroups()
     * left it on the beam (Schubert, Arpeggione Sonata II m7, m23: F#5 to B4 over three grace notes; Saint-Saëns, Introduction et
     * Rondo capriccioso, piano m73). Not if it would take more than graceNoteMaxEndMove. As osmd-dart.
     */
    private moveEndOverGraceNote(staffLine: StaffLine, startNote: GraphicalNote, endNote: GraphicalNote): void {
        const end: GraphicalStaffEntry = endNote?.parentVoiceEntry.parentStaffEntry;
        if (!end || startNote?.parentVoiceEntry.parentStaffEntry === end || endNote.sourceNote.ParentVoiceEntry?.IsGrace) {
            return;
        }
        const above: boolean = this.placement === PlacementEnum.Above;
        const graces: GraphicalVoiceEntry[] = end.graphicalVoiceEntries.filter(gve => gve.parentVoiceEntry.IsGrace &&
            !gve.parentVoiceEntry.GraceAfterMainNote && gve.parentVoiceEntry.ParentVoice === endNote.sourceNote.ParentVoiceEntry.ParentVoice);
        if (graces.length === 0 || graces.some(grace => grace.notes.length === 0 ||
                grace.parentVoiceEntry.StemDirection !== (above ? StemDirectionType.Up : StemDirectionType.Down)) ||
            graces.length > 1 && GraphicalSlur.graceArcOnSide(endNote, startNote, this.placement)) {
            return;
        }
        const xs: number[] = graces.map(grace => end.parentMeasure.PositionAndShape.RelativePosition.x +
            end.PositionAndShape.RelativePosition.x + GraphicalSlur.graceNoteXOffset(grace.notes[0]) - 0.5); // (its head's centre)
        const left: number = Math.min(...xs);
        const outward: number = above ? -1 : 1;
        const line: number[] = above ? staffLine.SkyLine : staffLine.BottomLine;
        const staffEdge: number = above ? 0 : staffLine.StaffHeight;
        const samplingUnit: number = staffLine.SkyBottomLineCalculator.SamplingUnit;
        const range: number = graces.length > 1 ? GraphicalSlur.graceBeamRange :
            graces[0].parentVoiceEntry.GraceNoteSlash ? GraphicalSlur.graceSlashRange : GraphicalSlur.graceStemRange;
        const right: number = Math.min(Math.max(...xs) + range, this.bezierEndPt.x - 0.2);
        const archGain: (t: number) => number = t => 3 * t * (1 - t);
        const endGain: (t: number) => number = t => t * t * (3 - 2 * t);
        const needed: (gain: (t: number) => number, toIndex?: number, arch?: number) => number = (gain, toIndex = 127, higher = 0) => {
            let need: number = 0;
            for (let i: number = 32; i <= toIndex; i++) {
                const t: number = i / 128;
                const point: PointF2D = this.calculateCurvePointAtIndex(t);
                const value: number = line[Math.floor(point.x * samplingUnit)] * outward;
                if (value > staffEdge && point.x >= left && point.x <= right) {
                    need = Math.max(need, (value + GraphicalSlur.ornamentClearance - point.y * outward - higher * archGain(t)) / gain(t));
                }
            }
            return need;
        };
        // a short slur arches higher first: with its end alone moved it rose like a line from its start (over several,
        //   liftOverGraceGroups() arches it)
        const width: number = this.bezierEndPt.x - this.bezierStartPt.x;
        let arch: number = 0;
        if (graces.length === 1 && width < GraphicalSlur.graceNoteShortSlur) {
            arch = Math.min(needed(archGain, 112), GraphicalSlur.graceNoteShortSlurArch);
        } else if (graces.length > 1 && needed(endGain) > GraphicalSlur.graceBeamEndMove) {
            // a flat one over their whole beam, which took more than liftOverGraceGroups() moves it (the same measures in the full score)
            const most: number = Math.min(GraphicalSlur.graceBeamMaxArch, 0.35 * width);
            const arches: number[] = [0, 0.5, 1, 1.5, 2, 2.5, 3].filter(higher => higher <= most);
            const enough: (endMove: number) => number = endMove => arches.find(higher => needed(endGain, 127, higher) <= endMove);
            arch = enough(GraphicalSlur.graceBeamEndMove) ?? enough(GraphicalSlur.graceNoteMaxEndMove) ?? 0;
        }
        this.bezierStartControlPt = new PointF2D(this.bezierStartControlPt.x, this.bezierStartControlPt.y + arch * outward);
        this.bezierEndControlPt = new PointF2D(this.bezierEndControlPt.x, this.bezierEndControlPt.y + arch * outward);
        const move: number = needed(endGain);
        if (move > 0 && move <= GraphicalSlur.graceNoteMaxEndMove) {
            this.bezierEndControlPt = new PointF2D(this.bezierEndControlPt.x, this.bezierEndControlPt.y + outward * move);
            this.bezierEndPt = new PointF2D(this.bezierEndPt.x, this.bezierEndPt.y + outward * move);
        }
    }

    /**
     * For diagnostics only (the layout never reads them): the unbracketed tuplet numbers on the slur's side that
     * liftOverOrnaments() (lowerUnderOrnaments()) looked at in its last calculation - where the number's centre is
     * along the curve (0 at its start, 1 at its end), whether that is the slur's middle half, the move of the control
     * points it needs to go inside, and whether the slur is its tuplet's own (isOwnTuplet()) - and the move made. As in
     * osmd-dart.
     */
    public TupletNumberLiftTrace: { left: number, right: number, fraction: number, middle: boolean, lift: number, own: boolean }[] = [];
    public TupletNumberLiftApplied: number = 0;

    /** The most another tuplet's number may move the control points, see allowedLift() (for diagnostics;
     *  OwnTupletNumberLiftLimit for the slur's own tuplet). */
    public get TupletNumberLiftLimit(): number {
        return Math.min(3, 0.75 * (this.bezierEndPt.x - this.bezierStartPt.x));
    }

    private traceNumber(left: number, right: number, centre: number, middle: boolean, lift: number, own: boolean): void {
        this.TupletNumberLiftTrace.push({
            left, right, middle, lift, own,
            fraction: (centre - this.bezierStartPt.x) / (this.bezierEndPt.x - this.bezierStartPt.x),
        });
    }

    /**
     * How far liftOverOrnaments() (lowerUnderOrnaments()) moves the control points: the larger of the moves the
     * ornaments and the tuplet numbers need, each when it is modest. An ornament takes up to 1.5 units and 0.35 of the
     * slur's width; a tuplet number in the slur's middle goes inside it even under a short slur over three notes, so it
     * takes up to 3 units and 0.75 of the width (a higher, still smooth arch; Vivaldi, Un certo non so che m24: four
     * slurred sixteenth triplets, each number under its slur), and the number of the slur's own tuplet (see
     * isOwnTuplet()) up to ownTupletNumberLiftMax and ownTupletNumberWidthRatio of the width. Beyond that the ornament
     * or number goes over the slur instead. As in osmd-dart.
     */
    private allowedLift(ornamentLift: number, numberLift: number, ownNumberLift: number): number {
        const width: number = this.bezierEndPt.x - this.bezierStartPt.x;
        const ornament: number = ornamentLift <= Math.min(1.5, 0.35 * width) ? ornamentLift : 0;
        const number: number = numberLift <= Math.min(3, 0.75 * width) ? numberLift : 0;
        const own: number = ownNumberLift <= this.OwnTupletNumberLiftLimit ? ownNumberLift : 0;
        return Math.max(ornament, number, own);
    }

    /**
     * The most (in units, and of the slur's width) the slur's own tuplet's number may move the control points, see
     * allowedLift(). A slur from the first note of a tuplet to its last keeps its unbracketed number inside, under its
     * arc, in the Ricordi editions also over three close notes, where the arch is about as high as it is wide
     * (Paisiello, Il mio ben quando verrà, voice m22 and m87; Leo, Dal tuo soglio luminoso, piano m59; Vivaldi, Un certo
     * non so che m24 and m70); with the 3 units and 0.75 of the width for any number it went over the slur's end on the
     * web (its number is drawn 0.35 higher) or under a short slur in the app (m87: 3.2 over a slur 2.8 wide). The
     * tuplets of the solo vocal editions need up to 3.8 and 1.2 of the width. As in osmd-dart.
     */
    public static readonly ownTupletNumberLiftMax: number = 4;
    public static readonly ownTupletNumberWidthRatio: number = 1.25;

    public get OwnTupletNumberLiftLimit(): number {
        return Math.min(GraphicalSlur.ownTupletNumberLiftMax,
                        GraphicalSlur.ownTupletNumberWidthRatio * (this.bezierEndPt.x - this.bezierStartPt.x));
    }

    /** Whether the slur from startNote to endNote is the tuplet's own: it starts at the tuplet's first note and ends at
     *  its last (a tuplet that starts with a rest has no own slur: Piccinni, Notte dea del mistero, piano m36, whose
     *  number the print puts in a curved bracket from the rest). */
    private static isOwnTuplet(tuplet: any, startNote: GraphicalNote, endNote: GraphicalNote): boolean {
        const notes: any[] = tuplet.getNotes();
        const start: any = (startNote as VexFlowGraphicalNote)?.vfnote?.[0];
        const end: any = (endNote as VexFlowGraphicalNote)?.vfnote?.[0];
        return notes.length > 0 && start !== undefined && end !== undefined && notes[0] === start && notes[notes.length - 1] === end;
    }

    /** Whether the whole tuplet is under the slur: each of its notes is a note of one of the slur's staff entries on
     *  this staff line. Its number may then go inside off the slur's middle half, over the slur's first or last note,
     *  within the lift a number may take: a slur from the tuplet's first note on over more notes (Lotti, Pur dicesti,
     *  bocca bella, Medium High voice m70: the slur from the first triplet's first note to m71 has both 3s under its
     *  arc in the Schirmer print, the first 0.11 along the curve on the web; it went over the slur). A slur over part
     *  of the tuplet leaves it out as before (Jemand m43, m45). As in osmd-dart. */
    public coversTuplet(tuplet: any): boolean {
        const notes: any[] = tuplet.getNotes();
        if (notes.length === 0) {
            return false;
        }
        const under: Set<any> = new Set();
        for (const staffEntry of this.staffEntries) {
            for (const voiceEntry of staffEntry.graphicalVoiceEntries) {
                for (const note of voiceEntry.notes) {
                    const staveNote: any = (note as VexFlowGraphicalNote)?.vfnote?.[0];
                    if (staveNote !== undefined) {
                        under.add(staveNote);
                    }
                }
            }
        }
        return notes.every(note => under.has(note));
    }

    private liftStartNote: GraphicalNote;
    private liftEndNote: GraphicalNote;

    /**
     * After the number of a tuplet this slur covers (coversTuplet()) went over a shorter slur in it
     * (VexFlowMusicSheetCalculator.layoutFermatasOverSlurs()), lift this slur on over the number's new place (left to
     * right, top) by ornamentClearance, within the lift its numbers may take (TupletNumberLiftLimit,
     * OwnTupletNumberLiftLimit for its own tuplet) with what liftOverOrnaments() took already, and raise the sky line to
     * the new curve (Lotti, Pur dicesti, o bocca bella, Ricordi edition, voice m69 and m163: the first 3 over the slur
     * on its first two notes, under the slur over both triplets). False, and no move, when that takes more; the number
     * then goes over this slur too. Above the notes only. As in osmd-dart.
     */
    public liftOverRaisedNumber(staffLine: StaffLine, tuplet: any, left: number, top: number, right: number): boolean {
        if (this.placement !== PlacementEnum.Above) {
            return false;
        }
        const need: number = this.liftToClear(left, right, y => y - (top - GraphicalSlur.ornamentClearance));
        if (need <= 0) {
            return true;
        }
        const limit: number = GraphicalSlur.isOwnTuplet(tuplet, this.liftStartNote, this.liftEndNote)
            ? this.OwnTupletNumberLiftLimit : this.TupletNumberLiftLimit;
        if (this.TupletNumberLiftApplied + need > limit) {
            return false;
        }
        this.TupletNumberLiftApplied += need;
        this.bezierStartControlPt = new PointF2D(this.bezierStartControlPt.x, this.bezierStartControlPt.y - need);
        this.bezierEndControlPt = new PointF2D(this.bezierEndControlPt.x, this.bezierEndControlPt.y - need);
        const skyBottomLineCalculator: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
        const length: number = staffLine.SkyLine.length;
        const startIndex: number = skyBottomLineCalculator.getLeftIndexForPointX(this.bezierStartPt.x, length);
        const endIndex: number = skyBottomLineCalculator.getLeftIndexForPointX(this.bezierEndPt.x, length);
        const distance: number = this.bezierEndPt.x - this.bezierStartPt.x;
        const samplingUnit: number = skyBottomLineCalculator.SamplingUnit;
        for (let i: number = startIndex; i < endIndex; i++) {
            const diff: number = i / samplingUnit - this.bezierStartPt.x;
            const curvePoint: PointF2D = this.calculateCurvePointAtIndex(Math.abs(diff) / distance);
            let index: number = skyBottomLineCalculator.getLeftIndexForPointX(curvePoint.x, length);
            if (index >= startIndex) {
                staffLine.SkyLine[index] = Math.min(staffLine.SkyLine[index], curvePoint.y);
            }
            index++;
            if (index < length) {
                staffLine.SkyLine[index] = Math.min(staffLine.SkyLine[index], curvePoint.y);
            }
        }
        return true;
    }

    /**
     * [[liftOverOrnaments]] for a slur below the notes and the ornaments below them (a lower voice, Couperin,
     * Concerts royaux I Menuet en trio): lower both control points until the curve passes under every ornament in
     * the middle of the slur's bottom line range by ornamentClearance.
     */
    private lowerUnderOrnaments(staffLine: StaffLine, rangeStartX: number, rangeEndX: number,
                                startNote: GraphicalNote, endNote: GraphicalNote): void {
        let drop: number = 0;
        let numberDrop: number = 0;
        let ownNumberDrop: number = 0;
        this.TupletNumberLiftTrace = [];
        for (const measure of staffLine.Measures) {
            if (!(measure instanceof VexFlowMeasure)) {
                continue;
            }
            const inks: { left: number, right: number, bottom: number, number: boolean, own: boolean, covered: boolean, delayed?: boolean }[] = [
                ...measure.BelowOrnamentInk.map(ink => ({ delayed: ink.ornament.delayed, left: ink.left, right: ink.right, bottom: ink.bottom,
                                                          number: false, own: false, covered: false })),
                ...GraphicalSlur.tupletNumbersInside(measure, false).map(ink => ({
                    left: ink.left, right: ink.right, bottom: ink.bottom, number: true,
                    own: GraphicalSlur.isOwnTuplet(ink.tuplet, startNote, endNote),
                    covered: this.coversTuplet(ink.tuplet),
                })),
            ];
            for (const ink of inks) {
                const centre: number = (ink.left + ink.right) / 2;
                const middle: boolean = GraphicalSlur.isInMiddleOfSlur(centre, this.bezierStartPt.x, this.bezierEndPt.x,
                                                                       ink.delayed ? GraphicalSlur.delayedOrnamentMiddle : undefined);
                const overlap: (y: number) => number = y => ink.bottom + GraphicalSlur.ornamentClearance - y;
                if (ink.number) {
                    // (a tuplet number by the curve alone: the staff entries' boxes that bound the sky line range take in
                    //   their lyrics)
                    const need: number = this.liftToClear(ink.left, ink.right, overlap);
                    this.traceNumber(ink.left, ink.right, centre, middle, need, ink.own);
                    const inside: boolean = middle || ink.covered;
                    if (inside && ink.own) {
                        ownNumberDrop = Math.max(ownNumberDrop, need);
                    } else if (inside) {
                        numberDrop = Math.max(numberDrop, need);
                    }
                } else if (centre >= rangeStartX && centre <= rangeEndX && middle) {
                    drop = Math.max(drop, this.liftToClear(ink.left, ink.right, overlap));
                }
            }
        }
        drop = Math.max(this.allowedLift(drop, numberDrop, ownNumberDrop), this.liftOverGraceGroups(staffLine, startNote, endNote));
        this.TupletNumberLiftApplied = drop;
        if (drop !== 0) {
            this.bezierStartControlPt = new PointF2D(this.bezierStartControlPt.x, this.bezierStartControlPt.y + drop);
            this.bezierEndControlPt = new PointF2D(this.bezierEndControlPt.x, this.bezierEndControlPt.y + drop);
        }
        this.moveEndOverGraceNote(staffLine, startNote, endNote);
    }

    /**
     * The numbers of the unbracketed tuplets of the measure on the slur's side (above), which a slur over them clears
     * like an ornament: the number goes inside the slur, under its arc (Bellini, Per pietà, bell'idol mio m58, Torna,
     * vezzosa Fillide m102–105; Leo, Dal tuo soglio luminoso m1–7). A bracketed tuplet goes outside the slur, bracket
     * and number (Torna m104, L'allegro marinaro m37; VexFlowMusicSheetCalculator.layoutFermatasOverSlurs()), as does a
     * number the slur can't clear. As in osmd-dart.
     */
    private static tupletNumbersInside(measure: VexFlowMeasure, above: boolean):
        { tuplet: any, left: number, right: number, top: number, bottom: number }[] {
        return measure.TupletNumberInk.filter(ink => ink.above === above && !ink.bracketed);
    }

    /**
     * A slur's sky/bottom line range runs from the right edge of its start staff entry to the left edge of its
     * end staff entry. A grace note shares its main note's staff entry, so a slur from a grace note before its
     * main note, or to a grace note after it, left out the main note under the slur and the ornament over it
     * (Couperin, Concerts royaux I Prelude m7). Start (end) the range at the grace note itself instead, when the
     * main note has an ornament near the middle of the slur (within a fifth of its width, see [[isInMiddleOfSlur]]).
     * Off the middle, the slur's tangents would see the ornament near one end and throw a steep, lopsided arch over
     * it; the ornament goes over the slur instead (VexFlowMusicSheetCalculator.layoutOrnament()).
     */
    private static readonly graceRangeMargin: number = 0.5;
    /** The margin for an ornament between two notes, which isn't over the start or end note although near it: a turn after the first note
     *  of a slur went over the slur (Mendelssohn, Lied ohne Worte Op.109, cello ossia m2; inside in the print). */
    private static readonly delayedOrnamentMiddle: number = 0.15;
    private static readonly graceRangeMiddle: number = 0.4;

    /**
     * Whether x is in the middle of the slur from startX to endX: at least margin of its width from either end. A
     * slur keeps an ornament in its middle half inside it; it can't clear one near its start or end without a steep
     * arch, so such an ornament goes over the slur (VexFlowMusicSheetCalculator.layoutOrnament()).
     */
    private static isInMiddleOfSlur(x: number, startX: number, endX: number, margin: number = 0.25): boolean {
        const fraction: number = (x - startX) / (endX - startX);
        return fraction >= margin && fraction <= 1 - margin;
    }

    /** Whether a note of the entry has an ornament on the slur's side near the middle of the slur from startX to endX. */
    private hasOrnamentInMiddle(entry: GraphicalStaffEntry, startX: number, endX: number): boolean {
        const measure: VexFlowMeasure = entry.parentMeasure as VexFlowMeasure;
        const inks: { ornament: any, left: number, right: number }[] =
            this.placement === PlacementEnum.Below ? measure?.BelowOrnamentInk : measure?.OrnamentInk;
        if (!inks) {
            return false;
        }
        const notes: any[] = entry.graphicalVoiceEntries.map(gve => (gve as any).vfStaveNote).filter(note => note);
        return inks.some(ink => notes.indexOf(ink.ornament.getNote()) >= 0 &&
            GraphicalSlur.isInMiddleOfSlur((ink.left + ink.right) / 2, startX, endX, GraphicalSlur.graceRangeMiddle));
    }

    private graceRangeStartX(rangeStartX: number, startNote: GraphicalNote, startX: number, endX: number): number {
        const entry: GraphicalStaffEntry = this.staffEntries[0];
        if (this.graceStart || entry === this.staffEntries[this.staffEntries.length - 1] ||
            !startNote?.sourceNote.ParentVoiceEntry?.IsGrace ||
            !this.startsAtMainStem && !this.hasOrnamentInMiddle(entry, startX, endX)) {
            return rangeStartX;
        }
        return Math.min(rangeStartX, startX + GraphicalSlur.graceRangeMargin);
    }

    private graceRangeEndX(rangeEndX: number, endNote: GraphicalNote, startX: number, endX: number): number {
        const entry: GraphicalStaffEntry = this.staffEntries[this.staffEntries.length - 1];
        if (this.graceEnd || entry === this.staffEntries[0] ||
            !endNote?.sourceNote.ParentVoiceEntry?.IsGrace || !this.hasOrnamentInMiddle(entry, startX, endX)) {
            return rangeEndX;
        }
        return Math.max(rangeEndX, endX - GraphicalSlur.graceRangeMargin);
    }

    /** Space (in units) an [[calculateInnerChordCurve]] slur keeps from the ink of its chords (dots, accidentals): innerSlurGap,
     *  less between close chords, down to innerSlurMinGap for a curve innerSlurMinWidth wide. */
    private static readonly innerSlurGap: number = 0.3;
    private static readonly innerSlurMinGap: number = 0.1;
    private static readonly innerSlurMinWidth: number = 0.4;
    /** The width under which such a slur keeps less than innerSlurGap, and ends under the accidentals beside its end note and under
     *  its notehead (see [[innerSlurEnd]]). */
    private static readonly innerSlurWidth: number = 1.5;
    /** How far (in units) a slur from an inner note of a chord whose outer note on its side has a curve to the same chord goes
     *  beyond the chord's curve when there is no room between the chords (see [[calculateInnerChordCurve]]). */
    private static readonly innerSlurOutsideShift: number = 1.0;
    /** Set by [[calculateInnerChordCurve]] for a slur that belongs between the chords but has no room there: calculateCurve()
     *  places it innerSlurOutsideShift beyond the chord's outer curve. */
    private innerChordCurveOutside: boolean = false;
    /** Distance (in units) of an [[calculateInnerChordCurve]] slur's end point from the centre line of its notehead. */
    private static readonly innerSlurYOffset: number = 0.3;
    /** The most of it under an accidental, and how far and how deep under its end notehead a slur ends without room beside it (see
     *  [[innerSlurEnd]]). */
    private static readonly innerSlurMaxYOffset: number = 0.75;
    private static readonly innerSlurUnderHead: number = 0.5;
    private static readonly innerSlurUnderHeadYOffset: number = 0.6;
    /** Height (in units) of an [[calculateInnerChordCurve]] slur: 0.12 of its width, between these. */
    private static readonly innerSlurMinHeight: number = 0.4;
    private static readonly innerSlurMaxHeight: number = 0.8;

    /**
     * A slur from an inner note of a chord to the next chord of its voice, when a note of the chord further on the
     * slur's side has its own slur (or tie) on that side to the same chord: it goes between the two chords, from the
     * notehead of its start note to the notehead of its end note, like a tie, inside the outer curve. Both slurs had
     * the end points of the chord's outer note, the inner slur lying on the outer one (Bononcini, Deh piu a me, piano
     * m8: slurs below from Eb4 and Ab4, m12 and m19: slurs above from Bb4 and Db5; m2: a slur below from Bb4 under the
     * tie of Eb4; solo vocal verification 2, X5). The print draws the inner slur between the chords; so does Gould
     * (Behind Bars, slurs for two parts in chords) - the outer slur keeps its place outside the chord. Only between
     * neighbouring staff entries, with room between the chords. Same as osmd-dart.
     *
     * Likewise two slurs that would be read as another curve, or cross one, around the chords: see isAcrossRepeatedNote() and
     * isUnderTiedNoteAtEnd().
     */
    private calculateInnerChordCurve(slurStartNote: GraphicalNote, slurEndNote: GraphicalNote): boolean {
        this.innerChordCurveOutside = false;
        if (this.graceStart || this.graceEnd || this.isCrossStaffPiece || this.isVoltaPiece || this.slur.isCrossed()) {
            return false;
        }
        const split: boolean = this.staffEntries.length === 1 && Boolean(slurStartNote) !== Boolean(slurEndNote);
        const outgoing: boolean = Boolean(slurStartNote);
        if (split) {
            slurStartNote ??= this.otherChordNote(this.slur.StartNote);
            slurEndNote ??= this.otherChordNote(this.slur.EndNote);
        } else if (this.staffEntries.length < 2) {
            return false;
        }
        if (!slurStartNote || !slurEndNote ||
            !split && this.staffEntries.length > 2 && !this.onlyOtherVoicesAside(slurStartNote, slurEndNote) ||
            !this.hasOuterCurveInChord(slurStartNote, slurEndNote) &&
            (split || !this.isAcrossRepeatedNote(slurStartNote, slurEndNote) && !this.isUnderTiedNoteAtEnd(slurStartNote, slurEndNote))) {
            return false;
        }
        const startVf: any = (slurStartNote as VexFlowGraphicalNote).vfnote?.[0];
        const endVf: any = (slurEndNote as VexFlowGraphicalNote).vfnote?.[0];
        if (!startVf?.preFormatted || !endVf?.preFormatted) {
            return false;
        }
        const width: number = GraphicalSlur.headToHeadNoteheadWidth;
        const startHeadLeft: number = GraphicalSlur.noteheadLeftInStaffLine(slurStartNote);
        const endHeadLeft: number = GraphicalSlur.noteheadLeftInStaffLine(slurEndNote);
        // after the dots of the start chord, before the accidentals of the end chord; closer to them between close chords: the
        //   app's first screen has the eighth chords of Bononcini m2, m12, m19 1.1 apart, and the inner slurs (with the gap and
        //   a width of at least 1 before) lay on the outer ones (Parisotti, P04-X3b). Same as osmd-dart.
        // (from a head displaced left of a stem-down chord's stem, after the heads right of it: Saint-Saëns, Introduction et Rondo
        //   capriccioso, piano m24: F3 beside the G3)
        const startHead: any = startVf.note_heads?.[(slurStartNote as VexFlowGraphicalNote).vfnoteIndex];
        const displacedLeft: number = startHead?.isDisplaced?.() && startVf.getStemDirection() === VF.Stem.DOWN ?
            (startVf.getNoteHeadBeginX() - startHead.getAbsoluteX()) / unitInPixels : 0;
        const inkRight: number = startHeadLeft + Math.max(0, displacedLeft) + width + startVf.getMetrics().modRightPx / unitInPixels;
        let inkLeft: number = endHeadLeft - endVf.getMetrics().modLeftPx / unitInPixels;
        // At a break each piece needs a gap only at its own note. Check both spans so that both pieces
        // use the same fallback. Allow the incoming arc to use the padding after the clef and key.
        let left: number = inkRight;
        let right: number = inkLeft;
        let endOffset: number = GraphicalSlur.innerSlurYOffset;
        if (split) {
            const line: StaffLine = slurStartNote.parentVoiceEntry.parentStaffEntry.parentMeasure.ParentStaffLine;
            const measure: GraphicalMeasure = slurEndNote.parentVoiceEntry.parentStaffEntry.parentMeasure;
            if (!(measure instanceof VexFlowMeasure)) {
                return false;
            }
            const x: number = measure.PositionAndShape.RelativePosition.x;
            const glyphsEnd: number = x + (measure.beginGlyphsEnd() - measure.getVFStave().getX()) / unitInPixels;
            // Aim for a 1.8-space arc, leaving 0.2 after the last glyph and the usual gap at the head.
            const targetX: number = inkLeft - GraphicalSlur.innerSlurGap - 1.8;
            const incomingX: number = Math.max(glyphsEnd + 0.2, Math.min(x + measure.beginInstructionsWidth, targetX));
            ({x: inkLeft, offset: endOffset} = this.innerSlurEnd(slurEndNote, endVf, incomingX, inkLeft, endHeadLeft));
            const outgoingX: number = line.PositionAndShape.Size.width;
            const minimum: number = GraphicalSlur.innerSlurMinWidth + GraphicalSlur.innerSlurMinGap;
            if (Math.min(outgoingX - inkRight, inkLeft - incomingX) < minimum - 1e-9) {
                this.innerChordCurveOutside = true;
                return false;
            }
            if (outgoing) {
                right = outgoingX;
            } else {
                left = incomingX;
                right = inkLeft;
            }
        } else {
            ({x: right, offset: endOffset} = this.innerSlurEnd(slurEndNote, endVf, left, inkLeft, endHeadLeft));
        }
        const room: number = (right - left - GraphicalSlur.innerSlurWidth) / (split ? 1 : 2);
        const gap: number = Math.max(GraphicalSlur.innerSlurMinGap, Math.min(GraphicalSlur.innerSlurGap, room));
        const startX: number = split && !outgoing ? left : left + gap;
        const endX: number = split && outgoing ? right : right - gap;
        const curveWidth: number = endX - startX;
        if (curveWidth < GraphicalSlur.innerSlurMinWidth - 1e-9) {
            // no room between the chords: beyond the chord's outer curve, not on it
            this.innerChordCurveOutside = true;
            return false;
        }
        const side: number = this.placement === PlacementEnum.Below ? 1 : -1;
        // Use only local staff coordinates for a split arc, even when the next system changes clef.
        const startY: number = GraphicalSlur.noteYInStaffLine(outgoing ? slurStartNote : slurEndNote) +
            side * (split && !outgoing ? endOffset : GraphicalSlur.innerSlurYOffset);
        const endY: number = split ? startY : GraphicalSlur.noteYInStaffLine(slurEndNote) + side * endOffset;
        const height: number = Math.min(GraphicalSlur.innerSlurMaxHeight, split ? 0.16 * curveWidth :
                                        Math.max(Math.min(GraphicalSlur.innerSlurMinHeight, 0.5 * curveWidth), 0.12 * curveWidth));
        // a cubic curve with both control points d beyond the chord reaches 0.75·d beyond it in the middle
        const controlOffset: number = side * height / 0.75;
        this.bezierStartPt = new PointF2D(startX, startY);
        this.bezierStartControlPt = new PointF2D(startX + curveWidth / 4, startY + (endY - startY) / 4 + controlOffset);
        this.bezierEndControlPt = new PointF2D(endX - curveWidth / 4, endY - (endY - startY) / 4 + controlOffset);
        this.bezierEndPt = new PointF2D(endX, endY);
        return true;
    }

    /**
     * Where an inner chord slur from left that would get narrower than innerSlurWidth before the end chord's ink (inkLeft) ends
     * instead: its x and how far from the centre line of its notehead. Between close chords, or before a wide accidental of
     * another note of the end chord, it was a hook of half a space, or found no room and went outside the chord, along the tie
     * there (Schubert, Arpeggione Sonata I, piano m9: G#4 to A4; III m90: G#4 to A4 under the sharp of C#5). The print has it
     * pass under the accidentals of the notes further from its side up to the notehead, and end under the head where no other
     * head is close on that side. Same as osmd-dart's _innerSlurEnd().
     */
    private innerSlurEnd(endNote: GraphicalNote, endVf: any, left: number, inkLeft: number, headLeft: number): { x: number, offset: number } {
        const needed: number = GraphicalSlur.innerSlurWidth + 2 * GraphicalSlur.innerSlurMinGap;
        const beside: { x: number, offset: number } = { x: inkLeft, offset: GraphicalSlur.innerSlurYOffset };
        const line: number = endVf.keyProps?.[(endNote as VexFlowGraphicalNote).vfnoteIndex]?.line;
        if (inkLeft - left >= needed || line === undefined) {
            return beside;
        }
        const side: number = this.placement === PlacementEnum.Below ? 1 : -1;
        let { x, offset } = beside;
        if (inkLeft < headLeft - 1e-6) {
            if (endVf.getMetrics().leftDisplacedHeadPx > 0 || endVf.getModifiers().some((modifier: any) =>
                modifier.getCategory() !== "accidentals" && modifier.getPosition?.() === VF.Modifier.Position.LEFT)) {
                return beside;
            }
            for (const sign of endVf.modifierContext?.getModifiers("accidentals") ?? []) {
                const signLine: number = sign.getNote()?.keyProps?.[sign.getIndex()]?.line;
                if (signLine === undefined) {
                    continue;
                }
                const distance: number = side * (line - signLine); // outward from the end note's head
                const flat: boolean = sign.type === "b" || sign.type === "bb";
                if (distance > -0.25) {
                    if (distance - (flat ? (side > 0 ? 1.75 : 0.7) : 1.4) < 1.25) {
                        return beside;
                    }
                } else {
                    offset = Math.max(offset, distance + (flat ? (side > 0 ? 0.7 : 1.75) : 1.4) + 0.15);
                }
            }
            if (offset > GraphicalSlur.innerSlurMaxYOffset) {
                return beside;
            }
            x = headLeft;
        }
        if (x - left >= needed || side > 0 && endVf.hasStem() && endVf.getStemDirection() === VF.Stem.DOWN) {
            return { x, offset }; // (a stem down stands at the left of the head, in the way below it)
        }
        const headClose: boolean = endNote.parentVoiceEntry.parentStaffEntry.graphicalVoiceEntries.some((gve: GraphicalVoiceEntry) => {
            const note: any = (gve as VexFlowVoiceEntry).vfStaveNote;
            return !gve.parentVoiceEntry.IsGrace && note?.keyProps && !note.isRest() && note.keyProps.some((key: any) => {
                const distance: number = side * (line - key.line);
                return distance > -0.75 && distance < 1.4 && distance !== 0;
            });
        });
        if (headClose) {
            return { x, offset };
        }
        return {
            x: x + Math.min(GraphicalSlur.innerSlurUnderHead, needed - (x - left)),
            offset: Math.max(offset, GraphicalSlur.innerSlurUnderHeadYOffset)
        };
    }

    /** Whether the last calculateCurve() drew the slur under a tie of another voice (see [[calculateUnderTieCurve]]).
     *  For diagnostics and tests. */
    public IsUnderTie: boolean = false;
    /** Space (in units) an [[calculateUnderTieCurve]] slur keeps from the tie over it. */
    private static readonly underTieGap: number = 0.5;
    /** The least height (in units) of such a slur over the line from its start to its end. */
    private static readonly underTieMinHeight: number = 0.4;

    /**
     * A slur above between two chords of a lower voice, stems down, under a held note of another voice that is higher and tied
     * on past the slur's end: the print draws it inside the tie, close to its own notes (Rachmaninoff, Cello Sonata Op.19 IV,
     * piano m70 and m252: the slur D5/F#5 - E5/G5 under the tie of the whole note A5). Around the tie, which the sky line has, it
     * rose steeply beside the whole note and fell through the tie to its end. Only without other notes or rests between or
     * over the slur's notes, and with room under the tie; else as before. Same as osmd-dart.
     */
    private calculateUnderTieCurve(slurStartNote: GraphicalNote, slurEndNote: GraphicalNote, staffLine: StaffLine): boolean {
        if (this.placement !== PlacementEnum.Above || !slurStartNote || !slurEndNote || this.graceStart || this.graceEnd ||
            this.isCrossStaffPiece || this.isVoltaPiece || this.crossStaffCurve || this.pieceSide !== undefined || this.slur.isCrossed() ||
            this.staffEntries.length !== 2) {
            return false;
        }
        const startEntry: GraphicalVoiceEntry = slurStartNote.parentVoiceEntry;
        const endEntry: GraphicalVoiceEntry = slurEndNote.parentVoiceEntry;
        const printed: (note: GraphicalNote) => boolean = note => note.sourceNote.PrintObject;
        if ([startEntry, endEntry].some(entry => entry.parentVoiceEntry.IsGrace ||
            entry.parentVoiceEntry.StemDirection !== StemDirectionType.Down) ||
            endEntry.parentStaffEntry.graphicalVoiceEntries.some(entry => entry !== endEntry && entry.notes.some(printed))) {
            return false;
        }
        const top: (entry: GraphicalVoiceEntry) => number = entry =>
            Math.min(...entry.notes.filter(printed).map(note => GraphicalSlur.noteYInStaffLine(note))) - 0.5;
        const others: GraphicalNote[] = startEntry.parentStaffEntry.graphicalVoiceEntries.filter(entry => entry !== startEntry)
            .flatMap(entry => entry.notes.filter(printed));
        // the lowest note over the slur's first chord: it has to be tied on past the slur's end
        const over: GraphicalNote[] = others.filter(note => GraphicalSlur.noteYInStaffLine(note) < top(startEntry));
        if (over.length === 0 || others.some(note => note.sourceNote.isRest())) {
            return false;
        }
        const held: GraphicalNote = over.reduce((a, b) => GraphicalSlur.noteYInStaffLine(b) > GraphicalSlur.noteYInStaffLine(a) ? b : a);
        const tie: Tie = held.sourceNote.NoteTie;
        const next: Note = tie?.Notes[tie.Notes.indexOf(held.sourceNote) + 1];
        if (!next || !slurEndNote.sourceNote.getAbsoluteTimestamp().lt(next.getAbsoluteTimestamp()) ||
            tie.getTieDirection(held.sourceNote) === PlacementEnum.Below) {
            return false;
        }
        const width: number = GraphicalSlur.headToHeadNoteheadWidth;
        const headOffset: number = GraphicalSlur.headToHeadYOffset + this.rules.SlurNoteHeadYOffset - 0.5; // over the top of a notehead
        const heldRight: number = GraphicalSlur.noteheadLeftInStaffLine(held) +
            ((held as VexFlowGraphicalNote).vfnote?.[0] as any)?.getGlyphWidth?.() / unitInPixels;
        const centre: (entry: GraphicalVoiceEntry) => number = entry =>
            Math.min(...entry.notes.filter(printed).map(note => GraphicalSlur.noteheadLeftInStaffLine(note))) + width / 2;
        const startX: number = Math.max(centre(startEntry), heldRight + 0.3);
        const endX: number = centre(endEntry);
        const startY: number = top(startEntry) - headOffset;
        const endY: number = top(endEntry) - headOffset;
        const curveWidth: number = endX - startX;
        if (!(curveWidth > 2 * width)) {
            return false;
        }
        // the tie's inner edge, as VF.StaveTie draws it: from beside the held notehead to the next one or the end of the staff
        const nextMeasure: GraphicalMeasure = staffLine.Measures.find(measure =>
            measure.parentSourceMeasure === next.SourceMeasure);
        const nextNote: GraphicalNote = nextMeasure?.staffEntries.map(entry => entry.findGraphicalNoteFromNote(next)).find(note => note);
        const tieLeft: number = heldRight + 0.3;
        const tieRight: number = nextNote ? GraphicalSlur.noteheadLeftInStaffLine(nextNote) - 0.3 : staffLine.PositionAndShape.Size.width;
        const tieY: number = GraphicalSlur.noteYInStaffLine(held) - 0.7;
        const [inner]: number[] = (VF.StaveTie as any).curveControlPoints((tieRight - tieLeft) * unitInPixels);
        const tieAt: (x: number) => number = x => {
            const t: number = Math.max(0, Math.min(1, (x - tieLeft) / (tieRight - tieLeft)));
            return tieY - 2 * t * (1 - t) * inner / unitInPixels;
        };
        for (let height: number = Math.max(0.6, Math.min(1.3, 0.08 * curveWidth)); height >= GraphicalSlur.underTieMinHeight; height -= 0.05) {
            let clear: boolean = true;
            for (let i: number = 0; i <= 20 && clear; i++) {
                const t: number = i / 20;
                const share: number = 3 * t * (1 - t) * (1 - t) * 0.25 + 3 * t * t * (1 - t) * 0.75 + t * t * t;
                const y: number = startY + share * (endY - startY) - 3 * t * (1 - t) * height / 0.75;
                clear = y >= tieAt(startX + share * curveWidth) + GraphicalSlur.underTieGap;
            }
            if (clear) {
                const control: number = height / 0.75;
                this.bezierStartPt = new PointF2D(startX, startY);
                this.bezierStartControlPt = new PointF2D(startX + curveWidth / 4, startY + (endY - startY) / 4 - control);
                this.bezierEndControlPt = new PointF2D(endX - curveWidth / 4, endY - (endY - startY) / 4 - control);
                this.bezierEndPt = new PointF2D(endX, endY);
                return true;
            }
        }
        return false;
    }

    /** Whether the last calculateCurve() drew the slur under the other voice's notes (see [[calculateUnderOtherVoiceCurve]]).
     *  For diagnostics and tests. */
    public IsUnderOtherVoice: boolean = false;
    /** Space (in units) an [[calculateUnderOtherVoiceCurve]] slur keeps from the noteheads over it, or where that is too much. */
    private static readonly underOtherVoiceGaps: number[] = [0.15, 0.05];
    /** How far over the highest notehead of its line (in units) such a slur comes in from the system before. */
    private static readonly underOtherVoiceEntryHeight: number = 1.5;
    /** The least space (in units) between the noteheads of both voices for one under a voice that leaves the staff. */
    private static readonly underLeavingVoiceSpace: number = 2;
    /** The heights of its control points over the line from its start to its end (in units): the least and the most tried. */
    private static readonly underOtherVoiceMinHeight: number = -0.6;
    private static readonly underOtherVoiceMaxHeight: number = 3;

    /**
     * A slur above that leaves its voice for a lower one on the way: from some staff entry on, its line goes on in the end
     * note's voice, and the voice above it has notes of its own (Franck, Violin Sonata IV, piano m179-181: the slur over the
     * half note chords F4/A4 - F#4/C5 - F4/A4 - E4/A4, the last two with their stems down under a new upper voice, F5 E5 | E5).
     * The print draws it under the upper voice's noteheads, from beside the stem of its first chord to its last chord, through
     * the stems. Over all notes it rose above the upper voice's own slur and came down through the notehead E5, and seemed to
     * end there. Not where the end note's voice already sounds under the slur's first note (two voices from the start), nor
     * where the voices only meet at the end note, nor a slur below: prints draw these around the other voice (Torelli, Tu lo
     * sai, Schirmer, piano m14-16; Enesco, Concertstück, piano m5-6). Nor to a chord with an
     * accidental: the slur ended in it, beside the notehead (Debussy, Le Balcon, piano m2-3). Without room between the noteheads the slur goes around
     * them as before. Of a slur over a system break only the piece to the end note. Same as osmd-dart.
     *
     * Also a slur above the lower of two voices from the start, both chords with their stems down, where the upper voice goes on
     * in the instrument's other staff before the end note (Joachim, Hebräische Melodien Op.9 III, piano m163-164: the bass octaves
     * G - G# | A under F3 E3, whose voice goes on with D4/D5 in the right hand). Around the two notes it rose steeply through the
     * upper voice's stem and fell to the end note, which has no other voice over it. Only with two spaces between the noteheads
     * of the voices: with less the curve is almost straight or doesn't fit, and the same figure looked different from measure to
     * measure (Schumann, Waldesgespräch, piano m15-24). Of such a slur over a system break also the piece from the start note.
     */
    private calculateUnderOtherVoiceCurve(slurStartNote: GraphicalNote, slurEndNote: GraphicalNote, staffLine: StaffLine): boolean {
        if (this.placement !== PlacementEnum.Above || !this.slur.StartNote || !this.slur.EndNote || this.graceStart || this.graceEnd ||
            this.isCrossStaffPiece || this.isVoltaPiece || this.crossStaffCurve || this.pieceSide !== undefined || this.slur.isCrossed()) {
            return false;
        }
        const startEntry: VoiceEntry = this.slur.StartNote.ParentVoiceEntry;
        const endEntry: VoiceEntry = slurEndNote ? slurEndNote.parentVoiceEntry.parentVoiceEntry : this.slur.EndNote.ParentVoiceEntry;
        const endVoice: Voice = endEntry.ParentVoice;
        const printed: (note: Note) => boolean = note => note.PrintObject && !note.isRest();
        if (startEntry.IsGrace || endEntry.IsGrace || endEntry.StemDirection !== StemDirectionType.Down) {
            return false;
        }
        // the voice over the slur's: the one it leaves, or the one that leaves the staff
        const leaving: Voice = startEntry.ParentVoice === endVoice ? this.upperVoiceLeavingStaff(slurStartNote, endEntry) : undefined;
        const upperVoice: Voice = leaving ?? startEntry.ParentVoice;
        if (upperVoice === endVoice || !leaving && !slurEndNote || !leaving &&
            startEntry.ParentSourceStaffEntry.VoiceEntries.some(entry => entry.ParentVoice === endVoice && entry.Notes.some(printed))) {
            return false;
        }
        const endVf: any = (slurEndNote as VexFlowGraphicalNote)?.vfnote?.[0];
        if (slurEndNote && (!endVf?.preFormatted || endVf.getMetrics().modLeftPx > 0)) {
            return false; // (an accidental or a fingering before the end chord)
        }
        // the noteheads of the slur's own line (first the start note's voice, then the end note's) and those over it
        type Heads = { left: number, right: number, top: number, bottom: number };
        const width: number = GraphicalSlur.headToHeadNoteheadWidth;
        const own: Heads[] = [];
        const over: Heads[] = [];
        const last: number = this.staffEntries.length - 1;
        let start: Heads;
        let end: Heads;
        let changed: boolean = !!leaving; // the line has gone on in the end note's voice, under the other one
        for (let index: number = 0; index <= last; index++) {
            let lower: Heads;
            let upper: Heads;
            for (const voiceEntry of this.staffEntries[index].graphicalVoiceEntries) {
                const notes: GraphicalNote[] = voiceEntry.notes.filter(note => printed(note.sourceNote));
                if (voiceEntry.parentVoiceEntry.IsGrace || notes.length === 0) {
                    continue;
                }
                const ys: number[] = notes.map(note => GraphicalSlur.noteYInStaffLine(note));
                const lefts: number[] = notes.map(note => GraphicalSlur.noteheadLeftInStaffLine(note));
                const heads: Heads = {
                    left: Math.min(...lefts), right: Math.max(...lefts) + width, top: Math.min(...ys) - 0.5, bottom: Math.max(...ys) + 0.5
                };
                if (voiceEntry.parentVoiceEntry.ParentVoice === endVoice) {
                    lower = heads;
                } else if (voiceEntry.parentVoiceEntry.ParentVoice === upperVoice) {
                    upper = heads;
                } else {
                    return false; // (a third voice)
                }
            }
            if (lower && upper) {
                if (upper.bottom + (leaving ? GraphicalSlur.underLeavingVoiceSpace - 1e-6 : 0) > lower.top) {
                    return false;
                }
                changed ||= index < last;
            }
            if (index === last && slurEndNote) {
                if (!changed || !lower || !upper !== !!leaving) {
                    return false;
                }
                end = lower;
                if (upper) {
                    over.push(upper);
                }
            } else if (index === 0 && slurStartNote) {
                start = leaving ? lower : upper;
                if (leaving) {
                    if (!upper) {
                        return false;
                    }
                    over.push(upper);
                }
            } else if (!changed) {
                if (upper) {
                    own.push(upper);
                }
            } else {
                if (lower) {
                    own.push(lower);
                }
                if (upper) {
                    over.push(upper);
                }
            }
        }
        if (slurStartNote && !start) {
            return false;
        }
        const headOffset: number = GraphicalSlur.headToHeadYOffset + this.rules.SlurNoteHeadYOffset - 0.5; // over the top of a notehead
        // (to the left of its last notehead, at its top, as in the print: over its middle the curve had to be almost straight to pass
        //   under the upper voice's notehead there)
        // (without a notehead over it, over its middle; at the end of the system, as high as over the last notehead there)
        const endX: number = !end ? staffLine.PositionAndShape.Size.width : leaving ? (end.left + end.right) / 2 : end.left - 0.1;
        const endY: number = !end ? (own[own.length - 1] ?? start).top - headOffset : leaving ? end.top - headOffset : end.top;
        let startX: number;
        let startY: number;
        if (start) {
            const stemUp: boolean = startEntry.StemDirection === StemDirectionType.Up;
            startX = stemUp ? start.right + 0.2 : (start.left + start.right) / 2;
            startY = start.top - headOffset;
        } else {
            startX = this.pieceStartX() ?? this.continuedPieceStartX();
            startY = Math.min(end.top, ...own.map(heads => heads.top)) - GraphicalSlur.underOtherVoiceEntryHeight;
        }
        const curveWidth: number = endX - startX;
        if (!(curveWidth > 2 * width)) {
            return false;
        }
        const height: number = start ? Math.max(0.4, Math.min(1.2, 0.08 * curveWidth)) / 0.75 : 0.3;
        // the points of the curve at the noteheads: [height of the line from start to end, weights of both control points]
        type Limit = { line: number, first: number, second: number, y: number };
        const above: Limit[] = [];
        const below: Limit[] = [];
        const samples: number = 100;
        for (let i: number = 1; i < samples; i++) {
            const t: number = i / samples;
            const first: number = 3 * t * (1 - t) * (1 - t);
            const second: number = 3 * t * t * (1 - t);
            const share: number = first * 0.3 + second * 0.7 + t * t * t; // of the way from start to end
            const x: number = startX + share * curveWidth;
            const line: number = startY + share * (endY - startY);
            for (const [heads, limits] of [[own, above], [over, below]] as [Heads[], Limit[]][]) {
                for (const head of heads) {
                    if (x >= head.left - 0.1 && x <= head.right + 0.1) {
                        limits.push({ line, first, second, y: limits === above ? head.top : head.bottom });
                    }
                }
            }
        }
        for (const gap of GraphicalSlur.underOtherVoiceGaps) {
            let best: number[];
            let bestCost: number = Infinity;
            const steps: number = Math.round((GraphicalSlur.underOtherVoiceMaxHeight - GraphicalSlur.underOtherVoiceMinHeight) / 0.1);
            for (let i: number = 0; i <= steps; i++) {
                for (let j: number = 0; j <= steps; j++) {
                    const h1: number = GraphicalSlur.underOtherVoiceMinHeight + i * 0.1;
                    const h2: number = GraphicalSlur.underOtherVoiceMinHeight + j * 0.1;
                    const cost: number = (h1 - height) * (h1 - height) + (h2 - height) * (h2 - height);
                    if (cost >= bestCost - 1e-9) {
                        continue;
                    }
                    const y: (limit: Limit) => number = limit => limit.line - limit.first * h1 - limit.second * h2;
                    if (above.every(limit => y(limit) + gap <= limit.y) &&
                        below.every(limit => y(limit) - GraphicalSlur.thickness - gap >= limit.y)) {
                        best = [h1, h2];
                        bestCost = cost;
                    }
                }
            }
            if (best) {
                this.bezierStartPt = new PointF2D(startX, startY);
                this.bezierStartControlPt = new PointF2D(startX + 0.3 * curveWidth, startY + 0.3 * (endY - startY) - best[0]);
                this.bezierEndControlPt = new PointF2D(startX + 0.7 * curveWidth, startY + 0.7 * (endY - startY) - best[1]);
                this.bezierEndPt = new PointF2D(endX, endY);
                if (!slurEndNote) {
                    this.continuedEndY = endY;
                }
                return true;
            }
        }
        return false;
    }

    /** The other voice over the slur's first chord, both with a stem of their own direction, if that voice's next notes before the
     *  slur's end or at it are in another staff (see [[calculateUnderOtherVoiceCurve]]). */
    private upperVoiceLeavingStaff(slurStartNote: GraphicalNote, endEntry: VoiceEntry): Voice {
        const startEntry: VoiceEntry = this.slur.StartNote.ParentVoiceEntry;
        if (!slurStartNote || startEntry.StemDirection !== StemDirectionType.Down) {
            return undefined;
        }
        const others: VoiceEntry[] = startEntry.ParentSourceStaffEntry.VoiceEntries.filter(entry => !entry.IsGrace &&
            entry.ParentVoice !== startEntry.ParentVoice && entry.Notes.some(note => note.PrintObject && !note.isRest()));
        if (others.length !== 1 || others[0].StemDirection !== StemDirectionType.Up) {
            return undefined;
        }
        const voice: Voice = others[0].ParentVoice;
        const staff: Staff = startEntry.ParentSourceStaffEntry.ParentStaff;
        const start: number = startEntry.ParentSourceStaffEntry.AbsoluteTimestamp.RealValue;
        const end: number = endEntry.ParentSourceStaffEntry.AbsoluteTimestamp.RealValue;
        return voice.VoiceEntries.some(entry => {
            const time: number = entry.ParentSourceStaffEntry.AbsoluteTimestamp.RealValue;
            return time > start && time <= end && !entry.IsGrace && entry.ParentSourceStaffEntry.ParentStaff !== staff &&
                entry.Notes.some(note => note.PrintObject && !note.isRest());
        }) ? voice : undefined;
    }

    /** Whether the staff entries between the two chords hold only other voices' notes and rests beyond the room of an inner
     *  curve (calculateInnerChordCurve()) between the two noteheads (Fauré, Élégie, piano m16: the octave G2/G1 on the offbeat
     *  below the left hand's chords). */
    private onlyOtherVoicesAside(slurStartNote: GraphicalNote, slurEndNote: GraphicalNote): boolean {
        const voice: Voice = slurStartNote.sourceNote.ParentVoiceEntry.ParentVoice;
        const startY: number = GraphicalSlur.noteYInStaffLine(slurStartNote);
        const endY: number = GraphicalSlur.noteYInStaffLine(slurEndNote);
        const above: boolean = this.placement === PlacementEnum.Above;
        const top: number = Math.min(startY, endY) - (above ? 1 + GraphicalSlur.innerSlurMaxHeight : 0);
        const bottom: number = Math.max(startY, endY) + (above ? 0 : 1 + GraphicalSlur.innerSlurMaxHeight);
        for (const entry of this.staffEntries.slice(1, -1)) {
            for (const voiceEntry of entry.graphicalVoiceEntries) {
                if (voiceEntry.notes.every(note => !note.sourceNote.PrintObject)) {
                    continue;
                }
                if (voiceEntry.parentVoiceEntry.ParentVoice === voice) {
                    return false;
                }
                const box: BoundingBox = voiceEntry.PositionAndShape;
                const y: number = box.RelativePosition.y;
                if (y + box.BorderTop < bottom && y + box.BorderBottom > top) {
                    return false;
                }
            }
        }
        return true;
    }

    /** Recover the other note only for two single-entry pieces of the same slur on adjacent measures.
     * A longer phrase can also have a single entry at one end. It must keep its ordinary continuation. */
    private otherChordNote(note: Note): GraphicalNote {
        const from: Note = this.slur.StartNote;
        const to: Note = this.slur.EndNote;
        if (!from || !to || from.ParentVoiceEntry.Notes.length < 3 && !this.isInnerOfSlursFromSameNote() ||
            to.SourceMeasure.measureListIndex !== from.SourceMeasure.measureListIndex + 1) {
            return undefined;
        }
        const other: GraphicalNote = this.rules.GNote(note);
        const entry: GraphicalStaffEntry = other?.parentVoiceEntry.parentStaffEntry;
        const line: StaffLine = entry?.parentMeasure.ParentStaffLine;
        if (!line || line === this.staffEntries[0].parentMeasure.ParentStaffLine ||
            !line.GraphicalSlurs.some(s => s.slur === this.slur && s.staffEntries.length === 1 && s.staffEntries[0] === entry &&
                !s.graceStart && !s.graceEnd && !s.isCrossStaffPiece && !s.isVoltaPiece)) {
            return undefined;
        }
        return other;
    }

    /** Whether another slur starts at the same note, on the same side in the XML, and ends at a note of the same end chord
     *  further on that side: this is the inner one of slurs that fan out to the notes of a chord, each printed to its own
     *  notehead. Around the chord the two were one curve (Herbert, Moonbeams, piano m42: E4 to G#4 and to B4 above; Cohan,
     *  Give My Regards to Broadway: D5 to B4 and to G5). Same as osmd-dart. */
    private isInnerOfSlursFromSameNote(): boolean {
        const end: Note = this.slur.EndNote;
        if (!end?.Pitch || this.slur.PlacementXml !== this.placement) {
            return false;
        }
        const above: boolean = this.placement === PlacementEnum.Above;
        return (this.slur.StartNote?.NoteSlurs ?? []).some(other => {
            if (other === this.slur || other.StartNote !== this.slur.StartNote || !other.EndNote?.Pitch ||
                other.EndNote.ParentVoiceEntry !== end.ParentVoiceEntry || other.PlacementXml !== this.placement ||
                other.isGraceGroupSlur()) {
                return false;
            }
            const difference: number = other.EndNote.Pitch.getHalfTone() - end.Pitch.getHalfTone();
            return above ? difference > 0 : difference < 0;
        });
    }

    /** The slur's upper edge as it is drawn (VexFlowMusicSheetDrawer.drawSlur(): up to 0.3 beyond a curve above the staff),
     *  from left to right. */
    public topEdge(): PointF2D[] {
        const steps: number = 100;
        const points: PointF2D[] = [];
        for (let i: number = 0; i <= steps; i++) {
            const t: number = i / steps;
            const s: number = 1 - t;
            const point: PointF2D = i === steps ? this.bezierEndPt : this.calculateCurvePointAtIndex(t);
            const thickness: number = this.placement === PlacementEnum.Above ? 0.05 * (s * s * s + t * t * t) + 0.9 * s * t : 0;
            points.push(new PointF2D(point.x, point.y - thickness));
        }
        return points;
    }

    /** Whether the slur starts at an inner note of its chord and the chord's outer note on the slur's side starts a slur
     *  placed on that side in the XML, or a tie curved to that side, ending in the slur's end chord. A slur on the chord's
     *  bottom note placed above, the usual MusicXML for a slur over the chord, stays over the chord, also over a tie of its
     *  top note (Torelli, Tu lo sai, piano m36) or of a middle note (Pergolesi/Ciampi, Nina, piano m12). With a slur of its
     *  own over the chord's top note it is the inner one of two (Fauré, Élégie, piano m16: the left hand's Ab3/Eb3-G3/D3, a
     *  slur above for each note). */
    private hasOuterCurveInChord(slurStartNote: GraphicalNote, slurEndNote: GraphicalNote): boolean {
        if (this.isInnerOfSlursFromSameNote()) {
            return true;
        }
        const above: boolean = this.placement === PlacementEnum.Above;
        const endChord: GraphicalVoiceEntry = slurEndNote.parentVoiceEntry;
        const inEndChord: (note: Note) => boolean = (note: Note): boolean => endChord.notes.some(n => n.sourceNote === note);
        let outer: GraphicalNote;
        let outerY: number;
        let innerY: number; // the other side's outer note
        for (const note of slurStartNote.parentVoiceEntry.notes) {
            const y: number = GraphicalSlur.noteYInStaffLine(note);
            if (note.sourceNote.isRest()) {
                continue;
            }
            if (outer === undefined || (above ? y < outerY : y > outerY)) {
                outer = note;
                outerY = y;
            }
            if (innerY === undefined || (above ? y > innerY : y < innerY)) {
                innerY = y;
            }
        }
        const startY: number = GraphicalSlur.noteYInStaffLine(slurStartNote);
        if (outer === undefined || outer === slurStartNote || startY === outerY) {
            return false; // not an inner note
        }
        for (const slur of outer.sourceNote.NoteSlurs) {
            if (slur !== this.slur && slur.StartNote === outer.sourceNote && slur.EndNote && inEndChord(slur.EndNote) &&
                slur.PlacementXml === this.placement && !slur.isGraceGroupSlur()) { // (a grace group's arc: no GraphicalSlur)
                return true;
            }
        }
        if (startY === innerY) {
            return false; // (under a tie: over the chord)
        }
        const tie: Tie = outer.sourceNote.NoteTie;
        const tieIndex: number = tie ? tie.Notes.indexOf(outer.sourceNote) : -1;
        if (tieIndex >= 0 && tieIndex + 1 < tie.Notes.length && inEndChord(tie.Notes[tieIndex + 1])) {
            let direction: PlacementEnum = tie.getTieDirection(outer.sourceNote);
            if (direction !== PlacementEnum.Above && direction !== PlacementEnum.Below) {
                // without one, Vexflow curves the tie away from the stem
                const stem: StemDirectionType = slurStartNote.parentVoiceEntry.parentVoiceEntry.StemDirection;
                direction = stem === StemDirectionType.Up ? PlacementEnum.Below :
                    stem === StemDirectionType.Down ? PlacementEnum.Above : PlacementEnum.NotYetDefined;
            }
            if (direction === this.placement) {
                return true;
            }
        }
        return false;
    }

    /** Whether the slur below (placed there in the XML) goes from the top note of a chord to the top note of the next one, over a
     *  bottom note that is repeated: under both chords it looked like a tie of that note, at the wrong voice (Sullivan, When I Was
     *  a Lad, chorus m40: C5-D5 and C5-Bb4 over E4-E4; the print has them right under the upper noteheads). Only below: a slur
     *  above on a chord's bottom note is the usual MusicXML for one over the chord (see hasOuterCurveInChord()), and only a slur
     *  on a later note of its chord in the XML, not on the first one, which stands for the whole chord. */
    private isAcrossRepeatedNote(slurStartNote: GraphicalNote, slurEndNote: GraphicalNote): boolean {
        if (this.placement !== PlacementEnum.Below || this.slur.PlacementXml !== PlacementEnum.Below) {
            return false;
        }
        const bottoms: Pitch[] = [];
        for (const note of [slurStartNote, slurEndNote]) {
            const chord: GraphicalNote[] = note.parentVoiceEntry.notes.filter(n => n.sourceNote.PrintObject && !n.sourceNote.isRest());
            const y: number = GraphicalSlur.noteYInStaffLine(note);
            const bottom: GraphicalNote = chord.reduce((a, b) => GraphicalSlur.noteYInStaffLine(b) > GraphicalSlur.noteYInStaffLine(a) ? b : a, note);
            if (bottom === note || note.sourceNote.ParentVoiceEntry.Notes[0] === note.sourceNote ||
                chord.some(n => GraphicalSlur.noteYInStaffLine(n) < y) || bottom.sourceNote.NoteSlurs.length > 0) {
                return false;
            }
            bottoms.push(bottom.sourceNote.Pitch);
        }
        return bottoms[0] !== undefined && bottoms[1] !== undefined && bottoms[0].getHalfTone() === bottoms[1].getHalfTone();
    }

    /** Whether the slur above ends under a note of another voice that is tied over from before the slur's start: a slur between
     *  the top notes of the lower voice's chords, inside the tie. Around that note it rose through the tie to over its head and
     *  seemed to end there (Bayes, Shine On, Harvest Moon, piano m22: G#4-A4 under the tie D5-D5; the print has it between the
     *  two lower noteheads). See also calculateUnderTieCurve(), for a tie that goes on past the slur's end. */
    private isUnderTiedNoteAtEnd(slurStartNote: GraphicalNote, slurEndNote: GraphicalNote): boolean {
        if (this.placement !== PlacementEnum.Above) {
            return false;
        }
        const printed: (note: GraphicalNote) => boolean = note => note.sourceNote.PrintObject;
        const isTop: (note: GraphicalNote) => boolean = note => note.parentVoiceEntry.notes.filter(printed)
            .every(n => GraphicalSlur.noteYInStaffLine(n) >= GraphicalSlur.noteYInStaffLine(note));
        const others: (note: GraphicalNote) => GraphicalNote[] = note => note.parentVoiceEntry.parentStaffEntry.graphicalVoiceEntries
            .filter(entry => entry !== note.parentVoiceEntry).flatMap(entry => entry.notes.filter(printed));
        const atEnd: GraphicalNote[] = others(slurEndNote);
        if (!isTop(slurStartNote) || !isTop(slurEndNote) || others(slurStartNote).length > 0 || atEnd.length === 0) {
            return false;
        }
        const start: Fraction = slurStartNote.sourceNote.getAbsoluteTimestamp();
        const endY: number = GraphicalSlur.noteYInStaffLine(slurEndNote);
        return atEnd.every(note => {
            const tie: Tie = note.sourceNote.NoteTie;
            const previous: Note = tie?.Notes[tie.Notes.indexOf(note.sourceNote) - 1];
            return previous !== undefined && previous.getAbsoluteTimestamp().lt(start) &&
                tie.getTieDirection(previous) !== PlacementEnum.Below &&
                GraphicalSlur.noteYInStaffLine(note) <= endY - 1; // (room for the curve under its head)
        });
    }

    /** The x of the note (the left of its notehead) relative to its staffline. */
    private static noteXInStaffLine(note: GraphicalNote): number {
        const staffEntry: GraphicalStaffEntry = note.parentVoiceEntry.parentStaffEntry;
        return note.PositionAndShape.RelativePosition.x + staffEntry.PositionAndShape.RelativePosition.x +
            staffEntry.parentMeasure.PositionAndShape.RelativePosition.x;
    }

    /** The left of the note's notehead relative to its staffline. The note's x ([[noteXInStaffLine]]) is its voice entry's,
     *  half the Vexflow note's width right of the noteheads (VexFlowVoiceEntry.applyBordersFromVexflow()): taken for the left,
     *  an inner chord slur began 0.9 after the start chord's noteheads and ended inside the end chord's (Parisotti, Bononcini
     *  Deh piu a me, piano m12: in the gap between the noteheads of C5 and Ab4; P04-X3b). osmd-dart's note x is the left. */
    private static noteheadLeftInStaffLine(note: GraphicalNote): number {
        const vfNote: any = (note as VexFlowGraphicalNote).vfnote?.[0];
        const head: any = vfNote?.note_heads?.[(note as VexFlowGraphicalNote).vfnoteIndex];
        if (!vfNote?.getNoteHeadBeginX || !head?.getAbsoluteX) {
            return GraphicalSlur.noteXInStaffLine(note);
        }
        const halfNoteWidth: number = (vfNote.width - (vfNote.paddingRight ?? 0)) / 2;
        return GraphicalSlur.noteXInStaffLine(note) + (head.getAbsoluteX() - vfNote.getNoteHeadBeginX() - halfNoteWidth) / unitInPixels;
    }

    /** The y of the note (its notehead's centre line) relative to its staffline, from the line of its Vexflow notehead (the
     *  notes of a chord are placed at their heads only at the end of drawing, VexFlowMeasure.correctNotePositions()). */
    private static noteYInStaffLine(note: GraphicalNote): number {
        const measure: GraphicalMeasure = note.parentVoiceEntry.parentStaffEntry.parentMeasure;
        const vfNote: any = (note as VexFlowGraphicalNote).vfnote?.[0];
        const head: any = vfNote?.note_heads?.[(note as VexFlowGraphicalNote).vfnoteIndex];
        if (head && measure instanceof VexFlowMeasure) {
            const stave: VF.Stave = measure.getVFStave();
            return measure.PositionAndShape.RelativePosition.y + (stave.getYForNote(head.getLine()) - stave.getYForLine(0)) / unitInPixels;
        }
        return note.parentVoiceEntry.PositionAndShape.RelativePosition.y + note.PositionAndShape.RelativePosition.y;
    }

    /** Whether the last calculateCurve() drew the slur between the voices (see [[betweenVoices]]). For diagnostics and tests. */
    public IsBetweenVoices: boolean = false;
    /** Set while calculateCurve() runs again without [[betweenVoices]] after the curve didn't fit between the voices. */
    private betweenVoicesFallback: boolean = false;
    /** Space (in units) a slur between voices keeps from the other voice's notes, beyond its half thickness. */
    private static readonly betweenVoicesClearance: number = 0.2;
    /** The least depth (in units, under the line from its start to its end) of a slur between voices; a flatter curve
     *  doesn't read as a slur, and the slur goes around the other voice's notes instead. */
    private static readonly betweenVoicesMinDepth: number = 0.4;

    /**
     * A slur below in a voice with its stems up, over a staff shared with another voice that sounds lower meanwhile: it
     * goes between the voices, right under its own noteheads, and only its own voice's notes bend it (Scarlatti, Se
     * Florindo è fedele, piano m61: the slur under the upper voice's sixteenths went under the lower voice's D4 and its
     * tie to m62; Ricordi's Parisotti draws it between the voices, the tie under the D4). The curve is flattened to clear
     * the other voices' notes and rests (fitBetweenVoices()); without room for it, the slur goes around them as before.
     * So does its first piece over a system break, to the end of the system at the height of its last note there (Joachim,
     * Hebräische Melodien Op.9 III, piano m122: from the left hand's C3 it fell through the lower voice's C2 and C1 to under them).
     * Not for slurs over grace notes, between staves, for a piece from the system before, or with an articulation under a note of
     * the voice (staccatos sit in that space).
     * Also between the voices: a slur from a note the other voice holds as well, its stem down (Joachim, Hebräische Melodien
     * Op.9 II, piano m40: the slur from the E♭2 of both voices went down along the lower voice's tie and up again to D♭3), and
     * one over an other voice that sounds only at one of its ends, lower than its own note there, and rests in between, under
     * the slur's line (Vieuxtemps, Capriccio Op.55 m8: from C5 over the lower voice's chord and rest to E♭3; it went under the
     * rest). Returns the voice entries' boxes, or undefined when the slur isn't one. Same as osmd-dart.
     */
    private betweenVoices(slurStartNote: GraphicalNote, slurEndNote: GraphicalNote): BetweenVoices {
        if (this.placement !== PlacementEnum.Below || !slurStartNote || !slurEndNote && !this.slur.EndNote || this.graceStart || this.graceEnd ||
            this.isCrossStaffPiece || this.isVoltaPiece || this.crossStaffCurve || this.pieceSide !== undefined || this.slur.isCrossed()) {
            return undefined;
        }
        const startEntry: VoiceEntry = slurStartNote.parentVoiceEntry.parentVoiceEntry;
        const endEntry: VoiceEntry = slurEndNote ? slurEndNote.parentVoiceEntry.parentVoiceEntry : this.slur.EndNote.ParentVoiceEntry;
        if (startEntry.IsGrace || endEntry.IsGrace || startEntry.ParentVoice !== endEntry.ParentVoice ||
            startEntry.StemDirection !== StemDirectionType.Up || endEntry.StemDirection !== StemDirectionType.Up) {
            return undefined;
        }
        const own: VoiceEntryBox[] = [];
        const others: VoiceEntryBox[] = [];
        let unison: boolean = false;
        const restInks: { left: number, right: number, top: number, bottom: number }[] = [];
        for (let index: number = 0; index < this.staffEntries.length; index++) {
            const staffEntry: GraphicalStaffEntry = this.staffEntries[index];
            const x: number = staffEntry.parentMeasure.PositionAndShape.RelativePosition.x + staffEntry.PositionAndShape.RelativePosition.x;
            for (const voiceEntry of staffEntry.graphicalVoiceEntries) {
                if (voiceEntry.parentVoiceEntry.IsGrace || voiceEntry.notes.length === 0) {
                    continue;
                }
                const shape: BoundingBox = voiceEntry.PositionAndShape;
                const box: VoiceEntryBox = {
                    left: x + shape.RelativePosition.x + shape.BorderLeft, right: x + shape.RelativePosition.x + shape.BorderRight,
                    top: shape.RelativePosition.y + shape.BorderTop, bottom: shape.RelativePosition.y + shape.BorderBottom,
                    first: index === 0, last: slurEndNote !== undefined && index === this.staffEntries.length - 1,
                    rest: voiceEntry.notes[0].sourceNote.isRest(),
                };
                if (voiceEntry.parentVoiceEntry.ParentVoice === startEntry.ParentVoice) {
                    if (voiceEntry.notes.some(note => GraphicalSlur.hasArticulationOnSide(note, PlacementEnum.Below))) {
                        return undefined;
                    }
                    own.push(box);
                } else if (box.first && GraphicalSlur.holdsStartInUnison(voiceEntry, slurStartNote)) {
                    unison = true;
                } else if (voiceEntry.notes.some(note => note.sourceNote.PrintObject)) {
                    others.push(box);
                    if (box.rest && !box.first && !box.last) {
                        restInks.push(GraphicalSlur.restInk(voiceEntry));
                    }
                }
            }
        }
        if (own.length === 0) {
            return undefined;
        }
        const [ownStart, ownEnd] = [own[0], own[own.length - 1]];
        const lowestEnd: number = Math.max(ownStart.bottom, ownEnd.bottom);
        if (unison ? others.every(other => other.rest || other.top > lowestEnd) :
            others.some(other => !other.rest && other.top > lowestEnd)) {
            return { own, others };
        }
        if (unison || !slurEndNote) {
            return undefined;
        }
        // the other voice at one end only, and its rests
        const notes: VoiceEntryBox[] = others.filter(other => !other.rest);
        if (notes.length === 0 || restInks.length === 0 || !ownStart.first || !ownEnd.last ||
            !(notes.every(note => note.first && note.top > ownStart.bottom) || notes.every(note => note.last && note.top > ownEnd.bottom))) {
            return undefined;
        }
        const startX: number = (ownStart.left + ownStart.right) / 2;
        const endX: number = (ownEnd.left + ownEnd.right) / 2;
        const clearance: number = GraphicalSlur.betweenVoicesClearance + GraphicalSlur.thickness / 2;
        for (const ink of restInks) {
            if (!ink || endX <= startX) {
                return undefined;
            }
            for (const x of [ink.left, ink.right]) {
                const ratio: number = Math.min(1, Math.max(0, (x - startX) / (endX - startX)));
                if (ink.top - clearance < ownStart.bottom + (ownEnd.bottom - ownStart.bottom) * ratio) {
                    return undefined;
                }
            }
            notes.push({ left: ink.left, right: ink.right, top: ink.top, bottom: ink.bottom, first: false, last: false, rest: true });
        }
        return { own, others: notes };
    }

    /** Whether another voice's entry at the start of a slur has the slur's start note too, as its highest, its stem down, and
     *  holds it longer. */
    private static holdsStartInUnison(other: GraphicalVoiceEntry, slurStartNote: GraphicalNote): boolean {
        if (other.parentVoiceEntry.StemDirection !== StemDirectionType.Down ||
            other.notes.some(note => note.sourceNote.isRest() || !note.sourceNote.PrintObject)) {
            return false;
        }
        const top: number = Math.min(...other.notes.map(note => GraphicalSlur.noteYInStaffLine(note)));
        return Math.abs(top - GraphicalSlur.noteYInStaffLine(slurStartNote)) < 0.01 &&
            slurStartNote.sourceNote.Length.lt(other.notes[0].sourceNote.Length);
    }

    /** The other voices' rests the slur being calculated goes under, see restsOverSlur(). */
    private restsPassedUnder: Set<GraphicalVoiceEntry> = new Set();
    /** Whether the slur being calculated goes on from or to another system. */
    private continues: boolean = false;
    /** Set while calculateCurve() runs again without restsOverSlur() after the curve didn't fit under the rests. */
    private underRestsFallback: boolean = false;
    /** The least depth (in units) of a slur flattened to go under rests; a slur that is flatter anyway stays as deep as it is. */
    private static readonly underRestsMinDepth: number = 0.3;
    /** How much of its height over the line from start to end the control point next to the rests keeps at least, where the rests
     *  are over one half of the slur only. */
    private static readonly underRestsMinSideHeight: number = 0.15;
    /** The same for the control point away from them. */
    private static readonly underRestsMinFarHeight: number = 0.4;

    /**
     * The other voices' rests over a slur above that belongs under them: the upper voice rests, and the slur of the lower voice
     * goes between its own notes and the rests (Beethoven, Romance Op.50, solo violin: the cue notes' slur F4-E4-F4 in m13 and
     * m52, which rose through the quarter rest at D5 in the app, and the one from C5 to A4 in m102, which went up into the half
     * rest at F5 over its start). Only where no other voice has a note as high as the slur's, and the rests' ink is clear of its
     * notes by betweenVoicesClearance and the slur's line. Not over grace notes, between staves or over a system break.
     * Undefined for any other slur. The same turned over for a slur below: the upper voice's slur goes between its notes and
     * the lower voice's rests (Bach, Violin Sonata No. 1, Fuga m94, Siciliano m13 and m17: the slur went far down around the
     * 8th rests, or in the app through them; the print has it over them). Same as osmd-dart.
     */
    private restsOverSlur(slurStartNote: GraphicalNote, slurEndNote: GraphicalNote): RestsOverSlur {
        const above: boolean = this.placement === PlacementEnum.Above;
        if (!(above || this.placement === PlacementEnum.Below) || !slurStartNote || !slurEndNote || this.graceStart || this.graceEnd ||
            this.isCrossStaffPiece || this.isVoltaPiece || this.crossStaffCurve || this.pieceSide !== undefined || this.slur.isCrossed()) {
            return undefined;
        }
        const startEntry: VoiceEntry = slurStartNote.parentVoiceEntry.parentVoiceEntry;
        const endEntry: VoiceEntry = slurEndNote.parentVoiceEntry.parentVoiceEntry;
        if (startEntry.IsGrace || endEntry.IsGrace || startEntry.ParentVoice !== endEntry.ParentVoice) {
            return undefined;
        }
        const under: RestsOverSlur = { entries: new Set(), rests: [], own: [] };
        const outward: number = above ? -1 : 1;
        let ownReach: number = -Infinity; // how far outward the noteheads (and inner stems) reach
        let otherReach: number = -Infinity; // the same of the other voices' notes
        for (let index: number = 0; index < this.staffEntries.length; index++) {
            const staffEntry: GraphicalStaffEntry = this.staffEntries[index];
            const first: boolean = index === 0;
            const last: boolean = index === this.staffEntries.length - 1;
            const x: number = staffEntry.parentMeasure.PositionAndShape.RelativePosition.x + staffEntry.PositionAndShape.RelativePosition.x;
            for (const voiceEntry of staffEntry.graphicalVoiceEntries) {
                if (voiceEntry.parentVoiceEntry.IsGrace || voiceEntry.notes.every(note => !note.sourceNote.PrintObject)) {
                    continue;
                }
                const isOwn: boolean = voiceEntry.parentVoiceEntry.ParentVoice === startEntry.ParentVoice;
                if (voiceEntry.notes[0].sourceNote.isRest()) {
                    const ink: { left: number, right: number, top: number, bottom: number } =
                        isOwn ? undefined : GraphicalSlur.restInk(voiceEntry);
                    if (ink) {
                        under.entries.add(voiceEntry);
                        // (edge: the rest's on the notes' side)
                        under.rests.push({ left: ink.left, right: ink.right, edge: above ? ink.bottom : ink.top });
                    }
                    continue;
                }
                const headReach: number = Math.max(...voiceEntry.notes.map(note => GraphicalSlur.noteYInStaffLine(note) * outward)) + 0.5;
                if (!isOwn) {
                    otherReach = Math.max(otherReach, headReach);
                    continue;
                }
                const shape: BoundingBox = voiceEntry.PositionAndShape;
                const top: number = shape.RelativePosition.y + shape.BorderTop;
                const bottom: number = shape.RelativePosition.y + shape.BorderBottom;
                ownReach = Math.max(ownReach, first || last ? headReach : (above ? top : bottom) * outward);
                under.own.push({
                    left: x + shape.RelativePosition.x + shape.BorderLeft, right: x + shape.RelativePosition.x + shape.BorderRight,
                    top, bottom, first, last, rest: false,
                });
            }
        }
        const clearance: number = GraphicalSlur.betweenVoicesClearance + GraphicalSlur.thickness / 2;
        if (under.rests.length === 0 || otherReach >= ownReach ||
            under.rests.some(rest => rest.edge * outward - clearance < ownReach)) {
            return undefined;
        }
        return under;
    }

    /**
     * Flattens the curve until it passes under the rests of restsOverSlur(), betweenVoicesClearance off: where the rests are over
     * one half of the slur only, that half, down to underRestsMinSideHeight, so that it still arches over the other (Beethoven,
     * Romance Op.50, solo violin m102: a half rest over the start of a slur), and then the other half, down to
     * underRestsMinFarHeight; else, or where that isn't enough, all of it, down to underRestsMinDepth. Where the flattest isn't
     * enough, the ends next to the rests go down by up to half the space they have to their notes. Whether it is clear of the
     * rests then, and of the slur's own notes between its ends. For a slur below, over the rests, the same turned over.
     */
    private fitUnderRests(under: RestsOverSlur): boolean {
        const above: boolean = this.placement === PlacementEnum.Above;
        const outward: number = above ? -1 : 1;
        const clearance: number = GraphicalSlur.betweenVoicesClearance + GraphicalSlur.thickness / 2;
        const [start, end] = [this.bezierStartPt, this.bezierEndPt];
        const [startControl, endControl] = [this.bezierStartControlPt, this.bezierEndControlPt];
        if (!(end.x > start.x)) {
            return false;
        }
        const chordY: (x: number) => number = x => start.y + (x - start.x) / (end.x - start.x) * (end.y - start.y);
        const samples: () => PointF2D[] = () => {
            const points: PointF2D[] = [];
            for (let i: number = 0; i <= 100; i++) {
                // (calculateCurvePointAtIndex(1) is not the end point, but (0, 0))
                points.push(i < 100 ? this.calculateCurvePointAtIndex(i / 100) : this.bezierEndPt);
            }
            return points;
        };
        // [start, end]: the height of the control points over the chord, 1: as it is, and how far the ends go down (toward their notes)
        const shape: (heights: number[], towardNotes: number[]) => void = (heights, towardNotes) => {
            const drops: number[] = towardNotes.map(drop => -drop * outward);
            const control: (point: PointF2D, side: number) => PointF2D = (point, side) =>
                new PointF2D(point.x, chordY(point.x) + (point.y - chordY(point.x)) * heights[side] + drops[side]);
            this.bezierStartPt = new PointF2D(start.x, start.y + drops[0]);
            this.bezierEndPt = new PointF2D(end.x, end.y + drops[1]);
            this.bezierStartControlPt = control(startControl, 0);
            this.bezierEndControlPt = control(endControl, 1);
        };
        // how much too high the curve is under the rests
        const over: () => number = () => {
            let most: number = -Infinity;
            for (const point of samples()) {
                for (const rest of under.rests) {
                    if (point.x >= rest.left - 0.1 && point.x <= rest.right + 0.1) {
                        most = Math.max(most, (point.y - rest.edge) * outward + clearance);
                    }
                }
            }
            return most;
        };
        if (over() > 0) {
            const depth: number = Math.max(0, ...samples().map(point => (point.y - chordY(point.x)) * outward));
            const flattest: number = depth <= GraphicalSlur.underRestsMinDepth ? 1 : GraphicalSlur.underRestsMinDepth / depth;
            const most: number = this.rules.SlurNoteHeadYOffset / 2;
            const middleX: number = (start.x + end.x) / 2;
            // [start, end]: whether rests are over that half
            const near: boolean[] = [under.rests.some(rest => rest.left < middleX), under.rests.some(rest => rest.right > middleX)];
            // the highest curve between the heights that is clear of the rests, with the ends as high as they can be
            const fits: (highest: number[], lowest: number[], at: boolean[]) => boolean = (highest, lowest, at) => {
                const set: (ratio: number, drop: number) => void = (ratio, drop) =>
                    shape(lowest.map((height, i) => height + (highest[i] - height) * ratio), at.map(isAt => isAt ? drop : 0));
                let lowered: number = 0;
                set(0, 0);
                for (let pass: number = 0; pass < 4 && over() > 0 && lowered < most; pass++) {
                    lowered = Math.min(lowered + over(), most);
                    set(0, lowered);
                }
                const left: number = Math.max(0, over());
                if (left > GraphicalSlur.betweenVoicesClearance / 2) { // (the space may be less, but not none)
                    return false;
                }
                let [low, high] = [0, 1];
                for (let i: number = 0; i < 20; i++) {
                    const middle: number = (low + high) / 2;
                    set(middle, lowered);
                    if (over() <= left) {
                        low = middle;
                    } else {
                        high = middle;
                    }
                }
                set(low, lowered);
                return true;
            };
            const side: number[] = near.map(isNear => isNear ? GraphicalSlur.underRestsMinSideHeight : 1);
            const both: number[] = near.map(isNear => isNear ? GraphicalSlur.underRestsMinSideHeight : GraphicalSlur.underRestsMinFarHeight);
            if (!(near[0] !== near[1] && (fits([1, 1], side, near) || fits(side, both, near))) &&
                !fits([1, 1], [flattest, flattest], [true, true])) {
                return false;
            }
        }
        return under.own.every(box => box.first || box.last ||
            this.liftToClear(box.left, box.right,
                             y => ((above ? box.top : box.bottom) - y) * outward + GraphicalSlur.thickness / 2) <= 0);
    }

    /** The bottom line points of a [[betweenVoices]] slur: the bottoms of its own voice's notes after the first and before
     *  the last, from startX to endX. */
    private static betweenVoicesPoints(between: BetweenVoices, startX: number, endX: number): PointF2D[] {
        const points: PointF2D[] = [];
        for (const box of between.own) {
            if (box.first || box.last || box.rest) {
                continue;
            }
            for (const x of [box.left, box.right]) {
                if (x > startX && x < endX) {
                    points.push(new PointF2D(x, box.bottom));
                }
            }
        }
        return points;
    }

    /**
     * Whether the curve of a [[betweenVoices]] slur fits between the voices: raise an end over the other voices' notes
     * and rests under it, no higher than its own notehead, and both control points (flatten the curve) until it clears
     * them by betweenVoicesClearance; it fits if it keeps betweenVoicesMinDepth and doesn't run into its own voice's
     * noteheads.
     */
    private fitBetweenVoices(between: BetweenVoices): boolean {
        const clearance: number = GraphicalSlur.betweenVoicesClearance + GraphicalSlur.thickness / 2;
        // (an end may sit lower than usual, e.g. under the second of two slurs starting at the note: Schumann, Widmung,
        //   piano m1 on the web, at the lower voice's whole note's top)
        const ends: { point: PointF2D, control: PointF2D, box: VoiceEntryBox, start: boolean }[] = [
            { point: this.bezierStartPt, control: this.bezierStartControlPt, box: between.own.find(box => box.first), start: true },
            { point: this.bezierEndPt, control: this.bezierEndControlPt, box: between.own.find(box => box.last), start: false },
        ];
        for (const end of ends) {
            let y: number = end.point.y;
            for (const other of between.others) {
                if (end.point.x >= other.left && end.point.x <= other.right) {
                    y = Math.min(y, other.top - clearance);
                }
            }
            if (y === end.point.y) {
                continue;
            }
            if (!end.box || y < end.box.bottom) {
                return false; // no room under its notehead
            }
            const raised: number = end.point.y - y;
            const point: PointF2D = new PointF2D(end.point.x, y);
            const control: PointF2D = new PointF2D(end.control.x, end.control.y - raised);
            if (end.start) {
                this.bezierStartPt = point;
                this.bezierStartControlPt = control;
            } else {
                this.bezierEndPt = point;
                this.bezierEndControlPt = control;
            }
        }
        let lift: number = 0;
        for (const other of between.others) {
            lift = Math.max(lift, this.liftToClear(other.left, other.right, y => y - (other.top - clearance)));
        }
        if (lift > 0) {
            this.bezierStartControlPt = new PointF2D(this.bezierStartControlPt.x, this.bezierStartControlPt.y - lift);
            this.bezierEndControlPt = new PointF2D(this.bezierEndControlPt.x, this.bezierEndControlPt.y - lift);
            for (const box of between.own) {
                if (box.first || box.last || box.rest) {
                    continue;
                }
                if (this.liftToClear(box.left, box.right, y => box.bottom + GraphicalSlur.thickness / 2 - y) > 0) {
                    return false;
                }
            }
        }
        let depth: number = 0;
        for (let i: number = 1; i < 64; i++) {
            const point: PointF2D = this.calculateCurvePointAtIndex(i / 64);
            const ratio: number = (point.x - this.bezierStartPt.x) / (this.bezierEndPt.x - this.bezierStartPt.x);
            depth = Math.max(depth, point.y - (this.bezierStartPt.y + ratio * (this.bezierEndPt.y - this.bezierStartPt.y)));
        }
        return depth >= GraphicalSlur.betweenVoicesMinDepth;
    }

    /** Width of a black notehead, for the end points of a [[isHeadToHeadBetweenVoices]] slur. */
    private static readonly headToHeadNoteheadWidth: number = 1.2;
    /** Distance of a [[isHeadToHeadBetweenVoices]] slur's end point from the notehead's centre line, besides the
     *  usual SlurNoteHeadYOffset. */
    private static readonly headToHeadYOffset: number = 0.25;

    /** The space (in units) between the starts of a slur and of the shorter one in it, see [[innerSlurOfOtherVoice]]. */
    private static readonly outsideInnerSlur: number = 0.6;

    /** Moves the control points out until the curve keeps [[outsideInnerSlur]] from the end of the shorter slur in it (see
     *  [[innerSlurOfOtherVoice]]), which it touched at its lowest point. */
    private keepOutsideInnerSlur(inner: GraphicalSlur): void {
        if (!inner) {
            return;
        }
        const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
        for (let pass: number = 0; pass < 6; pass++) {
            let missing: number = 0;
            for (let i: number = 1; i < 40; i++) {
                const point: PointF2D = this.calculateCurvePointAtIndex(i / 40);
                for (const t of [0.5, 0.75, 1]) {
                    const other: PointF2D = t === 1 ? inner.bezierEndPt : inner.calculateCurvePointAtIndex(t);
                    if (Math.abs(point.x - other.x) < 0.3) {
                        missing = Math.max(missing, GraphicalSlur.outsideInnerSlur - outward * (point.y - other.y));
                    }
                }
            }
            if (missing < 0.02) {
                return;
            }
            // (both control points by d move the middle of the curve by 3/4 d)
            this.bezierStartControlPt.y += outward * missing * 4 / 3;
            this.bezierEndControlPt.y += outward * missing * 4 / 3;
        }
    }

    /**
     * A shorter slur on this slur's side from the other voice's note at its start, whose stem points to that side while this
     * slur's own note has its stem on the other one. This slur starts outside that one, at the stem's end: from its own notehead
     * it ran down along the other voice's stem, on the shorter slur or through the stem of that one's end note (Gershwin,
     * Somebody Loves Me, piano m19-20: D3 of both voices, the lower one slurred to D2, the upper one to E2 in the next measure;
     * the Harms print has the long slur under the short one). The shorter slurs are placed first (Compare). Same as osmd-dart.
     */
    private innerSlurOfOtherVoice(slurStartNote: GraphicalNote, staffLine: StaffLine): GraphicalSlur {
        if (!slurStartNote || this.graceStart || this.slur.isCrossed() || this.isCrossStaffPiece || this.stemTowardSlur(slurStartNote)) {
            return undefined;
        }
        const first: GraphicalStaffEntry = this.staffEntries[0];
        const last: GraphicalStaffEntry = this.staffEntries[this.staffEntries.length - 1];
        return staffLine.GraphicalSlurs.find(slur => {
            if (slur === this || slur.placement !== this.placement || !slur.bezierStartPt || slur.graceStart || slur.isCrossStaffPiece ||
                slur.staffEntries[0] !== first || slur.staffEntries.length >= this.staffEntries.length ||
                slur.staffEntries[slur.staffEntries.length - 1] === last) {
                return false;
            }
            const start: GraphicalNote = first.findGraphicalNoteFromNote(slur.slur.StartNote);
            return start && start.parentVoiceEntry !== slurStartNote.parentVoiceEntry && this.stemTowardSlur(start);
        });
    }

    /** Whether the note's stem points to the slur's side. */
    private stemTowardSlur(note: GraphicalNote): boolean {
        return note.parentVoiceEntry.parentVoiceEntry.StemDirection ===
            (this.placement === PlacementEnum.Below ? StemDirectionType.Down : StemDirectionType.Up);
    }

    /**
     * A slur from a note of one voice to the next note of another voice on the staff, when a stem of either note
     * points to the slur's side: it goes from notehead to notehead, inside the stems, not around the stem ends
     * (Couperin, Concerts royaux III Courante m5: slurs below from an upper-voice quarter to the next eighth of
     * the lower voice, whose down stems are beamed under the noteheads; they hung under the beam). The 1722 print
     * draws a short arc between the noteheads. The notes in between, such as the beam, don't bend it.
     */
    private isHeadToHeadBetweenVoices(slurStartNote: GraphicalNote, slurEndNote: GraphicalNote): boolean {
        if (!slurStartNote || !slurEndNote || this.graceStart || this.graceEnd || this.staffEntries.length !== 2 ||
            this.slur.isCrossed()) {
            return false;
        }
        const startEntry: VoiceEntry = slurStartNote.sourceNote.ParentVoiceEntry;
        const endEntry: VoiceEntry = slurEndNote.sourceNote.ParentVoiceEntry;
        if (startEntry.IsGrace || endEntry.IsGrace || startEntry.ParentVoice === endEntry.ParentVoice) {
            return false;
        }
        return this.stemTowardSlur(slurStartNote) || this.stemTowardSlur(slurEndNote);
    }

    /**
     * End points of a [[isHeadToHeadBetweenVoices]] slur, relative to the staffline: next to the noteheads on the
     * slur's side, and beside a stem on that side - the start right of an up stem (slur above), the end left of a
     * down stem (slur below); otherwise under (over) the notehead's centre.
     */
    private calculateHeadToHeadStartAndEnd(slurStartNote: GraphicalNote, slurEndNote: GraphicalNote):
        {startX: number, startY: number, endX: number, endY: number} {
        const side: number = this.placement === PlacementEnum.Below ? 1 : -1;
        const width: number = GraphicalSlur.headToHeadNoteheadWidth;
        const point: (note: GraphicalNote, isStart: boolean) => PointF2D = (note, isStart) => {
            const voiceEntry: GraphicalVoiceEntry = note.parentVoiceEntry;
            const staffEntry: GraphicalStaffEntry = voiceEntry.parentStaffEntry;
            let x: number = note.PositionAndShape.RelativePosition.x + staffEntry.PositionAndShape.RelativePosition.x +
                staffEntry.parentMeasure.PositionAndShape.RelativePosition.x + width / 2;
            if (this.stemTowardSlur(note)) {
                if (isStart && side < 0) {
                    x = x + width / 2 + 0.2; // right of the up stem
                } else if (!isStart && side > 0) {
                    x = x - width / 2 - 0.2; // left of the down stem
                }
            }
            const y: number = voiceEntry.PositionAndShape.RelativePosition.y + note.PositionAndShape.RelativePosition.y +
                side * GraphicalSlur.headToHeadYOffset;
            return new PointF2D(x, y);
        };
        const start: PointF2D = point(slurStartNote, true);
        const end: PointF2D = point(slurEndNote, false);
        return {startX: start.x, startY: start.y, endX: end.x, endY: end.y};
    }

    /** Whether the note's voice entry has an articulation other than a fermata, a breath mark or a caesura on `side`: as the XML
     *  places it, else as VexFlow positioned it (the modifiers of the note). */
    private static hasArticulationOnSide(note: GraphicalNote, side: PlacementEnum): boolean {
        // (accents and marcatos go outside the slur instead, see goesOutsideSlurs())
        const ownPlace: (a: Articulation) => boolean = (a: Articulation): boolean =>
            a.articulationEnum === ArticulationEnum.fermata || a.articulationEnum === ArticulationEnum.invertedfermata ||
            a.articulationEnum === ArticulationEnum.breathmark || a.articulationEnum === ArticulationEnum.caesura ||
            GraphicalSlur.goesOutsideSlurs(a.articulationEnum);
        const articulations: Articulation[] =
            note.parentVoiceEntry?.parentVoiceEntry?.Articulations?.filter(a => !ownPlace(a) && a.printObject !== false) ?? [];
        if (articulations.length === 0) {
            return false;
        }
        if (articulations.some(a => a.placement === side)) {
            return true;
        }
        if (!articulations.some(a => a.placement === PlacementEnum.NotYetDefined)) {
            return false;
        }
        const vfNotes: any[] = (note as VexFlowGraphicalNote).vfnote;
        const modifiers: any[] = vfNotes && vfNotes.length > 0 && vfNotes[0] ? (vfNotes[0] as any).modifiers : undefined;
        const vfSide: number = side === PlacementEnum.Above ? VF.Modifier.Position.ABOVE : VF.Modifier.Position.BELOW;
        for (const modifier of modifiers || []) {
            if (modifier.getCategory?.() === VF.Articulation.CATEGORY && modifier.position === vfSide &&
                !modifier.isBreathMark?.() && modifier.type !== "a@a" && modifier.type !== "a@u" && !modifier.goesOutsideSlurs) {
                return true;
            }
        }
        return false;
    }

    /**
     * Whether an articulation goes outside a slur on its side instead of the slur going over it: accents and marcatos
     * (LilyPond's avoid-slur 'around'; staccatos and tenutos stay inside, the slur clears them). The slur starts and ends
     * at their notes, without SlurEndArticulationYOffset or the clearance over the articulation (upstream: "for accents
     * (>) it's even counter productive"); VexFlowMusicSheetCalculator.layoutFermatasOverSlurs() moves the accent beyond
     * the slur. Taking the slur over the accent bent it into a steep stroke from beyond the accent (Bononcini, Deh piu a
     * me, piano m1, m5, m28; Cesti, Intorno all'idol mio, voice m5; solo vocal verification 2, 10-08). Same as osmd-dart
     * (VexFlowMeasure.goesOutsideSlurs).
     */
    public static goesOutsideSlurs(articulation: ArticulationEnum): boolean {
        return articulation === ArticulationEnum.accent || articulation === ArticulationEnum.strongaccent ||
            articulation === ArticulationEnum.marcatoup || articulation === ArticulationEnum.marcatodown ||
            articulation === ArticulationEnum.invertedstrongaccent;
    }

    /** The other voice's entry whose notehead stands for the hidden one (notehead "none") of the note, at the same pitch, its stem to
     *  the slur's side: the slur starts (ends) at the end of that stem, as printed (Sitt, Op. 39 No. 4, piano m35, m36: over the
     *  figure from the upper voice's G#3; from the hidden notehead it ran through that stem). As in osmd-dart. */
    private entryOfSharedHead(note: GraphicalNote): GraphicalVoiceEntry {
        const source: Note = note.sourceNote;
        if (source?.Notehead?.Shape !== NoteHeadShape.NONE || !source.Pitch) {
            return undefined;
        }
        const direction: StemDirectionType = this.placement === PlacementEnum.Above ? StemDirectionType.Up : StemDirectionType.Down;
        return note.parentVoiceEntry.parentStaffEntry.graphicalVoiceEntries.find(entry => entry !== note.parentVoiceEntry &&
            !entry.parentVoiceEntry.IsGrace && entry.parentVoiceEntry.StemDirection === direction &&
            entry.notes.some(({ sourceNote }) => sourceNote.PrintObject && !sourceNote.isRest() &&
                sourceNote.Notehead?.Shape !== NoteHeadShape.NONE && sourceNote.Pitch?.getHalfTone() === source.Pitch.getHalfTone()));
    }

    private calculateStartAndEnd(   slurStartNote: GraphicalNote,
                                    slurEndNote: GraphicalNote,
                                    staffLine: StaffLine,
                                    rules: EngravingRules,
                                    skyBottomLineCalculator: SkyBottomLineCalculator,
                                    ownVoiceOnly: boolean = false): {startX: number, startY: number, endX: number, endY: number} {
        let startX: number = 0;
        let startY: number = 0;
        let endX: number = 0;
        let endY: number = 0;
        let stemLift: number = 0; // see levelOverBesideStem()
        this.articulationCorners = [];
        this.articulationsOutside = [];
        this.labelsOutside = [];
        this.startsAtMainStem = false;

        if (slurStartNote) {
            // must be relative to StaffLine
            startX = slurStartNote.PositionAndShape.RelativePosition.x + slurStartNote.parentVoiceEntry.parentStaffEntry.PositionAndShape.RelativePosition.x
                                            + slurStartNote.parentVoiceEntry.parentStaffEntry.parentMeasure.PositionAndShape.RelativePosition.x;

            // If Slur starts on a Gracenote
            if (this.graceStart) {
                startX += slurStartNote.parentVoiceEntry.parentStaffEntry.staffEntryParent.PositionAndShape.RelativePosition.x;
            }

            //const first: GraphicalNote = slurStartNote.parentVoiceEntry.notes[0];

            // Determine Start/End Point coordinates with the VoiceEntry of the Start/EndNote of the slur
            const slurStartVE: GraphicalVoiceEntry = this.entryOfSharedHead(slurStartNote) ?? slurStartNote.parentVoiceEntry;

            if (this.placement === PlacementEnum.Above) {
                startY = slurStartVE.PositionAndShape.RelativePosition.y + slurStartVE.PositionAndShape.BorderTop;
                // A slur from a grace note under a beam starts above that beam.
                if (slurStartVE.parentVoiceEntry.IsGrace && slurStartVE.parentStaffEntry.graphicalVoiceEntries.some(v =>
                    v.isCue)) {
                    startY = Math.min(startY, slurStartVE.parentStaffEntry.getSkylineMin());
                }
                if (this.rules.SlurPlacementUseSkyBottomLine) {
                    startY = Math.min(endY, slurStartVE.parentStaffEntry.getSkylineMin());
                }
            } else {
                startY = slurStartVE.PositionAndShape.RelativePosition.y + slurStartVE.PositionAndShape.BorderBottom;
                if (this.rules.SlurPlacementUseSkyBottomLine && !ownVoiceOnly) {
                    startY = Math.max(endY, slurStartVE.parentStaffEntry.getBottomlineMax());
                }
            }
            // A slur to the grace notes after its own start note (a trill's termination) on the stem's side starts at the notehead,
            //   not at the end of the stem, which the slur would leave far from the small heads it goes to (Quantz, Flute Concerto
            //   QV 5:174 II m19, m23: E5 and D5 with their stems down, the slur below). Same as osmd-dart.
            const headY: number = this.isToNextGrace(slurStartVE.parentVoiceEntry, slurEndNote?.sourceNote?.ParentVoiceEntry) ?
                this.outerHeadYOnStemSide(slurStartVE) : undefined;
            startY = headY ?? startY;
            stemLift = this.beyondBesideStem(slurStartVE, startY) - startY;
            startY += stemLift;
            const startBeamY: number = slurEndNote ? this.beyondBeamOfSharedHead(slurStartVE, true) : undefined;
            if (startBeamY !== undefined) {
                startY = this.placement === PlacementEnum.Above ? Math.min(startY, startBeamY) : Math.max(startY, startBeamY);
                startX += this.placement === PlacementEnum.Above ? 0.5 : -0.5;
            }
            const pastStemY: number = this.graceStartAtMainStem(slurStartNote, slurEndNote, startY);
            this.startsAtMainStem = pastStemY !== undefined;
            startY = this.getYPastArticulations(slurStartNote, true, startX, pastStemY ?? startY, slurEndNote, pastStemY !== undefined);

            // If the stem points towards the starting point of the slur, shift the slur by a small amount to start (approximately) at the x-position
            // of the notehead. Note: an exact calculation using the position of the note is too complicate for the payoff
            if (headY !== undefined) {
                // (at the notehead already)
            } else if ( slurStartVE.parentVoiceEntry.StemDirection === StemDirectionType.Down && this.placement === PlacementEnum.Below ) {
                startX -= 0.5;
            }
            if (headY === undefined && slurStartVE.parentVoiceEntry.StemDirection === StemDirectionType.Up && this.placement === PlacementEnum.Above) {
                startX += 0.5;
            }
            // if (first.NoteStem && first.NoteStem.Direction === StemEnum.StemUp && this.placement === PlacementEnum.Above) {
            //     startX += first.NoteStem.PositionAndShape.RelativePosition.x;
            //     startY = skyBottomLineCalculator.getSkyLineMinAtPoint(staffLine, startX);
            // } else {
            //     const last: GraphicalNote = <GraphicalNote>slurStartNote[slurEndNote.parentVoiceEntry.notes.length - 1];
            //     if (last.NoteStem && last.NoteStem.Direction === StemEnum.StemDown && this.placement === PlacementEnum.Below) {
            //         startX += last.NoteStem.PositionAndShape.RelativePosition.x;
            //         startY = skyBottomLineCalculator.getBottomLineMaxAtPoint(staffLine, startX);
            //     } else {
            //     }
            // }
        } else {
            // A piece continued from the system before starts after the clef and key signature of its first measure,
            // not at the staff line's start across them (Sibelius, Violin Concerto III m42-43 in the app at 820 and
            // 1366: the nonuplet's slur over the clef and the two sharps).
            startX = this.pieceStartX() ?? this.continuedPieceStartX();
        }

        if (slurEndNote) {
            endX = slurEndNote.PositionAndShape.RelativePosition.x + slurEndNote.parentVoiceEntry.parentStaffEntry.PositionAndShape.RelativePosition.x
                + slurEndNote.parentVoiceEntry.parentStaffEntry.parentMeasure.PositionAndShape.RelativePosition.x;

            // If Slur ends in a Gracenote
            if (this.graceEnd) {
                endX += slurEndNote.parentVoiceEntry.parentStaffEntry.staffEntryParent.PositionAndShape.RelativePosition.x;
            }

            const slurEndVE: GraphicalVoiceEntry = this.entryOfSharedHead(slurEndNote) ?? slurEndNote.parentVoiceEntry;

            if (this.placement === PlacementEnum.Above) {
                endY = slurEndVE.PositionAndShape.RelativePosition.y + slurEndVE.PositionAndShape.BorderTop;
                if (!slurStartNote && GraphicalSlur.pieceEndsUnderRest(slurEndVE)) {
                    endX -= 0.7;
                    slurEndVE.parentStaffEntry.graphicalVoiceEntries.filter(other => other !== slurEndVE)
                        .forEach(rest => this.restsPassedUnder.add(rest));
                } else if (this.rules.SlurPlacementUseSkyBottomLine) {
                    endY = Math.min(endY, slurEndVE.parentStaffEntry.getSkylineMin());
                }
            } else {
                endY = slurEndVE.PositionAndShape.RelativePosition.y + slurEndVE.PositionAndShape.BorderBottom;
                if (this.rules.SlurPlacementUseSkyBottomLine && !ownVoiceOnly) {
                    endY = Math.max(endY, slurEndVE.parentStaffEntry.getBottomlineMax());
                }
            }
            const endBeamY: number = slurStartNote ? this.beyondBeamOfSharedHead(slurEndVE, false) : undefined;
            if (endBeamY !== undefined) {
                endY = this.placement === PlacementEnum.Above ? Math.min(endY, endBeamY) : Math.max(endY, endBeamY);
                endX += this.placement === PlacementEnum.Above ? 0.5 : -0.5;
            }
            endY = this.getYPastArticulations(slurEndNote, false, endX, endY, slurStartNote);
            [startY, endY] = this.levelOverBesideStem(startY, endY, stemLift);

            // If the stem points towards the endpoint of the slur, shift the slur by a small amount to start (approximately) at the x-position
            // of the notehead. Note: an exact calculation using the position of the note is too complicate for the payoff
            if ( slurEndVE.parentVoiceEntry.StemDirection === StemDirectionType.Down && this.placement === PlacementEnum.Below ) {
                endX -= 0.5;
            }
            if (slurEndVE.parentVoiceEntry.StemDirection === StemDirectionType.Up && this.placement === PlacementEnum.Above) {
                endX += 0.5;
            }
            // const first: GraphicalNote = <GraphicalNote>slurEndNote.parentVoiceEntry.notes[0];
            // if (first.NoteStem && first.NoteStem.Direction === StemEnum.StemUp && this.placement === PlacementEnum.Above) {
            //     endX += first.NoteStem.PositionAndShape.RelativePosition.x;
            //     endY = skyBottomLineCalculator.getSkyLineMinAtPoint(staffLine, endX);
            // } else {
            //     const last: GraphicalNote = <GraphicalNote>slurEndNote.parentVoiceEntry.notes[slurEndNote.parentVoiceEntry.notes.length - 1];
            //     if (last.NoteStem && last.NoteStem.Direction === StemEnum.StemDown && this.placement === PlacementEnum.Below) {
            //         endX += last.NoteStem.PositionAndShape.RelativePosition.x;
            //         endY = skyBottomLineCalculator.getBottomLineMaxAtPoint(staffLine, endX);
            //     } else {
            //         if (this.placement === PlacementEnum.Above) {
            //             const highestNote: GraphicalNote = last;
            //             endY = highestNote.PositionAndShape.RelativePosition.y;
            //             if (highestNote.NoteHead) {
            //                 endY += highestNote.NoteHead.PositionAndShape.BorderMarginTop;
            //             } else { endY += highestNote.PositionAndShape.BorderTop; }
            //         } else {
            //             const lowestNote: GraphicalNote = first;
            //             endY = lowestNote.parentVoiceEntry
            //             lowestNote.PositionAndShape.RelativePosition.y;
            //             if (lowestNote.NoteHead) {
            //                 endY += lowestNote.NoteHead.PositionAndShape.BorderMarginBottom;
            //             } else { endY += lowestNote.PositionAndShape.BorderBottom; }
            //         }
            //     }
            // }
        } else if (!this.slur.EndNote) {
            endX = this.getUnattachedEndX();
        } else {
            endX = this.pieceEndX() ?? staffLine.PositionAndShape.Size.width;
        }

        // a piece continued from the system before to a note right after the clef and key signature keeps a visible
        // length (from after them it was 0.14 long to such a note in Beethoven's Fifth IV in osmd-dart): it starts that
        // far before the note, over the key signature's end
        if (!slurStartNote && slurEndNote && this.pieceStartX() === undefined &&
            endX - startX < GraphicalSlur.continuedPieceMinLength) {
            startX = Math.max(0, endX - GraphicalSlur.continuedPieceMinLength);
        }

        // if GraphicalSlur breaks over System, then the end/start of the curve is at the corresponding height with the known start/end
        //   (a middle piece, with neither note in this staff line, on the slur's side of the staff: a slur below at -1.5
        //   started in the staff lines at the clef and crossed the staff, Schumann, Myrthen 11 m36)
        if (!slurStartNote && !slurEndNote) {
            startY = this.placement === PlacementEnum.Below ? staffLine.StaffHeight + 1.5 : -1.5;
            endY = startY;
        }
        if (!slurStartNote) {
            if (this.placement === PlacementEnum.Above) {
                startY = endY - 1;
            } else {
                startY = endY + 1;
            }
        }
        if (!slurEndNote) {
            if (!this.slur.EndNote) {
                endY = startY; // a short slur to the barline, like Sibelius draws one without end note (see Slur.HasUnattachedEnd)
            } else if (this.placement === PlacementEnum.Above) {
                endY = startY - 1;
            } else {
                endY = startY + 1;
            }
        }
        // A piece with only one of its notes on this staff line ends (starts) at the system edge out of the ink between
        // its last (first) note and the edge, not inside it: 1 unit out from its note's height only, a slur up from a low
        // note ended in the rising beam of the last notes of the system (Weber, Clarinet Concerto 2 III m216 at 820, 834
        // and 1024). Same as osmd-dart.
        if (!skyBottomLineCalculator || this.staffEntries.length === 0) {
            // (no staff entries: a slur calculated alone)
        } else if (slurStartNote && !slurEndNote && this.slur.EndNote) {
            const last: GraphicalStaffEntry = this.staffEntries[this.staffEntries.length - 1];
            const lastX: number = last.parentMeasure.PositionAndShape.RelativePosition.x + last.PositionAndShape.RelativePosition.x;
            // (the bracket of a tuplet goes outside the slur, as in the middle of a line: out of it the slur went up nearly
            //   upright from a low note, Kern, Make Believe, piano m11)
            endY = last.graphicalVoiceEntries.some(gve => gve.notes.some(note => note.sourceNote.NoteTuplet !== undefined)) ?
                this.outOfNotesAt(last, endY) :
                this.outOfInkAtEdge(skyBottomLineCalculator, lastX, endX, endY, staffLine.StaffHeight);
        } else if (!slurStartNote && slurEndNote) {
            const first: GraphicalStaffEntry = this.staffEntries[0];
            // A piece to the first note of the line: between the edge and the note there is only the note's own ink, and
            //   its ornament goes over the slur (liftOverOrnaments()). Out of a wide ornament (reaching left over the key
            //   signature) the piece came down steeply from high above the staff, with the ornament over it (Couperin,
            //   Concerts royaux II Air tendre m23, Air contrefugué m15, m31 and m54 on the web). Grace notes before the
            //   note still count, those after it don't (Nielsen, Flute Concerto II m48). Same as osmd-dart.
            const toFirstNote: boolean = slurEndNote.parentVoiceEntry.parentStaffEntry === first &&
                !first.graphicalVoiceEntries.some(gve => gve.parentVoiceEntry.IsGrace && !gve.parentVoiceEntry.GraceAfterMainNote);
            if (!toFirstNote) {
                const firstX: number = first.parentMeasure.PositionAndShape.RelativePosition.x + first.PositionAndShape.RelativePosition.x +
                    first.PositionAndShape.BorderRight;
                startY = this.outOfInkAtEdge(skyBottomLineCalculator, startX, firstX, startY, staffLine.StaffHeight);
            }
        }

        // if two slurs start/end at the same GraphicalNote, then the second gets an offset
        //   (also beside a grace note group's arc, see graceArcOnSide())
        if (this.slur.startNoteHasMoreStartingSlurs() && this.slur.isSlurLonger() ||
            slurStartNote && GraphicalSlur.graceArcOnSide(slurStartNote, undefined, this.placement)) {
            if (this.placement === PlacementEnum.Above) {
                startY -= rules.SlursStartingAtSameStaffEntryYOffset;
            } else { startY += rules.SlursStartingAtSameStaffEntryYOffset; }
        }
        if (this.slur.endNoteHasMoreEndingSlurs() && this.slur.isSlurLonger() ||
            slurEndNote && GraphicalSlur.graceArcOnSide(slurEndNote, slurStartNote, this.placement)) {
            if (this.placement === PlacementEnum.Above) {
                endY -= rules.SlursStartingAtSameStaffEntryYOffset;
            } else { endY += rules.SlursStartingAtSameStaffEntryYOffset; }
        }

        // Keep the curve's end points out of the middle of the staff, but only when they
        // actually fall inside it. A point that already lies entirely beyond the staff on the
        // slur's side (e.g. a slur below grace notes that sit above the staff) must stay at the
        // note; pulling it to the staff would draw the slur across the staff lines, far from the notes.
        // A slur between voices (betweenVoices()) stays inside the staff, at its notes (as in osmd-dart, which has no such
        // clamp: the end at a note on the middle line went half a space lower on the web, and the slur under Widmung's
        // arpeggio had no room left over the lower voice).
        // Nor a slur on the noteheads' side of its voice among other voices (below an up-stemmed voice, above a
        //   down-stemmed one): it lies towards the other voice, and pulled to the far half of the staff it ran into it
        //   (Mozart, K.191 II m195, left hand: voice 3's slurs under its A3 sixteenths dived to voice 2's heads, voice 2's
        //   slur over its A2 rose through voice 3's). osmd-dart has no clamp at all.
        // Nor a slur from a grace note to a grace note: a short curve under (over) the small heads, and pulled to the far
        //   half of the staff it hung well below (above) them (Tchaikovsky, Violin Concerto Op.35 II m27, the solo violin's
        //   two grace notes after the last note of the measure, the slur below them at the staff's bottom line). osmd-dart
        //   has no clamp.
        // Nor a slur with an end that would go more than a space off its note, or that stays at a note beyond the staff on the
        //   other side while the other end is pulled: the ends hung up to two and a half spaces off the notes, or one of them
        //   only (Reger, Suites Op.131d, alto clef: No.2 II m51, E3-F#3 above, IV m17, No.3 III m5 and m27).
        // Nor a slur from the head of a note to the grace notes after it (see isToNextGrace()), likewise short.
        // Nor one from a grace note over its main note's stem end (see graceStartAtMainStem()), at the beam it goes along.
        if (this.startsAtMainStem || this.onHeadSideAmongVoices(slurStartNote, slurEndNote) || GraphicalSlur.betweenGraceNotes(slurStartNote, slurEndNote) ||
            this.isToNextGrace(slurStartNote?.sourceNote?.ParentVoiceEntry, slurEndNote?.sourceNote?.ParentVoiceEntry) &&
            this.outerHeadYOnStemSide(slurStartNote.parentVoiceEntry) !== undefined ||
            slurStartNote && slurEndNote && [startY, endY].some(y => this.placement === PlacementEnum.Above ?
                y > 1.5 + GraphicalSlur.endPointMaxPull : y < staffLine.StaffHeight - 1.5 - GraphicalSlur.endPointMaxPull)) {
            // (stays at its notes)
        } else if (this.placement === PlacementEnum.Above) {
            // (not beside its notehead under a rest, see pieceEndsUnderRest(): there it comes down to it)
            if (slurStartNote || !slurEndNote || !GraphicalSlur.pieceEndsUnderRest(slurEndNote.parentVoiceEntry)) {
                startY = GraphicalSlur.clampEndPointAbove(startY, staffLine.StaffHeight);
                endY = GraphicalSlur.clampEndPointAbove(endY, staffLine.StaffHeight);
            }
        } else if (!ownVoiceOnly) {
            startY = GraphicalSlur.clampEndPointBelow(startY, staffLine.StaffHeight);
            endY = GraphicalSlur.clampEndPointBelow(endY, staffLine.StaffHeight);
        }

        // a grace note shares its main note's staff entry position (see VoiceGenerator: a slur can start or end on one)
        startX += GraphicalSlur.graceNoteXOffset(slurStartNote);
        endX += GraphicalSlur.graceNoteXOffset(slurEndNote);

        return {startX, startY, endX, endY};
    }

    /** Whether a grace note group draws its arc to its main note on the side from the note (the arc's grace note: start
     *  undefined) or to it (its main note, for the slur from start, not one of the group's grace notes). That arc is no
     *  GraphicalSlur, so a slur from the same note (or to it) on the same side is the outer one, by
     *  SlursStartingAtSameStaffEntryYOffset as from a note with two slurs: from the arc's grace note, a slur below to a later
     *  note ran into the arc at its start (Tchaikovsky, Violin Concerto Op.35 III m198 and m202, oboes: the grace notes E5
     *  F#5 slurred to the E5 and on to the D5; on the web clampEndPointBelow() moved the slur's start down already, in the
     *  app it started at the arc's). An arc on the other side keeps the slur at its note (Bowen, Viola Sonata No. 2 I m221,
     *  see Slur.startNoteHasMoreStartingSlurs()). As osmd_dart GraphicalSlur._graceArcOnSide. */
    private static graceArcOnSide(note: GraphicalNote, start: GraphicalNote | undefined, side: PlacementEnum): boolean {
        const vfNote: any = (note.parentVoiceEntry as VexFlowVoiceEntry)?.vfStaveNote;
        if (!vfNote?.getModifiers) {
            return false;
        }
        let groups: any[] = [];
        if (start === undefined) {
            if (!note.sourceNote?.ParentVoiceEntry?.IsGrace) {
                return false;
            }
            for (const gve of note.parentVoiceEntry.parentStaffEntry.graphicalVoiceEntries as VexFlowVoiceEntry[]) {
                const main: any = gve.vfStaveNote;
                if (!main?.getModifiers || main === vfNote) {
                    continue;
                }
                groups.push(...main.getModifiers().filter((modifier: any) => modifier.getCategory() === "gracenotegroups" &&
                    modifier.getSlurNote() === vfNote));
            }
        } else {
            if (note.sourceNote?.ParentVoiceEntry?.IsGrace) {
                return false;
            }
            const startNote: any = (start.parentVoiceEntry as VexFlowVoiceEntry)?.vfStaveNote;
            groups = vfNote.getModifiers().filter((modifier: any) => modifier.getCategory() === "gracenotegroups" &&
                !modifier.getGraceNotes().includes(startNote));
        }
        return groups.some((group: any) => {
            const graceNotes: any[] = group.getGraceNotes();
            if (!group.show_slur || graceNotes.length === 0) {
                return false;
            }
            const direction: number = group.slur_direction || group.getSlurNote().getStemDirection();
            return (direction > 0) === (side === PlacementEnum.Below);
        });
    }

    /** Whether a slur goes from a grace note to a grace note (see calculateStartAndEnd()). */
    private static betweenGraceNotes(slurStartNote: GraphicalNote, slurEndNote: GraphicalNote): boolean {
        return slurStartNote?.sourceNote?.ParentVoiceEntry?.IsGrace === true && slurEndNote?.sourceNote?.ParentVoiceEntry?.IsGrace === true;
    }

    /** Whether a slur from start to end goes from a main note to one of the grace notes after that note
     *  (see VoiceEntry.GraceAfterMainNote). */
    private static isToOwnAfterGrace(start: VoiceEntry, end: VoiceEntry): boolean {
        return start !== undefined && end !== undefined && !start.IsGrace && end.IsGrace && end.GraceAfterMainNote &&
            start.ParentVoice === end.ParentVoice && start.ParentSourceStaffEntry === end.ParentSourceStaffEntry;
    }

    /** Whether a slur from start to end goes from a main note to the grace notes right after it: its own (isToOwnAfterGrace()), or
     *  those before the next main note of its voice (Saint-Saëns, Introduction et Rondo capriccioso, solo violin m81: A5 to the
     *  A5 of the trill's termination, before the G5). */
    private isToNextGrace(start: VoiceEntry, end: VoiceEntry): boolean {
        return GraphicalSlur.isToOwnAfterGrace(start, end) || start && end && this.staffEntries.length === 2 && !start.IsGrace &&
            end.IsGrace && !end.GraceAfterMainNote && start.ParentVoice === end.ParentVoice;
    }

    /**
     * The y beyond the beam another voice has on the slur's side, if it ends (or starts, with start) at this very end of the slur,
     * on a note of the same pitch: from its notehead, stemmed the other way, the slur ran through that beam (Brahms, Cello Sonata
     * No. 1, III m54: the slur to A5, which the upper eighths' beam ends on too). Else undefined. Same as osmd-dart.
     */
    private beyondBeamOfSharedHead(entry: GraphicalVoiceEntry, start: boolean): number {
        const above: boolean = this.placement === PlacementEnum.Above;
        const towardSlur: StemDirectionType = above ? StemDirectionType.Up : StemDirectionType.Down;
        if (entry.parentVoiceEntry.IsGrace || entry.parentVoiceEntry.StemDirection === towardSlur) {
            return undefined;
        }
        for (const other of entry.parentStaffEntry.graphicalVoiceEntries) {
            const beamNotes: Note[] = other.parentVoiceEntry.Notes[0]?.NoteBeam?.Notes;
            if (other === entry || other.parentVoiceEntry.IsGrace || other.parentVoiceEntry.StemDirection !== towardSlur ||
                !(beamNotes?.length > 1) || beamNotes[start ? 0 : beamNotes.length - 1].ParentVoiceEntry !== other.parentVoiceEntry ||
                !other.parentVoiceEntry.Notes.some(note => note.Pitch && entry.parentVoiceEntry.Notes.some(own =>
                    own.Pitch && own.Pitch.OperatorEquals(note.Pitch)))) {
                continue;
            }
            const box: BoundingBox = other.PositionAndShape;
            return box.RelativePosition.y + (above ? box.BorderTop : box.BorderBottom);
        }
        return undefined;
    }

    /** startY, but beyond the stem on the slur's side of another voice's note set beside the slur's start note
     *  (VoiceEntry.besideShift): the slur from its own notehead ran through that stem (Sitt, Album Leaves Op. 39 VI m33). Same as
     *  osmd-dart. */
    private beyondBesideStem(entry: GraphicalVoiceEntry, startY: number): number {
        const above: boolean = this.placement === PlacementEnum.Above;
        for (const other of entry.parentStaffEntry.graphicalVoiceEntries) {
            if (other !== entry && other.parentVoiceEntry.besideShift && !entry.parentVoiceEntry.besideShift &&
                other.parentVoiceEntry.StemDirection === (above ? StemDirectionType.Up : StemDirectionType.Down)) {
                const box: BoundingBox = other.PositionAndShape;
                startY = above ? Math.min(startY, box.RelativePosition.y + box.BorderTop) :
                    Math.max(startY, box.RelativePosition.y + box.BorderBottom);
            }
        }
        return startY;
    }

    /** How far (in units) short of the tip of the stem it goes over levelOverBesideStem() moves the ends, besides SlurNoteHeadYOffset. */
    private static readonly besideStemEndInset: number = 0.5;

    /** The ends of a slur whose start beyondBesideStem() moved out by stemLift: from and to notes about as high, the end goes out as
     *  far, and the arc over both is level, its ends at the stem's tip, as engraved (Sitt, Album Leaves Op. 39 VI m33-36, m105-108:
     *  over A4-B flat 4-A4). With the start alone moved out it fell steeply to the last note. Same as osmd-dart. */
    private levelOverBesideStem(startY: number, endY: number, stemLift: number): [number, number] {
        const inset: number = Math.sign(stemLift) * GraphicalSlur.besideStemEndInset;
        if (Math.abs(stemLift) <= Math.abs(inset) || Math.abs(endY - (startY - stemLift)) > 1) {
            return [startY, endY];
        }
        return [startY - inset, endY + stemLift - inset];
    }

    /** The outer edge of the entry's outermost notehead on the slur's side, if its stem points to that side (else undefined). */
    private outerHeadYOnStemSide(entry: GraphicalVoiceEntry): number | undefined {
        const above: boolean = this.placement === PlacementEnum.Above;
        if (entry.parentVoiceEntry.StemDirection !== (above ? StemDirectionType.Up : StemDirectionType.Down)) {
            return undefined;
        }
        const ys: number[] = entry.notes.filter(note => note.sourceNote.PrintObject).map(note => GraphicalSlur.noteYInStaffLine(note));
        if (ys.length === 0) {
            return undefined;
        }
        return above ? Math.min(...ys) - 0.5 : Math.max(...ys) + 0.5;
    }

    /** Whether this slur, from and to notes of one voice in a measure with several voices, lies on the noteheads' side
     *  of that voice: below up stems or above down stems (see calculateStartAndEnd()). */
    private onHeadSideAmongVoices(slurStartNote: GraphicalNote, slurEndNote: GraphicalNote): boolean {
        const startEntry: VoiceEntry = slurStartNote?.parentVoiceEntry?.parentVoiceEntry;
        const endEntry: VoiceEntry = slurEndNote?.parentVoiceEntry?.parentVoiceEntry;
        if (!startEntry || !endEntry || startEntry.ParentVoice !== endEntry.ParentVoice || startEntry.IsGrace || endEntry.IsGrace ||
            !this.staffEntries.some(entry => entry.parentMeasure.hasMultipleVoices())) {
            return false;
        }
        const stem: StemDirectionType = startEntry.StemDirection;
        if (endEntry.StemDirection !== stem) {
            return false;
        }
        return this.placement === PlacementEnum.Below && stem === StemDirectionType.Up ||
            this.placement === PlacementEnum.Above && stem === StemDirectionType.Down;
    }

    /** Whether the slur starts beside the stem of its start note's main note, see graceStartAtMainStem(). */
    private startsAtMainStem: boolean = false;
    /** How far (in units) inside the end of its main note's stem a slur from a grace note starts, see graceStartAtMainStem(). */
    private static readonly graceStartInsideStem: number = 0.5;

    /** The y from which a slur from a grace note over its main note to a later note starts (before SlurNoteHeadYOffset), where the
     *  main note's stem points to the slur's side: beside that stem, graceStartInsideStem inside its end, as printed. Undefined for
     *  other slurs, and where the grace note reaches as far itself. From the small head the slur ran through the main note's stem and
     *  beam, or started beyond a bow or a fingering under the staff (Mozart, Violin Concerto K. 216 I, violin m85, m86, m117, m120:
     *  under E6 before D6-C#6). As in osmd-dart. */
    private graceStartAtMainStem(startNote: GraphicalNote, endNote: GraphicalNote, y: number): number | undefined {
        const grace: VoiceEntry = startNote?.sourceNote?.ParentVoiceEntry;
        if (!grace?.IsGrace || grace.GraceAfterMainNote || this.graceStart || endNote?.sourceNote?.ParentVoiceEntry?.IsGrace) {
            return undefined;
        }
        const above: boolean = this.placement === PlacementEnum.Above;
        const main: GraphicalVoiceEntry = startNote.parentVoiceEntry.parentStaffEntry.graphicalVoiceEntries.find(entry =>
            !entry.parentVoiceEntry.IsGrace && entry.parentVoiceEntry.ParentVoice === grace.ParentVoice);
        if (!main || main === endNote?.parentVoiceEntry || !main.notes.some(note => !note.sourceNote.isRest() && note.sourceNote.PrintObject) ||
            main.parentVoiceEntry.StemDirection !== (above ? StemDirectionType.Up : StemDirectionType.Down)) {
            return undefined;
        }
        const inset: number = GraphicalSlur.graceStartInsideStem + this.rules.SlurNoteHeadYOffset;
        const box: BoundingBox = main.PositionAndShape;
        const atStem: number = box.RelativePosition.y + (above ? box.BorderTop + inset : box.BorderBottom - inset);
        return (above ? atStem < y : atStem > y) ? atStem : undefined;
    }

    /** Distance in units from the staff entry position a grace note shares with its main note to the grace note's
     *  notehead (0 for other notes). As osmd_dart GraphicalSlur._graceNoteXOffset.
     */
    private static graceNoteXOffset(graphicalNote: GraphicalNote): number {
        if (!graphicalNote?.sourceNote?.ParentVoiceEntry?.IsGrace) {
            return 0;
        }
        // Its voice entry is where the grace note is drawn, left of its main note or (a Nachschlag) right of it, relative to
        //   the staff entry, and the note's x is its head's centre (see VexFlowStaffEntry.positionGraceEntries() and
        //   positionNotesAtNoteHeads()). Measured from the main note's head, the slur ended the half of a flag's width right
        //   of a grace note before an unbeamed eighth note with its stem up, as if to that note: the staff entry is in the
        //   middle of the head and flag (Bruch, Romanze Op.85 viola part m11).
        return graphicalNote.parentVoiceEntry.PositionAndShape.RelativePosition.x;
    }

    /** How far (in units) an end point goes off its note at most to keep out of the middle of the staff. */
    private static readonly endPointMaxPull: number = 1;

    /** Y of a slur-above end point: no lower than 1.5 while the point is within the staff. A point on the bottom line
     *  is at a note below the staff, as one under it. */
    private static clampEndPointAbove(y: number, staffHeight: number): number {
        if (y >= staffHeight) {
            return y; // completely below the staff: stay at the note
        }
        return Math.min(y, 1.5);
    }

    /** Y of a slur-below end point: no higher than StaffHeight - 1.5 while the point is within the staff. A point on the
     *  top line is at a note above the staff, as one over it: pulled into the staff, the slur below a pair of grace notes
     *  over the staff dived from the first one to the fourth line (Mozart, K.191 III bassoon m270 and m338: B-flat3 and
     *  C4 after the trill, the B-flat3's ink ending on the top line, the C4's half a space above it). */
    private static clampEndPointBelow(y: number, staffHeight: number): number {
        if (y <= 0) {
            return y; // completely above the staff: stay at the note
        }
        return Math.max(y, staffHeight - 1.5);
    }

    /** Start x (relative to the staff line) of a cross-staff piece without its start note: after the begin
     *  instructions of its first measure (also a volta piece, see isVoltaPiece). Undefined for other slurs (the staff
     *  line's start). */
    private pieceStartX(): number | undefined {
        if (!this.isCrossStaffPiece && !this.isVoltaPiece) {
            return undefined;
        }
        const measure: GraphicalMeasure = this.staffEntries[0].parentMeasure;
        if (this.fromStartNote) {
            const start: GraphicalStaffEntry = this.rules.GNote(this.slur.StartNote).parentVoiceEntry.parentStaffEntry;
            return measure.PositionAndShape.RelativePosition.x + start.PositionAndShape.RelativePosition.x;
        }
        return measure.PositionAndShape.RelativePosition.x + measure.beginInstructionsWidth;
    }

    /** y at a system edge of a piece continued from (to) another system, out of the sky (bottom) line from left to
     *  right, the stretch between the edge and the piece's note next to it (see calculateStartAndEnd). Only ink outside
     *  the staff counts: the lines have the staff's top (0) and bottom line (its height) wherever there is nothing beyond
     *  them, and a piece at notes inside the staff keeps its height there, as before (1 unit out from its note); taking
     *  the staff's line for ink pushed it out of the staff, steep (Sibelius III m43 in the app at 1366). */
    private outOfInkAtEdge(lines: SkyBottomLineCalculator, left: number, right: number, y: number, staffHeight: number): number {
        if (!(right > left)) {
            return y;
        }
        const above: boolean = this.placement === PlacementEnum.Above;
        const ink: number = above ? lines.getSkyLineMinInRange(left, right) : lines.getBottomLineMaxInRange(left, right);
        if (!Number.isFinite(ink) || (above ? ink >= 0 : ink <= staffHeight)) {
            return y;
        }
        return above ? Math.min(y, ink) : Math.max(y, ink);
    }

    /** Whether a piece above continued from the system before ends beside its notehead, under the rest of another voice over it: the
     *  upper voice rests, and the slur is the lower one's (Kern, Make Believe, piano m55: it ended in the 8th rest over the half
     *  note). As a slur in the line. Not under the rest of a voice of cue notes: that slur goes over the rest
     *  (Beethoven, Romance Op.50, m27). Same as osmd-dart. */
    private static pieceEndsUnderRest(end: GraphicalVoiceEntry): boolean {
        if (end.parentVoiceEntry.StemDirection === StemDirectionType.Up) {
            return false;
        }
        const others: GraphicalVoiceEntry[] = (end.parentStaffEntry.graphicalVoiceEntries ?? []).filter(other =>
            other !== end && !other.parentVoiceEntry.IsGrace && other.notes.some(note => note.sourceNote.PrintObject));
        const top: number = end.PositionAndShape.RelativePosition.y + end.PositionAndShape.BorderTop;
        return others.length > 0 && others.every(other => other.notes[0].sourceNote.isRest() &&
            !other.notes[0].sourceNote.IsCueNote &&
            GraphicalSlur.restInk(other)?.bottom <= top);
    }

    /** y at a system edge of a piece continued from (to) another system, out of the notes of the staff entry next to it (their
     *  heads and stems). Same as osmd-dart. */
    private outOfNotesAt(staffEntry: GraphicalStaffEntry, y: number): number {
        for (const entry of staffEntry.graphicalVoiceEntries) {
            if (entry.notes.length === 0 || entry.notes[0].sourceNote.isRest()) {
                continue;
            }
            const box: BoundingBox = entry.PositionAndShape;
            y = this.placement === PlacementEnum.Above ? Math.min(y, box.RelativePosition.y + box.BorderTop) :
                Math.max(y, box.RelativePosition.y + box.BorderBottom);
        }
        return y;
    }

    /** The least length (in staff spaces) of a piece continued from the system before to its end note (see
     *  calculateStartAndEnd). */
    public static readonly continuedPieceMinLength: number = 1.5;

    /** Start x of a piece continued from the system before (no start note on its staff line, not a cross-staff or
     *  volta piece): after the begin instructions (clef, key and time signature) of its first measure. */
    private continuedPieceStartX(): number {
        const measure: GraphicalMeasure = this.staffEntries[0]?.parentMeasure;
        if (!measure) {
            return 0;
        }
        return measure.PositionAndShape.RelativePosition.x + measure.beginInstructionsWidth;
    }

    /** End x of a cross-staff piece without its end note: the end of its last measure (see [[pieceStartX]]). */
    private pieceEndX(): number | undefined {
        if (!this.isCrossStaffPiece && !this.isVoltaPiece) {
            return undefined;
        }
        const measure: GraphicalMeasure = this.staffEntries[this.staffEntries.length - 1].parentMeasure;
        return measure.PositionAndShape.RelativePosition.x + measure.PositionAndShape.Size.width;
    }

    /**
     * The y that the slur keeps its distance (SlurNoteHeadYOffset) from at its start or end note: beyond the note's articulations
     * on the slur's side that go between the note and the slur. Only staccato dots and wedges and tenuto lines do (Behind Bars
     * p. 121): another mark, e.g. an accent or a fermata, and the ones beyond it go outside the slur, which stays closer to the
     * note (p. 122), and placeArticulationsOutside() moves them beyond it, with the fingerings stacked on them. Unless that takes
     * them too far from the note: then the slur goes past them too (see retryPastArticulationsOutside()).
     * So does an ornament, e.g. a trill or a mordent, which wasn't taken into account: the slur started at the note under it and
     * could run through it (isc's comment on PR #1830: Bach, Invention No. 1, m. 14, rising steeply to the next notes; Mozart,
     * Sonata K. 545, m. 15 and 17, under the trill). The marks under it stay inside, see below.
     * The marks are taken where Vexflow draws them, e.g. the staccato of a note on a line in the next stave space.
     * The corners of the marks the slur clears go to articulationCorners, for clearObstacles() to keep the curve that far from them
     * over their width too: e.g. the end of a slur above a stem-up note is at the stem, right of a staccato at the stem end, and a
     * short slur rising to it ran over the dot lower than its end.
     * @param note the slur's start or end note
     * @param isStart whether it is the start note
     * @param headX the x of the center of the note head, relative to the staff line
     * @param y the border of the note's voice entry on the slur's side, relative to the staff line
     * @param atMainStem whether y is beside the main note's stem, see graceStartAtMainStem()
     * @returns y, or the outer edge of the outermost of the marks inside the slur
     */
    private getYPastArticulations(note: GraphicalNote, isStart: boolean, headX: number, y: number, otherNote?: GraphicalNote,
                                  atMainStem: boolean = false): number {
        const vfnote: any = (note as VexFlowGraphicalNote).vfnote?.[0];
        const otherVfnote: any = (otherNote as VexFlowGraphicalNote)?.vfnote?.[0];
        const stave: any = vfnote?.getStave?.();
        if (!stave) {
            return y;
        }
        const above: boolean = this.placement === PlacementEnum.Above;
        const outward: number = above ? -1 : 1;
        const position: number = above ? VF.Modifier.Position.ABOVE : VF.Modifier.Position.BELOW;
        const staveTopY: number = stave.getYForLine(0); // relative to the staff line, like the notes (see VexFlowMeasure.correctNotePositions())
        const marks: ArticulationOutside[] = vfnote.getModifiers()
            // (a breath mark is after the note)
            .filter((modifier: any) => (modifier.getCategory() === VF.Articulation.CATEGORY && modifier.type !== "abr" ||
                modifier.getCategory() === VF.Ornament.CATEGORY) && modifier.getPosition() === position)
            .map((articulation: any): ArticulationOutside => {
                const measure: () => ArticulationExtent = () => {
                    const extent: {left: number, right: number, top: number, bottom: number} = articulation.getExtent();
                    const [top, bottom] = [(extent.top - staveTopY) / unitInPixels, (extent.bottom - staveTopY) / unitInPixels];
                    return {
                        left: headX + extent.left / unitInPixels,
                        right: headX + extent.right / unitInPixels,
                        near: above ? -bottom : top, // as distances outward, see getOutwardExtent()
                        far: above ? -top : bottom,
                        // (fork: every mark goes inside but the ones layoutFermatasOverSlurs() moves beyond the slur, see
                        //   goesOutsideSlurs(): e.g. a bowing stays between the note and the slur, as before)
                        inside: GraphicalSlur.articulationsInsideSlur.includes(articulation.type) ||
                            !(articulation.goesOutsideSlurs || articulation.getCategory() === VF.Ornament.CATEGORY ||
                              GraphicalSlur.isFermata({articulation} as ArticulationOutside)),
                    };
                };
                return {...measure(), isStart, articulation, measure};
            })
            // (fork: a mark further out than the slur's start at the main note's stem is beyond the slur already, see graceStartAtMainStem())
            .filter((mark: ArticulationOutside) => !atMainStem || mark.near < y * outward + this.rules.SlurNoteHeadYOffset);
        marks.sort((a: ArticulationExtent, b: ArticulationExtent): number => a.near - b.near); // from the note outward
        // a fermata goes outside even when the other marks don't (Behind Bars pp. 188-189, see retryPastArticulationsOutside()), but
        //   none of a grace note's do, which VexFlowMusicSheetCalculator.calculateMeasureXLayout() doesn't reset for each render,
        //   nor the articulations under an ornament, which Vexflow stacks on them and doesn't move along (see Ornament.format())
        const clearEvery: boolean = isStart ? this.clearingEveryArticulationAt?.start : this.clearingEveryArticulationAt?.end;
        const ornamentIndex: number = marks.findIndex((mark: ArticulationOutside) => mark.articulation.getCategory() === VF.Ornament.CATEGORY);
        let distance: number = y * outward; // how far out the start or end is
        let passed: number = 0; // the marks the start or end goes past
        for (const [index, mark] of marks.entries()) {
            // (fork: an accent under an ornament goes beyond the slur with the ornament over it, see
            //   VexFlowMusicSheetCalculator.layoutOrnament(), user decision 10-28)
            const keepInside: boolean = note.sourceNote.IsGraceNote || index < ornamentIndex && !mark.articulation.goesOutsideSlurs;
            // (fork: an ornament at the start or end note goes over the slur also where the slur leaves the note steeply, user
            //   decision 10-24, Couperin Concerts royaux I Prelude m7, see VexFlowMusicSheetCalculator.layoutOrnament(); upstream
            //   takes the slur past it then, like an accent)
            const staysOutside: boolean = GraphicalSlur.isFermata(mark) || mark.articulation.getCategory() === VF.Ornament.CATEGORY;
            if (!mark.inside && !keepInside && (!clearEvery || staysOutside)) {
                const outside: ArticulationOutside[] = marks.slice(index);
                this.articulationsOutside.push(...outside);
                this.addLabelsOutside(note, isStart, outside);
                break;
            }
            distance = Math.max(distance, mark.far);
            this.articulationCorners.push(new PointF2D(mark.left, mark.far * outward), new PointF2D(mark.right, mark.far * outward));
            passed++;
        }
        // (fork: past a bow drawn outside the fingerings of its note as well, see VexFlowBowGlyph: a bow stays between the note and the
        //   slur, and with it the fingerings under it. The slur started beside them, under the bow: Popper, High School of Cello
        //   Playing Op. 73 No. 23 m73. As osmd-dart's GraphicalSlur._yOverArticulation())
        if (passed === marks.length && !note.sourceNote.IsGraceNote) {
            for (const {PositionAndShape: box, Label: label} of note.parentVoiceEntry.parentStaffEntry.FingeringEntries ?? []) {
                const far: number = this.getOutwardExtent(box)[1];
                if (VexFlowBowGlyph.isBowLabel(label.text) && far > distance) {
                    distance = far;
                    this.articulationCorners.push(new PointF2D(box.RelativePosition.x + box.BorderLeft, far * outward),
                                                  new PointF2D(box.RelativePosition.x + box.BorderRight, far * outward));
                }
            }
        }
        // (fork: past the number of the note's tuplet over the marks it went past as well, as the sky line raise over the marks
        //   did before 2.2.1: the 3 over the up-bow of Prokofiev Op.19 I violin m58 G3, where the slur from the G3 starts, stays
        //   inside the slur - a slur through it moved it beyond the slur, see VexFlowMusicSheetCalculator.layoutFermatasOverSlurs().
        //   Not past the bracket of a tuplet the slur is within (its other end's note in the tuplet too): the bracket goes outside
        //   the slur, as at a note without marks (Gliere, Horn Concerto III m226: the slur from F5 to Db5, staccatos on both, in a
        //   bracketed triplet from an eighth rest went over the bracket, the print has it under; user decision 11-14). The bracket
        //   of a tuplet the slur goes on out of stays inside it (Prokofiev, the slur from the G3 to the next measure's E5). As in
        //   osmd-dart (GraphicalSlur._articulationInkInBracketedTuplet()).)
        if (passed > 0) {
            const measure: VexFlowMeasure = note.parentVoiceEntry.parentStaffEntry.parentMeasure as VexFlowMeasure;
            for (const ink of measure.TupletNumberInk ?? []) {
                if (ink.above === above && !(ink.bracketed && otherVfnote && ink.tuplet.getNotes().includes(otherVfnote)) &&
                    ink.left <= headX && headX <= ink.right &&
                    ink.tuplet.getNotes().includes(vfnote)) {
                    if (ink.arc) {
                        // past the arc of a curved bracket where the slur starts and over its way, not past its box: the slur
                        //   started over the arc's top, beside its low end, fell steeply through the box's corner, and the
                        //   arc went over the slur (Goens, Scherzo Op. 12 No. 2, cello m85, m129; the print has the arc under
                        //   the slur, close to the notes)
                        const way: { x: number, y: number }[] = ink.arc.filter(point => isStart ? point.x >= headX : point.x <= headX);
                        const at: { x: number, y: number } = isStart ? way[0] : way[way.length - 1];
                        distance = Math.max(distance, at.y * outward);
                        this.articulationCorners.push(...way.map(point => new PointF2D(point.x, point.y)));
                        continue;
                    }
                    distance = Math.max(distance, above ? -ink.top : ink.bottom);
                    if (ink.bracketed) {
                        // and past the bracket's end on the slur's way: a slur falling steeply from the second note of a bracketed
                        //   triplet ran into it, which moved the bracket over the slur, both far above the notes (Reger, Suite
                        //   Op. 131d No. 3 I m17)
                        this.articulationCorners.push(new PointF2D(isStart ? ink.right : ink.left, above ? ink.top : ink.bottom));
                    }
                }
            }
        }
        // (fork: beside the end of the arc of a curved bracket the slur comes over: not more than a space nearer to the note than
        //   that end, as printed. Down at the notehead the slur fell steeply along the arc's end and through it. Only where a mark
        //   takes the slur past the arc at its other end: one that starts at the notehead stays under the arc, and its raised end
        //   hung in the air (the same measures in the score, without the bow))
        const parent: VexFlowMeasure = note.parentVoiceEntry.parentStaffEntry.parentMeasure as VexFlowMeasure;
        for (const ink of otherVfnote && GraphicalSlur.hasMarkInsideSlur(otherVfnote, position) ? parent.TupletNumberInk ?? [] : []) {
            const notes: any[] = ink.arc && ink.above === above ? ink.tuplet.getNotes() : [];
            if (notes.includes(otherVfnote) && !notes.includes(vfnote)) {
                const end: { x: number, y: number } = isStart ? ink.arc[0] : ink.arc[ink.arc.length - 1];
                if (Math.abs(end.x - headX) < GraphicalSlur.besideArcReach) {
                    distance = Math.max(distance, end.y * outward - 1);
                }
            }
        }
        return distance * outward;
    }

    /** Whether the note has an articulation at the position that its slur goes past, see getYPastArticulations(). */
    private static hasMarkInsideSlur(vfnote: any, position: number): boolean {
        return vfnote.getModifiers().some((modifier: any) => modifier.getCategory() === VF.Articulation.CATEGORY &&
            modifier.type !== "abr" && modifier.getPosition() === position && !modifier.goesOutsideSlurs &&
            !GraphicalSlur.isFermata({articulation: modifier} as ArticulationOutside));
    }

    /** How near (units) the end of a curved bracket's arc is to a slur's end note to raise the slur's end, see getYPastArticulations(). */
    private static readonly besideArcReach: number = 2;

    /**
     * Adds the labels stacked on the articulations left outside the slur at its start or end note to labelsOutside, to move along
     * with them: over them and beyond them, the fingerings of the note's staff entry (MusicSheetCalculator.calculateFingerings()
     * places them after the articulations) and, above the first staffline of the system, a measure number
     * (MusicSheetCalculator.calculateMeasureNumberPlacement(), before the fingerings).
     * @param outside the articulations left outside the slur, from the note outward
     */
    private addLabelsOutside(note: GraphicalNote, isStart: boolean, outside: ArticulationOutside[]): void {
        const staffLine: StaffLine = note.parentVoiceEntry.parentStaffEntry.parentMeasure.ParentStaffLine;
        const labels: LabelOutside[] = (note.parentVoiceEntry.parentStaffEntry.FingeringEntries ?? []).map((fingering: GraphicalLabel) => {
            const box: BoundingBox = fingering.PositionAndShape; // relative to the staffline
            return {box, isStart, left: box.RelativePosition.x + box.BorderLeft, right: box.RelativePosition.x + box.BorderRight,
                    isFingering: true};
        });
        const system: MusicSystem = staffLine?.ParentMusicSystem;
        if (this.placement === PlacementEnum.Above && staffLine === system?.StaffLines[0]) {
            for (const measureNumber of system.MeasureNumberLabels) {
                const box: BoundingBox = measureNumber.PositionAndShape;
                const x: number = box.RelativePosition.x - staffLine.PositionAndShape.RelativePosition.x;
                labels.push({box, isStart, left: x + box.BorderLeft, right: x + box.BorderRight, isFingering: false});
            }
        }
        const left: number = Math.min(...outside.map((mark: ArticulationOutside) => mark.left));
        const right: number = Math.max(...outside.map((mark: ArticulationOutside) => mark.right));
        for (const label of labels) {
            if (label.right > left && label.left < right && this.getOutwardExtent(label.box)[0] >= outside[0].near) {
                this.labelsOutside.push(label);
            }
        }
    }

    /** Whether the articulation is a fermata, which goes outside a slur at its start or end also when the other marks don't
     *  (see getYPastArticulations()). */
    private static isFermata(mark: ArticulationOutside): boolean {
        return mark.articulation.type.startsWith("a@"); // above or below
    }

    /**
     * Keeps the articulations left outside the slur at its start or end (see getYPastArticulations()) that the curve passes
     * beyond inside it after all, as they are not in its way: e.g. a slur below a note high above the staff starts below the
     * staff (calculateStartAndEnd()), and an accent under the note is between them. From the note outward, up to the first one
     * the curve runs into or passes under. The labels stacked on them then don't move either (see placeArticulationsOutside()).
     * @returns For the start and the end, whether the curve passes one of those closer than SlurNoteHeadYOffset, the distance it
     *          keeps from the marks inside it, less a little (see retryPastArticulationsOutside()).
     */
    private keepPassedArticulationsInside(): {start: boolean, end: boolean} {
        const passedClose: {start: boolean, end: boolean} = {start: false, end: false};
        for (const isStart of [true, false]) {
            const marks: ArticulationOutside[] = this.articulationsOutside.filter((mark: ArticulationOutside) => mark.isStart === isStart);
            let passed: number = 0;
            for (const mark of marks) {
                const beyond: number = this.getDistanceBeyond(mark.left, mark.right, mark.far);
                if (beyond < 0) {
                    break;
                }
                if (beyond < this.rules.SlurNoteHeadYOffset - 0.1) {
                    passedClose[isStart ? "start" : "end"] = true;
                }
                passed++;
            }
            if (passed === 0) {
                continue;
            }
            this.articulationsOutside = this.articulationsOutside.filter((mark: ArticulationOutside) => !marks.slice(0, passed).includes(mark));
            if (passed === marks.length) {
                this.labelsOutside = this.labelsOutside.filter((label: LabelOutside) => label.isStart !== isStart);
            }
        }
        return passedClose;
    }

    /** How far the curve passes beyond a box from left to right (relative to the staffline) whose far edge is far out (see
     *  getOutwardExtent()), at the closest over its width: negative if it runs into it or passes under it, Infinity if it doesn't
     *  reach over it. */
    private getDistanceBeyond(left: number, right: number, far: number): number {
        const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
        let beyond: number = Number.POSITIVE_INFINITY;
        for (let i: number = 0; i <= 200; i++) {
            // (calculateCurvePointAtIndex(1) is not the end point, but (0, 0))
            const point: PointF2D = i < 200 ? this.calculateCurvePointAtIndex(i / 200) : this.bezierEndPt;
            if (point.x >= left && point.x <= right) {
                beyond = Math.min(beyond, point.y * outward - far);
            }
        }
        return beyond;
    }

    /**
     * Calculates the curve again if placeArticulationsOutside() would move the articulations left outside the slur at its start
     * or end too far from their note, this time with the slur past every articulation of that note but a fermata: if the slur
     * leaves the note so steeply that it gets more than articulationOutsideSlurMaxRise further out over them than at its tip, e.g.
     * a short slur rising to a high note (Behind Bars p. 122: accents at the ends of a slur go inside it when they would otherwise
     * be too far from the note to be immediately apparent; a pause goes outside, pp. 188-189). Or if the curve passes too close
     * beyond one it keeps inside (see keepPassedArticulationsInside()). Before retryPastEndFingerings(), whose fingerings are then
     * those of the new curve.
     * @param passedClose For the start and the end, whether the curve passes too close beyond an articulation it keeps inside.
     * @returns Whether the curve was calculated again (and added to the sky or bottom line), so there is nothing left to do.
     */
    private retryPastArticulationsOutside(rules: EngravingRules, passedClose: {start: boolean, end: boolean}): boolean {
        if (this.clearingEveryArticulationAt || this.fingeringsRunInto) {
            return false; // this is a later calculation
        }
        // (fork: the marks left outside go beyond the slur however steeply it leaves the note - an accent at the first note of a
        //   tuplet with a slur from it over the slur, Lalo Op.21 III violin m44; over an accent, the slur bent into a steep stroke,
        //   see goesOutsideSlurs(), user decision 10-08. VexFlowMusicSheetCalculator.layoutFermatasOverSlurs() moves them, see
        //   EngravingRules.SlurPlacesArticulationsOutside)
        const tooFar: (isStart: boolean) => boolean = (isStart: boolean) => rules.SlurPlacesArticulationsOutside &&
            this.getShiftOutside(isStart) > 0 && this.getRiseOutside(isStart) > GraphicalSlur.articulationOutsideSlurMaxRise;
        const retry: {start: boolean, end: boolean} = {start: passedClose.start || tooFar(true), end: passedClose.end || tooFar(false)};
        if (!retry.start && !retry.end) {
            return false;
        }
        this.clearingEveryArticulationAt = retry;
        try {
            this.calculateCurve(rules);
        } finally {
            this.clearingEveryArticulationAt = undefined;
        }
        return true;
    }

    /**
     * Moves the articulations of the start and end notes that getYPastArticulations() left outside the slur beyond it, where it
     * would run into them or pass closer to them than articulationOutsideSlurDistance, with the labels stacked on them, and adds
     * them to the sky or bottom line. Behind Bars p. 122: accents at the beginning and end of a slur go outside it, so that the
     * slur can remain closer to the note heads; pp. 188-189: so does a pause. Each mark stays at least as far from the one under
     * it as Vexflow put it.
     * The marks move by their y_shift, which VexFlowMusicSheetCalculator.calculateMeasureXLayout() resets for every render.
     * A measure number is added to the sky line after the slurs (MusicSheetCalculator.calculateMeasureNumberSkyline()).
     */
    private placeArticulationsOutside(staffLine: StaffLine): void {
        const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
        for (const isStart of [true, false]) {
            const shift: number = this.getShiftOutside(isStart);
            if (shift <= 0) {
                continue;
            }
            let moved: number = 0; // the most a mark moved
            let under: {far: number, newFar: number}; // the far edge of the mark under the next one, before and after moving it
            for (const mark of this.articulationsOutside.filter((outside: ArticulationOutside) => outside.isStart === isStart)) {
                const near: number = under ? Math.max(mark.near + shift, under.newFar + mark.near - under.far) : mark.near + shift;
                let extent: ArticulationExtent = mark.measure();
                // Vexflow snaps it to a half stave space, never back, but up to half a space out: a smaller shift can leave it where it
                //   is, e.g. 0.15 for an accent just above the staff
                for (let i: number = 0; i < 8 && extent.near < near - 0.001; i++) {
                    const step: number = Math.max(near - extent.near, 0.1);
                    mark.articulation.setYShift((mark.articulation.y_shift ?? 0) + step * outward * unitInPixels);
                    extent = mark.measure();
                }
                moved = Math.max(moved, extent.near - mark.near);
                under = {far: mark.far, newFar: extent.far};
                this.addToSkyBottomLine(staffLine, extent.left, extent.right, extent.far);
            }
            for (const label of this.labelsOutside.filter((outside: LabelOutside) => outside.isStart === isStart)) {
                label.box.RelativePosition.y += moved * outward;
                if (label.isFingering) {
                    this.addToSkyBottomLine(staffLine, label.left, label.right, this.getOutwardExtent(label.box)[1]);
                }
            }
        }
    }

    /** How far the articulations left outside the slur at its start or end (see getYPastArticulations()), and the labels stacked
     *  on them, have to move out to keep articulationOutsideSlurDistance from the slur as drawn, over their width (0 if they do). */
    private getShiftOutside(isStart: boolean): number {
        const boxes: {left: number, right: number, near: number}[] =
            this.articulationsOutside.filter((mark: ArticulationOutside) => mark.isStart === isStart);
        for (const label of this.labelsOutside.filter((outside: LabelOutside) => outside.isStart === isStart)) {
            boxes.push({left: label.left, right: label.right, near: this.getOutwardExtent(label.box)[0]});
        }
        let shift: number = 0;
        if (boxes.length > 0) {
            for (const point of this.getOuterEdge()) {
                for (const box of boxes) {
                    if (point.x >= box.left && point.x <= box.right) {
                        shift = Math.max(shift, point.distance + GraphicalSlur.articulationOutsideSlurDistance - box.near);
                    }
                }
            }
        }
        return shift;
    }

    /** How much further out the slur's outer edge gets over the articulations left outside it at its start or end, but fermatas,
     *  than at its tip (0 if there are none): see retryPastArticulationsOutside(). */
    private getRiseOutside(isStart: boolean): number {
        const marks: ArticulationOutside[] = this.articulationsOutside.filter((mark: ArticulationOutside) =>
            mark.isStart === isStart && !GraphicalSlur.isFermata(mark));
        const edge: {x: number, distance: number}[] = this.getOuterEdge();
        const tip: {x: number, distance: number} = isStart ? edge[0] : edge[edge.length - 1];
        let rise: number = 0;
        for (const point of edge) {
            if (marks.some((mark: ArticulationOutside) => point.x >= mark.left && point.x <= mark.right)) {
                rise = Math.max(rise, point.distance - tip.distance);
            }
        }
        return rise;
    }

    /** Points along the outer edge of the slur as VexFlowMusicSheetDrawer.drawSlur() draws it, the curve with its ends 0.05 and its
     *  control points 0.3 further out: their x, relative to the staffline, and how far out they are (see getOutwardExtent()). */
    private getOuterEdge(): {x: number, distance: number}[] {
        const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
        const [p0, p1, p2, p3] = [this.bezierStartPt, this.bezierStartControlPt, this.bezierEndControlPt, this.bezierEndPt];
        const points: {x: number, distance: number}[] = [];
        for (let i: number = 0; i <= 200; i++) {
            const t: number = i / 200;
            const [b0, b1, b2, b3] = [(1 - t) * (1 - t) * (1 - t), 3 * (1 - t) * (1 - t) * t, 3 * (1 - t) * t * t, t * t * t];
            points.push({
                x: b0 * p0.x + b1 * p1.x + b2 * p2.x + b3 * p3.x,
                distance: (b0 * p0.y + b1 * p1.y + b2 * p2.y + b3 * p3.y) * outward + 0.05 * (b0 + b3) + 0.3 * (b1 + b2),
            });
        }
        return points;
    }

    /** Adds a box from left to right (relative to the staffline) whose far edge is far out (see getOutwardExtent()) to the sky or
     *  bottom line, like calculateCurve() the curve. */
    private addToSkyBottomLine(staffLine: StaffLine, left: number, right: number, far: number): void {
        const above: boolean = this.placement === PlacementEnum.Above;
        const line: number[] = above ? staffLine.SkyLine : staffLine.BottomLine;
        const samplingUnit: number = staffLine.SkyBottomLineCalculator.SamplingUnit;
        for (let i: number = Math.max(0, Math.floor(left * samplingUnit)); i < Math.min(line.length, Math.ceil(right * samplingUnit)); i++) {
            line[i] = above ? Math.min(line[i], -far) : Math.max(line[i], far);
        }
    }

    /** Vexflow's types of the articulations that go inside a slur also at its start and end note (see getYPastArticulations()):
     *  staccato, staccatissimo (wedge), tenuto. */
    private static readonly articulationsInsideSlur: string[] = ["a.", "av", "a-"];
    /** How far an articulation outside a slur at its start or end stays from it (see placeArticulationsOutside()). */
    private static readonly articulationOutsideSlurDistance: number = 0.3;
    /** How much further out than at its tip a slur may get over the articulations outside it at its start or end: if it leaves the
     *  note more steeply, they go inside it (see retryPastArticulationsOutside()). Over an accent, a slur leaving the note gently
     *  rises up to about 0.45. */
    private static readonly articulationOutsideSlurMaxRise: number = 0.6;
    /** How many times a slur's end goes further out past the accidentals of its end note at most (see retryPastEndAccidentals()). */
    private static readonly endPastAccidentalsMaxTries: number = 3;

    /** The thin line of a backward repeat sign, before the measure's end. */
    private static readonly repeatThinLineX: number = 0.8;

    /** Where a slur without end note ends (see Slur.HasUnattachedEnd), relative to the staffline: at the barline of its
     *  measure, before the end instructions like a repeat sign or a clef change at the measure end.
     *  If that's too close to the start note to look like a slur (e.g. before a repeat sign), it reaches a bit past the note,
     *  over the repeat dots, but not up to the barline. Out of the staff it goes over the dots of a repeat sign to its thin line, as
     *  printed (Schumann, Volksstücke im Volkston III, cello m17: from the C4 over the staff, tied back to the repeat's start).
     */
    private getUnattachedEndX(): number {
        const endMeasure: GraphicalMeasure = this.staffEntries[this.staffEntries.length - 1].parentMeasure;
        const measureEndX: number = endMeasure.PositionAndShape.RelativePosition.x + endMeasure.PositionAndShape.Size.width;
        const startStaffEntry: GraphicalStaffEntry = this.staffEntries[0];
        const minEndX: number = startStaffEntry.parentMeasure.PositionAndShape.RelativePosition.x +
            startStaffEntry.PositionAndShape.RelativePosition.x + startStaffEntry.PositionAndShape.BorderRight + 0.8;
        const note: GraphicalNote = startStaffEntry.findGraphicalNoteFromNote(this.slur.StartNote);
        const noteY: number = note ? GraphicalSlur.noteYInStaffLine(note) : undefined;
        if (endMeasure.parentSourceMeasure.endsWithLineRepetition() && !endMeasure.parentSourceMeasure.hasEndClef &&
            (this.placement === PlacementEnum.Above ? noteY <= 0.5 : noteY >= endMeasure.ParentStaffLine?.StaffHeight - 0.5)) {
            return measureEndX - GraphicalSlur.repeatThinLineX;
        }
        return Math.max(measureEndX - (endMeasure.endInstructionsWidth ?? 0), Math.min(minEndX, measureEndX - 0.5));
    }

    /**
     * This method calculates the placement of the Curve.
     * @param skyBottomLineCalculator
     * @param staffLine
     */
    private calculatePlacement(skyBottomLineCalculator: SkyBottomLineCalculator, staffLine: StaffLine): void {
        // old version: when lyrics are given place above:
        // if ( !this.slur.StartNote.ParentVoiceEntry.LyricsEntries.isEmpty || (this.slur.EndNote
        //                                     && !this.slur.EndNote.ParentVoiceEntry.LyricsEntries.isEmpty) ) {
        //     this.placement = PlacementEnum.Above;
        //     return;
        // }

        if (this.pieceSide !== undefined) {
            this.placement = this.pieceSide;
            return;
        }
        if (this.rules.SlurPlacementFromXML && this.slur.PlacementXml !== PlacementEnum.NotYetDefined) {
            this.placement = this.slur.PlacementXml;
            return;
        }

        // if any StaffEntry belongs to a Measure with multiple Voices, than
        // if Slur's Start- or End-Note belongs to a LinkedVoice Below else Above
        for (let idx: number = 0, len: number = this.staffEntries.length; idx < len; ++idx) {
            const graphicalStaffEntry: GraphicalStaffEntry = this.staffEntries[idx];
            if (graphicalStaffEntry.parentMeasure.hasMultipleVoices()) {
                const crossVoiceSide: PlacementEnum = this.crossVoiceMixedStemsSide();
                if (crossVoiceSide !== undefined) {
                    this.placement = crossVoiceSide;
                    return;
                }
                if (this.slur.StartNote.ParentVoiceEntry.ParentVoice instanceof LinkedVoice ||
                    this.slur.EndNote?.ParentVoiceEntry.ParentVoice instanceof LinkedVoice) {
                    this.placement = PlacementEnum.Below;
                } else { this.placement = PlacementEnum.Above; }
                return;
            }
        }

        // when lyrics are given place above:
        for (let idx: number = 0, len: number = this.staffEntries.length; idx < len; ++idx) {
            const graphicalStaffEntry: GraphicalStaffEntry = this.staffEntries[idx];
            if (graphicalStaffEntry.LyricsEntries.length > 0) {
                this.placement = PlacementEnum.Above;
                return;
            }
        }
        // A slur to the grace notes after its own start note (a trill's termination) goes on the side of their heads, whatever
        //   the start note's stem: below them with their stems up (Quantz, Flute Concerto QV 5:174 I m85, m86: F#5 with its
        //   stem down). Same as osmd-dart. A slur to grace notes before a later main note goes by the start note, see below.
        // So does one between those grace notes, which share the main note's staff entry (Haydn, Cello Concerto No. 2 m142).
        const ownAfterGrace: VoiceEntry = this.slur.EndNote?.ParentVoiceEntry;
        const slurStart: VoiceEntry = this.slur.StartNote?.ParentVoiceEntry;
        if ((GraphicalSlur.isToOwnAfterGrace(slurStart, ownAfterGrace) ||
            slurStart?.IsGrace && slurStart.GraceAfterMainNote && ownAfterGrace?.IsGrace && ownAfterGrace.GraceAfterMainNote &&
            slurStart.ParentSourceStaffEntry === ownAfterGrace.ParentSourceStaffEntry) &&
            (ownAfterGrace.StemDirection === StemDirectionType.Up || ownAfterGrace.StemDirection === StemDirectionType.Down)) {
            this.placement = ownAfterGrace.StemDirection === StemDirectionType.Up ? PlacementEnum.Below : PlacementEnum.Above;
            return;
        }
        const startStaffEntry: GraphicalStaffEntry = this.staffEntries[0];
        const endStaffEntry: GraphicalStaffEntry = this.staffEntries[this.staffEntries.length - 1];

        // single Voice, opposite to StemDirection
        // here should only be one voiceEntry, so we can take graphicalVoiceEntries[0]:
        const startStemDirection: StemDirectionType = startStaffEntry.graphicalVoiceEntries[0].parentVoiceEntry.StemDirection;
        // A slur that stops on a grace note (whose stem is up whatever its pitch, mostly) is placed by its start note, like
        //   MuseScore does: e.g. above from a note with its stem down (upstream 3.0.0, PR #2010). The end staff entry's first
        //   voice entry would be its main note's or another grace note's, and with mixed stems the slur went to the side with
        //   less in its way: below a stem-down note, from the end of its stem (a trill's termination). As osmd-dart.
        const endsOnGraceNote: boolean = this.slur.EndNote?.ParentVoiceEntry?.IsGrace === true &&
            this.slur.StartNote?.ParentVoiceEntry?.IsGrace !== true;
        const endStemDirection: StemDirectionType = endsOnGraceNote ? startStemDirection :
            endStaffEntry.graphicalVoiceEntries[0].parentVoiceEntry.StemDirection;
        if (startStemDirection  ===
            endStemDirection) {
            this.placement = (startStemDirection === StemDirectionType.Up) ? PlacementEnum.Below : PlacementEnum.Above;
            if (this.rules.SlurPlacementAtStems) {
                this.placement = (startStemDirection === StemDirectionType.Up) ? PlacementEnum.Above : PlacementEnum.Below;
            }
        } else {
            // Placement at the side with the minimum border
            let sX: number = startStaffEntry.PositionAndShape.BorderLeft + startStaffEntry.PositionAndShape.RelativePosition.x
                        + startStaffEntry.parentMeasure.PositionAndShape.RelativePosition.x;
            let eX: number = endStaffEntry.PositionAndShape.BorderRight + endStaffEntry.PositionAndShape.RelativePosition.x
                        + endStaffEntry.parentMeasure.PositionAndShape.RelativePosition.x;

            if (this.graceStart) {
                sX += endStaffEntry.PositionAndShape.RelativePosition.x;
            }
            if (this.graceEnd) {
                eX += endStaffEntry.staffEntryParent.PositionAndShape.RelativePosition.x;
            }

            // get SkyBottomLine borders
            const minAbove: number = skyBottomLineCalculator.getSkyLineMinInRange(sX, eX) * -1;
            const maxBelow: number = skyBottomLineCalculator.getBottomLineMaxInRange(sX, eX) - staffLine.StaffHeight;

            if (maxBelow > minAbove - GraphicalSlur.mixedStemsAboveMargin) {
                this.placement = PlacementEnum.Above;
            } else { this.placement = PlacementEnum.Below; }
        }
    }

    /** The angle (from the horizontal) a tangent past the vertical at an end of the curve is turned back to. */
    private static readonly maxEndTangentDegrees: number = 80;

    /**
     * Turns a control point whose tangent stands past the vertical (the control point behind its end) back to
     * maxEndTangentDegrees, at the same distance from its end. The control points come from angles to the line from start
     * to end: with the ends far apart in height that line is steep, and the end's tangent went past the vertical, the curve
     * hooking back like ")" (Mozart, K.191 III piano RH m248: the slur under the stems from the B-flat3/F4 chord to the
     * F4, two units higher). Steep tangents short of the vertical stay. Same as osmd-dart.
     */
    private keepTangentsInside(): void {
        const limit: number = GraphicalSlur.maxEndTangentDegrees * Math.PI / 180;
        const turn: (end: PointF2D, control: PointF2D, inward: number) => PointF2D = (end, control, inward) => {
            const dx: number = (control.x - end.x) * inward;
            const dy: number = control.y - end.y;
            const length: number = Math.sqrt(dx * dx + dy * dy);
            if (length === 0 || dx >= 0) {
                return control;
            }
            return new PointF2D(end.x + inward * length * Math.cos(limit), end.y + Math.sign(dy) * length * Math.sin(limit));
        };
        this.bezierStartControlPt = turn(this.bezierStartPt, this.bezierStartControlPt, 1);
        this.bezierEndControlPt = turn(this.bezierEndPt, this.bezierEndControlPt, -1);
    }

    /**
     * The side of a slur from a note of one voice to a note of another whose stems point different ways:
     * the stem side of its start note. By the voices (a second voice's slur below) it went to the other
     * side and ran from the start note's head to the end of the other note's stem (Mozart K.191 III m309
     * and m323, left hand: voice 3's A3 half note, its stem up once the crossed voices are re-stemmed, to
     * the G3 of voice 2's chord with a down stem; the print slurs it above). Not a slur between neighbouring
     * notes: it joins the noteheads between the voices (isHeadToHeadBetweenVoices(), Boccherini, Cello Concerto
     * No. 2, cello m504: E4 up to A3 down in bariolage). Undefined for any other slur. Same rule as osmd-dart.
     */
    private crossVoiceMixedStemsSide(): PlacementEnum {
        const startEntry: VoiceEntry = this.slur.StartNote?.ParentVoiceEntry;
        const endEntry: VoiceEntry = this.slur.EndNote?.ParentVoiceEntry;
        if (!startEntry || !endEntry || startEntry.ParentVoice === endEntry.ParentVoice || this.staffEntries.length <= 2 ||
            startEntry.IsGrace || endEntry.IsGrace) {
            return undefined;
        }
        const start: StemDirectionType = startEntry.StemDirection;
        const end: StemDirectionType = endEntry.StemDirection;
        if (start === StemDirectionType.Up && end === StemDirectionType.Down) {
            return PlacementEnum.Above;
        }
        if (start === StemDirectionType.Down && end === StemDirectionType.Up) {
            return PlacementEnum.Below;
        }
        return undefined;
    }

    /**
     * How much further (in units) the ink may reach above the staff than below it
     * before a slur between notes with stems in different directions goes below;
     * slurs over mixed stems go above by convention. The two sides are often within
     * a few hundredths of a unit (Davydov Op. 11 m257 in osmd-dart: 1.564 above,
     * 1.556 below, the slur hung below a long beam). Same rule as osmd-dart.
     */
    private static readonly mixedStemsAboveMargin: number = 0.25;

    /**
     * Calculates the curve again if it runs into a fingering of its start or end note, with its start or end past those or beside them
     * (see placePastEndFingerings()), e.g. one right above the last note. calculateTopPoints() and calculateBottomPoints() leave
     * the start and end staff entries out: the tangents to something right above the start or end would be vertical.
     * Only the part of those staff entries the curve passes over counts, from the start or end to the entry's edge
     * towards the other end: not e.g. the fingering left of the stem a slur above a note with its stem up starts at.
     * @param startEntryX The edge of the start note's staff entry towards the end, relative to the staffline.
     * @param endEntryX The edge of the end note's staff entry towards the start.
     * @returns Whether the curve was calculated again (and added to the sky or bottom line), so there is nothing left to do.
     */
    private retryPastEndFingerings(rules: EngravingRules, startNote: GraphicalNote, endNote: GraphicalNote,
                                   startEntryX: number, endEntryX: number): boolean {
        if (this.fingeringsRunInto) {
            return false; // this is a later calculation, past or beside them
        }
        const start: EndExtent[] = this.getFingeringsRunInto(startNote, this.bezierStartPt.x, startEntryX);
        const end: EndExtent[] = this.getFingeringsRunInto(endNote, endEntryX, this.bezierEndPt.x);
        if (start.length === 0 && end.length === 0) {
            return false;
        }
        if (this.moveStemFingeringsOutside(startNote, endNote)) {
            return false;
        }
        this.fingeringsRunInto = {start, end, furthestOut: this.getFurthestOut()};
        try {
            this.calculateCurve(rules);
        } finally {
            this.fingeringsRunInto = undefined;
        }
        return true;
    }

    /** How far (in units) a fingering moveStemFingeringsOutside() moves stays from the curve: its line's thickness and a little
     *  space. */
    private static readonly fingeringOutsideGap: number = 0.35;

    /**
     * A slur from a note to the next one, at the ends of both their stems, both with fingerings there: it stays at the stems, and
     * the fingerings go beyond it, as printed (Mozart, Violin Concerto K. 216 I, piano m35: under the left hand's E flat-G and D-F#,
     * over their 3-4 and 4-5). Past the fingerings of one and back to the other's stem it ran slanting between the numbers. Not
     * where something else is beyond the fingerings already. Same as osmd-dart (GraphicalSlur._moveStemFingeringsOutside).
     * @returns Whether it moved them.
     */
    private moveStemFingeringsOutside(startNote: GraphicalNote, endNote: GraphicalNote): boolean {
        if (!startNote || !endNote || this.staffEntries.length !== 2 || this.graceStart || this.graceEnd) {
            return false;
        }
        const above: boolean = this.placement === PlacementEnum.Above;
        const outward: number = above ? -1 : 1;
        const lines: SkyBottomLineCalculator = this.staffEntries[0].parentMeasure.ParentStaffLine.SkyBottomLineCalculator;
        const samples: PointF2D[] = Array.from({ length: 100 }, (_, i) => this.calculateCurvePointAtIndex(i / 100)).concat(this.bezierEndPt);
        const moves: [EndExtent[], number][] = [];
        for (const [note, y] of [[startNote, this.bezierStartPt.y], [endNote, this.bezierEndPt.y]] as [GraphicalNote, number][]) {
            if (note.parentVoiceEntry.parentVoiceEntry.StemDirection !== (above ? StemDirectionType.Up : StemDirectionType.Down)) {
                return false;
            }
            const boxes: EndExtent[] = (note.parentVoiceEntry.parentStaffEntry.FingeringEntries ?? [])
                .map((fingering: GraphicalLabel) => {
                    const box: BoundingBox = fingering.PositionAndShape;
                    const [near, far] = this.getOutwardExtent(box);
                    return { box, far, left: box.RelativePosition.x + box.BorderLeft, near, right: box.RelativePosition.x + box.BorderRight };
                })
                .filter(({near}: EndExtent) => near > y * outward - 1);
            if (boxes.length === 0 || this.getEndExtents(note).some(({box, near}: EndExtent) =>
                near > y * outward - 1 && !boxes.some(own => own.box === box))) {
                return false;
            }
            const left: number = Math.min(...boxes.map(box => box.left));
            const right: number = Math.max(...boxes.map(box => box.right));
            const line: number = above ? -lines.getSkyLineMinInRange(left, right) : lines.getBottomLineMaxInRange(left, right);
            const under: number[] = samples.filter(p => p.x >= left - 0.2 && p.x <= right + 0.2).map(p => p.y * outward);
            if (line > Math.max(...boxes.map(box => box.far)) + 0.25 || under.length === 0) {
                return false;
            }
            moves.push([boxes, Math.max(0, Math.max(...under) + GraphicalSlur.fingeringOutsideGap - Math.min(...boxes.map(box => box.near)))]);
        }
        for (const [boxes, move] of moves) {
            for (const {box, left, right, far} of boxes) {
                box.RelativePosition.y += outward * move;
                if (above) {
                    lines.updateSkyLineInRange(left, right, -(far + move));
                } else {
                    lines.updateBottomLineInRange(left, right, far + move);
                }
            }
        }
        return true;
    }

    /**
     * Calculates the curve again with its start and end past the fingerings of their notes if it starts or ends beside them
     * (see placePastEndFingerings()), low, and then runs into what the sky or bottom line holds where the curve isn't kept clear of
     * it (see getDepthIntoEnds()): e.g. the sharp of its end note, left of the fingering it ends beside, or the flat of the next
     * note, which it ran through from beside the fingering of its start note, or, for a slur from the previous staffline, the key
     * signature. Past the fingerings, the curve stays further out, as before PR #1830 (isc's comment on PR #1830: Chopin, Ballade
     * No. 1, m. 83, m. 108 and m. 111, Nocturne op. 9 no. 2, m. 27). Unless it runs in about as deep from there: then it was something
     * else, e.g. a slur ending above the start note, and the curve goes beside them again.
     * @param beside Whether the curve starts or ends beside the fingerings.
     * @param startEntryX The x where the sky or bottom line points of calculateTopPoints() or calculateBottomPoints() start.
     * @param endEntryX The x where they end.
     * @param startNote The slur's start note, if it is in this staffline.
     * @param endNote The slur's end note, if it is in this staffline.
     * @returns Whether the curve was calculated again (and added to the sky or bottom line), so there is nothing left to do.
     */
    private retryPastBesideFingerings(rules: EngravingRules, staffLine: StaffLine, beside: boolean, startEntryX: number,
                                      endEntryX: number, startNote: GraphicalNote, endNote: GraphicalNote): boolean {
        const fingerings: FingeringsRunInto = this.fingeringsRunInto;
        const tryingPast: boolean = fingerings?.notBeside === undefined; // beside them, not tried past them yet
        if (!fingerings || fingerings.notBeside === false || tryingPast && !beside) {
            return false; // the first calculation, nothing beside them, or beside them after all
        }
        // (of a slur over notes between its ends, not at the other end's note: how the curve leaves that has little to do with the
        //   fingerings here. Beethoven, Romance Op.50, solo violin m82: the inner slur A5-A5-C6 ended beside the C6's fingering,
        //   and went over it, into the outer slur, for the corner of the natural before the second A5, near its start, in the app)
        const toNextNote: boolean = this.staffEntries.length === 2;
        const depth: number = this.getDepthIntoEnds(staffLine, startEntryX, endEntryX,
                                                    toNextNote || fingerings.besideStart || !startNote,
                                                    toNextNote || fingerings.besideEnd || !endNote);
        if (tryingPast ? depth <= 0 : depth <= fingerings.besideDepth - 0.1) {
            return false;
        }
        fingerings.besideDepth ??= depth;
        fingerings.notBeside = tryingPast;
        this.calculateCurve(rules);
        return true;
    }

    /**
     * Calculates the curve again with its end further out (up for a slur above) if it runs into the accidentals of the chord it
     * ends at (see getEndAccidentals()), or passes closer than half SlurNoteHeadYOffset to them: calculateTopPoints() and
     * calculateBottomPoints() stop at the left border of the end staff entry, left of the accidentals, so the curve ran into e.g.
     * the sharp of a high note it rises to steeply, or the flat of a note it comes down to (sschmidTU's review of PR #1832: Haydn,
     * Concertante, m. 161; Telemann, Sonata No. 1, Dolce, m. 13; Actor Prelude, m. 16; Schubert, An die Musik, m. 16).
     * Not by keeping the curve clear of them with the end at the note: right next to the end, that takes a tangent steeper than
     * SlurTangentMaxAngle (see clearObstacles()), or, steeper tangents counting them in, a high arch over the whole slur.
     * Moving the end out moves the curve near it about as far, so it goes out by how deep the curve ran in, and again if the
     * curve still does, a few times at most. But not further out than the accidentals' far edge plus half SlurNoteHeadYOffset,
     * half as far from them as from the note: rising steeply to its end, the curve is lower over the accidental than there, and
     * the end would float far from the note (Haydn, m. 161). From there, clearObstacles() keeps the curve that far from them,
     * like from the articulations at its start and end (see articulationCorners). A slur that keeps as much space from an
     * accidental as from a note ends far from its note, e.g. a slur below a note with a sharp (Schumann, The Wild Horseman,
     * m. 3), and arches more than needed.
     * @returns Whether the curve was calculated again (and added to the sky or bottom line), so there is nothing left to do.
     */
    private retryPastEndAccidentals(rules: EngravingRules, endNote: GraphicalNote): boolean {
        const past: EndPastAccidentals = this.endPastAccidentals;
        if (past?.clearing) {
            return false; // the last calculation, clear of them
        }
        const accidentals: AccidentalExtent[] = past?.accidentals ?? this.getEndAccidentals(endNote);
        const margin: number = this.rules.SlurNoteHeadYOffset / 2;
        const depth: number = Math.max(0, ...accidentals.map(({left, right, far}: AccidentalExtent) => margin - this.getDistanceBeyond(left, right, far)));
        if (depth <= 0) {
            return false;
        }
        const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
        // how much further out the end may go, to half as far beyond them as it is from the note
        const room: number = Math.max(...accidentals.map((accidental: AccidentalExtent) => accidental.far)) + margin - this.bezierEndPt.y * outward;
        const tries: number = (past?.tries ?? 0) + 1;
        const clearing: boolean = room <= 0.01 || tries > GraphicalSlur.endPastAccidentalsMaxTries;
        this.endPastAccidentals = {accidentals, shift: (past?.shift ?? 0) + (clearing ? 0 : Math.min(depth, room)), tries, clearing};
        try {
            this.calculateCurve(rules);
        } finally {
            this.endPastAccidentals = past;
        }
        return true;
    }

    /** How far (in units) retryWithEndsOutward() moves an end out at most. */
    public static readonly endsOutwardMaxShift: number = 4;
    /** How far (in units) short of the far edge of the notes it wraps retryWithEndsOutward() moves the ends out: a little past
     *  the noteheads' middle, as in Eulenburg's print of Op.35 I m105. */
    public static readonly endsOutwardEndInset: number = 0.25;
    /** How far (in units) beyond the far edge of the notes it wraps the arc of retryWithEndsOutward() goes at most: 0.8 to 1
     *  space in Eulenburg's print of Op.35 I m105. */
    public static readonly endsOutwardArcMaxDepth: number = 1;

    /**
     * Calculates the curve again with its ends moved out (down for a slur below), if it still runs into a note between them:
     * the curve can't go deeper than its steepest tangents allow (SlurTangentMaxAngle, see getRaisedControlPoints()), so
     * over a short slur it fell short of a note far out between its ends and ran through it (Tchaikovsky, Violin Concerto
     * Op.35 I, solo violin m105: the slur below from C5/A5 over the A3/D4 chord to C5/A5, stems up, through the D4 and A3).
     * Not a deep U from the noteheads either: as engravers do (Eulenburg's print there), the curve wraps the note in a short
     * round arc, like a smile under it (user decisions 2026-12-02, 2026-12-03; a flat line floating under the chord, the
     * usual curve between ends moved out, looked wrong). Both ends go out to endsOutwardEndInset short of the far edge of
     * the noteheads beyond them (a little past their middle), an end already that far out stays, and no end goes further
     * than endsOutwardMaxShift; then shapeEndsOutwardArc() makes the curve a circular arc that passes those noteheads
     * SlurNoteHeadYOffset plus its thickness off.
     * Only for a note the curve runs into that is out beyond both ends: one between their levels, as in a scale under a slur
     * from its lowest note, the curve reaches by its slope (moving the ends out to it parted the slur from its notes in the
     * solo violin's scales of Op.35 I).
     * The slur's voice's notes between the ends only (their voice entries' far edges, stems included): not another voice's,
     * which a slur between the voices keeps to (Mozart K.191 II m195 LH), and not the rest of the sky or bottom
     * line: other ink there, e.g. what the bottom line holds under a beamed passage with its stems up (Op.35 I, violin I
     * m33), the curve already goes around as far as it can, and it isn't the slur's to go out to.
     * Only a slur from a note to a note in this staffline, not between voices, staves or grace notes.
     * Same as osmd-dart's GraphicalSlur._retryWithEndsOutward.
     * @returns Whether the curve was calculated again (and added to the sky or bottom line), so there is nothing left to do.
     */
    private retryWithEndsOutward(rules: EngravingRules, startNote: GraphicalNote, endNote: GraphicalNote, ink: PointF2D[],
                                 skip: boolean): boolean {
        if (this.endsOutward) {
            this.shapeEndsOutwardArc(rules, ink); // the calculation again, with the ends out
            return false;
        }
        if (skip || !startNote || !endNote || this.graceStart || this.graceEnd ||
            this.isCrossStaffPiece || this.crossStaffCurve || this.isVoltaPiece || this.pieceSide !== undefined) {
            return false;
        }
        const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
        const [startX, endX] = [this.bezierStartPt.x, this.bezierEndPt.x];
        const between: PointF2D[] = [];
        const heads: PointF2D[] = []; // the noteheads' far edges, at their middles
        const voice: Voice = startNote.sourceNote.ParentVoiceEntry.ParentVoice;
        for (const entry of this.staffEntries.slice(1, -1)) {
            const entryX: number = entry.parentMeasure.PositionAndShape.RelativePosition.x + entry.PositionAndShape.RelativePosition.x;
            for (const voiceEntry of entry.graphicalVoiceEntries) {
                if (voiceEntry.parentVoiceEntry.ParentVoice !== voice ||
                    voiceEntry.notes.every(note => note.sourceNote.isRest() || !note.sourceNote.PrintObject)) {
                    continue;
                }
                const box: BoundingBox = voiceEntry.PositionAndShape;
                const y: number = box.RelativePosition.y + (outward < 0 ? box.BorderTop : box.BorderBottom);
                for (const x of [entryX + box.RelativePosition.x + box.BorderLeft, entryX + box.RelativePosition.x + box.BorderRight]) {
                    if (x > startX && x < endX) {
                        between.push(new PointF2D(x, y));
                    }
                }
                for (const note of voiceEntry.notes) {
                    if (note.sourceNote.isRest() || !note.sourceNote.PrintObject) {
                        continue;
                    }
                    // (as calculateHeadToHeadStartAndEnd(), half a space from the middle; an oval's far edge is at its middle)
                    const headY: number = box.RelativePosition.y + note.PositionAndShape.RelativePosition.y + outward / 2;
                    const headX: number = entryX + note.PositionAndShape.RelativePosition.x + GraphicalSlur.headToHeadNoteheadWidth / 2;
                    if (headX > startX && headX < endX) {
                        heads.push(new PointF2D(headX, headY));
                    }
                }
            }
        }
        if (between.length === 0) {
            return false;
        }
        // the curve at the ink: sampled, x grows along it (the control points are between the ends in x)
        const samples: PointF2D[] = [];
        for (let i: number = 0; i <= 200; i++) {
            samples.push(i < 200 ? this.calculateCurvePointAtIndex(i / 200) : this.bezierEndPt);
        }
        const startY: number = this.bezierStartPt.y;
        const endY: number = this.bezierEndPt.y;
        let index: number = 0;
        let farthest: number = -Infinity; // of the notes the curve runs into, outward
        for (const point of between.slice().sort((a, b) => a.x - b.x)) {
            while (index < samples.length - 2 && samples[index + 1].x < point.x) {
                index++;
            }
            const [a, b] = [samples[index], samples[index + 1]];
            const curveY: number = b.x === a.x ? a.y : a.y + (point.x - a.x) / (b.x - a.x) * (b.y - a.y);
            // the curve's ink (half its thickness) on the note
            if ((point.y - curveY) * outward + GraphicalSlur.thickness / 2 > 0.05) {
                farthest = Math.max(farthest, point.y * outward);
            }
        }
        // only a note out beyond both ends, see above
        if (farthest <= Math.max(startY * outward, endY * outward)) {
            return false;
        }
        // the noteheads the arc wraps, those out beyond both ends: not an accidental or a stem (an accidental beside a note
        // near an end, in the voice entry's box, made the arc deep, Op.35 I m293)
        const notes: PointF2D[] = heads.filter(point => point.y * outward > Math.max(startY * outward, endY * outward));
        if (notes.length === 0) {
            return false;
        }
        const to: number = Math.max(...notes.map(point => point.y * outward)) - GraphicalSlur.endsOutwardEndInset;
        const limit: number = Math.min(startY * outward, endY * outward) + GraphicalSlur.endsOutwardMaxShift;
        const level: number = Math.min(to, limit) * outward;
        if ((level - startY) * outward <= 0.01 && (level - endY) * outward <= 0.01) {
            return false; // out there already
        }
        this.endsOutward = {level, notes};
        try {
            this.calculateCurve(rules);
        } finally {
            this.endsOutward = undefined;
        }
        return true;
    }

    /**
     * Makes the curve, with its ends moved out (see retryWithEndsOutward()), a circular arc beyond the line between its ends,
     * as deep as it takes to pass the noteheads it wraps SlurNoteHeadYOffset plus its thickness off at their middles (its
     * ink half its thickness nearer), but no deeper than endsOutwardArcMaxDepth beyond them; an arc held that shallow is
     * kept only when it passes them no nearer than the curve it replaces. A circular arc as a cubic Bezier curve: the
     * control points on the tangents at the ends, 4/3 tan(a/4) r from them, a the arc's angle and r its radius.
     * An arc that runs into other ink (see inkBetweenEnds()) nearer than the curve it replaces isn't kept either (Schumann, Reverie,
     * arr. for viola, piano m33: the arc over the A3, through the four stems up to the beam over it). As osmd-dart's.
     */
    private shapeEndsOutwardArc(rules: EngravingRules, ink: PointF2D[]): void {
        const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
        const [start, end] = [this.bezierStartPt, this.bezierEndPt];
        const width: number = Math.hypot(end.x - start.x, end.y - start.y);
        if (!(width > 0)) {
            return;
        }
        const [ux, uy] = [(end.x - start.x) / width, (end.y - start.y) / width];
        // the normal outward
        let [nx, ny] = [-uy, ux];
        if (ny * outward < 0) {
            [nx, ny] = [uy, -ux];
        }
        const clearance: number = rules.SlurNoteHeadYOffset + GraphicalSlur.thickness;
        // how deep an arc (its sagitta) over the width reaches the point at along from its middle, across beyond its chord
        const sagAt: (depth: number, along: number) => number = (depth, along) => {
            const r: number = (width * width / 4 + depth * depth) / (2 * depth);
            return Math.sqrt(Math.max(0, r * r - along * along)) - (r - depth);
        };
        let sag: number = 0;
        for (const note of this.endsOutward.notes) {
            const [x, y] = [note.x - start.x, note.y + clearance * outward - start.y];
            const along: number = x * ux + y * uy - width / 2;
            const across: number = x * nx + y * ny;
            if (across <= 0 || Math.abs(along) >= width / 2 || sag > 0 && sagAt(sag, along) >= across) {
                continue;
            }
            if (sagAt(width / 2, along) <= across) {
                sag = width / 2;
                continue;
            }
            let [low, high] = [sag, width / 2];
            for (let i: number = 0; i < 40; i++) {
                const middle: number = (low + high) / 2;
                [low, high] = sagAt(middle, along) < across ? [middle, high] : [low, middle];
            }
            sag = high;
        }
        // not deeper than endsOutwardArcMaxDepth beyond the notes: a notehead near an end took a deep, half circle like arc
        // (Op.35 I m293, a slur under four sixteenths with an F## next to its end); it is a little closer to the curve then.
        // How near the curve it replaces passes them, when it is held: a long slur over a run with its top note near an end
        // (Op.35 I m214 in the app) grazed that note in a held arc, and passed it farther off as it was
        const farthest: number = Math.max(...this.endsOutward.notes.map(note => note.y * outward));
        const maxSag: number = farthest + GraphicalSlur.endsOutwardArcMaxDepth - this.endsOutward.level * outward;
        const passingBefore: number = sag > maxSag ? this.endsOutwardPassing(outward) : undefined;
        sag = Math.min(sag, maxSag);
        if (sag <= 0) {
            return;
        }
        const [startControlBefore, endControlBefore] = [this.bezierStartControlPt, this.bezierEndControlPt];
        const inkPassingBefore: number = this.inkPassing(ink, outward);
        const angle: number = 2 * Math.atan(2 * sag / width); // at each end, between the chord and the tangent
        const radius: number = width / 2 / Math.sin(angle);
        const handle: number = 4 / 3 * Math.tan(angle / 2) * radius;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        this.bezierStartControlPt = new PointF2D(start.x + handle * (ux * cos + nx * sin), start.y + handle * (uy * cos + ny * sin));
        this.bezierEndControlPt = new PointF2D(end.x + handle * (-ux * cos + nx * sin), end.y + handle * (-uy * cos + ny * sin));
        if (passingBefore !== undefined && this.endsOutwardPassing(outward) < passingBefore ||
            this.inkPassing(ink, outward) < Math.min(GraphicalSlur.inkTouching, inkPassingBefore)) {
            [this.bezierStartControlPt, this.bezierEndControlPt] = [startControlBefore, endControlBefore];
        }
    }

    /** Closer than this (in units) to ink between its ends, the curve touches it, see shapeEndsOutwardArc(). */
    private static readonly inkTouching: number = 0.1;

    /** The points of the sky or bottom line (calculateTopPoints(), calculateBottomPoints()) outside of the staff, at both edges of
     *  their sample: not the notes inside the staff among them, nor the ornaments, which go over the slur where it can't go over
     *  them (liftOverOrnaments()). */
    private inkBetweenEnds(points: PointF2D[], staffLine: StaffLine): PointF2D[] {
        const half: number = 0.5 / staffLine.SkyBottomLineCalculator.SamplingUnit;
        const above: boolean = this.placement === PlacementEnum.Above;
        const ornaments: { left: number, right: number, top: number, bottom: number }[] = staffLine.Measures.flatMap(measure =>
            measure instanceof VexFlowMeasure ? (above ? measure.OrnamentInk : measure.BelowOrnamentInk) : []);
        return points.filter(point => (above ? point.y < 0 : point.y > staffLine.StaffHeight) &&
            !ornaments.some(ornament => point.x + half > ornament.left && point.x - half < ornament.right &&
                (above ? point.y < ornament.bottom : point.y > ornament.top)))
            .flatMap(point => [new PointF2D(point.x - half, point.y), new PointF2D(point.x + half, point.y)]);
    }

    /** How near the curve passes the ink (see inkBetweenEnds()): the least distance outward from it to the curve. */
    private inkPassing(ink: PointF2D[], outward: number): number {
        let passing: number = Infinity;
        let a: PointF2D = this.bezierStartPt;
        for (let i: number = 1; i <= 64; i++) {
            const b: PointF2D = i === 64 ? this.bezierEndPt : this.calculateCurvePointAtIndex(i / 64);
            for (const point of ink) {
                if (point.x >= a.x && point.x < b.x) {
                    passing = Math.min(passing, (a.y + (point.x - a.x) / (b.x - a.x) * (b.y - a.y) - point.y) * outward);
                }
            }
            a = b;
        }
        return passing;
    }

    /** How near the curve passes the noteheads retryWithEndsOutward() wraps: the least distance outward from their far edge
     *  to the curve over their width. */
    private endsOutwardPassing(outward: number): number {
        let passing: number = Infinity;
        for (let i: number = 1; i < 64; i++) {
            const point: PointF2D = this.calculateCurvePointAtIndex(i / 64);
            for (const note of this.endsOutward.notes) {
                if (Math.abs(point.x - note.x) <= GraphicalSlur.headToHeadNoteheadWidth / 2) {
                    passing = Math.min(passing, (point.y - note.y) * outward);
                }
            }
        }
        return passing;
    }

    /**
     * The accidentals of the chord the slur ends at: their left and right, relative to the staffline, and their far edges from the
     * staff on the slur's side, as distances outward (see getOutwardExtent()). Where Accidental.draw() renders them: the glyph's
     * right edge at the x of getModifierStartXY() plus the accidental's x shift, and a cautionary one's parentheses on either side.
     */
    private getEndAccidentals(endNote: GraphicalNote): AccidentalExtent[] {
        const vfnote: any = (endNote as VexFlowGraphicalNote)?.vfnote?.[0];
        const stave: any = vfnote?.getStave?.();
        const vfAccidentals: any[] = (stave && vfnote.preFormatted ? vfnote.getModifiers() : [])
            .filter((modifier: any) => modifier.getCategory() === VF.Accidental.CATEGORY);
        if (vfAccidentals.length === 0) {
            return [];
        }
        vfnote.setStave(stave); // a note's ys follow the stave only when its voice draws it, as in Articulation.getExtent()
        // the Vexflow note's x is relative to the measure (see VexFlowStaffEntry.positionNotesAtNoteHeads())
        const measureX: number = endNote.parentVoiceEntry.parentStaffEntry.parentMeasure.PositionAndShape.RelativePosition.x;
        const staveTopY: number = stave.getYForLine(0); // relative to the staff line, like the notes (see VexFlowMeasure.correctNotePositions())
        const above: boolean = this.placement === PlacementEnum.Above;
        const accidentals: AccidentalExtent[] = [];
        for (const accidental of vfAccidentals) {
            const {x, y} = vfnote.getModifierStartXY(accidental.getPosition(), accidental.getIndex());
            let glyphX: number = x + accidental.getXShift();
            const glyphs: {glyph: any, x: number}[] = [];
            if (accidental.cautionary) {
                const {parenLeft, parenRight, glyph, render_options: {parenLeftPadding, parenRightPadding}} = accidental;
                glyphs.push({glyph: parenRight, x: glyphX});
                glyphX -= parenRight.getMetrics().width + parenRightPadding + accidental.accidental.parenRightPaddingAdjustment;
                glyphs.push({glyph, x: glyphX});
                glyphX -= glyph.getMetrics().width + parenLeftPadding;
                glyphs.push({glyph: parenLeft, x: glyphX});
            } else {
                glyphs.push({glyph: accidental.glyph, x: glyphX});
            }
            for (const {glyph, x: renderX} of glyphs) {
                const left: number = (renderX + glyph.originShift.x + glyph.bbox.getX()) / unitInPixels + measureX;
                const top: number = (y + accidental.y_shift + glyph.originShift.y + glyph.bbox.getY() - staveTopY) / unitInPixels;
                const far: number = above ? -top : top + glyph.bbox.getH() / unitInPixels;
                accidentals.push({left, right: left + glyph.bbox.getW() / unitInPixels, far});
            }
        }
        return accidentals;
    }

    /**
     * How far the curve runs into what the sky or bottom line holds where it isn't kept clear of it (calculateTopPoints() and
     * calculateBottomPoints() leave it out), or passes closer than half SlurNoteHeadYOffset to it (0 if it doesn't): over the
     * start and end staff entries, between its start and startEntryX and between endEntryX and its end, and, for a slur from the
     * previous staffline, over the clef and the key signature it starts at (see calculateStartAndEnd()). Not over the fingerings
     * of those staff entries, nor the articulations left outside the slur, which move out of its way (see
     * placeArticulationsOutside()).
     * @param startEntryX The x where the sky or bottom line points of calculateTopPoints() or calculateBottomPoints() start.
     * @param endEntryX The x where they end.
     * @param atStart Whether to look at the start.
     * @param atEnd Whether to look at the end.
     */
    private getDepthIntoEnds(staffLine: StaffLine, startEntryX: number, endEntryX: number, atStart: boolean, atEnd: boolean): number {
        const above: boolean = this.placement === PlacementEnum.Above;
        const outward: number = above ? -1 : 1;
        const line: number[] = above ? staffLine.SkyLine : staffLine.BottomLine;
        const samplingUnit: number = staffLine.SkyBottomLineCalculator.SamplingUnit;
        // the edge of the staff on the slur's side, as a distance outward: nothing in the line beyond it there
        const staffEdge: number = above ? 0 : staffLine.StaffHeight;
        const margin: number = this.rules.SlurNoteHeadYOffset / 2;
        // the samples of the fingerings of the start and end staff entries, which the start or end can be beside, and of the
        //   articulations left outside the slur: they fill every sample they touch (see MusicSheetCalculator.calculateFingerings()),
        //   e.g. the one the start or end is in
        const skippedSamples: number[][] = [this.staffEntries[0], this.staffEntries[this.staffEntries.length - 1]]
            .flatMap((staffEntry: GraphicalStaffEntry) => staffEntry.FingeringEntries ?? [])
            .map(({PositionAndShape: box}: GraphicalLabel) => [box.RelativePosition.x + box.BorderLeft, box.RelativePosition.x + box.BorderRight])
            .concat(this.articulationsOutside.map((mark: ArticulationOutside) => [mark.left, mark.right]))
            .map(([left, right]: number[]) => [Math.floor(left * samplingUnit), Math.ceil(right * samplingUnit)]);
        let depth: number = 0;
        for (let i: number = 0; i <= 100; i++) {
            // (calculateCurvePointAtIndex(1) is not the end point, but (0, 0))
            const point: PointF2D = i < 100 ? this.calculateCurvePointAtIndex(i / 100) : this.bezierEndPt;
            const index: number = Math.floor(point.x * samplingUnit);
            if (point.x > startEntryX && point.x < endEntryX || point.x <= startEntryX && !atStart || point.x >= endEntryX && !atEnd ||
                index < 0 || index >= line.length ||
                skippedSamples.some(([first, end]: number[]) => index >= first && index < end)) {
                continue;
            }
            const value: number = line[index] * outward;
            if (value > staffEdge) {
                depth = Math.max(depth, value + margin - point.y * outward);
            }
        }
        return depth;
    }

    /** The fingerings of the note's staff entry that the curve passes closer than SlurNoteHeadYOffset to, or through, from fromX
     *  to toX (relative to the staffline). */
    private getFingeringsRunInto(note: GraphicalNote, fromX: number, toX: number): EndExtent[] {
        // (a slur past fingerings of the notes between its ends also counts as running into one it passes right beside: it ended
        //   steeply at the notehead, along the string number under it, instead of under the number as under the others.
        //   Tchaikovsky, Pezzo capriccioso, cello m166; same as osmd-dart)
        const aside: number = note && this.isOverMiddleFingerings(note) ? GraphicalSlur.fingeringAsideMargin : 0;
        return this.getEndExtents(note).filter(({left, right, near, far}: EndExtent) =>
            this.runsInto(left - aside, right + aside, near, far, fromX, toX, this.rules.SlurNoteHeadYOffset));
    }

    /** How near (in units) beside a fingering of its end note a slur past other fingerings counts as running into it. */
    private static readonly fingeringAsideMargin: number = 0.5;

    /** Whether a note between the slur's ends has a fingering beyond the staff on the slur's side. */
    private isOverMiddleFingerings(note: GraphicalNote): boolean {
        // the edge of the staff on the slur's side, as a distance outward
        const staffEdge: number = this.placement === PlacementEnum.Above ? 0 : note.parentVoiceEntry.parentStaffEntry.parentMeasure.ParentStaffLine.StaffHeight;
        return this.staffEntries.slice(1, -1).some((staffEntry: GraphicalStaffEntry) =>
            (staffEntry.FingeringEntries ?? []).some((fingering: GraphicalLabel) => this.getOutwardExtent(fingering.PositionAndShape)[1] > staffEdge));
    }

    /** The fingerings of the note's staff entry the slur's start or end may have to go past, and the rests beyond the note
     *  (getRestsBeyondEnd()). */
    private getEndExtents(note: GraphicalNote): EndExtent[] {
        if (!note) {
            return [];
        }
        return (note.parentVoiceEntry.parentStaffEntry.FingeringEntries ?? [])
            .map((fingering: GraphicalLabel) => fingering.PositionAndShape) // relative to the staffline, see calculateFingerings()
            .filter((box: BoundingBox) => !this.isFingeringOutside(box))
            .map((box: BoundingBox) => {
                const [near, far] = this.getOutwardExtent(box);
                return {left: box.RelativePosition.x + box.BorderLeft, right: box.RelativePosition.x + box.BorderRight, near, far, box};
            })
            .concat(this.getRestsBeyondEnd(note));
    }

    /** The space (in units) a slur's start or end keeps from another voice's rest it goes past (see getRestsBeyondEnd()). */
    private static readonly endRestClearance: number = 0.25;
    /** How far (in units) from the middle of the slur's start or end note a rest may reach for the slur to go past it. */
    private static readonly endRestMaxReach: number = 3.75;

    /**
     * The other voices' rests beyond the slur's start or end note on the slur's side, which the slur goes past as past the
     * note's fingerings: the slur of the upper notes ends over the rest, not in it (Beethoven, Romance Op.50, solo violin m27:
     * the slur of the solo to its D5, under the cue part's 8th rest at G5). Not those a slur goes under (restsOverSlur()). As
     * the slur only has to be clear of a rest by endRestClearance, the extents are that much smaller than for a fingering.
     * Nor those of a voice with notes under the slur: it goes between the voices or around those notes (Mozart, K.191 II m195,
     * piano left hand). Nor a rest reaching further than endRestMaxReach from the note, as a quarter rest does: past it the slur
     * starts or ends far from its note and slants, instead of running between the notes and the rest (Couperin, Concerts Royaux
     * II, Echos m17, m40). A slur going on from or to another system has no other end here to slant from. Same as osmd-dart.
     */
    private getRestsBeyondEnd(note: GraphicalNote): EndExtent[] {
        const own: GraphicalVoiceEntry = note.parentVoiceEntry;
        if (own.parentVoiceEntry.IsGrace || this.underRestsFallback) {
            return [];
        }
        const above: boolean = this.placement === PlacementEnum.Above;
        const inward: number = this.rules.SlurNoteHeadYOffset - GraphicalSlur.endRestClearance;
        const headY: number = GraphicalSlur.noteYInStaffLine(note) * (above ? -1 : 1);
        const extents: EndExtent[] = [];
        const withNotes: Set<Voice> = new Set(this.staffEntries.flatMap(entry => entry.graphicalVoiceEntries)
            .filter(entry => entry.notes.some(other => !other.sourceNote.isRest() && other.sourceNote.PrintObject))
            .map(entry => entry.parentVoiceEntry.ParentVoice));
        for (const other of own.parentStaffEntry.graphicalVoiceEntries) {
            if (other.parentVoiceEntry.ParentVoice === own.parentVoiceEntry.ParentVoice || this.restsPassedUnder.has(other) ||
                withNotes.has(other.parentVoiceEntry.ParentVoice)) {
                continue;
            }
            const ink: { left: number, right: number, top: number, bottom: number } = GraphicalSlur.restInk(other);
            if (!ink) {
                continue;
            }
            const [near, far] = above ? [-ink.bottom, -ink.top] : [ink.top, ink.bottom];
            if ((near + far) / 2 <= headY + 0.5) {
                continue;
            }
            if (!this.continues && far - headY > GraphicalSlur.endRestMaxReach) {
                continue;
            }
            extents.push({left: ink.left, right: ink.right, near: Math.min(near + inward, far), far: Math.max(far - inward, near),
                box: other.PositionAndShape});
        }
        return extents;
    }

    /** The x the slur ends at at most, see retryBesideEndRest(). */
    private endBesideRest: number;
    /** How far (in units) retryBesideEndRest() moves the slur's end left at most. */
    private static readonly endBesideRestMaxShift: number = 1.5;

    /**
     * Calculates the curve again to end left of another voice's rest over its end note (under it for a slur below) that it runs
     * into: a rest too far out to go past (getRestsBeyondEnd()), as a quarter rest over the end chord, which the print has the slur
     * pass on its left (Strauss, Allerseelen, piano m41: over the left hand's triplet down to the chord under the quarter rest).
     * Same as osmd-dart.
     * @returns Whether the curve was calculated again (and added to the sky or bottom line), so there is nothing left to do.
     */
    private retryBesideEndRest(rules: EngravingRules, endNote: GraphicalNote): boolean {
        if (!endNote || this.endBesideRest !== undefined || this.fingeringsRunInto || endNote.sourceNote.ParentVoiceEntry.IsGrace) {
            return false;
        }
        const own: GraphicalVoiceEntry = endNote.parentVoiceEntry;
        const endX: number = this.bezierEndPt.x;
        for (const other of own.parentStaffEntry.graphicalVoiceEntries) {
            const ink: { left: number, right: number, top: number, bottom: number } =
                other === own ? undefined : GraphicalSlur.drawnRestInk(other);
            const besideX: number = ink?.left - GraphicalSlur.endRestClearance;
            if (!ink || besideX >= endX || endX - besideX > GraphicalSlur.endBesideRestMaxShift ||
                besideX - this.bezierStartPt.x < 2 * GraphicalSlur.endBesideRestMaxShift) {
                continue;
            }
            const [near, far] = this.placement === PlacementEnum.Above ? [-ink.bottom, -ink.top] : [ink.top, ink.bottom];
            if (!this.runsInto(ink.left, ink.right, near, far, this.bezierStartPt.x, endX, 0)) {
                continue;
            }
            this.endBesideRest = besideX;
            try {
                this.calculateCurve(rules);
            } finally {
                this.endBesideRest = undefined;
            }
            return true;
        }
        return false;
    }

    /** restInk() at the x the rest is drawn at: beside a chord with a displaced notehead, the staff entry's x is a notehead right
     *  of it. */
    private static drawnRestInk(voiceEntry: GraphicalVoiceEntry): { left: number, right: number, top: number, bottom: number } {
        const ink: { left: number, right: number, top: number, bottom: number } = GraphicalSlur.restInk(voiceEntry);
        const rest: any = (voiceEntry as VexFlowVoiceEntry).vfStaveNote;
        const stave: any = rest?.getStave?.();
        if (!ink || !stave || !rest.preFormatted) {
            return ink;
        }
        const left: number = voiceEntry.parentStaffEntry.parentMeasure.PositionAndShape.RelativePosition.x +
            (rest.getNoteHeadBeginX() - stave.getX()) / unitInPixels;
        return { ...ink, left, right: left + rest.getGlyphWidth() / unitInPixels };
    }

    /** The noteheads of the voice entry, relative to the staffline. */
    private static headsOf(voiceEntry: GraphicalVoiceEntry): { left: number, right: number, y: number }[] {
        return voiceEntry.parentVoiceEntry.IsGrace ? [] : voiceEntry.notes
            .filter(note => note.sourceNote.PrintObject && !note.sourceNote.isRest())
            .map(note => {
                const left: number = GraphicalSlur.noteheadLeftInStaffLine(note);
                return { left, right: left + GraphicalSlur.headToHeadNoteheadWidth, y: GraphicalSlur.noteYInStaffLine(note) };
            });
    }

    /** How far (in units) beside another voice's notehead a slur counts as reaching its height, see betweenOtherVoiceHeads(). */
    private static readonly besideOtherVoiceHead: number = 1.5;

    /**
     * A slur over (under) the notes of the lower (upper) of two voices, from notehead to notehead, whose curve around the other
     * voice's notes in between runs through or past a notehead of theirs, or up to its height beside it: between the voices
     * instead, a plain arch under (over) those heads,
     * as printed (Elgar, Salut d'amour, piano m28: from the left hand's D3 down to D2 under the upper voice's A3; the curve rose
     * through the A3, and in m27, without a note between, went under it). Only where such an arch is clear of all of the other
     * voices' noteheads beyond it and over the slur's own voice's. Same as osmd-dart.
     */
    private betweenOtherVoiceHeads(startNote: GraphicalNote, endNote: GraphicalNote, skip: boolean): void {
        if (skip || !startNote || !endNote || this.graceStart || this.graceEnd || this.isCrossStaffPiece || this.isVoltaPiece ||
            this.crossStaffCurve || this.endsOutward || startNote.sourceNote.ParentVoiceEntry.IsGrace || endNote.sourceNote.ParentVoiceEntry.IsGrace ||
            startNote.parentVoiceEntry.parentVoiceEntry.ParentVoice !== endNote.parentVoiceEntry.parentVoiceEntry.ParentVoice ||
            this.stemTowardSlur(startNote) || this.stemTowardSlur(endNote)) {
            return;
        }
        const voice: Voice = startNote.parentVoiceEntry.parentVoiceEntry.ParentVoice;
        const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
        const start: PointF2D = this.bezierStartPt;
        const end: PointF2D = this.bezierEndPt;
        const width: number = end.x - start.x;
        if (width < 2 * GraphicalSlur.headToHeadNoteheadWidth) {
            return;
        }
        type Head = { left: number, right: number, y: number };
        const lineAt: (x: number) => number = x => start.y + Math.min(1, Math.max(0, (x - start.x) / width)) * (end.y - start.y);
        const own: Head[] = [];
        const beyond: Head[] = [];
        for (const [index, staffEntry] of this.staffEntries.entries()) {
            for (const voiceEntry of staffEntry.graphicalVoiceEntries) {
                const heads: Head[] = GraphicalSlur.headsOf(voiceEntry);
                if (voiceEntry.parentVoiceEntry.ParentVoice === voice) {
                    own.push(...(index > 0 && index < this.staffEntries.length - 1 ? heads : []));
                } else {
                    beyond.push(...heads.filter(head => (head.y - lineAt((head.left + head.right) / 2)) * outward > 0));
                }
            }
        }
        const curve: () => PointF2D[] = () => Array.from({ length: 127 }, (_, i) => this.calculateCurvePointAtIndex((i + 1) / 128));
        if (!curve().some(p => beyond.some(head => p.x > head.left - GraphicalSlur.besideOtherVoiceHead &&
                                              p.x < head.right + GraphicalSlur.besideOtherVoiceHead && (p.y - head.y) * outward > -0.4))) {
            return;
        }
        const before: PointF2D[] = [this.bezierStartControlPt, this.bezierEndControlPt];
        for (let height: number = Math.max(0.6, Math.min(1.2, 0.08 * width)); height > 0.35; height -= 0.1) {
            const out: number = outward * height / 0.75;
            this.bezierStartControlPt = new PointF2D(start.x + width / 4, start.y + (end.y - start.y) / 4 + out);
            this.bezierEndControlPt = new PointF2D(end.x - width / 4, end.y - (end.y - start.y) / 4 + out);
            const near: (p: PointF2D, head: Head) => boolean = (p, head) => p.x >= head.left - 0.1 && p.x <= head.right + 0.1;
            if (curve().every(p =>
                beyond.every(head => !near(p, head) || (head.y - p.y) * outward >= 0.5 + GraphicalSlur.thickness + 0.1) &&
                own.every(head => !near(p, head) || (p.y - head.y) * outward >= 0.5 + 0.1))) {
                return;
            }
        }
        [this.bezierStartControlPt, this.bezierEndControlPt] = before;
    }

    /** The space (in units) between another voice's notehead and the slur that starts right of it, see startBesideOtherHead(). */
    private static readonly besideOtherHeadGap: number = 0.2;

    /**
     * Where a slur starts that would start on the notehead another voice has right beyond the slur's own notes on its side: right
     * of that head, at the level of its own notes' outer head (Brahms, Cello Sonata No. 1 II, piano m11 and m13: the lower voice's
     * slur above from A4-C5, on the head of the upper voice's half note E5; the print starts right of the C5). startY without the
     * headOffset of the slur's end. Undefined where it starts clear. Same as osmd-dart.
     */
    private startBesideOtherHead(startNote: GraphicalNote, startX: number, startY: number, endX: number, headOffset: number): PointF2D {
        if (!startNote || this.graceStart) {
            return undefined;
        }
        const owner: GraphicalVoiceEntry = startNote.parentVoiceEntry;
        const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
        const printed: (note: GraphicalNote) => boolean = note => note.sourceNote.PrintObject && !note.sourceNote.isRest();
        const own: number = Math.max(...owner.notes.filter(printed).map(note => GraphicalSlur.noteYInStaffLine(note) * outward));
        const start: number = startY * outward + headOffset;
        let right: number = -Infinity;
        for (const entry of owner.parentStaffEntry.graphicalVoiceEntries) {
            if (entry === owner || entry.parentVoiceEntry.IsGrace) {
                continue;
            }
            for (const other of entry.notes.filter(printed)) {
                const y: number = GraphicalSlur.noteYInStaffLine(other) * outward;
                const left: number = GraphicalSlur.noteheadLeftInStaffLine(other);
                const headRight: number = left + ((other as VexFlowGraphicalNote).vfnote?.[0] as any)?.getGlyphWidth?.() / unitInPixels;
                if (y > own && Math.abs(y - start) < 0.5 && left < startX + 0.1 && headRight > startX) {
                    right = Math.max(right, headRight);
                }
            }
        }
        if (right === -Infinity || right + GraphicalSlur.besideOtherHeadGap + 1 > endX) {
            return undefined;
        }
        return new PointF2D(right + GraphicalSlur.besideOtherHeadGap, own * outward);
    }

    /** How far (in units) clearAccidentalsBetween() moves the control points at most, and the space it leaves. */
    private static readonly accidentalBetweenMaxLift: number = 2;
    private static readonly accidentalBetweenClearance: number = 0.25;

    /**
     * Moves the control points out for the curve to pass the accidentals of its voice's notes between its ends that reach further out
     * than their noteheads: inside the staff these aren't in the sky or bottom line, and the curve touched them (Bach, BWV 1035 I,
     * flute m11: the slur under B4 A#4 B4 A#4 on the foot of the sharp). To a grace note, those of the grace notes of its group
     * before it (Schubert, Arpeggione Sonata I, arpeggione m187: from the G#4 under the trill to the G#4 of its termination, on the
     * foot of the sharp of the F#4 between them). Same as osmd-dart.
     */
    private clearAccidentalsBetween(startNote: GraphicalNote, skip: boolean): void {
        if (skip || !startNote || this.graceStart || this.graceEnd || this.isCrossStaffPiece || this.isVoltaPiece || this.crossStaffCurve ||
            this.endsOutward) {
            return;
        }
        const toGrace: boolean = !!this.slur.EndNote?.ParentVoiceEntry.IsGrace && !this.slur.StartNote.ParentVoiceEntry.IsGrace &&
            this.staffEntries[this.staffEntries.length - 1].graphicalVoiceEntries.some(entry =>
                entry.notes.some(note => note.sourceNote === this.slur.EndNote));
        const voice: Voice = startNote.parentVoiceEntry.parentVoiceEntry.ParentVoice;
        const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
        let lift: number = 0;
        for (const staffEntry of toGrace ? this.staffEntries.slice(-1) : this.staffEntries.slice(1, -1)) {
            for (const voiceEntry of staffEntry.graphicalVoiceEntries) {
                if (toGrace && voiceEntry.notes.some(note => note.sourceNote === this.slur.EndNote)) {
                    break;
                }
                if (voiceEntry.parentVoiceEntry.ParentVoice !== voice || voiceEntry.parentVoiceEntry.IsGrace !== toGrace ||
                    voiceEntry.notes.every(note => note.sourceNote.isRest() || !note.sourceNote.PrintObject)) {
                    continue;
                }
                for (const { left, right, far } of this.getEndAccidentals(voiceEntry.notes[0])) {
                    lift = Math.max(lift, this.liftToClear(left, right,
                                                           y => far + GraphicalSlur.accidentalBetweenClearance - y * outward));
                }
            }
        }
        if (lift <= 0 || lift > GraphicalSlur.accidentalBetweenMaxLift) {
            return;
        }
        this.bezierStartControlPt = new PointF2D(this.bezierStartControlPt.x, this.bezierStartControlPt.y + outward * lift);
        this.bezierEndControlPt = new PointF2D(this.bezierEndControlPt.x, this.bezierEndControlPt.y + outward * lift);
    }

    /** How far (in units) clearOwnHeads() moves the control points at most, and the space it leaves. */
    private static readonly ownHeadMaxLift: number = 1.5;
    private static readonly ownHeadClearance: number = 0.2;

    /** Where the outline of a notehead bulges out most, beside its middle: right at its top, left at its bottom (x from its
     *  middle and y outward). */
    private static readonly headBulge: [number, number][] = [[0.2, 0.5], [0.35, 0.45], [0.5, 0.3]];

    /**
     * Moves the control points out for the curve to pass the noteheads it starts above or ends below: falling steeply from its
     * start, it touched the upper right of the notehead there (Brahms, Cello Sonata No. 1 I, piano m115: from E6 to F5 over 2.6
     * spaces). Same as osmd-dart.
     */
    private clearOwnHeads(startNote: GraphicalNote, endNote: GraphicalNote, skip: boolean): void {
        if (skip || this.graceStart || this.graceEnd || this.isCrossStaffPiece || this.isVoltaPiece || this.crossStaffCurve ||
            this.endsOutward) {
            return;
        }
        const above: boolean = this.placement === PlacementEnum.Above;
        const outward: number = above ? -1 : 1;
        const note: GraphicalNote = above ? startNote : endNote;
        const at: PointF2D = above ? this.bezierStartPt : this.bezierEndPt;
        if (!note || note.sourceNote.ParentVoiceEntry.IsGrace) {
            return;
        }
        const head: number = Math.max(...note.parentVoiceEntry.notes
            .filter(other => other.sourceNote.PrintObject && !other.sourceNote.isRest())
            .map(other => GraphicalSlur.noteYInStaffLine(other) * outward));
        const beyond: number = at.y * outward - head;
        if (!(beyond >= 0.7 && beyond <= 1.3)) {
            return; // (not at the end of a stem, nor beside the head)
        }
        let lift: number = 0;
        for (const [x, y] of GraphicalSlur.headBulge) {
            const bulgeX: number = at.x - outward * x;
            lift = Math.max(lift, this.liftToClear(bulgeX - 0.1, bulgeX + 0.1,
                                                   curve => head + y + GraphicalSlur.ownHeadClearance - curve * outward));
        }
        if (lift <= 0 || lift > GraphicalSlur.ownHeadMaxLift) {
            return;
        }
        this.bezierStartControlPt = new PointF2D(this.bezierStartControlPt.x, this.bezierStartControlPt.y + outward * lift);
        this.bezierEndControlPt = new PointF2D(this.bezierEndControlPt.x, this.bezierEndControlPt.y + outward * lift);
    }

    /** The ink of a drawn rest relative to its staffline; undefined for anything else, and for a rest in the middle of the
     *  measure, which isn't drawn at its staff entry. */
    private static restInk(voiceEntry: GraphicalVoiceEntry): { left: number, right: number, top: number, bottom: number } {
        const rest: any = (voiceEntry as VexFlowVoiceEntry).vfStaveNote;
        if (!rest?.isRest?.() || !rest.getKeyLine || rest.isCenterAligned?.() || voiceEntry.parentVoiceEntry.IsGrace ||
            voiceEntry.notes.every(note => !note.sourceNote.PrintObject)) {
            return undefined;
        }
        const extent: { above: number, below: number } = VexFlowConverter.restExtent(rest.getDuration());
        if (!extent) {
            return undefined;
        }
        const staffEntry: GraphicalStaffEntry = voiceEntry.parentStaffEntry;
        const shape: BoundingBox = voiceEntry.PositionAndShape;
        const x: number = staffEntry.parentMeasure.PositionAndShape.RelativePosition.x + staffEntry.PositionAndShape.RelativePosition.x +
            shape.RelativePosition.x;
        const y: number = 5 - rest.getKeyLine(0); // key line L is 5 - L units down from the top line
        const scale: number = rest.getStaveNoteScale?.() ?? 1; // (a cue rest is a small one)
        return {left: x + shape.BorderLeft, right: x + shape.BorderRight, top: y - extent.above * scale, bottom: y + extent.below * scale};
    }

    /** Whether the fingering is stacked on articulations left outside the slur, which it moves along with, beyond the slur (see
     *  placeArticulationsOutside()): the slur doesn't go past it. */
    private isFingeringOutside(box: BoundingBox): boolean {
        return this.labelsOutside.some((outside: LabelOutside) => outside.box === box);
    }

    /** Whether the curve passes closer than margin to, or through, a box from left to right whose outward extent (see
     *  getOutwardExtent()) is near to far, from fromX to toX (relative to the staffline). */
    private runsInto(left: number, right: number, near: number, far: number, fromX: number, toX: number, margin: number): boolean {
        const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
        for (let i: number = 0; i <= 100; i++) {
            // (calculateCurvePointAtIndex(1) is not the end point, but (0, 0))
            const point: PointF2D = i < 100 ? this.calculateCurvePointAtIndex(i / 100) : this.bezierEndPt;
            if (point.x >= Math.max(fromX, left) && point.x <= Math.min(toX, right) &&
                point.y * outward > near - margin && point.y * outward < far + margin) {
                return true;
            }
        }
        return false;
    }

    /** How far out the curve gets (see getOutwardExtent()), at its furthest point. */
    private getFurthestOut(): number {
        const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
        let furthest: number = Number.NEGATIVE_INFINITY;
        for (let i: number = 0; i <= 100; i++) {
            // (calculateCurvePointAtIndex(1) is not the end point, but (0, 0))
            const point: PointF2D = i < 100 ? this.calculateCurvePointAtIndex(i / 100) : this.bezierEndPt;
            furthest = Math.max(furthest, point.y * outward);
        }
        return furthest;
    }

    /** The near and far edges of the box from the staff on the slur's side, as distances outward (up for a slur above). */
    private getOutwardExtent(box: BoundingBox): number[] {
        const top: number = box.RelativePosition.y + box.BorderTop;
        const bottom: number = box.RelativePosition.y + box.BorderBottom;
        return this.placement === PlacementEnum.Above ? [-bottom, -top] : [top, bottom];
    }

    /**
     * Where the start or end goes if the curve ran into fingerings of its note (see retryPastEndFingerings()): past them
     * (clearEndFingerings()), or beside them, on the note head's side (on the stem's side, it starts at the stem's tip, where a beam
     * can be): left of their column at the end, right of it at the start. Beside them for a slur from a note to the next one that
     * would then climb by more than half its width, which keeps such a short slur close to its notes, below the fingerings, e.g. from
     * one chord of 16ths to the next. And for a slur whose start or end would be further out past them than the curve got without
     * them, unless it passes over fingerings of the notes between anyway: the slur would only fall from there, lopsided, e.g. from
     * the fingering on the staccato of the first of four chords with staccatos (isc's comment on PR #1828). Unless beside them, the
     * curve ran into what is at its ends (see retryPastBesideFingerings()).
     * @param x The start's or end's x.
     * @param y The start's or end's y.
     * @param entryX The edge of the note's staff entry towards the other end, relative to the staffline.
     * @param otherX The other end's x.
     * @param runInto The fingerings of the note's staff entry the curve ran into, see retryPastEndFingerings().
     * @param toNextNote Whether the slur goes from a note to the next one, both in this staffline.
     */
    private placePastEndFingerings(note: GraphicalNote, isStart: boolean, x: number, y: number, entryX: number, otherX: number,
                                   runInto: EndExtent[], toNextNote: boolean): PointF2D {
        if (!runInto?.length) {
            return new PointF2D(x, y);
        }
        const pastY: number = isStart ? this.clearEndFingerings(note, x, entryX, y, runInto) :
            this.clearEndFingerings(note, entryX, x, y, runInto);
        const stem: StemDirectionType = note.parentVoiceEntry.parentVoiceEntry.StemDirection;
        const headSide: boolean = this.placement === PlacementEnum.Above ? stem !== StemDirectionType.Up : stem !== StemDirectionType.Down;
        const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
        const overMiddleFingerings: boolean = this.isOverMiddleFingerings(note);
        const lopsided: boolean = pastY * outward > this.fingeringsRunInto.furthestOut && !overMiddleFingerings;
        if (headSide && !this.fingeringsRunInto.notBeside && (toNextNote && Math.abs(pastY - y) > Math.abs(otherX - x) / 2 || lopsided)) {
            const gap: number = 0.3; // from the fingerings, a little less than the distance from the notes, as there is space in a text box
            const besideX: number = isStart ? Math.max(...runInto.map(extent => extent.right)) + gap :
                Math.min(...runInto.map(extent => extent.left)) - gap;
            // not far from the note, and still a slur
            if (Math.abs(besideX - x) <= 1.2 && (isStart ? otherX - besideX : besideX - otherX) >= 1.3) {
                return new PointF2D(besideX, y);
            }
        }
        return new PointF2D(x, pastY);
    }

    /**
     * Moves the start or the end of the slur away from the staff (up for a slur above, down for one below) past the given
     * fingerings of its note, which the curve ran into, and any stacked on them, keeping the distance from them it keeps from
     * its note (SlurNoteHeadYOffset).
     * @param note The slur's start or end note, if it is in this staffline.
     * @param fromX The left end of the part of the note's staff entry the curve passes over, relative to the staffline.
     * @param toX Its right end.
     * @param y The start's or end's y.
     * @param runInto The fingerings of the note's staff entry the curve ran into, see retryPastEndFingerings().
     * @returns The y of the start or end past the fingerings.
     */
    private clearEndFingerings(note: GraphicalNote, fromX: number, toX: number, y: number, runInto: EndExtent[]): number {
        if (!runInto?.length) {
            return y;
        }
        const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
        const margin: number = this.rules.SlurNoteHeadYOffset;
        // the fingerings over that part, nearest to the note first
        const extents: EndExtent[] = this.getEndExtents(note)
            .filter(({left, right}: EndExtent) => right > fromX && left < toX)
            .sort((a, b) => a.near - b.near);
        let distance: number = y * outward; // how far out the start or end is
        for (const {near, far, box} of extents) {
            if (runInto.some(extent => extent.box === box) || near < distance + margin && far > distance - margin) {
                distance = Math.max(distance, far + margin);
            }
        }
        return distance * outward;
    }

    /**
     * The sky (bottom) line points without those of the ornaments of the slur's own first and last note: these stay outside the
     * slur and are raised over it (see liftOverOrnaments()), so the curve needn't go around them. A trill sign reaches left of its
     * note, and the slur ending there rose over it in a steep arch right before its end (Quantz, Flute Concerto QV 5:174 II
     * m19, m23: E5 to D5 with a trill; low in print and in osmd-dart).
     */
    private withoutEndOrnaments(points: PointF2D[], startNote: GraphicalNote, endNote: GraphicalNote): PointF2D[] {
        const above: boolean = this.placement === PlacementEnum.Above;
        const inks: { left: number, right: number, top: number, bottom: number }[] = [];
        for (const note of [startNote, endNote]) {
            const measure: GraphicalMeasure = note?.parentVoiceEntry.parentStaffEntry.parentMeasure;
            const vfNote: any = (note as VexFlowGraphicalNote)?.vfnote?.[0];
            if (vfNote && measure instanceof VexFlowMeasure) {
                inks.push(...(above ? measure.OrnamentInk : measure.BelowOrnamentInk).filter(ink => ink.ornament.getNote?.() === vfNote));
            }
        }
        // (the lines follow the glyph's outline inside its box; a sample's middle can be beside the ornament it holds the edge of)
        return inks.length === 0 ? points : points.filter(point => this.insideStaffPoints.has(point) || !inks.some(ink =>
            point.x > ink.left - 0.5 && point.x < ink.right + 0.5 && point.y > ink.top - 0.1 && point.y < ink.bottom + 0.1));
    }

    /** The points of the sky or bottom line for clearObstacles(): each sample at both its edges, since what it holds can be
     *  anywhere along it, e.g. the edge of a fingering under a slur rising steeply from its start. */
    private getObstacles(points: PointF2D[], skyBottomLineCalculator: SkyBottomLineCalculator): PointF2D[] {
        const halfSample: number = 0.5 / skyBottomLineCalculator.SamplingUnit;
        const obstacles: PointF2D[] = [];
        for (const point of points) {
            obstacles.push(new PointF2D(point.x - halfSample, point.y), new PointF2D(point.x + halfSample, point.y));
        }
        return obstacles;
    }

    /**
     * Raises the control points where the curve passes closer than SlurNoteHeadYOffset to an obstacle, e.g. the fingering of
     * the note next to the start. The tangents only keep the lines from the start and end through the control points above the
     * obstacles, and the curve runs below those lines, the more so near the start and end.
     * Coordinates as in calculateControlPoints(): the start at the origin, the end on the x-axis, the obstacles above it.
     * Raising a control point doesn't move the curve sideways: the curve's height at an x grows linearly with the control
     * points' heights. But it raises the whole curve, by much for an obstacle next to the start or end, where the control point
     * has only a small share in the curve. So if that would make the curve more than 0.5 higher, the tangents get steeper first
     * (steepenTangents()), which brings the curve up near its ends without raising its top.
     * Only the obstacles under the tangents count: the curve can reach them, running between them and its tangents.
     * The sky or bottom line doesn't say what is under its points: if the curve, raised, runs further into a fingering it passed
     * under or beside, it stays as it was (e.g. under a fingering on the stem of another voice, in the middle of a short slur).
     * The fingerings of the start and end notes are retryPastEndFingerings()'s.
     * @param endX The end point's x.
     * @param obstacles The sky- or bottom line points between the start and end staff entries.
     * @param fingerings The corners of the fingerings of the notes between the start and end, see getFingeringCorners().
     */
    private clearObstacles(startControlPoint: PointF2D, endControlPoint: PointF2D, endX: number, obstacles: PointF2D[],
                           fingerings: PointF2D[][]): void {
        const [startControlX, endControlX, startControlY, endControlY] = [startControlPoint.x, endControlPoint.x, startControlPoint.y,
                                                                          endControlPoint.y];
        const depths: number[] = fingerings.map(corners => this.getDepthIn(startControlPoint, endControlPoint, endX, corners));
        // the tangents' slopes: calculateAngles() puts them above the obstacles, except where it limits them to SlurTangentMaxAngle
        const startSlope: number = startControlPoint.y / startControlPoint.x;
        const endSlope: number = endControlPoint.y / (endX - endControlPoint.x);
        // out of the curve's reach, e.g. stems hanging over the slur from a beam above
        const reachable: PointF2D[] = obstacles.filter(obstacle => obstacle.x > 0 && obstacle.x < endX &&
            obstacle.y <= obstacle.x * startSlope && obstacle.y <= (endX - obstacle.x) * endSlope);
        let misses: {t: number, height: number, obstacle: PointF2D}[] = this.getMisses(startControlPoint, endControlPoint, endX, reachable);
        let raised: {startY: number, endY: number} = this.getRaisedControlPoints(startControlPoint, endControlPoint, endX, misses);
        const raise: number = this.getCurveTop(raised.startY, raised.endY).height -
            this.getCurveTop(startControlPoint.y, endControlPoint.y).height;
        if (raise > 0.5) {
            this.steepenTangents(startControlPoint, endControlPoint, endX, misses);
            misses = this.getMisses(startControlPoint, endControlPoint, endX, reachable);
            raised = this.getRaisedControlPoints(startControlPoint, endControlPoint, endX, misses);
        }
        startControlPoint.y = raised.startY;
        endControlPoint.y = raised.endY;
        // (give or take the sampling of getDepthIn())
        if (fingerings.some((corners, i) => this.getDepthIn(startControlPoint, endControlPoint, endX, corners) > depths[i] + 0.05)) {
            [startControlPoint.x, endControlPoint.x, startControlPoint.y, endControlPoint.y] = [startControlX, endControlX, startControlY,
                                                                                                endControlY];
        }
    }

    /** The space (in units) a slur keeps from the augmentation dots of its start note, to the middle of its line. */
    private static readonly startDotClearance: number = 0.25;

    /**
     * The far corners of the augmentation dots of the note the slur starts at, for clearObstacles(): SlurNoteHeadYOffset less
     * startDotClearance further in, as it keeps the curve that far from the corners. The start staff entry's ink is left out of
     * what shapes the curve (see calculateTopPoints()), so a slur falling steeply from a dotted note to the next one went
     * through the dot, and read as going on from the slur that ends at the note (Beethoven, Romance Op.50, solo violin m20 in
     * the app: A5-C6 and C6-E5, the C6 dotted). Same as osmd-dart. Not for a slur starting beside the note's fingerings, next
     * to the dots: arched over them it stayed squeezed between the fingerings of two notes instead of going over those.
     */
    private getStartDotCorners(startNote: GraphicalNote): PointF2D[] {
        const vfNote: any = (startNote as VexFlowGraphicalNote)?.vfnote?.[0];
        const head: any = vfNote?.note_heads?.[(startNote as VexFlowGraphicalNote).vfnoteIndex];
        if (!head?.getAbsoluteX || !vfNote.ys?.length || this.graceStart) {
            return [];
        }
        const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
        const inward: number = this.rules.SlurNoteHeadYOffset - GraphicalSlur.startDotClearance;
        const headLeft: number = GraphicalSlur.noteheadLeftInStaffLine(startNote);
        const corners: PointF2D[] = [];
        for (const dot of vfNote.getModifiers()) {
            if (dot.getCategory() !== "dots" || dot.osmdHidden) {
                continue;
            }
            const start: { x: number, y: number } = vfNote.getModifierStartXY(dot.getPosition(), dot.getIndex(), {forceFlagRight: true});
            const right: number = headLeft + (start.x + dot.getXShift() + dot.getWidth() - head.getAbsoluteX()) / unitInPixels;
            const left: number = right - 2 * dot.radius / unitInPixels;
            // (key line L is 5 - L units down from the top line)
            const middle: number = 5 - vfNote.getKeyProps()[dot.getIndex()].line + dot.dot_shiftY;
            const y: number = middle + outward * (dot.radius / unitInPixels - inward);
            corners.push(new PointF2D(left, y), new PointF2D(right, y));
        }
        return corners;
    }

    /**
     * The top corners of the measure numbers the curve ran into (see retryPastMeasureNumbers()), relative to the staffline, for
     * clearObstacles(), SlurNoteHeadYOffset further in: clearObstacles() keeps the curve that far from the corners, and it only
     * needs to pass over the number.
     */
    private getMeasureNumberCorners(staffLine: StaffLine): PointF2D[] {
        return (this.pastMeasureNumbers?.clearing ?? []).flatMap((box: BoundingBox) => {
            const x: number = box.RelativePosition.x - staffLine.PositionAndShape.RelativePosition.x; // (relative to the system)
            const top: number = box.RelativePosition.y + box.BorderTop + this.rules.SlurNoteHeadYOffset;
            return [new PointF2D(x + box.BorderLeft, top), new PointF2D(x + box.BorderRight, top)];
        });
    }

    /**
     * Calculates the curve again over the measure numbers above the staffline (the system's first) it ran into, if any: e.g. a
     * long slur coming down to its end note right after the number of the end note's measure. The number stays above its
     * barline, where calculateMeasureNumberPlacement() placed it (before the slurs), and the slur goes over it, as close as it
     * fits: clearObstacles() raises the curve only where the number is, the more so steepening its tangents.
     * Only the numbers it ran into: the numbers are not in the sky line the slurs are shaped by (calculateMeasureNumberSkyline()
     * adds them after the slurs), so that a number doesn't reshape a slur that passes over or under it anyway, e.g. a slur
     * ending at a low note after the number, or one from the previous system starting just over the number above the clef.
     * Not the numbers it can't get over, rising to them from its start or end at the steepest tangent allowed (SlurTangentMaxAngle,
     * see getRaisedControlPoints()): e.g. a slur from the previous system starting at the height of the number above the clef,
     * or one ending at a note right after the number, low in the staff; only moving its start or end could clear them. Nor the
     * ones moved outward with the articulations left outside the slur (labelsOutside).
     * If the curve still runs into a number then (e.g. limited by SlurTangentMaxAngle near its end, or by a fingering it would run
     * into, see clearObstacles()), it is calculated again without it: as before, rather than reshaped for nothing.
     * Hardly costs any time (2026-11, Chrome): almost every call stops at the reach test, and in the test samples it calculates
     * at most 9 curves again per render (Haydn, Concertante: 271 curves), within the noise of the render time. But it might
     * not be the best solution (e.g. it can't clear a number at a slur's end note, which only moving the end could), and can
     * be removed for a better one, e.g. one that places the numbers and the slurs together. Another option for the numbers it
     * leaves is to move the slur's start or end point away from the number, like retryPastEndAccidentals() does for the end
     * note's accidentals. But that changes more than the overlap: e.g. a start further left and an end further right make a
     * longer slur, an aesthetic change some might not like. Going over the number only changes the arc where the number is.
     * @returns Whether the curve was calculated again (and added to the sky line), so there is nothing left to do.
     */
    private retryPastMeasureNumbers(rules: EngravingRules, staffLine: StaffLine): boolean {
        const system: MusicSystem = staffLine.ParentMusicSystem;
        // off by default: the measure numbers are raised over the slurs instead (EngravingRules.SlurGoesOverMeasureNumbers)
        if (!rules.SlurGoesOverMeasureNumbers || this.placement !== PlacementEnum.Above || staffLine !== system?.StaffLines[0]) {
            return false;
        }
        const past: PastMeasureNumbers = this.pastMeasureNumbers ?? {clearing: [], givenUp: []};
        // (staffline-relative boxes, the box of a measure number is relative to the system in x)
        const getExtent: (box: BoundingBox) => {left: number, right: number, top: number, bottom: number} = box => {
            const x: number = box.RelativePosition.x - staffLine.PositionAndShape.RelativePosition.x;
            return {left: x + box.BorderLeft, right: x + box.BorderRight, top: box.RelativePosition.y + box.BorderTop,
                    bottom: box.RelativePosition.y + box.BorderBottom};
        };
        // the curve passes through the number, deeper than tolerance
        const runsInto: (box: BoundingBox, tolerance: number) => boolean = (box, tolerance) => {
            const {left, right, top, bottom} = getExtent(box);
            const curve: {top: number, bottom: number} = this.getYRangeBetween(left, right);
            return curve !== undefined && curve.top < bottom - tolerance && curve.bottom > top + tolerance;
        };
        let next: PastMeasureNumbers;
        // (give or take clearObstacles()' sampling of the sky line)
        const failed: BoundingBox[] = past.clearing.filter(box => runsInto(box, 0.1));
        if (failed.length > 0) {
            next = {clearing: past.clearing.filter(box => !failed.includes(box)), givenUp: past.givenUp.concat(failed)};
        } else {
            const maxSlope: number = Math.tan(rules.SlurTangentMaxAngle * GraphicalSlur.degreesToRadiansFactor);
            const runInto: BoundingBox[] = system.MeasureNumberLabels.map((measureNumber: GraphicalLabel) => measureNumber.PositionAndShape)
                .filter((box: BoundingBox) => {
                    if (past.clearing.includes(box) || past.givenUp.includes(box) || this.labelsOutside.some(label => label.box === box)) {
                        return false;
                    }
                    const {left, right, top} = getExtent(box);
                    // out of reach from the start or end, at the steepest tangent allowed (see getRaisedControlPoints())
                    if (this.bezierStartPt.y - top > (left - this.bezierStartPt.x) * maxSlope ||
                        this.bezierEndPt.y - top > (this.bezierEndPt.x - right) * maxSlope) {
                        return false;
                    }
                    return runsInto(box, 0);
                });
            if (runInto.length === 0) {
                return false;
            }
            next = {clearing: past.clearing.concat(runInto), givenUp: past.givenUp};
        }
        this.pastMeasureNumbers = next;
        try {
            this.calculateCurve(rules);
        } finally {
            this.pastMeasureNumbers = past.clearing.length + past.givenUp.length > 0 ? past : undefined;
        }
        return true;
    }

    /**
     * The highest and lowest y of the curve between left and right, relative to the staffline like the curve's points (sampled
     * every 1/1000 of the curve), or undefined where the curve doesn't pass between them.
     */
    public getYRangeBetween(left: number, right: number): {top: number, bottom: number} | undefined {
        let top: number = Number.POSITIVE_INFINITY;
        let bottom: number = Number.NEGATIVE_INFINITY;
        for (let i: number = 0; i <= 1000; i++) {
            // (calculateCurvePointAtIndex(1) is not the end point, but (0, 0))
            const point: PointF2D = i < 1000 ? this.calculateCurvePointAtIndex(i / 1000) : this.bezierEndPt;
            if (point.x >= left && point.x <= right) {
                top = Math.min(top, point.y);
                bottom = Math.max(bottom, point.y);
            }
        }
        return top <= bottom ? {top, bottom} : undefined;
    }

    /** Closer than this (in units) to a fingering between its ends the curve touches it, see moveEndsOffMiddleFingerings(). */
    private static readonly fingeringTouching: number = 0.15;
    /** How far off (in units) a fingering moveEndsOffMiddleFingerings() moves the curve. */
    private static readonly fingeringClearance: number = 0.3;
    /** How far (in units) moveEndsOffMiddleFingerings() moves an end at most. */
    private static readonly fingeringEndMaxShift: number = 2.2;

    /**
     * Moves the start or the end of the curve, or both, outward where the curve still runs into a fingering of a note between them:
     * near an end that is further in, its steepest tangents (SlurTangentMaxAngle) keep clearObstacles() from bringing it out over
     * the fingering (Saint-Saëns, Introduction et Rondo capriccioso, solo violin m172, m190: the 4 over the last note but one; a
     * short arc through the 2 over its middle note, Sitt, Op. 39 No. 2 m57). The end next to the fingering moves, after its tangent got as steep
     * again as that; both ends for a fingering in the middle. As little as it takes, and nothing changes if it took more than
     * fingeringEndMaxShift. Same as osmd-dart.
     */
    private moveEndsOffMiddleFingerings(skip: boolean): void {
        if (skip || this.graceStart || this.graceEnd || this.crossStaffCurve) {
            return;
        }
        const outward: number = this.placement === PlacementEnum.Above ? -1 : 1;
        const [startControl, endControl]: PointF2D[] = [this.bezierStartControlPt, this.bezierEndControlPt];
        let startShift: number = 0;
        let endShift: number = 0;
        for (const corners of this.getFingeringCorners()) {
            const xs: number[] = corners.map(corner => corner.x);
            const ys: number[] = corners.map(corner => corner.y * outward);
            const [left, right, near, far] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
            for (let pass: number = 0; pass < 4; pass++) {
                let miss: number = 0;
                let at: number = 0;
                let touches: boolean = false; // whether it runs into it, over its near edge
                for (let i: number = 1; i < 200; i++) {
                    const t: number = i / 200;
                    const point: PointF2D = this.calculateCurvePointAtIndex(t);
                    if (point.x < left || point.x > right) {
                        continue;
                    }
                    const share: number = t * t * (3 - 2 * t); // the end's in the curve there
                    const y: number = point.y * outward + startShift * (1 - share) + endShift * share;
                    if (y > near + GraphicalSlur.fingeringTouching && y < far + GraphicalSlur.fingeringTouching) {
                        touches = true;
                    }
                    if (far + GraphicalSlur.fingeringClearance - y > miss) {
                        miss = far + GraphicalSlur.fingeringClearance - y;
                        at = share;
                    }
                }
                if (!(touches || pass > 0) || miss < 0.01) {
                    break;
                }
                // the end next to it, first by a steeper tangent, or both
                if (at < 0.3 && pass === 0) {
                    this.bezierStartControlPt = new PointF2D((this.bezierStartPt.x + startControl.x) / 2, startControl.y);
                } else if (at < 0.3) {
                    startShift += miss / (1 - at);
                } else if (at > 0.7 && pass === 0) {
                    this.bezierEndControlPt = new PointF2D((this.bezierEndPt.x + endControl.x) / 2, endControl.y);
                } else if (at > 0.7) {
                    endShift += miss / at;
                } else {
                    startShift += miss;
                    endShift += miss;
                }
            }
        }
        if (Math.max(startShift, endShift) > GraphicalSlur.fingeringEndMaxShift) {
            [this.bezierStartControlPt, this.bezierEndControlPt] = [startControl, endControl];
            return;
        }
        const shifted: (point: PointF2D, shift: number) => PointF2D = (point, shift) => new PointF2D(point.x, point.y + shift * outward);
        this.bezierStartPt = shifted(this.bezierStartPt, startShift);
        this.bezierStartControlPt = shifted(this.bezierStartControlPt, startShift);
        this.bezierEndControlPt = shifted(this.bezierEndControlPt, endShift);
        this.bezierEndPt = shifted(this.bezierEndPt, endShift);
    }

    /** The corners of the fingerings of the notes between the start and end, relative to the staffline (see calculateFingerings()). */
    private getFingeringCorners(): PointF2D[][] {
        const fingerings: PointF2D[][] = [];
        for (const staffEntry of this.staffEntries.slice(1, -1)) {
            for (const fingering of staffEntry.FingeringEntries ?? []) {
                const box: BoundingBox = fingering.PositionAndShape;
                const [left, right] = [box.RelativePosition.x + box.BorderLeft, box.RelativePosition.x + box.BorderRight];
                const [top, bottom] = [box.RelativePosition.y + box.BorderTop, box.RelativePosition.y + box.BorderBottom];
                fingerings.push([new PointF2D(left, top), new PointF2D(right, top), new PointF2D(left, bottom), new PointF2D(right, bottom)]);
            }
        }
        return fingerings;
    }

    /** How far the curve runs into the box with these corners, from its nearest edge (0 if it doesn't; coordinates as in clearObstacles()). */
    private getDepthIn(startControlPoint: PointF2D, endControlPoint: PointF2D, endX: number, corners: PointF2D[]): number {
        const xs: number[] = corners.map(corner => corner.x);
        const ys: number[] = corners.map(corner => corner.y);
        const [left, right, low, high] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        let depth: number = 0;
        for (let i: number = 1; i < 100; i++) {
            const t: number = i / 100;
            const x: number = 3 * (1 - t) * (1 - t) * t * startControlPoint.x + 3 * (1 - t) * t * t * endControlPoint.x + t * t * t * endX;
            const y: number = 3 * (1 - t) * (1 - t) * t * startControlPoint.y + 3 * (1 - t) * t * t * endControlPoint.y;
            if (x > left && x < right) {
                depth = Math.max(depth, Math.min(y - low, high - y));
            }
        }
        return depth;
    }

    /** Where the curve passes closer than SlurNoteHeadYOffset to the obstacles, and by how much (coordinates as in clearObstacles()). */
    private getMisses(startControlPoint: PointF2D, endControlPoint: PointF2D, endX: number,
                      obstacles: PointF2D[]): {t: number, height: number, obstacle: PointF2D}[] {
        const misses: {t: number, height: number, obstacle: PointF2D}[] = [];
        for (const obstacle of obstacles) {
            // the curve's x grows with t, since 0 <= startControlPoint.x <= endControlPoint.x <= endX: bisect
            let tMin: number = 0;
            let tMax: number = 1;
            for (let i: number = 0; i < 30; i++) {
                const tMid: number = (tMin + tMax) / 2;
                const x: number = 3 * (1 - tMid) * (1 - tMid) * tMid * startControlPoint.x + 3 * (1 - tMid) * tMid * tMid * endControlPoint.x
                    + tMid * tMid * tMid * endX;
                if (x < obstacle.x) {
                    tMin = tMid;
                } else {
                    tMax = tMid;
                }
            }
            const t: number = (tMin + tMax) / 2;
            const curveY: number = 3 * (1 - t) * (1 - t) * t * startControlPoint.y + 3 * (1 - t) * t * t * endControlPoint.y;
            const miss: number = obstacle.y + this.rules.SlurNoteHeadYOffset - curveY;
            if (miss > 0) {
                misses.push({t, height: miss, obstacle});
            }
        }
        return misses;
    }

    /**
     * The heights of the control points at which the curve clears the misses, as low as possible: a miss in the first half of
     * the curve raises the start control point, one in the second half the end one, by as much as the miss that needs the most,
     * after what the start control point already gave. Not past the steepest tangent allowed (calculateAngles()): what is right
     * next to an end is out of the curve's reach. Coordinates as in clearObstacles().
     */
    private getRaisedControlPoints(startControlPoint: PointF2D, endControlPoint: PointF2D, endX: number,
                                   misses: {t: number, height: number}[]): {startY: number, endY: number} {
        let startRaise: number = 0;
        for (const miss of misses) {
            if (miss.t <= 0.5) {
                startRaise = Math.max(startRaise, miss.height / (3 * (1 - miss.t) * (1 - miss.t) * miss.t));
            }
        }
        let endRaise: number = 0;
        for (const miss of misses) {
            if (miss.t > 0.5) {
                const remaining: number = miss.height - 3 * (1 - miss.t) * (1 - miss.t) * miss.t * startRaise;
                endRaise = Math.max(endRaise, remaining / (3 * (1 - miss.t) * miss.t * miss.t));
            }
        }
        const maxSlope: number = Math.tan(this.rules.SlurTangentMaxAngle * GraphicalSlur.degreesToRadiansFactor);
        return {
            startY: Math.max(startControlPoint.y, Math.min(startControlPoint.y + startRaise, startControlPoint.x * maxSlope)),
            endY: Math.max(endControlPoint.y, Math.min(endControlPoint.y + endRaise, (endX - endControlPoint.x) * maxSlope)),
        };
    }

    /**
     * Moves the start control point towards the start and the end one towards the end, as far as the curve needs to clear the
     * misses before and after its top, but to no steeper tangents than SlurTangentMaxAngle - 10, leaving room to raise them.
     * The curve's height at t only depends on the control points' heights, so the curve then reaches the height it needs sooner
     * after the start (or later before the end), without its top getting higher. Coordinates as in clearObstacles().
     */
    private steepenTangents(startControlPoint: PointF2D, endControlPoint: PointF2D, endX: number,
                            misses: {t: number, height: number, obstacle: PointF2D}[]): void {
        const b1: (t: number) => number = t => 3 * (1 - t) * (1 - t) * t; // the control points' weights in the curve
        const b2: (t: number) => number = t => 3 * (1 - t) * t * t;
        const heightAt: (t: number) => number = t => b1(t) * startControlPoint.y + b2(t) * endControlPoint.y;
        const top: {t: number, height: number} = this.getCurveTop(startControlPoint.y, endControlPoint.y);
        let startControlX: number = startControlPoint.x;
        let endControlX: number = endControlPoint.x;
        for (const miss of misses) {
            const height: number = miss.obstacle.y + this.rules.SlurNoteHeadYOffset;
            if (height >= top.height) {
                continue; // only raising the curve clears it
            }
            // where the curve reaches that height on the obstacle's side of the top: the curve rises from t = from to t = to
            let from: number = miss.t <= top.t ? 0 : 1;
            let to: number = top.t;
            for (let i: number = 0; i < 30; i++) {
                const mid: number = (from + to) / 2;
                if (heightAt(mid) < height) {
                    from = mid;
                } else {
                    to = mid;
                }
            }
            const t: number = to;
            // there, the curve's x must not be past the obstacle's (before the top) or before it (after the top)
            if (miss.t <= top.t) {
                startControlX = Math.min(startControlX, (miss.obstacle.x - b2(t) * endControlPoint.x - t * t * t * endX) / b1(t));
            } else {
                endControlX = Math.max(endControlX, (miss.obstacle.x - b1(t) * startControlPoint.x - t * t * t * endX) / b2(t));
            }
        }
        const steepestSlope: number = Math.tan((this.rules.SlurTangentMaxAngle - 10) * GraphicalSlur.degreesToRadiansFactor);
        startControlPoint.x = Math.min(startControlPoint.x, Math.max(startControlX, startControlPoint.y / steepestSlope, 0));
        endControlPoint.x = Math.max(endControlPoint.x, Math.min(endControlX, endX - endControlPoint.y / steepestSlope, endX));
    }

    /** The highest point of the curve (its t and its height), with the control points at the heights startY and endY
     *  (coordinates as in clearObstacles()). */
    private getCurveTop(startY: number, endY: number): {t: number, height: number} {
        const top: {t: number, height: number} = {t: 0.5, height: 0};
        for (let i: number = 1; i < 100; i++) {
            const t: number = i / 100;
            const height: number = 3 * (1 - t) * (1 - t) * t * startY + 3 * (1 - t) * t * t * endY;
            if (height > top.height) {
                top.t = t;
                top.height = height;
            }
        }
        return top;
    }

    /**
     * This method calculates the Points between Start- and EndPoint (case above).
     * @param start
     * @param end
     * @param staffLine
     * @param skyBottomLineCalculator
     * @param curveStart The curve's start point, see addInsideStaffPoints().
     * @param curveEnd The curve's end point.
     */
    private calculateTopPoints(start: PointF2D, end: PointF2D, staffLine: StaffLine, skyBottomLineCalculator: SkyBottomLineCalculator,
                               curveStart: PointF2D = start, curveEnd: PointF2D = end): PointF2D[] {
        const points: PointF2D[] = [];
        let startIndex: number = skyBottomLineCalculator.getRightIndexForPointX(start.x, staffLine.SkyLine.length);
        let endIndex: number = skyBottomLineCalculator.getLeftIndexForPointX(end.x, staffLine.SkyLine.length);

        if (startIndex < 0) {
            startIndex = 0;
        }
        if (endIndex >= staffLine.SkyLine.length) {
            endIndex = staffLine.SkyLine.length - 1;
        }

        for (let i: number = startIndex; i < endIndex; i++) {
            const skylineValue: number = staffLine.SkyLine[i];
            // ignore default value (= 0) which is upper border of staffline
            if (skylineValue !== 0) {
                const point: PointF2D = new PointF2D((0.5 + i) / skyBottomLineCalculator.SamplingUnit, skylineValue);
                points.push(point);
            }
        }
        // The staff's top line hides the ink inside the staff from the sky line, as the bottom line in
        // calculateBottomPoints(): the notes between the ends, at the tops of their voice entries (noteheads and up stems),
        // are obstacles where inside it, the top line included (an E5's head touches it). Without them a slur above ran
        // through the noteheads inside the staff of the notes with their stems down between its ends (Tchaikovsky, Violin
        // Concerto Op.35 I, solo violin m317, m319: the slur over G#5-D5-D4 sixteenths through the D5; m249: the one over
        // C#5-E5-C#5-B4 thirty-seconds through the E5). Same as osmd-dart.
        this.addInsideStaffPoints(points, start.x, end.x, curveStart, curveEnd, staffLine, true);

        return points;
    }

    /** The voice entry points calculateTopPoints() and calculateBottomPoints() add inside the staff: unlike the sky and
     *  bottom line points at the staff's lines, they are obstacles (see calculateCurve()). */
    private insideStaffPoints: Set<PointF2D> = new Set<PointF2D>();

    /**
     * Adds the tops (above) or bottoms (below) of the voice entries between left and right that are inside the staff or on
     * its outer line, at both edges of each entry, to the points. The sky and bottom lines don't hold them: they don't go
     * into the staff. See calculateTopPoints() and calculateBottomPoints().
     * Only the ones the curve can come near: not beyond the line from the curve's start to its end, farther than
     * SlurNoteHeadYOffset (the curve stays on its side of that line). Rotated with that line (see calculateCurve()), a
     * point far beyond it next to the start can come before the start, and the tangent from the start through it was the
     * steepest allowed (calculateMaxLeftSlope()), e.g. the other voice's notehead far below a slur above (Tchaikovsky,
     * Violin Concerto Op.35 I, bassoons m149: the lower voice's A2 under the upper voice's slur from G3).
     * @param curveStart The curve's start point.
     * @param curveEnd The curve's end point.
     */
    private addInsideStaffPoints(points: PointF2D[], left: number, right: number, curveStart: PointF2D, curveEnd: PointF2D,
                                 staffLine: StaffLine, above: boolean): void {
        const clearance: number = this.rules.SlurNoteHeadYOffset;
        const lineY: (x: number) => number = x => curveEnd.x === curveStart.x ? curveStart.y :
            curveStart.y + (x - curveStart.x) / (curveEnd.x - curveStart.x) * (curveEnd.y - curveStart.y);
        this.insideStaffPoints.clear(); // (the last calculation's)
        for (const entry of this.staffEntries) {
            const entryX: number = entry.parentMeasure.PositionAndShape.RelativePosition.x + entry.PositionAndShape.RelativePosition.x;
            for (const voiceEntry of entry.graphicalVoiceEntries) {
                if (this.restsPassedUnder.has(voiceEntry)) {
                    continue;
                }
                const box: BoundingBox = voiceEntry.PositionAndShape;
                const y: number = box.RelativePosition.y + (above ? box.BorderTop : box.BorderBottom);
                // (on the outer line too: the sky or bottom line leaves its value out with the bare staff's)
                if (above ? !(y >= 0) : !(y <= staffLine.StaffHeight)) {
                    continue;
                }
                for (const x of [entryX + box.RelativePosition.x + box.BorderLeft, entryX + box.RelativePosition.x + box.BorderRight]) {
                    if (x > left && x < right && (above ? y < lineY(x) + clearance : y > lineY(x) - clearance)) {
                        const point: PointF2D = new PointF2D(x, y);
                        this.insideStaffPoints.add(point);
                        points.push(point);
                    }
                }
            }
        }
    }

    /**
     * This method calculates the Points between Start- and EndPoint (case below).
     * @param start
     * @param end
     * @param staffLine
     * @param skyBottomLineCalculator
     * @param curveStart The curve's start point, see addInsideStaffPoints().
     * @param curveEnd The curve's end point.
     */
    private calculateBottomPoints(start: PointF2D, end: PointF2D, staffLine: StaffLine, skyBottomLineCalculator: SkyBottomLineCalculator,
                                  curveStart: PointF2D = start, curveEnd: PointF2D = end): PointF2D[] {
        const points: PointF2D[] = [];

        // get BottomLine indices
        let startIndex: number = skyBottomLineCalculator.getRightIndexForPointX(start.x, staffLine.BottomLine.length);
        let endIndex: number = skyBottomLineCalculator.getLeftIndexForPointX(end.x, staffLine.BottomLine.length);
        if (startIndex < 0) {
            startIndex = 0;
        }
        if (endIndex >= staffLine.BottomLine.length) {
            endIndex = staffLine.BottomLine.length - 1;
        }

        for (let i: number = startIndex; i < endIndex; i++) {
            const bottomLineValue: number = staffLine.BottomLine[i];

            // ignore default value (= 4) which is lower border of staffline
            //   (as the sky line's 0 in calculateTopPoints: the check was against 0, so the staff's bottom line was an
            //   obstacle to every slur below, and one between notes over the staff sagged to it, Schubert, Ganymed piano
            //   m120-121: the slur under the B-flat 5 and the A5 across the staff. Same as osmd-dart.)
            if (bottomLineValue !== staffLine.StaffHeight) {
                const point: PointF2D = new PointF2D((0.5 + i) / skyBottomLineCalculator.SamplingUnit, bottomLineValue);
                points.push(point);
            }
        }
        // The staff's bottom line hides the ink inside the staff from the bottom line: the notes between the ends, at the
        // bottoms of their voice entries (noteheads and down stems), are obstacles where inside it. On the bottom line too:
        // the bottom line leaves out its value there with the bare staff's, so a slur below ran through a notehead resting
        // on it (an F#4's, Tchaikovsky, Violin Concerto Op.35 I, solo violin m233, m235; III, flute 2 m393: C5-F#4-G4).
        // Same as osmd-dart.
        this.addInsideStaffPoints(points, start.x, end.x, curveStart, curveEnd, staffLine, false);

        return points;
    }

    /**
     * This method calculates the maximum slope between StartPoint and BetweenPoints.
     * @param points
     * @param start
     * @param end
     */
    private calculateMaxLeftSlope(points: PointF2D[], start: PointF2D, end: PointF2D): number {
        let slope: number = -Number.MAX_VALUE;
        const x: number = start.x;
        const y: number = start.y;

        for (let i: number = 0; i < points.length; i++) {
            if (Math.abs(points[i].y - Number.MAX_VALUE) < 0.0001 || Math.abs(points[i].y - (-Number.MAX_VALUE)) < 0.0001) {
                continue;
            }
            const pointSlope: number = (points[i].y - y) / (points[i].x - x);
            if (!Number.isNaN(pointSlope)) { // NaN if a point coincides with the start point (0/0)
                slope = Math.max(slope, pointSlope);
            }
        }

        // in case all Points don't have a meaningful value or the slope between Start- and EndPoint is just bigger
        const startEndSlope: number = Math.abs(end.y - y) / (end.x - x);
        if (!Number.isNaN(startEndSlope)) { // NaN if start and end point coincide (0/0)
            slope = Math.max(slope, startEndSlope);
        }
        //limit to 80 degrees
        slope = Math.min(slope, 5.6713);

        return slope;
    }

    /**
     * This method calculates the maximum slope between EndPoint and BetweenPoints.
     * @param points
     * @param start
     * @param end
     */
    private calculateMaxRightSlope(points: PointF2D[], start: PointF2D, end: PointF2D): number {
        let slope: number = Number.MAX_VALUE;
        const x: number = end.x;
        const y: number = end.y;

        for (let i: number = 0; i < points.length; i++) {
            if (Math.abs(points[i].y - Number.MAX_VALUE) < 0.0001 || Math.abs(points[i].y - (-Number.MAX_VALUE)) < 0.0001) {
                continue;
            }
            const pointSlope: number = (y - points[i].y) / (x - points[i].x);
            if (!Number.isNaN(pointSlope)) { // NaN if a point coincides with the end point (0/0)
                slope = Math.min(slope, pointSlope);
            }
        }

        // in case no Point has a meaningful value or the slope between Start- and EndPoint is just smaller
        const startEndSlope: number = (y - start.y) / (x - start.x);
        if (!Number.isNaN(startEndSlope)) { // NaN if start and end point coincide (0/0)
            slope = Math.min(slope, startEndSlope);
        }
        //limit to 80 degrees
        slope = Math.max(slope, -5.6713);

        return slope;
    }

    /**
     * This method returns the maximum (meaningful) points.Y.
     * @param points
     */
    private getPointListMaxY(points: PointF2D[]): number {
        let max: number = -Number.MAX_VALUE;

        for (let idx: number = 0, len: number = points.length; idx < len; ++idx) {
            const point: PointF2D = points[idx];
            if (Math.abs(point.y - (-Number.MAX_VALUE)) < 0.0001 || Math.abs(point.y - Number.MAX_VALUE) < 0.0001) {
                continue;
            }
            max = Math.max(max, point.y);
        }

        return max;
    }

    /**
     * This method calculates the translated and rotated PointsList (case above).
     * @param points
     * @param startX
     * @param startY
     * @param rotationMatrix
     */
    private calculateTranslatedAndRotatedPointListAbove(points: PointF2D[], startX: number, startY: number, rotationMatrix: Matrix2D): PointF2D[] {
        const transformedPoints: PointF2D[] = [];
        for (let i: number = 0; i < points.length; i++) {
            if (Math.abs(points[i].y - Number.MAX_VALUE) < 0.0001 || Math.abs(points[i].y - (-Number.MAX_VALUE)) < 0.0001) {
                continue;
            }

            let point: PointF2D = new PointF2D(points[i].x - startX, -(points[i].y - startY));
            point = rotationMatrix.vectorMultiplication(point);
            transformedPoints.push(point);
        }

        return transformedPoints;
    }

    /**
     * This method calculates the translated and rotated PointsList (case below).
     * @param points
     * @param startX
     * @param startY
     * @param rotationMatrix
     */
    private calculateTranslatedAndRotatedPointListBelow(points: PointF2D[], startX: number, startY: number, rotationMatrix: Matrix2D): PointF2D[] {
        const transformedPoints: PointF2D[] = [];
        for (let i: number = 0; i < points.length; i++) {
            if (Math.abs(points[i].y - Number.MAX_VALUE) < 0.0001 || Math.abs(points[i].y - (-Number.MAX_VALUE)) < 0.0001) {
                continue;
            }
            let point: PointF2D = new PointF2D(points[i].x - startX, points[i].y - startY);
            point = rotationMatrix.vectorMultiplication(point);
            transformedPoints.push(point);
        }

        return transformedPoints;
    }

    /**
     * This method calculates the HeightWidthRatio between the MaxYpoint (from the points between StartPoint and EndPoint)
     * and the X-distance from StartPoint to EndPoint.
     * @param endX
     * @param points
     */
    private calculateHeightWidthRatio(endX: number, points: PointF2D[]): number {
        if (points.length === 0) {
            return 0;
        }

        // in case of negative points
        const max: number = Math.max(0, this.getPointListMaxY(points));

        return max / endX;
    }

    /**
     * This method calculates the 2 ControlPoints of the SlurCurve.
     * @param endX
     * @param startAngle
     * @param endAngle
     * @param points
     */
    private calculateControlPoints(endX: number, startAngle: number, endAngle: number,
                                   points: PointF2D[], heightWidthRatio: number,
                                   startY: number, endY: number
    ): { startControlPoint: PointF2D, endControlPoint: PointF2D } {
        let heightFactor: number = this.rules.SlurHeightFactor;
        let widthFlattenFactor: number = 1;
        const cutoffAngle: number = this.rules.SlurHeightFlattenLongSlursCutoffAngle;
        const cutoffWidth: number = this.rules.SlurHeightFlattenLongSlursCutoffWidth;
        // console.log("width: " + endX);
        if (startAngle > cutoffAngle && endX > cutoffWidth) { // steep and wide slurs
            // console.log("steep angle: " + startAngle);
            widthFlattenFactor += endX / 70 * this.rules.SlurHeightFlattenLongSlursFactorByWidth; // double flattening for width = 70, factorByWidth = 1
            widthFlattenFactor *= 1 + (startAngle / 30 * this.rules.SlurHeightFlattenLongSlursFactorByAngle); // flatten more for higher angles.
            // TODO use sin or cos instead of startAngle directly
            heightFactor /= widthFlattenFactor; // flatten long slurs more
        }
        // TODO also offer a widthFlattenFactor for smaller slurs?

        // debug:
        // const measureNumber: number = this.staffEntries[0].parentMeasure.MeasureNumber; // debug
        // if (measureNumber === 10) {
        //     console.log("endX: " + endX);
        //     console.log("widthFlattenFactor: " + widthFlattenFactor);
        //     console.log("heightFactor: " + heightFactor);
        //     console.log("startAngle: " + startAngle);
        //     console.log("heightWidthRatio: " + heightWidthRatio);
        // }

        // calculate HeightWidthRatio between the MaxYpoint (from the points between StartPoint and EndPoint)
        // and the X-distance from StartPoint to EndPoint
        // use this HeightWidthRatio to get a "normalized" Factor (based on tested parameters)
        // this Factor denotes the Length of the TangentLine of the Curve (a proportion of the X-distance from StartPoint to EndPoint)
        // finally from this Length and the calculated Angles we get the coordinates of the Control Points
        const factorStart: number = Math.min(0.5, Math.max(0.1, 1.7 * startAngle / 80 * heightFactor * Math.pow(Math.max(heightWidthRatio, 0.05), 0.4)));
        const factorEnd: number = Math.min(0.5, Math.max(0.1, 1.7 * (-endAngle) / 80 * heightFactor * Math.pow(Math.max(heightWidthRatio, 0.05), 0.4)));

        const startControlPoint: PointF2D = new PointF2D();
        startControlPoint.x = endX * factorStart * Math.cos(startAngle * GraphicalSlur.degreesToRadiansFactor);
        startControlPoint.y = endX * factorStart * Math.sin(startAngle * GraphicalSlur.degreesToRadiansFactor);

        const endControlPoint: PointF2D = new PointF2D();
        endControlPoint.x = endX - (endX * factorEnd * Math.cos(endAngle * GraphicalSlur.degreesToRadiansFactor));
        endControlPoint.y = -(endX * factorEnd * Math.sin(endAngle * GraphicalSlur.degreesToRadiansFactor));
        // Flatten long/steep slurs so they don't arc far higher than the notes/objects they actually span
        // (issue #1466). The cubic bezier's apex (its highest point above the start-end line) is determined by the
        // control point heights; cap it to a small margin above the highest spanned object, keeping the start/end
        // angles (so the slur still leaves the notes at the same steep angle, but flattens quickly after).
        if (this.rules.SlurFlattenToObstacle) {
            const requiredHeight: number = Math.max(0, this.getPointListMaxY(points)); // highest object above the start-end line
            // graceful minimum arc so slurs over flat passages aren't flattened into near-straight lines.
            // Grows with sqrt(width) (not linearly) so that WIDE slurs stay proportionally flat instead of
            // ballooning: a linear floor let e.g. a system-spanning slur over flat notes arc ~8 units high.
            const minArc: number = Math.min(this.rules.SlurFlattenMaxMinArcHeight, this.rules.SlurFlattenMinArcWidthFactor * Math.sqrt(endX));
            const targetApex: number = Math.max(requiredHeight + this.rules.SlurFlattenToObstacleMargin, minArc);
            let apex: number = 0;
            // the bezier's y at parameter t only depends on the control points' y (start/end points are on the x-axis here)
            for (let t: number = 0.1; t <= 0.9; t += 0.1) {
                const mt: number = 1 - t;
                apex = Math.max(apex, 3 * mt * mt * t * startControlPoint.y + 3 * mt * t * t * endControlPoint.y);
            }
            if (apex > targetApex && apex > 0.0001) {
                const scale: number = targetApex / apex; // apex scales linearly with the control point heights
                startControlPoint.x *= scale;
                startControlPoint.y *= scale;
                endControlPoint.x = endX - (endX - endControlPoint.x) * scale;
                endControlPoint.y *= scale;
            }
        }
        //Soften the slur in a "brute-force" way
        let controlPointYDiff: number = startControlPoint.y - endControlPoint.y;
        while (this.rules.SlurMaximumYControlPointDistance &&
               Math.abs(controlPointYDiff) > this.rules.SlurMaximumYControlPointDistance) {
            if (controlPointYDiff < 0) {
                startControlPoint.y += 1;
                endControlPoint.y -= 1;
            } else {
                startControlPoint.y -= 1;
                endControlPoint.y += 1;
            }
            controlPointYDiff = startControlPoint.y - endControlPoint.y;
        }
        return {startControlPoint: startControlPoint, endControlPoint: endControlPoint};
    }

    /**
     * This method calculates the angles for the Curve's Tangent Lines.
     * @param leftAngle
     * @param rightAngle
     * @param startLineSlope
     * @param endLineSlope
     * @param maxAngle
     */
    private calculateAngles(minAngle: number, startLineSlope: number, endLineSlope: number, maxAngle: number):
    {startAngle: number, endAngle: number} {
        // calculate Angles from the calculated Slopes, adding also a given angle
        const angle: number = 20;

        let calculatedStartAngle: number = Math.atan(startLineSlope) / GraphicalSlur.degreesToRadiansFactor;
        if (startLineSlope > 0) {
            calculatedStartAngle += angle;
        } else {
            calculatedStartAngle -= angle;
        }

        let calculatedEndAngle: number = Math.atan(endLineSlope) / GraphicalSlur.degreesToRadiansFactor;
        if (endLineSlope < 0) {
            calculatedEndAngle -= angle;
        } else {
            calculatedEndAngle += angle;
        }

        // +/- 80 is the max/min allowed Angle
        const leftAngle: number = Math.min(Math.max(minAngle, calculatedStartAngle), maxAngle);
        const rightAngle: number = Math.max(Math.min(-minAngle, calculatedEndAngle), -maxAngle);
        return {"startAngle": leftAngle, "endAngle": rightAngle};
    }

    private static degreesToRadiansFactor: number = Math.PI / 180;
}
