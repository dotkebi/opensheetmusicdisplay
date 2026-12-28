import { PlacementEnum } from "./Expressions/AbstractExpression";
import { ArticulationEnum } from "./VoiceEntry";

export class Articulation {
    public placement: PlacementEnum;
    /** The placement the file gives (or that it gives none): drawing sets `placement` of an articulation without one. */
    public readonly placementXml: PlacementEnum;
    public articulationEnum: ArticulationEnum;
    /** The `<breath-mark>` value of a breath mark (comma otherwise). */
    public breathMark: BreathMarkValue = BreathMarkValue.comma;
    /** False for an articulation of a `<notations print-object="no">` and a `<harmonic print-object="no">`: played, not drawn. */
    public printObject: boolean = true;
    /** A fermata printed in parentheses (an optional fermata): its `<notations>` has an `<other-notation>` that is
     *  an empty pair of parentheses, see ArticulationReader.addFermata(). Also a breath mark in parentheses, of a
     *  `<notations>` with `<level parentheses="yes"/>`. */
    public parentheses: boolean = false;
    /** The text of an `<other-articulation>` (ArticulationEnum.otherarticulation). The only one read is "/", a slanted
     *  stroke at the note (see ArticulationReader). */
    public value: string;

    constructor(articulationEnum: ArticulationEnum, placement: PlacementEnum) {
        this.articulationEnum = articulationEnum;
        this.placement = placement; // undefined by default, to not restrict placement
        this.placementXml = placement;
    }

    /** A down-bow or an up-bow. A note can have several, the bow changes of a long note, in the order they are played. */
    public get isBowing(): boolean {
        return this.articulationEnum === ArticulationEnum.downbow || this.articulationEnum === ArticulationEnum.upbow;
    }

    public Equals(otherArticulation: Articulation): boolean {
        return otherArticulation.articulationEnum === this.articulationEnum && otherArticulation.placement === this.placement &&
            otherArticulation.breathMark === this.breathMark && otherArticulation.printObject === this.printObject &&
            otherArticulation.parentheses === this.parentheses && otherArticulation.value === this.value;
    }
}

/** MusicXML breath-mark-value: an empty `<breath-mark/>` is a comma. */
export enum BreathMarkValue {
    comma,
    tick,
    upbow,
    salzedo,
}

export function breathMarkValueFromXml(value: string): BreathMarkValue {
    switch (value?.trim()) {
        case "tick": return BreathMarkValue.tick;
        case "upbow": return BreathMarkValue.upbow;
        case "salzedo": return BreathMarkValue.salzedo;
        default: return BreathMarkValue.comma;
    }
}
