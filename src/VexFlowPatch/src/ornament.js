// [VexFlow](http://vexflow.com) - Copyright (c) Mohit Muthanna 2010.
// Author: Cyril Silverman
//
// ## Description
//
// This file implements ornaments as modifiers that can be
// attached to notes. The complete list of ornaments is available in
// `tables.js` under `Vex.Flow.ornamentCodes`.
//
// See `tests/ornament_tests.js` for usage examples.

import { Vex } from './vex';
import { Flow } from './tables';
import { Modifier } from './modifier';
import { TickContext } from './tickcontext';
import { StaveNote } from './stavenote';
import { Glyph } from './glyph';

// To enable logging for this class. Set `Vex.Flow.Ornament.DEBUG` to `true`.
function L(...args) { if (Ornament.DEBUG) Vex.L('Vex.Flow.Ornament', args); }

// VexFlowPatch: the glyph of an accidental of an ornament, also for a list of accidentals drawn side by side
//   (e.g. ['#', '#'] for a sharp-sharp). Like a note's accidentals, they share a baseline, with `spacing` between them.
//   Positioned like a single glyph with origin (0.5, 1.0): render() takes the center and the bottom.
function createAccidentalGlyph(accids, scale, spacing) {
  if (!Array.isArray(accids)) {
    accids = [accids];
  }
  const glyphs = accids.map(accid => new Glyph(Flow.accidentalCodes(accid).code, scale));
  if (glyphs.length === 1) {
    glyphs[0].setOrigin(0.5, 1.0);
    return glyphs[0];
  }
  let top = Infinity;
  let bottom = -Infinity;
  let width = spacing * (glyphs.length - 1);
  for (const glyph of glyphs) {
    top = Math.min(top, glyph.bbox.getY());
    bottom = Math.max(bottom, glyph.bbox.getY() + glyph.bbox.getH());
    width += glyph.bbox.getW();
  }
  return {
    glyphs,
    getMetrics: () => ({ width, height: bottom - top }),
    render: (ctx, x, y) => {
      let left = x - width / 2;
      for (const glyph of glyphs) {
        glyph.render(ctx, left - glyph.bbox.getX(), y - bottom);
        left += glyph.bbox.getW() + spacing;
      }
    },
  };
}

// VexFlowPatch: parentheses or brackets ('parentheses' | 'bracket') around the box of an ornament's glyph, for an
//   editorial ornament, <notations><level parentheses|bracket="yes"/>: "(tr)", "[tr]" (Vivaldi, Op. 44 No. 11 I m72;
//   Dittersdorf, Double Bass Concerto in D, flutes m55). In staff spaces: 0.25 from the glyph, 0.15 beyond its top and
//   bottom, a bracket's hooks and a parenthesis' bow 0.3 deep, lines 0.12 wide. Same geometry as osmd_dart
//   (VexFlowAboveOrnament.drawLevelEnclosure). Also around a fermata in parentheses (articulation.js).
export function drawLevelEnclosure(ctx, kind, left, top, right, bottom, space) {
  const gap = 0.25 * space;
  const depth = 0.3 * space;
  const t = top - 0.15 * space;
  const b = bottom + 0.15 * space;
  const h = b - t;
  ctx.save();
  ctx.setLineWidth(0.12 * space);
  for (const sign of [-1, 1]) { // left, right
    const edge = sign < 0 ? left - gap : right + gap;
    ctx.beginPath();
    if (kind === 'bracket') {
      ctx.moveTo(edge - sign * depth, t);
      ctx.lineTo(edge, t);
      ctx.lineTo(edge, b);
      ctx.lineTo(edge - sign * depth, b);
    } else {
      ctx.moveTo(edge, t);
      ctx.bezierCurveTo(edge + sign * depth, t + h * 0.25, edge + sign * depth, t + h * 0.75, edge, b);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// VexFlowPatch: the y from which the text lines of the ornaments above a note are counted (see Ornament.getRenderXY()): a staff
//   space above its stem tip, or above its head if the stem is down (one and a half above a beamed stem tip)
function getTopBaseY(note) {
  const spacing = note.getStave().getSpacingBetweenLines();
  const stemExtents = note.getStem().getExtents();
  if (note.getStemDirection() === StaveNote.STEM_DOWN) {
    return stemExtents.baseY - spacing;
  }
  // Beamed stems are longer than quarter note stems
  return stemExtents.topY - spacing * (note.beam ? 1.5 : 1);
}

// VexFlowPatch: the y from which the text lines of the ornaments below a note are counted: a staff space below its lowest
//   head or its stem tip (one and a half below a beamed stem tip)
function getBottomBaseY(note) {
  const spacing = note.getStave().getSpacingBetweenLines();
  const stemExtents = note.getStem().getExtents();
  const noteBottom = Math.max(...note.getYs(),
    note.hasStem() ? Math.max(stemExtents.topY, stemExtents.baseY) : -Infinity);
  return noteBottom + spacing * (note.getStemDirection() === StaveNote.STEM_DOWN && note.beam ? 1.5 : 1);
}

export class Ornament extends Modifier {
  static get CATEGORY() { return 'ornaments'; }

  // VexFlowPatch: between an ornament's ink and a fermata or an aspiration drawn beyond it, in staff spaces: as
  //   VexFlow leaves between an aspiration and a tremblement over it (see Articulation.stackedOutsideOrnament)
  static get STACKED_ARTICULATION_GAP() { return 0.75; }

  // VexFlowPatch: between an ornament and a second ornament sign drawn beyond it as one compound sign, in staff spaces
  //   (see setStackedOrnament())
  static get STACKED_ORNAMENT_GAP() { return 0.2; }

  // VexFlowPatch: between the heads and a delayed ornament under them, in staff spaces (see getBetweenVoicesTop())
  static get DELAYED_HEAD_GAP() { return 0.3; }

  // ## Static Methods
  // Arrange ornaments inside `ModifierContext`
  static format(ornaments, state) {
    if (!ornaments || ornaments.length === 0) return false;

    let width = 0;
    for (let i = 0; i < ornaments.length; ++i) {
      const ornament = ornaments[i];
      // VexFlowPatch: the accidental marks take text lines too (10: a staff space, as in Articulation.format()), so that the
      //   next ornament isn't drawn over them
      //   (and a second sign stacked on the ornament, see setStackedOrnament())
      const increment = 2 + Math.ceil((ornament.getAccidentalsHeight() + ornament.getStackedOrnamentHeight()) / 10);

      width = Math.max(ornament.getWidth(), width);

      if (ornament.getPosition() === Modifier.Position.ABOVE) {
        ornament.setTextLine(state.top_text_line);
        state.top_text_line += increment;
      } else {
        ornament.setTextLine(state.text_line);
        state.text_line += increment;
      }
    }

    state.left_shift += width / 2;
    state.right_shift += width / 2;
    return true;
  }

  // Create a new ornament of type `type`, which is an entry in
  // `Vex.Flow.ornamentCodes` in `tables.js`.
  constructor(type) {
    super();
    this.setAttribute('type', 'Ornament');

    this.note = null;
    this.index = null;
    this.type = type;
    this.position = Modifier.Position.ABOVE;
    this.delayed = false;
    // VexFlowPatch: OSMD's layout raises an ornament above a slur that would touch it (an ornament below the
    // note goes down under a slur below), see VexFlowMusicSheetCalculator.layoutOrnament(), and reads where the
    // ornament was drawn (layoutInk).
    this.slurClearanceYShift = 0;
    this.layoutInk = undefined;

    this.accidentalUpper = null;
    this.accidentalLower = null;
    // VexFlowPatch: the glyph of a second ornament sign drawn beyond this one (see setStackedOrnament())
    this.stackedGlyph = null;

    this.render_options = {
      font_scale: 38,
      accidentalLowerPadding: 3,
      accidentalUpperPadding: 3,
      accidentalSpacing: 3, // between the accidentals of a list, as between a note's accidentals (Accidental.format())
    };

    this.ornament = Flow.ornamentCodes(this.type);
    if (!this.ornament) {
      throw new Vex.RERR('ArgumentError', `Ornament not found: '${this.type}'`);
    }

    this.glyph = new Glyph(this.ornament.code, this.render_options.font_scale);
    this.glyph.setOrigin(0.5, 1.0); // FIXME: SMuFL won't require a vertical origin shift
  }

  getCategory() { return Ornament.CATEGORY; }

  // VexFlowPatch: the height of the ornament's accidental marks below and above its glyph, with their paddings
  getAccidentalsHeight() {
    let height = 0;
    if (this.accidentalLower) {
      height += this.accidentalLower.getMetrics().height + this.render_options.accidentalLowerPadding;
    }
    if (this.accidentalUpper) {
      height += this.accidentalUpper.getMetrics().height + this.render_options.accidentalUpperPadding;
    }
    return height;
  }

  // VexFlowPatch: a second ornament sign of the note (an entry in `Vex.Flow.ornamentCodes`, like the constructor's type),
  //   drawn beyond this one as one compound sign: over it above the note, under it below (OSMD's
  //   OrnamentContainer.Stacked: C.P.E. Bach's trilled turn, a turn over a short trill). It is centred on this ornament,
  //   STACKED_ORNAMENT_GAP staff spaces from it (from an accidental mark on that side), and counts as the ornament's ink
  //   (layoutInk, getExtent()). A delayed ornament has none.
  setStackedOrnament(type) {
    const ornament = Flow.ornamentCodes(type);
    if (!ornament) {
      throw new Vex.RERR('ArgumentError', `Ornament not found: '${type}'`);
    }
    this.stackedType = type;
    this.stackedGlyph = new Glyph(ornament.code, this.render_options.font_scale);
    this.stackedGlyph.setOrigin(0.5, 1.0);
    return this;
  }

  // VexFlowPatch: the gap before the stacked sign, in pixels
  getStackedOrnamentGap() {
    const stave = this.note && this.note.getStave();
    return Ornament.STACKED_ORNAMENT_GAP * (stave ? stave.getSpacingBetweenLines() : 10);
  }

  // VexFlowPatch: the height the stacked sign adds to the ornament, with its gap (0 without one)
  getStackedOrnamentHeight() {
    if (!this.stackedGlyph || this.delayed) return 0;
    return this.stackedGlyph.getMetrics().height + this.getStackedOrnamentGap();
  }

  // VexFlowPatch: the bottom of the heads of the note and of the next one of its voice, for a delayed ornament under the
  //   upper of two voices on the staff, else undefined. Such a sign is between the two notes, over the other voice: below
  //   the staff it was read as the lower voice's (Vieuxtemps, Capriccio Op. 55 m7, the turn after G4 over a G3).
  //   As osmd-dart (VexFlowAboveOrnament).
  getBetweenVoicesTop() {
    const note = this.note;
    const stave = note.getStave();
    if (!this.delayed || note.getCategory() !== 'stavenotes' || note.getStemDirection() !== StaveNote.STEM_UP) {
      return undefined;
    }
    const tickContext = note.getTickContext();
    const lowestLine = n => Math.min(...n.getKeyProps().map(key => key.line));
    const overOtherVoice = (tickContext ? tickContext.getTickables() : []).some(other =>
      other !== note && other instanceof StaveNote && !other.isRest() && other.getStave() === stave &&
      other.getStemDirection() === StaveNote.STEM_DOWN && lowestLine(other) < lowestLine(note));
    if (!overOtherVoice) {
      return undefined;
    }
    const tickables = note.getVoice ? note.getVoice().getTickables() : [];
    const next = tickables[tickables.indexOf(note) + 1];
    const notes = [note];
    if (next instanceof StaveNote && !next.isRest() && next.getStave() === stave) {
      notes.push(next);
    }
    // (the next note's ys are still those of the previous draw, see getRenderXY())
    return Math.max(...notes.map(n => stave.getYForNote(lowestLine(n)))) + stave.getSpacingBetweenLines() / 2;
  }

  // VexFlowPatch: the top of the next note's heads if a delayed ornament above, halfway to that note (centred on x), reaches over
  //   them, else undefined: with little room between a note and a higher one after it, the end of the turn lay on the second
  //   head (Schubert, Arpeggione Sonata III m250, m335). As osmd-dart (VexFlowAboveOrnament).
  getNextHeadTopUnderDelayed(x) {
    const note = this.note;
    const stave = note.getStave();
    if (!this.delayed || note.getCategory() !== 'stavenotes') {
      return undefined;
    }
    const tickables = note.getVoice ? note.getVoice().getTickables() : [];
    const next = tickables[tickables.indexOf(note) + 1];
    if (!(next instanceof StaveNote) || next.isRest() || next.getStave() !== stave) {
      return undefined;
    }
    const spacing = stave.getSpacingBetweenLines();
    const apart = next.getTickContext().getX() - note.getTickContext().getX();
    if (x + apart * 0.5 + this.glyph.getMetrics().width / 2 + spacing * 0.1 <= note.getNoteHeadBeginX() + apart) {
      return undefined;
    }
    // (the next note's ys are still those of the previous draw, see getRenderXY())
    return stave.getYForNote(Math.max(...next.getKeyProps().map(key => key.line))) - spacing / 2;
  }

  // Set whether the ornament is to be delayed
  setDelayed(delayed) { this.delayed = delayed; return this; }

  // Set the upper accidental for the ornament
  // VexFlowPatch: also a list of accidentals, drawn side by side (e.g. ['#', '#'] for a sharp-sharp)
  setUpperAccidental(accid) {
    this.accidentalUpper = createAccidentalGlyph(accid, this.render_options.font_scale / 1.3,
      this.render_options.accidentalSpacing / 1.3);
    return this;
  }

  // Set the lower accidental for the ornament
  // VexFlowPatch: also a list of accidentals, see setUpperAccidental()
  setLowerAccidental(accid) {
    this.accidentalLower = createAccidentalGlyph(accid, this.render_options.font_scale / 1.3,
      this.render_options.accidentalSpacing / 1.3);
    return this;
  }

  // VexFlowPatch: the other notes at this time with ornaments or articulations on the side of this one: those of the other
  //   voices in the staff, which share this ornament's ModifierContext, and so the text lines that format() gave them (the
  //   articulations first, see ModifierContext.PREFORMAT, so an ornament is stacked outside the articulations of other notes)
  getOtherNotesOnSameSide() {
    const isTabNote = note => note.getCategory() === 'tabnotes';
    if (isTabNote(this.note)) {
      return [];
    }
    const context = this.getModifierContext();
    const modifiers = [...(context?.getModifiers('articulations') ?? []), ...(context?.getModifiers(Ornament.CATEGORY) ?? [])];
    return modifiers
      .filter(modifier => modifier.getPosition() === this.position && modifier.note !== this.note && !isTabNote(modifier.note))
      .map(modifier => modifier.note);
  }

  // VexFlowPatch: the box of the ornament with its accidentals as draw() renders it, e.g. for a slur that starts or ends at
  //   the note to keep its distance from it before drawing (see OSMD's GraphicalSlur): left and right from the centre of the
  //   note head, which draw() centres it on (getModifierStartXY()), unless it is delayed, top and bottom in the stave's
  //   coordinates
  getExtent() {
    // a note's ys follow the stave only when its voice draws it (see getRenderXY())
    this.note.setStave(this.note.getStave());
    const { y } = this.getRenderXY();
    const shift = this.delayed ? this.delayXShift : 0; // (set by getRenderXY())
    const stacked = this.delayed ? null : this.stackedGlyph;
    const width = Math.max(...[this.glyph, this.accidentalLower, this.accidentalUpper, stacked].filter(glyph => glyph)
      .map(glyph => glyph.getMetrics().width));
    const height = this.glyph.getMetrics().height + this.getAccidentalsHeight() + this.getStackedOrnamentHeight();
    return { left: shift - width / 2, right: shift + width / 2, top: y - height, bottom: y };
  }

  // Render ornament in position next to note.
  draw() {
    this.checkContext();

    if (!this.note || this.index == null) {
      throw new Vex.RERR('NoAttachedNote', "Can't draw Ornament without a note and index.");
    }

    this.setRendered();

    const ctx = this.context;
    let { x: glyphX, y: glyphY } = this.getRenderXY();
    const bottomY = glyphY; // VexFlowPatch: the ink's bottom (for layoutInk)

    L('Rendering ornament: ', this.ornament, glyphX, glyphY);

    // VexFlowPatch: the glyph and its accidental marks in a group (class vf-ornament, like VexFlow 4 and 5 draw them). An
    //   ornament of one shape, e.g. a trill without accidental marks, gets the group's class instead (<path class="vf-ornament">,
    //   see SVGContext.openGroup() with attrs.mergeIntoChild).
    ctx.openGroup('ornament', undefined, { mergeIntoChild: true });
    // VexFlowPatch: the second sign of a compound sign (setStackedOrnament()), below the note: under the ornament
    const stackedGlyph = this.delayed ? null : this.stackedGlyph;
    let stackedLeft;
    let stackedRight;
    if (stackedGlyph && this.position === Modifier.Position.BELOW) {
      stackedGlyph.render(ctx, glyphX, glyphY);
      glyphY -= this.getStackedOrnamentHeight();
    }
    if (stackedGlyph) {
      stackedLeft = glyphX - stackedGlyph.getMetrics().width / 2;
      stackedRight = glyphX + stackedGlyph.getMetrics().width / 2;
    }
    if (this.accidentalLower) {
      this.accidentalLower.render(ctx, glyphX, glyphY);
      if (this.lowerParentheses) {
        const size = this.accidentalLower.getMetrics();
        drawLevelEnclosure(ctx, 'parentheses', glyphX - size.width / 2, glyphY - size.height,
          glyphX + size.width / 2, glyphY, this.note.getStave().getSpacingBetweenLines());
      }
      glyphY -= this.accidentalLower.getMetrics().height;
      glyphY -= this.render_options.accidentalLowerPadding;
    }

    this.glyph.render(ctx, glyphX, glyphY);
    const glyphBottomY = glyphY;
    glyphY -= this.glyph.getMetrics().height;
    const glyphTopY = glyphY; // VexFlowPatch: the glyph's own top (for layoutInk.glyphTop)
    // VexFlowPatch: "(tr)", "[tr]": the editorial enclosure of the ornament (OSMD's OrnamentContainer.LevelEnclosure)
    //   (its ink reaches about half a staff space beyond the glyph: the gap, a parenthesis' bow, the line)
    const enclosureHalfWidth = this.levelEnclosure
      ? this.glyph.getMetrics().width / 2 + 0.5 * this.note.getStave().getSpacingBetweenLines() : 0;
    if (this.levelEnclosure) {
      const halfWidth = this.glyph.getMetrics().width / 2;
      drawLevelEnclosure(ctx, this.levelEnclosure, glyphX - halfWidth, glyphTopY, glyphX + halfWidth, glyphBottomY,
        this.note.getStave().getSpacingBetweenLines());
    }

    if (this.accidentalUpper) {
      glyphY -= this.render_options.accidentalUpperPadding;
      this.accidentalUpper.render(ctx, glyphX, glyphY);
      if (this.upperParentheses) {
        const size = this.accidentalUpper.getMetrics();
        drawLevelEnclosure(ctx, 'parentheses', glyphX - size.width / 2, glyphY - size.height,
          glyphX + size.width / 2, glyphY, this.note.getStave().getSpacingBetweenLines());
      }
    }

    // VexFlowPatch: record the ink of an ornament above or below the note (see slurClearanceYShift)
    if (this.position === Modifier.Position.ABOVE || this.position === Modifier.Position.BELOW) {
      const stave = this.note.getStave();
      const spacing = stave.getSpacingBetweenLines();
      const width = this.glyph.getMetrics().width;
      let top = glyphY;
      if (this.accidentalUpper) {
        top -= this.accidentalUpper.getMetrics().height;
      }
      // VexFlowPatch: the second sign of a compound sign (setStackedOrnament()), above the note: over the ornament (and an
      //   accidental mark over it)
      if (stackedGlyph && this.position === Modifier.Position.ABOVE) {
        top -= this.getStackedOrnamentGap();
        stackedGlyph.render(ctx, glyphX, top);
        top -= stackedGlyph.getMetrics().height;
      }
      // VexFlowPatch: a fermata or an aspiration of the note on this side goes beyond the ornament
      //   (Articulation.stackedOutsideOrnament), and the ornament's ink covers both
      // (with the enclosure: to the outside of its parentheses or brackets)
      const inkHalfWidth = Math.max(width / 2, enclosureHalfWidth);
      let ink = { left: glyphX - inkHalfWidth, right: glyphX + inkHalfWidth, top, bottom: bottomY };
      if (stackedGlyph) {
        ink.left = Math.min(ink.left, stackedLeft);
        ink.right = Math.max(ink.right, stackedRight);
      }
      // (without the raise over a slur as drawn, see getRenderXY())
      const slurShift = this.appliedSlurClearanceYShift ?? this.slurClearanceYShift;
      if (!this.delayed) {
        for (const articulation of this.note.getModifiers()) {
          if (articulation.getCategory() !== 'stackedarticulations' || articulation.getPosition() !== this.position) {
            continue;
          }
          const above = this.position === Modifier.Position.ABOVE;
          const edge = above ? ink.top - Ornament.STACKED_ARTICULATION_GAP * spacing
            : ink.bottom + Ornament.STACKED_ARTICULATION_GAP * spacing;
          const box = articulation.drawAt(ctx, glyphX, edge);
          // (VexFlowPatch: its ink alone, like the ornament's layoutInk below)
          articulation.stackedInk = {
            left: box.left - stave.getX(),
            right: box.right - stave.getX(),
            top: box.top - slurShift - stave.getYForLine(0),
            bottom: box.bottom - slurShift - stave.getYForLine(0),
          };
          ink = {
            left: Math.min(ink.left, box.left),
            right: Math.max(ink.right, box.right),
            top: Math.min(ink.top, box.top),
            bottom: Math.max(ink.bottom, box.bottom),
          };
        }
      }
      this.layoutInk = {
        left: ink.left - stave.getX(),
        right: ink.right - stave.getX(),
        top: ink.top - slurShift - stave.getYForLine(0),
        bottom: ink.bottom - slurShift - stave.getYForLine(0),
        // VexFlowPatch: the top of the glyph itself, without an accidental mark over it and the articulations stacked over it:
        //   a trill's wavy line goes through the glyph (Mozart K.313 I m137: the line was drawn at the ♮ over the tr)
        glyphTop: glyphTopY - slurShift - stave.getYForLine(0),
      };
      // VexFlowPatch: the y_shift the ink was drawn with (see Articulation.draw())
      this.layoutYShift = this.y_shift || 0;
    }
    ctx.closeGroup();
  }

  // VexFlowPatch: where draw() renders the ornament: the x of its centre and the y of its bottom, with its lower accidental
  //   (from draw(), to get it before drawing, see getExtent())
  getRenderXY() {
    const stemDir = this.note.getStemDirection();
    const stave = this.note.getStave();

    // Get stem extents
    const stemExtents = this.note.getStem().getExtents();
    let y = stemDir === StaveNote.STEM_DOWN ? stemExtents.baseY : stemExtents.topY;

    // TabNotes don't have stems attached to them. Tab stems are rendered
    // outside the stave.
    if (this.note.getCategory() === 'tabnotes') {
      if (this.note.hasStem()) {
        if (stemDir === StaveNote.STEM_DOWN) {
          y = stave.getYForTopText(this.text_line);
        }
      } else { // Without a stem
        y = stave.getYForTopText(this.text_line);
      }
    }

    const isPlacedOnNoteheadSide = stemDir === StaveNote.STEM_DOWN;
    const spacing = stave.getSpacingBetweenLines();
    let lineSpacing = 1;

    // Beamed stems are longer than quarter note stems, adjust accordingly
    if (!isPlacedOnNoteheadSide && this.note.beam) {
      lineSpacing += 0.5;
    }

    // VexFlowPatch: the text line of an ornament (see format()) is counted from the outermost of the notes at this time
    //   with ornaments on its side, i.e. of all voices in the staff (see getOtherNotesOnSameSide()), not only from its own
    //   note: e.g. the turn of a stem-down note, on text line 2, was drawn at the height of the mordent on text line 0
    //   above the stem of the stem-up note of another voice a second above, over it.
    const otherNotes = this.getOtherNotesOnSameSide();
    for (const note of otherNotes) {
      // a note's ys follow the stave only when its voice draws it (Voice.draw() sets the stave): a voice drawn after this
      //   one still has those of the previous draw, e.g. of the skyline's, where the stave was elsewhere
      note.setStave(note.getStave());
    }
    let topBaseY = y - spacing * lineSpacing;
    for (const note of otherNotes) {
      topBaseY = Math.min(topBaseY, getTopBaseY(note));
    }
    const glyphYBetweenLines = topBaseY - spacing * this.text_line;

    // Get initial coordinates for the modifier position
    const start = this.note.getModifierStartXY(this.position, this.index);
    let glyphX = start.x;
    const topTextY = stave.getYForTopText(this.text_line);
    let glyphY = Math.min(topTextY, glyphYBetweenLines);
    // VexFlowPatch: the note-relative place (without the top text position), for the raise over a slur below
    let noteRelativeY = glyphYBetweenLines;
    if (this.position === Modifier.Position.BELOW) {
      // VexFlowPatch: Place the entire ornament, including accidentals, below the stave and note.
      // Glyphs are drawn upwards from their bottom origin.
      let bottomBaseY = getBottomBaseY(this.note);
      for (const note of otherNotes) {
        bottomBaseY = Math.max(bottomBaseY, getBottomBaseY(note));
      }
      const height = this.glyph.getMetrics().height + this.getAccidentalsHeight() + this.getStackedOrnamentHeight();
      glyphY = Math.max(stave.getYForBottomText(this.text_line), bottomBaseY + spacing * this.text_line) + height;
      const headsBottom = this.getBetweenVoicesTop();
      if (headsBottom !== undefined) {
        glyphY = headsBottom + spacing * (Ornament.DELAYED_HEAD_GAP + this.text_line) + height;
      }
    }
    if (this.position === Modifier.Position.ABOVE && this.delayed) {
      const nextHeadTop = this.getNextHeadTopUnderDelayed(glyphX);
      if (nextHeadTop !== undefined) {
        glyphY = Math.min(glyphY, nextHeadTop - spacing * Ornament.DELAYED_HEAD_GAP);
        noteRelativeY = Math.min(noteRelativeY, nextHeadTop - spacing * Ornament.DELAYED_HEAD_GAP);
      }
    }
    if (this.position === Modifier.Position.ABOVE && !this.delayed) {
      // VexFlowPatch: keep the ornament over another voice's up stem that runs through it on this staff at this time.
      // Two voices on one pitch share a notehead; the other voice's stem then crosses an ornament written over the
      // down-stem voice, and a tremblement with a stroke through it reads as a pincé (Couperin III Prélude m8).
      const tickContext = this.note.getTickContext();
      const centre = glyphX + this.x_shift;
      const half = this.glyph.getMetrics().width / 2 + spacing * 0.2;
      for (const other of tickContext ? tickContext.getTickables() : []) {
        if (other === this.note || !(other instanceof StaveNote) || other.getStave() !== stave ||
            !other.hasStem() || other.getStemDirection() !== StaveNote.STEM_UP ||
            Math.abs(other.getStemX() - centre) > half) {
          continue;
        }
        // The other voice may not be drawn yet, so its ys can still be those of a stave position before the system
        // was placed: take its stem relative to its first notehead and put that head on this stave.
        const tip = other.getStem().getExtents().topY - other.getYs()[0] + stave.getYForNote(other.getKeyProps()[0].line);
        glyphY = Math.min(glyphY, tip - spacing * 0.4);
        noteRelativeY = Math.min(noteRelativeY, tip - spacing * 0.4);
      }
    }
    glyphY += this.y_shift;
    // VexFlowPatch: the raise over a slur moves the ornament's note-relative place. An ornament above at a raised top text
    //   position (over the default 1: the stave's, raised for a trill's wavy line over the slur: VexFlowMusicSheetCalculator
    //   .calculateWavyLineSkyBottomLine) goes only as far over it as that place goes: it was raised twice, over its wavy
    //   line (Berwald Op.2 m24·74, 81sabo bundle B5 11-07)
    let slurShift = this.slurClearanceYShift;
    if (this.position === Modifier.Position.ABOVE && slurShift < 0 && stave.options.top_text_position > 1 &&
        noteRelativeY > topTextY) {
      slurShift = Math.min(0, noteRelativeY + slurShift - topTextY);
    }
    this.appliedSlurClearanceYShift = slurShift;
    glyphY += slurShift;

    // Ajdust x position if ornament is delayed
    if (this.delayed) {
      let delayXShift = 0;
      if (this.delayXShift !== undefined) {
        delayXShift = this.delayXShift;
      } else {
        // VexFlowPatch: halfway to the next note of the voice, from tick context to tick context. glyphX (the note's
        // modifier x) is off the tick contexts' x by the stave's note start, which only nearly cancelled the half glyph
        // width inside a system: in a system's first measure the clef, key and time put the ornament left by half their
        // width (Bellini, Vanne m10, drawn left of its G4). The glyph is centred (origin 0.5). As in vexflow_dart.
        const voice = this.note.getVoice ? this.note.getVoice() : undefined;
        const tickables = voice ? voice.getTickables() : [];
        const index = tickables.indexOf(this.note);
        const next = index >= 0 ? tickables[index + 1] : undefined;
        const nextContext = next ? next.getTickContext() : TickContext.getNextContext(this.note.getTickContext());
        if (nextContext) {
          delayXShift += (nextContext.getX() - this.note.getTickContext().getX()) * 0.5;
        } else {
          delayXShift += (stave.x + stave.width - glyphX) * 0.5;
        }
        this.delayXShift = delayXShift;
      }
      glyphX += delayXShift;
    }
    return { x: glyphX, y: glyphY };
  }
}
