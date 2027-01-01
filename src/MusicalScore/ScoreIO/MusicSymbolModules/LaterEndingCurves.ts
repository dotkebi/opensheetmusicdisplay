import { MusicSheet } from "../../MusicSheet";
import { PlacementEnum } from "../../VoiceData/Expressions/AbstractExpression";
import { Slur } from "../../VoiceData/Expressions/ContinuousExpressions/Slur";
import { RepetitionInstruction, RepetitionInstructionEnum, AlignmentType } from "../../VoiceData/Instructions/RepetitionInstruction";
import { Note } from "../../VoiceData/Note";
import { SourceMeasure } from "../../VoiceData/SourceMeasure";
import { Tie } from "../../VoiceData/Tie";

/** The ending a measure is in: the index of its first measure, and of the first measure of the first ending before it. */
interface Ending {
    start: number;
    first: number;
}

/**
 * Slurs and ties from a note before the endings of a repeat into a second (or later) ending. MusicXML writes their start
 * once, and a stop in each ending: the first ending's stop ends the slur or tie, and the later ones have none left to end
 * (Mack/Johnson, Charleston m55-57; Kern, Why Was I Born m54-57). The readers hand these stops in here;
 * they are matched after the whole sheet is read, as the endings are known only then. Same as osmd-dart.
 */
export class LaterEndingCurves {
    private slurStops: { note: Note, ended: Slur[] }[] = [];
    private stopsWithoutStart: { note: Note, number: number }[] = [];
    private tieStops: { note: Note, direction: PlacementEnum }[] = [];

    /** A slur stop without an open slur. ended are the slurs of its staff and number that were ended. */
    public addSlurStop(note: Note, ended: Slur[]): void {
        this.slurStops.push({ note, ended });
    }

    /** A slur stop of this number without an open slur (see endSlursAtRepeats()). */
    public addStopWithoutStart(note: Note, number: number): void {
        this.stopsWithoutStart.push({ note, number });
    }

    /** The slur stop on the note was matched after all (a slur written end first, see SlurReader). */
    public removeSlurStop(note: Note, number: number): void {
        this.slurStops = this.slurStops.filter(stop => stop.note !== note);
        this.stopsWithoutStart = this.stopsWithoutStart.filter(stop => stop.note !== note || stop.number !== number);
    }

    /** A tie stop without an open tie, with the direction it gives. */
    public addTieStop(note: Note, direction: PlacementEnum): void {
        this.tieStops.push({ note, direction });
    }

    /**
     * A slur that runs over a repeat sign back to the repeat's start: its start is the last note before the sign, its stop
     * in the repeat's first measure, and so read before it (Tchaikovsky, Rococo Variations, solo cello m39: from the upbeat
     * before the repeat sign to the first note of the variation, m32). Its start is drawn up to the barline (see
     * Slur.HasUnattachedEnd), instead of not at all. Same as osmd-dart.
     */
    public endSlursAtRepeats(musicSheet: MusicSheet, openSlurs: { slur: Slur, number: number }[]): void {
        const measures: SourceMeasure[] = musicSheet.SourceMeasures;
        for (const { slur, number } of openSlurs) {
            const start: Note = slur.StartNote;
            if (slur.HasUnattachedEnd || !start?.SourceMeasure.endsWithLineRepetition()) {
                continue;
            }
            let repeatStart: number = measures.indexOf(start.SourceMeasure);
            while (repeatStart > 0 && !measures[repeatStart].beginsWithLineRepetition()) {
                repeatStart--;
            }
            if (this.stopsWithoutStart.some(stop => stop.number === number && stop.note.ParentStaff === start.ParentStaff &&
                stop.note.SourceMeasure === measures[repeatStart])) {
                slur.HasUnattachedEnd = true;
                start.NoteSlurs.push(slur);
            }
        }
        this.stopsWithoutStart = [];
    }

    public resolve(musicSheet: MusicSheet): void {
        if (this.slurStops.length === 0 && this.tieStops.length === 0) {
            return;
        }
        const measures: SourceMeasure[] = musicSheet.SourceMeasures;
        const endings: Ending[] = this.endingsOf(measures);
        for (const stop of this.slurStops) {
            const ending: Ending = this.laterEnding(endings, measures.indexOf(stop.note.SourceMeasure));
            // the slur from before the endings into an earlier one (later slurs inside that one can have the same number)
            const intoEarlier: Slur = ending && stop.ended.find(other => {
                const end: number = measures.indexOf(other.EndNote.SourceMeasure);
                return end >= ending.first && end < ending.start && measures.indexOf(other.StartNote.SourceMeasure) < ending.first;
            });
            if (!intoEarlier) {
                continue;
            }
            const slur: Slur = new Slur();
            slur.StartNote = intoEarlier.StartNote;
            slur.EndNote = stop.note;
            slur.PlacementXml = intoEarlier.PlacementXml;
            slur.LineType = intoEarlier.LineType;
            if (!slur.EndNote.isDuplicateSlur(slur)) {
                slur.StartNote.NoteSlurs.push(slur);
                slur.EndNote.NoteSlurs.push(slur);
            }
        }
        for (const stop of this.tieStops) {
            const index: number = measures.indexOf(stop.note.SourceMeasure);
            const ending: Ending = this.laterEnding(endings, index);
            if (!ending || index !== ending.start) {
                continue;
            }
            const tieIntoFirst: { tie: Tie, start: Note } = this.tieIntoFirstEnding(stop.note, measures, ending);
            if (!tieIntoFirst) {
                continue;
            }
            // drawn as the tie into the first ending, unless the stop has a direction of its own
            stop.note.TieStopWithoutStartDirection = stop.direction !== PlacementEnum.NotYetDefined ? stop.direction :
                tieIntoFirst.tie.getTieDirection(tieIntoFirst.start);
        }
        this.slurStops = [];
        this.tieStops = [];
    }

    /** The tie from before the endings to the note's pitch at the start of the first ending. */
    private tieIntoFirstEnding(note: Note, measures: SourceMeasure[], ending: Ending): { tie: Tie, start: Note } {
        for (const container of measures[ending.first].VerticalSourceStaffEntryContainers) {
            for (const staffEntry of container.StaffEntries) {
                if (staffEntry?.ParentStaff !== note.ParentStaff) {
                    continue;
                }
                for (const voiceEntry of staffEntry.VoiceEntries) {
                    for (const other of voiceEntry.Notes) {
                        const start: Note = other.NoteTie?.Notes[other.NoteTie.Notes.indexOf(other) - 1];
                        if (start && other.Pitch && note.Pitch && other.Pitch.getHalfTone() === note.Pitch.getHalfTone() &&
                            measures.indexOf(start.SourceMeasure) < ending.first) {
                            return { tie: other.NoteTie, start };
                        }
                    }
                }
            }
        }
        return undefined;
    }

    /** The measure's ending, if another ending comes right before it. */
    private laterEnding(endings: Ending[], measureIndex: number): Ending {
        const ending: Ending = endings[measureIndex];
        return ending && ending.first < ending.start ? ending : undefined;
    }

    private endingsOf(measures: SourceMeasure[]): Ending[] {
        const result: Ending[] = [];
        let current: Ending = undefined;
        for (let i: number = 0; i < measures.length; i++) {
            if (measures[i].beginsRepetitionEnding()) {
                current = { start: i, first: result[i - 1]?.first ?? i };
            }
            result.push(current);
            if (measures[i].LastRepetitionInstructions.some((instruction: RepetitionInstruction): boolean =>
                instruction.type === RepetitionInstructionEnum.Ending &&
                (instruction.alignment === AlignmentType.End || instruction.alignment === AlignmentType.Discontinue))) {
                current = undefined;
            }
        }
        return result;
    }
}
