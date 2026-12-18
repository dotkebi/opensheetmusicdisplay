// [VexFlow](http://vexflow.com) - Copyright (c) Mohit Muthanna 2010.
// Author: Mike Corrigan <corrigan@gmail.com>
//
// This class implements tremolo notation.

import { Vex } from './vex';
import { Modifier } from './modifier';
import { Glyph } from './glyph';
import { GraceNote } from './gracenote';

export class Tremolo extends Modifier {
  static get CATEGORY() { return 'tremolo'; }
  static get YOFFSETSTEMUP() { return -9; }
  static get YOFFSETSTEMDOWN() { return -21; }
  static get XOFFSETSTEMUP() { return 6; }
  static get XOFFSETSTEMDOWN() { return -2; }
  constructor(num) {
    super();
    this.setAttribute('type', 'Tremolo');

    this.num = num;
    this.note = null;
    this.index = null;
    this.position = Modifier.Position.CENTER;
    this.code = 'v74';

    this.y_spacing_scale = 1;
    this.extra_stroke_scale = 1;
    this.y_offset_for_beam = 5;
  }

  getCategory() { return Tremolo.CATEGORY; }

  draw() {
    this.checkContext();

    if (!(this.note && this.index != null)) {
      throw new Vex.RERR('NoAttachedNote', "Can't draw Tremolo without a note and index.");
    }

    this.setRendered();
    const stemDirection = this.note.getStemDirection();
    // VexFlowPatch: add y_spacing_scale
    this.y_spacing = 4 * stemDirection * this.y_spacing_scale;
    const start = this.note.getModifierStartXY(this.position, this.index);
    // VexFlowPatch: the strokes cross the stem, which moves with a note moved aside from another voice's note (x_shift),
    //   but getModifierStartXY() has no case for the CENTER position (undefined here), so it gives the unmoved x.
    let x = start.x + this.note.getXShift();
    let y = this.note.stem.getExtents().topY;
    let scale = this.note.getCategory() === 'gracenotes' ? GraceNote.SCALE : 1;
    // VexFlowPatch: add extra stroke scale
    scale *= this.extra_stroke_scale;
    if (stemDirection < 0) {
      y += Tremolo.YOFFSETSTEMDOWN * scale;
    } else {
      y += Tremolo.YOFFSETSTEMUP * scale;
    }
    if (this.note.beam) {
      y += this.y_offset_for_beam * stemDirection;
    }

    this.font = {
      family: 'Arial',
      size: 16 * scale,
      weight: '',
    };

    this.render_options = {
      font_scale: 35 * scale,
      stroke_px: 3,
      stroke_spacing: 10 * scale,
    };

    x += stemDirection < 0 ? Tremolo.XOFFSETSTEMDOWN : Tremolo.XOFFSETSTEMUP;
    // VexFlowPatch: the strokes in a group (class vf-tremolo). A tremolo of one stroke gets the group's class instead
    //   (<path class="vf-tremolo">, see SVGContext.openGroup() with attrs.mergeIntoChild). The element is kept as the
    //   attribute 'el' (undefined for a canvas), and where the strokes were drawn as drawnInk ({left, top, right, bottom}
    //   in px, like Articulation.drawnInk): the outline boxes of the strokes.
    const stroke = Glyph.outlineBox(this.code, this.render_options.font_scale);
    const firstY = y;
    this.context.openGroup('tremolo', undefined, { mergeIntoChild: true });
    for (let i = 0; i < this.num; ++i) {
      Glyph.renderGlyph(this.context, x, y, this.render_options.font_scale, this.code);
      y += this.y_spacing;
    }
    this.setAttribute('el', this.context.closeGroup());
    const lastY = y - this.y_spacing;
    this.drawnInk = this.num > 0 ? {
      left: x + stroke.getX(),
      top: Math.min(firstY, lastY) + stroke.getY(),
      right: x + stroke.getX() + stroke.getW(),
      bottom: Math.max(firstY, lastY) + stroke.getY() + stroke.getH(),
    } : undefined;
  }
}
