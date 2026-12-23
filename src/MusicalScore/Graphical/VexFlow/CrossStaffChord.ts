import { Note } from "../../VoiceData/Note";
import { Staff } from "../../VoiceData/Staff";
import { StemDirectionType, VoiceEntry } from "../../VoiceData/VoiceEntry";

/**
 * A chord whose notes are on two (or more) staves of one part, with one stem through all of them (Donizetti,
 * Il Barcaiolo piano m3-75: the right hand's afterbeats, two notes on the upper staff and one on the lower).
 *
 * The reader gives each staff its part of the chord as a voice entry of its own (VoiceGenerator.continueChordInStaffEntry(),
 * {@link VoiceEntry.ChordPartOf}), and each part was drawn as a chord: with a stem, a flag and a beam of its own, which reads
 * as two hands. Now the part at the stem's end (tipPart(), the upper staff's for a stem up) has the chord's stem end, flag or
 * beam; the other parts have no flag and no beam, and the drawer lengthens their stem to the tip part's noteheads
 * (VexFlowMusicSheetDrawer.prepareCrossStaffChordStems()). Same rule as osmd-dart (cross_staff_chord.dart).
 */
export class CrossStaffChord {
    /** The parts of the voice entry's chord, the top staff's first, or none if it is not a chord on several staves drawn with
     *  one stem: grace notes, chords without a stem (whole notes, `<stem>none`), chords in a tremolo between two notes (their
     *  stems go to the strokes), chords with a part that is not shown, and chords whose parts have different XML stems keep a
     *  stem per staff. */
    public static partsOf(voiceEntry: VoiceEntry): VoiceEntry[] {
        const main: VoiceEntry = voiceEntry?.ChordPartOf ?? voiceEntry;
        if (!main || main.ChordParts.length === 0 || main.IsGrace) {
            return [];
        }
        const parts: VoiceEntry[] = [main, ...main.ChordParts];
        const staves: Set<Staff> = new Set<Staff>();
        let xmlStem: StemDirectionType = undefined;
        for (const part of parts) {
            const staff: Staff = part.Notes[0]?.ParentStaff;
            if (!staff || staves.has(staff)) {
                return [];
            }
            staves.add(staff);
            const stem: StemDirectionType = part.StemDirectionXml ?? StemDirectionType.Undefined;
            if (stem === StemDirectionType.Up || stem === StemDirectionType.Down) {
                if (xmlStem !== undefined && xmlStem !== stem) {
                    return [];
                }
                xmlStem = stem;
            } else if (stem !== StemDirectionType.Undefined) {
                return [];
            }
            if (!part.Notes.some(note => note.PrintObject)) {
                return [];
            }
            for (const note of part.Notes) {
                if (note.isRest() || CrossStaffChord.typeLength(note) >= 1 || note.TremoloInfo?.tremoloBetweenNotes) {
                    return [];
                }
            }
        }
        return parts.sort((a, b) => CrossStaffChord.staffIndex(a) - CrossStaffChord.staffIndex(b));
    }

    private static typeLength(note: Note): number {
        const length: number = note.TypeLength?.RealValue;
        return length > 0 ? length : note.Length.RealValue;
    }

    private static staffIndex(part: VoiceEntry): number {
        const staff: Staff = part.Notes[0].ParentStaff;
        return staff.ParentInstrument.Staves.indexOf(staff);
    }

    /** The stem direction of the voice entry's chord, the same for all its parts: the XML's of any of them, else up.
     *  Undefined if not such a chord. */
    public static stemDirection(voiceEntry: VoiceEntry): StemDirectionType {
        const parts: VoiceEntry[] = CrossStaffChord.partsOf(voiceEntry);
        if (parts.length === 0) {
            return undefined;
        }
        return parts.some(part => part.StemDirectionXml === StemDirectionType.Down) ? StemDirectionType.Down : StemDirectionType.Up;
    }

    /** The part of the voice entry's chord at the end of the stem: the top staff's for a stem up, the bottom staff's for a stem
     *  down. Undefined if not such a chord. */
    public static tipPart(voiceEntry: VoiceEntry): VoiceEntry {
        const parts: VoiceEntry[] = CrossStaffChord.partsOf(voiceEntry);
        if (parts.length === 0) {
            return undefined;
        }
        return CrossStaffChord.stemDirection(voiceEntry) === StemDirectionType.Down ? parts[parts.length - 1] : parts[0];
    }

    /** Whether the voice entry is a part of such a chord whose stem goes on to the tipPart() on another staff: without a flag
     *  or a beam. */
    public static isTailPart(voiceEntry: VoiceEntry): boolean {
        const tip: VoiceEntry = CrossStaffChord.tipPart(voiceEntry);
        return tip !== undefined && tip !== voiceEntry;
    }

    /** The next part of the voice entry's chord on the way of its stem to the tipPart(); undefined if it isn't a tail part. */
    public static nextPart(voiceEntry: VoiceEntry): VoiceEntry {
        if (!CrossStaffChord.isTailPart(voiceEntry)) {
            return undefined;
        }
        const parts: VoiceEntry[] = CrossStaffChord.partsOf(voiceEntry);
        const up: boolean = CrossStaffChord.stemDirection(voiceEntry) === StemDirectionType.Up;
        return parts[parts.indexOf(voiceEntry) + (up ? -1 : 1)];
    }

    /** The note that stands for the note's chord in its beam: one of the tipPart(), where the beam meets the stem. The note
     *  itself if it isn't in a chord on several staves. */
    public static beamNoteOf(note: Note): Note {
        const tip: VoiceEntry = CrossStaffChord.tipPart(note.ParentVoiceEntry);
        if (!tip || tip === note.ParentVoiceEntry) {
            return note;
        }
        return tip.Notes.find(n => n.NoteBeam === note.NoteBeam) ?? tip.Notes[0];
    }
}
