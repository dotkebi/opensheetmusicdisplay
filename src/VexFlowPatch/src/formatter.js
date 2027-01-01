// [VexFlow](http://vexflow.com) - Copyright (c) Mohit Muthanna 2010.
//
// ## Description
//
// This file implements the formatting and layout algorithms that are used
// to position notes in a voice. The algorithm can align multiple voices both
// within a stave, and across multiple staves.
//
// To do this, the formatter breaks up voices into a grid of rational-valued
// `ticks`, to which each note is assigned. Then, minimum widths are assigned
// to each tick based on the widths of the notes and modifiers in that tick. This
// establishes the smallest amount of space required for each tick.
//
// Finally, the formatter distributes the left over space proportionally to
// all the ticks, setting the `x` values of the notes in each tick.
//
// See `tests/formatter_tests.js` for usage examples. The helper functions included
// here (`FormatAndDraw`, `FormatAndDrawTab`) also serve as useful usage examples.

import { Vex } from './vex';
import { Beam } from './beam';
import { Flow } from './tables';
import { Fraction } from './fraction';
import { Voice } from './voice';
import { StaveConnector } from './staveconnector';
import { StaveNote } from './stavenote';
import { Note } from './note';
import { ModifierContext } from './modifiercontext';
import { TickContext } from './tickcontext';

// To enable logging for this class. Set `Vex.Flow.Formatter.DEBUG` to `true`.
function L(...args) { if (Formatter.DEBUG) Vex.L('Vex.Flow.Formatter', args); }

// Helper function to locate the next non-rest note(s).
function lookAhead(notes, restLine, i, compare) {
  // If no valid next note group, nextRestLine is same as current.
  let nextRestLine = restLine;

  // Get the rest line for next valid non-rest note group.
  for (i += 1; i < notes.length; i += 1) {
    const note = notes[i];
    if (!note.isRest() && !note.shouldIgnoreTicks()) {
      nextRestLine = note.getLineForRest();
      break;
    }
  }

  // Locate the mid point between two lines.
  if (compare && restLine !== nextRestLine) {
    const top = Math.max(restLine, nextRestLine);
    const bot = Math.min(restLine, nextRestLine);
    nextRestLine = Vex.MidLine(top, bot);
  }
  return nextRestLine;
}

// Take an array of `voices` and place aligned tickables in the same context. Returns
// a mapping from `tick` to `ContextType`, a list of `tick`s, and the resolution
// multiplier.
//
// Params:
// * `voices`: Array of `Voice` instances.
// * `ContextType`: A context class (e.g., `ModifierContext`, `TickContext`)
// * `addToContext`: Function to add tickable to context.
function createContexts(voices, ContextType, addToContext) {
  if (!voices || !voices.length) {
    throw new Vex.RERR('BadArgument', 'No voices to format');
  }

  // Find out highest common multiple of resolution multipliers.
  // The purpose of this is to find out a common denominator
  // for all fractional tick values in all tickables of all voices,
  // so that the values can be expanded and the numerator used
  // as an integer tick value.
  const totalTicks = voices[0].getTotalTicks();
  const resolutionMultiplier = voices.reduce((resolutionMultiplier, voice) => {
    // VexFlowPatch: this error is unnecessary, and prevents the fix to the layouting in #1187.
    // if (!voice.getTotalTicks().equals(totalTicks)) {
    //   throw new Vex.RERR(
    //     'TickMismatch', 'Voices should have same total note duration in ticks.'
    //   );
    // }

    if (voice.getMode() === Voice.Mode.STRICT && !voice.isComplete()) {
      throw new Vex.RERR(
        'IncompleteVoice', 'Voice does not have enough notes.'
      );
    }

    return Math.max(
      resolutionMultiplier,
      Fraction.LCM(resolutionMultiplier, voice.getResolutionMultiplier())
    );
  }, 1);

  // Initialize tick maps.
  const tickToContextMap = {};
  const tickList = [];
  const contexts = [];

  // For each voice, extract notes and create a context for every
  // new tick that hasn't been seen before.
  voices.forEach(voice => {
    // Use resolution multiplier as denominator to expand ticks
    // to suitable integer values, so that no additional expansion
    // of fractional tick values is needed.
    const ticksUsed = new Fraction(0, resolutionMultiplier);

    voice.getTickables().forEach(tickable => {
      const integerTicks = ticksUsed.numerator;

      // If we have no tick context for this tick, create one.
      if (!tickToContextMap[integerTicks]) {
        const newContext = new ContextType();
        contexts.push(newContext);
        tickToContextMap[integerTicks] = newContext;
      }

      // Add this tickable to the TickContext.
      addToContext(tickable, tickToContextMap[integerTicks]);

      // Maintain a sorted list of tick contexts.
      tickList.push(integerTicks);
      ticksUsed.add(tickable.getTicks());
    });
  });

  return {
    map: tickToContextMap,
    array: contexts,
    list: Vex.SortAndUnique(tickList, (a, b) => a - b, (a, b) => a === b),
    resolutionMultiplier,
  };
}

export class Formatter {
  // Helper function to layout "notes" one after the other without
  // regard for proportions. Useful for tests and debugging.
  static SimpleFormat(notes, x = 0, { paddingBetween = 10 } = {}) {
    notes.reduce((x, note) => {
      note.addToModifierContext(new ModifierContext());
      const tick = new TickContext().addTickable(note).preFormat();
      const extra = tick.getExtraPx();
      tick.setX(x + extra.left);

      return x + tick.getWidth() + extra.right + paddingBetween;
    }, x);
  }

  // Helper function to plot formatter debug info.
  static plotDebugging(ctx, formatter, xPos, y1, y2) {
    const x = xPos + Note.STAVEPADDING;
    const contextGaps = formatter.contextGaps;
    function stroke(x1, x2, color) {
      ctx.beginPath();
      ctx.setStrokeStyle(color);
      ctx.setFillStyle(color);
      ctx.setLineWidth(1);
      ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
    }

    ctx.save();
    ctx.setFont('Arial', 8, '');

    contextGaps.gaps.forEach(gap => {
      stroke(x + gap.x1, x + gap.x2, '#aaa');
      // Vex.drawDot(ctx, xPos + gap.x1, yPos, 'blue');
      ctx.fillText(Math.round(gap.x2 - gap.x1), x + gap.x1, y2 + 12);
    });

    ctx.fillText(Math.round(contextGaps.total) + 'px', x - 20, y2 + 12);
    ctx.setFillStyle('red');

    ctx.fillText('Loss: ' +
      formatter.lossHistory.map(loss => Math.round(loss)), x - 20, y2 + 22);
    ctx.restore();
  }

  // Helper function to format and draw a single voice. Returns a bounding
  // box for the notation.
  //
  // Parameters:
  // * `ctx` - The rendering context
  // * `stave` - The stave to which to draw (`Stave` or `TabStave`)
  // * `notes` - Array of `Note` instances (`StaveNote`, `TextNote`, `TabNote`, etc.)
  // * `params` - One of below:
  //    * Setting `autobeam` only `(context, stave, notes, true)` or
  //      `(ctx, stave, notes, {autobeam: true})`
  //    * Setting `align_rests` a struct is needed `(context, stave, notes, {align_rests: true})`
  //    * Setting both a struct is needed `(context, stave, notes, {
  //      autobeam: true, align_rests: true})`
  //
  // `autobeam` automatically generates beams for the notes.
  // `align_rests` aligns rests with nearby notes.
  static FormatAndDraw(ctx, stave, notes, params) {
    const options = {
      auto_beam: false,
      align_rests: false,
    };

    if (typeof params === 'object') {
      Vex.Merge(options, params);
    } else if (typeof params === 'boolean') {
      options.auto_beam = params;
    }

    // Start by creating a voice and adding all the notes to it.
    const voice = new Voice(Flow.TIME4_4)
      .setMode(Voice.Mode.SOFT)
      .addTickables(notes);

    // Then create beams, if requested.
    const beams = options.auto_beam ? Beam.applyAndGetBeams(voice) : [];

    // Instantiate a `Formatter` and format the notes.
    new Formatter()
      .joinVoices([voice], { align_rests: options.align_rests })
      .formatToStave([voice], stave, { align_rests: options.align_rests, stave });

    // Render the voice and beams to the stave.
    voice.setStave(stave).draw(ctx, stave);
    beams.forEach(beam => beam.setContext(ctx).draw());

    // Return the bounding box of the voice.
    return voice.getBoundingBox();
  }

  // Helper function to format and draw aligned tab and stave notes in two
  // separate staves.
  //
  // Parameters:
  // * `ctx` - The rendering context
  // * `tabstave` - A `TabStave` instance on which to render `TabNote`s.
  // * `stave` - A `Stave` instance on which to render `Note`s.
  // * `notes` - Array of `Note` instances for the stave (`StaveNote`, `BarNote`, etc.)
  // * `tabnotes` - Array of `Note` instances for the tab stave (`TabNote`, `BarNote`, etc.)
  // * `autobeam` - Automatically generate beams.
  // * `params` - A configuration object:
  //    * `autobeam` automatically generates beams for the notes.
  //    * `align_rests` aligns rests with nearby notes.
  static FormatAndDrawTab(ctx, tabstave, stave, tabnotes, notes, autobeam, params) {
    const opts = {
      auto_beam: autobeam,
      align_rests: false,
    };

    if (typeof params === 'object') {
      Vex.Merge(opts, params);
    } else if (typeof params === 'boolean') {
      opts.auto_beam = params;
    }

    // Create a `4/4` voice for `notes`.
    const notevoice = new Voice(Flow.TIME4_4)
      .setMode(Voice.Mode.SOFT)
      .addTickables(notes);

    // Create a `4/4` voice for `tabnotes`.
    const tabvoice = new Voice(Flow.TIME4_4)
      .setMode(Voice.Mode.SOFT)
      .addTickables(tabnotes);

    // Then create beams, if requested.
    const beams = opts.auto_beam ? Beam.applyAndGetBeams(notevoice) : [];

    // Instantiate a `Formatter` and align tab and stave notes.
    new Formatter()
      .joinVoices([notevoice], { align_rests: opts.align_rests })
      .joinVoices([tabvoice])
      .formatToStave([notevoice, tabvoice], stave, { align_rests: opts.align_rests });

    // Render voices and beams to staves.
    notevoice.draw(ctx, stave);
    tabvoice.draw(ctx, tabstave);
    beams.forEach(beam => beam.setContext(ctx).draw());

    // Draw a connector between tab and note staves.
    new StaveConnector(stave, tabstave).setContext(ctx).draw();
  }

  // Auto position rests based on previous/next note positions.
  //
  // Params:
  // * `notes`: An array of notes.
  // * `alignAllNotes`: If set to false, only aligns non-beamed notes.
  // * `alignTuplets`: If set to false, ignores tuplets.
  static AlignRestsToNotes(notes, alignAllNotes, alignTuplets) {
    notes.forEach((note, index) => {
      if (note instanceof StaveNote && note.isRest()) {
        if (note.tuplet && !alignTuplets) return;

        // If activated rests not on default can be rendered as specified.
        const position = note.getGlyph().position.toUpperCase();
        if (position !== 'R/4' && position !== 'B/4') return;

        if (alignAllNotes || note.beam != null) {
          // Align rests with previous/next notes.
          const props = note.getKeyProps()[0];
          if (index === 0) {
            props.line = lookAhead(notes, props.line, index, false);
            note.setKeyLine(0, props.line);
          } else if (index > 0 && index < notes.length) {
            // If previous note is a rest, use its line number.
            let restLine;
            const restNote = notes[index - 1];
            // VexFlowPatch: Fix null error (getKeyProps doesn't exist on GhostNotes)
            if (restNote.isRest() && restNote.getKeyProps) {
              restLine = restNote.getKeyProps()[0].line;
              props.line = restLine;
            } else {
              restLine = restNote.getLineForRest();
              // Get the rest line for next valid non-rest note group.
              props.line = lookAhead(notes, restLine, index, true);
            }
            note.setKeyLine(0, props.line);
          }
        }
      }
    });

    return this;
  }

  constructor() {
    // Minimum width required to render all the notes in the voices.
    this.minTotalWidth = 0;

    // This is set to `true` after `minTotalWidth` is calculated.
    this.hasMinTotalWidth = false;

    // Total number of ticks in the voice.
    this.totalTicks = new Fraction(0, 1);

    // Arrays of tick and modifier contexts.
    this.tickContexts = null;
    this.modiferContexts = null;

    // Gaps between contexts, for free movement of notes post
    // formatting.
    this.contextGaps = {
      total: 0,
      gaps: [],
    };

    this.voices = [];
  }

  // Find all the rests in each of the `voices` and align them
  // to neighboring notes. If `alignAllNotes` is `false`, then only
  // align non-beamed notes.
  alignRests(voices, alignAllNotes) {
    if (!voices || !voices.length) {
      throw new Vex.RERR('BadArgument', 'No voices to format rests');
    }

    voices.forEach(voice =>
      Formatter.AlignRestsToNotes(voice.getTickables(), alignAllNotes));
  }

  // Calculate the minimum width required to align and format `voices`.
  preCalculateMinTotalWidth(voices) {
    // Cache results.
    if (this.hasMinTotalWidth) return this.minTotalWidth;

    // Create tick contexts if not already created.
    if (!this.tickContexts) {
      if (!voices) {
        throw new Vex.RERR(
          'BadArgument', "'voices' required to run preCalculateMinTotalWidth"
        );
      }

      this.createTickContexts(voices);
    }

    const { list: contextList, map: contextMap } = this.tickContexts;

    // Go through each tick context and calculate total width.
    this.minTotalWidth = contextList
      .map(tick => {
        const context = contextMap[tick];
        context.preFormat();
        return context.getWidth();
      })
      .reduce((a, b) => a + b, 0);

    this.hasMinTotalWidth = true;

    return this.minTotalWidth;
  }

  // VexFlowPatch: the least width (px) that keeps every tick 2 px off the head before it and the last head off the end, without the
  //   padding of the ticks. Below it, keepLastNoteBeforeBarline() puts heads under the ones before them in a long run of ticks
  //   (0 for a shorter one).
  leastWidthOfHeads() {
    const contexts = this.tickContexts.list.map(tick => this.tickContexts.map[tick]);
    if (contexts.length < 24) return 0;
    return contexts.reduce((sum, context, i) => sum + context.getMetrics().notePx + context.getMetrics().extraLeftPx +
      Math.max(this.displacedHeadWidth(context), ...context.getTickables().map(tickable => tickable.x_shift || 0)) +
      (i > 0 ? this.clefClearance(context) + 2 : 0), 5);
  }

  // VexFlowPatch: how far (px) the head of a second right of the stem reaches beyond the other heads of its chord.
  displacedHeadWidth(context) {
    return Math.max(0, ...context.getTickables().map(tickable => tickable.extraRightPx || 0));
  }

  // Get minimum width required to render all voices. Either `format` or
  // `preCalculateMinTotalWidth` must be called before this method.
  getMinTotalWidth() {
    if (!this.hasMinTotalWidth) {
      throw new Vex.RERR(
        'NoMinTotalWidth',
        "Call 'preCalculateMinTotalWidth' or 'preFormat' before calling 'getMinTotalWidth'"
      );
    }

    return this.minTotalWidth;
  }

  // Create `ModifierContext`s for each tick in `voices`.
  createModifierContexts(voices) {
    const contexts = createContexts(
      voices,
      ModifierContext,
      (tickable, context) => tickable.addToModifierContext(context)
    );

    this.modiferContexts = contexts;
    return contexts;
  }

  // Create `TickContext`s for each tick in `voices`. Also calculate the
  // total number of ticks in voices.
  createTickContexts(voices) {
    const contexts = createContexts(
      voices,
      TickContext,
      (tickable, context) => context.addTickable(tickable)
    );

    contexts.array.forEach(context => {
      context.tContexts = contexts.array;
    });

    this.totalTicks = voices[0].getTicksUsed().clone();
    // VexFlowPatch: the leftover width is shared out per tick up to the last
    // tick context, which lies in the voice using the most ticks. With the
    // first voice's ticks only, a measure whose later voice uses more (a solo
    // cadenza of 5.6 measures' worth over an orchestra's 3/8 rests: Weber,
    // Bassoon Concerto Op. 75 II m60 full score) got that many times its
    // leftover width and ran beyond its barline.
    voices.forEach(voice => {
      if (voice.getTicksUsed().greaterThan(this.totalTicks)) {
        this.totalTicks = voice.getTicksUsed().clone();
      }
    });
    this.tickContexts = contexts;
    return contexts;
  }

  // This is the core formatter logic. Format voices and justify them
  // to `justifyWidth` pixels. `renderingContext` is required to justify elements
  // that can't retreive widths without a canvas. This method sets the `x` positions
  // of all the tickables/notes in the formatter.
  preFormat(justifyWidth = 0, renderingContext, voices, stave) {
    // Initialize context maps.
    const contexts = this.tickContexts;
    const { list: contextList, map: contextMap, resolutionMultiplier } = contexts;

    // If voices and a stave were provided, set the Stave for each voice
    // and preFormat to apply Y values to the notes;
    if (voices && stave) {
      voices.forEach(voice => voice.setStave(stave).preFormat());
    }

    // Now distribute the ticks to each tick context, and assign them their
    // own X positions.
    let x = 0;
    let shift = 0;
    const centerX = justifyWidth / 2;
    this.minTotalWidth = 0;

    // Pass 1: Give each note maximum width requested by context.
    contextList.forEach((tick) => {
      const context = contextMap[tick];
      if (renderingContext) context.setContext(renderingContext);

      // Make sure that all tickables in this context have calculated their
      // space requirements.
      context.preFormat();

      const width = context.getWidth();
      this.minTotalWidth += width;

      const metrics = context.getMetrics();
      x = x + shift + metrics.extraLeftPx;
      context.setX(x);

      // Calculate shift for the next tick.
      shift = width - metrics.extraLeftPx;
    });

    this.minTotalWidth = x + shift;
    this.hasMinTotalWidth = true;

    // No justification needed. End formatting.
    if (justifyWidth <= 0) return;

    // Pass 2: Take leftover width, and distribute it to proportionately to
    // all notes.
    const remainingX = justifyWidth - this.minTotalWidth;
    let totalTicks = this.totalTicks.value();
    if (totalTicks === 0) {
      totalTicks = 1;
      // VexFlowPatch: this is not supposed to happen, but does for faulty tab scores, needs fixing,
      //   so that leftoverPxPerTick doesn't become Infinity, and then x is set to NaN (via setX())
    }
    // In a dense chord run against a faster voice, taking space back by
    // duration consumes the whole gap after each longer chord. Share the
    // deficit across the tick contexts' padding instead. Only a run that
    // holds columns wider than one head (a second or an accidental) needs
    // this: plain chords keep the proportional spacing of single heads.
    const isChord = n => n.keys && n.keys.length > 1;
    const isWideChord = n => isChord(n) && (
      (n.keyProps || []).some((key, i) => i > 0 && key.line - n.keyProps[i - 1].line <= 0.5) ||
      (n.modifiers || []).some(m => m.getCategory && m.getCategory() === 'accidentals'));
    const ticksWith = test => contextList.filter(tick => contextMap[tick].getTickables().some(test)).length;
    const compressPadding = remainingX < 0 && this.voices.length > 1 &&
      ticksWith(isChord) >= 12 && ticksWith(isWideChord) >= 2;
    const leftoverPxPerTick = remainingX / (totalTicks * resolutionMultiplier);
    let spaceAccum = 0;

    contextList.forEach((tick, index) => {
      const prevTick = contextList[index - 1] || 0;
      const context = contextMap[tick];
      const tickSpace = compressPadding && index > 0
        ? remainingX / contextList.length : (tick - prevTick) * leftoverPxPerTick;

      spaceAccum += tickSpace;
      let justifiedX = context.getX() + spaceAccum;
      if (index > 0) {
        const previous = contextMap[prevTick];
        // VexFlowPatch: the head of a note moved right to stagger it beside a note of another voice (StaveNote.format(),
        //   which TickContext.preFormat() makes room for) is drawn that much further right than the context's notes.
        const staggered = Math.max(remainingX < 0 ? this.displacedHeadWidth(previous) : 0,
          ...previous.getTickables().map(tickable => tickable.x_shift || 0));
        const clearX = previous.getX() + previous.getMetrics().notePx + staggered + context.getMetrics().extraLeftPx +
          (remainingX < 0 ? this.clefClearance(context) : 0);
        if (remainingX < 0 && justifiedX < clearX) {
          // VexFlowPatch: negative justification in an overfull measure takes the same share of every tick's space,
          //   and a note came nearer its predecessor than the predecessor's head: the heads were drawn over each other
          //   (Couperin, Concerts Royaux 1722, I/3 m21: an F#4 eighth 2 px into the F#4 quarter after it), or the later
          //   tick before its predecessor (Haydn Hob.VIIg:C1 I m316: the Nachschlag before its trill). A tick stays a
          //   head's width (its notes' width) after its predecessor, as osmd-dart's formatter (vexflow-dart: the
          //   negative shift goes no farther than the gap before it) keeps it.
          justifiedX = clearX;
        } else if (staggered > 0 && justifiedX < clearX) {
          // VexFlowPatch: nor does the next note go onto a staggered head: in an overfull measure the next note was
          //   drawn on it, the space the stagger takes being shared out with the rest (Tchaikovsky, Violin Concerto
          //   Op.35 I m211, the cadenza: the E5 whole note with the natural trill on voice 2's E5 whole note moved
          //   right of voice 1's). The user's decision (2026-12-02): keep the room of the staggered head.
          justifiedX = clearX;
        }
      }
      context.setX(justifiedX);

      // Move center aligned tickables to middle
      context
        .getCenterAlignedTickables()
        .forEach(tickable => { // eslint-disable-line
          tickable.center_x_shift = centerX - context.getX();
        });
    });

    if (remainingX < 0) this.keepLastNoteBeforeBarline(contextList, contextMap, justifyWidth);
    this.makeRoomAfterNotes(contextList, contextMap, justifyWidth);
    this.moveRestsFromFermatas(contextList.map(tick => contextMap[tick]));

    // Just one context. Done formatting.
    if (contextList.length === 1) return;

    this.justifyWidth = justifyWidth;
    this.lossHistory = [];
    this.evaluate();
  }

  // VexFlowPatch: what a tick with a clef before its notes keeps from the head before it beyond a head's width, in an overfull
  //   measure (preFormat()): the clef touched that head (Popper, Hungarian Rhapsody Op. 68, cello m19: the C and F clefs inside a
  //   run of 32nds). After the clef its group has room of its own.
  clefClearance(context) {
    return context.getTickables().some(tickable => (tickable.getModifiers ? tickable.getModifiers() || [] : []).some(modifier =>
      modifier.getCategory && modifier.getCategory() === 'notesubgroup' &&
      (modifier.subNotes || []).some(note => note.getCategory() === 'clefnote'))) ? 4 : 0;
  }

  // VexFlowPatch: the notes of a voice with a room asked for after them (note.osmdRoomAfter, px from the note's x to the ink of
  //   the next note of its voice: the wavy line of a trill), as the contexts `a` and `b` of the two and the distance they need.
  //   After the last note of a voice, `b` is contexts.length: the end of the justify width (note.osmdRoomAtEnd). A note moved
  //   aside from another voice's needs its shift too (Hoffmeister, Viola Concerto in D I m214: A sharp 4 beside A4).
  roomsAfterNotes(contexts) {
    const rooms = [];
    this.voices.forEach(voice => {
      const notes = voice.getTickables();
      notes.forEach((note, i) => {
        const next = notes[i + 1];
        if (!note.osmdRoomAfter && (next || !note.osmdRoomAtEnd)) return;
        const a = contexts.indexOf(note.getTickContext());
        const shift = Math.max(0, note.x_shift || 0);
        if (!next) {
          if (a >= 0) rooms.push({ a, b: contexts.length, room: (note.osmdRoomAtEnd || 0) + shift });
          return;
        }
        const b = contexts.indexOf(next.getTickContext());
        if (a < 0 || b <= a) return;
        const metrics = next.getMetrics();
        rooms.push({ a, b, room: note.osmdRoomAfter + shift + metrics.modLeftPx + metrics.extraLeftPx });
      });
    });
    return rooms;
  }

  // VexFlowPatch: how much too narrow `justifyWidth` is for the rooms asked for after notes (roomsAfterNotes()), the leftover
  //   width shared out per tick as in preFormat().
  roomShortage(justifyWidth) {
    if (!this.voices.some(voice => voice.getTickables().some(note => note.osmdRoomAfter || note.osmdRoomAtEnd))) return 0;
    const { list, map, resolutionMultiplier } = this.tickContexts;
    const contexts = list.map(tick => map[tick]);
    const widths = contexts.map(context => context.getWidth());
    const remaining = justifyWidth - widths.reduce((sum, width) => sum + width, 0);
    const perTick = remaining / ((this.totalTicks.value() || 1) * resolutionMultiplier);
    return this.roomsAfterNotes(contexts).reduce((shortage, { a, b, room }) => {
      const endTick = b < list.length ? list[b] : this.totalTicks.value() * resolutionMultiplier;
      let distance = (endTick - list[a]) * perTick - contexts[a].getMetrics().extraLeftPx +
        (contexts[b] ? contexts[b].getMetrics().extraLeftPx : 0);
      for (let i = a; i < b; i++) distance += widths[i];
      return shortage + Math.max(0, room - distance);
    }, 0);
  }

  // VexFlowPatch: makes the rooms asked for after notes (roomsAfterNotes()) that the justification leaves too narrow. A
  //   Nachschlag has no ticks and gets no share of the leftover width: in a narrow measure it stood right after its trill, and
  //   the trill's wavy line was left out (Bruch, Kol Nidrei, cello m46). The room comes from the end of the measure and from its
  //   other spaces, each in proportion to what it has over a head's width; if they can't give all of it, it gets what there is.
  makeRoomAfterNotes(contextList, contextMap, justifyWidth) {
    const contexts = contextList.map(tick => contextMap[tick]);
    const x = contexts.map(context => context.getX());
    const last = contexts.length - 1;
    const afterLast = 5 + contexts[last].getMetrics().notePx; // the least from the last note to the end
    const end = Math.max(x[last] + afterLast, justifyWidth);
    const rooms = this.roomsAfterNotes(contexts).filter(({ a, b, room }) => (b > last ? end : x[b]) - x[a] < room);
    if (rooms.length === 0) return;
    const least = contexts.map((context, i) => i === 0 ? 0 : Math.min(x[i] - x[i - 1],
      contexts[i - 1].getMetrics().notePx + context.getMetrics().extraLeftPx + 4));
    // the places with the given part of the rooms made and of the other spaces kept
    const place = (made, kept) => {
      const places = [x[0]];
      for (let i = 1; i <= last; i++) {
        places.push(places[i - 1] + least[i] + (x[i] - x[i - 1] - least[i]) * kept);
        rooms.forEach(({ a, b, room }) => {
          if (b === i) places[i] = Math.max(places[i], places[a] + (x[b] - x[a]) + (room - (x[b] - x[a])) * made);
        });
      }
      // (and the end of the measure behind the last note)
      places.push(places[last] + afterLast);
      rooms.forEach(({ a, b, room }) => {
        if (b > last) places[b] = Math.max(places[b], places[a] + (end - x[a]) + (room - (end - x[a])) * made);
      });
      return places;
    };
    const greatest = (places) => {
      if (places(1)[last + 1] <= end) return 1;
      let fits = 0;
      let tooMuch = 1;
      for (let step = 0; step < 12; step++) {
        const middle = (fits + tooMuch) / 2;
        if (places(middle)[last + 1] > end) tooMuch = middle; else fits = middle;
      }
      return fits;
    };
    const made = greatest(part => place(part, 0));
    const places = place(made, greatest(part => place(made, part)));
    contexts.forEach((context, i) => context.setX(places[i]));
    contexts.forEach(context => context.getCenterAlignedTickables().forEach(tickable => { // eslint-disable-line
      tickable.center_x_shift = justifyWidth / 2 - context.getX();
    }));
  }

  // VexFlowPatch: moves a rest with a fermata (note.osmdFermataRoom of the note before it) right by what a full measure could not
  //   give of the room asked for, up to a staff space: the fermatas of the two nearly touched (Chopin, Introduction et Polonaise
  //   brillante Op. 3, introduction m38: the cello's two in a cadenza of the piano over the whole system).
  moveRestsFromFermatas(contexts) {
    const rooms = this.roomsAfterNotes(contexts);
    this.voices.forEach(voice => voice.getTickables().forEach((note, i, notes) => {
      const rest = notes[i + 1];
      if (!rest || !note.osmdFermataRoom || !rest.isRest()) return;
      rest.setXShift((rest.x_shift || 0) - (rest.osmdFermataShift || 0)); // (formatted before)
      const a = contexts.indexOf(note.getTickContext());
      const b = contexts.indexOf(rest.getTickContext());
      const own = rooms.find(room => room.a === a && room.b === b);
      const missing = own ? own.room - (contexts[b].getX() - contexts[a].getX()) : 0;
      rest.osmdFermataShift = Math.max(0, Math.min(10, missing));
      rest.setXShift((rest.x_shift || 0) + rest.osmdFermataShift);
    }));
  }

  // VexFlowPatch: in an overfull measure each tick keeps clear of the head before it (preFormat()), which moves the ticks after
  //   it right: the last note ended on the barline or past it (Fauré, Élégie Op. 24 m41: 32nds with a clef change every beat).
  //   Going back from the last tick, take the space from where ticks are farther apart than a head's width. The width formatted
  //   to ends 10 px before the barline (Stave.getNoteJustifyWidth()), and notes are drawn Note.STAVEPADDING (12 px) right of their
  //   tick's x: the last head ends 3 px before the barline.
  keepLastNoteBeforeBarline(contextList, contextMap, justifyWidth) {
    const staggeredShift = context => Math.max(this.displacedHeadWidth(context), ...context.getTickables().map(tickable => tickable.x_shift || 0));
    const contexts = contextList.map(tick => contextMap[tick]);
    const heads = contexts.map((context, i) => i === 0 ? 0 :
      contexts[i - 1].getMetrics().notePx + staggeredShift(contexts[i - 1]) + context.getMetrics().extraLeftPx);
    const clefs = contexts.map((context, i) => i === 0 ? 0 : this.clefClearance(context));
    const last = contexts.length - 1;
    const endX = justifyWidth - 5 - contexts[last].getMetrics().notePx - staggeredShift(contexts[last]);
    if (last < 1 || contexts[last].getX() <= endX) return;
    const moveLeft = clearance => {
      let maxX = endX;
      const minX = [contexts[0].getX()];
      for (let i = 1; i <= last; i++) {
        minX.push(minX[i - 1] + Math.min(clearance[i], contexts[i].getX() - contexts[i - 1].getX()));
      }
      for (let i = last; i > 0 && contexts[i].getX() > maxX; i--) {
        contexts[i].setX(Math.max(minX[i], maxX));
        maxX = contexts[i].getX() - clearance[i];
      }
    };
    // (up to 2 px between the heads of a long run where there is room for it: only the last ones touched each other, Arends, viola m109)
    const slack = endX - contexts[0].getX() - heads.reduce((sum, head, i) => sum + head + clefs[i], 0);
    const between = contexts.length >= 24 ? Math.max(0, Math.min(2, slack / last)) : 0;
    moveLeft(heads.map((head, i) => head + clefs[i] + (i > 0 ? between : 0)));
    // (the room before the clefs only as far as the barline leaves it; a measure that goes over its barline without it too keeps it)
    const minFactor = contexts.length >= 24 ? 0.9 : 1;
    const clefRoom = clefs.reduce((sum, clef) => sum + clef, 0);
    const excess = contexts[last].getX() - endX / minFactor;
    if (excess > 0 && excess <= clefRoom) {
      const share = 1 - excess / clefRoom;
      moveLeft(heads.map((head, i) => head + share * clefs[i]));
    }
    // No such space (left): take it from all ticks alike, so that a head goes under the one before it by at most a tenth of its
    //   width, less visible than the last note on the barline. Only in a long run of ticks: in a measure with a few notes, the
    //   heads of notes that touch stay beside each other (ShortTieNoteheads_Test.ts, UnisonWholeNotesSymbolsLeft_Test.ts).
    const lastX = contexts[last].getX();
    if (lastX > endX && minFactor < 1) {
      const factor = Math.max(minFactor, endX / lastX);
      contexts.forEach(context => context.setX(context.getX() * factor));
    }
  }

  // Calculate the total cost of this formatting decision.
  evaluate() {
    const justifyWidth = this.justifyWidth;
    // Calculate available slack per tick context. This works out how much freedom
    // to move a context has in either direction, without affecting other notes.
    this.contextGaps = { total: 0, gaps: [] };
    this.tickContexts.list.forEach((tick, index) => {
      if (index === 0) return;
      const prevTick = this.tickContexts.list[index - 1];
      const prevContext = this.tickContexts.map[prevTick];
      const context = this.tickContexts.map[tick];
      const prevMetrics = prevContext.getMetrics();

      const insideRightEdge = prevContext.getX() + prevMetrics.width;
      const insideLeftEdge = context.getX();
      const gap = insideLeftEdge - insideRightEdge;
      this.contextGaps.total += gap;
      this.contextGaps.gaps.push({ x1: insideRightEdge, x2: insideLeftEdge });

      // Tell the tick contexts how much they can reposition themselves.
      context.getFormatterMetrics().freedom.left = gap;
      prevContext.getFormatterMetrics().freedom.right = gap;
    });

    // Calculate mean distance in each voice for each duration type, then calculate
    // how far each note is from the mean.
    const durationStats = this.durationStats = {};

    function updateStats(duration, space) {
      const stats = durationStats[duration];
      if (stats === undefined) {
        durationStats[duration] = { mean: space, count: 1 };
      } else {
        stats.count += 1;
        stats.mean = (stats.mean + space) / 2;
      }
    }

    this.voices.forEach(voice => {
      voice.getTickables().forEach((note, i, notes) => {
        // VexFlowPatch: the duration key (getTicks().clone().simplify().toString()) is a pure
        // function of the note but was recomputed in the deviation loop below - a Fraction clone +
        // simplify + string per note, twice. Compute it once and stash it on the (persistent,
        // per-Tickable) formatter metrics so the second loop can reuse it instead of recomputing.
        const duration = note.getTicks().clone().simplify().toString();
        const metrics = note.getMetrics();
        const formatterMetrics = note.getFormatterMetrics();
        formatterMetrics.duration = duration;
        const leftNoteEdge = note.getX() + metrics.noteWidth +
          metrics.modRightPx + metrics.extraRightPx;
        let space = 0;

        if (i < (notes.length - 1)) {
          const rightNote = notes[i + 1];
          const rightMetrics = rightNote.getMetrics();
          const rightNoteEdge = rightNote.getX() -
            rightMetrics.modLeftPx - rightMetrics.extraLeftPx;

          space = rightNoteEdge - leftNoteEdge;
          formatterMetrics.space.used = rightNote.getX() - note.getX();
          rightNote.getFormatterMetrics().freedom.left = space;
        } else {
          space = justifyWidth - leftNoteEdge;
          formatterMetrics.space.used = justifyWidth - note.getX();
        }

        formatterMetrics.freedom.right = space;
        updateStats(duration, formatterMetrics.space.used);
      });
    });

    // Calculate how much each note deviates from the mean. Loss function is square
    // root of the sum of squared deviations.
    let totalDeviation = 0;
    this.voices.forEach(voice => {
      voice.getTickables().forEach((note) => {
        const metrics = note.getFormatterMetrics();
        const duration = metrics.duration; // VexFlowPatch: reuse the key computed in the mean-spacing loop above
        metrics.iterations += 1;
        metrics.space.deviation = metrics.space.used - durationStats[duration].mean;
        metrics.space.mean = durationStats[duration].mean;

        totalDeviation += Math.pow(durationStats[duration].mean, 2);
      });
    });

    this.totalCost = Math.sqrt(totalDeviation);
    this.lossHistory.push(this.totalCost);
    return this;
  }

  // Run a single iteration of rejustification. At a high level, this method calculates
  // the overall "loss" (or cost) of this layout, and repositions tickcontexts in an
  // attempt to reduce the cost. You can call this method multiple times until it finds
  // and oscillates around a global minimum.
  tune() {
    const sum = (means) => means.reduce((a, b) => a + b);

    // Move `current` tickcontext by `shift` pixels, and adjust the freedom
    // on adjacent tickcontexts.
    function move(current, prev, next, shift) {
      current.setX(current.getX() + shift);
      current.getFormatterMetrics().freedom.left += shift;
      current.getFormatterMetrics().freedom.right -= shift;

      if (prev) prev.getFormatterMetrics().freedom.right += shift;
      if (next) next.getFormatterMetrics().freedom.left -= shift;
    }

    let shift = 0;
    this.tickContexts.list.forEach((tick, index, list) => {
      const context = this.tickContexts.map[tick];
      const prevContext = (index > 0) ? this.tickContexts.map[list[index - 1]] : null;
      const nextContext = (index < list.length - 1) ? this.tickContexts.map[list[index + 1]] : null;

      move(context, prevContext, nextContext, shift);

      const cost = -sum(
        context.getTickables().map(t => t.getFormatterMetrics().space.deviation));

      if (cost > 0) {
        shift = -Math.min(context.getFormatterMetrics().freedom.right, Math.abs(cost));
      } else if (cost < 0) {
        if (nextContext) {
          shift = Math.min(nextContext.getFormatterMetrics().freedom.right, Math.abs(cost));
        } else {
          shift = 0;
        }
      }

      const minShift = Math.min(5, Math.abs(shift));
      shift = shift > 0 ? minShift : -minShift;
    });

    return this.evaluate();
  }

  // This is the top-level call for all formatting logic completed
  // after `x` *and* `y` values have been computed for the notes
  // in the voices.
  postFormat() {
    const postFormatContexts = (contexts) =>
      contexts.list.forEach(tick => contexts.map[tick].postFormat());

    postFormatContexts(this.modiferContexts);
    postFormatContexts(this.tickContexts);

    return this;
  }

  // Take all `voices` and create `ModifierContext`s out of them. This tells
  // the formatters that the voices belong on a single stave.
  joinVoices(voices) {
    this.createModifierContexts(voices);
    this.hasMinTotalWidth = false;
    return this;
  }

  // Align rests in voices, justify the contexts, and position the notes
  // so voices are aligned and ready to render onto the stave. This method
  // mutates the `x` positions of all tickables in `voices`.
  //
  // Voices are full justified to fit in `justifyWidth` pixels.
  //
  // Set `options.context` to the rendering context. Set `options.align_rests`
  // to true to enable rest alignment.
  format(voices, justifyWidth, options) {
    const opts = {
      align_rests: false,
      context: null,
      stave: null,
    };

    Vex.Merge(opts, options);
    this.voices = voices;
    this.alignRests(voices, opts.align_rests);
    this.createTickContexts(voices);
    this.preFormat(justifyWidth, opts.context, voices, opts.stave);

    // Only postFormat if a stave was supplied for y value formatting
    if (opts.stave) this.postFormat();

    return this;
  }

  // This method is just like `format` except that the `justifyWidth` is inferred
  // from the `stave`.
  formatToStave(voices, stave, options) {
    // VexFlowPatch: leaves the repeat dots before the end barline their room, see Stave.getNoteJustifyWidth()
    const justifyWidth = stave.getNoteJustifyWidth();
    L('Formatting voices to width: ', justifyWidth);
    const opts = { context: stave.getContext() };
    Vex.Merge(opts, options);
    return this.format(voices, justifyWidth, opts);
  }
}
