import Vex from "vexflow";
import VF = Vex.Flow;
import { OtherTechnical } from "../../VoiceData/OtherTechnical";
import { VexFlowHarmonicGlyph } from "./VexFlowHarmonicGlyph";
import { VexFlowThumbPositionGlyph } from "./VexFlowThumbPositionGlyph";

/** A sign placed as a fingering label and drawn as its glyph (a thumb position, a harmonic ring, a bow). */
export interface FingeringSignGlyph {
    /** The text of the fingering label that stands for the sign (a private use character, never drawn as text). */
    readonly LabelText: string;
    /** Width and height of the sign in staff spaces (10 px each). */
    readonly Width: number;
    readonly Height: number;
    /** Draws the sign centred at centerX, its lowest point at bottomY (pixels; zoomed by the context). */
    draw(ctx: any, centerX: number, bottomY: number): void;
}

/**
 * The down-bow and up-bow signs where the XML has them further out than a fingering, thumb or harmonic sign of their note:
 * placed like a fingering, at their place among them (the bow over the "1"). Next to its note a bow is an articulation
 * (VexFlowConverter.generateArticulations()), which can only be inside the fingerings (Rachmaninoff, Cello Sonata Op. 19 II
 * m55). Which of the two: VexFlowHarmonicGlyph.outsideFingerings(). As osmd_dart's BowGlyph.
 */
export class VexFlowBowGlyph implements FingeringSignGlyph {
    /** The size of the articulations (font_scale). */
    private static readonly Scale: number = 38 * 72 / (1000 * 100);
    /** The outlines of VexFlow's glyphs ("am", "a|") stand on the baseline and are centred on their origin. */
    public static readonly DownBow: VexFlowBowGlyph = new VexFlowBowGlyph("\ue610", "v97", 456, 488);
    public static readonly UpBow: VexFlowBowGlyph = new VexFlowBowGlyph("\ue612", "v75", 298, 384);

    public readonly LabelText: string;
    public readonly Width: number;
    public readonly Height: number;
    private readonly name: string;

    private constructor(labelText: string, name: string, width: number, height: number) {
        this.LabelText = labelText;
        this.name = name;
        this.Width = width * VexFlowBowGlyph.Scale / 10;
        this.Height = height * VexFlowBowGlyph.Scale / 10;
    }

    public draw(ctx: any, centerX: number, bottomY: number): void {
        const glyph: any = new VF.Glyph(this.name, 38);
        glyph.render(ctx, centerX, bottomY);
    }

    /** The sign a fingering label with this text stands for, undefined for a fingering or text. */
    public static signOfLabel(text: string): FingeringSignGlyph {
        return [VexFlowThumbPositionGlyph, VexFlowHarmonicGlyph, VexFlowBowGlyph.DownBow, VexFlowBowGlyph.UpBow]
            .find((sign: FingeringSignGlyph) => sign.LabelText === text);
    }

    /** Whether a fingering label with this text stands for a bow. */
    public static isBowLabel(text: string): boolean {
        return text === VexFlowBowGlyph.DownBow.LabelText || text === VexFlowBowGlyph.UpBow.LabelText;
    }

    /** The label text of the thumb position, harmonic or bow sign of a note. */
    public static labelTextOf(technical: OtherTechnical): string {
        if (technical.IsThumbPosition) {
            return VexFlowThumbPositionGlyph.LabelText;
        }
        if (technical.IsHarmonic) {
            return VexFlowHarmonicGlyph.LabelText;
        }
        return technical.Smufl === OtherTechnical.DownBow ? VexFlowBowGlyph.DownBow.LabelText : VexFlowBowGlyph.UpBow.LabelText;
    }
}
