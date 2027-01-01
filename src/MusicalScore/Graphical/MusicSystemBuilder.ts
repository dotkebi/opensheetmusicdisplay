import {GraphicalMeasure} from "./GraphicalMeasure";
import {GraphicalMusicPage} from "./GraphicalMusicPage";
import {EngravingRules} from "./EngravingRules";
import {RhythmInstruction} from "../VoiceData/Instructions/RhythmInstruction";
import {KeyInstruction} from "../VoiceData/Instructions/KeyInstruction";
import {ClefInstruction} from "../VoiceData/Instructions/ClefInstruction";
import {SourceMeasure} from "../VoiceData/SourceMeasure";
import {MusicSystem, SystemLabelsEnum} from "./MusicSystem";
import {BoundingBox} from "./BoundingBox";
import {Staff} from "../VoiceData/Staff";
import {Instrument} from "../Instrument";
import {PointF2D} from "../../Common/DataObjects/PointF2D";
import { LyricRows } from "./LyricRows";
import {StaffLine} from "./StaffLine";
import {GraphicalLine} from "./GraphicalLine";
import {GraphicalLabel} from "./GraphicalLabel";
import {SourceStaffEntry} from "../VoiceData/SourceStaffEntry";
import {AbstractNotationInstruction} from "../VoiceData/Instructions/AbstractNotationInstruction";
import {SystemLinesEnum} from "./SystemLinesEnum";
import {GraphicalMusicSheet} from "./GraphicalMusicSheet";
import { ITransposeCalculator } from "../Interfaces/ITransposeCalculator";
import {MidiInstrument} from "../VoiceData/Instructions/ClefInstruction";
import {CollectionUtil} from "../../Util/CollectionUtil";
import {SystemLinePosition} from "./SystemLinePosition";
import { MusicSheet } from "../MusicSheet";

export class MusicSystemBuilder {
    protected measureList: GraphicalMeasure[][];
    protected graphicalMusicSheet: GraphicalMusicSheet;
    protected currentSystemParams: SystemBuildParameters;
    protected numberOfVisibleStaffLines: number;
    protected rules: EngravingRules;
    protected measureListIndex: number;
    protected musicSystems: MusicSystem[] = [];

    /**
     * Does the mapping from the currently visible staves to the global staff-list of the music sheet.
     */
    protected visibleStaffIndices: number[];
    protected activeRhythm: RhythmInstruction[];
    protected activeKeys: KeyInstruction[];
    protected activeClefs: ClefInstruction[];
    protected globalSystemIndex: number = 0;
    protected leadSheet: boolean = false;
    /** The width (units) the words at the end of the piece's last measure take after its final barline
     *  (MusicSheetCalculator.endWordsWidth()), set by the calculator. The final system is stretched that much less than the
     *  staff line's width where they are wider than the courtesy signs and half the page's right margin, so that they end
     *  inside the page. Same as osmd-dart. */
    public endWordsWidth: (sourceMeasure: SourceMeasure) => number;
    /** The width (units) of the words drawn at the multiple rest measure a source measure begins
     *  (MusicSheetCalculator.multiRestWordsWidth()), set by the calculator: it is at least that wide. */
    public multiRestWordsWidth: (sourceMeasure: SourceMeasure) => number;
    /** The width (units) of a measure ending its staff line that its words need
     *  (MusicSheetCalculator.lastMeasureWordsWidth()), set by the calculator. */
    public lastMeasureWordsWidth: (measures: GraphicalMeasure[]) => number;
    /** The width (units) that tempo words with their metronome mark on one line need from the start of their measure
     *  (MusicSheetCalculator.tempoRowsWidth()), set by the calculator. */
    public tempoRowsWidth: (measure: GraphicalMeasure) => number;
    /** Gives the notes of a measure starting a system the accidentals they get there, and its new minimum width
     *  (MusicSheetCalculator.showAccidentalsAtSystemStart()), set by the calculator. */
    public showAccidentalsAtSystemStart: (sourceMeasure: SourceMeasure) => void;
    /** How far the words after the final barline reach beyond the end of the current system's staff lines (see endWordsWidth). */
    protected systemEndOverhang: number = 0;

    public initialize(
        graphicalMusicSheet: GraphicalMusicSheet, measureList: GraphicalMeasure[][], numberOfStaffLines: number): void {
        this.leadSheet = graphicalMusicSheet.LeadSheet;
        this.graphicalMusicSheet = graphicalMusicSheet;
        this.rules = this.graphicalMusicSheet.ParentMusicSheet.Rules;
        this.measureList = measureList;
        this.numberOfVisibleStaffLines = numberOfStaffLines;
        this.activeRhythm = new Array(this.numberOfVisibleStaffLines);
        this.activeKeys = new Array(this.numberOfVisibleStaffLines);
        this.activeClefs = new Array(this.numberOfVisibleStaffLines);
        this.initializeActiveInstructions(this.measureList[0]);
    }

    public buildMusicSystems(): MusicSystem[] {
        const systemMaxWidth: number = this.getFullPageSystemWidth();
        let prevMeasureEndsPart: boolean = false;
        this.measureListIndex = 0;
        this.currentSystemParams = new SystemBuildParameters();
        // Each measure gets the staffline of this layout when it's added to a system (see addStaveMeasuresToSystem()). The ones
        //   after the last system laid out (MaxSystemToDrawNumber) aren't in one, also when a layout before had them in one.
        for (const measures of this.measureList) {
            for (const measure of measures ?? []) {
                if (measure) {
                    measure.ParentStaffLine = undefined;
                }
            }
        }

        // the first System - create also its Labels
        this.currentSystemParams.currentSystem = this.initMusicSystem();
        this.currentSystemParams.maxLabelLength = this.currentSystemParams.currentSystem.MaxLabelLength;

        // let numberOfMeasures: number = 0;
        // for (let idx: number = 0, len: number = this.measureList.length; idx < len; ++idx) {
        //     if (this.measureList[idx].length > 0) {
        //         numberOfMeasures++;
        //     }
        // }
        // console.log(`numberOfMeasures: ${numberOfMeasures}`);

        // go through measures and add to system until system gets too long -> finish system and start next system [line break, new system].
        while (this.measureListIndex < this.measureList.length) {
            const graphicalMeasures: GraphicalMeasure[] = this.measureList[this.measureListIndex];
            if (!graphicalMeasures || !graphicalMeasures[0]) {
                this.measureListIndex++;
                continue; // previous measure was probably multi-rest, skip this one
            }
            const sourceMeasure: SourceMeasure = graphicalMeasures[0].parentSourceMeasure;
            const isSystemStartMeasure: boolean = this.currentSystemParams.IsSystemStartMeasure();
            sourceMeasure.IsSystemStartMeasure = isSystemStartMeasure;
            if (isSystemStartMeasure && graphicalMeasures.some(measure => measure?.AccidentalsAtSystemStart.length > 0)) {
                // a measure that didn't fit in the system before comes here again as the first one of the next system
                for (const measure of graphicalMeasures) {
                    measure?.resetLayout(); // without the instructions it got in the system before
                }
                this.showAccidentalsAtSystemStart?.(sourceMeasure);
            }
            for (let idx: number = 0, len: number = graphicalMeasures.length; idx < len; ++idx) {
                // graphicalMeasures[idx].InitiallyActiveClef = this.activeClefs[idx]; // too early to know clef
                graphicalMeasures[idx].resetLayout();
            }
            // a multiple rest measure ends a part where its last measure does, with a final barline
            const sourceMeasureEndsPart: boolean = this.getLastMeasureOfMultiRest(sourceMeasure).HasEndLine;
            const sourceMeasureBreaksSystem: boolean = sourceMeasureEndsPart && this.rules.NewPartAndSystemAfterFinalBarline;
            const isFirstSourceMeasure: boolean = sourceMeasure === this.graphicalMusicSheet.ParentMusicSheet.getFirstSourceMeasure();
            let currentMeasureBeginInstructionsWidth: number = this.rules.MeasureLeftMargin;
            let currentMeasureEndInstructionsWidth: number = 0;

            // calculate the current Measure Width:
            // The width of a measure is build up from
            // 1. the begin instructions (clef, Key, Rhythm),
            // 2. the staff entries (= notes) and
            // 3. the end instructions (actually only clefs)
            const measureStartLine: SystemLinesEnum = this.getMeasureStartLine();
            currentMeasureBeginInstructionsWidth += this.getLineWidth(graphicalMeasures[0], measureStartLine, isSystemStartMeasure);
            if (!this.leadSheet) {
                let forceShowRhythm: boolean = false;
                if (prevMeasureEndsPart && this.rules.ShowRhythmAgainAfterPartEndOrFinalBarline) {
                    forceShowRhythm = true;
                }
                currentMeasureBeginInstructionsWidth += this.addBeginInstructions(  graphicalMeasures,
                                                                                    isSystemStartMeasure,
                                                                                    isFirstSourceMeasure || forceShowRhythm);
                // forceShowRhythm could be a fourth parameter instead in addBeginInstructions, but only affects RhythmInstruction for now.
                currentMeasureEndInstructionsWidth += this.addEndInstructions(graphicalMeasures);
            }
            // room before the first notes: of a system for the ties continued into them, of any measure for the dynamics
            //   before the stems of tremolos between the staves
            //   (VexFlowMeasure.reserveFirstNoteRoom(); generally don't want to reference Vexflow classes here)
            const currentMeasureFirstNoteRoom: number =
                (graphicalMeasures.find(measure => measure)?.constructor as any)?.reserveFirstNoteRoom?.(graphicalMeasures,
                                                                                                         isSystemStartMeasure) ?? 0;
            let currentMeasureVarWidth: number = 0;
            for (let i: number = 0; i < this.numberOfVisibleStaffLines; i++) {
                currentMeasureVarWidth = Math.max(currentMeasureVarWidth, graphicalMeasures[i].minimumStaffEntriesWidth);
            }

            // take into account the LineWidth after each Measure
            const measureEndLine: SystemLinesEnum = this.getMeasureEndLine();
            currentMeasureEndInstructionsWidth += this.getLineWidth(graphicalMeasures[0], measureEndLine, isSystemStartMeasure);
            let nextMeasureBeginInstructionWidth: number = this.rules.MeasureLeftMargin;

            // Check if there are key or rhythm change instructions within the next measure:
            let nextSourceMeasure: SourceMeasure = undefined;
            if (this.measureListIndex + 1 < this.measureList.length) {
                const nextGraphicalMeasures: GraphicalMeasure[] = this.measureList[this.measureListIndex + 1];
                // TODO: consider multirest. then the next graphical measure may not exist. but there shouldn't be hidden changes here.
                nextSourceMeasure = nextGraphicalMeasures[0]?.parentSourceMeasure;
                if (nextSourceMeasure?.hasBeginInstructions()) {
                    nextMeasureBeginInstructionWidth += this.addBeginInstructions(nextGraphicalMeasures, false, false);
                }
            }
            let totalMeasureWidth: number = currentMeasureBeginInstructionsWidth + currentMeasureFirstNoteRoom +
                currentMeasureEndInstructionsWidth + currentMeasureVarWidth;
            if (this.rules.RenderMultipleRestMeasures && graphicalMeasures[0]?.parentSourceMeasure?.multipleRestMeasures) {
                currentMeasureVarWidth = Math.max(this.rules.MultipleRestMeasureDefaultWidth,
                                                  this.multiRestWordsWidth?.(graphicalMeasures[0].parentSourceMeasure) ?? 0);
                totalMeasureWidth = currentMeasureBeginInstructionsWidth + currentMeasureFirstNoteRoom +
                    currentMeasureEndInstructionsWidth + currentMeasureVarWidth;
                // Set minimumStaffEntriesWidth so stretchMusicSystem uses a correct value (not -1 from constructor)
                for (let i: number = 0; i < this.numberOfVisibleStaffLines; i++) {
                    if (graphicalMeasures[i]) {
                        graphicalMeasures[i].minimumStaffEntriesWidth = currentMeasureVarWidth;
                    }
                }
            }
            const currentMeasureNumberInSystem: number = this.currentSystemParams.systemMeasures.length;
            const labelWidth: number = this.currentSystemParams.maxLabelLength > 0
                ? this.currentSystemParams.maxLabelLength + this.rules.SystemLabelsRightMargin : 0;
            const measureFitsInSystem: boolean =
                this.currentSystemParams.currentWidth + totalMeasureWidth + nextMeasureBeginInstructionWidth + labelWidth < systemMaxWidth;
            const doXmlPageBreak: boolean = this.rules.NewPageAtXMLNewPageAttribute && sourceMeasure.printNewPageXml;
            const impliedSystemBreak: boolean = doXmlPageBreak || // also create new system if doing page break
                (this.rules.NewSystemAtXMLNewPageAttribute && sourceMeasure.printNewPageXml);
            // Reuse the normal end-of-system courtesy measure. Never alter the logical signature.
            const courtesyBreak = !this.rules.RenderSingleHorizontalStaffline &&
                (sourceMeasure.printNewSystemXml || sourceMeasure.printNewPageXml) &&
                this.graphicalMusicSheet.ParentMusicSheet.courtesyBreaks.has(this.measureListIndex + 1);
            const doExplicitLineBreak: boolean = impliedSystemBreak || courtesyBreak ||
                (this.rules.NewSystemAtXMLNewSystemAttribute && sourceMeasure.printNewSystemXml) ||
                this.hiddenStavesBeginSystem(sourceMeasure);
            const doXmlLineBreak: boolean = doExplicitLineBreak ||
                currentMeasureNumberInSystem === this.rules.RenderXMeasuresPerLineAkaSystem && currentMeasureNumberInSystem > 0;
            if (isSystemStartMeasure || (measureFitsInSystem && !doXmlLineBreak)) {
                this.rememberStateBeforeMeasure(graphicalMeasures, totalMeasureWidth, prevMeasureEndsPart);
                this.addMeasureToSystem(
                    graphicalMeasures, measureStartLine, measureEndLine, totalMeasureWidth,
                    currentMeasureBeginInstructionsWidth, currentMeasureVarWidth, currentMeasureEndInstructionsWidth,
                    currentMeasureFirstNoteRoom
                );
                this.updateActiveClefs(sourceMeasure, graphicalMeasures);
                this.measureListIndex++;
                if (sourceMeasureBreaksSystem) {
                    if (this.rules.MaxSystemToDrawNumber === this.musicSystems.length) {
                        this.finalizeCurrentSystem(graphicalMeasures, !this.rules.StretchLastSystemLine, false);
                        return this.musicSystems;
                    }
                    this.finalizeCurrentAndCreateNewSystem(graphicalMeasures, !this.rules.StretchLastSystemLine, false);
                }
                prevMeasureEndsPart = sourceMeasureEndsPart;
            } else {
                if (this.rules.MaxSystemToDrawNumber === this.musicSystems.length) {
                    this.finalizeCurrentSystem(graphicalMeasures, false, true, doXmlPageBreak);
                    return this.musicSystems;
                }
                if (!doExplicitLineBreak && this.takeBackMeasureForLastSystem(sourceMeasure, totalMeasureWidth, systemMaxWidth)) {
                    // the measure before starts the next system instead
                    prevMeasureEndsPart = this.currentSystemParams.beforeLastMeasure.prevMeasureEndsPart;
                    this.finalizeCurrentAndCreateNewSystem(this.measureList[this.measureListIndex], false, true);
                    continue;
                }
                // finalize current system and prepare a new one
                this.finalizeCurrentAndCreateNewSystem(graphicalMeasures, false, true, doXmlPageBreak);
                // don't increase measure index to check this measure now again
                // don't set prevMeasureEndsPart in this case! because we will loop with the same measure again.
            }
        }
        if (this.currentSystemParams.systemMeasures.length > 0) {
            if (this.rules.MaxSystemToDrawNumber === this.musicSystems.length) {
                this.finalizeCurrentSystem(this.measureList[this.measureList.length - 1], !this.rules.StretchLastSystemLine, false);
                return this.musicSystems;
            }
            // TODO FixedMeasureWidth: last measure will have a different stretch factor, misaligning measures and widths. use previous stretch factor instead
            this.finalizeCurrentAndCreateNewSystem(this.measureList[this.measureList.length - 1], !this.rules.StretchLastSystemLine, false);
        }
        return this.musicSystems;
    }

    /** Whether a new system begins at the measure because the MusicXML hides other staves from it on
     * (MusicSheet.hiddenStavesChangeBefore()). */
    protected hiddenStavesBeginSystem(sourceMeasure: SourceMeasure): boolean {
        return !this.rules.RenderSingleHorizontalStaffline &&
            this.graphicalMusicSheet.ParentMusicSheet.hiddenStavesChangeBefore(sourceMeasure);
    }

    /** Remembers the state before the measures are added to the current system (see takeBackMeasureForLastSystem()). */
    protected rememberStateBeforeMeasure(measures: GraphicalMeasure[], totalMeasureWidth: number, prevMeasureEndsPart: boolean): void {
        const params: SystemBuildParameters = this.currentSystemParams;
        params.beforeLastMeasure = {
            activeClefs: this.activeClefs.slice(),
            activeKeys: this.activeKeys.slice(),
            activeRhythm: this.activeRhythm.slice(),
            currentSystemFixWidth: params.currentSystemFixWidth,
            currentSystemVarWidth: params.currentSystemVarWidth,
            currentWidth: params.currentWidth,
            measureListIndex: this.measureListIndex,
            measures: measures,
            prevMeasureEndsPart: prevMeasureEndsPart,
            totalMeasureWidth: totalMeasureWidth,
        };
    }

    /**
     * Takes the last measure of the current system back out of it, so that it starts the next system, when the measure
     * after it doesn't fit in the current system (its width, or RenderXMeasuresPerLineAkaSystem) and would be alone in the
     * next one, as the piece's last measure or because other staves are hidden after it (hiddenStavesBeginSystem(),
     * EngravingRules.AvoidSingleMeasureLastSystem).
     * Not when less than two measures would stay in the current system, or the two measures wouldn't fit in one system.
     * Same as osmd-dart (_takeBackMeasureForLastSystem).
     * @param sourceMeasure the measure that doesn't fit in the current system
     * @param totalMeasureWidth its width
     * @param systemMaxWidth the width of a system
     * @returns whether the measure was taken back. The measureListIndex is then its index.
     */
    protected takeBackMeasureForLastSystem(sourceMeasure: SourceMeasure, totalMeasureWidth: number, systemMaxWidth: number): boolean {
        const params: SystemBuildParameters = this.currentSystemParams;
        const before: StateBeforeMeasure = params.beforeLastMeasure;
        const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
        if (!this.rules.AvoidSingleMeasureLastSystem || params.systemMeasures.length < 3) {
            return false;
        }
        const nextMeasure: SourceMeasure = sourceMeasures[this.getLastMeasureOfMultiRest(sourceMeasure).measureListIndex + 1];
        if (nextMeasure && !this.hiddenStavesBeginSystem(nextMeasure)) {
            return false; // the measure isn't alone in the next system
        }
        const system: MusicSystem = params.currentSystem;
        const labelWidth: number = params.maxLabelLength > 0 ? params.maxLabelLength + this.rules.SystemLabelsRightMargin : 0;
        // at the start of a system, the measure also gets the clefs and keys, like the current system's first measure
        const beginInstructionsWidth: number = system.StaffLines[0].Measures[0].beginInstructionsWidth;
        // and, as the second part of a measure, accidentals of the first part again (at most 1.5 units each)
        const accidentalsWidth: number = 1.5 * before.measures.reduce((sum: number, measure: GraphicalMeasure) =>
            sum + (measure?.AccidentalsAtSystemStart.filter(accidental => accidental.atSystemStart && !accidental.inSystem).length ?? 0), 0);
        if (beginInstructionsWidth + before.totalMeasureWidth + accidentalsWidth + totalMeasureWidth + this.rules.MeasureLeftMargin + labelWidth >=
            systemMaxWidth) {
            return false;
        }
        for (const staffLine of system.StaffLines) {
            staffLine.Measures.pop();
        }
        for (const measure of before.measures) {
            measure.ParentStaffLine = undefined;
        }
        system.GraphicalMeasures.pop();
        params.systemMeasures.pop();
        params.systemMeasureIndex--;
        params.currentWidth = before.currentWidth;
        params.currentSystemFixWidth = before.currentSystemFixWidth;
        params.currentSystemVarWidth = before.currentSystemVarWidth;
        this.activeClefs = before.activeClefs;
        this.activeKeys = before.activeKeys;
        this.activeRhythm = before.activeRhythm;
        this.measureListIndex = before.measureListIndex;
        return true;
    }

    /**
     * calculates the y positions of the staff lines within a system and
     * furthermore the y positions of the systems themselves.
     */
    public calculateSystemYLayout(): void {
        for (const musicSystem of this.musicSystems) {
            this.optimizeDistanceBetweenStaffLines(musicSystem);
        }

        // set y positions of systems using the previous system and a fixed distance.
        this.calculateMusicSystemsRelativePositions();
    }

    /**
     * Set the Width of the staff-Measures of one source measure.
     * @param graphicalMeasures
     * @param width
     * @param beginInstrWidth
     * @param endInstrWidth
     */
    protected setMeasureWidth(graphicalMeasures: GraphicalMeasure[], width: number, beginInstrWidth: number, endInstrWidth: number): void {
        for (let idx: number = 0, len: number = graphicalMeasures.length; idx < len; ++idx) {
            const measure: GraphicalMeasure = graphicalMeasures[idx];
            measure.setWidth(width);
            if (beginInstrWidth > 0) {
                measure.beginInstructionsWidth = beginInstrWidth;
            }
            if (endInstrWidth > 0) {
                measure.endInstructionsWidth = endInstrWidth;
            }
        }
    }

    /**
     * When the actual source measure doesn't fit any more, this method finalizes the current system and
     * opens up a new empty system, where the actual measure will be added in the next iteration
     * (if a measure is left, see hasMeasuresLeft()).
     * @param measures
     * @param isPartEndingSystem
     */
    protected finalizeCurrentAndCreateNewSystem(measures: GraphicalMeasure[],
                                                systemEndsPart: boolean = false,
                                                checkExtraInstructionMeasure: boolean = true,
                                                startNewPage: boolean = false): void {
        this.finalizeCurrentSystem(measures, systemEndsPart, checkExtraInstructionMeasure, startNewPage);
        this.currentSystemParams = new SystemBuildParameters(); // this and the following used to be in finalizeCurrentSystem after stretchMusicSystem
        if (measures !== undefined &&
            this.hasMeasuresLeft()) {
            this.currentSystemParams.currentSystem = this.initMusicSystem();
            this.currentSystemParams.maxLabelLength = this.currentSystemParams.currentSystem.MaxLabelLength;
        }
    }

    /**
     * Whether the measureList has a measure left to add to a system, at the measureListIndex or after it.
     * The later measures of a multiple rest measure have no graphical measures there (see getLastMeasureOfMultiRest()),
     * so none is left after a multiple rest measure that ends the measureList (the piece, or e.g. a batch of renderNext()),
     * though the measureListIndex is within the measureList.
     */
    protected hasMeasuresLeft(): boolean {
        for (let index: number = this.measureListIndex; index < this.measureList.length; index++) {
            if (this.measureList[index]?.[0]) {
                return true;
            }
        }
        return false;
    }

    protected finalizeCurrentSystem(measures: GraphicalMeasure[],
                                    systemEndsPart: boolean = false,
                                    checkExtraInstructionMeasure: boolean = true,
                                    startNewPage: boolean = false): void {
        this.currentSystemParams.currentSystem.breaksPage = startNewPage;
        this.adaptRepetitionLineWithIfNeeded();
        if (measures !== undefined &&
            checkExtraInstructionMeasure) {
            this.checkAndCreateExtraInstructionMeasure(measures);
        } else if (!this.leadSheet && this.endsSheet(measures)) {
            // the key and time read after the piece's last note, after the final barline (SourceMeasure.EndCourtesyKeys)
            this.checkAndCreateExtraInstructionMeasure(measures, true);
        }
        // (the hidden stafflines are known before the stretch, so that the system is stretched to the width its labels
        //   leave without them)
        const musicSystem: MusicSystem = this.currentSystemParams.currentSystem;
        this.removeStaffLinesHiddenInSystem(musicSystem);
        // (a part can also first be shown by a later measure of the system)
        const partsShownFirst: Set<Instrument> = this.partsShownFirst(musicSystem, line => !line.hiddenInSystem);
        const otherPartsShownFirst: boolean = partsShownFirst.size !== musicSystem.PartsShownFirst.size ||
            Array.from(partsShownFirst).some(part => !musicSystem.PartsShownFirst.has(part));
        musicSystem.PartsShownFirst = partsShownFirst;
        if (musicSystem.relabelWithoutHiddenStaffLines(this.rules.InstrumentLabelTextHeight, this.rules.SystemLabelsRightMargin,
                                                       this.rules.LabelMarginBorderFactor, musicSystem === this.musicSystems[0],
                                                       otherPartsShownFirst)) {
            this.currentSystemParams.maxLabelLength = musicSystem.MaxLabelLength;
        }
        this.stretchMusicSystem(systemEndsPart);
        this.systemEndOverhang = 0;
    }

    /**
     * The parts with a staffline shown in the system, but in none of the systems before it (see MusicSystem.PartsShownFirst).
     * @param isShown whether a staffline of the system is shown in it
     */
    protected partsShownFirst(musicSystem: MusicSystem, isShown: (staffLine: StaffLine) => boolean): Set<Instrument> {
        const parts: Set<Instrument> = new Set<Instrument>();
        const systemsBefore: MusicSystem[] = this.musicSystems.slice(0, this.musicSystems.indexOf(musicSystem));
        if (systemsBefore.length === 0) {
            return parts; // the first system shows all names
        }
        for (const staffLine of musicSystem.StaffLines) {
            const part: Instrument = staffLine.ParentStaff.ParentInstrument;
            if (isShown(staffLine) && !systemsBefore.some(system =>
                system.StaffLines.some(line => line.ParentStaff.ParentInstrument === part && !line.hiddenInSystem))) {
                parts.add(part);
            }
        }
        return parts;
    }

    /** Whether `measures` (the last ones added to the current system) are those of the piece's last source measure. */
    protected endsSheet(measures: GraphicalMeasure[]): boolean {
        const sourceMeasure: SourceMeasure = measures?.find(measure => measure?.parentSourceMeasure)?.parentSourceMeasure;
        const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
        return sourceMeasure !== undefined && sourceMeasure === sourceMeasures[sourceMeasures.length - 1] &&
            this.currentSystemParams.currentSystem.StaffLines[0]?.Measures.some(measure => measure?.parentSourceMeasure === sourceMeasure);
    }

    /**
     * Marks the stafflines of the system whose staff the MusicXML hides in all of the system's measures
     * (<staff-details print-object="no">, see SourceMeasure.HiddenStaffIndices), e.g. an ossia staff in the systems without
     * its ossia (Wagner, Siegmunds Liebeslied). Their measures aren't drawn (GraphicalMeasure.isVisible()); the stafflines
     * are taken out of the system before the staves are spaced (MusicSystem.removeHiddenStaffLines()). A staff shown in one
     * measure of the system is drawn in the whole system. At least one staffline stays.
     */
    protected removeStaffLinesHiddenInSystem(musicSystem: MusicSystem): void {
        const hidden: StaffLine[] = musicSystem.StaffLines.filter(staffLine => this.staffHiddenInAllMeasures(staffLine));
        if (hidden.length === 0 || hidden.length === musicSystem.StaffLines.length) {
            return;
        }
        for (const staffLine of hidden) {
            staffLine.hiddenInSystem = true;
        }
    }

    /** Takes the hidden stafflines out of the system (see removeStaffLinesHiddenInSystem()) and stacks the others again, as layoutSystemStaves() does. */
    protected takeOutHiddenStaffLines(musicSystem: MusicSystem): void {
        if (!musicSystem.removeHiddenStaffLines()) {
            return;
        }
        const staffLines: StaffLine[] = musicSystem.StaffLines;
        let yOffsetSum: number = 0;
        for (let i: number = 0; i < staffLines.length; i++) {
            // keep the indent of the part labels (updateMusicSystemStaffLineXPosition()): the measure numbers were placed against it
            staffLines[i].PositionAndShape.RelativePosition = new PointF2D(staffLines[i].PositionAndShape.RelativePosition.x, yOffsetSum);
            yOffsetSum += this.rules.StaffHeight;
            if (i + 1 < staffLines.length) {
                yOffsetSum += staffLines[i].ParentStaff.ParentInstrument === staffLines[i + 1].ParentStaff.ParentInstrument ?
                    this.rules.BetweenStaffDistance : this.rules.StaffDistance;
            }
        }
        musicSystem.PositionAndShape.BorderBottom = yOffsetSum;
    }

    private staffHiddenInAllMeasures(staffLine: StaffLine): boolean {
        const staffIndex: number = staffLine.ParentStaff.idInMusicSheet;
        let measured: boolean = false;
        for (const measure of staffLine.Measures) {
            const sourceMeasure: SourceMeasure = measure.parentSourceMeasure;
            if (!sourceMeasure) {
                continue; // e.g. an extra instruction measure at the system's end
            }
            measured = true;
            if (!sourceMeasure.isStaffHidden(staffIndex)) {
                return false;
            }
        }
        return measured;
    }

    /**
     * If a line repetition is ending and a new line repetition is starting at the end of the system,
     * the double repetition line has to be split into two: one at the currently ending system and
     * one at the next system.
     * (this should be refactored at some point to not use a combined end/start line but always separated lines)
     */
    protected adaptRepetitionLineWithIfNeeded(): void {
        const systemMeasures: MeasureBuildParameters[] = this.currentSystemParams.systemMeasures;
        if (systemMeasures.length >= 1) {
            const measures: GraphicalMeasure[] =
                this.currentSystemParams.currentSystem.GraphicalMeasures[this.currentSystemParams.currentSystem.GraphicalMeasures.length - 1];
            let diff: number = 0.0;
            const measureParams: MeasureBuildParameters = systemMeasures[systemMeasures.length - 1];
            if (measureParams.endLine === SystemLinesEnum.DotsBoldBoldDots) {
                measureParams.endLine = SystemLinesEnum.DotsThinBold;
                diff = measures[0].getLineWidth(SystemLinesEnum.DotsBoldBoldDots) / 2 - measures[0].getLineWidth(SystemLinesEnum.DotsThinBold);
            }
            this.currentSystemParams.currentSystemFixWidth -= diff;
            for (let idx: number = 0, len: number = measures.length; idx < len; ++idx) {
                const measure: GraphicalMeasure = measures[idx];
                measure.endInstructionsWidth -= diff;
            }
        }
    }

    protected addMeasureToSystem(
        graphicalMeasures: GraphicalMeasure[], measureStartLine: SystemLinesEnum, measureEndLine: SystemLinesEnum,
        totalMeasureWidth: number, currentMeasureBeginInstructionsWidth: number, currentVarWidth: number, currentMeasureEndInstructionsWidth: number,
        firstNoteRoom: number = 0
    ): void {
        if (this.currentSystemParams.systemMeasures.length === 0) {
            // before the system's first measure, so that the room the labels give up can take more measures
            this.fitLabelsToMeasures(currentMeasureBeginInstructionsWidth + currentMeasureEndInstructionsWidth, currentVarWidth);
        }
        this.currentSystemParams.systemMeasures.push({beginLine: measureStartLine, endLine: measureEndLine});
        this.setMeasureWidth(
            graphicalMeasures, totalMeasureWidth, currentMeasureBeginInstructionsWidth, currentMeasureEndInstructionsWidth
        );
        this.addStaveMeasuresToSystem(graphicalMeasures);
        this.currentSystemParams.currentWidth += totalMeasureWidth;
        this.currentSystemParams.currentSystemFixWidth += currentMeasureBeginInstructionsWidth + firstNoteRoom + currentMeasureEndInstructionsWidth;
        this.currentSystemParams.currentSystemVarWidth += currentVarWidth;
        this.currentSystemParams.systemMeasureIndex++;
    }

    /**
     * Replaces the current system's labels when they leave its measures too little room (EngravingRules.FitPartLabelsToMeasures),
     * e.g. in a narrow container, where the part names pushed the first measure past the staff end: the first system then
     * shows the part names on two lines, else the part abbreviations, else no labels, and later systems no abbreviations.
     * Labels leave too little room when the notes get less than their minimum width and less than 3/4 of the room they would
     * have without labels. So labels may take up to a quarter of the room of a measure wider than the system anyway,
     * e.g. a dense measure alone in a system.
     * @param fixWidth the width of the measures that isn't stretched: clefs, key and time signatures, barlines
     * @param varWidth the minimum width of the measures' notes, which is stretched to fill the system
     */
    protected fitLabelsToMeasures(fixWidth: number, varWidth: number): void {
        const system: MusicSystem = this.currentSystemParams.currentSystem;
        if (!this.rules.FitPartLabelsToMeasures || system.MaxLabelLength === 0 || varWidth <= 0 ||
            this.labelsLeaveMeasuresRoom(fixWidth, varWidth)) {
            return;
        }
        const isFirstSystem: boolean = this.musicSystems.length === 1;
        const labelsTypes: SystemLabelsEnum[] = isFirstSystem
            ? [SystemLabelsEnum.NamesOnTwoLines, SystemLabelsEnum.Abbreviations, SystemLabelsEnum.None]
            : [SystemLabelsEnum.None];
        for (const labelsType of labelsTypes) {
            system.createMusicSystemLabel(this.rules.InstrumentLabelTextHeight, this.rules.SystemLabelsRightMargin,
                                          this.rules.LabelMarginBorderFactor, isFirstSystem, labelsType);
            if (system.MaxLabelLength > 0 && this.labelsLeaveMeasuresRoom(fixWidth, varWidth)) {
                break;
            }
        }
        this.currentSystemParams.maxLabelLength = system.MaxLabelLength;
    }

    /**
     * Whether the current system's labels leave its measures enough room (see fitLabelsToMeasures()): the notes get at least
     * their minimum width, or at least 3/4 of the room they would have without labels.
     * @param fixWidth the width of the measures that isn't stretched
     * @param varWidth the minimum width of the measures' notes
     */
    private labelsLeaveMeasuresRoom(fixWidth: number, varWidth: number): boolean {
        const notesRoom: number = this.currentSystemParams.currentSystem.StaffLines[0].PositionAndShape.Size.width - fixWidth;
        const notesRoomWithoutLabels: number = this.getFullPageSystemWidth() - fixWidth;
        return notesRoom >= Math.min(varWidth, 0.75 * notesRoomWithoutLabels);
    }

    /**
     * Initialize a new [[MusicSystem]].
     * @returns {MusicSystem}
     */
    protected initMusicSystem(): MusicSystem {
        const musicSystem: MusicSystem = this.rules.SymbolFactory.createMusicSystem(this.globalSystemIndex++, this.rules);
        this.musicSystems.push(musicSystem);
        this.layoutSystemStaves(musicSystem);
        // the measure that starts it, for its margin titles (MusicSystem.marginTitles)
        for (let i: number = this.measureListIndex ?? 0; i < (this.measureList?.length ?? 0); i++) {
            const source: SourceMeasure = this.measureList[i]?.find(m => m?.parentSourceMeasure)?.parentSourceMeasure;
            if (source) {
                musicSystem.firstSourceMeasure = source;
                break;
            }
        }
        // (the system's measures fit in the room beside the labels: the first measure mostly tells which parts it shows)
        const firstMeasure: SourceMeasure = musicSystem.firstSourceMeasure;
        musicSystem.PartsShownFirst = this.partsShownFirst(musicSystem, line => !firstMeasure?.isStaffHidden(line.ParentStaff.idInMusicSheet));
        musicSystem.createMusicSystemLabel(
            this.rules.InstrumentLabelTextHeight,
            this.rules.SystemLabelsRightMargin,
            this.rules.LabelMarginBorderFactor,
            this.musicSystems.length === 1
        );
        return musicSystem;
    }

    /**
     * Get the width the system should have for a given page width.
     * @returns {number}
     */
    protected getFullPageSystemWidth(): number {
        return this.graphicalMusicSheet.ParentMusicSheet.pageWidth - this.rules.PageLeftMargin
            - this.rules.PageRightMargin - this.rules.SystemLeftMargin - this.rules.SystemRightMargin;
    }

    protected layoutSystemStaves(musicSystem: MusicSystem): void {
        const systemWidth: number = this.getFullPageSystemWidth();
        const boundingBox: BoundingBox = musicSystem.PositionAndShape;
        boundingBox.BorderLeft = 0.0;
        boundingBox.BorderRight = systemWidth;
        boundingBox.BorderTop = 0.0;
        const staffList: Staff[] = [];
        const instruments: Instrument[] = this.graphicalMusicSheet.ParentMusicSheet.Instruments;
        for (let idx: number = 0, len: number = instruments.length; idx < len; ++idx) {
            const instrument: Instrument = instruments[idx];
            if (!instrument.isVisible() || instrument.Voices.length === 0) {
                continue;
            }
            for (let idx2: number = 0, len2: number = instrument.Staves.length; idx2 < len2; ++idx2) {
                const staff: Staff = instrument.Staves[idx2];
                if (!staff?.Visible) {
                    continue;
                }
                staffList.push(staff);
            }
        }
        let multiLyrics: boolean = false;
        if (this.leadSheet) {
            for (let idx: number = 0, len: number = staffList.length; idx < len; ++idx) {
                const staff: Staff = staffList[idx];
                if (staff.ParentInstrument.LyricVersesNumbers.length > 1) {
                    multiLyrics = true;
                    break;
                }
            }
        }
        let yOffsetSum: number = 0;
        for (let i: number = 0; i < staffList.length; i++) {
            this.addStaffLineToMusicSystem(musicSystem, yOffsetSum, staffList[i]);
            yOffsetSum += this.rules.StaffHeight;
            if (i + 1 < staffList.length) {
                let yOffset: number = 0;
                if (this.leadSheet && !multiLyrics) {
                    yOffset = 2.5;
                } else {
                    if (staffList[i].ParentInstrument === staffList[i + 1].ParentInstrument) {
                        yOffset = this.rules.BetweenStaffDistance;
                    } else {
                        yOffset = this.rules.StaffDistance;
                    }
                }
                yOffsetSum += yOffset;
            }
        }
        boundingBox.BorderBottom = yOffsetSum;
    }

    /**
     * Calculate the [[StaffLine]](s) needed for a [[MusicSystem]].
     * @param musicSystem
     * @param relativeYPosition
     * @param staff
     */
    protected addStaffLineToMusicSystem(musicSystem: MusicSystem, relativeYPosition: number, staff: Staff): void {
        if (musicSystem) {
            const staffLine: StaffLine = this.rules.SymbolFactory.createStaffLine(musicSystem, staff);
            musicSystem.StaffLines.push(staffLine);
            const boundingBox: BoundingBox = staffLine.PositionAndShape;
            const relativePosition: PointF2D = new PointF2D();
            relativePosition.x = 0.0;
            boundingBox.BorderRight = musicSystem.PositionAndShape.Size.width;
            relativePosition.y = relativeYPosition;
            boundingBox.RelativePosition = relativePosition;
            boundingBox.BorderLeft = 0.0;
            boundingBox.BorderTop = 0.0;
            boundingBox.BorderBottom = this.rules.StaffHeight;
            for (let i: number = 0; i < 5; i++) {
                const start: PointF2D = new PointF2D();
                start.x = 0.0;
                start.y = i * this.rules.StaffHeight / 4;
                const end: PointF2D = new PointF2D();
                end.x = staffLine.PositionAndShape.Size.width;
                end.y = i * this.rules.StaffHeight / 4;
                if (this.leadSheet) {
                    start.y = end.y = 0;
                }
                staffLine.StaffLines[i] = new GraphicalLine(start, end, this.rules.StaffLineWidth);
            }
        }
    }

    /**
     * Initialize the active Instructions from the first [[SourceMeasure]] of first [[SourceMusicPart]].
     * Also tracks instruction changes through measures before the first visible measure (for drawFromMeasureNumber).
     * @param measureList
     */
    protected initializeActiveInstructions(measureList: GraphicalMeasure[]): void {
        const firstSourceMeasure: SourceMeasure = this.graphicalMusicSheet.ParentMusicSheet.getFirstSourceMeasure();
        if (firstSourceMeasure) {
            this.visibleStaffIndices = this.graphicalMusicSheet.getVisibleStavesIndicesFromSourceMeasure(measureList);
            for (let i: number = 0, len: number = this.visibleStaffIndices.length; i < len; i++) {
                const staffIndex: number = this.visibleStaffIndices[i];
                const graphicalMeasure: GraphicalMeasure = this.graphicalMusicSheet
                    .getGraphicalMeasureFromSourceMeasureAndIndex(firstSourceMeasure, staffIndex);
                this.activeClefs[i] = <ClefInstruction>firstSourceMeasure.FirstInstructionsStaffEntries[staffIndex].Instructions[0];
                graphicalMeasure.InitiallyActiveClef = this.activeClefs[i]; // TODO ClefInstruction.copy? doesn't exist
                const firstKeyInstruction: KeyInstruction = <KeyInstruction>firstSourceMeasure.FirstInstructionsStaffEntries[staffIndex].Instructions[1];
                if (firstKeyInstruction) {
                    let keyInstruction: KeyInstruction = KeyInstruction.copy(firstKeyInstruction);
                    keyInstruction = this.transposeKeyInstruction(keyInstruction, graphicalMeasure);
                    this.activeKeys[i] = keyInstruction;
                }
                const firstRhythmInstruction: RhythmInstruction = <RhythmInstruction>
                    firstSourceMeasure.FirstInstructionsStaffEntries[staffIndex].Instructions[2];
                // if (firstRhythmInstruction) {
                this.activeRhythm[i] = firstRhythmInstruction;
            }

            // Track instruction changes through measures before the first visible measure (for drawFromMeasureNumber).
            // This ensures clef/key/rhythm changes in non-rendered measures are properly accounted for.
            const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
            for (let measureIdx: number = 0; measureIdx < this.rules.MinMeasureToDrawIndex; measureIdx++) {
                const sourceMeasure: SourceMeasure = sourceMeasures[measureIdx];
                if (!sourceMeasure) {
                    continue;
                }
                for (let visStaffIdx: number = 0, len: number = this.visibleStaffIndices.length; visStaffIdx < len; visStaffIdx++) {
                    const staffIndex: number = this.visibleStaffIndices[visStaffIdx];
                    // Check FirstInstructionsStaffEntries for clef/key/rhythm changes
                    const firstEntry: SourceStaffEntry = sourceMeasure.FirstInstructionsStaffEntries[staffIndex];
                    if (firstEntry) {
                        for (let idx: number = 0, len2: number = firstEntry.Instructions.length; idx < len2; ++idx) {
                            const instruction: AbstractNotationInstruction = firstEntry.Instructions[idx];
                            if (instruction instanceof ClefInstruction) {
                                this.activeClefs[visStaffIdx] = <ClefInstruction>instruction;
                            } else if (instruction instanceof KeyInstruction) {
                                this.activeKeys[visStaffIdx] = <KeyInstruction>instruction;
                            } else if (instruction instanceof RhythmInstruction) {
                                this.activeRhythm[visStaffIdx] = <RhythmInstruction>instruction;
                            }
                        }
                    }
                    // Check staff entries within the measure for mid-measure clef changes
                    const entries: SourceStaffEntry[] = sourceMeasure.getEntriesPerStaff(staffIndex);
                    for (let idx: number = 0, len2: number = entries.length; idx < len2; ++idx) {
                        const staffEntry: SourceStaffEntry = entries[idx];
                        if (staffEntry.Instructions) {
                            for (let idx2: number = 0, len3: number = staffEntry.Instructions.length; idx2 < len3; ++idx2) {
                                const instruction: AbstractNotationInstruction = staffEntry.Instructions[idx2];
                                if (instruction instanceof ClefInstruction) {
                                    this.activeClefs[visStaffIdx] = <ClefInstruction>instruction;
                                } else if (instruction instanceof KeyInstruction) {
                                    this.activeKeys[visStaffIdx] = instruction;
                                }
                            }
                        }
                    }
                    // Check LastInstructionsStaffEntries for end-of-measure clef changes
                    const lastEntry: SourceStaffEntry = sourceMeasure.LastInstructionsStaffEntries[staffIndex];
                    if (lastEntry) {
                        for (let idx: number = 0, len2: number = lastEntry.Instructions.length; idx < len2; ++idx) {
                            const instruction: AbstractNotationInstruction = lastEntry.Instructions[idx];
                            if (instruction instanceof ClefInstruction) {
                                this.activeClefs[visStaffIdx] = <ClefInstruction>instruction;
                            }
                        }
                    }
                }
            }
        }
    }

    protected transposeKeyInstruction(keyInstruction: KeyInstruction, graphicalMeasure: GraphicalMeasure): KeyInstruction {
        const transposeHalftones: number = graphicalMeasure.getTransposedHalftones();
        const transposeCalculator: ITransposeCalculator = this.rules.TransposeCalculator;
        if (transposeHalftones !== keyInstruction.isTransposedBy
            && graphicalMeasure.ParentStaff.ParentInstrument.MidiInstrumentId !== MidiInstrument.Percussion
            && transposeCalculator !== undefined
        ) {
            transposeCalculator.transposeKey(
                keyInstruction,
                transposeHalftones
            );
        }
        return keyInstruction;
        // TODO we probably need to call initializeActiveInstructions() after this has been executed
        //   (though we need to call it from where this is called)
        //   since the accidentals are messed up after changing from transpose to 1 then to 0 again,
        //   probably because this.activeKeys doesn't get updated. or maybe the issue is somewhere else
    }

    /**
     * Calculate the width needed for Instructions (Key, Clef, Rhythm, Repetition) for the measure.
     * @param measures
     * @param isSystemFirstMeasure
     * @param isFirstSourceMeasure
     * @returns {number}
     */
    protected addBeginInstructions(measures: GraphicalMeasure[], isSystemFirstMeasure: boolean, isFirstSourceMeasure: boolean): number {
        const measureCount: number = measures.length;
        if (measureCount === 0) {
            return 0;
        }
        let totalBeginInstructionLengthX: number = 0.0;
        const sourceMeasure: SourceMeasure = measures[0].parentSourceMeasure;
        const staves: any[] = []; // VF.Stave. generally don't want to reference Vexflow classes here.
        for (let idx: number = 0; idx < measureCount; ++idx) {
            const measure: GraphicalMeasure = measures[idx];
            if (measure) { // MultiRestMeasure may be undefined
                staves.push((measure as any).getVFStave()); // as VexFlowMeasure
            }
            const staffIndex: number = this.visibleStaffIndices[idx];
            const beginInstructionsStaffEntry: SourceStaffEntry = sourceMeasure.FirstInstructionsStaffEntries[staffIndex];
            const beginInstructionLengthX: number = this.AddInstructionsAtMeasureBegin(
                beginInstructionsStaffEntry, measure,
                idx, isFirstSourceMeasure,
                isSystemFirstMeasure
            );
            totalBeginInstructionLengthX = Math.max(totalBeginInstructionLengthX, beginInstructionLengthX);
        }
        staves[0].formatBegModifiers(staves); // x-align notes / beginning modifiers like time signatures, e.g. for transposing instruments
        // the time signature of a stave without an interchangeable one under the same value's interchangeable one
        //   (VexFlowMeasure.alignTimeSignaturesUnderInterchangeable; generally don't want to reference Vexflow classes here)
        (measures.find(measure => measure)?.constructor as any)?.alignTimeSignaturesUnderInterchangeable?.(measures);
        return totalBeginInstructionLengthX;
    }

    /**
     * Calculates the width needed for Instructions (Clef, Repetition) for the measure.
     * @param measures
     * @returns {number}
     */
    protected addEndInstructions(measures: GraphicalMeasure[]): number {
        const measureCount: number = measures.length;
        if (measureCount === 0) {
            return 0;
        }
        let totalEndInstructionLengthX: number = 0.5;
        // a multirest ends with the clef at the end of the last measure it takes in (Saint-Saëns, Bassoon Sonata Op. 168 II m72)
        const sourceMeasure: SourceMeasure = this.lastMeasureOfMultiRest(measures[0].parentSourceMeasure);
        for (let idx: number = 0; idx < measureCount; idx++) {
            const measure: GraphicalMeasure = measures[idx];
            const staffIndex: number = this.visibleStaffIndices[idx];
            const endInstructionsStaffEntry: SourceStaffEntry = this.getEndInstructionsStaffEntry(sourceMeasure, staffIndex);
            const endInstructionLengthX: number = this.addInstructionsAtMeasureEnd(endInstructionsStaffEntry, measure, measures);
            totalEndInstructionLengthX = Math.max(totalEndInstructionLengthX, endInstructionLengthX);
        }
        return totalEndInstructionLengthX;
    }

    /**
     * Returns the instructions drawn at the end of the measure in the staff (a clef change for the next measure), if any.
     * A multiple rest measure has those of the last of its measures that has some, usually the clef change after it.
     */
    protected getEndInstructionsStaffEntry(sourceMeasure: SourceMeasure, staffIndex: number): SourceStaffEntry {
        const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
        for (let index: number = this.getLastMeasureOfMultiRest(sourceMeasure).measureListIndex; index > sourceMeasure.measureListIndex; index--) {
            const endInstructionsStaffEntry: SourceStaffEntry = sourceMeasures[index].LastInstructionsStaffEntries[staffIndex];
            if (endInstructionsStaffEntry?.Instructions.length > 0) {
                return endInstructionsStaffEntry;
            }
        }
        return sourceMeasure.LastInstructionsStaffEntries[staffIndex];
    }

    protected AddInstructionsAtMeasureBegin(firstEntry: SourceStaffEntry, measure: GraphicalMeasure,
                                            visibleStaffIdx: number, isFirstSourceMeasure: boolean, isSystemStartMeasure: boolean): number {
        let instructionsLengthX: number = 0;
        let currentClef: ClefInstruction = undefined;
        let currentKey: KeyInstruction = undefined;
        let currentRhythm: RhythmInstruction = undefined;
        if (firstEntry) {
            for (let idx: number = 0, len: number = firstEntry.Instructions.length; idx < len; ++idx) {
                const abstractNotationInstruction: AbstractNotationInstruction = firstEntry.Instructions[idx];
                if (abstractNotationInstruction instanceof ClefInstruction) {
                    currentClef = <ClefInstruction>abstractNotationInstruction;
                } else if (abstractNotationInstruction instanceof KeyInstruction) {
                    currentKey = <KeyInstruction>abstractNotationInstruction;
                } else if (abstractNotationInstruction instanceof RhythmInstruction) {
                    currentRhythm = <RhythmInstruction>abstractNotationInstruction;
                }
            }
        }
        measure.InitiallyActiveClef = currentClef ?? this.activeClefs[visibleStaffIdx];
        if (isSystemStartMeasure) {
            if (!currentClef) {
                currentClef = this.activeClefs[visibleStaffIdx];
            }
            if (!currentKey) {
                currentKey = KeyInstruction.copy(this.activeKeys[visibleStaffIdx]);
            }
            if (isFirstSourceMeasure && !currentRhythm) {
                currentRhythm = this.activeRhythm[visibleStaffIdx];
            }
        }
        let clefAdded: boolean = false;
        let keyAdded: boolean = false;
        let rhythmAdded: boolean = false;
        if (currentClef && (currentClef.PrintObject || isSystemStartMeasure && measure.ParentStaff.StafflineCount !== 0)) {
            // a hidden clef (<clef print-object="no">) positions the notes but is not drawn at its change;
            // at the start of a system the active clef is drawn as always, but not on a staff without lines
            // (<staff-lines>0): text or signs printed without a staff, e.g. a footnote's "c) Orig." and its two fermatas
            // (Haydn, Cello Concerto No. 1, ed. Pulkert)
            measure.addClefAtBegin(currentClef);
            clefAdded = true;
        } else {
            currentClef = currentClef ?? this.activeClefs[visibleStaffIdx];
        }
        if (currentKey) {
            currentKey = this.transposeKeyInstruction(currentKey, measure);
            const previousKey: KeyInstruction = isSystemStartMeasure ? undefined : this.activeKeys[visibleStaffIdx];
            measure.addKeyAtBegin(currentKey, previousKey, currentClef);
            keyAdded = currentKey.PrintObject;
        }
        if (currentRhythm !== undefined && currentRhythm.PrintObject && this.rules.RenderTimeSignatures &&
            (!currentRhythm.SynthesizedFromNoTimeSignature || this.rules.RenderTimeSignaturesForSamplesWithoutTimeSignature)) {
            let printRhythm: boolean = true;
            // check for previous pickup measure
            // TODO this does not need to be a pickup measure, see #1069
            // (the previous index, not the measure number - 1: that is this measure's own index in a sheet without a pickup measure,
            //   and the numbers can start again, see VexFlowMusicSheetCalculator.calculateRehearsalMark())
            const pickupMeasureIndex: number = measure.parentSourceMeasure.measureListIndex - 1;
            const measureIndex: number = pickupMeasureIndex - this.rules.MinMeasureToDrawIndex;
            if (pickupMeasureIndex >= 0 && this.measureList[measureIndex]) {
                const previousMeasureList: GraphicalMeasure[] = this.measureList[measureIndex];
                const previousMeasure: SourceMeasure = previousMeasureList[0]?.parentSourceMeasure;
                if (previousMeasure?.ImplicitMeasure && previousMeasure?.RhythmPrinted) {
                    printRhythm = false;
                }
            }
            if (printRhythm) {
                measure.addRhythmAtBegin(currentRhythm);
                measure.parentSourceMeasure.RhythmPrinted = currentRhythm;
                rhythmAdded = true;
            }
        }
        if (clefAdded || keyAdded || rhythmAdded) {
            instructionsLengthX += measure.beginInstructionsWidth;
            if (rhythmAdded) {
                instructionsLengthX += this.rules.RhythmRightMargin;
            }
        }
        return instructionsLengthX;
    }

    protected addInstructionsAtMeasureEnd(lastEntry: SourceStaffEntry, measure: GraphicalMeasure,
        measures: GraphicalMeasure[]): number {
        if (!lastEntry || !lastEntry.Instructions || lastEntry.Instructions.length === 0) {
            return 0;
        }
        let clefAdded: boolean = false;
        for (let idx: number = 0, len: number = lastEntry.Instructions.length; idx < len; ++idx) {
            const abstractNotationInstruction: AbstractNotationInstruction = lastEntry.Instructions[idx];
            if (abstractNotationInstruction instanceof ClefInstruction) {
                const activeClef: ClefInstruction = <ClefInstruction>abstractNotationInstruction;
                if (!activeClef.PrintObject) {
                    continue; // <clef print-object="no">: drawn nowhere, no width, no alignment copy on the other staves
                }
                clefAdded = true;
                measure.addClefAtEnd(activeClef);
                for (const otherVerticalMeasure of measures) {
                    if (otherVerticalMeasure !== measure) {
                        otherVerticalMeasure.addClefAtEnd(activeClef, false);
                    }
                }
            }
        }
        if (!clefAdded) {
            return 0;
        }
        return this.rules.MeasureRightMargin + measure.endInstructionsWidth;
    }

    /**
     * Track down and update the active ClefInstruction in Measure's StaffEntries.
     * This has to be done after the measure is added to a system
     * (otherwise already the check if the measure fits to the system would update the active clefs..)
     * @param measure
     * @param graphicalMeasures
     */
    protected updateActiveClefs(measure: SourceMeasure, graphicalMeasures: GraphicalMeasure[]): void {
        this.updateActiveClefsOfMeasure(measure, graphicalMeasures);
        // and the measures a multirest given in the XML takes in (see MusicSheetCalculator.updateActiveClefsOfMultiRestMeasure())
        const last: SourceMeasure = this.lastMeasureOfMultiRest(measure);
        if (last !== measure) {
            const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
            for (let idx: number = sourceMeasures.indexOf(measure) + 1; idx <= sourceMeasures.indexOf(last); idx++) {
                this.updateActiveClefsOfMeasure(sourceMeasures[idx], graphicalMeasures);
            }
        }
    }

    /** The last measure of the multirest given in the XML that starts with the measure, or the measure itself. */
    protected lastMeasureOfMultiRest(measure: SourceMeasure): SourceMeasure {
        if (!measure || !(measure.multipleRestMeasures > 1) || !this.rules.RenderMultipleRestMeasures) {
            return measure;
        }
        const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
        const index: number = sourceMeasures.indexOf(measure);
        return sourceMeasures[Math.min(index + measure.multipleRestMeasures - 1, sourceMeasures.length - 1)] ?? measure;
    }

    private updateActiveClefsOfMeasure(measure: SourceMeasure, graphicalMeasures: GraphicalMeasure[]): void {
        for (let visStaffIdx: number = 0, len: number = graphicalMeasures.length; visStaffIdx < len; visStaffIdx++) {
            const staffIndex: number = this.visibleStaffIndices[visStaffIdx];
            const firstEntry: SourceStaffEntry = measure.FirstInstructionsStaffEntries[staffIndex];
            if (firstEntry) {
                for (let idx: number = 0, len2: number = firstEntry.Instructions.length; idx < len2; ++idx) {
                    const abstractNotationInstruction: AbstractNotationInstruction = firstEntry.Instructions[idx];
                    if (abstractNotationInstruction instanceof ClefInstruction) {
                        this.activeClefs[visStaffIdx] = <ClefInstruction>abstractNotationInstruction;
                    } else if (abstractNotationInstruction instanceof KeyInstruction) {
                        this.activeKeys[visStaffIdx] = <KeyInstruction>abstractNotationInstruction;
                    } else if (abstractNotationInstruction instanceof RhythmInstruction) {
                        this.activeRhythm[visStaffIdx] = <RhythmInstruction>abstractNotationInstruction;
                    }
                }
            }
            // graphicalMeasures[visStaffIdx].InitiallyActiveClef = this.activeClefs[visStaffIdx];
            //   already done at MusicSystemBuilder.AddInstructionsAtMeasureBegin
            const entries: SourceStaffEntry[] = measure.getEntriesPerStaff(staffIndex);
            for (let idx: number = 0, len2: number = entries.length; idx < len2; ++idx) {
                const staffEntry: SourceStaffEntry = entries[idx];
                if (staffEntry.Instructions) {
                    for (let idx2: number = 0, len3: number = staffEntry.Instructions.length; idx2 < len3; ++idx2) {
                        const abstractNotationInstruction: AbstractNotationInstruction = staffEntry.Instructions[idx2];
                        if (abstractNotationInstruction instanceof ClefInstruction) {
                            this.activeClefs[visStaffIdx] = <ClefInstruction>abstractNotationInstruction;
                        } else if (abstractNotationInstruction instanceof KeyInstruction) {
                            this.activeKeys[visStaffIdx] = abstractNotationInstruction;
                        }
                    }
                }
            }
            const lastEntry: SourceStaffEntry = this.getEndInstructionsStaffEntry(measure, staffIndex);
            if (lastEntry) {
                const instructions: AbstractNotationInstruction[] = lastEntry.Instructions;
                for (let idx: number = 0, len3: number = instructions.length; idx < len3; ++idx) {
                    const abstractNotationInstruction: AbstractNotationInstruction = instructions[idx];
                    if (abstractNotationInstruction instanceof ClefInstruction) {
                        this.activeClefs[visStaffIdx] = <ClefInstruction>abstractNotationInstruction;
                    }
                }
            }
        }
    }

    /**
     * Check if an extra Instruction [[Measure]] is needed: courtesy key or rhythm instructions at the end of the system for a change
     * at the start of the next system. If so, every staff of the system gets one, so that all staves end at the same x,
     * and the courtesy time signatures align.
     * @param measures the measures that start the next system
     * @param endCourtesy the measures are the piece's last ones, and the signs are their SourceMeasure.EndCourtesyKeys and
     *   EndCourtesyRhythms (the key and time read after the last note): drawn after the final barline like those at the end
     *   of a system (Tchaikovsky Op.35 II m119, the attacca finale's D major and 2/4). Same as osmd-dart.
     */
    protected checkAndCreateExtraInstructionMeasure(measures: GraphicalMeasure[], endCourtesy: boolean = false): void {
        const sourceMeasure: SourceMeasure = measures[0].parentSourceMeasure;
        const firstStaffEntries: SourceStaffEntry[] = sourceMeasure.FirstInstructionsStaffEntries;
        const visibleInstructions: AbstractNotationInstruction[][] = [];
        for (let idx: number = 0, len: number = measures.length; idx < len; ++idx) {
            const staffIndex: number = measures[idx].ParentStaff.idInMusicSheet;
            visibleInstructions.push(endCourtesy
                ? [sourceMeasure.EndCourtesyKeys.get(staffIndex), sourceMeasure.EndCourtesyRhythms.get(staffIndex)]
                    .filter(instruction => instruction !== undefined)
                : firstStaffEntries[staffIndex]?.Instructions);
        }
        let maxMeasureWidth: number = 0;
        for (let visStaffIdx: number = 0, len: number = visibleInstructions.length; visStaffIdx < len; ++visStaffIdx) {
            const instructions: AbstractNotationInstruction[] = visibleInstructions[visStaffIdx];
            if (!instructions) {
                continue;
            }
            let keyInstruction: KeyInstruction = undefined;
            let rhythmInstruction: RhythmInstruction = undefined;
            for (let idx2: number = 0, len2: number = instructions.length; idx2 < len2; ++idx2) {
                const instruction: AbstractNotationInstruction = instructions[idx2];
                if (instruction instanceof KeyInstruction && (<KeyInstruction>instruction).Key !== this.activeKeys[visStaffIdx].Key &&
                    instruction.PrintObject) { // (a hidden key has no courtesy key either)
                    keyInstruction = <KeyInstruction>instruction;
                }
                if (instruction instanceof RhythmInstruction && (<RhythmInstruction>instruction) !== this.activeRhythm[visStaffIdx]) {
                    rhythmInstruction = <RhythmInstruction>instruction;
                }
            }
            if (keyInstruction !== undefined || rhythmInstruction) {
                const measureWidth: number = this.addExtraInstructionMeasure(visStaffIdx, keyInstruction, rhythmInstruction);
                maxMeasureWidth = Math.max(maxMeasureWidth, measureWidth);
            }
        }
        if (maxMeasureWidth > 0) {
            // The extra measures form a measure column at the end of the system, so that all its staves end at the same x:
            //   a staff without a key or rhythm change gets an empty extra measure, and as in a regular measure column
            //   (see setMeasureWidth()), all of them get the widest begin instructions width, from which stretchMusicSystem() sets their widths.
            const staffLines: StaffLine[] = this.currentSystemParams.currentSystem.StaffLines;
            const extraMeasures: GraphicalMeasure[] = [];
            for (let visStaffIdx: number = 0, len: number = staffLines.length; visStaffIdx < len; ++visStaffIdx) {
                if (!CollectionUtil.last(staffLines[visStaffIdx].Measures)?.IsExtraGraphicalMeasure) {
                    this.addExtraInstructionMeasure(visStaffIdx, undefined, undefined);
                }
                extraMeasures.push(CollectionUtil.last(staffLines[visStaffIdx].Measures));
            }
            const beginInstructionsWidth: number = Math.max(...extraMeasures.map((measure: GraphicalMeasure) => measure.beginInstructionsWidth));
            for (const measure of extraMeasures) {
                measure.beginInstructionsWidth = beginInstructionsWidth;
            }
            // Their time signatures align, like those of a regular measure column (see addBeginInstructions()), e.g. after keys of different widths.
            const staves: any[] = extraMeasures.map((measure: GraphicalMeasure) => (measure as any).getVFStave()); // VF.Stave, as VexFlowMeasure
            staves[0].formatBegModifiers(staves);
            this.currentSystemParams.systemMeasures.push({
                beginLine: SystemLinesEnum.None,
                endLine: SystemLinesEnum.None,
            });
            this.currentSystemParams.currentWidth += maxMeasureWidth;
            this.currentSystemParams.currentSystemFixWidth += maxMeasureWidth;
            if (endCourtesy) {
                // the words after the final barline may take half of the page's right margin
                this.systemEndOverhang = Math.max(0,
                    (this.endWordsWidth?.(sourceMeasure) ?? 0) - maxMeasureWidth - this.rules.PageRightMargin / 2);
            }
        }
    }

    protected addExtraInstructionMeasure(visStaffIdx: number, keyInstruction: KeyInstruction, rhythmInstruction: RhythmInstruction): number {
        const currentSystem: MusicSystem = this.currentSystemParams.currentSystem;
        const measures: GraphicalMeasure[] = [];
        const measure: GraphicalMeasure = this.rules.SymbolFactory.createExtraGraphicalMeasure(currentSystem.StaffLines[visStaffIdx]);
        measures.push(measure);
        if (keyInstruction) {
            measure.addKeyAtBegin(keyInstruction, this.activeKeys[visStaffIdx], this.activeClefs[visStaffIdx]);
        }
        if (rhythmInstruction !== undefined && rhythmInstruction.PrintObject) {
            measure.addRhythmAtBegin(rhythmInstruction);
        }
        measure.PositionAndShape.BorderLeft = 0.0;
        measure.PositionAndShape.BorderTop = 0.0;
        measure.PositionAndShape.BorderBottom = this.rules.StaffHeight;
        const width: number = this.rules.MeasureLeftMargin + measure.beginInstructionsWidth + this.rules.MeasureRightMargin;
        measure.PositionAndShape.BorderRight = width;
        // Set minimumStaffEntriesWidth so stretchMusicSystem uses a correct value (not -1 from the constructor):
        // an instruction-only measure has no staff entries, all its width is in beginInstructionsWidth.
        // With -1, stretchMusicSystem subtracted the system's scaling factor from the width, which made
        // these measures slightly too narrow in normal systems, and gave them negative widths in strongly
        // stretched systems (e.g. one measure per system, see test_octaveshift_extragraphicalmeasure).
        measure.minimumStaffEntriesWidth = 0;
        currentSystem.StaffLines[visStaffIdx].Measures.push(measure);
        return width;
    }

    /**
     * Add all current vertical Measures to currentSystem.
     * @param graphicalMeasures
     */
    protected addStaveMeasuresToSystem(graphicalMeasures: GraphicalMeasure[]): void {
        if (graphicalMeasures[0]) {
            const gmeasures: GraphicalMeasure[] = [];
            for (let i: number = 0; i < graphicalMeasures.length; i++) {
                gmeasures.push(graphicalMeasures[i]);
            }
            const currentSystem: MusicSystem = this.currentSystemParams.currentSystem;
            for (let visStaffIdx: number = 0; visStaffIdx < this.numberOfVisibleStaffLines; visStaffIdx++) {
                const measure: GraphicalMeasure = gmeasures[visStaffIdx];
                currentSystem.StaffLines[visStaffIdx].Measures.push(measure);
                measure.ParentStaffLine = currentSystem.StaffLines[visStaffIdx];
            }
            currentSystem.AddGraphicalMeasures(gmeasures);
        }
    }

    /**
     * Return the width of the corresponding [[SystemLine]] and set the corresponding [[SystemLineEnum]].
     * @returns {SystemLinesEnum}
     */
    protected getMeasureStartLine(): SystemLinesEnum {
        const thisMeasureBeginsLineRep: boolean = this.thisMeasureBeginsLineRepetition();
        if (thisMeasureBeginsLineRep) {
            const isGlobalFirstMeasure: boolean = this.measureListIndex === 0;
            if (isGlobalFirstMeasure && this.rules.RepetitionAllowFirstMeasureBeginningRepeatBarline) {
                return SystemLinesEnum.BoldThinDots;
            }
            const isSystemStartMeasure: boolean = this.currentSystemParams.IsSystemStartMeasure();
            if (this.previousMeasureEndsLineRepetition() && !isSystemStartMeasure) {
                // with a key or time change, the previous measure ends with its own end repeat barline and the start repeat
                //   barline follows the new signature (see getMeasureEndLine())
                return this.thisMeasureHasKeyInstruction() || this.measureHasRhythmInstruction(this.measureListIndex) ?
                    SystemLinesEnum.BoldThinDots : SystemLinesEnum.DotsBoldBoldDots;
            }
            if (!isGlobalFirstMeasure) {
                return SystemLinesEnum.BoldThinDots;
            }
        }
        if (!thisMeasureBeginsLineRep && this.measureList[this.measureListIndex][0]?.parentSourceMeasure.beginsWithHeavyBarline()) {
            // a thick and a thin line without a repeat: laid out and drawn like the begin repeat, after the key signature,
            //   without its dots (VexFlowMeasure.addMeasureLine())
            return SystemLinesEnum.BoldThinDots;
        }
        return SystemLinesEnum.None;
    }

    /**
     * Returns the last measure of the multiple rest measure that the given measure begins, which has its barline,
     * or the given measure if it doesn't begin one.
     */
    protected getLastMeasureOfMultiRest(sourceMeasure: SourceMeasure): SourceMeasure {
        if (!this.rules.RenderMultipleRestMeasures || !(sourceMeasure?.multipleRestMeasures > 1)) {
            return sourceMeasure;
        }
        const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
        // (the other GraphicalMeasures of a multiple rest measure in the measureList are undefined)
        return sourceMeasures[Math.min(sourceMeasures.length - 1, sourceMeasure.measureListIndex + sourceMeasure.multipleRestMeasures - 1)];
    }

    protected getMeasureEndLine(): SystemLinesEnum {
        const firstMeasure: SourceMeasure = this.measureList[this.measureListIndex][0]?.parentSourceMeasure;
        const sourceMeasure: SourceMeasure = this.getLastMeasureOfMultiRest(firstMeasure);

        if (this.nextMeasureBeginsLineRepetition() && this.thisMeasureEndsLineRepetition()) {
            // A key change at a double repeat: the end repeat barline, then the new key signature, then the start repeat
            //   barline (VexFlow's Stave.format() puts a REPEAT_BEGIN after the begin modifiers), as Behind Bars and
            //   Dorico order them. The combined barline put the new key's naturals onto its start repeat dots (Couperin,
            //   Concerts royaux III Muzette m18). Same rule as osmd-dart.
            // A new time signature likewise: its numbers were drawn onto the start repeat dots (Monti, Csárdás m22).
            if (this.nextMeasureHasKeyInstructionChange() || this.measureHasRhythmInstruction(this.measureListIndex + 1)) {
                return SystemLinesEnum.DotsThinBold;
            }
            return SystemLinesEnum.DotsBoldBoldDots;
        }
        if (this.thisMeasureEndsLineRepetition()) {
            return SystemLinesEnum.DotsThinBold;
        }
        // always end piece with final barline: not a good idea. user should be able to override final barline.
        // also, selecting range of measures to draw would always end with final barline, even if extract is from the middle of the piece
        // this was probably done before we parsed the barline type from XML.
        /*if (this.measureListIndex === this.measureList.length - 1 || this.measureList[this.measureListIndex][0].parentSourceMeasure.endsPiece) {
            return SystemLinesEnum.ThinBold;
        }*/
        // a key change gets a double barline, unless the file gives another barline style there that we can draw:
        //   light-heavy (e.g. at the end of a movement), heavy-heavy, or none (e.g. an invisible barline splitting a measure at the key change).
        //   Styles we can't draw at a measure end yet (see VexFlowMeasure.addMeasureLine(), e.g. dashed, dotted) would be drawn
        //   as a regular barline, which is too inconspicuous before a key change, so they get the double barline too,
        //   like no barline or a "regular" one in the file (SingleThin).
        let endingBarStyle: SystemLinesEnum = sourceMeasure?.endingBarStyleEnum;
        if (endingBarStyle === SystemLinesEnum.None && sourceMeasure !== firstMeasure) {
            // None belongs to a measure left blank, as where the score's systems leave the part out while it rests. The bar of
            //   a multiple rest measure ran into the next note without a barline (C. P. E. Bach, Cello Concerto in A II m52,
            //   solo part shown alone). Same as osmd-dart.
            endingBarStyle = SystemLinesEnum.SingleThin;
        }
        const keepEndingBarStyle: boolean = endingBarStyle === SystemLinesEnum.ThinBold ||
            endingBarStyle === SystemLinesEnum.Bold ||
            endingBarStyle === SystemLinesEnum.DoubleBold ||
            endingBarStyle === SystemLinesEnum.None;
        // (not where another staff already changed to the new key inside this measure: the file's barline is drawn)
        const nextSourceMeasure: SourceMeasure = this.measureList[this.measureListIndex + 1]?.[0]?.parentSourceMeasure;
        if (this.nextMeasureHasKeyInstructionChange() && !keepEndingBarStyle && !sourceMeasure?.changesKeyBefore(nextSourceMeasure)) {
        //if (this.nextMeasureHasKeyInstructionChange() || this.thisMeasureEndsWordRepetition() || this.nextMeasureBeginsWordRepetition()) {
        //  previously, we forced a double thin barline for places like "to coda" end of measure, even if it there's no double thin barline in the xml
            return SystemLinesEnum.DoubleThin;
        }
        if (!sourceMeasure) {
            return SystemLinesEnum.SingleThin;
        }
        if (endingBarStyle !== undefined) {
            return endingBarStyle;
        }
        // TODO: print an error message if the default fallback is used.
        return SystemLinesEnum.SingleThin;
    }

    /**
     * Return the width of the corresponding [[SystemLine]] and sets the corresponding [[SystemLineEnum]].
     * @param measure
     * @param systemLineEnum
     * @param isSystemStartMeasure
     * @returns {number}
     */
    protected getLineWidth(measure: GraphicalMeasure, systemLineEnum: SystemLinesEnum, isSystemStartMeasure: boolean): number {
        let width: number = measure.getLineWidth(systemLineEnum);
        if (systemLineEnum === SystemLinesEnum.DotsBoldBoldDots) {
            width /= 2;
        }
        if (isSystemStartMeasure && systemLineEnum === SystemLinesEnum.BoldThinDots) {
            width += this.rules.DistanceBetweenLastInstructionAndRepetitionBarline;
        }
        return width;
    }

    protected previousMeasureEndsLineRepetition(): boolean {
        if (this.measureListIndex === 0) {
            return false;
        }
        for (let idx: number = 0, len: number = this.measureList[this.measureListIndex - 1].length; idx < len; ++idx) {
            const measure: GraphicalMeasure = this.measureList[this.measureListIndex - 1][idx];
            if (measure.endsWithLineRepetition()) {
                return true;
            }
        }
        return false;
    }

    /**
     * Check if at this [[Measure]] starts a [[Repetition]].
     * @returns {boolean}
     */
    protected thisMeasureBeginsLineRepetition(): boolean {
        for (let idx: number = 0, len: number = this.measureList[this.measureListIndex].length; idx < len; ++idx) {
            const measure: GraphicalMeasure = this.measureList[this.measureListIndex][idx];
            if (measure.beginsWithLineRepetition()) {
                return true;
            }
        }
        return false;
    }

    /**
     * Check if a [[Repetition]] starts at the next [[Measure]].
     * @returns {boolean}
     */
    protected nextMeasureBeginsLineRepetition(): boolean {
        const nextMeasureIndex: number = this.measureListIndex + 1;
        if (nextMeasureIndex >= this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures.length
            || !this.measureList[nextMeasureIndex]) {
            return false;
        }
        for (let idx: number = 0, len: number = this.measureList[nextMeasureIndex].length; idx < len; ++idx) {
            const measure: GraphicalMeasure = this.measureList[nextMeasureIndex][idx];
            if (measure.beginsWithLineRepetition()) {
                return true;
            }
        }
        return false;
    }

    /**
     * Check if this [[Measure]] is a [[Repetition]] ending.
     * @returns {boolean}
     */
    protected thisMeasureEndsLineRepetition(): boolean {
        for (let idx: number = 0, len: number = this.measureList[this.measureListIndex].length; idx < len; ++idx) {
            const measure: GraphicalMeasure = this.measureList[this.measureListIndex][idx];
            if (measure.endsWithLineRepetition()) {
                return true;
            } else if (measure.parentSourceMeasure?.isReducedToMultiRest) {
                // check if the last measure in the multiple rest measure sequence has a repeat ending
                const sheet: MusicSheet = this.graphicalMusicSheet.ParentMusicSheet;
                let currentMultirestMeasure: SourceMeasure = measure.parentSourceMeasure;
                const startMeasureIndex: number = sheet.SourceMeasures.indexOf(currentMultirestMeasure);
                let currentMultirestMeasureNumber: number = currentMultirestMeasure.multipleRestMeasureNumber;
                for (let i: number = startMeasureIndex + 1; i < sheet.SourceMeasures.length; i++) {
                    const nextMultirestMeasure: SourceMeasure = sheet.SourceMeasures[i];
                    if (nextMultirestMeasure.multipleRestMeasureNumber >= currentMultirestMeasureNumber) {
                        currentMultirestMeasure = nextMultirestMeasure;
                        currentMultirestMeasureNumber = nextMultirestMeasure.multipleRestMeasureNumber;
                    } else {
                        break; // end of current multirest chain = last multirest measure
                    }
                }
                return currentMultirestMeasure.endsWithLineRepetition();
            }
        }
        return false;
    }

    /**
     * Check if a [[Repetition]] starts at the next [[Measure]].
     * @returns {boolean}
     */
    protected nextMeasureBeginsWordRepetition(): boolean {
        const nextMeasureIndex: number = this.measureListIndex + 1;
        if (nextMeasureIndex >= this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures.length ||
            nextMeasureIndex > this.measureList.length - 1) {
            return false;
        }
        for (let idx: number = 0, len: number = this.measureList[nextMeasureIndex].length; idx < len; ++idx) {
            const measure: GraphicalMeasure = this.measureList[nextMeasureIndex][idx];
            if (measure.beginsWithWordRepetition()) {
                return true;
            }
        }
        return false;
    }

    /**
     * Check if this [[Measure]] is a [[Repetition]] ending.
     * @returns {boolean}
     */
    protected thisMeasureEndsWordRepetition(): boolean {
        for (let idx: number = 0, len: number = this.measureList[this.measureListIndex].length; idx < len; ++idx) {
            const measure: GraphicalMeasure = this.measureList[this.measureListIndex][idx];
            if (measure.endsWithWordRepetition()) {
                return true;
            }
        }
        return false;
    }

    /**
     * Check if the next [[Measure]] has a [[KeyInstruction]] change.
     * @returns {boolean}
     */
    protected nextMeasureHasKeyInstructionChange(): boolean {
        return this.getNextMeasureKeyInstruction() !== undefined;
    }

    /** Whether a measure begins with a printed time signature in a visible staff. */
    protected measureHasRhythmInstruction(measureListIndex: number): boolean {
        const sourceMeasure: SourceMeasure = this.measureList[measureListIndex]?.[0]?.parentSourceMeasure;
        return this.visibleStaffIndices.some(staffIndex => sourceMeasure?.FirstInstructionsStaffEntries[staffIndex]?.Instructions
            .some(instruction => instruction instanceof RhythmInstruction && instruction.PrintObject));
    }

    /** Whether the current measure begins with a key instruction in a visible staff. */
    protected thisMeasureHasKeyInstruction(): boolean {
        const measures: GraphicalMeasure[] = this.measureList[this.measureListIndex];
        for (let visIndex: number = 0; visIndex < measures.length; visIndex++) {
            if (measures[visIndex]?.parentSourceMeasure?.getKeyInstruction(this.visibleStaffIndices[visIndex])) {
                return true;
            }
        }
        return false;
    }

    protected getNextMeasureKeyInstruction(): KeyInstruction {
        if (this.measureListIndex < this.measureList.length - 1) {
            for (let visIndex: number = 0; visIndex < this.measureList[this.measureListIndex].length; visIndex++) {
                const sourceMeasure: SourceMeasure = this.measureList[this.measureListIndex + 1][visIndex]?.parentSourceMeasure;
                if (!sourceMeasure) {
                    return undefined;
                }
                const key: KeyInstruction = sourceMeasure.getKeyInstruction(this.visibleStaffIndices[visIndex]);
                if (key) {
                    return key;
                }
            }
        }
        return undefined;
    }

    /**
     * Calculate the X ScalingFactor in order to strech the whole System.
     * @param systemFixWidth
     * @param systemVarWidth
     * @returns {number}
     */
    protected calculateXScalingFactor(systemFixWidth: number, systemVarWidth: number): number {
        if (Math.abs(systemVarWidth - 0) < 0.00001 || Math.abs(systemFixWidth - 0) < 0.00001) {
            return 1.0;
        }
        const currentSystem: MusicSystem = this.currentSystemParams.currentSystem;
        const systemEndX: number = currentSystem.StaffLines[0].PositionAndShape.Size.width;
        // Keep a single unbreakable cadenza at its natural width on a scrolling page.
        const isSingleOnScrollingPage: boolean = systemEndX > 0 && currentSystem.HasSingleMeasure &&
            (!this.rules.PageFormat || this.rules.PageFormat.IsUndefined);
        if (isSingleOnScrollingPage && systemVarWidth > 3 * systemEndX) {
            return 1;
        }
        const scalingFactor: number = (systemEndX - this.systemEndOverhang - systemFixWidth) / systemVarWidth;
        if (isSingleOnScrollingPage && scalingFactor > 0) {
            // Nor is a shorter one narrowed below the room its notes take: the last ones went on past its barline and were cut off
            //   at the edge of the page (Arends, Viola Concertino Op. 7, cadenza m108). Same as osmd-dart.
            const notesWidth: number = Math.max(...currentSystem.StaffLines.map(line => line.Measures[0].notesWidth));
            return Math.max(scalingFactor, Math.min(1, notesWidth / systemVarWidth));
        }
        return scalingFactor;
    }

    /** The scaling factors of the system's last measure and of its other measures, instead of `scalingFactor` for all, that make
     *  the last measure as wide as its words (lastMeasureWordsWidth()), from its barline: not from its first note, that took room
     *  from the words of the other measures. The system keeps its width. Undefined where the words fit already, or where the
     *  other measures would get narrower than nine tenths of their minimum width: a dense system keeps little more than that width
     *  (Rachmaninoff, Cello Sonata Op.19 I, cello m78, 0.94), and its notes stay apart in that room.
     *  Tempo words with their metronome mark on one line (tempoRowsWidth()) that start in the measure before the last one get
     *  their room the same way (Rachmaninoff, Cello Sonata Op.19 I, cello m17). Same as osmd-dart. */
    protected lastMeasureScaleForWords(scalingFactor: number): { last: number, others: number } | undefined {
        const staffLines: StaffLine[] = this.currentSystemParams.currentSystem.StaffLines;
        if (!this.lastMeasureWordsWidth || staffLines.length === 0 || staffLines.some((line: StaffLine) =>
            line.Measures.length < 2 || line.Measures[line.Measures.length - 1].IsExtraGraphicalMeasure)) {
            return undefined;
        }
        const lastMeasures: GraphicalMeasure[] = staffLines.map((line: StaffLine) => line.Measures[line.Measures.length - 1]);
        const last: GraphicalMeasure = lastMeasures[0];
        const systemVarWidth: number = this.currentSystemParams.currentSystemVarWidth;
        const othersWidth: number = systemVarWidth - last.minimumStaffEntriesWidth;
        if (last.minimumStaffEntriesWidth <= 0.1 || othersWidth <= 0.1) {
            return undefined;
        }
        const lastFixWidth: number = last.beginInstructionsWidth + last.firstNoteRoom + last.endInstructionsWidth;
        const neededForWords: number = this.lastMeasureWordsWidth(lastMeasures) - lastFixWidth;
        let neededForRow: number = 0;
        const beforeLast: GraphicalMeasure = staffLines[0].Measures[staffLines[0].Measures.length - 2];
        const rowWidth: number = this.tempoRowsWidth?.(beforeLast) ?? 0;
        const shareOfBeforeLast: number = beforeLast.minimumStaffEntriesWidth / othersWidth;
        if (rowWidth > 0 && shareOfBeforeLast < 0.99) {
            // the measure before the last one gets narrower with the others while the last one gets wider
            neededForRow = (rowWidth - lastFixWidth - beforeLast.beginInstructionsWidth - beforeLast.firstNoteRoom -
                beforeLast.endInstructionsWidth - shareOfBeforeLast * systemVarWidth * scalingFactor) / (1 - shareOfBeforeLast);
        }
        for (const needed of [Math.max(neededForWords, neededForRow), neededForWords]) {
            if (needed <= last.minimumStaffEntriesWidth * scalingFactor) {
                return undefined;
            }
            const others: number = (systemVarWidth * scalingFactor - needed) / othersWidth;
            if (others >= 0.9) {
                return { last: needed / last.minimumStaffEntriesWidth, others };
            }
        }
        return undefined;
    }

    /** The scaling factors of the system's first measure and of its other measures, except the `last` if given (which has its own),
     *  instead of `scalingFactor` for all: where the first measure got accidentals again, they make it as wide as its notes
     *  (GraphicalMeasure.widthOfNotesAtSystemStart), or as close to it as the others' minimum width allows. Otherwise its last note
     *  could end up on the barline. The system keeps its width. Undefined where the notes fit already. */
    protected firstMeasureScaleForAccidentals(scalingFactor: number, last?: GraphicalMeasure): { first: number, others: number } | undefined {
        const first: GraphicalMeasure = this.currentSystemParams.currentSystem.StaffLines[0]?.Measures[0];
        if (!first?.ShowsAccidentalsAtSystemStart || first.minimumStaffEntriesWidth <= 0.1 || scalingFactor <= 1 ||
            first.widthOfNotesAtSystemStart <= first.minimumStaffEntriesWidth * scalingFactor) {
            return undefined;
        }
        const othersWidth: number = this.currentSystemParams.currentSystemVarWidth - first.minimumStaffEntriesWidth -
            (last?.minimumStaffEntriesWidth ?? 0);
        if (othersWidth <= 0.1) {
            return undefined;
        }
        const width: number = (first.minimumStaffEntriesWidth + othersWidth) * scalingFactor;
        const others: number = Math.max((width - first.widthOfNotesAtSystemStart) / othersWidth, 1);
        return { first: (width - others * othersWidth) / first.minimumStaffEntriesWidth, others };
    }

    /**
     * Stretch the whole System so that no white space is left at the end.
     * @param systemEndsPart
     */
    protected stretchMusicSystem(systemEndsPart: boolean): void {
        // the labels may give way once more, now with all of the system's measures and the instructions added at its end
        //   (e.g. a courtesy key signature)
        this.fitLabelsToMeasures(this.currentSystemParams.currentSystemFixWidth, this.currentSystemParams.currentSystemVarWidth);
        let scalingFactor: number = this.calculateXScalingFactor(
            this.currentSystemParams.currentSystemFixWidth, this.currentSystemParams.currentSystemVarWidth
        );
        if (systemEndsPart) {
            scalingFactor = Math.min(scalingFactor, this.rules.LastSystemMaxScalingFactor);
        }
        const lastMeasureScale: { last: number, others: number } = this.lastMeasureScaleForWords(scalingFactor);
        if (lastMeasureScale) {
            scalingFactor = lastMeasureScale.others;
        }
        const currentSystem: MusicSystem = this.currentSystemParams.currentSystem;
        const firstMeasureScale: { first: number, others: number } = this.firstMeasureScaleForAccidentals(
            scalingFactor, lastMeasureScale ? CollectionUtil.last(currentSystem.StaffLines[0].Measures) : undefined);
        if (firstMeasureScale) {
            scalingFactor = firstMeasureScale.others;
        }
        for (let visStaffIdx: number = 0, len: number = currentSystem.StaffLines.length; visStaffIdx < len; ++visStaffIdx) {
            const staffLine: StaffLine = currentSystem.StaffLines[visStaffIdx];
            let currentXPosition: number = 0.0;
            for (let measureIndex: number = 0; measureIndex < staffLine.Measures.length; measureIndex++) {
                const measure: GraphicalMeasure = staffLine.Measures[measureIndex];
                measure.setPositionInStaffline(currentXPosition);
                const beginInstructionsWidth: number = measure.beginInstructionsWidth;
                const measureScale: number = lastMeasureScale && measureIndex === staffLine.Measures.length - 1 ? lastMeasureScale.last :
                    firstMeasureScale && measureIndex === 0 ? firstMeasureScale.first : scalingFactor;
                // if (measureIndex === 0 && measure.staffEntries) {
                //     if (!measure.parentSourceMeasure.hasLyrics) {
                //         beginInstructionsWidth *= 1; // TODO the first measure in a system is always slightly too big. why? try e.g. 0.6
                //     }
                // }
                measure.setWidth(beginInstructionsWidth + measure.firstNoteRoom + measure.minimumStaffEntriesWidth * measureScale +
                    measure.endInstructionsWidth);
                if (measureIndex < this.currentSystemParams.systemMeasures.length) {
                    const startLine: SystemLinesEnum = this.currentSystemParams.systemMeasures[measureIndex].beginLine;
                    const lineWidth: number = measure.getLineWidth(SystemLinesEnum.BoldThinDots);
                    switch (startLine) {
                        case SystemLinesEnum.BoldThinDots:
                            let xPosition: number = currentXPosition;
                            if (measureIndex === 0) {
                                xPosition = currentXPosition + measure.beginInstructionsWidth - lineWidth;
                            }

                            currentSystem.createVerticalLineForMeasure(xPosition, lineWidth, startLine, SystemLinePosition.MeasureBegin, measureIndex, measure);
                            break;
                        default:
                    }
                }
                measure.staffEntriesScaleFactor = measureScale;
                measure.layoutSymbols();
                const nextMeasureHasRepStartLine: boolean = measureIndex + 1 < this.currentSystemParams.systemMeasures.length
                    && this.currentSystemParams.systemMeasures[measureIndex + 1].beginLine === SystemLinesEnum.BoldThinDots;
                let endLine: SystemLinesEnum = SystemLinesEnum.SingleThin;
                if (measureIndex < this.currentSystemParams.systemMeasures.length) {
                    const sourceMeasure: SourceMeasure = measure.parentSourceMeasure;
                    // (a multiple rest measure ends with a barline, see getMeasureEndLine())
                    const omitted: boolean = sourceMeasure?.omittedEndBars.has(staffLine.ParentStaff.idInMusicSheet) &&
                        this.getLastMeasureOfMultiRest(sourceMeasure) === sourceMeasure;
                    endLine = omitted ? SystemLinesEnum.None : this.currentSystemParams.systemMeasures[measureIndex].endLine;
                    // (not a repeat barline, or the double barline before a new key for a staff without the thick line)
                    const ownLine: SystemLinesEnum = sourceMeasure?.ownEndBarStyle(staffLine.ParentStaff.idInMusicSheet);
                    if (ownLine !== undefined && !omitted && (endLine === SystemLinesEnum.Bold ||
                        ownLine === SystemLinesEnum.Bold && endLine !== SystemLinesEnum.DotsThinBold &&
                        endLine !== SystemLinesEnum.DotsBoldBoldDots)) {
                        endLine = ownLine;
                    }
                }
                // an end repeat barline stays before a start repeat barline that follows a key change (getMeasureEndLine()), and
                //   the double barline before a thick and thin line that follows a new signature, with a repeat (Monaco, You Made
                //   Me Love You, voice m26-27: a common time sign before the chorus) or without. Same as osmd-dart.
                const nextMeasure: GraphicalMeasure = staffLine.Measures[measureIndex + 1];
                const staysBeforeStartRepeat: boolean = nextMeasureHasRepStartLine && endLine === SystemLinesEnum.DoubleThin &&
                    nextMeasure?.beginInstructionsWidth > 0;
                if (!nextMeasureHasRepStartLine || endLine === SystemLinesEnum.DotsThinBold || staysBeforeStartRepeat) {
                    const lineWidth: number = measure.getLineWidth(endLine);
                    let xPos: number = measure.PositionAndShape.RelativePosition.x + measure.PositionAndShape.BorderRight - lineWidth;
                    if (endLine === SystemLinesEnum.DotsBoldBoldDots) {
                        xPos -= lineWidth / 2;
                    }
                    currentSystem.createVerticalLineForMeasure(xPos, lineWidth, endLine, SystemLinePosition.MeasureEnd, measureIndex, measure);
                }
                currentXPosition = measure.PositionAndShape.RelativePosition.x + measure.PositionAndShape.BorderRight;
            }
        }
        const lastShape: BoundingBox = CollectionUtil.last(currentSystem.StaffLines[0].Measures)?.PositionAndShape;
        if (systemEndsPart || (currentSystem.HasSingleMeasure &&
            lastShape.RelativePosition.x + lastShape.Size.width > currentSystem.StaffLines[0].PositionAndShape.Size.width)) {
            this.decreaseMusicSystemBorders();
        }
    }

    /**
     * If the last [[MusicSystem]] doesn't need stretching, then this method decreases the System's Width,
     * the [[StaffLine]]'s Width and the 5 [[StaffLine]]s length.
     */
    protected decreaseMusicSystemBorders(): void {
        const currentSystem: MusicSystem = this.currentSystemParams.currentSystem;
        const bb: BoundingBox = CollectionUtil.last(currentSystem.StaffLines[0].Measures).PositionAndShape;
        const width: number = bb.RelativePosition.x + bb.Size.width;
        for (let idx: number = 0, len: number = currentSystem.StaffLines.length; idx < len; ++idx) {
            const staffLine: StaffLine = currentSystem.StaffLines[idx];
            staffLine.PositionAndShape.BorderRight = width;
            for (let idx2: number = 0, len2: number = staffLine.StaffLines.length; idx2 < len2; ++idx2) {
                const graphicalLine: GraphicalLine = staffLine.StaffLines[idx2];
                graphicalLine.End = new PointF2D(width, graphicalLine.End.y);
            }
        }
        currentSystem.PositionAndShape.BorderRight = width + this.currentSystemParams.maxLabelLength + this.rules.SystemLabelsRightMargin;
    }

    /**
     * This method updates the System's StaffLine's RelativePosition (starting from the given index).
     * @param musicSystem
     * @param index
     * @param value
     */
    protected updateStaffLinesRelativePosition(musicSystem: MusicSystem, index: number, value: number): void {
        for (let i: number = index; i < musicSystem.StaffLines.length; i++) {
            musicSystem.StaffLines[i].PositionAndShape.RelativePosition.y = value;
        }

        musicSystem.PositionAndShape.BorderBottom += value;
    }

    /**
     * Create a new [[GraphicalMusicPage]]
     * (for now only one long page is used per music sheet, as we scroll down and have no page flips)
     * @returns {GraphicalMusicPage}
     */
    protected createMusicPage(): GraphicalMusicPage {
        // const previousPage: GraphicalMusicPage = this.graphicalMusicSheet.MusicPages.last();
        // const previousSizeY: number = previousPage ? previousPage.PositionAndShape.Size.height : 0;
        const page: GraphicalMusicPage = new GraphicalMusicPage(this.graphicalMusicSheet);
        this.graphicalMusicSheet.MusicPages.push(page);
        page.PageNumber = this.graphicalMusicSheet.MusicPages.length; // caution: page number = page index + 1
        page.PositionAndShape.BorderLeft = 0.0;
        page.PositionAndShape.BorderRight = this.graphicalMusicSheet.ParentMusicSheet.pageWidth;
        page.PositionAndShape.BorderTop = 0.0;
        page.PositionAndShape.BorderBottom = this.rules.PageHeight;
        page.PositionAndShape.RelativePosition = new PointF2D(0.0, 0.0);
        return page;
    }

    protected addSystemToPage(page: GraphicalMusicPage, system: MusicSystem): void {
        page.MusicSystems.push(system);
        system.Parent = page;
    }

    /**
     * This method checks the distances between any two consecutive StaffLines of a System and if needed, shifts the lower one down.
     * @param musicSystem
     */
    protected optimizeDistanceBetweenStaffLines(musicSystem: MusicSystem): void {
        this.takeOutHiddenStaffLines(musicSystem);
        // don't perform any y-spacing in case of a StaffEntryLink (in both StaffLines)
        if (!musicSystem.checkStaffEntriesForStaffEntryLink()) {
            for (let i: number = 0; i < musicSystem.StaffLines.length - 1; i++) {
                const upperBottomLine: number[] = musicSystem.StaffLines[i].BottomLine;
                const lowerSkyLine: number[] = musicSystem.StaffLines[i + 1].SkyLine;
                // 1. Find maximum required space for sky bottom line touching each other
                let maxDistance: number = 0;
                for (let j: number = 0; j < upperBottomLine.length; j++) {
                    const bottomLineValue: number = upperBottomLine[j];

                    // look at a range of +/- 2 Units to also ensure that objects are also not too close in x-direction:
                    const startIdx: number = Math.max(0, j - 6);
                    const endIdx: number = Math.min(lowerSkyLine.length - 1, j + 6);
                    let skylineValue: number = 0;
                    for (let lowerIdx: number = startIdx; lowerIdx <= endIdx; lowerIdx++) {
                        skylineValue = Math.min(skylineValue, lowerSkyLine[lowerIdx]);
                    }

                    const distance: number = bottomLineValue - skylineValue;
                    maxDistance = Math.max(distance, maxDistance);
                }
                // 2. Add user defined distance between sky bottom line
                maxDistance += this.rules.MinSkyBottomDistBetweenStaves;
                // 3. Take the maximum between previous value and user defined value for staff line minimum distance
                maxDistance = Math.max(maxDistance, this.rules.StaffHeight + this.rules.MinimumStaffLineDistance);
                if (this.rules.SnapStafflinesToCrispPixels) {
                    // Round to whole pixels (0.1 units): all stafflines of the system then share the same
                    // sub-pixel phase, which calculateMusicSystemsRelativePositions snaps to crisp
                    // staff line rendering for the whole system.
                    maxDistance = Math.round(maxDistance * 10) / 10;
                } else {
                    // Round to half pixels (0.05 units), the granularity the pixel-based skyline calculation
                    // produced naturally: this keeps stafflines on consistent sub-pixel y positions, so the
                    // anti-aliased weight of the (1px) staff lines doesn't vary between systems.
                    // (The geometric skyline values are exact instead of pixel-quantized, which would otherwise
                    // propagate arbitrary fractional y positions here. No change for pixel-based values.)
                    maxDistance = Math.round(maxDistance * 20) / 20;
                }
                const lowerStafflineYPos: number = maxDistance + musicSystem.StaffLines[i].PositionAndShape.RelativePosition.y;
                this.updateStaffLinesRelativePosition(musicSystem, i + 1, lowerStafflineYPos);
            }
        }
        LyricRows.raiseLyricsAbove(musicSystem, this.rules);
        const firstStaffLine: StaffLine = musicSystem.StaffLines[0];
        musicSystem.PositionAndShape.BorderTop = firstStaffLine.PositionAndShape.RelativePosition.y + firstStaffLine.PositionAndShape.BorderTop;
        const lastStaffLine: StaffLine = musicSystem.StaffLines[musicSystem.StaffLines.length - 1];
        musicSystem.PositionAndShape.BorderBottom = lastStaffLine.PositionAndShape.RelativePosition.y + lastStaffLine.PositionAndShape.BorderBottom;
    }

    /** Snaps a system's y position (in units) so that its staff lines render as crisp single pixel
     *  rows: the lines are 1px wide (at zoom 1), so their centers need to lie at half-pixel positions
     *  (a line centered between two pixel rows is anti-aliased over both at half opacity instead).
     *  The stafflines within the system share the same sub-pixel phase
     *  (see optimizeDistanceBetweenStaffLines), so snapping the system y aligns all of them.
     *  Shifts the system by at most half a pixel. No-op if EngravingRules.SnapStafflinesToCrispPixels is off. */
    protected snapSystemYToCrispStaffLines(musicSystem: MusicSystem, systemY: number): number {
        if (!this.rules.SnapStafflinesToCrispPixels || !musicSystem.StaffLines[0]) {
            return systemY;
        }
        const firstStafflineY: number = systemY + musicSystem.StaffLines[0].PositionAndShape.RelativePosition.y;
        // line centers at firstStafflineY * 10 (+ whole pixels): snap to the nearest x.5 pixel position
        const snappedStafflineY: number = (Math.round(firstStafflineY * 10 - 0.5) + 0.5) / 10;
        return systemY + snappedStafflineY - firstStafflineY;
    }

    /** The top border of a page's first system (from its skyline), by which all systems of the page are moved down after the
     *  page layout, see MusicSheetCalculator.calculateMusicSystems(). The page layout includes this move when checking
     *  whether a system still fits above the bottom margin.
     *  Rounded to whole pixels to keep the staff line positions snapped by snapSystemYToCrispStaffLines(),
     *  or to the half-pixel grid if not snapping. */
    public pageTopBorder(firstSystem: MusicSystem): number {
        const top: number = firstSystem.PositionAndShape.BorderTop;
        return this.rules.SnapStafflinesToCrispPixels ? Math.round(top * 10) / 10 : Math.round(top * 20) / 20;
    }

    /** Room below the last system of page 1, where calculatePageLabels places the copyright. */
    private copyrightHeightBelowSystems(): number {
        const copyright: GraphicalLabel = this.graphicalMusicSheet.Copyright;
        if (!copyright || !this.rules.RenderCopyright || copyright.Label.text.trim() === "") {
            return 0;
        }
        return this.rules.SheetCopyrightMargin + copyright.PositionAndShape.BorderBottom - copyright.PositionAndShape.BorderTop;
    }

    /** Calculates the relative Positions of all MusicSystems.
     *
     */
    protected calculateMusicSystemsRelativePositions(): void {
        let currentPage: GraphicalMusicPage = this.createMusicPage();
        let currentYPosition: number = 0;
        let pageTopBorder: number = 0;
        let pageFooterHeight: number = 0;
        // xPosition is always fixed
        let currentSystem: MusicSystem = this.musicSystems[0];
        let timesPageCouldntFitSingleSystem: number = 0;

        for (let i: number = 0; i < this.musicSystems.length; i++) {
            currentSystem = this.musicSystems[i];
            if (currentPage.MusicSystems.length === 0) {
                // if this is the first system on the current page:
                // take top margins into account
                this.addSystemToPage(currentPage, currentSystem);
                pageTopBorder = this.pageTopBorder(currentSystem);
                pageFooterHeight = this.graphicalMusicSheet.MusicPages.length === 1 ? this.copyrightHeightBelowSystems() : 0;
                if (this.rules.CompactMode) {
                    currentYPosition = this.rules.PageTopMarginNarrow;
                } else {
                    currentYPosition = this.rules.PageTopMargin;
                }

                if (this.graphicalMusicSheet.MusicPages.length === 1) {
                    /*
                    Only need this in the event that lyricist or composer text intersects with title,
                    which seems exceedingly rare.
                    Leaving here just in case for future needs.
                    Prefer to use skyline calculator in MusicSheetCalculator.calculatePageLabels

                    let maxLineCount: number = this.graphicalMusicSheet.Composer?.TextLines?.length;
                    let maxFontHeight: number = this.graphicalMusicSheet.Composer?.Label?.fontHeight;
                    let lyricistLineCount: number = this.graphicalMusicSheet.Lyricist?.TextLines?.length;
                    let lyricistFontHeight: number = this.graphicalMusicSheet.Lyricist?.Label?.fontHeight;

                    maxLineCount = maxLineCount ? maxLineCount : 0;
                    maxFontHeight = maxFontHeight ? maxFontHeight : 0;
                    lyricistLineCount = lyricistLineCount ? lyricistLineCount : 0;
                    lyricistFontHeight = lyricistFontHeight ? lyricistFontHeight : 0;

                    let maxHeight: number = maxLineCount * maxFontHeight;
                    const totalLyricist: number = lyricistLineCount * lyricistFontHeight;

                    if (totalLyricist > maxHeight) {
                        maxLineCount = lyricistLineCount;
                        maxFontHeight = lyricistFontHeight;
                        maxHeight = totalLyricist;
                    } */

                    if (this.rules.RenderTitle) {
                    // if it is the first System on the FIRST page: Add Title height and gap-distance
                    currentYPosition += this.rules.TitleTopDistance + this.rules.SheetTitleHeight +
                                            this.rules.TitleBottomDistance;
                    }
                    const credits: GraphicalLabel[] = this.graphicalMusicSheet.FirstPageCreditWords;
                    if (credits.length > 0) {
                        const lastCredit: GraphicalLabel = credits[credits.length - 1];
                        const creditsBottom: number = lastCredit.PositionAndShape.RelativePosition.y +
                            lastCredit.PositionAndShape.BorderBottom;
                        const composer: GraphicalLabel = this.graphicalMusicSheet.Composer;
                        const lyricist: GraphicalLabel = this.graphicalMusicSheet.Lyricist;
                        const authorsHeight: number = Math.max(
                            composer ? composer.PositionAndShape.MarginSize.height + this.rules.SystemComposerDistance : 0,
                            lyricist ? lyricist.PositionAndShape.MarginSize.height + this.rules.SystemLyricistDistance : 0);
                        currentYPosition = Math.max(currentYPosition, creditsBottom + authorsHeight + 1);
                    }

                    /*
                    see comment above - only needed for rare case of composer/lyricist being
                    wide enough to be below the title (or title wide enough to be above)
                    if (maxLineCount > 2) {
                        currentYPosition += maxFontHeight * (maxLineCount - 2);
                    }*/
                }
                // now add the border-top: everything that stands out above the staffline:
                // note: this is unnecessary. We have PageTopMargin and TitleBottomDistance for this.
                //   also, this creates a sudden margin spike from PageTopMargin = 0.1 to PageTopMargin = 0.
                // if (!this.rules.CompactMode) { // don't add extra margins/borders in compact mode
                //     if (this.rules.PageTopMargin > 0) { // don't add extra margins with PageTopMargin == 0
                //         currentYPosition += -currentSystem.PositionAndShape.BorderTop;
                //     }
                // }
                currentYPosition = this.snapSystemYToCrispStaffLines(currentSystem, currentYPosition);
                const relativePosition: PointF2D = new PointF2D(this.rules.PageLeftMargin + this.rules.SystemLeftMargin,
                                                                currentYPosition);
                currentSystem.PositionAndShape.RelativePosition = relativePosition;
                // check if the first system doesn't even fit on the page -> would lead to truncation at bottom end:
                if (currentYPosition - pageTopBorder + currentSystem.PositionAndShape.BorderBottom + pageFooterHeight >
                    this.rules.PageHeight - this.rules.PageBottomMargin) {
                    // can't fit single system on page, maybe PageFormat too small
                    timesPageCouldntFitSingleSystem++;
                    if (timesPageCouldntFitSingleSystem <= 4) { // only warn once with detailed info
                        console.log(`warning: could not fit a single system on page ${currentPage.PageNumber}` +
                            ` and measure number ${currentSystem.GraphicalMeasures[0][0].MeasureNumber}.
                            The PageFormat may be too small for this sheet."
                            Will not give further warnings for all pages, only total.`
                        );
                    }
                }
            } else {
                // if this is not the first system on the page:
                // find optimum distance between Systems
                const previousSystem: MusicSystem = this.musicSystems[i - 1];
                const prevSystemLastStaffline: StaffLine = previousSystem.StaffLines[previousSystem.StaffLines.length - 1];
                const prevSystemLastStaffLineBB: BoundingBox = prevSystemLastStaffline.PositionAndShape;
                let distance: number =  this.findRequiredDistanceWithSkyBottomLine(previousSystem, currentSystem);

                // make sure the optical distance is the user-defined min distance:
                distance += this.rules.MinSkyBottomDistBetweenSystems;

                distance = Math.max(distance, this.rules.MinimumDistanceBetweenSystems + prevSystemLastStaffline.StaffHeight);
                // Round to half pixels for consistent staff line anti-aliasing, see optimizeDistanceBetweenStaffLines:
                distance = Math.round(distance * 20) / 20;
                let newYPosition: number =      currentYPosition +
                                                prevSystemLastStaffLineBB.RelativePosition.y +
                                                distance;
                newYPosition = this.snapSystemYToCrispStaffLines(currentSystem, newYPosition);

                // calculate the needed height for placing the current system on the page,
                // including the later shift down by -pageTopBorder and the copyright below page 1:
                const currSystemBottomYPos: number =    newYPosition +
                                                        currentSystem.PositionAndShape.BorderMarginBottom - pageTopBorder + pageFooterHeight;
                const doXmlPageBreak: boolean = this.rules.NewPageAtXMLNewPageAttribute && previousSystem.breaksPage;
                if (!doXmlPageBreak &&
                    (currSystemBottomYPos < this.rules.PageHeight - this.rules.PageBottomMargin)) {
                    // enough space on this page:
                    this.addSystemToPage(currentPage, currentSystem);
                    currentYPosition = newYPosition;
                    const relativePosition: PointF2D = new PointF2D(this.rules.PageLeftMargin + this.rules.SystemLeftMargin,
                                                                    currentYPosition);
                    currentSystem.PositionAndShape.RelativePosition = relativePosition;
                } else {
                    // new page needed:
                    currentPage = this.createMusicPage();
                    // re-check this system again:
                    i -= 1;
                    continue;
                }
            }
        }
        if (timesPageCouldntFitSingleSystem > 0) {
            console.log(`total amount of pages that couldn't fit a single music system: ${timesPageCouldntFitSingleSystem} of ${currentPage.PageNumber}`);
        }
    }

    /**
     * Finds the minimum required distance between two systems
     * with the help of the sky- and bottom lines
     * @param upperSystem
     * @param lowerSystem
     */
    private findRequiredDistanceWithSkyBottomLine(upperSystem: MusicSystem, lowerSystem: MusicSystem): number {
        const upperSystemLastStaffLine: StaffLine = upperSystem.StaffLines[upperSystem.StaffLines.length - 1];
        const lowerSystemFirstStaffLine: StaffLine = lowerSystem.StaffLines[0];
        const upperBottomLineArray: number[] = upperSystemLastStaffLine.BottomLine;
        const lowerSkyLineArray: number[] = lowerSystemFirstStaffLine.SkyLine;
        const upperStaffLineBB: BoundingBox = upperSystemLastStaffLine.PositionAndShape;
        const lowerStaffLineBB: BoundingBox = lowerSystemFirstStaffLine.PositionAndShape;
        const skylinePixelWidth: number = 1 / this.rules.SamplingUnit;
        // Find maximum required space for sky and bottom line touching each other
        let maxDistance: number = 0;
        for (let upperIdx: number = 0; upperIdx < upperBottomLineArray.length; upperIdx++) {
            const bottomLineValue: number = upperBottomLineArray[upperIdx];
            // find index of the same x-position in lower skyline:
            const lowerCenterIdx: number =  upperIdx +
                                            Math.round((upperStaffLineBB.RelativePosition.x - lowerStaffLineBB.RelativePosition.x) * skylinePixelWidth);
            if (lowerCenterIdx < 0) {
                // should actually not happen..
                continue;
            }
            if (lowerCenterIdx >= lowerSkyLineArray.length) {
                // lower system ends earlier x-wise than upper system (e.g. at last system, if it is not stretched)
                break;
            }

            // look at a range of +/- 2 Units to also ensure that objects are also not too close in x-direction:
            const startIdx: number = Math.max(0, lowerCenterIdx - 6);
            const endIdx: number = Math.min(lowerSkyLineArray.length - 1, lowerCenterIdx + 6);
            let skylineValue: number = 0;
            for (let lowerIdx: number = startIdx; lowerIdx <= endIdx; lowerIdx++) {
                skylineValue = Math.min(skylineValue, lowerSkyLineArray[lowerIdx]);
            }

            const distance: number = bottomLineValue - skylineValue;
            maxDistance = Math.max(distance, maxDistance);
        }

        if (maxDistance === 0) {
            // can only happen when the bottom- and skyline have no x-overlap at all:
            // fall back to borders:
            maxDistance = upperStaffLineBB.BorderBottom - lowerStaffLineBB.BorderTop;
        }

        return maxDistance;
    }
}

export class SystemBuildParameters {
    public currentSystem: MusicSystem;
    public systemMeasures: MeasureBuildParameters[] = [];
    public systemMeasureIndex: number = 0;
    public currentWidth: number = 0;
    public currentSystemFixWidth: number = 0;
    public currentSystemVarWidth: number = 0;
    public maxLabelLength: number = 0;
    /** The state before the last measure was added to the system. */
    public beforeLastMeasure: StateBeforeMeasure;

    public IsSystemStartMeasure(): boolean {
        return this.systemMeasureIndex === 0;
    }
}

export class MeasureBuildParameters {
    public beginLine: SystemLinesEnum;
    public endLine: SystemLinesEnum;
}

/** The state of the MusicSystemBuilder before a measure was added to the current system. */
export interface StateBeforeMeasure {
    activeClefs: ClefInstruction[];
    activeKeys: KeyInstruction[];
    activeRhythm: RhythmInstruction[];
    currentSystemFixWidth: number;
    currentSystemVarWidth: number;
    currentWidth: number;
    measureListIndex: number;
    measures: GraphicalMeasure[];
    prevMeasureEndsPart: boolean;
    totalMeasureWidth: number;
}
