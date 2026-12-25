import Vex from "vexflow";
import VF = Vex.Flow;
import { Note } from "../../VoiceData/Note";
import { Tuplet } from "../../VoiceData/Tuplet";
import { Pitch } from "../../../Common/DataObjects/Pitch";
import { Slur } from "../../VoiceData/Expressions/ContinuousExpressions/Slur";

/** Where a tuplet's number is, in px. */
interface NumberInk {
    left: number;
    right: number;
    top: number;
    bottom: number;
}

/** How a tuplet's number is moved from its usual place, in px. */
export interface TupletNumberMove {
    dx: number;
    dy: number;
    /** The ink behind the number to clear (between two voices the number is inside the staff). */
    clear?: { x: number, y: number, width: number, height: number };
}

/**
 * Places of unbracketed tuplet numbers that depend on more than the tuplet's own notes and beam:
 * - One number for two voices with the same tuplet (the other voice's has show-number="none") is between their noteheads.
 * - The number of two notes on one line or space with different accidentals (no head in the middle) keeps clear of the second
 *   note's accidental, and is under (over) a slur ending with them.
 * - The numbers of tuplets in a tuplet without a number, all under one beam, follow the beam's slope.
 * Same rules as osmd-dart (tuplet_number_placement.dart).
 */
export class TupletNumberPlacement {
    /** Free space over and under a number between two voices' noteheads, both together (staff spaces). */
    private static readonly SharedNumberRoom: number = 1.35;
    /** Distance of a nested tuplet's number from the beam (staff spaces). */
    private static readonly NestedNumberBeamGap: number = 0.65;
    /** How far the ink of an accidental reaches over and under its note, with some room (staff spaces). */
    private static readonly AccidentalReach: number = 1.65;

    /** Whether the tuplet is one of those in a tuplet without a number that holds all of its notes. */
    public static isNested(tuplet: Tuplet): boolean {
        if (!tuplet.ShowNumberActualGivenInXml) {
            return false;
        }
        const outer: Tuplet = tuplet.Notes[0]?.[0]?.NoteTuplets.find(other => other !== tuplet && other.ShowNumberNoneGivenInXml);
        return outer !== undefined && tuplet.Notes.every(notes => notes.length === 1 && notes[0].NoteTuplets.includes(outer));
    }

    /** The move of a nested tuplet's number to the beam over its own notes, not over the whole beam's. */
    public static nestedMove(vftuplet: any, ink: NumberInk): TupletNumberMove {
        const first: any = vftuplet.notes[0];
        const last: any = vftuplet.notes[vftuplet.notes.length - 1];
        if (!first.beam || first.beam !== last.beam || first.getStemDirection() !== vftuplet.location) {
            return undefined;
        }
        const near: number = vftuplet.location === VF.Tuplet.LOCATION_TOP ? ink.bottom : ink.top;
        const tip: number = (first.getStemExtents().topY + last.getStemExtents().topY) / 2;
        return { dx: 0, dy: tip - vftuplet.location * this.NestedNumberBeamGap * first.getStave().getSpacingBetweenLines() - near };
    }

    /** Whether the number has a side given in the XML and is of single notes only. */
    public static isPlacedNumber(tuplet: Tuplet): boolean {
        return !tuplet.Ratioed && tuplet.PlacementFromXml && tuplet.ShowNumberActualGivenInXml && !tuplet.ShowNumberNoneGivenInXml &&
            tuplet.Notes.every(notes => notes.length === 1 && !notes[0].isRest());
    }

    /** Whether the tuplet of another voice has the same notes in time and leaves its number to the given one. */
    public static sharesNumber(tuplet: Tuplet, other: Tuplet): boolean {
        return other.ShowNumberNoneGivenInXml && !other.Bracket && other.TupletLabelNumber === tuplet.TupletLabelNumber &&
            other.Notes.length === tuplet.Notes.length && other.Notes.every((notes, i) => {
            const own: Note = tuplet.Notes[i][0];
            return notes.length === 1 && !notes[0].isRest() && notes[0].Length.RealValue === own.Length.RealValue &&
                notes[0].ParentVoiceEntry.Timestamp.RealValue === own.ParentVoiceEntry.Timestamp.RealValue;
        });
    }

    /** Whether the number is on the noteheads' side of all notes. */
    private static isOnHeadSide(vftuplet: any): boolean {
        return vftuplet.notes.every((note: any) => note.getStemDirection() === -vftuplet.location);
    }

    /** The move of a number shared with another voice's tuplet to the middle between the noteheads of the two. */
    public static sharedMove(vftuplet: any, peer: any, ink: NumberInk): TupletNumberMove {
        const stave: any = vftuplet.notes[0].getStave();
        const location: number = vftuplet.location;
        if (!this.isOnHeadSide(vftuplet) ||
            !peer?.notes.every((note: any) => note.getStave() === stave && note.getStemDirection() === location)) {
            return undefined;
        }
        const ys: number[] = vftuplet.notes.flatMap((note: any) => note.getYs());
        const peerYs: number[] = peer.notes.flatMap((note: any) => note.getYs());
        const below: boolean = location === VF.Tuplet.LOCATION_BOTTOM;
        const edge: number = below ? Math.max(...ys) : Math.min(...ys);
        const peerEdge: number = below ? Math.min(...peerYs) : Math.max(...peerYs);
        const space: number = stave.getSpacingBetweenLines();
        const height: number = ink.bottom - ink.top;
        if ((edge - peerEdge) * location < height + this.SharedNumberRoom * space) {
            return undefined;
        }
        const dy: number = (edge + peerEdge - ink.top - ink.bottom) / 2;
        const pad: number = 0.1 * space;
        return { clear: { height: height + 2 * pad, width: ink.right - ink.left + 2 * pad, x: ink.left - pad, y: ink.top + dy - pad }, dx: 0, dy };
    }

    /** Whether the tuplet is two notes on one line or space with different accidentals. */
    public static isChromaticPair(tuplet: Tuplet): boolean {
        if (tuplet.Notes.length !== 2) {
            return false;
        }
        const [a, b]: Pitch[] = tuplet.Notes.map(notes => notes[0].Pitch);
        return !!(a?.AccidentalXml && b?.AccidentalXml) && a.FundamentalNote === b.FundamentalNote && a.Octave === b.Octave &&
            a.AccidentalHalfTones !== b.AccidentalHalfTones;
    }

    /** Whether a solid slur on the number's side, begun before the tuplet in its measure, ends with the tuplet. */
    private static isAtSlurEnd(tuplet: Tuplet): boolean {
        const first: Note = tuplet.Notes[0][0];
        const last: Note = tuplet.Notes[1][0];
        return last.NoteSlurs.some((slur: Slur) => slur.EndNote === last && slur.StartNote?.SourceMeasure === first.SourceMeasure &&
            slur.StartNote.ParentVoiceEntry.Timestamp.RealValue < first.ParentVoiceEntry.Timestamp.RealValue &&
            slur.PlacementXml === tuplet.tupletLabelNumberPlacement && !slur.LineType);
    }

    /** The move of a chromatic pair's number (isChromaticPair()) clear of the second note's accidental. */
    public static chromaticMove(tuplet: Tuplet, vftuplet: any, ink: NumberInk): TupletNumberMove {
        const [first, second]: any[] = vftuplet.notes;
        const accidental: any = second?.getModifiers().find((modifier: any) => modifier.getCategory() === "accidentals");
        if (!accidental || !this.isOnHeadSide(vftuplet)) {
            return undefined;
        }
        const space: number = first.getStave().getSpacingBetweenLines();
        const above: boolean = vftuplet.location === VF.Tuplet.LOCATION_TOP;
        const headY: number = first.getYs()[0];
        const atAccidental: boolean = above ? ink.bottom > headY - this.AccidentalReach * space : ink.top < headY + this.AccidentalReach * space;
        const atSlurEnd: boolean = this.isAtSlurEnd(tuplet);
        if (!atAccidental && !atSlurEnd) {
            return undefined; // over (under) the whole accidental: moved sideways, a slur could go through it
        }
        const accidentalLeft: number = second.getModifierStartXY(VF.Modifier.Position.LEFT, accidental.getIndex()).x -
            accidental.getWidth() + accidental.getXShift();
        const headCentre: number = first.getAbsoluteX() + first.getGlyphWidth() / 2;
        const dx: number = Math.max(headCentre - (ink.left + ink.right) / 2, Math.min(0, accidentalLeft - 0.65 * space - ink.right));
        // Between a slur's end and the noteheads, a number that was outside the slur keeps more room on the slur's side.
        const headGap: number = (atSlurEnd && !atAccidental ? 0.74 : 1.05) * space;
        const dy: number = above ? headY - headGap - ink.bottom : headY + headGap - ink.top;
        return { dx, dy: atSlurEnd ? dy : above ? Math.min(0, dy) : Math.max(0, dy) };
    }
}
