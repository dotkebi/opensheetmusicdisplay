import { WavyLine } from "../../VoiceData/Expressions/ContinuousExpressions/WavyLine";
import { BoundingBox } from "../BoundingBox";
import { GraphicalStaffEntry } from "../GraphicalStaffEntry";
import { GraphicalWavyLine } from "../GraphicalWavyLine";
import { VexFlowVoiceEntry } from "./VexFlowVoiceEntry";
import { VoiceEntry } from "../../VoiceData/VoiceEntry";
import Vex from "vexflow";

export class VexFlowVibratoBracket extends GraphicalWavyLine {
    /** Defines the note where the bracket starts */
    public startNote: Vex.Flow.StemmableNote;
    /** Defines the note where the bracket ends */
    public endNote: Vex.Flow.StemmableNote;
    public startVfVoiceEntry: VexFlowVoiceEntry;
    public endVfVoiceEntry: VexFlowVoiceEntry;
    /** The voice entry after the end note in its voice, which the bracket ends in front of when it covers the end note's
     *  whole duration (see coverEndNoteDuration()). */
    public nextVfVoiceEntry: VexFlowVoiceEntry;
    //Line where vexflow renders the bracket. VF default is 1
    public line: number = 1;
    /** The stop note carries its own trill mark (a new trill starts there, e.g. Weber Op.74 III m236·237, Schubert Ganymed
     *  piano m57): the bracket ends in front of that note's trill mark and modifiers, not at the end of the note, which drew
     *  it through the next trill mark and raised it over everything on that note (81sabo review rows, bundle C 10-24). */
    public stopBeforeEndNote: boolean = false;
    /** The line has no trill mark where it starts, and the note it stops on has one: the line goes on over that note, and the
     *  mark stands over the line. */
    public underEndTrillMark: boolean = false;
    /** The middle of a wavy bracket line under the staff (WavyLine.IsBracket, placement below), in staff spaces under the top
     *  line; undefined for a line over the staff (at line over the top text position). */
    public belowLine: number = undefined;
    /** No room for a wave between the trill mark and where the line ends (the layout found it narrower than one wave): not
     *  drawn. */
    public noRoom: boolean = false;
    /** The bracket goes on over the grace notes in front of nextVfVoiceEntry, up to that note and its accidentals: in front of
     *  the grace notes there is no room for it (Herbert, Art Is Calling for Me, piano m38: a trill on a quarter before an
     *  acciaccatura, without its line in the app's piano part). */
    public overNextGraceNotes: boolean = false;
    private isVibrato: boolean = false;
    private toEndOfStopStave: boolean = false;
    public get ToEndOfStopStave(): boolean {
        return this.toEndOfStopStave;
    }
    /** Lets the bracket go to the end of the stop note's stave or not (a wavy bracket line: to its stop time). */
    public setToEndOfStopStave(toEnd: boolean): void {
        this.toEndOfStopStave = toEnd;
    }

    constructor(wavyLine: WavyLine, parentBBox: BoundingBox, tabVibrato: boolean = false) {
        super(wavyLine, parentBBox);
        this.isVibrato = tabVibrato;
    }

    /**
     * Set a start note using a staff entry
     * @param graphicalStaffEntry the staff entry that holds the start note
     */
     public setStartNote(graphicalStaffEntry: GraphicalStaffEntry): boolean {
        const vve: VexFlowVoiceEntry = this.findNoteVoiceEntry(graphicalStaffEntry);
        if (!vve) {
            return false; // couldn't find a startNote
        }
        this.startNote = vve.vfStaveNote;
        this.startVfVoiceEntry = vve;
        return true;
    }

    /**
     * Set an end note using a staff entry
     * @param graphicalStaffEntry the staff entry that holds the end note
     */
    public setEndNote(graphicalStaffEntry: GraphicalStaffEntry): boolean {
        const graceVve: VexFlowVoiceEntry = this.findEndGraceVoiceEntry(graphicalStaffEntry);
        if (graceVve) {
            // the wavy line stops at this grace note, e.g. the first note of a Nachschlag ending a trill: it ends at the grace
            //   note, not at its main note (which this staff entry's main note would be) or the end of the measure
            this.endNote = graceVve.vfStaveNote;
            this.endVfVoiceEntry = graceVve;
            this.toEndOfStopStave = false;
            return true;
        }
        const vve: VexFlowVoiceEntry = this.findNoteVoiceEntry(graphicalStaffEntry);
        if (!vve) {
            return false; // couldn't find an endNote
        }
        this.endNote = vve.vfStaveNote;
        this.endVfVoiceEntry = vve;
        const parentMeasureStaffEntries: GraphicalStaffEntry[] = vve.parentStaffEntry.parentMeasure.staffEntries;
        const lastStaffEntry: GraphicalStaffEntry = parentMeasureStaffEntries[parentMeasureStaffEntries.length - 1];
        //If this is the last staff entry of the stave (measure), render line to end of measure
        this.toEndOfStopStave = (lastStaffEntry === vve.parentStaffEntry);
        return true;
    }

    /** Lets the bracket end in front of its end note (stopBeforeEndNote): not at the end of the stave or the end note. */
    public endInFrontOfEndNote(): void {
        this.stopBeforeEndNote = true;
        this.toEndOfStopStave = false;
        this.nextVfVoiceEntry = undefined;
    }

    /** Whether the bracket ends at the grace note that its wavy line stops at (see WavyLine.EndGraceVoiceEntry). */
    public get EndsAtGraceNote(): boolean {
        return this.endVfVoiceEntry !== undefined && this.endVfVoiceEntry.parentVoiceEntry === this.getWavyLine.EndGraceVoiceEntry;
    }

    /**
     * Finds the voice entry of the grace note that the wavy line stops at (WavyLine.EndGraceVoiceEntry) in a staff entry.
     * @param graphicalStaffEntry the staff entry that holds the end note
     */
    private findEndGraceVoiceEntry(graphicalStaffEntry: GraphicalStaffEntry): VexFlowVoiceEntry {
        const endGraceVoiceEntry: VoiceEntry = this.getWavyLine.EndGraceVoiceEntry;
        if (!endGraceVoiceEntry || !graphicalStaffEntry) {
            return undefined;
        }
        for (const gve of graphicalStaffEntry.graphicalVoiceEntries) {
            const vve: VexFlowVoiceEntry = (gve as VexFlowVoiceEntry);
            if (vve.parentVoiceEntry === endGraceVoiceEntry && vve.vfStaveNote) {
                return vve;
            }
        }
        return undefined;
    }

    /**
     * Lets the bracket cover the whole duration of its end note: it ends in front of the next note in the end note's voice,
     * or at the end of the measure if the end note is the last one of its voice there.
     * Otherwise it ends at the end of the end note. A bracket that starts and stops at the same note then ends left of the end
     * of the note's trill mark, where its wavy line starts, so it is drawn as a stub or not at all.
     */
    public coverEndNoteDuration(): void {
        this.nextVfVoiceEntry = this.findNextVoiceEntryInVoice(this.endVfVoiceEntry);
        this.toEndOfStopStave = !this.nextVfVoiceEntry;
    }

    /**
     * Finds the voice entry that follows a voice entry in its voice and measure. Grace notes before a main note are skipped:
     * the main note is found instead, its left edge includes them. Grace notes after the voice entry's note count, e.g. a
     * Nachschlag ending a trill, which shares the note's staff entry.
     * @param voiceEntry the voice entry to find the next one of
     */
    private findNextVoiceEntryInVoice(voiceEntry: VexFlowVoiceEntry): VexFlowVoiceEntry {
        const staffEntries: GraphicalStaffEntry[] = voiceEntry.parentStaffEntry.parentMeasure.staffEntries;
        let isAfterVoiceEntry: boolean = false;
        for (let i: number = staffEntries.indexOf(voiceEntry.parentStaffEntry); i < staffEntries.length; i++) {
            for (const gve of staffEntries[i].graphicalVoiceEntries as VexFlowVoiceEntry[]) {
                if (gve === voiceEntry) {
                    isAfterVoiceEntry = true;
                    continue;
                }
                const isGraceBeforeMainNote: boolean = gve.parentVoiceEntry.IsGrace && !gve.parentVoiceEntry.GraceAfterMainNote &&
                    !gve.isStandAloneGrace;
                if (isAfterVoiceEntry && gve.vfStaveNote && !isGraceBeforeMainNote &&
                    gve.parentVoiceEntry.ParentVoice === voiceEntry.parentVoiceEntry.ParentVoice) {
                    return gve;
                }
            }
        }
        return undefined;
    }

    /**
     * Finds the voice entry of the note in a staff entry that the wavy line attaches to: the first one with a Vexflow note,
     * preferring a main note to a grace note. Grace notes before their main note share its staff entry and come first,
     * e.g. an acciaccatura before a trill, but the trill mark and its wavy line belong to the main note.
     * @param graphicalStaffEntry the staff entry that holds the note
     */
    private findNoteVoiceEntry(graphicalStaffEntry: GraphicalStaffEntry): VexFlowVoiceEntry {
        if (!graphicalStaffEntry) {
            // e.g. an empty measure in the drawing range, or an IsExtraGraphicalMeasure, has no staff entries
            return undefined;
        }
        let firstGraceVoiceEntry: VexFlowVoiceEntry;
        let otherVoiceEntry: VexFlowVoiceEntry; // for a line of a voice (WavyLine.VoiceId) that has no note there
        for (const gve of graphicalStaffEntry.graphicalVoiceEntries) {
            const vve: VexFlowVoiceEntry = (gve as VexFlowVoiceEntry);
            if (!vve?.vfStaveNote) {
                continue;
            }
            if (!vve.parentVoiceEntry.IsGrace) {
                if (this.getWavyLine.VoiceId === undefined || vve.parentVoiceEntry.ParentVoice.VoiceId === this.getWavyLine.VoiceId) {
                    return vve;
                }
                otherVoiceEntry ??= vve;
                continue;
            }
            firstGraceVoiceEntry ??= vve; // used if the staff entry has only grace notes
        }
        return otherVoiceEntry ?? firstGraceVoiceEntry;
    }

    public CalculateBoundingBox(): void {
        const vfBracket: any = this.getVibratoBracket();
        //Double the height of the wave, coverted to units
        this.boundingBox.Size.height = vfBracket.render_options.wave_height * 0.2;
    }

    public getVibratoBracket(): Vex.Flow.VibratoBracket {
		const bracket: Vex.Flow.VibratoBracket = new Vex.Flow.VibratoBracket({
			start: this.startNote,
			stop: this.endNote,
            toEndOfStopStave: this.toEndOfStopStave,
            stopBeforeNote: this.nextVfVoiceEntry?.vfStaveNote,
            overGraceNotes: this.overNextGraceNotes,
            stopBeforeEndNote: this.stopBeforeEndNote,
            // a wavy bracket line: no trill mark in front, and under the staff at belowLine
            noTrillOffset: this.getWavyLine.IsBracket,
            belowLine: this.belowLine,
            noRoom: this.noRoom,
		});
        bracket.setLine(this.line);
        if (this.isVibrato) {
			//Render options for vibrato style
			(bracket as any).render_options.vibrato_width = 20;
		} else {
			(bracket as any).render_options.wave_girth = 4;
		}
		return bracket;
    }
}
