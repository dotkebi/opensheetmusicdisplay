import Vex from "vexflow";
import VF = Vex.Flow;
import {ClefEnum} from "../../VoiceData/Instructions/ClefInstruction";
import {ClefInstruction} from "../../VoiceData/Instructions/ClefInstruction";
import {Glissando} from "../../VoiceData/Glissando";
import {Pitch} from "../../../Common/DataObjects/Pitch";
import {Fraction} from "../../../Common/DataObjects/Fraction";
import {RhythmInstruction} from "../../VoiceData/Instructions/RhythmInstruction";
import {RhythmSymbolEnum} from "../../VoiceData/Instructions/RhythmInstruction";
import {KeyInstruction} from "../../VoiceData/Instructions/KeyInstruction";
import {KeyEnum} from "../../VoiceData/Instructions/KeyInstruction";
import {AccidentalEnum} from "../../../Common/DataObjects/Pitch";
import {NoteEnum} from "../../../Common/DataObjects/Pitch";
import {VexFlowGraphicalNote} from "./VexFlowGraphicalNote";
import { TabRhythmDot } from "./TabRhythmDot";
import {GraphicalNote} from "../GraphicalNote";
import { GraphicalSlur } from "../GraphicalSlur";
import {SystemLinesEnum} from "../SystemLinesEnum";
import {FontStyles} from "../../../Common/Enums/FontStyles";
import {Fonts} from "../../../Common/Enums/Fonts";
import {OutlineAndFillStyleEnum, OUTLINE_AND_FILL_STYLE_DICT} from "../DrawingEnums";
import { log } from "../../../Common/Logging";
import { ArticulationEnum, StemDirectionType, VoiceEntry } from "../../VoiceData/VoiceEntry";
import { SourceStaffEntry } from "../../VoiceData/SourceStaffEntry";
import { BreathMarkValue } from "../../VoiceData/Articulation";
import { SourceMeasure } from "../../VoiceData/SourceMeasure";
import { Articulation } from "../../VoiceData/Articulation";
import { SystemLinePosition } from "../SystemLinePosition";
import { GraphicalVoiceEntry } from "../GraphicalVoiceEntry";
import { OrnamentEnum, OrnamentContainer } from "../../VoiceData/OrnamentContainer";
import { Notehead, NoteHeadShape } from "../../VoiceData/Notehead";
import { VexFlowChordParenthesis, VexFlowNoteheadParenthesis } from "./VexFlowNoteheadParenthesis";
import { VexFlowAccidentalMark } from "./VexFlowAccidentalMark";
import { VexFlowHarmonicGlyph } from "./VexFlowHarmonicGlyph";
import { OtherTechnical } from "../../VoiceData/OtherTechnical";
import { VexFlowTremoloStaccato } from "./VexFlowTremoloStaccato";
import { unitInPixels, VexFlowMusicSheetDrawer } from "./VexFlowMusicSheetDrawer";
import { EngravingRules } from "../EngravingRules";
import { Note, TremoloBetweenNotes, TremoloInfo } from "../../../MusicalScore/VoiceData/Note";
import StaveNote = VF.StaveNote;
import { ArpeggioType } from "../../VoiceData/Arpeggio";
import { TabNote } from "../../VoiceData/TabNote";
import { PlacementEnum } from "../../VoiceData/Expressions/AbstractExpression";
import { Slur } from "../../VoiceData/Expressions/ContinuousExpressions/Slur";
import { GraphicalStaffEntry } from "../GraphicalStaffEntry";
import { GraphicalLyricEntry } from "../GraphicalLyricEntry";
import { GraphicalMeasure } from "../GraphicalMeasure";
import { Staff } from "../../VoiceData/Staff";
import { VexFlowStaffEntry } from "./VexFlowStaffEntry";
import { CrossStaffChord } from "./CrossStaffChord";
import { VexFlowVoiceEntry } from "./VexFlowVoiceEntry";
import { CollectionUtil } from "../../../Util/CollectionUtil";

/**
 * Helper class, which contains static methods which actually convert
 * from OSMD objects to VexFlow objects.
 */
export class VexFlowConverter {
    /** Sets VexFlow's page-wide settings to the given rules: the scale of the note glyphs (VexFlowDefaultNotationFontScale), the
     *  widths of the staff lines and the stems, and the font of the glyphs (DefaultVexFlowNoteFont, from VexFlow 3 on).
     *  VexFlow has them once per page (Vex.Flow.*), shared by all OSMD instances, and reads them when notes and staves are created,
     *  formatted and drawn. So every OSMD instance sets them before it creates its graphical sheet, before each layout and before
     *  it draws: otherwise an instance would use the values of the instance rendered before it (or VexFlow's defaults).
     */
    public static applyRulesToVexFlow(rules: EngravingRules): void {
        const flow: any = Vex.Flow;
        // the font of the glyphs: every value sets its stack (also Bravura, after another instance set Gonville).
        //   VexFlow 1.x has one font and no font stacks (no Vex.Flow.Fonts).
        const fonts: any = flow.Fonts;
        if (fonts) {
            switch (rules.DefaultVexFlowNoteFont?.toLowerCase()) {
                case "gonville":
                    flow.DEFAULT_FONT_STACK = [fonts.Gonville, fonts.Bravura, fonts.Custom];
                    break;
                case "petaluma":
                    flow.DEFAULT_FONT_STACK = [fonts.Petaluma, fonts.Gonville, fonts.Bravura];
                    break;
                default: // Bravura, VexFlow's default from 3.0 on (more cursive, bold)
                    flow.DEFAULT_FONT_STACK = [fonts.Bravura, fonts.Gonville, fonts.Custom];
            }
        }
        // sizing defaults in VexFlow
        flow.STAVE_LINE_THICKNESS = rules.StaffLineWidth * unitInPixels;
        flow.STEM_WIDTH = rules.StemWidth * unitInPixels;
        // sets scale/size of notes/rest notes:
        flow.DEFAULT_NOTATION_FONT_SCALE = rules.VexFlowDefaultNotationFontScale; // default 39
        flow.DEFAULT_TAB_FONT_SCALE = rules.VexFlowDefaultTabFontScale; // default 39 // TODO doesn't seem to do anything
    }

    /** XML accidental parentheses/brackets are handled before formatting, at normal accidental scale. */
    public static readonly HasXmlAccidentalParentheses: boolean = true;
    /**
     * Mapping from numbers of alterations on the key signature to major keys
     * @type {[alterationsNo: number]: string; }
     */
    private static majorMap: {[_: number]: string } = {
        "-1": "F", "-2": "Bb", "-3": "Eb", "-4": "Ab", "-5": "Db", "-6": "Gb", "-7": "Cb", "-8": "Fb",
        "0": "C", "1": "G", "2": "D", "3": "A", "4": "E", "5": "B", "6": "F#", "7": "C#", "8": "G#"
    };
    /**
     * Mapping from numbers of alterations on the key signature to minor keys
     * @type {[alterationsNo: number]: string; }
     */
    private static minorMap: {[_: number]: string } = {
        "-1": "D", "-2": "G", "-3": "C", "-4": "F", "-5": "Bb", "-6": "Eb", "-7": "Ab", "-8": "Db",
        "0": "A", "1": "E", "2": "B", "3": "F#", "4": "C#", "5": "G#", "6": "D#", "7": "A#", "8": "E#"
    };

    /**
     * Convert a fraction to Vexflow string durations.
     * A duration like 5/16 (5 16th notes) can't be represented by a single (dotted) note,
     *   so we need to return multiple durations (e.g. for 5/16th ghost notes).
     * Currently, for a dotted quarter ghost note, we return a quarter and an eighth ghost note.
     *   We could return a dotted quarter instead, but then the code would need to distinguish between
     *   notes that can be represented as dotted notes and notes that can't, which would complicate things.
     *   We could e.g. add a parameter "allowSingleDottedNote" which makes it possible to return single dotted notes instead.
     * But currently, this is only really used for Ghost notes, so it doesn't make a difference visually.
     *   (for other uses like StaveNotes, we calculate the dots separately)
     * @param fraction a fraction representing the duration of a note
     * @returns {string[]} Vexflow note type strings (e.g. "h" = half note)
     */
    public static durations(fraction: Fraction, isTuplet: boolean): string[] {
        const durations: string[] = [];
        const remainingFraction: Fraction = fraction.clone();
        while (remainingFraction.RealValue > 0.0001) { // essentially > 0, but using a small delta to prevent infinite loop
            const dur: number = remainingFraction.RealValue;
            // TODO consider long (dur=4) and maxima (dur=8), though Vexflow doesn't seem to support them
            if (dur >= 2) { // Breve
                durations.push("1/2");
                remainingFraction.Sub(new Fraction(2, 1));
            } else if (dur >= 1) {
                durations.push("w");
                remainingFraction.Sub(new Fraction(1, 1));
            } else if (dur < 1 && dur >= 0.5) {
                // change to the next higher straight note to get the correct note display type
                if (isTuplet && dur > 0.5) {
                    return ["w"];
                } else {
                    durations.push("h");
                    remainingFraction.Sub(new Fraction(1, 2));
                }
            } else if (dur < 0.5 && dur >= 0.25) {
                // change to the next higher straight note to get the correct note display type
                if (isTuplet && dur > 0.25) {
                    return ["h"];
                } else {
                    durations.push("q");
                    remainingFraction.Sub(new Fraction(1, 4));
                }
            } else if (dur < 0.25 && dur >= 0.125) {
                // change to the next higher straight note to get the correct note display type
                if (isTuplet && dur > 0.125) {
                    return ["q"];
                } else {
                    durations.push("8");
                    remainingFraction.Sub(new Fraction(1, 8));
                }
            } else if (dur < 0.125 && dur >= 0.0625) {
                // change to the next higher straight note to get the correct note display type
                if (isTuplet && dur > 0.0625) {
                    return ["8"];
                } else {
                    durations.push("16");
                    remainingFraction.Sub(new Fraction(1, 16));
                }
            } else if (dur < 0.0625 && dur >= 0.03125) {
                // change to the next higher straight note to get the correct note display type
                if (isTuplet && dur > 0.03125) {
                    return ["16"];
                } else {
                    durations.push("32");
                    remainingFraction.Sub(new Fraction(1, 32));
                }
            } else if (dur < 0.03125 && dur >= 0.015625) {
                // change to the next higher straight note to get the correct note display type
                if (isTuplet && dur > 0.015625) {
                    return ["32"];
                } else {
                    durations.push("64");
                    remainingFraction.Sub(new Fraction(1, 64));
                }
            } else {
                if (isTuplet) {
                    // a 128th in a tuplet is shorter than 1/128 (e.g. 18 in the time of 16), and has five beams, not four
                    return [dur > 0.0078125 ? "64" : "128"];
                } else {
                    durations.push("128");
                    remainingFraction.Sub(new Fraction(1, 128));
                }
            }
        }
        //   if (isTuplet) {
        //     dots = 0; // TODO (different) calculation?
        //   } else {
        //     dots = fraction.calculateNumberOfNeededDots();
        //   }
        return durations;
    }

    /**
     * Takes a Pitch and returns a string representing a VexFlow pitch,
     * which has the form "b/4", plus its alteration (accidental)
     * @param pitch
     * @returns {string[]}
     */
    public static pitch(pitch: Pitch, isRest: boolean, clef: ClefInstruction,
                        notehead: Notehead = undefined, octaveOffsetGiven: number = undefined): [string, string, ClefInstruction] {
        //FIXME: The octave seems to need a shift of three?
        //FIXME: Also rests seem to use different offsets depending on the clef.
        let octaveOffset: number = octaveOffsetGiven;
        if (octaveOffsetGiven === undefined) {
            octaveOffset = 3;
        }
        if (isRest && octaveOffsetGiven === undefined) {
            octaveOffset = 0;
            if (clef.ClefType === ClefEnum.C || clef.ClefType === ClefEnum.F) {
                // The line of the rest's display position on this clef. Upstream's two octaves put it four lines too high
                //   on the alto clef, three on the tenor clef (Saint-Saens, Le Cygne, cello m28) and one on the bass clef
                //   (Kern, Ol' Man River, piano left hand m15). As osmd-dart.
                pitch = VexFlowConverter.restToNotePitch(pitch, clef);
            }
            // TODO the pitch for rests will be the start position, for eights rests it will be the bottom point
            // maybe we want to center on the display position instead of having the bottom there?
        }
        const fund: string = NoteEnum[pitch.FundamentalNote].toLowerCase();
        const acc: string = Pitch.accidentalVexflow(pitch.Accidental);
        const octave: number = pitch.Octave - clef.OctaveOffset + octaveOffset;
        let noteheadCode: string = "";
        if (notehead) {
            noteheadCode = this.NoteHeadCode(notehead);
        }
        return [fund + "n/" + octave + noteheadCode, acc, clef];
    }

    /** The pitch whose key puts a rest where `pitch` is on a staff with `clef`:
     * a rest's StaveNote gets no clef, so VexFlow reads its key on the treble lines.
     * The pitch moves up by the clef's VexFlow line shift, two note names a line
     * (alto 6, tenor 8, bass 12, french -2), without accidental.
     * Upstream added two octaves for every C and F clef, an octave too high for the alto clef:
     * Wolf, Italian Serenade, viola m16 (3/8, B3 eighth - eighth rest - B3 eighth under one beam, stems up)
     * had the rest above the staff in the beam, the print has it in the staff;
     * a third too high for the bass clef (on the note before it, cello m16).
     */
    public static restToNotePitch(pitch: Pitch, clef: ClefInstruction): Pitch {
        const lineShift: number = (VF as any).clefProperties(VexFlowConverter.Clef(clef).type).line_shift;
        const names: NoteEnum[] = Pitch.pitchEnumValues;
        const index: number = names.indexOf(pitch.FundamentalNote) + Math.round(lineShift * 2);
        const length: number = names.length;
        return new Pitch(names[((index % length) + length) % length], pitch.Octave + Math.floor(index / length), AccidentalEnum.NONE);
    }

    /** returns the Vexflow code for a note head. Some are still unsupported, see Vexflow/tables.js */
    public static NoteHeadCode(notehead: Notehead): string {
        const codeStart: string = "/";
        const codeFilled: string = notehead.Filled ? "2" : "1"; // filled/unfilled notehead code in most vexflow glyphs
        switch (notehead.Shape) {
            case NoteHeadShape.NORMAL:
                // A normal head only gets a Notehead object when the XML gives filled="yes|no". The fill is ignored and
                // VexFlow draws the duration's head: an open head on a quarter or shorter, or a black one on a half note,
                // doesn't exist in common notation. Exporters write it for a unison of two voices sharing one head
                // (Dichterliebe01 m26, left hand: a 16th C#3 filled="no" on a half note C#3), but a white and a black
                // head aren't merged into one: each note keeps its own head, side by side (decision 2026-11-11).
                return "";
            case NoteHeadShape.NONE:
                return ""; // none noteheads are invisible, handled via transparency
            case NoteHeadShape.DIAMOND:
                return codeStart + "D" + codeFilled;
            case NoteHeadShape.TRIANGLE:
                return codeStart + "T" + codeFilled;
            case NoteHeadShape.TRIANGLE_INVERTED:
                return codeStart + "TI";
            case NoteHeadShape.X:
                return codeStart + "X" + codeFilled;
            case NoteHeadShape.CIRCLEX:
                return codeStart + "X3";
            case NoteHeadShape.RECTANGLE:
                return codeStart + "R" + codeFilled;
            case NoteHeadShape.SQUARE:
                return codeStart + "S" + codeFilled;
            case NoteHeadShape.SLASH:
                return ""; // slash is specified at end of duration string in Vexflow
            default:
                return "";
        }
    }

    public static GhostNotes(frac: Fraction): VF.GhostNote[] {
        if (!Number.isFinite(frac.RealValue) || frac.RealValue <= 1e-12) {
            return [];
        }
        const duration: string = VexFlowConverter.durations(frac, true)[0] ?? "128";
        // Fill the gap with a single ghost note whose ticks exactly match it. A gap can be a
        // tuplet member (e.g. a triplet eighth = 1/12), which is not a dyadic fraction and so
        // can't be represented exactly by standard note-value rests: decomposing it overshoots
        // (1/12 -> 1/16 + 1/64 + 1/128) and drifts the voice's accumulated ticks, breaking
        // vertical alignment with simultaneous notes in other voices (e.g. cross-staff tuplets).
        // Setting the ticks directly as an exact rational keeps the voice's resolution multiplier correct.
        const ghostNote: VF.GhostNote = new VF.GhostNote({
            duration,
        });
        // ticks = frac * VF.RESOLUTION, kept as an exact rational via VF.Fraction
        // (e.g. 1/12 -> 16384/12 -> 4096/3) so the voice's resolution multiplier stays correct.
        // Fraction keeps the whole part apart (WholeValue), so a gap of a whole note or more needs the expanded numerator.
        const vfTicks: VF.Fraction = ghostNote.getTicks();
        vfTicks.numerator = frac.GetExpandedNumerator() * VF.RESOLUTION;
        vfTicks.denominator = frac.Denominator;
        vfTicks.simplify();
        return [ghostNote];
    }

    /**
     * Adds the accidental of a note to the key of the given index of its VexFlow note.
     * @param accidental the accidental in VexFlowGraphicalNote.vfpitch, undefined for none
     */
    private static addAccidentals(vfnote: VF.StaveNote, note: VexFlowGraphicalNote, index: number, accidental: string): void {
        if (!accidental) {
            return;
        }
        // <accidental parentheses="yes"> or bracket="yes", e.g. a cautionary accidental.
        //   VexFlow has no brackets for accidentals, so bracketed ones are drawn in parentheses too.
        const sourceNote: Note = note.sourceNote;
        // A cue sharing a sounding head needs only the main note's printed accidental.
        if (sourceNote.IsCueNote && note.parentVoiceEntry.parentStaffEntry.graphicalVoiceEntries.some(other =>
            !other.parentVoiceEntry.IsGrace && other.notes.some(n => !n.sourceNote.IsCueNote &&
            n.sourceNote.PrintObject && n.sourceNote.Pitch?.OperatorEquals(sourceNote.Pitch) &&
            (n as VexFlowGraphicalNote).vfpitch?.[1] === accidental))) {
            return;
        }
        const inParentheses: boolean = sourceNote.AccidentalParenthesesXml || sourceNote.AccidentalBracketXml;
        if (accidental === "sharp-sharp") { // two separate sharp signs, not the double-sharp cross
            VexFlowConverter.addAccidental(vfnote, index, "#", inParentheses);
            VexFlowConverter.addAccidental(vfnote, index, "#");
        } else if (accidental === "natural-sharp") { // natural sign, then sharp sign (the first accidental added is drawn next to the notehead)
            VexFlowConverter.addAccidental(vfnote, index, "#", inParentheses);
            VexFlowConverter.addAccidental(vfnote, index, "n");
        } else if (accidental === "natural-flat") { // natural sign, then flat sign
            VexFlowConverter.addAccidental(vfnote, index, "b", inParentheses);
            VexFlowConverter.addAccidental(vfnote, index, "n");
        } else if (accidental === "###") { // triple sharp
            VexFlowConverter.addAccidental(vfnote, index, "##", inParentheses);
            VexFlowConverter.addAccidental(vfnote, index, "#");
        } else if (accidental === "bbs") { // triple flat
            VexFlowConverter.addAccidental(vfnote, index, "bb", inParentheses);
            VexFlowConverter.addAccidental(vfnote, index, "b");
        } else {
            VexFlowConverter.addAccidental(vfnote, index, accidental, inParentheses); // normal accidental
        }
    }

    /** Gives the VexFlow notes of a staff entry the accidentals its graphical notes have now (VexFlowGraphicalNote.vfpitch),
     *  in place of those they were created with. */
    public static renewAccidentals(staffEntry: GraphicalStaffEntry): void {
        for (const gve of staffEntry.graphicalVoiceEntries) {
            const vfnote: any = (gve as VexFlowVoiceEntry).vfStaveNote;
            if (!(vfnote instanceof VF.StaveNote) || vfnote.isRest()) {
                continue; // e.g. a tablature note, or no VexFlow note yet: StaveNote() adds the accidentals
            }
            // the accidentals first, as StaveNote() adds them
            const otherModifiers: any[] = (vfnote as any).modifiers.filter((modifier: any) => modifier.getCategory() !== "accidentals");
            (vfnote as any).modifiers = [];
            for (const note of gve.notes as VexFlowGraphicalNote[]) {
                VexFlowConverter.addAccidentals(vfnote, note, note.vfnoteIndex, note.vfpitch[1]);
            }
            (vfnote as any).modifiers.push(...otherModifiers);
        }
        // a grace note group keeps the width of its notes: it formats them again
        for (const gve of staffEntry.graphicalVoiceEntries) {
            for (const modifier of ((gve as VexFlowVoiceEntry).vfStaveNote as any)?.modifiers ?? []) {
                if (modifier.getCategory() === "gracenotegroups") {
                    modifier.formatter = new VF.Formatter();
                    modifier.preFormatted = false;
                }
            }
        }
    }

    /**
     * Adds an accidental to the key (note) of the given index of a VexFlow note.
     * @param inParentheses Draw the accidental in parentheses (a cautionary accidental).
     *   For an accidental made of two signs, only the one next to the notehead gets them,
     *   as VexFlow draws parentheses around a single accidental sign.
     */
    private static addAccidental(vfnote: VF.StaveNote, index: number, type: string, inParentheses: boolean = false): void {
        const accidental: VF.Accidental = new VF.Accidental(type);
        if (inParentheses) {
            // setAsCautionary() also makes the accidental smaller (font_scale 28 instead of 38).
            //   An accidental in parentheses keeps the size of the note's other accidentals.
            const fontScale: number = (accidental as any).render_options.font_scale;
            accidental.setAsCautionary();
            (accidental as any).render_options.font_scale = fontScale;
            (accidental as any).reset(); // recreate the accidental and parentheses glyphs with the font scale
        }
        // for grace notes, this makes the accidental smaller, including its parentheses (Accidental.setNote())
        vfnote.addAccidental(index, accidental);
    }

    /**
     * Whether a rest that is moved above (or below) the notes of the other voices of its staff entry would be moved towards
     * the staff of a note's voice, i.e. past a cross-staff note from that staff. MusicXML files usually number the voices of a part
     * with several staves by staff: 1-4 on the upper staff, 5-8 on the lower one, so voices 1 and 5 are the upper voices.
     * E.g. the notes of voice 1 that reach down into the lower staff are above the lower staff's voice 5,
     * so voice 5's rest doesn't go above them, between the staves. Neither does voice 2's rest go below the notes of voice 5
     * that reach up into the upper staff.
     * @param restVoiceId the voice of the rest
     * @param noteVoiceId the voice of a note in the rest's staff entry
     * @param restAbove whether the rest is moved above the other voices' notes (upper voice), or else below them
     * @param numberOfStaves the number of staves of the part
     * @returns true if the note's voice belongs to another staff of the part, on the side the rest would be moved to
     */
    private static restMovesTowardsStaffOfVoice(restVoiceId: number, noteVoiceId: number, restAbove: boolean, numberOfStaves: number): boolean {
        const restVoiceStaffIndex: number = Math.floor((restVoiceId - 1) / 4);
        const noteVoiceStaffIndex: number = Math.floor((noteVoiceId - 1) / 4);
        const isStaffIndex: (index: number) => boolean = (index: number): boolean => index >= 0 && index < numberOfStaves; // false for NaN
        if (!isStaffIndex(restVoiceStaffIndex) || !isStaffIndex(noteVoiceStaffIndex) || noteVoiceStaffIndex === restVoiceStaffIndex) {
            return false; // same staff, or voice numbers that don't follow the numbering by staff
        }
        return (noteVoiceStaffIndex < restVoiceStaffIndex) === restAbove;
    }

    /**
     * Whether a note sounds in the middle half of its measure (from a quarter to three quarters of the measure's duration),
     * where a rest centered in the measure is drawn. A note at the start or end of the measure is too far from the rest
     * to collide with it.
     * @param note the note
     * @param measureDuration the duration of the measure, in whole notes
     * @returns true if the note starts or still sounds there
     */
    private static soundsInMiddleOfMeasure(note: GraphicalNote, measureDuration: number): boolean {
        const start: number = note.sourceNote.ParentVoiceEntry.Timestamp.RealValue;
        const end: number = start + note.sourceNote.Length.RealValue;
        return start < measureDuration * 0.75 && end > measureDuration * 0.25;
    }

    /** The middle line of a 5-line staff in VexFlow's line numbers (bottom line 1, top line 5, the spaces between at .5),
     *  where the key "b/4" places a rest (rests get no clef).
     */
    private static readonly RestMiddleLine: number = 3;

    /**
     * How far each rest glyph reaches above and below the line VexFlow places it at (in line distances; VexFlow's
     * line_above and line_below for the quarter and shorter rests), by VexFlow duration. A half rest sits on its line,
     * a whole rest hangs from it.
     */
    private static readonly RestExtents: { [duration: string]: { above: number, below: number } } = {
        "w": { above: 0, below: 0.5 },
        "h": { above: 0.5, below: 0 },
        "q": { above: 1.5, below: 1.5 },
        "8": { above: 1, below: 1 },
        "16": { above: 1, below: 2 },
        "32": { above: 2, below: 2 },
        "64": { above: 2, below: 3 },
        "128": { above: 3, below: 3 },
    };

    /** How far a rest glyph reaches above and below its line (see RestExtents), by the duration of a VexFlow StaveNote
     *  ("1", "2", "4" or "w", "h", "q", "8", ...); undefined for another duration. */
    public static restExtent(duration: string): { above: number, below: number } {
        const names: { [duration: string]: string } = { "1": "w", "2": "h", "4": "q" };
        return VexFlowConverter.RestExtents[names[duration] ?? duration];
    }

    /**
     * Finds what a rest of one of several voices in a staff has to make room for: whether another voice of the staff is
     * present during the rest, and which notes of the other voices are next to it.
     * When the other voice rests at the same time for the same duration, the two voices share the rest (Behind Bars p. 37):
     * that doesn't count as present, so both rests stay in the middle of the staff, drawn on top of each other.
     * @param rest the rest
     * @param gve the rest's voice entry
     * @param centeredInMeasure whether the rest is a measure rest drawn in the middle of the measure: it is then next to the notes
     *  that sound in the middle half of the measure (see soundsInMiddleOfMeasure()), else next to the notes of its staff entry
     * @param isUpperVoiceRest whether the rest is on the upper side (fork: by its voice's notes, see restSideFromVoice(), not
     *  only by its voice number)
     * @returns whether another voice is present, the visible notes next to the rest, and whether a cross-staff note was left out
     *  of them (see restMovesTowardsStaffOfVoice())
     */
    private static otherVoicesNextToRest(rest: GraphicalNote, gve: GraphicalVoiceEntry, centeredInMeasure: boolean,
        isUpperVoiceRest: boolean): { otherVoicePresent: boolean, notesToAvoid: GraphicalNote[], crossStaffNoteLeftOut: boolean } {
        const result: { otherVoicePresent: boolean, notesToAvoid: GraphicalNote[], crossStaffNoteLeftOut: boolean } =
            { otherVoicePresent: false, notesToAvoid: [], crossStaffNoteLeftOut: false };
        const measure: GraphicalMeasure = gve.parentStaffEntry.parentMeasure;
        const measureDuration: number = measure.parentSourceMeasure.Duration.RealValue;
        const restVoiceId: number = gve.parentVoiceEntry.ParentVoice.VoiceId;
        const numberOfStaves: number = rest.sourceNote.ParentStaff.ParentInstrument.Staves.length;
        const restStart: number = gve.parentVoiceEntry.Timestamp.RealValue;
        const restLength: number = rest.sourceNote.Length.RealValue;
        // a centered measure rest is drawn for the whole measure
        const spanStart: number = centeredInMeasure ? 0 : restStart;
        const spanEnd: number = centeredInMeasure ? Math.max(measureDuration, restStart + restLength) : restStart + restLength;
        for (const staffEntry of measure.staffEntries) {
            for (const otherGve of staffEntry.graphicalVoiceEntries) {
                const voiceId: number = otherGve.parentVoiceEntry.ParentVoice.VoiceId;
                // (fork: grace notes are not another voice's notes, see StaveNote())
                if (voiceId === restVoiceId || otherGve.parentVoiceEntry.IsGrace) {
                    continue;
                }
                const start: number = otherGve.parentVoiceEntry.Timestamp.RealValue;
                for (const otherNote of otherGve.notes) {
                    const length: number = otherNote.sourceNote.Length.RealValue;
                    if (!otherNote.sourceNote.isVisible() || start >= spanEnd || start + length <= spanStart) {
                        continue;
                    }
                    if (otherNote.sourceNote.isRest()) {
                        if (start !== restStart || length !== restLength) {
                            result.otherVoicePresent = true; // a rest of another duration: the two are drawn apart
                        }
                        continue;
                    }
                    result.otherVoicePresent = true;
                    const isNextToRest: boolean = centeredInMeasure ?
                        VexFlowConverter.soundsInMiddleOfMeasure(otherNote, measureDuration) :
                        staffEntry === gve.parentStaffEntry;
                    if (!isNextToRest) {
                        continue;
                    }
                    // A cross-staff note doesn't move the rest towards the staff of its voice (see restMovesTowardsStaffOfVoice()).
                    //   Like in MuseScore, the rest stays at its position then, and VexFlow's StaveNote.format() still moves it
                    //   a line away if it overlaps the note.
                    if (VexFlowConverter.restMovesTowardsStaffOfVoice(restVoiceId, voiceId, isUpperVoiceRest, numberOfStaves)) {
                        result.crossStaffNoteLeftOut = true;
                        continue;
                    }
                    result.notesToAvoid.push(otherNote);
                }
            }
        }
        return result;
    }

    /**
     * The line (VexFlow: 1 is the bottom line) of a whole-measure rest (<rest measure="yes">) the MusicXML gives a place on
     * the staff by display-step and display-octave, under its clef; undefined for other rests: those keep the lines of the
     * rests without a place. Not on a staff that hasn't 5 lines, under an octave clef, or in a measure with an instruction
     * (clef, key) after its start, in which the rest isn't centred.
     */
    public static lineOfPositionedMeasureRest(gve: GraphicalVoiceEntry): number {
        const note: GraphicalNote = gve.notes[0];
        const sourceNote: Note = note.sourceNote;
        const clef: ClefInstruction = (note as VexFlowGraphicalNote).Clef();
        const measure: GraphicalMeasure = gve.parentStaffEntry.parentMeasure;
        if (!sourceNote.IsWholeMeasureRest || !sourceNote.isRest() || !sourceNote.Pitch ||
            sourceNote.displayStepUnpitched === undefined || sourceNote.displayOctaveUnpitched === undefined ||
            !clef || clef.OctaveOffset !== 0 || measure.ParentStaff.StafflineCount !== 5 ||
            measure.staffEntries.some(entry => entry.sourceStaffEntry?.Timestamp?.RealValue > 0 &&
                entry.sourceStaffEntry.Instructions?.length > 0)) {
            return undefined;
        }
        const steps: NoteEnum[] = [NoteEnum.C, NoteEnum.D, NoteEnum.E, NoteEnum.F, NoteEnum.G, NoteEnum.A, NoteEnum.B];
        const stepsFromC0: (step: NoteEnum, octave: number) => number = (step, octave) => octave * 7 + steps.indexOf(step);
        let stepOnClefLine: number;
        switch (clef.ClefType) {
            case ClefEnum.G:
                stepOnClefLine = stepsFromC0(NoteEnum.G, 4);
                break;
            case ClefEnum.F:
                stepOnClefLine = stepsFromC0(NoteEnum.F, 3);
                break;
            case ClefEnum.C:
                stepOnClefLine = stepsFromC0(NoteEnum.C, 4);
                break;
            default:
                return undefined;
        }
        return clef.Line + (stepsFromC0(sourceNote.displayStepUnpitched, sourceNote.displayOctaveUnpitched) - stepOnClefLine) / 2;
    }

    /**
     * The line for a rest of one of several voices in a 5-line staff, while another voice is present (upstream 3.0.0, PR #2017
     * and #2018; the fork uses it for half and whole rests only, the shorter rests keep its own placement, see StaveNote()).
     * Like in Behind Bars (pp. 35-37) and MuseScore, the rest of an upper voice goes above the middle of the staff and the rest
     * of a lower voice below it, by EngravingRules.MultiVoiceRestOffset (a line distance), and it only moves further out,
     * by whole line distances, until it is clear of the other voices' notes next to it (EngravingRules.MultiVoiceRestMinDistanceToNotes).
     * So the rest stays in the same position relative to the staff lines: a half rest sits on a line and a whole rest hangs from one,
     * off one, either could be taken for the other. Past the outer staff line, a half or whole rest gets a ledger line (see NoteHead in
     * VexFlowPatch).
     * @param restExtent how far the rest glyph reaches above and below its line, see RestExtents
     * @param isUpperVoiceRest whether the rest goes above the other voices' notes, or else below them
     * @param offset how many line distances the rest moves from the middle line to its side, without notes in the way
     *  (usually EngravingRules.MultiVoiceRestOffset)
     * @param notesToAvoid the visible notes of the other voices that the rest is next to
     * @param rules the engraving rules
     * @returns the line in VexFlow's line numbers: 1 is the bottom line, 5 the top line, 0 the first ledger line below the staff
     */
    private static lineOfRest(restExtent: { above: number, below: number }, isUpperVoiceRest: boolean, offset: number,
        notesToAvoid: GraphicalNote[], rules: EngravingRules): number {
        const direction: number = isUpperVoiceRest ? 1 : -1;
        const stemTowardsRest: StemDirectionType = isUpperVoiceRest ? StemDirectionType.Up : StemDirectionType.Down;
        const minDistance: number = rules.MultiVoiceRestMinDistanceToNotes + Math.ceil(rules.RestCollisionYPadding) * 0.5;
        const noteheadHalfHeight: number = 0.5;
        const stemLength: number = 3.5; // VexFlow's default (Stem.HEIGHT), in line distances
        // how far the rest glyph reaches from its line towards the notes
        const restExtentTowardsNotes: number = isUpperVoiceRest ? restExtent.below : restExtent.above;
        // the rest's line on its side of the middle line, without notes in the way
        let line: number = VexFlowConverter.RestMiddleLine + direction * offset;
        for (const note of notesToAvoid) {
            const vfpitch: [string, string, ClefInstruction] = (note as VexFlowGraphicalNote).vfpitch;
            if (!vfpitch) {
                continue;
            }
            const noteLine: number = VF.keyProperties(vfpitch[0], VexFlowConverter.Clef(vfpitch[2]).type, {}).line;
            // unfortunately, we don't have functional note bounding boxes at this point,
            //   so we have to infer the note positions and sizes manually.
            let noteExtent: number = noteheadHalfHeight;
            const voiceEntry: VoiceEntry = note.parentVoiceEntry.parentVoiceEntry;
            if (voiceEntry.WantedStemDirection === stemTowardsRest) {
                noteExtent = stemLength;
                if (note.sourceNote.NoteBeam) {
                    noteExtent += 1; // the stems of beamed notes can be longer, see the note on beams in StaveNote()
                }
            }
            const nearestLine: number = noteLine + direction * (noteExtent + minDistance + restExtentTowardsNotes);
            line = isUpperVoiceRest ? Math.max(line, Math.ceil(nearestLine)) : Math.min(line, Math.floor(nearestLine));
        }
        return line;
    }

    /**
     * Convert a GraphicalVoiceEntry to a VexFlow StaveNote
     * @param gve the GraphicalVoiceEntry which can hold a note or a chord on the staff belonging to one voice
     * @returns {VF.StaveNote}
     */
    /**
     * The side of a rest in a staff with several voices, if both its voice's notes say so: above (1) the other voices' notes
     * at its time if the nearest note of its voice in the measure is higher than them and the MusicXML gives the voice's notes
     * upward stems, below (-1) if it's lower and they have downward stems, else undefined (the side by the voice number).
     * The rests were put above for voice 1 (or 5) only, so the rest of another voice that is the upper one by its stems
     * and its notes was put below, under the other voice's stems (Couperin, Concerts royaux II, Prelude m1-2: the quarter rest
     * of voice 6, far below the left hand's D3). Both are required: voices cross, and stems can be the other way round
     * (e.g. Concerts royaux IV, Courante françoise m6: a rest of the voice with downward stems above the other voice).
     * A voice without any stems in the measure goes by its notes alone. One with stems in both directions goes by the note right
     * before or after the rest (Franck, Violin Sonata II piano m13, left hand: the last 8th rest, after voice 5's down-stemmed
     * notes, stood between the staves), and one without notes on the rest's staff by the staff its notes are on (IV piano m180:
     * the left hand's rest, written on the right hand's staff, stood over the right hand's chord).
     * @param rest the rest's voice entry
     * @param highestOther the highest halftone of the other voices' notes at the rest's time
     * @param lowestOther the lowest halftone of the other voices' notes at the rest's time
     */
    /** The side of a voice entry's stem: 1 up, -1 down, undefined without a stem in the MusicXML. The direction the
     *  entry is drawn with, where the MusicXML gives one: crossed voices are re-stemmed (02front
     *  osmd-crossed-voice-stems-patch.ts), and by their MusicXML stems voice 3's rest stayed under voice 2's notes after
     *  voice 3 went up (Mozart, K.191 II m195, left hand: the first 16th rest; the print has it on top). Same as
     *  osmd-dart. */
    public static entryStemSide(entry: VoiceEntry): number {
        if (entry.StemDirectionXml !== StemDirectionType.Up && entry.StemDirectionXml !== StemDirectionType.Down) {
            return undefined;
        }
        const direction: StemDirectionType = entry.WantedStemDirection === StemDirectionType.Up ||
            entry.WantedStemDirection === StemDirectionType.Down ? entry.WantedStemDirection : entry.StemDirectionXml;
        return direction === StemDirectionType.Up ? 1 : -1;
    }

    /** How far (staff spaces) an accidental reaches over and under its note's centre line, by its MusicXML name; a sharp's or
     *  natural's by default. */
    private static readonly accidentalReach: {[name: string]: [number, number]} = {
        "double-sharp": [0.5, 0.5],
        "flat": [1.75, 0.7],
        "flat-flat": [1.75, 0.7],
        "natural-flat": [1.75, 1.35],
    };

    /** Whether a slur inside the chord (a head of it on the slur's side) runs from this voice entry to the next one, onto a note with an
     * accidental: it stays between the heads and ends before the accidental, so that it needs room there. In a narrow measure it was a dot
     * (Herbert, Thine Alone, piano m4 and m12, E♭4 to E♭♭4 over the tied C♭4). Same as osmd-dart. */
    public static startsInnerSlurToAccidental(gve: GraphicalVoiceEntry): boolean {
        const lines: (note: Note) => number[] = note => note.ParentVoiceEntry.Notes.filter(other =>
            !other.isRest() && other.PrintObject && other.Pitch).map(other => other.Pitch.getHalfTone());
        return gve.notes.some(gn => {
            const start: Note = gn.sourceNote;
            return start.PrintObject && !start.isRest() && start.NoteSlurs.some(slur => {
                const end: Note = slur.EndNote;
                const placement: PlacementEnum = slur.PlacementXml;
                if (slur.StartNote !== start || !end?.PrintObject || end.isRest() || end.SourceMeasure !== start.SourceMeasure ||
                    end.ParentStaff !== start.ParentStaff || !end.Pitch.AccidentalXml ||
                    placement !== PlacementEnum.Above && placement !== PlacementEnum.Below) {
                    return false;
                }
                const next: number = start.ParentVoiceEntry.Timestamp.RealValue + start.Length.RealValue;
                if (Math.abs(end.ParentVoiceEntry.Timestamp.RealValue - next) > 1e-6) {
                    return false;
                }
                const inner: (note: Note) => boolean = note => lines(note).some(tone => placement === PlacementEnum.Below ?
                    tone < note.Pitch.getHalfTone() : tone > note.Pitch.getHalfTone());
                return inner(start) && inner(end);
            });
        });
    }
    /** Whether the strokes of a tremolo between two notes come at the height of an accidental printed at any note of its second
     *  chord, as far as the notes tell before they are laid out: the strokes lie in the middle of the stems
     *  (VexFlowMusicSheetDrawer.tremoloStrokeHeights(), by which they are drawn too), taken at VexFlow's length.
     *  False for notes without stems or with opposite ones: their strokes go between the noteheads, before the accidentals.
     *  Same as osmd-dart. */
    public static tremoloStrokesMeetAccidental(pair: TremoloBetweenNotes, rules: EngravingRules): boolean {
        const stop: Note = pair.stopNote;
        if (!stop || !(pair.strokes > 0) || pair.startNote.isRest() || stop.isRest() || pair.startNote.TypeLength.RealValue >= 1) {
            return false;
        }
        const line: (note: Note) => number = note =>
            (note.Pitch.Octave * 7 + [0, 2, 4, 5, 7, 9, 11].indexOf(note.Pitch.FundamentalNote)) / 2;
        const drawn: (note: Note) => Note[] = note =>
            note.ParentVoiceEntry.Notes.filter(other => !other.isRest() && other.PrintObject && other.Pitch);
        const starts: Note[] = drawn(pair.startNote);
        const stops: Note[] = drawn(stop);
        if (starts.length === 0 || stops.length === 0) {
            return false;
        }
        const startSide: number = VexFlowConverter.entryStemSide(pair.startNote.ParentVoiceEntry);
        const stopSide: number = VexFlowConverter.entryStemSide(stop.ParentVoiceEntry);
        if (startSide !== undefined && stopSide !== undefined && startSide !== stopSide) {
            return false;
        }
        const side: number = stopSide ?? startSide;
        const height: number = pair.strokes * rules.TremoloBetweenNotesStrokeThickness +
            (pair.strokes - 1) * rules.TremoloBetweenNotesStrokeGap;
        const long: boolean = pair.startNote.TypeLength.RealValue >= 0.25 && stop.TypeLength.RealValue >= 0.25;
        const part: number = Math.min(rules.TremoloBetweenNotesMaxLengthFactor, long ? rules.TremoloBetweenNotesLongNoteStrokeFactor : 1);
        const beamHeight: number = VexFlowMusicSheetDrawer.tremoloBeamHeight(stop);
        // (up to the beam, if any; as the stems are lengthened for the strokes in StaveNote())
        const stemLength: number = Math.max((VF.Stem as any).HEIGHT / unitInPixels - beamHeight,
                                            beamHeight > 0 ? height + 2 * rules.TremoloBetweenNotesYPadding + 0.5 : 0);
        // (the stems' direction not given: either)
        return (side === undefined ? [1, -1] : [side]).some(up => {
            const inner: (notes: Note[]) => number = notes => Math.max(...notes.map(note => up * line(note)));
            const start: number = inner(starts);
            const end: number = inner(stops);
            // (as VexFlowMeasure.alignTremoloPairStems() lengthens the shorter stem)
            const tip: number = Math.max(start, end) + stemLength - rules.TremoloBetweenNotesMaxSlant;
            const [startCenter, stopCenter]: [number, number] = VexFlowMusicSheetDrawer.tremoloStrokeHeights(
                Math.max(start + stemLength, tip), Math.max(end + stemLength, tip), start + 0.5, end + 0.5, height, part, rules);
            const edge: number = Math.min((startCenter + stopCenter) / 2, stopCenter) - height / 2;
            return stops.some(note => {
                const accidental: string = note.Pitch.AccidentalXml;
                if (!accidental) {
                    return false;
                }
                const [over, under]: [number, number] = VexFlowConverter.accidentalReach[accidental] ?? [1.4, 1.4];
                return up * line(note) + (up === 1 ? over : under) > edge - VexFlowMusicSheetDrawer.TremoloAccidentalGapY;
            });
        });
    }

    /** The side of the stems of a rest's voice in its measure on its staff (entryStemSide()): 1 all up, -1 all down, else
     *  (none, both, or notes without stems) undefined. */
    public static voiceStemSide(rest: VoiceEntry): number {
        const measure: SourceMeasure = rest?.ParentSourceStaffEntry?.VerticalContainerParent?.ParentMeasure;
        const staff: Staff = rest?.ParentSourceStaffEntry?.ParentStaff;
        if (!measure) {
            return undefined;
        }
        let stemSide: number = undefined;
        for (const entry of rest.ParentVoice.VoiceEntries) {
            if (entry === rest || entry.IsGrace || entry.Notes.length === 0 || entry.Notes[0].isRest() || !entry.Notes[0].Pitch ||
                entry.ParentSourceStaffEntry?.VerticalContainerParent?.ParentMeasure !== measure ||
                entry.ParentSourceStaffEntry?.ParentStaff !== staff) {
                continue;
            }
            const side: number = VexFlowConverter.entryStemSide(entry);
            if (side === undefined || stemSide !== undefined && side !== stemSide) {
                return undefined;
            }
            stemSide = side;
        }
        return stemSide;
    }

    public static restSideFromVoice(rest: VoiceEntry, highestOther: number, lowestOther: number): number {
        const measure: SourceMeasure = rest?.ParentSourceStaffEntry?.VerticalContainerParent?.ParentMeasure;
        if (!measure || highestOther === undefined) {
            return undefined;
        }
        let nearest: VoiceEntry = undefined;
        let nearestDistance: number = Infinity;
        let stemSide: number = undefined;
        let stemless: boolean = false;
        let bothDirections: boolean = false;
        let otherStaffSide: number = undefined;
        // (the notes on the rest's staff: one Voice holds a voice number's notes on all staves of the part, Gluck, O del
        //   mio dolce ardor m26: the right hand's voice 1 with up stems, the left hand's with down stems)
        const staff: Staff = rest.ParentSourceStaffEntry?.ParentStaff;
        for (const entry of rest.ParentVoice.VoiceEntries) {
            if (entry === rest || entry.IsGrace || entry.Notes.length === 0 || entry.Notes[0].isRest() || !entry.Notes[0].Pitch ||
                entry.ParentSourceStaffEntry?.VerticalContainerParent?.ParentMeasure !== measure) {
                continue;
            }
            const entryStaff: Staff = entry.ParentSourceStaffEntry?.ParentStaff;
            if (entryStaff !== staff) {
                if (entryStaff && entryStaff.ParentInstrument === staff?.ParentInstrument) {
                    otherStaffSide = entryStaff.idInMusicSheet > staff.idInMusicSheet ? -1 : 1;
                }
                continue;
            }
            const side: number = VexFlowConverter.entryStemSide(entry);
            if (side === undefined) {
                stemless = true;
            } else if (stemSide !== undefined && side !== stemSide) {
                bothDirections = true;
            } else {
                stemSide = side;
            }
            if (stemless && stemSide !== undefined) {
                return undefined; // notes with and without stems
            }
            const distance: number = Math.abs(entry.Timestamp.RealValue - rest.Timestamp.RealValue);
            // (the note after the rest when two are as near: the one the rest leads to)
            if (distance < nearestDistance || distance === nearestDistance && entry.Timestamp.RealValue > rest.Timestamp.RealValue) {
                nearestDistance = distance;
                nearest = entry;
            }
        }
        if (!nearest) {
            return otherStaffSide;
        }
        const halftones: number[] = nearest.Notes.filter(n => n.Pitch).map(n => n.Pitch.getHalfTone());
        const pitchSide: number = Math.min(...halftones) > highestOther ? 1 : Math.max(...halftones) < lowestOther ? -1 : undefined;
        if (bothDirections) {
            const [first, second]: VoiceEntry[] = nearest.Timestamp.RealValue < rest.Timestamp.RealValue ? [nearest, rest] : [rest, nearest];
            const adjacent: boolean =
                Math.abs(first.Timestamp.RealValue + first.Notes[0].Length.RealValue - second.Timestamp.RealValue) < 0.0001;
            return adjacent && pitchSide === VexFlowConverter.entryStemSide(nearest) ? pitchSide : undefined;
        }
        // a voice without any stems in the MusicXML (Schumann, Myrthen 12 m28: the left hand's D3 and quarter rest under the
        //   right hand's voice crossing into the staff) has only its notes to say: their side
        if (stemless) {
            return pitchSide;
        }
        // when the notes don't say (the nearest note of the voice at the other voice's pitch), the stems do: the lower voice
        //   by its stems keeps its rest below (Gluck, O del mio dolce ardor, left hand m10: voice 5's eighth rest between
        //   its low E3 and its G4 at voice 6's G4 went above as the rest of a "first" voice, into voice 6's beam)
        if (pitchSide === undefined) {
            return stemSide;
        }
        return pitchSide === stemSide ? pitchSide : undefined;
    }

    public static StaveNote(gve: GraphicalVoiceEntry): VF.StaveNote {
        // the side of a rest among other voices' notes: 1 above, -1 below (set below, used by stavenote.js format())
        let restSideForVexFlow: number = undefined;
        // if (gve.octaveShiftValue !== OctaveEnum.NONE) { // gves with accidentals in octave shift brackets can be unsorted
        gve.sortForVexflow(); // also necessary for some other cases, see test_sorted_notes... sample
        //   sort and reverse replace the array anyways, so we might as well directly sort them reversely for now.
        //   otherwise we should copy the array first
        //   another alternative: don't sort gve notes, instead collect and sort tickables in an array,
        //     then iterate over the array by addTickable() in VexFlowMeasure.graphicalMeasureCreatedCalculations()
        const notes: GraphicalNote[] = gve.notes;
        // for (const note of gve.notes) { // debug
        //     const pitch: Pitch = note.sourceNote.Pitch;
        //     console.log('note: ' + pitch?.ToString() + ', halftone: ' + pitch?.getHalfTone());
        // }
        const rules: EngravingRules = gve.parentStaffEntry.parentMeasure.parentSourceMeasure.Rules;

        const baseNote: GraphicalNote = notes[0];
        let keys: string[] = [];
        const accidentals: string[] = [];
        const baseNoteLength: Fraction = baseNote.graphicalNoteLength;
        const isTuplet: boolean = baseNote.sourceNote.NoteTuplet !== undefined;
        const durations: string[] = VexFlowConverter.durations(baseNoteLength, isTuplet);
        let duration: string = durations[0];
        if (baseNote.sourceNote.TypeLength !== undefined &&
            baseNote.sourceNote.TypeLength !== baseNoteLength &&
            baseNote.sourceNote.TypeLength.RealValue !== 0) {
            duration = VexFlowConverter.durations(baseNote.sourceNote.TypeLength, isTuplet)[0];
            // Every chord member contributes to numDots below, so use the written dots for all of them.
            for (const note of notes) {
                note.numberOfDots = note.sourceNote.DotsXml;
            }
        }
        let vfClefType: string = undefined;
        let numDots: number = baseNote.numberOfDots;
        let alignCenter: boolean = false;
        let xShift: number = 0;
        let isRest: boolean = false;
        let restYPitch: Pitch;
        // a rest's key before it moves away from the other voices' notes, and the side it moves to (see below)
        let restDefaultKey: string;
        let restShiftSide: number = 0;
        let restStaysOnLine: boolean = false;
        let positionedLine: number; // see lineOfPositionedMeasureRest()
        for (const note of notes) {
            if (numDots < note.numberOfDots) {
                numDots = note.numberOfDots;
            }

            // if it is a rest:
            if (note.sourceNote.isRest()) {
                isRest = true;
                if (note.sourceNote.Pitch) {
                    const restVfPitch: [string, string, ClefInstruction] = (note as VexFlowGraphicalNote).vfpitch;
                    keys = [restVfPitch[0]];
                    positionedLine = VexFlowConverter.lineOfPositionedMeasureRest(gve);
                    if (positionedLine !== undefined) {
                        // a whole rest in the middle of the measure, like the measure rests without a place
                        //   (see VexFlowMeasure.centerPositionedMeasureRests())
                        duration = "w";
                        numDots = 0;
                        alignCenter = true;
                    }
                    break;
                } else {
                    keys = ["b/4"]; // default placement

                    // pause rest encircled by two beamed notes: on the middle line, or next to other voices' notes just below
                    //   the previous note, but not past the middle line to the other voices' side (under stems up, over stems
                    //   down). VexFlowMeasure.clearRestsOfTheirBeams() then moves it clear of the beam where it would touch it.
                    //   Upstream always places it below the previous note: after a low bass note the rest went down to it,
                    //   under the staff and into the tie of the lower voice (Wolf, Fussreise m71, m51, left hand; the print has
                    //   all rests of the beam in the staff). Same as osmd-dart.
                    const pauseVoiceEntry: VoiceEntry = note.parentVoiceEntry?.parentVoiceEntry;
                    if (pauseVoiceEntry) {
                        const neighborGSEs: GraphicalStaffEntry[] = note.parentVoiceEntry?.parentStaffEntry.parentMeasure.staffEntries;
                        let previousVoiceEntry: VoiceEntry, followingVoiceEntry: VoiceEntry;
                        let pauseVEIndex: number = -1;
                        for (let i: number = 0; i < neighborGSEs.length; i++) {
                            if (neighborGSEs[i]?.graphicalVoiceEntries[0]?.parentVoiceEntry === pauseVoiceEntry) {
                                pauseVEIndex = i;
                                break;
                            }
                        }
                        if (pauseVEIndex >= 1 && (neighborGSEs.length - 1) >= (pauseVEIndex + 1)) {
                            previousVoiceEntry = neighborGSEs[pauseVEIndex - 1]?.graphicalVoiceEntries[0]?.parentVoiceEntry;
                            followingVoiceEntry = neighborGSEs[pauseVEIndex + 1]?.graphicalVoiceEntries[0]?.parentVoiceEntry;
                            if (previousVoiceEntry && followingVoiceEntry) {
                                const previousNote: Note = previousVoiceEntry.Notes[0];
                                const followingNote: Note = followingVoiceEntry.Notes[0];
                                if (previousNote.NoteBeam?.Notes.includes(followingNote) &&
                                    previousVoiceEntry.ParentVoice !== pauseVoiceEntry.ParentVoice) {
                                    // A beam spanning the rest in another voice does not set the rest's pitch.
                                    const side: number = VexFlowConverter.voiceStemSide(pauseVoiceEntry);
                                    if (side !== undefined && side === -VexFlowConverter.entryStemSide(previousVoiceEntry)) {
                                        keys = [side < 0 ? "g/4" : "d/5"];
                                    }
                                } else if (previousNote.NoteBeam?.Notes.includes(followingNote)) {
                                    const previousNotePitch: Pitch = CollectionUtil.getLastElement(previousVoiceEntry.Notes).Pitch;
                                    const clef: ClefInstruction = (note as VexFlowGraphicalNote).Clef();
                                    const vfpitch: [string, string, ClefInstruction] = VexFlowConverter.pitch(
                                        VexFlowConverter.restToNotePitch(previousNotePitch.getTransposedPitch(-2), clef),
                                        false, clef);
                                    const line: number = VF.keyProperties(vfpitch[0], undefined, undefined).line;
                                    const stemSide: number = VexFlowConverter.entryStemSide(previousVoiceEntry);
                                    const noteOfOtherVoice: (gse: GraphicalStaffEntry) => boolean = (gse: GraphicalStaffEntry) =>
                                        gse.graphicalVoiceEntries.some(other =>
                                            other.parentVoiceEntry.ParentVoice !== pauseVoiceEntry.ParentVoice &&
                                            other.notes.some(n => !n.sourceNote.isRest() && n.sourceNote.PrintObject));
                                    // (a rest at the time of another voice's note or rest is placed next to that, see below: as before)
                                    if (neighborGSEs[pauseVEIndex].graphicalVoiceEntries.some(other =>
                                        other.parentVoiceEntry !== pauseVoiceEntry && !other.parentVoiceEntry.IsGrace &&
                                        other.notes.some(n => n.sourceNote.PrintObject)) ||
                                        neighborGSEs.some(noteOfOtherVoice) &&
                                        !(stemSide === 1 && line < VexFlowConverter.RestMiddleLine) &&
                                        !(stemSide === -1 && line > VexFlowConverter.RestMiddleLine)) {
                                        keys = [vfpitch[0]];
                                    }
                                }
                            }
                        }
                    }
                }
                // TODO do collision checking, place rest e.g. either below staff (A3, for stem direction below voice) or above (C5)
                // if it is a full measure rest:
                //   (a whole rest note signifies a whole measure duration, unless the time signature is longer than 4 quarter notes, e.g. 6/4 or 3/2.
                //   Note: this should not apply to most pickup measures, e.g. with an 8th pickup measure in a 3/4 time signature)
                // const measureDuration: number = note.sourceNote.SourceMeasure.Duration.RealValue;
                const isWholeMeasureRest: boolean = note.sourceNote.IsWholeMeasureRest ||
                    note.sourceNote.SourceMeasure.isWholeMeasureLength(baseNoteLength, note.sourceNote);
                if (isWholeMeasureRest) {
                    keys = ["d/5"];
                    if (gve.parentStaffEntry.parentMeasure.ParentStaff.StafflineCount <= 2) {
                        keys = ["b/4"]; // the line of a one-line staff, the top line of a 2-line staff (see VexFlowMeasure.setLineNumber())
                    }
                    duration = "w";
                    // A rest written as a dotted whole one, not as a measure rest (measure="yes"), keeps its dot (Kern, You Are
                    //   Love, m153-154 in 6/4). Same as osmd-dart.
                    numDots = !note.sourceNote.IsWholeMeasureRest && note.sourceNote.TypeLength?.RealValue === 1 ?
                        note.sourceNote.DotsXml ?? 0 : 0;
                    // If it's a whole rest we want it smack in the middle. Apparently there is still an issue in vexflow:
                    // https://github.com/0xfe/vexflow/issues/579 The author reports that he needs to add some negative x shift
                    // if the measure has no modifiers.
                    // Keep the rest at its time when a key inside the measure would collide with a centered rest.
                    const keyInMeasure: boolean = gve.parentStaffEntry.parentMeasure.staffEntries.some(
                        (entry: GraphicalStaffEntry) => (entry as VexFlowStaffEntry).vfKeys?.length > 0);
                    if (!keyInMeasure) {
                        alignCenter = true;
                        xShift = rules.WholeRestXShiftVexflow * unitInPixels; // TODO find way to make dependent on the modifiers
                        // affects VexFlowStaffEntry.calculateXPosition()
                    }
                }
                //If we have more than one visible voice entry, shift the rests so no collision occurs
                restDefaultKey = keys[0];
                if (note.sourceNote.ParentStaff.Voices.length > 1) {
                    const staffGves: GraphicalVoiceEntry[] = note.parentVoiceEntry.parentStaffEntry.graphicalVoiceEntries;
                    //Find all visible voice entries (don't want invisible rests/notes causing visible shift)
                    const restVoiceId: number = note.parentVoiceEntry.parentVoiceEntry.ParentVoice.VoiceId;
                    let highestOther: number = undefined;
                    let lowestOther: number = undefined;
                    for (const staffGve of staffGves) {
                        // The grace notes before a rest (drawn as a GraceNoteGroup of the rest) are not another voice's notes: they
                        //   counted as notes with up stems and put the rest 7 lines over the staff (Bellini, Torna vezzosa Fillide,
                        //   voice m91: the eighth rest after a slashed grace run). Same as osmd-dart.
                        if (staffGve.parentVoiceEntry?.IsGrace) {
                            continue;
                        }
                        for (const gveNote of staffGve.notes) {
                            if (gveNote !== note && !gveNote.sourceNote.isRest() && gveNote.sourceNote.PrintObject && gveNote.sourceNote.Pitch) {
                                const halftone: number = gveNote.sourceNote.Pitch.getHalfTone();
                                highestOther = highestOther === undefined ? halftone : Math.max(highestOther, halftone);
                                lowestOther = lowestOther === undefined ? halftone : Math.min(lowestOther, halftone);
                            }
                        }
                    }
                    const restSide: number = VexFlowConverter.restSideFromVoice(note.parentVoiceEntry.parentVoiceEntry, highestOther, lowestOther);
                    if (highestOther !== undefined) {
                        // the side for VexFlow's rest collisions (stavenote.js format()), see below
                        restSideForVexFlow = restSide ?? (restVoiceId === 1 || restVoiceId === 5 ? 1 : -1);
                    } else if (staffGves.some(other => other !== gve && !other.parentVoiceEntry?.IsGrace &&
                        other.notes.some(n => n.sourceNote.isRest() && n.sourceNote.PrintObject))) {
                        // Only another voice's rest at its time: the side of its voice's stems in the measure, for
                        //   osmdSeparateRests() (stavenote.js). Without a side neither rest moved, and the two lay on each
                        //   other (Mozart, K.191 II piano RH m200: voice 1's eighth rest, its notes up-stemmed, and voice 2's
                        //   16th rest, down-stemmed, on beats 1 and 3). Same as osmd-dart.
                        restSideForVexFlow = VexFlowConverter.voiceStemSide(note.parentVoiceEntry.parentVoiceEntry);
                    }
                    // a rest is on the side of its voice's notes (see restSideFromVoice()).
                    //   Else voice 1 (or 5, the first voice of a second staff) is the upper voice.
                    const isUpperVoiceRest: boolean = restSide !== undefined ? restSide === 1 : restVoiceId === 1 || restVoiceId === 5;
                    const lineShiftDirection: number = isUpperVoiceRest ? 1 : -1; // voice 1: put rest above (-y). other voices: below
                    const numberOfStaves: number = note.sourceNote.ParentStaff.ParentInstrument.Staves.length;
                    // A half rest sits on a line and a whole rest hangs from one: next to another voice's notes they stay on
                    //   their voice's side of the middle line and only move further out by whole lines, past the staff with a
                    //   ledger line (upstream 3.0.0, PR #2017 and #2018, see lineOfRest()). Moved by the distances below, they
                    //   came to lie in a space or outside the staff without a line, where the two can't be told apart.
                    //   The shorter rests keep the placement below (user decision 2026-11-22). As osmd-dart.
                    const restExtent: { above: number, below: number } =
                        duration === "h" || duration === "w" ? VexFlowConverter.RestExtents[duration] : undefined;
                    if (restExtent && gve.parentStaffEntry.parentMeasure.ParentStaff.StafflineCount === 5) {
                        const otherVoices: { otherVoicePresent: boolean, notesToAvoid: GraphicalNote[], crossStaffNoteLeftOut: boolean } =
                            VexFlowConverter.otherVoicesNextToRest(note, gve, alignCenter, isUpperVoiceRest);
                        if (otherVoices.otherVoicePresent) {
                            keys = ["b/4"]; // the middle line, see VexFlowConverter.RestMiddleLine
                            const offset: number = Math.round(rules.MultiVoiceRestOffset);
                            let line: number = VexFlowConverter.lineOfRest(restExtent, isUpperVoiceRest, offset, otherVoices.notesToAvoid, rules);
                            // A measure rest under the notes of the other staff's voice that came over to this one, none of its own
                            //   staff's voices there: on the side away from that voice's staff, as printed, where it has room in the
                            //   staff. By its voice number it hung from the fourth line, against their heads and slur (Brahms, Viola
                            //   Sonata Op.120 No.2 III, piano m16-17: the right hand's sixteenths B flat 3 A3, the left hand's rest at the
                            //   bottom of the staff). Same as osmd-dart.
                            if (alignCenter && otherVoices.crossStaffNoteLeftOut && otherVoices.notesToAvoid.length === 0) {
                                const awayFromStaff: number = VexFlowConverter.lineOfRest(restExtent, !isUpperVoiceRest, offset,
                                    VexFlowConverter.otherVoicesNextToRest(note, gve, alignCenter, !isUpperVoiceRest).notesToAvoid, rules);
                                if (awayFromStaff >= 1 && awayFromStaff <= 5) {
                                    line = awayFromStaff;
                                }
                            }
                            note.lineShift = line - VexFlowConverter.RestMiddleLine;
                            restStaysOnLine = true;
                        }
                    }
                    let maxHalftone: number;
                    let linesShift: number;
                    for (const staffGve of restStaysOnLine ? [] : staffGves) {
                        if (staffGve.parentVoiceEntry?.IsGrace) {
                            continue; // see above
                        }
                        for (const gveNote of staffGve.notes) {
                            if (gveNote === note || gveNote.sourceNote.isRest() || !gveNote.sourceNote.isVisible()) {
                                continue;
                            }
                            // The cue notes of another voice don't put a full-size rest on its voice's side: they are a guide
                            //   written small over (or under) the part, not a voice the rest has to be above or below. The rest
                            //   of voice 1 went over the cue notes' up stems and their beam, far above the staff. It keeps its
                            //   line, and stavenote.js osmdPlaceRests() still moves it clear of a cue note it would touch.
                            //   As osmd-dart, which only moves these rests off the notes they touch.
                            if (gveNote.sourceNote.IsCueNote && !note.sourceNote.IsCueNote) {
                                continue;
                            }
                            // A cross-staff note doesn't move the rest towards the staff of its voice (see restMovesTowardsStaffOfVoice()).
                            //   Like in MuseScore, the rest stays at its position then, and VexFlow's StaveNote.format() still moves it
                            //   a line away if it overlaps the note.
                            const noteVoiceId: number = gveNote.parentVoiceEntry.parentVoiceEntry.ParentVoice.VoiceId;
                            if (VexFlowConverter.restMovesTowardsStaffOfVoice(restVoiceId, noteVoiceId, isUpperVoiceRest, numberOfStaves)) {
                                continue;
                            }
                            // unfortunately, we don't have functional note bounding boxes at this point,
                            //   so we have to infer the note positions and sizes manually.
                            const wantedStemDirection: StemDirectionType = gveNote.parentVoiceEntry.parentVoiceEntry.WantedStemDirection;
                            const gveNotePitch: Pitch = gveNote.sourceNote.Pitch;
                            const noteHalftone: number = gveNotePitch.getHalfTone();
                            const newHigh: boolean = lineShiftDirection === 1 && noteHalftone > maxHalftone;
                            const newLow: boolean = lineShiftDirection === -1 && noteHalftone < maxHalftone;
                            if (!maxHalftone || newHigh || newLow) {
                                maxHalftone = noteHalftone;
                                linesShift = 0;
                                // add stem length if necessary
                                if (isUpperVoiceRest && wantedStemDirection === StemDirectionType.Up) {
                                    linesShift += 7; // rest should be above notes with up stem
                                } else if (!isUpperVoiceRest && wantedStemDirection === StemDirectionType.Down) {
                                    linesShift += 7; // rest should be below notes with down stem
                                } else if (isUpperVoiceRest) {
                                    linesShift += 1;
                                    if (restVoiceId !== 1 && restVoiceId !== 5 && !duration.includes("8")) {
                                        // a rest that is the upper voice by its voice's notes (see above), at a notehead
                                        //   with a down stem: a quarter or longer rest needs more lines to clear the head
                                        linesShift += 2.5;
                                    }
                                } else {
                                    linesShift += 2;
                                }
                                if (!duration.includes("8")) { // except for 8th rests, rests are middle-aligned in vexflow (?)
                                    //linesShift += 3;
                                    if (wantedStemDirection === StemDirectionType.Up && lineShiftDirection === -1) {
                                        linesShift += 1; // quarter rests need a little more below upwards stems. over downwards stems it's fine.
                                    }
                                }
                                if (gveNote.sourceNote.NoteBeam) {
                                    linesShift += 1; // TODO this is of course rather a workaround, but the beams aren't completed yet here.
                                    // instead, we could calculate how many lines are between the notes of the beam,
                                    //   and which stem of which note is longer, so its rest needs that many lines more.
                                    //   this is more of "reverse engineering" or rather "advance engineering" the graphical notes,
                                    //   which are unfortunately not built/drawn yet here.
                                }
                                if (duration.includes("w")) {
                                    linesShift /= 2; // TODO maybe a different fix, whole notes may need another look
                                }
                                linesShift += (Math.ceil(rules.RestCollisionYPadding) * 0.5); // 0.5 is smallest unit
                                linesShift *= lineShiftDirection;
                                note.lineShift = linesShift;
                                restShiftSide = lineShiftDirection;
                            }
                        }
                    }
                    if (maxHalftone > 0) {
                        let octaveOffset: number = 3;
                        const restClefInstruction: ClefInstruction = (note as VexFlowGraphicalNote).Clef();
                        switch (restClefInstruction.ClefType) {
                            case ClefEnum.F:
                                octaveOffset = 5;
                                break;
                            case ClefEnum.C:
                                octaveOffset = 4;
                                // if (restClefInstruction.Line == 4) // tenor clef quarter rests can be off
                                break;
                            default:
                                break;
                        }
                        restYPitch = Pitch.fromHalftone(maxHalftone);
                        keys = [VexFlowConverter.pitch(restYPitch, true, restClefInstruction, undefined, octaveOffset)[0]];
                    }
                }
                // vfClefType seems to be undefined for rest notes, but setting it seems to break rest positioning.
                // if (!vfClefType) {
                //     const clef = (note as VexFlowGraphicalNote).Clef();
                //     const vexClef: any = VexFlowConverter.Clef(clef);
                //     vfClefType = vexClef.type;
                // }
                break;
            }

            const pitch: [string, string, ClefInstruction] = (note as VexFlowGraphicalNote).vfpitch;
            keys.push(pitch[0]);
            accidentals.push(pitch[1]);
            if (!vfClefType) {
                const vfClef: {type: string, annotation: string} = VexFlowConverter.Clef(pitch[2]);
                vfClefType = vfClef.type;
            }
        }

        for (let i: number = 0, len: number = numDots; i < len; ++i) {
            duration += "d";
        }
        if (notes.length === 1 && notes[0].sourceNote.Notehead?.Shape === NoteHeadShape.SLASH) {
            //if there are multiple note heads, all of them will be slash note head if done like this
            //  -> see note_type = "s" below
            duration += "s"; // we have to specify a slash note head like this in Vexflow
        }
        if (isRest) {
            // "r" has to be put after the "d"s for rest notes.
            duration += "r";
        }

        let vfnote: VF.StaveNote;
        const vfnoteStruct: any = {
            align_center: alignCenter,
            auto_stem: true,
            clef: vfClefType,
            duration: duration,
            keys: keys,
            slash: gve.GraceSlash,
        };

        const firstNote: Note = gve.notes[0].sourceNote;
        if (gve.isCue) {
            vfnoteStruct.glyph_font_scale = VF.DEFAULT_NOTATION_FONT_SCALE * VF.GraceNote.SCALE;
            vfnoteStruct.stroke_px = VF.GraceNote.LEDGER_LINE_OFFSET;
        }

        if (gve.parentVoiceEntry.IsGrace || gve.isCue) {
            vfnote = new VF.GraceNote(vfnoteStruct);
            (vfnote as any).editorialBracket = gve.parentVoiceEntry.graceBracket;
        } else {
            vfnoteStruct.cue_keys = gve.notes.map((note, index) => note.sourceNote.IsCueNote ? index : -1).filter(index => index >= 0);
            vfnote = new VF.StaveNote(vfnoteStruct);
            (vfnote as any).stagger_same_whole_notes = rules.StaggerSameWholeNotes;
            //   it would be nice to only save this once, not for every note, but has to be accessible in stavenote.js
            const lyricsEntries: GraphicalLyricEntry[] = gve.parentStaffEntry.LyricsEntries;

            let nextOrCloseNoteHasLyrics: boolean = true;
            let extraExistingPadding: number = 0;
            if (lyricsEntries.length > 0 &&
                rules.RenderLyrics &&
                rules.LyricsUseXPaddingForLongLyrics
            ) { // if these conditions don't apply, we don't need the following calculation
                // don't add padding if next note or close note (within quarter distance) has no lyrics
                //   usually checking the last note is enough, but
                //   sometimes you get e.g. a 16th with lyrics, one without lyrics, then one with lyrics again,
                //   easily causing an overlap as well
                //   the overlap is fixed by measure elongation, but leads to huge measures (see EngravingRule MaximumLyricsElongationFactor)
                const startingGMeasure: GraphicalMeasure = gve.parentStaffEntry.parentMeasure;
                const startingSEIndex: number = startingGMeasure.staffEntries.indexOf(gve.parentStaffEntry);
                // const staffEntries: VoiceEntry[] = gve.parentVoiceEntry.ParentVoice.VoiceEntries;
                //   unfortunately the voice entries apparently don't include rests, so they would be ignored
                const staffEntriesToCheck: GraphicalStaffEntry [] = [];
                for (let seIndex: number = startingSEIndex + 1; seIndex < startingGMeasure.staffEntries.length; seIndex++) {
                    const se: GraphicalStaffEntry = startingGMeasure.staffEntries[seIndex];
                    if (se.graphicalVoiceEntries[0]) {
                        staffEntriesToCheck.push(se);
                    }
                }
                // // also check next measure:
                // //   problem: hard to get the next measure object here. (might need to put .nextMeasure into GraphicalMeasure)
                // const stafflineMeasures: GraphicalMeasure[] = startingGMeasure.ParentStaffLine.Measures;
                // const measureIndexInStaffline: number = stafflineMeasures.indexOf(startingGMeasure);
                // if (measureIndexInStaffline + 1 < stafflineMeasures.length) {
                //     const nextMeasure: GraphicalMeasure = stafflineMeasures[measureIndexInStaffline + 1];
                //     for (const se of nextMeasure.staffEntries) {
                //         staffEntriesToCheck.push(se);
                //     }
                // }
                let totalDistanceFromFirstNote: Fraction;
                let lastTimestamp: Fraction = gve.parentStaffEntry.relInMeasureTimestamp.clone();
                for (const currentSE of staffEntriesToCheck) {
                    const currentTimestamp: Fraction = currentSE.relInMeasureTimestamp.clone();
                    totalDistanceFromFirstNote = Fraction.minus(currentTimestamp, gve.parentVoiceEntry.Timestamp);
                    if (totalDistanceFromFirstNote.RealValue > 0.25) { // more than a quarter note distance: don't add padding
                        nextOrCloseNoteHasLyrics = false;
                        break;
                    }
                    if (currentSE.LyricsEntries.length > 0) {
                        // nextOrCloseNoteHasLyrics = true;
                        break;
                    }
                    const lastDistanceCovered: Fraction = Fraction.minus(currentTimestamp, lastTimestamp);
                    extraExistingPadding += lastDistanceCovered.RealValue * 32; // for every 8th note in between (0.125), we need around 4 padding less (*4*8)
                    lastTimestamp = currentTimestamp;
                }
                // if the for loop ends without breaking, we are at measure end and assume we need padding
            }
            if (rules.RenderLyrics &&
                rules.LyricsUseXPaddingForLongLyrics &&
                lyricsEntries.length > 0 &&
                nextOrCloseNoteHasLyrics) {
                // VexFlowPatch: add padding to the right for large lyrics,
                //   so that measure doesn't need to be enlarged too much for spacing

                let hasShortNotes: boolean = false;
                let padding: number = 0;
                for (const note of notes) {
                    if (note.sourceNote.Length.RealValue <= 0.125) { // 8th or shorter
                        hasShortNotes = true;
                        // if (note.sourceNote.Length.RealValue <= 0.0625) { // 16th or shorter
                        //     padding += 0.0; // unnecessary by now. what rather needs more padding is eighth notes now.
                        // }
                        break;
                    }
                }

                let addPadding: boolean = false;
                const widthThreshold: number = rules.LyricsXPaddingWidthThreshold;
                // check if we need padding because next staff entry also has long lyrics or it's the last note in the measure
                const currentStaffEntry: GraphicalStaffEntry = gve.parentStaffEntry;
                const measureStaffEntries: GraphicalStaffEntry[] = currentStaffEntry.parentMeasure.staffEntries;
                const currentStaffEntryIndex: number = measureStaffEntries.indexOf(currentStaffEntry);
                const isLastNoteInMeasure: boolean = currentStaffEntryIndex === measureStaffEntries.length - 1;
                // each verse has its own syllable here, and a later verse's syllable can be longer than the first verse's,
                //   so take the padding the widest-reaching verse needs, not the first one above the threshold.
                for (const lyricsEntry of lyricsEntries) {
                    // letters like i and l take less space, so we should use the visual width and not number of characters
                    let currentLyricsWidth: number = lyricsEntry.GraphicalLabel.PositionAndShape.Size.width;
                    if (lyricsEntry.hasDashFromLyricWord()) {
                        currentLyricsWidth += 0.5;
                    }
                    if (currentLyricsWidth > widthThreshold) {
                        // if (currentLyricsWidth > 4) {
                        //     padding *= 1.15; // only maybe needed if LyricsXPaddingFactorForLongLyrics < 1
                        // }
                        let verseExistingPadding: number = extraExistingPadding;
                        // The regular reduction compensates for the natural buffer between the last note
                        // and the bar line. If this lyric is a multi-syllable mid-word continuation
                        // (a dash trails to the next syllable in the next measure), that buffer is much
                        // smaller — the next measure's first note has a syllable + dash glyph right at
                        // its start. Use a smaller reduction (LyricsXPaddingReductionForLastNoteInMeasureCrossMeasureMidWord)
                        // to add some extra padding without over-padding.
                        const isCrossMeasureMidWord: boolean = isLastNoteInMeasure && lyricsEntry.hasDashFromLyricWord();
                        if (isLastNoteInMeasure) {
                            verseExistingPadding += isCrossMeasureMidWord
                                ? rules.LyricsXPaddingReductionForLastNoteInMeasureCrossMeasureMidWord
                                : rules.LyricsXPaddingReductionForLastNoteInMeasure;
                        }
                        if (!hasShortNotes) {
                            verseExistingPadding += rules.LyricsXPaddingReductionForLongNotes; // quarter or longer notes need less padding
                        }
                        if (rules.LyricsXPaddingForLastNoteInMeasure || !isLastNoteInMeasure) {
                            if (currentLyricsWidth > widthThreshold + verseExistingPadding) {
                                addPadding = true;
                                // we don't need to add the e.g. 1.2 we already get from measure end padding
                                // for last note in the measure, this is usually not necessary,
                                //   but in rare samples with quite long text on the last note it is.
                                padding = Math.max(padding, currentLyricsWidth - widthThreshold - verseExistingPadding);
                            }
                        }
                    }
                    // for situations unlikely to cause overlap we shouldn't add padding,
                    //   e.g. Brooke West sample (OSMD Function Test Chord Symbols) - width ~3.1 in measure 11 on 'ling', no padding needed.
                    //   though Beethoven - Geliebte has only 8ths in measure 2 and is still problematic,
                    //   so unfortunately we can't just check if the next note is 16th or less.
                }
                if (addPadding) {
                    (vfnote as any).paddingRight = 10 * rules.LyricsXPaddingFactorForLongLyrics * padding;
                }
            }
        }
        // Room for the strokes of a tremolo to the next note before an accidental of that note or chord at their height.
        if (gve.notes.some(gn => {
            const pair: TremoloBetweenNotes = gn.sourceNote.TremoloInfo?.tremoloBetweenNotes;
            return pair?.startNote === gn.sourceNote && VexFlowConverter.tremoloStrokesMeetAccidental(pair, rules);
        })) {
            (vfnote as any).paddingRight = Math.max((vfnote as any).paddingRight ?? 0, 18);
        }
        // A note that starts a glissando or slide keeps room for its line before the next note (see
        //   EngravingRules.GlissandoStartNotePaddingRight). Same rule as osmd-dart (VexFlowConverter).
        const startsGlissando: boolean = gve.notes.some(gn => {
            const glissando: Glissando = gn.sourceNote.NoteGlissando;
            return glissando?.StartNote === gn.sourceNote && glissando.EndNote !== undefined;
        });
        if (startsGlissando && rules.GlissandoStartNotePaddingRight > 0) {
            (vfnote as any).paddingRight = Math.max((vfnote as any).paddingRight ?? 0, 10 * rules.GlissandoStartNotePaddingRight);
        }
        // A caesura takes no room itself: after a quarter or a shorter note (or rest) at the end of a narrow measure it stood on the
        //   note's flag, its slur's end or the rest (Romberg, Stouthearted Men m49, One Kiss m25). Same as osmd-dart.
        if (gve.notes[0].sourceNote.Length.RealValue <= 0.25 && gve.parentVoiceEntry.Articulations.some(articulation =>
            articulation.articulationEnum === ArticulationEnum.caesura && articulation.printObject !== false)) {
            (vfnote as any).paddingRight = Math.max((vfnote as any).paddingRight ?? 0, 10 * rules.CaesuraNotePaddingRight);
        }
        if (VexFlowConverter.startsInnerSlurToAccidental(gve)) {
            (vfnote as any).paddingRight = Math.max((vfnote as any).paddingRight ?? 0, 10 * rules.InnerSlurNotePaddingRight);
        }
        const lineShift: number = gve.notes[0].lineShift;
        if (lineShift !== 0) {
            vfnote.getKeyProps()[0].line += lineShift;
        }
        // A rest moves away from the other voices' notes, never towards them: past its own place it went over the staff
        //   when those notes were (Mozart, K.191 III bassoon m245-250: the second voice's whole-measure rest under the cue
        //   notes over the staff, in their beams). It stays at its place then and VexFlow's rest collisions move it if
        //   need be, as osmd-dart places all rests.
        if (isRest && restShiftSide !== 0 && restDefaultKey) {
            const defaultLine: number = (VF as any).keyProperties(restDefaultKey, vfClefType)?.line;
            const keyProps: any = vfnote.getKeyProps()[0];
            if (defaultLine !== undefined && (keyProps.line - defaultLine) * restShiftSide < 0) {
                keyProps.line = defaultLine;
            }
        }
        if (restStaysOnLine) {
            // The line is already clear of the other voices' notes: StaveNote.format() doesn't move the rest again.
            (vfnote as any).shiftRestVerticalDisabled = true;
            // Recreate the notehead for the line: it is created with the note, before the line shift above, which so only
            //   takes effect if something else recreates the notehead later. (This also selects the rest glyph with a ledger line.)
            (vfnote as any).setKeyLine(0, vfnote.getKeyProps()[0].line);
        }
        // for the lines of rests among other voices' notes (VexFlowPatch stavenote.js osmdPlaceRests()):
        //   not a rest the MusicXML puts on a line (display-step), and invisible notes don't count. A half or whole rest
        //   that got its line above keeps it (osmdRestOnLine): only another voice's rest at its time moves away from it.
        (vfnote as any).osmdExplicitRest = isRest && !!gve.notes[0].sourceNote.Pitch;
        if (positionedLine !== undefined) {
            (vfnote as any).setKeyLine(0, positionedLine);
            (vfnote as any).shiftRestVerticalDisabled = true; // StaveNote.format() doesn't move it from the notes either
            (vfnote as any).osmdPositionedMeasureRest = true; // see VexFlowMeasure.centerPositionedMeasureRests()
        }
        (vfnote as any).osmdRestOnLine = restStaysOnLine;
        (vfnote as any).osmdInvisible = gve.notes.every((note: GraphicalNote) => !note.sourceNote.PrintObject);
        // check for slash noteheads (among other noteheads)
        if (notes.length > 1) {
            // for a single note, we can use duration += "s" (see above).
            //   If we use the below solution for a single note as well, the notehead sometimes goes over the stem.
            for (let n: number = 0; n < notes.length; n++) {
                const note: VexFlowGraphicalNote = notes[n] as VexFlowGraphicalNote;
                if (note.sourceNote.Notehead?.Shape === NoteHeadShape.SLASH) {
                    (vfnote as any).note_heads[n].note_type = "s"; // slash notehead
                }
            }
        }

        // Annotate GraphicalNote with which line of the staff it appears on
        vfnote.getKeyProps().forEach(({ line }, i) => gve.notes[i].staffLine = line);

        if (rules.LedgerLineWidth || rules.LedgerLineStrokeStyle) {
            // FIXME should probably use vfnote.setLedgerLineStyle. this doesn't seem to do anything.
            // however, this is also set in VexFlowVoiceEntry.color() anyways.
            if (!((vfnote as any).ledgerLineStyle)) {
                (vfnote as any).ledgerLineStyle = {};
            }
            if (rules.LedgerLineWidth) {
                (vfnote as any).ledgerLineStyle.lineWidth = rules.LedgerLineWidth;
            }
            if (rules.LedgerLineStrokeStyle) {
                (vfnote as any).ledgerLineStyle.strokeStyle = rules.LedgerLineStrokeStyle;
            }
        }

        if (rules.ColoringEnabled) {
            const defaultColorStem: string = rules.DefaultColorStem;
            let stemColor: string = gve.parentVoiceEntry.StemColor;
            if (!stemColor && defaultColorStem) {
                stemColor = defaultColorStem;
            }
            const stemStyle: object = { fillStyle: stemColor, strokeStyle: stemColor };

            if (stemColor) {
                //gve.parentVoiceEntry.StemColor = stemColor; // this shouldn't be set by DefaultColorStem
                vfnote.setStemStyle(stemStyle);
                if (vfnote.flag && rules.ColorFlags) {
                    vfnote.setFlagStyle(stemStyle);
                }
            }
        }

        vfnote.x_shift = xShift;
        if (restSideForVexFlow !== undefined) {
            // VexFlow's rest collisions took the first of a rest and a note at the same time as the upper voice:
            //   a lower voice's rest above the upper voice's note was moved further up, onto it (Schumann, Myrthen 6 m11,
            //   left hand: the 8th rest of voice 5 below voice 6's E3)
            (vfnote as any).restSide = restSideForVexFlow;
        }

        if (gve.parentVoiceEntry.IsGrace && gve.notes[0].sourceNote.NoteBeam) {
            // Vexflow seems to have issues with wanted stem direction for beamed grace notes,
            // when the stem is connected to a beamed main note (e.g. Haydn Concertante bar 57)
            gve.parentVoiceEntry.WantedStemDirection = gve.notes[0].sourceNote.NoteBeam.Notes[0].ParentVoiceEntry.WantedStemDirection;
        }
        if (gve.parentVoiceEntry) {
            const wantedStemDirection: StemDirectionType = gve.parentVoiceEntry.WantedStemDirection;
            switch (wantedStemDirection) {
                case(StemDirectionType.Up):
                    vfnote.setStemDirection(VF.Stem.UP);
                    gve.parentVoiceEntry.StemDirection = StemDirectionType.Up;
                    break;
                case (StemDirectionType.Down):
                    vfnote.setStemDirection(VF.Stem.DOWN);
                    gve.parentVoiceEntry.StemDirection = StemDirectionType.Down;
                    break;
                default:
            }
        }

        // add accidentals
        for (let i: number = 0, len: number = notes.length; i < len; i += 1) {
            (notes[i] as VexFlowGraphicalNote).setIndex(vfnote, i);
            VexFlowConverter.addAccidentals(vfnote, notes[i] as VexFlowGraphicalNote, i, accidentals[i]);

            // add Tremolo strokes for single note tremolos
            //   (strokes for tremolos between two notes are drawn in VexFlowMusicSheetDrawer.drawTremolosBetweenNotes())
            const tremoloInfo: TremoloInfo = notes[i].sourceNote.TremoloInfo;
            const tremoloStrokes: number = tremoloInfo?.tremoloStrokes;
            const isTremoloBetweenNotes: boolean = tremoloInfo?.tremoloBetweenNotesStart || tremoloInfo?.tremoloBetweenNotesStop;
            // (a chord on several staves has its strokes once, at its stem's end)
            if (tremoloStrokes > 0 && !isTremoloBetweenNotes && !CrossStaffChord.isTailPart(gve.parentVoiceEntry)) {
                const tremolo: VF.Tremolo = new VF.Tremolo(tremoloStrokes);
                (tremolo as any).extra_stroke_scale = rules.TremoloStrokeScale;
                (tremolo as any).y_spacing_scale = rules.TremoloYSpacingScale;
                vfnote.addModifier(i, tremolo);
            }
        }
        // a chord with all its notes in parentheses has one pair around it, see VexFlowChordParenthesis
        const chordInParentheses: boolean = !isRest && notes.length > 1 && notes.every(note => note.sourceNote.NoteheadParentheses);
        if (chordInParentheses) {
            const lines: number[] = vfnote.getKeyProps().map((props: any) => props.line);
            const height: number = (Math.max(...lines) - Math.min(...lines)) * unitInPixels;
            vfnote.addModifier(0, new VexFlowChordParenthesis(VF.Modifier.Position.LEFT, height));
            vfnote.addModifier(0, new VexFlowChordParenthesis(VF.Modifier.Position.RIGHT, height));
        }
        for (let i: number = 0; i < notes.length && !chordInParentheses; i++) {
            if (!isRest && notes[i].sourceNote.NoteheadParentheses) {
                // <notehead parentheses="yes">: VexFlow 1.2.93 has no Parenthesis modifier, see VexFlowNoteheadParenthesis
                const keyProps: any[] = vfnote.getKeyProps();
                if (keyProps[i + 1]?.line - keyProps[i].line === 0.5 && notes[i + 1].sourceNote.NoteheadParentheses) {
                    for (const [position, y] of [[VF.Modifier.Position.LEFT, -1], [VF.Modifier.Position.RIGHT, 1]]) {
                        const parenthesis: VexFlowNoteheadParenthesis = new VexFlowNoteheadParenthesis(position);
                        parenthesis.aroundSecond = true;
                        (parenthesis as any).setYShift(y * unitInPixels / 4);
                        vfnote.addModifier(y < 0 ? i : i + 1, parenthesis);
                    }
                    i++;
                    continue;
                }
                vfnote.addModifier(i, new VexFlowNoteheadParenthesis(VF.Modifier.Position.LEFT));
                vfnote.addModifier(i, new VexFlowNoteheadParenthesis(VF.Modifier.Position.RIGHT));
            }
        }

        // tremolo between two notes: lengthen the stem if necessary to make room for the strokes (e.g. for 4+ strokes),
        //   as recommended by Gould (Behind Bars). The strokes are drawn in VexFlowMusicSheetDrawer.drawTremolosBetweenNotes().
        let tremoloBetweenNotes: TremoloBetweenNotes;
        for (const note of notes) {
            if (note.sourceNote.TremoloInfo?.tremoloBetweenNotes) {
                tremoloBetweenNotes = note.sourceNote.TremoloInfo.tremoloBetweenNotes;
                break;
            }
        }
        if (tremoloBetweenNotes?.strokes > 0 && !gve.parentVoiceEntry.IsGrace && vfnote.hasStem()) {
            (vfnote as any).osmdTremoloBetweenNotes = true; // see VexFlowPatch/src/stavenote.js joinParallelStems()
            const strokesHeight: number = tremoloBetweenNotes.strokes * rules.TremoloBetweenNotesStrokeThickness +
                (tremoloBetweenNotes.strokes - 1) * rules.TremoloBetweenNotesStrokeGap;
            // strokes + padding towards notehead and stem tip (or beam) + half notehead height (the strokes region starts at the
            //   notehead's edge):
            const wantedStemLengthPx: number = (strokesHeight + 2 * rules.TremoloBetweenNotesYPadding + 0.5 +
                VexFlowMusicSheetDrawer.tremoloBeamHeight(firstNote)) * unitInPixels;
            if (wantedStemLengthPx > (VF.Stem as any).HEIGHT) { // default stem length (35px = 3.5 units)
                (vfnote as any).setStemLength(wantedStemLengthPx); // sets vfnote.stemExtensionOverride
                vfnote.getStem()?.setExtension(vfnote.getStemExtension()); // apply to the already built stem
            }
        }

        // half note tremolo: set notehead to half note (Vexflow otherwise takes the notehead from duration) (Hack)
        if (firstNote.Length.RealValue === 0.25 && firstNote.Notehead && firstNote.Notehead.Filled === false) {
            const keyProps: object[] = vfnote.getKeyProps();
            for (let i: number = 0; i < keyProps.length; i++) {
                (<any>keyProps[i]).code = "v81";
            }
        }
        // too early for this to be set, unless we read the custom notehead from XML, so this might be useful in future:
        //   (currently, custom notehead is set in VexFlowVoiceEntry.applyCustomNoteheads(), which happens after load(), unlike this)
        // for (let i: number = 0; i < notes.length; i++) {
        //     const note: VexFlowGraphicalNote = notes[i] as VexFlowGraphicalNote;
        //     if (note.sourceNote.CustomNoteheadVFCode) {
        //         // (vfnote as any).customGlyphs[i] = note.CustomNoteheadVFCode;
        //         const keyProps: Object[] = vfnote.getKeyProps();
        //         (<any>keyProps[i]).code = note.sourceNote.CustomNoteheadVFCode;
        //     }
        // }

        for (let i: number = 0, len: number = numDots; i < len; ++i) {
            vfnote.addDotToAll();
        }
        return vfnote;
    }

    /** Whether another voice has a visible note (or rest) on the note's staff sounding at the same time as it (Schumann,
     *  Myrthen 2 m19: the left hand's chords after the first beat are alone, their staccatos stay above). */
    public static hasOtherVoiceAtTime(gNote: GraphicalNote): boolean {
        // (the times of the graphical staff entries: a voice entry's Timestamp can be unset here, Couperin's ornaments)
        const voiceEntry: VoiceEntry = gNote.sourceNote.ParentVoiceEntry;
        const ownEntry: GraphicalStaffEntry = gNote.parentVoiceEntry?.parentStaffEntry;
        if (!ownEntry?.relInMeasureTimestamp) {
            return false;
        }
        const start: number = ownEntry.relInMeasureTimestamp.RealValue;
        const end: number = start + gNote.sourceNote.Length.RealValue;
        for (const staffEntry of ownEntry.parentMeasure?.staffEntries ?? []) {
            const noteStart: number = staffEntry.relInMeasureTimestamp?.RealValue;
            if (noteStart === undefined || noteStart >= end) {
                continue;
            }
            for (const gve of staffEntry.graphicalVoiceEntries) {
                const other: VoiceEntry = gve.parentVoiceEntry;
                if (other.ParentVoice === voiceEntry.ParentVoice || other.IsGrace) {
                    continue;
                }
                for (const note of gve.notes) {
                    if (note.sourceNote.PrintObject && noteStart + note.sourceNote.Length.RealValue > start) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    /**
     * The note gNote's articulation is drawn at: gNote, but of a chord on several staves with one stem the marks on the
     * stem's side go to the stem's end, on another staff (Schumann, Piano Quartet Op. 47 III, piano m75-76: the staccatos of
     * the notes on the lower staff were drawn on the chord's notehead on the upper staff, where that part's stem goes to).
     * Undefined if the chord has the same mark there. Same as osmd-dart.
     */
    private static crossStaffChordMarkNote(gNote: GraphicalNote, articulation: Articulation, position: number,
                                           rules: EngravingRules): GraphicalNote {
        const source: VoiceEntry = gNote.sourceNote.ParentVoiceEntry;
        if (!CrossStaffChord.isTailPart(source)) {
            return gNote;
        }
        const stemSide: number = CrossStaffChord.stemDirection(source) === StemDirectionType.Down ?
            VF.Modifier.Position.BELOW : VF.Modifier.Position.ABOVE;
        if (position !== stemSide) {
            return gNote;
        }
        const tip: VoiceEntry = CrossStaffChord.tipPart(source);
        if (tip.Articulations.some(other => other.printObject !== false && other.articulationEnum === articulation.articulationEnum)) {
            return undefined;
        }
        return rules.GNote(tip.Notes[0]) ?? gNote;
    }

    public static generateArticulations(vfnote: VF.StemmableNote, gNote: GraphicalNote,
                                        rules: EngravingRules): void {
        if (!vfnote || vfnote.getAttribute("type") === "GhostNote") {
            return;
        }

        const ownMarks: VF.Modifier[] = (gNote.parentVoiceEntry as VexFlowVoiceEntry).crossStaffChordMarks ?? [];
        for (const mark of ownMarks.splice(0)) {
            (vfnote as StaveNote).addModifier(0, mark);
        }
        // While another voice sounds in the staff, a mark at the note head faces it, e.g. the accent above a stem-down A4
        //   lands on the head of a stem-up C5 of the other voice. Two parts sharing a staff put their marks at the stem end
        //   instead (Gould, Behind Bars, pp. 117-118). A beamed group is placed as a whole, at the stem end if another voice
        //   sounds during any of its notes: not some dots below the heads and some above the beam. A placement from the XML
        //   still wins.
        //   Of a chord, only the first note in the XML is in the beam (not necessarily gNote, the lowest).
        const articulations: Articulation[] = VexFlowConverter.getDrawnArticulations(gNote.sourceNote.ParentVoiceEntry);
        const beamNotes: Note[] = gNote.sourceNote.ParentVoiceEntry.Notes[0].NoteBeam?.Notes ?? [gNote.sourceNote];
        const otherVoiceSounding: boolean = articulations.length > 0 &&
            beamNotes.some((note: Note) => VexFlowConverter.otherVoiceSoundsDuring(note.ParentVoiceEntry));
        // the harmonic and bow signs drawn as labels among the fingerings
        const labelSigns: OtherTechnical[] = VexFlowHarmonicGlyph.outsideFingerings(
            gNote.sourceNote.ParentVoiceEntry, gNote.parentVoiceEntry.parentStaffEntry.parentMeasure, rules);
        // the first bowing on each side: further ones stand beside it (VexFlowPatch articulation.js, drawRow())
        const firstBowings: Map<number, { vfArt: VF.Articulation, placed: boolean }> =
            new Map<number, { vfArt: VF.Articulation, placed: boolean }>();
        for (const articulation of VexFlowConverter.harmonicsInsideFermata(gNote.sourceNote.ParentVoiceEntry.Articulations)) {
            if (articulation.printObject === false) {
                continue; // of a <notations print-object="no">: played only
            }
            if (VexFlowHarmonicGlyph.isDrawnAsLabel(articulation, labelSigns)) {
                continue;
            }
            let vfArtPosition: number = VF.Modifier.Position.ABOVE;

            if (otherVoiceSounding) {
                if (vfnote.getStemDirection() === VF.Stem.DOWN) {
                    vfArtPosition = VF.Modifier.Position.BELOW;
                }
            } else if (vfnote.getStemDirection() === VF.Stem.UP) {
                vfArtPosition = VF.Modifier.Position.BELOW;

                // if rules.ArticulationAboveNoteForStemUp set:
                // set accents (>/^) and other articulations above note instead of below (if conditions met).
                //   Applies to accents (>/^), staccato (.), pizzicato (+), mainly (in our samples).
                //   Note that this can look bad for some piano score in the left hand,
                //   which we try to check below, though some xmls make it hard to detect the left hand
                //   by using one piano instrument per staffline instead of uniting both hands in one instrument. (e.g. An die Musik)
                if (rules.ArticulationAboveNoteForStemUp) {
                    const parentMeasure: GraphicalMeasure = gNote.parentVoiceEntry.parentStaffEntry.parentMeasure;
                    const parentStaff: Staff = parentMeasure?.ParentStaff;
                    const staves: Staff[] = parentStaff?.ParentInstrument.Staves;
                    // if not piano left hand / last staffline of system:
                    if (staves.length === 1 ||
                        staves.length === 2 && parentStaff !== staves[1]) {
                            // don't do this for piano left hand. See Schubert An die Musik left hand: looks bad with accents below
                            vfArtPosition = VF.Modifier.Position.ABOVE;
                    }
                    // this "piano left hand check" could be extended to also match old scores using 1 instrument per hand,
                    //   but this can get complicated especially if there's also e.g. a voice instrument above. (e.g. Schubert An die Musik)
                }
            }
            // two voices on the staff: outside, on the voice's stem side (the upper voice's above, the lower voice's
            //   below), not on the notehead side between the voices (Caccini, Amarilli, Schirmer, piano m4, m11-12)
            if (VexFlowConverter.hasOtherVoiceAtTime(gNote)) {
                vfArtPosition = vfnote.getStemDirection() === VF.Stem.UP ? VF.Modifier.Position.ABOVE : VF.Modifier.Position.BELOW;
            }
            let vfArt: VF.Articulation = undefined;
            const articulationEnum: ArticulationEnum = articulation.articulationEnum;
            if (rules.ArticulationPlacementFromXML) {
                if (articulation.placement === PlacementEnum.Above) {
                    vfArtPosition = VF.Modifier.Position.ABOVE;
                } else if (articulation.placement === PlacementEnum.Below) {
                    vfArtPosition = VF.Modifier.Position.BELOW;
                } // else if undefined: don't change
            }
            switch (articulationEnum) {
                case ArticulationEnum.accent: {
                    vfArt = new VF.Articulation("a>");
                    const slurs: Slur[] = gNote.sourceNote.NoteSlurs;
                    for (const slur of slurs) {
                        // the accent moves away from the start of a slur on its own side only: an accent above the note
                        //   of a slur below it was pushed down into the notes (Schumann, Myrthen 11 m12, left hand)
                        if (slur.StartNote === gNote.sourceNote) {
                            if (slur.PlacementXml === PlacementEnum.Above && vfArtPosition === VF.Modifier.Position.ABOVE) {
                                vfArt.setYShift(-rules.SlurStartArticulationYOffsetOfArticulation * 10);
                            } else if (slur.PlacementXml === PlacementEnum.Below && vfArtPosition === VF.Modifier.Position.BELOW) {
                                vfArt.setYShift(rules.SlurStartArticulationYOffsetOfArticulation * 10);
                            }
                        }
                    }
                    VexFlowConverter.keepArticulationClearOfOtherVoices(
                        vfArt, VexFlowConverter.crossStaffChordMarkNote(gNote, articulation, vfArtPosition, rules) ?? gNote);
                    (vfArt as any).render_options = {
                        ...(vfArt as any).render_options,
                        extra_left_px: 0,
                        extra_right_px: 0,
                    };
                    // Override the articulation's width calculation to prevent extra spacing
                    const originalGetWidth: any = (vfArt as any).getWidth;
                    if (originalGetWidth) {
                        (vfArt as any).getWidth = function (): number {
                        return 0; // Return 0 width to prevent articulations from adding spacing
                        // best example: Schubert - An die Musik, measure 2
                        };
                    }
                    break;
                }
                case ArticulationEnum.breathmark: {
                    // "abr|": the upbow breath mark, "abrv": the tick breath mark (VexFlowPatch articulation.js; the
                    // tick is drawn from OSMD's outline, this font has none). The salzedo breath mark stays a comma:
                    // no glyph here nor in the app's font, and the corpus has none.
                    vfArt = new VF.Articulation(articulation.breathMark === BreathMarkValue.upbow ? "abr|" :
                        articulation.breathMark === BreathMarkValue.tick ? "abrv" : "abr");
                    if (articulation.placement === PlacementEnum.Above) {
                        vfArtPosition = VF.Modifier.Position.ABOVE;
                    }
                    (vfArt as any).breathMarkDistance = rules.BreathMarkDistance; // default 0.8 = 80% towards next note or staff end
                    break;
                }
                case ArticulationEnum.caesura: {
                    // "acs": the caesura (VexFlowPatch articulation.js), the two strokes across the staff's top line,
                    // between its note and the next one like a breath mark, whatever its note's height and its placement.
                    // The plain caesura is the only shape (the <caesura> value isn't read, the corpus has none).
                    vfArt = new VF.Articulation("acs");
                    vfArtPosition = VF.Modifier.Position.ABOVE;
                    (vfArt as any).breathMarkDistance = rules.BreathMarkDistance;
                    break;
                }
                case ArticulationEnum.downbow: {
                    vfArt = new VF.Articulation("am");
                    if (articulation.placement === undefined) { // downbow/upbow should be above by default
                        vfArtPosition = VF.Modifier.Position.ABOVE;
                        articulation.placement = PlacementEnum.Above;
                    }
                    break;
                }
                case ArticulationEnum.fermata: {
                    vfArtPosition = VF.Modifier.Position.ABOVE;
                    articulation.placement = PlacementEnum.Above;
                    if (VexFlowConverter.fermataDrawnByOtherVoice(gNote, articulationEnum, vfArtPosition)) {
                        continue;
                    }
                    vfArt = new VF.Articulation("a@a");
                    // Written after the caesura in the XML, it stands over it (Lehár, Vilia, piano m4) and is in front of it in
                    //   the model (ArticulationReader.addFermata()); else it is the note's or rest's (Smetana, String Quartet
                    //   No. 1 I m136; Schulhoff, String Quartet No. 1 m23). As osmd_dart.
                    const marks: Articulation[] = gNote.sourceNote.ParentVoiceEntry.Articulations;
                    (vfArt as any).overCaesura = marks.slice(marks.indexOf(articulation) + 1).some(mark =>
                        mark.articulationEnum === ArticulationEnum.caesura && mark.printObject !== false);
                    break;
                }
                case ArticulationEnum.marcatodown: {
                    vfArt = new VF.Articulation("a|"); // Vexflow only knows marcato up, so we use a down stroke here.
                    break;
                }
                case ArticulationEnum.marcatoup: {
                    vfArt = new VF.Articulation("a^");
                    // according to Gould - Behind Bars, Marcato should always be above the staff, regardless of stem direction.
                    vfArtPosition = VF.Modifier.Position.ABOVE;
                    // alternative: place close to note (below staff if below 3rd line). looks strange though, see test_marcato_position
                    // if (rules.PositionMarcatoCloseToNote) {
                    //     const noteLine: number = vfnote.getLineNumber();
                    //     if (noteLine > 3) {
                    //         vfArtPosition = VF.Modifier.Position.ABOVE;
                    //     } else {
                    //         vfArtPosition = VF.Modifier.Position.BELOW;
                    //     }
                    //     //console.log("measure " + gNote.parentVoiceEntry.parentStaffEntry.parentMeasure.MeasureNumber + ", line " + noteLine);
                    // }
                    break;
                }
                case ArticulationEnum.invertedfermata: {
                    // drawn at the last voice entry with a printed note of the staff entry (when that is lower), see
                    //   getDrawnArticulations()
                    vfArtPosition = VF.Modifier.Position.BELOW;
                    articulation.placement = PlacementEnum.Below;
                    if (VexFlowConverter.fermataDrawnByOtherVoice(gNote, articulationEnum, vfArtPosition)) {
                        continue;
                    }
                    vfArt = new VF.Articulation("a@u");
                    break;
                }
                case ArticulationEnum.lefthandpizzicato: {
                    vfArt = new VF.Articulation("a+");
                    break;
                }
                case ArticulationEnum.naturalharmonic: {
                    vfArt = new VF.Articulation("ah");
                    break;
                }
                case ArticulationEnum.snappizzicato: {
                    vfArt = new VF.Articulation("ao");
                    break;
                }
                case ArticulationEnum.staccatissimo: {
                    vfArt = new VF.Articulation("av");
                    break;
                }
                case ArticulationEnum.staccato: {
                    // with a single-note tremolo: one dot per repetition (VexFlowTremoloStaccato)
                    const dotCount: number = VexFlowTremoloStaccato.dotCount(gNote.sourceNote.ParentVoiceEntry, rules);
                    vfArt = dotCount > 1
                        ? new VexFlowTremoloStaccato(dotCount, rules.TremoloStaccatoDotSpacing * unitInPixels)
                        : new VF.Articulation("a.");
                    break;
                }
                case ArticulationEnum.tenuto: {
                    vfArt = new VF.Articulation("a-");
                    break;
                }
                case ArticulationEnum.upbow: {
                    vfArt = new VF.Articulation("a|");
                    if (articulation.placement === undefined) { // downbow/upbow should be above by default
                        vfArtPosition = VF.Modifier.Position.ABOVE;
                        articulation.placement = PlacementEnum.Above;
                    }
                    break;
                }
                case ArticulationEnum.strongaccent: {
                    vfArt = new VF.Articulation("a^");
                    break;
                }
                case ArticulationEnum.otherarticulation: {
                    if (articulation.value === "/") { // (a host may add others, which it draws itself)
                        vfArt = new VF.Articulation("a/"); // VexFlowPatch articulation.js
                    }
                    break;
                }
                default: {
                    break;
                }
            }
            const markNote: GraphicalNote = VexFlowConverter.crossStaffChordMarkNote(gNote, articulation, vfArtPosition, rules);
            if (vfArt && markNote) { // (no markNote: the chord's end has the same mark)
                vfArt.setPosition(vfArtPosition);
                if (GraphicalSlur.goesOutsideSlurs(articulationEnum)) {
                    // an accent or a marcato goes beyond a slur on its side (VexFlowMusicSheetCalculator.layoutFermatasOverSlurs())
                    (vfArt as any).goesOutsideSlurs = true;
                }
                // "(𝄐)", "(,)": an optional fermata, an editorial breath mark, drawn by the patched VexFlow articulation
                (vfArt as any).parentheses = articulation.parentheses;
                const markEntry: VexFlowVoiceEntry = markNote.parentVoiceEntry as VexFlowVoiceEntry;
                const markVfNote: any = markNote === gNote ? vfnote : markEntry.vfStaveNote;
                if (markVfNote) {
                    markVfNote.addModifier(0, vfArt);
                } else {
                    markEntry.crossStaffChordMarks.push(vfArt);
                }
                if (articulationEnum === ArticulationEnum.fermata || articulationEnum === ArticulationEnum.invertedfermata) {
                    VexFlowConverter.stackOutsideOrnament(vfArt, markNote);
                    (vfArt as any).centerRestPair = markNote.sourceNote.ParentVoiceEntry.centerRestFermata;
                    if ((vfArt as any).centerRestPair) {
                        const owner: VoiceEntry = markNote.sourceNote.ParentVoiceEntry;
                        const mid: number = owner.Timestamp.RealValue + markNote.sourceNote.Length.RealValue / 2;
                        const column = markNote.sourceNote.SourceMeasure.VerticalSourceStaffEntryContainers.find(
                            c => Math.abs(c.Timestamp.RealValue - mid) < 1e-8);
                        const peer = column?.StaffEntries.filter(s => !!s).map(s => s.VoiceEntries.find(e =>
                            e.ParentVoice.Parent === owner.ParentVoice.Parent && e.Notes[0]?.isRest() &&
                            e.Articulations.some(a => a.articulationEnum === articulationEnum))).find(e => !!e);
                        if (peer) {
                            (vfArt as any).restPartner = () => (rules.GNote(peer.Notes[0])?.parentVoiceEntry as VexFlowVoiceEntry)?.vfStaveNote;
                        }
                    }
                }
                if (articulation.isBowing) {
                    const first: { vfArt: VF.Articulation, placed: boolean } = firstBowings.get(vfArtPosition);
                    if (first) {
                        (first.vfArt as any).addToRow(vfArt);
                        if (first.placed) { // (beyond an ornament only where the XML places it)
                            VexFlowConverter.stackOutsideOrnament(first.vfArt, markNote);
                        }
                    } else {
                        firstBowings.set(vfArtPosition, { vfArt, placed: articulation.placementXml !== undefined });
                    }
                }
            }
        }
        // an <accidental-mark> outside <ornaments>: an editorial accidental above (or below) the note, placed like an
        //   articulation, under an ornament of the note (Saint-Saëns, Bassoon Sonata Op. 168). As osmd_dart.
        for (const mark of gNote.sourceNote.ParentVoiceEntry.AccidentalMarks) {
            const position: number = mark.placement === PlacementEnum.Below ? VF.Modifier.Position.BELOW : VF.Modifier.Position.ABOVE;
            (vfnote as StaveNote).addModifier(0, new VexFlowAccidentalMark(Pitch.accidentalVexflow(mark.accidental), position));
        }
    }

    /**
     * A fermata or an aspiration on the side of its note where the note has an ornament goes beyond the ornament, not
     * between it and the note (Couperin, Concerts royaux I Menuet en trio m8-9, IV Rigaudon m22, as in the 1722 print).
     * VexFlow formats the articulations before the ornaments, so an articulation is always next to its note. This one
     * takes no text line: the ornament keeps the place it has alone (clear of the staff, the other voices' stems and a
     * slur) and draws the articulation over its ink, which then covers both (VexFlowPatch articulation.js, ornament.js).
     * Other articulations (a staccato, an accent) stay next to the note. The aspiration is a host's custom articulation
     * (Opusis 02front), which calls this for it. As in osmd_dart (VexFlowStackedArticulation).
     */
    public static stackOutsideOrnament(vfArt: VF.Articulation, gNote: GraphicalNote): void {
        const ornament: OrnamentContainer = gNote?.sourceNote?.ParentVoiceEntry?.OrnamentContainer;
        if (!ornament ||
            ornament.GetOrnament === OrnamentEnum.DelayedTurn || ornament.GetOrnament === OrnamentEnum.DelayedInvertedTurn) {
            return;
        }
        const ornamentPosition: number = ornament.placement === PlacementEnum.Below ? VF.Modifier.Position.BELOW : VF.Modifier.Position.ABOVE;
        if (vfArt.getPosition() === ornamentPosition) {
            (vfArt as any).stackedOutsideOrnament = true;
        }
    }

    /** Whether the printed, non-rest notes of `entry` reach as low as the ones of `other` (by pitch, same staff) or lower. */
    private static reachesAsLow(entry: VoiceEntry, other: VoiceEntry): boolean {
        const lowest: (voiceEntry: VoiceEntry) => number = (voiceEntry: VoiceEntry): number => Math.min(...voiceEntry.Notes
            .filter(note => note.PrintObject && !note.isRest() && note.Pitch)
            .map(note => note.Pitch.getHalfTone()));
        const own: number = lowest(entry);
        return Number.isFinite(own) && own <= lowest(other);
    }

    /** The staff entry's last voice entry (in the order they are converted) with a printed, non-rest note, or undefined. */
    private static lastVoiceEntryWithPrintedNote(staffEntry: SourceStaffEntry): VoiceEntry {
        let last: VoiceEntry = undefined;
        for (const entry of staffEntry.VoiceEntries) {
            if (!entry.IsGrace && entry.Notes.some(note => note.PrintObject && !note.isRest())) {
                last = entry;
            }
        }
        return last;
    }

    /**
     * One fermata at one place: another voice of the note's staff entry (same staff, same time) has the same fermata on
     * the same side, and its note is further out on that side (or as far, and it comes first). Couperin I Menuet en trio
     * m8-9: the two upper voices, each with a fermata over it, were drawn as two arcs; the one over the upper voice (beyond
     * its tremblement) stands for both, as each part's single fermata in the 1722 print. A fermata is always above here
     * (an inverted one below). As in osmd_dart (VexFlowMeasure._fermataDrawnByOtherVoice).
     */
    public static fermataDrawnByOtherVoice(gNote: GraphicalNote, fermata: ArticulationEnum, position: number): boolean {
        const ownEntry: GraphicalVoiceEntry = gNote.parentVoiceEntry;
        const staffEntry: GraphicalStaffEntry = ownEntry?.parentStaffEntry;
        const ownNote: any = (ownEntry as VexFlowVoiceEntry)?.vfStaveNote;
        if (!staffEntry || !ownNote) {
            return false;
        }
        const above: boolean = position === VF.Modifier.Position.ABOVE;
        const extreme: (note: any) => number = (note: any): number => {
            const lines: number[] = note.getKeyProps().map((key: any) => key.line);
            return above ? Math.max(...lines) : -Math.min(...lines);
        };
        const own: number = extreme(ownNote);
        let before: boolean = true;
        for (const other of staffEntry.graphicalVoiceEntries) {
            if (other === ownEntry) {
                before = false;
                continue;
            }
            const otherNote: any = (other as VexFlowVoiceEntry).vfStaveNote;
            // (a chord set beside the other voices', VoiceEntry.besideShift, has its own fermata)
            if (!otherNote || other.parentVoiceEntry.IsGrace ||
                other.parentVoiceEntry.besideShift !== ownEntry.parentVoiceEntry.besideShift ||
                !other.parentVoiceEntry.Articulations.some(mark => mark.articulationEnum === fermata)) {
                continue;
            }
            const theirs: number = extreme(otherNote);
            if (theirs > own || theirs === own && before) {
                return true;
            }
        }
        return false;
    }

    /**
     * An articulation on the notehead side of its note goes beyond the notes (and stems) of the other voices of the staff
     * at the same time that are on that side: else it is drawn between them (Schumann, Myrthen 11 m12: the accent of the
     * left hand's lower voice, F#3 with a down stem, inside the upper voice's chord A3-F#4 above it; the engraving puts it
     * above that chord's stem). The other voices' notes are formatted only when the measure is drawn, so the shift is
     * computed then (also for the skyline). It is added to the articulation's own y shift (e.g. at a slur start).
     */
    public static keepArticulationClearOfOtherVoices(vfArt: VF.Articulation, gNote: GraphicalNote): void {
        const ownEntry: GraphicalVoiceEntry = gNote.parentVoiceEntry;
        const staffEntry: GraphicalStaffEntry = ownEntry?.parentStaffEntry;
        if (!staffEntry) {
            return;
        }
        const art: any = vfArt;
        const draw: () => void = art.draw;
        // otherVoicesYShift: the shift added by the last draw: a y shift set by others is kept, and the clearance isn't added
        //   twice. Unset where a re-render restores the y shift (VexFlowMusicSheetCalculator.calculateMeasureXLayout()).
        art.draw = function (): void {
            const baseShift: number = (this.y_shift ?? 0) - (this.otherVoicesYShift ?? 0);
            this.otherVoicesYShift = VexFlowConverter.otherVoicesArticulationShift(this, ownEntry, staffEntry, baseShift);
            this.y_shift = baseShift + this.otherVoicesYShift;
            draw.call(this);
        };
    }

    /** A longer stem (staff spaces) of another voice is one on to the other staff, see otherVoicesArticulationShift(). As osmd-dart. */
    private static readonly LongestStemBesideArticulation: number = 6;

    /** The y shift (px) that puts the articulation beyond the other voices' notes on its side, see keepArticulationClearOfOtherVoices(). */
    private static otherVoicesArticulationShift(art: any, ownEntry: GraphicalVoiceEntry, staffEntry: GraphicalStaffEntry,
                                                baseShift: number): number {
        const note: any = art.getNote();
        const stave: any = note?.getStave();
        art.textLineAtOwnHead = undefined;
        if (!stave) {
            return 0;
        }
        const space: number = stave.getSpacingBetweenLines();
        const above: boolean = art.getPosition() === VF.Modifier.Position.ABOVE;
        const ownYs: number[] = note.getYs();
        const ownHead: number = above ? Math.min(...ownYs) : Math.max(...ownYs);
        // where articulation.js draws it (before its y shift and the snapping to the staff spaces)
        const stemUp: boolean = note.getStemDirection() === VF.Stem.UP;
        const onStemTip: boolean = note.hasStem() && (above === stemUp);
        let start: number = ownHead;
        if (note.hasStem()) {
            const stemExtents: any = note.getStemExtents();
            start = onStemTip ? stemExtents.topY : stemExtents.baseY;
        }
        const offset: number = ((art.text_line ?? 0) + (onStemTip ? 0.5 : 1)) * space;
        const natural: number = art.outsideStaffAtStemEnd(above ? start - offset : start + offset) + baseShift;
        let extreme: number = undefined;
        let nearest: number = undefined; // the end toward the articulation's note of the other voices on that side
        for (const entry of staffEntry.graphicalVoiceEntries) {
            if (entry === ownEntry || entry.parentVoiceEntry?.IsGrace ||
                !entry.notes.some(n => n.sourceNote.PrintObject && !n.sourceNote.isRest())) {
                continue;
            }
            const other: any = (entry as VexFlowVoiceEntry).vfStaveNote;
            if (!other || other === note || other.getStave?.() !== stave || !other.getYs) {
                continue;
            }
            // a note's y values are only updated when its voice is drawn (setStave): a voice drawn after this one still has
            //   those of the last pass (the skyline's). Refresh them against the stave's current position.
            other.setStave(stave);
            const ys: number[] = other.getYs();
            // only the voices whose notes are on the articulation's side of its note
            if (above ? Math.min(...ys) >= ownHead : Math.max(...ys) <= ownHead) {
                continue;
            }
            let top: number = Math.min(...ys) - space / 2;
            let bottom: number = Math.max(...ys) + space / 2;
            if (other.hasStem?.()) {
                const stemExtents: any = other.getStemExtents();
                // A stem on to a chord of the other staff is no end to go beyond: over it the accent stood among that chord's heads
                //   (Arends, Concertino op. 7, Piano m11 and m12). It goes beyond the heads of its own staff, beside the stem.
                const longest: number = VexFlowConverter.LongestStemBesideArticulation * space;
                if (Math.min(...ys) - Math.min(stemExtents.topY, stemExtents.baseY) <= longest) {
                    top = Math.min(top, stemExtents.topY, stemExtents.baseY);
                }
                if (Math.max(stemExtents.topY, stemExtents.baseY) - Math.max(...ys) <= longest) {
                    bottom = Math.max(bottom, stemExtents.topY, stemExtents.baseY);
                }
            }
            const near: number = above ? bottom : top;
            nearest = nearest === undefined ? near : above ? Math.max(nearest, near) : Math.min(nearest, near);
            // the articulation (about a space high, drawn above/below its y) doesn't reach this voice: nothing to avoid
            if (above ? bottom <= natural - space || top >= natural : top >= natural + space || bottom <= natural) {
                continue;
            }
            extreme = extreme === undefined ? (above ? top : bottom) : above ? Math.min(extreme, top) : Math.max(extreme, bottom);
        }
        if (extreme === undefined) {
            return 0;
        }
        const margin: number = space / 2;
        // Vexflow stacks the marks of all voices at a time. Without the other voices' marks under it, it can have room right at its
        //   own head, as engraved there (Bruch, Romanze Op.85 m41, left hand: the accents of G3, stem up, and of G2, stem down)
        const stacked: number = onStemTip ? 0 : space * Math.min(...note.modifiers
            .filter((mark: any) => mark instanceof VF.Articulation && mark.getPosition() === art.getPosition())
            .map((mark: any) => mark.text_line ?? 0));
        if (stacked > 0) {
            const atHead: number = above ? natural + stacked : natural - stacked;
            if (above ? nearest <= atHead - space - margin : nearest >= atHead + space + margin) {
                art.textLineAtOwnHead = (art.text_line ?? 0) - stacked / space;
                return 0;
            }
        }
        return above ? Math.min(0, extreme - margin - natural) : Math.max(0, extreme + margin - natural);
    }

    /** The articulations with the rings (harmonics, open strings) before the fermatas: a ring is the note's, inside the
     *  fermata, whatever the order they are read in (Mendelssohn, Lied ohne Worte Op.109 m67: the ring stood over the fermata).
     *  Same as osmd-dart. */
    private static harmonicsInsideFermata(articulations: Articulation[]): Articulation[] {
        const isRing: (articulation: Articulation) => boolean =
            (articulation: Articulation): boolean => articulation.articulationEnum === ArticulationEnum.naturalharmonic;
        const firstFermata: number = articulations.findIndex((articulation: Articulation) =>
            articulation.articulationEnum === ArticulationEnum.fermata || articulation.articulationEnum === ArticulationEnum.invertedfermata);
        if (firstFermata < 0 || !articulations.slice(firstFermata).some(isRing)) {
            return articulations;
        }
        const after: Articulation[] = articulations.slice(firstFermata);
        return [...articulations.slice(0, firstFermata), ...after.filter(isRing), ...after.filter((a: Articulation) => !isRing(a))];
    }

    /** The articulations drawn at the voice entry's note: its own, but the inverted fermatas of its staff entry go to the
     *  staff entry's last voice entry with a printed note, so that they don't overlap the notes of the other voices (#1278):
     *  the fermata of a stem-up note is drawn right below a lower voice's note, not over it.
     *  Only to an entry with a printed note: at a hidden rest (print-object="no", the lower voice's filler at that time) the
     *  fermata was never drawn (Parisotti, Traetta Ombra cara Piano m11, m35). Not when the note itself is as low as the last
     *  entry's or lower (Brahms Op.63 No.2 Erinnerung Piano m102, Schumann Op.39 No.1 Piano m28: the bass voice's inverted
     *  fermata, then a tenor voice above it, last): below the bass note is where it goes anyway (see reachesAsLow()).
     *  The model stays as it is. Before, the fermata was added to the last voice entry's articulations (and stayed in its
     *  own voice entry's), so every further calculation, e.g. after updateGraphic(), drew it once more. */
    private static getDrawnArticulations(voiceEntry: VoiceEntry): Articulation[] {
        const isInvertedFermata: (articulation: Articulation) => boolean =
            (articulation: Articulation): boolean => articulation.articulationEnum === ArticulationEnum.invertedfermata;
        const staffEntry: SourceStaffEntry = voiceEntry.ParentSourceStaffEntry;
        const lastPrinted: VoiceEntry = staffEntry ? VexFlowConverter.lastVoiceEntryWithPrintedNote(staffEntry) : undefined;
        /** Whether the voice entry's inverted fermatas are drawn at lastPrinted instead of at its own note. */
        const movesFermatas: (entry: VoiceEntry) => boolean = (entry: VoiceEntry): boolean =>
            lastPrinted && entry !== lastPrinted && !VexFlowConverter.reachesAsLow(entry, lastPrinted);
        const articulations: Articulation[] = movesFermatas(voiceEntry) ?
            voiceEntry.Articulations.filter((articulation: Articulation): boolean => !isInvertedFermata(articulation)) :
            voiceEntry.Articulations.slice();
        if (voiceEntry === lastPrinted) {
            for (const otherVoiceEntry of staffEntry.VoiceEntries) {
                if (otherVoiceEntry !== voiceEntry && movesFermatas(otherVoiceEntry)) {
                    articulations.push(...otherVoiceEntry.Articulations.filter(isInvertedFermata));
                }
            }
        }
        return articulations;
    }

    /** Whether a visible note or rest of another voice in the staff sounds during the voice entry, e.g. a half note of
     *  another voice under the second quarter of the measure. Notes and rests that aren't drawn (see Note.isVisible()),
     *  e.g. of a voice only for playback, don't count. */
    private static otherVoiceSoundsDuring(voiceEntry: VoiceEntry): boolean {
        const length: (entry: VoiceEntry) => number =
            (entry: VoiceEntry): number => Math.max(...entry.Notes.map((note: Note) => note.Length.RealValue));
        const staffEntry: SourceStaffEntry = voiceEntry.ParentSourceStaffEntry;
        const staffIndex: number = staffEntry.ParentStaff.idInMusicSheet;
        const start: number = staffEntry.Timestamp.RealValue;
        const end: number = start + length(voiceEntry);
        for (const container of staffEntry.VerticalContainerParent.ParentMeasure.VerticalSourceStaffEntryContainers) {
            const otherStaffEntry: SourceStaffEntry = container.StaffEntries[staffIndex];
            const otherStart: number = otherStaffEntry?.Timestamp.RealValue;
            if (!otherStaffEntry || otherStart >= end) {
                continue;
            }
            for (const other of otherStaffEntry.VoiceEntries) {
                if (other.ParentVoice !== voiceEntry.ParentVoice && otherStart + length(other) > start &&
                    other.Notes.some((note: Note) => note.isVisible())) {
                    return true;
                }
            }
        }
        return false;
    }

    public static generateOrnaments(vfnote: VF.StemmableNote, oContainer: OrnamentContainer): void {
        let vfPosition: number = VF.Modifier.Position.ABOVE;
        if (oContainer.placement === PlacementEnum.Below) {
            vfPosition = VF.Modifier.Position.BELOW;
        }

        let vfOrna: VF.Ornament = undefined;
        switch (oContainer.GetOrnament) {
            case OrnamentEnum.DelayedInvertedTurn: {
                vfOrna = new VF.Ornament("turn_inverted");
                vfOrna.setDelayed(true);
                break;
            }
            case OrnamentEnum.DelayedTurn: {
                vfOrna = new VF.Ornament("turn");
                vfOrna.setDelayed(true);
                break;
            }
            case OrnamentEnum.InvertedMordent: {
                vfOrna = new VF.Ornament("mordent"); // Vexflow uses baroque, not MusicXML definition
                vfOrna.setDelayed(false);
                break;
            }
            case OrnamentEnum.InvertedTurn: {
                vfOrna = new VF.Ornament("turn_inverted");
                vfOrna.setDelayed(false);
                break;
            }
            case OrnamentEnum.Mordent: {
                vfOrna = new VF.Ornament("mordent_inverted");
                vfOrna.setDelayed(false);
                break;
            }
            case OrnamentEnum.Trill: {
                vfOrna = new VF.Ornament("tr");
                vfOrna.setDelayed(false);
                break;
            }
            case OrnamentEnum.Turn: {
                vfOrna = new VF.Ornament("turn");
                vfOrna.setDelayed(false);
                break;
            }
            default: {
                log.warn("unhandled OrnamentEnum type: " + oContainer.GetOrnament);
                return;
            }
        }
        // Two signs written on the note as one compound sign (OrnamentContainer.Stacked): the one nearer the note is the
        //   ornament drawn, the other is drawn beyond it (VexFlowPatch ornament.js: setStackedOrnament)
        if (vfOrna && oContainer.Stacked) {
            const mainCode: string = VexFlowConverter.stackedOrnamentCode(oContainer.GetOrnament);
            const otherCode: string = VexFlowConverter.stackedOrnamentCode(oContainer.Stacked.GetOrnament);
            if (mainCode && otherCode) {
                vfOrna = new VF.Ornament(oContainer.StackedInside ? otherCode : mainCode);
                vfOrna.setDelayed(false);
                (vfOrna as any).setStackedOrnament(oContainer.StackedInside ? mainCode : otherCode);
            }
        }
        if (vfOrna) {
            // a list of accidentals, which our VexFlowPatch of ornament.js draws side by side
            if (oContainer.LowerMarks.length > 1) {
                vfOrna.setLowerAccidental(oContainer.LowerMarks.reduce((codes, mark) =>
                    codes.concat(VexFlowConverter.ornamentAccidentals(mark.accidental, mark.xml)), [] as string[]) as any);
            } else if (oContainer.AccidentalBelow !== AccidentalEnum.NONE) {
                (vfOrna as any).lowerParentheses = oContainer.accidentalBelowParentheses;
                vfOrna.setLowerAccidental(
                    VexFlowConverter.ornamentAccidentals(oContainer.AccidentalBelow, oContainer.AccidentalBelowXml) as any);
            }
            if (oContainer.UpperMarks.length > 1) {
                vfOrna.setUpperAccidental(oContainer.UpperMarks.reduce((codes, mark) =>
                    codes.concat(VexFlowConverter.ornamentAccidentals(mark.accidental, mark.xml)), [] as string[]) as any);
            } else if (oContainer.AccidentalAbove !== AccidentalEnum.NONE) {
                (vfOrna as any).upperParentheses = oContainer.accidentalAboveParentheses;
                vfOrna.setUpperAccidental(
                    VexFlowConverter.ornamentAccidentals(oContainer.AccidentalAbove, oContainer.AccidentalAboveXml) as any);
            }
            vfOrna.setPosition(vfPosition);
            // VexFlowPatch (ornament.js): "(tr)" or "[tr]" from the <level> of the ornament's <notations>
            (vfOrna as any).levelEnclosure = oContainer.LevelEnclosure;
            (vfnote as StaveNote).addModifier(0, vfOrna);
        }
    }

    /** The VexFlow ornament of a sign that can be stacked with another (OrnamentContainer.Stacked), as in
     *  generateOrnaments(); undefined for the others (delayed turns). */
    private static stackedOrnamentCode(ornament: OrnamentEnum): string {
        switch (ornament) {
            case OrnamentEnum.InvertedMordent: return "mordent"; // Vexflow uses baroque, not MusicXML definition
            case OrnamentEnum.InvertedTurn: return "turn_inverted";
            case OrnamentEnum.Mordent: return "mordent_inverted";
            case OrnamentEnum.Trill: return "tr";
            case OrnamentEnum.Turn: return "turn";
            default: return undefined;
        }
    }

    /** The VexFlow accidentals of an ornament's accidental mark, from left to right. As for notes in StaveNote(),
     *  marks without a glyph of their own are drawn as two accidentals, e.g. sharp-sharp as two sharps. */
    public static ornamentAccidentals(accidental: AccidentalEnum, accidentalXml: string): string[] {
        switch (accidental) {
            case AccidentalEnum.DOUBLESHARP:
                return accidentalXml === "sharp-sharp" ? ["#", "#"] : ["##"];
            case AccidentalEnum.SHARP:
                return accidentalXml === "natural-sharp" ? ["n", "#"] : ["#"];
            case AccidentalEnum.FLAT:
                return accidentalXml === "natural-flat" ? ["n", "b"] : ["b"];
            case AccidentalEnum.TRIPLESHARP:
                return ["#", "##"];
            case AccidentalEnum.TRIPLEFLAT:
                return ["b", "bb"];
            default:
                return [Pitch.accidentalVexflow(accidental)];
        }
    }

    public static StrokeTypeFromArpeggioType(arpeggioType: ArpeggioType): VF.Stroke.Type {
        switch (arpeggioType) {
            case ArpeggioType.ARPEGGIO_DIRECTIONLESS:
                return VF.Stroke.Type.ARPEGGIO_DIRECTIONLESS;
            case ArpeggioType.BRUSH_DOWN:
                return VF.Stroke.Type.BRUSH_UP; // TODO somehow up and down are mixed up in Vexflow right now
            case ArpeggioType.BRUSH_UP:
                return VF.Stroke.Type.BRUSH_DOWN; // TODO somehow up and down are mixed up in Vexflow right now
            case ArpeggioType.RASQUEDO_DOWN:
                return VF.Stroke.Type.RASQUEDO_UP;
            case ArpeggioType.RASQUEDO_UP:
                return VF.Stroke.Type.RASQUEDO_DOWN;
            case ArpeggioType.ROLL_DOWN:
                return VF.Stroke.Type.ROLL_UP; // TODO somehow up and down are mixed up in Vexflow right now
            case ArpeggioType.ROLL_UP:
                return VF.Stroke.Type.ROLL_DOWN; // TODO somehow up and down are mixed up in Vexflow right now
            default:
                return VF.Stroke.Type.ARPEGGIO_DIRECTIONLESS;
        }
    }

    /**
     * Convert a set of GraphicalNotes to a VexFlow StaveNote
     * @param notes form a chord on the staff
     * @returns {VF.StaveNote}
     */
    public static CreateTabNote(gve: GraphicalVoiceEntry): VF.TabNote {
        const tabPositions: {str: number, fret: number}[] = [];
        const notes: GraphicalNote[] = gve.notes.reverse();
        const tabBends: { type: number, text: string }[][] = [];
        const frac: Fraction = gve.notes[0].graphicalNoteLength;
        const isTuplet: boolean = gve.notes[0].sourceNote.NoteTuplet !== undefined;
        let duration: string = VexFlowConverter.durations(frac, isTuplet)[0];
        let numDots: number = 0;
        const rules: EngravingRules = gve.parentStaffEntry.parentMeasure.parentSourceMeasure.Rules;
        let isXNotehead: boolean = false;
        for (const note of gve.notes) {
            const tabNote: TabNote = note.sourceNote as TabNote;
            const tabPhrases: { type: number, text: string }[] = [];
            tabBends.push(tabPhrases);
            let tabPosition: {str: number, fret: number} = {str: tabNote.DisplayedStringNumberTab, fret: tabNote.DisplayedFretNumber};
            if (!(note.sourceNote instanceof TabNote)) {
                log.info(`invalid tab note: ${note.sourceNote.Pitch.ToString()} in measure ${gve.parentStaffEntry.parentMeasure.MeasureNumber}` +
                    ", likely missing XML string+fret number.");
                tabPosition = {str: 1, fret: 0}; // random safe values, otherwise it's both undefined for invalid notes
            }
            if (rules.TabUseXNoteheadShapeForTabNote && note.sourceNote.Notehead?.Shape === NoteHeadShape.X) {
                (tabPosition as any).fret = "x";
                isXNotehead = true;
            }
            if (tabNote.FretVisible === false) {
                (tabPosition as any).fret = "";
            } else if (tabNote.FretParentheses) {
                (tabPosition as any).fret = `(${tabPosition.fret})`;
            }
            tabPositions.push(tabPosition);
            if (tabNote.BendArray && tabNote.isVisible()) {
                // Like Guitar Pro and MuseScore, a bend is labeled with how far the string is bent after it, from the unbent note:
                //   a half step and another half step are "1/2" and "Full", a release that leaves a half step is "1/2".
                let bentSemitones: number = 0;
                tabNote.BendArray.forEach( function( bend: {bendalter: number, direction: string} ): void {
                    if (bend.bendalter === 0) { return; }
                    if (bend.direction === "up") {
                        bentSemitones += Math.abs(bend.bendalter);
                        tabPhrases.push({type: VF.Bend.UP, text: VexFlowConverter.bendText(bentSemitones)});
                    } else {
                        bentSemitones -= Math.abs(bend.bendalter);
                        // a release back to the unbent note isn't labeled
                        tabPhrases.push({type: VF.Bend.DOWN, text: bentSemitones > 0 ? VexFlowConverter.bendText(bentSemitones) : ""});
                    }
                });
            }

            if (numDots < note.numberOfDots) {
                numDots = note.numberOfDots;
            }
        }
        for (let i: number = 0, len: number = numDots; i < len; ++i) {
            duration += "d";
        }

        const tabNoteStruct: { duration: string, positions: {str: number, fret: number}[] } = {
            duration: duration,
            positions: tabPositions,
        };
        const stemDirection: StemDirectionType = gve.parentVoiceEntry.WantedStemDirection;
        // MuseScore's stemless TAB and whole notes have no rhythm dots. Keep OSMD's default unchanged.
        // Hidden playback notes must not acquire a visible flag or dot; RenderHiddenNotes can opt them back in.
        const renderRhythm: boolean = rules.TabRhythmRendered && !gve.parentVoiceEntry.IsGrace &&
            notes.some(note => note.sourceNote.isVisible()) &&
            gve.parentVoiceEntry.StemDirectionXml !== StemDirectionType.None && stemDirection !== StemDirectionType.None &&
            (gve.notes[0].sourceNote.TypeLength ?? frac).RealValue < 1;
        let vfnote: VF.TabNote;
        if (gve.parentVoiceEntry?.IsGrace) {
            // Grace note in a tab staff: Vexflow's GraceTabNote draws the fret number smaller (scale 0.6, 7.5pt instead of 10pt font).
            //   It is drawn as part of a GraceNoteGroup attached to its main note, see VexFlowTabMeasure.graphicalMeasureCreatedCalculations() (#1721)
            vfnote = new (VF as any).GraceTabNote(tabNoteStruct); // GraceTabNote is missing in the vexflow typings
        } else {
            vfnote = renderRhythm ? new VF.TabNote(tabNoteStruct, true) : new VF.TabNote(tabNoteStruct);
            if (renderRhythm) {
                if (gve.notes[0].sourceNote.TypeLength?.RealValue === 0.5) {
                    // Like MuseScore, distinguish half notes from quarters with a half-length TAB rhythm stem.
                    (vfnote as any).setStemLength(vfnote.getStemLength() / 2); // the VexFlow typings omit the argument
                }
                vfnote.setStemDirection(stemDirection === StemDirectionType.Down ? VF.Stem.DOWN : VF.Stem.UP);
                gve.parentVoiceEntry.StemDirection = stemDirection === StemDirectionType.Down ? StemDirectionType.Down : StemDirectionType.Up;
            }
        }
        (vfnote as any).render_options.font = VexFlowConverter.vexFlowTextCssFont((vfnote as any).render_options.font, rules);
        if (isXNotehead) {
            // (vfnote as any).render_options.fretScale = rules.TabXNoteheadScale; // doesn't work, is overwritten later
            (vfnote as any).render_options.scale = rules.TabXNoteheadScale; // VexFlowPatch
            (vfnote as any).render_options.TabUseXNoteheadAlternativeGlyph = rules.TabUseXNoteheadAlternativeGlyph; // VexFlowPatch
            vfnote.updateWidth(); // use .scale, update glyph
        }
        if (rules.UsePageBackgroundColorForTabNotes) {
            (vfnote as any).BackgroundColor = rules.PageBackgroundColor; // may be undefined
        }
        // this fixes background color for rects around tab numbers if PageBackgroundColor set or transparent color unsupported.

        for (let i: number = 0, len: number = notes.length; i < len; i += 1) {
            (notes[i] as VexFlowGraphicalNote).setIndex(vfnote, i);
        }

        // VexFlow's Bend.format() moves each bend further right than the preceding bend of the same note.
        // Add the top string's bend first so that the curves stay nested instead of crossing.
        const bendIndices: number[] = tabBends.map((_, index) => index).sort((a, b) => tabPositions[a].str - tabPositions[b].str);
        for (const index of bendIndices) {
            const tabPhrases: {type: number, text: string}[] = tabBends[index];
            if (tabPhrases.length === 0) {
                continue;
            }
            // One Bend for all segments, so that a release continues from the preceding bend
            //   (the legacy constructor's release flag adds an up segment of its own).
            //   Without a width, VexFlow sizes each segment by its text (Bend.updateWidth()) like the legacy constructor;
            //   the typings require one.
            const bend: VF.Bend = new VF.Bend("", false, tabPhrases as { type: number, text: string, width: number }[]);
            VexFlowConverter.setVexFlowTextFontOfBend(bend, rules);
            vfnote.addModifier(bend, index);
        }

        // The duration already contains the dots in its ticks. Add only the glyphs, once per chord.
        if (renderRhythm) {
            for (let index: number = 0; index < numDots; index++) {
                vfnote.addModifier(new TabRhythmDot(), 0);
            }
        }

        return vfnote;
    }

    /**
     * Convert a ClefInstruction to a string represention of a clef type in VexFlow.
     *
     * @param clef The OSMD object to be converted representing the clef
     * @param size The VexFlow size to be used. Can be `default` or `small`.
     * As soon as #118 is done, this parameter will be dispensable.
     * @returns    A string representation of a VexFlow clef
     * @see        https://github.com/0xfe/vexflow/blob/master/src/clef.js
     * @see        https://github.com/0xfe/vexflow/blob/master/tests/clef_tests.js
     */
    public static Clef(clef: ClefInstruction, size: string = "default"): { type: string, size: string, annotation: string } {
        let type: string;
        let annotation: string;

        // Make sure size is either "default" or "small"
        if (size !== "default" && size !== "small") {
            log.warn(`Invalid VexFlow clef size "${size}" specified. Using "default".`);
            size = "default";
        }

        /*
         * For all of the following conversions, OSMD uses line numbers 1-5 starting from
         * the bottom, while VexFlow uses 0-4 starting from the top.
         */
        switch (clef.ClefType) {

            // G Clef
            case ClefEnum.G:
                switch (clef.Line) {
                    case 1:
                        type = "french"; // VexFlow line 4
                        break;
                    case 2:
                        type = "treble"; // VexFlow line 3
                        break;
                    default:
                        type = "treble";
                        log.error(`Clef ${ClefEnum[clef.ClefType]} on line ${clef.Line} not supported by VexFlow. Using default value "${type}".`);
                }
                break;

            // F Clef
            case ClefEnum.F:
                switch (clef.Line) {
                  case 4:
                      type = "bass"; // VexFlow line 1
                      break;
                  case 3:
                      type = "baritone-f"; // VexFlow line 2
                      break;
                  case 5:
                      type = "subbass"; // VexFlow line 0
                      break;
                  default:
                      type = "bass";
                      log.error(`Clef ${ClefEnum[clef.ClefType]} on line ${clef.Line} not supported by VexFlow. Using default value "${type}".`);
                }
                break;

            // C Clef
            case ClefEnum.C:
                switch (clef.Line) {
                  case 3:
                      type = "alto"; // VexFlow line 2
                      break;
                  case 4:
                      type = "tenor"; // VexFlow line 1
                      break;
                  case 1:
                      type = "soprano"; // VexFlow line 4
                      break;
                  case 2:
                      type = "mezzo-soprano"; // VexFlow line 3
                      break;
                  default:
                      type = "alto";
                      log.error(`Clef ${ClefEnum[clef.ClefType]} on line ${clef.Line} not supported by VexFlow. Using default value "${type}".`);
                }
                break;

            // Percussion Clef
            case ClefEnum.percussion:
                type = "percussion";
                break;

            // TAB Clef
            case ClefEnum.TAB:
                // only used currently for creating the notes in the normal stave: There we need a normal treble clef
                type = "treble";
                break;
            default:
                log.info("bad clef type: " + clef.ClefType);
                type = "treble";
        }

        // annotations in vexflow don't allow bass and 8va. No matter the offset :(
        if (clef.OctaveOffset === 1 && type !== "bass" ) {
            annotation = "8va";
        } else if (clef.OctaveOffset === -1) {
            annotation = "8vb";
        }
        return { type, size, annotation };
    }

    /**
     * Convert a RhythmInstruction to a VexFlow TimeSignature object
     * @param rhythm
     * @returns {VF.TimeSignature}
     * @constructor
     */
    public static TimeSignature(rhythm: RhythmInstruction): VF.TimeSignature {
        let timeSpec: string;
        switch (rhythm.SymbolEnum) {
            case RhythmSymbolEnum.NONE:
                timeSpec = (rhythm.NumeratorGroups?.join("+") ?? rhythm.Rhythm.Numerator) + "/" + rhythm.Rhythm.Denominator;
                break;
            case RhythmSymbolEnum.COMMON:
                timeSpec = "C";
                break;
            case RhythmSymbolEnum.CUT:
                timeSpec = "C|";
                break;
            case RhythmSymbolEnum.SINGLE_NUMBER:
                // no denominator: the VexFlowPatch TimeSignature centers the lone numerator on the staff
                timeSpec = (rhythm.NumeratorGroups?.join("+") ?? rhythm.Rhythm.Numerator).toString();
                break;
            default:
        }
        return new VF.TimeSignature(timeSpec);
    }

    /**
     * Convert a KeyInstruction to a string representing in VexFlow a key
     * @param key
     * @returns {string}
     */
    public static keySignature(key: KeyInstruction): string {
        if (!key) {
            return undefined;
        }
        let ret: string;
        switch (key.Mode) {
            case KeyEnum.minor:
                ret = VexFlowConverter.minorMap[key.Key] + "m";
                break;
            case KeyEnum.major:
                ret = VexFlowConverter.majorMap[key.Key];
                break;
            // some XMLs don't have the mode set despite having a key signature.
            case KeyEnum.none:
                ret = VexFlowConverter.majorMap[key.Key];
                break;
            default:
                ret = "C";
        }
        return ret;
    }

    /**
     * Converts a lineType to a VexFlow StaveConnector type
     * @param lineType
     * @returns {any}
     */
    public static line(lineType: SystemLinesEnum, linePosition: SystemLinePosition): any {
        switch (lineType) {
            case SystemLinesEnum.SingleThin:
                if (linePosition === SystemLinePosition.MeasureBegin) {
                    return VF.StaveConnector.type.SINGLE;
                }
                return VF.StaveConnector.type.SINGLE_RIGHT;
            case SystemLinesEnum.DoubleThin:
                return VF.StaveConnector.type.THIN_DOUBLE;
            case SystemLinesEnum.ThinBold:
                return VF.StaveConnector.type.BOLD_DOUBLE_RIGHT;
            case SystemLinesEnum.BoldThinDots:
                return VF.StaveConnector.type.BOLD_DOUBLE_LEFT;
            case SystemLinesEnum.DotsThinBold:
                return VF.StaveConnector.type.BOLD_DOUBLE_RIGHT;
            case SystemLinesEnum.DotsBoldBoldDots:
                return VF.StaveConnector.type.BOLD_DOUBLE_RIGHT;
            case SystemLinesEnum.None:
                return VF.StaveConnector.type.NONE;
            case SystemLinesEnum.Bold:
                return (VF.StaveConnector.type as any).HEAVY_RIGHT;
            case SystemLinesEnum.DoubleBold:
                // two heavy lines at the right of the staves, over their Barline.type.DOUBLE_HEAVY end barlines (VexFlowPatch).
                //   Without a type, the connector kept VexFlow's default DOUBLE, a heavy line left of the measure's start.
                return (VF.StaveConnector.type as any).DOUBLE_HEAVY_RIGHT;
            default:
                // the other styles (dashed, dotted, ...) are drawn as a regular barline in the staves
                //   (see VexFlowMeasure.addMeasureLine()). Without a type, the connector kept VexFlow's default DOUBLE.
                return VexFlowConverter.line(SystemLinesEnum.SingleThin, linePosition);
        }
    }

    /**
     * Construct a string which can be used in a CSS font property
     * @param fontSize
     * @param fontStyle
     * @param font
     * @returns {string}
     */
    public static font(fontSize: number, fontStyle: FontStyles = FontStyles.Regular,
                       font: Fonts = Fonts.TimesNewRoman, rules: EngravingRules, fontFamily: string = undefined): string {
        let style: string = "normal";
        let weight: string = "normal";
        let family: string = `'${rules.DefaultFontFamily}'`; // default "'Times New Roman'"

        switch (fontStyle) {
            case FontStyles.Bold:
                weight = "bold";
                break;
            case FontStyles.Italic:
                style = "italic";
                break;
            case FontStyles.BoldItalic:
                style = "italic";
                weight = "bold";
                break;
            case FontStyles.Underlined:
                // TODO
                break;
            default:
                break;
        }

        switch (font) { // currently not used
            case Fonts.Kokila:
                // TODO Not Supported
                break;
            default:
        }

        if (fontFamily && fontFamily !== "default") {
            family = `'${fontFamily}'`;
        }

        return style + " " + weight + " " + Math.floor(fontSize) + "px " + family;
    }

    /**
     * Sets EngravingRules.VexFlowTextFontFamily, if given, as the family of a font that VexFlow draws a text in,
     * e.g. a rehearsal mark's. The size, weight and style stay VexFlow's.
     */
    public static setVexFlowTextFontFamily(font: { family: string }, rules: EngravingRules): void {
        if (rules.VexFlowTextFontFamily) {
            font.family = rules.VexFlowTextFontFamily;
        }
    }

    /**
     * Returns the text of a tab bend that leaves the string bent by the given semitones from the unbent note (the note's bends
     * so far minus its releases, independent of the fret), in whole tones like in tablature:
     * "1/4", "1/2", "3/4", "Full" (a whole tone), "1 1/4", "1 1/2", ..., "2". Rounded to quarter tones.
     */
    private static bendText(semitones: number): string {
        const quarterTones: number = Math.round(Math.abs(semitones) * 2);
        if (quarterTones === 4) {
            return "Full";
        }
        const wholeTones: number = Math.floor(quarterTones / 4);
        const fraction: string = ["", "1/4", "1/2", "3/4"][quarterTones % 4];
        return wholeTones > 0 ? `${wholeTones} ${fraction}`.trim() : fraction;
    }

    /**
     * Draws the text of a bend in EngravingRules.VexFlowTextFontFamily, if given.
     * VexFlow sizes a bend by an estimate of its text width (7px per character, which fits its 10pt Arial),
     * so the bend is widened where its text is wider in that family, as VexFlow's Bend.updateWidth() would size it,
     * if the TextMeasurer can measure it (see ITextMeasurer.computeTextWidthInCssFont()).
     */
    private static setVexFlowTextFontOfBend(bend: VF.Bend, rules: EngravingRules): void {
        if (!rules.VexFlowTextFontFamily) {
            return;
        }
        const font: string = VexFlowConverter.vexFlowTextCssFont((bend as any).font, rules);
        (bend as any).setFont(font);
        if (!rules.TextMeasurer.computeTextWidthInCssFont) {
            return;
        }
        for (const part of (bend as any).phrase) {
            const textWidth: number = rules.TextMeasurer.computeTextWidthInCssFont(part.text, font);
            part.width = Math.max(part.width, textWidth + 3);
            part.draw_width = part.width / 2;
        }
        (bend as any).updateWidth();
    }

    /** Like setVexFlowTextFontFamily(), for the CSS fonts like "10pt Arial" that VexFlow uses for tab fret numbers and bends. */
    public static vexFlowTextCssFont(cssFont: string, rules: EngravingRules): string {
        if (!rules.VexFlowTextFontFamily) {
            return cssFont;
        }
        return `${cssFont.split(" ")[0]} ${rules.VexFlowTextFontFamily}`;
    }

    /**
     * Converts the style into a string that VexFlow RenderContext can understand
     * as the weight of the font
     */
    public static fontStyle(style: FontStyles): string {
        switch (style) {
            case FontStyles.Bold:
                return "bold";
            case FontStyles.Italic:
                return "italic";
            case FontStyles.BoldItalic:
                return "italic bold";
            default:
                return "normal";
        }
    }

    /**
     * Convert OutlineAndFillStyle to CSS properties
     * @param styleId
     * @returns {string}
     */
    public static style(styleId: OutlineAndFillStyleEnum): string {
        const ret: string = OUTLINE_AND_FILL_STYLE_DICT.getValue(styleId);
        return ret;
    }
}
