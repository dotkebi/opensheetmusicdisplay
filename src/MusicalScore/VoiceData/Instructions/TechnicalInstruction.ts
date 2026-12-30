import { PlacementEnum } from "../Expressions/AbstractExpression";
import { Note } from "../Note";

export enum TechnicalInstructionType {
    Fingering,
    String,
}
export class TechnicalInstruction {
    public type: TechnicalInstructionType;
    public value: string;
    public placement: PlacementEnum;
    public sourceNote: Note;
    /** To be able to set fontFamily for fingerings, e.g. (after load, before render):
     * osmd.cursor.GNotesUnderCursor()[0].parentVoiceEntry.parentVoiceEntry.TechnicalInstructions[0].fontFamily = "Comic Sans MS"
     * Note that staffEntry.FingeringInstructions is only created during render(),
     *   so it's no use setting it there before render.
     */
    public fontFamily: string;
    /** The finger a fingering changes to on its held note (a finger substitution: MusicXML's following
     *  `<fingering substitution="yes">`), e.g. "2" for "1 then 2", printed as the two digits under one small arc.
     *  Undefined for a plain fingering. */
    public substitution: string;

    /** The height the MusicXML gives this fingering (its default-y, from the top line of the staff, upwards), undefined without
     *  one. The fingerings of a chord that all have one are stacked by it: some editions print them in another order than the
     *  notes. */
    public DefaultY: number;

    /** How far right the MusicXML moves this fingering from its default place (its relative-x, in units), undefined without one.
     *  With a placement above or below, its label is moved, so that it can stand beside another in its row; without one, it goes
     *  beside its note's head (SideOfHead). */
    public RelativeX: number;

    /** The fingering as text in one piece: "1-2" for a substitution (drawn beside a note head, without the arc). */
    public get DisplayValue(): string {
        return this.substitution ? `${this.value}-${this.substitution}` : this.value;
    }

    /** The side of its note head a fingering is drawn at: without a placement above or below, but moved by at least a head's width
     *  to the left or right (relative-x), as the 0s of open strings printed before each head of a chord (Wieniawski, Legende
     *  Op.17 m126-127). Undefined for the others, which are stacked over or under the staff. */
    public get SideOfHead(): PlacementEnum {
        if (this.IsPlacedAboveOrBelow || this.RelativeX === undefined || Math.abs(this.RelativeX) < 1) {
            return undefined;
        }
        return this.RelativeX < 0 ? PlacementEnum.Left : PlacementEnum.Right;
    }

    /** Whether the XML places this above or below its note (`placement`, read if EngravingRules.FingeringPositionFromXML). */
    public get IsPlacedAboveOrBelow(): boolean {
        return this.placement === PlacementEnum.Above || this.placement === PlacementEnum.Below;
    }
}
