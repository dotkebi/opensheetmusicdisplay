export enum ChordFrameBarre {
    Start,
    Stop,
}

export interface ChordFrameNote {
    /** 1 is the highest string, drawn at the right. */
    string: number;
    /** 0 is the open string. */
    fret: number;
    barre?: ChordFrameBarre;
}

/** A fretboard diagram printed over the staff (MusicXML `<frame>` of a `<harmony>`), e.g. for the ukulele. */
export class ChordFrame {
    /** The number of strings (vertical lines). */
    public readonly Strings: number;
    /** The number of frets (spaces from the top to the bottom). */
    public readonly Frets: number;
    /** The notes, also of open strings. */
    public readonly Notes: ChordFrameNote[];
    /** The fret shown in the top space. */
    public readonly FirstFret: number;
    /** What is printed above a string without a note (`unplayed`): nothing if empty, else a cross. */
    public readonly Unplayed: string;

    constructor(strings: number, frets: number, notes: ChordFrameNote[], firstFret: number = 1, unplayed: string = "x") {
        this.Strings = strings;
        this.Frets = frets;
        this.Notes = notes;
        this.FirstFret = firstFret;
        this.Unplayed = unplayed;
    }

    /** The strings without a note that get a cross. */
    public get MutedStrings(): number[] {
        const strings: number[] = [];
        for (let i: number = 1; i <= this.Strings && this.Unplayed.trim(); i++) {
            if (!this.Notes.some(note => note.string === i)) {
                strings.push(i);
            }
        }
        return strings;
    }

    /** The notes with a dot: not the open strings (fret 0), nor notes outside the frets shown. */
    public get Dots(): ChordFrameNote[] {
        return this.Notes.filter(note => note.string >= 1 && note.string <= this.Strings &&
            note.fret >= this.FirstFret && note.fret < this.FirstFret + this.Frets);
    }

    /** The barres: their fret and the strings of their two ends. */
    public get Barres(): {fret: number, start: number, stop: number}[] {
        const barres: {fret: number, start: number, stop: number}[] = [];
        for (const start of this.Dots.filter(note => note.barre === ChordFrameBarre.Start)) {
            const stop: ChordFrameNote = this.Dots.find(note =>
                note.barre === ChordFrameBarre.Stop && note.fret === start.fret && note.string !== start.string);
            if (stop) {
                barres.push({fret: start.fret, start: start.string, stop: stop.string});
            }
        }
        return barres;
    }
}
