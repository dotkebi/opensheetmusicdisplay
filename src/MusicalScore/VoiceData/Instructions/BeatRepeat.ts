import {Fraction} from "../../../Common/DataObjects/Fraction";

/** A MusicXML <beat-repeat> of one staff, from its start to its stop in one measure: the beats there repeat the one before and are
 *  printed as slashes (Paganini, Caprice No. 4 m33). One that goes on over a barline is one of these in each measure. */
export class BeatRepeat {
    constructor(staffIndex: number, start: Fraction, end: Fraction, slashes: number = 1) {
        this.staffIndex = staffIndex;
        this.start = start;
        this.end = end;
        this.slashes = slashes;
    }

    /** The staff in the sheet. */
    public staffIndex: number;
    /** Time in the measure. */
    public start: Fraction;
    public end: Fraction;
    /** Slash count from MusicXML, defaulting to one. */
    public slashes: number;
}
