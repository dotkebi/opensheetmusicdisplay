import Vex from "vexflow";
import VF = Vex.Flow;
import { PlacementEnum } from "../../VoiceData/Expressions/AbstractExpression";
import { TechnicalInstruction, TechnicalInstructionType } from "../../VoiceData/Instructions/TechnicalInstruction";
import { Note } from "../../VoiceData/Note";
import { OtherTechnical } from "../../VoiceData/OtherTechnical";
import { VoiceEntry } from "../../VoiceData/VoiceEntry";
import { EngravingRules } from "../EngravingRules";
import { GraphicalMeasure } from "../GraphicalMeasure";

/**
 * The harmonic sign (the ring of <harmonic/> and <open-string/>) where the XML has it further out than a fingering or thumb
 * sign of its note: placed like a fingering, at its place among them ("o" over "3"). Next to its note it is an articulation
 * (VexFlowConverter.generateArticulations()), which can only be inside the fingerings (Popper, High School of Cello Playing
 * Op. 73, No. 24 m8). As osmd_dart's HarmonicGlyph.
 */
export class VexFlowHarmonicGlyph {
    /** The text of the fingering label that stands for the sign (a private use character: the sign's own code point, never
     *  drawn as text). */
    public static readonly LabelText: string = "\ue614";

    /** VexFlow's glyph, its size as an articulation (font_scale) and its outline's centre is the glyph's origin. */
    private static readonly Name: string = "vb9";
    private static readonly Point: number = 38;
    /** Width and height of the ring in staff spaces (10 px each; the outline is 295 units high, 1000 units of a point * 0.72). */
    public static readonly Width: number = 244 * VexFlowHarmonicGlyph.Point * 72 / (1000 * 100) / 10;
    public static readonly Height: number = 295 * VexFlowHarmonicGlyph.Point * 72 / (1000 * 100) / 10;

    /** Draws the ring centred at centerX, its lowest point at bottomY (pixels; zoomed by the context). */
    public static draw(ctx: any, centerX: number, bottomY: number): void {
        const glyph: any = new VF.Glyph(VexFlowHarmonicGlyph.Name, VexFlowHarmonicGlyph.Point);
        glyph.render(ctx, centerX, bottomY - VexFlowHarmonicGlyph.Height * 10 / 2);
    }

    /** The side of a fingering without a placement of its own, by the rules. */
    public static fingeringSide(measure: GraphicalMeasure, rules: EngravingRules): PlacementEnum {
        const placement: PlacementEnum = rules.FingeringPosition;
        if (placement === PlacementEnum.NotYetDefined || placement === PlacementEnum.AboveOrBelow) {
            return measure.isUpperStaffOfInstrument() ? PlacementEnum.Above : PlacementEnum.Below;
        }
        return placement;
    }

    /** The harmonic signs of voiceEntry that are drawn as such labels: by the XML's order, a fingering or thumb sign of their
     *  note is on the same side inside them. */
    public static outsideFingerings(voiceEntry: VoiceEntry, measure: GraphicalMeasure, rules: EngravingRules): OtherTechnical[] {
        const signs: OtherTechnical[] = [];
        if (!rules.RenderFingerings || !rules.ArticulationPlacementFromXML || voiceEntry.IsGrace ||
            rules.FingeringPosition === PlacementEnum.Left || rules.FingeringPosition === PlacementEnum.Right) {
            return signs;
        }
        const isOn: (placement: PlacementEnum, side: PlacementEnum) => boolean = (placement: PlacementEnum, side: PlacementEnum) =>
            (placement === PlacementEnum.Above || placement === PlacementEnum.Below ?
                placement : VexFlowHarmonicGlyph.fingeringSide(measure, rules)) === side;
        for (const note of voiceEntry.Notes as Note[]) {
            note.OtherTechnicals.forEach((sign: OtherTechnical, index: number) => {
                const side: PlacementEnum = sign.Placement;
                if (!sign.IsHarmonic || sign.FingeringsAbove === undefined ||
                    side !== PlacementEnum.Above && side !== PlacementEnum.Below) {
                    return;
                }
                // inside it: below it above the note, above it below the note
                const above: boolean = side === PlacementEnum.Above;
                const fingerings: TechnicalInstruction[] = voiceEntry.TechnicalInstructions.filter((instruction: TechnicalInstruction) =>
                    instruction.type === TechnicalInstructionType.Fingering && instruction.sourceNote === note);
                if (fingerings.some((fingering: TechnicalInstruction, position: number) =>
                        (position >= sign.FingeringsAbove) === above && isOn(fingering.placement, side)) ||
                    note.OtherTechnicals.some((other: OtherTechnical, position: number) =>
                        other.IsThumbPosition && (position > index) === above && isOn(other.Placement, side))) {
                    signs.push(sign);
                }
            });
        }
        return signs;
    }
}
