import {Fraction} from "../../Common/DataObjects/Fraction";
import {BeatRepeat} from "./Instructions/BeatRepeat";
import {MeasureRepeatInstruction} from "./Instructions/MeasureRepeatInstruction";
import {VerticalSourceStaffEntryContainer} from "./VerticalSourceStaffEntryContainer";
import {SourceStaffEntry} from "./SourceStaffEntry";
import {RepetitionInstruction, RepetitionInstructionEnum, AlignmentType} from "./Instructions/RepetitionInstruction";
import {Staff} from "./Staff";
import {VoiceEntry, ArticulationEnum} from "./VoiceEntry";
import {Articulation} from "./Articulation";
import type {ContinuousDynamicExpression} from "./Expressions/ContinuousExpressions/ContinuousDynamicExpression";
import {Note} from "./Note";
import {Voice} from "./Voice";
import {MusicSheet} from "../MusicSheet";
import {MultiExpression} from "./Expressions/MultiExpression";
import {MultiTempoExpression} from "./Expressions/MultiTempoExpression";
import {RehearsalExpression} from "./Expressions/RehearsalExpression";
import {AbstractNotationInstruction} from "./Instructions/AbstractNotationInstruction";
import {KeyInstruction} from "./Instructions/KeyInstruction";
import {Repetition} from "../MusicSource/Repetition";
import {SystemLinesEnum} from "../Graphical/SystemLinesEnum";
import {EngravingRules} from "../Graphical/EngravingRules";
import {GraphicalMeasure} from "../Graphical/GraphicalMeasure";
import { RhythmInstruction } from "./Instructions";
//import {BaseIdClass} from "../../Util/BaseIdClass"; // SourceMeasure originally extended BaseIdClass, but ids weren't used.

/**
 * The Source Measure represents the source data of a unique measure, including all instruments with their staves.
 * There exists one source measure per XML measure or per paper sheet measure (e.g. the source measures are not doubled in repetitions)
 */
/** A fermata on a measure's ending barline (MusicXML <barline location="right"><fermata>), at a staff (index in the music sheet). */
export interface BarlineFermata {
    staffIndex: number;
    inverted: boolean;
}

/** A fermata at a time of its own (MusicXML <direction><other-direction smufl="fermataAbove">), not on a note: at a staff (index in
 *  the music sheet), over it, or inverted under it. */
export interface DirectionFermata {
    staffIndex: number;
    /** Relative to the measure. */
    timestamp: Fraction;
    inverted: boolean;
}

/** A barline inside a measure (MusicXML <barline location="middle">) at a staff (index in the music sheet). */
export interface MiddleBarline {
    /** Relative to the measure. */
    timestamp: Fraction;
    staffIndex: number;
    style: SystemLinesEnum;
}

export class SourceMeasure {
    public readonly voiceWedges: {staff: number, voice: string, wedge: ContinuousDynamicExpression}[] = [];
    /**
     * The data entries and data lists will be filled with null values according to the total number of staves,
     * so that existing objects can be referred to by staff index.
     * @param completeNumberOfStaves
     * @param rules
     */
    constructor(completeNumberOfStaves: number, rules: EngravingRules) {
        this.completeNumberOfStaves = completeNumberOfStaves;
        this.implicitMeasure = false;
        this.hasEndLine = false;
        this.endingBarStyleXml = "";
        this.endingBarStyleEnum = SystemLinesEnum.SingleThin;
        this.firstInstructionsStaffEntries = new Array(completeNumberOfStaves);
        this.lastInstructionsStaffEntries = new Array(completeNumberOfStaves);
        this.rules = rules;
        this.TempoInBPM = 0;
        for (let i: number = 0; i < completeNumberOfStaves; i++) {
            this.graphicalMeasureErrors.push(false);
            this.staffLinkedExpressions.push([]);
        }
    }

    /**
     * The unique measure list index starting with 0.
     */
    public measureListIndex: number;
    /**
     * The style of the ending bar line.
     */
    public endingBarStyleXml: string;
    public endingBarStyleEnum: SystemLinesEnum;
    public multiRestEnd?: SourceMeasure;
    /** Only the enrolled clock changes when a shorter solo cadenza is selected. */
    private alternativeDuration?: Fraction;
    private alternativeColumns?: number;
    public get alternativePlaybackDuration(): Fraction {
        return this.alternativeDuration;
    }
    public set alternativePlaybackDuration(duration: Fraction) {
        this.alternativeDuration = duration;
        // Count the prefix once at selection, not on every step through a long cadenza.
        const end: number = duration ? this.VerticalSourceStaffEntryContainers.findIndex(c => c.Timestamp.gte(duration)) : -1;
        this.alternativeColumns = end >= 0 ? end : undefined;
    }
    public get playbackColumnCount(): number {
        return this.alternativeColumns ?? this.VerticalSourceStaffEntryContainers.length;
    }
    /** Augmentation dots carried across the bar, indexed by staff; lines count from the bottom. */
    public readonly carryDots: Map<number, number[]> = new Map();
    public readonly omittedEndBars: Set<number> = new Set();
    /** The style of the ending barline each part gives its staves, by staff index. endingBarStyleEnum is one style for the
     *  whole column, the last part's. See ownEndBarStyle(). */
    public readonly endBarStyles: Map<number, SystemLinesEnum> = new Map();
    /** The style of the ending barline of `staff` where the parts end the measure with different barlines, one of them a
     *  single thick line: each staff draws its own (Herbert, Moonbeams m26: the solo voice's part ends with a thick line,
     *  the piano goes on after a double barline). Else undefined: other differences are left to the column's style, as
     *  before, they are mostly a part's missing or simpler barline. Same as osmd-dart. */
    public ownEndBarStyle(staff: number): SystemLinesEnum {
        const styles: SystemLinesEnum[] = Array.from(this.endBarStyles.values());
        return styles.includes(SystemLinesEnum.Bold) && styles.some(style => style !== SystemLinesEnum.Bold) ?
            this.endBarStyles.get(staff) : undefined;
    }
    /** The style of the barline the measure begins with (MusicXML <barline location="left"><bar-style>), None without one or
     *  with a <repeat>, which the repetition instructions hold. Only heavy-light is drawn (Joachim, Hebräische Melodien Op.9
     *  III m130, the viola part), see beginsWithHeavyBarline(). Same as osmd-dart. */
    public beginningBarStyleEnum: SystemLinesEnum = SystemLinesEnum.None;
    /** The barlines inside the measure (MusicXML <barline location="middle">), for each staff of the part: a section that
     *  begins with an upbeat (Brahms, Viola Sonata Op.120 No.2 II m140). Drawn by VexFlowMeasure, only between the measure's
     *  beginning and its end. Same as osmd-dart. */
    public middleBarlines: MiddleBarline[] = [];
    /** The fermatas on the ending barline (MusicXML <barline location="right"><fermata>, a hold on the barline beside the
     *  notes' own fermatas): the upright one at the part's first staff, the inverted one at its last (Saint-Saëns, Oboe
     *  Sonata Op. 166 II m6/63; Enesco, Concertstück m73). Drawn by VexFlowMeasure.drawBarlineFermatas(). */
    public endingBarlineFermatas: BarlineFermata[] = [];
    /** The fermatas given as directions, e.g. between two notes (Glazunov, Violin Concerto, cadenza m112).
     *  Placed by VexFlowMusicSheetCalculator.calculateDirectionFermatas(). */
    public directionFermatas: DirectionFermata[] = [];
    /** Whether the MusicXML says to print a new system (line break). See OSMDOptions.newSystemFromXML */
    public printNewSystemXml: boolean = false;
    /** A <print><part-abbreviation-display> in this measure, by Instrument.Id: the abbreviation the systems show from here
     *  on (Tchaikovsky Op.35 I m114 "Fg", then "Fg." again), undefined for print-object="no". Same as osmd-dart. */
    public PartAbbreviationDisplays: Map<number, string | undefined> = new Map<number, string | undefined>();
    /** The key and time signatures read after the last note of the piece's last measure, by global staff index: drawn
     *  after its final barline as the courtesy signs of what follows (Tchaikovsky Op.35 II m119, the D major and 2/4 of
     *  the attacca finale; decision 2026-12-02, which parts from upstream PR #1890 drawing the key before the barline).
     *  Only the last measure has them. Same as osmd-dart. */
    public EndCourtesyKeys: Map<number, KeyInstruction> = new Map<number, KeyInstruction>();
    public EndCourtesyRhythms: Map<number, RhythmInstruction> = new Map<number, RhythmInstruction>();
    /**
     * The staves (indices in the music sheet, Staff.idInMusicSheet) the MusicXML hides in this measure
     * (<staff-details print-object="no">, until a staff-details with print-object="yes"): a staff hidden in all measures of
     * a system isn't drawn in that system, e.g. an ossia staff printed only where it has notes (Wagner, Siegmunds Liebeslied,
     * ossia m51-52).
     */
    public HiddenStaffIndices: number[] = [];

    /** Whether the MusicXML hides the staff (index in the music sheet) in this measure, see HiddenStaffIndices. */
    public isStaffHidden(staffIndex: number): boolean {
        return this.HiddenStaffIndices.indexOf(staffIndex) >= 0;
    }

    /** Whether the hidden staff would be drawn as an empty measure in a system that shows it because the staff is left out of
     * the print there: no rest is printed in it, and it has no notes. Hidden notes are played in a staff that goes on
     * (Canon in D in osmd-dart: the viola's staff has print-object="no" in all measures, its notes from m7 on are drawn).
     * A cue note with a tie or slur that isn't printed doesn't count: it only holds the end of the tie or slur into an ossia that
     * is printed from the next measure on, or out of one (Chopin, Introduction et Polonaise brillante Op.3, cello part of the
     * Polonaise m95). Same as osmd-dart. */
    public isHiddenStaffEmpty(staffIndex: number): boolean {
        return this.isStaffHidden(staffIndex) && !this.verticalSourceStaffEntryContainers.some(container =>
            container.StaffEntries[staffIndex]?.VoiceEntries.some(voiceEntry =>
                voiceEntry.Notes.some(note => note.PrintObject ||
                    !note.isRest() && !(note.IsCueNote && (note.NoteTie || note.NoteSlurs.length > 0)))));
    }

    /** Whether the MusicXML says to print a new page (page break). See OSMDOptions.newPageFromXML */
    public printNewPageXml: boolean = false;
    public IsSystemStartMeasure: boolean = false;
    /** The graphical measure width will be multiplied by this factor.
     * E.g. factor 0.6 = 60% will make the measure only 60% as long as before.
     * Note that this potentially causes issues by counteracting systems like lyrics overlap prevention,
     * and if you give Vexflow too little width to render it will eventually cause other layout issues too.
     * This factor is also read by a custom XML attribute osmdWidthFactor in the measure node,
     *   e.g. <measure number="1" osmdWidthFactor="0.6">
     * This will either be multiplicative with a sheet-wide widthFactor or override it, depending on settings.
     *   (TODO sheet-wide widthFactor not yet implemented)
     */
    public WidthFactor: number = 1;

    private measureNumber: number;
    public MeasureNumberXML: number;
    /** Whether the measure was marked implicit="yes" in the MusicXML (e.g. a pickup measure, or a measure without
     *  a proper meter like in Satie's Gnossiennes). Unlike ImplicitMeasure, this comes straight from the XML attribute
     *  and is not derived from the measure duration. By default such measures don't show a measure number
     *  (see EngravingRules.RenderMeasureNumbersForImplicitMeasures). */
    public ImplicitMeasureFromXml: boolean = false;
    public MeasureNumberPrinted: number; // measureNumber if MeasureNumberXML undefined or NaN. Set in getPrintedMeasureNumber()
    public RhythmPrinted: RhythmInstruction; // the rhythm printed (rendered) in this measure
    /** How many measures the multiple rest measure beginning with this measure has, usually undefined (0): the number given in the
     *  MusicXML (multipleRestMeasuresXml), or the number of one generated from rest measures
     *  (EngravingRules.AutoGenerateMultipleRestMeasuresFromRestMeasures). Set again by each layout calculation (updateGraphic()). */
    public multipleRestMeasures: number;
    /** How many measures the multiple rest measure beginning with this measure has in the MusicXML (`<multiple-rest>`,
     *  e.g. 4 for a 4 measure rest), usually undefined. Each layout calculation starts multipleRestMeasures from it. */
    public multipleRestMeasuresXml: number;
    // public multipleRestMeasuresPerStaff: Dictionary<number, number>; // key: staffId. value: how many rest measures
    /** MusicXML measure-repeat declarations indexed by global staff. */
    public MeasureRepeatInstructions: Map<number, MeasureRepeatInstruction[]> = new Map<number, MeasureRepeatInstruction[]>();
    /** The MusicXML beat-repeats of this measure, in the order of their ends. */
    public BeatRepeats: BeatRepeat[] = [];
    private absoluteTimestamp: Fraction;
    private completeNumberOfStaves: number;
    private duration: Fraction;
    private activeTimeSignature: Fraction;
    public hasLyrics: boolean = false;
    public hasMoodExpressions: boolean = false;
    /** Whether the SourceMeasure only has rests, no other entries.
     *  Not the same as GraphicalMeasure.hasOnlyRests, because one SourceMeasure can have many GraphicalMeasures (staffs).
     */
    public allRests: boolean = false;
    public isReducedToMultiRest: boolean = false;
    /** If this measure is a MultipleRestMeasure, this is the number of the measure in that sequence of measures. */
    public multipleRestMeasureNumber: number = 0;
    private staffLinkedExpressions: MultiExpression[][] = [];
    private tempoExpressions: MultiTempoExpression[] = [];
    /** The rehearsal marks at this measure, at most one per part (ExpressionReader.interpretRehearsalMark), each drawn
     *  above its own part (VexFlowMusicSheetCalculator.calculateRehearsalMark). */
    public rehearsalExpressions: RehearsalExpression[] = [];
    /** The first rehearsal mark of the measure (undefined without one): its label reads as the measure number
     *  (MusicSheetCalculator.rehearsalMarkShowsMeasureNumber) whichever part it is on. */
    public get rehearsalExpression(): RehearsalExpression {
        return this.rehearsalExpressions[0];
    }
    public set rehearsalExpression(value: RehearsalExpression) {
        this.rehearsalExpressions = value ? [value] : [];
    }
    private verticalSourceStaffEntryContainers: VerticalSourceStaffEntryContainer[] = [];
    private implicitMeasure: boolean;
    private hasEndLine: boolean;
    public hasEndClef: boolean;
    private graphicalMeasureErrors: boolean[] = [];
    private firstInstructionsStaffEntries: SourceStaffEntry[];
    private lastInstructionsStaffEntries: SourceStaffEntry[];
    private firstRepetitionInstructions: RepetitionInstruction[] = [];
    private lastRepetitionInstructions: RepetitionInstruction[] = [];
    private rules: EngravingRules;
    private tempoInBPM: number;
    private verticalMeasureList: GraphicalMeasure[]; // useful, see GraphicalMusicSheet.GetGraphicalFromSourceStaffEntry
    /** Whether this measure was drawn in the last render. Set by the drawer (and the incremental/lazy
     *  render path) per drawn measure, reset to false at the start of each render(). Lets callers tell which
     *  measures are currently on-screen, e.g. under a draw range or incremental rendering. */
    public WasRendered: boolean = false;

    public get MeasureNumber(): number {
        return this.measureNumber;
    }

    public set MeasureNumber(value: number) {
        this.measureNumber = value;
    }

    /** The MusicXML number attribute as written when it is the number with a letter suffix, e.g. "248a" (undefined otherwise):
     *  MeasureNumberXML is its number, 248, and the measure number label reads it as written (CPE Bach, Keyboard Concerto in
     *  A major III m248a–248d, drawn as 248 four times). Same as osmd-dart. */
    public MeasureNumberXMLText: string;

    /** The measure number label: the XML number as written if it has a letter suffix (MeasureNumberXMLText), else
     *  getPrintedMeasureNumber(). Same as osmd-dart. */
    public getPrintedMeasureNumberLabel(): string {
        const number: number = this.getPrintedMeasureNumber();
        return this.rules.UseXMLMeasureNumbers && this.MeasureNumberXMLText !== undefined && number === this.MeasureNumberXML ?
            this.MeasureNumberXMLText : number.toString();
    }

    public getPrintedMeasureNumber(): number {
        if (this.rules.UseXMLMeasureNumbers) {
            if (Number.isInteger(this.MeasureNumberXML)) { // false for NaN, undefined, null, "5" (string)
                this.MeasureNumberPrinted = this.MeasureNumberXML;
                return this.MeasureNumberPrinted;
            }
        }
        this.MeasureNumberPrinted = this.MeasureNumber;
        return this.MeasureNumberPrinted;
    }

    public get AbsoluteTimestamp(): Fraction {
        return this.absoluteTimestamp;
    }

    public set AbsoluteTimestamp(value: Fraction) {
        this.absoluteTimestamp = value;
    }

    public get CompleteNumberOfStaves(): number {
        return this.completeNumberOfStaves;
    }

    public get Duration(): Fraction {
        return this.duration; // can be 1/1 in a 4/4 measure
    }

    public set Duration(value: Fraction) {
        this.duration = value;
    }

    /** Whether a rest (or note) of this length fills the measure: it is as long as the time signature, and the measure is not longer
     *  than that. In a free measure written longer than its time signature (a cadenza), a rest as long as the time signature is one
     *  rest among others and drawn as written (Popper, Hungarian Rhapsody, Piano m19: the half rests of a 2/4 measure of 10 1/4
     *  quarters were drawn as whole rests in the middle of the measure). Not one written as a whole rest (note.TypeLength):
     *  the pause under the cadenza, in the middle as printed (Haydn, Oboe Concerto III, Piano m80). Same as osmd-dart. */
    public isWholeMeasureLength(length: Fraction, note: Note): boolean {
        return length.RealValue === this.activeTimeSignature?.RealValue &&
            (note.TypeLength?.RealValue === 1 || !(this.duration && length.RealValue < this.duration.RealValue - 0.0001));
    }

    public get ActiveTimeSignature(): Fraction {
        return this.activeTimeSignature;
    }

    public set ActiveTimeSignature(value: Fraction) {
        this.activeTimeSignature = value;
    }

    public get ImplicitMeasure(): boolean {
        return this.implicitMeasure;
    }

    public set ImplicitMeasure(value: boolean) {
        this.implicitMeasure = value;
    }

    public get HasEndLine(): boolean {
        return this.hasEndLine;
    }

    public set HasEndLine(value: boolean) {
        this.hasEndLine = value;
    }

    public get StaffLinkedExpressions(): MultiExpression[][] {
        return this.staffLinkedExpressions;
    }

    public get TempoExpressions(): MultiTempoExpression[] {
        return this.tempoExpressions;
    }

    public get VerticalSourceStaffEntryContainers(): VerticalSourceStaffEntryContainer[] {
        return this.verticalSourceStaffEntryContainers;
    }

    public get FirstInstructionsStaffEntries(): SourceStaffEntry[] {
        return this.firstInstructionsStaffEntries;
    }

    public get LastInstructionsStaffEntries(): SourceStaffEntry[] {
        return this.lastInstructionsStaffEntries;
    }

    public get FirstRepetitionInstructions(): RepetitionInstruction[] {
        return this.firstRepetitionInstructions;
    }

    public get LastRepetitionInstructions(): RepetitionInstruction[] {
        return this.lastRepetitionInstructions;
    }

    public getErrorInMeasure(staffIndex: number): boolean {
        return this.graphicalMeasureErrors[staffIndex];
    }

    public setErrorInGraphicalMeasure(staffIndex: number, hasError: boolean): void {
        this.graphicalMeasureErrors[staffIndex] = hasError;
    }

    public getNextMeasure(measures: SourceMeasure[]): SourceMeasure {
        return measures[this.measureListIndex + 1];
    }

    /**
     * Whether this measure and the next one are one measure of the time signature written as two, e.g. at the end of a line of
     * a hymn's text: the next one is implicit="yes" in the XML, they last a measure together, and no repeat is between them.
     * Not for a pickup measure at the start of the piece.
     */
    public isFirstPartOfMeasureWith(next: SourceMeasure): boolean {
        if (!next?.ImplicitMeasureFromXml || this.measureListIndex === 0 && this.ImplicitMeasureFromXml ||
            !this.ActiveTimeSignature || !next.ActiveTimeSignature?.Equals(this.ActiveTimeSignature) ||
            !(this.Duration?.RealValue > 0 && next.Duration?.RealValue > 0) ||
            this.endsWithLineRepetition() || next.beginsWithLineRepetition()) {
            return false;
        }
        return Math.abs(this.Duration.RealValue + next.Duration.RealValue - this.ActiveTimeSignature.RealValue) < 1e-6;
    }

    public getPreviousMeasure(measures: SourceMeasure[]): SourceMeasure {
        if (this.measureListIndex > 0) {
            return measures[this.measureListIndex - 1];
        }
        return undefined;
    }

    public get Rules(): EngravingRules {
        return this.rules;
    }

    public get VerticalMeasureList(): GraphicalMeasure[] {
        return this.verticalMeasureList;
    }

    public set VerticalMeasureList(value: GraphicalMeasure[]) {
        this.verticalMeasureList = value;
    }

    public get TempoInBPM(): number {
        return this.tempoInBPM;
    }

    public set TempoInBPM(value: number) {
        this.tempoInBPM = value;
    }

    /**
     * Check at the given timestamp if a VerticalContainer exists, if not creates a new, timestamp-ordered one,
     * and at the given index, if a [[SourceStaffEntry]] exists, and if not, creates a new one.
     * @param inMeasureTimestamp
     * @param inSourceMeasureStaffIndex
     * @param staff
     * @returns {{createdNewContainer: boolean, staffEntry: SourceStaffEntry}}
     */
    public findOrCreateStaffEntry(inMeasureTimestamp: Fraction, inSourceMeasureStaffIndex: number,
                                  staff: Staff): {createdNewContainer: boolean, staffEntry: SourceStaffEntry} {
        let staffEntry: SourceStaffEntry = undefined;
        // Find:
        let existingVerticalSourceStaffEntryContainer: VerticalSourceStaffEntryContainer;
        for (const container of this.verticalSourceStaffEntryContainers) {
            if (container.Timestamp.Equals(inMeasureTimestamp)) {
                existingVerticalSourceStaffEntryContainer = container;
                break;
            }
        }
        if (existingVerticalSourceStaffEntryContainer) {
            if (existingVerticalSourceStaffEntryContainer.StaffEntries[inSourceMeasureStaffIndex]) {
                staffEntry = existingVerticalSourceStaffEntryContainer.StaffEntries[inSourceMeasureStaffIndex];
            } else {
                staffEntry = new SourceStaffEntry(existingVerticalSourceStaffEntryContainer, staff);
                existingVerticalSourceStaffEntryContainer.StaffEntries[inSourceMeasureStaffIndex] = staffEntry;
            }
            return {createdNewContainer: false, staffEntry: staffEntry};
        }
        const last: VerticalSourceStaffEntryContainer = this.verticalSourceStaffEntryContainers[this.verticalSourceStaffEntryContainers.length - 1];
        if (this.verticalSourceStaffEntryContainers.length === 0 || last.Timestamp.lt(inMeasureTimestamp)) {
            const container: VerticalSourceStaffEntryContainer = new VerticalSourceStaffEntryContainer(
                this, inMeasureTimestamp.clone(), this.completeNumberOfStaves
            );
            this.verticalSourceStaffEntryContainers.push(container);
            staffEntry = new SourceStaffEntry(container, staff);
            container.StaffEntries[inSourceMeasureStaffIndex] = staffEntry;
        } else {
            for (
                let i: number = this.verticalSourceStaffEntryContainers.length - 1;
                i >= 0; i--
            ) {
                if (this.verticalSourceStaffEntryContainers[i].Timestamp.lt(inMeasureTimestamp)) {
                    const container: VerticalSourceStaffEntryContainer = new VerticalSourceStaffEntryContainer(
                        this, inMeasureTimestamp.clone(), this.completeNumberOfStaves
                    );
                    this.verticalSourceStaffEntryContainers.splice(i + 1, 0, container);
                    staffEntry = new SourceStaffEntry(container, staff);
                    container.StaffEntries[inSourceMeasureStaffIndex] = staffEntry;
                    break;
                }
                if (i === 0) {
                    const container: VerticalSourceStaffEntryContainer = new VerticalSourceStaffEntryContainer(
                        this, inMeasureTimestamp.clone(), this.completeNumberOfStaves
                    );
                    this.verticalSourceStaffEntryContainers.splice(i, 0, container);
                    staffEntry = new SourceStaffEntry(container, staff);
                    container.StaffEntries[inSourceMeasureStaffIndex] = staffEntry;
                    break;
                }
            }
        }
        return {createdNewContainer: true, staffEntry: staffEntry};
    }

    /**
     * Check if a VerticalContainer, a staffEntry and a voiceEntry exist at the given timestamp.
     * If not, create the necessary entries.
     * @param sse
     * @param voice
     * @returns {{createdVoiceEntry: boolean, voiceEntry: VoiceEntry}}
     */
    public findOrCreateVoiceEntry(sse: SourceStaffEntry, voice: Voice): { createdVoiceEntry: boolean, voiceEntry: VoiceEntry } {
        let ve: VoiceEntry = undefined;
        let createdNewVoiceEntry: boolean = false;
        for (const voiceEntry of sse.VoiceEntries) {
            if (voiceEntry.ParentVoice === voice) {
                ve = voiceEntry;
                break;
            }
        }
        if (!ve) {
            ve = new VoiceEntry(sse.Timestamp, voice, sse);
            createdNewVoiceEntry = true;
        }
        return {createdVoiceEntry: createdNewVoiceEntry, voiceEntry: ve};
    }

    /**
     * Search for a non-null [[SourceStaffEntry]] at the given verticalIndex,
     * starting from the given horizontalIndex and moving backwards. If none is found, then return undefined.
     * @param verticalIndex
     * @param horizontalIndex
     * @returns {any}
     */
    public getPreviousSourceStaffEntryFromIndex(verticalIndex: number, horizontalIndex: number): SourceStaffEntry {
        for (let i: number = horizontalIndex - 1; i >= 0; i--) {
            if (this.verticalSourceStaffEntryContainers[i][verticalIndex]) {
                return this.verticalSourceStaffEntryContainers[i][verticalIndex];
            }
        }
        return undefined;
    }

    /**
     * Return the index of the existing VerticalContainer at the given timestamp.
     * @param musicTimestamp
     * @returns {number}
     */
    public getVerticalContainerIndexByTimestamp(musicTimestamp: Fraction): number {
        for (let idx: number = 0, len: number = this.VerticalSourceStaffEntryContainers.length; idx < len; ++idx) {
            if (this.VerticalSourceStaffEntryContainers[idx].Timestamp.Equals(musicTimestamp)) {
                return idx; // this.verticalSourceStaffEntryContainers.indexOf(verticalSourceStaffEntryContainer);
            }
        }
        return -1;
    }

    /**
     * Return the existing VerticalContainer at the given timestamp.
     * @param musicTimestamp
     * @returns {any}
     */
    public getVerticalContainerByTimestamp(musicTimestamp: Fraction): VerticalSourceStaffEntryContainer {
        for (let idx: number = 0, len: number = this.VerticalSourceStaffEntryContainers.length; idx < len; ++idx) {
            const verticalSourceStaffEntryContainer: VerticalSourceStaffEntryContainer = this.VerticalSourceStaffEntryContainers[idx];
            if (verticalSourceStaffEntryContainer.Timestamp.Equals(musicTimestamp)) {
                return verticalSourceStaffEntryContainer;
            }
        }
        return undefined;
    }

    /**
     * Check the [[SourceMeasure]] for a possible VerticalContainer with all of its [[StaffEntry]]s undefined,
     * and if found, remove the VerticalContainer from the [[SourceMeasure]].
     * @param index
     */
    public checkForEmptyVerticalContainer(index: number): void {
        let undefinedCounter: number = 0;
        for (let i: number = 0; i < this.completeNumberOfStaves; i++) {
            if (!this.verticalSourceStaffEntryContainers[index][i]) {
                undefinedCounter++;
            }
        }
        if (undefinedCounter === this.completeNumberOfStaves) {
            this.verticalSourceStaffEntryContainers.splice(index, 1);
        }
    }

    /**
     * This method is used for handling a measure with the following error (in the procedure of finding out the Instrument's Duration):
     * If the LastStaffEntry is missing (implied restNote or error), then go back the StaffEntries until you find a TiedNote (tie Start),
     * which gives the correct MeasureDuration.
     * @param musicSheet
     * @param maxInstDuration
     * @returns {Fraction}
     */
    public reverseCheck(musicSheet: MusicSheet, maxInstDuration: Fraction): Fraction {
        let maxDuration: Fraction = new Fraction(0, 1);
        const instrumentsDurations: Fraction[] = [];
        for (let i: number = 0; i < musicSheet.Instruments.length; i++) {
            let instrumentDuration: Fraction = new Fraction(0, 1);
            const inSourceMeasureInstrumentIndex: number = musicSheet.getGlobalStaffIndexOfFirstStaff(musicSheet.Instruments[i]);
            for (let j: number = 0; j < musicSheet.Instruments[i].Staves.length; j++) {
                const lastStaffEntry: SourceStaffEntry = this.getLastSourceStaffEntryForInstrument(inSourceMeasureInstrumentIndex + j);
                if (lastStaffEntry !== undefined && !lastStaffEntry.hasTie()) {
                    const verticalContainerIndex: number = this.verticalSourceStaffEntryContainers.indexOf(lastStaffEntry.VerticalContainerParent);
                    for (let m: number = verticalContainerIndex - 1; m >= 0; m--) {
                        const previousStaffEntry: SourceStaffEntry = this.verticalSourceStaffEntryContainers[m][inSourceMeasureInstrumentIndex + j];
                        if (previousStaffEntry !== undefined && previousStaffEntry.hasTie()) {
                            if (instrumentDuration.lt(Fraction.plus(previousStaffEntry.Timestamp, previousStaffEntry.calculateMaxNoteLength()))) {
                                instrumentDuration = Fraction.plus(previousStaffEntry.Timestamp, previousStaffEntry.calculateMaxNoteLength());
                                break;
                            }
                        }
                    }
                }
            }
            instrumentsDurations.push(instrumentDuration);
        }
        for (let idx: number = 0, len: number = instrumentsDurations.length; idx < len; ++idx) {
            const instrumentsDuration: Fraction = instrumentsDurations[idx];
            if (maxDuration.lt(instrumentsDuration)) {
                maxDuration = instrumentsDuration;
            }
        }

        return Fraction.max(maxDuration, maxInstDuration);
    }

    /**
     * Calculate all the [[Instrument]]'s NotesDurations for this Measures.
     * @param musicSheet
     * @param instrumentMaxTieNoteFractions
     * @returns {Fraction[]}
     */
    public calculateInstrumentsDuration(musicSheet: MusicSheet, instrumentMaxTieNoteFractions: Fraction[]): Fraction[] {
        const instrumentsDurations: Fraction[] = [];
        for (let i: number = 0; i < musicSheet.Instruments.length; i++) {
            let instrumentDuration: Fraction = new Fraction(0, 1);
            const inSourceMeasureInstrumentIndex: number = musicSheet.getGlobalStaffIndexOfFirstStaff(musicSheet.Instruments[i]);
            for (let j: number = 0; j < musicSheet.Instruments[i].Staves.length; j++) {
                const lastStaffEntry: SourceStaffEntry = this.getLastSourceStaffEntryForInstrument(inSourceMeasureInstrumentIndex + j);
                if (lastStaffEntry !== undefined && lastStaffEntry.Timestamp) {
                    // Grace notes written alone after everything else (after a forward to the barline: small notes going into the
                    //   next measure) take no time: the measure was longer by their written length, and all that follows late.
                    const onlyGraceNotes: boolean = lastStaffEntry.Timestamp.RealValue > 0 && lastStaffEntry.VoiceEntries.length > 0 &&
                        lastStaffEntry.VoiceEntries.every(voiceEntry => voiceEntry.IsGrace);
                    const lastStaffEntryDuration: Fraction = onlyGraceNotes ? new Fraction(0, 1) : lastStaffEntry.calculateMaxNoteLength(false);
                    // untilEndOfTie = false: don't set measure duration until end of tie, which could be in next measure!
                    if (instrumentDuration.lt(Fraction.plus(lastStaffEntry.Timestamp, lastStaffEntryDuration))) {
                        instrumentDuration = Fraction.plus(lastStaffEntry.Timestamp, lastStaffEntryDuration);
                    }
                }
            }
            if (instrumentDuration.lt(instrumentMaxTieNoteFractions[i])) {
                instrumentDuration = instrumentMaxTieNoteFractions[i];
            }
            instrumentsDurations.push(instrumentDuration);
        }
        return instrumentsDurations;
    }

    public getEntriesPerStaff(staffIndex: number): SourceStaffEntry[] {
        const sourceStaffEntries: SourceStaffEntry[] = [];
        for (const container of this.VerticalSourceStaffEntryContainers) {
            const sse: SourceStaffEntry = container.StaffEntries[staffIndex];
            if (sse) {
                sourceStaffEntries.push(sse);
            }
        }
        return sourceStaffEntries;
    }

    /**
     *
     * @returns {boolean} true iff some measure begin instructions have been found for at least one staff
     */
    public hasBeginInstructions(): boolean {
        for (let staffIndex: number = 0, len: number = this.FirstInstructionsStaffEntries.length; staffIndex < len; staffIndex++) {
            const beginInstructionsStaffEntry: SourceStaffEntry = this.FirstInstructionsStaffEntries[staffIndex];
            if (beginInstructionsStaffEntry !== undefined && beginInstructionsStaffEntry.Instructions.length > 0) {
                return true;
            }
        }
        return false;
    }

    public beginsWithRepetition(): boolean {
        return this.beginsWithLineRepetition() || this.beginsWithWordRepetition();
    }

    /** Whether the measure begins with a thick and a thin line without the dots of a repeat. */
    public beginsWithHeavyBarline(): boolean {
        return this.beginningBarStyleEnum === SystemLinesEnum.BoldThin && !this.beginsWithLineRepetition();
    }

    public beginsWithLineRepetition(): boolean {
        for (let idx: number = 0, len: number = this.FirstRepetitionInstructions.length; idx < len; ++idx) {
            const instr: RepetitionInstruction = this.FirstRepetitionInstructions[idx];
            if (instr.Implicit && instr.type === RepetitionInstructionEnum.StartLine) {
                continue; // (<sound forward-repeat="yes">: played, but there's no barline for it)
            }
            if (instr.type === RepetitionInstructionEnum.StartLine) {
                // Skip virtual "overall repetition" StartLine markers (FromWords=true) that are created by RepetitionCalculator
                //   for cursor/playback purposes - these should not force a visible repeat barline.
                //   It just creates a virtual repetition, which basically means the whole piece is a repetition, repeated 0 times.
                if (instr.parentRepetition !== undefined && instr.parentRepetition.FromWords) {
                    continue;
                }
                return true;
            }
            if (instr.parentRepetition !== undefined && instr === instr.parentRepetition.startMarker && !instr.parentRepetition.FromWords
                && instr.type !== RepetitionInstructionEnum.None) {
                return true;
            }
        }
        return false;
    }

    /**
     * Check if this measure is a Repetition Ending.
     * @returns {boolean}
     */
    public endsWithLineRepetition(): boolean {
        for (let idx: number = 0, len: number = this.LastRepetitionInstructions.length; idx < len; ++idx) {
            const instruction: RepetitionInstruction = this.LastRepetitionInstructions[idx];
            if (instruction.Implicit) {
                // e.g. the backward jump closing a forward repeat at the end of the piece: played, but there's no barline for it
                continue;
            }
            if (instruction.type === RepetitionInstructionEnum.BackJumpLine) {
                return true;
            }

            const rep: Repetition = instruction.parentRepetition;
            if (!rep) {
                continue;
            }
            if (rep.FromWords) {
                continue;
            }
            for (let idx2: number = 0, len2: number = rep.BackwardJumpInstructions.length; idx2 < len2; ++idx2) {
                const backJumpInstruction: RepetitionInstruction = rep.BackwardJumpInstructions[idx2];
                if (instruction === backJumpInstruction) {
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * Check if a Repetition starts at the next Measure.
     * @returns {boolean}
     */
    public beginsWithWordRepetition(): boolean {
        for (let idx: number = 0, len: number = this.FirstRepetitionInstructions.length; idx < len; ++idx) {
            const instruction: RepetitionInstruction = this.FirstRepetitionInstructions[idx];
            if (instruction.parentRepetition !== undefined &&
                instruction === instruction.parentRepetition.startMarker && instruction.parentRepetition.FromWords) {
                return true;
            }
        }
        return false;
    }

    /**
     * Check if this Measure ends a Repetition.
     * @returns {boolean}
     */
    public endsWithWordRepetition(): boolean {
        for (let idx: number = 0, len: number = this.LastRepetitionInstructions.length; idx < len; ++idx) {
            const instruction: RepetitionInstruction = this.LastRepetitionInstructions[idx];
            const rep: Repetition = instruction.parentRepetition;
            if (!rep) {
                continue;
            }
            if (!rep.FromWords) {
                continue;
            }
            for (let idx2: number = 0, len2: number = rep.BackwardJumpInstructions.length; idx2 < len2; ++idx2) {
                const backJumpInstruction: RepetitionInstruction = rep.BackwardJumpInstructions[idx2];
                if (instruction === backJumpInstruction) {
                    return true;
                }
            }
            if (instruction === rep.forwardJumpInstruction) {
                return true;
            }
        }
        return false;
    }

    public beginsRepetitionEnding(): boolean {
        for (const instruction of this.FirstRepetitionInstructions) {
            if (instruction.type === RepetitionInstructionEnum.Ending &&
                instruction.alignment === AlignmentType.Begin) {
                return true;
            }
        }
        return false;
    }

    public endsRepetitionEnding(): boolean {
        for (const instruction of this.LastRepetitionInstructions) {
            if (instruction.type === RepetitionInstructionEnum.Ending &&
                instruction.alignment === AlignmentType.End) {
                return true;
            }
        }
        return false;
    }

    public getKeyInstruction(staffIndex: number): KeyInstruction {
        if (this.FirstInstructionsStaffEntries[staffIndex]) {
            const sourceStaffEntry: SourceStaffEntry = this.FirstInstructionsStaffEntries[staffIndex];
            for (let idx: number = 0, len: number = sourceStaffEntry.Instructions.length; idx < len; ++idx) {
                const abstractNotationInstruction: AbstractNotationInstruction = sourceStaffEntry.Instructions[idx];
                if (abstractNotationInstruction instanceof KeyInstruction) {
                    return <KeyInstruction>abstractNotationInstruction;
                }
            }
        }
        return undefined;
    }

    /** Whether a staff changes its key inside this measure and goes on with it in the next, where another staff only then
     *  gets it: the key change isn't at the barline between them (Brahms, Viola Sonata Op. 120 No. 2 II m138: the piano
     *  changes at beat 3, the resting viola at m139). */
    public changesKeyBefore(next: SourceMeasure): boolean {
        return this.verticalSourceStaffEntryContainers.some(container => container.Timestamp.RealValue > 0 &&
            container.StaffEntries.some((staffEntry, staffIndex) =>
                staffEntry?.Instructions.some(instruction => instruction instanceof KeyInstruction) && !next.getKeyInstruction(staffIndex)));
    }

    /**
     * Return the first non-null [[SourceStaffEntry]] at the given InstrumentIndex.
     * @param instrumentIndex
     * @returns {SourceStaffEntry}
     */
    private getLastSourceStaffEntryForInstrument(instrumentIndex: number, skipChordOnlyEntry: boolean = true): SourceStaffEntry {
        let entry: SourceStaffEntry;
        for (let i: number = this.verticalSourceStaffEntryContainers.length - 1; i >= 0; i--) {
            entry = this.verticalSourceStaffEntryContainers[i].StaffEntries[instrumentIndex];
            if (entry && (!skipChordOnlyEntry || entry.VoiceEntries.length > 0)) {
                return entry;
            }
        }
    }

    /** Whether the repetition instruction is a start marker that isn't drawn (see beginsWithLineRepetition()):
     *  the start of the repetition of the whole piece, which RepetitionCalculator adds for the iteration (a StartLine from words),
     *  the start of a repeat without a sign for it (an implicit StartLine),
     *  or the start of a repetition without a start line (None), e.g. at the start of a piece with a backward repeat or a D.C.
     */
    private static isUndrawnStartMarker(instruction: RepetitionInstruction): boolean {
        return instruction.type === RepetitionInstructionEnum.None ||
            instruction.type === RepetitionInstructionEnum.StartLine &&
            (instruction.Implicit || instruction.parentRepetition !== undefined && instruction.parentRepetition.FromWords);
    }

    /** Whether a visible staff has a note that is printed (not a rest) in this measure. */
    public hasPrintedNotes(): boolean {
        return this.verticalSourceStaffEntryContainers.some(container => container?.StaffEntries.some(entry =>
            entry?.ParentStaff.isVisible() && entry.VoiceEntries.some(voiceEntry =>
                voiceEntry.Notes.some(note => !note.isRest() && note.PrintObject))));
    }

    public canBeReducedToMultiRest(visibleStaves: Staff[] = []): boolean {
        // a multiple rest measure would hide the repetition instructions, except the start markers that aren't drawn anyway
        if (this.firstRepetitionInstructions.some(instruction => !SourceMeasure.isUndrawnStartMarker(instruction)) ||
            this.lastRepetitionInstructions.length > 0) {
            return false;
        }
        let allRestsOrInvisible: boolean = true;
        let visibleLyrics: boolean = false;
        let hasEntries: boolean = false;
        const hiddenStaves: Set<Staff> = new Set<Staff>();
        const stavesWithPrintedRest: Set<Staff> = new Set<Staff>();
        for (const container of this.verticalSourceStaffEntryContainers) {
            if (!container) {
                continue;
            }
            for (const staffEntry of container.StaffEntries) {
                if (!staffEntry || !staffEntry.ParentStaff.isVisible()) {
                    continue; // ignore notes in invisible instruments (instruments not shown)
                }
                hasEntries = true;
                if (staffEntry.ChordContainers.length > 0) {
                    return false;
                }
                if (staffEntry.Instructions.some(instruction => instruction instanceof KeyInstruction)) {
                    return false;
                }
                if (staffEntry.ParentStaff.hasLyrics) {
                    visibleLyrics = true;
                }
                if (this.isStaffHidden(staffEntry.ParentStaff.idInMusicSheet)) {
                    hiddenStaves.add(staffEntry.ParentStaff);
                }
                for (const voiceEntry of staffEntry.VoiceEntries) {
                    // ignore the notes of a hidden voice that is left out of the layout, as if it weren't there
                    //   (see Voice.isHiddenInShownInstrument() and EngravingRules.HiddenVoicesKeepLayout)
                    if (!this.rules?.HiddenVoicesKeepLayout && voiceEntry.ParentVoice.isHiddenInShownInstrument()) {
                        continue;
                    }
                    // a multiple rest measure would hide a fermata on a rest (a pause bar)
                    if (voiceEntry.Articulations.some((articulation: Articulation): boolean =>
                        articulation.articulationEnum === ArticulationEnum.fermata || articulation.articulationEnum === ArticulationEnum.invertedfermata)) {
                        return false;
                    }
                    for (const note of voiceEntry.Notes) {
                        if (!note.isRest()) {
                            allRestsOrInvisible = false;
                            break;
                        }
                        if (note.PrintObject) {
                            stavesWithPrintedRest.add(staffEntry.ParentStaff);
                        }
                    }
                    if (!allRestsOrInvisible) {
                        break;
                    }
                }
            }
        }
        // A staff the XML hides (<staff-details print-object="no">, HiddenStaffIndices) with only hidden rests
        //   (print-object="no") stays an empty measure, not part of a multirest that would show it (Verdi, L'esule Canto
        //   m1-14; Schumann, In der Fremde Canto m26-28: the voice's staff left out of the print). Hidden rests of a staff
        //   that isn't hidden still go into a multirest, as does a hidden rest filling another voice beside a printed one.
        for (const staff of hiddenStaves) {
            if (!stavesWithPrintedRest.has(staff)) {
                return false;
            }
        }
        if (!allRestsOrInvisible || visibleLyrics || this.hasMoodExpressions || this.tempoExpressions.length > 0) {
            return false;
        }
        // check for StaffLinkedExpressions (e.g. MultiExpression, StaffText) (per staff)
        for (const multiExpressions of this.staffLinkedExpressions) {
            if (multiExpressions.length > 0) {
                return false;
            }
        }
        // a clef change at the end (for the next measure) is no reason against it: the multiple rest measure then ends
        //   with this measure and draws the clef at its end (see MusicSheetCalculator.prepareGraphicalMusicSheet())
        // A measure with nothing in it but <forward>s has no rest written: its staff is left blank in the print (Telemann,
        //   Viola Concerto TWV 51:G9 III, second violin m5-10, viola m6-10, blank in the score of Graupner's copy). It stays
        //   an empty measure, as in the full score: a multiple rest measure would say that the part rests there.
        // Where the XML hides the staff itself (<staff-details print-object="no">), nothing is left blank: the part is left
        //   out of the score's systems while it rests, and shown alone it gets its multiple rest measures (Tchaikovsky,
        //   Violin Concerto III, cellos and basses; Strauss, Horn Concerto No. 2, second horn, 338 measures).
        if (!hasEntries) {
            return this.Duration?.RealValue > 0 && visibleStaves.length > 0 &&
                visibleStaves.every(staff => this.isStaffHidden(staff.idInMusicSheet));
        }
        // don't auto-rest pickup measures that aren't whole measure rests
        return this.Duration?.RealValue === this.ActiveTimeSignature?.RealValue;
        // if adding further checks, replace the above line with this:
        // if (this.Duration?.RealValue !== this.ActiveTimeSignature?.RealValue) {
        //     return false;
        // }
        // // TODO further checks?
        // return true;
    }
}
