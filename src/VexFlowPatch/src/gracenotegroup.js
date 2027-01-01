// [VexFlow](http://vexflow.com) - Copyright (c) Mohit Muthanna 2010.
//
// ## Description
//
// This file implements `GraceNoteGroup` which is used to format and
// render grace notes.

import { Vex } from './vex';
import { Flow } from './tables';
import { Modifier } from './modifier';
import { Formatter } from './formatter';
import { Voice } from './voice';
import { Beam } from './beam';
import { StaveTie } from './stavetie';
import { TabTie } from './tabtie';
import { StaveNote } from './stavenote';
import { BoundingBox } from './boundingbox';

// To enable logging for this class. Set `Vex.Flow.GraceNoteGroup.DEBUG` to `true`.
function L(...args) { if (GraceNoteGroup.DEBUG) Vex.L('Vex.Flow.GraceNoteGroup', args); }

export class GraceNoteGroup extends Modifier {
  static get CATEGORY() { return 'gracenotegroups'; }

  // Arrange groups inside a `ModifierContext`
  static format(gracenote_groups, state) {
    const group_spacing_stave = 0; // overwritten later in `spacing` (vexflowpatch)
    const group_spacing_tab = 0;
    // vexflow calls these spacing, though they seem more like margins to be precise. -> EngravingRules.GraceNoteGroupXMargin

    if (!gracenote_groups || gracenote_groups.length === 0) return false;

    const group_list = [];
    let prev_note = null;
    let shiftL = 0;

    for (let i = 0; i < gracenote_groups.length; ++i) {
      const gracenote_group = gracenote_groups[i];
      const note = gracenote_group.getNote();
      const is_stavenote = (note.getCategory() === StaveNote.CATEGORY);
      let spacing = (is_stavenote ? group_spacing_stave : group_spacing_tab);
      // vexflowpatch: allow spacing to be set externally (e.g. to 0)
      if (is_stavenote && gracenote_group.spacing !== null && gracenote_group.spacing !== undefined) {
        spacing = gracenote_group.spacing;
      }

      if (is_stavenote && note !== prev_note) {
        // Iterate through all notes to get the displaced pixels
        for (let n = 0; n < note.keys.length; ++n) {
          const props_tmp = note.getKeyProps()[n];
          shiftL = (props_tmp.displaced ? note.getExtraLeftPx() : shiftL);
        }
        prev_note = note;
      }

      group_list.push({ shift: shiftL, gracenote_group, spacing });
    }

    // If first note left shift in case it is displaced
    let group_shift = group_list[0].shift;
    let formatWidth;
    for (let i = 0; i < group_list.length; ++i) {
      const gracenote_group = group_list[i].gracenote_group;
      gracenote_group.preFormat();
      formatWidth = gracenote_group.getWidth() + group_list[i].spacing;
      group_shift = Math.max(formatWidth, group_shift);
    }

    for (let i = 0; i < group_list.length; ++i) {
      const gracenote_group = group_list[i].gracenote_group;
      formatWidth = gracenote_group.getWidth() + group_list[i].spacing;
      gracenote_group.setSpacingFromNextModifier(group_shift - Math.min(formatWidth, group_shift));
    }

    state.left_shift += group_shift;
    return true;
  }

  // ## Prototype Methods
  //
  // `GraceNoteGroup` inherits from `Modifier` and is placed inside a
  // `ModifierContext`.
  constructor(grace_notes, show_slur) {
    super();
    this.setAttribute('type', 'GraceNoteGroup');

    this.note = null;
    this.index = null;
    this.position = Modifier.Position.LEFT;
    this.grace_notes = grace_notes;
    this.width = 0;

    this.preFormatted = false;

    this.show_slur = show_slur;
    this.slur = null;
    // vexflowpatch: direction of the slur to the main note, set externally from the XML placement
    //   (otherwise the slur follows the stem direction of the first grace note)
    this.slur_direction = undefined;
    // vexflowpatch: the index of the grace note the slur to the main note starts at, set externally from the XML. The arc
    //   always started at the first one, over a long run too of which only the last note is slurred to the main note
    //   (Vieuxtemps, Élégie Op.30, viola part m49: the 27th grace note, F5, to G5). As osmd-dart slurNote.
    this.slur_grace_index = 0;
    // vexflowpatch: the index of the main note's key the slur ends on, set externally from the XML where it is another note
    //   of a chord than the first one; undefined otherwise. See innerEndKey(). As osmd-dart slurEndKey.
    this.slur_end_key = undefined;
    // vexflowpatch: a second slur to the main note on the other side, set externally from the XML: the index of its grace
    //   note and its direction (as slur_direction), e.g. { grace_index: 0, direction: VF.StaveNote.STEM_DOWN }.
    //   Drawn as second_slur, see drawSecondSlur().
    this.second_slur_options = undefined;
    this.second_slur = null;
    // vexflowpatch: how much farther (px) the arc's control points moved out past the main note's accidental in the
    //   last draw() (GraceArc.curveLift); 0 when the arc kept its shape. For tests.
    this.arcLift = 0;
    // vexflowpatch: whether the arc's end at the main note was pulled onto the notehead (GraceNoteGroup.arcRunsIntoHead)
    //   in the last draw(). For tests.
    this.arcEndPulled = false;

    this.formatter = new Formatter();
    this.voice = new Voice({
      num_beats: 4,
      beat_value: 4,
      resolution: Flow.RESOLUTION,
    }).setStrict(false);

    this.render_options = {
      slur_y_shift: 0,
    };

    this.beams = [];

    this.voice.addTickables(this.grace_notes);

    return this;
  }

  getCategory() { return GraceNoteGroup.CATEGORY; }

  preFormat() {
    if (this.preFormatted) return;

    this.formatter.joinVoices([this.voice]).format([this.voice], 0);
    this.setWidth(this.formatter.getMinTotalWidth());
    this.preFormatted = true;
  }

  beamNotes(grace_notes) {
    grace_notes = grace_notes || this.grace_notes;
    if (grace_notes.length > 1) {
      const beam = new Beam(grace_notes);

      beam.render_options.beam_width = 3;
      beam.render_options.partial_beam_length = 4;

      this.beams.push(beam);
    }

    return this;
  }

  setNote(note) {
    this.note = note;
  }
  setWidth(width) {
    this.width = width;
  }
  getWidth() {
    return this.width;
  }
  getGraceNotes() {
    return this.grace_notes;
  }
  /** vexflowpatch: the grace note the slur to the main note starts at (slur_grace_index). */
  getSlurNote() {
    return this.grace_notes[this.slur_grace_index] || this.grace_notes[0];
  }
  /**
   * vexflowpatch: the index of the note's key whose head is outermost on `direction`'s side (1 below, -1 above): the
   * bottom head below, the top head above. Same as osmd-dart VexFlowGraceNoteGroup.outerKeyIndex.
   */
  static outerKeyIndex(note, direction) {
    const ys = note.getYs();
    let index = 0;
    for (let i = 1; i < ys.length; i++) {
      if (direction * (ys[i] - ys[index]) > 0) index = i;
    }
    return index;
  }

  /**
   * vexflowpatch: the main note's key the arc on `direction`'s side (1 below, -1 above) runs to where the XML names an
   * inner one, undefined where the arc runs to the outer head. An arc below from a grace note over a chord to the chord's
   * top note is printed as a short arc to that head's left; to the bottom head it ran down along the whole chord (Carroll,
   * I'm Always Chasing Rainbows, chorus: E5 to the D5 of G4 B4 D5). Only where the grace note lies on the other side of
   * that head, or level with it: from elsewhere the arc would cross the chord. As osmd-dart
   * VexFlowGraceNoteGroup._innerEndKey.
   */
  innerEndKey(note, slur_note, direction) {
    const key = this.slur_end_key;
    const ys = note.getYs();
    if (key === undefined || ys[key] === undefined || key === GraceNoteGroup.outerKeyIndex(note, direction)) return undefined;
    const grace_y = slur_note.getYs()[GraceNoteGroup.outerKeyIndex(slur_note, direction)];
    return direction * (grace_y - ys[key]) <= 0 ? key : undefined;
  }

  /**
   * vexflowpatch: the ink boxes (BoundingBox, px) of the note's accidentals on key `index`, where Accidental.draw() puts
   * them: each glyph's outline box at the modifier start (the right end) plus the shifts, a cautionary accidental's
   * parentheses included. With `split`, a flat is two boxes, its stem and its lower bowl: an arc between the ends of one box
   * around both would pass far over the bowl. Same as osmd-dart VexFlowGraceNoteGroup.accidentalInk.
   */
  static accidentalInk(note, index, split = false) {
    const inks = [];
    for (const accidental of note.getModifiers()) {
      if (accidental.getCategory() !== 'accidentals' || accidental.index !== index) continue;
      const start = note.getModifierStartXY(accidental.position, index);
      let x = start.x + accidental.x_shift;
      const y = start.y + accidental.y_shift;
      const add = (glyph, glyph_x) => {
        const box = glyph.bbox;
        inks.push(new BoundingBox(glyph_x + glyph.originShift.x + box.getX(), y + glyph.originShift.y + box.getY(),
          box.getW(), box.getH()));
      };
      if (!accidental.cautionary) {
        add(accidental.glyph, x);
        if (split && accidental.type === 'b') {
          const box = inks.pop();
          const stem_w = box.getW() * GraceNoteGroup.FLAT_STEM_WIDTH;
          const bowl_y = y - (y - box.getY()) * GraceNoteGroup.FLAT_BOWL_HEIGHT;
          inks.push(new BoundingBox(box.getX(), box.getY(), stem_w, box.getH()));
          inks.push(new BoundingBox(box.getX() + stem_w, bowl_y, box.getW() - stem_w, box.getY() + box.getH() - bowl_y));
        }
      } else {
        // as Accidental.draw()
        add(accidental.parenRight, x);
        x -= accidental.parenRight.getMetrics().width + accidental.render_options.parenRightPadding +
          accidental.accidental.parenRightPaddingAdjustment;
        add(accidental.glyph, x);
        x -= accidental.glyph.getMetrics().width + accidental.render_options.parenLeftPadding;
        add(accidental.parenLeft, x);
      }
    }
    return inks;
  }

  /**
   * vexflowpatch: how far (px) both control points of the arc from (first_x, first_y) to (last_x, last_y) (its ends,
   * y shift included) on `direction`'s side (1 below, -1 above) must move out beyond `inner_cp` for the inner edge to
   * pass every ink box's end on that side by GraceNoteGroup.ACCIDENTAL_CLEARANCE where the box lies between the ends;
   * 0 when the arc clears them or would need more than 2 x `max_lift` spaces. The control points lie halfway
   * between the ends, so x runs linearly with t and the inner edge lies 2·t·(1−t)·cp off the line between the ends.
   * Same as osmd-dart VexFlowGraceNoteGroup.arcLiftOverAccidentals.
   */
  static arcLiftOverAccidentals(first_x, first_y, last_x, last_y, direction, inner_cp, inks, spacing,
    max_lift = GraceNoteGroup.MAX_ACCIDENTAL_LIFT) {
    if (inks.length === 0 || last_x === first_x) return 0;
    let need = 0;
    for (const ink of inks) {
      const end = direction > 0 ? ink.getY() + ink.getH() : ink.getY();
      for (let i = 0; i <= 16; i++) {
        const x = ink.getX() + ink.getW() * i / 16;
        const t = (x - first_x) / (last_x - first_x);
        if (t <= 0 || t >= 1) continue;
        const line = first_y + (last_y - first_y) * t;
        const cp = (direction * (end - line) + GraceNoteGroup.ACCIDENTAL_CLEARANCE * spacing) / (2 * t * (1 - t));
        if (cp - inner_cp > need) need = cp - inner_cp;
      }
    }
    return need > 2 * max_lift * spacing ? 0 : need;
  }

  /**
   * vexflowpatch: whether the arc from (first_x, first_y) at the main note to (last_x, last_y) (its ends, y shift
   * included), its inner control point `inner_cp` out on `direction`'s side (1 below, -1 above), comes nearer than
   * GraceNoteGroup.ACCIDENTAL_CLEARANCE to the main note's notehead `head` before its end. VexFlow ends the arc after the
   * notehead: an arc coming up (down) steeply into the note ran over the notehead's corner (Tchaikovsky, Violin Concerto
   * Op.35 I m211 cadenza, the grace chord F4 D5 to F5 natural D6 and the grace G#4 to G#5 E6, through the tops of D6
   * and E6). Such an arc ends on the notehead at GraceNoteGroup.PULLED_END_AT instead, at the same height: moved out to
   * pass the notehead, its end ran into the tenuto over it (12-04 decision). The control points lie halfway between the
   * ends: the inner edge lies 2·t·(1−t)·cp off the line between them. Same as osmd-dart
   * VexFlowGraceNoteGroup.arcRunsIntoHead.
   */
  static arcRunsIntoHead(first_x, first_y, last_x, last_y, direction, inner_cp, head, spacing,
    clearance = GraceNoteGroup.ACCIDENTAL_CLEARANCE) {
    if (last_x === first_x) return false;
    const far = direction > 0 ? head.getY() + head.getH() : head.getY();
    for (let i = 0; i <= 16; i++) {
      const x = head.getX() + head.getW() * i / 16;
      const t = (x - first_x) / (last_x - first_x);
      if (t <= 0 || t >= 1) continue;
      const edge = first_y + (last_y - first_y) * t + direction * 2 * t * (1 - t) * inner_cp;
      if (direction * (edge - far) < clearance * spacing) return true;
    }
    return false;
  }

  /**
   * vexflowpatch: VexFlow formats a clef (or key) before the note, a NoteSubGroup, left of the grace notes, but draws both from
   * the leftmost modifier position: they overlapped (Elgar, Romance Op. 62, bassoon m1: the G clef and the cue's grace A3).
   * The grace notes start after its room; a clef that follows them (after_grace_notes) is moved itself, see OSMD
   * VexFlowMeasure.drawClefAfterGraceNotes(). Same as osmd-dart VexFlowGraceNoteGroup.instructionRoom.
   */
  static instructionRoom(note) {
    const groups = (note.modifierContext && note.modifierContext.getModifiers('notesubgroup')) || [];
    return groups.reduce((room, group) => (group.after_grace_notes ? room : room + group.getWidth()), 0);
  }

  // vexflowpatch: see instructionRoom()
  alignSubNotesWithNote(subNotes, note) {
    const spacing = this.getSpacingFromNextModifier();
    this.setSpacingFromNextModifier(spacing +
      (this.position === Modifier.Position.LEFT ? GraceNoteGroup.instructionRoom(note) : 0));
    // (left of the modifiers of the note's own staff: Modifier.alignSubNotesWithNote() takes the widest of the whole tick
    //   context, and an arpeggio, grace notes or accidentals of another staff drew these that much further left, at the note
    //   before: Mozart, Violin Concerto K. 216 I, piano m49, m101, m167, m228. Same as osmd-dart.)
    const tickContext = note.getTickContext();
    const others = tickContext.getExtraPx();
    const own = tickContext.getTickables().filter(tickable => tickable === note ||
      (note.modifierContext && tickable.modifierContext === note.modifierContext));
    const ownExtraLeft = Math.max(...own.map(tickable => tickable.extraLeftPx || 0));
    const ownLeft = note.modifierContext ? note.modifierContext.state.left_shift : 0;
    this.setSpacingFromNextModifier(this.getSpacingFromNextModifier() +
      (this.position === Modifier.Position.LEFT ? others.left + others.extraLeft - ownLeft - ownExtraLeft : 0));
    super.alignSubNotesWithNote(subNotes, note);
    this.setSpacingFromNextModifier(spacing);
  }

  draw() {
    this.checkContext();

    const note = this.getNote();

    L('Drawing grace note group for:', note);

    if (!(note && (this.index !== null))) {
      throw new Vex.RuntimeError('NoAttachedNote',
        "Can't draw grace note without a parent note and parent note index.");
    }

    this.setRendered();
    this.alignSubNotesWithNote(this.getGraceNotes(), note); // Modifier function

    // Draw notes
    this.grace_notes.forEach(graceNote => {
      graceNote.setContext(this.context).draw();
    });

    // Draw beam
    this.beams.forEach(beam => {
      beam.setContext(this.context).draw();
    });

    if (this.show_slur) {
      // Create and draw slur
      const is_stavenote = (this.getNote().getCategory() === StaveNote.CATEGORY);
      const TieClass = (is_stavenote ? StaveTie : TabTie);

      // vexflowpatch: the arc ends at the outer head on its side of a chord, the grace note's and the main note's: the
      //   top one for an arc above (VexFlow took the first key, the bottom one, and an arc above ran from the bottom
      //   heads up through the chords and the main note's accidental: Tchaikovsky, Violin Concerto Op.35 I m211
      //   cadenza, the grace chord F4 D5 slurred above to F5 D6 with the natural on F5)
      const slur_note = this.getSlurNote();
      const direction = this.slur_direction || slur_note.getStemDirection();
      const tie_notes = {
        last_note: slur_note,
        first_note: note,
        first_indices: [is_stavenote ? GraceNoteGroup.outerKeyIndex(note, direction) : 0],
        last_indices: [is_stavenote ? GraceNoteGroup.outerKeyIndex(slur_note, direction) : 0],
      };
      // vexflowpatch: the arc arches out past the main note's accidentals, of each key of a chord (GraceArc)
      this.slur = is_stavenote
        ? new GraceArc(tie_notes, this, note.keys.flatMap((key, index) => GraceNoteGroup.accidentalInk(note, index)),
        this.stemEndInks(direction),
        note.keys.flatMap((key, index) => GraceNoteGroup.accidentalInk(note, index, true)))
        : new TieClass(tie_notes);
      if (is_stavenote && this.arcFromStemEnd(direction)) {
        this.slur.grace_end = {
          x: slur_note.getStemX(),
          y: slur_note.getStemExtents().topY + direction * GraceNoteGroup.STEM_END_GAP -
            direction * this.render_options.slur_y_shift,
        };
        this.slur.end_on_head = true; // not past it, where another slur starts from the main note
      } else if (is_stavenote && GraceNoteGroup.dotsBeyondStem(note, direction)) {
        this.slur.end_on_head = true;
      }
      if (is_stavenote) this.slur.inner_end_key = this.innerEndKey(note, slur_note, direction);

      if (this.slur_direction) {
        this.slur.setDirection(this.slur_direction); // vexflowpatch
      }
      this.slur.render_options.cp2 = 12;
      this.slur.render_options.y_shift = (is_stavenote ? 7 : 5) + this.render_options.slur_y_shift;
      this.slur.setContext(this.context).draw();
      if (is_stavenote && this.second_slur_options) {
        this.drawSecondSlur(note);
      }
    }
  }

  /**
   * vexflowpatch: whether the arc on `direction`'s side (1 below, -1 above) starts at the end of its grace note's stem:
   * where the stems of beamed grace notes stand on that side, as printed. From the notehead it ran through their stems and
   * beams (Brahms, Viola Sonata Op.120 No.2 I, viola part m18 and m63: two sixteenths, stems up, slurred above to the main
   * note). Only where the main note's stem stands on the other side: with every stem on the arc's side the arc keeps running
   * between the heads (Goltermann, Cello Concerto No. 3 III m187, 10-28 decision R1). Same as osmd-dart
   * VexFlowGraceNoteGroup._arcFromStemEnd.
   */
  arcFromStemEnd(direction) {
    const note = this.getNote();
    return this.grace_notes.length > 1 &&
      !(note.hasStem() && note.getStemDirection() === -direction) &&
      this.grace_notes.every(n => n.beam && n.hasStem() && n.getStemDirection() === -direction);
  }

  /**
   * vexflowpatch: whether the main `note` is dotted and its stem stands on the arc's side: VexFlow ends the arc after the
   * note's dots, so it ran through the stem to the dot. It ends on the notehead, as printed (Bach, Violin Partita No. 3,
   * Menuet I m12). Same as osmd-dart VexFlowGraceNoteGroup._dotsBeyondStem.
   */
  static dotsBeyondStem(note, direction) {
    return note.hasStem() && note.getStemDirection() === -direction &&
      note.getModifiers().some(modifier => modifier.getCategory() === 'dots');
  }

  /** vexflowpatch: the ends of the stems after the slur's grace note, for an arc from its stem end (arcFromStemEnd()). */
  stemEndInks(direction) {
    return !this.arcFromStemEnd(direction) ? [] : this.grace_notes.slice(this.slur_grace_index + 1).map(n =>
      new BoundingBox(n.getStemX() - 1, n.getStemExtents().topY, 1, 0));
  }

  /**
   * vexflowpatch: draws the arc of a second slur to the main note, on the other side than the first one's (Kern, Can't Help
   * Lovin' Dat Man m62: each grace B♭1 has an arc below to B♭1 and one above to B♭2 of the octave; the group drew the
   * first slur's arc only). Where the grace note's stem stands on that side, the arc starts at the stem's end, as printed:
   * from the notehead it would run through the stem and the flag. Where the main note's stem does, the arc ends on the
   * notehead (GraceNoteGroup.PULLED_END_AT) instead of after it, at the stem. Same as osmd-dart
   * VexFlowGraceNoteGroup._drawSecondSlur.
   */
  drawSecondSlur(note) {
    const { grace_index, direction } = this.second_slur_options;
    const grace_note = this.grace_notes[grace_index];
    const stemOnSide = (n) => n.hasStem() && n.getStemDirection() === -direction;
    this.second_slur = new GraceArc({
      last_note: grace_note,
      first_note: note,
      first_indices: [GraceNoteGroup.outerKeyIndex(note, direction)],
      last_indices: [GraceNoteGroup.outerKeyIndex(grace_note, direction)],
    }, {}, note.keys.flatMap((key, index) => GraceNoteGroup.accidentalInk(note, index)));
    this.second_slur.setDirection(direction);
    this.second_slur.setStartNoteId(grace_note.getAttribute('id'));
    this.second_slur.end_on_head = stemOnSide(note);
    if (stemOnSide(grace_note)) {
      this.second_slur.grace_end = {
        x: grace_note.getStemX(),
        y: grace_note.getStemExtents().topY + direction * GraceNoteGroup.STEM_END_GAP,
      };
    }
    this.second_slur.render_options.y_shift = 7 + this.render_options.slur_y_shift;
    this.second_slur.setContext(this.context).draw();
  }
}

/**
 * vexflowpatch: space (staff spaces) between the main note's accidental and the arc's inner edge (the edge toward the
 * accidental); the outer edge is 0.17 to 0.2 spaces (the arc's thickness there) farther out. 0.2 is the space a
 * GraphicalSlur keeps from another voice's slur (betweenVoicesClearance), the closest slurs come to other ink; the 0.3
 * a slur keeps from an ornament or an articulation raises a short grace arc more than the contact needs.
 */
GraceNoteGroup.ACCIDENTAL_CLEARANCE = 0.2;
/**
 * vexflowpatch: the most (staff spaces) the arc's bulge grows to pass an accidental. A quadratic curve bulges by half
 * its control point offset: both control points move out by at most twice this. An arc that would need more keeps
 * VexFlow's shape: raised to a cap, a short arc stood high over its notes and pushed the text over it away (Sibelius,
 * Violin Concerto III m241, the B♮5's arc and the arco 2.8 spaces up, 10-28; it needs more than 1.5). The arcs it was
 * made for need 0.7 and 0.93 (Sibelius m93, Goltermann m187), and a steep arc above to a chord's top note 0.99 here and
 * 1.24 in osmd-dart (Tchaikovsky, Violin Concerto Op.35 I m211 cadenza, the grace G♯4 to G♯5 E6, over the sharp of
 * G♯5; 12-04). As in osmd-dart.
 */
GraceNoteGroup.MAX_ACCIDENTAL_LIFT = 1.3;
/**
 * vexflowpatch: as MAX_ACCIDENTAL_LIFT, over the ends of the grace notes' stems, for an arc that starts at a stem's end
 * (arcFromStemEnd): their beam stands on the arc's side, and an arc that kept its shape ran through it. A run up to the
 * main note needs more than an accidental does (Vieuxtemps, Élégie Op.30, viola part m21, m34 and m77: 1.5; its print arches
 * the slur over the beam). As in osmd-dart.
 */
GraceNoteGroup.MAX_STEM_END_LIFT = 2.5;
/** vexflowpatch: where on the main note's notehead (from its left, in its widths) an arc that ran into it ends instead
 * (GraceNoteGroup.arcRunsIntoHead). As in osmd-dart. */
GraceNoteGroup.PULLED_END_AT = 0.3;
/** vexflowpatch: space (px) between a grace note's stem end and the second slur's arc starting there
 * (GraceNoteGroup.drawSecondSlur). As in osmd-dart. */
GraceNoteGroup.STEM_END_GAP = 2;
/**
 * vexflowpatch: how far (staff spaces) from the end of its grace note's stem an arc starts at the main note's height at most
 * (GraceArc.renderLevelArc): 2.5 in Kern's m37. Over a larger leap the arc is printed from the stem (Wieniawski,
 * Violin Concerto No. 2 III m342-343, two octaves: 5) and keeps its shape. As in osmd-dart.
 */
GraceNoteGroup.MAX_LEVEL_START = 4;
/** vexflowpatch: where such an arc ends: on the main note's notehead (from its left, in its widths), left of a dot over it,
 * and how far (staff spaces) from the head's middle. As in osmd-dart. */
GraceNoteGroup.LEVEL_END_AT = 0.15;
GraceNoteGroup.LEVEL_END_HEIGHT = 1;
/** vexflowpatch: how far (staff spaces) left of the main note's notehead, and from the head's middle, an arc ends that comes up
 * steeply from a single grace note's stem (GraceArc.renderTie). As in osmd-dart. */
GraceNoteGroup.BESIDE_HEAD_GAP = 0.2;
GraceNoteGroup.BESIDE_HEAD_HEIGHT = 0.35;
/** vexflowpatch: the flat glyph's stem, in the glyph's widths, and its bowl's height above the note, in the stem's
 * (GraceNoteGroup.accidentalInk). As in osmd-dart. */
GraceNoteGroup.FLAT_STEM_WIDTH = 0.16;
GraceNoteGroup.FLAT_BOWL_HEIGHT = 0.32;
/** vexflowpatch: how much further (staff spaces) from the arc's side than the grace note the main note's head lies for the
 * arc to end before the main note's stem (GraceArc.beforeStem). As in osmd-dart. */
GraceNoteGroup.LEAP_BEFORE_STEM = 3;
/** vexflowpatch: space (staff spaces) between the main note's stem and an arc ending before it (GraceArc.beforeStem).
 * As in osmd-dart. */
GraceNoteGroup.BEFORE_STEM_GAP = 0.3;
/** vexflowpatch: space (staff spaces) between a single grace note's stem and the arc starting right of it
 * (GraceArc.afterGraceStem). As in osmd-dart. */
GraceNoteGroup.AFTER_STEM_GAP = 0.15;
/** vexflowpatch: space (staff spaces) left of a chord's inner head an arc ends at, and how far it ends on the arc's side of
 * the head's middle (GraceArc.innerEnd). As in osmd-dart. */
GraceNoteGroup.INNER_END_GAP = 0.2;
GraceNoteGroup.INNER_END_BELOW = 0.45;

/**
 * vexflowpatch: a grace note group's arc to its main note, arching out past the main note's accidentals' `inks`
 * (GraceNoteGroup.arcLiftOverAccidentals). The arc was drawn from the two noteheads alone, and the accidental between
 * them reached into it (Goltermann, Cello Concerto No. 3 III m187: the sharp of G#3 under the arc below; Sibelius,
 * Violin Concerto III m93: the flat of Gb5 over the arc above). The ends stay; an arc with no accidental in its way
 * keeps its shape. Same as osmd-dart _GraceArc.
 */
class GraceArc extends StaveTie {
  constructor(notes, group, inks, stem_inks = [], shape_inks = inks) {
    super(notes);
    this.group = group;
    this.inks = inks;
    this.shape_inks = shape_inks; // the accidentals' shapes (GraceNoteGroup.accidentalInk(), split), for renderLevelArc()
    this.stem_inks = stem_inks; // the ends of the grace notes' stems (stemEndInks())
    this.grace_end = undefined; // where the arc ends at the grace note, instead of at its notehead ({x, y})
    this.end_on_head = false; // whether it always ends on the main note's notehead, not after it
    this.inner_end_key = undefined; // the chord's inner key the arc ends left of (GraceNoteGroup.innerEndKey())
  }

  /**
   * vexflowpatch: where a single grace note's arc starts when the grace note's stem stands on the arc's side ({x, y}, y
   * undefined for its height at the notehead): right of the stem, as printed (Carroll, I'm Always Chasing Rainbows m38: F#5,
   * stem up, slurred above to E5). From over the notehead it started left of the stem and ran through it. Where the main
   * note's head (at `main_y`) lies past the stem's end, it starts at the stem's end: it ran through the flag (Herbert,
   * Thine Alone, piano m40, G♭1 G♭2 to D♭3 G♭3). Undefined for other arcs, and where no space is left before
   * `end_x`. Same as osmd-dart _GraceArc._afterGraceStem.
   */
  afterGraceStem(direction, end_x, main_y, spacing) {
    const grace = this.last_note;
    const single = this.group.grace_notes && this.group.grace_notes.length === 1;
    if (!single || this.grace_end || !grace.hasStem() || grace.getStemDirection() !== -direction) return undefined;
    const x = grace.getStemX() + GraceNoteGroup.AFTER_STEM_GAP * spacing;
    if (end_x - x < spacing) return undefined;
    const tip = grace.getStemExtents().topY;
    return direction * (main_y - tip) >= 0 ?
      { x: grace.getStemX(), y: tip + direction * GraceNoteGroup.STEM_END_GAP } : { x, y: undefined };
  }

  /**
   * vexflowpatch: where the arc ends left of the main chord's inner key (inner_end_key): before the heads, the stem and the
   * key's accidental, at the head's edge on the arc's side ({x, y}). Undefined for other arcs, and where no space is left
   * after `start_x`. Same as osmd-dart _GraceArc._innerEnd.
   */
  innerEnd(params, start_x, spacing) {
    const key = this.inner_end_key;
    if (key === undefined) return undefined;
    const main = this.first_note;
    const lefts = main.note_heads.map(head => head.getAbsoluteX());
    if (main.hasStem()) lefts.push(main.getStemX());
    GraceNoteGroup.accidentalInk(main, key).forEach(ink => lefts.push(ink.getX()));
    const x = Math.min(...lefts) - GraceNoteGroup.INNER_END_GAP * spacing;
    return x - start_x >= spacing ?
      { x, y: params.first_ys[key] + params.direction * GraceNoteGroup.INNER_END_BELOW * spacing } : undefined;
  }

  /**
   * vexflowpatch: the x where a single grace note's arc ends before the main note's stem, undefined where it runs to the
   * head. When the main note's stem stands on the arc's side and its head lies a leap away on the other side, an arc to the
   * head climbs across the stem; it is printed as a short arc at the grace note that stops at the stem (Bach, Flute Sonata
   * BWV 1035 I m7, D5 to D6 over the grace note, stem down). Same as osmd-dart _GraceArc._beforeStemX.
   */
  beforeStem(params, spacing) {
    const main = this.first_note;
    const single = this.group.grace_notes && this.group.grace_notes.length === 1;
    if (!single || this.grace_end || !main.hasStem() || main.getStemDirection() !== -params.direction) return undefined;
    const leap = (params.last_ys[this.last_indices[0]] - params.first_ys[this.first_indices[0]]) * params.direction;
    const x = main.getStemX() - GraceNoteGroup.BEFORE_STEM_GAP * spacing;
    const start = params.last_x_px + this.render_options.last_x_shift;
    return leap > GraceNoteGroup.LEAP_BEFORE_STEM * spacing && x - start >= spacing ? x : undefined;
  }

  /**
   * vexflowpatch: an arc that runs into the main note's notehead ends on it (GraceNoteGroup.arcRunsIntoHead), its
   * curve (control points, lift over the accidentals) taken from there.
   */
  renderTie(tie_params) {
    let params = tie_params;
    if (this.grace_end) {
      const y = this.grace_end.y - this.render_options.y_shift * params.direction;
      params = { ...params, last_x_px: this.grace_end.x, last_ys: params.last_ys.map(() => y) };
    }
    this.group.arcEndPulled = false;
    this.group.arc = undefined;
    const main = this.first_note;
    if (!this.render_options.curve_by_length || this.first_indices.length !== 1 || !main || !main.note_heads) {
      super.renderTie(params);
      return;
    }
    const index = this.first_indices[0];
    const stave = main.getStave();
    const spacing = stave ? stave.getSpacingBetweenLines() : 10;
    const y_shift = this.render_options.y_shift * params.direction;
    const after_stem = this.afterGraceStem(
      params.direction, main.note_heads[index].getAbsoluteX() + main.note_heads[index].getWidth() / 2,
      params.first_ys[index], spacing);
    if (after_stem) {
      params = { ...params, last_x_px: after_stem.x - this.render_options.last_x_shift };
      if (after_stem.y !== undefined) params.last_ys = params.last_ys.map(() => after_stem.y - y_shift);
    }
    const inner_end = this.innerEnd(params, params.last_x_px + this.render_options.last_x_shift, spacing);
    if (inner_end) {
      const shift = this.render_options.first_x_shift;
      this.render_options.first_x_shift = 0;
      try {
        super.renderTie({ ...params, first_x_px: inner_end.x, first_ys: params.first_ys.map(() => inner_end.y - y_shift) });
      } finally {
        this.render_options.first_x_shift = shift;
      }
      return;
    }
    const before_stem = this.beforeStem(params, spacing);
    if (before_stem !== undefined) {
      const y = params.last_ys[this.last_indices[0]];
      const shift = this.render_options.first_x_shift;
      this.render_options.first_x_shift = 0;
      try {
        super.renderTie({ ...params, first_x_px: before_stem, first_ys: params.first_ys.map(() => y) });
      } finally {
        this.render_options.first_x_shift = shift;
      }
      return;
    }
    const head_note = main.note_heads[index];
    // the main note's notehead where the arc ends (about a space high)
    const head = new BoundingBox(
      head_note.getAbsoluteX(), params.first_ys[index] - spacing / 2, head_note.getWidth(), spacing);
    const pulled_x = head.getX() + head.getW() * GraceNoteGroup.PULLED_END_AT;
    const [cp1] = StaveTie.curveControlPoints(Math.abs(params.last_x_px - params.first_x_px));
    const lift = this.curveLift(params, cp1);
    let pull = this.end_on_head || GraceNoteGroup.arcRunsIntoHead(
      params.first_x_px + this.render_options.first_x_shift,
      params.first_ys[index] + y_shift,
      params.last_x_px + this.render_options.last_x_shift,
      params.last_ys[this.last_indices[0]] + y_shift,
      params.direction,
      cp1 + lift,
      head,
      spacing);
    if (after_stem && after_stem.y !== undefined &&
      params.direction * (params.first_ys[index] - params.last_ys[this.last_indices[0]]) <=
        GraceNoteGroup.MAX_LEVEL_START * spacing &&
      this.runsThroughAccidental(params, pull ? pulled_x : undefined, spacing)) {
      this.renderLevelArc(params, head, after_stem.y, spacing);
      return;
    }
    // One that comes up (down) steeply from the stem's end ran over the head's corner even so: it ends beside the head, as
    // printed (Dvořák, Romantic Pieces Op.75 II m33, m38: D4 to the D6 over D5, A3 to the D5 over F4). Same as osmd-dart.
    const start_x = params.last_x_px + this.render_options.last_x_shift;
    const beside_x = head.getX() - GraceNoteGroup.BESIDE_HEAD_GAP * spacing;
    if (pull && after_stem && after_stem.y !== undefined && this.inks.length === 0 && beside_x - start_x >= spacing &&
      GraceNoteGroup.arcRunsIntoHead(
        pulled_x, params.first_ys[index] + y_shift, start_x, params.last_ys[this.last_indices[0]] + y_shift, params.direction,
        StaveTie.curveControlPoints(Math.abs(params.last_x_px - pulled_x))[0], head, spacing, 0)) {
      const y = params.first_ys[index] + params.direction * GraceNoteGroup.BESIDE_HEAD_HEIGHT * spacing - y_shift;
      this.renderEndingAt({ ...params, first_ys: params.first_ys.map(() => y) }, beside_x);
    } else if (pull) {
      this.renderEndingAt(params, pulled_x);
    } else {
      super.renderTie(params);
    }
  }

  /** The arc ending at `end_x`, on the main note's notehead `head`. */
  renderEndingAt(params, end_x) {
    this.group.arcEndPulled = true;
    const first_x_shift = this.render_options.first_x_shift;
    this.render_options.first_x_shift = 0;
    try {
      super.renderTie({ ...params, first_x_px: end_x });
    } finally {
      this.render_options.first_x_shift = first_x_shift;
    }
  }

  /**
   * vexflowpatch: the arc of a leap past the main note's accidental (runsThroughAccidental()): from the height of the main
   * note's `head`, over the grace note (its stem's end at `stem_y`), over the accidental to above the head, as printed
   * (Kern, They Didn't Believe Me m37, left hand: the grace F2 to A3 natural; Mozart, Violin Concerto No. 1 I m75, A♭4 to
   * A♭5; Sarasate, Carmen Fantasy m80-82; Beethoven, Cello Sonata No. 3 III m196). It starts farther out only as far as the
   * accidental needs. Same as osmd-dart _GraceArc.
   */
  renderLevelArc(params, head, stem_y, spacing) {
    const direction = params.direction;
    const y_shift = this.render_options.y_shift * direction;
    const main_y = head.getY() + head.getH() / 2;
    const end_x = head.getX() + head.getW() * GraceNoteGroup.LEVEL_END_AT;
    const end_y = main_y + direction * GraceNoteGroup.LEVEL_END_HEIGHT * spacing;
    const start_y = direction * Math.max(direction * main_y, direction * stem_y);
    const arcFrom = y => ({
      ...params, first_ys: params.first_ys.map(() => end_y - y_shift), last_ys: params.last_ys.map(() => y - y_shift) });
    const inks = this.inks;
    this.inks = this.shape_inks;
    try {
      let arc = arcFrom(start_y);
      for (let out = 0.25; out <= 3 && this.runsThroughAccidental(arc, end_x, spacing); out += 0.25) {
        arc = arcFrom(start_y + direction * out * spacing);
      }
      this.renderEndingAt(arc, end_x);
    } finally {
      this.inks = inks;
    }
  }

  /**
   * vexflowpatch: whether the arc keeps its shape through the main note's accidental, needing more than
   * GraceNoteGroup.MAX_ACCIDENTAL_LIFT to pass it; `pulled_x` is its end where it ends on the notehead. An arc from the end of
   * a single grace note's stem (afterGraceStem()) up (down) to a main note a leap away comes to the accidental far below
   * (above) its end: renderLevelArc() draws it. Same as osmd-dart _GraceArc.
   */
  runsThroughAccidental(params, pulled_x, spacing) {
    const y_shift = this.render_options.y_shift * params.direction;
    const [cp1] = StaveTie.curveControlPoints(
      Math.abs(params.last_x_px - (pulled_x === undefined ? params.first_x_px : pulled_x)));
    return GraceNoteGroup.arcLiftOverAccidentals(
      pulled_x === undefined ? params.first_x_px + this.render_options.first_x_shift : pulled_x,
      params.first_ys[this.first_indices[0]] + y_shift,
      params.last_x_px + this.render_options.last_x_shift,
      params.last_ys[this.last_indices[0]] + y_shift,
      params.direction,
      cp1,
      this.inks,
      spacing,
      Infinity) > 2 * GraceNoteGroup.MAX_ACCIDENTAL_LIFT * spacing;
  }

  /** The arc's outer edge with `lift`, for VexFlowMusicSheetCalculator.fermataMoveBeyondTies(): its width and y(t), at t from
   *  its grace note (0) to the main note (1), in staff spaces, y from the staff's top line down. */
  setArc(params, lift) {
    const stave = this.first_note.getStave();
    if (!stave) return;
    const spacing = stave.getSpacingBetweenLines();
    const y_shift = this.render_options.y_shift * params.direction;
    const start_x = params.last_x_px + this.render_options.last_x_shift;
    const start_y = params.last_ys[this.last_indices[0]] + y_shift;
    const end_y = params.first_ys[this.first_indices[0]] + y_shift;
    const outer = StaveTie.curveControlPoints(Math.abs(params.last_x_px - params.first_x_px))[1] + lift;
    const top_line = stave.getYForLine(0);
    this.group.arc = {
      direction: params.direction,
      width: (params.first_x_px + this.render_options.first_x_shift - start_x) / spacing,
      y: t => (start_y * (1 - t) + end_y * t + 2 * t * (1 - t) * outer * params.direction - top_line) / spacing,
    };
  }

  curveLift(params, cp1) {
    this.group.arcLift = 0;
    if (!this.render_options.curve_by_length || this.first_indices.length !== 1 || !this.first_note) return 0;
    this.setArc(params, 0);
    if (this.inks.length + this.stem_inks.length === 0) return 0;
    const y_shift = this.render_options.y_shift * params.direction;
    const stave = (this.first_note || this.last_note).getStave();
    const liftOver = (inks, max_lift) => GraceNoteGroup.arcLiftOverAccidentals(
      params.first_x_px + this.render_options.first_x_shift,
      params.first_ys[this.first_indices[0]] + y_shift,
      params.last_x_px + this.render_options.last_x_shift,
      params.last_ys[this.last_indices[0]] + y_shift,
      params.direction,
      cp1,
      inks,
      stave ? stave.getSpacingBetweenLines() : 10,
      max_lift);
    const lift = Math.max(liftOver(this.inks, GraceNoteGroup.MAX_ACCIDENTAL_LIFT),
      liftOver(this.stem_inks, GraceNoteGroup.MAX_STEM_END_LIFT));
    this.group.arcLift = lift;
    this.setArc(params, lift); // (drawn with the last call's, from renderTie())
    return lift;
  }
}
