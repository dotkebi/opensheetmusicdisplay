// [VexFlow](http://vexflow.com) - Copyright (c) Mohit Muthanna 2010.
//
// ## Description
// This file implements notes for standard notation. This consists of one or
// more `NoteHeads`, an optional stem, and an optional flag.
//
// *Throughout these comments, a "note" refers to the entire `StaveNote`,
// and a "key" refers to a specific pitch/notehead within a note.*
//
// See `tests/stavenote_tests.js` for usage examples.

import { Vex } from './vex';
import { Flow } from './tables';
import { BoundingBox } from './boundingbox';
import { Stem } from './stem';
import { NoteHead } from './notehead';
import { StemmableNote } from './stemmablenote';
import { Modifier } from './modifier';
import { Dot } from './dot';
import { Accidental } from './accidental';

// To enable logging for this class. Set `Vex.Flow.StaveNote.DEBUG` to `true`.
function L(...args) { if (StaveNote.DEBUG) Vex.L('Vex.Flow.StaveNote', args); }

const getStemAdjustment = (note) => Stem.WIDTH / (2 * -note.getStemDirection());

const isInnerNoteIndex = (note, index) =>
  index === (note.getStemDirection() === Stem.UP ? note.keyProps.length - 1 : 0);

// Helper methods for rest positioning in ModifierContext.
function shiftRestVertical(rest, note, dir) {
  // VexFlowPatch (OSMD): nor a rest the MusicXML puts on a line (display-step), towards the note of the other voice it was
  //   written clear of: each format of the measure moved it a line further, onto that note (Rachmaninoff, Cello Sonata
  //   Op.19 IV piano m120, m122: the left hand's quarter rest at A3, over the stem of G#1-G#2, on the G#2).
  if (rest.note.shiftRestVerticalDisabled || (rest.note.osmdExplicitRest && (rest.line - note.line) * dir < 0)) {
    return;
  }
  const delta = (note.isrest ? 0.0 : 1.0) * dir;

  rest.line += delta;
  rest.maxLine += delta;
  rest.minLine += delta;
  rest.note.setKeyLine(0, rest.note.getKeyLine(0) + (delta));
}

// Called from formatNotes :: center a rest between two notes
function centerRest(rest, noteU, noteL) {
  if (rest.note.osmdExplicitRest) {
    return;
  }
  const delta = rest.line - Vex.MidLine(noteU.minLine, noteL.maxLine);
  rest.note.setKeyLine(0, rest.note.getKeyLine(0) - delta);
  rest.line -= delta;
  rest.maxLine -= delta;
  rest.minLine -= delta;
}

/**
 * Whether two notes from different voices on the same staff line form a unison
 * whose noteheads can share one horizontal position (overlap) instead of being
 * staggered. Noteheads can't cleanly overlap if their shapes differ (one half/whole
 * and the other not), or - when EngravingRules.StaggerSameWholeNotes is set - for two
 * identical whole notes. Notes that differ only in dots or duration still overlap:
 * the shared notehead carries both stems (and the dotted voice's augmentation dot),
 * so the two voices stay legible - matching MuseScore and engraved editions. The one
 * exception is when both voices are dotted with *different* dot counts (e.g. a single-
 * vs triple-dotted unison): their augmentation dots would collide at the shared column,
 * and engraving has no settled rule for that case (it doesn't occur in real music), so
 * those stay staggered. A dot count of 0 on one side - the common dotted-vs-plain or
 * dotted-vs-tuplet unison - has no second dot to collide and still overlaps. Shared
 * by the two-voice and three-voice collision paths so the same decision is used in
 * both (the divergence between them is what previously left three-voice unisons
 * staggered). The head of a hidden note (note.hiddenUnisonBaseHead, set by OSMD)
 * shares the visible head's column whatever the shapes, except next to a whole note.
 * @param a a notesList entry, i.e. { line, isrest, note, ... }
 * @param b the other notesList entry
 * @param staggerSameWholeNotes EngravingRules.StaggerSameWholeNotes: keep two identical whole notes apart
 * @returns true if the two noteheads can share a column (overlap) as a unison
 */
function mergeableUnison(a, b, staggerSameWholeNotes) {
  if (a.isrest || b.isrest) return false;
  if (a.line !== b.line) return false; // not on the same staff line -> not a unison
  let halfNoteCount = 0;
  let wholeNoteCount = 0;
  for (const e of [a, b]) {
    if (e.note.duration === "h") {
      halfNoteCount++;
    } else if (e.note.duration === "w") {
      wholeNoteCount++;
    }
  }
  if (wholeNoteCount === 1) return false; // mismatched notehead shapes (a stem from a whole note's wider head won't fit)
  // VexFlowPatch: a hidden note (print-object="no") sharing the visible head of the other voice's unison note gets no
  //   column of its own: OSMD draws its head only over an identical visible head (VexFlowVoiceEntry.color()), a stem
  //   it has rises from the shared head, and the visible note keeps its place. OSMD sets hiddenUnisonBaseHead before
  //   each format (VexFlowMusicSheetCalculator.calculateMeasureXLayout()).
  if (a.note.hiddenUnisonBaseHead || b.note.hiddenUnisonBaseHead) return true;
  if (halfNoteCount === 1) return false; // mismatched notehead shapes
  if (staggerSameWholeNotes && wholeNoteCount === 2) return false; // keep identical whole notes apart
  // Both voices dotted with different dot counts -> their augmentation dots would collide
  // at the shared column; keep them staggered (one zero-dot side has nothing to collide).
  if (a.note.dots > 0 && b.note.dots > 0 && a.note.dots !== b.note.dots) return false;
  return true;
}

// VexFlowPatch (OSMD): whether a notehead of one note is a second (half a staff space) from a notehead of the other.
function headsASecondApart(a, b) {
  return a.note.getKeyProps().some(keyA => b.note.getKeyProps().some(keyB => Math.abs(keyA.line - keyB.line) === 0.5));
}

// VexFlowPatch (OSMD): whether one of two notes is a half note and the other one has filled heads, without a key on one line in
//   both. Not a whole note: see clearOfWholeHeads().
function openAndFilledHeads(a, b) {
  const isHalf = props => /^(h|2)$/.test(props.note.duration);
  const isFilled = props => !/^(h|2|w|1|1\/2)$/.test(props.note.duration);
  return ((isHalf(a) && isFilled(b)) || (isHalf(b) && isFilled(a))) &&
    !a.note.getKeyProps().some(keyA => b.note.getKeyProps().some(keyB => keyA.line === keyB.line));
}

// VexFlowPatch (OSMD): whether two notes of a different length have no key on one line in both. With the keys of one among the
//   other's, their one column read as one chord (Glazunov, Elegie Op. 44, piano m51, m63: a quarter D4, stem down, between the
//   B3 and the A flat 4 of a dotted quarter chord, stem up).
function rhythmsApart(a, b) {
  return (a.note.duration !== b.note.duration || a.note.dots !== b.note.dots) &&
    !a.note.getKeyProps().some(keyA => b.note.getKeyProps().some(keyB => keyA.line === keyB.line));
}

// VexFlowPatch (OSMD): whether the beam of a stem-down note comes to lie on a lower head of a stem-up chord that shares the
//   note's head: a default stem down from the shared head ends there. With both on the beat, the 16ths' beams from B flat 4 lay
//   on the B flat 3 of the octave B flat 3-B flat 4, stem up (Brahms, Sonata Op.120 No.2 III piano m8; the edition has the
//   beamed note right of the octave, as here). Same rule as osmd-dart (vexflow-dart StaveNote._beamOnSharedChord()).
function beamOnSharedChord(down, up) {
  if (down.isrest || up.isrest || down.stemDirection !== -1 || up.stemDirection !== 1 || !down.note.beam ||
    down.note.voice === up.note.voice || !up.note.hasStem() || down.note.osmdInvisible || up.note.osmdInvisible) {
    return false;
  }
  const lines = down.note.getKeyProps().map(key => key.line);
  const upLines = up.note.getKeyProps().map(key => key.line);
  const lowest = Math.min(...lines);
  return upLines.some(line => lines.includes(line)) && upLines.some(line => lowest - line >= 2 && lowest - line <= 4.5);
}

// VexFlowPatch (OSMD): how far right a stem-up note goes for its stem to clear a whole note head of another voice in the
//   stem's way, 0 if there is none. In one column, the stem ran through the head: a half D4 between the B3 and the G4 of a
//   whole note chord read as a half note chord D4-G4 (Schumann, Die beiden Grenadiere, piano m34, m78; the edition has the
//   stem right after the whole note's head, as here). A whole note only below the stemmed note's keys stays in its column.
//   A stem-down note among whole heads, some above it and some in its stem's way, goes right of them too, its stem on the left
//   of its head and all (Rachmaninoff, Cello Sonata Op.19 I piano m72, m233: the first of the triplets, B flat 4, stem down, among the whole
//   notes C4-D4-F sharp 4-D5).
//   Not for a second or a unison, which are staggered by a head's width. Same rule as osmd-dart (vexflow-dart
//   StaveNote._clearOfWholeHeads()).
function clearOfWholeHeads(stemmed, whole) {
  const isWhole = props => /^(w|1)$/.test(props.note.duration);
  if (isWhole(stemmed) || !isWhole(whole) || stemmed.isrest || whole.isrest || !stemmed.note.hasStem() ||
    stemmed.note.voice === whole.note.voice || stemmed.note.osmdInvisible || whole.note.osmdInvisible ||
    stemmed.note.getStemStyle()?.strokeStyle === "#00000000") {
    return 0;
  }
  const lines = stemmed.note.getKeyProps().map(key => key.line);
  const wholeLines = whole.note.getKeyProps().map(key => key.line);
  if (lines.some(line => wholeLines.some(wholeLine => Math.abs(line - wholeLine) < 1))) return 0;
  const dotRoom = whole.note.dots > 0 ? whole.note.dots * 6 + 2 : 0;
  const stemLength = stemmed.note.getStemLength() / 10;
  if (stemmed.stemDirection !== 1) {
    const highest = Math.max(...lines);
    const tip = Math.min(...lines) - stemLength;
    return wholeLines.some(line => line > highest) && wholeLines.some(line => line < highest && line + 0.5 > tip) ? whole.voice_shift + 3 + dotRoom : 0;
  }
  // Clear the oval of an inner whole head a third from a chord tone as well as its stem.
  if (wholeLines.some(line => line > Math.min(...lines) && line < Math.max(...lines) &&
    lines.some(key => Math.abs(key - line) === 1))) return whole.voice_shift + 3 + dotRoom;
  const tip = Math.max(...lines) + stemLength;
  if (!wholeLines.some(line => line > Math.min(...lines) && line - 0.5 < tip)) return 0;
  return Math.max(0, whole.voice_shift - stemmed.note.getGlyphWidth()) + 3 + dotRoom;
}

// VexFlowPatch (OSMD): whether a note carries an articulation or an ornament (a fermata, a trill, an accent, ...), drawn
//   above or below its head. A fermata or an aspiration stacked beyond an ornament (articulation.js) counts too.
function carriesSymbols(note) {
  return note.getModifiers().some(modifier => {
    const category = modifier.getCategory();
    return category === 'articulations' || category === 'stackedarticulations' ||
      category === 'rowarticulations' || category === 'ornaments';
  });
}

/**
 * VexFlowPatch (OSMD): of two whole notes in unison with the same dots, which don't share a head
 * (EngravingRules.StaggerSameWholeNotes, see mergeableUnison), the one moved right of the other: the note without
 * articulations and ornaments when the other one has them, so that they stand over the left head; else the lower
 * voice's (noteL), as for unisons of other heads. Engraved editions put the symbols over the left head (Tchaikovsky,
 * Violin Concerto Op.35 I m211, the cadenza, Eulenburg p.54 system 8: the sharp trill and the fermata of voice 1 over
 * the left of two E5 whole notes). Same rule as osmd-dart (VoiceUnisonFormatter._leftOfWholeNotes()).
 * @param noteU the upper voice's notesList entry
 * @param noteL the lower voice's notesList entry
 * @returns the entry to move right
 */
function unisonWholeNoteToMoveRight(noteU, noteL) {
  if (noteU.note.duration !== "w" || noteL.note.duration !== "w" || noteU.note.dots !== noteL.note.dots) {
    return noteL;
  }
  const upperSymbols = carriesSymbols(noteU.note);
  if (upperSymbols !== carriesSymbols(noteL.note)) {
    return upperSymbols ? noteL : noteU;
  }
  return noteL;
}

// VexFlowPatch (OSMD): the line of a rest among the notes of other voices at its time, after the collisions of format()
//   below, which move a rest by one line only, and the other way when they take the rest for the other voice (Couperin,
//   Concerts royaux III, Prelude m5: voice 6's 8th rest, which OSMD put above voice 5's G#3, was moved down onto it).
//   The same rules as osmd-dart (VoiceUnisonFormatter):
//   1. The rest clears the noteheads and stems of the other voices' notes by a quarter of a space, moving to its side
//      (above or below those notes, where OSMD put it) in half lines, by at most six lines.
//   2. It is at most two lines out of the staff (line 7 above, -1 below), unless the noteheads (or a beam, see below)
//      need it further: a lone stem that goes up (or down) through its side isn't cleared beyond that. OSMD put the rest of the voice above another
//      voice's note with an upward stem seven lines over that note, between the staves, where it read as a rest of
//      the other staff (Couperin, Concerts royaux IV, Courante françoise m15, m16, m21).
//   Not for a rest the MusicXML puts on a line (display-step), and invisible notes (print-object="no") don't count. OSMD
//   sets osmdExplicitRest and osmdInvisible (VexFlowConverter). The line follows from the line the rest has, so formatting
//   again (OSMD formats a measure more than once, and freezes the collisions' shifts on a re-render) keeps it.
const OSMD_REST_MARGIN = 0.25;
const OSMD_REST_LINE_MAX = 7;
const OSMD_REST_LINE_MIN = -1;
function osmdPlaceRests(notes, startLines) {
  notes.forEach((rest, index) => {
    // (osmdRestOnLine: a half or whole rest OSMD put on a line clear of the notes, VexFlowConverter.lineOfRest())
    if (!rest.isRest() || rest.osmdExplicitRest || rest.osmdRestOnLine || rest.osmdInvisible) return;
    const others = notes.filter(note => note !== rest && !note.isRest() && !note.osmdInvisible &&
      note.getStave() === rest.getStave());
    if (others.length === 0) return;
    const heads = others.map(note => {
      const lines = note.getKeyProps().map(props => props.line);
      return { low: Math.min(...lines) - 0.5, high: Math.max(...lines) + 0.5 };
    });
    const spans = others.map((note, i) => {
      let { low, high } = heads[i];
      if (note.hasStem()) {
        // a stem's default length, one line more for a beam (beamed stems are usually longer)
        const stem = note.getStemLength() / 10 + (note.beam ? 1 : 0);
        if (note.getStemDirection() === Stem.UP) {
          high = Math.max(high, heads[i].high - 0.5 + stem);
        } else {
          low = Math.min(low, heads[i].low + 0.5 - stem);
        }
      }
      return { low, high };
    });
    const middle = (Math.min(...heads.map(head => head.low)) + Math.max(...heads.map(head => head.high))) / 2;
    const side = startLines[index] >= middle ? 1 : -1;
    const above = rest.glyph.line_above;
    const below = rest.glyph.line_below;
    const collides = (line, boxes) => boxes.some(box =>
      line - below < box.high + OSMD_REST_MARGIN && line + above > box.low - OSMD_REST_MARGIN);
    let line = rest.getKeyLine(0);
    for (let step = 0; step < 12 && collides(line, spans); step++) {
      line += 0.5 * side;
    }
    const limit = side === 1 ? OSMD_REST_LINE_MAX : OSMD_REST_LINE_MIN;
    if ((line - limit) * side > 0) {
      // VexFlowPatch (OSMD): a lone stem isn't cleared beyond the limit (rule 2), but a beam is: the lower voice's rest,
      //   kept two lines under the staff, sat on the upper voice's beam below the staff (Parisotti, Paisiello Il mio ben
      //   Piano m24, Gluck O del mio dolce ardor Piano m26; renderer leftovers 2, 2-3). As osmd-dart (VoiceUnisonFormatter).
      const beamed = others.map((note, i) => note.beam ? spans[i] : heads[i]);
      let near = limit;
      for (let step = 0; step < 12 && collides(near, beamed); step++) {
        near += 0.5 * side;
      }
      line = side === 1 ? Math.min(line, near) : Math.max(line, near);
    }
    if (line !== rest.getKeyLine(0)) {
      rest.setKeyLine(0, line);
    }
  });
  osmdSeparateRests(notes);
}

// VexFlowPatch (OSMD): rests of two voices at the same time with no note of another voice there were drawn on each other
//   (Gluck, O del mio dolce ardor m10, the right hand: voice 1's half rest and voice 2's 16th rest): the collisions of
//   format() move a rest for a rest by nothing (shiftRestVertical()), and osmdPlaceRests() only clears notes. The upper
//   voice's rest (its side, else its stem up: restSide, see VexFlowConverter) goes up and the lower voice's down, by half
//   lines in turn, until they are OSMD_REST_MARGIN apart. Not rests of the same duration (see below). Same as osmd-dart
//   (VoiceUnisonFormatter).
function osmdSeparateRests(notes) {
  const side = rest => rest.restSide ?? rest.getStemDirection();
  const rests = notes.filter(note => note.isRest() && !note.osmdExplicitRest && !note.osmdInvisible);
  for (const upper of rests) {
    if (side(upper) !== Stem.UP) continue;
    if (notes.some(note => !note.isRest() && !note.osmdInvisible && note.getStave() === upper.getStave())) continue;
    for (const lower of rests) {
      if (lower === upper || side(lower) !== Stem.DOWN || lower.getStave() !== upper.getStave()) continue;
      // rests of the same duration at the same place read as one rest of both voices, as the app (VexFlow 5) draws
      //   only one of them: they stay (solo vocal review E02 and E12 piano, which this rule would have split)
      if (upper.getDuration() === lower.getDuration() && upper.getDots() === lower.getDots()) continue;
      // a half or whole rest OSMD put on a line stays there (osmdRestOnLine): only the other rest moves
      if (upper.osmdRestOnLine && lower.osmdRestOnLine) continue;
      // nor rests put in each other's order (placeRestsAmongVoices())
      if (upper.osmdSwappedOrder && lower.osmdSwappedOrder) continue;
      let upperLine = upper.getKeyLine(0);
      let lowerLine = lower.getKeyLine(0);
      for (let step = 0; step < 12 &&
        upperLine - upper.glyph.line_below < lowerLine + lower.glyph.line_above + OSMD_REST_MARGIN; step++) {
        if (lower.osmdRestOnLine || (step % 2 === 0 && !upper.osmdRestOnLine)) {
          upperLine += 0.5;
        } else {
          lowerLine -= 0.5;
        }
      }
      if (upperLine !== upper.getKeyLine(0)) {
        upper.setKeyLine(0, upperLine);
      }
      if (lowerLine !== lower.getKeyLine(0)) {
        lower.setKeyLine(0, lowerLine);
      }
    }
  }
}

// VexFlowPatch (OSMD): a chord two and a half spaces tall or more, without a flag: its stem shows along its heads.
function osmdTallChord(note) {
  const lines = note.getKeyProps().map(props => props.line);
  return Math.max(...lines) - Math.min(...lines) >= 2.5 && !note.hasFlag();
}

// VexFlowPatch (OSMD): the stem of a note whose end comes near or into another voice's rest that the MusicXML puts on a line
//   (display-step) beyond it is shortened until they are OSMD_REST_MARGIN apart: such a rest keeps its line (the others move
//   away from the stems, osmdPlaceRests()), and the tail of the rest and the stem read as one line (Beethoven, Romance Op.50,
//   solo violin m89: the solo's 16th rest at G5 over the cue part's F4). Only as far as a stem of two and a half spaces (of the
//   note's size) is left, else it stays as it is; not a beamed note's. A chord as tall as that without a flag, whose stem
//   shows along its heads, needs one space beyond them (Rachmaninoff, Cello Sonata Op.19 I piano m184, m188). Same as
//   osmd-dart (VoiceUnisonFormatter).
function osmdShortenStemsAtRests(notes) {
  for (const note of notes) {
    if (note.isRest() || note.osmdInvisible || !note.hasStem() || !note.stem || note.beam || note.stemExtensionOverride != null) continue;
    const side = note.getStemDirection() === Stem.UP ? 1 : -1;
    const lines = note.getKeyProps().map(props => props.line);
    const head = side === 1 ? Math.max(...lines) : Math.min(...lines);
    const length = note.getStemLength() / 10;
    let room = length;
    for (const rest of notes) {
      if (!rest.isRest() || !rest.osmdExplicitRest || rest.osmdInvisible || rest.voice === note.voice ||
        rest.getStave() !== note.getStave()) continue;
      const beyond = (rest.getKeyLine(0) - head) * side;
      if (beyond <= 0) continue; // on the head's other side
      const near = (side === 1 ? rest.glyph.line_below : rest.glyph.line_above) * (rest.getStaveNoteScale?.() ?? 1);
      room = Math.min(room, beyond - near - OSMD_REST_MARGIN);
    }
    const scale = note.getStaveNoteScale?.() ?? 1;
    if (room >= length || room < (osmdTallChord(note) ? 1 : 2.5) * scale) continue;
    // (a GraceNote scales the length it is given)
    note.setStemLength(room * 10 / scale);
    note.stem.setExtension(note.getStemExtension());
    note.osmdShortenedStem = note.stemExtensionOverride;
  }
}

// Gives the stems osmdShortenStemsAtRests() shortened on an earlier pass their own length back.
function osmdRestoreStems(notes) {
  for (const note of notes) {
    if (note.osmdShortenedStem === undefined) continue;
    if (note.stemExtensionOverride === note.osmdShortenedStem) {
      note.stemExtensionOverride = null;
      note.stem.setExtension(note.getStemExtension());
    }
    delete note.osmdShortenedStem;
  }
}

export class StaveNote extends StemmableNote {
  static get CATEGORY() { return 'stavenotes'; }
  static get STEM_UP() { return Stem.UP; }
  static get STEM_DOWN() { return Stem.DOWN; }
  static get DEFAULT_LEDGER_LINE_OFFSET() { return 3; }

  // ## Static Methods
  //
  // Format notes inside a ModifierContext.
  static format(notes, state, context) {
    // VexFlowPatch: the notes the score sets beside the other voices' (osmdBesideShift, in px, set by OSMD, see
    //   VoiceEntry.besideShift) are placed among themselves and moved right by that much: neither shares a head or a stem
    //   with the others. Same as vexflow-dart (StaveNote.format, besideShift).
    const beside = (notes || []).filter(note => note.osmdBesideShift > 0);
    if (beside.length > 0 && beside.length < notes.length) {
      StaveNote.format(notes.filter(note => !(note.osmdBesideShift > 0)), state, context);
      beside.forEach(note => note.setXShift(0));
      StaveNote.format(beside, state);
      beside.forEach(note => note.setXShift(note.getXShift() + note.osmdBesideShift));
      state.right_shift += Math.max(...beside.map(note => note.osmdBesideShift));
      return true;
    }
    // VexFlowPatch: with the cue notes, a category of their own (the grace notes of a group have a context of their own)
    const withCueNotes = [...(notes || []), ...(context?.getModifiers?.('gracenotes') || [])];
    osmdRestoreStems(withCueNotes);
    // VexFlowPatch: then the lines of rests among other voices' notes (osmdPlaceRests())
    const startLines = (notes || []).map(note => note.getKeyProps()[0].line);
    const formatted = StaveNote.formatCollisions(notes, state);
    if (notes && notes.length > 2) {
      StaveNote.joinStemsAmongVoices(notes);
      StaveNote.moveDotsPastHeads(notes);
    }
    if (notes && notes.length >= 2) {
      osmdPlaceRests(notes, startLines);
    }
    osmdShortenStemsAtRests(withCueNotes);
    return formatted;
  }

  // A pair of parallel, explicitly stemmed single-note voices can share the
  // outer beam only if the entire groups match, including onset and rhythm.
  static shareParallelBeam(first, second) {
    const a = first.beam;
    const b = second.beam;
    if (!a || !b || a === b || a.notes.length !== b.notes.length || !first.explicitStemEntry) return false;
    const direction = first.getStemDirection();
    let side = 0;
    for (let i = 0; i < a.notes.length; i++) {
      const p = a.notes[i];
      const q = b.notes[i];
      if (!p.explicitStemEntry || p.explicitStemEntry !== q.explicitStemEntry ||
          p.getKeyProps().length !== 1 || q.getKeyProps().length !== 1 ||
          p.isRest() || q.isRest() || p.duration !== q.duration || p.dots !== q.dots ||
          p.getStemDirection() !== direction || q.getStemDirection() !== direction) return false;
      const gap = p.getKeyProps()[0].line - q.getKeyProps()[0].line;
      if (Math.abs(gap) < 1 || gap * side < 0) return false;
      side = gap;
    }
    // The layout pass may rebuild Beam objects before drawing. Keep the
    // pairing on the notes, and validate it again at draw time.
    const inner = direction * side > 0 ? b : a;
    const outer = inner === b ? a : b;
    inner.notes.forEach((note, i) => { note.sharedStemOuter = outer.notes[i]; });
    return true;
  }

  // VexFlowPatch: two explicitly stemmed notes (or chords) of two voices, their stems the same way, of the same unbeamed
  //   duration, too far apart for their stems to meet (a tenth or more in hymns: Methodist Hymnal 19 m2, 330 m5, 107 m20):
  //   VexFlow drew two stems in one line with a gap between them, each with its flag, which read as two notes one after the
  //   other. Homophonic voices with the same stems read as a chord: the inner note's stem reaches the outer note's head
  //   (quarters and halves too: Make His Praise Glorious 146 m3) and only the outer flag stays, as for notes whose stems
  //   meet (formatCollisions() below). Not where the inner stem has tremolo strokes: those of one note are drawn at its
  //   end, those between two notes (osmdTremoloBetweenNotes, set by VexFlowConverter) from the end of one stem to the other.
  //   Same as vexflow-dart (StaveNote._joinParallelStems).
  static joinParallelStems(note1, note2, always = false) {
    // the voices come in the order they were added, which needn't follow pitch
    const [upper, lower] = note1.getKeyProps()[0].line < note2.getKeyProps()[0].line ? [note2, note1] : [note1, note2];
    if (upper.isRest() || lower.isRest() || !upper.explicitStemEntry || upper.explicitStemEntry !== lower.explicitStemEntry ||
        upper.getStemDirection() !== lower.getStemDirection() || upper.beam || lower.beam || !upper.hasStem() ||
        !lower.hasStem() || upper.duration !== lower.duration || upper.dots !== lower.dots) {
      return false;
    }
    // between the keys facing each other; stems that meet are left to formatCollisions(), unless they're to be joined always
    const gap = upper.getKeyProps()[0].line - lower.getKeyProps().slice(-1)[0].line;
    const inner = upper.getStemDirection() === Stem.UP ? lower : upper;
    if (gap < 1 || (!always && gap <= inner.getStemLength() / 10)) return false;
    if (StaveNote.hasTremolo(inner)) return false;
    inner.osmdJoinedStem = { extension: inner.stemExtensionOverride, flag: inner.renderFlag };
    inner.setStemLength(gap * 10);
    inner.stem.setExtension(inner.getStemExtension()); // the stem is built already
    inner.renderFlag = false;
    return true;
  }

  static hasTremolo(note) {
    return !!note.osmdTremoloBetweenNotes || note.modifiers.some(modifier => modifier.getCategory() === 'tremolo');
  }

  // VexFlowPatch: the same among three or more voices, once they have their places: two notes in one column, and no head of
  //   another voice between them at the joined stem, where it would read as a note of their chord (Debussy, Harmonie du
  //   soir m33, left hand: Ab3 and C2 halves under the upper voice's D4). A stem up runs on the right of the heads, so also
  //   not by a head moved to the right.
  static joinStemsAmongVoices(notes) {
    const heads = notes.filter(note => !note.isRest() && note.render_options.draw !== false);
    const bottom = note => note.getKeyProps()[0].line;
    const top = note => note.getKeyProps().slice(-1)[0].line;
    heads.forEach((upper) => heads.forEach((lower) => {
      if (bottom(upper) <= top(lower) || upper.getXShift() !== lower.getXShift()) return;
      const blocked = heads.some(other => other !== upper && other !== lower &&
        other.getKeyProps().some(key => key.line > top(lower) && key.line < bottom(upper)) &&
        (upper.getStemDirection() === Stem.UP || other.getXShift() <= upper.getXShift()));
      if (!blocked) StaveNote.joinParallelStems(upper, lower);
    }));
  }

  // VexFlowPatch: among three or more voices, the dot of a note left on the beat goes to the right of another voice's head
  //   moved to the right that would cover it: a dotted half D3 under a quarter F#3 (Franck, Violin Sonata III, piano m1 and
  //   m22). For two voices, formatCollisions() chooses the note to move by its dots. As vexflow-dart (StaveNote.getFirstDotPx()).
  static moveDotsPastHeads(notes) {
    const heads = notes.filter(note => !note.isRest() && !note.osmdInvisible);
    if (heads.length < 3) return;
    heads.filter(note => note.dots > 0 && !note.osmdDotShift).forEach((note) => {
      const dotLines = note.getKeyProps().map(key => (Math.abs(key.line % 1) === 0.5 ? key.line : key.line + 0.5)); // see Dot.format()
      const right = Math.max(...heads.filter(other => other.getXShift() > note.getXShift() &&
        other.getKeyProps().some(key => dotLines.some(line => Math.abs(line - key.line) <= 0.5)))
        .map(other => other.getXShift() + other.getGlyphWidth()));
      note.osmdDotShift = Math.max(0, right - note.getXShift() - note.getGlyphWidth());
    });
  }

  // VexFlowPatch: three or more voices with explicit stems the same way (polyphony for a solo string instrument).
  //   Of the same unbeamed duration they read as a chord: one column and one stem, with the outer note's flag, as for two
  //   voices (joinParallelStems(). Bach, Cello Suite No. 5, Gavotte I m4 and Allemande m38), though old editions give each
  //   its own stem. Otherwise, with different durations or a beam, the stems tell the voices apart: each voice keeps its own
  //   and stands a little to the right of the one above, as engraved (Bach-Gesellschaft: Violin Sonata No. 2, Fuga m39-42).
  //   Only the middle one was moved, a whole head: the stems of the outer two stood in one line, with a gap between them or
  //   as one stem.
  //   A note of another voice a second from the nearest of them goes to the right of it (Fuga m107: C4 under D4).
  //   Not where two of them are a second apart, or a note of another voice is among them.
  //   Dots go to the right of the lower voices' stems and flags, in one column (Grave m3).
  //   Same as vexflow-dart (StaveNote._placeParallelVoices).
  static placeParallelVoices(notes) {
    for (const direction of [Stem.UP, Stem.DOWN]) {
      const line = note => note.getKeyProps()[0].line;
      const voices = notes.filter(note => note.explicitStemEntry && !note.isRest() && note.hasStem() &&
        note.getKeyProps().length === 1 && note.getStemDirection() === direction).sort((a, b) => line(b) - line(a));
      if (voices.length < 3 || voices.some((note, i) => i > 0 && line(voices[i - 1]) - line(note) < 1)) continue;
      const others = notes.filter(note => !voices.includes(note));
      const nearest = direction === Stem.UP ? voices[voices.length - 1] : voices[0];
      const distance = note => direction === Stem.UP ? line(nearest) - note.getKeyProps().slice(-1)[0].line : line(note) - line(nearest);
      if (others.some(note => note.isRest() || distance(note) <= 0)) continue;
      const chord = voices.every(note => !note.beam && note.duration === voices[0].duration && note.dots === voices[0].dots &&
        note.explicitStemEntry === voices[0].explicitStemEntry && !StaveNote.hasTremolo(note));
      voices.forEach((note, i) => note.setXShift(chord ? 0 : 4 * i)); // 4 as for crossed stems in formatCollisions()
      if (!chord) {
        voices.forEach((note, i) => { // see Beam.clearHeadsOfOtherVoices()
          const next = voices[i - direction];
          note.osmdHeadsBeyond = next ? [next] : undefined;
        });
      }
      if (chord) {
        voices.slice(1).forEach((note, i) => StaveNote.joinParallelStems(voices[i], note, true));
      } else if (direction === Stem.UP) {
        const right = note => note.getXShift() + (note.hasFlag() ? note.flag.getMetrics().width : 0);
        voices.forEach((note, i) => { // see Dot.format()
          note.osmdDotShift = Math.max(...voices.slice(i).map(right)) - right(note);
        });
      }
      others.filter(note => distance(note) < 1).forEach(note => note.setXShift(nearest.getXShift() + nearest.getGlyphWidth()));
      return true;
    }
    return false;
  }

  // VexFlowPatch: notes of other voices whose stem is hidden with <stem>none</stem> read as notes of the chord of the one
  //   voice with a stem, and stand where that chord's notes would: in its column, or, a second apart, the upper note right
  //   of the stem and the lower one left (Mack/Johnson, Charleston, piano m1, m3 and m5: inner notes tied into a voice with
  //   stems of its own). Among three voices the middle note was moved right, and of a second the lower note.
  //   Not with a unison, or among three voices with a second. Same as vexflow-dart (StaveNote._placeStemlessAsChord).
  static placeStemlessAsChord(notes) {
    if (notes.length < 2 || notes.some(note => note.isRest() || !note.hasStem() || note.osmdInvisible) ||
        notes.filter(note => !note.osmdStemless).length !== 1) return false;
    const bottom = note => note.getKeyProps()[0].line;
    const sorted = [...notes].sort((a, b) => bottom(b) - bottom(a));
    const nearest = Math.min(...sorted.slice(1).map((note, i) => bottom(sorted[i]) - note.getKeyProps().slice(-1)[0].line));
    if (nearest >= 1) return true;
    if (nearest <= 0 || sorted.length !== 2) return false;
    sorted[0].setXShift(sorted[1].getVoiceShiftWidth());
    return true;
  }

  // VexFlowPatch: two voices (among two or three) with explicit stems the same way, unbeamed, a third or more apart, the
  //   third voice's stem the other way beyond them. Of the same duration they read as a chord, as above. Otherwise the lower
  //   one stands a little to the right of the upper one, each with its own stem, as engraved and as placeParallelVoices()
  //   does for three: on one stem, a quarter G4 over a dotted quarter C4 read as a chord (Rachmaninoff, Cello Sonata II,
  //   piano m56). Two that are a chord already, a half note and a shorter one, or two whose stems don't meet, are left to
  //   formatCollisions().
  //   Beamed ones too where the stems go up: the lower voice stands a little to the right, its stem beside the upper one's,
  //   as the lower of three does. The upper note moved right by a whole head read as a note after the lower one (Bach, Cello
  //   Suite No. 2, Sarabande m5, m22 and m26: a quarter under the first note of a beam; Bach-Gesellschaft). Stems down, the
  //   same where the voices leave room for the upper one's beam between their heads (Violin Sonata No. 2, Andante m16: B4 on a
  //   beam over E4); else it runs into the lower one's heads: left to formatCollisions(). So is an upper note tied on over a
  //   beamed lower one, whose beam would begin on the tie (Joachim, Hebrew Melodies III, piano m177). A rest of another voice
  //   well over or under the beamed pair is no obstacle (Fuga m144: an eighth rest over A4 on a beam and E4 with a flag).
  //   Same as vexflow-dart (StaveNote._placeParallelPair).
  static placeParallelPair(notes) {
    const bottom = note => note.getKeyProps()[0].line;
    const top = note => note.getKeyProps().slice(-1)[0].line;
    for (const direction of [Stem.UP, Stem.DOWN]) {
      const pair = notes.filter(note => !note.isRest() && note.hasStem() && note.getStemDirection() === direction)
        .sort((a, b) => bottom(b) - bottom(a));
      if (pair.length !== 2) continue;
      const [upper, lower] = pair;
      if (!upper.explicitStemEntry || upper.explicitStemEntry !== lower.explicitStemEntry ||
          (upper.beam || lower.beam) && (upper.beam === lower.beam || direction !== Stem.UP && !StaveNote.roomForBeam(upper, lower)) ||
          lower.beam && upper.osmdTiedOn ||
          StaveNote.hasTremolo(upper) || StaveNote.hasTremolo(lower) || bottom(upper) - top(lower) < 1) continue;
      const others = notes.filter(note => !pair.includes(note));
      const beamed = !!(upper.beam || lower.beam);
      const clearRest = note => beamed && (bottom(note) - top(upper) >= 3 || bottom(lower) - bottom(note) >= 3);
      if (others.some(note => (note.isRest() ? !clearRest(note) : !note.hasStem() ||
          (direction === Stem.UP ? bottom(lower) - top(note) : bottom(note) - top(upper)) < 1))) continue;
      const chord = !beamed && upper.duration === lower.duration && upper.dots === lower.dots;
      const inner = direction === Stem.UP ? lower : upper;
      if (others.length === 0 && (chord || bottom(upper) - top(lower) > inner.getStemLength() / 10)) return false;
      // An open and a filled head alone tell their durations on one stem, as engraved (Schumann, Märchenbilder III, viola m18:
      //   a quarter B3 under a half F4+D5).
      const half = note => /^(h|2)$/.test(note.duration);
      if (!beamed && others.length === 0 && half(upper) !== half(lower)) return false;
      others.forEach(note => note.setXShift(0));
      upper.setXShift(0);
      // 4 as for crossed stems in formatCollisions(). Two flags reach down to the lower voice's beam: beside them (Bach,
      //   Violin Sonata No. 1, Fuga m6; Mozart, K.191 I, right hand m83)
      const flags = lower.beam && upper.hasFlag() && upper.getBeamCount() > 1;
      lower.setXShift(chord ? 0 : flags ? upper.getGlyphWidth() + 2 : 4);
      if (!chord) inner.osmdHeadsBeyond = [inner === lower ? upper : lower]; // see Beam.clearHeadsOfOtherVoices()
      if (chord) {
        StaveNote.joinParallelStems(upper, lower, true);
      } else if (direction === Stem.UP) {
        const right = note => note.getXShift() + (note.hasFlag() ? note.flag.getMetrics().width : 0);
        upper.osmdDotShift = Math.max(right(upper), right(lower)) - right(upper); // see placeParallelVoices()
      }
      return true;
    }
    return false;
  }

  // VexFlowPatch: whether the beam of a stem-down note fits between its head and the head of the lower voice under it, as
  //   Beam.clearHeadsOfOtherVoices() places it. Same as vexflow-dart (StaveNote._roomForBeam).
  static roomForBeam(upper, lower) {
    if (!upper.beam) return false;
    const gap = (upper.getKeyProps()[0].line - lower.getKeyProps().slice(-1)[0].line) * 10;
    return gap >= 20 && gap >= 16.5 + (upper.beam.getBeamCount() - 1) * 7.5;
  }

  // VexFlowPatch: two notes with a key on one line in both, of another pitch: C natural 6 and C sharp 6. On one head or in
  //   adjacent columns with all accidentals on the left, the sharp stood at the wrong one of them. The stem-up note goes to
  //   the right with its accidentals between the two, as engraved (Rachmaninoff, Cello Sonata I, piano m80).
  //   osmdAlterations: the alterations of the note's keys (VexFlowVoiceEntry). Same as vexflow-dart
  //   (StaveNote._placeAlteredUnison).
  static placeAlteredUnison(noteU, noteL) {
    const altered = noteU.osmdAlterations && noteL.osmdAlterations && !noteU.osmdInvisible && !noteL.osmdInvisible &&
      noteU.getKeyProps().some((keyU, i) => noteL.getKeyProps().some((keyL, j) =>
        keyU.line === keyL.line && noteU.osmdAlterations[i] !== noteL.osmdAlterations[j]));
    if (!altered || noteU.getStemDirection() !== Stem.UP || noteL.getStemDirection() !== Stem.DOWN) return false;
    const accidentals = noteU.modifiers.filter(modifier => modifier.getCategory() === 'accidentals');
    const own = { left_shift: 0 };
    Accidental.format(accidentals, own);
    const dotRoom = noteL.dots > 0 ? noteL.dots * 6 + 2 : 0;
    const shift = Math.max(noteU.getVoiceShiftWidth(), noteL.getVoiceShiftWidth()) + 2 + dotRoom +
      (accidentals.length > 0 ? own.left_shift + 1 : 0);
    accidentals.forEach(accidental => { accidental.osmdBesideHead = accidental.getXShift() + shift; }); // see Accidental.format()
    noteU.setXShift(shift);
    return true;
  }

  static formatCollisions(allNotes, state) {
    for (const note of allNotes || []) {
      for (const modifier of note.modifiers) delete modifier.osmdBesideHead; // see placeAlteredUnison()
    }
    if (!allNotes || allNotes.length < 2) return false;
    // VexFlowPatch: a hidden rest (print-object="no") takes no room and is no voice to place the others by: with one, two
    //   voices went through the three-voice code, which moved a plain half note right, onto the dot of the dotted quarter
    //   in unison with it. Same as vexflow-dart (StaveNote._formatCollisions, visibleNotes).
    const notes = allNotes.filter(note => !(note.isRest() && note.osmdInvisible));
    if (notes.length < 2) return true;

    // FIXME: VexFlow will soon require that a stave be set before formatting.
    // Which, according to the below condition, means that following branch will
    // always be taken and the rest of this function is dead code.
    //
    // Problematically, `Formatter#formatByY` was not designed to work for more
    // than 2 voices (although, doesn't throw on this condition, just tries
    // to power through).
    //
    // Based on the above:
    //   * 2 voices can be formatted *with or without* a stave being set but
    //     the output will be different
    //   * 3 voices can only be formatted *without* a stave

    // if this is enabled, notes are sometimes not staggered correctly, see setXShift lines below 
    // if (notes[0].getStave()) {
    //   return StaveNote.formatByY(notes, state); // 
    // }

    const notesList = [];
    const stagger_same_whole_notes = notes[0].stagger_same_whole_notes;
    // whether to stagger whole notes on the same line but different voice (show 2 instead of 1).
    //   controlled by EngravingRules.StaggerSameWholeNotes

    for (let i = 0; i < notes.length; i++) {
      // VexFlowPatch: a stem joined on an earlier pass (joinParallelStems()) gets its own length and flag back
      if (notes[i].osmdJoinedStem) {
        notes[i].stemExtensionOverride = notes[i].osmdJoinedStem.extension;
        notes[i].stem.setExtension(notes[i].getStemExtension());
        notes[i].renderFlag = notes[i].osmdJoinedStem.flag;
        delete notes[i].osmdJoinedStem;
      }
      notes[i].osmdDotShift = 0; // see placeParallelVoices()
      notes[i].osmdHeadsBeyond = undefined;
      const props = notes[i].getKeyProps();
      const line = props[0].line;
      let minL = props[props.length - 1].line;
      const stemDirection = notes[i].getStemDirection();
      const stemMax = notes[i].getStemLength() / 10;
      const stemMin = notes[i].getStemMinumumLength() / 10;

      let maxL;
      if (notes[i].isRest()) {
        maxL = line + notes[i].glyph.line_above;
        minL = line - notes[i].glyph.line_below;
      } else {
        maxL = stemDirection === 1
          ? props[props.length - 1].line + stemMax
          : props[props.length - 1].line;

        minL = stemDirection === 1
          ? props[0].line
          : props[0].line - stemMax;
      }

      notesList.push({
        line: props[0].line, // note/rest base line
        maxLine: maxL, // note/rest upper bounds line
        minLine: minL, // note/rest lower bounds line
        isrest: notes[i].isRest(),
        stemDirection,
        stemMax, // Maximum (default) note stem length;
        stemMin, // minimum note stem length
        voice_shift: notes[i].getVoiceShiftWidth(),
        is_displaced: notes[i].isDisplaced(), // note manually displaced
        note: notes[i],
      });
    }

    const voices = notesList.length;

    // VexFlowPatch: the three-voice code below takes notesList[0] for the upper voice, [1] for the middle
    //   and [2] for the lower, and only staggers the middle one. But the notes come in the order their voices
    //   were added, i.e. by voice number in OSMD, which needn't follow pitch: with voice 1 = C4, voice 2 = C3
    //   and voice 3 = Bb3, the C3 was tested as the middle voice and the Bb3 was drawn over the C4.
    //   So put three notes in pitch order first, by the centre of each chord (stable: equal pitches keep
    //   voice order). Rests keep voice order: their position comes from their voice, and the rest cases
    //   below are written for it.
    if (voices === 3 && !notesList.some(n => n.isrest)) {
      const centre = n => {
        const props = n.note.getKeyProps(); // sorted by line, lowest first
        return (props[0].line + props[props.length - 1].line) / 2;
      };
      notesList.sort((a, b) => centre(b) - centre(a));
    }

    // VexFlowPatch: of two notes and a rest, the rest keeps its place in the order, and the two notes are put in pitch order
    //   too: with an eighth rest, a stem-down C#4+E4 and a stem-up half A4 above them, the A4 was taken for the lower voice
    //   (Glazunov, Chant du menestrel, piano m34).
    if (voices === 3 && notesList.filter(n => n.isrest).length === 1) {
      const [a, b] = [0, 1, 2].filter(i => !notesList[i].isrest);
      const bottomKey = i => notesList[i].note.getKeyProps()[0].line;
      const topKey = i => notesList[i].note.getKeyProps().slice(-1)[0].line;
      if (bottomKey(b) > topKey(a) && notesList[b].stemDirection === 1 && notesList[a].stemDirection === -1) {
        [notesList[a], notesList[b]] = [notesList[b], notesList[a]];
      }
    }

    if (StaveNote.placeStemlessAsChord(notes)) return true;

    let noteU = notesList[0];
    const noteM = voices > 2 ? notesList[1] : null;
    let noteL = voices > 2 ? notesList[2] : notesList[1];

    // for two voice backward compatibility, ensure upper voice is stems up
    // for three voices, the voices must be in order (upper, middle, lower)
    if (voices === 2 && noteU.stemDirection === -1 && noteL.stemDirection === 1 &&
      !noteU.isrest && !noteL.isRest // no need to switch positions if one is a rest
    ) {
      noteU = notesList[1];
      noteL = notesList[0];
    }

    // VexFlowPatch: of a rest and a note, the rest is the upper or the lower voice by the side OSMD gave it
    //   (VexFlowConverter.StaveNote(): restSide), not by the order of the voices: a lower voice's rest with a smaller voice
    //   number than the upper voice's note was taken as the upper one and moved up onto the note (Schumann, Myrthen 6 m11)
    if (voices === 2 && noteU.isrest !== noteL.isrest) {
      const rest = noteU.isrest ? noteU : noteL;
      const note = noteU.isrest ? noteL : noteU;
      if (rest.note.restSide === 1) {
        noteU = rest;
        noteL = note;
      } else if (rest.note.restSide === -1) {
        noteU = note;
        noteL = rest;
      }
    }

    const voiceXShift = Math.max(noteU.voice_shift, noteL.voice_shift);
    let xShift = 0;
    let stemDelta;
    // VexFlowPatch: Add helper functions to help decide if lower note with upwards stem collides with
    // higher note with downwards stem.
    const topLine = n => n.note.getKeyProps().slice(-1)[0].line;
    const hasStem = n => !n.isrest && n.note.hasStem() && n.note.getStemStyle()?.strokeStyle !== "#00000000";
    // Whether a higher stem-down note and a lower stem-up note have a stem that reaches the other notehead.
    const crossedStemsCollide = (noteDown, noteUp) =>
      !noteDown.isrest && !noteUp.isrest &&
      noteDown.stemDirection === -1 && noteUp.stemDirection === 1 &&
      noteUp.line < topLine(noteDown) &&
      ((hasStem(noteDown) && noteDown.minLine <= topLine(noteUp)) ||
       (hasStem(noteUp) && noteUp.maxLine >= noteDown.line));

    // Test for two voice note intersection
    if (voices === 2) {
      if (StaveNote.shareParallelBeam(noteU.note, noteL.note)) return true;
      if (StaveNote.joinParallelStems(noteU.note, noteL.note)) return true;
      if (StaveNote.placeParallelPair(notes)) return true;
      if (!noteU.isrest && !noteL.isrest && StaveNote.placeAlteredUnison(noteU.note, noteL.note)) return true;
      const lineSpacing = noteU.stemDirection === noteL.stemDirection ? 0.0 : 0.5;
      // if top voice is a middle voice, check stem intersection with lower voice
      // VexFlowPatch: not a beamed note: its beam sets its stem, and from the shortened stem it ran through the lower
      //   voice's heads (BEAMED_MIDDLE_VOICE below).
      const beamedMiddleVoice = !noteU.isrest && !noteL.isrest && noteU.note.beam && noteU.note.voice !== noteL.note.voice &&
        noteU.stemDirection === noteL.stemDirection;
      if (noteU.stemDirection === noteL.stemDirection &&
        noteU.minLine <= noteL.maxLine && !beamedMiddleVoice) {
        if (!noteU.isrest) {
          stemDelta = Math.abs(noteU.line - (noteL.maxLine + 0.5));
          stemDelta = Math.max(stemDelta, noteU.stemMin);
          noteU.minLine = noteU.line - stemDelta;
          // VexFlowPatch: not at a rest the MusicXML puts on a line: osmdShortenStemsAtRests() makes room at that one
          if (!(noteL.isrest && noteL.note.osmdExplicitRest && osmdTallChord(noteU.note)))
            noteU.note.setStemLength(stemDelta * 10);
        }
      }
      if (noteU.minLine <= noteL.maxLine + lineSpacing) {
        if (noteU.isrest) {
          // shift rest up
          shiftRestVertical(noteU, noteL, 1);
          if (noteU.note.hasLedgerLinedRest) {
            noteU.note.shiftRestVerticalDisabled = true; // don't shift again on re-render
          }
        } else if (noteL.isrest) {
          // shift rest down
          shiftRestVertical(noteL, noteU, -1);
          if (noteL.note.hasLedgerLinedRest) {
            noteL.note.shiftRestVerticalDisabled = true; // don't shift again on re-render
          }
        } else {
          xShift = voiceXShift;
          //Vexflowpatch: Instead of shifting notes, remove the appropriate flag.
          //If we are sharing a line, switch one notes stem direction.
          //If we are sharing a line and in the same voice, only then offset one note
          const lineDiff = Math.abs(noteU.line - noteL.line);
          // VexFlowPatch: line is a note's lowest key. Next to a chord, the keys facing each other are the lowest
          //   of the note above and the highest of the note below: E4+G4 under an A4 are a second apart, not a fourth.
          //   gap is the distance between those two keys, or <= 0 if the notes share or interleave keys.
          const gap = Math.max(noteU.line - topLine(noteL), noteL.line - topLine(noteU));
          // Stagger (x-shift) only if the two notes share a line but can't overlap as a
          // unison - i.e. their notehead shapes or dots differ (see mergeableUnison).
          const sharing = beamOnSharedChord(noteL, noteU) ? noteU : beamOnSharedChord(noteU, noteL) ? noteL : undefined;
          if (sharing) {
            const dotRoom = sharing.note.dots > 0 ? sharing.note.dots * 6 + 2 : 0;
            (sharing === noteU ? noteL : noteU).note.setXShift(voiceXShift + 2 + dotRoom);
          } else if (lineDiff === 0 && !mergeableUnison(noteU, noteL, stagger_same_whole_notes)) {
            // VexFlowPatch: of two whole notes, the one with the articulations and ornaments stays left
            //   (unisonWholeNoteToMoveRight()). Otherwise the lower voice's note moves right, as before.
            //   A dotted upper note, stem up, in unison with a plain stem-down note of another head (a dotted half on a
            //   quarter or an eighth) moves right instead, so that its dot stays next to its own head, as for a dotted
            //   upper note a second above (dottedUpper below) and as MuseScore does. The lower note moved right covered
            //   the dot, which was lifted over it like a staccato (Couperin, Concerts royaux IV Courante m3, Sarabande
            //   m8). Same rule as osmd-dart (vexflow-dart StaveNote.format, dottedUnisonUpper).
            const dottedUnisonUpper = noteU.note.dots > 0 && noteL.note.dots === 0 &&
              noteU.stemDirection === 1 && noteL.stemDirection === -1;
            const moved = dottedUnisonUpper ? noteU : unisonWholeNoteToMoveRight(noteU, noteL);
            const staying = moved === noteL ? noteU : noteL;
            moved.note.setXShift(xShift);
            if (staying.note.dots > 0 && staying.note.dots === moved.note.dots &&
              staying.note.duration === "w" && moved.note.duration === "w") {
              // VexFlowPatch: of two dotted whole notes in unison, side by side, the dots after the right head count for
              //   both, as engraved (Methodist Hymnal 151, Passion Chorale m18: one dot after two A3 heads). The left
              //   note's dots were lifted over the right head, where they read as a staccato or a second dot. Same as
              //   osmd-dart (vexflow-dart StaveNote.format).
              for (const modifier of staying.note.modifiers) {
                if (modifier instanceof Dot) {
                  modifier.osmdHidden = true;
                }
              }
            } else if (staying.note.dots > 0) {
              let foundDots = 0;
              for (const modifier of staying.note.modifiers) {
                if (modifier instanceof Dot) {
                  foundDots++;
                  //offset dot(s) above the shifted note
                  //lines + 1 to negative pixels
                  modifier.setYShift(-10 * (moved.maxLine - staying.line + 1));
                  if (foundDots === staying.note.dots) {
                    break;
                  }
                }
              }
            }
          } else if ((lineDiff < 1 && lineDiff > 0) || (gap < 1 && gap > 0)) {//if the notes are quite close but not on the same line, shift
            // VexFlowPatch: an upper note's dots stay next to its head, where the lower note moved right can cover
            //   them. So when only the upper note is dotted, stem up over a stem down, move it instead, as MuseScore does.
            //   If both are dotted, also move an upper note in a space: Dot.format() then puts the lower note's dot in
            //   the space below it, clear of the moved note. On a line, the moved note would cover the lower dot.
            //   Where the voices cross, the stem-down note a second above the stem-up note (noteU), also move noteU: with
            //   the stem-down note moved, both stems ran in one line, as if through both heads. Behind Bars puts the
            //   down-stemmed part on the left for overlapping adjacent notes (p. 54).
            const dottedUpper = noteU.note.dots > 0 && (noteL.note.dots === 0 || Math.abs(noteU.line % 1) === 0.5) &&
              noteU.stemDirection === 1 && noteL.stemDirection === -1;
            (dottedUpper || crossedStemsCollide(noteL, noteU) ? noteU : noteL).note.setXShift(xShift);
          } else if (clearOfWholeHeads(noteU, noteL) > 0) {
            noteU.note.setXShift(clearOfWholeHeads(noteU, noteL));
          } else if (clearOfWholeHeads(noteL, noteU) > 0) {
            noteL.note.setXShift(clearOfWholeHeads(noteL, noteU));
          } else if (noteU.note.voice !== noteL.note.voice) {//If we are not in the same voice
            if (beamedMiddleVoice && noteU.line !== noteL.line) {
              // VexFlowPatch (BEAMED_MIDDLE_VOICE): two voices with their stems the same way, the upper one beamed: as
              //   VexFlow 5 (osmd-dart), the upper voice moves right, with its own stem and beam.
              noteU.note.setXShift(voiceXShift + 2);
            } else if (noteU.stemDirection === noteL.stemDirection && gap <= 0 && !noteU.note.osmdInvisible &&
              !noteL.note.osmdInvisible && noteU.note.hasStem() && noteL.note.hasStem() && openAndFilledHeads(noteU, noteL)) {
              // VexFlowPatch: a quarter among the keys of a half note chord of another voice, their stems the same way: on one
              //   stem its head read as a quarter of that chord (Joachim, Hebrew Melodies III, piano m140: B flat 4 in D4+D5).
              //   The filled heads go to the right of the open ones, each voice with its own stem, as engraved there. Same as
              //   osmd-dart (vexflow-dart StaveNote.format).
              (/^(h|2)$/.test(noteU.note.duration) ? noteL : noteU).note.setXShift(voiceXShift + 2);
            } else if (noteU.stemDirection === noteL.stemDirection) {
              if (noteU.line > noteL.line) {
                //noteU is above noteL
                if (noteU.stemDirection === 1) {
                  noteL.note.renderFlag = false;
                } else {
                  noteU.note.renderFlag = false;
                }
              } else if (noteL.line > noteU.line) {
                //note L is above noteU
                if (noteL.stemDirection === 1) {
                  noteU.note.renderFlag = false;
                } else {
                  noteL.note.renderFlag = false;
                }
              } else {
                //same line, swap stem direction for one note
                if (noteL.stemDirection === 1) {
                  noteL.stemDirection = -1;
                  noteL.note.setStemDirection(-1);
                }
              }
            } else if (gap >= 1 && crossedStemsCollide(noteL, noteU)) {
              // VexFlowPatch: crossed voices, the stem-down note (noteL) a third or more above the stem-up note (noteU):
              //   on the beat, a stem runs along the other note's head, as if both were one chord. Behind Bars puts the
              //   down-stemmed part of overlapping parts on the left and the parts slightly apart, so that the stems
              //   don't appear to include both notes (p. 53): move the stem-up note a little to the right. Not where the
              //   notes share or interleave keys (gap <= 0): only 4 px apart, the two heads of a key both have, or of a
              //   second, would overlap.
              noteU.note.setXShift(4);
            } else if (gap <= 0 && !noteU.note.osmdInvisible && !noteL.note.osmdInvisible &&
              (headsASecondApart(noteU, noteL) || openAndFilledHeads(noteU, noteL) ||
                (noteU.note.hasStem() && noteL.note.hasStem() && rhythmsApart(noteU, noteL)))) {
              // VexFlowPatch: the keys of the two chords interleave, with a head of the one a second from a head of the
              //   other, e.g. a stem-up G3+E4 around a stem-down D4: in one column, those heads covered each other. The
              //   stem-down notes stay left (Behind Bars p. 54, as for a second between crossed voices above), and the
              //   stem-up notes move right, clear of the dots of the stem-down ones. The accidentals of both stay left of
              //   the two columns. Moved right, the stem-down head would stand at the stem of the other chord, like a
              //   displaced head of it. Also without a second where one chord is a half note and the other shorter, e.g. a
              //   stem-up half F3+D4 around a stem-down quarter A3 (Kern, Ol' Man River m32): in one column the filled head
              //   stood on the half note's stem line between its heads, as a note of that chord. Same columns as osmd-dart
              //   (VoiceUnisonFormatter), which moves the lower voice left.
              const dotRoom = noteL.note.dots > 0 ? noteL.note.dots * 6 + 2 : 0;
              noteU.note.setXShift(voiceXShift + 2 + dotRoom);
            }
          }
          //Very close whole notes
          // } else if ((!noteU.note.glyph.stem && !noteL.note.glyph.stem && lineDiff < 1.5)) {
          //   noteL.note.setXShift(xShift);
          // }
        }
      }

      // format complete
      return true;
    }

    if (StaveNote.placeParallelVoices(notes)) return true;
    if ((voices === 3 || voices === 4 && notes.filter(note => note.isRest()).length === 1) && StaveNote.placeParallelPair(notes)) return true;

    // Check middle voice stem intersection with lower voice
    // VexFlowPatch: not of a filled head over an open one (or the other way round) with their stems the same way: on one
    //   stem line, a quarter F4 over a half A3 read as a chord. The middle note keeps its stem and moves right below, as in
    //   vexflow-dart (StaveNote._formatCollisions).
    const sharedStemLine = !noteM.isrest && !noteL.isrest && noteM.note.hasStem() && noteL.note.hasStem() &&
      noteM.stemDirection === -1 && noteL.stemDirection === -1 && (noteM.note.duration === "h") !== (noteL.note.duration === "h");
    // VexFlowPatch: nor a beamed one: its beam sets its stem, and from the shortened stem it ran through the lower note's head
    //   (Brahms, Sonata Op.120 No.2 III piano m56: the beam of C flat 3-B flat 2 on E flat 2), as BEAMED_MIDDLE_VOICE above.
    const beamedMiddle = !noteM.isrest && !noteL.isrest && noteM.note.beam && noteM.note.voice !== noteL.note.voice &&
      noteM.stemDirection === -1 && noteL.stemDirection === -1;
    //   Its beam, a default stem down, lies on the lower note's head: the middle note goes right of the column also when it is
    //   in unison with the upper one (Bruch, Romanze Op.85, piano m14: the beam from A4 on A3; the edition has the beamed A4
    //   right of the quarter's). Same as osmd-dart (vexflow-dart StaveNote._formatCollisions).
    const beamOnLower = beamedMiddle && noteM.line - topLine(noteL) >= 2 && noteM.line - topLine(noteL) <= 4.5;
    const unisonWithUpper = !noteU.isrest && !noteM.isrest && mergeableUnison(noteU, noteM, stagger_same_whole_notes);
    if (noteM !== null && noteM.minLine < noteL.maxLine + 0.5 && !sharedStemLine && !(beamedMiddle && (beamOnLower || !unisonWithUpper))) {
      if (!noteM.isrest) {
        stemDelta = Math.abs(noteM.line - (noteL.maxLine + 0.5));
        stemDelta = Math.max(stemDelta, noteM.stemMin);
        noteM.minLine = noteM.line - stemDelta;
        noteM.note.setStemLength(stemDelta * 10);
      }
    }

    // For three voices, test if rests can be repositioned
    //
    // Special case 1 :: middle voice rest between two notes
    //
    if (noteM.isrest && !noteU.isrest && !noteL.isrest) {
      if (noteU.minLine <= noteM.maxLine || noteM.minLine <= noteL.maxLine) {
        const restHeight = noteM.maxLine - noteM.minLine;
        const space = noteU.minLine - noteL.maxLine;
        if (restHeight < space) {
          // center middle voice rest between the upper and lower voices
          centerRest(noteM, noteU, noteL);
        } else {
          xShift = voiceXShift + 3;    // shift middle rest right
          noteM.note.setXShift(xShift);
        }
        // format complete
        return true;
      }
    }

    // Special case 2 :: all voices are rests
    if (noteU.isrest && noteM.isrest && noteL.isrest) {
      // Shift upper voice rest up
      shiftRestVertical(noteU, noteM, 1);
      // Shift lower voice rest down
      shiftRestVertical(noteL, noteM, -1);
      // format complete
      return true;
    }

    // Test if any other rests can be repositioned
    if (noteM.isrest && noteU.isrest && noteM.minLine <= noteL.maxLine) {
      // Shift middle voice rest up
      shiftRestVertical(noteM, noteL, 1);
    }
    if (noteM.isrest && noteL.isrest && noteU.minLine <= noteM.maxLine) {
      // Shift middle voice rest down
      shiftRestVertical(noteM, noteU, -1);
    }
    if (noteU.isrest && noteU.minLine <= noteM.maxLine) {
      // shift upper voice rest up;
      shiftRestVertical(noteU, noteM, 1);
    }
    if (noteL.isrest && noteM.minLine <= noteL.maxLine) {
      // shift lower voice rest down
      shiftRestVertical(noteL, noteM, -1);
    }

    // If middle voice intersects upper or lower voice
    const intersectsUpper = !noteU.isrest && !noteM.isrest && noteU.minLine <= noteM.maxLine + 0.5;
    // VexFlowPatch: noteM.minLine only reaches below the middle note's head through a stem down, so also compare the
    //   heads: a middle note with a stem up, or none, a second above the lower note collides with it as well.
    const lowerKeys = noteL.note.getKeyProps();
    const gapBelow = noteM.line - lowerKeys[lowerKeys.length - 1].line; // lowest middle key to highest lower key
    const intersectsLower = !noteM.isrest && !noteL.isrest && (noteM.minLine <= noteL.maxLine || gapBelow <= 0.5);
    // If the middle voice is a unison with either neighbour, its notehead should overlap
    // that neighbour's (same pitch -> same column) rather than be staggered, just like in
    // the two-voice path. This takes priority even when the middle voice also sits close to
    // the other neighbour (e.g. a left-hand inner voice in unison with the upper voice while
    // a separate bass note sits a sixth below). Only stagger a genuine collision where the
    // middle voice isn't a unison with either neighbour. The extra single-notehead guard
    // keeps this conservative for chords (the two-voice path has no such guard).
    const middleIsSingleNotehead = noteM.note.getKeyProps().length === 1;
    const isUnisonWithNeighbour = middleIsSingleNotehead && !beamOnLower && (
      (intersectsUpper && noteU.note.getKeyProps().length === 1
        && mergeableUnison(noteU, noteM, stagger_same_whole_notes)) ||
      (intersectsLower && noteL.note.getKeyProps().length === 1
        && mergeableUnison(noteM, noteL, stagger_same_whole_notes)));
    // VexFlowPatch: when only the middle and the lower note collide, a second apart or on one line, and the middle
    //   note's stem goes the other way from the upper one's, move the lower note instead, as the two-voice path does
    //   for a second: the middle note stays on the beat under the upper one without reading as a chord with it, and
    //   it keeps its stem clear of the lower note (moved right, it ran past the lower note like a chord with a second).
    //   With the same stem direction, the middle and the upper note on the beat would read as a chord, so the middle
    //   one still moves. So does a dotted middle note: its dots stay next to its head, where the moved lower note can
    //   cover them.
    //   Crossed stems, a stem-down middle note over a stem-up lower note, move the lower note too: on the beat, its
    //   stem ran up the upper note's stem as if they were a chord. Behind Bars moves the lower of two parts stemmed the
    //   same way to the right (p. 313). A stem hidden with <stem>none</stem> (drawn transparent) runs nowhere, so that
    //   lower note stays.
    const secondBelow = gapBelow >= 0 && gapBelow <= 0.5 && noteM.stemDirection !== noteU.stemDirection &&
      noteM.note.dots === 0;
    const lowerStemStyle = noteL.note.getStemStyle();
    const crossedStems = gapBelow > 0.5 && noteM.stemDirection === -1 && noteL.stemDirection === 1 &&
      lowerStemStyle?.strokeStyle !== "#00000000";
    const moveLower = intersectsLower && !intersectsUpper && !noteU.isrest && (secondBelow || crossedStems);
    if (!isUnisonWithNeighbour && moveLower) {
      noteL.note.setXShift(Math.max(voiceXShift, noteM.note.getGlyphWidth())); // clear of the middle note's head
    } else if (!isUnisonWithNeighbour && (intersectsUpper || intersectsLower)) {
      let noteMShift = voiceXShift + 3;      // shift middle note right
      // VexFlowPatch: the upper and the lower note, left on the beat, can be crossed voices too: then move the lower
      //   one a little to the right, as in the two-voice path, and the middle note further.
      if (crossedStemsCollide(noteU, noteL)) {
        noteL.note.setXShift(4);
        noteMShift += 3;
      }
      noteM.note.setXShift(noteMShift);
    }

    return true;
  }

  static formatByY(notes, state) {
    // NOTE: this function does not support more than two voices per stave
    // use with care.
    let hasStave = true;

    for (let i = 0; i < notes.length; i++) {
      hasStave = hasStave && notes[i].getStave() != null;
    }

    if (!hasStave) {
      throw new Vex.RERR(
        'Stave Missing',
        'All notes must have a stave - Vex.Flow.ModifierContext.formatMultiVoice!'
      );
    }

    let xShift = 0;

    for (let i = 0; i < notes.length - 1; i++) {
      let topNote = notes[i];
      let bottomNote = notes[i + 1];

      //Vexflowpatch: The stem direction doesn't really determine which note is on top.
      //Pick the actual note that is on top via the line number
      if (topNote.maxLine < bottomNote.maxLine) {
        topNote = notes[i + 1];
        bottomNote = notes[i];
      }

      const topKeys = topNote.getKeyProps();
      const bottomKeys = bottomNote.getKeyProps();

      const HALF_NOTEHEAD_HEIGHT = 0.5;

      // `keyProps` and `stave.getYForLine` have different notions of a `line`
      // so we have to convert the keyProps value by subtracting 5.
      // See https://github.com/0xfe/vexflow/wiki/Development-Gotchas
      //
      // We also extend the y for each note by a half notehead because the
      // notehead's origin is centered
      const topNoteBottomY = topNote
        .getStave()
        .getYForLine(5 - topKeys[0].line + HALF_NOTEHEAD_HEIGHT);

      const bottomNoteTopY = bottomNote
        .getStave()
        .getYForLine(5 - bottomKeys[bottomKeys.length - 1].line - HALF_NOTEHEAD_HEIGHT);

      const areNotesColliding = bottomNoteTopY - topNoteBottomY < 0;
      if (areNotesColliding) {
        //Vexflowpatch: Only shift if we are in the same voice. This is mostly taken care of format() above.
        if (topNote.voice === bottomNote.voice) {
          xShift = topNote.getVoiceShiftWidth() + 2;
          bottomNote.setXShift(xShift);
        }
      }
    }

    state.right_shift += xShift;
  }

  static postFormat(notes) {
    if (!notes) return false;

    notes.forEach(note => note.postFormat());

    return true;
  }

  constructor(noteStruct) {
    super(noteStruct);
    this.setAttribute('type', 'StaveNote');

    this.keys = noteStruct.keys;
    this.clef = noteStruct.clef;
    this.octave_shift = noteStruct.octave_shift;
    // VexFlowPatch: the indices of the keys with small (cue) noteheads in a chord whose other notes are full-size
    this.cue_keys = noteStruct.cue_keys || [];
    this.beam = null;

    // Pull note rendering properties
    this.glyph = Flow.getGlyphProps(this.duration, this.noteType);

    if (!this.glyph) {
      throw new Vex.RuntimeError(
        'BadArguments',
        `Invalid note initialization data (No glyph found): ${JSON.stringify(noteStruct)}`
      );
    }

    // if true, displace note to right
    this.displaced = false;
    this.dot_shiftY = 0;
    //VexflowPatch: We seem to init with a dot count, and also call addDot, so this is to count the added dots vs. the inited dots.
    this.addDotsCount = 0;
    // per-pitch properties
    this.keyProps = [];
    // for displaced ledger lines
    this.use_default_head_x = false;

    // VexFlowPatch: add optional padding to the right (e.g. for large lyrics)
    this.paddingRight = 0;

    // Drawing
    this.note_heads = [];
    this.modifiers = [];

    Vex.Merge(this.render_options, {
      // font size for note heads and rests
      glyph_font_scale: noteStruct.glyph_font_scale || Flow.DEFAULT_NOTATION_FONT_SCALE,
      // number of stroke px to the left and right of head
      stroke_px: noteStruct.stroke_px || StaveNote.DEFAULT_LEDGER_LINE_OFFSET,
    });

    this.calculateKeyProps();
    this.buildStem();

    // Set the stem direction
    if (noteStruct.auto_stem) {
      this.autoStem();
    } else {
      this.setStemDirection(noteStruct.stem_direction);
    }
    this.reset();
    this.buildFlag();
  }

  reset() {
    super.reset();

    // Save prior noteHead styles & reapply them after making new noteheads.
    const noteHeadStyles = this.note_heads.map(noteHead => noteHead.getStyle());
    // VexFlowPatch: save and restore noteheads (e.g. slash noteheads)
    const note_types = [];
    this.note_heads.forEach(head => note_types.push(head.note_type));
    this.buildNoteHeads();
    this.note_heads.forEach((noteHead, index) => {
      noteHead.setStyle(noteHeadStyles[index]);
      if (note_types[index]) {
        noteHead.note_type = note_types[index];
      }
    });

    if (this.stave) {
      this.note_heads.forEach(head => head.setStave(this.stave));
    }
    this.calcExtraPx();
  }

  setBeam(beam) {
    this.beam = beam;
    this.calcExtraPx();
    return this;
  }

  getCategory() { return StaveNote.CATEGORY; }

  // Builds a `Stem` for the note
  buildStem() {
    this.setStem(new Stem({ hide: !!this.isRest(), }));
    this.stem.id = Vex.Prefix(`${this.getAttribute("id")}-stem`);
  }

  // Builds a `NoteHead` for each key in the note
  buildNoteHeads() {
    this.note_heads = [];
    const stemDirection = this.getStemDirection();
    const keys = this.getKeys();

    let lastLine = null;
    let lineDiff = null;
    let displaced = false;

    // Draw notes from bottom to top.

    // For down-stem notes, we draw from top to bottom.
    let start;
    let end;
    let step;
    if (stemDirection === Stem.UP) {
      start = 0;
      end = keys.length;
      step = 1;
    } else if (stemDirection === Stem.DOWN) {
      start = keys.length - 1;
      end = -1;
      step = -1;
    }

    for (let i = start; i !== end; i += step) {
      const noteProps = this.keyProps[i];
      const line = noteProps.line;

      // Keep track of last line with a note head, so that consecutive heads
      // are correctly displaced.
      if (lastLine === null) {
        lastLine = line;
      } else {
        lineDiff = Math.abs(lastLine - line);
        if (lineDiff === 0 || lineDiff === 0.5) {
          displaced = !displaced;
        } else {
          displaced = false;
          this.use_default_head_x = true;
        }
      }
      lastLine = line;

      const notehead = new NoteHead({
        duration: this.duration,
        note_type: this.noteType,
        displaced,
        stem_direction: stemDirection,
        custom_glyph_code: noteProps.code,
        glyph_font_scale: this.render_options.glyph_font_scale * (this.cue_keys.includes(i) ? 0.66 : 1), // see GraceNote.SCALE
        x_shift: noteProps.shift_right,
        stem_up_x_offset: noteProps.stem_up_x_offset,
        stem_down_x_offset: noteProps.stem_down_x_offset,
        // VexFlowPatch: add option to shift notehead up or down (instead of stem in the variables above)
        stem_up_y_shift: noteProps.stem_up_y_shift,
        stem_down_y_shift: noteProps.stem_down_y_shift,
        line: noteProps.line,
      });
      if (notehead.isLedgerLinedRest) {
        this.hasLedgerLinedRest = true;
      }
      if (this.cue_keys.includes(i) && stemDirection === Stem.UP) {
        // VexFlowPatch: a cue notehead's right edge is at the chord's stem too
        notehead.cue_shift = this.getGlyphWidth() - notehead.getWidth();
      }
      notehead.id = this.stem.id = Vex.Prefix(`${this.getAttribute("id")}-stem${i}`);

      this.note_heads[i] = notehead;
    }
  }

  // Automatically sets the stem direction based on the keys in the note
  autoStem() {
    // Figure out optimal stem direction based on given notes
    this.minLine = this.keyProps[0].line;
    this.maxLine = this.keyProps[this.keyProps.length - 1].line;

    const MIDDLE_LINE = 3;
    const decider = (this.minLine + this.maxLine) / 2;
    const stemDirection = decider < MIDDLE_LINE ? Stem.UP : Stem.DOWN;

    this.setStemDirection(stemDirection);
  }

  // Calculates and stores the properties for each key in the note
  calculateKeyProps() {
    let lastLine = null;
    for (let i = 0; i < this.keys.length; ++i) {
      const key = this.keys[i];

      // All rests use the same position on the line.
      // if (this.glyph.rest) key = this.glyph.position;
      if (this.glyph.rest) this.glyph.position = key;

      const options = { octave_shift: this.octave_shift || 0 };
      const props = Flow.keyProperties(key, this.clef, options);

      if (!props) {
        throw new Vex.RuntimeError('BadArguments', `Invalid key for note properties: ${key}`);
      }

      // Override line placement for default rests
      if (props.key === 'R') {
        if (this.duration === '1' || this.duration === 'w') {
          props.line = 4;
        } else {
          props.line = 3;
        }
      }

      // Calculate displacement of this note
      const line = props.line;
      if (lastLine === null) {
        lastLine = line;
      } else {
        if (Math.abs(lastLine - line) < 1) {
          // half line (0.5) or unison (0.0). see https://github.com/vexflow/vexflow/pull/212
          this.displaced = true;
          props.displaced = true;

          // Have to mark the previous note as
          // displaced as well, for modifier placement
          if (this.keyProps.length > 0) {
            this.keyProps[i - 1].displaced = true;
          }
        }
      }

      lastLine = line;
      this.keyProps.push(props);
    }

    // Sort the notes from lowest line to highest line
    lastLine = -Infinity;
    this.keyProps.forEach(key => {
      if (key.line < lastLine) {
        Vex.W(
          'Unsorted keys in note will be sorted. ' +
          'See https://github.com/0xfe/vexflow/issues/104 for details.'
        );
      }
      lastLine = key.line;
    });
    this.keyProps.sort((a, b) => a.line - b.line);
  }

  // Get the `BoundingBox` for the entire note
  getBoundingBox() {
    if (!this.preFormatted) {
      throw new Vex.RERR('UnformattedNote', "Can't call getBoundingBox on an unformatted note.");
    }

    const { width, modLeftPx, extraLeftPx } = this.getMetrics();
    // VexFlowPatch: without paddingRight (newly added in VexFlowPatch), which is room after the note, not part of it. The box
    //   used to keep the padding and start that much further left, where the box of another voice's note at the same time didn't:
    //   the staff entry, which takes its position from one and its border from the other, moved right by the padding, with its lyrics.
    const w = width - this.paddingRight;
    const x = this.getAbsoluteX() - modLeftPx - extraLeftPx;

    let minY = 0;
    let maxY = 0;
    const halfLineSpacing = this.getStave().getSpacingBetweenLines() / 2;
    const lineSpacing = halfLineSpacing * 2;
    if (this.isRest()) {
      const y = this.ys[0];
      const frac = Flow.durationToFraction(this.duration);
      if (frac.equals(1) || frac.equals(2)) {
        minY = y - halfLineSpacing;
        maxY = y + halfLineSpacing;
      } else {
        minY = y - (this.glyph.line_above * lineSpacing);
        maxY = y + (this.glyph.line_below * lineSpacing);
      }
    } else if (this.glyph.stem) {
      const ys = this.getStemExtents();
      ys.baseY += halfLineSpacing * this.stem_direction;
      minY = Math.min(ys.topY, ys.baseY);
      maxY = Math.max(ys.topY, ys.baseY);
    } else {
      minY = null;
      maxY = null;

      for (let i = 0; i < this.ys.length; ++i) {
        const yy = this.ys[i];
        if (i === 0) {
          minY = yy;
          maxY = yy;
        } else {
          minY = Math.min(yy, minY);
          maxY = Math.max(yy, maxY);
        }
      }
      minY -= halfLineSpacing;
      maxY += halfLineSpacing;
    }

    return new BoundingBox(x, minY, w, maxY - minY);
  }

  // Gets the line number of the top or bottom note in the chord.
  // If `isTopNote` is `true` then get the top note
  getLineNumber(isTopNote) {
    if (!this.keyProps.length) {
      throw new Vex.RERR(
        'NoKeyProps', "Can't get bottom note line, because note is not initialized properly."
      );
    }

    let resultLine = this.keyProps[0].line;

    // No precondition assumed for sortedness of keyProps array
    for (let i = 0; i < this.keyProps.length; i++) {
      const thisLine = this.keyProps[i].line;
      if (isTopNote) {
        if (thisLine > resultLine) resultLine = thisLine;
      } else {
        if (thisLine < resultLine) resultLine = thisLine;
      }
    }

    return resultLine;
  }

  // Determine if current note is a rest
  isRest() { return this.glyph.rest; }

  // Determine if the current note is a chord
  isChord() { return !this.isRest() && this.keys.length > 1; }

  // Determine if the `StaveNote` has a stem
  hasStem() { return this.glyph.stem; }

  hasFlag() {
    return super.hasFlag() && !this.isRest() && this.renderFlag;
  }

  getStemX() {
    if (this.noteType === 'r') {
      return this.getCenterGlyphX();
    } else {
      // We adjust the origin of the stem because we want the stem left-aligned
      // with the notehead if stemmed-down, and right-aligned if stemmed-up
      return super.getStemX() + getStemAdjustment(this);
    }
  }

  // Get the `y` coordinate for text placed on the top/bottom of a
  // note at a desired `text_line`
  getYForTopText(textLine) {
    const extents = this.getStemExtents();
    return Math.min(
      this.stave.getYForTopText(textLine),
      extents.topY - (this.render_options.annotation_spacing * (textLine + 1))
    );
  }
  getYForBottomText(textLine) {
    const extents = this.getStemExtents();
    return Math.max(
      this.stave.getYForTopText(textLine),
      extents.baseY + (this.render_options.annotation_spacing * (textLine))
    );
  }

  // Sets the current note to the provided `stave`. This applies
  // `y` values to the `NoteHeads`.
  setStave(stave) {
    super.setStave(stave);

    const ys = this.note_heads.map(notehead => {
      notehead.setStave(stave);
      return notehead.getY();
    });

    this.setYs(ys);

    if (this.stem) {
      const { y_top, y_bottom } = this.getNoteHeadBounds();
      this.stem.setYBounds(y_top, y_bottom);
    }

    return this;
  }

  // Get the pitches in the note
  getKeys() { return this.keys; }

  // Get the properties for all the keys in the note
  getKeyProps() {
    return this.keyProps;
  }

  // Check if note is shifted to the right
  isDisplaced() {
    return this.displaced;
  }

  // Sets whether shift note to the right. `displaced` is a `boolean`
  setNoteDisplaced(displaced) {
    this.displaced = displaced;
    return this;
  }

  // Get the starting `x` coordinate for a `StaveTie`
  getTieRightX() {
    let tieStartX = this.getAbsoluteX();
    tieStartX += this.getGlyphWidth() + this.x_shift + this.extraRightPx;
    if (this.modifierContext) tieStartX += this.modifierContext.getExtraRightPx();
    return tieStartX;
  }

  // Get the ending `x` coordinate for a `StaveTie`
  getTieLeftX() {
    let tieEndX = this.getAbsoluteX();
    tieEndX += this.x_shift - this.extraLeftPx;
    return tieEndX;
  }

  // Get the stave line on which to place a rest
  getLineForRest() {
    let restLine = this.keyProps[0].line;
    if (this.keyProps.length > 1) {
      const lastLine = this.keyProps[this.keyProps.length - 1].line;
      const top = Math.max(restLine, lastLine);
      const bot = Math.min(restLine, lastLine);
      restLine = Vex.MidLine(top, bot);
    }

    return restLine;
  }

  // Get the default `x` and `y` coordinates for the provided `position`
  // and key `index`
  getModifierStartXY(position, index, options) {
    options = options || {};
    if (!this.preFormatted) {
      throw new Vex.RERR('UnformattedNote', "Can't call GetModifierStartXY on an unformatted note");
    }

    if (this.ys.length === 0) {
      throw new Vex.RERR('NoYValues', 'No Y-Values calculated for this note.');
    }

    const { ABOVE, BELOW, LEFT, RIGHT } = Modifier.Position;
    let x = 0;
    if (position === LEFT) {
      // extra_left_px
      // FIXME: What are these magic numbers?
      x = -1 * 2;
    } else if (position === RIGHT) {
      // extra_right_px
      // FIXME: What is this magical +2?
      x = this.getGlyphWidth() + this.x_shift + 2;

      if (this.stem_direction === Stem.UP && this.hasFlag() &&
        (options.forceFlagRight || isInnerNoteIndex(this, index))) {
        x += this.flag.getMetrics().width;
      }
    } else if (position === BELOW || position === ABOVE) {
      // VexFlowPatch: center on the note head where it's drawn, i.e. also add the x_shift of a note moved aside from
      //   another voice's note (see format()) or of a whole-measure rest (set by OSMD), like for the RIGHT position:
      //   getAbsoluteX() excludes it. Otherwise e.g. the accent of the lower of two voices a second apart was drawn over
      //   the upper voice's note head.
      x = this.getGlyphWidth() / 2 + this.x_shift;
    }

    return {
      x: this.getAbsoluteX() + x,
      y: this.ys[index],
    };
  }

  // Sets the style of the complete StaveNote, including all keys
  // and the stem.
  setStyle(style) {
    super.setStyle(style);
    this.note_heads.forEach(notehead => notehead.setStyle(style));
    if (this.stem){
      this.stem.setStyle(style);
    } 
  }

  setStemStyle(style) {
    if (this.stem){
      const stem = this.getStem();
      stem.setStyle(style);
    }
  }
  getStemStyle() { return this.stem.getStyle(); }

  setLedgerLineStyle(style) { this.ledgerLineStyle = style; }
  getLedgerLineStyle() { return this.ledgerLineStyle; }

  setFlagStyle(style) { this.flagStyle = style; }
  getFlagStyle() { return this.flagStyle; }

  // Sets the notehead at `index` to the provided coloring `style`.
  //
  // `style` is an `object` with the following properties: `shadowColor`,
  // `shadowBlur`, `fillStyle`, `strokeStyle`
  setKeyStyle(index, style) {
    this.note_heads[index].setStyle(style);
    return this;
  }

  setKeyLine(index, line) {
    this.keyProps[index].line = line;
    this.reset();
    return this;
  }

  getKeyLine(index) {
    return this.keyProps[index].line;
  }

  // Add self to modifier context. `mContext` is the `ModifierContext`
  // to be added to.
  addToModifierContext(mContext) {
    this.setModifierContext(mContext);
    for (let i = 0; i < this.modifiers.length; ++i) {
      this.modifierContext.addModifier(this.modifiers[i]);
    }
    this.modifierContext.addModifier(this);
    this.setPreFormatted(false);
    return this;
  }

  // Generic function to add modifiers to a note
  //
  // Parameters:
  // * `index`: The index of the key that we're modifying
  // * `modifier`: The modifier to add
  addModifier(index, modifier) {
    modifier.setNote(this);
    modifier.setIndex(index);
    if (this.cue_keys.includes(index) && modifier.getCategory() === 'accidentals') {
      modifier.setCueSize(); // VexFlowPatch: as small as a grace note's
    }
    this.modifiers.push(modifier);
    this.setPreFormatted(false);
    return this;
  }

  // Helper function to add an accidental to a key
  addAccidental(index, accidental) {
    return this.addModifier(index, accidental);
  }

  // Helper function to add an articulation to a key
  addArticulation(index, articulation) {
    return this.addModifier(index, articulation);
  }

  // Helper function to add an annotation to a key
  addAnnotation(index, annotation) {
    return this.addModifier(index, annotation);
  }

  // Helper function to add a dot on a specific key
  addDot(index) {
    const dot = new Dot();
    dot.setDotShiftY(this.glyph.dot_shiftY);
    this.addDotsCount++;
    return this.addModifier(index, dot);
  }

  // Convenience method to add dot to all keys in note
  addDotToAll() {
    for (let i = 0; i < this.keys.length; ++i) {
      this.addDot(i);
    }
    return this;
  }

  // Get all accidentals in the `ModifierContext`
  getAccidentals() {
    return this.modifierContext.getModifiers('accidentals');
  }

  // Get all dots in the `ModifierContext`
  getDots() {
    return this.modifierContext.getModifiers('dots');
  }

  // Get the width of the note if it is displaced. Used for `Voice`
  // formatting
  getVoiceShiftWidth() {
    // TODO: may need to accomodate for dot here.
    return this.getGlyphWidth() * (this.displaced ? 2 : 1);
  }

  // Calculates and sets the extra pixels to the left or right
  // if the note is displaced.
  calcExtraPx() {
    this.setExtraLeftPx(
      this.displaced && this.stem_direction === Stem.DOWN
        ? this.getGlyphWidth()
        : 0
    );

    // For upstems with flags, the extra space is unnecessary, since it's taken
    // up by the flag.
    this.setExtraRightPx(
      !this.hasFlag() && this.displaced && this.stem_direction === Stem.UP
        ? this.getGlyphWidth()
        : 0
    );
  }

  // Pre-render formatting
  preFormat() {
    if (this.preFormatted) return;
    if (this.modifierContext) this.modifierContext.preFormat();

    // VexFlowPatch: add optional padding to the right (e.g. for large lyrics), default 0.
    let width = this.getGlyphWidth() + this.extraLeftPx + this.extraRightPx + this.paddingRight;

    // For upward flagged notes, the width of the flag needs to be added
    if (this.renderFlag && this.glyph.flag && this.beam === null && this.stem_direction === Stem.UP) {
      width += this.getGlyphWidth();
    }

    this.setWidth(width);
    this.setPreFormatted(true);
  }

  /**
   * @typedef {Object} noteHeadBounds
   * @property {number} y_top the highest notehead bound
   * @property {number} y_bottom the lowest notehead bound
   * @property {number|Null} displaced_x the starting x for displaced noteheads
   * @property {number|Null} non_displaced_x the starting x for non-displaced noteheads
   * @property {number} highest_line the highest notehead line in traditional music line
   *  numbering (bottom line = 1, top line = 5)
   * @property {number} lowest_line the lowest notehead line
   * @property {number|false} highest_displaced_line the highest staff line number
   *   for a displaced notehead
   * @property {number|false} lowest_displaced_line
   * @property {number} highest_non_displaced_line
   * @property {number} lowest_non_displaced_line
   */

  /**
   * Get the staff line and y value for the highest & lowest noteheads
   * @returns {noteHeadBounds}
   */
  getNoteHeadBounds() {
    // Top and bottom Y values for stem.
    let yTop = null;
    let yBottom = null;
    let nonDisplacedX = null;
    let displacedX = null;

    let highestLine = this.stave.getNumLines();
    let lowestLine = 1;
    let highestDisplacedLine = false;
    let lowestDisplacedLine = false;
    let highestNonDisplacedLine = highestLine;
    let lowestNonDisplacedLine = lowestLine;

    this.note_heads.forEach(notehead => {
      const line = notehead.getLine();
      const y = notehead.getY();

      if (yTop === null || y < yTop) {
        yTop = y;
      }

      if (yBottom === null || y > yBottom) {
        yBottom = y;
      }

      if (displacedX === null && notehead.isDisplaced()) {
        displacedX = notehead.getAbsoluteX() - notehead.cue_shift;
      }

      if (nonDisplacedX === null && !notehead.isDisplaced()) {
        nonDisplacedX = notehead.getAbsoluteX() - notehead.cue_shift;
      }

      highestLine = line > highestLine ? line : highestLine;
      lowestLine = line < lowestLine ? line : lowestLine;

      if (notehead.isDisplaced()) {
        highestDisplacedLine = (highestDisplacedLine === false) ?
          line : Math.max(line, highestDisplacedLine);
        lowestDisplacedLine = (lowestDisplacedLine === false) ?
          line : Math.min(line, lowestDisplacedLine);
      } else {
        highestNonDisplacedLine = Math.max(line, highestNonDisplacedLine);
        lowestNonDisplacedLine = Math.min(line, lowestNonDisplacedLine);
      }
    }, this);

    return {
      y_top: yTop,
      y_bottom: yBottom,
      displaced_x: displacedX,
      non_displaced_x: nonDisplacedX,
      highest_line: highestLine,
      lowest_line: lowestLine,
      highest_displaced_line: highestDisplacedLine,
      lowest_displaced_line: lowestDisplacedLine,
      highest_non_displaced_line: highestNonDisplacedLine,
      lowest_non_displaced_line: lowestNonDisplacedLine,
    };
  }

  // Get the starting `x` coordinate for the noteheads
  getNoteHeadBeginX() {
    return this.getAbsoluteX() + this.x_shift;
  }

  // Get the ending `x` coordinate for the noteheads
  getNoteHeadEndX() {
    const xBegin = this.getNoteHeadBeginX();
    return xBegin + this.getGlyphWidth();
  }

  // Draw the ledger lines between the stave and the highest/lowest keys
  drawLedgerLines() {
    const {
      stave, glyph,
      render_options: { stroke_px },
      context: ctx,
    } = this;

    const width = glyph.getWidth() + (stroke_px * 2);
    const doubleWidth = 2 * (glyph.getWidth() + stroke_px) - (Stem.WIDTH / 2);

    if (this.isRest()) return;
    if (!ctx) {
      throw new Vex.RERR('NoCanvasContext', "Can't draw without a canvas context.");
    }

    const {
      highest_line,
      lowest_line,
      highest_displaced_line,
      highest_non_displaced_line,
      lowest_displaced_line,
      lowest_non_displaced_line,
      displaced_x,
      non_displaced_x,
    } = this.getNoteHeadBounds();

    const min_x = Math.min(displaced_x, non_displaced_x);

    const drawLedgerLine = (y, normal, displaced) => {
      let x;
      if (displaced && normal) x = min_x - stroke_px;
      else if (normal) x = non_displaced_x - stroke_px;
      else x = displaced_x - stroke_px;
      const ledgerWidth = (normal && displaced) ? doubleWidth : width;

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + ledgerWidth, y);
      ctx.stroke();
    };

    const style = { ...stave.getStyle() || {}, ...this.getLedgerLineStyle() || {} };
    this.applyStyle(ctx, style);

    // VexFlowPatch: add group for ledger lines
    const ledgerLinesDrawn = highest_line >= 6 || lowest_line <= 0;
    if (ledgerLinesDrawn) {
      ctx.openGroup('ledgers', this.getAttribute('id') + "ledgers");
    }
    // Draw ledger lines below the staff:
    for (let line = 6; line <= highest_line; ++line) {
      const normal = (non_displaced_x !== null) && (line <= highest_non_displaced_line);
      const displaced = (displaced_x !== null) && (line <= highest_displaced_line);
      drawLedgerLine(stave.getYForNote(line), normal, displaced);
    }

    // Draw ledger lines above the staff:
    for (let line = 0; line >= lowest_line; --line) {
      const normal = (non_displaced_x !== null) && (line >= lowest_non_displaced_line);
      const displaced = (displaced_x !== null) && (line >= lowest_displaced_line);
      drawLedgerLine(stave.getYForNote(line), normal, displaced);
    }
    if (ledgerLinesDrawn) {
      ctx.closeGroup();
    }

    this.restoreStyle(ctx, style);
  }

  // Draw all key modifiers
  drawModifiers() {
    if (!this.context) {
      throw new Vex.RERR('NoCanvasContext', "Can't draw without a canvas context.");
    }

    const ctx = this.context;
    ctx.openGroup('modifiers', null, { omitIfEmpty: true }); // VexFlowPatch: omitIfEmpty, see SVGContext.openGroup()
    for (let i = 0; i < this.modifiers.length; i++) {
      const modifier = this.modifiers[i];
      const notehead = this.note_heads[modifier.getIndex()];
      const noteheadStyle = notehead.getStyle();
      notehead.applyStyle(ctx, noteheadStyle);
      modifier.setContext(ctx);
      modifier.drawWithStyle();
      notehead.restoreStyle(ctx, noteheadStyle);
    }
    ctx.closeGroup();
  }

  // Draw the flag for the note
  drawFlag() {
    const { stem, beam, context: ctx } = this;

    if (!ctx) {
      throw new Vex.RERR('NoCanvasContext', "Can't draw without a canvas context.");
    }

    const shouldRenderFlag = beam === null && this.renderFlag;
    const glyph = this.getGlyph();

    if (glyph.flag && shouldRenderFlag) {
      const { y_top, y_bottom } = this.getNoteHeadBounds();
      const noteStemHeight = stem.getHeight();
      const flagX = this.getStemX();
      // FIXME: What's with the magic +/- 2
      const flagY = this.getStemDirection() === Stem.DOWN
        // Down stems have flags on the left
        ? y_top - noteStemHeight + 2
        // Up stems have flags on the eft.
        : y_bottom - noteStemHeight - 2;

      // Draw the Flag
      ctx.openGroup('flag', null, { pointerBBox: true, mergeIntoChild: true }); // VexFlowPatch: mergeIntoChild, see SVGContext.openGroup()
      this.applyStyle(ctx, this.getFlagStyle() || false);
      this.flag.render(ctx, flagX, flagY);
      this.restoreStyle(ctx, this.getFlagStyle() || false);
      ctx.closeGroup();
    }
  }

  // Draw the NoteHeads
  drawNoteHeads() {
    this.note_heads.forEach(notehead => {
      this.context.openGroup('notehead', null, { pointerBBox: true, mergeIntoChild: true }); // VexFlowPatch: mergeIntoChild
      notehead.setContext(this.context).draw();
      this.context.closeGroup();
    });
  }

  drawStem(stemStruct) {
    // GCR TODO: I can't find any context in which this is called with the stemStruct
    // argument in the codebase or tests. Nor can I find a case where super.drawStem
    // is called at all. Perhaps these should be removed?
    if (!this.context) {
      throw new Vex.RERR('NoCanvasContext', "Can't draw without a canvas context.");
    }

    if (stemStruct) {
      this.setStem(new Stem(stemStruct));
    }
    // seems to not get called here, see this.stem.id above
    this.stem.id = Vex.Prefix(`${this.getAttribute("id")}-stem`);

    if (this.stem) {
      this.context.openGroup('stem', null, { pointerBBox: true, mergeIntoChild: true }); // VexFlowPatch: mergeIntoChild
      this.stem.setContext(this.context).draw();
      this.context.closeGroup();
    }
  }

  // Draws all the `StaveNote` parts. This is the main drawing method.
  draw() {
    if (!this.context) {
      throw new Vex.RERR('NoCanvasContext', "Can't draw without a canvas context.");
    }
    if (!this.stave) {
      throw new Vex.RERR('NoStave', "Can't draw without a stave.");
    }
    if (this.ys.length === 0) {
      throw new Vex.RERR('NoYValues', "Can't draw note without Y values.");
    }

    const xBegin = this.getNoteHeadBeginX();
    const shouldRenderStem = this.hasStem() && !this.beam;

    // Format note head x positions
    this.note_heads.forEach(notehead => notehead.setX(xBegin));

    if(this.stem) {
      // Format stem x positions
      const stemX = this.getStemX();
      this.stem.setNoteHeadXBounds(stemX, stemX);
    }

    L('Rendering ', this.isChord() ? 'chord :' : 'note :', this.keys);

    // Draw each part of the note
    this.drawLedgerLines();

    // Apply the overall style -- may be contradicted by local settings:
    this.applyStyle();
    this.setAttribute('el', this.context.openGroup('stavenote', this.getAttribute('id')));
    this.context.openGroup('note', null, { pointerBBox: true });
    if (shouldRenderStem) this.drawStem();
    this.drawNoteHeads();
    this.drawFlag();
    this.context.closeGroup();
    this.drawModifiers();
    this.context.closeGroup();
    this.restoreStyle();
    this.setRendered();
  }
}
