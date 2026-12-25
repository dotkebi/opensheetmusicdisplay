import { Note } from "./Note";

/**
 * A beam that goes on over the barline: from an eighth, the last note of its voice in a measure (<beam number="1">begin), to
 * the voice's first note in the next measure on the same staff (end, or continue: the beam goes on over more notes there).
 * A [[Beam]] ends with its measure, so both notes refer to this one (Note.CrossMeasureBeam). Same as osmd-dart.
 */
export class CrossMeasureBeam {
    public readonly StartNote: Note;
    public readonly EndNote: Note;
    /** Whether the beam goes on over more notes of the EndNote's measure (the EndNote's NoteBeam). */
    public readonly GoesOn: boolean;

    constructor(startNote: Note, endNote: Note, goesOn: boolean) {
        this.StartNote = startNote;
        this.EndNote = endNote;
        this.GoesOn = goesOn;
    }
}
