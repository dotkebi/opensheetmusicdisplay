import { AccidentalEnum } from "../../Common/DataObjects/Pitch";
import { PlacementEnum } from "./Expressions/AbstractExpression";

export class OrnamentContainer {

    constructor(ornament: OrnamentEnum) {
        this.ornament = ornament;
    }

    private ornament: OrnamentEnum;
    public placement: PlacementEnum = PlacementEnum.Above;
    private accidentalAbove: AccidentalEnum = AccidentalEnum.NONE;
    private accidentalBelow: AccidentalEnum = AccidentalEnum.NONE;
    /** The MusicXML value of the accidental mark above, e.g. "sharp-sharp", which AccidentalAbove doesn't tell apart
     *  from "double-sharp" (like Pitch.AccidentalXml for notes). */
    public AccidentalAboveXml: string;
    public accidentalAboveParentheses: boolean = false;
    public accidentalBelowParentheses: boolean = false;
    /** The MusicXML value of the accidental mark below, see AccidentalAboveXml. */
    public AccidentalBelowXml: string;
    /** The trill-step of a trill mark or mordent: the interval to the note it alternates with, for playback only (nothing is
     *  drawn for it). An accidental mark on the ornament goes first. Undefined without one, and for "unison". */
    public TrillStep: "half" | "whole";
    /** Printed marks in source order. The single accidental still controls playback. */
    public readonly UpperMarks: { accidental: AccidentalEnum, xml: string }[] = [];
    public readonly LowerMarks: { accidental: AccidentalEnum, xml: string }[] = [];
    /** The editorial enclosure of the ornament, from the <level parentheses="yes"> or <level bracket="yes"> that starts
     *  its <notations>: "(tr)" or "[tr]" (Vivaldi, Op. 44 No. 11 I m72; Dittersdorf, Double Bass Concerto in D, flutes m55).
     *  Undefined without one. */
    public LevelEnclosure: "parentheses" | "bracket";
    /** A second ornament sign written on the same note in the same <ornaments>, on this one's side of the note: the two
     *  are drawn as one compound sign, one over the other (C.P.E. Bach's trilled turn, a turn over a short trill:
     *  Concerto in A major Wq 172, keyboard II m32, as <turn relative-y="16"/><inverted-mordent relative-y="0"/>).
     *  Undefined without one. This ornament stays the note's ornament for everything else (playback, accidental
     *  marks). Only turns, mordents and trill marks that are not delayed are stacked. */
    public Stacked: OrnamentContainer;
    /** Whether Stacked is drawn between the note and this ornament (true) or beyond this ornament (false): by the two
     *  signs' relative-y or default-y where both have one and they differ, else in document order (the earlier one
     *  nearer the note). */
    public StackedInside: boolean = false;
    /** An ornament written on another note of the same chord with the other placement: a chord with a trill over its upper and
     *  one under its lower note (Vitali, Chaconne, violin m202). It is drawn on its own side, this one (above) stays the
     *  chord's ornament for everything else. Undefined without one. */
    public OtherSide: OrnamentContainer;

    public get GetOrnament(): OrnamentEnum {
        return this.ornament;
    }
    public get AccidentalAbove(): AccidentalEnum {
        return this.accidentalAbove;
    }
    public set AccidentalAbove(value: AccidentalEnum) {
        this.accidentalAbove = value;
    }
    public get AccidentalBelow(): AccidentalEnum {
        return this.accidentalBelow;
    }
    public set AccidentalBelow(value: AccidentalEnum) {
        this.accidentalBelow = value;
    }

}

export enum OrnamentEnum {
    Trill,
    Turn,
    InvertedTurn,
    DelayedTurn,
    DelayedInvertedTurn,
    Mordent,
    InvertedMordent,
    // the following ornaments are not yet supported by MusicXML (3.1).
    // there is a "other-ornament"-node, but most programs probably don't export as such, e.g. Musescore
    // see musicXML manuals -> Ornaments
    /*
    UpPrall,
    DownPrall,
    PrallUp,
    PrallDown,
    UpMordent,
    DownMordent,
    LinePrall,
    PrallPrall
    */
}
