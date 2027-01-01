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

// VexFlowPatch: an <other-articulation>/ ('a/'): a thin stroke rising to the right, about one staff space wide and high,
//   placed as a staccato is. No font has it for an articulation; this outline is OSMD's own (font units as above).
//   Same as vexflow-dart's osmdSlash.
const OSMD_SLASH = 'osmdSlash';
const OSMD_SLASH_FONT = {
  resolution: 1000,
  glyphs: {
    [OSMD_SLASH]: { x_min: 0, x_max: 340, ha: 340, o: 'm 0 0 l 60 0 l 340 360 l 280 360 l 0 0' },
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

// VexFlowPatch: how much farther (staff spaces) a tenuto goes from its note beyond the staff where it would lie in the place
//   of a ledger line, one line from a head on a ledger line: it read as another ledger line of the note (Rachmaninoff, Cello
//   Sonata Op.19 IV piano m48, m221, m229: whole notes on A3 and C4 with a tenuto below). The print has it 1.3 from the
//   head's middle. Same as vexflow-dart's tenutoOffLedgerLine().
const TENUTO_LEDGER_LINE_SHIFT = 0.3;
const tenutoOffLedgerLine = (type, note, position, snappedLine) => {
  if (type !== 'a-' || snappedLine % 1 !== 0 || (position === ABOVE ? snappedLine <= 5 : snappedLine >= 1)) return 0;
  const lines = note.getKeyProps().map(({ line }) => line);
  const outermost = position === ABOVE ? Math.max(...lines) : Math.min(...lines);
  return Math.abs(snappedLine - outermost) <= 1 ? TENUTO_LEDGER_LINE_SHIFT : 0;
};

// VexFlowPatch: how much farther (staff spaces) an accent goes from its note inside the staff where it would lie in the space next
//   to the head's: a head and an accent are each about a space high, so they touched (Kalliwoda, Nocturnes Op.186 No.3 m41,
//   piano: the accent over the lower voice's F2). A note on a line has the accent one and a half spaces from it. Same as
//   vexflow-dart's accentOffHead().
const ACCENT_HEAD_SHIFT = 0.25;
const accentOffHead = (type, note, position, snappedLine) => {
  if (type !== 'a>' || snappedLine % 1 === 0 || snappedLine < 1 || snappedLine > 5) return 0;
  const lines = note.getKeyProps().map(({ line }) => line);
  const outermost = position === ABOVE ? Math.max(...lines) : Math.min(...lines);
  return Math.abs(snappedLine - outermost) === 1 ? ACCENT_HEAD_SHIFT : 0;
};

const furtherFromHead = (type, note, position, snappedLine) =>
  tenutoOffLedgerLine(type, note, position, snappedLine) + accentOffHead(type, note, position, snappedLine);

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
        (articulation.getRowHeight() / 10) + margin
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

    // VexFlowPatch: (a fermata in parentheses is wider by them, 0.61 staff spaces on each side, see drawParentheses(); a
    //   breath mark isn't at its note)
    const width = articulations
      .map(articulation => articulation.getWidth() + (articulation.parentheses && !articulation.isBreathMark() ? 12.2 : 0))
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
    // VexFlowPatch: the other bowings of a row of several on one side of the note, on its first one, see drawRow()
    this.rowFollowers = [];
    this.inRowOf = undefined; // (on the others: the first one)
    this.articulation = Flow.articulationCodes(this.type);
    if (this.isBreathMark()) { // breath mark. we could put this in tables.js:articulationCodes()
      // v6c: breathmarkcomma; 'abr|': the upbow breath mark (<breath-mark>upbow), the up-bow glyph v75;
      //   'abrv': the tick breath mark (<breath-mark>tick), OSMD's outline (OSMD_BREATH_TICK_FONT)
      const code = this.type === 'abr|' ? 'v75' : this.type === 'abrv' ? OSMD_BREATH_TICK : 'v6c';
      this.articulation = { code, between_lines: false };
    } else if (this.isCaesura()) {
      // VexFlowPatch: 'acs': the caesura (<caesura>), the two strokes v34, see isCaesura()
      this.articulation = { code: 'v34', between_lines: false };
    } else if (this.type === 'a/') {
      this.articulation = { code: OSMD_SLASH, between_lines: true }; // see OSMD_SLASH_FONT
    }
    if (!this.articulation) {
      throw new Vex.RERR('ArgumentError', `Articulation not found: ${this.type}`);
    }

    this.glyph = new Glyph(this.articulation.code, this.render_options.font_scale,
      this.type === 'abrv' ? { font: OSMD_BREATH_TICK_FONT } : this.type === 'a/' ? { font: OSMD_SLASH_FONT } : undefined);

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
    if (this.inRowOf) return 'rowarticulations'; // (not formatted either: drawn by the first one of the row, see drawRow())
    return this.stackedOutsideOrnament ? 'stackedarticulations' : Articulation.CATEGORY;
  }

  // VexFlowPatch: the ornament on this side of the note that draws this articulation (see stackedOutsideOrnament)
  stackingOrnament() {
    if (!this.stackedOutsideOrnament || !this.note) return undefined;
    return this.note.getModifiers().find(modifier => modifier.getCategory() === 'ornaments' &&
      modifier.getPosition() === this.position && !modifier.delayed);
  }

  // VexFlowPatch: several bowings on one side of one note (the bow changes of a long note: Haydn, Cello Concerto in D,
  //   Hob. VIIb:2 I m70, m142) stand side by side, from left to right in the order of the XML, the first one centred on the
  //   note. Stacked one over the other, as articulations are, they read as one sign from the bottom up. Where the note has
  //   an ornament on that side (a long trill) a row the XML places there goes beyond it, as printed over the trills of the
  //   Haydn (stackedOutsideOrnament); one without a placement stays between them, like a single bowing (Stamitz, Viola
  //   Concerto in D, Op. 1 m267, Breitkopf).
  //   The first bowing draws the others (rowFollowers) to the right of its own ink, their bottoms on a line. As osmd-dart
  //   (VexFlowBowRow).
  static get ROW_GAP() { return 0.4; } // between two bowings, in staff spaces

  addToRow(articulation) {
    articulation.inRowOf = this;
    this.rowFollowers.push(articulation);
    return this;
  }

  // VexFlowPatch: the height of the glyph, or of the highest one of its row (for the text lines it takes)
  getRowHeight() {
    return Math.max(...[this, ...this.rowFollowers].map(articulation => articulation.glyph.getMetrics().height));
  }

  // VexFlowPatch: draws the rowFollowers beside this articulation, drawn at drawnInk; returns the ink of the row (rowInk)
  drawRow(ctx) {
    let row = this.drawnInk;
    const gap = Articulation.ROW_GAP * this.note.getStave().getSpacingBetweenLines();
    for (const articulation of this.rowFollowers) {
      const { width, height } = articulation.glyph.getMetrics();
      const left = row.right + gap;
      const bottom = this.drawnInk.bottom;
      articulation.setContext(ctx);
      articulation.setRendered();
      articulation.glyph.setOrigin(0.5, 1);
      articulation.glyph.render(ctx, left + width / 2, bottom);
      articulation.drawnInk = { left, top: bottom - height, right: left + width, bottom };
      row = { left: row.left, top: Math.min(row.top, bottom - height), right: left + width, bottom: row.bottom };
    }
    this.rowInk = row;
    return row;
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
    return this.drawRow(ctx);
  }

  // VexFlowPatch: "(𝄐)", "(,)": the parentheses of an optional fermata or an editorial breath mark (`parentheses`, OSMD's
  //   Articulation.parentheses) around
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
    if (slurClearanceYShift) y += this.ownHeadShift(state) * state.staffSpace * offsetDirection;
    const articLine = (state.noteY - y) / state.staffSpace + state.noteLine;
    const snappedLine = snapLineToStaff(state.canSitBetweenLines, articLine, position, offsetDirection);
    const centred = isWithinLines(snappedLine, position);
    y += (Math.abs(snappedLine - articLine) + furtherFromHead(this.type, this.note, position, snappedLine)) *
      state.staffSpace * offsetDirection;
    const top = centred ? y - state.height / 2 : position === ABOVE ? y - state.height : y;
    return top / state.staffSpace;
  }

  // VexFlowPatch: accentOffHead() where the accent stands without the slur clearance shift: the shift over a slur is counted from
  //   there, though the accent isn't next to its note any more.
  ownHeadShift({ y, noteY, staffSpace, noteLine, canSitBetweenLines }) {
    const offsetDirection = this.position === ABOVE ? -1 : +1;
    const line = (noteY - y) / staffSpace + noteLine;
    return accentOffHead(this.type, this.note, this.position, snapLineToStaff(canSitBetweenLines, line, this.position, offsetDirection));
  }

  // VexFlowPatch: the top and bottom (px) of the ink draw() puts the articulation at, without the move beyond a slur
  //   (slurClearanceYShift): the tuplet number over (under) the notes goes beyond it (tuplet.js getYPosition()), not
  //   beyond the text lines format() counted, which add the lines from the note to the staff's outer line to an
  //   articulation that is drawn at the staff (Prokofiev, Violin Concerto No. 1 I, violin m58: the 3 over the up-bow of
  //   G3 7.4 spaces over the staff, the up-bow on it). Undefined for tablature and for an articulation the ornament beyond
  //   it draws. Same place as draw().
  inkYExtent() {
    const { note, index, position, glyph, articulation: { between_lines: canSitBetweenLines } } = this;
    const textLine = this.textLineAtOwnHead ?? this.text_line;
    if (!note || index == null || !note.getStave() || note.getCategory() === 'tabnotes' || this.stackingOrnament() || this.inRowOf) {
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
    y = this.outsideStaffAtStemEnd(clearOfRest(this.type, note, position, y));
    if (this.y_shift) {
      y += this.y_shift;
    }
    const offsetDirection = position === ABOVE ? -1 : +1;
    const noteLine = note.getKeyProps()[index].line;
    const articLine = (note.getYs()[index] - y) / staffSpace + noteLine;
    const snappedLine = snapLineToStaff(canSitBetweenLines, articLine, position, offsetDirection);
    y += (Math.abs(snappedLine - articLine) + furtherFromHead(this.type, note, position, snappedLine)) *
      staffSpace * offsetDirection;
    const { height } = glyph.getMetrics();
    const top = isWithinLines(snappedLine, position) ? y - height / 2 : position === ABOVE ? y - height : y;
    return { top, bottom: top + height };
  }

  // VexFlowPatch: y, or for an accent at the stem's end that would lie inside the staff the y just outside it. In a space the
  //   accent, about a space high, touches the lines on both sides (Schumann, Die beiden Grenadiere m61, piano: over the
  //   beam-less stem of G3-B3-D4 it hung on the top line). At the notehead it stays in the staff, near the head.
  //   Not where another articulation goes beyond it, or another voice has notes beyond the stem.
  //   Before any shift. As osmd-dart's VexFlowOtherVoicesArticulation.stemEndLines.
  outsideStaffAtStemEnd(y) {
    const { note, index, position, text_line: textLine } = this;
    const above = position === ABOVE;
    if (this.type !== 'a>' || note.getCategory() !== 'stavenotes' || !note.hasStem() ||
      above !== (note.getStemDirection() === Stem.UP)) return y;
    const stave = note.getStave();
    const space = stave.getSpacingBetweenLines();
    const line = (note.getYs()[index] - y) / space + note.getKeyProps()[index].line;
    const snapped = snapLineToStaff(true, line, position, above ? -1 : 1);
    if (snapped < 1 || snapped > 5) return y;
    const further = articulation => articulation !== this && articulation.getPosition() === position &&
      !articulation.isBreathMark() && articulation.text_line > textLine;
    const own = note.getModifiers().filter(modifier => modifier.getCategory() === Articulation.CATEGORY);
    if (own.concat(this.getOtherArticulationsOnSameSide()).some(further)) return y;
    const { topY, baseY } = note.getStemExtents();
    const tip = above ? Math.min(topY, baseY) : Math.max(topY, baseY);
    const beyondStem = other => {
      if (other === note || !isStaveNote(other) || other.getStave() !== stave || other.isRest() || this.isHiddenNote(other)) return false;
      other.setStave(stave); // (a note's ys follow the stave only when its voice draws it)
      return above ? Math.min(...other.getYs()) < tip : Math.max(...other.getYs()) > tip;
    };
    if ((note.getTickContext()?.getTickables() ?? []).some(beyondStem)) return y;
    return stave.getYForLine(above ? -0.5 : 4.5);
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

  // The caesura a fermata stands over (overCaesura: see VexFlowConverter).
  caesuraBelow() {
    return this.overCaesura && this.type === 'a@a' && this.position === ABOVE
      ? this.note.getModifiers().find(m => m instanceof Articulation && m.isCaesura())
      : undefined;
  }

  // Compute from the current tick contexts on every draw.
  getRenderX() {
    const { note, position, index, glyph } = this;
    const stave = note.getStave();
    const pause = this.caesuraBelow();
    if (pause) return pause.getRenderX();
    // Articulations are centered over/under the note head.
    let { x } = note.getModifierStartXY(position, index);
    if (this.centerRestPair && note.isRest()) {
      const ticks = note.getVoice().getTickables();
      const next = ticks[ticks.indexOf(note) + 1];
      const right = next && isStaveNote(next) && next.isRest()
        ? x + next.getAbsoluteX() - note.getAbsoluteX() : stave.getNoteEndX();
      // A rest in the other hand halfway through this rest may carry its own fermata.
      const partner = this.restPartner && this.restPartner();
      const partnerX = partner && partner.getTickContext().getX() - note.getTickContext().getX();
      if (partnerX > 0 && partnerX < right - x - 1) x += partnerX;
      else if (right > x) x = (x + right) / 2;
    }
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
      // VexFlowPatch: towards the next notes of their own staff (see nextContextOnStave())
      const nextContext = this.nextContextOnStave(noteTickContext);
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
      // VexFlowPatch: between its note and the next ones of the staff, clear of both, as in the app (see caesuraXBetween()): a comma
      //   80 % of the way to the next time was drawn on a high note's stem (Berwald, Konzertstück Op.2 m92), its fermata or its
      //   accidental, or, with another staff's notes in between, hardly left its own note (Glière, Ballade Op.4 I m4, II m83).
      x = this.caesuraXBetween(x, ownX, nextContext);
    }
    const x_shift = this.getXShift();
    if (x_shift) {
      x += x_shift; // VexFlowPatch: support x_shift for breath_mark
    }
    return x;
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
    // VexFlowPatch: drawn by the first bowing of its row
    if (this.inRowOf) return;

    this.setRendered();

    const stave = note.getStave();

    const x = this.getRenderX();
    let y = this.getRenderY();
    if (this.isBreathMark()) {
      y = this.clearOfBeams(x, y);
    }
    if (this.caesuraBelow()) {
      const space = stave.getSpacingBetweenLines();
      const edge = stave.getYForLine(0) - 1.3 * space;
      const head = note.getModifierStartXY(position, index);
      // Don't lower it into a tall chord that is too close to the caesura.
      y = x - head.x > glyph.getMetrics().width / 2 + 1.1 * space
        ? edge + this.slurClearanceYShift : Math.min(y, edge);
    }

    L(`Rendering articulation at (x: ${x}, y: ${y})`);

    // The font contains only the above-staff staccatissimo. Its point faces the note.
    glyph.render(ctx, x, y, this.type === 'av' && position === BELOW);
    // VexFlowPatch: where it was drawn (as drawAt() returns it)
    const { width, height } = glyph.getMetrics();
    const top = this.renderCentred ? y - height / 2 : position === ABOVE ? y - height : y;
    this.drawnInk = { left: x - width / 2, top, right: x + width / 2, bottom: top + height };
    this.drawParentheses(ctx);
    this.drawRow(ctx);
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

  // VexFlowPatch: y of a breath mark at x, moved on beyond a beam that passes there: that of the notes around the rest it is written
  //   at, which has no stem end to stand over (Glière, Ballade Op.4 II m45: the comma lay on the beam and read as a part of it),
  //   or one rising after its own note. Same as osmd-dart (VexFlowBreathMark).
  clearOfBeams(x, y) {
    const stave = this.note.getStave();
    const context = this.note.getTickContext();
    if (!stave || !context || !context.tContexts) return y;
    const space = stave.getSpacingBetweenLines();
    const above = this.position === ABOVE;
    const { width, height } = this.glyph.getMetrics();
    const gap = space * 0.3;
    const reach = this.parentheses ? space * 0.15 : 0;
    const top = this.renderCentred ? y - height / 2 : above ? y - height : y;
    const beams = new Set();
    for (const other of context.tContexts) {
      for (const note of other.getTickables()) {
        if (note.beam && note.getStave && note.getStave() === stave) beams.add(note.beam);
      }
    }
    let shift = 0;
    for (const beam of beams) {
      const notes = beam.getNotes();
      const first = notes[0];
      const last = notes[notes.length - 1];
      if (beam.stem_direction !== (above ? Stem.UP : Stem.DOWN) || notes.some(note => note.getStave() !== stave)) continue;
      const [left, right] = [Math.max(x - width / 2, first.getStemX()), Math.min(x + width / 2, last.getStemX())];
      if (left > right) continue;
      const edges = [left, right].map(at => beam.getSlopeY(at, first.getStemX(), beam.getBeamYToDraw(), beam.slope));
      shift = above
        ? Math.min(shift, Math.min(...edges) - gap - reach - top - height)
        : Math.max(shift, Math.max(...edges) + gap + reach - top);
    }
    return y + shift;
  }

  // VexFlowPatch: the next time at which the staff of this articulation's note has a note or rest. The times of a measure
  //   are those of all its staves: for a caesura after a long note the next one may be a short note of another
  //   instrument, right after its own note, and a caesura at a whole-measure rest has none in its staff (it goes
  //   towards the end of the stave then, as after the last note). The formatter lists the times voice by voice, not in
  //   their order: a time that only a later voice has comes after all those of the voices before it.
  //   A time with hidden notes only is none: e.g. the print-object="no" rests that fill up a second voice.
  nextContextOnStave(tickContext) {
    const stave = this.note.getStave();
    return tickContext.tContexts
      .filter(context => context.getX() > tickContext.getX() && context.getTickables().some(tickable =>
        tickable.getStave && tickable.getStave() === stave && tickable.getCategory() !== 'ghostnotes' && !this.isHiddenNote(tickable)))
      .reduce((next, context) => (next && next.getX() <= context.getX() ? next : context), undefined);
  }

  // VexFlowPatch: whether a note or rest is drawn transparent (OSMD's VexFlowVoiceEntry.color(), print-object="no")
  isHiddenNote(tickable) {
    const heads = tickable.note_heads;
    return Boolean(heads) && heads.length > 0 && heads.every(head => head.getStyle()?.fillStyle === '#00000000');
  }

  // VexFlowPatch: the x of a caesura (or a breath mark in parentheses) between its note and the notes at the next time:
  //   wantedX (breathMarkDistance of the way, as a breath mark), but a small gap left of what the next notes have at its height (it lies across the top
  //   line): their stems, their heads and what stands before those (accidentals), a rest. 80 % of the way it touched
  //   the head of a note in the upper half of the staff, or the stem of a high note. After the last note (no
  //   nextContext) it stays as far left of the end of the stave (the barline).
  //   It stays as far right of what its own note has at that height (head, stem, or the rest it is at), at least at
  //   the note's centre ownX.
  //   A breath mark also stays clear of the articulations of both notes at its height (the bowings, a fermata).
  //   Between notes too close for both it is centred in what room there is (it never widens the spacing).
  caesuraXBetween(wantedX, ownX, nextContext) {
    const { note, glyph } = this;
    const stave = note.getStave();
    const { width, height } = glyph.getMetrics();
    const space = stave.getSpacingBetweenLines();
    const distance = width / 2 + space * (this.parentheses ? 0.61 + 0.2 : 0.2);
    const y = this.getRenderY();
    // (the parentheses are 0.15 spaces higher and lower than the glyph)
    const reach = this.parentheses ? space * 0.15 : 0;
    const top = (this.renderCentred ? y - height / 2 : this.position === ABOVE ? y - height : y) - reach;
    const bottom = top + height + 2 * reach;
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

    // the left and right edges of the articulations (the bowings) at the height of a breath mark, on its side
    const signGap = space * 0.2; // (on top of the distance)
    const signsAtItsHeight = (staveNote) => (this.isCaesura() || !isStaveNote(staveNote) ? [] : staveNote.getModifiers())
      .filter(sign => sign !== this && sign instanceof Articulation && sign.position === this.position && !sign.isBreathMark())
      .filter(sign => {
        const extent = sign.inkYExtent();
        const beyondSlur = sign.slurClearanceYShift;
        return extent && extent.top + beyondSlur <= bottom && extent.bottom + beyondSlur >= top;
      })
      .map(sign => {
        const { x } = staveNote.getModifierStartXY(sign.position, sign.index);
        const half = sign.glyph.getMetrics().width / 2;
        const followers = sign.rowFollowers.reduce((sum, other) =>
          sum + Articulation.ROW_GAP * space + other.glyph.getMetrics().width, 0);
        return { left: x - half, right: x + half + followers };
      });

    let rightmost = wantedX;
    if (!nextContext) {
      rightmost = Math.min(rightmost, stave.end_x - distance);
    }
    for (const next of nextContext ? nextContext.getTickables() : []) {
      if (!next.getStave || next.getStave() !== stave || this.isHiddenNote(next)) continue;
      // a note's ys follow the stave only when its voice draws it (see Ornament.getRenderXY())
      next.setStave(next.getStave());
      for (const sign of signsAtItsHeight(next)) {
        rightmost = Math.min(rightmost, sign.left - distance - signGap);
      }
      if (stemAtItsHeight(next)) {
        rightmost = Math.min(rightmost, next.getStemX() - distance);
      }
      if (headAtItsHeight(next)) {
        rightmost = Math.min(rightmost, next.getNoteHeadBeginX() - next.getMetrics().modLeftPx - distance);
      }
    }
    let leftmost = ownX;
    for (const sign of signsAtItsHeight(note)) {
      leftmost = Math.max(leftmost, sign.right + distance + signGap);
    }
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
    } = this;
    // VexFlowPatch: textLineAtOwnHead: the text line without the other voices' articulations, for one that has room between its
    //   own head and the other voices' notes (OSMD's VexFlowConverter.otherVoicesArticulationShift()), else undefined
    const textLine = this.textLineAtOwnHead ?? this.text_line;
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
    for (const other of this.textLineAtOwnHead === undefined ? this.getOtherArticulationsOnSameSide() : []) {
      if (this.standsBesideNoteOf(other)) continue;
      // a note's ys follow the stave only when its voice draws it (see Ornament.getRenderXY())
      other.note.setStave(other.note.getStave());
      y = position === ABOVE
        ? Math.min(y, other.getTextLineBaseY() - textLine * staffSpace)
        : Math.max(y, other.getTextLineBaseY() + textLine * staffSpace);
    }
    y = this.outsideStaffAtStemEnd(clearOfRest(this.type, note, position, y));
    // VexFlowPatch: respect modifier.y_shift
    if (this.y_shift) {
        y += this.y_shift;
    }
    y += this.slurClearanceYShift;

    let centred = false; // VexFlowPatch: (for drawnInk)
    if (!isTab) {
      const offsetDirection = position === ABOVE ? -1 : +1;
      const noteLine = isTab ? note.positions[index].str : note.getKeyProps()[index].line;
      // VexFlowPatch: what the place depends on, without the slur clearance shift, for raisedInkTop()
      this.snapState = {
        y: y - this.slurClearanceYShift - stave.getYForLine(0),
        noteY: note.getYs()[index] - stave.getYForLine(0),
        noteLine, canSitBetweenLines, staffSpace, height: glyph.getMetrics().height,
      };
      if (this.slurClearanceYShift) y += this.ownHeadShift(this.snapState) * staffSpace * offsetDirection;
      const distanceFromNote = (note.getYs()[index] - y) / staffSpace;
      const articLine = distanceFromNote + noteLine;
      const snappedLine = snapLineToStaff(canSitBetweenLines, articLine, position, offsetDirection);

      if (isWithinLines(snappedLine, position)) {
        glyph.setOrigin(0.5, 0.5);
        centred = true;
      }

      y += (Math.abs(snappedLine - articLine) + furtherFromHead(this.type, note, position, snappedLine)) *
        staffSpace * offsetDirection;
    }
    // An accent squeezed between the bottom line and the first ledger
    // line touches the ledger. Use the next space inside the staff.
    if (this.type === 'a>' && position === ABOVE && centred && isStaveNote(note) &&
        note.getKeyProps().every(key => key.line < 0) &&
        Math.abs(y - stave.getYForLine(4) - staffSpace / 2) < 0.01 &&
        glyph.getMetrics().height > 0.8 * staffSpace) {
      y -= staffSpace;
    }
    y = this.offLinesOfBeamStaves(y, centred, staffSpace);
    this.renderCentred = centred; // VexFlowPatch: (for drawnInk, see draw())
    return this.beyondInnerArticulations(y, centred, staffSpace);
  }

  // VexFlowPatch: y of a staccato at the end of a stem that goes to a beam in another staff (beamStaves: that beam's staves,
  //   VexFlowMusicSheetDrawer.prepareCrossStaffBeams()), moved away from the note into that staff's next space or off its outer
  //   line: snapped to the lines of its own staff only, it lay on one of the other's (Elgar, Salut d'amour, piano m64).
  offLinesOfBeamStaves(y, centred, staffSpace) {
    if (this.type !== 'a.' || !this.beamStaves) return y;
    const above = this.position === ABOVE;
    const toCentre = centred ? 0 : this.glyph.getMetrics().height / 2 * (above ? -1 : 1);
    for (const stave of this.beamStaves) {
      if (stave === this.note.getStave()) continue;
      const line = (y + toCentre - stave.getYForLine(0)) / staffSpace;
      if (line > -0.45 && line < 4.45) {
        return y + ((above ? Math.floor(line + 0.5) - 0.5 : Math.ceil(line - 0.5) + 0.5) - line) * staffSpace;
      }
    }
    return y;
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
      const { top: otherTop, bottom: otherBottom } = other.rowInk || other.drawnInk;
      if (top - INNER_ARTICULATION_TOUCH * staffSpace < otherBottom && top + height + INNER_ARTICULATION_TOUCH * staffSpace > otherTop) {
        shift = above
          ? Math.min(shift, otherTop - INNER_ARTICULATION_GAP * staffSpace - (top + height))
          : Math.max(shift, otherBottom + INNER_ARTICULATION_GAP * staffSpace - top);
      }
    }
    return y + shift;
  }
}
