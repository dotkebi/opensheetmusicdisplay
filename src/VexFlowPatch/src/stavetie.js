// [VexFlow](http://vexflow.com) - Copyright (c) Mohit Muthanna 2010.
//
// ## Description
// This class implements varies types of ties between contiguous notes. The
// ties include: regular ties, hammer ons, pull offs, and slides.

import { Vex } from './vex';
import { Element } from './element';

export class StaveTie extends Element {
  constructor(notes, text) {
    /**
     * Notes is a struct that has:
     *
     *  {
     *    first_note: Note,
     *    last_note: Note,
     *    first_indices: [n1, n2, n3],
     *    last_indices: [n1, n2, n3]
     *  }
     *
     **/
    super();
    this.setAttribute('type', 'StaveTie');
    this.notes = notes;
    this.context = null;
    this.text = text;
    this.direction = null;

    this.render_options = {
      cp1: 8,      // Curve control point 1
      cp2: 12,      // Curve control point 2
      text_shift_x: 0,
      first_x_shift: 0,
      last_x_shift: 0,
      y_shift: 7,
      first_y_shift: 0, // VexFlowPatch: moves one end (px), e.g. to its note's stem end (OSMD's passTieOverInk())
      last_y_shift: 0,
      tie_spacing: 0,
      curve_lift: 0, // moves both control points out, see curveLift()
      curve_by_length: true, // control points from the tie's length (StaveTie.curveControlPoints) instead of cp1/cp2
      font: { family: 'Arial', size: 10, style: '' },
    };

    this.font = this.render_options.font;
    this.setNotes(notes);
  }

  /**
   * Control points (cp1 inner, cp2 outer, in px from the line between the tie's ends; 10 px = 1 staff space) for a
   * tie of the given length (px). A quadratic curve bulges by half its control point offset, so the outer edge of
   * the tie rises by h = 0.36 + 0.082 x length staff spaces, between 0.4 and 1.5: a least-squares fit of ties measured
   * in Schumann, Myrthen Op. 25 (Breitkopf, RS 120 — lengths 1.5 to 23 spaces, heights 0.55 to 2.3). The tie keeps
   * VexFlow's thickness in the middle (cp2 - cp1 = 4 px, 0.2 spaces). The cap 1.5 lies above every measured tie up to
   * 11 spaces (fit 1.26) and keeps long held notes of an orchestral score from spreading its staves (the osmd-dart
   * Beethoven 5/IV golden grows 0.9 % in system height at 1.0, 2.0 % at 1.5, 2.8 % at 2.0).
   * Same formula as vexflow-dart StaveTie.curveControlPoints.
   */
  static curveControlPoints(length_px) {
    const height = Math.min(StaveTie.CURVE_MAX_HEIGHT, Math.max(StaveTie.CURVE_MIN_HEIGHT,
      StaveTie.CURVE_BASE_HEIGHT + StaveTie.CURVE_HEIGHT_PER_LENGTH * length_px));
    const cp2 = 2 * height;
    return [cp2 - 4, cp2];
  }

  setFont(font) { this.font = font; return this; }
  setDirection(direction) { this.direction = direction; return this; }

  /**
   * VexFlowPatch: Set the id of the note the tie starts at, which names the tie's SVG group "<id>-tie" (see renderTie()).
   * By default, the id of the first note. Needed for a tie without a first note, e.g. the part of a tie continued in the next system.
   *
   * @param {string} id The id of the start note (its getAttribute('id')).
   * @returns {StaveTie} this
   */
  setStartNoteId(id) { this.start_note_id = id; return this; }

  /**
   * Set the notes to attach this tie to.
   *
   * @param {!Object} notes The notes to tie up.
   */
  setNotes(notes) {
    if (!notes.first_note && !notes.last_note) {
      throw new Vex.RuntimeError(
        'BadArguments', 'Tie needs to have either first_note or last_note set.'
      );
    }

    if (!notes.first_indices) notes.first_indices = [0];
    if (!notes.last_indices) notes.last_indices = [0];

    if (notes.first_indices.length !== notes.last_indices.length) {
      throw new Vex.RuntimeError('BadArguments', 'Tied notes must have similar index sizes');
    }

    // Success. Lets grab 'em notes.
    this.first_note = notes.first_note;
    this.first_indices = notes.first_indices;
    this.last_note = notes.last_note;
    this.last_indices = notes.last_indices;
    return this;
  }

  /**
   * @return {boolean} Returns true if this is a partial bar.
   */
  isPartial() {
    return (!this.first_note || !this.last_note);
  }

  renderTie(params) {
    if (params.first_ys.length === 0 || params.last_ys.length === 0) {
      throw new Vex.RERR('BadArguments', 'No Y-values to render');
    }

    const ctx = this.context;
    let cp1 = this.render_options.cp1;
    let cp2 = this.render_options.cp2;

    if (this.render_options.curve_by_length && this.getAttribute('type') === 'StaveTie') {
      // The fixed control points (8 and 12, from VexFlow) make every tie bulge by about 0.6 staff spaces: a long
      // tie is almost a straight line on the staff (Schumann, Myrthen 3 m53), a short one hugs the noteheads
      // (Myrthen 24 m15). Arch it by its length, as in the engraved source (see StaveTie.curveControlPoints).
      [cp1, cp2] = StaveTie.curveControlPoints(Math.abs(params.last_x_px - params.first_x_px));
    } else if (Math.abs(params.last_x_px - params.first_x_px) < 10) {
      cp1 = 2; cp2 = 8;
    }
    // VexFlowPatch: a tie may move both control points out to pass ink between its ends (GraceNoteGroup's arc over
    //   its main note's accidental, see curveLift()). 0 keeps the curve.
    const lift = this.curveLift(params, cp1);
    cp1 += lift;
    cp2 += lift;

    const first_x_shift = this.render_options.first_x_shift;
    const last_x_shift = this.render_options.last_x_shift;
    const y_shift = this.render_options.y_shift * params.direction;

    for (let i = 0; i < this.first_indices.length; ++i) {
      const cp_x = ((params.last_x_px + last_x_shift) +
          (params.first_x_px + first_x_shift)) / 2;
      const first_y_px = params.first_ys[this.first_indices[i]] + y_shift + (this.render_options.first_y_shift || 0);
      const last_y_px = params.last_ys[this.last_indices[i]] + y_shift + (this.render_options.last_y_shift || 0);

      if (isNaN(first_y_px) || isNaN(last_y_px)) {
        throw new Vex.RERR('BadArguments', 'Bad indices for tie rendering.');
      }

      const top_cp_y = ((first_y_px + last_y_px) / 2) + (cp1 * params.direction);
      const bottom_cp_y = ((first_y_px + last_y_px) / 2) + (cp2 * params.direction);

      // VexFlowPatch: name the group after the note the tie starts at (setStartNoteId(), by default the first note), so that the
      //   note can find its tie (e.g. OSMD's VexFlowGraphicalNote.getTieSVGs()). Without either, the group gets no id, instead of
      //   "vf-undefined-tie", which every tie without a first note got, e.g. the part of a tie continued in the next system.
      const start_note_id = this.start_note_id ?? this.first_note?.getAttribute('id');
      const id = start_note_id ? start_note_id + '-tie' : undefined;
      this.setAttribute('el', ctx.openGroup('stavetie', id));
      if (this.render_options.line_type) {
        // VexFlowPatch: a dashed or dotted tie (OSMD's CurveLineType, MusicXML line-type) is one stroked curve between the
        //   filled one's edges, as OSMD's DashedCurve: dots of 1.7 px 4.2 apart, or dashes of 5.5 with gaps of 3.5 (1.2 thick).
        const dotted = this.render_options.line_type === 'dotted';
        const mid_cp_y = ((first_y_px + last_y_px) / 2) + ((cp1 + cp2) / 2 * params.direction);
        ctx.beginPath();
        ctx.moveTo(params.first_x_px + first_x_shift, first_y_px);
        ctx.quadraticCurveTo(cp_x, mid_cp_y, params.last_x_px + last_x_shift, last_y_px);
        const lineWidth = ctx.lineWidth;
        ctx.setLineWidth(dotted ? 1.7 : 1.2);
        const dash = dotted ? [0.01, 4.2] : [5.5, 3.5];
        if (typeof ctx.create === 'function') {
          ctx.stroke({ 'stroke-dasharray': dash.join(' '), 'stroke-linecap': dotted ? 'round' : 'butt' });
        } else {
          ctx.setLineDash(dash);
          ctx.setLineCap(dotted ? 'round' : 'butt');
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.setLineCap('butt');
        }
        ctx.setLineWidth(lineWidth ?? 1);
        ctx.closeGroup();
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(params.first_x_px + first_x_shift, first_y_px);
      ctx.quadraticCurveTo(cp_x, top_cp_y, params.last_x_px + last_x_shift, last_y_px);
      ctx.quadraticCurveTo(cp_x, bottom_cp_y, params.first_x_px + first_x_shift, first_y_px);
      ctx.closePath();
      ctx.fill();
      ctx.closeGroup();
    }
  }

  /**
   * VexFlowPatch: how far (px) both control points move out beyond cp1 (inner) and cp2 for the tie of renderTie()'s params.
   * render_options.curve_lift here (0 unless OSMD's VexFlowMeasure.liftTieOverBeams() sets it); GraceNoteGroup's arc moves
   * them out past its main note's accidental.
   */
  curveLift(params, cp1) { return this.render_options.curve_lift; }

  renderText(first_x_px, last_x_px) {
    if (!this.text) return;
    // VexFlowPatch: set the font before measuring the text, which was measured in the context's current font,
    //   left over from what was drawn before (e.g. a canvas' default 10px sans-serif), and not centered.
    this.context.save();
    this.context.setFont(this.font.family, this.font.size, this.font.style);
    let center_x = (first_x_px + last_x_px) / 2;
    center_x -= this.context.measureText(this.text).width / 2;

    this.context.fillText(
      this.text,
      center_x + this.render_options.text_shift_x,
      (this.first_note || this.last_note).getStave().getYForTopText() - 1
    );
    this.context.restore();
  }

  draw() {
    this.checkContext();
    this.setRendered();

    const first_note = this.first_note;
    const last_note = this.last_note;

    let first_x_px;
    let last_x_px;
    let first_ys;
    let last_ys;
    let stem_direction;
    if (first_note) {
      first_x_px = first_note.getTieRightX() + this.render_options.tie_spacing;
      stem_direction = first_note.getStemDirection();
      first_ys = first_note.getYs();
    } else {
      first_x_px = last_note.getStave().getTieStartX();
      first_ys = last_note.getYs();
      this.first_indices = this.last_indices;
    }

    if (last_note) {
      last_x_px = last_note.getTieLeftX() + this.render_options.tie_spacing;
      stem_direction = last_note.getStemDirection();
      last_ys = last_note.getYs();
    } else {
      // VexFlowPatch: render_options.open_length (px): a tie of that length from the note, e.g. of a note let ring,
      //   instead of one to the end of the stave
      last_x_px = this.render_options.open_length > 0 ?
        first_x_px + this.render_options.open_length : first_note.getStave().getTieEndX();
      last_ys = first_note.getYs();
      this.last_indices = this.first_indices;
    }

    if (this.direction) {
      stem_direction = this.direction;
    }

    this.renderTie({
      first_x_px,
      last_x_px,
      first_ys,
      last_ys,
      direction: stem_direction,
    });

    this.renderText(first_x_px, last_x_px);
    return true;
  }
}

// Tie arch by length (px; 10 px = 1 staff space), see StaveTie.curveControlPoints.
StaveTie.CURVE_BASE_HEIGHT = 3.6;
StaveTie.CURVE_HEIGHT_PER_LENGTH = 0.082;
StaveTie.CURVE_MIN_HEIGHT = 4;
StaveTie.CURVE_MAX_HEIGHT = 15;
