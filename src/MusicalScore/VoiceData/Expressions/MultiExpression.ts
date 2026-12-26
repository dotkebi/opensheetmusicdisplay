import {SourceMeasure} from "../SourceMeasure";
import {Fraction} from "../../../Common/DataObjects/Fraction";
import {InstantaneousDynamicExpression} from "./InstantaneousDynamicExpression";
import {ContinuousDynamicExpression} from "./ContinuousExpressions/ContinuousDynamicExpression";
import {OctaveShift} from "./ContinuousExpressions/OctaveShift";
import {MoodExpression} from "./MoodExpression";
import {UnknownExpression} from "./UnknownExpression";
import {AbstractExpression} from "./AbstractExpression";
import {PlacementEnum} from "./AbstractExpression";
import { FontStyles } from "../../../Common/Enums/FontStyles";
import { Pedal } from "./ContinuousExpressions/Pedal";
import { WavyLine } from "./ContinuousExpressions/WavyLine";

export class MultiExpression {

    constructor(sourceMeasure: SourceMeasure, timestamp: Fraction) {
        this.sourceMeasure = sourceMeasure;
        this.timestamp = timestamp;
    }

    private sourceMeasure: SourceMeasure;
    private staffNumber: number;
    private timestamp: Fraction;
    /** Explicit MusicXML sound-dynamics timing, independent of the printed position. */
    public PlaybackTimestamp: Fraction;
    // The wedge stop's <offset> is kept on the wedge (ContinuousDynamicExpression.EndOffsetFraction), not here:
    //   a stop shares its MultiExpression with the next wedge's start and other stops at the same time.
    /** The 'number="x"' given in XML, e.g. of a wedge, used to identify similar expressions. */
    public numberXml: number;
    private instantaneousDynamic: InstantaneousDynamicExpression;
    private endingContinuousDynamic: ContinuousDynamicExpression;
    private startingContinuousDynamic: ContinuousDynamicExpression;
    private unknownList: UnknownExpression[] = [];
    private moodList: MoodExpression[] = [];
    private expressions: MultiExpressionEntry[] = [];
    private combinedExpressionsText: string;
    private octaveShiftStart: OctaveShift;
    private octaveShiftEnd: OctaveShift;
    public PedalStart: Pedal;
    public PedalEnd: Pedal;
    public WavyLineStart: WavyLine;
    public WavyLineEnd: WavyLine;

    public get SourceMeasureParent(): SourceMeasure {
        return this.sourceMeasure;
    }
    public set SourceMeasureParent(value: SourceMeasure) {
        this.sourceMeasure = value;
    }
    public get StaffNumber(): number {
        return this.staffNumber;
    }
    public set StaffNumber(value: number) {
        this.staffNumber = value;
    }
    public get Timestamp(): Fraction {
        return this.timestamp;
    }
    public set Timestamp(value: Fraction) {
        this.timestamp = value;
    }
    public get AbsoluteTimestamp(): Fraction {
        return Fraction.plus(this.timestamp, this.sourceMeasure.AbsoluteTimestamp);
    }
    public get AbsolutePlaybackTimestamp(): Fraction {
        return Fraction.plus(this.PlaybackTimestamp ?? this.timestamp, this.sourceMeasure.AbsoluteTimestamp);
    }
    public get InstantaneousDynamic(): InstantaneousDynamicExpression {
        return this.instantaneousDynamic;
    }
    public set InstantaneousDynamic(value: InstantaneousDynamicExpression) {
        this.instantaneousDynamic = value;
    }
    /** The same dynamic as InstantaneousDynamic printed on the other side of the staff, e.g. an "f" over and under a staff with
     *  two voices. Drawn only: one dynamic sounds. Not in EntriesList. Same as osmd-dart. */
    public OtherSideDynamic: InstantaneousDynamicExpression;
    /** A dynamic that changes only the playback level: the <sound dynamics> of a direction of words only, e.g. "più f"
     *  (see InstantaneousDynamicExpression.PlaybackOnly). Not drawn, not laid out, not in EntriesList. Playback reads it
     *  where it reads InstantaneousDynamic (PlaybackLevelDynamic). Same as osmd-dart. */
    public PlaybackDynamic: InstantaneousDynamicExpression;
    /** The dynamic playback reads here: the printed one, else PlaybackDynamic. */
    public get PlaybackLevelDynamic(): InstantaneousDynamicExpression {
        return this.instantaneousDynamic ?? this.PlaybackDynamic;
    }
    public get EndingContinuousDynamic(): ContinuousDynamicExpression {
        return this.endingContinuousDynamic;
    }
    public set EndingContinuousDynamic(value: ContinuousDynamicExpression) {
        this.endingContinuousDynamic = value;
    }
    public get StartingContinuousDynamic(): ContinuousDynamicExpression {
        return this.startingContinuousDynamic;
    }
    public set StartingContinuousDynamic(value: ContinuousDynamicExpression) {
        this.startingContinuousDynamic = value;
    }
    public get MoodList():  MoodExpression[] {
        return this.moodList;
    }
    public get UnknownList():  UnknownExpression[] {
        return this.unknownList;
    }
    public get EntriesList():  MultiExpressionEntry[] {
        return this.expressions;
    }
    public get OctaveShiftStart(): OctaveShift {
        return this.octaveShiftStart;
    }
    public set OctaveShiftStart(value: OctaveShift) {
        this.octaveShiftStart = value;
    }
    public get OctaveShiftEnd(): OctaveShift {
        return this.octaveShiftEnd;
    }
    public set OctaveShiftEnd(value: OctaveShift) {
        this.octaveShiftEnd = value;
    }
    public get CombinedExpressionsText(): string {
        return this.combinedExpressionsText;
    }
    public set CombinedExpressionsText(value: string) {
        this.combinedExpressionsText = value;
    }
    public getPlacementOfFirstEntry(): PlacementEnum {
        return MultiExpression.getPlacementOfEntry(this.expressions[0]);
    }

    /** The placement of an entry's expression (Above if it has none or there is no entry). */
    public static getPlacementOfEntry(entry: MultiExpressionEntry): PlacementEnum {
        let placement: PlacementEnum = PlacementEnum.Above;
        if (entry) {
            if (entry.expression instanceof InstantaneousDynamicExpression) {
                placement = (<InstantaneousDynamicExpression>(entry.expression)).Placement;
            } else if (entry.expression instanceof ContinuousDynamicExpression) {
                placement = (<ContinuousDynamicExpression>(entry.expression)).Placement;
            } else if (entry.expression instanceof MoodExpression) {
                placement = (<MoodExpression>(entry.expression)).Placement;
            } else if (entry.expression instanceof UnknownExpression) {
                placement = (<UnknownExpression>(entry.expression)).Placement;
            }
        }
        return placement;
    }

    public getFontstyleOfFirstEntry(): FontStyles {
        return MultiExpression.getFontstyleOfEntry(this.expressions[0]);
    }

    /** The font style an entry's expression is drawn with (Regular if there is no entry). */
    public static getFontstyleOfEntry(entry: MultiExpressionEntry): FontStyles {
       let fontStyle: FontStyles = FontStyles.Regular;
       if (entry) {
           if (entry.expression instanceof ContinuousDynamicExpression) {
            fontStyle = FontStyles.Italic;
           } else if (entry.expression instanceof MoodExpression) {
            // (font-style="normal" is upright: Glazunov, Chant du Ménestrel Op. 71 m57 "agitato")
            fontStyle = !entry.expression.uprightXml ? FontStyles.Italic :
                entry.expression.fontStyle === FontStyles.Bold ? FontStyles.Bold : FontStyles.Regular;
           } else if (entry.expression instanceof UnknownExpression) {
            const unknownExpression: UnknownExpression = (entry.expression as UnknownExpression);
            fontStyle = unknownExpression.fontStyle ?? FontStyles.Regular;
           }
       }
       return fontStyle;
    }

    /**
     * The entries that are drawn as one words label each. Words of a staff at the same time share a MultiExpression;
     * if its mood and unknown (words) expressions have different placements, e.g. "Majeur" above and "(fort)" below,
     * there is one group per placement, in the order the placements first occur among the words. The other entries
     * (e.g. dynamics) join the group of the first words. Otherwise there is one group with all entries.
     */
    public getEntryGroupsByPlacement(): MultiExpressionEntry[][] {
        const wordsPlacements: PlacementEnum[] = [];
        for (const entry of this.expressions) {
            if (MultiExpression.isWordsEntry(entry)) {
                const placement: PlacementEnum = MultiExpression.getPlacementOfEntry(entry);
                if (!wordsPlacements.includes(placement)) {
                    wordsPlacements.push(placement);
                }
            }
        }
        if (wordsPlacements.length < 2) {
            return [this.expressions];
        }
        const groups: MultiExpressionEntry[][] = wordsPlacements.map((): MultiExpressionEntry[] => []);
        for (const entry of this.expressions) {
            groups[MultiExpression.isWordsEntry(entry) ? wordsPlacements.indexOf(MultiExpression.getPlacementOfEntry(entry)) : 0].push(entry);
        }
        return groups;
    }

    /** Whether an entry's expression is printed text: words (a mood or unknown expression) or a verbal dynamic ("cresc.",
     *  "dim."), not a dynamic sign or a wedge. The words of one side at one time are one label (see getEntryGroupsByPlacement());
     *  a verbal dynamic below went with words above (Bowen, Viola Sonata Op. 22 III m277: "allarg." above, "cresc." below;
     *  Saint-Saëns, Violin Concerto No. 3 m731: ":" above, "cresc." below). */
    public static isWordsEntry(entry: MultiExpressionEntry): boolean {
        const expression: AbstractExpression = entry.expression;
        return expression instanceof MoodExpression || expression instanceof UnknownExpression ||
            (expression instanceof ContinuousDynamicExpression && expression.Label?.length > 0);
    }

    /** Whether an entry's expression is words (a mood or unknown expression). */
    public static isMoodOrUnknownEntry(entry: MultiExpressionEntry): boolean {
        return entry.expression instanceof MoodExpression || entry.expression instanceof UnknownExpression;
    }

    /** Whether the words at this time stand in for the starting continuous dynamic, which is then not drawn by itself: a verbal
     *  dynamic ("cresc.") joins the words label of its side (Nielsen, Clarinet Concerto m399: "dim. poco rall."); a wedge
     *  with words at its time was left to them before and still is. */
    public wordsCarryStartingContinuousDynamic(): boolean {
        const dynamic: ContinuousDynamicExpression = this.startingContinuousDynamic;
        if (!dynamic) {
            return false;
        }
        if (!(dynamic.Label?.length > 0)) {
            return this.unknownList.length > 0;
        }
        return this.expressions.some((entry: MultiExpressionEntry) =>
            MultiExpression.isMoodOrUnknownEntry(entry) && MultiExpression.getPlacementOfEntry(entry) === dynamic.Placement);
    }

    public getColorXMLOfFirstEntry(): string {
        let colorXML: string;
        if (this.expressions.length >= 1) {
            colorXML = this.expressions[0].expression.ColorXML;
        }
        return colorXML;
     }
    //public getFirstEntry(staffLine: StaffLine, graphLabel: GraphicalLabel): AbstractGraphicalExpression {
    //    let indexOfFirstNotInstDynExpr: number = 0;
    //    if (this.expressions[0].expression instanceof InstantaneousDynamicExpression)
    //        indexOfFirstNotInstDynExpr = 1;
    //    if (this.expressions.length > 0) {
    //        if (this.expressions[indexOfFirstNotInstDynExpr].expression instanceof ContinuousDynamicExpression)
    //            return new GraphicalContinuousDynamicExpression(
    // <ContinuousDynamicExpression>(this.expressions[indexOfFirstNotInstDynExpr].expression), graphLabel);
    //        else if (this.expressions[indexOfFirstNotInstDynExpr].expression instanceof MoodExpression)
    //            return new GraphicalMoodExpression(<MoodExpression>(this.expressions[indexOfFirstNotInstDynExpr].expression), graphLabel);
    //        else if (this.expressions[indexOfFirstNotInstDynExpr].expression instanceof UnknownExpression)
    //            return new GraphicalUnknownExpression(<UnknownExpression>(this.expressions[indexOfFirstNotInstDynExpr].expression), graphLabel);
    //        else return undefined;
    //    }
    //    else return undefined;
    //}
    public addExpression(abstractExpression: AbstractExpression, prefix: string): void {
        if (abstractExpression instanceof InstantaneousDynamicExpression) {
            if (this.instantaneousDynamic) {
                this.removeExpressionFromEntryList(this.InstantaneousDynamic);
            }
            this.instantaneousDynamic = <InstantaneousDynamicExpression>abstractExpression;
            this.instantaneousDynamic.ParentMultiExpression = this;
        } else if (abstractExpression instanceof ContinuousDynamicExpression) {
            this.startingContinuousDynamic = <ContinuousDynamicExpression>abstractExpression;
        } else if (abstractExpression instanceof MoodExpression) {
            this.moodList.push(<MoodExpression>abstractExpression);
        } else if (abstractExpression instanceof UnknownExpression) {
            this.unknownList.push(<UnknownExpression>abstractExpression);
        }
        this.addExpressionToEntryList(abstractExpression, prefix);
    }
    public CompareTo(other: MultiExpression): number {
        if (this.Timestamp.RealValue > other.Timestamp.RealValue) {
            return 1;
        }
        if (this.Timestamp.RealValue < other.Timestamp.RealValue) {
            return -1;
        } else {
            return 0;
        }
    }
    private addExpressionToEntryList(expression: AbstractExpression, prefix: string): void {
        const multiExpressionEntry: MultiExpressionEntry = new MultiExpressionEntry();
        multiExpressionEntry.prefix = prefix;
        multiExpressionEntry.expression = expression;
        if (expression instanceof ContinuousDynamicExpression) {
            multiExpressionEntry.label = (<ContinuousDynamicExpression>(expression)).Label;
        } else if (expression instanceof MoodExpression) {
            multiExpressionEntry.label = (<MoodExpression>(expression)).Label;
        } else if (expression instanceof UnknownExpression) {
            multiExpressionEntry.label = (<UnknownExpression>(expression)).Label;
        } else {
            multiExpressionEntry.label = "";
        }
        this.expressions.push(multiExpressionEntry);
    }
    private removeExpressionFromEntryList(expression: AbstractExpression): void {
        for (let idx: number = 0, len: number = this.expressions.length; idx < len; ++idx) {
            const entry: MultiExpressionEntry = this.expressions[idx];
            if (entry.expression === expression) {
                this.expressions.splice(idx, 1);
                break;
            }
        }
    }

}

export class MultiExpressionEntry {
    public prefix: string;
    public expression: AbstractExpression;
    public label: string;
}
