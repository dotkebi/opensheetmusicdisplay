import { GraphicalVoiceLeadingGuide } from "./GraphicalVoiceLeadingGuide";
import {StaffLine} from "./StaffLine";
import {Instrument} from "../Instrument";
import {BoundingBox} from "./BoundingBox";
import {Fraction} from "../../Common/DataObjects/Fraction";
import {SourceMeasure} from "../VoiceData/SourceMeasure";
import {GroupSymbol, InstrumentalGroup} from "../InstrumentalGroup";
import {TextAlignmentEnum} from "../../Common/Enums/TextAlignment";
import {GraphicalMusicPage} from "./GraphicalMusicPage";
import {GraphicalLabel} from "./GraphicalLabel";
import {GraphicalMeasure} from "./GraphicalMeasure";
import {GraphicalObject} from "./GraphicalObject";
import {EngravingRules} from "./EngravingRules";
import {PointF2D} from "../../Common/DataObjects/PointF2D";
import {GraphicalStaffEntry} from "./GraphicalStaffEntry";
import {SystemLinesEnum} from "./SystemLinesEnum";
import { Dictionary } from "typescript-collections";
import {GraphicalComment} from "./GraphicalComment";
import {GraphicalMarkedArea} from "./GraphicalMarkedArea";
import {SystemLine} from "./SystemLine";
import {SystemLinePosition} from "./SystemLinePosition";
import {Staff} from "../VoiceData/Staff";
import { Label } from "../Label";
import { UnknownExpression } from "../VoiceData/Expressions/UnknownExpression";

/** A part group drawn with a bracket from the first to the last staffline of `range`, in a column left of the staves, see
 *  MusicSystem.groupColumns(). */
interface GroupColumn { group: InstrumentalGroup, range: StaffLine[], column: number }

/** Which labels [[MusicSystem.createMusicSystemLabel]] creates left of a system's staves. */
export enum SystemLabelsEnum {
    /** The part and part-group names on the first system, their abbreviations on later systems. */
    Default,
    /** On the first system, the part and part-group names on two lines where that makes them narrower, e.g. "Clarinet" / "in B♭". */
    NamesOnTwoLines,
    /** The part and part-group abbreviations, on the first system also for a single staff. */
    Abbreviations,
    /** No labels. */
    None,
}

/**
 * A MusicSystem contains the [[StaffLine]]s for all instruments, until a line break
 */
export abstract class MusicSystem extends GraphicalObject {
    public needsToBeRedrawn: boolean = true;
    public rules: EngravingRules;
    protected parent: GraphicalMusicPage;
    protected id: number;
    protected staffLines: StaffLine[] = [];
    protected graphicalMeasures: GraphicalMeasure[][] = [];
    /** Dictionary of (Instruments and) labels.
     * note that the key needs to be unique, GraphicalLabel is not unique yet.
     * That is why the labels are labels.values() and not labels.keys().
     */
    protected labels: Dictionary<Instrument, GraphicalLabel> = new Dictionary<Instrument, GraphicalLabel>();
    protected groupLabels: Map<InstrumentalGroup, GraphicalLabel> = new Map<InstrumentalGroup, GraphicalLabel>();
    protected measureNumberLabels: GraphicalLabel[] = [];
    protected maxLabelLength: number;
    /** The first measure of the system, set by the system builder before the labels are created (marginTitles). */
    public firstSourceMeasure: SourceMeasure;
    /** Words at the start of the system's first measure written left of it, right-justified
     *  (UnknownExpression.isMarginTitle): drawn in the system's left margin, left of the part names, at their default-y, as
     *  printed (Vieuxtemps Op.31 "INTRODUZIONE." left of the piano's first system, user decision 11-14). The label column is
     *  widened for them; the words are not placed again as expressions (MusicSheetCalculator.calculateMoodAndUnknownExpression()).
     *  Same as osmd-dart. */
    public marginTitles: Map<UnknownExpression, GraphicalLabel> = new Map<UnknownExpression, GraphicalLabel>();
    private marginTitleLines: Map<UnknownExpression, StaffLine> = new Map<UnknownExpression, StaffLine>();
    protected objectsToRedraw: [object[], object][] = [];
    protected instrumentBrackets: GraphicalObject[] = [];
    protected groupBrackets: GraphicalObject[] = [];
    protected graphicalMarkedAreas: GraphicalMarkedArea[] = [];
    protected graphicalComments: GraphicalComment[] = [];
    protected systemLines: SystemLine[] = [];
    public breaksPage: boolean = false;
    /** The parts whose first staves of the piece are in this later system: hidden by the MusicXML in all systems before it
     *  (<staff-details print-object="no">). Without an abbreviation they get their name, see createMusicSystemLabel().
     *  Set by MusicSystemBuilder. */
    public PartsShownFirst: Set<Instrument> = new Set<Instrument>();
    /** The voice leading guide lines of this system, as of its last draw (they are calculated at draw time,
     *  when all stafflines have their final positions). */
    public VoiceLeadingGuides: GraphicalVoiceLeadingGuide[] = [];

    constructor(id: number) {
        super();
        this.id = id;
        this.boundingBox = new BoundingBox(this);
        this.maxLabelLength = 0.0;
    }

    public get Parent(): GraphicalMusicPage {
        return this.parent;
    }

    public set Parent(value: GraphicalMusicPage) {
        // remove from old page
        if (this.parent) {
            const index: number = this.parent.MusicSystems.indexOf(this, 0);
            if (index > -1) {
                this.parent.MusicSystems.splice(index, 1);
            }
        }

        this.parent = value;
        this.boundingBox.Parent = value.PositionAndShape;
    }

    public get NextSystem(): MusicSystem {
        const idxInParent: number = this.Parent.MusicSystems.indexOf(this);
        return idxInParent !== this.Parent.MusicSystems.length ? this.Parent.MusicSystems[idxInParent + 1] : undefined;
    }

    public get StaffLines(): StaffLine[] {
        return this.staffLines;
    }

    /**
     * Labels the system again from its stafflines not hidden in it (StaffLine.hiddenInSystem), so a part taken out of
     * the system (removeHiddenStaffLines) leaves no room for its label before the staves (Nielsen Op. 57: the first
     * system indented by the names of the percussion staves hidden in it).
     * @param relabelAnyway label it also when no staffline is hidden in it, e.g. for other PartsShownFirst
     * @returns whether it did
     */
    public relabelWithoutHiddenStaffLines(instrumentLabelTextHeight: number, systemLabelsRightMargin: number,
                                          labelMarginBorderFactor: number, isFirstSystem: boolean,
                                          relabelAnyway: boolean = false): boolean {
        const shown: StaffLine[] = this.staffLines.filter(line => !line.hiddenInSystem);
        if (shown.length === 0 || shown.length === this.staffLines.length && !relabelAnyway) {
            return false;
        }
        this.createMusicSystemLabel(instrumentLabelTextHeight, systemLabelsRightMargin, labelMarginBorderFactor,
                                    isFirstSystem, SystemLabelsEnum.Default, shown);
        return true;
    }

    /**
     * Takes the stafflines out of the system whose staff the MusicXML hides in all measures of the system
     * (StaffLine.hiddenInSystem, see SourceMeasure.HiddenStaffIndices). A part label goes with the part's last staffline,
     * and the system lines (e.g. the barline joining the staves of a part) of their measures go too; the barlines drawn
     * between the staves are joined to the stafflines left (see reconnectAroundHiddenStaffLines()).
     * @returns whether one was taken out
     */
    public removeHiddenStaffLines(): boolean {
        const hidden: StaffLine[] = this.staffLines.filter(line => line.hiddenInSystem);
        const staffLinesBefore: StaffLine[] = this.staffLines.slice();
        for (const staffLine of hidden) {
            this.staffLines.splice(this.staffLines.indexOf(staffLine), 1);
            // (its box no longer counts for the system's borders)
            const childIndex: number = this.PositionAndShape.ChildElements.indexOf(staffLine.PositionAndShape);
            if (childIndex >= 0) {
                this.PositionAndShape.ChildElements.splice(childIndex, 1);
            }
            const instrument: Instrument = staffLine.ParentStaff.ParentInstrument;
            if (!this.staffLines.some(line => line.ParentStaff.ParentInstrument === instrument)) {
                const label: GraphicalLabel = this.labels.remove(instrument);
                const labelIndex: number = label ? this.PositionAndShape.ChildElements.indexOf(label.PositionAndShape) : -1;
                if (labelIndex >= 0) {
                    this.PositionAndShape.ChildElements.splice(labelIndex, 1);
                }
            }
            this.systemLines = this.systemLines.filter(line => line.parentTopStaffLine !== staffLine &&
                line.bottomMeasure?.ParentStaffLine !== staffLine);
        }
        if (hidden.length > 0) {
            this.reconnectAroundHiddenStaffLines(staffLinesBefore);
        }
        return hidden.length > 0;
    }

    /**
     * Joins the lines drawn between the staves (barlines, the system's left line) that ended at a staffline just taken out
     * of the system (removeHiddenStaffLines()) to the first and last staffline left between their ends.
     * @param staffLinesBefore the system's stafflines before the hidden ones were taken out, in order
     */
    protected reconnectAroundHiddenStaffLines(staffLinesBefore: StaffLine[]): void {
        // no impl here
    }
    public set StaffLines(value: StaffLine[]) {
        this.staffLines = value;
    }

    /** Whether the system holds one measure only, besides the one after it that shows the next system's clef, key or time signature:
     *  with that one a long cadenza was pressed into the system like the measures of any other, its staff lines and barline ended
     *  among its notes (Chopin, Introduction et Polonaise brillante Op.3, m38 before 3/4; Paganini, Caprice 5 m1 before C).
     *  Same as osmd-dart. */
    public get HasSingleMeasure(): boolean {
        return this.staffLines[0]?.Measures.filter((measure: GraphicalMeasure) => !measure.IsExtraGraphicalMeasure).length === 1;
    }

    public get GraphicalMeasures(): GraphicalMeasure[][] {
        return this.graphicalMeasures;
    }

    public get MeasureNumberLabels(): GraphicalLabel[] {
        return this.measureNumberLabels;
    }

    public get Labels(): GraphicalLabel[] {
        return [...this.groupLabels.values(), ...this.labels.values(), ...this.marginTitles.values()];
    }

    /** Whether the expression is drawn as a margin title of this system. */
    public isMarginTitle(expression: UnknownExpression): boolean {
        return this.marginTitles.has(expression);
    }

    /** Creates marginTitles from firstSourceMeasure for the labelled staff lines and moves the other labels right of them. */
    private createMarginTitles(labelled: StaffLine[], gap: number): void {
        const first: SourceMeasure = this.firstSourceMeasure;
        if (!first) {
            return;
        }
        let width: number = 0;
        for (const line of labelled) {
            const staffIndex: number = line.ParentStaff.idInMusicSheet;
            for (const multi of first.StaffLinkedExpressions[staffIndex] ?? []) {
                if (multi.Timestamp.RealValue !== 0) {
                    continue;
                }
                for (const entry of multi.EntriesList) {
                    const expression: any = entry.expression;
                    if (!(expression instanceof UnknownExpression) || !expression.isMarginTitle || !expression.Label?.trim()) {
                        continue;
                    }
                    const label: Label = new Label(expression.Label, TextAlignmentEnum.RightCenter);
                    label.fontStyle = expression.fontStyle;
                    const graphicalLabel: GraphicalLabel = new GraphicalLabel(label, this.rules.UnknownTextHeight, TextAlignmentEnum.RightCenter,
                                                                              this.rules, this.boundingBox);
                    graphicalLabel.setLabelPositionAndShapeBorders();
                    this.marginTitles.set(expression, graphicalLabel);
                    this.marginTitleLines.set(expression, line);
                    width = Math.max(width, graphicalLabel.PositionAndShape.Size.width);
                }
            }
        }
        if (this.marginTitles.size === 0) {
            return;
        }
        const shift: number = width + gap;
        for (const label of [...this.groupLabels.values(), ...this.labels.values()]) {
            label.PositionAndShape.RelativePosition.x += shift;
        }
        for (const label of this.marginTitles.values()) {
            label.PositionAndShape.RelativePosition = new PointF2D(width, 0);
        }
        this.maxLabelLength += shift;
    }

    public get ObjectsToRedraw(): [object[], object][] {
        return this.objectsToRedraw;
    }

    public get InstrumentBrackets(): GraphicalObject[] {
        return this.instrumentBrackets;
    }

    public get GroupBrackets(): GraphicalObject[] {
        return this.groupBrackets;
    }

    public get GraphicalMarkedAreas(): GraphicalMarkedArea[] {
        return this.graphicalMarkedAreas;
    }

    public get GraphicalComments(): GraphicalComment[] {
        return this.graphicalComments;
    }

    public get SystemLines(): SystemLine[] {
        return this.systemLines;
    }

    public get Id(): number {
        return this.id;
    }

    public get MaxLabelLength(): number {
        return this.maxLabelLength;
    }

    /**
     * Create the left vertical Line connecting all staves of the [[MusicSystem]].
     * @param lineWidth
     * @param systemLabelsRightMargin
     */
    public createSystemLeftLine(lineWidth: number, systemLabelsRightMargin: number, isFirstSystem: boolean): void {
        let xPosition: number = -lineWidth / 2;
        if (isFirstSystem) {
            xPosition = this.maxLabelLength + systemLabelsRightMargin - lineWidth / 2;
        }
        // (not along an ossia that begins later in the measure, see StaffLine.lateStart)
        const first: number = this.staffLines.length > 1 && this.staffLines[0].lateStart ? 1 : 0;
        const top: GraphicalMeasure = this.staffLines[first].Measures[0];
        let bottom: GraphicalMeasure = undefined;
        if (this.staffLines.length > first + 1) {
            bottom = this.staffLines[this.staffLines.length - 1].Measures[0];
        }
        const leftSystemLine: SystemLine = this.createSystemLine(xPosition, lineWidth, SystemLinesEnum.SingleThin,
                                                                 SystemLinePosition.MeasureBegin, this, top, bottom);
        this.SystemLines.push(leftSystemLine);
        leftSystemLine.PositionAndShape.RelativePosition = new PointF2D(xPosition, 0);
        leftSystemLine.PositionAndShape.BorderLeft = 0;
        leftSystemLine.PositionAndShape.BorderRight = lineWidth;
        leftSystemLine.PositionAndShape.BorderTop = leftSystemLine.PositionAndShape.Parent.BorderTop;
        leftSystemLine.PositionAndShape.BorderBottom = leftSystemLine.PositionAndShape.Parent.BorderBottom;
        // TODO this is arguably still too large for the systemline bbox, but at least not larger than the MusicSystem anymore.
        //   see https://github.com/opensheetmusicdisplay/opensheetmusicdisplay/issues/1245
        this.createLinesForSystemLine(leftSystemLine);
    }

    /**
     * Create the vertical Lines after the End of all [[StaffLine]]'s Measures
     * @param xPosition
     * @param lineWidth
     * @param lineType
     * @param linePosition indicates if the line belongs to start or end of measure
     * @param measureIndex the measure index within the staffline
     * @param measure
     */
    public createVerticalLineForMeasure(xPosition: number, lineWidth: number, lineType: SystemLinesEnum, linePosition: SystemLinePosition,
                                        measureIndex: number, measure: GraphicalMeasure): void {
        //return; // TODO check why there's a bold line here for the double barline sample
        const staffLine: StaffLine = measure.ParentStaffLine;
        const staffLineRelative: PointF2D = new PointF2D(staffLine.PositionAndShape.RelativePosition.x,
                                                         staffLine.PositionAndShape.RelativePosition.y);
        // the part's first and last stafflines in the system (a staff hidden in the system is taken out later, and the line
        //   joined to the stafflines left, see reconnectAroundHiddenStaffLines(); osmd-dart makes it after, from those left)
        const partLines: StaffLine[] = this.staffLines.filter(line => line.ParentStaff.ParentInstrument === staffLine.ParentStaff.ParentInstrument);
        if (partLines[0] === staffLine) {
            let bottomMeasure: GraphicalMeasure = undefined;
            if (partLines.length > 1) {
                bottomMeasure = partLines[partLines.length - 1].Measures[measureIndex];
            }
            const singleVerticalLineAfterMeasure: SystemLine = this.createSystemLine(xPosition, lineWidth, lineType,
                                                                                     linePosition, this, measure, bottomMeasure);
            const systemXPosition: number = staffLineRelative.x + xPosition;
            singleVerticalLineAfterMeasure.PositionAndShape.RelativePosition = new PointF2D(systemXPosition, 0);
            singleVerticalLineAfterMeasure.PositionAndShape.BorderLeft = 0;
            singleVerticalLineAfterMeasure.PositionAndShape.BorderRight = lineWidth;
            this.SystemLines.push(singleVerticalLineAfterMeasure);
        }
    }

    /**
     * Set the y-Positions of all the system lines in the system and creates the graphical Lines and dots within.
     * @param rules
     */
    public setYPositionsToVerticalLineObjectsAndCreateLines(rules: EngravingRules): void {
        // empty
    }

    public calculateBorders(rules: EngravingRules): void {
        // empty
    }

    public alignBeginInstructions(): void {
        // empty
    }

    public GetLeftBorderAbsoluteXPosition(): number {
        return this.StaffLines[0].PositionAndShape.AbsolutePosition.x + this.StaffLines[0].Measures[0].beginInstructionsWidth;
    }

    public GetRightBorderAbsoluteXPosition(): number {
        return this.StaffLines[0].PositionAndShape.AbsolutePosition.x + this.StaffLines[0].StaffLines[0].End.x;
    }

    public AddGraphicalMeasures(graphicalMeasures: GraphicalMeasure[]): void {
        for (let idx: number = 0, len: number = graphicalMeasures.length; idx < len; ++idx) {
            const graphicalMeasure: GraphicalMeasure = graphicalMeasures[idx];
            graphicalMeasure.ParentMusicSystem = this;
        }
        this.graphicalMeasures.push(graphicalMeasures);
    }

    public GetSystemsFirstTimeStamp(): Fraction {
        return this.graphicalMeasures[0][0].parentSourceMeasure.AbsoluteTimestamp;
    }

    public GetSystemsLastTimeStamp(): Fraction {
        const m: SourceMeasure = this.graphicalMeasures[this.graphicalMeasures.length - 1][0].parentSourceMeasure;
        return Fraction.plus(m.AbsoluteTimestamp, m.Duration);
    }

    /**
     * Create an InstrumentBracket for each multiStave Instrument, from its first staffline in the system down to its last one:
     * a staff hidden in the system (removeHiddenStaffLines()) is not in it, so the brace joins the staves left, if there are
     * two or more of them (Glière, Horn Concerto Op. 91, piano: the horn staff above the piano's two shown in m85-93 only).
     * @param instruments
     * @param staffHeight
     */
    public createInstrumentBrackets(instruments: Instrument[], staffHeight: number): void {
        for (let idx: number = 0, len: number = instruments.length; idx < len; ++idx) {
            const instrument: Instrument = instruments[idx];
            if (instrument.Staves.length > 1) {
                let firstStaffLine: StaffLine = undefined, lastStaffLine: StaffLine = undefined;
                for (let idx2: number = 0, len2: number = this.staffLines.length; idx2 < len2; ++idx2) {
                    const staffLine: StaffLine = this.staffLines[idx2];
                    if (staffLine.ParentStaff.ParentInstrument === instrument && staffLine.ParentStaff.Visible &&
                        (firstStaffLine || !staffLine.lateStart)) {
                        firstStaffLine = firstStaffLine ?? staffLine;
                        lastStaffLine = staffLine;
                    }
                }
                if (firstStaffLine && lastStaffLine && firstStaffLine !== lastStaffLine) {
                    this.createInstrumentBracket(firstStaffLine, lastStaffLine);
                }
            }
        }
    }

    /**
     * Create a GroupBracket for each [[InstrumentalGroup]] with a group symbol (MusicXML group-symbol: a group without one
     * draws nothing), and for the groups nested in it, which stand a column further left (EngravingRules.GroupBracketColumnDistance)
     * - except in a group with a brace, whose nested groups stand inside of the brace (see groupColumns()).
     * The bracket goes from the group's first staffline in the system down to its last one, so the bracket of a group ending
     * with a piano takes in both of the piano's staves: a part hidden in the system (removeHiddenStaffLines()) is not in it, so
     * the bracket joins the parts left, if there are two or more of them (see groupBracketRange()). Same as osmd-dart.
     * @param instrumentGroups
     * @param staffHeight
     * @param column the column of the brackets, left of the staves: 0 beside the staves, 1 for the groups nested in a bracketed
     *   group, and so on (the brackets drawn around the groups)
     */
    public createGroupBrackets(instrumentGroups: InstrumentalGroup[], staffHeight: number, column: number): void {
        for (const drawn of this.groupColumns(instrumentGroups, column, this.staffLines)) {
            this.createGroupBracket(drawn.range[0], drawn.range[1], drawn.column, drawn.group.GroupSymbol);
        }
    }

    /**
     * The groups with a bracket among the given stafflines (see groupBracketRange()), an outer group before the groups nested
     * in it, with the column of each bracket (see createGroupBrackets()): a nested group stands a column further left than the
     * group around it. A brace is the outermost symbol, though (Gould, Behind Bars, p. 516): it stands a column further left
     * than the brackets nested in its group, e.g. "Orchestra" with a brace around four parts and a bracket around the first
     * three of them. In the column right of the bracket's, the brace went through the bracket. Same as osmd-dart.
     */
    private groupColumns(groups: InstrumentalGroup[], column: number, staffLines: StaffLine[]): GroupColumn[] {
        const columns: GroupColumn[] = [];
        for (const group of groups) {
            if (group.InstrumentalGroups.length < 1) {
                continue;
            }
            const range: StaffLine[] = group.GroupSymbol !== GroupSymbol.None ? this.groupBracketRange(group, staffLines) : undefined;
            const isBrace: boolean = group.GroupSymbol === GroupSymbol.Brace;
            const nested: GroupColumn[] = this.groupColumns(group.InstrumentalGroups, range && !isBrace ? column + 1 : column, staffLines);
            if (range) {
                const braceColumn: number = Math.max(column, ...nested.map((inner: GroupColumn): number => inner.column + 1));
                columns.push({ group, range, column: isBrace ? braceColumn : column });
            }
            columns.push(...nested);
        }
        return columns;
    }

    /**
     * Create the system's labels left of its staves: the part names on the first system, the part abbreviations on later
     * systems, and the names or abbreviations of part groups. A part whose first staves of the piece are in a later system
     * (PartsShownFirst) shows its name there if it has no abbreviation to show: before, nothing said whose staff it is (Handel,
     * Giulio Cesare: Cesare's staff, hidden up to his entry). Labels created before are replaced. All of the system's
     * stafflines are moved to the right of the labels; whether the system has a single staff (part abbreviations) is judged
     * on all of them.
     * @param instrumentLabelTextHeight
     * @param systemLabelsRightMargin
     * @param labelMarginBorderFactor
     * @param isFirstSystem
     * @param labelsType other labels than the default ones, e.g. when the part names leave the system's measures too little
     *   room (see EngravingRules.FitPartLabelsToMeasures)
     * @param labelled the stafflines whose parts (and groups) get labels, all of the system's by default (see
     *   relabelWithoutHiddenStaffLines())
     */
    /** The part abbreviation shown at the start of this system: the latest <print><part-abbreviation-display> of the part
     *  up to the system's first measure (SourceMeasure.PartAbbreviationDisplays: Tchaikovsky Op.35 I m114 "Fg" without the
     *  period, "Fg." again later), else the part list's (undefined: none shown; none either for a part whose name isn't
     *  printed, unless a <part-abbreviation-display> asks for it: Herbert, Italian Street Song, "M" at each system from
     *  m11 on, the part's name in none). Same as osmd-dart. */
    private abbreviationAtSystemStart(instrument: Instrument): string | undefined {
        const first: SourceMeasure = this.firstSourceMeasure ?? this.graphicalMeasures[0]?.[0]?.parentSourceMeasure;
        if (first) {
            const measures: SourceMeasure[] = instrument.GetMusicSheet.SourceMeasures;
            for (let i: number = Math.min(first.measureListIndex, measures.length - 1); i >= 0; i--) {
                if (measures[i].PartAbbreviationDisplays.has(instrument.Id)) {
                    return measures[i].PartAbbreviationDisplays.get(instrument.Id);
                }
            }
        }
        return instrument.PartAbbreviationPrintObject && instrument.NameLabel?.print ? instrument.PartAbbreviation : undefined;
    }

    public createMusicSystemLabel(  instrumentLabelTextHeight: number, systemLabelsRightMargin: number,
                                    labelMarginBorderFactor: number, isFirstSystem: boolean = false,
                                    labelsType: SystemLabelsEnum = SystemLabelsEnum.Default,
                                    labelled: StaffLine[] = this.staffLines): void {
        this.removeLabels();
        if (labelsType === SystemLabelsEnum.None) {
            this.createMarginTitles(labelled, systemLabelsRightMargin);
            this.updateMusicSystemStaffLineXPosition(this.marginTitles.size > 0 ? systemLabelsRightMargin : 0);
            return;
        }
        const useNames: boolean = isFirstSystem && labelsType !== SystemLabelsEnum.Abbreviations;
        const namesOnTwoLines: boolean = useNames && labelsType === SystemLabelsEnum.NamesOnTwoLines;

        const originalSystemLabelsRightMargin: number = systemLabelsRightMargin;
        const groupLabelsByDepth: GraphicalLabel[][] = [];
        const groups: InstrumentalGroup[] = labelled[0]?.ParentStaff.ParentInstrument.GetMusicSheet.InstrumentalGroups ?? [];
        this.createGroupLabels(groups, 0, useNames, namesOnTwoLines, instrumentLabelTextHeight, groupLabelsByDepth, labelled);
        for (let idx: number = 0, len: number = labelled.length; idx < len; ++idx) {
            const instrument: Instrument = labelled[idx].ParentStaff.ParentInstrument;
            let instrNameLabel: Label;
            let isName: boolean = useNames;
            if (useNames) {
                instrNameLabel = instrument.NameLabel;
                if (!this.rules.RenderPartNames || !instrNameLabel?.print || !instrNameLabel.text?.trim()) {
                    instrNameLabel = new Label("", instrument.NameLabel.textAlignment, instrument.NameLabel.font);
                    systemLabelsRightMargin = 0; // might affect lyricist/tempo placement. but without this there's still some extra x-spacing.
                } else if (namesOnTwoLines) {
                    const text: string = this.textOnTwoLines(instrNameLabel.text, instrNameLabel, instrumentLabelTextHeight);
                    instrNameLabel = Object.assign(new Label(), instrNameLabel, { text: text });
                }
            } else {
                const noAbbreviations: boolean =
                    !this.rules.RenderPartAbbreviations || !this.rules.RenderPartNames // don't render abbreviations if we don't render part names
                    // a later system with one staff shows no abbreviation by default (the first system shows the name
                    //   there, or the abbreviation if the name leaves its measures too little room)
                    || (!isFirstSystem && this.staffLines.length === 1 && !this.rules.RenderPartAbbreviationsForSingleStaff);
                if (noAbbreviations && this.groupLabels.size === 0 && !labelled.some(line => this.showsNameAtFirstStaff(line.ParentStaff.ParentInstrument))) {
                    this.updateMusicSystemStaffLineXPosition(0); // e.g. after part names that left too little room
                    return;
                }
                let labelText: string = noAbbreviations ? undefined : this.abbreviationAtSystemStart(instrument);
                if (!labelText?.trim() && !isFirstSystem && this.showsNameAtFirstStaff(instrument)) {
                    labelText = instrument.NameLabel.text;
                    isName = true;
                }
                if (!labelText?.trim()) {
                    // no abbreviation to show for this part (none, blank, print-object "no"): no label, but the other parts
                    //   still get theirs
                    systemLabelsRightMargin = 0; // restored below if another part's label takes space
                    continue;
                }
                // const labelText: string = instrument.NameLabel.text[0] + ".";
                instrNameLabel = new Label(labelText, instrument.NameLabel.textAlignment, instrument.NameLabel.font);
            }
            if (instrument?.NameLabel?.print || !isName && instrNameLabel.text?.trim()) {
                const graphicalLabel: GraphicalLabel = new GraphicalLabel(
                    instrNameLabel, instrumentLabelTextHeight, TextAlignmentEnum.LeftCenter, this.rules, this.boundingBox
                );
                graphicalLabel.SVGClass = isName ? "osmd-part-name" : "osmd-part-abbreviation";
                graphicalLabel.setLabelPositionAndShapeBorders();
                this.labels.setValue(instrument, graphicalLabel);
                // X is set after all group and part label widths are known; Y is set after staff spacing.
            } else {
                systemLabelsRightMargin = 0;
            }
        }

        // Group labels and part labels occupy separate columns; their combined width reserves system space.
        let labelX: number = 0;
        let hasPreviousColumn: boolean = false;
        for (const groupLabels of groupLabelsByDepth) {
            if (!groupLabels?.length) {
                continue;
            }
            if (hasPreviousColumn) {
                labelX += originalSystemLabelsRightMargin;
            }
            let columnWidth: number = 0;
            for (const label of groupLabels) {
                label.PositionAndShape.RelativePosition = new PointF2D(labelX, 0);
                columnWidth = Math.max(columnWidth, label.PositionAndShape.Size.width);
            }
            labelX += columnWidth;
            hasPreviousColumn = true;
        }
        // Only the labels of parts in a named group start after the group columns, so a group name takes room only
        //   beside its own parts (e.g. "Horns in F" before "1 2" fits within the width of "Bass Clarinet in Bb").
        const groupedPartX: number = hasPreviousColumn ? labelX + originalSystemLabelsRightMargin : 0;
        const labeledGroups: InstrumentalGroup[] = Array.from(this.groupLabels.keys());
        this.maxLabelLength = labelX;
        this.labels.forEach((instrument: Instrument, label: GraphicalLabel): void => {
            if (!label.Label.print || !label.Label.text?.trim()) {
                return;
            }
            const x: number = labeledGroups.some((group: InstrumentalGroup): boolean => this.instrumentBelongsToGroup(instrument, group))
                ? groupedPartX : 0;
            label.PositionAndShape.RelativePosition = new PointF2D(x, 0);
            this.maxLabelLength = Math.max(this.maxLabelLength, x + label.PositionAndShape.Size.width);
        });
        this.createMarginTitles(labelled, originalSystemLabelsRightMargin);
        if (this.maxLabelLength > 0) {
            systemLabelsRightMargin = originalSystemLabelsRightMargin;
            // the labels keep from a bracket or brace standing further left than a part brace the distance they keep from one
            this.maxLabelLength += this.groupBracketsReachBeyondPartBrace(labelled);
        }
        this.updateMusicSystemStaffLineXPosition(systemLabelsRightMargin);
    }

    /** Whether the part shows its name at its first staves of the piece, in this later system (see PartsShownFirst). */
    private showsNameAtFirstStaff(instrument: Instrument): boolean {
        return this.PartsShownFirst.has(instrument) && this.rules.RenderPartNames && instrument.NameLabel?.print &&
            instrument.NameLabel.text?.trim().length > 0;
    }

    /** Removes the system's part and part-group labels, also from its bounding box. */
    private removeLabels(): void {
        const children: BoundingBox[] = this.boundingBox.ChildElements;
        for (const label of this.Labels) {
            const index: number = children.indexOf(label.PositionAndShape);
            if (index > -1) {
                children.splice(index, 1);
            }
        }
        this.labels.clear();
        this.groupLabels.clear();
        this.marginTitles.clear();
        this.marginTitleLines.clear();
        this.maxLabelLength = 0;
    }

    /**
     * Splits a label's text onto two lines at the space that makes the wider line narrowest, e.g. "Clarinet in B♭" into
     * "Clarinet" and "in B♭". Returns the text unchanged if no split makes it narrower (one word, or several lines already).
     * @param text the text to split
     * @param label the label whose font the lines are measured in
     * @param textHeight the font height
     */
    private textOnTwoLines(text: string, label: Label, textHeight: number): string {
        const words: string[] = text.trim().split(/\s+/);
        if (words.length < 2 || /[\n\r]/.test(text)) {
            return text;
        }
        const lineWidth: (line: string) => number = (line: string): number => textHeight *
            this.rules.TextMeasurer.computeTextWidthToHeightRatio(line, label.font, label.fontStyle, label.fontFamily);
        let result: string = text;
        let resultWidth: number = lineWidth(text.trim());
        for (let i: number = 1; i < words.length; i++) {
            const lines: string[] = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
            const width: number = Math.max(lineWidth(lines[0]), lineWidth(lines[1]));
            if (width < resultWidth) {
                resultWidth = width;
                result = lines.join("\n");
            }
        }
        return result;
    }

    private createGroupLabels(groups: InstrumentalGroup[], depth: number, useNames: boolean, namesOnTwoLines: boolean,
                              textHeight: number, byDepth: GraphicalLabel[][], labelled: StaffLine[]): void {
        if (!this.rules.RenderPartGroupNames) {
            return;
        }
        for (const group of groups) {
            if (group instanceof Instrument) {
                continue;
            }
            let text: string = useNames ? group.Name : group.Abbreviation;
            let print: boolean = useNames ? group.PrintName && this.rules.RenderPartNames
                : group.PrintAbbreviation && this.rules.RenderPartNames && this.rules.RenderPartAbbreviations
                    && (this.staffLines.length !== 1 || this.rules.RenderPartAbbreviationsForSingleStaff);
            let isName: boolean = useNames;
            if (!useNames && !(print && text?.trim()) && this.groupIsShownFirst(group)) {
                text = group.Name;
                print = group.PrintName && this.rules.RenderPartNames;
                isName = true;
            }
            if (print && text?.trim() && this.staffLinesForGroup(group, labelled).length > 0) {
                const groupLabel: Label = new Label(text);
                if (namesOnTwoLines) {
                    groupLabel.text = this.textOnTwoLines(text, groupLabel, textHeight);
                }
                const label: GraphicalLabel = new GraphicalLabel(
                    groupLabel, textHeight, TextAlignmentEnum.LeftCenter, this.rules, this.boundingBox
                );
                label.SVGClass = isName ? "osmd-part-group-name" : "osmd-part-group-abbreviation";
                label.setLabelPositionAndShapeBorders();
                this.groupLabels.set(group, label);
                if (!byDepth[depth]) {
                    byDepth[depth] = [];
                }
                byDepth[depth].push(label);
            }
            this.createGroupLabels(group.InstrumentalGroups, depth + 1, useNames, namesOnTwoLines, textHeight, byDepth, labelled);
        }
    }

    /** Whether no part of the group was shown before this system: a group without an abbreviation shows its name there, as a
     *  part does (PartsShownFirst; J. Strauss II, Mein Herr Marquis m53, where the chorus comes in). Same as osmd-dart. */
    private groupIsShownFirst(group: InstrumentalGroup): boolean {
        const shown: StaffLine[] = this.staffLinesForGroup(group).filter(line => !line.hiddenInSystem);
        return shown.length > 0 && shown.every(line => this.PartsShownFirst.has(line.ParentStaff.ParentInstrument));
    }

    private instrumentBelongsToGroup(instrument: Instrument, group: InstrumentalGroup): boolean {
        let parent: InstrumentalGroup = instrument.Parent;
        while (parent) {
            if (parent === group) {
                return true;
            }
            parent = parent.Parent;
        }
        return false;
    }

    private staffLinesForGroup(group: InstrumentalGroup, lines: StaffLine[] = this.staffLines): StaffLine[] {
        return lines.filter((line: StaffLine): boolean =>
            this.instrumentBelongsToGroup(line.ParentStaff.ParentInstrument, group));
    }

    /**
     * Set the Y-Positions for the MusicSystem's Labels.
     */
    public setMusicSystemLabelsYPosition(): void {
        this.groupLabels.forEach((value: GraphicalLabel, key: InstrumentalGroup): void => {
            const lines: StaffLine[] = this.staffLinesForGroup(key);
            if (lines.length > 0) {
                const firstY: number = lines[0].PositionAndShape.RelativePosition.y;
                const lastY: number = lines[lines.length - 1].PositionAndShape.RelativePosition.y;
                value.PositionAndShape.RelativePosition = new PointF2D(
                    value.PositionAndShape.RelativePosition.x, (firstY + lastY) / 2 + 2.0);
            }
        });
        this.labels.forEach((key: Instrument, value: GraphicalLabel): void => {
            let ypositionSum: number = 0;
            let staffCounter: number = 0;
            for (let i: number = 0; i < this.staffLines.length; i++) {
                if (this.staffLines[i].ParentStaff.ParentInstrument === key) {
                    for (let j: number = i; j < this.staffLines.length; j++) {
                        const staffLine: StaffLine = this.staffLines[j];
                        if (staffLine.ParentStaff.ParentInstrument !== key) {
                            break;
                        }
                        ypositionSum += staffLine.PositionAndShape.RelativePosition.y;
                        staffCounter++;
                    }
                    break;
                }
            }
            if (staffCounter > 0) {
                value.PositionAndShape.RelativePosition = new PointF2D(
                    value.PositionAndShape.RelativePosition.x, ypositionSum / staffCounter + 2.0);
            }
        });
        // a margin title at its default-y below the staff's top line (tenths), else the staff's middle
        this.marginTitles.forEach((label: GraphicalLabel, expression: UnknownExpression): void => {
            const line: StaffLine = this.marginTitleLines.get(expression);
            const defaultY: number = expression.wordsDefaultY ?? 0;
            label.PositionAndShape.RelativePosition = new PointF2D(label.PositionAndShape.RelativePosition.x,
                                                                   line.PositionAndShape.RelativePosition.y + (defaultY !== 0 ? -defaultY / 10 : 2.0));
        });
    }

    /**
     * Check if two "adjacent" StaffLines have BOTH a StaffEntry with a StaffEntryLink.
     * This is needed for the y-spacing algorithm.
     * @returns {boolean}
     */
    public checkStaffEntriesForStaffEntryLink(): boolean {
        let first: boolean = false;
        let second: boolean = false;
        for (let i: number = 0; i < this.staffLines.length - 1; i++) {
            for (let idx: number = 0, len: number = this.staffLines[i].Measures.length; idx < len; ++idx) {
                const measure: GraphicalMeasure = this.staffLines[i].Measures[idx];
                for (let idx2: number = 0, len2: number = measure.staffEntries.length; idx2 < len2; ++idx2) {
                    const staffEntry: GraphicalStaffEntry = measure.staffEntries[idx2];
                    if (staffEntry.sourceStaffEntry.Link) {
                        first = true;
                    }
                }
            }
            for (let idx: number = 0, len: number = this.staffLines[i + 1].Measures.length; idx < len; ++idx) {
                const measure: GraphicalMeasure = this.staffLines[i + 1].Measures[idx];
                for (let idx2: number = 0, len2: number = measure.staffEntries.length; idx2 < len2; ++idx2) {
                    const staffEntry: GraphicalStaffEntry = measure.staffEntries[idx2];
                    if (staffEntry.sourceStaffEntry.Link) {
                        second = true;
                    }
                }
            }
        }
        if (first && second) {
            return true;
        }
        return false;
    }

    public getBottomStaffLine(topStaffLine: StaffLine): StaffLine {
        const staves: Staff[] = topStaffLine.ParentStaff.ParentInstrument.Staves;
        let lastStaff: Staff;
        for (let i: number = staves.length - 1; i >= 0; i--) {
            if (staves[i]?.Visible) {
                lastStaff = staves[i];
                break;
            }
        }
        for (const line of topStaffLine.ParentMusicSystem.staffLines) {
            if (line.ParentStaff === lastStaff) {
                return line;
            }
        }
        return undefined;
    }

    /**
     * Here the system line is generated, which acts as the container of graphical lines and dots that will be finally rendered.
     * It holds al the logical parameters of the system line.
     * @param xPosition The x position within the system
     * @param lineWidth The total x width
     * @param lineType The line type enum
     * @param linePosition indicates if the line belongs to start or end of measure
     * @param musicSystem
     * @param topMeasure
     * @param bottomMeasure
     */
    protected createSystemLine(xPosition: number, lineWidth: number, lineType: SystemLinesEnum, linePosition: SystemLinePosition,
                               musicSystem: MusicSystem, topMeasure: GraphicalMeasure, bottomMeasure: GraphicalMeasure = undefined): SystemLine {
        throw new Error("not implemented");
    }

    /**
     * Create all the graphical lines and dots needed to render a system line (e.g. bold-thin-dots..).
     * @param systemLine
     */
    protected createLinesForSystemLine(systemLine: SystemLine): void {
        //Empty
    }

    /**
     * Calculates the summed x-width of a possibly given Instrument Brace and/or Group Bracket(s).
     * @returns {number} the x-width
     */
    protected calcBracketsWidth(): number {
        let width: number = 0;
        for (let idx: number = 0, len: number = this.GroupBrackets.length; idx < len; ++idx) {
            const groupBracket: GraphicalObject = this.GroupBrackets[idx];
            width = Math.max(width, groupBracket.PositionAndShape.Size.width);
        }
        for (let idx2: number = 0, len2: number = this.InstrumentBrackets.length; idx2 < len2; ++idx2) {
            const instrumentBracket: GraphicalObject = this.InstrumentBrackets[idx2];
            width = Math.max(width, instrumentBracket.PositionAndShape.Size.width);
        }
        return width;
    }

    protected createInstrumentBracket(firstStaffLine: StaffLine, lastStaffLine: StaffLine): void {
        // no impl here
    }

    /**
     * Creates the bracket of a part group, from the given first staffline to the last one, in the given column left of the
     * staves (see createGroupBrackets()): VexFlow's bracket, a brace, or a thin line with right-angled hooks (square) or
     * without them (line), as the group symbol says.
     */
    protected createGroupBracket(firstStaffLine: StaffLine, lastStaffLine: StaffLine, column: number, groupSymbol: GroupSymbol): void {
        // no impl here
    }

    /**
     * The first and last stafflines of a group's bracket among the given stafflines (see createGroupBrackets()), or undefined
     * when the group has no bracket there (fewer than two of its parts in them): a part-group groups whole parts, so the bracket
     * reaches from the first staff of its first part to the last staff of its last part (e.g. both staves of a piano that ends
     * the group), among the visible stafflines given (a part hidden in the system is not in them).
     */
    private groupBracketRange(instrumentGroup: InstrumentalGroup, staffLines: StaffLine[]): StaffLine[] {
        const instruments: Set<Instrument> = this.instrumentsInInstrumentalGroup(instrumentGroup);
        const lines: StaffLine[] = staffLines.filter(line => instruments.has(line.ParentStaff.ParentInstrument) && line.ParentStaff.Visible);
        if (lines.length === 0 || lines[0].ParentStaff.ParentInstrument === lines[lines.length - 1].ParentStaff.ParentInstrument) {
            return undefined;
        }
        return [lines[0], lines[lines.length - 1]];
    }

    /** How far left of the staves a group's bracket of the given symbol reaches in the given column, in units. */
    protected groupBracketReach(groupSymbol: GroupSymbol, column: number): number {
        return 0;
    }

    /** How far left of the staves a part's brace reaches in the given column, in units. */
    protected partBraceReach(column: number): number {
        return 0;
    }

    /**
     * How much further left than a part brace beside the staves the system's group brackets and the part braces inside the
     * groups reach, in units, when drawn beside the given stafflines (createGroupBrackets()): a bracket nested in another
     * group's bracket stands a column further left, as does the brace of a multi-staff part inside a bracketed group. The
     * labels move left by as much, so they keep the distance from the brackets that they keep from a part brace.
     */
    private groupBracketsReachBeyondPartBrace(staffLines: StaffLine[]): number {
        let reach: number = 0;
        const groups: InstrumentalGroup[] = staffLines[0]?.ParentStaff.ParentInstrument.GetMusicSheet.InstrumentalGroups ?? [];
        for (const drawn of this.groupColumns(groups, 0, staffLines)) {
            reach = Math.max(reach, this.groupBracketReach(drawn.group.GroupSymbol, drawn.column));
            const lines: StaffLine[] = this.staffLinesForGroup(drawn.group, staffLines);
            const hasBracedPart: boolean = lines.some((line: StaffLine, index: number): boolean =>
                index > 0 && lines[index - 1].ParentStaff.ParentInstrument === line.ParentStaff.ParentInstrument);
            if (hasBracedPart) { // a part with two or more staves in the system: its brace stands a column further left
                reach = Math.max(reach, this.partBraceReach(drawn.column + 1));
            }
        }
        return Math.max(0, reach - this.partBraceReach(0));
    }

    /** The parts of an [[InstrumentalGroup]], also those of the groups nested in it. */
    private instrumentsInInstrumentalGroup(instrumentalGroup: InstrumentalGroup, instruments: Set<Instrument> = new Set()): Set<Instrument> {
        for (const groupOrInstrument of instrumentalGroup.InstrumentalGroups) {
            if (groupOrInstrument instanceof Instrument) {
                instruments.add(groupOrInstrument);
            } else {
                this.instrumentsInInstrumentalGroup(groupOrInstrument, instruments);
            }
        }
        return instruments;
    }

    /**
     * Update the xPosition of the [[MusicSystem]]'s [[StaffLine]]'s due to [[Label]] positioning.
     * @param systemLabelsRightMargin
     */
    private updateMusicSystemStaffLineXPosition(systemLabelsRightMargin: number): void {
        for (let idx: number = 0, len: number = this.StaffLines.length; idx < len; ++idx) {
            const staffLine: StaffLine = this.StaffLines[idx];
            const relative: PointF2D = staffLine.PositionAndShape.RelativePosition;
            relative.x = this.maxLabelLength + systemLabelsRightMargin;
            staffLine.PositionAndShape.RelativePosition = relative;
            staffLine.PositionAndShape.BorderRight = this.boundingBox.Size.width - this.maxLabelLength - systemLabelsRightMargin;
            for (let i: number = 0; i < staffLine.StaffLines.length; i++) {
                const lineEnd: PointF2D = new PointF2D(staffLine.PositionAndShape.Size.width, staffLine.StaffLines[i].End.y);
                staffLine.StaffLines[i].End = lineEnd;
            }
        }
    }
}
