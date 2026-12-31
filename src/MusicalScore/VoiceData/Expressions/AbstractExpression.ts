import { Fraction } from "../../../Common/DataObjects/Fraction";
import { SourceMeasure } from "../SourceMeasure";

export class AbstractExpression {
    protected placement: PlacementEnum;
    public parentMeasure: SourceMeasure; // could be undefined
    public ColorXML: string;
    /** Measure in which a dashed line (MusicXML <dashes>) after the expression's text ends, if it has one. */
    public DashesEndMeasure: SourceMeasure;
    /** Timestamp within DashesEndMeasure where the dashed line ends. */
    public DashesEndTimestamp: Fraction;
    /** The measure, and the timestamp in it, where the dashed line starts if that is after the text (Vieuxtemps, Elegie Op.30 viola
     *  m42: "Sul C" on the first beat, its dashes from the third; Schumann, Fuenf Stuecke im Volkston Op.102 I m49-50: "cresc.",
     *  its dashes from the next measure): the line is not drawn before it. Undefined: from the end of the text on. */
    public DashesStartMeasure: SourceMeasure;
    public DashesStartTimestamp: Fraction;
    /** Whether the dashed line starts in a measure after the text's ("cresc." at the end of a measure, its dashes from the next
     *  one). For playback, the line then doesn't end the change of a verbal dynamic, which goes on to the next dynamic. */
    public DashesStartInLaterMeasure: boolean;
    /** A <bracket> line after the text instead of <dashes> (e.g. "8" with a dashed bracket in a piano part, Nielsen, Clarinet
     *  Concerto Op.57 m265-284): its line-type "solid" or "dotted" (undefined: dashed) and the hooks of its line-end at the
     *  start and at the stop, "up" or "down" (undefined: none). */
    public DashesLineType: string;
    public DashesStartHook: string;
    public DashesEndHook: string;
    /** How much higher a <bracket> line's stop is than its start, in units (negative: lower), by the relative-y of both: the line is
     *  drawn sloped (Popper, Elfentanz Op.39, cello m111-112: relative-y -15 to -9). Undefined: level. Same as osmd-dart. */
    public DashesRise: number;
    /** The ends of a <bracket> line that starts and stops at one time, in units from the left edge of the note there, by the
     *  relative-x of both: a short bracket under one chord (Lalo, Cello Concerto I, piano m153: over the two voices' heads the
     *  hand plays together). Undefined: the line goes from its start to its stop in time. Same as osmd-dart. */
    public DashesOffsets: [number, number];
    /** A <bracket> without a word at its start (an editorial bracket over notes): only its line and hooks are drawn,
     *  from the time of the expression, which has no text (see ExpressionReader.addWordlessBracketExpression()). */
    public DashesWithoutText: boolean;
    /** The xml:lang of the expression's words, see Label.language. */
    public language: string;
    /** The vertical position the file gives the words or dynamic, in tenths of a staff space, up from the top line of the
     *  staff: MusicXML default-y plus relative-y. Undefined without a default-y (see ExpressionReader.readYPositionXml()). */
    public YPositionXml: number;

    constructor(placement: PlacementEnum) {
        this.placement = placement;
    }

    protected static isStringInStringList(stringList: Array<string>, inputString: string): boolean {
        for (let idx: number = 0, len: number = stringList.length; idx < len; ++idx) {
            const s: string = stringList[idx];
            if (inputString.toLowerCase() === s.toLowerCase().trim()) {
                return true;
            }
        }
        return false;
    }

    /** Placement of the expression */
    public get Placement(): PlacementEnum { return this.placement; }

    public static PlacementEnumFromString(placementString: string): PlacementEnum {
        switch (placementString.toLowerCase()) {
            case "above":
                return PlacementEnum.Above;
            case "below":
                return PlacementEnum.Below;
            case "aboveorbelow":
            case "abovebelow":
                return PlacementEnum.AboveOrBelow;
            case "left":
                return PlacementEnum.Left;
            case "right":
                return PlacementEnum.Right;
            case "auto":
            default:
                return PlacementEnum.NotYetDefined;
        }
    }
}

export enum PlacementEnum {
    Above = 0,
    Below = 1,
    Left = 2,
    Right = 3,
    NotYetDefined = 4,
    AboveOrBelow = 5, // for piano scores, above for right hand, below for left hand
}
