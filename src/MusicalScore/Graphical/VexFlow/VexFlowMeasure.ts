import Vex from "vexflow";
import VF = Vex.Flow;
import {GraphicalMeasure} from "../GraphicalMeasure";
import {VexFlowBeatRepeat} from "./VexFlowBeatRepeat";
import {VexFlowMeasureRepeat} from "./VexFlowMeasureRepeat";
import {BarlineFermata, MiddleBarline, SourceMeasure} from "../../VoiceData/SourceMeasure";
import {Staff} from "../../VoiceData/Staff";
import {StaffLine} from "../StaffLine";
import {GraphicalSlur} from "../GraphicalSlur";
import {SystemLinesEnum} from "../SystemLinesEnum";
import {ClefInstruction, ClefEnum} from "../../VoiceData/Instructions/ClefInstruction";
import {KeyInstruction} from "../../VoiceData/Instructions/KeyInstruction";
import {RhythmInstruction} from "../../VoiceData/Instructions/RhythmInstruction";
import {VexFlowConverter} from "./VexFlowConverter";
import {VexFlowTimeSignatureParenthesis} from "./VexFlowTimeSignatureParenthesis";
import {VexFlowStaffEntry} from "./VexFlowStaffEntry";
import {VexFlowKeySignatureNote} from "./VexFlowKeySignatureNote";
import {Beam} from "../../VoiceData/Beam";
import {GraphicalNote} from "../GraphicalNote";
import {GraphicalStaffEntry} from "../GraphicalStaffEntry";
import StaveNote = VF.StaveNote;
import StemmableNote = VF.StemmableNote;
import NoteSubGroup = VF.NoteSubGroup;
import { log } from "../../../Common/Logging";
import {unitInPixels, VexFlowMusicSheetDrawer} from "./VexFlowMusicSheetDrawer";
import {PointF2D} from "../../../Common/DataObjects/PointF2D";
import {Tuplet} from "../../VoiceData/Tuplet";
import { Slur } from "../../VoiceData/Expressions/ContinuousExpressions/Slur";
import {RepetitionInstructionEnum, RepetitionInstruction, AlignmentType} from "../../VoiceData/Instructions/RepetitionInstruction";
import {SystemLinePosition} from "../SystemLinePosition";
import {ArticulationEnum, StemDirectionType, VoiceEntry} from "../../VoiceData/VoiceEntry";
import {GraphicalVoiceEntry} from "../GraphicalVoiceEntry";
import {VexFlowVoiceEntry} from "./VexFlowVoiceEntry";
import {Fraction} from "../../../Common/DataObjects/Fraction";
import {Voice} from "../../VoiceData/Voice";
import {EngravingRules} from "../EngravingRules";
import {OrnamentContainer} from "../../VoiceData/OrnamentContainer";
import {TechnicalInstruction, TechnicalInstructionType} from "../../VoiceData/Instructions/TechnicalInstruction";
import {PlacementEnum} from "../../VoiceData/Expressions/AbstractExpression";
import {VexFlowGraphicalNote} from "./VexFlowGraphicalNote";
import {AutoBeamOptions} from "../../../OpenSheetMusicDisplay/OSMDOptions";
import {SkyBottomLineCalculator} from "../SkyBottomLineCalculator";
import { NoteType } from "../../VoiceData/NoteType";
import { Arpeggio } from "../../VoiceData/Arpeggio";
import { GraphicalTie } from "../GraphicalTie";
import { Note, TremoloBetweenNotes } from "../../VoiceData/Note";
import { Tie } from "../../VoiceData/Tie";
import { TabNote } from "../../VoiceData/TabNote";
import { clearPositionedRestsOfArticulations, placeRestsAmongVoices, undoRestsAmongVoices } from "./RestsAmongVoices";
import { CrossStaffBeam } from "./CrossStaffBeam";
import { keepCueBeamsOffOtherVoices, restLineBeyondCueBeam } from "./CueBeamClearance";
import { VexFlowCrossMeasureBeam } from "./VexFlowCrossMeasureBeam";
import { TupletNumberMove, TupletNumberPlacement } from "./TupletNumberPlacement";
import { CrossStaffChord } from "./CrossStaffChord";
import { CrossStaffCurve } from "./CrossStaffCurve";
import { ClearanceBox, CrossStaffExpressionClearance } from "./CrossStaffExpressionClearance";
import { VexFlowInstantaneousDynamicExpression } from "./VexFlowInstantaneousDynamicExpression";
import { InstantaneousDynamicExpression } from "../../VoiceData/Expressions/InstantaneousDynamicExpression";
import { BoundingBox } from "../BoundingBox";
import { CollectionUtil } from "../../../Util/CollectionUtil";

// type StemmableNote = VF.StemmableNote;

/** A format of the voices of a vertical measure (see VexFlowMeasure.format()). */
export interface IVerticalMeasureFormat {
    /** The format function, shared by the measures of the vertical measure (see VexFlowMeasure.formatVoices). */
    formatVoices: (width: number, parent: VexFlowMeasure) => void;
    /** The width the voices were justified to, in pixels. */
    justifyWidth: number;
}

/** A fermata a measure drew on its ending barline at its staff (see VexFlowMeasure.drawnBarlineFermatas). */
export interface DrawnBarlineFermata {
    /** Which fermata of SourceMeasure.endingBarlineFermatas it is. */
    fermata: BarlineFermata;
    /** The SVG element it was drawn as (class osmd-barline-fermata), undefined with the canvas backend. */
    SVGElement: SVGElement;
    /** Where it was drawn: the box of its outline in pixels, like a VexFlow articulation's drawnInk. */
    ink: { left: number, top: number, right: number, bottom: number };
}

/** A barline inside a measure at its staff (see VexFlowMeasure.inStaffBarlines). */
interface InStaffBarline {
    timestamp: Fraction;
    vfNote: VF.BarNote;
    attachedToNote: boolean;
}

export class VexFlowMeasure extends GraphicalMeasure {
    private vfInStaffBarlines: InStaffBarline[];
    /** Capability markers used by consumers to avoid reinstalling obsolete runtime patches. */
    public static readonly HasMeasureLocalCorrectNotePositions: boolean = true;
    public static readonly HasIntrinsicTickCorrection: boolean = true;

    constructor(staff: Staff, sourceMeasure?: SourceMeasure, staffLine?: StaffLine) {
        super(staff, sourceMeasure, staffLine);
        this.minimumStaffEntriesWidth = -1;

        /*
         * There is no case in which `staffLine === undefined && sourceMeasure === undefined` holds.
         * Hence, it is not necessary to specify an `else` case.
         * One can verify this through a usage search for this constructor.
         */
        if (staffLine) {
            this.rules = staffLine.ParentMusicSystem.rules;
        } else if (sourceMeasure) {
            this.rules = sourceMeasure.Rules;
        } else {
            this.rules = new EngravingRules();
        }

        this.resetLayout();
    }

    /** octaveOffset according to active clef */
    public octaveOffset: number = 3;
    /** The VexFlow Voices in the measure */
    public vfVoices: { [voiceID: number]: VF.Voice } = {};
    /** Call this function (if present) to x-format all the voices in the measure */
    public formatVoices?: (width: number, parent: VexFlowMeasure) => void;
    /** The VexFlow Ties in the measure */
    public vfTies: VF.StaveTie[] = [];
    /** True while SkyBottomLineCalculator draws this measure to measure its skyline and bottom line (not real ink). */
    public drawingForSkyline: boolean = false;
    /** The fermatas drawn on this measure's ending barline at this staff (drawBarlineFermatas()) the last time the measure
     *  was drawn on the page, each with the element and the box it was drawn as. Empty until then. */
    public drawnBarlineFermatas: DrawnBarlineFermata[] = [];
    /** Where the fermatas of SourceMeasure.directionFermatas are drawn at this staff, in pixels from the stave's left end and top
     *  line (VexFlowMusicSheetCalculator.calculateDirectionFermatas()). */
    public directionFermatas: { x: number, y: number, inverted: boolean }[] = [];
    /** The repetition instructions given as words or symbols (coda, dal segno..) */
    public vfRepetitionWords: VF.Repetition[] = [];
    /** Whether a metronome mark is drawn on this staff measure (they are drawn on the first visible staff). */
    public hasMetronomeMark: boolean = false;
    /** The VexFlow Stave (= one measure in a staffline) */
    protected stave!: VF.Stave;
    /** The padding before an interchangeable time signature, and before the main one after a parenthesized interchangeable
     * one (px; a time signature's default is 15): the pair stays close, as printed. */
    public static InterchangeableTimeSignaturePadding: number = 5;
    /** The padding between a time signature parenthesis and the time signature in it (px). */
    public static TimeSignatureParenthesisPadding: number = 1;
    /** The time signature at the begin of the measure and its interchangeable one (see addRhythmAtBegin), with their
     * specs ("3/4"), for VexFlowMeasure.alignTimeSignaturesUnderInterchangeable. */
    public mainTimeSignature: VF.TimeSignature;
    public mainTimeSignatureSpec: string;
    public interchangeableTimeSignature: VF.TimeSignature;
    public interchangeableTimeSignatureSpec: string;
    /** VexFlow StaveConnectors (vertical lines) */
    protected connectors: VF.StaveConnector[] = [];

    /** The StaveConnectors (vertical lines) drawn with this measure, from the stave of a measure above down to this one (lineTo()). */
    public get Connectors(): VF.StaveConnector[] {
        return this.connectors;
    }

    public set Connectors(value: VF.StaveConnector[]) {
        this.connectors = value;
    }
    /** Intermediate object to construct beams */
    private beams: { [voiceID: number]: [Beam, VexFlowVoiceEntry[]] [] } = {};
    /** Beams created by (optional) autoBeam function. */
    private autoVfBeams: VF.Beam[] = [];
    /** Beams of tuplet notes created by (optional) autoBeam function. */
    private autoTupletVfBeams: VF.Beam[] = [];
    /** VexFlow Beams */
    private vfbeams: { [voiceID: number]: VF.Beam[] } = {};
    /** The beams over the notes of this measure and of the measures of the part's other staves (CrossStaffBeam): built
     *  by the measure of the beam's lowest staff, listed in every measure of its notes, formatted and drawn by the drawer
     *  (VexFlowMusicSheetDrawer), not by draw(). */
    public crossStaffBeams: CrossStaffBeam[] = [];
    private ownedCrossStaffBeams: CrossStaffBeam[] = [];
    /** The slurs and ties from a note of this measure, or of a measure between, to a note on another staff of the part
     *  in the same system (CrossStaffCurve): listed in every measure they span on both staves, calculated and drawn by
     *  the drawer. Built by the tie and slur layout (VexFlowMusicSheetCalculator). */
    public crossStaffCurves: CrossStaffCurve[] = [];
    /** Intermediate object to construct tuplets */
    protected tuplets: { [voiceID: number]: [Tuplet, VexFlowVoiceEntry[]][] } = {};
    /** The measures of this column that draw tuplets of this measure's notes crossing the staves (see crossStaffTupletOwner()). */
    private crossStaffTupletOwners: VexFlowMeasure[] = [];
    /** [voiceID, index in tuplets[voiceID]] of the tuplets crossing the staves whose VexFlow tuplet is still to be made. */
    private incompleteCrossStaffTuplets: [number, number][] = [];
    /** VexFlow Tuplets */
    private vftuplets: { [voiceID: number]: VF.Tuplet[] } = {};
    // The engraving rules of OSMD.
    public rules: EngravingRules;

    /** Repeat unit drawn in place of this measure's note content, if any. */
    public MeasureRepeat: VexFlowMeasureRepeat;

    public get NotesAreAbbreviated(): boolean {
        return this.MeasureRepeat !== undefined;
    }

    // Sets the absolute coordinates of the VFStave on the canvas
    public setAbsoluteCoordinates(x: number, y: number): void {
        this.stave.setX(x).setY(y);
    }

    /**
     * Reset all the geometric values and parameters of this measure and put it in an initialized state.
     * This is needed to evaluate a measure a second time by system builder.
     */
    public resetLayout(): void {
        // Take into account some space for the begin and end lines of the stave
        // Will be changed when repetitions will be implemented
        //this.beginInstructionsWidth = 20 / UnitInPixels;
        //this.endInstructionsWidth = 20 / UnitInPixels;

        // TODO save beginning and end bar type, set these again after new stave.

        this.stave = new VF.Stave(0, 0, 0, {
            fill_style: this.rules.StaffLineColor,
            space_above_staff_ln: 0,
            space_below_staff_ln: 0
        });
        if (this.InitiallyActiveClef) {
            (this.stave as any).clef = VexFlowConverter.Clef(this.InitiallyActiveClef).type;
            // Vexflow sets stave.clef to treble by default. It needs this info e.g. for key signature accidentals on new key sig
        }
        this.firstNoteRoom = 0; // the music system builder reserves it again (reserveFirstNoteRoom())
        (this.stave as any).MeasureNumber = this.MeasureNumber; // for debug info. vexflow automatically uses stave.measure for rendering measure numbers
        // also see VexFlowMusicSheetDrawer.drawSheet() for some other vexflow default value settings (like default font scale)
        this.hasMetronomeMark = false;
        this.vfRepetitionWords = []; // the modifiers were discarded with the old stave above, so don't keep stale entries
        this.mainTimeSignature = undefined;
        this.mainTimeSignatureSpec = undefined;
        this.interchangeableTimeSignature = undefined;
        this.interchangeableTimeSignatureSpec = undefined;

        if (this.ParentStaff) {
            this.setLineNumber(this.ParentStaff.StafflineCount);
        }
        // constructor sets beginning and end bar type to standard

        this.stave.setBegBarType(VF.Barline.type.NONE); // technically not correct, but we'd need to set the next measure's beginning bar type
        if (this.hasNoStaffLines || this.parentSourceMeasure?.endingBarStyleEnum === SystemLinesEnum.None &&
            // (not the first measure's None for a multiple rest measure, which ends with a barline, see MusicSystemBuilder.getMeasureEndLine())
            !(this.rules.RenderMultipleRestMeasures && this.parentSourceMeasure.multipleRestMeasures > 1)) {
            // fix for vexflow ignoring ending barline style after new stave, apparently
            this.stave.setEndBarType(VF.Barline.type.NONE);
        }
        // the correct bar types seem to be set later

        this.updateInstructionWidth();
    }

    /** A staff without lines (<staff-lines>0) has no barlines either: there is nothing for them to divide. They were drawn as
     *  ticks one space high at the end of the measure (from the staff's first line up to its "line -1"). */
    private get hasNoStaffLines(): boolean {
        return this.ParentStaff?.StafflineCount === 0;
    }

    public showAccidentalsAtSystemStart(atSystemStart: boolean): void {
        if (atSystemStart === this.ShowsAccidentalsAtSystemStart) {
            return;
        }
        super.showAccidentalsAtSystemStart(atSystemStart);
        const staffEntries: Set<GraphicalStaffEntry> = new Set<GraphicalStaffEntry>();
        for (const accidental of this.AccidentalsAtSystemStart) {
            (accidental.note as VexFlowGraphicalNote).replaceAccidental(atSystemStart ? accidental.atSystemStart : accidental.inSystem);
            staffEntries.add(accidental.note.parentVoiceEntry.parentStaffEntry);
        }
        staffEntries.forEach(staffEntry => VexFlowConverter.renewAccidentals(staffEntry));
    }

    public clean(): void {
        this.vfTies.length = 0;
        this.connectors = [];
        // Clean up instructions
        this.resetLayout();
    }

    /**
     * returns the x-width (in units) of a given measure line {SystemLinesEnum}.
     * @param line
     * @returns the x-width in osmd units
     */
    public getLineWidth(line: SystemLinesEnum): number {
        switch (line) {
            // return 0 for the normal lines, as the line width will be considered at the updateInstructionWidth() method using the stavemodifiers.
            // case SystemLinesEnum.SingleThin:
            //     return 5.0 / unitInPixels;
            // case SystemLinesEnum.DoubleThin:
            //     return 5.0 / unitInPixels;
            //     case SystemLinesEnum.ThinBold:
            //     return 5.0 / unitInPixels;
            // but just add a little extra space for repetitions (cosmetics):
            case SystemLinesEnum.BoldThinDots:
            case SystemLinesEnum.DotsThinBold:
                return 10.0 / unitInPixels;
            case SystemLinesEnum.DotsBoldBoldDots: // :||: = repeat ends, another repeat starts in next measure
                return 10.0 / unitInPixels + this.rules.RepeatEndStartPadding;
            default:
                return 0;
        }
    }

    /**
     * adds the given clef to the begin of the measure.
     * This has to update/increase BeginInstructionsWidth.
     * @param clef
     */
    public addClefAtBegin(clef: ClefInstruction): void {
        if (!this.rules.RenderClefsAtBeginningOfStaffline) {
            return;
        }
        this.octaveOffset = clef.OctaveOffset;
        if (clef.ClefType === ClefEnum.TAB) {
            this.stave.addClef("tab", undefined, undefined, undefined);
        } else {
        const vfclef: { type: string, size: string, annotation: string } = VexFlowConverter.Clef(clef, "default");
        this.stave.addClef(vfclef.type, vfclef.size, vfclef.annotation, VF.StaveModifier.Position.BEGIN);
        }
        this.updateInstructionWidth();
    }

    /**
     * Sets the number of stafflines that are rendered, so that they are centered properly
     * @param lineNumber
     */
    public setLineNumber(lineNumber: number): void {
        if (lineNumber !== 5) {
            if (lineNumber === 0) {
                this.stave.setNumLines(0);
                this.stave.getBottomLineY = function(): number {
                    return this.getYForLine(this.options.num_lines);
                };
            } else if (lineNumber === 1) {
                // VF.Stave.setNumLines hides all but the top line.
                // this is better
                this.stave.options.line_config = [
                    { visible: false },
                    { visible: false },
                    { visible: true }, // show middle
                    { visible: false },
                    { visible: false },
                ];
                //quick fix to see if this matters for calculation. Doesn't seem to
                this.stave.getBottomLineY = function(): number {
                    return this.getYForLine(2);
                };
                //lines (which isn't this case here)
                //this.stave.options.num_lines = parseInt(lines, 10);
            } else if (lineNumber === 2) {
                this.stave.options.line_config = [
                    { visible: false },
                    { visible: false },
                    { visible: true }, // show middle
                    { visible: true },
                    { visible: false },
                ];
                this.stave.getBottomLineY = function(): number {
                    return this.getYForLine(3);
                };
            } else if (lineNumber === 3) {
                this.stave.options.line_config = [
                    { visible: false },
                    { visible: true },
                    { visible: true }, // show middle
                    { visible: true },
                    { visible: false },
                ];
                this.stave.getBottomLineY = function(): number {
                    return this.getYForLine(2);
                };
            } else {
                this.stave.setNumLines(lineNumber);
                this.stave.getBottomLineY = function(): number {
                    return this.getYForLine(this.options.num_lines);
                };
            }
        }
    }

    /**
     * adds the given key to the begin of the measure.
     * This has to update/increase BeginInstructionsWidth.
     * @param currentKey the new valid key.
     * @param previousKey the old cancelled key. Needed to show which accidentals are not valid any more.
     * @param currentClef the valid clef. Needed to put the accidentals on the right y-positions.
     */
    public addKeyAtBegin(currentKey: KeyInstruction, previousKey: KeyInstruction, currentClef: ClefInstruction): void {
        if (!this.rules.RenderKeySignatures || !this.ShowKeySignature) {
            return;
        }
        if (this.isTabMeasure && !this.rules.TabKeySignatureRendered && !this.rules.TabKeySignatureSpacingAdded) {
            return;
            // This will ignore key signatures completely, so for non-tab-only scores, vertical x-alignment will be prevented.
            //   If we want to x-align the startX / note startX, just not rendering the modifier is not enough.
            //   For tab-only scores, this is more compact though.
        }
        if (this.parentSourceMeasure?.isReducedToMultiRest && !this.rules.MultipleRestMeasureAddKeySignature) {
            return;
        }
        if (!currentKey.PrintObject) {
            // <key print-object="no">: the key of the notes, drawn nowhere (not at its change, not at a system's start),
            //   e.g. of an example without a key signature.
            return;
        }
        if (previousKey && !previousKey.PrintObject) {
            previousKey = undefined; // nothing of a hidden key was drawn that naturals would cancel
        }
        if (currentClef) {
            // VexFlow places the accidentals by the stave's clef. Without a clef at its begin, the stave keeps VexFlow's default
            //   treble clef (e.g. the courtesy key in an extra measure at a system end), or the clef resetLayout() took from
            //   InitiallyActiveClef, which may predate a clef change at the end of the previous measure.
            (this.stave as any).clef = VexFlowConverter.Clef(currentClef).type;
        }
        this.stave.setKeySignature(
            VexFlowConverter.keySignature(currentKey),
            VexFlowConverter.keySignature(previousKey),
            undefined
        );
        if (this.isTabMeasure && !this.rules.TabKeySignatureRendered) {
            const modifiers: VF.StaveModifier[] = this.stave.getModifiers();
            for (const modifier of modifiers) {
                if (modifier instanceof VF.KeySignature) {
                    modifier.setStyle({ fillStyle: "#00000000"}); // transparent. requires VexflowPatch
                    // instead of not rendering the key signature, technically, we render it, but with transparent color. this helps layout / x-alignment.

                    // SVG compatibility: also set visibility="hidden".
                    //   this helps make the key invisible instead of black in some systems like apps, outside the browser. (VexFlowPatch)
                    (modifier as any).hidden = true;
                    break;
                }
            }
        }
        this.updateInstructionWidth();
    }

    /**
     * Puts the time signature of a stave without an interchangeable one under the interchangeable time signature of the same
     * value on another stave of the vertical measure, after Stave.formatBegModifiers() aligned their first time signatures
     * (Wagner, Siegmunds Liebeslied m1: the left hand's 3/4 under the 3/4 printed next to 9/8 above it). A time signature
     * of another value than every interchangeable one stays aligned with the main ones. Same as osmd-dart.
     */
    public static alignTimeSignaturesUnderInterchangeable(measures: GraphicalMeasure[]): void {
        const interchangeableX: Map<string, number> = new Map<string, number>();
        const mainSpecs: Set<string> = new Set<string>();
        for (const measure of measures) {
            if (!(measure instanceof VexFlowMeasure) || !measure.interchangeableTimeSignature) {
                continue;
            }
            const x: number = (measure.interchangeableTimeSignature as any).getX();
            const spec: string = measure.interchangeableTimeSignatureSpec;
            interchangeableX.set(spec, Math.max(interchangeableX.get(spec) ?? x, x));
            mainSpecs.add(measure.mainTimeSignatureSpec);
        }
        if (interchangeableX.size === 0) {
            return;
        }
        for (const measure of measures) {
            if (!(measure instanceof VexFlowMeasure) || !measure.mainTimeSignature || measure.interchangeableTimeSignature) {
                continue;
            }
            const spec: string = measure.mainTimeSignatureSpec;
            const x: number = interchangeableX.get(spec);
            // (a value that is also a main time signature there stays under the main ones)
            if (x === undefined || mainSpecs.has(spec)) {
                continue;
            }
            const timeSig: any = measure.mainTimeSignature;
            if (x > timeSig.getX()) {
                timeSig.setX(x);
            }
        }
    }

    /**
     * adds the given rhythm to the begin of the measure.
     * This has to update/increase BeginInstructionsWidth.
     * @param rhythm
     */
    public addRhythmAtBegin(rhythm: RhythmInstruction): void {
        if (this.isTabMeasure && !this.rules.TabTimeSignatureRendered && !this.rules.TabTimeSignatureSpacingAdded) {
            return;
            // This will ignore time signatures completely, so for non-tab-only scores, vertical x-alignment will be prevented.
            //   If we want to x-align the startX / note startX, just not rendering the modifier is not enough.
            //   For tab-only scores, this is more compact though.
        }
        const timeSig: VF.TimeSignature = VexFlowConverter.TimeSignature(rhythm);
        // the interchangeable time signature (MusicXML <interchangeable>): to the right (Wagner, Siegmunds Liebeslied m1: "9/8 3/4"),
        //   or in parentheses before it with <time-relation>parentheses (Bowen, Viola Sonata No. 2 m477: "(12/8) 4/4")
        const interchangeableSig: VF.TimeSignature = rhythm.Interchangeable ?
            new VF.TimeSignature(rhythm.Interchangeable.Numerator + "/" + rhythm.Interchangeable.Denominator,
                                 VexFlowMeasure.InterchangeableTimeSignaturePadding) : undefined;
        const parenthesized: boolean = interchangeableSig !== undefined && rhythm.InterchangeableRelation === "parentheses";
        const modifiers: any[] = [];
        if (parenthesized) {
            modifiers.push(new VexFlowTimeSignatureParenthesis(true, (timeSig as any).getPadding(2)));
            modifiers.push(interchangeableSig);
            modifiers.push(new VexFlowTimeSignatureParenthesis(false, VexFlowMeasure.TimeSignatureParenthesisPadding));
            (timeSig as any).setPadding(VexFlowMeasure.InterchangeableTimeSignaturePadding);
            modifiers.push(timeSig);
            (interchangeableSig as any).setPadding(VexFlowMeasure.TimeSignatureParenthesisPadding);
        } else {
            modifiers.push(timeSig);
            if (interchangeableSig) {
                modifiers.push(interchangeableSig);
            }
        }
        for (const modifier of modifiers) {
            this.stave.addModifier(modifier, VF.StaveModifier.Position.BEGIN);
        }
        this.mainTimeSignature = timeSig;
        this.mainTimeSignatureSpec = rhythm.Rhythm.Numerator + "/" + rhythm.Rhythm.Denominator;
        this.interchangeableTimeSignature = interchangeableSig;
        this.interchangeableTimeSignatureSpec = interchangeableSig ?
            rhythm.Interchangeable.Numerator + "/" + rhythm.Interchangeable.Denominator : undefined;
        if (!this.ShowTimeSignature ||
            this.isTabMeasure && !this.rules.TabTimeSignatureRendered) {
            for (const sig of modifiers) {
                if (sig instanceof VexFlowTimeSignatureParenthesis) {
                    sig.hidden = true;
                    continue;
                }
                // extends Element is missing from class StaveModifier in DefinitelyTyped definitions, so setStyle isn't found
                sig.setStyle({ fillStyle: "#00000000"}); // transparent. requires VexflowPatch
                // instead of not rendering the time signature, technically, we render it, but with transparent color. this helps layout / x-alignment.

                // SVG compatibility: also set visibility="hidden".
                //   this helps make the modifier invisible instead of black in some systems like apps, outside the browser. (VexFlowPatch)
                (sig as any).hidden = true;
            }
        }
        this.updateInstructionWidth();
    }

    /**
     * adds the given clef to the end of the measure.
     * This has to update/increase EndInstructionsWidth.
     * @param clef
     */
    public addClefAtEnd(clef: ClefInstruction, visible: boolean = true): void {
        if (this.isTabMeasure) {
            return; // we don't want clefs at end in tabs. See sample in #1592, measure 41
        }
        const vfclef: { type: string, size: string, annotation: string } = VexFlowConverter.Clef(clef, "small");
        if (!visible && this.stave.endClef) {
            return; // don't overwrite existing clef with invisible clef
        }
        this.stave.setEndClef(vfclef.type, vfclef.size, vfclef.annotation);
        for (const modifier of this.stave.getModifiers()) {
            if (!visible) {
                // make clef invisible in vexflow. (only rendered to correct layout and staffentry boundingbox)
                if (modifier.getCategory() === "clefs" && modifier.getPosition() === VF.StaveModifier.Position.END) {
                    if ((modifier as any).type === vfclef.type) { // any = VF.Clef
                        const transparentStyle: string = "#12345600";
                        const originalStyle: any = modifier.getStyle();
                        if (originalStyle) {
                            (modifier as any).originalStrokeStyle = originalStyle.strokeStyle;
                            (modifier as any).originalFillStyle = originalStyle.fillStyle;
                        }
                        modifier.setStyle({strokeStyle: transparentStyle, fillStyle: transparentStyle});
                    }
                }
            } else {
                // reset invisible style
                const originalStrokeStyle: any = (modifier as any).originalStrokeStyle;
                const originalFillStyle: any = (modifier as any).originalFillStyle;
                if (modifier.getStyle()) {
                    if (originalStrokeStyle && originalFillStyle) {
                        modifier.getStyle().strokeStyle = originalStrokeStyle;
                        modifier.getStyle().fillStyle = originalFillStyle;
                    } else {
                        modifier.getStyle().strokeStyle = null;
                        modifier.getStyle().fillStyle = null;
                    }
                }
            }
        }
        this.parentSourceMeasure.hasEndClef = true;
        return this.updateInstructionWidth();
    }

    // Render initial line is whether or not to render a single bar line at the beginning (if the repeat line we are drawing is
    // offset by a clef, for ex.)
    public addMeasureLine(lineType: SystemLinesEnum, linePosition: SystemLinePosition, renderInitialLine: boolean = true): void {
        if (this.hasNoStaffLines) {
            lineType = SystemLinesEnum.None;
        }
        switch (linePosition) {
            case SystemLinePosition.MeasureBegin:
                switch (lineType) {
                    case SystemLinesEnum.BoldThinDots:
                        // the begin barline: the line at the staff's start only with renderInitialLine (VexFlowPatch's Barline.draw())
                        (this.stave as any).modifiers[0].renderInitialLine = renderInitialLine;
                        // (not a repeat: without its dots)
                        (this.stave as any).modifiers[0].withoutRepeatDots = this.parentSourceMeasure?.beginsWithHeavyBarline() ?? false;
                        this.stave.setBegBarType(VF.Barline.type.REPEAT_BEGIN);
                        break;
                    default:
                        //this.stave.setBegBarType(VF.Barline.type.NONE); // not necessary, it seems
                        break;
                }
                break;
            case SystemLinePosition.MeasureEnd:
                switch (lineType) {
                    case SystemLinesEnum.DotsBoldBoldDots:
                        this.stave.setEndBarType(VF.Barline.type.REPEAT_BOTH);
                        break;
                    case SystemLinesEnum.DotsThinBold:
                        this.stave.setEndBarType(VF.Barline.type.REPEAT_END);
                        break;
                    case SystemLinesEnum.DoubleThin:
                        this.stave.setEndBarType(VF.Barline.type.DOUBLE);
                        break;
                    case SystemLinesEnum.ThinBold:
                        this.stave.setEndBarType(VF.Barline.type.END);
                        break;
                    case SystemLinesEnum.Bold:
                        this.stave.setEndBarType((VF.Barline.type as any).HEAVY);
                        break;
                    case SystemLinesEnum.DoubleBold:
                        this.stave.setEndBarType(8); // VexFlowPatch added
                        break;
                    case SystemLinesEnum.None:
                        this.stave.setEndBarType(VF.Barline.type.NONE);
                        break;
                    // TODO: Add support for additional Barline types when VexFlow supports them
                    default:
                        break;
                }
                break;
            default:
                break;
        }
    }

    /**
     * Adds a measure number to the top left corner of the measure
     * This method is not used currently in favor of the calculateMeasureNumberPlacement
     * method in the MusicSheetCalculator.ts
     */
    public addMeasureNumber(): void {
        const text: string = this.MeasureNumber.toString();
        const position: number = StavePositionEnum.ABOVE;  //VF.StaveModifier.Position.ABOVE;
        this.stave.setText(text, position, {
            justification: 1,
            shift_x: 0,
            shift_y: 0,
          });
    }

    /**
     * Adds a repetition instruction (e.g. Segno, D.S. al Fine) as a VexFlow StaveRepetition to the measure's stave
     * (or as a Volta for endings).
     * @param repetitionInstruction the instruction to add
     * @returns the created VF.Repetition, or undefined if a volta (ending) was added instead
     */
    public addWordRepetition(repetitionInstruction: RepetitionInstruction): VF.Repetition {
        let instruction: number | undefined;
        let position: number = VF.StaveModifier.Position.END;
        const xShift: number = this.beginInstructionsWidth;
        switch (repetitionInstruction.type) {
          case RepetitionInstructionEnum.Segno:
            // create Segno Symbol:
            instruction = VF.Repetition.type.SEGNO_LEFT;
            position = VF.StaveModifier.Position.LEFT;
            break;
          case RepetitionInstructionEnum.Coda:
            // create Coda Symbol:
            instruction = VF.Repetition.type.CODA_LEFT;
            position = VF.StaveModifier.Position.LEFT;
            break;
          case RepetitionInstructionEnum.DaCapo:
            instruction = VF.Repetition.type.DC;
            break;
          case RepetitionInstructionEnum.DalSegno:
            instruction = VF.Repetition.type.DS;
            break;
          case RepetitionInstructionEnum.Fine:
            instruction = VF.Repetition.type.FINE;
            break;
          case RepetitionInstructionEnum.ToCoda:
            instruction = (VF.Repetition as any).type.TO_CODA;
            break;
          case RepetitionInstructionEnum.DaCapoAlFine:
            instruction = VF.Repetition.type.DC_AL_FINE;
            break;
          case RepetitionInstructionEnum.DaCapoAlCoda:
            instruction = VF.Repetition.type.DC_AL_CODA;
            break;
          case RepetitionInstructionEnum.DalSegnoAlFine:
            instruction = VF.Repetition.type.DS_AL_FINE;
            break;
          case RepetitionInstructionEnum.DalSegnoAlCoda:
            instruction = VF.Repetition.type.DS_AL_CODA;
            break;
          default:
            break;
        }
        if (instruction) {
            const repetition: VF.Repetition = new VF.Repetition(instruction, xShift, -this.rules.RepetitionSymbolsYOffset);
            VexFlowConverter.setVexFlowTextFontFamily((repetition as any).font, this.rules);
            if (repetitionInstruction.Words) {
                (repetition as any).setText(repetitionInstruction.Words); // drawn instead of the label, e.g. "D.C. senza replica"
                if (repetitionInstruction.WordsFont) {
                    (repetition as any).font.weight = repetitionInstruction.WordsFont; // as the score writes them, e.g. "normal"
                }
            }
            const stafflineMeasures: GraphicalMeasure[] = this.ParentStaffLine?.Measures;
            if (!stafflineMeasures || stafflineMeasures[stafflineMeasures.length - 1] === this) {
                // only shift end instructions like Fine to the right in the last measure of the staffline,
                //   where the shifted text ends in free space. In earlier measures it would be shifted
                //   into the next measure, where it can collide e.g. with that measure's end instruction (#1689).
                (repetition as any).xShiftAsPercentOfStaveWidth = this.rules.RepetitionEndInstructionXShiftAsPercentOfStaveWidth;
            }
            this.stave.addModifier(repetition, position);
            this.vfRepetitionWords.push(repetition);
            return repetition;
        }

        this.addVolta(repetitionInstruction);
        return undefined;
    }

    protected addVolta(repetitionInstruction: RepetitionInstruction): void {
        let voltaType: number = VF.Volta.type.BEGIN;
        if (repetitionInstruction.type === RepetitionInstructionEnum.Ending) {
            switch (repetitionInstruction.alignment) {
                case AlignmentType.Begin:
                    if (this.parentSourceMeasure.endsRepetitionEnding()) {
                        voltaType = VF.Volta.type.BEGIN_END;
                    } else {
                        voltaType = VF.Volta.type.BEGIN;
                    }
                    break;
                case AlignmentType.Discontinue:
                    if (this.parentSourceMeasure.beginsRepetitionEnding()) {
                        // don't add MID volta since BEGIN was already added
                        return;
                    }
                    // similar to type End, but without the downward jog/line at the right end
                    voltaType = VF.Volta.type.MID;
                    break;
                case AlignmentType.End:
                    if (this.parentSourceMeasure.beginsRepetitionEnding()) {
                        //voltaType = VF.Volta.type.BEGIN_END;
                        // don't add BEGIN_END volta a second time:
                        return;
                    } else {
                        voltaType = VF.Volta.type.END;
                    }
                    break;
                case AlignmentType.Mid:
                    voltaType = VF.Volta.type.MID;
                    break;
                default:
                    break;
            }

            const skyBottomLineCalculator: SkyBottomLineCalculator = this.ParentStaffLine.SkyBottomLineCalculator;
            //Because of loss of accuracy when sampling (see SkyBottomLineCalculator.updateInRange), measures tend to overlap
            //This causes getSkyLineMinInRange to return an incorrect min value (one from the previous measure, which has been modified)
            //We need to offset the end of what we are measuring by a bit to prevent this, otherwise volta pairs step up
            const start: number = this.PositionAndShape.AbsolutePosition.x + this.PositionAndShape.BorderMarginLeft + 0.4;
            const end: number = Math.max(this.PositionAndShape.AbsolutePosition.x + this.PositionAndShape.BorderMarginRight, start + 0.4);
            //2 unit gap, since volta is positioned from y center it seems.
            //This prevents cases where the volta is rendered over another element
            const skylineMinForMeasure: number = skyBottomLineCalculator.getSkyLineMinInRange( start, end ) - 2;
            //-6 OSMD units is the 0 value that the volta is placed on. .1 extra so the skyline goes above the volta
            //instead of on the line itself
            let newSkylineValueForMeasure: number = -6.1 + this.rules.VoltaOffset;
            let vexFlowVoltaHeight: number = this.rules.VoltaOffset;
            //EngravingRules default offset is 2.5, can be user set.
            //2.5 gives us a good default value to work with.

            //if we calculate that the minimum skyline allowed by elements is above the default volta position, need to adjust volta up further
            if (skylineMinForMeasure < newSkylineValueForMeasure) {
                const skylineDifference: number = skylineMinForMeasure - newSkylineValueForMeasure;
                vexFlowVoltaHeight += skylineDifference;
                newSkylineValueForMeasure = skylineMinForMeasure;
            }

            let prevMeasure: VexFlowMeasure = undefined;
            //if we already have a volta in the prev measure, should match it's height, or if we are higher, it should match ours
            //find previous sibling measure that may have volta
            const currentMeasureNumber: number = this.parentSourceMeasure.MeasureNumber;
            for (let i: number = 0; i < this.ParentStaffLine.Measures.length; i++) {
                const tempMeasure: GraphicalMeasure = this.ParentStaffLine.Measures[i];
                if (!(tempMeasure instanceof VexFlowMeasure)) {
                    // can happen for MultipleRestMeasures
                    continue;
                }
                if (tempMeasure.MeasureNumber === currentMeasureNumber - 1 ||
                    tempMeasure.MeasureNumber + tempMeasure.parentSourceMeasure?.multipleRestMeasures === currentMeasureNumber) {
                    //We found the previous top measure
                    prevMeasure = tempMeasure as VexFlowMeasure;
                }
            }

            if (prevMeasure) {
                const prevStaveModifiers: VF.StaveModifier[] = prevMeasure.stave.getModifiers();
                for (let i: number = 0; i < prevStaveModifiers.length; i++) {
                    const nextStaveModifier: VF.StaveModifier = prevStaveModifiers[i];
                    if (nextStaveModifier.hasOwnProperty("volta")) {
                        const prevskyBottomLineCalculator: SkyBottomLineCalculator = prevMeasure.ParentStaffLine.SkyBottomLineCalculator;
                        const prevStart: number = prevMeasure.PositionAndShape.AbsolutePosition.x + prevMeasure.PositionAndShape.BorderMarginLeft + 0.4;
                        const prevEnd: number = Math.max(
                            prevMeasure.PositionAndShape.AbsolutePosition.x + prevMeasure.PositionAndShape.BorderMarginRight,
                            prevStart + 0.4);
                        const prevMeasureSkyline: number = prevskyBottomLineCalculator.getSkyLineMinInRange(prevStart, prevEnd);
                        //if prev skyline is higher, use it
                        if (prevMeasureSkyline <= newSkylineValueForMeasure) {
                            const skylineDifference: number = prevMeasureSkyline - newSkylineValueForMeasure;
                            vexFlowVoltaHeight += skylineDifference;
                            newSkylineValueForMeasure = prevMeasureSkyline;
                        } else { //otherwise, we are higher. Need to adjust prev
                            (nextStaveModifier as any).y_shift = vexFlowVoltaHeight * unitInPixels;
                            prevMeasure.ParentStaffLine.SkyBottomLineCalculator.updateSkyLineInRange(prevStart, prevEnd, newSkylineValueForMeasure);
                            this.raiseVoltasBefore(prevMeasure, vexFlowVoltaHeight * unitInPixels, newSkylineValueForMeasure);
                        }
                    }
                }
            }

            //convert to VF units (pixels)
            vexFlowVoltaHeight *= 10;
            // all the passes it's played on, e.g. "1, 3", unless the score gives a text for it, e.g. "1., 3." (VexFlow draws it as given)
            const label: string = repetitionInstruction.Words ?? repetitionInstruction.endingIndices.join(", ");
            this.stave.setVoltaType(voltaType, label as any, vexFlowVoltaHeight);
            const volta: VF.StaveModifier = CollectionUtil.getLastElement(this.stave.getModifiers());
            VexFlowConverter.setVexFlowTextFontFamily((volta as any).font, this.rules);
            skyBottomLineCalculator.updateSkyLineInRange(start, end, newSkylineValueForMeasure);
        }
    }

    /**
     * Raises the voltas of the measures before the given one to its volta's height, back to the first measure without one:
     * they were aligned with it, and a volta over several measures is drawn in one piece per measure, so it would be broken
     * where only its last measure is raised, by the next volta (Mendelssohn, Auf Flügeln des Gesanges Op.34 No.2, voice part
     * m25-27: a word over m28 raised the second volta, m27, and with it m26, but not m25, where the first volta starts).
     * Same as osmd-dart.
     * @param measure the measure whose volta was raised.
     * @param yShift the height of its volta, in pixels.
     * @param skyline the skyline over it, in units.
     */
    private raiseVoltasBefore(measure: VexFlowMeasure, yShift: number, skyline: number): void {
        const measures: GraphicalMeasure[] = measure.ParentStaffLine.Measures;
        for (let i: number = measures.indexOf(measure) - 1; i >= 0; i--) {
            const previous: GraphicalMeasure = measures[i];
            if (!(previous instanceof VexFlowMeasure)) {
                return;
            }
            const voltas: VF.StaveModifier[] = previous.stave.getModifiers().filter(modifier => modifier.hasOwnProperty("volta"));
            if (voltas.length === 0) {
                return;
            }
            for (const volta of voltas) {
                (volta as any).y_shift = yShift;
            }
            const start: number = previous.PositionAndShape.AbsolutePosition.x + previous.PositionAndShape.BorderMarginLeft + 0.4;
            const end: number = Math.max(
                previous.PositionAndShape.AbsolutePosition.x + previous.PositionAndShape.BorderMarginRight,
                start + 0.4);
            previous.ParentStaffLine.SkyBottomLineCalculator.updateSkyLineInRange(start, end, skyline);
        }
    }

    /**
     * Sets the overall x-width of the measure.
     * @param width
     */
    public setWidth(width: number): void {
        super.setWidth(width);
        // Set the width of the VF.Stave
        this.stave.setWidth(width * unitInPixels);
        // Force the width of the Begin Instructions
        //this.stave.setNoteStartX(this.beginInstructionsWidth * UnitInPixels);
    }

    /**
     * This method is called after the StaffEntriesScaleFactor has been set.
     * Here the final x-positions of the staff entries have to be set.
     * (multiply the minimal positions with the scaling factor, considering the BeginInstructionsWidth)
     */
    public layoutSymbols(): void {
        // vexflow does the x-layout
    }

    /**
     * How far (px) the lines and the clef of a staff that begins later in the measure (StaffLine.lateStart) stand right of the
     * measure's start: right before its first note, 0 if there is no room for the clef between them. Same as osmd-dart.
     */
    private lateStartShift(): number {
        const start: Fraction = this.ParentStaffLine?.Measures[0] === this ? this.ParentStaffLine.lateStart : undefined;
        if (!start) {
            return 0;
        }
        const entry: GraphicalStaffEntry = this.staffEntries.find(staffEntry => staffEntry.relInMeasureTimestamp.Equals(start));
        // the signs left of its notes (accidentals, grace notes), and half a notehead
        const left: number = Math.max(...entry.graphicalVoiceEntries.map(gve =>
            ((gve as VexFlowVoiceEntry).vfStaveNote as any)?.getMetrics?.().modLeftPx ?? 0));
        const room: number = 1.1 * unitInPixels;
        return Math.max(0, this.stave.getX() + entry.PositionAndShape.RelativePosition.x * unitInPixels - left - room -
            this.stave.getNoteStartX());
    }

    /**
     * Draw this measure on a VexFlow CanvasContext
     * @param ctx
     */
    public draw(ctx: Vex.IRenderContext): void {
        const measureNode: SVGGElement = ctx.openGroup() as SVGGElement;
        if (measureNode) {
            measureNode.classList?.add("vf-measure");
            measureNode.id = this.getSVGGElementId();
        }
        this.svgGElement = measureNode; // undefined with the canvas backend

        // Draw stave lines
        (this.stave as any).osmdLateStart = this.lateStartShift();
        this.stave.setContext(ctx).draw();
        this.drawBarlineFermatas(ctx);
        this.drawDirectionFermatas(ctx);
        for (const entry of this.staffEntries) {
            for (const gve of entry.graphicalVoiceEntries) {
                if (gve.notes.length !== 1 || !gve.notes[0].sourceNote.displayDotBelow ||
                    !gve.notes[0].sourceNote.PrintObject || gve.notes[0].numberOfDots) {
                    continue;
                }
                const note: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                if (!note?.getYs()?.length || note.isRest() || note.getStave() !== this.stave) {
                    continue;
                }
                const space: number = this.stave.getSpacingBetweenLines();
                ctx.openGroup("display-dot-below");
                ctx.beginPath();
                ctx.arc(note.getNoteHeadEndX() + space * 0.55, this.stave.getYForLine(this.stave.getNumLines() - note.getKeyLine(0) + 0.5),
                    space * 0.18, 0, Math.PI * 2, false);
                ctx.fill();
                ctx.closeGroup();
            }
        }
        for (const line of this.parentSourceMeasure?.carryDots.get(this.ParentStaff.idInMusicSheet) ?? []) {
            const space: number = this.stave.getSpacingBetweenLines();
            ctx.openGroup("carry-dot");
            ctx.beginPath();
            ctx.arc(this.stave.getNoteStartX() + space * 0.55, this.stave.getYForLine(this.stave.getNumLines() - line),
                space * 0.18, 0, Math.PI * 2, false);
            ctx.fill();
            ctx.closeGroup();
        }
        if (this.MeasureRepeat) {
            this.MeasureRepeat.draw(ctx, this);
        } else {
            const crossMeasureBeams: ReturnType<typeof VexFlowCrossMeasureBeam.prepare> = VexFlowCrossMeasureBeam.prepare(this);
            try {
                this.drawNotes(ctx);
            } finally {
                VexFlowCrossMeasureBeam.restoreFlags(crossMeasureBeams);
            }
            VexFlowCrossMeasureBeam.draw(ctx, this, crossMeasureBeams);
            VexFlowBeatRepeat.draw(ctx, this);
        }
        ctx.closeGroup(); // close measure group

        // Draw vertical lines
        for (const connector of this.connectors) {
            ctx.openGroup("connector");
            (connector as any).setGaps(this.wordsAcross(connector));
            connector.setContext(ctx).draw();
            ctx.closeGroup();
        }
        this.correctNotePositions();
    }

    /**
     * The heights (in px) at which words between the staves stand across a barline drawn through the staves: the line is left out
     * behind them, as printed. It ran through the letters (Brahms, Viola Sonata Op.120 No.2 II, piano m194: "più dolce").
     * Only between two staves, not in one. Same as osmd-dart (VexFlowMeasure._wordsAcross()).
     */
    protected wordsAcross(connector: VF.StaveConnector): { from: number, to: number }[] {
        const staves: StaffLine[] = this.ParentStaffLine?.ParentMusicSystem?.StaffLines ?? [];
        const topStave: any = (connector as any).top_stave;
        const last: number = staves.indexOf(this.ParentStaffLine);
        const first: number = staves.findIndex(line => line.Measures.some(measure => (measure as VexFlowMeasure).getVFStave?.() === topStave));
        const result: { from: number, to: number }[] = [];
        if (first < 0 || last <= first || (connector as any).type !== VF.StaveConnector.type.SINGLE_RIGHT) {
            return result;
        }
        const x: number = (topStave.getX() + topStave.getWidth()) / unitInPixels;
        const touching: number = 0.15; // words that only touch the line leave it whole
        for (let i: number = first; i <= last; i++) {
            for (const expression of staves[i].AbstractExpressions) {
                const box: BoundingBox = expression.Label?.PositionAndShape;
                if (!box || !expression.Label.Label?.text?.trim() ||
                    box.AbsolutePosition.x + box.BorderLeft > x - touching || box.AbsolutePosition.x + box.BorderRight < x + touching) {
                    continue;
                }
                const top: number = box.AbsolutePosition.y + box.BorderTop;
                const bottom: number = box.AbsolutePosition.y + box.BorderBottom;
                // between two neighbours of the staves the line goes through (not over or under all of them)
                for (let j: number = first; j < last; j++) {
                    const lowerStaffTop: number = staves[j + 1].PositionAndShape.AbsolutePosition.y;
                    if (top >= staves[j].PositionAndShape.AbsolutePosition.y + staves[j].StaffHeight && bottom <= lowerStaffTop) {
                        // SVG text can reach below its baseline. Leave the label's lower margin clear, up to the next staff.
                        const resume: number = Math.min(lowerStaffTop, box.AbsolutePosition.y + box.BorderMarginBottom);
                        result.push({ from: top * unitInPixels, to: resume * unitInPixels });
                        break;
                    }
                }
            }
        }
        return result;
    }

    /**
     * Draws the fermatas on this measure's ending barline at this staff (SourceMeasure.endingBarlineFermatas): the upright
     * one 1.5 spaces over the top line, the inverted one 1.5 spaces under the bottom line, centred on the barline. Drawn with
     * the stave, so the sky/bottom line of the staff takes them in.
     * Each is drawn in an element of its own, class osmd-barline-fermata, kept with its box in drawnBarlineFermatas.
     * A multiple rest measure ends with the barline of its last measure.
     */
    protected drawBarlineFermatas(ctx: Vex.IRenderContext): void {
        if (!this.drawingForSkyline) {
            this.drawnBarlineFermatas = [];
        }
        const fermatas: BarlineFermata[] =
            (this.parentSourceMeasure?.multiRestEnd ?? this.parentSourceMeasure)?.endingBarlineFermatas;
        if (!fermatas?.length) {
            return;
        }
        const staffIndex: number = this.parentSourceMeasure.VerticalMeasureList?.indexOf(this);
        const spacing: number = this.stave.getSpacingBetweenLines();
        const x: number = this.stave.getX() + this.stave.getWidth() - this.endBarlineCentreOffset();
        for (const fermata of fermatas) {
            if (fermata.staffIndex !== staffIndex) {
                continue;
            }
            const y: number = fermata.inverted ?
                this.stave.getYForLine(this.stave.getNumLines() - 1) + 1.5 * spacing :
                this.stave.getYForLine(0) - 1.5 * spacing;
            const code: string = fermata.inverted ? "v5b" : "v43";
            const scale: number = (VF as any).DEFAULT_NOTATION_FONT_SCALE;
            // (a group without an element of its own with EngravingRules.SVGMergeSingleChildGroups: the glyph's path gets the class)
            (ctx as any).openGroup(undefined, undefined, { mergeIntoChild: true });
            (VF.Glyph as any).renderGlyph(ctx, x, y, scale, code);
            const element: SVGElement = (ctx as any).closeGroup();
            element?.classList?.add("osmd-barline-fermata");
            if (!this.drawingForSkyline) {
                const box: VF.BoundingBox = (VF.Glyph as any).outlineBox(code, scale);
                this.drawnBarlineFermatas.push({
                    SVGElement: element,
                    fermata,
                    ink: {
                        bottom: y + box.getY() + box.getH(), left: x + box.getX(),
                        right: x + box.getX() + box.getW(), top: y + box.getY(),
                    },
                });
            }
        }
    }

    /** Draws the fermatas given as directions. Not for the skyline, which has the places of the layout before then. */
    private drawDirectionFermatas(ctx: Vex.IRenderContext): void {
        if (this.drawingForSkyline) {
            return;
        }
        for (const fermata of this.directionFermatas) {
            (ctx as any).openGroup(undefined, undefined, { mergeIntoChild: true });
            (VF.Glyph as any).renderGlyph(ctx, this.stave.getX() + fermata.x, this.stave.getYForLine(0) + fermata.y,
                (VF as any).DEFAULT_NOTATION_FONT_SCALE, fermata.inverted ? "v5b" : "v43");
            (ctx as any).closeGroup()?.classList?.add("osmd-direction-fermata");
        }
    }

    /** How far (px) left of the stave's end the centre of its ending barline is: Vexflow draws a double barline's two lines
     *  3px apart ending at the stave's end, an end barline's thin and thick line from 5px before it. */
    private endBarlineCentreOffset(): number {
        const end: SourceMeasure = this.parentSourceMeasure.multiRestEnd ?? this.parentSourceMeasure;
        const style: SystemLinesEnum = end.endsWithLineRepetition() ? SystemLinesEnum.DotsThinBold : end.endingBarStyleEnum;
        switch (style) {
            case SystemLinesEnum.DoubleThin:
                return 1.5;
            case SystemLinesEnum.ThinBold:
            case SystemLinesEnum.DotsThinBold:
                return 2.5;
            default:
                return 0;
        }
    }

    /**
     * Whether a single cue note is on the line of a head of another shape: drawn in one column, the filled head of the main note
     * covered the open one of the cue, which read as a second stem (Hoffmeister, Viola Concerto in D I m90: the soloist's quarter
     * A4 and the tutti's cue half A4; the edition has them side by side). A cue with the same head shares it. As osmd-dart.
     */
    private static isUnisonOfOtherHead(cue: any, main: any): boolean {
        const shape: (note: any) => string = (note: any) => /^(w|h|1|2|1\/2)$/.test(note.duration) ? note.duration : "filled";
        return shape(cue) !== shape(main) &&
            cue.getKeyProps().some((own: any) => main.getKeyProps().some((other: any) => own.line === other.line));
    }

    /**
     * A rest right after another voice's note that is still sounding, so close to it that the rest is drawn over that
     * note's head or stem. The collisions of the formatting (VexFlowPatch stavenote.js) only see notes at the rest's own
     * time. The rest moves right, clear of that note (and a little more), where there is room before the next note of its
     * staff; else it moves away from the note's head, up or down, until it clears it by a quarter of a space. Same as
     * osmd-dart (clearRestsOfHeldNotes()), where VexFlow 5's spacing can leave a quarter's distance about a head wide
     * (Couperin, Concerts royaux IV, Courante françoise m17, m18: voice 5's quarter rest on beat 3 over the head of
     * voice 6's half note from beat 2). Here the spacing doesn't bring them that close in the corpus.
     * What the last call did is taken back first, so drawing again doesn't add it up.
     * A rest the MusicXML puts on a line keeps it, unless it is drawn over a head at its own time, see clearPositionedRestsOfHeads().
     */
    private clearRestsOfHeldNotes(): void {
        this.clearPositionedRestsOfHeads();
        // A timed cue chord is a GraceNote in VexFlow, outside the
        // StaveNote collision pass. Separate it from a simultaneous stem.
        for (const entry of this.staffEntries) {
            for (const voice of entry.graphicalVoiceEntries) {
                if (!voice.isCue || voice.parentVoiceEntry.IsGrace) { continue; }
                const cue: any = (voice as VexFlowVoiceEntry).vfStaveNote;
                if (!cue || cue.isRest()) { continue; }
                const main: any[] = entry.graphicalVoiceEntries.filter(v => v !== voice &&
                    v.notes.some(n => !n.sourceNote.IsCueNote && n.sourceNote.PrintObject && !n.sourceNote.isRest()))
                    .map(v => (v as VexFlowVoiceEntry).vfStaveNote).filter(Boolean);
                if (!main.length || voice.notes.length < 2 && !main.some(n => VexFlowMeasure.isUnisonOfOtherHead(cue, n))) { continue; }
                const left: number = Math.min(...main.map(n => n.getNoteHeadBeginX()));
                const right: number = Math.max(...main.map(n => n.getNoteHeadEndX()));
                const target: number = cue.getStemDirection() === VF.Stem.UP ? right + 2 : left - cue.getGlyphWidth() -
                    (voice.notes.some(n => n.sourceNote.DotsXml > 0) ? 8 : 3);
                // At the first tick reserve the left bearing for the
                // down-stem and its dots, moving both columns together.
                const inset: number = Math.max(0, this.stave.getX() + 4 - target);
                if (inset) {
                    for (const note of main) { note.setXShift(note.getXShift() + inset); }
                }
                cue.setXShift(target + inset - cue.getAbsoluteX());
            }
        }
        const gap: number = 2;
        for (let i: number = 1; i < this.staffEntries.length; i++) {
            for (const gve of this.staffEntries[i].graphicalVoiceEntries) {
                const rest: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                if (!rest?.isRest?.() || !rest.getKeyProps || rest.osmdExplicitRest) {
                    continue;
                }
                const previous: {xShiftBefore: number, xShift: number, lines: number} = rest.osmdHeldNoteMove;
                if (previous) {
                    if (rest.getXShift() === previous.xShift) {
                        rest.setXShift(previous.xShiftBefore);
                    }
                    if (previous.lines !== 0) {
                        rest.setKeyLine(0, rest.getKeyLine(0) - previous.lines);
                    }
                    rest.osmdHeldNoteMove = undefined;
                }
                if (rest.osmdExplicitRest || rest.osmdInvisible) {
                    continue;
                }
                const time: number = gve.parentVoiceEntry.Timestamp.RealValue;
                // (VexFlow's bounding boxes leave out the x shifts, with which notes are drawn)
                const restBox: VF.BoundingBox = rest.getBoundingBox();
                const restLeft: number = restBox.getX() + rest.getXShift();
                const restRight: number = restLeft + restBox.getW();
                const above: number = rest.glyph.line_above;
                const below: number = rest.glyph.line_below;
                const start: number = rest.getKeyLine(0);
                let right: number = -Infinity;
                const heads: {low: number, high: number}[] = [];
                for (const other of this.staffEntries[i - 1].graphicalVoiceEntries) {
                    const note: any = (other as VexFlowVoiceEntry).vfStaveNote;
                    if (other.parentVoiceEntry.ParentVoice === gve.parentVoiceEntry.ParentVoice ||
                        !note?.getKeyProps || note.isRest() || note.osmdInvisible || note.getStave() !== rest.getStave()) {
                        continue;
                    }
                    const end: number = other.parentVoiceEntry.Timestamp.RealValue + other.notes[0].sourceNote.Length.RealValue;
                    // drawn into the rest: the rest begins left of the end of its head (an up stem is at that end),
                    //   or touches it. The rest goes right of the head and its dots.
                    const headEnd: number = note.getNoteHeadEndX();
                    if (end <= time || restLeft >= headEnd + gap) {
                        continue;
                    }
                    const dots: number = (note.getModifiers?.() ?? []).filter((modifier: any) => modifier.getCategory?.() === "dots").length;
                    const noteRight: number = headEnd + dots * 6;
                    const lines: number[] = note.getKeyProps().map((props: any) => props.line);
                    const head: {low: number, high: number} = {low: Math.min(...lines) - 0.5, high: Math.max(...lines) + 0.5};
                    // the note's lines with its stem
                    let low: number = head.low;
                    let high: number = head.high;
                    if (note.hasStem()) {
                        const stem: number = note.getStemLength() / 10;
                        if (note.getStemDirection() === VF.Stem.UP) {
                            high = head.high - 0.5 + stem;
                        } else {
                            low = head.low + 0.5 - stem;
                        }
                    }
                    if (start - below >= high || start + above <= low) {
                        continue;
                    }
                    heads.push(head);
                    right = Math.max(right, noteRight);
                }
                if (heads.length === 0) {
                    continue;
                }
                // room before the next note of the staff (or the measure's end)
                let nextX: number = Infinity;
                for (let j: number = i + 1; j < this.staffEntries.length && nextX === Infinity; j++) {
                    for (const next of this.staffEntries[j].graphicalVoiceEntries) {
                        const note: any = (next as VexFlowVoiceEntry).vfStaveNote;
                        if (note?.getBoundingBox && note.getStave?.() === rest.getStave()) {
                            nextX = Math.min(nextX, note.getBoundingBox().getX() + note.getXShift());
                        }
                    }
                }
                if (nextX === Infinity) {
                    nextX = rest.getStave()?.getNoteEndX() ?? Infinity;
                }
                const xShiftBefore: number = rest.getXShift();
                const needed: number = right + gap - restLeft;
                if (restRight + needed + gap <= nextX) {
                    rest.setXShift(xShiftBefore + needed);
                    rest.osmdHeldNoteMove = {xShiftBefore, xShift: rest.getXShift(), lines: 0};
                    continue;
                }
                const collides: (at: number) => boolean = (at: number) => heads.some(head =>
                    at - below < head.high + 0.25 && at + above > head.low - 0.25);
                // away from the heads: up if the rest is over their middle
                const middle: number = (Math.min(...heads.map(head => head.low)) + Math.max(...heads.map(head => head.high))) / 2;
                const side: number = start >= middle ? 1 : -1;
                let line: number = start;
                for (let step: number = 0; step < 12 && collides(line); step++) {
                    line += 0.5 * side;
                }
                if (line !== start) {
                    rest.setKeyLine(0, line);
                    rest.osmdHeldNoteMove = {xShiftBefore, xShift: xShiftBefore, lines: line - start};
                }
            }
        }
    }

    /**
     * A rest the MusicXML puts on a line (display-step) that is drawn over the head of another voice's note at its time moves away
     * from the head, up or down, until it clears it by a quarter of a space: its place is right in the print, where the rest stands
     * beside the head (Rachmaninoff, Cello Sonata Op. 19 IV, Piano m4, m74: a quarter and an 8th rest over the heads of the whole
     * notes). A rest on a line between the heads of a chord stands left of the chord, as printed, where there is room after what
     * comes before it: over or under the chord it can end on its own voice's beam or on the chord's stem (Monaco, You Made Me Love
     * You, Piano m28; Cohan, You're a Grand Old Flag, Piano m57: octaves of the upper voice around the lower voice's rests). So
     * does one between the heads of two voices that are too close for it (Kern, Why Was I Born, Piano m40: a quarter rest between a
     * dotted half B flat 4 and a half C4).
     * Not a whole-measure rest in the middle of the measure. What the last call did is taken back first. Same as osmd-dart
     * (clearRestsOfHeldNotes()).
     */
    private clearPositionedRestsOfHeads(): void {
        const gap: number = 2;
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                const rest: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                if (!rest?.isRest?.() || !rest.getKeyProps || !rest.osmdExplicitRest) {
                    continue;
                }
                if (rest.osmdClearedHeadLines) {
                    rest.setKeyLine(0, rest.getKeyLine(0) - rest.osmdClearedHeadLines);
                    rest.osmdClearedHeadLines = undefined;
                }
                if (rest.osmdBesideChord) {
                    if (rest.getXShift() === rest.osmdBesideChord.xShift) {
                        rest.setXShift(rest.osmdBesideChord.xShiftBefore);
                    }
                    rest.osmdBesideChord = undefined;
                }
                if (rest.osmdInvisible || rest.osmdPositionedMeasureRest) {
                    continue;
                }
                const restBox: VF.BoundingBox = rest.getBoundingBox();
                const restLeft: number = restBox.getX() + rest.getXShift();
                const restRight: number = restLeft + restBox.getW();
                const above: number = rest.glyph.line_above;
                const below: number = rest.glyph.line_below;
                const start: number = rest.getKeyLine(0);
                const heads: {low: number, high: number}[] = [];
                for (const other of staffEntry.graphicalVoiceEntries) {
                    const note: any = (other as VexFlowVoiceEntry).vfStaveNote;
                    if (other.parentVoiceEntry.ParentVoice === gve.parentVoiceEntry.ParentVoice || other.parentVoiceEntry.IsGrace ||
                        !note?.getKeyProps || note.isRest() || note.osmdInvisible || note.getStave() !== rest.getStave()) {
                        continue;
                    }
                    const lines: number[] = note.getKeyProps().map((props: any) => props.line);
                    const head: {low: number, high: number} = {low: Math.min(...lines) - 0.5, high: Math.max(...lines) + 0.5};
                    if (restLeft >= note.getNoteHeadEndX() + gap || restRight <= note.getNoteHeadBeginX() ||
                        start - below >= head.high - 0.25 || start + above <= head.low + 0.25) { // (touching at most)
                        continue;
                    }
                    heads.push(head);
                }
                if (heads.length === 0) {
                    continue;
                }
                const chordLeft: number = VexFlowMeasure.leftOfChordAround(staffEntry, rest, start - below, start + above);
                if (chordLeft !== undefined) {
                    // (the rest's own ink: its box has the accidentals of its column)
                    const shift: number = chordLeft - 1 - rest.getNoteHeadEndX();
                    if (shift < 0 && rest.getNoteHeadBeginX() + shift >= this.leftEdgeBefore(staffEntry, rest)) {
                        const xShiftBefore: number = rest.getXShift();
                        rest.setXShift(xShiftBefore + shift);
                        rest.osmdBesideChord = {xShiftBefore, xShift: rest.getXShift()};
                        continue;
                    }
                }
                const middle: number = (Math.min(...heads.map(head => head.low)) + Math.max(...heads.map(head => head.high))) / 2;
                const side: number = start === middle ? rest.getStemDirection() : (start > middle ? 1 : -1);
                let line: number = start;
                for (let step: number = 0; step < 12 && heads.some(head =>
                    line - below < head.high + 0.25 && line + above > head.low - 0.25); step++) {
                    line += 0.5 * side;
                }
                if (line !== start) {
                    rest.setKeyLine(0, line);
                    rest.osmdClearedHeadLines = line - start;
                }
            }
        }
    }

    /** Makes room left of a chord with accidentals for the rest that clearPositionedRestsOfHeads() puts there: the accidentals take
     *  the room there is before a chord without them. Also left of the notes of two voices the rest has no room between.
     *  Called once the notes are made, before they are formatted. */
    private reserveRoomForRestsInChords(): void {
        for (const staffEntry of this.staffEntries) {
            const notes: any[] = staffEntry.graphicalVoiceEntries.filter(gve => !gve.parentVoiceEntry.IsGrace)
                .map(gve => (gve as VexFlowVoiceEntry).vfStaveNote).filter((note: any) => !!note?.getKeyProps);
            for (const rest of notes) {
                if (!rest.isRest() || !rest.osmdExplicitRest || rest.osmdInvisible || rest.osmdPositionedMeasureRest) {
                    continue;
                }
                const line: number = rest.getKeyLine(0);
                if (VexFlowMeasure.isRestBetweenVoices(rest, notes)) {
                    rest.setExtraLeftPx(rest.getGlyphWidth());
                    continue;
                }
                if (staffEntry === this.staffEntries[0]) {
                    continue; // (there is room after the barline)
                }
                if (notes.some(note => {
                    const lines: number[] = note.getKeyProps().map((props: any) => props.line);
                    const modifiers: any[] = note.getModifiers?.() ?? note.modifiers ?? [];
                    return !note.isRest() && lines.some(at => at < line) && lines.some(at => at > line) &&
                        !modifiers.some(modifier => modifier.getCategory?.() === "strokes") &&
                        modifiers.some(modifier => modifier.getCategory?.() === "accidentals" &&
                            Math.abs(lines[modifier.index] - line) < 2.5);
                })) {
                    rest.setExtraLeftPx(rest.getGlyphWidth());
                }
            }
        }
    }

    /** Whether the rest is on a line between the heads of two of the notes of other voices at its time, one over and one under it,
     *  with too little room for it between them. */
    private static isRestBetweenVoices(rest: any, notes: any[]): boolean {
        const line: number = rest.getKeyLine(0);
        let over: number = Infinity;
        let under: number = -Infinity;
        for (const note of notes) {
            if (note.isRest() || note.osmdInvisible || note.getStave() !== rest.getStave()) {
                continue;
            }
            const modifiers: any[] = note.getModifiers?.() ?? note.modifiers ?? [];
            if (modifiers.some(modifier => ["accidentals", "strokes"].includes(modifier.getCategory?.()))) {
                return false;
            }
            const lines: number[] = note.getKeyProps().map((props: any) => props.line);
            if (Math.min(...lines) > line) {
                over = Math.min(over, Math.min(...lines) - 0.5);
            } else if (Math.max(...lines) < line) {
                under = Math.max(under, Math.max(...lines) + 0.5);
            } else {
                return false;
            }
        }
        return over < Infinity && under > -Infinity && (line + rest.glyph.line_above > over || line - rest.glyph.line_below < under);
    }

    /** The left end of the one chord at the staff entry with heads both over and under the rest's line, with its accidentals beside
     *  the rest (which reaches from the line low to high); that of the notes of two voices, see isRestBetweenVoices(). Undefined
     *  without either, or where the chord has an arpeggio. */
    private static leftOfChordAround(staffEntry: GraphicalStaffEntry, rest: any, low: number, high: number): number {
        const line: number = rest.getKeyLine(0);
        const notes: any[] = staffEntry.graphicalVoiceEntries.filter(gve => !gve.parentVoiceEntry.IsGrace)
            .map(gve => (gve as VexFlowVoiceEntry).vfStaveNote)
            .filter((note: any) => !!note?.getKeyProps && !note.isRest() && !note.osmdInvisible && note.getStave() === rest.getStave());
        if (VexFlowMeasure.isRestBetweenVoices(rest, notes)) {
            return Math.min(...notes.map(note => note.getNoteHeadBeginX()));
        }
        for (const gve of staffEntry.graphicalVoiceEntries) {
            const note: any = (gve as VexFlowVoiceEntry).vfStaveNote;
            if (!note?.getKeyProps || note.isRest() || gve.parentVoiceEntry.IsGrace || note.osmdInvisible ||
                note.getStave() !== rest.getStave()) {
                continue;
            }
            const lines: number[] = note.getKeyProps().map((props: any) => props.line);
            if (!lines.some(at => at < line) || !lines.some(at => at > line)) {
                continue;
            }
            const modifiers: any[] = note.getModifiers?.() ?? note.modifiers ?? [];
            if (modifiers.some(modifier => modifier.getCategory?.() === "strokes")) {
                return undefined;
            }
            let left: number = note.getNoteHeadBeginX();
            for (const sign of modifiers) {
                if (sign.getCategory?.() !== "accidentals") {
                    continue;
                }
                const at: number = lines[sign.index];
                if (at - 1.5 >= high || at + 1.5 <= low) {
                    continue;
                }
                left = Math.min(left, note.getModifierStartXY(VF.Modifier.Position.LEFT, sign.index).x + sign.x_shift - sign.getWidth());
            }
            return left;
        }
        return undefined;
    }

    /** The right end of what stands before the staff entry on the rest's staff: the notes of the entry before it, or the start of
     *  the notes. */
    private leftEdgeBefore(staffEntry: GraphicalStaffEntry, rest: any): number {
        const stave: any = rest.getStave();
        let edge: number = stave ? stave.getNoteStartX() - 2 : Infinity;
        for (const gve of this.staffEntries[this.staffEntries.indexOf(staffEntry) - 1]?.graphicalVoiceEntries ?? []) {
            const note: any = (gve as VexFlowVoiceEntry).vfStaveNote;
            if (!note?.getNoteHeadEndX || note.getStave?.() !== stave) {
                continue;
            }
            const dots: number = (note.getModifiers?.() ?? []).filter((modifier: any) => modifier.getCategory?.() === "dots").length;
            const flag: boolean = note.hasFlag?.() && note.getStemDirection() === VF.Stem.UP;
            edge = Math.max(edge, note.getNoteHeadEndX() + 1 + (flag ? 8 : dots * 6));
        }
        return edge;
    }

    /** VexFlow lines the rests of a tuplet up with its notes. A rest before or after all of them stays on the middle line where the
     *  staff has one voice in the measure, as printed: before chords over the staff the rests went over the staff with them (Fauré,
     *  Elegie Op. 24, Piano m42-44: 32nd rests of triplets). Same as osmd-dart.
     *  @returns the function that puts them back on their lines, once the tuplet is made */
    private keepOuterTupletRests(notes: any[]): () => void {
        const voices: Set<Voice> = new Set();
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                if (gve.notes.some(note => note.sourceNote.PrintObject)) {
                    voices.add(gve.parentVoiceEntry.ParentVoice);
                }
            }
        }
        const isRest: (note: any) => boolean = (note: any): boolean => !!note?.isRest?.();
        const first: number = notes.findIndex(note => !isRest(note));
        let last: number = notes.length - 1;
        while (last >= 0 && isRest(notes[last])) {
            last--;
        }
        const kept: {rest: any, line: number}[] = [];
        if (voices.size === 1 && first >= 0) {
            notes.forEach((note, i) => {
                if ((i < first || i > last) && isRest(note) && note.getKeyLine && note.setKeyLine) {
                    kept.push({rest: note, line: note.getKeyLine(0)});
                }
            });
        }
        return () => {
            for (const {rest, line} of kept) {
                if (rest.getKeyLine(0) !== line) {
                    rest.setKeyLine(0, line);
                }
            }
        };
    }

    /**
     * The stems of a tremolo between two notes end on one line, as beamed stems do (Gould, Behind Bars: the strokes lie between
     * the stems like a beam). VexFlow ends each stem at its own length: a high note's stem down stayed in the staff while its
     * partner's reached below it, so the strokes could only slant from the lower notehead up to the short stem (Mozart, Bassoon
     * Concerto K.191 I, piano LH m1-4: B-flat2/F3 and B-flat3 half notes, which the print beams like eighths). The shorter stem is
     * lengthened until the tips are at most EngravingRules.TremoloBetweenNotesMaxSlant apart; the strokes stay short and clear of
     * the stems. Both notes in this measure, same stem direction, not grace notes. Same as osmd-dart.
     */
    private alignTremoloPairStems(): void {
        const maxSlantPx: number = this.rules.TremoloBetweenNotesMaxSlant * unitInPixels;
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                if (gve.parentVoiceEntry.IsGrace) {
                    continue;
                }
                for (const gNote of gve.notes) {
                    const tremolo: TremoloBetweenNotes = gNote.sourceNote.TremoloInfo?.tremoloBetweenNotes;
                    if (!tremolo || tremolo.stopNote !== gNote.sourceNote || !(tremolo.strokes > 0)) {
                        continue;
                    }
                    const startGNote: VexFlowGraphicalNote = this.rules.GNote(tremolo.startNote) as VexFlowGraphicalNote;
                    if (!startGNote?.vfnote || startGNote.parentVoiceEntry.parentStaffEntry.parentMeasure !== this ||
                        !(gNote as VexFlowGraphicalNote).vfnote) {
                        continue;
                    }
                    const start: any = startGNote.vfnote[0];
                    const stop: any = (gNote as VexFlowGraphicalNote).vfnote[0];
                    if (!(start instanceof VF.StaveNote) || !(stop instanceof VF.StaveNote) ||
                        !start.hasStem() || !stop.hasStem() || !start.getStem() || !stop.getStem() ||
                        start.getStemDirection() !== stop.getStemDirection()) {
                        continue;
                    }
                    // stems up: tips above (smaller y), stems down: tips below
                    const direction: number = start.getStemDirection();
                    const startTip: number = start.getStemExtents().topY;
                    const stopTip: number = stop.getStemExtents().topY;
                    const startShort: boolean = direction === VF.Stem.UP ? startTip > stopTip : startTip < stopTip;
                    const shortfall: number = Math.abs(startTip - stopTip) - maxSlantPx;
                    if (shortfall <= 0.01) {
                        continue;
                    }
                    const shortNote: any = startShort ? start : stop;
                    shortNote.setStemLength((VF.Stem as any).HEIGHT + shortNote.getStemExtension() + shortfall);
                    shortNote.getStem()?.setExtension(shortNote.getStemExtension());
                }
            }
        }
    }

    /** A <scoop> (a slide into the note from below, from no note) is a straight line rising from the lower left to the
     *  notehead's upper left edge, across the note's accidental: 3 staff spaces wide, 1.3 high (Nielsen, Clarinet Concerto
     *  Op.57 m426, the clarinet's Gb6). VexFlow has no such modifier. The line takes no room in the layout. As osmd_dart. */
    private drawScoops(ctx: Vex.IRenderContext): void {
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                if (!gve.parentVoiceEntry.Articulations.some(a => a.articulationEnum === ArticulationEnum.scoop && a.printObject)) {
                    continue;
                }
                const note: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                if (!(note instanceof VF.StaveNote) || note.isRest() || !note.getYs()?.length) {
                    continue;
                }
                const space: number = this.stave.getSpacingBetweenLines();
                // the lowest notehead's upper left edge
                const x: number = note.getAbsoluteX() + note.x_shift - 0.1 * space;
                const y: number = Math.max(...note.getYs()) - 0.35 * space;
                ctx.save();
                ctx.beginPath();
                ctx.setLineWidth(0.16 * space);
                ctx.moveTo(x - 3 * space, y + 1.3 * space);
                ctx.lineTo(x, y);
                ctx.stroke();
                ctx.restore();
            }
        }
    }

    /** A note with <stem>double</stem> (two parts in unison on one staff, a due: Weber, Bassoon Concerto Op. 75 I, horns m5-6,
     *  trumpets III m286) has a second stem on the other side, down from the notehead's left edge under an up stem, up from its
     *  right edge over a down stem, as long as its own. VexFlow draws one stem (the automatic direction). As osmd_dart. */
    private drawDoubleStems(ctx: Vex.IRenderContext): void {
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                const voiceEntry: VoiceEntry = gve.parentVoiceEntry;
                if (voiceEntry.StemDirectionXml !== StemDirectionType.Double || voiceEntry.IsGrace) {
                    continue;
                }
                const note: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                if (!(note instanceof VF.StaveNote) || note.isRest() || !(note as any).hasStem() || (note as any).beam ||
                    !note.getYs()?.length) {
                    continue;
                }
                const up: boolean = note.getStemDirection() === VF.Stem.UP;
                const ys: number[] = note.getYs();
                const top: number = Math.min(...ys);
                const bottom: number = Math.max(...ys);
                const extents: { topY: number, baseY: number } = note.getStemExtents();
                const length: number = Math.abs(extents.topY - extents.baseY);
                const width: number = (VF.Stem as any).WIDTH;
                const left: number = note.getAbsoluteX() + note.x_shift;
                // the other side's stem: down at the left edge, up at the right edge
                const x: number = up ? left + width / 2 : left + (note as any).getGlyphWidth() - width / 2;
                const y0: number = up ? top : bottom;
                const y1: number = up ? top + length : bottom - length;
                // (drawn as VexFlow draws a stem)
                ctx.save();
                ctx.beginPath();
                ctx.setLineWidth(width);
                ctx.moveTo(x, y0);
                ctx.lineTo(x, y1);
                ctx.stroke();
                ctx.restore();
            }
        }
    }

    /** Takes back what clearRestsOfCueNotes() and alignRestsInARow() did, before the rests are placed again. */
    private undoRestAlignment(): void {
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                const rest: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                if (rest?.osmdCueRestShift) {
                    rest.setXShift(rest.getXShift() - rest.osmdCueRestShift);
                    rest.osmdCueRestShift = undefined;
                }
                if (rest?.osmdAlignedRestLines) {
                    rest.setKeyLine(0, rest.getKeyLine(0) - rest.osmdAlignedRestLines);
                    rest.osmdAlignedRestLines = undefined;
                }
            }
        }
    }

    /**
     * A quarter or shorter rest of a full-size voice at a cue note of another voice, which it would lie on, goes to the side
     * of the cue note's head away from its stem, just clear of it. Cue notes are GraceNotes in VexFlow, outside the collisions
     * of StaveNote.format(), so the rest stayed on its line in the staff, over the cue note's head or stem (Bruch, Romanze
     * Op. 85, viola m36, m93-95, m100, m101). One that touches nothing keeps its line, as do rests the MusicXML puts on a line.
     * Same as osmd-dart (clearRestsOfCueNotes()).
     */
    private clearRestsOfCueNotes(): void {
        // A centered measure rest can cover the staccato of a later cue, even across tick contexts.
        const accents: any[] = [];
        for (const entry of this.staffEntries) {
            for (const gve of entry.graphicalVoiceEntries) {
                const note: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                if (note && gve.isCue && gve.notes[0].sourceNote.PrintObject &&
                    gve.parentVoiceEntry.Articulations.some(a => a.printObject && a.articulationEnum === ArticulationEnum.staccato) &&
                    note.getStemDirection() === VF.Stem.DOWN && Math.max(...note.getKeyProps().map((k: any) => k.line)) <= 2.5) {
                    accents.push(note);
                }
            }
        }
        for (const staffEntry of this.staffEntries) {
            const entries: VexFlowVoiceEntry[] = (staffEntry.graphicalVoiceEntries as VexFlowVoiceEntry[])
                .filter(gve => !gve.parentVoiceEntry.IsGrace && gve.notes[0]?.sourceNote.PrintObject && gve.vfStaveNote);
            for (const gve of entries) {
                const rest: any = gve.vfStaveNote;
                if (rest.isRest() && rest.isCenterAligned() && !rest.osmdExplicitRest && !rest.osmdInvisible &&
                    rest.getKeyLine(0) === 4 && accents.some(accent => accent.getStave() === rest.getStave() &&
                        Math.abs(accent.getAbsoluteX() + accent.getXShift() + accent.getGlyphWidth() / 2 -
                        (rest.getAbsoluteX() + rest.getXShift() + rest.getGlyphWidth() / 2)) < 11)) {
                    rest.setXShift(rest.getXShift() - 9);
                    rest.osmdCueRestShift = -9;
                }
            }
            const cues: any[] = entries.filter(gve => gve.isCue && !gve.notes[0].sourceNote.isRest())
                .map(gve => gve.vfStaveNote);
            if (cues.length !== 1) {
                continue;
            }
            const cue: any = cues[0];
            const lines: number[] = cue.getKeyProps().map((key: any) => key.line);
            for (const gve of entries) {
                const rest: any = gve.vfStaveNote;
                if (!rest.isRest() || gve.isCue || gve.notes[0].sourceNote.Length.RealValue > 0.375 ||
                    rest.osmdExplicitRest || rest.osmdInvisible || rest.isCenterAligned() || rest.getStave() !== cue.getStave()) {
                    continue;
                }
                const lineBeyondBeam: number = restLineBeyondCueBeam(rest, gve, cue, this.staffEntries);
                if (lineBeyondBeam !== undefined) {
                    rest.osmdAlignedRestLines = (rest.osmdAlignedRestLines ?? 0) + lineBeyondBeam - rest.getKeyLine(0);
                    rest.setKeyLine(0, lineBeyondBeam);
                    continue;
                }
                const isQuarter: boolean = rest.getDuration() === "4" || rest.getDuration() === "q";
                // A beam to a low note extends the stem beyond the nominal cue length.
                if (isQuarter && cue.beam && cue.getStemDirection() === VF.Stem.DOWN &&
                    Math.min(...lines) > rest.getKeyLine(0) + 1.5 &&
                    cue.beam.notes.some((n: any) => !n.isRest() && n.getKeyLine(0) <= rest.getKeyLine(0))) {
                    const shift: number = cue.getStemX() + 3 - rest.getAbsoluteX() - rest.getXShift();
                    if (shift > 0 && shift <= 10) {
                        rest.setXShift(rest.getXShift() + shift);
                        rest.osmdCueRestShift = shift;
                    }
                }
                const move: number = VexFlowMeasure.moveOffCueNote(rest.getKeyLine(0), isQuarter ? 1.5 : 1,
                    Math.min(...lines), Math.max(...lines), cue.getStemDirection() === VF.Stem.UP);
                if (move) {
                    rest.setKeyLine(0, rest.getKeyLine(0) + move);
                    rest.osmdAlignedRestLines = (rest.osmdAlignedRestLines ?? 0) + move;
                }
            }
        }
    }

    /** The lines a rest on line, reaching reach lines above and below it, moves off a cue note with its heads from low to high
     *  and its stem up or down. */
    public static moveOffCueNote(line: number, reach: number, low: number, high: number, stemUp: boolean): number {
        const head: number = 0.75; // half a cue note's head, and a quarter line of room
        const stem: number = 2.5;
        const bottom: number = low - (stemUp ? head : stem);
        const top: number = high + (stemUp ? stem : head);
        if (line + reach <= bottom || line - reach >= top) {
            return 0;
        }
        // to a whole or half line, away from the note
        return stemUp ? Math.floor((bottom - reach) * 2) / 2 - line : Math.ceil((top + reach) * 2) / 2 - line;
    }

    /**
     * Rests of a voice in a row, while another voice of the staff sounds, stand on one line, as engraved: the line of the one
     * that is furthest out. Each was only moved clear of the notes at its own time, so of three rests over a held note the
     * first stood over the staff, and the others in it, on the held note's tie (Glazunov, Elegie Op. 44, piano m71-72, and
     * m101, m103, where they went up in steps). Quarter rests and shorter ones, not those the MusicXML puts on a line
     * (display-step), nor under a beam; at most three lines out of the staff. Same as osmd-dart (alignRestsInARow()).
     */
    private alignRestsInARow(): void {
        const entriesOfVoice: Map<Voice, GraphicalVoiceEntry[]> = new Map();
        const sounding: { voice: Voice, start: number, end: number }[] = [];
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                const note: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                if (!note?.getKeyProps || !note.setKeyLine || gve.parentVoiceEntry.IsGrace || gve.notes.length === 0) {
                    continue;
                }
                const voice: Voice = gve.parentVoiceEntry.ParentVoice;
                if (!entriesOfVoice.has(voice)) {
                    entriesOfVoice.set(voice, []);
                }
                entriesOfVoice.get(voice).push(gve);
                // (cue notes: clearRestsOfCueNotes() places the rests at them)
                if (!note.isRest() && !note.osmdInvisible && !gve.isCue && note.getStave() === this.stave) {
                    const start: number = gve.parentVoiceEntry.Timestamp.RealValue;
                    sounding.push({ voice: voice, start: start, end: start + gve.notes[0].sourceNote.Length.RealValue });
                }
            }
        }
        const margin: number = 0.0001;
        for (const [voice, entries] of entriesOfVoice) {
            let run: any[] = [];
            const end: () => void = (): void => {
                const rests: any[] = run;
                run = [];
                if (rests.length < 2) {
                    return;
                }
                const lines: number[] = rests.map(rest => rest.getKeyLine(0));
                const highest: number = Math.max(...lines);
                const lowest: number = Math.min(...lines);
                // (half a line apart reads as one row: Bellini, Sogno d'infanzia m39, whose rests stay on the lines decided for them)
                if (highest - lowest < 1) {
                    return;
                }
                // on both sides of the middle line: to the side of the voice
                const up: boolean = lowest >= 3 || (highest > 3 && (rests[0].restSide ?? rests[0].getStemDirection()) === VF.Stem.UP);
                const target: number = up ? Math.min(highest, 8) : Math.max(lowest, -2);
                rests.forEach((rest, i) => {
                    const move: number = target - lines[i];
                    if (up ? move > 0 : move < 0) {
                        rest.setKeyLine(0, target);
                        rest.osmdAlignedRestLines = (rest.osmdAlignedRestLines ?? 0) + move;
                    }
                });
            };
            for (let i: number = 0; i < entries.length; i++) {
                const rest: any = (entries[i] as VexFlowVoiceEntry).vfStaveNote;
                if (!rest.isRest()) {
                    end();
                    continue;
                }
                const start: number = entries[i].parentVoiceEntry.Timestamp.RealValue;
                const length: number = entries[i].notes[0].sourceNote.Length.RealValue;
                const noteOf: (list: GraphicalVoiceEntry[]) => any = (list: GraphicalVoiceEntry[]): any =>
                    list.map(entry => (entry as VexFlowVoiceEntry).vfStaveNote).find(note => !note.isRest());
                const beam: any = noteOf(entries.slice(0, i).reverse())?.beam;
                if (length > 0.375 || /^(w|h|1|2|1\/2)$/.test(rest.getDuration()) ||
                    rest.osmdExplicitRest || rest.osmdInvisible || rest.isCenterAligned() || rest.getStave() !== this.stave ||
                    beam && beam === noteOf(entries.slice(i + 1))?.beam ||
                    !sounding.some(note => note.voice !== voice && note.start < start + length - margin && note.end > start + margin)) {
                    end();
                    continue;
                }
                run.push(rest);
            }
            end();
        }
    }

    /** Draws this measure's note content. */
    private drawNotes(ctx: Vex.IRenderContext): void {
        this.postFormatBeams();
        this.undoRestAlignment();
        undoRestsAmongVoices(this.staffEntries);
        this.clearRestsOfTheirBeams();
        this.clearRestsOfHeldNotes();
        this.centerPositionedMeasureRests();
        this.separateRestsFromCenteredMeasureRests();
        this.moveCenteredRestsClearOfSlurs();
        keepCueBeamsOffOtherVoices(this.staffEntries, this.stave);
        this.clearRestsOfCueNotes();
        placeRestsAmongVoices(this.staffEntries, this.stave);
        clearPositionedRestsOfArticulations(this.staffEntries, this.stave);
        this.alignRestsInARow();
        this.alignTremoloPairStems();
        // Draw all voices
        for (const voiceID in this.vfVoices) {
            if (this.vfVoices.hasOwnProperty(voiceID)) {
                ctx.save();
                this.vfVoices[voiceID].draw(ctx, this.stave);
                ctx.restore();
                // this.vfVoices[voiceID].tickables.forEach(t => t.getBoundingBox().draw(ctx));
                // this.vfVoices[voiceID].tickables.forEach(t => t.getBoundingBox().draw(ctx));
            }
        }
        this.drawDoubleStems(ctx);
        this.drawScoops(ctx);
        // Draw beams
        for (const voiceID in this.vfbeams) {
            if (this.vfbeams.hasOwnProperty(voiceID)) {
                for (const beam of this.vfbeams[voiceID]) {
                    beam.setContext(ctx).draw();
                }
            }
        }
        // Draw auto-generated beams from Beam.generateBeams()
        if (this.autoVfBeams) {
            for (const beam of this.autoVfBeams) {
                beam.setContext(ctx).draw();
            }
        }
        if (this.drawingForSkyline) {
            this.reserveCrossStaffBeamStems(ctx);
        }
        if (!this.isTabMeasure || this.rules.TupletNumbersInTabs) {
            if (this.autoTupletVfBeams) {
                for (const beam of this.autoTupletVfBeams) {
                    beam.setContext(ctx).draw();
                }
            }
            // Draw tuplets
            for (const voiceID in this.vftuplets) {
                if (this.vftuplets.hasOwnProperty(voiceID)) {
                    for (let i: number = 0; i < this.tuplets[voiceID].length; i++) {
                        const tuplet: Tuplet = this.tuplets[voiceID][i][0];
                        const vftuplet: VF.Tuplet = this.vftuplets[voiceID][i];
                        if (!vftuplet) {
                            // finalizeTuplets() makes no VexFlow tuplet for a tuplet with fewer than two notes to draw in this measure,
                            //   e.g. a cross-staff tuplet with one note in this staff, or a tuplet with invisible rests.
                            continue;
                        }
                        if (!tuplet.RenderTupletNumber ||
                            tuplet.ShowNumberNoneGivenInXml && this.rules.TupletNumberUseShowNoneXMLValue) {
                            // (vftuplet as any).numerator_glyphs_stored = [...(vftuplet as any).numerator_glyphs];
                            // (vftuplet as any).numerator_glyphs = [];
                            (vftuplet as any).RenderTupletNumber = false;
                        } else {
                            // issue with restoring glyphs (version without vexflowpatch): need to deep copy array, otherwise the reference is overwritten
                            // (vftuplet as any).numerator_glyphs = [...(vftuplet as any).numerator_glyphs_stored];
                            // (vftuplet as any).numerator_glyphs_stored = undefined;
                            (vftuplet as any).RenderTupletNumber = true;
                        }
                        this.applyTupletStaveBound(vftuplet);
                        // an unbracketed number under up-stems (over down-stems) at the middle of the noteheads
                        (vftuplet as any).numberXShift = VexFlowMeasure.tupletNumberHeadShift(vftuplet);
                        // ... and close to them, outside the staff
                        this.applyTupletNumberHeadSideYShift(vftuplet);
                        (vftuplet as any).bracketStartInset = this.tupletBracketStartInset(vftuplet);
                        this.drawTuplet(ctx, vftuplet, tuplet, voiceID);
                    }
                }
            }
        }

        // Draw ties
        for (const tie of this.vfTies) {
            if (tie instanceof VF.TabSlide) {
                continue; // rendered later in VexFlowMusicSheetDrawer.drawGlissandi(), when all staffline measures are rendered
            }
            const restoreStave: () => void = this.drawingForSkyline ? this.placeStaveOfTieStart(tie) : undefined;
            try {
                this.drawTie(tie, ctx);
            } finally {
                restoreStave?.();
            }
        }
    }

    private drawTie(tie: VF.StaveTie, ctx: Vex.IRenderContext): void {
        VexFlowMeasure.fitShortTieToNoteheads(tie);
        VexFlowMeasure.fitTieContinuationToSystemStart(tie);
        this.liftTieOverBeams(tie);
        VexFlowMeasure.passTieOverInk(tie);
        tie.setContext(ctx);
        const options: any = (tie as any).render_options;
        if (options.curve_by_length && !options.curve_lift && this.hasOpposingTie(tie)) {
            // Both arches must fit in the two spaces between the voices.
            const saved: any = { ...options };
            try {
                Object.assign(options, { curve_by_length: false, y_shift: 4.5, cp1: 4, cp2: 8 });
                tie.draw();
            } finally {
                Object.assign(options, saved);
            }
        } else {
            tie.draw();
        }
        // Vexflow draws the text of a tie, e.g. "H" of a hammer-on in a TAB staff (TabTie), after the tie's SVG group:
        //   move it into the group, so that hiding or coloring the tie includes it (VexFlowGraphicalNote.setVisible(), setColor()).
        const group: Element = (tie as any).getAttribute("el"); // undefined without SVG
        if (group?.nextSibling?.nodeName === "text") {
            group.appendChild(group.nextSibling);
        }
    }

    /**
     * Puts the stave of the measure a tie across the barline starts in where it is relative to this one, for the draw for the
     * sky and bottom line. There every stave starts at x = 0 (each measure is sampled by itself), so the tie was drawn
     * back from its end note to the x its start note has in its own measure: an arch over the notes in between, which slurs
     * and words of this measure went over (Quantz, Flute Concerto QV 5:174 II m55, the slur after the tied G5). osmd-dart's
     * sky line only has the tie's end there.
     * @returns A function that puts the stave back, undefined if the tie starts in this measure or without a note.
     */
    private placeStaveOfTieStart(tie: VF.StaveTie): () => void {
        const stave: any = (tie as any).first_note?.getStave?.();
        if (!stave || stave === this.stave) {
            return undefined;
        }
        const before: VexFlowMeasure = this.ParentStaffLine?.Measures.find(
            measure => (measure as VexFlowMeasure)?.getVFStave?.() === stave) as VexFlowMeasure;
        if (!before) {
            return undefined;
        }
        const { x, start_x, end_x } = stave;
        const shift: number = this.stave.getX() - x +
            (before.PositionAndShape.RelativePosition.x - this.PositionAndShape.RelativePosition.x) * unitInPixels;
        stave.x += shift;
        stave.start_x += shift;
        stave.end_x += shift;
        return () => { Object.assign(stave, { x, start_x, end_x }); };
    }

    /** Single heads a fifth apart with inward ties in the same horizontal interval. */
    private hasOpposingTie(tie: any): boolean {
        const onStaff: (t: any) => boolean = (t: any): boolean =>
            t.first_note?.getStave() === this.stave && t.last_note?.getStave() === this.stave &&
            t.first_note.getYs().length === 1 && t.last_note.getYs().length === 1 &&
            t.first_note.getYs()[0] === t.last_note.getYs()[0];
        if (!onStaff(tie)) {
            return false;
        }
        const direction: number = tie.direction || tie.last_note.getStemDirection();
        return this.vfTies.some((peer: any) =>
            peer !== tie && onStaff(peer) && (peer.direction || peer.last_note.getStemDirection()) === -direction &&
            Math.abs((peer.first_note.getYs()[0] - tie.first_note.getYs()[0]) * direction -
                2 * this.stave.getSpacingBetweenLines()) < 0.01 &&
            Math.max(tie.first_note.getTieRightX(), peer.first_note.getTieRightX()) <
            Math.min(tie.last_note.getTieLeftX(), peer.last_note.getTieLeftX()));
    }

    /** The space (staff spaces) between a tie and the beam it passes over, see liftTieOverBeams(). */
    public static readonly TieBeamClearance: number = 0.2;
    /** The most a tie lifted by liftTieOverBeams() rises over its ends (staff spaces). */
    public static readonly LiftedTieMaxHeight: number = 2;

    /** Arches a tie higher where another voice's beam between its two notes lies on its curve: the tie ran along the beam and
     * couldn't be told from it (Joachim, Hebräische Melodien Op.9 III, piano m177, the B flat over the eighths D E; Bruch,
     * Romanze Op.85, piano m6-7, the A over the eighths C D). The editions have the tie over the beam. A tie that would have to
     * rise more than LiftedTieMaxHeight stays as it is. Sets the tie's curve_lift; called before each draw. Same rule as
     * osmd-dart's liftTieOverBeams().
     */
    private liftTieOverBeams(tie: VF.StaveTie): void {
        const anyTie: any = tie as any;
        const first: any = anyTie.first_note;
        const last: any = anyTie.last_note;
        if (tie instanceof VF.TabTie || !anyTie.render_options.curve_by_length) {
            return;
        }
        anyTie.render_options.curve_lift = 0;
        if (!(first instanceof VF.StaveNote) || !(last instanceof VF.StaveNote)) {
            return;
        }
        const measures: VexFlowMeasure[] = [this];
        if ((first as any).getStave() !== this.stave) {
            // (the measure before stands at its own place only when the system is drawn)
            const before: VexFlowMeasure = this.ParentStaffLine?.Measures[this.ParentStaffLine.Measures.indexOf(this) - 1] as VexFlowMeasure;
            if (this.drawingForSkyline || before?.stave !== (first as any).getStave()) {
                return;
            }
            measures.push(before);
        }
        const space: number = this.stave.getSpacingBetweenLines();
        const direction: number = anyTie.direction ? anyTie.direction : last.getStemDirection(); // as StaveTie.draw()
        const options: any = anyTie.render_options;
        const firstX: number = first.getTieRightX() + options.tie_spacing;
        const lastX: number = last.getTieLeftX() + options.tie_spacing;
        const x0: number = firstX + options.first_x_shift;
        const x1: number = lastX + options.last_x_shift;
        const [cp1, cp2] = (VF.StaveTie as any).curveControlPoints(Math.abs(lastX - firstX));
        let lift: number = 0;
        for (const measure of measures) {
            const beams: any[] = [...(measure.autoVfBeams ?? []), ...(measure.autoTupletVfBeams ?? [])];
            for (const voiceID of Object.keys(measure.vfbeams ?? {})) {
                beams.push(...measure.vfbeams[voiceID]);
            }
            for (const beam of beams) {
                const notes: any[] = beam.getNotes();
                if (beam.unbeamable || beam.stem_direction !== -direction || notes.includes(first) || notes.includes(last) ||
                    notes.some(note => !(note instanceof VF.StaveNote) || (note as any).getStemDirection() !== beam.stem_direction ||
                        (note as any).getStave() !== measure.stave)) {
                    continue;
                }
                const beamX: number = notes[0].getStemX();
                const from: number = Math.max(beamX, x0);
                const to: number = Math.min(notes[notes.length - 1].getStemX(), x1);
                if (!(from < to)) {
                    continue;
                }
                const thickness: number = beam.render_options.beam_width * (1 + (beam.getBeamCount() - 1) * 1.5);
                for (let i: number = 0; i < anyTie.first_indices.length; i++) {
                    const y0: number = first.getYs()[anyTie.first_indices[i]] + options.y_shift * direction;
                    const y1: number = last.getYs()[anyTie.last_indices[i]] + options.y_shift * direction;
                    let onBeam: boolean = false;
                    let needed: number = 0;
                    for (let step: number = 0; step <= 8; step++) {
                        const x: number = from + (to - from) * step / 8;
                        const t: number = (x - x0) / (x1 - x0);
                        // how far a control point moves the curve there; the line between the ends; the beam's outer edge
                        const bulge: number = 2 * t * (1 - t);
                        const line: number = y0 + (y1 - y0) * t;
                        const beamY: number = beam.getSlopeY(x, beamX, beam.getBeamYToDraw(), beam.slope);
                        const beyond: number = direction * (beamY - line); // of the beam's outer edge from the line
                        onBeam ||= bulge * cp2 > beyond - thickness && bulge * cp1 < beyond;
                        needed = Math.max(needed, (beyond + VexFlowMeasure.TieBeamClearance * space) / Math.max(bulge, 1e-6) - cp1);
                    }
                    if (onBeam && (cp2 + needed) / 2 <= VexFlowMeasure.LiftedTieMaxHeight * space) {
                        lift = Math.max(lift, needed);
                    }
                }
            }
        }
        options.curve_lift = lift;
    }

    /** The most a tie under a new treble clef at the end of its first note's measure sinks under its ends to pass the clef's foot,
     *  see passTieOverInk() (staff spaces). */
    private static readonly ClefFootTieMaxHeight: number = 3.5;
    /** The most a tie rises over its ends to pass the grace notes before its last note, see passTieOverInk() (staff spaces). */
    public static readonly GraceTieMaxHeight: number = 3;

    /** Passes a tie over (under) the clef at the end of its first note's measure and over the grace notes before its last note.
     * A new clef puts the two heads at different heights, and the tie between them ran through it: it ends at the stem of the note
     * further from it then, where that points to the tie, as printed (Lalo, Cello Concerto III m92-93: from the D4 over the bass
     * staff over the treble clef to the beam of the D4 under the treble staff). It arches higher over the grace note (III m257, the
     * B flat tied over the slashed C5). One that would have to rise too much stays. Called before each draw, after
     * liftTieOverBeams(). Same rule as osmd-dart's passTieOverInk().
     */
    public static passTieOverInk(tie: VF.StaveTie): void {
        const anyTie: any = tie as any;
        const options: any = anyTie.render_options;
        options.first_y_shift = 0;
        options.last_y_shift = 0;
        const first: any = anyTie.first_note;
        const last: any = anyTie.last_note;
        if (tie instanceof VF.TabTie || !options.curve_by_length || !(first instanceof VF.StaveNote) || !(last instanceof VF.StaveNote) ||
            anyTie.first_indices.length !== 1 || anyTie.last_indices.length !== 1) {
            return;
        }
        const firstNote: any = first;
        const lastNote: any = last;
        const direction: number = anyTie.direction ? anyTie.direction : lastNote.getStemDirection(); // as StaveTie.draw()
        const space: number = lastNote.getStave().getSpacingBetweenLines();
        const yShift: number = options.y_shift * direction;
        const firstX: number = firstNote.getTieRightX() + options.tie_spacing;
        const lastX: number = lastNote.getTieLeftX() + options.tie_spacing;
        const headY0: number = firstNote.getYs()[anyTie.first_indices[0]];
        const headY1: number = lastNote.getYs()[anyTie.last_indices[0]];
        const [cp1, cp2] = (VF.StaveTie as any).curveControlPoints(Math.abs(lastX - firstX));

        // how much further out the control points have to be for the tie to pass y from left to right (not next to its ends, which
        //   hardly move)
        const needed: (left: number, right: number, y: number) => number = (left, right, y) => {
            const x0: number = firstX + options.first_x_shift;
            const x1: number = lastX + options.last_x_shift;
            const y0: number = headY0 + options.first_y_shift + yShift;
            const y1: number = headY1 + options.last_y_shift + yShift;
            let result: number = 0;
            for (let step: number = 0; step <= 8; step++) {
                const t: number = (left + (right - left) * step / 8 - x0) / (x1 - x0);
                if (t >= 0.08 && t <= 0.92) {
                    const beyond: number = direction * (y - y0 - (y1 - y0) * t);
                    result = Math.max(result, (beyond + VexFlowMeasure.TieBeamClearance * space) / (2 * t * (1 - t)) - cp1);
                }
            }
            return result;
        };
        const lift: (by: number, maxHeight: number) => void = (by, maxHeight) => {
            if (by > options.curve_lift && (cp2 + by) / 2 <= maxHeight * space) {
                options.curve_lift = by;
            }
        };

        const firstStave: any = firstNote.getStave();
        if (firstStave !== lastNote.getStave() && firstStave.endClef) {
            let left: number = firstStave.getNoteEndX();
            let right: number = firstStave.getX() + firstStave.getWidth();
            let y: number = direction < 0 ? firstStave.getYForLine(0) : firstStave.getYForLine(4) + 0.5 * space;
            const endClef: any = firstStave.getModifiers(VF.StaveModifier.Position.END).find((modifier: any) => modifier instanceof VF.Clef);
            // (an invisible one keeps the room of another staff's clef)
            const foot: boolean = direction > 0 && endClef?.type === "treble" && endClef.getStyle()?.fillStyle !== "#12345600";
            if (foot) {
                // (the treble clef's foot is below the staff, under the clef only: Brahms, Cello Sonata No. 1 III, piano left hand
                //   m109-110)
                left = endClef.getX() + 0.25 * endClef.getWidth();
                right = left + 0.5 * endClef.getWidth();
                y = firstStave.getYForLine(4) + 0.9 * space;
            }
            if (needed(left, right, y) > 0) {
                const stemShift: (note: any, headY: number, otherY: number) => number = (note, headY, otherY) => {
                    if (!note.hasStem() || note.getStemDirection() !== -direction || (headY - otherY) * direction > -space) {
                        return 0;
                    }
                    return note.getStemExtents().topY + direction * 0.5 * space - (headY + yShift);
                };
                options.first_y_shift = stemShift(firstNote, headY0, headY1);
                options.last_y_shift = stemShift(lastNote, headY1, headY0);
                if (options.first_y_shift) {
                    options.first_x_shift = firstNote.getStemX() - firstX;
                }
                if (options.last_y_shift) {
                    options.last_x_shift = lastNote.getStemX() - 0.1 * space - lastX;
                }
                lift(needed(left, right, y), foot ? VexFlowMeasure.ClefFootTieMaxHeight : VexFlowMeasure.LiftedTieMaxHeight);
            }
        }
        // [left, right, y] of each grace note, its flag or slash at its stem's end
        const graces: number[][] = [];
        for (const group of lastNote.getModifiers().filter((modifier: any) => modifier instanceof VF.GraceNoteGroup)) {
            for (const grace of (group as any).grace_notes ?? []) {
                if (!(grace instanceof VF.StaveNote)) {
                    continue;
                }
                const graceNote: any = grace;
                let y: number = direction < 0 ? Math.min(...graceNote.getYs()) : Math.max(...graceNote.getYs());
                y += direction * 0.35 * space;
                if (graceNote.hasStem() && graceNote.getStemDirection() === -direction) {
                    y = direction < 0 ? Math.min(y, graceNote.getStemExtents().topY) : Math.max(y, graceNote.getStemExtents().topY);
                }
                graces.push([graceNote.getNoteHeadBeginX(), graceNote.getNoteHeadEndX() + 0.8 * space, y]);
            }
        }
        if (graces.length === 0 || options.first_y_shift || options.last_y_shift) {
            return;
        }
        // the last end moves out too, so close to the grace note: an arch from the heads alone would be as high as it is wide
        let best: number = Infinity;
        let bestShift: number = 0;
        let bestLift: number = options.curve_lift;
        for (let step: number = 0; step <= 10; step++) {
            options.last_y_shift = direction * step * 0.25 * space;
            const by: number = Math.max(options.curve_lift, ...graces.map(([left, right, y]) => needed(left, right, y)));
            const height: number = (cp2 + by) / 2;
            const cost: number = height + 0.7 * step * 0.25 * space;
            if (height > VexFlowMeasure.GraceTieMaxHeight * space || cost >= best - 1e-6) {
                continue;
            }
            best = cost;
            bestShift = options.last_y_shift;
            bestLift = by;
        }
        options.last_y_shift = bestShift;
        options.curve_lift = bestLift;
    }

    /** Lets a tie between two close notes run over their note heads.
     * Vexflow draws a tie from the right side of its first note (after its dots and the room an ornament above it reserves)
     * to the left side of its last note. When the notes stand close, that gap is a few pixels: the tie shrinks to a dot or a
     * caret next to the note head and reads as a dot or a staccato (Couperin, Concerts Royaux III/4 m21 here; I/3 m21 and
     * II/2 m15 in the denser app layout). Accidentals of the last note stand in the gap too and can cover what is left of it
     * (III/4 m23 in the app, tie from voice 2 into a chord with a sharp).
     * When the visible part of the gap, from the tie start to the leftmost accidental of the last note's tick, is shorter
     * than Vexflow's short-tie cutoff (10 px, one staff space), the tie runs from the middle of the first note head to the
     * middle of the last one. An end stays at the note head's edge where the note's stem is on the tie's side (a stem-up
     * first note under a tie above, a stem-down last note over a tie below), and the start stays after a dotted first
     * note's dot where that dot is in the tie's way (the dot of a note on a line, above it, under a tie above). A tie past
     * the dot starts on the head too: between two dotted quarters a head apart (Sankey, Anywhere with Jesus m13 in the
     * app) it was a dot next to the down stem of its last note. In a chord with a second the ends are at the tie's own head,
     * displaced or not (Glazunov, Elegie Op.44, piano m64 in the app: three ties between the chords B3 F4 A4 B4 and F4 A4 B4
     * were dots); an end stays where Vexflow has it when the other head of the second is on the tie's side.
     * Sets the tie's first_x_shift/last_x_shift; called before each draw. Same rule as osmd-dart's fitShortTieToNoteheads().
     */
    public static fitShortTieToNoteheads(tie: VF.StaveTie): void {
        if (tie instanceof VF.TabTie) {
            return;
        }
        const anyTie: any = tie as any;
        const first: any = anyTie.first_note;
        const last: any = anyTie.last_note;
        if (!(first instanceof VF.StaveNote) || !(last instanceof VF.StaveNote)) {
            return;
        }
        anyTie.render_options.first_x_shift = 0;
        anyTie.render_options.last_x_shift = 0;
        const firstIndices: number[] = anyTie.first_indices ?? [0];
        const lastIndices: number[] = anyTie.last_indices ?? [0];
        const displaced: boolean = first.getExtraLeftPx() !== 0 || first.getExtraRightPx() !== 0 ||
            last.getExtraLeftPx() !== 0 || last.getExtraRightPx() !== 0;
        if (displaced && (firstIndices.length !== 1 || lastIndices.length !== 1)) {
            return;
        }
        const tieSpacing: number = anyTie.render_options.tie_spacing ?? 0;
        const firstX: number = first.getTieRightX() + tieSpacing;
        const lastX: number = last.getTieLeftX() + tieSpacing;
        const shortTieCutoff: number = 10; // StaveTie.renderTie()
        const direction: number = anyTie.direction ? anyTie.direction : last.getStemDirection(); // as StaveTie.draw()
        if (lastX - VexFlowMeasure.accidentalSpace(last) - firstX >= shortTieCutoff) {
            // A longer tie ends before an accidental its end would run through (a reminder at the tied note: Sullivan,
            //   A Wand'ring Minstrel I, chorus m103 and m105), if that leaves it one staff space.
            const beforeAccidental: number = VexFlowMeasure.endBeforeAccidental(last, lastIndices, direction);
            if (beforeAccidental !== undefined && beforeAccidental < lastX && beforeAccidental - firstX >= shortTieCutoff) {
                anyTie.render_options.last_x_shift = beforeAccidental - lastX;
            }
            // It starts after an accent it would run into, wider than the notehead, if that leaves it one staff space.
            const afterAccent: number = VexFlowMeasure.startAfterAccent(first, firstIndices, direction);
            if (afterAccent > firstX && lastX + anyTie.render_options.last_x_shift - afterAccent >= shortTieCutoff) {
                anyTie.render_options.first_x_shift = afterAccent - firstX;
            }
            return;
        }
        const firstOffset: number = VexFlowMeasure.headOffset(first, firstIndices[0]);
        const lastOffset: number = VexFlowMeasure.headOffset(last, lastIndices[0]);
        const firstBegin: number = first.getNoteHeadBeginX() + firstOffset;
        const firstEnd: number = first.getNoteHeadEndX() + firstOffset;
        let start: number = (firstBegin + firstEnd) / 2;
        if (VexFlowMeasure.secondInTheWay(first, firstIndices[0], direction) || first.isDotted() &&
            VexFlowMeasure.dotInTheWay(first, firstIndices, direction, anyTie.render_options.y_shift)) {
            start = firstX;
        } else if (direction < 0 && firstOffset === 0 && first.hasStem() && first.getStemDirection() === VF.Stem.UP) {
            start = firstEnd;
        }
        const lastBegin: number = last.getNoteHeadBeginX() + lastOffset;
        let end: number = (lastBegin + last.getNoteHeadEndX() + lastOffset) / 2;
        if (VexFlowMeasure.secondInTheWay(last, lastIndices[0], direction)) {
            end = lastX;
        } else if (direction > 0 && lastOffset === 0 && last.hasStem() && last.getStemDirection() === VF.Stem.DOWN) {
            end = lastBegin;
        }
        // Not from the head's middle through an accent on it (Schumann, Märchenbilder II, viola m81): after the accent, if that
        //   leaves the tie one staff space.
        const besideAccent: number = VexFlowMeasure.startAfterAccent(first, firstIndices, direction);
        if (besideAccent > start && end - besideAccent >= shortTieCutoff) {
            start = besideAccent;
        }
        if (end - start <= lastX - firstX) {
            return;
        }
        anyTie.render_options.first_x_shift = start - firstX;
        anyTie.render_options.last_x_shift = end - lastX;
    }

    /** How far (px) the accidentals of a note that a tie curved in [direction] to its heads [indices] would run through reach
     * left of the note heads, 0 if none does. The tie ends 0.7 spaces beside its head, where it comes in from further out; a
     * flat reaches further up than down. Same rule as osmd-dart's _accidentalSpaceInTheWay(). */
    private static accidentalSpaceInTheWay(note: any, indices: number[], direction: number): number {
        const space: number = note.getStave().getSpacingBetweenLines();
        const ys: number[] = note.getYs();
        let reach: number = 0;
        for (const accidental of note.getModifiers().filter((modifier: any) => modifier instanceof VF.Accidental)) {
            const [up, down]: number[] = ["b", "bb"].includes(accidental.type) ? [1.75, 0.7] : accidental.type === "##" ? [0.5, 0.5] : [1.4, 1.4];
            const y: number = ys[accidental.getIndex()];
            const inTheWay: boolean = indices.some(index => {
                const near: number = ys[index] + 0.75 * space * direction;
                const far: number = ys[index] + 1.1 * space * direction;
                return Math.min(near, far) < y + down * space && Math.max(near, far) > y - up * space;
            });
            if (inTheWay) {
                reach = Math.max(reach, 2 + accidental.getWidth() + Math.abs(accidental.getXShift()));
            }
        }
        return reach;
    }

    /** Where a tie curved in [direction] from the heads [indices] of a note starts right of the note's accent next to them on that
     * side, undefined if there is none. Same rule as osmd-dart's _startAfterAccent(). */
    private static startAfterAccent(note: any, indices: number[], direction: number): number | undefined {
        const space: number = note.getStave().getSpacingBetweenLines();
        const side: number = direction < 0 ? VF.Modifier.Position.ABOVE : VF.Modifier.Position.BELOW;
        let start: number = undefined;
        for (const accent of note.getModifiers().filter((modifier: any) => modifier instanceof VF.Articulation &&
            (modifier as any).type === "a>" && modifier.getPosition() === side)) {
            const extent: { right: number, top: number, bottom: number } = accent.getExtent();
            const near: number = direction < 0 ? extent.bottom : extent.top;
            if (indices.some(index => {
                const off: number = (near - note.getYs()[index]) * direction;
                return off > -0.5 * space && off < 1.5 * space;
            })) {
                start = Math.max(start ?? 0, (note.getNoteHeadBeginX() + note.getNoteHeadEndX()) / 2 + extent.right + 0.2 * space);
            }
        }
        return start;
    }

    /** Where a tie curved in [direction] to the heads [indices] of a note ends before an accidental it would run through
     * (accidentalSpaceInTheWay()), undefined if none is in its way. */
    private static endBeforeAccidental(note: any, indices: number[], direction: number): number | undefined {
        const reach: number = VexFlowMeasure.accidentalSpaceInTheWay(note, indices, direction);
        return reach > 0 ? note.getNoteHeadBeginX() - reach - 0.2 * note.getStave().getSpacingBetweenLines() : undefined;
    }

    /** How far (px) the note's head [index] is drawn from its undisplaced heads: on the other side of the stem for a displaced
     * one, as NoteHead.getAbsoluteX(). */
    private static headOffset(note: any, index: number): number {
        return note.note_heads[index]?.isDisplaced() ? (note.getGlyphWidth() - (VF.Stem as any).WIDTH / 2) * note.getStemDirection() : 0;
    }

    /** Whether the other head of a second is next to the note's head [index] on the side of a tie curved in [direction]. */
    private static secondInTheWay(note: any, index: number, direction: number): boolean {
        const ys: number[] = note.getYs();
        const space: number = note.getStave().getSpacingBetweenLines();
        return note.note_heads.some((head: any, i: number) => {
            const off: number = (ys[i] - ys[index]) * direction;
            return off > 0 && off < 0.75 * space && head.isDisplaced() !== note.note_heads[index]?.isDisplaced();
        });
    }

    /** Whether a head of the note is a third from one of its heads [indices] on the side of a tie curved in [direction]: a tie to
     * the middle of the head would run into it. */
    private static thirdInTheWay(note: any, indices: number[], direction: number): boolean {
        const ys: number[] = note.getYs();
        const space: number = note.getStave().getSpacingBetweenLines();
        return indices.some(index => ys.some(y => {
            const off: number = (y - ys[index]) * direction;
            return off > 0.75 * space && off < 1.25 * space;
        }));
    }

    /** Whether an augmentation dot of the first note's tick (all voices of the staff) is where a short tie from its heads
     * [indices], curved in [direction] and starting [yShift] px off them, passes: from half a space before the tie's ends to
     * half a space past its arch. See fitShortTieToNoteheads().
     */
    private static dotInTheWay(first: any, indices: number[], direction: number, yShift: number): boolean {
        const space: number = first.getStave().getSpacingBetweenLines();
        const dots: any[] = first.modifierContext?.getModifiers("dots") ?? [];
        for (const dot of dots) {
            const note: any = dot.getNote();
            if (dot.osmdHidden || !(note instanceof VF.StaveNote)) {
                continue;
            }
            const dotY: number = (note as any).getYs()[dot.getIndex()] + dot.dot_shiftY * space;
            for (const index of indices) {
                const off: number = (dotY - first.getYs()[index]) * direction - yShift;
                if (off > -0.5 * space && off < space) {
                    return true;
                }
            }
        }
        return false;
    }

    /** Lets the part of a tie continued at the start of a system run from after the clef and key signature to its note.
     * Vexflow draws a tie without a first note from the stave's note start x, the right edge of the last begin
     * modifier's box, to the left edge of the note head. At the start of a system that gap is about 1.2 staff spaces
     * and touches the key signature, so the part reads as a small curl behind the last accidental (24 Italian Songs,
     * Medium High, 23 Pietà, Signore m110 at app width 834; in 7 files 26 such ties on the web and in the app).
     * The part starts 0.3 staff spaces after the glyphs of the clef, key and time signature at the start of the stave
     * (Vexflow leaves 1 px, 0.1 spaces, after each accidental of a key signature, so 0.2 spaces after its box). When the
     * part is then shorter than SystemStartTieContinuationLength, it runs to the middle of the note head, as fitShortTieToNoteheads()
     * ends a short tie; the end stays at the note head's edge where the note's stem is on the tie's side (a stem-down
     * note under a tie below), and for displaced (second-interval) note heads, and where the chord's next head on the tie's side is a
     * third away (Schubert, Arpeggione Sonata I, piano m125: the tie under the D4 over the B3 ran into the B3). In front of
     * an accidental of the chord that it would run through it ends before that, where one staff space is left for it
     * (Herbert, I'm Falling in Love with Someone, piano m52).
     * Sets the tie's first_x_shift/last_x_shift; called before each draw. Same rule as osmd-dart's
     * fitTieContinuationToSystemStart().
     */
    public static fitTieContinuationToSystemStart(tie: VF.StaveTie): void {
        if (tie instanceof VF.TabTie) {
            return;
        }
        const anyTie: any = tie as any;
        const last: any = anyTie.last_note;
        if (anyTie.first_note || !(last instanceof VF.StaveNote)) {
            return;
        }
        anyTie.render_options.first_x_shift = 0;
        anyTie.render_options.last_x_shift = 0;
        const stave: any = last.getStave();
        const space: number = stave.getSpacingBetweenLines();
        const tieSpacing: number = anyTie.render_options.tie_spacing ?? 0;
        const firstX: number = stave.getTieStartX(); // as StaveTie.draw()
        const lastX: number = last.getTieLeftX() + tieSpacing;
        let start: number = firstX;
        let glyphsEnd: number = undefined;
        for (const modifier of stave.getModifiers(VF.StaveModifier.Position.BEGIN)) {
            if (modifier instanceof VF.Barline) {
                continue;
            }
            const trailing: number = modifier instanceof VF.KeySignature ? 0.1 * space : 0;
            const modifierEnd: number = modifier.getX() + modifier.getWidth() - trailing;
            glyphsEnd = glyphsEnd === undefined ? modifierEnd : Math.max(glyphsEnd, modifierEnd);
        }
        if (glyphsEnd !== undefined) {
            start = glyphsEnd + 0.3 * space;
        }
        const direction: number = anyTie.direction ? anyTie.direction : last.getStemDirection(); // as StaveTie.draw()
        const beforeAccidental: number = VexFlowMeasure.endBeforeAccidental(last, anyTie.last_indices ?? [0], direction);
        if (beforeAccidental !== undefined && beforeAccidental < lastX && beforeAccidental - start >= space - 1e-6) {
            anyTie.render_options.first_x_shift = start - firstX;
            anyTie.render_options.last_x_shift = beforeAccidental - lastX;
            return;
        }
        let end: number = lastX;
        // (SystemStartTieContinuationLength long where the measure made room for it, reserveFirstNoteRoom(): not shorter, whatever the rounding)
        if (lastX - start < VexFlowMeasure.SystemStartTieContinuationLength * space - 1e-6 &&
                        last.getExtraLeftPx() === 0 && last.getExtraRightPx() === 0) {
            if (VexFlowMeasure.thirdInTheWay(last, anyTie.last_indices ?? [0], direction)) {
                end = Math.min(lastX, last.getNoteHeadBeginX());
            } else if (!(direction > 0 && last.hasStem() && last.getStemDirection() === VF.Stem.DOWN)) {
                end = (last.getNoteHeadBeginX() + last.getNoteHeadEndX()) / 2;
            }
        }
        if (end - start <= 0) {
            return;
        }
        anyTie.render_options.first_x_shift = start - firstX;
        anyTie.render_options.last_x_shift = end - lastX;
    }

    /** Makes room before the first notes of a measure: at the start of a system for the parts of ties continued into them,
     * and in any measure for the dynamics between the staves before the stems of tremolos between the staves
     * (crossStaffTremoloDynamicShortfall()).
     * The part of a tie continued at the start of a system starts 0.3 staff spaces after the clef, key and time signature
     * (fitTieContinuationToSystemStart()), and Vexflow leaves about 1 staff space from there to the note. Where the part
     * can't run to the middle of the note head, i.e. where the note's stem is on the tie's side (a stem-down note under
     * a tie below) and for displaced (second-interval) note heads, it stayed 1 staff space long, a small curl behind the
     * key signature (24 Italian Songs, Medium High, 23 Pietà, Signore m78 at app width 834; Schumann, Myrthen: 51 such
     * ties on the web). The notes of the measure, on all its staves, start further right by as much as the shortest of
     * these parts needs to be SystemStartTieContinuationLength long, where no part needs it the measure stays as it was.
     * Called by MusicSystemBuilder for the first measure of a system, after its begin instructions were added, so before
     * its notes are formatted at the system's widths: the first tick of a measure is at the same x at every width
     * (Formatter.preFormat() distributes the space after it), so the notes as formatted for the measure's minimum width
     * (calculateMeasureXLayout()) tell where they will be. Same rule as osmd-dart's reserveFirstNoteRoom().
     * @param measures the measures of the source measure, one per visible staff.
     * @param isSystemStart whether the measure starts a system (the room for the ties).
     * @returns the room in units, also set as each measure's firstNoteRoom.
     */
    public static reserveFirstNoteRoom(measures: GraphicalMeasure[], isSystemStart: boolean): number {
        let shortfall: number = 0;
        for (const measure of measures) {
            if (measure instanceof VexFlowMeasure && !measure.isTabMeasure) {
                if (isSystemStart) {
                    shortfall = Math.max(shortfall, measure.systemStartTieShortfall());
                }
                shortfall = Math.max(shortfall, measure.crossStaffTremoloDynamicShortfall());
            }
        }
        const room: number = shortfall / unitInPixels;
        for (const measure of measures) {
            if (!(measure instanceof VexFlowMeasure)) {
                continue;
            }
            measure.firstNoteRoom = room;
            if (shortfall > 0) {
                // the staves' note start x was aligned (Stave.formatBegModifiers()), keep them aligned
                const stave: any = measure.stave;
                stave.setNoteStartX(stave.getNoteStartX() + shortfall);
            }
        }
        return room;
    }

    /** The room left of a dynamic between the staves before the stem of a tremolo between the staves, in staff spaces:
     *  from the measure's start (its barline, and the wedge or text ending there, CrossStaffExpressionClearance.TextGap) or
     *  its clef, key and time signature (beginGlyphsEnd()). */
    public static readonly CrossStaffTremoloDynamicLeftRoom: number = 0.5;
    /** The room right of it, to the stem, in staff spaces: the stem's ink (VexFlowMusicSheetDrawer.CrossStaffTremoloStemReach),
     *  the clearance's distance from it (CrossStaffExpressionClearance.Clearance) and a tenth more, so that the clearance
     *  leaves it there. */
    public static readonly CrossStaffTremoloDynamicRightRoom: number = 0.7;

    /** The x (Vexflow pixels) where the room before this measure's first notes starts: after the glyphs of its clef, key and
     *  time signature, else its start. A dynamic between the staves does not go over them (81sabo Sibelius, Violin Concerto
     *  III piano m261 at the start of a system on the web, 1024 wide: "mp" stayed on the stem, its way left blocked by the
     *  key signature of the lower staff). Same as osmd-dart. */
    public beginGlyphsEnd(): number {
        const stave: any = this.stave;
        let end: number = stave.getX();
        stave.getNoteStartX(); // formats the begin modifiers
        for (const modifier of stave.getModifiers(VF.StaveModifier.Position.BEGIN)) {
            if (modifier instanceof VF.Barline) {
                continue;
            }
            end = Math.max(end, modifier.getX() + modifier.getWidth());
        }
        return end;
    }

    public get beginGlyphsWidth(): number {
        return (this.beginGlyphsEnd() - this.stave.getX()) / unitInPixels;
    }

    /** The two staves of its instrument between which the stem of a note of a tremolo between the staves in one measure
     * crosses the room between them to the strokes (VexFlowMusicSheetDrawer.crossStaffTremoloBlock()): the lower staff's
     * note's stem up, or the upper staff's note's stem down when the lower staff's is down too (the strokes stand on its
     * tip). Undefined for another note, and for a stem down from the upper staff to the strokes under it (the stems towards
     * each other: the dynamics and wedges between the staves go under the strokes). See crossStaffTremoloDynamicShortfall();
     * same as osmd-dart. Also the staves between which the stem of a chord on several staves goes on from the note's part
     * (CrossStaffChord; Donizetti, Il Barcaiolo piano m42: "ff" at the start of a measure on the stem).
     */
    public static crossStaffTremoloStemStaves(note: GraphicalNote, rules: EngravingRules): { upper: Staff, lower: Staff } {
        const sourceNote: Note = note.sourceNote;
        const nextPart: VoiceEntry = CrossStaffChord.nextPart(sourceNote.ParentVoiceEntry);
        if (nextPart) {
            const own: Staff = sourceNote.ParentStaffEntry?.ParentStaff;
            const next: Staff = nextPart.ParentSourceStaffEntry?.ParentStaff;
            if (!own || !next || !((note as VexFlowGraphicalNote).vfnote?.[0] instanceof VF.StaveNote)) {
                return undefined;
            }
            return own.idInMusicSheet > next.idInMusicSheet ? { upper: next, lower: own } : { upper: own, lower: next };
        }
        const tremolo: TremoloBetweenNotes = sourceNote.TremoloInfo?.tremoloBetweenNotes;
        const stopNote: Note = tremolo?.stopNote;
        if (!tremolo || !stopNote || !(tremolo.strokes > 0)) {
            return undefined;
        }
        const other: Note = tremolo.startNote === sourceNote ? stopNote : stopNote === sourceNote ? tremolo.startNote : undefined;
        if (!other || other.SourceMeasure !== sourceNote.SourceMeasure) {
            return undefined;
        }
        const ownStaff: Staff = sourceNote.ParentStaffEntry?.ParentStaff;
        const otherStaff: Staff = other.ParentStaffEntry?.ParentStaff;
        if (!ownStaff || !otherStaff || ownStaff === otherStaff || ownStaff.ParentInstrument !== otherStaff.ParentInstrument) {
            return undefined;
        }
        const vfOwn: any = (note as VexFlowGraphicalNote).vfnote?.[0];
        const vfOther: any = (rules.GNote(other) as VexFlowGraphicalNote)?.vfnote?.[0];
        if (!(vfOwn instanceof VF.StaveNote) || !(vfOther instanceof VF.StaveNote) || !vfOwn.hasStem() || !vfOther.hasStem()) {
            return undefined;
        }
        const isLower: boolean = ownStaff.idInMusicSheet > otherStaff.idInMusicSheet;
        const crosses: boolean = isLower ? vfOwn.getStemDirection() === VF.Stem.UP :
            vfOwn.getStemDirection() === VF.Stem.DOWN && vfOther.getStemDirection() === VF.Stem.DOWN;
        if (!crosses) {
            return undefined;
        }
        return isLower ? { upper: otherStaff, lower: ownStaff } : { upper: ownStaff, lower: otherStaff };
    }

    /** The x (units from the staffline's left) of the rightmost stem of a tremolo between the staves that crosses the room
     * between the staves of the staffline's instrument at the timestamp in the source measure (crossStaffTremoloStemStaves()),
     * on the side of the staffline towards the other staff (below its staff for the upper one, above it for the lower);
     * undefined if none does. A wedge between the staves there starts right of it (MusicSheetCalculator): the dynamic it
     * started after went left of the stem (reserveFirstNoteRoom()), and the wedge started on the stem (81sabo Sibelius,
     * Violin Concerto III piano m261-264; the print starts the hairpins right of the stems, under the strokes). Same as
     * osmd-dart.
     */
    public static crossStaffTremoloStemXAt(staffLine: StaffLine, source: SourceMeasure, timestamp: Fraction, below: boolean,
                                           rules: EngravingRules): number {
        const staff: Staff = staffLine.ParentStaff;
        let found: number = undefined;
        for (const line of staffLine.ParentMusicSystem?.StaffLines ?? []) {
            if (line.ParentStaff?.ParentInstrument !== staff?.ParentInstrument) {
                continue;
            }
            for (const measure of line.Measures) {
                if (measure?.parentSourceMeasure !== source) {
                    continue;
                }
                for (const staffEntry of measure.staffEntries) {
                    if (Math.abs(staffEntry.relInMeasureTimestamp.RealValue - timestamp.RealValue) > 1e-6) {
                        continue;
                    }
                    for (const gve of staffEntry.graphicalVoiceEntries) {
                        for (const note of gve.notes) {
                            const staves: { upper: Staff, lower: Staff } = VexFlowMeasure.crossStaffTremoloStemStaves(note, rules);
                            if (!staves || (below ? staves.upper : staves.lower) !== staff) {
                                continue;
                            }
                            const vfNote: any = (note as VexFlowGraphicalNote).vfnote[0];
                            const x: number = VexFlowMusicSheetDrawer.staffLineNoteFrame(note as VexFlowGraphicalNote).x(vfNote.getStemX()) +
                                line.PositionAndShape.AbsolutePosition.x - staffLine.PositionAndShape.AbsolutePosition.x;
                            found = found === undefined ? x : Math.max(found, x);
                        }
                    }
                }
            }
        }
        return found;
    }

    /** The room in units between the wavy line of an arpeggio through both staves and the glyphs of a dynamic right of it. */
    public static readonly CrossStaffArpeggioDynamicRoom: number = 0.4;

    /** The x (units from the staffline's left) of the wavy line of an arpeggio that goes through the room between the staffline's
     * staff and the next one of its instrument (below it, or above it) at the timestamp in the source measure; undefined if none
     * does. A dynamic centred on the chord there lay on the line (Glazunov, Chant du ménestrel, piano m25; Bruch, Kol Nidrei,
     * piano m57): it starts right of it (VexFlowMusicSheetCalculator). Same as osmd-dart.
     */
    public static crossStaffArpeggioXAt(staffLine: StaffLine, source: SourceMeasure, timestamp: Fraction, below: boolean,
                                        rules: EngravingRules): number {
        const staff: Staff = staffLine.ParentStaff;
        if (!staff || !rules.RenderArpeggios) {
            return undefined;
        }
        for (const line of staffLine.ParentMusicSystem?.StaffLines ?? []) {
            if (line.ParentStaff?.ParentInstrument !== staff.ParentInstrument) {
                continue;
            }
            const entry: GraphicalStaffEntry = line.Measures.find(measure => measure?.parentSourceMeasure === source)?.staffEntries
                .find(se => Math.abs(se.relInMeasureTimestamp.RealValue - timestamp.RealValue) <= 1e-6);
            for (const gve of entry?.graphicalVoiceEntries ?? []) {
                const arpeggio: Arpeggio = gve.parentVoiceEntry?.Arpeggio;
                if (!arpeggio || arpeggio.parentVoiceEntry !== gve.parentVoiceEntry) {
                    continue;
                }
                const notes: VexFlowGraphicalNote[] = arpeggio.notes.map(note => rules.GNote(note) as VexFlowGraphicalNote)
                    .filter(note => (note?.vfnote?.[0] as any) instanceof VF.StaveNote);
                const lineOf: (note: VexFlowGraphicalNote) => StaffLine = note =>
                    note.parentVoiceEntry.parentStaffEntry.parentMeasure.ParentStaffLine;
                const staves: number[] = notes.map(note => lineOf(note)?.ParentStaff?.idInMusicSheet);
                if (!staves.includes(staff.idInMusicSheet) ||
                    !staves.some(id => below ? id > staff.idInMusicSheet : id < staff.idInMusicSheet)) {
                    continue;
                }
                let left: number = undefined;
                for (const note of notes) {
                    const x: number = (VF.Stroke as any).leftOfChords([note.vfnote[0]]);
                    if (x !== undefined) {
                        const relative: number = VexFlowMusicSheetDrawer.staffLineNoteFrame(note).x(x) +
                            lineOf(note).PositionAndShape.AbsolutePosition.x - staffLine.PositionAndShape.AbsolutePosition.x;
                        left = left === undefined ? relative : Math.min(left, relative);
                    }
                }
                return left;
            }
        }
        return undefined;
    }

    /** By how many pixels the stem of a note of this measure in a tremolo between the staves of its instrument
     * (VexFlowMusicSheetDrawer.crossStaffTremoloBlock()), where it crosses the room between the staves, is too near the
     * measure's start (after its clef, key and time signature, beginGlyphsEnd()) for a dynamic between the staves at the
     * note's time to go before it (0 if none is).
     * The drawing lengthens such a stem through the room between the staves to the strokes (crossStaffTremoloStemStaves()),
     * and a dynamic there at its time, centered on the note, lay on it; CrossStaffExpressionClearance moved it off sideways,
     * but not left of its measure's start (minLeft), and at the start of a measure the stem left it no room (81sabo
     * Sibelius, Violin Concerto III piano m261-264: "mp" "mf" under the right hand's staff on the stems of the left hand's
     * chords, stem up to the strokes under the right hand's staff; the print, S.9336, has them before the stems, the chords
     * moved right). The notes of the measure, on all its staves, start further right by as much as the dynamic's glyphs
     * (CrossStaffExpressionClearance.dynamicBox()) and CrossStaffTremoloDynamicLeftRoom and
     * CrossStaffTremoloDynamicRightRoom need, and VexFlowMusicSheetCalculator places the dynamic there, its glyphs
     * CrossStaffTremoloDynamicRightRoom before the stem. The dynamics between the staves: below the upper staff or above the
     * lower one, at the note's timestamp. Same rule as osmd-dart.
     */
    private crossStaffTremoloDynamicShortfall(): number {
        const source: SourceMeasure = this.parentSourceMeasure;
        if (!source) {
            return 0;
        }
        const stave: any = this.stave;
        let shortfall: number = 0;
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                for (const note of gve.notes) {
                    const staves: { upper: Staff, lower: Staff } = VexFlowMeasure.crossStaffTremoloStemStaves(note, this.rules);
                    const timestamp: Fraction = note.sourceNote.ParentStaffEntry?.Timestamp;
                    if (!staves || !timestamp) {
                        continue;
                    }
                    let width: number = 0;
                    for (const [staff, below] of [[staves.upper, true], [staves.lower, false]] as [Staff, boolean][]) {
                        for (const multi of source.StaffLinkedExpressions[staff.idInMusicSheet] ?? []) {
                            const dynamic: InstantaneousDynamicExpression = multi.InstantaneousDynamic;
                            if (!dynamic || (dynamic.Placement === PlacementEnum.Below) !== below ||
                                Math.abs(multi.Timestamp.RealValue - timestamp.RealValue) > 1e-6) {
                                continue;
                            }
                            const box: BoundingBox = VexFlowInstantaneousDynamicExpression.createLabel(dynamic, this.rules).PositionAndShape;
                            const glyphs: ClearanceBox = CrossStaffExpressionClearance.dynamicBox(
                                new ClearanceBox(box.BorderLeft, 0, box.BorderRight, 1), dynamic.DynamicExpression);
                            width = Math.max(width, glyphs.right - glyphs.left);
                        }
                    }
                    const vfOwn: any = (note as VexFlowGraphicalNote).vfnote[0];
                    // the note as formatted on a previous stave of this measure (it has a new stave since resetLayout())
                    if (width <= 0 || !vfOwn.getStave() || !vfOwn.getTickContext()) {
                        continue;
                    }
                    const stemX: number = vfOwn.getStemX() - vfOwn.getStave().getNoteStartX() + stave.getNoteStartX() - this.beginGlyphsEnd();
                    const need: number = (VexFlowMeasure.CrossStaffTremoloDynamicLeftRoom + width +
                        VexFlowMeasure.CrossStaffTremoloDynamicRightRoom) * unitInPixels;
                    shortfall = Math.max(shortfall, need - stemX);
                }
            }
        }
        return shortfall;
    }

    /** By how many pixels the shortest part of a tie continued into a first note of this measure would be shorter than
     * SystemStartTieContinuationLength, as fitTieContinuationToSystemStart() will draw it if this measure starts a system (0 if none is).
     */
    private systemStartTieShortfall(): number {
        const stave: any = this.stave;
        const space: number = stave.getSpacingBetweenLines();
        const noteStartX: number = stave.getNoteStartX();
        let start: number = noteStartX; // the tie start x of the stave, see fitTieContinuationToSystemStart()
        let glyphsEnd: number = undefined;
        for (const modifier of stave.getModifiers(VF.StaveModifier.Position.BEGIN)) {
            if (modifier instanceof VF.Barline) {
                continue;
            }
            const trailing: number = modifier instanceof VF.KeySignature ? 0.1 * space : 0;
            const modifierEnd: number = modifier.getX() + modifier.getWidth() - trailing;
            glyphsEnd = glyphsEnd === undefined ? modifierEnd : Math.max(glyphsEnd, modifierEnd);
        }
        if (glyphsEnd !== undefined) {
            start = glyphsEnd + 0.3 * space;
        }
        let shortfall: number = 0;
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                for (const note of gve.notes) {
                    const sourceNote: Note = note.sourceNote;
                    shortfall = Math.max(shortfall, this.continuedSlurShortfall(note, noteStartX, space));
                    const tie: Tie = sourceNote.NoteTie;
                    const index: number = tie ? tie.Notes.indexOf(sourceNote) : -1;
                    if (index <= 0 || !sourceNote.PrintObject) {
                        continue;
                    }
                    // a part of a tie continued from the previous system (MusicSheetCalculator.handleTie(), layoutGraphicalTie())
                    const previous: Note = tie.Notes[index - 1];
                    if (!previous.PrintObject || previous.SourceMeasure === this.parentSourceMeasure) {
                        continue;
                    }
                    const last: any = (note as VexFlowGraphicalNote).vfnote?.[0];
                    if (!(last instanceof VF.StaveNote) || !last.getStave() || !last.getTickContext()) {
                        continue;
                    }
                    // the note as formatted on a previous stave of this measure (it has a new stave since resetLayout())
                    const offset: number = noteStartX - last.getStave().getNoteStartX();
                    const lastX: number = last.getTieLeftX() + offset;
                    let end: number = lastX;
                    const placement: PlacementEnum = tie.getTieDirection(previous);
                    // as VexFlowMusicSheetCalculator.createStaveTie() and StaveTie.draw()
                    const direction: number = placement === PlacementEnum.Below ? 1 :
                        placement === PlacementEnum.Above ? -1 : last.getStemDirection();
                    const beforeAccidental: number =
                        VexFlowMeasure.endBeforeAccidental(last, [(note as VexFlowGraphicalNote).vfnote[1]], direction);
                    if (beforeAccidental !== undefined) {
                        shortfall = Math.max(shortfall, space - (beforeAccidental + offset - start));
                    }
                    if (lastX - start < VexFlowMeasure.SystemStartTieContinuationLength * space - 1e-6 &&
                        last.getExtraLeftPx() === 0 && last.getExtraRightPx() === 0) {
                        if (!(direction > 0 && last.hasStem() && last.getStemDirection() === VF.Stem.DOWN)) {
                            end = (last.getNoteHeadBeginX() + last.getNoteHeadEndX()) / 2 + offset;
                        }
                    }
                    shortfall = Math.max(shortfall, VexFlowMeasure.SystemStartTieContinuationLength * space - (end - start));
                }
            }
        }
        return shortfall;
    }

    /** The shortest, in staff spaces, the part of a tie continued from the previous system to a note at its start is drawn. At
     *  1.5 it still read as a small curl of the key signature next to the note (Romberg, Stouthearted Men, piano m69 and m71 in
     *  the app). As osmd-dart systemStartTieContinuationLength. */
    public static readonly SystemStartTieContinuationLength: number = 2;

    /** The length, in staff spaces, of the part of a slur continued from the previous system to a note at its start: from
     *  where the continued part starts to the middle of the note's head. With the note right after the key signature, the
     *  part was 1.6 spaces long and rose steeply from above the staff to the note, and the ornament over the note went up
     *  over it (Couperin, Concerts royaux II Air contrefugué m15, m31 and m54, II Air tendre m23 on the web). */
    public static readonly SystemStartSlurContinuationLength: number = 2.5;

    /** How much (Vexflow pixels) the part of a slur ending at [[note]] and continued from the previous system is shorter than
     *  SystemStartSlurContinuationLength; 0 for a note that ends no slur from an earlier measure. The part starts after the
     *  measure's begin instructions (GraphicalSlur.continuedPieceStartX(): beginInstructionsWidth), which the room reserved
     *  moves the notes away from. Same rule as osmd-dart. */
    private continuedSlurShortfall(note: GraphicalNote, noteStartX: number, space: number): number {
        const sourceNote: Note = note.sourceNote;
        const continued: boolean = sourceNote.PrintObject && (sourceNote.NoteSlurs ?? []).some(slur =>
            slur.EndNote === sourceNote && slur.StartNote && slur.StartNote.PrintObject &&
            slur.StartNote.SourceMeasure !== this.parentSourceMeasure);
        if (!continued) {
            return 0;
        }
        const last: any = (note as VexFlowGraphicalNote).vfnote?.[0];
        if (!(last instanceof VF.StaveNote) || !last.getStave() || !last.getTickContext()) {
            return 0;
        }
        // the note as formatted on a previous stave of this measure (it has a new stave since resetLayout()), relative to the
        //   measure's stave
        const stave: any = this.stave;
        const offset: number = noteStartX - last.getStave().getNoteStartX();
        const headCenter: number = (last.getNoteHeadBeginX() + last.getNoteHeadEndX()) / 2 + offset - stave.getX();
        const length: number = headCenter - this.beginInstructionsWidth * unitInPixels;
        return Math.max(0, VexFlowMeasure.SystemStartSlurContinuationLength * space - length);
    }

    /** How far left of the note's heads the accidentals of its tick reach (all voices of the staff share the tick's modifier context). */
    private static accidentalSpace(note: any): number {
        const accidentals: any[] = note.modifierContext?.getModifiers("accidentals") ?? [];
        let space: number = 0;
        for (const accidental of accidentals) {
            // drawn left of the note heads with 2 px padding (getModifierStartXY), its right edge shifted left by -x_shift
            const reach: number = 2 + accidental.getWidth() + Math.abs(accidental.getXShift());
            space = Math.max(space, reach);
        }
        return space;
    }

    /** Makes the beams drawn by draw() extend their notes' stems now, before the notes are drawn.
     * A Vexflow beam extends its notes' stems to reach it in Beam.postFormat(), which Beam.draw() calls, i.e. after the notes
     * were drawn. But a note's modifiers are placed from its stem as the note is drawn, e.g. an ornament above a stem-up note
     * (Ornament.draw() reads note.getStem().getExtents()). So the first draw of a measure, the one that measures the skyline
     * (SkyBottomLineCalculator), drew such an ornament from the unextended stem, lower than every later draw: the skyline missed
     * the ornament as rendered, and what was placed from the skyline could cover it, e.g. a fingering in Bach's Prelude BWV 847
     * m.34 (test_ornament_fingering_beamed_stem_up_bwv847_measure34).
     */
    private postFormatBeams(): void {
        const beams: VF.Beam[] = [...(this.autoVfBeams ?? [])];
        for (const voiceID in this.vfbeams) {
            if (this.vfbeams.hasOwnProperty(voiceID)) {
                beams.push(...this.vfbeams[voiceID]);
            }
        }
        if (!this.isTabMeasure || this.rules.TupletNumbersInTabs) { // see draw()
            beams.push(...(this.autoTupletVfBeams ?? []));
        }
        for (const beam of beams) {
            if ((beam as any).postFormatted) {
                continue;
            }
            for (const note of beam.getNotes()) {
                // The beam reads the notes' y values, which only follow the stave's current position once the notes are drawn
                //   (Voice.draw() sets their stave). E.g. OptimizeExtremeLedgerBeams compares them with the stave's lines.
                note.setStave(this.stave);
            }
            beam.postFormat();
            this.moveBeamClearOfInStaffClefs(beam);
        }
        this.moveGraceBeamsInsideBeams(beams);
    }

    /** The space (staff spaces) between the beam of grace notes and the beam of the notes they stand among, on the same side of
     *  the noteheads. */
    public static readonly GraceBeamClearance: number = 0.5;
    /** The least distance (staff spaces) of a grace note's beam from its head's centre when moveGraceBeamsInsideBeams() moves it. */
    public static readonly GraceBeamHeadDistance: number = 0.6;

    /**
     * Shortens the stems of beamed grace notes whose beam reaches the beam of the notes they stand among: over ledger lines
     * the notes' beam is as close to the heads as the grace notes' own, and the two ran into each other, so the beams couldn't
     * be counted (Vieuxtemps, Capriccio Op.55, m9, 10, 13, 17 and 18, two or three beams of the grace notes in the 16ths' beam).
     * The edition has the grace notes' beam GraceBeamClearance inside. The beam keeps its slope and moves toward its heads, not
     * closer than GraceBeamHeadDistance. As osmd-dart VexFlowMeasure._moveGraceBeamsInsideBeams().
     */
    private moveGraceBeamsInsideBeams(beams: VF.Beam[]): void {
        const space: number = this.stave.getSpacingBetweenLines();
        for (const graceBeam of beams as any[]) {
            const graces: any[] = graceBeam.getNotes();
            if (graces[0].getCategory() !== "gracenotes" || graceBeam.unbeamable || graceBeam.insideBeam) {
                continue;
            }
            graceBeam.insideBeam = true;
            let main: any;
            let group: any;
            for (const staffEntry of this.staffEntries) {
                for (const gve of staffEntry.graphicalVoiceEntries) {
                    const note: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                    const own: any = note?.getModifiers?.().find((modifier: any) => modifier.grace_notes?.includes(graces[0]));
                    if (own) {
                        main = note;
                        group = own;
                    }
                }
            }
            const beam: any = main?.beam;
            if (!beam || beam.unbeamable) {
                continue;
            }
            const notes: any[] = beam.getNotes();
            const index: number = notes.indexOf(main);
            const dir: number = beam.stem_direction;
            if (index < 1 || graceBeam.stem_direction !== dir || notes.some(note => note.getStave() !== this.stave) ||
                [...notes, ...graces].some(note => note.getStemDirection() !== dir)) {
                continue;
            }
            // the grace notes' place as GraceNoteGroup.draw() gives it (the notes' tick contexts are formatted)
            group.alignSubNotesWithNote(group.getGraceNotes(), main);
            // the beams between the note before and the main note
            const count: number = Math.max(1, Math.min(notes[index - 1].getGlyph().beam_count, main.getGlyph().beam_count));
            const beamWidth: number = beam.render_options.beam_width;
            const thickness: number = beamWidth + (count - 1) * beamWidth * 1.5;
            const graceWidth: number = graceBeam.render_options.beam_width;
            const graceThickness: number = graceWidth + (graceBeam.getBeamCount() - 1) * graceWidth * 1.5;
            const firstX: number = notes[0].getStemX();
            const graceFirstX: number = graces[0].getStemX();
            let shift: number = 0;
            let room: number = Infinity;
            for (const grace of graces) {
                const x: number = grace.getStemX();
                const inner: number = beam.getSlopeY(x, firstX, beam.getBeamYToDraw(), beam.slope) + dir * thickness;
                const graceLine: number = graceBeam.getSlopeY(x, graceFirstX, graceBeam.getBeamYToDraw(), graceBeam.slope);
                shift = Math.max(shift, dir * (inner - graceLine) + VexFlowMeasure.GraceBeamClearance * space);
                const head: number = dir === VF.Stem.UP ? Math.min(...grace.getYs()) : Math.max(...grace.getYs());
                room = Math.min(room, dir * (head - graceLine) - graceThickness - VexFlowMeasure.GraceBeamHeadDistance * space);
            }
            shift = Math.min(shift, room);
            if (shift <= 0) {
                continue;
            }
            for (const grace of graces) {
                const stem: any = grace.getStem?.();
                stem?.setExtension(stem.getExtension() - shift);
            }
        }
    }

    /** The clearance between a beam and an in-staff clef it passes, in staff spaces. */
    public static readonly BeamInStaffClefClearance: number = 0.5;

    /**
     * Moves a beam that runs through an in-staff clef between its notes away from the clef, by its stem direction: VexFlow
     * places a beam from its notes only, so a clef change inside a beamed group (drawn left of the note after it) could lie
     * under the beam, e.g. the F clef in the bass of Sibelius' violin concerto III m202/m204 (the beam from F1 up to a chord
     * in the G clef ran through the top of the F clef) or the G clef in the viola's quintuplets of Enescu's Konzertstück
     * m109 (the beam under the notes ran through the clef's lower loop); the printed scores keep the beam clear of the
     * clef (Sibelius: the beam above the F clef). The beam keeps its slope and moves
     * outward until it is BeamInStaffClefClearance staff spaces away from the clef's outline box: its stems are extended
     * (a post-formatted beam is drawn from its first stem's tip). Not for flat beams; only for
     * a beam whose notes are all on this stave (OSMD places cross-staff beams itself) that overlaps the clef, and
     * not where the move would take it into the heads on its far side. Same as
     * osmd-dart VexFlowMeasure._moveBeamClearOfInStaffClefs().
     */
    private moveBeamClearOfInStaffClefs(beam: VF.Beam): void {
        const b: any = beam;
        const notes: any[] = b.getNotes();
        if (b.unbeamable || b.render_options.flat_beams || notes.length < 2 ||
            notes.some(note => note.getStave() !== this.stave)) {
            return;
        }
        const firstX: number = notes[0].getStemX();
        const lastX: number = notes[notes.length - 1].getStemX();
        const dir: number = b.stem_direction;
        const space: number = this.stave.getSpacingBetweenLines();
        const beamWidth: number = b.render_options.beam_width;
        const thickness: number = beamWidth + (b.getBeamCount() - 1) * beamWidth * 1.5;
        const clearance: number = VexFlowMeasure.BeamInStaffClefClearance * space;
        const firstTipY: number = b.getBeamYToDraw();
        let shift: number = 0; // how far the beam moves by its stem direction (in pixels, positive = away from the notes)
        for (const voiceID in this.vfVoices) {
            if (!this.vfVoices.hasOwnProperty(voiceID)) {
                continue;
            }
            for (const tickable of this.vfVoices[voiceID].getTickables() as any[]) {
                for (const group of tickable.getModifiers?.() ?? []) {
                    if (group.getCategory?.() !== "notesubgroup") {
                        continue;
                    }
                    for (const clef of group.subNotes as any[]) {
                        if (clef.getCategory?.() !== "clefnote" || !clef.glyph?.bbox) {
                            continue;
                        }
                        // the clef's place as NoteSubGroup.draw() gives it (the notes' tick contexts are formatted)
                        clef.setStave(this.stave);
                        group.alignSubNotesWithNote(group.subNotes, tickable);
                        const box: any = clef.glyph.bbox;
                        const left: number = clef.getAbsoluteX() + box.getX();
                        const right: number = left + box.getW();
                        if (right <= firstX || left >= lastX) {
                            continue; // not between the beam's first and last stem
                        }
                        const top: number = this.stave.getYForLine(clef.clef.line) + box.getY();
                        const bottom: number = top + box.getH();
                        for (const x of [Math.max(left, firstX), Math.min(right, lastX)]) {
                            // (a post-formatted beam is drawn from its first stem's tip)
                            const line: number = b.getSlopeY(x, firstX, firstTipY, b.slope) - dir * shift;
                            // the beam block: from its line (at the stem tips) toward the notes by its thickness
                            const beamTop: number = dir === VF.Stem.UP ? line : line - thickness;
                            const beamBottom: number = dir === VF.Stem.UP ? line + thickness : line;
                            if (beamBottom <= top - clearance || beamTop >= bottom + clearance) {
                                continue;
                            }
                            shift += dir === VF.Stem.UP ? beamBottom - (top - clearance) : bottom + clearance - beamTop;
                        }
                    }
                }
            }
        }
        if (shift <= 0) {
            return;
        }
        // (a beam with stems in both directions lies between two groups of heads: away from the clef it ran through the
        //   heads on its far side, Joachim, Hebräische Melodien III m129, an F clef after the first of the beam's notes; the
        //   print leaves the beam between the heads)
        for (const note of notes) {
            if (note.isRest() || note.getStemDirection() === dir) {
                continue;
            }
            const line: number = b.getSlopeY(note.getStemX(), firstX, firstTipY, b.slope) - dir * shift;
            if (note.getYs().some((y: number) => dir * (line - y) < space / 2)) {
                return;
            }
        }
        for (const note of notes) {
            const stem: any = note.getStem?.();
            if (stem) {
                // a stem pointing like the beam grows by the move, one pointing the other way (from the beam's far side) shrinks
                stem.setExtension(stem.getExtension() + (note.getStemDirection() === dir ? shift : -shift));
            }
        }
    }

    /**
     * Does what draw() does to the notes besides drawing them: the beams extend their notes' stems (see postFormatBeams()),
     * and the notes are placed at their note heads (see correctNotePositions()). For the lazy reuse of a skyline
     * (SkyBottomLineCalculator.applyGeometricSkylineSideEffectsOnly()), which skips the draw of the skyline calculation:
     * the beams would extend the stems when the measure is drawn instead, at the stave's final position rather than the
     * skyline calculation's, so a few stems and beams would end a few trillionths of a pixel off where render() draws them.
     * Also what drawNotes() does to the notes of this fork: the rests in beams move clear of them (clearRestsOfTheirBeams()),
     * the rests of held notes move clear of them (clearRestsOfHeldNotes()),
     * and the notes of cross-staff beams follow the stave (refreshCrossStaffBeamNoteYs()).
     */
    public applyDrawSideEffects(): void {
        if (!this.MeasureRepeat) { // draw() draws the repeat sign instead of the notes then, see drawNotes()
            this.postFormatBeams();
            this.undoRestAlignment();
            undoRestsAmongVoices(this.staffEntries);
            this.clearRestsOfTheirBeams();
            this.clearRestsOfHeldNotes();
            this.centerPositionedMeasureRests();
            this.separateRestsFromCenteredMeasureRests();
            this.moveCenteredRestsClearOfSlurs();
            keepCueBeamsOffOtherVoices(this.staffEntries, this.stave);
            this.clearRestsOfCueNotes();
            placeRestsAmongVoices(this.staffEntries, this.stave);
            clearPositionedRestsOfArticulations(this.staffEntries, this.stave);
            this.alignRestsInARow();
            this.alignTremoloPairStems();
            this.refreshCrossStaffBeamNoteYs();
        }
        this.correctNotePositions();
    }

    /**
     * Gives the notes of this measure's cross-staff beams their y values on the stave where it is now, as drawing the voices
     * does (Voice.draw() sets each note's stave). The cross-staff beams are not among the beams of postFormatBeams(): the drawer
     * post-formats them between the placed staves (VexFlowMusicSheetDrawer.prepareCrossStaffBeams()). But the voice entry of
     * such a note gets its vertical borders from its y values (VexFlowVoiceEntry.crossStaffBeamNoteBox(), via
     * correctNotePositions()), so without the draw of the skyline calculation they stayed those of the stave's earlier position,
     * 100 pixels above the skyline calculation's (see SkyBottomLineCalculator.prepareMeasureForGeometricSkyline()): the curves
     * between the staves reserved their outer sides from the wrong stem tips, and a renderNext() batch reusing the sky and
     * bottom lines spaced the staves of the system differently from render() (Dichterliebe01, the piano's cross-staff slurs).
     */
    private refreshCrossStaffBeamNoteYs(): void {
        for (const beam of this.crossStaffBeams) {
            for (const note of (beam as any).notes as VF.StemmableNote[]) {
                if (note.getStave() === this.stave) {
                    note.setStave(this.stave);
                }
            }
        }
    }

    /**
     * Formats the voices of this measure's vertical measure, i.e. of all its staves (see VexFlowMusicSheetCalculator.formatMeasures()),
     * to the width of this measure's stave.
     * @param lastFormats For a series of formats, like the skyline calculation's (see SkyBottomLineCalculator), which formats every
     *   measure, and so each vertical measure once per staff: the last format of each vertical measure in the series.
     *   A format that would just repeat the last one of its vertical measure is skipped: it would compute the same result again
     *   (see isRepeatedFormat()). Without lastFormats, the measure is always formatted.
     */
    public format(lastFormats?: Map<SourceMeasure, IVerticalMeasureFormat>): void {
        // If this is the first stave in the vertical measure, call the format
        // method to set the width of all the voices
        if (this.formatVoices) {
            if (lastFormats && this.isRepeatedFormat(lastFormats)) {
                return;
            }
            // set the width of the voices to the current measure width:
            // (The width of the voices does not include the instructions (StaveModifiers))
            this.formatVoices((this.PositionAndShape.Size.width - this.beginInstructionsWidth - this.endInstructionsWidth) * unitInPixels, this);
        }

        // this.correctNotePositions(); // now done at the end of draw()
    }

    /**
     * Whether formatting this measure now would repeat the last format of its vertical measure in lastFormats: the same format
     * function (shared by the vertical measure's staves, unless they align rests differently) to the same width. The staves of
     * a vertical measure have the same width and aligned note start x (see Stave.formatBegModifiers()), so that's the rule,
     * and the repeated format would compute the same result, leaving the voices as they are. Otherwise, records this format
     * in lastFormats as the vertical measure's last one.
     * Never a repeat if the vertical measure has tablature: a tab note re-measures its width with the stave's current context
     * when it's drawn (TabNote.setStave()), which can change the result of the next format.
     * @param lastFormats the last format of each vertical measure in a series of formats.
     * @returns true if the format would be a repeat (and can be skipped), false if it was recorded as the last format.
     */
    private isRepeatedFormat(lastFormats: Map<SourceMeasure, IVerticalMeasureFormat>): boolean {
        const sourceMeasure: SourceMeasure = this.parentSourceMeasure;
        if (!sourceMeasure || sourceMeasure.VerticalMeasureList.some(measure => measure?.isTabMeasure)) {
            return false;
        }
        const stave: VF.Stave = this.getVFStave();
        const justifyWidth: number = (stave as any).getNoteJustifyWidth(); // the width VF.Formatter.formatToStave() formats to
        const lastFormat: IVerticalMeasureFormat = lastFormats.get(sourceMeasure);
        if (lastFormat?.formatVoices === this.formatVoices && lastFormat.justifyWidth === justifyWidth) {
            return true;
        }
        lastFormats.set(sourceMeasure, {formatVoices: this.formatVoices, justifyWidth: justifyWidth});
        return false;
    }

    /**
     * Places each note at the height of its drawn note head, relative to its voice entry, e.g. where a click finds it
     * (GraphicalMusicSheet.GetNearestNote()). A voice entry is at the top of its Vexflow note's bounding box (see
     * VexFlowVoiceEntry.applyBordersFromVexflow()), e.g. the stem tip of a note with its stem up, and stems differ in length:
     * the stems of grace notes and cue notes are shorter, those of 32nd notes longer.
     * A note's x: see VexFlowStaffEntry.calculateXPosition(). Called at the end of draw() (note.setIndex() needs to have been called).
     */
    public correctNotePositions(): void {
        if (this.isTabMeasure) {
            this.correctTabNotePositions();
            return; // TAB notes are on their strings
        }
        this.updateBeamedVoiceEntryBorders(); // before placing the notes relative to their voice entries
        // The note heads' y relative to the top line (the measure's y), from their lines on the stave: the y they got when drawn
        //   might be from another position of the stave, e.g. SkyBottomLineCalculator moves it, and can call this without drawing.
        const staveTopY: number = this.stave.getYForLine(0);
        // Iterate this measure's own staff entries. Going through
        // Voice.VoiceEntries instead would walk every entry that voice has in
        // the whole score, from a method that runs once per measure, so each
        // measure would re-position every note in the piece (quadratic in
        // measure count, and every pass after the first writes the same value).
        for (const gse of this.staffEntries) {
            for (const gve of gse.graphicalVoiceEntries) {
                const voiceEntryY: number = gse.PositionAndShape.RelativePosition.y + gve.PositionAndShape.RelativePosition.y;
                for (const graphicalNote of gve.notes) {
                    const gNote: VexFlowGraphicalNote = graphicalNote as VexFlowGraphicalNote;
                    if (gNote.sourceNote.isRest()) {
                        continue;
                        // rest positions are already fine.
                        // Doing the below for rests messes up the y-position calculation / bbox for non-rest note for some reason.
                        //   they were not in the voice's voice entries until #1612, so it didn't matter.
                    }
                    if (!gNote.vfnote) { // can happen were invisible, then multi rest measure. TODO fix multi rest measure not removed
                        continue;
                    }
                    // Note: grace notes are now included here (reached via the measure's graphical
                    // staff entries), unlike the old Voice.VoiceEntries walk that skipped them.
                    const noteHead: any = (gNote.vfnote[0] as any).note_heads?.[gNote.vfnoteIndex];
                    if (!noteHead) {
                        continue;
                    }
                    const noteHeadY: number = (this.stave.getYForNote(noteHead.getLine()) - staveTopY) / unitInPixels;
                    gNote.PositionAndShape.RelativePosition.y = noteHeadY - voiceEntryY;
                }
            }
        }
    }

    /**
     * Gives the voice entries of beamed notes the vertical borders of their stems as drawn, i.e. reaching the beam.
     * A voice entry gets its bounding box from its Vexflow note in VexFlowStaffEntry.calculateXPosition()
     * (VexFlowVoiceEntry.applyBordersFromVexflow()), before the beams extend their notes' stems to reach them
     * (postFormatBeams(), in draw() or applyDrawSideEffects()). So a beamed note's voice entry ended at its unextended stem tip,
     * short of the beam, and a slur on the stem side, which starts and ends at the voice entry's border
     * (GraphicalSlur.calculateStartAndEnd()), started on the stem under the beam and crossed the beam and what is above it,
     * e.g. a fingering (test_slur_above_beamed_stem_up_fingering_traumerei_measure3).
     */
    private updateBeamedVoiceEntryBorders(): void {
        const staveTopY: number = this.stave.getYForLine(0); // the notes are on the stave where it is now, see correctNotePositions()
        for (const gse of this.staffEntries) {
            for (const gve of gse.graphicalVoiceEntries as VexFlowVoiceEntry[]) {
                const vfStaveNote: any = gve.vfStaveNote;
                if (!vfStaveNote?.beam || !vfStaveNote.preFormatted || !vfStaveNote.getNoteHeadBeginX || gve.notes[0]?.sourceNote.isRest()) {
                    continue; // (like applyBordersFromVexflow(), not for a TabNote, and rest positions are already fine, see below)
                }
                gve.applyVerticalBordersFromVexflow(vfStaveNote.getBoundingBox(), staveTopY);
            }
        }
    }

    /**
     * Places each note of this TAB measure on its string, where its fret number is drawn.
     * The voice entry is placed on the string of its last note, and its notes relative to it, at its x (the right end of the widest
     * fret number, see VexFlowStaffEntry.calculateXPosition()). The voice entry's bounding box spans its notes, e.g. all strings of a chord.
     */
    private correctTabNotePositions(): void {
        const stringY: (note: GraphicalNote) => number = (note: GraphicalNote): number =>
            ((note.sourceNote as TabNote).DisplayedStringNumberTab - 1) * this.rules.TabStaffInterlineHeightForBboxes;
        // Measure-scoped, same reasoning as in correctNotePositions(): iterating Voice.VoiceEntries would walk every entry
        //   that voice has in the whole score, from a method that runs once per measure (quadratic in measure count).
        for (const gse of this.staffEntries) {
            for (const gve of gse.graphicalVoiceEntries) {
                // rests and invalid tab notes (without string) keep their positions
                const notesOnStrings: GraphicalNote[] = gve.notes.filter((note: GraphicalNote) => (note.sourceNote as TabNote).DisplayedStringNumberTab >= 0);
                if (notesOnStrings.length === 0) {
                    continue;
                }
                const entryY: number = stringY(notesOnStrings[notesOnStrings.length - 1]);
                gve.PositionAndShape.RelativePosition.y = entryY;
                for (const note of notesOnStrings) {
                    note.PositionAndShape.RelativePosition.y = stringY(note) - entryY;
                }
                // The box now, not only in BoundingBox.calculateTopBottomBorders() at the end of the layout: slurs are placed before that
                //   (GraphicalSlur.calculateStartAndEnd()), and a slur on a chord would get this box only on the next render.
                gve.PositionAndShape.calculateBoundingBox();
            }
        }
    }

    /**
     * Returns all the voices that are present in this measure
     */
    public getVoicesWithinMeasure(): Voice[] {
        const voices: Voice[] = [];
        for (const gse of this.staffEntries) {
           for (const gve of gse.graphicalVoiceEntries) {
                if (voices.indexOf(gve.parentVoiceEntry.ParentVoice) === -1) {
                    voices.push(gve.parentVoiceEntry.ParentVoice);
                }
            }
        }
        return voices;
    }

    /**
     * Returns all the graphicalVoiceEntries of a given Voice.
     * @param voice the voice for which the graphicalVoiceEntries shall be returned.
     */
    public getGraphicalVoiceEntriesPerVoice(voice: Voice): GraphicalVoiceEntry[] {
        const voiceEntries: GraphicalVoiceEntry[] = [];
        for (const gse of this.staffEntries) {
           for (const gve of gse.graphicalVoiceEntries) {
                if (gve.parentVoiceEntry.ParentVoice === voice) {
                    voiceEntries.push(gve);
                }
            }
        }
        return voiceEntries;
    }

    /**
     * Finds the gaps between the existing notes within a measure.
     * Problem here is, that the graphicalVoiceEntry does not exist yet and
     * that Tied notes are not present in the normal voiceEntries.
     * To handle this, calculation with absolute timestamps is needed.
     * And the graphical notes have to be analysed directly (and not the voiceEntries, as it actually should be -> needs refactoring)
     * @param voice the voice for which the ghost notes shall be searched.
     */
    protected getRestFilledVexFlowStaveNotesPerVoice(voice: Voice): GraphicalVoiceEntry[] {
        let latestVoiceTimestamp: Fraction;
        let gvEntries: GraphicalVoiceEntry[] = this.getGraphicalVoiceEntriesPerVoice(voice);
        for (let idx: number = 0; idx < gvEntries.length; idx++) {
            const gve: GraphicalVoiceEntry = gvEntries[idx];
            if (gve.parentVoiceEntry?.IsGrace && !(gve as VexFlowVoiceEntry).isStandAloneGrace) {
                // Grace notes attached before or after a main note take no time of their own,
                // including a GraceNoteGroup attached to a main note of another voice.
                continue;
            }
            if ((gve as VexFlowVoiceEntry).isStandAloneGrace) {
                // stand-alone grace notes are tickables of their voice at their time. Those at one time take their vexflow ticks
                //   one after the other, fitted into the time until the next entry of the voice (or the measure end): so the voice
                //   is as long as the measure, and a later note of the voice stays aligned with the other voices.
                const graceStart: Fraction = gve.notes[0].sourceNote.getAbsoluteTimestamp();
                const voiceEnd: Fraction = latestVoiceTimestamp ?? this.parentSourceMeasure.AbsoluteTimestamp;
                const gapBeforeGrace: Fraction = Fraction.minus(graceStart, voiceEnd);
                if (gapBeforeGrace.RealValue > 0) {
                    const ghostGves: VexFlowVoiceEntry[] = this.createGhostGves(gapBeforeGrace);
                    gvEntries.splice(idx, 0, ...ghostGves);
                    idx += ghostGves.length;
                }
                let lastGraceIndex: number = idx;
                while ((gvEntries[lastGraceIndex + 1] as VexFlowVoiceEntry)?.isStandAloneGrace &&
                    gvEntries[lastGraceIndex + 1].notes[0].sourceNote.getAbsoluteTimestamp().Equals(graceStart)) {
                    lastGraceIndex++;
                }
                const nextEntry: GraphicalVoiceEntry = gvEntries.slice(lastGraceIndex + 1).find(
                    (entry: GraphicalVoiceEntry) => !entry.parentVoiceEntry?.GraceAfterMainNote);
                const graceTime: Fraction = Fraction.max(graceStart, voiceEnd);
                let nextTime: Fraction = nextEntry ? nextEntry.notes[0].sourceNote.getAbsoluteTimestamp() :
                    Fraction.plus(this.parentSourceMeasure.AbsoluteTimestamp, this.parentSourceMeasure.Duration);
                const tickables: VF.Tickable[] = gvEntries.slice(idx, lastGraceIndex + 1).map(
                    (grace: GraphicalVoiceEntry) => (grace as VexFlowVoiceEntry).vfStaveNote);
                if (this.isTabMeasure && nextEntry?.notes[0].sourceNote.isRest() && nextTime.Equals(graceTime)) {
                    // A TAB rest is invisible and cannot carry a GraceNoteGroup. Fit the grace notes and its ghost notes
                    // into the rest's time, so drawing the grace notes before the rest doesn't delay the following notes.
                    tickables.push(...(nextEntry as VexFlowVoiceEntry).vfGhostNotes);
                    nextTime = Fraction.plus(nextTime, nextEntry.notes[0].sourceNote.Length);
                }
                const graceTicks: VF.Fraction = this.fitTicks(tickables, Fraction.minus(nextTime, graceTime));
                latestVoiceTimestamp = Fraction.plus(graceTime, new Fraction(graceTicks.numerator, graceTicks.denominator * VF.RESOLUTION));
                idx = lastGraceIndex;
                continue;
            }
            const gNotesStartTimestamp: Fraction = gve.notes[0].sourceNote.getAbsoluteTimestamp();
            // find the voiceEntry end timestamp:
            let gNotesEndTimestamp: Fraction = new Fraction();
            for (const graphicalNote of gve.notes) {
                const noteEnd: Fraction  = Fraction.plus(graphicalNote.sourceNote.getAbsoluteTimestamp(), graphicalNote.sourceNote.Length);
                if (gNotesEndTimestamp.lt(noteEnd)) {
                    gNotesEndTimestamp = noteEnd;
                }
            }

            // check if this voice has just been found the first time:
            if (!latestVoiceTimestamp) {
                // if this voice is new, check for a gap from measure start to the start of the current voice entry:
                const gapFromMeasureStart: Fraction = Fraction.minus(gNotesStartTimestamp, this.parentSourceMeasure.AbsoluteTimestamp);
                if (gapFromMeasureStart.RealValue > 0) {
                    log.trace(`Ghost Found at start (measure ${this.MeasureNumber})`); // happens too often for valid measures to be logged to debug
                    const ghostGves: GraphicalVoiceEntry[] = this.createGhostGves(gapFromMeasureStart);
                    gvEntries.splice(0, 0, ...ghostGves);
                    idx += ghostGves.length;
                }
            } else {
                // get the length of the empty space between notes:
                const inBetweenLength: Fraction = Fraction.minus(gNotesStartTimestamp, latestVoiceTimestamp);

                if (inBetweenLength.RealValue > 0) {
                    log.trace(`Ghost Found in between (measure ${this.MeasureNumber})`); // happens too often for valid measures to be logged to debug
                    const ghostGves: VexFlowVoiceEntry[] = this.createGhostGves(inBetweenLength);
                    // add elements before current element:
                    gvEntries.splice(idx, 0, ...ghostGves);
                    // and increase index, as we added elements:
                    idx += ghostGves.length;
                }
            }

            // finally set the latest timestamp of this voice to the end timestamp of the longest note in the current voiceEntry:
            latestVoiceTimestamp = gNotesEndTimestamp;
        }

        const measureEndTimestamp: Fraction = Fraction.plus(this.parentSourceMeasure.AbsoluteTimestamp, this.parentSourceMeasure.Duration);
        if (!latestVoiceTimestamp) {
            // A voice containing only attached grace notes has no entry that takes time
            // (e.g. cross-staff grace notes in Debussy_Mandoline): fill from the measure start.
            latestVoiceTimestamp = this.parentSourceMeasure.AbsoluteTimestamp;
        }
        const restLength: Fraction = Fraction.minus(measureEndTimestamp, latestVoiceTimestamp);
        if (restLength.RealValue > 0) {
            // fill the gap with a rest ghost note
            // starting from lastFraction
            // with length restLength:
            log.trace(`Ghost Found at end (measure ${this.MeasureNumber})`); // happens too often for valid measures to be logged to debug
            const ghostGves: VexFlowVoiceEntry[] = this.createGhostGves(restLength);
            gvEntries = gvEntries.concat(ghostGves);
        }
        return gvEntries;
    }

    /**
     * Reduces the vexflow ticks of the given tickables in proportion if they don't fit into the available time,
     * unless there is no time available.
     * @returns the ticks the tickables take together
     */
    private fitTicks(tickables: VF.Tickable[], availableTime: Fraction): VF.Fraction {
        const ticks: VF.Fraction = new VF.Fraction(0, 1);
        for (const tickable of tickables) {
            if (tickable.getTicks().denominator === 0) {
                tickable.getTicks().denominator = 1; // see graphicalMeasureCreatedCalculations() (#1073)
            }
            ticks.add(tickable.getTicks().numerator, tickable.getTicks().denominator).simplify();
        }
        const availableTicks: VF.Fraction =
            new VF.Fraction(availableTime.GetExpandedNumerator() * VF.RESOLUTION, availableTime.Denominator).simplify();
        if (availableTicks.value() <= 0 || ticks.value() <= availableTicks.value()) {
            return ticks;
        }
        for (const tickable of tickables) {
            // its ticks * available ticks / ticks of all the tickables
            tickable.getTicks().multiply(availableTicks.numerator * ticks.denominator, availableTicks.denominator * ticks.numerator).simplify();
        }
        return availableTicks;
    }

    private createGhostGves(duration: Fraction): VexFlowVoiceEntry[] {
        const vfghosts: VF.GhostNote[] = VexFlowConverter.GhostNotes(duration);
        const ghostGves: VexFlowVoiceEntry[] = [];
        for (const vfghost of vfghosts) {
            const ghostGve: VexFlowVoiceEntry = new VexFlowVoiceEntry(undefined, undefined, this.rules);
            ghostGve.vfStaveNote = vfghost;
            ghostGves.push(ghostGve);
        }
        return ghostGves;
    }

    /**
     * Add a note to a beam
     * @param graphicalNote
     * @param beam
     */
    public handleBeam(graphicalNote: GraphicalNote, beam: Beam): void {
        const voiceID: number = graphicalNote.sourceNote.ParentVoiceEntry.ParentVoice.VoiceId;
        let beams: [Beam, VexFlowVoiceEntry[]][] = this.beams[voiceID];
        if (!beams) {
            beams = this.beams[voiceID] = [];
        }
        let data: [Beam, VexFlowVoiceEntry[]];
        for (const mybeam of beams) {
            if (mybeam[0] === beam) {
                data = mybeam;
            }
        }
        if (!data) {
            data = [beam, []];
            beams.push(data);
        }
        const parent: VexFlowVoiceEntry = graphicalNote.parentVoiceEntry as VexFlowVoiceEntry;
        if (data[1].indexOf(parent) < 0) {
            data[1].push(parent);
        }
    }

    public handleTuplet(graphicalNote: GraphicalNote, tuplet: Tuplet): void {
        const voiceID: number = graphicalNote.sourceNote.ParentVoiceEntry.ParentVoice.VoiceId;
        // use the passed tuplet (a note can belong to multiple nested tuplets); previously this was overridden
        // with the note's single NoteTuplet, which collapsed nested tuplets onto only their innermost tuplet.
        const currentTupletBuilder: [Tuplet, VexFlowVoiceEntry[]] = this.tupletBuilder(voiceID, tuplet);
        const parent: VexFlowVoiceEntry = graphicalNote.parentVoiceEntry as VexFlowVoiceEntry;
        if (currentTupletBuilder[1].indexOf(parent) < 0) {
            currentTupletBuilder[1].push(parent);
        }
    }

    /** The builder (tuplet, its voice entries in this measure) of a tuplet of a voice, made when missing. */
    private tupletBuilder(voiceID: number, tuplet: Tuplet): [Tuplet, VexFlowVoiceEntry[]] {
        let tuplets: [Tuplet, VexFlowVoiceEntry[]][] = this.tuplets[voiceID];
        if (!tuplets) {
            tuplets = this.tuplets[voiceID] = [];
        }
        for (const t of tuplets) {
            if (t[0] === tuplet) {
                return t;
            }
        }
        const builder: [Tuplet, VexFlowVoiceEntry[]] = [tuplet, []];
        tuplets.push(builder);
        return builder;
    }

    /**
     * Takes the voice entries of a tuplet crossing the staves from another staff's measure (see crossStaffTupletOwner()):
     * this measure draws it, with all its notes. A VexFlow tuplet already made of this measure's share alone is made
     * again (completeCrossStaffTuplets(), called by that measure once its notes exist).
     */
    private adoptCrossStaffTupletEntries(voiceID: number, tuplet: Tuplet, entries: VexFlowVoiceEntry[]): void {
        const builder: [Tuplet, VexFlowVoiceEntry[]] = this.tupletBuilder(voiceID, tuplet);
        for (const entry of entries) {
            if (builder[1].indexOf(entry) < 0) {
                builder[1].push(entry);
            }
        }
        const index: number = this.tuplets[voiceID].indexOf(builder);
        const vftuplet: VF.Tuplet = this.vftuplets[voiceID]?.[index];
        if (vftuplet) {
            (vftuplet as any).detach?.();
            this.vftuplets[voiceID][index] = undefined;
        }
        if (this.vftuplets[voiceID] && !this.incompleteCrossStaffTuplets.some(([v, i]: [number, number]) => v === voiceID && i === index)) {
            this.incompleteCrossStaffTuplets.push([voiceID, index]);
        }
    }

    /**
     * The measure that draws a tuplet: this one for a tuplet within its staff. A tuplet whose notes cross the staves of
     * its instrument (Enesco, Concertstück piano m51-54; Bruch, Scottish Fantasy piano m68/394) is one group, with one
     * number and one bracket over all its notes, as engravers print it: the measure of the topmost staff of its notes
     * when its number goes above, of the bottommost when it goes below. Each staff drew its own share of the notes as
     * a tuplet of its own, so the number appeared once per staff. This measure when that one isn't in its column.
     * The rests don't count beside notes: a rest in the upper staff and two notes in the lower one (Brahms, Sonata Op. 120
     * No. 2 I, piano m117) get their number at the notes.
     * A bare number (no bracket, no beam) stands at the staff with most of the notes, on its side of them: with the first of
     * three quarters in the upper staff and the other two in the lower one, over those two (Vitali, Chaconne, piano m187). Over
     * the upper staff it stood over nothing. So does a bare number whose notes on that staff have a beam of their own on the other
     * side, the rest of the tuplet unbeamed on the other staff: it stands at their noteheads, between the staves (Chopin, Cello
     * Sonata IV, piano m48). With one beam over both staves it stays at the beam.
     */
    private crossStaffTupletOwner(tuplet: Tuplet): VexFlowMeasure {
        const column: GraphicalMeasure[] = this.parentSourceMeasure?.VerticalMeasureList;
        if (!column) {
            return this;
        }
        let top: number = -1;
        let bottom: number = -1;
        const onlyRests: boolean = tuplet.Notes.every(notes => notes.every(note => note.isRest()));
        for (const notes of tuplet.Notes) {
            for (const note of notes) {
                if (note.isRest() && !onlyRests) {
                    continue;
                }
                const index: number = column.findIndex((measure: GraphicalMeasure) => measure?.ParentStaff === note.ParentStaffEntry?.ParentStaff);
                if (index < 0) {
                    continue;
                }
                if (top < 0 || index < top) {
                    top = index;
                }
                if (bottom < 0 || index > bottom) {
                    bottom = index;
                }
            }
        }
        if (top < 0) {
            return this;
        }
        let ownerIndex: number = tuplet.tupletLabelNumberPlacement === PlacementEnum.Below ? bottom : top;
        if (top !== bottom && !this.isTupletBracketed(tuplet)) {
            const staffOf: (notes: Note[]) => Staff = notes => notes.find(note => !note.isRest())?.ParentStaffEntry?.ParentStaff;
            const most: number = column.findIndex((measure: GraphicalMeasure) =>
                measure && tuplet.Notes.filter(notes => staffOf(notes) === measure.ParentStaff).length > tuplet.Notes.length / 2);
            if (most >= 0 && (tuplet.Notes.every(notes => notes.every(note => !note.NoteBeam)) ||
                VexFlowMeasure.isBeamedAwayFromNumber(tuplet, column[most].ParentStaff))) {
                ownerIndex = most;
            }
        }
        const owner: GraphicalMeasure = column[ownerIndex];
        return owner instanceof VexFlowMeasure ? owner : this;
    }

    /** Whether the tuplet's notes on the staff are under one beam on the side away from its number, and its other notes unbeamed. */
    private static isBeamedAwayFromNumber(tuplet: Tuplet, staff: Staff): boolean {
        const away: StemDirectionType = tuplet.tupletLabelNumberPlacement === PlacementEnum.Below ? StemDirectionType.Up : StemDirectionType.Down;
        const notes: Note[] = tuplet.Notes.flatMap(chord => chord.filter(note => !note.isRest()));
        const own: Note[] = notes.filter(note => note.ParentStaffEntry?.ParentStaff === staff);
        const beam: Beam = own[0]?.NoteBeam;
        return !!beam && own.every(note => note.NoteBeam === beam && note.ParentVoiceEntry.StemDirectionXml === away) &&
            notes.every(note => own.indexOf(note) >= 0 || !note.NoteBeam);
    }

    /**
     * Makes the VexFlow tuplets of the tuplets crossing the staves that finalizeTuplets() left (the other staff's notes
     * weren't created yet). Called by the other staff's measure once its notes are created.
     */
    public completeCrossStaffTuplets(): void {
        const pending: [number, number][] = this.incompleteCrossStaffTuplets;
        this.incompleteCrossStaffTuplets = [];
        for (const [voiceID, index] of pending) {
            this.vftuplets[voiceID][index] = this.createVfTuplet(this.tuplets[voiceID][index], voiceID, index);
        }
    }

    /**
     * A rest inside a beamed group of its own voice moves away from the beam, by half lines toward the noteheads' side,
     * until its glyph is a quarter of a space away from the beam lines over it. The rest starts on the middle line (or its
     * voice's side of it, VexFlowConverter.StaveNote()), where a beam near the staff runs into it: Wolf, Fussreise m71,
     * left hand, stems up from the ledger lines under the staff, the beam on the top line; the print has the 16th rests
     * right under the beam. Not a rest with another voice's visible note or rest at its time (stavenote.js places those), one
     * the MusicXML puts on a line (display-step), an invisible one, nor one in a beam across staves. Same as osmd-dart
     * (clearRestsOfTheirBeams()).
     * A rest on another voice's beam, or under the same place of it by less than that, moves beyond it, away from its notes
     * (Bach, Violin Sonata No. 2, Fuga m288: a quarter rest under E4 E4 on a beam).
     * Needs the beams post-formatted, so it runs when the measure is drawn, after postFormatBeams(); what the last call did
     * is taken back first, so drawing again doesn't add it up.
     */
    private clearRestsOfTheirBeams(): void {
        const margin: number = 0.25;
        const entriesOfVoice: Map<Voice, GraphicalVoiceEntry[]> = new Map();
        const notesOfStaff: Set<any> = new Set();
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                const note: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                if (!note?.getKeyProps || !note.setKeyLine || gve.parentVoiceEntry.IsGrace) {
                    continue;
                }
                notesOfStaff.add(note);
                const voice: Voice = gve.parentVoiceEntry.ParentVoice;
                if (!entriesOfVoice.has(voice)) {
                    entriesOfVoice.set(voice, []);
                }
                entriesOfVoice.get(voice).push(gve);
                if (note.osmdBeamRestLines) {
                    note.setKeyLine(0, note.getKeyLine(0) - note.osmdBeamRestLines);
                    note.osmdBeamRestLines = undefined;
                }
            }
        }
        for (const entries of entriesOfVoice.values()) {
            const vfnotes: any[] = entries.map(entry => (entry as VexFlowVoiceEntry).vfStaveNote);
            for (let i: number = 1; i < vfnotes.length - 1; i++) {
                const rest: any = vfnotes[i];
                if (!rest.isRest() || rest.isCenterAligned() || rest.osmdExplicitRest || rest.osmdInvisible) {
                    continue;
                }
                const beam: any = vfnotes.slice(0, i).reverse().find(note => !note.isRest())?.beam;
                if (!beam || beam !== vfnotes.slice(i + 1).find(note => !note.isRest())?.beam ||
                    beam.unbeamable || !beam.postFormatted || !beam.getNotes().every((note: any) => notesOfStaff.has(note))) {
                    continue;
                }
                const extent: { above: number, below: number } = VexFlowConverter.restExtent(rest.getDuration());
                const otherVoiceHere: boolean = entries[i].parentStaffEntry.graphicalVoiceEntries.some(other =>
                    other !== entries[i] && !other.parentVoiceEntry.IsGrace && other.notes.some(note => note.sourceNote.PrintObject));
                if (!extent || otherVoiceHere) {
                    continue;
                }
                // (VexFlow's bounding boxes leave out the x shifts, with which notes are drawn)
                const box: VF.BoundingBox = rest.getBoundingBox();
                const left: number = box.getX() + rest.getXShift();
                // (the notes' y values only follow the stave's place once the voices are drawn there)
                beam.getNotes().forEach((note: any) => note.setStave(this.stave));
                const edge: number = VexFlowMeasure.beamEdgeOver(beam, left, left + box.getW());
                if (edge === undefined) {
                    continue;
                }
                const edgeLine: number = (this.stave.getYForNote(0) - edge) / this.stave.getSpacingBetweenLines();
                const up: boolean = beam.stem_direction === VF.Stem.UP;
                const start: number = rest.getKeyLine(0);
                const over: number = up ? start + extent.above + margin - edgeLine : edgeLine - (start - extent.below - margin);
                if (over <= 0) {
                    continue;
                }
                const move: number = Math.ceil(over * 2 - 1e-6) / 2 * (up ? -1 : 1);
                rest.setKeyLine(0, start + move);
                rest.osmdBeamRestLines = move;
            }
        }
        for (const [voice, entries] of entriesOfVoice) {
            for (const entry of entries) {
                const rest: any = (entry as VexFlowVoiceEntry).vfStaveNote;
                const extent: { above: number, below: number } = rest.isRest() && VexFlowConverter.restExtent(rest.getDuration());
                if (!extent || rest.isCenterAligned() || rest.osmdExplicitRest || rest.osmdInvisible || rest.osmdBeamRestLines) {
                    continue;
                }
                const beams: Set<any> = new Set();
                for (const [other, otherEntries] of entriesOfVoice) {
                    if (other !== voice) {
                        // (cue notes: clearRestsOfCueNotes() places the rests at them)
                        otherEntries.filter(gve => !gve.isCue).forEach(gve => beams.add((gve as any).vfStaveNote.beam));
                    }
                }
                for (const beam of beams) {
                    if (!beam || beam.unbeamable || !beam.postFormatted || !beam.getNotes().every((note: any) => notesOfStaff.has(note))) {
                        continue;
                    }
                    const box: VF.BoundingBox = rest.getBoundingBox();
                    const left: number = box.getX() + rest.getXShift();
                    beam.getNotes().forEach((note: any) => note.setStave(this.stave));
                    const inner: number = VexFlowMeasure.beamEdgeOver(beam, left, left + box.getW());
                    if (inner === undefined) {
                        continue;
                    }
                    const firstX: number = beam.getNotes()[0].getStemX();
                    const dir: number = beam.stem_direction;
                    const outers: number[] = [left, left + box.getW()].map(x => beam.getSlopeY(x, firstX, beam.getBeamYToDraw(), beam.slope));
                    const lineOf: (y: number) => number = y => (this.stave.getYForNote(0) - y) / this.stave.getSpacingBetweenLines();
                    const outer: number = lineOf(dir === VF.Stem.UP ? Math.min(...outers) : Math.max(...outers));
                    const start: number = rest.getKeyLine(0);
                    const over: number = (outer - start) * dir + (dir === VF.Stem.UP ? extent.below : extent.above);
                    // (a rest on the notes' side of the beam's middle stays there)
                    if (over <= 0 || (start - (outer + lineOf(inner)) / 2) * dir < 0) {
                        continue;
                    }
                    const move: number = Math.ceil((over + margin) * 2 - 1e-6) / 2 * dir;
                    rest.setKeyLine(0, start + move);
                    rest.osmdBeamRestLines = move;
                    break;
                }
            }
        }
    }

    /** The y of the edge of a post-formatted beam's lines on the noteheads' side between two x, undefined if no line is there. */
    private static beamEdgeOver(beam: any, left: number, right: number): number {
        const firstX: number = beam.getNotes()[0].getStemX();
        const dir: number = beam.stem_direction;
        const thickness: number = beam.render_options.beam_width * dir;
        let lineY: number = beam.getBeamYToDraw(); // (a post-formatted beam is drawn from its first stem's tip)
        let edge: number = undefined;
        for (const duration of ["4", "8", "16", "32", "64"]) {
            for (const line of beam.getBeamLines(duration)) {
                const from: number = Math.min(line.start, line.end);
                const to: number = Math.max(line.start, line.end);
                if (to <= left || from >= right) {
                    continue;
                }
                for (const x of [Math.max(from, left), Math.min(to, right)]) {
                    const y: number = beam.getSlopeY(x, firstX, lineY, beam.slope) + thickness;
                    if (edge === undefined || y * dir > edge * dir) {
                        edge = y;
                    }
                }
            }
            lineY += thickness * 1.5;
        }
        return edge;
    }

    /**
     * Puts the whole-measure rests the MusicXML gives a line (display-step and display-octave, see
     * VexFlowConverter.lineOfPositionedMeasureRest()) in the middle between the measure's barlines, or, where the measure
     * begins with a clef, key or time signature, between the start of its notes and its end. The start of the notes is the
     * accidental of another voice's first note there, if it has one. The formatter centres a measure rest in the room for
     * the notes, which begins right of the barline.
     * By the shift of a centred note: the formatter sets it anew each time, and it takes no room in the rest's column. (An
     * x shift does: the first column of a measure grew by the distance to its middle in the next layout pass.)
     */
    private centerPositionedMeasureRests(): void {
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                const rest: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                if (!rest?.osmdPositionedMeasureRest) {
                    continue;
                }
                let left: number = this.stave.getX();
                if (this.stave.getModifiers(VF.StaveModifier.Position.BEGIN).length > 1) { // not only the barline
                    left = this.stave.getNoteStartX();
                    const accidentals: number[] = [];
                    for (const other of staffEntry.graphicalVoiceEntries) {
                        const note: any = (other as VexFlowVoiceEntry).vfStaveNote;
                        if (other.parentVoiceEntry.IsGrace || !note?.getModifiers || note.isRest()) {
                            continue;
                        }
                        for (const modifier of note.getModifiers()) {
                            if (modifier.getCategory() === "accidentals") {
                                accidentals.push(note.getModifierStartXY(VF.Modifier.Position.LEFT, modifier.getIndex()).x +
                                    modifier.getXShift() - modifier.getWidth() / 2);
                            }
                        }
                    }
                    if (accidentals.length > 0) {
                        left = Math.max(left, Math.min(...accidentals));
                    }
                }
                const right: number = this.stave.getX() + this.stave.getWidth();
                rest.center_x_shift += (left + right - rest.getGlyphWidth()) / 2 - rest.getAbsoluteX() - rest.getXShift();
            }
        }
    }

    /**
     * A shorter rest of one voice drawn over or against another voice's whole-measure rest in the middle of the measure
     * moves away from it, by half lines, until they are a quarter of a space apart (as osmdSeparateRests() in VexFlowPatch
     * stavenote.js; by the extents of VexFlowConverter.RestExtents, where VexFlow gives the whole rest none). The
     * whole-measure rest stands at its time (the start of the measure) for VexFlow's collisions but is drawn in the middle:
     * the other voice's rest there was left on the middle line, on it or touching it (Tchaikovsky, Violin Concerto Op.35
     * II m105 Bassoons: voice 1's second quarter rest on voice 2's whole rest; I m113 Clarinets: a 16th rest of voice 1 on
     * voice 2's whole rest). Only a rest across the whole-measure rest's width, with no other voice's visible note at its
     * time (else osmdPlaceRests() places it) and not at the measure rest's time (osmdSeparateRests() separates those);
     * not a rest the MusicXML puts on a line (display-step), nor an invisible one. Same as osmd-dart
     * (separateRestsFromCenteredMeasureRests()).
     * Needs the x of the notes, so it runs when the measure is drawn, like clearRestsOfHeldNotes(): what the last call did
     * is taken back first, so drawing again doesn't add it up.
     */
    private separateRestsFromCenteredMeasureRests(): void {
        const margin: number = 0.25;
        const isRestToPlace: (gve: GraphicalVoiceEntry) => boolean = (gve: GraphicalVoiceEntry): boolean => {
            const vfnote: any = (gve as VexFlowVoiceEntry).vfStaveNote;
            return vfnote?.isRest?.() && !!vfnote.getKeyProps && !gve.parentVoiceEntry.IsGrace &&
                !vfnote.osmdExplicitRest && !vfnote.osmdInvisible;
        };
        // (VexFlow's bounding boxes leave out the x shifts, with which notes are drawn)
        const leftAndRight: (note: any) => [number, number] = (note: any): [number, number] => {
            const box: VF.BoundingBox = note.getBoundingBox();
            const left: number = box.getX() + note.getXShift();
            return [left, left + box.getW()];
        };
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                const rest: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                if (rest?.osmdCenteredRestLines) {
                    rest.setKeyLine(0, rest.getKeyLine(0) - rest.osmdCenteredRestLines);
                    rest.osmdCenteredRestLines = undefined;
                }
            }
        }
        for (const measureRestEntry of this.staffEntries) {
            for (const measureRestGve of measureRestEntry.graphicalVoiceEntries) {
                const measureRest: any = (measureRestGve as VexFlowVoiceEntry).vfStaveNote;
                if (!isRestToPlace(measureRestGve) || !measureRest.isCenterAligned()) {
                    continue;
                }
                const measureRestExtent: { above: number, below: number } = VexFlowConverter.restExtent(measureRest.getDuration());
                if (!measureRestExtent) {
                    continue;
                }
                const measureRestLine: number = measureRest.getKeyLine(0);
                const [measureRestLeft, measureRestRight] = leftAndRight(measureRest);
                // the side of the measure rest: above the middle line (3) the other rests go below it, and so on
                const measureRestSide: number = measureRestLine >= 3 ? 1 : -1;
                for (const staffEntry of this.staffEntries) {
                    if (staffEntry === measureRestEntry) {
                        continue;
                    }
                    for (const gve of staffEntry.graphicalVoiceEntries) {
                        const rest: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                        if (!isRestToPlace(gve) || rest.isCenterAligned() ||
                            gve.parentVoiceEntry.ParentVoice === measureRestGve.parentVoiceEntry.ParentVoice) {
                            continue;
                        }
                        const [restLeft, restRight] = leftAndRight(rest);
                        if (restRight <= measureRestLeft || restLeft >= measureRestRight) {
                            continue;
                        }
                        const otherVoiceNoteHere: boolean = staffEntry.graphicalVoiceEntries.some((other: GraphicalVoiceEntry) =>
                            other !== gve && !other.parentVoiceEntry.IsGrace &&
                            other.notes.some((note: GraphicalNote) => !note.sourceNote.isRest() && note.sourceNote.isVisible()));
                        if (otherVoiceNoteHere) {
                            continue;
                        }
                        const restExtent: { above: number, below: number } = VexFlowConverter.restExtent(rest.getDuration());
                        if (!restExtent) {
                            continue;
                        }
                        const start: number = rest.getKeyLine(0);
                        const side: number = start > measureRestLine ? 1 : start < measureRestLine ? -1 : -measureRestSide;
                        const apart: (at: number) => boolean = (at: number): boolean => side === 1 ?
                            at - restExtent.below >= measureRestLine + measureRestExtent.above + margin :
                            at + restExtent.above <= measureRestLine - measureRestExtent.below - margin;
                        let line: number = start;
                        for (let step: number = 0; step < 12 && !apart(line); step++) {
                            line += 0.5 * side;
                        }
                        if (line !== start) {
                            rest.setKeyLine(0, line);
                            rest.osmdCenteredRestLines = (rest.osmdCenteredRestLines ?? 0) + line - start;
                        }
                    }
                }
            }
        }
    }

    /**
     * A whole-measure rest drawn in the middle of the measure moves away from a slur of another voice that runs into it, by
     * half lines, on its side of the staff (below the middle line down, else up), until the slur's ink is a quarter of a
     * space away; the rest gives way, the slur stays. The slurs are placed by the sky and bottom lines, which hold the
     * rest at its time (the start of the measure) and not where it is drawn: Tchaikovsky, Violin Concerto Op.35 III m198
     * and m202 Oboes, voice 1's slur below from the grace E5 to the D5 goes around the grace notes' arc to the E5, down
     * to voice 2's whole rest hanging from the second line, and touched it. Not a rest the MusicXML puts on a line
     * (display-step), nor an invisible one. Same as osmd-dart (there for Accolay, Violin Concerto No. 1, solo violin m20: the cue's
     * slur above from the A4 started at the rest's corner).
     * Needs the slurs' curves, so it runs when the measure is drawn (the slurs aren't placed yet when the sky line is
     * calculated, and nothing moves then); what the last call did is taken back first, so drawing again doesn't add it up.
     */
    private moveCenteredRestsClearOfSlurs(): void {
        const margin: number = 0.25;
        const staffLine: StaffLine = this.ParentStaffLine;
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                const rest: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                if (rest?.osmdSlurRestLines) {
                    rest.setKeyLine(0, rest.getKeyLine(0) - rest.osmdSlurRestLines);
                    rest.osmdSlurRestLines = undefined;
                }
            }
        }
        const slurs: GraphicalSlur[] = staffLine?.GraphicalSlurs ?? [];
        if (slurs.length === 0) {
            return;
        }
        const lineX: number = staffLine.PositionAndShape.AbsolutePosition.x;
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                const rest: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                if (!rest?.isRest?.() || !rest.getKeyProps || !rest.isCenterAligned() || gve.parentVoiceEntry.IsGrace ||
                    rest.osmdExplicitRest || rest.osmdInvisible) {
                    continue;
                }
                const extent: { above: number, below: number } = VexFlowConverter.restExtent(rest.getDuration());
                if (!extent) {
                    continue;
                }
                // (in units, as the slurs; VexFlow's bounding boxes leave out the x shifts, with which notes are drawn)
                const box: VF.BoundingBox = rest.getBoundingBox();
                const left: number = (box.getX() + rest.getXShift()) / 10;
                const right: number = left + box.getW() / 10;
                // the slurs' ink over the rest's width, from its top to its bottom (staff line units, down from the top line)
                let top: number = Infinity;
                let bottom: number = -Infinity;
                for (const slur of slurs) {
                    const voice: Voice = gve.parentVoiceEntry.ParentVoice;
                    if (slur.slur.StartNote?.ParentVoiceEntry.ParentVoice === voice ||
                        slur.slur.EndNote?.ParentVoiceEntry.ParentVoice === voice) {
                        continue; // a slur of the rest's own voice
                    }
                    for (let i: number = 0; i <= 64; i++) {
                        const point: PointF2D = slur.calculateCurvePointAtIndex(i / 64);
                        const x: number = lineX + point.x;
                        if (x >= left && x <= right) {
                            top = Math.min(top, point.y - GraphicalSlur.thickness);
                            bottom = Math.max(bottom, point.y + GraphicalSlur.thickness);
                        }
                    }
                }
                if (top === Infinity) {
                    continue;
                }
                const start: number = rest.getKeyLine(0);
                const side: number = start >= 3 ? 1 : -1;
                // the rest's ink: key line L is 5 - L units down from the top line
                const apart: (at: number) => boolean = (at: number): boolean =>
                    5 - (at - extent.below) <= top - margin || 5 - (at + extent.above) >= bottom + margin;
                let line: number = start;
                for (let step: number = 0; step < 8 && !apart(line); step++) {
                    line += 0.5 * side;
                }
                if (line !== start && apart(line)) {
                    rest.setKeyLine(0, line);
                    rest.osmdSlurRestLines = line - start;
                }
            }
        }
    }

    /**
     * Complete the creation of VexFlow Beams in this measure
     */
    /**
     * The two notes of a tremolo between notes share the stem direction a beam over them would give (VexFlow's
     * calculateStemDirection: the lines of their keys summed around the middle line), unless the XML gives one. Each took its own,
     * and with opposite stems the strokes were drawn between the noteheads (Parisotti, Paisiello Chi vuol la zingarella Piano m74–75:
     * a chord below the middle line and an F3 above it, both stems up in the print, the strokes between the stems). Same as osmd-dart.
     */
    private alignTremoloStems(): void {
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                for (const gNote of gve.notes) {
                    const tremolo: TremoloBetweenNotes = gNote.sourceNote.TremoloInfo?.tremoloBetweenNotes;
                    if (!tremolo || tremolo.startNote !== gNote.sourceNote || !tremolo.stopNote) {
                        continue;
                    }
                    const stopGve: GraphicalVoiceEntry = this.rules.GNote(tremolo.stopNote)?.parentVoiceEntry;
                    if (!stopGve || stopGve.parentStaffEntry?.parentMeasure !== this ||
                        gve.parentVoiceEntry.WantedStemDirection !== StemDirectionType.Undefined ||
                        stopGve.parentVoiceEntry.WantedStemDirection !== StemDirectionType.Undefined) {
                        continue;
                    }
                    const notes: VF.StaveNote[] = [(gve as VexFlowVoiceEntry).vfStaveNote as VF.StaveNote,
                                                   (stopGve as VexFlowVoiceEntry).vfStaveNote as VF.StaveNote];
                    if (notes.some(n => !n || !(n as any).hasStem?.() || n.getAttribute("type") === "GhostNote")) {
                        continue;
                    }
                    let lineSum: number = 0;
                    for (const n of notes) {
                        for (const keyProp of (n as any).keyProps ?? []) {
                            lineSum += keyProp.line - 3;
                        }
                    }
                    const direction: number = lineSum >= 0 ? VF.Stem.DOWN : VF.Stem.UP;
                    for (const n of notes) {
                        if (n.getStemDirection() !== direction) {
                            n.setStemDirection(direction);
                        }
                    }
                }
            }
        }
    }

    public finalizeBeams(): void {
        // The following line resets the created Vex.Flow Beams and
        // created them brand new. Is this needed? And more importantly,
        // should the old beams be removed manually by the notes?
        this.vfbeams = {};
        this.releaseOwnedCrossStaffBeams();
        if (this.isTabMeasure && !this.rules.TabBeamsRendered) {
            return; // fixes tab beams rendered in test_slide_glissando when TabBeamsRendered = false
        }
        const beamedNotes: StaveNote[] = []; // already beamed notes, will be ignored by this.autoBeamNotes()
        // A part of a chord on several staves whose stem goes on to the part on another staff: that part has the flag or beam.
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                const vfNote: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                if (vfNote && CrossStaffChord.isTailPart(gve.parentVoiceEntry)) {
                    vfNote.renderFlag = false;
                    beamedNotes.push(vfNote);
                }
            }
        }
        for (const voiceID in this.beams) {
            if (this.beams.hasOwnProperty(voiceID)) {
                let vfbeams: VF.Beam[] = this.vfbeams[voiceID];
                if (!vfbeams) {
                    vfbeams = this.vfbeams[voiceID] = [];
                }
                for (const beam of this.beams[voiceID]) {
                    let beamHasQuarterNoteOrLonger: boolean = false;
                    for (const note of beam[0].Notes) {
                        if (note.Length.RealValue >= new Fraction(1, 4).RealValue
                            // check whether the note has a TypeLength that's also not suitable for a beam (bigger than an eighth)
                            && (!note.TypeLength || note.TypeLength.RealValue > 0.125)) {
                            beamHasQuarterNoteOrLonger = true;
                            break;
                        }
                    }
                    if (beamHasQuarterNoteOrLonger) {
                        log.debug("Beam between notes >= quarter, likely a tremolo between two notes. Not creating a beam." +
                            " (tremolo strokes are drawn in VexFlowMusicSheetDrawer.drawTremolosBetweenNotes instead)");
                        continue;
                    }

                    const notes: VF.StaveNote[] = [];
                    const psBeam: Beam = beam[0];
                    const voiceEntries: VexFlowVoiceEntry[] = beam[1].filter(entry => !CrossStaffChord.isTailPart(entry.parentVoiceEntry));
                    if (voiceEntries.length === 0) {
                        continue;
                    }

                    // A segment of the beam on more than one staff is not beamed here (CrossStaffBeam): the measure of
                    //   its lowest staff beams all its notes.
                    const firstNote: GraphicalNote = voiceEntries[0].notes.find(note => note.sourceNote.NoteBeam) ?? voiceEntries[0].notes[0];
                    const segment: Note[] = firstNote ? CrossStaffBeam.segmentOf(firstNote.sourceNote) : [];
                    if (CrossStaffBeam.isCrossStaffSegment(segment)) {
                        for (const entry of voiceEntries) {
                            if (entry.vfStaveNote) {
                                beamedNotes.push(entry.vfStaveNote as StaveNote);
                            }
                        }
                        this.buildCrossStaffBeam(psBeam, segment);
                        continue;
                    }

                    let autoStemBeam: boolean = true;
                    for (const gve of voiceEntries) {
                        if (gve.parentVoiceEntry.ParentVoice === psBeam.Notes[0].ParentVoiceEntry.ParentVoice) {
                            autoStemBeam = gve.parentVoiceEntry.WantedStemDirection === StemDirectionType.Undefined;
                            // if (psBeam.Notes[0].NoteTuplet) {
                            //     autoStemBeam = true;
                            //     // this fix seemed temporarily necessary for tuplets with beams, see test_drum_tublet_beams
                            //     break;
                            // }
                        }
                    }

                    let isGraceBeam: boolean = false;
                    let beamColor: string;
                    const stemColors: string[] = [];
                    for (const entry of voiceEntries) {
                        const note: VF.StaveNote = entry.vfStaveNote as StaveNote;
                        if (note) {
                          notes.push(note);
                          beamedNotes.push(note);
                        }
                        if (entry.parentVoiceEntry.IsGrace) {
                            isGraceBeam = true;
                        }
                        if (entry.parentVoiceEntry.StemColor && this.rules.ColoringEnabled) {
                            stemColors.push(entry.parentVoiceEntry.StemColor);
                        }
                    }
                    if (this.canCreateVexFlowBeam(notes)) {
                        const vfBeam: VF.Beam = new VF.Beam(notes, autoStemBeam);
                        if (psBeam.SecondaryBreakIndices?.length > 0) {
                            vfBeam.breakSecondaryAt(psBeam.SecondaryBreakIndices);
                        }
                        (<any>vfBeam).level_breaks = psBeam.LevelBreaks;
                        if (!isGraceBeam) { // see Beam.clearNotesOfOtherVoices()
                            const voice: Voice = voiceEntries[0].parentVoiceEntry.ParentVoice;
                            (<any>vfBeam).osmdOtherNotes = this.staffEntries.reduce((all, staffEntry) => all.concat(
                                staffEntry.graphicalVoiceEntries.filter(gve => gve.parentVoiceEntry.ParentVoice !== voice &&
                                    !gve.parentVoiceEntry.IsGrace && gve.notes.some(note => note.sourceNote.PrintObject))
                                    .map(gve => (gve as VexFlowVoiceEntry).vfStaveNote).filter(note => note && !(note as any).isRest())), []);
                        }
                        if (isGraceBeam) {
                            // smaller beam, as in Vexflow.GraceNoteGroup.beamNotes()
                            (<any>vfBeam).render_options.beam_width = 3;
                            (<any>vfBeam).render_options.partial_beam_length = 4;
                        }
                        // the color of the stems (ColorBeams), e.g. the noteheads' color with ColorStemsLikeNoteheads: set by
                        //   VexFlowVoiceEntry.color() earlier in this render, before formatMeasures() calls this
                        if (stemColors.length >= 2 && this.rules.ColorBeams) {
                            beamColor = stemColors[0];
                            for (const stemColor of stemColors) {
                                if (stemColor !== beamColor) {
                                    beamColor = undefined;
                                    break;
                                }
                            }
                            vfBeam.setStyle({ fillStyle: beamColor, strokeStyle: beamColor });
                        }
                        // a beam of hidden notes drawn with RenderHiddenNotes, in their color (see VexFlowVoiceEntry.color())
                        const hiddenNotesColor: string = this.rules.HiddenNotesColor;
                        if (hiddenNotesColor && this.rules.ColoringEnabled && this.rules.ColorBeams &&
                            voiceEntries.every((entry: VexFlowVoiceEntry): boolean => entry.drawsOnlyHiddenNotes())) {
                            vfBeam.setStyle({ fillStyle: hiddenNotesColor, strokeStyle: hiddenNotesColor });
                        }
                        if (this.rules.FlatBeams) {
                            (<any>vfBeam).render_options.flat_beams = true;
                            (<any>vfBeam).render_options.flat_beam_offset = this.rules.FlatBeamOffset;
                            (<any>vfBeam).render_options.flat_beam_offset_per_beam = this.rules.FlatBeamOffsetPerBeam;
                        }
                        this.applyLedgerLineEngravingRule(vfBeam);
                        vfbeams.push(vfBeam);
                    } else {
                        log.debug("Warning! Beam with no notes!");
                    }
                }
            }
        }
        if (this.rules.AutoBeamNotes) {
            this.autoBeamNotes(beamedNotes); // try to autobeam notes except those that are already beamed (beamedNotes).
        }
    }

    /** This measure's staff index in its instrument (0 = top). */
    private get staffIndexInInstrument(): number {
        return this.ParentStaff.ParentInstrument.Staves.indexOf(this.ParentStaff);
    }

    /** Builds the beam of a cross-staff segment when this measure is the one of its lowest staff (measures are created
     *  staff by staff, so the VexFlow notes of the upper staves exist by then). */
    private buildCrossStaffBeam(sourceBeam: Beam, segment: Note[]): void {
        const lowestStaff: number = Math.max(...segment.map(n => CrossStaffBeam.staffIndexOf(n)));
        if (lowestStaff !== this.staffIndexInInstrument) {
            return;
        }
        const quarter: number = new Fraction(1, 4).RealValue;
        for (const note of sourceBeam.Notes) {
            if (note.Length.RealValue >= quarter && (!note.TypeLength || note.TypeLength.RealValue > 0.125)) {
                return; // a tremolo between two notes, see finalizeBeams()
            }
        }
        const notes: VF.StemmableNote[] = [];
        const directions: number[] = [];
        const staffIndices: number[] = [];
        const measures: Set<VexFlowMeasure> = new Set<VexFlowMeasure>();
        for (const note of segment) {
            if (note.isRest() || !(note.PrintObject || note.sharesNoteheadWithVisibleUnisonNote())) {
                continue;
            }
            const graphicalNote: VexFlowGraphicalNote = this.rules.GNote(note) as VexFlowGraphicalNote;
            const entry: VexFlowVoiceEntry = graphicalNote?.parentVoiceEntry as VexFlowVoiceEntry;
            const vfNote: VF.StemmableNote = entry?.vfStaveNote;
            const measure: VexFlowMeasure = entry?.parentStaffEntry?.parentMeasure as VexFlowMeasure;
            if (!vfNote || !measure) {
                return;
            }
            if (!notes.includes(vfNote)) {
                notes.push(vfNote);
                const wanted: StemDirectionType = entry.parentVoiceEntry.WantedStemDirection;
                directions.push(wanted === StemDirectionType.Up ? VF.Stem.UP : wanted === StemDirectionType.Down ? VF.Stem.DOWN : undefined);
                staffIndices.push(CrossStaffBeam.staffIndexOf(note));
            }
            measures.add(measure);
        }
        if (measures.size < 2 || !this.canCreateVexFlowBeam(notes)) {
            return;
        }
        const beam: CrossStaffBeam = new CrossStaffBeam(notes, sourceBeam, directions, staffIndices);
        if (sourceBeam.SecondaryBreakIndices?.length > 0) {
            beam.breakSecondaryAt(sourceBeam.SecondaryBreakIndices);
        }
        (<any>beam).level_breaks = sourceBeam.LevelBreaks;
        if (this.rules.FlatBeams && !beam.isMixed) {
            (<any>beam).render_options.flat_beams = true;
            (<any>beam).render_options.flat_beam_offset = this.rules.FlatBeamOffset;
            (<any>beam).render_options.flat_beam_offset_per_beam = this.rules.FlatBeamOffsetPerBeam;
        }
        beam.participants = Array.from(measures);
        this.ownedCrossStaffBeams.push(beam);
        for (const measure of measures) {
            measure.crossStaffBeams.push(beam);
        }
    }

    private releaseOwnedCrossStaffBeams(): void {
        for (const beam of this.ownedCrossStaffBeams) {
            for (const measure of beam.participants as VexFlowMeasure[]) {
                const index: number = measure.crossStaffBeams.indexOf(beam);
                if (index >= 0) {
                    measure.crossStaffBeams.splice(index, 1);
                }
            }
        }
        this.ownedCrossStaffBeams = [];
    }

    /** The sky/bottom line of a measure is measured before the staves of its system are placed, so a cross-staff beam
     *  (drawn by the drawer between the placed staves) cannot be measured. Its notes on this staff reserve a stem
     *  towards the other staff instead (CrossStaffBeam.reservedStemLength): the notes the beam is placed from the length
     *  they would have on one staff (the beam lies at its end), the other notes a short clear stem — so the staves keep
     *  about their distance and nothing is placed where the beam goes. */
    private reserveCrossStaffBeamStems(ctx: Vex.IRenderContext): void {
        for (const beam of this.crossStaffBeams) {
            for (const note of (beam as any).notes as VF.StemmableNote[]) {
                if (note.getStave() !== this.stave || !note.getStem()) {
                    continue;
                }
                const ys: number[] = note.getYs();
                if (!ys?.length) {
                    continue;
                }
                const top: number = Math.min(...ys);
                const bottom: number = Math.max(...ys);
                const length: number = beam.reservedStemLength(note);
                const x: number = note.getStemX();
                const up: boolean = beam.stemDirectionOf(note) === VF.Stem.UP;
                const y0: number = up ? top - length : top;
                const y1: number = up ? bottom : bottom + length;
                ctx.fillRect(x - (VF.Stem as any).WIDTH / 2, y0, (VF.Stem as any).WIDTH, y1 - y0);
            }
        }
    }

    /** VexFlow rejects a beam when even one formatted endpoint is quarter-note length or longer. */
    private canCreateVexFlowBeam(notes: StemmableNote[]): boolean {
        const quarterTicks: number = VF.durationToTicks("4");
        return notes.length > 1 && notes.every((note: StemmableNote) => {
            // VexFlow 1.x returns a number at runtime although its declaration
            // exposes Fraction; newer builds can return the declared object.
            const ticks: VF.Fraction | number = note.getIntrinsicTicks();
            return (typeof ticks === "number" ? ticks : ticks.value()) < quarterTicks;
        });
    }

    /** Automatically creates beams for notes except beamedNotes, using Vexflow's Beam.generateBeams().
     *  Takes options from this.rules.AutoBeamOptions.
     * @param beamedNotes notes that will not be autobeamed (usually because they are already beamed)
     */
    private autoBeamNotes(beamedNotes: StemmableNote[]): void {
        if (!this.rules.AutoBeamTabs && this.isTabMeasure) { // could also use an option tabBeams to disable beams there completely
            return;
        }
        let autoBeamId: number = 60; // start with 60 to not collide (ids) with xml beams
        /** Link between OSMD note (Note) and Vexflow note (StaveNote).
         * For adding OSMD beams (note.NoteBeam), we also need the note (+ corresponding vfnote)
         * This avoids needing to check (stavenote as any).beam, and registers the beam in the OSMD Note(.NoteBeam).
         */
        interface LinkedNote {
            vfStaveNote: StaveNote;
            sourceNote: Note;
        }
        /** The notes of one beam to generate, the length of the beam group they're in, and their stem direction
         *  (VF.Stem.UP or DOWN) if the measure has several voices (undefined otherwise or if their voice has none). */
        interface AutoBeamCandidate {
            notes: LinkedNote[];
            groupLength: Fraction;
            stemDirection: number;
        }
        this.autoTupletVfBeams = [];
        const separateAutoBeams: AutoBeamCandidate[] = []; // a set of separate beams, each having a set of notes.
        this.autoVfBeams = []; // final VF.Beams will be pushed/collected into this
        let timeSignature: Fraction = this.parentSourceMeasure.ActiveTimeSignature;
        if (!timeSignature) { // this doesn't happen in OSMD, but maybe in a SourceGenerator
            timeSignature = this.parentSourceMeasure.Duration; // suboptimal, can be 1/1 in a 4/4 time signature
        }
        /*if (this.parentSourceMeasure.FirstInstructionsStaffEntries[0]) {
            for (const instruction of this.parentSourceMeasure.FirstInstructionsStaffEntries[0].Instructions) {
                if (instruction instanceof RhythmInstruction) { // there is not always a RhythmInstruction, but this could be useful some time.
                    timeSignature = (instruction as RhythmInstruction).Rhythm;
                }
            }
        }*/
        const autoBeamOptions: AutoBeamOptions = this.rules.AutoBeamOptions;
        let groups: Fraction[] = (autoBeamOptions.groups ?? []).map(group => new Fraction(group[0], group[1], 0, false))
            .filter(group => group.RealValue > 0);
        const userGaveGroups: boolean = groups.length > 0;
        if (!userGaveGroups) {
            groups = VexFlowMeasure.getDefaultAutoBeamGroups(timeSignature);
        }
        // the beam groups of the measure, counted from its start. A pickup measure is counted from its end.
        let pickupOffset: number = 0;
        if (this.parentSourceMeasure.ImplicitMeasure && this.parentSourceMeasure.measureListIndex === 0) {
            pickupOffset = Math.max(0, timeSignature.RealValue - this.parentSourceMeasure.Duration.RealValue);
        }
        const groupStarts: { start: number, length: Fraction }[] = [];
        for (let start: number = 0, i: number = 0; start < pickupOffset + this.parentSourceMeasure.Duration.RealValue; i++) {
            const length: Fraction = groups[i % groups.length];
            groupStarts.push({ start: start, length: length });
            start += length.RealValue;
        }
        /** The beam group that contains the note, as an index in groupStarts. */
        const getGroupIndex: (staffEntry: GraphicalStaffEntry) => number = (staffEntry: GraphicalStaffEntry): number => {
            const timestamp: number = staffEntry.relInMeasureTimestamp.RealValue + pickupOffset + Fraction.FloatInaccuracyTolerance;
            const nextGroupIndex: number = groupStarts.findIndex(group => group.start > timestamp);
            return nextGroupIndex === -1 ? groupStarts.length - 1 : Math.max(0, nextGroupIndex - 1);
        };

        /** Creates a beam for the notes of one tuplet. */
        const beamTupletNotes: (tupletNotes: LinkedNote[]) => void = (tupletNotes: LinkedNote[]): void => {
            const beamVFNotes: StaveNote[] = tupletNotes.map(tupletNote => tupletNote.vfStaveNote);
            if (!this.canCreateVexFlowBeam(beamVFNotes)) {
                return;
            }
            const vfBeam: VF.Beam = new VF.Beam(beamVFNotes, true);
            if (this.rules.FlatBeams) {
                (<any>vfBeam).render_options.flat_beams = true;
                (<any>vfBeam).render_options.flat_beam_offset = this.rules.FlatBeamOffset;
                (<any>vfBeam).render_options.flat_beam_offset_per_beam = this.rules.FlatBeamOffsetPerBeam;
            }
            this.applyLedgerLineEngravingRule(vfBeam);
            this.autoTupletVfBeams.push(vfBeam);

            const osmdBeam: Beam = new Beam(autoBeamId++);
            osmdBeam.AutoGenerated = true;
            for (const tupletNote of tupletNotes) {
                osmdBeam.addNoteToBeam(tupletNote.sourceNote);
            }
        };

        // each voice is beamed on its own, so that the notes of another voice don't end or join its beams.
        const voiceEntriesPerVoice: Map<number, [GraphicalStaffEntry, GraphicalVoiceEntry][]> = new Map();
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                const voiceId: number = gve.parentVoiceEntry.ParentVoice.VoiceId;
                if (!voiceEntriesPerVoice.has(voiceId)) {
                    voiceEntriesPerVoice.set(voiceId, []);
                }
                voiceEntriesPerVoice.get(voiceId).push([staffEntry, gve]);
            }
        }
        for (const voiceEntries of voiceEntriesPerVoice.values()) {
            // with several voices, the stem direction shows the voice. OSMD sets it only for the notes that sound together with
            //   another voice's, the others would get stems by pitch, and VexFlow would break the beam where the direction changes.
            //   So a beam gets the direction of its notes that have one (e.g. from the XML), otherwise the voice's. Rests don't count:
            //   OSMD sets stems up for a main voice's rests that sound together with another voice even if its notes have stems down.
            const getWantedStemDirection: (notes: Note[]) => number = (notes: Note[]): number => {
                const wantedDirection: StemDirectionType = notes.filter(note => !note.isRest())
                    .map(note => note.ParentVoiceEntry.WantedStemDirection)
                    .find(direction => direction === StemDirectionType.Up || direction === StemDirectionType.Down);
                return wantedDirection === undefined ? undefined : wantedDirection === StemDirectionType.Up ? VF.Stem.UP : VF.Stem.DOWN;
            };
            const voiceStemDirection: number = voiceEntriesPerVoice.size > 1 ?
                getWantedStemDirection(voiceEntries.map(([, gve]) => gve.notes[0].sourceNote)) : undefined;
            let consecutiveBeamableNotes: LinkedNote[] = [];
            let consecutiveNotesGroupIndex: number = 0;
            const addAutoBeam: () => void = (): void => {
                const stemDirection: number = voiceStemDirection === undefined ? undefined :
                    getWantedStemDirection(consecutiveBeamableNotes.map(linkedNote => linkedNote.sourceNote)) ?? voiceStemDirection;
                separateAutoBeams.push({ notes: consecutiveBeamableNotes, groupLength: groupStarts[consecutiveNotesGroupIndex].length,
                    stemDirection: stemDirection });
            };
            let currentTuplet: Tuplet;
            let tupletNotesToAutoBeam: LinkedNote[] = [];
            for (const [staffEntry, gve] of voiceEntries) {
                const vfStaveNote: StaveNote = <StaveNote> (gve as VexFlowVoiceEntry).vfStaveNote;
                const gNote: GraphicalNote = gve.notes[0]; // TODO check for all notes within the graphical voice entry
                const linkedNote: LinkedNote = {
                    vfStaveNote: vfStaveNote,
                    sourceNote: gNote.sourceNote
                };
                const groupIndex: number = getGroupIndex(staffEntry);
                const startsNewGroup: boolean = groupIndex !== consecutiveNotesGroupIndex;
                //const noteIsQuarterOrLonger: boolean = gNote.sourceNote.Length.CompareTo(new Fraction(1, 4)) >= 0; // trusting Fraction class, no float check
                const noteIsQuarterOrLonger: boolean = gNote.sourceNote.Length.RealValue - new Fraction(1, 4).RealValue > (-Fraction.FloatInaccuracyTolerance);
                const unbeamableNote: boolean =
                    gve.parentVoiceEntry.IsGrace || // don't beam grace notes
                    noteIsQuarterOrLonger || // don't beam quarter or longer notes
                    beamedNotes.includes(vfStaveNote);
                if (unbeamableNote || startsNewGroup) { // end beam
                    if (consecutiveBeamableNotes.length >= 2) {
                        // if we already have at least 2 notes to beam, beam them. don't beam notes surrounded by quarter notes etc.
                        addAutoBeam();
                    }
                    consecutiveBeamableNotes = []; // reset notes to beam
                    consecutiveNotesGroupIndex = groupIndex;

                    if (unbeamableNote) {
                        continue;
                    }
                    // else, note will be pushed to consecutiveBeamableNotes after tuplet check, also for note on new beat
                }

                // create beams for tuplets separately
                const noteTuplet: Tuplet = gve.notes[0].sourceNote.NoteTuplet;
                if (noteTuplet) {
                    // check if there are quarter notes or longer in the tuplet, then don't beam.
                    // (TODO: check for consecutiveBeamableNotes inside tuplets like for non-tuplet notes above
                    //   e.g quarter eighth eighth -> beam the two eighth notes)
                    let tupletContainsUnbeamableNote: boolean = false;
                    for (const notes of noteTuplet.Notes) {
                        for (const note of notes) {
                            if (note.NoteTypeXml >= NoteType.QUARTER || // quarter note or longer: don't beam
                            // TODO: don't take Note (head) type from XML, but from current model,
                            //   so that rendering can react dynamically to changes compared to the XML.
                            //   however, taking the note length as fraction is tricky because of tuplets.
                            //   a quarter in a triplet has length < quarter, but quarter note head, which Vexflow can't beam.
                                note.ParentVoiceEntry.IsGrace ||
                                note.isRest() && !this.rules.AutoBeamOptions.beam_rests) {
                                tupletContainsUnbeamableNote = true;
                                break;
                            }
                        }
                        if (tupletContainsUnbeamableNote) {
                            break;
                        }
                    }

                    if (!currentTuplet) {
                        currentTuplet = noteTuplet;
                    } else if (currentTuplet !== noteTuplet) { // new tuplet, finish old one
                        if (tupletNotesToAutoBeam.length > 1) {
                            beamTupletNotes(tupletNotesToAutoBeam);
                        }
                        tupletNotesToAutoBeam = [];
                        currentTuplet = noteTuplet;
                    }
                    if (!tupletContainsUnbeamableNote) {
                        tupletNotesToAutoBeam.push(linkedNote);
                    }
                    continue;
                } else {
                    currentTuplet = undefined;
                }

                consecutiveBeamableNotes.push(linkedNote); // also happens on new beat
            }
            if (tupletNotesToAutoBeam.length >= 2) {
                beamTupletNotes(tupletNotesToAutoBeam);
            }
            if (consecutiveBeamableNotes.length >= 2) {
                addAutoBeam();
            }
        }

        for (const autoBeam of separateAutoBeams) {
            // create options for generateBeams
            const generateBeamOptions: any = {
                beam_middle_only: autoBeamOptions.beam_middle_rests_only,
                beam_rests: autoBeamOptions.beam_rests,
                maintain_stem_directions: autoBeamOptions.maintain_stem_directions && autoBeam.stemDirection === undefined,
                stem_direction: autoBeam.stemDirection,
            };
            // the notes are inside one beam group. In simple meters without groups given, VexFlow's default (2/8) still
            //   divides the beat further, e.g. eighths in pairs in 2/2.
            if (userGaveGroups || autoBeam.groupLength.Numerator > 1) {
                generateBeamOptions.groups = [new VF.Fraction(autoBeam.groupLength.Numerator, autoBeam.groupLength.Denominator)];
            }
            const beamVFNotes: StaveNote[] = autoBeam.notes.map(linkedNote => linkedNote.vfStaveNote);
            const newBeams: VF.Beam[] = VF.Beam.generateBeams(beamVFNotes, generateBeamOptions);
            for (const vfBeam of newBeams) {
                if (this.rules.FlatBeams) {
                    (<any>vfBeam).render_options.flat_beams = true;
                    (<any>vfBeam).render_options.flat_beam_offset = this.rules.FlatBeamOffset;
                    (<any>vfBeam).render_options.flat_beam_offset_per_beam = this.rules.FlatBeamOffsetPerBeam;
                }
                this.applyLedgerLineEngravingRule(vfBeam);
                this.autoVfBeams.push(vfBeam);
            }
        }
    }

    /** The default beam groups for automatic beaming in a time signature, as fractions of a whole note:
     *  compound meters (6/8, 9/8, 12/8, 6/4, 6/16...) per dotted beat, 3/8 and 3/16 per measure, 5/8 as 3+2 and 7/8 as 3+2+2
     *  (like MuseScore; the music may also be grouped 2+3 or 2+2+3, which can be given in AutoBeamOptions.groups),
     *  other meters with eighths or shorter as the beat in twos (2/8, 4/8), and simple meters per beat (2/4, 3/4, 4/4, 2/2...).
     */
    public static getDefaultAutoBeamGroups(timeSignature: Fraction): Fraction[] {
        const beats: number = timeSignature.Numerator;
        const beatType: number = timeSignature.Denominator;
        const group: (numberOfBeats: number) => Fraction = (numberOfBeats: number): Fraction => new Fraction(numberOfBeats, beatType, 0, false);
        if (beats % 3 === 0 && (beats > 3 || beatType >= 8)) {
            return [group(3)];
        }
        if (beatType >= 8) {
            if (beats === 5) {
                return [group(3), group(2)];
            }
            if (beats === 7) {
                return [group(3), group(2), group(2)];
            }
            return [group(Math.min(2, beats))];
        }
        return [group(1)];
    }

    /**
     * Enhances engraving for specific scenarios, such as scale runs that reach deep into ledger lines.
     * VexFlow naturally pushes beams far outward to ensure minimum stem lengths. However, for notes
     * extremely high or low on the staff, this results in visually sparse, floating beams. Musicians
     * generally prefer beams to anchor closer to the staff (e.g. the 2nd/3rd line) to reduce visual spread,
     * provided it doesn't violate minimum stem lengths.
     *
     * This patch hooks into VexFlow's calculateSlope method to apply a post-calculation y_shift.
     * By exclusively extending stems (pulling down-stems down and up-stems up), we mathematically
     * guarantee we never squash stems or cross noteheads, perfectly preserving VexFlow's minimum bounds.
     */
    private applyLedgerLineEngravingRule(vfBeam: VF.Beam): void {
        const rules: EngravingRules = this.rules;
        const patchSlope: any = (originalMethod: any): any => {
            return function(this: any): void {
                if (originalMethod) {
                    originalMethod.call(this);
                }

                if (!rules || !rules.OptimizeExtremeLedgerBeams) {
                    return; // Opt-out gate for native VexFlow baseline
                }

                if (!this.notes || this.notes.length === 0) {
                    return;
                }

                const stemDirection: number = this.stem_direction;
                if (stemDirection !== -1 && stemDirection !== 1) {
                    return; // Ignore cross-staff or mixed beams
                }

                const stave: VF.Stave = this.notes[0].getStave();
                if (!stave) {
                    return;
                }

                const isDown: boolean = stemDirection === -1;

                // Require notes reaching deep extreme ledger line depth (>= 3 full ledger lines outside staff, e.g. E6/G6):
                // Down-stems (notes above staff): Y <= Line -3.0 (E6 / 3+ ledger lines above staff)
                // Up-stems (notes below staff): Y >= Line 7.0 (A2 / 3+ ledger lines below staff)
                const thresholdY: number = stave.getYForLine(isDown ? -3.0 : 7.0);
                const hasExtremeLedgerLine: boolean = this.notes.some((note: any) =>
                    note.getYs().some((y: number) => isDown ? y <= thresholdY : y >= thresholdY)
                );

                if (!hasExtremeLedgerLine) {
                    return; // Normal run, let VexFlow render 100% natively.
                }

                const firstStemX: number = this.notes[0].getStemX();
                const lastStemX: number = this.notes[this.notes.length - 1].getStemX();
                let dx: number = lastStemX - firstStemX;
                if (dx === 0) { dx = 1; }

                const MIN_STEM_HEIGHT: number = 28; // ~2.8 staff spaces minimum stem length
                const staffCenterY: number = stave.getYForLine(2); // Y=20 (3rd/middle line of staff)
                const SLANT_AMOUNT: number = 6.0; // 0.6 staff space slant toward extreme note
                const getNoteY: (ys: number[]) => number = (ys: number[]) => isDown ? Math.max(...ys) : Math.min(...ys);

                const firstNoteY: number = getNoteY(this.notes[0].getYs());
                const lastNoteY: number = getNoteY(this.notes[this.notes.length - 1].getYs());

                const isFirstInner: boolean = isDown ? firstNoteY > lastNoteY : firstNoteY < lastNoteY;
                const slantOffset: number = (isDown ? -1 : 1) * SLANT_AMOUNT;
                const proposedFirstY: number = staffCenterY + (isFirstInner ? 0 : slantOffset);
                const proposedLastY: number = staffCenterY + (isFirstInner ? slantOffset : 0);

                this.slope = (proposedLastY - proposedFirstY) / dx;

                // Enforce MIN_STEM_HEIGHT guard across all notes in beam
                let requiredFirstY: number = proposedFirstY;
                for (const note of this.notes) {
                    const ys: number[] = note.getYs();
                    if (ys.length === 0) { continue; }
                    const noteY: number = getNoteY(ys);
                    const stemX: number = note.getStemX();
                    const proposedBeamY: number = proposedFirstY + (stemX - firstStemX) * this.slope;
                    const boundBeamY: number = noteY + (isDown ? MIN_STEM_HEIGHT : -MIN_STEM_HEIGHT);

                    if (isDown ? proposedBeamY < boundBeamY : proposedBeamY > boundBeamY) {
                        const neededFirstY: number = boundBeamY - (stemX - firstStemX) * this.slope;
                        requiredFirstY = isDown ? Math.max(requiredFirstY, neededFirstY) : Math.min(requiredFirstY, neededFirstY);
                    }
                }

                const defaultFirstY: number = this.notes[0].getStemExtents ? this.notes[0].getStemExtents().topY : 0;
                this.y_shift = requiredFirstY - defaultFirstY;
            };
        };

        if ((<any>vfBeam).calculateSlope) {
            (<any>vfBeam).calculateSlope = patchSlope((<any>vfBeam).calculateSlope);
        }
        if ((<any>vfBeam).calculateFlatSlope) {
            (<any>vfBeam).calculateFlatSlope = patchSlope((<any>vfBeam).calculateFlatSlope);
        }
    }

    /**
     * Complete the creation of VexFlow Tuplets in this measure
     */
    public finalizeTuplets(): void {
        // The following line resets the created VF Tuplets and
        // created them brand new. Is this needed? And more importantly,
        // should the old tuplets be removed manually from the notes?
        this.vftuplets = {};
        this.incompleteCrossStaffTuplets = [];
        for (const voiceID in this.tuplets) {
            if (this.tuplets.hasOwnProperty(voiceID)) {
                let vftuplets: VF.Tuplet[] = this.vftuplets[voiceID];
                if (!vftuplets) {
                    vftuplets = this.vftuplets[voiceID] = [];
                }
                for (const tupletBuilder of this.tuplets[voiceID]) {
                    vftuplets.push(this.createVfTuplet(tupletBuilder, Number(voiceID), vftuplets.length));
                }
                VexFlowMeasure.levelConsecutiveTuplets(this.tuplets[voiceID], vftuplets);
            }
        }
    }

    /**
     * Gives the VexFlow tuplets of a voice that follow each other in the measure on the same side (the next one starts where
     * the last one ends) one height: VexFlowPatch tuplet.js getYPosition() puts each of a levelGroup at the farthest of
     * their own places. A tuplet crossing the staves (made later, completeCrossStaffTuplets()) or with no VexFlow tuplet
     * ends a run. Same as osmd-dart (VexFlowMeasure._levelConsecutiveTuplets).
     */
    private static levelConsecutiveTuplets(builders: [Tuplet, VexFlowVoiceEntry[]][], vftuplets: VF.Tuplet[]): void {
        const start: (entries: VexFlowVoiceEntry[]) => number = entries =>
            Math.min(...entries.map(entry => entry.parentVoiceEntry.Timestamp.RealValue));
        const end: (entries: VexFlowVoiceEntry[]) => number = entries =>
            Math.max(...entries.map(entry => entry.parentVoiceEntry.Timestamp.RealValue +
                (entry.notes[0]?.sourceNote.Length.RealValue ?? 0)));
        let group: any[] = [];
        for (let i: number = 0; i < vftuplets.length; i++) {
            const vftuplet: any = vftuplets[i];
            if (!vftuplet) {
                group = [];
                continue;
            }
            // (a tuplet in the group is the one before this one: a missing one starts a new group)
            const previous: any = group[group.length - 1];
            if (!previous || previous.location !== vftuplet.location ||
                Math.abs(end(builders[i - 1][1]) - start(builders[i][1])) > 1e-6) {
                group = [];
            }
            group.push(vftuplet);
            vftuplet.levelGroup = group;
        }
    }

    /** Whether the graphical voice entries hold every voice entry of the tuplet's notes (a tuplet crossing the staves is
     *  complete once both staves' measures brought theirs, see createVfTuplet()). Not a hidden note's or rest's: it isn't given
     *  to its tuplet (MusicSheetCalculator.handleStaffEntries()), and waiting for it left the tuplet without its number
     *  (Joachim, Hebräische Melodien Op.9 I, piano m60: two eighth rests and a hidden one under a 3). */
    private static coversTupletVoiceEntries(tuplet: Tuplet, entries: VexFlowVoiceEntry[]): boolean {
        for (const notes of tuplet.Notes) {
            for (const note of notes) {
                if (!note.isVisible() && !note.sharesNoteheadWithVisibleUnisonNote()) {
                    continue;
                }
                if (!entries.some((entry: VexFlowVoiceEntry) => entry.parentVoiceEntry === note.ParentVoiceEntry)) {
                    return false;
                }
            }
        }
        return true;
    }

    /** The VexFlow tuplet of a tuplet builder (see finalizeTuplets()), undefined when it gets none. */
    private createVfTuplet(tupletBuilder: [Tuplet, VexFlowVoiceEntry[]], voiceID: number, index: number): VF.Tuplet {
                    const tupletStaveNotes: VF.StaveNote[] = [];
                    let tupletVoiceEntries: VexFlowVoiceEntry[] = tupletBuilder[1];
                    let crossesStaves: boolean = false;
                    const owner: VexFlowMeasure = this.crossStaffTupletOwner(tupletBuilder[0]);
                    if (owner !== this) {
                        // a tuplet crossing the staves is one group of the measure on its number's side (see crossStaffTupletOwner())
                        owner.adoptCrossStaffTupletEntries(voiceID, tupletBuilder[0], tupletVoiceEntries);
                        if (this.crossStaffTupletOwners.indexOf(owner) < 0) {
                            this.crossStaffTupletOwners.push(owner);
                        }
                        return undefined;
                    }
                    if (tupletVoiceEntries.some((entry: VexFlowVoiceEntry) => entry.parentStaffEntry.parentMeasure !== this) ||
                        !VexFlowMeasure.coversTupletVoiceEntries(tupletBuilder[0], tupletVoiceEntries)) {
                        // a tuplet crossing the staves: its notes in time order, once the other staff's measure has created
                        //   them (it follows this one in the column, see completeCrossStaffTuplets())
                        if (tupletVoiceEntries.some((entry: VexFlowVoiceEntry) => !entry.vfStaveNote) ||
                            !VexFlowMeasure.coversTupletVoiceEntries(tupletBuilder[0], tupletVoiceEntries)) {
                            this.incompleteCrossStaffTuplets.push([voiceID, index]);
                            return undefined;
                        }
                        tupletVoiceEntries = tupletVoiceEntries.slice().sort((a: VexFlowVoiceEntry, b: VexFlowVoiceEntry) =>
                            a.parentVoiceEntry.Timestamp.RealValue - b.parentVoiceEntry.Timestamp.RealValue ||
                            Number(b.parentVoiceEntry.IsGrace) - Number(a.parentVoiceEntry.IsGrace));
                        crossesStaves = true;
                    }
                    for (const tupletVoiceEntry of tupletVoiceEntries) {
                      tupletStaveNotes.push(((tupletVoiceEntry).vfStaveNote as StaveNote));
                    }
                    // A tuplet opened and closed at one written note or chord (a tremolo standing for its notes) has its number
                    //   too: MusicXML shows it unless show-number is "none". Not one with a single note left to draw here (of a
                    //   cross-staff tuplet, or beside invisible ones), nor a rest, unless show-number is "actual": a triplet whose
                    //   beamed notes are a tuplet of their own without a number (Brahms, Cello Sonata No. 2 Op. 99 I, piano m42).
                    //   Same as osmd-dart.
                    const singleLabel: boolean = tupletStaveNotes.length === 1 && tupletBuilder[0].Notes.length === 1 &&
                        !tupletBuilder[0].ShowNumberNoneGivenInXml && tupletBuilder[0].TupletLabelNumber > 0 &&
                        tupletBuilder[0].Notes[0].some(note => (!note.isRest() || tupletBuilder[0].ShowNumberActualGivenInXml) &&
                            note.PrintObject);
                    if (tupletStaveNotes.length > 1 || singleLabel) {
                      const tuplet: Tuplet = tupletBuilder[0];
                      const notesOccupied: number = tuplet.Notes[0][0].NormalNotes;
                      const bracketed: boolean = this.isTupletBracketed(tuplet);
                      let location: number = VF.Tuplet.LOCATION_TOP;
                      if (tuplet.tupletLabelNumberPlacement === PlacementEnum.Below) {
                          location = VF.Tuplet.LOCATION_BOTTOM;
                      }
                      let yOffset: number = 0;
                      if (this.isTabMeasure) {
                        yOffset = this.rules.TabTupletYOffsetBottom * 10;
                        if (location === VF.Tuplet.LOCATION_TOP) {
                            yOffset = this.rules.TabTupletYOffsetTop * -10;
                            const firstNote: Note = tuplet.Notes[0][0];
                            if (firstNote?.hasTabEffects()) {
                                yOffset -= this.rules.TabTupletYOffsetEffects * 10;
                            }
                        }
                      }
                      const putBackOuterRests: () => void = this.keepOuterTupletRests(tupletStaveNotes);
                      const vftuplet: VF.Tuplet = new VF.Tuplet(tupletStaveNotes,
                        {
                          bracketed: bracketed,
                          location: location,
                          notes_occupied: notesOccupied,
                          num_notes: tuplet.TupletLabelNumber, //, location: -1, ratioed: true
                          ratioed: tuplet.Ratioed,
                          y_offset: yOffset,
                        });
                      putBackOuterRests();
                      (vftuplet as any).curved = tuplet.CurvedBracket; // drawn as an arc if it is bracketed, see tuplet.js draw()
                      if (crossesStaves) {
                        // A tuplet crossing the staves is made once the other staff's notes exist, after the voice of one of
                        //   the staves was built: VexFlow multiplied its notes' ticks again, unreduced (4096/6 for the voice's
                        //   2048/3), and the formatter, which keys its tick contexts by numerators over the voices' common
                        //   denominator, put the rest of that staff's notes in contexts of their own, right of the other staff's
                        //   later notes (Lili Boulanger, D'un matin de printemps, harp m81). The notes get back the ticks of
                        //   their graphical length, as the voice gives them (a voice built later sets the same ones).
                        for (const entry of tupletVoiceEntries) {
                          const graphicalLength: Fraction = entry.notes[0]?.graphicalNoteLength;
                          if (graphicalLength && !entry.isStandAloneGrace) {
                            VexFlowMeasure.setTicksToGraphicalLength(entry.vfStaveNote.getTicks(), graphicalLength);
                          }
                        }
                      }
                      return vftuplet;
                    }
                    // Fewer than two notes to draw in this measure, e.g. a cross-staff tuplet with one note in this staff, or a tuplet
                    //   with invisible rests (MusicSheetCalculator adds a hidden note to its tuplet only if it shares its notehead with
                    //   a visible unison note). No VexFlow tuplet for it, but keep its place in the list, so that
                    //   this.vftuplets[voiceID][i] stays the VexFlow tuplet of this.tuplets[voiceID][i], as draw() pairs them.
                    return undefined;
    }

    /**
     * Whether the arc of one of this measure's tuplets with a curved bracket (Tuplet.CurvedBracket) is also the slur: a solid
     * slur from the tuplet's first note to its last one, on the side of the tuplet's number. Engravers print one arc for the
     * two, so the slur isn't drawn again over it. It stays in the staffline's slurs: the layout keeps its room.
     */
    public curvedTupletDrawsSlur(slur: Slur): boolean {
        for (const voiceID in this.vftuplets) {
            if (!this.vftuplets.hasOwnProperty(voiceID)) {
                continue;
            }
            for (let i: number = 0; i < this.vftuplets[voiceID].length; i++) {
                const vftuplet: any = this.vftuplets[voiceID][i];
                if (!vftuplet?.curved || !vftuplet.bracketed) {
                    continue;
                }
                const tuplet: Tuplet = this.tuplets[voiceID][i][0];
                if (tuplet.Notes[0][0] === slur.StartNote &&
                    CollectionUtil.last(tuplet.Notes).indexOf(slur.EndNote) >= 0 &&
                    slur.LineType === undefined && slur.PlacementXml === tuplet.tupletLabelNumberPlacement) {
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * Sets a VexFlow note's ticks to its graphical length, reduced (2048/3 for a sextuplet 16th): the formatter keys its tick
     * contexts by numerators over the voices' common denominator, so the same length has to have the same fraction in every voice.
     */
    private static setTicksToGraphicalLength(vfTicks: VF.Fraction, graphicalLength: Fraction): void {
        // Calculate ticks using VexFlow Fraction to preserve precision.
        // graphicalLength.RealValue is the note length as a fraction of a whole note.
        // VF.RESOLUTION (e.g., 16384) is the number of ticks for a whole note.
        // We use Fraction arithmetic to avoid floating-point precision issues.
        // Fraction keeps the whole part apart (WholeValue), so a length of a whole note or more needs the expanded numerator.
        vfTicks.numerator = graphicalLength.GetExpandedNumerator() * VF.RESOLUTION;
        vfTicks.denominator = graphicalLength.Denominator;
        // Simplify the fraction to reduce large numbers
        vfTicks.simplify();
    }

    public layoutStaffEntry(graphicalStaffEntry: GraphicalStaffEntry): void {
        return;
    }

    /** Whether a grace note gets the slash given in the XML (slash="yes"): only the first of several grace notes in a row
     *  (Vexflow would draw a slash through each of them), and not a hidden one (Vexflow would draw its slash anyway). */
    private hasGraceSlash(graceGve: GraphicalVoiceEntry, isFirstGraceNote: boolean): boolean {
        return isFirstGraceNote && graceGve.parentVoiceEntry.GraceNoteSlash &&
            graceGve.notes.some((note: GraphicalNote) => note.sourceNote.isVisible());
    }

    public graphicalMeasureCreatedCalculations(): void {
        let graceGVoiceEntriesBefore: GraphicalVoiceEntry[] = [];
        const graveGVoiceEntriesAdded: GraphicalVoiceEntry[] = [];
        for (const graphicalStaffEntry of this.staffEntries as VexFlowStaffEntry[]) {
            for (const key of graphicalStaffEntry.vfKeys) {
                key.attachedToNote = false;
            }
        }
        for (const graphicalStaffEntry of this.staffEntries as VexFlowStaffEntry[]) {
            graceGVoiceEntriesBefore = [];
            // The voices with a main note (or rest) here: their grace notes wait for it, and another voice's entry listed
            //   between them doesn't take them (Tchaikovsky Op.35 III m402 Oboes: grace, voice 2's whole-measure rest,
            //   backup, grace, main note). Grace notes of a voice with no main note here go to the next main note of any voice.
            const voicesWithMainNote: Set<Voice> = new Set<Voice>(graphicalStaffEntry.graphicalVoiceEntries
                .filter((entry: GraphicalVoiceEntry) => !entry.parentVoiceEntry.IsGrace)
                .map((entry: GraphicalVoiceEntry) => entry.parentVoiceEntry.ParentVoice));
            const voicesWithGraceAfterMainNote: Set<Voice> = new Set<Voice>();
            // create vex flow Stave Notes:
            for (const gve of graphicalStaffEntry.graphicalVoiceEntries) {
                if (gve.parentVoiceEntry.IsGrace) {
                    graveGVoiceEntriesAdded.push(gve);
                    if (gve.parentVoiceEntry.GraceAfterMainNote) {
                        // grace notes after their main note (a Nachschlag, e.g. ending a trill at the end of the measure) share
                        //   the main note's staff entry (see InstrumentReader.attachGraceNotesAfterMainNote), but are drawn as
                        //   stand-alone grace notes right of it: own tickables of the vexflow voice (added below),
                        //   not a GraceNoteGroup attached to a following main note.
                        gve.GraceSlash = this.hasGraceSlash(gve, !voicesWithGraceAfterMainNote.has(gve.parentVoiceEntry.ParentVoice));
                        voicesWithGraceAfterMainNote.add(gve.parentVoiceEntry.ParentVoice);
                        (gve as VexFlowVoiceEntry).vfStaveNote = VexFlowConverter.StaveNote(gve);
                        continue;
                    }
                    // save grace notes for the next non-grace note
                    graceGVoiceEntriesBefore.push(gve);
                    continue;
                }
                (gve as VexFlowVoiceEntry).vfStaveNote = VexFlowConverter.StaveNote(gve);
                //if (!gve.notes[0].sourceNote.PrintObject) {
                    // note can now also be added as StaveNote instead of GhostNote, because we set it to transparent

                    // previous method: add as GhostNote instead of StaveNote. Can cause formatting issues if critical notes are missing in the measure
                    // don't render note. add ghost note, otherwise Vexflow can have issues with layouting when voices not complete.
                    //(gve as VexFlowVoiceEntry).vfStaveNote = VexFlowConverter.GhostNote(gve.notes[0].sourceNote.Length);
                    //graceGVoiceEntriesBefore = []; // if note is not rendered, its grace notes shouldn't be rendered, might need to be removed
                    //continue;
                //}
                const mainVoice: Voice = gve.parentVoiceEntry.ParentVoice;
                const isGraceOfMainNote: (graceGve: GraphicalVoiceEntry) => boolean = (graceGve: GraphicalVoiceEntry): boolean =>
                    graceGve.parentVoiceEntry.ParentVoice === mainVoice || !voicesWithMainNote.has(graceGve.parentVoiceEntry.ParentVoice);
                const gracesOfMainNote: GraphicalVoiceEntry[] = graceGVoiceEntriesBefore.filter(isGraceOfMainNote);
                if (gracesOfMainNote.length > 0) {
                    graceGVoiceEntriesBefore = graceGVoiceEntriesBefore.filter(
                        (graceGve: GraphicalVoiceEntry) => !isGraceOfMainNote(graceGve));
                    const graceSlur: boolean = gracesOfMainNote.some(
                        (graceGve: GraphicalVoiceEntry) => graceGve.parentVoiceEntry.DrawsGraceGroupSlur);
                    // add grace notes that came before this main note to a GraceNoteGroup in Vexflow, attached to the main note
                    const graceNotes: VF.GraceNote[] = [];
                    for (let i: number = 0; i < gracesOfMainNote.length; i++) {
                        const gveGrace: VexFlowVoiceEntry = <VexFlowVoiceEntry>gracesOfMainNote[i];
                        //if (gveGrace.notes[0].sourceNote.PrintObject) {
                        // grace notes should generally be rendered independently of main note instead of skipped if main note is invisible
                        // could be an option to make grace notes transparent if main note is transparent. set grace notes' PrintObject to false then.
                        gveGrace.GraceSlash = this.hasGraceSlash(gveGrace, i === 0);
                        const vfStaveNote: StaveNote = VexFlowConverter.StaveNote(gveGrace);
                        gveGrace.vfStaveNote = vfStaveNote;
                        this.attachInStaffKeys(graphicalStaffEntry, vfStaveNote);
                        graceNotes.push(vfStaveNote);
                    }
                    const graceNoteGroup: VF.GraceNoteGroup = new VF.GraceNoteGroup(graceNotes, graceSlur);
                    // the group's arc starts at the grace note the XML slurs to the main note
                    (graceNoteGroup as any).slur_grace_index = Math.max(0, gracesOfMainNote.findIndex(
                        (graceGve: GraphicalVoiceEntry) => graceGve.parentVoiceEntry.StartsGraceGroupSlur));
                    // and ends at the main chord's note the XML slurs it to, when it names another one than the first
                    const slurEndNote: Note = gracesOfMainNote.find(
                        (graceGve: GraphicalVoiceEntry) => graceGve.parentVoiceEntry.StartsGraceGroupSlur)?.parentVoiceEntry.GraceGroupSlurEndNote;
                    (graceNoteGroup as any).slur_end_key = !slurEndNote ? undefined :
                        (gve.notes.find((n: GraphicalNote) => n.sourceNote === slurEndNote) as VexFlowGraphicalNote)?.vfnoteIndex;
                    // the group's arc to the main note follows the grace note's stem unless the XML places the slur
                    const graceSlurPlacement: PlacementEnum = gracesOfMainNote.find(
                        (graceGve: GraphicalVoiceEntry) => graceGve.parentVoiceEntry.DrawsGraceGroupSlur)?.parentVoiceEntry.GraceSlurPlacement;
                    if (this.rules.SlurPlacementFromXML &&
                        (graceSlurPlacement === PlacementEnum.Above || graceSlurPlacement === PlacementEnum.Below)) {
                        (graceNoteGroup as any).slur_direction = graceSlurPlacement === PlacementEnum.Below ?
                            VF.StaveNote.STEM_UP : VF.StaveNote.STEM_DOWN; // a VexFlow tie for stem up curves below the notes
                        // a second slur to the main note, placed on the other side
                        const otherPlacement: PlacementEnum = graceSlurPlacement === PlacementEnum.Below ?
                            PlacementEnum.Above : PlacementEnum.Below;
                        const graceIndex: number = gracesOfMainNote.findIndex(
                            (graceGve: GraphicalVoiceEntry) => graceGve.parentVoiceEntry.hasGraceGroupSlur(otherPlacement));
                        if (graceIndex >= 0) {
                            (graceNoteGroup as any).second_slur_options = {
                                direction: otherPlacement === PlacementEnum.Below ? VF.StaveNote.STEM_UP : VF.StaveNote.STEM_DOWN,
                                grace_index: graceIndex,
                            };
                        }
                    }
                    let xMargin: number = this.rules.GraceNoteGroupXMargin;
                    if (graceNotes.length > 1) {
                        xMargin /= 3; // prevent overlap. multiple grace notes end up closer to the main note.
                    }
                    (graceNoteGroup as any).spacing = xMargin * 10;
                    ((gve as VexFlowVoiceEntry).vfStaveNote as StaveNote).addModifier(0, graceNoteGroup);
                }
            }
            // remaining grace notes without a main note after them in this staff entry (e.g. at the end of the measure,
            //   or in a voice that has no other note here), turned into stand-alone grace notes:
            const voicesWithStandAloneGrace: Set<Voice> = new Set<Voice>();
            for (const graceGve of graceGVoiceEntriesBefore) {
                graceGve.GraceSlash = this.hasGraceSlash(graceGve, !voicesWithStandAloneGrace.has(graceGve.parentVoiceEntry.ParentVoice));
                voicesWithStandAloneGrace.add(graceGve.parentVoiceEntry.ParentVoice);
                (graceGve as VexFlowVoiceEntry).vfStaveNote = VexFlowConverter.StaveNote(graceGve);
                (graceGve as VexFlowVoiceEntry).isStandAloneGrace = true;
            }
        }

        this.reserveRoomForRestsInChords();
        this.alignTremoloStems();
        // const t0: number = performance.now();
        this.finalizeBeams();
        // const t1: number = performance.now();
        // console.log("Call to finalizeBeams in VexFlowMeasure took " + (t1 - t0) + " milliseconds.");

        this.finalizeTuplets();
        for (const owner of this.crossStaffTupletOwners) {
            owner.completeCrossStaffTuplets();
        }

        const voices: Voice[] = this.getVoicesWithinMeasure();

        // Calculate offsets for fingerings and string numbers.
        if (this.rules.RenderFingerings || this.rules.RenderStringNumbersClassical) {
            for (const graphicalStaffEntry of this.staffEntries as VexFlowStaffEntry[]) {
                graphicalStaffEntry.setModifierXOffsets();
            }
        }

        for (const voice of voices) {
            if (!voice) {
                continue;
            }
            //const isMainVoice: boolean = !(voice instanceof LinkedVoice);

            // add a vexFlow voice for this voice:
            this.vfVoices[voice.VoiceId] = new VF.Voice({
                        beat_value: this.parentSourceMeasure.ActiveTimeSignature.Denominator,
                        num_beats: this.parentSourceMeasure.ActiveTimeSignature.Numerator,
                        resolution: VF.RESOLUTION,
                    }).setMode(VF.Voice.Mode.SOFT);

            const restFilledEntries: GraphicalVoiceEntry[] = this.getRestFilledVexFlowStaveNotesPerVoice(voice);
                    // .sort((a,b) => a.)
            // the staff entry whose in-measure clef this voice has drawn (once, e.g. not before each stand-alone grace note there)
            let staffEntryWithClef: VexFlowStaffEntry;
            // create vex flow voices and add tickables to it:
            for (const voiceEntry of restFilledEntries) {
                if (voiceEntry.parentVoiceEntry) {
                    if (voiceEntry.parentVoiceEntry.IsGrace && !voiceEntry.parentVoiceEntry.GraceAfterMainNote &&
                        !(voiceEntry as VexFlowVoiceEntry).isStandAloneGrace) {
                        continue;
                    }
                }

                const vexFlowVoiceEntry: VexFlowVoiceEntry = voiceEntry as VexFlowVoiceEntry;
                if (vexFlowVoiceEntry.vfStaveNote.getTicks().denominator === 0) {
                    vexFlowVoiceEntry.vfStaveNote.getTicks().denominator = 1;
                    // TODO not sure why the ticks aren't calculated correctly, see #1073
                    // if denominator === 0, addTickable() below goes into an infinite loop.
                    // continue; // previous solution, but can lead to valid notes skipped, further problems, see #1073
                }

                // Fix tick values for tuplet notes to ensure cross-voice alignment.
                // VexFlow calculates ticks based on note type and time-modification, but when
                // different voices use different normal-type values in their tuplets, the calculated
                // ticks can differ even for notes at the same timestamp. We use graphicalNoteLength
                // (which represents the actual musical duration) to calculate correct tick values.
                // The same correction is applied when the XML <type> (+<dot>s) disagrees with the
                // actual <duration> (e.g. an invisible rest with type half + dot, but a duration of
                // only 2.5 quarters): otherwise the vexflow tick counting of the voice goes out of
                // sync and all following notes of the voice are misaligned with the other voices.
                if (voiceEntry.notes.length > 0 && voiceEntry.notes[0].sourceNote) {
                    const sourceNote: Note = voiceEntry.notes[0].sourceNote;
                    const graphicalLength: Fraction = voiceEntry.notes[0].graphicalNoteLength;
                    const vfTicks: VF.Fraction = vexFlowVoiceEntry.vfStaveNote.getTicks();
                    // whole measure rests keep their vexflow "w" ticks: nothing follows them
                    //   in the voice, and correcting them would change spacing unnecessarily. (Not those with a place on
                    //   the staff, which are next to the notes of another voice: the longer ticks leave room after the last.)
                    const isWholeMeasureRest: boolean = !(vexFlowVoiceEntry.vfStaveNote as any).osmdPositionedMeasureRest &&
                        (sourceNote.IsWholeMeasureRest ||
                        this.parentSourceMeasure.isWholeMeasureLength(graphicalLength, sourceNote));
                    const ticksMismatch: boolean =
                        Math.abs(vfTicks.value() - graphicalLength.RealValue * VF.RESOLUTION) > 0.001;
                    // (not for stand-alone grace notes, whose vexflow ticks the rest filling above has used and fitted)
                    if (!vexFlowVoiceEntry.isStandAloneGrace && (sourceNote.NoteTuplet ||
                        (ticksMismatch && !isWholeMeasureRest && !voiceEntry.parentVoiceEntry?.IsGrace))) {
                        VexFlowMeasure.setTicksToGraphicalLength(vfTicks, graphicalLength);
                    }
                }

                // check for in-measure clefs:
                // Note: we used to only add clefs in main voice to not add them twice,
                //   but there are many legitimate clefs e.g. in 2nd voices, and this doesn't seem to cause issues.
                //if (isMainVoice) {
                const vfse: VexFlowStaffEntry = vexFlowVoiceEntry.parentStaffEntry as VexFlowStaffEntry;
                // (not for grace notes after their main note, which share its staff entry but are drawn right of it)
                if (vfse && !voiceEntry.parentVoiceEntry?.GraceAfterMainNote) {
                    this.attachInStaffKeys(vfse, vexFlowVoiceEntry.vfStaveNote as VF.StaveNote);
                }
                if (vfse && vfse.vfClefBefore && vfse.vfKeys.length === 0 && !this.inStaffBarlineAt(vfse.sourceStaffEntry.Timestamp) &&
                    !voiceEntry.parentVoiceEntry?.GraceAfterMainNote && vfse !== staffEntryWithClef) {
                    staffEntryWithClef = vfse;
                    // the clef is drawn with the style of a hidden note's notehead: transparent, or with RenderHiddenNotes in
                    //   HiddenNotesColor (VexFlowVoiceEntry.color()); the notes of a hidden voice are transparent too
                    const clefNote: Note = voiceEntry.notes[0]?.sourceNote;
                    if (clefNote && (!clefNote.PrintObject || !clefNote.isVisible())) {
                        const clefColor: string = this.rules.DefaultColorMusic || "#000000";
                        // need to cast to any because ClefNote actually extends Note, which extends Tickable, which extends Element,
                        //   which has setStyle. But in our definitions, Tickable doesn't implement anything, so it doesn't have setStyle.
                        (vfse.vfClefBefore as any).setStyle({ fillStyle: clefColor, strokeStyle: clefColor });
                    }
                    // add clef as NoteSubGroup so that we get modifier layouting
                    const clefModifier: NoteSubGroup = new NoteSubGroup( [vfse.vfClefBefore] );
                    if (vfse.vfClefAfterGraceNotes) {
                        VexFlowMeasure.drawClefAfterGraceNotes(clefModifier);
                    }
                    const vfStaveNote: any = vexFlowVoiceEntry.vfStaveNote;
                    if (vfStaveNote && typeof vfStaveNote.addModifier === "function") {
                        vfStaveNote.addModifier(0, clefModifier);
                    }
                }

                if (voiceEntry.notes.length === 0 || !voiceEntry.notes[0] || !voiceEntry.notes[0].sourceNote.isVisible()) {
                    // GhostNote: still allow in-measure clefs on invisible notes, but skip other modifiers.
                    this.vfVoices[voice.VoiceId].addTickable(vexFlowVoiceEntry.vfStaveNote);
                    continue;
                }

                if (!voiceEntry.parentVoiceEntry?.IsGrace) {
                    // add fingering
                    if (voiceEntry.parentVoiceEntry && this.rules.RenderFingerings) {
                        if (this.rules.FingeringPosition === PlacementEnum.Left ||
                            this.rules.FingeringPosition === PlacementEnum.Right) {
                                this.createFingerings(voiceEntry);
                        } else { // the others are created in MusicSheetCalculator.calculateFingerings() as Labels
                            this.createFingeringsBesideHeads(voiceEntry);
                        }
                    }
                    if (voiceEntry.parentVoiceEntry && this.rules.RenderStringNumbersClassical) {
                        this.createStringNumber(voiceEntry);
                    }

                    // add Arpeggio
                    this.createArpeggio(voiceEntry);
                    this.createNonArpeggiateBracket(voiceEntry);
                }

                this.vfVoices[voice.VoiceId].addTickable(vexFlowVoiceEntry.vfStaveNote);
            }
        }
        this.createInStaffInstructionVoice();
        this.setStemDirectionFromVexFlow();
        for (const graceGVoiceEntry of graveGVoiceEntriesAdded) {
            if (this.rules.RenderFingerings) {
                this.createFingerings(graceGVoiceEntry);
            }
            if (this.rules.RenderStringNumbersClassical) {
                this.createStringNumber(graceGVoiceEntry);
            }
            this.createArpeggio(graceGVoiceEntry);
            this.createNonArpeggiateBracket(graceGVoiceEntry);
        }
        this.createArticulations();
        this.createOrnaments();
    }

    /**
     * An in-staff clef that follows the grace notes of its note (ClefInstruction.AfterGraceNotes) is drawn between them
     * and the note (Schumann, Myrthen 24 m17: a grace chord in the G clef, then the F clef, then the chords). VexFlow
     * formats a note's grace notes next to it and a note subgroup (the clef) left of them, but draws both from the
     * leftmost modifier position: they overlapped. The clef is moved right of the room reserved for the grace notes
     * (GraceNoteGroup.format: their width and spacing); the grace notes stay leftmost.
     */
    private static drawClefAfterGraceNotes(clefGroup: NoteSubGroup): void {
        const group: any = clefGroup;
        group.after_grace_notes = true; // VexFlowPatch: gracenotegroup.js
        const draw: () => void = group.draw;
        group.draw = function (): void {
            let graceRoom: number = 0;
            for (const modifier of this.getNote().getModifiers()) {
                if (modifier.getCategory?.() === "gracenotegroups" && modifier.getPosition?.() !== VF.Modifier.Position.RIGHT) {
                    graceRoom = Math.max(graceRoom, modifier.getWidth() + (modifier.spacing ?? 0));
                }
            }
            this.setSpacingFromNextModifier(graceRoom);
            draw.call(this);
        };
    }

    /** Share modifier spacing with the note's accidentals, and keep clef/key order explicit. */
    private attachInStaffKeys(entry: VexFlowStaffEntry, note: VF.StaveNote): void {
        const keys: VexFlowKeySignatureNote[] = entry.vfKeys.filter(key => !key.attachedToNote);
        const barline: InStaffBarline = this.inStaffBarlineAt(entry.sourceStaffEntry.Timestamp);
        if (keys.length === 0 && (!barline || barline.attachedToNote)) {
            return;
        }
        const instructions: VF.Note[] = this.inStaffInstructions(entry);
        if (barline) {
            barline.attachedToNote = true;
        }
        for (const instruction of instructions) {
            instruction.setStave(this.stave);
        }
        if (entry.vfClefBefore) {
            // Instructions remain visible when their anchor note is hidden.
            const color: string = this.rules.DefaultColorMusic || "#000000";
            (entry.vfClefBefore as any).setStyle({fillStyle: color, strokeStyle: color});
        }
        note.addModifier(0, new NoteSubGroup(instructions));
        for (const key of keys) {
            key.attachedToNote = true;
        }
    }

    /** The barline inside this measure at this staff and the given time (SourceMeasure.middleBarlines), undefined without one. */
    private inStaffBarlineAt(timestamp: Fraction): InStaffBarline {
        return this.inStaffBarlines.find((barline: InStaffBarline) => barline.timestamp.Equals(timestamp));
    }

    /** The barlines drawn inside this measure at this staff. One at the measure's end, before a courtesy key or time
     *  (Schubert, Piano Trio D 898 II m99), isn't: the measure's own barline is there. */
    private get inStaffBarlines(): InStaffBarline[] {
        if (!this.vfInStaffBarlines) {
            const measure: SourceMeasure = this.parentSourceMeasure;
            const staffIndex: number = this.ParentStaff?.idInMusicSheet;
            this.vfInStaffBarlines = (this.hasNoStaffLines ? [] : measure?.middleBarlines ?? [])
                .filter((barline: MiddleBarline) => barline.staffIndex === staffIndex && barline.timestamp.RealValue > 0 &&
                    barline.timestamp.lt(measure.Duration))
                .map((barline: MiddleBarline) => {
                    const type: VF.Barline.type = barline.style === SystemLinesEnum.DoubleThin ? VF.Barline.type.DOUBLE :
                        barline.style === SystemLinesEnum.ThinBold ? VF.Barline.type.END :
                        VF.Barline.type.SINGLE; // a dotted or dashed one in its pieces, the others as a regular barline
                    const vfNote: VF.BarNote = new VF.BarNote().setType(type);
                    if (barline.style === SystemLinesEnum.Dotted || barline.style === SystemLinesEnum.Dashed) {
                        VexFlowMeasure.drawInPieces(vfNote, barline.style);
                    }
                    return { timestamp: barline.timestamp, vfNote, attachedToNote: false };
                });
        }
        return this.vfInStaffBarlines;
    }

    /** Lets a barline inside the measure draw itself dotted or dashed: drawn solid, it read as the end of the measure
     *  (Hoffmeister, Viola Concerto in D, Grahl, I m212, a dotted line after a fermata in the cadenza). Its pieces are in the
     *  staff's spaces, not on its lines: two square dots or one dash of half a space in each. It takes the room of a
     *  regular one. Same as osmd-dart (VexFlowInStaffBarline). */
    private static drawInPieces(barNote: VF.BarNote, style: SystemLinesEnum): void {
        barNote.draw = function (): void {
            const stave: VF.Stave = this.getStave();
            const context: Vex.IRenderContext = this.checkContext();
            const x: number = this.getAbsoluteX();
            const space: number = stave.getSpacingBetweenLines();
            context.save();
            for (let line: number = 0; line < (stave as any).getNumLines() - 1; line++) {
                const y: number = stave.getYForLine(line);
                if (style === SystemLinesEnum.Dashed) {
                    context.fillRect(x, y + space * 0.25, 1, space * 0.5);
                } else {
                    context.fillRect(x - 0.5, y + space * 0.3 - 1, 2, 2);
                    context.fillRect(x - 0.5, y + space * 0.7 - 1, 2, 2);
                }
            }
            context.restore();
            this.setRendered();
        };
    }

    /** What is drawn before the entry's notes inside the measure: a barline, first, so that it is at the same place in all
     *  staves, a clef and a key signature. */
    private inStaffInstructions(entry: VexFlowStaffEntry): VF.Note[] {
        const barline: InStaffBarline = this.inStaffBarlineAt(entry.sourceStaffEntry.Timestamp);
        const instructions: VF.Note[] = entry.vfKeys.filter((key: VexFlowKeySignatureNote): boolean => !key.attachedToNote);
        if (entry.vfClefBefore) {
            instructions.unshift(entry.vfClefBefore);
        }
        if (barline && !barline.attachedToNote) {
            instructions.unshift(barline.vfNote);
        }
        return instructions;
    }

    protected createInStaffInstructionVoice(): void {
        const entries: { timestamp: Fraction, entry?: VexFlowStaffEntry, barline?: InStaffBarline }[] =
            (this.staffEntries as VexFlowStaffEntry[])
            .filter((entry: VexFlowStaffEntry): boolean => entry.vfKeys.some((key: VexFlowKeySignatureNote): boolean => !key.attachedToNote))
            .map((entry: VexFlowStaffEntry) => ({ timestamp: entry.sourceStaffEntry.Timestamp, entry }));
        // the barlines inside the measure where no note of this staff starts
        for (const barline of this.inStaffBarlines) {
            if (!barline.attachedToNote && !entries.some(place => place.timestamp.Equals(barline.timestamp))) {
                entries.push({ timestamp: barline.timestamp, barline });
            }
        }
        if (entries.length === 0) {
            return;
        }
        entries.sort((a, b) => a.timestamp.RealValue - b.timestamp.RealValue);
        // A graphical-only voice positions signatures where no note starts.
        const voice: VF.Voice = new VF.Voice({num_beats: 4, beat_value: 4}).setMode(VF.Voice.Mode.SOFT);
        const start: Fraction = entries[0].timestamp;
        if (start.RealValue > 0) {
            voice.addTickables(VexFlowConverter.GhostNotes(start));
        }
        for (let index: number = 0; index < entries.length; index++) {
            const { timestamp, entry, barline } = entries[index];
            const end: Fraction = entries[index + 1]?.timestamp || this.parentSourceMeasure.Duration;
            const duration: Fraction = Fraction.minus(end, timestamp);
            const instructions: VF.Note[] = entry ? this.inStaffInstructions(entry) : [barline.vfNote];
            const carrier: VF.GhostNote = VexFlowKeySignatureNote.createCarrier(instructions, this.stave);
            if (entry) {
                entry.vfInStaffInstructionNote = carrier;
            }
            const vfTicks: VF.Fraction = carrier.getTicks();
            vfTicks.numerator = duration.GetExpandedNumerator() * VF.RESOLUTION;
            vfTicks.denominator = duration.Denominator;
            vfTicks.simplify();
            voice.addTickable(carrier);
        }
        const voiceId: number = Math.min(0, ...Object.keys(this.vfVoices).map(Number)) - 1;
        this.vfVoices[voiceId] = voice;
    }

    private createArpeggio(voiceEntry: GraphicalVoiceEntry): void {
        if (voiceEntry.parentVoiceEntry && voiceEntry.parentVoiceEntry.Arpeggio) {
            const arpeggio: Arpeggio = voiceEntry.parentVoiceEntry.Arpeggio;
            // The arpeggio holds the notes of all its voices (and, numbered, of both staves of the instrument), see
            //   VoiceGenerator. It is drawn once, as one stroke on the voice entry it was read with, spanning all of
            //   its notes: the other participating voice entries get no stroke of their own.
            if (arpeggio.parentVoiceEntry !== voiceEntry.parentVoiceEntry) {
                return;
            }
            // (also of a single note, e.g. the right hand's in a chord rolled in both hands)
            if (arpeggio.notes.length > 0) {
                const type: VF.Stroke.Type = VexFlowConverter.StrokeTypeFromArpeggioType(arpeggio.type);
                const strokeOptions: any = { // VexFlowPatch strokes.js: span_notes_resolver is not in the vexflow typings
                    all_voices: this.rules.ArpeggiosGoAcrossVoices,
                    // default: false. This causes arpeggios to always go across all voices, which is often unwanted.
                    // also, this can cause infinite height of stroke, see #546
                    span_notes_resolver: () => this.arpeggioSpanNotes(voiceEntry as VexFlowVoiceEntry, arpeggio.notes)
                };
                const stroke: VF.Stroke = new VF.Stroke(type, strokeOptions);
                // Reserve the rest column before a cross-staff roll on the other hand.
                if (arpeggio.notes.some(n => {
                    if (n.ParentStaff === arpeggio.notes[0].ParentStaff) { return false; }
                    const entries = n.ParentVoiceEntry.ParentVoice.VoiceEntries;
                    const prev = entries[entries.indexOf(n.ParentVoiceEntry) - 1]?.Notes[0];
                    return prev?.isRest() && prev.SourceMeasure === n.SourceMeasure;
                })) {
                    const closeHeads = arpeggio.notes.some(a => arpeggio.notes.some(b =>
                        a.ParentStaff === b.ParentStaff && a.halfTone < b.halfTone && b.halfTone - a.halfTone <= 2));
                    (stroke as any).setWidth(stroke.getWidth() + (closeHeads ? 3.6 : 1.4) * unitInPixels);
                }
                if (this.rules.RenderArpeggios) {
                    (voiceEntry as VexFlowVoiceEntry).vfStaveNote.addStroke(0, stroke);
                }
            }
        }
    }

    /** Adds the bracket before a chord that isn't arpeggiated (see VoiceEntry.NonArpeggiateNotes) to the voice entry of its
     *  first note, or the curve before a chord (see VoiceEntry.ChordParenthesis). It takes the place of an arpeggio's line. */
    private createNonArpeggiateBracket(voiceEntry: GraphicalVoiceEntry): void {
        const bracketNotes: Note[] = voiceEntry.parentVoiceEntry?.NonArpeggiateNotes;
        const curved: boolean = !bracketNotes && voiceEntry.parentVoiceEntry?.ChordParenthesis === true;
        const notes: Note[] = curved ? voiceEntry.parentVoiceEntry.Notes : bracketNotes;
        if (!this.rules.RenderArpeggios || !(notes?.length > 1) || notes[0].ParentVoiceEntry !== voiceEntry.parentVoiceEntry) {
            return;
        }
        const strokeOptions: any = { // VexFlowPatch strokes.js: not in the vexflow typings
            all_voices: false,
            bracket_curved: curved,
            bracket_notes_resolver: () => {
                const ownNote: StemmableNote = (voiceEntry as VexFlowVoiceEntry).vfStaveNote;
                const otherNotes: StemmableNote[] = this.arpeggioSpanNotes(voiceEntry as VexFlowVoiceEntry, notes);
                return notes.map(note => (this.rules.GNote(note) as VexFlowGraphicalNote)?.vfnote)
                    .filter(vfnote => vfnote && (vfnote[0] === ownNote || otherNotes.includes(vfnote[0])));
            }
        };
        const nonArpeggiateType: VF.Stroke.Type = 8 as any; // Stroke.Type.NON_ARPEGGIATE in VexFlowPatch strokes.js
        (voiceEntry as VexFlowVoiceEntry).vfStaveNote?.addStroke(0, new VF.Stroke(nonArpeggiateType, strokeOptions));
    }

    /** The VexFlow notes of the arpeggio's other participating voice entries (the stroke's own note is left out),
     *  resolved when the stroke is drawn, so that notes of other voices and of the other staff exist and are formatted.
     *  While the measure is drawn for its skyline/bottom line, notes of other staves are left out: the wavy line's part
     *  in the other staff is not this staff's ink (it would push this staff's bottom line down to the other staff). */
    private arpeggioSpanNotes(ownEntry: VexFlowVoiceEntry, notes: Note[]): VF.StaveNote[] {
        const spanNotes: VF.StaveNote[] = [];
        for (const note of notes) {
            if (note.ParentVoiceEntry === ownEntry.parentVoiceEntry) {
                continue;
            }
            const graphicalNote: VexFlowGraphicalNote = this.rules.GNote(note) as VexFlowGraphicalNote;
            const vfNote: VF.StaveNote = graphicalNote?.vfnote?.[0] as VF.StaveNote;
            if (!vfNote || spanNotes.includes(vfNote)) {
                continue;
            }
            const otherMeasure: VexFlowMeasure = graphicalNote.parentVoiceEntry.parentStaffEntry.parentMeasure as VexFlowMeasure;
            if (otherMeasure !== this) {
                if (this.drawingForSkyline) {
                    continue;
                }
                // The other staff's measure is drawn after this one: give its stave the coordinates the drawer
                //   (VexFlowMusicSheetDrawer.drawMeasure) will give it, so that the note's y values below are in
                //   the same frame as this measure's.
                const position: PointF2D = otherMeasure.PositionAndShape.AbsolutePosition;
                otherMeasure.setAbsoluteCoordinates(position.x * unitInPixels, position.y * unitInPixels);
            }
            // A note's cached y values are only updated when its voice is drawn (setStave); until then they are from
            //   the last pass (the skyline canvas). Refresh them against the stave's current position.
            if (vfNote.getStave()) {
                vfNote.setStave(vfNote.getStave());
            }
            spanNotes.push(vfNote);
        }
        return spanNotes;
    }

    /**
     * Copy the stem directions chosen by VexFlow to the StemDirection variable of the graphical notes
     */
    private setStemDirectionFromVexFlow(): void {
        //if StemDirection was not set then read out what VexFlow has chosen
        for ( const vfStaffEntry of this.staffEntries ) {
            for ( const gVoiceEntry of vfStaffEntry.graphicalVoiceEntries) {
                for ( const gnote of gVoiceEntry.notes) {
                    const vfnote: [StemmableNote , number] = (gnote as VexFlowGraphicalNote).vfnote;
                    if (!vfnote || !vfnote[0]) {
                        continue;
                    }

                    const vfStemDir: number = vfnote[0].getStemDirection();
                    switch (vfStemDir) {
                        case (VF.Stem.UP):
                            gVoiceEntry.parentVoiceEntry.StemDirection = StemDirectionType.Up;
                            break;
                        case (VF.Stem.DOWN):
                            gVoiceEntry.parentVoiceEntry.StemDirection = StemDirectionType.Down;
                            break;
                        default:
                    }
                }
            }
        }
    }

    /**
     * Create the articulations for all notes of the current staff entry
     */
    protected createArticulations(): void {
        for (let idx: number = 0, len: number = this.staffEntries.length; idx < len; ++idx) {
            const graphicalStaffEntry: VexFlowStaffEntry = (this.staffEntries[idx] as VexFlowStaffEntry);

            // create vex flow articulation:
            const graphicalVoiceEntries: GraphicalVoiceEntry[] = graphicalStaffEntry.graphicalVoiceEntries;
            for (const gve of graphicalVoiceEntries) {
                const vfStaveNote: StemmableNote = (gve as VexFlowVoiceEntry).vfStaveNote;
                VexFlowConverter.generateArticulations(vfStaveNote, gve.notes[0], this.rules);
            }
        }
    }

    /**
     * Create the ornaments for all notes of the current staff entry
     */
    protected createOrnaments(): void {
        for (let idx: number = 0, len: number = this.staffEntries.length; idx < len; ++idx) {
            const graphicalStaffEntry: VexFlowStaffEntry = (this.staffEntries[idx] as VexFlowStaffEntry);
            const gvoices: { [voiceID: number]: GraphicalVoiceEntry } = graphicalStaffEntry.graphicalVoiceEntries;

            for (const voiceID in gvoices) {
                if (gvoices.hasOwnProperty(voiceID)) {
                    const vfStaveNote: StemmableNote = (gvoices[voiceID] as VexFlowVoiceEntry).vfStaveNote;
                    const ornamentContainer: OrnamentContainer = gvoices[voiceID].notes[0].sourceNote.ParentVoiceEntry.OrnamentContainer;
                    if (ornamentContainer) {
                        VexFlowConverter.generateOrnaments(vfStaveNote, ornamentContainer);
                        if (ornamentContainer.OtherSide) {
                            VexFlowConverter.generateOrnaments(vfStaveNote, ornamentContainer.OtherSide);
                        }
                    }
                }
            }
        }
    }

    /** More room (staff spaces) between a grace note's head and the fingering on its left: VexFlow's left the digit almost on the
     *  small head (Hoffmeister, Viola Concerto in D II m11). As osmd-dart. */
    public static readonly GraceFingeringGap: number = 0.2;

    /** Creates vexflow fingering elements.
     * Note that this is currently only used for Left and Right fingering positions, not Above and Below,
     * in which case they are instead added via MusicSheetCalculator.calculateFingerings() as Labels with bounding boxes.
     */
    protected createFingerings(voiceEntry: GraphicalVoiceEntry): void {
        const vexFlowVoiceEntry: VexFlowVoiceEntry = voiceEntry as VexFlowVoiceEntry;
        let numberOfFingerings: number = 0;
        // count total number of fingerings
        for (const note of voiceEntry.notes) {
            const fingering: TechnicalInstruction = note.sourceNote.Fingering;
            if (fingering) {
                numberOfFingerings++;
            }
        }
        const fingeringInstructions: TechnicalInstruction[] = [];
        for (const instruction of voiceEntry.parentVoiceEntry.TechnicalInstructions) {
            if (instruction.type === TechnicalInstructionType.Fingering) {
                fingeringInstructions.push(instruction);
            }
        }
        if (fingeringInstructions.length > numberOfFingerings) { // likely multiple instructions per note given (e.g. Sibelius)
            // assign fingerings to notes
            let unassignedFingeringIndex: number = 0;
            for (const note of voiceEntry.notes) {
                if (!note.sourceNote.Fingering) {
                    if (unassignedFingeringIndex > fingeringInstructions.length - 1) {
                        break;
                    }
                    note.sourceNote.Fingering = fingeringInstructions[unassignedFingeringIndex];
                    unassignedFingeringIndex++;
                } else {
                    unassignedFingeringIndex++; // we already assigned this fingering to a note, skip.
                }
            }
        }
        let fingeringIndex: number = -1;
        for (const note of voiceEntry.notes) {
            const fingering: TechnicalInstruction = note.sourceNote.Fingering;
            if (!fingering) {
                fingeringIndex++;
                continue;
            }
            fingeringIndex++; // 0 for first fingering
            if (voiceEntry.parentVoiceEntry.IsGrace && fingering.IsPlacedAboveOrBelow &&
                this.rules.FingeringPosition !== PlacementEnum.Left && this.rules.FingeringPosition !== PlacementEnum.Right) {
                continue; // a label over or under the staff, see MusicSheetCalculator.calculateFingerings()
            }
            let fingeringPosition: PlacementEnum = this.rules.FingeringPosition;
            //currently only relevant for grace notes, because we create other fingerings above/below in MusicSheetCalculator.createFingerings
            if (this.rules.FingeringPositionGrace === PlacementEnum.AboveOrBelow) {
                //if (this.rules.FingeringPosition === PlacementEnum.AboveOrBelow) {
                if (this.isUpperStaffOfInstrument()) { // (e.g. piano right hand)
                    fingeringPosition = PlacementEnum.Above;
                } else if (this.isLowerStaffOfInstrument()) {
                    fingeringPosition = PlacementEnum.Below;
                }
            }
            if (fingering.placement !== PlacementEnum.NotYetDefined) {
                fingeringPosition = fingering.placement;
            }
            let offsetX: number = this.rules.FingeringOffsetX;
            let modifierPosition: number; // VF.Stavemodifier.Position
            switch (fingeringPosition) {
                default:
                case PlacementEnum.Left:
                    modifierPosition = VF.StaveModifier.Position.LEFT;
                    offsetX -= note.baseFingeringXOffset * unitInPixels;
                    if (voiceEntry.parentVoiceEntry.IsGrace) {
                        offsetX -= VexFlowMeasure.GraceFingeringGap * unitInPixels;
                    }
                    break;
                case PlacementEnum.Right:
                    modifierPosition = VF.StaveModifier.Position.RIGHT;
                    offsetX += note.baseFingeringXOffset * unitInPixels;
                    break;
                case PlacementEnum.Above:
                    modifierPosition = VF.StaveModifier.Position.ABOVE;
                    break;
                case PlacementEnum.Below:
                    modifierPosition = VF.StaveModifier.Position.BELOW;
                    break;
                case PlacementEnum.NotYetDefined: // automatic fingering placement, could be more complex/customizable
                    const sourceStaff: Staff = voiceEntry.parentStaffEntry.sourceStaffEntry.ParentStaff;
                    if (voiceEntry.notes.length > 1 || voiceEntry.parentStaffEntry.graphicalVoiceEntries.length > 1) {
                        modifierPosition = VF.StaveModifier.Position.LEFT;
                    } else if (sourceStaff.idInMusicSheet === 0) {
                        modifierPosition = VF.StaveModifier.Position.ABOVE;
                        fingeringPosition = PlacementEnum.Above;
                    } else {
                        modifierPosition = VF.StaveModifier.Position.BELOW;
                        fingeringPosition = PlacementEnum.Below;
                    }
            }

            const fretFinger: VF.FretHandFinger = new VF.FretHandFinger(fingering.DisplayValue);
            VexFlowConverter.setVexFlowTextFontFamily((fretFinger as any).font, this.rules);
            fretFinger.setPosition(modifierPosition);
            fretFinger.setOffsetX(offsetX);
            if (fingeringPosition === PlacementEnum.Above || fingeringPosition === PlacementEnum.Below) {
                const offsetYSign: number = fingeringPosition === PlacementEnum.Above ? -1 : 1; // minus y is up
                const ordering: number = fingeringPosition === PlacementEnum.Above ? fingeringIndex :
                    numberOfFingerings - 1 - fingeringIndex; // reverse order for fingerings below staff
                if (this.rules.FingeringInsideStafflines && numberOfFingerings > 1) { // y-shift for single fingering is ok
                    // experimental, bounding boxes wrong for fretFinger above/below, better would be creating Labels
                    // set y-shift. vexflow fretfinger simply places directly above/below note
                    const perFingeringShift: number = fretFinger.getWidth() / 2;
                    const shiftCount: number = numberOfFingerings * 2.5;
                    fretFinger.setOffsetY(offsetYSign * (ordering + shiftCount) * perFingeringShift);
                } else if (!this.rules.FingeringInsideStafflines) { // use StringNumber for placement above/below stafflines
                    const stringNumber: VF.StringNumber = new VF.StringNumber(fingering.value);
                    VexFlowConverter.setVexFlowTextFontFamily((stringNumber as any).font, this.rules);
                    stringNumber.radius = 0; // hack to remove the circle around the number
                    stringNumber.setPosition(modifierPosition);
                    stringNumber.setOffsetY(offsetYSign * ordering * stringNumber.getWidth() * 2 / 3);
                    // Vexflow made a mess with the addModifier signature that changes through each class so we just cast to any :(
                    vexFlowVoiceEntry.vfStaveNote.addModifier((fingeringIndex as any), (stringNumber as any));
                    continue;
                }
            }
            // if (vexFlowVoiceEntry.vfStaveNote.getCategory() === "tabnotes") {
              // TODO this doesn't work yet for tabnotes. don't add fingering for tabs for now.
              // vexFlowVoiceEntry.vfStaveNote.addModifier(fretFinger, fingeringIndex);

            // Vexflow made a mess with the addModifier signature that changes through each class so we just cast to any :(
            vexFlowVoiceEntry.vfStaveNote.addModifier((fingeringIndex as any), (fretFinger as any));
        }
    }

    /** Creates the fingerings the XML moves to the side of their note heads (TechnicalInstruction.SideOfHead), each at the height of
     *  its head, in the size of the other fingerings. Same as osmd-dart. */
    protected createFingeringsBesideHeads(voiceEntry: GraphicalVoiceEntry): void {
        voiceEntry.notes.forEach((note: GraphicalNote, index: number) => {
            for (const fingering of voiceEntry.parentVoiceEntry.TechnicalInstructions) {
                const side: PlacementEnum = fingering.SideOfHead;
                if (fingering.type !== TechnicalInstructionType.Fingering || fingering.sourceNote !== note.sourceNote || !side) {
                    continue;
                }
                const fretFinger: VF.FretHandFinger = new VF.FretHandFinger(fingering.DisplayValue);
                const font: any = (fretFinger as any).font;
                VexFlowConverter.setVexFlowTextFontFamily(font, this.rules);
                font.size = this.rules.FingeringTextSize * unitInPixels * 0.75; // (in pt)
                font.weight = "normal";
                (fretFinger as any).width = this.rules.FingeringTextSize * unitInPixels * 0.5 * fingering.DisplayValue.length;
                const gap: number = VexFlowMeasure.FingeringBesideHeadGap * unitInPixels;
                const left: boolean = side === PlacementEnum.Left;
                fretFinger.setPosition((left ? VF.StaveModifier.Position.LEFT : VF.StaveModifier.Position.RIGHT) as any);
                fretFinger.setOffsetX(left ? -gap : gap);
                // Vexflow made a mess with the addModifier signature that changes through each class so we just cast to any :(
                (voiceEntry as VexFlowVoiceEntry).vfStaveNote.addModifier((index as any), (fretFinger as any));
            }
        });
    }

    /** Between a note head and the fingering beside it, in units. */
    private static readonly FingeringBesideHeadGap: number = 0.35;

    protected createStringNumber(voiceEntry: GraphicalVoiceEntry): void {
        const vexFlowVoiceEntry: VexFlowVoiceEntry = voiceEntry as VexFlowVoiceEntry;
        voiceEntry.notes.forEach((note, stringIndex) => {
            const stringInstruction: TechnicalInstruction = note.sourceNote.StringInstruction;
            if (stringInstruction) {
                let stringNumber: string = stringInstruction.value;
                switch (stringNumber) {
                    case "1":
                        stringNumber = "I";
                        break;
                    case "2":
                        stringNumber = "II";
                        break;
                    case "3":
                        stringNumber = "III";
                        break;
                    case "4":
                        stringNumber = "IV";
                        break;
                    case "5":
                        stringNumber = "V";
                        break;
                    case "6":
                        stringNumber = "VI";
                        break;
                    default:
                        // log.warn("stringNumber > 6 not supported"); // TODO do we need to support more?
                        // leave stringNumber as is, warning not really necessary
                }
                const vfStringNumber: VF.StringNumber = new VF.StringNumber(stringNumber);
                VexFlowConverter.setVexFlowTextFontFamily((vfStringNumber as any).font, this.rules);
                // Remove circle from string number. Not needed for
                // disambiguation from fingerings since we use Roman
                // Numerals for RenderStringNumbersClassical
                vfStringNumber.radius = 0;
                const offsetY: number = -this.rules.StringNumberOffsetY;
                // if (note.sourceNote.halfTone < 50) { // place string number a little higher for notes with ledger lines below staff
                //     // TODO also check for treble clef (adjust for viola, cello, etc)
                //     offsetY += 10;
                // }
                if (voiceEntry.notes.length > 1 || voiceEntry.parentStaffEntry.graphicalVoiceEntries.length > 1) {
                    vfStringNumber.setOffsetX(note.baseStringNumberXOffset * 13);
                    vfStringNumber.setPosition(VF.Modifier.Position.RIGHT);
                } else {
                    vfStringNumber.setPosition(VF.Modifier.Position.ABOVE);
                    (vfStringNumber as any).clearOfSigns = true; // VexFlowPatch: above a bowing or an accent of its note
                }
                vfStringNumber.setOffsetY(offsetY);

                vexFlowVoiceEntry.vfStaveNote.addModifier((stringIndex as any), (vfStringNumber as any)); // see addModifier() above
            }
        });
    }

    /**
     * Creates a line from 'top' to this measure, of type 'lineType'
     * @param top
     * @param lineType
     */
    public lineTo(top: VexFlowMeasure, lineType: any, xShift: number = 0): void {
        const connector: VF.StaveConnector = new VF.StaveConnector(top.getVFStave(), this.stave);
        connector.setType(lineType);
        if (xShift !== 0) {
            connector.setXShift(xShift);
        }
        this.connectors.push(connector);
    }

    /** The ornaments drawn above (or below) this measure's notes (VexFlowPatch ornament.js records where). */
    private ornamentsAt(position: number): any[] {
        const ornaments: any[] = [];
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                const note: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                for (const modifier of note?.getModifiers?.() ?? []) {
                    if (modifier instanceof VF.Ornament && modifier.getPosition() === position) {
                        ornaments.push(modifier);
                    }
                }
            }
        }
        return ornaments;
    }

    private ornamentInkAt(position: number): { ornament: any, left: number, right: number, top: number, bottom: number }[] {
        const x: number = this.PositionAndShape.RelativePosition.x;
        return this.ornamentsAt(position).filter(ornament => ornament.layoutInk).map(ornament => ({
            ornament,
            left: x + ornament.layoutInk.left / unitInPixels,
            right: x + ornament.layoutInk.right / unitInPixels,
            top: ornament.layoutInk.top / unitInPixels + VexFlowMeasure.movedSinceLayout(ornament),
            bottom: ornament.layoutInk.bottom / unitInPixels + VexFlowMeasure.movedSinceLayout(ornament),
        }));
    }

    /** How far (units, downward) a slur that starts or ends at the mark's note moved it beyond the slur after the layout draw
     *  recorded its ink (GraphicalSlur.placeArticulationsOutside(), upstream 2.2.1, by its y_shift): the ink getters follow
     *  the move, so that the raise over a slur decided afterwards (VexFlowMusicSheetCalculator.layoutFermatasOverSlurs())
     *  doesn't move the mark a second time. */
    private static movedSinceLayout(modifier: any): number {
        return ((modifier.y_shift ?? 0) - (modifier.layoutYShift ?? 0)) / unitInPixels;
    }

    /** Where the ornaments above the notes were drawn, without a raise over a slur (see
     *  MusicSheetCalculator.calculateOrnaments()), in units relative to the staff line (x) and its top line (y),
     *  like its sky line.
     */
    public get OrnamentInk(): { ornament: any, left: number, right: number, top: number, bottom: number }[] {
        return this.ornamentInkAt(VF.Modifier.Position.ABOVE);
    }

    /** For diagnostics only (the layout never reads it): the moves (in units, one per pass) by which
     *  VexFlowMusicSheetCalculator.layoutFermatasOverSlurs() took each tuplet's number outside the slurs on its side in
     *  its last layout; empty when it stayed. As in osmd-dart. */
    public TupletNumberSlurRaiseTrace: Map<any, number[]> = new Map();

    /**
     * Where the tuplet numbers drawn are, as VF.Tuplet.draw() puts them, in units relative to the staff line (x) and its
     * top line (y), like [[OrnamentInk]]; above for those over their notes. A bracketed tuplet's ink covers its bracket
     * too; arc: the outer edge of a curved one, from its left end to its right one, which its box is far off at the ends.
     * Read after the measure's notes are formatted and their stems built (its first draw).
     */
    public get TupletNumberInk(): { tuplet: any; above: boolean; bracketed: boolean; left: number; right: number; top: number; bottom: number;
                                    arc?: { x: number, y: number }[]; }[] {
        const inks: { tuplet: any; above: boolean; bracketed: boolean; left: number; right: number; top: number; bottom: number;
                      arc?: { x: number, y: number }[]; }[] = [];
        if (this.isTabMeasure && !this.rules.TupletNumbersInTabs) {
            return inks;
        }
        const x: number = this.PositionAndShape.RelativePosition.x;
        for (const voiceID in this.vftuplets) {
            if (!this.vftuplets.hasOwnProperty(voiceID)) {
                continue;
            }
            for (let i: number = 0; i < this.tuplets[voiceID].length; i++) {
                const tuplet: Tuplet = this.tuplets[voiceID][i][0];
                const vftuplet: any = this.vftuplets[voiceID][i];
                if (!vftuplet || !tuplet.RenderTupletNumber ||
                    tuplet.ShowNumberNoneGivenInXml && this.rules.TupletNumberUseShowNoneXMLValue) {
                    continue;
                }
                this.applyTupletStaveBound(vftuplet);
                const ink: { left: number, right: number, top: number, bottom: number } = this.tupletNumberInk(vftuplet);
                if (ink) {
                    this.moveInkBetweenVoices(ink, vftuplet, tuplet, voiceID);
                    inks.push({
                        tuplet: vftuplet, above: vftuplet.location === VF.Tuplet.LOCATION_TOP, bracketed: !!vftuplet.bracketed,
                        left: x + ink.left, right: x + ink.right, top: ink.top, bottom: ink.bottom,
                        arc: vftuplet.bracketed && vftuplet.curved ? VexFlowMeasure.curvedBracketArc(
                            x + ink.left, x + ink.right, vftuplet.location === VF.Tuplet.LOCATION_TOP ? ink.top : ink.bottom,
                            vftuplet.location) : undefined,
                    });
                }
            }
        }
        return inks;
    }

    /** The outer edge of the arc of a curved tuplet bracket (VexFlowPatch tuplet.js drawCurvedBracket()) from left to right,
     *  its outermost height at apex, over (location 1) or under (-1) the notes. As in osmd-dart. */
    public static curvedBracketArc(left: number, right: number, apex: number, location: number): { x: number, y: number }[] {
        const height: number = (VF.Tuplet as any).CURVE_HEIGHT;
        const points: { x: number, y: number }[] = [];
        for (let i: number = 0; i <= 12; i++) {
            const t: number = i / 12;
            // (a cubic, its control points at a quarter and three quarters of its width)
            const along: number = 0.75 * t * (1 - t) * (1 - t) + 2.25 * t * t * (1 - t) + t * t * t;
            points.push({ x: left + (right - left) * along, y: apex + location * height * (0.75 - 3 * t * (1 - t)) });
        }
        return points;
    }

    /**
     * How far (px) VF.Tuplet.draw() (VexFlowPatch tuplet.js, numberXShift) is to move an unbracketed number on the noteheads'
     * side of its notes (under up-stems, over down-stems): from the middle of the first and last stems, where Vexflow centres
     * it, to the middle of their noteheads, where the engravers do (Leo, Dal tuo soglio luminoso, piano m7, Ricordi: the 3
     * under the middle chord). The stems are beside the heads, so it stood half a notehead towards them, and a slur on that
     * side, which starts and ends at the heads' centres (VexFlowStaffEntry.positionNotesAtNoteHeads()), saw it off its middle
     * (GraphicalSlur.isInMiddleOfSlur()). 0 for a number on the stems' side (over the beam, between the stems), a bracketed
     * one, or a tuplet whose first or last note is a rest or whose stems point both ways. As in osmd-dart.
     */
    public static tupletNumberHeadShift(vftuplet: any): number {
        if (vftuplet.bracketed) {
            return 0;
        }
        try {
            const notes: any[] = vftuplet.getNotes();
            const first: any = notes[0];
            const last: any = notes[notes.length - 1];
            if (first.isRest() || last.isRest()) {
                return 0;
            }
            const stem: number = vftuplet.location === VF.Tuplet.LOCATION_TOP ? VF.Stem.DOWN : VF.Stem.UP;
            if (first.getStemDirection() !== stem || last.getStemDirection() !== stem) {
                return 0;
            }
            const headCentre: (note: any) => number = (note: any): number =>
                note.getAbsoluteX() + note.getXShift() + note.getGlyphWidth() / 2;
            return (headCentre(first) + headCentre(last) - first.getStemX() - last.getStemX()) / 2;
        } catch (e) {
            return 0;
        }
    }

    private isTupletBracketed(tuplet: Tuplet): boolean {
        return tuplet.shouldBeBracketed(
            this.rules.TupletsBracketedUseXMLValue,
            this.rules.TupletsBracketed,
            this.rules.TripletsBracketed,
            this.isTabMeasure,
            this.rules.TabTupletsBracketed
        );
    }

    /** How far (units) an unbracketed number on its noteheads' side stays outside the staff's last (first) line, see
     *  [[tupletNumberHeadSideYShift]]. As in osmd-dart. */
    public static readonly TupletNumberStaffClearance: number = 0.2;
    /** How far (units) such a number stays from the noteheads (and their accidentals) over (under) it. As in osmd-dart. */
    public static readonly TupletNumberHeadClearance: number = 0.4;
    /** How far (units) the sky and bottom lines take a tuplet's number (and bracket) on its left and right for the expressions
     *  placed after the notes (VexFlowMusicSheetCalculator.reserveTupletNumberSides()): a dynamic or a text beside the number
     *  keeps clear of it as of anything under (over) it. The 0.2 by which a dynamic's box stayed short of the 3 it touched
     *  (Stamitz, Flute Concerto Op. 29 m73, web); 0.4 also took a dynamic 0.8 away from a number under it (Mozart, Bassoon
     *  Concerto K.191 m288, the p 3 spaces down). As in osmd-dart. */
    public static readonly TupletNumberSideClearance: number = 0.2;

    /** Moves the tuplet's number by [[tupletNumberHeadSideYShift]], in its y_offset beside the moves of
     *  VexFlowMusicSheetCalculator.layoutFermatasOverSlurs() (each draw takes back the shift of the one before). */
    /**
     * Keeps a tuplet's number and bracket outside this measure's staff on their side. VF.Tuplet.getYPosition() starts from
     * the staff of the tuplet's notes, and the notes of a beam crossing the staves all have the stave of its first note: a
     * tuplet crossing the staves (crossStaffTupletOwner()) that starts in the other staff was drawn inside this one (Enesco,
     * Concertstück piano m52; Bruch, Scottish Fantasy piano m68). The bound is Vexflow's own (1.5 spaces over the first line,
     * 2 under the last), applied through y_offset like the shift below; nothing changes for a tuplet whose notes have this
     * staff. As in osmd-dart.
     */
    private applyTupletStaveBound(vftuplet: any): void {
        vftuplet.osmdStave = this.stave; // see VexFlowPatch tuplet.js placingNotes()
        const applied: number = vftuplet.staveBoundShift || 0;
        vftuplet.options.y_offset = (vftuplet.options.y_offset || 0) - applied;
        vftuplet.staveBoundShift = 0;
        if (!this.stave) {
            return;
        }
        const top: boolean = vftuplet.location === VF.Tuplet.LOCATION_TOP;
        const bound: number = top ? this.stave.getYForLine(0) - 15 : this.stave.getYForLine(4) + 20;
        const y: number = vftuplet.getYPosition() - (vftuplet.headSideYShift || 0);
        const shift: number = top ? Math.min(0, bound - y) : Math.max(0, bound - y);
        if (shift !== 0) {
            vftuplet.options.y_offset += shift;
            vftuplet.staveBoundShift = shift;
        }
    }

    /**
     * Gives the staves of a tuplet's notes in the other staff's measure, which is drawn after this one, the coordinates the
     * drawer (VexFlowMusicSheetDrawer.drawMeasure) will give them: the number is drawn in the middle between the first and the
     * last note, and stood a measure or more before its notes while one of them was where the layout had it (Chopin, Cello
     * Sonata Op. 65, IV piano m48, I piano m92). Same as osmd-dart.
     */
    private placeStavesOfTuplet(tuplet: Tuplet): void {
        if (this.drawingForSkyline) {
            return;
        }
        for (const note of tuplet.Notes.flat()) {
            const measure: GraphicalMeasure = (this.rules.GNote(note) as VexFlowGraphicalNote)?.parentVoiceEntry?.parentStaffEntry?.parentMeasure;
            if (measure instanceof VexFlowMeasure && measure !== this) {
                const position: PointF2D = measure.PositionAndShape.AbsolutePosition;
                measure.setAbsoluteCoordinates(position.x * unitInPixels, position.y * unitInPixels);
            }
        }
    }

    /** Draws a tuplet, its number moved to where [[TupletNumberPlacement]] puts it. */
    private drawTuplet(ctx: Vex.IRenderContext, vftuplet: any, tuplet: Tuplet, voiceID: string): void {
        vftuplet.setContext(ctx);
        this.placeStavesOfTuplet(tuplet);
        const move: TupletNumberMove = vftuplet.bracketed || !vftuplet.RenderTupletNumber ? undefined :
            this.tupletNumberMove(vftuplet, tuplet, voiceID);
        if (!move) {
            vftuplet.draw();
            return;
        }
        if (move.clear) {
            // only the ink directly behind the number, in the page's color, as VexFlow does for TAB numbers
            const paper: string = this.rules.PageBackgroundColor || "#ffffff";
            const context: any = ctx;
            context.save();
            context.setFillStyle(paper);
            context.setStrokeStyle(paper);
            context.setLineWidth(0);
            context.fillRect(move.clear.x, move.clear.y, move.clear.width, move.clear.height);
            context.restore();
        }
        const yOffset: number = vftuplet.options.y_offset;
        const xShift: number = vftuplet.numberXShift;
        vftuplet.options.y_offset = (yOffset || 0) + move.dy;
        vftuplet.numberXShift = (xShift || 0) + move.dx;
        try {
            vftuplet.draw();
        } finally {
            vftuplet.options.y_offset = yOffset;
            vftuplet.numberXShift = xShift;
        }
    }

    private tupletNumberMove(vftuplet: any, tuplet: Tuplet, voiceID: string): TupletNumberMove {
        const isNested: boolean = TupletNumberPlacement.isNested(tuplet);
        const isPlaced: boolean = TupletNumberPlacement.isPlacedNumber(tuplet);
        const others: any[] = this.notesOverNumber(vftuplet, tuplet, voiceID);
        if (!isNested && !isPlaced && !others) {
            return undefined;
        }
        const peer: VF.Tuplet = isPlaced ? this.tupletSharingNumber(tuplet, voiceID) : undefined;
        if (!isNested && !peer && !others && !TupletNumberPlacement.isChromaticPair(tuplet)) {
            return undefined;
        }
        const units: { left: number, right: number, top: number, bottom: number } = this.tupletNumberInk(vftuplet);
        if (!units) {
            return undefined;
        }
        const stave: VF.Stave = vftuplet.notes[0].getStave();
        const ink: { left: number, right: number, top: number, bottom: number } = VexFlowMeasure.inkInPixels(units, stave);
        const nested: TupletNumberMove = isNested ? TupletNumberPlacement.nestedMove(vftuplet, ink) : undefined;
        if (nested || !isPlaced && !others) {
            return nested;
        }
        if (peer) {
            return TupletNumberPlacement.sharedMove(vftuplet, peer, ink);
        }
        if (others) {
            return TupletNumberPlacement.betweenVoicesMove(vftuplet, others, ink);
        }
        return TupletNumberPlacement.isChromaticPair(tuplet) ? TupletNumberPlacement.chromaticMove(tuplet, vftuplet, ink) : undefined;
    }

    /**
     * The notes of the other voices, where one of them has a numbered tuplet of its own starting with the given one, which
     * has its number on its noteheads' side towards that voice (TupletNumberPlacement.betweenVoicesMove()); undefined else.
     */
    private notesOverNumber(vftuplet: any, tuplet: Tuplet, voiceID: string): any[] {
        if (this.isTabMeasure || !TupletNumberPlacement.isOnHeadSideOfNotes(vftuplet)) {
            return undefined;
        }
        const start: number = tuplet.Notes[0][0].ParentVoiceEntry.Timestamp.RealValue;
        const others: VexFlowVoiceEntry[] = this.staffEntries.flatMap(entry => entry.graphicalVoiceEntries as VexFlowVoiceEntry[])
            .filter(gve => gve.parentVoiceEntry.ParentVoice.VoiceId.toString() !== voiceID && !gve.parentVoiceEntry.IsGrace &&
                gve.vfStaveNote && !(gve.vfStaveNote as any).isRest());
        const numbered: boolean = others.some(gve => gve.vfStaveNote.getStemDirection() === vftuplet.location &&
            gve.notes[0].sourceNote.NoteTuplets.some(other => other !== tuplet && other.RenderTupletNumber && !other.ShowNumberNoneGivenInXml &&
                other.TupletLabelNumber === tuplet.TupletLabelNumber &&
                other.Notes[0][0].ParentVoiceEntry.Timestamp.RealValue === start));
        return numbered ? others.map(gve => gve.vfStaveNote) : undefined;
    }

    /** Moves the number's ink where notesOverNumber() has it drawn. Not of a tuplet crossing the staves: how far they are apart
     *  is only known when it is drawn. */
    private moveInkBetweenVoices(ink: { left: number, right: number, top: number, bottom: number }, vftuplet: any, tuplet: Tuplet,
                                 voiceID: string): void {
        const others: any[] = vftuplet.bracketed ? undefined : this.notesOverNumber(vftuplet, tuplet, voiceID);
        const staff: any = tuplet.Notes[0][0].ParentStaffEntry?.ParentStaff;
        if (!others || tuplet.Notes.some(notes => notes[0].ParentStaffEntry?.ParentStaff !== staff)) {
            return;
        }
        const stave: VF.Stave = vftuplet.notes[0].getStave();
        const move: TupletNumberMove = TupletNumberPlacement.betweenVoicesMove(vftuplet, others, VexFlowMeasure.inkInPixels(ink, stave));
        if (move) {
            ink.left += move.dx / unitInPixels;
            ink.right += move.dx / unitInPixels;
            ink.top += move.dy / unitInPixels;
            ink.bottom += move.dy / unitInPixels;
        }
    }

    private static inkInPixels(units: { left: number, right: number, top: number, bottom: number }, stave: VF.Stave):
        { left: number, right: number, top: number, bottom: number } {
        const line: number = stave.getYForLine(0);
        return {
            bottom: line + units.bottom * unitInPixels, left: stave.getX() + units.left * unitInPixels,
            right: stave.getX() + units.right * unitInPixels, top: line + units.top * unitInPixels,
        };
    }

    /** The tuplet of another voice that leaves its number to the given one, see [[TupletNumberPlacement]]. */
    private tupletSharingNumber(tuplet: Tuplet, voiceID: string): VF.Tuplet {
        for (const otherVoiceID in this.tuplets) {
            if (this.tuplets.hasOwnProperty(otherVoiceID) && otherVoiceID !== voiceID) {
                const index: number = this.tuplets[otherVoiceID].findIndex(([other]) => TupletNumberPlacement.sharesNumber(tuplet, other));
                if (index >= 0) {
                    return this.vftuplets[otherVoiceID]?.[index];
                }
            }
        }
        return undefined;
    }

    /** The list of VexFlow beams of this measure that the given one is in, undefined if there is none. */
    public beamsWith(beam: VF.Beam): VF.Beam[] {
        return Object.values(this.vfbeams).find(beams => beams.includes(beam));
    }

    /**
     * How far (px) a tuplet's bracket is to start right of its place (VexFlowPatch tuplet.js) to clear a notehead of another
     * voice there: the bracket of a sextuplet began on the head of the half note A5 over its first rest, which read as struck
     * through (Bruch, Romanze Op.85, piano m73; the edition starts the bracket after that note). 0 without such a head.
     * As in osmd-dart.
     */
    private tupletBracketStartInset(vftuplet: any): number {
        if (!vftuplet.bracketed || vftuplet.curved) {
            return 0;
        }
        try {
            const notes: any[] = vftuplet.getNotes();
            const start: number = notes[0].getTieLeftX() - 5;
            const y: number = vftuplet.getYPosition();
            const hookY: number = y + vftuplet.location * 10;
            let inset: number = 0;
            for (const staffEntry of this.staffEntries) {
                for (const gve of staffEntry.graphicalVoiceEntries) {
                    const note: any = (gve as VexFlowVoiceEntry).vfStaveNote;
                    if (!(note instanceof VF.StaveNote) || notes.includes(note) || note.isRest() || gve.parentVoiceEntry.IsGrace ||
                        !gve.notes.some(n => n.sourceNote.PrintObject)) {
                        continue;
                    }
                    const left: number = (note as any).getNoteHeadBeginX();
                    const right: number = (note as any).getNoteHeadEndX();
                    if (left > start + 10 || right < start - 1 ||
                        !note.getYs().some((headY: number) => headY + 5 > Math.min(y, hookY) && headY - 5 < Math.max(y, hookY))) {
                        continue;
                    }
                    inset = Math.max(inset, right + 4 - start);
                }
            }
            return inset;
        } catch (e) {
            return 0; // (a note without its place yet)
        }
    }

    private applyTupletNumberHeadSideYShift(vftuplet: any): void {
        const applied: number = vftuplet.headSideYShift || 0;
        const shift: number = this.tupletNumberHeadSideYShift(vftuplet);
        vftuplet.options.y_offset = (vftuplet.options.y_offset || 0) - applied + shift;
        vftuplet.headSideYShift = shift;
    }

    /**
     * How far (px, up for a number under up-stems, down for one over down-stems) VF.Tuplet.draw() is to move an
     * unbracketed number on the noteheads' side of all its notes, from where Vexflow puts it (Tuplet.getYPosition(): 2 spaces
     * under the staff or under the lowest notehead) to where the engravers do: just outside the staff, or under the noteheads
     * over it when they go under the staff (Leo, Dal tuo soglio luminoso, piano m78 and m81, Ricordi: the 3 0.2 under the
     * staff, 0.5 under the noteheads on ledger lines; Schumann, Myrthen 25 m38, Breitkopf: 0.5 under the noteheads) — its ink
     * TupletNumberStaffClearance outside the staff's last (first) line and TupletNumberHeadClearance from the noteheads of all
     * voices over (under) it, the accidentals and a clef there, and a stem of another voice pointing to it; by the noteheads inside the staff if
     * [[tupletIsUnderRest]]. Measured on the number's ink, so that Vexflow 1.2.93 and VexFlow 5 (osmd-dart), whose glyphs stand
     * differently on their y, put it at the same place. 0 (Vexflow's place) for a bracketed tuplet, a number on the stems' side,
     * a tuplet with a rest, a nested one, notes on another staff, a rest, grace notes, a tied note, or a modifier (staccato, accent, fingering, ...)
     * on the number's side of a note at the number, and for an outward move of an odd group unless needed to clear an accidental. Measured from Vexflow's place, without
     * the tuplet's y_offset (this shift and the moves outside a slur). As in osmd-dart.
     */
    public tupletNumberHeadSideYShift(vftuplet: any): number {
        if (vftuplet.bracketed || this.isTabMeasure) {
            return 0;
        }
        try {
            const notes: any[] = vftuplet.getNotes();
            const below: boolean = vftuplet.location === VF.Tuplet.LOCATION_BOTTOM;
            const stem: number = below ? VF.Stem.UP : VF.Stem.DOWN;
            const stave: any = notes[0].getStave();
            if (vftuplet.getNestedTupletCount() > 0 || notes.some(note => !(note instanceof VF.StaveNote) || note.isRest() ||
                note.getStave() !== stave || note.getStemDirection() !== stem)) {
                return 0;
            }
            const ink: { left: number, right: number, top: number, bottom: number } = this.tupletNumberInk(vftuplet);
            if (!ink) {
                return 0;
            }
            const space: number = stave.getSpacingBetweenLines();
            const line: number = stave.getYForLine(0);
            const y: (py: number) => number = py => (py - line) / space; // units from the staff's first line
            // Between two heads the number must also clear both ledger ends and the accidental beside the gap.
            const margin: number = notes.length % 2 === 0 ? 1 : 0.3;
            const left: number = ink.left - margin;
            const right: number = ink.right + margin;
            const overlaps: (from: number, to: number) => boolean = (from, to) =>
                (to - stave.getX()) / space > left && (from - stave.getX()) / space < right;
            // the staff's outer line on the number's side, and how far the notes at the number go towards it
            let limit: number = below ? stave.getNumLines() - 1 + VexFlowMeasure.TupletNumberStaffClearance
                : -VexFlowMeasure.TupletNumberStaffClearance;
            if (this.tupletIsUnderRest(vftuplet)) {
                limit = below ? -Infinity : Infinity; // by the noteheads, inside the staff
            }
            let accidentalLimit: number = below ? -Infinity : Infinity;
            const reach: (unitsY: number) => void = unitsY => {
                limit = below ? Math.max(limit, unitsY + VexFlowMeasure.TupletNumberHeadClearance)
                    : Math.min(limit, unitsY - VexFlowMeasure.TupletNumberHeadClearance);
            };
            const side: number = below ? VF.Modifier.Position.BELOW : VF.Modifier.Position.ABOVE;
            // a tie from or to a note at the number may curve on the number's side, by its noteheads
            const tied: Set<any> = new Set();
            for (const staffEntry of this.staffEntries) {
                for (const gve of staffEntry.graphicalVoiceEntries) {
                    if (gve.notes.some(note => note.sourceNote.NoteTie)) {
                        tied.add((gve as VexFlowVoiceEntry).vfStaveNote);
                    }
                }
            }
            for (const voiceID in this.vfVoices) {
                if (!this.vfVoices.hasOwnProperty(voiceID)) {
                    continue;
                }
                for (const tickable of this.vfVoices[voiceID].getTickables()) {
                    if (!(tickable instanceof VF.StaveNote) || tickable.getStave() !== stave) {
                        continue;
                    }
                    const note: any = tickable;
                    const glyphWidth: number = note.getGlyphWidth();
                    let headLeft: number = note.getAbsoluteX() + note.getXShift();
                    let headRight: number = headLeft + glyphWidth;
                    if ((note as any).displaced) {
                        // a second in a chord: its other heads beside the stem
                        if (note.getStemDirection() === VF.Stem.UP) {
                            headRight += glyphWidth;
                        } else {
                            headLeft -= glyphWidth;
                        }
                    }
                    const atNumber: boolean = overlaps(headLeft, headRight);
                    for (const modifier of note.getModifiers() as any[]) {
                        if (modifier.getCategory() === "accidentals") {
                            // where Accidental.draw() puts it, reaching about as far as the glyphs (in spaces from their key)
                            //   under and over it: a flat's bulb a little under the key, its stem high over it
                            const accidentalLeft: number = note.getModifierStartXY(VF.Modifier.Position.LEFT, modifier.getIndex()).x +
                                modifier.x_shift;
                            if (overlaps(accidentalLeft, accidentalLeft + modifier.getWidth())) {
                                const keyY: number = y(note.getYs()[modifier.getIndex()]);
                                const flat: boolean = ["b", "bb", "d", "db", "bbs"].indexOf(modifier.type) >= 0;
                                const edge: number = below ? keyY + (flat ? 0.7 : 1.4) : keyY - (flat ? 1.8 : 1.4);
                                reach(edge);
                                accidentalLimit = below ? Math.max(accidentalLimit, edge + VexFlowMeasure.TupletNumberHeadClearance)
                                    : Math.min(accidentalLimit, edge - VexFlowMeasure.TupletNumberHeadClearance);
                            }
                        } else if (modifier.getCategory() === "notesubgroup") {
                            // a clef within the tuplet, at its middle: the number went through the G clef's tail (Arends,
                            //   Concertino op. 7, viola m333, the 16 of sixteen notes with a clef after the eighth)
                            for (const clef of modifier.subNotes as any[]) {
                                if (clef.getCategory?.() !== "clefnote" || !clef.glyph?.bbox) {
                                    continue;
                                }
                                clef.setStave(this.stave);
                                modifier.alignSubNotesWithNote(modifier.subNotes, note);
                                const box: any = clef.glyph.bbox;
                                const clefLeft: number = clef.getAbsoluteX() + box.getX();
                                if (overlaps(clefLeft, clefLeft + box.getW())) {
                                    const top: number = y(this.stave.getYForLine(clef.clef.line) + box.getY());
                                    const edge: number = below ? top + box.getH() / space : top;
                                    reach(edge);
                                    accidentalLimit = below ? Math.max(accidentalLimit, edge + VexFlowMeasure.TupletNumberHeadClearance)
                                        : Math.min(accidentalLimit, edge - VexFlowMeasure.TupletNumberHeadClearance);
                                }
                            }
                        } else if (atNumber && (modifier.getCategory() === "gracenotegroups" || modifier.getPosition() === side)) {
                            return 0;
                        }
                    }
                    if (!atNumber) {
                        continue;
                    }
                    if (note.isRest() || tied.has(note)) {
                        return 0;
                    }
                    const ys: number[] = note.getYs();
                    reach(below ? y(Math.max(...ys)) + 0.5 : y(Math.min(...ys)) - 0.5);
                    if (notes.indexOf(note) < 0 && note.getStemDirection() !== stem && note.hasStem()) {
                        // another voice's stem (and beam) towards the number
                        reach(below ? y(note.getStemExtents().topY) + 0.5 : y(note.getStemExtents().topY) - 0.5);
                    }
                }
            }
            const offset: number = (vftuplet.options.y_offset || 0) / space;
            if (!isFinite(limit)) {
                return 0; // (no notehead at the number)
            }
            const shift: number = below ? limit - (ink.top - offset) : limit - (ink.bottom - offset);
            // Odd groups keep their native outward position except for accidental clearance.
            if (notes.length % 2 !== 0 && (below ? shift > 0 : shift < 0)) {
                return (below ? Math.max(0, accidentalLimit - (ink.top - offset))
                    : Math.min(0, accidentalLimit - (ink.bottom - offset))) * space;
            }
            return shift * space;
        } catch (e) {
            return 0;
        }
    }

    /**
     * Whether the number of a tuplet under (over) a slur of its own goes by its noteheads instead of outside the staff: a
     * rest of another voice stands over (under) this tuplet or another slurred one of its voice in the measure. The number
     * outside the staff took the slur up beside it, into the rest (Rachmaninoff, Cello Sonata Op.19 IV, piano m202: the
     * quarter rest over the first triplet; the edition has the 3 and the slur in the staff, under the rest). All such
     * tuplets of the voice in the measure go alike. As in osmd-dart.
     */
    private tupletIsUnderRest(vftuplet: any): boolean {
        const below: boolean = vftuplet.location === VF.Tuplet.LOCATION_BOTTOM;
        const voiceEntries: VexFlowVoiceEntry[] = this.staffEntries.flatMap(entry => entry.graphicalVoiceEntries as VexFlowVoiceEntry[]);
        const entryOf: (note: any) => VexFlowVoiceEntry = note => voiceEntries.find(entry => entry.vfStaveNote === note);
        const hasOwnSlur: (tuplet: any) => boolean = tuplet => {
            const notes: any[] = tuplet.getNotes();
            const ends: Note[] = entryOf(notes[notes.length - 1])?.notes.map(note => note.sourceNote) ?? [];
            return entryOf(notes[0])?.notes.some(({ sourceNote }) => sourceNote.NoteSlurs.some(slur =>
                slur.StartNote === sourceNote && ends.includes(slur.EndNote) &&
                slur.PlacementXml !== (below ? PlacementEnum.Above : PlacementEnum.Below))) ?? false;
        };
        const hasRestOver: (tuplet: any) => boolean = tuplet => {
            const notes: any[] = tuplet.getNotes();
            const stave: any = notes[0].getStave();
            const space: number = stave.getSpacingBetweenLines();
            const ys: number[] = notes.flatMap(note => note.getYs());
            const outermost: number = below ? Math.max(...ys) : Math.min(...ys);
            const left: number = notes[0].getAbsoluteX() - space;
            const right: number = notes[notes.length - 1].getAbsoluteX() + 2 * space;
            return voiceEntries.some(entry => {
                const rest: any = entry.vfStaveNote;
                if (!(rest instanceof VF.StaveNote) || !rest.isRest() || notes.includes(rest) || rest.getStave() !== stave ||
                    !entry.notes.some(note => note.sourceNote.PrintObject)) {
                    return false;
                }
                const y: number = rest.getYs()[0];
                return rest.getAbsoluteX() > left && rest.getAbsoluteX() < right && (below ? y > outermost : y < outermost);
            });
        };
        if (!hasOwnSlur(vftuplet)) {
            return false;
        }
        const ofVoice: any[] = Object.values(this.vftuplets).find(tuplets => tuplets.includes(vftuplet)) ?? [vftuplet];
        return ofVoice.some(tuplet => tuplet && tuplet.location === vftuplet.location && tuplet.numberOnNoteheadSide() &&
            hasOwnSlur(tuplet) && hasRestOver(tuplet));
    }

    /** [[TupletNumberInk]] of one tuplet relative to the stave's left edge and top line, in units, as VF.Tuplet.draw()
     *  (VexFlowPatch tuplet.js) places its numerator glyphs (moved by [[tupletNumberHeadShift]], see draw()). */
    private tupletNumberInk(vftuplet: any): { left: number, right: number, top: number, bottom: number } {
        try {
            const notes: any[] = vftuplet.getNotes();
            const first: any = notes[0];
            const last: any = notes[notes.length - 1];
            let xPos: number;
            let width: number;
            if (!vftuplet.bracketed) {
                xPos = first.getStemX();
                width = last.getStemX() - xPos;
            } else {
                xPos = first.getTieLeftX() - 5;
                width = last.getTieRightX() - xPos + 5;
            }
            const glyphs: any[] = vftuplet.numerator_glyphs;
            const textWidth: number = glyphs.reduce((sum: number, glyph: any) => sum + glyph.getMetrics().width, 0);
            const baseline: number = vftuplet.getYPosition() + vftuplet.point / 3 - 2;
            let pen: number = xPos + width / 2 - textWidth / 2 + VexFlowMeasure.tupletNumberHeadShift(vftuplet);
            let left: number = Infinity, right: number = -Infinity, top: number = Infinity, bottom: number = -Infinity;
            for (const glyph of glyphs) {
                const box: any = glyph.bbox;
                left = Math.min(left, pen + box.getX());
                right = Math.max(right, pen + box.getX() + box.getW());
                top = Math.min(top, baseline + box.getY());
                bottom = Math.max(bottom, baseline + box.getY() + box.getH());
                pen += glyph.getMetrics().width;
            }
            if (!isFinite(left)) {
                return undefined;
            }
            if (vftuplet.bracketed) {
                // the bracket's line at the tuplet's y, its ends 10 px towards the notes
                const yPos: number = vftuplet.getYPosition();
                const hookEnd: number = yPos + vftuplet.location * 10;
                left = Math.min(left, xPos);
                right = Math.max(right, xPos + width + 1);
                top = Math.min(top, yPos, hookEnd);
                bottom = Math.max(bottom, yPos + 1, hookEnd);
                if (vftuplet.curved) {
                    // the arc over (under) the number goes past the tuplet's line (Herbert, Art Is Calling for Me, piano m11: a
                    //   triplet's arc moved over its slur touched the composer's name)
                    const apex: number = vftuplet.getCurveApexY(yPos);
                    top = Math.min(top, apex);
                    bottom = Math.max(bottom, apex);
                }
            }
            const stave: any = first.getStave();
            const line: number = stave.getYForLine(0);
            return {
                left: (left - stave.getX()) / unitInPixels,
                right: (right - stave.getX()) / unitInPixels,
                top: (top - line) / unitInPixels,
                bottom: (bottom - line) / unitInPixels,
            };
        } catch (e) {
            return undefined;
        }
    }

    /** Where the ornaments below the notes were drawn, like [[OrnamentInk]], without a drop under a slur. */
    public get BelowOrnamentInk(): { ornament: any, left: number, right: number, top: number, bottom: number }[] {
        return this.ornamentInkAt(VF.Modifier.Position.BELOW);
    }

    /** The fermatas above the notes and the inverted fermatas below them, drawn by the notes (not stacked beyond an ornament). */
    private fermatasAtNotes(): any[] {
        const fermatas: any[] = [];
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                for (const modifier of ((gve as VexFlowVoiceEntry).vfStaveNote as any)?.getModifiers?.() ?? []) {
                    if (modifier instanceof VF.Articulation && modifier.getCategory() === "articulations" &&
                        ((modifier as any).type === "a@a" && modifier.getPosition() === VF.Modifier.Position.ABOVE ||
                         (modifier as any).type === "a@u" && modifier.getPosition() === VF.Modifier.Position.BELOW)) {
                        fermatas.push(modifier);
                    }
                }
            }
        }
        return fermatas;
    }

    /** Where the fermatas above the notes (`above`) and the inverted fermatas below them were drawn, without a move beyond a
     *  slur, like [[OrnamentInk]]. */
    public get FermataInk(): { fermata: any, above: boolean, left: number, right: number, top: number, bottom: number }[] {
        const x: number = this.PositionAndShape.RelativePosition.x;
        return this.fermatasAtNotes().filter(fermata => fermata.layoutInk).map(fermata => ({
            fermata,
            above: fermata.getPosition() === VF.Modifier.Position.ABOVE,
            left: x + fermata.layoutInk.left / unitInPixels,
            right: x + fermata.layoutInk.right / unitInPixels,
            top: fermata.layoutInk.top / unitInPixels + VexFlowMeasure.movedSinceLayout(fermata),
            bottom: fermata.layoutInk.bottom / unitInPixels + VexFlowMeasure.movedSinceLayout(fermata),
        }));
    }

    /** The accents and marcatos of the notes, which go beyond a slur on their side (goesOutsideSlurs, VexFlowConverter). */
    private accentsOutsideSlurs(): any[] {
        const accents: any[] = [];
        for (const staffEntry of this.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                for (const modifier of ((gve as VexFlowVoiceEntry).vfStaveNote as any)?.getModifiers?.() ?? []) {
                    if (modifier instanceof VF.Articulation && (modifier as any).goesOutsideSlurs) {
                        accents.push(modifier);
                    }
                }
            }
        }
        return accents;
    }

    /** Where the accents and marcatos were drawn, without a move beyond a slur, like [[FermataInk]]; `above` for those above
     *  their notes. As in osmd-dart (VexFlowMeasure.accentInk). */
    public get AccentInk(): { accent: any, above: boolean, left: number, right: number, top: number, bottom: number }[] {
        const x: number = this.PositionAndShape.RelativePosition.x;
        return this.accentsOutsideSlurs().filter(accent => accent.layoutInk).map(accent => ({
            accent,
            above: accent.getPosition() === VF.Modifier.Position.ABOVE,
            left: x + accent.layoutInk.left / unitInPixels,
            right: x + accent.layoutInk.right / unitInPixels,
            top: accent.layoutInk.top / unitInPixels + VexFlowMeasure.movedSinceLayout(accent),
            bottom: accent.layoutInk.bottom / unitInPixels + VexFlowMeasure.movedSinceLayout(accent),
        }));
    }

    /** Forget the raises (drops) of the ornaments, fermatas and accents over (under) slurs from a previous layout. */
    public resetOrnamentSlurClearance(): void {
        for (const ornament of [...this.ornamentsAt(VF.Modifier.Position.ABOVE), ...this.ornamentsAt(VF.Modifier.Position.BELOW)]) {
            ornament.slurClearanceYShift = 0;
        }
        for (const fermata of this.fermatasAtNotes()) {
            fermata.slurClearanceYShift = 0;
        }
        for (const accent of this.accentsOutsideSlurs()) {
            accent.slurClearanceYShift = 0;
        }
    }

    /**
     * Return the VexFlow Stave corresponding to this graphicalMeasure
     * @returns {VF.Stave}
     */
    public getVFStave(): VF.Stave {
        return this.stave;
    }

    /**
     * After re-running the formatting on the VexFlow Stave, update the
     * space needed by Instructions (in VexFlow: StaveModifiers)
     */
    protected updateInstructionWidth(): void {
        let vfBeginInstructionsWidth: number = 0;
        let vfEndInstructionsWidth: number = 0;
        const modifiers: VF.StaveModifier[] = this.stave.getModifiers();
        for (const mod of modifiers) {
            if (mod.getPosition() === StavePositionEnum.BEGIN) {  //VF.StaveModifier.Position.BEGIN) {
                vfBeginInstructionsWidth += mod.getWidth() + mod.getPadding(undefined);
            } else if (mod.getPosition() === StavePositionEnum.END) { //VF.StaveModifier.Position.END) {
                vfEndInstructionsWidth += mod.getWidth() + mod.getPadding(undefined);
            }
        }

        this.beginInstructionsWidth = (vfBeginInstructionsWidth ?? 0) / unitInPixels;
        this.endInstructionsWidth = (vfEndInstructionsWidth ?? 0) / unitInPixels;
    }

    public addStaveTie(stavetie: VF.StaveTie, graphicalTie: GraphicalTie): void {
        this.vfTies.push(stavetie);
        // a tie across a system break is added in two parts, the part in the first system first (layoutGraphicalTie())
        graphicalTie.vfTies.push(stavetie);
        graphicalTie.vfTie = graphicalTie.vfTies[0];
        // The tie's SVG group is named after its start note, so that the note finds it (VexFlowGraphicalNote.getTieSVGs()).
        //   Vexflow takes the id from the tie's first note, which the part of a tie continued in the next system doesn't have.
        (stavetie as any).setStartNoteId((graphicalTie.StartNote as VexFlowGraphicalNote)?.getSVGId());
    }
}

// Gives the position of the Stave - replaces the function get Position() in the description of class StaveModifier in vexflow.d.ts
// The latter gave an error because function cannot be defined in the class descriptions in vexflow.d.ts
export enum StavePositionEnum {
    LEFT = 1,
    RIGHT = 2,
    ABOVE = 3,
    BELOW = 4,
    BEGIN = 5,
    END = 6
}
