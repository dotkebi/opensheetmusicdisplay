import { OtherTechnical } from "../VoiceData/OtherTechnical";
import { CrossStaffBeam } from "./VexFlow/CrossStaffBeam";
import { CrossStaffChord } from "./VexFlow/CrossStaffChord";
import { FingeringSignGlyph, VexFlowBowGlyph } from "./VexFlow/VexFlowBowGlyph";
import { VexFlowHarmonicGlyph } from "./VexFlow/VexFlowHarmonicGlyph";
import { VexFlowThumbPositionGlyph } from "./VexFlow/VexFlowThumbPositionGlyph";
import { ClearanceBox, CrossStaffExpressionClearance } from "./VexFlow/CrossStaffExpressionClearance";
import { GraphicalStaffEntry } from "./GraphicalStaffEntry";
import { StaffLine } from "./StaffLine";
import { GraphicalMusicSheet } from "./GraphicalMusicSheet";
import { EngravingRules } from "./EngravingRules";
import { Tie } from "../VoiceData/Tie";
import { Fraction } from "../../Common/DataObjects/Fraction";
import { Note } from "../VoiceData/Note";
import { MusicSheet } from "../MusicSheet";
import { GraphicalMeasure } from "./GraphicalMeasure";
import {ClefInstruction, ClefEnum} from "../VoiceData/Instructions/ClefInstruction";
import { LyricWord } from "../VoiceData/Lyrics/LyricsWord";
import { SourceMeasure } from "../VoiceData/SourceMeasure";
import { GraphicalMusicPage } from "./GraphicalMusicPage";
import { GraphicalNote } from "./GraphicalNote";
import { Beam } from "../VoiceData/Beam";
import { OctaveEnum } from "../VoiceData/Expressions/ContinuousExpressions/OctaveShift";
import { ArticulationEnum, VoiceEntry, StemDirectionType } from "../VoiceData/VoiceEntry";
import { OrnamentContainer } from "../VoiceData/OrnamentContainer";
import { Articulation } from "../VoiceData/Articulation";
import { Tuplet } from "../VoiceData/Tuplet";
import { MusicSystem } from "./MusicSystem";
import { GraphicalTie } from "./GraphicalTie";
import { RepetitionInstruction, RepetitionInstructionEnum, AlignmentType } from "../VoiceData/Instructions/RepetitionInstruction";
import { MultiExpression, MultiExpressionEntry } from "../VoiceData/Expressions/MultiExpression";
import { UnknownExpression } from "../VoiceData/Expressions/UnknownExpression";
import { StaffEntryLink } from "../VoiceData/StaffEntryLink";
import { MusicSystemBuilder } from "./MusicSystemBuilder";
import { SystemLinesEnum } from "./SystemLinesEnum";
import { MultiTempoExpression } from "../VoiceData/Expressions/MultiTempoExpression";
import { Repetition } from "../MusicSource/Repetition";
import { PointF2D } from "../../Common/DataObjects/PointF2D";
import { TextRun } from "../../Common/DataObjects/TextRun";
import { SourceStaffEntry } from "../VoiceData/SourceStaffEntry";
import { BoundingBox } from "./BoundingBox";
import { GraphicalSlur } from "./GraphicalSlur";
import { Instrument } from "../Instrument";
import { GraphicalLabel } from "./GraphicalLabel";
import { TextAlignmentEnum } from "../../Common/Enums/TextAlignment";
import { VerticalGraphicalStaffEntryContainer } from "./VerticalGraphicalStaffEntryContainer";
import { KeyInstruction } from "../VoiceData/Instructions/KeyInstruction";
import { RhythmInstruction } from "../VoiceData/Instructions/RhythmInstruction";
import { AbstractNotationInstruction } from "../VoiceData/Instructions/AbstractNotationInstruction";
import { TechnicalInstruction, TechnicalInstructionType } from "../VoiceData/Instructions/TechnicalInstruction";
import { Pitch } from "../../Common/DataObjects/Pitch";
import { LinkedVoice } from "../VoiceData/LinkedVoice";
import { ColDirEnum } from "./BoundingBox";
import { ITransposeCalculator } from "../Interfaces/ITransposeCalculator";
import { OctaveShiftParams } from "./OctaveShiftParams";
import { AccidentalCalculator } from "./AccidentalCalculator";
import { LyricRows } from "./LyricRows";
import { MidiInstrument } from "../VoiceData/Instructions/ClefInstruction";
import { Staff } from "../VoiceData/Staff";
import { OctaveShift } from "../VoiceData/Expressions/ContinuousExpressions/OctaveShift";
import { NoteHeadShape } from "../VoiceData/Notehead";
import { log } from "../../Common/Logging";
import { GraphicalLyricEntry } from "./GraphicalLyricEntry";
import { GraphicalLyricWord } from "./GraphicalLyricWord";
import { placeVerseCues, verseCueWords } from "./VerseCue";
import { GraphicalLine } from "./GraphicalLine";
import { GraphicalExpressionDashes } from "./GraphicalExpressionDashes";
import { Label } from "../Label";
import { GraphicalVoiceEntry } from "./GraphicalVoiceEntry";
import { VerticalSourceStaffEntryContainer } from "../VoiceData/VerticalSourceStaffEntryContainer";
import { SkyBottomLineCalculator } from "./SkyBottomLineCalculator";
import { AbstractExpression, PlacementEnum } from "../VoiceData/Expressions/AbstractExpression";
import { AbstractGraphicalInstruction } from "./AbstractGraphicalInstruction";
import { GraphicalInstantaneousTempoExpression } from "./GraphicalInstantaneousTempoExpression";
import { InstantaneousTempoExpression, MetronomeNote, MetronomeNoteGroup, TempoType } from "../VoiceData/Expressions/InstantaneousTempoExpression";
import { ContinuousTempoExpression } from "../VoiceData/Expressions/ContinuousExpressions/ContinuousTempoExpression";
import { FontStyles } from "../../Common/Enums/FontStyles";
import { AbstractTempoExpression } from "../VoiceData/Expressions/AbstractTempoExpression";
import { GraphicalInstantaneousDynamicExpression } from "./GraphicalInstantaneousDynamicExpression";
import { ContDynamicEnum, ContinuousDynamicExpression } from "../VoiceData/Expressions/ContinuousExpressions/ContinuousDynamicExpression";
import { InstantaneousDynamicExpression } from "../VoiceData/Expressions/InstantaneousDynamicExpression";
import { GraphicalContinuousDynamicExpression } from "./GraphicalContinuousDynamicExpression";
import { AbstractGraphicalExpression } from "./AbstractGraphicalExpression";
import { FillEmptyMeasuresWithWholeRests } from "../../OpenSheetMusicDisplay/OSMDOptions";
import { IStafflineNoteCalculator } from "../Interfaces/IStafflineNoteCalculator";
import { GraphicalUnknownExpression } from "./GraphicalUnknownExpression";
import { GraphicalChordFrameLabel } from "./GraphicalChordFrameLabel";
import { GraphicalChordSymbolContainer } from "./GraphicalChordSymbolContainer";
import { LyricsEntry } from "../VoiceData/Lyrics/LyricsEntry";
import { Voice } from "../VoiceData/Voice";
import { TabNote } from "../VoiceData/TabNote";
import { CooperativeYielder } from "../../Util/CooperativeYielder";
import { TabFretTransposer } from "./TabFretTransposer";
import { CollectionUtil } from "../../Util/CollectionUtil";

/** What the x layout of a column of measures started with, see MusicSheetCalculator.showAccidentalsAtSystemStart(). */
interface XLayoutInputs {
    measures: GraphicalMeasure[];
    /** From MusicSheetCalculator.getXLayoutState(). */
    state: any;
    /** The minimum width is multiplied by this factor. */
    widthFactor: number;
}

/**
 * Class used to do all the calculations in a MusicSheet, which in the end populates a GraphicalMusicSheet.
 */
/** A chord symbol with a fretboard diagram; movable if it isn't over a note. */
interface ChordSlot {
    chord: GraphicalChordSymbolContainer;
    staffEntry: GraphicalStaffEntry;
    width: number;
    movable: boolean;
}

/** The labels of the words drawn on one line with a metronome mark, see MusicSheetCalculator.placeTempoRow(). */
interface ITempoRow {
    labels: Map<AbstractTempoExpression, GraphicalLabel>;
}

export abstract class MusicSheetCalculator {
    /** Wall-clock breakdown from the latest successful async layout. The
     *  values include cooperative yields and are intended for opt-in profile
     *  diagnostics, not analytics payloads. */
    public lastAsyncCalculateTimings?: {
        totalMs: number;
        preXLayoutMs: number;
        xLayoutMs: number;
        musicSystemsMs: number;
        absolutePositionsMs: number;
    };
    public lastAsyncMusicSystemsTimings?: {
        totalMs: number;
        preSkylineMs: number;
        skylineMs: number;
        postSkylineMs: number;
    };
    /** Tracks the pitches on each percussion staff, to put them on one line if there are few of them (PercussionOneLineCutoff). */
    protected stafflineNoteCalculator: IStafflineNoteCalculator;

    protected staffEntriesWithGraphicalTies: GraphicalStaffEntry[] = [];
    protected staffEntriesWithOrnaments: GraphicalStaffEntry[] = [];
    protected staffEntriesWithChordSymbols: GraphicalStaffEntry[] = [];
    protected staffLinesWithLyricWords: StaffLine[] = [];
    /** The first syllable of every numbered verse of each instrument that sings more than one verse:
     * a verse number label ("2.") is drawn at its left. Found in the source model, so the answer does not depend on the layout pass. */
    private lyricVerseNumberFirstEntries: Set<LyricsEntry> = new Set<LyricsEntry>();
    /** "1. ", "2)", a bare "1" or "3 In": the number is already in the text. */
    private static readonly embeddedVerseNumberPrefix: RegExp = /^\s*\d+(?:[.)]|\s|$)/;
    private static readonly integerVerseNumber: RegExp = /^\d+$/;

    protected graphicalLyricWords: GraphicalLyricWord[] = [];

    protected graphicalMusicSheet: GraphicalMusicSheet;
    protected rules: EngravingRules;
    protected musicSystems: MusicSystem[];
    /** The expressions with an instantaneous dynamic written inside a wedge of their staff and side, in its first or second
     *  half (see dynamicsInsideWedges()): AlignmentManager leaves them out (GraphicalInstantaneousDynamicExpression.InsideWedge). */
    protected dynamicsWithinWedges: Set<MultiExpression> = new Set<MultiExpression>();
    /** Dashed lines after expression texts, collected while the texts are placed (see calculateExpressionDashes()). */
    private pendingExpressionDashes: {
        expression: AbstractExpression; textBox: BoundingBox; color: string; placement: PlacementEnum;
        staffLine: StaffLine; staffIndex: number; measureIndex: number;
    }[] = [];
    /** Sky- and bottomline of each staffline before expressions are placed. */
    private skyBottomLinesBeforeExpressions: Map<StaffLine, [number[], number[]]>;
    /** Lazy rendering: cache of computed sky/bottom lines, keyed per staff line by its system's
     *  measure range + staff index. A growing-prefix batch re-runs the (expensive) skyline pass over the
     *  whole prefix; this lets stable interior systems reuse the lines computed in an earlier batch instead
     *  of re-measuring them. Only used when EngravingRules.LazyConsistentGraphic; cleared per lazy session. */
    protected skyBottomLineCache: Map<string, { sky: number[], bottom: number[] }> = new Map();
    /** The first and the last measure to draw (source measure indices, limited to the sheet) when the multiple rest measures were
     *  made, which begin and end with them, see prepareGraphicalMusicSheet() and multiRestsFitDrawRange(). */
    private multiRestsDrawRange: [number, number] = [0, 0];
    /** Whether a multiple rest measure was divided where the draw range of multiRestsDrawRange begins or ends. */
    private multiRestDividedAtDrawRange: boolean = false;

    private abstractNotImplementedErrorMessage: string = "abstract, not implemented";

    protected get leadSheet(): boolean {
        return this.graphicalMusicSheet.LeadSheet;
    }

    protected static setMeasuresMinStaffEntriesWidth(measures: GraphicalMeasure[], minimumStaffEntriesWidth: number): void {
        for (let idx: number = 0, len: number = measures.length; idx < len; ++idx) {
            const measure: GraphicalMeasure = measures[idx];
            if (measure) {
                measure.minimumStaffEntriesWidth = minimumStaffEntriesWidth;
            }
        }
    }

    public initialize(graphicalMusicSheet: GraphicalMusicSheet): void {
        this.graphicalMusicSheet = graphicalMusicSheet;
        this.rules = graphicalMusicSheet.ParentMusicSheet.Rules;
        this.rules.clearMusicSheetObjects();
        this.prepareGraphicalMusicSheet();
        //this.calculate();
    }

    /**
     * Build the 2D [[GraphicalMeasure]] list needed for the [[MusicSheetCalculator]].
     * Internally it creates [[GraphicalMeasure]]s, [[GraphicalStaffEntry]]'s and [[GraphicalNote]]s.
     */
    public prepareGraphicalMusicSheet(): void {
        // Clear the stored system images dict - all systems have to be redrawn.
        // Not necessary now. TODO Check
        // this.graphicalMusicSheet.SystemImages.length = 0;
        const musicSheet: MusicSheet = this.graphicalMusicSheet.ParentMusicSheet;

        this.staffEntriesWithGraphicalTies = [];
        this.staffEntriesWithOrnaments = [];
        this.staffEntriesWithChordSymbols = [];
        this.staffLinesWithLyricWords = [];
        // this.staffLinesWithGraphicalExpressions = [];

        this.graphicalMusicSheet.Initialize();
        // the notes' pitches are transposed when their graphical notes are created (checkNoteForAccidental()), the tablature frets here
        TabFretTransposer.transposeFrets(musicSheet, this.rules.TransposeCalculator !== undefined,
            this.rules.TabTransposeMaxFret);
        const measureList: GraphicalMeasure[][] = this.graphicalMusicSheet.MeasureList;

        // one AccidentalCalculator for each Staff (regardless of Instrument)
        const accidentalCalculators: AccidentalCalculator[] = this.createAccidentalCalculators();

        // List of Active ClefInstructions
        const activeClefs: ClefInstruction[] = this.graphicalMusicSheet.initializeActiveClefs();

        // LyricWord - GraphicalLyricWord Lists
        const lyricWords: LyricWord[] = [];

        const completeNumberOfStaves: number = musicSheet.getCompleteNumberOfStaves();

        // Octave Shifts List
        const openOctaveShifts: OctaveShiftParams[] = [];

        // TieList - timestampsArray
        for (let i: number = 0; i < completeNumberOfStaves; i++) {
            openOctaveShifts.push(undefined);
        }

        // Start without wanted stem directions, like the first calculation after loading: calculateStemDirectionFromVoices()
        //   leaves the direction unset where it forces none (pitch-based stems), so updateGraphic() kept the previous
        //   calculation's there, e.g. the stems down of a secondary voice alone in its measure after
        //   AutoStemSecondaryVoicesWhenAloneInMeasure was turned on, or the MusicXML's stems after SetWantedStemDirectionByXml
        //   was turned off.
        for (const sourceMeasure of musicSheet.SourceMeasures) {
            for (const container of sourceMeasure.VerticalSourceStaffEntryContainers) {
                for (const staffEntry of container.StaffEntries) {
                    for (const voiceEntry of staffEntry?.VoiceEntries ?? []) {
                        voiceEntry.WantedStemDirection = StemDirectionType.Undefined;
                        CrossStaffChord.placeSlurs(voiceEntry);
                    }
                }
            }
        }

        // Start from the multiple rest measures given in the MusicXML: the source measures still have the ones of the previous
        //   calculation when updateGraphic() follows e.g. a change of RenderMultipleRestMeasures or of an instrument's visibility.
        for (const sourceMeasure of musicSheet.SourceMeasures) {
            sourceMeasure.multiRestEnd = undefined;
            sourceMeasure.multipleRestMeasures = sourceMeasure.multipleRestMeasuresXml;
            sourceMeasure.isReducedToMultiRest = false;
            sourceMeasure.multipleRestMeasureNumber = 0;
        }
        // A staff becomes a tablature staff at its first measure with a TAB clef (see createGraphicalMeasure()): start from
        //   the clefs again. With the previous calculation's Staff.isTab, all measures of the staff became tablature
        //   measures, also the ones before the TAB clef.
        for (const staff of musicSheet.Staves) {
            staff.isTab = false;
        }
        // The multiple rest measures begin with the first measure to draw and end with the last one (EngravingRules.MinMeasureToDrawIndex
        //   and MaxMeasureToDrawIndex, e.g. from drawFromMeasureNumber): the layout begins with the first one, and the measures inside a
        //   multiple rest measure have no graphical measures, so nothing was drawn when the draw range began inside one, and one going on
        //   after the last measure to draw showed measures that aren't drawn. See also multiRestsFitDrawRange().
        //   A first measure beyond the sheet is its last one, as in calculateMusicSystems().
        const lastSheetMeasureIndex: number = musicSheet.SourceMeasures.length - 1;
        this.multiRestsDrawRange = [Math.min(this.rules.MinMeasureToDrawIndex, lastSheetMeasureIndex),
            Math.min(this.rules.MaxMeasureToDrawIndex, lastSheetMeasureIndex)];
        this.multiRestDividedAtDrawRange = false;
        /** The measures before which a multiple rest measure ends because of the draw range. */
        const drawRangeBoundaries: number[] = [this.multiRestsDrawRange[0], this.multiRestsDrawRange[1] + 1];

        // go through all SourceMeasures (taking into account normal SourceMusicParts and Repetitions)
        for (let idx: number = 0, len: number = musicSheet.SourceMeasures.length; idx < len; ++idx) {
            const sourceMeasure: SourceMeasure = musicSheet.SourceMeasures[idx];
            if (sourceMeasure.multipleRestMeasures > 1 && this.rules.RenderMultipleRestMeasures) {
                this.divideMultiRestAtNotes(idx);
                this.divideMultiRestAtDrawRange(idx, drawRangeBoundaries);
            }
            const graphicalMeasures: GraphicalMeasure[] = this.createGraphicalMeasuresForSourceMeasure(
                sourceMeasure,
                accidentalCalculators,
                lyricWords,
                openOctaveShifts,
                activeClefs
            );
            measureList.push(graphicalMeasures);
            if (sourceMeasure.multipleRestMeasures > 0 && this.rules.RenderMultipleRestMeasures) {
                // multiRest given in XML, skip the next measures included
                sourceMeasure.isReducedToMultiRest = true;
                sourceMeasure.multipleRestMeasureNumber = 1;
                const measuresToSkip: number = sourceMeasure.multipleRestMeasures - 1;
                // console.log(`skipping ${measuresToSkip} measures for measure #${sourceMeasure.MeasureNumber}.`);
                idx += measuresToSkip;
                for (let idx2: number = 1; idx2 <= measuresToSkip; idx2++) {
                    const nextMeasureIndex: number = musicSheet.SourceMeasures.indexOf(sourceMeasure) + idx2;
                    // note that if there are pickup measures in the sheet, the measure index is not MeasureNumber - 1.
                    //   (if first measure in the sheet is a pickup measure, its index and measure number will be 0)
                    if (nextMeasureIndex >= musicSheet.SourceMeasures.length) {
                        break; // shouldn't happen, but for safety.
                    }
                    const nextSourceMeasure: SourceMeasure = musicSheet.SourceMeasures[nextMeasureIndex];
                    // TODO handle the case that a measure after the first multiple rest measure can't be reduced
                    sourceMeasure.multiRestEnd = nextSourceMeasure;
                    nextSourceMeasure.multipleRestMeasureNumber = idx2 + 1;
                    nextSourceMeasure.isReducedToMultiRest = true;
                    MusicSheetCalculator.updateActiveClefsOfMultiRestMeasure(nextSourceMeasure, activeClefs);
                    measureList.push([undefined]);
                    // TODO we could push an object here or push nothing entirely,
                    //   but then the index doesn't correspond to measure numbers anymore.
                    // the measure gets no graphical measures, but a clef change at its end applies to the measures after it
                    for (let staffIndex: number = 0; staffIndex < nextSourceMeasure.CompleteNumberOfStaves; staffIndex++) {
                        this.updateActiveClefAtMeasureEnd(nextSourceMeasure, staffIndex, activeClefs);
                    }
                }
            }
        }

        if (this.rules.AutoGenerateMultipleRestMeasuresFromRestMeasures && this.rules.RenderMultipleRestMeasures) {
            //track number of multirests
            let beginMultiRestMeasure: SourceMeasure = undefined;
            let multiRestCount: number = 0;
            const visibleStaves: Staff[] = musicSheet.Staves.filter(staff => staff.isVisible());
            //go through all source measures again. Need to calc auto-multi-rests
            for (let idx: number = 0, len: number = musicSheet.SourceMeasures.length; idx < len; ++idx) {
                const sourceMeasure: SourceMeasure = musicSheet.SourceMeasures[idx];
                // console.log(sourceMeasure.MeasureNumber + " can be reduced: " + sourceMeasure.canBeReducedToMultiRest());
                // (a staff hidden here, e.g. of an ossia elsewhere, is none of the part)
                const grandStaff: boolean = musicSheet.Instruments.length === 1 &&
                    musicSheet.Staves.filter(staff => !sourceMeasure.isStaffHidden(staff.idInMusicSheet)).length > 1;
                // Keep individual whole-bar rests on a grand staff, but let the normal rule group repeated beats.
                const canBeReduced: boolean = !sourceMeasure.isReducedToMultiRest &&
                    !(grandStaff && sourceMeasure.VerticalSourceStaffEntryContainers.length === 1) &&
                    sourceMeasure.canBeReducedToMultiRest(visibleStaves);
                const drawRangeBoundary: boolean = drawRangeBoundaries.includes(idx);
                if (multiRestCount > 0 && canBeReduced && drawRangeBoundary) {
                    // (also when the sequence ends here for another reason: then multiRestsFitDrawRange() makes them again needlessly)
                    this.multiRestDividedAtDrawRange = true;
                }
                if (multiRestCount > 0 && (!canBeReduced || drawRangeBoundary ||
                    this.multiRestSequenceEndsBefore(sourceMeasure, musicSheet.SourceMeasures[idx - 1]))) {
                    if (multiRestCount > 1) { //Actual multirest sequence just happened. Process
                        beginMultiRestMeasure.multipleRestMeasures = multiRestCount;
                        //regen graphical measures for this source measure
                        const graphicalMeasures: GraphicalMeasure[] = this.createGraphicalMeasuresForSourceMeasure(
                            beginMultiRestMeasure,
                            accidentalCalculators,
                            lyricWords,
                            openOctaveShifts,
                            activeClefs
                        );
                        measureList[beginMultiRestMeasure.measureListIndex] = graphicalMeasures;
                    } //else had a potential multirest sequence, but didn't pan out. only one measure was rests
                    multiRestCount = 0;
                    beginMultiRestMeasure = undefined;
                }
                if (canBeReduced) {
                    //we've already been initialized, we are in the midst of a multirest sequence
                    if (multiRestCount > 0) {
                        beginMultiRestMeasure.isReducedToMultiRest = true;
                        beginMultiRestMeasure.multipleRestMeasureNumber = 1;
                        multiRestCount++;
                        sourceMeasure.multipleRestMeasureNumber = multiRestCount;
                        sourceMeasure.isReducedToMultiRest = true;
                        //clear out these measures. We know now that we are in multirest mode
                        for (let idx2: number = 0; idx2 < measureList[idx].length; idx2++) {
                            measureList[idx][idx2] = undefined;
                        }
                    } else { //else this is the (potential) beginning
                        beginMultiRestMeasure = sourceMeasure;
                        multiRestCount = 1;
                    }
                }
            }
            //If we reached the end of the sheet and have pending multirest measure, process
            if (multiRestCount > 1) {
                beginMultiRestMeasure.multipleRestMeasures = multiRestCount;
                beginMultiRestMeasure.isReducedToMultiRest = true;
                //regen graphical measures for this source measure
                const graphicalMeasures: GraphicalMeasure[] = this.createGraphicalMeasuresForSourceMeasure(
                    beginMultiRestMeasure,
                    accidentalCalculators,
                    lyricWords,
                    openOctaveShifts,
                    activeClefs
                );
                measureList[beginMultiRestMeasure.measureListIndex] = graphicalMeasures;
                multiRestCount = 0;
                beginMultiRestMeasure = undefined;
            }
        }

        const staffIsPercussionArray: Array<boolean> =
                        activeClefs.map(clef => (clef.ClefType === ClefEnum.percussion));

        this.handleStaffEntries(staffIsPercussionArray);
        this.calculateVerticalContainersList();
        this.setIndicesToVerticalGraphicalContainers();
    }

    /** Whether the measure ends with a clef change (for the next measure, see InstrumentReader) in a staff that is shown. */
    private endsWithClefChangeInVisibleStaff(sourceMeasure: SourceMeasure): boolean {
        const musicSheet: MusicSheet = this.graphicalMusicSheet.ParentMusicSheet;
        return sourceMeasure.LastInstructionsStaffEntries.some((staffEntry: SourceStaffEntry, staffIndex: number): boolean =>
            staffEntry?.Instructions.some((instruction: AbstractNotationInstruction): boolean => instruction instanceof ClefInstruction) &&
            musicSheet.getStaffFromIndex(staffIndex).isVisible());
    }

    /**
     * Whether a sequence of rest measures that becomes a multiple rest measure (AutoGenerateMultipleRestMeasuresFromRestMeasures)
     * ends before the given rest measure, which can begin the next sequence.
     * A multiple rest measure only shows what its first measure begins with, and the barline and clef change its last measure
     * ends with (see MusicSystemBuilder.getEndInstructionsStaffEntry()),
     * so the sequence ends before a key change or a time signature, a rehearsal mark, and a system or page break from the XML
     * that the layout follows, or other hidden staves (see MusicSheet.hiddenStavesChangeBefore(), MusicSystemBuilder.buildMusicSystems()),
     * and after a double, final or heavy-heavy barline (the other barline styles are drawn like a regular one,
     * see VexFlowMeasure.addMeasureLine()) and after a clef change, which is drawn before the barline.
     * @param previousMeasure the last measure of the sequence
     */
    private multiRestSequenceEndsBefore(sourceMeasure: SourceMeasure, previousMeasure: SourceMeasure): boolean {
        const barline: SystemLinesEnum = previousMeasure.endingBarStyleEnum;
        return sourceMeasure.hasBeginInstructions() || sourceMeasure.rehearsalExpression !== undefined ||
            this.rules.NewSystemAtXMLNewSystemAttribute && sourceMeasure.printNewSystemXml ||
            (this.rules.NewPageAtXMLNewPageAttribute || this.rules.NewSystemAtXMLNewPageAttribute) && sourceMeasure.printNewPageXml ||
            !this.rules.RenderSingleHorizontalStaffline &&
                this.graphicalMusicSheet.ParentMusicSheet.hiddenStavesChangeBefore(sourceMeasure) ||
            barline === SystemLinesEnum.DoubleThin || barline === SystemLinesEnum.ThinBold || barline === SystemLinesEnum.DoubleBold ||
            this.endsWithClefChangeInVisibleStaff(previousMeasure);
    }

    /**
     * Divides the multiple rest measure of the MusicXML (`<multiple-rest>`) beginning with the measure where the draw range begins or ends
     * inside it (see prepareGraphicalMusicSheet()): the measure at the first boundary inside it begins the rest of it, which is divided
     * again there if needed. A part of one measure is drawn as the rest measure it is.
     * @param measureIndex the first measure of the multiple rest measure
     * @param boundaries the measures before which a multiple rest measure ends: the first measure to draw, and the one after the last one
     */
    private divideMultiRestAtDrawRange(measureIndex: number, boundaries: number[]): void {
        const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
        // the measure after its last one (a multiple rest measure of the MusicXML can be longer than the measures left)
        const endIndex: number = Math.min(measureIndex + sourceMeasures[measureIndex].multipleRestMeasures, sourceMeasures.length);
        const boundary: number = boundaries.find((index: number): boolean => measureIndex < index && index < endIndex);
        if (boundary === undefined) {
            return;
        }
        const partLength: (measures: number) => number = (measures: number): number => measures > 1 ? measures : 0;
        sourceMeasures[measureIndex].multipleRestMeasures = partLength(boundary - measureIndex);
        sourceMeasures[boundary].multipleRestMeasures = partLength(endIndex - boundary);
        this.multiRestDividedAtDrawRange = true;
    }

    /**
     * Ends the multiple rest measure of the MusicXML (`<multiple-rest>`) beginning with the measure before the first measure inside
     * it that has printed notes (the cue at the end of the twelve measures of rest: Lalo, Cello Concerto III, cello part m14-25),
     * which it hid. The measures after that one, if two or more, begin another multiple rest measure. It also ends where staves are
     * hidden or shown, which begins a new system: of 49 measures the cut version on a second staff has 7 (Wieniawski, Violin
     * Concerto No. 2 I, violin part m239). Same as osmd-dart.
     * @param measureIndex the first measure of the multiple rest measure
     */
    private divideMultiRestAtNotes(measureIndex: number): void {
        const sheet: MusicSheet = this.graphicalMusicSheet.ParentMusicSheet;
        const endIndex: number = Math.min(measureIndex + sheet.SourceMeasures[measureIndex].multipleRestMeasures, sheet.SourceMeasures.length);
        if (sheet.SourceMeasures[measureIndex].hasPrintedNotes()) {
            return; // (another part plays through it: as the MusicXML has it)
        }
        const partLength: (measures: number) => number = (measures: number): number => measures > 1 ? measures : 0;
        for (let index: number = measureIndex + 1; index < endIndex; index++) {
            if (!this.rules.RenderSingleHorizontalStaffline && sheet.hiddenStavesChangeBefore(sheet.SourceMeasures[index])) {
                sheet.SourceMeasures[measureIndex].multipleRestMeasures = partLength(index - measureIndex);
                sheet.SourceMeasures[index].multipleRestMeasures = partLength(endIndex - index);
                return;
            }
            if (sheet.SourceMeasures[index].hasPrintedNotes()) {
                sheet.SourceMeasures[measureIndex].multipleRestMeasures = partLength(index - measureIndex);
                if (index + 1 < endIndex) {
                    sheet.SourceMeasures[index + 1].multipleRestMeasures = partLength(endIndex - index - 1);
                }
                return;
            }
        }
    }

    /** The index of the first measure of the multiple rest measure that hides the measure of this index; undefined if none does. */
    protected multiRestHiding(measureIndex: number): number {
        const measure: SourceMeasure = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures[measureIndex];
        const first: number = measureIndex - (measure?.multipleRestMeasureNumber ?? 0) + 1;
        return measure?.multipleRestMeasureNumber > 1 && this.graphicalMusicSheet.MeasureList[first]?.[0] ? first : undefined;
    }

    /** The x in its staff line for tempo words of a time inside a multiple rest measure ("rit." under the second of two measures of
     *  rest: Rieding, Concertino Op.35 III, violin part m55-56): the time's share of the measure, further left where the words
     *  (textWidth) would go beyond its end. Same as osmd-dart. */
    protected xInMultiRest(multiRest: GraphicalMeasure, timestamp: Fraction, textWidth: number): number {
        const start: SourceMeasure = multiRest.parentSourceMeasure;
        const end: SourceMeasure = start.multiRestEnd ?? start;
        const duration: number = end.AbsoluteTimestamp.RealValue + end.Duration.RealValue - start.AbsoluteTimestamp.RealValue;
        const left: number = multiRest.PositionAndShape.RelativePosition.x + multiRest.beginInstructionsWidth;
        const right: number = multiRest.PositionAndShape.RelativePosition.x + multiRest.PositionAndShape.Size.width;
        const share: number = duration > 0 ? (timestamp.RealValue - start.AbsoluteTimestamp.RealValue) / duration : 0;
        return Math.max(left, Math.min(left + share * (right - left), right - textWidth));
    }

    /** The width (units) the words of a multiple rest measure need side by side above or below it (calculateMoodAndUnknownExpressions()):
     *  those written in its measures after the first one, and those at the end of the measure before it, which are drawn at its
     *  start. 0 without words in its later measures. Given to the MusicSystemBuilder. Same as osmd-dart. */
    public multiRestWordsWidth(firstMeasure: SourceMeasure): number {
        const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
        const first: number = sourceMeasures.indexOf(firstMeasure);
        const end: number = sourceMeasures.indexOf(firstMeasure.multiRestEnd);
        let width: number = 0;
        for (let staffIndex: number = 0; end > first && staffIndex < firstMeasure.StaffLinkedExpressions.length; staffIndex++) {
            const staff: Staff = this.graphicalMusicSheet.MeasureList[first]?.[staffIndex]?.ParentStaff;
            const widths: Map<PlacementEnum, number> = new Map();
            const widthsAtStart: Map<PlacementEnum, number> = new Map();
            for (let index: number = end; staff?.isVisible() && index >= first - 1; index--) {
                const before: boolean = index < first;
                for (const multiExpression of index === first ? [] : sourceMeasures[index]?.StaffLinkedExpressions[staffIndex] ?? []) {
                    if (multiExpression.MoodList.length === 0 && multiExpression.UnknownList.length === 0 ||
                        before && multiExpression.Timestamp.lt(sourceMeasures[index].Duration)) {
                        continue;
                    }
                    for (const entries of multiExpression.getEntryGroupsByPlacement().filter(group => group.length > 0)) {
                        const placement: PlacementEnum = MultiExpression.getPlacementOfEntry(entries[0]);
                        if (before && !widths.has(placement)) {
                            continue;
                        }
                        const text: string = MusicSheetCalculator.combinedWordsText(entries);
                        const [fontStyle, fontHeight] = this.wordsLabelStyle(text, entries);
                        const [left, right] = this.wordsLabelExtent(text, fontStyle, placement, fontHeight);
                        const own: Map<PlacementEnum, number> = before ? widthsAtStart : widths;
                        own.set(placement, (own.get(placement) ?? 0) + right - left + 1 + this.roomForSignAfter(multiExpression, staff));
                    }
                }
            }
            for (const [placement, later] of Array.from(widths)) {
                const atStart: number = widthsAtStart.get(placement) ?? 0;
                // above it on both sides of the number of measures in its middle
                width = Math.max(width, placement === PlacementEnum.Above ?
                    2 * Math.max(atStart, later) + 1.4 * firstMeasure.multipleRestMeasures.toString().length + 1 : atStart + later);
            }
        }
        return width;
    }

    /** The room (units) left after words of a multiple rest measure for the coda or segno sign written at their time: "=de" and
     *  the coda sign go side by side at the end of it (Wieniawski, Violin Concerto No. 2 I m59). Same as osmd-dart. */
    private roomForSignAfter(words: MultiExpression, staff: Staff): number {
        const measure: SourceMeasure = words.SourceMeasureParent;
        const signs: RepetitionInstructionEnum[] = [RepetitionInstructionEnum.Coda, RepetitionInstructionEnum.Segno];
        return measure.FirstRepetitionInstructions.concat(measure.LastRepetitionInstructions).some(instruction =>
            signs.includes(instruction.type) && !instruction.Words && instruction.SymbolPlacements.some(
                placement => placement.staff === staff && placement.timestamp.Equals(words.Timestamp))) ? 2.4 : 0;
    }

    /**
     * Whether the multiple rest measures fit the draw range from the first to the last measure to draw (source measure indices, see
     * EngravingRules.MinMeasureToDrawIndex and MaxMeasureToDrawIndex): they begin and end with the measures to draw they were made for
     * (see prepareGraphicalMusicSheet()), so they have to be made again (osmd.render() creates the graphic again) for a draw range
     * that begins or ends inside one, or after one was divided for the previous draw range.
     */
    public multiRestsFitDrawRange(firstIndex: number, lastIndex: number): boolean {
        const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
        const lastSheetMeasureIndex: number = sourceMeasures.length - 1;
        const first: number = Math.min(firstIndex, lastSheetMeasureIndex);
        const last: number = Math.min(lastIndex, lastSheetMeasureIndex);
        if (first === this.multiRestsDrawRange[0] && last === this.multiRestsDrawRange[1]) {
            return true;
        }
        /** Whether the measure is inside a multiple rest measure, after its first one. */
        const insideMultiRest: (index: number) => boolean = (index: number): boolean => sourceMeasures[index]?.multipleRestMeasureNumber > 1;
        return !this.multiRestDividedAtDrawRange && !insideMultiRest(first) && !insideMultiRest(last + 1);
    }

    /**
     * The main method for the Calculator.
     */
    public calculate(): void {
        this.musicSystems = [];

        this.clearSystemsAndMeasures();

        // delete graphicalObjects (currently: ties) that will be recalculated, newly create GraphicalObjects streching over a single StaffEntry
        this.clearRecreatedObjects();

        // this.graphicalMusicSheet.initializeActiveClefs(); // could have been changed since last render?

        this.createGraphicalTies();

        // calculate SheetLabelBoundingBoxes
        this.calculateSheetLabelBoundingBoxes();
        this.calculateXLayout(this.graphicalMusicSheet, this.maxInstrNameLabelLength());

        // create List<MusicPage>
        this.graphicalMusicSheet.MusicPages.length = 0;

        // create new MusicSystems and StaffLines (as many as necessary) and populate them with Measures from measureList
        this.calculateMusicSystems();

        // Add some white space at the end of the piece:
        //this.graphicalMusicSheet.MusicPages[0].PositionAndShape.BorderMarginBottom += 9;

        // transform Relative to Absolute Positions
        //This is called for each measure in calculate music systems (calculateLines -> calculateSkyBottomLines)
        GraphicalMusicSheet.transformRelativeToAbsolutePosition(this.graphicalMusicSheet);
    }

    /**
     * Loading-path async mirror of {@link calculate}: identical layout output, but yields to the event
     * loop between hot steps (xLayout measure columns, skyline cells) so a large orchestral score doesn't
     * block the main thread on the first render. Progress bands mirror the measured cost split of
     * calculate(): pre-steps ~0.02, xLayout ~0.02..0.20, musicSystems ~0.20..0.99, absolute ~0.01.
     * @param yielder cooperative yielder (setTimeout(0) based) shared across the whole render.
     * @param onProgress optional monotonic 0.0..1.0 progress callback.
     */
    public async calculateAsync(yielder: CooperativeYielder, onProgress?: (progress: number) => void): Promise<void> {
        this.lastAsyncCalculateTimings = undefined;
        const calculateStartedAt: number = performance.now();
        const xLayoutStart: number = 0.02;
        const xLayoutEnd: number = 0.20;
        const musicSystemsEnd: number = 0.99;

        this.musicSystems = [];

        this.clearSystemsAndMeasures();
        if (yielder.needsYield) { await yielder.yieldNow(); }

        this.clearRecreatedObjects();
        if (yielder.needsYield) { await yielder.yieldNow(); }

        this.createGraphicalTies();
        if (yielder.needsYield) { await yielder.yieldNow(); }

        this.calculateSheetLabelBoundingBoxes();
        const maxInstrNameLabelLength: number = this.maxInstrNameLabelLength();
        onProgress?.(xLayoutStart);
        if (yielder.needsYield) { await yielder.yieldNow(); }

        const xLayoutStartedAt: number = performance.now();
        await this.calculateXLayoutAsync(this.graphicalMusicSheet, maxInstrNameLabelLength, yielder,
            (done: number, total: number): void => {
                if (total > 0) {
                    onProgress?.(xLayoutStart + (xLayoutEnd - xLayoutStart) * done / total);
                }
            });

        const xLayoutCompletedAt: number = performance.now();

        // create List<MusicPage>
        this.graphicalMusicSheet.MusicPages.length = 0;

        const musicSystemsStartedAt: number = performance.now();
        await this.calculateMusicSystemsAsync(yielder,
            (p: number): void => {
                onProgress?.(xLayoutEnd + (musicSystemsEnd - xLayoutEnd) * p);
            });

        const musicSystemsCompletedAt: number = performance.now();

        // transform Relative to Absolute Positions
        GraphicalMusicSheet.transformRelativeToAbsolutePosition(this.graphicalMusicSheet);
        const calculateCompletedAt: number = performance.now();
        this.lastAsyncCalculateTimings = {
            totalMs: calculateCompletedAt - calculateStartedAt,
            preXLayoutMs: xLayoutStartedAt - calculateStartedAt,
            xLayoutMs: xLayoutCompletedAt - xLayoutStartedAt,
            musicSystemsMs: musicSystemsCompletedAt - musicSystemsStartedAt,
            absolutePositionsMs: calculateCompletedAt - musicSystemsCompletedAt,
        };
        onProgress?.(1.0);
    }

    /** Drop the lazy sky/bottom-line reuse cache (call when starting a fresh lazy session). */
    public clearSkyBottomLineCache(): void {
        this.skyBottomLineCache.clear();
    }

    /** Stable per-staff-line key for the lazy sky/bottom-line cache: the system's measure range pins the
     *  system (systems partition the measures), the staff index picks the line within it. Returns undefined
     *  for a staff line with no usable measures (so it is never cached/reused).
     *  The measures are named by their index in SourceMeasures, not their number, which can repeat (e.g. it starts again at 1 after a
     *  final barline with EngravingRules.NewPartAndSystemAfterFinalBarline: a system of the second part got the lines of the
     *  first part's system with the same measure numbers), an extra measure at the system end (a key or time signature of the
     *  next system) by the index of the measure it follows and an "x", as in its SVG group's id. */
    protected skyBottomLineCacheKey(staffLine: StaffLine, staffIndexInSystem: number): string {
        const measures: GraphicalMeasure[] = staffLine.Measures;
        const first: GraphicalMeasure = measures[0];
        const last: GraphicalMeasure = measures[measures.length - 1];
        if (!first || !last) {
            return undefined;
        }
        const measureKey: (measure: GraphicalMeasure) => string = (measure: GraphicalMeasure): string => measure.IsExtraGraphicalMeasure ?
            `${measure.ExtraGraphicalMeasurePreviousMeasure?.parentSourceMeasure?.measureListIndex}x` : `${measure.parentSourceMeasure?.measureListIndex}`;
        return measureKey(first) + ":" + measureKey(last) + ":" + staffIndexInSystem;
    }

    public calculateXLayout(graphicalMusicSheet: GraphicalMusicSheet, maxInstrNameLabelLength: number): void {
        // for each inner List in big Measure List calculate new Positions for the StaffEntries
        // and adjust Measures sizes
        // calculate max measure length for maximum zoom in.

        // let minLength: number = 0; // currently unused
        if (this.graphicalMusicSheet.MeasureList.length > 0) {
            /** list of vertically ordered measures belonging to one bar */
            // let measures: GraphicalMeasure[] = this.graphicalMusicSheet.MeasureList[0];
            // let minimumStaffEntriesWidth: number = this.calculateMeasureXLayout(measures);
            // minimumStaffEntriesWidth = this.calculateMeasureWidthFromStaffEntries(measures, minimumStaffEntriesWidth);
            // MusicSheetCalculator.setMeasuresMinStaffEntriesWidth(measures, minimumStaffEntriesWidth);
            // minLength = minimumStaffEntriesWidth * 1.2 + maxInstrNameLabelLength + maxInstructionsLength;
            let maxWidth: number = 0;
            let measures: GraphicalMeasure[];
            let measureWidthFactor: number = 1;
            for (let i: number = 0; i < this.graphicalMusicSheet.MeasureList.length; i++) {
                measures = this.graphicalMusicSheet.MeasureList[i];
                this.showAccidentalsWithinSystem(measures);
                let minimumStaffEntriesWidth: number = this.calculateMeasureXLayout(measures);
                minimumStaffEntriesWidth = this.calculateMeasureWidthFromStaffEntries(measures, minimumStaffEntriesWidth);
                if (minimumStaffEntriesWidth > maxWidth) {
                    maxWidth = minimumStaffEntriesWidth;
                }
                const globalWidthFactor: number = this.graphicalMusicSheet.ParentMusicSheet.MeasureWidthFactor;
                for (const verticalMeasure of measures) {
                    if (verticalMeasure?.parentSourceMeasure.WidthFactor) { // some of these GraphicalMeasures might be undefined (multi-rest)
                        measureWidthFactor = verticalMeasure.parentSourceMeasure.WidthFactor;
                        break;
                    }
                }
                minimumStaffEntriesWidth *= globalWidthFactor * measureWidthFactor;
                this.setXLayoutWidthFactor(measures, globalWidthFactor * measureWidthFactor);
                //console.log(`min width for measure ${measures[0].MeasureNumber}: ${minimumStaffEntriesWidth}`);
                MusicSheetCalculator.setMeasuresMinStaffEntriesWidth(measures, minimumStaffEntriesWidth);
                // minLength = Math.max(minLength, minimumStaffEntriesWidth * 1.2 + maxInstructionsLength);
            }
            if (this.rules.FixedMeasureWidth) {
                // experimental: use the same measure width for all measures
                //   here we take the maximum measure width for now,
                //   otherwise Vexflow's layout can get completely messed up and place everything on top of each other,
                //   if it gets less width than it says it needs as a minimum for a measure. (formatter.preCalculateMinTotalWidth)
                let targetWidth: number = maxWidth;
                if (this.rules.FixedMeasureWidthFixedValue) {
                    targetWidth = this.rules.FixedMeasureWidthFixedValue;
                }
                for (let i: number = 0; i < this.graphicalMusicSheet.MeasureList.length; i++) {
                    measures = this.graphicalMusicSheet.MeasureList[i];
                    if (!this.rules.FixedMeasureWidthUseForPickupMeasures && measures[0]?.parentSourceMeasure.ImplicitMeasure) {
                        // note that measures[0] is undefined for multi-measure rests
                        continue;
                    }
                    MusicSheetCalculator.setMeasuresMinStaffEntriesWidth(measures, targetWidth);
                }
            }
        }
        // this.graphicalMusicSheet.MinAllowedSystemWidth = minLength; // currently unused
    }

    /**
     * Loading-path async mirror of {@link calculateXLayout} with a yield between measure columns.
     * Produces byte-identical layout: {@link measureWidthFactor} is declared OUTSIDE the column loop so it
     * carries across columns (OSMD parity), exactly as in the sync body. {@link onMeasureProcessed} reports
     * (done, total) measure columns for progress UIs.
     */
    public async calculateXLayoutAsync(graphicalMusicSheet: GraphicalMusicSheet, maxInstrNameLabelLength: number,
                                       yielder: CooperativeYielder,
                                       onMeasureProcessed?: (done: number, total: number) => void): Promise<void> {
        if (this.graphicalMusicSheet.MeasureList.length > 0) {
            const total: number = this.graphicalMusicSheet.MeasureList.length;
            let maxWidth: number = 0;
            let measures: GraphicalMeasure[];
            // NOTE: declared outside the loop so the last-seen factor carries into a column that has no
            // WidthFactor of its own (e.g. multi-rest), matching the sync calculateXLayout. Do not reset.
            let measureWidthFactor: number = 1;
            for (let i: number = 0; i < total; i++) {
                measures = this.graphicalMusicSheet.MeasureList[i];
                this.showAccidentalsWithinSystem(measures);
                let minimumStaffEntriesWidth: number = this.calculateMeasureXLayout(measures);
                minimumStaffEntriesWidth = this.calculateMeasureWidthFromStaffEntries(measures, minimumStaffEntriesWidth);
                if (minimumStaffEntriesWidth > maxWidth) {
                    maxWidth = minimumStaffEntriesWidth;
                }
                const globalWidthFactor: number = this.graphicalMusicSheet.ParentMusicSheet.MeasureWidthFactor;
                for (const verticalMeasure of measures) {
                    if (verticalMeasure?.parentSourceMeasure.WidthFactor) { // some of these GraphicalMeasures might be undefined (multi-rest)
                        measureWidthFactor = verticalMeasure.parentSourceMeasure.WidthFactor;
                        break;
                    }
                }
                minimumStaffEntriesWidth *= globalWidthFactor * measureWidthFactor;
                this.setXLayoutWidthFactor(measures, globalWidthFactor * measureWidthFactor);
                MusicSheetCalculator.setMeasuresMinStaffEntriesWidth(measures, minimumStaffEntriesWidth);
                onMeasureProcessed?.(i + 1, total);
                if (yielder.needsYield) { await yielder.yieldNow(); }
            }
            if (this.rules.FixedMeasureWidth) {
                let targetWidth: number = maxWidth;
                if (this.rules.FixedMeasureWidthFixedValue) {
                    targetWidth = this.rules.FixedMeasureWidthFixedValue;
                }
                for (let i: number = 0; i < this.graphicalMusicSheet.MeasureList.length; i++) {
                    measures = this.graphicalMusicSheet.MeasureList[i];
                    if (!this.rules.FixedMeasureWidthUseForPickupMeasures && measures[0]?.parentSourceMeasure.ImplicitMeasure) {
                        continue;
                    }
                    MusicSheetCalculator.setMeasuresMinStaffEntriesWidth(measures, targetWidth);
                }
            }
        }
    }

    /** What calculateXLayout() had for the measures of a column (key: the source measure) with accidentals that depend on whether
     *  they start a system (GraphicalMeasure.AccidentalsAtSystemStart), to calculate their x layout again if they do. */
    private xLayoutInputs: Map<SourceMeasure, XLayoutInputs> = new Map<SourceMeasure, XLayoutInputs>();

    /** Before the x layout of a column: gives its notes the accidentals they get within a system. Which measures start one is
     *  only known when the systems are built, see showAccidentalsAtSystemStart(). */
    private showAccidentalsWithinSystem(measures: GraphicalMeasure[]): void {
        if (!measures.some(measure => measure?.AccidentalsAtSystemStart.length > 0)) {
            return;
        }
        for (const measure of measures) {
            measure?.showAccidentalsAtSystemStart(false);
        }
        this.xLayoutInputs.set(measures.find(measure => measure).parentSourceMeasure,
                               { measures: measures, state: this.getXLayoutState(), widthFactor: 1 });
    }

    private setXLayoutWidthFactor(measures: GraphicalMeasure[], widthFactor: number): void {
        const inputs: XLayoutInputs = this.xLayoutInputs.get(measures.find(measure => measure)?.parentSourceMeasure);
        if (inputs) {
            inputs.widthFactor = widthFactor;
        }
    }

    /**
     * Gives the notes of a source measure the accidentals they get where the measure starts a system
     * (GraphicalMeasure.AccidentalsAtSystemStart), and calculates its x layout and minimum width again with them.
     * Called by the music system builder for the first measure of each system. The measure already didn't fit in the system before
     * without these accidentals, so the room they take doesn't change where the system starts.
     */
    public showAccidentalsAtSystemStart(sourceMeasure: SourceMeasure): void {
        const inputs: XLayoutInputs = this.xLayoutInputs.get(sourceMeasure);
        if (!inputs) {
            return;
        }
        const measures: GraphicalMeasure[] = inputs.measures;
        const widthsBefore: number[] = measures.map(measure => measure?.minimumStaffEntriesWidth);
        for (const measure of measures) {
            measure?.showAccidentalsAtSystemStart(true);
        }
        const stateAfterLastMeasure: any = this.getXLayoutState();
        this.setXLayoutState(inputs.state);
        const width: number = this.calculateMeasureWidthFromStaffEntries(measures, this.calculateMeasureXLayout(measures));
        this.setXLayoutState(stateAfterLastMeasure);
        const hasFixedWidth: boolean = this.rules.FixedMeasureWidth &&
            (this.rules.FixedMeasureWidthUseForPickupMeasures || !sourceMeasure.ImplicitMeasure);
        const widthOfNotes: number = hasFixedWidth ? 0 : this.notesWidth(measures);
        measures.forEach((measure, i) => {
            if (measure) {
                measure.minimumStaffEntriesWidth = hasFixedWidth ? widthsBefore[i] : width * inputs.widthFactor;
                measure.widthOfNotesAtSystemStart = widthOfNotes;
            }
        });
    }

    /** The width (units) of the notes of a column after its x layout, not justified: with the accidentals before the first and up to the
     *  head of the last. */
    protected notesWidth(measures: GraphicalMeasure[]): number {
        return 0;
    }

    /** A copy of what the x layout of a column takes over from the column before (e.g. how far its lyrics reach into the next one). */
    protected getXLayoutState(): any {
        return undefined;
    }

    protected setXLayoutState(state: any): void {
        return;
    }

    public calculateMeasureWidthFromStaffEntries(measuresVertical: GraphicalMeasure[], oldMinimumStaffEntriesWidth: number): number {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    protected formatMeasures(): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    /**
     * Calculates the x layout of the staff entries within the staff measures belonging to one source measure.
     * All staff entries are x-aligned throughout all the measures.
     * @param measures - The minimum required x width of the source measure
     */
    protected calculateMeasureXLayout(measures: GraphicalMeasure[]): number {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    /**
     * Called for every source measure when generating the list of staff measures for it.
     */
    protected initGraphicalMeasuresCreation(): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    protected handleBeam(graphicalNote: GraphicalNote, beam: Beam, openBeams: Beam[]): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    /**
     * Check if the tied graphical note belongs to any beams or tuplets and react accordingly.
     * @param tiedGraphicalNote
     * @param beams
     * @param activeClef
     * @param octaveShiftValue
     * @param graphicalStaffEntry
     * @param duration
     * @param openTie
     * @param isLastTieNote
     */
    protected handleTiedGraphicalNote(tiedGraphicalNote: GraphicalNote, beams: Beam[], activeClef: ClefInstruction,
                                      octaveShiftValue: OctaveEnum, graphicalStaffEntry: GraphicalStaffEntry, duration: Fraction,
                                      openTie: Tie, isLastTieNote: boolean): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    /** Creates the graphical lyrics of the voice entry at the staff entry.
     *  @param onlyNewVerses true to leave out the verses that the staff entry has lyrics of already, e.g. for the lyrics of a hidden
     *  voice under the visible notes, see handleLyricsOfLeftOutVoices() */
    protected handleVoiceEntryLyrics(voiceEntry: VoiceEntry, graphicalStaffEntry: GraphicalStaffEntry,
                                     openLyricWords: LyricWord[], onlyNewVerses: boolean = false): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    protected handleVoiceEntryOrnaments(ornamentContainer: OrnamentContainer, voiceEntry: VoiceEntry,
                                        graphicalStaffEntry: GraphicalStaffEntry): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    protected handleVoiceEntryArticulations(articulations: Articulation[],
                                            voiceEntry: VoiceEntry,
                                            staffEntry: GraphicalStaffEntry): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    /**
     * Adds a technical instruction at the given staff entry.
     * @param technicalInstructions
     * @param voiceEntry
     * @param staffEntry
     */
    protected handleVoiceEntryTechnicalInstructions(technicalInstructions: TechnicalInstruction[],
                                                    voiceEntry: VoiceEntry, staffEntry: GraphicalStaffEntry): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }


    protected handleTuplet(graphicalNote: GraphicalNote, tuplet: Tuplet, openTuplets: Tuplet[]): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    protected layoutVoiceEntry(voiceEntry: VoiceEntry, graphicalNotes: GraphicalNote[],
                               graphicalStaffEntry: GraphicalStaffEntry, hasPitchedNote: boolean): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    protected layoutStaffEntry(graphicalStaffEntry: GraphicalStaffEntry): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    protected createGraphicalTie(tie: Tie, startGse: GraphicalStaffEntry, endGse: GraphicalStaffEntry, startNote: GraphicalNote,
                                 endNote: GraphicalNote): GraphicalTie {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    protected updateStaffLineBorders(staffLine: StaffLine): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    /**
     * Iterate through all Measures and calculates the MeasureNumberLabels.
     * @param musicSystem
     */
    protected calculateMeasureNumberPlacement(musicSystem: MusicSystem): void {
        const staffLine: StaffLine = this.measureNumberStaffLine(musicSystem);
        if (!staffLine || !staffLine.Measures[0]) {
            log.warn("calculateMeasureNumberPlacement: measure undefined for system.Id " + musicSystem.Id);
            return; // TODO apparently happens in script sometimes (mp #70)
        }
        let previousMeasureNumber: number = staffLine.Measures[0].MeasureNumber;
        let labelOffsetX: number = 0;
        let labelCreated: boolean = false; // whether a measure number label was created for this system yet
        for (let i: number = 0; i < staffLine.Measures.length; i++) {
            const measure: GraphicalMeasure = staffLine.Measures[i];
            let skip: boolean = this.rules.RenderMeasureNumbersOnlyAtSystemStart && i >= 1;
            if (i === 1 && measure.parentSourceMeasure && staffLine.Measures[0].parentSourceMeasure.ImplicitMeasure && !labelCreated) {
                // the first measure (i=0) is implicit and has no number: a pickup measure, or e.g. the second part of a measure split by a repeat.
                //   Then we shouldn't skip the number of this measure (i=1), e.g. measure number 1 after a pickup measure.
                //   Not if this measure is only a courtesy key or time signature at the system end: that extra measure has no source measure and no number.
                skip = false;
                if (this.rules.RenderMeasureNumbersOnlyAtSystemStart) {
                    // it's the only number of the system, so draw it regardless of the measure number interval (MeasureNumberLabelOffset)
                    previousMeasureNumber = measure.MeasureNumber;
                }
            }
            if (skip) {
                return; // no more measures number labels need to be rendered for this system, so we can just return instead of continue.
            }
            if (measure.MeasureNumber === 0 || measure.MeasureNumber === 1) {
                previousMeasureNumber = measure.MeasureNumber;
                // for the first measure, this label still needs to be created. Afterwards, this variable will hold the previous label's measure number.
            }
            if (measure !== staffLine.Measures[0] && this.rules.MeasureNumberLabelXOffset) {
                labelOffsetX = this.rules.MeasureNumberLabelXOffset;
            } else {
                labelOffsetX = 0; // don't offset label for first measure in staffline
            }

            const isFirstMeasureAndNotPrintedOne: boolean = this.rules.UseXMLMeasureNumbers &&
                measure.MeasureNumber === 1 && measure.parentSourceMeasure.getPrintedMeasureNumber() !== 1;
            // Implicit measures (a pickup measure, or implicit="yes" in the MusicXML - e.g. measures without a meter
            // like in Satie's Gnossiennes) don't show a measure number by default, as per the MusicXML standard.
            // (parentSourceMeasure is undefined for extra instruction-only measures, e.g. mid-system clef changes.)
            const sourceMeasure: SourceMeasure = measure.parentSourceMeasure;
            const measureIsImplicit: boolean = sourceMeasure !== undefined &&
                (sourceMeasure.ImplicitMeasure || sourceMeasure.ImplicitMeasureFromXml);
            const renderNumberForImplicit: boolean = !measureIsImplicit || this.rules.RenderMeasureNumbersForImplicitMeasures;
            if (((measure.MeasureNumber === previousMeasureNumber ||
                measure.MeasureNumber >= previousMeasureNumber + this.rules.MeasureNumberLabelOffset) ||
                isFirstMeasureAndNotPrintedOne) &&
                renderNumberForImplicit) {
                if ((measure.MeasureNumber !== 1 ||
                    (measure.MeasureNumber === 1 && measure !== staffLine.Measures[0]) ||
                    isFirstMeasureAndNotPrintedOne) &&
                    !this.rehearsalMarkShowsMeasureNumber(sourceMeasure)
                    ) {
                    this.calculateSingleMeasureNumberPlacement(measure, staffLine, musicSystem, labelOffsetX);
                    labelCreated = true;
                }
                previousMeasureNumber = measure.MeasureNumber;
            }
        }
    }

    /**
     * The staffline the measure numbers go on: the first one drawn (one that the MusicXML hides in the whole system is taken
     * out of it later, see StaffLine.hiddenInSystem). Their sky line space is reserved on it too. Same as osmd-dart.
     */
    protected measureNumberStaffLine(musicSystem: MusicSystem): StaffLine {
        return musicSystem.StaffLines.find(line => !line.hiddenInSystem) ?? musicSystem.StaffLines[0];
    }

    /**
     * Whether the rehearsal mark of the measure reads the number the measure number label would: the score numbers its
     * rehearsal marks by the measure (Glière, Horn Concerto Op. 91 piano: boxed 30 at m30, no other measure number).
     * The number is drawn once, in the box. Same as osmd-dart.
     */
    protected rehearsalMarkShowsMeasureNumber(sourceMeasure: SourceMeasure): boolean {
        const label: string = sourceMeasure?.rehearsalExpression?.label;
        return this.rules.RenderRehearsalMarks && typeof label === "string" &&
            label.trim() === sourceMeasure.getPrintedMeasureNumberLabel();
    }

    /// <summary>
    /// This method calculates a single MeasureNumberLabel and adds it to the graphical label list of the music system
    /// </summary>
    /// <param name="measure"></param>
    /// <param name="staffLine"></param>
    /// <param name="musicSystem"></param>
    private calculateSingleMeasureNumberPlacement(measure: GraphicalMeasure, staffLine: StaffLine, musicSystem: MusicSystem,
                                                  labelOffsetX: number = 0): void {
        const labelNumber: string = measure.parentSourceMeasure.getPrintedMeasureNumberLabel();
        const label: Label = new Label(labelNumber);
        // maybe give rules as argument instead of just setting fontStyle and maybe other settings manually afterwards
        const graphicalLabel: GraphicalLabel = new GraphicalLabel(label, this.rules.MeasureNumberLabelHeight,
                                                                  TextAlignmentEnum.LeftBottom, this.rules);
        graphicalLabel.SVGClass = "osmd-measure-number";

        const skyBottomLineCalculator: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;

        // calculate LabelBoundingBox and set PSI parent
        graphicalLabel.setLabelPositionAndShapeBorders();
        graphicalLabel.PositionAndShape.Parent = musicSystem.PositionAndShape;

        // calculate relative Position
        const relativeX: number = staffLine.PositionAndShape.RelativePosition.x +
            measure.PositionAndShape.RelativePosition.x - graphicalLabel.PositionAndShape.BorderMarginLeft +
            labelOffsetX;
        let relativeY: number;

        // and the corresponding SkyLine indices
        let start: number = relativeX;
        let end: number = relativeX - graphicalLabel.PositionAndShape.BorderLeft + graphicalLabel.PositionAndShape.BorderRight;

        start -= staffLine.PositionAndShape.RelativePosition.x;
        end -= staffLine.PositionAndShape.RelativePosition.x;

        // The number keeps measureNumberSideClearance from the ink beside it: the accent, the flat or the flag over the
        //   measure's first note sat right next to the number at the same height (Parisotti, Pur dicesti Canto m137 "137>",
        //   Stizzoso Canto m96 "96♭"; renderer leftovers 2, 2-1). Upstream shrank the range by 0.5 on each side instead
        //   ("correct for hypersensitive collision checks, notes having skyline extend too far to left and right"), from the
        //   days of the bounding-box sky line; the sky line is drawn ink now.
        const startCollisionCheck: number = start - MusicSheetCalculator.measureNumberSideClearance;
        const endCollisionCheck: number = end + MusicSheetCalculator.measureNumberSideClearance;

        // get the minimum corresponding SkyLine value
        let skyLineMinValue: number = skyBottomLineCalculator.getSkyLineMinInRange(startCollisionCheck, endCollisionCheck);
        if (skyLineMinValue < 0) {
            // raised over ink: clear of it by measureNumberClearance, as over a slur (raiseMeasureNumberOverSlurs)
            skyLineMinValue -= MusicSheetCalculator.measureNumberClearance + graphicalLabel.PositionAndShape.BorderMarginBottom;
        }

        if (measure === staffLine.Measures[0]) {
            // must take into account possible MusicSystem Brackets
            let minBracketTopBorder: number = 0;
            if (musicSystem.GroupBrackets.length > 0) {
                for (const groupBracket of musicSystem.GroupBrackets) {
                    minBracketTopBorder = Math.min(minBracketTopBorder, groupBracket.PositionAndShape.BorderTop);
                }
            } else if (measure.ParentStaff.ParentInstrument.Parent) { // Parent InstrumentalGroup
                // note that GroupBracket creation is currently done after measure number creation, so we have to check it indirectly.
                minBracketTopBorder = -1;
            }
            relativeY = Math.min(skyLineMinValue, minBracketTopBorder);
        } else {
            relativeY = skyLineMinValue;
        }

        relativeY = Math.min(0, relativeY);

        graphicalLabel.PositionAndShape.RelativePosition = new PointF2D(relativeX, relativeY);
        musicSystem.MeasureNumberLabels.push(graphicalLabel);
    }
    //So we can apply slurs first, then do these
    /** A staff line's sky line as it was before its measure numbers were put into it (calculateMeasureNumberSkyline), for
     *  skyLineMinIgnoringMeasureNumbers. */
    private skyLineBeforeMeasureNumbers: WeakMap<StaffLine, number[]> = new WeakMap<StaffLine, number[]>();

    /** The sky line's minimum in a range (in units of the staff line), reading the sky line under a measure number where
     *  nothing was placed over the number since: a trill's wavy line is placed at its mark and the numbers under it are raised
     *  over it (raiseMeasureNumbersOverWavyLine), as over a slur. */
    protected skyLineMinIgnoringMeasureNumbers(staffLine: StaffLine, start: number, end: number): number {
        const calculator: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
        const current: number = calculator.getSkyLineMinInRange(start, end);
        const before: number[] = this.skyLineBeforeMeasureNumbers.get(staffLine);
        const system: MusicSystem = staffLine.ParentMusicSystem;
        if (!before || this.measureNumberStaffLine(system) !== staffLine || before.length !== calculator.SkyLine.length) {
            return current;
        }
        const labels: GraphicalLabel[] = system.MeasureNumberLabels;
        if (labels.length === 0) {
            return current;
        }
        const staffX: number = staffLine.PositionAndShape.RelativePosition.x;
        const samplingUnit: number = this.rules.SamplingUnit;
        const sky: number[] = calculator.SkyLine;
        let lowest: number = Infinity;
        const from: number = Math.max(0, Math.floor(start * samplingUnit));
        const to: number = Math.min(sky.length - 1, Math.ceil(end * samplingUnit));
        for (let i: number = from; i <= to; i++) {
            let value: number = sky[i];
            const x: number = i / samplingUnit;
            for (const label of labels) {
                const box: BoundingBox = label.PositionAndShape;
                // the range the number went into the sky line with (calculateMeasureNumberSkyline(); with its margins where it was
                //   raised over a mark, raiseMeasureNumbersOverRaisedMarks(): Saint-Saëns, Introduction and Rondo
                //   Capriccioso m104, the trill's line went over the number of m105, which stands over the fermata there), one
                //   sample wider on each side
                const labelStart: number = box.RelativePosition.x - staffX;
                const left: number = labelStart + Math.min(0, box.BorderMarginLeft) - 1 / samplingUnit;
                const right: number = labelStart + Math.max(box.BorderRight - box.BorderLeft, box.BorderMarginRight) + 1 / samplingUnit;
                if (x < left || x > right) {
                    continue;
                }
                const labelTop: number = box.RelativePosition.y + box.BorderMarginTop;
                if (value >= labelTop - 1e-6) {
                    // the number is the top here: what was under it counts
                    value = before[i];
                }
            }
            lowest = Math.min(lowest, value);
        }
        return lowest;
    }

    /** Raises the measure numbers of a staff line's system that a wavy line (its x range, in the staff line, and its top)
     *  would run through over the line, by measureNumberClearance, and puts them into the sky line there. Same rule as
     *  raiseMeasureNumberOverSlurs. */
    protected raiseMeasureNumbersOverWavyLine(staffLine: StaffLine, start: number, end: number, wavyTop: number): void {
        const system: MusicSystem = staffLine.ParentMusicSystem;
        if (this.measureNumberStaffLine(system) !== staffLine) {
            return;
        }
        const staffX: number = staffLine.PositionAndShape.RelativePosition.x;
        const side: number = this.measureNumberInkSide;
        const limit: number = wavyTop - MusicSheetCalculator.measureNumberClearance;
        for (const label of system.MeasureNumberLabels) {
            const box: BoundingBox = label.PositionAndShape;
            const left: number = box.RelativePosition.x + box.BorderMarginLeft - staffX;
            const right: number = box.RelativePosition.x + box.BorderMarginRight - staffX;
            if (right < start - side || left > end + side) {
                continue;
            }
            const labelBottom: number = box.RelativePosition.y + box.BorderMarginBottom;
            if (labelBottom <= limit) {
                continue;
            }
            box.RelativePosition = new PointF2D(box.RelativePosition.x, box.RelativePosition.y - (labelBottom - limit));
            const labelStart: number = box.RelativePosition.x - staffX;
            staffLine.SkyBottomLineCalculator.updateSkyLineInRange(labelStart, labelStart - box.BorderLeft + box.BorderRight,
                box.RelativePosition.y + box.BorderMarginTop);
        }
    }

    private calculateMeasureNumberSkyline(musicSystem: MusicSystem): void {
        const staffLine: StaffLine = this.measureNumberStaffLine(musicSystem);
        if (musicSystem.MeasureNumberLabels.length > 0) {
            this.skyLineBeforeMeasureNumbers.set(staffLine, staffLine.SkyBottomLineCalculator.SkyLine.slice());
        }
        for(const measureNumberLabel of musicSystem.MeasureNumberLabels) {
            if (!this.rules.SlurGoesOverMeasureNumbers) { // else the slurs went over the numbers (GraphicalSlur.retryPastMeasureNumbers)
                this.raiseMeasureNumberOverSlurs(measureNumberLabel, staffLine);
            }
            const numberY: number = measureNumberLabel.PositionAndShape.RelativePosition.y;
            this.raiseMeasureNumberOverFingerings(measureNumberLabel, staffLine);
            if (!this.rules.SlurGoesOverMeasureNumbers && measureNumberLabel.PositionAndShape.RelativePosition.y < numberY) {
                // a number under a slur, raised over a fingering under it, came into the slur (Goens, Scherzo Op. 12 No. 2, cello
                //   m137, m139). As in osmd-dart.
                this.raiseMeasureNumberOverSlurs(measureNumberLabel, staffLine);
            }
            // and the corresponding SkyLine indices
            let start: number = measureNumberLabel.PositionAndShape.RelativePosition.x;
            let end: number = start - measureNumberLabel.PositionAndShape.BorderLeft + measureNumberLabel.PositionAndShape.BorderRight;
            start -= staffLine.PositionAndShape.RelativePosition.x;
            end -= staffLine.PositionAndShape.RelativePosition.x;
            staffLine.SkyBottomLineCalculator.updateSkyLineInRange(start, end,
                measureNumberLabel.PositionAndShape.RelativePosition.y + measureNumberLabel.PositionAndShape.BorderMarginTop);
        }
    }

    /** Space between a measure number and a slur or other ink under it. */
    public static readonly measureNumberClearance: number = 0.2;
    /** Space between a dynamic above the staff and the ink it is placed over. */
    public static readonly dynamicOverInkClearance: number = 0.25;
    /** More space there for the descenders of the glyphs p and f. */
    public static readonly dynamicDescenderClearance: number = 0.15;
    /** Space between a measure number and the ink beside it: the sky line this far on both sides of the number is read. */
    public static readonly measureNumberSideClearance: number = 0.5;
    /** The width beside a measure number in which slurs, fermatas and ornaments count: measureNumberSideClearance
     *  (Parisotti leftovers 2, 2-1) and EngravingRules.MeasureNumberInkGap (Bellini B14-F03) are the same 0.5 space
     *  brought in twice, so the larger one is used, not their sum. */
    protected get measureNumberInkSide(): number {
        return Math.max(MusicSheetCalculator.measureNumberSideClearance, this.rules.MeasureNumberInkGap);
    }

    /**
     * Measure numbers are placed before the slurs (calculateMeasureNumberPlacement), from the sky line of the notes:
     * a slur above the staff over the barline ran through the number (Couperin, Concerts royaux IV Rigaudon m5, m30).
     * Raise the number over the slurs above the staff under it, by [[measureNumberSlurClearance]] over the slur's ink.
     */
    private raiseMeasureNumberOverSlurs(label: GraphicalLabel, staffLine: StaffLine): void {
        const box: BoundingBox = label.PositionAndShape;
        // a slur beside the number, within the side clearance, counts too
        const side: number = this.measureNumberInkSide;
        const left: number = box.RelativePosition.x + box.BorderMarginLeft - staffLine.PositionAndShape.RelativePosition.x - side;
        const right: number = box.RelativePosition.x + box.BorderMarginRight - staffLine.PositionAndShape.RelativePosition.x + side;
        const clearance: number = MusicSheetCalculator.measureNumberClearance;
        let slurTop: number = Number.POSITIVE_INFINITY;
        for (const slur of staffLine.GraphicalSlurs) {
            if (slur.placement !== PlacementEnum.Above || !slur.bezierStartPt || !slur.bezierEndPt ||
                slur.bezierEndPt.x < left || slur.bezierStartPt.x > right) {
                continue;
            }
            let top: number = Number.POSITIVE_INFINITY;
            let bottom: number = Number.NEGATIVE_INFINITY;
            for (let i: number = 0; i <= 64; i++) {
                const point: PointF2D = slur.calculateCurvePointAtIndex(i / 64);
                if (point.x >= left && point.x <= right) {
                    top = Math.min(top, point.y);
                    bottom = Math.max(bottom, point.y);
                }
            }
            // a number under the slur, clear of it, stays (e.g. under a long slur over the barline)
            if (top !== Number.POSITIVE_INFINITY && box.RelativePosition.y + box.BorderMarginTop < bottom + clearance) {
                slurTop = Math.min(slurTop, top);
            }
        }
        if (slurTop === Number.POSITIVE_INFINITY) {
            return;
        }
        const limit: number = slurTop - GraphicalSlur.thickness - clearance;
        const labelBottom: number = box.RelativePosition.y + box.BorderMarginBottom;
        if (labelBottom > limit) {
            box.RelativePosition = new PointF2D(box.RelativePosition.x, box.RelativePosition.y - (labelBottom - limit));
        }
    }

    /**
     * Measure numbers are placed before the fingerings (calculateMeasureNumberPlacement()), at the measure's start, and the
     * fingering over the measure's first note (or a string or position sign over it, see calculateFingerings()) is then
     * placed right beside the number at its height, or in it. The number goes over them: over the fingerings above the staff
     * within measureNumberInkSide of it, by measureNumberClearance, as over a slur (raiseMeasureNumberOverSlurs()).
     * A number clear over or under a fingering stays. Same as osmd-dart.
     */
    private raiseMeasureNumberOverFingerings(label: GraphicalLabel, staffLine: StaffLine): void {
        const box: BoundingBox = label.PositionAndShape;
        const staffX: number = staffLine.PositionAndShape.RelativePosition.x;
        const side: number = this.measureNumberInkSide;
        const left: number = box.RelativePosition.x + box.BorderMarginLeft - staffX - side;
        const right: number = box.RelativePosition.x + box.BorderMarginRight - staffX + side;
        const clearance: number = MusicSheetCalculator.measureNumberClearance;
        const fingerings: { top: number, bottom: number }[] = [];
        for (const measure of staffLine.Measures) {
            for (const staffEntry of measure.staffEntries) {
                for (const fingering of staffEntry.FingeringEntries) {
                    const fingeringBox: BoundingBox = fingering.PositionAndShape;
                    if (fingeringBox.RelativePosition.x + fingeringBox.BorderRight < left ||
                        fingeringBox.RelativePosition.x + fingeringBox.BorderLeft > right) {
                        continue;
                    }
                    fingerings.push({
                        top: fingeringBox.RelativePosition.y + fingeringBox.BorderTop,
                        bottom: fingeringBox.RelativePosition.y + fingeringBox.BorderBottom,
                    });
                }
            }
        }
        // from the staff outward: a number raised over one fingering can come to the one stacked on it
        fingerings.sort((a, b) => b.bottom - a.bottom);
        for (const fingering of fingerings) {
            if (box.RelativePosition.y + box.BorderMarginBottom <= fingering.top - clearance ||
                box.RelativePosition.y + box.BorderMarginTop >= fingering.bottom + clearance) {
                continue;
            }
            box.RelativePosition = new PointF2D(box.RelativePosition.x, fingering.top - clearance - box.BorderMarginBottom);
        }
    }

    /**
     * Calculate the shape (Bézier curve) for this tie.
     * @param tie
     * @param tieIsAtSystemBreak
     */
    protected layoutGraphicalTie(tie: GraphicalTie, tieIsAtSystemBreak: boolean, isTab: boolean): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    /**
     * Lays out a tie into a note that ends a tie without a start note (see Note.TieStopWithoutStartDirection).
     * @param endNote The note the tie ends at.
     */
    protected layoutTieWithoutStartNote(endNote: GraphicalNote): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    /**
     * Lays out the open tie of a note that is let ring (see Note.LetRingDirection).
     * @param note The note that is let ring.
     */
    protected layoutLetRingTie(note: GraphicalNote): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    /**
     * Calculate the Lyrics YPositions for a single [[StaffLine]].
     * @param staffLine
     * @param lyricVersesNumber
     */
    protected calculateSingleStaffLineLyricsPosition(staffLine: StaffLine, lyricVersesNumber: string[]): GraphicalStaffEntry[] {
        let numberOfVerses: number = 0;
        const aboveVerses: Set<string> = new Set<string>();
        let lyricsStartYPosition: number = this.rules.StaffHeight; // Add offset to prevent collision
        const relevantVerseNumbers: Map<string, boolean> = new Map<string, boolean>();
        const lyricsStaffEntriesList: GraphicalStaffEntry[] = [];
        const skyBottomLineCalculator: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
        /** The verses with a lyric before the current staff entry in the staff line. */
        const versesStarted: Set<string> = new Set<string>();

        // first find maximum Ycoordinate for the whole StaffLine
        let len: number = staffLine.Measures.length;
        for (let idx: number = 0; idx < len; ++idx) {
            const measure: GraphicalMeasure = staffLine.Measures[idx];
            const measureRelativePosition: PointF2D = measure.PositionAndShape.RelativePosition;
            const len2: number = measure.staffEntries.length;
            for (let idx2: number = 0; idx2 < len2; ++idx2) {
                const staffEntry: GraphicalStaffEntry = measure.staffEntries[idx2];

                // Collect relevant verse numbers
                const len3: number = staffEntry.LyricsEntries.length;
                for (let idx3: number = 0; idx3 < len3; ++idx3) {
                    const lyricsEntry: LyricsEntry = staffEntry.LyricsEntries[idx3].LyricsEntry;
                    if (lyricsEntry.placementAbove) {
                        aboveVerses.add(lyricsEntry.VerseNumber);
                    } else {
                        relevantVerseNumbers[lyricsEntry.VerseNumber] = lyricsEntry.IsChorus;
                    }
                }

                if (len3 > 0) {
                    lyricsStaffEntriesList.push(staffEntry);
                    numberOfVerses = Math.max(numberOfVerses, staffEntry.LyricsEntries.length);

                    // a lyric starting its verse in the staff line gets its verse number left of it, like the first lyric
                    //   of the verse in the staff, e.g. at the start of a system in a hymn repeating the verse numbers
                    for (const lyricEntry of staffEntry.LyricsEntries) {
                        lyricEntry.moveLeadingNumberLeftOfLyricInStaffLine(
                            (lyricsEntry: LyricsEntry): boolean => !versesStarted.has(lyricsEntry.VerseNumber));
                    }
                    for (const lyricEntry of staffEntry.LyricsEntries) {
                        versesStarted.add(lyricEntry.LyricsEntry.VerseNumber);
                    }

                    // Position of Staffentry relative to StaffLine
                    const staffEntryPositionX: number = staffEntry.PositionAndShape.RelativePosition.x +
                        measureRelativePosition.x;

                    let minMarginLeft: number = Number.MAX_VALUE;
                    let maxMarginRight: number = Number.MIN_VALUE;

                    // if more than one LyricEntry in StaffEntry, find minMarginLeft, maxMarginRight of all corresponding Labels
                    for (let i: number = 0; i < staffEntry.LyricsEntries.length; i++) {
                        const lyricsEntryLabel: GraphicalLabel = staffEntry.LyricsEntries[i].GraphicalLabel;
                        // where the label is, relative to its staff entry: e.g. left-aligned lyrics start 1 unit left of it (GraphicalLyricEntry)
                        const labelX: number = staffEntryPositionX + lyricsEntryLabel.PositionAndShape.RelativePosition.x;
                        minMarginLeft = Math.min(minMarginLeft, labelX + lyricsEntryLabel.PositionAndShape.BorderMarginLeft);
                        maxMarginRight = Math.max(maxMarginRight, labelX + lyricsEntryLabel.PositionAndShape.BorderMarginRight);
                    }

                    // check BottomLine in this range and take the maximum between the two values
                    const bottomLineMax: number = skyBottomLineCalculator.getBottomLineMaxInRange(minMarginLeft, maxMarginRight);
                    lyricsStartYPosition = Math.max(lyricsStartYPosition, bottomLineMax + this.rules.LyricsYMarginToBottomLine);
                }
            }
        }

        let maxPosition: number = 0;
        // Reserve separate rows above the staff, clear of stems and of the preceding staff's lyrics.
        const aboveRows: string[] = lyricVersesNumber.filter((verse: string) => aboveVerses.has(verse));
        const rowHeight: number = this.rules.VerticalBetweenLyricsDistance + this.rules.LyricsHeight;
        const aboveBottom: number = aboveVerses.size ? Math.min(0, skyBottomLineCalculator.getSkyLineMin())
            - this.rules.LyricsYMarginToBottomLine - this.rules.VerticalBetweenLyricsDistance : 0;
        let aboveTop: number = 0;
        const rowsOf: (chorus: boolean) => Map<string, number> = chorus => LyricRows.rowsOfVerses(staffLine, lyricsStaffEntriesList,
            lyricVersesNumber.filter(verse => relevantVerseNumbers[verse] === chorus), this.musicSystems,
            this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures, this.rules.HorizontalBetweenLyricsDistance);
        const verseRows: Map<string, number> = rowsOf(false);
        const chorusRows: Map<string, number> = rowsOf(true);
        // iterate again through the Staffentries with LyricEntries
        len = lyricsStaffEntriesList.length;
        for (const staffEntry of lyricsStaffEntriesList) {

            // the rows of the chorus lines, or of the other verses
            let isChorus: boolean = true;
            for (let i: number = 0; i < staffEntry.LyricsEntries.length; i++) {
                isChorus &&= staffEntry.LyricsEntries[i].LyricsEntry.IsChorus;
            }
            const rows: Map<string, number> = isChorus ? chorusRows : verseRows;

            // set LyricEntryLabel RelativePosition
            const verseNumberLabels: GraphicalLabel[] = [];
            for (let i: number = 0; i < staffEntry.LyricsEntries.length; i++) {
                const lyricEntry: GraphicalLyricEntry = staffEntry.LyricsEntries[i];
                const lyricsEntryLabel: GraphicalLabel = lyricEntry.GraphicalLabel;

                // read the verseNumber and get its row, following the sorted LyricVerseNumbersList of Instrument
                // eg verseNumbers: 2,3,4,6 => 1,2,3,4 (see LyricRows.rowsOfVerses())
                const verseNumber: string = lyricEntry.LyricsEntry.VerseNumber;
                const verseRow: number = rows.get(verseNumber) ?? -1;
                const firstPosition: number = lyricsStartYPosition + this.rules.LyricsHeight + this.rules.VerticalBetweenLyricsDistance +
                    this.rules.LyricsYOffsetToStaffHeight;

                // Y-position calculated according to aforementioned mapping
                const above: boolean = lyricEntry.LyricsEntry.placementAbove;
                const position: number = above
                    ? aboveBottom - (aboveRows.length - 1 - aboveRows.indexOf(verseNumber)) * rowHeight - lyricEntry.HeightBelowVerseLine
                    : firstPosition + rowHeight * verseRow;
                if (above) {
                    aboveTop = Math.min(aboveTop, position - rowHeight);
                }
                // TODO not sure what this leadsheet lyrics positioning was supposed to be, but it seems to ALWAYS put the lyrics inside the stafflines now.
                // if (this.leadSheet) {
                //     position = 3.4 + (this.rules.VerticalBetweenLyricsDistance + this.rules.LyricsHeight) * (verseRow);
                // }
                const previousRelativeX: number = lyricsEntryLabel.PositionAndShape.RelativePosition.x;
                // the label is placed by its bottom: a lyric with line breaks starts on the line of its verse and goes on below it
                const labelBottom: number = position + lyricEntry.HeightBelowVerseLine;
                lyricsEntryLabel.PositionAndShape.RelativePosition = new PointF2D(previousRelativeX, labelBottom);
                lyricsEntryLabel.Label.fontStyle = lyricEntry.LyricsEntry.FontStyle;
                maxPosition = Math.max(maxPosition, labelBottom);
                if (this.lyricVerseNumberFirstEntries.has(lyricEntry.LyricsEntry)) {
                    verseNumberLabels.push(this.addLyricVerseNumberLabel(staffLine, staffEntry, lyricEntry, position));
                }
            }
            this.alignLyricVerseNumberLabels(staffLine, verseNumberLabels);
            const verseCues: GraphicalLabel[] = placeVerseCues(staffEntry.LyricsEntries, staffEntry, this.rules);
            staffLine.LyricVerseNumberLabels.push(...verseCues);
            this.alignLyricVerseNumberLabels(staffLine, verseCues);
        }

        // the bottom line without the lyrics, for the lyrics above the next staff line (see LyricRows.raiseLyricsAbove())
        const staffLines: StaffLine[] = staffLine.ParentMusicSystem.StaffLines;
        const nextStaffLine: StaffLine = staffLines[staffLines.indexOf(staffLine) + 1];
        const lyricsAbove: { left: number, right: number } = nextStaffLine ? LyricRows.rangeOfLyricsAbove(nextStaffLine) : undefined;
        if (lyricsAbove) {
            nextStaffLine.BottomLineOverLyricsAbove = skyBottomLineCalculator.getBottomLineMaxInRange(lyricsAbove.left, lyricsAbove.right);
        }

        // update BottomLine (on the whole StaffLine's length)
        if (lyricsStaffEntriesList.length > 0) {
            const endX: number = staffLine.PositionAndShape.Size.width;
            let startX: number = lyricsStaffEntriesList[0].PositionAndShape.RelativePosition.x +
                lyricsStaffEntriesList[0].PositionAndShape.BorderMarginLeft +
                lyricsStaffEntriesList[0].parentMeasure.PositionAndShape.RelativePosition.x;
            startX = startX > endX ? endX : startX;
            if (maxPosition > 0) {
                skyBottomLineCalculator.updateBottomLineInRange(startX, endX, maxPosition);
            }
            if (aboveTop < 0) {
                skyBottomLineCalculator.updateSkyLineInRange(0, endX, aboveTop);
            }
        }
        return lyricsStaffEntriesList;
    }

    /**
     * calculates the dashes of lyric words and the extending underscore lines of syllables sung on more than one note.
     * @param lyricsStaffEntries
     */
    /**
     * Places the verse number ("1.", "2.", …) right-aligned at the left of the first syllable of its verse, on the
     * syllable's baseline, so the numbers of all verses line up in one column. The label never goes left of the
     * staff line start: it is clamped there and the syllable is not moved, so measure widths and system breaks are
     * unchanged. Its width is reserved in the bottom line.
     */
    private addLyricVerseNumberLabel(staffLine: StaffLine, staffEntry: GraphicalStaffEntry, lyricEntry: GraphicalLyricEntry, y: number): GraphicalLabel {
        const syllable: GraphicalLabel = lyricEntry.GraphicalLabel;
        const syllableLeft: number = staffEntry.PositionAndShape.RelativePosition.x +
            staffEntry.parentMeasure.PositionAndShape.RelativePosition.x +
            syllable.PositionAndShape.RelativePosition.x + syllable.PositionAndShape.BorderMarginLeft;
        const label: Label = new Label(lyricEntry.LyricsEntry.VerseNumber + ".");
        label.colorDefault = this.rules.DefaultColorLyrics;
        const graphicalLabel: GraphicalLabel = new GraphicalLabel(label, this.rules.LyricsHeight, TextAlignmentEnum.RightBottom, this.rules);
        graphicalLabel.setLabelPositionAndShapeBorders();
        graphicalLabel.PositionAndShape.Parent = staffLine.PositionAndShape;
        const shape: BoundingBox = graphicalLabel.PositionAndShape;
        let x: number = syllableLeft - this.rules.LyricVerseNumberXMargin;
        const leftOverflow: number = x + shape.BorderMarginLeft;
        if (leftOverflow < 0) {
            x -= leftOverflow;
        }
        shape.RelativePosition = new PointF2D(x, y);
        staffLine.LyricVerseNumberLabels.push(graphicalLabel);
        return graphicalLabel;
    }

    /** The verse numbers of one staff entry share the leftmost x (a short first syllable is shifted right by
     * LyricsExtraXShiftForShortLyrics, which would break the column), then their widths are reserved in the bottom line. */
    private alignLyricVerseNumberLabels(staffLine: StaffLine, labels: GraphicalLabel[]): void {
        if (labels.length === 0) {
            return;
        }
        const x: number = Math.min(...labels.map(label => label.PositionAndShape.RelativePosition.x));
        for (const label of labels) {
            const shape: BoundingBox = label.PositionAndShape;
            shape.RelativePosition = new PointF2D(x, shape.RelativePosition.y);
            staffLine.SkyBottomLineCalculator.updateBottomLineInRange(x + shape.BorderMarginLeft, x + shape.BorderMarginRight, shape.RelativePosition.y);
        }
    }

    /**
     * Collects lyricVerseNumberFirstEntries: per instrument with two or more verse lines, the first syllable (in time)
     * of each verse whose number is an integer string. Chorus/translation lines get no label, and neither does a verse
     * whose first syllable already starts with "N.", "N)" or a bare number (Finale and Sibelius exports embed the number in the text).
     *
     * Lines in different languages are language lines, not verses (Schirmer's Italian text with its English singing
     * translation, both number="1"/"2"): when every verse line of the instrument has a language (LyricsEntry.language:
     * the xml:lang of its syllables, else the sheet's lyric-language default) and the lines do not all share one,
     * the instrument gets no label. A line's language is the most frequent one among its syllables; a line without
     * any language leaves the labels as they are.
     */
    private collectLyricVerseNumberFirstEntries(): void {
        this.lyricVerseNumberFirstEntries.clear();
        if (!this.rules.RenderLyricVerseNumbers || !this.rules.RenderLyrics) {
            return;
        }
        const sheet: MusicSheet = this.graphicalMusicSheet.ParentMusicSheet;
        const multiVerse: Set<Instrument> = new Set<Instrument>();
        for (const instrument of sheet.Instruments) {
            if (instrument.HasLyrics && instrument.LyricVersesNumbers.length >= 2) {
                multiVerse.add(instrument);
            }
        }
        if (multiVerse.size === 0) {
            return;
        }
        const seenVerses: Map<Instrument, Set<string>> = new Map<Instrument, Set<string>>();
        const firstEntries: Map<Instrument, LyricsEntry[]> = new Map<Instrument, LyricsEntry[]>();
        // instrument -> verse number -> language -> syllable count
        const lineLanguages: Map<Instrument, Map<string, Map<string, number>>> = new Map<Instrument, Map<string, Map<string, number>>>();
        for (const measure of sheet.SourceMeasures) {
            for (const container of measure.VerticalSourceStaffEntryContainers) {
                for (const staffEntry of container.StaffEntries) {
                    const instrument: Instrument = staffEntry?.ParentStaff?.ParentInstrument;
                    if (!instrument || !multiVerse.has(instrument)) {
                        continue;
                    }
                    if (!seenVerses.has(instrument)) {
                        seenVerses.set(instrument, new Set<string>());
                        firstEntries.set(instrument, []);
                        lineLanguages.set(instrument, new Map<string, Map<string, number>>());
                    }
                    const seen: Set<string> = seenVerses.get(instrument);
                    const lines: Map<string, Map<string, number>> = lineLanguages.get(instrument);
                    for (const voiceEntry of staffEntry.VoiceEntries) {
                        for (const entry of voiceEntry.LyricsEntries.values()) {
                            const isVerse: boolean = MusicSheetCalculator.integerVerseNumber.test(entry.VerseNumber) &&
                                !entry.IsChorus && !entry.IsTranslation;
                            if (isVerse) {
                                if (!lines.has(entry.VerseNumber)) {
                                    lines.set(entry.VerseNumber, new Map<string, number>());
                                }
                                if (entry.language) {
                                    const counts: Map<string, number> = lines.get(entry.VerseNumber);
                                    counts.set(entry.language, (counts.get(entry.language) ?? 0) + 1);
                                }
                            }
                            if (seen.has(entry.VerseNumber)) {
                                continue;
                            }
                            seen.add(entry.VerseNumber);
                            if (isVerse && !MusicSheetCalculator.embeddedVerseNumberPrefix.test(entry.Text)) {
                                firstEntries.get(instrument).push(entry);
                            }
                        }
                    }
                }
            }
        }
        for (const [instrument, entries] of firstEntries) {
            if (MusicSheetCalculator.verseLinesAreLanguageLines(lineLanguages.get(instrument))) {
                continue;
            }
            for (const entry of entries) {
                this.lyricVerseNumberFirstEntries.add(entry);
            }
        }
    }

    /** True when every verse line has a language and the lines do not all share one. lines: verse number -> language -> syllable count. */
    private static verseLinesAreLanguageLines(lines: Map<string, Map<string, number>>): boolean {
        if (lines.size < 2) {
            return false;
        }
        const languages: Set<string> = new Set<string>();
        for (const counts of lines.values()) {
            let best: string = undefined;
            let bestCount: number = 0;
            for (const [language, count] of counts) {
                if (count > bestCount) {
                    best = language;
                    bestCount = count;
                }
            }
            if (best === undefined) {
                return false;
            }
            languages.add(best);
        }
        return languages.size > 1;
    }

    protected calculateLyricsExtendsAndDashes(lyricsStaffEntries: GraphicalStaffEntry[]): void {
        // iterate again to create now the extend lines and dashes for words
        for (let idx: number = 0, len: number = lyricsStaffEntries.length; idx < len; ++idx) {
            const staffEntry: GraphicalStaffEntry = lyricsStaffEntries[idx];
            // set LyricEntryLabel RelativePosition
            for (let i: number = 0; i < staffEntry.LyricsEntries.length; i++) {
                const lyricEntry: GraphicalLyricEntry = staffEntry.LyricsEntries[i];
                // calculate LyricWord's Dashes and underscoreLine
                if (lyricEntry.ParentLyricWord &&
                    lyricEntry.ParentLyricWord.GraphicalLyricsEntries[lyricEntry.ParentLyricWord.GraphicalLyricsEntries.length - 1] !== lyricEntry) {
                    this.calculateSingleLyricWord(lyricEntry);
                }
                // and of the word begun by the second syllable of its elision ("ve a-mi-che": the dash to "mi")
                if (lyricEntry.NextLyricWord &&
                    lyricEntry.NextLyricWord.GraphicalLyricsEntries[lyricEntry.NextLyricWord.GraphicalLyricsEntries.length - 1] !== lyricEntry) {
                    this.calculateSingleLyricWord(lyricEntry, lyricEntry.NextLyricWord);
                }
                // calculate the underscore line extend if needed
                if (lyricEntry.LyricsEntry.extend) {
                    this.calculateLyricExtend(lyricEntry);
                }
                if (lyricEntry.LyricsEntry.elisionToNext) {
                    this.calculateLyricElisionToNext(lyricEntry, lyricsStaffEntries, idx);
                }
            }
        }
    }

    /**
     * The elision curve from a syllable to the next one of its verse on the next note (LyricsEntry.elisionToNext: Se tu m'ami
     * m21 and m67 "te‿a", Medium High MH17-U03), under the gap between them: from under the end of the syllable to under the
     * start of the next, at the extend lines' height, sagging by about a third of a space. It is drawn as short lyric lines
     * (StaffLine.LyricLines). Nothing is drawn when the next syllable is on another system. As in osmd-dart.
     */
    protected calculateLyricElisionToNext(lyricEntry: GraphicalLyricEntry, lyricsStaffEntries: GraphicalStaffEntry[], index: number): void {
        const verseNumber: string = lyricEntry.LyricsEntry.VerseNumber;
        const voice: Voice = lyricEntry.LyricsEntry.Parent?.ParentVoice;
        let next: GraphicalLyricEntry = undefined;
        for (let i: number = index + 1; i < lyricsStaffEntries.length && !next; i++) {
            next = lyricsStaffEntries[i].LyricsEntries.find((lyric: GraphicalLyricEntry) =>
                lyric.LyricsEntry.VerseNumber === verseNumber && lyric.LyricsEntry.Parent?.ParentVoice === voice);
        }
        const staffLine: StaffLine = lyricEntry.StaffEntryParent.parentMeasure.ParentStaffLine;
        if (!next || !staffLine || next.StaffEntryParent.parentMeasure.ParentStaffLine !== staffLine) {
            return;
        }
        const entryX: (entry: GraphicalStaffEntry) => number = (entry: GraphicalStaffEntry): number =>
            entry.parentMeasure.PositionAndShape.RelativePosition.x + entry.PositionAndShape.RelativePosition.x;
        const box: BoundingBox = lyricEntry.GraphicalLabel.PositionAndShape;
        const nextBox: BoundingBox = next.GraphicalLabel.PositionAndShape;
        const right: number = entryX(lyricEntry.StaffEntryParent) + box.RelativePosition.x + box.BorderRight;
        const left: number = entryX(next.StaffEntryParent) + nextBox.RelativePosition.x + nextBox.BorderLeft;
        // from under the last letter to under the first letter of the next one, at least a space wide
        let startX: number = right - 0.3;
        let endX: number = left + 0.3;
        const minimumWidth: number = 1.0;
        if (endX - startX < minimumWidth) {
            const middle: number = (startX + endX) / 2;
            startX = middle - minimumWidth / 2;
            endX = middle + minimumWidth / 2;
        }
        const y: number = box.RelativePosition.y - box.Size.height / 4;
        const sag: number = Math.min(0.45, Math.max(0.25, (endX - startX) * 0.15));
        const segments: number = 12;
        let previous: PointF2D = new PointF2D(startX, y);
        for (let i: number = 1; i <= segments; i++) {
            const t: number = i / segments;
            const point: PointF2D = new PointF2D(startX + (endX - startX) * t, y + sag * Math.sin(Math.PI * t));
            const line: GraphicalLine = new GraphicalLine(previous, point, this.rules.LyricUnderscoreLineWidth);
            line.colorHex = this.rules.DefaultColorLyrics;
            staffLine.LyricLines.push(line);
            previous = point;
        }
        if (this.staffLinesWithLyricWords.indexOf(staffLine) === -1) {
            this.staffLinesWithLyricWords.push(staffLine);
        }
    }

    /**
     * Calculate a single OctaveShift for a [[MultiExpression]].
     * @param sourceMeasure
     * @param multiExpression
     * @param measureIndex
     * @param staffIndex
     */
    protected calculateSingleOctaveShift(sourceMeasure: SourceMeasure, multiExpression: MultiExpression,
                                         measureIndex: number, staffIndex: number): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    /**
     * Calculate a single Pedal for a [[MultiExpression]].
     * @param sourceMeasure
     * @param multiExpression
     * @param measureIndex
     * @param staffIndex
     */
    protected abstract calculateSinglePedal(sourceMeasure: SourceMeasure, multiExpression: MultiExpression,
        measureIndex: number, staffIndex: number): void;

    /**
     * Updates the bottom lines with the space the pedals take, after all of them are placed by calculateSinglePedal().
     */
    protected abstract updateBottomLinesWithPedals(): void;

    /**
     * Calculate a single Wavy Line for a [[MultiExpression]].
     * @param sourceMeasure
     * @param multiExpression
     * @param measureIndex
     * @param staffIndex
     */
    protected abstract calculateSingleWavyLine(sourceMeasure: SourceMeasure, multiExpression: MultiExpression,
        measureIndex: number, staffIndex: number): void;

    /**
     * Calculate all the textual [[RepetitionInstruction]]s (e.g. dal segno) for a single [[SourceMeasure]].
     * @param repetitionInstruction
     * @param measureIndex
     */
    protected calculateWordRepetitionInstruction(repetitionInstruction: RepetitionInstruction,
                                                 measureIndex: number): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    /**
     * Calculate all the Mood and Unknown Expressions for a single [[MultiExpression]]: its words, drawn together in one label.
     * A verbal crescendo or diminuendo at the same position (e.g. "cresc.") is not part of the label: it's drawn as a dynamic
     * of its own (see calculateDynamicExpressions()).
     * @param multiExpression
     * @param measureIndex
     * @param staffIndex
     */
    protected calculateMoodAndUnknownExpression(multiExpression: MultiExpression, measureIndex: number, staffIndex: number): void {
        if ((multiExpression.MoodList.length > 0) || (multiExpression.UnknownList.length > 0)) {
            // words above and below the staff at the same time are drawn as one label each on their own side
            // (words drawn as a margin title of the system, see MusicSystem.marginTitles, are not placed again)
            const system: MusicSystem = this.graphicalMusicSheet.MeasureList[measureIndex][staffIndex]?.ParentStaffLine?.ParentMusicSystem;
            const notMarginTitle: (entry: MultiExpressionEntry) => boolean = (entry: MultiExpressionEntry): boolean =>
                !system || !(entry.expression instanceof UnknownExpression) || !system.isMarginTitle(entry.expression);
            // (nor words drawn left of the syllables of the verses)
            const verseCues: UnknownExpression[] = this.rules.RenderLyrics ? verseCueWords(
                multiExpression.SourceMeasureParent, staffIndex, multiExpression.Timestamp) : [];
            const groups: MultiExpressionEntry[][] = [];
            for (const side of multiExpression.getEntryGroupsByPlacement()) {
                const entries: MultiExpressionEntry[] = side.filter(entry => notMarginTitle(entry) &&
                    !verseCues.includes(entry.expression as UnknownExpression));
                this.placeEditorialBracketPair(multiExpression, entries, measureIndex, staffIndex);
                this.placeAccentParentheses(multiExpression, entries, measureIndex, staffIndex);
                if (entries.length === 0) {
                    continue;
                }
                const byFont: MultiExpressionEntry[][] = MusicSheetCalculator.wordsGroupsByFont(entries);
                if (byFont.length > 1 && MusicSheetCalculator.isWordsRow(entries)) {
                    this.calculateWordsRow(multiExpression, entries, measureIndex, staffIndex);
                    continue;
                }
                groups.push(...byFont);
            }
            for (const entries of MusicSheetCalculator.boldWordsOutermost(groups)) {
                if (!entries.some(MultiExpression.isMoodOrUnknownEntry)) {
                    // a verbal dynamic alone on its side ("cresc." below "allarg."): drawn as a dynamic (calculateDynamicExpressions())
                    continue;
                }
                this.calculateMoodAndUnknownExpressionEntries(multiExpression, entries, measureIndex, staffIndex);
            }
        }
    }

    /** Editorial brackets around one sign: a "[" and a "]" of one time and side enclose the sign there
     *  (inkInsideEditorialBrackets()) or the dynamic of that time (Haydn, Cello Concerto Hob. VIIb:1, ed. Pulkert: "[>]" I m1
     *  horns, a rest I m3 oboe, "[3]" II cadenza, "[fz]" III m134). Placed as words, both went beyond the sign, side by side
     *  ("[ ]"), or as "] [" when the "]" was written first. They are drawn left and right of the sign's ink, centred on it,
     *  and taken out of entries. Without such a sign they stay words, in the order their default-x gives them. Brackets
     *  written at a relative-x of their own are a row of words (isWordsRow()). As in osmd-dart. */
    private placeEditorialBracketPair(multiExpression: MultiExpression, entries: MultiExpressionEntry[], measureIndex: number,
                                      staffIndex: number): void {
        const only: (text: string) => MultiExpressionEntry = (text: string): MultiExpressionEntry => {
            const found: MultiExpressionEntry[] = entries.filter(entry =>
                entry.expression instanceof UnknownExpression && (entry.label ?? "").trim() === text);
            return found.length === 1 ? found[0] : undefined;
        };
        const open: MultiExpressionEntry = only("[");
        const close: MultiExpressionEntry = only("]");
        if (!open || !close) {
            return;
        }
        const at: number = entries.indexOf(open);
        const closeAt: number = entries.indexOf(close);
        const openX: number = (open.expression as UnknownExpression).defaultXXml;
        const closeX: number = (close.expression as UnknownExpression).defaultXXml;
        const bothX: boolean = openX !== undefined && closeX !== undefined;
        if (Math.abs(at - closeAt) !== 1 || MusicSheetCalculator.wordsRelativeX(open) !== 0 ||
            MusicSheetCalculator.wordsRelativeX(close) !== 0 || bothX && openX >= closeX) {
            return;
        }
        const measure: GraphicalMeasure = this.graphicalMusicSheet.MeasureList[measureIndex][staffIndex];
        const staffLine: StaffLine = measure?.ParentStaffLine;
        const placement: PlacementEnum = MultiExpression.getPlacementOfEntry(open);
        const above: boolean = placement === PlacementEnum.Above;
        if (!staffLine || !above && placement !== PlacementEnum.Below) {
            return;
        }
        const defaultY: number = (open.expression as UnknownExpression).wordsDefaultY;
        let ink: { left: number, right: number, top: number, bottom: number } = this.inkInsideEditorialBrackets(
            measure, multiExpression.Timestamp, above, above && defaultY < 0 && defaultY >= -40);
        if (!ink) {
            const dynamic: GraphicalInstantaneousDynamicExpression = this.sameTimeDynamic(staffLine, multiExpression, placement);
            if (dynamic?.Label) {
                const box: BoundingBox = dynamic.PositionAndShape;
                const reach: { left: number, right: number } = MusicSheetCalculator.dynamicGlyphReach(dynamic.Label.Label.text);
                ink = {
                    left: box.RelativePosition.x + box.BorderLeft - reach.left,
                    right: box.RelativePosition.x + box.BorderRight + reach.right,
                    top: box.RelativePosition.y + box.BorderTop,
                    bottom: box.RelativePosition.y + box.BorderBottom,
                };
            }
        }
        // (a rest and nothing else: "[rest]" I m100 basses, written below)
        ink ??= this.inkInsideEditorialBrackets(measure, multiExpression.Timestamp, above, true);
        if (!ink) {
            if (bothX && closeAt < at) {
                entries[closeAt] = open;
                entries[at] = close;
            }
            return;
        }
        entries.splice(Math.min(at, closeAt), 2);
        this.drawEditorialBrackets(multiExpression, open, close, placement, measure, ink);
    }

    /** Parentheses around the accents of several notes: a "(" and a ")" at the times of two notes of a measure, with an accent on
     *  their side at every note from the one to the other, enclose those accents, as printed "(> > >)" (Wieniawski, Rêverie, viola
     *  m91, m92). Placed as words, the "(" stood before the notehead, or both went onto the dashed line under the accents, into
     *  the dynamic there. They are drawn left of the first accent and right of the last one and taken out of entries. As in
     *  osmd-dart. */
    private placeAccentParentheses(multiExpression: MultiExpression, entries: MultiExpressionEntry[], measureIndex: number,
                                   staffIndex: number): void {
        const measure: GraphicalMeasure = this.graphicalMusicSheet.MeasureList[measureIndex][staffIndex];
        const expressions: MultiExpression[] = multiExpression.SourceMeasureParent?.StaffLinkedExpressions[staffIndex] ?? [];
        for (const entry of entries.slice()) {
            const text: string = (entry.label ?? "").trim();
            if (text !== "(" && text !== ")" || !(entry.expression instanceof UnknownExpression) || !measure?.ParentStaffLine) {
                continue;
            }
            const opens: boolean = text === "(";
            const placement: PlacementEnum = MultiExpression.getPlacementOfEntry(entry);
            // the nearest of the other parentheses there: this one's partner
            const times: Fraction[] = expressions
                .filter(other => opens ? multiExpression.Timestamp.lt(other.Timestamp) : other.Timestamp.lt(multiExpression.Timestamp))
                .filter(other => other.UnknownList.some(words =>
                    /^[()]$/.test(words.Label.trim()) && words.Placement === placement &&
                    (words.Label.trim() === "(") !== opens))
                .map(other => other.Timestamp)
                .sort((a, b) => (a.RealValue - b.RealValue) * (opens ? 1 : -1));
            if (times.length === 0) {
                continue;
            }
            const [first, last]: Fraction[] = opens ? [multiExpression.Timestamp, times[0]] : [times[0], multiExpression.Timestamp];
            const enclosed: GraphicalStaffEntry[] = measure.staffEntries.filter(staffEntry =>
                !staffEntry.relInMeasureTimestamp.lt(first) && !last.lt(staffEntry.relInMeasureTimestamp));
            if (enclosed.length < 2 || !enclosed.every(staffEntry => staffEntry.graphicalVoiceEntries.some(gve =>
                gve.parentVoiceEntry.Articulations.some(articulation => articulation.placementXml === placement &&
                    (articulation.articulationEnum === ArticulationEnum.accent ||
                     articulation.articulationEnum === ArticulationEnum.strongaccent))))) {
                continue;
            }
            const ink: { left: number, right: number, top: number, bottom: number } = this.inkInsideEditorialBrackets(
                measure, multiExpression.Timestamp, placement === PlacementEnum.Above, false);
            if (ink) {
                entries.splice(entries.indexOf(entry), 1);
                this.drawEditorialBrackets(multiExpression, opens ? entry : undefined, opens ? undefined : entry, placement, measure, ink, 0.3);
            }
        }
    }

    /** Draws the brackets open and close (or one of them) left and right of ink, see placeEditorialBracketPair(); up to
     *  clearance nearer to the staff than it if a dynamic beside it is in their way (the "ff" after "(> > >)"). */
    private drawEditorialBrackets(multiExpression: MultiExpression, open: MultiExpressionEntry, close: MultiExpressionEntry,
                                  placement: PlacementEnum, measure: GraphicalMeasure,
                                  ink: { left: number, right: number, top: number, bottom: number }, clearance: number = 0): void {
        const staffLine: StaffLine = measure.ParentStaffLine;
        const above: boolean = placement === PlacementEnum.Above;
        const gap: number = 0.25;
        for (const entry of [open, close].filter(bracket => bracket)) {
            const opens: boolean = entry === open;
            const text: string = entry.label.trim();
            const [fontStyle, fontHeight] = this.wordsLabelStyle(text, [entry]);
            // (below, the label would hang from its position)
            const label: GraphicalLabel = this.createExpressionLabel(staffLine, text, fontStyle, PlacementEnum.Above, fontHeight,
                                                                     opens ? TextAlignmentEnum.RightCenter : TextAlignmentEnum.LeftCenter);
            label.SVGClass = "osmd-words";
            // centred on the sign, but around a small one (a staccato dot) not much nearer to the note than it: else over the
            //   notehead
            const centre: number = (ink.top + ink.bottom) / 2;
            const reach: number = 0.42 * fontHeight - gap;
            label.PositionAndShape.RelativePosition = new PointF2D(opens ? ink.left - gap : ink.right + gap,
                (above ? Math.min(centre, ink.bottom - reach) : Math.max(centre, ink.top + reach)) -
                0.16 * fontHeight); // (a bracket's ink is lower than the middle of its label)
            if (clearance > 0) {
                const box: BoundingBox = label.PositionAndShape;
                const side: number = above ? -1 : 1;
                const outerY: number = box.RelativePosition.y + (0.16 + side * 0.45) * fontHeight;
                const reaches: number[] = staffLine.AbstractExpressions
                    .filter(e => e instanceof GraphicalInstantaneousDynamicExpression && e.Placement === placement && e.Label)
                    .map(e => e.PositionAndShape)
                    .filter(d => d.RelativePosition.x + d.BorderLeft < box.RelativePosition.x + box.BorderRight &&
                        box.RelativePosition.x + box.BorderLeft < d.RelativePosition.x + d.BorderRight)
                    .map(d => side * (outerY - d.RelativePosition.y - (above ? d.BorderBottom : d.BorderTop)));
                box.RelativePosition.y -= side * Math.min(clearance, Math.max(0, ...reaches));
            }
            if (this.rules.ExpressionsUseXMLColor && entry.expression.ColorXML) {
                label.ColorXML = entry.expression.ColorXML;
            }
            const expression: GraphicalUnknownExpression = new GraphicalUnknownExpression(
                staffLine, label, placement, measure.parentSourceMeasure, multiExpression);
            expression.besideDynamic = true; // (stays at its sign)
            expression.updateSkyBottomLine();
        }
    }

    /** The ink (units, from the staff line's left and top line) of the sign that editorial brackets at timestamp above (or
     *  below) the staff enclose, see placeEditorialBracketPair(); undefined if there is none. */
    protected inkInsideEditorialBrackets(measure: GraphicalMeasure, timestamp: Fraction, above: boolean, withinStaff: boolean):
        { left: number, right: number, top: number, bottom: number } {
        return undefined;
    }

    /** The words of one time, by font (wordsGroupsByFont()), in the order they are placed in, each beyond the ones before: bold
     *  words above the staff (a tempo: "Molto sostenuto.") after the italic ones there ("espress."), as a tempo is printed above
     *  the expression of its first note (Reger, Suites Op. 131d No. 1: I m1, II m54). Same as osmd-dart. */
    public static boldWordsOutermost(groups: MultiExpressionEntry[][]): MultiExpressionEntry[][] {
        const isAbove: (entries: MultiExpressionEntry[], style: FontStyles) => boolean = (entries, style): boolean =>
            entries.length > 0 && MultiExpression.getPlacementOfEntry(entries[0]) === PlacementEnum.Above &&
            MultiExpression.getFontstyleOfEntry(entries[0]) === style;
        const lastItalic: number = groups.map(entries => isAbove(entries, FontStyles.Italic)).lastIndexOf(true);
        const moved: MultiExpressionEntry[][] = groups.filter((entries, i) => i < lastItalic && isAbove(entries, FontStyles.Bold));
        if (moved.length === 0) {
            return groups;
        }
        const rest: MultiExpressionEntry[][] = groups.filter(entries => !moved.includes(entries));
        rest.splice(rest.indexOf(groups[lastItalic]) + 1, 0, ...moved);
        return rest;
    }

    /** Whether a measure ending in style (double, final, repeat barline) keeps its words before that barline
     *  (see keepWordsBeforeStrongBarline()). */
    public static isStrongBarline(style: SystemLinesEnum): boolean {
        switch (style) {
            case SystemLinesEnum.DoubleThin:
            case SystemLinesEnum.ThinBold:
            case SystemLinesEnum.DotsThinBold:
            case SystemLinesEnum.DotsBoldBoldDots:
            case SystemLinesEnum.Bold:
            case SystemLinesEnum.BoldThin:
            case SystemLinesEnum.DoubleBold:
                return true;
            default:
                return false;
        }
    }

    /** The barline measure ends with (a backward repeat without a bar-style is drawn as dots, thin and thick line). */
    public static endingBarline(measure: SourceMeasure): SystemLinesEnum {
        if (!measure) {
            return undefined;
        }
        return measure.endsWithLineRepetition() ? SystemLinesEnum.DotsThinBold : measure.endingBarStyleEnum;
    }

    /** Distance (units) from the end of a measure ending in style where its words end: the barline's width and half a unit. */
    public static wordsBarlineMargin(style: SystemLinesEnum): number {
        switch (style) {
            case SystemLinesEnum.DotsThinBold:
            case SystemLinesEnum.DotsBoldBoldDots:
                return 2.0;
            case SystemLinesEnum.ThinBold:
            case SystemLinesEnum.BoldThin:
            case SystemLinesEnum.DoubleBold:
                return 1.5;
            case SystemLinesEnum.DoubleThin:
            case SystemLinesEnum.Bold:
                return 1.2;
            default:
                return 1.0;
        }
    }

    /** The text of a words label made of entries (see MultiExpression.getEntryGroupsByPlacement()). */
    public static combinedWordsText(entries: MultiExpressionEntry[]): string {
        let text: string = "";
        for (const entry of entries) {
            if (entry.prefix !== "") {
                text = text === "" ? entry.prefix : text + " " + entry.prefix;
            }
            text = text === "" ? entry.label : text + " " + entry.label;
        }
        return text;
    }

    /** Visible left and right edge of a words label relative to its anchor x, aligned as calculateLabel() aligns it
     *  (below: from the anchor, above: centered on it). */
    public wordsLabelExtent(text: string, fontStyle: FontStyles, placement: PlacementEnum, fontHeight: number): [number, number] {
        const box: BoundingBox = this.wordsLabelBox(text, fontStyle, placement, fontHeight);
        return [box.BorderLeft, box.BorderRight];
    }

    /** Whether words above the staff that start at x leave room for two dashes of their dashed line, which ends at dashesEndX;
     *  true without one. A word that starts at its note, not centered on it, lost the dashes of a short line (Pergolesi,
     *  Ogni pena più spietata, voice m126 "ritenuto assai - -"). */
    private hasRoomForDashesAfter(x: number, text: string, fontStyle: FontStyles, dashesEndX: number): boolean {
        if (dashesEndX === undefined) {
            return true;
        }
        const [left, right] = this.wordsLabelExtent(text, fontStyle, PlacementEnum.Above, this.rules.UnknownTextHeight);
        const dashesStartX: number = x + (right - left) * MusicSheetCalculator.labelMarginFactor + this.rules.ExpressionDashesTextDistance;
        return dashesEndX - this.rules.ExpressionDashesTextDistance - dashesStartX >=
            2 * this.rules.ExpressionDashesDashLength + this.rules.ExpressionDashesDashGap;
    }

    /** Factor on the margins of an expression's label (createExpressionLabel()). */
    private static readonly labelMarginFactor: number = 1.1;

    /** The box of the label of wordsLabelExtent(). */
    private wordsLabelBox(text: string, fontStyle: FontStyles, placement: PlacementEnum, fontHeight: number): BoundingBox {
        if (InstantaneousDynamicExpression.isWordsDrawnAsDynamic(text)) {
            fontStyle = FontStyles.BoldItalic;
            fontHeight = this.rules.ContinuousDynamicTextHeight;
        }
        const label: Label = new Label(text);
        label.fontStyle = fontStyle;
        label.fontHeight = fontHeight;
        const alignment: TextAlignmentEnum = placement === PlacementEnum.Below ? TextAlignmentEnum.LeftTop : TextAlignmentEnum.CenterBottom;
        const graphLabel: GraphicalLabel = new GraphicalLabel(label, fontHeight, alignment, this.rules);
        graphLabel.setLabelPositionAndShapeBorders();
        return graphLabel.PositionAndShape;
    }

    /** Distance (units) from the final barline to words drawn after it (wordsAfterFinalBarline()). */
    public static readonly endWordsGap: number = 1.0;

    /** Whether the words of `multiExpression` go after the final barline: they are at the end of the piece's last measure
     *  `sourceMeasure`, which has a key or time read after its last note, drawn as courtesy signs after the final barline
     *  (SourceMeasure.EndCourtesyKeys/EndCourtesyRhythms), and their <words> has a positive default-x: written that far right
     *  of the end of the measure, past its barline (Tchaikovsky Op.35 II m119: "Attacca subito" after the double barline,
     *  decision 2026-12-02). Words there without it stay before the barline (Couperin, Concerts royaux IV Forlane m60
     *  "au Rondeau pour finir.", 1722 review N-R13; user decision 2026-12-03). Same as osmd-dart.
     *  Also gates trailingWordsMinimumWidth() and the system's end overhang (endWordsWidth()). */
    public static wordsAfterFinalBarline(sourceMeasure: SourceMeasure, multiExpression: MultiExpression): boolean {
        if (!sourceMeasure || (sourceMeasure.EndCourtesyKeys.size === 0 && sourceMeasure.EndCourtesyRhythms.size === 0)) {
            return false;
        }
        return multiExpression.UnknownList.some((e: UnknownExpression): boolean => (e.defaultXXml ?? 0) > 0) &&
            !multiExpression.Timestamp.lt(sourceMeasure.Duration);
    }

    /** Font style and height of a words label `text` made of `entries`, as calculateMoodAndUnknownExpressionEntries() draws
     *  it: words that are a dynamic's name are drawn like a dynamic, bold italic, its height (see
     *  InstantaneousDynamicExpression.isWordsDrawnAsDynamic()); other words at their font-size relative to the score's usual
     *  words size. */
    public wordsLabelStyle(text: string, entries: MultiExpressionEntry[]): [FontStyles, number] {
        if (InstantaneousDynamicExpression.isWordsDrawnAsDynamic(text)) {
            return [FontStyles.BoldItalic, this.rules.ContinuousDynamicTextHeight];
        }
        return [MultiExpression.getFontstyleOfEntry(entries[0]), this.rules.UnknownTextHeight * this.wordsFontScale(
            (entries.map(e => e.expression).find(e => e instanceof UnknownExpression) as UnknownExpression)?.fontSizeXml)];
    }

    /** The width (units) from the final barline of `sourceMeasure` to the end of the widest words label drawn after it
     *  (wordsAfterFinalBarline()), 0 without such words. Given to the MusicSystemBuilder (endWordsWidth). */
    public endWordsWidth(sourceMeasure: SourceMeasure): number {
        let width: number = 0;
        for (const staffExpressions of sourceMeasure.StaffLinkedExpressions) {
            for (const multiExpression of staffExpressions) {
                if (!MusicSheetCalculator.wordsAfterFinalBarline(sourceMeasure, multiExpression)) {
                    continue;
                }
                for (const entries of multiExpression.getEntryGroupsByPlacement()) {
                    if (entries.length === 0) {
                        continue;
                    }
                    const text: string = MusicSheetCalculator.combinedWordsText(entries);
                    const [fontStyle, fontHeight] = this.wordsLabelStyle(text, entries);
                    const [left, right] = this.wordsLabelExtent(text, fontStyle, MultiExpression.getPlacementOfEntry(entries[0]),
                                                                fontHeight);
                    width = Math.max(width, MusicSheetCalculator.endWordsGap + right - left);
                }
            }
        }
        return width;
    }

    /** The width (units) of a measure ending its staff line that the widest words
     *  label of the measure column `measures` needs to be drawn inside it, 0 without words. Given to the MusicSystemBuilder
     *  (lastMeasureWordsWidth): calculateLabel() moves words past the end of the staff line left, until their margin ends there, over the barline before a
     *  narrow last measure (Kern, Ol' Man River m9 "Con sentimento"). Same as osmd-dart. */
    public lastMeasureWordsWidth(measures: GraphicalMeasure[]): number {
        let width: number = 0;
        for (const measure of measures) {
            const sourceMeasure: SourceMeasure = measure.parentSourceMeasure;
            const staffExpressions: MultiExpression[] = sourceMeasure?.StaffLinkedExpressions[measure.ParentStaff.idInMusicSheet];
            if (!staffExpressions) {
                continue;
            }
            const style: SystemLinesEnum = MusicSheetCalculator.endingBarline(sourceMeasure);
            const margin: number = MusicSheetCalculator.wordsBarlineMargin(MusicSheetCalculator.isStrongBarline(style) ? style : undefined);
            // (after the lines of a begin repeat, where they start: Kern, Why Do I Love You, piano m150 "dolce, con espressione")
            const repeat: number = sourceMeasure.beginsWithLineRepetition() ? measure.beginInstructionsWidth : 0;
            for (const multiExpression of staffExpressions) {
                if ((multiExpression.MoodList.length === 0 && multiExpression.UnknownList.length === 0) ||
                    MusicSheetCalculator.wordsAfterFinalBarline(sourceMeasure, multiExpression)) {
                    continue;
                }
                for (const entries of multiExpression.getEntryGroupsByPlacement()) {
                    if (entries.length === 0) {
                        continue;
                    }
                    const text: string = MusicSheetCalculator.combinedWordsText(entries);
                    const [fontStyle, fontHeight] = this.wordsLabelStyle(text, entries);
                    const box: BoundingBox = this.wordsLabelBox(text, fontStyle, MultiExpression.getPlacementOfEntry(entries[0]), fontHeight);
                    const end: number = Math.max(box.BorderRight + margin,
                                                 // as calculateLabel() ends it
                                                 box.BorderMarginRight * MusicSheetCalculator.labelMarginFactor + this.rules.MeasureRightMargin);
                    width = Math.max(width, repeat + end - box.BorderLeft);
                }
            }
        }
        // the tempo words too, which are drawn by the same rule (Rachmaninoff, Cello Sonata Op.19 II m33 "Un poco meno mosso.": over
        //   the measure before it at the end of a system)
        for (const multiTempoExpression of measures[0]?.parentSourceMeasure?.TempoExpressions ?? []) {
            for (const entry of multiTempoExpression.EntriesList) {
                const expression: AbstractTempoExpression = entry.Expression;
                if (!entry.label?.trim() ||
                    expression instanceof InstantaneousTempoExpression && (expression.isMetronomeMark || !expression.printObject)) {
                    continue;
                }
                // (below the staff they start at their note instead of being centered on it, and clear of the barline between the
                //   staves: Joachim, Hebräische Melodien Op.9 III m117 "immer langsamer" began over the barline before it)
                const box: BoundingBox = this.wordsLabelBox(entry.label, expression.fontStyle ?? multiTempoExpression.getFontstyleOfFirstEntry(),
                                                            expression.Placement, this.rules.UnknownTextHeight);
                width = Math.max(width, box.BorderMarginRight * MusicSheetCalculator.labelMarginFactor + this.rules.MeasureRightMargin -
                    box.BorderLeft + (expression.Placement === PlacementEnum.Below ? this.rules.MeasureLeftMargin : 0));
            }
        }
        // (with the metronome mark on their line, placeTempoRow(): Rachmaninoff, Cello Sonata Op.19 IV m137, m151)
        return Math.max(width, this.tempoRowsWidth(measures[0]));
    }

    /** The width (units) the widest tempo row of the column of `measure` (placeTempoRow()) needs from the start of its measure to the
     *  end of the staff line, 0 without one. Given to the MusicSystemBuilder. Same as osmd-dart. */
    public tempoRowsWidth(measure: GraphicalMeasure): number {
        let width: number = 0;
        for (const multiTempoExpression of measure?.parentSourceMeasure?.TempoExpressions ?? []) {
            for (const entry of multiTempoExpression.EntriesList) {
                const mark: InstantaneousTempoExpression = entry.Expression.sameDirectionMark as InstantaneousTempoExpression;
                if (this.hasTempoRow(mark)) {
                    width = Math.max(width, this.rules.MeasureRightMargin +
                        this.measureTempoRow(mark, mark.wordsBefore.concat(mark.wordsAfter), this.metronomeMarkWidth(mark)).width);
                }
            }
        }
        return width;
    }

    /** The x (staff line units) of the left edge of words drawn after the final barline of `measure`
     *  (wordsAfterFinalBarline()): the start of the courtesy signs' extra measure after it, plus endWordsGap. Undefined
     *  when the words don't go there or the staff line has no such measure. */
    private wordsAfterFinalBarlineX(measure: GraphicalMeasure, staffLine: StaffLine, multi: MultiExpression): number | undefined {
        if (!MusicSheetCalculator.wordsAfterFinalBarline(measure?.parentSourceMeasure, multi)) {
            return undefined;
        }
        const index: number = staffLine.Measures.indexOf(measure);
        const extra: GraphicalMeasure = index >= 0 ? staffLine.Measures[index + 1] : undefined;
        if (!extra?.IsExtraGraphicalMeasure) {
            return undefined;
        }
        return extra.PositionAndShape.RelativePosition.x + MusicSheetCalculator.endWordsGap;
    }

    /** Words don't start left of their measure: words above are centered on their note, and a long label at the start
     *  of a narrow measure ran over the barline before it (Monteverdi, Lasciatemi morire!, piano m17 "cresc. assai").
     *  Words in a measure that ends the staff line or ends with a double, final or repeat barline also end
     *  wordsBarlineMargin() before its end (Couperin, Concerts royaux II Échos m16 "fin." at the last beat, before the
     *  repeat sign; IV Forlane m60 "au Rondeau pour finir." at the final barline). They are moved left, but not left of
     *  the measure's start. Words after the last note (e.g. at the time of a key change drawn after it) start at that
     *  note: the measure is wide enough for them from there (VexFlowMusicSheetCalculator.trailingWordsMinimumWidth()).
     *  Same rule as osmd-dart. */
    private keepWordsBeforeStrongBarline(measure: GraphicalMeasure, staffLine: StaffLine, x: number, timestamp: Fraction,
                                         text: string, fontStyle: FontStyles, placement: PlacementEnum, fontHeight: number): number {
        const measureX: number = measure.PositionAndShape.RelativePosition.x;
        if (!timestamp.lt(measure.parentSourceMeasure.Duration) && !/[\p{L}\p{N}]/u.test(text)) {
            // a sign without words at the end of the measure marks its barline, before which it is printed (Vieuxtemps, Elegie Op.30,
            //   piano m110, m113: the "(†)" around the three measures a violinist leaves out stood in m111 and m114)
            const barline: SystemLinesEnum = MusicSheetCalculator.endingBarline(measure.parentSourceMeasure);
            return measureX + measure.PositionAndShape.Size.width - this.wordsLabelExtent(text, fontStyle, placement, fontHeight)[1] -
                (MusicSheetCalculator.isStrongBarline(barline) ? MusicSheetCalculator.wordsBarlineMargin(barline) : 0.5);
        }
        // (the room after a time signature ends to the right of the first note's left edge: words there start at the note, not
        //   after it, as if at the next one; Rachmaninoff, Cello Sonata Op.19 II m1, m69: the pizz. over the first eighth)
        const firstNote: GraphicalStaffEntry = measure.staffEntries.find(
            entry => entry.graphicalVoiceEntries.some(gve => gve.notes.length > 0 && !gve.parentVoiceEntry.IsGrace));
        const timeSignature: boolean = measure.parentSourceMeasure.FirstInstructionsStaffEntries[measure.ParentStaff.idInMusicSheet]
            ?.Instructions.some(instruction => instruction instanceof RhythmInstruction);
        const start: number = measureX + (timeSignature && firstNote ?
            Math.min(measure.beginInstructionsWidth, firstNote.PositionAndShape.RelativePosition.x - 0.6) : measure.beginInstructionsWidth);
        const [left, right] = this.wordsLabelExtent(text, fontStyle, placement, fontHeight);
        const style: SystemLinesEnum = MusicSheetCalculator.endingBarline(measure.parentSourceMeasure);
        const strongBarline: boolean = MusicSheetCalculator.isStrongBarline(style);
        const withNotes: GraphicalStaffEntry[] = measure.staffEntries.filter(
            entry => entry.graphicalVoiceEntries.some(gve => gve.notes.length > 0));
        const lastNote: GraphicalStaffEntry = withNotes[withNotes.length - 1];
        const afterLastNote: boolean = lastNote && timestamp.gt(lastNote.relInMeasureTimestamp);
        if (!strongBarline && staffLine.Measures[staffLine.Measures.length - 1] !== measure) {
            // between the staves of an instrument, whose barline goes through there, words that end at the barline or a little past
            //   it end before it (Kern, Why Do I Love You, piano m183 "Magnolia exit."); longer ones go over it.
            //   Words after the last note have no note to stay at (Kern, All the Things You Are, piano m54 "rall.").
            const staves: Staff[] = measure.ParentStaff.ParentInstrument.Staves;
            const barlineX: number = measureX + measure.PositionAndShape.Size.width;
            const outerStaff: Staff = placement === PlacementEnum.Below ? staves[staves.length - 1] : staves[0];
            if (outerStaff !== measure.ParentStaff && x + right > barlineX - MusicSheetCalculator.wordsPlainBarlineGap &&
                x + right < barlineX + (afterLastNote ?
                    MusicSheetCalculator.wordsAfterLastNoteBarlineReach : MusicSheetCalculator.wordsPlainBarlineReach)) {
                x = barlineX - MusicSheetCalculator.wordsPlainBarlineGap - right;
            }
            // (and start as far after the one before it, or in the middle: Elgar, Salut d'amour, piano m69: the c of "colla parte"
            //   lay on the barline)
            const spare: number = measure.PositionAndShape.Size.width - (right - left);
            const gap: number = outerStaff === measure.ParentStaff || staffLine.Measures[0] === measure ? 0 :
                spare < 0 ? MusicSheetCalculator.wordsPlainBarlineGap : Math.min(MusicSheetCalculator.wordsPlainBarlineGap, spare / 2);
            return Math.max(x, start - left, measureX + gap - left);
        }
        if (strongBarline) {
            if (afterLastNote) {
                x = Math.min(x, measureX + lastNote.PositionAndShape.RelativePosition.x);
            }
        }
        const limit: number = measureX + measure.PositionAndShape.Size.width -
            MusicSheetCalculator.wordsBarlineMargin(strongBarline ? style : undefined);
        const partStaves: Staff[] = measure.ParentStaff.ParentInstrument.Staves;
        const betweenStaves: boolean =
            (placement === PlacementEnum.Below ? partStaves[partStaves.length - 1] : partStaves[0]) !== measure.ParentStaff;
        // (between the staves off the barline before them, as above; as far from the one at the end where there is little room)
        const room: number = measure.PositionAndShape.Size.width - (right - left);
        const afterBarline: number = betweenStaves && !strongBarline && room >= 0 && staffLine.Measures[0] !== measure ?
            measureX + Math.min(MusicSheetCalculator.wordsPlainBarlineGap, room / 2) - left : start - left;
        if (x + right <= limit) {
            return Math.max(x, start - left, afterBarline);
        }
        // Between the staves of an instrument, whose barlines go through there, words a little too long for the measure stand
        //   in the middle between them (Kern, Why Do I Love You, piano m183 "Magnolia exit.").
        if (strongBarline && staffLine.Measures[staffLine.Measures.length - 1] !== measure &&
            !measure.parentSourceMeasure.beginsWithLineRepetition() && betweenStaves) {
            const spare: number = measure.PositionAndShape.Size.width - MusicSheetCalculator.wordsBetweenBarlinesGap - (right - left);
            if (spare >= 0) {
                return Math.max(Math.min(measureX + spare / 2, start) - left, limit - right);
            }
        }
        return Math.max(limit - right, Math.min(x, start - left), start - left, afterBarline);
    }

    /** Whether words between the staves of an instrument at `x` fill the staff line's last measure but for a little room at both
     *  barlines (keepWordsBeforeStrongBarline()): calculateLabel(), which ends them with their margin before the end of the line,
     *  would move them onto the barline before them. Same as osmd-dart. */
    private fillsLastMeasure(measure: GraphicalMeasure, staffLine: StaffLine, x: number, text: string, fontStyle: FontStyles,
                             placement: PlacementEnum, fontHeight: number): boolean {
        const staves: Staff[] = measure.ParentStaff.ParentInstrument.Staves;
        if (staffLine.Measures[staffLine.Measures.length - 1] !== measure || staffLine.Measures[0] === measure ||
            (placement === PlacementEnum.Below ? staves[staves.length - 1] : staves[0]) === measure.ParentStaff) {
            return false;
        }
        const [left, right] = this.wordsLabelExtent(text, fontStyle, placement, fontHeight);
        const start: number = measure.PositionAndShape.RelativePosition.x;
        const end: number = start + measure.PositionAndShape.Size.width;
        return x + right <= end && end - this.rules.MeasureRightMargin - (right - left) * MusicSheetCalculator.labelMarginFactor <
            start + MusicSheetCalculator.wordsPlainBarlineGap;
    }

    /** The x of words in the staff line's last measure that would start before the note that sounds at their time, over the one
     *  before it, if they ended at the staff line's end (keepWordsBeforeStrongBarline()): they start at that note and reach into the
     *  page's right margin (Sullivan, The Sun Whose Rays, piano m17 "a tempo." during the last chord). Undefined for other words,
     *  also for those too long for the margin. Between the staves of an instrument or at a double, final or repeat barline words
     *  don't go over it. Same as osmd-dart. */
    private wordsOverStaffEndX(measure: GraphicalMeasure, staffLine: StaffLine, x: number, timestamp: Fraction, text: string,
                               fontStyle: FontStyles, placement: PlacementEnum, fontHeight: number): number | undefined {
        const staves: Staff[] = measure.ParentStaff.ParentInstrument.Staves;
        if (staffLine.Measures[staffLine.Measures.length - 1] !== measure ||
            MusicSheetCalculator.isStrongBarline(MusicSheetCalculator.endingBarline(measure.parentSourceMeasure)) ||
            (placement === PlacementEnum.Below ? staves[staves.length - 1] : staves[0]) !== measure.ParentStaff) {
            return undefined;
        }
        const entries: GraphicalStaffEntry[] = measure.staffEntries.filter(
            entry => entry.graphicalVoiceEntries.some(gve => gve.notes.length > 0 && !gve.parentVoiceEntry.IsGrace));
        const index: number = entries.filter(entry => !entry.relInMeasureTimestamp.gt(timestamp)).length - 1;
        if (index < 1) {
            return undefined;
        }
        const xOf: (i: number) => number = i =>
            measure.PositionAndShape.RelativePosition.x + entries[i].PositionAndShape.RelativePosition.x;
        const [left, right] = this.wordsLabelExtent(text, fontStyle, placement, fontHeight);
        const width: number = staffLine.PositionAndShape.Size.width;
        const inside: number = width - MusicSheetCalculator.wordsBarlineMargin(undefined) - right;
        if (x <= inside || inside + left >= xOf(index) - MusicSheetCalculator.wordsNoteReach) {
            return undefined;
        }
        const hanging: number = Math.min(x, width + this.rules.PageRightMargin - MusicSheetCalculator.wordsPageEdgeGap - right);
        // where they would stand within a staff line, or nearer to their note than to the one before
        return hanging === x && timestamp.gt(entries[index].relInMeasureTimestamp) ||
            hanging + left >= (xOf(index - 1) + xOf(index)) / 2 ? hanging : undefined;
    }

    /** How far (units) before its note's x words start that still read as at that note, and the room words in the page's right margin
     *  leave to its edge. */
    private static readonly wordsNoteReach: number = 1.2;
    private static readonly wordsPageEdgeGap: number = 0.2;

    /** Distance (units) before a plain barline between the staves of an instrument where words end that would end at it, and how far
     *  past it they would end at most. */
    private static readonly wordsPlainBarlineGap: number = 0.5;
    private static readonly wordsPlainBarlineReach: number = 2.0;
    private static readonly wordsAfterLastNoteBarlineReach: number = 2.5;
    /** How much less room (units) words that fill a measure between the staves of an instrument have than the measure is wide: the
     *  lines at its end. */
    private static readonly wordsBetweenBarlinesGap: number = 0.2;

    /** Words after the last note of the piece (e.g. "Fin" written after the final notes or with an offset to the end of
     *  the last measure) have no following staff entry to interpolate to. Anchor them at the measure's last staff entry
     *  instead of falling back to the start of the system. */
    private trailingExpressionX(measure: GraphicalMeasure, timestamp: Fraction): number | undefined {
        const last: GraphicalStaffEntry = measure.staffEntries[measure.staffEntries.length - 1];
        if (!last || timestamp.lte(last.getAbsoluteTimestamp())) {
            return undefined;
        }
        return measure.PositionAndShape.RelativePosition.x + last.PositionAndShape.RelativePosition.x;
    }

    /** Words at a time where their own staff has no note, but another staff of the same instrument has one in the same
     *  measure (e.g. "Fin" on the right hand on a beat only the left hand plays), are anchored at that note instead of
     *  being interpolated between their own staff's notes, which can put them next to the following measure's first note.
     *  With `anyInstrument` (tempo words, which are the whole system's, also "rall.", which is not read as a tempo expression),
     *  without one at the note or rest another instrument has at that time: the piano's "rall." under a chord held through the
     *  measure stood under the voice's third note, not at its second one, where it is written (Sullivan, Oh, Is There Not One
     *  Maiden Breast, full score m54). Same as osmd-dart. */
    private otherStaffSameTimeX(measures: GraphicalMeasure[], staffIndex: number, timestamp: Fraction,
                                anyInstrument: boolean = false): number | undefined {
        const containers: VerticalGraphicalStaffEntryContainer[] = this.graphicalMusicSheet.VerticalGraphicalStaffEntryContainers;
        const index: number = this.graphicalMusicSheet.GetInterpolatedIndexInVerticalContainers(timestamp);
        if (!(index >= 0) || index !== Math.floor(index) || index >= containers.length) {
            return undefined;
        }
        const container: VerticalGraphicalStaffEntryContainer = containers[index];
        const measure: GraphicalMeasure = measures[staffIndex];
        if (!measure || !container.AbsoluteTimestamp.Equals(timestamp) || container.StaffEntries[staffIndex]) {
            return undefined;
        }
        const instrument: Instrument = measure.ParentStaff.ParentInstrument;
        const system: MusicSystem = measure.ParentStaffLine?.ParentMusicSystem;
        let otherInstrumentX: number | undefined;
        for (let i: number = 0; i < container.StaffEntries.length && i < measures.length; i++) {
            const entry: GraphicalStaffEntry = container.StaffEntries[i];
            const otherMeasure: GraphicalMeasure = measures[i];
            if (i === staffIndex || !entry || !otherMeasure || entry.parentMeasure !== otherMeasure ||
                otherMeasure.ParentStaffLine?.ParentMusicSystem !== system) {
                continue;
            }
            const x: number = measure.PositionAndShape.RelativePosition.x + entry.PositionAndShape.RelativePosition.x;
            if (otherMeasure.ParentStaff.ParentInstrument === instrument) {
                return x;
            }
            if (anyInstrument && entry.graphicalVoiceEntries.some(gve => !gve.parentVoiceEntry.IsGrace) &&
                !MusicSheetCalculator.wholeMeasureRestEntry(entry, otherMeasure.parentSourceMeasure)) {
                otherInstrumentX ??= x;
            }
        }
        return otherInstrumentX;
    }

    /** The relative-x (tenths) of an entry's words, 0 without one. */
    private static wordsRelativeXOfExpression(e: GraphicalUnknownExpression): number {
        const expression: AbstractExpression = e.SourceExpression;
        return expression instanceof UnknownExpression ? expression.relativeXXml ?? 0 : 0;
    }

    private static wordsRelativeX(entry: MultiExpressionEntry): number {
        return entry.expression instanceof UnknownExpression ? entry.expression.relativeXXml ?? 0 : 0;
    }

    /** Whether the words of one side at one time (fonts of more than one label, see wordsGroupsByFont()) are written side by
     *  side: each in its own direction at a relative-x of its own, one of them not 0. They are drawn in one row then, each at
     *  its relative-x (calculateWordsRow()), not stacked by font: C.P.E. Bach, Concerto in A major Wq 172 III m158a, the bass
     *  cue "[", "♯ Fl.Conc." and "]" at relative-x -22, 0 and 22, the brackets larger (user decision 12-05). Same as
     *  osmd-dart. */
    private static isWordsRow(entries: MultiExpressionEntry[]): boolean {
        if (entries.length < 2 || !entries.every(MultiExpression.isMoodOrUnknownEntry) ||
            entries.some(entry => (entry.label ?? "").trim().length === 0 || entry.expression?.DashesEndMeasure !== undefined)) {
            return false;
        }
        const xs: number[] = entries.map(MusicSheetCalculator.wordsRelativeX);
        return new Set(xs).size === xs.length && xs.some(x => x !== 0);
    }

    /** Where an entry of words written side by side (isWordsRow()) goes from the anchor of their time: the shift of its label's
     *  anchor to its relative-x, aligned by its halign (left without one), and its label's left edge from there. */
    private wordsRowPlacement(entry: MultiExpressionEntry, placement: PlacementEnum): { offset: number, left: number } {
        const text: string = MusicSheetCalculator.combinedWordsText([entry]);
        const [fontStyle, fontHeight] = this.wordsLabelStyle(text, [entry]);
        const [left, right] = this.wordsLabelExtent(text, fontStyle, placement, fontHeight);
        const halign: string = (entry.expression as UnknownExpression)?.halignXml;
        const alignedEdge: number = halign === "center" ? (left + right) / 2 : halign === "right" ? right : left;
        const offset: number = MusicSheetCalculator.wordsRelativeX(entry) / 10 - alignedEdge;
        return { offset: offset, left: offset + left };
    }

    /** Draws words written side by side (isWordsRow()) in one row: each entry its own label at its relative-x from their time,
     *  aligned by its halign (left without one), all with their edge towards the staff on one line, as far out as the one
     *  that has to go farthest. Each is placed against what was placed before the row, not against the others of the row. */
    private calculateWordsRow(multiExpression: MultiExpression, entries: MultiExpressionEntry[], measureIndex: number,
                              staffIndex: number): void {
        const staffLine: StaffLine = this.graphicalMusicSheet.MeasureList[measureIndex][staffIndex]?.ParentStaffLine;
        if (!staffLine) {
            return;
        }
        const below: boolean = MultiExpression.getPlacementOfEntry(entries[0]) === PlacementEnum.Below;
        const calculator: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
        const line: () => number[] = () => below ? calculator.BottomLine : calculator.SkyLine;
        const restore: (values: number[]) => void = (values: number[]): void => {
            const current: number[] = line();
            for (let i: number = 0; i < current.length && i < values.length; i++) {
                current[i] = values[i];
            }
        };
        const before: number[] = line().slice();
        const row: GraphicalUnknownExpression[] = [];
        const ordered: MultiExpressionEntry[] = entries.slice().sort((a, b) =>
            MusicSheetCalculator.wordsRelativeX(a) - MusicSheetCalculator.wordsRelativeX(b));
        // the row starts no further left than its measure, as one: its words keep their distances
        const rowLeft: number = Math.min(...ordered.map(entry => this.wordsRowPlacement(entry, MultiExpression.getPlacementOfEntry(entry)).left));
        for (const entry of ordered) {
            restore(before);
            // (the others of the row are not words placed before it: keepWordsClearOfPlacedWords())
            const expressions: AbstractGraphicalExpression[] = staffLine.AbstractExpressions;
            const count: number = expressions.length;
            staffLine.AbstractExpressions = expressions.filter(e => !row.includes(e as GraphicalUnknownExpression));
            this.calculateMoodAndUnknownExpressionEntries(multiExpression, [entry], measureIndex, staffIndex,
                                                          { entry: entry, rowLeft: rowLeft });
            const added: AbstractGraphicalExpression[] = staffLine.AbstractExpressions.slice(count - row.length);
            staffLine.AbstractExpressions = expressions.concat(added);
            row.push(...added.filter(e => e instanceof GraphicalUnknownExpression) as GraphicalUnknownExpression[]);
        }
        restore(before);
        if (row.length === 0) {
            return;
        }
        this.keepWordsRowApart(row, measureIndex, staffIndex);
        for (const e of row) {
            e.wordsRow = row;
        }
        const edge: (e: GraphicalUnknownExpression) => number = (e: GraphicalUnknownExpression): number =>
            below ? e.Label.PositionAndShape.BorderMarginTop : e.Label.PositionAndShape.BorderMarginBottom;
        const at: number[] = row.map(e => e.Label.PositionAndShape.RelativePosition.y + edge(e));
        const common: number = below ? Math.max(...at) : Math.min(...at);
        for (const e of row) {
            e.Label.PositionAndShape.RelativePosition.y = common - edge(e);
            e.updateSkyBottomLine();
        }
    }

    /** Words written side by side (calculateWordsRow(), in the order of their relative-x) that their relative-x put closer
     *  than their texts are wide go apart: the one nearest their time (relative-x nearest 0) stays, the others move out
     *  to keep a little after (before) the text next to them, the row no further left than their measure: the bass cue "[",
     *  "♯ Fl.Conc." and "]" 2.2 spaces apart, its 12 pt "Fl.Conc." wider than that, had the brackets over the text.
     *  Same as osmd-dart. */
    private keepWordsRowApart(row: GraphicalUnknownExpression[], measureIndex: number, staffIndex: number): void {
        const gap: number = 0.2;
        const box: (i: number) => BoundingBox = (i: number): BoundingBox => row[i].Label.PositionAndShape;
        const xs: number[] = row.map(e => MusicSheetCalculator.wordsRelativeXOfExpression(e));
        let stay: number = 0;
        xs.forEach((x, i) => {
            if (Math.abs(x) < Math.abs(xs[stay])) {
                stay = i;
            }
        });
        const shifts: number[] = row.map(() => 0);
        for (let i: number = stay + 1; i < row.length; i++) {
            const previousRight: number = box(i - 1).RelativePosition.x + shifts[i - 1] + box(i - 1).BorderRight;
            shifts[i] = Math.max(0, previousRight + gap - (box(i).RelativePosition.x + box(i).BorderLeft));
        }
        for (let i: number = stay - 1; i >= 0; i--) {
            const nextLeft: number = box(i + 1).RelativePosition.x + shifts[i + 1] + box(i + 1).BorderLeft;
            shifts[i] = Math.min(0, nextLeft - gap - (box(i).RelativePosition.x + box(i).BorderRight));
        }
        if (shifts.every(shift => shift === 0)) {
            return;
        }
        const measure: GraphicalMeasure = this.graphicalMusicSheet.MeasureList[measureIndex][staffIndex];
        const measureStart: number = measure.PositionAndShape.RelativePosition.x + measure.beginInstructionsWidth;
        const firstLeft: number = box(0).RelativePosition.x + box(0).BorderLeft;
        const forward: number = Math.max(0, Math.min(firstLeft, measureStart) - (firstLeft + shifts[0]));
        row.forEach((e, i) => {
            e.Label.PositionAndShape.RelativePosition.x += shifts[i] + forward;
        });
    }

    /** The entries (one side's, see MultiExpression.getEntryGroupsByPlacement()) split into one label per font size,
     *  font style and default-y of their words, the higher default-y placed later (further out above the staff, nearer
     *  below it): Stamitz Viola Concerto No.2 m243 "Rondeau" (24 pt, bold, default-y 80) and "Solo" read "Solo Rondeau" in
     *  one small line (user decision 11-14). Words of one font and height stay one label. Same as osmd-dart. */
    private static wordsGroupsByFont(entries: MultiExpressionEntry[]): MultiExpressionEntry[][] {
        // (a mood word, "dolce", and words without font attributes read alike)
        const key: (entry: MultiExpressionEntry) => string = (entry: MultiExpressionEntry): string => {
            const expression: any = entry.expression;
            if (!(expression instanceof UnknownExpression)) {
                return "undefined|plain|0";
            }
            const style: string = expression.fontStyle === undefined || expression.fontStyle === FontStyles.Regular ? "plain" : `${expression.fontStyle}`;
            // (words in several fonts are a label of their own)
            const runs: string = expression.textRuns ? `|${entries.indexOf(entry)}` : "";
            return `${expression.fontSizeXml}|${style}|${expression.wordsDefaultY ?? 0}${runs}`;
        };
        // (blank words, as an exporter leaves them, go with the first label)
        const keyed: (entry: MultiExpressionEntry) => boolean = (entry: MultiExpressionEntry): boolean =>
            MultiExpression.isMoodOrUnknownEntry(entry) && (entry.label ?? "").trim().length > 0;
        const keys: string[] = [];
        for (const entry of entries) {
            if (keyed(entry) && !keys.includes(key(entry))) {
                keys.push(key(entry));
            }
        }
        if (keys.length < 2) {
            return [entries];
        }
        const groups: MultiExpressionEntry[][] = keys.map(() => []);
        for (const entry of entries) {
            groups[keyed(entry) ? keys.indexOf(key(entry)) : 0].push(entry);
        }
        const defaultY: (group: MultiExpressionEntry[]) => number = (group: MultiExpressionEntry[]): number =>
            (group.map(e => e.expression).find(e => e instanceof UnknownExpression) as UnknownExpression)?.wordsDefaultY ?? 0;
        const below: boolean = MultiExpression.getPlacementOfEntry(entries[0]) === PlacementEnum.Below;
        // a stable sort: the order read for the same height
        const order: number[] = groups.map((_, i) => i).sort((a, b) => {
            const c: number = below ? defaultY(groups[b]) - defaultY(groups[a]) : defaultY(groups[a]) - defaultY(groups[b]);
            return c !== 0 ? c : a - b;
        });
        return order.map(i => groups[i]);
    }

    /** The scale of words of fontSizeXml points: relative to the words size the score uses most (its body text stays as
     *  before), 1 without a size. Same as osmd-dart. */
    protected wordsFontScale(fontSizeXml: number): number {
        if (!(fontSizeXml > 0)) {
            return 1;
        }
        const sheet: any = this.graphicalMusicSheet.ParentMusicSheet;
        if (this.wordsFontSizeSheet !== sheet) {
            this.wordsFontSizeSheet = sheet;
            const counts: Map<number, number> = new Map<number, number>();
            for (const measure of sheet.SourceMeasures as SourceMeasure[]) {
                for (const staffExpressions of measure.StaffLinkedExpressions) {
                    for (const multi of staffExpressions) {
                        for (const entry of multi.EntriesList) {
                            const size: number = entry.expression instanceof UnknownExpression ? entry.expression.fontSizeXml : undefined;
                            if (size > 0) {
                                counts.set(size, (counts.get(size) ?? 0) + 1);
                            }
                        }
                    }
                }
            }
            let mode: number = undefined;
            counts.forEach((count: number, size: number) => {
                if (mode === undefined || count > counts.get(mode) || count === counts.get(mode) && size < mode) {
                    mode = size;
                }
            });
            this.wordsFontSizeMode = mode;
        }
        return this.wordsFontSizeMode === undefined ? 1 : fontSizeXml / this.wordsFontSizeMode;
    }
    private wordsFontSizeSheet: any;
    private wordsFontSizeMode: number;

    /** Calculates one words label of the given entries of multiExpression (see getEntryGroupsByPlacement()). */
    private calculateMoodAndUnknownExpressionEntries(multiExpression: MultiExpression, entries: MultiExpressionEntry[],
                                                     measureIndex: number, staffIndex: number,
                                                     inRow: { entry: MultiExpressionEntry, rowLeft: number } = undefined): void {
        // calculate absolute Timestamp
        const absoluteTimestamp: Fraction = multiExpression.AbsoluteTimestamp;
        const measures: GraphicalMeasure[] = this.graphicalMusicSheet.MeasureList[measureIndex];
        let relative: PointF2D = new PointF2D();

        const defaultYXml: number = (entries.find(entry => entry.expression instanceof UnknownExpression)
            ?.expression as UnknownExpression)?.defaultYXml;
        let combinedExprString: string  = "";
        for (let idx: number = 0, len: number = entries.length; idx < len; ++idx) {
            const entry: MultiExpressionEntry = entries[idx];
            if (entry.prefix !== "") {
                if (combinedExprString === "") {
                    combinedExprString += entry.prefix;
                } else {
                    combinedExprString += " " + entry.prefix;
                }
            }
            if (combinedExprString === "") {
                combinedExprString += entry.label;
            } else {
                combinedExprString += " " + entry.label;
            }
        }
        const staffLine: StaffLine = measures[staffIndex].ParentStaffLine;
        if (!staffLine) {
            log.debug("MusicSheetCalculator.calculateMoodAndUnknownExpression: staffLine undefined. Returning.");
            return;
        }
        const otherStaffX: number = this.otherStaffSameTimeX(measures, staffIndex, absoluteTimestamp,
                                                              ContinuousTempoExpression.isGradualTempoChange(combinedExprString));
        const ownMeasure: GraphicalMeasure = measures[staffIndex];
        // words of a measure inside a multiple rest measure, which is drawn for it (calculateMoodAndUnknownExpressions())
        const inMultiRest: boolean = ownMeasure.parentSourceMeasure !== multiExpression.SourceMeasureParent &&
            ownMeasure.parentSourceMeasure.multipleRestMeasures > 1;
        relative = inMultiRest ? relative : otherStaffX !== undefined ? new PointF2D(otherStaffX, 0) :
            this.takesTimeFromSystem(ownMeasure, multiExpression.Timestamp) ?
                new PointF2D(this.systemTimeX(ownMeasure, multiExpression.Timestamp,
                                              ownMeasure.PositionAndShape.RelativePosition.x + ownMeasure.PositionAndShape.BorderRight), 0) :
                this.getRelativePositionInStaffLineFromTimestamp(absoluteTimestamp, staffIndex, staffLine,
                                                                 staffLine?.isPartOfMultiStaffInstrument());
        // words at the end of the measure before a multiple rest measure that has words of its own start at its start, not at its
        //   middle: "Vi=" and "=de" at the two ends of the rest left out (Wieniawski, Violin Concerto No. 2 I m7-59)
        const nextMultiRest: GraphicalMeasure = multiExpression.Timestamp.lt(multiExpression.SourceMeasureParent.Duration) ? undefined :
            this.graphicalMusicSheet.MeasureList[measureIndex + 1]?.[staffIndex];
        const atMultiRestStart: boolean = nextMultiRest?.ParentStaffLine === staffLine &&
            nextMultiRest.parentSourceMeasure.multipleRestMeasures > 1 && this.multiRestWordsWidth(nextMultiRest.parentSourceMeasure) > 0;
        relative.x = inMultiRest ? 0 : MusicSheetCalculator.chordFrameXAt(ownMeasure, multiExpression.Timestamp) ?? relative.x;

        if (Math.abs(relative.x - 0) < 0.0001 && !inMultiRest) {
            relative.x = this.trailingExpressionX(measures[staffIndex], absoluteTimestamp) ??
                measures[staffIndex].beginInstructionsWidth + this.rules.RhythmRightMargin;
        }

        const [fontStyle, fontHeight] = this.wordsLabelStyle(combinedExprString, entries);
        const placement: PlacementEnum = MultiExpression.getPlacementOfEntry(entries[0]);
        if (entries.length === 1 && entries[0].expression?.DashesWithoutText) {
            // a bracket without a word: its line alone, from the time of its start (calculateExpressionDashes())
            const start: BoundingBox = new BoundingBox();
            start.RelativePosition = new PointF2D(relative.x, 0);
            this.addExpressionDashes(entries[0].expression, start, entries[0].expression.ColorXML, placement, staffLine, staffIndex,
                                     measureIndex);
            return;
        }
        if (inMultiRest) {
            const [left, right]: [number, number] = this.wordsLabelExtent(combinedExprString, fontStyle, placement, fontHeight);
            relative.x = this.xInMultiRest(ownMeasure, absoluteTimestamp, right - left + this.roomForSignAfter(multiExpression, ownMeasure.ParentStaff)) - left;
        } else if (atMultiRestStart && !inRow) {
            relative.x = nextMultiRest.PositionAndShape.RelativePosition.x + nextMultiRest.beginInstructionsWidth + 0.5 -
                this.wordsLabelExtent(combinedExprString, fontStyle, placement, fontHeight)[0];
        } else if (inRow) {
            // one of words written side by side (calculateWordsRow()): at its relative-x, aligned by its halign; the row starts
            //   no further left than the measure (see keepWordsBeforeStrongBarline())
            const ownMeasureStart: number = ownMeasure.PositionAndShape.RelativePosition.x + ownMeasure.beginInstructionsWidth;
            relative.x = Math.max(relative.x, ownMeasureStart - inRow.rowLeft) + this.wordsRowPlacement(inRow.entry, placement).offset;
        }
        if (!inRow && !inMultiRest && entries.length === 1 && (entries[0].expression as UnknownExpression)?.halignXml === "left") {
            relative.x += MusicSheetCalculator.wordsRelativeX(entries[0]) / 10;
        }
        const bracketBeforeNote: GraphicalLabel = inRow || inMultiRest ? undefined : this.placeOpeningBracketBeforeNote(measures[staffIndex], staffLine,
                                                                                    multiExpression.Timestamp, combinedExprString,
                                                                                    fontStyle, fontHeight);
        if (bracketBeforeNote) {
            const colorOfBracket: string = entries[0]?.expression.ColorXML;
            if (this.rules.ExpressionsUseXMLColor && colorOfBracket) {
                bracketBeforeNote.ColorXML = colorOfBracket;
            }
            // registers itself in staffLine.AbstractExpressions; beside its note, it takes no place in the sky (bottom) line
            new GraphicalUnknownExpression(staffLine, bracketBeforeNote, placement, measures[staffIndex]?.parentSourceMeasure,
                                           multiExpression);
            return undefined;
        }
        const afterFinalBarlineX: number = this.wordsAfterFinalBarlineX(measures[staffIndex], staffLine, multiExpression);
        const overStaffEndX: number = afterFinalBarlineX !== undefined || inRow || inMultiRest || atMultiRestStart ? undefined :
            this.wordsOverStaffEndX(measures[staffIndex], staffLine, relative.x, multiExpression.Timestamp,
                                    combinedExprString, fontStyle, placement, fontHeight);
        if (afterFinalBarlineX !== undefined) {
            relative.x = afterFinalBarlineX - this.wordsLabelExtent(combinedExprString, fontStyle, placement, fontHeight)[0];
        } else if (overStaffEndX !== undefined) {
            relative.x = overStaffEndX;
        } else if (!inRow && !inMultiRest && !atMultiRestStart) {
            relative.x = this.keepWordsBeforeStrongBarline(measures[staffIndex], staffLine, relative.x, multiExpression.Timestamp,
                                                           combinedExprString, fontStyle, placement, fontHeight);
        }
        const lastEntry: MultiExpressionEntry = entries[entries.length - 1];
        const insideStaffFromXml: boolean = this.rules.PlaceWordsInsideStafflineFromXml && defaultYXml < 0 && defaultYXml > -50;
        const besideDynamic: GraphicalLabel = insideStaffFromXml || lastEntry?.expression?.DashesEndMeasure || inRow || inMultiRest ||
            afterFinalBarlineX !== undefined ? undefined :
            this.placeWordsBesideSameTimeDynamic(multiExpression, staffLine, measures[staffIndex], combinedExprString,
                                                 fontStyle, placement, fontHeight, undefined, relative.x);
        const skyBottomCalc: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
        const lineBeforeLabel: number[] = (placement === PlacementEnum.Below ? skyBottomCalc.BottomLine : skyBottomCalc.SkyLine).slice();
        this.expressionTextRuns = entries.map(entry => entry.expression).find((expression): expression is UnknownExpression =>
            expression instanceof UnknownExpression && expression.textRuns && expression.Label === combinedExprString.trim())?.textRuns;
        const graphLabel: GraphicalLabel  = besideDynamic ?? this.calculateLabel(staffLine,
                                                                relative, combinedExprString,
                                                                fontStyle,
                                                                placement,
                                                                fontHeight,
                                                                undefined,
                                                                undefined,
                                                                this.expressionDashesEndX(lastEntry?.expression, staffLine, staffIndex),
                                                                // words after the final barline reach past the courtesy signs at the
                                                                //   end of the staff line, into the page's right margin
                                                                //   (MusicSystemBuilder.endWordsWidth), as do words at the last
                                                                //   note of the staff line
                                                                afterFinalBarlineX !== undefined || overStaffEndX !== undefined || !inRow &&
                                                                this.fillsLastMeasure(measures[staffIndex], staffLine, relative.x,
                                                                                      combinedExprString, fontStyle, placement, fontHeight));
        this.expressionTextRuns = undefined;
        graphLabel.SVGClass = "osmd-words";
        graphLabel.Enclosure = (entries[0]?.expression as UnknownExpression)?.enclosure;
        const colorXML: string = entries[0]?.expression.ColorXML;
        if (this.rules.ExpressionsUseXMLColor && colorXML) {
            graphLabel.ColorXML = colorXML;
        }
        graphLabel.Label.language = entries[0]?.expression.language;
        if (this.rules.PlaceWordsInsideStafflineFromXml) {
            if (defaultYXml < 0 && defaultYXml > -50) { // within staffline
                let newY: number = defaultYXml / 10; // OSMD units
                newY += this.rules.PlaceWordsInsideStafflineYOffset;
                graphLabel.PositionAndShape.RelativePosition.y = newY;
            }
        }

        // The words keep their label's margin (LabelMarginBorderFactor, about 0.2 units) clear of the sky (bottom) line, as a
        //   verbal dynamic's box does (calculateGraphicalVerbalContinuousDynamic()) and as osmd-dart places words: with the
        //   text itself at the line, words kept inside their measure (keepWordsBeforeStrongBarline()) moved onto the breath
        //   mark of their note and onto a slur and touched them (Bellini, Vaga luna, voice and piano m11 "più cresc.").
        if (!besideDynamic && (!this.rules.PlaceWordsInsideStafflineFromXml || !(defaultYXml < 0 && defaultYXml > -50))) {
            graphLabel.PositionAndShape.RelativePosition.y -= placement === PlacementEnum.Below ?
                graphLabel.PositionAndShape.BorderMarginTop : graphLabel.PositionAndShape.BorderMarginBottom;
        }
        if (!besideDynamic && (!this.rules.PlaceWordsInsideStafflineFromXml || !(defaultYXml < 0 && defaultYXml > -50))) {
            const isAbove: boolean = placement === PlacementEnum.Above;
            const withoutDashes: boolean = !lastEntry?.expression?.DashesEndMeasure;
            if (withoutDashes && this.wordsReach(graphLabel)[0] !== graphLabel.PositionAndShape.RelativePosition.x +
                graphLabel.PositionAndShape.BorderMarginLeft) {
                // a stacked figure reaches one line's margin to its sides (wordsReach()): calculateLabel() read the line under
                //   its whole margin box
                this.placeWordsAtLineInReach(staffLine, graphLabel, isAbove, lineBeforeLabel);
            }
            if (isAbove) {
                this.raiseDescendersOffSlurs(staffLine, graphLabel);
            }
            this.keepWordsClearOfPlacedWords(staffLine, graphLabel, isAbove);
            if (!inRow && withoutDashes) {
                this.moveFigureAsideOfPlacedWords(staffLine, graphLabel, isAbove, lineBeforeLabel);
            }
        }
        // registers itself in staffLine.AbstractExpressions (pushing it there again drew the words twice)
        const unknownExpression: GraphicalUnknownExpression = new GraphicalUnknownExpression(
            staffLine, graphLabel, placement, measures[staffIndex]?.parentSourceMeasure, multiExpression);
        unknownExpression.besideDynamic = besideDynamic !== undefined;
        if (!besideDynamic) {
            // calculateLabel reserved the label's margins where it first put it; the label reserves its text where it is placed
            //   now (GraphicalUnknownExpression.updateSkyBottomLine())
            const reserved: number[] = placement === PlacementEnum.Below ? skyBottomCalc.BottomLine : skyBottomCalc.SkyLine;
            for (let i: number = 0; i < reserved.length && i < lineBeforeLabel.length; i++) {
                reserved[i] = lineBeforeLabel[i];
            }
        }
        unknownExpression.updateSkyBottomLine();
        //    multiExpression); // TODO would be nice to hand over and save reference to original expression,
        //                         but MultiExpression is not an AbstractExpression.
        if (lastEntry?.expression) {
            this.addExpressionDashes(lastEntry.expression, graphLabel.PositionAndShape, graphLabel.ColorXML, placement, staffLine, staffIndex, measureIndex);
        }
        return undefined;
    }

    /** Words that are only an opening bracket, "(" or "[", at the time of a note open a bracket around it: the bracket is
     *  engraved right before the note, left of its accidental, at the height of its noteheads, not above or below the staff
     *  (Nielsen, Clarinet Concerto Op.57 m561, the tambourine's cue "(" before its eighth: drawn over the note, the words
     *  went onto its stem and flag). Returns the placed label, or undefined if the words are no such bracket or there is no
     *  note drawn at their time. As osmd-dart. */
    protected placeOpeningBracketBeforeNote(measure: GraphicalMeasure, staffLine: StaffLine, timestamp: Fraction, text: string,
                                            fontStyle: FontStyles, fontHeight: number): GraphicalLabel {
        if (text.trim() !== "(" && text.trim() !== "[") {
            return undefined;
        }
        const stave: any = (measure as any)?.getVFStave?.();
        if (!stave) {
            return undefined;
        }
        for (const staffEntry of measure.staffEntries) {
            if (!staffEntry.relInMeasureTimestamp?.Equals(timestamp)) {
                continue;
            }
            for (const gve of staffEntry.graphicalVoiceEntries) {
                const note: any = (gve as any).vfStaveNote;
                if (!note?.getKeyProps || !note.getNoteHeadBeginX || note.isRest?.() ||
                    gve.notes.every(n => !n.sourceNote.PrintObject)) {
                    continue;
                }
                const lines: number[] = note.getKeyProps().map((keyProps: any) => keyProps.line);
                const metrics: any = note.getMetrics();
                const leftPx: number = note.getNoteHeadBeginX() - (metrics.modLeftPx ?? 0) - (metrics.extraLeftPx ?? 0);
                // (10 px a unit, unitInPixels)
                const headY: number = (stave.getYForNote((Math.min(...lines) + Math.max(...lines)) / 2) - stave.getYForLine(0)) / 10;
                const label: GraphicalLabel = this.createExpressionLabel(staffLine, text.trim(), fontStyle, PlacementEnum.Above,
                                                                         fontHeight, TextAlignmentEnum.RightCenter);
                label.SVGClass = "osmd-words";
                label.PositionAndShape.RelativePosition = new PointF2D(
                    measure.PositionAndShape.RelativePosition.x + (leftPx - stave.getX()) / 10 - 0.3, headY);
                return label;
            }
        }
        return undefined;
    }

    /** Where the baseline of a label's first line of text is, relative to the label's position: the drawer puts the text's
     *  top at the position, shifted up by the text's height or half of it for a bottom or center alignment (see
     *  MusicSheetDrawer.drawLabel()), and draws the text with its baseline a font height below its top. */
    public static labelBaselineOffset(label: GraphicalLabel): number {
        const fontHeight: number = label.Label.fontHeight;
        const height: number = fontHeight * (0.2 + Math.max(1, label.TextLines?.length ?? 1));
        switch (label.Label.textAlignment) {
            case TextAlignmentEnum.LeftCenter:
            case TextAlignmentEnum.CenterCenter:
            case TextAlignmentEnum.RightCenter:
                return fontHeight - height / 2;
            case TextAlignmentEnum.LeftBottom:
            case TextAlignmentEnum.CenterBottom:
            case TextAlignmentEnum.RightBottom:
                return fontHeight - height;
            default:
                return fontHeight;
        }
    }

    /** Whether the "poco" `words` of a direction are the first of "poco a poco" written in separate directions, which belongs to the
     *  wedge from there on, not to the dynamic at its time: "pp" and "poco" under the wedge, not "poco pp" (Herbert, I'm Falling
     *  in Love with Someone, piano m37). Same as osmd-dart. */
    private static beginsPocoAPoco(multiExpression: MultiExpression | MultiTempoExpression, words: string): boolean {
        if (words.toLowerCase() !== "poco" || !(multiExpression instanceof MultiExpression)) {
            return false;
        }
        const expressions: MultiExpression[] =
            multiExpression.SourceMeasureParent?.StaffLinkedExpressions.find(staff => staff.includes(multiExpression)) ?? [];
        const next: MultiExpression = expressions.find(
            other => other.UnknownList.length > 0 && other.Timestamp.gt(multiExpression.Timestamp));
        return next !== undefined && /^a( poco)?$/i.test(next.UnknownList[0].Label.trim());
    }

    /**
     * Words and an instantaneous dynamic of the same staff, placement and time are one phrase, engraved on one line: the words
     * go on the dynamic's baseline, before it if they qualify it ("leggero e pp", "sempre p", see
     * wordsQualifyFollowingDynamic()), after it otherwise ("p e leggero", "p dolce") — Bellini, Malinconia, ninfa gentile,
     * piano m13; Parisotti, Lotti, Pur dicesti, piano m1; Bononcini, Deh più a me, piano m1, as in their sources. Before, the
     * words were placed at the bottom (sky) line, which the dynamic had raised there, and went under (over) it.
     * Words before the dynamic that would start left of the measure's first note (in any staff) start there, and the dynamic
     * follows them.
     * Instrument cues ("Viol.", "Solo") and words of several lines are not such words (isInstrumentCue()).
     * Returns the words' label, or undefined if there is no such dynamic or the words would run into another expression
     * there; the words are then placed as before.
     */
    protected placeWordsBesideSameTimeDynamic(multiExpression: MultiExpression | MultiTempoExpression, staffLine: StaffLine, measure: GraphicalMeasure,
                                              text: string, style: FontStyles, placement: PlacementEnum, fontHeight: number,
                                              dashesEndX?: number, x?: number): GraphicalLabel {
        // the words of one direction with the dynamic are joined with the dynamic's empty label (and an exporter's empty words,
        //   Gounod Méditation m33 "piu" + " " + f): "piu   "
        text = text.trim();
        if (!this.rules.PlaceWordsBesideSameTimeDynamic || !measure || text === "" || text.includes("\n") ||
            (placement !== PlacementEnum.Above && placement !== PlacementEnum.Below) || MusicSheetCalculator.isInstrumentCue(text) ||
            MusicSheetCalculator.beginsPocoAPoco(multiExpression, text)) {
            return undefined;
        }
        // Words qualifying a dynamic also go before one shortly after them (closelyFollowingDynamic()): "più" at the third beat
        //   and f half a beat later, printed "più f" (Schumann, Piano Quartet Op. 47 II m22 strings, m26 piano).
        let dynamic: GraphicalInstantaneousDynamicExpression = this.sameTimeDynamic(staffLine, multiExpression, placement) ??
            (MusicSheetCalculator.wordsQualifyFollowingDynamic(text) ?
                this.closelyFollowingDynamic(staffLine, multiExpression, placement) : undefined);
        const graphLabel: GraphicalLabel = this.createExpressionLabel(staffLine, text, style, placement, fontHeight);
        const box: BoundingBox = graphLabel.PositionAndShape;
        // Words that start at the end of a dynamic shortly before them go after it, too (dynamicEndingAtWords()).
        const ownLeft: number = !dynamic && x !== undefined ? x + box.BorderMarginLeft : undefined;
        if (ownLeft !== undefined) {
            dynamic = this.dynamicEndingAtWords(staffLine, multiExpression, placement, text, ownLeft);
        }
        if (!dynamic?.Label) {
            if (this.placeWordsBeforeWedge(multiExpression, staffLine, text, graphLabel, placement)) {
                return graphLabel;
            }
            // (not placed here: the caller makes the words' label, this one must not stay in the staff line)
            const siblings: BoundingBox[] = staffLine.PositionAndShape.ChildElements;
            siblings.splice(siblings.indexOf(box), 1);
            return undefined;
        }
        const dynamicBox: BoundingBox = dynamic.PositionAndShape;
        const dynamicLeft: number = dynamicBox.RelativePosition.x + dynamicBox.BorderMarginLeft;
        const dynamicRight: number = dynamicBox.RelativePosition.x + dynamicBox.BorderMarginRight;
        const width: number = box.BorderMarginRight - box.BorderMarginLeft;
        // the words' baseline on the dynamic's
        const dynamicBaseline: number = dynamicBox.RelativePosition.y + dynamic.Label.PositionAndShape.RelativePosition.y +
            MusicSheetCalculator.labelBaselineOffset(dynamic.Label);
        const y: number = dynamicBaseline - MusicSheetCalculator.labelBaselineOffset(graphLabel);
        // The wedges starting right after the dynamic (at its time, on its side) move their start with it when it moves after
        //   the words: "mezzo f" and a diminuendo from the f on (Schubert/Reger, Gretchen am Spinnrade m8, m37).
        const followingWedges: GraphicalContinuousDynamicExpression[] = this.wedgesStartingAfter(staffLine, dynamic, placement);
        // The wedges that end at the dynamic end before the words that go left of it: "< poco f" (Brahms, Sonata Op.120 No.2 I
        //   piano m87). The words lay on the wedge, or went under the dynamic. Same as osmd-dart.
        const entries = multiExpression.EntriesList;
        const postposed = entries.some(e => e.expression instanceof UnknownExpression &&
            e.expression.halignXml === "left" && e.expression.relativeXXml > 0 && e.label?.trim() === text);
        const beforeDynamic = MusicSheetCalculator.wordsQualifyFollowingDynamic(text) && !postposed;
        const precedingWedges: GraphicalContinuousDynamicExpression[] = beforeDynamic ?
            this.wedgesEndingAt(staffLine, dynamic, placement) : [];
        // The words after the dynamic at gap (units) right of its box, or undefined if they don't fit there.
        // pushVerbal: a verbal dynamic after the dynamic that is in the way ("cresc.") makes room, moved right of it
        //   (verbalDynamicsPushed()).
        // from: where qualifying words start at the latest, the dynamic moved after them: the measure's first note, the start
        //   of its content (after the barline, the clef etc.), or anywhere left of the dynamic.
        const fit: (gap: number, from?: "firstNote" | "measure" | "anywhere", pushVerbal?: boolean) =>
            {x: number; carry: number; dynamicShift: number; pushed: Map<GraphicalContinuousDynamicExpression, number>;
             shortened: Map<GraphicalContinuousDynamicExpression, number>;} =
            (gap, from = "firstNote", pushVerbal = false) => {
            // the boxes touch: their margins leave about a word space between the texts
            let wordsLeft: number = Math.max(dynamicRight + gap, ownLeft ?? -Infinity);
            let dynamicShift: number = 0;
            if (beforeDynamic) {
                wordsLeft = dynamicLeft - width;
                const firstNoteX: number = from === "firstNote" ? this.firstNoteX(measure) :
                    from === "measure" ? measure.PositionAndShape.RelativePosition.x + measure.beginInstructionsWidth : -Infinity;
                if (wordsLeft < firstNoteX) {
                    dynamicShift = firstNoteX - wordsLeft;
                    wordsLeft = firstNoteX;
                    // At the end of the staff line the dynamic moves only as far as there is room, and the words start that
                    //   much left of the first note, inside the measure (Schumann, Piano Quartet Op. 47 IV m294, the one beat
                    //   before the double bar at the end of the line: "sempre f"; the dynamic went off the line, and the
                    //   words under it).
                    const over: number = Math.min(dynamicShift,
                        dynamicRight + dynamicShift - staffLine.PositionAndShape.Size.width);
                    if (over > 0) {
                        dynamicShift -= over;
                        wordsLeft -= over;
                        if (wordsLeft < measure.PositionAndShape.RelativePosition.x) {
                            return undefined;
                        }
                    }
                }
            }
            if (wordsLeft < 0 || wordsLeft + width > staffLine.PositionAndShape.Size.width) {
                return undefined;
            }
            const wordsRect: number[] = [wordsLeft, wordsLeft + width, y + box.BorderMarginTop, y + box.BorderMarginBottom];
            const dynamicRect: number[] = [dynamicLeft + dynamicShift, dynamicRight + dynamicShift,
                                           dynamicBox.RelativePosition.y + dynamicBox.BorderMarginTop,
                                           dynamicBox.RelativePosition.y + dynamicBox.BorderMarginBottom];
            // On that baseline the words (and the dynamic moved after them) must clear the notes, slurs etc. under them: the
            //   dynamic then moves out with the words, as the words are placed clear of them (the slur under the notes after the
            //   rest that has the dynamic, Malinconia m13).
            const rects: number[][] = dynamicShift !== 0 ? [wordsRect, dynamicRect] : [wordsRect];
            let carry: number = 0;
            if (dashesEndX > wordsRect[1]) {
                rects.push([wordsRect[0], dashesEndX, wordsRect[2], wordsRect[3]]); // the dashed line after the words, too
            }
            for (const rect of rects) {
                const outside: number = this.distanceIntoNotes(staffLine, placement, rect);
                carry = placement === PlacementEnum.Below ? Math.max(carry, outside) : Math.min(carry, outside);
            }
            // a rounding error, not a move: e.g. words after a dynamic that the words before it moved onto the bottom line, where
            //   the bottom line is the same under both (the second words' top 3.9999999999999996 at a bottom line of 4)
            if (Math.abs(carry) < 0.001) {
                carry = 0;
            }
            for (const rect of [wordsRect, dynamicRect]) {
                rect[2] += carry;
                rect[3] += carry;
            }
            // Only the first words beside a dynamic move it: a second one ("sempre" before and "stacc." after an ff) would take
            //   it off the first one's line.
            // The wedges after the dynamic move their start with it (shortened, as long as they stay long enough), not down.
            const movedWedges: GraphicalContinuousDynamicExpression[] = dynamicShift !== 0 ? followingWedges : [];
            if (movedWedges.length > 0 && (carry !== 0 || movedWedges.some(wedge =>
                MusicSheetCalculator.wedgeXRange(wedge)[1] - MusicSheetCalculator.wedgeXRange(wedge)[0] - dynamicShift <
                    this.rules.WedgeOpeningLength * 2))) {
                return undefined;
            }
            const pushed: Map<GraphicalContinuousDynamicExpression, number> = pushVerbal && dynamicShift > 0 && carry === 0 ?
                this.verbalDynamicsPushed(staffLine, measure, dynamic, placement, dynamicRect[1]) :
                new Map<GraphicalContinuousDynamicExpression, number>();
            const shortened: Map<GraphicalContinuousDynamicExpression, number> = new Map<GraphicalContinuousDynamicExpression, number>();
            if (dynamicShift === 0) {
                for (const wedge of precedingWedges) {
                    const [left, right] = MusicSheetCalculator.wedgeXRange(wedge);
                    if (right > wordsLeft && wordsLeft - left >= this.rules.WedgeOpeningLength * 2) {
                        shortened.set(wedge, right - wordsLeft);
                    }
                }
            }
            const except: AbstractGraphicalExpression[] = [...movedWedges, ...Array.from(pushed.keys()), ...Array.from(shortened.keys())];
            if (dynamic.HasWordsBeside && (dynamicShift !== 0 || carry !== 0) ||
                ![wordsRect, dynamicRect].every(rect => this.clearOfExpressions(staffLine, rect, dynamic, except))) {
                return undefined;
            }
            return {x: wordsLeft - box.BorderMarginLeft, carry, dynamicShift, pushed, shortened};
        };
        // A dynamic's f reaches out of its box with its hook (dynamicGlyphReach()): the words start that much later (Sibelius,
        //   Violin Concerto Op. 47 III m188 "mf Poco a poco", the f's hook on the P; 81sabo SIB3C-APP1024-09), where they fit;
        //   else at the box, as before, rather than off the dynamic's line ("mf espress." under it, Nielsen, Clarinet Concerto).
        const reach: number = MusicSheetCalculator.dynamicGlyphReach(dynamic.Label.Label.text).right;
        // Qualifying words that can't start at the first note, the dynamic moved after them (the wedge from the dynamic on would
        //   get too short: Schubert/Reger, Gretchen am Spinnrade m8, m37 "mezzo f" and a diminuendo), start at the start of the
        //   measure's content, the dynamic moved less, or else go left of the dynamic at its note, where they are clear of the rest.
        const qualifying: boolean = beforeDynamic;
        // Else a "cresc." after the dynamic makes room for them: under the dynamic "più" read as "f più cresc." (Massenet,
        //   Méditation de Thaïs, violin m14).
        const placed: ReturnType<typeof fit> = fit(reach) ?? (reach > 0 ? fit(0) : undefined) ??
            (qualifying ? fit(0, "measure") ?? fit(0, "anywhere") ??
                fit(0, "firstNote", true) ?? fit(0, "measure", true) : undefined);
        if (!placed) {
            return undefined;
        }
        dynamic.HasWordsBeside = true;
        if (qualifying) {
            dynamic.QualifyingWords = graphLabel;
        }
        placed.pushed.forEach((shift: number, verbal: GraphicalContinuousDynamicExpression) => {
            const verbalBox: BoundingBox = verbal.Label.PositionAndShape;
            verbalBox.RelativePosition = new PointF2D(verbalBox.RelativePosition.x + shift, verbalBox.RelativePosition.y);
            verbal.updateSkyBottomLine();
        });
        placed.shortened.forEach((by: number, wedge: GraphicalContinuousDynamicExpression) => {
            wedge.squeeze(-by);
            // (a wedge on the dynamic's row stays on it)
            const ys: number[] = wedge.Lines.flatMap(line => [line.Start.y, line.End.y]);
            const wedgeY: number = (Math.min(...ys) + Math.max(...ys)) / 2;
            if (wedgeY > dynamicBox.RelativePosition.y + dynamicBox.BorderTop &&
                wedgeY < dynamicBox.RelativePosition.y + dynamicBox.BorderBottom) {
                wedge.shiftYPosition(placed.carry);
            }
            wedge.updateSkyBottomLine();
        });
        box.RelativePosition = new PointF2D(placed.x, y + placed.carry);
        if (placed.dynamicShift !== 0 || placed.carry !== 0) {
            dynamicBox.RelativePosition = new PointF2D(dynamicBox.RelativePosition.x + placed.dynamicShift,
                                                        dynamicBox.RelativePosition.y + placed.carry);
            dynamic.updateSkyBottomLine();
        }
        if (placed.dynamicShift !== 0) {
            for (const wedge of followingWedges) {
                wedge.squeeze(placed.dynamicShift);
                wedge.updateSkyBottomLine();
            }
        }
        return graphLabel;
    }

    /** The verbal dynamics ("cresc.") of measure after the dynamic, on its side, that begin left of right (the dynamic's right
     *  end, moved after the words qualifying it), and how far each moves right to start there. Empty if one can't: it has
     *  dashes, or would leave its measure or run into the notes or into another expression. */
    private verbalDynamicsPushed(staffLine: StaffLine, measure: GraphicalMeasure, dynamic: GraphicalInstantaneousDynamicExpression,
                                 placement: PlacementEnum, right: number): Map<GraphicalContinuousDynamicExpression, number> {
        const time: Fraction = dynamic.InstantaneousDynamic?.ParentMultiExpression?.Timestamp;
        const pushed: Map<GraphicalContinuousDynamicExpression, number> = new Map<GraphicalContinuousDynamicExpression, number>();
        if (!time) {
            return pushed;
        }
        for (const expression of staffLine.AbstractExpressions) {
            if (!(expression instanceof GraphicalContinuousDynamicExpression) || !expression.IsVerbal || !expression.Label ||
                expression.Placement !== placement) {
                continue;
            }
            const start: MultiExpression = expression.ContinuousDynamic.StartMultiExpression;
            if (start?.SourceMeasureParent !== measure.parentSourceMeasure || !time.lt(start.Timestamp)) {
                continue;
            }
            const box: BoundingBox = expression.Label.PositionAndShape;
            const origin: PointF2D = expression.PositionAndShape.RelativePosition;
            const left: number = origin.x + box.RelativePosition.x + box.BorderMarginLeft;
            if (left >= right) {
                continue;
            }
            const rect: number[] = [right, right + box.BorderMarginRight - box.BorderMarginLeft,
                                    origin.y + box.RelativePosition.y + box.BorderMarginTop,
                                    origin.y + box.RelativePosition.y + box.BorderMarginBottom];
            const measureEnd: number = measure.PositionAndShape.RelativePosition.x + measure.PositionAndShape.Size.width;
            if (pushed.size > 0 || rect[1] > measureEnd + 0.5 || expression.ContinuousDynamic.DashesEndMeasure ||
                Math.abs(this.distanceIntoNotes(staffLine, placement, rect)) > 0.001 ||
                !this.clearOfExpressions(staffLine, rect, dynamic, [expression])) {
                return new Map<GraphicalContinuousDynamicExpression, number>();
            }
            pushed.set(expression, right - left);
        }
        return pushed;
    }

    /** The left and right x of a wedge's lines (relative to its staff line). */
    private static wedgeXRange(wedge: GraphicalContinuousDynamicExpression): [number, number] {
        const xs: number[] = wedge.Lines.flatMap(line => [line.Start.x, line.End.x]);
        return [Math.min(...xs), Math.max(...xs)];
    }

    /** The wedges of staffLine on the given side that start right after the dynamic: at its time, their start at most a
     *  staff space right of its box. */
    private wedgesStartingAfter(staffLine: StaffLine, dynamic: GraphicalInstantaneousDynamicExpression,
                                placement: PlacementEnum): GraphicalContinuousDynamicExpression[] {
        const multiExpression: MultiExpression = dynamic.InstantaneousDynamic?.ParentMultiExpression;
        const dynamicRight: number = dynamic.PositionAndShape.RelativePosition.x + dynamic.PositionAndShape.BorderMarginRight;
        const wedges: GraphicalContinuousDynamicExpression[] = [];
        for (const expression of staffLine.AbstractExpressions) {
            if (!(expression instanceof GraphicalContinuousDynamicExpression) || expression.IsVerbal || expression.Lines.length < 2 ||
                expression.Placement !== placement || expression.IsSplittedPart) {
                continue;
            }
            const start: MultiExpression = expression.ContinuousDynamic.StartMultiExpression;
            if (!multiExpression || !start || start.SourceMeasureParent !== multiExpression.SourceMeasureParent ||
                !start.Timestamp.Equals(multiExpression.Timestamp)) {
                continue;
            }
            const left: number = MusicSheetCalculator.wedgeXRange(expression)[0];
            if (left >= dynamicRight - 0.5 && left <= dynamicRight + 1) {
                wedges.push(expression);
            }
        }
        return wedges;
    }

    /** The wedges of staffLine on the given side that end at the time of the dynamic, left of it. */
    private wedgesEndingAt(staffLine: StaffLine, dynamic: GraphicalInstantaneousDynamicExpression,
                           placement: PlacementEnum): GraphicalContinuousDynamicExpression[] {
        const time: number = dynamic.InstantaneousDynamic?.ParentMultiExpression?.AbsoluteTimestamp?.RealValue;
        const dynamicLeft: number = dynamic.PositionAndShape.RelativePosition.x + dynamic.PositionAndShape.BorderMarginLeft;
        return staffLine.AbstractExpressions.filter((wedge): wedge is GraphicalContinuousDynamicExpression => {
            if (!(wedge instanceof GraphicalContinuousDynamicExpression) || wedge.IsVerbal || wedge.IsSoftAccent || wedge.Lines.length < 2 ||
                wedge.Placement !== placement) {
                return false;
            }
            const end: MultiExpression = wedge.ContinuousDynamic.EndMultiExpression;
            const stop: number = end?.SourceMeasureParent?.AbsoluteTimestamp.RealValue +
                (wedge.ContinuousDynamic.StopTimestamp ?? end?.Timestamp)?.RealValue;
            return Math.abs(stop - time) < 1e-6 && MusicSheetCalculator.wedgeXRange(wedge)[1] <= dynamicLeft + 0.5;
        });
    }

    /** The x of the first note of measure's measure on its staffline: of the first staff entry of any staff (the first notes
     *  of a staff can be in another staff, Gounod Méditation m66), or after the begin instructions if there is none. */
    private firstNoteX(measure: GraphicalMeasure): number {
        let x: number = measure.PositionAndShape.RelativePosition.x + measure.beginInstructionsWidth;
        let found: boolean = false;
        for (const other of this.graphicalMusicSheet.MeasureList[measure.parentSourceMeasure?.measureListIndex] ?? [measure]) {
            const firstEntry: GraphicalStaffEntry = other?.staffEntries[0];
            if (!firstEntry || other.ParentMusicSystem !== measure.ParentMusicSystem) {
                continue;
            }
            const entryX: number = other.PositionAndShape.RelativePosition.x + firstEntry.PositionAndShape.RelativePosition.x;
            x = found ? Math.min(x, entryX) : entryX;
            found = true;
        }
        return x;
    }

    /** The instantaneous dynamic of staffLine at the time of multiExpression (in its measure) with the given placement. */
    private sameTimeDynamic(staffLine: StaffLine, multiExpression: MultiExpression | MultiTempoExpression,
                            placement: PlacementEnum): GraphicalInstantaneousDynamicExpression {
        for (const expression of staffLine.AbstractExpressions) {
            if (!(expression instanceof GraphicalInstantaneousDynamicExpression) || expression.Placement !== placement) {
                continue;
            }
            const other: MultiExpression = expression.InstantaneousDynamic?.ParentMultiExpression;
            if (other === multiExpression || other?.SourceMeasureParent === multiExpression.SourceMeasureParent &&
                other.Timestamp.Equals(multiExpression.Timestamp)) {
                return expression;
            }
        }
        return undefined;
    }

    /** The instantaneous dynamic of staffLine with the given placement in multiExpression's measure that follows it closely: at
     *  most a quarter later (the nearest one), or a half if the staff has no note between them ("poco" on the chord before the
     *  rests, f at the end of them: Brahms, Sonata Op.38 III m132 piano, printed "poco f"). Words qualifying it are written
     *  before it, at the time of the note before. */
    private closelyFollowingDynamic(staffLine: StaffLine, multiExpression: MultiExpression | MultiTempoExpression,
                                    placement: PlacementEnum): GraphicalInstantaneousDynamicExpression {
        const limit: Fraction = Fraction.plus(multiExpression.Timestamp, new Fraction(1, 4));
        const limitInRests: Fraction = Fraction.plus(multiExpression.Timestamp, new Fraction(1, 2));
        let found: GraphicalInstantaneousDynamicExpression = undefined;
        let foundTime: Fraction = undefined;
        for (const expression of staffLine.AbstractExpressions) {
            if (!(expression instanceof GraphicalInstantaneousDynamicExpression) || expression.Placement !== placement) {
                continue;
            }
            const other: MultiExpression = expression.InstantaneousDynamic?.ParentMultiExpression;
            if (!other || other.SourceMeasureParent !== multiExpression.SourceMeasureParent ||
                !multiExpression.Timestamp.lt(other.Timestamp) || limitInRests.lt(other.Timestamp) ||
                limit.lt(other.Timestamp) && MusicSheetCalculator.hasNoteBetween(staffLine, multiExpression, other.Timestamp)) {
                continue;
            }
            if (!foundTime || other.Timestamp.lt(foundTime)) {
                found = expression;
                foundTime = other.Timestamp;
            }
        }
        return found;
    }

    /** Whether a note of staffLine starts between multiExpression and end (a time in its measure), both excluded. */
    private static hasNoteBetween(staffLine: StaffLine, multiExpression: MultiExpression | MultiTempoExpression, end: Fraction): boolean {
        return staffLine.Measures.some(measure => measure.parentSourceMeasure === multiExpression.SourceMeasureParent &&
            measure.staffEntries.some(entry => multiExpression.Timestamp.lt(entry.relInMeasureTimestamp) &&
                entry.relInMeasureTimestamp.lt(end) &&
                entry.graphicalVoiceEntries.some(gve => gve.notes.some(note => !note.sourceNote.isRest()))));
    }

    /** The instantaneous dynamic of staffLine with the given placement at most a quarter before the words of multiExpression (in
     *  its measure) whose end the words, starting at left, just overlap: p on the first quarter and "dol:" on the second,
     *  printed "p dol:" (Brahms, Sonata Op.38 I m255, violoncello part). The words went on a row of their own beyond the
     *  dynamic. Not for words qualifying a dynamic, which would be another one. Same as osmd-dart. */
    private dynamicEndingAtWords(staffLine: StaffLine, multiExpression: MultiExpression | MultiTempoExpression, placement: PlacementEnum,
                                 text: string, left: number): GraphicalInstantaneousDynamicExpression {
        if (MusicSheetCalculator.wordsQualifyFollowingDynamic(text)) {
            return undefined;
        }
        const earliest: Fraction = Fraction.minus(multiExpression.Timestamp, new Fraction(1, 4));
        return staffLine.AbstractExpressions.find((expression): expression is GraphicalInstantaneousDynamicExpression => {
            if (!(expression instanceof GraphicalInstantaneousDynamicExpression) || expression.Placement !== placement) {
                return false;
            }
            const other: MultiExpression = expression.InstantaneousDynamic?.ParentMultiExpression;
            const overlap: number = expression.PositionAndShape.RelativePosition.x + expression.PositionAndShape.BorderMarginRight - left;
            return other?.SourceMeasureParent === multiExpression.SourceMeasureParent &&
                other.Timestamp.lt(multiExpression.Timestamp) && !other.Timestamp.lt(earliest) &&
                overlap > -MusicSheetCalculator.WordsAfterDynamicMaxShift / 2 && overlap <= MusicSheetCalculator.WordsAfterDynamicMaxShift;
        });
    }

    /** How far (units) words are moved right at most to go after a dynamic they overlap, see dynamicEndingAtWords(). */
    private static readonly WordsAfterDynamicMaxShift: number = 1;

    /** "dol." or "espress." of the time a wedge starts, on its side, goes before the wedge on its row, the wedge starting after
     *  it: "dol. < >" (Brahms, Sonata Op.38 I m248, violoncello). The word went on a row of its own beyond the wedge. Only if at
     *  least half of the wedge is left. Returns whether the label was placed. Same as osmd-dart. */
    private placeWordsBeforeWedge(multiExpression: MultiExpression | MultiTempoExpression, staffLine: StaffLine, text: string,
                                  label: GraphicalLabel, placement: PlacementEnum): boolean {
        if (!MusicSheetCalculator.wordsGoBeforeWedge(text)) {
            return false;
        }
        const wedge: GraphicalContinuousDynamicExpression = this.wedgeStartingWith(staffLine, multiExpression, placement);
        if (!wedge) {
            return false;
        }
        const box: BoundingBox = label.PositionAndShape;
        const width: number = box.BorderMarginRight - box.BorderMarginLeft;
        const [left, right]: [number, number] = MusicSheetCalculator.wedgeXRange(wedge);
        if (right - left - width < Math.max((right - left) / 2, this.rules.WedgeOpeningLength * 2)) {
            return false;
        }
        // the wedges on the row: this one and those that follow it without a gap
        const row: GraphicalContinuousDynamicExpression[] = [wedge];
        for (let end: number = right; ;) {
            const next: GraphicalContinuousDynamicExpression = staffLine.AbstractExpressions.find(
                (other): other is GraphicalContinuousDynamicExpression => other instanceof GraphicalContinuousDynamicExpression &&
                    !row.includes(other) && !other.IsVerbal && other.Lines.length >= 2 && other.Placement === placement &&
                    Math.abs(MusicSheetCalculator.wedgeXRange(other)[0] - end) < 1);
            if (!next) {
                break;
            }
            row.push(next);
            end = MusicSheetCalculator.wedgeXRange(next)[1];
        }
        const ys: number[] = wedge.Lines.flatMap(line => [line.Start.y, line.End.y]);
        // (the small letters in the middle of the wedge)
        const y: number = (Math.min(...ys) + Math.max(...ys)) / 2 + 0.25 * label.Label.fontHeight - MusicSheetCalculator.labelBaselineOffset(label);
        const rect: number[] = [left, left + width, y + box.BorderMarginTop, y + box.BorderMarginBottom];
        const carry: number = this.distanceIntoNotes(staffLine, placement, rect);
        rect[2] += carry;
        rect[3] += carry;
        if (!this.clearOfExpressions(staffLine, rect, wedge, row)) {
            return false;
        }
        box.RelativePosition = new PointF2D(left - box.BorderMarginLeft, y + carry);
        wedge.squeeze(width);
        for (const other of row) {
            other.shiftYPosition(carry);
            other.updateSkyBottomLine();
        }
        return true;
    }

    /** Whether text is a word for the way to play that is printed before the wedge of its time, see placeWordsBeforeWedge(). */
    private static wordsGoBeforeWedge(text: string): boolean {
        return /^(dol|dolce|espr|espress|espressivo)[.:]?$/i.test(text.trim());
    }

    /** The wedge of staffLine with the given placement that starts at the time of multiExpression. */
    private wedgeStartingWith(staffLine: StaffLine, multiExpression: MultiExpression | MultiTempoExpression,
                              placement: PlacementEnum): GraphicalContinuousDynamicExpression {
        return staffLine.AbstractExpressions.find((expression): expression is GraphicalContinuousDynamicExpression => {
            if (!(expression instanceof GraphicalContinuousDynamicExpression) || expression.IsVerbal || expression.IsSoftAccent ||
                expression.Lines.length < 2 || expression.Placement !== placement || expression.IsSplittedPart) {
                return false;
            }
            const start: MultiExpression = expression.ContinuousDynamic.StartMultiExpression;
            return start?.SourceMeasureParent === multiExpression.SourceMeasureParent && start.Timestamp.Equals(multiExpression.Timestamp);
        });
    }

    /** Whether words go before the dynamic they are written with, qualifying it: a short qualifier ("sempre p", "più f",
     *  "poco f", "subito p") or words ending with a conjunction ("leggero e pp"). Other words follow the dynamic ("p dolce",
     *  "p e leggero", "p dolcissimo e legato sempre"). The MusicXML order of the two doesn't say it: generators write the
     *  words first. */
    public static wordsQualifyFollowingDynamic(text: string): boolean {
        const words: string = text.trim().toLowerCase().replace(/[,;:]+$/, "").replace(/\s+/g, " ");
        // "mezzo f": the half (mezzo forte) written out (Schubert/Reger, Gretchen am Spinnrade, piano m8, m37)
        if (["sempre", "più", "piu", "piú", "poco", "molto", "subito", "sub.", "meno", "ben", "quasi", "mezzo", "mezza", "sempre più", "sempre piu",
             "poco più", "poco piu", "molto più", "molto piu", "un poco", "più che", "piu che"].includes(words)) {
            return true;
        }
        const tokens: string[] = words.split(" ");
        return tokens.length > 1 && ["e", "ed", "ma", "und", "et"].includes(tokens[tokens.length - 1]);
    }

    /** Whether words name instruments (a cue in a piano reduction or score: "Viol.", "Horn", "Solo", "Tutti"), not the way
     *  to play: their source draws them apart from the dynamic. */
    public static isInstrumentCue(text: string): boolean {
        const first: string = text.trim().toLowerCase().replace(/^[[(]+/, "").split(/[^a-zäöüéèàùìòâêîôûç]+/)[0];
        return ["solo", "soli", "tutti", "viol", "violin", "violine", "violini", "vl", "vla", "viola", "vc", "vcl", "vlc", "cello",
                "cb", "kb", "bass", "bl", "bläser", "blech", "holz", "fl", "flöte", "flauto", "ob", "oboe", "cl", "clar", "klar",
                "fag", "fg", "bsn", "horn", "hörner", "hr", "cor", "corno", "corni", "tromp", "trp", "tr", "trb", "pos", "harfe",
                "arpa", "hp", "str", "streicher", "orch", "orchester", "pk", "timp", "pauken", "bassi", "basso", "celli", "violoncelli",
                "viole", "archi", "legni", "ottoni", "fagotti", "oboi", "flauti", "clarinetti", "trombe", "tromboni", "timpani"].includes(first);
    }

    /** How far rect [left, right, top, bottom] (relative to staffLine) has to move out (down below the staff, up above it) to
     *  clear the notes, slurs etc. under (over) it: the sky/bottom line before the expressions. 0 if it is clear. */
    private distanceIntoNotes(staffLine: StaffLine, placement: PlacementEnum, rect: number[]): number {
        const [left, right, top, bottom] = rect;
        const lines: number[][] = this.skyBottomLinesBeforeExpressions?.get(staffLine);
        if (!lines) {
            return 0;
        }
        const calculator: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
        if (placement === PlacementEnum.Below) {
            return Math.max(0, calculator.getMaxInRangeOf(lines[1], left, right) - top);
        }
        return Math.min(0, calculator.getMinInRangeOf(lines[0], left, right) - bottom);
    }

    /** Whether rect [left, right, top, bottom] (relative to staffLine) is clear of the dynamics, wedges and words placed on
     *  staffLine, except the given dynamic. */
    private clearOfExpressions(staffLine: StaffLine, rect: number[], except: AbstractGraphicalExpression,
                               alsoExcept: AbstractGraphicalExpression[] = []): boolean {
        const [left, right, top, bottom] = rect;
        for (const expression of staffLine.AbstractExpressions) {
            if (expression === except || alsoExcept.includes(expression)) {
                continue;
            }
            let other: BoundingBox;
            let x0: number = 0;
            let y0: number = 0;
            if (expression instanceof GraphicalInstantaneousDynamicExpression) {
                other = expression.PositionAndShape;
            } else if (expression instanceof GraphicalContinuousDynamicExpression) {
                x0 = expression.PositionAndShape.RelativePosition.x;
                y0 = expression.PositionAndShape.RelativePosition.y;
                if (expression.IsVerbal) {
                    other = expression.Label?.PositionAndShape;
                } else if (expression.Lines.length >= 2) {
                    other = expression.PositionAndShape;
                    x0 -= other.RelativePosition.x;
                    y0 -= other.RelativePosition.y;
                }
            } else if (expression instanceof GraphicalUnknownExpression) {
                other = expression.Label?.PositionAndShape;
            }
            if (!other) {
                continue;
            }
            const oLeft: number = x0 + other.RelativePosition.x + other.BorderMarginLeft;
            const oRight: number = x0 + other.RelativePosition.x + other.BorderMarginRight;
            const oTop: number = y0 + other.RelativePosition.y + other.BorderMarginTop;
            const oBottom: number = y0 + other.RelativePosition.y + other.BorderMarginBottom;
            if (oLeft < right && left < oRight && oTop < bottom && top < oBottom) {
                return false;
            }
        }
        return true;
    }

    /**
     * Notes a dashed line (MusicXML <dashes>, e.g. "rit. - - - -") to be calculated after its text,
     * see calculateExpressionDashes().
     * @param textBox the box of the expression's text, positioned relative to staffLine (a words label, or the box of
     *                a verbal dynamic, whose label is at (0, 0) in it)
     * @param staffIndex index of staffLine's staff in a MeasureList entry
     * @param measureIndex MeasureList index of the measure the expression belongs to
     */
    protected addExpressionDashes(expression: AbstractExpression, textBox: BoundingBox, color: string, placement: PlacementEnum,
                                  staffLine: StaffLine, staffIndex: number, measureIndex: number): void {
        if (expression?.DashesEndMeasure && expression.DashesEndTimestamp && textBox) {
            this.pendingExpressionDashes.push({expression, textBox, color, placement, staffLine, staffIndex, measureIndex});
        }
    }

    /** The box of an expression's text, relative to its staffline: a verbal dynamic's label is at (0, 0) in the
     *  expression's box, the other expressions position their label. */
    private expressionTextBox(expression: AbstractGraphicalExpression): BoundingBox {
        if (expression instanceof GraphicalContinuousDynamicExpression && expression.IsVerbal) {
            return expression.PositionAndShape;
        }
        return expression.Label?.PositionAndShape;
    }

    /** Where the dashed line after an expression's text ends on staffLine (its end, or the end of staffLine if it
     *  continues on a later system), or undefined if the expression has no dashed line.
     *  A stop at the end of the end measure (MusicXML: after its last note) is the time of the next measure's first note.
     *  When the next measure starts a later system, that note's x belongs to the later system, which ended the line
     *  near the start of staffLine and dropped it as too short (Myrthen 17 m29-31 "ritard. - - -", m31 the last
     *  measure of its system): the line ends at the end of staffLine then. Else it ends at the barline: up to the next
     *  measure's first note it seemed to go on in that measure, by half of it at a whole-measure rest (Rachmaninoff, Cello
     *  Sonata Op. 19 I m213, IV m136). Same as osmd-dart. */
    private expressionDashesEndX(expression: AbstractExpression, staffLine: StaffLine, staffIndex: number): number {
        const endMeasure: SourceMeasure = expression?.DashesEndMeasure;
        if (!endMeasure || !expression.DashesEndTimestamp || staffLine.Measures.length === 0) {
            return undefined;
        }
        const lastMeasure: GraphicalMeasure = staffLine.Measures[staffLine.Measures.length - 1];
        const staffLineEndX: number = lastMeasure.PositionAndShape.RelativePosition.x + lastMeasure.PositionAndShape.Size.width;
        const endMeasureIndex: number = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures.indexOf(endMeasure);
        if (this.graphicalMusicSheet.MeasureList[endMeasureIndex]?.[staffIndex]?.ParentStaffLine !== staffLine) {
            return staffLineEndX;
        }
        if (expression.DashesEndTimestamp.RealValue >= endMeasure.Duration.RealValue &&
            this.graphicalMusicSheet.MeasureList[endMeasureIndex + 1]?.[staffIndex]?.ParentStaffLine !== staffLine) {
            return staffLineEndX;
        }
        if (expression.DashesEndTimestamp.RealValue >= endMeasure.Duration.RealValue) {
            // (a bracket's hook is not after the barline either)
            const measure: GraphicalMeasure = this.graphicalMusicSheet.MeasureList[endMeasureIndex][staffIndex];
            return measure.PositionAndShape.RelativePosition.x + measure.PositionAndShape.Size.width;
        }
        const endPosition: PointF2D = this.getRelativePositionInStaffLineFromTimestamp(
            Fraction.plus(endMeasure.AbsoluteTimestamp, expression.DashesEndTimestamp), staffIndex, staffLine,
            staffLine.isPartOfMultiStaffInstrument());
        return endPosition.x > 0 ? Math.min(endPosition.x, staffLineEndX) : staffLineEndX;
    }

    /** Copies the sky- and bottomlines before expressions are placed (see calculateExpressionDashes()). */
    protected saveSkyBottomLinesBeforeExpressions(): void {
        this.skyBottomLinesBeforeExpressions = new Map();
        this.pendingExpressionDashes = [];
        for (const musicSystem of this.musicSystems) {
            for (const staffLine of musicSystem.StaffLines) {
                const calculator: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
                this.skyBottomLinesBeforeExpressions.set(staffLine, [calculator.SkyLine.slice(), calculator.BottomLine.slice()]);
                staffLine.NotesSkyLine = calculator.SkyLine.slice();
                staffLine.NotesBottomLine = calculator.BottomLine.slice();
            }
        }
        this.reserveCrossStaffCurves();
        this.reserveTupletNumberSides();
    }

    /** Widens the tuplet numbers in the sky and bottom lines on both sides, after the notes' lines are saved (see
     *  VexFlowMusicSheetCalculator). */
    protected reserveTupletNumberSides(): void {
        // implemented by VexFlowMusicSheetCalculator
    }

    /** The outermost y of the ink of the tuplet numbers above (below) staffLine from startX to endX, a little outside of what the
     *  notes' sky and bottom lines have there, or undefined without any (see VexFlowMusicSheetCalculator). */
    protected outermostTupletNumberY(staffLine: StaffLine, startX: number, endX: number, below: boolean): number {
        return undefined; // implemented by VexFlowMusicSheetCalculator
    }

    /** Reserves the outer sides of the curves between staves in the sky and bottom lines, after the notes' lines are
     *  saved (see VexFlowMusicSheetCalculator). */
    /** The y of a wedge's centre line from left to right on its staff line moved beyond the slurs' curves between the
     *  staves that would cross it (see VexFlowMusicSheetCalculator); here: unmoved. */
    protected wedgeBeyondCrossStaffCurves(staffLine: StaffLine, left: number, right: number, idealY: number,
                                          opening: number, below: boolean): number {
        return idealY;
    }

    /** The x in its staff line of the left edge of the noteheads at a time of the measure, of all its voices, or undefined
     *  without any (see VexFlowMusicSheetCalculator). */
    protected leftEdgeOfHeads(measure: GraphicalMeasure, timestamp: Fraction): number {
        return undefined; // implemented by VexFlowMusicSheetCalculator
    }

    protected reserveCrossStaffCurves(): void {
        // implemented by VexFlowMusicSheetCalculator
    }

    /** Forgets the curves between staves of the last layout (see VexFlowMusicSheetCalculator). */
    protected clearCrossStaffCurves(): void {
        // implemented by VexFlowMusicSheetCalculator
    }

    /** Lays out a tie from one staff of an instrument to another staff of it in the same system: one curve between the
     *  placed staves (see VexFlowMusicSheetCalculator). */
    protected layoutCrossStaffTie(tie: GraphicalTie): void {
        // implemented by VexFlowMusicSheetCalculator
    }

    /**
     * Calculates the dashed lines that follow the texts of expressions up to where their MusicXML <dashes> stop
     * (e.g. "rit. - - - -"), after all expressions are placed: one GraphicalExpressionDashes per staffline a line crosses.
     * Next to its text a line stays at the text's height and ends before anything that reaches it. Words stacked
     * entirely above (below) the line don't count: under them, the sky- (bottom)line from before the expressions is used.
     * On later systems, the line is lifted above (lowered below) the notes. The lines are entered into the sky-/bottomline.
     */
    protected calculateExpressionDashes(): void {
        const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
        const distance: number = this.rules.ExpressionDashesTextDistance;
        const lineWidth: number = this.rules.ExpressionDashesLineWidth;
        // In the order of the texts in the music (by measure, then x): the words in a line move onto it (moveWordsOntoExpressionDashes()),
        //   so a later text's own line is calculated from where the text was moved, not before it (Parisotti, Traetta Ombra cara Piano
        //   m60-61: "cres. - - -" moved onto the line of "animato - - -" kept its line at its old height; the dynamics' texts are
        //   collected before the words). A stable sort keeps the order of the rest.
        const pendings: typeof this.pendingExpressionDashes = this.pendingExpressionDashes
            .map((pending, index) => ({pending, index}))
            .sort((a, b) => a.pending.measureIndex - b.pending.measureIndex ||
                (a.pending.staffLine === b.pending.staffLine ? a.pending.textBox.RelativePosition.x - b.pending.textBox.RelativePosition.x : 0) ||
                a.index - b.index)
            .map(entry => entry.pending);
        this.alignPocoAPocoWords();
        const nextPieces: Map<typeof pendings[0], typeof pendings[0]> = this.alignChainedExpressionDashesTexts(pendings);
        for (const pending of pendings) {
            const expression: AbstractExpression = pending.expression;
            const endMeasureIndex: number = Math.min(sourceMeasures.indexOf(expression.DashesEndMeasure), this.graphicalMusicSheet.MeasureList.length - 1);
            if (endMeasureIndex < pending.measureIndex) {
                continue;
            }
            const staffLines: StaffLine[] = [pending.staffLine];
            for (let i: number = pending.measureIndex; i <= endMeasureIndex; i++) {
                const parentStaffLine: StaffLine = this.graphicalMusicSheet.MeasureList[i]?.[pending.staffIndex]?.ParentStaffLine;
                if (parentStaffLine && !staffLines.includes(parentStaffLine)) {
                    staffLines.push(parentStaffLine);
                }
            }
            if (staffLines.length === 1 && this.addFigureRowLine(pending)) {
                continue;
            }
            // a stop at the start of the next system draws nothing there: a single dash was left before the system's first note
            //   (Lalo, Cello Concerto I m157 after "cresc. - - rit. - - -"). Same as osmd-dart.
            if (staffLines.length > 1 && expression.DashesEndTimestamp.RealValue <= 0 &&
                staffLines[staffLines.length - 1].Measures[0]?.parentSourceMeasure === expression.DashesEndMeasure) {
                staffLines.pop();
            }
            const box: BoundingBox = pending.textBox;
            const textY: number = box.RelativePosition.y + (box.BorderTop + box.BorderBottom) / 2;
            const below: boolean = pending.placement === PlacementEnum.Below;
            let drawn: boolean = false;
            let movedSign: BoundingBox = undefined;
            for (let i: number = 0; i < staffLines.length; i++) {
                const line: StaffLine = staffLines[i];
                const measuresOfLine: GraphicalMeasure[] = line.Measures;
                if (measuresOfLine.length === 0) {
                    continue;
                }
                const lastMeasure: GraphicalMeasure = measuresOfLine[measuresOfLine.length - 1];
                const withoutText: boolean = expression.DashesWithoutText;
                const sign: BoundingBox = i === 0 && withoutText && !expression.DashesStartHook && !expression.DashesEndHook ?
                    this.stringSignAt(pending) : undefined;
                let startX: number;
                if (sign) {
                    startX = sign.RelativePosition.x + sign.BorderMarginRight + distance;
                } else if (i === 0 && withoutText) {
                    startX = box.RelativePosition.x;
                } else if (i === 0) {
                    startX = box.RelativePosition.x + box.BorderMarginRight + distance;
                } else {
                    startX = measuresOfLine[0].PositionAndShape.RelativePosition.x + measuresOfLine[0].beginInstructionsWidth;
                }
                let endX: number = lastMeasure.PositionAndShape.RelativePosition.x + lastMeasure.PositionAndShape.Size.width - distance;
                if (i === staffLines.length - 1) {
                    endX = Math.min(endX, this.expressionDashesEndX(expression, line, pending.staffIndex) - distance);
                }
                // from the time of its start on, if that is after the text (AbstractExpression.DashesStartMeasure), but with room
                //   for two dashes. Same as osmd-dart.
                const startLine: StaffLine = expression.DashesStartMeasure ? this.graphicalMusicSheet
                    .MeasureList[sourceMeasures.indexOf(expression.DashesStartMeasure)]?.[pending.staffIndex]?.ParentStaffLine : undefined;
                if (startLine && staffLines.indexOf(startLine) > i) {
                    continue;
                }
                if (startLine === line) {
                    const startMeasureIndex: number = sourceMeasures.indexOf(expression.DashesStartMeasure);
                    // (from the barline before its measure on, if from the measure's start)
                    const timeX: number = expression.DashesStartTimestamp.RealValue > 0 ? this.getRelativePositionInStaffLineFromTimestamp(
                        Fraction.plus(expression.DashesStartMeasure.AbsoluteTimestamp, expression.DashesStartTimestamp),
                        pending.staffIndex, line, line.isPartOfMultiStaffInstrument()).x :
                        this.graphicalMusicSheet.MeasureList[startMeasureIndex][pending.staffIndex].PositionAndShape.RelativePosition.x + distance;
                    startX = Math.max(startX, Math.min(
                        timeX, endX - 2 * this.rules.ExpressionDashesDashLength - this.rules.ExpressionDashesDashGap));
                }
                if (withoutText && expression.DashesOffsets) {
                    // a short bracket at one note: its ends are given from the note's left edge (the entry's x is the head's middle)
                    const headLeft: number = this.leftEdgeOfHeads(
                        this.graphicalMusicSheet.MeasureList[pending.measureIndex]?.[pending.staffIndex], expression.DashesEndTimestamp) ??
                        box.RelativePosition.x - MusicSheetCalculator.noteheadHalfWidth;
                    startX = headLeft + expression.DashesOffsets[0];
                    endX = headLeft + expression.DashesOffsets[1];
                }
                if (endX - startX < this.rules.ExpressionDashesDashLength) {
                    continue;
                }
                const skyBottomLine: SkyBottomLineCalculator = line.SkyBottomLineCalculator;
                const before: [number[], number[]] = this.skyBottomLinesBeforeExpressions?.get(line);
                let y: number = textY;
                if (withoutText) {
                    // a bracket without a word: clear of everything under the whole line, its hooks too
                    const clearance: number = distance + GraphicalExpressionDashes.HookLength;
                    y = below ? skyBottomLine.getBottomLineMaxInRange(startX, endX) + clearance :
                        skyBottomLine.getSkyLineMinInRange(startX, endX) - clearance;
                    if (sign) {
                        // the two on one line: the sign goes out to a line that has to clear higher notes
                        const signY: number = sign.RelativePosition.y + (sign.BorderTop + sign.BorderBottom) / 2;
                        y = below ? Math.max(y, signY) : Math.min(y, signY);
                        sign.RelativePosition.y += y - signY;
                        movedSign = sign;
                    }
                } else if (i > 0 && before) {
                    y = below ?
                        Math.max(y, skyBottomLine.getMaxInRangeOf(before[1], startX, endX) + distance) :
                        Math.min(y, skyBottomLine.getMinInRangeOf(before[0], startX, endX) - distance);
                    const tupletNumberY: number = this.outermostTupletNumberY(line, startX, endX, below);
                    if (tupletNumberY !== undefined) {
                        y = below ? Math.max(y, tupletNumberY + distance) : Math.min(y, tupletNumberY - distance);
                    }
                    // A continuation has no text baseline to hold it in place. Move beyond a hairpin instead of
                    // truncating at the first sample of the wedge.
                    // Beyond a dynamic near its start too, if it goes on well past it: ended at the dynamic, the line was lost on
                    //   that system (Popper, Elfentanz Op.39, cello m101-102: "sul D - - -" over the "p" of the system's first note).
                    if (line.AbstractExpressions.some(e => e instanceof GraphicalContinuousDynamicExpression &&
                        !e.IsVerbal && e.Placement === pending.placement ||
                        e instanceof GraphicalInstantaneousDynamicExpression && e.Placement === pending.placement &&
                        this.dynamicHidesDashesStart(e, startX, endX))) {
                        y = below ? Math.max(y, skyBottomLine.getBottomLineMaxInRange(startX, endX) + distance + lineWidth) :
                            Math.min(y, skyBottomLine.getSkyLineMinInRange(startX, endX) - distance - lineWidth);
                    }
                    // on the line of the next piece of a divided word, its baseline (Ganymed m88-89: "scen - - -" continued on
                    //   the system of "do")
                    const next: typeof pendings[0] = nextPieces.get(pending);
                    if (next?.staffLine === line) {
                        const nextY: number = next.textBox.RelativePosition.y + (next.textBox.BorderTop + next.textBox.BorderBottom) / 2;
                        y = below ? Math.max(y, nextY) : Math.min(y, nextY);
                    }
                }
                // the words in the line go on it, the line broken around them
                const words: BoundingBox[] = this.moveWordsOntoExpressionDashes(line, pending.textBox, pending.placement, startX,
                                                                                endX + 2 * distance, y);
                const segments: [number, number][] = [];
                let segmentStart: number = startX;
                for (const word of words) {
                    const wordLeft: number = word.RelativePosition.x + word.BorderMarginLeft;
                    if (wordLeft < endX) {
                        segments.push([segmentStart, wordLeft]);
                        segmentStart = Math.max(segmentStart, word.RelativePosition.x + word.BorderMarginRight + distance);
                    }
                }
                segments.push([segmentStart, endX]);
                for (let segmentIndex: number = 0; segmentIndex < segments.length; segmentIndex++) {
                    const [segmentStartX, segmentEndX] = segments[segmentIndex];
                    const pieces: [number, number][] =
                        this.expressionDashesPieces(line, pending.textBox, below, segmentStartX, segmentEndX, y);
                    for (let pieceIndex: number = 0; pieceIndex < pieces.length; pieceIndex++) {
                        const [pieceStartX, pieceEndX] = pieces[pieceIndex];
                        // A bracket written sloped (DashesRise), drawn in one piece: its end nearer the staff at y, the other
                        //   that much further out.
                        const rise: number = staffLines.length === 1 && segments.length === 1 && pieces.length === 1 ?
                            expression.DashesRise ?? 0 : 0;
                        const out: number = below ? Math.abs(rise) : -Math.abs(rise);
                        const startY: number = below === rise > 0 ? y + (rise !== 0 ? out : 0) : y;
                        const endY: number = startY - rise;
                        if (below) {
                            skyBottomLine.updateBottomLineInRange(pieceStartX, pieceEndX, Math.max(startY, endY) + lineWidth);
                        } else {
                            skyBottomLine.updateSkyLineInRange(pieceStartX, pieceEndX, Math.min(startY, endY) - lineWidth);
                        }
                        const dashes: GraphicalExpressionDashes = new GraphicalExpressionDashes(
                            expression, new PointF2D(pieceStartX, startY), new PointF2D(pieceEndX, endY), lineWidth);
                        dashes.Color = pending.color;
                        // a bracket line's hooks at its own start and stop
                        const hook: (direction: string) => number = (direction: string) =>
                            direction === "down" ? GraphicalExpressionDashes.HookLength :
                                direction === "up" ? -GraphicalExpressionDashes.HookLength : undefined;
                        if (i === 0 && segmentIndex === 0 && pieceIndex === 0) {
                            dashes.StartHook = hook(expression.DashesStartHook);
                        }
                        if (i === staffLines.length - 1 && segmentIndex === segments.length - 1 && pieceIndex === pieces.length - 1) {
                            dashes.EndHook = hook(expression.DashesEndHook);
                        }
                        line.ExpressionDashes.push(dashes);
                        drawn = true;
                    }
                }
            }
            if (movedSign) { // (after its line, which it would end)
                const left: number = movedSign.RelativePosition.x + movedSign.BorderMarginLeft;
                const right: number = movedSign.RelativePosition.x + movedSign.BorderMarginRight;
                if (below) {
                    pending.staffLine.SkyBottomLineCalculator.updateBottomLineInRange(
                        left, right, movedSign.RelativePosition.y + movedSign.BorderMarginBottom);
                } else {
                    pending.staffLine.SkyBottomLineCalculator.updateSkyLineInRange(
                        left, right, movedSign.RelativePosition.y + movedSign.BorderMarginTop);
                }
            }
            if (!drawn && !expression.DashesWithoutText && staffLines[0].Measures.length > 0 &&
                (expression.DashesStartHook !== undefined || expression.DashesEndHook !== undefined)) {
                // a bracket with no room for its line after its words: drawn over the words, its hooks before and after them.
                //   It ends before its words do (C.P.E. Bach, Concerto in A major Wq 172 III m276, "Vc.Conc.tacet" from the
                //   second beat to the next measure's start), or its words reach the end of their system and it stops at the
                //   start of the next one (m280 where m281 starts a system). It was not drawn at all.
                this.addBracketOverWords(staffLines[0], pending.textBox, below, expression, pending.color);
            }
        }
        this.pendingExpressionDashes = [];
        this.skyBottomLinesBeforeExpressions = undefined;
    }

    /** The box (in its staff line) of the string or position given as an <other-technical> text at the note where dashes without a
     *  word start ("2ª" over the note, Chopin, Cello Sonata Op.65 I m199): their line goes on from it. Undefined without one. */
    private stringSignAt(pending: typeof this.pendingExpressionDashes[0]): BoundingBox {
        const measure: GraphicalMeasure = this.graphicalMusicSheet.MeasureList[pending.measureIndex]?.[pending.staffIndex];
        const multi: MultiExpression = measure?.parentSourceMeasure.StaffLinkedExpressions[pending.staffIndex]?.find(
            expressions => expressions.UnknownList.includes(pending.expression as UnknownExpression));
        const entry: GraphicalStaffEntry = multi && measure.staffEntries.find(e => e.relInMeasureTimestamp?.Equals(multi.Timestamp));
        const texts: string[] = entry?.graphicalVoiceEntries.flatMap(gve => gve.notes).flatMap(note => note.sourceNote.OtherTechnicals)
            .filter(technical => technical.IsText).map(technical => technical.Text) ?? [];
        return entry?.FingeringEntries.find(label => texts.includes(label.Label.text) &&
            (label.PositionAndShape.RelativePosition.y > 2) === (pending.placement === PlacementEnum.Below))?.PositionAndShape;
    }

    /** The line after a figured bass figure (<extend>) that ends at figures with a blank first line ("5 4" to "- 3", see
     *  ExpressionReader.readFiguredBass()): in the first row, over what is under the blank, the two stacks on the same rows.
     *  Without such figures at its end it is drawn as the other lines (returns false). Same as osmd-dart. */
    private addFigureRowLine(pending: typeof this.pendingExpressionDashes[0]): boolean {
        const expression: AbstractExpression = pending.expression;
        const line: StaffLine = pending.staffLine;
        const words: GraphicalUnknownExpression[] = line.AbstractExpressions.filter((e): e is GraphicalUnknownExpression =>
            e instanceof GraphicalUnknownExpression && e.Placement === pending.placement &&
            MusicSheetCalculator.isFigureWords(e.Label?.Label.text ?? ""));
        const own: GraphicalUnknownExpression = words.find(e => e.Label.PositionAndShape === pending.textBox);
        const end: GraphicalUnknownExpression = words.find(e => e.Label.Label.text.startsWith(" \n") &&
            e.sourceMultiExpression?.SourceMeasureParent === expression.DashesEndMeasure &&
            e.sourceMultiExpression.Timestamp.Equals(expression.DashesEndTimestamp));
        if (!own || !end || own === end || expression.DashesLineType !== "solid" || own.Label.TextLines.length < 2) {
            return false;
        }
        const below: boolean = pending.placement === PlacementEnum.Below;
        const boxes: BoundingBox[] = [pending.textBox, end.Label.PositionAndShape];
        const tops: number[] = boxes.map(textBox => textBox.RelativePosition.y + textBox.BorderTop);
        const top: number = below ? Math.max(...tops) : Math.min(...tops);
        [own, end].forEach((e, index) => {
            if (tops[index] !== top) {
                boxes[index].RelativePosition.y += top - tops[index];
                e.updateSkyBottomLine();
            }
        });
        const [box, endBox] = boxes;
        const y: number = top + (box.BorderBottom - box.BorderTop) / own.Label.TextLines.length / 2;
        const startX: number = box.RelativePosition.x + box.BorderRight + this.rules.ExpressionDashesTextDistance / 2;
        const endX: number = endBox.RelativePosition.x + (endBox.BorderLeft + endBox.BorderRight) / 2;
        if (endX - startX >= this.rules.ExpressionDashesDashLength) {
            const dashes: GraphicalExpressionDashes = new GraphicalExpressionDashes(
                expression, new PointF2D(startX, y), new PointF2D(endX, y), this.rules.ExpressionDashesLineWidth);
            dashes.Color = pending.color;
            line.ExpressionDashes.push(dashes);
        }
        return true;
    }

    /** Whether a dynamic leaves no room for a dash of a line continued from startX to endX before it, but the line goes on past
     *  it for at least three dashes. Same as osmd-dart. */
    private dynamicHidesDashesStart(dynamic: GraphicalInstantaneousDynamicExpression, startX: number, endX: number): boolean {
        const box: BoundingBox = dynamic.PositionAndShape;
        const dash: number = this.rules.ExpressionDashesDashLength;
        const left: number = box.RelativePosition.x + box.BorderMarginLeft;
        const right: number = box.RelativePosition.x + box.BorderMarginRight;
        return right > startX && left - startX < dash + 2 * this.rules.ExpressionDashesTextDistance &&
            endX - right >= 3 * dash + 2 * this.rules.ExpressionDashesDashGap;
    }

    /** Draws a bracket line over (under, below the staff) the text of its words, from the text's left to its right edge, with
     *  its hooks (see calculateExpressionDashes()). */
    private addBracketOverWords(line: StaffLine, textBox: BoundingBox, below: boolean, expression: AbstractExpression,
                                color: string): void {
        const distance: number = this.rules.ExpressionDashesTextDistance;
        const lineWidth: number = this.rules.ExpressionDashesLineWidth;
        const startX: number = textBox.RelativePosition.x + textBox.BorderLeft;
        const endX: number = textBox.RelativePosition.x + textBox.BorderRight;
        const y: number = below ? textBox.RelativePosition.y + textBox.BorderBottom + distance :
            textBox.RelativePosition.y + textBox.BorderTop - distance;
        if (below) {
            line.SkyBottomLineCalculator.updateBottomLineInRange(startX, endX, y + lineWidth);
        } else {
            line.SkyBottomLineCalculator.updateSkyLineInRange(startX, endX, y - lineWidth);
        }
        const dashes: GraphicalExpressionDashes = new GraphicalExpressionDashes(expression, new PointF2D(startX, y),
                                                                                new PointF2D(endX, y), lineWidth);
        dashes.Color = color;
        const hook: (direction: string) => number = (direction: string) =>
            direction === "down" ? GraphicalExpressionDashes.HookLength :
                direction === "up" ? -GraphicalExpressionDashes.HookLength : undefined;
        dashes.StartHook = hook(expression.DashesStartHook);
        dashes.EndHook = hook(expression.DashesEndHook);
        line.ExpressionDashes.push(dashes);
    }

    /**
     * The pieces of a word divided by dashed lines, each piece with its own line ending at the next one ("cre - - - scen - - - do":
     * Schubert, Ganymed piano m86-91, m102-104), go on one baseline on a staff line: the one farthest from the staff, each piece
     * having been placed clear of the notes under it only, which made steps of them and their lines. A piece moves only away from
     * the staff, and not onto another text. A piece's line continued on a later system goes on the baseline of the next piece
     * there (calculateExpressionDashes()).
     * @returns the next piece of each piece
     */
    private alignChainedExpressionDashesTexts(pendings: typeof this.pendingExpressionDashes):
        Map<typeof pendings[0], typeof pendings[0]> {
        const linked: Set<typeof pendings[0]> = new Set();
        const chains: (typeof pendings)[] = [];
        const nextPieces: Map<typeof pendings[0], typeof pendings[0]> = new Map();
        for (const pending of pendings) {
            if (linked.has(pending)) {
                continue;
            }
            const chain: typeof pendings = [pending];
            for (let current: typeof pendings[0] = pending; ;) {
                const endX: number = this.expressionDashesEndX(current.expression, current.staffLine, current.staffIndex);
                const next: typeof pendings[0] = endX === undefined ? undefined : pendings.find(other =>
                    other !== current && !linked.has(other) && !chain.includes(other) && other.staffLine === current.staffLine &&
                    other.placement === current.placement &&
                    Math.abs(other.textBox.RelativePosition.x + other.textBox.BorderMarginLeft - endX) < 3);
                // (the next piece on a later system: the line ends at its time there)
                const nextOnLaterSystem: typeof pendings[0] = next ? undefined : this.pieceAtDashesEnd(current, pendings);
                if (nextOnLaterSystem) {
                    nextPieces.set(current, nextOnLaterSystem);
                }
                if (!next) {
                    break;
                }
                nextPieces.set(current, next);
                chain.push(next);
                current = next;
            }
            if (chain.length > 1) {
                chain.forEach(member => linked.add(member));
                chains.push(chain);
            }
        }
        for (const chain of chains) {
            this.moveTextsOntoOneBaseline(chain[0].staffLine, chain.map(member => member.textBox), chain[0].placement === PlacementEnum.Below);
        }
        return nextPieces;
    }

    /** "poco", "a" and "poco" written one by one along a staff line, with the "accel." or "cresc." they go with before them, are
     *  one direction: they go on one baseline, the one farthest from the staff. Each was placed clear of the notes under it only
     *  (Lalo, Cello Concerto III m307-308, piano: "accel." and "poco" under the ties, "a poco" two spaces higher). Same as
     *  osmd-dart. */
    private alignPocoAPocoWords(): void {
        for (const system of this.musicSystems) {
            for (const staffLine of system.StaffLines) {
                for (const placement of [PlacementEnum.Above, PlacementEnum.Below]) {
                    const words: {text: string, box: BoundingBox}[] = staffLine.AbstractExpressions
                        .filter(e => e.SourceExpression?.Placement === placement &&
                            !(e instanceof GraphicalInstantaneousDynamicExpression) &&
                            !(e instanceof GraphicalContinuousDynamicExpression && !e.IsVerbal) &&
                            !(e instanceof GraphicalUnknownExpression && e.besideDynamic) && e.Label)
                        .map(e => ({text: (e.Label.Label.text ?? "").trim().toLowerCase(), box: this.expressionTextBox(e)}))
                        .sort((a, b) => a.box.RelativePosition.x - b.box.RelativePosition.x);
                    for (let i: number = 0; i < words.length; i++) {
                        const text: (at: number) => string = at => words[at]?.text;
                        const before: boolean = i > 0 && (ContinuousTempoExpression.isGradualTempoChange(text(i - 1)) ||
                            /^(cresc|dim|decresc)/.test(text(i - 1)));
                        // (parted by a line break: "accel. poco" and "a poco")
                        const length: number = text(i) === "poco" && text(i + 1) === "a" && text(i + 2) === "poco" ? 3 :
                            text(i) === "a" && text(i + 1) === "poco" ? 2 :
                                text(i) === "poco" && (i === words.length - 1 || text(i + 1) === "a" && i + 2 === words.length) ?
                                    words.length - i : 0;
                        if (length === 0) {
                            continue;
                        }
                        const row: BoundingBox[] = words.slice(before ? i - 1 : i, i + length).map(word => word.box);
                        if (row.length > 1) {
                            this.moveTextsOntoOneBaseline(staffLine, row, placement === PlacementEnum.Below, true);
                        }
                        i += length - 1;
                    }
                }
            }
        }
    }

    /** Moves the texts boxes of a staff line, below (or above) it, onto the baseline of the one of them farthest from the staff:
     *  each only if it goes onto no other text there, and with clearOfAll onto nothing else placed there (a wedge). */
    private moveTextsOntoOneBaseline(staffLine: StaffLine, boxes: BoundingBox[], below: boolean, clearOfAll: boolean = false): void {
        const calculator: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
        const centers: number[] = boxes.map(box => box.RelativePosition.y + (box.BorderTop + box.BorderBottom) / 2);
        const target: number = below ? Math.max(...centers) : Math.min(...centers);
        const others: BoundingBox[] = staffLine.AbstractExpressions.map(expression => this.expressionTextBox(expression))
            .filter(box => box && !boxes.includes(box));
        boxes.forEach((box, index) => {
            const shift: number = target - centers[index];
            if (Math.abs(shift) < 0.01) {
                return;
            }
            const left: number = box.RelativePosition.x + box.BorderMarginLeft;
            const right: number = box.RelativePosition.x + box.BorderMarginRight;
            const top: number = box.RelativePosition.y + box.BorderMarginTop + shift;
            const bottom: number = box.RelativePosition.y + box.BorderMarginBottom + shift;
            if (others.some(other => other.RelativePosition.x + other.BorderMarginLeft < right &&
                left < other.RelativePosition.x + other.BorderMarginRight &&
                other.RelativePosition.y + other.BorderMarginTop < bottom && top < other.RelativePosition.y + other.BorderMarginBottom)) {
                return;
            }
            if (clearOfAll && (below ? calculator.getBottomLineMaxInRange(left, right) > bottom - shift + 0.1 :
                                       calculator.getSkyLineMinInRange(left, right) < top - shift - 0.1)) {
                return;
            }
            box.RelativePosition.y += shift;
            if (below) {
                calculator.updateBottomLineInRange(left, right, bottom);
            } else {
                calculator.updateSkyLineInRange(left, right, top);
            }
        });
    }

    /** The text with a dashed line of pendings at the end of pending's line on a later system: on the staff line of its end
     *  measure, starting at the x of its end. */
    private pieceAtDashesEnd(pending: typeof this.pendingExpressionDashes[0],
                             pendings: typeof this.pendingExpressionDashes): typeof this.pendingExpressionDashes[0] {
        const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
        const endMeasureIndex: number = sourceMeasures.indexOf(pending.expression.DashesEndMeasure);
        const endLine: StaffLine = this.graphicalMusicSheet.MeasureList[endMeasureIndex]?.[pending.staffIndex]?.ParentStaffLine;
        if (!endLine || endLine === pending.staffLine) {
            return undefined;
        }
        const endX: number = this.expressionDashesEndX(pending.expression, endLine, pending.staffIndex);
        return endX === undefined ? undefined : pendings.find(other => other !== pending && other.staffLine === endLine &&
            other.placement === pending.placement && Math.abs(other.textBox.RelativePosition.x + other.textBox.BorderMarginLeft - endX) < 3);
    }

    /**
     * Moves the words of staffLine on the side of a dashed line that start in it (from startX up to its end, endX) onto the line
     * (the height y of its text), as printed: "cres: - - - ed - - - accel." in one row between the staves (Parisotti, A. Scarlatti
     * Se tu della mia morte Piano m18–20). The text of the line was placed clear of everything under the whole line, the words
     * only of what is under them, so they were nearer the staff. A word moves only away from the staff, and only if the notes
     * (the sky-/bottomline before the expressions) and the other texts leave room for it there.
     * A word starting a little before the line (the start of a later system's line, after the clef) is in it too, and a word on
     * the line already (or beyond it) stays where it is but is in the line too: the line is broken around it, not ended there
     * (Schubert/Reger, Gretchen am Spinnrade m56-59 "scen- - - do - - - poco - - - a - - - poco": on the web "scen-" started
     * just before the line of its system and "do" and "a" were on it, which ended the line at each of them).
     * @returns the text boxes of the moved words and of those on the line, by their x
     */
    private moveWordsOntoExpressionDashes(staffLine: StaffLine, ownBox: BoundingBox, placement: PlacementEnum,
                                          startX: number, endX: number, y: number): BoundingBox[] {
        const below: boolean = placement === PlacementEnum.Below;
        const before: [number[], number[]] = this.skyBottomLinesBeforeExpressions?.get(staffLine);
        const skyBottomLine: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
        const boxes: BoundingBox[] = [];
        for (const expression of staffLine.AbstractExpressions) {
            const textBox: BoundingBox = this.expressionTextBox(expression);
            if (textBox && textBox !== ownBox && !boxes.includes(textBox)) {
                boxes.push(textBox);
            }
        }
        const moved: BoundingBox[] = [];
        // (the line of a later system has its text in the system before)
        const textOnStaffLine: boolean = staffLine.AbstractExpressions.some(expression => this.expressionTextBox(expression) === ownBox);
        for (const expression of staffLine.AbstractExpressions) {
            const textBox: BoundingBox = this.expressionTextBox(expression);
            // (words beside the dynamic of their time stay on its line with it)
            if (!textBox || textBox === ownBox || moved.includes(textBox) || expression.SourceExpression?.Placement !== placement ||
                expression instanceof GraphicalInstantaneousDynamicExpression ||
                expression instanceof GraphicalUnknownExpression && expression.besideDynamic) {
                continue;
            }
            // (tempo words stay on the line of their metronome mark, placeTempoRow(); Rachmaninoff, Cello Sonata Op.19 I m107)
            if (expression instanceof GraphicalInstantaneousTempoExpression && expression.besideMetronomeMark) {
                continue;
            }
            const left: number = textBox.RelativePosition.x + textBox.BorderMarginLeft;
            const right: number = textBox.RelativePosition.x + textBox.BorderMarginRight;
            if (right <= startX || left > endX) {
                continue;
            }
            // (nor words that reach over the line's own text: long words before it, its text moved under them, would be on it;
            //   Mozart, Violin Concerto No.3 K.216, ed. Marteau, II m10, "(poco f)" from the first beat and "II - - -" from the second)
            if (textOnStaffLine && ownBox.BorderRight > ownBox.BorderLeft &&
                textBox.RelativePosition.x + textBox.BorderLeft < ownBox.RelativePosition.x + ownBox.BorderRight &&
                textBox.RelativePosition.x + textBox.BorderRight > ownBox.RelativePosition.x + ownBox.BorderLeft) {
                continue;
            }
            const center: number = textBox.RelativePosition.y + (textBox.BorderTop + textBox.BorderBottom) / 2;
            const shift: number = y - center;
            if (below ? shift <= 0.01 : shift >= -0.01) {
                if (textBox.RelativePosition.y + textBox.BorderMarginTop < y && y < textBox.RelativePosition.y + textBox.BorderMarginBottom) {
                    moved.push(textBox); // on the line already
                }
                continue;
            }
            const top: number = textBox.RelativePosition.y + textBox.BorderMarginTop + shift;
            const bottom: number = textBox.RelativePosition.y + textBox.BorderMarginBottom + shift;
            if (before && (below ? skyBottomLine.getMaxInRangeOf(before[1], left, right) > top :
                                   skyBottomLine.getMinInRangeOf(before[0], left, right) < bottom)) {
                continue; // the notes reach the line there
            }
            const hitsOtherText: boolean = boxes.some(other => {
                if (other === textBox) {
                    return false;
                }
                const otherLeft: number = other.RelativePosition.x + other.BorderMarginLeft;
                const otherRight: number = other.RelativePosition.x + other.BorderMarginRight;
                const otherTop: number = other.RelativePosition.y + other.BorderMarginTop;
                const otherBottom: number = other.RelativePosition.y + other.BorderMarginBottom;
                return otherLeft < right && left < otherRight && otherTop < bottom && top < otherBottom;
            });
            if (hitsOtherText) {
                continue;
            }
            // nor onto a metronome mark: drawn by VexFlow, it is not an expression label (Bruch, Scottish Fantasy m406:
            //   "Tempo I." at the end of "rit. - - -" moved onto the line, into "♩ = 66" placed over it)
            const hitsMetronomeMark: boolean = this.metronomeMarkBoxes(staffLine).some(mark =>
                mark.left < right && left < mark.right && mark.top < bottom && top < mark.bottom);
            if (hitsMetronomeMark) {
                continue;
            }
            textBox.RelativePosition.y += shift;
            if (below) {
                skyBottomLine.updateBottomLineInRange(left, right, bottom);
            } else {
                skyBottomLine.updateSkyLineInRange(left, right, top);
            }
            moved.push(textBox);
        }
        return moved.sort((a, b) => (a.RelativePosition.x + a.BorderMarginLeft) - (b.RelativePosition.x + b.BorderMarginLeft));
    }

    /** The pieces of a dashed line at height y from startX to endX: it ends before what reaches it, but goes on after a wedge up to
     *  its stop ("cresc. - - < > - - -": Mendelssohn, Auf Flügeln des Gesanges, m14-15; Bach/Wilhelmj, Air, m14-15), and after a
     *  dynamic it goes on well past ("cresc. - - sf - - -": Schumann, Volksstücke im Volkston V, m150-156).
     *  Same as osmd-dart. */
    private expressionDashesPieces(staffLine: StaffLine, ownBox: BoundingBox, below: boolean,
                                   startX: number, endX: number, y: number): [number, number][] {
        const distance: number = this.rules.ExpressionDashesTextDistance;
        const dashLength: number = this.rules.ExpressionDashesDashLength;
        const pieces: [number, number][] = [];
        let pieceStart: number = startX;
        while (true) {
            const obstacle: number = this.firstExpressionDashesObstacleX(staffLine, ownBox, below, pieceStart, endX, y);
            if (obstacle - distance - pieceStart >= dashLength) {
                pieces.push([pieceStart, obstacle - distance]);
            } else if (obstacle >= endX && endX - pieceStart >= dashLength) {
                // nothing in the way: the end is already clear of what follows (Sullivan, Oh, Is There Not One Maiden Breast,
                //   piano m58 at the end of a system: "cresc." had room for one dash, and got none). Same as osmd-dart.
                pieces.push([pieceStart, endX]);
            }
            if (obstacle >= endX) {
                return pieces;
            }
            const wedgeEnd: number = this.wedgeEndXAt(staffLine, below, obstacle);
            const dynamicEnd: number = wedgeEnd === undefined ? this.dynamicEndXAt(staffLine, below, obstacle) : undefined;
            if (wedgeEnd !== undefined) {
                pieceStart = Math.max(wedgeEnd, obstacle) + distance + this.rules.ExpressionDashesDashGap;
            } else if (dynamicEnd !== undefined && endX - dynamicEnd >= 3 * dashLength + 2 * this.rules.ExpressionDashesDashGap) {
                pieceStart = Math.max(dynamicEnd, obstacle) + distance;
            } else {
                return pieces;
            }
            // (the wedge's reservation of the sky-/bottomline rounds out past it)
            const step: number = 0.1;
            for (let x: number = 0; x < 1 &&
                this.firstExpressionDashesObstacleX(staffLine, ownBox, below, pieceStart, pieceStart + step, y) === pieceStart; x += step) {
                pieceStart += step;
            }
            if (endX - pieceStart < dashLength) {
                return pieces;
            }
        }
    }

    /** The right end of the wedge below (above) staffLine at x, if there is one (its reservation of the sky-/bottomline starts
     *  a little before it). */
    private wedgeEndXAt(staffLine: StaffLine, below: boolean, x: number): number {
        let end: number;
        for (const expression of staffLine.AbstractExpressions) {
            if (!(expression instanceof GraphicalContinuousDynamicExpression) || expression.IsVerbal || expression.Lines.length === 0 ||
                (expression.Placement === PlacementEnum.Below) !== below) {
                continue;
            }
            const xs: number[] = [];
            for (const line of expression.Lines) {
                xs.push(line.Start.x, line.End.x);
            }
            const right: number = Math.max(...xs);
            if (x >= Math.min(...xs) - 1 && x <= right) {
                end = Math.max(end ?? right, right);
            }
        }
        return end;
    }

    /** The right end of the dynamic ("sf") below (above) staffLine at x, if there is one (as for wedgeEndXAt()). */
    private dynamicEndXAt(staffLine: StaffLine, below: boolean, x: number): number {
        let end: number;
        for (const expression of staffLine.AbstractExpressions) {
            if (!(expression instanceof GraphicalInstantaneousDynamicExpression) ||
                (expression.Placement === PlacementEnum.Below) !== below) {
                continue;
            }
            const box: BoundingBox = expression.PositionAndShape;
            const right: number = box.RelativePosition.x + box.BorderMarginRight;
            if (x >= box.RelativePosition.x + box.BorderMarginLeft - 1 && x <= right) {
                end = Math.max(end ?? right, right);
            }
        }
        return end;
    }

    /** The first x in [startX, endX) where something on staffLine reaches a dashed line at height y, else endX.
     *  See calculateExpressionDashes(). */
    private firstExpressionDashesObstacleX(staffLine: StaffLine, ownBox: BoundingBox, below: boolean,
                                           startX: number, endX: number, y: number): number {
        const clearance: number = this.rules.ExpressionDashesTextDistance;
        const limitY: number = below ? y - clearance : y + clearance;
        const skyBottomLine: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
        const before: [number[], number[]] = this.skyBottomLinesBeforeExpressions?.get(staffLine);
        const labelBoxes: BoundingBox[] = [];
        for (const expression of staffLine.AbstractExpressions) {
            const textBox: BoundingBox = this.expressionTextBox(expression);
            if (textBox && textBox !== ownBox && !labelBoxes.includes(textBox)) {
                labelBoxes.push(textBox);
            }
        }
        const reaches: (value: number) => boolean = (value: number) => below ? value > limitY : value < limitY;
        // The own text's reservation of the sky-/bottomline rounds out past its margins: next to the text, what was
        //   there before the expressions counts (Parisotti, Ah mio cor m10 "sempre crescendo - - -" on the app: its
        //   reservation reached the start of the line and ended it at once).
        const ownLeft: number = ownBox.RelativePosition.x + ownBox.BorderMarginLeft - 1;
        const ownRight: number = ownBox.RelativePosition.x + ownBox.BorderMarginRight + 1;
        //   The same next to the other texts on the line, outside their boxes (over a text, what is there now counts): the
        //   reservation of a word moved onto the line rounded out past its right margin and ended the line after it at once
        //   (Schubert/Reger, Gretchen am Spinnrade m58 "poco - - - a" on the app). Same as osmd-dart.
        const textRanges: number[][] = labelBoxes.map(box =>
            [box.RelativePosition.x + box.BorderMarginLeft, box.RelativePosition.x + box.BorderMarginRight]);
        const step: number = 0.1;
        for (let x: number = startX; x < endX; x += step) {
            const besideOwnText: boolean = before !== undefined && (x < ownRight && x + step > ownLeft ||
                textRanges.some(([left, right]) => x < right + 1 && x + step > left - 1) &&
                !textRanges.some(([left, right]) => x < right && x + step > left));
            const current: number = besideOwnText ?
                (below ? skyBottomLine.getMaxInRangeOf(before[1], x, x + step) : skyBottomLine.getMinInRangeOf(before[0], x, x + step)) :
                (below ? skyBottomLine.getBottomLineMaxInRange(x, x + step) : skyBottomLine.getSkyLineMinInRange(x, x + step));
            if (!reaches(current)) {
                continue;
            }
            let coveredByWordsBeyondTheLine: boolean = false;
            let blockedByWords: boolean = false;
            for (const labelBox of labelBoxes) {
                const left: number = labelBox.RelativePosition.x + labelBox.BorderMarginLeft;
                const right: number = labelBox.RelativePosition.x + labelBox.BorderMarginRight;
                if (right < x || left > x + step) {
                    continue;
                }
                const top: number = labelBox.RelativePosition.y + labelBox.BorderMarginTop;
                const bottom: number = labelBox.RelativePosition.y + labelBox.BorderMarginBottom;
                if (below ? top > limitY : bottom < limitY) {
                    coveredByWordsBeyondTheLine = true;
                } else if (below ? bottom > limitY : top < limitY) {
                    blockedByWords = true;
                }
            }
            if (blockedByWords || !coveredByWordsBeyondTheLine || !before) {
                return x;
            }
            const contentBefore: number = below ?
                skyBottomLine.getMaxInRangeOf(before[1], x, x + step) :
                skyBottomLine.getMinInRangeOf(before[0], x, x + step);
            if (reaches(contentBefore)) {
                return x;
            }
        }
        return endX;
    }

    /**
     * Delete all Objects that must be recalculated.
     * If graphicalMusicSheet.reCalculate has been called, then this method will be called to reset or remove all flexible
     * graphical music symbols (e.g. Ornaments, Lyrics, Slurs) graphicalMusicSheet will have MusicPages, they will have MusicSystems etc...
     */
    protected clearRecreatedObjects(): void {
        // Clear StaffEntries with GraphicalTies
        for (let idx: number = 0, len: number = this.staffEntriesWithGraphicalTies.length; idx < len; ++idx) {
            const staffEntriesWithGraphicalTie: GraphicalStaffEntry = this.staffEntriesWithGraphicalTies[idx];
            staffEntriesWithGraphicalTie.GraphicalTies.length = 0;
        }
        this.staffEntriesWithGraphicalTies.length = 0;
        // Reset the tuplet number visibility decisions of calculateTupletNumbers() to the default:
        // it decides from the default each render (it runs before calculateSkyBottomLines(), so the
        // skyline has only the numbers drawn), making re-renders the same as the first render.
        // (Also makes sure all numbers come back when TupletNumberLimitConsecutiveRepetitions is
        // disabled between renders, as calculateTupletNumbers() then doesn't re-activate them.)
        for (const instrument of this.graphicalMusicSheet.ParentMusicSheet.Instruments) {
            for (const voice of instrument.Voices) {
                for (const ve of voice.VoiceEntries) {
                    const tuplet: Tuplet = ve.Notes[0]?.NoteTuplet;
                    if (tuplet && !tuplet.RenderTupletNumber) {
                        tuplet.RenderTupletNumber = true;
                    }
                }
            }
        }
        // Put the chord symbols and lyrics back where they were before the first calculation: the layout reads their positions
        //   before it calculates them (see GraphicalChordSymbolContainer.resetPosition(), GraphicalLyricEntry.resetPosition()).
        for (const graphicalMeasures of this.graphicalMusicSheet.MeasureList) {
            for (const graphicalMeasure of graphicalMeasures) {
                for (const graphicalStaffEntry of graphicalMeasure?.staffEntries ?? []) {
                    for (const graphicalChordContainer of graphicalStaffEntry.graphicalChordContainers) {
                        graphicalChordContainer.resetPosition();
                    }
                    for (const graphicalLyricEntry of graphicalStaffEntry.LyricsEntries) {
                        graphicalLyricEntry.resetPosition();
                    }
                }
            }
        }
        return;
    }

    /**
     * This method handles a [[StaffEntryLink]].
     * @param graphicalStaffEntry
     * @param staffEntryLinks
     */
    protected handleStaffEntryLink(graphicalStaffEntry: GraphicalStaffEntry,
                                   staffEntryLinks: StaffEntryLink[]): void {
        log.debug("handleStaffEntryLink not implemented");
    }

    /**
     * Store the newly computed [[Measure]]s in newly created [[MusicSystem]]s.
     */
    protected calculateMusicSystems(): void {
        if (!this.graphicalMusicSheet.MeasureList) {
            return;
        }

        const allMeasures: GraphicalMeasure[][] = this.graphicalMusicSheet.MeasureList;
        if (!allMeasures) {
            return;
        }
        if (this.rules.MinMeasureToDrawIndex > allMeasures.length - 1) {
            log.debug("minimum measure to draw index out of range. resetting min measure index to limit.");
            this.rules.MinMeasureToDrawIndex = allMeasures.length - 1;
        }

        // visible 2D-MeasureList
        const visibleMeasureList: GraphicalMeasure[][] = [];
        for (let idx: number = this.rules.MinMeasureToDrawIndex, len: number = allMeasures.length;
            idx < len && idx <= this.rules.MaxMeasureToDrawIndex; ++idx) {
            const graphicalMeasures: GraphicalMeasure[] = allMeasures[idx];
            const visiblegraphicalMeasures: GraphicalMeasure[] = [];
            for (let idx2: number = 0, len2: number = graphicalMeasures.length; idx2 < len2; ++idx2) {
                const graphicalMeasure: GraphicalMeasure = allMeasures[idx][idx2];

                // (the staff's visibility, not isVisible(): a measure re-laid out in place still has the staffline of the last
                //   layout, which may be hidden in its system, see StaffLine.hiddenInSystem)
                if (graphicalMeasure?.ParentStaff.isVisible()) {
                    visiblegraphicalMeasures.push(graphicalMeasure);

                    // (re-)color notes. Also without ColoringEnabled: color() makes hidden notes (print-object="no") transparent,
                    //   and puts the default colors back on notes colored in an earlier render (the Vexflow notes are reused).
                    for (const staffEntry of graphicalMeasure.staffEntries) {
                        for (const gve of staffEntry.graphicalVoiceEntries) {
                            gve.applyCustomNoteheads();
                            gve.color();
                        }
                    }
                }
            }
            visibleMeasureList.push(visiblegraphicalMeasures);
        }

        // find out how many StaffLine Instances we need
        let numberOfStaffLines: number = 0;

        for (let idx: number = 0, len: number = visibleMeasureList.length; idx < len; ++idx) {
            const gmlist: GraphicalMeasure[] = visibleMeasureList[idx];
            numberOfStaffLines = Math.max(gmlist.length, numberOfStaffLines);

            break;
        }
        if (numberOfStaffLines === 0) {
            return;
        }


        // build the MusicSystems (and StaffLines)
        const musicSystemBuilder: MusicSystemBuilder = new MusicSystemBuilder();
        musicSystemBuilder.endWordsWidth = (sourceMeasure: SourceMeasure): number => this.endWordsWidth(sourceMeasure);
        musicSystemBuilder.multiRestWordsWidth = (sourceMeasure: SourceMeasure): number => this.multiRestWordsWidth(sourceMeasure);
        musicSystemBuilder.lastMeasureWordsWidth = (measures: GraphicalMeasure[]): number => this.lastMeasureWordsWidth(measures);
        musicSystemBuilder.tempoRowsWidth = (measure: GraphicalMeasure): number => this.tempoRowsWidth(measure);
        musicSystemBuilder.showAccidentalsAtSystemStart = (sourceMeasure: SourceMeasure): void => this.showAccidentalsAtSystemStart(sourceMeasure);
        musicSystemBuilder.initialize(this.graphicalMusicSheet, visibleMeasureList, numberOfStaffLines);
        this.musicSystems = musicSystemBuilder.buildMusicSystems();

        this.formatMeasures();

        // check for Measures with only WholeRestNotes and correct their X-Position (middle of Measure)
        // this.checkMeasuresForWholeRestNotes(); // this currently does nothing
        if (!this.leadSheet) {
            // calculate Beam Placement
            // this.calculateBeams(); // does nothing for now, because layoutBeams() is an empty method
            // possible Displacement of RestNotes
            this.optimizeRestPlacement();
            // possible Displacement of RestNotes
            this.calculateStaffEntryArticulationMarks();
            this.clearCrossStaffCurves();
            if (this.rules.RenderSlurs) { // technically we should separate slurs and ties, but shouldn't be relevant for now
                // calculate Ties
                this.calculateTieCurves();
            }
        }
        // calculate TupletsNumbers: before the sky and bottom lines, which then have only the numbers drawn (a number hidden as
        //   a consecutive repetition was in them, and a slur over its tuplet went over it: Boccherini/Piatti, Cello Sonata 1
        //   m142, the 3 of a triplet under staccatos raised over their text lines, 10-28). The reset in calculate() makes the
        //   decisions the same for each render.
        this.calculateTupletNumbers();
        // calculate Sky- and BottomLine
        // will have reasonable values only between ObjectsBorders (eg StaffEntries)
        this.calculateSkyBottomLines();
        // Reserve space for multi-measure repeat counts before placing measure numbers.
        this.reserveSkylineForMeasureRepeats();
        this.calculateKeyboardHandBrackets();
        this.reserveOrnamentsOverSkylineRange();
        this.reserveTremolosBetweenNotes();

        // calculate MeasureNumbers
        if (this.rules.RenderMeasureNumbers) {
            for (let idx: number = 0, len: number = this.musicSystems.length; idx < len; ++idx) {
                const musicSystem: MusicSystem = this.musicSystems[idx];
                this.calculateMeasureNumberPlacement(musicSystem);
            }
        }
        // also without RenderFingerings: removes the fingerings of the layout before
        this.calculateFingerings(); // if this is done after slurs, fingerings can be on top of slurs
        // calculate Slurs
        if (!this.leadSheet && this.rules.RenderSlurs) {
            this.calculateSlurs();
        }
        this.calculateGlissandi();
        //Calculate measure number skyline AFTER slurs
        if (this.rules.RenderMeasureNumbers) {
            for (let idx: number = 0, len: number = this.musicSystems.length; idx < len; ++idx) {
                const musicSystem: MusicSystem = this.musicSystems[idx];
                this.calculateMeasureNumberSkyline(musicSystem);
            }
        }
        // calculate StaffEntry Ornaments
        // (must come after Slurs)
        if (!this.leadSheet) {
            this.calculateDirectionFermatas();
            this.calculateOrnaments();
            // calculate all wavy lines (vibrato, trill marks), before the octave shifts: a trill sign and its wavy line go closer
            //   to the notes than an octave sign (Gould, Behind Bars, pp. 29 and 135), and than dynamics and text (pp. 135, 139)
            if (this.rules.RenderWavyLines) {
                this.calculateWavyLines();
            }
            // calculate all OctaveShifts
            this.calculateOctaveShifts(); // should be before chord symbols
        }
        // calculate StaffEntry ChordSymbols
        this.calculateChordSymbols();
        this.saveSkyBottomLinesBeforeExpressions();
        if (!this.leadSheet) {
            // calculate all Instantaneous/Continuous Dynamics Expressions
            this.calculateDynamicExpressions();
            // Calculate the alignment of close dynamics, before the words are placed:
            //   it moves dynamics away from the staff, where words placed before could be.
            this.calculateExpressionAlignements();
            // calculate all Mood and Unknown Expression
            this.calculateMoodAndUnknownExpressions();
            this.extendKeyboardHandBracketsToHandTexts();
            if (this.rules.RenderPedals) {
                // calculate all Pedal Expressions
                this.calculatePedals();
            }
        }
        // calculate endings last, so they appear above measure numbers
        this.calculateRepetitionEndings();
        // calcualte all Tempo Expressions
        if (!this.leadSheet) {
            this.calculateTempoExpressions();
            // calculate RepetitionInstructions (Dal Segno, Coda, etc), after the tempo texts: they are shifted above what's in
            //   their way (see VexFlowMusicSheetCalculator.placeWordRepetitionInSkyline()), e.g. a segno above Tempo I, but
            //   reserve no skyline space in their default position, so a tempo text placed after them overlapped them
            this.calculateWordRepetitionInstructions();
        }
        // dashed lines after expression texts (e.g. "rit. - - -"), once all texts are placed
        this.calculateExpressionDashes();
        this.calculateRehearsalMarks();

        // calculate all LyricWords Positions
        this.calculateLyricsPosition();

        // update all StaffLine's Borders
        // create temporary Object, just to call the methods (in order to avoid declaring them static)
        for (let idx2: number = 0, len2: number = this.musicSystems.length; idx2 < len2; ++idx2) {
            const musicSystem: MusicSystem = this.musicSystems[idx2];
            for (let idx3: number = 0, len3: number = musicSystem.StaffLines.length; idx3 < len3; ++idx3) {
                const staffLine: StaffLine = musicSystem.StaffLines[idx3];
                this.updateStaffLineBorders(staffLine);
            }
        }

        // calculate Y-spacing -> MusicPages are created here
        musicSystemBuilder.calculateSystemYLayout();
        // calculate Comments for each Staffline
        this.calculateComments();
        // calculate marked Areas for Systems
        this.calculateMarkedAreas();

        // the following must be done after Y-spacing, when the MusicSystems's final Dimensions are set
        // set the final yPositions of Objects such as SystemLabels and SystemLinesContainers,
        // create all System Lines, Brackets and MeasureNumbers (for all systems and for all pages)
        for (let idx: number = 0, len: number = this.graphicalMusicSheet.MusicPages.length; idx < len; ++idx) {
            const graphicalMusicPage: GraphicalMusicPage = this.graphicalMusicSheet.MusicPages[idx];
            for (let idx2: number = 0, len2: number = graphicalMusicPage.MusicSystems.length; idx2 < len2; ++idx2) {
                const isFirstSystem: boolean = idx === 0 && idx2 === 0;
                const musicSystem: MusicSystem = graphicalMusicPage.MusicSystems[idx2];
                musicSystem.setMusicSystemLabelsYPosition();
                if (!this.leadSheet) {
                    musicSystem.setYPositionsToVerticalLineObjectsAndCreateLines(this.rules);
                    musicSystem.createSystemLeftLine(this.rules.SystemThinLineWidth, this.rules.SystemLabelsRightMargin, isFirstSystem);
                    musicSystem.createInstrumentBrackets(this.graphicalMusicSheet.ParentMusicSheet.Instruments, this.rules.StaffHeight);
                    musicSystem.createGroupBrackets(this.graphicalMusicSheet.ParentMusicSheet.InstrumentalGroups, this.rules.StaffHeight, 0);
                    musicSystem.alignBeginInstructions();
                } else if (musicSystem === musicSystem.Parent.MusicSystems[0]) {
                    musicSystem.createSystemLeftLine(this.rules.SystemThinLineWidth, this.rules.SystemLabelsRightMargin, isFirstSystem);
                }
                musicSystem.calculateBorders(this.rules);
            }
            // The page layout reserves room for this shift below the systems.
            const distance: number = musicSystemBuilder.pageTopBorder(graphicalMusicPage.MusicSystems[0]);
            for (let idx2: number = 0, len2: number = graphicalMusicPage.MusicSystems.length; idx2 < len2; ++idx2) {
                const musicSystem: MusicSystem = graphicalMusicPage.MusicSystems[idx2];
                // let newPosition: PointF2D = new PointF2D(musicSystem.PositionAndShape.RelativePosition.x,
                // musicSystem.PositionAndShape.RelativePosition.y - distance);
                musicSystem.PositionAndShape.RelativePosition =
                    new PointF2D(musicSystem.PositionAndShape.RelativePosition.x, musicSystem.PositionAndShape.RelativePosition.y - distance);
            }
            // add ActivitySymbolClickArea - currently unused, extends boundingbox of MusicSystem unnecessarily -> PageRightMargin 0 impossible
            // for (let idx2: number = 0, len2: number = graphicalMusicPage.MusicSystems.length; idx2 < len2; ++idx2) {
            //     const musicSystem: MusicSystem = graphicalMusicPage.MusicSystems[idx2];
            //     for (let idx3: number = 0, len3: number = musicSystem.StaffLines.length; idx3 < len3; ++idx3) {
            //         const staffLine: StaffLine = musicSystem.StaffLines[idx3];
            //         staffLine.addActivitySymbolClickArea();
            //     }
            // }

            // calculate TopBottom Borders for all elements recursively
            //   necessary for composer label (page labels) for high notes in first system
            graphicalMusicPage.PositionAndShape.calculateTopBottomBorders();
            // TODO how much performance does this cost? can we reduce the amount of calculations, e.g. only checking top?

            // calculate all Labels's Positions for the first Page
            if (graphicalMusicPage === this.graphicalMusicSheet.MusicPages[0]) {
                this.calculatePageLabels(graphicalMusicPage);
            }

            // calculate TopBottom Borders for all elements recursively
            //   Only the page's own borders, unless the bounding boxes below it changed since the call above: page labels only add
            //   and position labels on the page, except for a single horizontal staffline (calculatePageLabels() recalculates them).
            graphicalMusicPage.PositionAndShape.calculateTopBottomBorders(this.rules.RenderSingleHorizontalStaffline);
            // (the line above is where top bottom borders were originally calculated, only once)
        }
    }

    /** Async-only helper: build the visible 2D measure list (mirror of the head of {@link calculateMusicSystems},
     *  lines building visibleMeasureList). Extracted so calculateMusicSystemsAsync can reuse it without
     *  touching the sync body. */
    protected collectVisibleMeasureList(): GraphicalMeasure[][] {
        const allMeasures: GraphicalMeasure[][] = this.graphicalMusicSheet.MeasureList;
        if (this.rules.MinMeasureToDrawIndex > allMeasures.length - 1) {
            log.debug("minimum measure to draw index out of range. resetting min measure index to limit.");
            this.rules.MinMeasureToDrawIndex = allMeasures.length - 1;
        }
        const visibleMeasureList: GraphicalMeasure[][] = [];
        for (let idx: number = this.rules.MinMeasureToDrawIndex, len: number = allMeasures.length;
            idx < len && idx <= this.rules.MaxMeasureToDrawIndex; ++idx) {
            const graphicalMeasures: GraphicalMeasure[] = allMeasures[idx];
            const visiblegraphicalMeasures: GraphicalMeasure[] = [];
            for (let idx2: number = 0, len2: number = graphicalMeasures.length; idx2 < len2; ++idx2) {
                const graphicalMeasure: GraphicalMeasure = allMeasures[idx][idx2];
                // (the staff's visibility, not isVisible(): a measure re-laid out in place still has the staffline of the last
                //   layout, which may be hidden in its system, see StaffLine.hiddenInSystem)
                if (graphicalMeasure?.ParentStaff.isVisible()) {
                    visiblegraphicalMeasures.push(graphicalMeasure);
                    if (this.rules.ColoringEnabled) {
                        for (const staffEntry of graphicalMeasure.staffEntries) {
                            for (const gve of staffEntry.graphicalVoiceEntries) {
                                gve.applyCustomNoteheads();
                                gve.color();
                            }
                        }
                    }
                }
            }
            visibleMeasureList.push(visiblegraphicalMeasures);
        }
        return visibleMeasureList;
    }

    /** Async-only helper: number of staff lines from the visible measure list (mirror of the sync
     *  "find out how many StaffLine Instances we need" loop, which breaks after the first entry). */
    protected countVisibleStaffLines(visibleMeasureList: GraphicalMeasure[][]): number {
        let numberOfStaffLines: number = 0;
        for (let idx: number = 0, len: number = visibleMeasureList.length; idx < len; ++idx) {
            const gmlist: GraphicalMeasure[] = visibleMeasureList[idx];
            numberOfStaffLines = Math.max(gmlist.length, numberOfStaffLines);
            break;
        }
        return numberOfStaffLines;
    }

    /** Async-only helper: update all StaffLine borders (mirror of the sync "update all StaffLine's Borders"
     *  double loop). */
    protected updateAllStaffLineBorders(): void {
        for (let idx2: number = 0, len2: number = this.musicSystems.length; idx2 < len2; ++idx2) {
            const musicSystem: MusicSystem = this.musicSystems[idx2];
            for (let idx3: number = 0, len3: number = musicSystem.StaffLines.length; idx3 < len3; ++idx3) {
                const staffLine: StaffLine = musicSystem.StaffLines[idx3];
                this.updateStaffLineBorders(staffLine);
            }
        }
    }

    /** Async-only helper: finalize systems on all pages (mirror of the sync tail of {@link calculateMusicSystems}:
     *  system lines/brackets, y-shift by the page's top border, page labels, top/bottom borders). */
    protected finalizePageSystems(musicSystemBuilder: MusicSystemBuilder): void {
        for (let idx: number = 0, len: number = this.graphicalMusicSheet.MusicPages.length; idx < len; ++idx) {
            const graphicalMusicPage: GraphicalMusicPage = this.graphicalMusicSheet.MusicPages[idx];
            for (let idx2: number = 0, len2: number = graphicalMusicPage.MusicSystems.length; idx2 < len2; ++idx2) {
                const isFirstSystem: boolean = idx === 0 && idx2 === 0;
                const musicSystem: MusicSystem = graphicalMusicPage.MusicSystems[idx2];
                musicSystem.setMusicSystemLabelsYPosition();
                if (!this.leadSheet) {
                    musicSystem.setYPositionsToVerticalLineObjectsAndCreateLines(this.rules);
                    musicSystem.createSystemLeftLine(this.rules.SystemThinLineWidth, this.rules.SystemLabelsRightMargin, isFirstSystem);
                    musicSystem.createInstrumentBrackets(this.graphicalMusicSheet.ParentMusicSheet.Instruments, this.rules.StaffHeight);
                    musicSystem.createGroupBrackets(this.graphicalMusicSheet.ParentMusicSheet.InstrumentalGroups, this.rules.StaffHeight, 0);
                    musicSystem.alignBeginInstructions();
                } else if (musicSystem === musicSystem.Parent.MusicSystems[0]) {
                    musicSystem.createSystemLeftLine(this.rules.SystemThinLineWidth, this.rules.SystemLabelsRightMargin, isFirstSystem);
                }
                musicSystem.calculateBorders(this.rules);
            }
            // The page layout reserves room for this shift below the systems.
            const distance: number = musicSystemBuilder.pageTopBorder(graphicalMusicPage.MusicSystems[0]);
            for (let idx2: number = 0, len2: number = graphicalMusicPage.MusicSystems.length; idx2 < len2; ++idx2) {
                const musicSystem: MusicSystem = graphicalMusicPage.MusicSystems[idx2];
                musicSystem.PositionAndShape.RelativePosition =
                    new PointF2D(musicSystem.PositionAndShape.RelativePosition.x, musicSystem.PositionAndShape.RelativePosition.y - distance);
            }
            graphicalMusicPage.PositionAndShape.calculateTopBottomBorders();
            if (graphicalMusicPage === this.graphicalMusicSheet.MusicPages[0]) {
                this.calculatePageLabels(graphicalMusicPage);
            }
            graphicalMusicPage.PositionAndShape.calculateTopBottomBorders(this.rules.RenderSingleHorizontalStaffline);
        }
    }

    /**
     * Loading-path async mirror of {@link calculateMusicSystems}: same step order and output, but yields
     * to the event loop after each step and, most importantly, chunks the dominant skyline pass. Progress
     * bands from the measured cost split: pre-skyline ~0.06, skyline ~0.06..0.86, post-skyline ~0.86..1.0.
     */
    protected async calculateMusicSystemsAsync(yielder: CooperativeYielder,
                                               onProgress?: (progress: number) => void): Promise<void> {
        this.lastAsyncMusicSystemsTimings = undefined;
        const musicSystemsStartedAt: number = performance.now();
        if (!this.graphicalMusicSheet.MeasureList) {
            onProgress?.(1.0);
            return;
        }
        const allMeasures: GraphicalMeasure[][] = this.graphicalMusicSheet.MeasureList;
        if (!allMeasures) {
            onProgress?.(1.0);
            return;
        }
        const visibleMeasureList: GraphicalMeasure[][] = this.collectVisibleMeasureList();
        const numberOfStaffLines: number = this.countVisibleStaffLines(visibleMeasureList);
        if (numberOfStaffLines === 0) {
            onProgress?.(1.0);
            return;
        }

        const preSkylineEnd: number = 0.06;
        const skylineEnd: number = 0.86;
        const step: (run: () => void, progress?: number) => Promise<void> =
            async (run: () => void, progress?: number): Promise<void> => {
                run();
                if (progress !== undefined) {
                    onProgress?.(progress);
                }
                if (yielder.needsYield) { await yielder.yieldNow(); }
            };

        const musicSystemBuilder: MusicSystemBuilder = new MusicSystemBuilder();
        musicSystemBuilder.endWordsWidth = (sourceMeasure: SourceMeasure): number => this.endWordsWidth(sourceMeasure);
        musicSystemBuilder.multiRestWordsWidth = (sourceMeasure: SourceMeasure): number => this.multiRestWordsWidth(sourceMeasure);
        musicSystemBuilder.lastMeasureWordsWidth = (measures: GraphicalMeasure[]): number => this.lastMeasureWordsWidth(measures);
        musicSystemBuilder.tempoRowsWidth = (measure: GraphicalMeasure): number => this.tempoRowsWidth(measure);
        musicSystemBuilder.showAccidentalsAtSystemStart = (sourceMeasure: SourceMeasure): void => this.showAccidentalsAtSystemStart(sourceMeasure);
        await step(() => musicSystemBuilder.initialize(this.graphicalMusicSheet, visibleMeasureList, numberOfStaffLines));
        await step(() => { this.musicSystems = musicSystemBuilder.buildMusicSystems(); }, 0.02);

        await step(() => this.formatMeasures(), 0.04);

        if (!this.leadSheet) {
            await step(() => this.optimizeRestPlacement());
            await step(() => this.calculateStaffEntryArticulationMarks());
            this.clearCrossStaffCurves();
            if (this.rules.RenderSlurs) {
                await step(() => this.calculateTieCurves());
            }
        }
        onProgress?.(preSkylineEnd);

        // (before the sky and bottom lines, see calculateMusicSystems())
        await step(() => this.calculateTupletNumbers(), preSkylineEnd);
        const skylineStartedAt: number = performance.now();
        await this.calculateSkyBottomLinesAsync(yielder,
            (done: number, total: number): void => {
                if (total > 0) {
                    onProgress?.(preSkylineEnd + (skylineEnd - preSkylineEnd) * done / total);
                }
            });
        const skylineCompletedAt: number = performance.now();

        await step(() => this.reserveSkylineForMeasureRepeats(), 0.87);
        await step(() => this.calculateKeyboardHandBrackets());
        await step(() => this.reserveOrnamentsOverSkylineRange());
        await step(() => this.reserveTremolosBetweenNotes());

        if (this.rules.RenderMeasureNumbers) {
            await step(() => {
                for (let idx: number = 0, len: number = this.musicSystems.length; idx < len; ++idx) {
                    this.calculateMeasureNumberPlacement(this.musicSystems[idx]);
                }
            });
        }
        if (this.rules.RenderFingerings) {
            await step(() => this.calculateFingerings());
        }
        if (!this.leadSheet && this.rules.RenderSlurs) {
            await step(() => this.calculateSlurs(), 0.89);
        }
        await step(() => this.calculateGlissandi());
        if (this.rules.RenderMeasureNumbers) {
            await step(() => {
                for (let idx: number = 0, len: number = this.musicSystems.length; idx < len; ++idx) {
                    this.calculateMeasureNumberSkyline(this.musicSystems[idx]);
                }
            });
        }
        if (!this.leadSheet) {
            await step(() => this.calculateDirectionFermatas());
            await step(() => this.calculateOrnaments());
            // the wavy lines before the octave shifts, as in calculateMusicSystems()
            if (this.rules.RenderWavyLines) {
                await step(() => this.calculateWavyLines());
            }
        }
        await step(() => this.calculateChordSymbols(), 0.91);
        this.saveSkyBottomLinesBeforeExpressions();
        if (!this.leadSheet) {
            await step(() => this.calculateDynamicExpressions());
            await step(() => this.calculateExpressionAlignements());
            await step(() => this.calculateMoodAndUnknownExpressions());
            await step(() => this.extendKeyboardHandBracketsToHandTexts());
            await step(() => this.calculateOctaveShifts());
            if (this.rules.RenderPedals) {
                await step(() => this.calculatePedals());
            }
            await step(() => this.calculateWordRepetitionInstructions());
        }
        await step(() => this.calculateRepetitionEndings());
        if (!this.leadSheet) {
            await step(() => this.calculateTempoExpressions());
        }
        await step(() => this.calculateExpressionDashes());
        await step(() => this.calculateRehearsalMarks(), 0.94);

        await step(() => this.calculateLyricsPosition());

        await step(() => this.updateAllStaffLineBorders(), 0.96);

        await step(() => musicSystemBuilder.calculateSystemYLayout());
        await step(() => this.calculateComments());
        await step(() => this.calculateMarkedAreas(), 0.98);

        await step(() => this.finalizePageSystems(musicSystemBuilder), 1.0);
        const musicSystemsCompletedAt: number = performance.now();
        this.lastAsyncMusicSystemsTimings = {
            totalMs: musicSystemsCompletedAt - musicSystemsStartedAt,
            preSkylineMs: skylineStartedAt - musicSystemsStartedAt,
            skylineMs: skylineCompletedAt - skylineStartedAt,
            postSkylineMs: musicSystemsCompletedAt - skylineCompletedAt,
        };
    }

    /**
     * Loading-path async mirror of {@link calculateSkyBottomLines}. Base implementation is an empty
     * override (like the sync base); VexFlowMusicSheetCalculator provides the real chunked computation.
     * {@link onCellProcessed} reports (done, total) skyline cells for progress UIs.
     */
    protected async calculateSkyBottomLinesAsync(yielder: CooperativeYielder,
                                                 onCellProcessed?: (done: number, total: number) => void): Promise<void> {
        // override in VexFlowMusicSheetCalculator
    }

    protected calculateMarkedAreas(): void {
        //log.debug("calculateMarkedAreas not implemented");
        return;
    }

    protected calculateComments(): void {
        //log.debug("calculateComments not implemented");
        return;
    }

    protected calculateChordSymbols(): void {
        for (const musicSystem of this.musicSystems) {
            for (const staffLine of musicSystem.StaffLines) {
                // the x positions first: the y-alignment (calculateAlignedChordSymbolsOffset()) reads the skyline where the chord symbols are
                for (let measureStafflineIndex: number = 0; measureStafflineIndex < staffLine.Measures.length; measureStafflineIndex++) {
                    this.calculateChordSymbolsXPositions(staffLine.Measures[measureStafflineIndex], measureStafflineIndex, musicSystem);
                }
                const skybottomcalculator: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
                let minimumOffset: number = Number.MAX_SAFE_INTEGER; // only calculated if option set
                let maximumOffset: number = Number.MIN_SAFE_INTEGER;
                if (this.rules.ChordSymbolYAlignment && this.rules.ChordSymbolYAlignmentScope === "staffline") {
                    // get the max y position of all chord symbols in the staffline in advance
                    const alignmentScopedStaffEntries: GraphicalStaffEntry[] = [];
                    for (const measure of staffLine.Measures) {
                        alignmentScopedStaffEntries.push(...measure.staffEntries);
                    }
                    const { minOffset, maxOffset } = this.calculateAlignedChordSymbolsOffset(alignmentScopedStaffEntries, skybottomcalculator);
                    minimumOffset = minOffset;
                    maximumOffset = maxOffset;
                }
                for (let measureStafflineIndex: number = 0; measureStafflineIndex < staffLine.Measures.length; measureStafflineIndex++) {
                    const measure: GraphicalMeasure = staffLine.Measures[measureStafflineIndex];
                    if (this.rules.ChordSymbolYAlignment && this.rules.ChordSymbolYAlignmentScope === "measure") {
                        const { minOffset, maxOffset } = this.calculateAlignedChordSymbolsOffset(measure.staffEntries, skybottomcalculator);
                        minimumOffset = minOffset;
                        maximumOffset = maxOffset;
                    }
                    for (const staffEntry of measure.staffEntries) {
                        if (!staffEntry.graphicalChordContainers || staffEntry.graphicalChordContainers.length === 0) {
                            continue;
                        }
                        for (const graphicalChordContainer of staffEntry.graphicalChordContainers) {
                            const gps: BoundingBox = graphicalChordContainer.PositionAndShape;
                            const parentBbox: BoundingBox = gps.Parent; // usually the staffEntry (bbox), but sometimes measure (for whole measure rests)
                            const start: number = gps.BorderMarginLeft + parentBbox.AbsolutePosition.x + gps.RelativePosition.x;
                            const end: number = gps.BorderMarginRight + parentBbox.AbsolutePosition.x + gps.RelativePosition.x;
                            const placement: PlacementEnum = graphicalChordContainer.GetChordSymbolContainer.Placement;
                            if (placement === PlacementEnum.Below) {
                                if (!this.rules.ChordSymbolYAlignment || maximumOffset < 0) {
                                    maximumOffset = skybottomcalculator.getBottomLineMaxInRange(start, end);
                                }
                            } else if (placement === PlacementEnum.Above) {
                                if (!this.rules.ChordSymbolYAlignment || minimumOffset > 0) {
                                    //minimumOffset = this.calculateAlignedChordSymbolsOffset([staffEntry], skybottomcalculator);
                                    minimumOffset = skybottomcalculator.getSkyLineMinInRange(start, end); // same as above, less code executed
                                }
                            }
                            // even with y-aligned chord symbols (ChordSymbolYAlignment), don't overlap chord symbols
                            //   already placed in this range, e.g. the previous chord symbol in a too narrow measure (#1688).
                            //   (the aligned offsets don't include chord symbols placed after their calculation,
                            //   so a colliding chord symbol needs to be put above (below for placement below) the aligned position)
                            let chordMaximumOffset: number = maximumOffset;
                            let chordMinimumOffset: number = minimumOffset;
                            if (this.rules.ChordSymbolYAlignment) {
                                // check the collision only for the label without its margins (BorderLeft instead of BorderMarginLeft),
                                //   so that chord symbols whose (visible) labels don't collide stay on the aligned position
                                const collisionStart: number = gps.BorderLeft + parentBbox.AbsolutePosition.x + gps.RelativePosition.x;
                                const collisionEnd: number = gps.BorderRight + parentBbox.AbsolutePosition.x + gps.RelativePosition.x;
                                if (placement === PlacementEnum.Below) {
                                    chordMaximumOffset = Math.max(chordMaximumOffset,
                                                                  skybottomcalculator.getBottomLineMaxInRange(collisionStart, collisionEnd));
                                } else {
                                    chordMinimumOffset = Math.min(chordMinimumOffset,
                                                                  skybottomcalculator.getSkyLineMinInRange(collisionStart, collisionEnd));
                                }
                            }
                            // the same distance to what is under them for all chord symbols of the staff entry:
                            //   they are placed next to each other (VexFlowGraphicalSymbolFactory.createChordSymbols()), not stacked
                            let yShift: number = this.rules.ChordSymbolYOffset;
                            yShift += 0.1; // above is a bit closer to the notes than below ones for some reason
                            const gLabel: GraphicalLabel = graphicalChordContainer.GraphicalLabel;
                            if (placement !== PlacementEnum.Below) {
                                yShift *= -1;
                                // the fretboard diagram is between the text and the staff
                                if (gLabel instanceof GraphicalChordFrameLabel) {
                                    yShift -= gLabel.FrameHeight;
                                }
                            }
                            // the minimum distance to the staff (ChordSymbolMinimumBaselineAboveStaff/BelowStaff), e.g. over a whole rest:
                            //   place the chord symbol as if what is under it reached up (down) to where the label has its baseline at that distance.
                            //   MusicSheetDrawer.drawLabel() draws the text in a box 1.2 text heights high, the baseline 1 text height under its top.
                            //   With the default ChordSymbolTextAlignmentTop/Bottom, the label's position is the box bottom above the staff, its top below.
                            if (placement === PlacementEnum.Below) {
                                if (this.rules.ChordSymbolMinimumBaselineBelowStaff > 0) {
                                    const minimumLabelY: number = staffLine.StaffHeight + this.rules.ChordSymbolMinimumBaselineBelowStaff -
                                        gLabel.Label.fontHeight;
                                    chordMaximumOffset = Math.max(chordMaximumOffset, minimumLabelY - yShift);
                                }
                            } else if (this.rules.ChordSymbolMinimumBaselineAboveStaff > 0) {
                                const minimumLabelY: number = -this.rules.ChordSymbolMinimumBaselineAboveStaff + 0.2 * gLabel.Label.fontHeight;
                                chordMinimumOffset = Math.min(chordMinimumOffset, minimumLabelY - yShift);
                            }
                            // update the sky (bottom) line up to the label where it is drawn, with its yShift (e.g. a larger ChordSymbolYOffset):
                            //   to the top (bottom) of its text, without its margin, like for fingerings. With the default ChordSymbolYOffset,
                            //   the yShift is as large as the margin, so that's where the offset plus BorderMarginTop (BorderMarginBottom) is,
                            //   to the last bit with yShift added to the border first (the y positions of the systems are rounded to pixels).
                            if (placement === PlacementEnum.Below) {
                                gLabel.PositionAndShape.RelativePosition.y = chordMaximumOffset + yShift;
                                gLabel.setLabelPositionAndShapeBorders();
                                gLabel.PositionAndShape.calculateBoundingBox();
                                skybottomcalculator.updateBottomLineInRange(start, end,
                                    chordMaximumOffset + (yShift + gLabel.PositionAndShape.BorderBottom) +
                                    this.rules.ChordSymbolBottomMargin); // TODO somehow off without margin for I numeral
                            } else {
                                gLabel.PositionAndShape.RelativePosition.y = chordMinimumOffset + yShift;
                                gLabel.setLabelPositionAndShapeBorders();
                                gLabel.PositionAndShape.calculateBoundingBox();
                                skybottomcalculator.updateSkyLineInRange(start, end, chordMinimumOffset + (yShift + gLabel.PositionAndShape.BorderTop));
                            }
                        }
                    }
                }
            }
        }
    }

    /**
     * Sets the x positions of the chord symbols of a measure (relative to their parent bounding boxes), before their y positions:
     * a chord symbol not over a note goes from its staff entry (which has no x position without notes) to the measure,
     * at an x proportional to its timestamp in the measure, and a chord symbol over a whole measure rest after the begin instructions.
     * @param measure The measure whose chord symbols to position.
     * @param measureStafflineIndex The index of the measure in its staffline, to find the measures of the other staves in musicSystem.
     * @param musicSystem The system of the measure: chord symbols without a staff entry x position take the x position
     *   of a staff entry with the same timestamp in the other staves.
     */
    protected calculateChordSymbolsXPositions(measure: GraphicalMeasure, measureStafflineIndex: number, musicSystem: MusicSystem): void {
        let previousChordContainer: GraphicalChordSymbolContainer;
        for (const staffEntry of measure.staffEntries) {
            if (!staffEntry.graphicalChordContainers || staffEntry.graphicalChordContainers.length === 0) {
                continue;
            }
            for (const graphicalChordContainer of staffEntry.graphicalChordContainers) {
                // check for chord not over a note
                if (staffEntry.graphicalVoiceEntries.length === 0 && staffEntry.relInMeasureTimestamp.RealValue > 0) {
                    // re-position (second chord symbol on whole measure rest)
                    let firstNoteStartX: number = 0;
                    if (measure.staffEntries[0].relInMeasureTimestamp.RealValue === 0) {
                        firstNoteStartX = measure.staffEntries[0].PositionAndShape.RelativePosition.x;
                        if (measure.MeasureNumber === 1) {
                            firstNoteStartX += this.rules.ChordSymbolWholeMeasureRestXOffsetMeasure1;
                            // shift second chord same way as first chord
                        }
                    }
                    // between the notes around it, or the last one and the end of the measure
                    const time: number = staffEntry.relInMeasureTimestamp.RealValue;
                    const noteBefore: GraphicalStaffEntry = MusicSheetCalculator.noteEntryBefore(measure.staffEntries, time);
                    const noteAfter: GraphicalStaffEntry = measure.staffEntries.find(entry =>
                        entry.graphicalVoiceEntries.length > 0 && entry.relInMeasureTimestamp.RealValue > time);
                    const startX: number = noteBefore?.PositionAndShape.RelativePosition.x ?? firstNoteStartX;
                    const startTime: number = noteBefore?.relInMeasureTimestamp.RealValue ?? 0;
                    const endX: number = noteAfter?.PositionAndShape.RelativePosition.x ??
                        measure.PositionAndShape.Size.width - measure.endInstructionsWidth;
                    const endTime: number = noteAfter?.relInMeasureTimestamp.RealValue ?? measure.parentSourceMeasure.Duration.RealValue;
                    let newStartX: number = startX + (endX - startX) * (time - startTime) / (endTime - startTime) +
                        graphicalChordContainer.PositionAndShape.BorderMarginLeft; // negative -> shift a bit left to where it starts visually
                    if (previousChordContainer) {
                        // prevent overlap to previous chord symbol
                        newStartX = Math.max(newStartX, previousChordContainer.PositionAndShape.RelativePosition.x +
                            previousChordContainer.GraphicalLabel.PositionAndShape.Size.width +
                            this.rules.ChordSymbolXSpacing);
                    }
                    graphicalChordContainer.PositionAndShape.RelativePosition.x = newStartX;
                    graphicalChordContainer.PositionAndShape.Parent = measure.staffEntries[0].PositionAndShape.Parent;
                    // TODO it would be more clean to set the staffEntry relative position instead of the container's,
                    //   so that the staff entry also gets a valid position (and not relative 0),
                    //   but this is tricky with elongationFactor, skyline etc, would need some adjustments
                    // // graphicalChordContainer.PositionAndShape.Parent = measure.staffEntries[0].PositionAndShape.Parent; // not here
                    // //   don't switch parent from StaffEntry if setting staffEntry.x
                    // staffEntry.PositionAndShape.RelativePosition.x = newStartX;
                    // staffEntry.PositionAndShape.calculateAbsolutePosition();
                }
                const gps: BoundingBox = graphicalChordContainer.PositionAndShape;
                const parentBbox: BoundingBox = gps.Parent; // usually the staffEntry (bbox), but sometimes measure (for whole measure rests)
                if (parentBbox.DataObject instanceof GraphicalMeasure) {
                    if (staffEntry.relInMeasureTimestamp.RealValue === 0) {
                        gps.RelativePosition.x = Math.max(measure.beginInstructionsWidth, gps.RelativePosition.x);
                        // beginInstructionsWidth wasn't set correctly before this
                        if (measure.MeasureNumber === 1 && gps.RelativePosition.x > 3) {
                            gps.RelativePosition.x += this.rules.ChordSymbolWholeMeasureRestXOffsetMeasure1;
                        }
                    }
                }
                // check if there already exists a vertical staffentry with the same relative timestamp,
                //   use its relativePosition (= x-align chord symbols to vertical staffentries in other measures)
                if (staffEntry.PositionAndShape.RelativePosition.x === 0) {
                    const verticalMeasures: GraphicalMeasure[] = musicSystem.GraphicalMeasures[measureStafflineIndex];
                    for (const verticalMeasure of verticalMeasures) {
                        let positionFound: boolean = false;
                        for (const verticalSe of verticalMeasure.staffEntries) {
                            if (verticalSe.relInMeasureTimestamp === staffEntry.relInMeasureTimestamp &&
                                verticalSe.PositionAndShape.RelativePosition.x !== 0) {
                                gps.RelativePosition.x = verticalSe.PositionAndShape.RelativePosition.x;
                                positionFound = true;
                                break;
                            }
                        }
                        if (positionFound) {
                            break;
                        }
                    }
                }
                previousChordContainer = graphicalChordContainer;
            }
        }
        this.spreadChordSymbols(measure);
    }

    /** The last staff entry with notes before `time` in the measure, without one at its start (it can be a whole measure rest,
     *  drawn in the middle). */
    private static noteEntryBefore(staffEntries: GraphicalStaffEntry[], time: number): GraphicalStaffEntry | undefined {
        return staffEntries.filter(entry => entry.graphicalVoiceEntries.length > 0 &&
            entry.relInMeasureTimestamp.RealValue > 0 && entry.relInMeasureTimestamp.RealValue < time).pop();
    }

    /** Chord symbols are printed next to each other: one that isn't over a note goes between its neighbors (or the end of
     *  the measure), after the note before it, for which [[chordSymbolElongation]] made room. */
    private spreadChordSymbols(measure: GraphicalMeasure): void {
        const slots: ChordSlot[] = MusicSheetCalculator.chordSlots(measure.staffEntries);
        if (!slots.some(slot => slot.movable)) {
            return;
        }
        const xOf: (slot: ChordSlot) => number = slot => slot.chord.PositionAndShape.RelativePosition.x +
            (slot.chord.PositionAndShape.Parent === slot.staffEntry.PositionAndShape ? slot.staffEntry.PositionAndShape.RelativePosition.x : 0);
        let end: number = measure.PositionAndShape.Size.width - measure.endInstructionsWidth - this.rules.ChordSymbolRelativeXOffset;
        for (const slot of slots.slice().reverse()) {
            if (slot.movable) {
                slot.chord.PositionAndShape.RelativePosition.x = Math.min(xOf(slot), end - slot.width);
            }
            end = xOf(slot) - this.rules.ChordSymbolXSpacing;
        }
        let start: number = Number.NEGATIVE_INFINITY;
        for (const slot of slots) {
            if (slot.movable) {
                const noteX: number = MusicSheetCalculator.noteEntryBefore(measure.staffEntries, slot.staffEntry.relInMeasureTimestamp.RealValue)
                    ?.PositionAndShape.RelativePosition.x ?? start;
                slot.chord.PositionAndShape.RelativePosition.x = Math.max(xOf(slot), start, noteX);
            }
            start = xOf(slot) + slot.width + this.rules.ChordSymbolXSpacing;
        }
    }

    /** The x in the staffline for words at the time of a fretboard diagram that isn't over a note, e.g. its "(open)"
     *  (Romberg, Lover, Come Back to Me m16), which stood over the diagram before. */
    private static chordFrameXAt(measure: GraphicalMeasure, timestamp: Fraction): number | undefined {
        for (const slot of MusicSheetCalculator.chordSlots(measure.staffEntries)) {
            if (slot.movable && slot.chord.PositionAndShape.Parent !== slot.staffEntry.PositionAndShape &&
                slot.staffEntry.relInMeasureTimestamp.Equals(timestamp)) {
                return measure.PositionAndShape.RelativePosition.x + slot.chord.PositionAndShape.RelativePosition.x;
            }
        }
        return undefined;
    }

    /** The chord symbols of a measure to space, in order: those with a fretboard diagram, or all when one comes between or after
     *  the notes of the measure (over a single whole note they are stacked in a narrow measure, see calculateChordSymbols()). */
    private static chordSlots(staffEntries: GraphicalStaffEntry[]): ChordSlot[] {
        const slots: ChordSlot[] = [];
        for (const staffEntry of staffEntries) {
            for (const chord of staffEntry.graphicalChordContainers ?? []) {
                slots.push({
                    chord,
                    movable: staffEntry.graphicalVoiceEntries.length === 0 && staffEntry.relInMeasureTimestamp.RealValue > 0,
                    staffEntry,
                    width: chord.PositionAndShape.Size.width,
                });
            }
        }
        const amongNotes: boolean = slots.some(slot => slot.movable &&
            MusicSheetCalculator.noteEntryBefore(staffEntries, slot.staffEntry.relInMeasureTimestamp.RealValue) !== undefined);
        return amongNotes ? slots : slots.filter(slot => slot.chord.GraphicalLabel instanceof GraphicalChordFrameLabel);
    }

    /** How much wider than `oldWidth` a measure has to be for its chord symbols to stand next to each other (1 if it
     *  needn't), also those that aren't over a note (Romberg, Lover, Come Back to Me m16, m36), and these after the note
     *  before them (Johnson, Charleston m53: Gdim on beat 4, over a half note on beat 3). */
    protected chordSymbolElongation(staffEntries: GraphicalStaffEntry[], oldWidth: number): number {
        const slots: ChordSlot[] = MusicSheetCalculator.chordSlots(staffEntries);
        if (!slots.some(slot => slot.movable)) {
            return 1; // (over notes: see calculateElongationFactor())
        }
        let factor: number = 1;
        // where the chord symbols can start, and the width needed from there
        let starts: { x: number, needed: number }[] = [{ needed: 0, x: 0 }];
        const fitUntil: (x: number) => void = x => {
            for (const start of starts) {
                if (x > start.x) {
                    factor = Math.max(factor, start.needed / (x - start.x));
                }
            }
        };
        for (const slot of slots) {
            if (!slot.movable) {
                const x: number = slot.chord.PositionAndShape.Parent === slot.staffEntry.PositionAndShape ?
                    slot.staffEntry.PositionAndShape.RelativePosition.x : 0;
                fitUntil(x);
                starts = [{ needed: 0, x }];
            } else {
                const noteX: number = MusicSheetCalculator.noteEntryBefore(staffEntries, slot.staffEntry.relInMeasureTimestamp.RealValue)
                    ?.PositionAndShape.RelativePosition.x;
                if (noteX > starts[starts.length - 1].x) {
                    starts.push({ needed: 0, x: noteX });
                }
            }
            starts.forEach(start => start.needed += slot.width + this.rules.ChordSymbolXSpacing);
        }
        fitUntil(oldWidth);
        return factor;
    }

    /**
     * Returns the highest (minimum) skyline and lowest (maximum) bottom line value under the chord symbols of the given staff entries,
     * where they are drawn (see calculateChordSymbolsXPositions(), called before), to place them at one y position.
     * @param staffEntries The staff entries whose chord symbols to align, e.g. of a staffline or measure (ChordSymbolYAlignmentScope).
     * @param sbc The sky and bottom line calculator of the staffline of the staff entries.
     * @returns The minimum skyline value under chord symbols placed above, and the maximum bottom line value under chord symbols
     *   placed below (Number.MAX_SAFE_INTEGER and Number.MIN_SAFE_INTEGER if there are none).
     */
    protected calculateAlignedChordSymbolsOffset(staffEntries: GraphicalStaffEntry[], sbc: SkyBottomLineCalculator):
        {minOffset: number, maxOffset: number}
    {
        let minOffset: number = Number.MAX_SAFE_INTEGER;
        let maxOffset: number = Number.MIN_SAFE_INTEGER;
        for (const staffEntry of staffEntries) {
            for (const graphicalChordContainer of staffEntry.graphicalChordContainers) {
                const gps: BoundingBox = graphicalChordContainer.PositionAndShape;
                const parentBbox: BoundingBox = gps.Parent; // usually the staffEntry (bbox), but sometimes measure (for whole measure rests)
                const start: number = gps.BorderMarginLeft + parentBbox.AbsolutePosition.x + gps.RelativePosition.x;
                const end: number = gps.BorderMarginRight + parentBbox.AbsolutePosition.x + gps.RelativePosition.x;
                const placement: PlacementEnum = graphicalChordContainer.GetChordSymbolContainer.Placement;
                if (placement === PlacementEnum.Above) {
                    minOffset = Math.min(minOffset, sbc.getSkyLineMinInRange(start, end));
                } else if (placement === PlacementEnum.Below) {
                    maxOffset = Math.max(maxOffset, sbc.getBottomLineMaxInRange(start, end));
                }
            }
        }
        return {minOffset, maxOffset};
    }

    /**
     * Do layout on staff measures which only consist of a full rest.
     * @param rest
     * @param gse
     * @param measure
     */
    protected layoutMeasureWithWholeRest(rest: GraphicalNote, gse: GraphicalStaffEntry,
                                         measure: GraphicalMeasure): void {
        return;
    }

    protected layoutBeams(staffEntry: GraphicalStaffEntry): void {
        return;
    }

    protected layoutArticulationMarks(articulations: Articulation[], voiceEntry: VoiceEntry, graphicalStaffEntry: GraphicalStaffEntry): void {
        return;
    }

    protected layoutOrnament(ornaments: OrnamentContainer, voiceEntry: VoiceEntry,
                             graphicalStaffEntry: GraphicalStaffEntry): void {
        return;
    }

    /**
     * The clefs a measure that a multirest given in the XML takes in changes to (inside it or at its end) are active after the
     * multirest: the measure isn't laid out (createGraphicalMeasuresForSourceMeasure()), which keeps them up to date otherwise
     * (Saint-Saëns, Bassoon Sonata Op. 168 II m72: the tenor clef at the end of the multirest m70-72; the notes after it were
     * placed for the bass clef).
     */
    public static updateActiveClefsOfMultiRestMeasure(sourceMeasure: SourceMeasure, activeClefs: ClefInstruction[]): void {
        for (let staffIndex: number = 0; staffIndex < activeClefs.length; staffIndex++) {
            const entries: SourceStaffEntry[] = [...sourceMeasure.getEntriesPerStaff(staffIndex), sourceMeasure.LastInstructionsStaffEntries[staffIndex]];
            for (const entry of entries) {
                for (const instruction of entry?.Instructions ?? []) {
                    if (instruction instanceof ClefInstruction && activeClefs[staffIndex]?.ClefType !== ClefEnum.TAB) {
                        activeClefs[staffIndex] = instruction;
                    }
                }
            }
        }
    }

    /** Raise the fermatas of a measure over the slurs above them (after the slurs are laid out). */
    protected layoutFermatasOverSlurs(measure: GraphicalMeasure): void {
        return;
    }

    protected calculateRestNotePlacementWithinGraphicalBeam(graphicalStaffEntry: GraphicalStaffEntry,
                                                            restNote: GraphicalNote,
                                                            previousNote: GraphicalNote,
                                                            nextStaffEntry: GraphicalStaffEntry,
                                                            nextNote: GraphicalNote): void {
        return;
    }

    protected calculateTupletNumbers(): void {
        if (!this.rules.TupletNumberLimitConsecutiveRepetitions) {
            return;
        }
        let currentTupletNumber: number = -1;
        let currentTypeLength: Fraction = undefined;
        let consecutiveTupletCount: number = 0;
        let currentTuplet: Tuplet = undefined;
        let skipTuplet: Tuplet = undefined; // if set, ignore (further) handling of this tuplet
        const disabledPerVoice: object = {};
        for (const instrument of this.graphicalMusicSheet.ParentMusicSheet.Instruments) {
            for (const voice of instrument.Voices) {
                consecutiveTupletCount = 0; // reset for next voice
                disabledPerVoice[voice.VoiceId] = {};
                for (const ve of voice.VoiceEntries) {
                    if (ve.Notes.length > 0) {
                        const firstNote: Note = ve.Notes[0];
                        if (!firstNote.NoteTuplet ||
                            firstNote.NoteTuplet.shouldBeBracketed(
                                this.rules.TupletsBracketedUseXMLValue,
                                this.rules.TupletsBracketed,
                                this.rules.TripletsBracketed
                            )
                        ) {
                            // don't disable tuplet numbers under these conditions, reset consecutive tuplet count
                            currentTupletNumber = -1;
                            consecutiveTupletCount = 0;
                            currentTuplet = undefined;
                            currentTypeLength = undefined;
                            continue;
                        }
                        if (firstNote.NoteTuplet === skipTuplet) {
                            continue;
                        }
                        let typeLength: Fraction = firstNote.TypeLength;
                        if (!typeLength) {
                            // shouldn't happen, now that rest notes have TypeLength set too, see VoiceGenerator.addRestNote(), addSingleNote()
                            //   see test_tuplets_starting_with_rests_layout.mxl (first measure bass)
                            log.warn("note missing TypeLength");
                            typeLength = firstNote.NoteTuplet.Fractions[0];
                        }
                        // An explicit show-number="actual"/"both" in the XML asks for the number on this group:
                        // it is exempt from being hidden, but still counts towards the consecutive repetitions of its neighbours.
                        const keepNumber: boolean = firstNote.NoteTuplet.ShowNumberActualGivenInXml &&
                            this.rules.TupletNumberUseShowActualXMLValue;
                        if (firstNote.NoteTuplet !== currentTuplet) {
                            if (disabledPerVoice[voice.VoiceId][firstNote.NoteTuplet.TupletLabelNumber]) {
                                if (disabledPerVoice[voice.VoiceId][firstNote.NoteTuplet.TupletLabelNumber][typeLength.RealValue]) {
                                    firstNote.NoteTuplet.RenderTupletNumber = keepNumber;
                                    skipTuplet = firstNote.NoteTuplet;
                                    continue;
                                }
                            }
                        }
                        if (firstNote.NoteTuplet.TupletLabelNumber !== currentTupletNumber ||
                            !typeLength.Equals(currentTypeLength) ||
                            firstNote.NoteTuplet.Bracket) {
                            currentTupletNumber = firstNote.NoteTuplet.TupletLabelNumber;
                            currentTypeLength = typeLength;
                            consecutiveTupletCount = 0;
                        }
                        currentTuplet = firstNote.NoteTuplet;
                        consecutiveTupletCount++;
                        if (consecutiveTupletCount <= this.rules.TupletNumberMaxConsecutiveRepetitions) {
                            firstNote.NoteTuplet.RenderTupletNumber = true; // need to re-activate after re-render when it was set to false
                        }
                        if (consecutiveTupletCount > this.rules.TupletNumberMaxConsecutiveRepetitions) {
                            firstNote.NoteTuplet.RenderTupletNumber = keepNumber;
                            if (this.rules.TupletNumberAlwaysDisableAfterFirstMax) {
                                if (!disabledPerVoice[voice.VoiceId][currentTupletNumber]) {
                                    disabledPerVoice[voice.VoiceId][currentTupletNumber] = {};
                                }
                                disabledPerVoice[voice.VoiceId][currentTupletNumber][typeLength.RealValue] = true;
                            }
                        }
                        skipTuplet = currentTuplet;
                    }
                }
            }
        }
        return;
    }

    protected calculateSlurs(): void {
        return;
    }

    protected calculateGlissandi(): void {
        return;
    }

    protected calculateDynamicExpressionsForMultiExpression(multiExpression: MultiExpression, measureIndex: number, staffIndex: number): void {
        return;
    }

    /** Calculates a wedge that starts before the drawing range and ends in it or after it, see calculateWedgesStartingBeforeDrawingRange(). */
    protected calculateWedgeStartingBeforeDrawingRange(wedge: ContinuousDynamicExpression, firstMeasureIndex: number, staffIndex: number): void {
        return;
    }


    /**
     * This method calculates the RelativePosition of a single verbal GraphicalContinuousDynamic.
     * @param graphicalContinuousDynamic Graphical continous dynamic to be calculated
     * @param startPosInStaffline Starting point in staff line
     */
    protected calculateGraphicalVerbalContinuousDynamic(graphicalContinuousDynamic: GraphicalContinuousDynamicExpression,
                                                        startPosInStaffline: PointF2D): void {
        // if ContinuousDynamicExpression is given from words
        // The label is at (0, 0) in the expression's box (see VexFlowContinuousDynamicExpression), so the box is positioned,
        //   like the box of an instantaneous dynamic: the alignment of close dynamics compares and moves the boxes.
        const box: BoundingBox = graphicalContinuousDynamic.PositionAndShape;
        const staffLine: StaffLine = graphicalContinuousDynamic.ParentStaffLine;
        // Not beyond the staff line's right end, as osmd-dart: a word at the last note of a system went past its end
        //   (Sibelius Op.47 III violin m217 "cresc." at the last eighth, 81sabo SIB3C-WP-RENDER-04).
        const staffWidth: number = staffLine.PositionAndShape.Size.width;
        if (startPosInStaffline.x + box.BorderMarginRight > staffWidth) {
            startPosInStaffline.x = Math.max(0, staffWidth - (box.BorderMarginRight - box.BorderMarginLeft) - 0.5);
        }
        const left: number = startPosInStaffline.x + box.BorderMarginLeft;
        const right: number = startPosInStaffline.x + box.BorderMarginRight;
        // placement always below the currentStaffLine, with the exception of Voice Instrument (-> above)
        const continuousDynamic: ContinuousDynamicExpression = graphicalContinuousDynamic.ContinuousDynamic;
        const placement: PlacementEnum = continuousDynamic.Placement;
        const skyBottomLineCalculator: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
        // a text followed by a dashed line ("cres. - - - -") must also clear what is under the line, like calculateLabel()
        const staffIndex: number = staffLine.ParentStaff.idInMusicSheet;
        const dashesEndX: number = this.expressionDashesEndX(continuousDynamic, staffLine, staffIndex);
        const rangeRight: number = dashesEndX > right ? dashesEndX : right;

        let drawingHeight: number;
        if (placement === PlacementEnum.Below) {
            drawingHeight = skyBottomLineCalculator.getBottomLineMaxForLabel(left, rangeRight);    // Bottom line
            box.RelativePosition = new PointF2D(startPosInStaffline.x, drawingHeight - box.BorderMarginTop);
        } else {
            drawingHeight = skyBottomLineCalculator.getSkyLineMinForLabel(left, rangeRight);
            box.RelativePosition = new PointF2D(startPosInStaffline.x, drawingHeight - box.BorderMarginBottom);
        }
        this.placeTextInsideWedge(graphicalContinuousDynamic, staffLine, placement);
        // so that the dynamics placed after it don't overlap it (instantaneous dynamics and wedges update it when placed too)
        graphicalContinuousDynamic.updateSkyBottomLine();
        const measureIndex: number = graphicalContinuousDynamic.StartMeasure?.parentSourceMeasure?.measureListIndex;
        if (measureIndex !== undefined) {
            this.addExpressionDashes(continuousDynamic, box, graphicalContinuousDynamic.Label?.ColorXML, placement,
                                     staffLine, staffIndex, measureIndex);
        }
    }

    /**
     * A verbal continuous dynamic ("cres.") starting inside a wedge of its side, after the wedge's start, goes between the staff and
     * the wedge, as printed (Parisotti, A. Scarlatti Se Florindo è fedele Piano m4: "cres." from the second eighth over a crescendo
     * from the first, below the right hand). Placed by the bottom/sky line after the wedge, the text went on the wedge's lines.
     * If there is no room there (the wedge's LineBeforeWedge), the text goes there and the wedge further out. The alignment keeps them
     * on their rows (AlignmentManager.textInsideWedge()). Same as osmd-dart.
     */
    protected placeTextInsideWedge(text: GraphicalContinuousDynamicExpression, staffLine: StaffLine, placement: PlacementEnum): void {
        if (placement !== PlacementEnum.Below && placement !== PlacementEnum.Above) {
            return;
        }
        const box: BoundingBox = text.PositionAndShape;
        const textLeft: number = box.RelativePosition.x + box.BorderMarginLeft;
        const textRight: number = box.RelativePosition.x + box.BorderMarginRight;
        const height: number = box.BorderMarginBottom - box.BorderMarginTop;
        const gap: number = this.rules.DynamicExpressionSpacer;
        let wedge: GraphicalContinuousDynamicExpression = undefined;
        for (let i: number = staffLine.AbstractExpressions.length - 1; i >= 0 && !wedge; i--) {
            const e: AbstractGraphicalExpression = staffLine.AbstractExpressions[i];
            if (!(e instanceof GraphicalContinuousDynamicExpression) || e === text || e.IsVerbal || e.IsSoftAccent ||
                e.Lines.length < 2 || e.LineBeforeWedge === undefined || e.Placement !== placement) {
                continue;
            }
            const xs: number[] = e.Lines.flatMap(l => [l.Start.x, l.End.x]);
            if (textLeft > Math.min(...xs) && textLeft < Math.max(...xs) &&
                GraphicalContinuousDynamicExpression.textStartsInsideWedge(text.ContinuousDynamic, e.ContinuousDynamic)) {
                wedge = e;
            }
        }
        if (!wedge) {
            return;
        }
        const ys: number[] = wedge.Lines.flatMap(l => [l.Start.y, l.End.y]);
        // Beyond the wedge's end the room is that of the bottom (sky) line there. If what is there reaches the wedge's row, the text
        //   stays where it is, the wedge too (Vivaldi, Un certo non so che Piano m13-14: "crescendo" from inside a short wedge,
        //   moved between them, went onto the beamed notes after the wedge).
        // (from a little after the wedge's end, whose own opening is in the line there)
        const wedgeRight: number = Math.max(...wedge.Lines.flatMap(l => [l.Start.x, l.End.x])) + gap;
        const beyond: boolean = textRight > wedgeRight;
        const skyBottomLine: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
        if (placement === PlacementEnum.Below) {
            const wedgeTop: number = Math.min(...ys);
            const lineBeyond: number = beyond ? skyBottomLine.getBottomLineMaxInRange(wedgeRight, textRight) : -Infinity;
            if (lineBeyond > wedgeTop) {
                return;
            }
            const lineBefore: number = Math.max(wedge.LineBeforeWedge, lineBeyond);
            if (wedgeTop - gap - lineBefore >= height) {
                box.RelativePosition.y = wedgeTop - gap - box.BorderMarginBottom;
            } else {
                box.RelativePosition.y = lineBefore - box.BorderMarginTop;
                wedge.shiftYPosition(box.RelativePosition.y + box.BorderMarginBottom + gap - wedgeTop);
                wedge.calcPsi();
                wedge.updateSkyBottomLine();
            }
        } else {
            const wedgeBottom: number = Math.max(...ys);
            const lineBeyond: number = beyond ? skyBottomLine.getSkyLineMinInRange(wedgeRight, textRight) : Infinity;
            if (lineBeyond < wedgeBottom) {
                return;
            }
            const lineBefore: number = Math.min(wedge.LineBeforeWedge, lineBeyond);
            if (lineBefore - gap - wedgeBottom >= height) {
                box.RelativePosition.y = wedgeBottom + gap - box.BorderMarginTop;
            } else {
                box.RelativePosition.y = lineBefore - box.BorderMarginBottom;
                wedge.shiftYPosition(box.RelativePosition.y + box.BorderMarginTop - gap - wedgeBottom);
                wedge.calcPsi();
                wedge.updateSkyBottomLine();
            }
        }
    }

    /**
     * The time a wedge stops, in the measure of its EndMultiExpression: the stop as written (StopTimestamp, which already has
     * the stop's <offset> as the reader adds it; else the end note plus that offset, UseEndOffsetForExpressions), as the wedge's
     * drawn end takes it. A swell over one note written as directions at the measure's start with offsets (Bellini, L'allegro
     * marinaro m46: cresc. 0 to an eighth, dim. an eighth to a quarter) stops at its position plus the offset. Same as osmd-dart.
     */
    protected wedgeStopTime(wedge: ContinuousDynamicExpression): Fraction {
        const end: MultiExpression = wedge.EndMultiExpression;
        if (!end) {
            return undefined;
        }
        let stop: Fraction = wedge.StopTimestamp ?? end.Timestamp;
        if (wedge.EndOffsetFraction && !wedge.StopTimestamp && this.rules.UseEndOffsetForExpressions) {
            stop = Fraction.plus(stop, wedge.EndOffsetFraction);
        }
        return stop;
    }

    /**
     * The x of the stop (in the measure's source measure) in score time, if a note of the measure's staff is held through it, or
     * the staff has only a whole-measure rest there (onlyWholeMeasureRest()), or nothing at all at the stop (its notes cross to
     * the other staff; staffIsEmptyAt(), takesEmptyMeasureTimeFromSystem()): see systemTimeX().
     * Undefined for a stop at the start or the end of the measure, or one inside a rest of a staff with other notes or rests in the
     * measure (it keeps the end of the measure, or goes to the next entry of the staff). Same as osmd-dart.
     */
    protected heldNoteStopX(measure: GraphicalMeasure, stop: Fraction, endOfMeasure: number): number {
        const sourceMeasure: SourceMeasure = measure.parentSourceMeasure;
        if (!sourceMeasure || !stop.gt(new Fraction(0, 1)) || !stop.lt(sourceMeasure.Duration)) {
            return undefined;
        }
        const held: boolean = measure.staffEntries.some(se => se.relInMeasureTimestamp.lt(stop) &&
            se.graphicalVoiceEntries.some(gve => !gve.parentVoiceEntry.IsGrace &&
                gve.parentVoiceEntry.Notes.some(note => !note.isRest() &&
                    Fraction.plus(se.relInMeasureTimestamp, note.Length).gt(stop))));
        if (!held && !this.onlyWholeMeasureRest(measure) && !this.staffIsEmptyAt(measure, stop) &&
            !this.takesEmptyMeasureTimeFromSystem(measure)) {
            return undefined;
        }
        return this.systemTimeX(measure, stop, endOfMeasure);
    }

    /** Whether the measure's staff has neither a note nor a rest just before the time (in its source measure), after an earlier
     *  one: the voice went on in the other staff of the instrument. Same as osmd-dart. */
    protected staffIsEmptyAt(measure: GraphicalMeasure, time: Fraction): boolean {
        let anyBefore: boolean = false;
        for (const se of measure.staffEntries) {
            if (!se.relInMeasureTimestamp.lt(time)) {
                continue;
            }
            for (const gve of se.graphicalVoiceEntries) {
                if (gve.parentVoiceEntry.IsGrace) {
                    continue;
                }
                anyBefore = true;
                if (gve.parentVoiceEntry.Notes.some(note => !Fraction.plus(se.relInMeasureTimestamp, note.Length).lt(time))) {
                    return false;
                }
            }
        }
        return anyBefore;
    }

    /**
     * Whether the measure's staff has only rests, one of them as long as the measure. VexFlow draws that rest in the middle of the
     * measure (VexFlowConverter, alignCenter), so the staff's entries do not give the x of a time in the measure: a wedge's start in
     * it was the middle of the measure, its stop inside it the end of the measure (Enescu, Concertstück, Piano m109: a crescendo
     * from the left hand's first note began at the right hand's whole rest; Glière, Horn Concerto Op. 91 III, Piano m98: a crescendo
     * stopped at the left hand's second eighth ran to the end of the measure). Same as osmd-dart.
     */
    protected onlyWholeMeasureRest(measure: GraphicalMeasure): boolean {
        const sourceMeasure: SourceMeasure = measure.parentSourceMeasure;
        if (!sourceMeasure) {
            return false;
        }
        let wholeMeasureRest: boolean = false;
        for (const se of measure.staffEntries) {
            for (const gve of se.graphicalVoiceEntries) {
                for (const note of gve.parentVoiceEntry.Notes) {
                    if (!note.isRest()) {
                        return false;
                    }
                    if (note.IsWholeMeasureRest || !note.Length.lt(sourceMeasure.Duration)) {
                        wholeMeasureRest = true;
                    }
                }
            }
        }
        return wholeMeasureRest;
    }

    /** Whether the entry holds only rests as long as the source measure, which VexFlow draws in the middle of the measure. */
    protected static wholeMeasureRestEntry(entry: GraphicalStaffEntry, sourceMeasure: SourceMeasure): boolean {
        if (entry.graphicalVoiceEntries.length === 0) {
            return false;
        }
        for (const gve of entry.graphicalVoiceEntries) {
            for (const note of gve.parentVoiceEntry.Notes) {
                if (!note.isRest() || !(note.IsWholeMeasureRest || !note.Length.lt(sourceMeasure.Duration))) {
                    return false;
                }
            }
        }
        return true;
    }

    /**
     * Whether a text expression (words, a tempo, a verbal dynamic and its dynamics) at the time of the measure's staff takes its x
     * from the time in the system (systemTimeX()) rather than from its staff's entries: the staff has no entry in the measure
     * (Schumann, Piano Quartet Op. 47 III, Piano m117: the right hand's "dim." was interpolated between its notes of m114 and m119,
     * into m116 or m118), only a whole-measure rest (onlyWholeMeasureRest(); Nielsen, Clarinet Concerto, piano m251 "rall." and
     * m471 "poco accel." were drawn at the right hand's whole rest in the middle of the measure), or at the time only a rest as
     * long as the measure (Bowen, Viola Sonata No. 2, Piano m279: "dim." at an invisible rest under the left hand's notes crossing
     * to the right hand). User decision 2026-10-27 (A+D). Only where another staff of the system has an entry in the measure to
     * give the time (a solo part's whole rest keeps its text where it was: there is no time in the system to take). So too before
     * the staff's first entry in the measure: the time lies between the last entry of the measure before and that one, and in the
     * app the p at the first beat was drawn on the barline (Beethoven, Cello Sonata No. 3 III, piano m146: the right hand starts
     * on the fourth beat); and where the staff's voice has gone on in the other staff (staffIsEmptyAt(); Brahms, Sonata Op.120
     * No.1 I, piano m169: the wedge and the "cresc." at the left hand's fourth beat began before it, between the right hand's
     * triplets and the next measure). Same as osmd-dart.
     */
    protected takesTimeFromSystem(measure: GraphicalMeasure, time: Fraction): boolean {
        const sourceMeasure: SourceMeasure = measure.parentSourceMeasure;
        if (!sourceMeasure || !this.otherStaffGivesTime(measure)) {
            return false;
        }
        if (this.takesEmptyMeasureTimeFromSystem(measure)) {
            return true;
        }
        if (this.onlyWholeMeasureRest(measure)) {
            return true;
        }
        if (measure.staffEntries.every(se => se.graphicalVoiceEntries.length === 0 || se.relInMeasureTimestamp.gt(time))) {
            return true;
        }
        const entryAtTime: GraphicalStaffEntry = measure.staffEntries.find(se => se.relInMeasureTimestamp.Equals(time));
        return entryAtTime ? MusicSheetCalculator.wholeMeasureRestEntry(entryAtTime, sourceMeasure) : this.staffIsEmptyAt(measure, time);
    }

    /** Whether the measure's staff has no entry at all, and another staff of its system gives the time in it (Rubinstein, Viola
     *  Sonata Op. 49 I, piano m49: the right hand's notes are all in the left hand's staff; the diminuendo over the first
     *  two thirds of the measure went on to its end). Same as osmd-dart. */
    private takesEmptyMeasureTimeFromSystem(measure: GraphicalMeasure): boolean {
        return measure.staffEntries.every(se => se.graphicalVoiceEntries.length === 0) && this.otherStaffGivesTime(measure);
    }

    /** Whether another staff of the measure's system has an entry in its source measure that systemTimeX() can take the time from. */
    private otherStaffGivesTime(measure: GraphicalMeasure): boolean {
        const sourceMeasure: SourceMeasure = measure.parentSourceMeasure;
        const system: MusicSystem = measure.ParentStaffLine?.ParentMusicSystem;
        for (const staffLine of system?.StaffLines ?? []) {
            for (const other of staffLine.Measures) {
                if (other === measure || other.parentSourceMeasure !== sourceMeasure || this.onlyWholeMeasureRest(other)) {
                    continue;
                }
                if (other.staffEntries.some(se => se.graphicalVoiceEntries.length > 0 &&
                    !MusicSheetCalculator.wholeMeasureRestEntry(se, sourceMeasure))) {
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * The x of the time (in the measure's source measure) in score time: from the staff entries of all staves of its system at or
     * around it, else between the last one and the end of the measure (endOfMeasure), or between the start of the measure's notes
     * and the first one. Entries of a staff with only a whole-measure rest there, and entries holding only a rest as long as the
     * measure, drawn in the middle of the measure, are not used. Same as osmd-dart.
     */
    protected systemTimeX(measure: GraphicalMeasure, time: Fraction, endOfMeasure: number): number {
        const sourceMeasure: SourceMeasure = measure.parentSourceMeasure;
        let leftTime: Fraction = new Fraction(0, 1);
        let leftX: number = measure.PositionAndShape.RelativePosition.x + measure.beginInstructionsWidth;
        let leftFound: boolean = false;
        let rightTime: Fraction = undefined;
        let rightX: number = endOfMeasure;
        const system: MusicSystem = measure.ParentStaffLine?.ParentMusicSystem;
        for (const staffLine of system?.StaffLines ?? []) {
            for (const other of staffLine.Measures) {
                if (other.parentSourceMeasure !== sourceMeasure || this.onlyWholeMeasureRest(other)) {
                    continue;
                }
                for (const se of other.staffEntries) {
                    if (se.graphicalVoiceEntries.length === 0 || MusicSheetCalculator.wholeMeasureRestEntry(se, sourceMeasure)) {
                        continue;
                    }
                    const entryTime: Fraction = se.relInMeasureTimestamp;
                    const x: number = other.PositionAndShape.RelativePosition.x + se.PositionAndShape.RelativePosition.x;
                    if (!entryTime.gt(time) && (!leftFound || entryTime.gt(leftTime))) {
                        leftFound = true;
                        leftTime = entryTime;
                        leftX = x;
                    }
                    if (!entryTime.lt(time) && (!rightTime || entryTime.lt(rightTime))) {
                        rightTime = entryTime;
                        rightX = x;
                    }
                }
            }
        }
        const span: number = Fraction.minus(rightTime ?? sourceMeasure.Duration, leftTime).RealValue;
        if (span <= 0) {
            return leftX;
        }
        return leftX + (rightX - leftX) * Fraction.minus(time, leftTime).RealValue / span;
    }

    /** The x in the staff line of the start of the source measure, the measure at whose start a wedge's stop was written
     *  (ContinuousDynamicExpression.StopWrittenAtNextMeasureStart, or a stop the reader left there): the staff's first staff entry
     *  there (its left border for a diminuendo, or with grace notes before it, as a stop at a note of the measure takes it), or,
     *  on a staff with only a whole-measure rest there, the time in the system (systemTimeX(); Enescu, Concertstück, Piano m1-2:
     *  the diminuendo reaches the left hand's first note under the right hand's whole rest). Undefined when the measure is not in
     *  the staff line (the wedge then keeps the barline, as before the next system), the staff has no entry at its start, or that
     *  entry is a rest (Intrada, Honegger m38: a quarter rest before the f; the crescendo through the held m36-37 does not point at
     *  the rest). Same as osmd-dart. */
    protected measureStartNoteX(sourceMeasure: SourceMeasure, staffIndex: number, staffLine: StaffLine, leftBorder: boolean): number {
        const measure: GraphicalMeasure = this.graphicalMusicSheet.getGraphicalMeasureFromSourceMeasureAndIndex(sourceMeasure, staffIndex);
        if (!measure || measure.ParentStaffLine !== staffLine) {
            return undefined;
        }
        const measureX: number = measure.PositionAndShape.RelativePosition.x;
        if (this.onlyWholeMeasureRest(measure)) {
            return this.systemTimeX(measure, new Fraction(0, 1), measureX + measure.PositionAndShape.BorderRight);
        }
        for (const se of measure.staffEntries) {
            if (se.relInMeasureTimestamp.RealValue !== 0 || se.graphicalVoiceEntries.length === 0) {
                continue;
            }
            if (se.graphicalVoiceEntries.every(gve => gve.parentVoiceEntry.Notes.every(n => n.isRest()))) {
                return undefined;
            }
            const grace: boolean = se.graphicalVoiceEntries.some(gve => gve.parentVoiceEntry.IsGrace && !gve.parentVoiceEntry.GraceAfterMainNote);
            return measureX + se.PositionAndShape.RelativePosition.x + (leftBorder || grace ? se.ExpressionBorderLeft : 0);
        }
        return undefined;
    }

    /** Whether an instantaneous dynamic of the wedge's staff and side is at its stop (StopTimestamp) in the measure of its
     *  EndMultiExpression. Same as osmd-dart. */
    protected dynamicAtWedgeStop(wedge: ContinuousDynamicExpression, staffIndex: number): boolean {
        const end: MultiExpression = wedge.EndMultiExpression;
        const stop: Fraction = wedge.StopTimestamp;
        if (!end || !stop) {
            return false;
        }
        const measure: SourceMeasure = end.SourceMeasureParent;
        if (staffIndex >= measure.StaffLinkedExpressions.length) {
            return false;
        }
        return measure.StaffLinkedExpressions[staffIndex].some(multi => multi.Timestamp.Equals(stop) &&
            multi.InstantaneousDynamic && multi.InstantaneousDynamic.Placement === wedge.Placement);
    }

    /**
     * The wedge that starts where the wedge stops between the notes of the staff, on the same staff and side, both without text:
     * a crescendo and a diminuendo paired as a swell "<>" over one note (L'allegro marinaro m46, m87, over a dotted half).
     * Undefined if there is none, or if a note of the staff starts at the stop: that pair keeps the note-based ends and the
     * reservation of each wedge (hairpins D1).
     */
    protected wedgeStartingAtStop(wedge: ContinuousDynamicExpression, staffIndex: number): ContinuousDynamicExpression {
        const start: MultiExpression = wedge.StartMultiExpression;
        const end: MultiExpression = wedge.EndMultiExpression;
        const stop: Fraction = this.wedgeStopTime(wedge);
        if (!start || !end || !stop || wedge.Label?.length > 0) {
            return undefined;
        }
        const measure: SourceMeasure = end.SourceMeasureParent;
        const stopAbsolute: Fraction = Fraction.plus(measure.AbsoluteTimestamp, stop);
        if (!start.AbsoluteTimestamp.lt(stopAbsolute) || staffIndex >= measure.StaffLinkedExpressions.length) {
            return undefined;
        }
        for (const container of measure.VerticalSourceStaffEntryContainers) {
            if (container.Timestamp.Equals(stop) && container.StaffEntries[staffIndex]) {
                return undefined;
            }
        }
        for (const multi of measure.StaffLinkedExpressions[staffIndex]) {
            const next: ContinuousDynamicExpression = multi.StartingContinuousDynamic;
            if (!next || next === wedge || next.StartMultiExpression !== multi || next.Label?.length > 0 ||
                next.Placement !== wedge.Placement || next.StaffNumber !== wedge.StaffNumber || !next.EndMultiExpression) {
                continue;
            }
            if (multi.Timestamp.Equals(stop)) {
                return next;
            }
        }
        return undefined;
    }

    /** The other wedge of a crescendo and a diminuendo without text that start and stop at the same times of one measure, on the
     *  same staff and side: a swell "<>" over one note whose halves the XML puts beside each other with relative-x only (Schumann,
     *  Märchenbilder I m33, m38, viola). [first, second] in the order they were read, undefined if there is none. Same as osmd-dart. */
    protected sameSpanWedges(wedge: ContinuousDynamicExpression, staffIndex: number): [ContinuousDynamicExpression, ContinuousDynamicExpression] {
        const start: MultiExpression = wedge.StartMultiExpression;
        const stop: Fraction = this.wedgeStopTime(wedge);
        const measure: SourceMeasure = start?.SourceMeasureParent;
        if (!stop || wedge.Label?.length > 0 || wedge.EndMultiExpression?.SourceMeasureParent !== measure || !start.Timestamp.lt(stop)) {
            return undefined;
        }
        const wedges: ContinuousDynamicExpression[] = (measure.StaffLinkedExpressions[staffIndex] ?? [])
            .filter(multi => multi.Timestamp.Equals(start.Timestamp) && multi.StartingContinuousDynamic?.StartMultiExpression === multi)
            .map(multi => multi.StartingContinuousDynamic)
            .filter(other => !other.Label && other.Placement === wedge.Placement && other.StaffNumber === wedge.StaffNumber &&
                other.EndMultiExpression?.SourceMeasureParent === measure && this.wedgeStopTime(other)?.Equals(stop));
        return wedges.length === 2 && wedges.includes(wedge) && wedges[0].DynamicType !== wedges[1].DynamicType ?
            [wedges[0], wedges[1]] : undefined;
    }

    /** The wedge whose stop is where the wedge starts (the first of the pair, wedgeStartingAtStop()), starting up to three measures before. */
    protected wedgeStoppingAtStart(wedge: ContinuousDynamicExpression, staffIndex: number): ContinuousDynamicExpression {
        const start: MultiExpression = wedge.StartMultiExpression;
        if (!start || wedge.Label?.length > 0) {
            return undefined;
        }
        const measures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
        const index: number = start.SourceMeasureParent.measureListIndex;
        for (let i: number = index; i >= Math.max(0, index - 3) && i < measures.length; i--) {
            const measure: SourceMeasure = measures[i];
            if (staffIndex >= measure.StaffLinkedExpressions.length) {
                continue;
            }
            for (const multi of measure.StaffLinkedExpressions[staffIndex]) {
                const previous: ContinuousDynamicExpression = multi.StartingContinuousDynamic;
                if (!previous || previous === wedge || previous.StartMultiExpression !== multi) {
                    continue;
                }
                if (this.wedgeStartingAtStop(previous, staffIndex) === wedge) {
                    return previous;
                }
            }
        }
        return undefined;
    }

    /** The left edge of the head of the first grace note after the main note at the given time in the measure
     *  (VoiceEntry.GraceAfterMainNote), relative to the staff line; undefined without one. */
    private afterGraceNotesX(measure: GraphicalMeasure, absoluteTimestamp: Fraction): number {
        const entry: GraphicalStaffEntry = measure.staffEntries.find(se => se.getAbsoluteTimestamp().Equals(absoluteTimestamp));
        const xs: number[] = (entry?.graphicalVoiceEntries ?? []).filter(gve => gve.parentVoiceEntry.IsGrace && gve.parentVoiceEntry.GraceAfterMainNote)
            .map(gve => gve.PositionAndShape.RelativePosition.x);
        return xs.length === 0 ? undefined : measure.PositionAndShape.RelativePosition.x +
            entry.PositionAndShape.RelativePosition.x + Math.min(...xs) - 0.5;
    }

   /**
    * This method calculates the RelativePosition of a single GraphicalContinuousDynamic.
    * @param graphicalContinuousDynamic Graphical continous dynamic to be calculated
    * @param startPosInStaffline Starting point in staff line
    */
    public calculateGraphicalContinuousDynamic(graphicalContinuousDynamic: GraphicalContinuousDynamicExpression,
                                               startPosInStaffline: PointF2D, graceEndX?: number): void {
        const isSoftAccent: boolean = graphicalContinuousDynamic.IsSoftAccent;
        const staffIndex: number = graphicalContinuousDynamic.ParentStaffLine.ParentStaff.idInMusicSheet;
        // TODO: Previously the staffIndex was passed down. BUT you can (and this function actually does this) get it from
        // the musicSystem OR from the ParentStaffLine. Is this the same index?
        // const staffIndex: number = musicSystem.StaffLines.indexOf(staffLine);

        // We know we have an end measure because otherwise we won't be called
        let endMeasure: GraphicalMeasure = this.graphicalMusicSheet.getGraphicalMeasureFromSourceMeasureAndIndex(
            graphicalContinuousDynamic.ContinuousDynamic.EndMultiExpression.SourceMeasureParent, staffIndex);
        if (!endMeasure) {
            log.warn("MusicSheetCalculator.calculateGraphicalContinuousDynamic: No endMeasure found");
            return;
        }
        // A stop written at the start of the measure after the end measure's (ContinuousDynamicExpression
        //   .StopWrittenAtNextMeasureStart: the reader closed it at the previous measure's last entry, where the playback ends), or
        //   at the start of a later measure that the reader left there (the wedge started after the last entry of the staff in the
        //   previous measure; Enescu, Concertstück, Piano m1-2: a diminuendo from an <offset> into the right hand's whole rest,
        //   stopped at m2 q0, ran to the end of m2): the wedge is drawn to that measure's first note when it is in the same system,
        //   as it is written (user decision 2026-10-24 B1-SOURCE-DEFAULT; Bowen, Viola Sonata No. 2 m139-140, Enescu Viola
        //   m19-20, Intrada m35-38, Davydov Op. 11 m128-129: it ended at the barline before the note, 10-07), else to the barline
        //   (as before the next system). Drawn only: the playback keeps its end. Same as osmd-dart.
        let previousBarlineX: number = undefined;
        let stopMeasure: SourceMeasure = undefined;
        {
            const wedge: ContinuousDynamicExpression = graphicalContinuousDynamic.ContinuousDynamic;
            const startSourceMeasure: SourceMeasure = wedge.StartMultiExpression?.SourceMeasureParent;
            const endSourceMeasure: SourceMeasure = wedge.EndMultiExpression.SourceMeasureParent;
            const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
            if (!isSoftAccent && wedge.StopWrittenAtNextMeasureStart && endSourceMeasure.measureListIndex + 1 < sourceMeasures.length) {
                stopMeasure = sourceMeasures[endSourceMeasure.measureListIndex + 1];
            } else if (!isSoftAccent && startSourceMeasure && startSourceMeasure.measureListIndex < endSourceMeasure.measureListIndex &&
                wedge.EndMultiExpression.Timestamp.RealValue === 0 && !wedge.StopTimestamp &&
                (!wedge.EndOffsetFraction || wedge.EndOffsetFraction.RealValue === 0)) {
                const previous: GraphicalMeasure = this.graphicalMusicSheet.getGraphicalMeasureFromSourceMeasureAndIndex(
                    sourceMeasures[endSourceMeasure.measureListIndex - 1], staffIndex);
                if (previous?.ParentStaffLine) {
                    endMeasure = previous;
                    previousBarlineX = previous.PositionAndShape.RelativePosition.x + previous.PositionAndShape.BorderRight;
                    stopMeasure = endSourceMeasure;
                }
            }
        }
        // The range of measures to draw (EngravingRules.MinMeasureToDrawIndex and MaxMeasureToDrawIndex, e.g. drawFromMeasureNumber
        //   and drawUpToMeasureNumber, or the layout of a batch of OpenSheetMusicDisplay.renderNext()) can cut off the wedge's start
        //   or end. Then it is drawn like a wedge going on before or after a system break: from the start of the first measure drawn
        //   (see calculateWedgesStartingBeforeDrawingRange()) or to the end of the last one, like a cut-off octave shift (see
        //   VexFlowMusicSheetCalculator.calculateSingleOctaveShift()). The measure indices tell whether it is cut off: a measure that
        //   isn't drawn can still have the ParentStaffLine of an earlier layout of more measures.
        const startIsClipped: boolean =
            graphicalContinuousDynamic.ContinuousDynamic.StartMultiExpression.SourceMeasureParent.measureListIndex < this.rules.MinMeasureToDrawIndex;
        const endIsClipped: boolean = endMeasure.parentSourceMeasure.measureListIndex > this.rules.MaxMeasureToDrawIndex;
        if (endIsClipped) {
            endMeasure = this.graphicalMusicSheet.getLastGraphicalMeasureFromIndex(staffIndex, true); // the last measure drawn
        }

        graphicalContinuousDynamic.EndMeasure = endMeasure;
        const staffLine: StaffLine = graphicalContinuousDynamic.ParentStaffLine;
        const endStaffLine: StaffLine = endMeasure.ParentStaffLine;
        const nextMeasureStartX: number = stopMeasure === undefined ? undefined : this.measureStartNoteX(
            stopMeasure, staffIndex, endStaffLine,
            graphicalContinuousDynamic.ContinuousDynamic.DynamicType === ContDynamicEnum.diminuendo);

        // check if Expression spreads over the same StaffLine or not
        const sameStaffLine: boolean = endStaffLine && staffLine === endStaffLine;

        let isPartOfMultiStaffInstrument: boolean = false;
        if (endStaffLine) { // unfortunately we can't do something like (endStaffLine?.check() || staffLine?.check()) in this typescript version
            isPartOfMultiStaffInstrument = endStaffLine?.isPartOfMultiStaffInstrument();
        } else if (staffLine) {
            isPartOfMultiStaffInstrument = staffLine?.isPartOfMultiStaffInstrument();
        }

        const endAbsoluteTimestamp: Fraction = Fraction.createFromFraction(graphicalContinuousDynamic.ContinuousDynamic.EndMultiExpression.AbsoluteTimestamp);
        const container: VerticalGraphicalStaffEntryContainer = this.graphicalMusicSheet.GetVerticalContainerFromTimestamp(endAbsoluteTimestamp);
        const parentMeasure: GraphicalMeasure = container.getFirstNonNullStaffEntry().parentMeasure;
        // A wedge to the end of a measure ends before the ink of its final, repeat or double barline, as words do
        //   (wordsBarlineMargin()): it went on through the repeat dots to the thick line (Bayes, Shine On, Harvest Moon, piano m6;
        //   the print ends it at the last note). WedgeHorizontalMargin is taken off where it is used. Same as osmd-dart.
        const endingStyle: SystemLinesEnum = MusicSheetCalculator.endingBarline(parentMeasure.parentSourceMeasure);
        const barlineInk: number = MusicSheetCalculator.isStrongBarline(endingStyle) ?
            Math.max(0, MusicSheetCalculator.wordsBarlineMargin(endingStyle) - this.rules.WedgeHorizontalMargin) : 0;
        const endOfMeasure: number = parentMeasure.PositionAndShape.AbsolutePosition.x + parentMeasure.PositionAndShape.BorderRight -
            barlineInk;
        let maxNoteLength: Fraction = new Fraction(0, 0, 0);
        for (const staffEntry of container.StaffEntries) {
            if (staffEntry?.sourceStaffEntry.ParentStaff !== staffLine.ParentStaff) {
                // note: null check handles rare cases of undefined staffEntries, e.g. in test_wedge_cresc_dim_simultaneous_quartet.musicxml
                continue;
                // don't let notes in other staffs (not the wedge's staff) affect the wedge length (see #1477)
            }
            const currentMaxLength: Fraction = staffEntry?.sourceStaffEntry?.calculateMaxNoteLength(false);
            if ( currentMaxLength?.gt(maxNoteLength) ) {
                maxNoteLength = currentMaxLength;
            }
        }
        const useStaffEntryBorderLeft: boolean = !isSoftAccent &&
            graphicalContinuousDynamic.ContinuousDynamic.DynamicType === ContDynamicEnum.diminuendo;
        const endPosInStaffLine: PointF2D = this.getRelativePositionInStaffLineFromTimestamp(
            endAbsoluteTimestamp, staffIndex, endStaffLine, isPartOfMultiStaffInstrument, 0,
            useStaffEntryBorderLeft);

        // The drawn end goes towards the stop as written, if a note of the staff follows it in the measure. The end note's start plus
        // the longest note of the staff there is the stop only in one voice (see ContinuousDynamicExpression.StopTimestamp); a stop
        // after the last note keeps it (the end of the measure), and so does a staff without notes there, whose position at the
        // stop would be the start of the measure.
        const stopTimestamp: Fraction = graphicalContinuousDynamic.ContinuousDynamic.StopTimestamp;
        const stopBeforeNote: boolean = stopTimestamp !== undefined &&
            endMeasure.staffEntries.some(se => !se.relInMeasureTimestamp.lt(stopTimestamp));
        const stopAtNote: boolean = stopTimestamp !== undefined &&
            endMeasure.staffEntries.some(se => se.relInMeasureTimestamp.Equals(stopTimestamp) && se.graphicalVoiceEntries.length > 0);
        // A stop at the end of the measure goes there also when the staff's last note ends before it, the voice going on in the
        //   other staff (Bruch, Kol Nidrei, Piano m72: a crescendo over the last beats, the notes in the left hand's staff, ended
        //   where the right hand's last note did, as a short "<"). Same as osmd-dart.
        const stopAtMeasureEnd: boolean = stopTimestamp !== undefined &&
            !stopTimestamp.lt(graphicalContinuousDynamic.ContinuousDynamic.EndMultiExpression.SourceMeasureParent.Duration);
        const beginOfNextNote: Fraction = stopBeforeNote ?
            Fraction.plus(graphicalContinuousDynamic.ContinuousDynamic.EndMultiExpression.SourceMeasureParent.AbsoluteTimestamp, stopTimestamp) :
            Fraction.plus(endAbsoluteTimestamp, maxNoteLength);
        const placementFraction: Fraction = beginOfNextNote.clone();
        const endOffsetFraction: Fraction = graphicalContinuousDynamic.ContinuousDynamic.EndOffsetFraction;
        // A stop time already has the stop's <offset> (the reader adds it).
        if (endOffsetFraction && !stopTimestamp && this.rules.UseEndOffsetForExpressions) {
            placementFraction.Add(endOffsetFraction);
        }
        // The grace notes before the next note are drawn left of it, inside its staff entry's box: a wedge ending at that
        //   note ends before them, where a wedge starting there starts (Gluck, O del mio dolce ardor, Canto m13: the
        //   crescendo ran over the grace note to the note, into the diminuendo starting at the grace note, which was then
        //   stacked above it). Same as osmd-dart.
        const graceBeforeNextNote: boolean = endMeasure.staffEntries.some(se =>
            Math.abs(se.getAbsoluteTimestamp().RealValue - placementFraction.RealValue) < 1e-9 &&
            se.graphicalVoiceEntries.some(gve => gve.parentVoiceEntry.IsGrace && !gve.parentVoiceEntry.GraceAfterMainNote));
        // TODO for the last note of the piece (wedge ending after last note), this timestamp is incorrect, being after the last note
        //   but there's a workaround in getRelativePositionInStaffLineFromTimestamp() via the variable endAfterRightStaffEntry
        const nextNotePosInStaffLine: PointF2D = this.getRelativePositionInStaffLineFromTimestamp(
            placementFraction, staffIndex, endStaffLine, isPartOfMultiStaffInstrument, 0,
            graphicalContinuousDynamic.ContinuousDynamic.DynamicType === ContDynamicEnum.diminuendo || graceBeforeNextNote);
        // The next note in another system (the end note the last of its system): its x is one in that system, not in the
        //   wedge's, so it is not used and the wedge goes to the end of its measure (Parisotti, Piccinni Notte dea del mistero,
        //   score Canto m34: a crescendo over a dotted half stopped at the end of the first measure of a system ended near its
        //   start, at the x of the next system's first note, and was drawn at WedgeMinLength; P26-H3). Same as osmd-dart.
        const nextNoteInOtherSystem: boolean = this.staffEntryAtTimestampInOtherSystem(
            placementFraction, staffIndex, endStaffLine, isPartOfMultiStaffInstrument);
        const wedgePadding: number = this.rules.SoftAccentWedgePadding;
        const staffEntryWidth: number = container.getFirstNonNullStaffEntry().PositionAndShape.Size.width; // staff entry widths for whole notes is too long
        const sizeFactor: number = this.rules.SoftAccentSizeFactor;
        //const standardWidth: number = 2;

        // A wedge that starts and ends on one note (its stop before the next note, or a start with a negative offset after
        // its end note) reaches the next note: 1/WedgeEndDistanceBetweenTimestampsFactor of the way drew a short ">" over the
        // note (Gluck, O del mio dolce ardor m6; Monteverdi, Lasciatemi morire m19). Same as osmd-dart.
        const startAbsoluteTimestamp: Fraction = graphicalContinuousDynamic.ContinuousDynamic.StartMultiExpression?.AbsoluteTimestamp;
        const endBeforeStart: boolean = startAbsoluteTimestamp !== undefined && sameStaffLine &&
            endAbsoluteTimestamp.RealValue <= startAbsoluteTimestamp.RealValue;

        // A pair of wedges, the second starting where the first stops between the notes (a swell "<>" over one note,
        // wedgeStartingAtStop()): the first ends where the second starts, the second at its own stop, both at the x of the time
        // between the notes. Otherwise both went to the end of the measure (or to the next note) and lay over each other:
        // stacked on the web, squeezed to the measure's width in the app (Bellini, L'allegro marinaro m46, m87: cresc. 0 to an
        // eighth and dim. to a quarter over a dotted half; the print has a short swell over the note). Same as osmd-dart.
        const continuousDynamic: ContinuousDynamicExpression = graphicalContinuousDynamic.ContinuousDynamic;
        const pairedNext: ContinuousDynamicExpression = isSoftAccent ? undefined : this.wedgeStartingAtStop(continuousDynamic, staffIndex);
        const sameSpan: [ContinuousDynamicExpression, ContinuousDynamicExpression] =
            isSoftAccent || pairedNext ? undefined : this.sameSpanWedges(continuousDynamic, staffIndex);
        const pairedPrevious: ContinuousDynamicExpression = isSoftAccent || pairedNext ? undefined :
            sameSpan?.[1] === continuousDynamic ? sameSpan[0] : this.wedgeStoppingAtStart(continuousDynamic, staffIndex);
        let pairEndX: number = undefined;
        if (pairedNext || pairedPrevious) {
            const stop: Fraction = this.wedgeStopTime(continuousDynamic);
            const margin: number = this.rules.WedgeHorizontalMargin;
            const endSourceMeasure: SourceMeasure = graphicalContinuousDynamic.ContinuousDynamic.EndMultiExpression.SourceMeasureParent;
            const entryAtStop: boolean = endMeasure.staffEntries.some(se => se.relInMeasureTimestamp.Equals(stop));
            if (!stop.lt(endSourceMeasure.Duration)) {
                // a stop at the measure's end (the second wedge): the end of the measure, as for a stop after the last note
                if (!sameStaffLine || endOfMeasure - margin > startPosInStaffline.x) {
                    pairEndX = endOfMeasure - margin;
                }
            } else if (!entryAtStop) {
                const stopPos: PointF2D = this.getRelativePositionInStaffLineFromTimestamp(
                    Fraction.plus(endSourceMeasure.AbsoluteTimestamp, stop), staffIndex, endStaffLine, isPartOfMultiStaffInstrument, 0, false);
                const x: number = Math.min(stopPos.x - (pairedNext ? margin : 0), endOfMeasure - margin);
                // (a start in another system does not bound the end: the crescendo's second piece ended at the stop in the system's
                //   time, left of the diminuendo's start; Beethoven, Cello Sonata Op. 69 III, Piano m194-195)
                if (!sameStaffLine || x > startPosInStaffline.x) {
                    pairEndX = x;
                }
            }
        }

        // A stop inside a note of the staff held through it (no note of the staff at it in the measure): the x of the
        //   stop in score time, WedgeHorizontalMargin before it (Mozart, Oboe Concerto K.314 I, Oboe m71: a crescendo over a
        //   whole note stopped at the half went to the end of the measure; the print ends it before the piano's second half).
        //   With an instantaneous dynamic of the staff and side at the stop, the x the dynamic is drawn at (from the staff's own
        //   notes): the wedge reaches it, as "> pp" in the print (Bowen, Viola Sonata No. 2 m437: a diminuendo over a dotted
        //   half stopped at its third beat at a pp ended two thirds of the measure before the pp). So also with a later note of
        //   the staff in the measure: the wedge ended 1/WedgeEndDistanceBetweenTimestampsFactor of the way to the stop (Beethoven,
        //   Cello Sonata Op. 69 III, Piano m195: a crescendo stopped at beat 3 1/2 of a dotted half ended at the third beat, with
        //   a gap before the diminuendo starting there). Same as osmd-dart.
        let heldNoteStopX: number = undefined;
        if (!isSoftAccent && pairEndX === undefined && stopTimestamp !== undefined && !stopAtNote) {
            let x: number = this.heldNoteStopX(endMeasure, stopTimestamp, endOfMeasure);
            if (x !== undefined && this.dynamicAtWedgeStop(continuousDynamic, staffIndex)) {
                x = this.getRelativePositionInStaffLineFromTimestamp(
                    Fraction.plus(graphicalContinuousDynamic.ContinuousDynamic.EndMultiExpression.SourceMeasureParent.AbsoluteTimestamp,
                                  stopTimestamp),
                    staffIndex, endStaffLine, isPartOfMultiStaffInstrument, 0, false).x;
            }
            // (the start is in another system for a wedge split at a system break: its x does not bound the end; Glière, Op. 91 III,
            //   Piano m97-98 in the app at 820/834/1366)
            if (x !== undefined && (!sameStaffLine || x - this.rules.WedgeHorizontalMargin > startPosInStaffline.x)) {
                heldNoteStopX = Math.min(x, endOfMeasure) - this.rules.WedgeHorizontalMargin;
            }
        }

        //If the next note position is not on the next staffline
        //extend close to the next note
        if (isSoftAccent) {
            //startPosInStaffline.x -= 1;
            startPosInStaffline.x -= staffEntryWidth / 2 * sizeFactor + wedgePadding;
            endPosInStaffLine.x = startPosInStaffline.x + staffEntryWidth / 2 * sizeFactor;
        } else if (nextMeasureStartX !== undefined &&
            (!sameStaffLine || nextMeasureStartX - this.rules.WedgeHorizontalMargin > startPosInStaffline.x)) {
            // the stop written at the next measure's start: its first note
            endPosInStaffLine.x = nextMeasureStartX - this.rules.WedgeHorizontalMargin;
        } else if (previousBarlineX !== undefined) {
            endPosInStaffLine.x = previousBarlineX - this.rules.WedgeHorizontalMargin;
        } else if (pairEndX !== undefined) {
            endPosInStaffLine.x = pairEndX;
        } else if (heldNoteStopX !== undefined) {
            endPosInStaffLine.x = heldNoteStopX;
        } else if (endBeforeStart && !stopAtMeasureEnd && !nextNoteInOtherSystem && nextNotePosInStaffLine.x > startPosInStaffline.x &&
            nextNotePosInStaffLine.x > endPosInStaffLine.x) {
            // (over the last note of the piece there is no next note, its x is that of the note itself: a crescendo there was
            //   drawn at WedgeMinLength, not to the end of the measure)
            endPosInStaffLine.x = (nextNotePosInStaffLine.x < endOfMeasure ? nextNotePosInStaffLine.x : endOfMeasure) -
                this.rules.WedgeHorizontalMargin;
        } else if (stopAtNote && !nextNoteInOtherSystem && nextNotePosInStaffLine.x > endPosInStaffLine.x) {
            // A stop written at the start of a note of the staff: the wedge reaches that note, WedgeHorizontalMargin before it,
            //   not 1/WedgeEndDistanceBetweenTimestampsFactor of the way from its end note (Parisotti, Martini Piacer d'amor
            //   Canto m45: the diminuendo over a quarter and an eighth, stopped at the next quarter, covered the first note only;
            //   renderer leftovers 2, decision C-6). Same as osmd-dart.
            endPosInStaffLine.x = (nextNotePosInStaffLine.x < endOfMeasure ? nextNotePosInStaffLine.x : endOfMeasure) -
                this.rules.WedgeHorizontalMargin;
        } else if (!stopAtMeasureEnd && !nextNoteInOtherSystem && nextNotePosInStaffLine.x > endPosInStaffLine.x &&
            nextNotePosInStaffLine.x < endOfMeasure) {
            endPosInStaffLine.x += (nextNotePosInStaffLine.x - endPosInStaffLine.x) / this.rules.WedgeEndDistanceBetweenTimestampsFactor;
        } else { //Otherwise extend to the end of the measure
            endPosInStaffLine.x = endOfMeasure - this.rules.WedgeHorizontalMargin;
        }

        if (endIsClipped) {
            // it goes on after the last measure drawn: to the end of that measure, which ends its staffline
            endPosInStaffLine.x = endStaffLine.PositionAndShape.Size.width;
        }

        const startCollideBox: BoundingBox =
            this.dynamicExpressionMap.get(graphicalContinuousDynamic.ContinuousDynamic.StartMultiExpression.AbsoluteTimestamp.RealValue);
        // (a cut-off start's dynamic isn't drawn; a soft accent stays at its note: another one at the same time on the other side of
        //   the staff moved its start only, past its end, so that its halves lay over each other - Schumann, Op. 70, piano m42-43.
        //   Same as osmd-dart)
        if (graceEndX === undefined && !endIsClipped && !isSoftAccent && continuousDynamic.GraceNotesBeforeStop === 0) {
            // A stop written before the grace notes after the last note: the wedge ends before them, not at the end of the measure
            //   (Quantz, Flute Concerto QV 5:174 I m51). Same as osmd-dart.
            const x: number = this.afterGraceNotesX(endMeasure, endAbsoluteTimestamp) - this.rules.WedgeHorizontalMargin;
            if (x >= (sameStaffLine ? startPosInStaffline.x : 0) + this.rules.WedgeMinLength) { // (NaN without them)
                graceEndX = x;
            }
        }
        if (graceEndX !== undefined) {
            endPosInStaffLine.x = graceEndX;
        }
        if (sameStaffLine && sameSpan?.[0] === continuousDynamic) {
            // the first half of the swell; the second starts after it (startCollideBox)
            endPosInStaffLine.x = startPosInStaffline.x +
                Math.max(1, (endPosInStaffLine.x - startPosInStaffline.x - this.rules.WedgeHorizontalMargin) / 2);
        }
        // (a wedge ending in the grace notes keeps its start where its dynamic went to the main note, past its end, and where it
        //   starts at a later grace note; a dynamic before it moves it as ever: the wedge touched it, and the two went to a row
        //   further down. Same as osmd-dart)
        if (startCollideBox && !startIsClipped && !isSoftAccent && (graceEndX === undefined ||
            startCollideBox.RelativePosition.x < graceEndX &&
            graphicalContinuousDynamic.ContinuousDynamic.GraceNotesBeforeStart === undefined)) {
            if ((startCollideBox.DataObject as any).ParentStaffLine === staffLine) {
                // TODO the dynamicExpressionMap doesn't distinguish between staffLines, so we may react to a different staffline otherwise
                //   so the more fundamental solution would be to fix dynamicExpressionMap mapping across stafflines.
                startPosInStaffline.x = startCollideBox.RelativePosition.x + this.rules.WedgeHorizontalMargin;
                startPosInStaffline.x += startCollideBox.BorderMarginRight;
            }
        }
        // A wedge between the staves starts right of the stem of a tremolo between them crossing its row at its start
        //   (VexFlowMeasure.crossStaffTremoloStemXAt(); generally don't want to reference Vexflow classes here)
        if (!startIsClipped && !isSoftAccent) {
            const startMultiExpression: MultiExpression = graphicalContinuousDynamic.ContinuousDynamic.StartMultiExpression;
            const tremoloStemX: number = (staffLine.Measures.find(measure => measure)?.constructor as any)?.crossStaffTremoloStemXAt?.(
                staffLine, startMultiExpression.SourceMeasureParent, startMultiExpression.Timestamp,
                graphicalContinuousDynamic.ContinuousDynamic.Placement === PlacementEnum.Below, this.rules);
            if (tremoloStemX !== undefined) {
                startPosInStaffline.x = Math.max(startPosInStaffline.x, tremoloStemX + this.rules.WedgeHorizontalMargin);
            }
        }
        //currentMusicSystem and currentStaffLine
        const musicSystem: MusicSystem = staffLine.ParentMusicSystem;
        const currentStaffLineIndex: number = musicSystem.StaffLines.indexOf(staffLine);
        const skyBottomLineCalculator: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
        // let expressionIndex: number;

        // placement always below the currentStaffLine, with the exception of Voice Instrument (-> above)
        const placement: PlacementEnum = graphicalContinuousDynamic.ContinuousDynamic.Placement;

        // if ContinuousDynamicExpression is given from wedge
        let endGraphicalContinuousDynamic: GraphicalContinuousDynamicExpression = undefined;

        // Leave the closing parenthesis inside the intended end, before a word or barline.
        // Its outer edge is 0.64 spaces from the tip plus half the 0.12 stroke.
        if (sameStaffLine && !startIsClipped && !endIsClipped && !isSoftAccent &&
            (graphicalContinuousDynamic.ContinuousDynamic.wedgeBracket & 2)) {
            endPosInStaffLine.x -= 0.70;
        }

        // last length check (not for a part of a wedge that the measures drawn cut off, like the parts at a system break)
        if (sameStaffLine && !startIsClipped && !endIsClipped && !sameSpan &&
            endPosInStaffLine.x - startPosInStaffline.x < this.rules.WedgeMinLength && !isSoftAccent) {
            endPosInStaffLine.x = startPosInStaffline.x + this.rules.WedgeMinLength;
        }

        // First staff wedge always starts at the given position and the last and inbetween wedges always start at the begin of measure
        //   TODO: rename upper / lower to first / last, now that we can have inbetween wedges, though this creates a huge diff, and this should be clear now.
        let lowerStartX: number = this.getWedgeStartAfterSystemBreak(endStaffLine);
        let upperStartX: number = startPosInStaffline.x;
        if (startIsClipped) {
            upperStartX = this.getWedgeStartAfterSystemBreak(staffLine);
        }
        let upperEndX: number = 0;
        let lowerEndX: number = 0;

        /** Wedges between first and last staffline, in case we span more than 2 stafflines. */
        const inbetweenWedges: GraphicalContinuousDynamicExpression[] = [];
        graphicalContinuousDynamic.visibleWedgeEnds =
            (startIsClipped ? 0 : 1) | (sameStaffLine && !endIsClipped ? 2 : 0);
        if (!sameStaffLine) {
            // add wedge in all stafflines between (including) start and end measure
            upperEndX = staffLine.PositionAndShape.Size.width;
            lowerEndX = endPosInStaffLine.x;

            // get all stafflines between start measure and end measure, and add wedges for them.
            //   This would be less lines of code if there was already a list of stafflines for the sheet.
            //   (The last staffline drawn gets an inbetween wedge when the wedge goes on after it.)
            const stafflinesCovered: StaffLine[] = endIsClipped ? [staffLine] : [staffLine, endStaffLine]; // start and end staffline already get a wedge
            const startMeasure: GraphicalMeasure = graphicalContinuousDynamic.StartMeasure;
            let nextMeasure: GraphicalMeasure = startMeasure;
            let iterations: number = 0; // safety measure against infinite loop
            let sourceMeasureIndex: number = startMeasure.parentSourceMeasure.measureListIndex;
            while (nextMeasure !== endMeasure && iterations < 1000) {
                const nextSourceMeasure: SourceMeasure = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures[sourceMeasureIndex];
                const potentialNextMeasure: GraphicalMeasure = this.graphicalMusicSheet.getGraphicalMeasureFromSourceMeasureAndIndex(
                    nextSourceMeasure, staffIndex
                );
                if (potentialNextMeasure) {
                    nextMeasure = potentialNextMeasure;
                    const nextStaffline: StaffLine = nextMeasure.ParentStaffLine;
                    if (!stafflinesCovered.includes(nextStaffline)) {
                        stafflinesCovered.push(nextStaffline);
                        const newWedge: GraphicalContinuousDynamicExpression =
                            new GraphicalContinuousDynamicExpression(
                                graphicalContinuousDynamic.ContinuousDynamic,
                                nextStaffline,
                                nextStaffline.Measures[0].parentSourceMeasure
                            );
                        newWedge.IsSplittedPart = true;
                        newWedge.visibleWedgeEnds = 0;
                        inbetweenWedges.push(newWedge);
                    }
                }
                sourceMeasureIndex++;
                iterations++;
            }

            // last wedge at endMeasure
            if (!endIsClipped) {
                endGraphicalContinuousDynamic = new GraphicalContinuousDynamicExpression(
                    graphicalContinuousDynamic.ContinuousDynamic, endStaffLine, endMeasure.parentSourceMeasure);
                endGraphicalContinuousDynamic.IsSplittedPart = true;
                endGraphicalContinuousDynamic.visibleWedgeEnds = 2;
            }
            graphicalContinuousDynamic.IsSplittedPart = true;
        } else {
            upperEndX = endPosInStaffLine.x;
            graphicalContinuousDynamic.IsSplittedPart = startIsClipped || endIsClipped;
        }
        if (isSoftAccent) {
            // secondGraphicalContinuousDynamic = new GraphicalContinuousDynamicExpression(
            //     graphicalContinuousDynamic.ContinuousDynamic,
            //     graphicalContinuousDynamic.ParentStaffLine,
            //     graphicalContinuousDynamic.StartMeasure.parentSourceMeasure
            // );
            // secondGraphicalContinuousDynamic.StartIsEnd = true;
            // doesn't work well with secondGraphicalDynamic, positions/rendering messed up
            lowerStartX = endPosInStaffLine.x + wedgePadding;
            lowerEndX = lowerStartX + staffEntryWidth / 2 * sizeFactor;
        }
        // (a soft accent's second half is on the same row: it must be clear of the notes too)
        const rowEndX: number = isSoftAccent ? lowerEndX : upperEndX;

        // the Height of the Expression's placement
        let idealY: number = 0;
        let endIdealY: number = 0;
        // the ideal y of the parts in the stafflines after the first, before each is checked against its staffline's sky or bottom line
        let splitIdealY: number = 0;

        if (placement === PlacementEnum.Below) {
            // can be a single Staff Instrument or an Instrument with 2 Staves
            let nextStaffLineIndex: number = 0;
            if (currentStaffLineIndex < musicSystem.StaffLines.length - 1) {
                nextStaffLineIndex = currentStaffLineIndex + 1;
            }

            // check, maybe currentStaffLine is the last of the MusicSystem (and it has a ContinuousDynamicExpression with placement below)
            if (nextStaffLineIndex > currentStaffLineIndex) {
                // currentStaffLine isn't the last of the MusicSystem
                const nextStaffLine: StaffLine = musicSystem.StaffLines[nextStaffLineIndex];

                const distanceBetweenStaffLines: number = nextStaffLine.PositionAndShape.RelativePosition.y -
                    staffLine.PositionAndShape.RelativePosition.y -
                    this.rules.StaffHeight;

                // ideal Height is exactly between the two StaffLines
                idealY = this.rules.StaffHeight + distanceBetweenStaffLines / 2;
            } else {
                // currentStaffLine is the MusicSystem's last
                idealY = this.rules.WedgePlacementBelowY;
            }

            // must consider the upperWedge starting/ending tip for the comparison with the BottomLine
            idealY -= this.rules.WedgeOpeningLength / 2;
            if (!sameStaffLine) {
                // Set the value for the splitted y position to the ideal position before we check and modify it with
                // the skybottom calculator detection
                endIdealY = idealY;
                splitIdealY = idealY;
            }
            // must check BottomLine for possible collisions within the Length of the Expression
            // find the corresponding max value for the given Length
            let maxBottomLineValueForExpressionLength: number = skyBottomLineCalculator.getBottomLineMaxInRange(upperStartX, rowEndX);
            graphicalContinuousDynamic.LineBeforeWedge = maxBottomLineValueForExpressionLength;

            // if collisions, then set the Height accordingly
            if (maxBottomLineValueForExpressionLength > idealY) {
                idealY = maxBottomLineValueForExpressionLength;
            }

            // special case - wedge must be drawn within the boundaries of a crossedBeam
            const withinCrossedBeam: boolean = false;

            if (currentStaffLineIndex < musicSystem.StaffLines.length - 1) {
                // find GraphicalStaffEntries closest to wedge's xPositions
                const closestToEndStaffEntry: GraphicalStaffEntry = staffLine.findClosestStaffEntry(upperEndX);
                const closestToStartStaffEntry: GraphicalStaffEntry = staffLine.findClosestStaffEntry(upperStartX);

                if (closestToStartStaffEntry && closestToEndStaffEntry) {
                    // must check both StaffLines
                    const startVerticalContainer: VerticalGraphicalStaffEntryContainer = closestToStartStaffEntry.parentVerticalContainer;
                    // const endVerticalContainer: VerticalGraphicalStaffEntryContainer = closestToEndStaffEntry.parentVerticalContainer;
                    if (startVerticalContainer) {
                        // TODO: Needs to be implemented?
                        // withinCrossedBeam = areStaffEntriesWithinCrossedBeam(startVerticalContainer,
                        // endVerticalContainer, currentStaffLineIndex, nextStaffLineIndex);
                    }

                    if (withinCrossedBeam) {
                        const nextStaffLine: StaffLine = musicSystem.StaffLines[nextStaffLineIndex];
                        const nextStaffLineMinSkyLineValue: number = nextStaffLine.SkyBottomLineCalculator.getSkyLineMinInRange(upperStartX, upperEndX);
                        const distanceBetweenStaffLines: number = nextStaffLine.PositionAndShape.RelativePosition.y -
                            staffLine.PositionAndShape.RelativePosition.y;
                        const relativeSkyLineHeight: number = distanceBetweenStaffLines + nextStaffLineMinSkyLineValue;

                        if (relativeSkyLineHeight - this.rules.WedgeOpeningLength > this.rules.StaffHeight) {
                            idealY = relativeSkyLineHeight - this.rules.WedgeVerticalMargin;
                        } else {
                            idealY = this.rules.StaffHeight + this.rules.WedgeOpeningLength;
                        }

                        graphicalContinuousDynamic.NotToBeRemoved = true;
                    }
                }
            }

            // do the same in case of a Wedge ending at another StaffLine
            if (!sameStaffLine) {
                maxBottomLineValueForExpressionLength = endStaffLine.SkyBottomLineCalculator.getBottomLineMaxInRange(lowerStartX, lowerEndX);

                if (maxBottomLineValueForExpressionLength > endIdealY) {
                    endIdealY = maxBottomLineValueForExpressionLength;
                }

                endIdealY += this.rules.WedgeOpeningLength / 2;
                endIdealY += this.rules.WedgeVerticalMargin;
            }

            if (!withinCrossedBeam) {
                idealY += this.rules.WedgeOpeningLength / 2;
                idealY += this.rules.WedgeVerticalMargin;
            }
            if (sameStaffLine) {
                idealY = this.wedgeBeyondCrossStaffCurves(staffLine, upperStartX, rowEndX, idealY,
                                                          this.rules.WedgeOpeningLength, true);
            }

        } else if (placement === PlacementEnum.Above) {
            // single Staff Instrument (eg Voice)
            if (staffLine.ParentStaff.ParentInstrument.Staves.length === 1) {
                // single Staff Voice Instrument
                idealY = this.rules.WedgePlacementAboveY;
            } else {
                // Staff = not the first Staff of a 2-staved Instrument
                let previousStaffLineIndex: number = 0;
                if (currentStaffLineIndex > 0) {
                    previousStaffLineIndex = currentStaffLineIndex - 1;
                }

                const previousStaffLine: StaffLine = musicSystem.StaffLines[previousStaffLineIndex];
                const distanceBetweenStaffLines: number = staffLine.PositionAndShape.RelativePosition.y -
                    previousStaffLine.PositionAndShape.RelativePosition.y -
                    this.rules.StaffHeight;

                // ideal Height is exactly between the two StaffLines
                idealY = -distanceBetweenStaffLines / 2;
            }

            // must consider the upperWedge starting/ending tip for the comparison with the SkyLine
            idealY += this.rules.WedgeOpeningLength / 2;
            if (!sameStaffLine) {
                endIdealY = idealY;
                splitIdealY = idealY;
            }

            // must check SkyLine for possible collisions within the Length of the Expression
            // find the corresponding min value for the given Length
            let minSkyLineValueForExpressionLength: number = skyBottomLineCalculator.getSkyLineMinInRange(upperStartX, rowEndX);
            graphicalContinuousDynamic.LineBeforeWedge = minSkyLineValueForExpressionLength;

            // if collisions, then set the Height accordingly
            if (minSkyLineValueForExpressionLength < idealY) {
                idealY = minSkyLineValueForExpressionLength;
            }
            const withinCrossedBeam: boolean = false;

            // special case - wedge must be drawn within the boundaries of a crossedBeam
            if (staffLine.ParentStaff.ParentInstrument.Staves.length > 1 && currentStaffLineIndex > 0) {
                // find GraphicalStaffEntries closest to wedge's xPositions
                const closestToStartStaffEntry: GraphicalStaffEntry = staffLine.findClosestStaffEntry(upperStartX);
                const closestToEndStaffEntry: GraphicalStaffEntry = staffLine.findClosestStaffEntry(upperEndX);

                if (closestToStartStaffEntry && closestToEndStaffEntry) {
                    // must check both StaffLines
                    const startVerticalContainer: VerticalGraphicalStaffEntryContainer = closestToStartStaffEntry.parentVerticalContainer;
                    // const endVerticalContainer: VerticalGraphicalStaffEntryContainer = closestToEndStaffEntry.parentVerticalContainer;
                    const formerStaffLineIndex: number = currentStaffLineIndex - 1;
                    if (startVerticalContainer) {
                        // withinCrossedBeam = this.areStaffEntriesWithinCrossedBeam(startVerticalContainer,
                        // endVerticalContainer, currentStaffLineIndex, formerStaffLineIndex);
                    }

                    if (withinCrossedBeam) {
                        const formerStaffLine: StaffLine = musicSystem.StaffLines[formerStaffLineIndex];
                        if (formerStaffLine) { // can be undefined if staff.Visible = false (e.g. piano)
                            const formerStaffLineMaxBottomLineValue: number = formerStaffLine.SkyBottomLineCalculator.
                                                                              getBottomLineMaxInRange(upperStartX, upperEndX);
                            const distanceBetweenStaffLines: number = staffLine.PositionAndShape.RelativePosition.y -
                                formerStaffLine.PositionAndShape.RelativePosition.y;
                            const relativeSkyLineHeight: number = distanceBetweenStaffLines - formerStaffLineMaxBottomLineValue;
                            idealY = (relativeSkyLineHeight - this.rules.StaffHeight) / 2 + this.rules.StaffHeight;
                        }
                    }
                }
            }

            // do the same in case of a Wedge ending at another StaffLine
            if (!sameStaffLine) {
                minSkyLineValueForExpressionLength = endStaffLine.SkyBottomLineCalculator.getSkyLineMinInRange(lowerStartX, lowerEndX);

                if (minSkyLineValueForExpressionLength < endIdealY) {
                    endIdealY = minSkyLineValueForExpressionLength;
                }

                endIdealY -= this.rules.WedgeOpeningLength / 2;
            }

            if (!withinCrossedBeam) {
                idealY -= this.rules.WedgeOpeningLength / 2;
                idealY -= this.rules.WedgeVerticalMargin;
            }
            if (!sameStaffLine) {
                endIdealY -= this.rules.WedgeVerticalMargin;
            } else {
                idealY = this.wedgeBeyondCrossStaffCurves(staffLine, upperStartX, rowEndX, idealY,
                                                          this.rules.WedgeOpeningLength, false);
            }
        }

        // now we have the correct placement Height for the Expression
        // the idealY is calculated relative to the currentStaffLine

        // The pair shares one row: the one further from the staff (each was placed clear of the sky line under its own range).
        if (pairedPrevious && sameStaffLine) {
            for (const expression of staffLine.AbstractExpressions) {
                if (!(expression instanceof GraphicalContinuousDynamicExpression) || expression.IsVerbal || expression.IsSplittedPart ||
                    expression.Lines.length < 2 || expression.ContinuousDynamic !== pairedPrevious) {
                    continue;
                }
                const rowY: number = expression.Lines[0].Start.y;
                if (placement === PlacementEnum.Above ? rowY < idealY : rowY > idealY) {
                    idealY = rowY;
                } else if (Math.abs(rowY - idealY) > 0.0001) {
                    expression.shiftYPosition(idealY - rowY);
                    expression.calcPsi();
                    expression.updateSkyBottomLine();
                }
            }
        }

        graphicalContinuousDynamic.Lines.length = 0;
        // create wedges (crescendo / decrescendo lines)
        if (isSoftAccent) {
            graphicalContinuousDynamic.createFirstHalfCrescendoLines(upperStartX, upperEndX, idealY);
            graphicalContinuousDynamic.createSecondHalfDiminuendoLines(lowerStartX, lowerEndX, idealY);
            graphicalContinuousDynamic.calcPsi();
        } else if (sameStaffLine && !isSoftAccent) {
            // either create crescendo or decrescendo lines, same principle / parameters.
            //   A wedge that the measures drawn cut off looks like its part after a system break, before one, or between two.
            if (startIsClipped && endIsClipped) {
                graphicalContinuousDynamic.createInbetweenLines(upperStartX, upperEndX, idealY);
            } else if (startIsClipped) {
                graphicalContinuousDynamic.createSecondHalfLines(upperStartX, upperEndX, idealY);
            } else if (endIsClipped) {
                graphicalContinuousDynamic.createFirstHalfLines(upperStartX, upperEndX, idealY);
            } else {
                graphicalContinuousDynamic.createLines(upperStartX, upperEndX, idealY);
            }
            graphicalContinuousDynamic.calcPsi();
        } else {
            // two+ different Wedges
            // first wedge (like an inbetween wedge where the measures drawn cut off its start)
            if (startIsClipped) {
                graphicalContinuousDynamic.createInbetweenLines(upperStartX, upperEndX, idealY);
            } else {
                graphicalContinuousDynamic.createFirstHalfLines(upperStartX, upperEndX, idealY);
            }
            graphicalContinuousDynamic.calcPsi();

            // inbetween wedges: placed like the last wedge, starting where it does, at the ideal y unless their own staffline's notes
            //   etc. reach further there
            for (let i: number = 0; i < inbetweenWedges.length; i++) {
                const inbetweenWedge: GraphicalContinuousDynamicExpression = inbetweenWedges[i];
                const inbetweenStaffline: StaffLine = inbetweenWedge.ParentStaffLine;
                const inbetweenStartX: number = this.getWedgeStartAfterSystemBreak(inbetweenStaffline);
                const inbetweenEndX: number = inbetweenStaffline.PositionAndShape.Size.width;
                let betweenIdealY: number = splitIdealY;

                if (placement === PlacementEnum.Below) {
                    const maxBottomLineValueForExpressionLength: number =
                        inbetweenStaffline.SkyBottomLineCalculator.getBottomLineMaxInRange(inbetweenStartX, inbetweenEndX);
                    if (maxBottomLineValueForExpressionLength > betweenIdealY) {
                        betweenIdealY = maxBottomLineValueForExpressionLength;
                    }
                    betweenIdealY += this.rules.WedgeOpeningLength / 2;
                    betweenIdealY += this.rules.WedgeVerticalMargin;
                } else if (placement === PlacementEnum.Above) {
                    const minSkyLineValueForExpressionLength: number =
                        inbetweenStaffline.SkyBottomLineCalculator.getSkyLineMinInRange(inbetweenStartX, inbetweenEndX);
                    if (minSkyLineValueForExpressionLength < betweenIdealY) {
                        betweenIdealY = minSkyLineValueForExpressionLength;
                    }
                    betweenIdealY -= this.rules.WedgeOpeningLength / 2;
                    betweenIdealY -= this.rules.WedgeVerticalMargin;
                }

                // for crescendo, we want the same look as on the last staffline: not starting with an intersection / starting wedge,
                //   for diminuendo the same look as on the first staffline: not ending in an intersection / looking finished
                inbetweenWedge.createInbetweenLines(inbetweenStartX, inbetweenEndX, betweenIdealY);
                inbetweenWedge.calcPsi();
                this.reserveWedgePart(inbetweenWedge, inbetweenStartX, inbetweenEndX, placement);
            }

            // last wedge (none where the measures drawn cut off the end: the last staffline drawn has an inbetween wedge)
            if (endGraphicalContinuousDynamic) {
                endGraphicalContinuousDynamic.createSecondHalfLines(lowerStartX, lowerEndX, endIdealY);
                endGraphicalContinuousDynamic.calcPsi();
                this.reserveWedgePart(endGraphicalContinuousDynamic, lowerStartX, lowerEndX, placement);
            }
        }
        if (!isSoftAccent) { // (a wedge from the note of a soft accent starts at the note)
            this.dynamicExpressionMap.set(endAbsoluteTimestamp.RealValue, graphicalContinuousDynamic.PositionAndShape);
        }
    }

    /** Half the width of a black notehead, in units. */
    private static readonly noteheadHalfWidth: number = 0.6;

    /** Records the part of a wedge after a system break in its staffline's sky (bottom) line, as the wedge's first part is, so that
     *  a text or dynamic inside it goes to a row of its own: the part ran through them (Dvořák, Rondo Op.94: "cresc." in m28,
     *  "dim." in m30, "fz" in m314, each in the first measure of a system). Same as osmd-dart. */
    private reserveWedgePart(wedge: GraphicalContinuousDynamicExpression, startX: number, endX: number, placement: PlacementEnum): void {
        const line: SkyBottomLineCalculator = wedge.ParentStaffLine.SkyBottomLineCalculator;
        const above: boolean = placement === PlacementEnum.Above;
        wedge.LineBeforeWedge = above ? line.getSkyLineMinInRange(startX, endX) : line.getBottomLineMaxInRange(startX, endX);
        // (not its last unit: a wedge or dynamic right after it goes on in its row, "< >", "< sf")
        const values: number[] = above ? line.SkyLine : line.BottomLine;
        const from: number = Math.max(0, Math.floor((endX - 1) * this.rules.SamplingUnit));
        const after: number[] = values.slice(from);
        wedge.updateSkyBottomLine();
        after.forEach((value, index) => values[from + index] = value);
    }

    /**
     * Where a wedge that goes on from the previous system starts in the given staffline (its part after a system break): over the
     * end of the clef, key and time signature at the staffline's start.
     * @param staffLine the staffline
     * @returns the x relative to the staffline
     */
    private getWedgeStartAfterSystemBreak(staffLine: StaffLine): number {
        return staffLine.Measures[0].beginInstructionsWidth - this.rules.WedgeHorizontalMargin - 2;
    }

    /**
     * This method calculates the RelativePosition of a single GraphicalInstantaneousDynamicExpression.
     * @param graphicalInstantaneousDynamic Dynamic expression to be calculated
     * @param startPosInStaffline Starting point in staff line
     */
    protected calculateGraphicalInstantaneousDynamicExpression(graphicalInstantaneousDynamic: GraphicalInstantaneousDynamicExpression,
                                                               startPosInStaffline: PointF2D, timestamp: Fraction): void {
        // get Margin Dimensions
        const staffLine: StaffLine = graphicalInstantaneousDynamic.ParentStaffLine;
        if (!staffLine) {
            return; // TODO can happen when drawing range modified (osmd.setOptions({drawFromMeasureNumber...}))
        }

        const left: number = startPosInStaffline.x + graphicalInstantaneousDynamic.PositionAndShape.BorderMarginLeft;
        const right: number = startPosInStaffline.x + graphicalInstantaneousDynamic.PositionAndShape.BorderMarginRight;
        const skyBottomLineCalculator: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
        let yPosition: number = 0;

        // calculate yPosition according to Placement
        if (graphicalInstantaneousDynamic.Placement === PlacementEnum.Above) {
            const skyLineValue: number = skyBottomLineCalculator.getSkyLineMinForLabel(left, right);
            // Over ink above the staff (a fermata, a stem, a slur) the dynamic keeps dynamicOverInkClearance: its box sat on the
            //   ink's top, and a glyph's descender (the app's "p") touched a fermata (Parisotti, Paisiello Chi vuol la zingarella
            //   Canto m8; renderer leftovers 2, decision C-7). Same as osmd-dart.
            // At an otherwise clear top line the italic p/f descenders reach
            // the line itself. Reserve the same gap there as above other ink.
            const descends: boolean = /[pf]/.test(graphicalInstantaneousDynamic.InstantaneousDynamic.DynamicExpression);
            // Over ink the descenders keep dynamicDescenderClearance more: they stood on a chord diagram's top line (Kern, Why Was I
            //   Born m5) and on an accent.
            const overInkClearance: number = skyLineValue < 0 || descends ? MusicSheetCalculator.dynamicOverInkClearance +
                (skyLineValue < 0 && descends ? MusicSheetCalculator.dynamicDescenderClearance : 0) : 0;

            // if StaffLine part of multiStaff Instrument and not the first one, ideal yPosition middle of distance between Staves
            if (staffLine.isPartOfMultiStaffInstrument() && staffLine.ParentStaff !== staffLine.ParentStaff.ParentInstrument.Staves[0]) {
                const formerStaffLine: StaffLine = staffLine.ParentMusicSystem.StaffLines[staffLine.ParentMusicSystem.StaffLines.indexOf(staffLine) - 1];
                if (formerStaffLine) { // undefined if the staff above is hidden (Staff.Visible = false, e.g. piano left hand only)
                    const difference: number = staffLine?.PositionAndShape.RelativePosition.y -
                        formerStaffLine.PositionAndShape.RelativePosition.y - this.rules.StaffHeight;
                    // take always into account the size of the Dynamic: centred although ink reached into its box, a sf stood on the
                    //   accent of the chord under it (Wieniawski, Legende op. 17, Piano m20)
                    yPosition = Math.min(-difference / 2,
                                         skyLineValue - graphicalInstantaneousDynamic.PositionAndShape.BorderMarginBottom - overInkClearance);
                } else {
                    // no staff line above to center between (its staff is hidden): above the sky line, like in a single-staff instrument
                    yPosition = skyLineValue - graphicalInstantaneousDynamic.PositionAndShape.BorderMarginBottom;
                }
            } else {
                yPosition = skyLineValue - graphicalInstantaneousDynamic.PositionAndShape.BorderMarginBottom - overInkClearance;
            }

            graphicalInstantaneousDynamic.PositionAndShape.RelativePosition = new PointF2D(startPosInStaffline.x, yPosition);
            this.raiseDynamicOffSlurs(staffLine, graphicalInstantaneousDynamic);
        } else if (graphicalInstantaneousDynamic.Placement === PlacementEnum.Below) {
            const bottomLineValue: number = skyBottomLineCalculator.getBottomLineMaxForLabel(left, right);
            // if StaffLine part of multiStaff Instrument and not the last one, ideal yPosition middle of distance between Staves
            const lastStaff: Staff = staffLine.ParentStaff.ParentInstrument.Staves[staffLine.ParentStaff.ParentInstrument.Staves.length - 1];
            if (staffLine.isPartOfMultiStaffInstrument() && staffLine.ParentStaff !== lastStaff) {
                const nextStaffLine: StaffLine = staffLine.ParentMusicSystem.StaffLines[staffLine.ParentMusicSystem.StaffLines.indexOf(staffLine) + 1];
                if (nextStaffLine) { // undefined if the staff below is hidden (Staff.Visible = false, e.g. piano right hand only)
                    const difference: number = nextStaffLine.PositionAndShape.RelativePosition.y -
                        staffLine.PositionAndShape.RelativePosition.y - this.rules.StaffHeight;
                    const border: number = graphicalInstantaneousDynamic.PositionAndShape.BorderMarginBottom;
                    // take always into account the size of the Dynamic
                    if (bottomLineValue + border < this.rules.StaffHeight + difference / 2) {
                        yPosition = this.rules.StaffHeight + difference / 2;
                    } else {
                        yPosition = bottomLineValue - graphicalInstantaneousDynamic.PositionAndShape.BorderMarginTop;
                    }
                } else {
                    // no staff line below to center between (its staff is hidden): below the bottom line, like in a single-staff instrument
                    yPosition = bottomLineValue - graphicalInstantaneousDynamic.PositionAndShape.BorderMarginTop;
                }
            } else {
                yPosition = bottomLineValue - graphicalInstantaneousDynamic.PositionAndShape.BorderMarginTop;
            }

            graphicalInstantaneousDynamic.PositionAndShape.RelativePosition = new PointF2D(startPosInStaffline.x, yPosition);
        }
        graphicalInstantaneousDynamic.updateSkyBottomLine();
    }

    protected calcGraphicalRepetitionEndingsRecursively(repetition: Repetition): void {
        return;
    }

    /**
     * Calculate a single GraphicalRepetition.
     * @param start
     * @param end
     * @param numberText
     * @param offset
     * @param leftOpen
     * @param rightOpen
     */
    protected layoutSingleRepetitionEnding(start: GraphicalMeasure, end: GraphicalMeasure, numberText: string,
                                           offset: number, leftOpen: boolean, rightOpen: boolean): void {
        return;
    }

    /** How far the glyphs of a dynamic reach out of its label's box (its borders), left and right, in units: a first f's tail
     *  and a last f's hook, as CrossStaffExpressionClearance.dynamicBox() (the f glyph's box). Same as osmd-dart. */
    public static dynamicGlyphReach(text: string): {left: number, right: number} {
        const t: string = (text ?? "").trim();
        return {left: t.startsWith("f") ? CrossStaffExpressionClearance.ForteReachLeft : 0,
                right: t.endsWith("f") ? CrossStaffExpressionClearance.ForteReachRight : 0};
    }

    /** The parts in fonts of their own (Label.textRuns) of the words calculateLabel() is called for. */
    private expressionTextRuns: TextRun[];

    /** Distance (units) of words between two staves from the line at the start of the system. */
    private static readonly systemStartLineGap: number = 0.5;

    /** Whether words on the side `placement` of `staffLine` lie between it and another staff of its system. */
    private static isBetweenStaves(staffLine: StaffLine, placement: PlacementEnum): boolean {
        const lines: StaffLine[] = staffLine.ParentMusicSystem?.StaffLines;
        return lines?.length > 1 && staffLine !== (placement === PlacementEnum.Below ? lines[lines.length - 1] : lines[0]);
    }

    /** Least distance (units) of a dynamic's glyphs (with their margin, CrossStaffExpressionClearance.GlyphMargin) from the top
     *  edge of a slur under them. */
    private static readonly dynamicSlurGap: number = 0.25;

    /** Moves `expression`, a dynamic above the staff placed at the skyline, up until its glyphs are clear of the slurs under them:
     *  the skyline holds a slur's middle in steps, and the tails of f and p reach below the label's box
     *  (CrossStaffExpressionClearance.dynamicBox()); the "fp" at the end of a slur touched it (Brahms, Sonata Op.38 I,
     *  violoncello m229, in the app). Same as osmd-dart. */
    private raiseDynamicOffSlurs(staffLine: StaffLine, expression: GraphicalInstantaneousDynamicExpression): void {
        const text: string = expression.InstantaneousDynamic?.DynamicExpression;
        if (staffLine.GraphicalSlurs.length === 0 || !text) {
            return;
        }
        const box: BoundingBox = expression.PositionAndShape;
        const glyphs: ClearanceBox = CrossStaffExpressionClearance.dynamicBox(new ClearanceBox(
            box.RelativePosition.x + box.BorderLeft, box.RelativePosition.y + box.BorderTop,
            box.RelativePosition.x + box.BorderRight, box.RelativePosition.y + box.BorderBottom), text);
        let raise: number = 0;
        for (const slur of staffLine.GraphicalSlurs) {
            if (slur.placement !== PlacementEnum.Above || slur.crossStaffCurve || slur.slur.isCrossed() && !slur.isCrossStaffPiece ||
                !slur.bezierStartPt || !slur.bezierEndPt ||
                slur.bezierEndPt.x < glyphs.left || slur.bezierStartPt.x > glyphs.right) {
                continue;
            }
            for (const point of slur.topEdge()) {
                // (a slur over the dynamic is not one under it)
                if (point.x >= glyphs.left && point.x <= glyphs.right && point.y >= glyphs.top) {
                    raise = Math.max(raise, glyphs.bottom + MusicSheetCalculator.dynamicSlurGap - point.y);
                }
            }
        }
        if (raise > 0) {
            box.RelativePosition = new PointF2D(box.RelativePosition.x, box.RelativePosition.y - raise);
        }
    }

    /** Least distance (units) of the letters below the baseline of words above the staff from the top edge of a slur under
     *  them. */
    private static readonly descenderSlurGap: number = 0.25;

    /** Moves `graphLabel`, words above the staff placed at the skyline, up until their letters that reach below the baseline
     *  (g, j, p, q, y) are clear of the slurs under them. The skyline holds a slur's middle in steps and the label's margin
     *  starts at the letters' feet: the "pp" of "Gretchen appears at the window of the mill." touched a flat long slur
     *  (Herbert, Moonbeams m4). So does the wave of a trill's line, whose top is over the skyline ("portato.", Herbert, I Want
     *  What I Want When I Want It, piano m36). Same as osmd-dart. */
    private raiseDescendersOffSlurs(staffLine: StaffLine, graphLabel: GraphicalLabel): void {
        const line: { text: string, xOffset: number, width: number } = graphLabel.TextLines?.[graphLabel.TextLines.length - 1];
        const letters: RegExpMatchArray[] = Array.from((line?.text ?? "").matchAll(/[gjpqy]/g));
        if (staffLine.GraphicalSlurs.length + staffLine.WavyLines.length === 0 || letters.length === 0) {
            return;
        }
        const box: BoundingBox = graphLabel.PositionAndShape;
        const textLeft: number = box.RelativePosition.x + box.BorderLeft + line.xOffset;
        // (the text's baseline is a fifth of its height above the label's bottom, see MusicSheetDrawer.drawLabel(); the letters
        //   reach a bit more below it)
        const foot: number = box.RelativePosition.y + box.BorderBottom + 0.02 * graphLabel.Label.fontHeight;
        const offset: number = TextRun.count(graphLabel.Label.text) - TextRun.count(line.text);
        let raise: number = 0;
        const letterX: (letter: RegExpMatchArray, after: number) => number = (letter, after) =>
            textLeft + graphLabel.lineWidth(line.text.substring(0, letter.index + after), offset);
        for (const wave of staffLine.WavyLines) {
            const ink: { left: number, right: number, top: number } = wave.OverStaffInk;
            if (ink && letters.some(letter => letterX(letter, 1) >= ink.left && letterX(letter, 0) <= ink.right)) {
                raise = Math.max(raise, foot + MusicSheetCalculator.descenderSlurGap - ink.top);
            }
        }
        for (const curve of staffLine.GraphicalSlurs) {
            if (curve.placement !== PlacementEnum.Above || curve.crossStaffCurve || curve.slur.isCrossed() && !curve.isCrossStaffPiece ||
                !curve.bezierStartPt || !curve.bezierEndPt ||
                curve.bezierEndPt.x < textLeft || curve.bezierStartPt.x > textLeft + line.width) {
                continue;
            }
            const top: PointF2D[] = curve.topEdge();
            for (const letter of letters) {
                const x0: number = letterX(letter, 0);
                const x1: number = letterX(letter, 1);
                for (let i: number = 1; i < top.length; i++) {
                    if (top[i].x >= x0 && top[i - 1].x <= x1) {
                        raise = Math.max(raise, foot + MusicSheetCalculator.descenderSlurGap - Math.min(top[i - 1].y, top[i].y));
                    }
                }
            }
        }
        if (raise > 0) {
            box.RelativePosition = new PointF2D(box.RelativePosition.x, box.RelativePosition.y - raise);
        }
    }

    /** An expression's label with its borders, not yet positioned (see calculateLabel()). */
    protected createExpressionLabel(staffLine: StaffLine, combinedString: string, style: FontStyles, placement: PlacementEnum,
                                    fontHeight: number, textAlignment: TextAlignmentEnum = TextAlignmentEnum.CenterBottom): GraphicalLabel {
        const label: Label = new Label(combinedString, textAlignment);
        label.fontStyle = style;
        label.fontHeight = fontHeight;
        label.textRuns = this.expressionTextRuns;

        // TODO_RR: TextHeight from first Entry
        const graphLabel: GraphicalLabel = new GraphicalLabel(label, fontHeight, label.textAlignment, this.rules, staffLine.PositionAndShape);
        const marginFactor: number = MusicSheetCalculator.labelMarginFactor;

        if (placement === PlacementEnum.Below) {
            graphLabel.Label.textAlignment = TextAlignmentEnum.LeftTop;
        }

        graphLabel.setLabelPositionAndShapeBorders();
        graphLabel.PositionAndShape.BorderMarginBottom *= marginFactor;
        graphLabel.PositionAndShape.BorderMarginTop *= marginFactor;
        graphLabel.PositionAndShape.BorderMarginLeft *= marginFactor;
        graphLabel.PositionAndShape.BorderMarginRight *= marginFactor;
        return graphLabel;
    }

    protected calculateLabel(staffLine: StaffLine,
                             relative: PointF2D,
                             combinedString: string,
                             style: FontStyles,
                             placement: PlacementEnum,
                             fontHeight: number,
                             textAlignment: TextAlignmentEnum = TextAlignmentEnum.CenterBottom,
                             yPadding: number = 0,
                             skyBottomLineRangeEndX: number = undefined,
                             mayOverhangStaffEnd: boolean = false): GraphicalLabel {
        const graphLabel: GraphicalLabel = this.createExpressionLabel(staffLine, combinedString, style, placement, fontHeight, textAlignment);

        let left: number = relative.x + graphLabel.PositionAndShape.BorderMarginLeft;
        let right: number = relative.x + graphLabel.PositionAndShape.BorderMarginRight;

        // check if GraphicalLabel exceeds the StaffLine's borders.
        if (right > staffLine.PositionAndShape.Size.width && !mayOverhangStaffEnd) {
            right = staffLine.PositionAndShape.Size.width - this.rules.MeasureRightMargin;
            left = right - graphLabel.PositionAndShape.MarginSize.width;
            relative.x = left - graphLabel.PositionAndShape.BorderMarginLeft;
        }
        if (left < staffLine.PositionAndShape.BorderMarginLeft) {
            const rightShift: number = staffLine.PositionAndShape.BorderMarginLeft - left + this.rules.LabelXOffsetForStafflineLeftOverflowCheck;
            left += rightShift;
            right += rightShift;
            relative.x += rightShift;
        }
        // Words between two staves of the system start clear of the line at its left end, which runs through them there: an
        //   italic A leaned onto it (Sullivan, When You're Lying Awake m36 "Allegro ma non troppo." over the second staff). Not
        //   where the staff line has no room for that. Same as osmd-dart.
        const startLineShift: number = MusicSheetCalculator.systemStartLineGap - relative.x - graphLabel.PositionAndShape.BorderLeft;
        if (startLineShift > 0 &&
            relative.x + graphLabel.PositionAndShape.BorderRight + startLineShift <= staffLine.PositionAndShape.Size.width &&
            MusicSheetCalculator.isBetweenStaves(staffLine, placement)) {
            left += startLineShift;
            right += startLineShift;
            relative.x += startLineShift;
        }

        // find allowed position (where the Label can be positioned) from Sky- BottomLine
        // (a label followed by a dashed line must also clear what is under the line)
        let drawingHeight: number;
        const skyBottomLineCalculator: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
        const rangeRight: number = skyBottomLineRangeEndX > right ? skyBottomLineRangeEndX : right;
        if (placement === PlacementEnum.Below) {
            drawingHeight = skyBottomLineCalculator.getBottomLineMaxForLabel(left, rangeRight) + yPadding;
        } else {
            drawingHeight = skyBottomLineCalculator.getSkyLineMinForLabel(left, rangeRight) - yPadding;
        }

        // set RelativePosition
        graphLabel.PositionAndShape.RelativePosition = new PointF2D(relative.x, drawingHeight);

        // update Sky- BottomLine
        if (placement === PlacementEnum.Below) {
            skyBottomLineCalculator.updateBottomLineWithLabel(left, right, graphLabel.PositionAndShape.BorderMarginBottom + drawingHeight);
        } else {
            skyBottomLineCalculator.updateSkyLineWithLabel(left, right, graphLabel.PositionAndShape.BorderMarginTop + drawingHeight);
        }
        return graphLabel;
    }

    protected calculateTempoExpressionsForMultiTempoExpression(sourceMeasure: SourceMeasure, multiTempoExpression: MultiTempoExpression,
                                                               measureIndex: number): void {
        // calculate absolute Timestamp
        const absoluteTimestamp: Fraction = Fraction.plus(sourceMeasure.AbsoluteTimestamp, multiTempoExpression.Timestamp);
        // words inside a multiple rest measure are drawn at it (xInMultiRest())
        const multiRestIndex: number = this.multiRestHiding(measureIndex);
        const measures: GraphicalMeasure[] = this.graphicalMusicSheet.MeasureList[multiRestIndex ?? measureIndex];
        let relative: PointF2D = new PointF2D();

        if (multiTempoExpression.ContinuousTempo || multiTempoExpression.InstantaneousTempo) {
            // TempoExpressions always on the first visible System's StaffLine // TODO is it though?
            if (!measures[0]) {
                return;
            }
            let staffLine: StaffLine = measures[0].ParentStaffLine;
            let firstVisibleMeasureX: number = measures[0].PositionAndShape.RelativePosition.x;
            let verticalIndex: number = 0;
            for (let j: number = 0; j < measures.length; j++) {
                // (also a staff the MusicXML hides in the whole system, see StaffLine.hiddenInSystem: the tempo goes above the
                //   first one drawn)
                if (!measures[j].ParentStaffLine || measures[j].ParentStaffLine.Measures.length === 0 || !measures[j].isVisible()) {
                    continue;
                }

                if (measures[j].ParentStaffLine.Measures.length > 0) {
                    staffLine = measures[j].ParentStaffLine;
                    firstVisibleMeasureX = measures[j].PositionAndShape.RelativePosition.x;
                    verticalIndex = j;
                    break;
                }
            }
            if (!staffLine) {
                return; // the measure is after the last system drawn (drawUpToSystemNumber): not in a staffline
            }
            // Tempo words written for a lower staff of an instrument (e.g. "rit." with <staff>2</staff> in the left hand
            // of a piano part) or for an instrument below the top one (the piano's "ritard." under a voice) are drawn at
            // that staff like other words, not above the whole system.
            const ownStaffIndex: number = MusicSheetCalculator.ownStaffIndexOfTempoExpression(multiTempoExpression, verticalIndex);
            const ownStaffMeasure: GraphicalMeasure = ownStaffIndex !== undefined ? measures[ownStaffIndex] : undefined;
            const onOwnStaff: boolean = ownStaffMeasure?.ParentStaffLine?.Measures.length > 0 &&
                ownStaffMeasure.isVisible();
            if (onOwnStaff) {
                staffLine = ownStaffMeasure.ParentStaffLine;
                firstVisibleMeasureX = ownStaffMeasure.PositionAndShape.RelativePosition.x;
                verticalIndex = ownStaffIndex;
            }
            relative = this.getRelativePositionInStaffLineFromTimestamp(absoluteTimestamp,
                                                                        verticalIndex,
                                                                        staffLine,
                                                                        staffLine.isPartOfMultiStaffInstrument(),
                                                                        firstVisibleMeasureX);
            // a time only another staff of its instrument has a note at: that note's x, as for other words
            //   (the interpolation from the staff's entry in the measure before put the piano's "a tempo" in the middle of the
            //   measure: Fauré, Élégie Op. 24 m30, the first 32nd of the upper staff's voice written on the lower one;
            //   in the full score at the piano's own staff, in the piano part above the system)
            const otherStaffX: number = measures[verticalIndex]?.ParentStaffLine === staffLine ?
                this.otherStaffSameTimeX(measures, verticalIndex, absoluteTimestamp, true) : undefined;
            if (otherStaffX !== undefined) {
                relative = new PointF2D(otherStaffX, relative.y);
            }
            const xFromStaff: number = relative.x;

            // also placement Above (for this layout only, see InstantaneousTempoExpression.placeAboveSystemForLayout())
            if (!onOwnStaff && multiTempoExpression.EntriesList.length > 0 &&
                multiTempoExpression.EntriesList[0].Expression instanceof InstantaneousTempoExpression) {
                const instantaniousTempo: InstantaneousTempoExpression = (multiTempoExpression.EntriesList[0].Expression as InstantaneousTempoExpression);
                instantaniousTempo.placeAboveSystemForLayout();

                // if an InstantaniousTempoExpression exists at the very beginning then
                // check if expression is positioned at first ever StaffEntry and
                // check if MusicSystem is first MusicSystem
                if (staffLine.Measures[0].staffEntries.length > 0 &&
                    Math.abs(relative.x - staffLine.Measures[0].staffEntries[0].PositionAndShape.RelativePosition.x) === 0 &&
                    staffLine.ParentMusicSystem === this.musicSystems[0]) {
                    const firstInstructionEntry: GraphicalStaffEntry = staffLine.Measures[0].FirstInstructionStaffEntry;
                    if (firstInstructionEntry) {
                        const lastInstruction: AbstractGraphicalInstruction = CollectionUtil.getLastElement(firstInstructionEntry.GraphicalInstructions);
                        relative.x = lastInstruction.PositionAndShape.RelativePosition.x;
                    }
                    if (this.rules.CompactMode) {
                        relative.x = staffLine.PositionAndShape.RelativePosition.x +
                            staffLine.Measures[0].PositionAndShape.RelativePosition.x;
                    }
                }
            }
            // its staff gives no x for the time (takesTimeFromSystem()); not a tempo mark placed at the start of the score
            //   above (just above)
            const tempoMeasure: GraphicalMeasure = measures[verticalIndex];
            if (relative.x === xFromStaff && tempoMeasure?.ParentStaffLine === staffLine &&
                this.takesTimeFromSystem(tempoMeasure, multiTempoExpression.Timestamp)) {
                relative.x = this.systemTimeX(tempoMeasure, multiTempoExpression.Timestamp,
                                              tempoMeasure.PositionAndShape.RelativePosition.x + tempoMeasure.PositionAndShape.BorderRight);
            }

            // const addAtLastList: GraphicalObject[] = [];
            for (const entry of multiTempoExpression.EntriesList) {
                // A metronome mark with print-object="no" sets the tempo, but isn't drawn.
                if (entry.Expression instanceof InstantaneousTempoExpression && !entry.Expression.printObject) {
                    continue;
                }
                if (entry.Expression instanceof InstantaneousTempoExpression && entry.Expression.isMetronomeMark) {
                    continue;
                }
                // Render each distinct tempo marking only once per measure and staff line. MusicXML from part-based
                //   exporters (e.g. Finale) often repeats a tempo marking in every part, and all of them are placed on
                //   this (first visible) staff line, which stacked "Andante Simplice." five times above the first system
                //   of CharlesGounod_Meditation. A marking given twice at a moment in one part is skipped just the same, and so
                //   is one given a little later in a lower part (Donizetti, La lontananza, full score m1: the piano's "Andante"
                //   an eighth after the voice's). The same marking in another measure of the system, or at another moment in the
                //   same part, is drawn.
                const placedRow: ITempoRow = this.tempoRows.get(entry.Expression.sameDirectionMark);
                const inPlacedRow: boolean = !!placedRow?.labels.has(entry.Expression);
                if (!inPlacedRow && this.isTempoMarkingAlreadyRendered(staffLine, entry.Expression, sourceMeasure)) {
                    continue;
                }
                let textAlignment: TextAlignmentEnum = this.rules.TempoExpressionTextAlignment;
                const fontStyle: FontStyles = entry.Expression.fontStyle ?? multiTempoExpression.getFontstyleOfFirstEntry();
                const dashesEndX: number = this.expressionDashesEndX(entry.Expression, staffLine, verticalIndex);
                // A gradual tempo change ("ritardando", "accel.") starts at its note, as below the staff and in print: centered
                //   on it, it began half its length before the note the change starts at (Schumann, Die beiden Grenadiere m17,
                //   m77: the voice's "ritardando" a beat before the piano's below, at the same time). Same as osmd-dart.
                if (this.rules.CompactMode || ContinuousTempoExpression.isGradualTempoChange(entry.label) &&
                    this.hasRoomForDashesAfter(relative.x, entry.label, fontStyle, dashesEndX)) {
                    textAlignment = TextAlignmentEnum.LeftBottom;
                }
                // tempo words don't start left of their measure either (see keepWordsBeforeStrongBarline()): centered on their note,
                //   long ones over the barline read as the measure's before (Reger, Suites Op.131d: No.1 II m96 "poco a poco
                //   sempre rit.", No.1 IV m61 "sempre rit."; Fauré, Élégie Op.24 m23 "sempre molto adagio.")
                const x: number = relative.x;
                if (multiRestIndex !== undefined) {
                    textAlignment = TextAlignmentEnum.LeftBottom;
                    const [left, right]: [number, number] =
                        this.wordsLabelExtent(entry.label, fontStyle, entry.Expression.Placement, this.rules.UnknownTextHeight);
                    relative.x = this.xInMultiRest(tempoMeasure, absoluteTimestamp, right - left);
                }
                if (textAlignment === TextAlignmentEnum.CenterBottom && tempoMeasure?.ParentStaffLine === staffLine &&
                    tempoMeasure !== staffLine.Measures[0]) {
                    relative.x = Math.max(relative.x, tempoMeasure.PositionAndShape.RelativePosition.x -
                        this.wordsLabelExtent(entry.label, fontStyle, entry.Expression.Placement, this.rules.UnknownTextHeight)[0]);
                }
                // words written in one direction with a metronome mark go on one line with it: "Allegro ♩ = 120"
                const row: ITempoRow = inPlacedRow ? placedRow :
                    this.placeTempoRow(entry.Expression, sourceMeasure, staffLine, tempoMeasure, relative.x, textAlignment);
                // tempo words below their staff at the time of a dynamic there go beside it, as other words: "p rit.", "p a tempo",
                //   "mf calando" (Glazunov, Élégie Op.44 m34, m35, m71)
                const besideDynamic: GraphicalLabel = !row && onOwnStaff && entry.Expression.Placement === PlacementEnum.Below ?
                    this.placeWordsBesideSameTimeDynamic(multiTempoExpression, staffLine, tempoMeasure, entry.label, fontStyle,
                                                         PlacementEnum.Below, this.rules.UnknownTextHeight, dashesEndX) : undefined;
                const graphLabel: GraphicalLabel = row?.labels.get(entry.Expression) ?? besideDynamic ?? this.calculateLabel(staffLine,
                                                                       relative,
                                                                       entry.label,
                                                                       fontStyle,
                                                                       entry.Expression.Placement,
                                                                       this.rules.UnknownTextHeight,
                                                                       textAlignment,
                                                                       this.rules.TempoYSpacing,
                                                                       dashesEndX);
                relative.x = x;
                if (besideDynamic) {
                    const box: BoundingBox = besideDynamic.PositionAndShape;
                    staffLine.SkyBottomLineCalculator.updateBottomLineInRange(box.RelativePosition.x + box.BorderMarginLeft,
                                                                              box.RelativePosition.x + box.BorderMarginRight,
                                                                              box.RelativePosition.y + box.BorderMarginBottom);
                }
                graphLabel.SVGClass = "osmd-tempo";
                if (entry.Expression.ColorXML && this.rules.ExpressionsUseXMLColor) {
                    graphLabel.ColorXML = entry.Expression.ColorXML;
                }
                graphLabel.Label.language = entry.Expression.language;

                if (entry.Expression instanceof InstantaneousTempoExpression) {
                    // registers itself in staffLine.AbstractExpressions, which is what isTempoMarkingAlreadyRendered() checks
                    const graphicalTempoExpr: GraphicalInstantaneousTempoExpression = new GraphicalInstantaneousTempoExpression(entry.Expression, graphLabel);
                    graphicalTempoExpr.besideMetronomeMark = !!row?.labels.get(entry.Expression);
                    if (!graphicalTempoExpr.ParentStaffLine) {
                        log.warn("Adding staffline didn't work");
                        // I am actually fooling the linter here and use the created object. This method needs refactoring,
                        // all graphical expression creations should be in one place and have basic stuff like labels, lines, ...
                        // in their constructor
                    }
                } else if (entry.Expression instanceof ContinuousTempoExpression) {
                    // TODO maybe create GraphicalContinuousTempoExpression class,
                    //   though the ContinuousTempoExpressions we have currently behave the same graphically (accelerando, ritardando, etc).
                    //   The behavior difference rather affects playback (e.g. ritardando, which gradually changes tempo)
                    // The constructor registers the expression in staffLine.AbstractExpressions; pushing it there a second
                    //   time (as before) made the drawer draw the label twice.
                    new GraphicalInstantaneousTempoExpression(entry.Expression, graphLabel).besideMetronomeMark = !!row?.labels.get(entry.Expression);
                }
                this.addExpressionDashes(entry.Expression, graphLabel.PositionAndShape, graphLabel.ColorXML, entry.Expression.Placement, staffLine,
                                         verticalIndex, measureIndex);
            }
        }
    }

    /** The words and metronome marks written in one direction that this layout draws on one line, by their mark; undefined
     *  for a mark whose words don't go on its line (placeTempoRow()). Cleared for each layout. */
    protected tempoRows: Map<AbstractTempoExpression, ITempoRow> = new Map();

    /** Whether the words of `mark` go on its line in this layout, apart from the room for it (placeTempoRow()): the mark is
     *  drawn above the staff, and none of the words is followed by a dashed line, which starts right after its word. */
    protected hasTempoRow(mark: InstantaneousTempoExpression): boolean {
        const words: AbstractTempoExpression[] = mark ? mark.wordsBefore.concat(mark.wordsAfter) : [];
        return words.length > 0 && this.rules.MetronomeMarksDrawn && mark.printObject && !mark.metronomeBelow &&
            (this.rules.RenderFirstTempoExpression || mark.parentMeasure?.MeasureNumber > 1) &&
            !words.some(w => w.DashesEndTimestamp || /[\r\n]/.test(w.Label.trim()));
    }

    /** The gap (units) between two neighbors of a tempo row: a word space, less at a bracket around the mark ("Adagio [" ♩ = 50
     *  "]") and before what goes on with its number (♩ = 100 "-140"). undefined stands for the mark. */
    private static tempoRowGap(before: AbstractTempoExpression, after: AbstractTempoExpression): number {
        const tight: boolean = /[([{]$/.test(before?.Label.trim() ?? "") || /^[)\]}.,;:\-–—\d]/.test(after?.Label.trim() ?? "");
        return tight ? 0.25 : 0.9;
    }

    /** The boxes of the words of a tempo row (`mark` with `words` before and after it), the left edges of its elements
     *  from the row's left edge, and its width up to the margin of its last element. */
    private measureTempoRow(mark: InstantaneousTempoExpression, words: AbstractTempoExpression[],
                            markWidth: number): {lefts: Map<AbstractTempoExpression, number>, width: number} {
        const lefts: Map<AbstractTempoExpression, number> = new Map();
        const elements: AbstractTempoExpression[] = [
            ...mark.wordsBefore.filter(w => words.includes(w)), mark, ...mark.wordsAfter.filter(w => words.includes(w))];
        let x: number = 0;
        let width: number = 0;
        elements.forEach((element: AbstractTempoExpression, index: number): void => {
            if (index > 0) {
                const previous: AbstractTempoExpression = elements[index - 1];
                x += MusicSheetCalculator.tempoRowGap(previous === mark ? undefined : previous, element === mark ? undefined : element);
            }
            lefts.set(element, x);
            if (element === mark) {
                x += markWidth;
                width = x;
            } else {
                const box: BoundingBox = this.wordsLabelBox(element.Label.trim(), this.tempoWordsFontStyle(element), PlacementEnum.Above,
                                                            this.rules.UnknownTextHeight);
                width = x + (box.BorderMarginRight - box.BorderMarginLeft) * MusicSheetCalculator.labelMarginFactor / 2 +
                    (box.BorderRight - box.BorderLeft) / 2;
                x += box.BorderRight - box.BorderLeft;
            }
        });
        return {lefts, width};
    }

    /** The gradual tempo changes ("ritard.") of a measure drawn at the staff of staffIndex, each with its placement, the right border
     *  of its label and its time in the measure (see ownStaffIndexOfTempoExpression()). */
    protected tempoChangesAtStaff(source: SourceMeasure, staffIndex: number, topStaffIndex: number): [string, PlacementEnum, number, number][] {
        const changes: [string, PlacementEnum, number, number][] = [];
        for (const multiTempo of source.TempoExpressions) {
            const words: AbstractTempoExpression = multiTempo.EntriesList[0]?.Expression;
            if (ContinuousTempoExpression.isGradualTempoChange(words?.Label?.trim() ?? "") &&
                MusicSheetCalculator.ownStaffIndexOfTempoExpression(multiTempo, topStaffIndex) === staffIndex) {
                const placement: PlacementEnum = multiTempo.getPlacementOfFirstEntry();
                changes.push([words.Label.trim(), placement, this.wordsLabelExtent(words.Label.trim(), this.tempoWordsFontStyle(words),
                                                                                   placement, this.rules.UnknownTextHeight)[1],
                    multiTempo.Timestamp.RealValue]);
            }
        }
        return changes;
    }

    private tempoWordsFontStyle(words: AbstractTempoExpression): FontStyles {
        return words.fontStyle ?? words.ParentMultiTempoExpression.getFontstyleOfFirstEntry();
    }

    /** The width (units) a metronome mark is drawn with. Implemented where the marks are drawn. */
    protected metronomeMarkWidth(mark: InstantaneousTempoExpression): number {
        return 0;
    }

    /** The drawn box of a metronome mark on `staffLine` in `measure` in this layout, relative to the staff line, and its baseline;
     *  undefined if the mark isn't drawn there. Implemented where the marks are drawn. */
    protected metronomeMarkInk(mark: InstantaneousTempoExpression, staffLine: StaffLine, measure: GraphicalMeasure):
        {left: number, right: number, top: number, bottom: number, baseline: number} | undefined {
        return undefined;
    }

    /** Draws a metronome mark with its left edge at `left` and its baseline at `baseline` (units, relative to its staff line),
     *  as part of a tempo row. */
    protected moveMetronomeMark(mark: InstantaneousTempoExpression, left: number, baseline: number): void {
        return;
    }

    /** Places `first`, the first drawn words of a metronome mark's direction, on one line with the mark and the other words
     *  of the direction, in document order, on one baseline: "Allegro ♩ = 120" (Glazunov, Chant du Ménestrel m1; Rachmaninoff,
     *  Cello Sonata Op.19), "Adagio [♩ = 50]". The line starts where the words alone would (x with their alignment) and is moved
     *  left where it would end after the staff line, but not left of its measure. Undefined if it has no room there, if the
     *  mark goes on another staff line, or if `first` was written without a mark: the words and the mark are then placed
     *  separately, one above the other. Same as osmd-dart. */
    private placeTempoRow(first: AbstractTempoExpression, sourceMeasure: SourceMeasure, staffLine: StaffLine, measure: GraphicalMeasure,
                          x: number, textAlignment: TextAlignmentEnum): ITempoRow {
        const mark: InstantaneousTempoExpression = first.sameDirectionMark as InstantaneousTempoExpression;
        if (!mark || this.tempoRows.has(mark)) {
            return undefined;
        }
        this.tempoRows.set(mark, undefined);
        const ink: {left: number, right: number, top: number, bottom: number, baseline: number} =
            this.hasTempoRow(mark) && measure?.ParentStaffLine === staffLine ? this.metronomeMarkInk(mark, staffLine, measure) : undefined;
        if (!ink) {
            return undefined;
        }
        const words: AbstractTempoExpression[] = mark.wordsBefore.concat(mark.wordsAfter).filter(w => w === first ||
            (w.ParentMultiTempoExpression.InstantaneousTempo || w.ParentMultiTempoExpression.ContinuousTempo) &&
            !this.isTempoMarkingAlreadyRendered(staffLine, w, sourceMeasure));
        const {lefts, width} = this.measureTempoRow(mark, words, ink.right - ink.left);
        let left: number = lefts.get(first) > 0 ? ink.left :
            x + (textAlignment === TextAlignmentEnum.CenterBottom ?
                this.wordsLabelExtent(first.Label.trim(), this.tempoWordsFontStyle(first), PlacementEnum.Above, this.rules.UnknownTextHeight)[0] : 0);
        const minLeft: number = measure === staffLine.Measures[0] ? staffLine.PositionAndShape.BorderMarginLeft :
            measure.PositionAndShape.RelativePosition.x;
        left = Math.max(minLeft, Math.min(left, staffLine.PositionAndShape.Size.width - this.rules.MeasureRightMargin - width));
        if (left + width > staffLine.PositionAndShape.Size.width + 0.01) {
            return undefined;
        }

        const calculator: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
        const markLeft: number = left + lefts.get(mark);
        const markRight: number = markLeft + ink.right - ink.left;
        let baseline: number = calculator.getSkyLineMinInRange(markLeft, markRight) - this.rules.TempoYSpacing - (ink.bottom - ink.baseline);
        // the baseline of a label above the bottom of its box, as MusicSheetDrawer.drawLabel() draws it
        const labelBaseline: number = -Math.ceil(this.rules.UnknownTextHeight * 10 * 1.2) / 10 + this.rules.UnknownTextHeight;
        const labels: Map<AbstractTempoExpression, GraphicalLabel> = new Map();
        for (const w of words) {
            // (a line break at the end of the words, "più quieto\n", is not a second line here)
            const label: GraphicalLabel = this.createExpressionLabel(staffLine, w.Label.trim(), this.tempoWordsFontStyle(w), PlacementEnum.Above,
                                                                     this.rules.UnknownTextHeight, TextAlignmentEnum.LeftBottom);
            const box: BoundingBox = label.PositionAndShape;
            const labelLeft: number = left + lefts.get(w);
            baseline = Math.min(baseline, labelBaseline - this.rules.TempoYSpacing +
                calculator.getSkyLineMinForLabel(labelLeft + box.BorderMarginLeft, labelLeft + box.BorderMarginRight));
            labels.set(w, label);
        }
        labels.forEach((label: GraphicalLabel, w: AbstractTempoExpression): void => {
            const box: BoundingBox = label.PositionAndShape;
            box.RelativePosition = new PointF2D(left + lefts.get(w), baseline - labelBaseline);
            calculator.updateSkyLineWithLabel(box.RelativePosition.x + box.BorderMarginLeft, box.RelativePosition.x + box.BorderMarginRight,
                                              box.RelativePosition.y + box.BorderMarginTop);
        });
        this.moveMetronomeMark(mark, markLeft, baseline);
        calculator.updateSkyLineInRange(markLeft, markRight, baseline + ink.top - ink.baseline - this.rules.TempoYSpacing);
        const row: ITempoRow = {labels};
        this.tempoRows.set(mark, row);
        return row;
    }

    /** The placement the first entry of multiTempoExpression is drawn with in this layout, also before
     *  calculateTempoExpressionsForMultiTempoExpression() places it: Above when it goes above the system (not on its own
     *  staff), where that method puts an InstantaneousTempoExpression above (placeAboveSystemForLayout()). The metronome
     *  marks are placed before the tempo text and are raised over tempo text above them (createMetronomeMark()): with
     *  the read placement, a main tempo mark of a direction without placement (below by default) did not raise them in
     *  the first render and did from the second render on (Bellini, L'allegro marinaro m1: "Allegro" and ♩ = 168 in one
     *  direction). osmd-dart lays out the tempo text first and reads the placement it is drawn with. */
    protected drawnPlacementOfTempoExpression(multiTempoExpression: MultiTempoExpression): PlacementEnum {
        const placement: PlacementEnum = multiTempoExpression.getPlacementOfFirstEntry();
        if (!(multiTempoExpression.EntriesList[0]?.Expression instanceof InstantaneousTempoExpression)) {
            return placement;
        }
        const measures: GraphicalMeasure[] =
            this.graphicalMusicSheet.MeasureList[multiTempoExpression.SourceMeasureParent.measureListIndex] ?? [];
        // the first visible staff, as calculateTempoExpressionsForMultiTempoExpression() finds it
        let topStaffIndex: number = 0;
        for (let j: number = 0; j < measures.length; j++) {
            if (measures[j]?.ParentStaffLine?.Measures.length > 0 && measures[j].isVisible()) {
                topStaffIndex = j;
                break;
            }
        }
        const ownStaffIndex: number = MusicSheetCalculator.ownStaffIndexOfTempoExpression(multiTempoExpression, topStaffIndex);
        const ownStaffMeasure: GraphicalMeasure = ownStaffIndex !== undefined ? measures[ownStaffIndex] : undefined;
        const onOwnStaff: boolean = ownStaffMeasure?.ParentStaffLine?.Measures.length > 0 && ownStaffMeasure.isVisible();
        return onOwnStaff ? placement : PlacementEnum.Above;
    }

    /** Whether the tempo text has already been placed on the staff line in this measure, typically from another part. */
    protected isTempoMarkingAlreadyRendered(staffLine: StaffLine, tempoExpression: AbstractTempoExpression, sourceMeasure: SourceMeasure): boolean {
        for (const graphicalExpression of staffLine.AbstractExpressions) {
            if (!(graphicalExpression instanceof GraphicalInstantaneousTempoExpression)) {
                continue;
            }
            const renderedExpression: AbstractTempoExpression = graphicalExpression.SourceExpression as AbstractTempoExpression;
            if (renderedExpression.ParentMultiTempoExpression?.SourceMeasureParent !== sourceMeasure) {
                continue;
            }
            if ((renderedExpression.Label ?? "").trim() !== (tempoExpression.Label ?? "").trim()) {
                continue;
            }
            const part: number = MusicSheetCalculator.partTopStaffIndex(tempoExpression);
            if (part !== undefined && part === MusicSheetCalculator.partTopStaffIndex(renderedExpression) &&
                !renderedExpression.ParentMultiTempoExpression.Timestamp.Equals(tempoExpression.ParentMultiTempoExpression.Timestamp)) {
                continue; // the part writes it twice, at two moments: "rit. ... rit." (Sarasate, Zigeunerweisen m23, m35)
            }
            return true;
        }
        return false;
    }

    /** Whether a part above the staff staffIndex (or a tempo expression whose staff is unknown, which could be any)
     *  gives the same tempo at the moment of multiTempoExpression as the part that wrote it, or writes its words
     *  anywhere in its measure, see ownStaffIndexOfTempoExpression(). The same tempo is drawn once, above the system;
     *  the same words a little later in a lower part (a piano's "Andante" an eighth after the voice's) are the same
     *  instruction (see isTempoMarkingAlreadyRendered()). A different tempo given at that moment by a part above
     *  (Saint-Saëns Op.61 m881: the violin's "Più Allegro ♩=158", the piano's "Più Allegro ♩=138") does not count: each
     *  part's goes above that part, as printed. osmd-dart places them by the same rule. */
    private static hasTempoExpressionAboveAt(multiTempoExpression: MultiTempoExpression, staffIndex: number): boolean {
        const label: string = multiTempoExpression.EntriesList[0]?.Expression?.Label;
        const measure: SourceMeasure = multiTempoExpression.SourceMeasureParent;
        const own: AbstractTempoExpression = multiTempoExpression.EntriesList[0]?.Expression;
        const ownPart: number = own ? MusicSheetCalculator.partTopStaffIndex(own) : undefined;
        const ownSignature: string = ownPart === undefined ? undefined :
            MusicSheetCalculator.partTempoSignature(measure, multiTempoExpression.Timestamp, ownPart);
        for (const other of measure.TempoExpressions) {
            if (other === multiTempoExpression) {
                continue;
            }
            const sameMoment: boolean = other.Timestamp.Equals(multiTempoExpression.Timestamp);
            if (!sameMoment && (label === undefined || !other.EntriesList.some((entry) => entry.Expression?.Label === label))) {
                continue;
            }
            for (const entry of other.EntriesList) {
                const otherExpression: AbstractTempoExpression = entry.Expression;
                if (!otherExpression) {
                    continue;
                }
                const otherPart: number = MusicSheetCalculator.partTopStaffIndex(otherExpression);
                const otherStaffIndex: number = otherPart ?? otherExpression.placementStaffIndex;
                if (otherStaffIndex !== undefined && otherStaffIndex >= staffIndex) {
                    continue;
                }
                if (!sameMoment || ownSignature === undefined || otherPart === undefined) {
                    return true;
                }
                if (otherPart !== ownPart &&
                    MusicSheetCalculator.partTempoSignature(measure, other.Timestamp, otherPart) === ownSignature) {
                    return true;
                }
            }
        }
        return false;
    }

    /** Whether a part other than the one with first staff partTopIndex gives a tempo (words or a metronome mark) at the
     *  moment of multiTempoExpression. */
    private static otherPartGivesTempoAt(multiTempoExpression: MultiTempoExpression, partTopIndex: number): boolean {
        for (const other of multiTempoExpression.SourceMeasureParent.TempoExpressions) {
            if (!other.Timestamp.Equals(multiTempoExpression.Timestamp)) {
                continue;
            }
            for (const entry of other.EntriesList) {
                if (!entry.Expression) {
                    continue;
                }
                const part: number = MusicSheetCalculator.partTopStaffIndex(entry.Expression);
                if (part === undefined || part !== partTopIndex) {
                    return true;
                }
            }
        }
        return false;
    }

    /** The index (over all staves) of the first staff of the part that wrote expression, from the staff it was read
     *  for; undefined if unknown. */
    private static partTopStaffIndex(expression: AbstractTempoExpression): number {
        if (expression.writtenStaffIndex === undefined) {
            return undefined;
        }
        return Math.max(0, expression.writtenStaffIndex - (expression.StaffNumber - 1));
    }

    /** What the part with first staff partTopIndex prints as tempo at timestamp of measure: its words and metronome
     *  marks, in a fixed order, for comparing the tempos of parts. */
    private static partTempoSignature(measure: SourceMeasure, timestamp: Fraction, partTopIndex: number): string {
        const items: string[] = [];
        for (const multi of measure.TempoExpressions) {
            if (!multi.Timestamp.Equals(timestamp)) {
                continue;
            }
            for (const entry of multi.EntriesList) {
                const expression: AbstractTempoExpression = entry.Expression;
                if (!expression || MusicSheetCalculator.partTopStaffIndex(expression) !== partTopIndex) {
                    continue;
                }
                if (expression instanceof InstantaneousTempoExpression) {
                    if (!expression.printObject) {
                        continue;
                    }
                    if (expression.TempoType === TempoType.metronomeMark) {
                        items.push(`m:${expression.beatUnit}:${expression.dotCount}:${expression.perMinuteText ?? expression.TempoInBpm}:` +
                            `${expression.metronomeRelation}:` +
                            (expression.followingMetronomeMarks ?? []).map(
                                (m: InstantaneousTempoExpression) => `${m.beatUnit}/${m.dotCount}/${m.perMinuteText ?? m.TempoInBpm}`).join(","));
                        continue;
                    }
                }
                items.push(`w:${(expression.Label ?? "").trim()}`);
            }
        }
        items.sort();
        return items.join("|");
    }

    /** The MeasureList staff index a metronome mark is drawn at instead of the first visible staff of its measure
     *  (createMetronomeMark()): a mark placed below goes under the staff it was written for; a mark of a part below the
     *  top one that gives a different tempo than the parts above at that time goes above that part (with its tempo
     *  words, see ownStaffIndexOfTempoExpression()). Undefined: the first visible staff. */
    protected tempoStaffIndexOfMetronomeMark(mark: InstantaneousTempoExpression): number {
        if (mark.metronomeBelow) {
            return mark.writtenStaffIndex;
        }
        const partTop: number = MusicSheetCalculator.partTopStaffIndex(mark);
        const multi: MultiTempoExpression = mark.ParentMultiTempoExpression;
        if (partTop === undefined) {
            return undefined;
        }
        const measures: GraphicalMeasure[] = this.graphicalMusicSheet.MeasureList[multi.SourceMeasureParent.measureListIndex] ?? [];
        let topStaffIndex: number = 0;
        for (let j: number = 0; j < measures.length; j++) {
            if (measures[j]?.ParentStaffLine?.Measures.length > 0 && measures[j].isVisible()) {
                topStaffIndex = j;
                break;
            }
        }
        if (partTop <= topStaffIndex || !MusicSheetCalculator.otherPartGivesTempoAt(multi, partTop) ||
            MusicSheetCalculator.hasTempoExpressionAboveAt(multi, partTop)) {
            return undefined;
        }
        // with the part's tempo words at that time, if they go to their own staff
        return MusicSheetCalculator.ownStaffIndexOfPartTempoWords(multi, partTop, topStaffIndex) ?? partTop;
    }

    /** The staff the tempo words the part with first staff partTop gives at the moment of multi are drawn at, when that
     *  is their own staff (see ownStaffIndexOfTempoExpression()); undefined otherwise. */
    private static ownStaffIndexOfPartTempoWords(multi: MultiTempoExpression, partTop: number, topStaffIndex: number): number {
        for (const other of multi.SourceMeasureParent.TempoExpressions) {
            // (also its own: words and mark of one direction, or of directions read together)
            if (!other.Timestamp.Equals(multi.Timestamp) || other.EntriesList.length === 0) {
                continue;
            }
            const first: AbstractTempoExpression = other.EntriesList[0].Expression;
            if (!first || MusicSheetCalculator.partTopStaffIndex(first) !== partTop) {
                continue;
            }
            const own: number = MusicSheetCalculator.ownStaffIndexOfTempoExpression(other, topStaffIndex);
            if (own !== undefined) {
                return own;
            }
        }
        return undefined;
    }

    /** Whether a staff above staffIndex has the word of multiTempoExpression as text at that time, but for a period. */
    private static hasTempoWordAsTextAboveAt(multiTempoExpression: MultiTempoExpression, staffIndex: number): boolean {
        const word: (label: string) => string = (label: string): string => (label ?? "").trim().replace(/\.$/, "").toLowerCase();
        const own: string = word(multiTempoExpression.EntriesList[0].Expression.Label);
        return multiTempoExpression.SourceMeasureParent.StaffLinkedExpressions.slice(0, staffIndex).some(expressions =>
            expressions.some(expression => expression.Timestamp.Equals(multiTempoExpression.Timestamp) &&
                expression.UnknownList.some(text => word(text.Label) === own)));
    }

    /** The MeasureList staff index of a tempo change (e.g. "rit.", "a tempo", "accel.") placed at a lower staff
     *  (<staff> 2 or higher) of its instrument, placed below its first staff (placement="below", as "rit." under
     *  a solo part), or placed above the first staff of an instrument below the top visible staff topStaffIndex (a
     *  piano's "ritard." in a song, printed above the piano and not above the voice). Undefined if the tempo change
     *  stays above the system: when its direction gives no placement (the default, below for multi-staff instruments,
     *  would often contradict the print), or when it is written above the top instrument anyway. Main tempo marks
     *  ("Allegro", a whole word of the tempo lists, see InstantaneousTempoExpression.isWholeWordInstantaneousTempo)
     *  stay above the system even when an exporter attaches them to a lower staff or puts them below, unless only an
     *  instrument below the top one writes them above its first staff (a piano's "Adagio" in a song, with nothing at
     *  that moment above the voice); a word that only contains one ("Gravement", "Etwas langsamer.") is placed like a
     *  tempo change. osmd-dart places them by the same rule. */
    private static ownStaffIndexOfTempoExpression(multiTempoExpression: MultiTempoExpression, topStaffIndex: number): number {
        const expression: AbstractTempoExpression = multiTempoExpression.EntriesList[0]?.Expression;
        if (!expression) {
            return undefined;
        }
        // undefined when the direction gives no placement (attribute or default-y)
        const ownStaffIndex: number = expression.placementStaffIndex;
        if (expression instanceof InstantaneousTempoExpression && expression.TempoType === TempoType.metronomeMark) {
            return undefined;
        }
        // the first staff of the part that wrote it
        let partTopIndex: number = MusicSheetCalculator.partTopStaffIndex(expression);
        if (partTopIndex === undefined && expression.StaffNumber === 1) {
            partTopIndex = ownStaffIndex;
        }
        if (expression instanceof InstantaneousTempoExpression && expression.TempoType === TempoType.inst &&
            InstantaneousTempoExpression.isWholeWordInstantaneousTempo(expression.Label)) {
            // also for a lower staff of the part (a piano's "Allegro non troppo" above its left hand, between the
            //   staves: Saint-Saëns Op.61 m465), as long as the part is not the top one
            if (ownStaffIndex !== undefined && partTopIndex !== undefined && partTopIndex > topStaffIndex &&
                expression.Placement !== PlacementEnum.Below &&
                !MusicSheetCalculator.hasTempoExpressionAboveAt(multiTempoExpression, partTopIndex)) {
                return ownStaffIndex;
            }
            // below its own staff, if a staff above has the same word as text ("Andante." with a period is not read as a tempo): above
            //   the system it stood over that word again (Telemann, Viola Concerto TWV 51:G9 III m1, IV m1: solo and basso)
            if (ownStaffIndex !== undefined && ownStaffIndex > topStaffIndex && expression.Placement === PlacementEnum.Below &&
                MusicSheetCalculator.hasTempoWordAsTextAboveAt(multiTempoExpression, ownStaffIndex)) {
                return ownStaffIndex;
            }
            // words that send the player back stay below the staff they are written under (Brahms, Cello Sonata Op.38 II m117
            //   "Allegretto D. C. sin' al Fine.", printed under the last staff)
            if (ownStaffIndex !== undefined && expression.Placement === PlacementEnum.Below &&
                InstantaneousTempoExpression.isJumpInstruction(expression.Label)) {
                return ownStaffIndex;
            }
            return undefined;
        }
        if (ownStaffIndex === undefined) {
            // a part below the top one giving a tempo of its own at a time another part gives a different one (see
            //   hasTempoExpressionAboveAt()): above its first staff
            if (partTopIndex !== undefined && partTopIndex > topStaffIndex && expression.Placement !== PlacementEnum.Below &&
                MusicSheetCalculator.otherPartGivesTempoAt(multiTempoExpression, partTopIndex) &&
                !MusicSheetCalculator.hasTempoExpressionAboveAt(multiTempoExpression, partTopIndex)) {
                return partTopIndex;
            }
            return undefined;
        }
        if (expression.StaffNumber > 1 || expression.Placement === PlacementEnum.Below || ownStaffIndex > topStaffIndex) {
            return ownStaffIndex;
        }
        return undefined;
    }

    /** Whether two metronome marks print the same: note equations by their notes rather than their playback tempo,
     *  other marks by beat unit and bpm. */
    protected isSameMetronomeMark(first: InstantaneousTempoExpression, second: InstantaneousTempoExpression): boolean {
        const firstIsEquation: boolean = !!(first.metronomeNoteGroupLeft && first.metronomeNoteGroupRight);
        const secondIsEquation: boolean = !!(second.metronomeNoteGroupLeft && second.metronomeNoteGroupRight);
        if (firstIsEquation || secondIsEquation) {
            return firstIsEquation && secondIsEquation && first.metronomeRelation === second.metronomeRelation &&
                this.isSameMetronomeNoteGroup(first.metronomeNoteGroupLeft, second.metronomeNoteGroupLeft) &&
                this.isSameMetronomeNoteGroup(first.metronomeNoteGroupRight, second.metronomeNoteGroupRight);
        }
        return first.TempoInBpm === second.TempoInBpm && first.beatUnit === second.beatUnit && first.dotCount === second.dotCount;
    }

    private isSameMetronomeNoteGroup(first: MetronomeNoteGroup, second: MetronomeNoteGroup): boolean {
        return first.notes.length === second.notes.length &&
            first.notes.every((note: MetronomeNote, index: number): boolean => note.type === second.notes[index].type &&
                note.dots === second.notes[index].dots && note.beam === second.notes[index].beam &&
                !!note.tied === !!second.notes[index].tied) &&
            first.tuplet?.actualNotes === second.tuplet?.actualNotes && first.tuplet?.normalNotes === second.tuplet?.normalNotes &&
            first.tuplet?.bracket === second.tuplet?.bracket && first.tuplet?.showNumber === second.tuplet?.showNumber;
    }

    protected createMetronomeMark(metronomeExpression: InstantaneousTempoExpression): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    protected layoutMetronomeMarks(): void {
        return;
    }

    /** The boxes (in units, relative to staffLine) of the metronome marks drawn above staffLine, which are not expression
     *  labels: the words moving onto a dashed line keep off them (moveWordsOntoExpressionDashes()). Implemented by
     *  VexFlowMusicSheetCalculator. Same as osmd-dart (metronomeMarkBoxes). */
    protected metronomeMarkBoxes(staffLine: StaffLine): {left: number, right: number, top: number, bottom: number}[] {
        return [];
    }

    protected graphicalMeasureCreatedCalculations(measure: GraphicalMeasure): void {
        return;
    }

    protected clearSystemsAndMeasures(): void {
        for (let idx: number = 0, len: number = this.graphicalMusicSheet.MusicPages.length; idx < len; ++idx) {
            const graphicalMusicPage: GraphicalMusicPage = this.graphicalMusicSheet.MusicPages[idx];
            for (let idx2: number = 0, len2: number = graphicalMusicPage.MusicSystems.length; idx2 < len2; ++idx2) {
                const musicSystem: MusicSystem = graphicalMusicPage.MusicSystems[idx2];
                for (let idx3: number = 0, len3: number = musicSystem.StaffLines.length; idx3 < len3; ++idx3) {
                    const staffLine: StaffLine = musicSystem.StaffLines[idx3];
                    if (!staffLine.ParentStaff.Visible) {
                        staffLine.Measures.length = 0;
                        // musicSystem.PositionAndShape.ChildElements = musicSystem.PositionAndShape.ChildElements.filter(
                        //     (child) => child !== staffLine.PositionAndShape
                        // );
                    }
                    // if (!staffLine) {
                    //     continue;
                    // }
                    // if (!staffLine.ParentStaff.Visible) {
                    //     musicSystem.StaffLines = musicSystem.StaffLines.slice(idx3);
                    //     musicSystem.PositionAndShape.ChildElements = musicSystem.PositionAndShape.ChildElements.filter(
                    //         (child) => child !== staffLine.PositionAndShape
                    //     );
                    //     musicSystem.PositionAndShape.calculateBoundingBox();
                    //     idx3--;
                    //     continue;
                    // }
                    for (let idx4: number = 0, len4: number = staffLine.Measures.length; idx4 < len4; ++idx4) {
                        const graphicalMeasure: GraphicalMeasure = staffLine.Measures[idx4];
                        if (graphicalMeasure.FirstInstructionStaffEntry) {
                            const index: number = graphicalMeasure.PositionAndShape.ChildElements.indexOf(
                                graphicalMeasure.FirstInstructionStaffEntry.PositionAndShape
                            );
                            if (index > -1) {
                                graphicalMeasure.PositionAndShape.ChildElements.splice(index, 1);
                            }
                            graphicalMeasure.FirstInstructionStaffEntry = undefined;
                            graphicalMeasure.beginInstructionsWidth = 0.0;
                        }
                        if (graphicalMeasure.LastInstructionStaffEntry) {
                            const index: number = graphicalMeasure.PositionAndShape.ChildElements.indexOf(
                                graphicalMeasure.LastInstructionStaffEntry.PositionAndShape
                            );
                            if (index > -1) {
                                graphicalMeasure.PositionAndShape.ChildElements.splice(index, 1);
                            }
                            graphicalMeasure.LastInstructionStaffEntry = undefined;
                            graphicalMeasure.endInstructionsWidth = 0.0;
                        }
                    }
                    staffLine.Measures = [];
                    staffLine.PositionAndShape.ChildElements = [];
                }
                musicSystem.StaffLines.length = 0;
                musicSystem.PositionAndShape.ChildElements = [];
            }
            graphicalMusicPage.MusicSystems = [];
            graphicalMusicPage.PositionAndShape.ChildElements = [];
        }
        this.graphicalMusicSheet.MusicPages = [];
    }

    protected handleVoiceEntry(voiceEntry: VoiceEntry, graphicalStaffEntry: GraphicalStaffEntry,
                               accidentalCalculator: AccidentalCalculator, openLyricWords: LyricWord[],
                               activeClef: ClefInstruction,
                               openTuplets: Tuplet[], openBeams: Beam[],
                               octaveShiftValue: OctaveEnum, staffIndex: number,
                               linkedNotes: Note[] = undefined,
                               sourceStaffEntry: SourceStaffEntry = undefined): OctaveEnum {
        // The MusicXML's stems up or down were set for the voices together, so they don't apply in a measure where a voice is left
        //   out of the layout as if it weren't there: e.g. a hymn's alto alone gets stems by pitch, not down as under the soprano.
        const stemDirectionXmlApplies: boolean =
            voiceEntry.StemDirectionXml !== StemDirectionType.Up && voiceEntry.StemDirectionXml !== StemDirectionType.Down ||
            !this.leftOutVoicePresentInMeasure(voiceEntry);
        // the parts of a chord on several staves share one stem (CrossStaffChord)
        const chordStem: StemDirectionType = CrossStaffChord.stemDirection(voiceEntry);
        if (chordStem !== undefined) {
            voiceEntry.WantedStemDirection = chordStem;
        } else if (voiceEntry.StemDirectionXml !== StemDirectionType.Undefined &&
            this.rules.SetWantedStemDirectionByXml &&
            voiceEntry.StemDirectionXml !== undefined &&
            stemDirectionXmlApplies) {
                // XML stems all one way in a cross-staff beam: centred anyway (CrossStaffBeamsCenterUniformXmlStems),
                //   but all up stays up (CrossStaffBeamsFollowUniformUpXmlStems: Bellini Sogno m110–117).
                const centered: StemDirectionType = this.rules.CrossStaffBeamsCenterUniformXmlStems ?
                    CrossStaffBeam.centerStemDirection(voiceEntry, true, this.rules.CrossStaffBeamsFollowUniformUpXmlStems) :
                    undefined;
                voiceEntry.WantedStemDirection = centered ?? voiceEntry.StemDirectionXml;
        } else {
            // Without an XML stem, a note beamed across the staves is stemmed towards the other staff: the beam lies
            //   between them (CrossStaffBeam).
            const centered: StemDirectionType = CrossStaffBeam.centerStemDirection(voiceEntry);
            if (centered !== undefined) {
                voiceEntry.WantedStemDirection = centered;
            } else {
                this.calculateStemDirectionFromVoices(voiceEntry);
                this.setGraceStemAwayFromSlur(voiceEntry);
            }
        }
        // if GraphicalStaffEntry has been created earlier (because of Tie), then the GraphicalNotesLists have also been created
        const gve: GraphicalVoiceEntry = graphicalStaffEntry.findOrCreateGraphicalVoiceEntry(voiceEntry);
        gve.octaveShiftValue = octaveShiftValue;
        // check for Tabs:
        const tabStaffEntry: GraphicalStaffEntry = graphicalStaffEntry.tabStaffEntry;
        let graphicalTabVoiceEntry: GraphicalVoiceEntry;
        if (tabStaffEntry) {
            graphicalTabVoiceEntry = tabStaffEntry.findOrCreateGraphicalVoiceEntry(voiceEntry);
        }

        for (let idx: number = 0, len: number = voiceEntry.Notes.length; idx < len; ++idx) {
            const note: Note = voiceEntry.Notes[idx];
            if (!note) {
                continue;
            }
            if (sourceStaffEntry !== undefined && sourceStaffEntry.Link !== undefined && linkedNotes !== undefined && linkedNotes.indexOf(note) > -1) {
                continue;
            }
            let graphicalNote: GraphicalNote;
            if (voiceEntry.IsGrace) {
                graphicalNote = this.rules.SymbolFactory.createGraceNote(note, gve, activeClef, this.rules, octaveShiftValue);
            } else {
                graphicalNote = this.rules.SymbolFactory.createNote(note, gve, activeClef, octaveShiftValue, this.rules, undefined);
                this.stafflineNoteCalculator.trackNote(graphicalNote);
            }
            if (note.Pitch) {
                this.checkNoteForAccidental(graphicalNote, accidentalCalculator, activeClef, octaveShiftValue);
            }
            this.resetYPositionForLeadSheet(graphicalNote.PositionAndShape);
            graphicalStaffEntry.addGraphicalNoteToListAtCorrectYPosition(gve, graphicalNote);
            graphicalNote.PositionAndShape.calculateBoundingBox();
            if (!this.leadSheet) {
                // Include the note in its beam if it's visible, or if its notehead is hidden but shared with a
                // visible unison note in another voice (print-object="no") - then its stem still has to join the
                // beam (emanating from the shared notehead) instead of becoming an orphan flagged note.
                // E.g. Beethoven Moonlight Sonata 1st mvt. m.37 (test_unison_notehead_moonlight_sonata_measure37).
                if (note.NoteBeam !== undefined && (note.isVisible() || note.sharesNoteheadWithVisibleUnisonNote())) {
                    if (!(note instanceof TabNote) || this.rules.TabBeamsRendered) {
                        this.handleBeam(graphicalNote, note.NoteBeam, openBeams);
                    }
                }
                // Same for its tuplet: hidden or not, the note is one of the tuplet's notes, so the tuplet number
                // (and bracket) has to span it. Leaving it out built the VF.Tuplet from the remaining notes and
                // centered the number over those, off the beam's center.
                // E.g. Debussy Arabesque no. 1 m.3 (test_unison_notehead_tuplet_arabesque_measure3).
                if (note.NoteTuplets.length > 0 && (note.isVisible() || note.sharesNoteheadWithVisibleUnisonNote())) {
                    // a note can be part of more than one tuplet (nested tuplets); add it to each of them
                    for (const noteTuplet of note.NoteTuplets) {
                        this.handleTuplet(graphicalNote, noteTuplet, openTuplets);
                    }
                }
            }

            // handle TabNotes:
            if (graphicalTabVoiceEntry) {
                // notes should be either TabNotes or RestNotes -> add all:
                const graphicalTabNote: GraphicalNote = this.rules.SymbolFactory.createNote(
                    note,
                    graphicalTabVoiceEntry,
                    activeClef,
                    octaveShiftValue,
                    this.rules,
                    undefined);
                tabStaffEntry.addGraphicalNoteToListAtCorrectYPosition(graphicalTabVoiceEntry, graphicalTabNote);
                graphicalTabNote.PositionAndShape.calculateBoundingBox();

                if (!this.leadSheet) {
                    for (const noteTuplet of note.NoteTuplets) {
                        this.handleTuplet(graphicalTabNote, noteTuplet, openTuplets);
                    }
                }
            }
        }
        if (voiceEntry.Articulations.length > 0) {
            this.handleVoiceEntryArticulations(voiceEntry.Articulations, voiceEntry, graphicalStaffEntry);
        }
        if (voiceEntry.TechnicalInstructions.length > 0) {
            this.handleVoiceEntryTechnicalInstructions(voiceEntry.TechnicalInstructions, voiceEntry, graphicalStaffEntry);
        }
        // The lyrics of a voice left out of the layout are drawn under the visible notes (see handleLyricsOfLeftOutVoices()), not
        //   here, where it's only laid out to carry e.g. a chord symbol (see voiceEntriesToLayOut()). A hidden voice laid out with
        //   EngravingRules.HiddenVoicesKeepLayout keeps them at its hidden notes, unless RenderLyricsOfHiddenVoices is false.
        if (voiceEntry.LyricsEntries.size() > 0 && !this.isLeftOutOfLayout(voiceEntry.ParentVoice) &&
            (this.rules.RenderLyricsOfHiddenVoices || !voiceEntry.ParentVoice.isHiddenInShownInstrument())) {
            this.handleVoiceEntryLyrics(voiceEntry, graphicalStaffEntry, openLyricWords);
        }
        if (voiceEntry.OrnamentContainer) {
            this.handleVoiceEntryOrnaments(voiceEntry.OrnamentContainer, voiceEntry, graphicalStaffEntry);
        }
        return octaveShiftValue;
    }

    protected resetYPositionForLeadSheet(psi: BoundingBox): void {
        if (this.leadSheet) {
            psi.RelativePosition = new PointF2D(psi.RelativePosition.x, 0.0);
        }
    }

    protected layoutVoiceEntries(graphicalStaffEntry: GraphicalStaffEntry, staffIndex: number): void {
        graphicalStaffEntry.PositionAndShape.RelativePosition = new PointF2D(0.0, 0.0);
        if (!this.leadSheet) {
            for (const gve of graphicalStaffEntry.graphicalVoiceEntries) {
                const graphicalNotes: GraphicalNote[] = gve.notes;
                if (graphicalNotes.length === 0) {
                    continue;
                }
                const voiceEntry: VoiceEntry = graphicalNotes[0].sourceNote.ParentVoiceEntry;
                const hasPitchedNote: boolean = graphicalNotes[0].sourceNote.Pitch !== undefined;
                this.layoutVoiceEntry(voiceEntry, graphicalNotes, graphicalStaffEntry, hasPitchedNote);
            }
        }
    }

    protected maxInstrNameLabelLength(): number {
        let maxLabelLength: number = 0.0;
        for (const instrument of this.graphicalMusicSheet.ParentMusicSheet.Instruments) {
            if (instrument.NameLabel?.print && instrument.Visible) {
                let renderedLabel: Label = instrument.NameLabel;
                if (!this.rules.RenderPartNames) {
                    renderedLabel = new Label("", renderedLabel.textAlignment, renderedLabel.font);
                }
                const graphicalLabel: GraphicalLabel = new GraphicalLabel(
                    renderedLabel, this.rules.InstrumentLabelTextHeight, TextAlignmentEnum.LeftCenter, this.rules);
                graphicalLabel.setLabelPositionAndShapeBorders();
                maxLabelLength = Math.max(maxLabelLength, graphicalLabel.PositionAndShape.MarginSize.width);
            }
        }
        if (!this.rules.RenderPartNames) {
            return 0;
        }
        return maxLabelLength;
    }

    /** Leading numbering of a subtitle ("5. ", "I. ", "No. 3 ", "12) "), removed before comparing. */
    private static readonly leadingNumbering: RegExp = /^(?:No\.?\s*\d+[.):]?|(?:\d+|[IVXLC]+)[.)])\s+/;
    /** What must end the title before a trailing subtitle for the subtitle to count as repeated. */
    private static readonly titleSeparatorEnd: RegExp = /[—–\-,.:;]$/;
    /** A subtitle that is only a number ("6", "7a", "IV."). */
    private static readonly numberingOnly: RegExp = /^(?:\d+[a-z]?|[IVXLC]+)\.?$/;

    /**
     * Whether the subtitle only repeats the title: the same text (spaces normalized), the title with
     * a leading number ("Almen se non poss’io" / "13. Almen se non poss’io"), or the end of the title
     * after a separator (— – - , . : ;), as in "… Op.14 — I. Allegro appassionato" / "Allegro appassionato".
     * A subtitle that is only a number repeats when the title has it after a separator ("— 6. ").
     * A title that ends with it only across a word space ("Concert Allegro" / "Allegro") keeps it.
     * Same rule as osmd-dart MusicSheetCalculator.subtitleRepeatsTitle.
     */
    public static subtitleRepeatsTitle(title: string, subtitle: string): boolean {
        const clean: (value: string) => string = (value: string): string => value.trim().replace(/\s+/g, " ");
        const t: string = clean(title);
        const sub: string = clean(subtitle);
        if (t.length === 0 || sub.length === 0) {
            return false;
        }
        if (MusicSheetCalculator.numberingOnly.test(sub)) {
            // "Mass in B minor, BWV 232 — 6. Gratias agimus tibi" / "6": the movement number of the title.
            const numberText: string = sub.endsWith(".") ? sub.substring(0, sub.length - 1) : sub;
            const escaped: string = numberText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            return new RegExp(`(?:^|[—–\\-,:;]\\s*)${escaped}[.)]\\s`).test(t);
        }
        const candidates: string[] = [sub, sub.replace(MusicSheetCalculator.leadingNumbering, "").trim()]
            .filter((candidate: string): boolean => candidate.length > 0);
        for (const candidate of candidates) {
            if (t === candidate) {
                return true;
            }
            if (t.length > candidate.length && t.endsWith(candidate)) {
                const before: string = t.substring(0, t.length - candidate.length).trimEnd();
                if (MusicSheetCalculator.titleSeparatorEnd.test(before)) {
                    return true;
                }
            }
        }
        return false;
    }

    protected calculateSheetLabelBoundingBoxes(): void {
        const musicSheet: MusicSheet = this.graphicalMusicSheet.ParentMusicSheet;
        const defaultColorTitle: string = this.rules.DefaultColorTitle; // can be undefined => black
        if (musicSheet.Title !== undefined && this.rules.RenderTitle) {
            const title: GraphicalLabel = new GraphicalLabel(musicSheet.Title, this.rules.SheetTitleHeight, TextAlignmentEnum.CenterBottom, this.rules);
            title.Label.IsCreditLabel = true;
            title.Label.colorDefault = defaultColorTitle;
            title.SVGClass = "osmd-title";
            this.graphicalMusicSheet.Title = title;
            title.setLabelPositionAndShapeBorders();
            const lines = title.TextLines.length;
            if (lines > 2 && this.rules.TitleTopDistance > 0) {
                // Keep the third and subsequent lines inside the first-page title area,
                // leaving space for the dedication or part name below.
                const available = this.rules.TitleTopDistance + this.rules.SheetTitleHeight + this.rules.TitleBottomDistance;
                const height = Math.min(this.rules.SheetTitleHeight, (available - 0.75) / lines);
                if (height > 0 && height < title.Label.fontHeight) {
                    title.Label.fontHeight = height;
                    title.setLabelPositionAndShapeBorders();
                }
            }
        } else if (!this.rules.RenderTitle) {
            this.graphicalMusicSheet.Title = undefined; // clear label if rendering it was disabled after last render
        }
        // A movement-title (or work-number) that only repeats the work-title adds nothing: many
        // single-movement exports fill both fields with the same string, and catalog copies put the
        // movement into the title ("Concerts royaux, Premier Concert — 5. Gigue" / "5. Gigue"), which
        // would print it twice. Draw the subtitle only when it adds to the drawn title.
        const subtitleRepeatsTitle: boolean = this.rules.RenderTitle && musicSheet.Title !== undefined
            && musicSheet.Subtitle !== undefined
            && MusicSheetCalculator.subtitleRepeatsTitle(musicSheet.Title.text ?? "", musicSheet.Subtitle.text ?? "");
        if (musicSheet.Subtitle !== undefined && this.rules.RenderSubtitle && !subtitleRepeatsTitle) {
            const subtitle: GraphicalLabel = new GraphicalLabel(
                musicSheet.Subtitle, this.rules.SheetSubtitleHeight, TextAlignmentEnum.CenterCenter, this.rules);
            subtitle.Label.IsCreditLabel = true;
            subtitle.Label.colorDefault = defaultColorTitle;
            subtitle.SVGClass = "osmd-subtitle";
            this.graphicalMusicSheet.Subtitle = subtitle;
            subtitle.setLabelPositionAndShapeBorders();
        } else if (!this.rules.RenderSubtitle || subtitleRepeatsTitle) {
            this.graphicalMusicSheet.Subtitle = undefined;
        }
        if (musicSheet.Composer !== undefined && this.rules.RenderComposer) {
            const composer: GraphicalLabel = new GraphicalLabel(
                musicSheet.Composer, this.rules.SheetComposerHeight, TextAlignmentEnum.RightCenter, this.rules);
            composer.Label.IsCreditLabel = true;
            composer.Label.colorDefault = defaultColorTitle;
            composer.SVGClass = "osmd-composer";
            this.graphicalMusicSheet.Composer = composer;
            composer.setLabelPositionAndShapeBorders();
        } else if (!this.rules.RenderComposer) {
            this.graphicalMusicSheet.Composer = undefined;
        }
        if (musicSheet.Lyricist !== undefined && this.rules.RenderLyricist) {
            const lyricist: GraphicalLabel = new GraphicalLabel(
                musicSheet.Lyricist, this.rules.SheetAuthorHeight, TextAlignmentEnum.LeftCenter, this.rules);
            lyricist.Label.IsCreditLabel = true;
            lyricist.Label.colorDefault = defaultColorTitle;
            lyricist.SVGClass = "osmd-lyricist";
            this.graphicalMusicSheet.Lyricist = lyricist;
            lyricist.setLabelPositionAndShapeBorders();
        } else if (!this.rules.RenderLyricist) {
            this.graphicalMusicSheet.Lyricist = undefined;
        }
        if (musicSheet.Copyright !== undefined && this.rules.RenderCopyright) {
            const copyright: GraphicalLabel = new GraphicalLabel(
                musicSheet.Copyright, this.rules.SheetCopyrightHeight, TextAlignmentEnum.CenterBottom, this.rules);
                copyright.Label.IsCreditLabel = true;
                copyright.Label.colorDefault = defaultColorTitle;
            copyright.SVGClass = "osmd-copyright";
            this.graphicalMusicSheet.Copyright = copyright;
            copyright.setLabelPositionAndShapeBorders();
        } else if (!this.rules.RenderCopyright) {
            this.graphicalMusicSheet.Copyright = undefined;
        }
        this.calculateFirstPageCreditWordLabels();
    }

    private calculateFirstPageCreditWordLabels(): void {
        this.graphicalMusicSheet.FirstPageCreditWords = [];
        if (!this.rules.ReadFirstPageCreditWords || !this.rules.RenderFirstPageCreditWords) {
            return;
        }
        const musicSheet: MusicSheet = this.graphicalMusicSheet.ParentMusicSheet;
        const availableWidth: number = musicSheet.pageWidth - this.rules.PageLeftMargin - this.rules.PageRightMargin;
        let nextY: number = this.rules.RenderTitle ?
            this.rules.TitleTopDistance + this.rules.SheetTitleHeight + this.rules.TitleBottomDistance + 2 :
            (this.rules.CompactMode ? this.rules.PageTopMarginNarrow : this.rules.PageTopMargin) + 1;
        const subtitle: GraphicalLabel = this.graphicalMusicSheet.Subtitle;
        if (subtitle && this.rules.RenderTitle && this.rules.RenderSubtitle) {
            nextY = Math.max(nextY, this.subtitleRelativeY(subtitle) + subtitle.PositionAndShape.BorderBottom +
                this.rules.TitleBottomDistance + 1);
        }
        for (const credit of musicSheet.FirstPageCreditWords) {
            const wrapped: Label = new Label(this.wrapFirstPageCreditWords(credit, availableWidth), credit.textAlignment,
                credit.font, credit.print);
            wrapped.fontFamily = credit.fontFamily;
            wrapped.fontStyle = credit.fontStyle;
            wrapped.language = credit.language;
            const label: GraphicalLabel = new GraphicalLabel(
                wrapped, this.rules.SheetSubtitleHeight, credit.textAlignment, this.rules);
            label.Label.IsCreditLabel = true;
            label.Label.colorDefault = this.rules.DefaultColorTitle;
            label.SVGClass = "osmd-credit";
            label.setLabelPositionAndShapeBorders();
            label.PositionAndShape.RelativePosition = new PointF2D(0, nextY);
            this.graphicalMusicSheet.FirstPageCreditWords.push(label);
            nextY += label.PositionAndShape.MarginSize.height + 1;
        }
    }

    private wrapFirstPageCreditWords(credit: Label, availableWidth: number): string {
        const fits: (text: string) => boolean = (text: string): boolean => this.rules.SheetSubtitleHeight *
            this.rules.TextMeasurer.computeTextWidthToHeightRatio(
                text, credit.font, credit.fontStyle, credit.fontFamily) <= availableWidth;
        const lines: string[] = [];
        for (const original of credit.text.split(/\r?\n/)) {
            let remaining: string[] = Array.from(original);
            while (remaining.length > 0 && !fits(remaining.join(""))) {
                let end: number = 1;
                while (end < remaining.length && fits(remaining.slice(0, end + 1).join(""))) {
                    end++;
                }
                const space: number = remaining.lastIndexOf(" ", end);
                const cut: number = space > 0 ? space : end;
                lines.push(remaining.slice(0, cut).join("").trimEnd());
                remaining = remaining.slice(cut);
                while (remaining[0] === " ") {
                    remaining.shift();
                }
            }
            lines.push(remaining.join(""));
        }
        return lines.join("\n");
    }

    protected checkMeasuresForWholeRestNotes(): void {
        for (let idx2: number = 0, len2: number = this.musicSystems.length; idx2 < len2; ++idx2) {
            const musicSystem: MusicSystem = this.musicSystems[idx2];
            for (let idx3: number = 0, len3: number = musicSystem.StaffLines.length; idx3 < len3; ++idx3) {
                const staffLine: StaffLine = musicSystem.StaffLines[idx3];
                for (let idx4: number = 0, len4: number = staffLine.Measures.length; idx4 < len4; ++idx4) {
                    const measure: GraphicalMeasure = staffLine.Measures[idx4];
                    if (measure.staffEntries.length === 1) {
                        const gse: GraphicalStaffEntry = measure.staffEntries[0];
                        if (gse.graphicalVoiceEntries.length > 0 && gse.graphicalVoiceEntries[0].notes.length === 1) {
                            const graphicalNote: GraphicalNote = gse.graphicalVoiceEntries[0].notes[0];
                            if (!graphicalNote.sourceNote.Pitch && (new Fraction(1, 2)).lt(graphicalNote.sourceNote.Length)) {
                                this.layoutMeasureWithWholeRest(graphicalNote, gse, measure);
                            }
                        }
                    }
                }
            }
        }
    }

    protected optimizeRestNotePlacement(graphicalStaffEntry: GraphicalStaffEntry, measure: GraphicalMeasure): void {
        if (graphicalStaffEntry.graphicalVoiceEntries.length === 0) {
            return;
        }
        const voice1Notes: GraphicalNote[] = graphicalStaffEntry.graphicalVoiceEntries[0].notes;
        if (voice1Notes.length === 0) {
            return;
        }
        const voice1Note1: GraphicalNote = voice1Notes[0];
        const voice1Note1IsRest: boolean = voice1Note1.sourceNote.isRest();
        if (graphicalStaffEntry.graphicalVoiceEntries.length === 2) {
            let voice2Note1IsRest: boolean = false;
            const voice2Notes: GraphicalNote[] = graphicalStaffEntry.graphicalVoiceEntries[1].notes;
            if (voice2Notes.length > 0) {
                const voice2Note1: GraphicalNote = voice2Notes[0];
                voice2Note1IsRest = voice2Note1.sourceNote.isRest();
            }
            if (voice1Note1IsRest && voice2Note1IsRest) {
                this.calculateTwoRestNotesPlacementWithCollisionDetection(graphicalStaffEntry);
            } else if (voice1Note1IsRest || voice2Note1IsRest) {
                this.calculateRestNotePlacementWithCollisionDetectionFromGraphicalNote(graphicalStaffEntry);
            }
        } else if (voice1Note1IsRest && graphicalStaffEntry !== measure.staffEntries[0] &&
            graphicalStaffEntry !== measure.staffEntries[measure.staffEntries.length - 1]) {
            const staffEntryIndex: number = measure.staffEntries.indexOf(graphicalStaffEntry);
            const previousStaffEntry: GraphicalStaffEntry = measure.staffEntries[staffEntryIndex - 1];
            const nextStaffEntry: GraphicalStaffEntry = measure.staffEntries[staffEntryIndex + 1];
            if (previousStaffEntry.graphicalVoiceEntries.length === 1) {
                const previousNote: GraphicalNote = previousStaffEntry.graphicalVoiceEntries[0].notes[0];
                if (previousNote.sourceNote.NoteBeam !== undefined && nextStaffEntry.graphicalVoiceEntries.length === 1) {
                    const nextNote: GraphicalNote = nextStaffEntry.graphicalVoiceEntries[0].notes[0];
                    if (nextNote.sourceNote.NoteBeam !== undefined && previousNote.sourceNote.NoteBeam === nextNote.sourceNote.NoteBeam) {
                        this.calculateRestNotePlacementWithinGraphicalBeam(
                            graphicalStaffEntry, voice1Note1, previousNote,
                            nextStaffEntry, nextNote
                        );
                        graphicalStaffEntry.PositionAndShape.calculateBoundingBox();
                    }
                }
            }
        }
    }

    protected getRelativePositionInStaffLineFromTimestamp(
        timestamp: Fraction, verticalIndex: number, staffLine: StaffLine,
        multiStaffInstrument: boolean, firstVisibleMeasureRelativeX: number = 0.0,
        useLeftStaffEntryBorder: boolean = false
    ): PointF2D {
        let relative: PointF2D = new PointF2D();
        let leftStaffEntry: GraphicalStaffEntry = undefined;
        let rightStaffEntry: GraphicalStaffEntry = undefined;
        const numEntries: number = this.graphicalMusicSheet.VerticalGraphicalStaffEntryContainers.length;
        const index: number = this.graphicalMusicSheet.GetInterpolatedIndexInVerticalContainers(timestamp);
        const leftIndex: number = Math.min(Math.floor(index), numEntries - 1);
        const rightIndex: number = Math.min(Math.ceil(index), numEntries - 1);
        if (leftIndex < 0 || verticalIndex < 0) {
            return relative;
        }
        leftStaffEntry = this.getFirstLeftNotNullStaffEntryFromContainer(leftIndex, verticalIndex, multiStaffInstrument);
        rightStaffEntry = this.getFirstRightNotNullStaffEntryFromContainer(rightIndex, verticalIndex, multiStaffInstrument);
        // A time after the staff's last staff entry of the piece, in that entry's measure, (another staff has an entry there)
        //   has no entry on the right: it lies inside the staff's last note, as below. It was given no x (0), and the dynamic
        //   there was drawn at the start of the system (Bowen, Viola Sonata No. 2 I, viola m437: the pp at the third beat of the
        //   last dotted half, the piano's rest there). Same as osmd-dart.
        if (leftStaffEntry && !rightStaffEntry && leftStaffEntry.parentMeasure.parentSourceMeasure &&
            timestamp.lt(Fraction.plus(leftStaffEntry.parentMeasure.parentSourceMeasure.AbsoluteTimestamp,
                                       leftStaffEntry.parentMeasure.parentSourceMeasure.Duration))) {
            rightStaffEntry = leftStaffEntry;
        }
        if (leftStaffEntry && rightStaffEntry) {
            let measureRelativeX: number = leftStaffEntry.parentMeasure.PositionAndShape.RelativePosition.x;
            if (firstVisibleMeasureRelativeX > 0) {
                measureRelativeX = firstVisibleMeasureRelativeX;
            }
            let leftX: number = leftStaffEntry.PositionAndShape.RelativePosition.x + measureRelativeX;
            let rightX: number = rightStaffEntry.PositionAndShape.RelativePosition.x + rightStaffEntry.parentMeasure.PositionAndShape.RelativePosition.x;
            const endAfterRightStaffEntry: boolean = timestamp.RealValue > rightStaffEntry.getAbsoluteTimestamp().RealValue;
            // endAfterRightStaffEntry is an unfortunate case where the timestamp isn't correct for the last note in the piece,
            //   see test_wedge_diminuendo_duplicated.musicxml
            // A time inside the last note of the piece (no staff entry after it to interpolate to) lies between that note and the
            //   end of its measure: it was the note's x, so a swell "<>" over the last note, its stop and the diminuendo's start
            //   between the note and the barline, was drawn as two wedges from the note's x over each other (Parisotti, D.
            //   Scarlatti Consolati e spera Canto m94). The end of the measure itself keeps the workaround above. Same as osmd-dart.
            const leftMeasure: GraphicalMeasure = leftStaffEntry.parentMeasure;
            const leftMeasureEnd: Fraction = leftMeasure.parentSourceMeasure ?
                Fraction.plus(leftMeasure.parentSourceMeasure.AbsoluteTimestamp, leftMeasure.parentSourceMeasure.Duration) : undefined;
            const insideLastNote: boolean = leftStaffEntry === rightStaffEntry && endAfterRightStaffEntry && firstVisibleMeasureRelativeX <= 0 &&
                leftMeasureEnd !== undefined && timestamp.lt(leftMeasureEnd);
            if (insideLastNote) {
                const leftTimestamp: Fraction = leftStaffEntry.getAbsoluteTimestamp();
                const measureEndX: number = leftMeasure.PositionAndShape.RelativePosition.x + leftMeasure.PositionAndShape.BorderRight;
                const quotient: number = Fraction.minus(timestamp, leftTimestamp).RealValue / Fraction.minus(leftMeasureEnd, leftTimestamp).RealValue;
                return new PointF2D(leftX + (measureEndX - leftX) * quotient, 0.0);
            }
            if (firstVisibleMeasureRelativeX > 0) {
                rightX = rightStaffEntry.PositionAndShape.RelativePosition.x + measureRelativeX;
            } else if (useLeftStaffEntryBorder &&
                (leftStaffEntry.getAbsoluteTimestamp().RealValue === timestamp.RealValue || endAfterRightStaffEntry)
            ) {
                leftX = leftStaffEntry.PositionAndShape.RelativePosition.x + leftStaffEntry.ExpressionBorderLeft + measureRelativeX;
                rightX = leftX;
            }
            let timestampQuotient: number = 0.0;
            if (leftStaffEntry !== rightStaffEntry) {
                const leftTimestamp: Fraction = leftStaffEntry.getAbsoluteTimestamp();
                const rightTimestamp: Fraction = rightStaffEntry.getAbsoluteTimestamp();
                const leftDifference: Fraction = Fraction.minus(timestamp, leftTimestamp);
                timestampQuotient = leftDifference.RealValue / Fraction.minus(rightTimestamp, leftTimestamp).RealValue;
            }
            if (leftStaffEntry.parentMeasure.ParentStaffLine !== rightStaffEntry.parentMeasure.ParentStaffLine) {
                if (leftStaffEntry.parentMeasure.ParentStaffLine === staffLine) {
                    rightX = staffLine.PositionAndShape.Size.width;
                } else {
                    leftX = staffLine.PositionAndShape.RelativePosition.x;
                }
            }
            let x: number = leftX + (rightX - leftX) * timestampQuotient;
            // (also a tempo word's, given with its measure's x, to which the next measure's first note was added as well: "lento" on
            //   the last eighth of a half note was drawn at the start of its measure: Lalo, Cello Concerto I, cello m37)
            const inOwnMeasure: boolean = firstVisibleMeasureRelativeX > 0 &&
                leftMeasure.PositionAndShape.RelativePosition.x === firstVisibleMeasureRelativeX;
            // A time inside the last note of a measure stays in that measure: towards the next measure's first note it went over the
            //   barline when that measure has a clef, key or few notes (Bruch, Kol Nidrei, Violoncello m58: the p at the fourth
            //   beat of a whole note; Popper, Hungarian Rhapsody, Piano m41: a crescendo from the second beat of a half note).
            //   Also before a measure that begins with a time, key or clef, whose room it had a part of (Romberg, Softly, As in a
            //   Morning Sunrise, Voice m20: a diminuendo from the second beat of a half note, before a new time signature, was as
            //   short as an accent). Same as osmd-dart.
            if ((firstVisibleMeasureRelativeX <= 0 || inOwnMeasure) && timestampQuotient > 0 && leftMeasureEnd !== undefined && timestamp.lt(leftMeasureEnd) &&
                rightStaffEntry.parentMeasure !== leftMeasure && leftMeasure.ParentStaffLine === staffLine) {
                const leftTime: Fraction = leftStaffEntry.getAbsoluteTimestamp();
                const barlineX: number = leftMeasure.PositionAndShape.RelativePosition.x + leftMeasure.PositionAndShape.BorderRight;
                const beforeInstructions: boolean = rightStaffEntry.parentMeasure.parentSourceMeasure
                    ?.FirstInstructionsStaffEntries[leftMeasure.ParentStaff.idInMusicSheet]?.Instructions.length > 0;
                if ((beforeInstructions || inOwnMeasure || x > barlineX - this.rules.WedgeHorizontalMargin) && barlineX > leftX) {
                    x = leftX + (barlineX - leftX) * Fraction.minus(timestamp, leftTime).RealValue /
                        Fraction.minus(leftMeasureEnd, leftTime).RealValue;
                }
            }
            relative = new PointF2D(x, 0.0);
        }
        return relative;
    }

    /** Whether the staff entry at or before the timestamp (where getRelativePositionInStaffLineFromTimestamp() takes the x from)
     *  lies in another music system than the staff line: its x is then one in that system. */
    protected staffEntryAtTimestampInOtherSystem(
        timestamp: Fraction, verticalIndex: number, staffLine: StaffLine, multiStaffInstrument: boolean
    ): boolean {
        const numEntries: number = this.graphicalMusicSheet.VerticalGraphicalStaffEntryContainers.length;
        const index: number = this.graphicalMusicSheet.GetInterpolatedIndexInVerticalContainers(timestamp);
        const leftIndex: number = Math.min(Math.floor(index), numEntries - 1);
        if (!staffLine || leftIndex < 0 || verticalIndex < 0) {
            return false;
        }
        const leftStaffEntry: GraphicalStaffEntry = this.getFirstLeftNotNullStaffEntryFromContainer(leftIndex, verticalIndex, multiStaffInstrument);
        const system: MusicSystem = leftStaffEntry?.parentMeasure?.ParentStaffLine?.ParentMusicSystem;
        return system !== undefined && system !== staffLine.ParentMusicSystem;
    }

    protected getRelativeXPositionFromTimestamp(timestamp: Fraction): number {
        const numEntries: number = this.graphicalMusicSheet.VerticalGraphicalStaffEntryContainers.length;
        const index: number = this.graphicalMusicSheet.GetInterpolatedIndexInVerticalContainers(timestamp);
        const discreteIndex: number = Math.max(0, Math.min(Math.round(index), numEntries - 1));
        const gse: GraphicalStaffEntry = this.graphicalMusicSheet.VerticalGraphicalStaffEntryContainers[discreteIndex].getFirstNonNullStaffEntry();
        const posX: number = gse.PositionAndShape.RelativePosition.x + gse.parentMeasure.PositionAndShape.RelativePosition.x;
        return posX;
    }

    protected calculatePageLabels(page: GraphicalMusicPage): void {
        // The PositionAndShape child elements of page need to be manually connected to the lyricist, composer, subtitle, etc.
        // because the page is only available now

        // For RenderSingleHorizontalStaffline we temporarily shrink pageWidth to the content width below, so the
        // page labels center over the actual content rather than over the ~32767 (SheetMaximumWidth) layout
        // width. Capture the layout width up front and restore it at the end of this method: pageWidth is the
        // MusicSystemBuilder's line-break threshold, so leaving it shrunk would make the NEXT calculate() wrongly
        // break the single horizontal staffline into multiple systems -- i.e. reCalculate() must stay idempotent.
        const layoutPageWidth: number = this.graphicalMusicSheet.ParentMusicSheet.pageWidth;

        // fix width of SVG, sheet and horizontal scroll bar being too long (~32767 = SheetMaximumWidth) for single line scores
        if (this.rules.RenderSingleHorizontalStaffline) {
            //page.PositionAndShape.BorderRight = page.PositionAndShape.Size.width + this.rules.PageRightMargin;
            page.PositionAndShape.calculateBoundingBox([GraphicalMeasure]); // ignore measures, whose bounding boxes somehow get messed up otherwise
            // note: the class, not its name: minified builds change class names, and give other classes the same name,
            //   e.g. GraphicalNote, GraphicalLabel, so their bounding boxes were ignored too
            // note: calculateBoundingBox by default changes measure.PositionAndShape.Size.width for some reason,
            //   inaccurate for RenderSingleHorizontalStaffline, e.g. the cursor type 3 that highlights the whole measure will get wrong width
            //   correct width was set previously via MusicSystemBuilder.setMeasureWidth().

            // limit SVG and scroll bar width so it's not ~32767 (SheetMaximumWidth):
            this.graphicalMusicSheet.ParentMusicSheet.pageWidth = page.PositionAndShape.Size.width;
            // page.PositionAndShape.BorderRight = page.PositionAndShape.Size.width; // doesn't seem to affect anything
        }

        let firstSystemAbsoluteTopMargin: number = 10;
        let lastSystemAbsoluteBottomMargin: number = -1;
        if (page.MusicSystems.length > 0) {
            const firstMusicSystem: MusicSystem = page.MusicSystems[0];
            firstSystemAbsoluteTopMargin = firstMusicSystem.PositionAndShape.RelativePosition.y + firstMusicSystem.PositionAndShape.BorderTop;
            const lastMusicSystem: MusicSystem = page.MusicSystems[page.MusicSystems.length - 1];
            lastSystemAbsoluteBottomMargin = lastMusicSystem.PositionAndShape.RelativePosition.y + lastMusicSystem.PositionAndShape.BorderBottom;
        }
        //const firstStaffLine: StaffLine = this.graphicalMusicSheet.MusicPages[0].MusicSystems[0].StaffLines[0];
        const title: GraphicalLabel = this.graphicalMusicSheet.Title;
        if (title && this.rules.RenderTitle) {
            title.PositionAndShape.Parent = page.PositionAndShape;
            //title.PositionAndShape.Parent = firstStaffLine.PositionAndShape;
            const relative: PointF2D = new PointF2D();
            relative.x = this.graphicalMusicSheet.ParentMusicSheet.pageWidth / 2;
            if (this.rules.RenderSingleHorizontalStaffline) {
                relative.x = Math.max(relative.x, title.PositionAndShape.Size.width);
            }
            //relative.x = firstStaffLine.PositionAndShape.RelativePosition.x + firstStaffLine.PositionAndShape.Size.width / 2; // half of first staffline width
            relative.y = this.rules.TitleTopDistance + this.rules.SheetTitleHeight;
            // CenterBottom anchors the entire label, not its first line.
            if (title.TextLines?.length > 1) {
                relative.y = Math.max(relative.y, -title.PositionAndShape.BorderTop + 1.25);
            }
            title.PositionAndShape.RelativePosition = relative;
            page.Labels.push(title);
        }
        if (this.graphicalMusicSheet.Subtitle && this.rules.RenderTitle && this.rules.RenderSubtitle) {
            const subtitle: GraphicalLabel = this.graphicalMusicSheet.Subtitle;
            // subtitle.PositionAndShape.Parent = firstStaffLine.PositionAndShape;
            subtitle.PositionAndShape.Parent = page.PositionAndShape;
            const relative: PointF2D = new PointF2D();
            relative.x = this.graphicalMusicSheet.ParentMusicSheet.pageWidth / 2;
            if (this.rules.RenderSingleHorizontalStaffline) {
                relative.x = title.PositionAndShape.RelativePosition.x; //Math.max(relative.x, title.PositionAndShape.Size.width);
            }
            //relative.x = firstStaffLine.PositionAndShape.RelativePosition.x + firstStaffLine.PositionAndShape.Size.width / 2; // half of first staffline width
            relative.y = this.subtitleRelativeY(subtitle);
            subtitle.PositionAndShape.RelativePosition = relative;
            page.Labels.push(subtitle);
        }
        for (const credit of this.graphicalMusicSheet.FirstPageCreditWords) {
            credit.PositionAndShape.Parent = page.PositionAndShape;
            const alignment: TextAlignmentEnum = credit.Label.textAlignment;
            let x: number = alignment === TextAlignmentEnum.RightTop ?
                this.graphicalMusicSheet.ParentMusicSheet.pageWidth - this.rules.PageRightMargin :
                alignment === TextAlignmentEnum.CenterTop ?
                    this.graphicalMusicSheet.ParentMusicSheet.pageWidth / 2 : this.rules.PageLeftMargin;
            if (this.rules.RenderSingleHorizontalStaffline) {
                x = Math.max(x, this.rules.PageLeftMargin - credit.PositionAndShape.BorderLeft);
            }
            credit.PositionAndShape.RelativePosition = new PointF2D(x, credit.PositionAndShape.RelativePosition.y);
            page.Labels.push(credit);
        }
        // Get the first system, first staffline skybottomcalculator
        // const topStaffline: StaffLine = page.MusicSystems[0].StaffLines[0];
        // const skyBottomLineCalculator: SkyBottomLineCalculator = topStaffline.SkyBottomLineCalculator;
        //   we don't need a skybottomcalculator currently, labels are put above system skyline anyways.
        const composer: GraphicalLabel = this.graphicalMusicSheet.Composer;
        let composerRelativeY: number;
        if (composer && this.rules.RenderComposer) {
            composer.PositionAndShape.Parent = page.PositionAndShape; // if using pageWidth. (which can currently be too wide) TODO fix pageWidth (#578)
            //composer.PositionAndShape.Parent = topStaffline.PositionAndShape; // if using firstStaffLine...width.
            //      y-collision problems, harder to y-align with lyrics
            composer.setLabelPositionAndShapeBorders();
            const relative: PointF2D = new PointF2D();
            //const firstStaffLineEndX: number = this.rules.PageLeftMargin + this.rules.SystemLeftMargin + this.rules.left
            //    firstStaffLine.PositionAndShape.RelativePosition.x + firstStaffLine.PositionAndShape.Size.width;
            //relative.x = Math.min(this.graphicalMusicSheet.ParentMusicSheet.pageWidth - this.rules.PageRightMargin,
            //  firstStaffLineEndX); // awkward with 2-bar score
            relative.x = this.graphicalMusicSheet.ParentMusicSheet.pageWidth - this.rules.PageRightMargin;
            // if (this.rules.RenderSingleHorizontalStaffline) {
            //     relative.x = page.PositionAndShape.BorderMarginLeft + title.PositionAndShape.Size.width * 2;
            // }
            //relative.x = firstStaffLine.PositionAndShape.Size.width;
            //when this is less, goes higher.
            //So 0 is top of the sheet, 22 or so is touching the music system margin

            relative.y = firstSystemAbsoluteTopMargin;
            //relative.y = - this.rules.SystemComposerDistance;
            //relative.y = -firstStaffLine.PositionAndShape.Size.height;
            // TODO only add measure label height if rendering labels and composer measure has label
            // TODO y-align with lyricist? which is harder if they have different bbox parents (page and firstStaffLine).
            // when the pageWidth gets fixed, we could use page as parent again.

            //Sufficient for now to just use the longest composer entry instead of bottom.
            //Otherwise we need to construct a 'bottom line' for the text block
            // const endX: number = topStaffline.PositionAndShape.BorderMarginRight;
            // const startX: number = endX - composer.PositionAndShape.Size.width;
            // const currentMin: number = skyBottomLineCalculator.getSkyLineMinInRange(startX, endX);

            relative.y -= this.rules.SystemComposerDistance;
            const lines: number = composer.TextLines?.length;
            if (lines > 1) { //Don't want to affect existing behavior. but this doesn't check bboxes for clip
                relative.y -= composer.PositionAndShape.BorderBottom * (lines - 1) / (lines);
            }
            //const newSkylineY: number = currentMin; // don't add composer label height to skyline
            //- firstSystemAbsoluteTopMargin - this.rules.SystemComposerDistance - composer.PositionAndShape.MarginSize.height;
            //skyBottomLineCalculator.updateSkyLineInRange(startX, endX, newSkylineY); // this can fix skyline for generateImages for some reason
            composerRelativeY = relative.y; // for lyricist label

            composer.PositionAndShape.RelativePosition = relative;
            page.Labels.push(composer);
        }
        const lyricist: GraphicalLabel = this.graphicalMusicSheet.Lyricist;
        if (lyricist && this.rules.RenderLyricist) {
            lyricist.PositionAndShape.Parent = page.PositionAndShape;
            lyricist.setLabelPositionAndShapeBorders();
            const relative: PointF2D = new PointF2D();
            relative.x = this.rules.PageLeftMargin;
            relative.y = firstSystemAbsoluteTopMargin;
            // const startX: number = topStaffline.PositionAndShape.BorderMarginLeft - relative.x;
            // const endX: number = startX + lyricist.PositionAndShape.Size.width;
            // const currentMin: number = skyBottomLineCalculator.getSkyLineMinInRange(startX, endX);

            relative.y -= this.rules.SystemLyricistDistance;
            relative.y += lyricist.PositionAndShape.BorderBottom;
            relative.y = Math.min(relative.y, composerRelativeY ?? Number.MAX_SAFE_INTEGER);
            // same height as composer label (at least not lower). ?? prevents undefined -> Math.min returns NaN

            //skyBottomLineCalculator.updateSkyLineInRange(startX, endX, currentMin - lyricist.PositionAndShape.MarginSize.height);
            //relative.y = Math.max(relative.y, composer.PositionAndShape.RelativePosition.y);
            lyricist.PositionAndShape.RelativePosition = relative;
            page.Labels.push(lyricist);
        }
        lastSystemAbsoluteBottomMargin += this.keepCreditLabelsClearOfFirstSystemSymbols(page, [composer, lyricist]);
        const copyright: GraphicalLabel = this.graphicalMusicSheet.Copyright;
        if (copyright && this.rules.RenderCopyright) {
            copyright.PositionAndShape.Parent = page.PositionAndShape;
            copyright.setLabelPositionAndShapeBorders();
            const relative: PointF2D = new PointF2D();
            relative.x = page.PositionAndShape.Size.width / 2;
            relative.y = lastSystemAbsoluteBottomMargin + this.rules.SheetCopyrightMargin;
            relative.y -= copyright.PositionAndShape.BorderTop;
            copyright.PositionAndShape.RelativePosition = relative;
            copyright.AnchoredToPageBottom = true; // below the last system: drawn only once the layout is complete (#1710)
            page.Labels.push(copyright);
        }
        // we need to do this again to not cut off the title for short scores:
        //   (and fix SVG and horizontal scroll bar width)
        if (this.rules.RenderSingleHorizontalStaffline) {
            //page.PositionAndShape.BorderRight = page.PositionAndShape.Size.width + this.rules.PageRightMargin;
            page.PositionAndShape.calculateBoundingBox([GraphicalMeasure]); // ignore measures, whose bounding boxes somehow get messed up otherwise
            // note: calculateBoundingBox by default changes measure.PositionAndShape.Size.width for some reason,
            //   inaccurate for RenderSingleHorizontalStaffline, e.g. the cursor type 3 that highlights the whole measure will get wrong width
            //   correct width was set previously via MusicSystemBuilder.setMeasureWidth().

            // limit SVG and scroll bar width so it's not ~32767 (SheetMaximumWidth):
            this.graphicalMusicSheet.ParentMusicSheet.pageWidth = page.PositionAndShape.Size.width;
            // page.PositionAndShape.BorderRight = page.PositionAndShape.Size.width; // doesn't seem to affect anything

            // Restore the layout (line-break) width so a subsequent reCalculate() lays the single staffline out
            // the same way (idempotent). The label positions computed above keep their content-centered values;
            // nothing after calculate() reads pageWidth (the backend sizes from page.Size.width).
            this.graphicalMusicSheet.ParentMusicSheet.pageWidth = layoutPageWidth;
        }
    }

    /**
     * The composer and lyricist labels are placed above the first system's skyline, but symbols above the staff that reserve
     * no skyline (a segno in its default place, see VexFlowMusicSheetCalculator.placeWordRepetitionInSkyline()) were not
     * considered: the lyricist label "Aus dem Schenkenbuch ... von W. von Goethe." was drawn over the segno of m2 (Schumann,
     * Myrthen 5). A label with such a symbol under it is moved up to keep the distance it keeps from the system (1 unit) from
     * the symbol, but not above the title and subtitle (half a unit below them). The other label (composer or lyricist) stays.
     * So is one that reaches into what the skyline holds under it: a lyricist label of three lines, centred at the height of a
     * composer label of one, reached down onto the clef and the tempo (Mack and Johnson, Charleston, voice). Same as osmd-dart.
     */
    protected keepCreditLabelsClearOfFirstSystemSymbols(page: GraphicalMusicPage, labels: GraphicalLabel[]): number {
        if (page.MusicSystems.length === 0) {
            return 0;
        }
        const distance: number = 1;
        let systemsShift: number = 0;
        for (const label of labels) {
            if (!label || !page.Labels.includes(label)) {
                continue;
            }
            const box: BoundingBox = label.PositionAndShape;
            const left: number = box.RelativePosition.x + box.BorderLeft;
            const right: number = box.RelativePosition.x + box.BorderRight;
            let top: number = this.firstSystemUnreservedSymbolsTop(page, left, right);
            const skyTop: number = this.firstSystemSkyTop(page, left, right);
            if (skyTop < box.RelativePosition.y + box.BorderBottom) {
                top = Math.min(top ?? Infinity, skyTop);
            }
            if (top === undefined) {
                continue;
            }
            // the labels placed before these above this one: the title and subtitle (and credit words)
            let titlesBottom: number = undefined;
            for (const title of page.Labels) {
                const bottom: number = title.PositionAndShape.RelativePosition.y + title.PositionAndShape.BorderBottom;
                if (labels.includes(title) || bottom > box.RelativePosition.y + box.BorderTop) {
                    continue;
                }
                titlesBottom = titlesBottom === undefined ? bottom : Math.max(titlesBottom, bottom);
            }
            let y: number = Math.min(box.RelativePosition.y, top - distance - box.BorderBottom);
            if (titlesBottom !== undefined) {
                y = Math.max(y, Math.min(box.RelativePosition.y, titlesBottom + 0.5 - box.BorderTop));
            }
            box.RelativePosition = new PointF2D(box.RelativePosition.x, y);
            systemsShift = Math.max(systemsShift, y + box.BorderBottom + distance - top);
        }
        if (systemsShift > 0) {
            // no room under the title and subtitle: the systems of the page move down
            for (const system of page.MusicSystems) {
                const position: PointF2D = system.PositionAndShape.RelativePosition;
                system.PositionAndShape.RelativePosition = new PointF2D(position.x, position.y + systemsShift);
            }
        }
        return systemsShift;
    }

    /** The skyline (page y) of the first system between left and right (page x). */
    private firstSystemSkyTop(page: GraphicalMusicPage, left: number, right: number): number {
        const system: MusicSystem = page.MusicSystems[0];
        const staffLine: StaffLine = system.StaffLines[0];
        if (!staffLine) {
            return Infinity;
        }
        const x: number = system.PositionAndShape.RelativePosition.x + staffLine.PositionAndShape.RelativePosition.x;
        const y: number = system.PositionAndShape.RelativePosition.y + staffLine.PositionAndShape.RelativePosition.y;
        const from: number = Math.max(0, left - x);
        const to: number = Math.min(right - x, staffLine.PositionAndShape.Size.width);
        return to > from ? y + staffLine.SkyBottomLineCalculator.getSkyLineMinInRange(from, to) : Infinity;
    }

    /** The top (page y) of the symbols above the first system that reserve no skyline between left and right (page x),
     *  undefined if there are none. See keepCreditLabelsClearOfFirstSystemSymbols(). */
    protected firstSystemUnreservedSymbolsTop(page: GraphicalMusicPage, left: number, right: number): number {
        return undefined;
    }

    /** Subtitle position shared by drawing and first-page credit clearance. */
    private subtitleRelativeY(subtitle: GraphicalLabel): number {
        let y: number = this.rules.TitleTopDistance + this.rules.SheetTitleHeight +
            this.rules.SheetMinimumDistanceBetweenTitleAndSubtitle;
        const title: GraphicalLabel = this.graphicalMusicSheet.Title;
        if (title?.TextLines?.length > 1) {
            // The next label must clear the last title line, including descenders.
            y = Math.max(y, -title.PositionAndShape.BorderTop + 2.75);
        }
        const lines: number = subtitle.TextLines?.length;
        if (lines > 1) {
            y += subtitle.PositionAndShape.BorderBottom * (lines - 1) / lines;
        }
        return y;
    }

    protected createGraphicalTies(): void {
        // Start from the tie directions given in the MusicXML: setTieDirections() keeps a direction it set like one given,
        //   so the next calculation kept it, also when what it depends on had changed, e.g. the stem side after a transposition
        //   or a change of SetWantedStemDirectionByXml, or a voice drawn with RenderHiddenNotes that no longer is.
        for (const sourceMeasure of this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures) {
            for (const container of sourceMeasure.VerticalSourceStaffEntryContainers) {
                for (const staffEntry of container.StaffEntries) {
                    for (const voiceEntry of staffEntry?.VoiceEntries ?? []) {
                        for (const note of voiceEntry.Notes) {
                            for (const tie of note.NoteTies) {
                                tie.TieDirection = tie.TieDirectionXml;
                            }
                        }
                    }
                }
            }
        }
        for (let measureIndex: number = 0; measureIndex < this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures.length; measureIndex++) {
            const sourceMeasure: SourceMeasure = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures[measureIndex];
            for (let staffIndex: number = 0; staffIndex < sourceMeasure.CompleteNumberOfStaves; staffIndex++) {
                for (let j: number = 0; j < sourceMeasure.VerticalSourceStaffEntryContainers.length; j++) {
                    const sourceStaffEntry: SourceStaffEntry = sourceMeasure.VerticalSourceStaffEntryContainers[j].StaffEntries[staffIndex];
                    if (sourceStaffEntry) {
                        const startStaffEntry: GraphicalStaffEntry = this.graphicalMusicSheet.findGraphicalStaffEntryFromMeasureList(
                            staffIndex, measureIndex, sourceStaffEntry
                        );
                        if (startStaffEntry) {
                            startStaffEntry.GraphicalTies.length = 0; // don't duplicate ties when calling render() again
                            startStaffEntry.ties.length = 0;
                        }

                        for (let idx: number = 0, len: number = sourceStaffEntry.VoiceEntries.length; idx < len; ++idx) {
                            const voiceEntry: VoiceEntry = sourceStaffEntry.VoiceEntries[idx];
                            for (let idx2: number = 0, len2: number = voiceEntry.Notes.length; idx2 < len2; ++idx2) {
                                const note: Note = voiceEntry.Notes[idx2];
                                for (const tie of note.NoteTies) {
                                    if (note === CollectionUtil.getLastElement(tie.Notes) &&
                                        !(tie.Notes.length === 1 && MusicSheetCalculator.tieContinuesAfterRepeat(tie))) {
                                        continue; // nothing to do on last note. don't create last tie twice.
                                    }
                                    this.handleTie(tie, startStaffEntry, staffIndex, measureIndex, tie.Notes.indexOf(note));
                                }
                            }
                        }
                        this.setTieDirections(startStaffEntry);
                    }
                }
            }
        }
    }

    /**
     * Creates the graphical ties of a tie from the given note onwards, one from each note to the next.
     * @param tie The tie.
     * @param startGraphicalStaffEntry The staff entry of the note.
     * @param staffIndex The index of the staff.
     * @param measureIndex The index of the measure.
     * @param startNoteIndex The index of the note in tie.Notes. The graphical ties before it were created with the earlier notes
     *   (createGraphicalTies() calls this for each note of a tie but the last), and would be drawn twice if created again.
     */
    private handleTie(tie: Tie, startGraphicalStaffEntry: GraphicalStaffEntry, staffIndex: number, measureIndex: number,
                      startNoteIndex: number): void {
        if (!startGraphicalStaffEntry) {
            // console.log('tie not found in measure number ' + measureIndex - 1);
            return;
        }
        startGraphicalStaffEntry.ties.push(tie);

        let startGse: GraphicalStaffEntry = startGraphicalStaffEntry;
        let startNote: GraphicalNote = undefined;
        let endGse: GraphicalStaffEntry = undefined;
        let endNote: GraphicalNote = undefined;
        if (tie.Notes.length === 1 && MusicSheetCalculator.tieContinuesAfterRepeat(tie)) {
            // a tie to the note that the repeat goes back to: drawn from its note to the backward repeat barline
            startNote = startGse.findTieGraphicalNoteFromNote(tie.Notes[0]);
            if (startNote?.sourceNote.PrintObject) {
                startGse.GraphicalTies.push(this.createGraphicalTie(tie, startGse, undefined, startNote, undefined));
            }
            return;
        }
        for (let i: number = startNoteIndex + 1; i < tie.Notes.length; i++) {
            startNote = startGse.findTieGraphicalNoteFromNote(tie.Notes[i - 1]);
            endGse = this.graphicalMusicSheet.GetGraphicalFromSourceStaffEntry(tie.Notes[i].ParentStaffEntry);
            if (!endGse) {
                continue;
            }
            endNote = endGse.findTieGraphicalNoteFromNote(tie.Notes[i]);
            if (startNote !== undefined && endNote !== undefined && endGse) {
                if (!startNote.sourceNote.isVisible() || !endNote.sourceNote.isVisible()) {
                    continue;
                }
                if (tie.Notes[i].isCarryDot()) {
                    startGse = endGse;
                    continue;
                }
                const substitutedNote: boolean = startNote.sourceNote !== tie.Notes[i - 1] || endNote.sourceNote !== tie.Notes[i];
                if (substitutedNote && startNote.sourceNote.NoteTies.some(otherTie =>
                    otherTie !== tie && otherTie.Type === tie.Type && endNote.sourceNote.NoteTies.includes(otherTie))) {
                    // A hidden voice shares these visible noteheads, whose own tie already connects them.
                    // Check all memberships: a technique endpoint can also start a sustain.
                    continue;
                }
                const graphicalTie: GraphicalTie = this.createGraphicalTie(tie, startGse, endGse, startNote, endNote);
                startGse.GraphicalTies.push(graphicalTie);
                if (this.staffEntriesWithGraphicalTies.indexOf(startGse) >= 0) {
                    this.staffEntriesWithGraphicalTies.push(startGse);
                }
            }
            startGse = endGse;
        }
    }

    /**
     * Whether a tie without an end note goes on after a backward repeat: its note ends the measure that ends with the repeat,
     * tied to the note that the repeat goes back to (e.g. Couperin, Concerts royaux I, Sarabande m29 to m10).
     */
    public static tieContinuesAfterRepeat(tie: Tie): boolean {
        const note: Note = tie.StartNote;
        const measure: SourceMeasure = note?.SourceMeasure;
        if (!measure?.endsWithLineRepetition()) {
            return false;
        }
        return Fraction.plus(note.ParentStaffEntry.Timestamp, note.Length).gte(measure.Duration);
    }

    private setTieDirections(staffEntry: GraphicalStaffEntry): void {
        if (!staffEntry) {
            return;
        }
        const ties: Tie[] = staffEntry.ties;
        if (ties.length === 1) {
            const tie: Tie = ties[0];
            if (tie.TieDirection === PlacementEnum.NotYetDefined) {
                const note: Note = tie.Notes[0];
                const voiceEntry: VoiceEntry = note.ParentVoiceEntry;
                const voiceId: number = voiceEntry.ParentVoice.VoiceId;
                const hasStem: boolean = note.TypeLength?.RealValue < 1 && voiceEntry.StemDirectionXml !== StemDirectionType.None;
                // Where another voice is drawn in the measure on the staff, i.e. the same scope as for the stems
                //   (calculateStemDirectionFromVoices()) and slurs (GraphicalSlur.calculatePlacement()):
                const otherVoicePresent: boolean = this.otherVoicePresentInMeasure(voiceEntry, true);
                // put ties of second voices (e.g. 2 for right hand, 6 left hand) below by default
                //   TODO could be more precise but also more complex by checking lower notes, other notes, etc.
                //   Not where the voice is alone in the measure, e.g. a left hand numbered 6, or voice 2 in a measure without
                //   voice 1: there its ties curve away from the stem like those of any single voice (left to Vexflow),
                //   not below the stem of a stem-down note. Nor where the voice is laid out without the voice above it, which
                //   is hidden (see isLeftOutOfLayout()).
                //   Nor where it is the staff's upper voice with its stem up, the other voices numbered after it (Brahms, Cello
                //   Sonata No. 1 III, piano left hand m97-98: voice 2 over voice 4; its ties curved down through the lower voice's
                //   notes and accidentals).
                const upperVoice: boolean = hasStem && voiceEntry.StemDirectionXml === StemDirectionType.Up &&
                    !this.otherVoicePresentInMeasure(voiceEntry, true, voiceId);
                if ((voiceId === 2 || voiceId === 6) && otherVoicePresent && !upperVoice && !this.leftOutVoicePresentInMeasure(voiceEntry)) {
                    tie.TieDirection = PlacementEnum.Below;
                } else if (hasStem && otherVoicePresent) {
                    // Where two parts share a staff, a tie curves on its stem side, away from the other part: upwards in
                    //   the upper part, downwards in the lower (#1141). Left to Vexflow, it curved away from the stem, i.e.
                    //   a tie of a stem-up note in the upper part curved down into the other part, e.g. Schumann's
                    //   Träumerei m.12, where it then read as a tie between the other part's notes. (A note without a stem,
                    //   e.g. a whole note, has no stem side: Vexflow still decides.)
                    if (voiceEntry.StemDirection === StemDirectionType.Up) {
                        tie.TieDirection = PlacementEnum.Above;
                    } else if (voiceEntry.StemDirection === StemDirectionType.Down) {
                        tie.TieDirection = PlacementEnum.Below;
                    }
                } else if ((voiceId === 1 || voiceId === 5) && MusicSheetCalculator.otherVoiceSounds(staffEntry, tie.Notes[0])) {
                    // and of the first voice above when another voice plays in the measure: VexFlow's own choice from the
                    //   stem put an upper voice's tie below, into the lower voice (Schumann, Myrthen 3 m64-65: the G4 half
                    //   notes over the sixteenths; the source ties them above). The arch by length makes such a tie reach
                    //   further into the other voice.
                    tie.TieDirection = PlacementEnum.Above;
                }
            }
        }
        if (ties.length > 1) {
            let highestNote: Note = undefined;
            for (const gseTie of ties) {
                const tieNote: Note = gseTie.Notes[0];
                if (!highestNote || tieNote.Pitch.getHalfTone() > highestNote.Pitch.getHalfTone()) {
                    highestNote = tieNote;
                }
            }
            for (const gseTie of ties) {
                if (gseTie.TieDirection === PlacementEnum.NotYetDefined) { // only set/change if not already set by xml
                    if (gseTie.Notes[0] === highestNote) {
                        gseTie.TieDirection = PlacementEnum.Above;
                    } else {
                        gseTie.TieDirection = PlacementEnum.Below;
                    }
                }
            }
        }
    }

    /** Whether a voice other than the note's has a visible note in the note's measure on the note's staff. */
    private static otherVoiceSounds(staffEntry: GraphicalStaffEntry, note: Note): boolean {
        const voice: Voice = note.ParentVoiceEntry.ParentVoice;
        return staffEntry.parentMeasure.staffEntries.some(entry => entry.graphicalVoiceEntries.some(gve =>
            gve.parentVoiceEntry.ParentVoice !== voice && gve.parentVoiceEntry.Notes.some(other => !other.isRest() && other.PrintObject)));
    }

    private createAccidentalCalculators(): AccidentalCalculator[] {
        const accidentalCalculators: AccidentalCalculator[] = [];
        const firstSourceMeasure: SourceMeasure = this.graphicalMusicSheet.ParentMusicSheet.getFirstSourceMeasure();
        if (firstSourceMeasure) {
            const transposeHalftones: number = this.graphicalMusicSheet.ParentMusicSheet.Transpose;
            for (let i: number = 0; i < firstSourceMeasure.CompleteNumberOfStaves; i++) {
                const accidentalCalculator: AccidentalCalculator = new AccidentalCalculator();
                accidentalCalculators.push(accidentalCalculator);
                accidentalCalculator.Transpose = transposeHalftones;
                if (firstSourceMeasure.FirstInstructionsStaffEntries[i]) {
                    for (let idx: number = 0, len: number = firstSourceMeasure.FirstInstructionsStaffEntries[i].Instructions.length; idx < len; ++idx) {
                        const abstractNotationInstruction: AbstractNotationInstruction = firstSourceMeasure.FirstInstructionsStaffEntries[i].Instructions[idx];
                        if (abstractNotationInstruction instanceof KeyInstruction) {
                            // Create a new KeyInstruction using keyTypeOriginal to ensure correct starting point (#1383)
                            // This ensures that when transpose=0, we get the original key (e.g., C major)
                            // rather than a previously transposed key (e.g., Db major from transpose=1)
                            const originalKey: KeyInstruction = <KeyInstruction>abstractNotationInstruction;
                            const key: KeyInstruction = new KeyInstruction(originalKey.Parent, originalKey.keyTypeOriginal, originalKey.Mode);
                            // Then transpose if needed (skip percussion instruments)
                            const staff: Staff = this.graphicalMusicSheet.ParentMusicSheet.Staves[i];
                            const transposeCalculator: ITransposeCalculator = this.rules.TransposeCalculator;
                            if (transposeHalftones !== 0 &&
                                staff?.ParentInstrument?.MidiInstrumentId !== MidiInstrument.Percussion &&
                                transposeCalculator) {
                                transposeCalculator.transposeKey(key, transposeHalftones);
                            }
                            accidentalCalculator.ActiveKeyInstruction = key;
                        }
                    }
                }
            }
        }
        return accidentalCalculators;
    }

    private calculateVerticalContainersList(): void {
        const numberOfEntries: number = this.graphicalMusicSheet.MeasureList[0].length;
        for (let i: number = 0; i < this.graphicalMusicSheet.MeasureList.length; i++) {
            for (let j: number = 0; j < numberOfEntries; j++) {
                const measure: GraphicalMeasure = this.graphicalMusicSheet.MeasureList[i][j];
                if (!measure) {
                    continue;
                }
                for (let idx: number = 0, len: number = measure.staffEntries.length; idx < len; ++idx) {
                    const graphicalStaffEntry: GraphicalStaffEntry = measure.staffEntries[idx];
                    const verticalContainer: VerticalGraphicalStaffEntryContainer =
                        this.graphicalMusicSheet.getOrCreateVerticalContainer(graphicalStaffEntry.getAbsoluteTimestamp());
                    if (verticalContainer) {
                        verticalContainer.StaffEntries[j] = graphicalStaffEntry;
                        graphicalStaffEntry.parentVerticalContainer = verticalContainer;
                    }
                }
            }
        }
    }

    private setIndicesToVerticalGraphicalContainers(): void {
        for (let i: number = 0; i < this.graphicalMusicSheet.VerticalGraphicalStaffEntryContainers.length; i++) {
            this.graphicalMusicSheet.VerticalGraphicalStaffEntryContainers[i].Index = i;
        }
    }

    private createGraphicalMeasuresForSourceMeasure(sourceMeasure: SourceMeasure, accidentalCalculators: AccidentalCalculator[],
                                                    openLyricWords: LyricWord[],
                                                    openOctaveShifts: OctaveShiftParams[], activeClefs: ClefInstruction[]): GraphicalMeasure[] {
        this.initGraphicalMeasuresCreation();
        const verticalMeasureList: GraphicalMeasure[] = []; // (VexFlowMeasure, extends GraphicalMeasure)
        const openBeams: Beam[] = [];
        const openTuplets: Tuplet[] = [];
        const staffEntryLinks: StaffEntryLink[] = [];
        let restInAllGraphicalMeasures: boolean = true;
        for (let staffIndex: number = 0; staffIndex < sourceMeasure.CompleteNumberOfStaves; staffIndex++) {
            const measure: GraphicalMeasure = this.createGraphicalMeasure( // (VexFlowMeasure)
                sourceMeasure, openTuplets, openBeams,
                accidentalCalculators[staffIndex], activeClefs, openOctaveShifts, openLyricWords, staffIndex, staffEntryLinks
            );
            restInAllGraphicalMeasures = restInAllGraphicalMeasures && measure.hasOnlyRests;
            verticalMeasureList.push(measure);
        }
        sourceMeasure.allRests = restInAllGraphicalMeasures;
        sourceMeasure.VerticalMeasureList = verticalMeasureList; // much easier way to link sourceMeasure to graphicalMeasures than Dictionary
        //this.graphicalMusicSheet.sourceToGraphicalMeasureLinks.setValue(sourceMeasure, verticalMeasureList); // overwrites entries because:
        //this.graphicalMusicSheet.sourceToGraphicalMeasureLinks[sourceMeasure] = verticalMeasureList; // can't use SourceMeasure as key.
        // to save the reference by dictionary we would need two Dictionaries, id -> sourceMeasure and id -> GraphicalMeasure.
        return verticalMeasureList;
    }

    /**
     * Returns the octave shift active at the given timestamp in a staff: the measure's open one (started in an earlier measure)
     * if the timestamp lies within it, otherwise one of the measure's own octave shifts, or undefined if none is active.
     */
    private getActiveOctaveShift(absoluteTimestamp: Fraction, openOctaveShift: OctaveShiftParams, octaveShifts: MultiExpression[]): OctaveShift {
        if (openOctaveShift &&
            openOctaveShift.getAbsoluteStartTimestamp.lte(absoluteTimestamp) &&
            absoluteTimestamp.lte(openOctaveShift.getAbsoluteEndTimestamp) &&
            openOctaveShift.getOpenOctaveShift.Type !== OctaveEnum.NONE) {
            return openOctaveShift.getOpenOctaveShift;
        }
        // check for existing octave shifts outside openOctaveShifts
        for (const octaveShift of octaveShifts) {
            let targetOctaveShift: OctaveShift;
            if (octaveShift.OctaveShiftStart) {
                targetOctaveShift = octaveShift.OctaveShiftStart;
            } else if (octaveShift.OctaveShiftEnd) {
                targetOctaveShift = octaveShift.OctaveShiftEnd;
            }
            if (targetOctaveShift?.ParentStartMultiExpression?.AbsoluteTimestamp.lte(absoluteTimestamp) &&
                !targetOctaveShift.ParentEndMultiExpression?.AbsoluteTimestamp.lt(absoluteTimestamp)) {
                return targetOctaveShift;
            }
        }
        return undefined;
    }

    private keyForGraphicalMeasure(instruction: KeyInstruction, measure: GraphicalMeasure): KeyInstruction {
        // Always start from the source spelling so repeated transposition can return to zero (#1383).
        const key: KeyInstruction = new KeyInstruction(instruction.Parent, instruction.keyTypeOriginal, instruction.Mode);
        key.PrintObject = instruction.PrintObject;
        const transposeHalftones: number = measure.getTransposedHalftones();
        const transposeCalculator: ITransposeCalculator = this.rules.TransposeCalculator;
        if (transposeHalftones !== 0 && transposeCalculator === undefined) {
            log.info("[OSMD] transpose requested, but TransposeCalculator undefined. Use osmd.TransposeCalculator = new TransposeCalculator()");
        }
        if (transposeHalftones !== 0 &&
            measure.ParentStaff.ParentInstrument.MidiInstrumentId !== MidiInstrument.Percussion &&
            transposeCalculator) {
            transposeCalculator.transposeKey(key, transposeHalftones);
        }
        return key;
    }

    private createGraphicalMeasure(sourceMeasure: SourceMeasure, openTuplets: Tuplet[], openBeams: Beam[],
                                   accidentalCalculator: AccidentalCalculator, activeClefs: ClefInstruction[],
                                   openOctaveShifts: OctaveShiftParams[], openLyricWords: LyricWord[], staffIndex: number,
                                   staffEntryLinks: StaffEntryLink[]): GraphicalMeasure {
        const staff: Staff = this.graphicalMusicSheet.ParentMusicSheet.getStaffFromIndex(staffIndex);
        let measure: GraphicalMeasure = undefined;
        if (activeClefs[staffIndex].ClefType === ClefEnum.TAB || staff.isTab) {
            staff.isTab = true;
            measure = this.rules.SymbolFactory.createTabStaffMeasure(sourceMeasure, staff);
        } else if (sourceMeasure.multipleRestMeasures && this.rules.RenderMultipleRestMeasures) {
            measure = this.rules.SymbolFactory.createMultiRestMeasure(sourceMeasure, staff);
        } else if (sourceMeasure.multipleRestMeasureNumber > 1) {
            return undefined; // don't need to create a graphical measure that is within a multiple rest measure
        } else {
            measure = this.rules.SymbolFactory.createGraphicalMeasure(sourceMeasure, staff);
        }
        measure.hasError = sourceMeasure.getErrorInMeasure(staffIndex);
        // check for key instruction changes
        if (sourceMeasure.FirstInstructionsStaffEntries[staffIndex]) {
            for (let idx: number = 0, len: number = sourceMeasure.FirstInstructionsStaffEntries[staffIndex].Instructions.length; idx < len; ++idx) {
                const instruction: AbstractNotationInstruction = sourceMeasure.FirstInstructionsStaffEntries[staffIndex].Instructions[idx];
                if (instruction instanceof KeyInstruction) {
                    accidentalCalculator.ActiveKeyInstruction = this.keyForGraphicalMeasure(instruction, measure);
                }
            }
        }
        // check for octave shifts
        const octaveShifts: MultiExpression[] = [];
        for (let idx: number = 0, len: number = sourceMeasure.StaffLinkedExpressions[staffIndex].length; idx < len; ++idx) {
            const multiExpression: MultiExpression = sourceMeasure.StaffLinkedExpressions[staffIndex][idx];
            let targetOctaveShift: OctaveShift;
            if (multiExpression.OctaveShiftStart) {
                targetOctaveShift = multiExpression.OctaveShiftStart;
            } else if (multiExpression.OctaveShiftEnd) {
                // also check for octave shift that is ending here but starting in earlier measure, see test_octaveshift_notes_shifted_octave_shift_end.musicxml
                targetOctaveShift = multiExpression.OctaveShiftEnd;
            }
            if (targetOctaveShift) {
                octaveShifts.push(multiExpression);
                const openOctaveShift: OctaveShift = targetOctaveShift;
                let absoluteEnd: Fraction = openOctaveShift?.ParentEndMultiExpression?.AbsoluteTimestamp;
                if (!openOctaveShift?.ParentEndMultiExpression) {
                    const measureEndTimestamp: Fraction = Fraction.plus(sourceMeasure.AbsoluteTimestamp, sourceMeasure.Duration);
                    absoluteEnd = measureEndTimestamp;
                    // TODO better handling if end expression missing
                    // old comment:
                    // TODO check if octaveshift end exists, otherwise set to last measure end. only necessary if xml was cut manually and is incomplete
                }
                openOctaveShifts[staffIndex] = new OctaveShiftParams(
                    openOctaveShift, openOctaveShift.ParentStartMultiExpression.AbsoluteTimestamp,
                    //openOctaveShift, multiExpression?.AbsoluteTimestamp,
                    absoluteEnd
                );
            }
        }
        /** grace notes after their main note (VoiceEntry.GraceAfterMainNote), handled after all other entries of the measure, see below */
        const graceEntriesAfterMainNote: {
            voiceEntry: VoiceEntry; graphicalStaffEntry: GraphicalStaffEntry; sourceStaffEntry: SourceStaffEntry; linkedNotes: Note[];
        }[] = [];
        const drawAsWholeMeasureRest: boolean = this.rules.DrawRestOnlyMeasuresAsWholeMeasureRest &&
            this.isRestOnlyMeasureFilledByRests(sourceMeasure, staffIndex);
        let wholeMeasureRestCreated: boolean = false;
        let wholeMeasureRestNote: GraphicalNote;
        // create GraphicalStaffEntries - always check for possible null Entry
        for (let entryIndex: number = 0; entryIndex < sourceMeasure.VerticalSourceStaffEntryContainers.length; entryIndex++) {
            const sourceStaffEntry: SourceStaffEntry = sourceMeasure.VerticalSourceStaffEntryContainers[entryIndex].StaffEntries[staffIndex];
            // is there a SourceStaffEntry at this Index
            if (drawAsWholeMeasureRest && wholeMeasureRestCreated && sourceStaffEntry &&
                sourceStaffEntry.ChordContainers.length === 0 && sourceStaffEntry.Instructions.length === 0) {
                continue; // the replaced rest has no chord symbols or instructions to draw here
            }
            if (sourceStaffEntry) {
                // a SourceStaffEntry exists
                const laidOutVoiceEntries: VoiceEntry[] = this.voiceEntriesToLayOut(sourceStaffEntry);
                if (laidOutVoiceEntries.length === 0 && sourceStaffEntry.VoiceEntries.length > 0) {
                    continue; // only voices left out of the layout start here (hidden, see isLeftOutOfLayout()): as if they weren't there
                }
                // is there an inStaff ClefInstruction? -> update activeClef
                // (the clef of the grace notes before a clef that follows them, see ClefInstruction.AfterGraceNotes)
                let graceNotesClef: ClefInstruction = undefined;
                for (let idx: number = 0, len: number = sourceStaffEntry.Instructions.length; idx < len; ++idx) {
                    const abstractNotationInstruction: AbstractNotationInstruction = sourceStaffEntry.Instructions[idx];
                    if (abstractNotationInstruction instanceof ClefInstruction && activeClefs[staffIndex]?.ClefType !== ClefEnum.TAB) {
                        if (abstractNotationInstruction.AfterGraceNotes) {
                            graceNotesClef = activeClefs[staffIndex];
                        }
                        // if activeClef is TAB, changing it can make the current/next tab measure look like a classical measure. See #1592
                        activeClefs[staffIndex] = <ClefInstruction>abstractNotationInstruction;
                    }
                }
                // create new GraphicalStaffEntry
                const graphicalStaffEntry: GraphicalStaffEntry = this.rules.SymbolFactory.createStaffEntry(sourceStaffEntry, measure);
                if (entryIndex < measure.staffEntries.length) {
                    // a GraphicalStaffEntry has been inserted already at this Index (from Tie)
                    measure.addGraphicalStaffEntryAtTimestamp(graphicalStaffEntry);
                } else {
                    measure.addGraphicalStaffEntry(graphicalStaffEntry);
                }

                const linkedNotes: Note[] = [];
                if (sourceStaffEntry.Link) {
                    sourceStaffEntry.findLinkedNotes(linkedNotes);
                    this.handleStaffEntryLink(graphicalStaffEntry, staffEntryLinks);
                }
                // check for possible OctaveShift
                let activeOctaveShift: OctaveShift = this.getActiveOctaveShift(sourceStaffEntry.AbsoluteTimestamp, openOctaveShifts[staffIndex], octaveShifts);
                let octaveShiftValue: OctaveEnum = activeOctaveShift?.Type ?? OctaveEnum.NONE;
                for (const instruction of sourceStaffEntry.Instructions) {
                    if (instruction instanceof KeyInstruction) {
                        const key: KeyInstruction = this.keyForGraphicalMeasure(instruction, measure);
                        this.rules.SymbolFactory.createInStaffKey(
                            graphicalStaffEntry, key, accidentalCalculator.ActiveKeyInstruction, activeClefs[staffIndex]);
                        accidentalCalculator.ActiveKeyInstruction = key;
                    }
                }
                // for each visible Voice create the corresponding GraphicalNotes
                for (let idx: number = 0, len: number = sourceStaffEntry.VoiceEntries.length; idx < len; ++idx) {
                    const voiceEntry: VoiceEntry = sourceStaffEntry.VoiceEntries[idx];
                    if (!laidOutVoiceEntries.includes(voiceEntry)) {
                        continue; // its voice is left out of the layout, see voiceEntriesToLayOut()
                    }
                    if (voiceEntry.GraceAfterMainNote) {
                        graceEntriesAfterMainNote.push({ voiceEntry, graphicalStaffEntry, sourceStaffEntry, linkedNotes });
                        continue; // handled after all other entries of the measure, see below
                    }
                    // When an octave shift stop falls between grace notes at the same timestamp,
                    // turn off the shift for VoiceEntries parsed after the stop.
                    if (octaveShiftValue !== OctaveEnum.NONE && activeOctaveShift &&
                        activeOctaveShift.endVoiceEntryIndex > 0 && // without this, last note in bracket is drawn an octave too high
                        activeOctaveShift.ParentEndMultiExpression?.AbsoluteTimestamp.Equals(sourceStaffEntry.AbsoluteTimestamp) &&
                        idx >= activeOctaveShift.endVoiceEntryIndex) {
                        octaveShiftValue = OctaveEnum.NONE;
                        activeOctaveShift = undefined;
                    }
                    if (drawAsWholeMeasureRest && wholeMeasureRestCreated) {
                        continue; // the first rest is drawn as the whole-measure rest. The staff entry stays for its chord symbols.
                    }
                    // Grace notes written before the octave shift start share its timestamp (no duration) but come
                    //   before it: not covered (startVoiceEntryIndex set by the ExpressionReader).
                    const graceBeforeStart: boolean = octaveShiftValue !== OctaveEnum.NONE && activeOctaveShift &&
                        voiceEntry.IsGrace && idx < activeOctaveShift.startVoiceEntryIndex &&
                        activeOctaveShift.ParentStartMultiExpression?.AbsoluteTimestamp.Equals(sourceStaffEntry.AbsoluteTimestamp);
                    // Normal Notes...
                    const entryOctaveShiftValue: OctaveEnum = this.handleVoiceEntry(
                        voiceEntry, graphicalStaffEntry,
                        accidentalCalculator, openLyricWords,
                        graceNotesClef && voiceEntry.IsGrace ? graceNotesClef : activeClefs[staffIndex], openTuplets,
                        openBeams, graceBeforeStart ? OctaveEnum.NONE : octaveShiftValue, staffIndex,
                        linkedNotes, sourceStaffEntry
                    );
                    if (!graceBeforeStart) {
                        octaveShiftValue = entryOctaveShiftValue;
                    }
                    if (drawAsWholeMeasureRest && graphicalStaffEntry.graphicalVoiceEntries.length > 0) {
                        // only the drawn length changes: the source rests keep their length and time
                        for (const graphicalNote of CollectionUtil.getLastElement(graphicalStaffEntry.graphicalVoiceEntries).notes) {
                            graphicalNote.graphicalNoteLength = sourceMeasure.ActiveTimeSignature.clone();
                            graphicalNote.numberOfDots = 0;
                            wholeMeasureRestNote = graphicalNote;
                        }
                        wholeMeasureRestCreated = true;
                    }
                }
                this.handleLyricsOfLeftOutVoices(sourceStaffEntry, laidOutVoiceEntries, graphicalStaffEntry, openLyricWords);
                // SourceStaffEntry has inStaff ClefInstruction -> create graphical clef
                for (const instruction of sourceStaffEntry.Instructions) {
                    if (instruction instanceof ClefInstruction && instruction.PrintObject) {
                        this.rules.SymbolFactory.createInStaffClef(
                            graphicalStaffEntry, instruction as ClefInstruction
                        );
                        break;
                    }
                }
                if (this.rules.RenderChordSymbols && sourceStaffEntry.ChordContainers?.length > 0) {
                    sourceStaffEntry.ParentStaff.ParentInstrument.HasChordSymbols = true;
                    this.rules.SymbolFactory.createChordSymbols(
                        sourceStaffEntry,
                        graphicalStaffEntry,
                        accidentalCalculator.ActiveKeyInstruction,
                        this.graphicalMusicSheet.ParentMusicSheet.Transpose);
                }
            }
        }

        if (wholeMeasureRestNote) {
            // The drawn rest represents the replaced rests in the public note-to-graphical-note mapping too.
            for (const container of sourceMeasure.VerticalSourceStaffEntryContainers) {
                for (const voiceEntry of container.StaffEntries[staffIndex]?.VoiceEntries ?? []) {
                    for (const note of voiceEntry.Notes) {
                        if (note !== wholeMeasureRestNote.sourceNote) {
                            this.rules.addGraphicalNoteToNoteMap(note, wholeMeasureRestNote);
                        }
                    }
                }
            }
        }

        // Grace notes after their main note (e.g. a Nachschlag ending a trill, VoiceEntry.GraceAfterMainNote) share the main note's
        //   staff entry (see InstrumentReader.attachGraceNotesAfterMainNote), but are drawn right of it, where the main note ends.
        //   They are handled after all other entries of the measure, so that accidentals, an in-staff clef change and octave shifts
        //   apply to them as at that later position, as when they still had their own staff entry there.
        let indexAfterMainNote: number = 0;
        for (let i: number = 0; i < graceEntriesAfterMainNote.length; i++) {
            const { voiceEntry, graphicalStaffEntry, sourceStaffEntry, linkedNotes }: typeof graceEntriesAfterMainNote[0] = graceEntriesAfterMainNote[i];
            // the index among the grace notes after the same main note: the index they had in their own staff entry
            indexAfterMainNote = i > 0 && graceEntriesAfterMainNote[i - 1].sourceStaffEntry === sourceStaffEntry ? indexAfterMainNote + 1 : 0;
            // where the grace notes are drawn: at the end of the main note (the longest note of the staff entry)
            const drawnTimestamp: Fraction = Fraction.plus(sourceStaffEntry.AbsoluteTimestamp, sourceStaffEntry.calculateMaxNoteLength(false));
            const activeOctaveShift: OctaveShift = this.getActiveOctaveShift(drawnTimestamp, openOctaveShifts[staffIndex], octaveShifts);
            let octaveShiftValue: OctaveEnum = activeOctaveShift?.Type ?? OctaveEnum.NONE;
            // an octave shift stop between the grace notes ends the shift for the grace notes after it (see above)
            if (activeOctaveShift && activeOctaveShift.endVoiceEntryIndex > 0 &&
                activeOctaveShift.ParentEndMultiExpression?.AbsoluteTimestamp.Equals(drawnTimestamp) &&
                indexAfterMainNote >= activeOctaveShift.endVoiceEntryIndex) {
                octaveShiftValue = OctaveEnum.NONE;
            }
            // they follow their main note, so they come before an octave shift starting where they are drawn
            //   (as grace notes before the start at its timestamp, see above; osmd-dart shifts them with their main note)
            if (activeOctaveShift?.ParentStartMultiExpression?.AbsoluteTimestamp.Equals(drawnTimestamp)) {
                octaveShiftValue = OctaveEnum.NONE;
            }
            this.handleVoiceEntry(
                voiceEntry, graphicalStaffEntry,
                accidentalCalculator, openLyricWords,
                activeClefs[staffIndex], openTuplets,
                openBeams, octaveShiftValue, staffIndex,
                linkedNotes, sourceStaffEntry
            );
        }

        accidentalCalculator.doCalculationsAtEndOfMeasure(
            sourceMeasure.isFirstPartOfMeasureWith(sourceMeasure.getNextMeasure(this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures)));
        this.updateActiveClefAtMeasureEnd(sourceMeasure, staffIndex, activeClefs);
        for (let idx: number = 0, len: number = sourceMeasure.StaffLinkedExpressions[staffIndex].length; idx < len; ++idx) {
            const multiExpression: MultiExpression = sourceMeasure.StaffLinkedExpressions[staffIndex][idx];
            if (multiExpression.OctaveShiftEnd !== undefined && openOctaveShifts[staffIndex] !== undefined &&
                multiExpression.OctaveShiftEnd === openOctaveShifts[staffIndex].getOpenOctaveShift) {
                    openOctaveShifts[staffIndex] = undefined;
            }
        }
        // check wantedStemDirections of beam notes at end of measure (e.g. for beam with grace notes)
        for (const staffEntry of measure.staffEntries) {
            for (const voiceEntry of staffEntry.graphicalVoiceEntries) {
                this.setBeamNotesWantedStemDirections(voiceEntry.parentVoiceEntry);
            }
        }
        // if there are no staffEntries in this measure, create a rest for the whole measure:
        // check OSMDOptions.fillEmptyMeasuresWithWholeRest
        if (this.rules.FillEmptyMeasuresWithWholeRest >= 1) { // fill measures with no notes given with whole rests, visible (1) or invisible (2)
            if (measure.staffEntries.length === 0) {
                const sourceStaffEntry: SourceStaffEntry = new SourceStaffEntry(
                    new VerticalSourceStaffEntryContainer(measure.parentSourceMeasure,
                                                          measure.parentSourceMeasure.AbsoluteTimestamp,
                                                          measure.parentSourceMeasure.CompleteNumberOfStaves),
                    staff);
                if (staff.Voices.length === 0) {
                    const newVoice: Voice = new Voice(measure.ParentStaff.ParentInstrument, -1);
                    // this is problematic because we don't know the MusicXML voice ids and how many voices with which ids will be created after this.
                    //   but it should only happen when the first measure of the piece is empty.
                    staff.Voices.push(newVoice);
                }
                // the rest of the staff's first voice that is laid out: a hidden voice's rest wouldn't be drawn (see isLeftOutOfLayout())
                const restVoice: Voice = staff.Voices.find((voice: Voice): boolean => !this.isLeftOutOfLayout(voice)) ?? staff.Voices[0];
                const voiceEntry: VoiceEntry = new VoiceEntry(new Fraction(0, 1), restVoice, sourceStaffEntry);
                let duration: Fraction = sourceMeasure.Duration;
                if (duration.RealValue === 0) {
                    duration = sourceMeasure.ActiveTimeSignature.clone();
                }
                const note: Note = new Note(voiceEntry, sourceStaffEntry, duration, undefined, sourceMeasure, true);
                note.IsWholeMeasureRest = true; // there may be a more elegant solution
                note.PrintObject = this.rules.FillEmptyMeasuresWithWholeRest === FillEmptyMeasuresWithWholeRests.YesVisible;
                  // don't display whole rest that wasn't given in XML, only for layout/voice completion
                voiceEntry.Notes.push(note);
                const graphicalStaffEntry: GraphicalStaffEntry = this.rules.SymbolFactory.createStaffEntry(sourceStaffEntry, measure);
                measure.addGraphicalStaffEntry(graphicalStaffEntry);
                graphicalStaffEntry.relInMeasureTimestamp = voiceEntry.Timestamp;
                const gve: GraphicalVoiceEntry = this.rules.SymbolFactory.createVoiceEntry(voiceEntry, graphicalStaffEntry);
                graphicalStaffEntry.graphicalVoiceEntries.push(gve);
                const graphicalNote: GraphicalNote = this.rules.SymbolFactory.createNote(
                    note,
                    gve,
                    new ClefInstruction(),
                    OctaveEnum.NONE,
                    this.rules);
                this.stafflineNoteCalculator.trackNote(graphicalNote);
                gve.notes.push(graphicalNote);
            }
        }

        measure.hasOnlyRests = true;
        //if staff entries empty, loop will not start. so true is valid
        for (const graphicalStaffEntry of measure.staffEntries) {
            //Loop until we get just one false
            measure.hasOnlyRests = graphicalStaffEntry.hasOnlyRests();
            if (!measure.hasOnlyRests) {
                break;
            }
        }

        return measure;
    }

    /** Whether the staff's measure only has visible rests of one voice that fill the whole measure (e.g. four quarter rests in 4/4),
     * see OSMDOptions.drawRestOnlyMeasuresAsWholeMeasureRest. Not for pickup measures, tuplets, grace notes, rests with a fermata
     * or other marks or a given position, or an in-measure clef or key change, which are drawn as written.
     */
    private isRestOnlyMeasureFilledByRests(sourceMeasure: SourceMeasure, staffIndex: number): boolean {
        if (sourceMeasure.Duration.RealValue !== sourceMeasure.ActiveTimeSignature.RealValue) {
            return false;
        }
        let voice: Voice;
        let restLength: Fraction = new Fraction(0, 1);
        for (const container of sourceMeasure.VerticalSourceStaffEntryContainers) {
            const staffEntry: SourceStaffEntry = container.StaffEntries[staffIndex];
            if (!staffEntry) {
                continue;
            }
            if (staffEntry.Link ||
                staffEntry.Instructions.some(instruction => instruction instanceof ClefInstruction || instruction instanceof KeyInstruction)) {
                return false;
            }
            for (const voiceEntry of staffEntry.VoiceEntries) {
                if (voiceEntry.IsGrace || (voice && voice !== voiceEntry.ParentVoice)) {
                    return false;
                }
                // what a rest carries (e.g. a fermata) would be lost with the rest
                if (voiceEntry.Articulations.length > 0 || voiceEntry.TechnicalInstructions.length > 0 || voiceEntry.OrnamentContainer ||
                    voiceEntry.Arpeggio) {
                    return false;
                }
                voice = voiceEntry.ParentVoice;
                for (const note of voiceEntry.Notes) {
                    // a rest with a given vertical position (display-step) is not a measure rest
                    if (!note.isRest() || !note.PrintObject || note.Pitch || note.NoteTuplet || note.NoteBeam) {
                        return false;
                    }
                    restLength = Fraction.plus(restLength, note.Length);
                }
            }
        }
        return restLength.RealValue === sourceMeasure.ActiveTimeSignature.RealValue;
    }

    /** Makes a clef change at the end of the measure (for the next measure) the staff's active clef. */
    private updateActiveClefAtMeasureEnd(sourceMeasure: SourceMeasure, staffIndex: number, activeClefs: ClefInstruction[]): void {
        const lastStaffEntry: SourceStaffEntry = sourceMeasure.LastInstructionsStaffEntries[staffIndex];
        if (!lastStaffEntry) {
            return;
        }
        for (const instruction of lastStaffEntry.Instructions) {
            // a TAB staff keeps its clef, see #1592
            if (instruction instanceof ClefInstruction && activeClefs[staffIndex]?.ClefType !== ClefEnum.TAB) {
                activeClefs[staffIndex] = instruction;
            }
        }
    }

    private checkNoteForAccidental(graphicalNote: GraphicalNote, accidentalCalculator: AccidentalCalculator, activeClef: ClefInstruction,
                                   octaveEnum: OctaveEnum): void {
        let pitch: Pitch = graphicalNote.sourceNote.Pitch;
        const transposeHalftones: number = graphicalNote.parentVoiceEntry.parentStaffEntry.parentMeasure.getTransposedHalftones();
        if (transposeHalftones !== 0 && graphicalNote.sourceNote.ParentStaffEntry.ParentStaff.ParentInstrument.MidiInstrumentId !== MidiInstrument.Percussion) {
            pitch = graphicalNote.Transpose(
                accidentalCalculator.ActiveKeyInstruction, activeClef, transposeHalftones, octaveEnum
            );
            graphicalNote.sourceNote.TransposedPitch = pitch;
        } else {
            // Clear any previously set TransposedPitch when not transposing,
            // to avoid stale state affecting accidental calculation (#1383)
            graphicalNote.sourceNote.TransposedPitch = undefined;
        }
        graphicalNote.sourceNote.halfTone = pitch.getHalfTone();
        // A note of a hidden voice (see Voice.isHiddenInShownInstrument()) gets no accidental, and doesn't alter the notes after it
        //   in the measure: the visible notes draw the accidentals they need, e.g. the alto the sharp drawn at the hidden soprano.
        if (!graphicalNote.sourceNote.ParentVoiceEntry.ParentVoice.isHiddenInShownInstrument()) {
            accidentalCalculator.checkAccidental(graphicalNote, pitch);
        }
    }

    // private createStaffEntryForTieNote(measure: StaffMeasure, absoluteTimestamp: Fraction, openTie: Tie): GraphicalStaffEntry {
    //     let graphicalStaffEntry: GraphicalStaffEntry;
    //     graphicalStaffEntry = this.rules.SymbolFactory.createStaffEntry(openTie.Start.ParentStaffEntry, measure);
    //     graphicalStaffEntry.relInMeasureTimestamp = Fraction.minus(absoluteTimestamp, measure.parentSourceMeasure.AbsoluteTimestamp);
    //     this.resetYPositionForLeadSheet(graphicalStaffEntry.PositionAndShape);
    //     measure.addGraphicalStaffEntryAtTimestamp(graphicalStaffEntry);
    //     return graphicalStaffEntry;
    // }

    private handleStaffEntries(staffIsPercussionArray: Array<boolean>): void {
        for (let idx: number = 0, len: number = this.graphicalMusicSheet.MeasureList.length; idx < len; ++idx) {
            const measures: GraphicalMeasure[] = this.graphicalMusicSheet.MeasureList[idx];
            for (let idx2: number = 0, len2: number = measures.length; idx2 < len2; ++idx2) {
                const measure: GraphicalMeasure = measures[idx2];
                if (!measure) {
                    continue;
                }
                const staff: Staff = measure.ParentStaff;
                if (staffIsPercussionArray[idx2]) {
                    // undo the one-line layout of a previous calculation, in case the rules changed (setOptions(), updateGraphic())
                    staff.StafflineCount = staff.xmlStafflineCount ?? 5;
                }
                //This property is active...
                if (this.rules.PercussionOneLineCutoff > 0 && !this.rules.PercussionUseCajon2NoteSystem) {
                    //We have a percussion clef, check to see if this property applies...
                    if (staffIsPercussionArray[idx2]) {
                        const keepsXmlLines: boolean = staff.xmlStafflineCount !== undefined && this.rules.PercussionKeepXMLStafflineCount;
                        if (!keepsXmlLines &&
                            this.stafflineNoteCalculator.getStafflineUniquePositionCount(idx2) < this.rules.PercussionOneLineCutoff) {
                            staff.StafflineCount = 1;
                        }
                    }
                }
                for (const graphicalStaffEntry of measure.staffEntries) {
                    if (graphicalStaffEntry.parentMeasure !== undefined
                        && graphicalStaffEntry.graphicalVoiceEntries.length > 0
                        && graphicalStaffEntry.graphicalVoiceEntries[0].notes.length > 0) {
                        this.layoutVoiceEntries(graphicalStaffEntry, idx2);
                        this.layoutStaffEntry(graphicalStaffEntry);
                    }
                }
                this.graphicalMeasureCreatedCalculations(measure);
            }
        }
    }

    protected calculateSkyBottomLines(): void {
        // override
    }

    /** Places the fermatas given as directions (SourceMeasure.directionFermatas). Implemented by VexFlowMusicSheetCalculator. */
    protected calculateDirectionFermatas(): void {
        // override
    }

    /** Reserves skyline space for measure-repeat counts. */
    protected reserveSkylineForMeasureRepeats(): void {
        // override
    }

    /** Reserves the strokes of the tremolos between two notes in the sky and bottom lines, which the skyline calculation
     *  doesn't draw (VexFlowMusicSheetDrawer.drawTremolosBetweenNotes() draws them), before anything is placed by them.
     *  Implemented by VexFlowMusicSheetCalculator. */
    protected reserveTremolosBetweenNotes(): void {
        // implemented by VexFlowMusicSheetCalculator
    }

    /** Puts the ornaments that reach over the range the sky line is measured in (10 staff spaces over the staff) into it.
     *  Implemented by VexFlowMusicSheetCalculator. */
    protected reserveOrnamentsOverSkylineRange(): void {
        // implemented by VexFlowMusicSheetCalculator
    }

    /** Calculates the keyboard hand brackets of the stafflines (StaffLine.KeyboardHandBrackets) from the formatted notes and reserves
     *  their space in the sky and bottom lines, before anything is placed there by them. */
    protected calculateKeyboardHandBrackets(): void {
        // override
    }

    /** Extends the keyboard hand brackets to the text of their hand, once the texts are placed. */
    protected extendKeyboardHandBracketsToHandTexts(): void {
        // override
    }

    /**
     * Re-adjust the x positioning of expressions.
     */
    protected calculateExpressionAlignements(): void {
        // override
    }

    // does nothing for now, because layoutBeams() is an empty method
    // private calculateBeams(): void {
    //     for (let idx2: number = 0, len2: number = this.musicSystems.length; idx2 < len2; ++idx2) {
    //         const musicSystem: MusicSystem = this.musicSystems[idx2];
    //         for (let idx3: number = 0, len3: number = musicSystem.StaffLines.length; idx3 < len3; ++idx3) {
    //             const staffLine: StaffLine = musicSystem.StaffLines[idx3];
    //             for (let idx4: number = 0, len4: number = staffLine.Measures.length; idx4 < len4; ++idx4) {
    //                 const measure: GraphicalMeasure = staffLine.Measures[idx4];
    //                 for (let idx5: number = 0, len5: number = measure.staffEntries.length; idx5 < len5; ++idx5) {
    //                     const staffEntry: GraphicalStaffEntry = measure.staffEntries[idx5];
    //                     this.layoutBeams(staffEntry);
    //                 }
    //             }
    //         }
    //     }
    // }

    private calculateStaffEntryArticulationMarks(): void {
        for (let idx2: number = 0, len2: number = this.musicSystems.length; idx2 < len2; ++idx2) {
            const system: MusicSystem = this.musicSystems[idx2];
            for (let idx3: number = 0, len3: number = system.StaffLines.length; idx3 < len3; ++idx3) {
                const line: StaffLine = system.StaffLines[idx3];
                for (let idx4: number = 0, len4: number = line.Measures.length; idx4 < len4; ++idx4) {
                    const measure: GraphicalMeasure = line.Measures[idx4];
                    this.layoutFermatasOverSlurs(measure);
                    for (let idx5: number = 0, len5: number = measure.staffEntries.length; idx5 < len5; ++idx5) {
                        const graphicalStaffEntry: GraphicalStaffEntry = measure.staffEntries[idx5];
                        for (let idx6: number = 0, len6: number = graphicalStaffEntry.sourceStaffEntry.VoiceEntries.length; idx6 < len6; ++idx6) {
                            const voiceEntry: VoiceEntry = graphicalStaffEntry.sourceStaffEntry.VoiceEntries[idx6];
                            const drawnArticulations: Articulation[] = voiceEntry.Articulations.filter(a => a.printObject !== false);
                            if (drawnArticulations.length > 0) {
                                this.layoutArticulationMarks(drawnArticulations, voiceEntry, graphicalStaffEntry);
                            }
                        }
                    }
                }
            }
        }
    }

    private calculateOrnaments(): void {
        this.marksRaisedOverSlurs = [];
        for (let idx2: number = 0, len2: number = this.musicSystems.length; idx2 < len2; ++idx2) {
            const system: MusicSystem = this.musicSystems[idx2];
            for (let idx3: number = 0, len3: number = system.StaffLines.length; idx3 < len3; ++idx3) {
                const line: StaffLine = system.StaffLines[idx3];
                for (let idx4: number = 0, len4: number = line.Measures.length; idx4 < len4; ++idx4) {
                    const measure: GraphicalMeasure = line.Measures[idx4];
                    this.layoutFermatasOverSlurs(measure);
                    for (let idx5: number = 0, len5: number = measure.staffEntries.length; idx5 < len5; ++idx5) {
                        const graphicalStaffEntry: GraphicalStaffEntry = measure.staffEntries[idx5];
                        for (let idx6: number = 0, len6: number = graphicalStaffEntry.sourceStaffEntry.VoiceEntries.length; idx6 < len6; ++idx6) {
                            const voiceEntry: VoiceEntry = graphicalStaffEntry.sourceStaffEntry.VoiceEntries[idx6];
                            if (voiceEntry.OrnamentContainer) {
                                if (voiceEntry.hasTie() && !graphicalStaffEntry.relInMeasureTimestamp.Equals(voiceEntry.Timestamp)) {
                                    continue;
                                }
                                this.layoutOrnament(voiceEntry.OrnamentContainer, voiceEntry, graphicalStaffEntry);
                                if (!(this.staffEntriesWithOrnaments.indexOf(graphicalStaffEntry) !== -1)) {
                                    this.staffEntriesWithOrnaments.push(graphicalStaffEntry);
                                }
                            }
                        }
                    }
                }
            }
        }
        if (this.rules.RenderMeasureNumbers) {
            for (const system of this.musicSystems) {
                this.raiseMeasureNumbersOverRaisedMarks(system);
            }
        }
    }

    /**
     * The ink of fermatas and ornaments that calculateOrnaments() raised over the slurs above (layoutFermatasOverSlurs(),
     * layoutOrnament()), in units relative to its staff line, at its raised place.
     */
    protected marksRaisedOverSlurs: { staffLine: StaffLine, left: number, right: number, top: number, bottom: number }[] = [];

    /**
     * The ink of the fermatas and ornaments above the notes of the staff line where they are drawn (raised over a slur or not),
     * in units relative to the staff line, for raiseMeasureNumbersOverRaisedMarks(). The VexFlow calculator knows the ink; none here.
     */
    protected measureMarkInk(staffLine: StaffLine): { staffLine: StaffLine, left: number, right: number, top: number, bottom: number }[] {
        return [];
    }

    /**
     * Measure numbers are placed before the ornaments (calculateMeasureNumberPlacement(), calculateMeasureNumberSkyline()),
     * so a fermata or an ornament raised over a slur at the measure's start could go into the number (Giordani, Caro mio
     * ben, voice m29: the fermata over the slur from its note). Raise the number over such ink under it, by
     * [[measureNumberSlurClearance]], as over a slur (raiseMeasureNumberOverSlurs()), and reserve its new place.
     * The number is placed at the measure's start, where the ink of a fermata over the measure's first note can stand beside it
     * at its height, touching it (Bellini, Per pietà, bell'idol mio, piano m63): ink within measureNumberInkSide of the number's
     * margins counts too (measureMarkInk()). Same as osmd-dart.
     */
    private raiseMeasureNumbersOverRaisedMarks(musicSystem: MusicSystem): void {
        const staffLine: StaffLine = this.measureNumberStaffLine(musicSystem);
        if (!staffLine) {
            return;
        }
        const marks: { staffLine: StaffLine, left: number, right: number, top: number, bottom: number }[] = [
            ...this.marksRaisedOverSlurs.filter(mark => mark.staffLine === staffLine),
            ...this.measureMarkInk(staffLine),
        ];
        if (marks.length === 0) {
            return;
        }
        const clearance: number = MusicSheetCalculator.measureNumberClearance;
        const side: number = this.measureNumberInkSide;
        for (const label of musicSystem.MeasureNumberLabels) {
            const box: BoundingBox = label.PositionAndShape;
            const left: number = box.RelativePosition.x + box.BorderMarginLeft - staffLine.PositionAndShape.RelativePosition.x - side;
            const right: number = box.RelativePosition.x + box.BorderMarginRight - staffLine.PositionAndShape.RelativePosition.x + side;
            let markTop: number = Number.POSITIVE_INFINITY;
            for (const mark of marks) {
                if (mark.right < left || mark.left > right) {
                    continue;
                }
                // a number clear over the mark or clear under it stays
                if (box.RelativePosition.y + box.BorderMarginBottom <= mark.top - clearance ||
                    box.RelativePosition.y + box.BorderMarginTop >= mark.bottom + clearance) {
                    continue;
                }
                markTop = Math.min(markTop, mark.top);
            }
            if (markTop === Number.POSITIVE_INFINITY) {
                continue;
            }
            const shift: number = box.RelativePosition.y + box.BorderMarginBottom - (markTop - clearance);
            box.RelativePosition = new PointF2D(box.RelativePosition.x, box.RelativePosition.y - shift);
            staffLine.SkyBottomLineCalculator.updateSkyLineInRange(left + side, right - side, box.RelativePosition.y + box.BorderMarginTop);
        }
    }

    /**
     * Where a fingering goes: above or below its note as the MusicXML's placement attribute says (if FingeringPositionFromXML),
     * else as FingeringPosition says, which for AboveOrBelow is above in the upper staff of an instrument, below in the others.
     * So e.g. in a piano's lower staff, the right hand's fingerings can go above, the left hand's below.
     */
    private getFingeringPlacement(measure: GraphicalMeasure, fingering: TechnicalInstruction): PlacementEnum {
        if (fingering.placement === PlacementEnum.Above || fingering.placement === PlacementEnum.Below) {
            return fingering.placement; // (only set if FingeringPositionFromXML, see ArticulationReader.createTechnicalInstruction())
        }
        return VexFlowHarmonicGlyph.fingeringSide(measure, this.rules);
    }

    /**
     * Whether a fingering without a placement is of the lower (stem down) of two voices that both have one at this time, on an
     * instrument with one staff. It goes below the staff then, by its own voice, as printed: over the upper voice's fingering (and
     * its trill) nothing said which digit is whose (Hoffmeister, Viola Concerto in D I m214: 1 and 3 over the third tr). A
     * piano's staves keep each hand's fingerings on one side. Same as osmd-dart.
     */
    private isFingeringOfLowerVoice(gse: GraphicalStaffEntry, fingering: TechnicalInstruction): boolean {
        const own: VoiceEntry = fingering.sourceNote?.ParentVoiceEntry;
        if (fingering.placement === PlacementEnum.Above || fingering.placement === PlacementEnum.Below || !own || own.IsGrace ||
            own.WantedStemDirection !== StemDirectionType.Down || gse.sourceStaffEntry?.ParentStaff?.ParentInstrument?.Staves.length !== 1) {
            return false;
        }
        return gse.graphicalVoiceEntries.some(({ parentVoiceEntry: other }: GraphicalVoiceEntry) =>
            other !== own && !other.IsGrace && other.WantedStemDirection === StemDirectionType.Up &&
            other.TechnicalInstructions.some((instruction: TechnicalInstruction) =>
                instruction.type === TechnicalInstructionType.Fingering && instruction.placement !== PlacementEnum.Below));
    }

    /**
     * Creates the labels of the fingerings above or below the notes (GraphicalStaffEntry.FingeringEntries), or removes
     * the ones of the layout before when they aren't drawn anymore (EngravingRules.RenderFingerings off, e.g. by
     * osmd.setOptions({drawFingerings: false}) after a render), or are drawn left or right of the notes instead.
     */
    public calculateFingerings(): void {
        if (!this.rules.RenderFingerings || this.rules.FingeringPosition === PlacementEnum.Left ||
            this.rules.FingeringPosition === PlacementEnum.Right) {
            for (const system of this.musicSystems) {
                for (const line of system.StaffLines) {
                    for (const measure of line.Measures) {
                        for (const gse of measure.staffEntries) {
                            if (gse.FingeringEntries.length > 0) {
                                gse.FingeringEntries = [];
                            }
                        }
                    }
                }
            }
            return;
        }
        for (const system of this.musicSystems) {
            for (const line of system.StaffLines) {
                for (const measure of line.Measures) {
                    if (measure.isTabMeasure && !this.rules.TabFingeringsRendered) {
                        continue; // don't duplicate fingerings into tab measures. tab notes are already
                    }
                    for (const gse of measure.staffEntries) {
                        gse.FingeringEntries = [];
                        if (measure.NotesAreAbbreviated) {
                            continue; // Fingerings belong to notes replaced by the repeat sign.
                        }
                        const staffEntryPositionX: number = gse.PositionAndShape.RelativePosition.x +
                            measure.PositionAndShape.RelativePosition.x;
                        const fingerings: TechnicalInstruction[] = [];
                        const signs: TechnicalInstruction[] = [];
                        const technicalTexts: TechnicalInstruction[] = [];
                        // how many of its note's fingerings are above a thumb, harmonic or bow sign
                        const fingeringsAbove: Map<TechnicalInstruction, number> = new Map<TechnicalInstruction, number>();
                        // the x of each fingering (relative to the staff line, like staffEntryPositionX): the centre of the column of note
                        //   heads its note is drawn in (GraphicalVoiceEntry.noteHeadsCenterX), not the staff entry's x, which is the middle of
                        //   the voice entry reaching the farthest right (e.g. moved aside from another voice's notes, or with a flag). So a
                        //   fingering follows its note, and the fingerings of a chord, or of voices drawn in one column, stand in one column,
                        //   also where a second displaces a note head beside the others.
                        const fingeringPositionsX: Map<TechnicalInstruction, number> = new Map<TechnicalInstruction, number>();
                        for (const voiceEntry of gse.graphicalVoiceEntries) {
                            // a grace note's fingering is drawn beside its note head (VexFlowMeasure.createFingerings()), unless the
                            //   XML places it above or below: then it is a label over or under the staff in the grace note's
                            //   column, like the other notes' fingerings (TechnicalInstruction.IsPlacedAboveOrBelow). Drawn at the
                            //   head, it stood on the ledger lines of a grace note outside the staff.
                            const isGrace: boolean = voiceEntry.parentVoiceEntry.IsGrace;
                            const positionX: number = voiceEntry.noteHeadsCenterX === undefined ? staffEntryPositionX :
                                staffEntryPositionX + voiceEntry.PositionAndShape.RelativePosition.x + voiceEntry.noteHeadsCenterX;
                            // Sibelius: can have multiple fingerings per note, so we need to check voice entry instructions, not note.Fingering
                            for (const instruction of voiceEntry.parentVoiceEntry.TechnicalInstructions) {
                                if (instruction.type === TechnicalInstructionType.Fingering &&
                                    (isGrace ? instruction.IsPlacedAboveOrBelow : !instruction.SideOfHead)) {
                                    // (one at the side of its head: VexFlowMeasure.createFingeringsBesideHeads())
                                    fingerings.push(instruction);
                                    fingeringPositionsX.set(instruction, positionX +
                                        (instruction.IsPlacedAboveOrBelow ? instruction.RelativeX ?? 0 : 0));
                                }
                            }
                            if (isGrace) {
                                continue;
                            }
                            // the thumb position signs of the voice entry's notes, in its column, outside its fingerings (placed
                            //   after them): one on each side the XML places them on (a double stop's lower note has its thumb
                            //   below: it was drawn above, or not at all next to the upper note's), on the rules' side without a
                            //   placement. Likewise the harmonic and bow signs outside a fingering or thumb sign
                            //   (VexFlowHarmonicGlyph.outsideFingerings()).
                            //   As osmd_dart.
                            const signSides: Set<string> = new Set<string>();
                            const labelSigns: OtherTechnical[] =
                                VexFlowHarmonicGlyph.outsideFingerings(voiceEntry.parentVoiceEntry, measure, this.rules);
                            const signNotes: GraphicalNote[] = voiceEntry.notes.slice();
                            if (labelSigns.some((sign: OtherTechnical) => sign.IsBow)) {
                                // in the XML's order (the graphical notes are sorted by pitch): a bow at the chord's first note is
                                //   outside the signs of the others
                                const sourceNotes: Note[] = voiceEntry.parentVoiceEntry.Notes;
                                signNotes.sort((a: GraphicalNote, b: GraphicalNote) =>
                                    sourceNotes.indexOf(a.sourceNote) - sourceNotes.indexOf(b.sourceNote));
                            }
                            for (const note of signNotes) {
                                for (const technical of note.sourceNote.OtherTechnicals) {
                                    if (!technical.IsThumbPosition && !labelSigns.includes(technical)) {
                                        continue;
                                    }
                                    const sign: TechnicalInstruction = new TechnicalInstruction();
                                    sign.type = TechnicalInstructionType.Fingering;
                                    sign.value = VexFlowBowGlyph.labelTextOf(technical);
                                    sign.placement = technical.IsBow ? VexFlowHarmonicGlyph.sideOf(technical) :
                                        technical.Placement === PlacementEnum.Above || technical.Placement === PlacementEnum.Below ?
                                        technical.Placement : this.getFingeringPlacement(measure, sign);
                                    const key: string = sign.value + sign.placement;
                                    if (signSides.has(key)) {
                                        continue;
                                    }
                                    signSides.add(key);
                                    sign.sourceNote = note.sourceNote;
                                    signs.push(sign);
                                    if (technical.FingeringsAbove !== undefined) {
                                        fingeringsAbove.set(sign, technical.FingeringsAbove);
                                    }
                                    fingeringPositionsX.set(sign, positionX);
                                }
                            }
                            // the other-technicals given as text (a string or position: "II", "A", "2ª"), in the note's column
                            //   like a fingering, outside its fingerings and thumb sign, on the side the XML gives. They were not
                            //   drawn. As osmd_dart.
                            for (const note of voiceEntry.notes) {
                                for (const technical of note.sourceNote.OtherTechnicals) {
                                    if (!technical.IsText) {
                                        continue;
                                    }
                                    const text: TechnicalInstruction = new TechnicalInstruction();
                                    text.type = TechnicalInstructionType.Fingering;
                                    text.value = technical.Text;
                                    text.placement = technical.Placement === PlacementEnum.Above || technical.Placement === PlacementEnum.Below ?
                                        technical.Placement : this.getFingeringPlacement(measure, text);
                                    text.sourceNote = note.sourceNote;
                                    technicalTexts.push(text);
                                    fingeringPositionsX.set(text, positionX);
                                }
                            }
                            // for (const note of voiceEntry.notes) {
                            //     const sourceNote: Note = note.sourceNote;
                            //     if (sourceNote.Fingering && !sourceNote.IsGraceNote) {
                            //         fingerings.push(sourceNote.Fingering);
                            //     }
                            // }
                        }
                        // the fingerings above and those below are stacked separately, each group from the staff outward
                        const placements: PlacementEnum[] = fingerings.map((fingering: TechnicalInstruction) =>
                            this.isFingeringOfLowerVoice(gse, fingering) ? PlacementEnum.Below :
                                this.getFingeringPlacement(measure, fingering));
                        const sides: Set<PlacementEnum> = new Set(placements);
                        // the signs and texts outside the fingerings of their side: the thumb, harmonic and bow signs, then the texts
                        const outside: TechnicalInstruction[] = [...signs, ...technicalTexts];
                        for (const mark of outside) {
                            sides.add(mark.placement); // also without fingerings on that side
                        }
                        for (const placement of sides) {
                            const placed: TechnicalInstruction[] = fingerings.filter((fingering: TechnicalInstruction, index: number) =>
                                placements[index] === placement);
                            this.placeFingerings(placed, placement, fingeringPositionsX, gse, line,
                                                 outside.filter((mark: TechnicalInstruction) => mark.placement === placement), fingeringsAbove);
                        }
                    }
                }
            }
        }
    }

    /**
     * Whether the fingerings of one side are a stack printed at one note, in the XML from the top down (e.g. "3" over "0"): all are
     * the same note's, and it isn't a chord whose fingerings an exporter wrote on one of its notes: the note is alone, or has a thumb
     * sign, or another note has a fingering or thumb sign of its own.
     */
    private areStackedOnOneNote(fingerings: TechnicalInstruction[], outside: TechnicalInstruction[],
                                fingeringsAbove: Map<TechnicalInstruction, number>): boolean {
        const note: Note = fingerings[0]?.sourceNote;
        if (fingerings.length < 2 || !note || fingerings.some((other: TechnicalInstruction) => other.sourceNote !== note)) {
            return false;
        }
        const voiceEntry: VoiceEntry = note.ParentVoiceEntry;
        return voiceEntry.Notes.length < 2 ||
            outside.some((mark: TechnicalInstruction) => mark.value === VexFlowThumbPositionGlyph.LabelText &&
                fingeringsAbove.has(mark) && mark.sourceNote === note) ||
            voiceEntry.TechnicalInstructions.some((other: TechnicalInstruction) =>
                other.type === TechnicalInstructionType.Fingering && other.sourceNote !== note) ||
            voiceEntry.Notes.some((other: Note) => other !== note &&
                other.OtherTechnicals.some((mark: OtherTechnical) => mark.IsThumbPosition));
    }

    /** Whether the XML gives each fingering of one side a height of its own (TechnicalInstruction.DefaultY). They are stacked in
     *  that order then, not in the pitch order of their notes: an edition can print them the other way round (Arends, Viola
     *  Concertino Op. 7 m105: 1 over 3 at C5 B5). As osmd_dart. */
    private haveDifferentHeights(fingerings: TechnicalInstruction[]): boolean {
        return fingerings.length > 1 && fingerings.every((fingering: TechnicalInstruction) => fingering.DefaultY !== undefined) &&
            new Set<number>(fingerings.map((fingering: TechnicalInstruction) => fingering.DefaultY)).size === fingerings.length;
    }

    /**
     * Places the fingerings of a staff entry that go on one side of the staff (see getFingeringPlacement()) as labels, stacked from
     * the notes outward on the sky or bottom line, and adds them to the staff entry's FingeringEntries.
     * @param fingerings the fingerings on that side, in XML order
     * @param positionsX the x of each fingering, relative to the staff line (see calculateFingerings())
     * @param outside the thumb position, harmonic and bow signs and other-technical texts on that side, placed after (outside) the
     *   fingerings, but a sign at its place among those of its note (a bow outside those of its chord)
     * @param fingeringsAbove how many of its note's fingerings are above a sign
     */
    private placeFingerings(fingerings: TechnicalInstruction[], placement: PlacementEnum, positionsX: Map<TechnicalInstruction, number>,
                            gse: GraphicalStaffEntry, line: StaffLine, outside: TechnicalInstruction[] = [],
                            fingeringsAbove: Map<TechnicalInstruction, number> = new Map<TechnicalInstruction, number>()): void {
        const skybottomcalculator: SkyBottomLineCalculator = line.SkyBottomLineCalculator;
        const inXmlOrder: TechnicalInstruction[] = fingerings.slice();
        if (this.areStackedOnOneNote(fingerings, outside, fingeringsAbove)) {
            // from the top down in the XML: from the notes outward above them
            if (placement === PlacementEnum.Above) {
                fingerings.reverse();
            }
        } else if (this.haveDifferentHeights(fingerings)) {
            // as printed: from the lowest up above the notes, from the highest down below them
            const order: number = placement === PlacementEnum.Above ? 1 : -1;
            fingerings.sort((a: TechnicalInstruction, b: TechnicalInstruction) => order * (a.DefaultY - b.DefaultY));
        } else if (fingerings.length > 1) {
            // const isBulkFingering: boolean = fingerings.last().sourceNote === fingerings[0].sourceNote;
            //   // bulk fingering = more than one fingering per note given in MusicXML. (some programs export like this sometimes)
            // console.log("isBulkFingering: " + isBulkFingering);
            const distinctPitchedNotes: boolean = fingerings.every(
                (fingering: TechnicalInstruction, index: number) => fingering.sourceNote?.Pitch !== undefined &&
                    fingerings.findIndex((other: TechnicalInstruction) => other.sourceNote === fingering.sourceNote) === index);
            if (distinctPitchedNotes) {
                // stack fingerings in the pitch order of their notes, mirroring the chord (lowest note's fingering at the bottom).
                //   sorting handles notes collected from multiple voices, which are not necessarily in pitch order.
                fingerings.sort((a: TechnicalInstruction, b: TechnicalInstruction) =>
                    a.sourceNote.Pitch.getHalfTone() - b.sourceNote.Pitch.getHalfTone());
                if (placement === PlacementEnum.Below) {
                    fingerings.reverse();
                }
            } else {
                // fallback for bulk fingerings (multiple per note) or unpitched notes: keep XML order, with heuristics
                if (placement === PlacementEnum.Below) {
                    fingerings.reverse();
                }
                let topNote: Note;
                for (const gve of gse.graphicalVoiceEntries) {
                    for (const note of gve.notes) {
                        if (!topNote || note.sourceNote.Pitch?.getHalfTone() > topNote.Pitch?.getHalfTone()) {
                            topNote = note.sourceNote;
                        }
                    }
                }
                if (fingerings[0].sourceNote === topNote && placement === PlacementEnum.Above) {
                    // || fingerings[0].sourceNote === topNote && placement === PlacementEnum.Below && isBulkFingering // doesn't seem necessary
                    fingerings.reverse();
                }
            }
        }
        // the signs of a note are in the XML's order from the top down: the innermost first, a later one goes outside those before it
        const signs: TechnicalInstruction[] = outside.filter((mark: TechnicalInstruction) => fingeringsAbove.has(mark));
        if (placement === PlacementEnum.Above) {
            signs.reverse();
        }
        for (const mark of [...signs, ...outside.filter((other: TechnicalInstruction) => !fingeringsAbove.has(other))]) {
            const above: number = fingeringsAbove.get(mark);
            const own: TechnicalInstruction[] = inXmlOrder.filter((fingering: TechnicalInstruction) => fingering.sourceNote === mark.sourceNote);
            if (above === undefined || own.length === 0) {
                fingerings.push(mark);
                continue;
            }
            // a sign at its place among its note's fingerings: inside those that are further out than it in the XML
            //   (counted over both sides)
            const allOfNote: TechnicalInstruction[] = mark.sourceNote.ParentVoiceEntry.TechnicalInstructions.filter(
                (instruction: TechnicalInstruction) => instruction.type === TechnicalInstructionType.Fingering &&
                    instruction.sourceNote === mark.sourceNote);
            const furtherOut: TechnicalInstruction[] = own.filter((fingering: TechnicalInstruction) =>
                allOfNote.indexOf(fingering) < above === (placement === PlacementEnum.Above));
            const isBow: boolean = mark.value === VexFlowBowGlyph.DownBow.LabelText || mark.value === VexFlowBowGlyph.UpBow.LabelText;
            const last: number = Math.max(...fingerings.map((other: TechnicalInstruction, index: number) =>
                other.sourceNote === mark.sourceNote ||
                isBow && other.sourceNote.ParentVoiceEntry === mark.sourceNote.ParentVoiceEntry ? index : -1));
            fingerings.splice(furtherOut.length > 0 ?
                Math.min(...furtherOut.map((fingering: TechnicalInstruction) => fingerings.indexOf(fingering))) : last + 1, 0, mark);
        }
        // A grace note's fingering stands beside those of the main notes, in their row ("1 3" under a grace note and its main
        //   note), not stacked on them: the two columns are close, so the skyline under the one label already holds the other.
        //   So the grace notes' fingerings are placed first, and are written into the sky/bottom line after the others.
        //   (Stacked like any fingerings: those of grace notes among themselves, and one right over or under a main note's.)
        const isOfGraceNote: (fingering: TechnicalInstruction) => boolean =
            (fingering: TechnicalInstruction) => fingering.sourceNote?.ParentVoiceEntry?.IsGrace === true;
        const ofMainNotes: TechnicalInstruction[] = fingerings.filter((fingering: TechnicalInstruction) => !isOfGraceNote(fingering));
        if (ofMainNotes.length < fingerings.length) {
            const ofGraceNotes: TechnicalInstruction[] = fingerings.filter(isOfGraceNote);
            fingerings.length = 0;
            fingerings.push(...ofGraceNotes, ...ofMainNotes);
        }
        const besideMainNotes: { start: number, end: number, edge: number }[] = [];
        const besideMainNotesEdges: number[] = [];
        // the edges (away from the staff) of the fingerings placed so far, as written into the sky/bottom line
        const fingeringEdges: number[] = [];
        // those of a sign: its outline, without the room a digit's text box has
        const signEdges: number[] = [];
        // Fingerings moved apart by their relative-x stand in one row, as printed ("0 4", "0 1" under two notes: Arends, Concertino
        //   op. 7, Viola m106 and m107), at the edge of the notes under all of them. As osmd-dart.
        const row: TechnicalInstruction[] = ofMainNotes.filter((fingering: TechnicalInstruction) => fingering.RelativeX &&
            ofMainNotes.some((other: TechnicalInstruction) => other.RelativeX && other !== fingering &&
                Math.abs(positionsX.get(other) - positionsX.get(fingering)) >= 0.9));
        let rowEdge: number = undefined;
        for (const fingering of fingerings) {
            const positionX: number = positionsX.get(fingering);
            const alignment: TextAlignmentEnum =
                placement === PlacementEnum.Above ? TextAlignmentEnum.CenterBottom : TextAlignmentEnum.CenterTop;
            // a finger substitution: the two digits side by side under one small arc ("1 2")
            const label: Label = new Label(
                fingering.substitution ? `${fingering.value} ${fingering.substitution}` : fingering.value, alignment);
            const gLabel: GraphicalLabel = new GraphicalLabel(
                label, this.rules.FingeringTextSize, label.textAlignment, this.rules, line.PositionAndShape);
            gLabel.SVGClass = "osmd-fingering";
            if (fingering.fontFamily) {
                label.fontFamily = fingering.fontFamily;
            }
            // before reading the skyline in the label's margin box: a new label has no borders (a range of no width)
            gLabel.setLabelPositionAndShapeBorders();
            // the room for the arc over the digits: the label's box reaches that much higher than its text
            const arcRoom: number = fingering.substitution ? GraphicalLabel.ArcOverRoom : 0;
            if (arcRoom) {
                gLabel.ArcOver = true;
                gLabel.PositionAndShape.BorderTop -= arcRoom;
                gLabel.PositionAndShape.BorderMarginTop -= arcRoom;
            }
            const sign: FingeringSignGlyph = VexFlowBowGlyph.signOfLabel(fingering.value);
            const isSign: boolean = sign !== undefined;
            if (isSign) {
                // the sign's box, not the text's (it is drawn as a glyph)
                const box: BoundingBox = gLabel.PositionAndShape;
                const halfWidth: number = sign.Width / 2;
                const height: number = sign.Height;
                const above: boolean = placement === PlacementEnum.Above;
                box.BorderLeft = box.BorderMarginLeft = -halfWidth;
                box.BorderRight = box.BorderMarginRight = halfWidth;
                box.BorderTop = box.BorderMarginTop = above ? -height : 0;
                box.BorderBottom = box.BorderMarginBottom = above ? 0 : height;
            }
            const marginLeft: number = positionX + gLabel.PositionAndShape.BorderMarginLeft;
            const marginRight: number = positionX + gLabel.PositionAndShape.BorderMarginRight;
            // (the read also takes the sample after the margin box, which reaches the stem at the right of
            //   a note head with its stem up, see getSkyLineMinInRange())
            let skybottomFurthest: number = undefined;
            if (placement === PlacementEnum.Above) {
                // (a note with its stem down has none at its right: there that sample is only the next note's. Hoffmeister, Viola
                //   Concerto in D I m214: the 1 of the G4 went up beside the fingering over the tr of the A4 after it.)
                const stemDown: boolean = fingering.sourceNote?.ParentVoiceEntry?.WantedStemDirection === StemDirectionType.Down;
                skybottomFurthest = stemDown ? skybottomcalculator.getSkyLineMinForLabel(marginLeft, marginRight) :
                    skybottomcalculator.getSkyLineMinInRange(marginLeft, marginRight);
            } else {
                skybottomFurthest = skybottomcalculator.getBottomLineMaxInRange(marginLeft, marginRight);
            }
            const labelWidth: number = gLabel.PositionAndShape.BorderRight - gLabel.PositionAndShape.BorderLeft;
            if (row.includes(fingering)) {
                if (rowEdge === undefined) {
                    const rowXs: number[] = row.map((other: TechnicalInstruction) => positionsX.get(other));
                    const from: number = Math.min(...rowXs) + gLabel.PositionAndShape.BorderMarginLeft;
                    const to: number = Math.max(...rowXs) + gLabel.PositionAndShape.BorderMarginRight;
                    rowEdge = placement === PlacementEnum.Above ? skybottomcalculator.getSkyLineMinInRange(from, to) :
                        skybottomcalculator.getBottomLineMaxInRange(from, to);
                }
                skybottomFurthest = rowEdge;
            }
            const besideMainNote: boolean = isOfGraceNote(fingering) &&
                ofMainNotes.every((other: TechnicalInstruction) => Math.abs(positionsX.get(other) - positionX) >= labelWidth);
            if (isOfGraceNote(fingering)) {
                // on the grace notes' fingerings placed before that aren't in the sky/bottom line yet
                for (const placed of besideMainNotes) {
                    if (placed.start < marginRight && placed.end > marginLeft) {
                        skybottomFurthest = placement === PlacementEnum.Above ?
                            Math.min(skybottomFurthest, placed.edge) : Math.max(skybottomFurthest, placed.edge);
                    }
                }
            }
            // stacked on a fingering placed before (the sky/bottom line under the label is its edge), e.g. in the column of a
            //   chord: at the stacking distance, else at the distance to the notes, like the first fingering of each column
            const stacked: boolean = fingeringEdges.includes(skybottomFurthest) ||
                isOfGraceNote(fingering) && besideMainNotesEdges.includes(skybottomFurthest);
            let yShift: number = 0;
            if (!stacked) {
                yShift += this.rules.FingeringOffsetY;
                if (placement === PlacementEnum.Above) {
                    yShift += 0.1; // above fingerings are a bit closer to the notes than below ones for some reason
                }
            } else if (!signEdges.includes(skybottomFurthest)) {
                yShift += this.rules.FingeringPaddingY;
            }
            if (isSign) {
                yShift += VexFlowThumbPositionGlyph.Gap;
            }
            if (placement === PlacementEnum.Above) {
                yShift *= -1;
            } else {
                yShift += arcRoom; // (the text hangs from the label's position: the arc is between it and the notes)
            }
            gLabel.PositionAndShape.RelativePosition.y += skybottomFurthest + yShift;
            gLabel.PositionAndShape.RelativePosition.x = positionX;
            gLabel.PositionAndShape.calculateBoundingBox();
            gLabel.sourceNote = fingering.sourceNote;
            gse.FingeringEntries.push(gLabel);
            const start: number = gLabel.PositionAndShape.RelativePosition.x + gLabel.PositionAndShape.BorderLeft;
            //start -= line.PositionAndShape.RelativePosition.x;
            const end: number = start - gLabel.PositionAndShape.BorderLeft + gLabel.PositionAndShape.BorderRight;
            if (placement === PlacementEnum.Above) {
                const top: number = gLabel.PositionAndShape.RelativePosition.y + gLabel.PositionAndShape.BorderTop; // BorderMarginTop too much
                if (besideMainNote) {
                    besideMainNotes.push({ start, end, edge: top });
                    besideMainNotesEdges.push(top);
                } else {
                    skybottomcalculator.updateSkyLineInRange(start, end, top);
                    fingeringEdges.push(top);
                    if (isSign) {
                        signEdges.push(top);
                    }
                }
            } else if (placement === PlacementEnum.Below) {
                const bottom: number = gLabel.PositionAndShape.RelativePosition.y + gLabel.PositionAndShape.BorderBottom;
                if (besideMainNote) {
                    besideMainNotes.push({ start, end, edge: bottom });
                    besideMainNotesEdges.push(bottom);
                } else {
                    skybottomcalculator.updateBottomLineInRange(start, end, bottom);
                    fingeringEdges.push(bottom);
                    if (isSign) {
                        signEdges.push(bottom);
                    }
                }
            }
        }
        for (const placed of besideMainNotes) {
            if (placement === PlacementEnum.Above) {
                skybottomcalculator.updateSkyLineInRange(placed.start, placed.end, placed.edge);
            } else {
                skybottomcalculator.updateBottomLineInRange(placed.start, placed.end, placed.edge);
            }
        }
    }

    private optimizeRestPlacement(): void {
        for (let idx2: number = 0, len2: number = this.musicSystems.length; idx2 < len2; ++idx2) {
            const system: MusicSystem = this.musicSystems[idx2];
            for (let idx3: number = 0, len3: number = system.StaffLines.length; idx3 < len3; ++idx3) {
                const line: StaffLine = system.StaffLines[idx3];
                for (let idx4: number = 0, len4: number = line.Measures.length; idx4 < len4; ++idx4) {
                    const measure: GraphicalMeasure = line.Measures[idx4];
                    for (let idx5: number = 0, len5: number = measure.staffEntries.length; idx5 < len5; ++idx5) {
                        const graphicalStaffEntry: GraphicalStaffEntry = measure.staffEntries[idx5];
                        this.optimizeRestNotePlacement(graphicalStaffEntry, measure);
                    }
                }
            }
        }
    }

    private calculateTwoRestNotesPlacementWithCollisionDetection(graphicalStaffEntry: GraphicalStaffEntry): void {
        const firstRestNote: GraphicalNote = graphicalStaffEntry.graphicalVoiceEntries[0].notes[0];
        const secondRestNote: GraphicalNote = graphicalStaffEntry.graphicalVoiceEntries[1].notes[0];
        secondRestNote.PositionAndShape.RelativePosition = new PointF2D(0.0, 2.5);
        graphicalStaffEntry.PositionAndShape.calculateAbsolutePositionsRecursiveWithoutTopelement();
        firstRestNote.PositionAndShape.computeNonOverlappingPositionWithMargin(
            graphicalStaffEntry.PositionAndShape, ColDirEnum.Up,
            new PointF2D(0.0, secondRestNote.PositionAndShape.RelativePosition.y)
        );
        const relative: PointF2D = firstRestNote.PositionAndShape.RelativePosition;
        relative.y -= 1.0;
        firstRestNote.PositionAndShape.RelativePosition = relative;
        graphicalStaffEntry.PositionAndShape.calculateBoundingBox();
    }

    private calculateRestNotePlacementWithCollisionDetectionFromGraphicalNote(graphicalStaffEntry: GraphicalStaffEntry): void {
        let restNote: GraphicalNote;
        let graphicalNotes: GraphicalNote[];
        if (graphicalStaffEntry.graphicalVoiceEntries[0].notes[0].sourceNote.isRest()) {
            restNote = graphicalStaffEntry.graphicalVoiceEntries[0].notes[0];
            graphicalNotes = graphicalStaffEntry.graphicalVoiceEntries[1].notes;
        } else {
            graphicalNotes = graphicalStaffEntry.graphicalVoiceEntries[0].notes;
            restNote = graphicalStaffEntry.graphicalVoiceEntries[1].notes[0];
        }
        //restNote.parallelVoiceEntryNotes = graphicalNotes; // TODO maybe save potentially colliding notes, check them in VexFlowConverter.StaveNote
        let collision: boolean = false;
        graphicalStaffEntry.PositionAndShape.calculateAbsolutePositionsRecursiveWithoutTopelement();
        for (let idx: number = 0, len: number = graphicalNotes.length; idx < len; ++idx) {
            const graphicalNote: GraphicalNote = graphicalNotes[idx];
            if (restNote.PositionAndShape.marginCollisionDetection(graphicalNote.PositionAndShape)) {
                // TODO bounding box of graphical note isn't set correctly yet.
                // we could do manual collision checking here
                collision = true;
                break;
            }
        }
        if (collision) {
            if (restNote.sourceNote.ParentVoiceEntry.ParentVoice instanceof LinkedVoice) {
                const bottomBorder: number = graphicalNotes[0].PositionAndShape.BorderMarginBottom + graphicalNotes[0].PositionAndShape.RelativePosition.y;
                restNote.PositionAndShape.RelativePosition = new PointF2D(0.0, bottomBorder - restNote.PositionAndShape.BorderMarginTop + 0.5);
            } else {
                const last: GraphicalNote = graphicalNotes[graphicalNotes.length - 1];
                const topBorder: number = last.PositionAndShape.BorderMarginTop + last.PositionAndShape.RelativePosition.y;
                if (graphicalNotes[0].sourceNote.ParentVoiceEntry.ParentVoice instanceof LinkedVoice) {
                    restNote.PositionAndShape.RelativePosition = new PointF2D(0.0, topBorder - restNote.PositionAndShape.BorderMarginBottom - 0.5);
                } else {
                    const bottomBorder: number = graphicalNotes[0].PositionAndShape.BorderMarginBottom + graphicalNotes[0].PositionAndShape.RelativePosition.y;
                    if (bottomBorder < 2.0) {
                        restNote.PositionAndShape.RelativePosition = new PointF2D(0.0, bottomBorder - restNote.PositionAndShape.BorderMarginTop + 0.5);
                    } else {
                        restNote.PositionAndShape.RelativePosition = new PointF2D(0.0, topBorder - restNote.PositionAndShape.BorderMarginBottom - 0.0);
                    }
                }
            }
        }
        graphicalStaffEntry.PositionAndShape.calculateBoundingBox();
    }

    private calculateTieCurves(): void {
        for (const musicSystem of this.musicSystems) {
            for (const staffLine of musicSystem.StaffLines) {
                for (const measure of staffLine.Measures) {
                    for (const staffEntry of measure.staffEntries) {
                        for (const graphicalTie of staffEntry.GraphicalTies) {
                            if (graphicalTie.StartNote !== undefined && graphicalTie.StartNote.parentVoiceEntry.parentStaffEntry === staffEntry) {
                                // (a tie without an end note, see tieContinuesAfterRepeat(), is drawn to the end of its staff)
                                // A tie is split into two stubs at a system break, each staff line getting the half at its own
                                //   note. A tie to another staff of the instrument in the same system is one curve between the
                                //   placed staves (CrossStaffCurve, layoutCrossStaffTie()).
                                const startLine: StaffLine = graphicalTie.StartNote.parentVoiceEntry.parentStaffEntry.parentMeasure.ParentStaffLine;
                                const endLine: StaffLine = graphicalTie.EndNote?.parentVoiceEntry.parentStaffEntry.parentMeasure.ParentStaffLine;
                                const tieIsAtSystemBreak: boolean = graphicalTie.EndNote !== undefined && startLine !== endLine;
                                if (tieIsAtSystemBreak && endLine && startLine.ParentMusicSystem === endLine.ParentMusicSystem) {
                                    this.layoutCrossStaffTie(graphicalTie);
                                    continue;
                                }
                                this.layoutGraphicalTie(graphicalTie, tieIsAtSystemBreak, measure.ParentStaff.isTab);
                            }
                        }
                        if (!measure.ParentStaff.isTab) {
                            for (const graphicalVoiceEntry of staffEntry.graphicalVoiceEntries) {
                                for (const graphicalNote of graphicalVoiceEntry.notes) {
                                    if (graphicalNote.sourceNote.TieStopWithoutStartDirection !== undefined) {
                                        this.layoutTieWithoutStartNote(graphicalNote);
                                    }
                                    if (graphicalNote.sourceNote.LetRingDirection !== undefined) {
                                        this.layoutLetRingTie(graphicalNote);
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    private calculateLyricsPosition(): void {
        const lyricStaffEntriesMap: Map<StaffLine, GraphicalStaffEntry[]> = new Map<StaffLine, GraphicalStaffEntry[]>();
        // sort the lyriceVerseNumbers for every Instrument that has Lyrics
        for (let idx: number = 0, len: number = this.graphicalMusicSheet.ParentMusicSheet.Instruments.length; idx < len; ++idx) {
            const instrument: Instrument = this.graphicalMusicSheet.ParentMusicSheet.Instruments[idx];
            if (instrument.HasLyrics && instrument.LyricVersesNumbers.length > 0) {
                instrument.LyricVersesNumbers.sort();
            }
        }
        this.collectLyricVerseNumberFirstEntries();
        // first calc lyrics text positions
        for (let idx2: number = 0, len2: number = this.musicSystems.length; idx2 < len2; ++idx2) {
            const musicSystem: MusicSystem = this.musicSystems[idx2];
            for (let idx3: number = 0, len3: number = musicSystem.StaffLines.length; idx3 < len3; ++idx3) {
                const staffLine: StaffLine = musicSystem.StaffLines[idx3];
                const lyricsStaffEntries: GraphicalStaffEntry[] =
                    this.calculateSingleStaffLineLyricsPosition(staffLine, staffLine.ParentStaff.ParentInstrument.LyricVersesNumbers);
                lyricStaffEntriesMap.set(staffLine, lyricsStaffEntries);
            }
        }
        // then fill in the lyric word dashes and lyrics extends/underscores, once per staff line.
        //   Only after all lyrics are positioned: the dashes of a word continued in the next system take the y of its next syllable.
        for (const lyricsStaffEntries of lyricStaffEntriesMap.values()) {
            this.calculateLyricsExtendsAndDashes(lyricsStaffEntries);
        }
    }

    /**
     * This method calculates the dashes within the syllables of a LyricWord
     * @param lyricEntry
     */
    private calculateSingleLyricWord(lyricEntry: GraphicalLyricEntry, graphicalLyricWord: GraphicalLyricWord = lyricEntry.ParentLyricWord): void {
        // const skyBottomLineCalculator: SkyBottomLineCalculator = new SkyBottomLineCalculator (this.rules);
        const index: number = graphicalLyricWord.GraphicalLyricsEntries.indexOf(lyricEntry);
        let nextLyricEntry: GraphicalLyricEntry = undefined;
        if (index >= 0) {
            nextLyricEntry = graphicalLyricWord.GraphicalLyricsEntries[index + 1];
        }
        if (!nextLyricEntry) {
            return;
        }
        const startStaffLine: StaffLine = <StaffLine>lyricEntry.StaffEntryParent.parentMeasure.ParentStaffLine;
        const nextStaffLine: StaffLine = <StaffLine>nextLyricEntry.StaffEntryParent.parentMeasure.ParentStaffLine;
        // A hidden or not-yet-laid-out measure has no staff line. Its lyric
        // connector cannot be positioned in this pass, so omit it instead of
        // dereferencing an unfinished graphical measure below.
        if (!startStaffLine || !nextStaffLine ||
            startStaffLine.Measures.length === 0 || nextStaffLine.Measures.length === 0) {
            return;
        }
        const startStaffEntry: GraphicalStaffEntry = lyricEntry.StaffEntryParent;
        const endStaffentry: GraphicalStaffEntry = nextLyricEntry.StaffEntryParent;

        // the endings between them, which the verse doesn't sing: no dashes there, as between two systems
        const skippedEndings: {first: GraphicalMeasure, next: GraphicalMeasure} = this.endingsSkippedByLyricWord(lyricEntry, nextLyricEntry);

        // if on the same StaffLine
        if (!skippedEndings &&
            lyricEntry.StaffEntryParent.parentMeasure.ParentStaffLine === nextLyricEntry.StaffEntryParent.parentMeasure.ParentStaffLine) {
            // start- and End margins from the text Labels
            const startX: number = startStaffEntry.parentMeasure.PositionAndShape.RelativePosition.x +
                startStaffEntry.PositionAndShape.RelativePosition.x +
                lyricEntry.GraphicalLabel.PositionAndShape.RelativePosition.x +
                lyricEntry.GraphicalLabel.PositionAndShape.BorderMarginRight -
                lyricEntry.GraphicalLabel.CenteringXShift; // TODO not sure why this is necessary, see Christbaum measure 9+11, Land der Berge 11-12

            // (the label offset of the start syllable, but at the next syllable's grace note if it is sung on one: a syllable
            //   on a grace note is moved from its staff entry to the grace note, GraphicalLyricEntry.placeAtGraceNote())
            const endX: number = endStaffentry.parentMeasure.PositionAndShape.RelativePosition.x +
                endStaffentry.PositionAndShape.RelativePosition.x +
                lyricEntry.GraphicalLabel.PositionAndShape.RelativePosition.x - lyricEntry.GraceXShift + nextLyricEntry.GraceXShift +
                nextLyricEntry.GraphicalLabel.PositionAndShape.BorderMarginLeft;
            const y: number = lyricEntry.VerseLineY;
            let numberOfDashes: number = 1;
            if ((endX - startX) > this.rules.MinimumDistanceBetweenDashes * 3) {
                // *3: need distance between word to first dash, dash to dash, dash to next word
                numberOfDashes = Math.floor((endX - startX) / this.rules.MinimumDistanceBetweenDashes) - 1;
            }
            // check distance and create the adequate number of Dashes
            if (numberOfDashes === 1) {
                // distance between the two GraphicalLyricEntries is big for only one Dash, position in the middle
                this.calculateSingleDashForLyricWord(startStaffLine, startX, endX, y,
                    !lyricEntry.GraceXShift && !nextLyricEntry.GraceXShift);
            } else {
                // distance is big enough for more Dashes
                // calculate the adequate number of Dashes from the distance between the two LyricEntries
                // distance between the Dashes should be equal
                this.calculateDashes(startStaffLine, startX, endX, y);
            }
        } else {
            // start and end on different StaffLines
            // start margin from the text Label until the End of StaffLine
            const startX: number = startStaffEntry.parentMeasure.PositionAndShape.RelativePosition.x +
                startStaffEntry.PositionAndShape.RelativePosition.x +
                lyricEntry.GraceXShift +
                lyricEntry.GraphicalLabel.PositionAndShape.BorderMarginRight;
            const lastGraphicalMeasure: GraphicalMeasure = startStaffLine.Measures[startStaffLine.Measures.length - 1];
            let endX: number = lastGraphicalMeasure.PositionAndShape.RelativePosition.x + lastGraphicalMeasure.PositionAndShape.Size.width;
            if (skippedEndings?.first.ParentStaffLine === startStaffLine) {
                // up to the skipped ending, but at least the room of a dash after the syllable
                endX = Math.max(skippedEndings.first.PositionAndShape.RelativePosition.x, startX + 0.8);
            }
            let y: number = lyricEntry.VerseLineY;

            // calculate Dashes for the first StaffLine
            this.calculateDashes(startStaffLine, startX, endX, y);

            // calculate Dashes for the second StaffLine (only if endStaffEntry isn't the first StaffEntry of the StaffLine),
            //   or from the ending after the skipped ones
            const secondMeasure: GraphicalMeasure = skippedEndings?.next.ParentStaffLine === nextStaffLine ?
                skippedEndings.next : nextStaffLine.Measures[0];
            if (nextStaffLine && // check for undefined objects e.g. when drawingRange given
                secondMeasure &&
                secondMeasure.staffEntries[0]?.PositionAndShape &&
                endStaffentry.parentMeasure.ParentStaffLine &&
                !(endStaffentry === endStaffentry.parentMeasure.staffEntries[0] &&
                endStaffentry.parentMeasure === secondMeasure)) {
                const secondStartX: number = (secondMeasure === nextStaffLine.Measures[0] ? 0 : secondMeasure.PositionAndShape.RelativePosition.x) +
                    secondMeasure.staffEntries[0].PositionAndShape.RelativePosition.x;
                const secondEndX: number = endStaffentry.parentMeasure.PositionAndShape.RelativePosition.x +
                    endStaffentry.PositionAndShape.RelativePosition.x +
                    nextLyricEntry.GraceXShift +
                    nextLyricEntry.GraphicalLabel.PositionAndShape.BorderMarginLeft;
                y = nextLyricEntry.VerseLineY;
                this.calculateDashes(nextStaffLine, secondStartX, secondEndX, y);
                // the dashes in front of the staff line's first syllable: the lyric rows are reserved in the bottom line only from
                //   there on (as an extend line continued from the system before, see calculateLyricExtend())
                if (secondEndX > secondStartX) {
                    nextStaffLine.SkyBottomLineCalculator.updateBottomLineInRange(secondStartX, secondEndX,
                        y - nextLyricEntry.GraphicalLabel.Label.fontHeight / 4);
                }
            }
        }
    }

    /** The endings between two syllables of a word that the verse doesn't sing (LyricRows.endingsSkipped()), on the staff of the
     *  syllable. Dashes all the way read as a word sung through the 1st ending. Undefined if there are none. */
    private endingsSkippedByLyricWord(lyricEntry: GraphicalLyricEntry, nextLyricEntry: GraphicalLyricEntry):
        {first: GraphicalMeasure, next: GraphicalMeasure} {
        const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
        const skipped: { first: SourceMeasure, next: SourceMeasure } = LyricRows.endingsSkipped(
            lyricEntry.StaffEntryParent.parentMeasure.parentSourceMeasure,
            nextLyricEntry.StaffEntryParent.parentMeasure.parentSourceMeasure, sourceMeasures);
        if (!skipped) {
            return undefined;
        }
        const staffIndex: number = lyricEntry.StaffEntryParent.parentMeasure.ParentStaff.idInMusicSheet;
        const measures: GraphicalMeasure[][] = this.graphicalMusicSheet.MeasureList;
        const firstMeasure: GraphicalMeasure = measures[sourceMeasures.indexOf(skipped.first)]?.[staffIndex];
        const nextMeasure: GraphicalMeasure = measures[sourceMeasures.indexOf(skipped.next)]?.[staffIndex];
        return firstMeasure && nextMeasure ? { first: firstMeasure, next: nextMeasure } : undefined;
    }

    /**
     * This method calculates Dashes for a LyricWord.
     * @param staffLine
     * @param startX
     * @param endX
     * @param y
     */
    private calculateDashes(staffLine: StaffLine, startX: number, endX: number, y: number): void {
        let distance: number = endX - startX;
        if (distance < this.rules.MinimumDistanceBetweenDashes * 3) {
            this.calculateSingleDashForLyricWord(staffLine, startX, endX, y);
        } else {
            // enough distance for more Dashes
            const numberOfDashes: number = Math.floor(distance / this.rules.MinimumDistanceBetweenDashes) - 1;
            const distanceBetweenDashes: number = distance / (numberOfDashes + 1);
            let counter: number = 0;

            startX += distanceBetweenDashes;
            endX -= distanceBetweenDashes;
            while (counter <= Math.floor(numberOfDashes / 2.0) && endX > startX) {
                distance = this.calculateRightAndLeftDashesForLyricWord(staffLine, startX, endX, y);
                startX += distanceBetweenDashes;
                endX -= distanceBetweenDashes;
                counter++;
            }

            // if the remaining distance isn't big enough for two Dashes,
            // but long enough for a middle dash inbetween,
            // then put the last Dash in the middle of the remaining distance
            if (distance > distanceBetweenDashes * 2) {
                this.calculateSingleDashForLyricWord(staffLine, startX, endX, y);
            }
        }
    }

    /**
     * This method calculates a single Dash for a LyricWord, positioned in the middle of the given distance.
     * @param {StaffLine} staffLine
     * @param {number} startX
     * @param {number} endX
     * @param {number} y
     */
    private calculateSingleDashForLyricWord(staffLine: StaffLine, startX: number, endX: number, y: number,
        avoidBar: boolean = true): void {
        const label: Label = new Label("-");
        label.colorDefault = this.rules.DefaultColorLyrics; // if undefined, no change. saves an if check
        let textHeight: number = this.rules.LyricsHeight;
        if (endX - startX < 0.8) {
            textHeight *= 0.8;
            y -= 0.1 * textHeight; // dash moves downwards when textHeight is reduced. counteract that.
            //xShift = -0.1;
            // x-position is situational, sometimes it's slightly right-leaning and tends to overlap with the right LyricsEntry
            //   (see Cornelius - Christbaum, measure 9 and 11 ("li-che", "li-ger"), due to centering x-shift = GraphicalLabel.CenteringXShift)
            // sometimes the x-position is perfect and the interval is extremely narrow
            //   (see Mozart/Holzer Land der Berge measure 11-12)
            // or even slightly too far left (Beethoven Geliebte measure 4, due to centering x-shift = GraphicalLabel.CenteringXShift)
        }
        const dash: GraphicalLabel = new GraphicalLabel(
            label, textHeight, TextAlignmentEnum.CenterBottom, this.rules);
        dash.SVGClass = "osmd-dash";
        dash.setLabelPositionAndShapeBorders();
        staffLine.LyricsDashes.push(dash);
        if (this.staffLinesWithLyricWords.indexOf(staffLine) === -1) {
            this.staffLinesWithLyricWords.push(staffLine);
        }
        dash.PositionAndShape.Parent = staffLine.PositionAndShape;
        const half: number = Math.max(0.2, dash.PositionAndShape.Size.width / 2);
        let center: number = (startX + endX) / 2;
        for (const measure of avoidBar ? staffLine.Measures : []) {
            const bar: number = measure.PositionAndShape.RelativePosition.x + measure.PositionAndShape.Size.width;
            const gap: number = MusicSheetCalculator.wordsBarlineMargin(
                MusicSheetCalculator.endingBarline(measure.parentSourceMeasure)) - 0.55;
            if (center - half < bar + 0.4 && center + half > bar - gap && bar > startX && bar < endX &&
                Math.max(bar - gap - startX, endX - bar - 0.4) > 2 * half) {
                center = bar - gap - startX >= endX - bar - 0.4 ?
                    Math.max(startX + half, bar - gap - half) : Math.min(endX - half, bar + 0.4 + half);
            }
        }
        const relative: PointF2D = new PointF2D(center, y);
        dash.PositionAndShape.RelativePosition = relative;
    }

    /**
     * Layouts the underscore line when a lyric entry is marked as extend
     * @param {GraphicalLyricEntry} lyricEntry
     */
    private calculateLyricExtend(lyricEntry: GraphicalLyricEntry): void {
        let startY: number = lyricEntry.VerseLineY;
        const startStaffEntry: GraphicalStaffEntry = lyricEntry.StaffEntryParent;
        const startStaffLine: StaffLine = startStaffEntry.parentMeasure.ParentStaffLine;

        // find endstaffEntry and staffLine
        let endStaffEntry: GraphicalStaffEntry = undefined;
        let endStaffLine: StaffLine = undefined;
        let nextLyricStaffEntry: GraphicalStaffEntry = undefined; // the staff entry of the following syllable, if any
        const staffIndex: number = startStaffEntry.parentMeasure.ParentStaff.idInMusicSheet;
        if (!startStaffEntry.parentVerticalContainer) {
            // shouldn't happen since calculateVerticalContainersList covers all measure.staffEntries,
            // but skip rather than crash if some upstream parsing left a staff entry without a container
            return;
        }
        // The extend ends before the next syllable of its own verse (or a rest).
        //   Syllables of other verses don't end it, e.g. when verse 2 has a syllable on each note of a verse 1 melisma.
        const verseNumber: string = lyricEntry.LyricsEntry.VerseNumber;
        const voice: Voice = lyricEntry.LyricsEntry.Parent?.ParentVoice;
        const laterEndings: { first: GraphicalStaffEntry, last: GraphicalStaffEntry }[] = this.extendInLaterEndings(lyricEntry);
        for (const piece of laterEndings) {
            this.calculateLyricExtendInLaterEnding(lyricEntry, piece);
        }
        const containers: VerticalGraphicalStaffEntryContainer[] = this.graphicalMusicSheet.VerticalGraphicalStaffEntryContainers;
        // where the extend would end at the next syllable of any verse, in case its own verse isn't sung again
        let anyVerseEndStaffEntry: GraphicalStaffEntry = undefined;
        let anyVerseEndStaffLine: StaffLine = undefined;
        let anyVerseNextStaffEntry: GraphicalStaffEntry = undefined;
        let anyVerseNextIndex: number = -1;
        // The note the extend stops on: the last of the walked notes whose <lyric> of the verse holds only an <extend> (type "stop",
        //   or the last "continue" when the stop is missing; VoiceEntry.ExtendOnlyLyricVerses, read from text-less lyric nodes).
        //   The line ends there, not at the note before the next syllable: after the stop can come grace notes and a rest without
        //   lyrics (Bellini, Torna vezzosa Fillide m91 "sta." stops on the G4 before a slashed grace group, "Il" follows after a
        //   rest). Inputs without continue/stop nodes fall back to the note before the next syllable, as before.
        let stopStaffEntry: GraphicalStaffEntry = undefined;
        let stopIndex: number = -1;
        let foundAnyVerseSyllable: boolean = false;
        let foundOwnVerseSyllable: boolean = false;
        let measure: GraphicalMeasure = startStaffEntry.parentMeasure;
        let index: number = startStaffEntry.parentVerticalContainer.Index + 1;
        for (; index < containers.length; ++index) {
            const gse: GraphicalStaffEntry = containers[index].StaffEntries[staffIndex];
            if (!gse || gse.sourceStaffEntry.VoiceEntries.length === 0) {
                continue; // (no notes or rests here, e.g. only a chord symbol with an <offset>)
            }
            if (laterEndings.some(piece => piece.first === gse)) {
                break; // its own line, not one over the endings before it
            }
            // hasOnlyRests() is only true if all voices rest, so also check the voice of the syllable,
            //   which could otherwise now be extended over its rests while another voice sings another verse.
            // ... unless the rest's <lyric> carries the extend on (<extend type="continue"/> or "stop" of the verse, read into
            //   ExtendOnlyLyricVerses): a melisma held over its rests (Handel, Care selve, soprano m65-71, "tà," over the rests
            //   in m65, m67 and m69 to the F#4 of m71, as in the print). The line ended at the first rest. As osmd_dart.
            if ((gse.hasOnlyRests() || this.voiceRestsInStaffEntry(gse, voice)) &&
                !this.voiceCarriesExtendInStaffEntry(gse, verseNumber, voice)) {
                break;
            }
            // The verse skips a measure in which its voice sings only other verses, e.g. a first ending sung only in verse 1.
            if (gse.parentMeasure !== measure) {
                measure = gse.parentMeasure;
                if (this.isSungOnlyInOtherVerses(measure, verseNumber, voice)) {
                    break;
                }
            }
            if (this.hasLyricsOfVerse(gse, verseNumber)) {
                foundOwnVerseSyllable = true;
                nextLyricStaffEntry = gse;
                break;
            }
            if (!foundAnyVerseSyllable && gse.LyricsEntries.length > 0) {
                foundAnyVerseSyllable = true;
                anyVerseEndStaffEntry = endStaffEntry;
                anyVerseEndStaffLine = endStaffLine;
                anyVerseNextStaffEntry = gse;
                anyVerseNextIndex = index;
            }
            endStaffEntry = gse;
            endStaffLine = endStaffEntry.parentMeasure.ParentStaffLine;
            if (!endStaffLine) {
                endStaffLine = startStaffEntry.parentMeasure.ParentStaffLine;
            }
            if (this.voiceCarriesExtendInStaffEntry(gse, verseNumber, voice)) {
                stopStaffEntry = gse;
                stopIndex = index;
            }
        }
        // If the verse isn't sung again (e.g. it ends before the other verses do),
        //   end the extend at the next syllable of any verse, like before, instead of drawing it to the end of the piece.
        if (!foundOwnVerseSyllable && foundAnyVerseSyllable && !this.isVerseSungFrom(index, staffIndex, verseNumber)) {
            endStaffEntry = anyVerseEndStaffEntry;
            endStaffLine = anyVerseEndStaffLine;
            nextLyricStaffEntry = anyVerseNextStaffEntry;
            if (stopIndex >= anyVerseNextIndex) {
                stopStaffEntry = undefined; // past the end used instead
            }
        }
        // The extend goes on over the grace notes before the next syllable's note that carry it (<extend type="continue"/>
        //   or "stop" in a lyric node without text: Gluck, O del mio dolce ardor m12, "fin" over eight grace notes). They
        //   share that note's staff entry, so the scan above found no end entry (or one before them): the line ends at the
        //   last of them (the notes of the extend's voice only, e.g. not at another voice's grace notes).
        let endGraceEntry: GraphicalVoiceEntry = this.extendEndGraceEntry(nextLyricStaffEntry, verseNumber, voice);
        if (endGraceEntry) {
            endStaffEntry = nextLyricStaffEntry;
            endStaffLine = nextLyricStaffEntry.parentMeasure.ParentStaffLine ?? startStaffLine;
        } else {
            // Grace notes after their main note (a Nachschlag ending the measure) share that note's staff entry: the stop
            //   note's, else the last one the scan went over, or the extend's own when the next syllable comes right after it.
            //   When they carry the extend, the line ends at the last of them (Lotti, Pur dicesti m59 and m72: "is" stops on
            //   the last of four grace notes after its quarter; the line was not drawn, as the scan found no end entry).
            const mainEntry: GraphicalStaffEntry = stopStaffEntry ?? endStaffEntry ?? startStaffEntry;
            const afterGraceEntry: GraphicalVoiceEntry = this.extendEndGraceAfterMainNote(mainEntry, verseNumber, voice);
            if (afterGraceEntry) {
                endGraceEntry = afterGraceEntry;
                endStaffEntry = mainEntry;
                endStaffLine = mainEntry.parentMeasure.ParentStaffLine ?? startStaffLine;
            } else if (stopStaffEntry) {
                // the stop is on a walked note
                endStaffEntry = stopStaffEntry;
                endStaffLine = stopStaffEntry.parentMeasure.ParentStaffLine ?? endStaffLine;
            }
        }
        // An extend on the last note before a rest (or a measure its verse skips, or the end of the piece) has no later note
        //   to reach: the scan stopped at once. The line still shows the held syllable, from its own note, so at least
        //   LyricExtendMinimumLength after the label, within the staff line and before the verse's next syllable (Schumann,
        //   Myrthen 3 m44: "stern," before the rest that starts the next system was drawn without its line).
        if (!endStaffEntry && !endGraceEntry && !foundOwnVerseSyllable && !foundAnyVerseSyllable) {
            endStaffEntry = startStaffEntry;
            endStaffLine = startStaffLine;
            nextLyricStaffEntry = this.nextStaffEntryWithLyricsOfVerse(index, staffIndex, verseNumber);
        }
        // Likewise an extend whose next syllable is on the very next note (a syllable held on one note: Donizetti, La
        //   lontananza m2 "te" before "ra", printed "te__"): the scan found no note to reach, and the line was not drawn
        //   (user decision 11-26). As osmd_dart.
        if (!endStaffEntry && !endGraceEntry && foundOwnVerseSyllable) {
            endStaffEntry = startStaffEntry;
            endStaffLine = startStaffLine;
        }
        if (!endStaffEntry || !endStaffLine) {
            return;
        }
        // Where a rest of the extend's voice ended the scan, the verse can go on right there in another voice: the line has to end
        //   before that syllable too (Sullivan, When I Was a Lad, voice m14: "post" in the lower voice ran into the "of" of the
        //   upper one, at the lower voice's rest). Same as osmd-dart.
        nextLyricStaffEntry ??= this.nextStaffEntryWithLyricsOfVerse(index, staffIndex, verseNumber);
        // start after the label's visible text. The label is offset from its staff entry
        // (e.g. by -1 for optically left-aligned lyrics), so its RelativePosition.x counts too.
        const labelBox: BoundingBox = lyricEntry.GraphicalLabel.PositionAndShape;
        const labelRightX: number = labelBox.RelativePosition.x + labelBox.BorderMarginRight;
        // if on the same StaffLine
        if (startStaffLine === endStaffLine && endStaffEntry.parentMeasure.ParentStaffLine) {
            // start- and End margins from the text Labels
            const startX: number = startStaffEntry.parentMeasure.PositionAndShape.RelativePosition.x +
                startStaffEntry.PositionAndShape.RelativePosition.x +
                labelRightX;
            // + startStaffLine.PositionAndShape.AbsolutePosition.x; // doesn't work, done in drawer
            let endX: number = endStaffEntry.parentMeasure.PositionAndShape.RelativePosition.x +
                endStaffEntry.PositionAndShape.RelativePosition.x +
                this.extendEndRightInStaffEntry(endStaffEntry, endGraceEntry);
            // + endStaffLine.PositionAndShape.AbsolutePosition.x; // doesn't work, done in drawer
            endX = this.extendLyricLineToMinimumLength(startX, endX, nextLyricStaffEntry, startStaffLine);
            const limit: number = this.lyricLineLimitBeforeNextSyllable(nextLyricStaffEntry, startStaffLine);
            // A word-internal melisma also has a hyphen centred in this gap.
            const syllabic: string = lyricEntry.LyricsEntry.syllabic;
            const hasDash: boolean = syllabic === "begin" || syllabic === "middle";
            endX = Math.min(endX, hasDash ? startX + (limit - startX) * 0.43 : limit);
            if (endX <= startX) {
                return; // no room at all: a zero-length line would only draw a dot
            }
            // needed in order to line up with the Label's text bottom line (is the y position of the underscore)
            startY -= lyricEntry.GraphicalLabel.Label.fontHeight / 4; // the height of a line
            // create a Line (as underscore after the LyricLabel's End)
            this.calculateSingleLyricWordWithUnderscore(startStaffLine, startX, endX, startY, !endGraceEntry);
        } else { // start and end on different StaffLines
            // start margin from the text Label until the End of StaffLine
            const lastMeasureBb: BoundingBox = startStaffLine.Measures[startStaffLine.Measures.length - 1].PositionAndShape;
            const startX: number = startStaffEntry.parentMeasure.PositionAndShape.RelativePosition.x +
                startStaffEntry.PositionAndShape.RelativePosition.x +
                labelRightX;
            const endX: number = lastMeasureBb.RelativePosition.x +
                lastMeasureBb.Size.width;
            // needed in order to line up with the Label's text bottom line
            startY -= lyricEntry.GraphicalLabel.Label.fontHeight / 4; // the height of a line
            // first Underscore until the StaffLine's End
            this.calculateSingleLyricWordWithUnderscore(startStaffLine, startX, endX, startY);
            if (!endStaffEntry) {
                return;
            }
            // the staff lines of the systems between: the line goes across each of them (Handel, Care selve, soprano m44-49:
            //   "tà" held over m45-48, a whole system in the web, which had no line there)
            for (const middleStaffLine of this.staffLinesBetween(startStaffLine, endStaffLine)) {
                const firstMeasure: GraphicalMeasure = middleStaffLine.Measures[0];
                const lastMeasureBox: BoundingBox = middleStaffLine.Measures[middleStaffLine.Measures.length - 1]?.PositionAndShape;
                const firstEntry: GraphicalStaffEntry = firstMeasure?.staffEntries[0];
                if (!firstEntry || !lastMeasureBox) {
                    continue;
                }
                const middleStartX: number = firstMeasure.PositionAndShape.RelativePosition.x +
                    firstEntry.PositionAndShape.RelativePosition.x + firstEntry.PositionAndShape.BorderMarginLeft;
                const middleEndX: number = lastMeasureBox.RelativePosition.x + lastMeasureBox.Size.width;
                if (middleEndX <= middleStartX) {
                    continue;
                }
                const rowY: number = this.lyricExtendYInStaffLine(middleStaffLine, verseNumber, voice);
                // without syllables there, at the verse's row as calculateSingleStaffLineLyricsPosition() would place it under
                //   the staff line's lowest ink: the first system's height went through the tuplet brackets under m45
                const middleY: number = rowY ?? this.lyricExtendYWithoutSyllables(middleStaffLine, middleStartX, middleEndX,
                    verseNumber, startY - lyricEntry.VerseLineY);
                this.calculateSingleLyricWordWithUnderscore(middleStaffLine, middleStartX, middleEndX, middleY);
                // the line is reserved in the bottom line (as below)
                middleStaffLine.SkyBottomLineCalculator.updateBottomLineInRange(middleStartX, middleEndX,
                    middleY + this.rules.LyricUnderscoreLineWidth / 2);
            }
            // second Underscore in the endStaffLine until endStaffEntry, also when the melisma ends on the first note
            //   of the new system: the line continues under it (Schumann, Myrthen 11 m25-26: "er." over a system break).
            if (endStaffEntry.parentMeasure.ParentStaffLine && endStaffEntry.parentMeasure.staffEntries &&
                // the end staffline's first measure can be missing when it isn't laid out (e.g. a lazy/incremental render batch)
                endStaffLine.Measures[0]?.staffEntries[0]) {
                const firstEntry: GraphicalStaffEntry = endStaffLine.Measures[0].staffEntries[0];
                let secondStartX: number = endStaffLine.Measures[0].PositionAndShape.RelativePosition.x +
                    firstEntry.PositionAndShape.RelativePosition.x + firstEntry.PositionAndShape.BorderMarginLeft;
                let secondEndX: number = endStaffEntry.parentMeasure.PositionAndShape.RelativePosition.x +
                    endStaffEntry.PositionAndShape.RelativePosition.x +
                    this.extendEndRightInStaffEntry(endStaffEntry, endGraceEntry);
                secondEndX = Math.min(secondEndX, this.lyricLineLimitBeforeNextSyllable(nextLyricStaffEntry, endStaffLine));
                // With the next syllable right after the first note, the line was a dot: it starts before that note, up to the
                //   clef and signatures (Sullivan, The Sun Whose Rays m32: "wake!" held to a 16th, "The" on the next one).
                //   Same as osmd-dart.
                secondStartX = Math.min(secondStartX, Math.max(secondEndX - this.rules.LyricExtendMinimumLength,
                    endStaffLine.Measures[0].PositionAndShape.RelativePosition.x + endStaffLine.Measures[0].beginGlyphsWidth + 0.2));
                if (secondEndX > secondStartX) {
                    // at the verse's row in the end staff line, which has rows of its own (Bellini, Vaga luna, voice m29:
                    //   verse 2's line continued at the first system's row, at verse 1's height on the second, into its hyphens)
                    const rowY: number = this.lyricExtendYInStaffLine(endStaffLine, verseNumber, voice);
                    const secondY: number = rowY ?? startY;
                    this.calculateSingleLyricWordWithUnderscore(endStaffLine, secondStartX, secondEndX, secondY);
                    // The line is reserved in the bottom line. Without the verse's syllables in the end staff line (e.g. on the
                    //   last system's last note) the system's border (and the page's height) ended above it and the line was cut
                    //   off (Medium High MH05-P2-1, Caldara, Sebben, crudele m83 in the app at 834 px: "love." over the last
                    //   system break). With syllables, their rows are reserved only from the first one on
                    //   (calculateSingleStaffLineLyricsPosition()): a line before it ran into what the next staff has there
                    //   (Herbert, Art Is Calling for Me m62: the piano's triplet arcs).
                    endStaffLine.SkyBottomLineCalculator.updateBottomLineInRange(secondStartX, secondEndX,
                        secondY + this.rules.LyricUnderscoreLineWidth / 2);
                }
            }
        }
    }

    /** The notes in later endings that an extend from before the endings is held to as well: at the start of each later ending,
     *  those whose <lyric> of the verse holds only an <extend> (Strauss, Mein Herr Marquis m61-62/72: "ha" goes on to the first
     *  note of both endings), one piece for each staff line. The syllable can be held over several measures of the ending
     *  (Weeks/Seger/Rose, Living in the Moonlight m53-54: "else!"). As in osmd_dart. */
    private extendInLaterEndings(lyricEntry: GraphicalLyricEntry): { first: GraphicalStaffEntry, last: GraphicalStaffEntry }[] {
        const pieces: { first: GraphicalStaffEntry, last: GraphicalStaffEntry }[] = [];
        const start: GraphicalStaffEntry = lyricEntry.StaffEntryParent;
        const voice: Voice = lyricEntry.LyricsEntry.Parent?.ParentVoice;
        const verseNumber: string = lyricEntry.LyricsEntry.VerseNumber;
        const staffIndex: number = start.parentMeasure.ParentStaff.idInMusicSheet;
        const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
        const entriesOf: (measureIndex: number) => GraphicalStaffEntry[] = measureIndex =>
            (this.graphicalMusicSheet.MeasureList[measureIndex]?.[staffIndex]?.staffEntries ?? []).filter(entry =>
                entry.sourceStaffEntry.VoiceEntries.some(voiceEntry => !voice || voiceEntry.ParentVoice === voice));
        const holds: (entry: GraphicalStaffEntry) => boolean = entry =>
            !this.hasLyricsOfVerse(entry, verseNumber) && this.voiceCarriesExtendInStaffEntry(entry, verseNumber, voice);
        // to the first ending, without another syllable
        let index: number = start.parentMeasure.parentSourceMeasure?.measureListIndex ?? -1;
        if (index < 0) {
            return pieces;
        }
        let entries: GraphicalStaffEntry[] = entriesOf(index);
        entries = entries.slice(entries.indexOf(start) + 1);
        do {
            index++;
            if (index >= sourceMeasures.length || entries.some(entry => this.hasLyricsOfVerse(entry, verseNumber))) {
                return pieces;
            }
            entries = entriesOf(index);
        } while (!sourceMeasures[index].beginsRepetitionEnding());
        if (sourceMeasures[index - 1].endsRepetitionEnding() || !entries[0] || !holds(entries[0])) {
            return pieces;
        }
        for (;;) {
            while (index < sourceMeasures.length && !sourceMeasures[index].endsRepetitionEnding()) {
                index++;
            }
            index++;
            if (!sourceMeasures[index]?.beginsRepetitionEnding()) {
                return pieces;
            }
            let piece: { first: GraphicalStaffEntry, last: GraphicalStaffEntry } = undefined;
            for (let heldIndex: number = index; heldIndex < sourceMeasures.length; heldIndex++) {
                entries = entriesOf(heldIndex);
                const end: number = entries.findIndex(entry => !holds(entry));
                for (const entry of end < 0 ? entries : entries.slice(0, end)) {
                    if (piece && piece.first.parentMeasure.ParentStaffLine === entry.parentMeasure.ParentStaffLine) {
                        piece.last = entry;
                    } else {
                        piece = { first: entry, last: entry };
                        pieces.push(piece);
                    }
                }
                if (end >= 0 || entries.length === 0 || sourceMeasures[heldIndex].endsRepetitionEnding()) {
                    break;
                }
            }
        }
    }

    /** The line of the syllable's extend in a later ending, from the ending's barline to the last note held there
     *  (extendInLaterEndings()). */
    private calculateLyricExtendInLaterEnding(lyricEntry: GraphicalLyricEntry,
                                              piece: { first: GraphicalStaffEntry, last: GraphicalStaffEntry }): void {
        const verseNumber: string = lyricEntry.LyricsEntry.VerseNumber;
        const measure: GraphicalMeasure = piece.first.parentMeasure;
        const staffLine: StaffLine = measure.ParentStaffLine;
        if (!staffLine) {
            return; // not laid out
        }
        const measureX: number = measure.PositionAndShape.RelativePosition.x;
        const left: number = piece.first.PositionAndShape.RelativePosition.x + piece.first.PositionAndShape.BorderMarginLeft;
        const startX: number = measureX + (staffLine.Measures[0] === measure ? left : Math.min(left, 0.5));
        const lastMeasure: GraphicalMeasure = piece.last.parentMeasure;
        const lastX: number = piece.last.PositionAndShape.RelativePosition.x;
        const next: GraphicalStaffEntry = lastMeasure.staffEntries.find(entry =>
            entry.PositionAndShape.RelativePosition.x > lastX && this.hasLyricsOfVerse(entry, verseNumber));
        const endX: number = Math.min(lastMeasure.PositionAndShape.RelativePosition.x + lastX + this.extendEndRightInStaffEntry(piece.last, undefined),
                                      this.lyricLineLimitBeforeNextSyllable(next, staffLine));
        if (endX <= startX) {
            return;
        }
        const y: number = this.lyricExtendYInStaffLine(staffLine, verseNumber, lyricEntry.LyricsEntry.Parent?.ParentVoice) ??
            this.lyricExtendYWithoutSyllables(staffLine, startX, endX, verseNumber, -lyricEntry.GraphicalLabel.Label.fontHeight / 4);
        this.calculateSingleLyricWordWithUnderscore(staffLine, startX, endX, y);
        staffLine.SkyBottomLineCalculator.updateBottomLineInRange(startX, endX, y + this.rules.LyricUnderscoreLineWidth / 2);
    }

    /** The y of a lyric extend line of the verse in a staff line without its syllables: the verse's row as
     *  calculateSingleStaffLineLyricsPosition() places it (under the bottom line between startX and endX, at least
     *  StaffHeight down), offsetFromVerseLine from it as the extend line is from its syllable's verse line. */
    private lyricExtendYWithoutSyllables(staffLine: StaffLine, startX: number, endX: number, verseNumber: string,
                                         offsetFromVerseLine: number): number {
        const rules: EngravingRules = this.rules;
        const bottom: number = staffLine.SkyBottomLineCalculator.getBottomLineMaxInRange(startX, endX);
        const lyricsStartY: number = Math.max(rules.StaffHeight, bottom + rules.LyricsYMarginToBottomLine);
        const verseIndex: number = Math.max(0, staffLine.ParentStaff.ParentInstrument.LyricVersesNumbers.indexOf(verseNumber));
        return lyricsStartY + rules.LyricsHeight + rules.VerticalBetweenLyricsDistance + rules.LyricsYOffsetToStaffHeight +
            (rules.VerticalBetweenLyricsDistance + rules.LyricsHeight) * verseIndex + offsetFromVerseLine;
    }

    /** The staff lines of the same staff as startStaffLine in the systems after its system and before endStaffLine's. */
    private staffLinesBetween(startStaffLine: StaffLine, endStaffLine: StaffLine): StaffLine[] {
        const systems: MusicSystem[] = this.musicSystems ?? [];
        const startIndex: number = systems.indexOf(startStaffLine.ParentMusicSystem);
        const endIndex: number = systems.indexOf(endStaffLine.ParentMusicSystem);
        const lines: StaffLine[] = [];
        if (startIndex < 0 || endIndex < 0) {
            return lines;
        }
        for (let index: number = startIndex + 1; index < endIndex; index++) {
            const line: StaffLine = systems[index].StaffLines.find(l => l.ParentStaff === startStaffLine.ParentStaff);
            if (line) {
                lines.push(line);
            }
        }
        return lines;
    }

    /** The y of a lyric extend line of the verse in the staff line: the row of the verse's syllables there, as
     *  calculateLyricExtend() takes it from the extend's own syllable (its label's y, lined up with the text's bottom).
     *  Each staff line's lyric rows start under its own lowest notes (calculateLyricsPosition()), so the row of the
     *  first system is not the row of the second. Undefined when the verse has no syllable in the staff line. */
    private lyricExtendYInStaffLine(staffLine: StaffLine, verseNumber: string, voice: Voice): number {
        for (const measure of staffLine.Measures) {
            for (const entry of measure.staffEntries) {
                for (const lyric of entry.LyricsEntries) {
                    if (lyric.LyricsEntry.VerseNumber === verseNumber && (!voice || lyric.LyricsEntry.Parent?.ParentVoice === voice)) {
                        const box: BoundingBox = lyric.GraphicalLabel.PositionAndShape;
                        return box.RelativePosition.y - box.Size.height / 4;
                    }
                }
            }
        }
        return undefined;
    }

    private hasLyricsOfVerse(staffEntry: GraphicalStaffEntry, verseNumber: string): boolean {
        return staffEntry.LyricsEntries.some(entry => entry.LyricsEntry.VerseNumber === verseNumber);
    }

    /** The first staff entry of the staff in or after the given vertical container with a syllable of the verse. */
    private nextStaffEntryWithLyricsOfVerse(containerIndex: number, staffIndex: number, verseNumber: string): GraphicalStaffEntry {
        const containers: VerticalGraphicalStaffEntryContainer[] = this.graphicalMusicSheet.VerticalGraphicalStaffEntryContainers;
        for (let index: number = containerIndex; index < containers.length; ++index) {
            const gse: GraphicalStaffEntry = containers[index].StaffEntries[staffIndex];
            if (gse && this.hasLyricsOfVerse(gse, verseNumber)) {
                return gse;
            }
        }
        return undefined;
    }

    /** Whether a note of the voice in the staff entry carries the verse's extend in a text-less lyric node (continue or stop,
     *  VoiceEntry.ExtendOnlyLyricVerses). Any voice when the extend's voice is unknown. */
    private voiceCarriesExtendInStaffEntry(staffEntry: GraphicalStaffEntry, verseNumber: string, voice: Voice): boolean {
        return staffEntry.sourceStaffEntry.VoiceEntries.some(voiceEntry => (!voice || voiceEntry.ParentVoice === voice) &&
            voiceEntry.ExtendOnlyLyricVerses.includes(verseNumber));
    }

    /** The last of the grace notes before the main note of the next syllable's staff entry that carry the verse's extend
     *  (VoiceEntry.ExtendOnlyLyricVerses) in the extend's voice, where the extend line ends. Undefined if there is none. */
    private extendEndGraceEntry(nextLyricStaffEntry: GraphicalStaffEntry, verseNumber: string, voice: Voice): GraphicalVoiceEntry {
        if (!nextLyricStaffEntry) {
            return undefined;
        }
        let endGraceEntry: GraphicalVoiceEntry = undefined;
        for (const gve of nextLyricStaffEntry.graphicalVoiceEntries) {
            const voiceEntry: VoiceEntry = gve.parentVoiceEntry;
            if (voiceEntry.IsGrace && !voiceEntry.GraceAfterMainNote && (!voice || voiceEntry.ParentVoice === voice) &&
                voiceEntry.ExtendOnlyLyricVerses.includes(verseNumber)) {
                endGraceEntry = gve;
            }
        }
        return endGraceEntry;
    }

    /** The last of the grace notes after the main note of the staff entry (they share its staff entry) that carry the
     *  verse's extend (VoiceEntry.ExtendOnlyLyricVerses) in the extend's voice, where the extend line ends.
     *  Undefined if there is none. */
    private extendEndGraceAfterMainNote(staffEntry: GraphicalStaffEntry, verseNumber: string, voice: Voice): GraphicalVoiceEntry {
        let endGraceEntry: GraphicalVoiceEntry = undefined;
        for (const gve of staffEntry.graphicalVoiceEntries) {
            const voiceEntry: VoiceEntry = gve.parentVoiceEntry;
            if (voiceEntry.IsGrace && voiceEntry.GraceAfterMainNote && (!voice || voiceEntry.ParentVoice === voice) &&
                voiceEntry.ExtendOnlyLyricVerses.includes(verseNumber)) {
                endGraceEntry = gve;
            }
        }
        return endGraceEntry;
    }

    /** The right end of a lyric extend line relative to its end staff entry: the entry's right border, or that of the
     *  grace note the extend ends at (placed where it is drawn, see VexFlowStaffEntry.positionGraceEntries()). */
    protected extendEndRightInStaffEntry(endStaffEntry: GraphicalStaffEntry, endGraceEntry: GraphicalVoiceEntry): number {
        if (endGraceEntry) {
            return endGraceEntry.PositionAndShape.RelativePosition.x + endGraceEntry.PositionAndShape.BorderMarginRight;
        }
        return endStaffEntry.PositionAndShape.BorderMarginRight;
    }

    /** Whether the voice has syllables of other verses in the measure, but none of the given verse. */
    private isSungOnlyInOtherVerses(measure: GraphicalMeasure, verseNumber: string, voice: Voice): boolean {
        // (not a measure in which a note's <lyric> carries the verse's extend on or stops it: Herbert, I'm Falling in Love with
        //   Someone m35-36, the second verse's last syllable held under a new one of the first. As in osmd-dart.)
        if (measure.staffEntries.some(staffEntry => this.voiceCarriesExtendInStaffEntry(staffEntry, verseNumber, voice))) {
            return false;
        }
        const voiceLyrics: GraphicalLyricEntry[] = measure.staffEntries.flatMap(staffEntry => staffEntry.LyricsEntries)
            .filter(lyricEntry => lyricEntry.LyricsEntry.Parent?.ParentVoice === voice);
        return voiceLyrics.length > 0 && !voiceLyrics.some(lyricEntry => lyricEntry.LyricsEntry.VerseNumber === verseNumber);
    }

    /** Whether the verse has a syllable in or after the given vertical container. */
    private isVerseSungFrom(containerIndex: number, staffIndex: number, verseNumber: string): boolean {
        return this.nextStaffEntryWithLyricsOfVerse(containerIndex, staffIndex, verseNumber) !== undefined;
    }

    /** Whether the voice has only rests in the staff entry. False if the voice has no notes there. */
    private voiceRestsInStaffEntry(staffEntry: GraphicalStaffEntry, voice: Voice): boolean {
        if (!voice) {
            return false;
        }
        const voiceEntries: VoiceEntry[] = staffEntry.sourceStaffEntry.VoiceEntries.filter(voiceEntry => voiceEntry.ParentVoice === voice);
        return voiceEntries.length > 0 && voiceEntries.every(voiceEntry => voiceEntry.Notes.every(note => note.isRest()));
    }

    /**
     * This method calculates a single underscoreLine.
     * @param staffLine
     * @param startX
     * @param end
     * @param y
     */
    /**
     * Keeps a lyric extend line readable when the last note it spans sits under the syllable itself
     * (e.g. a tied sixteenth right after the syllable's note). The line then reaches toward the next
     * syllable instead, up to EngravingRules.LyricExtendMinimumLength, but never into its label.
     * Lines that are already long enough are returned unchanged.
     */
    /** The x a lyric extend line in the staff line must end before: the left of the next syllable's label less
     *  EngravingRules.LyricExtendEndGap, if it is in the staff line (else the staff line's end). The last note of a melisma can
     *  sit under that label when the measure is narrow, so the line ended inside it (Schumann, Myrthen 10 m14 in the app:
     *  "weh!" into the E of "Ein"), and a line ending right at the label reads as part of it (Bellini, Almen se non poss'io
     *  m27 "voi ___ non"). */
    private lyricLineLimitBeforeNextSyllable(nextLyricStaffEntry: GraphicalStaffEntry, staffLine: StaffLine): number {
        if (nextLyricStaffEntry?.parentMeasure.ParentStaffLine !== staffLine || nextLyricStaffEntry.LyricsEntries.length === 0) {
            return Number.MAX_VALUE;
        }
        let nextLabelLeft: number = Number.MAX_VALUE;
        for (const nextEntry of nextLyricStaffEntry.LyricsEntries) {
            const nextBox: BoundingBox = nextEntry.GraphicalLabel.PositionAndShape;
            nextLabelLeft = Math.min(nextLabelLeft, nextBox.RelativePosition.x + nextBox.BorderMarginLeft);
        }
        return nextLyricStaffEntry.parentMeasure.PositionAndShape.RelativePosition.x +
            nextLyricStaffEntry.PositionAndShape.RelativePosition.x +
            nextLabelLeft - this.rules.LyricExtendEndGap;
    }
    private extendLyricLineToMinimumLength(startX: number, endX: number, nextLyricStaffEntry: GraphicalStaffEntry, staffLine: StaffLine): number {
        const minimumLength: number = this.rules.LyricExtendMinimumLength;
        if (!(minimumLength > 0) || endX - startX >= minimumLength) {
            return endX;
        }
        const limitX: number = Math.min(staffLine.PositionAndShape.Size.width,
                                        this.lyricLineLimitBeforeNextSyllable(nextLyricStaffEntry, staffLine));
        return Math.max(endX, Math.min(startX + minimumLength, limitX));
    }

    private calculateSingleLyricWordWithUnderscore(staffLine: StaffLine, startX: number, endX: number, y: number,
        trimAtBar: boolean = false): void {
        // Grace-note anchors and lines continuing across systems have exact endpoints.
        for (const measure of trimAtBar ? staffLine.Measures : []) {
            const bar: number = measure.PositionAndShape.RelativePosition.x + measure.PositionAndShape.Size.width;
            const gap: number = MusicSheetCalculator.wordsBarlineMargin(
                MusicSheetCalculator.endingBarline(measure.parentSourceMeasure)) - 0.45;
            if (endX >= bar - gap && endX <= bar + Math.max(1.3, gap) && bar - gap > startX + 0.5) {
                endX = bar - gap;
            }
        }
        const lineStart: PointF2D = new PointF2D(startX, y);
        const lineEnd: PointF2D = new PointF2D(endX, y);
        const graphicalLine: GraphicalLine = new GraphicalLine(lineStart, lineEnd, this.rules.LyricUnderscoreLineWidth);
        graphicalLine.colorHex = this.rules.DefaultColorLyrics; // if undefined, no change. saves an if check
        staffLine.LyricLines.push(graphicalLine);
        if (this.staffLinesWithLyricWords.indexOf(staffLine) === -1) {
            this.staffLinesWithLyricWords.push(staffLine);
        }
    }

    /**
     * This method calculates two Dashes for a LyricWord, positioned at the the two ends of the given distance.
     * @param {StaffLine} staffLine
     * @param {number} startX
     * @param {number} endX
     * @param {number} y
     * @returns {number}
     */
    private calculateRightAndLeftDashesForLyricWord(staffLine: StaffLine, startX: number, endX: number, y: number): number {
        const leftLabel: Label = new Label("-");
        leftLabel.colorDefault = this.rules.DefaultColorLyrics; // if undefined, no change. saves an if check
        const leftDash: GraphicalLabel = new GraphicalLabel(
            leftLabel, this.rules.LyricsHeight, TextAlignmentEnum.CenterBottom, this.rules);
        leftDash.SVGClass = "osmd-dash";
        leftDash.setLabelPositionAndShapeBorders();
        staffLine.LyricsDashes.push(leftDash);
        if (this.staffLinesWithLyricWords.indexOf(staffLine) === -1) {
            this.staffLinesWithLyricWords.push(staffLine);
        }
        leftDash.PositionAndShape.Parent = staffLine.PositionAndShape;
        const leftDashRelative: PointF2D = new PointF2D(startX, y);
        leftDash.PositionAndShape.RelativePosition = leftDashRelative;

        const rightLabel: Label = new Label("-");
        const rightDash: GraphicalLabel = new GraphicalLabel(
            rightLabel, this.rules.LyricsHeight, TextAlignmentEnum.CenterBottom, this.rules);
        rightDash.SVGClass = "osmd-dash";
        rightDash.setLabelPositionAndShapeBorders();
        staffLine.LyricsDashes.push(rightDash);
        rightDash.PositionAndShape.Parent = staffLine.PositionAndShape;
        const rightDashRelative: PointF2D = new PointF2D(endX, y);
        rightDash.PositionAndShape.RelativePosition = rightDashRelative;
        return (rightDash.PositionAndShape.RelativePosition.x - leftDash.PositionAndShape.RelativePosition.x);
    }

    //So we can track shared notes bounding boxes to avoid collision + skyline issues
    protected dynamicExpressionMap: Map<number, BoundingBox> = new Map<number, BoundingBox>();

    private calculateDynamicExpressions(): void {
        const maxIndex: number = Math.min(this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures.length - 1, this.rules.MaxMeasureToDrawIndex);
        const minIndex: number = Math.min(this.rules.MinMeasureToDrawIndex, this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures.length);
        if (minIndex <= maxIndex) {
            this.calculateWedgesStartingBeforeDrawingRange(minIndex);
        }
        const insideWedges: Set<MultiExpression> = this.dynamicsInsideWedges(minIndex, maxIndex);
        // first the dynamics written inside a wedge, then the rest in their order (see dynamicsInsideWedges())
        for (const firstPass of [true, false]) {
            for (let i: number = minIndex; i <= maxIndex; i++) {
                const sourceMeasure: SourceMeasure = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures[i];
                //Reset, beginning of new measure
                this.dynamicExpressionMap.clear();
                for (let j: number = 0; j < sourceMeasure.StaffLinkedExpressions.length; j++) {
                    // a measure after the last system drawn (drawUpToSystemNumber) isn't in a staffline
                    if (!this.graphicalMusicSheet.MeasureList[i]?.[j]?.ParentStaffLine) {
                        continue;
                    }

                    if (this.graphicalMusicSheet.MeasureList[i][j].isVisible()) {
                        for (const multiExpression of this.softAccentsFirst(sourceMeasure.StaffLinkedExpressions[j])) {
                            if (insideWedges.has(multiExpression) !== firstPass) {
                                continue;
                            }
                            if (multiExpression.InstantaneousDynamic !== undefined ||
                                (multiExpression.StartingContinuousDynamic !== undefined &&
                                    multiExpression.StartingContinuousDynamic.StartMultiExpression ===
                                    multiExpression && !multiExpression.wordsCarryStartingContinuousDynamic())
                            ) {
                                this.calculateDynamicExpressionsForMultiExpression(multiExpression, i, j);
                            }
                        }
                    }
                }
            }
        }
        this.dynamicExpressionMap.clear();
    }

    /** The expressions of a staff's measure in their order, but the soft accents ("<>") before the others: they belong to their notes
     *  as articulations, and the dynamics and words at the notes go beyond them (Schumann, Op. 70, piano m43: "cresc." is printed
     *  under the lower <>; read after the note's directions, the <> went under the word). Same as osmd-dart. */
    private softAccentsFirst(expressions: MultiExpression[]): MultiExpression[] {
        const isSoftAccent: (expression: MultiExpression) => boolean = expression => !!expression.StartingContinuousDynamic?.IsStartOfSoftAccent;
        if (!expressions.some(isSoftAccent)) {
            return expressions;
        }
        return [...expressions.filter(isSoftAccent), ...expressions.filter(expression => !isSoftAccent(expression))];
    }

    /**
     * The expressions with an instantaneous dynamic (and no wedge of their own) written in the first half of a wedge on
     * their staff and side: after the wedge's start, before the middle between its start and its end note. They are placed
     * before the wedges, at the notes, and the wedge goes over (under) them, as in the print. Placed after the wedge, in
     * their order, such a dynamic sat on the wedge's lines over its middle (Legrenzi, Che fiero costume, voice m26: the p
     * under the dim. wedge from the 16th before it; solo vocal verification 2, X2). A dynamic in a wedge's second half is
     * its goal and stays beyond the wedge as before (Cesti, Intorno all'idol mio, piano m49: the p near the end of the
     * dim. wedge is printed below it). Same as osmd-dart.
     */
    private dynamicsInsideWedges(minIndex: number, maxIndex: number): Set<MultiExpression> {
        const inside: Set<MultiExpression> = new Set<MultiExpression>();
        this.dynamicsWithinWedges = new Set<MultiExpression>();
        const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
        const wedges: ContinuousDynamicExpression[] = [];
        for (let i: number = minIndex; i <= maxIndex; i++) {
            for (const staffExpressions of sourceMeasures[i].StaffLinkedExpressions) {
                for (const multiExpression of staffExpressions) {
                    const wedge: ContinuousDynamicExpression = multiExpression.StartingContinuousDynamic;
                    if (wedge && wedge.StartMultiExpression === multiExpression && wedge.EndMultiExpression &&
                        !(wedge.Label?.length > 0) && multiExpression.UnknownList.length === 0) {
                        wedges.push(wedge);
                    }
                }
            }
        }
        if (wedges.length === 0) {
            return inside;
        }
        for (let i: number = minIndex; i <= maxIndex; i++) {
            for (const staffExpressions of sourceMeasures[i].StaffLinkedExpressions) {
                for (const multiExpression of staffExpressions) {
                    const dynamic: InstantaneousDynamicExpression = multiExpression.InstantaneousDynamic;
                    if (!dynamic || multiExpression.StartingContinuousDynamic) {
                        continue;
                    }
                    const time: number = multiExpression.AbsoluteTimestamp.RealValue;
                    for (const wedge of wedges) {
                        const start: number = wedge.StartMultiExpression.AbsoluteTimestamp.RealValue;
                        const end: number = wedge.EndMultiExpression.AbsoluteTimestamp.RealValue;
                        if (wedge.StaffNumber !== dynamic.StaffNumber || wedge.Placement !== dynamic.Placement || time <= start || time >= end) {
                            continue;
                        }
                        this.dynamicsWithinWedges.add(multiExpression);
                        if (2 * time < start + end) {
                            inside.add(multiExpression);
                        }
                    }
                }
            }
        }
        return inside;
    }

    /**
     * Calculates the wedges that start before the drawing range (EngravingRules.MinMeasureToDrawIndex, e.g. drawFromMeasureNumber)
     * and end in it or after it: they are drawn from the start of its first measure, like after a system break (see
     * calculateGraphicalContinuousDynamic()). A verbal one like "cresc." is drawn at its start only, so not at all then.
     * @param firstMeasureIndex the index of the first measure drawn
     */
    private calculateWedgesStartingBeforeDrawingRange(firstMeasureIndex: number): void {
        const firstMeasures: GraphicalMeasure[] = this.graphicalMusicSheet.MeasureList[firstMeasureIndex];
        if (!firstMeasures) {
            return;
        }
        for (let i: number = 0; i < firstMeasureIndex; i++) {
            const staffLinkedExpressions: MultiExpression[][] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures[i].StaffLinkedExpressions;
            for (let staffIndex: number = 0; staffIndex < staffLinkedExpressions.length; staffIndex++) {
                if (!firstMeasures[staffIndex]?.ParentStaff.isVisible()) {
                    continue;
                }
                for (const multiExpression of staffLinkedExpressions[staffIndex]) {
                    const wedge: ContinuousDynamicExpression = multiExpression.StartingContinuousDynamic;
                    if (wedge?.StartMultiExpression === multiExpression && !(wedge.Label?.length > 0) &&
                        wedge.EndMultiExpression?.SourceMeasureParent.measureListIndex >= firstMeasureIndex) {
                        this.calculateWedgeStartingBeforeDrawingRange(wedge, firstMeasureIndex, staffIndex);
                    }
                }
            }
        }
    }

    private calculateOctaveShifts(): void {
        for (let i: number = 0; i < this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures.length; i++) {
            const sourceMeasure: SourceMeasure = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures[i];
            for (let j: number = 0; j < sourceMeasure.StaffLinkedExpressions.length; j++) {
                if (!this.graphicalMusicSheet.MeasureList[i] || !this.graphicalMusicSheet.MeasureList[i][j]) {
                    continue;
                }
                if (this.graphicalMusicSheet.MeasureList[i][j].isVisible()) {
                    for (let k: number = 0; k < sourceMeasure.StaffLinkedExpressions[j].length; k++) {
                        if ((sourceMeasure.StaffLinkedExpressions[j][k].OctaveShiftStart)) {
                            this.calculateSingleOctaveShift(sourceMeasure, sourceMeasure.StaffLinkedExpressions[j][k], i, j);
                        }
                    }
                }
            }
        }
    }

    private calculatePedals(): void {
        for (let i: number = 0; i < this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures.length; i++) {
            const sourceMeasure: SourceMeasure = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures[i];
            for (let j: number = 0; j < sourceMeasure.StaffLinkedExpressions.length; j++) {
                if (!this.graphicalMusicSheet.MeasureList[i] || !this.graphicalMusicSheet.MeasureList[i][j]) {
                    continue;
                }
                if (this.graphicalMusicSheet.MeasureList[i][j].isVisible()) {
                    for (let k: number = 0; k < sourceMeasure.StaffLinkedExpressions[j].length; k++) {
                        if ((sourceMeasure.StaffLinkedExpressions[j][k].PedalStart)) {
                            this.calculateSinglePedal(sourceMeasure, sourceMeasure.StaffLinkedExpressions[j][k], i, j);
                        }
                    }
                }
            }
        }
        this.updateBottomLinesWithPedals();
    }

    private calculateWavyLines(): void {
        for (let i: number = 0; i < this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures.length; i++) {
            const sourceMeasure: SourceMeasure = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures[i];
            for (let j: number = 0; j < sourceMeasure.StaffLinkedExpressions.length; j++) {
                if (!this.graphicalMusicSheet.MeasureList[i] || !this.graphicalMusicSheet.MeasureList[i][j]) {
                    continue;
                }
                if (this.graphicalMusicSheet.MeasureList[i][j].isVisible()) {
                    for (let k: number = 0; k < sourceMeasure.StaffLinkedExpressions[j].length; k++) {
                        if ((sourceMeasure.StaffLinkedExpressions[j][k].WavyLineStart)) {
                            this.calculateSingleWavyLine(sourceMeasure, sourceMeasure.StaffLinkedExpressions[j][k], i, j);
                        }
                    }
                }
            }
        }
    }

    private getFirstLeftNotNullStaffEntryFromContainer(horizontalIndex: number, verticalIndex: number, multiStaffInstrument: boolean): GraphicalStaffEntry {
        if (this.graphicalMusicSheet.VerticalGraphicalStaffEntryContainers[horizontalIndex].StaffEntries[verticalIndex]) {
            return this.graphicalMusicSheet.VerticalGraphicalStaffEntryContainers[horizontalIndex].StaffEntries[verticalIndex];
        }
        for (let i: number = horizontalIndex - 1; i >= 0; i--) {
            if (this.graphicalMusicSheet.VerticalGraphicalStaffEntryContainers[i].StaffEntries[verticalIndex]) {
                return this.graphicalMusicSheet.VerticalGraphicalStaffEntryContainers[i].StaffEntries[verticalIndex];
            }
        }
        return undefined;
    }

    private getFirstRightNotNullStaffEntryFromContainer(horizontalIndex: number, verticalIndex: number, multiStaffInstrument: boolean): GraphicalStaffEntry {
        if (this.graphicalMusicSheet.VerticalGraphicalStaffEntryContainers[horizontalIndex].StaffEntries[verticalIndex]) {
            return this.graphicalMusicSheet.VerticalGraphicalStaffEntryContainers[horizontalIndex].StaffEntries[verticalIndex];
        }
        for (let i: number = horizontalIndex + 1; i < this.graphicalMusicSheet.VerticalGraphicalStaffEntryContainers.length; i++) {
            if (this.graphicalMusicSheet.VerticalGraphicalStaffEntryContainers[i].StaffEntries[verticalIndex]) {
                return this.graphicalMusicSheet.VerticalGraphicalStaffEntryContainers[i].StaffEntries[verticalIndex];
            }
        }
        return undefined;
    }

    private calculateWordRepetitionInstructions(): void {
        // Track currently active volta spans (can have multiple nested or sequential)
        // Each span tracks: startMeasure index, endingIndices
        const activeVoltaSpans: {startMeasure: number, endingIndices: number[]}[] = [];

        for (let i: number = 0; i < this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures.length; i++) {
            const sourceMeasure: SourceMeasure = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures[i];

            // Check if this measure has a Begin or End ending instruction
            let hasBeginEnding: boolean = false;
            let hasEndEnding: boolean = false;
            let beginEndingIndices: number[] = undefined;

            for (const instruction of sourceMeasure.FirstRepetitionInstructions) {
                if (instruction.type === RepetitionInstructionEnum.Ending && instruction.alignment === AlignmentType.Begin &&
                    !instruction.Implicit) {
                    hasBeginEnding = true;
                    beginEndingIndices = instruction.endingIndices;
                }
            }

            for (const instruction of sourceMeasure.LastRepetitionInstructions) {
                if (instruction.type === RepetitionInstructionEnum.Ending && !instruction.Implicit &&
                    (instruction.alignment === AlignmentType.End || instruction.alignment === AlignmentType.Discontinue)) {
                    hasEndEnding = true;
                }
            }

            // If this is a Begin ending, start tracking a new volta span
            if (hasBeginEnding) {
                activeVoltaSpans.push({startMeasure: i, endingIndices: beginEndingIndices});
            }

            const instructions: RepetitionInstruction[] = sourceMeasure.FirstRepetitionInstructions.concat(sourceMeasure.LastRepetitionInstructions);
            // Add continuing volta line:
            //   If this measure has no Begin or End volta/instruction but we have active volta spans,
            //   and this measure is AFTER the start of the span (not the same measure),
            //   then add a MID volta. (continuing volta line in a measure between start and end volta measure)
            if (!hasBeginEnding && !hasEndEnding && activeVoltaSpans.length > 0) {
                // Use the most recent active span
                const activeSpan: {startMeasure: number, endingIndices: number[]} = activeVoltaSpans[activeVoltaSpans.length - 1];
                if (i > activeSpan.startMeasure) {
                    instructions.push(new RepetitionInstruction(
                        i, RepetitionInstructionEnum.Ending, AlignmentType.Mid, undefined, activeSpan.endingIndices
                    ));
                }
            }

            // Process all instructions, the measure's ending bracket before its signs and words: those are placed clear of what
            //   is above the staff, but reserve no skyline in their default place, so a bracket placed after them went through
            //   them (Cohan, The Yankee Doodle Boy m84: the segno at the end of the second ending). Same as osmd-dart.
            const isEnding: (instruction: RepetitionInstruction) => boolean = instruction =>
                instruction.type === RepetitionInstructionEnum.Ending;
            const endingsFirst: RepetitionInstruction[] =
                instructions.filter(isEnding).concat(instructions.filter(instruction => !isEnding(instruction)));
            //   One sign or text of each kind per measure (not for endings): e.g. the Fine that a D.C. al Fine found backwards
            //   is a second instruction if the Fine also belongs to a segno's repetition.
            const drawnTypes: RepetitionInstructionEnum[] = [];
            for (const instruction of endingsFirst) {
                if (!isEnding(instruction)) {
                    if (drawnTypes.indexOf(instruction.type) >= 0) {
                        continue;
                    }
                    drawnTypes.push(instruction.type);
                }
                this.calculateWordRepetitionInstruction(instruction, i);
            }

            // If this is an End ending, close the active volta span
            if (hasEndEnding && activeVoltaSpans.length > 0) {
                activeVoltaSpans.pop();
            }
        }
    }

    private calculateRepetitionEndings(): void {
        const musicsheet: MusicSheet = this.graphicalMusicSheet.ParentMusicSheet;
        for (let idx: number = 0, len: number = musicsheet.Repetitions.length; idx < len; ++idx) {
            const repetition: Repetition = musicsheet.Repetitions[idx];
            this.calcGraphicalRepetitionEndingsRecursively(repetition);
        }
    }

    private calculateTempoExpressions(): void {
        const maxIndex: number = Math.min(this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures.length - 1, this.rules.MaxMeasureToDrawIndex);
        const minIndex: number = this.rules.MinMeasureToDrawIndex;
        // Each layout places the tempo marks from the placements read from the score, not from those of the last layout
        //   (InstantaneousTempoExpression.placeAboveSystemForLayout()), so that any number of renders draw the same.
        for (const sourceMeasure of this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures) {
            for (const expression of sourceMeasure.TempoExpressions) {
                for (const entry of expression.EntriesList) {
                    if (entry.Expression instanceof InstantaneousTempoExpression) {
                        entry.Expression.restorePlacementBeforeLayout();
                    }
                }
            }
        }
        this.tempoRows.clear();
        // Measure marks against notation, lay out text, then resolve their actual mutual collisions.
        if (this.rules.MetronomeMarksDrawn) {
            // A direction may be stored outside the drawing range while its display anchor is inside it.
            for (let i: number = 0; i < this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures.length; i++) {
                for (const expression of this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures[i].TempoExpressions) {
                    for (const entry of expression.EntriesList) {
                        if (entry.Expression instanceof InstantaneousTempoExpression && entry.Expression.isMetronomeMark &&
                            entry.Expression.printObject) {
                            this.createMetronomeMark(entry.Expression);
                        }
                    }
                }
            }
        }
        for (let i: number = minIndex; i <= maxIndex; i++) {
            const sourceMeasure: SourceMeasure = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures[i];
            const lines: StaffLine[] = this.tempoWordsOverRests(this.graphicalMusicSheet.MeasureList[i]).size > 0 ?
                this.graphicalMusicSheet.MeasureList[i].filter(m => m?.isVisible()).map(m => m.ParentStaffLine).filter(line => line) : [];
            const skyLines: number[][] = lines.map(line => line.SkyLine.slice());
            for (const expression of sourceMeasure.TempoExpressions) {
                this.calculateTempoExpressionsForMultiTempoExpression(sourceMeasure, expression, i);
            }
            lines.forEach((line, index) => this.placeTempoWordsOverRestsInARow(line, sourceMeasure, skyLines[index]));
        }
        this.layoutMetronomeMarks();
    }

    /** The gap (units) between two tempo words in a row over a measure of rests, and before and after them in the measure. */
    private static readonly tempoWordsOverRestsGap: number = 0.9;
    private static readonly tempoWordsOverRestsMargin: number = 0.5;

    /** The tempo words of two or more moments of a measure that has only rests in all its visible staves ("rit." and
     *  "a tempo" over a chorus's whole rest: Strauss, Mein Herr Marquis, chorus m28), by the staff they are written for (-1: the
     *  top one). There are no notes to stand at, and a measure of a rest is narrower than the words: the later one went over
     *  the earlier one, and began left of it. Empty for other measures, and where a metronome mark is drawn. */
    private tempoWordsOverRests(measures: GraphicalMeasure[]): Map<number, AbstractTempoExpression[]> {
        const result: Map<number, AbstractTempoExpression[]> = new Map();
        const visible: GraphicalMeasure[] = (measures ?? []).filter(m => m?.isVisible());
        const expressions: MultiTempoExpression[] = visible[0]?.parentSourceMeasure?.TempoExpressions ?? [];
        if (expressions.length < 2 || !visible.every(m => m.staffEntries.every(entry => entry.graphicalVoiceEntries.every(
            gve => gve.notes.every(note => note.sourceNote.isRest()))))) {
            return result;
        }
        for (const multi of expressions) {
            for (const entry of multi.EntriesList) {
                const words: AbstractTempoExpression = entry.Expression;
                if (words instanceof InstantaneousTempoExpression && words.isMetronomeMark) {
                    if (words.printObject) {
                        return new Map();
                    }
                    continue;
                }
                if (words.DashesEndTimestamp) {
                    return new Map();
                }
                const staff: number = MusicSheetCalculator.ownStaffIndexOfTempoExpression(multi, visible[0].ParentStaff.idInMusicSheet) ?? -1;
                const others: AbstractTempoExpression[] = result.get(staff) ?? [];
                if (!others.some(other => other.Label.trim() === words.Label.trim())) {
                    result.set(staff, others.concat(words));
                }
            }
        }
        result.forEach((words, staff) => {
            const first: Fraction = words[0].ParentMultiTempoExpression.Timestamp;
            if (words.every(other => other.ParentMultiTempoExpression.Timestamp.Equals(first))) {
                result.delete(staff);
            }
        });
        return result;
    }

    /** The width (units) a measure of rests needs for its tempo words in a row (tempoWordsOverRests()), 0 without any. */
    protected tempoWordsOverRestsWidth(measures: GraphicalMeasure[]): number {
        let width: number = 0;
        this.tempoWordsOverRests(measures).forEach(words => {
            const widths: number[] = words.map(w => {
                const [left, right] = this.wordsLabelExtent(w.Label, this.tempoWordsFontStyle(w), PlacementEnum.Above, this.rules.UnknownTextHeight);
                return right - left;
            });
            width = Math.max(width, widths.reduce((sum, w) => sum + w, 0) + 2 * MusicSheetCalculator.tempoWordsOverRestsMargin +
                (widths.length - 1) * MusicSheetCalculator.tempoWordsOverRestsGap);
        });
        return width;
    }

    /** Puts the tempo words over a measure of rests (tempoWordsOverRests()) in one row, in their order in time: each at its
     *  time's share of the measure if the later ones leave it the room before the measure's end, else left of there. skyLine is the staff line's skyline
     *  without them. Same as osmd-dart (_placeTempoWordsOverRestsInARow()). */
    private placeTempoWordsOverRestsInARow(staffLine: StaffLine, sourceMeasure: SourceMeasure, skyLine: number[]): void {
        const measure: GraphicalMeasure = staffLine.Measures.find(m => m.parentSourceMeasure === sourceMeasure);
        const placed: GraphicalInstantaneousTempoExpression[] = staffLine.AbstractExpressions.filter(e =>
            e instanceof GraphicalInstantaneousTempoExpression &&
            (e.SourceExpression as AbstractTempoExpression).ParentMultiTempoExpression?.SourceMeasureParent === sourceMeasure
        ) as GraphicalInstantaneousTempoExpression[];
        const timeOf: (e: GraphicalInstantaneousTempoExpression) => number = e =>
            (e.SourceExpression as AbstractTempoExpression).ParentMultiTempoExpression.Timestamp.RealValue;
        if (!measure || placed.length < 2 || placed.some(e => e.Placement === PlacementEnum.Below)) {
            return;
        }
        placed.sort((a, b) => timeOf(a) - timeOf(b));
        const boxes: BoundingBox[] = placed.map(e => e.GraphicalLabel.PositionAndShape);
        const widths: number[] = boxes.map(box => box.BorderRight - box.BorderLeft);
        const notesX: number = measure.PositionAndShape.RelativePosition.x + measure.beginInstructionsWidth;
        const notesWidth: number = measure.PositionAndShape.Size.width - measure.beginInstructionsWidth;
        const start: number = notesX + MusicSheetCalculator.tempoWordsOverRestsMargin;
        // (the rest in the middle of the measure gives no x for a time)
        const lefts: number[] = placed.map(e => Math.max(start, notesX + timeOf(e) / sourceMeasure.Duration.RealValue * notesWidth));
        let end: number = measure.PositionAndShape.RelativePosition.x + measure.PositionAndShape.Size.width -
            MusicSheetCalculator.tempoWordsOverRestsMargin;
        for (let i: number = placed.length - 1; i >= 0; i--) {
            lefts[i] = Math.min(lefts[i], end - widths[i]);
            end = lefts[i] - MusicSheetCalculator.tempoWordsOverRestsGap;
        }
        if (lefts[0] < start - 0.01) {
            return; // no room (in a system narrower than its measures)
        }
        for (let i: number = 1; i < placed.length; i++) {
            lefts[i] = Math.max(lefts[i], lefts[i - 1] + widths[i - 1] + MusicSheetCalculator.tempoWordsOverRestsGap);
        }
        const calculator: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
        skyLine.forEach((value, index) => staffLine.SkyLine[index] = value);
        const xs: number[] = boxes.map((box, i) => lefts[i] - box.BorderLeft);
        const y: number = Math.min(...boxes.map((box, i) =>
            calculator.getSkyLineMinForLabel(xs[i] + box.BorderMarginLeft, xs[i] + box.BorderMarginRight))) - this.rules.TempoYSpacing;
        boxes.forEach((box, i) => {
            box.RelativePosition = new PointF2D(xs[i], y);
            calculator.updateSkyLineWithLabel(xs[i] + box.BorderMarginLeft, xs[i] + box.BorderMarginRight, y + box.BorderMarginTop);
        });
    }

    private calculateRehearsalMarks(): void {
        if (!this.rules.RenderRehearsalMarks) {
            return;
        }
        for (const measure of this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures) {
            this.calculateRehearsalMark(measure);
        }
    }

    protected calculateRehearsalMark(measure: SourceMeasure): void {
        throw new Error(this.abstractNotImplementedErrorMessage);
    }

    /**
     * Moves graphLabel (words being placed on staffLine, above or below it) further out until its box (with its margins) is
     * clear of the text of the words placed on that side before. Words reserve their text only in the samples of the
     * sky/bottom line it covers (GraphicalUnknownExpression.updateSkyBottomLine()), so words whose margin reaches into a sample
     * the text only touches read it as free: a figured bass "6" started 0.2 units after the "♭7" before it, read as one figure
     * "♭76". Same as osmd-dart.
     */
    protected keepWordsClearOfPlacedWords(staffLine: StaffLine, graphLabel: GraphicalLabel, isAbove: boolean): void {
        const box: BoundingBox = graphLabel.PositionAndShape;
        const [left, right]: [number, number] = this.wordsReach(graphLabel);
        const placed: BoundingBox[] = staffLine.AbstractExpressions
            .filter(e => e instanceof GraphicalUnknownExpression && e.Label !== graphLabel &&
                (e.Placement === PlacementEnum.Above) === isAbove &&
                e.Label.PositionAndShape.BorderLeft < e.Label.PositionAndShape.BorderRight)
            .map(e => (e as GraphicalUnknownExpression).Label.PositionAndShape);
        // (each move goes past one label's text: at most once per label)
        for (let pass: number = 0; pass <= placed.length; pass++) {
            let moved: boolean = false;
            for (const other of placed) {
                const x: number = other.RelativePosition.x;
                const y: number = other.RelativePosition.y;
                if (x + other.BorderRight <= left || right <= x + other.BorderLeft) {
                    continue;
                }
                const top: number = box.RelativePosition.y + box.BorderMarginTop;
                const bottom: number = box.RelativePosition.y + box.BorderMarginBottom;
                if (y + other.BorderBottom <= top || bottom <= y + other.BorderTop) {
                    continue;
                }
                box.RelativePosition.y = isAbove ? y + other.BorderTop - box.BorderMarginBottom : y + other.BorderBottom - box.BorderMarginTop;
                moved = true;
            }
            if (!moved) {
                break;
            }
        }
    }

    /** Whether text (words) is a figured bass figure: figures and accidental signs only, stacked or not ("6", "7♮\n5", "♯"), no
     *  letters. */
    public static isFigureWords(text: string): boolean {
        return /^[0-9♭♯♮#+\-/\\()[\]\s]+$/.test(text) && /[0-9♭♯♮#]/.test(text);
    }

    /** How far a figure moves aside of the figure before it, in font heights (see moveFigureAsideOfPlacedWords()): with a figure
     *  0.5 font heights wide, it stays under its note's head. 0: figures don't move aside. */
    public static FigureAsideMaxFontHeights: number = 0.3;
    /** How far the next syllable of a direction ("do." after "scen-") moves aside of the syllable before it, in font heights. */
    public static SyllableAsideMaxFontHeights: number = 1;

    /**
     * From where to where (relative to the staffline) graphLabel (words) keeps clear of what is beside it: its box with its
     * margins. The margins grow with the lines of the text, to its sides too; a stacked figured bass figure ("7♮\n5") reaches
     * one line's margin to its sides, as the figure of one line beside it: a quarter after "7♮\n5", "6\n5" 0.4 units from its
     * text went under the whole stack, where "6" stayed on the row (C.P.E. Bach, Concerto in A major Wq 172 III m258, bass).
     * Same as osmd-dart.
     */
    protected wordsReach(graphLabel: GraphicalLabel): [number, number] {
        const box: BoundingBox = graphLabel.PositionAndShape;
        const x: number = box.RelativePosition.x;
        const text: string = graphLabel.Label.text ?? "";
        const lines: number = text.trim().split("\n").length;
        if (lines < 2 || box.BorderLeft >= box.BorderRight || !MusicSheetCalculator.isFigureWords(text)) {
            return [x + box.BorderMarginLeft, x + box.BorderMarginRight];
        }
        const margin: number = (box.BorderLeft - box.BorderMarginLeft) / lines;
        return [x + box.BorderLeft - margin, x + box.BorderRight + margin];
    }

    /** Puts graphLabel (words on staffLine, above or below it) with its margin at lineBefore (the sky- or bottomline before the
     *  label reserved its range) in the samples its reach touches (wordsReach()). */
    private placeWordsAtLineInReach(staffLine: StaffLine, graphLabel: GraphicalLabel, isAbove: boolean, lineBefore: number[]): void {
        const box: BoundingBox = graphLabel.PositionAndShape;
        const [left, right]: [number, number] = this.wordsReach(graphLabel);
        const line: number = staffLine.SkyBottomLineCalculator.getExtremeInTouchedSamples(lineBefore, left, right, isAbove);
        box.RelativePosition.y = isAbove ? line - box.BorderMarginBottom : line - box.BorderMarginTop;
    }

    /**
     * A figured bass figure written as words (graphLabel, placed, on staffLine, above or below it) that went further out because
     * it starts within reach of the text of the words before it moves aside instead: to its margin after that text, if that is
     * no further than FigureAsideMaxFontHeights and brings it nearer the staff. The notes' spacing doesn't know the figures: on
     * two quarters 2.6 units apart, "6\n5" after "7♮\n5" (2.6 units wide) went under it, the bass reading "7♮ 5 6 5" from top to
     * bottom (C.P.E. Bach, Concerto in A major Wq 172 III m258; II m45, m80). Further apart than that (a figure at each of three
     * beats 1.3 units apart) it still goes under the text. lineBefore is the sky-/bottomline before the label reserved its range.
     * The next syllable of a direction set syllable by syllable ("cre-", "scen-", "do.") moves aside likewise, up to
     * SyllableAsideMaxFontHeights: "do." went under the row of the others (Joachim, Hebräische Melodien I viola m16).
     * Same as osmd-dart.
     */
    protected moveFigureAsideOfPlacedWords(staffLine: StaffLine, graphLabel: GraphicalLabel, isAbove: boolean, lineBefore: number[]): void {
        const isFigure: boolean = MusicSheetCalculator.isFigureWords(graphLabel.Label.text ?? "");
        if (!isFigure && !/^\s*\p{Ll}/u.test(graphLabel.Label.text ?? "")) {
            return;
        }
        const box: BoundingBox = graphLabel.PositionAndShape;
        const placedAt: PointF2D = new PointF2D(box.RelativePosition.x, box.RelativePosition.y);
        const left: number = this.wordsReach(graphLabel)[0];
        const textLeft: number = placedAt.x + box.BorderLeft;
        // where the text of the words before it that it reaches ends
        let end: number = undefined;
        let before: string = "";
        for (const expression of staffLine.AbstractExpressions) {
            if (!(expression instanceof GraphicalUnknownExpression) || expression.Label === graphLabel ||
                (expression.Placement === PlacementEnum.Above) !== isAbove) {
                continue;
            }
            const other: BoundingBox = expression.Label.PositionAndShape;
            if (other.BorderLeft >= other.BorderRight) {
                continue;
            }
            const otherLeft: number = other.RelativePosition.x + other.BorderLeft;
            const otherRight: number = other.RelativePosition.x + other.BorderRight;
            if (otherLeft < textLeft && otherRight > left && (end === undefined || otherRight > end)) {
                end = otherRight;
                before = expression.Label.Label.text ?? "";
            }
        }
        // (not after "cresc. -": a word, not a syllable)
        if (end === undefined || !isFigure && !/\p{L}\s*-\s*$/u.test(before)) {
            return;
        }
        // (a little more than to the text's end: clear of it after rounding)
        const shift: number = end - left + 0.001;
        if (shift > (isFigure ? MusicSheetCalculator.FigureAsideMaxFontHeights : MusicSheetCalculator.SyllableAsideMaxFontHeights) *
            graphLabel.Label.fontHeight) {
            return;
        }
        box.RelativePosition = new PointF2D(placedAt.x + shift, placedAt.y);
        this.placeWordsAtLineInReach(staffLine, graphLabel, isAbove, lineBefore);
        this.keepWordsClearOfPlacedWords(staffLine, graphLabel, isAbove);
        const nearer: boolean = isAbove ? box.RelativePosition.y > placedAt.y + 0.01 : box.RelativePosition.y < placedAt.y - 0.01;
        if (!nearer) {
            box.RelativePosition = placedAt;
        }
    }

    /**
     * The directions of a staff in a measure, those of one time with words that may go beside a dynamic of their time
     * (placeWordsBesideSameTimeDynamic()) before the others of that time: the other words go beyond the dynamic's row. A
     * figured bass figure under an f (its own direction) took the room beside the f, and the p after the f went under the
     * figure on narrow systems. Same as osmd-dart (calculateMoodAndUnknownExpression, _sameTimeBesideSides).
     */
    private sortWordsBesideDynamicFirst(multiExpressions: MultiExpression[], measure: GraphicalMeasure): MultiExpression[] {
        const staffLine: StaffLine = measure?.ParentStaffLine;
        if (!this.rules.PlaceWordsBesideSameTimeDynamic || !staffLine || multiExpressions.length < 2) {
            return multiExpressions;
        }
        const mayGoBeside: (multiExpression: MultiExpression) => boolean = (multiExpression: MultiExpression): boolean =>
            multiExpression.getEntryGroupsByPlacement().some(entries => {
                const placement: PlacementEnum = MultiExpression.getPlacementOfEntry(entries[0]);
                if (!entries.some(MultiExpression.isMoodOrUnknownEntry) ||
                    placement !== PlacementEnum.Above && placement !== PlacementEnum.Below) {
                    return false;
                }
                const text: string = entries.map(entry => (entry.prefix ? entry.prefix + " " : "") + entry.label).join(" ").trim();
                if (text === "" || text.includes("\n") || MusicSheetCalculator.isInstrumentCue(text) ||
                    MusicSheetCalculator.beginsPocoAPoco(multiExpression, text)) {
                    return false;
                }
                return (this.sameTimeDynamic(staffLine, multiExpression, placement) ??
                    (MusicSheetCalculator.wordsQualifyFollowingDynamic(text) ?
                        this.closelyFollowingDynamic(staffLine, multiExpression, placement) : undefined)) !== undefined;
            });
        const beside: Map<MultiExpression, boolean> = new Map();
        const sameTimeHasBeside: (multiExpression: MultiExpression) => boolean = (multiExpression: MultiExpression): boolean =>
            multiExpressions.some(other => other.Timestamp.Equals(multiExpression.Timestamp) && beside.get(other));
        for (const multiExpression of multiExpressions) {
            beside.set(multiExpression, (multiExpression.MoodList.length > 0 || multiExpression.UnknownList.length > 0) &&
                mayGoBeside(multiExpression));
        }
        if (!multiExpressions.some(sameTimeHasBeside)) {
            return multiExpressions;
        }
        // a stable sort: by time as read, the words beside a dynamic first within a time
        const firstIndexOfTime: (multiExpression: MultiExpression) => number = (multiExpression: MultiExpression): number =>
            multiExpressions.findIndex(other => other.Timestamp.Equals(multiExpression.Timestamp));
        return multiExpressions.map((multiExpression, index) => ({ index, multiExpression }))
            .sort((a, b) => {
                const time: number = firstIndexOfTime(a.multiExpression) - firstIndexOfTime(b.multiExpression);
                if (time !== 0) {
                    return time;
                }
                const first: number = (beside.get(b.multiExpression) ? 1 : 0) - (beside.get(a.multiExpression) ? 1 : 0);
                return first !== 0 ? first : a.index - b.index;
            })
            .map(entry => entry.multiExpression);
    }

    private calculateMoodAndUnknownExpressions(): void {
        for (let i: number = 0; i < this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures.length; i++) {
            const sourceMeasure: SourceMeasure = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures[i];
            // words inside a multiple rest measure are drawn at it, as its tempo words are (xInMultiRest()): "allarg." under the
            //   fourth of five measures of rest (Casadesus, Viola Concerto in B minor I m56), "FIN" over the last barline
            const measureIndex: number = this.multiRestHiding(i) ?? i;
            const measures: GraphicalMeasure[] = this.graphicalMusicSheet.MeasureList[measureIndex];
            for (let j: number = 0; j < sourceMeasure.StaffLinkedExpressions.length; j++) {
                if (!measures?.[j]) {
                    continue;
                }
                let staffIndexToUse: number = j;
                if (!measures[j].isVisible()) {
                    // If this staff is hidden and it's the first staff (j === 0) (see #1621),
                    // find the first visible staff to render expressions on (similar to rehearsal mark fix #1555)
                    if (j === 0) {
                        let foundVisibleStaff: boolean = false;
                        for (let s: number = 0; s < measures.length; s++) {
                            if (measures[s]?.isVisible()) {
                                staffIndexToUse = s; // render words on this staff instead of first/invisible staff (see #1621)
                                foundVisibleStaff = true;
                                break;
                            }
                        }
                        if (!foundVisibleStaff) {
                            continue; // No visible staff found, skip this expression
                        }
                    } else {
                        continue; // Non-first staff is hidden, skip its expressions
                    }
                }
                for (const multiExpression of this.sortWordsBesideDynamicFirst(sourceMeasure.StaffLinkedExpressions[j],
                                                                               measures[staffIndexToUse])) {
                    if ((multiExpression.MoodList.length > 0) ||
                        (multiExpression.UnknownList.length > 0)) {
                        this.calculateMoodAndUnknownExpression(multiExpression, measureIndex, staffIndexToUse);
                    }
                }
            }
        }
    }

    /**
     * Calculates the desired stem direction depending on the number (or type) of voices.
     * If more than one voice is there, the main voice (typically the first or upper voice) will get stem up direction.
     * The others get stem down direction.
     * @param voiceEntry the voiceEntry for which the stem direction has to be calculated
     */
    private calculateStemDirectionFromVoices(voiceEntry: VoiceEntry): void {
        // Stem direction calculation:
        const hasLink: boolean = voiceEntry.ParentSourceStaffEntry.Link !== undefined;
        if (hasLink) {
            // in case of StaffEntryLink don't check mainVoice / linkedVoice
            if (voiceEntry === voiceEntry.ParentSourceStaffEntry.VoiceEntries[0]) {
                // set stem up:
                voiceEntry.WantedStemDirection = StemDirectionType.Up;
                return;
            } else {
                // set stem down:
                voiceEntry.WantedStemDirection = StemDirectionType.Down;
                return;
            }
        } else {
            if (this.isSecondaryVoice(voiceEntry)) {
                // Linked (secondary) voice: stem down. With AutoStemSecondaryVoicesWhenAloneInMeasure, a secondary
                //   voice that is the only voice with entries in this measure on this staff has no voice to avoid and
                //   keeps WantedStemDirection undefined, i.e. gets pitch-based stems (#1719). Checking only the same
                //   staff entry would not do: under a sustained main-voice note the secondary voice's notes would
                //   flip to pitch-based stems mid-measure (e.g. The Entertainer m.56).
                if (!this.rules.AutoStemSecondaryVoicesWhenAloneInMeasure || this.otherVoicePresentInMeasure(voiceEntry)) {
                    voiceEntry.WantedStemDirection = StemDirectionType.Down;
                }
            } else {
                // if this voiceEntry belongs to the mainVoice:
                // check first that there are also more voices present (not counting those left out of the layout):
                //   The note's own grace notes, before or after it, share its staff entry, but are no other voice: counting
                //   them turned the stem up on the notes with grace notes in a staff with a single voice (Quantz, Flute
                //   Concerto QV 5:174, the trills ending in two grace notes). The grace notes themselves keep the stem up.
                //   Same as osmd-dart.
                const voiceEntries: VoiceEntry[] = voiceEntry.ParentSourceStaffEntry.VoiceEntries;
                if (voiceEntries.length > 1 && voiceEntries.some((entry: VoiceEntry): boolean =>
                    entry !== voiceEntry && (voiceEntry.IsGrace || entry.ParentVoice !== voiceEntry.ParentVoice) &&
                    !this.isLeftOutOfLayout(entry.ParentVoice))) {
                    // as this voiceEntry belongs to the mainVoice: stem Up
                    voiceEntry.WantedStemDirection = StemDirectionType.Up;
                }
            }
        }
        // setBeamNotesWantedStemDirections() will be called at end of measure (createGraphicalMeasure)
    }

    /**
     * A grace note with no stem in the XML, whose slur to its main note the XML places above (below), gets a down (up)
     * stem, opposite the slur: with the up stem OSMD otherwise gives it (as the main voice next to the main note's voice
     * entry), the arc over the notes ran through the grace notes' stems and flags (Couperin, Concerts royaux II Air
     * tendre m37). The 1722 print, like the grace notes there that have a stem in the XML, draws the stem opposite the slur.
     */
    private setGraceStemAwayFromSlur(voiceEntry: VoiceEntry): void {
        if (!voiceEntry.IsGrace || !this.rules.SlurPlacementFromXML) {
            return;
        }
        // beamed grace notes follow the beam's first note, where the slur starts
        const beam: Beam = voiceEntry.Notes[0]?.NoteBeam;
        const source: VoiceEntry = beam?.Notes.length > 0 ? beam.Notes[0].ParentVoiceEntry : voiceEntry;
        if (!source.IsGrace || !source.DrawsGraceGroupSlur) {
            return;
        }
        if (source.GraceSlurPlacement === PlacementEnum.Above) {
            voiceEntry.WantedStemDirection = StemDirectionType.Down;
        } else if (source.GraceSlurPlacement === PlacementEnum.Below) {
            voiceEntry.WantedStemDirection = StemDirectionType.Up;
        }
    }

    /** Whether a voice other than the given entry's has an entry (note or rest) in the same measure on the same staff,
     *  with onlyVisible one with a note or rest that is drawn (Note.isVisible()), e.g. not of a voice only for playback
     *  (print-object="no"). A voice left out of the layout (hidden, see isLeftOutOfLayout()) doesn't count.
     *  A voice with most of its entries of the measure on another staff doesn't count: it only crosses into this staff,
     *  e.g. the top notes of a left-hand arpeggio in the right hand's staff (Dichterliebe m.9). */
    private otherVoicePresentInMeasure(voiceEntry: VoiceEntry, onlyVisible: boolean = false, before: number = Infinity): boolean {
        return this.otherVoiceHasEntryInMeasure(voiceEntry, (otherVoiceEntry: VoiceEntry): boolean =>
            !this.isLeftOutOfLayout(otherVoiceEntry.ParentVoice) && otherVoiceEntry.ParentVoice.VoiceId < before &&
            (!onlyVisible || otherVoiceEntry.Notes.some((note: Note) => note.isVisible())));
    }

    /** Whether a voice left out of the layout (hidden, see isLeftOutOfLayout()) has an entry in the same measure on the same staff
     *  as the given entry, so that the given entry's voice is laid out without it there, e.g. as the only voice of the staff.
     *  Like in otherVoicePresentInMeasure(), a voice with most of its entries of the measure on another staff doesn't count. */
    private leftOutVoicePresentInMeasure(voiceEntry: VoiceEntry): boolean {
        if (!voiceEntry.ParentSourceStaffEntry.ParentStaff.Voices.some((voice: Voice): boolean => this.isLeftOutOfLayout(voice))) {
            return false; // nothing left out on the staff: the common case, without looking through the measure
        }
        return this.otherVoiceHasEntryInMeasure(voiceEntry, (otherVoiceEntry: VoiceEntry): boolean =>
            this.isLeftOutOfLayout(otherVoiceEntry.ParentVoice));
    }

    /** Whether a voice other than the given entry's has an entry that fulfills the condition in the same measure on the same staff,
     *  except a voice with most of its entries of the measure on another staff (see otherVoicePresentInMeasure()). */
    private otherVoiceHasEntryInMeasure(voiceEntry: VoiceEntry, condition: (otherVoiceEntry: VoiceEntry) => boolean): boolean {
        const staffEntry: SourceStaffEntry = voiceEntry.ParentSourceStaffEntry;
        const staffIndex: number = staffEntry.ParentStaff.idInMusicSheet;
        const measure: SourceMeasure = staffEntry.VerticalContainerParent.ParentMeasure;
        for (const container of measure.VerticalSourceStaffEntryContainers) {
            const otherStaffEntry: SourceStaffEntry = container.StaffEntries[staffIndex];
            if (!otherStaffEntry) {
                continue;
            }
            for (const otherVoiceEntry of otherStaffEntry.VoiceEntries) {
                if (otherVoiceEntry.ParentVoice !== voiceEntry.ParentVoice && condition(otherVoiceEntry) &&
                    !this.voiceMostlyOnOtherStaves(otherVoiceEntry.ParentVoice, measure, staffIndex)) {
                    return true;
                }
            }
        }
        return false;
    }

    /** Whether the notes of the voice are left out of the layout, as if they weren't there: a voice hidden in its shown instrument
     *  (Voice.isHiddenInShownInstrument()), unless EngravingRules.HiddenVoicesKeepLayout lays it out like hidden notes. */
    private isLeftOutOfLayout(voice: Voice): boolean {
        return !this.rules.HiddenVoicesKeepLayout && voice.isHiddenInShownInstrument();
    }

    /** Whether the entry's voice gets the stems of a secondary voice (down where other voices are), not those of the main voice
     *  (up): a linked voice (LinkedVoice, not the first voice of its staff, e.g. a hymn's alto under the soprano), unless all the
     *  voices before it on the staff are left out of the layout (see isLeftOutOfLayout()): then it's the first voice drawn there,
     *  e.g. the alto with the soprano hidden. */
    private isSecondaryVoice(voiceEntry: VoiceEntry): boolean {
        const voice: Voice = voiceEntry.ParentVoice;
        if (!(voice instanceof LinkedVoice)) {
            return false;
        }
        const staffVoices: Voice[] = voiceEntry.ParentSourceStaffEntry.ParentStaff.Voices;
        const index: number = staffVoices.indexOf(voice);
        return index <= 0 || staffVoices.slice(0, index).some((staffVoice: Voice): boolean => !this.isLeftOutOfLayout(staffVoice));
    }

    /** The voice entries of the source staff entry to lay out: all except those of voices left out of the layout (hidden, see
     *  isLeftOutOfLayout()). Where only such voices start, none, so that the staff entry is left out too, unless it has more to
     *  draw than notes, like a chord symbol or a clef or key change: then their entries are laid out to carry it, but not drawn
     *  (Note.isVisible() is false for them), like hidden notes (print-object="no"). */
    private voiceEntriesToLayOut(sourceStaffEntry: SourceStaffEntry): VoiceEntry[] {
        const voiceEntries: VoiceEntry[] = sourceStaffEntry.VoiceEntries;
        if (!voiceEntries.some((voiceEntry: VoiceEntry): boolean => this.isLeftOutOfLayout(voiceEntry.ParentVoice))) {
            return voiceEntries;
        }
        const laidOut: VoiceEntry[] = voiceEntries.filter((voiceEntry: VoiceEntry): boolean => !this.isLeftOutOfLayout(voiceEntry.ParentVoice));
        const hasMoreThanNotes: boolean = sourceStaffEntry.Instructions.length > 0 || sourceStaffEntry.Link !== undefined ||
            this.rules.RenderChordSymbols && sourceStaffEntry.ChordContainers?.length > 0;
        return laidOut.length === 0 && hasMoreThanNotes ? voiceEntries : laidOut;
    }

    /** Draws the lyrics of the voices that are left out of the layout at the staff entry (hidden, see voiceEntriesToLayOut()) under
     *  the visible notes that start there, for the verses that these have no lyrics of themselves: e.g. a hymn's lyrics, given with
     *  the soprano, under the alto when only the alto is shown (EngravingRules.RenderLyricsOfHiddenVoices). Where no visible note
     *  starts, the syllable is left out. */
    private handleLyricsOfLeftOutVoices(sourceStaffEntry: SourceStaffEntry, laidOutVoiceEntries: VoiceEntry[],
                                        graphicalStaffEntry: GraphicalStaffEntry, openLyricWords: LyricWord[]): void {
        if (!this.rules.RenderLyricsOfHiddenVoices || laidOutVoiceEntries.length === sourceStaffEntry.VoiceEntries.length) {
            return; // nothing left out here, or the left-out entries are laid out to carry e.g. a chord symbol, but no visible note
        }
        const visibleNoteStartsHere: boolean = laidOutVoiceEntries.some((voiceEntry: VoiceEntry): boolean =>
            !voiceEntry.IsGrace && voiceEntry.Notes.some((note: Note): boolean => !note.isRest() && note.isVisible()));
        if (!visibleNoteStartsHere) {
            return;
        }
        for (const voiceEntry of sourceStaffEntry.VoiceEntries) {
            if (!voiceEntry.IsGrace && voiceEntry.LyricsEntries.size() > 0 && !laidOutVoiceEntries.includes(voiceEntry)) {
                this.handleVoiceEntryLyrics(voiceEntry, graphicalStaffEntry, openLyricWords, true);
            }
        }
    }

    /** Whether the voice has more entries in the measure on other staves than on the staff with the given index. */
    private voiceMostlyOnOtherStaves(voice: Voice, measure: SourceMeasure, staffIndex: number): boolean {
        let entriesOnStaff: number = 0;
        let entriesElsewhere: number = 0;
        for (const container of measure.VerticalSourceStaffEntryContainers) {
            container.StaffEntries.forEach((staffEntry: SourceStaffEntry, index: number) => {
                if (staffEntry?.VoiceEntries.some((entry: VoiceEntry) => entry.ParentVoice === voice)) {
                    if (index === staffIndex) {
                        entriesOnStaff++;
                    } else {
                        entriesElsewhere++;
                    }
                }
            });
        }
        return entriesElsewhere > entriesOnStaff;
    }

    /** Sets a voiceEntry's stem direction to one already set in other notes in its beam, if it has one. */
    private setBeamNotesWantedStemDirections(voiceEntry: VoiceEntry): void {
        if (!(voiceEntry.Notes.length > 0)) {
            return;
        }
        // Only without a direction of its own (from the XML): a beam with stems in both directions (a low bass note with
        //   its stem up under a chord with its stem down, Parisotti, Vivaldi Un certo Piano m30; renderer leftovers 2,
        //   2-2 P10-B3) keeps them, as osmd_dart does. Upstream set every note of the beam to the first direction found
        //   because VexFlow drew the other direction's stem "unending"; VexFlowPatch beam.js extends such a stem across
        //   the beam (as VexFlow 4).
        if (voiceEntry.WantedStemDirection !== StemDirectionType.Undefined && voiceEntry.WantedStemDirection !== undefined) {
            return;
        }
        const beam: Beam = voiceEntry.Notes[0].NoteBeam;
        if (beam) {
            // if there is a beam, find any already set stemDirection in the beam:
            // Skip hidden notes (notehead="none") when determining beam direction
            for (const note of beam.Notes) {
                // if (note.ParentVoiceEntry === voiceEntry) {
                //     continue; // this could cause a misreading, also potentially in cross-staf beams, in any case it's unnecessary.
                //} else if

                // Skip notes with NONE notehead - they shouldn't influence beam direction
                if (note.Notehead?.Shape === NoteHeadShape.NONE) {
                    continue;
                }

                if (note.ParentVoiceEntry.WantedStemDirection !== StemDirectionType.Undefined) {
                    if (note.ParentVoiceEntry.ParentSourceStaffEntry.ParentStaff.Id === voiceEntry.ParentSourceStaffEntry.ParentStaff.Id) {
                        // set the stem direction
                        voiceEntry.WantedStemDirection = note.ParentVoiceEntry.WantedStemDirection;
                        break;
                    }
                }
            }
        }
    }
}
