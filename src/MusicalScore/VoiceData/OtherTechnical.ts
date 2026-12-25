import { PlacementEnum } from "./Expressions/AbstractExpression";

/** The hand a keyboard hand bracket assigns its note to. */
export enum KeyboardHand {
    Left = "left",
    Right = "right",
}

/**
 * A MusicXML `<technical><other-technical>` of a note: a technical indication without its own MusicXML element,
 * named by its SMuFL glyph (`smufl` attribute) and/or given as text.
 * The keyboard hand brackets (SMuFL keyboardPlayWithLH, keyboardPlayWithRH, GraphicalKeyboardHandBracket) and the
 * thumb position (stringsThumbPosition, VexFlowThumbPositionGlyph) are drawn as their signs, one given as text (IsText:
 * a string or position like "II", "A", "2ª", a "+") as that text, outside the note's fingerings. One with only a SMuFL
 * name that isn't one of these is kept in the model, so it isn't lost, but not drawn.
 */
export class OtherTechnical {
    constructor(smufl: string, text: string, placement: PlacementEnum) {
        this.Smufl = smufl;
        this.Text = text;
        this.Placement = placement;
    }

    /** SMuFL glyph name from the `smufl` attribute, undefined if there is none. */
    public Smufl: string;
    /** Text content of the element, "" if there is none. */
    public Text: string;
    public Placement: PlacementEnum;
    /** For a thumb position, harmonic or bow sign: how many of its note's fingerings are above it (its place among them from the top
     *  down, as in the XML; the signs themselves are in that order in Note.OtherTechnicals). Undefined: not known, the sign is
     *  outside them. */
    public FingeringsAbove: number;

    /** The SMuFL name of the thumb position sign: a <thumb-position/> is read as this other-technical, and drawn. */
    public static readonly ThumbPosition: string = "stringsThumbPosition";
    /** The SMuFL name of the harmonic sign: the visible <harmonic/> or <open-string/> of a note with fingerings or a thumb sign
     *  is kept as this other-technical too, for its place among them (VexFlowHarmonicGlyph). It stays an articulation of the
     *  voice entry. */
    public static readonly Harmonic: string = "stringsHarmonic";

    /** The SMuFL names of the bow signs: a visible <down-bow/> or <up-bow/> is kept as this other-technical too, for its place
     *  among the fingerings, thumb and harmonic signs (VexFlowBowGlyph). It stays an articulation of the voice entry. */
    public static readonly DownBow: string = "stringsDownBow";
    public static readonly UpBow: string = "stringsUpBow";

    /** Whether this is a bow sign. */
    public get IsBow(): boolean {
        return this.Smufl === OtherTechnical.DownBow || this.Smufl === OtherTechnical.UpBow;
    }

    /** Whether this is the harmonic sign. */
    public get IsHarmonic(): boolean {
        return this.Smufl === OtherTechnical.Harmonic;
    }

    /** Whether this is the thumb position sign. */
    public get IsThumbPosition(): boolean {
        return this.Smufl === OtherTechnical.ThumbPosition;
    }

    /** Whether this is drawn as its text: it has one, and isn't one of the signs drawn as a glyph or bracket. */
    public get IsText(): boolean {
        return this.Text !== "" && !this.IsThumbPosition && !((this.IsHarmonic || this.IsBow) && this.FingeringsAbove !== undefined) &&
            this.KeyboardHand === undefined;
    }

    /** The hand of a keyboard hand bracket, undefined for other indications.
     *  The end glyphs (keyboardPlayWithLHEnd, keyboardPlayWithRHEnd) end a bracket spanning several notes, which isn't drawn. */
    public get KeyboardHand(): KeyboardHand {
        switch (this.Smufl) {
            case "keyboardPlayWithLH":
                return KeyboardHand.Left;
            case "keyboardPlayWithRH":
                return KeyboardHand.Right;
            default:
                return undefined;
        }
    }
}
