// [VexFlow](http://vexflow.com) - Copyright (c) Mohit Muthanna 2010.
// Author Larry Kuhns 2011

import { StaveModifier } from './stavemodifier';

export class Volta extends StaveModifier {
  static get CATEGORY() { return 'voltas'; }
  // VexFlowPatch: the least distance (px) of the text from the hook's left edge
  static get MIN_TEXT_OFFSET() { return 4; }
  static get type() {
    return {
      NONE: 1,
      BEGIN: 2,
      MID: 3,
      END: 4,
      BEGIN_END: 5,
    };
  }

  constructor(type, number, x, y_shift) {
    super();
    this.setAttribute('type', 'Volta');
    this.volta = type;
    this.x = x;
    this.y_shift = y_shift;
    this.number = number;
    this.font = {
      family: 'sans-serif',
      size: 9,
      weight: 'bold',
    };
  }

  getCategory() { return Volta.CATEGORY; }
  setShiftY(y) { this.y_shift = y; return this; }

  draw(stave, x) {
    const ctx = stave.checkContext();
    this.setRendered();

    // VexFlowPatch: don't add x. already merged in Vexflow 3.x
    let width = stave.width - x; // don't add x offset to width
    const top_y = stave.getYForTopText(stave.options.num_lines) + this.y_shift;
    const vert_height = 1.5 * stave.options.spacing_between_lines_px;
    // VexFlowPatch: the hooks, the number and the line in a group (class vf-volta). A volta of one shape, the line of a
    //   volta's middle measure, gets the group's class instead (<rect class="vf-volta">), see SVGContext.openGroup() with
    //   attrs.mergeIntoChild.
    ctx.openGroup('volta', undefined, { mergeIntoChild: true });
    switch (this.volta) {
      case Volta.type.BEGIN:
        ctx.fillRect(this.x + x, top_y, 1, vert_height);
        break;
      case Volta.type.END:
        width -= 5;
        ctx.fillRect(this.x + x + width, top_y, 1, vert_height);
        break;
      case Volta.type.BEGIN_END:
        width -= 3;
        ctx.fillRect(this.x + x, top_y, 1, vert_height);
        ctx.fillRect(this.x + x + width, top_y, 1, vert_height);
        break;
      default:
        break;
    }
    // If the beginning of a volta, draw measure number
    if (this.volta === Volta.type.BEGIN || this.volta === Volta.type.BEGIN_END) {
      ctx.save();
      ctx.setFont(this.font.family, this.font.size, this.font.weight);
      // VexFlowPatch: the text centred over the hook's height as a square beside it, but never less than MIN_TEXT_OFFSET right of
      //   the hook: a longer text ("2nd.", "1st and 2nd verse.") lay across it. Same as vexflow-dart.
      const text = String(this.number);
      const metrics = ctx.measureText(text);
      const text_x = Math.max(Volta.MIN_TEXT_OFFSET, (vert_height - metrics.width) / 2);
      const ascent = metrics.actualBoundingBoxAscent !== undefined ? metrics.actualBoundingBoxAscent : this.font.size * 0.75;
      const descent = metrics.actualBoundingBoxDescent !== undefined ? metrics.actualBoundingBoxDescent : this.font.size * 0.25;
      ctx.fillText(text, this.x + x + text_x, top_y + (vert_height + ascent - descent) / 2);
      ctx.restore();
    }

    ctx.fillRect(this.x + x, top_y, width, 1);
    ctx.closeGroup();
    return this;
  }
}
