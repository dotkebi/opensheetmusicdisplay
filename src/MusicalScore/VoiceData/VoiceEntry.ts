import { AccidentalEnum } from "../../Common/DataObjects/Pitch";
import {Fraction} from "../../Common/DataObjects/Fraction";
import {Voice} from "./Voice";
import {SourceStaffEntry} from "./SourceStaffEntry";
import {Note} from "./Note";
import {LyricsEntry} from "./Lyrics/LyricsEntry";
import {TechnicalInstruction} from "./Instructions/TechnicalInstruction";
import {OrnamentContainer} from "./OrnamentContainer";
import { Dictionary } from "typescript-collections";
import {Arpeggio} from "./Arpeggio";
import { Articulation } from "./Articulation";
import { PlacementEnum } from "./Expressions/AbstractExpression";
import { Slur } from "./Expressions/ContinuousExpressions/Slur";

/**
 * A [[VoiceEntry]] contains the notes in a voice at a timestamp.
 */
export class VoiceEntry {
    public graceBracket: number = 0;
    public centerRestFermata: boolean = false;
    /**
     *
     * @param timestamp The relative timestamp within the source measure.
     * @param parentVoice
     * @param parentSourceStaffEntry
     * @param isGrace States whether the VoiceEntry has (only) grace notes.
     * @param graceNoteSlash States whether the grace note(s) have a slash (Acciaccatura, played before the beat)
     */
    constructor(timestamp: Fraction, parentVoice: Voice, parentSourceStaffEntry: SourceStaffEntry,
                isGrace: boolean = false, graceNoteSlash: boolean = false, graceSlur: boolean = false) {
        this.timestamp = timestamp;
        this.parentVoice = parentVoice;
        this.parentSourceStaffEntry = parentSourceStaffEntry;
        this.isGrace = isGrace;
        this.graceAfterMainNote = false;
        this.graceNoteSlash = graceNoteSlash;
        this.graceSlur = graceSlur;

        // add currentVoiceEntry to staff entry:
        if (parentSourceStaffEntry !== undefined) {
            const list: VoiceEntry[] = parentSourceStaffEntry.VoiceEntries;
            if (list.indexOf(this) === -1) {
                list.push(this);
            }
        }
    }

    private parentVoice: Voice;
    private parentSourceStaffEntry: SourceStaffEntry;
    private timestamp: Fraction;
    private notes: Note[] = [];
    private isGrace: boolean;
    /** States whether the grace notes come after a main note (at end of measure). */
    private graceAfterMainNote: boolean;
    private graceNoteSlash: boolean;
    private graceSlur: boolean; // TODO grace slur system could be refined to be non-binary
    /** The placement attribute of the grace slur's start in the XML (NotYetDefined if not given). */
    private graceSlurPlacement: PlacementEnum = PlacementEnum.NotYetDefined;
    private articulations: Articulation[] = [];
    private technicalInstructions: TechnicalInstruction[] = [];
    private lyricsEntries: Dictionary<string, LyricsEntry> = new Dictionary<string, LyricsEntry>();
    /** The verse numbers of the <lyric> nodes of this note that hold only an <extend> (continue or stop) and no text: the
     *  melisma of the verse's previous syllable goes on over this note. Read for every note, used for a grace note, whose
     *  extend would otherwise be lost: it shares the staff entry of the next syllable's note (see
     *  MusicSheetCalculator.calculateLyricExtend()). */
    private extendOnlyLyricVerses: string[] = [];
    /** The Arpeggio consisting of this VoiceEntry's notes. Undefined if no arpeggio exists. */
    private arpeggio: Arpeggio;
    /** The end notes of a bracket before a chord that is played together, not arpeggiated (<non-arpeggiate>, usually the top and
     *  the bottom note). They may belong to other voices, or to the other staff of the instrument (Elgar, Romance Op. 62, piano
     *  m4: from the right hand's C4 down to the left hand's D3): their voice entries share this list, and the bracket is drawn
     *  once, at the first note's, see VexFlowMeasure.createNonArpeggiateBracket(). Undefined if there is none. */
    public NonArpeggiateNotes: Note[];
    /** Whether a thin curve like an opening parenthesis is printed before the chord, from its lowest to its highest note
     *  (<other-notation type="single">(</other-notation> on one of its notes; Chopin, Cello Sonata Op. 65 II, cello m107-108).
     *  Drawn like the bracket of NonArpeggiateNotes, over this entry's notes. */
    public ChordParenthesis: boolean = false;
    /** MusicXML <non-arpeggiate number="n">, undefined if not given. Only used while reading, to group the notes. */
    public NonArpeggiateXmlNumber: string;
    private ornamentContainer: OrnamentContainer;
    /** Preserve the owning head when above and below signs share a chord. */
    public writtenTrills?: Map<Note, OrnamentContainer>;
    public stealPreviousPercent?: number;
    /** How far right of the other voices' notes on the staff at the same time the score sets this entry's notes (relative-x),
     *  in staff spaces: beside them, not sharing a head or a stem. Undefined if not, see InstrumentReader.readBesideShifts(). */
    public besideShift?: number;
    /** The <accidental-mark>s directly in the note's <notations>, not in <ornaments>: editorial accidentals drawn above or
     *  below the note (Saint-Saëns, Bassoon Sonata Op. 168: an accidental printed over the note). Those in <ornaments> belong
     *  to the ornament (OrnamentContainer.AccidentalAbove). */
    public AccidentalMarks: AccidentalMark[] = [];
    private wantedStemDirection: StemDirectionType = StemDirectionType.Undefined;
    /** Stem direction specified in the xml stem element. */
    private stemDirectionXml: StemDirectionType = StemDirectionType.Undefined;
    private stemDirection: StemDirectionType = StemDirectionType.Undefined;
    /** Color of the stem given in XML. RGB Hexadecimal, like #00FF00. */
    private stemColorXml: string;
    /** Color of the stem currently set. RGB Hexadecimal, like #00FF00. */
    private stemColor: string;

    public get ParentSourceStaffEntry(): SourceStaffEntry {
        return this.parentSourceStaffEntry;
    }
    /** Moves the voice entry to another staff entry, e.g. grace notes after their main note into the main note's staff entry
     * (InstrumentReader.attachGraceNotesAfterMainNote). Also re-parents its notes. Doesn't change the staff entries' VoiceEntries lists. */
    public set ParentSourceStaffEntry(value: SourceStaffEntry) {
        this.parentSourceStaffEntry = value;
        for (const note of this.notes) {
            note.ParentStaffEntry = value;
        }
    }
    public get ParentVoice(): Voice {
        return this.parentVoice;
    }
    public get Timestamp(): Fraction {
        return this.timestamp;
    }
    public set Timestamp(value: Fraction) {
        this.timestamp = value;
    }
    public get Notes(): Note[] {
        return this.notes;
    }
    public get IsGrace(): boolean {
        return this.isGrace;
    }
    public set IsGrace(value: boolean) {
        this.isGrace = value;
    }
    public get GraceAfterMainNote(): boolean {
        return this.graceAfterMainNote;
    }
    public get ExtendOnlyLyricVerses(): string[] {
        return this.extendOnlyLyricVerses;
    }
    public set GraceAfterMainNote(value: boolean) {
        this.graceAfterMainNote = value;
    }
    public get GraceNoteSlash(): boolean {
        return this.graceNoteSlash;
    }
    public set GraceNoteSlash(value: boolean) {
        this.graceNoteSlash = value;
    }
    /** Whether the XML marks a slur on this grace note (see DrawsGraceGroupSlur). */
    public get GraceSlur(): boolean {
        return this.graceSlur;
    }
    public set GraceSlur(value: boolean) {
        this.graceSlur = value;
    }
    /** Whether this grace note's group draws its own arc to the main note.
     *  A grace note's slur is read like any other slur (see VoiceGenerator). Only a slur that ends on the group's main note
     *  stays the group's arc (see Slur.isGraceGroupSlur); one to a later note is a GraphicalSlur instead. A slur mark without
     *  a matching stop keeps the former group arc. The slur can also start at another note of a grace chord than the first one,
     *  which GraceSlur is read from (Herbert, Thine Alone, piano m40). As osmd_dart VoiceEntry.drawsGraceGroupSlur.
     */
    public get DrawsGraceGroupSlur(): boolean {
        let resolved: boolean = false;
        for (const note of this.notes) {
            for (const slur of note.NoteSlurs) {
                resolved = true;
                if (slur.StartNote === note && slur.isGraceGroupSlur()) {
                    return true;
                }
            }
        }
        return this.graceSlur && !resolved;
    }
    /** The note of the main chord a slur of the XML runs to from this grace note, where the XML writes its end on another note
     *  than the chord's first one (the one a slur to the chord as a whole is written on); undefined otherwise.
     *  As osmd_dart VoiceEntry.graceGroupSlurEndNote. */
    public get GraceGroupSlurEndNote(): Note {
        for (const note of this.notes) {
            const slur: Slur = note.NoteSlurs.find((s: Slur) => s.StartNote === note && s.isGraceGroupSlur());
            if (slur) {
                return slur.EndNote !== slur.EndNote.ParentVoiceEntry.Notes[0] ? slur.EndNote : undefined;
            }
        }
        return undefined;
    }
    /** Whether a slur of the XML runs from this grace note to its group's main note: the group's arc starts here.
     *  As osmd_dart VoiceEntry.startsGraceGroupSlur. */
    public get StartsGraceGroupSlur(): boolean {
        return this.notes.some((note: Note) => note.NoteSlurs.some((slur: Slur) => slur.StartNote === note && slur.isGraceGroupSlur()));
    }
    /** Whether a slur the XML gives this placement runs from this grace note to its group's main note (see Slur.isGraceGroupSlur).
     *  As osmd_dart VoiceEntry.hasGraceGroupSlur. */
    public hasGraceGroupSlur(placement: PlacementEnum): boolean {
        return this.notes.some((note: Note) => note.NoteSlurs.some((slur: Slur) =>
            slur.StartNote === note && slur.PlacementXml === placement && slur.isGraceGroupSlur()));
    }
    /** The side of the group's arc in the XML: of this grace note's slur to the group's main note, where it was of the first slur
     *  that starts here. That can be a longer one on the other side, and the arc was then drawn on both sides (Kalliwoda,
     *  Six Nocturnes Op. 186 I, viola m13 and m15: a slur above on to the next notes, one below to the main note). As osmd_dart. */
    public get GraceSlurPlacement(): PlacementEnum {
        for (const note of this.notes) {
            const slur: Slur = note.NoteSlurs.find((s: Slur) => s.StartNote === note && s.isGraceGroupSlur());
            if (slur) {
                return slur.PlacementXml;
            }
        }
        return this.graceSlurPlacement;
    }
    public set GraceSlurPlacement(value: PlacementEnum) {
        this.graceSlurPlacement = value;
    }
    private chordPartOf: VoiceEntry;
    private chordParts: VoiceEntry[] = [];
    /** The chord this voice entry is a part of: a chord with notes on several staves (<chord/> with another <staff>) has a voice
     *  entry per staff, and those after the first refer to it (VoiceGenerator.continueChordInStaffEntry()). Undefined for any
     *  other voice entry, also for one of the same voice at the same time on another staff after a <backup>. */
    public get ChordPartOf(): VoiceEntry {
        return this.chordPartOf;
    }
    public set ChordPartOf(value: VoiceEntry) {
        if (this.chordPartOf) {
            this.chordPartOf.chordParts = this.chordPartOf.chordParts.filter(part => part !== this);
        }
        this.chordPartOf = value;
        value?.chordParts.push(this);
    }
    /** The parts of this chord on other staves than its first note's, see ChordPartOf. */
    public get ChordParts(): VoiceEntry[] {
        return this.chordParts;
    }
    public get Articulations(): Articulation[] {
        return this.articulations;
    }
    public set Articulations(value: Articulation[]) {
        this.articulations = value;
    }
    public get TechnicalInstructions(): TechnicalInstruction[] {
        return this.technicalInstructions;
    }
    public get LyricsEntries(): Dictionary<string, LyricsEntry> {
        return this.lyricsEntries;
    }
    public get Arpeggio(): Arpeggio {
        return this.arpeggio;
    }
    public set Arpeggio(value: Arpeggio) {
        this.arpeggio = value;
    }
    public get OrnamentContainer(): OrnamentContainer {
        return this.ornamentContainer;
    }
    public set OrnamentContainer(value: OrnamentContainer) {
        this.ornamentContainer = value;
    }

    // WantedStemDirection provides the stem direction to VexFlow in case of more than 1 voice
    // for optimal graphical appearance
    public set WantedStemDirection(value: StemDirectionType) {
        this.wantedStemDirection = value;
    }
    public get WantedStemDirection(): StemDirectionType {
        return this.wantedStemDirection;
    }
    public set StemDirectionXml(value: StemDirectionType) {
        this.stemDirectionXml = value;
    }
    public get StemDirectionXml(): StemDirectionType {
        return this.stemDirectionXml;
    }
    // StemDirection holds the actual value of the stem
    public set StemDirection(value: StemDirectionType) {
        this.stemDirection = value;
    }
    public get StemDirection(): StemDirectionType {
        return this.stemDirection;
    }
    public get StemColorXml(): string {
        return this.stemColorXml;
    }
    public set StemColorXml(value: string) {
        this.stemColorXml = value;
    }
    public get StemColor(): string {
        return this.stemColor;
    }
    public set StemColor(value: string) {
        this.stemColor = value;
    }

    public hasArticulation(articulation: Articulation): boolean {
        for (const existingArticulation of this.articulations) {
            if (existingArticulation.Equals(articulation)) {
                return true;
            }
        }
        return false;
    }
    public static isSupportedArticulation(articulation: ArticulationEnum): boolean {
        switch (articulation) {
            case ArticulationEnum.accent:
            case ArticulationEnum.strongaccent:
            case ArticulationEnum.softaccent:
            case ArticulationEnum.invertedstrongaccent:
            case ArticulationEnum.staccato:
            case ArticulationEnum.staccatissimo:
            case ArticulationEnum.spiccato:
            case ArticulationEnum.tenuto:
            case ArticulationEnum.fermata:
            case ArticulationEnum.invertedfermata:
            case ArticulationEnum.breathmark:
            case ArticulationEnum.caesura:
            case ArticulationEnum.lefthandpizzicato:
            case ArticulationEnum.naturalharmonic:
            case ArticulationEnum.snappizzicato:
            case ArticulationEnum.upbow:
            case ArticulationEnum.downbow:
            case ArticulationEnum.bend:
            case ArticulationEnum.scoop: // a straight line into the note, VexFlowMeasure.drawScoops()
                return true;
            default:
                return false;
        }
    }
    public hasTie(): boolean {
        for (let idx: number = 0, len: number = this.Notes.length; idx < len; ++idx) {
            const note: Note = this.Notes[idx];
            if (note.NoteTie) { return true; }
        }
        return false;
    }
    public hasSlur(): boolean {
        for (let idx: number = 0, len: number = this.Notes.length; idx < len; ++idx) {
            const note: Note = this.Notes[idx];
            if (note.NoteSlurs.length > 0) { return true; }
        }
        return false;
    }
    public isStaccato(): boolean {
        for (const articulation of this.Articulations) {
            if (articulation.articulationEnum === ArticulationEnum.staccato) {
                return true;
            }
        }
        return false;
    }
    public isAccent(): boolean {
        for (const articulation of this.Articulations) {
            if (articulation.articulationEnum === ArticulationEnum.accent || articulation.articulationEnum === ArticulationEnum.strongaccent) {
                return true;
            }
        }
        return false;
    }
    public getVerseNumberForLyricEntry(lyricsEntry: LyricsEntry): string {
        let verseNumber: string = "1";
        this.lyricsEntries.forEach((key: string, value: LyricsEntry): void => {
            if (lyricsEntry === value) {
                verseNumber = key;
            }
        });
        return verseNumber;
    }
}

export enum ArticulationEnum {
    accent,
    strongaccent,
    softaccent,
    marcatoup,
    marcatodown,
    invertedstrongaccent,
    staccato,
    staccatissimo,
    spiccato,
    tenuto,
    fermata,
    invertedfermata,
    breathmark,
    caesura,
    lefthandpizzicato,
    naturalharmonic,
    snappizzicato,
    upbow,
    downbow,
    scoop,
    plop,
    doit,
    falloff,
    stress,
    unstress,
    detachedlegato,
    otherarticulation,
    bend
}

/** An <accidental-mark> of a note outside <ornaments>, see VoiceEntry.AccidentalMarks. */
export interface AccidentalMark {
    accidental: AccidentalEnum;
    /** The MusicXML value, e.g. "sharp-sharp", which accidental doesn't tell apart from "double-sharp". */
    accidentalXml: string;
    placement: PlacementEnum;
}

export enum StemDirectionType {
    Undefined = -1,
    Up = 0,
    Down = 1,
    None = 2,
    Double = 3
}
