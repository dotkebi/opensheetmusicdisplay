import { TextAlignment, TextAlignmentEnum } from "../../Common/Enums/TextAlignment";
import { Label } from "../Label";
import { ChordFrame } from "../VoiceData/ChordFrame";
import { BoundingBox } from "./BoundingBox";
import { EngravingRules } from "./EngravingRules";
import { GraphicalLabel } from "./GraphicalLabel";

/** The text of a chord symbol with its fretboard diagram ([[ChordFrame]]) under it. The label's borders include the
 *  diagram, so that the chord symbol is spaced and placed with it. */
export class GraphicalChordFrameLabel extends GraphicalLabel {
    /** The distance of two strings and of two frets, in units. */
    public static readonly Spacing: number = 1.0;
    public static readonly DotRadius: number = 0.3;
    /** The height of the number of the first fret, if it isn't 1. */
    public static readonly FretNumberHeight: number = 1.5;
    /** The room between the text and the diagram. */
    public static readonly TextGap: number = 0.2;
    /** The top left corner of the grid, from the label's position. */
    public GridLeft: number = 0;
    public GridTop: number = 0;

    public readonly Frame: ChordFrame;
    private frameRules: EngravingRules;

    constructor(label: Label, textHeight: number, alignment: TextAlignmentEnum, rules: EngravingRules, parent: BoundingBox,
                frame: ChordFrame) {
        super(label, textHeight, alignment, rules, parent);
        this.frameRules = rules;
        this.Frame = frame;
    }

    public get GridWidth(): number {
        return (this.Frame.Strings - 1) * GraphicalChordFrameLabel.Spacing;
    }
    public get GridHeight(): number {
        return this.Frame.Frets * GraphicalChordFrameLabel.Spacing;
    }
    private get hasText(): boolean {
        return this.Label.text.trim() !== "";
    }
    /** The room over the grid: for the crosses, or for the arc of a barre in the top space. */
    private get roomOverGrid(): number {
        if (this.Frame.MutedStrings.length > 0) {
            return 1.0;
        }
        return this.Frame.Barres.some(barre => barre.fret === this.Frame.FirstFret) ? 0.4 : 0;
    }
    private get fretNumberWidth(): number {
        return this.Frame.FirstFret > 1 ? 0.3 + `${this.Frame.FirstFret}`.length * GraphicalChordFrameLabel.FretNumberHeight * 0.55 : 0;
    }
    /** The height the diagram adds under the text. */
    public get FrameHeight(): number {
        return (this.hasText ? GraphicalChordFrameLabel.TextGap : 0) + this.roomOverGrid + this.GridHeight;
    }

    public setLabelPositionAndShapeBorders(): void {
        super.setLabelPositionAndShapeBorders();
        const box: BoundingBox = this.PositionAndShape;
        if (!this.hasText) {
            box.BorderTop = box.BorderBottom = box.BorderLeft = box.BorderRight = 0;
        }
        const textWidth: number = box.BorderRight - box.BorderLeft;
        const width: number = Math.max(textWidth, this.GridWidth + 2 * GraphicalChordFrameLabel.DotRadius + this.fretNumberWidth);
        // the text and the diagram are centered on each other
        for (const line of this.TextLines ?? []) {
            line.xOffset += (width - textWidth) / 2;
        }
        if (TextAlignment.IsCenterAligned(this.Label.textAlignment)) {
            box.BorderLeft = -width / 2;
        } else if (TextAlignment.IsRight(this.Label.textAlignment)) {
            box.BorderLeft = -width;
        } else {
            box.BorderLeft = 0;
        }
        box.BorderRight = box.BorderLeft + width;
        this.GridLeft = box.BorderLeft + (width - this.GridWidth - this.fretNumberWidth) / 2;
        box.BorderBottom += this.FrameHeight;
        this.GridTop = box.BorderBottom - this.GridHeight;
        const margin: number = this.Label.fontHeight * (this.frameRules.LabelMarginBorderFactor ?? 0.1);
        box.BorderMarginTop = box.BorderTop - margin;
        box.BorderMarginLeft = box.BorderLeft - margin;
        box.BorderMarginBottom = box.BorderBottom + margin;
        box.BorderMarginRight = box.BorderRight + margin;
    }
}
