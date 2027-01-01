// [VexFlow](http://vexflow.com) - Copyright (c) Mohit Muthanna 2010.
// Author: Larry Kuhns
//
// ## Description
// This file implements the `Stroke` class which renders chord strokes
// that can be arpeggiated, brushed, rasquedo, etc.
//
// VexFlowPatch: option span_notes_resolver (a function returning the other StaveNotes the stroke spans,
// resolved when drawing). The stroke then covers the Y range of its own note and of those notes,
// which may be in other voices or on another stave (one wavy line from the right hand down to the left),
// and starts at the leftmost of their note heads. OSMD uses it for an arpeggio whose notes are spread over
// several voice entries (<arpeggiate> on each note of a chord written voice by voice).
// drawn_x / drawn_top_y / drawn_bot_y record the last drawn extent (for tests).

import { Vex } from './vex';
import { Modifier } from './modifier';
import { StaveNote } from './stavenote';
import { Glyph } from './glyph';

export class Stroke extends Modifier {
  static get CATEGORY() { return 'strokes'; }
  static get Type() {
    return {
      BRUSH_DOWN: 1,
      BRUSH_UP: 2,
      ROLL_DOWN: 3, // Arpeggiated chord
      ROLL_UP: 4,   // Arpeggiated chord
      RASQUEDO_DOWN: 5,
      RASQUEDO_UP: 6,
      ARPEGGIO_DIRECTIONLESS: 7, // Arpeggiated chord without upwards or downwards arrow
      NON_ARPEGGIATE: 8, // VexFlowPatch: bracket of a chord that isn't arpeggiated
    };
  }

  // Arrange strokes inside `ModifierContext`
  static format(strokes, state, context) {
    const left_shift = state.left_shift;
    const stroke_spacing = 0;

    if (!strokes || strokes.length === 0) return this;

    // VexFlowPatch: Accidental.format() already made room for displaced noteheads (state.left_shift includes it), so the
    //   stroke doesn't add it again (had a notehead's width of gap between the stroke and the accidentals)
    const roomMadeByAccidentals = context && (context.getModifiers('accidentals') || []).length > 0;
    const strokeList = strokes.map((stroke) => {
      const note = stroke.getNote();
      if (note instanceof StaveNote) {
        const { line } = note.getKeyProps()[stroke.getIndex()];
        // VexFlowPatch: make room for a displaced notehead of any key, like Accidental.format(), not only of the stroke's
        //   key: OSMD attaches the stroke to the lowest key, and the stroke overlapped a displaced notehead above it (OSMD #794)
        const displaced = note.getKeyProps().some(props => props.displaced);
        const shift = displaced && !roomMadeByAccidentals ? note.getExtraLeftPx() : 0;
        return { line, shift, stroke };
      } else {
        const { str: string } = note.getPositions()[stroke.getIndex()];
        return { line: string, shift: 0, stroke };
      }
    });

    const strokeShift = left_shift;

    // There can only be one stroke .. if more than one, they overlay each other
    const xShift = strokeList.reduce((xShift, { stroke, shift }) => {
      stroke.setXShift(strokeShift + shift);
      return Math.max(stroke.getWidth() + stroke_spacing, xShift);
    }, 0);

    state.left_shift += xShift;
    return true;
  }

  constructor(type, options) {
    super();
    this.setAttribute('type', 'Stroke');

    this.note = null;
    this.options = Vex.Merge({}, options);

    // multi voice - span stroke across all voices if true
    this.all_voices = 'all_voices' in this.options ? this.options.all_voices : true;

    // VexFlowPatch: the other notes this stroke spans (see file comment), resolved at draw time
    this.span_notes_resolver = this.options.span_notes_resolver;
    this.drawn_x = undefined;
    this.drawn_top_y = undefined;
    this.drawn_bot_y = undefined;
    // VexFlowPatch: the notes at the ends of a bracket (Stroke.Type.NON_ARPEGGIATE), as [note, key index], resolved at draw time
    this.bracket_notes_resolver = this.options.bracket_notes_resolver;
    // VexFlowPatch: draw the bracket as a curve, like an opening parenthesis
    this.bracket_curved = this.options.bracket_curved === true;

    // multi voice - end note of stroke, set in draw()
    this.note_end = null;
    this.index = null;
    this.type = type;
    this.position = Modifier.Position.LEFT;

    this.render_options = {
      font_scale: 38,
      stroke_px: 3,
      stroke_spacing: 10,
      bracket_hook_px: 5, // VexFlowPatch
      bracket_line_px: 1, // VexFlowPatch
      bracket_curve_px: 1.6, // VexFlowPatch: the curve's line in its middle
    };

    this.font = {
      family: 'serif',
      size: 10,
      weight: 'bold italic',
    };

    this.setXShift(0);
    this.setWidth(10);
  }

  getCategory() { return Stroke.CATEGORY; }
  getPosition() { return this.position; }
  addEndNote(note) { this.note_end = note; return this; }

  // VexFlowPatch: the other notes this stroke spans, besides this.note (empty if none)
  getSpanNotes() {
    if (typeof this.span_notes_resolver !== 'function') return [];
    const notes = this.span_notes_resolver() || [];
    return notes.filter(note => note && note !== this.note && note.getYs && note.getYs().length > 0);
  }

  // VexFlowPatch: left edge of a note's heads (a head displaced to the left of the stem starts further left)
  static headLeftX(note) {
    let x = note.getAbsoluteX() + (note.x_shift || 0);
    // (with the stem up, a displaced head is right of it)
    if (note.getKeyProps && note.getStemDirection() === -1 && note.getKeyProps().some(props => props.displaced) &&
      note.getGlyphWidth) {
      x -= note.getGlyphWidth();
    }
    return x;
  }

  // VexFlowPatch: where the stroke stands: 6 px left of the leftmost head or accidental of the chords it spans, on one staff
  //   or two. Undefined with other left modifiers (a fingering) before one of them. From its own chord's room, it ran
  //   through the accidentals of the other staff's chord, or stood a head's width too far left of a chord with a second
  //   (Glazunov, Elegie Op. 44, m26-28, m76). Same as osmd-dart (VexFlowChordStroke._leftOfChords).
  //   A fermata of a chord inside the stroke's range (the left hand's, under the right hand's chord) is wider than the head
  //   it stands over: the stroke goes left of it too (Romberg, Wanting You, piano m65).
  static leftOfChords(notes) {
    let left = Infinity;
    const ys = notes.flatMap(note => note.getYs());
    for (const note of notes) {
      for (const mark of note.getModifiers()) {
        if (mark.type !== 'a@a' && mark.type !== 'a@u') continue;
        const inside = mark.getPosition() === Modifier.Position.ABOVE
          ? Math.min(...ys) < Math.min(...note.getYs()) : Math.max(...ys) > Math.max(...note.getYs());
        if (inside) left = Math.min(left, note.getModifierStartXY(mark.getPosition(), mark.index).x - mark.getWidth() / 2 + 2);
      }
    }
    for (const note of notes) {
      left = Math.min(left, Stroke.headLeftX(note));
      const context = note.modifierContext;
      if (!context) continue;
      const others = ['frethandfinger', 'stringnumber'].flatMap(category => context.getModifiers(category) || []);
      if (others.some(modifier => modifier.getPosition() === Modifier.Position.LEFT)) return undefined;
      for (const accidental of context.getModifiers('accidentals') || []) {
        left = Math.min(left, accidental.getNote().getAbsoluteX() - 2 + accidental.x_shift - accidental.getWidth());
      }
    }
    return left - 6;
  }

  // VexFlowPatch: the stroke's shapes in a group (class vf-stroke; a stroke of one shape gets the class itself), kept as
  //   the element attribute 'el' (undefined with the canvas backend), so that where it was drawn can be found.
  draw() {
    this.checkContext();
    this.context.openGroup('stroke', undefined, { mergeIntoChild: true });
    try {
      this.drawStroke();
    } finally {
      this.setAttribute('el', this.context.closeGroup());
    }
  }

  // VexFlowPatch: the bracket before a chord that isn't arpeggiated: a vertical line with a hook to the right at each end,
  //   from half a space above its highest to half a space below its lowest note head, or a curve like an opening parenthesis
  drawBracket() {
    const ends = this.bracket_notes_resolver ? this.bracket_notes_resolver() : [];
    if (ends.length < 2) return; // an end isn't drawn, e.g. on another stave while drawing the skyline
    const start = this.note.getModifierStartXY(this.position, this.index);
    const ownLeft = Stroke.headLeftX(this.note);
    const half_space = this.note.stave.options.spacing_between_lines_px / 2;
    const { bracket_hook_px: hook, bracket_line_px: line } = this.render_options;
    const ys = ends.map(([note, index]) => note.getYs()[index]);
    const x = Math.min(...ends.map(([note]) => Stroke.headLeftX(note) - ownLeft), 0) + start.x - 8 + this.x_shift;
    const topY = Math.min(...ys) - half_space;
    const botY = Math.max(...ys) + half_space;
    this.drawn_x = x;
    this.drawn_top_y = topY;
    this.drawn_bot_y = botY;
    if (this.bracket_curved) {
      // (a cubic curve goes 3/4 of the way to its control points)
      const third = (botY - topY) / 3;
      const outerX = x + hook - hook / 0.75;
      const innerX = outerX + this.render_options.bracket_curve_px / 0.75;
      this.context.beginPath();
      this.context.moveTo(x + hook, topY);
      this.context.bezierCurveTo(outerX, topY + third, outerX, botY - third, x + hook, botY);
      this.context.bezierCurveTo(innerX, botY - third, innerX, topY + third, x + hook, topY);
      this.context.closePath();
      this.context.fill();
      return;
    }
    this.context.fillRect(x, topY, line, botY - topY);
    this.context.fillRect(x, topY, hook, line);
    this.context.fillRect(x, botY - line, hook, line);
  }

  drawStroke() {
    this.setRendered();

    if (!(this.note && (this.index != null))) {
      throw new Vex.RERR('NoAttachedNote', "Can't draw stroke without a note and index.");
    }

    if (this.type === Stroke.Type.NON_ARPEGGIATE) {
      this.drawBracket();
      return;
    }

    const start = this.note.getModifierStartXY(this.position, this.index);
    let ys = this.note.getYs();
    let topY = start.y;
    let botY = start.y;
    let x = start.x - 5;
    const line_space = this.note.stave.options.spacing_between_lines_px;

    const notes = this.getModifierContext().getModifiers(this.note.getCategory());
    for (let i = 0; i < notes.length; i++) {
      ys = notes[i].getYs();
      for (let n = 0; n < ys.length; n++) {
        if (this.note === notes[i] || this.all_voices) {
          topY = Vex.Min(topY, ys[n]);
          botY = Vex.Max(botY, ys[n]);
        }
      }
    }

    // VexFlowPatch: span the other notes of the arpeggio (other voices, other stave), from the leftmost head
    const spanNotes = this.getSpanNotes();
    if (spanNotes.length > 0) {
      const ownLeft = Stroke.headLeftX(this.note);
      for (const spanNote of spanNotes) {
        for (const y of spanNote.getYs()) {
          topY = Vex.Min(topY, y);
          botY = Vex.Max(botY, y);
        }
        x = Vex.Min(x, start.x - 5 + (Stroke.headLeftX(spanNote) - ownLeft));
      }
    }
    const before = this.note.getCategory() === 'tabnotes' ? undefined : Stroke.leftOfChords([this.note, ...spanNotes]);
    if (before !== undefined) x = before - this.x_shift;
    // VexFlowPatch: record the drawn extent (note head range, before the type-specific padding below)
    this.drawn_x = x + this.x_shift;
    this.drawn_top_y = topY;
    this.drawn_bot_y = botY;

    let arrow;
    let arrow_shift_x;
    let arrow_y;
    let text_shift_x;
    let text_y;
    switch (this.type) {
      case Stroke.Type.BRUSH_DOWN:
        arrow = 'vc3';
        arrow_shift_x = -3;
        arrow_y = topY - (line_space / 2) + 10;
        botY += (line_space / 2);
        break;
      case Stroke.Type.BRUSH_UP:
        arrow = 'v11';
        arrow_shift_x = 0.5;
        arrow_y = botY + (line_space / 2);
        topY -= (line_space / 2);
        break;
      case Stroke.Type.ROLL_DOWN:
      case Stroke.Type.RASQUEDO_DOWN:
        arrow = 'vc3';
        arrow_shift_x = -3;
        text_shift_x = this.x_shift + arrow_shift_x - 2;
        if (this.note instanceof StaveNote) {
          topY += 1.5 * line_space;
          if ((botY - topY) % 2 !== 0) {
            botY += 0.5 * line_space;
          } else {
            botY += line_space;
          }
          arrow_y = topY - line_space;
          text_y = botY + line_space + 2;
        } else {
          topY += 1.5 * line_space;
          botY += line_space;
          arrow_y = topY - 0.75 * line_space;
          text_y = botY + 0.25 * line_space;
        }
        break;
      case Stroke.Type.ROLL_UP:
      case Stroke.Type.RASQUEDO_UP:
        arrow = 'v52';
        arrow_shift_x = -4;
        text_shift_x = this.x_shift + arrow_shift_x - 1;
        if (this.note instanceof StaveNote) {
          arrow_y = line_space / 2;
          topY += 0.5 * line_space;
          if ((botY - topY) % 2 === 0) {
            botY += line_space / 2;
          }
          arrow_y = botY + 0.5 * line_space;
          text_y = topY - 1.25 * line_space;
        } else {
          topY += 0.25 * line_space;
          botY += 0.5 * line_space;
          arrow_y = botY + 0.25 * line_space;
          text_y = topY - line_space;
        }
        break;
      case Stroke.Type.ARPEGGIO_DIRECTIONLESS:
        topY += 0.5 * line_space;
        botY += line_space; // * 0.5 can lead to slight underlap instead of overlap sometimes
        break;
      default:
        throw new Vex.RERR('InvalidType', `The stroke type ${this.type} does not exist`);
    }

    // Draw the stroke
    if (this.type === Stroke.Type.BRUSH_DOWN || this.type === Stroke.Type.BRUSH_UP) {
      this.context.fillRect(x + this.x_shift, topY, 1, botY - topY);
    } else {
      if (this.note instanceof StaveNote) {
        for (let i = topY; i <= botY; i += line_space) {
          Glyph.renderGlyph(
            this.context,
            x + this.x_shift - 4,
            i,
            this.render_options.font_scale,
            'va3'
          );
        }
      } else {
        let i;
        for (i = topY; i <= botY; i += 10) {
          Glyph.renderGlyph(
            this.context,
            x + this.x_shift - 4,
            i,
            this.render_options.font_scale,
            'va3'
          );
        }
        if (this.type === Stroke.Type.RASQUEDO_DOWN) {
          text_y = i + 0.25 * line_space;
        }
      }
    }

    if (this.type === Stroke.Type.ARPEGGIO_DIRECTIONLESS) {
      return; // skip drawing arrow heads or text
    }

    // Draw the arrow head
    Glyph.renderGlyph(
      this.context,
      x + this.x_shift + arrow_shift_x,
      arrow_y,
      this.render_options.font_scale,
      arrow
    );

    // Draw the rasquedo "R"
    if (this.type === Stroke.Type.RASQUEDO_DOWN || this.type === Stroke.Type.RASQUEDO_UP) {
      this.context.save();
      this.context.setFont(this.font.family, this.font.size, this.font.weight);
      this.context.fillText('R', x + text_shift_x, text_y);
      this.context.restore();
    }
  }
}
