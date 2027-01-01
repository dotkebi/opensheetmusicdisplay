import Vex from "vexflow";
import VF = Vex.Flow;
import { PointF2D } from "../../../Common/DataObjects/PointF2D";
import { PlacementEnum } from "../../VoiceData/Expressions/AbstractExpression";
import { Beam } from "../../VoiceData/Beam";
import { Note } from "../../VoiceData/Note";
import { StemDirectionType, VoiceEntry } from "../../VoiceData/VoiceEntry";
import { Voice } from "../../VoiceData/Voice";
import { BoundingBox } from "../BoundingBox";
import { EngravingRules } from "../EngravingRules";
import { GraphicalContinuousDynamicExpression } from "../GraphicalContinuousDynamicExpression";
import { GraphicalMeasure } from "../GraphicalMeasure";
import { GraphicalNote } from "../GraphicalNote";
import { GraphicalSlur } from "../GraphicalSlur";
import { StaffLine } from "../StaffLine";
import { CrossStaffBeam } from "./CrossStaffBeam";
import { VexFlowGraphicalNote } from "./VexFlowGraphicalNote";
import { VexFlowMeasure } from "./VexFlowMeasure";

/** A note of a [[CrossStaffCurve]]: its notehead box and stem, in units. */
export interface CrossStaffCurveNote {
    headLeft: number;
    accidentals?: {left: number, right: number, top: number, bottom: number}[];
    /** the staccatos and tenutos at the note, which stay between it and a slur on their side */
    marks?: {above: boolean, top: number, bottom: number}[];
    headRight: number;
    /** the notehead's centre line */
    headY: number;
    /** 1 = up, -1 = down, 0 = no stem */
    stem: number;
    stemX: number;
    /** the stem's end (at the beam for a beamed note) */
    stemTip: number;
    /** the beam lines at the stem's end (0: no beam) */
    beamCount: number;
    /** whether it has an augmentation dot, right of its notehead */
    dotted?: boolean;
    /** for a slur's own note: the centre lines of its chord's outer noteheads (CrossStaffCurve.withChord()) */
    chordTop?: number;
    chordBottom?: number;
    /** the drawn beam at the stem's end (to tell which notes it joins) */
    beam?: any;
}

/** Where a [[CrossStaffCurve]] reads its notes and staves: the drawn VexFlow notes on the placed staves
 *  ([[CrossStaffCurveDrawGeometry]], absolute units), or the layout's boxes before the staves of the system are placed
 *  ([[CrossStaffCurveLayoutGeometry]], units relative to the system). */
export interface CrossStaffCurveGeometry {
    /** the origin of the staff line (its top line's left end) in this frame */
    origin(staffLine: StaffLine): PointF2D;
    /** the notehead and stem of the note in this frame, undefined when unknown */
    note(note: GraphicalNote): CrossStaffCurveNote | undefined;
    /** whether the cross-staff beams are placed (their ink is an obstacle) */
    readonly hasBeams: boolean;
    readonly unitInPixels: number;
}

/** The drawn notes on the placed staves, in absolute units: VexFlow's pixels over unitInPixels (the staves are at
 *  their absolute positions when a measure is drawn, VexFlowMeasure.setAbsoluteCoordinates). */
export class CrossStaffCurveDrawGeometry implements CrossStaffCurveGeometry {
    /** staccato, staccatissimo and tenuto (see GraphicalSlur.articulationsInsideSlur) */
    private static readonly marksInsideSlur: string[] = ["a.", "av", "a-"];
    public readonly hasBeams: boolean = true;
    public readonly unitInPixels: number;
    constructor(unitInPixels: number) {
        this.unitInPixels = unitInPixels;
    }

    public origin(staffLine: StaffLine): PointF2D {
        return staffLine.PositionAndShape.AbsolutePosition;
    }

    public note(note: GraphicalNote): CrossStaffCurveNote | undefined {
        const tuple: any[] = (note as VexFlowGraphicalNote).vfnote;
        if (!tuple || !(tuple[0] instanceof VF.StaveNote)) {
            return undefined;
        }
        const vfNote: any = tuple[0];
        const index: number = tuple.length > 1 ? (tuple[1] ?? 0) : 0;
        if (!vfNote.getTickContext?.() && !vfNote.tickContext) {
            return undefined;
        }
        const stave: any = vfNote.getStave();
        if (stave) {
            vfNote.setStave(stave); // the stave moved since
        }
        const ys: number[] = vfNote.getYs();
        if (!ys?.length) {
            return undefined;
        }
        const u: number = this.unitInPixels;
        const result: CrossStaffCurveNote = {
            headLeft: vfNote.getNoteHeadBeginX() / u,
            accidentals: (VF.GraceNoteGroup as any).accidentalInk(vfNote, index).map((box: any) => ({
                left: box.getX() / u, right: (box.getX() + box.getW()) / u,
                top: box.getY() / u, bottom: (box.getY() + box.getH()) / u,
            })),
            marks: vfNote.getModifiers()
                .filter((modifier: any) => modifier instanceof VF.Articulation &&
                    CrossStaffCurveDrawGeometry.marksInsideSlur.indexOf((modifier as any).type) >= 0)
                .map((mark: any) => ({ mark, extent: mark.inkYExtent?.() }))
                .filter(({ extent }: any) => !!extent)
                .map(({ mark, extent }: any) => ({
                    above: mark.getPosition() === VF.Modifier.Position.ABOVE, top: extent.top / u, bottom: extent.bottom / u,
                })),
            headRight: vfNote.getNoteHeadEndX() / u,
            headY: ys[Math.min(Math.max(index, 0), ys.length - 1)] / u,
            stem: 0, stemX: 0, stemTip: 0, beamCount: 0,
            dotted: note.numberOfDots > 0,
        };
        if (vfNote.hasStem() && vfNote.getStem?.()) {
            result.stem = vfNote.getStemDirection() === VF.Stem.UP ? 1 : -1;
            result.stemX = vfNote.getStemX() / u;
            result.stemTip = vfNote.getStemExtents().topY / u;
            if (vfNote.beam) {
                result.beamCount = vfNote.getBeamCount();
                result.beam = vfNote.beam;
            }
        }
        return result;
    }
}

/** The layout's boxes in units relative to the system, before the staves of the system are placed (for the curve's
 *  first, approximate reservation in the staves' sky and bottom lines). */
export class CrossStaffCurveLayoutGeometry implements CrossStaffCurveGeometry {
    public readonly hasBeams: boolean = false;
    public readonly unitInPixels: number = 10;
    private readonly system: BoundingBox;
    constructor(system: BoundingBox) {
        this.system = system;
    }

    private position(box: BoundingBox): PointF2D {
        let x: number = 0;
        let y: number = 0;
        let current: BoundingBox = box;
        while (current && current !== this.system) {
            x += current.RelativePosition.x;
            y += current.RelativePosition.y;
            current = current.Parent;
        }
        return new PointF2D(x, y);
    }

    public origin(staffLine: StaffLine): PointF2D {
        return this.position(staffLine.PositionAndShape);
    }

    public note(note: GraphicalNote): CrossStaffCurveNote | undefined {
        const position: PointF2D = this.position(note.PositionAndShape);
        const entryBox: BoundingBox = note.parentVoiceEntry.PositionAndShape;
        const entryY: number = this.position(entryBox).y;
        const direction: StemDirectionType = note.parentVoiceEntry.parentVoiceEntry.StemDirection;
        const stem: number = direction === StemDirectionType.Up ? 1 : direction === StemDirectionType.Down ? -1 : 0;
        return {
            headLeft: position.x,
            headRight: position.x + 1.2,
            headY: position.y,
            stem,
            stemX: stem > 0 ? position.x + 1.2 : position.x,
            stemTip: stem > 0 ? entryY + entryBox.BorderTop : entryY + entryBox.BorderBottom,
            beamCount: 0,
        };
    }
}

const headTop: (note: CrossStaffCurveNote) => number = (note: CrossStaffCurveNote): number => (note.chordTop ?? note.headY) - 0.5;
const headBottom: (note: CrossStaffCurveNote) => number = (note: CrossStaffCurveNote): number => (note.chordBottom ?? note.headY) + 0.5;
const headCenterX: (note: CrossStaffCurveNote) => number =
    (note: CrossStaffCurveNote): number => (note.headLeft + note.headRight) / 2;

/** A cubic Bézier segment: [start, control, control, end]. */
type Segment = PointF2D[];

/** A slur's curve on one side (CrossStaffCurve.fitSlur()). */
interface SlurFit {
    segments: Segment[];
    hull: boolean;
    uncleared: number;
    startAtStem: boolean;
    endAtStem: boolean;
    /** Between the staves: it runs through the end staff's notes it was to pass over (see calculateSlur()). */
    blocked?: boolean;
}

/**
 * A slur or tie from a note on one staff of an instrument to a note on another staff of it in the same system
 * (Schumann, Myrthen 1 m4–5: slurs from the left hand into the right hand across the cross-staff beams; 14 m12–14: a
 * slur from the right hand under the left hand; 10 m72–73: ties from the right hand into the left), drawn as one curve.
 *
 * Its two staves are only placed after the layout, so the curve is calculated by the drawer, in absolute units, after
 * its measures and the cross-staff beams between them are formatted at their final positions, and drawn once per
 * drawing with the first of its measures drawn (as a [[CrossStaffBeam]]: VexFlowMusicSheetDrawer.drawCrossStaffCurves).
 * A tie is built by the tie layout for its end note's measure, a slur by the slur layout; all participants hold it.
 * The layout calculates it first with the staves' preliminary distance and reserves its outer sides
 * (reserveOuterSides()).
 *
 * A slur goes over (under) its obstacles from both staves (calculateSlur()); a tie is an arch of a tie's height. The
 * curve is one or more cubic Bézier segments. Same structure and numbers as osmd-dart
 * lib/musical_score/graphical/vex_flow/cross_staff_curve.dart.
 */
export class CrossStaffCurve {
    /** clearance of a slur over (under) its obstacles */
    private static readonly ObstacleClearance: number = 0.3;
    private static readonly MinClearance: number = 0.1;
    /** The most an arch over the end staff's notes may rise from the line between its ends (arch()). */
    private static readonly archMaxReach: number = 6;
    /** twoArches(), in staff spaces: the least width of each arch, how far before the end staff's first note they join, the most their
     *  control points at the join lie from it, and what a tuplet number run through, a turn of one radian within a
     *  staff space and a space between the end and its usual place at the end note count as length. */
    private static readonly twoArchesMinWidth: number = 3;
    private static readonly twoArchesJoinReach: number = 8;
    private static readonly twoArchesHandle: number = 6;
    private static readonly twoArchesNumberCost: number = 40;
    private static readonly twoArchesTurnCost: number = 20;
    private static readonly twoArchesEndCost: number = 5;
    /** The places of an arch's control points tried along the line between its ends, as fractions of it from their
     *  ends: near an end, the arch turns steeply into it. */
    private static readonly ControlFractions: number[] = [0.02, 0.1, 0.2, 0.3, 0.4];

    /** The most a wide slur's arch may go past one of its ends across, in staff spaces (about a notehead), see fitArch(). */
    private static readonly MaxOverhang: number = 1;

    /** Room around the accidentals a slur too close to one passes, beyond its clearance from other obstacles (calculate()):
     *  over (under) them, and beside them. */
    private static readonly AccidentalExtraRoom: number = 0.3;
    private static readonly AccidentalShoulder: number = 0.14;

    /** The least distance of a slur's line from an accidental's ink: about a tenth of a space is left to see beside its
     *  stroke (Brahms Op.78 III, piano m3, m62-63: the sharp at 0.32 looked touched). */
    private static readonly AccidentalClearance: number = 0.35;

    /** The room of the current calculateSlur(): 0 or AccidentalExtraRoom. */
    private accidentalRoom: number = 0;
    /** The accidentals among the obstacles of the last calculateSlur(). */
    private readonly passedAccidentals: Set<CrossStaffCurveNote["accidentals"][number]> = new Set();

    /** The calculated curve, in the frame of the last calculate(): cubic Bézier segments, end to end. */
    public segments: Segment[] = [];
    public placement: PlacementEnum = PlacementEnum.NotYetDefined;
    /** whether the last slur calculate() followed its obstacles' hull instead of one arch */
    public followsHull: boolean = false;
    /** obstacles the last calculate() left closer than MinClearance to (or past) the curve */
    public unclearedObstacles: number = 0;
    /** set by the drawer when it draws the curve (cleared by its caller) */
    public rendered: boolean = false;

    /** the slur, undefined for a tie */
    public readonly graphicalSlur: GraphicalSlur | undefined;
    public readonly startNote: GraphicalNote;
    public readonly endNote: GraphicalNote;
    /** for a tie: its direction in the XML (Tie.getTieDirection()), else not yet defined (tieBelow()) */
    public readonly tieDirection: PlacementEnum | undefined;
    /** the measures from the start note's to the end note's, on both staves */
    public readonly participants: GraphicalMeasure[];
    /** For a slur whose two notes lie on one staff while its voice's notes between them lie on the other staff of the
     *  same system (Bellini, Sogno d'infanzia m36: the left hand's E3 to its G3 over the right hand's E4 C4 under a
     *  cross-staff beam): that other staff. The curve runs between the two staves as a slur from one to the other does,
     *  over (under) those notes and the beam, its ends at the ends of the notes' stems on the beam as the source's slur
     *  over the beam (VexFlowMusicSheetCalculator.sameStaffSlurInnerLine()). Undefined otherwise. */
    public readonly innerLine: StaffLine | undefined;

    private constructor(graphicalSlur: GraphicalSlur | undefined, startNote: GraphicalNote, endNote: GraphicalNote,
                        tieDirection: PlacementEnum | undefined, participants: GraphicalMeasure[],
                        innerLine: StaffLine | undefined = undefined) {
        this.graphicalSlur = graphicalSlur;
        this.startNote = startNote;
        this.endNote = endNote;
        this.tieDirection = tieDirection;
        this.participants = participants;
        this.innerLine = innerLine;
    }

    public static slur(graphicalSlur: GraphicalSlur, startNote: GraphicalNote, endNote: GraphicalNote,
                       participants: GraphicalMeasure[], innerLine: StaffLine | undefined = undefined): CrossStaffCurve {
        return new CrossStaffCurve(graphicalSlur, startNote, endNote, undefined, participants, innerLine);
    }

    public static tie(startNote: GraphicalNote, endNote: GraphicalNote, direction: PlacementEnum,
                      participants: GraphicalMeasure[]): CrossStaffCurve {
        return new CrossStaffCurve(undefined, startNote, endNote, direction, participants);
    }

    /** The room around the accidentals of the last calculate() (0 for a slur clear of them without). For tests. */
    public get AccidentalRoom(): number {
        return this.accidentalRoom;
    }

    public get isTie(): boolean {
        return this.graphicalSlur === undefined;
    }

    /** The curve's line, dashed or dotted (CurveLineType), from its slur or its start note's tie; undefined: solid. */
    public get lineType(): string {
        return this.isTie ? this.startNote.sourceNote?.NoteTie?.LineType : this.graphicalSlur.slur?.LineType;
    }

    public get startPoint(): PointF2D {
        return this.segments[0][0];
    }

    public get endPoint(): PointF2D {
        const last: Segment = this.segments[this.segments.length - 1];
        return last[3];
    }

    private get startLine(): StaffLine {
        return this.startNote.parentVoiceEntry?.parentStaffEntry?.parentMeasure?.ParentStaffLine;
    }

    private get endLine(): StaffLine {
        return this.endNote.parentVoiceEntry?.parentStaffEntry?.parentMeasure?.ParentStaffLine;
    }

    /** The ends of the lines of the wedges the slur is to go around, see calculate(). */
    private wedgePoints: PointF2D[] = [];

    /**
     * Calculates the curve in the geometry's frame. False when its notes are not both placed in one system.
     * A slur from the lower staff up to a note of the upper one, under its notes, takes a wedge under the upper staff's notes in as
     * it does the notes, rather than run through it (down to the lower staff, over its notes, one over them): the print bends the
     * slur around the wedge's end up to its last note (Elgar, Salut d'amour, piano m79-81: the crescendo under the right hand,
     * the slur from the left hand's G#3 past its right end to the G#4). Where no clean curve does, as without the wedge. As in
     * osmd-dart. And one passing a wedge at the other staff on its outer side goes clear of the corner it touches (wedgesTouched()).
     */
    public calculate(rules: EngravingRules, geometry: CrossStaffCurveGeometry): boolean {
        this.wedgePoints = [];
        if (!this.calculateClearOfAccidentals(rules, geometry)) {
            return false;
        }
        const wedges: PointF2D[][] = this.isTie || !geometry.hasBeams ? [] : this.wedgesInside(geometry);
        const crossed: (wedge: PointF2D[]) => boolean = wedge => {
            const xs: number[] = wedge.map(p => p.x);
            const ys: number[] = wedge.map(p => p.y);
            return CrossStaffCurve.heightsWithin(this.sample(), Math.min(...xs), Math.max(...xs))
                .some(y => y > Math.min(...ys) - 0.1 && y < Math.max(...ys) + 0.1);
        };
        const touched: PointF2D[][] = this.isTie || !geometry.hasBeams ? [] : this.wedgesTouched(geometry);
        if (touched.length > 0) {
            const hull: boolean = this.followsHull;
            const obstacles: number = this.unclearedObstacles;
            this.wedgePoints = [...wedges, ...touched].flat();
            if (this.calculateClearOfAccidentals(rules, geometry) && (hull || !this.followsHull) &&
                this.unclearedObstacles <= obstacles && !wedges.some(crossed) && this.wedgesTouched(geometry).length === 0) {
                return true;
            }
            this.wedgePoints = [];
            if (!this.calculateClearOfAccidentals(rules, geometry)) {
                return false;
            }
        }
        if (!wedges.some(crossed)) {
            return true;
        }
        const wasHull: boolean = this.followsHull;
        const uncleared: number = this.unclearedObstacles;
        this.wedgePoints = wedges.flat();
        if (this.calculateClearOfAccidentals(rules, geometry) && (wasHull || !this.followsHull) &&
            this.unclearedObstacles <= uncleared && !wedges.some(crossed)) {
            return true;
        }
        this.wedgePoints = [];
        return this.calculateClearOfAccidentals(rules, geometry);
    }

    /** How close (in units) the curve comes to a wedge it passes on its outer side when it goes farther off it (wedgesTouched()), and
     *  how much farther than off a note it goes then. */
    private static readonly wedgeTouching: number = 0.3;
    /** How deep (in units) in the wedge's corner the curve is then at most. */
    private static readonly wedgeTouchingDepth: number = 1;

    /** The ends of the lines of each wedge between the staves at the other staff than those of wedgesInside() (under the upper one for
     *  a slur above, over the lower one for a slur below), moved outward by wedgeTouching, that the curve runs outside of but for a
     *  corner it touches (Brahms, Cello Sonata No. 1 I, piano m162-163: the slur from the left hand's F#2 up to the right hand's F#5
     *  on the corner of the diminuendo it passes over). As in osmd-dart. */
    private wedgesTouched(geometry: CrossStaffCurveGeometry): PointF2D[][] {
        const outward: number = this.placement === PlacementEnum.Above ? -1 : this.placement === PlacementEnum.Below ? 1 : 0;
        const startY: number = geometry.origin(this.startLine).y;
        const endY: number = geometry.origin(this.endLine).y;
        if (outward === 0 || startY === endY) {
            return [];
        }
        const line: StaffLine = (startY < endY) === (outward < 0) ? this.startLine : this.endLine;
        const origin: PointF2D = geometry.origin(line);
        const result: PointF2D[][] = [];
        for (const expression of line.AbstractExpressions) {
            if (!(expression instanceof GraphicalContinuousDynamicExpression) || expression.IsVerbal || expression.Lines.length < 2 ||
                (expression.ContinuousDynamic.Placement === PlacementEnum.Below) !== (outward < 0)) {
                continue;
            }
            const points: PointF2D[] = expression.Lines.flatMap(l => [l.Start, l.End])
                .map(p => new PointF2D(origin.x + p.x, origin.y + p.y));
            const left: number = Math.min(...points.map(p => p.x));
            const right: number = Math.max(...points.map(p => p.x));
            if (left <= this.startPoint.x || right >= this.endPoint.x) {
                continue;
            }
            const edge: number = Math.max(...points.map(p => p.y * outward));
            const curve: PointF2D[] = this.sample();
            // (how far outside the wedge's box the curve is)
            const room: (from: number, to: number) => number = (from, to) =>
                Math.min(...CrossStaffCurve.heightsWithin(curve, from, to).map(y => y * outward - edge));
            const least: number = room(left, right);
            if (room((left + right) / 2, right) < CrossStaffCurve.wedgeTouching ||
                least >= CrossStaffCurve.wedgeTouching || least < -CrossStaffCurve.wedgeTouchingDepth) {
                continue;
            }
            result.push(points.map(p => new PointF2D(p.x, p.y + outward * CrossStaffCurve.wedgeTouching)));
        }
        return result;
    }

    /** The ends of the lines of each wedge on the slur's inner side: under the upper staff for a slur below, over the lower one
     *  for a slur above. */
    private wedgesInside(geometry: CrossStaffCurveGeometry): PointF2D[][] {
        const below: boolean = this.placement === PlacementEnum.Below;
        const startY: number = geometry.origin(this.startLine).y;
        const endY: number = geometry.origin(this.endLine).y;
        if (startY === endY) {
            return [];
        }
        const line: StaffLine = (startY < endY) === below ? this.startLine : this.endLine;
        const origin: PointF2D = geometry.origin(line);
        const result: PointF2D[][] = [];
        for (const expression of line.AbstractExpressions) {
            if (!(expression instanceof GraphicalContinuousDynamicExpression) || expression.IsVerbal || expression.Lines.length < 2 ||
                (expression.ContinuousDynamic.Placement === PlacementEnum.Below) !== below) {
                continue;
            }
            const points: PointF2D[] = expression.Lines.flatMap(l => [l.Start, l.End])
                .map(p => new PointF2D(origin.x + p.x, origin.y + p.y));
            if (Math.min(...points.map(p => p.x)) > this.startPoint.x && Math.max(...points.map(p => p.x)) < this.endPoint.x) {
                result.push(points);
            }
        }
        return result;
    }

    /** The curve clear of the accidentals it passes, see calculate(). */
    private calculateClearOfAccidentals(rules: EngravingRules, geometry: CrossStaffCurveGeometry): boolean {
        const startLine: StaffLine = this.startLine;
        const endLine: StaffLine = this.endLine;
        if (!startLine || !endLine || startLine.ParentMusicSystem !== endLine.ParentMusicSystem) {
            return false;
        }
        // (a slur on one staff over its voice's notes on the other: the other staff is theirs, innerLine)
        const otherLine: StaffLine = startLine === endLine ? this.innerLine : endLine;
        if (!otherLine || otherLine.ParentMusicSystem !== startLine.ParentMusicSystem) {
            return false;
        }
        const start: CrossStaffCurveNote = geometry.note(this.startNote);
        const end: CrossStaffCurveNote = geometry.note(this.endNote);
        if (!start || !end) {
            return false;
        }
        if (this.isTie) {
            return this.calculateTie(start, end);
        }
        const slur: (room: number) => boolean = room => {
            this.accidentalRoom = room;
            this.passedAccidentals.clear();
            return this.calculateSlur(rules, geometry, startLine, otherLine,
                                      CrossStaffCurve.withChord(geometry, this.startNote, start),
                                      CrossStaffCurve.withChord(geometry, this.endNote, end));
        };
        if (!slur(0)) {
            return false;
        }
        const distance: number = this.accidentalDistance();
        if (distance >= CrossStaffCurve.AccidentalClearance) {
            return true;
        }
        // The curve's stroke lies on an accidental it passes (the obstacles are cleared vertically only: a curve climbing past
        //   one comes closer than that): once more with room around the accidentals. Kept only where it gets farther from them,
        //   and not as a hull with corners in place of one clean arch. A curve clear of them as it is keeps its shape.
        //   As in osmd-dart.
        const wasHull: boolean = this.followsHull;
        if (slur(CrossStaffCurve.AccidentalExtraRoom) && (wasHull || !this.followsHull) && this.accidentalDistance() > distance) {
            return true;
        }
        return slur(0);
    }

    /** The slur's note with the outer noteheads of its chord: the slur ends at the outermost one on its side. The XML ties it to
     *  the chord's first note, mostly its lowest: a slur above started there, ran up through the chord's other noteheads, and
     *  took them for obstacles to go around, in corners (Chopin, Cello Sonata Op. 65 I, piano m209-212: from the left hand's
     *  octave D3-D4 over the right hand's G4; Rubinstein, Viola Sonata Op. 49 II, piano m65, m67). As in osmd-dart. */
    private static withChord(geometry: CrossStaffCurveGeometry, note: GraphicalNote, own: CrossStaffCurveNote): CrossStaffCurveNote {
        const heads: number[] = [own.headY];
        for (const other of note.parentVoiceEntry?.notes ?? []) {
            if (other === note || other.sourceNote.isRest() || !other.sourceNote.PrintObject) {
                continue;
            }
            const head: CrossStaffCurveNote = geometry.note(other);
            if (head) {
                heads.push(head.headY);
            }
        }
        return heads.length === 1 ? own : { ...own, chordTop: Math.min(...heads), chordBottom: Math.max(...heads) };
    }

    /** The curve's least distance from the ink of an accidental it passes, away from its own ends (0.6). */
    private accidentalDistance(): number {
        let result: number = Infinity;
        if (this.passedAccidentals.size === 0) {
            return result;
        }
        const p0: PointF2D = this.startPoint;
        const p3: PointF2D = this.endPoint;
        for (const p of CrossStaffCurve.sampleOf(this.segments, 32)) {
            if (Math.hypot(p.x - p0.x, p.y - p0.y) < 0.6 || Math.hypot(p.x - p3.x, p.y - p3.y) < 0.6) {
                continue;
            }
            for (const acc of this.passedAccidentals) {
                result = Math.min(result, Math.hypot(
                    Math.max(0, acc.left - p.x, p.x - acc.right), Math.max(0, acc.top - p.y, p.y - acc.bottom)));
            }
        }
        return result;
    }

    // ------------------------------------------------------------------------------------------------------- ties

    /** A tie between two staves: from beside the start notehead to beside the end notehead, arched to its side by a
     *  tie's height for its length (as VexFlowPatch's StaveTie with curve_by_length: h = 0.36 + 0.082 × length in staff
     *  spaces, 0.4 to 1.5). */
    private calculateTie(start: CrossStaffCurveNote, end: CrossStaffCurveNote): boolean {
        const below: boolean = this.tieBelow(start, end);
        this.placement = below ? PlacementEnum.Below : PlacementEnum.Above;
        const side: number = below ? 1 : -1;
        const p0: PointF2D = new PointF2D(start.headRight + 0.2, start.headY + side * 0.5);
        const p3: PointF2D = new PointF2D(end.headLeft - 0.2, end.headY + side * 0.5);
        const dx: number = p3.x - p0.x;
        const dy: number = p3.y - p0.y;
        const length: number = Math.sqrt(dx * dx + dy * dy);
        if (length < 0.01) {
            return false;
        }
        const height: number = Math.min(1.5, Math.max(0.4, 0.36 + 0.082 * length));
        const n: PointF2D = CrossStaffCurve.normal(p0, p3, below);
        // a cubic's control points offset by d bulge it by 0.75 d
        const d: number = height / 0.75;
        this.segments = [[
            p0,
            new PointF2D(p0.x + dx / 3 + n.x * d, p0.y + dy / 3 + n.y * d),
            new PointF2D(p0.x + 2 * dx / 3 + n.x * d, p0.y + 2 * dy / 3 + n.y * d),
            p3,
        ]];
        this.followsHull = false;
        this.unclearedObstacles = 0;
        return true;
    }

    /** The XML direction, else away from the start note's stem (a tie's usual side), else from the end note's; up for
     *  two stemless notes. */
    private tieBelow(start: CrossStaffCurveNote, end: CrossStaffCurveNote): boolean {
        if (this.tieDirection === PlacementEnum.Below || this.tieDirection === PlacementEnum.Above) {
            return this.tieDirection === PlacementEnum.Below;
        }
        const stem: number = start.stem !== 0 ? start.stem : end.stem;
        return stem > 0;
    }

    /** The unit normal of the line from a to b on the curve's side (y grows downwards: below = pointing down). */
    private static normal(a: PointF2D, b: PointF2D, below: boolean): PointF2D {
        const dx: number = b.x - a.x;
        const dy: number = b.y - a.y;
        const length: number = Math.max(1e-9, Math.sqrt(dx * dx + dy * dy));
        let nx: number = -dy / length;
        let ny: number = dx / length;
        if ((ny > 0) !== below) {
            nx = -nx;
            ny = -ny;
        }
        return new PointF2D(nx, ny);
    }

    // ------------------------------------------------------------------------------------------------------ slurs

    /**
     * A slur between two staves. Its side: the XML placement, else away from its own notes between its ends
     * (placementOf()). Its obstacles: the far staff (above a slur below, the upper staff; below a slur above, the lower),
     * all of whose notes are on its inner side; on the near staff only the slur's own voices (it may run under or over
     * the near staff's other voices: Myrthen 3 m1, from the left hand up past the right hand's held note to its
     * arpeggio); its voices' notes between its ends; the cross-staff beams of its measures. Its ends: at each note the
     * notehead or, when the stem points to the slur's side, the stem's end (as on one staff) — each of the four pairs is
     * tried, the curve clearing all obstacles with one arch wins, the usual ends first (Myrthen 1 m4: the slur under the
     * beam ends at the right-hand note's stem; 3 m3: the slur over the arpeggio starts at the left-hand notehead,
     * beside its stem). A slur placed toward its end staff whose end note lies between the staves runs between them
     * (runsBetweenStaves(): Bellini, Torna vezzosa Fillide m2-5, from under the right hand's A4 to the top of the left
     * hand's D4 on a ledger line): under (over) the start staff, over (under) the end staff's notes of its voice —
     * passed on their facing side, the curve's bow kept short of them (bowCap()) — to the facing side of the end note.
     * A slur on one staff over its voice's notes on the other (innerLine) is fitted upright (see fitSlur()).
     */
    private calculateSlur(rules: EngravingRules, geometry: CrossStaffCurveGeometry, startLine: StaffLine,
                          otherLine: StaffLine, start: CrossStaffCurveNote, end: CrossStaffCurveNote): boolean {
        const gSlur: GraphicalSlur = this.graphicalSlur;
        // the slur's two staves: its end note's, or — both notes on one staff — the staff of its voice's notes
        //   between them (innerLine)
        const sameStaff: boolean = otherLine !== this.endLine;
        const startOrigin: PointF2D = geometry.origin(startLine);
        const otherOrigin: PointF2D = geometry.origin(otherLine);
        const startIsUpper: boolean = startOrigin.y < otherOrigin.y;
        const upper: StaffLine = startIsUpper ? startLine : otherLine;
        const lower: StaffLine = startIsUpper ? otherLine : startLine;
        const upperOrigin: PointF2D = startIsUpper ? startOrigin : otherOrigin;
        const lowerOrigin: PointF2D = startIsUpper ? otherOrigin : startOrigin;

        const inner: CrossStaffCurveNote[] = this.voiceNotesBetween(geometry);
        let below: boolean = this.placementOf(rules, start, end, inner) === PlacementEnum.Below;
        const betweenStaves: boolean = !sameStaff && this.runsBetweenStaves(rules, start, end, below, startIsUpper, otherOrigin);
        const innerStart: CrossStaffCurveNote[] = betweenStaves ? this.voiceNotesBetween(geometry, startLine) : inner;
        const facing: CrossStaffCurveNote[] = betweenStaves ? this.voiceNotesBetween(geometry, otherLine) : [];
        const fit: (below: boolean, steep: boolean) => SlurFit = (side: boolean, steep: boolean) =>
            this.fitSlur(rules, geometry, upper, lower, upperOrigin, lowerOrigin, start, end, innerStart, side, steep,
                         facing, betweenStaves, sameStaff);
        if (!sameStaff) {
            const facingSides: SlurFit = this.betweenFacingSides(rules, geometry, startLine, otherLine, start, end, startIsUpper);
            if (facingSides) {
                return this.place(facingSides, startIsUpper);
            }
        }
        let best: SlurFit = fit(below, false);
        // between the staves over notes standing higher than the line from end to end, no curve bowed to its side passes them: it
        //   ran straight through them. The print leaves the start note on its side and arches over them (Franck, Violin Sonata IV,
        //   piano m64-65: from under the right hand's A4 over the left hand's E5 F#5 to the C#4)
        if (best?.blocked) {
            const over: SlurFit = this.arch(rules, start, end, facing, !below);
            if (over) {
                best = over;
                below = !below;
            }
        }
        // a steep slur — or, its side not given by the XML, one from beside its start's stem, however wide
        //   (isSteep()) — whose curve climbs past one of its notes: through its notehead, along a stem pointing away
        //   from the other note to its end, or beside the notehead to its far side (Myrthen 17: from the left hand's
        //   last sixteenth up past the right hand's next note; m3: up along the down stem of the right hand's lower
        //   voice over its notehead): from the notes' facing sides, bowing away from the start's stem beside it (there
        //   right, as in the source — to the left it would run back through the left hand's beam), when no other note
        //   stands between its ends and it is clear of the notes across it on both staves, their stems and beams
        //   (Myrthen 3, 15 m16: from the first of the left hand's beamed notes it would bend under the others; 15 m57:
        //   cross the left hand's other voice). Not a curve from stem end to stem end of two notes of one beam, their
        //   stems to its side: it runs over the beam they end on (Bellini, Dolente immagine m24-25 in the app, the beam
        //   above the right hand's chords: from the chord over the beam to the left hand's E3 — R12, the beam's XML
        //   stems all up)
        const startBeam: Beam = this.startNote.sourceNote.NoteBeam;
        const overOwnBeam: boolean = !!best && best.startAtStem && best.endAtStem && !!startBeam &&
            startBeam === this.endNote.sourceNote.NoteBeam;
        if (best && !overOwnBeam && (CrossStaffCurve.isSteep(start, end) ||
                     CrossStaffCurve.besideStem(start, end, true) && !this.placedByXml(rules)) &&
            CrossStaffCurve.climbsPast(best, start, end, !this.placedByXml(rules) && inner.length === 0)) {
            const steepBelow: boolean = CrossStaffCurve.besideStem(start, end, true) ? end.headY < start.headY : below;
            const steep: SlurFit = fit(steepBelow, true);
            const others: CrossStaffCurveNote[] = steep ? this.notesUnder(geometry, steep.segments) : [];
            // (not a note of either end's chord)
            const between: CrossStaffCurveNote[] = others.filter(note =>
                Math.abs(headCenterX(note) - headCenterX(start)) > 0.5 && Math.abs(headCenterX(note) - headCenterX(end)) > 0.5);
            if (steep && !CrossStaffCurve.alongNotes(steep.segments, [start, end, ...others]) &&
                !CrossStaffCurve.headsBetween(steep.segments, between) &&
                !CrossStaffCurve.crossesStemsAndBeams(steep.segments, [start, ...others, end])) {
                best = steep;
                below = steepBelow;
            }
        }
        // a slur whose start's voice begins another one before its end, going on to its end or longer: the notes from there on are
        //   the next slur's, and the print goes between them and the other staff's notes to the end note (Schumann, Op. 70, piano
        //   m58-60: under the right hand's last two eighths and their slur down to the left hand's A3; over them it rose 5 over
        //   the staff and fell along the A5's stem). Only where that is clear of all notes, stems and beams. As in osmd-dart.
        const nextSlurFrom: number = best && !sameStaff && !betweenStaves ? this.nextSlurFrom(startLine) : undefined;
        if (nextSlurFrom !== undefined) {
            const own: CrossStaffCurveNote[] = [
                ...this.voiceNotesBetween(geometry, startLine, nextSlurFrom), ...this.voiceNotesBetween(geometry, otherLine)];
            const passing: SlurFit = this.fitSlur(rules, geometry, upper, lower, upperOrigin, lowerOrigin, start, end, own, below, false,
                                                  [], false, false, curve => this.passesClear(geometry, curve, [startLine, otherLine]));
            const reach: (tried: SlurFit) => number = tried =>
                CrossStaffCurve.reach(tried.segments, tried.segments[0][0], tried.segments[tried.segments.length - 1][3], below);
            if (passing && reach(passing) < reach(best)) {
                best = passing;
            }
        }
        // a slur through noteheads, stems or beams of another voice on the start note's staff. Where its own voice has gone over
        //   to the other staff right after the start note, the print has it under (over) them, between the staves, from the start
        //   notehead's facing side (Rachmaninoff, Cello Sonata Op.19 I, piano m234: from the G4 under the right hand's chords
        //   F4-B4 F4-D5 F4-B4-G5 to the left hand's G3). Where another voice takes its line on first, it goes over those notes as over its own (IV, piano
        //   m66-67: the sixteenths C#5 B4 F#4 D4, written in the upper voice). As in osmd-dart.
        const onStartStaff: CrossStaffCurveNote[] = best && !sameStaff && !betweenStaves ?
            this.notesUnder(geometry, best.segments, startLine) : [];
        const through: (fit: SlurFit) => boolean = slur => CrossStaffCurve.throughHeads(slur.segments, onStartStaff) ||
            CrossStaffCurve.crossesStemsAndBeams(slur.segments, onStartStaff);
        if (best && through(best)) {
            const leaves: boolean = this.voiceNotesBetween(geometry, startLine).length === 0;
            const clear: SlurFit = leaves ?
                this.fitSlur(rules, geometry, upper, lower, upperOrigin, lowerOrigin, start, end, inner, below, false, [], false, false,
                             curve => this.passesClear(geometry, curve, [startLine, otherLine]), true) :
                this.fitSlur(rules, geometry, upper, lower, upperOrigin, lowerOrigin, start, end, [...inner, ...onStartStaff], below, false);
            if (clear && !through(clear)) {
                best = clear;
            }
        }
        // a slur up to a note of the upper staff whose stem points down to it (down to a note of the lower one, its stem up), through
        //   other notes of that staff: the print has it between the staves, to the end of that stem (Bruch, Romanze Op.85, piano m50:
        //   from the left hand's E flat 3 up under the right hand's B3 A3 B3 to the lower voice's B3). So too where it would go
        //   between the heads of two voices at one time (m67: under the B3-E4, over the lower voice's E3). Only where that is
        //   clear of the notes of both staves. As in osmd-dart.
        const facesStart: boolean = end.stem === (below ? 1 : -1) && below === startIsUpper &&
            !(startBeam && startBeam === this.endNote.sourceNote.NoteBeam); // (over the beam they end on)
        const onEndStaff: CrossStaffCurveNote[] = best && !sameStaff && !betweenStaves && facesStart ?
            this.notesUnder(geometry, best.segments, otherLine).filter(note => Math.abs(headCenterX(note) - headCenterX(end)) > 0.5) : [];
        if (best && (CrossStaffCurve.throughHeads(best.segments, onEndStaff) ||
                     CrossStaffCurve.crossesStemsAndBeams(best.segments, onEndStaff) ||
                     CrossStaffCurve.betweenHeads(best.segments, onEndStaff))) {
            const toFacingEnd: (endGap: number, accept: (curve: Segment[]) => boolean) => SlurFit = (endGap, accept) =>
                this.fitSlur(rules, geometry, upper, lower, upperOrigin, lowerOrigin, start, end,
                             this.voiceNotesBetween(geometry, startLine), below, false,
                             this.voiceNotesBetween(geometry, otherLine), true, false, accept, false, endGap);
            const passes: (curve: Segment[]) => boolean = curve => this.passesClear(geometry, curve, [startLine, otherLine]);
            // (along the beam to the end of its last stem: with room to it, the slur's line lay on the beam there, Rubinstein, Viola
            //   Sonata Op. 49 II, piano m65, m67. Where there is none, as close as it goes)
            let facingEnd: SlurFit = undefined;
            for (const room of end.beamCount > 0 ? CrossStaffCurve.FacingBeamRooms : []) {
                facingEnd ??= toFacingEnd(room, curve => passes(curve) && this.offBeams(geometry, curve, otherLine, end));
            }
            facingEnd ??= toFacingEnd(0, passes);
            // (not one that rises past the end note's far side and comes back down to it: over the upper voice's quarters G5 G5 and
            //   between two stems to the foot of the last sixteenth G4, where the print goes under them and over it, Arends,
            //   Viola Concertino Op.7, piano m326)
            if (facingEnd && !facingEnd.blocked && !CrossStaffCurve.sampleOf(facingEnd.segments, 32).some(p =>
                below ? p.y > headBottom(end) : p.y < headTop(end))) {
                best = facingEnd;
            }
        }
        // a slur from the upper staff down to the lower one, placed below (up to the upper, above), that no single arch clears and that
        //   passes notes of another voice on the end staff before its own there: its hull ran straight from corner to corner across
        //   both; the print keeps it between the staves under the start staff's notes, then takes it down past the end staff's to go
        //   under them to its end note (Rachmaninoff, Cello Sonata Op.19 I, piano m72-73: under the right hand's triplets B4 A4 B4 to
        //   E4, left of the left hand's C4, under its triplets to the D3; the print breaks its system between the two). As in osmd-dart.
        if (best?.hull && !sameStaff && !betweenStaves && below === startIsUpper) {
            const doubled: SlurFit = this.twoArches(rules, geometry, startLine, otherLine, start, end, below);
            if (doubled) {
                best = doubled;
            }
        }
        if (!best) {
            return false;
        }
        best = this.besideEndAccidentals(rules, geometry, startLine, otherLine, start, end, inner, below, best) ?? best;
        if (!sameStaff && !betweenStaves && below === startIsUpper) {
            best = this.roundToFarStem(rules, geometry, startLine, otherLine, start, end, inner, below) ?? best;
        }
        this.place(best, below);
        this.besideGraceHead(start, end, best, below);
        if (gSlur.toSystemEnd) {
            const x: number = geometry.origin(this.endLine).x + this.endLine.PositionAndShape.Size.width;
            this.extendTo(x);
            // (stretched, the arch climbs later than fitted: through its voice's notes, Sitt, Op. 39 No. 6, piano m30, m146, the right
            //   hand's D4 and its stem: once more with its end there)
            const points: PointF2D[] = [...inner, end].flatMap(note => this.noteObstacles(note, below))
                .filter(point => point.x > this.segments[0][0].x + 0.1);
            if (!betweenStaves && !sameStaff && CrossStaffCurve.uncleared(this.segments, points, below) > 0) {
                this.fittedEndX = x;
                const again: SlurFit = fit(below, false);
                this.fittedEndX = undefined;
                if (again && !again.hull) {
                    this.place(again, below);
                }
            }
        }
        if (gSlur.fromSystemStart) {
            const measure: GraphicalMeasure = this.startNote.parentVoiceEntry.parentStaffEntry.parentMeasure;
            const x: number = geometry.origin(startLine).x + measure.PositionAndShape.RelativePosition.x + measure.beginInstructionsWidth;
            this.extendFrom(x);
            // (as at the end of a system: Brahms, Cello Sonata No. 1 I, piano m181, on the beam from the right hand's D#4 down to the
            //   left hand's F#3)
            const points: PointF2D[] = [start, ...inner].flatMap(note => this.noteObstacles(note, below))
                .filter(point => point.x < this.endPoint.x - 0.1);
            if (!betweenStaves && !sameStaff && CrossStaffCurve.uncleared(this.segments, points, below) > 0) {
                this.fittedStartX = x;
                const again: SlurFit = fit(below, false);
                this.fittedStartX = undefined;
                if (again && !again.hull) {
                    this.place(again, below);
                }
            }
        }
        gSlur.bezierStartPt = this.segments[0][0];
        gSlur.bezierStartControlPt = this.segments[0][1];
        gSlur.bezierEndControlPt = this.segments[this.segments.length - 1][2];
        gSlur.bezierEndPt = this.segments[this.segments.length - 1][3];
        return true;
    }

    /** Takes the fit for the slur's curve. True. */
    private place(fit: SlurFit, below: boolean): boolean {
        const gSlur: GraphicalSlur = this.graphicalSlur;
        this.placement = below ? PlacementEnum.Below : PlacementEnum.Above;
        gSlur.placement = this.placement;
        this.segments = fit.segments;
        this.followsHull = fit.hull;
        this.unclearedObstacles = fit.uncleared;
        gSlur.bezierStartPt = this.segments[0][0];
        gSlur.bezierStartControlPt = this.segments[0][1];
        gSlur.bezierEndControlPt = this.segments[this.segments.length - 1][2];
        gSlur.bezierEndPt = this.segments[this.segments.length - 1][3];
        return true;
    }

    /** How far along its height the first control point of roundToFarStem()'s arc lies over (under) its start, and along its width
     *  the second one before its end: the roundest first. */
    private static readonly RoundHandles: number[] = [0.55, 0.45, 0.35];

    /** A slur higher than wide that the XML places above, from the notehead of a note of the lower staff up to the end of the up
     *  stem of a note of the upper one (or below, down to the end of a down stem): a quarter round, leaving the notehead upright
     *  and arriving level over the stem, as printed (Chopin, Cello Sonata IV, piano m48: from the left hand's F#2 to the C4 on the
     *  right hand's staff). fitArch() bows by its distance up and down, hardly any away from so steep a line: it ran straight, or
     *  bent the other way into the C4's notehead. Not to a beamed note, whose beam the arch goes over. Undefined where it isn't clear
     *  of the other notes, their stems and beams and the tuplet numbers. As in osmd-dart. */
    private roundToFarStem(rules: EngravingRules, geometry: CrossStaffCurveGeometry, startLine: StaffLine, endLine: StaffLine,
                           start: CrossStaffCurveNote, end: CrossStaffCurveNote, inner: CrossStaffCurveNote[], below: boolean): SlurFit {
        const side: number = below ? 1 : -1;
        if (!this.placedByXml(rules) || this.graphicalSlur.toSystemEnd || this.graphicalSlur.fromSystemStart ||
            start.stem !== side || end.stem !== -side ||
            this.endNote.sourceNote.ParentVoiceEntry.Notes.some(note => note.NoteBeam)) {
            return undefined;
        }
        const gap: number = rules.SlurNoteHeadYOffset;
        const p0: PointF2D = CrossStaffCurve.endPointOf(start, below, gap, true, false);
        const p3: PointF2D = CrossStaffCurve.endPointOf(end, below, gap, false, true);
        const width: number = p3.x - p0.x;
        const height: number = p3.y - p0.y;
        if (width < 1.5 || height * side < width) {
            return undefined;
        }
        const points: PointF2D[] = inner.flatMap(note => this.noteObstacles(note, below))
            .filter(p => p.x > p0.x + 0.1 && p.x < p3.x - 0.1);
        const numbers: [PointF2D, PointF2D][] = this.tupletNumberBoxes(geometry, [startLine, endLine]);
        for (const handle of CrossStaffCurve.RoundHandles) {
            const segments: Segment[] = [[p0, new PointF2D(p0.x, p0.y + handle * height), new PointF2D(p3.x - handle * width, p3.y), p3]];
            if (CrossStaffCurve.uncleared(segments, points, below) === 0 && this.passesClear(geometry, segments, [startLine, endLine]) &&
                !CrossStaffCurve.sampleOf(segments, 32).some(p => numbers.some(([a, b]) => p.x > a.x && p.x < b.x && p.y > a.y && p.y < b.y))) {
                return { segments, hull: false, uncleared: 0, startAtStem: false, endAtStem: true };
            }
        }
        return undefined;
    }

    /** betweenFacingSides(): how far to the other end's height the control points go (a third: a straight line). */
    private static readonly FacingSidesHeights: number[] = [0.5, 0.6, 0.7, 0.8, 0.9];
    /** betweenFacingSides(): how far towards the other end's side the control points go (in units) where none of FacingSidesHeights
     *  passes: over notes between that stand higher than the end. */
    private static readonly FacingSidesBows: number[] = Array.from({ length: 19 }, (_, i) => 1 + i / 2);

    /** A slur that the XML places on its two notes' sides facing the other staff (its start over a note of the lower staff, its stop
     *  under one of the upper, or the other way round): an S between the staves, as printed (Lalo, Cello Concerto I, piano m211:
     *  from over the left hand's first beam to under the right hand's last eighth, the right hand's rests over it; arched to the
     *  start's side it went through them). The flattest one clear of the notes, stems and beams of both staves and, but for its ends,
     *  out of the staves, bowed further to both sides where the notes between stand higher (lower) than the end (Brahms, Cello Sonata
     *  No. 2 IV, piano m83: from under the right hand's D4, over the left hand's F4, to the top of its F3); undefined without one, or where the
     *  XML says otherwise. Not for two notes of one beam. As in osmd-dart. */
    private betweenFacingSides(rules: EngravingRules, geometry: CrossStaffCurveGeometry, startLine: StaffLine, endLine: StaffLine,
                               start: CrossStaffCurveNote, end: CrossStaffCurveNote, startIsUpper: boolean): SlurFit {
        const gSlur: GraphicalSlur = this.graphicalSlur;
        const beam: Beam = this.startNote.sourceNote.NoteBeam;
        if (!rules.SlurPlacementFromXML || gSlur.toSystemEnd || gSlur.fromSystemStart ||
            gSlur.slur.PlacementXml !== (startIsUpper ? PlacementEnum.Below : PlacementEnum.Above) ||
            gSlur.slur.EndPlacementXml !== (startIsUpper ? PlacementEnum.Above : PlacementEnum.Below) ||
            beam && beam === this.endNote.sourceNote.NoteBeam) {
            return undefined;
        }
        const gap: number = rules.SlurNoteHeadYOffset;
        const startAtStem: boolean = start.stem === (startIsUpper ? -1 : 1);
        const endAtStem: boolean = end.stem === (startIsUpper ? 1 : -1);
        const p0: PointF2D = CrossStaffCurve.endPointOf(start, startIsUpper, gap, true, startAtStem);
        const p3: PointF2D = CrossStaffCurve.endPointOf(end, !startIsUpper, gap, false, endAtStem);
        const width: number = p3.x - p0.x;
        const height: number = p3.y - p0.y;
        // (its ends past each other, or too close for an S)
        if (width < 3 || (startIsUpper ? height < 1 : height > -1)) {
            return undefined;
        }
        const tops: number[] = [geometry.origin(startLine).y, geometry.origin(endLine).y];
        // (its stroke rather off the other notes' heads and dots: Saint-Saëns, Introduction et Rondo capriccioso, piano m312, on the
        //   left hand's E4)
        const corners: PointF2D[][] = this.notesUnder(geometry, [[p0, p0, p3, p3]]).map(note =>
            [note.headLeft, note.headRight + (note.dotted ? 1 : 0)].flatMap(x => [headTop(note), headBottom(note)].map(y => new PointF2D(x, y))));
        const cost: (curve: Segment[]) => number = curve => {
            const samples: PointF2D[] = CrossStaffCurve.sampleOf(curve, 32);
            const touched: PointF2D[][] = corners.filter(note =>
                note.some(p => CrossStaffCurve.distanceToPolyline(samples, p) < 2 * CrossStaffCurve.ObstacleClearance));
            const inner: PointF2D[] = samples
                .filter(p => p.x > p0.x + 0.15 * width && p.x < p3.x - 0.15 * width);
            const inside: PointF2D[] = inner.filter(p => tops.some(top => p.y > top - 0.3 && p.y < top + rules.StaffHeight + 0.3));
            return 10 * inside.length / Math.max(1, inner.length) + touched.length;
        };
        // (nor level through the middle of a notehead, its corners far enough from the curve: passesClear())
        const throughHead: (curve: Segment[]) => boolean = curve => {
            const samples: PointF2D[] = CrossStaffCurve.sampleOf(curve, 32);
            return corners.some(([a, , , d]) => samples.some(p => p.x > a.x && p.x < d.x && p.y > a.y && p.y < d.y));
        };
        const flattest: (heights: number[], unit: number) => SlurFit = (heights, unit) => {
            let best: SlurFit = undefined;
            let least: number = Infinity;
            for (const h1 of heights) {
                for (const h2 of heights) {
                    for (const reach of [0.3, 0.2, 0.4]) {
                        const shape: number = h1 - heights[0] + h2 - heights[0] + Math.abs(reach - 0.3);
                        if (shape >= least) {
                            continue;
                        }
                        const curve: Segment[] = [[p0, new PointF2D(p0.x + reach * width, p0.y + h1 * unit),
                                                   new PointF2D(p3.x - reach * width, p3.y - h2 * unit), p3]];
                        const total: number = shape + cost(curve);
                        if (total >= least || throughHead(curve) || !this.passesClear(geometry, curve, [startLine, endLine])) {
                            continue;
                        }
                        least = total;
                        best = { segments: curve, hull: false, uncleared: 0, startAtStem, endAtStem };
                    }
                }
            }
            return best;
        };
        return flattest(CrossStaffCurve.FacingSidesHeights, height) ??
            flattest(CrossStaffCurve.FacingSidesBows, Math.sign(height));
    }

    /** A slur to the far side of its end note's notehead (down to a note of the lower staff, under it) through the accidental before
     *  it: it ends left of the accidental, at the notehead's height, as printed (Fauré, Op. 16, piano m10, m69: from under the
     *  right hand's A3 down to the E#3 of the left hand's staff, the slur ending beside its sharp). Undefined where it doesn't run
     *  through one, or no clean curve goes there. As in osmd-dart. */
    private besideEndAccidentals(rules: EngravingRules, geometry: CrossStaffCurveGeometry, startLine: StaffLine, otherLine: StaffLine,
                                 start: CrossStaffCurveNote, end: CrossStaffCurveNote, inner: CrossStaffCurveNote[], below: boolean,
                                 fit: SlurFit): SlurFit {
        const accidentals: CrossStaffCurveNote["accidentals"] = end.accidentals ?? [];
        if (startLine === otherLine || this.endLine !== otherLine || fit.endAtStem || accidentals.length === 0 ||
            (below ? end.headY <= start.headY : end.headY >= start.headY) ||
            !CrossStaffCurve.sampleOf(fit.segments, 32).some(p => accidentals.some(acc =>
                p.x > acc.left - 0.1 && p.x < acc.right + 0.1 && p.y > acc.top && p.y < acc.bottom))) {
            return undefined;
        }
        const p3: PointF2D = new PointF2D(Math.min(...accidentals.map(acc => acc.left)) - 0.25, end.headY + (below ? 0.4 : -0.4));
        // (from further left under its first notehead where the notes stand close)
        const from: PointF2D = fit.segments[0][0];
        const p0: PointF2D = new PointF2D(Math.min(from.x, p3.x - 0.4), from.y);
        if (p0.x < from.x && (fit.startAtStem || p0.x < start.headLeft)) {
            return undefined;
        }
        const points: PointF2D[] = inner.flatMap(note => this.noteObstacles(note, below))
            .filter(point => point.x > p0.x + 0.1 && point.x < p3.x - 0.1);
        const segments: Segment[] = this.fitArch(rules, p0, p3, points, below);
        if (CrossStaffCurve.uncleared(segments, points, below) > 0 || !this.passesClear(geometry, segments, [startLine, otherLine])) {
            return undefined;
        }
        return { segments, hull: false, uncleared: 0, startAtStem: fit.startAtStem, endAtStem: false };
    }

    /** A steep slur from a grace note to the note over (under) it on the other staff, placed on the grace note's far side, started
     *  under (over) its head and ran up through it: it starts beside the head, on the side it bows to, as printed (Arends,
     *  Concertino op. 7, piano m59, m255, m360: from left of the left hand's grace G3 up to the right hand's A4). As in osmd-dart. */
    private besideGraceHead(start: CrossStaffCurveNote, end: CrossStaffCurveNote, fit: SlurFit, below: boolean): void {
        const first: Segment = this.segments[0];
        const farSide: boolean = below ? end.headY < start.headY : end.headY > start.headY;
        if (!this.startNote.sourceNote.ParentVoiceEntry?.IsGrace || fit.startAtStem || !farSide || !CrossStaffCurve.isSteep(start, end)) {
            return;
        }
        const last: Segment = this.segments[this.segments.length - 1];
        const toLeft: boolean = CrossStaffCurve.normal(first[0], last[3], below).x < 0;
        const dx: number = (toLeft ? start.headLeft - 0.2 : start.headRight + 0.2) - first[0].x;
        const dy: number = start.headY - first[0].y;
        this.segments[0] = [new PointF2D(first[0].x + dx, first[0].y + dy), new PointF2D(first[1].x + dx, first[1].y + dy), first[2], first[3]];
    }

    /** The end's x fitSlur() takes instead of the end note's: the system's end, for a slur going on there whose stretched curve is not
     *  clear. */
    private fittedEndX: number;
    /** The start (x) of the curve from the start of the system that fitSlur() is to fit, its start note under (over) it. */
    private fittedStartX: number;

    /** Stretches the curve's last segment to end at x instead of its end left of it. */
    private extendTo(x: number): void {
        const last: Segment = this.segments[this.segments.length - 1];
        const from: number = last[0].x;
        if (last[3].x >= x || last[3].x - from < 0.1) {
            return;
        }
        const factor: number = (x - from) / (last[3].x - from);
        this.segments[this.segments.length - 1] = last.map(p => new PointF2D(from + (p.x - from) * factor, p.y)) as Segment;
    }

    /** Stretches the curve's first segment to start at x instead of its start right of it. */
    private extendFrom(x: number): void {
        const first: Segment = this.segments[0];
        const to: number = first[3].x;
        if (first[0].x <= x || to - first[0].x < 0.1) {
            return;
        }
        const factor: number = (to - x) / (to - first[0].x);
        this.segments[0] = first.map(p => new PointF2D(to + (p.x - to) * factor, p.y)) as Segment;
    }

    /** One arch clear of notes over (under, below) them, from beside the start's notehead on its other side to the end; undefined
     *  without a clean one no higher than archMaxReach. */
    private arch(rules: EngravingRules, start: CrossStaffCurveNote, end: CrossStaffCurveNote, notes: CrossStaffCurveNote[],
                 below: boolean): SlurFit {
        const gap: number = rules.SlurNoteHeadYOffset;
        let bestFit: SlurFit = undefined;
        let best: number = CrossStaffCurve.archMaxReach;
        const p0: PointF2D = CrossStaffCurve.endPointOf(start, !below, gap, true, false);
        for (const endAtStem of CrossStaffCurve.facingEndChoices(end, !below)) {
            const p3: PointF2D = CrossStaffCurve.endPointOf(end, below, gap, false, endAtStem);
            const points: PointF2D[] = notes.flatMap(note => this.noteObstacles(note, below))
                .filter(point => point.x > p0.x + 0.1 && point.x < p3.x - 0.1);
            const segments: Segment[] = this.fitArch(rules, p0, p3, points, below, Number.POSITIVE_INFINITY);
            if (!segments || CrossStaffCurve.uncleared(segments, points, below) > 0) {
                continue;
            }
            const reach: number = CrossStaffCurve.reach(segments, p0, p3, below);
            if (reach < best) {
                best = reach;
                bestFit = { segments, hull: false, uncleared: 0, startAtStem: false, endAtStem };
            }
        }
        return bestFit;
    }

    /** A slur in two arches: along the start staff between the staves, then past the end staff before its first note of the slur's
     *  voices and along its notes on their far side to the end note, one line through the place where they join (calculateSlur()).
     *  The place, the slope there and the arches are searched on a grid for the shortest curve that has the start staff's notes on
     *  its inner side, the end staff's before the join on its outer and those after it on its inner, rather off the tuplet numbers;
     *  undefined without one, or without a note on the end staff before the join. */
    private twoArches(rules: EngravingRules, geometry: CrossStaffCurveGeometry, startLine: StaffLine, endLine: StaffLine,
                      start: CrossStaffCurveNote, end: CrossStaffCurveNote, below: boolean): SlurFit {
        const gap: number = rules.SlurNoteHeadYOffset;
        const side: number = below ? 1 : -1;
        const startAtStem: boolean = start.stem === -side;
        const endAtStem: boolean = end.stem === -side;
        const p0: PointF2D = CrossStaffCurve.endPointOf(start, below, gap, true, startAtStem);
        const p3: PointF2D = CrossStaffCurve.endPointOf(end, below, gap, false, endAtStem);
        const minWidth: number = CrossStaffCurve.twoArchesMinWidth;
        const crossed: number = Math.min(...this.voiceNotesBetween(geometry, endLine).map(note => note.headLeft));
        const toX: number = Math.min(crossed, p3.x - minWidth);
        const fromX: number = Math.max(p0.x + minWidth, toX - CrossStaffCurve.twoArchesJoinReach);
        if (!isFinite(crossed) || fromX > toX) {
            return undefined;
        }
        // the space between the staves
        const startEdge: number = geometry.origin(startLine).y + (below ? rules.StaffHeight : 0);
        const endEdge: number = geometry.origin(endLine).y + (below ? 0 : rules.StaffHeight);
        const across: Segment[] = [[p0, p0, p3, p3]];
        const startNotes: CrossStaffCurveNote[] = this.notesUnder(geometry, across, startLine);
        const endNotes: CrossStaffCurveNote[] = this.notesUnder(geometry, across, endLine);
        const byX: (a: PointF2D, b: PointF2D) => number = (a, b) => a.x - b.x;
        const inner: PointF2D[] = startNotes.flatMap(note => this.noteObstacles(note, below));
        const outer: PointF2D[] = endNotes.filter(note => note.headLeft < crossed - 0.1)
            .flatMap(note => this.noteObstacles(note, !below));
        inner.push(...endNotes.filter(note => note.headLeft >= crossed - 0.1).flatMap(note => this.noteObstacles(note, below)));
        inner.sort(byX);
        outer.sort(byX);
        // whether the line has the points (left to right) on its inner side, or on its outer (sign -1), by the clearance
        const holds: (line: PointF2D[], points: PointF2D[], sign: number, clearance: number) => boolean = (line, points, sign, clearance) => {
            let i: number = 1;
            for (const p of points) {
                if (p.x <= line[0].x + 0.1) {
                    continue;
                }
                if (p.x >= line[line.length - 1].x - 0.1) {
                    break;
                }
                while (line[i].x < p.x) {
                    i++;
                }
                const [a, b] = [line[i - 1], line[i]];
                const y: number = a.y + (b.y - a.y) * (p.x - a.x) / Math.max(1e-9, b.x - a.x);
                if (sign * side * (y - p.y) < clearance) {
                    return false;
                }
            }
            return true;
        };
        if (outer.every(point => point.x < p0.x)) {
            return undefined;
        }
        const numbers: [PointF2D, PointF2D][] = this.tupletNumberBoxes(geometry, [startLine, endLine]);
        const cost: (segment: Segment) => number = segment => {
            const samples: PointF2D[] = CrossStaffCurve.sampleOf([segment], 32);
            if (samples.some((p, i) => i > 0 && p.x < samples[i - 1].x) || !holds(samples, inner, 1, CrossStaffCurve.ObstacleClearance) ||
                !holds(samples, outer, -1, CrossStaffCurve.ObstacleClearance)) {
                return undefined;
            }
            let length: number = 0;
            // (its sharpest turn, over a staff space)
            let turn: number = 0;
            let before: number = undefined;
            for (let i: number = 1; i < samples.length; i++) {
                const step: number = CrossStaffCurve.distance(samples[i - 1], samples[i]);
                const angle: number = Math.atan2(samples[i].y - samples[i - 1].y, samples[i].x - samples[i - 1].x);
                if (before !== undefined) {
                    turn = Math.max(turn, Math.abs(angle - before) / Math.max(1, step));
                }
                before = angle;
                length += step;
            }
            const through: number = numbers.filter(([a, b]) => samples.some((p, i) => i > 0 && p.x > a.x && samples[i - 1].x < b.x &&
                Math.max(p.y, samples[i - 1].y) > a.y && Math.min(p.y, samples[i - 1].y) < b.y)).length;
            return length + through * CrossStaffCurve.twoArchesNumberCost + turn * CrossStaffCurve.twoArchesTurnCost;
        };
        let best: number = Number.POSITIVE_INFINITY;
        let result: Segment[] = undefined;
        for (let x: number = toX; x >= fromX; x -= 1) {
            for (const along of [0.4, 0.7, 1]) {
                const join: PointF2D = new PointF2D(x, startEdge + along * (endEdge - startEdge));
                for (const slope of [0.7, 1.2, 2]) {
                    const unit: number = Math.sqrt(1 + slope * slope);
                    // (each arch by itself: they share the join and the slope there only)
                    const least: (isStart: boolean) => [number, Segment] = isStart => {
                        let found: [number, Segment] = undefined;
                        // (the end may stand off the end note, where a low note right before it leaves no room to come up to it: so the print)
                        for (const off of isStart ? [0] : [0, 1, 2]) {
                            const [from, to] = isStart ? [p0, join] : [join, new PointF2D(p3.x, p3.y + side * off)];
                            const width: number = to.x - from.x;
                            for (const handle of [0.15, 0.3, 0.45]) {
                                // (the control point at the join, along the slope there)
                                const reach: number = Math.min(handle * width, CrossStaffCurve.twoArchesHandle / unit);
                                for (const place of [0.02, 0.1, 0.25, 0.4]) {
                                    for (const out of [0.5, 1, 1.5, 2, 3, 4, 6, 8, 10, 12, 15]) {
                                        const segment: Segment = isStart ?
                                            [from, new PointF2D(from.x + place * width, from.y + side * out),
                                             new PointF2D(to.x - reach, to.y - side * slope * reach), to] :
                                            [from, new PointF2D(from.x + reach, from.y + side * slope * reach),
                                             new PointF2D(to.x - place * width, to.y + side * out), to];
                                        const length: number = cost(segment);
                                        const tried: number = length + off * CrossStaffCurve.twoArchesEndCost;
                                        if (length !== undefined && (!found || tried < found[0])) {
                                            found = [tried, segment];
                                        }
                                    }
                                }
                            }
                        }
                        return found;
                    };
                    const second: [number, Segment] = least(false);
                    const first: [number, Segment] = second && second[0] < best ? least(true) : undefined;
                    if (first && first[0] + second[0] < best) {
                        best = first[0] + second[0];
                        result = [first[1], second[1]];
                    }
                }
            }
        }
        return result && { segments: result, hull: false, uncleared: 0, startAtStem, endAtStem };
    }

    /** The boxes of the tuplet numbers of the slur's measures on the staff lines (top left, bottom right), a fifth of a space
     *  out. */
    private tupletNumberBoxes(geometry: CrossStaffCurveGeometry, lines: StaffLine[]): [PointF2D, PointF2D][] {
        const result: [PointF2D, PointF2D][] = [];
        for (const measure of this.participants) {
            if (lines.indexOf(measure.ParentStaffLine) < 0) {
                continue;
            }
            const origin: PointF2D = geometry.origin(measure.ParentStaffLine);
            for (const ink of (measure as VexFlowMeasure).TupletNumberInk ?? []) {
                result.push([new PointF2D(origin.x + ink.left - 0.2, origin.y + ink.top - 0.2),
                             new PointF2D(origin.x + ink.right + 0.2, origin.y + ink.bottom + 0.2)]);
            }
        }
        return result;
    }

    /** The slur's curve on one side: the best of its end pairs (calculateSlur()), or for a steep one from its notes'
     *  facing sides (facingEnd()). With accept only one arch it accepts, undefined without one. With startFacing it starts at the
     *  start notehead's other side. */
    private fitSlur(rules: EngravingRules, geometry: CrossStaffCurveGeometry, upper: StaffLine, lower: StaffLine,
                    upperOrigin: PointF2D, lowerOrigin: PointF2D, start: CrossStaffCurveNote, end: CrossStaffCurveNote,
                    inner: CrossStaffCurveNote[], below: boolean, steep: boolean,
                    facing: CrossStaffCurveNote[] = [], between: boolean = false, sameStaff: boolean = false,
                    accept: (curve: Segment[]) => boolean = undefined, startFacing: boolean = false, endRoom: number = 0): SlurFit {
        const gap: number = rules.SlurNoteHeadYOffset;
        const far: StaffLine = below ? upper : lower;
        const farOrigin: PointF2D = below ? upperOrigin : lowerOrigin;
        const fromX: number = this.fittedStartX ?? Math.min(start.headLeft, start.stemX);
        const toX: number = this.fittedEndX ?? Math.max(end.headRight, end.stemX);
        // The staff's own last line is no note: under a slur's end inside the staff it made the curve go below the staff and
        //   straight up to the note, with a corner (Joachim, Hebräische Melodien II, piano m66: from the left hand's C2 up to the
        //   E5 of the staff above). (Its first line, at 0, is left out in lineObstacles().) As in osmd-dart.
        const edge: number = farOrigin.y + rules.StaffHeight;
        const overEdge: (point: PointF2D) => boolean = (point: PointF2D) => below && Math.abs(point.y - edge) < 0.15 &&
            [start, end].some(note => note.headY > farOrigin.y - 0.5 && headBottom(note) < edge &&
                Math.abs(point.x - headCenterX(note)) < 2 * (edge - headBottom(note)));
        const candidates: PointF2D[] = [
            ...CrossStaffCurve.lineObstacles(rules, far, farOrigin, below, fromX, toX).filter(point => !overEdge(point)),
            ...inner.flatMap(note => this.noteObstacles(note, below)),
            ...(this.fittedEndX !== undefined ? this.noteObstacles(end, below) : []),
            ...(this.fittedStartX !== undefined ? this.noteObstacles(start, below) : []),
            ...this.wedgePoints,
            ...(geometry.hasBeams ? this.beamObstacles(geometry, below) : []),
            // The number on the outside of the starting staff belongs inside
            // a descending (ascending below) slur, just like the first beam.
            ...(!sameStaff && !between && !steep && (below ? start.headY > end.headY : start.headY < end.headY) ?
                this.tupletNumberBoxes(geometry, [below ? lower : upper])
                    .filter(([a, b]) => a.x > fromX && b.x < toX && (below ? b.y > start.headY : a.y < start.headY))
                    .flatMap(([a, b]) => [new PointF2D(a.x, below ? b.y : a.y), new PointF2D(b.x, below ? b.y : a.y)]) : []),
        ];
        // the two notes themselves: a stem to the slur's side is an obstacle of a slur from the notehead
        //   (between the staves the end is reached from its facing side: its stem is no obstacle)
        const ownStems: PointF2D[] = (between ? [start] : [start, end])
            .filter(note => note.stem === (below ? -1 : 1))
            .map(note => new PointF2D(note.stemX, note.stemTip));

        let best: number = Number.POSITIVE_INFINITY;
        let bestFit: SlurFit = undefined;
        // the end pairs to try (the usual ends first: one clean arch there can't be beaten)
        //   (between the staves to the end note's facing side)
        const usualStart: boolean = start.stem === (below ? -1 : 1);
        const usualEnd: boolean = !between && end.stem === (below ? -1 : 1);
        const pairs: [PointF2D, PointF2D, boolean, boolean, boolean][] = [];
        if (steep) {
            pairs.push([CrossStaffCurve.facingEnd(start, end, gap, true), CrossStaffCurve.facingEnd(end, start, gap, false), true,
                        false, false]);
        } else {
            for (const startAtStem of startFacing ? [false] : CrossStaffCurve.endChoices(start, below)) {
                for (const endAtStem of between ? CrossStaffCurve.facingEndChoices(end, below) : CrossStaffCurve.endChoices(end, below)) {
                    pairs.push([CrossStaffCurve.endPointOf(start, startFacing ? !below : below, gap, true, startAtStem),
                                CrossStaffCurve.endPointOf(end, between ? !below : below, gap + endRoom, false, endAtStem),
                                startAtStem === usualStart && endAtStem === usualEnd, startAtStem, endAtStem]);
                }
            }
        }
        for (const [p0, p3, usual, startAtStem, endAtStem] of pairs) {
            // Leave room over the augmentation dot before descending to the lower staff.
            if (!startAtStem && this.startNote.numberOfDots && p0.y < start.headY && end.headY > start.headY) {
                p0.y -= 0.9;
            }
            if (this.fittedStartX !== undefined) {
                p0.x = this.fittedStartX;
                p0.y += below ? 1.5 : -1.5;
            }
            if (this.fittedEndX !== undefined) {
                p3.x = this.fittedEndX;
                // (going on there: not down (up) to its last note's height)
                p3.y += below ? 1.5 : -1.5;
            }
            // (a slur between two notes at one time is nearly upright: Myrthen has none, a test of measure repeats does)
            if (CrossStaffCurve.distance(p0, p3) < 0.5) {
                continue;
            }
            const points: PointF2D[] = [...candidates, ...ownStems].filter(point => point.x > p0.x + 0.1 && point.x < p3.x - 0.1);
            // (from the facing side the slur runs close under (over) the other voice's notes: a flat one does)
            const bowCap: number = Math.min(CrossStaffCurve.bowCap(p0, p3, facing, below), startFacing ? 0.8 : Number.POSITIVE_INFINITY);
            // (between the staves, a line from end to end through the end staff's notes it passes over can't bow clear
            //   of them: other ends first)
            const blocked: boolean = between && bowCap < 0.2;
            // (on one staff the frame is upright — along x, beyond vertically, as the arch's first family: the beam
            //   and the other staff's notes stand high over a nearly level line, those near its ends projecting past
            //   it along the line, Bellini Sogno m36's C4 at its end)
            const upright: boolean = sameStaff && p3.x - p0.x > 0.5;
            const arch: Segment[] = this.fitArch(rules, p0, p3, points, below, bowCap, accept);
            if (!arch) {
                continue;
            }
            const archReach: number = CrossStaffCurve.reach(arch, p0, p3, below);
            // (the hull reaches as far as its highest corner: an obstacle, or the least bow)
            const hullReach: number = CrossStaffCurve.hullHeight(rules, p0, p3, points, below, bowCap, upright);
            const cleanArch: boolean = CrossStaffCurve.uncleared(arch, points, below, upright) === 0;
            if (accept && !cleanArch) {
                continue;
            }
            const useArch: boolean = !!accept || archReach <= hullReach * 1.25 + 0.5 && cleanArch;
            const hull: Segment[] = useArch ? arch : this.hullCurve(rules, p0, p3, points, below, bowCap, upright);
            // one clean arch first, then the usual ends, then the lower curve (a blocked one between the staves after the
            //   others). The hull at ends where a clean arch was found too, taller than the hull, counts as a clean arch:
            //   at the usual ends it went after an arch at the other ends (Bowen, Viola Sonata No. 2 m141-142 in the app,
            //   the slur from the left hand's A2 ended under the right hand's A5 notehead, around its stem from the right,
            //   where the print ends it at the stem's end on the beam; the arch there 4.15 high, the hull 2.8). As in
            //   osmd-dart.
            const cost: number = (useArch || cleanArch ? 0 : 1000) + (blocked ? 500 : 0) + (usual ? 0 : 100) +
                (useArch ? archReach : hullReach);
            if (cost < best) {
                best = cost;
                bestFit = {
                    segments: useArch ? arch : hull,
                    hull: !useArch,
                    uncleared: useArch ? 0 : CrossStaffCurve.uncleared(hull, points, below, upright),
                    startAtStem: startAtStem,
                    endAtStem: endAtStem,
                    blocked: blocked,
                };
            }
            if (best < 100) {
                break;
            }
        }
        return bestFit;
    }

    /** Whether the fit climbs past one of its notes: ends at the end of a stem pointing away from the other note (an
     *  upper note's up stem, a lower note's down stem), runs through its notehead (a tenth of a space in), or ends
     *  beyond its notehead's centre line, away from the other note, after passing beside the notehead on the other
     *  note's side (Myrthen 17 m3: up along the down stem of the right hand's lower voice to the top of its notehead).
     *  Beside: within ObstacleClearance of it, or — wide — within the notehead's height (Myrthen 17 m2, m34 in the app
     *  at some widths and zooms: 0.3 to 0.65 beside the right hand's lower-voice D4, up to the top of its notehead).
     *  Wide for a slur whose side the XML does not give, no note of its voices between its ends: a side the XML gives
     *  is kept but for a curve that clearly climbs (the corpus samples' placed slurs, 0.35 to 0.9 beside their notes
     *  to their far sides), and over notes between it stays as it is (Myrthen 3: from the left hand's arpeggio up to
     *  the right hand, from 0.3 beside its note). */
    private static climbsPast(fit: SlurFit, start: CrossStaffCurveNote, end: CrossStaffCurveNote,
                              wide: boolean): boolean {
        const away: (note: CrossStaffCurveNote, other: CrossStaffCurveNote) => boolean =
            (note: CrossStaffCurveNote, other: CrossStaffCurveNote) => note.stem === (note.headY < other.headY ? 1 : -1);
        if (fit.startAtStem && away(start, end) || fit.endAtStem && away(end, start)) {
            return true;
        }
        const samples: PointF2D[] = CrossStaffCurve.sampleOf(fit.segments, 32);
        for (const p of samples) {
            for (const note of [start, end]) {
                if (p.x > note.headLeft + 0.1 && p.x < note.headRight - 0.1 &&
                    p.y > headTop(note) + 0.1 && p.y < headBottom(note) - 0.1) {
                    return true;
                }
            }
        }
        const ends: [CrossStaffCurveNote, CrossStaffCurveNote, PointF2D][] =
            [[start, end, samples[0]], [end, start, samples[samples.length - 1]]];
        for (const [note, other, p] of ends) {
            const upper: boolean = note.headY < other.headY;
            if (upper ? p.y >= note.headY : p.y <= note.headY) {
                continue;
            }
            const clearance: number = wide ? headBottom(note) - headTop(note) : CrossStaffCurve.ObstacleClearance;
            if (samples.some(q => (upper ? q.y > note.headY : q.y < note.headY) &&
                                  q.x > note.headLeft - clearance && q.x < note.headRight + clearance)) {
                return true;
            }
        }
        return false;
    }

    /** Whether the curve runs through or along one of the notes — through its notehead (a tenth of a space in) or
     *  within 0.2 of its stem — away from the curve's own ends (0.6). */
    private static alongNotes(curve: Segment[], notes: CrossStaffCurveNote[], perSegment: number = 32): boolean {
        const p0: PointF2D = curve[0][0];
        const p3: PointF2D = curve[curve.length - 1][3];
        for (const p of CrossStaffCurve.sampleOf(curve, perSegment)) {
            if (CrossStaffCurve.distance(p, p0) < 0.6 || CrossStaffCurve.distance(p, p3) < 0.6) {
                continue;
            }
            for (const note of notes) {
                if (p.x > note.headLeft + 0.1 && p.x < note.headRight - 0.1 &&
                    p.y > headTop(note) + 0.1 && p.y < headBottom(note) - 0.1) {
                    return true;
                }
                if (note.stem !== 0 && Math.abs(p.x - note.stemX) < 0.2 &&
                    p.y > Math.min(note.headY, note.stemTip) && p.y < Math.max(note.headY, note.stemTip)) {
                    return true;
                }
            }
        }
        return false;
    }

    /** Whether the curve runs through the notehead of one of the notes (a tenth of a space in), away from the curve's own ends (0.6). */
    private static throughHeads(curve: Segment[], notes: CrossStaffCurveNote[]): boolean {
        // (closely sampled: a wide slur's samples stand more than a notehead apart in alongNotes())
        return CrossStaffCurve.alongNotes(curve, notes.map(note => ({ ...note, stem: 0 })), 160);
    }

    /** Whether the curve goes between the noteheads of two of the notes that stand one over the other (at one time). */
    private static betweenHeads(curve: Segment[], notes: CrossStaffCurveNote[]): boolean {
        const samples: PointF2D[] = CrossStaffCurve.sampleOf(curve, 64);
        return notes.some(upper => notes.some(lower => {
            const x: number = headCenterX(upper);
            if (upper.headY >= lower.headY || Math.abs(x - headCenterX(lower)) > 1) {
                return false;
            }
            const i: number = samples.findIndex((p, n) => n > 0 && (samples[n - 1].x - x) * (p.x - x) <= 0);
            return i > 0 && samples[i].y > upper.headY && samples[i].y < lower.headY;
        }));
    }

    /** Whether the curve crosses a stem of the notes or a beam between two of them (neighbours with beams and stems the
     *  same way), away from the curve's own ends (0.6). */
    private static crossesStemsAndBeams(curve: Segment[], notes: CrossStaffCurveNote[]): boolean {
        const lines: [PointF2D, PointF2D][] = notes
            .filter(note => note.stem !== 0)
            .map(note => [new PointF2D(note.stemX, note.headY), new PointF2D(note.stemX, note.stemTip)]);
        lines.push(...CrossStaffCurve.beamLines(notes));
        const p0: PointF2D = curve[0][0];
        const p3: PointF2D = curve[curve.length - 1][3];
        const samples: PointF2D[] = CrossStaffCurve.sampleOf(curve, 32)
            .filter(p => CrossStaffCurve.distance(p, p0) >= 0.6 && CrossStaffCurve.distance(p, p3) >= 0.6);
        for (let i: number = 0; i + 1 < samples.length; i++) {
            for (const [a, b] of lines) {
                if (CrossStaffCurve.segmentsCross(samples[i], samples[i + 1], a, b)) {
                    return true;
                }
            }
        }
        return false;
    }

    /** The outer edges of the beams between two of the notes, neighbours with beams and stems the same way (another voice's note
     *  may stand between two of one beam). */
    private static beamLines(notes: CrossStaffCurveNote[]): [PointF2D, PointF2D][] {
        const byX: CrossStaffCurveNote[] = [...notes].sort((a, b) => a.stemX - b.stemX);
        const result: [PointF2D, PointF2D][] = [];
        for (let i: number = 0; i + 1 < byX.length; i++) {
            const a: CrossStaffCurveNote = byX[i];
            if (!a.beamCount || a.stem === 0) {
                continue;
            }
            const sameBeam: CrossStaffCurveNote = a.beam && byX.slice(i + 1).find(note => note.beam === a.beam && note.stemX > a.stemX);
            const b: CrossStaffCurveNote = sameBeam ?? byX[i + 1];
            if (b.beamCount > 0 && a.stem === b.stem && b.stemX - a.stemX < 8) {
                result.push([new PointF2D(a.stemX, a.stemTip), new PointF2D(b.stemX, b.stemTip)]);
            }
        }
        return result;
    }

    private static segmentsCross(p: PointF2D, q: PointF2D, a: PointF2D, b: PointF2D): boolean {
        const side: (o: PointF2D, u: PointF2D, v: PointF2D) => number =
            (o: PointF2D, u: PointF2D, v: PointF2D) => (u.x - o.x) * (v.y - o.y) - (u.y - o.y) * (v.x - o.x);
        return side(a, b, p) * side(a, b, q) < 0 && side(p, q, a) * side(p, q, b) < 0;
    }

    /** Whether a slur's notes are nearly one above the other: across less than half the way up (Myrthen 17: from the
     *  left hand's last sixteenth up to the right hand's next note, 0.16 to 0.26 in the app). Its ends on its notes'
     *  usual sides — both above or both below — may make the curve climb past one of them to its far side
     *  (climbsPast()); the source joins the sides the notes face each other with. So it does from beside the start's
     *  stem pointing to the other note (besideStem()) at any width: the usual curve starts at that stem's end, already
     *  up by its length, and climbs on along the other note's stem whether the notes stand one above the other or not
     *  (Myrthen 17 in wider measures: 0.52 to 1.31 on the web) — whereas a slur between notes whose stems point away
     *  from each other keeps its usual ends (from a chord's notehead down to the end of the next note's down stem two
     *  beats later, 4 to 6 across). A side the XML gives is kept there but for the steep: a pair of slurs between the
     *  same notes, placed above and below, would run as one. */
    private static isSteep(start: CrossStaffCurveNote, end: CrossStaffCurveNote): boolean {
        return Math.abs(headCenterX(end) - headCenterX(start)) < 0.5 * Math.abs(end.headY - start.headY);
    }

    /** A steep slur's end at the note: on the side facing the other note — above the lower note, below the upper — or,
     *  when the note's stem points that way on the side towards the other note, beside the stem at the notehead at
     *  the start (Myrthen 17: right of the left hand's sixteenth's stem) and at the stem's end at the end. */
    private static facingEnd(note: CrossStaffCurveNote, other: CrossStaffCurveNote, gap: number, isStart: boolean): PointF2D {
        const isUpper: boolean = note.headY < other.headY;
        const toward: number = isStart ? 1 : -1;
        if (CrossStaffCurve.besideStem(note, other, isStart)) {
            // (at the end: its stem's end — the start's side would bring the curve back across the stem to its notehead)
            return isStart
                ? new PointF2D(note.stemX + toward * 0.3, note.headY + (isUpper ? 0.25 : -0.25))
                : new PointF2D(note.stemX, note.stemTip + (isUpper ? gap : -gap));
        }
        return new PointF2D(headCenterX(note) + toward * 0.2, isUpper ? headBottom(note) + gap : headTop(note) - gap);
    }

    /** Whether a steep slur's end at the note is beside its stem: the stem points towards the other note and stands on
     *  its side (an up stem is right of its notehead, a down stem left). */
    private static besideStem(note: CrossStaffCurveNote, other: CrossStaffCurveNote, isStart: boolean): boolean {
        return note.stem === (note.headY < other.headY ? -1 : 1) && (note.stem > 0) === isStart;
    }

    /** The ends tried at the note: the notehead, and its stem's end when the stem points to the slur's side (usual
     *  first). */
    private static endChoices(note: CrossStaffCurveNote, below: boolean): boolean[] {
        return note.stem === (below ? -1 : 1) ? [true, false] : [false];
    }

    /** Whether the XML gives the slur's side (followed by placementOf()). */
    private placedByXml(rules: EngravingRules): boolean {
        const xml: PlacementEnum = this.graphicalSlur.slur.PlacementXml;
        return rules.SlurPlacementFromXML && (xml === PlacementEnum.Above || xml === PlacementEnum.Below);
    }

    /** The XML placement, else away from the slur's own notes between its ends (most of them above the line from end
     *  to end: below), else as upstream (a slur up to the upper staff above, down to the lower one below). */
    private placementOf(rules: EngravingRules, start: CrossStaffCurveNote, end: CrossStaffCurveNote,
                        inner: CrossStaffCurveNote[]): PlacementEnum {
        if (this.placedByXml(rules)) {
            return this.graphicalSlur.slur.PlacementXml;
        }
        let above: number = 0;
        let underneath: number = 0;
        const dx: number = headCenterX(end) - headCenterX(start);
        for (const note of inner) {
            if (Math.abs(dx) < 0.01) {
                break;
            }
            const t: number = (headCenterX(note) - headCenterX(start)) / dx;
            const lineY: number = start.headY + t * (end.headY - start.headY);
            if (note.headY < lineY - 0.25) {
                above++;
            } else if (note.headY > lineY + 0.25) {
                underneath++;
            }
        }
        if (above !== underneath) {
            return above > underneath ? PlacementEnum.Below : PlacementEnum.Above;
        }
        return end.headY < start.headY ? PlacementEnum.Above : PlacementEnum.Below;
    }

    /** Whether a slur between two staves runs between them rather than around the end staff: the XML places it below,
     *  it ends on the lower staff, and the end note lies above that staff's top line (Bellini, Torna vezzosa Fillide
     *  m2-5: the right hand's A4 to the left hand's D4 on a ledger line, its voice's F4 E4 D#4 on ledger lines between
     *  — the source runs between the staves, over them, to the top of the D4). A slur to a note inside its staff goes
     *  around that staff as before (Schumann, Myrthen 14 m12-14: under the left hand to its D3). Not for a steep slur,
     *  nor from beside the start's stem (isSteep(), besideStem(): Myrthen 17's rule — a pair of slurs between the same
     *  notes placed above and below would end alike), nor between two notes of one beam (a figure beamed across the
     *  staves, Myrthen 1 m8: the slur under the beam as before). endIsLower: the end staff is the lower one; endOrigin:
     *  its origin (top line, left end). */
    private runsBetweenStaves(rules: EngravingRules, start: CrossStaffCurveNote, end: CrossStaffCurveNote, below: boolean,
                              endIsLower: boolean, endOrigin: PointF2D): boolean {
        // (the mirrored case — placed above, ending under the upper staff — is not in the sources at hand: Parisotti E08
        //   m37, Myrthen 6 m14 kept as they were)
        const startBeam: Beam = this.startNote.sourceNote.NoteBeam;
        if (!this.placedByXml(rules) || CrossStaffCurve.isSteep(start, end) || CrossStaffCurve.besideStem(start, end, true) ||
            !below || !endIsLower || startBeam && startBeam === this.endNote.sourceNote.NoteBeam) {
            return false;
        }
        return end.headY < endOrigin.y - 0.25;
    }

    /** The most a slur between the staves may bow from the line between its ends before reaching one of facing, the
     *  end staff's notes of its voice passed on their side facing the curve (their noteheads and the ends of their
     *  stems pointing to the curve, by the clearance: Bellini, Torna vezzosa Fillide m3-4, the source passes over the
     *  up stems of the left hand's half notes); unbounded without them, below zero when the line between the ends
     *  already runs through one of them. */
    private static bowCap(p0: PointF2D, p3: PointF2D, facing: CrossStaffCurveNote[], below: boolean): number {
        if (facing.length === 0) {
            return Number.POSITIVE_INFINITY;
        }
        const n: PointF2D = CrossStaffCurve.normal(p0, p3, below);
        let cap: number = Number.POSITIVE_INFINITY;
        const reach: (x: number, y: number) => void = (x: number, y: number): void => {
            if (x <= p0.x + 0.1 || x >= p3.x - 0.1) {
                return;
            }
            cap = Math.min(cap, (x - p0.x) * n.x + (y - p0.y) * n.y - CrossStaffCurve.ObstacleClearance);
        };
        for (const note of facing) {
            const y: number = below ? headTop(note) : headBottom(note);
            for (const x of [note.headLeft, note.headRight]) {
                reach(x, y);
            }
            // (a stem pointing to the curve: up under a curve below it)
            if (note.stem === (below ? 1 : -1)) {
                reach(note.stemX, note.stemTip);
            }
        }
        return cap;
    }

    /** The end choices at a slur's end note between the staves, reached from its facing side: its notehead, or the end
     *  of its stem pointing to the curve (Bellini, Torna vezzosa Fillide m5: the D4's up stem, the curve coming over
     *  the up stems of the notes before it). */
    private static facingEndChoices(note: CrossStaffCurveNote, below: boolean): boolean[] {
        return note.stem === (below ? 1 : -1) ? [false, true] : [false];
    }

    /** The slur's end at the note: at its stem's end (atStem) or beside its notehead on the slur's side. */
    private static endPointOf(note: CrossStaffCurveNote, below: boolean, gap: number, isStart: boolean,
                              atStem: boolean): PointF2D {
        const side: number = below ? 1 : -1;
        if (atStem) {
            return new PointF2D(note.stemX, note.stemTip + side * gap);
        }
        // (beyond a staccato or tenuto on the slur's side)
        const y: number = (note.marks ?? []).filter(mark => mark.above !== below).reduce(
            (far, mark) => below ? Math.max(far, mark.bottom) : Math.min(far, mark.top), below ? headBottom(note) : headTop(note));
        return new PointF2D(headCenterX(note) + (isStart ? 0.2 : -0.2), y + side * gap);
    }

    /** The notes of the curve's measures on both staves (or on one of them, on), any voice, across its width — but its own two. */
    private notesUnder(geometry: CrossStaffCurveGeometry, curve: Segment[], on: StaffLine = undefined): CrossStaffCurveNote[] {
        const xs: number[] = CrossStaffCurve.sampleOf(curve, 16).map(p => p.x);
        const fromX: number = Math.min(...xs) - 1;
        const toX: number = Math.max(...xs) + 1;
        const result: CrossStaffCurveNote[] = [];
        for (const measure of this.participants) {
            if (on && measure.ParentStaffLine !== on) {
                continue;
            }
            for (const staffEntry of measure.staffEntries) {
                for (const voiceEntry of staffEntry.graphicalVoiceEntries) {
                    for (const gNote of voiceEntry.notes) {
                        if (gNote === this.startNote || gNote === this.endNote) {
                            continue;
                        }
                        const note: Note = gNote.sourceNote;
                        if (note.isRest()) {
                            continue;
                        }
                        let noteGeometry: CrossStaffCurveNote = geometry.note(gNote);
                        if (!note.PrintObject) {
                            // (a hidden note at the other voice's notehead, whose stem is drawn to its beam: the beam begins there)
                            if (!noteGeometry?.beam || !noteGeometry.stem) {
                                continue;
                            }
                            const { stemX, stemTip } = noteGeometry;
                            noteGeometry = { ...noteGeometry, headLeft: stemX, headRight: stemX, headY: stemTip, accidentals: [], marks: [] };
                        }
                        if (noteGeometry && noteGeometry.headRight > fromX && noteGeometry.headLeft < toX) {
                            result.push(noteGeometry);
                        }
                    }
                }
            }
        }
        return result;
    }

    /** Whether one of the notes has its notehead between the curve's two ends (across, a third of a space in). */
    private static headsBetween(curve: Segment[], notes: CrossStaffCurveNote[]): boolean {
        const a: number = curve[0][0].x;
        const b: number = curve[curve.length - 1][3].x;
        const fromX: number = Math.min(a, b) + 0.3;
        const toX: number = Math.max(a, b) - 0.3;
        return notes.some(note => note.headRight > fromX && note.headLeft < toX);
    }

    /** The notes of the slur's voices (its start note's and end note's) strictly between its two notes: in its measures
     *  on both staves, or on one of them (on), before a time (until). */
    private voiceNotesBetween(geometry: CrossStaffCurveGeometry, on: StaffLine = undefined,
                              until: number = Number.POSITIVE_INFINITY): CrossStaffCurveNote[] {
        const slur: GraphicalSlur["slur"] = this.graphicalSlur.slur;
        const from: number = slur.StartNote.getAbsoluteTimestamp().RealValue;
        const to: number = slur.EndNote.getAbsoluteTimestamp().RealValue;
        const voices: Voice[] = [slur.StartNote.ParentVoiceEntry.ParentVoice, slur.EndNote.ParentVoiceEntry.ParentVoice];
        const result: CrossStaffCurveNote[] = [];
        for (const measure of this.participants) {
            if (on && measure.ParentStaffLine !== on) {
                continue;
            }
            for (const staffEntry of measure.staffEntries) {
                for (const voiceEntry of staffEntry.graphicalVoiceEntries) {
                    const entry: VoiceEntry = voiceEntry.parentVoiceEntry;
                    if (entry.IsGrace || voices.indexOf(entry.ParentVoice) < 0) {
                        continue;
                    }
                    for (const gNote of voiceEntry.notes) {
                        const note: Note = gNote.sourceNote;
                        if (note.isRest() || !note.PrintObject) {
                            continue;
                        }
                        const time: number = note.getAbsoluteTimestamp().RealValue;
                        if (time <= from || time >= to || time >= until - 1e-9) {
                            continue;
                        }
                        const noteGeometry: CrossStaffCurveNote = geometry.note(gNote);
                        if (noteGeometry) {
                            result.push(noteGeometry);
                        }
                    }
                }
            }
        }
        return result;
    }

    /** The time at which the slur's start voice begins another slur on its start staff, between the slur's notes, that ends with it or
     *  after it on that staff; undefined without one. */
    private nextSlurFrom(startLine: StaffLine): number {
        const slur: GraphicalSlur["slur"] = this.graphicalSlur.slur;
        const from: number = slur.StartNote.getAbsoluteTimestamp().RealValue;
        const to: number = slur.EndNote.getAbsoluteTimestamp().RealValue;
        const voice: Voice = slur.StartNote.ParentVoiceEntry.ParentVoice;
        let result: number = undefined;
        for (const measure of this.participants) {
            if (measure.ParentStaffLine !== startLine) {
                continue;
            }
            for (const staffEntry of measure.staffEntries) {
                for (const voiceEntry of staffEntry.graphicalVoiceEntries) {
                    if (voiceEntry.parentVoiceEntry.IsGrace || voiceEntry.parentVoiceEntry.ParentVoice !== voice) {
                        continue;
                    }
                    for (const gNote of voiceEntry.notes) {
                        const note: Note = gNote.sourceNote;
                        const time: number = note.getAbsoluteTimestamp().RealValue;
                        if (time > from + 1e-9 && time < to - 1e-9 && (result === undefined || time < result) &&
                            note.NoteSlurs.some(other => other !== slur && other.StartNote === note && other.EndNote &&
                                other.EndNote !== slur.EndNote && other.EndNote.ParentStaff === note.ParentStaff &&
                                other.EndNote.getAbsoluteTimestamp().RealValue >= to - 1e-9)) {
                            result = time;
                        }
                    }
                }
            }
        }
        return result;
    }

    /** Whether the curve is clear of all notes across it on both staves, their stems and beams (MinClearance from the noteheads),
     *  and doesn't go past its ends across. */
    private passesClear(geometry: CrossStaffCurveGeometry, curve: Segment[], staves: StaffLine[]): boolean {
        // (each staff's stems and beams on their own: its neighbours by x would be joined with the other staff's)
        const notesOf: CrossStaffCurveNote[][] = staves.map(line => this.notesUnder(geometry, curve, line));
        const notes: CrossStaffCurveNote[] = notesOf.flat();
        if (CrossStaffCurve.alongNotes(curve, notes) || notesOf.some(own => CrossStaffCurve.crossesStemsAndBeams(curve, own)) ||
            CrossStaffCurve.overhang(curve, curve[0][0], curve[curve.length - 1][3]) > CrossStaffCurve.MaxOverhang) {
            return false;
        }
        const samples: PointF2D[] = CrossStaffCurve.sampleOf(curve, 32);
        return notes.every(note => [note.headLeft, note.headRight].every(x => [headTop(note), headBottom(note)].every(y =>
            CrossStaffCurve.distanceToPolyline(samples, new PointF2D(x, y)) >= CrossStaffCurve.MinClearance)));
    }

    /** The room of a slur to the beam of its end note on the side facing the slur's start: at the end of its stem beyond the
     *  usual gap (the first one tried that leaves it), and from the beam's edge to the curve's line (drawn 0.2 thick). */
    private static readonly FacingBeamRooms: number[] = [0.25, 0.6, 1];
    private static readonly BeamRoom: number = 0.4;

    /** Whether the curve keeps BeamRoom off the beams of the staff's notes, its end note's among them. */
    private offBeams(geometry: CrossStaffCurveGeometry, curve: Segment[], line: StaffLine, end: CrossStaffCurveNote): boolean {
        const samples: PointF2D[] = CrossStaffCurve.sampleOf(curve, 32);
        return CrossStaffCurve.beamLines([...this.notesUnder(geometry, curve, line), end]).every(beam =>
            samples.every(p => CrossStaffCurve.distanceToPolyline(beam, p) >= CrossStaffCurve.BeamRoom));
    }

    /** A note's ink on the slur's side: its notehead, a staccato or tenuto there (Elgar, Salut d'amour, piano m15: the slur from the left
     *  hand's G#3 under two more chords with tenutos up to the right hand went through the last tenuto), and its stem's end when the
     *  stem points that way. */
    private noteObstacles(note: CrossStaffCurveNote, below: boolean): PointF2D[] {
        const y: number = below ? headBottom(note) : headTop(note);
        const result: PointF2D[] = [new PointF2D(note.headLeft, y), new PointF2D(note.headRight, y)];
        for (const acc of note.accidentals ?? []) {
            this.passedAccidentals.add(acc);
            const far: number = below ? acc.bottom + this.accidentalRoom : acc.top - this.accidentalRoom;
            const shoulder: number = this.accidentalRoom > 0 ? CrossStaffCurve.AccidentalShoulder : 0;
            result.push(new PointF2D(acc.left - shoulder, far), new PointF2D(acc.right + shoulder, far));
        }
        for (const mark of note.marks ?? []) {
            if (mark.above !== below) {
                const far: number = below ? mark.bottom : mark.top;
                result.push(new PointF2D(note.headLeft, far), new PointF2D(note.headRight, far));
            }
        }
        if (note.stem === (below ? -1 : 1)) {
            result.push(new PointF2D(note.stemX, note.stemTip));
        }
        return result;
    }

    /** The sky line (a slur above) or bottom line (below) of the staff line between fromX and toX, in the frame of
     *  origin: its notes' lines before the expressions were placed (StaffLine.NotesSkyLine). */
    private static lineObstacles(rules: EngravingRules, line: StaffLine, origin: PointF2D, below: boolean,
                                 fromX: number, toX: number): PointF2D[] {
        const values: number[] = (below ? line.NotesBottomLine : line.NotesSkyLine) ?? (below ? line.BottomLine : line.SkyLine);
        const sampling: number = rules.SamplingUnit;
        const result: PointF2D[] = [];
        if (!values?.length || !(sampling > 0)) {
            return result;
        }
        const first: number = Math.max(0, Math.floor((fromX - origin.x) * sampling));
        const last: number = Math.min(values.length - 1, Math.ceil((toX - origin.x) * sampling));
        for (let i: number = first; i <= last; i++) {
            const value: number = values[i];
            if (value === 0 || !isFinite(value)) {
                continue;
            }
            result.push(new PointF2D(origin.x + (i + 0.5) / sampling, origin.y + value));
        }
        return result;
    }

    /** The cross-staff beams held by the participants, from their notes' stem ends: the beam's lines at each stem and
     *  between two stems. */
    private beamObstacles(geometry: CrossStaffCurveGeometry, below: boolean): PointF2D[] {
        const unit: number = geometry.unitInPixels;
        const beams: CrossStaffBeam[] = [];
        for (const measure of this.participants) {
            for (const beam of (measure as VexFlowMeasure).crossStaffBeams ?? []) {
                if (beams.indexOf(beam) < 0) {
                    beams.push(beam);
                }
            }
        }
        const result: PointF2D[] = [];
        for (const beam of beams) {
            let previous: PointF2D = undefined;
            for (const vfNote of (beam as any).notes as any[]) {
                if (!(vfNote instanceof VF.StaveNote) || !(vfNote as any).getStem?.()) {
                    continue;
                }
                const note: any = vfNote;
                const x: number = note.getStemX() / unit;
                const tip: number = note.getStemExtents().topY / unit;
                const count: number = Math.max(1, note.getBeamCount());
                const thickness: number = 0.5 + (count - 1) * 0.75;
                const up: boolean = note.getStemDirection() === VF.Stem.UP;
                // the lines stack from the stem's end towards the notehead
                const y: number = below ? (up ? tip + thickness : tip) : (up ? tip : tip - thickness);
                const point: PointF2D = new PointF2D(x, y);
                if (previous) {
                    const steps: number = Math.ceil(Math.abs(x - previous.x) / 0.5);
                    for (let i: number = 1; i < steps; i++) {
                        const t: number = i / steps;
                        result.push(new PointF2D(previous.x + t * (x - previous.x), previous.y + t * (y - previous.y)));
                    }
                }
                result.push(point);
                previous = point;
            }
        }
        return result;
    }

    /**
     * One arch from p0 to p3 over (under, below) the obstacle points. Its control points lie at ControlFractions of the
     * line from either end, moved off it (vertically, or square to it: both are tried — a steep slur from the left hand
     * up into the right, Myrthen 3 m1, bows sideways) by the least amounts that clear every obstacle by
     * ObstacleClearance and give the slur its bow (EngravingRules.SlurCrossStaff*: 0.12 of its length, 0.8 to 2.5). The
     * curve's distance beyond the line is linear in the two amounts, and its place along the line doesn't depend on
     * them, so each obstacle is a linear constraint; the least sum is searched along 11 directions. Of the arches, the
     * one reaching least far from the line wins. One moved square to the line of a slur wider than high can go past an
     * end's x and turn back to it, a hook around the end note (Schumann, Op. 70, piano m58-60: 1.8 right of the left
     * hand's A3, where the print comes down to the notehead): such an arch only if there is no other.
     * With accept, the arch reaching least far of those it accepts, of all directions, undefined without one.
     */
    private fitArch(rules: EngravingRules, p0: PointF2D, p3: PointF2D, points: PointF2D[], below: boolean,
                    bowCap: number = Number.POSITIVE_INFINITY, accept: (curve: Segment[]) => boolean = undefined): Segment[] {
        const side: number = below ? 1 : -1;
        const dx: number = p3.x - p0.x;
        const dy: number = p3.y - p0.y;
        const length: number = CrossStaffCurve.distance(p0, p3);
        const ex: PointF2D = new PointF2D(dx / length, dy / length);
        const n: PointF2D = CrossStaffCurve.normal(p0, p3, below);
        const bow: number = CrossStaffCurve.bow(rules, p0, p3, bowCap);
        // (sweep: the direction along which the curve's place doesn't depend on the offsets; offset: the direction the
        //   control points move, one unit of it one unit beyond the line)
        const families: [PointF2D, PointF2D][] = [
            ...(dx > 0.5 ? [[new PointF2D(1, 0), new PointF2D(0, side)] as [PointF2D, PointF2D]] : []),
            [ex, n],
        ];
        let result: Segment[] = undefined;
        let bestReach: number = undefined;
        let resultHooks: boolean = false;
        for (const [sweep, offset] of families) {
            const along: (p: PointF2D) => number = (p: PointF2D): number => (p.x - p0.x) * sweep.x + (p.y - p0.y) * sweep.y;
            // beyond the line, measured along offset (zero on the line)
            const beyond: (p: PointF2D) => number = (p: PointF2D): number => offset.x === 0
                ? side * (p.y - p0.y - dy / dx * (p.x - p0.x))
                : (p.x - p0.x) * n.x + (p.y - p0.y) * n.y;
            // (the highest need in each quarter staff space along the sweep)
            const envelope: Map<number, [number, number]> = new Map<number, [number, number]>();
            for (const point of points) {
                const need: number = beyond(point) + CrossStaffCurve.ObstacleClearance;
                if (need <= 0) {
                    continue;
                }
                const w: number = along(point);
                const bin: number = Math.floor(w * 4);
                const kept: [number, number] = envelope.get(bin);
                if (!kept || need > kept[1]) {
                    envelope.set(bin, [w, need]);
                }
            }
            const needs: [number, number][] = Array.from(envelope.values());
            const end: number = along(p3);
            for (const a of CrossStaffCurve.ControlFractions) {
                for (const b of CrossStaffCurve.ControlFractions) {
                    const q1: PointF2D = new PointF2D(p0.x + a * dx, p0.y + a * dy);
                    const q2: PointF2D = new PointF2D(p3.x - b * dx, p3.y - b * dy);
                    const w1: number = along(q1);
                    const w2: number = along(q2);
                    const wAt: (t: number) => number = (t: number): number => {
                        const mt: number = 1 - t;
                        return 3 * mt * mt * t * w1 + 3 * mt * t * t * w2 + t * t * t * end;
                    };
                    // the sweep place of t is increasing: invert it from a table
                    const table: number[] = [];
                    for (let k: number = 0; k <= 64; k++) {
                        table.push(wAt(k / 64));
                    }
                    const tAt: (w: number) => number = (w: number): number => {
                        let lo: number = 0;
                        let hi: number = 64;
                        while (hi - lo > 1) {
                            const mid: number = Math.floor((lo + hi) / 2);
                            if (table[mid] < w) {
                                lo = mid;
                            } else {
                                hi = mid;
                            }
                        }
                        const span: number = table[hi] - table[lo];
                        const f: number = span <= 1e-12 ? 0 : (w - table[lo]) / span;
                        return (lo + Math.min(1, Math.max(0, f))) / 64;
                    };
                    // B1(t)·hA + B2(t)·hB >= need
                    const constraints: number[][] = [];
                    for (const [w, need] of needs) {
                        if (w > 0 && w < end) {
                            const t: number = tAt(w);
                            const mt: number = 1 - t;
                            constraints.push([3 * mt * mt * t, 3 * mt * t * t, need]);
                        }
                    }
                    constraints.push([0.375, 0.375, 0.75 * bow]);
                    const archAt: (up1: number, up2: number) => Segment = (up1: number, up2: number): Segment => [
                        p0,
                        new PointF2D(q1.x + offset.x * up1, q1.y + offset.y * up1),
                        new PointF2D(q2.x + offset.x * up2, q2.y + offset.y * up2),
                        p3,
                    ];
                    // (between equal reaches, the more even places)
                    const reachOf: (tried: Segment) => number = (tried: Segment): number =>
                        CrossStaffCurve.reach([tried], p0, p3, below) + 0.01 * Math.abs(a - b);
                    let bestSum: number = Number.POSITIVE_INFINITY;
                    let hA: number = 0;
                    let hB: number = 0;
                    for (let i: number = 0; i <= 10; i++) {
                        const r: number = i / 10;
                        let raise: number = 0;
                        for (const c of constraints) {
                            const denominator: number = c[0] * r + c[1] * (1 - r);
                            raise = denominator <= 1e-9 ? Number.POSITIVE_INFINITY : Math.max(raise, c[2] / denominator);
                        }
                        if (accept) {
                            const candidate: Segment = raise > 20 * length ? undefined : archAt(r * raise, (1 - r) * raise);
                            const candidateReach: number = candidate ? reachOf(candidate) : undefined;
                            if (candidate && (bestReach === undefined || candidateReach < bestReach) && accept([candidate])) {
                                bestReach = candidateReach;
                                result = [candidate];
                            }
                            continue;
                        }
                        if (raise < bestSum) {
                            bestSum = raise;
                            hA = r * raise;
                            hB = (1 - r) * raise;
                        }
                    }
                    if (accept || bestSum > 20 * length) {
                        continue;
                    }
                    const segment: Segment = archAt(hA, hB);
                    const reach: number = reachOf(segment);
                    if (bestReach !== undefined && reach >= bestReach && !resultHooks) {
                        continue;
                    }
                    const hooks: boolean = offset.x !== 0 && dx > Math.abs(dy) &&
                        CrossStaffCurve.overhang([segment], p0, p3) > CrossStaffCurve.MaxOverhang;
                    if (bestReach === undefined || (hooks === resultHooks ? reach < bestReach : resultHooks)) {
                        bestReach = reach;
                        result = [segment];
                        resultHooks = hooks;
                    }
                }
            }
        }
        return result ?? (accept ? undefined : [[
            p0,
            new PointF2D(p0.x + dx / 3 + n.x * bow, p0.y + dy / 3 + n.y * bow),
            new PointF2D(p0.x + 2 * dx / 3 + n.x * bow, p0.y + 2 * dy / 3 + n.y * bow),
            p3,
        ]]);
    }

    /** The curve over (under) the convex hull of the ends and the obstacles (each ObstacleClearance out), with the
     *  slur's least bow: a Catmull-Rom spline through the hull's corners. It follows obstacles that one arch can't
     *  clear without rising far past them. */
    private hullCurve(rules: EngravingRules, p0: PointF2D, p3: PointF2D, points: PointF2D[], below: boolean,
                      bowCap: number = Number.POSITIVE_INFINITY, upright: boolean = false): Segment[] {
        const length: number = CrossStaffCurve.distance(p0, p3);
        const ex: PointF2D = new PointF2D((p3.x - p0.x) / length, (p3.y - p0.y) / length);
        const n: PointF2D = CrossStaffCurve.normal(p0, p3, below);
        const bow: number = 0.75 * CrossStaffCurve.bow(rules, p0, p3, bowCap);
        const dx: number = p3.x - p0.x;
        const dy: number = p3.y - p0.y;
        const side: number = below ? 1 : -1;
        // (u along the line from p0, v away from it on the slur's side — or, upright, u along x and v vertically
        //   beyond the line)
        const span: number = upright ? dx : length;
        const toFrame: (point: PointF2D) => PointF2D = (point: PointF2D): PointF2D => upright
            ? new PointF2D(point.x - p0.x, side * (point.y - p0.y - dy / dx * (point.x - p0.x)))
            : new PointF2D((point.x - p0.x) * ex.x + (point.y - p0.y) * ex.y, (point.x - p0.x) * n.x + (point.y - p0.y) * n.y);
        const frame: PointF2D[] = [
            new PointF2D(0, 0),
            ...[0.25, 0.5, 0.75].map(k => new PointF2D(k * span, 4 * k * (1 - k) * bow)),
            ...points.map(point => {
                const p: PointF2D = toFrame(point);
                return new PointF2D(p.x, p.y + CrossStaffCurve.ObstacleClearance);
            }),
            new PointF2D(span, 0),
        ].filter(point => point.x >= 0 && point.x <= span && point.y >= 0)
            .sort((a, b) => a.x - b.x);
        // the upper hull (largest v), left to right
        const hull: PointF2D[] = [];
        for (const point of frame) {
            while (hull.length >= 2) {
                const a: PointF2D = hull[hull.length - 2];
                const b: PointF2D = hull[hull.length - 1];
                const cross: number = (b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x);
                if (cross >= 0) {
                    hull.pop();
                } else {
                    break;
                }
            }
            hull.push(point);
        }
        const corners: PointF2D[] = CrossStaffCurve.simplify(hull, 0.25)
            .map(p => upright
                ? new PointF2D(p0.x + p.x, p0.y + dy / dx * p.x + side * p.y)
                : new PointF2D(p0.x + p.x * ex.x + p.y * n.x, p0.y + p.x * ex.y + p.y * n.y));
        corners[0] = p0;
        corners[corners.length - 1] = p3;
        const result: Segment[] = [];
        for (let i: number = 0; i + 1 < corners.length; i++) {
            const before: PointF2D = corners[Math.max(0, i - 1)];
            const a: PointF2D = corners[i];
            const b: PointF2D = corners[i + 1];
            const after: PointF2D = corners[Math.min(corners.length - 1, i + 2)];
            // (the control points kept within the segment's x: a corner close to an end after a long chord turned the curve
            //   back past the end - Bowen, Viola Sonata No. 2 m142 in the app, the slur from the left hand curled back to the
            //   right hand's A5 stem end from 3.5 right of it. As in osmd-dart.)
            const lo: number = Math.min(a.x, b.x);
            const hi: number = Math.max(a.x, b.x);
            const clampX: (x: number) => number = x => Math.min(hi, Math.max(lo, x));
            result.push([
                a,
                new PointF2D(clampX(a.x + (b.x - before.x) / 6), a.y + (b.y - before.y) / 6),
                new PointF2D(clampX(b.x - (after.x - a.x) / 6), b.y - (after.y - a.y) / 6),
                b,
            ]);
        }
        return result;
    }

    /** The line without the corners closer than tolerance to the line between their neighbours (Douglas-Peucker). */
    private static simplify(line: PointF2D[], tolerance: number): PointF2D[] {
        if (line.length <= 2) {
            return line;
        }
        const a: PointF2D = line[0];
        const b: PointF2D = line[line.length - 1];
        const length: number = Math.max(1e-9, CrossStaffCurve.distance(a, b));
        let farthest: number = 0;
        let distance: number = 0;
        for (let i: number = 1; i + 1 < line.length; i++) {
            const p: PointF2D = line[i];
            const d: number = Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / length;
            if (d > distance) {
                distance = d;
                farthest = i;
            }
        }
        if (distance <= tolerance) {
            return [a, b];
        }
        const left: PointF2D[] = CrossStaffCurve.simplify(line.slice(0, farthest + 1), tolerance);
        const right: PointF2D[] = CrossStaffCurve.simplify(line.slice(farthest), tolerance);
        return [...left, ...right.slice(1)];
    }

    /** The height of hullCurve()'s highest corner over the line from p0 to p3: the highest obstacle (with its
     *  clearance), or the least bow. */
    private static hullHeight(rules: EngravingRules, p0: PointF2D, p3: PointF2D, points: PointF2D[], below: boolean,
                              bowCap: number = Number.POSITIVE_INFINITY, upright: boolean = false): number {
        const n: PointF2D = CrossStaffCurve.normal(p0, p3, below);
        let height: number = 0.75 * CrossStaffCurve.bow(rules, p0, p3, bowCap);
        for (const point of points) {
            height = Math.max(height, CrossStaffCurve.beyond(p0, p3, n, point, below, upright) + CrossStaffCurve.ObstacleClearance);
        }
        return height;
    }

    /** How far the point lies beyond the line from p0 to p3 on the curve's side (n: its normal): square to the line,
     *  or, upright, vertically. */
    private static beyond(p0: PointF2D, p3: PointF2D, n: PointF2D, point: PointF2D, below: boolean, upright: boolean): number {
        if (upright) {
            return (below ? 1 : -1) * (point.y - p0.y - (p3.y - p0.y) / (p3.x - p0.x) * (point.x - p0.x));
        }
        return (point.x - p0.x) * n.x + (point.y - p0.y) * n.y;
    }

    /** The slur's bow (EngravingRules.SlurCrossStaff*), at most cap (bowCap(); a fifth of a space at least). */
    private static bow(rules: EngravingRules, p0: PointF2D, p3: PointF2D, cap: number = Number.POSITIVE_INFINITY): number {
        return Math.max(0.2, Math.min(cap, Math.min(rules.SlurCrossStaffMaxBow,
                                                    Math.max(rules.SlurCrossStaffMinBow,
                                                             CrossStaffCurve.distance(p0, p3) * rules.SlurCrossStaffBowFactor))));
    }

    private static distance(a: PointF2D, b: PointF2D): number {
        return Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y));
    }

    /** How far the curve reaches from the line between p0 and p3. */
    private static reach(curve: Segment[], p0: PointF2D, p3: PointF2D, below: boolean): number {
        const n: PointF2D = CrossStaffCurve.normal(p0, p3, below);
        let reach: number = 0;
        for (const point of CrossStaffCurve.sampleOf(curve, 16)) {
            reach = Math.max(reach, (point.x - p0.x) * n.x + (point.y - p0.y) * n.y);
        }
        return reach;
    }

    /** How far the curve goes past the ends across: left of the left one or right of the right one. */
    private static overhang(curve: Segment[], p0: PointF2D, p3: PointF2D): number {
        const left: number = Math.min(p0.x, p3.x);
        const right: number = Math.max(p0.x, p3.x);
        let overhang: number = 0;
        for (const point of CrossStaffCurve.sampleOf(curve, 32)) {
            overhang = Math.max(overhang, left - point.x, point.x - right);
        }
        return overhang;
    }

    /** The obstacles closer than MinClearance to the curve or past it (on its side of the line from its start to its
     *  end, outside the curve), away from its ends (an obstacle next to an end, its own notehead or stem, is reached). */
    private static uncleared(curve: Segment[], points: PointF2D[], below: boolean, upright: boolean = false): number {
        const samples: PointF2D[] = CrossStaffCurve.sampleOf(curve, 32);
        const p0: PointF2D = samples[0];
        const p3: PointF2D = samples[samples.length - 1];
        const length: number = upright ? p3.x - p0.x : CrossStaffCurve.distance(p0, p3);
        const n: PointF2D = CrossStaffCurve.normal(p0, p3, below);
        let count: number = 0;
        for (const point of points) {
            const along: number = upright
                ? point.x - p0.x
                : ((point.x - p0.x) * (p3.x - p0.x) + (point.y - p0.y) * (p3.y - p0.y)) / Math.max(1e-9, length);
            if (along < 0.75 || along > length - 0.75) {
                continue;
            }
            const beyondLine: boolean = CrossStaffCurve.beyond(p0, p3, n, point, below, upright) > 0;
            if (beyondLine && !CrossStaffCurve.inside(samples, point) ||
                CrossStaffCurve.distanceToPolyline(samples, point) < CrossStaffCurve.MinClearance) {
                count++;
            }
        }
        return count;
    }

    /** Whether the point is inside the polygon (closed by its ends). */
    private static inside(polygon: PointF2D[], point: PointF2D): boolean {
        let inside: boolean = false;
        for (let i: number = 0, j: number = polygon.length - 1; i < polygon.length; j = i++) {
            const a: PointF2D = polygon[i];
            const b: PointF2D = polygon[j];
            if ((a.y > point.y) !== (b.y > point.y) && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) {
                inside = !inside;
            }
        }
        return inside;
    }

    private static distanceToPolyline(line: PointF2D[], point: PointF2D): number {
        let best: number = Number.POSITIVE_INFINITY;
        for (let i: number = 0; i + 1 < line.length; i++) {
            const a: PointF2D = line[i];
            const b: PointF2D = line[i + 1];
            const dx: number = b.x - a.x;
            const dy: number = b.y - a.y;
            const squared: number = dx * dx + dy * dy;
            const t: number = squared < 1e-12 ? 0 : Math.min(1, Math.max(0, ((point.x - a.x) * dx + (point.y - a.y) * dy) / squared));
            best = Math.min(best, CrossStaffCurve.distance(point, new PointF2D(a.x + t * dx, a.y + t * dy)));
        }
        return best;
    }

    private static cubic(s: Segment, t: number): PointF2D {
        const mt: number = 1 - t;
        const a: number = mt * mt * mt;
        const b: number = 3 * mt * mt * t;
        const c: number = 3 * mt * t * t;
        const d: number = t * t * t;
        return new PointF2D(a * s[0].x + b * s[1].x + c * s[2].x + d * s[3].x, a * s[0].y + b * s[1].y + c * s[2].y + d * s[3].y);
    }

    private static sampleOf(curve: Segment[], perSegment: number): PointF2D[] {
        const result: PointF2D[] = [];
        for (let i: number = 0; i < curve.length; i++) {
            for (let k: number = i === 0 ? 0 : 1; k <= perSegment; k++) {
                result.push(CrossStaffCurve.cubic(curve[i], k / perSegment));
            }
        }
        return result;
    }

    /** The unit normal of the line from end to end towards the curve's arch. */
    public outerNormal(): PointF2D {
        return CrossStaffCurve.normal(this.startPoint, this.endPoint, this.placement === PlacementEnum.Below);
    }

    /** Points along the curve, perSegment steps on each segment. */
    public sample(perSegment: number = 24): PointF2D[] {
        return CrossStaffCurve.sampleOf(this.segments, perSegment);
    }

    /** The curve's outline to fill, in its frame: out by up to thickness on its outer side (a slur's 0.3 at its
     *  control points, as VexFlowMusicSheetDrawer.drawSlur(); a tie's 0.27, VexFlow's StaveTie), tapering to 0.05 at
     *  its ends. */
    public outline(thickness: number): PointF2D[] {
        const centre: PointF2D[] = this.sample(this.segments.length <= 2 ? 48 : Math.max(8, Math.floor(48 / this.segments.length)));
        const total: number[] = [0];
        for (let i: number = 1; i < centre.length; i++) {
            total.push(total[total.length - 1] + CrossStaffCurve.distance(centre[i - 1], centre[i]));
        }
        const length: number = Math.max(1e-9, total[total.length - 1]);
        const n: PointF2D = this.outerNormal();
        const outer: PointF2D[] = [];
        for (let i: number = 0; i < centre.length; i++) {
            const a: PointF2D = centre[Math.max(0, i - 1)];
            const b: PointF2D = centre[Math.min(centre.length - 1, i + 1)];
            const dx: number = b.x - a.x;
            const dy: number = b.y - a.y;
            const d: number = Math.max(1e-9, Math.sqrt(dx * dx + dy * dy));
            let nx: number = -dy / d;
            let ny: number = dx / d;
            if (nx * n.x + ny * n.y < 0) {
                nx = -nx;
                ny = -ny;
            }
            const s: number = total[i] / length;
            const w: number = 0.05 + (0.75 * thickness - 0.05) * Math.sin(Math.PI * s);
            outer.push(new PointF2D(centre[i].x + nx * w, centre[i].y + ny * w));
        }
        return [...centre, ...outer.reverse()];
    }

    /** Clearance of a wedge moved beyond a slur's curve between staves, in staff spaces (see wedgeMove()). */
    public static readonly wedgeClearance: number = 0.5;
    /** The least room between such a wedge and the notes of the staff it is moved towards, in staff spaces. */
    public static readonly wedgeStaffClearance: number = 0.3;

    /**
     * The vertical move of a wedge (its lines' box left to right, top to bottom) beyond the curves (sampled, in its frame,
     * its staff's top line at staffTop) that pass through it or within wedgeClearance of it: under them for a wedge below
     * its staff, over them else; 0 when none does. A wedge between a curve and its staff, or beside the curves, stays; so
     * does a wedge near the curve's end on the other staff (otherEnd()), where the curve follows more than wedgeFollowMax
     * of that staff's move (follow()): it goes through the wedge into that staff, no place beyond it is between the staves
     * (Enescu, Konzertstück, piano m151; Schumann, Op. 70, piano m35: a slur from the left hand's note at the wedge's
     * start up to the right hand; moved, the wedge was still crossed, on the left hand's notes, or the staves went far
     * apart for it). Bowen m142's crescendo is a third of the way from the curve's end on its staff to its other end at
     * most. Nor does a wedge under its staff move for a curve bowing down that ends on that staff, right of it (over its staff for one
     * bowing up): that slur goes around the wedge (calculate()); moved, the wedge pushed the staves far apart and was still
     * crossed (Elgar, Salut d'amour, piano m80). As in osmd-dart.
     */
    public static wedgeMove(curves: PointF2D[][], left: number, right: number, top: number, bottom: number,
                            below: boolean, staffTop: number = 0, staffHeight: number = 4): number {
        let move: number = 0;
        for (const curve of curves) {
            const inRange: number[] = CrossStaffCurve.heightsWithin(curve, left, right);
            if (inRange.length === 0) {
                continue;
            }
            const other: PointF2D = CrossStaffCurve.otherEnd(curve, staffTop, staffHeight);
            if (!other) {
                continue;
            }
            const anchored: PointF2D = other === curve[0] ? curve[curve.length - 1] : curve[0];
            if (left > Math.min(other.x, anchored.x) && right < Math.max(other.x, anchored.x) &&
                CrossStaffCurve.bowsDown(curve) === below) {
                continue;
            }
            if (CrossStaffCurve.follow(anchored, other, left) > CrossStaffCurve.wedgeFollowMax ||
                CrossStaffCurve.follow(anchored, other, right) > CrossStaffCurve.wedgeFollowMax) {
                continue;
            }
            const clearance: number = CrossStaffCurve.wedgeClearance;
            if (!inRange.some(y => y > top + move - clearance && y < bottom + move + clearance)) {
                continue;
            }
            move = below
                ? Math.max(move, Math.max(...inRange) + clearance - top)
                : Math.min(move, Math.min(...inRange) - clearance - bottom);
        }
        return move;
    }

    /** Whether the sampled curve bows down from the line between its ends. */
    private static bowsDown(curve: PointF2D[]): boolean {
        const a: PointF2D = curve[0];
        const b: PointF2D = curve[curve.length - 1];
        const n: PointF2D = CrossStaffCurve.normal(a, b, true);
        return curve.reduce((sum, p) => sum + (p.x - a.x) * n.x + (p.y - a.y) * n.y, 0) > 0;
    }

    /** How much of the other staff's move the curve from anchored (its end on the wedge's staff) to other follows at x:
     *  the fraction of the way from anchored to other (1 beyond other). */
    private static follow(anchored: PointF2D, other: PointF2D, x: number): number {
        const span: number = Math.abs(other.x - anchored.x);
        if (span < 1e-9) {
            return 1;
        }
        return Math.min(1, Math.abs(x - anchored.x) / span);
    }

    /** The end of the sampled curve farther from the staff whose top line is at staffTop (staffHeight high): its end on
     *  the other staff. */
    private static otherEnd(curve: PointF2D[], staffTop: number, staffHeight: number): PointF2D | undefined {
        if (curve.length < 2) {
            return undefined;
        }
        const off: (y: number) => number = y => {
            const rel: number = y - staffTop;
            return rel < 0 ? -rel : rel > staffHeight ? rel - staffHeight : 0;
        };
        return off(curve[0].y) <= off(curve[curve.length - 1].y) ? curve[curve.length - 1] : curve[0];
    }

    /** The heights (y) of the sampled curve from left to right: its samples there and, interpolated, where it crosses
     *  left and right (a wedge's tip between two samples: Bowen m142 on the web at 1400, the curve 0.5 lower there than
     *  at the next sample). */
    private static heightsWithin(curve: PointF2D[], left: number, right: number): number[] {
        const heights: number[] = [];
        for (let i: number = 0; i < curve.length; i++) {
            const point: PointF2D = curve[i];
            if (point.x >= left && point.x <= right) {
                heights.push(point.y);
            }
            const next: PointF2D = curve[i + 1];
            if (!next || next.x === point.x) {
                continue;
            }
            for (const x of [left, right]) {
                if ((point.x - x) * (next.x - x) < 0) {
                    heights.push(point.y + (next.y - point.y) * (x - point.x) / (next.x - point.x));
                }
            }
        }
        return heights;
    }

    /** The most of the other staff's move a curve point over (under) a wedge may follow for the wedge to go beyond the
     *  curve (wedgeMove(), wedgeLayoutMove()). */
    public static readonly wedgeFollowMax: number = 0.7;

    /**
     * wedgeMove() for the layout, with the curves calculated with the staves' preliminary distance and relative to the
     * wedge's staff line (staffHeight high): the staves move apart by about the wedge's move, and the curve's end on the
     * other staff moves with it, its points by their fraction of the way from the end on the wedge's staff to the other
     * end (follow()): the move is each point's need over the fraction it doesn't follow (Bowen, Viola Sonata No. 2 m142 on
     * the web: the crescendo moved 2.3 under the curve as calculated, the curve as drawn 1.1 lower, on the crescendo, with
     * no room under it). As in osmd-dart.
     */
    public static wedgeLayoutMove(curves: PointF2D[][], left: number, right: number, top: number, bottom: number,
                                  below: boolean, staffHeight: number): number {
        let move: number = 0;
        const clearance: number = CrossStaffCurve.wedgeClearance;
        for (const curve of curves) {
            if (CrossStaffCurve.wedgeMove([curve], left, right, top, bottom, below, 0, staffHeight) === 0) {
                continue;
            }
            const other: PointF2D = CrossStaffCurve.otherEnd(curve, 0, staffHeight);
            const anchored: PointF2D = other === curve[0] ? curve[curve.length - 1] : curve[0];
            for (const point of curve) {
                if (point.x < left || point.x > right) {
                    continue;
                }
                const follow: number = CrossStaffCurve.follow(anchored, other, point.x);
                const need: number = below ? point.y + clearance - top : point.y - clearance - bottom;
                if (below ? need > 0 : need < 0) {
                    const total: number = need / (1 - follow);
                    move = below ? Math.max(move, total) : Math.min(move, total);
                }
            }
        }
        return move;
    }

    /** Reserves the curve, calculated in the layout frame, in the sky line of its upper staff where it runs over that
     *  staff and in the bottom line of its lower staff where it runs under it: a curve between the staves is left out
     *  (the staves' distance is not known yet, and the beams between them reserve their place,
     *  CrossStaffBeam.reservedStemLength()). */
    public reserveOuterSides(rules: EngravingRules, geometry: CrossStaffCurveLayoutGeometry): void {
        const startLine: StaffLine = this.startLine;
        const endLine: StaffLine = this.startLine === this.endLine ? this.innerLine : this.endLine;
        if (!startLine || !endLine || this.segments.length === 0) {
            return;
        }
        const upper: StaffLine = geometry.origin(startLine).y < geometry.origin(endLine).y ? startLine : endLine;
        const lower: StaffLine = upper === startLine ? endLine : startLine;
        const upperOrigin: PointF2D = geometry.origin(upper);
        const lowerOrigin: PointF2D = geometry.origin(lower);
        const sampling: number = rules.SamplingUnit;
        const width: number = Math.abs(this.endPoint.x - this.startPoint.x);
        const steps: number = Math.max(16, Math.ceil(width * sampling * 2 / this.segments.length));
        const skyLine: number[] = upper.SkyLine;
        const bottomLine: number[] = lower.BottomLine;
        for (const point of this.sample(steps)) {
            const ui: number = Math.floor((point.x - upperOrigin.x) * sampling);
            if (ui >= 0 && ui < skyLine.length) {
                skyLine[ui] = Math.min(skyLine[ui], point.y - upperOrigin.y);
            }
            const li: number = Math.floor((point.x - lowerOrigin.x) * sampling);
            if (li >= 0 && li < bottomLine.length) {
                bottomLine[li] = Math.max(bottomLine[li], point.y - lowerOrigin.y);
            }
        }
    }
}
