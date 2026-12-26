import Vex from "vexflow";
import VF = Vex.Flow;
import { Articulation } from "../../VoiceData/Articulation";
import { PlacementEnum } from "../../VoiceData/Expressions/AbstractExpression";
import { TechnicalInstruction, TechnicalInstructionType } from "../../VoiceData/Instructions/TechnicalInstruction";
import { Note } from "../../VoiceData/Note";
import { OtherTechnical } from "../../VoiceData/OtherTechnical";
import { ArticulationEnum, VoiceEntry } from "../../VoiceData/VoiceEntry";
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

    /** The side a harmonic or bow sign is drawn on as an articulation of its note, undefined if the XML doesn't say. A bow is above
     *  its note without a placement. */
    public static sideOf(sign: OtherTechnical): PlacementEnum {
        if (sign.Placement === PlacementEnum.Above || sign.Placement === PlacementEnum.Below) {
            return sign.Placement;
        }
        return sign.IsBow ? PlacementEnum.Above : undefined;
    }

    /** The harmonic and bow signs of voiceEntry that are drawn as such labels (VexFlowBowGlyph): by the XML's order, a fingering,
     *  thumb sign or other of these signs of their note is on the same side inside them. A bow is the whole chord's: next to
     *  a note without any of them on its side, it is compared with those of the chord's other notes. */
    public static outsideFingerings(voiceEntry: VoiceEntry, measure: GraphicalMeasure, rules: EngravingRules): OtherTechnical[] {
        const signs: OtherTechnical[] = [];
        if (!rules.RenderFingerings || !rules.ArticulationPlacementFromXML || voiceEntry.IsGrace ||
            rules.FingeringPosition === PlacementEnum.Left || rules.FingeringPosition === PlacementEnum.Right) {
            return signs;
        }
        const isOn: (placement: PlacementEnum, side: PlacementEnum) => boolean = (placement: PlacementEnum, side: PlacementEnum) =>
            (placement === PlacementEnum.Above || placement === PlacementEnum.Below ?
                placement : VexFlowHarmonicGlyph.fingeringSide(measure, rules)) === side;
        const fingeringsOf: (note: Note) => TechnicalInstruction[] = (note: Note) => voiceEntry.TechnicalInstructions.filter(
            (instruction: TechnicalInstruction) => instruction.type === TechnicalInstructionType.Fingering && instruction.sourceNote === note);
        // whether another sign of a note counts on this side: a thumb, or a ring or bow (not those of the same kind)
        const counts: (other: OtherTechnical, sign: OtherTechnical, side: PlacementEnum) => boolean =
            (other: OtherTechnical, sign: OtherTechnical, side: PlacementEnum) => other.IsThumbPosition ? isOn(other.Placement, side) :
                other.FingeringsAbove !== undefined && (sign.IsBow ? other.IsHarmonic : other.IsBow) &&
                VexFlowHarmonicGlyph.sideOf(other) === side;
        for (const note of voiceEntry.Notes as Note[]) {
            note.OtherTechnicals.forEach((sign: OtherTechnical, index: number) => {
                const side: PlacementEnum = VexFlowHarmonicGlyph.sideOf(sign);
                if (!sign.IsHarmonic && !sign.IsBow || sign.FingeringsAbove === undefined || side === undefined) {
                    return;
                }
                // inside it: below it (later in the XML) above the note, above it below the note
                const above: boolean = side === PlacementEnum.Above;
                const areLater: boolean[] = [];
                fingeringsOf(note).forEach((fingering: TechnicalInstruction, position: number) => {
                    if (isOn(fingering.placement, side)) {
                        areLater.push(position >= sign.FingeringsAbove);
                    }
                });
                note.OtherTechnicals.forEach((other: OtherTechnical, position: number) => {
                    if (counts(other, sign, side)) {
                        areLater.push(position > index);
                    }
                });
                if (sign.IsBow && areLater.length === 0) {
                    voiceEntry.Notes.forEach((other: Note, position: number) => {
                        if (other !== note && (fingeringsOf(other).some((fingering: TechnicalInstruction) => isOn(fingering.placement, side)) ||
                            other.OtherTechnicals.some((technical: OtherTechnical) => counts(technical, sign, side)))) {
                            areLater.push(position > voiceEntry.Notes.indexOf(note));
                        }
                    });
                }
                if (areLater.includes(above)) {
                    signs.push(sign);
                }
            });
        }
        return signs;
    }

    /** Whether an articulation is one of these signs (outsideFingerings()), drawn as a label. */
    public static isDrawnAsLabel(articulation: Articulation, labelSigns: OtherTechnical[]): boolean {
        switch (articulation.articulationEnum) {
            case ArticulationEnum.naturalharmonic:
                return labelSigns.some((sign: OtherTechnical) => sign.IsHarmonic && sign.Placement === articulation.placement);
            case ArticulationEnum.downbow:
            case ArticulationEnum.upbow: {
                const smufl: string = articulation.articulationEnum === ArticulationEnum.downbow ? OtherTechnical.DownBow : OtherTechnical.UpBow;
                const side: PlacementEnum = articulation.placement === PlacementEnum.Below ? PlacementEnum.Below : PlacementEnum.Above;
                return labelSigns.some((sign: OtherTechnical) => sign.Smufl === smufl && VexFlowHarmonicGlyph.sideOf(sign) === side);
            }
            default:
                return false;
        }
    }
}
