import Vex from "vexflow";
import VF = Vex.Flow;

/**
 * Parentheses around one notehead of a StaveNote, for MusicXML <notehead parentheses="yes">
 * (an editorial or optional note, e.g. Bellini, Il fervido desiderio m.10).
 * VexFlow 1.2.93 has no Parenthesis modifier (VexFlow 4 added one), so this draws the glyphs
 * VexFlow uses around cautionary accidentals, left and right of the notehead at the modifier's index.
 * Horizontal space is reserved in ModifierContext.preFormat() through the VexFlowPatch hook
 * ModifierContext.PREFORMAT_CUSTOM, after accidentals and dots, so the parentheses enclose them.
 */
export class VexFlowNoteheadParenthesis extends (VF.Modifier as any) {
    /** A getter like VF.Modifier.CATEGORY: assigning a static property over the base class getter throws. */
    public static get CATEGORY(): string {
        return "osmdnoteheadparenthesis";
    }
    /** Horizontal padding between the glyph and the notehead or its other modifiers, in px. */
    public static Padding: number = 1;
    /** Same as VF.Accidental.render_options.font_scale, so the parentheses match cautionary accidentals. */
    private static readonly FontScale: number = 38;

    /** One of a pair around two neighbouring heads of a chord (a second) that has other notes: the left one stands at the lower,
     *  left head, inside the chord's accidentals, the right one at the displaced head, half way between the two in height. A pair
     *  each lay on the displaced head (Romberg, Stouthearted Men m41: D flat 4 and E flat 4 under G4). As osmd-dart. */
    public aroundSecond: boolean = false;

    /** Called by the patched ModifierContext.preFormat() with all parentheses of one note. */
    public static format(parentheses: VexFlowNoteheadParenthesis[], state: any, context?: any): boolean {
        if (!parentheses || parentheses.length === 0) {
            return false;
        }
        let leftWidth: number = 0;
        let rightWidth: number = 0;
        for (const parenthesis of parentheses) {
            const width: number = parenthesis.getWidth() + VexFlowNoteheadParenthesis.Padding;
            if (parenthesis.aroundSecond) {
                if (parenthesis.getPosition() === VF.Modifier.Position.LEFT) {
                    parenthesis.setXShift(parenthesis.note.getExtraLeftPx() + VexFlowNoteheadParenthesis.Padding);
                    // (already formatted: they make room for it)
                    for (const accidental of context?.getModifiers("accidentals") ?? []) {
                        if (accidental.note === parenthesis.note) {
                            accidental.x_shift -= width;
                        }
                    }
                    leftWidth = Math.max(leftWidth, width);
                } else {
                    const head: number = parenthesis.note.getExtraRightPx();
                    parenthesis.setXShift(head + VexFlowNoteheadParenthesis.Padding);
                    rightWidth = Math.max(rightWidth, head + width - state.right_shift);
                }
                continue;
            }
            if (parenthesis.getPosition() === VF.Modifier.Position.LEFT) {
                parenthesis.setXShift(state.left_shift + VexFlowNoteheadParenthesis.Padding); // setXShift shifts left for LEFT
                leftWidth = Math.max(leftWidth, width);
            } else {
                parenthesis.setXShift(state.right_shift + VexFlowNoteheadParenthesis.Padding);
                rightWidth = Math.max(rightWidth, width);
            }
        }
        state.left_shift += leftWidth;
        state.right_shift += rightWidth;
        return true;
    }

    private glyph: any;

    constructor(position: number) {
        super();
        this.position = position;
        const left: boolean = position === VF.Modifier.Position.LEFT;
        this.glyph = new VF.Glyph((VF as any).accidentalCodes(left ? "{" : "}").code, VexFlowNoteheadParenthesis.FontScale);
        // left parenthesis: the render x is its right edge (like VF.Accidental's parentheses). right: its left edge.
        this.glyph.setOriginX(left ? 1.0 : 0.0);
        this.setWidth(this.glyph.getMetrics().width);
    }

    public getCategory(): string {
        return VexFlowNoteheadParenthesis.CATEGORY;
    }

    public draw(): void {
        this.checkContext();
        if (!this.note || this.index === null || this.index === undefined) {
            throw new Vex.RERR("NoAttachedNote", "Can't draw notehead parenthesis without a note and index.");
        }
        const start: {x: number, y: number} = this.note.getModifierStartXY(this.position, this.index);
        this.glyph.render(this.context, start.x + this.x_shift, start.y + this.y_shift);
        this.setRendered();
    }
}

/**
 * One tall parenthesis on a side of a whole chord, for a chord with <notehead parentheses="yes"> on each of its notes: the print
 * puts a chord in one pair, not each note in its own, and those of neighbouring notes lay on each other and on the noteheads
 * displaced by a second (Sullivan, Take a Pair of Sparkling Eyes, piano m4-19, m29-55). From half a space beyond the outer
 * noteheads' edges, outside the accidentals, dots and displaced noteheads. Added at any index of the note. Same as osmd-dart.
 */
export class VexFlowChordParenthesis extends VexFlowNoteheadParenthesis {
    /** How far (px) it reaches beyond the centres of the chord's outer noteheads. */
    private static readonly Reach: number = 9;
    /** Its thickness (px) in the middle. */
    private static readonly Thickness: number = 1.6;
    /** The distance (px) of its ends from a notehead. */
    private static readonly HeadPadding: number = 1.5;

    constructor(position: number, chordHeight: number) {
        super(position);
        const height: number = chordHeight + 2 * VexFlowChordParenthesis.Reach;
        this.setWidth(Math.max(4, Math.min(7, 0.14 * height)));
    }

    /** The width (px) of the flag right of the chord's stem, which reaches down to the end of the right one. */
    private get flagWidth(): number {
        const note: any = this.note;
        return this.position !== VF.Modifier.Position.LEFT && note?.hasFlag() && note.getStemDirection() === VF.StaveNote.STEM_UP ?
            note.flag.getMetrics().width : 0;
    }

    /** With the room for the flag, where no displaced notehead has it. */
    public getWidth(): number {
        return this.width + (this.flagWidth > 0 && !this.note.getKeyProps().some((props: any) => props.displaced) ? this.flagWidth : 0);
    }

    public draw(): void {
        this.checkContext();
        if (!this.note) {
            throw new Vex.RERR("NoAttachedNote", "Can't draw chord parenthesis without a note.");
        }
        const note: any = this.note;
        const heads: number[] = note.note_heads.map((head: any) => head.getAbsoluteX());
        const left: boolean = this.position === VF.Modifier.Position.LEFT;
        // (x_shift: beyond the other modifiers on the side, negative for LEFT; without them, beside the outermost notehead)
        const x: number = left ?
            Math.min(note.getAbsoluteX() - 2 + this.x_shift, Math.min(...heads) - VexFlowChordParenthesis.HeadPadding) :
            Math.max(note.getAbsoluteX() + note.getGlyphWidth() + note.x_shift + 2 + this.x_shift,
                     Math.max(...heads) + note.getGlyphWidth() + VexFlowChordParenthesis.HeadPadding,
                     note.getAbsoluteX() + note.getGlyphWidth() + note.x_shift + this.flagWidth + VexFlowChordParenthesis.HeadPadding);
        const top: number = Math.min(...note.ys) - VexFlowChordParenthesis.Reach;
        const bottom: number = Math.max(...note.ys) + VexFlowChordParenthesis.Reach;
        const middle: number = (top + bottom) / 2;
        // a quadratic curve reaches half way to its control point
        const outer: number = x + (left ? -2 : 2) * this.width;
        const inner: number = outer + (left ? 2 : -2) * VexFlowChordParenthesis.Thickness;
        const ctx: any = this.context;
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.quadraticCurveTo(outer, middle, x, bottom);
        ctx.quadraticCurveTo(inner, middle, x, top);
        ctx.closePath();
        ctx.fill();
        this.setRendered();
    }
}

// Register with the VexFlowPatch hook (modifiercontext.js), so ModifierContext reserves space for the parentheses.
const modifierContextClass: any = VF.ModifierContext;
if (!modifierContextClass.PREFORMAT_CUSTOM) {
    modifierContextClass.PREFORMAT_CUSTOM = [];
}
if (modifierContextClass.PREFORMAT_CUSTOM.indexOf(VexFlowNoteheadParenthesis) < 0) {
    modifierContextClass.PREFORMAT_CUSTOM.push(VexFlowNoteheadParenthesis);
}
