import Vex from "vexflow";
import VF = Vex.Flow;
import { GraphicalStaffEntry } from "../GraphicalStaffEntry";
import { GraphicalVoiceEntry } from "../GraphicalVoiceEntry";
import { VexFlowVoiceEntry } from "./VexFlowVoiceEntry";
import { PlacementEnum } from "../../VoiceData/Expressions/AbstractExpression";

/** The lines (from the staff's lowest line, 1) a note takes. */
interface Span { low: number, high: number }

/** The gap a rest keeps from other voices' notes and rests, in staff spaces (stavenote.js OSMD_REST_MARGIN). */
const Margin: number = 0.25;
/** The lines a rest may be out of the staff for a lone stem (stavenote.js OSMD_REST_LINE_MAX, OSMD_REST_LINE_MIN). */
const LineMax: number = 7;
const LineMin: number = -1;
/** The longest rests placed here (dotted quarters): a half or whole rest is on a line of the staff. */
const LongestRest: number = 0.375;

/** Takes back what placeRestsAmongVoices() did, before the rests are placed again. */
export function undoRestsAmongVoices(staffEntries: GraphicalStaffEntry[]): void {
    for (const staffEntry of staffEntries) {
        for (const gve of staffEntry.graphicalVoiceEntries) {
            const rest: any = (gve as VexFlowVoiceEntry).vfStaveNote;
            const move: { lines: number, xShift: number } = rest?.osmdAmongVoicesMove;
            if (move) {
                rest.setKeyLine(0, rest.getKeyLine(0) - move.lines);
                rest.setXShift(rest.getXShift() - move.xShift);
                rest.osmdAmongVoicesMove = undefined;
                rest.osmdSwappedOrder = undefined;
            }
        }
    }
}

/**
 * Places the rests of several voices of a staff among each other and among the other voices' notes, after the collisions of
 * the formatting (stavenote.js), which know neither a note held into the rests' time nor which voice lies between which:
 * 1. Two voices' rests at the same time while a note of a third voice sounds stand on their voices' sides of it, as printed: on
 *    both sides of it where its voice lies between them (Bach, Chaconne BWV 1004 m10-15, m172, m180), one over the other on
 *    the same side where it is the highest voice (Bach, Fuga BWV 1003 m82, m153) or the lowest. Rests of the same duration lay on
 *    each other and read as one. With no other voice sounding they stay one rest for both voices (osmdSeparateRests()).
 * 2. The rest of a voice between an upper voice's note (stem up) and a lower voice's note (stem down) stands between their
 *    heads; right of them where there is too little room between (Franck, Violin Sonata IV piano m18, m202). It went over the
 *    upper voice. With still less room between, it goes there where it is clear of the heads and none has a flag (IV
 *    piano m210: between a whole G#4 and a dotted half B3, not under the B3 against its stem).
 * 3. A rest over or under another voice's head that touches that note's lone stem goes beside the stem, still at the head
 *    (Franck, Violin Sonata IV piano m206, m207, m210).
 * 4. A voice's only rest beside another voice's note that has a slur or tie isn't on that note's far side, where the curve runs
 *    through it, but on its own voice's side, also while the note is held (Kern, Why Do I Love You, piano m4, m20, m92: the
 *    quarter rests of the lower voice under the whole notes of the melody). Not beside a chord with ties on both sides
 *    (Saint-Saëns, Cello Concerto No. 1, piano m330), but beside one the score gives all its ties on one side (Kern, Look for
 *    the Silver Lining, piano m18: over a whole G4+B flat 4). There it is clear of the cue notes sounding at its time too (Kern,
 *    piano m4: the cue-size E4 under the A4).
 * 5. Of two voices' rests with nothing else sounding, the shorter one, of a voice without notes on the staff in the measure, goes
 *    to the side of the note that follows it while the longer one lasts: over it before a note with its stem up, under it before
 *    one with its stem down (Schumann, Volksstücke im Volkston IV, piano m17: an eighth rest over the left hand's quarter rest,
 *    then the E#3 into the next measure's upper voice).
 * Not a rest the MusicXML puts on a line (display-step). undoRestsAmongVoices() takes back what it did, so drawing again
 * doesn't add it up. Same as osmd-dart (placeRestsAmongVoices()).
 */
export function placeRestsAmongVoices(staffEntries: GraphicalStaffEntry[], stave: any): void {
    const noteOf: (gve: GraphicalVoiceEntry) => any = gve => (gve as VexFlowVoiceEntry).vfStaveNote;
    const visible: (gve: GraphicalVoiceEntry) => boolean = gve => {
        const note: any = noteOf(gve);
        return !!note?.getKeyProps && !gve.parentVoiceEntry.IsGrace && gve.notes.length > 0 && !note.osmdInvisible &&
            gve.notes.some(n => n.sourceNote.PrintObject) && !gve.isCue && note.getStave() === stave;
    };
    // a cue note drawn on the staff: rule 4 keeps the rest clear of it too
    const visibleCue: (gve: GraphicalVoiceEntry) => boolean = gve => {
        const note: any = noteOf(gve);
        return !!note?.getKeyProps && !note.isRest() && !gve.parentVoiceEntry.IsGrace && gve.notes.length > 0 && !note.osmdInvisible &&
            gve.isCue && gve.notes.some(n => n.sourceNote.PrintObject) && note.getStave() === stave;
    };
    const lines: (gve: GraphicalVoiceEntry) => number[] = gve => noteOf(gve).getKeyProps().map((key: any) => key.line);
    const headOf: (gve: GraphicalVoiceEntry) => Span = gve =>
        ({ low: Math.min(...lines(gve)) - 0.5, high: Math.max(...lines(gve)) + 0.5 });
    const isUp: (gve: GraphicalVoiceEntry) => boolean = gve => noteOf(gve).getStemDirection() === VF.Stem.UP;
    // a stem's default length, one line more for a beam (stavenote.js osmdPlaceRests())
    const spanOf: (gve: GraphicalVoiceEntry) => Span = gve => {
        const { low, high }: Span = headOf(gve);
        const note: any = noteOf(gve);
        if (!note.hasStem()) {
            return { low, high };
        }
        const stem: number = note.getStemLength() / 10 + (note.beam ? 1 : 0) - 0.5;
        return isUp(gve) ? { low, high: Math.max(high, high + stem) } : { low: Math.min(low, low - stem), high };
    };
    // the middle of a voice's notes on this staff in the measure
    const voiceLine: (gve: GraphicalVoiceEntry) => number = gve => {
        const all: number[] = [];
        for (const staffEntry of staffEntries) {
            for (const other of staffEntry.graphicalVoiceEntries) {
                if (other.parentVoiceEntry.ParentVoice === gve.parentVoiceEntry.ParentVoice && visible(other) && !noteOf(other).isRest()) {
                    all.push(...lines(other));
                }
            }
        }
        return all.length > 0 ? all.reduce((a, b) => a + b, 0) / all.length : undefined;
    };
    const moveTo: (rest: any, line: number, xShift?: number) => void = (rest, line, xShift = 0) => {
        const moved: { lines: number, xShift: number } = rest.osmdAmongVoicesMove ?? { lines: 0, xShift: 0 };
        moved.lines += line - rest.getKeyLine(0);
        moved.xShift += xShift;
        rest.setKeyLine(0, line);
        rest.setXShift(rest.getXShift() + xShift);
        rest.osmdAmongVoicesMove = moved;
    };
    const boxOf: (rest: any) => { left: number, right: number } = rest => {
        // (its bounding box also has the room left for the accidentals of the other voices' notes)
        return { left: rest.getNoteHeadBeginX(), right: rest.getNoteHeadEndX() };
    };
    // a chord with several ties has them on both sides, unless the score gives them all the same
    const tiesOnBothSides: (gve: GraphicalVoiceEntry) => boolean = gve => {
        const sides: PlacementEnum[] = gve.notes.map(note => note.sourceNote).filter(note => note.NoteTie)
            .map(note => note.NoteTie.getTieDirectionFromXml(note));
        return sides.length > 1 && (sides[0] === PlacementEnum.NotYetDefined || new Set(sides).size > 1);
    };
    const collides: (rest: any, line: number, spans: Span[]) => boolean = (rest, line, spans) => spans.some(span =>
        line - rest.glyph.line_below < span.high + Margin && line + rest.glyph.line_above > span.low - Margin);
    // the first line from the middle of the staff out to side (1: up) clear of the notes, and not on their other side
    const outside: (rest: any, side: number, notes: GraphicalVoiceEntry[], held: GraphicalVoiceEntry[], from?: Span) => number =
        (rest, side, notes, held, from) => {
        // (of a held note the head, and the beam that goes on over (under) the rest)
        const spans: Span[] = [...notes.map(spanOf), ...held.map(gve => {
            const beam: any = noteOf(gve).beam;
            return beam && beam.getNotes()[beam.getNotes().length - 1] !== noteOf(gve) ? spanOf(gve) : headOf(gve);
        })];
        const near: Span[] = [...notes.map(gve => noteOf(gve).beam ? spanOf(gve) : headOf(gve)), ...held.map(headOf)];
        held.forEach((gve, i) => {
            if (spans[notes.length + i].high !== near[notes.length + i].high || spans[notes.length + i].low !== near[notes.length + i].low) {
                near[notes.length + i] = spans[notes.length + i];
            }
        });
        if (from) {
            spans.push(from);
            near.push(from);
        }
        const first: (start: number, boxes: Span[]) => number = (start, boxes) => {
            let line: number = start;
            for (let step: number = 0; step < 24 && collides(rest, line, boxes); step++) {
                line += 0.5 * side;
            }
            return line;
        };
        const heads: Span[] = [...notes, ...held].map(headOf);
        const beyond: (line: number) => number = line => side === 1 ? Math.max(line, ...heads.map(head => head.high)) :
            Math.min(line, ...heads.map(head => head.low));
        const clear: number = first(beyond(3), spans);
        const limit: number = side === 1 ? LineMax : LineMin;
        if ((clear - limit) * side <= 0) {
            return clear;
        }
        const atLimit: number = first(beyond(limit), near);
        return side === 1 ? Math.min(clear, atLimit) : Math.max(clear, atLimit);
    };

    for (let i: number = 0; i < staffEntries.length; i++) {
        const entries: GraphicalVoiceEntry[] = staffEntries[i].graphicalVoiceEntries.filter(visible);
        const rests: GraphicalVoiceEntry[] = entries.filter(gve => {
            const rest: any = noteOf(gve);
            return rest.isRest() && !rest.osmdExplicitRest && !rest.osmdRestOnLine && !rest.isCenterAligned() &&
                gve.notes[0].sourceNote.Length.RealValue <= LongestRest;
        });
        if (rests.length === 0) {
            continue;
        }
        const notes: GraphicalVoiceEntry[] = entries.filter(gve => !noteOf(gve).isRest());
        const time: number = rests[0].parentVoiceEntry.Timestamp.RealValue;
        // the next note of the staff (or the measure's end)
        let nextX: number = Infinity;
        for (let j: number = i + 1; j < staffEntries.length && nextX === Infinity; j++) {
            for (const gve of staffEntries[j].graphicalVoiceEntries) {
                const note: any = noteOf(gve);
                if (note?.getBoundingBox && note.getStave?.() === stave && !note.osmdInvisible) {
                    nextX = Math.min(nextX, note.getBoundingBox().getX() + note.getXShift());
                }
            }
        }
        if (nextX === Infinity) {
            nextX = stave.getNoteEndX();
        }

        const held: GraphicalVoiceEntry[] = [];
        for (const staffEntry of staffEntries.slice(0, i)) {
            held.push(...staffEntry.graphicalVoiceEntries.filter(gve => visible(gve) && !noteOf(gve).isRest() &&
                gve.parentVoiceEntry.Timestamp.RealValue + gve.notes[0].sourceNote.Length.RealValue > time + 0.0001));
        }
        if (rests.length === 2) {
            const [restA, restB]: any[] = rests.map(noteOf);
            const apart: boolean = restA.getKeyLine(0) - restA.glyph.line_below >= restB.getKeyLine(0) + restB.glyph.line_above ||
                restB.getKeyLine(0) - restB.glyph.line_below >= restA.getKeyLine(0) + restA.glyph.line_above;
            if (notes.length + held.length > 0 && !apart) {
                const [lineA, lineB]: number[] = rests.map(voiceLine);
                const firstIsUpper: boolean = lineA !== undefined && lineB !== undefined && lineA !== lineB ? lineA > lineB :
                    rests[0].parentVoiceEntry.ParentVoice.VoiceId < rests[1].parentVoiceEntry.ParentVoice.VoiceId;
                const [upper, lower]: GraphicalVoiceEntry[] = firstIsUpper ? rests : [rests[1], rests[0]];
                const [upperLine, lowerLine]: number[] = firstIsUpper ? [lineA, lineB] : [lineB, lineA];
                const lowerRest: any = noteOf(lower);
                const upperRest: any = noteOf(upper);
                const restSpan: (rest: any) => Span = rest =>
                    ({ low: rest.getKeyLine(0) - rest.glyph.line_below, high: rest.getKeyLine(0) + rest.glyph.line_above });
                const sounding: Span[] = [...notes, ...held].map(headOf);
                // (both voices can be under the notes, or over them)
                if (upperLine < Math.min(...sounding.map(head => head.low))) {
                    moveTo(upperRest, outside(upperRest, -1, notes, held));
                    moveTo(lowerRest, outside(lowerRest, -1, notes, held, restSpan(upperRest)));
                } else {
                    const lowerSide: number = lowerLine > Math.max(...sounding.map(head => head.high)) ? 1 : -1;
                    moveTo(lowerRest, outside(lowerRest, lowerSide, notes, held));
                    moveTo(upperRest, outside(upperRest, 1, notes, held, restSpan(lowerRest)));
                }
            }
            const [lengthA, lengthB]: number[] = rests.map(gve => gve.notes[0].sourceNote.Length.RealValue);
            if (notes.length + held.length === 0 && Math.abs(lengthA - lengthB) > 0.0001) {
                const [short, long]: GraphicalVoiceEntry[] = lengthA < lengthB ? rests : [rests[1], rests[0]];
                const next: GraphicalVoiceEntry[] = staffEntries[i + 1]?.graphicalVoiceEntries.filter(visible) ?? [];
                const [shortRest, longRest]: any[] = [short, long].map(noteOf);
                if (next.length === 1 && !noteOf(next[0]).isRest() && noteOf(next[0]).hasStem() &&
                    Math.abs(next[0].parentVoiceEntry.Timestamp.RealValue - time - Math.min(lengthA, lengthB)) < 0.0001 &&
                    voiceLine(short) === undefined) {
                    const side: number = isUp(next[0]) ? 1 : -1;
                    const shortLine: number = shortRest.getKeyLine(0);
                    const longLine: number = longRest.getKeyLine(0);
                    if ((shortLine - longLine) * side < 0) {
                        // (osmdSeparateRests() must not part them the other way round when the measure is formatted again)
                        shortRest.osmdSwappedOrder = longRest.osmdSwappedOrder = true;
                        moveTo(longRest, shortLine);
                        // (a quarter of a space apart, on a half line)
                        const between: number = side === 1 ? longRest.glyph.line_above + shortRest.glyph.line_below :
                            longRest.glyph.line_below + shortRest.glyph.line_above;
                        const clear: number = shortLine + side * (between + Margin);
                        moveTo(shortRest, side === 1 ? Math.max(longLine, Math.ceil(clear * 2) / 2) :
                            Math.min(longLine, Math.floor(clear * 2) / 2));
                    }
                }
            }
        } else if (rests.length === 1 && notes.length >= 2) {
            const rest: any = noteOf(rests[0]);
            const line: number = voiceLine(rests[0]);
            const above: GraphicalVoiceEntry[] = notes.filter(gve => Math.min(...lines(gve)) >= line);
            const below: GraphicalVoiceEntry[] = notes.filter(gve => !above.includes(gve) && Math.max(...lines(gve)) <= line);
            const gap: Span = {
                high: Math.min(...above.map(gve => headOf(gve).low)),
                low: Math.max(...below.map(gve => headOf(gve).high)),
            };
            const height: number = rest.glyph.line_above + rest.glyph.line_below;
            const room: number = gap.high - gap.low;
            if (line !== undefined && above.length > 0 && below.length > 0 && above.length + below.length === notes.length &&
                above.every(gve => !noteOf(gve).hasStem() || isUp(gve)) && below.every(gve => !noteOf(gve).hasStem() || !isUp(gve)) &&
                (room >= height - 1.25 || room >= 1 && !notes.some(gve => noteOf(gve).hasFlag()))) {
                const middle: number = (gap.high + gap.low + rest.glyph.line_below - rest.glyph.line_above) / 2;
                if (room >= height) {
                    moveTo(rest, middle);
                } else {
                    // right of the heads and their dots
                    const right: number = Math.max(...notes.map(gve => noteOf(gve).getNoteHeadEndX() +
                        6 * (noteOf(gve).getModifiers?.() ?? []).filter((modifier: any) => modifier.getCategory?.() === "dots").length));
                    const box: { left: number, right: number } = boxOf(rest);
                    // (with little room up to the next note up to 3 px on the heads, as printed: Franck, Violin Sonata II piano m126)
                    const free: number = nextX - 1 - (box.right - box.left);
                    const touching: number = room >= height - 1.25 ? 3 : 0;
                    const left: number = Math.min(right + 2, Math.max(right - touching, free));
                    const shift: number = Math.max(0, left - box.left);
                    if (box.right + shift + 1 <= nextX) {
                        moveTo(rest, middle, shift);
                    } else if (room >= height * 0.8) {
                        moveTo(rest, middle); // against the heads
                    }
                }
            }
        }

        if (rests.length === 1 && notes.length < 2 && [...notes, ...held].some(gve => gve.notes.some(note =>
            note.sourceNote.NoteSlurs.length > 0 || !!note.sourceNote.NoteTie)) &&
            ![...notes, ...held].some(tiesOnBothSides)) {
            const rest: any = noteOf(rests[0]);
            const line: number = voiceLine(rests[0]);
            const cues: GraphicalVoiceEntry[] = staffEntries[i].graphicalVoiceEntries.filter(visibleCue);
            const heldCues: GraphicalVoiceEntry[] = [];
            for (const staffEntry of staffEntries.slice(0, i)) {
                heldCues.push(...staffEntry.graphicalVoiceEntries.filter(gve => visibleCue(gve) &&
                    gve.parentVoiceEntry.Timestamp.RealValue + gve.notes[0].sourceNote.Length.RealValue > time + 0.0001));
            }
            const sounding: Span[] = [...notes, ...held, ...cues, ...heldCues].map(headOf);
            const low: number = Math.min(...sounding.map(head => head.low));
            const high: number = Math.max(...sounding.map(head => head.high));
            const side: number = line < low ? -1 : line > high ? 1 : 0; // (0 also without a line)
            const restLine: number = rest.getKeyLine(0);
            // (the formatting keeps it clear of the other notes only)
            const onCue: boolean = [...cues, ...heldCues].map(headOf).some(head =>
                restLine - rest.glyph.line_below < head.high && restLine + rest.glyph.line_above > head.low);
            if (side === -1 && (restLine > low || onCue) || side === 1 && (restLine < high || onCue)) {
                moveTo(rest, outside(rest, side, [...notes, ...cues], [...held, ...heldCues]));
            }
        }

        for (const gve of rests) {
            const rest: any = noteOf(gve);
            const line: number = rest.getKeyLine(0);
            for (const other of notes) {
                const note: any = noteOf(other);
                if (!note.hasStem() || note.beam || collides(rest, line, [headOf(other)]) || !collides(rest, line, [spanOf(other)])) {
                    continue;
                }
                const { left, right }: { left: number, right: number } = boxOf(rest);
                const up: boolean = isUp(other);
                const stemX: number = up ? note.getNoteHeadEndX() : note.getNoteHeadBeginX();
                if (left > stemX + 1.5 || right < stemX - 1.5) {
                    continue;
                }
                const shift: number = up ? stemX - 2 - right : stemX + 2 - left;
                if (shift < 0 || right + shift + 1 <= nextX) {
                    moveTo(rest, line, shift);
                }
                break;
            }
        }
    }
}

/**
 * A rest the MusicXML puts on a line (display-step), over or under another voice's note, goes on by half lines (at most two
 * lines) until it is clear of the articulations on that side of the note: the line is written for a rest beside the head
 * alone (Rachmaninoff, Cello Sonata Op.19 IV piano m202, m203, left hand: the quarter rests at D2 and C2 under the accents
 * of the half-note chords; the print has accent and rest one under the other). What the last call did is taken back first.
 * Same as osmd-dart (clearPositionedRestsOfArticulations()).
 */
export function clearPositionedRestsOfArticulations(staffEntries: GraphicalStaffEntry[], stave: any): void {
    for (const staffEntry of staffEntries) {
        const notes: any[] = staffEntry.graphicalVoiceEntries.filter(gve => !gve.parentVoiceEntry.IsGrace && gve.notes.length > 0 &&
            gve.notes.some(note => note.sourceNote.PrintObject)).map(gve => (gve as VexFlowVoiceEntry).vfStaveNote as any)
            .filter(note => note?.getKeyProps && note.getStave() === stave);
        for (const rest of notes) {
            if (!rest.isRest() || !rest.osmdExplicitRest || rest.isCenterAligned() || !rest.glyph.line_above) {
                continue;
            }
            if (rest.osmdArticulationMove) {
                rest.setKeyLine(0, rest.getKeyLine(0) - rest.osmdArticulationMove);
                rest.osmdArticulationMove = undefined;
            }
            const start: number = rest.getKeyLine(0);
            let line: number = start;
            for (const note of notes) {
                if (note.isRest()) {
                    continue;
                }
                const heads: number[] = note.getKeyProps().map((key: any) => key.line);
                const side: number = start > Math.max(...heads) ? 1 : start < Math.min(...heads) ? -1 : 0;
                if (side === 0) {
                    continue;
                }
                note.setStave(stave); // (its ys follow the stave only when its voice draws it)
                for (const sign of note.getModifiers()) {
                    if (sign.getCategory() !== "articulations" ||
                        sign.getPosition() !== (side === 1 ? VF.Modifier.Position.ABOVE : VF.Modifier.Position.BELOW)) {
                        continue;
                    }
                    const ink: { top: number, bottom: number } = sign.inkYExtent();
                    const middle: number = (note.getNoteHeadBeginX() + note.getNoteHeadEndX()) / 2;
                    const half: number = sign.getWidth() / 2;
                    if (!ink || middle + half <= rest.getNoteHeadBeginX() || middle - half >= rest.getNoteHeadEndX()) {
                        continue;
                    }
                    const space: number = stave.getSpacingBetweenLines();
                    const lineOf: (y: number) => number = y => 5 - (y - stave.getYForLine(0)) / space;
                    const [low, high]: number[] = [lineOf(ink.bottom), lineOf(ink.top)];
                    while (Math.abs(line - start) < 2 &&
                        line - rest.glyph.line_below < high + Margin && line + rest.glyph.line_above > low - Margin) {
                        line += 0.5 * side;
                    }
                }
            }
            if (line !== start) {
                rest.setKeyLine(0, line);
                rest.osmdArticulationMove = line - start;
            }
        }
    }
}
