// [VexFlow](http://vexflow.com) - Copyright (c) Mohit Muthanna 2010.
// Author: Larry Kuhns.
//
// ## Description
//
// This file implements articulations and accents as modifiers that can be
// attached to notes. The complete list of articulations is available in
// `tables.js` under `Vex.Flow.articulationCodes`.
//
// See `tests/articulation_tests.js` for usage examples.

import { Vex } from './vex';
import { Flow } from './tables';
import { Modifier } from './modifier';
import { Glyph } from './glyph';
import { Stem } from './stem';
import { TickContext } from './tickcontext';
import { drawLevelEnclosure } from './ornament';

// To enable logging for this class. Set `Vex.Flow.Articulation.DEBUG` to `true`.
function L(...args) { if (Articulation.DEBUG) Vex.L('Vex.Flow.Articulation', args); }

// VexFlowPatch: the tick breath mark (<breath-mark>tick, 'abrv'), which VexFlow's font doesn't have: a check mark drawn
//   from this outline (OSMD's own, not a font's), the size and baseline of the SMuFL breathMarkTick the app draws (about
//   1.5 by 1.5 staff spaces at font_scale 38, its bottom on the baseline): a short left arm down to the point and a long
//   thin right arm up. Font units as VexFlow's font (resolution 1000, y up).
const OSMD_BREATH_TICK = 'osmdBreathMarkTick';
const OSMD_BREATH_TICK_FONT = {
  resolution: 1000,
  glyphs: {
    [OSMD_BREATH_TICK]: {
      x_min: 0, x_max: 540, ha: 540,
      o: 'm 0 300 l 45 335 l 170 95 l 505 540 l 540 520 l 185 0 l 150 0 l 0 300',
    },
  },
};

const { ABOVE, BELOW } = Modifier.Position;

// VexFlowPatch: articulations of one note closer than the first (staff spaces) are parted by the second, see
//   beyondInnerArticulations()
const INNER_ARTICULATION_TOUCH = 0.05;
const INNER_ARTICULATION_GAP = 0.3;

const roundToNearestHalf = (mathFn, value) => mathFn(value / 0.5) * 0.5;

// This includes both staff and ledger lines
const isWithinLines = (line, position) => position === ABOVE ? line <= 5 : line >= 1;

const getRoundingFunction = (line, position) => {
  if (isWithinLines(line, position)) {
    if (position === ABOVE) {
      return Math.ceil;
    } else {
      return Math.floor;
    }
  } else {
    return Math.round;
  }
};

const snapLineToStaff = (canSitBetweenLines, line, position, offsetDirection) => {
  // Initially, snap to nearest staff line or space
  const snappedLine = roundToNearestHalf(getRoundingFunction(line, position), line);
  const canSnapToStaffSpace = canSitBetweenLines && isWithinLines(snappedLine, position);
  const onStaffLine = snappedLine % 1 === 0;

  if (canSnapToStaffSpace && onStaffLine) {
    const HALF_STAFF_SPACE = 0.5;
    return snappedLine + (HALF_STAFF_SPACE * -offsetDirection);
  } else {
    return snappedLine;
  }
};

const isStaveNote = (note) => {
  const noteCategory = note.getCategory();
  return noteCategory === 'stavenotes' || noteCategory === 'gracenotes';
};

const getTopY = (note, textLine) => {
  const stave = note.getStave();
  const stemDirection = note.getStemDirection();
  const { topY: stemTipY, baseY: stemBaseY } = note.getStemExtents();

  if (isStaveNote(note)) {
    if (note.hasStem()) {
      if (stemDirection === Stem.UP) {
        return stemTipY;
      } else {
        return stemBaseY;
      }
    } else {
      return Math.min(...note.getYs());
    }
  } else if (note.getCategory() === 'tabnotes') {
    if (note.hasStem()) {
      if (stemDirection === Stem.UP) {
        return stemTipY;
      } else {
        return stave.getYForTopText(textLine);
      }
    } else {
      return stave.getYForTopText(textLine);
    }
  } else {
    throw new Vex.RERR(
      'UnknownCategory', 'Only can get the top and bottom ys of stavenotes and tabnotes'
    );
  }
};

const getBottomY = (note, textLine) => {
  const stave = note.getStave();
  const stemDirection = note.getStemDirection();
  const { topY: stemTipY, baseY: stemBaseY } = note.getStemExtents();

  if (isStaveNote(note)) {
    if (note.hasStem()) {
      if (stemDirection === Stem.UP) {
        return stemBaseY;
      } else {
        return stemTipY;
      }
    } else {
      return Math.max(...note.getYs());
    }
  } else if (note.getCategory() === 'tabnotes') {
    if (note.hasStem()) {
      if (stemDirection === Stem.UP) {
        return stave.getYForBottomText(textLine);
      } else {
        return stemTipY;
      }
    } else {
      return stave.getYForBottomText(textLine);
    }
  } else {
    throw new Vex.RERR(
      'UnknownCategory', 'Only can get the top and bottom ys of stavenotes and tabnotes'
    );
  }
};

// Gets the initial offset of the articulation from the y value of the starting position.
// This is required because the top/bottom text positions already have spacing applied to
// provide a "visually pleasent" default position. However the y values provided from
// the stavenote's top/bottom do *not* have any pre-applied spacing. This function
// normalizes this asymmetry.
const getInitialOffset = (note, position) => {
  const isOnStemTip = (
    (position === ABOVE && note.getStemDirection() === Stem.UP) ||
    (position === BELOW && note.getStemDirection() === Stem.DOWN)
  );

  if (isStaveNote(note)) {
    if (note.hasStem() && isOnStemTip) {
      return 0.5;
    } else {
      // this amount is larger than the stem-tip offset because we start from
      // the center of the notehead
      return 1;
    }
  } else {
    if (note.hasStem() && isOnStemTip) {
      return 1;
    } else {
      return 0;
    }
  }
};

// VexFlowPatch: the y of a fermata at a rest, kept half a space clear of the rest's glyph: getTopY() and getBottomY() give the
//   rest's line, and a quarter rest reaches 1.5 spaces to both sides of it (a 64th rest more), so the fermata of a rest out
//   of the middle of the staff, e.g. above another voice's rest, was drawn on it (Franck, Violin Sonata III, piano m13, m16,
//   m21; Brahms, Violin Concerto II, m63).
const clearOfRest = (type, note, position, y) => {
  if ((type !== 'a@a' && type !== 'a@u') || !isStaveNote(note) || !note.isRest() || note.osmdInvisible) return y;
  const [head] = note.note_heads;
  const box = Glyph.outlineBox(head.glyph_code, head.render_options.glyph_font_scale);
  const gap = note.getStave().getSpacingBetweenLines() / 2;
  const top = note.getYs()[0] + box.getY();
  return position === ABOVE ? Math.min(y, top - gap) : Math.max(y, top + box.getH() + gap);
};

export class Articulation extends Modifier {
  static get CATEGORY() { return 'articulations'; }
  static get INITIAL_OFFSET() { return -0.5; }

  // FIXME:
  // Most of the complex formatting logic (ie: snapping to space) is
  // actually done in .render(). But that logic belongs in this method.
  //
  // Unfortunately, this isn't possible because, by this point, stem lengths
  // have not yet been finalized. Finalized stem lengths are required to determine the
  // initial position of any stem-side articulation.
  //
  // This indicates that all objects should have their stave set before being
  // formatted. It can't be an optional if you want accurate vertical positioning.
  // Consistently positioned articulations that play nice with other modifiers
  // won't be possible until we stop relying on render-time formatting.
  //
  // Ideally, when this function has completed, the vertical articulation positions
  // should be ready to render without further adjustment. But the current state
  // is far from this ideal.
  static format(articulations, state) {
    if (!articulations || articulations.length === 0) return false;

    const isAbove = artic => artic.getPosition() === ABOVE;
    const isBelow = artic => artic.getPosition() === BELOW;
    const margin = 0.5;
    const getIncrement = (articulation, line, position) =>
      roundToNearestHalf(
        getRoundingFunction(line, position),
        (articulation.glyph.getMetrics().height / 10) + margin
      );

    articulations
      .filter(isAbove)
      .forEach(articulation => {
        articulation.setTextLine(state.top_text_line);
        state.top_text_line += getIncrement(articulation, state.top_text_line, ABOVE);
      });

    articulations
      .filter(isBelow)
      .forEach(articulation => {
        articulation.setTextLine(state.text_line);
        state.text_line += getIncrement(articulation, state.text_line, BELOW);
      });

    // VexFlowPatch: (a fermata in parentheses is wider by them, 0.61 staff spaces on each side, see drawParentheses())
    const width = articulations
      .map(articulation => articulation.getWidth() + (articulation.parentheses ? 12.2 : 0))
      .reduce((maxWidth, articWidth) => Math.max(articWidth, maxWidth));

    state.left_shift += width / 2;
    state.right_shift += width / 2;
    return true;
  }

  static easyScoreHook({ articulations }, note, builder) {
    if (!articulations) return;

    const articNameToCode = {
      staccato: 'a.',
      tenuto: 'a-',
    };

    articulations
      .split(',')
      .map(articString => articString.trim().split('.'))
      .map(([name, position]) => {
        const artic = { type: articNameToCode[name] };
        if (position) artic.position = Modifier.PositionString[position];
        return builder.getFactory().Articulation(artic);
      })
      .map(artic => note.addModifier(0, artic));
  }

  // Create a new articulation of type `type`, which is an entry in
  // `Vex.Flow.articulationCodes` in `tables.js`.
  constructor(type) {
    super();
    this.setAttribute('type', 'Articulation');

    this.note = null;
    this.index = null;
    this.type = type;
    this.position = BELOW;
    this.render_options = {
      font_scale: 38,
    };

    //VexFlowPatch
    this.breathMarkDistance = 0.8; // % distance to next note or end of stave (0.8 = 80%)
    // VexFlowPatch: a fermata's raise over a slur above it, or an accent's move beyond a slur on its side, in pixels
    //   (VexFlowMusicSheetCalculator.layoutFermatasOverSlurs())
    this.slurClearanceYShift = 0;
    this.articulation = Flow.articulationCodes(this.type);
    if (this.isBreathMark()) { // breath mark. we could put this in tables.js:articulationCodes()
      // v6c: breathmarkcomma; 'abr|': the upbow breath mark (<breath-mark>upbow), the up-bow glyph v75;
      //   'abrv': the tick breath mark (<breath-mark>tick), OSMD's outline (OSMD_BREATH_TICK_FONT)
      const code = this.type === 'abr|' ? 'v75' : this.type === 'abrv' ? OSMD_BREATH_TICK : 'v6c';
      this.articulation = { code, between_lines: false };
    } else if (this.isCaesura()) {
      // VexFlowPatch: 'acs': the caesura (<caesura>), the two strokes v34, see isCaesura()
      this.articulation = { code: 'v34', between_lines: false };
    }
    if (!this.articulation) {
      throw new Vex.RERR('ArgumentError', `Articulation not found: ${this.type}`);
    }

    this.glyph = new Glyph(this.articulation.code, this.render_options.font_scale,
      this.type === 'abrv' ? { font: OSMD_BREATH_TICK_FONT } : undefined);

    // (the tick takes the comma's width in the spacing: it is drawn towards the next note like the comma, and its wider
    //   glyph moved notes onto another system, Leo, Dal tuo soglio luminoso; the app's spacing doesn't change either)
    this.setWidth(this.type === 'abrv' ? new Glyph('v6c', this.render_options.font_scale).getMetrics().width :
      this.glyph.getMetrics().width);
  }

  // VexFlowPatch: breath marks, 'abr' (comma), 'abr|' (upbow) and 'abrv' (tick)
  isBreathMark() { return this.type === 'abr' || this.type === 'abr|' || this.type === 'abrv'; }

  // VexFlowPatch: the caesura, 'acs': two strokes across the stave's top line, whatever its note's height and its position,
  //   between its note and the next one (or the end of the stave) like a breath mark (breathMarkDistance, clear of the
  //   next notes' stems). It isn't one of the articulations stacked at the note head: it has a category of its own
  //   (getCategory()), which the ModifierContext doesn't format, so it takes no text line there and no room in the
  //   spacing, and the slurs and tuplets that go beyond a note's articulations don't count it.
  isCaesura() { return this.type === 'acs'; }

  // VexFlowPatch: a fermata or an aspiration on the side of its note where the note has an ornament goes beyond the
  //   ornament (Couperin, Concerts royaux I Menuet en trio m8-9, IV Rigaudon m22, as in the 1722 print), see
  //   VexFlowConverter.stackOutsideOrnament(). It takes no text line (its category isn't formatted by the
  //   ModifierContext): the ornament keeps the place it has alone and draws it over its ink (ornament.js).
  //   A caesura is in the category 'caesuras', not formatted either (see isCaesura()).
  getCategory() {
    if (this.isCaesura()) return 'caesuras';
    return this.stackedOutsideOrnament ? 'stackedarticulations' : Articulation.CATEGORY;
  }

  // VexFlowPatch: the ornament on this side of the note that draws this articulation (see stackedOutsideOrnament)
  stackingOrnament() {
    if (!this.stackedOutsideOrnament || !this.note) return undefined;
    return this.note.getModifiers().find(modifier => modifier.getCategory() === 'ornaments' &&
      modifier.getPosition() === this.position && !modifier.delayed);
  }

  // VexFlowPatch: draws the articulation centred at x, its edge towards the ornament at edge; returns its ink
  drawAt(ctx, x, edge) {
    this.setContext(ctx);
    this.setRendered();
    const above = this.position === ABOVE;
    this.glyph.setOrigin(0.5, above ? 1 : 0);
    this.glyph.render(ctx, x, edge, this.type === 'av' && !above);
    const { width, height } = this.glyph.getMetrics();
    this.drawnInk = {
      left: x - width / 2,
      top: above ? edge - height : edge,
      right: x + width / 2,
      bottom: above ? edge : edge + height,
    };
    this.drawParentheses(ctx);
    return this.drawnInk;
  }

  // VexFlowPatch: "(𝄐)": the parentheses of an optional fermata (`parentheses`, OSMD's Articulation.parentheses) around
  //   the ink it was just drawn with, like an editorial ornament's "(tr)" (ornament.js drawLevelEnclosure()). drawnInk
  //   becomes the ink with them (in staff spaces: the gap 0.25, the line half 0.06, and 0.15 beyond top and bottom).
  drawParentheses(ctx) {
    if (!this.parentheses || !this.drawnInk || !this.note) return;
    const space = this.note.getStave().getSpacingBetweenLines();
    const { left, top, right, bottom } = this.drawnInk;
    drawLevelEnclosure(ctx, 'parentheses', left, top, right, bottom, space);
    this.parenthesesInk = {
      left: left - 0.31 * space, top: top - 0.15 * space, right: right + 0.31 * space, bottom: bottom + 0.15 * space,
    };
  }

  // VexFlowPatch: the top of the articulation's ink, in staff spaces from its stave's top line, as draw() would put it
  //   with the slur clearance shift `slurClearanceYShift` (px), snapped to the staff as there: an accent moved over a slur
  //   goes up by more than the shift when that puts it between half lines (Weber Op.74 III m135, the trill over it:
  //   VexFlowMusicSheetCalculator.raiseOverRaisedAccents()). Undefined before it is drawn. As in osmd-dart
  //   (VexFlowOtherVoicesArticulation.raisedInkTop).
  raisedInkTop(slurClearanceYShift) {
    const state = this.snapState;
    if (!state) return undefined;
    const position = this.position;
    const offsetDirection = position === ABOVE ? -1 : +1;
    let y = state.y + slurClearanceYShift;
    const articLine = (state.noteY - y) / state.staffSpace + state.noteLine;
    const snappedLine = snapLineToStaff(state.canSitBetweenLines, articLine, position, offsetDirection);
    const centred = isWithinLines(snappedLine, position);
    y += Math.abs(snappedLine - articLine) * state.staffSpace * offsetDirection;
    const top = centred ? y - state.height / 2 : position === ABOVE ? y - state.height : y;
    return top / state.staffSpace;
  }

  // VexFlowPatch: the top and bottom (px) of the ink draw() puts the articulation at, without the move beyond a slur
  //   (slurClearanceYShift): the tuplet number over (under) the notes goes beyond it (tuplet.js getYPosition()), not
  //   beyond the text lines format() counted, which add the lines from the note to the staff's outer line to an
  //   articulation that is drawn at the staff (Prokofiev, Violin Concerto No. 1 I, violin m58: the 3 over the up-bow of
  //   G3 7.4 spaces over the staff, the up-bow on it). Undefined for tablature and for an articulation the ornament beyond
  //   it draws. Same place as draw().
  inkYExtent() {
    const { note, index, position, glyph, articulation: { between_lines: canSitBetweenLines }, text_line: textLine } = this;
    if (!note || index == null || !note.getStave() || note.getCategory() === 'tabnotes' || this.stackingOrnament()) {
      return undefined;
    }
    const stave = note.getStave();
    const staffSpace = stave.getSpacingBetweenLines();
    const initialOffset = getInitialOffset(note, position);
    let y = position === ABOVE
      ? Math.min(canSitBetweenLines ? Infinity : stave.getYForTopText(Articulation.INITIAL_OFFSET),
        getTopY(note, textLine) - ((textLine + initialOffset) * staffSpace))
      : Math.max(canSitBetweenLines ? -Infinity : stave.getYForBottomText(Articulation.INITIAL_OFFSET),
        getBottomY(note, textLine) + ((textLine + initialOffset) * staffSpace));
    y = clearOfRest(this.type, note, position, y);
    if (this.y_shift) {
      y += this.y_shift;
    }
    const offsetDirection = position === ABOVE ? -1 : +1;
    const noteLine = note.getKeyProps()[index].line;
    const articLine = (note.getYs()[index] - y) / staffSpace + noteLine;
    const snappedLine = snapLineToStaff(canSitBetweenLines, articLine, position, offsetDirection);
    y += Math.abs(snappedLine - articLine) * staffSpace * offsetDirection;
    const { height } = glyph.getMetrics();
    const top = isWithinLines(snappedLine, position) ? y - height / 2 : position === ABOVE ? y - height : y;
    return { top, bottom: top + height };
  }

  // VexFlowPatch: the other articulations at this time on the side of this one: those of the other voices' notes in the
  //   staff, which share this articulation's ModifierContext, and so the text lines that format() gave its articulations
  getOtherArticulationsOnSameSide() {
    if (!isStaveNote(this.note)) {
      return [];
    }
    const articulations = this.getModifierContext()?.getModifiers(Articulation.CATEGORY) ?? [];
    return articulations.filter(articulation => articulation.getPosition() === this.position &&
      articulation.note !== this.note && isStaveNote(articulation.note));
  }

  // VexFlowPatch: whether this is a staccato or tenuto on the head side of its note, whose head is beside the heads of the
  //   other articulation's note and has none of them on this side of it in its own column
  standsBesideNoteOf(other) {
    const { note, position } = this;
    if (!this.articulation.between_lines || !isStaveNote(note) || !note.hasStem() ||
      (position === ABOVE) === (note.getStemDirection() === Stem.UP)) return false;
    const [begin, end] = [note.getNoteHeadBeginX(), note.getNoteHeadEndX()];
    const [otherBegin, otherEnd] = [other.note.getNoteHeadBeginX(), other.note.getNoteHeadEndX()];
    return Math.min(end, otherEnd) - Math.max(begin, otherBegin) < (end - begin) * 0.4;
  }

  // VexFlowPatch: the y from which the text line of this articulation is counted (see draw()): its note's stem tip or head
  //   with a distance, or, for an articulation that is moved out of the staff, the line it's moved to less its text line
  getTextLineBaseY() {
    const { note, position, text_line: textLine } = this;
    const stave = note.getStave();
    const staffSpace = stave.getSpacingBetweenLines();
    const sitsOutsideStaff = !this.articulation.between_lines || note.getCategory() === 'tabnotes';
    const initialOffset = getInitialOffset(note, position);
    if (position === ABOVE) {
      const baseY = getTopY(note, textLine) - initialOffset * staffSpace;
      return sitsOutsideStaff
        ? Math.min(stave.getYForTopText(Articulation.INITIAL_OFFSET) + textLine * staffSpace, baseY)
        : baseY;
    }
    const baseY = getBottomY(note, textLine) + initialOffset * staffSpace;
    return sitsOutsideStaff
      ? Math.max(stave.getYForBottomText(Articulation.INITIAL_OFFSET) - textLine * staffSpace, baseY)
      : baseY;
  }

  // Render articulation in position next to note.
  draw() {
    const {
      note, index, position, glyph,
      context: ctx,
    } = this;

    this.checkContext();

    if (!note || index == null) {
      throw new Vex.RERR('NoAttachedNote', "Can't draw Articulation without a note and index.");
    }
    // VexFlowPatch: drawn by the ornament beyond it (see stackedOutsideOrnament)
    if (this.stackingOrnament()) return;

    this.setRendered();

    const stave = note.getStave();

    // Articulations are centered over/under the note head.
    let { x } = note.getModifierStartXY(position, index);
    // VexFlowPatch: breath mark support
    if (this.isBreathMark() || this.isCaesura()) { // breath mark, caesura
      // placed by the distance to the next note's time (tick context), so not moved with a note moved aside from another
      //   voice's note (its x_shift, which getModifierStartXY() adds): that brought it closer to the next note, e.g. onto its stem
      if (isStaveNote(note)) {
        x -= note.getXShift();
      }
      const ownX = x; // (centred over its note, see below)
      let delayXShift = 0;
      // delay code similar to ornament.js delayed variable handling
      const noteTickContext = note.getTickContext();
      // VexFlowPatch: a caesura goes towards the next notes of its own staff (see nextContextOnStave())
      const nextContext = this.isCaesura()
        ? this.nextContextOnStave(noteTickContext)
        : TickContext.getNextContext(noteTickContext);
      const noteX = noteTickContext.getX();
      // TODO somehow for some samples there's a NextContext after the last note in the measure, see #1548,
      //   so we ignore it if its x value is smaller (further left).
      if (nextContext && nextContext.x > noteTickContext.x) {
          delayXShift = (nextContext.getX() - noteX) * this.breathMarkDistance;
      } else {
          const stave = note.getStave();
          delayXShift = (stave.getX() + stave.getWidth() - noteX + stave.start_x) * this.breathMarkDistance;
      }
      x += delayXShift;
      if (x > stave.end_x) {
        // fix for going beyond end of measure in certain cases (see #1548)
        //   TODO not sure why the metrics don't result in the correct x position, as we do consider end_x etc
        const noteXAbsolute = stave.start_x + noteX;
        x = noteXAbsolute + (stave.end_x - noteXAbsolute) * this.breathMarkDistance;
      }
      // VexFlowPatch: keep the mark off the stems of the next notes (Berwald, Konzertstück Op.2 m92: the comma, 80 % of the
      //   way to a high note with its stem down, was drawn on that stem, where it read as a dot): left of such a stem, a
      //   small gap away, at most back to the centre of its own note (where the app draws it).
      //   A caesura finds its place between its note and the next ones itself (see caesuraXBetween()).
      if (this.isCaesura()) {
        x = this.caesuraXBetween(x, ownX, nextContext && nextContext.x > noteTickContext.x ? nextContext : undefined);
      } else if (nextContext && nextContext.x > noteTickContext.x) {
        const half = glyph.getMetrics().width / 2;
        const gap = stave.getSpacingBetweenLines() * 0.2;
        const y = this.getRenderY();
        const top = y - glyph.getMetrics().height;
        for (const next of nextContext.getTickables()) {
          if (!next.hasStem || !next.hasStem() || !next.getStemExtents || next.getStave() !== stave) continue;
          // a note's ys follow the stave only when its voice draws it (see Ornament.getRenderXY())
          next.setStave(next.getStave());
          const stemX = next.getStemX();
          const { topY, baseY } = next.getStemExtents();
          const crossesStem = Math.abs(x - stemX) < half + gap;
          if (crossesStem && Math.min(topY, baseY) <= y && Math.max(topY, baseY) >= top) {
            x = Math.max(stemX - half - gap, ownX);
          }
        }
      }
    }
    const x_shift = this.getXShift();
    if (x_shift) {
      x += x_shift; // VexFlowPatch: support x_shift for breath_mark
    }
    const y = this.getRenderY();

    L(`Rendering articulation at (x: ${x}, y: ${y})`);

    // The font contains only the above-staff staccatissimo. Its point faces the note.
    glyph.render(ctx, x, y, this.type === 'av' && position === BELOW);
    // VexFlowPatch: where it was drawn (as drawAt() returns it)
    const { width, height } = glyph.getMetrics();
    const top = this.renderCentred ? y - height / 2 : position === ABOVE ? y - height : y;
    this.drawnInk = { left: x - width / 2, top, right: x + width / 2, bottom: top + height };
    this.drawParentheses(ctx);
    // VexFlowPatch: a fermata's (an inverted fermata's below) ink without its raise over (drop under) a slur, relative to the stave's left and top line (see
    //   VexFlowMeasure.FermataInk)
    //   An accent or a marcato (goesOutsideSlurs, VexFlowConverter) records it above or below its note, to go beyond a
    //   slur on its side (VexFlowMeasure.AccentInk).
    if ((this.type === 'a@a' && position === ABOVE) || (this.type === 'a@u' && position === BELOW) || this.goesOutsideSlurs) {
      this.layoutInk = {
        left: this.drawnInk.left - stave.getX(),
        right: this.drawnInk.right - stave.getX(),
        top: this.drawnInk.top - this.slurClearanceYShift - stave.getYForLine(0),
        bottom: this.drawnInk.bottom - this.slurClearanceYShift - stave.getYForLine(0),
      };
      // VexFlowPatch: the y_shift the ink was drawn with: a slur that starts or ends at the note may add to it afterwards
      //   (GraphicalSlur.placeArticulationsOutside()), see VexFlowMeasure.movedSinceLayout()
      this.layoutYShift = this.y_shift || 0;
    }
  }

  // VexFlowPatch: the next time at which the staff of this articulation's note has a note or rest. The times of a measure
  //   are those of all its staves: for a caesura after a long note the next one may be a short note of another
  //   instrument, right after its own note, and a caesura at a whole-measure rest has none in its staff (it goes
  //   towards the end of the stave then, as after the last note).
  nextContextOnStave(tickContext) {
    const stave = this.note.getStave();
    let next = TickContext.getNextContext(tickContext);
    while (next && !next.getTickables().some(tickable =>
      tickable.getStave && tickable.getStave() === stave && tickable.getCategory() !== 'ghostnotes')) {
      next = TickContext.getNextContext(next);
    }
    return next;
  }

  // VexFlowPatch: the x of a caesura between its note and the notes at the next time: wantedX (breathMarkDistance of the
  //   way, as a breath mark), but a small gap left of what the next notes have at its height (it lies across the top
  //   line): their stems, their heads and what stands before those (accidentals), a rest. 80 % of the way it touched
  //   the head of a note in the upper half of the staff, or the stem of a high note. After the last note (no
  //   nextContext) it stays as far left of the end of the stave (the barline).
  //   It stays as far right of what its own note has at that height (head, stem, or the rest it is at), at least at
  //   the note's centre ownX.
  //   Between notes too close for both it is centred in what room there is (it never widens the spacing).
  caesuraXBetween(wantedX, ownX, nextContext) {
    const { note, glyph } = this;
    const stave = note.getStave();
    const { width, height } = glyph.getMetrics();
    const space = stave.getSpacingBetweenLines();
    const distance = width / 2 + space * 0.2;
    const top = this.getRenderY() - height / 2; // (centred on its y, see getRenderY())
    const bottom = top + height;
    const stemAtItsHeight = (staveNote) => {
      if (!staveNote.hasStem || !staveNote.hasStem() || !staveNote.getStemExtents) return false;
      const { topY, baseY } = staveNote.getStemExtents();
      return Math.min(topY, baseY) <= bottom && Math.max(topY, baseY) >= top;
    };
    // (a rest shorter than a half rest reaches up to one and a half spaces from its line; a half or a whole rest is a
    //   bar at a line under the caesura)
    const headAtItsHeight = (staveNote) => {
      if (!staveNote.getNoteHeadBeginX) return false;
      const isRest = staveNote.isRest();
      if (isRest && staveNote.getTicks().value() >= Flow.RESOLUTION / 2) return false;
      const reach = isRest ? space * 1.5 : space / 2;
      return staveNote.getYs().some(headY => headY + reach >= top && headY - reach <= bottom);
    };

    let rightmost = wantedX;
    if (!nextContext) {
      rightmost = Math.min(rightmost, stave.end_x - distance);
    }
    for (const next of nextContext ? nextContext.getTickables() : []) {
      if (!next.getStave || next.getStave() !== stave) continue;
      // a note's ys follow the stave only when its voice draws it (see Ornament.getRenderXY())
      next.setStave(next.getStave());
      if (stemAtItsHeight(next)) {
        rightmost = Math.min(rightmost, next.getStemX() - distance);
      }
      if (headAtItsHeight(next)) {
        rightmost = Math.min(rightmost, next.getNoteHeadBeginX() - next.getMetrics().modLeftPx - distance);
      }
    }
    let leftmost = ownX;
    if (stemAtItsHeight(note)) {
      leftmost = Math.max(leftmost, note.getStemX() + distance);
    }
    if (headAtItsHeight(note)) {
      leftmost = Math.max(leftmost, note.getNoteHeadEndX() + distance);
    }
    if (rightmost >= leftmost) return rightmost;
    return (leftmost + rightmost) / 2;
  }

  // VexFlowPatch: the box of the glyph as draw() renders it, e.g. for a slur that starts or ends at the note to keep its distance
  //   from it before drawing (see OSMD's GraphicalSlur): left and right from the centre of the note head, which draw() centres
  //   the glyph on (getModifierStartXY(), not for a breath mark, which it places after the note), top and bottom in the stave's
  //   coordinates
  getExtent() {
    const { note, glyph } = this;
    // a note's ys follow the stave only when its voice draws it (see Ornament.getRenderXY())
    note.setStave(note.getStave());
    const top = this.getRenderY() + glyph.originShift.y + glyph.bbox.getY(); // (getRenderY() sets the glyph's origin)
    const left = this.getXShift() + glyph.originShift.x + glyph.bbox.getX();
    return { left, right: left + glyph.bbox.getW(), top, bottom: top + glyph.bbox.getH() };
  }

  // VexFlowPatch: the y at which draw() renders the glyph, with the glyph's origin set for it (from draw(), to get it before drawing)
  getRenderY() {
    const {
      note, index, position, glyph,
      articulation: { between_lines: canSitBetweenLines },
      text_line: textLine,
    } = this;
    const stave = note.getStave();
    // VexFlowPatch: a caesura is centred on the stave's top line (see isCaesura())
    if (this.isCaesura()) {
      glyph.setOrigin(0.5, 0.5);
      this.renderCentred = true;
      return stave.getYForLine(0);
    }
    const staffSpace = stave.getSpacingBetweenLines();
    const isTab = note.getCategory() === 'tabnotes';
    const shouldSitOutsideStaff = !canSitBetweenLines || isTab;

    const initialOffset = getInitialOffset(note, position);

    let y = {
      [ABOVE]: () => {
        glyph.setOrigin(0.5, 1);
        const y = getTopY(note, textLine) - ((textLine + initialOffset) * staffSpace);
        return shouldSitOutsideStaff
          ? Math.min(stave.getYForTopText(Articulation.INITIAL_OFFSET), y)
          : y;
      },
      [BELOW]: () => {
        glyph.setOrigin(0.5, 0);
        const y = getBottomY(note, textLine) + ((textLine + initialOffset) * staffSpace);
        return shouldSitOutsideStaff
          ? Math.max(stave.getYForBottomText(Articulation.INITIAL_OFFSET), y)
          : y;
      },
    }[position]();
    // VexFlowPatch: the text line of an articulation (see format()) is also counted from the bases of the articulations at
    //   this time on its side of the other voices' notes in the staff (see getTextLineBaseY()), not only from its own note:
    //   e.g. the fermata of a stem-down note, on text line 2, was drawn below the fermata on text line 0 above the stem of the
    //   stem-up note of another voice a second above, over it and that stem, and the fermatas of two whole notes low in the
    //   staff were both moved out of it to the same line.
    //   Not a staccato or tenuto at a head beside the other note (the two voices' heads don't lie over each other): it stays at
    //   its own head, as printed and as the app draws it (Rachmaninoff, Cello Sonata Op.19 I piano m46, m48: the tenuto of
    //   A5, left of F#5-F#6, went up beside the one over the stem of the octave).
    for (const other of this.getOtherArticulationsOnSameSide()) {
      if (this.standsBesideNoteOf(other)) continue;
      // a note's ys follow the stave only when its voice draws it (see Ornament.getRenderXY())
      other.note.setStave(other.note.getStave());
      y = position === ABOVE
        ? Math.min(y, other.getTextLineBaseY() - textLine * staffSpace)
        : Math.max(y, other.getTextLineBaseY() + textLine * staffSpace);
    }
    y = clearOfRest(this.type, note, position, y);
    // VexFlowPatch: respect modifier.y_shift
    if (this.y_shift) {
        y += this.y_shift;
    }
    y += this.slurClearanceYShift;

    let centred = false; // VexFlowPatch: (for drawnInk)
    if (!isTab) {
      const offsetDirection = position === ABOVE ? -1 : +1;
      const noteLine = isTab ? note.positions[index].str : note.getKeyProps()[index].line;
      const distanceFromNote = (note.getYs()[index] - y) / staffSpace;
      const articLine = distanceFromNote + noteLine;
      const snappedLine = snapLineToStaff(canSitBetweenLines, articLine, position, offsetDirection);
      // VexFlowPatch: what the place depends on, without the slur clearance shift, for raisedInkTop()
      this.snapState = {
        y: y - this.slurClearanceYShift - stave.getYForLine(0),
        noteY: note.getYs()[index] - stave.getYForLine(0),
        noteLine, canSitBetweenLines, staffSpace, height: glyph.getMetrics().height,
      };

      if (isWithinLines(snappedLine, position)) {
        glyph.setOrigin(0.5, 0.5);
        centred = true;
      }

      y += Math.abs(snappedLine - articLine) * staffSpace * offsetDirection;
    }
    this.renderCentred = centred; // VexFlowPatch: (for drawnInk, see draw())
    return this.beyondInnerArticulations(y, centred, staffSpace);
  }

  // VexFlowPatch: y, moved away from the note where the articulation would run into one drawn nearer to the note (of a lower
  //   text line). An accent goes out of the staff whatever its text line, and a tenuto after it, whose text line is counted
  //   from the note, was drawn on it: the two read as one sign (Bruch, Kol Nidrei, violoncello m42: accent and tenuto over
  //   C5). As the app stacks them.
  beyondInnerArticulations(y, centred, staffSpace) {
    const above = this.position === ABOVE;
    const { height } = this.glyph.getMetrics();
    const top = centred ? y - height / 2 : above ? y - height : y;
    let shift = 0;
    for (const other of this.note.getModifiers()) {
      if (other === this || other.getCategory() !== Articulation.CATEGORY || other.getPosition() !== this.position ||
        other.text_line >= this.text_line || !other.drawnInk) {
        continue;
      }
      const { top: otherTop, bottom: otherBottom } = other.drawnInk;
      if (top - INNER_ARTICULATION_TOUCH * staffSpace < otherBottom && top + height + INNER_ARTICULATION_TOUCH * staffSpace > otherTop) {
        shift = above
          ? Math.min(shift, otherTop - INNER_ARTICULATION_GAP * staffSpace - (top + height))
          : Math.max(shift, otherBottom + INNER_ARTICULATION_GAP * staffSpace - top);
      }
    }
    return y + shift;
  }
}
