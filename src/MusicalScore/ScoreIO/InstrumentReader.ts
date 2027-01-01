import {Instrument} from "../Instrument";
import {MusicSheet} from "../MusicSheet";
import {PendingTieStops, VoiceGenerator} from "./VoiceGenerator";
import {Staff} from "../VoiceData/Staff";
import {BarlineFermata, SourceMeasure} from "../VoiceData/SourceMeasure";
import {SourceStaffEntry} from "../VoiceData/SourceStaffEntry";
import {VerticalSourceStaffEntryContainer} from "../VoiceData/VerticalSourceStaffEntryContainer";
import {ClefInstruction} from "../VoiceData/Instructions/ClefInstruction";
import {KeyInstruction} from "../VoiceData/Instructions/KeyInstruction";
import {BeatRepeat} from "../VoiceData/Instructions/BeatRepeat";
import {MeasureRepeatInstruction, MeasureRepeatType} from "../VoiceData/Instructions/MeasureRepeatInstruction";
import {RhythmInstruction} from "../VoiceData/Instructions/RhythmInstruction";
import {AbstractNotationInstruction} from "../VoiceData/Instructions/AbstractNotationInstruction";
import {RepetitionSymbolPlacement} from "../VoiceData/Instructions/RepetitionInstruction";
import {Fraction} from "../../Common/DataObjects/Fraction";
import {musicXmlColorToCss} from "../../Common/DataObjects/XmlColor";
import {NoteEnum} from "../../Common/DataObjects/Pitch";
import {IXmlElement} from "../../Common/FileIO/Xml";
import {ITextTranslation} from "../Interfaces/ITextTranslation";
import {MusicSheetReadingException} from "../Exceptions";
import {ClefEnum} from "../VoiceData/Instructions/ClefInstruction";
import {RhythmSymbolEnum} from "../VoiceData/Instructions/RhythmInstruction";
import {KeyEnum} from "../VoiceData/Instructions/KeyInstruction";
import {IXmlAttribute} from "../../Common/FileIO/Xml";
import { log } from "../../Common/Logging";
import {MidiInstrument} from "../VoiceData/Instructions/ClefInstruction";
import {ChordSymbolReader} from "./MusicSymbolModules/ChordSymbolReader";
import {ExpressionReader} from "./MusicSymbolModules/ExpressionReader";
import {RepetitionInstructionReader} from "./MusicSymbolModules/RepetitionInstructionReader";
import {SlurReader} from "./MusicSymbolModules/SlurReader";
import {LaterEndingCurves} from "./MusicSymbolModules/LaterEndingCurves";
import {VoiceLeadingGuideReader} from "./MusicSymbolModules/VoiceLeadingGuideReader";
import {StemDirectionType, VoiceEntry} from "../VoiceData/VoiceEntry";
import {NoteType, NoteTypeHandler} from "../VoiceData/NoteType";
import { SystemLinesEnum, SystemLinesEnumHelper } from "../Graphical/SystemLinesEnum";
import { ReaderPluginManager } from "./ReaderPluginManager";
import { Note, TremoloInfo } from "../VoiceData/Note";
import { WavyLine } from "../VoiceData/Expressions/ContinuousExpressions/WavyLine";
import { Arpeggio } from "../VoiceData/Arpeggio";
import { ChordSymbolContainer } from "../VoiceData/ChordSymbolContainer";
// import {Dictionary} from "typescript-collections";

// FIXME: The following classes are missing
//type SlurReader = any;
//type RepetitionInstructionReader = any;
//declare class MusicSymbolModuleFactory {
//  public static createSlurReader(x: any): any;
//}
//
//class MetronomeReader {
//  public static addMetronomeSettings(xmlNode: IXmlElement, musicSheet: MusicSheet): void { }
//  public static readMetronomeInstructions(xmlNode: IXmlElement, musicSheet: MusicSheet, currentXmlMeasureIndex: number): void { }
//  public static readTempoInstruction(soundNode: IXmlElement, musicSheet: MusicSheet, currentXmlMeasureIndex: number): void { }
//}


/** A chord symbol (<harmony>) with an <offset>, read at readAt. */
type OffsetChord = { chord: ChordSymbolContainer, offset: Fraction, readAt: Fraction, staff: Staff };

/**
 * An InstrumentReader is used during the reading phase to keep parsing new measures from the MusicXML file
 * with the readNextXmlMeasure method.
 */
export class InstrumentReader {

  constructor(pluginManager: ReaderPluginManager, repetitionInstructionReader: RepetitionInstructionReader,
    xmlMeasureList: IXmlElement[], instrument: Instrument) {
      this.repetitionInstructionReader = repetitionInstructionReader;
      this.xmlMeasureList = xmlMeasureList;
      this.musicSheet = instrument.GetMusicSheet;
      this.instrument = instrument;
      this.activeClefs = new Array(instrument.Staves.length);
      this.activeKeys = new Array(instrument.Staves.length);
      this.activeKeysHaveBeenInitialized = new Array(instrument.Staves.length).fill(false);
      this.activeClefsHaveBeenInitialized = new Array(instrument.Staves.length);
      for (let i: number = 0; i < instrument.Staves.length; i++) {
        this.activeClefsHaveBeenInitialized[i] = false;
      }
      this.createExpressionGenerators(instrument.Staves.length);
      // known before the part is read: the default placement of an expression doesn't depend on whether it comes before or
      //   after the part's first lyric
      instrument.LyricsInPart = xmlMeasureList.some((measure: IXmlElement): boolean =>
        measure.elements("note").some((note: IXmlElement): boolean => note.element("lyric") !== undefined));
      this.slurReader = new SlurReader(this.musicSheet);
      this.slurReader.laterEndingCurves = this.laterEndingCurves;
      this.pendingTieStops.laterEndingCurves = this.laterEndingCurves;
      this.voiceLeadingGuideReader = new VoiceLeadingGuideReader(this.musicSheet);
      this.pluginManager = pluginManager;
  }

  private repetitionInstructionReader: RepetitionInstructionReader;
  /**
   * Staves of the instrument (index in the instrument) that the MusicXML hides, until a staff-details shows them again
   * (<staff-details print-object="no"/"yes">), see SourceMeasure.HiddenStaffIndices.
   */
  private hiddenStaves: Set<number> = new Set<number>();
  private xmlMeasureList: IXmlElement[];
  private musicSheet: MusicSheet;
  private slurReader: SlurReader;
  private voiceLeadingGuideReader: VoiceLeadingGuideReader;
  /** The tie stops of the measure being read that wait for another voice's tie, matched at the measure's end. */
  private pendingTieStops: PendingTieStops = new PendingTieStops();
  private laterEndingCurves: LaterEndingCurves = new LaterEndingCurves();
  /** Matches the slur and tie stops of second endings, and the slurs over a repeat sign back to the repeat's start, once
   *  the whole sheet and its repetitions are read. */
  public resolveLaterEndingCurves(): void {
    this.laterEndingCurves.resolve(this.musicSheet);
    this.laterEndingCurves.endSlursAtRepeats(this.musicSheet, this.slurReader.openSlurs);
  }

  public pluginManager: ReaderPluginManager;
  private instrument: Instrument;
  private voiceGeneratorsDict: { [n: number]: VoiceGenerator } = {};
  private staffMainVoiceGeneratorDict: { [staffId: number]: VoiceGenerator } = {};
  private inSourceMeasureInstrumentIndex: number;
  private divisions: number = 0;
  private currentMeasure: SourceMeasure;
  private previousMeasure: SourceMeasure;
  private currentXmlMeasureIndex: number = 0;
  private currentStaff: Staff;
  private currentStaffEntry: SourceStaffEntry;
  private activeClefs: ClefInstruction[];
  private activeKeys: KeyInstruction[];
  private pendingEndKeys: KeyInstruction[] = [];
  private measureEndFraction: Fraction;
  /** The relative-x (tenths) of the measure's printed notes, 0 without one, see readBesideShifts(). */
  private noteRelativeX: Map<Note, number> = new Map<Note, number>();
  private keyAtMeasureStart: number[];
  private activeRhythm: RhythmInstruction;
  /** The time signature drawn on each staff of the instrument, see [[staffTimeNodes]]; the ones read in the current
   * <attributes> wait in pendingStaffRhythms (undefined: the measure's one time signature). */
  /** The staves of the instrument (index in the instrument) whose <staff-details> say <staff-type>ossia</staff-type>. */
  private ossiaStaves: Set<number> = new Set<number>();
  private activeStaffRhythms: RhythmInstruction[] = [];
  private pendingStaffRhythms: RhythmInstruction[] = [];
  private activeClefsHaveBeenInitialized: boolean[];
  private activeKeysHaveBeenInitialized: boolean[];
  private abstractInstructions: [number, AbstractNotationInstruction, Fraction][] = [];
  /** The part's <sound pizzicato> in force at the start of the measure being read, the changes read in it (time in the
   *  measure, yes/no) and its notes with their time and their own pizzicato="yes": see setPlaybackPizzicato(). */
  private pizzicatoAtMeasureStart: boolean = false;
  private pizzicatoChanges: [Fraction, boolean][] = [];
  private readonly soundTies: Map<string, { note: Note; onset: number }> = new Map();
  private pizzicatoNotes: [Note, Fraction, boolean][] = [];
  /** The staves (index in the instrument) inside a <beat-repeat>: its slashes stand for the hidden notes written there. */
  private beatRepeatStaves: Set<number> = new Set<number>();
  /** The measure's notes that can make an octave together, hidden or printed: see playHiddenOctaves(). */
  private octaveNotes: { note: Note, time: number, staff: number }[] = [];
  //TODO: remove line below if it is not needed anymore?
  //private openChordSymbolContainers: ChordSymbolContainer[] = [];
  private expressionReaders: ExpressionReader[];
  private currentVoiceGenerator: VoiceGenerator;
  //private openSlurDict: { [n: number]: Slur; } = {};
  private maxTieNoteFraction: Fraction;
  /** the end of the time a <forward> reached in the measure being read: a measure whose last notes are followed by a
   *  forward to the barline (or one with only forwards, a soloist's tutti) lasts until there, not until the end of its
   *  last note (MusicSheetReader.setSourceMeasureDuration() caps it at the time signature) */
  private maxForwardFraction: Fraction = new Fraction(0, 1);

  public get ActiveKey(): KeyInstruction {
    return this.activeKeys[0];
  }

  public get MaxTieNoteFraction(): Fraction {
    return this.maxTieNoteFraction;
  }

  public get MaxForwardFraction(): Fraction {
    return this.maxForwardFraction;
  }

  public get ActiveRhythm(): RhythmInstruction {
    return this.activeRhythm;
  }

  public set ActiveRhythm(value: RhythmInstruction) {
    this.activeRhythm = value;
  }

  /** Whether the part has written a <time> of its own so far: then another part's time signature isn't copied to it
   * (see MusicSheetReader.checkIfRhythmInstructionsAreSetAndEqual). */
  public HasOwnTimeSignature: boolean = false;

  public get Instrument(): Instrument {
    return this.instrument;
  }

  /** The largest time signature the part's staves are in — its own, whatever MusicSheetReader made [[ActiveRhythm]] —
   * or undefined before its first <time>. */
  public get OwnRhythm(): RhythmInstruction {
    let own: RhythmInstruction = undefined;
    for (const rhythm of this.activeStaffRhythms) {
      if (!own || rhythm.Rhythm.RealValue > own.Rhythm.RealValue) {
        own = rhythm;
      }
    }
    return own;
  }

  /** The lengths a measure may have under the time signatures in force, besides [[ActiveRhythm]]: those of the other
   * staves and the interchangeable ones (Wagner, Siegmunds Liebeslied m1: 9/8 for the measure, 3/4 interchangeable
   * and in the left hand — the 3/4 bar is no pickup). */
  public get AlternativeMeasureLengths(): Fraction[] {
    const lengths: Fraction[] = [];
    for (const rhythm of this.activeStaffRhythms) {
      lengths.push(rhythm.Rhythm);
      if (rhythm.Interchangeable) {
        lengths.push(rhythm.Interchangeable);
      }
    }
    if (this.activeRhythm?.Interchangeable) {
      lengths.push(this.activeRhythm.Interchangeable);
    }
    return lengths;
  }

  /**
   * Main CreateSheet: read the next XML Measure and save all data to the given [[SourceMeasure]].
   * @param currentMeasure
   * @param measureStartAbsoluteTimestamp - Using this instead of currentMeasure.AbsoluteTimestamp as it isn't set yet
   * @param octavePlusOne Software like Guitar Pro gives one octave too low, so we need to add one
   * @param readNotationDynamics Whether to read the `<dynamics>` in a note's `<notations>` (not those of Guitar Pro 5, which
   *   gives every note its dynamic there, its velocity)
   * @returns {boolean}
   */
  public readNextXmlMeasure(currentMeasure: SourceMeasure, measureStartAbsoluteTimestamp: Fraction, octavePlusOne: boolean,
                            readNotationDynamics: boolean = true): boolean {
    if (this.currentXmlMeasureIndex >= this.xmlMeasureList.length) {
      return false;
    }
    this.currentMeasure = currentMeasure;
    this.inSourceMeasureInstrumentIndex = this.musicSheet.getGlobalStaffIndexOfFirstStaff(this.instrument);
    for (let staffIndex: number = 0; staffIndex < this.pendingEndKeys.length; staffIndex++) {
      const key: KeyInstruction = this.pendingEndKeys[staffIndex];
      if (key) {
        this.storeInitialKeyInstruction(currentMeasure, staffIndex, key);
        this.activeKeys[staffIndex] = key;
      }
    }
    this.pendingEndKeys = [];
    this.keyAtMeasureStart = Array.from(this.activeKeys, (key: KeyInstruction): number => key?.Key ?? 0);
    if (this.repetitionInstructionReader) {
     this.repetitionInstructionReader.prepareReadingMeasure(currentMeasure, this.currentXmlMeasureIndex);
    }
    let currentFraction: Fraction = new Fraction(0, 1);
    let previousFraction: Fraction = new Fraction(0, 1);
    let movedSinceNote: boolean = false; // a <backup> or <forward> came after the last note: previousFraction isn't the note before
    this.measureEndFraction = new Fraction(0, 1);
    this.pizzicatoChanges = [];
    this.pizzicatoNotes = [];
    this.octaveNotes = [];
    let divisionsException: boolean = false;
    this.maxTieNoteFraction = new Fraction(0, 1);
    this.maxForwardFraction = new Fraction(0, 1);
    let lastNoteWasGrace: boolean = false;
    // whether the last note that isn't a chord note couldn't be read and was skipped: its chord notes are skipped too
    let chordStartSkipped: boolean = false;
    try {
      const measureNode: IXmlElement = this.xmlMeasureList[this.currentXmlMeasureIndex];
      const xmlMeasureListArr: IXmlElement[] = measureNode.elements();
      let measureNumberXml: number;
      if (currentMeasure.Rules.UseXMLMeasureNumbers && !Number.isInteger(currentMeasure.MeasureNumberXML)) {
        const numberText: string = measureNode.attribute("number")?.value?.trim();
        measureNumberXml = parseInt(numberText, 10);
        if (Number.isInteger(measureNumberXml)) {
            currentMeasure.MeasureNumberXML = measureNumberXml;
            // a letter suffix, "248a", is drawn as written
            if (/^\d+[A-Za-z]+$/.test(numberText ?? "") && currentMeasure.MeasureNumberXMLText === undefined) {
                currentMeasure.MeasureNumberXMLText = numberText;
            }
        }
      }
      if (measureNode.attribute("implicit")?.value === "yes") {
        currentMeasure.ImplicitMeasureFromXml = true; // by default these don't show a measure number, see RenderMeasureNumbersForImplicitMeasures
      }
      const widthFactorAttr: IXmlAttribute = measureNode.attribute("osmdWidthFactor"); // custom xml attribute
      if (widthFactorAttr) {
        const widthFactorValue: number = Number.parseFloat(widthFactorAttr.value);
        if (typeof widthFactorValue === "number" && !isNaN(widthFactorValue)) {
          currentMeasure.WidthFactor = widthFactorValue;
        } else {
          log.info(`xml parse: osmdWidthFactor invalid for measure ${measureNumberXml}`);
        }
      }
      let previousNode: IXmlElement; // needs a null check when accessed because of node index 0!
      // the <duration>s of the <figured-bass> elements read since the last note: where the next one stands after its note
      let figuredBassOffset: Fraction = new Fraction(0, 1);
      const offsetChords: OffsetChord[] = [];
      // A separate editorial parenthesis may belong to a hairpin or to a run of graces.
      // Bind only the dedicated words with matching staff and print offset.
      const brackets: Map<number, number> = new Map();
      xmlMeasureListArr.forEach((node: IXmlElement, i: number) => {
        if (node.name !== "direction" || node.elements("direction-type").length !== 1 || node.element("sound")) { return; }
        const dt: IXmlElement = node.element("direction-type");
        const word: IXmlElement = dt?.element("words");
        if (!word || dt.elements().length !== 1 || (word.value !== "(" && word.value !== ")")) { return; }
        const left: boolean = word.value === "(";
        const j: number = i + (left ? 1 : -1);
        const target: IXmlElement = xmlMeasureListArr[j];
        if (!target || target.element("staff")?.value !== node.element("staff")?.value ||
            Number(target.element("offset")?.value ?? 0) !== Number(node.element("offset")?.value ?? 0)) { return; }
        const edge: string = target.element("direction-type")?.element("wedge")?.attribute("type")?.value;
        if (left ? edge === "crescendo" || edge === "diminuendo" : edge === "stop") {
          brackets.set(i, -1);
          brackets.set(j, left ? 1 : 2);
        } else if (left && target.element("grace")) {
          let k: number = j;
          while (xmlMeasureListArr[k]?.element("grace") && xmlMeasureListArr[k].element("staff")?.value === node.element("staff")?.value) { k++; }
          const close: IXmlElement = xmlMeasureListArr[k];
          if (k > j + 1 && close?.element("staff")?.value === node.element("staff")?.value &&
              close.elements("direction-type").length === 1 && close.element("direction-type").elements().length === 1 &&
              close.element("direction-type").element("words")?.value === ")" && !close.element("sound") && !close.element("offset")) {
            brackets.set(i, -1);
            brackets.set(k, -1);
            brackets.set(j, 1);
            brackets.set(k - 1, 2);
          }
        }
      });
      for (let xmlNodeIndex: number = 0; xmlNodeIndex < xmlMeasureListArr.length; xmlNodeIndex++) {
        if (brackets.get(xmlNodeIndex) === -1) { continue; }
        const xmlNode: IXmlElement = xmlMeasureListArr[xmlNodeIndex];
        if (xmlNode.name === "note" || xmlNode.name === "forward" || xmlNode.name === "backup") {
          movedSinceNote = xmlNode.name !== "note";
          figuredBassOffset = new Fraction(0, 1);
        }
        if (xmlNodeIndex > 0) {
          previousNode = xmlMeasureListArr[xmlNodeIndex - 1];
        }
        let noteHasVoiceEntry: boolean = false; // whether this node is a note that was read up to its voice entry
        // one try per element: an element that can't be read is skipped (with a warning), not the rest of the measure
        try {
          if (xmlNode.name === "print") {
            const abbreviationDisplay: IXmlElement = xmlNode.element("part-abbreviation-display");
            if (abbreviationDisplay) {
              // the abbreviation of the systems from this measure on (SourceMeasure.PartAbbreviationDisplays)
              currentMeasure.PartAbbreviationDisplays.set(this.instrument.Id,
                abbreviationDisplay.attribute("print-object")?.value === "no"
                  ? undefined
                  : abbreviationDisplay.elements("display-text").map(text => text.value).join(""));
            }
            const newSystemAttr: IXmlAttribute = xmlNode.attribute("new-system");
            if (newSystemAttr?.value === "yes") {
              currentMeasure.printNewSystemXml = true;
            }
            const newPageAttr: IXmlAttribute = xmlNode.attribute("new-page");
            if (newPageAttr?.value === "yes") {
              currentMeasure.printNewPageXml = true;
            }
          } else if (xmlNode.name === "attributes") {
            const divisionsNode: IXmlElement = xmlNode.element("divisions");
            if (divisionsNode) {
              this.divisions = parseInt(divisionsNode.value, 10);
              if (!Number.isFinite(this.divisions)) { // (Infinity for 309 or more digits)
                const errorMsg: string = ITextTranslation.translateText("ReaderErrorMessages/DivisionError",
                    "Invalid divisions value at Instrument: ");
                log.debug("InstrumentReader.readNextXmlMeasure", errorMsg);
                this.divisions = this.readDivisionsFromNotes();
                if (this.divisions > 0) {
                  this.musicSheet.SheetErrors.push(errorMsg + this.instrument.Name);
                } else {
                  divisionsException = true;
                  throw new MusicSheetReadingException(errorMsg + this.instrument.Name);
                }
              }
            }
            if (
                !xmlNode.element("divisions") &&
                this.divisions === 0 &&
                this.currentXmlMeasureIndex === 0
            ) {
              const errorMsg: string = ITextTranslation.translateText("ReaderErrorMessages/DivisionError", "Invalid divisions value at Instrument: ");
              this.divisions = this.readDivisionsFromNotes();
              if (this.divisions > 0) {
                this.musicSheet.SheetErrors.push(errorMsg + this.instrument.Name);
              } else {
                divisionsException = true;
                throw new MusicSheetReadingException(errorMsg + this.instrument.Name);
              }
            }
            this.addAbstractInstruction(xmlNode, octavePlusOne, previousNode, currentFraction.clone());
            if (currentFraction.Equals(new Fraction(0, 1)) &&
                this.isAttributesNodeAtBeginOfMeasure(this.xmlMeasureList[this.currentXmlMeasureIndex], xmlNode)) {
              this.saveAbstractInstructionList(this.instrument.Staves.length, true);
              this.readMeasureRepeats(xmlNode);
            }
            this.readBeatRepeats(xmlNode, currentFraction);
            if (this.isAttributesNodeAtEndOfMeasure(xmlMeasureListArr, xmlNodeIndex, currentFraction)) {
              this.saveClefInstructionAtEndOfMeasure(currentFraction);
            }
            this.readBeatRepeat(xmlNode);
            const staffDetailsNodes: IXmlElement[] = xmlNode.elements("staff-details"); // there can be multiple, even if redundant. see #1041
            for (const staffDetailsNode of staffDetailsNodes) {
              const printObject: string = staffDetailsNode.attribute("print-object")?.value;
              if (printObject === "yes" || printObject === "no") {
                // without a number: all staves of the part
                const number: number = parseInt(staffDetailsNode.attribute("number")?.value, 10);
                for (let i: number = 0; i < this.instrument.Staves.length; i++) {
                  if (!isNaN(number) && number - 1 !== i) {
                    continue;
                  }
                  if (printObject === "no") {
                    this.hiddenStaves.add(i);
                  } else {
                    this.hiddenStaves.delete(i);
                  }
                }
              }
              // <staff-type>ossia</staff-type> (until another staff-type): the staff is an ossia, not played (see isOssiaPart)
              const staffType: string = staffDetailsNode.element("staff-type")?.value?.trim();
              if (staffType) {
                const number: number = parseInt(staffDetailsNode.attribute("number")?.value, 10);
                for (let i: number = 0; i < this.instrument.Staves.length; i++) {
                  if (!isNaN(number) && number - 1 !== i) {
                    continue;
                  }
                  if (staffType === "ossia") {
                    this.ossiaStaves.add(i);
                  } else {
                    this.ossiaStaves.delete(i);
                  }
                }
              }
              let staffNumber: number = 1;
              const staffNumberAttr: Attr = staffDetailsNode.attribute("number");
              if (staffNumberAttr) {
                staffNumber = parseInt(staffNumberAttr.value, 10);
              }
              const staff: Staff = this.instrument.Staves[staffNumber - 1];
              // the open strings of a tablature staff, line 1 is the lowest
              for (const tuningNode of staffDetailsNode.elements("staff-tuning")) {
                const line: number = parseInt(tuningNode.attribute("line")?.value, 10);
                const step: NoteEnum = NoteEnum[tuningNode.element("tuning-step")?.value];
                const octave: number = parseInt(tuningNode.element("tuning-octave")?.value, 10);
                const alter: number = parseFloat(tuningNode.element("tuning-alter")?.value ?? "0");
                if (staff && line >= 1 && step !== undefined && !isNaN(octave)) {
                  staff.StringTuning[line - 1] = step + alter + octave * 12;
                }
              }
              const staffLinesNode: IXmlElement = staffDetailsNode.element("staff-lines");
              if (staffLinesNode) {
                const staffLines: number = parseInt(staffLinesNode.value, 10);
                if (staffLines > this.musicSheet.Rules.MaxStaffLines) {
                  // every line is created and drawn for every measure of the staff: 3000000 lines used up all memory
                  this.reportIgnoredValue(`ignored <staff-lines>${this.shortValue(staffLinesNode)}</staff-lines> of staff ${staffNumber}` +
                    `, the most that is read is ${this.musicSheet.Rules.MaxStaffLines} lines: the staff keeps its ${staff.StafflineCount} lines`);
                } else {
                  staff.StafflineCount = staffLines;
                  staff.xmlStafflineCount = isNaN(staff.StafflineCount) ? undefined : staff.StafflineCount;
                }
              }
            }
            // check multi measure rest
            const measureStyle: IXmlElement = xmlNode.element("measure-style");
            if (measureStyle) {
              const multipleRest: IXmlElement = measureStyle.element("multiple-rest");
              if (multipleRest) {
                // TODO: save multirest per staff info a dictionary, to display a partial multirest if multirest values across staffs differ.
                //   this makes the code bulkier though, and for now we only draw multirests if the staffs have the same multirest lengths.
                // if (!currentMeasure.multipleRestMeasuresPerStaff) {
                //   currentMeasure.multipleRestMeasuresPerStaff = new Dictionary<number, number>();
                // }
                const multipleRestValueXml: string = multipleRest.value;
                let multipleRestNumber: number = 0;
                try {
                  multipleRestNumber = Number.parseInt(multipleRestValueXml, 10);
                  if (currentMeasure.multipleRestMeasures !== undefined && multipleRestNumber !== currentMeasure.multipleRestMeasures) {
                    // different multi-rest values in same measure for different staffs
                    currentMeasure.multipleRestMeasures = 0; // for now, ignore multirest here. TODO: take minimum
                    // currentMeasure.multipleRestMeasuresPerStaff.setValue(this.currentStaff?.Id, multipleRestNumber);
                    //   issue: currentStaff can be undefined for first measure
                  } else {
                    currentMeasure.multipleRestMeasures = multipleRestNumber;
                  }
                  currentMeasure.multipleRestMeasuresXml = currentMeasure.multipleRestMeasures; // the layout changes multipleRestMeasures
                } catch (e) {
                  console.log("multirest parse error: " + e);
                }
              }
            }
          } else if (xmlNode.name === "note") {
            if (chordStartSkipped) {
              if (xmlNode.element("chord")) {
                // it would be read into the chord of the note before the skipped one
                throw new Error("it belongs to the chord of the skipped note before it");
              }
              chordStartSkipped = false;
            }
            let printObject: boolean = true;
            if (xmlNode.attribute("print-object")?.value === "no") {
                printObject = false; // note will not be rendered, but still parsed for Playback etc.
                // if (xmlNode.attribute("print-spacing")) {
                //   if (xmlNode.attribute("print-spacing").value === "yes" {
                //     // TODO give spacing for invisible notes even when not displayed. might be hard with Vexflow formatting
            }
            const noteStaff: number = this.getNoteStaff(xmlNode);

            this.currentStaff = this.instrument.Staves[noteStaff - 1];
            const isChord: boolean = xmlNode.element("chord") !== undefined;
            if (xmlNode.element("voice")) {
              const noteVoice: number = parseInt(xmlNode.element("voice").value, 10);
              this.currentVoiceGenerator = this.getOrCreateVoiceGenerator(noteVoice, noteStaff - 1);
            } else {
              if (!isChord || !this.currentVoiceGenerator) {
                this.currentVoiceGenerator = this.getOrCreateVoiceGenerator(1, noteStaff - 1);
              }
            }
            let noteDivisions: number = 0;
            let noteDuration: Fraction = new Fraction(0, 1);
            let normalNotes: number = 2;
            let typeDuration: Fraction = undefined;
            const restNote: boolean = xmlNode.element("rest") !== undefined;
            // let isTuplet: boolean = false; // unused now
            if (xmlNode.element("duration")) {
              // some MusicXML exporters place <attributes><divisions> after the first notes of measure 1
              // (see Jingle_Bell_Rock.xml). Without divisions, noteDuration becomes NaN and propagates
              // through every staff entry's Timestamp, breaking later layout (e.g. lyric extends).
              if (this.divisions === 0 && this.currentXmlMeasureIndex === 0) {
                this.divisions = this.readDivisionsFromNotes();
                if (this.divisions === 0) {
                  const errorMsg: string = ITextTranslation.translateText("ReaderErrorMessages/DivisionError",
                    "Invalid divisions value at Instrument: ");
                  divisionsException = true;
                  throw new MusicSheetReadingException(errorMsg + this.instrument.Name);
                }
                this.musicSheet.SheetErrors.push(
                  ITextTranslation.translateText("ReaderErrorMessages/DivisionError", "Invalid divisions value at Instrument: ")
                    + this.instrument.Name);
              }
              noteDivisions = this.readDurationDivisions(xmlNode);
              if (!isNaN(noteDivisions)) {
                noteDuration = new Fraction(noteDivisions, 4 * this.divisions);
                if (restNote && noteDuration.RealValue > this.ActiveRhythm?.Rhythm.RealValue &&
                    !this.restHasLengthOfItsOwn(xmlNode, noteDuration)) {
                  // bug in Virtual Sheet Music Playground and potentially other exporters
                  //   that assigns 4 quarters (whole note) duration to full measure rest in 2/4 measures
                  // note that this.ActiveRhythm can be undefined in some test samples
                  noteDuration = this.ActiveRhythm.Rhythm.clone();
                }
                if (noteDivisions === 0) {
                  noteDuration = this.getNoteDurationFromTypeNode(xmlNode);
                } else {
                  typeDuration = this.getNoteDurationFromTypeNode(xmlNode);
                }
                if (xmlNode.element("time-modification")) {
                  noteDuration = this.getNoteDurationForTuplet(xmlNode);
                  const time: IXmlElement = xmlNode.element("time-modification");
                  if (time?.element("normal-notes")) {
                    normalNotes = parseInt(time.element("normal-notes").value, 10);
                  }
                  // isTuplet = true;
                }
              } else {
                const errorMsg: string = ITextTranslation.translateText("ReaderErrorMessages/NoteDurationError", "Invalid Note Duration.");
                this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
                log.debug("InstrumentReader.readNextXmlMeasure", errorMsg);
                continue;
              }
            }

            //log.info("New note found!", noteDivisions, noteDuration.toString(), restNote);

            // A <notations> can have several <ornaments>, all are read: only the first was, so a trill whose <wavy-line> is
            //   in an <ornaments> of its own had no line (Haydn, Cello Concerto No. 1 III m36). As osmd_dart.
            for (const notations of xmlNode.elements("notations")) {
              notations.joinChildElements("ornaments");
            }
            // select all notation nodes. The <articulations>, <ornaments> and <tuplet> of a <notations print-object="no"> stay in it: combined
            //   into a visible one before it, VoiceGenerator read and drew them as visible (Bach, Brandenburg Concerto No. 3
            //   BWV 1048 I m137: the hidden caesura after the fermata; Debussy, String Quartet Op. 10: hidden triplets after a
            //   tie). A hidden tuplet also counted for TupletNumberLimitConsecutiveRepetitions, so that later visible numbers
            //   weren't drawn. A hidden trill after a visible slur was drawn below its words "(tr)" (Bach, Cello Suite No. 4
            //   BWV 1010 Courante). A hidden tie was read twice, and its second stop drawn as a tie without a start note
            //   (Brahms, Cello Sonata No. 1 I m59). osmd_dart combines a copy.
            const notationsNode: IXmlElement = xmlNode.combinedElement("notations", (notations, child) =>
              ["articulations", "ornaments", "tuplet", "tied"].includes(child.nodeName.toLowerCase()) && notations.getAttribute("print-object") === "no");

            const isGraceNote: boolean = xmlNode.element("grace") !== undefined || noteDivisions === 0 || isChord && lastNoteWasGrace;
            let graceNoteSlash: boolean = false;
            let graceSlur: boolean = false;
            if (isGraceNote) {
              const graceNode: IXmlElement = xmlNode.element("grace");
              if (graceNode && graceNode.attributes()) {
                if (graceNode.attribute("slash")) {
                  const slash: string = graceNode.attribute("slash").value;
                  if (slash === "yes") {
                    graceNoteSlash = true;
                  }
                }
              }

              noteDuration = this.getNoteDurationFromTypeNode(xmlNode);

              // Only a slur that starts on the grace note: one that stops on it is read and drawn like other slurs (see VoiceGenerator).
              if (notationsNode?.elements("slur").some((slur: IXmlElement) => slur.attribute("type")?.value === "start")) {
                graceSlur = true;
                // grace slurs could be non-binary, but VexFlow.GraceNoteGroup modifier system is currently only boolean for slurs.
              }
            }

            // check for cue note
            const [isCueNote, noteTypeXml] = this.getCueNoteAndNoteTypeXml(xmlNode);

            // check stem element
            const [stemDirectionXml, stemColorXml, noteheadColorXml] = this.getStemDirectionAndColors(xmlNode);

            // check Tremolo, Vibrato
            let tremoloInfo: TremoloInfo;
            //let vibratoStrokes: boolean = false; // not necessary, handled by wavy-line
            let stoppedWavyLines: WavyLine[] = [];
            if (notationsNode) {
              const ornamentsNode: IXmlElement = notationsNode.element("ornaments");
              if (ornamentsNode) {
                tremoloInfo = this.getTremoloInfo(ornamentsNode);
                // a chord note's time is its chord's (currentFraction is already past it): a wavy line started on a
                //   chord note other than the first (Legrenzi, Che fiero costume m16: the trill's F#5 over D5) starts there
                stoppedWavyLines = this.getWavyLines(ornamentsNode, xmlNode, isChord ? previousFraction : currentFraction, previousFraction);
              }
            }

            const musicTimestamp: Fraction = isChord ? previousFraction.clone() : currentFraction.clone();
            this.currentStaffEntry = this.currentMeasure.findOrCreateStaffEntry(
              musicTimestamp,
              this.inSourceMeasureInstrumentIndex + noteStaff - 1,
              this.currentStaff
            ).staffEntry;
            //log.info("currentStaffEntry", this.currentStaffEntry, this.currentMeasure.VerticalSourceStaffEntryContainers.length);

            if (!this.currentVoiceGenerator.hasVoiceEntry()
              || (!isChord && !isGraceNote && !lastNoteWasGrace)
              || (isGraceNote && !lastNoteWasGrace)
              || (isGraceNote && !isChord)
              || (!isGraceNote && lastNoteWasGrace)
            ) {
              this.currentVoiceGenerator.createVoiceEntry(musicTimestamp, this.currentStaffEntry, !isGraceNote,
                                                          isGraceNote, graceNoteSlash, graceSlur);
              // we previously excluded rest notes from a voice's voice entry (!restNote && !isGraceNote),
              //   but there seems to be no reason to. Rest notes also belong to a voice line. See #1612
            } else if (isChord && !isGraceNote) {
              // a chord note on another staff than the chord's previous note, e.g. of a piano chord split between the hands'
              //   staves, belongs to the chord's voice entry on its own staff, not to the previous note's one: it was drawn on
              //   that note's staff, with ledger lines
              this.currentVoiceGenerator.continueChordInStaffEntry(this.currentStaffEntry);
            }
            noteHasVoiceEntry = true;
            lastNoteWasGrace = isGraceNote;
            if (!isGraceNote && !isChord) {
              previousFraction = currentFraction.clone();
              currentFraction.Add(noteDuration);
            }
            const beginOfMeasure: boolean = (
              this.currentStaffEntry !== undefined &&
              this.currentStaffEntry.Timestamp !== undefined &&
              this.currentStaffEntry.Timestamp.Equals(new Fraction(0, 1)) && !this.currentStaffEntry.hasNotes()
            );
            this.saveAbstractInstructionList(this.instrument.Staves.length, beginOfMeasure);
            // this if block handles harmony/chords on the next note/staffentry element, so it assumes that a
            //   harmony is given before the staff entry, but when a harmony is given after a staff entry element with a backup node,
            //   it is put on the next note/staffentry and the last chord item is never parsed at all.
            //   see PR #1342
            // if (this.openChordSymbolContainers.length !== 0) {
            //   this.currentStaffEntry.ChordContainers = this.openChordSymbolContainers;
            //   // TODO handle multiple chords on one note/staffentry
            //   this.openChordSymbolContainers = [];
            // }
            if (this.activeRhythm) {
              // (*) this.musicSheet.SheetPlaybackSetting.Rhythm = this.activeRhythm.Rhythm;
            }
            const dots: number = xmlNode.elements("dot").length;
            const note: Note = this.currentVoiceGenerator.read(
              xmlNode, noteDuration, typeDuration, noteTypeXml, normalNotes, restNote,
              this.currentStaffEntry, this.currentMeasure,
              measureStartAbsoluteTimestamp,
              this.maxTieNoteFraction, isChord, octavePlusOne,
              printObject, isCueNote, isGraceNote, stemDirectionXml, tremoloInfo, stemColorXml, noteheadColorXml,
              dots
            );
            if (note) {
              if (brackets.has(xmlNodeIndex)) { note.ParentVoiceEntry.graceBracket = brackets.get(xmlNodeIndex); }
              if (xmlNode.element("rest") && xmlNode.element("notations")?.elements("other-notation")
                  .some(n => n.value === "fermata-center-next-rest" && n.attribute("type")?.value === "single")) {
                note.ParentVoiceEntry.centerRestFermata = true;
              }
              this.readCarryDot(xmlNode, musicTimestamp);
              if (printObject && !restNote && !isGraceNote) {
                this.noteRelativeX.set(note, Number(xmlNode.attribute("relative-x")?.value ?? 0) || 0);
              }
              const velocity: string = xmlNode.attribute("dynamics")?.value?.trim();
              note.PlaybackMuted = !!velocity && Number(velocity) === 0;
              // A tie without a printed arc can end in a hidden duration carrier.
              // Keep the voice, including each chord pitch, but draw no extra tie.
              if (!isGraceNote && !restNote && !note.PlaybackMuted) {
                const key: string = (xmlNode.element("voice")?.value ?? "1") + ":" + note.halfTone;
                const pending = this.soundTies.get(key);
                const start: Note = pending?.note;
                const onset: number = measureStartAbsoluteTimestamp.RealValue + musicTimestamp.RealValue;
                this.soundTies.delete(key);
                const ties: string[] = xmlNode.elements("tie").map((t: IXmlElement) => t.attribute("type")?.value);
                // One sound tie can have two printed arcs. The explicit stop wins.
                note.PlaybackTieEnd = ties.includes("stop") && !ties.includes("start");
                if (!printObject && start && ties.includes("stop")) {
                  const gap: number = onset - pending.onset
                    - start.Length.RealValue - start.PlaybackTail;
                  if (Math.abs(gap) < 1e-6) {
                    start.PlaybackTail += note.Length.RealValue;
                    if (ties.includes("start")) {
                      this.soundTies.set(key, pending);
                    }
                  }
                } else if (printObject && ties.includes("start") &&
                    !xmlNode.elements("notations").some((ns: IXmlElement) => ns.element("tied"))) {
                  this.soundTies.set(key, { note, onset });
                }
              }
              this.pizzicatoNotes.push([note, musicTimestamp, xmlNode.attribute("pizzicato")?.value === "yes"]);
            }
            if (note) {
              note.PlaybackPasses = Note.parseTimeOnly(xmlNode.attribute("time-only")?.value);
            }
            if (note && !printObject) {
              note.PlayHidden = this.beatRepeatStaves.has(noteStaff - 1) ||
                xmlNode.elements("notations").some(notations => notations.elements("other-notation").some(
                  other => other.value.trim() === Note.PlayHiddenXmlToken));
            }
            if (note && !isGraceNote && !restNote && this.canMakeOctave(xmlNode, note)) {
              this.octaveNotes.push({ note, staff: noteStaff, time: musicTimestamp.RealValue });
            }
            if (note && (this.ossiaStaves.has(noteStaff - 1) || this.isOssiaPart())) {
              // an ossia (alternative) staff is not played with the other staves (see isOssiaPart)
              note.IsPlaybackCueNote = true;
            }
            if (isGraceNote && note?.ParentVoiceEntry) {
              // a wavy line stopped on a grace note ends there, e.g. at the first note of a Nachschlag ending a trill (Legrenzi,
              //   Che fiero costume m16: grace note E5 before G5). The grace note has its main note's timestamp, so the stop's
              //   multi expression alone would end the wavy line at the main note.
              for (const wavyLine of stoppedWavyLines) {
                wavyLine.EndGraceVoiceEntry = note.ParentVoiceEntry;
              }
            }

            // notationsNode created further up for multiple checks
            if (readNotationDynamics && notationsNode !== undefined && notationsNode.element("dynamics")) {
              const expressionReader: ExpressionReader = this.expressionReaders[this.readExpressionStaffNumber(xmlNode) - 1];
              if (expressionReader) {
               // a note's <dynamics> have their own placement attribute (a direction's dynamics have the direction's)
               expressionReader.readExpressionParameters(
                 notationsNode.element("dynamics"), this.instrument, this.divisions, currentFraction, previousFraction,
                 this.currentMeasure.MeasureNumber, false
               );
               // the <notations> contain the <dynamics> as a direction's <direction-type> does. They belong to the note's
               //   timestamp (previousFraction is the one of the note before a grace note).
               expressionReader.read(
                 xmlNode, this.currentMeasure, musicTimestamp, undefined, [notationsNode]
               );
              }
            }
          } else if (xmlNode.name === "forward") {
            const forFraction: number = this.readDurationDivisions(xmlNode);
            currentFraction.Add(new Fraction(forFraction, 4 * this.divisions));
            if (this.maxForwardFraction.lt(currentFraction)) {
              this.maxForwardFraction = Fraction.createFromFraction(currentFraction);
            }
          } else if (xmlNode.name === "backup") {
            const backFraction: number = this.readDurationDivisions(xmlNode);
            currentFraction.Sub(new Fraction(backFraction, 4 * this.divisions));
            if (currentFraction.IsNegative()) {
              currentFraction = new Fraction(0, 1);
            }
            previousFraction.Sub(new Fraction(backFraction, 4 * this.divisions));
            if (previousFraction.IsNegative()) {
              previousFraction = new Fraction(0, 1);
            }
          } else if (xmlNode.name === "direction") {
            // Only an isolated middle dot immediately before a hidden tied continuation at the bar.
            if (currentFraction.RealValue === 0 && xmlNode.elements("direction-type").length === 1 &&
                xmlNode.element("direction-type")?.element("words")?.value === "·" && !xmlNode.element("sound")) {
              const staff: number = Number(xmlNode.element("staff")?.value ?? 1) - 1;
              const clef: ClefInstruction = this.activeClefs[staff];
              const reference: number = clef?.ClefType === ClefEnum.G ? 32 : clef?.ClefType === ClefEnum.F ? 24 :
                clef?.ClefType === ClefEnum.C ? 28 : undefined;
              const dots: Set<number> = new Set();
              for (let i: number = xmlNodeIndex + 1; reference !== undefined && i < xmlMeasureListArr.length; i++) {
                const n: IXmlElement = xmlMeasureListArr[i];
                const pitch: IXmlElement = n.element("pitch");
                if (n.name !== "note" || (i > xmlNodeIndex + 1 && !n.element("chord")) || !pitch ||
                    n.attribute("print-object")?.value !== "no" || Number(n.element("staff")?.value ?? 1) !== staff + 1 ||
                    n.element("tie")?.attribute("type")?.value !== "stop") {
                  break;
                }
                const steps: number = Number(pitch.element("octave").value) * 7 + "CDEFGAB".indexOf(pitch.element("step").value);
                dots.add(Math.floor(clef.Line + (steps - reference) / 2) + 0.5);
              }
              if (dots.size) {
                currentMeasure.carryDots.set(this.inSourceMeasureInstrumentIndex + staff, Array.from(dots));
                continue;
              }
            }
            this.readPizzicato(xmlNode.element("sound"), currentFraction);
            const directionTypeNodes: IXmlElement[] = xmlNode.elements("direction-type");
            const directionTypeNode: IXmlElement = directionTypeNodes[0]; // kept for repetition handler
            // (*) MetronomeReader.readMetronomeInstructions(xmlNode, this.musicSheet, this.currentXmlMeasureIndex);
            let relativePositionInMeasure: number = Math.min(1, currentFraction.RealValue);
            if (this.activeRhythm !== undefined && this.activeRhythm.Rhythm) {
              relativePositionInMeasure /= this.activeRhythm.Rhythm.RealValue;
            }
            let handeled: boolean = false;
            if (currentFraction.RealValue === 0) {
              this.repetitionInstructionReader?.handleForwardRepeatOfSound(xmlNode.element("sound"));
            }
            if (this.repetitionInstructionReader) {
              const directionStaff: Staff = this.instrument.Staves[this.readExpressionStaffNumber(xmlNode) - 1] ?? this.instrument.Staves[0];
              const symbolPlacement: RepetitionSymbolPlacement =
                directionStaff ? this.repetitionSymbolPlacement(xmlNode, directionStaff, currentFraction) : undefined;
              handeled = this.repetitionInstructionReader.handleRepetitionInstructionsFromWordsOrSymbols( directionTypeNode,
                                                                                                          relativePositionInMeasure,
                                                                                                          xmlNode.element("sound"),
                                                                                                          symbolPlacement,
                                                                                                          directionTypeNodes.some(
                                                                                                            dt => dt.element("coda")));
              // A segno sign in another direction-type of the direction, e.g. the sign printed with "D.S. al Fine" (Schirmer,
              //   Twenty-Four Italian Songs and Arias, Pur dicesti m111), or the words after a segno sign. What the first
              //   direction-type is stays what decides whether the direction is a repetition instruction (words that are no
              //   instruction are still drawn as text).
              const firstIsSegnoSign: boolean = !!directionTypeNode.element("segno") && !directionTypeNode.element("words");
              for (const otherDirectionTypeNode of directionTypeNodes.slice(1)) {
                if (otherDirectionTypeNode.element("segno") && !otherDirectionTypeNode.element("words") ||
                    firstIsSegnoSign && otherDirectionTypeNode.element("words")) {
                  this.repetitionInstructionReader.handleRepetitionInstructionsFromWordsOrSymbols(otherDirectionTypeNode,
                                                                                                  relativePositionInMeasure,
                                                                                                  xmlNode.element("sound"),
                                                                                                  symbolPlacement);
                }
              }
            }
            this.readDirectionFermatas(xmlNode, currentFraction);
            if (!handeled || directionTypeNodes.length > 1) {
             let expressionReader: ExpressionReader = this.expressionReaders[0];
             const staffIndex: number = this.readExpressionStaffNumber(xmlNode) - 1;
             if (staffIndex < this.expressionReaders.length) {
               expressionReader = this.expressionReaders[staffIndex];
             }
             if (expressionReader) {
               expressionReader.wedgeBracket = brackets.get(xmlNodeIndex) ?? 0;
               expressionReader.wedgeVoice = xmlNode.element("voice")?.value;
               [expressionReader.GraceNotesBefore, expressionReader.GraceNoteFollows] =
                 InstrumentReader.graceNotesAround(xmlMeasureListArr, xmlNode);
               expressionReader.FineIsText = this.repetitionInstructionReader?.FineIsText;
               if (directionTypeNodes.some(dt => dt.element("octave-shift"))) {
                 expressionReader.readExpressionParameters(
                   xmlNode, this.instrument, this.divisions, currentFraction, previousFraction, this.currentMeasure.MeasureNumber, true
                 );
                 // Count how many VoiceEntries at the current timestamp were parsed before this stop.
                 // Grace notes before/after a stop share the same timestamp; this count lets the
                 // renderer distinguish which VoiceEntries fall under the octave shift.
                 let endVoiceEntryCount: number = 0;
                 let endFraction: Fraction;
                 let endMeasure: SourceMeasure = this.currentMeasure;
                 const octaveStaffNumber: number = this.readExpressionStaffNumber(xmlNode);
                 // The direction's <offset> (divisions) moves the start and the stop: a stop written before the measure's notes
                 //   with an offset ends the shift there (Dragonetti, Double Bass Concerto Op. 1 I m92, the 8va over the first
                 //   14 sixteenths), a start with one begins it at that later note (Schumann, Piano Quartet Op. 47 I m116).
                 const offsetDivisions: number = InstrumentReader.readOffsetDivisions(xmlNode);
                 const startFraction: Fraction = Fraction.plus(currentFraction, new Fraction(offsetDivisions, 4 * this.divisions));
                 const oneDivision: Fraction = new Fraction(1, 4 * this.divisions);
                 if (offsetDivisions !== 0) {
                   // the notes before the offset position (inclusive end, see the pending stop in addOctaveShift())
                   endFraction = Fraction.minus(startFraction, oneDivision);
                 } else if (this.currentStaffEntry?.Timestamp?.Equals(currentFraction)) {
                   // Grace notes at this timestamp — use currentFraction and track which entries are covered
                   endVoiceEntryCount = this.currentStaffEntry.VoiceEntries.length;
                   endFraction = currentFraction.clone();
                 } else if (movedSinceNote || !this.hasStaffEntryInMeasure(octaveStaffNumber)) {
                   // A stop after a <backup> (voices written in the order of time) ends the shift before its own position: the
                   //   note before it in the file is of another voice (Fauré, Élégie Op. 24 m35-37: the 8va ended after the
                   //   first sixteenths, the notes after it drawn an octave high).
                   // A stop before the measure's first note of its staff ends the shift with the previous measure, not at that
                   //   note (Saint-Saëns, Bassoon Sonata Op. 168 I m50: the B4 after the 8va was drawn an octave low).
                   endFraction = Fraction.minus(currentFraction, oneDivision);
                 } else {
                   // Normal case: last note was a real note, use previousFraction
                   endFraction = previousFraction.clone();
                 }
                 if (endFraction.RealValue < 0) {
                   const previousMeasure: SourceMeasure = this.musicSheet.SourceMeasures[this.musicSheet.SourceMeasures.length - 1];
                   if (previousMeasure) {
                     endMeasure = previousMeasure;
                     endFraction = Fraction.plus(previousMeasure.Duration, endFraction);
                   } else {
                     endFraction = new Fraction(0, 1);
                   }
                 }
                 expressionReader.addOctaveShift(xmlNode, this.currentMeasure, endFraction, endVoiceEntryCount,
                                                 offsetDivisions !== 0 ? 0 : this.voiceEntryCountAt(octaveStaffNumber, currentFraction),
                                                 startFraction, endMeasure);
               }
               if (directionTypeNodes.some(dt => dt.element("pedal"))) {
                // the Ped. is at its position plus its <offset>, as the stop (pedalStopTimestamp) and osmd-dart read it (Gluck,
                //   Intorno all'idol mio m16: Ped. on beat 3 drawn at beat 1)
                expressionReader.readExpressionParameters(
                  xmlNode, this.instrument, this.divisions, currentFraction, previousFraction, this.currentMeasure.MeasureNumber, false
                );
                expressionReader.addPedalMarking(xmlNode, this.currentMeasure, currentFraction.clone());
                // pedal end in OSMD and Vexflow means end BEFORE timestamp, so currentFraction instead of previousFraction needs to be used.
               }
               expressionReader.readExpressionParameters(
                 xmlNode, this.instrument, this.divisions, currentFraction, previousFraction, this.currentMeasure.MeasureNumber, false
               );
               expressionReader.read(xmlNode, this.currentMeasure, currentFraction, previousFraction.clone(),
                                     handeled ? directionTypeNodes.slice(1) : directionTypeNodes);
             }
            }
          } else if (xmlNode.name === "barline") {
            if (this.repetitionInstructionReader) {
             const measureEndsSystem: boolean = this.repetitionInstructionReader.handleLineRepetitionInstructions(xmlNode);
             if (measureEndsSystem) {
               this.currentMeasure.HasEndLine = true;
             }
            }
            const location: IXmlAttribute = xmlNode.attribute("location");
            const locationValue: string = location?.value ?? "right"; // right is assumed by default in MusicXML spec, see #1522
            const isEndingBarline: boolean = (xmlNodeIndex === xmlMeasureListArr.length - 1);
            // A segno or coda sign on the barline (MusicXML `<barline><segno/>`), e.g. the segno over the final barline that
            //   sends the player back to the one at the verse (Monaco, You Made Me Love You, m60). It was read nowhere.
            //   Same as osmd-dart.
            if (this.repetitionInstructionReader && this.instrument.Staves.length > 0 &&
                (xmlNode.element("segno") || xmlNode.element("coda"))) {
              const signTime: Fraction = locationValue === "left" ? new Fraction(0, 1) :
                locationValue === "middle" ? currentFraction.clone() : Fraction.max(this.measureEndFraction, currentFraction).clone();
              this.repetitionInstructionReader.handleRepetitionInstructionsFromWordsOrSymbols(
                xmlNode, locationValue === "left" ? 0 : 1, undefined,
                { staff: this.instrument.Staves[0], timestamp: signTime, below: false });
            }
            if (!isEndingBarline && (locationValue === "left" || locationValue === "middle")) {
              // Same as osmd-dart.
              const style: string = xmlNode.element("bar-style")?.value;
              if (style && style !== "none") {
                const styleEnum: SystemLinesEnum = SystemLinesEnumHelper.xmlBarlineStyleToSystemLinesEnum(style);
                if (locationValue === "middle") {
                  for (let staff: number = 0; staff < this.instrument.Staves.length; staff++) {
                    this.currentMeasure.middleBarlines.push({
                      timestamp: currentFraction.clone(), staffIndex: this.inSourceMeasureInstrumentIndex + staff, style: styleEnum
                    });
                  }
                } else if (!xmlNode.element("repeat")) {
                  this.currentMeasure.beginningBarStyleEnum = styleEnum;
                }
              }
            }
            if (isEndingBarline || locationValue === "right") {
              let stringValue: string = xmlNode.element("bar-style")?.value;
              if (stringValue === "none" && !currentFraction.lt(this.measureEndFraction)) {
                stringValue = this.closingMiddleBarStyle(xmlMeasureListArr, xmlNodeIndex) ?? stringValue;
              }
              // TODO apparently we didn't anticipate bar-style not existing (the ? above was missing). how to handle?
              // A hidden bar belongs to this part only. Keep the shared bar for the other instruments.
              if (stringValue === "none") {
                for (let staff: number = 0; staff < this.instrument.Staves.length; staff++) {
                  currentMeasure.omittedEndBars.add(this.inSourceMeasureInstrumentIndex + staff);
                }
              }
              if (stringValue && (stringValue !== "none" || currentMeasure.omittedEndBars.size === currentMeasure.CompleteNumberOfStaves)) {
                this.currentMeasure.endingBarStyleXml = stringValue;
                this.currentMeasure.endingBarStyleEnum = SystemLinesEnumHelper.xmlBarlineStyleToSystemLinesEnum(stringValue);
                if (stringValue !== "none") {
                  for (let staff: number = 0; staff < this.instrument.Staves.length; staff++) {
                    this.currentMeasure.endBarStyles.set(this.inSourceMeasureInstrumentIndex + staff,
                                                         this.currentMeasure.endingBarStyleEnum);
                  }
                }
              }
              // a wavy line that stops at the barline (MusicXML `<barline>` `<wavy-line type="stop">`, Dittersdorf D major
              //   bass concerto Full m54): it ends at the end of the measure. It was never closed and ran to the end of the score.
              for (const wavyLineNode of xmlNode.elements("wavy-line")) {
                if (wavyLineNode.attribute("type")?.value !== "stop") {
                  continue;
                }
                const end: Fraction = Fraction.max(this.measureEndFraction, currentFraction).clone();
                for (const expressionReader of this.expressionReaders) {
                  expressionReader?.addWavyLine(wavyLineNode, this.currentMeasure, end, previousFraction);
                }
              }
              // a fermata on the barline (beside any on the notes): the upright one over the part's first staff, the inverted
              //   one under its last (Saint-Saëns, Oboe Sonata Op. 166 II m6/63; Enesco, Concertstück m73). Was read nowhere.
              for (const fermataNode of xmlNode.elements("fermata")) {
                const inverted: boolean = fermataNode.attribute("type")?.value === "inverted";
                const staffIndex: number = this.inSourceMeasureInstrumentIndex + (inverted ? this.instrument.Staves.length - 1 : 0);
                if (!this.currentMeasure.endingBarlineFermatas.some(
                  (fermata: BarlineFermata) => fermata.staffIndex === staffIndex && fermata.inverted === inverted)) {
                  this.currentMeasure.endingBarlineFermatas.push({ staffIndex, inverted });
                }
              }
            }
          } else if (xmlNode.name === "sound") {
            // (*) MetronomeReader.readTempoInstruction(xmlNode, this.musicSheet, this.currentXmlMeasureIndex);
            this.repetitionInstructionReader?.handleMeasureSoundRepetitionInstructions(xmlNode);
            if (currentFraction.RealValue === 0) {
              this.repetitionInstructionReader?.handleForwardRepeatOfSound(xmlNode);
            }
            // an unprinted switch, e.g. the arco of the cellos on a staff they share with the basses
            this.readPizzicato(xmlNode, currentFraction);
            // a <sound tempo> outside a direction changes playback like one in a direction, without a printed tempo
            const expressionReader: ExpressionReader = this.expressionReaders[0];
            if (expressionReader && xmlNode.attribute("tempo")) {
              expressionReader.readExpressionParameters(
                xmlNode, this.instrument, this.divisions, currentFraction, previousFraction, this.currentMeasure.MeasureNumber, false
              );
              expressionReader.read(xmlNode, this.currentMeasure, currentFraction);
            }
          } else if (xmlNode.name === "figured-bass") {
            // figures under the note that follows them, on its staff; the figures after them over the same note come
            //   after their <duration>
            let figureStaff: number = this.instrument.Staves.length;
            for (let i: number = xmlNodeIndex + 1; i < xmlMeasureListArr.length; i++) {
              const next: IXmlElement = xmlMeasureListArr[i];
              if (next.name === "note" && !next.element("chord") && !next.element("grace")) {
                figureStaff = this.getNoteStaff(next);
                break;
              }
            }
            const figureReader: ExpressionReader =
              this.expressionReaders[Math.max(0, Math.min(figureStaff, this.expressionReaders.length) - 1)];
            if (figureReader && this.divisions > 0) {
              figureReader.readFiguredBass(xmlNode, Fraction.plus(currentFraction, figuredBassOffset));
              if (xmlNode.element("duration")) {
                figuredBassOffset = Fraction.plus(
                  figuredBassOffset, new Fraction(this.readDurationDivisions(xmlNode), 4 * this.divisions));
              }
            }
          } else if (xmlNode.name === "harmony") {
            const noteStaff: number = this.getNoteStaff(xmlNode);
            this.currentStaff = this.instrument.Staves[noteStaff - 1];
            // new chord, could be second chord on same staffentry/note
            const chord: ChordSymbolContainer = ChordSymbolReader.readChordSymbol(xmlNode, this.musicSheet, this.activeKeys[noteStaff - 1]);
            const offset: number = Number.parseInt(xmlNode.element("offset")?.value ?? "", 10);
            if (offset && this.divisions > 0) { // (not NaN)
              offsetChords.push({ chord, offset: new Fraction(offset, 4 * this.divisions), readAt: currentFraction.clone(), staff: this.currentStaff });
            } else {
              const musicTimestamp: Fraction = currentFraction.clone();
              this.currentStaffEntry = this.currentMeasure.findOrCreateStaffEntry(
                  musicTimestamp, this.inSourceMeasureInstrumentIndex + noteStaff - 1, this.currentStaff).staffEntry;
              this.currentStaffEntry.ChordContainers.push(chord);
            }
          }
        } catch (e) {
          if (divisionsException) {
            throw e; // ends reading the sheet, see the catch below
          }
          if (xmlNode.name === "note" && !noteHasVoiceEntry) {
            chordStartSkipped = true;
            // the notes after a skipped note keep their timestamps: the skipped note leaves a gap, like a <forward>
            const skippedDuration: Fraction = this.getDurationOfSkippedNote(xmlNode);
            if (skippedDuration) {
              previousFraction = currentFraction.clone();
              currentFraction.Add(skippedDuration);
            }
          }
          this.reportSkippedElement(xmlNode, xmlNodeIndex, e);
        }
        this.measureEndFraction = Fraction.max(this.measureEndFraction, currentFraction).clone();
      }
      for (const j in this.voiceGeneratorsDict) {
        if (this.voiceGeneratorsDict.hasOwnProperty(j)) {
          const voiceGenerator: VoiceGenerator = this.voiceGeneratorsDict[j];
          voiceGenerator.checkForOpenBeam();
        }
      }
      this.attachGraceNotesAfterMainNote();
      this.continueBeatRepeats(this.measureEndFraction);
      this.attachChordsWithOffset(offsetChords, this.measureEndFraction);
      this.setPlaybackPizzicato();
      this.playHiddenOctaves();
      for (const reader of this.expressionReaders) {
        reader?.resolvePendingWedgeStops(this.measureEndFraction);
        reader?.resolveFiguredBass(this.currentMeasure);
      }
      this.savePendingClefInstructions();
      if (this.currentXmlMeasureIndex === this.xmlMeasureList.length - 1) {
        this.saveEndCourtesyRhythm();
        for (let i: number = 0; i < this.instrument.Staves.length; i++) {
          if (!this.activeClefsHaveBeenInitialized[i]) {
            this.createDefaultClefInstruction(this.musicSheet.getGlobalStaffIndexOfFirstStaff(this.instrument) + i);
          }
        }
        for (let staffIndex: number = 0; staffIndex < this.instrument.Staves.length; staffIndex++) {
          if (!this.activeKeysHaveBeenInitialized[staffIndex]) {
            this.createDefaultKeyInstruction(staffIndex);
          }
        }

        for (let i: number = 0; i < this.expressionReaders.length; i++) {
         const reader: ExpressionReader = this.expressionReaders[i];
         if (reader) {
           reader.closeOpenExpressions(this.currentMeasure, currentFraction);
          }
        }
      }

      // if this is the first measure and no BPM info found, we set it to 120
      // next measures will automatically inherit that value
      if (!this.musicSheet.HasBPMInfo) {
        this.currentMeasure.TempoInBPM = 120;
      } else if (currentMeasure.TempoInBPM === 0 && this.previousMeasure) {
        this.currentMeasure.TempoInBPM = this.previousMeasure.TempoInBPM;
      }
    } catch (e) {
      if (divisionsException) {
        throw new MusicSheetReadingException(e.message);
      }
      // an error outside of the measure's elements (those are skipped one by one above), e.g. when finishing the measure
      const errorMsg: string = ITextTranslation.translateText("ReaderErrorMessages/MeasureError", "Error while reading Measure.");
      const message: string = `${this.getMeasureDescription()}: error while reading the measure: ${e?.message ?? e}`;
      this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
      this.musicSheet.SheetErrors.pushMeasureError(message);
      log.warn("[OSMD] " + message);
    }

    this.pendingTieStops.resolve(this.instrument);
    this.readBesideShifts(this.currentMeasure);
    this.linkArpeggiosAcrossStaves(this.currentMeasure);
    this.linkNonArpeggiatesAcrossStaves(this.currentMeasure);
    this.hiddenStaves.forEach((staff: number): void => {
      const staffIndex: number = this.musicSheet.getGlobalStaffIndexOfFirstStaff(this.instrument) + staff;
      // only where the staff has no notes drawn: exporters hide staves that have notes, meaning "hide when empty"
      //   (MuseScore 4: Beethoven, Op. 135, violin 2 hidden in 701 measures with notes; Beethoven, Symphony No. 9 IV, the
      //   percussion in all measures)
      if (!InstrumentReader.staffHasDrawnNotes(this.currentMeasure, staffIndex)) {
        this.currentMeasure.HiddenStaffIndices.push(staffIndex);
      }
    });
    this.previousMeasure = this.currentMeasure;
    this.currentXmlMeasureIndex += 1;
    return true;
  }

  /**
   * The notes of a voice set beside another voice's on the same staff at the same time, by a relative-x on all of them while
   * the other voice's have none (VoiceEntry.besideShift): the same pitch by a notehead (Sitt, Album Leaves Op. 39 VI m33: a
   * dotted quarter right of the eighth's head), or a chord by two noteheads or more (II m74: G1-G2 and D3-Bb3 right of the
   * left hand's other chord, each with its fermata). Any other relative-x is left to the layout, as before: exporters write
   * small corrections to their own placement. Same as osmd-dart.
   */
  private readBesideShifts(measure: SourceMeasure): void {
    const relativeX: Map<Note, number> = this.noteRelativeX;
    this.noteRelativeX = new Map<Note, number>();
    if (!measure || !Array.from(relativeX.values()).some(x => x >= 10 && x <= 40)) {
      return;
    }
    for (const container of measure.VerticalSourceStaffEntryContainers) {
      for (const staffEntry of this.ownStaffEntries(container)) {
        const entries: { entry: VoiceEntry, shift: number }[] = [];
        for (const entry of staffEntry?.VoiceEntries ?? []) {
          const shifts: number[] = entry.IsGrace ? [] : entry.Notes.filter(note => relativeX.has(note)).map(note => relativeX.get(note));
          if (shifts.length > 0) {
            entries.push({ entry, shift: shifts.every(shift => shift === shifts[0]) ? shifts[0] : undefined });
          }
        }
        const others: Note[] = entries.filter(({ shift }) => shift === 0).flatMap(({ entry }) => entry.Notes);
        for (const { entry, shift } of entries) {
          if (others.length > 0 && shift >= 10 && shift <= 40 && (shift >= 20 ||
              entry.Notes.some(note => others.some(other => other.Pitch && note.Pitch?.OperatorEquals(other.Pitch))))) {
            entry.besideShift = shift / 10;
          }
        }
      }
    }
  }

  /**
   * The augmentation dot printed alone after the barline, for a note that lasts over it by half its length (Brahms, Cello
   * Sonata No. 1 I m59: "♩ | ·"), written as a note without a head (notehead none) at the start of the measure, tied to the
   * note before the barline, with `<other-notation type="single" smufl="augmentationDot">`. The dot is drawn
   * (SourceMeasure.carryDots), the tie isn't (MusicSheetCalculator.handleTie()). Same as osmd-dart.
   */
  private readCarryDot(noteNode: IXmlElement, timestamp: Fraction): void {
    if (timestamp.RealValue !== 0 || noteNode.element("notehead")?.value !== "none" ||
        !noteNode.elements("tie").some((tie: IXmlElement) => tie.attribute("type")?.value === "stop") ||
        !noteNode.elements("notations").some((notations: IXmlElement) => notations.elements("other-notation").some(
          (other: IXmlElement) => other.attribute("type")?.value === "single" && other.attribute("smufl")?.value === "augmentationDot" &&
            other.attribute("placement")?.value !== "below" && other.attribute("print-object")?.value !== "no"))) {
      return;
    }
    const staff: number = Number(noteNode.element("staff")?.value ?? 1) - 1;
    const clef: ClefInstruction = this.activeClefs[staff];
    // (the diatonic step of the clef's line)
    const reference: number = clef?.ClefType === ClefEnum.G ? 32 : clef?.ClefType === ClefEnum.F ? 24 :
      clef?.ClefType === ClefEnum.C ? 28 : undefined;
    const pitch: IXmlElement = noteNode.element("pitch");
    if (reference === undefined || !pitch) {
      return;
    }
    const steps: number = Number(pitch.element("octave").value) * 7 + "CDEFGAB".indexOf(pitch.element("step").value) -
      7 * clef.OctaveOffset;
    const line: number = Math.floor(clef.Line + (steps - reference) / 2) + 0.5;
    const index: number = this.inSourceMeasureInstrumentIndex + staff;
    const dots: number[] = this.currentMeasure.carryDots.get(index) ?? [];
    if (!dots.includes(line)) {
      this.currentMeasure.carryDots.set(index, [...dots, line]);
    }
  }

  /**
   * The style of the part's barline after its last note where the measure's own barline is hidden (bar-style none): a double
   * bar before the courtesy key and time that end a piece, which has nothing after them (Schubert, Arpeggione Sonata II
   * m71: `<barline location="middle">` light-light, then the signs of the finale, then no barline). It is the measure's
   * barline then: drawn there, left of the signs. Undefined without one. Same as osmd-dart.
   */
  private closingMiddleBarStyle(measureNodes: IXmlElement[], endIndex: number): string {
    for (let index: number = endIndex - 1; index >= 0; index--) {
      const node: IXmlElement = measureNodes[index];
      if (["note", "backup", "forward"].includes(node.name)) {
        return undefined; // the measure goes on after its barlines
      }
      if (node.name === "barline" && node.attribute("location")?.value === "middle") {
        const style: string = node.element("bar-style")?.value;
        return style === "none" ? undefined : style;
      }
    }
    return undefined;
  }

  /** The container's entries on this instrument's staves. */
  private ownStaffEntries(container: VerticalSourceStaffEntryContainer): SourceStaffEntry[] {
    return container.StaffEntries.slice(this.inSourceMeasureInstrumentIndex,
                                        this.inSourceMeasureInstrumentIndex + this.instrument.Staves.length);
  }

  /**
   * <arpeggiate number="n"> on both staves of the instrument at one timestamp is one arpeggio, as MusicXML defines the
   * number ("arpeggiate elements with the same number are arpeggiated together"): one wavy line across both staves,
   * merged into the first staff's Arpeggio (its notes then span the staves, see VexFlowMeasure.createArpeggio()) - a
   * single note over a chord (Schumann, Myrthen, Lieder der Braut I m47: right-hand F#4 over the left-hand chord
   * D3-F#3-C4) as two chords (Bruch, Scottish Fantasy m364, Schumann, Liederkreis Op. 24 1 m45). Different numbers stay
   * one wavy line per hand (Jemand m10, m20, m21: upper 1, lower 2). Without a number nothing is linked: MusicXML leaves
   * that open, and MuseScore, which writes no number, means one line per staff. Another instrument's chord with the same
   * number keeps its own line (Dvořák, Romantic Pieces Op. 75 II m15-17: the violin's chords over the piano's).
   */
  private linkArpeggiosAcrossStaves(measure: SourceMeasure): void {
    if (!measure || this.instrument.Staves.length < 2) {
      return;
    }
    for (const container of measure.VerticalSourceStaffEntryContainers) {
      const byNumber: Map<string, Arpeggio[]> = new Map<string, Arpeggio[]>();
      for (const staffEntry of this.ownStaffEntries(container)) {
        for (const voiceEntry of staffEntry?.VoiceEntries ?? []) {
          const arpeggio: Arpeggio = voiceEntry.Arpeggio;
          if (!arpeggio || arpeggio.XmlNumber === undefined || arpeggio.parentVoiceEntry !== voiceEntry) {
            continue;
          }
          const group: Arpeggio[] = byNumber.get(arpeggio.XmlNumber) ?? [];
          if (!group.includes(arpeggio)) {
            group.push(arpeggio);
          }
          byNumber.set(arpeggio.XmlNumber, group);
        }
      }
      for (const group of byNumber.values()) {
        if (group.length < 2) {
          continue;
        }
        const first: Arpeggio = group[0];
        for (const other of group.slice(1)) {
          for (const note of other.notes) {
            first.addNote(note);
          }
          other.parentVoiceEntry.Arpeggio = undefined;
        }
      }
    }
  }

  /**
   * A <non-arpeggiate> with only its top on one staff of the instrument and only its bottom on another at the same time is one
   * bracket across the staves (Elgar, Romance Op. 62, piano m4). A bracket with both ends on its staff stays there, also with
   * the same number as the other staff's.
   */
  private linkNonArpeggiatesAcrossStaves(measure: SourceMeasure): void {
    if (!measure || this.instrument.Staves.length < 2) {
      return;
    }
    for (const container of measure.VerticalSourceStaffEntryContainers) {
      const open: Map<string, VoiceEntry> = new Map<string, VoiceEntry>();
      for (const staffEntry of this.ownStaffEntries(container)) {
        for (const voiceEntry of staffEntry?.VoiceEntries ?? []) {
          if (voiceEntry.NonArpeggiateNotes?.length !== 1) {
            continue;
          }
          const key: string = `${voiceEntry.NonArpeggiateXmlNumber} ${voiceEntry.IsGrace}`;
          const first: VoiceEntry = open.get(key);
          if (!first) {
            open.set(key, voiceEntry);
            continue;
          }
          first.NonArpeggiateNotes.push(voiceEntry.NonArpeggiateNotes[0]);
          voiceEntry.NonArpeggiateNotes = first.NonArpeggiateNotes;
          open.delete(key);
        }
      }
    }
  }

  /**
   * Describes the measure that is being read for a warning, e.g. `Measure 12 of part "Flute" (P1)`: the measure's number
   * in the MusicXML (its position in the part if it has none), the part's name and its id.
   */
  private getMeasureDescription(): string {
    const measureNumber: string = this.xmlMeasureList[this.currentXmlMeasureIndex]?.attribute("number")?.value
      ?? `at position ${this.currentXmlMeasureIndex + 1}`;
    return `Measure ${measureNumber} of part "${this.instrument.Name}" (${this.instrument.IdString})`;
  }

  /**
   * Reports an element of the current measure that couldn't be read and was skipped: as a warning that names the measure,
   * the part and the element, and in the measure's errors (MusicSheet.SheetErrors.measureErrors), where an app can read it.
   * @param xmlNode the skipped element, a child of the `<measure>`
   * @param xmlNodeIndex its index among the measure's elements
   * @param error what was thrown while reading it
   */
  private reportSkippedElement(xmlNode: IXmlElement, xmlNodeIndex: number, error: Error): void {
    const errorMsg: string = ITextTranslation.translateText("ReaderErrorMessages/MeasureError", "Error while reading Measure.");
    const message: string = `${this.getMeasureDescription()}: skipped the <${xmlNode.name}> element ` +
      `(element ${xmlNodeIndex + 1} of the measure), which could not be read: ${error?.message ?? error}`;
    this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
    this.musicSheet.SheetErrors.pushMeasureError(message);
    log.warn("[OSMD] " + message);
  }

  /**
   * Reports a value of the current measure that was ignored or changed while its element was still read: as a warning that
   * names the measure and the part, and in the measure's errors (MusicSheet.SheetErrors.measureErrors).
   * @param whatHappened e.g. "ignored <staff-lines>3000000</staff-lines> of staff 1, ..."
   */
  private reportIgnoredValue(whatHappened: string): void {
    const errorMsg: string = ITextTranslation.translateText("ReaderErrorMessages/MeasureError", "Error while reading Measure.");
    const message: string = `${this.getMeasureDescription()}: ${whatHappened}`;
    this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
    this.musicSheet.SheetErrors.pushMeasureError(message);
    log.warn("[OSMD] " + message);
  }

  /** An element's text for a warning, cut to 20 characters: a value that is too large can be very long. */
  private shortValue(xmlNode: IXmlElement): string {
    const value: string = xmlNode.value.trim();
    return value.length > 20 ? value.slice(0, 20) + "..." : value;
  }

  /**
   * The time that a note which couldn't be read takes in its voice, from its `<duration>`, so that the reader can go on
   * behind it. Undefined for a note that takes no time of its own (a chord note or grace note), or without a usable
   * `<duration>` or divisions: the following notes then follow the note before it.
   */
  private getDurationOfSkippedNote(noteNode: IXmlElement): Fraction {
    if (noteNode.element("chord") || noteNode.element("grace")) {
      return undefined;
    }
    const noteDivisions: number = parseInt(noteNode.element("duration")?.value, 10);
    if (!(noteDivisions > 0) || noteDivisions === Infinity || !(this.divisions > 0)) {
      return undefined;
    }
    return new Fraction(noteDivisions, 4 * this.divisions);
  }

  /**
   * Attaches the chord symbols with an <offset> (in divisions) where they are: at their position plus the offset, like a direction,
   * e.g. a chord change under a whole note (Donaldson, My Baby Just Cares for Me m59: D7 on the second eighth of beat 3).
   * They are read before the notes at that time, so this waits for the end of the measure. An offset that leads out of the measure
   * is ignored.
   */
  private attachChordsWithOffset(chords: OffsetChord[], measureEnd: Fraction): void {
    for (const { chord, offset, readAt, staff } of chords) {
      let timestamp: Fraction = Fraction.plus(readAt, offset);
      if (timestamp.RealValue < 0 || timestamp.RealValue >= measureEnd.RealValue) {
        timestamp = readAt;
      }
      this.currentMeasure.findOrCreateStaffEntry(
        timestamp, this.inSourceMeasureInstrumentIndex + this.instrument.Staves.indexOf(staff), staff).staffEntry.ChordContainers.push(chord);
    }
  }

  /**
   * The `<duration>` of a `<note>`, `<forward>` or `<backup>` in divisions, NaN if it isn't a number.
   * Throws for a number too large to compute with (309 or more digits, which parseInt() reads as Infinity), so that the
   * element is skipped with a warning: a time of Infinity would make the following timestamps NaN.
   */
  private readDurationDivisions(xmlNode: IXmlElement): number {
    const value: string = xmlNode.element("duration").value;
    const divisions: number = parseInt(value, 10);
    if (divisions === Infinity || divisions === -Infinity) {
      throw new Error(`its <duration> has ${value.trim().length} digits, too many to compute with`);
    }
    return divisions;
  }

  /**
   * Attaches grace notes after the last main note of a staff in this measure (a Nachschlag, e.g. the two small notes ending
   * a trill: MusicXML puts them after their main note, without a following note) to that main note's [[SourceStaffEntry]],
   * marked with VoiceEntry.GraceAfterMainNote. Having no duration, they were read into an own staff entry at the main note's
   * end timestamp, i.e. at the end of the measure, which made the cursor stop on them separately (#1706) and even lengthened
   * the measure by their notated length (SourceMeasure.Duration). They are still drawn right of the main note as their own
   * small notes (VexFlowMeasure.graphicalMeasureCreatedCalculations). The emptied staff entry is removed afterwards by
   * MusicSheetReader.checkSourceMeasureForNullEntries(). Grace notes before a following main note are not affected.
   */
  private attachGraceNotesAfterMainNote(): void {
    for (let staffIndexInInstrument: number = 0; staffIndexInInstrument < this.instrument.Staves.length; staffIndexInInstrument++) {
      const staffIndex: number = this.inSourceMeasureInstrumentIndex + staffIndexInInstrument;
      // one pass over the voice entries of the staff (in timestamp order) for the grace notes after its last main note,
      //   and for the last main note of each voice, which is the main note they belong to
      const lastMainVoiceEntries: { [voiceId: number]: VoiceEntry } = {};
      let graceVoiceEntriesAfterMainNote: VoiceEntry[] = [];
      const writtenAfter: Map<VoiceEntry, VoiceEntry> = new Map();
      for (const container of this.currentMeasure.VerticalSourceStaffEntryContainers) {
        const staffEntry: SourceStaffEntry = container.StaffEntries[staffIndex];
        if (!staffEntry) {
          continue;
        }
        for (const voiceEntry of staffEntry.VoiceEntries) {
          if (voiceEntry.IsGrace) {
            const previous: VoiceEntry = lastMainVoiceEntries[voiceEntry.ParentVoice.VoiceId];
            if (voiceEntry.stealPreviousPercent && previous) {
              writtenAfter.set(voiceEntry, previous);
            } else {
              graceVoiceEntriesAfterMainNote.push(voiceEntry);
            }
          } else {
            lastMainVoiceEntries[voiceEntry.ParentVoice.VoiceId] = voiceEntry;
            graceVoiceEntriesAfterMainNote = []; // grace notes before this main note stay in its staff entry
          }
        }
      }
      for (const grace of graceVoiceEntriesAfterMainNote) {
        writtenAfter.set(grace, lastMainVoiceEntries[grace.ParentVoice.VoiceId]);
      }
      for (const [graceVoiceEntry, main] of writtenAfter) {
        const mainStaffEntry: SourceStaffEntry = main?.ParentSourceStaffEntry;
        if (!mainStaffEntry) {
          continue; // no main note of this voice in the measure: leave the grace note where it is
        }
        graceVoiceEntry.GraceAfterMainNote = true;
        const graceStaffEntry: SourceStaffEntry = graceVoiceEntry.ParentSourceStaffEntry;
        if (graceStaffEntry !== mainStaffEntry) {
          graceStaffEntry.VoiceEntries.splice(graceStaffEntry.VoiceEntries.indexOf(graceVoiceEntry), 1);
          graceVoiceEntry.ParentSourceStaffEntry = mainStaffEntry; // also re-parents its notes
          graceVoiceEntry.Timestamp = mainStaffEntry.Timestamp.clone();
          mainStaffEntry.VoiceEntries.push(graceVoiceEntry); // after the main note and its grace notes before it
        }
      }
    }
  }

  private getStemDirectionAndColors(xmlNode: IXmlElement): [StemDirectionType, string, string] {
    let stemDirectionXml: StemDirectionType = StemDirectionType.Undefined;
    let stemColorXml: string;
    const stemNode: IXmlElement = xmlNode.element("stem");
    if (stemNode) {
      stemDirectionXml = this.getStemDirectionType(stemNode);

      const stemColorAttr: Attr = stemNode.attribute("color");
      if (stemColorAttr) { // can be null, maybe also undefined
        stemColorXml = this.parseXmlColor(stemColorAttr.value);
      }
    }

    // check notehead/color
    let noteheadColorXml: string = this.getNoteHeadColorXml(xmlNode);
    const noteColorXml: string = this.getNoteColorXml(xmlNode);

    if (noteColorXml && !noteheadColorXml) {
      noteheadColorXml = noteColorXml;
    }
    if (noteColorXml && !stemColorXml) {
      stemColorXml = noteColorXml;
    }
    return [stemDirectionXml, stemColorXml, noteheadColorXml];
  }

  /** Parse a color in XML format: #RRGGBB or #AARRGGBB (alpha first), or #RRGGBBAA from MuseScore (see MusicSheet.XmlColorAlphaLast).
   *  @return the color in CSS format (#RRGGBB or #RRGGBBAA), as used by OSMD's options and passed to SVG/canvas
   */
  public parseXmlColor(xmlColorString: string): string {
    return musicXmlColorToCss(xmlColorString, this.musicSheet.XmlColorAlphaLast);
  }

  public doCalculationsAfterDurationHasBeenSet(): void {
    for (const j in this.voiceGeneratorsDict) {
      if (this.voiceGeneratorsDict.hasOwnProperty(j)) {
        this.voiceGeneratorsDict[j].checkOpenTies();
      }
    }
  }

  /** Where the sign of a <direction> (a segno) is drawn: its staff, its time with its <offset> (a renvoi at the end of a
   *  measure, Couperin, Concerts royaux I Gigue m31) and its placement. */
  private repetitionSymbolPlacement(direction: IXmlElement, staff: Staff, currentFraction: Fraction): RepetitionSymbolPlacement {
    const timestamp: Fraction = currentFraction.clone();
    const offset: number = parseInt(direction.element("offset")?.value, 10);
    if (offset && this.divisions > 0) {
      timestamp.Add(new Fraction(offset, 4 * this.divisions));
    }
    return { staff, timestamp, below: direction.attribute("placement")?.value === "below" };
  }

  /** A <time> after the last note of the piece (the time of an attacca movement that follows) is the courtesy time
   *  signature drawn after the final barline (SourceMeasure.EndCourtesyRhythms). It was dropped: no measure followed to
   *  take it. Same as osmd-dart. */
  private saveEndCourtesyRhythm(): void {
    for (let i: number = this.abstractInstructions.length - 1; i >= 0; i--) {
      const [, instruction, timestamp] = this.abstractInstructions[i];
      if (!(instruction instanceof RhythmInstruction) || timestamp.RealValue <= 0 ||
          timestamp.RealValue < this.measureEndFraction.RealValue) {
        continue;
      }
      for (let staff: number = 0; staff < this.instrument.Staves.length; staff++) {
        const rhythm: RhythmInstruction = this.pendingStaffRhythms[staff] ?? instruction;
        const clone: RhythmInstruction = rhythm.clone();
        clone.Parent = undefined;
        this.currentMeasure.EndCourtesyRhythms.set(this.inSourceMeasureInstrumentIndex + staff, clone);
      }
      this.abstractInstructions.splice(i, 1);
      break;
    }
  }

  private readPizzicato(sound: IXmlElement, time: Fraction): void {
    const value: string = sound?.attribute("pizzicato")?.value;
    if (value === "yes" || value === "no") {
      this.pizzicatoChanges.push([time.clone(), value === "yes"]);
    }
  }

  /** Sets Note.PlaybackPizzicato of the measure's notes from the part's <sound pizzicato>: a switch holds from its time in
   *  the measure (a note at the same time is switched) until the next one, also across measures. By time, not by the
   *  order in the file, so that a voice read after a <backup> gets the state of its own time. Same as osmd-dart. */
  private setPlaybackPizzicato(): void {
    // stable: the later of two switches at the same time wins
    const changes: [Fraction, boolean][] = this.pizzicatoChanges
      .map((change, index): [[Fraction, boolean], number] => [change, index])
      .sort((a, b) => (a[0][0].RealValue - b[0][0].RealValue) || (a[1] - b[1]))
      .map(([change]) => change);
    for (const [note, time, own] of this.pizzicatoNotes) {
      let on: boolean = this.pizzicatoAtMeasureStart;
      for (const [at, value] of changes) {
        if (at.RealValue > time.RealValue + 1e-9) {
          break;
        }
        on = value;
      }
      note.PlaybackPizzicato = on || own;
    }
    if (changes.length > 0) {
      this.pizzicatoAtMeasureStart = changes[changes.length - 1][1];
    }
    this.pizzicatoChanges = [];
    this.pizzicatoNotes = [];
  }

  /** Reads the <beat-repeat> of an <attributes>: from its start to its stop, a slash (or several) is drawn instead of the
   *  notes it repeats, which are written as hidden notes and played (Paganini, Caprice Op. 1 No. 4 m33). Same as osmd-dart. */
  private readBeatRepeat(attributesNode: IXmlElement): void {
    for (const measureStyle of attributesNode.elements("measure-style")) {
      const type: string = measureStyle.element("beat-repeat")?.attribute("type")?.value;
      if (type !== "start" && type !== "stop") {
        continue;
      }
      // without a number: all staves of the part
      const number: number = parseInt(measureStyle.attribute("number")?.value, 10);
      for (let i: number = 0; i < this.instrument.Staves.length; i++) {
        if (!isNaN(number) && number - 1 !== i) {
          continue;
        }
        if (type === "start") {
          this.beatRepeatStaves.add(i);
        } else {
          this.beatRepeatStaves.delete(i);
        }
      }
    }
  }

  /** Whether the note can be one of an octave for playHiddenOctaves(): not a cue or a harmonic (its second note shows the
   *  sounding pitch), not silenced, and not a hidden end of a tie. */
  private canMakeOctave(xmlNode: IXmlElement, note: Note): boolean {
    const notehead: string = xmlNode.element("notehead")?.value?.trim() ?? "normal";
    return !xmlNode.element("cue") && !note.PlaybackMuted && notehead === "normal" &&
      !xmlNode.elements("notations").some(notations =>
        notations.elements("technical").some(technical => technical.element("harmonic") !== undefined)) &&
      (note.PrintObject || !xmlNode.elements("tie").some(tie => tie.attribute("type")?.value === "stop"));
  }

  /** A hidden note an octave from a printed one of the same staff, time and length is played: the doubling that "con 8va"
   *  stands for, written out (Paganini, Caprice Op. 1 No. 17 m28-39; Reinecke, Phantasiestücke Op. 43 No. 3 m118). Not if
   *  its pitch is printed there too. Other hidden notes stay silent without their mark. Same as osmd-dart. */
  private playHiddenOctaves(): void {
    for (const { note, staff, time } of this.octaveNotes) {
      if (note.PrintObject) {
        continue;
      }
      const printed: { note: Note }[] = this.octaveNotes.filter(other =>
        other.note.PrintObject && other.staff === staff && Math.abs(other.time - time) < 1e-9);
      note.PlayHidden ||= !printed.some(other => other.note.halfTone === note.halfTone) &&
        printed.some(other => Math.abs(other.note.halfTone - note.halfTone) === 12 && other.note.Length.Equals(note.Length));
    }
    this.octaveNotes = [];
  }

  /** Keep a key at the actual measure end for the following measure, including pickups.
   *  The last measure has no following measure: a key at its end is the courtesy key of what follows (an attacca
   *  movement), drawn after the final barline (SourceMeasure.EndCourtesyKeys; upstream PR #1890 kept it in the measure,
   *  drawn before the barline; decision 2026-12-02, as osmd-dart). One inside the measure stays where the MusicXML puts it. */
  public finalizeKeyInstructions(): void {
    // A forward can extend beyond the last note; the other parts can also extend this measure.
    const end: Fraction = Fraction.max(this.currentMeasure.Duration, this.measureEndFraction);
    // readNextXmlMeasure() has already advanced currentXmlMeasureIndex to the following measure.
    const hasFollowingMeasure: boolean = this.currentXmlMeasureIndex < this.xmlMeasureList.length;
    for (let staffIndex: number = 0; staffIndex < this.instrument.Staves.length; staffIndex++) {
      const globalIndex: number = this.inSourceMeasureInstrumentIndex + staffIndex;
      let activeKey: number = this.currentMeasure.getKeyInstruction(globalIndex)?.Key ?? this.keyAtMeasureStart[staffIndex];
      for (const entry of this.currentMeasure.getEntriesPerStaff(globalIndex)) {
        for (const instruction of entry.Instructions.slice()) {
          if (instruction instanceof KeyInstruction) {
            // Entries are ordered by musical time, unlike attributes serialized after a backup.
            if (instruction.Key === activeKey) {
              entry.Instructions.splice(entry.Instructions.indexOf(instruction), 1);
              continue;
            }
            activeKey = instruction.Key;
            this.activeKeys[staffIndex] = instruction;
            if (hasFollowingMeasure && entry.Timestamp.Equals(end)) {
              this.pendingEndKeys[staffIndex] = instruction;
              entry.Instructions.splice(entry.Instructions.indexOf(instruction), 1);
            } else if (!hasFollowingMeasure && entry.Timestamp.Equals(end) && !entry.hasNotes()) {
              this.currentMeasure.EndCourtesyKeys.set(globalIndex, instruction);
              entry.Instructions.splice(entry.Instructions.indexOf(instruction), 1);
              instruction.Parent = undefined;
            }
          }
        }
      }
    }
  }

  /**
   * Get or create the passing [[VoiceGenerator]].
   * @param voiceId
   * @param staffId
   * @returns {VoiceGenerator}
   */
  private getOrCreateVoiceGenerator(voiceId: number, staffId: number): VoiceGenerator {
    const staff: Staff = this.instrument.Staves[staffId];
    let voiceGenerator: VoiceGenerator = this.voiceGeneratorsDict[voiceId];
    if (voiceGenerator) {
      if (staff.Voices.indexOf(voiceGenerator.GetVoice) === -1) {
        staff.Voices.push(voiceGenerator.GetVoice);
      }
    } else {
      const mainVoiceGenerator: VoiceGenerator = this.staffMainVoiceGeneratorDict[staffId];
      if (mainVoiceGenerator) {
        voiceGenerator = new VoiceGenerator(this.pluginManager, staff, voiceId, this.slurReader, mainVoiceGenerator.GetVoice);
        staff.Voices.push(voiceGenerator.GetVoice);
        this.voiceGeneratorsDict[voiceId] = voiceGenerator;
      } else {
        voiceGenerator = new VoiceGenerator(this.pluginManager, staff, voiceId, this.slurReader);
        staff.Voices.push(voiceGenerator.GetVoice);
        this.voiceGeneratorsDict[voiceId] = voiceGenerator;
        this.staffMainVoiceGeneratorDict[staffId] = voiceGenerator;
      }
      voiceGenerator.voiceLeadingGuideReader = this.voiceLeadingGuideReader;
      voiceGenerator.pendingTieStops = this.pendingTieStops;
    }
    return voiceGenerator;
  }


  private createExpressionGenerators(numberOfStaves: number): void {
     this.expressionReaders = new Array(numberOfStaves);
     for (let i: number = 0; i < numberOfStaves; i++) {
      this.expressionReaders[i] = new ExpressionReader(this.musicSheet, this.instrument, i + 1);
     }
  }

  /**
   * Create the default [[ClefInstruction]] for the given staff index.
   * @param staffIndex
   */
  private createDefaultClefInstruction(staffIndex: number): void {
    let first: SourceMeasure;
    if (this.musicSheet.SourceMeasures.length > 0) {
      first = this.musicSheet.SourceMeasures[0];
    } else {
      first = this.currentMeasure;
    }
    const clefInstruction: ClefInstruction = new ClefInstruction(ClefEnum.G, 0, 2);
    // a staff without lines and without a <clef> is no staff to read: the default clef only positions its notes, it is not drawn
    const staff: Staff = this.instrument.Staves[staffIndex - this.musicSheet.getGlobalStaffIndexOfFirstStaff(this.instrument)];
    clefInstruction.PrintObject = staff.StafflineCount !== 0;
    let firstStaffEntry: SourceStaffEntry;
    if (!first.FirstInstructionsStaffEntries[staffIndex]) {
      firstStaffEntry = new SourceStaffEntry(undefined, undefined);
      first.FirstInstructionsStaffEntries[staffIndex] = firstStaffEntry;
    } else {
      firstStaffEntry = first.FirstInstructionsStaffEntries[staffIndex];
      firstStaffEntry.removeFirstInstructionOfTypeClefInstruction();
    }
    clefInstruction.Parent = firstStaffEntry;
    firstStaffEntry.Instructions.splice(0, 0, clefInstruction);
  }

  /**
   * Create the default key for one staff without overwriting the other staves.
   */
  private createDefaultKeyInstruction(staffIndex: number): void {
    let first: SourceMeasure;
    if (this.musicSheet.SourceMeasures.length > 0) {
      first = this.musicSheet.SourceMeasures[0];
    } else {
      first = this.currentMeasure;
    }
    const keyInstruction: KeyInstruction = new KeyInstruction(undefined, 0, KeyEnum.major);
    this.storeInitialKeyInstruction(first, staffIndex, keyInstruction);
    this.activeKeys[staffIndex] = keyInstruction;
  }

  private storeInitialKeyInstruction(measure: SourceMeasure, staffIndex: number, key: KeyInstruction): void {
    const globalIndex: number = this.inSourceMeasureInstrumentIndex + staffIndex;
    let entry: SourceStaffEntry = measure.FirstInstructionsStaffEntries[globalIndex];
    if (!entry) {
      entry = new SourceStaffEntry(undefined, undefined);
      measure.FirstInstructionsStaffEntries[globalIndex] = entry;
    }
    entry.removeFirstInstructionOfTypeKeyInstruction();
    key.Parent = entry;
    const position: number = entry.Instructions[0] instanceof ClefInstruction ? 1 : 0;
    entry.Instructions.splice(position, 0, key);
  }

  /** Reads the fermatas given as <other-direction smufl="fermataAbove"> (SourceMeasure.directionFermatas), at the time of the
   *  direction and its offset. */
  private readDirectionFermatas(directionNode: IXmlElement, currentFraction: Fraction): void {
    for (const directionTypeNode of directionNode.elements("direction-type")) {
      for (const node of directionTypeNode.elements("other-direction")) {
        const glyph: string = node.attribute("smufl")?.value;
        if (!/^fermata(Above|Below)?$/.test(glyph ?? "") || node.attribute("print-object")?.value === "no") {
          continue;
        }
        const offset: number = parseInt(directionNode.element("offset")?.value, 10);
        const time: Fraction = offset ? Fraction.plus(currentFraction, new Fraction(offset, 4 * this.divisions)) : currentFraction.clone();
        const placement: string = directionNode.attribute("placement")?.value;
        this.currentMeasure.directionFermatas.push({
          inverted: placement ? placement === "below" : glyph === "fermataBelow",
          staffIndex: this.inSourceMeasureInstrumentIndex + this.readExpressionStaffNumber(directionNode) - 1,
          timestamp: time.IsNegative() ? new Fraction(0, 1) : time,
        });
      }
    }
  }

  /** The beat-repeats that have started and not stopped, by staff: their slashes and their start in the current measure. */
  private openBeatRepeats: Map<number, {slashes: number, start: Fraction}> = new Map();

  /** Reads the starts and stops of beat-repeats at a time in the measure (SourceMeasure.BeatRepeats). */
  private readBeatRepeats(attributesNode: IXmlElement, time: Fraction): void {
    for (const measureStyleNode of attributesNode.elements("measure-style")) {
      const node: IXmlElement = measureStyleNode.element("beat-repeat");
      if (!node) {
        continue;
      }
      const type: string = node.attribute("type")?.value;
      // An omitted number applies to every staff in the part.
      const staffNumber: number = parseInt(measureStyleNode.attribute("number")?.value, 10);
      for (let staff: number = 0; staff < this.instrument.Staves.length; staff++) {
        if (!isNaN(staffNumber) && staff !== staffNumber - 1) {
          continue;
        }
        this.closeBeatRepeat(staff, time);
        if (type === "start") {
          const slashes: number = parseInt(node.attribute("slashes")?.value, 10);
          this.openBeatRepeats.set(staff, {slashes: slashes >= 1 ? slashes : 1, start: time.clone()});
        }
      }
    }
  }

  private closeBeatRepeat(staff: number, time: Fraction): void {
    const open: {slashes: number, start: Fraction} = this.openBeatRepeats.get(staff);
    this.openBeatRepeats.delete(staff);
    if (open?.start.lt(time)) {
      this.currentMeasure.BeatRepeats.push(
        new BeatRepeat(this.inSourceMeasureInstrumentIndex + staff, open.start, time.clone(), open.slashes));
    }
  }

  /** At the end of the measure: a beat-repeat without a stop goes on in the next one. */
  private continueBeatRepeats(measureEnd: Fraction): void {
    for (const [staff, open] of Array.from(this.openBeatRepeats.entries())) {
      this.closeBeatRepeat(staff, measureEnd);
      this.openBeatRepeats.set(staff, {slashes: open.slashes, start: new Fraction(0, 1)});
    }
  }

  /** Measure-repeat lengths supported by the renderer. */
  private static readonly SUPPORTED_MEASURE_REPEAT_LENGTHS: number[] = [1, 2, 4];

  /** Reads measure-repeat declarations into their target staff entries. */
  private readMeasureRepeats(attributesNode: IXmlElement): void {
    for (const measureStyleNode of attributesNode.elements("measure-style")) {
      const measureRepeatNode: IXmlElement = measureStyleNode.element("measure-repeat");
      if (!measureRepeatNode) {
        continue;
      }
      // An omitted number applies to every staff in the part.
      let staffNumber: number;
      let staffNumberValid: boolean = true;
      const numberAttr: IXmlAttribute = measureStyleNode.attribute("number");
      if (numberAttr) {
        staffNumber = parseInt(numberAttr.value, 10);
        staffNumberValid = !isNaN(staffNumber) && staffNumber >= 1 && staffNumber <= this.instrument.Staves.length;
      }

      let type: MeasureRepeatType = MeasureRepeatType.Invalid;
      let measures: number = 0;
      let slashes: number = 1;
      const typeAttr: string = measureRepeatNode.attribute("type")?.value;
      if (staffNumberValid) {
        if (typeAttr === "stop") {
          type = MeasureRepeatType.Stop;
        } else if (typeAttr === "start") {
          // Accept only renderer-supported repeat lengths.
          measures = parseInt(measureRepeatNode.value, 10);
          if (!isNaN(measures) && InstrumentReader.SUPPORTED_MEASURE_REPEAT_LENGTHS.includes(measures)) {
            type = MeasureRepeatType.Start;
            const slashesAttr: IXmlAttribute = measureRepeatNode.attribute("slashes");
            if (slashesAttr) {
              const slashesValue: number = parseInt(slashesAttr.value, 10);
              slashes = !isNaN(slashesValue) && slashesValue >= 1 ? slashesValue : 1;
            }
          } else {
            measures = 0;
          }
        }
      }
      const instruction: MeasureRepeatInstruction = new MeasureRepeatInstruction(type, measures, slashes);

      for (let staffIndex: number = 0; staffIndex < this.instrument.Staves.length; staffIndex++) {
        if (staffNumberValid && staffNumber !== undefined && staffIndex !== staffNumber - 1) {
          continue;
        }
        const globalStaffIndex: number = this.inSourceMeasureInstrumentIndex + staffIndex;
        const declarations: MeasureRepeatInstruction[] = this.currentMeasure.MeasureRepeatInstructions.get(globalStaffIndex) ?? [];
        declarations.push(instruction);
        this.currentMeasure.MeasureRepeatInstructions.set(globalStaffIndex, declarations);
      }
    }
  }

  /**
   * Check if the given attributesNode is at the begin of a XmlMeasure.
   * @param parentNode
   * @param attributesNode
   * @returns {boolean}
   */
  private isAttributesNodeAtBeginOfMeasure(parentNode: IXmlElement, attributesNode: IXmlElement): boolean {
    const children: IXmlElement[] = parentNode.elements();
    const attributesNodeIndex: number = children.indexOf(attributesNode); // FIXME | 0
    if (attributesNodeIndex > 0 && children[attributesNodeIndex - 1].name === "backup") {
      return true;
    }
    let firstNoteNodeIndex: number = -1;
    for (let i: number = 0; i < children.length; i++) {
      if (children[i].name === "note") {
        firstNoteNodeIndex = i;
        break;
      }
    }
    return (attributesNodeIndex < firstNoteNodeIndex && firstNoteNodeIndex > 0) || (firstNoteNodeIndex < 0);
  }

  /**
   * Check if the given attributesNode is at the end of a XmlMeasure.
   * @param children the measure's child nodes
   * @param attributesNodeIndex the attributes node's index in children
   * @returns {boolean}
   */
  private isAttributesNodeAtEndOfMeasure(children: IXmlElement[], attributesNodeIndex: number, currentFraction: Fraction): boolean {
    if (currentFraction.Equals(this.ActiveRhythm?.Rhythm)) {
      return true;
      // when the MusicXML uses a lot of <backup> nodes (e.g. Sibelius), we sometimes only detect measure end like this, not like below.
      //   because below code assumes the attributes node is the last one in the measure, just by order in the XML,
      //   (at least that there are no note nodes after the attributes node)
      //   but with backup nodes, there can be note nodes after it that are at an earlier timestamp.
    }
    // no note node after it. (By its index in the measure's children: the attributes node was looked up by identity
    //   in a fresh parentNode.elements(), whose wrappers are new objects, so it was never found and only the check
    //   above detected a measure's end — a clef after the last note of a measure longer or shorter than the time
    //   signature was taken one measure late, Vieuxtemps Op. 31 m194. As osmd-dart.)
    for (let i: number = attributesNodeIndex + 1; i < children.length; i++) {
      if (children[i].name === "note") {
        return false;
      }
    }
    return true;
  }

  /**
   * Called only when no noteDuration is given in XML.
   * @param xmlNode
   * @returns {Fraction}
   */
  private getNoteDurationFromTypeNode(xmlNode: IXmlElement): Fraction {
    const typeNode: IXmlElement = xmlNode.element("type");
    if (typeNode) {
      const type: string = typeNode.value;
      return NoteTypeHandler.getNoteDurationFromType(type);
    }
    return new Fraction(0, 4 * this.divisions);
  }

  /**
   * Add (the three basic) Notation Instructions to a list
   * @param attrNode
   * @param guitarPro
   */
  private addAbstractInstruction(attrNode: IXmlElement, guitarPro: boolean, previousNode: IXmlElement, currentFraction: Fraction): void {
    if (attrNode.element("divisions")) {
      if (attrNode.elements().length === 1) {
        return;
      }
    }
    const transposeNode: IXmlElement = attrNode.element("transpose");
    if (transposeNode) {
      // MusicXML: sounding pitch = written pitch + chromatic + 12 * octave-change.
      // E.g. Bb clarinet: chromatic -2. Bb tenor sax: chromatic -2, octave-change -1.
      const chromaticNode: IXmlElement = transposeNode.element("chromatic");
      const octaveChangeNode: IXmlElement = transposeNode.element("octave-change");
      const chromatic: number = chromaticNode ? parseInt(chromaticNode.value, 10) : NaN;
      const octaveChange: number = octaveChangeNode ? parseInt(octaveChangeNode.value, 10) : NaN;
      if (!isNaN(chromatic) || !isNaN(octaveChange)) {
        this.instrument.PlaybackTranspose =
          (isNaN(chromatic) ? 0 : chromatic) + 12 * (isNaN(octaveChange) ? 0 : octaveChange);
      }
    }
    const clefList: IXmlElement[] = attrNode.elements("clef");
    let errorMsg: string;
    if (clefList.length > 0) {
      for (let idx: number = 0, len: number = clefList.length; idx < len; ++idx) {
        const nodeList: IXmlElement = clefList[idx];
        let clefEnum: ClefEnum = ClefEnum.G;
        let line: number = 2;
        let staffNumber: number = 1;
        let clefOctaveOffset: number = 0;
        const lineNode: IXmlElement = nodeList.element("line");
        if (lineNode) {
          try {
            line = parseInt(lineNode.value, 10);
          } catch (ex) {
            errorMsg = ITextTranslation.translateText(
              "ReaderErrorMessages/ClefLineError",
              "Invalid clef line. Using default."
            );
            this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
            line = 2;
            log.debug("InstrumentReader.addAbstractInstruction", errorMsg, ex);
          }

        }
        const signNode: IXmlElement = nodeList.element("sign");
        if (signNode) {
          try {
            clefEnum = ClefEnum[signNode.value];
            if (!ClefInstruction.isSupportedClef(clefEnum)) {
              errorMsg = ITextTranslation.translateText(
                "ReaderErrorMessages/ClefError",
                "Unsupported clef. Using default."
              );
              this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
              clefEnum = ClefEnum.G;
              line = 2;
            }
            if (clefEnum === ClefEnum.TAB) {
              clefOctaveOffset = -1;
            }
          } catch (e) {
            errorMsg = ITextTranslation.translateText(
              "ReaderErrorMessages/ClefError",
              "Invalid clef. Using default."
            );
            this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
            clefEnum = ClefEnum.G;
            line = 2;
            log.debug("InstrumentReader.addAbstractInstruction", errorMsg, e);
          }

        }
        const clefOctaveNode: IXmlElement = nodeList.element("clef-octave-change");
        if (clefOctaveNode) {
          try {
            clefOctaveOffset = parseInt(clefOctaveNode.value, 10);
          } catch (e) {
            errorMsg = ITextTranslation.translateText(
              "ReaderErrorMessages/ClefOctaveError",
              "Invalid clef octave. Using default."
            );
            this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
            clefOctaveOffset = 0;
          }

        }
        // The staff is the one the MusicXML says, whichever staff's clef came before. It was at most one more than the staff
        //   of the clef before it: a part whose first staff is hidden and has no <clef> (Chopin, Polonaise brillante Op. 3,
        //   piano: clefs of staves 2 and 3 only) got its clefs one staff too high. A part with one staff has all its notes on
        //   it (getNoteStaff()), also those of a <staves> that grows later, and so the clefs: the cello's for staff 2 went to
        //   the next part's first staff (Saint-Saëns, Cello Concerto No. 1 m522). The clef of a staff that a part with more
        //   doesn't have is none of theirs (Wieniawski, Violin Concerto No. 2 m242: an ossia on staves 3 and 4 of the piano).
        //   Same as osmd-dart.
        const clefStaffNumber: number = parseInt(nodeList.attribute("number")?.value, 10);
        if (clefStaffNumber >= 1 && this.instrument.Staves.length > 1) {
          if (clefStaffNumber > this.instrument.Staves.length) {
            continue;
          }
          staffNumber = clefStaffNumber;
        }

        const clefInstruction: ClefInstruction = new ClefInstruction(clefEnum, clefOctaveOffset, line);
        if (nodeList.attribute("print-object")?.value === "no") {
          clefInstruction.PrintObject = false; // positions the notes, but is drawn nowhere
        }
        this.abstractInstructions.push([staffNumber, clefInstruction, currentFraction]);
      }
    }
    for (const keyElement of attrNode.elements("key")) {
      if (this.instrument.MidiInstrumentId === MidiInstrument.Percussion) {
        continue;
      }
      const staffNumber: number = parseInt(keyElement.attribute("number")?.value, 10);
      let key: number = 0;
      const keyNode: IXmlElement = keyElement.element("fifths");
      if (keyNode) {
        try {
          key = parseInt(keyNode.value, 10);
        } catch (ex) {
          errorMsg = ITextTranslation.translateText(
            "ReaderErrorMessages/KeyError",
            "Invalid key. Set to default."
          );
          this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
          key = 0;
          log.debug("InstrumentReader.addAbstractInstruction", errorMsg, ex);
        }

      }
      let keyEnum: KeyEnum = KeyEnum.none;
      const modeNode: IXmlElement = keyElement.element("mode");
      if (modeNode) {
        try {
          keyEnum = KeyEnum[modeNode.value];
        } catch (ex) {
          errorMsg = ITextTranslation.translateText(
            "ReaderErrorMessages/KeyError",
            "Invalid key/mode. Set to default."
          );
          this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
          keyEnum = KeyEnum.major;
          log.debug("InstrumentReader.addAbstractInstruction", errorMsg, ex);
        }
      }
      for (let staffIndex: number = 0; staffIndex < this.instrument.Staves.length; staffIndex++) {
        // A numbered key applies only to its staff, an unnumbered or invalid one to all staves.
        if (staffNumber >= 1 && staffNumber <= this.instrument.Staves.length && staffNumber !== staffIndex + 1) {
          continue;
        }
        const keyInstruction: KeyInstruction = new KeyInstruction(undefined, key, keyEnum);
        if (keyElement.attribute("print-object")?.value === "no") {
          keyInstruction.PrintObject = false; // the key of the notes (their accidentals), but drawn nowhere
        }
        if (currentFraction.RealValue > 0) {
          if (!this.activeKeysHaveBeenInitialized[staffIndex]) {
            this.createDefaultKeyInstruction(staffIndex);
            this.activeKeysHaveBeenInitialized[staffIndex] = true;
          }
          const entry: SourceStaffEntry = this.currentMeasure.findOrCreateStaffEntry(
            currentFraction, this.inSourceMeasureInstrumentIndex + staffIndex, this.instrument.Staves[staffIndex]
          ).staffEntry;
          keyInstruction.Parent = entry;
          entry.Instructions.push(keyInstruction);
        } else {
          this.abstractInstructions.push([staffIndex + 1, keyInstruction, currentFraction]);
        }
      }
    }
    if (attrNode.element("time")) {
      this.HasOwnTimeSignature = true;
      const allTimeNodes: IXmlElement[] = attrNode.elements("time");
      const rhythmInstruction: RhythmInstruction = this.rhythmInstructionOf(InstrumentReader.timeNodesOfOneStaff(allTimeNodes));
      // The time signature drawn on each staff: its own <time number="N"> (Wagner, Siegmunds Liebeslied m1: 9/8 with
      // 3/4 for the right hand, 3/4 for the left hand). The measure stays as long as the one time signature above.
      // <time number="N"> elements only: a staff without one keeps its time signature, not drawn again (Vieuxtemps,
      // Op. 31 m201: C for the left hand only, the right hand stays in 12/8). A staff's own one stays on its staff
      // (RhythmInstruction.ReadForItsStaff).
      const numberedOnly: boolean = allTimeNodes.every(node => !!node.attribute("number"));
      this.pendingStaffRhythms = [];
      for (let staff: number = 1; staff <= this.instrument.Staves.length; staff++) {
        this.pendingStaffRhythms.push(this.pendingStaffRhythm(allTimeNodes, staff, numberedOnly));
      }
      this.abstractInstructions.push([1, rhythmInstruction, currentFraction]);
    }
  }

  /**
   * The time signature waiting for staff `staff` (one-based) after a `<time>` in <attributes>: its own; with
   * `<time number="N">` elements only and none for this staff, its time signature in force, not drawn again; else
   * undefined (the measure's one).
   */
  private pendingStaffRhythm(allTimeNodes: IXmlElement[], staff: number, numberedOnly: boolean): RhythmInstruction {
    const own: IXmlElement[] = InstrumentReader.staffTimeNodes(allTimeNodes, staff);
    if (own) {
      const rhythm: RhythmInstruction = this.rhythmInstructionOf(own);
      rhythm.ReadForItsStaff = numberedOnly;
      return rhythm;
    }
    if (numberedOnly && staff <= this.activeStaffRhythms.length) {
      const kept: RhythmInstruction = this.activeStaffRhythms[staff - 1].clone();
      kept.PrintObject = false;
      kept.ReadForItsStaff = true;
      return kept;
    }
    return undefined;
  }

  /**
   * The time signature of the `<time>` elements (one staff's, see [[timeNodesOfOneStaff]] and [[staffTimeNodes]]),
   * with its `<interchangeable>` time signature.
   */
  private rhythmInstructionOf(timeList: IXmlElement[]): RhythmInstruction {
    let errorMsg: string;
    const timeNode: IXmlElement = timeList[0];
    let symbolEnum: RhythmSymbolEnum = RhythmSymbolEnum.NONE;
    let timePrintObject: boolean = true;
    if (timeNode !== undefined && timeNode.hasAttributes) {
      const symbolAttribute: IXmlAttribute = timeNode.attribute("symbol");
      if (symbolAttribute) {
        if (symbolAttribute.value === "common") {
          symbolEnum = RhythmSymbolEnum.COMMON;
        } else if (symbolAttribute.value === "cut") {
          symbolEnum = RhythmSymbolEnum.CUT;
        } else if (symbolAttribute.value === "single-number") {
          symbolEnum = RhythmSymbolEnum.SINGLE_NUMBER;
        }
      }

      const printObjectAttribute: IXmlAttribute = timeNode.attribute("print-object");
      if (printObjectAttribute) {
        if (printObjectAttribute.value === "no") {
          timePrintObject = false;
        }
      }
    }

    let num: number = 0;
    let denom: number = 0;
    let numeratorGroups: number[];
    const senzaMisura: boolean = (timeNode && timeNode.element("senza-misura") !== undefined);
    const beatsList: IXmlElement[] = [];
    const typeList: IXmlElement[] = [];
    for (let idx: number = 0, len: number = timeList.length; idx < len; ++idx) {
      const xmlNode: IXmlElement = timeList[idx];
      beatsList.push(...xmlNode.elements("beats"));
      typeList.push(...xmlNode.elements("beat-type"));
    }
    if (!senzaMisura) {
      try {
        if (beatsList !== undefined && beatsList.length > 0 && typeList !== undefined && beatsList.length === typeList.length) {
          const length: number = beatsList.length;
          const fractions: Fraction[] = new Array(length);
          let maxDenom: number = 0;
          for (let i: number = 0; i < length; i++) {
            const s: string = beatsList[i].value;
            let n: number = 0;
            let d: number = 0;
            if (s.indexOf("+") !== -1) {
              const numbers: string[] = s.split("+");
              for (let idx: number = 0, len: number = numbers.length; idx < len; ++idx) {
                n += parseInt(numbers[idx], 10);
              }
              // drawn as given, e.g. 2+2+3/8 instead of 7/8. Several beats/beat-type pairs are still drawn as their sum.
              const groups: number[] = numbers.map((value: string) => parseInt(value, 10));
              if (length === 1 && groups.every((group: number) => group > 0)) {
                numeratorGroups = groups;
              }
            } else {
              n = parseInt(s, 10);
            }
            d = parseInt(typeList[i].value, 10);
            maxDenom = Math.max(maxDenom, d);
            fractions[i] = new Fraction(n, d, 0, false);
          }
          for (let i: number = 0; i < length; i++) {
            if (fractions[i].Denominator === maxDenom) {
              num += fractions[i].Numerator;
            } else {
              num += (maxDenom / fractions[i].Denominator) * fractions[i].Numerator;
            }
          }
          denom = maxDenom;
        } else {
          num = parseInt(timeNode.element("beats").value, 10);
          denom = parseInt(timeNode.element("beat-type").value, 10);
        }
      } catch (ex) {
        errorMsg = ITextTranslation.translateText("ReaderErrorMessages/RhythmError", "Invalid rhythm. Set to default.");
        this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
        num = 4;
        denom = 4;
        numeratorGroups = undefined;
        log.debug("InstrumentReader.addAbstractInstruction", errorMsg, ex);
      }

      const newRhythmInstruction: RhythmInstruction = new RhythmInstruction(
        new Fraction(num, denom, 0, false), symbolEnum, numeratorGroups
      );
      newRhythmInstruction.PrintObject = timePrintObject;
      newRhythmInstruction.Interchangeable = InstrumentReader.readInterchangeable(timeList);
      newRhythmInstruction.InterchangeableRelation = newRhythmInstruction.Interchangeable ?
        InstrumentReader.readInterchangeableRelation(timeList) : undefined;
      return newRhythmInstruction;
    } else {
      // senza-misura: no time signature is drawn, the beats stay 4/4
      const senzaMisuraRhythm: RhythmInstruction = new RhythmInstruction(new Fraction(4, 4, 0, false), RhythmSymbolEnum.NONE);
      senzaMisuraRhythm.PrintObject = false;
      return senzaMisuraRhythm;
    }
  }

  /**
   * How many VoiceEntries the staff (1-based, of this instrument) already has at the timestamp of the current measure:
   * the grace notes read before a direction at their timestamp (an octave shift starting after them).
   */
  /** Whether the current measure already has a staff entry in the given staff (1-based) of the instrument. */
  private hasStaffEntryInMeasure(staffNumber: number): boolean {
    const staffIndex: number = this.inSourceMeasureInstrumentIndex + staffNumber - 1;
    return this.currentMeasure?.VerticalSourceStaffEntryContainers.some(container => container.StaffEntries[staffIndex]) ?? false;
  }

  /** The number of grace notes (chords as one) right before the direction, and whether the next note is one, too. Same as osmd-dart. */
  private static graceNotesAround(nodes: IXmlElement[], direction: IXmlElement): [number, boolean] {
    const index: number = nodes.indexOf(direction);
    const isGrace: (node: IXmlElement) => boolean = node => node?.name === "note" && !!node.element("grace");
    const moves: (node: IXmlElement) => boolean = node => ["note", "backup", "forward"].includes(node.name);
    let before: number = 0;
    for (let i: number = index - 1; i >= 0 && (isGrace(nodes[i]) || !moves(nodes[i])); i--) {
      if (isGrace(nodes[i]) && !nodes[i].element("chord")) {
        before++;
      }
    }
    return [before, isGrace(nodes.slice(index + 1).find(moves))];
  }

  /** The direction's `<offset>` in divisions, 0 without one. */
  private static readOffsetDivisions(directionNode: IXmlElement): number {
    const value: number = Number(directionNode.element("offset")?.value?.trim());
    return Number.isFinite(value) ? Math.round(value) : 0;
  }

  private voiceEntryCountAt(staffNumber: number, timestamp: Fraction): number {
    if (!this.currentMeasure) {
      return 0;
    }
    const staffIndex: number = this.inSourceMeasureInstrumentIndex + staffNumber - 1;
    for (const container of this.currentMeasure.VerticalSourceStaffEntryContainers) {
      if (container.Timestamp.Equals(timestamp)) {
        return container.StaffEntries[staffIndex]?.VoiceEntries.length ?? 0;
      }
    }
    return 0;
  }

  /**
   * The `<time>` elements that make up the measure's one time signature.
   * Several `<beats>`/`<beat-type>` pairs inside one `<time>` are a composite signature (2/4+3/8) and are added up.
   * `<time number="N">` elements are the same signature written once per staff (a piano part writes 3/4 for staff 1
   * and staff 2): adding them up made 3/4 + 3/4 = 6/4. The reader keeps one time signature per measure, so it takes
   * the elements without a `number` (they apply to every staff), otherwise those of the lowest staff number.
   * Each staff draws its own signature (see [[staffTimeNodes]]); the measure's length follows this one.
   */
  public static timeNodesOfOneStaff(timeNodes: IXmlElement[]): IXmlElement[] {
    const staffNumberOf: (node: IXmlElement) => number = (node: IXmlElement): number => {
      const value: string = node.attribute("number")?.value;
      if (value === undefined) {
        return undefined;
      }
      const parsed: number = parseInt(value, 10);
      return isNaN(parsed) ? undefined : parsed;
    };
    const unnumbered: IXmlElement[] = timeNodes.filter(node => staffNumberOf(node) === undefined);
    if (unnumbered.length === timeNodes.length) {
      return timeNodes;
    }
    if (unnumbered.length > 0) {
      return unnumbered;
    }
    const lowest: number = Math.min(...timeNodes.map(node => staffNumberOf(node)));
    return timeNodes.filter(node => staffNumberOf(node) === lowest);
  }

  /**
   * Whether the part is an ossia by its name ("Ossia", "ossia 1", ...: MuseScore has no ossia staff type, wave 2 0631
   * Tannhäuser). Notes of an ossia, also of a staff with <staff-type>ossia</staff-type> (Saint-Saëns, Violin Concerto No. 3;
   * Wagner, Siegmunds Liebeslied), are alternatives to other staves and are not played with them (Note.IsPlaybackCueNote).
   * Same as osmd-dart.
   */
  private isOssiaPart(): boolean {
    return /^ossia\b/i.test(this.instrument.Name?.trim() ?? "");
  }

  /** Whether the staff (index in the music sheet) has a note drawn in the measure (not a rest, not print-object="no"). */
  private static staffHasDrawnNotes(measure: SourceMeasure, staffIndex: number): boolean {
    for (const container of measure.VerticalSourceStaffEntryContainers) {
      const staffEntry: SourceStaffEntry = container.StaffEntries[staffIndex];
      if (staffEntry?.VoiceEntries.some(voiceEntry => voiceEntry.Notes.some(note => !note.isRest() && note.PrintObject))) {
        return true;
      }
    }
    return false;
  }

  /**
   * The `<time>` elements drawn on staff `staff` (one-based): those without a `number` (every staff), otherwise those
   * of the staff's number; undefined if the staff has none of its own (it draws the measure's time signature).
   */
  public static staffTimeNodes(timeNodes: IXmlElement[], staff: number): IXmlElement[] {
    const staffNumberOf: (node: IXmlElement) => number = (node: IXmlElement): number => {
      const value: string = node.attribute("number")?.value;
      if (value === undefined) {
        return undefined;
      }
      const parsed: number = parseInt(value, 10);
      return isNaN(parsed) ? undefined : parsed;
    };
    const unnumbered: IXmlElement[] = timeNodes.filter(node => staffNumberOf(node) === undefined);
    if (unnumbered.length > 0) {
      return unnumbered;
    }
    const own: IXmlElement[] = timeNodes.filter(node => staffNumberOf(node) === staff);
    return own.length > 0 ? own : undefined;
  }

  /** The `<time-relation>` of the first `<interchangeable>` of the elements, see [[RhythmInstruction.InterchangeableRelation]]. */
  public static readInterchangeableRelation(timeNodes: IXmlElement[]): string {
    for (const timeNode of timeNodes) {
      const interchangeable: IXmlElement = timeNode.element("interchangeable");
      if (interchangeable) {
        const relation: string = interchangeable.element("time-relation")?.value?.trim();
        return relation ? relation : undefined;
      }
    }
    return undefined;
  }

  /** The `<interchangeable>` time signature of the elements (the first beats/beat-type pair), see
   * [[RhythmInstruction.Interchangeable]]. */
  public static readInterchangeable(timeNodes: IXmlElement[]): Fraction {
    for (const timeNode of timeNodes) {
      const interchangeable: IXmlElement = timeNode.element("interchangeable");
      if (!interchangeable) {
        continue;
      }
      const beats: number = parseInt((interchangeable.element("beats")?.value ?? "").trim(), 10);
      const beatType: number = parseInt((interchangeable.element("beat-type")?.value ?? "").trim(), 10);
      if (beats > 0 && beatType > 0) {
        return new Fraction(beats, beatType, 0, false);
      }
    }
    return undefined;
  }

  /**
   * Save the current AbstractInstructions to the corresponding [[StaffEntry]]s.
   * @param numberOfStaves
   * @param beginOfMeasure
   */
  private saveAbstractInstructionList(numberOfStaves: number, beginOfMeasure: boolean): void {
    // Key declarations use their MusicXML source order. The reverse pass below is retained for clef and rhythm removal.
    for (let i: number = 0; i < this.abstractInstructions.length;) {
      const instruction: [number, AbstractNotationInstruction, Fraction] = this.abstractInstructions[i];
      if (!(instruction[1] instanceof KeyInstruction)) {
        i++;
        continue;
      }
      const staffIndex: number = instruction[0] - 1;
      const keyInstruction: KeyInstruction = <KeyInstruction>instruction[1];
      if (!this.activeKeys[staffIndex] || this.activeKeys[staffIndex].Key !== keyInstruction.Key ||
          this.activeKeys[staffIndex].PrintObject !== keyInstruction.PrintObject) {
        this.activeKeys[staffIndex] = keyInstruction;
        let sourceMeasure: SourceMeasure = this.currentMeasure;
        if (!this.activeKeysHaveBeenInitialized[staffIndex]) {
          this.activeKeysHaveBeenInitialized[staffIndex] = true;
          if (this.currentXmlMeasureIndex > 0) {
            sourceMeasure = this.musicSheet.SourceMeasures[0];
          }
        }
        if (sourceMeasure) {
          this.storeInitialKeyInstruction(sourceMeasure, staffIndex, keyInstruction);
        }
      }
      this.abstractInstructions.splice(i, 1);
    }
    for (let i: number = this.abstractInstructions.length - 1; i >= 0; i--) {
      const instruction: [number, AbstractNotationInstruction, Fraction] = this.abstractInstructions[i];
      const key: number = instruction[0]; // staffNumber
      const value: AbstractNotationInstruction = instruction[1];
      const instructionTimestamp: Fraction = instruction[2];
      if (value instanceof ClefInstruction) {
        const clefInstruction: ClefInstruction = <ClefInstruction>value;
        if (this.currentXmlMeasureIndex === 0 || (key <= this.activeClefs.length && clefInstruction !== this.activeClefs[key - 1])) {
          // A second clef at the start of the first measure (in another <attributes>, before the first note) follows the opening
          //   clef, key and time signature, as printed: an in-staff clef before the note at its time (Elgar, Romance Op. 62,
          //   bassoon m1: F clef, key, time, then the G clef of the piano's cue). It went to the end of the measure, whose
          //   notes were read in the opening clef. The same clef again changes nothing. As osmd_dart.
          const openingClef: ClefInstruction = !beginOfMeasure || this.currentXmlMeasureIndex > 0 ? undefined :
            this.currentMeasure?.FirstInstructionsStaffEntries[this.inSourceMeasureInstrumentIndex + key - 1]
              ?.Instructions.find(instr => instr instanceof ClefInstruction) as ClefInstruction;
          if (openingClef && openingClef.ClefType === clefInstruction.ClefType && openingClef.Line === clefInstruction.Line &&
            openingClef.OctaveOffset === clefInstruction.OctaveOffset && openingClef.PrintObject === clefInstruction.PrintObject) {
            this.abstractInstructions.splice(i, 1);
            continue;
          }
          // A clef read after the grace notes of the staff entry it is at (and before its main note) follows them: an in-staff
          //   clef between the grace notes and the main note, also at the measure's start (Schumann, Myrthen 24 m17). It was
          //   taken as the clef of the measure's start (drawn at the end of the previous measure, the grace notes in it).
          const afterGraceNotes: boolean = this.currentStaffEntry !== undefined && this.currentStaffEntry.hasNotes() &&
            this.currentStaffEntry.VoiceEntries.every(voiceEntry =>
              voiceEntry.Notes.length === 0 || voiceEntry.IsGrace && !voiceEntry.GraceAfterMainNote);
          // The staff entry at the clef's time may already hold a note of another voice (a voice crossing to this staff:
          //   Enesco, Concertstück piano m53, the G clef inside a cross-staff septuplet). The clef is at that time all the
          //   same, before that note too, so it goes to that entry; it was left pending for ever (an entry with notes was
          //   never taken) and the staff kept the old clef.
          const atEntryTime: boolean = this.currentStaffEntry !== undefined && instructionTimestamp !== undefined &&
            Math.abs(instructionTimestamp.RealValue - this.currentStaffEntry.Timestamp.RealValue) <= 0.01;
          if ((!beginOfMeasure || afterGraceNotes || openingClef) && this.currentStaffEntry !== undefined &&
            (!this.currentStaffEntry.hasNotes() || afterGraceNotes || (!beginOfMeasure && atEntryTime)) &&
            key - 1 === this.instrument.Staves.indexOf(this.currentStaffEntry.ParentStaff)) {
            const newClefInstruction: ClefInstruction = clefInstruction;
            const staffEntry: SourceStaffEntry = this.currentStaffEntry;
            // the instructionTimestamp may differ from the current staffentry's when backup/forward tags are used in the XML.
            //   in this case, we need to skip placing it at the current entry, and save it for later.
            if (instructionTimestamp && Math.abs(instructionTimestamp.RealValue - staffEntry.Timestamp.RealValue) > 0.01) {
              continue; // this instruction should be at a different staffentry/timestamp.
            }
            newClefInstruction.AfterGraceNotes = afterGraceNotes;
            newClefInstruction.Parent = staffEntry;
            staffEntry.removeFirstInstructionOfTypeClefInstruction();
            staffEntry.Instructions.push(newClefInstruction);
            this.activeClefs[key - 1] = clefInstruction;
            this.abstractInstructions.splice(i, 1);
          } else if (beginOfMeasure) {
            if (instructionTimestamp.RealValue !== 0 || openingClef) {
              continue;
            }
            let firstStaffEntry: SourceStaffEntry;
            if (this.currentMeasure) {
              const newClefInstruction: ClefInstruction = clefInstruction;
              const sseIndex: number = this.inSourceMeasureInstrumentIndex + key - 1;
              const firstSse: SourceStaffEntry = this.currentMeasure.FirstInstructionsStaffEntries[sseIndex];
              if (this.currentXmlMeasureIndex === 0) {
                if (!firstSse) {
                  firstStaffEntry = new SourceStaffEntry(undefined, undefined);
                  this.currentMeasure.FirstInstructionsStaffEntries[sseIndex] = firstStaffEntry;
                  newClefInstruction.Parent = firstStaffEntry;
                  firstStaffEntry.Instructions.push(newClefInstruction);
                  this.activeClefsHaveBeenInitialized[key - 1] = true;
                } else if (this.currentMeasure.FirstInstructionsStaffEntries[sseIndex]
                  !==
                  undefined && !(firstSse.Instructions[0] instanceof ClefInstruction)) {
                  firstStaffEntry = firstSse;
                  newClefInstruction.Parent = firstStaffEntry;
                  firstStaffEntry.removeFirstInstructionOfTypeClefInstruction();
                  firstStaffEntry.Instructions.splice(0, 0, newClefInstruction);
                  this.activeClefsHaveBeenInitialized[key - 1] = true;
                }
              } else if (!this.activeClefsHaveBeenInitialized[key - 1]) {
                const first: SourceMeasure = this.musicSheet.SourceMeasures[0];
                if (!first.FirstInstructionsStaffEntries[sseIndex]) {
                  firstStaffEntry = new SourceStaffEntry(undefined, undefined);
                } else {
                  firstStaffEntry = first.FirstInstructionsStaffEntries[sseIndex];
                  firstStaffEntry.removeFirstInstructionOfTypeClefInstruction();
                }
                newClefInstruction.Parent = firstStaffEntry;
                firstStaffEntry.Instructions.splice(0, 0, newClefInstruction);
                this.activeClefsHaveBeenInitialized[key - 1] = true;
              } else {
                // a clef change at the start of a measure goes to the end of the previous measure, whatever the layout options:
                //   a multiple rest measure draws the ones of its measures at its end (MusicSystemBuilder.getEndInstructionsStaffEntry())
                this.storeClefAtMeasureEnd(this.previousMeasure, sseIndex, newClefInstruction);
              }
              this.activeClefs[key - 1] = clefInstruction;
              this.abstractInstructions.splice(i, 1);
            }
          }
          // else the clef stays in the list: the staff entry at its timestamp may only come later in the measure (e.g. in a
          //   voice after a <backup>), or never, and then savePendingClefInstructions() places it at the end of the measure.
        } else if (key <= this.activeClefs.length && clefInstruction === this.activeClefs[key - 1]) {
          this.abstractInstructions.splice(i, 1);
        }
      }
      if (value instanceof RhythmInstruction) {
        const rhythmInstruction: RhythmInstruction = <RhythmInstruction>value;
        const staffRhythms: RhythmInstruction[] = [];
        for (let staff: number = 0; staff < numberOfStaves; staff++) {
          const own: RhythmInstruction = this.pendingStaffRhythms[staff];
          if (own) {
            staffRhythms.push(own);
          } else {
            staffRhythms.push(rhythmInstruction);
          }
        }
        this.pendingStaffRhythms = [];
        if (!this.activeRhythm || this.activeRhythm !== rhythmInstruction) {
          this.activeRhythm = rhythmInstruction;
          this.activeStaffRhythms = staffRhythms;
          this.abstractInstructions.splice(i, 1);
          if (this.currentMeasure) {
            for (let j: number = this.inSourceMeasureInstrumentIndex; j < this.inSourceMeasureInstrumentIndex + numberOfStaves; j++) {
              const newRhythmInstruction: RhythmInstruction = staffRhythms[j - this.inSourceMeasureInstrumentIndex];
              let firstStaffEntry: SourceStaffEntry;
              if (!this.currentMeasure.FirstInstructionsStaffEntries[j]) {
                firstStaffEntry = new SourceStaffEntry(undefined, undefined);
                this.currentMeasure.FirstInstructionsStaffEntries[j] = firstStaffEntry;
              } else {
                firstStaffEntry = this.currentMeasure.FirstInstructionsStaffEntries[j];
                firstStaffEntry.removeFirstInstructionOfTypeRhythmInstruction();
              }
              newRhythmInstruction.Parent = firstStaffEntry;
              firstStaffEntry.Instructions.push(newRhythmInstruction);
            }
          }
        } else {
          this.abstractInstructions.splice(i, 1);
        }
      }
    }
  }

  /**
   * Save any ClefInstruction given - exceptionally - at the end of the currentMeasure.
   */
  /**
   * Stores the clefs read at the end of the measure (endFraction) in its end-instructions slot, when they change the clef. A
   * clef read earlier in the measure and still pending stays for savePendingClefInstructions(), which places it at its time;
   * it went to the end of the measure too, and the end clef was compared with the clef of before it (Vieuxtemps, Grand
   * Concerto Op. 31, piano m104: F4 at the last beat, G2 at the measure's end; the F4 was drawn at the end and the G2, "no
   * change" from the G2 of m103, was lost: the staff stayed in the bass clef to m116). As osmd_dart.
   */
  private saveClefInstructionAtEndOfMeasure(endFraction: Fraction): void {
    for (let i: number = this.abstractInstructions.length - 1; i >= 0; i--) {
      const key: number = this.abstractInstructions[i][0];
      const value: AbstractNotationInstruction = this.abstractInstructions[i][1];
      const timestamp: Fraction = this.abstractInstructions[i][2];
      if (value instanceof ClefInstruction && timestamp.gte(endFraction)) {
        const clefInstruction: ClefInstruction = <ClefInstruction>value;
        const activeClef: ClefInstruction = this.pendingClefBefore(i, key, timestamp) ?? this.activeClefs[key - 1];
        if (
          (!activeClef) ||
          (clefInstruction.ClefType !== activeClef.ClefType || (
            clefInstruction.ClefType === activeClef.ClefType &&
            clefInstruction.Line !== activeClef.Line
          ))) {
          this.storeClefAtMeasureEnd(this.currentMeasure, this.inSourceMeasureInstrumentIndex + key - 1, clefInstruction);
          this.activeClefs[key - 1] = clefInstruction;
          this.abstractInstructions.splice(i, 1);
        }
      }
    }
  }

  /**
   * Put a clef into the end-instructions slot of a measure (the courtesy clef before the next measure's change).
   * A visible clef replaces whatever was there (the last one wins, as before). A hidden clef
   * (`<clef print-object="no">`) must still update the active clef of the following measures, but it must not
   * remove a visible courtesy clef that is already there (Schumann Myrthen 18 m32: F at the end of the measure for
   * the repeat, hidden G at the start of m33) — it is appended after it. MusicSystemBuilder draws no hidden clef
   * and reserves no width for a slot that holds only hidden clefs.
   */
  private storeClefAtMeasureEnd(measure: SourceMeasure, sseIndex: number, clefInstruction: ClefInstruction): void {
    let lastStaffEntry: SourceStaffEntry = measure.LastInstructionsStaffEntries[sseIndex];
    const keepsVisibleClef: boolean = !clefInstruction.PrintObject && lastStaffEntry?.Instructions.some(
      (instruction: AbstractNotationInstruction) => instruction instanceof ClefInstruction && instruction.PrintObject);
    if (!keepsVisibleClef) {
      lastStaffEntry = new SourceStaffEntry(undefined, undefined);
      measure.LastInstructionsStaffEntries[sseIndex] = lastStaffEntry;
    }
    clefInstruction.Parent = lastStaffEntry;
    lastStaffEntry.Instructions.push(clefInstruction);
  }

  /**
   * Saves the clefs that saveAbstractInstructionList() left in the list, at the end of the measure, when all its staff entries
   * exist. A clef in the middle of a measure goes to the staff entry of its staff at its timestamp, but the staff may have no
   * note starting there: e.g. the next note of the clef's voice is on another staff (#1836), or the clef follows a `<backup>`
   * to a time in the middle of a note. Such a clef goes before the next note of its staff, so that it applies from there on,
   * or to the end of the measure if no note of its staff follows. These clefs were lost before, so their staff kept its clef.
   */
  private savePendingClefInstructions(): void {
    // The list is gone through from its end, so a staff's later clefs come first: a clef only becomes the active one when
    //   no later clef of its staff was placed before it (by timestamp).
    //   A clef at the end of the measure (saveClefInstructionAtEndOfMeasure()) is later than all of them.
    const latestPlaced: Map<number, Fraction> = new Map<number, Fraction>();
    const setActive: (staffNumber: number, clef: ClefInstruction, timestamp: Fraction) => void =
      (staffNumber: number, clef: ClefInstruction, timestamp: Fraction): void => {
      const latest: Fraction = latestPlaced.get(staffNumber);
      if (latest && latest.gt(timestamp)) {
        return;
      }
      const end: SourceStaffEntry = this.currentMeasure.LastInstructionsStaffEntries[this.inSourceMeasureInstrumentIndex + staffNumber - 1];
      if (end?.Instructions.some((instruction: AbstractNotationInstruction): boolean =>
        instruction instanceof ClefInstruction && instruction !== clef)) {
        return;
      }
      latestPlaced.set(staffNumber, timestamp);
      this.activeClefs[staffNumber - 1] = clef;
    };
    for (let i: number = this.abstractInstructions.length - 1; i >= 0; i--) {
      const staffNumber: number = this.abstractInstructions[i][0];
      const clefInstruction: AbstractNotationInstruction = this.abstractInstructions[i][1];
      const clefTimestamp: Fraction = this.abstractInstructions[i][2];
      if (!(clefInstruction instanceof ClefInstruction) || staffNumber > this.instrument.Staves.length) {
        continue;
      }
      this.abstractInstructions.splice(i, 1);
      const staffIndex: number = this.inSourceMeasureInstrumentIndex + staffNumber - 1;
      let nextStaffEntry: SourceStaffEntry;
      for (const container of this.currentMeasure.VerticalSourceStaffEntryContainers) { // in timestamp order
        if (container.Timestamp.gte(clefTimestamp) && container.StaffEntries[staffIndex]?.hasNotes()) {
          nextStaffEntry = container.StaffEntries[staffIndex];
          break;
        }
      }
      let staffEntry: SourceStaffEntry = nextStaffEntry ?? this.currentMeasure.LastInstructionsStaffEntries[staffIndex];
      const clefThere: ClefInstruction = staffEntry?.Instructions.find(
        (instruction: AbstractNotationInstruction): boolean => instruction instanceof ClefInstruction) as ClefInstruction;
      if (clefThere) {
        if (nextStaffEntry || clefInstruction.PrintObject || !clefThere.PrintObject) {
          continue; // a later clef change is there already
        }
        // a hidden clef (<clef print-object="no">) after a visible courtesy clef at the end of the measure: the courtesy clef
        //   stays, the hidden one only updates the active clef of the following measures (see storeClefAtMeasureEnd())
        clefInstruction.Parent = staffEntry;
        staffEntry.Instructions.push(clefInstruction);
        setActive(staffNumber, clefInstruction, clefTimestamp);
        continue;
      }
      if (!nextStaffEntry) {
        // The clef this one follows: an earlier clef of the staff still pending in this measure, else the active one. A
        //   measure ending with two clef changes after its staff's last note (Vieuxtemps, Grand Concerto Op. 31, piano m104:
        //   F4 before the last beat's notes, G2 at the measure's end) kept the active clef of before them, the G2 of m103, so
        //   the G2 counted as no change and was lost, and the staff stayed in the bass clef to m116. As osmd_dart.
        const activeClef: ClefInstruction = this.pendingClefBefore(i, staffNumber, clefTimestamp) ?? this.activeClefs[staffNumber - 1];
        if (activeClef?.ClefType === clefInstruction.ClefType && activeClef.Line === clefInstruction.Line &&
          activeClef.OctaveOffset === clefInstruction.OctaveOffset) {
          continue; // no clef change, which would be drawn at the end of the measure (see saveClefInstructionAtEndOfMeasure())
        }
        if (!staffEntry) {
          staffEntry = new SourceStaffEntry(undefined, undefined);
          this.currentMeasure.LastInstructionsStaffEntries[staffIndex] = staffEntry;
        }
      }
      clefInstruction.Parent = staffEntry;
      staffEntry.Instructions.push(clefInstruction);
      setActive(staffNumber, clefInstruction, clefTimestamp);
    }
  }

  /** The latest clef of the staff before the pending clef at the index (by timestamp, else by its place in the XML) still in
   *  abstractInstructions. */
  private pendingClefBefore(index: number, staffNumber: number, timestamp: Fraction): ClefInstruction {
    let clef: ClefInstruction;
    let clefTime: Fraction;
    for (let j: number = 0; j < index && j < this.abstractInstructions.length; j++) {
      const [staff, instruction, time] = this.abstractInstructions[j];
      if (!(instruction instanceof ClefInstruction) || staff !== staffNumber || time.gt(timestamp)) {
        continue;
      }
      if (!clefTime || !clefTime.gt(time)) {
        clef = instruction;
        clefTime = time;
      }
    }
    return clef;
  }

  /**
   * Compute a tuplet note's real (sounding) duration.
   *
   * Per the MusicXML spec a note's <duration> already reflects the tuplet ratio, so we normally take it
   * verbatim. Doing so also preserves an exporter's rounding when the divisions value can't encode the
   * exact tuplet fraction (e.g. a triplet eighth when divisions isn't divisible by 3).
   *
   * Some exporters (observed: musx2mxl 0.2.9) instead write the *un-reduced* type duration for tuplet
   * notes — a triplet eighth carries the <duration> of a full eighth — which overflows the measure and
   * makes OSMD play and space the notes as if they weren't a tuplet. We detect that (the written
   * duration equals the note's dotted type duration instead of the smaller reduced value) and apply the
   * time-modification ratio (normal-notes / actual-notes) ourselves.
   *
   * In a part with a time signature of its own (4/4 against 12/8 of the piano), every duration is scaled to
   * the other part's measure: a triplet eighth of 4/4 lasts 3/2 * 2/3 of an eighth, which also equals its type
   * duration, but is already reduced. The notes without a time-modification show that scale (see
   * writtenDurationScale()), and the ratio isn't applied again (Vieuxtemps, Élégie Op. 30 m97: the viola's
   * triplets were played in 2/3 of their time).
   * @param xmlNode
   * @returns {Fraction}
   */
  private getNoteDurationForTuplet(xmlNode: IXmlElement): Fraction {
    const durationNode: IXmlElement = xmlNode.element("duration");
    const durationValue: number = Number.parseInt(durationNode.value, 10);
    const xmlDuration: Fraction = new Fraction(durationValue, this.divisions * 4);

    const timeModNode: IXmlElement = xmlNode.element("time-modification");
    const actualNotesNode: IXmlElement = timeModNode?.element("actual-notes");
    const normalNotesNode: IXmlElement = timeModNode?.element("normal-notes");
    if (actualNotesNode && normalNotesNode) {
      const actualNotes: number = parseInt(actualNotesNode.value, 10);
      const normalNotes: number = parseInt(normalNotesNode.value, 10);
      const typeDuration: Fraction = this.getDottedNoteDurationFromTypeNode(xmlNode);
      // A correctly encoded tuplet note is shorter (or, for augmentation tuplets, longer) than its
      // written type; only an un-reduced <duration> equals the note's dotted type duration exactly.
      if (actualNotes > 0 && normalNotes > 0 && Number.isFinite(actualNotes * normalNotes) &&
          actualNotes !== normalNotes && typeDuration.RealValue > 0 &&
          Math.abs(xmlDuration.RealValue - typeDuration.RealValue) < 1e-6) {
        // In polymeter the exporter may stretch every written beat by actual/normal.
        // An ordinary note in the same voice then independently confirms the scale.
        const voice: string = xmlNode.element("voice")?.value;
        if (this.xmlMeasureList[this.currentXmlMeasureIndex]?.elements("note").some((peer: IXmlElement): boolean => {
          if (peer.element("time-modification") || peer.element("grace") || peer.element("rest") ||
              peer.element("voice")?.value !== voice || !peer.element("type")) {
            return false;
          }
          const written: number = this.getDottedNoteDurationFromTypeNode(peer).RealValue;
          const ticks: number = Number(peer.element("duration")?.value);
          return written > 0 && Math.abs(ticks * normalNotes - written * 4 * this.divisions * actualNotes) < 1e-6;
        })) {
          return xmlDuration;
        }
        let ratioNumerator: number = normalNotes;
        let ratioDenominator: number = actualNotes;
        // a dotted normal-note reference occupies 1.5x the time; keep the ratio integer (x3 / x2 per dot)
        const normalDots: number = timeModNode.elements("normal-dot").length;
        for (let i: number = 0; i < normalDots; i++) {
          ratioNumerator *= 3;
          ratioDenominator *= 2;
        }
        if (Math.abs(this.writtenDurationScale() * ratioNumerator / ratioDenominator - 1) < 1e-6) {
          return xmlDuration;
        }
        return Fraction.multiply(xmlDuration, new Fraction(ratioNumerator, ratioDenominator));
      }
    }
    return xmlDuration;
  }

  /**
   * How long the notes without a time-modification last compared to their type: 1, or e.g. 3/2 where the part's 4/4
   * measures are written as long as another part's 12/8 ones. Read from the current measure, or if it has no such note,
   * from the closest measure before it with the same time signature and divisions.
   */
  private writtenDurationScale(): number {
    for (let index: number = this.currentXmlMeasureIndex; index >= 0; index--) {
      const nodes: IXmlElement[] = this.xmlMeasureList[index].elements();
      for (const node of nodes) {
        if (node.name !== "note" || node.element("time-modification") || node.element("grace") || node.element("cue")) {
          continue;
        }
        const typeDuration: number = this.getDottedNoteDurationFromTypeNode(node).RealValue;
        const duration: number = Number.parseInt(node.element("duration")?.value, 10) / (this.divisions * 4);
        if (typeDuration > 0 && duration > 0) {
          return duration / typeDuration;
        }
      }
      if (nodes.some((node: IXmlElement) => node.name === "attributes" && (node.element("time") || node.element("divisions")))) {
        break;
      }
    }
    return 1;
  }

  /**
   * The note's duration derived from its <type>, including augmentation <dot>s (e.g. a dotted eighth
   * yields 3/16, a dotted whole note 3/2). Returns a zero Fraction when no <type> is given.
   * @param xmlNode
   * @returns {Fraction}
   */
  private getDottedNoteDurationFromTypeNode(xmlNode: IXmlElement): Fraction {
    const typeDuration: Fraction = this.getNoteDurationFromTypeNode(xmlNode);
    const dots: number = xmlNode.elements("dot").length;
    let addition: Fraction = typeDuration.clone();
    for (let i: number = 0; i < dots; i++) {
      // each dot adds half of the previous addition. Fraction.multiply() includes the whole part (WholeValue),
      //   which Numerator leaves out (a whole note is 1 + 0/1).
      addition = Fraction.multiply(addition, new Fraction(1, 2));
      typeDuration.Add(addition);
    }
    return typeDuration;
  }

  /**
   * Whether the <duration> of a rest longer than the time signature is meant: it is not the length of its written
   * <type>. An accompaniment waits through a cadenza with a fermata on a half rest whose duration is the whole cadenza
   * (Arends, Viola Concertino m108: 31 quarters in 3/4). Cut to the time signature, the measure lasted 3 quarters in
   * the piano part and everything after it came too early. An exporter's whole rest of 4 quarters in a shorter measure
   * has the length of its type and is still cut.
   */
  private restHasLengthOfItsOwn(xmlNode: IXmlElement, duration: Fraction): boolean {
    const written: number = this.getDottedNoteDurationFromTypeNode(xmlNode).RealValue;
    return written > 0 && Math.abs(written - duration.RealValue) > 1e-6;
  }

  private readExpressionStaffNumber(xmlNode: IXmlElement): number {
   let directionStaffNumber: number = 1;
   if (xmlNode.element("staff")) {
     const staffNode: IXmlElement = xmlNode.element("staff");
     if (staffNode) {
       try {
         directionStaffNumber = parseInt(staffNode.value, 10);
       } catch (ex) {
         const errorMsg: string = ITextTranslation.translateText(
           "ReaderErrorMessages/ExpressionStaffError", "Invalid Expression staff number. Set to default."
         );
         this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
         directionStaffNumber = 1;
         log.debug("InstrumentReader.readExpressionStaffNumber", errorMsg, ex);
       }

     }
   }
   return directionStaffNumber;
  }

  /**
   * Calculate the divisions value from the type and duration of the first MeasureNote that makes sense
   * (meaning itself hasn't any errors and it doesn't belong to a [[Tuplet]]).
   *
   * If all the MeasureNotes belong to a [[Tuplet]], then we read the next XmlMeasure (and so on...).
   * If we have reached the end of the [[Instrument]] and still the divisions aren't set, we throw an exception
   * @returns {number}
   */
  private readDivisionsFromNotes(): number {
    let divisionsFromNote: number = 0;
    let xmlMeasureIndex: number = this.currentXmlMeasureIndex;
    let read: boolean = false;
    while (!read) {
      const xmlMeasureListArr: IXmlElement[] = this.xmlMeasureList[xmlMeasureIndex].elements();
      for (let idx: number = 0, len: number = xmlMeasureListArr.length; idx < len; ++idx) {
        const xmlNode: IXmlElement = xmlMeasureListArr[idx];
        if (xmlNode.name === "note" && !xmlNode.element("time-modification")) {
          const durationNode: IXmlElement = xmlNode.element("duration");
          const typeNode: IXmlElement = xmlNode.element("type");
          if (durationNode !== undefined && typeNode) {
            const type: string = typeNode.value;
            let noteDuration: number = 0;
            try {
              noteDuration = parseInt(durationNode.value, 10);
            } catch (ex) {
              log.debug("InstrumentReader.readDivisionsFromNotes", ex);
              continue;
            }

            switch (type) {
              case "1024th":
                divisionsFromNote = (noteDuration / 4) * 1024;
                break;
              case "512th":
                divisionsFromNote = (noteDuration / 4) * 512;
                break;
              case "256th":
                divisionsFromNote = (noteDuration / 4) * 256;
                break;
              case "128th":
                divisionsFromNote = (noteDuration / 4) * 128;
                break;
              case "64th":
                divisionsFromNote = (noteDuration / 4) * 64;
                break;
              case "32nd":
                divisionsFromNote = (noteDuration / 4) * 32;
                break;
              case "16th":
                divisionsFromNote = (noteDuration / 4) * 16;
                break;
              case "eighth":
                divisionsFromNote = (noteDuration / 4) * 8;
                break;
              case "quarter":
                divisionsFromNote = (noteDuration / 4) * 4;
                break;
              case "half":
                divisionsFromNote = (noteDuration / 4) * 2;
                break;
              case "whole":
                divisionsFromNote = (noteDuration / 4);
                break;
              case "breve":
                divisionsFromNote = (noteDuration / 4) / 2;
                break;
              case "long":
                divisionsFromNote = (noteDuration / 4) / 4;
                break;
              case "maxima":
                divisionsFromNote = (noteDuration / 4) / 8;
                break;
              default:
                break;
            }
          }
        }
        if (divisionsFromNote > 0) {
          read = true;
          break;
        }
      }
      if (!read) { // (not `divisionsFromNote === 0`: it is NaN for a duration that isn't a number, which never ended this loop)
        xmlMeasureIndex++;
        if (xmlMeasureIndex === this.xmlMeasureList.length) {
          const errorMsg: string = ITextTranslation.translateText("ReaderErrorMEssages/DivisionsError", "Invalid divisions value at Instrument: ");
          throw new MusicSheetReadingException(errorMsg + this.instrument.Name);
        }
      }
    }
    return divisionsFromNote;
  }

  private getCueNoteAndNoteTypeXml(xmlNode: IXmlElement): [boolean, NoteType] {
    const cueNode: IXmlElement = xmlNode.element("cue");
    let isCueNote: boolean = false;
    if (cueNode) {
      isCueNote = true;
    }

    const typeNode: IXmlElement = xmlNode.element("type");
    let noteTypeXml: NoteType = NoteType.UNDEFINED;
    if (typeNode) {
      const sizeAttr: Attr = typeNode.attribute("size");
      if (sizeAttr?.value === "cue") {
        isCueNote = true;
      }
      noteTypeXml = NoteTypeHandler.StringToNoteType(typeNode.value);
    }
    return [isCueNote, noteTypeXml];
  }

  private getStemDirectionType(stemNode: IXmlElement): StemDirectionType {
    switch (stemNode.value) {
      case "down":
        return StemDirectionType.Down;
      case "up":
        return StemDirectionType.Up;
      case "double":
        return StemDirectionType.Double;
      case "none":
        return StemDirectionType.None;
      default:
        return StemDirectionType.Undefined;
    }
  }

  private getNoteHeadColorXml(xmlNode: IXmlElement): string | null {
    const noteheadNode: IXmlElement = xmlNode.element("notehead");
    if (noteheadNode) {
      const colorAttr: Attr = noteheadNode.attribute("color");
      if (colorAttr) {
        return this.parseXmlColor(colorAttr.value);
      }
    }
    return null;
  }

  private getNoteColorXml(xmlNode: IXmlElement): string | null {
    const noteColorAttr: Attr = xmlNode.attribute("color");
    if (noteColorAttr) { // can be undefined
      return this.parseXmlColor(noteColorAttr.value);
    }
    return null;
  }

  /**
   * The number of strokes that a `<tremolo>` gives, NaN if it isn't a number. More than EngravingRules.MaxTremoloStrokes are reduced to
   * that, with a warning: every stroke is drawn, so 3000000 strokes used up all memory.
   */
  private readTremoloStrokes(tremoloNode: IXmlElement): number {
    const tremoloStrokes: number = parseInt(tremoloNode.value, 10);
    if (tremoloStrokes > this.musicSheet.Rules.MaxTremoloStrokes) {
      this.reportIgnoredValue(`a <tremolo> of ${this.shortValue(tremoloNode)} strokes was reduced to ` +
        `${this.musicSheet.Rules.MaxTremoloStrokes} strokes, the most that is read`);
      return this.musicSheet.Rules.MaxTremoloStrokes;
    }
    return tremoloStrokes;
  }

  private getTremoloInfo(ornamentsNode: IXmlElement): TremoloInfo {
    let tremoloStrokes: number;
    let tremoloUnmeasured: boolean;
    let tremoloBetweenNotesStart: boolean;
    let tremoloBetweenNotesStop: boolean;
    const tremoloNode: IXmlElement = ornamentsNode.element("tremolo");
    if (tremoloNode) {
      let tremoloType: string = tremoloNode.attribute("type")?.value;
      if (!tremoloType) {
        tremoloType = "single"; // the type attribute is optional in MusicXML and defaults to "single"
      }
      if (tremoloType === "single") {
        const tremoloStrokesGiven: number = this.readTremoloStrokes(tremoloNode);
        if (tremoloStrokesGiven > 0) {
          tremoloStrokes = tremoloStrokesGiven;
        }
      } else {
        tremoloStrokes = 0;
      }
      if (tremoloType === "unmeasured") {
        tremoloUnmeasured = true;
      } else if (tremoloType === "start" || tremoloType === "stop") {
        // tremolo between (two) notes. The notes are linked in VoiceGenerator.handleTremoloBetweenNotes(),
        //   the strokes between the notes are drawn in VexFlowMusicSheetDrawer.drawTremolosBetweenNotes().
        tremoloBetweenNotesStart = tremoloType === "start";
        tremoloBetweenNotesStop = tremoloType === "stop";
        const tremoloStrokesGiven: number = this.readTremoloStrokes(tremoloNode);
        if (tremoloStrokesGiven > 0) {
          tremoloStrokes = tremoloStrokesGiven;
        }
      }
    }
    return {
      tremoloStrokes: tremoloStrokes,
      tremoloUnmeasured: tremoloUnmeasured,
      tremoloBetweenNotesStart: tremoloBetweenNotesStart,
      tremoloBetweenNotesStop: tremoloBetweenNotesStop
    };
  }

  /** Reads the note's `<wavy-line>`s.
   *  @returns the wavy lines that the note stops
   */
  private getWavyLines(ornamentsNode: IXmlElement, xmlNode: IXmlElement, currentFraction: Fraction, previousFraction: Fraction): WavyLine[] {
    const stoppedWavyLines: WavyLine[] = [];
    const wavyLineNodes: IXmlElement[] = ornamentsNode.elements("wavy-line");
    if (!wavyLineNodes) {
      return stoppedWavyLines;
    }
    /* As mentioned elsewhere, the wavy-line is technically an ornament element, but is specified and behaves
        very much like a continuous expression, so makes more sense to interpret as an expression in our model.
    */
    for (const wavyLineNode of wavyLineNodes) {
      const expressionReader: ExpressionReader = this.expressionReaders[this.readExpressionStaffNumber(xmlNode) - 1];
      if (expressionReader) {
        //Read placement from the wavy line node
        expressionReader.readExpressionParameters(
          wavyLineNode, this.instrument, this.divisions, currentFraction, previousFraction, this.currentMeasure.MeasureNumber, false
        );
        const stoppedWavyLine: WavyLine = expressionReader.addWavyLine(
          wavyLineNode, this.currentMeasure, currentFraction, previousFraction, parseInt(xmlNode.element("voice")?.value ?? "1", 10)
        );
        if (stoppedWavyLine) {
          stoppedWavyLines.push(stoppedWavyLine);
        }
      }
    }
    return stoppedWavyLines;
  }

  private getNoteStaff(xmlNode: IXmlElement): number {
    let noteStaff: number = 1;
    if (this.instrument.Staves.length > 1) {
      if (xmlNode.element("staff")) {
        noteStaff = parseInt(xmlNode.element("staff").value, 10);
        if (isNaN(noteStaff)) {
          log.debug("InstrumentReader.readNextXmlMeasure.get staff number");
          noteStaff = 1;
        }
      }
    }
    return noteStaff;
  }
}
