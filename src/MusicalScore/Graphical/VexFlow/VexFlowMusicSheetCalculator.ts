import { TieTypes } from "../../../Common/Enums";
import { AccidentalEnum } from "../../../Common/DataObjects/Pitch";
import { MusicSheetCalculator } from "../MusicSheetCalculator";
import { VexFlowGraphicalSymbolFactory } from "./VexFlowGraphicalSymbolFactory";
import { GraphicalMeasure } from "../GraphicalMeasure";
import { VexFlowMeasureRepeat } from "./VexFlowMeasureRepeat";
import { MeasureRepeatInstruction, MeasureRepeatType } from "../../VoiceData/Instructions/MeasureRepeatInstruction";
import { StaffLine } from "../StaffLine";
import { SkyBottomLineBatchCalculator } from "../SkyBottomLineBatchCalculator";
import { SkyBottomLineCalculator } from "../SkyBottomLineCalculator";
import { Fonts } from "../../../Common/Enums/Fonts";
import { FontStyles } from "../../../Common/Enums/FontStyles";
import { StemDirectionType, VoiceEntry } from "../../VoiceData/VoiceEntry";
import { GraphicalNote } from "../GraphicalNote";
import { GraphicalStaffEntry } from "../GraphicalStaffEntry";
import { GraphicalVoiceEntry } from "../GraphicalVoiceEntry";
import { GraphicalTie } from "../GraphicalTie";
import { Tie } from "../../VoiceData/Tie";
import { DirectionFermata, SourceMeasure } from "../../VoiceData/SourceMeasure";
import { SourceStaffEntry } from "../../VoiceData/SourceStaffEntry";
import { MultiExpression, MultiExpressionEntry } from "../../VoiceData/Expressions/MultiExpression";
import { AlignmentType, RepetitionInstruction, RepetitionInstructionEnum } from "../../VoiceData/Instructions/RepetitionInstruction";
import { Beam } from "../../VoiceData/Beam";
import { ClefInstruction } from "../../VoiceData/Instructions/ClefInstruction";
import { OctaveEnum, OctaveShift } from "../../VoiceData/Expressions/ContinuousExpressions/OctaveShift";
import { Fraction } from "../../../Common/DataObjects/Fraction";
import { LyricWord } from "../../VoiceData/Lyrics/LyricsWord";
import { OrnamentContainer, OrnamentEnum } from "../../VoiceData/OrnamentContainer";
import { Articulation } from "../../VoiceData/Articulation";
import { Tuplet } from "../../VoiceData/Tuplet";
import { IVerticalMeasureFormat, VexFlowMeasure } from "./VexFlowMeasure";
import { ClearanceBox, CrossStaffExpressionClearance } from "./CrossStaffExpressionClearance";
import { VexFlowTextMeasurer } from "./VexFlowTextMeasurer";
import Vex from "vexflow";
import VF = Vex.Flow;
import { log } from "../../../Common/Logging";
import { ICrossStaffTremoloBlock, ITremoloNoteFrame, ITremoloStrokes, unitInPixels, VexFlowMusicSheetDrawer } from "./VexFlowMusicSheetDrawer";
import { VexFlowGraphicalNote } from "./VexFlowGraphicalNote";
import { CrossStaffChord } from "./CrossStaffChord";
import { CrossStaffCurve, CrossStaffCurveLayoutGeometry } from "./CrossStaffCurve";
import { TechnicalInstruction } from "../../VoiceData/Instructions/TechnicalInstruction";
import { GraphicalLyricEntry } from "../GraphicalLyricEntry";
import { LyricsEntry } from "../../VoiceData/Lyrics/LyricsEntry";
import { GraphicalLyricWord } from "../GraphicalLyricWord";
import { VexFlowStaffEntry } from "./VexFlowStaffEntry";
import { VexFlowOctaveShift } from "./VexFlowOctaveShift";
import { VexFlowInstantaneousDynamicExpression } from "./VexFlowInstantaneousDynamicExpression";
import { Slur } from "../../VoiceData/Expressions/ContinuousExpressions/Slur";
/* VexFlow Version - for later use
// import { VexFlowSlur } from "./VexFlowSlur";
// import { VexFlowStaffLine } from "./VexFlowStaffLine";
// import { VexFlowVoiceEntry } from "./VexFlowVoiceEntry";
*/
import { PointF2D } from "../../../Common/DataObjects/PointF2D";
import { TextAlignmentEnum, TextAlignment } from "../../../Common/Enums/TextAlignment";
import { GraphicalSlur } from "../GraphicalSlur";
import { BoundingBox } from "../BoundingBox";
import { ContDynamicEnum, ContinuousDynamicExpression } from "../../VoiceData/Expressions/ContinuousExpressions/ContinuousDynamicExpression";
import { VexFlowContinuousDynamicExpression } from "./VexFlowContinuousDynamicExpression";
import { GraphicalInstantaneousDynamicExpression } from "../GraphicalInstantaneousDynamicExpression";
import { GraphicalContinuousDynamicExpression } from "../GraphicalContinuousDynamicExpression";
import { GraphicalUnknownExpression } from "../GraphicalUnknownExpression";
import { AbstractGraphicalExpression } from "../AbstractGraphicalExpression";
import { AbstractExpression } from "../../VoiceData/Expressions/AbstractExpression";
import { AbstractTempoExpression } from "../../VoiceData/Expressions/AbstractTempoExpression";
import { InstantaneousTempoExpression, MetronomeNoteGroup, TempoType } from "../../VoiceData/Expressions/InstantaneousTempoExpression";
import { AlignRestOption } from "../../../OpenSheetMusicDisplay/OSMDOptions";
import { VexFlowStaffLine } from "./VexFlowStaffLine";
import { EngravingRules } from "../EngravingRules";
import { VexflowStafflineNoteCalculator } from "./VexflowStafflineNoteCalculator";
import { MusicSystem } from "../MusicSystem";
import { GraphicalMusicPage } from "../GraphicalMusicPage";
import { NoteTypeHandler } from "../../VoiceData/NoteType";
import { VexFlowConverter } from "./VexFlowConverter";
import { TabNote } from "../../VoiceData/TabNote";
import { PlacementEnum } from "../../VoiceData/Expressions";
import { GraphicalChordSymbolContainer } from "../GraphicalChordSymbolContainer";
import { RehearsalExpression } from "../../VoiceData/Expressions/RehearsalExpression";
import { SystemLinesEnum } from "../SystemLinesEnum";
import { Pedal } from "../../VoiceData/Expressions/ContinuousExpressions/Pedal";
import { VexFlowPedal } from "./VexFlowPedal";
import { MusicSymbol } from "../MusicSymbol";
import { VexFlowVoiceEntry } from "./VexFlowVoiceEntry";
import { CollectionUtil } from "../../../Util/CollectionUtil";
import { CooperativeYielder } from "../../../Util/CooperativeYielder";
import { GraphicalGlissando } from "../GraphicalGlissando";
import { Glissando } from "../../VoiceData/Glissando";
import { VexFlowGlissando } from "./VexFlowGlissando";
import { WavyLine } from "../../VoiceData/Expressions/ContinuousExpressions/WavyLine";
import { VexFlowVibratoBracket } from "./VexFlowVibratoBracket";
import { GraphicalKeyboardHandBracket } from "../GraphicalKeyboardHandBracket";
import { KeyboardHand } from "../../VoiceData/OtherTechnical";
import { Staff } from "../../VoiceData/Staff";
import { Note, TremoloBetweenNotes } from "../../VoiceData/Note";
import { DynamicEnum, InstantaneousDynamicExpression } from "../../VoiceData/Expressions/InstantaneousDynamicExpression";
import { GeometricSkyBottomLineContext } from "../GeometricSkyBottomLineContext";
import { GraphicalInstantaneousTempoExpression } from "../GraphicalInstantaneousTempoExpression";
import { attachVerseCues, verseCueOverhang } from "../VerseCue";

/** A dynamic (instantaneous or verbal) or a wedge on one side of one staff of a measure,
 *  see VexFlowMusicSheetCalculator.fitExpressionsToFormattedEntries(). */
interface ExpressionSlot {
  timestamp: number;
  endTimestamp: number;
  /** a wedge's stop as written (ContinuousDynamicExpression.StopTimestamp) */
  stopTimestamp?: number;
  /** a diminuendo ends at the left border of the note after its stop */
  diminuendo?: boolean;
  below: boolean;
  isLabel: boolean;
  /** label borders relative to the x of timestamp */
  left: number;
  right: number;
  text: string;
  /** for the first wedge of a pair (wedgeStartingAtStop()): the stop of the second one, in the measure. The pair is reserved as one. */
  pairStop?: number;
  /** the second wedge of a pair: reserved with the first one */
  pairedPrevious?: boolean;
  /** the measure of the column whose staff entries place the slot, if not the pair's (a pedal mark at a time only another
   *  staff plays, drawn at that staff's note) */
  placedBy?: VexFlowMeasure;
}

interface ExpressionPair {
  measure: VexFlowMeasure;
  earlier: ExpressionSlot;
  later: ExpressionSlot;
  /** distance the later label must keep from the earlier one */
  need: number;
}

/** Extents of a drawing, in pixels relative to its staffline and the top line of its staff. */
interface IMetronomeBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface IMetronomePlacement {
  measure: VexFlowMeasure;
  expression: InstantaneousTempoExpression;
  mark: VF.StaveTempo;
  bounds: IMetronomeBounds;
  yShift: number;
  /** Whether the mark is where the existing layout draws it, which already reserves space for it. */
  existingPosition: boolean;
  /** Whether the mark is placed below its staff (InstantaneousTempoExpression.metronomeBelow). */
  below: boolean;
  /** Whether the mark has been placed on one line with the words of its direction (moveMetronomeMark()). */
  inRow?: boolean;
}

/** Where a pedal stop between two staff entries is drawn: fraction of the way from entry to after (or to the
 *  measure end when after is undefined). */
interface PedalReleaseAnchor {
  entry: GraphicalStaffEntry;
  after: GraphicalStaffEntry;
  fraction: number;
  /** a staff entry of another staff of the measure at exactly the time, where the mark is drawn instead of interpolating */
  atTime?: GraphicalStaffEntry;
}

export class VexFlowMusicSheetCalculator extends MusicSheetCalculator {
  /** The room after the notes of a pickup measure at its least width (units):
   *  what VexFlow keeps free of notes when it justifies a measure. */
  private static readonly pickupMeasureEndRoom: number = 1.0;

  /** space needed for a dash for lyrics spacing, calculated once */
  private dashSpace: number;
  public beamsNeedUpdate: boolean = false;
  /** Per-staff overflow (in pre-elongation units) of the previous measure's last lyric/chord
   *  past its bar line. Used to prevent the next measure's first lyric/chord from colliding
   *  with the overflow. Indexed first by Staff, then by verse/container index. */
  private previousLyricOverflowsByStaff: Map<Staff, number[]> = new Map<Staff, number[]>();
  private previousChordOverflowsByStaff: Map<Staff, number[]> = new Map<Staff, number[]>();
  /** The format of each vertical measure in formatMeasures(), for the next skyline calculation, which formats every measure
   *  again: the repeats of these formats are skipped (see VexFlowMeasure.format()). Used once, by calculateSkyBottomLines(). */
  private formatMeasuresFormats: Map<SourceMeasure, IVerticalMeasureFormat> = undefined;
  /** Multi-measure repeat units awaiting skyline reservation in the current render. */
  private measureRepeatUnitsPendingSkyline: VexFlowMeasureRepeat[] = [];
  private metronomePlacements: IMetronomePlacement[] = [];

  constructor(rules: EngravingRules) {
    super();
    this.rules = rules;
    // per instance, not static: see EngravingRules.SymbolFactory. A factory set by the app is kept.
    if (!this.rules.SymbolFactory) {
      this.rules.SymbolFactory = new VexFlowGraphicalSymbolFactory();
    }
    if (!this.rules.TextMeasurer) {
      // rules that weren't created by an OSMD instance, which sets its rules' measurer (per instance, not static:
      //   see EngravingRules.TextMeasurer)
      this.rules.TextMeasurer = new VexFlowTextMeasurer(this.rules);
    }
    this.stafflineNoteCalculator = new VexflowStafflineNoteCalculator(this.rules);
  }

  /** Creates the graphical measures, staff entries and notes, with this instance's VexFlow settings (see
   *  VexFlowConverter.applyRulesToVexFlow()): the VexFlow notes get their glyph scale when they are created.
   */
  public prepareGraphicalMusicSheet(): void {
    VexFlowConverter.applyRulesToVexFlow(this.rules);
    super.prepareGraphicalMusicSheet();
  }

  /** Calculates the layout, with this instance's VexFlow settings (see VexFlowConverter.applyRulesToVexFlow()):
   *  another OSMD instance on the page may have set its own since this one's last layout.
   */
  public calculate(): void {
    VexFlowConverter.applyRulesToVexFlow(this.rules);
    super.calculate();
  }

  protected clearRecreatedObjects(): void {
    super.clearRecreatedObjects();
    this.stafflineNoteCalculator = new VexflowStafflineNoteCalculator(this.rules);
    // Reset the measure-to-measure carry state of the lyrics/chord symbol elongation calculation:
    // it is rebuilt during each render's width calculation, but without the reset, the trailing
    // overflow of the last lyric measure leaked into the *next* render's first measures
    // (when no later measure with staff entries overwrote it), making re-renders elongate
    // slightly differently than the first render.
    this.previousLyricOverflowsByStaff.clear();
    this.previousChordOverflowsByStaff.clear();
    this.metronomePlacements = [];
    this.dashSpace = undefined;
    for (const graphicalMeasures of this.graphicalMusicSheet.MeasureList) {
      for (const graphicalMeasure of graphicalMeasures) {
        (<VexFlowMeasure>graphicalMeasure)?.clean();
      }
    }
  }

  protected formatMeasures(): void {
    // let totalFinalizeBeamsTime: number = 0;
    this.formatMeasuresFormats = new Map<SourceMeasure, IVerticalMeasureFormat>();
    for (const verticalMeasureList of this.graphicalMusicSheet.MeasureList) {
      if (!verticalMeasureList || !verticalMeasureList[0]) {
        continue;
      }
      const firstVisibleMeasure: VexFlowMeasure = verticalMeasureList.find(measure => measure?.isVisible()) as VexFlowMeasure;
      // first measure has formatting method as lambda function object, but formats all measures. TODO this could be refactored
      firstVisibleMeasure.format(this.formatMeasuresFormats); // (records the format, see formatMeasuresFormats)
      for (const measure of verticalMeasureList) {
        for (const staffEntry of measure.staffEntries) {
          (<VexFlowStaffEntry>staffEntry).calculateXPosition();
        }
        // const t0: number = performance.now();
        if (true || this.beamsNeedUpdate) {
          // finalizeBeams takes a few milliseconds, so we can save some performance here sometimes,
          // but we'd have to check for every setting change that would affect beam rendering. See #843
          (measure as VexFlowMeasure).finalizeBeams(); // without this, when zooming a lot (e.g. 250%), beams keep their old, now wrong slope.
          // totalFinalizeBeamsTime += performance.now() - t0;
          // console.log("Total calls to finalizeBeams in VexFlowMusicSheetCalculator took " + totalFinalizeBeamsTime + " milliseconds.");
        }
      }
    }
    this.beamsNeedUpdate = false;
    this.prepareMeasureRepeats();
  }

  /** Assigns repeat signs after fully written-out measures establish widths and system breaks. */
  private prepareMeasureRepeats(): void {
    this.measureRepeatUnitsPendingSkyline = [];
    // Index measures by staff and clear repeat assignments from prior renders.
    const measuresByStaff: Map<number, Map<SourceMeasure, VexFlowMeasure>> = new Map<number, Map<SourceMeasure, VexFlowMeasure>>();
    for (const verticalMeasures of this.graphicalMusicSheet.MeasureList) {
      for (const measure of verticalMeasures) {
        if (!(measure instanceof VexFlowMeasure)) {
          continue; // e.g. undefined for a multi-rest-collapsed staff
        }
        measure.MeasureRepeat = undefined;
        const staffIndex: number = measure.ParentStaff.idInMusicSheet;
        let byMeasure: Map<SourceMeasure, VexFlowMeasure> = measuresByStaff.get(staffIndex);
        if (!byMeasure) {
          byMeasure = new Map<SourceMeasure, VexFlowMeasure>();
          measuresByStaff.set(staffIndex, byMeasure);
        }
        byMeasure.set(measure.parentSourceMeasure, measure);
      }
    }
    // An incremental render (OpenSheetMusicDisplay.renderNext()) lays the sheet out from the first measure render() draws to the
    //   end of the batch and draws only complete systems, which hold all their units and the patterns before them, like in render().
    //   (A unit reaching past the end of the batch, see tryCreateMeasureRepeat(), is in the last system, which isn't drawn yet.)
    if (!this.rules.RenderMeasureRepeats) {
      return;
    }

    const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
    const staffIndicesWithDeclarations: Set<number> = new Set<number>();
    for (const sourceMeasure of sourceMeasures) {
      for (const staffIndex of sourceMeasure.MeasureRepeatInstructions.keys()) {
        staffIndicesWithDeclarations.add(staffIndex);
      }
    }
    for (const staffIndex of staffIndicesWithDeclarations) {
      const byMeasure: Map<SourceMeasure, VexFlowMeasure> = measuresByStaff.get(staffIndex);
      if (!byMeasure) {
        continue;
      }
      const wavyLineRanges: {start: number, end: number}[] = this.findWavyLineRanges(sourceMeasures, staffIndex);
      for (const unit of VexFlowMusicSheetCalculator.findMeasureRepeatUnits(sourceMeasures, staffIndex)) {
        this.tryCreateMeasureRepeat(sourceMeasures, byMeasure, staffIndex, unit, wavyLineRanges);
      }
    }
  }

  /** Groups each staff's contiguous valid repeat declarations into complete units. */
  private static findMeasureRepeatUnits(measures: SourceMeasure[], staffIndex: number):
      {unitStart: number, length: number, slashes: number}[] {
    const units: {unitStart: number, length: number, slashes: number}[] = [];
    let active: MeasureRepeatInstruction;
    let runStart: number = 0;
    const closeRun: (runEnd: number) => void = (runEnd: number): void => {
      if (!active) {
        return;
      }
      for (let unitStart: number = runStart; unitStart + active.measures <= runEnd; unitStart += active.measures) {
        units.push({unitStart, length: active.measures, slashes: active.slashes});
      }
    };
    for (let index: number = 0; index < measures.length; index++) {
      const declarations: MeasureRepeatInstruction[] = measures[index].MeasureRepeatInstructions.get(staffIndex);
      if (!declarations || declarations.length === 0) {
        continue;
      }
      closeRun(index); // any declaration (valid or not) ends the previous run right before this measure
      active = declarations.length === 1 && declarations[0].type === MeasureRepeatType.Start ? declarations[0] : undefined;
      runStart = index;
    }
    closeRun(measures.length);
    return units;
  }

  /** Assigns a repeat sign when its unit and referenced pattern are visible and abbreviable. */
  private tryCreateMeasureRepeat(sourceMeasures: SourceMeasure[], byMeasure: Map<SourceMeasure, VexFlowMeasure>, staffIndex: number,
      unit: {unitStart: number, length: number, slashes: number}, wavyLineRanges: {start: number, end: number}[]): void {
    if (unit.unitStart < this.rules.MinMeasureToDrawIndex || unit.unitStart + unit.length - 1 > this.rules.MaxMeasureToDrawIndex) {
      // Avoid assignments to measures outside the current draw range.
      return;
    }
    const unitMeasures: VexFlowMeasure[] = [];
    for (let i: number = 0; i < unit.length; i++) {
      const graphicalMeasure: VexFlowMeasure = byMeasure.get(sourceMeasures[unit.unitStart + i]);
      if (!graphicalMeasure) {
        return;
      }
      unitMeasures.push(graphicalMeasure);
    }
    if (unitMeasures.some((measure: VexFlowMeasure): boolean => measure.isTabMeasure)) {
      return;
    }
    // A repeat sign requires every unit measure in one staff line.
    const staffLine: StaffLine = unitMeasures[0].ParentStaffLine;
    if (!staffLine || unitMeasures.some((measure: VexFlowMeasure): boolean => measure.ParentStaffLine !== staffLine)) {
      return;
    }
    const referenceStart: number = unit.unitStart - unit.length;
    if (referenceStart < 0) {
      return;
    }
    if (referenceStart < this.rules.MinMeasureToDrawIndex) {
      // The referenced pattern must be in the current draw range.
      return;
    }
    // The referenced pattern must be visible; it may be in another system.
    for (let i: number = 0; i < unit.length; i++) {
      if (!byMeasure.get(sourceMeasures[referenceStart + i])?.ParentStaffLine) {
        return;
      }
    }
    if (!VexFlowMusicSheetCalculator.canAbbreviateMeasureRepeatUnit(sourceMeasures, staffIndex, unit.unitStart, unit.length, wavyLineRanges)) {
      return;
    }
    const display: VexFlowMeasureRepeat = new VexFlowMeasureRepeat(unitMeasures, unit.slashes);
    if (unit.length > 1) {
      this.measureRepeatUnitsPendingSkyline.push(display);
    }
    for (const measure of unitMeasures) {
      measure.MeasureRepeat = display;
    }
  }

  /** Whether the unit can hide its notes without losing instructions, lyrics or connections to visible notation. */
  private static canAbbreviateMeasureRepeatUnit(sourceMeasures: SourceMeasure[], staffIndex: number, unitStart: number, length: number,
      wavyLineRanges: {start: number, end: number}[]): boolean {
    const previousMeasure: SourceMeasure = sourceMeasures[unitStart - 1];
    if (previousMeasure?.LastInstructionsStaffEntries[staffIndex]?.Instructions.length) {
      return false;
    }
    if (VexFlowMusicSheetCalculator.hasIncomingLyricExtender(sourceMeasures, unitStart, staffIndex)) {
      return false;
    }
    const unitMeasures: SourceMeasure[] = sourceMeasures.slice(unitStart, unitStart + length);
    const unitSet: Set<SourceMeasure> = new Set<SourceMeasure>(unitMeasures);
    for (let measureIndex: number = 0; measureIndex < unitMeasures.length; measureIndex++) {
      const measure: SourceMeasure = unitMeasures[measureIndex];
      if (measure.isReducedToMultiRest) {
        return false;
      }
      if (measure.FirstInstructionsStaffEntries[staffIndex]?.Instructions.length) {
        return false;
      }
      // Check advance instructions at internal unit barlines.
      if (measureIndex < unitMeasures.length - 1 && measure.LastInstructionsStaffEntries[staffIndex]?.Instructions.length) {
        return false;
      }
      const staffEntries: SourceStaffEntry[] = measure.getEntriesPerStaff(staffIndex);
      for (let entryIndex: number = 0; entryIndex < staffEntries.length; entryIndex++) {
        const sourceStaffEntry: SourceStaffEntry = staffEntries[entryIndex];
        // Preserve instructions inside a measure.
        if (entryIndex > 0 && sourceStaffEntry.Instructions.length) {
          return false;
        }
        for (const voiceEntry of sourceStaffEntry.VoiceEntries) {
          if (voiceEntry.IsGrace || !voiceEntry.LyricsEntries.isEmpty()) {
            return false;
          }
          for (const note of voiceEntry.Notes) {
            if (VexFlowMusicSheetCalculator.measureRepeatNoteCrosses(note, staffIndex, unitSet)) {
              return false;
            }
          }
        }
      }
    }
    const unitStartIndex: number = unitMeasures[0].measureListIndex;
    const unitEndIndex: number = unitMeasures[unitMeasures.length - 1].measureListIndex;
    if (wavyLineRanges.some((range: {start: number, end: number}): boolean =>
        range.start <= unitEndIndex && range.end >= unitStartIndex)) {
      return false;
    }
    return true;
  }

  /** Scan backwards to a rest-only entry or a lyric in any verse, matching calculateLyricExtend()'s forward scan. */
  private static hasIncomingLyricExtender(sourceMeasures: SourceMeasure[], unitStart: number, staffIndex: number): boolean {
    for (let measureIndex: number = unitStart - 1; measureIndex >= 0; measureIndex--) {
      const staffEntries: SourceStaffEntry[] = sourceMeasures[measureIndex].getEntriesPerStaff(staffIndex);
      for (let entryIndex: number = staffEntries.length - 1; entryIndex >= 0; entryIndex--) {
        const sourceStaffEntry: SourceStaffEntry = staffEntries[entryIndex];
        if (sourceStaffEntry.hasOnlyRests) {
          return false;
        }
        let hasExtend: boolean = false;
        let hasLyrics: boolean = false;
        for (const voiceEntry of sourceStaffEntry.VoiceEntries) {
          voiceEntry.LyricsEntries.forEach((_verse: string, lyricsEntry: LyricsEntry): void => {
            hasLyrics = true;
            hasExtend = hasExtend || lyricsEntry.extend;
          });
        }
        if (hasLyrics) {
          return hasExtend;
        }
      }
    }
    return false;
  }

  /** Whether a connection leaves this staff's unit, or a slur has an unattached end that may reach the barline. */
  private static measureRepeatNoteCrosses(note: Note, staffIndex: number, unitMeasures: Set<SourceMeasure>): boolean {
    const escapes: (other: Note) => boolean = (other: Note): boolean =>
      !!other && (!unitMeasures.has(other.SourceMeasure) || other.ParentStaff?.idInMusicSheet !== staffIndex);
    if (note.NoteTie?.Notes.some(escapes)) {
      return true;
    }
    if (note.NoteBeam?.Notes.some(escapes)) {
      return true;
    }
    if (note.NoteTuplets.some((tuplet: Tuplet): boolean => tuplet.Notes.some((group: Note[]): boolean => group.some(escapes)))) {
      return true;
    }
    if (note.Arpeggio?.notes.some(escapes) || note.ParentVoiceEntry?.NonArpeggiateNotes?.some(escapes)) {
      return true;
    }
    if (note.NoteSlurs?.some((slur: Slur): boolean => slur.HasUnattachedEnd || escapes(slur.StartNote) || escapes(slur.EndNote))) {
      return true;
    }
    const gliss: Glissando = note.NoteGlissando;
    if (gliss && (escapes(gliss.StartNote) || escapes(gliss.EndNote))) {
      return true;
    }
    const tremolo: TremoloBetweenNotes = note.TremoloInfo?.tremoloBetweenNotes;
    if (tremolo && (escapes(tremolo.startNote) || escapes(tremolo.stopNote))) {
      return true;
    }
    return false;
  }

  /** Collects trill wavy-line ranges for this staff. */
  private findWavyLineRanges(sourceMeasures: SourceMeasure[], staffIndex: number): {start: number, end: number}[] {
    const ranges: {start: number, end: number}[] = [];
    for (const measure of sourceMeasures) {
      const expressions: MultiExpression[] = measure.StaffLinkedExpressions[staffIndex];
      if (!expressions) {
        continue;
      }
      for (const multiExpression of expressions) {
        const wavyLine: WavyLine = multiExpression.WavyLineStart;
        if (!wavyLine) {
          continue;
        }
        const endMeasure: SourceMeasure = wavyLine.ParentEndMultiExpression?.SourceMeasureParent;
        // An unclosed wavy line is drawn from the first rendered measure, even before its declaration.
        ranges.push({start: endMeasure ? measure.measureListIndex : 0, end: endMeasure ? endMeasure.measureListIndex : Number.MAX_SAFE_INTEGER});
      }
    }
    return ranges;
  }

  /** Places the fermatas given as directions (SourceMeasure.directionFermatas) clear of what is over (or under) the staff there: at a
   *  note of that time over its head, else between the notes before and after it, as far as its time is between theirs. */
  protected calculateDirectionFermatas(): void {
    for (const measures of this.graphicalMusicSheet.MeasureList) {
      for (const graphicalMeasure of measures) {
        const measure: VexFlowMeasure = graphicalMeasure as VexFlowMeasure;
        if (!measure) {
          continue;
        }
        measure.directionFermatas = [];
        const fermatas: DirectionFermata[] = measure.parentSourceMeasure?.directionFermatas;
        if (!fermatas?.length || !measure.ParentStaffLine || !measure.isVisible()) {
          continue;
        }
        for (const fermata of fermatas) {
          if (fermata.staffIndex !== measure.ParentStaff.idInMusicSheet) {
            continue;
          }
          const headCentre: number = 0.6;
          const entries: GraphicalStaffEntry[] = measure.staffEntries.filter(e => e.relInMeasureTimestamp);
          const before: GraphicalStaffEntry = [...entries].reverse().find(e => e.relInMeasureTimestamp.lte(fermata.timestamp));
          const after: GraphicalStaffEntry = entries.find(e => fermata.timestamp.lt(e.relInMeasureTimestamp));
          const startX: number = before ? before.PositionAndShape.RelativePosition.x + headCentre : measure.beginInstructionsWidth + headCentre;
          const endX: number = after ? after.PositionAndShape.RelativePosition.x + headCentre : measure.PositionAndShape.Size.width;
          const startTime: number = before?.relInMeasureTimestamp.RealValue ?? 0;
          const endTime: number = (after?.relInMeasureTimestamp ?? measure.parentSourceMeasure.Duration).RealValue;
          const x: number = endTime > startTime ?
            startX + (endX - startX) * Math.min(1, (fermata.timestamp.RealValue - startTime) / (endTime - startTime)) : startX;
          const box: VF.BoundingBox =
            (VF.Glyph as any).outlineBox(fermata.inverted ? "v5b" : "v43", (VF as any).DEFAULT_NOTATION_FONT_SCALE);
          const top: number = box.getY() / unitInPixels;
          const bottom: number = top + box.getH() / unitInPixels;
          const left: number = measure.PositionAndShape.RelativePosition.x + x + box.getX() / unitInPixels;
          const right: number = left + box.getW() / unitInPixels;
          const skyBottomLine: SkyBottomLineCalculator = measure.ParentStaffLine.SkyBottomLineCalculator;
          const gap: number = 0.4;
          let y: number;
          if (fermata.inverted) {
            y = Math.max(measure.ParentStaffLine.StaffHeight, skyBottomLine.getBottomLineMaxInRange(left, right)) + gap - top;
            skyBottomLine.updateBottomLineInRange(left, right, y + bottom);
          } else {
            y = Math.min(0, skyBottomLine.getSkyLineMinInRange(left, right)) - gap - bottom;
            skyBottomLine.updateSkyLineInRange(left, right, y + top);
          }
          measure.directionFermatas.push({ inverted: fermata.inverted, x: x * unitInPixels, y: y * unitInPixels });
        }
      }
    }
  }

  /** Reserve after calculateSkyBottomLines() replaces the skyline and before measure numbers are placed above it. */
  protected reserveSkylineForMeasureRepeats(): void {
    for (const display of this.measureRepeatUnitsPendingSkyline) {
      display.reserveSkyline();
    }
  }

  /**
   * The sky line is measured up to 10 staff spaces over the staff (SkyBottomLineCalculator draws the measure 100 px down): an
   * ornament with accidental marks on a high up stem reached over that, and its upper mark came under the staff above (Schubert,
   * Arpeggione Sonata III m255, piano: the natural over the turn). Same as osmd-dart.
   */
  protected reserveOrnamentsOverSkylineRange(): void {
    for (const musicSystem of this.musicSystems) {
      for (const staffLine of musicSystem.StaffLines) {
        for (const measure of staffLine.Measures as VexFlowMeasure[]) {
          for (const ink of measure?.OrnamentInk ?? []) {
            if (ink.top < -VexFlowMusicSheetCalculator.skylineRange) {
              staffLine.SkyBottomLineCalculator.updateSkyLineInRange(ink.left, ink.right, ink.top);
            }
          }
        }
      }
    }
  }
  private static readonly skylineRange: number = 10;

  /**
   * Reserves the strokes of the tremolos between two notes in the sky and bottom lines of their staffline, with the geometry the
   * drawer draws them with (VexFlowMusicSheetDrawer.tremoloStrokesBetweenNotes()), from where the skyline calculation formatted
   * and drew the notes: the skyline calculation doesn't draw the strokes, so the texts placed by the lines went on them where they
   * reach past the stems (Bowen, Viola Sonata No. 2 m119 viola: "trem." under the strokes between A3 and C4, its start kept
   * after the beginning of the measure, right of the first stem; 81sabo B6-P02-14-APP020). Same as osmd-dart.
   */
  protected reserveTremolosBetweenNotes(): void {
    for (const musicSystem of this.musicSystems) {
      for (const staffLine of musicSystem.StaffLines) {
        for (const measure of staffLine.Measures as VexFlowMeasure[]) {
          if (!measure || measure.isTabMeasure || measure.NotesAreAbbreviated) {
            continue;
          }
          for (const staffEntry of measure.staffEntries) {
            for (const voiceEntry of staffEntry.graphicalVoiceEntries) {
              for (const graphicalNote of voiceEntry.notes) {
                const tremolo: TremoloBetweenNotes = graphicalNote.sourceNote.TremoloInfo?.tremoloBetweenNotes;
                if (!tremolo || tremolo.stopNote !== graphicalNote.sourceNote || !(tremolo.strokes > 0)) {
                  continue;
                }
                try {
                  // between the staves of a system: in the staffline the strokes are anchored to (Sibelius, Violin Concerto III
                  //   piano m261: under the right hand's staff, where the dynamics and wedges below it then go under them)
                  const block: ICrossStaffTremoloBlock = VexFlowMusicSheetDrawer.crossStaffTremoloBlock(tremolo, this.rules,
                    VexFlowMusicSheetCalculator.tremoloNoteFrame);
                  const strokes: ITremoloStrokes = block ? VexFlowMusicSheetDrawer.crossStaffTremoloStrokes(block) :
                    VexFlowMusicSheetDrawer.tremoloStrokesBetweenNotes(tremolo,
                    graphicalNote as VexFlowGraphicalNote, staffLine, this.rules, VexFlowMusicSheetCalculator.tremoloNoteFrame);
                  if (strokes) {
                    VexFlowMusicSheetDrawer.mergeTremoloStrokesIntoSkyBottomLine((block?.anchorStaffLine ?? staffLine).SkyBottomLineCalculator,
                                                                                strokes, 0, 0);
                  }
                } catch (ex) {
                  log.warn("VexFlowMusicSheetCalculator.reserveTremolosBetweenNotes", ex);
                }
              }
            }
          }
        }
      }
    }
  }

  /** The VexFlow pixels of a note to units in its staffline: relative to its stave, which the skyline calculation may have moved
   *  (as calculateKeyboardHandBracket()). The note's y values are taken again from where its stave is now, as drawing the voices
   *  does (Voice.draw() sets each note's stave): a lazily reused skyline skips that draw. */
  private static tremoloNoteFrame(graphicalNote: VexFlowGraphicalNote): ITremoloNoteFrame {
    return VexFlowMusicSheetDrawer.staffLineNoteFrame(graphicalNote);
  }


  /** Text of a hand in a keyboard score: l.h., r.h. (also without dots and spaces), m.s., m.d. (sinistra, destra). */
  private static readonly keyboardHandTextPattern: RegExp = /^\s*(l\.?\s*h|r\.?\s*h|m\.?\s*s|m\.?\s*d)\.?\s*$/i;

  protected calculateKeyboardHandBrackets(): void {
    for (const musicSystem of this.musicSystems) {
      for (const staffLine of musicSystem.StaffLines) {
        staffLine.KeyboardHandBrackets = [];
        if (!this.rules.RenderKeyboardHandBrackets || staffLine.ParentStaff?.isTab) {
          continue;
        }
        for (const measure of staffLine.Measures) {
          for (const staffEntry of measure.staffEntries) {
            for (const voiceEntry of staffEntry.graphicalVoiceEntries) {
              for (const graphicalNote of voiceEntry.notes) {
                const hand: KeyboardHand = graphicalNote.sourceNote?.KeyboardHandBracket?.KeyboardHand;
                if (hand === undefined || !graphicalNote.sourceNote.PrintObject) {
                  continue;
                }
                const bracket: GraphicalKeyboardHandBracket =
                  this.calculateKeyboardHandBracket(graphicalNote as VexFlowGraphicalNote, hand, staffLine);
                if (bracket) {
                  staffLine.KeyboardHandBrackets.push(bracket);
                  this.reserveKeyboardHandBracket(bracket, staffLine);
                }
              }
            }
          }
        }
      }
    }
  }

  /**
   * The bracket of a note: its vertical line left of everything printed at the note's time on its staff (noteheads, also displaced
   * ones, and so the stems down beside them, accidentals, grace notes), so it doesn't run through a notehead or accidental of another
   * voice either, and its hook at the edge of the notehead away from the line (the hook encloses the notehead):
   * the top edge for the left hand, the bottom edge for the right hand.
   */
  private calculateKeyboardHandBracket(graphicalNote: VexFlowGraphicalNote, hand: KeyboardHand, staffLine: StaffLine): GraphicalKeyboardHandBracket {
    const staffEntry: GraphicalStaffEntry = graphicalNote.parentVoiceEntry?.parentStaffEntry;
    const measure: VexFlowMeasure = staffEntry?.parentMeasure as VexFlowMeasure;
    const stave: VF.Stave = measure?.getVFStave();
    const noteHead: any = (graphicalNote.vfnote?.[0] as any)?.note_heads?.[graphicalNote.vfnoteIndex];
    if (!stave || !noteHead) {
      return undefined;
    }
    let left: number = Number.POSITIVE_INFINITY;
    for (const voiceEntry of staffEntry.graphicalVoiceEntries as VexFlowVoiceEntry[]) {
      const vfNote: any = voiceEntry.vfStaveNote;
      if (!vfNote?.preFormatted || !vfNote.getMetrics || voiceEntry.parentVoiceEntry?.IsGrace) {
        continue; // grace notes are in their main note's left modifiers
      }
      const metrics: any = vfNote.getMetrics();
      left = Math.min(left, vfNote.getAbsoluteX() + (vfNote.x_shift ?? 0) - (metrics.leftDisplacedHeadPx ?? 0) - (metrics.modLeftPx ?? 0));
    }
    if (!Number.isFinite(left)) {
      return undefined;
    }
    // relative to the stave, which the skyline calculation may have moved (see VexFlowMeasure.correctNotePositions())
    const leftInStaffLine: number = measure.PositionAndShape.RelativePosition.x + (left - stave.getX()) / unitInPixels;
    const noteHeadY: number = (stave.getYForNote(noteHead.getLine()) - stave.getYForLine(0)) / unitInPixels;
    const bracket: GraphicalKeyboardHandBracket = new GraphicalKeyboardHandBracket(graphicalNote.sourceNote, hand);
    bracket.LineWidth = this.rules.KeyboardHandBracketLineWidth;
    bracket.LineX = leftInStaffLine - this.rules.KeyboardHandBracketNoteGap - bracket.LineWidth / 2;
    bracket.HookEndX = bracket.LineX + this.rules.KeyboardHandBracketHookLength;
    const noteHeadHalfHeight: number = 0.5;
    bracket.HookY = noteHeadY - bracket.Direction * noteHeadHalfHeight;
    // until the text of its hand is placed (extendKeyboardHandBracketsToHandTexts())
    bracket.EndY = bracket.HookY + bracket.Direction * this.rules.KeyboardHandBracketLength;
    return bracket;
  }

  /** Keeps what is placed above (right hand) or below (left hand) the staff later clear of the bracket's line. */
  private reserveKeyboardHandBracket(bracket: GraphicalKeyboardHandBracket, staffLine: StaffLine): void {
    const halfWidth: number = bracket.LineWidth / 2;
    if (bracket.Direction > 0) {
      staffLine.SkyBottomLineCalculator.updateBottomLineInRange(bracket.LineX - halfWidth, bracket.LineX + halfWidth, bracket.EndY);
    } else {
      staffLine.SkyBottomLineCalculator.updateSkyLineInRange(bracket.LineX - halfWidth, bracket.LineX + halfWidth, bracket.EndY);
    }
  }

  /**
   * Lets each keyboard hand bracket reach the text of its hand (l.h., r.h., m.s., m.d.) at its note's time on its side:
   * to the near edge of the text, like a printed bracket ending at its hand's text. The texts are placed by the sky or bottom line
   * the brackets reserved, beside the line (they start at the note), so the line doesn't run into them.
   */
  protected extendKeyboardHandBracketsToHandTexts(): void {
    for (const musicSystem of this.musicSystems) {
      for (const staffLine of musicSystem.StaffLines) {
        for (const bracket of staffLine.KeyboardHandBrackets) {
          const placement: PlacementEnum = bracket.Direction > 0 ? PlacementEnum.Below : PlacementEnum.Above;
          const timestamp: Fraction = bracket.Note.ParentStaffEntry?.AbsoluteTimestamp;
          for (const expression of staffLine.AbstractExpressions) {
            if (!(expression instanceof GraphicalUnknownExpression) || expression.Placement !== placement ||
                !expression.sourceMultiExpression?.AbsoluteTimestamp?.Equals(timestamp) ||
                !VexFlowMusicSheetCalculator.keyboardHandTextPattern.test(expression.Label?.Label?.text ?? "")) {
              continue;
            }
            const box: BoundingBox = expression.Label.PositionAndShape;
            const nearEdge: number = bracket.Direction > 0 ?
              box.RelativePosition.y + box.BorderMarginTop :
              box.RelativePosition.y + box.BorderMarginBottom;
            if ((nearEdge - bracket.HookY) * bracket.Direction >= this.rules.KeyboardHandBracketHookLength) {
              bracket.EndY = nearEdge; // (a text at the height of the note would leave no line)
              this.reserveKeyboardHandBracket(bracket, staffLine);
            }
            break;
          }
        }
      }
    }
  }

  //protected clearSystemsAndMeasures(): void {
  //    for (let measure of measures) {
  //
  //    }
  //}

  /** Whether the chord holds two heads a second apart: one of them is drawn on the other side of the stem,
   *  so the column is two heads wide. */
  private static chordHasSecond(gve: VexFlowVoiceEntry): boolean {
    const keyProps: { line: number }[] = (gve.vfStaveNote as any)?.getKeyProps?.() ?? [];
    const lines: number[] = keyProps.map(key => key.line).sort((x, y) => x - y);
    return lines.some((line, i) => i > 0 && line - lines[i - 1] <= 0.5);
  }

  /**
   * Calculates the x layout of the staff entries within the staff measures belonging to one source measure.
   * All staff entries are x-aligned throughout all vertically aligned staff measures.
   * This method is called within calculateXLayout.
   * The staff entries are aligned with minimum needed x distances.
   * The MinimumStaffEntriesWidth of every measure will be set - needed for system building.
   * Prepares the VexFlow formatter for later formatting
   * Does not calculate measure width from lyrics (which is called from MusicSheetCalculator)
   * @param measures
   * @returns the minimum required x width of the source measure (=list of staff measures)
   */
  /** Minimum staff entries width (units) of a measure ending in a double, final or repeat barline that leaves room
   *  after its last note for the words written after it, which are anchored at that note (Couperin, Concerts royaux
   *  IV Forlane m60: "au Rondeau pour finir." after the one quarter note of the last measure ran left over its
   *  barline). The label ends MusicSheetCalculator.wordsBarlineMargin() before the barline. Same rule as osmd-dart. */
  private trailingWordsMinimumWidth(measures: GraphicalMeasure[], formatter: VF.Formatter): number {
    const style: SystemLinesEnum = MusicSheetCalculator.endingBarline(measures[0]?.parentSourceMeasure);
    if (!MusicSheetCalculator.isStrongBarline(style)) {
      return 0;
    }
    const contexts: any = (formatter as any).tickContexts;
    if (!contexts) {
      return 0;
    }
    // the last note: not a ghost note
    const ticks: number[] = contexts.list.filter((tick: number) =>
      contexts.map[tick].getTickables().some((t: any) => t instanceof VF.StaveNote));
    if (ticks.length === 0) {
      return 0;
    }
    const lastTick: number = ticks[ticks.length - 1];
    let lastX: number = 12; // VexFlow's padding (px) before a measure's first note
    for (const tick of contexts.list) {
      if (tick === lastTick) {
        break;
      }
      lastX += contexts.map[tick].getWidth();
    }
    const lastXUnits: number = lastX / unitInPixels * this.rules.VoiceSpacingMultiplierVexflow;
    let required: number = 0;
    for (const measure of measures) {
      const sourceMeasure: SourceMeasure = measure.parentSourceMeasure;
      const staffIndex: number = measure.ParentStaff.idInMusicSheet;
      if (!sourceMeasure || !(staffIndex >= 0) || staffIndex >= sourceMeasure.StaffLinkedExpressions.length) {
        continue;
      }
      for (const multiExpression of sourceMeasure.StaffLinkedExpressions[staffIndex]) {
        if (multiExpression.MoodList.length === 0 && multiExpression.UnknownList.length === 0) {
          continue;
        }
        if (multiExpression.Timestamp.RealValue * VF.RESOLUTION <= lastTick + 1e-6) {
          continue;
        }
        if (MusicSheetCalculator.wordsAfterFinalBarline(sourceMeasure, multiExpression)) {
          continue; // drawn after the final barline, not in the measure
        }
        for (const entries of multiExpression.getEntryGroupsByPlacement()) {
          const right: number = this.wordsLabelExtent(MusicSheetCalculator.combinedWordsText(entries),
                                                      MultiExpression.getFontstyleOfEntry(entries[0]),
                                                      MultiExpression.getPlacementOfEntry(entries[0]),
                                                      this.rules.UnknownTextHeight)[1];
          required = Math.max(required, lastXUnits + right + MusicSheetCalculator.wordsBarlineMargin(style));
        }
      }
    }
    return required;
  }

  /** The staff entries width (units) of a measure ending in a double, final or repeat barline, `width` units wide as it is, in
   *  which words between two staves of an instrument that are a little too long for it (wordsBetweenBarlinesMaxWidening) stand
   *  clear of the barlines on both sides, which go through there (Kern, Why Do I Love You, piano m183 "Magnolia exit."; see
   *  keepWordsBeforeStrongBarline()). Same as osmd-dart. */
  private wordsBetweenBarlinesMinimumWidth(measures: GraphicalMeasure[], width: number): number {
    const source: SourceMeasure = measures[0]?.parentSourceMeasure;
    if (!source || source.beginsWithLineRepetition() ||
        !MusicSheetCalculator.isStrongBarline(MusicSheetCalculator.endingBarline(source))) {
      return width;
    }
    let required: number = width;
    for (const measure of measures) {
      const staves: Staff[] = measure.ParentStaff.ParentInstrument.Staves;
      if (!measure.isVisible() || staves.length < 2) {
        continue;
      }
      for (const multiExpression of source.StaffLinkedExpressions[measure.ParentStaff.idInMusicSheet] ?? []) {
        if (multiExpression.MoodList.length === 0 && multiExpression.UnknownList.length === 0 ||
            MusicSheetCalculator.wordsAfterFinalBarline(source, multiExpression)) {
          continue;
        }
        for (const group of multiExpression.getEntryGroupsByPlacement()) {
          if (!group.some(entry => MultiExpression.isMoodOrUnknownEntry(entry))) {
            continue;
          }
          const placement: PlacementEnum = MultiExpression.getPlacementOfEntry(group[0]);
          if ((placement === PlacementEnum.Above ? staves[0] : staves[staves.length - 1]) === measure.ParentStaff) {
            continue;
          }
          const text: string = MusicSheetCalculator.combinedWordsText(group);
          const [fontStyle, fontHeight] = this.wordsLabelStyle(text, group);
          const [left, right] = this.wordsLabelExtent(text, fontStyle, placement, fontHeight);
          const need: number = right - left + VexFlowMusicSheetCalculator.wordsBetweenBarlinesRoom - this.rules.MeasureLeftMargin;
          if (need <= width + VexFlowMusicSheetCalculator.wordsBetweenBarlinesMaxWidening) {
            required = Math.max(required, need);
          }
        }
      }
    }
    return required;
  }

  /** The room (units) such words leave in their measure: half a unit on both sides and the lines at its end; and how much the
   *  measure is widened for them at most. */
  private static readonly wordsBetweenBarlinesRoom: number = 1.2;
  private static readonly wordsBetweenBarlinesMaxWidening: number = 2.0;

  protected notesWidth(measures: GraphicalMeasure[]): number {
    for (const measure of measures) {
      for (const voiceEntry of measure?.staffEntries[0]?.graphicalVoiceEntries ?? []) {
        const contexts: VF.TickContext[] = ((voiceEntry as VexFlowVoiceEntry).vfStaveNote?.getTickContext() as any)?.tContexts;
        if (contexts) {
          return Math.max(...contexts.map(context => context.getX() + context.getMetrics().notePx)) / unitInPixels;
        }
      }
    }
    return 0;
  }

  protected getXLayoutState(): any {
    return { chords: new Map(this.previousChordOverflowsByStaff), lyrics: new Map(this.previousLyricOverflowsByStaff) };
  }

  protected setXLayoutState(state: any): void {
    this.previousChordOverflowsByStaff = new Map(state.chords);
    this.previousLyricOverflowsByStaff = new Map(state.lyrics);
  }

  protected calculateMeasureXLayout(measures: GraphicalMeasure[]): number {
    const visibleMeasures: GraphicalMeasure[] = [];
    for (const measure of measures) {
      if (measure?.isVisible()) { // if we don't check for visibility, invisible parts affect layout (#1444)
        visibleMeasures.push(measure);
      }
    }
    if (visibleMeasures.length === 0) { // e.g. after Multiple Rest measures (VexflowMultiRestMeasure)
      return 0;
    }
    measures = visibleMeasures;

    // Format the voices
    const allVoices: VF.Voice[] = [];
    const formatter: VF.Formatter = new VF.Formatter({
      // maxIterations: 2,
      softmaxFactor: this.rules.SoftmaxFactorVexFlow // this setting is only applied in Vexflow 3.x. also this needs @types/vexflow ^3.0.0
    });

    // Cue notes are GraceNotes in VexFlow, outside the StaveNote collision pass.
    const cuePairs: [VexFlowVoiceEntry, VexFlowVoiceEntry][] = [];
    let cueWidth: number = 0;
    let chordRunWidth: number = 0;
    let maxStaffEntries: number = measures[0].staffEntries.length;
    let maxStaffEntriesPlusAccidentals: number = 1;
    for (const measure of measures) {
      if (!measure) {
        continue;
      }
      let measureAccidentals: number = 0;
      let chords: number = 0;
      let secondChords: number = 0;
      let graces: number = 0;
      const cueVoices: Set<number> = new Set();
      for (const entry of measure.staffEntries) {
        for (const v of entry.graphicalVoiceEntries) {
          if (v.parentVoiceEntry.IsGrace) { graces++; }
          if (v.isCue) { cueVoices.add(v.parentVoiceEntry.ParentVoice.VoiceId); }
        }
      }
      if (cueVoices.size && graces) {
        cueWidth = Math.max(cueWidth, 4 + 1.7 * graces);
      }
      for (const staffEntry of measure.staffEntries) {
        measureAccidentals += (staffEntry as VexFlowStaffEntry).setMaxAccidentals();
        if (cueVoices.size === 1) {
          const single: VexFlowVoiceEntry[] = (staffEntry.graphicalVoiceEntries as VexFlowVoiceEntry[])
            .filter(v => !v.parentVoiceEntry.IsGrace && v.notes.length === 1 && v.notes[0].sourceNote.PrintObject);
          const cue: VexFlowVoiceEntry = single.find(v => cueVoices.has(v.parentVoiceEntry.ParentVoice.VoiceId));
          const main: VexFlowVoiceEntry = single.find(v => v !== cue);
          if (single.length === 2 && cue && !main.notes[0].sourceNote.isRest() &&
              (cue.isCue || cue.notes[0].sourceNote.isRest())) {
            cuePairs.push([cue, main]);
          }
        }
        const chordEntries: VexFlowVoiceEntry[] = (staffEntry.graphicalVoiceEntries as VexFlowVoiceEntry[])
          .filter(gve => !gve.parentVoiceEntry.IsGrace && gve.notes.length > 1);
        if (chordEntries.length) {
          chords++;
          if (chordEntries.some(gve => VexFlowMusicSheetCalculator.chordHasSecond(gve))) { secondChords++; }
        }
      }
      // A run of plain chords fits at the spacing of single heads. Only a run that holds columns wider than one head
      // (a second, whose upper head sits beside the stem, or a printed accidental) needs the extra room,
      // on however many staves the system has.
      if (chords >= 12 && chords * 2 >= measure.staffEntries.length && secondChords + measureAccidentals >= 2) {
        chordRunWidth = Math.max(chordRunWidth, 3.25 * chords + measureAccidentals);
      }
      // TODO the if is a TEMP change to show pure diff for pickup measures, should be done for all measures, but increases spacing
      if (measure.parentSourceMeasure.ImplicitMeasure) {
        maxStaffEntries = Math.max(measure.staffEntries.length, maxStaffEntries);
        maxStaffEntriesPlusAccidentals = Math.max(measure.staffEntries.length + measureAccidentals, maxStaffEntriesPlusAccidentals);
      }
      const mvoices: { [voiceID: number]: VF.Voice } = (measure as VexFlowMeasure).vfVoices;
      const voices: VF.Voice[] = [];
      for (const voiceID in mvoices) {
        if (mvoices.hasOwnProperty(voiceID)) {
          const mvoice: any = mvoices[voiceID];
          if (measure.hasOnlyRests && !mvoice.ticksUsed.equals(mvoice.totalTicks)) {
            // fix layouting issues with whole measure rests in one staff and notes in other. especially in 12/8 rthythm (#1187)
            mvoice.ticksUsed = mvoice.totalTicks;
            // Vexflow 1.2.93: needs VexFlowPatch for formatter.js (see #1187)
          }
          voices.push(mvoice);
          allVoices.push(mvoice);
        }
      }

      if (voices.length === 0) {
        log.debug("Found a measure with no voices. Continuing anyway.", mvoices);
        // no need to log this, measures with no voices/notes are fine. see OSMDOptions.fillEmptyMeasuresWithWholeRest
        continue;
      }
      // Reset formatting state left over from a previous render on the (reused) VexFlow notes back
      // to its initial values, so that all calculations read the same state on every render - it is
      // recalculated during each render anyway, but partly later than some readers:
      // - center_x_shift (only set for center-aligned tickables, i.e. whole measure rests):
      //   read by the early VexFlowStaffEntry.calculateXPosition() call below (Note.getAbsoluteX()).
      //   Without the reset, a re-render reads the previous render's centered whole rest position
      //   there, where the first render read the unshifted one - making e.g. the lyrics/chord symbol
      //   elongation of the following measures (and thus the whole layout) differ from the first render.
      // - the beam-applied stem extension: the beams recalculate it when a render first draws the measure
      //   (VexFlowMeasure.postFormatBeams(), before the notes, with the same reset in the VexFlowPatch
      //   beam.js postFormat fix for #1636). That is after the early VexFlowStaffEntry.calculateXPosition()
      //   call below, whose voice entry bounding boxes include the stems (StaveNote.getBoundingBox()), so
      //   without the reset, a re-render would read the previous render's extended stems there.
      // - TabNote widths: TabNote.setStave() re-measures the fret text width once a stave has a
      //   rendering context, i.e. during the draws at the end of a render. updateWidth() restores
      //   the construction-time width (from VexFlow's glyph table), which is what the first
      //   render's width calculation saw.
      // - stemExtensionOverride: StaveNote.format()'s voice-collision handling shortens stems via
      //   setStemLength() during a render. Restore the value it had before the first render
      //   (usually none - but e.g. the tremolo-between-notes stem lengthening of VexFlowConverter
      //   sets it at creation, which must survive), snapshotted on the first render.
      // - stem direction and renderFlag: the same voice-collision handling turns the stem of one of two
      //   unison notes with stems in the same direction down (setStemDirection()) after lengthening the
      //   other one's stem, and hides the flag of one of two colliding notes (renderFlag), but never
      //   back. Restore both as snapshotted on the first render - otherwise a re-render would find the
      //   stems in different directions, not lengthen the other stem, and e.g. slope its beam differently.
      // - rest positions: StaveNote.format()'s shiftRestVertical() moves colliding rests
      //   *relative* to their current line (possibly several times during the first render's
      //   format passes), and the moved line persists on the VexFlow note - so a re-render
      //   would move them even further. Freeze the rests at their converged first-render
      //   positions instead (same pattern as the existing shiftRestVerticalDisabled
      //   workaround for ledger-lined rests; centerRest() is absolute, i.e. harmless).
      // - x_shift, and the y_shift of augmentation dots: StaveNote.format() shifts one of two colliding
      //   unison notes aside (setXShift()) and lifts the other one's dots above it (setYShift()), but never
      //   back. Restore the x_shift it had before the first render (usually 0, VexFlowConverter shifts whole
      //   rests), snapshotted on the first render, and the dots' 0 - otherwise notes that aren't staggered
      //   anymore, e.g. after PrintObject changed hiddenUnisonBaseHead (below), would stay shifted.
      // - dot_shiftY of augmentation dots: Dot.format() sets it for the dot of a note, but adds to it for the dot of
      //   a rest (whose value starts at the rest glyph's dot position), e.g. half a staff space up after a dotted note
      //   on a line at the same time, on each of the two formats of a render. Restore the value it had before the
      //   first render, snapshotted on the first render - otherwise the dot of e.g. a dotted rest below a dotted note
      //   moved up by a staff space with every re-render.
      // - delayXShift of delayed ornaments (e.g. a turn between two notes): Ornament.getRenderXY() calculates it from the
      //   distance to the next note when it is first called (by draw(), or before, by getExtent()) and keeps it. Unset it, so that the next draw calculates it
      //   for the current layout - otherwise the turn kept its distance of the previous layout, e.g. after a resize.
      // - the y_shift of articulations and ornaments: GraphicalSlur.placeArticulationsOutside() moves an accent, a fermata or a
      //   trill at the start or end of a slur beyond it, and raiseTrillMark() raises a trill to its raised wavy line. Restore
      //   the value it had before the first render, snapshotted on the first render - otherwise a re-render would start from
      //   the moved position, in the skyline too.
      // - paddingRight: fitLyricsToFormattedEntries() pads the note of a syllable for the room it lacks.
      //   Restore the padding it had before the first render (VexFlowConverter's, e.g. for a long syllable), snapshotted on
      //   the first render - otherwise a re-render would measure the padded note and come to another width.
      for (const voice of voices) {
        for (const tickable of voice.getTickables()) {
          const note: any = tickable as any;
          note.center_x_shift = 0;
          if (note.paddingRight !== undefined) {
            note.osmdInitialPaddingRight ??= note.paddingRight; // first render: snapshot
            note.paddingRight = note.osmdInitialPaddingRight;
          }
          if (note.osmdInitialXShift === undefined) {
            note.osmdInitialXShift = note.x_shift ?? 0; // first render: snapshot
            for (const modifier of note.modifiers ?? []) {
              const category: string = modifier.getCategory?.();
              if (category === "dots") {
                modifier.osmdInitialDotShiftY = modifier.dot_shiftY; // first render: snapshot
              } else if (category === "articulations" || category === "ornaments") {
                modifier.osmdInitialYShift = modifier.y_shift; // first render: snapshot
              }
            }
          } else {
            note.x_shift = note.osmdInitialXShift;
            for (const modifier of note.modifiers ?? []) {
              if (modifier.getCategory?.() === "dots") {
                modifier.setYShift(0);
                if (modifier.osmdInitialDotShiftY !== undefined) {
                  modifier.setDotShiftY(modifier.osmdInitialDotShiftY);
                }
              } else if (modifier.getCategory?.() === "ornaments") {
                modifier.delayXShift = undefined; // a delayed ornament (e.g. turn) caches its x shift on its first draw
              }
              if (modifier.osmdInitialYShift !== undefined) { // an articulation's or an ornament's
                modifier.setYShift(modifier.osmdInitialYShift);
                modifier.otherVoicesYShift = 0; // part of the y shift, see VexFlowConverter.keepArticulationClearOfOtherVoices()
              }
            }
          }
          if (note.osmdInitialStemExtensionOverride === undefined) {
            note.osmdInitialStemExtensionOverride = note.stemExtensionOverride ?? null; // first render: snapshot
            note.osmdInitialStemDirection = note.getStemDirection?.();
            note.osmdInitialRenderFlag = note.renderFlag;
          } else {
            note.stemExtensionOverride = note.osmdInitialStemExtensionOverride;
            if (note.osmdInitialRenderFlag !== undefined) {
              note.renderFlag = note.osmdInitialRenderFlag;
            }
            if (note.osmdInitialStemDirection !== undefined && note.getStemDirection() !== note.osmdInitialStemDirection) {
              const beam: VF.Beam = note.beam; // setStemDirection() detaches the note from its beam, which the formatting reads
              note.setStemDirection(note.osmdInitialStemDirection);
              note.beam = beam;
            }
            if (note.isRest?.()) {
              note.shiftRestVerticalDisabled = true; // re-render: freeze rest at its current position
            }
          }
          if (note.stem && note.getStemExtension) {
            note.stem.setExtension(note.getStemExtension());
          }
          if (note.updateWidth && note.glyphs) { // TabNote
            note.updateWidth();
          }
        }
      }
      // Tell the patched StaveNote.format() which notes have a hidden note on their base line that shares the
      // visible head of another voice's unison note, so that it doesn't stagger that head beside the visible one
      // (VexFlowPatch stavenote.js mergeableUnison()). Set on each render, PrintObject can change between renders.
      for (const staffEntry of measure.staffEntries) {
        for (const gve of staffEntry.graphicalVoiceEntries) {
          const vfStaveNote: any = (gve as VexFlowVoiceEntry).vfStaveNote;
          if (vfStaveNote && gve.notes.length > 0) {
            const baseNote: GraphicalNote = gve.notes.reduce(
              (lowest: GraphicalNote, note: GraphicalNote) => note.staffLine < lowest.staffLine ? note : lowest);
            vfStaveNote.hiddenUnisonBaseHead = baseNote.sourceNote.sharesNoteheadWithVisibleUnisonNote();
            vfStaveNote.osmdBesideShift = (gve.parentVoiceEntry.besideShift ?? 0) * unitInPixels; // VexFlowPatch: StaveNote.format()
          }
        }
      }
      this.setTrillLineRooms(measure as VexFlowMeasure);
      this.setDisplacedHeadRooms(measure as VexFlowMeasure);
      this.setFermataRooms(measure as VexFlowMeasure);
      // all voices that belong to one stave are collectively added to create a common context in VexFlow.
      formatter.joinVoices(voices);
    }

    let minStaffEntriesWidth: number = 12; // a typical measure has roughly a length of 3*StaffHeight (3*4 = 12)
    const parentSourceMeasure: SourceMeasure = measures[0].parentSourceMeasure;
    // the voicing space bonus addition makes the voicing more relaxed. With a bonus of 0 the notes are basically completely squeezed together.
    const staffEntryFactor: number = 0.3;

    if (allVoices.length > 0) {
      minStaffEntriesWidth = formatter.preCalculateMinTotalWidth(allVoices) / unitInPixels
      * this.rules.VoiceSpacingMultiplierVexflow
      + this.rules.VoiceSpacingAddendVexflow
      + maxStaffEntries * staffEntryFactor; // TODO use maxStaffEntriesPlusAccidentals here as well, adjust spacing
      if (parentSourceMeasure?.ImplicitMeasure) {
        // shrink width in the ratio that the pickup measure is shorter compared to a full measure('s time signature):
        minStaffEntriesWidth = parentSourceMeasure.Duration.RealValue / parentSourceMeasure.ActiveTimeSignature.RealValue * minStaffEntriesWidth;
        // e.g. a 1/4 pickup measure in a 3/4 time signature should be 1/4 / 3/4 = 1/3 as long (a third)
        // it seems like this should be respected by staffEntries.length and preCaculateMinTotalWidth, but apparently not,
        //   without this the pickup measures were always too long.

        let barlineSpacing: number = 0;
        const measureListIndex: number = parentSourceMeasure.measureListIndex;
        if (measureListIndex > 1) {
          // only give this implicit measure more space if the previous one had a thick barline (e.g. repeat end)
          for (const gMeasure of this.graphicalMusicSheet.MeasureList[measureListIndex - 1]) {
            const endingBarStyleEnum: SystemLinesEnum = gMeasure?.parentSourceMeasure.endingBarStyleEnum;
            if (endingBarStyleEnum === SystemLinesEnum.ThinBold ||
                endingBarStyleEnum === SystemLinesEnum.DotsThinBold
            ) {
              barlineSpacing = this.rules.PickupMeasureRepetitionSpacing;
              break;
            }
          }
        }
        minStaffEntriesWidth += barlineSpacing;
        // add more than the original staffEntries scaling again: (removing it above makes it too short)
        if (maxStaffEntries > 1) { // not necessary for only 1 StaffEntry
          minStaffEntriesWidth += maxStaffEntriesPlusAccidentals * staffEntryFactor * 1.5; // don't scale this for implicit measures
          // in fact overscale it, this needs a lot of space the more staffEntries (and modifiers like accidentals) there are
        } else if (measureListIndex > 1 && maxStaffEntries === 1) {
          // do this also for measures not after repetitions:
          minStaffEntriesWidth += this.rules.PickupMeasureSpacingSingleNoteAddend;
        }
        minStaffEntriesWidth *= this.rules.PickupMeasureWidthMultiplier;
        // Never narrower than the notes: the ratio above can go below the room they take in a short pickup of a long
        //   time signature (e.g. a dotted 16th and a 32nd in 6/8), which put the last note on the barline or past it.
        minStaffEntriesWidth = Math.max(minStaffEntriesWidth,
          formatter.preCalculateMinTotalWidth(allVoices) / unitInPixels + VexFlowMusicSheetCalculator.pickupMeasureEndRoom);
      }
      minStaffEntriesWidth = Math.max(minStaffEntriesWidth, cueWidth, chordRunWidth, this.trailingWordsMinimumWidth(measures, formatter));
      minStaffEntriesWidth = this.wordsBetweenBarlinesMinimumWidth(measures, minStaffEntriesWidth);
      // A trill covering a whole note or half note needs room for the mark, a visible wave and the following gap.
      for (const measure of measures) {
        const expressions: MultiExpression[] = measure.parentSourceMeasure?.StaffLinkedExpressions[measure.ParentStaff.idInMusicSheet] ?? [];
        const trills: number = expressions.filter(e => e.WavyLineStart && !e.WavyLineStart.IsBracket &&
          e.WavyLineStart.ParentEndMultiExpression === e).length;
        minStaffEntriesWidth = Math.max(minStaffEntriesWidth, trills * 6);
      }
      minStaffEntriesWidth += (formatter as any).roomShortage(minStaffEntriesWidth * unitInPixels) / unitInPixels;

        // TODO this could use some fine-tuning. currently using *1.5 + 1 by default, results in decent spacing.
      // firstMeasure.formatVoices = (w: number) => {
      //     formatter.format(allVoices, w);
      // };
      MusicSheetCalculator.setMeasuresMinStaffEntriesWidth(measures, minStaffEntriesWidth);
      for (const measure of measures) {
        measure.notesWidth = Math.max(0.75 * formatter.preCalculateMinTotalWidth(allVoices),
                                      (formatter as any).leastWidthOfHeads()) / unitInPixels;
      }

      const placeCues: () => void = () => {
        for (const [cue, main] of cuePairs) {
          const small: any = cue.vfStaveNote;
          const full: any = main.vfStaveNote;
          if (!small?.getKeyLine || !full?.getKeyLine) { continue; }
          const entry: GraphicalStaffEntry = main.parentStaffEntry;
          if (small.isRest()) {
            // (a rest the MusicXML puts on a line, display-step, stays there: Beethoven, Romance Op.50, solo violin m27, the
            //   cue part's 8th rest at G5 over the solo's D5 went down onto the D5's stem. As in osmd-dart.)
            if (small.osmdExplicitRest) { continue; }
            if (cue.parentVoiceEntry.ParentVoice.VoiceId < main.parentVoiceEntry.ParentVoice.VoiceId) { continue; }
            // A normal rest interrupting a cue beam must clear its lower edge.
            const gap: number = cue.isCue ? 2.5 : 5;
            small.setKeyLine(0, Math.min(2, full.getKeyLine(0) - gap));
          } else if (Math.abs(small.getKeyLine(0) - full.getKeyLine(0)) === 0.5) {
            full.setXShift(small.getGlyphWidth() + 2);
          }
          const mark: any = small.getModifiers().find((m: any) => m.getCategory() === "accidentals");
          const fullMarks: any[] = full.getModifiers().filter((m: any) => m.getCategory() === "accidentals");
          // (not where one of the full-size notes' accidentals stands in a column further left already: moved, the sharp
          //   of a cue-size C6 stood on the flat of the B flat 5 below it: Saint-Saëns, Cello Concerto No. 1, piano m466.
          //   As in osmd-dart.)
          if (mark && fullMarks.length > 0 &&
              !fullMarks.some(m => Math.abs(m.getXShift()) > Math.abs(mark.getXShift()))) {
            mark.setXShift(Math.max(Math.abs(mark.getXShift()), mark.getWidth() + 3));
          }
          if (entry.graphicalVoiceEntries.some(v => v.parentVoiceEntry.IsGrace && v.GraceSlash) && full.beam) {
            // Reserve five spaces for the slash and flag under the double beam.
            for (const n of full.beam.notes) { n.setStemLength(Math.max(n.getStemLength(), 50)); }
          }
        }
      };
      const crossStaffChords: { moved: VexFlowVoiceEntry[], alone: VexFlowVoiceEntry[] }[] = this.crossStaffChordsOf(measures);
      // The parts of a chord on several staves share a stem: a part moved aside from another voice in its staff takes the parts
      //   alone in theirs along (Elgar, Salut d'amour, piano m68: the stem from D3 missed the D4's by 4px). As osmd-dart.
      const alignCrossStaffChords: () => void = () => {
        for (const { moved, alone } of crossStaffChords) {
          const shift: number = Math.max(...moved.map(part => (part.vfStaveNote as any).getXShift()));
          alone.forEach(part => (part.vfStaveNote as any).setXShift(shift));
        }
      };
      const formatVoicesDefault: (w: number, p: VexFlowMeasure) => void = (w, p) => {
        formatter.formatToStave(allVoices, p.getVFStave());
        alignCrossStaffChords();
        placeCues();
      };
      const formatVoicesAlignRests: (w: number,  p: VexFlowMeasure) => void = (w, p) => {
        formatter.formatToStave(allVoices, p.getVFStave(), {
          align_rests: true,
          context: undefined
        });
        alignCrossStaffChords();
        placeCues();
      };

      for (const measure of measures) {
        // determine whether to align rests
        if (this.rules.AlignRests === AlignRestOption.Never) {
          (measure as VexFlowMeasure).formatVoices = formatVoicesDefault;
        } else if (this.rules.AlignRests === AlignRestOption.Always) {
          (measure as VexFlowMeasure).formatVoices = formatVoicesAlignRests;
        } else if (this.rules.AlignRests === AlignRestOption.Auto) {
          let alignRests: boolean = false;
          for (const staffEntry of measure.staffEntries) {
            let collidableVoiceEntries: number = 0;
            let numberOfRests: number = 0;
            for (const voiceEntry of staffEntry.graphicalVoiceEntries) {
              if (!voiceEntry.parentVoiceEntry.IsGrace) {
                if (voiceEntry && voiceEntry.notes && voiceEntry.notes[0] && voiceEntry.notes[0].sourceNote) {// TODO null chaining, TS 3.7
                  if (voiceEntry.notes[0].sourceNote.isVisible()) { // only respect collision when not invisible
                    collidableVoiceEntries++;
                  }
                }
              }
              if (voiceEntry && voiceEntry.notes && voiceEntry.notes[0] && voiceEntry.notes[0].sourceNote) {// TODO null chaining, TS 3.7
                if (voiceEntry.notes[0].sourceNote.isRest() && voiceEntry.notes[0].sourceNote.isVisible()) {
                  numberOfRests++; // only align rests if there is actually a rest (which could collide)
                }
              }
              if (collidableVoiceEntries > 1 && numberOfRests >= 1) {
                // TODO could add further checks like if any of the already checked voice entries actually collide
                alignRests = true;
                break;
              }
            }
            if (alignRests) {
              break;
            }
          }

          // set measure's format function
          if (alignRests) {
            (measure as VexFlowMeasure).formatVoices = formatVoicesAlignRests;
          } else {
            (measure as VexFlowMeasure).formatVoices = formatVoicesDefault;
          }
        }

        // format first measure with minimum width
        if (measure === measures[0]) {
          const vexflowMeasure: VexFlowMeasure = (measure as VexFlowMeasure);
          // prepare format function for voices, will be called later for formatting measure again
          //vexflowMeasure.formatVoices = formatVoicesDefault;

          // format now for minimum width, calculateMeasureWidthFromLyrics later
          vexflowMeasure.formatVoices(minStaffEntriesWidth * unitInPixels, vexflowMeasure);
        } else {
          //(measure as VexFlowMeasure).formatVoices = undefined;
          // TODO why was the formatVoices function disabled for other measures? would now disable the new align rests option.
        }
      }
    }

    for (const graphicalMeasure of measures) {
      if (!graphicalMeasure) {
        continue;
      }
      for (const staffEntry of graphicalMeasure.staffEntries) {
        // here the measure modifiers are not yet set, therefore the begin instruction width will be empty
        (<VexFlowStaffEntry>staffEntry).calculateXPosition();
      }
    }
    if (allVoices.length > 0) {
      minStaffEntriesWidth = this.fitGraceLyricsToFormattedEntries(measures, minStaffEntriesWidth, formatter, allVoices);
      minStaffEntriesWidth = this.fitLyricsToFormattedEntries(measures, minStaffEntriesWidth, formatter, allVoices);
    }
    //Can't quite figure out why, but this is the calculation that needs redone to have consistent rendering.
    //The first render of a sheet vs. subsequent renders are calculated differently by vexflow without this re-joining of the voices
    for (const measure of measures) {
      if (!measure) {
        continue;
      }
      const mvoices: { [voiceID: number]: VF.Voice } = (measure as VexFlowMeasure).vfVoices;
      const voices: VF.Voice[] = [];
      for (const voiceID in mvoices) {
        if (mvoices.hasOwnProperty(voiceID)) {
          voices.push(mvoices[voiceID]);
        }
      }

      if (voices.length === 0) {
        log.debug("Found a measure with no voices. Continuing anyway.", mvoices);
        // no need to log this, measures with no voices/notes are fine. see OSMDOptions.fillEmptyMeasuresWithWholeRest
        continue;
      }
      // all voices that belong to one stave are collectively added to create a common context in VexFlow.
      formatter.joinVoices(voices);
    }

    // calculateMeasureWidthFromLyrics() will be called from MusicSheetCalculator after this
    return minStaffEntriesWidth;
  }

  /** The distance (px) from the notehead of a trill with a wavy line of its own to the next note that the line takes: the trill
   *  mark (20), two waves and a half (20) and the space the line ends in front of the note (5, VexFlowPatch vibratobracket.js
   *  stopBeforeNextNoteX()). As osmd-dart's _trillLineRoomPx. */
  private static readonly trillLineRoomPx: number = 45;
  /** The same up to the end of the justify width, for the last note of a measure (Hoffmeister, Viola Concerto in D I m84): the
   *  line ends 10 before the barline, which is 2 before that end. As osmd-dart's _trillLineRoomAtEndPx. */
  private static readonly trillLineRoomAtEndPx: number = 52;

  /** Asks the formatter for the room that the wavy lines of the measure's trills need after their notes (VexFlowPatch
   *  formatter.js makeRoomAfterNotes()): a narrow measure's Nachschlag stood right after the trill mark, and the line was left
   *  out (Bruch, Kol Nidrei, cello m46). */
  private setTrillLineRooms(measure: VexFlowMeasure): void {
    const expressions: MultiExpression[] = measure.parentSourceMeasure?.StaffLinkedExpressions[measure.ParentStaff.idInMusicSheet] ?? [];
    for (const expression of expressions) {
      const line: WavyLine = expression.WavyLineStart;
      if (!line || line.IsBracket || line.ParentEndMultiExpression !== expression) { continue; }
      for (const gve of measure.findGraphicalStaffEntryFromTimestamp(expression.Timestamp)?.graphicalVoiceEntries ?? []) {
        const note: any = (gve as VexFlowVoiceEntry).vfStaveNote;
        if (note && gve.parentVoiceEntry.OrnamentContainer?.GetOrnament === OrnamentEnum.Trill) {
          note.osmdRoomAfter = VexFlowMusicSheetCalculator.trillLineRoomPx;
          note.osmdRoomAtEnd = VexFlowMusicSheetCalculator.trillLineRoomAtEndPx;
        }
      }
    }
  }

  /** The room (px) between the head of a last note on the right of its stem and the barline, which is 2 behind the end of the
   *  justify width: a good third of a space. As osmd-dart's _displacedHeadRoomAtEndPx. */
  private static readonly displacedHeadRoomAtEndPx: number = 4 - 2;

  /** Asks the formatter for the room of the heads that the last notes of the measure have on the right of an up stem (a second):
   *  the justify width ends behind the heads on its left, so in a narrow measure the other one was on the barline (Arends,
   *  Concertino op. 7, Piano m177, the B3 of A3-B3 under F#4). */
  private setDisplacedHeadRooms(measure: VexFlowMeasure): void {
    for (const voiceID in measure.vfVoices) {
      if (!measure.vfVoices.hasOwnProperty(voiceID)) { continue; }
      const notes: any[] = measure.vfVoices[voiceID].getTickables();
      const last: any = notes[notes.length - 1];
      if (last instanceof VF.StaveNote && (last as any).displaced && last.getStemDirection() === VF.Stem.UP) {
        (last as any).osmdRoomAtEnd = Math.max((last as any).osmdRoomAtEnd ?? 0,
                                               2 * (last as any).getGlyphWidth() + VexFlowMusicSheetCalculator.displacedHeadRoomAtEndPx);
      }
    }
  }

  /** The room (px) between the fermatas of two notes or rests in a row: about a staff space. */
  private static readonly fermataGapPx: number = 10;

  /** Asks the formatter for a gap between the fermatas of two notes or rests in a row on the same side: each takes half of its width
   *  beside its note, so in a full measure the ends of the two arcs touched and read as one sign (Chopin, Introduction et
   *  Polonaise brillante Op.3, introduction m38, cello: the half note and the half rest). osmd-dart's measures have room for it already. */
  private setFermataRooms(measure: VexFlowMeasure): void {
    const fermata: (note: any, position: number) => any = (note, position) => note instanceof VF.StaveNote ?
      (note as any).getModifiers().find((modifier: any) => modifier instanceof VF.Articulation &&
        ((modifier as any).type === "a@a" || (modifier as any).type === "a@u") && modifier.getPosition() === position) : undefined;
    for (const voiceID in measure.vfVoices) {
      if (!measure.vfVoices.hasOwnProperty(voiceID)) { continue; }
      const notes: any[] = measure.vfVoices[voiceID].getTickables();
      for (let i: number = 0; i + 1 < notes.length; i++) {
        for (const position of [VF.Modifier.Position.ABOVE, VF.Modifier.Position.BELOW]) {
          const own: any = fermata(notes[i], position);
          if (own && fermata(notes[i + 1], position)) {
            notes[i].osmdRoomAfter = Math.max(notes[i].osmdRoomAfter ?? 0,
                                              own.getWidth() / 2 + VexFlowMusicSheetCalculator.fermataGapPx);
            notes[i].osmdFermataRoom = true;
          }
        }
      }
    }
  }

  /**
   * Keeps the main note's syllable clear of the syllable sung on a grace note before it, in the same verse and voice
   * (Legrenzi, Che fiero costume m18: "in" on the slashed grace note, "me" on the sixteenth; the grace note's syllable is
   * placed at the grace note by VexFlowStaffEntry.placeGraceLyrics()). The two notes share a staff entry and the gap
   * between them is the grace note group's, which stretching the measure (calculateElongationFactor()) doesn't widen:
   * the missing distance is added to the group's spacing before the main note (VexFlowPatch GraceNoteGroup.spacing),
   * like the right padding a long syllable's note gets in osmd-dart (lyricClearance). The measure's minimum width grows by
   * what the formatter's minimum total width gains, and the voices are formatted again at that width to read the new
   * positions (the main note's own modifier context keeps the extra shift until the voices are joined again, when
   * GraceNoteGroup.format() reads the spacing).
   * @returns the minimum staff entries width (units), unchanged without such syllables
   */
  private fitGraceLyricsToFormattedEntries(measures: GraphicalMeasure[], minimumWidth: number, formatter: VF.Formatter,
                                           allVoices: VF.Voice[]): number {
    if (!this.rules.RenderLyrics) {
      return minimumWidth;
    }
    const visible: VexFlowMeasure[] = measures.filter(m => m instanceof VexFlowMeasure && m.isVisible()) as VexFlowMeasure[];
    interface GracePair { entry: VexFlowStaffEntry, grace: GraphicalLyricEntry, main: GraphicalLyricEntry }
    const pairs: GracePair[] = [];
    for (const measure of visible) {
      for (const entry of measure.staffEntries as VexFlowStaffEntry[]) {
        for (const grace of entry.LyricsEntries) {
          const voiceEntry: VoiceEntry = grace.LyricsEntry.Parent;
          if (!voiceEntry?.IsGrace || voiceEntry.GraceAfterMainNote) {
            continue;
          }
          const main: GraphicalLyricEntry = entry.LyricsEntries.find((lyric: GraphicalLyricEntry): boolean =>
            lyric !== grace && lyric.LyricsEntry.VerseNumber === grace.LyricsEntry.VerseNumber &&
            !lyric.LyricsEntry.Parent?.IsGrace && lyric.LyricsEntry.Parent?.ParentVoice === voiceEntry.ParentVoice);
          if (main) {
            pairs.push({ entry, grace, main });
          }
        }
      }
    }
    if (pairs.length === 0) {
      return minimumWidth;
    }
    // what the main note's label lacks to clear the grace note's, by their margin boxes as the skyline sees them (units)
    const deficit: (pair: GracePair) => number = (pair: GracePair): number => {
      const graceBox: BoundingBox = pair.grace.GraphicalLabel.PositionAndShape;
      const mainBox: BoundingBox = pair.main.GraphicalLabel.PositionAndShape;
      return graceBox.RelativePosition.x + graceBox.BorderMarginRight + this.rules.HorizontalBetweenLyricsDistance -
        (mainBox.RelativePosition.x + mainBox.BorderMarginLeft);
    };
    let width: number = minimumWidth;
    for (let pass: number = 0; pass < 8; pass++) {
      const minTotalWidthBefore: number = formatter.preCalculateMinTotalWidth(allVoices);
      let widened: boolean = false;
      for (const pair of pairs) {
        const missing: number = deficit(pair);
        if (missing <= 0.01) {
          continue;
        }
        const graceGve: VexFlowVoiceEntry = pair.entry.graphicalVoiceEntries.find(
          (gve: GraphicalVoiceEntry): boolean => gve.parentVoiceEntry === pair.grace.LyricsEntry.Parent) as VexFlowVoiceEntry;
        const mainGve: VexFlowVoiceEntry = pair.entry.graphicalVoiceEntries.find(
          (gve: GraphicalVoiceEntry): boolean => gve.parentVoiceEntry === pair.main.LyricsEntry.Parent) as VexFlowVoiceEntry;
        const mainNote: any = mainGve?.vfStaveNote;
        const group: any = mainNote?.modifiers?.find((modifier: any): boolean =>
          modifier instanceof VF.GraceNoteGroup && (modifier as any).getGraceNotes().includes(graceGve?.vfStaveNote));
        const modifierContext: any = mainNote?.getModifierContext?.();
        if (!group || !modifierContext?.state) {
          continue;
        }
        const px: number = missing * unitInPixels;
        group.spacing = (group.spacing ?? 0) + px;
        // the already formatted context: GraceNoteGroup.format() has added the spacing to the left shift
        modifierContext.state.left_shift += px;
        modifierContext.width += px;
        widened = true;
      }
      if (!widened) {
        break;
      }
      const minTotalWidthAfter: number = this.minTotalWidthOfNewTickContexts(formatter, allVoices);
      width += Math.max(0, minTotalWidthAfter - minTotalWidthBefore) / unitInPixels * this.rules.VoiceSpacingMultiplierVexflow;
      this.formatMeasuresAtWidth(measures, visible, width);
    }
    return width;
  }

  /** The formatter's minimum total width (px) after a note's or modifier's width changed, from new tick contexts
   *  (the cached ones keep their widths). */
  private minTotalWidthOfNewTickContexts(formatter: VF.Formatter, allVoices: VF.Voice[]): number {
    (formatter as any).tickContexts = undefined;
    (formatter as any).hasMinTotalWidth = false;
    return formatter.preCalculateMinTotalWidth(allVoices);
  }

  /** Formats the measures of a column at the given minimum staff entries width (units) and reads the staff entries' new positions. */
  private formatMeasuresAtWidth(measures: GraphicalMeasure[], visible: VexFlowMeasure[], width: number): void {
    MusicSheetCalculator.setMeasuresMinStaffEntriesWidth(measures, width);
    for (const measure of visible) {
      measure.setWidth(width + measure.beginInstructionsWidth + measure.endInstructionsWidth);
    }
    visible[0].formatVoices?.(width * unitInPixels, visible[0]);
    for (const measure of visible) {
      for (const staffEntry of measure.staffEntries) {
        (staffEntry as VexFlowStaffEntry).calculateXPosition();
      }
    }
  }

  /**
   * Gives the syllables of a measure the room they lack before the next syllable of their verse, and the last ones before the
   * measure's end (or before the overlap allowed into the next measure, LyricOverlapAllowedIntoNextMeasure): the syllable's note
   * gets the missing distance as right padding (VexFlowPatch paddingRight, as for long lyrics), and the measure grows by what
   * that adds to its minimum width, so the other notes keep their distances.
   * calculateElongationFactor() stretched the whole measure by the ratio of the needed to the present distance instead, for the
   * syllable that needed the most: a syllable under a short note, or one near the measure's end, made its measure up to 2.5
   * times as wide (MaximumLyricsElongationFactor), e.g. five measures in a row alone in their systems (Wolf, Fussreise m52-56).
   * osmd-dart does the same (_fitLyricsToFormattedEntries()).
   * @returns the minimum staff entries width (units), unchanged if the syllables fit
   */
  private fitLyricsToFormattedEntries(measures: GraphicalMeasure[], minimumWidth: number, formatter: VF.Formatter,
                                      allVoices: VF.Voice[]): number {
    if (!this.rules.RenderLyrics) {
      return minimumWidth;
    }
    const visible: VexFlowMeasure[] = measures.filter(m => m instanceof VexFlowMeasure && m.isVisible()) as VexFlowMeasure[];
    // a syllable, and the next one of its verse in the measure (undefined for the last one)
    interface Gap { entry: VexFlowStaffEntry, lyric: GraphicalLyricEntry, nextEntry?: VexFlowStaffEntry, next?: GraphicalLyricEntry }
    const gaps: Gap[] = [];
    for (const measure of visible) {
      const lastOfVerse: Map<string, Gap> = new Map<string, Gap>();
      for (const entry of measure.staffEntries as VexFlowStaffEntry[]) {
        const [lyrics, slots]: [GraphicalLyricEntry[], number[]] = VexFlowMusicSheetCalculator.lyricsInSpacingOrder(entry.LyricsEntries);
        // two voices of a staff can each have a syllable of the same verse number
        const slotsOfVerse: Map<string, number[]> = new Map<string, number[]>();
        lyrics.forEach((lyric: GraphicalLyricEntry, i: number): void => {
          const verse: string = lyric.LyricsEntry.VerseNumber;
          const verseSlots: number[] = slotsOfVerse.get(verse) ?? [];
          slotsOfVerse.set(verse, verseSlots);
          if (!verseSlots.includes(slots[i])) {
            verseSlots.push(slots[i]);
          }
          const key: string = `${verse}/${verseSlots.indexOf(slots[i])}`;
          const previous: Gap = lastOfVerse.get(key);
          if (previous && previous.entry !== entry) { // on the same staff entry: see fitGraceLyricsToFormattedEntries()
            gaps.push({ ...previous, next: lyric, nextEntry: entry });
          }
          lastOfVerse.set(key, { entry, lyric });
        });
      }
      gaps.push(...Array.from(lastOfVerse.values()));
    }
    // (a syllable whose note can't be padded, e.g. a tablature note, is left to calculateElongationFactor())
    const paddable: Gap[] = gaps.filter((gap: Gap): boolean => this.paddableLyricNote(gap.entry, gap.lyric) !== undefined);
    if (paddable.length === 0) {
      return minimumWidth;
    }
    let width: number = minimumWidth;
    const cueOverhangs: Map<GraphicalMeasure, number> = new Map<GraphicalMeasure, number>(
      visible.map((measure): [GraphicalMeasure, number] => [measure, verseCueOverhang(measure, this.rules)]));
    // the same distances as in calculateElongationFactor()
    const xPosition: (entry: VexFlowStaffEntry, lyric: GraphicalLyricEntry) => number = (entry, lyric): number =>
      entry.PositionAndShape.RelativePosition.x + lyric.GraphicalLabel.PositionAndShape.BorderLeft + lyric.GraceXShift;
    const marginWidth: (lyric: GraphicalLyricEntry) => number = (lyric): number =>
      lyric.GraphicalLabel.PositionAndShape.BorderMarginRight - lyric.GraphicalLabel.PositionAndShape.BorderMarginLeft;
    const deficit: (gap: Gap) => number = ({ entry, lyric, next, nextEntry }: Gap): number => {
      const isCentered: boolean = TextAlignment.IsCenterAligned(lyric.GraphicalLabel.Label.textAlignment);
      const syllables: LyricsEntry[] = lyric.ParentLyricWord?.GetLyricWord.Syllables;
      const needsDash: boolean = syllables?.length > 1 && lyric.LyricsEntry.SyllableIndex < syllables.length - 1;
      if (!next) {
        const labelWidth: number = lyric.GraphicalLabel.PositionAndShape.Size.width;
        const cueOverhang: number = cueOverhangs.get(entry.parentMeasure); // (words left of the next measure's first syllables)
        const overlapAllowed: number = cueOverhang > 0 ? -cueOverhang - this.rules.HorizontalBetweenLyricsDistance :
          this.rules.LyricOverlapAllowedIntoNextMeasure - (needsDash ? (this.dashSpace ??= 1.5) : 0);
        const measureEnd: number = entry.parentMeasure.beginInstructionsWidth + width;
        return xPosition(entry, lyric) + (isCentered ? labelWidth / 2 - overlapAllowed / 4 : labelWidth - overlapAllowed) - measureEnd;
      }
      let spacing: number = this.rules.HorizontalBetweenLyricsDistance;
      if (next.ParentLyricWord && next.LyricsEntry.SyllableIndex > 0) {
        spacing = this.rules.BetweenSyllableMinimumDistance + (isCentered ? 1 : 0);
      }
      if (lyric.LyricsEntry.extend) {
        spacing = Math.max(spacing, this.rules.LyricExtendMinimumLength + this.rules.LyricExtendEndGap + (needsDash ? 1.2 : 0));
      }
      // the labels are kept apart by their margin boxes, as the skyline sees them: a hyphen is wider than BetweenSyllableMinimumDistance
      //   A left-aligned syllable reaches right from where it starts: a verse number left of it (LyricsVerseNumberLeftOfLyric), to
      //   which its left margin reaches, needs no room after the note. The next one's left margin does.
      const box: BoundingBox = lyric.GraphicalLabel.PositionAndShape;
      const nextBox: BoundingBox = next.GraphicalLabel.PositionAndShape;
      const needed: number = isCentered ? (marginWidth(lyric) + marginWidth(next)) / 2 :
        box.BorderMarginRight - box.BorderLeft + nextBox.BorderLeft - nextBox.BorderMarginLeft;
      return needed + spacing - (xPosition(nextEntry, next) - xPosition(entry, lyric));
    };
    const time: (entry: VexFlowStaffEntry) => number = (entry: VexFlowStaffEntry): number => entry?.relInMeasureTimestamp.RealValue ?? Infinity;
    for (let pass: number = 0; pass < 8; pass++) {
      // the closest syllables first: the room after a note is also room for the syllables of other verses and staves around it
      const lacking: [Gap, number][] = paddable.map((gap: Gap): [Gap, number] => [gap, deficit(gap)])
        .filter(([, missing]) => missing > 0.01)
        .sort(([a], [b]) => (time(b.entry) - time(a.entry)) || (time(a.nextEntry) < time(b.nextEntry) ? -1 : 1));
      if (lacking.length === 0) {
        break;
      }
      const minTotalWidthBefore: number = this.minTotalWidthOfNewTickContexts(formatter, allVoices);
      const added: Map<number, number> = new Map<number, number>(); // by the time of the notes padded in this pass
      for (const [gap, missing] of lacking) {
        const start: number = time(gap.entry);
        const end: number = time(gap.nextEntry);
        let padding: number = missing;
        added.forEach((room: number, at: number): void => {
          if (at >= start && at < end) {
            padding -= room;
          }
        });
        if (padding > 0.01) {
          const note: any = this.paddableLyricNote(gap.entry, gap.lyric);
          const px: number = padding * unitInPixels;
          note.paddingRight += px;
          note.setWidth(note.width + px); // the note is already preformatted
          added.set(start, (added.get(start) ?? 0) + padding);
        }
      }
      const minTotalWidthAfter: number = this.minTotalWidthOfNewTickContexts(formatter, allVoices);
      width += Math.max(0, minTotalWidthAfter - minTotalWidthBefore) / unitInPixels * this.rules.VoiceSpacingMultiplierVexflow;
      this.formatMeasuresAtWidth(measures, visible, width);
    }
    return width;
  }

  /** The Vexflow note that takes the room a syllable needs after it (fitLyricsToFormattedEntries()): the syllable's note, for a
   *  syllable on a grace note its main note. Undefined if it has no paddingRight, e.g. a tablature note. */
  private paddableLyricNote(entry: GraphicalStaffEntry, lyric: GraphicalLyricEntry): any {
    const mainEntries: GraphicalVoiceEntry[] = entry.graphicalVoiceEntries.filter(candidate => !candidate.parentVoiceEntry?.IsGrace);
    const gve: GraphicalVoiceEntry = mainEntries.find(candidate => candidate.parentVoiceEntry === lyric.LyricsEntry.Parent) ?? mainEntries[0];
    const note: any = (gve as VexFlowVoiceEntry)?.vfStaveNote;
    return note?.paddingRight !== undefined ? note : undefined;
  }

  /**
   * The staff entry's syllables in the order they are spaced, with the verse slot of each (its index in the last entry
   * dict of calculateElongationFactor()): a syllable on a grace note goes before the main note's syllable of the same
   * verse and voice and shares its slot, so the previous syllable is spaced from it and the next one from the main
   * note's. Without grace notes each lyric entry has its own slot, as before.
   */
  private static lyricsInSpacingOrder(lyrics: GraphicalLyricEntry[]): [GraphicalLyricEntry[], number[]] {
    const isOnGraceNote: (lyric: GraphicalLyricEntry) => boolean = (lyric: GraphicalLyricEntry): boolean =>
      lyric.LyricsEntry.Parent?.IsGrace && !lyric.LyricsEntry.Parent.GraceAfterMainNote;
    const graces: GraphicalLyricEntry[] = lyrics.filter(isOnGraceNote);
    if (graces.length === 0) {
      return [lyrics, lyrics.map((lyric: GraphicalLyricEntry, i: number): number => i)];
    }
    const ordered: GraphicalLyricEntry[] = [];
    const slots: number[] = [];
    const mains: GraphicalLyricEntry[] = lyrics.filter((lyric: GraphicalLyricEntry): boolean => !isOnGraceNote(lyric));
    mains.forEach((main: GraphicalLyricEntry, mainSlot: number): void => {
      for (const grace of graces) {
        if (!ordered.includes(grace) && grace.LyricsEntry.VerseNumber === main.LyricsEntry.VerseNumber &&
            grace.LyricsEntry.Parent.ParentVoice === main.LyricsEntry.Parent?.ParentVoice) {
          ordered.push(grace);
          slots.push(mainSlot);
        }
      }
      ordered.push(main);
      slots.push(mainSlot);
    });
    let nextSlot: number = mains.length;
    for (const grace of graces) {
      if (!ordered.includes(grace)) {
        ordered.push(grace);
        slots.push(nextSlot++);
      }
    }
    return [ordered, slots];
  }

  private calculateElongationFactor(containers: (GraphicalLyricEntry|GraphicalChordSymbolContainer)[], staffEntry: GraphicalStaffEntry, lastEntryDict: any,
                                    oldMinimumStaffEntriesWidth: number, elongationFactorForMeasureWidth: number,
                                    measureNumber: number, oldMinSpacing: number, nextMeasureOverlap: number,
                                    slotIndices?: number[]): number {
    let newElongationFactorForMeasureWidth: number = elongationFactorForMeasureWidth;
    let currentContainerIndex: number = 0;

    let needsDashSpaceAtEnd: boolean = false;
    for (let position: number = 0; position < containers.length; position++) {
      const container: GraphicalLyricEntry|GraphicalChordSymbolContainer = containers[position];
      // the verse slot: shared by a syllable on a grace note and the main note's syllable (lyricsInSpacingOrder())
      currentContainerIndex = slotIndices ? slotIndices[position] : position;
      const alignment: TextAlignmentEnum = container.GraphicalLabel.Label.textAlignment;
      let minSpacing: number = oldMinSpacing;

      let overlapAllowedIntoNextMeasure: number = nextMeasureOverlap;
      needsDashSpaceAtEnd = false;

      if (container instanceof GraphicalLyricEntry && container.ParentLyricWord) {
        // spacing for multi-syllable words
        if (container.LyricsEntry.SyllableIndex > 0) { // syllables after first
          // give a little more spacing for dash between syllables
          minSpacing = this.rules.BetweenSyllableMinimumDistance;
          if (TextAlignment.IsCenterAligned(alignment)) {
            minSpacing += 1.0; // TODO check for previous lyric alignment too. though center is not standard
            // without this, there's not enough space for dashes between long syllables on eighth notes
          }
        }
        const syllables: LyricsEntry[] = container.ParentLyricWord.GetLyricWord.Syllables;
        if (syllables.length > 1) {
          if (container.LyricsEntry.SyllableIndex < syllables.length - 1) {
            needsDashSpaceAtEnd = true;
            // if a middle syllable of a word, give less measure overlap into next measure, to give room for dash
            if (this.dashSpace === undefined) { // don't replace undefined check
              this.dashSpace = 1.5;
              // better method, doesn't work:
              // this.dashLength = new GraphicalLabel(new Label("-"), this.rules.LyricsHeight, TextAlignmentEnum.CenterBottom)
              //   .PositionAndShape.Size.width; // always returns 0
            }
            overlapAllowedIntoNextMeasure -= this.dashSpace;
          }
        }
      }

      const bBox: BoundingBox = container instanceof GraphicalLyricEntry ? container.GraphicalLabel.PositionAndShape : container.PositionAndShape;
      const labelWidth: number = bBox.Size.width;
      const vexStaffEntry: VexFlowStaffEntry = staffEntry as VexFlowStaffEntry;
      // vexStaffEntry.calculateXPosition(false);
      // const notePosition: number = (staffEntry.graphicalVoiceEntries[0] as VexFlowVoiceEntry).vfStaveNote.getBoundingBox().getX() / unitInPixels;
      const staffEntryXPosition: number = vexStaffEntry.PositionAndShape.RelativePosition.x;
      let xPosition: number = staffEntryXPosition + bBox.BorderLeft;
      if (container instanceof GraphicalLyricEntry) {
        xPosition += container.GraceXShift; // a syllable on a grace note is left of the staff entry (at the main note)
        // the widths compared with below, and in computeContainerOverflows(), are those of the staff entries only
        xPosition -= staffEntry.parentMeasure.beginInstructionsWidth;
      }
      // vexStaffEntry.calculateXPosition();
      if (container instanceof GraphicalChordSymbolContainer && container.PositionAndShape.Parent.DataObject instanceof GraphicalMeasure) {
        // the parent is only the measure for whole measure rest notes with chord symbols,
        //   which should start near the beginning of the measure instead of the middle, where there is no desired staffEntry position.
        //   TODO somehow on the 2nd render, above xPosition (from VexFlowStaffEntry) is way too big (for whole measure rests).
        xPosition = this.rules.ChordSymbolWholeMeasureRestXOffset + bBox.BorderMarginLeft +
          (container.PositionAndShape.Parent.DataObject as GraphicalMeasure).beginInstructionsWidth;
      }

      if (lastEntryDict[currentContainerIndex] !== undefined) {
        if (lastEntryDict[currentContainerIndex].extend) {
          minSpacing = Math.max(minSpacing, this.rules.LyricExtendMinimumLength +
            this.rules.LyricExtendEndGap + (lastEntryDict[currentContainerIndex].needsDashSpaceAtEnd ? 1.2 : 0));
        }
      }

      let spacingNeededToLastContainer: number;
      let currentSpacingToLastContainer: number; // undefined for first container in measure
      if (lastEntryDict[currentContainerIndex]) {
        currentSpacingToLastContainer = xPosition - lastEntryDict[currentContainerIndex].xPosition;
        // currentSpacingToLastContainer = lastEntryDict[currentContainerIndex].bBox.Size.width;
      }

      let currentSpacingToMeasureEnd: number;
      let spacingNeededToMeasureEnd: number;
      const maxXInMeasure: number = oldMinimumStaffEntriesWidth * elongationFactorForMeasureWidth;

      if (TextAlignment.IsCenterAligned(alignment)) {
        overlapAllowedIntoNextMeasure /= 4; // reserve space for overlap from next measure. its first note can't be spaced.
        currentSpacingToMeasureEnd = maxXInMeasure - xPosition;
        spacingNeededToMeasureEnd = (labelWidth / 2) - overlapAllowedIntoNextMeasure;
        // spacing to last lyric only done if not first lyric in measure:
        if (lastEntryDict[currentContainerIndex]) {
          spacingNeededToLastContainer =
            lastEntryDict[currentContainerIndex].labelWidth / 2 + labelWidth / 2 + minSpacing;
        }
      } else if (TextAlignment.IsLeft(alignment)) {
        currentSpacingToMeasureEnd = maxXInMeasure - xPosition;
        spacingNeededToMeasureEnd = labelWidth - overlapAllowedIntoNextMeasure;
        if (lastEntryDict[currentContainerIndex]) {
          spacingNeededToLastContainer = lastEntryDict[currentContainerIndex].labelWidth + minSpacing;
        }
      }

      // get factor of how much we need to stretch the measure to space the current lyric
      let elongationFactorForMeasureWidthForCurrentContainer: number = 1;
      let elongationFactorNeededForMeasureEnd: number;
      const isFitted: boolean = container instanceof GraphicalLyricEntry && this.paddableLyricNote(staffEntry, container) !== undefined;
      if (isFitted) {
        elongationFactorNeededForMeasureEnd = 1; // fitLyricsToFormattedEntries() made the room
      } else if (currentSpacingToMeasureEnd > 0) {
        elongationFactorNeededForMeasureEnd = spacingNeededToMeasureEnd / currentSpacingToMeasureEnd;
      } else {
        // currentSpacingToMeasureEnd <= 0 happens for pickup/anacrusis measures, where the staff entry
        // sits past the staff-entries-only width because xPosition includes begin instructions (clef, key,
        // time signature) but maxXInMeasure does not. The xPosition - oldMin offset is roughly the
        // begin-instructions width. Solve for F directly: oldMin*F >= xPosition + labelWidth - overlapAllowed.
        elongationFactorNeededForMeasureEnd = (xPosition + spacingNeededToMeasureEnd) / oldMinimumStaffEntriesWidth;
      }
      let elongationFactorNeededForLastContainer: number = 1;

      if (container instanceof GraphicalLyricEntry && container.LyricsEntry) {
        if (lastEntryDict[currentContainerIndex]?.graceNoteStaffEntry === staffEntry) {
          // the main note's syllable after the one on its grace note: the grace note group's spacing made room for it
          //   (fitGraceLyricsToFormattedEntries()), stretching the measure wouldn't
          elongationFactorNeededForLastContainer = 1;
        } else if (lastEntryDict[currentContainerIndex]?.isFitted) {
          elongationFactorNeededForLastContainer = 1; // fitLyricsToFormattedEntries() made the room
        } else if (lastEntryDict[currentContainerIndex]) { // if previous lyric needs more spacing than measure end, take that spacing
          const lastNoteDuration: Fraction = lastEntryDict[currentContainerIndex].sourceNoteDuration;
          elongationFactorNeededForLastContainer = spacingNeededToLastContainer / currentSpacingToLastContainer;
          if (lastNoteDuration.RealValue < 0.25) { // shorter than a quarter note (not by denominator: a dotted quarter is 3/8)
            elongationFactorNeededForLastContainer *= 1.1; // from 1.2 upwards, this unnecessarily bloats shorter measures
            // spacing in Vexflow depends on note duration, our minSpacing is calibrated for quarter notes
            // if we double the measure length, the distance between eighth notes only gets half of the added length
            // compared to a quarter note.
          }
        }
      } else if (lastEntryDict[currentContainerIndex]) {
        elongationFactorNeededForLastContainer =
        spacingNeededToLastContainer / currentSpacingToLastContainer;
      }

      elongationFactorForMeasureWidthForCurrentContainer = Math.max(
        elongationFactorNeededForMeasureEnd,
        elongationFactorNeededForLastContainer
      );

      newElongationFactorForMeasureWidth = Math.max(
        newElongationFactorForMeasureWidth,
        elongationFactorForMeasureWidthForCurrentContainer
      );

      let overlap: number = Math.max((spacingNeededToLastContainer - currentSpacingToLastContainer) || 0, 0);
      if (lastEntryDict[currentContainerIndex]) {
        overlap += lastEntryDict[currentContainerIndex].cumulativeOverlap;
      }

      // set up information about this lyric entry of verse j for next lyric entry of verse j
      lastEntryDict[currentContainerIndex] = {
        cumulativeOverlap: overlap,
        extend: container instanceof GraphicalLyricEntry ? container.LyricsEntry.extend : false,
        // the staff entry, if the syllable is on a grace note before its main note (then at the grace note)
        graceNoteStaffEntry: container instanceof GraphicalLyricEntry && container.GraceXShift !== 0 ? staffEntry : undefined,
        isFitted: isFitted,
        labelWidth: labelWidth,
        measureNumber: measureNumber,
        needsDashSpaceAtEnd: needsDashSpaceAtEnd,
        sourceNoteDuration: container instanceof GraphicalLyricEntry ? (container.LyricsEntry && container.LyricsEntry.Parent?.Notes[0]?.Length) : false,
        text: container instanceof GraphicalLyricEntry ? container.LyricsEntry.Text : container.GraphicalLabel.Label.text,
        xPosition: xPosition,
      };
    }

    return newElongationFactorForMeasureWidth;
  }

  /**
   * @param previousLyricOverflows Per-verse-index array (`[verseIndex]`) holding how far the
   *   previous measure's last lyric extends past its bar line into this measure (in pre-elongation
   *   units, +dashSpace if mid-word). Used to seed lastLyricEntryDict so the first lyric in this
   *   measure is forced to leave clearance from the overhang.
   * @param previousChordOverflows Same as previousLyricOverflows but for chord symbols.
   * @returns
   *   - `factor`: regular elongation factor from within-measure spacing constraints (subject to
   *     MaximumLyricsElongationFactor cap by the caller).
   *   - `lastLyricEntryDict` / `lastChordEntryDict`: final state of the per-verse last-entry
   *     dicts after processing. The caller uses these (with the post-cap measure width) to
   *     compute the overflows passed into the next measure's call.
   */
  public calculateElongationFactorFromStaffEntries(staffEntries: GraphicalStaffEntry[], oldMinimumStaffEntriesWidth: number,
                                                  elongationFactorForMeasureWidth: number, measureNumber: number,
                                                  previousLyricOverflows?: number[],
                                                  previousChordOverflows?: number[]): {
    factor: number;
    lastLyricEntryDict: { [i: number]: any };
    lastChordEntryDict: { [i: number]: any };
  } {
    interface EntryInfo {
      cumulativeOverlap: number;
      extend: boolean;
      labelWidth: number;
      needsDashSpaceAtEnd?: boolean;
      xPosition: number;
      sourceNoteDuration: Fraction;
      text: string;
      measureNumber: number;
    }
    // holds lyrics entries for verses i
    interface EntryDict {
      [i: number]: EntryInfo;
    }

    let newElongationFactorForMeasureWidth: number = elongationFactorForMeasureWidth;

    const lastLyricEntryDict: EntryDict = {}; // holds info about last lyric entries for all verses j???
    const lastChordEntryDict: EntryDict = {}; // holds info about last chord entries for all verses j???

    // Seed dicts with previous-measure overflow as synthetic entries, so the first lyric/chord
    // in this measure is forced to leave clearance from the previous measure's overhang.
    // The synthetic entry sits at xPosition 0 with labelWidth = overflow, so for left-aligned
    // labels (the standard) the existing logic requires xPosition_first >= overflow + minSpacing.
    if (previousLyricOverflows) {
      for (let i: number = 0; i < previousLyricOverflows.length; i++) {
        const overflow: number = previousLyricOverflows[i];
        if (overflow > 0) {
          lastLyricEntryDict[i] = {
            cumulativeOverlap: 0,
            extend: false,
            labelWidth: overflow,
            measureNumber: measureNumber - 1,
            sourceNoteDuration: new Fraction(1, 4),
            text: "",
            xPosition: 0,
          };
        }
      }
    }
    if (previousChordOverflows) {
      for (let i: number = 0; i < previousChordOverflows.length; i++) {
        const overflow: number = previousChordOverflows[i];
        if (overflow > 0) {
          lastChordEntryDict[i] = {
            cumulativeOverlap: 0,
            extend: false,
            labelWidth: overflow,
            measureNumber: measureNumber - 1,
            sourceNoteDuration: new Fraction(1, 4),
            text: "",
            xPosition: 0,
          };
        }
      }
    }

    // for all staffEntries i, each containing the lyric entry for all verses at that timestamp in the measure
    for (const staffEntry of staffEntries) {
      if (staffEntry.LyricsEntries.length > 0 && this.rules.RenderLyrics) {
        const [lyrics, slots]: [GraphicalLyricEntry[], number[]] = VexFlowMusicSheetCalculator.lyricsInSpacingOrder(staffEntry.LyricsEntries);
        newElongationFactorForMeasureWidth =
          this.calculateElongationFactor(
            lyrics,
            staffEntry,
            lastLyricEntryDict,
            oldMinimumStaffEntriesWidth,
            newElongationFactorForMeasureWidth,
            measureNumber,
            this.rules.HorizontalBetweenLyricsDistance,
            this.rules.LyricOverlapAllowedIntoNextMeasure,
            slots,
          );
      }
      if (staffEntry.graphicalChordContainers.length > 0 && this.rules.RenderChordSymbols) {
        newElongationFactorForMeasureWidth =
          this.calculateElongationFactor(
            staffEntry.graphicalChordContainers,
            staffEntry,
            lastChordEntryDict,
            oldMinimumStaffEntriesWidth,
            newElongationFactorForMeasureWidth,
            measureNumber,
            this.rules.ChordSymbolXSpacing,
            this.rules.ChordOverlapAllowedIntoNextMeasure,
          );
      }
    }

    return {
      factor: newElongationFactorForMeasureWidth,
      lastLyricEntryDict,
      lastChordEntryDict,
    };
  }

  public calculateMeasureWidthFromStaffEntries(measuresVertical: GraphicalMeasure[], oldMinimumStaffEntriesWidth: number): number {
    let elongationFactorForMeasureWidth: number = 1;

    interface PerStaffResult {
      staff: Staff;
      lastLyricEntryDict: { [i: number]: any };
      lastChordEntryDict: { [i: number]: any };
    }
    const perStaffResults: PerStaffResult[] = [];
    const visibleStaves: Set<Staff> = new Set<Staff>();

    for (const measure of measuresVertical) {
      if (!measure || measure.staffEntries.length === 0 || !measure.isVisible()) {
        continue;
      }
      const staff: Staff = measure.ParentStaff;
      visibleStaves.add(staff);
      const previousLyricOverflows: number[] = this.previousLyricOverflowsByStaff.get(staff);
      const previousChordOverflows: number[] = this.previousChordOverflowsByStaff.get(staff);

      // (measure as VexFlowMeasure).format(); // needed to get vexflow bbox / x-position
      const result: { factor: number, lastLyricEntryDict: { [i: number]: any }, lastChordEntryDict: { [i: number]: any } } =
        this.calculateElongationFactorFromStaffEntries(
          measure.staffEntries,
          oldMinimumStaffEntriesWidth,
          elongationFactorForMeasureWidth,
          measure.MeasureNumber,
          previousLyricOverflows,
          previousChordOverflows,
        );
      elongationFactorForMeasureWidth = result.factor;
      if (this.rules.RenderChordSymbols) {
        elongationFactorForMeasureWidth = Math.max(elongationFactorForMeasureWidth,
                                                   this.chordSymbolElongation(measure.staffEntries, oldMinimumStaffEntriesWidth));
      }
      const style: SystemLinesEnum = MusicSheetCalculator.endingBarline(measure.parentSourceMeasure);
      if (MusicSheetCalculator.isStrongBarline(style) && oldMinimumStaffEntriesWidth > 0) {
        for (const lyric of Object.values(result.lastLyricEntryDict)) {
          if (!lyric || !Number.isFinite(lyric.xPosition) || !Number.isFinite(lyric.labelWidth)) { continue; }
          const required: number = lyric.xPosition + lyric.labelWidth + MusicSheetCalculator.wordsBarlineMargin(style);
          elongationFactorForMeasureWidth = Math.max(elongationFactorForMeasureWidth, required / oldMinimumStaffEntriesWidth);
        }
      }
      perStaffResults.push({
        staff,
        lastLyricEntryDict: result.lastLyricEntryDict,
        lastChordEntryDict: result.lastChordEntryDict,
      });
    }
    elongationFactorForMeasureWidth = Math.min(elongationFactorForMeasureWidth, this.rules.MaximumLyricsElongationFactor);
    // console.log(`elongationFactor for measure ${measuresVertical[0]?.MeasureNumber}: ${elongationFactorForMeasureWidth}`);
    // TODO check when this is > 2.0. See PR #1474

    const newMinimumStaffEntriesWidth: number = oldMinimumStaffEntriesWidth * elongationFactorForMeasureWidth;

    // Compute overflow of this measure's last lyric/chord into the next measure, per staff and per verse,
    // so the next measure's calculation can leave clearance for it.
    // overflow is measured against newMinimumStaffEntriesWidth (the bar position) using the same
    // pre-elongation xPosition convention used elsewhere in this calculator.
    for (const result of perStaffResults) {
      const lyricOverflows: number[] = this.computeContainerOverflows(result.lastLyricEntryDict, newMinimumStaffEntriesWidth);
      const chordOverflows: number[] = this.computeContainerOverflows(result.lastChordEntryDict, newMinimumStaffEntriesWidth);
      this.previousLyricOverflowsByStaff.set(result.staff, lyricOverflows);
      this.previousChordOverflowsByStaff.set(result.staff, chordOverflows);
    }
    // For staves that were skipped (invisible or empty) this measure, drop the previous overflow
    // so it doesn't get applied across a gap.
    for (const staff of Array.from(this.previousLyricOverflowsByStaff.keys())) {
      if (!visibleStaves.has(staff)) {
        this.previousLyricOverflowsByStaff.delete(staff);
      }
    }
    for (const staff of Array.from(this.previousChordOverflowsByStaff.keys())) {
      if (!visibleStaves.has(staff)) {
        this.previousChordOverflowsByStaff.delete(staff);
      }
    }

    return this.fitExpressionsToFormattedEntries(measuresVertical, oldMinimumStaffEntriesWidth, newMinimumStaffEntriesWidth);
  }

  /**
   * Dynamics and wedges are placed only after the systems are laid out, so they never widened their measure:
   * in a measure that stays near its minimum width, "sf > sf > sf" squeezed its wedges to nothing
   * (Enescu, Cantabile et Presto m38). AlignmentManager puts neighbouring dynamics, verbal dynamics ("cresc.")
   * and wedges on one baseline, where they can only make room for each other sideways.
   * So, like the lyrics, reserve their width here: on each side of a staff, a dynamic must clear an earlier one
   * by DynamicExpressionSpacer, and a wedge between two of them needs WedgeMinLength and another spacer.
   * Same timestamps are left to the vertical alignment. Words are not reserved: the skyline stacks them clear of the dynamics.
   * The measure grows by at most MaximumDynamicsElongationFactor of its minimum width; beyond that the dynamics are left overlapping (debug log).
   * The gaps are checked with the formatter: widening a measure does not widen its note gaps in proportion.
   * (Same as osmd-dart's VexFlowMusicSheetCalculator._fitExpressionsToFormattedEntries.)
   * @returns the minimum staff entries width, widened if needed
   */
  private fitExpressionsToFormattedEntries(measures: GraphicalMeasure[], minimumWidth: number, candidateWidth: number): number {
    // (tempo words over a measure of rests go in a row)
    candidateWidth = Math.max(candidateWidth, this.tempoWordsOverRestsWidth(measures));
    candidateWidth = Math.max(candidateWidth, this.dashesAfterEarlierWordsWidth(measures));
    const maxWidth: number = Math.max(candidateWidth, minimumWidth * this.rules.MaximumDynamicsElongationFactor);
    if (!isFinite(candidateWidth) || candidateWidth <= 0 || maxWidth <= candidateWidth) {
      return candidateWidth;
    }
    const pairs: ExpressionPair[] = [];
    const wedgePairs: ExpressionPair[] = [];
    const endWedgePairs: ExpressionPair[] = []; // the wedges from the last note to the end of the measure
    for (let staffIndex: number = 0; staffIndex < measures.length; staffIndex++) {
      const measure: GraphicalMeasure = measures[staffIndex];
      if (!(measure instanceof VexFlowMeasure) || !measure.isVisible() || measure.staffEntries.length === 0) {
        continue;
      }
      const slots: ExpressionSlot[] = this.expressionSlots(measure, staffIndex);
      if (slots.filter(slot => slot.isLabel).length > 1) {
        pairs.push(...this.expressionPairs(measure, slots));
      }
      wedgePairs.push(...this.wedgeLengthPairs(measure, slots));
      wedgePairs.push(...this.wordsBeforeBarlinePairs(measure, staffIndex, measures, candidateWidth));
      endWedgePairs.push(...this.wedgeLengthPairs(measure, slots, true));
      wedgePairs.push(...this.pedalMarkPairs(measure, staffIndex, measures));
    }
    if (pairs.length === 0 && wedgePairs.length === 0 && endWedgePairs.length === 0) {
      return candidateWidth;
    }
    // the staff entries' width the measures are formatted at (formatAt): the measure's end for a time after its last note (xAtTimestamp())
    let formattedWidth: number = minimumWidth;
    const gapAndDeficit: (pair: ExpressionPair) => [number, number] = (pair: ExpressionPair): [number, number] => {
      const endX: number = pair.measure.beginInstructionsWidth + formattedWidth;
      const x0: number = this.xAtTimestamp(pair.earlier.placedBy ?? pair.measure, pair.earlier.timestamp, endX);
      const x1: number = this.xAtTimestamp(pair.later.placedBy ?? pair.measure, pair.later.timestamp, endX);
      return [x1 - x0, x0 + pair.earlier.right + pair.need - (x1 + pair.later.left)];
    };
    const pairGrowth: (pair: ExpressionPair) => number = (pair: ExpressionPair): number => {
      const [gap, deficit] = gapAndDeficit(pair);
      return gap <= 0.01 || deficit <= 0.01 ? 1 : (gap + deficit) / gap;
    };
    // The current positions are the tighter ones of calculateMeasureXLayout(): if the dynamics fit there,
    // they fit at candidateWidth, without formatting again.
    const fits: (list: ExpressionPair[]) => boolean = (list: ExpressionPair[]): boolean => list.every(pair => pairGrowth(pair) <= 1.0001);
    if (fits(pairs) && fits(wedgePairs) && fits(endWedgePairs)) {
      return candidateWidth;
    }
    const visible: VexFlowMeasure[] = measures.filter(m => m instanceof VexFlowMeasure && m.isVisible()) as VexFlowMeasure[];
    const originalWidths: number[] = visible.map(m => m.PositionAndShape.Size.width);
    const formatAt: (width: number) => void = (width: number): void => {
      formattedWidth = width;
      for (const measure of visible) {
        measure.setWidth(width + measure.beginInstructionsWidth + measure.endInstructionsWidth);
      }
      visible[0].formatVoices?.(width * unitInPixels, visible[0]);
      for (const measure of visible) {
        for (const staffEntry of measure.staffEntries) {
          (staffEntry as VexFlowStaffEntry).calculateXPosition();
        }
      }
    };
    try {
      formatAt(candidateWidth);
      for (let pass: number = 0; pass < 8 && pairs.length > 0; pass++) {
        const factor: number = pairs.reduce((growth, pair) => Math.max(growth, pairGrowth(pair)), 1);
        if (factor <= 1.0001) {
          break;
        }
        const next: number = Math.min(candidateWidth * factor, maxWidth);
        if (next <= candidateWidth + 0.0001) {
          log.debug(`measure ${visible[0].MeasureNumber}: dynamics still overlap at ${candidateWidth.toFixed(2)} ` +
            "(MaximumDynamicsElongationFactor)");
          break;
        }
        candidateWidth = next;
        formatAt(candidateWidth);
      }
      // The wedges (and the pedal marks) get the least width they fit in: the note gaps grow faster than the measure, so
      // growing it by the gap's deficit factor, as for the dynamics above, widened a measure with one short wedge by half.
      if (!fits(wedgePairs)) {
        let tight: number = candidateWidth;
        let wide: number = maxWidth;
        formatAt(wide);
        if (fits(wedgePairs)) {
          for (let pass: number = 0; pass < 8 && wide - tight > 0.05; pass++) {
            const middle: number = (tight + wide) / 2;
            formatAt(middle);
            if (fits(wedgePairs)) {
              wide = middle;
            } else {
              tight = middle;
            }
          }
        } else {
          log.debug(`measure ${visible[0].MeasureNumber}: wedges or pedal marks still don't fit at ${wide.toFixed(2)} ` +
            "(MaximumDynamicsElongationFactor)");
        }
        candidateWidth = wide;
      }
      // A wedge from the last note to the end of the measure gets the room it lacks added once: widening the measure until it
      // fits widened the gaps of all its notes, a measure with one such wedge over a short last note more than twice (Dvorak,
      // Cello Concerto II m58, in osmd-dart).
      if (endWedgePairs.length > 0) {
        formatAt(candidateWidth);
        const lacking: number = endWedgePairs.reduce((most, pair) => Math.max(most, gapAndDeficit(pair)[1]), 0);
        candidateWidth = Math.min(candidateWidth + lacking, maxWidth);
      }
    } finally {
      for (let i: number = 0; i < visible.length; i++) {
        visible[i].setWidth(originalWidths[i]);
      }
    }
    return candidateWidth;
  }

  /** The dynamics and wedges that start in measure on the staff of staffIndex,
   *  with the label widths they will be drawn with (calculateDynamicExpressions()). */
  private expressionSlots(measure: VexFlowMeasure, staffIndex: number): ExpressionSlot[] {
    const source: SourceMeasure = measure.parentSourceMeasure;
    const slots: ExpressionSlot[] = [];
    if (!source || staffIndex >= source.StaffLinkedExpressions.length) {
      return slots;
    }
    for (const multiExpression of source.StaffLinkedExpressions[staffIndex]) {
      const timestamp: number = multiExpression.Timestamp.RealValue;
      const instantaneous: InstantaneousDynamicExpression = multiExpression.InstantaneousDynamic;
      if (instantaneous) {
        const box: BoundingBox = VexFlowInstantaneousDynamicExpression.createLabel(instantaneous, this.rules).PositionAndShape;
        // A dynamic that a wedge starts from is centred at its note's left border, accidentals included, not at its head
        //   (calculateDynamicExpressionsForMultiExpression()): "p" on a rest and "pp >" on the next chord with flats read as
        //   "ppp" (Debussy, Cello Sonata II, piano m63, in osmd-dart). Without accidentals the border is only half a head away and
        //   the spacer covers it: widening the measure for it broke lines of dense measures (Chopin, Introduction et Polonaise
        //   brillante, piano m149). As in osmd-dart.
        const wedge: ContinuousDynamicExpression = multiExpression.StartingContinuousDynamic;
        const borderLeft: number = !wedge || wedge.IsStartOfSoftAccent || !this.hasAccidentalAt(measure, timestamp) ? 0 :
          this.staffEntryBorderLeft(measure, timestamp);
        slots.push({
          below: instantaneous.Placement === PlacementEnum.Below, endTimestamp: timestamp, isLabel: true,
          left: box.BorderMarginLeft + borderLeft, right: box.BorderMarginRight, text: DynamicEnum[instantaneous.DynEnum], timestamp,
        });
      }
      // calculateDynamicExpressions() skips a continuous dynamic that its words carry unless there is an instantaneous dynamic too.
      const continuous: ContinuousDynamicExpression = multiExpression.StartingContinuousDynamic;
      if (continuous && continuous.StartMultiExpression === multiExpression &&
          (instantaneous || !multiExpression.wordsCarryStartingContinuousDynamic())) {
        const below: boolean = continuous.Placement === PlacementEnum.Below;
        if (continuous.Label && continuous.Label.length > 0) {
          const box: BoundingBox = VexFlowContinuousDynamicExpression.createVerbalLabel(continuous, this.rules).PositionAndShape;
          slots.push({
            below, endTimestamp: timestamp, isLabel: true,
            left: box.BorderMarginLeft, right: box.BorderMarginRight, text: continuous.Label, timestamp,
          });
        } else {
          const end: MultiExpression = continuous.EndMultiExpression;
          if (end && end.SourceMeasureParent === source) {
            const slot: ExpressionSlot = { below, diminuendo: continuous.DynamicType === ContDynamicEnum.diminuendo,
              endTimestamp: end.Timestamp.RealValue, isLabel: false, left: 0, right: 0, stopTimestamp: continuous.StopTimestamp?.RealValue,
              text: "wedge", timestamp };
            const next: ContinuousDynamicExpression = this.wedgeStartingAtStop(continuous, staffIndex);
            if (next && next.EndMultiExpression?.SourceMeasureParent === source) {
              slot.pairStop = this.wedgeStopTime(next)?.RealValue;
            }
            slot.pairedPrevious = this.wedgeStoppingAtStart(continuous, staffIndex) !== undefined;
            slots.push(slot);
          }
        }
      }
    }
    return slots;
  }

  /** How far the staff entry of measure at timestamp reaches left of its x (negative), 0 without one. */
  private staffEntryBorderLeft(measure: VexFlowMeasure, timestamp: number): number {
    return measure.staffEntries.find(se => se.relInMeasureTimestamp.RealValue === timestamp)?.PositionAndShape.BorderLeft ?? 0;
  }

  /** Whether a note of the staff entry of measure at timestamp has a drawn accidental. */
  private hasAccidentalAt(measure: VexFlowMeasure, timestamp: number): boolean {
    return measure.staffEntries.some(se => se.relInMeasureTimestamp.RealValue === timestamp &&
      se.graphicalVoiceEntries.some(gve => gve.notes.some(note => note.DrawnAccidental !== AccidentalEnum.NONE)));
  }

  /** Dynamic pairs on one side of a staff that start at different timestamps, with the distance the later one must keep from the earlier one. */
  private expressionPairs(measure: VexFlowMeasure, slots: ExpressionSlot[]): ExpressionPair[] {
    const spacer: number = this.rules.DynamicExpressionSpacer;
    const wedgeLength: number = this.rules.WedgeMinLength;
    const pairs: ExpressionPair[] = [];
    for (const below of [false, true]) {
      // stable sort by timestamp
      const labels: ExpressionSlot[] = slots.filter(s => s.isLabel && s.below === below)
        .map((slot, index) => ({ index, slot }))
        .sort((a, b) => a.slot.timestamp - b.slot.timestamp || a.index - b.index)
        .map(entry => entry.slot);
      const wedges: ExpressionSlot[] = slots.filter(s => !s.isLabel && s.below === below);
      for (const later of labels) {
        const earlierLabels: ExpressionSlot[] = labels.filter(s => s.timestamp < later.timestamp);
        if (earlierLabels.length === 0) {
          continue;
        }
        const previousTimestamp: number = Math.max(...earlierLabels.map(s => s.timestamp));
        for (const earlier of earlierLabels) {
          let need: number = spacer;
          // A wedge ends at the last note before its stop (the reader's EndMultiExpression),
          // so one from a dynamic to the next one on the following note starts and ends at the same timestamp.
          if (earlier.timestamp === previousTimestamp &&
              wedges.some(w => w.timestamp >= earlier.timestamp && w.timestamp < later.timestamp && w.endTimestamp <= later.timestamp)) {
            need += wedgeLength + spacer;
          }
          pairs.push({ earlier, later, measure, need });
        }
      }
    }
    return pairs;
  }

  /** Each wedge that starts and stops before the last staff entry of the measure, from its start (after a dynamic there, else
   *  the left border of its note) to its stop (the left border of the note there for a diminuendo, as drawn), with the distance
   *  WedgeMinReservedLength and the end margin it is drawn with. With `toMeasureEnd`, the wedges that stop after the last staff
   *  entry instead: after a dynamic on the last note, one was cut to 1.9 units at the end of a narrow last system in osmd-dart
   *  (Kern, Ol' Man River m40 "fp >"). */
  private wedgeLengthPairs(measure: VexFlowMeasure, slots: ExpressionSlot[], toMeasureEnd: boolean = false): ExpressionPair[] {
    const margin: number = this.rules.WedgeHorizontalMargin;
    const need: number = this.rules.WedgeMinReservedLength + margin;
    const lastEntry: number = measure.staffEntries.length === 0 ? 0 :
      measure.staffEntries[measure.staffEntries.length - 1].relInMeasureTimestamp.RealValue;
    const duration: number = measure.parentSourceMeasure?.Duration.RealValue ?? lastEntry;
    const pairs: ExpressionPair[] = [];
    for (const wedge of slots.filter(s => !s.isLabel)) {
      // A pair (a swell "<>" over one note, wedgeStartingAtStop()) is reserved once, from the first wedge's start to the
      // second one's stop; the second wedge is not reserved on its own.
      const paired: boolean = wedge.pairStop !== undefined || wedge.pairedPrevious;
      const stop: number = wedge.pairStop ?? wedge.stopTimestamp;
      if (wedge.pairedPrevious && wedge.pairStop === undefined) {
        continue;
      }
      if (stop === undefined || stop <= wedge.timestamp || stop > duration ||
          (!paired && stop > lastEntry) !== toMeasureEnd) {
        continue;
      }
      // the wedge starts after a dynamic at its start (startCollideBox)
      const labels: ExpressionSlot[] = slots.filter(s => s.isLabel && s.below === wedge.below && s.timestamp === wedge.timestamp);
      const startRight: number = labels.length === 0 ? this.staffEntryBorderLeft(measure, wedge.timestamp) :
        labels.reduce((r, s) => Math.max(r, s.right + margin), 0);
      const stopLeft: number = wedge.diminuendo && !paired ? this.staffEntryBorderLeft(measure, stop) : 0;
      pairs.push({
        earlier: { below: wedge.below, endTimestamp: wedge.timestamp, isLabel: true, left: 0, right: startRight, text: "",
                   timestamp: wedge.timestamp },
        later: { below: wedge.below, endTimestamp: stop, isLabel: true, left: stopLeft, right: 0, text: "", timestamp: stop },
        measure, need,
      });
    }
    return pairs;
  }

  /** The width a measure needs for the whole of a dashed line in it that follows words of the measure before, 0 without any: the
   *  words reach over the barline, and in a narrow measure of rests they went on to its end and the line was not drawn (Sitt,
   *  Albumblaetter Op.39 I piano part m50-51 "poco riten. - -"). The line gets room for three dashes: the words go up to one further
   *  into the measure when the system is justified. Same as osmd-dart. */
  private dashesAfterEarlierWordsWidth(measures: GraphicalMeasure[]): number {
    const source: SourceMeasure = measures[0]?.parentSourceMeasure;
    const before: GraphicalMeasure[] = this.graphicalMusicSheet.MeasureList[(source?.measureListIndex ?? 0) - 1];
    const sourceBefore: SourceMeasure = before?.[0]?.parentSourceMeasure;
    if (!sourceBefore) {
      return 0;
    }
    const lineIsHere: (words: AbstractExpression) => boolean = words => words?.DashesStartInLaterMeasure &&
      words.DashesStartMeasure === source && words.DashesEndMeasure === source;
    let width: number = 0;
    const visible: VexFlowMeasure[] = before.filter(m => m instanceof VexFlowMeasure && m.isVisible()) as VexFlowMeasure[];
    let formatted: boolean = false;
    const formatBefore: (entriesWidth: number) => void = (entriesWidth: number): void => {
      const widths: number[] = visible.map(m => m.PositionAndShape.Size.width);
      for (const measure of visible) {
        measure.setWidth(entriesWidth + measure.beginInstructionsWidth + measure.endInstructionsWidth);
      }
      visible[0].formatVoices?.(entriesWidth * unitInPixels, visible[0]);
      for (const measure of visible) {
        for (const staffEntry of measure.staffEntries) {
          (staffEntry as VexFlowStaffEntry).calculateXPosition();
        }
      }
      visible.forEach((measure, i) => measure.setWidth(widths[i]));
    };
    const reserve: (staffIndex: number, timestamp: Fraction, wordsWidth: number) => void = (staffIndex, timestamp, wordsWidth) => {
      const measure: GraphicalMeasure = before[staffIndex];
      if (!(measure instanceof VexFlowMeasure) || !measure.isVisible() || measure.staffEntries.length === 0) {
        return;
      }
      // (its notes where they are at that width: they are still where their least distances put them, further from the measure's end)
      if (!formatted) {
        formatted = true;
        formatBefore(measure.minimumStaffEntriesWidth);
      }
      const endX: number = measure.beginInstructionsWidth + measure.minimumStaffEntriesWidth;
      const x: number = visible.reduce((most, other) => other.staffEntries.length === 0 ? most :
        Math.max(most, this.xAtTimestamp(other, timestamp.RealValue, endX)), 0);
      width = Math.max(width, x + wordsWidth * VexFlowMusicSheetCalculator.wordsMarginFactor - endX +
        2 * this.rules.ExpressionDashesTextDistance + 3 * this.rules.ExpressionDashesDashLength + 2 * this.rules.ExpressionDashesDashGap);
    };
    for (const multiTempo of sourceBefore.TempoExpressions) {
      const words: AbstractTempoExpression = multiTempo.EntriesList[0]?.Expression;
      if (!lineIsHere(words)) {
        continue;
      }
      const [left, right] = this.wordsLabelExtent(words.Label.trim(), words.fontStyle ?? multiTempo.getFontstyleOfFirstEntry(),
                                                  words.Placement, this.rules.UnknownTextHeight);
      reserve(words.placementStaffIndex ?? words.writtenStaffIndex ?? 0, multiTempo.Timestamp, right - left);
    }
    sourceBefore.StaffLinkedExpressions.forEach((expressions, i) => {
      for (const multiExpression of expressions) {
        for (const group of multiExpression.getEntryGroupsByPlacement()) {
          if (!group.some(entry => MultiExpression.isMoodOrUnknownEntry(entry) && lineIsHere(entry.expression))) {
            continue;
          }
          const text: string = MusicSheetCalculator.combinedWordsText(group);
          const [fontStyle, fontHeight] = this.wordsLabelStyle(text, group);
          const [left, right] = this.wordsLabelExtent(text, fontStyle, MultiExpression.getPlacementOfEntry(group[0]), fontHeight);
          reserve(i, multiExpression.Timestamp, right - left);
        }
        const verbal: ContinuousDynamicExpression = multiExpression.StartingContinuousDynamic;
        if (verbal?.Label && lineIsHere(verbal)) {
          const box: BoundingBox = VexFlowContinuousDynamicExpression.createVerbalLabel(verbal, this.rules).PositionAndShape;
          reserve(i, multiExpression.Timestamp, box.BorderRight - box.BorderLeft);
        }
      }
    });
    return width;
  }

  /** The margin of a words label, as part of its width (see MusicSheetCalculator.calculateLabel()). */
  private static readonly wordsMarginFactor: number = 1.1;

  /** The verbal dynamics ("cresc.", "poco cresc.") and tempo changes ("ritard.", Wieniawski, Legende op. 17, Piano m55)
   *  between two staves of an instrument that start in the first half of the measure,
   *  each with the measure's end: the barline between the staves went through the word (Vieuxtemps, Elegie Op.30, piano m112). A
   *  word later in the measure, or longer than the measure (width), may go on over the barline, as printed. Same as osmd-dart. */
  private wordsBeforeBarlinePairs(measure: VexFlowMeasure, staffIndex: number, column: GraphicalMeasure[], width: number): ExpressionPair[] {
    const source: SourceMeasure = measure.parentSourceMeasure;
    const duration: number = source?.Duration.RealValue ?? 0;
    const staves: Staff[] = column.filter(m => m?.isVisible() && m.ParentStaff.ParentInstrument === measure.ParentStaff.ParentInstrument)
      .map(m => m.ParentStaff);
    const index: number = staves.indexOf(measure.ParentStaff);
    const pairs: ExpressionPair[] = [];
    for (const multiExpression of source?.StaffLinkedExpressions[staffIndex] ?? []) {
      const timestamp: number = multiExpression.Timestamp.RealValue;
      if (staves.length < 2 || timestamp > duration / 2) {
        continue;
      }
      const labels: [string, PlacementEnum, number][] = []; // with the right border
      for (const group of multiExpression.getEntryGroupsByPlacement()) {
        const words: MultiExpressionEntry[] = group.filter(entry => MultiExpression.isWordsEntry(entry));
        if (words.some(entry => MultiExpression.isMoodOrUnknownEntry(entry))) {
          const text: string = MusicSheetCalculator.combinedWordsText(words);
          const placement: PlacementEnum = MultiExpression.getPlacementOfEntry(words[0]);
          const [fontStyle, fontHeight] = this.wordsLabelStyle(text, words);
          labels.push([text, placement, this.wordsLabelExtent(text, fontStyle, placement, fontHeight)[1]]);
        }
      }
      const dynamic: ContinuousDynamicExpression = multiExpression.StartingContinuousDynamic;
      if (dynamic?.Label && dynamic.StartMultiExpression === multiExpression && !multiExpression.wordsCarryStartingContinuousDynamic()) {
        labels.push([dynamic.Label, dynamic.Placement,
          VexFlowContinuousDynamicExpression.createVerbalLabel(dynamic, this.rules).PositionAndShape.BorderRight]);
      }
      for (const [text, placement, right] of labels) {
        const below: boolean = placement === PlacementEnum.Below;
        if (/\b(cresc|decr|dim)/i.test(text) && staves[index + (below ? 1 : -1)] && right <= width) {
          pairs.push({
            earlier: { below, endTimestamp: timestamp, isLabel: true, left: 0, right, text, timestamp },
            later: { below, endTimestamp: duration, isLabel: true, left: 0, right: 0, text: "", timestamp: duration },
            measure, need: 0.5,
          });
        }
      }
    }
    for (const [text, placement, right, timestamp] of staves.length < 2 || !source ? [] : this.tempoChangesAtStaff(source, staffIndex,
                                                                                                    column.findIndex(m => m?.isVisible()))) {
      const below: boolean = placement === PlacementEnum.Below;
      if (timestamp <= duration / 2 && staves[index + (below ? 1 : -1)] && right <= width) {
        pairs.push({
          earlier: { below, endTimestamp: timestamp, isLabel: true, left: 0, right, text, timestamp },
          later: { below, endTimestamp: duration, isLabel: true, left: 0, right: 0, text: "", timestamp: duration },
          measure, need: 0.5,
        });
      }
    }
    return pairs;
  }

  /** The Ped. and * marks of the symbol pedals on the staff of staffIndex in measure, each paired with the next mark at a later
   *  time, which must keep PedalMarking's text margin to it (in the glyphs' borders as calculateSinglePedal() and VexFlowPatch
   *  PedalMarking.drawText() place them: the Ped. x_shift left of its note, the * at its note or interpolated release time, a
   *  release at the measure's end right-aligned before the barline). Without them a Ped., its * and the next Ped. in a narrow
   *  measure were pushed right of each other's notes, the * past the next note and over the barline (Schumann, Myrthen 24
   *  m14-15, R-24-1). A change (* Ped. at one time) keeps its own gap. Same as osmd-dart. */
  private pedalMarkPairs(measure: VexFlowMeasure, staffIndex: number, column: GraphicalMeasure[]): ExpressionPair[] {
    const source: SourceMeasure = measure.parentSourceMeasure;
    if (!source || staffIndex >= source.StaffLinkedExpressions.length) {
      return [];
    }
    const marking: any = (Vex.Flow as any).PedalMarking;
    const point: number = 40; // PedalMarking's default glyph_point_size, as getPedalMarking() leaves it
    const margin: number = 6; // its default text_margin_right
    const gap: number = marking.CHANGE_GAP ?? 3;
    const depressWidth: number = marking.depressGlyphWidth ? marking.depressGlyphWidth(point) : 20;
    const releaseWidth: number = marking.releaseGlyphWidth ? marking.releaseGlyphWidth(point) : 10;
    const depressShift: number = marking.GLYPHS?.pedal_depress?.x_shift ?? -10;
    const releaseShift: number = marking.GLYPHS?.pedal_release?.x_shift ?? -2;
    const duration: number = source.Duration.RealValue;
    const isSymbol: (pedal: Pedal) => boolean = (pedal: Pedal): boolean => pedal && !pedal.IsLine && pedal.IsSign;
    // borders in VexFlow px relative to the x of the mark's time
    // (placement: marks above and below the staff do not meet)
    const marks: { timestamp: number, left: number, right: number, order: number, placement: PlacementEnum }[] = [];
    for (const multiExpression of source.StaffLinkedExpressions[staffIndex]) {
      const timestamp: number = multiExpression.Timestamp.RealValue;
      const ended: Pedal = multiExpression.PedalEnd;
      if (isSymbol(ended)) {
        // the release calculateSinglePedal() leaves out: sign="no", or retaken by the next Ped. at the same time
        const next: Pedal = ended.ParentEndMultiExpression?.PedalStart;
        const hidden: boolean = ended.ReleaseHidden || next !== undefined && next !== ended && !ended.ChangeEnd;
        if (!hidden) {
          if (timestamp >= duration) {
            marks.push({ left: -margin - releaseWidth, order: 0, right: -margin, timestamp: duration, placement: ended.Placement });
          } else if (ended.ChangeEnd) {
            // the * PedalReleaseSignMarginToPedSign left of the next Ped., which starts CHANGE_GAP right of the time
            const changeRight: number = gap - this.rules.PedalReleaseSignMarginToPedSign * 10;
            marks.push({ left: changeRight - releaseWidth, order: 0, right: changeRight, timestamp, placement: ended.Placement });
          } else {
            marks.push({ left: releaseShift, order: 0, right: releaseShift + releaseWidth, timestamp, placement: ended.Placement });
          }
        }
      }
      const started: Pedal = multiExpression.PedalStart;
      if (isSymbol(started) && timestamp < duration && !started.ReleaseOnly) { // (a release-only pedal has no Ped.)
        const left: number = started.ChangeBegin ? gap : depressShift;
        marks.push({ left, order: 1, right: left + depressWidth, timestamp, placement: started.Placement });
      }
    }
    marks.sort((a, b) => a.timestamp - b.timestamp || a.order - b.order);
    // a mark between the staff's notes is drawn at another staff's note at its time (otherStaffEntryAtTime())
    const placedBy: (timestamp: number) => VexFlowMeasure = (timestamp: number): VexFlowMeasure => {
      const has: (m: GraphicalMeasure) => boolean = (m: GraphicalMeasure): boolean =>
        m.staffEntries.some(se => se.relInMeasureTimestamp.RealValue === timestamp && this.hasVexFlowNote(se));
      if (timestamp >= duration || has(measure)) {
        return measure;
      }
      return column.find(m => m instanceof VexFlowMeasure && m !== measure && m.isVisible() && has(m)) as VexFlowMeasure ?? measure;
    };
    const pairs: ExpressionPair[] = [];
    for (const placement of [PlacementEnum.Below, PlacementEnum.Above]) {
     const side: { timestamp: number, left: number, right: number }[] = marks.filter(mark => mark.placement === placement);
     for (let i: number = 1; i < side.length; i++) {
      const earlier: { timestamp: number, left: number, right: number } = side[i - 1];
      const later: { timestamp: number, left: number, right: number } = side[i];
      if (later.timestamp <= earlier.timestamp) {
        continue;
      }
      const slot: (mark: { timestamp: number, left: number, right: number }) => ExpressionSlot = mark => ({
        below: true, endTimestamp: mark.timestamp, isLabel: true, left: mark.left / unitInPixels, placedBy: placedBy(mark.timestamp),
        right: mark.right / unitInPixels, text: "pedal", timestamp: mark.timestamp,
      });
      pairs.push({ earlier: slot(earlier), later: slot(later), measure, need: margin / unitInPixels });
     }
    }
    return pairs;
  }

  /** The x of timestamp (relative to its measure) between the measure's staff entries,
   *  as getRelativePositionInStaffLineFromTimestamp() interpolates it; after the last staff entry towards endX, the measure's end
   *  (a pair's stop over the measure's last note). */
  private xAtTimestamp(measure: VexFlowMeasure, timestamp: number, endX?: number): number {
    let left: GraphicalStaffEntry = undefined;
    let right: GraphicalStaffEntry = undefined;
    for (const staffEntry of measure.staffEntries) {
      const t: number = staffEntry.relInMeasureTimestamp.RealValue;
      if (t <= timestamp) {
        left = staffEntry;
      }
      if (t >= timestamp) {
        right = staffEntry;
        break;
      }
    }
    if (left && !right && endX !== undefined) {
      // after the last staff entry: towards the measure's end, where the next measure's first note is about (a pair's stop over the last note)
      const lastT: number = left.relInMeasureTimestamp.RealValue;
      const endT: number = measure.parentSourceMeasure?.Duration.RealValue ?? lastT;
      const lastX: number = left.PositionAndShape.RelativePosition.x;
      if (endT <= lastT || endX <= lastX) {
        return lastX;
      }
      return lastX + (endX - lastX) * (Math.min(timestamp, endT) - lastT) / (endT - lastT);
    }
    left = left ?? right;
    right = right ?? left;
    const leftX: number = left.PositionAndShape.RelativePosition.x;
    const rightX: number = right.PositionAndShape.RelativePosition.x;
    const t0: number = left.relInMeasureTimestamp.RealValue;
    const t1: number = right.relInMeasureTimestamp.RealValue;
    if (t1 <= t0) {
      return leftX;
    }
    return leftX + (rightX - leftX) * (timestamp - t0) / (t1 - t0);
  }

  private computeContainerOverflows(lastEntryDict: { [i: number]: any }, measureWidth: number): number[] {
    const overflows: number[] = [];
    for (const key of Object.keys(lastEntryDict)) {
      const i: number = Number(key);
      const entry: any = lastEntryDict[i];
      if (!entry) {
        continue;
      }
      // entry.xPosition is the lyric label's left edge in pre-elongation units.
      // entry.labelWidth is the label width (does not scale with elongation).
      // measureWidth is the elongated bar position.
      const rightEdge: number = entry.xPosition + entry.labelWidth;
      let overflow: number = Math.max(0, rightEdge - measureWidth);
      // If this lyric is a multi-syllable mid-word, the next syllable is connected by a dash.
      // The previous-measure elongation already reserved this.dashSpace for the dash via
      // overlapAllowedIntoNextMeasure -= dashSpace; the next measure's first lyric must clear
      // the dash too, otherwise the dash has no room to render between the two syllables.
      if (entry.needsDashSpaceAtEnd && this.dashSpace !== undefined) {
        overflow += this.dashSpace;
      }
      overflows[i] = overflow;
    }
    return overflows;
  }

  protected createGraphicalTie(tie: Tie, startGse: GraphicalStaffEntry, endGse: GraphicalStaffEntry,
                               startNote: GraphicalNote, endNote: GraphicalNote): GraphicalTie {
    return new GraphicalTie(tie, startNote, endNote);
  }


  protected updateStaffLineBorders(staffLine: StaffLine): void {
    staffLine.SkyBottomLineCalculator.updateStaffLineBorders();
    // Repetition instructions in their default position reserve no skyline space (see placeWordRepetitionInSkyline()),
    //   so that they don't increase the distance between systems. The top border includes them though:
    //   the first system of a page is placed below the title by its top border (VexFlowMusicSystem.calculateBorders()),
    //   and the composer and lyricist above it (calculatePageLabels()), so the composer was drawn over e.g. a "Fine"
    //   at the end of the first system.
    const shape: BoundingBox = staffLine.PositionAndShape;
    for (const box of this.placedWordRepetitionBoxes.get(staffLine) ?? []) {
      shape.BorderTop = Math.min(shape.BorderTop, box.top);
      shape.BorderMarginTop = Math.min(shape.BorderMarginTop, box.top);
    }
  }

  protected graphicalMeasureCreatedCalculations(measure: GraphicalMeasure): void {
    (measure as VexFlowMeasure).rules = this.rules;
    (measure as VexFlowMeasure).graphicalMeasureCreatedCalculations();
  }

  /**
   * Can be used to calculate articulations, stem directions, helper(ledger) lines, and overlapping note x-displacement.
   * Is Excecuted per voice entry of a staff entry.
   * After that layoutStaffEntry is called.
   * @param voiceEntry
   * @param graphicalNotes
   * @param graphicalStaffEntry
   * @param hasPitchedNote
   */
  protected layoutVoiceEntry(voiceEntry: VoiceEntry, graphicalNotes: GraphicalNote[], graphicalStaffEntry: GraphicalStaffEntry,
                             hasPitchedNote: boolean): void {
      for (let i: number = 0; i < graphicalNotes.length; i++) {
        graphicalNotes[i] = this.stafflineNoteCalculator.positionNote(graphicalNotes[i]);
      }
  }

  /**
   * Do all layout calculations that have to be done per staff entry, like dots, ornaments, arpeggios....
   * This method is called after the voice entries are handled by layoutVoiceEntry().
   * @param graphicalStaffEntry
   */
  protected layoutStaffEntry(graphicalStaffEntry: GraphicalStaffEntry): void {
    (graphicalStaffEntry.parentMeasure as VexFlowMeasure).layoutStaffEntry(graphicalStaffEntry);
  }

  /**
   * Is called at the begin of the method for creating the vertically aligned staff measures belonging to one source measure.
   */
  protected initGraphicalMeasuresCreation(): void {
    return;
  }

  /**
   * add here all given articulations to the VexFlowGraphicalStaffEntry and prepare them for rendering.
   * @param articulations
   * @param voiceEntry
   * @param graphicalStaffEntry
   */
  protected layoutArticulationMarks(articulations: Articulation[], voiceEntry: VoiceEntry, graphicalStaffEntry: GraphicalStaffEntry): void {
    // uncomment this when implementing:
    // let vfse: VexFlowStaffEntry = (graphicalStaffEntry as VexFlowStaffEntry);

    return;
  }

  /**
   * Calculate the shape (Bezier curve) for this tie.
   * @param tie
   * @param tieIsAtSystemBreak
   * @param isTab Whether this tie is for a tab note (guitar tabulature)
   */
  protected layoutGraphicalTie(tie: GraphicalTie, tieIsAtSystemBreak: boolean, isTab: boolean): void {
    const startNote: VexFlowGraphicalNote = (tie.StartNote as VexFlowGraphicalNote);
    const endNote: VexFlowGraphicalNote = (tie.EndNote as VexFlowGraphicalNote);

    let vfStartNote: VF.StemmableNote  = undefined;
    let startNoteIndexInTie: number = 0;
    if (startNote && startNote.vfnote && startNote.vfnote.length >= 2) {
      vfStartNote = startNote.vfnote[0];
      startNoteIndexInTie = startNote.vfnote[1];
    }

    let vfEndNote: VF.StemmableNote  = undefined;
    let endNoteIndexInTie: number = 0;
    if (endNote && endNote.vfnote && endNote.vfnote.length >= 2) {
      vfEndNote = endNote.vfnote[0];
      endNoteIndexInTie = endNote.vfnote[1];
    }
    // Standard staves use the layout direction; TAB sustains below use only explicit source placement.
    const tieDirection: PlacementEnum = tie.Tie.getTieDirection(startNote?.sourceNote);

    if (tieIsAtSystemBreak) {
      // split tie into two ties.
      // In a TAB staff, TabTies like in one system (see below), but only the part in the first system gets the label
      //   of a hammer-on or pull-off ("H" or "P"), like in MuseScore: it isn't repeated in the next system.
      //   (notes: any, because the typings of TabTie want both notes, though a TabTie draws a part with one, like a StaveTie)
      // Both pieces keep the side of the whole tie: VexFlow takes an unset direction from the end note's stem
      //   (StaveTie.draw), but the first piece has no end note and took its start note's (Mozart K.191 I m95-96:
      //   the F4 whole note's stem up from its grace slur below, the next one's down - below at the break, above
      //   in a system). Same as osmd-dart.
      let splitTieDirection: PlacementEnum = tieDirection;
      if (splitTieDirection === PlacementEnum.NotYetDefined && vfStartNote && vfEndNote) {
        splitTieDirection = vfEndNote.getStemDirection() === VF.Stem.UP ? PlacementEnum.Below : PlacementEnum.Above;
      }
      if (vfStartNote) { // first_note or last_note must be not null in Vexflow
        const notes: any = {
          first_indices: [startNoteIndexInTie],
          first_note: vfStartNote
        };
        const vfTie1: VF.StaveTie = isTab ? this.createTabTie(notes, tie, tie.Tie.Type) :
          this.createStaveTie(notes, splitTieDirection, tie.Tie.LineType);
        VexFlowConverter.setVexFlowTextFontFamily((vfTie1 as any).font, this.rules); // e.g. "H" for a hammer-on
        const measure1: VexFlowMeasure = (startNote.parentVoiceEntry.parentStaffEntry.parentMeasure as VexFlowMeasure);
        measure1.addStaveTie(vfTie1, tie);
      }

      if (vfEndNote) {
        const notes: any = {
          last_indices: [endNoteIndexInTie],
          last_note: vfEndNote
        };
        const vfTie2: VF.StaveTie = isTab ? this.createTabTie(notes, tie) : this.createStaveTie(notes, splitTieDirection, tie.Tie.LineType);
        const measure2: VexFlowMeasure = (endNote.parentVoiceEntry.parentStaffEntry.parentMeasure as VexFlowMeasure);
        measure2.addStaveTie(vfTie2, tie);
      }
    } else {
      // normal case
      if (vfStartNote || vfEndNote) { // one of these must be not null in Vexflow
        let vfTie: any;
        if (isTab) {
          if (tie.Tie.Type === "S") {
            //calculate direction
            const startTieNote: TabNote = <TabNote> tie.StartNote.sourceNote;
            const endTieNote: TabNote = <TabNote> tie.EndNote.sourceNote;
            let slideDirection: number = 1;
            if (startTieNote.DisplayedFretNumber > endTieNote.DisplayedFretNumber) {
              slideDirection = -1;
            }
            vfTie = new VF.TabSlide(
              {
                first_indices: [startNoteIndexInTie],
                first_note: vfStartNote,
                last_indices: [endNoteIndexInTie],
                last_note: vfEndNote,
              },
              slideDirection
            );
          } else {
            vfTie = this.createTabTie(
              {
                first_indices: [startNoteIndexInTie],
                first_note: vfStartNote,
                last_indices: [endNoteIndexInTie],
                last_note: vfEndNote,
              },
              tie, tie.Tie.Type
            );
          }
          VexFlowConverter.setVexFlowTextFontFamily(vfTie.font, this.rules); // e.g. "H" for a hammer-on

        } else { // not Tab (guitar), normal StaveTie
          vfTie = this.createStaveTie({
            first_indices: [startNoteIndexInTie],
            first_note: vfStartNote,
            last_indices: [endNoteIndexInTie],
            last_note: vfEndNote
          }, tieDirection, tie.Tie.LineType);
          if (!vfEndNote) {
            // a tie to the start of a repeat (no end note) ends before the backward repeat's dots, not on its thick line
            vfTie.render_options.last_x_shift = -14;
          }
        }

        // (a tie without an end note, see MusicSheetCalculator.tieContinuesAfterRepeat(), goes to the end of its note's staff)
        const measure: VexFlowMeasure = ((endNote ?? startNote).parentVoiceEntry.parentStaffEntry.parentMeasure as VexFlowMeasure);
        measure.addStaveTie(vfTie, tie);
      }
    }
  }

  /**
   * Creates a Vexflow tie in a TAB staff. It curves upwards, unless a sustain tie has a direction in the XML.
   * Not the direction of tie.Tie.getTieDirection(): that can be one chosen by the layout for a standard staff.
   * @param notes The notes of the tie (or of the part of a tie across a system break), see VF.TabTie.
   * @param tie The tie.
   * @param label The label, e.g. "H" for a hammer-on.
   * @returns The Vexflow tie.
   */
  private createTabTie(notes: any, tie: GraphicalTie, label?: string): VF.TabTie {
    const vfTie: VF.TabTie = new VF.TabTie(notes, label);
    if (tie.Tie.Type === TieTypes.SIMPLE) {
      this.setVexFlowTieDirection(vfTie, tie.Tie.getTieDirectionFromXml(tie.StartNote?.sourceNote));
    }
    return vfTie;
  }

  /** Sets the direction of a Vexflow tie, if one is given. */
  private setVexFlowTieDirection(vfTie: VF.StaveTie, direction: PlacementEnum): void {
    if (direction === PlacementEnum.Below) {
      (vfTie as any).setDirection(1); // + is down in vexflow
    } else if (direction === PlacementEnum.Above) {
      (vfTie as any).setDirection(-1);
    }
  }

  /**
   * Creates a Vexflow tie in a standard staff, curved in the given direction.
   * @param notes The notes of the tie (or of the part of a tie across a system break), see VF.StaveTie.
   * @param direction The direction, e.g. from the XML. Without one, Vexflow takes it from the stem direction of the notes.
   * @returns The Vexflow tie.
   */
  private createStaveTie(notes: any, direction: PlacementEnum, lineType?: string): VF.StaveTie {
    const vfTie: VF.StaveTie = new VF.StaveTie(notes);
    // a dashed or dotted tie (CurveLineType): one stroked curve, see StaveTie.renderTie() (VexFlowPatch)
    (vfTie as any).render_options.line_type = lineType;
    this.setVexFlowTieDirection(vfTie, direction);
    return vfTie;
  }

  /**
   * Lays out a tie into a note that ends a tie without a start note: from the start of the measure,
   * like the part of a tie continued in the next system (see layoutGraphicalTie()).
   * @param endNote The note the tie ends at.
   */
  protected layoutTieWithoutStartNote(endNote: GraphicalNote): void {
    const vfEndNote: VF.StemmableNote = (endNote as VexFlowGraphicalNote).vfnote?.[0];
    if (!vfEndNote) {
      return;
    }
    const vfTie: VF.StaveTie = this.createStaveTie(
      {
        last_indices: [(endNote as VexFlowGraphicalNote).vfnote[1]],
        last_note: vfEndNote
      },
      endNote.sourceNote.TieStopWithoutStartDirection
    );
    (endNote.parentVoiceEntry.parentStaffEntry.parentMeasure as VexFlowMeasure).vfTies.push(vfTie);
  }

  /**
   * Lays out the open tie of a note that is let ring (see Note.LetRingDirection): a short tie to the right of the note.
   * @param note The note that is let ring.
   */
  protected layoutLetRingTie(note: GraphicalNote): void {
    const vfNote: VF.StemmableNote = (note as VexFlowGraphicalNote).vfnote?.[0];
    if (!vfNote) {
      return;
    }
    const vfTie: VF.StaveTie = this.createStaveTie(
      {
        first_indices: [(note as VexFlowGraphicalNote).vfnote[1]],
        first_note: vfNote
      },
      note.sourceNote.LetRingDirection
    );
    (vfTie as any).render_options.open_length = this.rules.LetRingTieLength * unitInPixels; // VexFlowPatch: stavetie.js
    (note.parentVoiceEntry.parentStaffEntry.parentMeasure as VexFlowMeasure).vfTies.push(vfTie);
  }

  /** Between the barline joining the staves of a part and a dynamic after it, in units. */
  private static readonly dynamicAfterBarlineRoom: number = 0.3;

  protected calculateDynamicExpressionsForMultiExpression(multiExpression: MultiExpression, measureIndex: number, staffIndex: number): void {
    if (measureIndex < this.rules.MinMeasureToDrawIndex || measureIndex > this.rules.MaxMeasureToDrawIndex) {
      return;
      // we do already use the min/max in MusicSheetCalculator.calculateDynamicsExpressions,
      // but this may be necessary for StaffLinkedExpressions, not tested.
    }
    if (multiExpression.OtherSideDynamic) {
      const otherSide: MultiExpression = new MultiExpression(multiExpression.SourceMeasureParent, multiExpression.Timestamp);
      otherSide.InstantaneousDynamic = multiExpression.OtherSideDynamic;
      this.calculateDynamicExpressionsForMultiExpression(otherSide, measureIndex, staffIndex);
    }
    // calculate absolute Timestamp
    const absoluteTimestamp: Fraction = multiExpression.AbsoluteTimestamp;
    const measures: GraphicalMeasure[] = this.graphicalMusicSheet.MeasureList[measureIndex];
    const staffLine: StaffLine = measures[staffIndex].ParentStaffLine;
    const startMeasure: GraphicalMeasure = measures[staffIndex];

    // start position in staffline:
    // const useStaffEntryBorderLeft: boolean = multiExpression.StartingContinuousDynamic?.DynamicType === ContDynamicEnum.diminuendo;
    const continuousDynamic: ContinuousDynamicExpression = multiExpression.StartingContinuousDynamic;
    const useStaffEntryBorderLeft: boolean = continuousDynamic !== undefined && !continuousDynamic.IsStartOfSoftAccent;
    const dynamicStartPosition: PointF2D = this.getRelativePositionInStaffLineFromTimestamp(
      absoluteTimestamp,
      staffIndex,
      staffLine,
      staffLine?.isPartOfMultiStaffInstrument(),
      undefined,
      useStaffEntryBorderLeft
      );
    if (dynamicStartPosition.x <= 0) {
      dynamicStartPosition.x = startMeasure.beginInstructionsWidth + this.rules.RhythmRightMargin;
    }
    // On a staff with only a whole-measure rest the time is taken from the other staves of the system (onlyWholeMeasureRest()):
    //   the rest is drawn in the middle of the measure (Enescu, Concertstück, Piano m109: the crescendo and the p at the start of the
    //   measure began at the right hand's whole rest, after the left hand's first note); so on a staff with no entry in the
    //   measure or only a rest as long as the measure at the time (takesTimeFromSystem(), 2026-10-27). Same as osmd-dart.
    if (this.takesTimeFromSystem(startMeasure, multiExpression.Timestamp)) {
      dynamicStartPosition.x = this.systemTimeX(startMeasure, multiExpression.Timestamp,
        startMeasure.PositionAndShape.RelativePosition.x + startMeasure.PositionAndShape.BorderRight);
    }

    let graceEndX: number;
    if (multiExpression.InstantaneousDynamic) {
      const graphicalInstantaneousDynamic: VexFlowInstantaneousDynamicExpression = new VexFlowInstantaneousDynamicExpression(
        multiExpression.InstantaneousDynamic,
        staffLine,
        startMeasure);
      graphicalInstantaneousDynamic.InsideWedge = this.dynamicsWithinWedges.has(multiExpression);
      // A dynamic a wedge starts from is centred at its note's left border (useStaffEntryBorderLeft); at the first note of a
      //   measure that is not the first of the line, it is kept inside its measure (Sibelius Op.47 III piano m263 "mp" with a
      //   crescendo from it reached over the barline into m262; the wedge starts after it, see dynamicExpressionMap). Same as
      //   osmd-dart.
      let dynamicPosition: PointF2D = dynamicStartPosition;
      // At a shared barline time, keep two different marks on their written sides
      // (Saint-Saëns, violin mm.331–332). Only adjust ink, never playback time.
      const mark: InstantaneousDynamicExpression = multiExpression.InstantaneousDynamic;
      const atMeasureEnd: boolean = multiExpression.Timestamp.Equals(multiExpression.SourceMeasureParent.Duration);
      // At the end of the last measure of the line the time is that of the next system's first note: its x is one in that
      //   system, and the dynamic was drawn at the start of this line, under another dynamic there. Same as osmd-dart.
      const atLineEnd: boolean = atMeasureEnd && staffLine?.Measures[staffLine.Measures.length - 1] === startMeasure;
      if (atLineEnd || !continuousDynamic && atMeasureEnd &&
          this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures[measureIndex + 1]?.StaffLinkedExpressions[staffIndex]?.some(next =>
            next.Timestamp.RealValue === 0 && next.InstantaneousDynamic && next.InstantaneousDynamic.Placement === mark.Placement &&
            next.InstantaneousDynamic.DynamicExpression !== mark.DynamicExpression)) {
        const barX: number = startMeasure.PositionAndShape.RelativePosition.x + startMeasure.PositionAndShape.BorderRight;
        const endX: number = barX - graphicalInstantaneousDynamic.PositionAndShape.BorderMarginRight - this.rules.RhythmRightMargin;
        dynamicPosition = new PointF2D(atLineEnd ? endX : Math.min(dynamicStartPosition.x, endX), dynamicStartPosition.y);
      }
      // A single-note crescendo coinciding with fz can belong to the
      // preceding grace group (Lehár, Vilia). Keep playback at the written time.
      const graceCrescendo: boolean = !continuousDynamic?.GraceNotesBeforeStart &&
          continuousDynamic?.GraceNotesBeforeStop > 0 && mark.DynamicExpression === "f";
      if (useStaffEntryBorderLeft && (mark.DynamicExpression === "fz" || graceCrescendo) &&
          continuousDynamic.DynamicType === ContDynamicEnum.crescendo && continuousDynamic.Placement === mark.Placement &&
          (graceCrescendo || continuousDynamic.EndMultiExpression?.AbsoluteTimestamp.Equals(absoluteTimestamp))) {
        const grace: GraphicalStaffEntry = startMeasure.staffEntries.find(se =>
          se.getAbsoluteTimestamp().Equals(absoluteTimestamp) &&
          se.graphicalVoiceEntries.some(gve => gve.parentVoiceEntry.IsGrace && !gve.parentVoiceEntry.GraceAfterMainNote));
        // The model stores the wedge separately, so the order of directions
        // at this beat is unavailable. Only consider a single-note swell.
        if (grace && (graceCrescendo || continuousDynamic.StopTimestamp?.gt(multiExpression.Timestamp))) {
          const mainX: number = startMeasure.PositionAndShape.RelativePosition.x + grace.PositionAndShape.RelativePosition.x;
          const left: number = mainX + graphicalInstantaneousDynamic.PositionAndShape.BorderMarginLeft;
          const minEnd: number = dynamicStartPosition.x + this.rules.WedgeMinLength;
          if (minEnd <= left - this.rules.WedgeHorizontalMargin / 2) {
            dynamicPosition = new PointF2D(mainX, dynamicStartPosition.y);
            graceEndX = Math.max(minEnd, left - this.rules.WedgeHorizontalMargin);
          }
        }
      }
      if (useStaffEntryBorderLeft && staffLine.Measures.length > 0 && staffLine.Measures[0] !== startMeasure) {
        const minX: number = startMeasure.PositionAndShape.RelativePosition.x -
          graphicalInstantaneousDynamic.PositionAndShape.BorderMarginLeft;
        if (dynamicPosition.x < minX) {
          dynamicPosition = new PointF2D(minX, dynamicStartPosition.y);
        }
      }
      // Between the staves of a part, a dynamic on the first note of a measure goes right of the barline before it, which joins
      //   the staves: a wide one centred on the note reached it (Popper, Elfentanz Op.39, piano m85, m215 "ppp"). As osmd-dart.
      const staves: Staff[] = staffLine.ParentStaff.ParentInstrument.Staves;
      const outerStaff: Staff = mark.Placement === PlacementEnum.Below ? staves[staves.length - 1] : staves[0];
      if (staves.length > 1 && staffLine.ParentStaff !== outerStaff && staffLine.Measures.length > 0 && staffLine.Measures[0] !== startMeasure) {
        const minX: number = startMeasure.PositionAndShape.RelativePosition.x + VexFlowMusicSheetCalculator.dynamicAfterBarlineRoom -
          graphicalInstantaneousDynamic.PositionAndShape.BorderLeft;
        if (dynamicPosition.x < minX) {
          dynamicPosition = new PointF2D(minX, dynamicPosition.y);
        }
      }
      // A dynamic between the staves at the stem of a tremolo between them crossing its row goes before the stem, in the room
      //   the measure made for it (VexFlowMeasure.reserveFirstNoteRoom()): centred on its note it lay on the stem, and moved off
      //   it sideways (CrossStaffExpressionClearance) it could go after it, onto the wedge from it (81sabo Sibelius, Violin
      //   Concerto III piano m261-264; the print has the dynamics before the stems). Same as osmd-dart.
      const tremoloStemX: number = VexFlowMeasure.crossStaffTremoloStemXAt(staffLine, multiExpression.SourceMeasureParent,
        multiExpression.Timestamp, multiExpression.InstantaneousDynamic.Placement === PlacementEnum.Below, this.rules);
      if (tremoloStemX !== undefined) {
        const box: BoundingBox = graphicalInstantaneousDynamic.Label.PositionAndShape;
        const glyphs: ClearanceBox = CrossStaffExpressionClearance.dynamicBox(
          new ClearanceBox(dynamicPosition.x + box.BorderLeft, 0, dynamicPosition.x + box.BorderRight, 1),
          multiExpression.InstantaneousDynamic.DynamicExpression);
        const over: number = glyphs.right - (tremoloStemX - VexFlowMeasure.CrossStaffTremoloDynamicRightRoom);
        if (over > 0) {
          dynamicPosition = new PointF2D(dynamicPosition.x - over, dynamicPosition.y);
        }
      }
      // A dynamic between the staves at an arpeggio through both starts right of its wavy line, see crossStaffArpeggioXAt()
      const arpeggioX: number = VexFlowMeasure.crossStaffArpeggioXAt(staffLine, multiExpression.SourceMeasureParent,
        multiExpression.Timestamp, multiExpression.InstantaneousDynamic.Placement === PlacementEnum.Below, this.rules);
      if (arpeggioX !== undefined) {
        const box: BoundingBox = graphicalInstantaneousDynamic.Label.PositionAndShape;
        const glyphs: ClearanceBox = CrossStaffExpressionClearance.dynamicBox(
          new ClearanceBox(dynamicPosition.x + box.BorderLeft, 0, dynamicPosition.x + box.BorderRight, 1),
          multiExpression.InstantaneousDynamic.DynamicExpression);
        const under: number = arpeggioX + VexFlowMeasure.CrossStaffArpeggioDynamicRoom - glyphs.left;
        if (under > 0 && glyphs.right > arpeggioX - VexFlowMeasure.CrossStaffArpeggioDynamicRoom) {
          dynamicPosition = new PointF2D(dynamicPosition.x + under, dynamicPosition.y);
        }
      }
      // compare with multiExpression.InstantaneousDynamic.InMeasureTimestamp or add a relative timestamp? if we ever need a separate timestamp
      this.calculateGraphicalInstantaneousDynamicExpression(graphicalInstantaneousDynamic, dynamicPosition, absoluteTimestamp);
      this.dynamicExpressionMap.set(absoluteTimestamp.RealValue, graphicalInstantaneousDynamic.PositionAndShape);
    }
    if (continuousDynamic) {
      const graphicalContinuousDynamic: VexFlowContinuousDynamicExpression = new VexFlowContinuousDynamicExpression(
        continuousDynamic,
        staffLine,
        startMeasure.parentSourceMeasure);
      graphicalContinuousDynamic.StartMeasure = startMeasure;
      graphicalContinuousDynamic.IsSoftAccent = multiExpression.StartingContinuousDynamic.IsStartOfSoftAccent;
      //graphicalContinuousDynamic.StartIsEnd = multiExpression.StartingContinuousDynamic.EndMultiExpression === multiExpression;

      if (!graphicalContinuousDynamic.IsVerbal && continuousDynamic.EndMultiExpression) {
        try {
        // (after a dynamic at its start it begins right of that)
        const graceStartX: number = this.graceNoteX(startMeasure, multiExpression, continuousDynamic.GraceNotesBeforeStart, false);
        graceEndX = this.graceNoteX(startMeasure, multiExpression, continuousDynamic.GraceNotesBeforeStop - 1, true) ?? graceEndX;
        const wedgeStart: PointF2D = graceStartX !== undefined ? new PointF2D(graceStartX, dynamicStartPosition.y) :
          graphicalContinuousDynamic.IsSoftAccent || multiExpression.InstantaneousDynamic ? dynamicStartPosition :
          this.wedgeStartPosition(continuousDynamic, multiExpression, startMeasure, staffIndex, dynamicStartPosition);
        this.calculateGraphicalContinuousDynamic(graphicalContinuousDynamic, wedgeStart, graceEndX);
        graphicalContinuousDynamic.updateSkyBottomLine();
        } catch (e) {
          // a wedge whose calculation fails isn't drawn, instead of failing the whole render
          //   (see calculateGraphicalContinuousDynamic(), also in MusicSheetCalculator)
        }
      } else if (graphicalContinuousDynamic.IsVerbal) {
        const wordX = dynamicStartPosition.x + (continuousDynamic.wordRelativeX ?? 0) / 10;
        this.calculateGraphicalVerbalContinuousDynamic(graphicalContinuousDynamic,
            new PointF2D(wordX, dynamicStartPosition.y));
      } else {
        log.warn("This continuous dynamic is not covered. measure" + multiExpression.SourceMeasureParent.MeasureNumber);
      }
    }
  }

  /** The parts of the chords on several staves (CrossStaffChord) in a measure column that have other voices at their time in their
   *  staff and those that are alone there; only chords with both. */
  private crossStaffChordsOf(measures: GraphicalMeasure[]): { moved: VexFlowVoiceEntry[], alone: VexFlowVoiceEntry[] }[] {
    const chords: Map<VoiceEntry, { moved: VexFlowVoiceEntry[], alone: VexFlowVoiceEntry[] }> = new Map();
    for (const measure of measures) {
      for (const entry of measure.staffEntries) {
        const voices: GraphicalVoiceEntry[] = entry.graphicalVoiceEntries.filter(gve => !gve.parentVoiceEntry.IsGrace);
        for (const gve of voices as VexFlowVoiceEntry[]) {
          const parts: VoiceEntry[] = CrossStaffChord.partsOf(gve.parentVoiceEntry);
          if (parts.length === 0 || !(gve.vfStaveNote as any)?.getXShift) {
            continue;
          }
          const chord: { moved: VexFlowVoiceEntry[], alone: VexFlowVoiceEntry[] } = chords.get(parts[0]) ?? { moved: [], alone: [] };
          (voices.length > 1 ? chord.moved : chord.alone).push(gve);
          chords.set(parts[0], chord);
        }
      }
    }
    return [...chords.values()].filter(chord => chord.moved.length > 0 && chord.alone.length > 0);
  }

  /** The left (right) edge of the head of the grace note with the given index at the time of start, relative to the staff line, for a
   *  wedge from (to) it (ContinuousDynamicExpression.GraceNotesBeforeStart); undefined without it. Same as osmd-dart. */
  private graceNoteX(measure: GraphicalMeasure, start: MultiExpression, index: number, right: boolean): number {
    const entry: GraphicalStaffEntry = index >= 0 ? measure.staffEntries.find(se => se.relInMeasureTimestamp.Equals(start.Timestamp)) : undefined;
    const graces: GraphicalVoiceEntry[] = entry?.graphicalVoiceEntries.filter(gve => gve.parentVoiceEntry.IsGrace) ?? [];
    const grace: GraphicalVoiceEntry = graces[index];
    if (!grace) {
      // (written after the grace notes: from the main note)
      const main: boolean = !right && graces.length > 0 && !graces.some(gve => gve.parentVoiceEntry.GraceAfterMainNote);
      return main ? measure.PositionAndShape.RelativePosition.x + entry.PositionAndShape.RelativePosition.x - 0.5 : undefined;
    }
    return measure.PositionAndShape.RelativePosition.x + entry.PositionAndShape.RelativePosition.x +
      grace.PositionAndShape.RelativePosition.x + (right ? 0.5 : -0.5);
  }

  /**
   * Where a wedge without a dynamic at its start begins, position being the x of its time from the notes of its own staff:
   * - at a time where only another staff of the instrument has a note, at that note, not in proportion between the notes of its own
   *   (Joachim, Hebräische Melodien Op.9 III, piano m39: the crescendo from the left hand's note under the right hand's half note
   *   began left of it). Not the second of a pair "<>", which starts where the first one ends.
   * - right of the wavy line of an arpeggio through both staves, as a dynamic (VexFlowMeasure.crossStaffArpeggioXAt(); Op.9 II,
   *   piano m17).
   * Same as osmd-dart.
   */
  private wedgeStartPosition(wedge: ContinuousDynamicExpression, start: MultiExpression, measure: GraphicalMeasure,
                             staffIndex: number, position: PointF2D): PointF2D {
    const staffLine: StaffLine = measure.ParentStaffLine;
    let x: number = position.x;
    const startsAt: (se: GraphicalStaffEntry) => boolean = se =>
      se.relInMeasureTimestamp.Equals(start.Timestamp) && se.graphicalVoiceEntries.length > 0;
    if (!measure.staffEntries.some(startsAt) && !this.wedgeStoppingAtStart(wedge, staffIndex)) {
      for (const line of staffLine.ParentMusicSystem?.StaffLines ?? []) {
        if (line === staffLine || line.ParentStaff.ParentInstrument !== staffLine.ParentStaff.ParentInstrument) {
          continue;
        }
        const other: GraphicalMeasure = line.Measures.find(m => m?.parentSourceMeasure === measure.parentSourceMeasure);
        const entry: GraphicalStaffEntry = other?.staffEntries.find(se => startsAt(se) &&
          se.graphicalVoiceEntries.some(gve => !gve.parentVoiceEntry.IsGrace &&
            gve.notes.some(note => !note.sourceNote.isRest() && note.sourceNote.PrintObject)));
        if (entry) {
          x = other.PositionAndShape.RelativePosition.x + entry.PositionAndShape.RelativePosition.x + entry.ExpressionBorderLeft;
          break;
        }
      }
    }
    const arpeggioX: number = VexFlowMeasure.crossStaffArpeggioXAt(staffLine, start.SourceMeasureParent, start.Timestamp,
      wedge.Placement === PlacementEnum.Below, this.rules);
    if (arpeggioX !== undefined) {
      // the tip of the wedge touches the wavy line at the distance of a letter
      x = Math.max(x, arpeggioX + VexFlowMeasure.CrossStaffArpeggioDynamicRoom + 0.3);
    }
    return new PointF2D(x, position.y);
  }

  /**
   * Calculates a wedge that starts before the drawing range (EngravingRules.MinMeasureToDrawIndex, e.g. drawFromMeasureNumber) and
   * ends in it or after it: from the start of the first measure drawn on, like after a system break (see
   * MusicSheetCalculator.calculateGraphicalContinuousDynamic()). The dynamic at its start isn't drawn.
   * @param wedge the wedge (not a verbal one like "cresc.")
   * @param firstMeasureIndex the index of the first measure drawn
   * @param staffIndex the index of the wedge's staff
   */
  protected calculateWedgeStartingBeforeDrawingRange(wedge: ContinuousDynamicExpression, firstMeasureIndex: number, staffIndex: number): void {
    const startMeasure: GraphicalMeasure = this.graphicalMusicSheet.MeasureList[firstMeasureIndex][staffIndex];
    const staffLine: StaffLine = startMeasure.ParentStaffLine;
    if (!staffLine) {
      return;
    }
    const graphicalContinuousDynamic: VexFlowContinuousDynamicExpression = new VexFlowContinuousDynamicExpression(
      wedge,
      staffLine,
      startMeasure.parentSourceMeasure);
    graphicalContinuousDynamic.StartMeasure = startMeasure;
    graphicalContinuousDynamic.IsSoftAccent = wedge.IsStartOfSoftAccent;
    try {
      // (the start position isn't used: a cut-off start begins where the part of a wedge after a system break does)
      this.calculateGraphicalContinuousDynamic(graphicalContinuousDynamic, new PointF2D(0, 0));
      graphicalContinuousDynamic.updateSkyBottomLine();
    } catch (e) {
      // a wedge whose calculation fails isn't drawn, instead of failing the whole render, see calculateDynamicExpressionsForMultiExpression()
    }
  }

  protected createMetronomeMark(metronomeExpression: InstantaneousTempoExpression): void {
    // Draw the mark on the first visible staff of its measure, where all tempo markings go
    //   (MusicSheetCalculator.calculateTempoExpressionsForMultiTempoExpression). The expression's StaffNumber is the
    //   staff within its part, not an index into the measure list: used as one, it put every part's mark on the
    //   first staff of the score, and lost the mark when that staff was hidden.
    const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
    const absoluteTimestamp: Fraction = metronomeExpression.ParentMultiTempoExpression.AbsoluteTimestamp;
    let measureIndex: number = metronomeExpression.ParentMultiTempoExpression.SourceMeasureParent.measureListIndex;
    while (measureIndex + 1 < sourceMeasures.length && absoluteTimestamp.gte(sourceMeasures[measureIndex + 1].AbsoluteTimestamp)) {
      measureIndex++;
    }
    while (measureIndex > 0 && absoluteTimestamp.lt(sourceMeasures[measureIndex].AbsoluteTimestamp)) {
      measureIndex--;
    }
    if (measureIndex < this.rules.MinMeasureToDrawIndex || measureIndex > this.rules.MaxMeasureToDrawIndex) {
      return;
    }
    // (or on its own part, when parts give different tempos at that time, see tempoStaffIndexOfMetronomeMark())
    const column: GraphicalMeasure[] = this.graphicalMusicSheet.MeasureList[measureIndex] ?? [];
    const ownIndex: number = measureIndex === metronomeExpression.ParentMultiTempoExpression.SourceMeasureParent.measureListIndex ?
      this.tempoStaffIndexOfMetronomeMark(metronomeExpression) : undefined;
    const ownMeasure: GraphicalMeasure = ownIndex !== undefined ? column[ownIndex] : undefined;
    const vfMeasure: VexFlowMeasure = (ownMeasure?.ParentStaffLine && ownMeasure.isVisible() ? ownMeasure :
      column.find((measure: GraphicalMeasure) => measure?.ParentStaffLine && measure.isVisible())) as VexFlowMeasure;
    if (!vfMeasure) {
      return;
    }
    // (over the first staff only: on a lower one its opening parenthesis lay on the line at the start of the system, Saint-Saëns,
    //   Introduction et Rondo capriccioso, piano m1 "(♩ = 52)". Same as osmd-dart.)
    const firstMetronomeMark: boolean = measureIndex === 0 && vfMeasure ===
      column.find((measure: GraphicalMeasure) => measure?.ParentStaffLine && measure.isVisible());
    // A measure can have marks at different times. The same mark at the same time, typically repeated in another
    //   part, is drawn once, following the tempo-text deduplication rule above.
    const timestamp: Fraction = Fraction.minus(absoluteTimestamp, sourceMeasures[measureIndex].AbsoluteTimestamp);
    if (this.metronomePlacements.some((placement: IMetronomePlacement): boolean => placement.measure === vfMeasure &&
      placement.expression.ParentMultiTempoExpression.AbsoluteTimestamp.Equals(absoluteTimestamp) &&
      this.isSameMetronomeMark(placement.expression, metronomeExpression))) {
      return;
    }
    const vfStave: VF.Stave = vfMeasure.getVFStave();

    let yShift: number = this.rules.MetronomeMarkYShift;
    // A mark placed below the staff (placement="below" on its direction) goes under the notation of its staff
    //   instead of above the system.
    const below: boolean = metronomeExpression.metronomeBelow;
    let hasExpressionsAboveStaffline: boolean = false;
    for (const expression of below ? [] : metronomeExpression.parentMeasure.TempoExpressions) {
      const isMetronomeExpression: boolean = expression.InstantaneousTempo?.TempoType === TempoType.metronomeMark;
      // Only tempo text at the time of the mark lies under it, so text elsewhere in the measure does not raise it.
      // (where the text is drawn in this layout, see drawnPlacementOfTempoExpression())
      //   A tempo given only by <sound tempo> has no text.
      if (expression.EntriesList.length > 0 && this.drawnPlacementOfTempoExpression(expression) === PlacementEnum.Above &&
          !isMetronomeExpression && expression.AbsoluteTimestamp.Equals(absoluteTimestamp)) {
        hasExpressionsAboveStaffline = true;
        break;
      }
    }
    if (hasExpressionsAboveStaffline) {
      yShift -= 1.4;
    }
    const skyline: number[] = vfMeasure.ParentStaffLine.SkyLine;

    this.setTempoOfStave(vfStave, metronomeExpression, yShift * unitInPixels);

    const index: number = vfStave.getModifiers().length - 1;
    const mark: VF.StaveTempo = vfStave.getModifiers()[index] as VF.StaveTempo;
    VexFlowConverter.setVexFlowTextFontFamily((mark as any).font, this.rules);
    let xShift: number = firstMetronomeMark ? this.rules.MetronomeMarkXShift * unitInPixels : 0;
    if (timestamp.RealValue > 0) {
      // Within the measure, place the mark at its time, like other expressions.
      const staffLine: StaffLine = vfMeasure.ParentStaffLine;
      const position: PointF2D = this.getRelativePositionInStaffLineFromTimestamp(
        metronomeExpression.ParentMultiTempoExpression.AbsoluteTimestamp,
        this.graphicalMusicSheet.MeasureList[measureIndex].indexOf(vfMeasure),
        staffLine,
        staffLine.isPartOfMultiStaffInstrument()
      );
      // StaveTempo.draw adds the beginning modifiers' width to every tempo mark.
      xShift = (position.x - vfMeasure.PositionAndShape.RelativePosition.x) * unitInPixels - vfStave.getModifierXShift(index);
    }
    mark.setShiftX(xShift);
    // Measure first, so that the existing reservation below is not treated as notation under this mark.
    this.prepareMetronomePlacement(vfMeasure, metronomeExpression, mark, index, xShift, yShift);
    vfMeasure.hasMetronomeMark = true;
    if (skyline && timestamp.RealValue <= 0 && !below && !this.hasTempoRow(metronomeExpression)) {
      // Retain the established space above a mark at the beginning of a measure.
      skyline[0] = Math.min(skyline[0], -4.5 + yShift);
    }
  }

  /** Measures the drawn mark and its clearance from the notation, before tempo text takes its space. */
  private prepareMetronomePlacement(measure: VexFlowMeasure, expression: InstantaneousTempoExpression, mark: VF.StaveTempo,
                                    index: number, xShift: number, yShift: number): void {
    const stave: VF.Stave = measure.getVFStave();
    const staffLine: StaffLine = measure.ParentStaffLine;
    const staffLineWidth: number = staffLine.PositionAndShape.Size.width;
    // Draw into a geometric context one staffline wider on each side, so that no part of the mark is clipped.
    const margin: number = staffLineWidth * unitInPixels;
    const context: GeometricSkyBottomLineContext =
      new GeometricSkyBottomLineContext(3 * margin, 300, this.rules.GeometricSkyBottomLineCaches);
    context.translate(margin + measure.PositionAndShape.RelativePosition.x * unitInPixels - stave.getX(), -stave.getYForLine(0));
    const previousContext: Vex.IRenderContext = stave.getContext();
    try {
      stave.setContext(context as any);
      mark.draw(stave, stave.getModifierXShift(index));
    } finally {
      stave.setContext(previousContext);
    }
    const columnTops: number[] = [];
    const columnBottoms: number[] = [];
    context.copyExtentsInto(columnTops, columnBottoms);
    const bounds: IMetronomeBounds = {left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity};
    columnTops.forEach((top: number, column: number): void => {
      bounds.left = Math.min(bounds.left, column - margin);
      bounds.right = Math.max(bounds.right, column + 1 - margin);
      bounds.top = Math.min(bounds.top, top);
      bounds.bottom = Math.max(bounds.bottom, columnBottoms[column]);
    });
    if (bounds.left > bounds.right) {
      return;
    }
    const atMeasureStart: boolean = expression.ParentMultiTempoExpression.AbsoluteTimestamp.lte(measure.parentSourceMeasure.AbsoluteTimestamp);
    if (!atMeasureStart) {
      // Keep a mark placed within the measure inside its staffline, like calculateLabel() does for text.
      let horizontalOffset: number = 0;
      if (bounds.right / unitInPixels > staffLineWidth) {
        horizontalOffset = staffLineWidth - this.rules.MeasureRightMargin - bounds.right / unitInPixels;
      }
      const left: number = bounds.left / unitInPixels + horizontalOffset;
      if (left < staffLine.PositionAndShape.BorderMarginLeft) {
        horizontalOffset += staffLine.PositionAndShape.BorderMarginLeft - left + this.rules.LabelXOffsetForStafflineLeftOverflowCheck;
      }
      mark.setShiftX(xShift + horizontalOffset * unitInPixels);
      bounds.left += horizontalOffset * unitInPixels;
      bounds.right += horizontalOffset * unitInPixels;
    }
    const below: boolean = expression.metronomeBelow;
    let offset: number;
    if (below) {
      // Under the bottom line of its range (at least the staff's bottom line), TempoYSpacing clear of it.
      const bottomLineMax: number = Math.max(4, staffLine.SkyBottomLineCalculator.getBottomLineMaxInRange(
        bounds.left / unitInPixels, bounds.right / unitInPixels));
      offset = bottomLineMax + this.rules.TempoYSpacing - bounds.top / unitInPixels;
    } else {
      // Keep the existing position unless the drawing intersects the notation; then keep TempoYSpacing from it.
      const clearance: number = staffLine.SkyBottomLineCalculator.getSkyLineMinInRange(
        bounds.left / unitInPixels, bounds.right / unitInPixels) - bounds.bottom / unitInPixels;
      offset = clearance < 0 ? clearance - this.rules.TempoYSpacing : 0;
    }
    bounds.top += offset * unitInPixels;
    bounds.bottom += offset * unitInPixels;
    this.metronomePlacements.push({measure, expression, mark, bounds, yShift: (yShift + offset) * unitInPixels,
      existingPosition: atMeasureStart && offset === 0 && !below, below});
  }

  protected metronomeMarkInk(mark: InstantaneousTempoExpression, staffLine: StaffLine, measure: GraphicalMeasure):
    IMetronomeBounds & {baseline: number} | undefined {
    const placement: IMetronomePlacement = this.metronomePlacements.find(p => p.expression === mark);
    if (!placement || placement.measure !== measure || measure.ParentStaffLine !== staffLine) {
      return undefined;
    }
    const {left, right, top, bottom} = placement.bounds;
    const stave: VF.Stave = placement.measure.getVFStave();
    return {left: left / unitInPixels, right: right / unitInPixels, top: top / unitInPixels, bottom: bottom / unitInPixels,
      baseline: (stave.getYForTopText(1) - stave.getYForLine(0) + placement.yShift) / unitInPixels};
  }

  protected moveMetronomeMark(mark: InstantaneousTempoExpression, left: number, baseline: number): void {
    const placement: IMetronomePlacement = this.metronomePlacements.find(p => p.expression === mark);
    const stave: VF.Stave = placement.measure.getVFStave();
    const bounds: IMetronomeBounds = placement.bounds;
    const xOffset: number = left * unitInPixels - bounds.left;
    const yShift: number = baseline * unitInPixels - (stave.getYForTopText(1) - stave.getYForLine(0));
    const yOffset: number = yShift - placement.yShift;
    placement.mark.setShiftX((placement.mark as any).shift_x + xOffset);
    placement.mark.setShiftY(yShift);
    placement.yShift = yShift;
    bounds.left += xOffset;
    bounds.right += xOffset;
    bounds.top += yOffset;
    bounds.bottom += yOffset;
    placement.existingPosition = false;
    placement.inRow = true;
  }

  protected metronomeMarkWidth(metronomeExpression: InstantaneousTempoExpression): number {
    const stave: VF.Stave = new VF.Stave(0, 0, 1000);
    this.setTempoOfStave(stave, metronomeExpression, 0);
    const mark: VF.StaveTempo = stave.getModifiers()[stave.getModifiers().length - 1] as VF.StaveTempo;
    VexFlowConverter.setVexFlowTextFontFamily((mark as any).font, this.rules);
    const context: GeometricSkyBottomLineContext = new GeometricSkyBottomLineContext(1200, 300, this.rules.GeometricSkyBottomLineCaches);
    context.translate(100, 100);
    stave.setContext(context as any);
    mark.draw(stave, 0);
    const tops: number[] = [];
    context.copyExtentsInto(tops, []);
    let left: number = Infinity;
    let right: number = -Infinity;
    tops.forEach((_top: number, column: number): void => {
      left = Math.min(left, column);
      right = Math.max(right, column + 1);
    });
    // (drawn between two pixels, the mark covers one more of the columns that metronomeMarkInk() measures)
    return left < right ? (right - left + 1) / unitInPixels : 0;
  }

  /** Adds a metronome mark to a stave: a note equation, or note = BPM, followed by further marks at the same time on the
   *  same line. */
  private setTempoOfStave(vfStave: VF.Stave, metronomeExpression: InstantaneousTempoExpression, yShift: number): void {
    if (metronomeExpression.metronomeNoteGroupLeft && metronomeExpression.metronomeNoteGroupRight) {
      // Complex metronome mark (note equation, e.g. swing notation)
      const noteEquation: any = this.buildNoteEquationForVexFlow(
        metronomeExpression.metronomeNoteGroupLeft,
        metronomeExpression.metronomeNoteGroupRight
      );
      (vfStave as any).setTempo({ noteEquation }, yShift);
      return;
    }
    const tempo: any = VexFlowMusicSheetCalculator.staveTempoOfMetronomeMark(metronomeExpression);
    tempo.parenthesis = metronomeExpression.metronomeParentheses;
    tempo.following = metronomeExpression.followingMetronomeMarks.map(
      following => VexFlowMusicSheetCalculator.staveTempoOfMetronomeMark(following));
    vfStave.setTempo(tempo, yShift);
  }

  protected metronomeMarkBoxes(staffLine: StaffLine): IMetronomeBounds[] {
    return this.metronomePlacements
      .filter((placement: IMetronomePlacement): boolean => !placement.below && placement.measure.ParentStaffLine === staffLine)
      .map((placement: IMetronomePlacement): IMetronomeBounds => ({
        left: placement.bounds.left / unitInPixels,
        right: placement.bounds.right / unitInPixels,
        top: placement.bounds.top / unitInPixels,
        bottom: placement.bounds.bottom / unitInPixels
      }));
  }

  protected layoutMetronomeMarks(): void {
    const occupiedByStaffLine: Map<StaffLine, IMetronomeBounds[]> = new Map<StaffLine, IMetronomeBounds[]>();
    const padding: number = this.rules.TempoYSpacing * unitInPixels;
    for (const placement of this.metronomePlacements) {
      if (placement.inRow) {
        continue; // placed with its words
      }
      const staffLine: StaffLine = placement.measure.ParentStaffLine;
      if (placement.below) {
        // Below the staff: no tempo text to stack with. Reserve the mark's bottom in the bottom line over its extent,
        //   so that what is placed below later keeps clear of it.
        placement.mark.setShiftY(placement.yShift);
        staffLine.SkyBottomLineCalculator.updateBottomLineInRange(
          placement.bounds.left / unitInPixels, placement.bounds.right / unitInPixels, placement.bounds.bottom / unitInPixels);
        continue;
      }
      let occupied: IMetronomeBounds[] = occupiedByStaffLine.get(staffLine);
      if (!occupied) {
        occupied = [];
        for (const expression of staffLine.AbstractExpressions) {
          if (!(expression instanceof GraphicalInstantaneousTempoExpression) || !expression.GraphicalLabel.Label.text) {
            continue;
          }
          // The label's border without its margin, so that a mark fitting beside the text is not stacked.
          const box: BoundingBox = expression.GraphicalLabel.PositionAndShape;
          occupied.push({
            left: (box.RelativePosition.x + box.BorderLeft) * unitInPixels,
            right: (box.RelativePosition.x + box.BorderRight) * unitInPixels,
            top: (box.RelativePosition.y + box.BorderTop) * unitInPixels,
            bottom: (box.RelativePosition.y + box.BorderBottom) * unitInPixels
          });
        }
        occupied.push(...this.metronomePlacements.filter(p => p.inRow && p.measure.ParentStaffLine === staffLine).map(p => p.bounds));
        occupied.sort((a: IMetronomeBounds, b: IMetronomeBounds): number => b.bottom - a.bottom);
        occupiedByStaffLine.set(staffLine, occupied);
      }
      const bounds: IMetronomeBounds = placement.bounds;
      let offset: number = 0;
      // Moving only upwards allows one bottom-to-top pass, including earlier marks.
      // A mark that is not completely above a tempo text or an earlier mark beside it moves above it, also when
      //   it was below it: marks go above the tempo words. The padding applies to the resolved position.
      for (const obstacle of occupied) {
        if (bounds.left < obstacle.right && bounds.right > obstacle.left &&
            bounds.bottom + offset > obstacle.top) {
          offset = obstacle.top - padding - bounds.bottom;
        }
      }
      placement.mark.setShiftY(placement.yShift + offset);
      bounds.top += offset;
      bounds.bottom += offset;
      // Keep bottom-to-top order without sorting the whole list again; retain order for equal bottoms.
      let insertionIndex: number = 0;
      while (insertionIndex < occupied.length && occupied[insertionIndex].bottom >= bounds.bottom) {
        insertionIndex++;
      }
      occupied.splice(insertionIndex, 0, bounds);
      // A mark left at its existing position reserves its drawn top over its extent (the space above it is
      //   established by createMetronomeMark); others reserve their drawing and TempoYSpacing above it, so that what
      //   is placed above later (e.g. the lyricist) keeps that distance. Without the reservation, a rehearsal mark
      //   (calculateRehearsalMark, later) only cleared what is under the metronome mark and was drawn on it
      //   (Nielsen Op. 57 m321; same rule as osmd-dart).
      const reservedTop: number = placement.existingPosition && offset === 0 ?
        bounds.top / unitInPixels : bounds.top / unitInPixels - this.rules.TempoYSpacing;
      staffLine.SkyBottomLineCalculator.updateSkyLineInRange(
        bounds.left / unitInPixels, bounds.right / unitInPixels, reservedTop);
    }
  }

  /** The note, dots and number (or the <per-minute> text, e.g. "c. 108") of a simple metronome mark for VexFlow's StaveTempo. */
  private static staveTempoOfMetronomeMark(metronomeExpression: InstantaneousTempoExpression): any {
    let vexflowDuration: string = "q";
    if (metronomeExpression.beatUnit) {
      const duration: Fraction = NoteTypeHandler.getNoteDurationFromType(metronomeExpression.beatUnit);
      vexflowDuration = VexFlowConverter.durations(duration, false)[0];
    }
    return {
      bpm: metronomeExpression.perMinuteText ?? metronomeExpression.TempoInBpm,
      dots: metronomeExpression.dotCount as any, // VexFlow accepts a count; the Stave typings declare a boolean.
      duration: vexflowDuration
    };
  }


  /** Convert MetronomeNoteGroup data into the format expected by VexFlow's StaveTempo.drawNoteEquation(). */
  private buildNoteEquationForVexFlow(left: MetronomeNoteGroup, right: MetronomeNoteGroup): any {
    const convertGroup: (group: MetronomeNoteGroup) => any = (group) => {
      const notes: any[] = group.notes.map(note => {
        const duration: Fraction = NoteTypeHandler.getNoteDurationFromType(note.type);
        const vfDuration: string = VexFlowConverter.durations(duration, false)[0];
        return {
          duration: vfDuration,
          dots: note.dots,
          beam: note.beam,
          tied: note.tied,
        };
      });
      const result: any = { notes };
      if (group.tuplet) {
        result.tuplet = {
          actualNotes: group.tuplet.actualNotes,
          normalNotes: group.tuplet.normalNotes,
          bracket: group.tuplet.bracket,
          showNumber: group.tuplet.showNumber,
        };
      }
      return result;
    };
    return {
      left: convertGroup(left),
      right: convertGroup(right),
    };
  }

  protected calculateRehearsalMark(measure: SourceMeasure): void {
    if (measure.rehearsalExpressions.length === 0) {
      return;
    }
    // MeasureList is indexed like SourceMeasures. Not by the measure number: it can repeat, e.g. it starts again at 1
    //   after a final barline with EngravingRules.NewPartAndSystemAfterFinalBarline, which drew the marks after it in the first part.
    const column: GraphicalMeasure[] = this.graphicalMusicSheet.MeasureList[measure.measureListIndex];
    // a staff a mark can be drawn on: visible, with a stave (not e.g. inside a multi measure rest)
    const drawable: (gMeasure: GraphicalMeasure) => boolean =
      (gMeasure: GraphicalMeasure) => !!(gMeasure as VexFlowMeasure)?.getVFStave() && gMeasure.isVisible();
    const used: GraphicalMeasure[] = [];
    for (const rehearsalExpression of measure.rehearsalExpressions) {
      // The mark is drawn above its own part, as printed (user decision 10-24: Weber Op. 74 III piano 28-52, Haydn
      //   Hob. VIIg:C1 I piano A-C, Saint-Saëns Op. 61 piano D/F), on the part's first visible staff; it used to be drawn on
      //   the system's first visible staff whichever part it was read on. A part with no visible staff in the measure, or
      //   a mark without a staff, still gets the system's first visible staff; two marks landing on one staff draw once.
      const [first, end]: [number, number] = this.partStaffRange(rehearsalExpression.staffIndex, column.length);
      const gMeasure: GraphicalMeasure = column.slice(first, end).find(drawable) ?? column.find(drawable);
      if (!gMeasure || used.includes(gMeasure)) {
        continue;
      }
      used.push(gMeasure);
      this.drawRehearsalMark(gMeasure as VexFlowMeasure, measure, rehearsalExpression);
    }
  }

  /** The columns of GraphicalMusicSheet.MeasureList (indices into MusicSheet.Staves) of the part the staff staffIndex
   *  belongs to, [first, end); the whole column for an undefined or out-of-range index. */
  private partStaffRange(staffIndex: number, columnLength: number): [number, number] {
    if (staffIndex >= 0) {
      let first: number = 0;
      for (const instrument of this.graphicalMusicSheet.ParentMusicSheet.Instruments) {
        const end: number = first + instrument.Staves.length;
        if (staffIndex < end) {
          return [first, end];
        }
        first = end;
      }
    }
    return [0, columnLength];
  }

  /** Draws rehearsalExpression of measure above gMeasure's staff, lifted above what rises above the staff there. */
  private drawRehearsalMark(gMeasure: VexFlowMeasure, measure: SourceMeasure, rehearsalExpression: RehearsalExpression): void {
    const vfStave: VF.Stave = gMeasure.getVFStave();
    {
      let yOffset: number = -this.rules.RehearsalMarkYOffsetDefault - this.rules.RehearsalMarkYOffset;
      if (gMeasure.parentSourceMeasure.isReducedToMultiRest) {
        // we could add other conditions here where we want more offset to avoid collisions
        yOffset += this.rules.RehearsalMarkYOffsetAddedForRehearsalMarks;
      }
      let xOffset: number = this.rules.RehearsalMarkXOffsetDefault + this.rules.RehearsalMarkXOffset;
      if (measure.IsSystemStartMeasure) {
        xOffset += this.rules.RehearsalMarkXOffsetSystemStartMeasure;
      }
      // a mark written after the measure's start: above the note or rest at its time, centered on it
      const entryAtMark: GraphicalStaffEntry = rehearsalExpression.timestamp &&
        gMeasure.findGraphicalStaffEntryFromTimestamp(rehearsalExpression.timestamp);
      if (entryAtMark) {
        const width: number = Math.max(18, this.rules.TextMeasurer.computeTextWidthToHeightRatio(rehearsalExpression.label,
          Fonts.TimesNewRoman, FontStyles.Bold) * this.rules.RehearsalMarkFontSize * 4 / 3 + 6);
        xOffset = entryAtMark.PositionAndShape.RelativePosition.x * unitInPixels - width / 2 - vfStave.getModifierXShift(0);
      }
      // const section: VF.StaveSection = new VF.StaveSection(rehearsalExpression.label, vfStave.getX(), yOffset);
      // (vfStave as any).modifiers.push(section);
      const fontSize: number = this.rules.RehearsalMarkFontSize;

      // Lift the rehearsal mark above whatever rises above the staff under it (high notes, an Above chord
      //   symbol, ...) so it doesn't overlap them, and reserve skyline space for the lifted mark (otherwise
      //   it can collide with the system above). The mark is a fixed-offset VexFlow StaveSection that isn't
      //   part of the skyline, so without this it can sit right on top of tall notes -- which happens in
      //   normal rendering (e.g. high drum-stave notes) and in lazy/incremental rendering (the mark's measure can be
      //   drawn at a slightly different x, over taller notes, than a normal render). Only the Above chord
      //   symbol was previously considered here; now the notes under the mark are too.
      let minBottomY: number; // undefined -> no clamping in StaveSection.draw (VexFlowPatch)
      const staffLine: StaffLine = gMeasure.ParentStaffLine;
      if (staffLine) {
        // x-footprint of the rehearsal mark box (absolute units, as the skyline is indexed): VexFlow draws it after the
        //   clef, key and time signature (Stave.getModifierXShift()), xOffset further, at least 18 px wide (StaveSection.draw()).
        //   xOffset/fontSize are in px; the label width is a conservative estimate.
        let start: number = gMeasure.PositionAndShape.AbsolutePosition.x + (vfStave.getModifierXShift(0) + xOffset) / unitInPixels;
        let end: number = start + Math.max(18, rehearsalExpression.label.length * fontSize * 0.6 + fontSize) / unitInPixels;
        // also clear an Above chord symbol in the measure: it is placed (calculateChordSymbols, earlier)
        //   against the skyline and can sit right where the mark goes, possibly beyond the mark's footprint.
        const chord: GraphicalChordSymbolContainer = this.rules.RehearsalMarkAboveChordSymbol && !entryAtMark
          ? this.getFirstChordSymbolAbove(gMeasure) : undefined;
        if (chord) {
          const containerPsh: BoundingBox = chord.PositionAndShape;
          const xInUnits: number = containerPsh.Parent.AbsolutePosition.x + containerPsh.RelativePosition.x;
          start = Math.min(start, containerPsh.BorderMarginLeft + xInUnits);
          end = Math.max(end, containerPsh.BorderMarginRight + xInUnits);
        }
        // highest element above the staff line under the mark (negative = above it), read from the skyline
        //   (final by now: updated by calculateSkyBottomLines + calculateChordSymbols, both earlier).
        //   The gap kept under the box is also kept on either side: a slur rising beside the box met its corner
        //   (Glière Op. 91 III Piano m145, osmd-dart at 820/1366).
        const marginInUnits: number = 0.5; // small gap between mark bottom and what's below it
        // The gap is kept from the ink (user decision 10-24): the skyline has a slur's middle line, drawn 0.13-0.29 under
        //   its outer edge, and the box's 2 px line reaches half its width under minBottomY, so half a space came out as
        //   0.1-0.27 (Glière Op. 91 III Piano m195 in osmd-dart at 834).
        const boxLineHalfWidthInUnits: number = 0.1;
        const topRelative: number = Math.min(
          staffLine.SkyBottomLineCalculator.getSkyLineMinInRange(start - marginInUnits, end + marginInUnits),
          this.slurOuterEdgeTopInRange(staffLine, start - marginInUnits, end + marginInUnits));
        const markHeightInUnits: number = fontSize / unitInPixels * 1.6 + marginInUnits; // conservative StaveSection box height
        if (topRelative < 0) { // only lift if something actually rises above the staff here
          // StaveSection.draw (VexFlowPatch) shifts the mark up so its box bottom doesn't exceed
          //   stave.getYForLine(0) + minBottomY (px), keeping the mark above that element:
          minBottomY = (topRelative - marginInUnits - boxLineHalfWidthInUnits) * unitInPixels;
          // reserve skyline over the range so updateStaffLineBorders/calculateSystemYLayout make room for the lifted mark
          staffLine.SkyBottomLineCalculator.updateSkyLineInRange(start, end, topRelative - markHeightInUnits);
        } else if (staffLine !== staffLine.ParentMusicSystem?.StaffLines[0]) {
          // Below the system's first staff the box stands in the staff distance, so its footprint is reserved even when
          //   nothing rises above the staff, for calculateSystemYLayout to keep the staff above clear of it (Weber Op. 74 III
          //   m218: box 49 over the piano's rests met the clarinet's low notes). The first staff's box is in the system's
          //   top margin as before.
          // (yOffset is the box bottom's height above the top staff line, in px)
          staffLine.SkyBottomLineCalculator.updateSkyLineInRange(start, end, -yOffset / unitInPixels - markHeightInUnits);
        }
      }

      // fontSize and minBottomY are extra arguments from VexFlowPatch (stave.js / stavesection.js)
      (vfStave as any).setSection(rehearsalExpression.label, yOffset, xOffset, fontSize, minBottomY);
      const section: VF.StaveModifier = CollectionUtil.getLastElement(vfStave.getModifiers());
      // <rehearsal enclosure="none">: the mark without its box; "circle": in a circle instead of the box (VexFlowPatch
      //   stavesection.js), as osmd_dart
      (section as any).drawRect = rehearsalExpression.enclosure !== "none";
      (section as any).drawCircle = rehearsalExpression.enclosure === "circle";
      VexFlowConverter.setVexFlowTextFontFamily((section as any).font, this.rules);
    }
  }

  /** The highest point (lowest y) between startX and endX of the outer edge that the drawer gives a slur above the staff:
   *  its curve with the end points 0.05 and the control points 0.3 further out (VexFlowMusicSheetDrawer.drawSlur).
   *  Infinity without one. */
  private slurOuterEdgeTopInRange(staffLine: StaffLine, startX: number, endX: number): number {
    let top: number = Number.POSITIVE_INFINITY;
    for (const slur of staffLine.GraphicalSlurs) {
      if (slur.placement !== PlacementEnum.Above) {
        continue;
      }
      const p: PointF2D[] = [slur.bezierStartPt, slur.bezierStartControlPt, slur.bezierEndControlPt, slur.bezierEndPt];
      if (p.some(point => !point || !Number.isFinite(point.x) || !Number.isFinite(point.y))) {
        continue; // the drawer skips it too
      }
      const outward: number[] = [0.05, 0.3, 0.3, 0.05];
      // a point every 0.02 spaces or closer: a steep slur end rises fast
      const samples: number = Math.min(2000, Math.max(20, Math.ceil(Math.abs(p[3].x - p[0].x) / 0.02)));
      for (let i: number = 0; i <= samples; i++) {
        const t: number = i / samples;
        const u: number = 1 - t;
        const b: number[] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
        const x: number = b[0] * p[0].x + b[1] * p[1].x + b[2] * p[2].x + b[3] * p[3].x;
        if (x < startX || x > endX) {
          continue;
        }
        let y: number = 0;
        for (let k: number = 0; k < 4; k++) {
          y += b[k] * (p[k].y - outward[k]);
        }
        top = Math.min(top, y);
      }
    }
    return top;
  }

  /** Returns the leftmost (smallest x) Above-placed chord symbol container in the measure, or undefined if there is none.
   *  The rehearsal mark sits at the measure start, so this is the chord it can collide with (see calculateRehearsalMark). */
  private getFirstChordSymbolAbove(gMeasure: GraphicalMeasure): GraphicalChordSymbolContainer {
    let first: GraphicalChordSymbolContainer = undefined;
    let firstX: number = Number.MAX_VALUE;
    for (const staffEntry of gMeasure.staffEntries) {
      for (const chordContainer of staffEntry.graphicalChordContainers ?? []) {
        if (chordContainer.GetChordSymbolContainer.Placement !== PlacementEnum.Above) {
          continue;
        }
        const x: number = chordContainer.PositionAndShape.AbsolutePosition.x; // x layout is final here, unlike y
        if (x < firstX) {
          firstX = x;
          first = chordContainer;
        }
      }
    }
    return first;
  }

  /**
   * Calculate a single OctaveShift for a [[MultiExpression]].
   * @param sourceMeasure
   * @param multiExpression
   * @param measureIndex
   * @param staffIndex
   */
  protected calculateSingleOctaveShift(sourceMeasure: SourceMeasure, multiExpression: MultiExpression, measureIndex: number, staffIndex: number): void {
    // calculate absolute Timestamp and startStaffLine (and EndStaffLine if needed)
    const octaveShift: OctaveShift = multiExpression.OctaveShiftStart;

    const startTimeStamp: Fraction = octaveShift.ParentStartMultiExpression.Timestamp;
    const endTimeStamp: Fraction = octaveShift.ParentEndMultiExpression?.Timestamp;

    const minMeasureToDrawIndex: number = this.rules.MinMeasureToDrawIndex;
    const maxMeasureToDrawIndex: number = this.rules.MaxMeasureToDrawIndex;

    let startStaffLine: StaffLine = this.graphicalMusicSheet.MeasureList[measureIndex][staffIndex].ParentStaffLine;
    if (!startStaffLine) { // fix for rendering range set. all of these can probably be done cleaner.
      startStaffLine = this.graphicalMusicSheet.MeasureList[minMeasureToDrawIndex][staffIndex].ParentStaffLine;
    }

    let endMeasure: GraphicalMeasure = undefined;
    if (octaveShift.ParentEndMultiExpression) {
      endMeasure = this.graphicalMusicSheet.getGraphicalMeasureFromSourceMeasureAndIndex(octaveShift.ParentEndMultiExpression.SourceMeasureParent,
                                                                                         staffIndex);
    } else {
      endMeasure = this.graphicalMusicSheet.getLastGraphicalMeasureFromIndex(staffIndex, true); // get last rendered measure
    }
    // the indices, not the measure number: with a pickup measure, that is the index, so a line starting in the first measure
    //   drawn was cut off and one ending right after the last measure drawn wasn't drawn; and it can repeat, see calculateRehearsalMark()
    const endIsClipped: boolean = endMeasure.parentSourceMeasure.measureListIndex > maxMeasureToDrawIndex;
    if (endIsClipped) { // octaveshift ends in measure not rendered
      endMeasure = this.graphicalMusicSheet.getLastGraphicalMeasureFromIndex(staffIndex, true);
    }
    let startMeasure: GraphicalMeasure = undefined;
    if (octaveShift.ParentStartMultiExpression) {
      startMeasure = this.graphicalMusicSheet.getGraphicalMeasureFromSourceMeasureAndIndex(octaveShift.ParentStartMultiExpression.SourceMeasureParent,
                                                                                           staffIndex);
    } else {
      startMeasure = this.graphicalMusicSheet.MeasureList[minMeasureToDrawIndex][staffIndex]; // first rendered measure
    }
    const startIsClipped: boolean = startMeasure.parentSourceMeasure.measureListIndex < minMeasureToDrawIndex;
    if (startIsClipped) { // octaveshift starts before range of measures selected to render
      startMeasure = this.graphicalMusicSheet.MeasureList[minMeasureToDrawIndex][staffIndex]; // first rendered measure
      startStaffLine = startMeasure.ParentStaffLine;
    }

    if (startMeasure.parentSourceMeasure.measureListIndex < minMeasureToDrawIndex ||
        startMeasure.parentSourceMeasure.measureListIndex > maxMeasureToDrawIndex ||
        endMeasure.parentSourceMeasure.measureListIndex < minMeasureToDrawIndex ||
        endMeasure.parentSourceMeasure.measureListIndex > maxMeasureToDrawIndex) {
      // completely out of drawing range, don't draw anything
      return;
    }

    let endStaffLine: StaffLine = endMeasure.ParentStaffLine;
    if (!endStaffLine) {
      endStaffLine = startStaffLine;
    }

    if (endMeasure && startStaffLine && endStaffLine) {
      // calculate GraphicalOctaveShift and RelativePositions
      const startNoteMeasures: GraphicalMeasure[] = startIsClipped ? startStaffLine.Measures : [startMeasure];
      const endNoteMeasures: GraphicalMeasure[] = endIsClipped ? endStaffLine.Measures : [endMeasure];
      const graphicalOctaveShift: VexFlowOctaveShift = new VexFlowOctaveShift(octaveShift, startStaffLine.PositionAndShape);
      // A clipped start or end lies in a measure that isn't drawn: use the first or last note of the drawn range
      //   (startNoteMeasures, endNoteMeasures), not the note at its timestamp in the first or last drawn measure.
      let startStaffEntry: GraphicalStaffEntry = startIsClipped ? undefined : startMeasure.findGraphicalStaffEntryFromTimestamp(startTimeStamp);
      if (!this.hasVexFlowNote(startStaffEntry) && !startIsClipped) {
        // No note of its staff at its time, e.g. where its voice continues on the other staff of a piano:
        //   the staves of a system share the x of a time, so borrow the horizontal anchor of another staff's note there,
        //   while keeping the bracket on its source staff.
        for (const measure of this.graphicalMusicSheet.MeasureList[measureIndex]) {
          if (measure.ParentStaffLine?.ParentMusicSystem !== startStaffLine.ParentMusicSystem) {
            continue; // not drawn, e.g. a hidden part
          }
          const entry: GraphicalStaffEntry = measure.findGraphicalStaffEntryFromTimestamp(startTimeStamp);
          if (this.hasVexFlowNote(entry)) {
            startStaffEntry = entry;
            graphicalOctaveShift.startStave = (startMeasure as VexFlowMeasure).getVFStave();
            break;
          }
        }
      }
      if (!this.hasVexFlowNote(startStaffEntry)) {
        startStaffEntry = this.findBoundaryNoteEntry(startNoteMeasures);
      }
      if (!startStaffEntry) {
        return;
      }
      // grace notes before the start direction at its timestamp are not under the bracket (not with an entry borrowed from
      //   another staff: the index counts its own staff's voice entries)
      const startVoiceEntryIndex: number = !startIsClipped && octaveShift.ParentStartMultiExpression &&
        startStaffEntry.parentMeasure === startMeasure && startStaffEntry.relInMeasureTimestamp?.Equals(startTimeStamp) ?
        octaveShift.startVoiceEntryIndex : 0;
      if (!graphicalOctaveShift.setStartNote(startStaffEntry, startVoiceEntryIndex)) {
        return;
      }
      if (!graphicalOctaveShift.endNote) { // fix for rendering range set
        const endGse: GraphicalStaffEntry = this.findBoundaryNoteEntry(endNoteMeasures, true);
        if (!endGse) {
          // shouldn't happen, but apparently some MusicXMLs (GuitarPro/Sibelius) have measures without StaffEntries.
          graphicalOctaveShift.graphicalEndAtMeasureEnd = true;
          return;
        }
        graphicalOctaveShift.setEndNote(endGse);
        if (!graphicalOctaveShift.endNote) {
          return;
        }
      }
      // calculate RelativePosition and Dashes
      let endStaffEntry: GraphicalStaffEntry = endIsClipped ? undefined : endMeasure.findGraphicalStaffEntryFromTimestamp(endTimeStamp);
      if (!this.hasVexFlowNote(endStaffEntry) && endTimeStamp && !endIsClipped) {
        // endTimeStamp can be undefined for an unterminated octave-shift (start without stop,
        //   e.g. from OMR-generated MusicXML), see #1439 / #1376 for similar cases.
        // No exact match (e.g. pending stop with computed inclusive end).
        // Find the latest staff entry at or before the end timestamp.
        for (let i: number = endMeasure.staffEntries.length - 1; i >= 0; i--) {
          const entry: GraphicalStaffEntry = endMeasure.staffEntries[i];
          if (this.hasVexFlowNote(entry) && entry.relInMeasureTimestamp?.lte(endTimeStamp)) {
            endStaffEntry = entry;
            break;
          }
        }
      }
      if (!this.hasVexFlowNote(endStaffEntry)) { // fix for rendering range set
        endStaffEntry = this.findBoundaryNoteEntry(endNoteMeasures, true);
      }
      if (endStaffLine !== startStaffLine) {
        graphicalOctaveShift.endsOnDifferentStaffLine = true;
        let lastMeasureOfFirstShift: GraphicalMeasure = this.findLastStafflineMeasure(startStaffLine);
        if (lastMeasureOfFirstShift === undefined) { // TODO handle this case correctly (e.g. when no staffentries found above or drawUpToMeasureNumber set)
          lastMeasureOfFirstShift = endMeasure;
        }
        const lastNoteOfFirstShift: GraphicalStaffEntry = this.findBoundaryNoteEntry([lastMeasureOfFirstShift], true);
        graphicalOctaveShift.setEndNote(lastNoteOfFirstShift);
        graphicalOctaveShift.graphicalEndAtMeasureEnd = true;
        graphicalOctaveShift.endMeasure = lastMeasureOfFirstShift;

        const systemsInBetweenCount: number = endStaffLine.ParentMusicSystem.Id - startStaffLine.ParentMusicSystem.Id;
        if (systemsInBetweenCount > 0) {
          //Loop through the stafflines in between to the end
          for (let i: number = startStaffLine.ParentMusicSystem.Id; i < endStaffLine.ParentMusicSystem.Id; i++) {
            const idx: number = i + 1;
            const nextShiftMusicSystem: MusicSystem = this.musicSystems[idx];
            let nextShiftStaffline: StaffLine; // not always = nextShiftMusicSystem.StaffLines[staffIndex], e.g. when first instrument invisible
            for (const staffline of nextShiftMusicSystem.StaffLines) {
              if (staffline.ParentStaff.idInMusicSheet === staffIndex) {
                nextShiftStaffline = staffline;
                break;
              }
            }
            if (!nextShiftStaffline) { // shouldn't happen
              continue;
            }
            const nextShiftFirstMeasure: GraphicalMeasure = nextShiftStaffline.Measures[0];
            // Shift starts on the first measure
            const nextOctaveShift: VexFlowOctaveShift = new VexFlowOctaveShift(octaveShift, nextShiftFirstMeasure.PositionAndShape);
            let nextShiftLastMeasure: GraphicalMeasure = this.findLastStafflineMeasure(nextShiftStaffline);
            if (!nextShiftLastMeasure) {
              // nothing on this staff in this system (e.g. a measure of only grace notes on another staff, split off to
              //   break the system): no note to draw the octave shift from, it goes on in the next system.
              continue;
            }

            if (i < endStaffLine.ParentMusicSystem.Id - 1 || endIsClipped) {
              // "in-between" staffline before the staffline where the octave shift ends, or the last one drawn when it goes on after
              //   the drawn range: make octave shift go to end of staffline
              nextOctaveShift.endsOnDifferentStaffLine = true;
              nextOctaveShift.graphicalEndAtMeasureEnd = true;
              nextOctaveShift.endMeasure = nextShiftLastMeasure;
              // this is tested by the sample test_octaveshift_multiline_grace_notes.musicxml (see PR #1646)
            }
            // (the first measure of the system can have nothing on this staff, like the system above)
            const firstNote: GraphicalStaffEntry = this.findBoundaryNoteEntry(nextShiftStaffline.Measures);
            let lastNote: GraphicalStaffEntry = this.findBoundaryNoteEntry([nextShiftLastMeasure], true);

            //If the end measure's staffline is the ending staffline, this endMeasure is the end of the shift
            if (endMeasure.ParentStaffLine === nextShiftStaffline) {
              nextShiftLastMeasure = endMeasure;
              lastNote = endStaffEntry;
            }

            const logPrefix: string = "VexFlowMusicSheetCalculator.calculateSingleOctaveShift: ";
            if (!firstNote || !lastNote) {
              log.warn(logPrefix + (!firstNote ? "no firstNote found" : "no lastNote found"));
              continue;
            }

            if (lastNote.graphicalVoiceEntries.length === 1 &&
              lastNote.graphicalVoiceEntries[0].notes.length === 1 &&
              lastNote.graphicalVoiceEntries[0].notes[0].sourceNote.isWholeMeasureNote()
            ) {
              // also draw octaveshift until end of measure if we have a whole note that goes over the whole measure
              nextOctaveShift.graphicalEndAtMeasureEnd = true;
              nextOctaveShift.endMeasure = nextShiftLastMeasure;
            }

            if (!nextOctaveShift.setStartNote(firstNote)) {
              log.warn(logPrefix + "no start note found");
              continue;
            }
            const endIdx: number = endMeasure.ParentStaffLine === nextShiftStaffline && octaveShift.endVoiceEntryIndex > 0 && !endIsClipped
              ? octaveShift.endVoiceEntryIndex : -1;
            if (!nextOctaveShift.setEndNote(lastNote, endIdx)) {
              log.warn(logPrefix + "no end note found");
              continue;
            }
            nextShiftStaffline.OctaveShifts.push(nextOctaveShift);
            this.calculateOctaveShiftSkyBottomLine(firstNote, lastNote, nextOctaveShift, nextShiftStaffline);
          }
        }

        this.calculateOctaveShiftSkyBottomLine(startStaffEntry, lastNoteOfFirstShift, graphicalOctaveShift, startStaffLine);
      } else if (endIsClipped) {
        // it goes on after the drawn range: draw it like a bracket going on in the next system
        graphicalOctaveShift.setEndNote(endStaffEntry);
        graphicalOctaveShift.endsOnDifferentStaffLine = true;
        graphicalOctaveShift.graphicalEndAtMeasureEnd = true;
        this.calculateOctaveShiftSkyBottomLine(startStaffEntry, endStaffEntry, graphicalOctaveShift, startStaffLine);
      } else {
        graphicalOctaveShift.setEndNote(endStaffEntry, octaveShift.endVoiceEntryIndex > 0 ? octaveShift.endVoiceEntryIndex : -1);
        this.calculateOctaveShiftSkyBottomLine(startStaffEntry, endStaffEntry, graphicalOctaveShift, startStaffLine);
      }
      startStaffLine.OctaveShifts.push(graphicalOctaveShift);
    } else {
      log.warn("End measure or staffLines for octave shift are undefined! This should not happen!");
    }
  }

  private hasVexFlowNote(entry: GraphicalStaffEntry): boolean {
    return entry?.graphicalVoiceEntries.some(voiceEntry => !!(voiceEntry as VexFlowVoiceEntry).vfStaveNote) ?? false;
  }

  /** Instruction-only entries carry key/clef changes but cannot anchor a line or bracket. */
  private findBoundaryNoteEntry(measures: GraphicalMeasure[], fromEnd: boolean = false): GraphicalStaffEntry {
    const step: number = fromEnd ? -1 : 1;
    for (let m: number = fromEnd ? measures.length - 1 : 0; m >= 0 && m < measures.length; m += step) {
      const entries: GraphicalStaffEntry[] = measures[m].staffEntries;
      for (let e: number = fromEnd ? entries.length - 1 : 0; e >= 0 && e < entries.length; e += step) {
        if (this.hasVexFlowNote(entries[e])) {
          return entries[e];
        }
      }
    }
  }

  /** Finds the last staffline measure with a note that can anchor an expression. */
  protected findLastStafflineMeasure(staffline: StaffLine): GraphicalMeasure {
    return this.findBoundaryNoteEntry(staffline.Measures, true)?.parentMeasure;
  }

  /** The staff entries around a pedal stop that falls between the entries of endMeasure: the release is drawn at the
   *  time-proportional x between the entry before it and the entry after it (or the measure end). */
  private findPedalReleaseAnchor(endMeasure: GraphicalMeasure, stop: Fraction): PedalReleaseAnchor {
    let before: GraphicalStaffEntry = undefined;
    let after: GraphicalStaffEntry = undefined;
    for (const entry of endMeasure.staffEntries) {
      if (!this.hasVexFlowNote(entry) || !entry.relInMeasureTimestamp) {
        continue;
      }
      if (entry.relInMeasureTimestamp.lt(stop)) {
        before = entry;
      } else if (entry.relInMeasureTimestamp.gt(stop) && !after) {
        after = entry;
      }
    }
    if (!before) {
      // released before the first note of the measure: in front of it
      return after ? { entry: after, after: undefined, fraction: 0 } : undefined;
    }
    const spanEnd: Fraction = after ? after.relInMeasureTimestamp : endMeasure.parentSourceMeasure.Duration;
    const span: number = Fraction.minus(spanEnd, before.relInMeasureTimestamp).RealValue;
    const fraction: number = span <= 0 ? 0 : Fraction.minus(stop, before.relInMeasureTimestamp).RealValue / span;
    return { atTime: this.otherStaffEntryAtTime(endMeasure, stop), entry: before, after: after,
             fraction: Math.min(1, Math.max(0, fraction)) };
  }

  /** A staff entry with a note at exactly the time in another visible staff of the measure's column: a pedal mark at a
   *  time only the other hand plays is drawn at that note, where the engraver puts it, not interpolated by time between
   *  its own staff's notes, which the formatter does not space in proportion (Schumann, Myrthen 24 m15, R-24-1: the * of
   *  the stop at the right hand's sixteenth was drawn after it). Same as osmd-dart. */
  private otherStaffEntryAtTime(measure: GraphicalMeasure, time: Fraction): GraphicalStaffEntry {
    const column: GraphicalMeasure[] = this.graphicalMusicSheet.MeasureList[measure.parentSourceMeasure?.measureListIndex] ?? [];
    for (const other of column) {
      if (!other || other === measure || !other.isVisible()) {
        continue;
      }
      const entry: GraphicalStaffEntry = other.staffEntries.find(se => se.relInMeasureTimestamp?.Equals(time));
      // (a whole-measure rest is drawn in the middle of the measure: Bruch, Kol Nidrei m60-65, the Ped. under the left hand's rest at
      //   the start of the measure went to the cello's rest, next to the Ped. of the third beat)
      if (entry && this.hasVexFlowNote(entry) && !MusicSheetCalculator.wholeMeasureRestEntry(entry, measure.parentSourceMeasure)) {
        return entry;
      }
    }
    return undefined;
  }

  /** VexFlow px from anchorNote (the entry before the time) to the time-proportional point between it and the next
   *  entry (or the measure end); undefined when the anchor is the entry after the time. */
  private interpolatedPedalAnchorOffset(anchorNote: Vex.Flow.StemmableNote, anchor: PedalReleaseAnchor,
                                        measure: GraphicalMeasure): number {
    if (!anchor || (!anchor.after && anchor.fraction === 0) || !anchorNote) {
      return undefined;
    }
    const x0: number = anchorNote.getAbsoluteX();
    const atTimeNote: Vex.Flow.StemmableNote = (anchor.atTime?.graphicalVoiceEntries
      .find(gve => (gve as VexFlowVoiceEntry).vfStaveNote) as VexFlowVoiceEntry)?.vfStaveNote;
    if (atTimeNote) {
      return atTimeNote.getAbsoluteX() - x0;
    }
    let x1: number;
    if (anchor.after) {
      const afterNote: Vex.Flow.StemmableNote = (anchor.after.graphicalVoiceEntries
        .find(gve => (gve as VexFlowVoiceEntry).vfStaveNote) as VexFlowVoiceEntry)?.vfStaveNote;
      if (!afterNote) {
        return undefined;
      }
      x1 = afterNote.getAbsoluteX();
    } else {
      x1 = (measure as VexFlowMeasure).getVFStave().getNoteEndX();
    }
    return (x1 - x0) * anchor.fraction;
  }

  /** VexFlow px from the end note to an interpolated release (undefined when the release is at a note), at least a
   *  depress mark's width right of the pedal's own Ped. in the same segment. */
  private interpolatedPedalReleaseXOffset(vfPedal: VexFlowPedal, anchor: PedalReleaseAnchor, endMeasure: GraphicalMeasure,
                                          sameSegmentAsStart: boolean, endEntry: GraphicalStaffEntry = undefined): number {
    if (endEntry && anchor && endEntry !== anchor.entry) {
      return undefined;
    }
    const offset: number = this.interpolatedPedalAnchorOffset(vfPedal.endNote, anchor, endMeasure);
    if (offset === undefined) {
      return undefined;
    }
    const x0: number = vfPedal.endNote.getAbsoluteX();
    let releaseX: number = x0 + offset;
    // Only within one measure, as keepPedalReleaseRightOfItsDepress(): the x of notes in different measures is not final
    //   yet here, so a Ped. in the previous measure pushed the * of a stop between the first two notes of the next one far
    //   right (Mozart K.313 I piano m152–153: * near beat 3 instead of after the first note).
    const sameMeasure: boolean = vfPedal.startVfVoiceEntry?.parentStaffEntry?.parentMeasure ===
      vfPedal.endVfVoiceEntry?.parentStaffEntry?.parentMeasure;
    if (sameSegmentAsStart && sameMeasure && vfPedal.startNote) {
      const pedalMarking: any = vfPedal.getPedalMarking();
      const margin: number = pedalMarking.render_options.text_margin_right;
      // the Ped. glyph is drawn 10px left of its x, the * 2px left of its x
      const minGap: number = vfPedal.pedalSymbol === MusicSymbol.PEDAL_SYMBOL ?
        VexFlowMusicSheetCalculator.pedalDepressGlyphWidth(pedalMarking) - 10 + margin + 2 : margin;
      releaseX = Math.max(releaseX, vfPedal.startNote.getAbsoluteX() + (vfPedal.DepressXOffset ?? 0) + minGap);
    }
    if (vfPedal.ChangeEnd && vfPedal.pedalSymbol === MusicSymbol.PEDAL_SYMBOL) {
      // a change (* Ped. at one time): the next Ped. starts CHANGE_GAP right of the time and the * ends
      //   PedalReleaseSignMarginToPedSign left of that Ped., as drawText() draws them at a note (getChangeReleaseXShift()); at
      //   the time itself the two were drawn over each other (Enesco, Concertstück piano m68·69·185).
      releaseX += (vfPedal.getPedalMarking() as any).getChangeReleaseXShift();
    } else if (vfPedal.pedalSymbol === MusicSymbol.PEDAL_SYMBOL && !anchor.after) {
      // released after the measure's last note: the * ends before the barline, as one at the end of the measure (Strauss,
      //   Allerseelen, piano m43: a stop a sixteenth before the end was drawn across the final barline)
      releaseX = Math.min(releaseX, this.pedalReleaseBeforeBarlineX(vfPedal, endMeasure));
    }
    return releaseX - x0;
  }

  /** The VexFlow x of the * of a symbol pedal ending before the barline of measure. */
  private pedalReleaseBeforeBarlineX(vfPedal: VexFlowPedal, measure: GraphicalMeasure): number {
    const style: SystemLinesEnum = MusicSheetCalculator.endingBarline(measure.parentSourceMeasure);
    const barlineInk: number = MusicSheetCalculator.isStrongBarline(style) ?
      (MusicSheetCalculator.wordsBarlineMargin(style) - 0.9) * unitInPixels : 0;
    // (the * glyph is drawn 2px left of its x)
    return (measure as VexFlowMeasure).getVFStave().getNoteEndX() - barlineInk + 1 -
      VexFlowMusicSheetCalculator.pedalReleaseGlyphWidth(vfPedal.getPedalMarking());
  }

  /** The Ped. of a symbol pedal stays a text margin right of the * of the previous pedal on the staff line (an x rule,
   *  not a skyline one): a release and the next depress close together in time would otherwise be drawn over each
   *  other. Without a drawn * (a hidden release: the next Ped. retakes it, Gluck, Tu lo sai m31), right of the previous
   *  Ped. in the same measure; after a * moved past the barline (ReleaseAfterDepress), right of its overhang. A change
   *  already keeps its own gap; a release at the stave end or a release in the previous measure needs none.
   *  Returns the least VexFlow x of the left of the Ped. glyph; undefined without a mark before it. */
  private keepPedalDepressRightOfPreviousRelease(vfPedal: VexFlowPedal, staffLine: StaffLine): number {
    if (vfPedal.pedalSymbol !== MusicSymbol.PEDAL_SYMBOL || vfPedal.ChangeBegin || !vfPedal.startNote || vfPedal.getPedal.ReleaseOnly) {
      return undefined;
    }
    // only within one measure: a * before the barline and the Ped. of the next measure's first note stay where they
    //   are, as engraved
    const startMeasure: GraphicalMeasure = vfPedal.startVfVoiceEntry?.parentStaffEntry?.parentMeasure;
    let previousRight: number = undefined;
    let margin: number = 0;
    // previous in time, not in the list: the list is in reading order, and an exporter can write a measure's stops and
    //   starts with <offset> in any order (Fauré Fantaisie Op.79 piano m1: stop 2.75, start 1.5, stop 1.25, start 0; the
    //   Ped. at 0 was pushed right of the * at 2.75, to the end of the measure)
    const startTime: number = vfPedal.getPedal.ParentStartMultiExpression?.AbsoluteTimestamp?.RealValue;
    for (const other of staffLine.Pedals as VexFlowPedal[]) {
      if (other.pedalSymbol !== MusicSymbol.PEDAL_SYMBOL || other.getPedal.EndsStave || !other.endNote ||
          other.getPedal.Placement !== vfPedal.getPedal.Placement || // marks above and below the staff do not meet
          other.endVfVoiceEntry?.parentStaffEntry?.parentMeasure !== startMeasure ||
          startTime !== undefined && other.getPedal.ParentEndMultiExpression?.AbsoluteTimestamp?.RealValue > startTime) {
        continue;
      }
      const marking: any = other.getPedalMarking();
      let right: number;
      if (!other.ReleaseText) {
        right = other.endNote.getAbsoluteX() + (other.ReleaseXOffset ?? 0) +
          VexFlowMusicSheetCalculator.pedalReleaseGlyphWidth(marking);
      } else if (!other.DepressText && other.startNote &&
          other.startVfVoiceEntry?.parentStaffEntry?.parentMeasure === startMeasure) {
        right = VexFlowMusicSheetCalculator.pedalDepressLeft(other) + VexFlowMusicSheetCalculator.pedalDepressGlyphWidth(marking);
      } else {
        continue;
      }
      // the right-most of them (in reading order the last one was taken)
      if (previousRight === undefined || right > previousRight) {
        previousRight = right;
        margin = marking.render_options.text_margin_right;
      }
    }
    // a * moved past the barline after the Ped. on the last notes of the previous measure: its overhang into this
    //   measure, from the stave ends (x across measures is not final yet)
    const measureIndex: number = staffLine.Measures.indexOf(startMeasure);
    const previousMeasure: GraphicalMeasure = measureIndex > 0 ? staffLine.Measures[measureIndex - 1] : undefined;
    if (previousRight === undefined && previousMeasure instanceof VexFlowMeasure && startMeasure instanceof VexFlowMeasure) {
      for (const other of staffLine.Pedals as VexFlowPedal[]) {
        if (!other.ReleaseAfterDepress || !other.endNote || other.getPedal.Placement !== vfPedal.getPedal.Placement ||
            other.endVfVoiceEntry?.parentStaffEntry?.parentMeasure !== previousMeasure) {
          continue;
        }
        const marking: any = other.getPedalMarking();
        const previousStave: any = previousMeasure.getVFStave();
        const overhang: number = other.endNote.getAbsoluteX() + other.ReleaseXOffset - 2 +
          VexFlowMusicSheetCalculator.pedalReleaseGlyphWidth(marking) - (previousStave.getX() + previousStave.getWidth());
        if (overhang > 0) {
          previousRight = (startMeasure.getVFStave() as any).getX() + overhang;
          margin = marking.render_options.text_margin_right;
        }
      }
    }
    if (previousRight === undefined) {
      return undefined;
    }
    const startX: number = vfPedal.startNote.getAbsoluteX();
    // the Ped. glyph is drawn 10px left of its x
    const depressLeft: number = startX + (vfPedal.DepressXOffset ?? 0) - 10;
    const minDepressLeft: number = previousRight + margin;
    if (depressLeft < minDepressLeft) {
      vfPedal.DepressXOffset = minDepressLeft + 10 - startX;
    }
    return minDepressLeft;
  }

  /** The * of a short pedal stays a text margin right of its own Ped. (an x rule like the one above): the Ped. is drawn
   *  at the start note and the * at the end note, or right-aligned before the barline for a release at the stave end,
   *  so a release one note later or a Ped. on the last note was drawn over the Ped. (Schumann, Myrthen 24 m14). Only
   *  within one measure, as above; a change keeps its own place. Where the * would run into the barline, the Ped. makes
   *  room to its left instead, up to the start of the notes or previousEndX, the mark before it (Strauss, Allerseelen
   *  m43: a pedal under the one chord of a narrow last measure). Same as osmd-dart. */
  private keepPedalReleaseRightOfItsDepress(vfPedal: VexFlowPedal, previousEndX: number): void {
    if (vfPedal.pedalSymbol !== MusicSymbol.PEDAL_SYMBOL || vfPedal.ChangeEnd || !vfPedal.startNote || !vfPedal.endNote ||
        vfPedal.getPedal.ReleaseOnly || // no Ped. of its own
        vfPedal.startVfVoiceEntry?.parentStaffEntry?.parentMeasure !== vfPedal.endVfVoiceEntry?.parentStaffEntry?.parentMeasure) {
      return;
    }
    const marking: any = vfPedal.getPedalMarking();
    const margin: number = marking.render_options.text_margin_right;
    const depressLeft: number = VexFlowMusicSheetCalculator.pedalDepressLeft(vfPedal);
    let minReleaseLeft: number = depressLeft +
      VexFlowMusicSheetCalculator.pedalDepressGlyphWidth(marking) + margin;
    const endX: number = vfPedal.endNote.getAbsoluteX();
    // the * glyph is drawn 2px left of its x
    if (vfPedal.getPedal.EndsStave) {
      // where drawText right-aligns it before the stave end
      const atStaveEnd: number = (vfPedal.endNote.getStave() as any).getNoteEndX() + (marking.endStaveAddedWidth || 0) -
        margin - VexFlowMusicSheetCalculator.pedalReleaseGlyphWidth(marking);
      if (atStaveEnd < minReleaseLeft) {
        vfPedal.ReleaseXOffset = minReleaseLeft + 2 - endX;
        vfPedal.ReleaseAfterDepress = true;
      }
      return;
    }
    if (endX + (vfPedal.ReleaseXOffset ?? 0) - 2 < minReleaseLeft) {
      if (!vfPedal.ChangeBegin && !vfPedal.getPedal.BeginsStave) {
        const measure: GraphicalMeasure = vfPedal.endVfVoiceEntry.parentStaffEntry.parentMeasure;
        const leftmost: number = Math.max((measure as VexFlowMeasure).getVFStave().getNoteStartX(), previousEndX ?? -Infinity);
        const shift: number = Math.min(minReleaseLeft + 2 - this.pedalReleaseBeforeBarlineX(vfPedal, measure), depressLeft - leftmost);
        if (shift > 0) {
          vfPedal.DepressXOffset = (vfPedal.DepressXOffset ?? 0) - shift;
          minReleaseLeft -= shift;
        }
      }
      vfPedal.ReleaseXOffset = minReleaseLeft + 2 - endX;
    }
  }

  /** Where the Ped. glyph of a symbol pedal starts (drawn 10px left of its x, a change CHANGE_GAP right of it). */
  private static pedalDepressLeft(vfPedal: VexFlowPedal): number {
    const anchor: number = vfPedal.startNote.getAbsoluteX() + (vfPedal.DepressXOffset ?? 0);
    return vfPedal.ChangeBegin ? anchor + 3 : anchor - 10;
  }

  private static pedalDepressGlyphWidth(marking: any): number {
    return marking.constructor.depressGlyphWidth ? marking.constructor.depressGlyphWidth(marking.render_options.glyph_point_size) : 20;
  }

  private static pedalReleaseGlyphWidth(marking: any): number {
    return marking.constructor.releaseGlyphWidth ? marking.constructor.releaseGlyphWidth(marking.render_options.glyph_point_size) : 10;
  }

  /** OSMD-unit x where the release mark of a symbol pedal (its *) starts: the interpolated release, the stave end,
   *  or the end note. */
  /** The x of a box in a staffline (its relative positions up to the staffline), whatever its absolute position was last
   *  computed from. */
  private static xInStaffLine(box: BoundingBox, staffLine: StaffLine): number {
    let x: number = 0;
    for (let current: BoundingBox = box; current && current !== staffLine.PositionAndShape; current = current.Parent) {
      x += current.RelativePosition.x;
    }
    return x;
  }

  private pedalReleaseStartX(vfPedal: VexFlowPedal, endBbox: BoundingBox, marginXOffset: number, staffLine: StaffLine): number {
    if (vfPedal.ReleaseXOffset !== undefined && (!vfPedal.getPedal.EndsStave || vfPedal.ReleaseAfterDepress)) {
      return VexFlowMusicSheetCalculator.xInStaffLine(endBbox, staffLine) + vfPedal.ReleaseXOffset / unitInPixels - marginXOffset;
    }
    if (vfPedal.getPedal.EndsStave && vfPedal.endVfVoiceEntry) {
      const measureBox: BoundingBox = vfPedal.endVfVoiceEntry.parentStaffEntry.parentMeasure.PositionAndShape;
      return VexFlowMusicSheetCalculator.xInStaffLine(measureBox, staffLine) + measureBox.Size.width - marginXOffset - 1.5;
    }
    return VexFlowMusicSheetCalculator.xInStaffLine(endBbox, staffLine) - marginXOffset;
  }

  /** Finds the first staffline measure with a note that can anchor an expression. */
  protected findFirstStafflineMeasure(staffline: StaffLine): GraphicalMeasure {
    return this.findBoundaryNoteEntry(staffline.Measures)?.parentMeasure;
  }

  protected calculateSinglePedal(sourceMeasure: SourceMeasure, multiExpression: MultiExpression, measureIndex: number, staffIndex: number): void {
    // calculate absolute Timestamp and startStaffLine (and EndStaffLine if needed)
    const pedal: Pedal = multiExpression.PedalStart;

    const startTimeStamp: Fraction = pedal.ParentStartMultiExpression.Timestamp;
    const endTimeStamp: Fraction = pedal.ParentEndMultiExpression?.Timestamp;

    const minMeasureToDrawIndex: number = this.rules.MinMeasureToDrawIndex;
    const maxMeasureToDrawIndex: number = this.rules.MaxMeasureToDrawIndex;

    let startStaffLine: StaffLine = this.graphicalMusicSheet.MeasureList[measureIndex][staffIndex].ParentStaffLine;
    if (!startStaffLine) { // fix for rendering range set. all of these can probably be done cleaner.
      startStaffLine = this.graphicalMusicSheet.MeasureList[minMeasureToDrawIndex][staffIndex].ParentStaffLine;
    }
    let endMeasure: GraphicalMeasure = undefined;
    if (pedal.ParentEndMultiExpression) {
      endMeasure = this.graphicalMusicSheet.getGraphicalMeasureFromSourceMeasureAndIndex(pedal.ParentEndMultiExpression.SourceMeasureParent,
                                                                                          staffIndex);
    } else {
      //return; // also possible: don't handle faulty pedal without end
      endMeasure = this.graphicalMusicSheet.getLastGraphicalMeasureFromIndex(staffIndex, true); // get last rendered measure
    }
    if (!endMeasure) { return; }
    // the indices, not the measure number: with a pickup measure, that is the index, so a line starting in the first measure
    //   drawn was cut off and one ending right after the last measure drawn wasn't drawn; and it can repeat, see calculateRehearsalMark()
    const endIsClipped: boolean = endMeasure.parentSourceMeasure.measureListIndex > maxMeasureToDrawIndex;
    if (endIsClipped) { // ends in measure not rendered
      endMeasure = this.graphicalMusicSheet.getLastGraphicalMeasureFromIndex(staffIndex, true);
      if (!endMeasure || endMeasure.staffEntries.length === 0) {
        return;
      }
    }
    let startMeasure: GraphicalMeasure = undefined;
    if (pedal.ParentEndMultiExpression) {
      startMeasure = this.graphicalMusicSheet.getGraphicalMeasureFromSourceMeasureAndIndex(pedal.ParentStartMultiExpression.SourceMeasureParent,
        staffIndex);
    } else {
      startMeasure = this.graphicalMusicSheet.getGraphicalMeasureFromSourceMeasureAndIndex(
        pedal.ParentStartMultiExpression.SourceMeasureParent,
        staffIndex);
      if (!startMeasure) {
        startMeasure = this.graphicalMusicSheet.MeasureList[minMeasureToDrawIndex][staffIndex]; // first rendered measure
      }
      //console.log("no end multi expression for start measure " + startMeasure.MeasureNumber);
    }
    if (!startMeasure) { return; }
    const startIsClipped: boolean = startMeasure.parentSourceMeasure.measureListIndex < minMeasureToDrawIndex;
    if (startIsClipped) { // starts before range of measures selected to render
      startMeasure = this.graphicalMusicSheet.MeasureList[minMeasureToDrawIndex][staffIndex]; // first rendered measure
      if (!startMeasure) { return; }
      startStaffLine = startMeasure.ParentStaffLine;
    }

    if (startMeasure.parentSourceMeasure.measureListIndex < minMeasureToDrawIndex ||
        startMeasure.parentSourceMeasure.measureListIndex > maxMeasureToDrawIndex ||
        endMeasure.parentSourceMeasure.measureListIndex < minMeasureToDrawIndex ||
        endMeasure.parentSourceMeasure.measureListIndex > maxMeasureToDrawIndex) {
      // completely out of drawing range, don't draw anything
      return;
    }

    let endStaffLine: StaffLine = endMeasure.ParentStaffLine;
    if (!endStaffLine) {
      endStaffLine = startStaffLine;
    }
    if (endMeasure && startStaffLine && endStaffLine) {
      let openEnd: boolean = false;
      const startNoteMeasures: GraphicalMeasure[] = startIsClipped ? startStaffLine.Measures : [startMeasure];
      const endNoteMeasures: GraphicalMeasure[] = endIsClipped ? endStaffLine.Measures : [endMeasure];
      if (startStaffLine !== endStaffLine || endIsClipped) {
        openEnd = true;
      }
      // calculate GraphicalPedal and RelativePositions
      const graphicalPedal: VexFlowPedal = new VexFlowPedal(pedal, startStaffLine.PositionAndShape, false, openEnd);
      if (startIsClipped) {
        // pressed at the first note of the drawn range, where playing starts: no change notch, the change is before the range
        graphicalPedal.ChangeBegin = false;
      }
      if (endIsClipped) {
        // it goes on after the drawn range: draw its end like that of a pedal going on in the next system
        graphicalPedal.ChangeEnd = false;
        if (graphicalPedal.pedalSymbol === MusicSymbol.PEDAL_SYMBOL) {
          graphicalPedal.ReleaseText = " ";
        }
      }
      graphicalPedal.setEndsStave(endMeasure, endTimeStamp); // unfortunately this can't already be checked in ExpressionReader
      // calculate RelativePosition
      // (a clipped start or end lies in a measure that isn't drawn: the first or last note of the drawn range)
      let startStaffEntry: GraphicalStaffEntry = startIsClipped ? undefined : startMeasure.findGraphicalStaffEntryFromTimestamp(startTimeStamp);
      // The depress between two staff entries (a start at a time only the other staff plays): anchor it at the entry
      //   before it and interpolate its x by time, instead of jumping to the measure's first entry.
      let depressAnchor: PedalReleaseAnchor = undefined;
      if (!startStaffEntry && !startIsClipped && startTimeStamp.RealValue > 0 &&
          startTimeStamp.lt(startMeasure.parentSourceMeasure.Duration)) {
        depressAnchor = this.findPedalReleaseAnchor(startMeasure, startTimeStamp);
        if (depressAnchor) {
          startStaffEntry = depressAnchor.entry;
        }
      }
      if (!this.hasVexFlowNote(startStaffEntry)) { // fix for rendering range set
        startStaffEntry = this.findBoundaryNoteEntry(startNoteMeasures);
        depressAnchor = undefined;
      }
      let endStaffEntry: GraphicalStaffEntry = endIsClipped ? undefined : endMeasure.findGraphicalStaffEntryFromTimestamp(endTimeStamp);
      // The release between two staff entries (a stop with an offset, or at a time only the other staff plays):
      //   anchor it at the entry before it and interpolate its x by time, instead of jumping to the measure's last entry.
      let releaseAnchor: PedalReleaseAnchor = undefined;
      if (!endStaffEntry && endTimeStamp && !endIsClipped && endTimeStamp.lt(endMeasure.parentSourceMeasure.Duration)) {
        releaseAnchor = this.findPedalReleaseAnchor(endMeasure, endTimeStamp);
        if (releaseAnchor) {
          endStaffEntry = releaseAnchor.entry;
        }
      }
      if (!this.hasVexFlowNote(endStaffEntry)) { // fix for rendering range set
        endStaffEntry = this.findBoundaryNoteEntry(endNoteMeasures, true);
        // TODO can be undefined if no notes in end measure
        releaseAnchor = undefined;
      }
      // The next pedal starts exactly where this one ends (a sign pedal closed by the next Ped. in the reader):
      //   the next Ped. is the release, as engraved, so no * is drawn. An explicit stop+start at one time is a
      //   change (ChangeEnd) and keeps its *. A stop with sign="no" draws no * either, nor does the last pedal of a
      //   part without any stop: it is held to the end, as engraved (no * after the final Ped. in the source;
      //   Schumann Op.47 I m311–355).
      const nextPedalAtEnd: Pedal = pedal.ParentEndMultiExpression?.PedalStart;
      const hideRelease: boolean = graphicalPedal.pedalSymbol === MusicSymbol.PEDAL_SYMBOL &&
        (pedal.ReleaseHidden || !pedal.ParentEndMultiExpression ||
          nextPedalAtEnd !== undefined && nextPedalAtEnd !== pedal && !pedal.ChangeEnd);
      if (!graphicalPedal.setStartNote(startStaffEntry)){
        return;
      }
      // A Ped. at a staff entry of only rests is drawn at the other staff's note at its time, as the * between two entries
      //   (otherStaffEntryAtTime()): a whole-measure rest is centered, so the Ped. at the start of a measure with an empty
      //   left hand was drawn in the middle of it (Enesco, Concertstück piano m68·69·185).
      const restAnchor: GraphicalStaffEntry = !depressAnchor && !startIsClipped && graphicalPedal.pedalSymbol === MusicSymbol.PEDAL_SYMBOL &&
        startStaffEntry.hasOnlyRests() && startStaffEntry.relInMeasureTimestamp?.Equals(startTimeStamp) ?
        this.otherStaffEntryAtTime(startMeasure, startTimeStamp) : undefined;
      const restAnchorNote: Vex.Flow.StemmableNote = (restAnchor?.graphicalVoiceEntries
        .find(gve => (gve as VexFlowVoiceEntry).vfStaveNote) as VexFlowVoiceEntry)?.vfStaveNote;
      if (restAnchorNote) {
        graphicalPedal.DepressXOffset = restAnchorNote.getAbsoluteX() - graphicalPedal.startNote.getAbsoluteX();
      } else {
        graphicalPedal.setBeginsStave(graphicalPedal.startNote.isRest(), startTimeStamp);
      }
      if (depressAnchor && depressAnchor.entry === startStaffEntry) {
        graphicalPedal.DepressXOffset = this.interpolatedPedalAnchorOffset(graphicalPedal.startNote, depressAnchor, startMeasure);
      }
      if (pedal.ReleaseOnly) {
        graphicalPedal.DepressText = " "; // the * of a stop that closed nothing: no Ped.
      } else if (pedal.RelativeX) {
        // <pedal relative-x> of the start (tenths = VexFlow px at unitInPixels 10), as engraved
        graphicalPedal.DepressXOffset = (graphicalPedal.DepressXOffset ?? 0) + pedal.RelativeX * unitInPixels / 10;
      }
      const previousPedalEndX: number = this.keepPedalDepressRightOfPreviousRelease(graphicalPedal, startStaffLine);

      if (endStaffLine !== startStaffLine) {
        if(graphicalPedal.pedalSymbol === MusicSymbol.PEDAL_SYMBOL){
          // this part draws no * (" "): it ends at the last note of its system, not at the end note in another system,
          //   which a later renderNext() batch can move after this system is drawn
          graphicalPedal.setEndNote(this.findBoundaryNoteEntry(startStaffLine.Measures, true) ?? endStaffEntry);
          graphicalPedal.setEndMeasure(endMeasure);
          graphicalPedal.ReleaseText = " ";
          graphicalPedal.CalculateBoundingBox();
          this.calculatePedalSkyBottomLine(graphicalPedal, startStaffLine);

          if (this.rules.RenderPedalContinuationSign) {
            // the systems in between, where the pedal is held throughout: no signs but (Ped.) at their start
            for (let i: number = startStaffLine.ParentMusicSystem.Id + 1; i < endStaffLine.ParentMusicSystem.Id; i++) {
              const staffline: StaffLine = this.musicSystems[i]?.StaffLines.find(line => line.ParentStaff.idInMusicSheet === staffIndex);
              const firstNoteInBetween: GraphicalStaffEntry = staffline ? this.findBoundaryNoteEntry(staffline.Measures) : undefined;
              if (!firstNoteInBetween) {
                continue; // nothing on this staff in this system
              }
              const pedalInBetween: VexFlowPedal = new VexFlowPedal(pedal, staffline.Measures[0].PositionAndShape);
              pedalInBetween.setStartNote(firstNoteInBetween);
              pedalInBetween.setEndNote(this.findBoundaryNoteEntry(staffline.Measures, true));
              pedalInBetween.setEndMeasure(CollectionUtil.getLastElement(staffline.Measures));
              pedalInBetween.DepressText = " ";
              pedalInBetween.ReleaseText = " ";
              pedalInBetween.ContinuesFromSystemBefore = true;
              staffline.Pedals.push(pedalInBetween);
              pedalInBetween.CalculateBoundingBox();
              this.calculatePedalSkyBottomLine(pedalInBetween, staffline);
            }
          }

          const nextPedalFirstMeasure: GraphicalMeasure = endStaffLine.Measures[0];
          // pedal starts on the first measure
          const nextPedal: VexFlowPedal = new VexFlowPedal(pedal, nextPedalFirstMeasure.PositionAndShape);
          graphicalPedal.setEndsStave(endMeasure, endTimeStamp);
          // (the first measure of the system can have nothing on this staff, e.g. a measure of only grace notes on another
          //   staff, split off to break the system)
          const firstNote: GraphicalStaffEntry = this.findBoundaryNoteEntry(endStaffLine.Measures);
          if(!nextPedal.setStartNote(firstNote)){
            return;
          }
          nextPedal.setEndNote(endStaffEntry);
          nextPedal.setEndMeasure(endMeasure);
          nextPedal.ReleaseXOffset = this.interpolatedPedalReleaseXOffset(nextPedal, releaseAnchor, endMeasure, false);
          this.applyPedalReleaseRelativeX(nextPedal);
          if (hideRelease) {
            nextPedal.ReleaseText = " ";
          }
          graphicalPedal.setEndMeasure(endMeasure);
          endStaffLine.Pedals.push(nextPedal);
          nextPedal.CalculateBoundingBox();
          nextPedal.DepressText = " ";
          nextPedal.ContinuesFromSystemBefore = true;
          nextPedal.ReleasedAtSystemStart = !endIsClipped && firstNote === endStaffEntry;
          if (endIsClipped) {
            nextPedal.ReleaseText = " ";
          }
          this.calculatePedalSkyBottomLine(nextPedal, endStaffLine);
        } else {
          let lastMeasureOfFirstShift: GraphicalMeasure = this.findLastStafflineMeasure(startStaffLine);
          if (lastMeasureOfFirstShift === undefined) { // TODO handle this case correctly (when drawUpToMeasureNumber etc set)
            lastMeasureOfFirstShift = endMeasure;
          }
          const lastNoteOfFirstShift: GraphicalStaffEntry = this.findBoundaryNoteEntry([lastMeasureOfFirstShift], true);
          graphicalPedal.setEndNote(lastNoteOfFirstShift);
          graphicalPedal.setEndMeasure(endMeasure);
          graphicalPedal.ChangeEnd = false;

          const systemsInBetweenCount: number = endStaffLine.ParentMusicSystem.Id - startStaffLine.ParentMusicSystem.Id;
          if (systemsInBetweenCount > 0) {
            //Loop through the stafflines in between to the end
            let currentCount: number = 1;
            for (let i: number = startStaffLine.ParentMusicSystem.Id; i < endStaffLine.ParentMusicSystem.Id; i++) {
              const nextPedalMusicSystem: MusicSystem = this.musicSystems[i + 1];
              const nextPedalStaffline: StaffLine = nextPedalMusicSystem.StaffLines.find(
                (staffLine: StaffLine): boolean => staffLine.ParentStaff.idInMusicSheet === staffIndex);
              if (!nextPedalStaffline) {
                continue;
              }
              const measuresWithEntries: GraphicalMeasure[] = nextPedalStaffline.Measures.filter(
                (measure: GraphicalMeasure): boolean => measure.staffEntries.length > 0);
              if (measuresWithEntries.length === 0) {
                continue;
              }
              const nextPedalFirstMeasure: GraphicalMeasure = measuresWithEntries[0];
              let nextOpenEnd: boolean = false;
              let nextChangeEndFromParent: boolean = false;
              if (currentCount < systemsInBetweenCount || endIsClipped) {
                nextOpenEnd = true;
              } else {
                nextChangeEndFromParent = true;
              }
              currentCount++;
              // pedal starts on the first measure
              const nextPedal: VexFlowPedal = new VexFlowPedal(pedal, nextPedalFirstMeasure.PositionAndShape, true, nextOpenEnd);
              graphicalPedal.setEndsStave(endMeasure, endTimeStamp);
              nextPedal.ChangeBegin = false;
              if(nextChangeEndFromParent){
                nextPedal.ChangeEnd = pedal.ChangeEnd;
              } else {
                nextPedal.ChangeEnd = false;
              }
              let nextPedalLastMeasure: GraphicalMeasure = this.findLastStafflineMeasure(nextPedalStaffline);
              if (!nextPedalLastMeasure) {
                // nothing on this staff in this system (e.g. a measure of only grace notes on another staff, split off to
                //   break the system): the pedal is held through it, with no note to draw a line from.
                continue;
              }
              // (the first measure of the system can have nothing on this staff, like the system above)
              const firstNote: GraphicalStaffEntry = this.findBoundaryNoteEntry(nextPedalStaffline.Measures);
              let lastNote: GraphicalStaffEntry = this.findBoundaryNoteEntry([nextPedalLastMeasure], true);

              //If the end measure's staffline is the ending staffline, this endMeasure is the end of the pedal
              if (endMeasure.ParentStaffLine === nextPedalStaffline) {
                nextPedalLastMeasure = endMeasure;
                nextPedal.setEndMeasure(endMeasure);
                lastNote = endStaffEntry;
                nextPedal.ReleaseXOffset = this.interpolatedPedalReleaseXOffset(nextPedal, releaseAnchor, endMeasure, false, lastNote);
                this.applyPedalReleaseRelativeX(nextPedal);
              } else {
                nextPedal.setEndMeasure(nextPedalLastMeasure);
              }
              if(!nextPedal.setStartNote(firstNote)){
                break;
              }
              nextPedal.setEndNote(lastNote);
              nextPedal.ContinuesFromSystemBefore = true;
              nextPedal.ReleasedAtSystemStart = !nextOpenEnd && firstNote === lastNote;
              graphicalPedal.setEndMeasure(endMeasure);
              nextPedalStaffline.Pedals.push(nextPedal);
              nextPedal.CalculateBoundingBox();
              this.calculatePedalSkyBottomLine(nextPedal, nextPedalStaffline);
            }
          }
          graphicalPedal.CalculateBoundingBox();
          this.calculatePedalSkyBottomLine(graphicalPedal, startStaffLine);
        }
      } else {
        graphicalPedal.setEndNote(endStaffEntry);
        graphicalPedal.setEndMeasure(endMeasure);
        // (a release-only pedal has no Ped. of its own to keep the * right of)
        graphicalPedal.ReleaseXOffset = this.interpolatedPedalReleaseXOffset(graphicalPedal, releaseAnchor, endMeasure, !pedal.ReleaseOnly);
        this.applyPedalReleaseRelativeX(graphicalPedal);
        if (hideRelease) {
          graphicalPedal.ReleaseText = " ";
        } else {
          this.keepPedalReleaseRightOfItsDepress(graphicalPedal, previousPedalEndX);
        }
        graphicalPedal.CalculateBoundingBox();
        this.calculatePedalSkyBottomLine(graphicalPedal, startStaffLine);
      }
      startStaffLine.Pedals.push(graphicalPedal);
    } else {
      log.warn("End measure or staffLines for pedal are undefined! This should not happen!");
    }
  }

  protected calculateSingleWavyLine(sourceMeasure: SourceMeasure, multiExpression: MultiExpression, measureIndex: number, staffIndex: number): void {
    // calculate absolute Timestamp and startStaffLine (and EndStaffLine if needed)
    const wavyLine: WavyLine = multiExpression.WavyLineStart;

    const startTimeStamp: Fraction = wavyLine.ParentStartMultiExpression.Timestamp;
    const endTimeStamp: Fraction = wavyLine.ParentEndMultiExpression?.Timestamp;

    const minMeasureToDrawIndex: number = this.rules.MinMeasureToDrawIndex;
    const maxMeasureToDrawIndex: number = this.rules.MaxMeasureToDrawIndex;

    let startStaffLine: StaffLine = this.graphicalMusicSheet.MeasureList[measureIndex][staffIndex].ParentStaffLine;
    if (!startStaffLine) { // fix for rendering range set. all of these can probably be done cleaner.
      startStaffLine = this.graphicalMusicSheet.MeasureList[minMeasureToDrawIndex][staffIndex].ParentStaffLine;
    }
    let endMeasure: GraphicalMeasure = undefined;
    if (wavyLine.ParentEndMultiExpression) {
      endMeasure = this.graphicalMusicSheet.getGraphicalMeasureFromSourceMeasureAndIndex(wavyLine.ParentEndMultiExpression.SourceMeasureParent,
                                                                                          staffIndex);
    } else {
      endMeasure = this.graphicalMusicSheet.getLastGraphicalMeasureFromIndex(staffIndex, true); // get last rendered measure
    }
    // the indices, not the measure number: with a pickup measure, that is the index, so a line starting in the first measure
    //   drawn was cut off and one ending right after the last measure drawn wasn't drawn; and it can repeat, see calculateRehearsalMark()
    const endIsClipped: boolean = endMeasure.parentSourceMeasure.measureListIndex > maxMeasureToDrawIndex;
    if (endIsClipped) { // ends in measure not rendered
      endMeasure = this.graphicalMusicSheet.getLastGraphicalMeasureFromIndex(staffIndex, true);
    }
    // a line stopping on the note its trill resolves to, the first note of a later measure: it ends at the barline before it
    //   (wavyLineBarlineEnd)
    let endsAtBarline: boolean = false;
    if (!wavyLine.IsBracket && !endIsClipped) {
      const barlineEnd: GraphicalMeasure = this.wavyLineBarlineEnd(wavyLine, endMeasure, staffIndex);
      if (barlineEnd) {
        endMeasure = barlineEnd;
        endsAtBarline = true;
      }
    }
    let startMeasure: GraphicalMeasure = undefined;
    if (wavyLine.ParentEndMultiExpression) {
      startMeasure = this.graphicalMusicSheet.getGraphicalMeasureFromSourceMeasureAndIndex(wavyLine.ParentStartMultiExpression.SourceMeasureParent,
                                                                                            staffIndex);
    } else {
      startMeasure = this.graphicalMusicSheet.MeasureList[minMeasureToDrawIndex][staffIndex]; // first rendered measure
    }
    const startIsClipped: boolean = startMeasure.parentSourceMeasure.measureListIndex < minMeasureToDrawIndex;
    if (startIsClipped) { // starts before range of measures selected to render
      startMeasure = this.graphicalMusicSheet.MeasureList[minMeasureToDrawIndex][staffIndex]; // first rendered measure
      startStaffLine = startMeasure.ParentStaffLine;
    }

    if (startMeasure.parentSourceMeasure.measureListIndex < minMeasureToDrawIndex ||
        startMeasure.parentSourceMeasure.measureListIndex > maxMeasureToDrawIndex ||
        endMeasure.parentSourceMeasure.measureListIndex < minMeasureToDrawIndex ||
        endMeasure.parentSourceMeasure.measureListIndex > maxMeasureToDrawIndex) {
      // completely out of drawing range, don't draw anything
      return;
    }

    let endStaffLine: StaffLine = endMeasure.ParentStaffLine;
    if (!endStaffLine) {
      endStaffLine = startStaffLine;
    }
    if (wavyLine.IsBracket) {
      if (startStaffLine && !startIsClipped && !endIsClipped) {
        this.calculateWavyBracketPieces(wavyLine, startMeasure, endMeasure, startStaffLine, endStaffLine, staffIndex);
      }
      return;
    }
    if (endMeasure && startStaffLine && endStaffLine) {
      const graphicalWavyLine: VexFlowVibratoBracket = new VexFlowVibratoBracket(wavyLine, startStaffLine.PositionAndShape, startMeasure.ParentStaff.isTab);
      const startNoteMeasures: GraphicalMeasure[] = startIsClipped ? startStaffLine.Measures : [startMeasure];
      const endNoteMeasures: GraphicalMeasure[] = endIsClipped ? endStaffLine.Measures : [endMeasure];
      // calculate RelativePosition
      // (a clipped start or end lies in a measure that isn't drawn: the first or last note of the drawn range. The line goes on
      //   to the end of the measure from its last note there, like at the end of a system.)
      let startStaffEntry: GraphicalStaffEntry = startIsClipped ? undefined : startMeasure.findGraphicalStaffEntryFromTimestamp(startTimeStamp);
      // The depress between two staff entries (a start at a time only the other staff plays): anchor it at the entry
      //   before it and interpolate its x by time, instead of jumping to the measure's first entry.
      let depressAnchor: PedalReleaseAnchor = undefined;
      if (!startStaffEntry && !startIsClipped && startTimeStamp.RealValue > 0 &&
          startTimeStamp.lt(startMeasure.parentSourceMeasure.Duration)) {
        depressAnchor = this.findPedalReleaseAnchor(startMeasure, startTimeStamp);
        if (depressAnchor) {
          startStaffEntry = depressAnchor.entry;
        }
      }
      if (!this.hasVexFlowNote(startStaffEntry)) { // fix for rendering range set
        startStaffEntry = this.findBoundaryNoteEntry(startNoteMeasures);
        depressAnchor = undefined;
      }
      let endStaffEntry: GraphicalStaffEntry = endIsClipped ? undefined : endsAtBarline ? this.findBoundaryNoteEntry([endMeasure], true) :
        endMeasure.findGraphicalStaffEntryFromTimestamp(endTimeStamp);
      if (wavyLine.EndGraceVoiceEntry && !endIsClipped) {
        // it stops at a grace note: the staff entry that holds it, which a grace note after its main note (a Nachschlag)
        //   was moved to (its stop's timestamp is the main note's end)
        endStaffEntry = endMeasure.staffEntries.find((gse: GraphicalStaffEntry): boolean =>
          gse.graphicalVoiceEntries.some((gve: GraphicalVoiceEntry): boolean => gve.parentVoiceEntry === wavyLine.EndGraceVoiceEntry)
        ) ?? endStaffEntry;
      }
      if (!this.hasVexFlowNote(endStaffEntry)) { // fix for rendering range set
        endStaffEntry = this.findBoundaryNoteEntry(endNoteMeasures, true);
      }
      if (!graphicalWavyLine.setStartNote(startStaffEntry)) {
        return; // no start note found (e.g. no staff entries in the start measure), nothing to attach the wavy line to
      }

      if (endStaffLine !== startStaffLine) {
          let lastMeasureOfFirstShift: GraphicalMeasure = this.findLastStafflineMeasure(startStaffLine);
          if (lastMeasureOfFirstShift === undefined) { // e.g. when drawUpToMeasureNumber set, or no staffentries found above
            lastMeasureOfFirstShift = endMeasure;
          }
          const lastNoteOfFirstShift: GraphicalStaffEntry = this.findBoundaryNoteEntry([lastMeasureOfFirstShift], true);
          if (lastNoteOfFirstShift) {
            if (!graphicalWavyLine.setEndNote(lastNoteOfFirstShift)) {
              graphicalWavyLine.endNote = graphicalWavyLine.startNote;
              graphicalWavyLine.endVfVoiceEntry = graphicalWavyLine.startVfVoiceEntry;
            }
          }

          const systemsInBetweenCount: number = endStaffLine.ParentMusicSystem.Id - startStaffLine.ParentMusicSystem.Id;
          if (systemsInBetweenCount > 0) {
            for (let i: number = startStaffLine.ParentMusicSystem.Id; i < endStaffLine.ParentMusicSystem.Id; i++) {
              const nextWavyLineMusicSystem: MusicSystem = this.musicSystems[i + 1];
              let nextWavyLineStaffline: StaffLine; // not always = nextWavyLineMusicSystem.StaffLines[staffIndex], e.g. when first instrument invisible
              for (const staffline of nextWavyLineMusicSystem.StaffLines) {
                if (staffline.ParentStaff.idInMusicSheet === staffIndex) {
                  nextWavyLineStaffline = staffline;
                  break;
                }
              }
              if (!nextWavyLineStaffline) { // shouldn't happen
                continue;
              }
              const nextWavyLineFirstMeasure: GraphicalMeasure = nextWavyLineStaffline.Measures[0];
              // vibrato starts on the first measure
              const nextWavyLine: VexFlowVibratoBracket = new VexFlowVibratoBracket(wavyLine, nextWavyLineFirstMeasure.PositionAndShape,
                nextWavyLineStaffline.ParentStaff.isTab);
              // (the first measure of the system can have nothing on this staff, e.g. a measure of only grace notes on another
              //   staff, split off to break the system)
              const firstNote: GraphicalStaffEntry = this.findBoundaryNoteEntry(nextWavyLineStaffline.Measures);
              let lastNote: GraphicalStaffEntry = this.findBoundaryNoteEntry(nextWavyLineStaffline.Measures, true);
              //If the end measure's is the ending staffline, this endMeasure is the end of the wavy line
              if (endMeasure.ParentStaffLine === nextWavyLineStaffline) {
                lastNote = endStaffEntry;
              }

              if (!nextWavyLine.setStartNote(firstNote)) {
                continue; // no start note in this staffline (e.g. nothing on this staff in this system), skip only this segment
              }
              if (!nextWavyLine.setEndNote(lastNote)) {
                nextWavyLine.endNote = nextWavyLine.startNote;
                nextWavyLine.endVfVoiceEntry = nextWavyLine.startVfVoiceEntry;
              }
              if (endMeasure.ParentStaffLine === nextWavyLineStaffline && !endsAtBarline &&
                  this.stopWavyLineBeforeOwnTrill(nextWavyLine, wavyLine, staffIndex) &&
                  nextWavyLine.endVfVoiceEntry === nextWavyLine.startVfVoiceEntry) {
                continue; // the piece after the system break would begin at the note it ends in front of: nothing to draw
              }
              nextWavyLineStaffline.WavyLines.push(nextWavyLine);
              nextWavyLine.CalculateBoundingBox();
              this.calculateWavyLineSkyBottomLine(nextWavyLine.startVfVoiceEntry, nextWavyLine.endVfVoiceEntry, nextWavyLine, nextWavyLineStaffline);
            }
          }
          graphicalWavyLine.CalculateBoundingBox();
          this.calculateWavyLineSkyBottomLine(graphicalWavyLine.startVfVoiceEntry, graphicalWavyLine.endVfVoiceEntry, graphicalWavyLine, startStaffLine);
      } else {
        if (!graphicalWavyLine.setEndNote(endStaffEntry)) {
          graphicalWavyLine.endNote = graphicalWavyLine.startNote;
          graphicalWavyLine.endVfVoiceEntry = graphicalWavyLine.startVfVoiceEntry;
        }
        if (!endsAtBarline) {
          this.stopWavyLineBeforeOwnTrill(graphicalWavyLine, wavyLine, staffIndex);
        }
        if (wavyLine.ParentEndMultiExpression === wavyLine.ParentStartMultiExpression && !graphicalWavyLine.EndsAtGraceNote) {
          // it starts and stops at the same note, e.g. a trill line over one note from Dolet for Sibelius or MuseScore:
          //   trill-mark, wavy-line start and wavy-line stop
          graphicalWavyLine.coverEndNoteDuration();
        }
        graphicalWavyLine.CalculateBoundingBox();
        this.calculateWavyLineSkyBottomLine(graphicalWavyLine.startVfVoiceEntry, graphicalWavyLine.endVfVoiceEntry, graphicalWavyLine, startStaffLine);
      }
      startStaffLine.WavyLines.push(graphicalWavyLine);
    } else {
      log.warn("End measure or staffLines for wavy line are undefined! This should not happen!");
    }
  }
  /** Between a raised trill mark's baseline and the ink under it (a slur, a note), in units. */
  private static readonly wavyLineInkClearance: number = 0.25;

  /** The narrowest wavy line drawn, in units: one wave (VexFlowPatch vibratobracket.js MINIMUM_WIDTH, 8 px). */
  private static readonly wavyLineMinimumWidth: number = 0.8;
  /** Between a wavy bracket line under the staff and the ink over it, in units. */
  private static readonly wavyBracketBelowClearance: number = 0.5;

  /** The measure before the stop measure if a trill's wavy line ends at its barline: the trilled note goes on to that
   *  barline and the line stops on the first note of the next measure, which neither continues a tie nor starts a trill of its
   *  own (the note the trill resolves to; Mozart K.313
   *  I m208→209, m43→44, m87→88, Berwald Op.2 m15→16, m74→75). The line would otherwise cross the barline only to run over
   *  that note: after a system break a fragment of it at the start of the next system, and on one system raised over
   *  everything on that note (K.313 I m209: «Tutti» and f, 6 units), 81sabo bundle B5 11-07. Undefined otherwise (the line
   *  ends as before). */
  private wavyLineBarlineEnd(wavyLine: WavyLine, stopMeasure: GraphicalMeasure, staffIndex: number): GraphicalMeasure {
    const endExpression: MultiExpression = wavyLine.ParentEndMultiExpression;
    if (!endExpression || wavyLine.EndGraceVoiceEntry || endExpression.Timestamp.RealValue !== 0) {
      return undefined;
    }
    const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
    const stopIndex: number = sourceMeasures.indexOf(endExpression.SourceMeasureParent);
    const startIndex: number = sourceMeasures.indexOf(wavyLine.ParentStartMultiExpression.SourceMeasureParent);
    if (stopIndex <= 0 || startIndex < 0 || startIndex >= stopIndex) {
      return undefined;
    }
    const previous: GraphicalMeasure = this.graphicalMusicSheet.MeasureList[stopIndex - 1]?.[staffIndex];
    if (!previous || previous.staffEntries.length === 0 || !previous.ParentStaffLine) {
      return undefined;
    }
    const startTimestamp: Fraction = wavyLine.ParentStartMultiExpression.Timestamp;
    // the trilled note goes on to the barline. A line over several notes or measures keeps its stop, but not a trill's where
    //   a new system starts there: a fragment of it was left over the first note, like a mordent (Vitali, Chaconne m59→60).
    const trillBreaksSystem: boolean = !!stopMeasure.ParentStaffLine && previous.ParentStaffLine !== stopMeasure.ParentStaffLine &&
      !!this.graphicalMusicSheet.MeasureList[startIndex]?.[staffIndex]?.findGraphicalStaffEntryFromTimestamp(startTimestamp)
        ?.graphicalVoiceEntries.some(gve => VexFlowMusicSheetCalculator.startsOwnTrill(gve as VexFlowVoiceEntry));
    if (!trillBreaksSystem && stopIndex !== startIndex + 1) {
      return undefined;
    }
    const startEntry: GraphicalStaffEntry = previous.findGraphicalStaffEntryFromTimestamp(startTimestamp);
    if (!trillBreaksSystem && !this.startsAtTrillMark(wavyLine, staffIndex)) {
      return undefined; // a wavy line of its own, not a trill's: it is over the note it stops on (Bach, Cello Suite No. 5, Gigue m55-56)
    }
    const measureLength: number = previous.parentSourceMeasure.Duration.RealValue;
    const lastNotes: Note[] = [];
    for (const entry of trillBreaksSystem ? previous.staffEntries : startEntry ? [startEntry] : []) {
      for (const gve of entry.graphicalVoiceEntries) {
        if (!gve.parentVoiceEntry.IsGrace) {
          lastNotes.push(...gve.parentVoiceEntry.Notes.filter((note: Note): boolean =>
            entry.relInMeasureTimestamp.RealValue + note.Length.RealValue >= measureLength - 1e-9));
        }
      }
    }
    if (lastNotes.length === 0) {
      return undefined;
    }
    const firstEntry: GraphicalStaffEntry = stopMeasure.staffEntries[0];
    if (!firstEntry || firstEntry.relInMeasureTimestamp.RealValue !== 0) {
      return undefined;
    }
    const voiceEntries: VexFlowVoiceEntry[] = (firstEntry.graphicalVoiceEntries as VexFlowVoiceEntry[])
      .filter((gve: VexFlowVoiceEntry): boolean => !!gve.vfStaveNote && !gve.parentVoiceEntry.IsGrace);
    if (voiceEntries.length === 0) {
      return undefined;
    }
    for (const gve of voiceEntries) {
      if (VexFlowMusicSheetCalculator.startsOwnTrill(gve)) {
        return undefined;
      }
      for (const note of gve.parentVoiceEntry.Notes) {
        // A repeated pitch in the same voice carries the trill across the bar even without an explicit tie.
        if (lastNotes.some((n: Note): boolean => n.ParentVoiceEntry.ParentVoice === gve.parentVoiceEntry.ParentVoice &&
            !!n.Pitch?.OperatorEquals(note.Pitch))) {
          return undefined;
        }
        if (note.NoteTie && note.NoteTie.StartNote !== note) {
          return undefined; // the trilled note goes on into the stop note
        }
      }
    }
    return previous;
  }

  /** The pieces of a `<bracket line-type="wavy">` line (WavyLine.IsBracket), one per staff line from its start to its stop:
   *  from its start note (on the start line; the start of the staff line after a system break) to its stop time (on the end
   *  line; the end of the staff line before a break). A stop at a note's time ends in front of that note, a stop at the end of
   *  the measure (Sperger, Sonata for violone and basso, Adagio m12·14: offset 1920 of 1920) at the barline, a stop between
   *  notes at the end of the note before it. Under the staff, it goes under everything along it; over the staff, at the
   *  stave's top text position (a line without a trill mark, as before). 81sabo bundle B5 11-07. */
  private calculateWavyBracketPieces(wavyLine: WavyLine, startMeasure: GraphicalMeasure, endMeasure: GraphicalMeasure,
    startStaffLine: StaffLine, endStaffLine: StaffLine, staffIndex: number): void {
    const firstEntryFrom: (measure: GraphicalMeasure, timestamp: Fraction) => GraphicalStaffEntry =
      (measure: GraphicalMeasure, timestamp: Fraction): GraphicalStaffEntry =>
        measure.staffEntries.find((entry: GraphicalStaffEntry): boolean =>
          entry.relInMeasureTimestamp.RealValue >= timestamp.RealValue - 1e-9 && this.hasVexFlowNote(entry));
    for (let systemId: number = startStaffLine.ParentMusicSystem.Id; systemId <= endStaffLine.ParentMusicSystem.Id; systemId++) {
      const staffLine: StaffLine = systemId === startStaffLine.ParentMusicSystem.Id ? startStaffLine :
        systemId === endStaffLine.ParentMusicSystem.Id ? endStaffLine :
        this.musicSystems[systemId]?.StaffLines.find((line: StaffLine): boolean => line.ParentStaff.idInMusicSheet === staffIndex);
      if (!staffLine || staffLine.Measures.length === 0) {
        continue;
      }
      const isStartLine: boolean = staffLine === startStaffLine;
      const isEndLine: boolean = staffLine === endStaffLine;
      const firstMeasure: GraphicalMeasure = isStartLine ? startMeasure : staffLine.Measures[0];
      const lastMeasure: GraphicalMeasure = isEndLine ? endMeasure : staffLine.Measures[staffLine.Measures.length - 1];
      const startEntry: GraphicalStaffEntry = isStartLine ?
        firstEntryFrom(firstMeasure, wavyLine.ParentStartMultiExpression.Timestamp) :
        this.findBoundaryNoteEntry(staffLine.Measures);
      if (!startEntry) {
        continue;
      }
      const bracket: VexFlowVibratoBracket = new VexFlowVibratoBracket(wavyLine, staffLine.PositionAndShape, staffLine.ParentStaff.isTab);
      if (!bracket.setStartNote(startEntry)) {
        continue;
      }
      const lastEntryOf: GraphicalStaffEntry = this.findBoundaryNoteEntry([lastMeasure], true);
      let endEntry: GraphicalStaffEntry = undefined;
      let stopInFront: boolean = false;
      const endExpression: MultiExpression = wavyLine.ParentEndMultiExpression;
      if (isEndLine && endExpression) {
        const stop: Fraction = endExpression.Timestamp;
        if (stop.RealValue < lastMeasure.parentSourceMeasure.Duration.RealValue - 1e-9) {
          const at: GraphicalStaffEntry = lastMeasure.findGraphicalStaffEntryFromTimestamp(stop);
          if (at && at !== startEntry && this.hasVexFlowNote(at)) {
            endEntry = at;
            stopInFront = true;
          } else {
            const before: GraphicalStaffEntry[] = lastMeasure.staffEntries.filter((entry: GraphicalStaffEntry): boolean =>
              entry.relInMeasureTimestamp.RealValue < stop.RealValue && this.hasVexFlowNote(entry));
            endEntry = before[before.length - 1];
          }
        }
      }
      endEntry ??= lastEntryOf;
      if (!endEntry || !bracket.setEndNote(endEntry)) {
        continue;
      }
      if (stopInFront) {
        bracket.endInFrontOfEndNote();
      } else {
        bracket.setToEndOfStopStave(endEntry === lastEntryOf);
      }
      staffLine.WavyLines.push(bracket);
      bracket.CalculateBoundingBox();
      const startBox: BoundingBox = bracket.startVfVoiceEntry.PositionAndShape;
      const startX: number = startBox.AbsolutePosition.x + startBox.BorderLeft;
      const stopX: number = Math.max(this.wavyLineStopX(bracket, bracket.endVfVoiceEntry), startX + 0.5);
      const height: number = bracket.PositionAndShape.Size.height;
      const skyBottomLine: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
      if (wavyLine.Placement === PlacementEnum.Below) {
        const staffHeight: number = staffLine.StaffHeight;
        const lowest: number = skyBottomLine.getBottomLineMaxInRange(startX, stopX);
        const centre: number = Math.max(isFinite(lowest) ? lowest : staffHeight, staffHeight) +
          VexFlowMusicSheetCalculator.wavyBracketBelowClearance + height / 2;
        bracket.belowLine = centre;
        skyBottomLine.updateBottomLineInRange(startX, stopX, centre + height / 2);
      } else {
        const topTextPosition: number = bracket.startNote.getStave().options.top_text_position;
        skyBottomLine.updateSkyLineInRange(startX, stopX, -topTextPosition - 1 - height / 2);
      }
    }
  }

  /** Whether a voice entry starts a trill of its own: it has a trill mark. A wavy line that stops on such a note ends in
   *  front of it. */
  private static startsOwnTrill(voiceEntry: VexFlowVoiceEntry): boolean {
    return voiceEntry?.parentVoiceEntry?.OrnamentContainer?.GetOrnament === OrnamentEnum.Trill;
  }

  /** Whether the note that a wavy line starts at has the trill mark that the line goes on from. A line without one is no
   *  trill's: a wavy line over its notes, the last one too. */
  private startsAtTrillMark(wavyLine: WavyLine, staffIndex: number): boolean {
    const start: MultiExpression = wavyLine.ParentStartMultiExpression;
    return !!this.graphicalMusicSheet.getGraphicalMeasureFromSourceMeasureAndIndex(start.SourceMeasureParent, staffIndex)
      ?.findGraphicalStaffEntryFromTimestamp(start.Timestamp)
      ?.graphicalVoiceEntries.some(gve => VexFlowMusicSheetCalculator.startsOwnTrill(gve as VexFlowVoiceEntry));
  }

  /** The place of a wavy line of the lower of two voices that each have one (WavyLine.VoiceId): between the voices, over its
   *  own notes (Bach, Violin Sonata No. 2 BWV 1003, Grave m22). In staff spaces under the top line; undefined for the upper
   *  voice's line, a trill's, or where the voices leave no room: then the line goes over everything along it. */
  private wavyLineBetweenVoices(bracket: VexFlowVibratoBracket, staffLine: StaffLine): number {
    const line: WavyLine = bracket.getWavyLine;
    if (line.VoiceId === undefined || line.Placement === PlacementEnum.Below ||
        VexFlowMusicSheetCalculator.startsOwnTrill(bracket.startVfVoiceEntry)) {
      return undefined;
    }
    const first: GraphicalStaffEntry = bracket.startVfVoiceEntry.parentStaffEntry;
    const last: GraphicalStaffEntry = bracket.endVfVoiceEntry.parentStaffEntry;
    const entries: GraphicalStaffEntry[] = staffLine.Measures.reduce((all, measure) => all.concat(measure.staffEntries), []);
    let ownTop: number = Infinity;
    let othersBottom: number = -Infinity;
    for (const entry of entries.slice(entries.indexOf(first), entries.indexOf(last) + 1)) {
      for (const gve of entry.graphicalVoiceEntries as VexFlowVoiceEntry[]) {
        if (gve.parentVoiceEntry.IsGrace || !gve.vfStaveNote || gve.notes.every(note => note.sourceNote.isRest())) {
          continue;
        }
        // (key lines count from the ledger line under the staff: 5 is the top line)
        const lines: number[] = ((gve.vfStaveNote as any).getKeyProps() as { line: number }[]).map(key => 5 - key.line);
        if (gve.parentVoiceEntry.ParentVoice.VoiceId === line.VoiceId) {
          ownTop = Math.min(ownTop, ...lines.map(y => y - 0.5));
        } else {
          othersBottom = Math.max(othersBottom, ...lines.map(y => y + 0.5));
        }
      }
    }
    const room: number = ownTop - othersBottom;
    return isFinite(room) && room >= bracket.PositionAndShape.Size.height / 2 + VexFlowMusicSheetCalculator.wavyLineInkClearance ?
      (ownTop + othersBottom) / 2 : undefined;
  }

  /** Lets a bracket whose stop note starts a trill of its own end in front of that note (VexFlowVibratoBracket.stopBeforeEndNote).
   *  Not a line without a trill mark where it starts: it goes on over the stop note, under its mark (underEndTrillMark).
   *  A stop with no note at its time (at the barline) falls back to the measure's last note, which may be the trill's own:
   *  the stop has to be at the end note's time.
   *  @returns whether it does */
  private stopWavyLineBeforeOwnTrill(bracket: VexFlowVibratoBracket, wavyLine: WavyLine, staffIndex: number): boolean {
    const stopTimestamp: Fraction = wavyLine.ParentEndMultiExpression?.Timestamp;
    if (!stopTimestamp || wavyLine.ParentEndMultiExpression === wavyLine.ParentStartMultiExpression ||
        !VexFlowMusicSheetCalculator.startsOwnTrill(bracket.endVfVoiceEntry) ||
        Math.abs(bracket.endVfVoiceEntry.parentStaffEntry.relInMeasureTimestamp.RealValue - stopTimestamp.RealValue) > 1e-9) {
      return false;
    }
    if (!this.startsAtTrillMark(wavyLine, staffIndex)) {
      bracket.underEndTrillMark = true;
      return false;
    }
    bracket.stopBeforeEndNote = true;
    bracket.endInFrontOfEndNote();
    return true;
  }

  /** Where a wavy line that starts at startX ends: at its wavyLineStopX(), or over the grace notes in front of the next note
   *  where there is no room for a wave in front of them (VexFlowVibratoBracket.overNextGraceNotes). */
  private wavyLineStopXFrom(startX: number, vfVibratoBracket: VexFlowVibratoBracket, endVfVoiceEntry: VexFlowVoiceEntry): number {
    const stopX: number = this.wavyLineStopX(vfVibratoBracket, endVfVoiceEntry);
    if (!vfVibratoBracket.nextVfVoiceEntry?.vfStaveNote || vfVibratoBracket.stopBeforeEndNote || vfVibratoBracket.ToEndOfStopStave) {
      return stopX;
    }
    // (the line is drawn from the trill mark's width right of the notehead, which can be right of the mark's ink, centred over
    //   the notehead)
    const span: { start_x: number, stop_x: number } = (vfVibratoBracket.getVibratoBracket() as any).getSpan();
    const room: number = Math.min(stopX - startX, (span.stop_x - span.start_x) / unitInPixels);
    if (room >= VexFlowMusicSheetCalculator.wavyLineMinimumWidth) {
      return stopX;
    }
    vfVibratoBracket.overNextGraceNotes = true;
    return this.wavyLineStopX(vfVibratoBracket, endVfVoiceEntry);
  }

  /** Where a wavy line ends, in units (the VexFlowPatch vibratobracket.js stop). */
  private wavyLineStopX(vfVibratoBracket: VexFlowVibratoBracket, endVfVoiceEntry: VexFlowVoiceEntry): number {
    let stopX: number = undefined;
    if (vfVibratoBracket.stopBeforeEndNote) {
      // in front of the stop note's trill mark and modifiers (VexFlowPatch vibratobracket.js stopBeforeNoteX)
      const stopNote: Vex.Flow.StemmableNote = vfVibratoBracket.endNote;
      const measureX: number = endVfVoiceEntry.parentStaffEntry.parentMeasure.PositionAndShape.AbsolutePosition.x;
      stopX = measureX + ((Vex.Flow.VibratoBracket as any).stopBeforeNoteX(stopNote) - stopNote.getStave().getX()) / unitInPixels;
    } else if (vfVibratoBracket.ToEndOfStopStave) {
    //If the end of the line is the last note in the measure, go all the way to the end of the stave
      //vexflow backs off by 1 unit (10 pixels) from stave edge
      stopX = endVfVoiceEntry.parentStaffEntry.parentMeasure.PositionAndShape.AbsolutePosition.x +
        endVfVoiceEntry.parentStaffEntry.parentMeasure.PositionAndShape.BorderRight - 1;
    } else if (vfVibratoBracket.nextVfVoiceEntry && vfVibratoBracket.overNextGraceNotes) {
      // over the next note's grace notes (VexFlowPatch vibratobracket.js stopBeforeNextNoteX)
      const next: VexFlowVoiceEntry = vfVibratoBracket.nextVfVoiceEntry;
      stopX = next.parentStaffEntry.parentMeasure.PositionAndShape.AbsolutePosition.x +
        ((Vex.Flow.VibratoBracket as any).stopBeforeNextNoteX(next.vfStaveNote, true) - next.vfStaveNote.getStave().getX()) / unitInPixels;
    } else if (vfVibratoBracket.nextVfVoiceEntry) {
      //Up to the next note, in front of its modifiers (in its bounding box). Vexflow backs off by 0.5 units (5 pixels)
      const nextNoteBox: BoundingBox = vfVibratoBracket.nextVfVoiceEntry.PositionAndShape;
      stopX = nextNoteBox.AbsolutePosition.x + nextNoteBox.BorderLeft - 0.5;
    } else {
      stopX = endVfVoiceEntry.PositionAndShape.AbsolutePosition.x + endVfVoiceEntry.PositionAndShape.BorderRight;
      //Take into account in-staff clefs associated with the staff entry (they modify the bounding box position)
      const vfClefBefore: Vex.Flow.ClefNote = (endVfVoiceEntry.parentStaffEntry as VexFlowStaffEntry).vfClefBefore;
      if (vfClefBefore) {
        const clefWidth: number = vfClefBefore.getWidth() / 10;
        stopX += clefWidth;
      }
    }
    return stopX;
  }

  /** The wavy line's height and the skyline under it: a trill's line goes at its trill mark (through the middle of the mark),
   *  or higher where something along it is higher (then the staves' top text position moves up and the mark with it:
   *  VexFlow draws an ornament at min(getYForTopText(text_line), its note-relative place)).
   *
   *  The mark's height is its own ink (ornament.js layoutInk), not the skyline over it, which a measure number next to the
   *  mark set higher (Mozart K.313 III m263: the line went up to the number); a measure number under the line is raised over
   *  it instead, as over a slur (raiseMeasureNumbersOverWavyLine; Nielsen Op.57 m593·595, Viotti No.22 III m348, 81sabo
   *  bundle C 10-24). The line's VexFlow line is relative to the stave's top text position, which an earlier line on the
   *  stave can have raised: it is never lowered again, and the line at the mark takes it into account (Weber Op.74 III m237
   *  was drawn 8 units over its mark). */
  private calculateWavyLineSkyBottomLine(startVfVoiceEntry: VexFlowVoiceEntry, endVfVoiceEntry: VexFlowVoiceEntry,
    vfVibratoBracket: VexFlowVibratoBracket, parentStaffline: StaffLine): void {
    if (vfVibratoBracket.getWavyLine.Placement === PlacementEnum.Below) {
      this.calculateWavyLineBelow(startVfVoiceEntry, vfVibratoBracket.endNote?.getStave() ? endVfVoiceEntry : startVfVoiceEntry,
        vfVibratoBracket, parentStaffline);
      return;
    }
    // Vexflow draws the bracket from the stave of its start note (VibratoBracket.draw())
    const startStave: Vex.Flow.Stave = vfVibratoBracket.startNote.getStave();
    if (!vfVibratoBracket.endNote?.getStave()) { // e.g. if endNote undefined
      endVfVoiceEntry = startVfVoiceEntry;
      // TODO maybe not best way to handle this. sample/situation where value is undefined unclear.
    }
    vfVibratoBracket.belowLine = this.wavyLineBetweenVoices(vfVibratoBracket, parentStaffline);
    if (vfVibratoBracket.belowLine !== undefined) {
      return;
    }
    // The stave's top text position (VexFlow lines over the top line, negated in our units), which VexFlow draws the
    //   bracket's line from (VibratoBracket.draw()). It is left as it is: as upstream 2.3.0 (1a95f132), a line raised over
    //   something higher goes up by its line and takes its mark up by the mark's y_shift (raiseTrillMark()). Raising the
    //   top text position took every mark drawn from it along: a fermata on the end note
    //   (test_wavy_line_raised_end_note_fermata), and the 8va label over the line, which is placed by its own line as well
    //   (VexFlowOctaveShift.textPosition), sat on the mark (test_octaveshift_trill_line).
    const topTextPosition: number = startStave.options.top_text_position;
    let trillStartX: number = 0;
    let trillEndX: number = 0;
    // the trill mark's ink top and bottom, in staff-line units
    let trillTop: number = Infinity;
    let trillBottom: number = Infinity;
    // the mark's VexFlow text line: VexFlow draws it at min(getYForTopText(text_line), its note-relative place), so over a
    //   raised top text position a mark stacked over an articulation (text line 1.5, Weber Op.74 III m137·235) sits
    //   that much higher than one at line 0
    let trillTextLine: number = 0;
    // how far the mark's ink reaches over its glyph (an accidental mark or a fermata over the tr), in units
    let inkOverGlyph: number = 0;
    const TRILL_HEIGHT: number = 1.85;

    let startX: number = startVfVoiceEntry.PositionAndShape.AbsolutePosition.x + startVfVoiceEntry.PositionAndShape.BorderLeft;
    if (VexFlowMusicSheetCalculator.startsOwnTrill(startVfVoiceEntry)) {
      trillStartX = startX;
      //Width of trill mark
      startX += 2;
      trillEndX = startX;
      const ink: any = this.trillMarkInk(vfVibratoBracket.startNote);
      trillTextLine = ink?.textLine ?? 0;
      if (ink) {
        // the mark's ink where it was drawn: centred over the notehead it can reach past those 2
        const measureX: number = startVfVoiceEntry.parentStaffEntry.parentMeasure.PositionAndShape.AbsolutePosition.x;
        trillStartX = measureX + ink.left;
        trillEndX = measureX + ink.right;
        startX = Math.max(startX, trillEndX);
        // the ink is from the layout draw, without the raise over a slur decided after the slurs (slurClearanceYShift, px;
        //   Weber Op.74 III m237: the line was read 1.5 units under the mark drawn over its slur)
        // the glyph's own top: an accidental mark over the tr (Mozart K.313 I m137, ♮) or a fermata stacked over it is above
        //   the line's place (81sabo bundle B5 11-07)
        trillTop = (ink.glyphTop ?? ink.top) + (ink.slurClearanceYShift ?? 0) / unitInPixels;
        inkOverGlyph = Math.max(0, (ink.glyphTop ?? ink.top) - ink.top);
        // the nominal mark height: the line keeps its place under the mark's top, whatever the glyph's own descent
        trillBottom = trillTop + TRILL_HEIGHT;
      } else {
        //Since the trill mark is not managed or calculated by our bounding boxes, we have to get the location this way
        //Also at this point the skyline has already been updated with the trill mark.
        trillTop = parentStaffline.SkyBottomLineCalculator.getSkyLineMinInRange(trillStartX, trillEndX);
        trillBottom = trillTop + TRILL_HEIGHT;
      }
    }

    let stopX: number = this.wavyLineStopXFrom(startX, vfVibratoBracket, endVfVoiceEntry);
    if (stopX - startX < VexFlowMusicSheetCalculator.wavyLineMinimumWidth) {
      // no room for a wave between the mark and the next trill's (Saint-Saëns Op.61 m59: a 2 px piece drawn over the marks):
      //   nothing to draw (VexFlowVibratoBracket.noRoom), nothing to make room for
      vfVibratoBracket.noRoom = true;
      return;
    }

    stopX = Math.max(stopX, startX + 0.5);
    // measure numbers under the line move over it afterwards; a line ending in front of the next trill's note is not read
    //   under that note's mark and stem (the sky line's last sample reaches into them)
    // the sky line's samples at the mark's right edge still hold the mark's own top (getMinInRange floors the start): read
    //   from the second sample after it
    const headroomStart: number = trillTop !== Infinity ?
      Math.min((Math.floor(startX * this.rules.SamplingUnit) + 2) / this.rules.SamplingUnit, stopX) : startX;
    let headroom: number = this.skyLineMinIgnoringMeasureNumbers(parentStaffline, headroomStart,
      vfVibratoBracket.stopBeforeEndNote ? Math.max(stopX - 0.5, headroomStart) : stopX);
    // the stop note's trill mark goes over the line (Bach, Violin Sonata No. 2 BWV 1003, Grave m22): without it, that note's
    //   head and stem are what the line has to clear there
    const endMark: any = vfVibratoBracket.underEndTrillMark ? this.trillMarkInk(vfVibratoBracket.endNote) : undefined;
    const endMeasureX: number = endVfVoiceEntry.parentStaffEntry.parentMeasure.PositionAndShape.AbsolutePosition.x;
    if (endMark) {
      const stemTips: { topY: number, baseY: number } = (vfVibratoBracket.endNote as any).getStemExtents();
      const noteTop: number = (Math.min(stemTips.topY, stemTips.baseY) - vfVibratoBracket.endNote.getStave().getYForLine(0)) / unitInPixels;
      const room: number = 1 / this.rules.SamplingUnit;
      headroom = Math.min(noteTop,
        this.skyLineMinIgnoringMeasureNumbers(parentStaffline, headroomStart, Math.max(endMeasureX + endMark.left - room, headroomStart)));
    }
    if (headroom === Infinity) { // will cause Vexflow error
      return;
    }
    const height: number = vfVibratoBracket.PositionAndShape.Size.height;
    // the line at its mark: through the middle of the mark, which itself is at the stave's top text position where that was
    //   raised above the default
    const baselineAtMark: number = topTextPosition > 1 ? Math.min(-topTextPosition - trillTextLine, trillBottom) : trillBottom;
    const centreAtMark: number = baselineAtMark - (trillBottom - trillTop) / 2;
    // the middle of the line, in staff-line units
    let wavyCentre: number;
    // (no mark: always at the top text position, as before)
    const raiseBelow: number = trillTop !== Infinity ? centreAtMark + height / 2 + VexFlowMusicSheetCalculator.wavyLineInkClearance : Infinity;
    if (headroom < raiseBelow) {
      // something along the line is higher than the line at its mark (a slur under the mark ran through the line: Weber
      //   Op.74 III m80): the line goes one line over it and the mark up with it, its baseline clear of the ink under it (a
      //   slur's: Weber m166, the mark's lower stroke ran into the slur). `raised` is the top text position that would draw
      //   the mark there (at its text line over it) and the line at VexFlow line 1, as before upstream 2.3.0.
      let raised: number = Math.max(topTextPosition, -headroom + VexFlowMusicSheetCalculator.wavyLineInkClearance);
      // never under the mark's own place (a mark already high over a low obstacle: Weber Op.74 III m235·237 at 1024, the
      //   line went 0.5 units under the mark)
      if (trillBottom !== Infinity) {
        raised = Math.max(raised, -trillBottom - trillTextLine);
      }
      // the mark's bottom at its text line over that position, the line one line over the mark
      const raisedMarkBottom: number = -raised - trillTextLine;
      wavyCentre = raisedMarkBottom - 1;
      if (trillTop !== Infinity) {
        this.raiseTrillMark(vfVibratoBracket.startNote, startStave.getYForLine(raisedMarkBottom));
        //A decent enough approximation. Better than recalculating via Canvas or SVG sampling
        parentStaffline.SkyBottomLineCalculator.updateSkyLineInRange(trillStartX, trillEndX,
          raisedMarkBottom - (trillBottom - trillTop) - inkOverGlyph);
        // Over a row of bowings (articulation.js drawRow()) the mark is a text line lower than over them stacked, and the line
        //   can take it up again (over the termination of the trill: Stamitz, Viola Concerto in D, Op. 1 m267): the fingering
        //   over the mark goes up with it. As in osmd-dart.
        const startNote: any = vfVibratoBracket.startNote;
        if (startNote.getModifiers().some((modifier: any) => modifier.rowFollowers?.length > 0)) {
          const ink: { left: number, right: number, top: number, bottom: number } =
            { left: trillStartX, right: trillEndX, top: trillTop - inkOverGlyph, bottom: trillBottom };
          this.moveFingeringsWithMark(startVfVoiceEntry.parentStaffEntry.parentMeasure as VexFlowMeasure, parentStaffline, startNote,
                                      ink, trillBottom - raisedMarkBottom, true);
        }
      }
    } else {
      wavyCentre = centreAtMark;
    }
    // VexFlow draws the bracket at its line over the stave's top text position (getYForTopText(line))
    vfVibratoBracket.line = -wavyCentre - topTextPosition;
    //Update skyline to include height of the wavy line
    parentStaffline.SkyBottomLineCalculator.updateSkyLineInRange(startX, stopX, wavyCentre + 1 - height);
    vfVibratoBracket.OverStaffInk = { left: startX, right: stopX, top: wavyCentre - height / 2 };
    if (endMark) {
      const bottom: number = wavyCentre - height / 2 - VexFlowMusicSheetCalculator.wavyLineInkClearance;
      this.raiseTrillMark(vfVibratoBracket.endNote, vfVibratoBracket.endNote.getStave().getYForLine(bottom));
      parentStaffline.SkyBottomLineCalculator.updateSkyLineInRange(endMeasureX + endMark.left, endMeasureX + endMark.right,
                                                                   Math.min(endMark.top, bottom - (endMark.bottom - endMark.top)));
    }
    this.raiseMeasureNumbersOverWavyLine(parentStaffline, startX, stopX, wavyCentre - height / 2);
    // The tr to the left of the wave may itself cover a measure number.
    if (Number.isFinite(trillTop)) {
      this.raiseMeasureNumbersOverWavyLine(parentStaffline, trillStartX, trillEndX,
        Math.min(trillTop, wavyCentre - TRILL_HEIGHT / 2) - inkOverGlyph);
    }
  }

  /** The place of a trill's wavy line written under the staff (`<wavy-line placement="below">`): through the middle of its
   *  trill mark, which is under the staff with it, or lower with the mark where something along it reaches lower; a piece
   *  after a system break goes under everything along it (Vitali, Chaconne m59). */
  private calculateWavyLineBelow(startVfVoiceEntry: VexFlowVoiceEntry, endVfVoiceEntry: VexFlowVoiceEntry,
    vfVibratoBracket: VexFlowVibratoBracket, staffLine: StaffLine): void {
    const skyBottomLine: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
    const height: number = vfVibratoBracket.PositionAndShape.Size.height;
    let startX: number = startVfVoiceEntry.PositionAndShape.AbsolutePosition.x + startVfVoiceEntry.PositionAndShape.BorderLeft;
    let markInk: { left: number, top: number, right: number, bottom: number, slurClearanceYShift: number } = undefined;
    let measureX: number = 0;
    if (VexFlowMusicSheetCalculator.startsOwnTrill(startVfVoiceEntry)) {
      markInk = this.trillMarkInk(vfVibratoBracket.startNote, Vex.Flow.Modifier.Position.BELOW);
      measureX = startVfVoiceEntry.parentStaffEntry.parentMeasure.PositionAndShape.AbsolutePosition.x;
      startX = markInk ? Math.max(startX, measureX + markInk.right) : startX + 2;
    }
    let stopX: number = this.wavyLineStopXFrom(startX, vfVibratoBracket, endVfVoiceEntry);
    if (stopX - startX < VexFlowMusicSheetCalculator.wavyLineMinimumWidth) {
      vfVibratoBracket.noRoom = true;
      return;
    }
    stopX = Math.max(stopX, startX + 0.5);
    // (the samples at the mark's right edge still hold the mark's own bottom, see calculateWavyLineSkyBottomLine)
    const headroomStart: number = markInk ?
      Math.min((Math.floor(startX * this.rules.SamplingUnit) + 2) / this.rules.SamplingUnit, stopX) : startX;
    const lowest: number = skyBottomLine.getBottomLineMaxInRange(headroomStart, stopX);
    let centre: number = Math.max(isFinite(lowest) ? lowest : staffLine.StaffHeight, staffLine.StaffHeight) +
      VexFlowMusicSheetCalculator.wavyBracketBelowClearance + height / 2;
    if (markInk) {
      // (the ink is from the layout draw, without the drop under a slur)
      const drop: number = markInk.slurClearanceYShift / unitInPixels;
      const centreAtMark: number = (markInk.top + markInk.bottom) / 2 + drop;
      if (centre > centreAtMark) {
        const trill: any = ((vfVibratoBracket.startNote as any).modifiers ?? []).find((modifier: any) =>
          modifier?.type === "tr" && modifier.position === Vex.Flow.Modifier.Position.BELOW);
        trill?.setYShift((trill.y_shift ?? 0) + (centre - centreAtMark) * unitInPixels);
        skyBottomLine.updateBottomLineInRange(measureX + markInk.left, measureX + markInk.right,
                                              markInk.bottom + drop + centre - centreAtMark);
      }
      centre = Math.max(centre, centreAtMark);
    }
    vfVibratoBracket.belowLine = centre;
    skyBottomLine.updateBottomLineInRange(startX, stopX, centre + height / 2);
  }

  /** The ink of a note's trill mark as the layout drew it (ornament.js layoutInk), in units relative to its stave's left
   *  edge and top line, or undefined. */
  private trillMarkInk(note: Vex.Flow.StemmableNote, position: number = Vex.Flow.Modifier.Position.ABOVE):
    { left: number, top: number, right: number, bottom: number, glyphTop: number, slurClearanceYShift: number, textLine: number } {
    for (const modifier of (note as any).modifiers ?? []) {
      if (modifier?.type === "tr" && modifier.layoutInk && modifier.position === position) {
        const ink: any = modifier.layoutInk;
        return { left: ink.left / unitInPixels, top: ink.top / unitInPixels, right: ink.right / unitInPixels, bottom: ink.bottom / unitInPixels,
          glyphTop: ink.glyphTop !== undefined ? ink.glyphTop / unitInPixels : undefined,
          slurClearanceYShift: modifier.slurClearanceYShift ?? 0, textLine: modifier.text_line ?? 0 };
      }
    }
    return undefined;
  }

  /** Raises a note's trill mark (its tr ornament above the note) so that its bottom is at y (px, in its stave's
   *  coordinates), by its y_shift, as upstream 2.3.0 does (1a95f132): the stave's top text position, which places the other
   *  marks drawn from it too, stays. Never lowers it. The y_shift is restored before the next layout (calculateMeasureXLayout()). */
  private raiseTrillMark(note: Vex.Flow.StemmableNote, y: number): void {
    const trill: any = ((note as any)?.modifiers ?? []).find((modifier: any) =>
      modifier?.type === "tr" && modifier.position === Vex.Flow.Modifier.Position.ABOVE && modifier.getExtent);
    if (!trill) {
      return;
    }
    const bottom: number = trill.getExtent().bottom;
    if (y < bottom) {
      trill.setYShift((trill.y_shift ?? 0) + y - bottom);
    }
  }

  /** A staff line's bottom line as it was before its first pedal mark, by the bottom line array (a new layout makes a
   *  new one). */
  /** <pedal relative-x> of the stop (tenths = VexFlow px at unitInPixels 10): the * moves by it from where its time puts it,
   *  as the engraver placed it between two notes (Viotti No.22 I m45, III). A release right-aligned before the stave end
   *  moves from there (ReleaseAfterDepress: drawn at ReleaseXOffset). */
  private applyPedalReleaseRelativeX(vfPedal: VexFlowPedal): void {
    const relativeX: number = vfPedal.getPedal.ReleaseRelativeX;
    if (!relativeX || !vfPedal.endNote) {
      return;
    }
    const shift: number = relativeX * unitInPixels / 10;
    if (vfPedal.getPedal.EndsStave && !vfPedal.ReleaseAfterDepress) {
      const marking: any = vfPedal.getPedalMarking();
      const endX: number = vfPedal.endNote.getAbsoluteX();
      // where drawText right-aligns the * before the stave end (the glyph is drawn 2px left of its x)
      const atStaveEnd: number = (vfPedal.endNote.getStave() as any).getNoteEndX() + (marking.endStaveAddedWidth || 0) -
        marking.render_options.text_margin_right - VexFlowMusicSheetCalculator.pedalReleaseGlyphWidth(marking);
      vfPedal.ReleaseXOffset = atStaveEnd + 2 + shift - endX;
      vfPedal.ReleaseAfterDepress = true;
      return;
    }
    // The * stays before its measure's end (the next Ped. is after the barline): a relative-x past it took the * over the
    //   barline into the next measure's Ped. (Viotti No.22 III m84-85). The glyph is drawn 2px left of its x.
    const before: number = vfPedal.ReleaseXOffset ?? 0;
    const cap: number = (vfPedal.endNote.getStave() as any).getNoteEndX() -
      VexFlowMusicSheetCalculator.pedalReleaseGlyphWidth(vfPedal.getPedalMarking()) + 2 - vfPedal.endNote.getAbsoluteX();
    const moved: number = before + shift;
    vfPedal.ReleaseXOffset = shift > 0 && moved > cap ? Math.max(before, cap) : moved;
  }

  /** The x (in the staff line, units) where a bracket pedal's line stops: the stave end, the release, or before the end note
   *  (as calculatePedalSkyBottomLine() reads it). */
  private pedalBracketStopX(vfPedal: VexFlowPedal, endVfVoiceEntry: VexFlowVoiceEntry, endBbox: BoundingBox, marginXOffset: number,
                            parentStaffline: StaffLine): number {
    const xOf: (box: BoundingBox) => number = (box: BoundingBox): number => VexFlowMusicSheetCalculator.xInStaffLine(box, parentStaffline);
    const pedalMarking: any = vfPedal.getPedalMarking();
    const styles: any = Vex.Flow.PedalMarking.Styles;
    let stopX: number;
    if (pedalMarking.EndsStave) {
      if (endVfVoiceEntry) {
        const measureBox: BoundingBox = endVfVoiceEntry.parentStaffEntry.parentMeasure.PositionAndShape;
        stopX = xOf(measureBox) + measureBox.Size.width - marginXOffset;
      } else {
        stopX = xOf(endBbox) + endBbox.Size.width;
      }
    } else if (pedalMarking.style === styles.BRACKET_OPEN_END || pedalMarking.style === styles.BRACKET_OPEN_BOTH ||
               pedalMarking.style === styles.MIXED_OPEN_END) {
      stopX = xOf(endBbox) + endBbox.BorderRight - marginXOffset;
    } else if (vfPedal.ReleaseXOffset !== undefined) {
      stopX = xOf(endBbox) + vfPedal.ReleaseXOffset / unitInPixels;
    } else {
      stopX = xOf(endBbox) + endBbox.BorderLeft - marginXOffset;
    }
    const vfClefBefore: Vex.Flow.ClefNote = (endVfVoiceEntry?.parentStaffEntry as VexFlowStaffEntry)?.vfClefBefore;
    if (vfClefBefore) {
      stopX += vfClefBefore.getWidth() / 10;
    }
    return stopX;
  }

  /** A pedal with placement="above" (Schumann Op.47 IV m199–274, Viotti No.22 I·III: Ped. and * over the bass staff, as
   *  engraved): the mirror of calculatePedalSkyBottomLine(). Its marks clear the staff line's skyline as it was before the
   *  line's first pedal mark above, and the pedals above one staff line are kept level. VexFlow draws a mark's baseline at
   *  getYForBottomText(line + 3) = getYForLine(line + 3 + numLines): a line of -(3 + numLines) is the top staff line, lower
   *  values go up. The glyphs reach about 2 units above their baseline and the * 0.3 below it; a bracket's ticks rise its
   *  height above its line. Half a unit clear of the skyline. */
  private calculatePedalSkyLine(startVfVoiceEntry: VexFlowVoiceEntry, endVfVoiceEntry: VexFlowVoiceEntry,
                                vfPedal: VexFlowPedal, parentStaffline: StaffLine): void {
    const skyBottomLine: SkyBottomLineCalculator = parentStaffline.SkyBottomLineCalculator;
    const skyLine: number[] = skyBottomLine.SkyLine;
    let skyLineBeforePedals: number[] = VexFlowMusicSheetCalculator.skyLineBeforePedals.get(skyLine);
    if (!skyLineBeforePedals) {
      skyLineBeforePedals = skyLine.slice();
      VexFlowMusicSheetCalculator.skyLineBeforePedals.set(skyLine, skyLineBeforePedals);
    }
    const skyLineMinInRange: (start: number, end: number) => number = (start: number, end: number): number =>
      skyBottomLine.getMinInRangeOf(skyLineBeforePedals, Math.min(start, end), Math.max(start, end));
    const xOf: (box: BoundingBox) => number = (box: BoundingBox): number => VexFlowMusicSheetCalculator.xInStaffLine(box, parentStaffline);
    const numLines: number = parentStaffline.StaffLines.length;
    const baselineOf: (line: number) => number = (line: number): number => line + 3 + numLines;
    const lineOf: (baseline: number) => number = (baseline: number): number => baseline - 3 - numLines;
    const clearance: number = 0.5;
    const styles: any = Vex.Flow.PedalMarking.Styles;
    /** The x ranges of a pedal's drawn marks (where drawText() puts them: the Ped. glyph 10px left of its anchor, CHANGE_GAP
     *  right of it for a change, the * 2px left of its release x, right-aligned before the stave end or before a change's
     *  note), a bit wider, and how far they reach above and below the baseline (units). (The bottom-line pass reads the
     *  Ped. from 1.6 units left of its note; the glyph's right end was missed: Viotti No.22 III m85, 87.) */
    const pad: number = 0.3;
    const marksOf: (pedal: VexFlowPedal) => { ranges: [number, number][], ascent: number, descent: number } =
      (pedal: VexFlowPedal): { ranges: [number, number][], ascent: number, descent: number } => {
        const marking: any = pedal.getPedalMarking();
        const marginXOffset: number = marking.render_options.text_margin_right / 10;
        const startNoteU: number = xOf(pedal.startVfVoiceEntry.PositionAndShape);
        if (pedal.EndSymbolPositionAndShape) {
          const ranges: [number, number][] = [];
          const gap: number = (Vex.Flow.PedalMarking as any).CHANGE_GAP ?? 3;
          if (!pedal.DepressText) {
            const anchorPx: number = pedal.getPedal.BeginsStave ? 0 : (pedal.DepressXOffset ?? 0);
            const left: number = startNoteU + (anchorPx + (pedal.ChangeBegin ? gap : -10)) / unitInPixels;
            ranges.push([left - pad, left + VexFlowMusicSheetCalculator.pedalDepressGlyphWidth(marking) / unitInPixels + pad]);
          }
          if (!pedal.ReleaseText) {
            const releaseW: number = VexFlowMusicSheetCalculator.pedalReleaseGlyphWidth(marking) / unitInPixels;
            const endBbox: BoundingBox = pedal.endVfVoiceEntry?.PositionAndShape ?? pedal.endMeasure.PositionAndShape;
            const endNoteU: number = xOf(endBbox);
            const endsStave: boolean = pedal.getPedal.EndsStave && !pedal.ReleaseAfterDepress;
            let left: number;
            if (pedal.ReleaseXOffset !== undefined && !endsStave) {
              left = endNoteU + (pedal.ReleaseXOffset - 2) / unitInPixels;
            } else if (endsStave) {
              left = this.pedalReleaseStartX(pedal, endBbox, marginXOffset, parentStaffline);
            } else if (pedal.ChangeEnd) {
              // the * left of the next pedal's Ped. at the end note, see PedalMarking.drawText()
              left = endNoteU + (marking.getChangeReleaseXShift() - 2) / unitInPixels;
            } else {
              left = endNoteU - 2 / unitInPixels;
            }
            ranges.push([left - pad, left + releaseW + pad]);
          }
          return { ranges, ascent: marking.render_options.glyph_point_size / 20, descent: 0.3 };
        }
        let startX: number = startNoteU + (pedal.DepressXOffset ?? 0) / unitInPixels - marginXOffset;
        if (marking.style === styles.MIXED || marking.style === styles.MIXED_OPEN_END) {
          startX -= 1; // the Ped. sign
        }
        const bracketEndBbox: BoundingBox = pedal.endVfVoiceEntry?.PositionAndShape ?? pedal.endMeasure.PositionAndShape;
        const stopX: number = this.pedalBracketStopX(pedal, pedal.endVfVoiceEntry, bracketEndBbox, marginXOffset, parentStaffline);
        return { ranges: [[Math.min(startX, stopX), Math.max(startX, stopX)]], ascent: marking.render_options.bracket_height / 10, descent: 0 };
      };
    const marks: { ranges: [number, number][], ascent: number, descent: number } = marksOf(vfPedal);
    let ceiling: number = -clearance; // the baseline (units from the top staff line, negative above): at least clear of the staff
    for (const [start, end] of marks.ranges) {
      const top: number = skyLineMinInRange(start, end);
      if (top === Infinity || top === -Infinity || Number.isNaN(top)) {
        continue;
      }
      ceiling = Math.min(ceiling, top - clearance);
    }
    ceiling -= marks.descent;
    const abovePedals: VexFlowPedal[] = (parentStaffline.Pedals as VexFlowPedal[]).filter(
      (other: VexFlowPedal): boolean => other !== vfPedal && other.getPedal.Placement === PlacementEnum.Above);
    for (const other of abovePedals) {
      ceiling = Math.min(ceiling, baselineOf((other.getPedalMarking() as any).line));
    }
    vfPedal.setLine(lineOf(ceiling));
    for (const [start, end] of marks.ranges) {
      skyBottomLine.updateSkyLineInRange(start, end, ceiling - marks.ascent);
    }
    // the line's other marks above come up to this level
    for (const other of abovePedals) {
      if (baselineOf((other.getPedalMarking() as any).line) <= ceiling) {
        continue;
      }
      other.setLine(lineOf(ceiling));
      const otherMarks: { ranges: [number, number][], ascent: number, descent: number } = marksOf(other);
      for (const [start, end] of otherMarks.ranges) {
        skyBottomLine.updateSkyLineInRange(start, end, ceiling - otherMarks.ascent);
      }
    }
  }

  /** A staff line's skyline as it was before its first pedal mark above the staff (see calculatePedalSkyLine()). */
  private static skyLineBeforePedals: WeakMap<number[], number[]> = new WeakMap<number[], number[]>();

  /**
   * Places a pedal below its staff line: at the height of the other pedals of the staff line (they are drawn at one height,
   * the lowest one any of them needs), and below what is above its signs (Ped., *) and its line, e.g. a beam below the staff.
   * The bottom line gets the space of the pedals only after all of them are placed, see updateBottomLinesWithPedals(),
   * so a pedal isn't pushed below the space of a pedal placed before it, e.g. one released where it is pressed.
   * A pedal placed above its staff (Pedal.Placement Above, as engraved) is placed by calculatePedalSkyLine() instead.
   */
  private calculatePedalSkyBottomLine(vfPedal: VexFlowPedal, parentStaffline: StaffLine): void {
      if (vfPedal.getPedal.Placement === PlacementEnum.Above) {
        this.calculatePedalSkyLine(vfPedal.startVfVoiceEntry, vfPedal.endVfVoiceEntry, vfPedal, parentStaffline);
        return;
      }
      const pedalMarking: any = vfPedal.getPedalMarking();
      //VF adds 3 lines to whatever the pedal line is set to.
      //VF also measures from the bottom line, whereas our bottom line is from the top staff line
      const yLineForPedalMarking: number = (pedalMarking.line + 3 + (parentStaffline.StaffLines.length - 1));
      let footroom: number = (parentStaffline.StaffLines.length - 1);
      //Find the highest foot room in our staffline
      for (const otherPedal of parentStaffline.Pedals) {
        const vfOtherPedal: VexFlowPedal = otherPedal as VexFlowPedal;
        if (vfOtherPedal.getPedal.Placement === PlacementEnum.Above) {
          continue; // the marks above the staff are kept level among themselves (calculatePedalSkyLine)
        }
        const otherPedalMarking: any = vfOtherPedal.getPedalMarking();
        const yLineForOtherPedalMarking: number = (otherPedalMarking.line + 3 + (parentStaffline.StaffLines.length - 1));
        footroom = Math.max(yLineForOtherPedalMarking, footroom);
      }
      const ranges: { signs: number[][], line: number[] } = this.getPedalXRanges(vfPedal, pedalMarking, parentStaffline);
      // VexFlow draws the Ped. and * signs above their baseline at footroom + 1 (getYForBottomText() counts the lines from
      //   the one below the staff), the Ped. sign signHeight tall, the * sign a bit less.
      //   So a sign's top is this far above the footroom, which has to be at least this far below the bottom line under the sign
      //   (the footroom of the notes was their bottom line, so a sign under a low note was drawn into it: Schumann, Myrthen 11
      //   m48, Ped. over G1's notehead and ledger lines).
      const signHeight: number = pedalMarking.render_options.glyph_point_size / 20; // 2 units
      const signTopAboveFootroom: number = signHeight - 1 + this.rules.PedalSignMarginToBottomLine;
      for (const [startX, stopX] of ranges.signs) {
        footroom = Math.max(parentStaffline.SkyBottomLineCalculator.getBottomLineMaxInRange(startX, stopX) + signTopAboveFootroom, footroom);
      }
      if (ranges.line) {
        // the line's hooks reach up to the footroom
        footroom = Math.max(parentStaffline.SkyBottomLineCalculator.getBottomLineMaxInRange(ranges.line[0], ranges.line[1]), footroom);
      }
      if (footroom === Infinity) { // will cause Vexflow error
        return;
      }
      if (vfPedal.EndSymbolPositionAndShape) {
        // by default, a sign's top 3 units below the staff
        footroom = Math.max(yLineForPedalMarking + signHeight * 2, footroom);
      } else {
        const bracketHeight: number = pedalMarking.render_options.bracket_height / 10;
        //Whatever is currently lower - the set render height of the begin vf stave, the set render height of the end vf stave,
        //or the bottom line. Use that as the render height of both staves
        footroom = Math.max(footroom, yLineForPedalMarking + bracketHeight);
      }
      vfPedal.setLine(footroom - 3 - (parentStaffline.StaffLines.length - 1));
      //If our current pedal is below the other pedals in this staffline, set them all to this height
      for (const otherPedal of parentStaffline.Pedals) {
        const vfOtherPedal: VexFlowPedal = otherPedal as VexFlowPedal;
        if (vfOtherPedal.getPedal.Placement === PlacementEnum.Above) {
          continue;
        }
        const otherPedalMarking: any = vfOtherPedal.getPedalMarking();
        const yLineForOtherPedalMarking: number = (otherPedalMarking.line + 3 + (parentStaffline.StaffLines.length - 1));
        //Only do these changes if current footroom is higher
        if (footroom > yLineForOtherPedalMarking) {
          vfOtherPedal.setLine(footroom - 3 - (parentStaffline.StaffLines.length - 1));
        }
      }
  }

  /**
   * Returns the x ranges (relative to the staff line, as while the layout is calculated) in which a pedal is drawn:
   * its Ped. and * signs, if it draws them (" " as their text: the pedal goes on from or into another system),
   * and its line (with hooks), see VexFlow's PedalMarking.
   * The x values are positions in the staff line (xInStaffLine()), as its sky/bottom lines: they were the boxes' absolute
   * positions, which are relative to their measure at this point (the skyline pass computes them from the measure), so the
   * bottom line was read away from the pedal (Schumann, Myrthen 11 m48, 25 m38).
   * @param vfPedal The pedal
   * @param pedalMarking Its VexFlow pedal marking, see VexFlowPedal.getPedalMarking()
   * @param staffLine The pedal's staff line
   * @returns the [start, stop] ranges of the signs, and of the line, undefined for the sign style
   */
  private getPedalXRanges(vfPedal: VexFlowPedal, pedalMarking: any, staffLine: StaffLine): { signs: number[][], line: number[] } {
      const xOf: (box: BoundingBox) => number = (box: BoundingBox): number => VexFlowMusicSheetCalculator.xInStaffLine(box, staffLine);
      const endVfVoiceEntry: VexFlowVoiceEntry = vfPedal.endVfVoiceEntry;
      let endBbox: BoundingBox = endVfVoiceEntry?.PositionAndShape;
      if (!endBbox) {
        endBbox = vfPedal.endMeasure.PositionAndShape;
      }
      //Just for shorthand. Easier readability below
      const PEDAL_STYLES_ENUM: any = Vex.Flow.PedalMarking.Styles;
      //VF Uses a margin offset for rendering. Take this into account
      const pedalMarkingMarginXOffset: number = pedalMarking.render_options.text_margin_right / 10;
      //TODO: Most of this should be in the bounding box calculation
      // (DepressXOffset: a depress between two notes, placed by time, see calculateSinglePedal())
      let startX: number = xOf(vfPedal.startVfVoiceEntry.PositionAndShape) +
        (vfPedal.DepressXOffset ?? 0) / unitInPixels - pedalMarkingMarginXOffset;
      const startsWithSign: boolean = pedalMarking.style === PEDAL_STYLES_ENUM.MIXED ||
        pedalMarking.style === PEDAL_STYLES_ENUM.MIXED_OPEN_END;
      if (vfPedal.ContinuesFromSystemBefore ||
        pedalMarking.BeginsStave && pedalMarking.style !== PEDAL_STYLES_ENUM.TEXT) {
        // from the stave's note start, after its clef, key and time signature (PedalMarking.BeginsStave): going on from the
        //   system before, with (Ped.) there if it has the sign (PedalMarking.drawContinuationSign()), or a line pressed at a rest
        //   at the start of the measure (Pedal.BeginsStave), e.g. a whole-measure rest, which is centered in the measure, like the
        //   hidden one MuseScore 3 writes in the first voice when the notes are in the second (the sign style draws at the rest)
        const firstMeasure: GraphicalMeasure = vfPedal.startVfVoiceEntry.parentStaffEntry.parentMeasure;
        const stave: Vex.Flow.Stave = (firstMeasure as VexFlowMeasure).getVFStave();
        startX = xOf(firstMeasure.PositionAndShape) + (stave.getNoteStartX() - stave.getX()) / 10;
        if (startsWithSign) {
          // its Ped. sign there, as at a note
          startX -= 1;
        }
      } else if (startsWithSign || pedalMarking.style === PEDAL_STYLES_ENUM.TEXT) {
        //Accomodate the Ped. sign
        startX -= 1;
      }
      const signs: number[][] = [];
      if (pedalMarking.ContinuationSign) {
        signs.push([startX, startX + pedalMarking.getContinuationSignWidth() / 10]);
      }
      //We have the two seperate symbols, with two bounding boxes
      if (vfPedal.EndSymbolPositionAndShape) {
        if (vfPedal.DepressText !== " ") {
          //Width of the Ped. symbol
          signs.push([startX, startX + 3.4]);
        }
        if (vfPedal.ReleaseText !== " ") {
          // where the * is drawn: at its release x (ReleaseXOffset, placed by time), right-aligned before the stave's end
          //   (EndsStave), else at the end note, see pedalReleaseStartX() and PedalMarking.drawText()
          let startX2: number = this.pedalReleaseStartX(vfPedal, endBbox, pedalMarkingMarginXOffset, staffLine);
          if (vfPedal.ChangeEnd && !(vfPedal.ReleaseXOffset !== undefined && !vfPedal.getPedal.EndsStave)) {
            // pressed again at the end note: the * left of the next pedal's Ped. sign there, see PedalMarking.drawText()
            startX2 += pedalMarking.getChangeReleaseXShift() / 10;
          }
          //Width of * symbol
          signs.push([startX2, startX2 + 1.5]);
        }
        return { signs, line: undefined };
      }
      if (startsWithSign) {
        signs.push([startX, startX + 3.4]);
      }
      let stopX: number = undefined;
      if(pedalMarking.EndsStave){
        if(endVfVoiceEntry){
          const measureBox: BoundingBox = endVfVoiceEntry.parentStaffEntry.parentMeasure.PositionAndShape;
          stopX = xOf(measureBox) + measureBox.Size.width - pedalMarkingMarginXOffset;
        } else {
          stopX = xOf(endBbox) + endBbox.Size.width;
        }
      } else {
        switch (pedalMarking.style) {
          case PEDAL_STYLES_ENUM.BRACKET_OPEN_END:
          case PEDAL_STYLES_ENUM.BRACKET_OPEN_BOTH:
          case PEDAL_STYLES_ENUM.MIXED_OPEN_END: {
            // going on in the next system: to the end of the system, before courtesy signatures (PedalMarking.drawBracketed())
            const lastMeasure: GraphicalMeasure = endVfVoiceEntry?.parentStaffEntry.parentMeasure;
            stopX = lastMeasure ?
              xOf(lastMeasure.PositionAndShape) + lastMeasure.PositionAndShape.Size.width - (lastMeasure.endInstructionsWidth ?? 0) :
              xOf(endBbox) + endBbox.BorderRight - pedalMarkingMarginXOffset;
          }
          break;
          default:
            if (vfPedal.ReleaseXOffset !== undefined) {
              // a release between two notes, placed by time (see calculateSinglePedal())
              stopX = xOf(endBbox) + vfPedal.ReleaseXOffset / unitInPixels;
            } else {
              stopX = xOf(endBbox) + endBbox.BorderLeft - pedalMarkingMarginXOffset;
            }
          break;
        }
      }
      //Take into account in-staff clefs associated with the staff entry (they modify the bounding box position)
      const vfClefBefore: Vex.Flow.ClefNote = (endVfVoiceEntry?.parentStaffEntry as VexFlowStaffEntry)?.vfClefBefore;
      if (vfClefBefore) {
        const clefWidth: number = vfClefBefore.getWidth() / 10;
        stopX += clefWidth;
      }
      if (startX > stopX) { // TODO hotfix for skybottomlinecalculator after pedal no endNote fix
        return { signs, line: [stopX, startX] };
      }
      return { signs, line: [startX, stopX] };
  }

  /**
   * Updates the bottom lines with the space the pedals take, once all of them are placed (see calculatePedalSkyBottomLine()):
   * under a sign down to a unit below it, under a line down to the line.
   * (Not the pedals above their staff: their skyline is updated as they are placed, see calculatePedalSkyLine().)
   */
  protected updateBottomLinesWithPedals(): void {
    for (const musicSystem of this.musicSystems) {
      for (const staffLine of musicSystem.StaffLines) {
        for (const pedal of staffLine.Pedals) {
          const vfPedal: VexFlowPedal = pedal as VexFlowPedal;
          if (vfPedal.getPedal.Placement === PlacementEnum.Above) {
            continue;
          }
          const pedalMarking: any = vfPedal.getPedalMarking();
          const footroom: number = pedalMarking.line + 3 + (staffLine.StaffLines.length - 1);
          const ranges: { signs: number[][], line: number[] } = this.getPedalXRanges(vfPedal, pedalMarking, staffLine);
          // a sign's bottom is at footroom + 1, see calculatePedalSkyBottomLine()
          const signHeight: number = pedalMarking.render_options.glyph_point_size / 20;
          for (const [startX, stopX] of ranges.signs) {
            staffLine.SkyBottomLineCalculator.updateBottomLineInRange(startX, stopX, footroom + signHeight);
          }
          if (ranges.line) {
            const bracketHeight: number = pedalMarking.render_options.bracket_height / 10;
            staffLine.SkyBottomLineCalculator.updateBottomLineInRange(ranges.line[0], ranges.line[1], footroom + bracketHeight);
          }
        }
      }
    }
  }

  private calculateOctaveShiftSkyBottomLine(startStaffEntry: GraphicalStaffEntry, endStaffEntry: GraphicalStaffEntry,
                                            vfOctaveShift: VexFlowOctaveShift, parentStaffline: StaffLine): void {
    if (!endStaffEntry) {
      log.warn("octaveshift: no endStaffEntry");
      return;
    }
    let endBbox: BoundingBox = endStaffEntry.PositionAndShape;
    if (vfOctaveShift.graphicalEndAtMeasureEnd) {
      endBbox = endStaffEntry.parentMeasure.PositionAndShape;
    }
    let startXOffset: number = startStaffEntry.PositionAndShape.Size.width;
    let endXOffset: number = endBbox.Size.width;

    //Vexflow renders differently with rests
    if (startStaffEntry.hasOnlyRests()) {
      startXOffset = -startXOffset;
    } else {
      startXOffset /= 2;
    }

    if (!vfOctaveShift.graphicalEndAtMeasureEnd) {
      if (!endStaffEntry.hasOnlyRests()) {
        endXOffset /= 2;
      } else {
        endXOffset *= 2;
      }
      if (startStaffEntry === endStaffEntry) {
        endXOffset *= 2;
      }
    }

    let startX: number = startStaffEntry.PositionAndShape.AbsolutePosition.x - startXOffset;
    let stopX: number = endBbox.AbsolutePosition.x + endXOffset;
    if (startX > stopX) {
      // very rare case of the start staffentry being before end staffentry. would lead to error in skybottomline. See #1281
      // reverse startX and endX
      const oldStartX: number = startX;
      startX = stopX;
      stopX = oldStartX;
    }

    vfOctaveShift.PositionAndShape.Size.width = stopX - startX;
    const textBracket: VF.TextBracket = vfOctaveShift.getTextBracket();
    const fontSize: number = (textBracket as any).font.size / 10;

    if ((<any>textBracket).position === VF.TextBracket.Positions.TOP) {
      // The clearance also keeps the tolerance the upstream ceil had: the geometric skyline gives exact values where the
      //   pixel-based one snapped to pixels, and a minimum a fraction of a pixel inside a whole line would otherwise lose
      //   that line (ceil(-0.97) = 0 put the bracket into the note, see test_octaveshift_extragraphicalmeasure).
      const skylineMin: number = parentStaffline.SkyBottomLineCalculator.getSkyLineMinInRange(startX, stopX);
      if (!isFinite(skylineMin)) { // will cause Vexflow error
        return;
      }
      // The text's bottom is at line -(1 + top_text_position) (TextBracket line 1): the least whole number of lines that
      //   leaves OctaveShiftClearance between it and the skyline (the upstream Math.ceil(min - 0.05) is the same with a
      //   clearance of 0.05; it put the 8 on a slur whose middle line came just under a whole line, Prokofiev Op. 19).
      let topTextPosition: number = Math.max(0, Math.ceil(-skylineMin + this.rules.OctaveShiftClearance - 1));
      // Another bracket starting on the same stave (a second octave shift from the end of the measure) shares its one top
      //   text position: both go at the higher one, and the other's skyline goes up with it. The later one overwrote it, and
      //   the first bracket could fall onto its notes (Prokofiev Op. 19 III full score m98 in osmd-dart).
      const stave: VF.Stave = textBracket.start.getStave();
      const others: VexFlowOctaveShift[] = parentStaffline.OctaveShifts.filter(other =>
        other !== vfOctaveShift && other instanceof VexFlowOctaveShift && other.topTextPosition !== undefined &&
        other.startNote?.getStave() === stave) as VexFlowOctaveShift[];
      for (const other of others) {
        topTextPosition = Math.max(topTextPosition, other.topTextPosition);
      }
      for (const other of others) {
        if (other.topTextPosition < topTextPosition) {
          other.topTextPosition = topTextPosition;
          other.textPosition = topTextPosition;
          parentStaffline.SkyBottomLineCalculator.updateSkyLineInRange(other.skylineStartX, other.skylineStopX,
                                                                        -topTextPosition - fontSize * 2);
        }
      }
      vfOctaveShift.topTextPosition = topTextPosition;
      vfOctaveShift.skylineStartX = startX;
      vfOctaveShift.skylineStopX = stopX;
      // The bracket is drawn at that position by its own line (VexFlowOctaveShift.getTextBracket(), upstream 2.3.0 1b9f21aa),
      //   not by raising the stave's top text position, which took the marks drawn from it along: a trill mark and its
      //   wavy line under the 8va went up into the label (test_octaveshift_trill_line).
      vfOctaveShift.textPosition = topTextPosition;
      parentStaffline.SkyBottomLineCalculator.updateSkyLineInRange(startX, stopX, -topTextPosition - fontSize * 2);
    } else {
      const footroom: number = parentStaffline.SkyBottomLineCalculator.getBottomLineMaxInRange(startX, stopX);
      if (footroom === Infinity) { // will cause Vexflow error
        return;
      }
      vfOctaveShift.textPosition = footroom;
      //Vexflow positions top vs. bottom text in a slightly inconsistent way it seems
      parentStaffline.SkyBottomLineCalculator.updateBottomLineInRange(startX, stopX, footroom + fontSize * 1.5);
    }
  }

  /**
   * Calculate all the textual and symbolic [[RepetitionInstruction]]s (e.g. dal segno) for a single [[SourceMeasure]].
   * @param repetitionInstruction
   * @param measureIndex
   */
  protected calculateWordRepetitionInstruction(repetitionInstruction: RepetitionInstruction, measureIndex: number): void {
    if (repetitionInstruction.Implicit) {
      return; // played, but nothing is printed for it (e.g. read from a <sound> of the measure, see RepetitionInstruction.Implicit)
    }
    // the signs and words inside a multiple rest measure are drawn at it (xInMultiRest()), endings are not
    const multiRestIndex: number = repetitionInstruction.type === RepetitionInstructionEnum.Ending ? undefined :
      this.multiRestHiding(measureIndex);
    const measures: VexFlowMeasure[] = <VexFlowMeasure[]>this.graphicalMusicSheet.MeasureList[multiRestIndex ?? measureIndex];
    // (a coda sign, <coda/>, drawn as the sign alone at its time, as a segno: VexFlow's CODA_LEFT drew the word "Coda" the
    //   score doesn't have before it, onto the sign)
    if ((repetitionInstruction.type === RepetitionInstructionEnum.Segno ||
         repetitionInstruction.type === RepetitionInstructionEnum.Coda && repetitionInstruction.Words === undefined) &&
        repetitionInstruction.SymbolPlacements.length > 0 &&
        this.calculateSegnoSigns(repetitionInstruction, measures, measureIndex)) {
      return;
    }
    if (repetitionInstruction.type === RepetitionInstructionEnum.BackJumpLine) {
      // the renvoi sign of the repeat (see RepetitionInstructionReader.repeatOfRenvoi()), if any
      if (repetitionInstruction.SymbolPlacements.length > 0) {
        this.calculateSegnoSigns(repetitionInstruction, measures, measureIndex);
      }
      return;
    }
    // find first visible StaffLine
    let uppermostMeasure: VexFlowMeasure = undefined;
    for (let idx: number = 0, len: number = measures.length; idx < len; ++idx) {
      const graphicalMeasure: VexFlowMeasure = measures[idx];
      if (graphicalMeasure && graphicalMeasure.ParentStaffLine && graphicalMeasure.isVisible()) {
        uppermostMeasure = <VexFlowMeasure>graphicalMeasure;
        break;
      }
    }
    // words at the staff of their direction, below it if placed below (see RepetitionInstruction.SymbolPlacements),
    //   else above the uppermost staff
    for (const placement of repetitionInstruction.SymbolPlacements) {
      const measure: VexFlowMeasure = measures.find(m => m?.ParentStaffLine && m.ParentStaff === placement.staff && m.isVisible());
      if (!measure) {
        continue;
      }
      if (measure === uppermostMeasure && !placement.below) {
        break; // the default place
      }
      const repetition: VF.Repetition = measure.addWordRepetition(repetitionInstruction);
      const staffLines: StaffLine[] = measure.ParentStaffLine.ParentMusicSystem?.StaffLines ?? [];
      if (repetition && (!placement.below || staffLines[staffLines.length - 1] !== measure.ParentStaffLine)) {
        // between two staves, where the barlines go on: not shifted to the end of the last measure of the staffline,
        //   onto its end barline (Rossini, William Tell selection, piano m116: "Fine" below the right hand)
        (repetition as any).xShiftAsPercentOfStaveWidth = undefined;
      }
      if (placement.below) {
        this.placeWordRepetitionBelowStaff(measure, repetition);
      } else {
        // between two staves: reserves its space, like a segno above a lower staff (see calculateSegnoSigns())
        (repetition as any).reservesSkyline = true;
        this.placeWordRepetitionInSkyline(measure, repetition);
      }
      return;
    }
    if (uppermostMeasure) {
      const repetition: VF.Repetition = uppermostMeasure.addWordRepetition(repetitionInstruction);
      this.placeWordRepetitionInSkyline(uppermostMeasure, repetition);
    }
  }

  /**
   * Places the words of a repetition instruction below the staff of the measure (placement="below"), under what is below the
   * staff there, and reserves their place in the bottom line. Drawn at the x of the words above the staff (drawSymbolText()).
   */
  protected placeWordRepetitionBelowStaff(measure: VexFlowMeasure, repetition: VF.Repetition): void {
    const range: {startX: number, endX: number} = repetition ? this.wordRepetitionRange(measure, repetition) : undefined;
    if (!range) {
      return;
    }
    const calculator: SkyBottomLineCalculator = measure.ParentStaffLine.SkyBottomLineCalculator;
    let bottom: number = calculator.getBottomLineMaxInRange(range.startX, range.endX);
    if (!isFinite(bottom) || bottom < 4) {
      bottom = 4;
    }
    // the text (12pt, 1.6 units) reaches about 1.2 units above its baseline and 0.4 below
    const baseline: number = bottom + 0.5 + 1.2;
    (repetition as any).belowY = baseline * unitInPixels; // see VexFlowPatch staverepetition.js drawSymbolText()
    calculator.updateBottomLineInRange(range.startX, range.endX, baseline + 0.4);
  }

  /**
   * Draws the signs of a segno where the MusicXML puts them (RepetitionInstruction.SymbolPlacements):
   * above the staff of each sign, at the note of its timestamp (a sign at the start of the measure stays after the begin instructions).
   * @returns false if none of the staves is drawn, so that the segno is drawn above the uppermost one
   */
  protected calculateSegnoSigns(repetitionInstruction: RepetitionInstruction, measures: VexFlowMeasure[], measureIndex: number): boolean {
    let drawn: boolean = false;
    const sourceMeasure: SourceMeasure = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures[measureIndex];
    for (const placement of repetitionInstruction.SymbolPlacements) {
      const measure: VexFlowMeasure = measures.find(m => m?.ParentStaffLine && m.ParentStaff === placement.staff && m.isVisible());
      if (!measure) {
        continue;
      }
      // (the renvoi sign of a backward repeat is drawn as a segno too; a coda sign is placed as a segno, see below)
      const coda: boolean = repetitionInstruction.type === RepetitionInstructionEnum.Coda;
      const repetition: VF.Repetition = measure.addWordRepetition(repetitionInstruction.type === RepetitionInstructionEnum.Segno ?
        repetitionInstruction : new RepetitionInstruction(repetitionInstruction.measureIndex, RepetitionInstructionEnum.Segno));
      if (!repetition) {
        continue;
      }
      drawn = true;
      // a sign above a lower staff is between two staves: it reserves its space, so that the staves are spaced for it
      //   (and the objects below the staff above, e.g. a "Petite reprise" text, are not drawn into it)
      (repetition as any).reservesSkyline = measure !== measures.find(m => m?.ParentStaffLine && m.isVisible());
      let anchorX: number = undefined;
      let atMeasureEnd: boolean = false;
      const endX: number = measure.PositionAndShape.Size.width - 1.6 - 0.4;
      if (measure.parentSourceMeasure !== sourceMeasure) {
        // inside a multiple rest measure: at its time there, at the end of the last one before the barline
        atMeasureEnd = sourceMeasure === measure.parentSourceMeasure.multiRestEnd && !placement.timestamp.lt(sourceMeasure.Duration);
        anchorX = atMeasureEnd ? endX :
          this.xInMultiRest(measure, Fraction.plus(sourceMeasure.AbsoluteTimestamp, placement.timestamp), 2) - measure.PositionAndShape.RelativePosition.x;
      } else if (placement.timestamp.RealValue > 0) {
        // the first staff entry at or after the timestamp (e.g. after a rest or a grace note), else the measure end
        const entry: GraphicalStaffEntry = measure.staffEntries.find(e => e.relInMeasureTimestamp?.gte(placement.timestamp));
        atMeasureEnd = !entry;
        // the glyph is centered on the notehead (about 1.2 units wide), the sign (v8c at 30pt) is about 1.6 units wide;
        //   after the last note (a renvoi) it goes right before the end barline
        anchorX = entry ? entry.PositionAndShape.RelativePosition.x + 0.6 - 0.8 : endX;
      } else if (placement.below || coda) {
        anchorX = measure.beginInstructionsWidth + 0.4;
      }
      let belowBaseline: number = undefined;
      if (placement.below) {
        // under what is below the staff there, and the place reserved: the glyph (v8c at 30pt, v4d is smaller)
        //   reaches 1.05 units above and below its y
        const left: number = measure.PositionAndShape.RelativePosition.x + anchorX;
        const calculator: SkyBottomLineCalculator = measure.ParentStaffLine.SkyBottomLineCalculator;
        let bottom: number = calculator.getBottomLineMaxInRange(left, left + 1.6);
        if (!isFinite(bottom) || bottom < 4) {
          bottom = 4;
        }
        belowBaseline = bottom + 0.5 + 1.05;
        calculator.updateBottomLineInRange(left, left + 1.6, belowBaseline + 1.05);
      }
      if (anchorX !== undefined) {
        (repetition as any).anchorX = anchorX;
        (repetition as any).beforeStrongBarline = atMeasureEnd && (sourceMeasure.endsWithLineRepetition() ||
          ![undefined, SystemLinesEnum.None, SystemLinesEnum.SingleThin].includes(sourceMeasure.endingBarStyleEnum));
        const anchorPx: number = anchorX * unitInPixels;
        (repetition as any).draw = function(stave: any): any {
          this.setRendered();
          const x: number = atMeasureEnd ? stave.getNoteEndX() - 1.6 * unitInPixels - 2 : stave.getX() + anchorPx;
          const y: number = belowBaseline !== undefined ?
            stave.getYForLine(0) + belowBaseline * unitInPixels :
            stave.getYForTopText(stave.options.num_lines) + this.y_shift + 25;
          (VF.Glyph as any).renderGlyph(stave.context, x, y, 30, coda ? "v4d" : "v8c", true);
          return this;
        };
      }
      if (belowBaseline === undefined) {
        this.placeWordRepetitionInSkyline(measure, repetition);
      }
    }
    return drawn;
  }

  /** The repetition instruction boxes already placed per staff line, for their mutual collision checks.
   *  (a WeakMap, so that the entries of a previous render's staff lines don't linger) */
  private placedWordRepetitionBoxes: WeakMap<StaffLine, {startX: number, endX: number, top: number}[]> = new WeakMap();

  /** The repetition instructions in their default place (placeWordRepetitionInSkyline()) reserve no skyline. */
  protected firstSystemUnreservedSymbolsTop(page: GraphicalMusicPage, left: number, right: number): number {
    const system: MusicSystem = page.MusicSystems[0];
    let top: number = undefined;
    for (const staffLine of system.StaffLines) {
      const x: number = system.PositionAndShape.RelativePosition.x + staffLine.PositionAndShape.RelativePosition.x;
      const y: number = system.PositionAndShape.RelativePosition.y + staffLine.PositionAndShape.RelativePosition.y;
      for (const box of this.placedWordRepetitionBoxes.get(staffLine) ?? []) {
        if (x + box.endX > left && x + box.startX < right) {
          top = top === undefined ? y + box.top : Math.min(top, y + box.top);
        }
      }
    }
    return top;
  }

  /**
   * The horizontal range (staffline units) of a repetition instruction drawn by staverepetition.js, see placeWordRepetitionInSkyline().
   * @returns undefined if it is empty
   */
  protected wordRepetitionRange(measure: VexFlowMeasure, repetition: VF.Repetition): {startX: number, endX: number} {
    const staffLine: StaffLine = measure.ParentStaffLine;
    const type: number = (repetition as any).symbol_type;
    const repetitionTypes: {[key: string]: number} = VF.Repetition.type as any;
    let text: string; // the texts drawn by staverepetition.js drawSymbolText()
    let hasCodaGlyphAfterText: boolean = false; // types that draw a coda glyph after the text
    switch (type) {
      case repetitionTypes.CODA_LEFT:
        text = "Coda";
        hasCodaGlyphAfterText = true;
        break;
      case repetitionTypes.TO_CODA:
        text = "To";
        hasCodaGlyphAfterText = true;
        break;
      case repetitionTypes.DC_AL_CODA:
        text = "D.C. al";
        hasCodaGlyphAfterText = true;
        break;
      case repetitionTypes.DS_AL_CODA:
        text = "D.S. al";
        hasCodaGlyphAfterText = true;
        break;
      case repetitionTypes.DC:
        text = "D.C.";
        break;
      case repetitionTypes.DC_AL_FINE:
        text = "D.C. al Fine";
        break;
      case repetitionTypes.DS:
        text = "D.S.";
        break;
      case repetitionTypes.DS_AL_FINE:
        text = "D.S. al Fine";
        break;
      case repetitionTypes.FINE:
        text = "Fine";
        break;
      default:
        text = ""; // segno/coda glyphs without text
        break;
    }
    // the words of the score, drawn instead of the text and coda glyph (see RepetitionInstruction.Words, addWordRepetition())
    const words: string = (repetition as any).text;
    if (words) {
      text = words;
      hasCodaGlyphAfterText = false;
    }
    const fontHeightUnits: number = 1.6; // staverepetition.js draws the text with a 12pt (16px) font
    // (words of the score in their own weight and style, see RepetitionInstruction.WordsFont, else bold italic)
    const fontWeight: string = (repetition as any).font?.weight ?? "bold italic";
    const fontStyle: FontStyles = fontWeight.includes("bold") ? (fontWeight.includes("italic") ? FontStyles.BoldItalic : FontStyles.Bold) :
      fontWeight.includes("italic") ? FontStyles.Italic : FontStyles.Regular;
    let textWidthUnits: number = 0;
    if (text.length > 0 && this.rules.VexFlowTextFontFamily && this.rules.TextMeasurer.computeTextWidthInCssFont) {
      // measure in the CSS font that staverepetition.js draws with, whose family can also be a generic family or a list
      const measureFontSize: number = 20;
      textWidthUnits = this.rules.TextMeasurer.computeTextWidthInCssFont(
        text, `${fontWeight === "normal" ? "" : fontWeight + " "}${measureFontSize}px ${this.rules.VexFlowTextFontFamily}`) / measureFontSize * fontHeightUnits;
    } else if (text.length > 0) {
      // measure with the same font family string ("times") that staverepetition.js draws with,
      //   so that the measured width matches the drawn width even if the font falls back to another one
      textWidthUnits = this.rules.TextMeasurer.computeTextWidthToHeightRatio(
        text, Fonts.TimesNewRoman, fontStyle, "times") * fontHeightUnits;
    }
    const glyphWidthUnits: number = 2.4; // coda/segno glyph width (plus the 12px gap after the text for symbol_x)
    const measureStartX: number = measure.PositionAndShape.RelativePosition.x;
    const measureWidth: number = measure.PositionAndShape.Size.width;
    let startX: number;
    let endX: number;
    if (type === repetitionTypes.SEGNO_LEFT && (repetition as any).anchorX !== undefined) {
      // a segno at a note, see calculateSegnoSigns()
      startX = measureStartX + (repetition as any).anchorX;
      endX = startX + 1.6;
      if ((repetition as any).beforeStrongBarline) {
        // drawn left of the barline's own room, over where the words at the end of the measure go: "D.S." ran into the sign
        //   (Campagnoli, Caprice No. 25 m15, m30)
        startX -= 1.5;
        endX -= 0.5;
      }
    } else if (type === repetitionTypes.SEGNO_LEFT) {
      // drawSignoFixed() draws the glyph after the measure's begin instructions (clef, key, time signature):
      //   its x anchor additionally gets the stave's modifier x shift, which is the begin instructions width
      //   at draw time - and that can still change (e.g. shrink by alignment) after this calculation.
      //   So reserve a tolerant range around the begin instructions width.
      startX = measureStartX + measure.beginInstructionsWidth * 0.7;
      endX = measureStartX + measure.beginInstructionsWidth * 1.2 +
        measure.beginInstructionsWidth / unitInPixels + glyphWidthUnits;
    } else if (type === repetitionTypes.CODA_LEFT) {
      // drawn at the start of the measure (plus beginInstructionsWidth, which drawSymbolText uses as pixels)
      startX = measureStartX + measure.beginInstructionsWidth / unitInPixels;
      endX = startX + textWidthUnits + glyphWidthUnits;
    } else {
      // texts at the end of the measure, drawn right-aligned to the measure end
      //   (drawSymbolText: x_shift = -(text width + 12 + vertical_bar_width + 12), text_x = x + x_shift + vertical_bar_width,
      //   and the anchor x is the stave end minus the end barline width/padding, so roughly half a unit before the measure end)
      startX = measureStartX + measureWidth - 0.5 - textWidthUnits - 2.4;
      if (type === repetitionTypes.DC || type === repetitionTypes.DC_AL_FINE || type === repetitionTypes.DS ||
          type === repetitionTypes.DS_AL_FINE || type === repetitionTypes.FINE) {
        // these are additionally shifted to the right (only in the staffline's last measure, see addWordRepetition()),
        //   at most up to the measure's end, see xShiftAsPercentOfStaveWidth in staverepetition.js
        const shift: number = measureWidth * ((repetition as any).xShiftAsPercentOfStaveWidth ?? 0);
        startX += Math.max(0, Math.min(shift, measureStartX + measureWidth - (startX + textWidthUnits)));
      }
      endX = startX + textWidthUnits;
      if (hasCodaGlyphAfterText) {
        endX += glyphWidthUnits;
      }
    }
    // don't add a safety margin to the range: it would unnecessarily stack repetition marks
    //   that have a small gap between them. (the skyline sampling reads slightly beyond the range anyways)
    // clamp to the staffline (e.g. an end instruction of the last measure can be shifted beyond the staffline end)
    startX = Math.max(0, startX);
    endX = Math.min(staffLine.PositionAndShape.Size.width, endX);
    if (!(endX > startX)) {
      return undefined;
    }
    return { startX: startX, endX: endX };
  }

  /**
   * Shifts a repetition instruction (VF.Repetition, e.g. Coda sign or "D.S. al Fine" text) above
   * other objects in its range, e.g. chord symbols, which are calculated before the repetition
   * instructions, or previously placed repetition instructions (see #1689).
   * Shifted instructions reserve their space in the skyline, so that the staffline borders account for them.
   * The horizontal and default vertical position replicate the drawing code
   * in VexFlowPatch/src/staverepetition.js (drawSymbolText() etc).
   * @param measure the (uppermost) measure the repetition instruction was added to
   * @param repetition the VexFlow repetition (stave modifier) to place, created by addWordRepetition()
   */
  protected placeWordRepetitionInSkyline(measure: VexFlowMeasure, repetition: VF.Repetition): void {
    const staffLine: StaffLine = measure.ParentStaffLine;
    if (!repetition || !staffLine) {
      return;
    }
    const range: {startX: number, endX: number} = this.wordRepetitionRange(measure, repetition);
    if (!range) {
      return;
    }
    const startX: number = range.startX;
    const endX: number = range.endX;
    // default drawing band of staverepetition.js, relative to the top staff line:
    //   the text baseline is at getYForTopText(5) + 25 + 5 = 3 units above the top staff line (plus y_shift),
    //   glyphs are anchored similarly, so the drawn objects roughly span [-4.5, -2.5] units
    const yShiftUnits: number = ((repetition as any).y_shift ?? 0) / unitInPixels; // -RepetitionSymbolsYOffset, see addWordRepetition
    const defaultTop: number = -4.5 + yShiftUnits;
    const defaultBottom: number = -2.5 + yShiftUnits;
    const skyBottomLineCalculator: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
    let collisionMin: number = skyBottomLineCalculator.getSkyLineMinInRange(startX, endX);
    if (collisionMin === -Infinity || collisionMin === Infinity) {
      collisionMin = 0;
    }
    // repetition instructions in their default position don't reserve skyline space (see below),
    //   so also check against the already placed repetition instructions of this staff line:
    let placedBoxes: {startX: number, endX: number, top: number}[] = this.placedWordRepetitionBoxes.get(staffLine);
    if (!placedBoxes) {
      placedBoxes = [];
      this.placedWordRepetitionBoxes.set(staffLine, placedBoxes);
    }
    for (const box of placedBoxes) {
      if (box.endX > startX && box.startX < endX) {
        collisionMin = Math.min(collisionMin, box.top);
      }
    }
    let collisionShiftUnits: number = 0;
    if (collisionMin < defaultBottom) {
      // something (e.g. a chord symbol or another repetition instruction) protrudes
      //   into the default position -> shift the repetition above it
      collisionShiftUnits = collisionMin - defaultBottom;
      repetition.setShiftY((repetition as any).y_shift + collisionShiftUnits * unitInPixels);
    }
    placedBoxes.push({ startX: startX, endX: endX, top: defaultTop + collisionShiftUnits });
    if (collisionShiftUnits < 0 || (repetition as any).reservesSkyline) {
      // only instructions that were shifted upwards (or segno signs above a lower staff, see calculateSegnoSigns())
      //   reserve their space in the skyline, so that the
      //   staffline borders (and thus the system spacing) account for them. Unshifted instructions stay
      //   in their default band close above the staff, which shouldn't increase the system spacing
      //   (as it also didn't before repetition instructions were placed via the skyline).
      skyBottomLineCalculator.updateSkyLineInRange(startX, endX, defaultTop + collisionShiftUnits);
    }
  }

  /** The sky lines are measured without the previous layout's raises of ornaments, fermatas and accents over slurs (see
   *  layoutOrnament()): a slur of the next layout would take a raised mark for an obstacle and go up over it. */
  private resetOrnamentSlurClearances(staffLines: StaffLine[]): void {
    for (const staffLine of staffLines) {
      for (const measure of staffLine.Measures) {
        (measure as VexFlowMeasure).resetOrnamentSlurClearance?.();
      }
    }
  }

  protected calculateSkyBottomLines(): void {
    const allStaffLines: StaffLine[] = CollectionUtil.flat(this.musicSystems.map(musicSystem => musicSystem.StaffLines));
    this.resetOrnamentSlurClearances(allStaffLines);

    // Lazy rendering: reuse the sky/bottom lines of stable interior systems computed in an
    // earlier growing-prefix batch, and only (re)compute the rest. The skyline pass is the dominant layout
    // cost; on a big score this turns the per-batch O(prefix) re-measure into O(new systems). The FIRST
    // system and the LAST system of the prefix are never cached/reused: empirically their lines change as
    // the prefix grows (first system) or as the last, unstretched system later becomes stretched/interior.
    // Only the geometric skyline path's side effects are replayable for reuse (see
    // SkyBottomLineCalculator.applyGeometricSkylineSideEffectsOnly); the raster path computes everything.
    const lazyCache: boolean = this.rules.LazyConsistentGraphic && this.rules.UseGeometricSkyBottomLineCalculation;
    const staffLinesToCompute: StaffLine[] = lazyCache ? [] : allStaffLines;
    const toCache: { key: string, staffLine: StaffLine }[] = [];
    // The geometric calculation formats every measure, i.e. each vertical measure once per staff, which mostly just repeats
    //   the same format: shared across the stafflines, this record of each vertical measure's last format skips the repeats.
    //   It starts with the formats of formatMeasures(), which the skyline calculation repeats too.
    const lastMeasureFormats: Map<SourceMeasure, IVerticalMeasureFormat> =
      this.formatMeasuresFormats ?? new Map<SourceMeasure, IVerticalMeasureFormat>();
    this.formatMeasuresFormats = undefined;
    if (lazyCache) {
      const lastSystemIndex: number = this.musicSystems.length - 1;
      for (let si: number = 0; si < this.musicSystems.length; si++) {
        const cacheable: boolean = si !== 0 && si !== lastSystemIndex;
        const systemStaffLines: StaffLine[] = this.musicSystems[si].StaffLines;
        for (let li: number = 0; li < systemStaffLines.length; li++) {
          const staffLine: StaffLine = systemStaffLines[li];
          const key: string = this.skyBottomLineCacheKey(staffLine, li);
          const cached: { sky: number[], bottom: number[] } = key ? this.skyBottomLineCache.get(key) : undefined;
          if (cached) {
            // Replay the skyline calc's per-measure side effects (the VexFlow formatter is not idempotent,
            // so skipping them would shift later passes by ~1px), then reuse the verified byte-identical
            // cached lines instead of re-measuring extents (the expensive part).
            staffLine.SkyBottomLineCalculator.applyGeometricSkylineSideEffectsOnly(lastMeasureFormats);
            staffLine.SkyBottomLineCalculator.setLinesDirectly(cached.sky.slice(), cached.bottom.slice());
          } else {
            staffLinesToCompute.push(staffLine);
            if (cacheable && key) {
              toCache.push({ key, staffLine });
            }
          }
        }
      }
    }

    this.computeSkyBottomLinesFor(staffLinesToCompute, lastMeasureFormats);

    for (const entry of toCache) {
      this.skyBottomLineCache.set(entry.key, { sky: entry.staffLine.SkyLine.slice(), bottom: entry.staffLine.BottomLine.slice() });
    }
  }

  /** Compute (not reuse) the sky/bottom lines for the given staff lines: geometric, or the batched /
   *  per-staff-line path. This is the original calculateSkyBottomLines body, extracted so the lazy reuse
   *  path can feed it just the staff lines that actually need computing.
   *  lastMeasureFormats: for the geometric calculation, see SkyBottomLineCalculator.calculateLines(). */
  private computeSkyBottomLinesFor(staffLines: StaffLine[], lastMeasureFormats: Map<SourceMeasure, IVerticalMeasureFormat>): void {
    if (staffLines.length === 0) {
      return;
    }
    if (this.rules.UseGeometricSkyBottomLineCalculation) {
      // geometric calculation doesn't need batching: no canvas allocation or pixel readback (getImageData) is involved
      for (const staffLine of staffLines) {
        staffLine.SkyBottomLineCalculator.calculateLines(lastMeasureFormats);
      }
      return;
    }
    let numMeasures: number = 0; // number of graphical measures that are rendered
    for (const staffline of staffLines) {
      for (const measure of staffline.Measures) {
        if (measure) { // can be undefined and not rendered in multi-measure rest
          numMeasures++;
        }
      }
    }
    if (numMeasures >= this.rules.SkyBottomLineBatchMinMeasures) {
      const calculator: SkyBottomLineBatchCalculator = new SkyBottomLineBatchCalculator(staffLines);
      calculator.calculateLines();
    } else {
      for (const staffLine of staffLines) {
        staffLine.SkyBottomLineCalculator.calculateLines();
      }
    }
  }

  /** Loading-path async mirror of {@link calculateSkyBottomLines}: identical lazy-cache reuse and output,
   *  but the (dominant) compute pass is chunked with event-loop yields. {@link onCellProcessed} reports
   *  (done, total) staff lines processed. */
  protected async calculateSkyBottomLinesAsync(yielder: CooperativeYielder,
                                               onCellProcessed?: (done: number, total: number) => void): Promise<void> {
    const allStaffLines: StaffLine[] = CollectionUtil.flat(this.musicSystems.map(musicSystem => musicSystem.StaffLines));
    this.resetOrnamentSlurClearances(allStaffLines);

    // Same lazy reuse as calculateSkyBottomLines: reuse stable interior systems' cached lines, compute the rest.
    const lazyCache: boolean = this.rules.LazyConsistentGraphic && this.rules.UseGeometricSkyBottomLineCalculation;
    const staffLinesToCompute: StaffLine[] = lazyCache ? [] : allStaffLines;
    const toCache: { key: string, staffLine: StaffLine }[] = [];
    const lastMeasureFormats: Map<SourceMeasure, IVerticalMeasureFormat> = new Map<SourceMeasure, IVerticalMeasureFormat>();
    if (lazyCache) {
      const lastSystemIndex: number = this.musicSystems.length - 1;
      for (let si: number = 0; si < this.musicSystems.length; si++) {
        const cacheable: boolean = si !== 0 && si !== lastSystemIndex;
        const systemStaffLines: StaffLine[] = this.musicSystems[si].StaffLines;
        for (let li: number = 0; li < systemStaffLines.length; li++) {
          const staffLine: StaffLine = systemStaffLines[li];
          const key: string = this.skyBottomLineCacheKey(staffLine, li);
          const cached: { sky: number[], bottom: number[] } = key ? this.skyBottomLineCache.get(key) : undefined;
          if (cached) {
            staffLine.SkyBottomLineCalculator.applyGeometricSkylineSideEffectsOnly(lastMeasureFormats);
            staffLine.SkyBottomLineCalculator.setLinesDirectly(cached.sky.slice(), cached.bottom.slice());
          } else {
            staffLinesToCompute.push(staffLine);
            if (cacheable && key) {
              toCache.push({ key, staffLine });
            }
          }
        }
      }
    }

    await this.computeSkyBottomLinesForAsync(staffLinesToCompute, yielder, lastMeasureFormats, onCellProcessed);

    for (const entry of toCache) {
      this.skyBottomLineCache.set(entry.key, { sky: entry.staffLine.SkyLine.slice(), bottom: entry.staffLine.BottomLine.slice() });
    }
  }

  /** Async mirror of {@link computeSkyBottomLinesFor}: same computation, chunked with event-loop yields.
   *  The geometric and per-staff-line paths yield after each staff line; the batch path is a single native
   *  call, so we yield around it. */
  private async computeSkyBottomLinesForAsync(staffLines: StaffLine[], yielder: CooperativeYielder,
                                              lastMeasureFormats: Map<SourceMeasure, IVerticalMeasureFormat>,
                                              onCellProcessed?: (done: number, total: number) => void): Promise<void> {
    const total: number = staffLines.length;
    if (total === 0) {
      onCellProcessed?.(0, 0);
      return;
    }
    if (this.rules.UseGeometricSkyBottomLineCalculation) {
      let done: number = 0;
      for (const staffLine of staffLines) {
        staffLine.SkyBottomLineCalculator.calculateLines(lastMeasureFormats);
        done++;
        onCellProcessed?.(done, total);
        if (yielder.needsYield) { await yielder.yieldNow(); }
      }
      return;
    }
    let numMeasures: number = 0; // number of graphical measures that are rendered
    for (const staffline of staffLines) {
      for (const measure of staffline.Measures) {
        if (measure) {
          numMeasures++;
        }
      }
    }
    if (numMeasures >= this.rules.SkyBottomLineBatchMinMeasures) {
      if (yielder.needsYield) { await yielder.yieldNow(); }
      const calculator: SkyBottomLineBatchCalculator = new SkyBottomLineBatchCalculator(staffLines);
      calculator.calculateLines();
      onCellProcessed?.(total, total);
      if (yielder.needsYield) { await yielder.yieldNow(); }
    } else {
      let done: number = 0;
      for (const staffLine of staffLines) {
        staffLine.SkyBottomLineCalculator.calculateLines();
        done++;
        onCellProcessed?.(done, total);
        if (yielder.needsYield) { await yielder.yieldNow(); }
      }
    }
  }

  /**
   * Places the words of multiExpression (see super), then stacks each new words label clear of the dynamics and wedges
   * of its staffline, see restackWordsClearOfDynamics().
   */
  protected calculateMoodAndUnknownExpression(multiExpression: MultiExpression, measureIndex: number, staffIndex: number): void {
    const staffLine: StaffLine = this.graphicalMusicSheet.MeasureList[measureIndex]?.[staffIndex]?.ParentStaffLine;
    const known: Set<AbstractGraphicalExpression> = new Set(staffLine?.AbstractExpressions);
    super.calculateMoodAndUnknownExpression(multiExpression, measureIndex, staffIndex);
    if (!staffLine) {
      return;
    }
    const words: GraphicalUnknownExpression[] = [];
    for (const expression of staffLine.AbstractExpressions) {
      if (expression instanceof GraphicalUnknownExpression && !known.has(expression)) {
        known.add(expression);
        words.push(expression);
      }
    }
    if (words.length > 0) {
      this.restackWordsClearOfDynamics(staffLine, words);
    }
  }

  /**
   * calculateLabel() places a words label at the sky/bottom line, which the dynamics and wedges (aligned onto a common
   * baseline before, see calculateExpressionAlignements()) have raised: the label's text touches them, and its box,
   * whose top/bottom margin reaches beyond the text, overlaps theirs (Enescu, Cantabile et Presto m37-38 on one system:
   * "cédez" under the third sf of m38). Stack such words DynamicExpressionSpacer beyond the dynamics and wedges and update
   * the sky/bottom line for their new position.
   * (Same as osmd-dart's VexFlowMusicSheetCalculator.restackWordsClearOfDynamics, which runs after the alignment there.)
   */
  private restackWordsClearOfDynamics(staffLine: StaffLine, words: GraphicalUnknownExpression[]): void {
    const boxes: { placement: PlacementEnum, left: number, right: number, top: number, bottom: number }[] = [];
    for (const expression of staffLine.AbstractExpressions) {
      if (expression instanceof GraphicalInstantaneousDynamicExpression) {
        const box: BoundingBox = expression.PositionAndShape;
        boxes.push({
          bottom: box.RelativePosition.y + box.BorderMarginBottom,
          left: box.RelativePosition.x + box.BorderMarginLeft,
          placement: expression.Placement,
          right: box.RelativePosition.x + box.BorderMarginRight,
          top: box.RelativePosition.y + box.BorderMarginTop,
        });
      } else if (expression instanceof GraphicalContinuousDynamicExpression) {
        const x0: number = expression.PositionAndShape.RelativePosition.x;
        const y0: number = expression.PositionAndShape.RelativePosition.y;
        if (expression.IsVerbal) {
          // the label is placed inside the expression's box
          const box: BoundingBox = expression.Label.PositionAndShape;
          boxes.push({
            bottom: y0 + box.RelativePosition.y + box.BorderMarginBottom,
            left: x0 + box.RelativePosition.x + box.BorderMarginLeft,
            placement: expression.ContinuousDynamic.Placement,
            right: x0 + box.RelativePosition.x + box.BorderMarginRight,
            top: y0 + box.RelativePosition.y + box.BorderMarginTop,
          });
        } else if (expression.Lines.length >= 2) {
          const box: BoundingBox = expression.PositionAndShape;
          boxes.push({
            bottom: y0 + box.BorderMarginBottom,
            left: x0 + box.BorderMarginLeft,
            placement: expression.ContinuousDynamic.Placement,
            right: x0 + box.BorderMarginRight,
            top: y0 + box.BorderMarginTop,
          });
        }
      }
    }
    if (boxes.length === 0) {
      return;
    }
    const shifts: Map<GraphicalUnknownExpression, number> = new Map();
    for (const word of words) {
      const below: boolean = word.Placement === PlacementEnum.Below;
      // Words beside the dynamic of their time were placed clear of the other expressions there; their box touches the
      //   dynamic's, which a rounding error can make an overlap (as in osmd-dart after the app's first-viewport render).
      if (word.besideDynamic || !below && word.Placement !== PlacementEnum.Above) {
        continue;
      }
      const label: BoundingBox = word.Label.PositionAndShape;
      const left: number = label.RelativePosition.x + label.BorderMarginLeft;
      const right: number = label.RelativePosition.x + label.BorderMarginRight;
      let top: number = label.RelativePosition.y + label.BorderMarginTop;
      let bottom: number = label.RelativePosition.y + label.BorderMarginBottom;
      let shift: number = 0;
      // moving past one box can run into the next one further out
      for (let pass: number = 0; pass < boxes.length; pass++) {
        let moved: boolean = false;
        for (const box of boxes) {
          if (box.placement !== word.Placement || box.left >= right || left >= box.right ||
              box.top - this.rules.DynamicExpressionSpacer >= bottom || top >= box.bottom + this.rules.DynamicExpressionSpacer) {
            continue;
          }
          const delta: number = below ? box.bottom + this.rules.DynamicExpressionSpacer - top :
            box.top - this.rules.DynamicExpressionSpacer - bottom;
          top += delta;
          bottom += delta;
          shift += delta;
          moved = true;
        }
        if (!moved) {
          break;
        }
      }
      shifts.set(word, shift);
    }
    // words written side by side in one row (MusicSheetCalculator.calculateWordsRow()) move out together, as far as the
    //   one of them that has to go farthest: "Fl.Conc." of the bass cue "[♯ Fl.Conc.]" under a p, its brackets not
    const farthest: (word: GraphicalUnknownExpression) => number = (word: GraphicalUnknownExpression): number => {
      const own: number = shifts.get(word) ?? 0;
      if (!word.wordsRow) {
        return own;
      }
      const all: number[] = word.wordsRow.map(member => shifts.get(member) ?? 0);
      return word.Placement === PlacementEnum.Below ? Math.max(own, ...all) : Math.min(own, ...all);
    };
    for (const word of shifts.keys()) {
      const shift: number = farthest(word);
      if (shift !== 0) {
        const label: BoundingBox = word.Label.PositionAndShape;
        label.RelativePosition = new PointF2D(label.RelativePosition.x, label.RelativePosition.y + shift);
        word.updateSkyBottomLine();
      }
    }
  }

  /**
   * Re-adjust the x positioning of expressions. Update the skyline afterwards
   */
  protected calculateExpressionAlignements(): void {
    for (const musicSystem of this.musicSystems) {
      for (const staffLine of musicSystem.StaffLines) {
        try {
          (<VexFlowStaffLine>staffLine).AlignmentManager.alignDynamicExpressions();
          staffLine.AbstractExpressions.forEach(ae => {
            ae.updateSkyBottomLine();
          });
        } catch (e) {
          // TODO still necessary when calculation of expression fails, see calculateDynamicExpressionsForMultiExpression()
          //   see calculateGraphicalContinuousDynamic(), also in MusicSheetCalculator.
        }
      }
    }
  }


  /**
   * Check if the tied graphical note belongs to any beams or tuplets and react accordingly.
   * @param tiedGraphicalNote
   * @param beams
   * @param activeClef
   * @param octaveShiftValue
   * @param graphicalStaffEntry
   * @param duration
   * @param openTie
   * @param isLastTieNote
   */
  protected handleTiedGraphicalNote(tiedGraphicalNote: GraphicalNote, beams: Beam[], activeClef: ClefInstruction,
                                    octaveShiftValue: OctaveEnum, graphicalStaffEntry: GraphicalStaffEntry, duration: Fraction,
                                    openTie: Tie, isLastTieNote: boolean): void {
    return;
  }

  /**
   * Is called if a note is part of a beam.
   * @param graphicalNote
   * @param beam
   * @param openBeams a list of all currently open beams
   */
  protected handleBeam(graphicalNote: GraphicalNote, beam: Beam, openBeams: Beam[]): void {
    (graphicalNote.parentVoiceEntry.parentStaffEntry.parentMeasure as VexFlowMeasure).handleBeam(graphicalNote, beam);
  }

  protected handleVoiceEntryLyrics(voiceEntry: VoiceEntry, graphicalStaffEntry: GraphicalStaffEntry, lyricWords: LyricWord[],
                                   onlyNewVerses: boolean = false): void {
    voiceEntry.LyricsEntries.forEach((key: string, lyricsEntry: LyricsEntry) => {
      if (onlyNewVerses && graphicalStaffEntry.LyricsEntries.some((entry: GraphicalLyricEntry): boolean =>
        entry.LyricsEntry.VerseNumber === lyricsEntry.VerseNumber)) {
        return; // the staff entry has a lyric of this verse already
      }
      const graphicalLyricEntry: GraphicalLyricEntry = new GraphicalLyricEntry(lyricsEntry,
                                                                               graphicalStaffEntry,
                                                                               this.rules.LyricsHeight,
                                                                               this.rules.StaffHeight);

      graphicalStaffEntry.LyricsEntries.push(graphicalLyricEntry);

      if (lyricsEntry.Word) {
        graphicalLyricEntry.ParentLyricWord = this.registerGraphicalLyricWord(lyricsEntry.Word, graphicalLyricEntry, lyricWords);
      }
      if (lyricsEntry.NextWord) { // the word begun by the second syllable of the entry's elision
        graphicalLyricEntry.NextLyricWord = this.registerGraphicalLyricWord(lyricsEntry.NextWord, graphicalLyricEntry, lyricWords);
      }
    });
    attachVerseCues(graphicalStaffEntry, this.rules);
  }

  /** Enters graphicalLyricEntry into the GraphicalLyricWord of word (created when word is new), which is kept in
   *  this.graphicalLyricWords, in step with the open lyricWords, until every syllable has its graphical entry. */
  private registerGraphicalLyricWord(word: LyricWord, graphicalLyricEntry: GraphicalLyricEntry, lyricWords: LyricWord[]): GraphicalLyricWord {
    const lyricsEntryIndex: number = word.Syllables.indexOf(graphicalLyricEntry.LyricsEntry);
    let index: number = lyricWords.indexOf(word);
    if (index === -1) {
      lyricWords.push(word);
      index = lyricWords.indexOf(word);
    }
    let graphicalLyricWord: GraphicalLyricWord;
    if (this.graphicalLyricWords.length === 0 || index > this.graphicalLyricWords.length - 1) {
      graphicalLyricWord = new GraphicalLyricWord(word);
      graphicalLyricWord.GraphicalLyricsEntries[lyricsEntryIndex] = graphicalLyricEntry;
      this.graphicalLyricWords.push(graphicalLyricWord);
    } else {
      graphicalLyricWord = this.graphicalLyricWords[index];
      graphicalLyricWord.GraphicalLyricsEntries[lyricsEntryIndex] = graphicalLyricEntry;
      if (graphicalLyricWord.isFilled()) {
        lyricWords.splice(index, 1);
        this.graphicalLyricWords.splice(this.graphicalLyricWords.indexOf(graphicalLyricWord), 1);
      }
    }
    return graphicalLyricWord;
  }

  protected handleVoiceEntryOrnaments(ornamentContainer: OrnamentContainer, voiceEntry: VoiceEntry, graphicalStaffEntry: GraphicalStaffEntry): void {
    return;
  }

  /**
   * Raise an ornament above the notes over a slur above that would touch it, after the slurs are laid out.
   * A slur clears an ornament under it when it can (GraphicalSlur.liftOverOrnaments()); an ornament over the
   * slur's first or last note, or one the slur would need a steep arch to clear, goes over the slur, with
   * GraphicalSlur.ornamentClearance between them (Couperin, Concerts royaux I Prelude m7: the pincé over F#5, after
   * the grace note the slur starts on). Over a slur the clearance counts from the slur's outer edge, drawn
   * GraphicalSlur.thickness over its curve. The sky line reserves the ornament's new place.
   */
  protected layoutOrnament(ornaments: OrnamentContainer, voiceEntry: VoiceEntry, graphicalStaffEntry: GraphicalStaffEntry): void {
    const measure: VexFlowMeasure = graphicalStaffEntry.parentMeasure as VexFlowMeasure;
    const staffLine: StaffLine = measure.ParentStaffLine;
    if (!staffLine || !measure.OrnamentInk) {
      return;
    }
    const ornamentsOfEntry: any[] = [];
    for (const gve of graphicalStaffEntry.graphicalVoiceEntries) {
      if (gve.parentVoiceEntry === voiceEntry) {
        ornamentsOfEntry.push(...((gve as VexFlowVoiceEntry).vfStaveNote as any)?.getModifiers?.() ?? []);
      }
    }
    for (const ink of measure.OrnamentInk) {
      if (ornamentsOfEntry.indexOf(ink.ornament) < 0) {
        continue;
      }
      let raise: number = Math.max(VexFlowMusicSheetCalculator.raiseOverSlursAbove(ink, staffLine),
                                   VexFlowMusicSheetCalculator.raiseOverRaisedAccents(measure, ink));
      // up over an inner slur it can touch the outer one, if that couldn't clear it (GraphicalSlur.liftOverOrnaments()): over
      //   that one too. As in osmd-dart.
      for (let pass: number = 0; raise > 0 && pass < 3; pass++) {
        const more: number = VexFlowMusicSheetCalculator.raiseOverSlursAbove(
          { left: ink.left, right: ink.right, top: ink.top - raise, bottom: ink.bottom - raise }, staffLine);
        if (more <= 0) {
          break;
        }
        raise += more;
      }
      if (raise > 0) {
        ink.ornament.slurClearanceYShift = -raise * unitInPixels;
        staffLine.SkyBottomLineCalculator.updateSkyLineInRange(ink.left, ink.right, ink.top - raise);
        this.marksRaisedOverSlurs.push({ staffLine, left: ink.left, right: ink.right, top: ink.top - raise, bottom: ink.bottom - raise });
        this.moveFingeringsWithMark(measure, staffLine, ink.ornament.getNote?.(), ink, raise, true);
      }
    }
    // The same below the notes (a lower voice, Couperin, Concerts royaux I Menuet en trio): an ornament a slur
    //   below would touch goes under the slur.
    for (const ink of measure.BelowOrnamentInk) {
      if (ornamentsOfEntry.indexOf(ink.ornament) < 0) {
        continue;
      }
      const drop: number = VexFlowMusicSheetCalculator.dropUnderSlursBelow(ink, staffLine);
      if (drop > 0) {
        ink.ornament.slurClearanceYShift = drop * unitInPixels;
        staffLine.SkyBottomLineCalculator.updateBottomLineInRange(ink.left, ink.right, ink.bottom + drop);
        this.moveFingeringsWithMark(measure, staffLine, ink.ornament.getNote?.(), ink, drop, false);
      }
    }
  }

  /**
   * Moves the fingerings of a mark's note stacked on the mark (over its width, beyond it) along with the mark that
   * layoutFermatasOverSlurs() or layoutOrnament() moved beyond a slur, by the same lift (units, outward), and reserves their new
   * place in the sky (bottom) line and for the measure numbers (marksRaisedOverSlurs). Like upstream 2.2.1 moving them with the
   * marks it places outside a slur (GraphicalSlur.placeArticulationsOutside(), off in the fork, see
   * EngravingRules.SlurPlacesArticulationsOutside): the fingering of a note with an accent at a slur's start stayed where the
   * accent was, on the raised accent (upstream's test_slur_articulations_outside m.7).
   */
  private moveFingeringsWithMark(measure: VexFlowMeasure, staffLine: StaffLine, vfNote: any,
                                 ink: { left: number, right: number, top: number, bottom: number }, lift: number, above: boolean): void {
    if (!(lift > 0) || !vfNote) {
      return;
    }
    const entry: GraphicalStaffEntry = measure.staffEntries.find(staffEntry => staffEntry.graphicalVoiceEntries.some(
      gve => (gve as VexFlowVoiceEntry).vfStaveNote === vfNote));
    for (const fingering of entry?.FingeringEntries ?? []) {
      const box: BoundingBox = fingering.PositionAndShape;
      const left: number = box.RelativePosition.x + box.BorderLeft;
      const right: number = box.RelativePosition.x + box.BorderRight;
      if (right <= ink.left || left >= ink.right) {
        continue;
      }
      // beyond the mark (a fingering's box overlaps the ink of the mark under it by its margin)
      const beyond: boolean = above ? box.RelativePosition.y + box.BorderBottom <= ink.bottom
        : box.RelativePosition.y + box.BorderTop >= ink.top;
      if (!beyond) {
        continue;
      }
      box.RelativePosition.y += above ? -lift : lift;
      if (above) {
        const top: number = box.RelativePosition.y + box.BorderTop;
        staffLine.SkyBottomLineCalculator.updateSkyLineInRange(left, right, top);
        this.marksRaisedOverSlurs.push({ staffLine, left, right, top, bottom: box.RelativePosition.y + box.BorderBottom });
      } else {
        staffLine.SkyBottomLineCalculator.updateBottomLineInRange(left, right, box.RelativePosition.y + box.BorderBottom);
      }
    }
  }

  /** How far an ornament above the notes goes up over an accent (marcato) of its note that layoutFermatasOverSlurs() moved
   *  over a slur (0: none). VexFlow stacks the ornament over the accent by their text lines (the ornament's text line is
   *  the accent's plus the accent's height + 0.5 rounded up to a half line, 1.5 for an accent), and the accent's move leaves
   *  that out: the trill of Weber Op.74 III m135 and m137 (an accent on the note the slur starts from) was drawn on the
   *  moved accent (81sabo WIII-RENDER09; in osmd-dart too). It goes up to that text line over the moved accent as drawn
   *  (snapped to the staff, articulation.js raisedInkTop()), with its accidental mark and wavy line (user decision 10-28,
   *  D1 1). As in osmd-dart (_raiseOverRaisedAccents). */
  private static raiseOverRaisedAccents(measure: VexFlowMeasure,
                                        ink: { ornament: any, left: number, right: number, top: number, bottom: number }): number {
    const note: any = ink.ornament.getNote();
    let raise: number = 0;
    for (const accent of measure.AccentInk) {
      if (!accent.above || accent.accent.getNote() !== note) {
        continue;
      }
      const lift: number = -(accent.accent.slurClearanceYShift ?? 0) / unitInPixels;
      if (lift <= 0) {
        continue;
      }
      // where the accent is drawn: snapped to the staff, it can go up by more than its shift
      const top: number = accent.accent.raisedInkTop?.(accent.accent.slurClearanceYShift) ?? accent.top - lift;
      const bottom: number = top + accent.bottom - accent.top;
      // (Articulation.format's text lines of an articulation above: its height + 0.5, rounded up to a half line)
      const increment: number = Math.ceil((accent.accent.glyph.getMetrics().height / 10 + 0.5) / 0.5) * 0.5;
      raise = Math.max(raise, ink.bottom - (bottom - increment));
    }
    return raise;
  }

  /** How far a fermata goes on, away from its note, to clear the end of a tie of the note on its side (0: none): the tie ends
   *  beside the note head, at the fermata's tip (Schumann, Die beiden Grenadiere, piano m82: the tie into G2 all but touched the
   *  inverted fermata under the last chord). Or to clear the arc of the grace notes before the note on that side, no
   *  GraphicalSlur either, which ends beside the head too (Vieuxtemps, Élégie Op.30, viola part m49: from the grace F6 through
   *  the fermata over G5). Same as osmd-dart. */
  private static fermataMoveBeyondTies(ink: { fermata: any, above: boolean, left: number, right: number, top: number, bottom: number },
                                       measure: VexFlowMeasure): number {
    const note: any = ink.fermata.getNote?.();
    const lines: number[] = note?.getKeyProps?.().map((key: any) => key.line);
    if (!lines) {
      return 0;
    }
    const measures: GraphicalMeasure[] = measure.ParentStaffLine.Measures;
    const next: GraphicalMeasure = measures[measures.indexOf(measure) + 1]; // draws the ties over the barline to it
    const clearance: number = 0.6; // from the tie's end: the tie goes on toward the fermata from there
    const side: number = ink.above ? -1 : 1;
    let move: number = 0;
    for (const tie of [...measure.vfTies, ...(next instanceof VexFlowMeasure ? next.vfTies : [])] as any[]) {
      const indices: number[] = tie.last_note === note ? tie.last_indices : tie.first_note === note ? tie.first_indices : undefined;
      if (!indices || tie instanceof VF.TabSlide || (tie.direction || note.getStemDirection()) !== side) {
        continue;
      }
      for (const index of indices) {
        const tieEnd: number = 5 - lines[index] + side * tie.render_options.y_shift / unitInPixels;
        move = Math.max(move, ink.above ? ink.bottom + clearance - tieEnd
          : tieEnd + clearance - ink.top);
      }
    }
    return Math.max(move, VexFlowMusicSheetCalculator.moveBeyondGraceArc(note, ink, measure, 1.5));
  }

  /** How far a mark of note goes on, away from it, to clear the arc of the grace notes before the note on its side (0: none), no
   *  GraphicalSlur either: a fermata, or an accent (Arends, Concertino op. 7, Piano m290, the arc from the grace D2 to F3 through
   *  the accent under it), over whose last `widths` widths the arc goes to the head. Same as osmd-dart. */
  private static moveBeyondGraceArc(note: any, ink: { above: boolean, left: number, right: number, top: number, bottom: number },
                                    measure: VexFlowMeasure, widths: number): number {
    const side: number = ink.above ? -1 : 1;
    let move: number = 0;
    // (not in the first pass of a layout, before the sky and bottom lines are there: the arc is the last layout's)
    for (const group of measure.ParentStaffLine.SkyLine ? note?.modifiers ?? [] : []) {
      const arc: { direction: number, width: number, y: (t: number) => number } = group.arc;
      if (!arc || arc.direction !== side || !(arc.width > 0)) {
        continue;
      }
      // the part of the arc under (over) the mark, which stands over the head the arc ends at or just after
      const from: number = Math.max(0, 1 - widths * (ink.right - ink.left) / arc.width);
      for (let i: number = 0; i <= 16; i++) {
        const y: number = arc.y(from + (1 - from) * i / 16);
        move = Math.max(move, ink.above ? ink.bottom + GraphicalSlur.ornamentClearance - y : y + GraphicalSlur.ornamentClearance - ink.top);
      }
    }
    return move;
  }

  /** How far ink below the notes goes down to clear the slurs below that would touch it (0: none), like raiseOverSlursAbove(). */
  private static dropUnderSlursBelow(ink: { left: number, right: number, top: number, bottom: number }, staffLine: StaffLine,
                                     inside: number = GraphicalSlur.ornamentClearance - 0.1,
                                     skip: Set<GraphicalSlur> = new Set()): number {
    const clearance: number = GraphicalSlur.ornamentClearance;
    const over: number = clearance + GraphicalSlur.thickness;
    let drop: number = 0;
    for (const slur of staffLine.GraphicalSlurs) {
      if (slur.placement !== PlacementEnum.Below || !slur.bezierStartPt || skip.has(slur)) {
        continue;
      }
      let curveBottom: number = Number.NEGATIVE_INFINITY;
      let touches: boolean = false;
      for (let i: number = 0; i <= 128; i++) {
        // (calculateCurvePointAtIndex(1) is (0, 0), not the end point: a slur ending just inside the mark's width touched it unseen)
        const point: PointF2D = i < 128 ? slur.calculateCurvePointAtIndex(i / 128) : slur.bezierEndPt;
        if (point.x < ink.left || point.x > ink.right) {
          continue;
        }
        curveBottom = Math.max(curveBottom, point.y);
        if (point.y > ink.top - over + 0.1 && point.y < ink.bottom + inside) {
          touches = true;
        }
      }
      if (touches) {
        drop = Math.max(drop, curveBottom + over - ink.top);
      }
    }
    return drop;
  }

  /** How far ink above the notes goes up to clear the slurs above that would touch it (0: none), see layoutOrnament().
   *  A slur over the ink clears it when it stays inside over its top (a slur lifted over an ornament clears it by the
   *  full clearance; one over a tuplet number by any space, see layoutFermatasOverSlurs()). */
  private static raiseOverSlursAbove(ink: { left: number, right: number, top: number, bottom: number }, staffLine: StaffLine,
                                     inside: number = GraphicalSlur.ornamentClearance - 0.1,
                                     skip: Set<GraphicalSlur> = new Set()): number {
    return GraphicalSlur.raiseOverSlursAbove(ink, staffLine.GraphicalSlurs, inside, skip);
  }

  /** The ink of the sign that an editorial "[" and "]" at timestamp above (or below) the staff enclose: the rest there if the
   *  brackets are written at a height within the staff, else the fermata on their side, else the articulations there, else the
   *  number of the tuplet over (under) that time. With its move beyond a slur. As in osmd-dart (inkInsideEditorialBrackets()). */
  protected override inkInsideEditorialBrackets(measure: GraphicalMeasure, timestamp: Fraction, above: boolean, withinStaff: boolean):
    { left: number, right: number, top: number, bottom: number } {
    if (!(measure instanceof VexFlowMeasure)) {
      return undefined;
    }
    const stave: any = measure.getVFStave();
    const measureX: number = measure.PositionAndShape.RelativePosition.x;
    const unitX: (px: number) => number = px => measureX + (px - stave.getX()) / unitInPixels;
    const unitY: (px: number) => number = px => (px - stave.getYForLine(0)) / unitInPixels;
    let ink: { left: number, right: number, top: number, bottom: number } = undefined;
    const add: (left: number, top: number, right: number, bottom: number) => void = (left, top, right, bottom) => {
      ink = !ink ? { left, right, top, bottom } : {
        left: Math.min(ink.left, left), right: Math.max(ink.right, right),
        top: Math.min(ink.top, top), bottom: Math.max(ink.bottom, bottom),
      };
    };
    const side: number = above ? VF.Modifier.Position.ABOVE : VF.Modifier.Position.BELOW;
    const notes: any[] = [];
    for (const staffEntry of measure.staffEntries) {
      if (!staffEntry.relInMeasureTimestamp?.Equals(timestamp)) {
        continue;
      }
      for (const gve of staffEntry.graphicalVoiceEntries) {
        const note: any = (gve as VexFlowVoiceEntry).vfStaveNote;
        if (note instanceof VF.StaveNote && gve.notes.some(n => n.sourceNote.PrintObject)) {
          notes.push(note);
        }
      }
    }
    if (withinStaff) {
      for (const rest of notes.filter(note => note.isRest())) {
        const box: any = rest.getBoundingBox();
        // (VexFlow gives most rests no height)
        const extent: { above: number, below: number } = VexFlowConverter.restExtent(rest.duration);
        const y: number = unitY(rest.getYs()[0]);
        add(unitX(box.getX()), extent ? y - extent.above : unitY(box.getY()),
            unitX(box.getX() + box.getW()), extent ? y + extent.below : unitY(box.getY() + box.getH()));
      }
      if (ink) {
        return ink;
      }
    }
    for (const fermata of measure.FermataInk) {
      if (fermata.above === above && notes.includes(fermata.fermata.note)) {
        const move: number = (fermata.fermata.slurClearanceYShift ?? 0) / unitInPixels;
        add(fermata.left, fermata.top + move, fermata.right, fermata.bottom + move);
      }
    }
    const articulations: any[] = [];
    for (const note of notes) {
      articulations.push(...note.getModifiers().filter((modifier: any) =>
        modifier instanceof VF.Articulation && modifier.getPosition() === side));
    }
    // (a fermata beyond an ornament of its note, which draws it)
    for (const sign of articulations) {
      const ornament: any = sign.type === "a@a" || sign.type === "a@u" ? sign.stackingOrnament?.() : undefined;
      if (ornament && sign.stackedInk) {
        const move: number = ornament.slurClearanceYShift ?? 0;
        add(measureX + sign.stackedInk.left / unitInPixels, (sign.stackedInk.top + move) / unitInPixels,
            measureX + sign.stackedInk.right / unitInPixels, (sign.stackedInk.bottom + move) / unitInPixels);
      }
    }
    if (ink) {
      return ink;
    }
    for (const accent of measure.AccentInk.filter(a => articulations.includes(a.accent))) {
      const shift: number = accent.accent.slurClearanceYShift ?? 0;
      const top: number = (above && shift !== 0 ? accent.accent.raisedInkTop?.(shift) : undefined) ?? accent.top + shift / unitInPixels;
      add(accent.left, top, accent.right, top + accent.bottom - accent.top);
    }
    for (const sign of articulations) {
      const extent: { top: number, bottom: number } = sign.goesOutsideSlurs && sign.layoutInk ? undefined : sign.inkYExtent?.();
      if (!extent) {
        continue;
      }
      const centre: number = sign.note.getModifierStartXY(side, sign.index).x + (sign.getXShift?.() ?? 0);
      const half: number = sign.glyph.getMetrics().width / 2;
      add(unitX(centre - half), unitY(extent.top), unitX(centre + half), unitY(extent.bottom));
    }
    if (ink) {
      return ink;
    }
    const timeOf: (note: any) => Fraction = note => measure.staffEntries.find(staffEntry =>
      staffEntry.graphicalVoiceEntries.some(gve => (gve as VexFlowVoiceEntry).vfStaveNote === note))?.relInMeasureTimestamp;
    for (const tupletNumber of measure.TupletNumberInk) {
      // (the ink of a bracketed tuplet covers its bracket too)
      if (tupletNumber.above !== above || tupletNumber.bracketed) {
        continue;
      }
      const tupletNotes: any[] = tupletNumber.tuplet.getNotes();
      const from: Fraction = timeOf(tupletNotes[0]);
      const to: Fraction = timeOf(tupletNotes[tupletNotes.length - 1]);
      if (from && to && from.RealValue <= timestamp.RealValue + 1e-6 && timestamp.RealValue <= to.RealValue + 1e-6) {
        return { left: tupletNumber.left, right: tupletNumber.right, top: tupletNumber.top, bottom: tupletNumber.bottom };
      }
    }
    return undefined;
  }

  /**
   * A fermata above a note goes over a slur above that would touch it, like an ornament (layoutOrnament()): the slur
   * ends at its note's stem, where the fermata is (Torelli, Tu lo sai, piano m38 and m44; Giordani, Caro mio ben, voice m29:
   * the slur from the fermata's note). The sky line reserves the fermata's new place.
   */
  /** The fermatas and above-staff ornaments of the staff line's measures where they are drawn (with their raise over a slur),
   *  for the measure numbers (raiseMeasureNumbersOverRaisedMarks()). */
  protected measureMarkInk(staffLine: StaffLine): { staffLine: StaffLine, left: number, right: number, top: number, bottom: number }[] {
    const marks: { staffLine: StaffLine, left: number, right: number, top: number, bottom: number }[] = [];
    for (const measure of staffLine.Measures) {
      if (!(measure instanceof VexFlowMeasure)) {
        continue;
      }
      for (const ink of measure.FermataInk.filter(fermata => fermata.above)) {
        const shift: number = (ink.fermata.slurClearanceYShift ?? 0) / unitInPixels;
        marks.push({ staffLine, left: ink.left, right: ink.right, top: ink.top + shift, bottom: ink.bottom + shift });
      }
      for (const ink of measure.OrnamentInk) {
        const shift: number = (ink.ornament.slurClearanceYShift ?? 0) / unitInPixels;
        marks.push({ staffLine, left: ink.left, right: ink.right, top: ink.top + shift, bottom: ink.bottom + shift });
      }
    }
    return marks;
  }

  /** A fermata stays outside the accent of its note that went outside a slur (V. Herbert, Ah! Sweet Mystery of Life, piano
   *  m11 and m19: the slur's end touched only the accent, which went over it into the fermata). As in osmd-dart. */
  private raiseFermatasOverMovedAccents(measure: VexFlowMeasure, staffLine: StaffLine): void {
    const gap: number = 0.3;
    for (const accent of measure.AccentInk) {
      const shift: number = (accent.accent.slurClearanceYShift ?? 0) / unitInPixels;
      if (accent.above ? shift >= 0 : shift <= 0) {
        continue;
      }
      const top: number = (accent.above ? accent.accent.raisedInkTop?.(accent.accent.slurClearanceYShift) : undefined) ?? accent.top + shift;
      const bottom: number = top + accent.bottom - accent.top;
      for (const ink of measure.FermataInk) {
        if (ink.above !== accent.above || ink.fermata.getNote?.() !== accent.accent.getNote?.()) {
          continue;
        }
        const own: number = (ink.fermata.slurClearanceYShift ?? 0) / unitInPixels;
        const move: number = ink.above ? ink.bottom + own - (top - gap) : bottom + gap - (ink.top + own);
        if (move <= 0) {
          continue;
        }
        const moved: number = ink.above ? own - move : own + move;
        const placed: { left: number, top: number, right: number, bottom: number } =
          { left: ink.left, top: ink.top + own, right: ink.right, bottom: ink.bottom + own };
        ink.fermata.slurClearanceYShift = moved * unitInPixels;
        if (ink.above) {
          staffLine.SkyBottomLineCalculator.updateSkyLineInRange(ink.left, ink.right, ink.top + moved);
          this.marksRaisedOverSlurs.push({ staffLine, left: ink.left, right: ink.right, top: ink.top + moved, bottom: ink.bottom + moved });
        } else {
          staffLine.SkyBottomLineCalculator.updateBottomLineInRange(ink.left, ink.right, ink.bottom + moved);
        }
        this.moveFingeringsWithMark(measure, staffLine, ink.fermata.getNote?.(), placed, move, ink.above);
      }
    }
  }

  protected layoutFermatasOverSlurs(measure: GraphicalMeasure): void {
    const staffLine: StaffLine = measure.ParentStaffLine;
    if (!staffLine || !(measure instanceof VexFlowMeasure)) {
      return;
    }
    for (const ink of measure.FermataInk) {
      if (!ink.above) {
        // An inverted fermata below goes under a slur below that would touch it, as an accent below: the slur ends at its
        //   note's stem, where the fermata is (Methodist Hymnal 460, Lead, Kindly Light m18: the slur's end ran into the
        //   fermata under the last chord). As in osmd-dart.
        const drop: number = Math.max(VexFlowMusicSheetCalculator.dropUnderSlursBelow(ink, staffLine),
                                      VexFlowMusicSheetCalculator.fermataMoveBeyondTies(ink, measure));
        if (drop > 0) {
          ink.fermata.slurClearanceYShift = drop * unitInPixels;
          staffLine.SkyBottomLineCalculator.updateBottomLineInRange(ink.left, ink.right, ink.bottom + drop);
          this.moveFingeringsWithMark(measure, staffLine, ink.fermata.getNote?.(), ink, drop, false);
        }
        continue;
      }
      const raise: number = Math.max(VexFlowMusicSheetCalculator.raiseOverSlursAbove(ink, staffLine),
                                     VexFlowMusicSheetCalculator.fermataMoveBeyondTies(ink, measure));
      if (raise > 0) {
        ink.fermata.slurClearanceYShift = -raise * unitInPixels;
        staffLine.SkyBottomLineCalculator.updateSkyLineInRange(ink.left, ink.right, ink.top - raise);
        this.marksRaisedOverSlurs.push({ staffLine, left: ink.left, right: ink.right, top: ink.top - raise, bottom: ink.bottom - raise });
        this.moveFingeringsWithMark(measure, staffLine, ink.fermata.getNote?.(), ink, raise, true);
      }
    }
    // Accents and marcatos go outside a slur on their side that would touch them (GraphicalSlur.goesOutsideSlurs()): the
    //   slur starts and ends at its notes, the accent moves over (under) it. As in osmd-dart.
    for (const ink of measure.AccentInk) {
      if (ink.above) {
        // Include the pointed ends at a slur endpoint as in osmd-dart. Under a
        // stacked tuplet the number and accent are already spaced together below.
        const stacked: boolean = measure.TupletNumberInk.some(n => n.above && n.left < ink.right && n.right > ink.left);
        const arc: number = VexFlowMusicSheetCalculator.moveBeyondGraceArc(ink.accent.getNote?.(), ink, measure, 0.75);
        const raise: number = VexFlowMusicSheetCalculator.beyondEachSlur(arc, move => VexFlowMusicSheetCalculator.raiseOverSlursAbove(
          stacked ? { ...ink, top: ink.top - move, bottom: ink.bottom - move } : {
          left: ink.left - 0.15, top: ink.top - move, right: ink.right + 0.15, bottom: ink.bottom + 0.25 - move,
        }, staffLine));
        if (raise > 0) {
          ink.accent.slurClearanceYShift = -raise * unitInPixels;
          // (where draw() puts it: snapped to the staff it can go up by more than the raise, articulation.js raisedInkTop())
          const top: number = ink.accent.raisedInkTop?.(ink.accent.slurClearanceYShift) ?? ink.top - raise;
          staffLine.SkyBottomLineCalculator.updateSkyLineInRange(ink.left, ink.right, top);
          this.marksRaisedOverSlurs.push({ staffLine, left: ink.left, right: ink.right, top, bottom: top + ink.bottom - ink.top });
          this.moveFingeringsWithMark(measure, staffLine, ink.accent.getNote?.(), ink, ink.top - top, true);
        }
      } else {
        const arc: number = VexFlowMusicSheetCalculator.moveBeyondGraceArc(ink.accent.getNote?.(), ink, measure, 0.75);
        const drop: number = VexFlowMusicSheetCalculator.beyondEachSlur(arc, move =>
          VexFlowMusicSheetCalculator.dropUnderSlursBelow({ ...ink, top: ink.top + move, bottom: ink.bottom + move }, staffLine));
        if (drop > 0) {
          ink.accent.slurClearanceYShift = drop * unitInPixels;
          staffLine.SkyBottomLineCalculator.updateBottomLineInRange(ink.left, ink.right, ink.bottom + drop);
          this.moveFingeringsWithMark(measure, staffLine, ink.accent.getNote?.(), ink, drop, false);
        }
      }
    }
    this.raiseFermatasOverMovedAccents(measure, staffLine);
    // A tuplet number a slur on its side would touch goes outside the slur: a bracketed tuplet with its bracket
    //   (Bellini, Torna, vezzosa Fillide m104, L'allegro marinaro m37), an unbracketed number the slur can't clear
    //   (GraphicalSlur lifts a slur over a number in its middle half when that takes a modest raise; Per pietà, bell'idol
    //   mio m58). A number under a slur that clears it at all stays inside. As in osmd-dart.
    //   The tuplets of a levelGroup (VexFlowMeasure.levelConsecutiveTuplets(), one height) move together, by the largest
    //   move of their numbers, when a slur that starts or ends inside one of them touches its number
    //   (tupletUnitTouchedInside()): a slur from inside the first of two triplets lifted only its 3 over it, the second
    //   staying under the slur over it (Hummel, Trumpet Concerto II m20-22). Otherwise each number moves on its own, as
    //   before: under a slur over all of them (Lotti, Pur dicesti m69, a number over a short slur under the long one;
    //   Prokofiev, Violin Concerto No. 1 I, violin m58, the last 3 over the slur over four triplets at its end), and with
    //   slurs over their own tuplets (Paisiello, Il mio ben quando verrà m22, the numbers inside).
    //   A number also goes over the marks lifted over a slur before that it would touch (an accent: Lalo, Symphonie
    //   espagnole III, violin m44, the accent of C5 over the slur from it went on the 3's bracket).
    const raisedMarks: { staffLine: StaffLine, left: number, right: number, top: number, bottom: number }[] =
      this.marksRaisedOverSlurs.filter(mark => mark.staffLine === staffLine);
    const units: any[][] = [];
    for (const ink of measure.TupletNumberInk) {
      const group: any[] = ink.tuplet.levelMembers?.();
      const unit: any[] = group ? units.find(u => u[0].tuplet.levelMembers?.()?.[0] === group[0]) : undefined;
      if (unit) {
        unit.push(ink);
      } else {
        units.push([ink]);
      }
    }
    for (const unit of units) {
      const moves: { amount: number, trace: number[], unlifted: boolean }[] =
        unit.map(ink => this.tupletNumberMoveBeyondSlurs(ink, staffLine, raisedMarks));
      if (unit.length > 1 && VexFlowMusicSheetCalculator.tupletUnitTouchedInside(unit, staffLine)) {
        const largest: { amount: number, trace: number[] } =
          moves.reduce((a, b) => b.amount > a.amount ? b : a);
        unit.forEach(ink => this.moveTupletNumber(ink, largest, measure, staffLine));
      } else if (unit.length > 1 && moves.some(move => move.unlifted)) {
        // A number another slur lifts that the slur over its tuplet can't lift on over goes over that slur too; the
        //   others of its group go with it, beyond all the slurs (Hummel, Trumpet Concerto II m24: a slur into the
        //   first note of two triplets under a slur from that note over both; the first 3 went over both slurs, the
        //   second stayed under the long one)
        const together: { amount: number, trace: number[] } = this.tupletUnitMoveBeyondAllSlurs(unit, moves, staffLine,
                                                                                                raisedMarks);
        unit.forEach(ink => this.moveTupletNumber(ink, together, measure, staffLine));
      } else {
        unit.forEach((ink, i) => this.moveTupletNumber(ink, moves[i], measure, staffLine));
      }
    }
  }

  /** `move`, the way (units) an accent goes, and on by what `further` adds at each place until no slur touches it: over the
   *  slur from its note it came to lie on a second slur over that one (Romberg, Wanting You, piano m40: G3 under the slur
   *  from D3 to B flat 3, with a slur of its own to the same note). Same as osmd-dart. */
  private static beyondEachSlur(move: number, further: (move: number) => number): number {
    for (let pass: number = 0; pass < 3; pass++) {
      const more: number = further(move);
      if (more <= 0.01) {
        break;
      }
      move += more;
    }
    return move;
  }

  /** Whether a slur on the side of the numbers of a levelGroup that starts or ends inside one of their tuplets without
   *  covering it touches that tuplet's number, with no slur over all of them (see layoutTupletNumbersOverSlurs()). */
  private static tupletUnitTouchedInside(inks: any[], staffLine: StaffLine): boolean {
    const placement: PlacementEnum = inks[0].above ? PlacementEnum.Above : PlacementEnum.Below;
    const onSide: GraphicalSlur[] = staffLine.GraphicalSlurs.filter(slur => slur.placement === placement && slur.bezierStartPt);
    if (onSide.some(slur => inks.every(ink => slur.coversTuplet(ink.tuplet)))) {
      return false;
    }
    const within: (x: number, ink: any) => boolean = (x, ink) => x >= ink.left && x <= ink.right;
    return inks.some(ink => {
      const inside: Set<GraphicalSlur> = new Set(onSide.filter(slur => !slur.coversTuplet(ink.tuplet) &&
        (within(slur.bezierStartPt.x, ink) || within(slur.bezierEndPt.x, ink))));
      if (inside.size === 0) {
        return false;
      }
      const others: Set<GraphicalSlur> = new Set(onSide.filter(slur => !inside.has(slur)));
      return (ink.above ? VexFlowMusicSheetCalculator.raiseOverSlursAbove(ink, staffLine, 0, others)
        : VexFlowMusicSheetCalculator.dropUnderSlursBelow(ink, staffLine, 0, others)) > 0;
    });
  }

  /** The left and right of a tuplet number, on to the end of a slur on its side right beside it (within
   *  VexFlowMeasure.TupletNumberSideClearance): the slur from the first note of a triplet to the second ended at the number's foot
   *  and read as one sign with it (Brahms, Sonata Op.38 I m22, violoncello, in the app). Same as osmd-dart. */
  private static tupletNumberSpan(ink: any, staffLine: StaffLine): [number, number] {
    const side: number = VexFlowMeasure.TupletNumberSideClearance;
    const placement: PlacementEnum = ink.above ? PlacementEnum.Above : PlacementEnum.Below;
    let [left, right]: [number, number] = [ink.left, ink.right];
    for (const slur of staffLine.GraphicalSlurs) {
      if (slur.placement !== placement || !slur.bezierStartPt) {
        continue;
      }
      if (slur.bezierEndPt.x < ink.left && slur.bezierEndPt.x >= ink.left - side) {
        left = Math.min(left, slur.bezierEndPt.x);
      }
      if (slur.bezierStartPt.x > ink.right && slur.bezierStartPt.x <= ink.right + side) {
        right = Math.max(right, slur.bezierStartPt.x);
      }
    }
    return [left, right];
  }

  /** How far (units, away from the notes) a tuplet number goes beyond the slurs on its side that would touch it, and
   *  beyond the marks lifted over the slurs before (raisedMarks) that it would touch, with the passes taken (the trace). */
  private tupletNumberMoveBeyondSlurs(ink: any, staffLine: StaffLine,
                                      raisedMarks: { left: number, right: number, top: number, bottom: number }[]):
    { amount: number, trace: number[], unlifted: boolean } {
    if (ink.arc && VexFlowMusicSheetCalculator.slursPassArc(ink, staffLine, raisedMarks)) {
      return { amount: 0, trace: [], unlifted: false };
    }
    const [spanLeft, spanRight]: [number, number] = VexFlowMusicSheetCalculator.tupletNumberSpan(ink, staffLine);
    if (ink.above) {
      // A number over a shorter slur in its tuplet stays under a slur over the whole tuplet, which lifts on over it
      //   when that takes a modest lift (GraphicalSlur.liftOverRaisedNumber(); Lotti, Pur dicesti, o bocca bella m69
      //   and m163, a slur over two triplets and one over the first two notes: the Ricordi print has the first 3
      //   between them). Otherwise (over one slur it can meet another one over both) it goes over all of them.
      const covering: Set<GraphicalSlur> = new Set(staffLine.GraphicalSlurs.filter(
        slur => slur.placement === PlacementEnum.Above && slur.bezierStartPt && slur.coversTuplet(ink.tuplet)));
      let raise: number = 0;
      let trace: number[] = [];
      let unlifted: boolean = false;
      const raiseOver: (skip: Set<GraphicalSlur>) => void = skip => {
        for (let pass: number = 0; pass < 3; pass++) {
          const more: number = VexFlowMusicSheetCalculator.raiseOverSlursAbove(
            { left: skip.size > 0 ? ink.left : spanLeft, right: skip.size > 0 ? ink.right : spanRight,
              top: ink.top - raise, bottom: ink.bottom - raise }, staffLine, 0, skip);
          if (more <= 0) {
            break;
          }
          raise += more;
          trace.push(more);
        }
      };
      if (covering.size > 0) {
        raiseOver(covering);
        if (raise > 0 && ![...covering].every(slur => slur.liftOverRaisedNumber(
          staffLine, ink.tuplet, ink.left, ink.top - raise, ink.right))) {
          raise = 0;
          trace = [];
          unlifted = true;
        }
      }
      if (raise <= 0) {
        raiseOver(new Set());
      }
      const clearance: number = GraphicalSlur.ornamentClearance;
      // (a mark right beside the number touches it too: the > of a quarter and the 3 after it read as one sign, Rachmaninoff,
      //   Cello Sonata Op. 19 IV, cello m166)
      const side: number = VexFlowMeasure.TupletNumberSideClearance;
      for (let pass: number = 0; pass < 3; pass++) {
        let more: number = 0;
        for (const mark of raisedMarks) {
          if (mark.right + side > ink.left && mark.left - side < ink.right &&
              mark.top < ink.bottom - raise + clearance && mark.bottom > ink.top - raise - clearance) {
            more = Math.max(more, ink.bottom - raise + clearance - mark.top);
          }
        }
        if (more <= 0) {
          break;
        }
        raise += more;
        trace.push(more);
      }
      return { amount: raise, trace, unlifted };
    }
    let drop: number = 0;
    const drops: number[] = [];
    for (let pass: number = 0; pass < 3; pass++) {
      const more: number = VexFlowMusicSheetCalculator.dropUnderSlursBelow(
        { left: spanLeft, right: spanRight, top: ink.top + drop, bottom: ink.bottom + drop }, staffLine, 0);
      if (more <= 0) {
        break;
      }
      drop += more;
      drops.push(more);
    }
    return { amount: drop, trace: drops, unlifted: false };
  }

  /** Whether the slurs on the side of a curved tuplet bracket, one of them on over its first or last note, pass outside its
   *  arc, though they may touch its box beside the arc's low ends, and no mark lifted over a slur touches the box (see
   *  GraphicalSlur.getYPastArticulations()). As in osmd-dart. */
  private static slursPassArc(ink: any, staffLine: StaffLine,
                              raisedMarks: { left: number, right: number, top: number, bottom: number }[]): boolean {
    const placement: PlacementEnum = ink.above ? PlacementEnum.Above : PlacementEnum.Below;
    if (!staffLine.GraphicalSlurs.some(slur => slur.placement === placement && slur.bezierStartPt && slur.coversTuplet(ink.tuplet)) ||
        raisedMarks.some(mark => mark.right > ink.left && mark.left < ink.right && mark.top < ink.bottom && mark.bottom > ink.top)) {
      return false;
    }
    for (let i: number = 0; i + 1 < ink.arc.length; i++) {
      const [a, b]: { x: number, y: number }[] = [ink.arc[i], ink.arc[i + 1]];
      const stroke: { left: number, right: number, top: number, bottom: number } =
        { left: a.x, right: b.x, top: Math.min(a.y, b.y), bottom: Math.max(a.y, b.y) };
      if ((ink.above ? VexFlowMusicSheetCalculator.raiseOverSlursAbove(stroke, staffLine, 0)
        : VexFlowMusicSheetCalculator.dropUnderSlursBelow(stroke, staffLine, 0)) > 0) {
        return false;
      }
    }
    return true;
  }

  /** The move of the numbers of a levelGroup together beyond all the slurs on their side and the marks lifted over them
   *  (raisedMarks): from the largest of their own moves, on until none of them touches any (see
   *  layoutFermatasOverSlurs()). Over the notes only (unlifted moves). */
  private tupletUnitMoveBeyondAllSlurs(inks: any[], moves: { amount: number, trace: number[] }[], staffLine: StaffLine,
                                       raisedMarks: { left: number, right: number, top: number, bottom: number }[]):
    { amount: number, trace: number[] } {
    const largest: { amount: number, trace: number[] } = moves.reduce((a, b) => b.amount > a.amount ? b : a);
    let raise: number = largest.amount;
    const trace: number[] = largest.trace.slice();
    const clearance: number = GraphicalSlur.ornamentClearance;
    const side: number = VexFlowMeasure.TupletNumberSideClearance;
    for (let pass: number = 0; pass < 3; pass++) {
      let more: number = 0;
      for (const ink of inks) {
        const box: { left: number, right: number, top: number, bottom: number } =
          { left: ink.left, right: ink.right, top: ink.top - raise, bottom: ink.bottom - raise };
        more = Math.max(more, VexFlowMusicSheetCalculator.raiseOverSlursAbove(box, staffLine, 0));
        for (const mark of raisedMarks) {
          if (mark.right + side > box.left && mark.left - side < box.right &&
              mark.top < box.bottom + clearance && mark.bottom > box.top - clearance) {
            more = Math.max(more, box.bottom + clearance - mark.top);
          }
        }
      }
      if (more <= 0) {
        break;
      }
      raise += more;
      trace.push(more);
    }
    return { amount: raise, trace };
  }

  /** Moves a tuplet number by a move of tupletNumberMoveBeyondSlurs(), away from its notes, and reserves its new place. */
  private moveTupletNumber(ink: any, move: { amount: number, trace: number[] }, measure: VexFlowMeasure,
                           staffLine: StaffLine): void {
    measure.TupletNumberSlurRaiseTrace.set(ink.tuplet, move.trace.slice());
    if (move.amount <= 0) {
      return;
    }
    const options: any = ink.tuplet.options;
    if (ink.above) {
      options.y_offset = (options.y_offset || 0) - move.amount * unitInPixels;
      staffLine.SkyBottomLineCalculator.updateSkyLineInRange(ink.left, ink.right, ink.top - move.amount);
      this.marksRaisedOverSlurs.push({ staffLine, left: ink.left, right: ink.right, top: ink.top - move.amount,
        bottom: ink.bottom - move.amount });
    } else {
      options.y_offset = (options.y_offset || 0) + move.amount * unitInPixels;
      staffLine.SkyBottomLineCalculator.updateBottomLineInRange(ink.left, ink.right, ink.bottom + move.amount);
    }
  }

  /**
   * Add articulations to the given vexflow staff entry.
   * @param articulations
   * @param voiceEntry
   * @param graphicalStaffEntry
   */
  protected handleVoiceEntryArticulations(articulations: Articulation[],
                                          voiceEntry: VoiceEntry, staffEntry: GraphicalStaffEntry): void {
    // uncomment this when implementing:
    // let vfse: VexFlowStaffEntry = (graphicalStaffEntry as VexFlowStaffEntry);

    return;
  }

  /**
   * Add technical instructions to the given vexflow staff entry.
   * @param technicalInstructions
   * @param voiceEntry
   * @param staffEntry
   */
  protected handleVoiceEntryTechnicalInstructions(technicalInstructions: TechnicalInstruction[],
                                                  voiceEntry: VoiceEntry, staffEntry: GraphicalStaffEntry): void {
    // uncomment this when implementing:
    // let vfse: VexFlowStaffEntry = (graphicalStaffEntry as VexFlowStaffEntry);
    return;
  }

  /**
   * Is called if a note is part of a tuplet.
   * @param graphicalNote
   * @param tuplet
   * @param openTuplets a list of all currently open tuplets
   */
  protected handleTuplet(graphicalNote: GraphicalNote, tuplet: Tuplet, openTuplets: Tuplet[]): void {
    (graphicalNote.parentVoiceEntry.parentStaffEntry.parentMeasure as VexFlowMeasure).handleTuplet(graphicalNote, tuplet);
  }

  /**
   * Find the Index of the item of the array of all VexFlow Slurs that holds a specified slur
   * @param gSlurs
   * @param slur
   */
  public findIndexGraphicalSlurFromSlur(gSlurs: GraphicalSlur[], slur: Slur): number {
    for (let slurIndex: number = 0; slurIndex < gSlurs.length; slurIndex++) {
      if (gSlurs[slurIndex].slur === slur) {
        return slurIndex;
      }
    }
    return -1;
  }
  public indexOfGraphicalGlissFromGliss(gGlissandi: GraphicalGlissando[], glissando: Glissando): number {
    for (let glissIndex: number = 0; glissIndex < gGlissandi.length; glissIndex++) {
      if (gGlissandi[glissIndex].Glissando === glissando) {
        return glissIndex;
      }
    }
    return -1;
  }
  /* VexFlow Version - for later use
  public findIndexVFSlurFromSlur(vfSlurs: VexFlowSlur[], slur: Slur): number {
        for (let slurIndex: number = 0; slurIndex < vfSlurs.length; slurIndex++) {
            if (vfSlurs[slurIndex].vfSlur === slur) {
                return slurIndex;
            }
        }
  }
  */

  // Generate all Graphical Slurs and attach them to the staffline
  /** Returns whether a repeat sign replaces the note's graphical measure. */
  private measureRepeatHidesNote(note: Note): boolean {
    const parentMeasure: GraphicalMeasure = this.rules.GNote(note)?.parentVoiceEntry?.parentStaffEntry?.parentMeasure;
    return parentMeasure?.NotesAreAbbreviated === true;
  }

  /**
   * Whether a slur from one staff of an instrument to the other is drawn as two pieces, one on each staff, instead of
   * one curve between the placed staves (CrossStaffCurve): when its notes are in different systems (Schumann, Myrthen 15
   * m5-7 in both platforms' layouts; the curve between two staves can't be drawn across a system break). In one system
   * the slur is one curve however far its notes are (Myrthen 14 m12-14, 15 m41-43: the curve clears the notes between
   * them, decision Q1 10-08). Same as osmd-dart.
   */
  private crossStaffSlurIsSplit(slur: Slur): boolean {
    if (!slur.isCrossed()) {
      return false;
    }
    const startMeasure: GraphicalMeasure = this.rules.GNote(slur.StartNote)?.parentVoiceEntry?.parentStaffEntry?.parentMeasure;
    const endMeasure: GraphicalMeasure = this.rules.GNote(slur.EndNote)?.parentVoiceEntry?.parentStaffEntry?.parentMeasure;
    if (!startMeasure?.ParentStaffLine || !endMeasure?.ParentStaffLine) {
      return false;
    }
    return startMeasure.ParentStaffLine.ParentMusicSystem !== endMeasure.ParentStaffLine.ParentMusicSystem;
  }

  /**
   * The first piece of a slur drawn as two pieces (crossStaffSlurIsSplit()) whose voice has gone over to the end note's staff
   * by the end of the start note's system: a slur from its start note to the voice's last note there, one curve between the
   * staves (CrossStaffCurve) that goes on to the end of the system (GraphicalSlur.toSystemEnd). It was cut at a barline
   * within the system into a piece on each staff, the first running over a staff the voice had left (Beethoven, Cello
   * Sonata Op. 69 I, piano m51-52; Rachmaninoff, Cello Sonata II, piano m92). So too where the voice's beams go to and fro between
   * the staves and it ends the system back on the start note's, the slur placed on the end note's side: to its last note on the
   * end note's staff (Chopin, Cello Sonata Op. 65 I, piano m6-9: over the right hand's notes to the end of m8, its last four
   * sixteenths in the left hand's staff). Undefined where the pieces stay as they are:
   * no XML placement, a slur running between the staves or over its beam on the other staff. Same as osmd-dart.
   */
  private crossStaffFirstPiece(slur: Slur): Slur {
    if (!this.rules.SlurPlacementFromXML || slur.PlacementXml !== PlacementEnum.Above && slur.PlacementXml !== PlacementEnum.Below ||
        this.slurRunsBetweenStaves(slur) || this.slurStartsAtOtherStaffsBeam(slur)) {
      return undefined;
    }
    const system: MusicSystem =
      this.rules.GNote(slur.StartNote)?.parentVoiceEntry?.parentStaffEntry?.parentMeasure?.ParentStaffLine?.ParentMusicSystem;
    const from: number = slur.StartNote.getAbsoluteTimestamp().RealValue;
    const to: number = slur.EndNote.getAbsoluteTimestamp().RealValue;
    const endStaff: Staff = slur.EndNote.ParentStaff;
    let last: Note = undefined;
    let lastTime: number = from;
    let lastOnEndStaff: Note = undefined;
    let beamedAcross: boolean = false;
    for (const voiceEntry of slur.StartNote.ParentVoiceEntry.ParentVoice.VoiceEntries) {
      const note: Note = voiceEntry.IsGrace ? undefined : voiceEntry.Notes.find(n => !n.isRest() && n.PrintObject);
      const time: number = note?.getAbsoluteTimestamp().RealValue;
      if (!note || time <= lastTime || time >= to) {
        continue;
      }
      if (this.rules.GNote(note)?.parentVoiceEntry?.parentStaffEntry?.parentMeasure?.ParentStaffLine?.ParentMusicSystem === system) {
        last = note;
        lastTime = time;
        if (note.ParentStaff === endStaff) {
          lastOnEndStaff = note;
          beamedAcross ||= !!note.NoteBeam?.Notes.some(beamed => beamed.ParentStaff === slur.StartNote.ParentStaff);
        }
      }
    }
    if (last && last.ParentStaff !== endStaff && beamedAcross && slur.PlacementXml ===
        (endStaff.idInMusicSheet < slur.StartNote.ParentStaff.idInMusicSheet ? PlacementEnum.Above : PlacementEnum.Below)) {
      last = lastOnEndStaff;
    }
    if (!system || !last || last.ParentStaff !== endStaff) {
      return undefined;
    }
    const piece: Slur = new Slur();
    piece.StartNote = slur.StartNote;
    piece.EndNote = last;
    piece.PlacementXml = slur.PlacementXml;
    piece.LineType = slur.LineType;
    return piece;
  }

  /**
   * The last piece of a slur drawn as two pieces (crossStaffSlurIsSplit()) whose voice begins the end note's system on the
   * start note's staff: a slur from the voice's first note there to its end note, one curve between the staves
   * (CrossStaffCurve) from the start of the system (GraphicalSlur.fromSystemStart). It was a piece on the end note's staff
   * from the start of the system, under the notes on the other staff and through the stems between them (Brahms, Sonata
   * Op. 120 No. 1 III, piano m35-36: from the left hand's rest to its F3, under the right hand's G4 E4 C4). Undefined where
   * the pieces stay as they are, see crossStaffFirstPiece(), and where the voice doesn't change from the one staff to the
   * other in one beam. Same as osmd-dart.
   */
  private crossStaffLastPiece(slur: Slur): Slur {
    if (!this.rules.SlurPlacementFromXML || slur.PlacementXml !== PlacementEnum.Above && slur.PlacementXml !== PlacementEnum.Below ||
        this.slurRunsBetweenStaves(slur) || this.slurStartsAtOtherStaffsBeam(slur)) {
      return undefined;
    }
    const systemOf: (note: Note) => MusicSystem = (note: Note): MusicSystem =>
      this.rules.GNote(note)?.parentVoiceEntry?.parentStaffEntry?.parentMeasure?.ParentStaffLine?.ParentMusicSystem;
    const system: MusicSystem = systemOf(slur.EndNote);
    if (!system) {
      return undefined;
    }
    const from: number = slur.StartNote.getAbsoluteTimestamp().RealValue;
    let first: Note = undefined;
    let firstTime: number = slur.EndNote.getAbsoluteTimestamp().RealValue;
    for (const voiceEntry of slur.StartNote.ParentVoiceEntry.ParentVoice.VoiceEntries) {
      const note: Note = voiceEntry.IsGrace ? undefined : voiceEntry.Notes.find(n => !n.isRest() && n.PrintObject);
      const time: number = note?.getAbsoluteTimestamp().RealValue;
      if (!note || time <= from || time >= firstTime) {
        continue;
      }
      if (systemOf(note) === system) {
        first = note;
        firstTime = time;
      }
    }
    if (!first || first.ParentStaff !== slur.StartNote.ParentStaff || !first.NoteBeam ||
      first.NoteBeam !== slur.EndNote.NoteBeam && !this.beamReachesStaffBefore(first, slur.EndNote, slur.PlacementXml)) {
      return undefined;
    }
    const piece: Slur = new Slur();
    piece.StartNote = first;
    piece.EndNote = slur.EndNote;
    piece.PlacementXml = slur.PlacementXml;
    piece.LineType = slur.LineType;
    return piece;
  }

  /** Whether the beam of the first note goes on to notes on the end note's staff after it, before that note, all its stems to the
   *  slur's side: the slur goes over that beam (Brahms, Cello Sonata No. 1 I, piano m181: D#4 on the right hand's staff, C4 A3 F#3 on
   *  the left hand's, and the slur's end at D#3; from its start on the left hand's staff the piece ran through the three stems). */
  private beamReachesStaffBefore(first: Note, endNote: Note, placement: PlacementEnum): boolean {
    const stem: StemDirectionType = placement === PlacementEnum.Above ? StemDirectionType.Up : StemDirectionType.Down;
    const notes: Note[] = first.NoteBeam.Notes;
    const last: Note = notes[notes.length - 1];
    return notes.every(note => note.ParentVoiceEntry.WantedStemDirection === stem) && last.ParentStaff === endNote.ParentStaff &&
      last.getAbsoluteTimestamp().lt(endNote.getAbsoluteTimestamp());
  }

  /**
   * The CrossStaffCurve of a slur from the start entry's note to a note on another staff of the same system — or, both
   * notes on one staff, over its voice's notes on innerLine (sameStaffSlurInnerLine()) — held by the measures it spans
   * on both staves; undefined when its end note is not placed in this system.
   */
  private crossStaffCurveOf(gSlur: GraphicalSlur, startEntry: GraphicalStaffEntry, innerLine: StaffLine = undefined): CrossStaffCurve {
    const slur: Slur = gSlur.slur;
    const start: GraphicalNote = this.rules.GNote(slur.StartNote);
    const end: GraphicalNote = slur.EndNote ? this.rules.GNote(slur.EndNote) : undefined;
    const startLine: StaffLine = startEntry.parentMeasure.ParentStaffLine;
    const endLine: StaffLine = end?.parentVoiceEntry?.parentStaffEntry?.parentMeasure?.ParentStaffLine;
    const sameStaff: boolean = !!startLine && startLine === endLine;
    const otherLine: StaffLine = sameStaff ? innerLine : endLine;
    if (!start || !end || !startLine || !endLine || !otherLine || startLine === otherLine ||
        startLine.ParentMusicSystem !== endLine.ParentMusicSystem || startLine.ParentMusicSystem !== otherLine.ParentMusicSystem) {
      return undefined;
    }
    const from: number = slur.StartNote.SourceMeasure.measureListIndex;
    const to: number = slur.EndNote.SourceMeasure.measureListIndex;
    const participants: GraphicalMeasure[] = [];
    for (const line of [startLine, otherLine]) {
      for (const measure of line.Measures) {
        const index: number = measure.parentSourceMeasure?.measureListIndex;
        if (index !== undefined && index >= from && index <= to) {
          participants.push(measure);
        }
      }
    }
    const curve: CrossStaffCurve = CrossStaffCurve.slur(gSlur, start, end, participants, sameStaff ? otherLine : undefined);
    for (const measure of participants) {
      (measure as VexFlowMeasure).crossStaffCurves?.push(curve);
    }
    gSlur.crossStaffCurve = curve;
    return curve;
  }

  /** Forgets the curves between staves of the last layout: the measures are kept from one layout to the next. */
  protected clearCrossStaffCurves(): void {
    for (const measures of this.graphicalMusicSheet.MeasureList) {
      for (const measure of measures) {
        if (measure instanceof VexFlowMeasure) {
          measure.crossStaffCurves = [];
        }
      }
    }
  }

  /** A tie from one staff of an instrument to another staff of it in the same system: one curve between the placed
   *  staves (CrossStaffCurve), not a VexFlow StaveTie (it can't arch between two staves' notes: it ran nearly straight
   *  across both and the beams between them, Schumann, Myrthen 10 m72-73) nor two stubs (10-07). Held by the start and
   *  the end note's measures. Same as osmd-dart VexFlowMeasure._buildTies. */
  protected layoutCrossStaffTie(tie: GraphicalTie): void {
    if (!tie.StartNote || !tie.EndNote) {
      return;
    }
    const startMeasure: GraphicalMeasure = tie.StartNote.parentVoiceEntry.parentStaffEntry.parentMeasure;
    const endMeasure: GraphicalMeasure = tie.EndNote.parentVoiceEntry.parentStaffEntry.parentMeasure;
    const curve: CrossStaffCurve = CrossStaffCurve.tie(tie.StartNote, tie.EndNote,
                                                       tie.Tie.getTieDirection(tie.StartNote.sourceNote), [startMeasure, endMeasure]);
    for (const measure of curve.participants) {
      (measure as VexFlowMeasure).crossStaffCurves?.push(curve);
    }
  }

  protected leftEdgeOfHeads(measure: GraphicalMeasure, timestamp: Fraction): number {
    const entry: GraphicalStaffEntry = measure?.staffEntries.find(e => e.relInMeasureTimestamp?.Equals(timestamp));
    const lefts: number[] = (entry?.graphicalVoiceEntries ?? [])
      .map(gve => (gve as VexFlowVoiceEntry).vfStaveNote as any)
      .filter(note => note?.preFormatted && note.getNoteHeadBeginX && !note.isRest())
      .map(note => note.getNoteHeadBeginX() - note.getStave().getX());
    return lefts.length > 0 ? measure.PositionAndShape.RelativePosition.x + Math.min(...lefts) / unitInPixels : undefined;
  }

  /** A slur's curve between two staves is calculated with the staves' preliminary distance to reserve its outer sides
   *  (over the upper staff, under the lower one) before the expressions are placed; the drawer calculates it again
   *  between the placed staves (CrossStaffCurve). */
  protected reserveCrossStaffCurves(): void {
    for (const musicSystem of this.musicSystems) {
      const geometry: CrossStaffCurveLayoutGeometry = new CrossStaffCurveLayoutGeometry(musicSystem.PositionAndShape);
      for (const staffLine of musicSystem.StaffLines) {
        this.crossStaffCurveSamples.delete(staffLine);
      }
      for (const staffLine of musicSystem.StaffLines) {
        for (const gSlur of staffLine.GraphicalSlurs) {
          const curve: CrossStaffCurve = gSlur.crossStaffCurve;
          if (curve && curve.calculate(this.rules, geometry)) {
            curve.reserveOuterSides(this.rules, geometry);
            if (curve.isTie) {
              continue;
            }
            const samples: PointF2D[] = curve.sample();
            for (const line of musicSystem.StaffLines) {
              const origin: PointF2D = geometry.origin(line);
              if (!this.crossStaffCurveSamples.has(line)) {
                this.crossStaffCurveSamples.set(line, []);
              }
              this.crossStaffCurveSamples.get(line).push(samples.map(point => new PointF2D(point.x - origin.x,
                                                                                         point.y - origin.y)));
            }
          }
        }
      }
      this.raiseMeasureNumbersOverCrossStaffCurves(musicSystem);
    }
  }

  /** The measure numbers are placed before the slurs between the staves are calculated: one that such a slur runs through at its
   *  end on the numbers' staff goes over it, as over a slur of that staff (raiseMeasureNumberOverSlurs(); Schumann, Reverie, arr.
   *  for viola, piano m105: the left hand's slur up to the right hand's half note went through the 105 over it). As osmd-dart. */
  private raiseMeasureNumbersOverCrossStaffCurves(musicSystem: MusicSystem): void {
    if (musicSystem.MeasureNumberLabels.length === 0 || this.rules.SlurGoesOverMeasureNumbers) {
      return;
    }
    const staffLine: StaffLine = this.measureNumberStaffLine(musicSystem);
    const staffX: number = staffLine.PositionAndShape.RelativePosition.x;
    const clearance: number = MusicSheetCalculator.measureNumberClearance;
    for (const curve of this.crossStaffCurveSamples.get(staffLine) ?? []) {
      for (const label of musicSystem.MeasureNumberLabels) {
        const box: BoundingBox = label.PositionAndShape;
        const left: number = box.RelativePosition.x + box.BorderMarginLeft - staffX - this.measureNumberInkSide;
        const right: number = box.RelativePosition.x + box.BorderMarginRight - staffX + this.measureNumberInkSide;
        const ys: number[] = curve.filter(point => point.x >= left && point.x <= right).map(point => point.y);
        if (ys.length === 0) {
          continue;
        }
        const limit: number = Math.min(...ys) - GraphicalSlur.thickness - clearance;
        const labelBottom: number = box.RelativePosition.y + box.BorderMarginBottom;
        // (a number clear over the curve or under it stays)
        if (labelBottom <= limit || box.RelativePosition.y + box.BorderMarginTop >= Math.max(...ys) + clearance) {
          continue;
        }
        box.RelativePosition = new PointF2D(box.RelativePosition.x, box.RelativePosition.y - (labelBottom - limit));
        const start: number = box.RelativePosition.x - staffX;
        staffLine.SkyBottomLineCalculator.updateSkyLineInRange(start, start - box.BorderLeft + box.BorderRight,
                                                               box.RelativePosition.y + box.BorderMarginTop);
      }
    }
  }

  /** Each staff line's curves between staves as reserveCrossStaffCurves() calculated them, relative to the staff line
   *  (sampled): the wedges of the staff line they run through go beyond them (wedgeBeyondCrossStaffCurves()). */
  private crossStaffCurveSamples: Map<StaffLine, PointF2D[][]> = new Map();

  /**
   * The y of a wedge's centre line from left to right on its staff line (idealY, below it or above it, opening high)
   * moved beyond the slurs' curves between the staves that would cross it (CrossStaffCurve.wedgeMove()): a slur from the
   * left hand up to the right hand running through a crescendo under the right hand passes over it, the crescendo under
   * the curve (Bowen, Viola Sonata No. 2 m141-142: the slur from the left hand's A2 to the right hand's A5 went through
   * both lines of the crescendo under the right hand's beam; the print has the crescendo under the slur; user decision
   * 2026-11-16). A wedge clear of the curves (beside them, or between a curve and its staff) stays. The curve is the one
   * calculated with the staves' preliminary distance (reserveCrossStaffCurves()): the wedge's new place enters the
   * bottom (sky) line, and the staves move apart for it; the drawer moves the wedge on beyond the curve as drawn between
   * the placed staves (the curve's end on the other staff moved with it), short of that staff's notes
   * (VexFlowMusicSheetDrawer.crossStaffWedgeOffsetOf()). As in osmd-dart.
   */
  protected wedgeBeyondCrossStaffCurves(staffLine: StaffLine, left: number, right: number, idealY: number,
                                        opening: number, below: boolean): number {
    const curves: PointF2D[][] = this.crossStaffCurveSamples.get(staffLine);
    if (!curves) {
      return idealY;
    }
    return idealY + CrossStaffCurve.wedgeLayoutMove(curves, left, right, idealY - opening / 2, idealY + opening / 2, below,
                                                    this.rules.StaffHeight);
  }

  /**
   * Widens the tuplet numbers (with their brackets) in the sky and bottom lines by VexFlowMeasure.TupletNumberSideClearance
   * on their left and right, after the notes' lines are saved and before the expressions are placed: the lines have a
   * number's ink only where it is, so a dynamic whose box ended just short of a number beside it was placed by the notes
   * under it, at the number's height (Stamitz, Flute Concerto Op. 29 m73: the mf left of the 3 under a triplet, touching it
   * on the web; the app's mf, a glyph box 0.6 wider, reached the 3 and went under it). Where the numbers are now, after their
   * moves outside the slurs. As in osmd-dart.
   */
  protected reserveTupletNumberSides(): void {
    const side: number = VexFlowMeasure.TupletNumberSideClearance;
    for (const musicSystem of this.musicSystems) {
      for (const staffLine of musicSystem.StaffLines) {
        const lines: SkyBottomLineCalculator = staffLine.SkyBottomLineCalculator;
        for (const measure of staffLine.Measures) {
          if (!(measure instanceof VexFlowMeasure)) {
            continue;
          }
          for (const ink of measure.TupletNumberInk) {
            if (ink.above) {
              lines.updateSkyLineInRange(ink.left - side, ink.right + side, ink.top);
            } else {
              lines.updateBottomLineInRange(ink.left - side, ink.right + side, ink.bottom);
            }
          }
        }
      }
    }
  }

  /** On a dashed line's later systems, the line keeps clear of the numbers' ink: their sides reserved above ended it at its start
   *  (Reger, Suite Op.131d No.1 I m23: the "2" of the first beat under the line of "rit." from m22). Same as osmd-dart. */
  protected outermostTupletNumberY(staffLine: StaffLine, startX: number, endX: number, below: boolean): number {
    const side: number = VexFlowMeasure.TupletNumberSideClearance;
    let y: number;
    for (const measure of staffLine.Measures) {
      for (const ink of measure instanceof VexFlowMeasure ? measure.TupletNumberInk : []) {
        if (ink.above !== below && ink.left - side < endX && ink.right + side > startX) {
          y = below ? Math.max(y ?? ink.bottom, ink.bottom) : Math.min(y ?? ink.top, ink.top);
        }
      }
    }
    return y;
  }

  /**
   * For a slur placed above whose two notes lie on one staff while its voice's notes between them lie on the staff
   * above (Bellini, Sogno d'infanzia m36 and 41 more, L'allegro marinaro m33-41: the left hand's E3 to its G3 over the
   * right hand's E4 C4 under a cross-staff beam — the source arches over the beam and those notes, an ordinary slur,
   * clearing its own staff only, ran under the beam across the stems; decision Q1 10-08, A), the staff line of those
   * notes: the slur is one curve over them and the beam as a slur between the staves (CrossStaffCurve, innerLine).
   * Undefined for an ordinary slur: its voice's notes between on its own staff or on a staff below, placed below or
   * not placed (below the left hand is right as it is), or its notes in different systems (see sameStaffFirstPiece()). Only
   * a note beamed with a note of the slur's staff counts — the voice itself crossing over: a voice number used on both
   * staves for two lines at once (Parisotti E03 m12: the left hand's D3-D2 under the right hand's C4s of "voice 2") or
   * a figure beamed staff by staff (Myrthen 3 m2: the left hand's run, the right hand's own beam, the source's slur
   * under the right hand) stays an ordinary slur. Same as osmd-dart.
   */
  private sameStaffSlurInnerLine(slur: Slur): StaffLine {
    const startNote: Note = slur.StartNote;
    const endNote: Note = slur.EndNote;
    if (!startNote || !endNote || slur.isCrossed() || !this.rules.SlurPlacementFromXML || slur.PlacementXml !== PlacementEnum.Above) {
      return undefined;
    }
    const start: GraphicalNote = this.rules.GNote(startNote);
    const end: GraphicalNote = this.rules.GNote(endNote);
    const startLine: StaffLine = start?.parentVoiceEntry?.parentStaffEntry?.parentMeasure?.ParentStaffLine;
    const endLine: StaffLine = end?.parentVoiceEntry?.parentStaffEntry?.parentMeasure?.ParentStaffLine;
    if (!startLine || startLine !== endLine) {
      return undefined;
    }
    const from: number = startNote.getAbsoluteTimestamp().RealValue;
    const to: number = endNote.getAbsoluteTimestamp().RealValue;
    for (const voiceEntry of startNote.ParentVoiceEntry.ParentVoice.VoiceEntries) {
      if (voiceEntry.IsGrace) {
        continue;
      }
      for (const note of voiceEntry.Notes) {
        if (note.isRest() || !note.PrintObject || note.ParentStaff === startNote.ParentStaff) {
          continue;
        }
        const time: number = note.getAbsoluteTimestamp().RealValue;
        if (time <= from || time >= to) {
          continue;
        }
        if (!note.NoteBeam?.Notes.some(beamed => beamed.ParentStaff === startNote.ParentStaff)) {
          continue;
        }
        const line: StaffLine = this.rules.GNote(note)?.parentVoiceEntry?.parentStaffEntry?.parentMeasure?.ParentStaffLine;
        if (!line || line.ParentMusicSystem !== startLine.ParentMusicSystem) {
          continue;
        }
        if (line.PositionAndShape.RelativePosition.y < startLine.PositionAndShape.RelativePosition.y) {
          return line;
        }
      }
    }
    return undefined;
  }

  /**
   * The first piece of a slur as in sameStaffSlurInnerLine() whose end note is in a later system: a slur from its start
   * note to its voice's last note in the start note's system, one curve over the notes on the staff above that goes on to
   * the end of the system (GraphicalSlur.toSystemEnd). As an ordinary piece it cleared its own staff only and ran under the
   * beam, across the stems (Rachmaninoff, Cello Sonata Op.19 IV, piano m22: over the C5 in a system, under it at a system
   * break). Undefined for any other slur, and where the voice's last note there is on another staff. Same as osmd-dart.
   */
  private sameStaffFirstPiece(slur: Slur): Slur {
    if (!slur.StartNote || !slur.EndNote || slur.isCrossed() || !this.rules.SlurPlacementFromXML ||
        slur.PlacementXml !== PlacementEnum.Above) {
      return undefined;
    }
    const systemOf: (note: Note) => MusicSystem = (note: Note): MusicSystem =>
      this.rules.GNote(note)?.parentVoiceEntry?.parentStaffEntry?.parentMeasure?.ParentStaffLine?.ParentMusicSystem;
    const system: MusicSystem = systemOf(slur.StartNote);
    if (!system || systemOf(slur.EndNote) === system) {
      return undefined;
    }
    const to: number = slur.EndNote.getAbsoluteTimestamp().RealValue;
    let last: Note = undefined;
    let lastTime: number = slur.StartNote.getAbsoluteTimestamp().RealValue;
    for (const voiceEntry of slur.StartNote.ParentVoiceEntry.ParentVoice.VoiceEntries) {
      const note: Note = voiceEntry.IsGrace ? undefined : voiceEntry.Notes.find(n => !n.isRest() && n.PrintObject);
      const time: number = note?.getAbsoluteTimestamp().RealValue;
      if (note && time > lastTime && time < to && systemOf(note) === system) {
        last = note;
        lastTime = time;
      }
    }
    if (!last || last.ParentStaff !== slur.StartNote.ParentStaff) {
      return undefined;
    }
    const piece: Slur = new Slur();
    piece.StartNote = slur.StartNote;
    piece.EndNote = last;
    piece.PlacementXml = slur.PlacementXml;
    piece.LineType = slur.LineType;
    return this.sameStaffSlurInnerLine(piece) ? piece : undefined;
  }

  /**
   * Whether a slur between two staves, drawn as two pieces (crossStaffSlurIsSplit()), runs between the staves
   * (CrossStaffCurve.runsBetweenStaves(), the same rule on the layout's boxes: placed below, ending on the lower staff
   * above its top line): its end piece on the lower staff then lies above it (GraphicalSlur.pieceSide), where the one
   * curve of the same slur in one system ends (Bellini, Torna vezzosa Fillide m2-5 on the web: over the left hand to
   * the top of its D4). Not between two notes of one beam (Myrthen 1 m8). Also one the XML places on its two notes' sides
   * facing the other staff, as in one system (CrossStaffCurve.betweenFacingSides()): under the upper staff it went on in the
   * next system up to its end note's measure and started anew there (Saint-Saëns, Introduction et Rondo capriccioso, piano
   * m309-313, m311 beginning the system: in the print over the left hand's notes).
   */
  private slurRunsBetweenStaves(slur: Slur): boolean {
    const startNote: Note = slur.StartNote;
    const endNote: Note = slur.EndNote;
    const xml: PlacementEnum = slur.PlacementXml;
    if (!startNote || !endNote || !this.rules.SlurPlacementFromXML || xml !== PlacementEnum.Above && xml !== PlacementEnum.Below) {
      return false;
    }
    const end: GraphicalNote = this.rules.GNote(endNote);
    if (!end) {
      return false;
    }
    const endIsLower: boolean = endNote.ParentStaff.idInMusicSheet > startNote.ParentStaff.idInMusicSheet;
    if (startNote.NoteBeam && startNote.NoteBeam === endNote.NoteBeam) {
      return false;
    }
    if (xml === (endIsLower ? PlacementEnum.Below : PlacementEnum.Above) &&
        slur.EndPlacementXml === (endIsLower ? PlacementEnum.Above : PlacementEnum.Below)) {
      return true;
    }
    if (xml !== PlacementEnum.Below || !endIsLower) {
      return false;
    }
    return VexFlowMusicSheetCalculator.noteYOnStaffLine(end) < -0.25;
  }

  /**
   * Whether a slur between two staves, drawn as two pieces, runs over (under) the beam of its start note, which lies over
   * (under) the notes of the end note's staff: the start note's stem goes through its own staff up to that beam. Its first piece
   * then goes on the end note's staff from the start note on, over the beam as the one curve of the slur in one system does. On
   * the start note's staff it ran between the staves, through the stems to the beam (Massenet, Méditation, piano m64-65).
   */
  private slurStartsAtOtherStaffsBeam(slur: Slur): boolean {
    const startNote: Note = slur.StartNote;
    const endStaff: Staff = slur.EndNote.ParentStaff;
    const above: boolean = endStaff.idInMusicSheet < startNote.ParentStaff.idInMusicSheet;
    return this.rules.SlurPlacementFromXML && slur.PlacementXml === (above ? PlacementEnum.Above : PlacementEnum.Below) &&
      startNote.ParentVoiceEntry.WantedStemDirection === (above ? StemDirectionType.Up : StemDirectionType.Down) &&
      !!startNote.NoteBeam?.Notes.some(note => note.ParentStaff === endStaff &&
        startNote.getAbsoluteTimestamp().lt(note.getAbsoluteTimestamp()) &&
        note.ParentVoiceEntry.WantedStemDirection === startNote.ParentVoiceEntry.WantedStemDirection);
  }

  /** The note's y relative to its staff line's top line, in units (the layout's boxes). */
  private static noteYOnStaffLine(note: GraphicalNote): number {
    const line: BoundingBox = note.parentVoiceEntry?.parentStaffEntry?.parentMeasure?.ParentStaffLine?.PositionAndShape;
    let y: number = 0;
    for (let box: BoundingBox = note.PositionAndShape; box && box !== line; box = box.Parent) {
      y += box.RelativePosition.y;
    }
    return y;
  }

  /**
   * Whether the end piece of a slur drawn as two pieces needs the measure before its end note's: the end note sounds at
   * the start of its measure, which does not begin its staff line (Bellini, Torna vezzosa Fillide m2→5 on the web, m4
   * beginning the system: a piece within m5 alone would be one point; a measure beginning its system has the piece from
   * the system's start).
   */
  private endPieceNeedsMeasureBefore(slur: Slur): boolean {
    const endNote: Note = slur.EndNote;
    if (endNote.getAbsoluteTimestamp().RealValue > endNote.SourceMeasure.AbsoluteTimestamp.RealValue) {
      return false;
    }
    const measure: GraphicalMeasure = this.rules.GNote(endNote)?.parentVoiceEntry?.parentStaffEntry?.parentMeasure;
    const line: StaffLine = measure?.ParentStaffLine;
    return !!line && line.Measures[0] !== measure;
  }

  /**
   * The measure index after which a slur drawn as two pieces (see crossStaffSlurIsSplit()) changes staff: the start piece
   * goes from the start note to the end of that measure on the start note's staff, the end piece from the start of the
   * next measure to the end note on the end note's staff. The long piece goes on the staff where the start note's voice
   * has more of its notes between the two: Myrthen 14 m12-14 (voice 5 moves to the left hand: 4 notes on the right, 8 on
   * the left) changes staff after the start note's measure, the slur running under the left hand; Myrthen 15 m5-7 and
   * m41-43 (the right hand melody, all its notes on the right) before the end note's measure, the slur running over the
   * right hand and reaching the left hand's last note in the end measure. Equal counts go to the end staff. An end note
   * on the first beat of a measure within its system (Bellini, Torna vezzosa Fillide m5 on the web) takes the measure
   * before it as well (endPieceNeedsMeasureBefore()). A slur running between the staves (slurRunsBetweenStaves())
   * changes staff at the end of the start note's system: its end piece runs over the end staff from the next system's
   * start to the end note, as the one curve of that slur in one system ends (Bellini, Torna vezzosa Fillide m17-20 on
   * the web: m17 ending its system, the piece over the left hand's m18-20).
   */
  private crossStaffSlurSplitMeasureIndex(slur: Slur): number {
    const startIndex: number = slur.StartNote.SourceMeasure.measureListIndex;
    if (this.slurStartsAtOtherStaffsBeam(slur)) {
      return startIndex - 1; // no start piece on the start note's staff
    }
    const endIndex: number = slur.EndNote.SourceMeasure.measureListIndex;
    if (this.slurRunsBetweenStaves(slur)) {
      const startLine: StaffLine = this.rules.GNote(slur.StartNote)?.parentVoiceEntry?.parentStaffEntry?.parentMeasure?.ParentStaffLine;
      const last: number = startLine?.Measures[startLine.Measures.length - 1]?.parentSourceMeasure?.measureListIndex;
      if (last !== undefined && last >= startIndex && last < endIndex) {
        return last;
      }
    }
    const from: number = slur.StartNote.getAbsoluteTimestamp().RealValue;
    const to: number = slur.EndNote.getAbsoluteTimestamp().RealValue;
    let onStartStaff: number = 0;
    let onEndStaff: number = 0;
    // the last measure with a note of the voice on the start staff (the start note's at least)
    let lastOnStartStaff: number = startIndex;
    for (const voiceEntry of slur.StartNote.ParentVoiceEntry.ParentVoice.VoiceEntries) {
      const note: Note = voiceEntry.Notes.find(n => !n.isRest());
      const time: number = note?.getAbsoluteTimestamp().RealValue;
      if (!note || time <= from || time >= to) {
        continue;
      }
      if (note.ParentStaff === slur.StartNote.ParentStaff) {
        onStartStaff++;
        lastOnStartStaff = Math.max(lastOnStartStaff, note.SourceMeasure.measureListIndex);
      } else if (note.ParentStaff === slur.EndNote.ParentStaff) {
        onEndStaff++;
      }
    }
    const before: number = this.endPieceNeedsMeasureBefore(slur) ? 2 : 1;
    // not past the voice's last note on the start staff: from there it is on the end staff, and the start piece would
    //   run over measures where the start staff has none of its notes (Chausson, La derniere feuille m13-18: the right
    //   hand voice is on the left hand staff from m16; the start piece ended after m16, alone at a system start on the
    //   web at 720 px, with no staff entry to draw along)
    return onStartStaff > onEndStaff ? Math.max(startIndex, Math.min(endIndex - before, lastOnStartStaff)) : startIndex;
  }

  /**
   * The volta (ending) of each measure, by measure index: the index of the volta's first measure and its ending numbers
   * (as calculateWordRepetitionInstructions() tracks them). Undefined for a measure outside a volta.
   */
  private voltaOfMeasures(): ({ start: number, endings: number[] } | undefined)[] {
    const result: ({ start: number, endings: number[] } | undefined)[] = [];
    const active: { start: number, endings: number[] }[] = [];
    const sourceMeasures: SourceMeasure[] = this.graphicalMusicSheet.ParentMusicSheet.SourceMeasures;
    for (let i: number = 0; i < sourceMeasures.length; i++) {
      for (const instruction of sourceMeasures[i].FirstRepetitionInstructions) {
        if (instruction.type === RepetitionInstructionEnum.Ending && instruction.alignment === AlignmentType.Begin) {
          active.push({ start: i, endings: instruction.endingIndices ?? [] });
        }
      }
      result.push(active[active.length - 1]);
      for (const instruction of sourceMeasures[i].LastRepetitionInstructions) {
        if (instruction.type === RepetitionInstructionEnum.Ending && active.length > 0 &&
            (instruction.alignment === AlignmentType.End || instruction.alignment === AlignmentType.Discontinue)) {
          active.pop();
          break;
        }
      }
    }
    return result;
  }

  /**
   * A slur from before the endings of a repeat to a note in a second (or later) ending is played from its start into
   * that ending, but drawn as one curve it runs over the first ending to the note in the second: a long arch over the
   * first ending (Schumann, Myrthen 18 m31-33, slur 6 from m31 to the second ending m33, recheck M18-D05). The source
   * (Breitkopf) breaks it where the endings part: the part over the first ending ends at the end of the first ending, and
   * the second ending starts with a short piece from its barline to the end note. When the
   * score writes the first ending's slur separately, from the same start (an alternative slur: Myrthen 18 slur 1 from m31
   * to the first ending m32), the part over the first ending is that slur and is left out here; only the second ending's
   * piece is drawn, as in the source. Pieces end and start at their measures' barlines (GraphicalSlur.isVoltaPiece).
   */
  private splitSlursIntoVoltas(): void {
    const voltas: ({ start: number, endings: number[] } | undefined)[] = this.voltaOfMeasures();
    if (!voltas.some(volta => volta)) {
      return;
    }
    const indexOf: (note: Note) => number = (note: Note): number => note.SourceMeasure.measureListIndex;
    for (const musicSystem of this.musicSystems) {
      for (const staffLine of musicSystem.StaffLines) {
        for (const gSlur of staffLine.GraphicalSlurs.slice()) {
          const slur: Slur = gSlur.slur;
          if (!slur.StartNote || !slur.EndNote || slur.isCrossed() || gSlur.crossStaffCurve || gSlur.staffEntries.length === 0) {
            continue;
          }
          const startIndex: number = indexOf(slur.StartNote);
          const volta: { start: number, endings: number[] } = voltas[indexOf(slur.EndNote)];
          if (!volta || volta.endings.length === 0 || Math.min(...volta.endings) < 2 || startIndex >= volta.start ||
              !voltas[volta.start - 1] || voltas[volta.start - 1] === volta) {
            continue; // not into a later ending past an earlier one
          }
          const alternative: boolean = slur.StartNote.ParentVoiceEntry.Notes.some(note => note.NoteSlurs.some(other =>
            other !== slur && !other.isGraceGroupSlur() && other.StartNote?.ParentVoiceEntry === slur.StartNote.ParentVoiceEntry &&
            other.EndNote &&
            indexOf(other.EndNote) >= startIndex && indexOf(other.EndNote) < volta.start));
          const before: GraphicalStaffEntry[] = gSlur.staffEntries.filter(entry =>
            entry.parentMeasure.parentSourceMeasure?.measureListIndex < volta.start);
          const after: GraphicalStaffEntry[] = gSlur.staffEntries.filter(entry => before.indexOf(entry) < 0);
          if (after.length > 0) {
            gSlur.staffEntries = after;
            gSlur.isVoltaPiece = true;
          }
          if (before.length > 0 && !alternative) {
            const piece: GraphicalSlur = after.length > 0 ? new GraphicalSlur(slur, this.rules) : gSlur;
            piece.staffEntries = before;
            piece.isVoltaPiece = true;
            if (piece !== gSlur) {
              staffLine.addSlurToStaffline(piece);
            }
          } else if (after.length === 0) {
            staffLine.GraphicalSlurs.splice(staffLine.GraphicalSlurs.indexOf(gSlur), 1);
          }
        }
      }
    }
  }

  /** Whether the note belongs to a hidden voice of a shown instrument (Voice.isHiddenInShownInstrument()), which isn't drawn:
   *  then neither is a slur or glissando from or to it. */
  private isInHiddenVoice(note: Note): boolean {
    return note?.ParentVoiceEntry?.ParentVoice?.isHiddenInShownInstrument() === true;
  }

  protected calculateSlurs(): void {
    const openSlursDict: { [staffId: number]: GraphicalSlur[] } = {};
    for (const graphicalMeasure of this.graphicalMusicSheet.MeasureList[0]) { //let i: number = 0; i < this.graphicalMusicSheet.MeasureList[0].length; i++) {
      openSlursDict[graphicalMeasure.ParentStaff.idInMusicSheet] = [];
    }
    // the end pieces of the slurs between staves drawn as two pieces (see crossStaffSlurIsSplit()), by the staff of their
    //   end note: they start in the measure after the start note's measure
    const crossStaffEndPieces: { [staffId: number]: { slur: Slur, fromMeasureIndex: number }[] } = {};
    // the measure index after which each of these slurs changes staff (see crossStaffSlurSplitMeasureIndex())
    const crossStaffSplitAfter: Map<Slur, number> = new Map<Slur, number>();
    // the side of the end piece of those running between the staves (see slurRunsBetweenStaves()): facing the start staff
    const crossStaffPieceSide: Map<Slur, PlacementEnum> = new Map<Slur, PlacementEnum>();
    // the first pieces of those that are one curve between the staves up to the end of the system
    const crossStaffFirstPieces: Map<Slur, Slur> = new Map<Slur, Slur>();
    for (const musicSystem of this.musicSystems) {
      for (const staffLine of musicSystem.StaffLines) {
        for (const graphicalMeasure of staffLine.Measures) {
          for (const graphicalStaffEntry of graphicalMeasure.staffEntries) {
            for (const graphicalVoiceEntry of graphicalStaffEntry.graphicalVoiceEntries) {
              for (const graphicalNote of graphicalVoiceEntry.notes) {
                for (const slur of graphicalNote.sourceNote.NoteSlurs) {
                  if (slur.StartNote !== graphicalNote.sourceNote || !slur.EndNote || slur.isGraceGroupSlur() ||
                      !this.crossStaffSlurIsSplit(slur)) {
                    continue;
                  }
                  const endStaffId: number = this.rules.GNote(slur.EndNote).parentVoiceEntry.parentStaffEntry.parentMeasure.ParentStaff.idInMusicSheet;
                  const firstPiece: Slur = this.crossStaffFirstPiece(slur);
                  const systemEnd: number = staffLine.Measures[staffLine.Measures.length - 1].parentSourceMeasure?.measureListIndex;
                  if (firstPiece && systemEnd !== undefined) {
                    crossStaffFirstPieces.set(slur, firstPiece);
                    crossStaffSplitAfter.set(slur, systemEnd);
                    (crossStaffEndPieces[endStaffId] ??= []).push({ slur, fromMeasureIndex: systemEnd + 1 });
                    continue;
                  }
                  const lastPiece: Slur = this.crossStaffLastPiece(slur);
                  if (lastPiece) {
                    // (on the start note's staff up to that system)
                    const lastLine: StaffLine = this.rules.GNote(slur.EndNote).parentVoiceEntry.parentStaffEntry.parentMeasure.ParentStaffLine;
                    const lastSystemStart: number = lastLine.Measures[0].parentSourceMeasure?.measureListIndex;
                    if (lastSystemStart !== undefined) {
                      crossStaffSplitAfter.set(slur, lastSystemStart - 1);
                      (crossStaffEndPieces[staffLine.ParentStaff.idInMusicSheet] ??= []).push(
                        { slur: lastPiece, fromMeasureIndex: lastPiece.StartNote.SourceMeasure.measureListIndex });
                      continue;
                    }
                  }
                  const splitAfter: number = this.crossStaffSlurSplitMeasureIndex(slur);
                  crossStaffSplitAfter.set(slur, splitAfter);
                  // (the end piece from the measure after the start piece's last — from the measure before an end note
                  //   on its first beat at the latest, see crossStaffSlurSplitMeasureIndex())
                  const endIndex: number = slur.EndNote.SourceMeasure.measureListIndex;
                  const fromMeasureIndex: number = this.endPieceNeedsMeasureBefore(slur) ? Math.min(splitAfter + 1, endIndex - 1) : splitAfter + 1;
                  (crossStaffEndPieces[endStaffId] ??= []).push({ slur, fromMeasureIndex });
                  if (this.slurRunsBetweenStaves(slur)) {
                    crossStaffPieceSide.set(slur, slur.PlacementXml === PlacementEnum.Below ? PlacementEnum.Above : PlacementEnum.Below);
                  }
                }
              }
            }
          }
        }
      }
    }

    /* VexFlow Version - for later use
    // Generate an empty dictonary to index an array of VexFlowSlur classes
    const vfOpenSlursDict: { [staffId: number]: VexFlowSlur[]; } = {}; //VexFlowSlur[]; } = {};
    // use first SourceMeasure to get all graphical measures to know how many staves are currently visible in this musicsheet
    // foreach stave: create an empty array. It can later hold open slurs.
    // Measure how many staves are visible and reserve space for them.
    for (const graphicalMeasure of this.graphicalMusicSheet.MeasureList[0]) { //let i: number = 0; i < this.graphicalMusicSheet.MeasureList[0].length; i++) {
        vfOpenSlursDict[graphicalMeasure.ParentStaff.idInMusicSheet] = [];
    }
    */

    for (const musicSystem of this.musicSystems) {
        for (const staffLine of musicSystem.StaffLines) {
          // if a graphical slur reaches out of the last musicsystem, we have to create another graphical slur reaching into this musicsystem
          // (one slur needs 2 graphical slurs)
          const openGraphicalSlurs: GraphicalSlur[] = openSlursDict[staffLine.ParentStaff.idInMusicSheet];
          for (let slurIndex: number = 0; slurIndex < openGraphicalSlurs.length; slurIndex++) {
            const oldGSlur: GraphicalSlur = openGraphicalSlurs[slurIndex];
            const newGSlur: GraphicalSlur = new GraphicalSlur(oldGSlur.slur, this.rules); //Graphicalslur.createFromSlur(oldSlur);
            newGSlur.isCrossStaffPiece = oldGSlur.isCrossStaffPiece;
            newGSlur.pieceSide = oldGSlur.pieceSide;
            staffLine.addSlurToStaffline(newGSlur); // every VFSlur is added to the array in the VFStaffline!
            openGraphicalSlurs[slurIndex] = newGSlur;
          }

          /* VexFlow Version - for later use
          const vfOpenSlurs: VexFlowSlur[] = vfOpenSlursDict[staffLine.ParentStaff.idInMusicSheet];
          const vfStaffLine: VexFlowStaffLine = <VexFlowStaffLine> staffLine;
          for (let slurIndex: number = 0; slurIndex < vfOpenSlurs.length; slurIndex++) {
              const oldVFSlur: VexFlowSlur = vfOpenSlurs[slurIndex];
              const newVFSlur: VexFlowSlur = VexFlowSlur.createFromVexflowSlur(oldVFSlur);
              newVFSlur.vfStartNote = undefined;
              vfStaffLine.addVFSlurToVFStaffline(newVFSlur); // every VFSlur is added to the array in the VFStaffline!
              vfOpenSlurs[slurIndex] = newVFSlur;
          }
          */

          // add reference of slur array to the VexFlowStaffline class
          for (const graphicalMeasure of staffLine.Measures) {
            // the end piece of a slur between staves starts at the first measure after the start note's measure
            //   (a measure without source measure, e.g. an extra graphical measure, starts none)
            const measureIndex: number = graphicalMeasure.parentSourceMeasure?.measureListIndex;
            const endPieces: { slur: Slur, fromMeasureIndex: number }[] = crossStaffEndPieces[staffLine.ParentStaff.idInMusicSheet] ?? [];
            for (let pieceIndex: number = endPieces.length - 1; pieceIndex >= 0; pieceIndex--) {
              if (measureIndex === undefined || endPieces[pieceIndex].fromMeasureIndex > measureIndex) {
                continue;
              }
              const piece: Slur = endPieces[pieceIndex].slur;
              if (piece.StartNote.ParentStaff === staffLine.ParentStaff) {
                // the last piece of a slur, one curve between the staves (crossStaffLastPiece())
                const startEntry: GraphicalStaffEntry = this.rules.GNote(piece.StartNote).parentVoiceEntry.parentStaffEntry;
                const lastPiece: GraphicalSlur = new GraphicalSlur(piece, this.rules);
                lastPiece.fromSystemStart = true;
                lastPiece.staffEntries = [startEntry];
                staffLine.addSlurToStaffline(lastPiece);
                this.crossStaffCurveOf(lastPiece, startEntry);
                endPieces.splice(pieceIndex, 1);
                continue;
              }
              const endPiece: GraphicalSlur = new GraphicalSlur(endPieces[pieceIndex].slur, this.rules);
              endPiece.isCrossStaffPiece = true;
              endPiece.fromStartNote = this.slurStartsAtOtherStaffsBeam(endPieces[pieceIndex].slur);
              endPiece.pieceSide = crossStaffPieceSide.get(endPieces[pieceIndex].slur);
              staffLine.addSlurToStaffline(endPiece);
              openGraphicalSlurs.push(endPiece);
              endPieces.splice(pieceIndex, 1);
            }
            for (const graphicalStaffEntry of graphicalMeasure.staffEntries) {
              // loop over "normal" notes (= no gracenotes)
              for (const graphicalVoiceEntry of graphicalStaffEntry.graphicalVoiceEntries) {
                for (const graphicalNote of graphicalVoiceEntry.notes) {
                  for (const slur of graphicalNote.sourceNote.NoteSlurs) {
                    // extra check for some MusicSheets that have openSlurs (because only the first Page is available -> Recordare files)
                    if (!slur.StartNote || (!slur.EndNote && !slur.HasUnattachedEnd)) {
                      continue;
                    }
                    if (slur.isGraceGroupSlur()) {
                      continue; // the grace note group draws the arc to its main note (see VoiceEntry.DrawsGraceGroupSlur)
                    }
                    if (!slur.EndNote && graphicalMeasure.staffEntries[graphicalMeasure.staffEntries.length - 1] !== graphicalStaffEntry) {
                      // a slur without end note is only drawn to the barline from the measure's last note (see Slur.HasUnattachedEnd):
                      //   from an earlier note, where it ended is unknown, and it would be drawn over the rest of the measure
                      continue;
                    }
                    // Hidden endpoints must not contribute a slur curve to the skyline.
                    if (this.measureRepeatHidesNote(slur.StartNote) && this.measureRepeatHidesNote(slur.EndNote)) {
                      continue;
                    }
                    if (this.isInHiddenVoice(slur.StartNote) || this.isInHiddenVoice(slur.EndNote)) {
                      continue;
                    }
                    // add new VexFlowSlur to List (but for one whose first piece is on the end note's staff)
                    if (slur.StartNote === graphicalNote.sourceNote &&
                        !(crossStaffSplitAfter.has(slur) && this.slurStartsAtOtherStaffsBeam(slur))) {
                      // TODO the following seems to have been intended to prevent unnecessary slurs that overlap ties,
                      //   but it simply leads to correct slurs being left out where the tie end note is the slur start note.
                      //   visual regression tests simply show valid slurs being left out in 4 samples.
                      // if (graphicalNote.sourceNote.NoteTie) {
                      //   if (graphicalNote.parentVoiceEntry.parentStaffEntry.getAbsoluteTimestamp() !==
                      //     graphicalNote.sourceNote.NoteTie.StartNote.getAbsoluteTimestamp()) {
                      //     break;
                      //   }
                      // }

                      // Add a Graphical Slur to the staffline, if the recent note is the Startnote of a slur
                      const firstPiece: Slur = crossStaffFirstPieces.get(slur);
                      const gSlur: GraphicalSlur = new GraphicalSlur(firstPiece ?? slur, this.rules);
                      staffLine.addSlurToStaffline(gSlur);
                      if (firstPiece) {
                        gSlur.toSystemEnd = true;
                        gSlur.staffEntries = [graphicalStaffEntry];
                        this.crossStaffCurveOf(gSlur, graphicalStaffEntry);
                      } else if (crossStaffSplitAfter.has(slur)) {
                        // the start piece of a slur between staves drawn as two pieces: closed where it changes staff
                        gSlur.isCrossStaffPiece = true;
                        openGraphicalSlurs.push(gSlur);
                      } else if (slur.isCrossed()) {
                        // A cross-staff slur (e.g. left hand to right hand) ends on a different staff, so it
                        // would never be closed by the per-staff open/close mechanism below - which would leave
                        // it open and spawn phantom continuation slurs on every following staffline. Keep it out
                        // of openGraphicalSlurs; its curve is calculated separately at draw time (spanning both
                        // stafflines, CrossStaffCurve). It still needs a staffEntry for GraphicalSlur.Compare's sorting.
                        gSlur.staffEntries = [graphicalStaffEntry];
                        this.crossStaffCurveOf(gSlur, graphicalStaffEntry);
                      } else {
                        // a slur on one staff over its voice's notes on the staff above: one curve over them and the
                        //   beam, as between staves (see sameStaffSlurInnerLine())
                        const innerLine: StaffLine = this.sameStaffSlurInnerLine(slur);
                        const systemPiece: Slur = innerLine ? undefined : this.sameStaffFirstPiece(slur);
                        if (systemPiece) {
                          // (goes on in the next system as an ordinary slur: the open one here isn't in the staff line)
                          staffLine.GraphicalSlurs.splice(staffLine.GraphicalSlurs.indexOf(gSlur), 1);
                          openGraphicalSlurs.push(gSlur);
                          const pieceGSlur: GraphicalSlur = new GraphicalSlur(systemPiece, this.rules);
                          staffLine.addSlurToStaffline(pieceGSlur);
                          pieceGSlur.toSystemEnd = true;
                          pieceGSlur.staffEntries = [graphicalStaffEntry];
                          this.crossStaffCurveOf(pieceGSlur, graphicalStaffEntry, this.sameStaffSlurInnerLine(systemPiece));
                        } else if (innerLine) {
                          gSlur.staffEntries = [graphicalStaffEntry];
                          this.crossStaffCurveOf(gSlur, graphicalStaffEntry, innerLine);
                        } else {
                          openGraphicalSlurs.push(gSlur);
                        }
                      }

                      /* VexFlow Version - for later use
                      const vfSlur: VexFlowSlur = new VexFlowSlur(slur);
                      vfOpenSlurs.push(vfSlur); //add open... adding / removing is JUST DONE in the open... array
                      vfSlur.vfStartNote = (graphicalVoiceEntry as VexFlowVoiceEntry).vfStaveNote;
                      vfStaffLine.addVFSlurToVFStaffline(vfSlur); // every VFSlur is added to the array in the VFStaffline!
                      */
                    }
                    if (slur.EndNote === graphicalNote.sourceNote) {
                      // Remove the Graphical Slur from the staffline if the note is the Endnote of a slur
                      const index: number = this.findIndexGraphicalSlurFromSlur(openGraphicalSlurs, slur);
                      if (index >= 0) {
                        // save Voice Entry in VFSlur and then remove it from array of open VFSlurs
                        const gSlur: GraphicalSlur = openGraphicalSlurs[index];
                        if (gSlur.staffEntries.indexOf(graphicalStaffEntry) === -1) {
                          gSlur.staffEntries.push(graphicalStaffEntry);
                        }

                        openGraphicalSlurs.splice(index, 1);
                      }

                      /* VexFlow Version - for later use
                      const vfIndex: number = this.findIndexVFSlurFromSlur(vfOpenSlurs, slur);
                      if (vfIndex !== undefined) {
                          // save Voice Entry in VFSlur and then remove it from array of open VFSlurs
                          const vfSlur: VexFlowSlur = vfOpenSlurs[vfIndex];
                          vfSlur.vfEndNote = (graphicalVoiceEntry as VexFlowVoiceEntry).vfStaveNote;
                          vfSlur.createVexFlowCurve();
                          vfOpenSlurs.splice(vfIndex, 1);
                      }
                      */
                    }
                  }
                }
              }

              //add the present Staffentry to all open slurs that don't contain this Staffentry already
              for (const gSlur of openGraphicalSlurs) {
                if (gSlur.fromStartNote &&
                    graphicalStaffEntry.getAbsoluteTimestamp().lt(gSlur.slur.StartNote.getAbsoluteTimestamp())) {
                  continue;
                }
                if (gSlur.staffEntries.indexOf(graphicalStaffEntry) === -1) {
                  gSlur.staffEntries.push(graphicalStaffEntry);
                }
              }
            } // loop over StaffEntries

            // a slur without end note, drawn from the measure's last note to the barline, ends here (see Slur.HasUnattachedEnd),
            //   as the start piece of a slur between staves drawn as two pieces where it changes staff (see crossStaffSlurIsSplit())
            for (let slurIndex: number = openGraphicalSlurs.length - 1; slurIndex >= 0; slurIndex--) {
              const openSlur: GraphicalSlur = openGraphicalSlurs[slurIndex];
              if (!openSlur.slur.EndNote ||
                  openSlur.isCrossStaffPiece && staffLine.ParentStaff === openSlur.slur.StartNote.ParentStaff &&
                  crossStaffSplitAfter.get(openSlur.slur) === graphicalMeasure.parentSourceMeasure?.measureListIndex) {
                openGraphicalSlurs.splice(slurIndex, 1);
              }
            }
          } // loop over Measures

          // a slur carried over into this staffline that got no staff entry has nothing on this staff in this system to
          //   draw a curve along (e.g. a measure of only grace notes on another staff, split off to break the system):
          //   it is only drawn in the other systems, and stays open for the next one.
          //   The same for a piece closed on this staff line without one (the start piece of a slur between staves,
          //   closed where it changes staff in a measure with none of its voice's notes on this staff).
          for (const gSlur of staffLine.GraphicalSlurs.slice()) {
            if (gSlur.staffEntries.length === 0) {
              staffLine.GraphicalSlurs.splice(staffLine.GraphicalSlurs.indexOf(gSlur), 1);
            }
          }
        } // loop over StaffLines

        // Attach vfSlur array to the vfStaffline to be drawn
        //vfStaffLine.SlursInVFStaffLine = vfSlurs;
      } // loop over MusicSystems

    this.splitSlursIntoVoltas();

    // order slurs that were saved to the Staffline
    for (const musicSystem of this.musicSystems) {
      for (const staffLine of musicSystem.StaffLines) {
        // what is drawn at the notes (their articulations) before the slurs are placed, see GraphicalSlur.calculateStartAndEnd()
        staffLine.SkyLineBeforeSlurs = staffLine.SkyLine.slice();
        staffLine.BottomLineBeforeSlurs = staffLine.BottomLine.slice();
        // Sort all gSlurs in the staffline using the Compare function in class GraphicalSlurSorter
        const sortedGSlurs: GraphicalSlur[] = staffLine.GraphicalSlurs.sort(GraphicalSlur.Compare);
        for (const gSlur of sortedGSlurs) {
            // crossed slurs will be handled later (unless drawn as a piece on each staff): see reserveCrossStaffCurves()
            if (gSlur.slur.isCrossed() && !gSlur.isCrossStaffPiece || gSlur.crossStaffCurve) {
                continue;
            }
            gSlur.calculateCurve(this.rules);
        }
        GraphicalSlur.partAtSharedNotes(sortedGSlurs);
      }
    }
  }

  public calculateGlissandi(): void {
    const openGlissDict: { [staffId: number]: GraphicalGlissando[] } = {};
    for (const graphicalMeasure of this.graphicalMusicSheet.MeasureList[0]) { //let i: number = 0; i < this.graphicalMusicSheet.MeasureList[0].length; i++) {
      openGlissDict[graphicalMeasure.ParentStaff.idInMusicSheet] = [];
    }

    for (const musicSystem of this.musicSystems) {
        for (const staffLine of musicSystem.StaffLines) {
          // if a glissando reaches out of the last musicsystem, we have to create another glissando reaching into this musicsystem
          // (one gliss needs 2 graphical gliss)
          // const isTab: boolean = staffLine.ParentStaff.isTab;
          const openGlissandi: GraphicalGlissando[] = openGlissDict[staffLine.ParentStaff.idInMusicSheet];
          for (let glissIndex: number = 0; glissIndex < openGlissandi.length; glissIndex++) {
            const oldGliss: GraphicalGlissando = openGlissandi[glissIndex];
            const newGliss: GraphicalGlissando = new VexFlowGlissando(oldGliss.Glissando);
            staffLine.addGlissandoToStaffline(newGliss);
            openGlissandi[glissIndex] = newGliss;
          }

          // add reference of gliss array to the VexFlowStaffline class
          for (const graphicalMeasure of staffLine.Measures) {
            for (const graphicalStaffEntry of graphicalMeasure.staffEntries) {
              // loop over "normal" notes (= no gracenotes)
              for (const graphicalVoiceEntry of graphicalStaffEntry.graphicalVoiceEntries) {
                for (const graphicalNote of graphicalVoiceEntry.notes) {
                  // Remove the glissandi that end on this note from the open ones. A note that ends a glissando and
                  //   starts the next one only has the next one as NoteGlissando.
                  for (let index: number = openGlissandi.length - 1; index >= 0; index--) {
                    const gGliss: GraphicalGlissando = openGlissandi[index];
                    if (gGliss.Glissando.EndNote === graphicalNote.sourceNote) {
                      // save Voice Entry in gliss and then remove it from array of open glissandi
                      if (gGliss.staffEntries.indexOf(graphicalStaffEntry) === -1) {
                        gGliss.staffEntries.push(graphicalStaffEntry);
                      }
                      openGlissandi.splice(index, 1);
                    }
                  }
                  const gliss: Glissando = graphicalNote.sourceNote.NoteGlissando;
                  // extra check for some MusicSheets that have openSlurs (because only the first Page is available -> Recordare files)
                  if (!gliss?.EndNote || !gliss?.StartNote) {
                    continue;
                  }
                  // Hidden endpoints must not contribute a glissando to the staff line.
                  if (this.measureRepeatHidesNote(gliss.StartNote) && this.measureRepeatHidesNote(gliss.EndNote)) {
                    continue;
                  }
                  if (this.isInHiddenVoice(gliss.StartNote) || this.isInHiddenVoice(gliss.EndNote)) {
                    continue;
                  }
                  // add new VexFlowGlissando to List
                  if (gliss.StartNote === graphicalNote.sourceNote) {
                    // Add a Graphical Glissando to the staffline, if the recent note is the Startnote of a slur
                    const gGliss: GraphicalGlissando = new VexFlowGlissando(gliss);
                    openGlissandi.push(gGliss);
                    //gGliss.staffEntries.push(graphicalStaffEntry);
                    staffLine.addGlissandoToStaffline(gGliss);
                  }
                }
              }

              // probably unnecessary, as a gliss only has 2 staffentries
              //add the present Staffentry to all open slurs that don't contain this Staffentry already
              for (const gGliss of openGlissandi) {
                if (gGliss.staffEntries.indexOf(graphicalStaffEntry) === -1) {
                  gGliss.staffEntries.push(graphicalStaffEntry);
                }
              }
            } // loop over StaffEntries
          } // loop over Measures

          // like for slurs (see calculateSlurs()): a glissando carried over into this staffline that got no staff entry has
          //   nothing on this staff in this system to draw a line to. It stays open for the next system.
          for (const gGliss of openGlissandi) {
            if (gGliss.staffEntries.length === 0) {
              staffLine.GraphicalGlissandi.splice(staffLine.GraphicalGlissandi.indexOf(gGliss), 1);
            }
          }
        } // loop over StaffLines
      } // loop over MusicSystems

      for (const musicSystem of this.musicSystems) {
        for (const staffLine of musicSystem.StaffLines) {
        // order glissandi that were saved to the Staffline
        // TODO? Sort all gSlurs in the staffline using the Compare function in class GraphicalSlurSorter
        //const sortedGSlurs: GraphicalSlur[] = staffLine.GraphicalSlurs.sort(GraphicalSlur.Compare);
        for (const gGliss of staffLine.GraphicalGlissandi) {
          const isTab: boolean = staffLine.ParentStaff.isTab;
          if (isTab) {
            const startNote: TabNote = <TabNote> gGliss.Glissando.StartNote;
            const endNote: TabNote = <TabNote> gGliss.Glissando.EndNote;
            const vfStartNote: VexFlowGraphicalNote = gGliss.staffEntries[0].findGraphicalNoteFromNote(startNote) as VexFlowGraphicalNote;
            const vfEndNote: VexFlowGraphicalNote =
                CollectionUtil.getLastElement(gGliss.staffEntries).findGraphicalNoteFromNote(endNote) as VexFlowGraphicalNote;
            if (!vfStartNote && !vfEndNote) {
              continue; // otherwise causes Vexflow error. continue, not return: that would skip all following slides
            }

            let slideDirection: number = 1;
            if (startNote.DisplayedFretNumber > endNote.DisplayedFretNumber) {
              slideDirection = -1;
            }
            let first_indices: number[] = undefined;
            let last_indices: number[] = undefined;
            let startStemmableNote: VF.StemmableNote  = undefined;
            if (vfStartNote && vfStartNote.vfnote && vfStartNote.vfnote.length >= 2) {
              startStemmableNote = vfStartNote.vfnote[0]; // otherwise needs to be undefined in TabSlide constructor!
              first_indices = [vfStartNote.vfnote[1]];
            }
            let endStemmableNote: VF.StemmableNote  = undefined;
            if (vfEndNote && vfEndNote.vfnote && vfEndNote.vfnote.length >= 2) {
              endStemmableNote = vfEndNote.vfnote[0];
              last_indices = [vfEndNote.vfnote[1]];
            }
            const vfTie: VF.TabSlide = new VF.TabSlide(
              {
                first_indices: first_indices,
                first_note: startStemmableNote,
                last_indices: last_indices,
                last_note: endStemmableNote,
              },
              slideDirection
            );
            (vfTie as any).render_options.line_dash = gGliss.Glissando.LineType === "dashed" ? this.rules.TabSlideLineDashDashed :
              gGliss.Glissando.LineType === "dotted" ? this.rules.TabSlideLineDashDotted : undefined;
            VexFlowConverter.setVexFlowTextFontFamily((vfTie as any).font, this.rules);
            if (!startStemmableNote) {
              // the part of a slide continued from the previous system: only the part in the first system gets the label "sl.",
              //   like a hammer-on or pull-off (see layoutGraphicalTie()). The Vexflow TabSlide labels each part.
              (vfTie as any).text = undefined;
            }

            const startMeasure: VexFlowMeasure = (vfStartNote?.parentVoiceEntry.parentStaffEntry.parentMeasure as VexFlowMeasure);
            if (startMeasure) {
              startMeasure.vfTies.push(vfTie);
              (gGliss as VexFlowGlissando).vfTie = vfTie;
            }
            const endMeasure: VexFlowMeasure = (vfEndNote?.parentVoiceEntry.parentStaffEntry.parentMeasure as VexFlowMeasure);
            if (endMeasure) {
              endMeasure.vfTies.push(vfTie);
              (gGliss as VexFlowGlissando).vfTie = vfTie;
            }
          } else {
            //gGliss.calculateLine(this.rules);
          }
        }
      }
    }
  }
}
