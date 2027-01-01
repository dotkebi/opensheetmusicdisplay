import {Staff} from "../VoiceData/Staff";
import {BoundingBox} from "./BoundingBox";
import {Instrument} from "../Instrument";
import {GraphicalLine} from "./GraphicalLine";
import {GraphicalExpressionDashes} from "./GraphicalExpressionDashes";
import {GraphicalStaffEntry} from "./GraphicalStaffEntry";
import {GraphicalObject} from "./GraphicalObject";
import {GraphicalMeasure} from "./GraphicalMeasure";
import {MusicSystem} from "./MusicSystem";
import {StaffLineActivitySymbol} from "./StaffLineActivitySymbol";
import {PointF2D} from "../../Common/DataObjects/PointF2D";
import {GraphicalLabel} from "./GraphicalLabel";
import { SkyBottomLineCalculator } from "./SkyBottomLineCalculator";
import { GraphicalOctaveShift } from "./GraphicalOctaveShift";
import { GraphicalSlur } from "./GraphicalSlur";
import { AbstractGraphicalExpression } from "./AbstractGraphicalExpression";
import { GraphicalPedal } from "./GraphicalPedal";
import { GraphicalGlissando } from "./GraphicalGlissando";
import { GraphicalWavyLine } from "./GraphicalWavyLine";
import { Fraction } from "../../Common/DataObjects/Fraction";
import { SourceMeasure } from "../VoiceData/SourceMeasure";
import { GraphicalKeyboardHandBracket } from "./GraphicalKeyboardHandBracket";

/**
 * A StaffLine contains the [[Measure]]s in one line of the music sheet
 * (one instrument, one line, until a line break)
 */
export abstract class StaffLine extends GraphicalObject {
    protected measures: GraphicalMeasure[] = [];
    protected staffLines: GraphicalLine[] = new Array(5);
    protected parentMusicSystem: MusicSystem;
    protected parentStaff: Staff;
    protected octaveShifts: GraphicalOctaveShift[] = [];
    protected skyBottomLine: SkyBottomLineCalculator;
    protected lyricLines: GraphicalLine[] = [];
    protected lyricsDashes: GraphicalLabel[] = [];
    /** Verse numbers ("1.", "2.", …) at the left of the first syllable of each verse; drawn with the lyrics, kept apart from the dashes. */
    protected lyricVerseNumberLabels: GraphicalLabel[] = [];
    protected abstractExpressions: AbstractGraphicalExpression[] = [];
    /** Dashed lines after text expressions (MusicXML <dashes>) on this staffline. */
    public ExpressionDashes: GraphicalExpressionDashes[] = [];
    /**
     * The MusicXML hides the staff in all measures of the system: the staffline was taken out of its system and isn't drawn
     * (see SourceMeasure.HiddenStaffIndices, MusicSystem.removeHiddenStaffLine()).
     */
    public hiddenInSystem: boolean = false;
    /**
     * When the music of the staff begins in the staffline's first measure, if that is where the MusicXML shows the staff again
     * (SourceMeasure.HiddenStaffIndices) and nothing is printed in it before: an ossia from the middle of a measure. Its lines
     * begin there, as printed, with the clef, and the brace and the line left of the system leave it out (Chopin, Introduction
     * et Polonaise brillante Op.3, Polonaise m49, m136, piano: an empty staff of five eighths before the "Ossia"). Else
     * undefined. Same as osmd-dart.
     */
    public get lateStart(): Fraction {
        const measure: GraphicalMeasure = this.measures[0];
        const sourceMeasure: SourceMeasure = measure?.parentSourceMeasure;
        const staffIndex: number = this.parentStaff.idInMusicSheet;
        const before: SourceMeasure = sourceMeasure?.measureListIndex > 0 ?
            this.parentStaff.ParentInstrument.GetMusicSheet.SourceMeasures[sourceMeasure.measureListIndex - 1] : undefined;
        if (!before?.isHiddenStaffEmpty(staffIndex) || sourceMeasure.isStaffHidden(staffIndex)) {
            return undefined;
        }
        const first: GraphicalStaffEntry = measure.staffEntries.find(entry =>
            entry.graphicalVoiceEntries.some(gve => gve.notes.some(note => note.sourceNote.PrintObject)));
        return first?.relInMeasureTimestamp.RealValue > 0 ? first.relInMeasureTimestamp : undefined;
    }

    /** The bottom line of the staff line over this one, without its lyrics, over the lyrics above this one (placement="above"),
     *  relative to that staff line. Undefined without lyrics above, see LyricRows.raiseLyricsAbove(). */
    public BottomLineOverLyricsAbove: number;
    /** The staff height in units */
    private staffHeight: number;
    private topLineOffset: number;
    private bottomLineOffset: number;

    // For displaying Slurs
    protected graphicalSlurs: GraphicalSlur[] = [];
    protected graphicalGlissandi: GraphicalGlissando[] = [];

    constructor(parentSystem: MusicSystem, parentStaff: Staff) {
        super();
        this.parentMusicSystem = parentSystem;
        this.parentStaff = parentStaff;
        this.boundingBox = new BoundingBox(this, parentSystem.PositionAndShape);
        this.skyBottomLine = new SkyBottomLineCalculator(this);
        this.staffHeight = this.parentMusicSystem.rules.StaffHeight;
        this.topLineOffset = 0;
        this.bottomLineOffset = 4;

        this.calculateStaffLineOffsets();
    }

    /**
     * If the musicXML sets different numbers of stafflines, we need to have different offsets
     * to accomodate this - primarily for the sky and bottom lines and cursor.
     */
    private calculateStaffLineOffsets(): void {
        if (this.ParentStaff.isTab) {
            switch (this.ParentStaff.StafflineCount) {
                case 5:
                    this.staffHeight = this.bottomLineOffset =
                        this.ParentStaff.ParentInstrument.GetMusicSheet.Rules.TabStaffInterlineHeight * 6;
                    break;
                default:
                    this.staffHeight = this.bottomLineOffset =
                        this.ParentStaff.ParentInstrument.GetMusicSheet.Rules.TabStaffInterlineHeight * this.ParentStaff.StafflineCount;
                    break;
            }
        } else {
            // offsets from the top line of a five-line staff, see VexFlowMeasure.setLineNumber(): 2-4 lines end at G4 (3)
            switch (this.ParentStaff.StafflineCount) {
                case 4:
                    this.bottomLineOffset = 3;
                    break;
                case 3:
                    this.topLineOffset = 1;
                    this.bottomLineOffset = 3;
                    break;
                case 2:
                    this.topLineOffset = 2;
                    this.bottomLineOffset = 3;
                    break;
                case 1:
                    this.topLineOffset = 2;
                    this.bottomLineOffset = 2;
                    break;
                default:
                    break;
            }
        }
    }

    public get Measures(): GraphicalMeasure[] {
        return this.measures;
    }

    public set Measures(value: GraphicalMeasure[]) {
        this.measures = value;
    }

    public get StaffLines(): GraphicalLine[] {
        return this.staffLines;
    }

    public set StaffLines(value: GraphicalLine[]) {
        this.staffLines = value;
    }

    public get NextStaffLine(): StaffLine {
        const idxInParent: number = this.parentMusicSystem.StaffLines.indexOf(this);
        return idxInParent !== this.parentMusicSystem.StaffLines.length ? this.parentMusicSystem.StaffLines[idxInParent + 1] : undefined;
    }

    public get LyricLines(): GraphicalLine[] {
        return this.lyricLines;
    }

    public get AbstractExpressions(): AbstractGraphicalExpression[] {
        return this.abstractExpressions;
    }

    public set AbstractExpressions(value: AbstractGraphicalExpression[]) {
        this.abstractExpressions = value;
    }

    public set LyricLines(value: GraphicalLine[]) {
        this.lyricLines = value;
    }

    public get LyricsDashes(): GraphicalLabel[] {
        return this.lyricsDashes;
    }

    public set LyricsDashes(value: GraphicalLabel[]) {
        this.lyricsDashes = value;
    }

    public get LyricVerseNumberLabels(): GraphicalLabel[] {
        return this.lyricVerseNumberLabels;
    }

    public set LyricVerseNumberLabels(value: GraphicalLabel[]) {
        this.lyricVerseNumberLabels = value;
    }

    public get ParentMusicSystem(): MusicSystem {
        return this.parentMusicSystem;
    }

    public set ParentMusicSystem(value: MusicSystem) {
        this.parentMusicSystem = value;
    }

    public get ParentStaff(): Staff {
        return this.parentStaff;
    }

    public set ParentStaff(value: Staff) {
        this.parentStaff = value;
    }

    public get SkyBottomLineCalculator(): SkyBottomLineCalculator {
        return this.skyBottomLine;
    }

    public get SkyLine(): number[] {
        return this.skyBottomLine.SkyLine;
    }

    public get BottomLine(): number[] {
        return this.skyBottomLine.BottomLine;
    }

    /** The sky and bottom line of the notes, before the expressions (dynamics, words, pedals) were placed: saved by
     *  MusicSheetCalculator.saveSkyBottomLinesBeforeExpressions() for the curves between staves calculated after the
     *  layout (CrossStaffCurve), which go over (under) the notes, not the expressions. */
    public NotesSkyLine: number[];
    public NotesBottomLine: number[];
    /** The sky line before the slurs were calculated (VexFlowMusicSheetCalculator.calculateSlurs()): what is drawn at a
     *  note (its articulations) without the slurs already placed there, for GraphicalSlur.calculateStartAndEnd(). */
    public SkyLineBeforeSlurs: number[];
    public BottomLineBeforeSlurs: number[];

    public get OctaveShifts(): GraphicalOctaveShift[] {
        return this.octaveShifts;
    }

    public set OctaveShifts(value: GraphicalOctaveShift[]) {
        this.octaveShifts = value;
    }

    public Pedals: GraphicalPedal[] = [];
    public WavyLines: GraphicalWavyLine[] = [];
    /** Keyboard hand brackets of the notes of this staffline (MusicSheetCalculator.calculateKeyboardHandBrackets()). */
    public KeyboardHandBrackets: GraphicalKeyboardHandBracket[] = [];

    public get StaffHeight(): number {
        return this.staffHeight;
    }

    public get TopLineOffset(): number {
        return this.topLineOffset;
    }
    public get BottomLineOffset(): number {
        return this.bottomLineOffset;
    }

    // get all Graphical Slurs of a staffline
    public get GraphicalSlurs(): GraphicalSlur[] {
        return this.graphicalSlurs;
    }

    public get GraphicalGlissandi(): GraphicalGlissando[] {
        return this.graphicalGlissandi;
    }

    /**
     * Add a given Graphical Slur to the staffline
     * @param gSlur
     */
    public addSlurToStaffline(gSlur: GraphicalSlur): void {
        this.graphicalSlurs.push(gSlur);
    }

    public addGlissandoToStaffline(gGlissando: GraphicalGlissando): void {
        this.graphicalGlissandi.push(gGlissando);
        gGlissando.StaffLine = this;
    }

    public addActivitySymbolClickArea(): void {
        const activitySymbol: StaffLineActivitySymbol = new StaffLineActivitySymbol(this);
        const staffLinePsi: BoundingBox = this.PositionAndShape;
        activitySymbol.PositionAndShape.RelativePosition =
            new PointF2D(staffLinePsi.RelativePosition.x + staffLinePsi.BorderRight + 0.5, staffLinePsi.RelativePosition.y + 0.5);
        activitySymbol.PositionAndShape.Parent = this.parentMusicSystem.PositionAndShape;
    }

    /**
     * True iff [[StaffLine]] belongs to an [[Instrument]] with more than one [[Staff]].
     * @returns {boolean}
     */
    public isPartOfMultiStaffInstrument(): boolean {
        const instrument: Instrument = this.parentStaff.ParentInstrument;
        if (instrument.Staves.length > 1) {
            return true;
        }
        return false;
    }

    /**
     * Find the [[GraphicalStaffEntry]] closest to the given xPosition.
     * @param xPosition
     * @returns {GraphicalStaffEntry}
     */
    public findClosestStaffEntry(xPosition: number): GraphicalStaffEntry {
        let closestStaffentry: GraphicalStaffEntry = undefined;
        for (let idx: number = 0, len: number = this.Measures.length; idx < len; ++idx) {
            const graphicalMeasure: GraphicalMeasure = this.Measures[idx];
            for (let idx2: number = 0, len2: number = graphicalMeasure.staffEntries.length; idx2 < len2; ++idx2) {
                const graphicalStaffEntry: GraphicalStaffEntry = graphicalMeasure.staffEntries[idx2];
                if (
                    Math.abs(graphicalStaffEntry.PositionAndShape.RelativePosition.x - xPosition + graphicalMeasure.PositionAndShape.RelativePosition.x) < 5.0
                ) {
                    closestStaffentry = graphicalStaffEntry;
                }
            }
        }
        return closestStaffentry;
    }
}
