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

    /** The fingering as text in one piece: "1-2" for a substitution (drawn beside a note head, without the arc). */
    public get DisplayValue(): string {
        return this.substitution ? `${this.value}-${this.substitution}` : this.value;
    }

    /** Whether the XML places this above or below its note (`placement`, read if EngravingRules.FingeringPositionFromXML). */
    public get IsPlacedAboveOrBelow(): boolean {
        return this.placement === PlacementEnum.Above || this.placement === PlacementEnum.Below;
    }
}
