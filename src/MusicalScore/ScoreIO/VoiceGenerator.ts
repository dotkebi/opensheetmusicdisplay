import { LinkedVoice } from "../VoiceData/LinkedVoice";
import { Voice } from "../VoiceData/Voice";
import { MusicSheet } from "../MusicSheet";
import { ArticulationEnum, VoiceEntry, StemDirectionType } from "../VoiceData/VoiceEntry";
import { Note, TremoloBetweenNotes, TremoloInfo } from "../VoiceData/Note";
import { SourceMeasure } from "../VoiceData/SourceMeasure";
import { SourceStaffEntry } from "../VoiceData/SourceStaffEntry";
import { Beam } from "../VoiceData/Beam";
import { Tie } from "../VoiceData/Tie";
import { TieTypes } from "../../Common/Enums/";
import { Tuplet } from "../VoiceData/Tuplet";
import { Fraction } from "../../Common/DataObjects/Fraction";
import { IXmlElement } from "../../Common/FileIO/Xml";
import { ITextTranslation } from "../Interfaces/ITextTranslation";
import { LyricsReader } from "../ScoreIO/MusicSymbolModules/LyricsReader";
import { MusicSheetReadingException } from "../Exceptions";
import { AccidentalEnum } from "../../Common/DataObjects/Pitch";
import { NoteEnum } from "../../Common/DataObjects/Pitch";
import { Staff } from "../VoiceData/Staff";
import { StaffEntryLink } from "../VoiceData/StaffEntryLink";
import { VerticalSourceStaffEntryContainer } from "../VoiceData/VerticalSourceStaffEntryContainer";
import { log } from "../../Common/Logging";
import { Pitch } from "../../Common/DataObjects/Pitch";
import { IXmlAttribute } from "../../Common/FileIO/Xml";
import { CollectionUtil } from "../../Util/CollectionUtil";
import { ArticulationReader } from "./MusicSymbolModules/ArticulationReader";
import { Articulation } from "../VoiceData/Articulation";
import { SlurReader } from "./MusicSymbolModules/SlurReader";
import { LaterEndingCurves } from "./MusicSymbolModules/LaterEndingCurves";
import { VoiceLeadingGuideReader } from "./MusicSymbolModules/VoiceLeadingGuideReader";
import { Notehead } from "../VoiceData/Notehead";
import { Arpeggio, ArpeggioType } from "../VoiceData/Arpeggio";
import { NoteType, NoteTypeHandler } from "../VoiceData/NoteType";
import { TabNote, TabBendSegment } from "../VoiceData/TabNote";
import { PlacementEnum } from "../VoiceData/Expressions/AbstractExpression";
import { ReaderPluginManager } from "./ReaderPluginManager";
import { CurveLineType } from "../VoiceData/CurveLineType";
import { Instrument } from "../Instrument";
import { CrossMeasureBeam } from "../VoiceData/CrossMeasureBeam";

/** An open tie found by VoiceGenerator.findOpenTie(): the dictionary it is in (this or another staff's), its key there, and the tie. */
export interface OpenTie {
  dict: { [_: number]: Tie };
  key: number;
  tie: Tie;
}

export class VoiceGenerator {
  constructor(pluginManager: ReaderPluginManager, staff: Staff, voiceId: number, slurReader: SlurReader, mainVoice: Voice = undefined) {
    this.staff = staff;
    this.instrument = staff.ParentInstrument;
    this.musicSheet = this.instrument.GetMusicSheet;
    this.slurReader = slurReader;
    this.pluginManager = pluginManager;
    if (mainVoice) {
      this.voice = new LinkedVoice(this.instrument, voiceId, mainVoice);
    } else {
      this.voice = new Voice(this.instrument, voiceId);
    }
    this.instrument.Voices.push(this.voice); // apparently necessary for cursor.next(), for "cursor with hidden instrument" test
    this.staff.Voices.push(this.voice);
    this.lyricsReader = new LyricsReader(this.musicSheet);
    this.articulationReader = new ArticulationReader(this.musicSheet.Rules);
  }

  public pluginManager: ReaderPluginManager; // currently only used in audio player
  private slurReader: SlurReader;
  /** Shared by all voices of the instrument, set by InstrumentReader. */
  public voiceLeadingGuideReader: VoiceLeadingGuideReader;
  /** The tie stops of the measure being read that wait for another voice's tie, shared by all voices of the
   *  instrument, set by InstrumentReader. */
  public pendingTieStops: PendingTieStops;
  private lyricsReader: LyricsReader;
  private articulationReader: ArticulationReader;
  private musicSheet: MusicSheet;
  private voice: Voice;
  private currentVoiceEntry: VoiceEntry;
  private currentNote: Note;
  private currentMeasure: SourceMeasure;
  private currentStaffEntry: SourceStaffEntry;
  private staff: Staff;
  private instrument: Instrument;
  // private lastBeamTag: string = "";
  private openBeams: Beam[] = []; // works like a stack, with push and pop
  /** Beams read from a continue or end before their begin in the document: the notes of a voice written staff by
   *  staff put its later notes on the other staff first (81sabo generator, Glière Op.91 I Piano m158·m162: voice 6's
   *  last three eighths on staff 2 before its staff-3 eighths), and OSMD dropped them ("invalid beamnumber": flags
   *  instead of the beam). createBeam() opens such a beam without a begin; handleOpenBeam() merges it into the beam
   *  it follows in time. Cleared at the end of the measure. Same as osmd-dart (VoiceGenerator._orphanBeams). */
  private orphanBeams: Beam[] = [];
  /** Whether the voice's last measure ended with a begun beam still open: a beam crossing the barline (Saint-Saëns, Bassoon
   *  Sonata Op. 168 II m46-47: sixteenths beamed from m46 into m47). Set by checkForOpenBeam(). */
  private beamOpenAtMeasureEnd: boolean = false;
  /** Whether a beamed note of this measure was read yet. */
  private beamNoteReadInMeasure: boolean = false;
  /** The beam without a begin that the measure starts with after a beam left open at the end of the measure before
   *  (beamOpenAtMeasureEnd): the crossing beam's part in this measure. It stays a beam of this measure, as a beam is drawn
   *  per measure (split at the barline), instead of being dropped with the other orphans: its notes had flags. As osmd_dart. */
  private barlineContinuation: Beam;
  /** The eighth read last in this measure if it begins a beam (alone in it so far), and the one the measure before ended with:
   *  its beam goes on over the barline (see readCrossMeasureBeam()). */
  private eighthBeginningBeam: Note;
  private eighthBeamedOverBarline: Note;
  private beamNumberOffset: number = 0;
  private get openTieDict(): { [_: number]: Tie } { return this.staff.openTieDict; }
  private currentOctaveShift: number = 0;
  private tupletDict: { [_: number]: Tuplet } = {};
  private openTupletNumber: number = 0;
  /** The last tremolo between (two) notes started in this voice, awaiting its stop note. */
  private openTremoloBetweenNotes: TremoloBetweenNotes;
  /** The beam of the chord whose part on another staff continueChordInStaffEntry() just created: the part's first note joins it. */
  private chordPartBeam: Beam;
  /** The tuplet of the chord whose part on another staff continueChordInStaffEntry() created, if its first note is in one: the
   *  part's notes join it, also after the first note stopped it (see handleTimeModificationNode()). */
  private chordPartTuplet: Tuplet;

  public get GetVoice(): Voice {
    return this.voice;
  }

  public get OctaveShift(): number {
    return this.currentOctaveShift;
  }

  public set OctaveShift(value: number) {
    this.currentOctaveShift = value;
  }

  /**
   * Create new [[VoiceEntry]], add it to given [[SourceStaffEntry]] and if given so, to [[Voice]].
   * @param musicTimestamp
   * @param parentStaffEntry
   * @param addToVoice
   * @param isGrace States whether the new VoiceEntry (only) has grace notes
   */
  public createVoiceEntry(musicTimestamp: Fraction, parentStaffEntry: SourceStaffEntry, addToVoice: boolean,
                          isGrace: boolean = false, graceNoteSlash: boolean = false, graceSlur: boolean = false): void {
    this.chordPartBeam = undefined;
    this.chordPartTuplet = undefined;
    this.currentVoiceEntry = new VoiceEntry(musicTimestamp.clone(), this.voice, parentStaffEntry, isGrace, graceNoteSlash, graceSlur);
    if (addToVoice) {
      this.voice.VoiceEntries.push(this.currentVoiceEntry);
    }
  }

  /**
   * Continues the current chord with a note on another staff than the chord's previous note (<chord/> with another
   * <staff>), e.g. a piano chord split between the staves of the two hands: makes the chord's voice entry in the staff
   * entry of that staff the current one, creating it if needed. So each staff draws its part of the chord
   * (VoiceEntry.ChordPartOf; one stem goes through the parts, CrossStaffChord), and a new part's first note joins the chord's
   * beam, its notes the chord's tuplet. Does nothing for a note on the staff of the chord's previous note.
   * @param staffEntry The staff entry of the note's staff at the chord's timestamp.
   */
  public continueChordInStaffEntry(staffEntry: SourceStaffEntry): void {
    const chordVoiceEntry: VoiceEntry = this.currentVoiceEntry;
    // A chord member may switch XML voices. An older entry of that voice (even at
    // the same beat of another measure) cannot own this note or its tie stop.
    if (chordVoiceEntry && staffEntry.Timestamp &&
        chordVoiceEntry.ParentSourceStaffEntry.VerticalContainerParent !== staffEntry.VerticalContainerParent) {
      this.createVoiceEntry(staffEntry.Timestamp, staffEntry, true);
      return;
    }
    if (!chordVoiceEntry || chordVoiceEntry.ParentSourceStaffEntry === staffEntry ||
        chordVoiceEntry.Timestamp.RealValue !== staffEntry.Timestamp?.RealValue) {
      return;
    }
    const part: VoiceEntry = staffEntry.VoiceEntries.find((voiceEntry: VoiceEntry) => voiceEntry.ParentVoice === this.voice && !voiceEntry.IsGrace);
    if (part) {
      this.currentVoiceEntry = part;
      return;
    }
    this.createVoiceEntry(chordVoiceEntry.Timestamp, staffEntry, true);
    this.currentVoiceEntry.ChordPartOf = chordVoiceEntry.ChordPartOf ?? chordVoiceEntry;
    this.chordPartBeam = chordVoiceEntry.Notes[0]?.NoteBeam;
    this.chordPartTuplet = chordVoiceEntry.Notes[0]?.NoteTuplet;
  }

  /**
   * Create [[Note]]s and handle Lyrics, Articulations, Beams, Ties, Slurs, Tuplets.
   * @param noteNode
   * @param noteDuration
   * @param divisions
   * @param restNote
   * @param parentStaffEntry
   * @param parentMeasure
   * @param measureStartAbsoluteTimestamp
   * @param maxTieNoteFraction
   * @param chord
   * @param octavePlusOne Software like Guitar Pro gives one octave too low, so we need to add one
   * @param printObject whether the note should be rendered (true) or invisible (false)
   * @returns {Note}
   */
  public read(noteNode: IXmlElement, noteDuration: Fraction, typeDuration: Fraction, noteTypeXml: NoteType, normalNotes: number, restNote: boolean,
              parentStaffEntry: SourceStaffEntry, parentMeasure: SourceMeasure,
              measureStartAbsoluteTimestamp: Fraction, maxTieNoteFraction: Fraction, chord: boolean, octavePlusOne: boolean,
              printObject: boolean, isCueNote: boolean, isGraceNote: boolean, stemDirectionXml: StemDirectionType, tremoloInfo: TremoloInfo,
              stemColorXml: string, noteheadColorXml: string,
              dotsXml: number): Note {
    this.currentStaffEntry = parentStaffEntry;
    this.currentMeasure = parentMeasure;
    //log.debug("read called:", restNote);

    try {
      this.currentNote = restNote
        ? this.addRestNote(noteNode.element("rest"), noteDuration, noteTypeXml, typeDuration, normalNotes, printObject, isCueNote, noteheadColorXml)
        : this.addSingleNote(noteNode, noteDuration, noteTypeXml, typeDuration, normalNotes, chord, octavePlusOne,
                             printObject, isCueNote, isGraceNote, stemDirectionXml, tremoloInfo, stemColorXml, noteheadColorXml);
      this.currentNote.DotsXml = dotsXml;
      const steal: number = Number(noteNode.element("grace")?.attribute("steal-time-previous")?.value);
      if (steal > 0 && steal < 100) {
        this.currentVoiceEntry.stealPreviousPercent = steal;
      }
      // read lyrics
      const lyricElements: IXmlElement[] = noteNode.elements("lyric");
      if (this.lyricsReader !== undefined && lyricElements.length > 0) {
        this.lyricsReader.addLyricEntry(lyricElements, this.currentVoiceEntry);
        this.voice.Parent.HasLyrics = true;
      }
      let hasTupletCommand: boolean = false;
      // A note can have several <notations>, all are read: only the first was, so a hidden staccato written before the
      //   visible tremolo was drawn and the rest of the note's notations lost (Weber, Bassoon Concerto Op. 75 I horn m222).
      //   A <notations print-object="no"> is not drawn: its articulations are kept for playback only
      //   (Articulation.printObject), its ties as they are, the rest is ignored (81sabo keeps uncertain readings there,
      //   Stamitz, Viola Concerto No. 2). As osmd_dart.
      for (const notationNode of noteNode.elements("notations")) {
        if (notationNode.attribute("print-object")?.value === "no") {
          const hiddenArticulations: IXmlElement = notationNode.element("articulations");
          if (this.articulationReader && hiddenArticulations) {
            this.articulationReader.addArticulationExpression(hiddenArticulations, this.currentVoiceEntry, false);
          }
          const hiddenTies: IXmlElement[] = notationNode.elements("tied");
          if (hiddenTies.length > 0) {
            this.addTie(hiddenTies, measureStartAbsoluteTimestamp, maxTieNoteFraction, TieTypes.SIMPLE);
          }
          continue;
        }
        // read articulations
        if (this.articulationReader) {
          this.readArticulations(notationNode, this.currentVoiceEntry, this.currentNote);
        }
        // read slurs
        const slurElements: IXmlElement[] = notationNode.elements("slur");
        const slideElements: IXmlElement[] = notationNode.elements("slide");
        const glissElements: IXmlElement[] = notationNode.elements("glissando");
        if (this.slurReader !== undefined &&
            (slurElements.length > 0 || slideElements.length > 0 || glissElements.length > 0) &&
            !this.currentNote.ParentVoiceEntry.IsGrace) {
          this.slurReader.addSlur(slurElements, this.currentNote);
          if (slideElements.length > 0) {
            this.slurReader.addSlur(slideElements, this.currentNote);
          }
          if (glissElements.length > 0) {
            this.slurReader.addSlur(glissElements, this.currentNote);
          }
        } else if (this.currentNote.ParentVoiceEntry.IsGrace) {
          // A grace note's slur is read like any other slur (upstream only keeps it as VoiceEntry.GraceSlur, drawn by the
          //   grace note group to the next main note): a slur from a grace note to a later note keeps its far end (Bowen,
          //   Viola Sonata No. 2 I m221), and one to a grace note after its main note ends there. Only a slur to the
          //   group's main note is still drawn by the group, see VoiceEntry.DrawsGraceGroupSlur. As osmd_dart.
          if (this.slurReader !== undefined && slurElements.length > 0) {
            this.slurReader.addSlur(slurElements, this.currentNote);
          }
          if (this.currentVoiceEntry.GraceSlurPlacement === PlacementEnum.NotYetDefined) {
            // the placement of the group's arc, to draw it on the written side (e.g. below stem-down grace notes)
            for (const slurElement of slurElements) {
              if (slurElement.attribute("type")?.value === "start") {
                this.currentVoiceEntry.GraceSlurPlacement = this.getTieDirection(slurElement);
                break;
              }
            }
          }
        }
        // read voice leading guides (visual only, see VoiceLeadingGuide)
        const otherNotationElements: IXmlElement[] = notationNode.elements("other-notation");
        if (otherNotationElements.some(n => n.attribute("type")?.value === "single" &&
            n.attribute("smufl")?.value === "augmentationDot" && n.attribute("placement")?.value === "below" &&
            n.attribute("print-object")?.value !== "no")) {
          this.currentNote.displayDotBelow = true;
        }
        if (otherNotationElements.some(n => n.attribute("type")?.value === "single" && n.value?.trim() === "(" &&
            !n.attribute("smufl") && n.attribute("print-object")?.value !== "no")) {
          this.currentVoiceEntry.ChordParenthesis = true;
        }
        if (this.voiceLeadingGuideReader && otherNotationElements.length > 0) {
          this.voiceLeadingGuideReader.addGuides(otherNotationElements, this.currentNote);
        }
        // read Tuplets
        const tupletElements: IXmlElement[] = notationNode.elements("tuplet");
        if (tupletElements.length > 0) {
          this.openTupletNumber = this.addTuplet(noteNode, tupletElements);
          hasTupletCommand = true;
        }
        // check for Arpeggios
        const arpeggioNode: IXmlElement = notationNode.element("arpeggiate");
        if (arpeggioNode !== undefined) {
          // <arpeggiate number="n"> distinguishes simultaneous arpeggios; the notes of one arpeggio can be
          // spread over several voices (a chord written voice by voice, one <arpeggiate> per note).
          const numberAttr: Attr = arpeggioNode.attribute("number");
          const arpeggioNumber: string = numberAttr ? numberAttr.value : undefined;
          let currentArpeggio: Arpeggio;
          if (this.currentVoiceEntry.Arpeggio) { // add note to existing Arpeggio
            currentArpeggio = this.currentVoiceEntry.Arpeggio;
          } else { // create new Arpeggio
            // an arpeggio already read in another voice of this staff at this timestamp (same number, or both without):
            //   this note belongs to it, so that one wavy line covers the notes of all its voices.
            for (const voiceEntry of this.currentStaffEntry.VoiceEntries) {
              if (voiceEntry.Arpeggio && voiceEntry.Arpeggio.XmlNumber === arpeggioNumber) {
                currentArpeggio = voiceEntry.Arpeggio;
                break;
              }
            }
            // (the same, numbered, arpeggio in the other staff of the instrument is linked after the measure is read,
            //   see InstrumentReader.linkArpeggiosAcrossStaves())
            if (!currentArpeggio) {
                let arpeggioType: ArpeggioType = ArpeggioType.ARPEGGIO_DIRECTIONLESS;
                const directionAttr: Attr = arpeggioNode.attribute("direction");
                if (directionAttr) {
                  switch (directionAttr.value) {
                    case "up":
                      arpeggioType = ArpeggioType.ROLL_UP;
                      break;
                    case "down":
                      arpeggioType = ArpeggioType.ROLL_DOWN;
                      break;
                    default:
                      arpeggioType = ArpeggioType.ARPEGGIO_DIRECTIONLESS;
                  }
                }

                currentArpeggio = new Arpeggio(this.currentVoiceEntry, arpeggioType);
                currentArpeggio.XmlNumber = arpeggioNumber;
                this.currentVoiceEntry.Arpeggio = currentArpeggio;
            }
            // The Arpeggio stays attached to the voice entry that was read first (parentVoiceEntry); the other
            //   participating voice entries are reached through its notes (note.ParentVoiceEntry). VexFlowMeasure
            //   draws one stroke on that first entry, spanning all notes.
          }
          currentArpeggio.addNote(this.currentNote);
        }
        const nonArpeggiateNode: IXmlElement = notationNode.element("non-arpeggiate");
        if (nonArpeggiateNode !== undefined) {
          // The end notes of a bracket (type top and bottom), like the notes of an arpeggio: in a chord, or spread over voices
          //   (joined here) or over the staves of the instrument (joined after the measure is read, see
          //   InstrumentReader.linkNonArpeggiatesAcrossStaves()).
          const bracketNumber: string = nonArpeggiateNode.attribute("number")?.value;
          const ownEntry: VoiceEntry = this.currentVoiceEntry;
          if (!ownEntry.NonArpeggiateNotes) {
            ownEntry.NonArpeggiateNotes = this.currentStaffEntry?.VoiceEntries.find(entry => entry.NonArpeggiateNotes &&
              entry.IsGrace === ownEntry.IsGrace && entry.NonArpeggiateXmlNumber === bracketNumber)?.NonArpeggiateNotes ?? [];
            ownEntry.NonArpeggiateXmlNumber = bracketNumber;
          }
          ownEntry.NonArpeggiateNotes.push(this.currentNote);
        }
        // check for Ties - must be the last check
        const tiedNodeList: IXmlElement[] = notationNode.elements("tied");
        if (tiedNodeList.length > 0) {
          this.addTie(tiedNodeList, measureStartAbsoluteTimestamp, maxTieNoteFraction, TieTypes.SIMPLE);
        }
        //"check for slides, they are the same as Ties but with a different connection"
        //  correction: slide can have a different end note (e.g. guitar) -> should be handled like slur rather than tie
        // const slideNodeList: IXmlElement[] = notationNode.elements("slide");
        // if (slideNodeList.length > 0) {
        //   this.addTie(slideNodeList, measureStartAbsoluteTimestamp, maxTieNoteFraction, TieTypes.SLIDE);
        // }
        //check for guitar specific symbols:
        const technicalNode: IXmlElement = notationNode.element("technical");
        if (technicalNode) {
          const hammerNodeList: IXmlElement[] = technicalNode.elements("hammer-on");
          if (hammerNodeList.length > 0) {
            this.addTie(hammerNodeList, measureStartAbsoluteTimestamp, maxTieNoteFraction, TieTypes.HAMMERON);
          }
          const pulloffNodeList: IXmlElement[] = technicalNode.elements("pull-off");
          if (pulloffNodeList.length > 0) {
            this.addTie(pulloffNodeList, measureStartAbsoluteTimestamp, maxTieNoteFraction, TieTypes.PULLOFF);
          }
        }

        // remove open ties, if there is already a gap between the last tie note and now.
        // TODO this deletes valid ties, see #1097
        // const openTieDict: { [_: number]: Tie } = this.openTieDict;
        // for (const key in openTieDict) {
        //   if (openTieDict.hasOwnProperty(key)) {
        //     const tie: Tie = openTieDict[key];
        //     if (Fraction.plus(tie.StartNote.ParentStaffEntry.Timestamp, tie.Duration).lt(this.currentStaffEntry.Timestamp)) {
        //       delete openTieDict[key];
        //     }
        //   }
        // }
      }
      // time-modification yields tuplet in currentNote
      // mustn't execute method, if this is the Note where the Tuplet has been created
      if (noteNode.element("time-modification") !== undefined && !hasTupletCommand) {
        this.handleTimeModificationNode(noteNode);
      }
      if (!chord) {
        this.readCrossMeasureBeam(noteNode);
      }
    } catch (err) {
      log.warn(err);
      const errorMsg: string = ITextTranslation.translateText(
        "ReaderErrorMessages/NoteError", "Ignored erroneous Note."
      );
      this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
      this.musicSheet.SheetErrors.pushMeasureError(err?.message ?? String(err));
    }

    return this.currentNote;
  }

  /**
   * Create a new [[StaffEntryLink]] and sets the currenstStaffEntry accordingly.
   * @param index
   * @param currentStaff
   * @param currentStaffEntry
   * @param currentMeasure
   * @returns {SourceStaffEntry}
   */
  public checkForStaffEntryLink(index: number, currentStaff: Staff, currentStaffEntry: SourceStaffEntry, currentMeasure: SourceMeasure): SourceStaffEntry {
    const staffEntryLink: StaffEntryLink = new StaffEntryLink(this.currentVoiceEntry);
    staffEntryLink.LinkStaffEntries.push(currentStaffEntry);
    currentStaffEntry.Link = staffEntryLink;
    const linkMusicTimestamp: Fraction = this.currentVoiceEntry.Timestamp.clone();
    const verticalSourceStaffEntryContainer: VerticalSourceStaffEntryContainer = currentMeasure.getVerticalContainerByTimestamp(linkMusicTimestamp);
    currentStaffEntry = verticalSourceStaffEntryContainer.StaffEntries[index];
    if (!currentStaffEntry) {
      currentStaffEntry = new SourceStaffEntry(verticalSourceStaffEntryContainer, currentStaff);
      verticalSourceStaffEntryContainer.StaffEntries[index] = currentStaffEntry;
    }
    currentStaffEntry.VoiceEntries.push(this.currentVoiceEntry);
    staffEntryLink.LinkStaffEntries.push(currentStaffEntry);
    currentStaffEntry.Link = staffEntryLink;
    return currentStaffEntry;
  }

  public checkForOpenBeam(): void {
    const beamOpen: boolean = this.openBeams.some((beam: Beam): boolean => this.orphanBeams.indexOf(beam) < 0);
    if (this.openBeams.length > 0 && this.currentNote) {
      this.handleOpenBeam();
    }
    // a beam without a begin that no begun beam took: dropped, as before, except the part of a beam crossing the barline
    //   from the measure before (barlineContinuation), with its notes beamed here
    for (const orphan of this.orphanBeams) {
      const index: number = this.openBeams.indexOf(orphan);
      if (index >= 0) {
        this.openBeams.splice(index, 1);
      }
      if (orphan === this.barlineContinuation && orphan.Notes.length > 1) {
        continue;
      }
      for (const note of orphan.Notes) {
        note.NoteBeam = undefined;
      }
    }
    this.orphanBeams = [];
    this.barlineContinuation = undefined;
    this.beamNoteReadInMeasure = false;
    this.beamOpenAtMeasureEnd = beamOpen;
    this.eighthBeamedOverBarline = this.eighthBeginningBeam;
    this.eighthBeginningBeam = undefined;
  }

  /** Links an eighth that begins a beam at the end of its measure with the voice's first note in the next measure, if the beam
   *  goes on there on the same staff (see [[CrossMeasureBeam]]). */
  private readCrossMeasureBeam(noteNode: IXmlElement): void {
    const note: Note = this.currentNote;
    const start: Note = this.eighthBeamedOverBarline;
    this.eighthBeamedOverBarline = undefined;
    this.eighthBeginningBeam = undefined;
    const beamNodes: IXmlElement[] = noteNode.elements("beam");
    const sixteenth: boolean = noteNode.element("type")?.value === "16th" && beamNodes.length === 2 &&
        beamNodes[0].value === "continue" && (beamNodes[1].value === "end" || beamNodes[1].value === "begin");
    if (note.isRest() || !note.PrintObject || noteNode.element("grace") ||
        (!sixteenth && (noteNode.element("type")?.value !== "eighth" || beamNodes.length !== 1)) || (beamNodes[0].attribute("number")?.value ?? "1") !== "1") {
      return;
    }
    const mark: string = beamNodes[0].value;
    if (mark === "begin" || (sixteenth && beamNodes[1].value === "end")) {
      this.eighthBeginningBeam = note;
    } else if (start && (mark === "end" || mark === "continue") && start.ParentStaffEntry.ParentStaff === note.ParentStaffEntry.ParentStaff) {
      start.CrossMeasureBeam = note.CrossMeasureBeam = new CrossMeasureBeam(start, note, mark === "continue");
    }
  }

  /** Check/delete open ties that don't exceed measure duration. Currently unused as it's incorrect, see below. */
  public checkOpenTies(): void {
    const openTieDict: { [key: number]: Tie } = this.openTieDict;
    for (const key in openTieDict) {
      if (openTieDict.hasOwnProperty(key)) {
        const tie: Tie = openTieDict[key];
        if (Fraction.plus(tie.StartNote.ParentStaffEntry.Timestamp, tie.Duration)
          .lt(tie.StartNote.SourceMeasure.Duration)) {
          delete openTieDict[key];
          // TODO the assumption that an open tie can be deleted if it doesn't exceed the measure duration is incorrect,
          //   see #1530 or Mozart K570 measure 42, simplified into test sample test_tie_missing_k570.musicxml
        }
      }
    }
  }

  public hasVoiceEntry(): boolean {
    return this.currentVoiceEntry !== undefined;
  }

  private readArticulations(notationNode: IXmlElement, currentVoiceEntry: VoiceEntry, currentNote: Note): void {
    const articNode: IXmlElement = notationNode.element("articulations");
    const marks: Articulation[] = currentVoiceEntry.Articulations;
    // of an earlier <notations> (not of another chord note that has the same two signs)
    let caesuraBefore: boolean = marks.some(a => a.articulationEnum === ArticulationEnum.caesura && a.printObject) &&
      !marks.some(a => a.articulationEnum === ArticulationEnum.fermata);
    if (articNode) {
      this.articulationReader.addArticulationExpression(articNode, currentVoiceEntry, true, notationNode.element("level"));
    }
    // (one above and one below the same note or chord are two: Kalliwoda, Nocturnes Op.186 No.3 piano m78; only the first was read)
    for (const fermaNode of notationNode.elements("fermata")) {
      // a fermata written after the caesura stands over it, one written before it is the note's (see addFermata())
      const names: string[] = notationNode.elements().map(node => node.name);
      caesuraBefore ||= articNode?.element("caesura") !== undefined &&
        names.indexOf("articulations") < names.indexOf("fermata");
      this.articulationReader.addFermata(fermaNode, currentVoiceEntry, notationNode.elements("other-notation"), caesuraBefore);
    }
    const tecNode: IXmlElement = notationNode.element("technical");
    if (tecNode) {
      this.articulationReader.addTechnicalArticulations(tecNode, currentVoiceEntry, currentNote);
    }
    const ornaNode: IXmlElement = notationNode.element("ornaments");
    if (ornaNode) {
      // the editorial level of the <notations>, e.g. <level bracket="yes"/> for "[tr]": the ornament is drawn enclosed
      this.articulationReader.addOrnament(ornaNode, currentVoiceEntry, notationNode.element("level"));
      const trill: IXmlElement = ornaNode.element("trill-mark");
      const sign = currentVoiceEntry.OrnamentContainer;
      if (trill && sign) {
        const own = trill.attribute("placement")?.value === "below" ? sign.OtherSide ?? sign : sign;
        (currentVoiceEntry.writtenTrills ??= new Map()).set(currentNote, own);
      }
      // const tremoloNode: IXmlElement = ornaNode.element("tremolo");
      // tremolo should be and is added per note, not per VoiceEntry. see addSingleNote()
    }
    // an <accidental-mark> outside <ornaments>: an editorial accidental above or below the note. As osmd_dart.
    for (const accidentalMarkNode of notationNode.elements("accidental-mark")) {
      this.articulationReader.addAccidentalMark(accidentalMarkNode, currentVoiceEntry);
    }

  }

  /**
   * Create a new [[Note]] and adds it to the currentVoiceEntry
   * @param node
   * @param noteDuration
   * @param divisions
   * @param chord
   * @param octavePlusOne Software like Guitar Pro gives one octave too low, so we need to add one
   * @returns {Note}
   */
  private addSingleNote(node: IXmlElement, noteDuration: Fraction, noteTypeXml: NoteType, typeDuration: Fraction,
                        normalNotes: number, chord: boolean, octavePlusOne: boolean,
                        printObject: boolean, isCueNote: boolean, isGraceNote: boolean, stemDirectionXml: StemDirectionType, tremoloInfo: TremoloInfo,
                        stemColorXml: string, noteheadColorXml: string): Note {
    //log.debug("addSingleNote called");
    let noteAlter: number = 0;
    let accidentalValue: string;
    let accidentalParentheses: boolean = false;
    let accidentalBracket: boolean = false;
    let noteAccidental: AccidentalEnum = AccidentalEnum.NONE;
    let noteStep: NoteEnum = NoteEnum.C;
    let displayStepUnpitched: NoteEnum = NoteEnum.C;
    let noteOctave: number = 0;
    let displayOctaveUnpitched: number = 0;
    let playbackInstrumentId: string = undefined;
    let noteheadShapeXml: string = undefined;
    let noteheadFilledXml: boolean = undefined; // if undefined, the final filled parameter will be calculated from duration
    let noteheadParenthesesXml: boolean = false;
    let levelParenthesesXml: boolean = false;
    let invalidStepElement: IXmlElement = undefined;

    const xmlnodeElementsArr: IXmlElement[] = node.elements();
    for (let idx: number = 0, len: number = xmlnodeElementsArr.length; idx < len; ++idx) {
      const noteElement: IXmlElement = xmlnodeElementsArr[idx];
      try {
        if (noteElement.name === "pitch") {
          const noteElementsArr: IXmlElement[] = noteElement.elements();
          for (let idx2: number = 0, len2: number = noteElementsArr.length; idx2 < len2; ++idx2) {
            const pitchElement: IXmlElement = noteElementsArr[idx2];
            noteheadShapeXml = undefined; // reinitialize for each pitch
            noteheadFilledXml = undefined;
            try {
              if (pitchElement.name === "step") {
                const step: NoteEnum = this.readStep(pitchElement);
                if (step === undefined) { // don't replace undefined check
                  invalidStepElement = pitchElement; // the note is left out, see below
                } else {
                  noteStep = step;
                }
              } else if (pitchElement.name === "alter") {
                noteAlter = parseFloat(pitchElement.value);
                if (isNaN(noteAlter)) {
                  const errorMsg: string = ITextTranslation.translateText(
                    "ReaderErrorMessages/NoteAlterationError", "Invalid alteration while reading note."
                  );
                  this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
                  throw new MusicSheetReadingException(errorMsg, undefined);
                }
                noteAccidental = Pitch.AccidentalFromHalfTones(noteAlter); // potentially overwritten by "accidental" noteElement
              } else if (pitchElement.name === "octave") {
                noteOctave = parseInt(pitchElement.value, 10);
                if (isNaN(noteOctave)) {
                  const errorMsg: string = ITextTranslation.translateText(
                    "ReaderErrorMessages/NoteOctaveError", "Invalid octave value while reading note."
                  );
                  this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
                  throw new MusicSheetReadingException(errorMsg, undefined);
                }
              }
            } catch (ex) {
              log.info("VoiceGenerator.addSingleNote read Step: ", ex.message);
            }

          }
        } else if (noteElement.name === "accidental") {
          accidentalValue = noteElement.value;
          const parenthesesXml: string = noteElement.attribute("parentheses")?.value;
          const bracketXml: string = noteElement.attribute("bracket")?.value;
          accidentalParentheses = parenthesesXml === "yes";
          accidentalBracket = bracketXml === "yes";
          if (parenthesesXml === undefined && bracketXml === undefined && this.musicSheet.Rules.RenderCautionaryAccidentalsInParentheses) {
            accidentalParentheses = noteElement.attribute("cautionary")?.value === "yes"; // as MuseScore reads it
          }
          if (accidentalValue === "natural") {
            noteAccidental = AccidentalEnum.NATURAL;
            // following accidentals: ambiguous in alter value
          } else if (accidentalValue === "slash-flat") {
            noteAccidental = AccidentalEnum.SLASHFLAT;
          } else if (accidentalValue === "slash-quarter-sharp") {
            noteAccidental = AccidentalEnum.SLASHQUARTERSHARP;
          } else if (accidentalValue === "slash-sharp") {
            noteAccidental = AccidentalEnum.SLASHSHARP;
          } else if (accidentalValue === "double-slash-flat") {
            noteAccidental = AccidentalEnum.DOUBLESLASHFLAT;
          } else if (accidentalValue === "sori") {
            noteAccidental = AccidentalEnum.SORI;
          } else if (accidentalValue === "koron") {
            noteAccidental = AccidentalEnum.KORON;
          }
        } else if (noteElement.name === "unpitched") {
          const displayStepElement: IXmlElement = noteElement.element("display-step");
          const octave: IXmlElement = noteElement.element("display-octave");
          const stafflineCount: number = this.currentStaffEntry.ParentStaff.StafflineCount;
          if (octave) {
            noteOctave = parseInt(octave.value, 10);
            displayOctaveUnpitched = noteOctave - 3;
            if (octavePlusOne) {
              noteOctave += 1;
            }
            if (stafflineCount === 1) {
              displayOctaveUnpitched += 1;
            }
          }
          if (displayStepElement) {
            const step: NoteEnum = this.readStep(displayStepElement);
            if (step === undefined) {
              invalidStepElement = displayStepElement; // the note is left out, see below
              continue;
            }
            noteStep = step;
            let octaveShift: number = 0;
            let noteValueShift: number = this.musicSheet.Rules.PercussionXMLDisplayStepNoteValueShift;
            if (stafflineCount === 1) {
              noteValueShift -= 3; // for percussion one line scores, we need to set the notes 3 lines lower
            } else if (stafflineCount > 1 && stafflineCount < 5) {
              // MusicXML counts the lines up from E4, the bottom line of a treble staff,
              //   but VexFlowMeasure.setLineNumber() draws 2-4 lines from G4 up.
              noteValueShift += 2;
            }
            [displayStepUnpitched, octaveShift] = Pitch.lineShiftFromNoteEnum(noteStep, noteValueShift);
            displayOctaveUnpitched += octaveShift;
          }
        } else if (noteElement.name === "instrument") {
          if (noteElement.firstAttribute) {
            playbackInstrumentId = noteElement.firstAttribute.value;
          }
        } else if (noteElement.name === "notehead") {
          noteheadShapeXml = noteElement.value;
          if (noteElement.attribute("filled")) {
            noteheadFilledXml = noteElement.attribute("filled").value === "yes";
          }
          noteheadParenthesesXml = noteElement.attribute("parentheses")?.value === "yes";
        } else if (noteElement.name === "level") {
          // the note's editorial <level parentheses="yes">: the note (its accidental and head) in parentheses, like
          //   <notehead parentheses="yes">. (A <level> inside <notations> belongs to the notations, see addOrnament().)
          levelParenthesesXml = noteElement.attribute("parentheses")?.value === "yes";
        }
      } catch (ex) {
        log.info("VoiceGenerator.addSingleNote: ", ex);
      }
    }

    if (invalidStepElement) {
      // No note without a step (a note of any other step would be a guess, and one without can't be drawn):
      //   read() leaves the note out and adds the message to the measure's errors.
      throw this.createInvalidStepError(invalidStepElement);
    }
    noteOctave -= Pitch.OctaveXmlDifference;
    const pitch: Pitch = new Pitch(noteStep, noteOctave, noteAccidental, accidentalValue);
    const noteLength: Fraction = Fraction.createFromFraction(noteDuration);
    let note: Note = undefined;
    let stringNumber: number = -1; //1 to always recognize as valid tab note
    let fretNumber: number = -1; //0 to always recognize as valid tab note
    const bends: TabBendSegment[] = [];
    // check for guitar tabs:
    // InstrumentReader already combines repeated notations into the first block.
    const notationNode: IXmlElement = node.element("notations");
    if (notationNode) {
      for (const technicalNode of notationNode.elements("technical")) {
        const stringNode: IXmlElement = technicalNode.element("string");
        if (stringNode) {
          stringNumber = parseInt(stringNode.value, 10);
        }
        const fretNode: IXmlElement = technicalNode.element("fret");
        if (fretNode) {
          fretNumber = parseInt(fretNode.value, 10);
        }
        const bendElementsArr: IXmlElement[] = technicalNode.elements("bend");
        bendElementsArr.forEach(function (bend: IXmlElement): void {
            const bendalterNote: IXmlElement = bend.element("bend-alter");
            const releaseNode: IXmlElement = bend.element("release");
            // a negative bend-alter is a release (MuseScore writes no <release/>), or a pre-bend, marked by <pre-bend/>
            const isPreBend: boolean = bend.element("pre-bend") !== undefined;
            if (releaseNode !== undefined || (parseFloat(bendalterNote.value) < 0 && !isPreBend)) {
              bends.push({bendalter: parseFloat(bendalterNote.value), direction: "down"});
            } else {
              bends.push({bendalter: parseFloat(bendalterNote.value), direction: "up"});
            }
          });
      }
    }

    if (stringNumber < 0 || fretNumber < 0) {
      // create normal Note
      note = new Note(this.currentVoiceEntry, this.currentStaffEntry, noteLength, pitch, this.currentMeasure);
    } else {
      // create TabNote
      note = new TabNote(this.currentVoiceEntry, this.currentStaffEntry, noteLength, pitch, this.currentMeasure,
                         stringNumber, fretNumber, bends);
      (note as TabNote).FretVisible = notationNode?.attribute("print-object")?.value !== "no";
      (note as TabNote).FretParentheses = node.element("notehead")?.attribute("parentheses")?.value === "yes";
    }

    this.addNoteInfo(note, noteTypeXml, printObject, isCueNote, normalNotes,
                     displayStepUnpitched, displayOctaveUnpitched,
                     noteheadColorXml, noteheadColorXml);
    note.TypeLength = typeDuration;
    note.IsGraceNote = isGraceNote;
    note.StemDirectionXml = stemDirectionXml; // maybe unnecessary, also in VoiceEntry
    note.TremoloInfo = tremoloInfo;
    if (tremoloInfo?.tremoloBetweenNotesStart || tremoloInfo?.tremoloBetweenNotesStop) {
      this.handleTremoloBetweenNotes(tremoloInfo, note);
    }
    note.PlaybackInstrumentId = playbackInstrumentId;
    note.AccidentalParenthesesXml = accidentalParentheses;
    note.AccidentalBracketXml = accidentalBracket;
    if ((noteheadShapeXml !== undefined && noteheadShapeXml !== "normal") || noteheadFilledXml !== undefined) {
      note.Notehead = new Notehead(note, noteheadShapeXml, noteheadFilledXml);
    } // if normal, leave note head undefined to save processing/runtime
    note.NoteheadParentheses = noteheadParenthesesXml || levelParenthesesXml;
    if (stemDirectionXml === StemDirectionType.None) {
      stemColorXml = "#00000000";  // just setting this to transparent for now
    }
    this.currentVoiceEntry.Notes.push(note);
    if (!chord || stemDirectionXml !== StemDirectionType.Undefined) {
      // a chord note without its own <stem> must not reset the direction read from the chord's first note,
      //   otherwise VexFlow auto-stems the whole chord (e.g. a lower voice written stem-down gets stems up).
      this.currentVoiceEntry.StemDirectionXml = stemDirectionXml;
    }
    if (stemColorXml) {
      this.currentVoiceEntry.StemColorXml = stemColorXml;
      this.currentVoiceEntry.StemColor = stemColorXml;
      note.StemColorXml = stemColorXml;
    }
    if (node.elements("beam") && !chord) {
      this.createBeam(node, note);
    } else if (chord && this.chordPartBeam) {
      // the first note of a chord's part on another staff (continueChordInStaffEntry()): in the chord's beam, so that its
      //   staff beams the chords' parts too. Not in the beam's note list, whose positions SecondaryBreakIndices refer to.
      note.NoteBeam = this.chordPartBeam;
      this.chordPartBeam = undefined;
    }
    return note;
  }

  /**
   * Create a new rest note and add it to the currentVoiceEntry.
   * @param noteDuration
   * @param divisions
   * @returns {Note}
   */
  private addRestNote(node: IXmlElement, noteDuration: Fraction, noteTypeXml: NoteType, typeDuration: Fraction,
                      normalNotes: number, printObject: boolean, isCueNote: boolean, noteheadColorXml: string): Note {
    const restFraction: Fraction = Fraction.createFromFraction(noteDuration);
    const displayStepElement: IXmlElement = node.element("display-step");
    const octaveElement: IXmlElement = node.element("display-octave");
    let displayStep: NoteEnum;
    let displayOctave: number;
    let pitch: Pitch = undefined;
    if (displayStepElement && octaveElement) {
        displayStep = this.readStep(displayStepElement);
        if (displayStep === undefined) {
          // the rest stays, at its default position
          const error: Error = this.createInvalidStepError(displayStepElement, "The rest is at its default position.");
          log.warn(error.message);
          this.musicSheet.SheetErrors.pushMeasureError(error.message);
        } else {
          displayOctave = parseInt(octaveElement.value, 10);
          pitch = new Pitch(displayStep, displayOctave, AccidentalEnum.NONE, undefined, true);
        }
    }
    const restNote: Note = new Note(this.currentVoiceEntry, this.currentStaffEntry, restFraction, pitch, this.currentMeasure, true);
    this.addNoteInfo(restNote, noteTypeXml, printObject, isCueNote, normalNotes, displayStep, displayOctave, noteheadColorXml, noteheadColorXml);
    restNote.TypeLength = typeDuration; // needed for tuplet note type information
    //  (e.g. quarter rest - but length different due to tuplet). see MusicSheetCalculator.calculateTupletNumbers()
    // <rest measure="yes">: a whole measure's rest, drawn as a whole rest in the middle of the measure whatever its length
    //   (MusicXML), also where the measure's length isn't the time signature's: a cadenza measure in <senza-misura/> drew a
    //   dotted half rest (with its dot) at its start (Haydn, Cello Concerto Hob. VIIb:2 I, piano m437-460). As osmd_dart.
    restNote.IsWholeMeasureRest = node.attribute("measure")?.value === "yes";
    this.currentVoiceEntry.Notes.push(restNote);
    if (this.openBeams.length > 0) {
      CollectionUtil.getLastElement(this.openBeams).ExtendedNoteList.push(restNote);
    }
    return restNote;
  }

  /**
   * Returns the step of a <step> or <display-step> element, or undefined if its value isn't one of A to G (in upper or
   * lower case). Not NoteEnum[value]: that is also defined for "toString" (an object's method) and for "0" (the name "C").
   */
  private readStep(stepElement: IXmlElement): NoteEnum {
    const step: string = stepElement.value?.trim().toUpperCase();
    return step?.length === 1 && "CDEFGAB".includes(step) ? NoteEnum[step as keyof typeof NoteEnum] : undefined;
  }

  /**
   * Creates the error for a <step> or <display-step> element that readStep() can't read. Its message names the measure, the
   * part and the value, like InstrumentReader's warnings for a skipped element, e.g.
   * 'Measure 12 of part "Flute" (P1): invalid step "H", a step is one of A to G. The note is left out.'
   * @param consequence what the reader does about it, appended to the message
   */
  private createInvalidStepError(stepElement: IXmlElement, consequence: string = "The note is left out."): MusicSheetReadingException {
    const instrument: Instrument = this.voice.Parent;
    // the measure's number in the file, or its position if that isn't read (the measure is added to the sheet after it's read)
    const measureNumber: string = this.currentMeasure.MeasureNumberXML?.toString() ?? `at position ${this.musicSheet.SourceMeasures.length + 1}`;
    return new MusicSheetReadingException(
      `Measure ${measureNumber} of part "${instrument.Name}" (${instrument.IdString}): ` +
      `invalid ${stepElement.name} "${stepElement.value}", a step is one of A to G. ${consequence}`
    );
  }

  // common for "normal" notes and rest notes
  private addNoteInfo(note: Note, noteTypeXml: NoteType, printObject: boolean, isCueNote: boolean, normalNotes: number,
                      displayStep: NoteEnum, displayOctave: number,
                      noteheadColorXml: string, noteheadColor: string): void {
      // common for normal notes and rest note
      note.NoteTypeXml = noteTypeXml;
      note.PrintObject = printObject;
      note.IsCueNote = isCueNote;
      note.NormalNotes = normalNotes; // how many rhythmical notes the notes replace (e.g. for tuplets), see xml "actual-notes" and "normal-notes"
      note.displayStepUnpitched = displayStep;
      note.displayOctaveUnpitched = displayOctave;
      note.NoteheadColorXml = noteheadColorXml; // color set in Xml, shouldn't be changed.
      note.NoteheadColor = noteheadColorXml; // color currently used
      // add TypeLength for rest notes like with Note?
      // add IsGraceNote for rest notes like with Notes?
      // add PlaybackInstrumentId for rest notes?
    }

  /**
   * Links the start and stop note of a tremolo between (two) notes (XML tremolo type="start"/"stop")
   * via a shared TremoloBetweenNotes object (note.TremoloInfo.tremoloBetweenNotes).
   */
  private handleTremoloBetweenNotes(tremoloInfo: TremoloInfo, note: Note): void {
    const openTremolo: TremoloBetweenNotes = this.openTremoloBetweenNotes;
    if (tremoloInfo.tremoloBetweenNotesStart) {
      if (openTremolo && !openTremolo.stopNote && openTremolo.startNote?.ParentVoiceEntry === note.ParentVoiceEntry) {
        // chord note: the tremolo start was already given on a previous note of this chord
        tremoloInfo.tremoloBetweenNotes = openTremolo;
        return;
      }
      this.openTremoloBetweenNotes = {
        strokes: tremoloInfo.tremoloStrokes,
        startNote: note,
        stopNote: undefined
      };
      tremoloInfo.tremoloBetweenNotes = this.openTremoloBetweenNotes;
    } else if (tremoloInfo.tremoloBetweenNotesStop) {
      if (openTremolo && !openTremolo.stopNote) {
        openTremolo.stopNote = note;
        tremoloInfo.tremoloBetweenNotes = openTremolo;
      } else if (openTremolo?.stopNote?.ParentVoiceEntry === note.ParentVoiceEntry) {
        // chord note: the tremolo stop was already given on a previous note of this chord
        tremoloInfo.tremoloBetweenNotes = openTremolo;
      } else {
        log.debug("VoiceGenerator.handleTremoloBetweenNotes: tremolo stop without preceding tremolo start. ignoring it.");
      }
    }
  }

  /**
   * Handle the currentVoiceBeam.
   * @param node
   * @param note
   */
  private createBeam(node: IXmlElement, note: Note): void {
    try {
      // The primary beam (number 1) first, whatever the element order: a note listing <beam number="2"> before
      //   <beam number="1"> (e.g. a sixteenth triplet inside an eighth beam) was read by its secondary beam, whose
      //   begin closed the primary one, so the beam broke there: the eighth before the triplet and the triplet were
      //   drawn with flags. Stable sort, so the usual order is unchanged.
      const numberOf: (element: IXmlElement) => number = (element: IXmlElement) =>
        parseInt(element.attribute("number")?.value, 10) || 1;
      const sortedBeamNodes: IXmlElement[] = node.elements("beam").slice().sort((a, b) => numberOf(a) - numberOf(b));
      const beamNode: IXmlElement = sortedBeamNodes[0];
      let beamAttr: IXmlAttribute = undefined;
      if (beamNode !== undefined && beamNode.hasAttributes) {
        beamAttr = beamNode.attribute("number");
      }
      if (beamAttr) {
        let beamNumber: number = parseInt(beamAttr.value, 10);
        const mainBeamNode: IXmlElement[] = sortedBeamNodes;
        const currentBeamTag: string = mainBeamNode[0].value;
        if (mainBeamNode) {
          if (currentBeamTag === "begin") {
            if (beamNumber === CollectionUtil.getLastElement(this.openBeams)?.BeamNumber) {
              // beam with same number already existed (error in XML), bump beam number
              this.beamNumberOffset++;
              beamNumber += this.beamNumberOffset;
            } else if (CollectionUtil.getLastElement(this.openBeams)) {
                this.handleOpenBeam();
            }
            this.openBeams.push(new Beam(beamNumber, this.beamNumberOffset));
          } else {
            beamNumber += this.beamNumberOffset;
          }
        }
        let sameVoiceEntry: boolean = false;
        if (this.openBeams.length === 0 && beamNumber === 1 && currentBeamTag !== "begin") {
          // a continue/end before its begin (see orphanBeams): a beam of its own until the begun beam it follows is handled
          const orphan: Beam = new Beam(beamNumber, this.beamNumberOffset);
          this.openBeams.push(orphan);
          this.orphanBeams.push(orphan);
          if (this.beamOpenAtMeasureEnd && !this.beamNoteReadInMeasure) {
            this.barlineContinuation = orphan;
          }
        }
        this.beamNoteReadInMeasure = true;
        if (!(beamNumber > 0 && beamNumber <= this.openBeams.length) || !this.openBeams[beamNumber - 1]) {
          log.debug("[OSMD] invalid beamnumber"); // this shouldn't happen, probably error in this method
          return;
        }
        for (let idx: number = 0, len: number = this.openBeams[beamNumber - 1].Notes.length; idx < len; ++idx) {
          const beamNote: Note = this.openBeams[beamNumber - 1].Notes[idx];
          if (this.currentVoiceEntry === beamNote.ParentVoiceEntry) {
            sameVoiceEntry = true;
          }
        }
        if (!sameVoiceEntry) {
          const openBeam: Beam = this.openBeams[beamNumber - 1];
          openBeam.addNoteToBeam(note);
          this.dropNeedlessSecondaryBreak(openBeam, sortedBeamNodes.map(numberOf));
          // Detect secondary beam breaks: a higher beam level ends while beam #1 continues.
          // VexFlow's breakSecondaryAt extends the beam TO the break index then stops,
          // so we record the index of the last note in the outgoing secondary group.
          if (currentBeamTag === "continue" && mainBeamNode.length > 1) {
            for (let i: number = 1; i < mainBeamNode.length; i++) {
              if (mainBeamNode[i].value === "end") {
                const noteIndex: number = openBeam.Notes.length - 1;
                if (noteIndex > 0) {
                  openBeam.SecondaryBreakIndices.push(noteIndex);
                  this.lastSecondaryBreak = { beam: openBeam, noteIndex, level: numberOf(mainBeamNode[i]) };
                }
                break;
              }
            }
          }
          this.breakBetweenOpposingHooks(openBeam, sortedBeamNodes);
          // const lastBeamNote: Note = openBeam.Notes.last();
          // const graceStatusChanged: boolean = (lastBeamNote?.IsCueNote || lastBeamNote?.IsGraceNote) !== (note.IsCueNote) || (note.IsGraceNote);
          if (currentBeamTag === "end") {
            this.endBeam();
          }
        }
      }
    } catch (e) {
      const errorMsg: string = ITextTranslation.translateText(
        "ReaderErrorMessages/BeamError", "Error while reading beam."
      );
      this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
      throw new MusicSheetReadingException("", e);
    }
  }

  /** The last of the SecondaryBreakIndices read, and the beam level that ended there. */
  private lastSecondaryBreak: { beam: Beam, noteIndex: number, level: number };

  /** A third or higher beam level that ends because the next note is longer (a 32nd after 64ths) breaks nothing: it has no
   *  line to go on, and the levels under it continue. The break stopped those too, so the 32nd got hooks of its own
   *  (Vieuxtemps, Capriccio Op. 55 m1, m25). Only where the next note (of the given beam levels) begins the level again are
   *  the notes subdivided. */
  private dropNeedlessSecondaryBreak(openBeam: Beam, levelsOfNextNote: number[]): void {
    const last: { beam: Beam, noteIndex: number, level: number } = this.lastSecondaryBreak;
    if (last?.beam === openBeam && last.level > 2 && !levelsOfNextNote.includes(last.level) &&
        last.noteIndex === openBeam.Notes.length - 2) {
      openBeam.SecondaryBreakIndices.pop();
    }
    this.lastSecondaryBreak = undefined;
  }

  /** The last note read with a beam level that is a backward hook inside a continuing beam, and the lowest such level. */
  private lastBackwardHook: { beam: Beam, noteIndex: number, level: number };

  /** Two notes next to each other in a beam, the first with a backward hook and the second with a forward hook, are not
   *  joined by the second beam level: each has its own short beam, pointing away from the other (an 8th, two 16ths and an
   *  8th). VexFlow joins neighbouring notes of the same length, so the beam's secondary levels are broken between them,
   *  as where the first of the two ends the level (see createBeam()).
   *  In the same way a level whose backward hook is followed by a line that the next note begins: the hook stays a hook,
   *  and only that level and the ones above it break (Bach, Violin Sonata No. 2 BWV 1003, Grave m5: a 16th, then a 32nd
   *  with a third-level hook and three more 32nds with a line of their own; the hook ran on into it). */
  private breakBetweenOpposingHooks(openBeam: Beam, beamNodes: IXmlElement[]): void {
    const noteIndex: number = openBeam.Notes.length - 1;
    const last: { beam: Beam, noteIndex: number, level: number } = this.lastBackwardHook;
    this.lastBackwardHook = undefined;
    const levelOf: (beamNode: IXmlElement) => number = beamNode => parseInt(beamNode.attribute("number")?.value ?? "1", 10);
    if (last?.beam === openBeam && last.noteIndex === noteIndex - 1) {
      const next: string = beamNodes.find(beamNode => levelOf(beamNode) === last.level)?.value;
      if (next === "forward hook" || next === "begin") {
        if (last.level === 2) {
          openBeam.SecondaryBreakIndices.push(last.noteIndex);
        } else {
          openBeam.LevelBreaks.push({ noteIndex: last.noteIndex, level: last.level });
        }
      }
    }
    if (beamNodes[0].value !== "continue") {
      return;
    }
    const hooks: number[] = beamNodes.filter(beamNode => beamNode.value === "backward hook").map(levelOf).filter(level => level > 1);
    if (hooks.length > 0) {
      this.lastBackwardHook = { beam: openBeam, noteIndex, level: Math.min(...hooks) };
    }
  }

  private endBeam(): void {
    this.openBeams.pop(); // pop the last open beam from the stack. the latest openBeam will be the one before that now
    this.beamNumberOffset = Math.max(0, this.beamNumberOffset - 1);
  }

  /**
   * Check for open [[Beam]]s at end of [[SourceMeasure]] and closes them explicity.
   */
  /** Appends to openBeam (begun, its end not read yet) the beams read without a begin (orphanBeams) that follow it in
   *  time, each starting where the beam's last note ends. True when one was merged: the orphan was closed by its end,
   *  so the beam is complete. */
  private mergeOrphanBeams(openBeam: Beam): boolean {
    if (this.orphanBeams.indexOf(openBeam) >= 0) {
      return false;
    }
    let merged: boolean = false;
    while (this.orphanBeams.length > 0) {
      const last: Note = CollectionUtil.last(openBeam.Notes);
      const lastTimestamp: Fraction = last.ParentStaffEntry?.Timestamp;
      if (!lastTimestamp) {
        break;
      }
      const next: Fraction = Fraction.plus(lastTimestamp, last.Length);
      let following: Beam = undefined;
      for (const orphan of this.orphanBeams) {
        if (orphan.Notes.length === 0 || this.openBeams.indexOf(orphan) >= 0) {
          continue;
        }
        const timestamp: Fraction = orphan.Notes[0].ParentStaffEntry?.Timestamp;
        if (timestamp?.Equals(next)) {
          following = orphan;
          break;
        }
      }
      if (!following) {
        break;
      }
      const offset: number = openBeam.Notes.length;
      for (const note of following.ExtendedNoteList) {
        if (following.Notes.indexOf(note) >= 0) {
          openBeam.addNoteToBeam(note);
        } else {
          openBeam.ExtendedNoteList.push(note);
        }
      }
      for (const index of following.SecondaryBreakIndices) {
        openBeam.SecondaryBreakIndices.push(index + offset);
      }
      for (const levelBreak of following.LevelBreaks) {
        openBeam.LevelBreaks.push({ noteIndex: levelBreak.noteIndex + offset, level: levelBreak.level });
      }
      this.orphanBeams.splice(this.orphanBeams.indexOf(following), 1);
      merged = true;
    }
    return merged;
  }

  private handleOpenBeam(): void {
    const openBeam: Beam = CollectionUtil.getLastElement(this.openBeams);
    if (openBeam.Notes.length === 0) {
      // TODO why is there such a beam? sample: test_percussion_display_step_from_xml
      this.endBeam(); // otherwise beamLastNote.ParentStaffEntry will throw an undefined error
      return;
    }
    if (this.mergeOrphanBeams(openBeam)) {
      this.endBeam();
      return;
    }
    if (openBeam.Notes.length === 1) {
      const beamNote: Note = openBeam.Notes[0];
      beamNote.NoteBeam = undefined;
      this.endBeam();
      return;
    }
    if (this.currentNote === CollectionUtil.last(openBeam.Notes)) {
      this.endBeam();
    } else {
      const beamLastNote: Note = CollectionUtil.last(openBeam.Notes);
      const beamLastNoteStaffEntry: SourceStaffEntry = beamLastNote.ParentStaffEntry;
      const horizontalIndex: number = this.currentMeasure.getVerticalContainerIndexByTimestamp(beamLastNoteStaffEntry.Timestamp);
      const verticalIndex: number = beamLastNoteStaffEntry.VerticalContainerParent.StaffEntries.indexOf(beamLastNoteStaffEntry);
      if (horizontalIndex < this.currentMeasure.VerticalSourceStaffEntryContainers.length - 1) {
        const nextStaffEntry: SourceStaffEntry = this.currentMeasure
          .VerticalSourceStaffEntryContainers[horizontalIndex + 1]
          .StaffEntries[verticalIndex];
        if (nextStaffEntry) {
          for (let idx: number = 0, len: number = nextStaffEntry.VoiceEntries.length; idx < len; ++idx) {
            const voiceEntry: VoiceEntry = nextStaffEntry.VoiceEntries[idx];
            if (voiceEntry.ParentVoice === this.voice) {
              const candidateNote: Note = voiceEntry.Notes[0]; // undefined if the entry's note was left out as erroneous
              // a note in a beam of its own isn't the open beam's end: it would be in both beams
              //   (Saint-Saëns, Violin Concerto No. 3 I m565: eighths beamed 3 + 3, the first beam without an end)
              if (candidateNote && !candidateNote.NoteBeam && candidateNote.Length.lte(new Fraction(1, 8))) {
                CollectionUtil.getLastElement(this.openBeams).addNoteToBeam(candidateNote);
                this.endBeam();
              } else {
                this.endBeam();
              }
            }
          }
        }
      } else {
        this.endBeam();
      }
    }
  }

  /**
   * Create a [[Tuplet]].
   * @param node
   * @param tupletNodeList
   * @returns {number}
   */
  private addTuplet(node: IXmlElement, tupletNodeList: IXmlElement[]): number {
    let bracketed: boolean = false; // true if bracket=yes given, otherwise false
    let bracketedXmlValue: boolean = undefined; // Exact xml bracket value given: true for bracket=yes, false for bracket=no, undefined if not given.
    // TODO refactor this to not duplicate lots of code for the cases tupletNodeList.length == 1 and > 1
    if (tupletNodeList !== undefined && tupletNodeList.length > 1) {
      let timeModNode: IXmlElement = node.element("time-modification");
      if (timeModNode) {
        timeModNode = timeModNode.element("actual-notes");
      }
      const tupletNodeListArr: IXmlElement[] = tupletNodeList;
      for (let idx: number = 0, len: number = tupletNodeListArr.length; idx < len; ++idx) {
        const tupletNode: IXmlElement = tupletNodeListArr[idx];
        if (tupletNode !== undefined && tupletNode.attributes()) {
          const bracketAttr: Attr = tupletNode.attribute("bracket");
          if (bracketAttr && bracketAttr.value === "yes") {
            bracketed = true;
            bracketedXmlValue = true;
          } else if (bracketAttr && bracketAttr.value === "no") {
            bracketedXmlValue = false;
          }
          let ratioed: boolean = this.musicSheet.Rules.TupletsRatioed;
          const showNumberAttr: Attr = tupletNode.attribute("show-number");
          if (showNumberAttr && showNumberAttr.value === "both" && this.musicSheet.Rules.TupletsRatioedUseXMLValue) {
            ratioed = true;
          }

          const showNumberNoneGiven: boolean = this.readShowNumberNoneGiven(tupletNode);
          const showNumberActualGiven: boolean = this.readShowNumberActualGiven(tupletNode);

          const type: Attr = tupletNode.attribute("type");
          if (type && type.value === "start") {
            let tupletNumber: number = 1;
            if (tupletNode.attribute("number")) {
              tupletNumber = parseInt(tupletNode.attribute("number").value, 10);
            }
            let tupletLabelNumber: number = 0;
            if (timeModNode) {
              tupletLabelNumber = parseInt(timeModNode.value, 10);
              if (isNaN(tupletLabelNumber)) {
                const errorMsg: string = ITextTranslation.translateText(
                  "ReaderErrorMessages/TupletNoteDurationError", "Invalid tuplet note duration."
                );
                this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
                throw new MusicSheetReadingException(errorMsg, undefined);
              }
            }
            // an explicit <tuplet-actual><tuplet-number> overrides the time-modification number (nested tuplets)
            const tupletActualNumber: number = this.readTupletActualNumber(tupletNode);
            if (tupletActualNumber > 0) {
              tupletLabelNumber = tupletActualNumber;
            }

            const tuplet: Tuplet = new Tuplet(tupletLabelNumber, bracketed);
            tuplet.Ratioed = ratioed;
            tuplet.BracketedXmlValue = bracketedXmlValue;
            tuplet.ShowNumberNoneGivenInXml = showNumberNoneGiven;
            tuplet.ShowNumberActualGivenInXml = showNumberActualGiven;
            tuplet.CurvedBracket = this.readCurvedBracket(tupletNode);
            //Default to above
            tuplet.tupletLabelNumberPlacement = PlacementEnum.Above;
            //If we ever encounter a placement attribute for this tuplet, should override.
            //Even previous placement attributes for the tuplet
            const placementAttr: Attr = tupletNode.attribute("placement");
            if (placementAttr) {
              if (placementAttr.value === "below") {
                tuplet.tupletLabelNumberPlacement = PlacementEnum.Below;
              }
              tuplet.PlacementFromXml = true;
            }
            if (this.tupletDict[tupletNumber]) {
              delete this.tupletDict[tupletNumber];
              if (Object.keys(this.tupletDict).length === 0) {
                this.openTupletNumber = 0;
              } else if (Object.keys(this.tupletDict).length > 1) {
                this.openTupletNumber--;
              }
            }
            this.tupletDict[tupletNumber] = tuplet;
            const subnotelist: Note[] = [];
            subnotelist.push(this.currentNote);
            tuplet.Notes.push(subnotelist);
            tuplet.Fractions.push(this.getTupletNoteDurationFromType(node));
            this.linkNoteToTuplet(this.currentNote, tuplet);
            this.openTupletNumber = tupletNumber;
          } else if (type.value === "stop") {
            let tupletNumber: number = 1;
            if (tupletNode.attribute("number")) {
              tupletNumber = parseInt(tupletNode.attribute("number").value, 10);
            }
            const tuplet: Tuplet = this.tupletDict[tupletNumber];
            if (tuplet) {
              const placementAttr: Attr = tupletNode.attribute("placement");
              if (placementAttr) {
                if (placementAttr.value === "below") {
                  tuplet.tupletLabelNumberPlacement = PlacementEnum.Below;
                }  else {
                  tuplet.tupletLabelNumberPlacement = PlacementEnum.Above;
                }
                tuplet.PlacementFromXml = true;
              }
              // Two notations on one note open and close the same group.
              if (tuplet.Notes.length !== 1 || !tuplet.Notes[0].includes(this.currentNote)) {
                tuplet.Notes.push([this.currentNote]);
                tuplet.Fractions.push(this.getTupletNoteDurationFromType(node));
              }
              //If our placement hasn't been from XML, check all the notes in the tuplet
              //Search for the first non-rest and use it's stem direction
              if (!tuplet.PlacementFromXml) {
                let foundNonRest: boolean = false;
                for (const subList of tuplet.Notes) {
                  for (const note of subList) {
                    if (!note.isRest()) {
                      if(note.StemDirectionXml === StemDirectionType.Down) {
                        tuplet.tupletLabelNumberPlacement = PlacementEnum.Below;
                      } else {
                        tuplet.tupletLabelNumberPlacement = PlacementEnum.Above;
                      }
                      foundNonRest = true;
                      break;
                    }
                  }
                  if (foundNonRest) {
                    break;
                  }
                }
              }
              this.linkNoteToTuplet(this.currentNote, tuplet);
              delete this.tupletDict[tupletNumber];
              if (Object.keys(this.tupletDict).length === 0) {
                this.openTupletNumber = 0;
              } else if (Object.keys(this.tupletDict).length > 1) {
                this.openTupletNumber--;
              }
            }
          }
        }
      }
    } else if (tupletNodeList[0]) {
      const n: IXmlElement = tupletNodeList[0];
      if (n.hasAttributes) {
        const type: string = n.attribute("type").value;
        let tupletnumber: number = 1;
        if (n.attribute("number")) {
          tupletnumber = parseInt(n.attribute("number").value, 10);
        }
        const noTupletNumbering: boolean = isNaN(tupletnumber);
        const showNumberNoneGiven: boolean = this.readShowNumberNoneGiven(n);
        const showNumberActualGiven: boolean = this.readShowNumberActualGiven(n);

        const bracketAttr: Attr = n.attribute("bracket");
        if (bracketAttr && bracketAttr.value === "yes") {
          bracketed = true;
          bracketedXmlValue = true;
        } else if (bracketAttr && bracketAttr.value === "no") {
          bracketedXmlValue = false;
        }
        let ratioed: boolean = this.musicSheet.Rules.TupletsRatioed;
        const showNumberAttr: Attr = n.attribute("show-number");
        if (showNumberAttr && showNumberAttr.value === "both" && this.musicSheet.Rules.TupletsRatioedUseXMLValue) {
          ratioed = true;
        }
        if (type === "start") {
          let tupletLabelNumber: number = 0;
          let timeModNode: IXmlElement = node.element("time-modification");
          if (timeModNode) {
            timeModNode = timeModNode.element("actual-notes");
          }
          if (timeModNode) {
            tupletLabelNumber = parseInt(timeModNode.value, 10);
            if (isNaN(tupletLabelNumber)) {
              const errorMsg: string = ITextTranslation.translateText(
                "ReaderErrorMessages/TupletNoteDurationError", "Invalid tuplet note duration."
              );
              this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
              throw new MusicSheetReadingException(errorMsg);
            }

          }
          // an explicit <tuplet-actual><tuplet-number> overrides the time-modification number (nested tuplets)
          const tupletActualNumber: number = this.readTupletActualNumber(n);
          if (tupletActualNumber > 0) {
            tupletLabelNumber = tupletActualNumber;
          }
          if (noTupletNumbering) {
            this.openTupletNumber++;
            tupletnumber = this.openTupletNumber;
          }
          let tuplet: Tuplet = this.tupletDict[tupletnumber];
          if (!tuplet) {
            tuplet = this.tupletDict[tupletnumber] = new Tuplet(tupletLabelNumber, bracketed);
            tuplet.Ratioed = ratioed;
            tuplet.BracketedXmlValue = bracketedXmlValue;
            tuplet.ShowNumberNoneGivenInXml = showNumberNoneGiven;
            tuplet.ShowNumberActualGivenInXml = showNumberActualGiven;
            tuplet.CurvedBracket = this.readCurvedBracket(n);
            //Default to above
            tuplet.tupletLabelNumberPlacement = PlacementEnum.Above;
          }
          //If we ever encounter a placement attribute for this tuplet, should override.
          //Even previous placement attributes for the tuplet
          const placementAttr: Attr = n.attribute("placement");
          if (placementAttr) {
            if (placementAttr.value === "below") {
              tuplet.tupletLabelNumberPlacement = PlacementEnum.Below;
            } else {
              //Just in case
              tuplet.tupletLabelNumberPlacement = PlacementEnum.Above;
            }
            tuplet.PlacementFromXml = true;
          }
          const subnotelist: Note[] = [];
          subnotelist.push(this.currentNote);
          tuplet.Notes.push(subnotelist);
          tuplet.Fractions.push(this.getTupletNoteDurationFromType(node));
          this.linkNoteToTuplet(this.currentNote, tuplet);
          this.openTupletNumber = tupletnumber;
        } else if (type === "stop") {
          if (noTupletNumbering) {
            tupletnumber = this.openTupletNumber;
          }
          const tuplet: Tuplet = this.tupletDict[this.openTupletNumber];
          if (tuplet) {
            const placementAttr: Attr = n.attribute("placement");
            if (placementAttr) {
              if (placementAttr.value === "below") {
                tuplet.tupletLabelNumberPlacement = PlacementEnum.Below;
              } else {
                tuplet.tupletLabelNumberPlacement = PlacementEnum.Above;
              }
              tuplet.PlacementFromXml = true;
            }
            // A start and stop on this same note contribute just one duration.
            const sameNote = tuplet.Notes.length === 1 && tuplet.Notes[0].includes(this.currentNote);
            if (!sameNote) {
              tuplet.Notes.push([this.currentNote]);
              tuplet.Fractions.push(this.getTupletNoteDurationFromType(node));
            }
            //If our placement hasn't been from XML, check all the notes in the tuplet
            //Search for the first non-rest and use it's stem direction
            if (!tuplet.PlacementFromXml) {
              let foundNonRest: boolean = false;
              for (const subList of tuplet.Notes) {
                for (const note of subList) {
                  if (!note.isRest()) {
                    if(note.StemDirectionXml === StemDirectionType.Down) {
                      tuplet.tupletLabelNumberPlacement = PlacementEnum.Below;
                    } else {
                      tuplet.tupletLabelNumberPlacement = PlacementEnum.Above;
                    }
                    foundNonRest = true;
                    break;
                  }
                }
                if (foundNonRest) {
                  break;
                }
              }
            }
            this.linkNoteToTuplet(this.currentNote, tuplet);
            if (Object.keys(this.tupletDict).length === 0) {
              this.openTupletNumber = 0;
            } else if (Object.keys(this.tupletDict).length > 1) {
              this.openTupletNumber--;
            }
            delete this.tupletDict[tupletnumber];
          }
        }
      }
    }
    // a note that (re)opens an inner tuplet is still part of any enclosing tuplet(s) that remain open: add it to them
    this.addCurrentNoteToOpenTuplets(node);
    return this.openTupletNumber;
  }

  private readShowNumberNoneGiven(tupletNode: IXmlElement): boolean {
    const showNumber: Attr = tupletNode.attribute("show-number");
    if (showNumber?.value) {
      if (showNumber.value === "none") {
        return true;
      }
    }
    return false;
  }

  /** Whether <tuplet line-shape="curved"> is given: an arc for a bracket (see Tuplet.CurvedBracket). */
  private readCurvedBracket(tupletNode: IXmlElement): boolean {
    return tupletNode.attribute("line-shape")?.value === "curved";
  }

  /** `show-number="actual"` or `"both"` written explicitly (the attribute's default is also "actual",
   * but an absent attribute leaves the decision to the layout rules). */
  private readShowNumberActualGiven(tupletNode: IXmlElement): boolean {
    const showNumber: Attr = tupletNode.attribute("show-number");
    return showNumber?.value === "actual" || showNumber?.value === "both";
  }

  /**
   * This method handles the time-modification IXmlElement for the Tuplet case (tupletNotes not at begin/end of Tuplet).
   * @param noteNode
   */
  private handleTimeModificationNode(noteNode: IXmlElement): void {
    const openTupletKeys: string[] = Object.keys(this.tupletDict);
    if (openTupletKeys.length > 0) {
      try {
        // The note has a time-modification but no explicit tuplet start/stop: it continues all currently-open
        // tuplets. For nested tuplets there can be more than one (an inner tuplet inside an outer one).
        for (const key of openTupletKeys) {
          this.addCurrentNoteToTuplet(this.tupletDict[key], noteNode);
        }
        // NoteTuplet stays the innermost open tuplet (the others are reachable via NoteTuplets).
        if (this.tupletDict[this.openTupletNumber]) {
          this.currentNote.NoteTuplet = this.tupletDict[this.openTupletNumber];
        }
      } catch (ex) {
        const errorMsg: string = ITextTranslation.translateText(
          "ReaderErrorMessages/TupletNumberError", "Invalid tuplet number."
        );
        this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
        throw ex;
      }

    } else if (this.currentVoiceEntry.Notes.length > 0) {
      // a chord's note after the tuplet's stop note: in the tuplet of the chord's first note. In a part of the chord on another
      //   staff (continueChordInStaffEntry()), the voice entry's first note is the part's own, without the tuplet.
      const tuplet: Tuplet = this.chordPartTuplet ?? this.currentVoiceEntry.Notes[0].NoteTuplet;
      if (tuplet) {
        const notes: Note[] = CollectionUtil.last(tuplet.Notes);
        notes.push(this.currentNote);
        this.linkNoteToTuplet(this.currentNote, tuplet);
      }
    }
  }

  /** Record that the given note is part of the tuplet. Sets NoteTuplet (the innermost/primary tuplet) and adds
   *  the tuplet to the note's NoteTuplets list (which holds all tuplets a note belongs to, for nested tuplets). */
  private linkNoteToTuplet(note: Note, tuplet: Tuplet): void {
    note.NoteTuplet = tuplet;
    if (note.NoteTuplets.indexOf(tuplet) < 0) {
      note.NoteTuplets.push(tuplet);
    }
  }

  /** Add the current note to the given tuplet's note list (reusing the last sub-list for chords at the same
   *  timestamp, otherwise starting a new one) and add the tuplet to the note's NoteTuplets, without changing
   *  NoteTuplet. Used to add a note to enclosing/continuing tuplets when nesting. */
  private addCurrentNoteToTuplet(tuplet: Tuplet, noteNode: IXmlElement): void {
    const lastNoteList: Note[] = CollectionUtil.last(tuplet.Notes);
    let noteList: Note[];
    if (lastNoteList && lastNoteList[0]?.ParentVoiceEntry.Timestamp.Equals(this.currentVoiceEntry.Timestamp)) {
      noteList = lastNoteList; // same timestamp -> chord, reuse the sub-list
    } else {
      noteList = [];
      tuplet.Notes.push(noteList);
      tuplet.Fractions.push(this.getTupletNoteDurationFromType(noteNode));
    }
    if (noteList.indexOf(this.currentNote) < 0) {
      noteList.push(this.currentNote);
    }
    if (this.currentNote.NoteTuplets.indexOf(tuplet) < 0) {
      this.currentNote.NoteTuplets.push(tuplet);
    }
  }

  /** Add the current note to every still-open tuplet it isn't part of yet. For nested tuplets this adds a note
   *  to the enclosing (outer) tuplet(s) that are still open while it also starts/continues an inner tuplet. */
  private addCurrentNoteToOpenTuplets(noteNode: IXmlElement): void {
    for (const key of Object.keys(this.tupletDict)) {
      const openTuplet: Tuplet = this.tupletDict[key];
      if (openTuplet && this.currentNote.NoteTuplets.indexOf(openTuplet) < 0) {
        this.addCurrentNoteToTuplet(openTuplet, noteNode);
      }
    }
  }

  /** Read an explicit tuplet display number from <tuplet-actual><tuplet-number> if given (used for nested tuplets,
   *  where the cumulative time-modification actual-notes - e.g. 9 - differs from the number to show - e.g. 3). */
  private readTupletActualNumber(tupletNode: IXmlElement): number {
    const tupletActual: IXmlElement = tupletNode.element("tuplet-actual");
    if (tupletActual) {
      const tupletNumberElement: IXmlElement = tupletActual.element("tuplet-number");
      if (tupletNumberElement) {
        const parsed: number = parseInt(tupletNumberElement.value, 10);
        if (!isNaN(parsed)) {
          return parsed;
        }
      }
    }
    return 0;
  }

  private addTie(tieNodeList: IXmlElement[], measureStartAbsoluteTimestamp: Fraction, maxTieNoteFraction: Fraction, tieType: TieTypes): void {
    if (tieNodeList) {
      if (tieType === TieTypes.SIMPLE) {
        // <tied type="let-ring">: an open tie of the note alone, also next to a stop (a note tied into and then let ring)
        for (const tieNode of tieNodeList) {
          if (tieNode.attribute("type")?.value === "let-ring") {
            this.currentNote.LetRingDirection = this.getTieDirection(tieNode);
          }
        }
        tieNodeList = tieNodeList.filter(tieNode => tieNode.attribute("type")?.value !== "let-ring");
      }
      if (tieNodeList.length === 1) {
        const tieNode: IXmlElement = tieNodeList[0];
        if (tieNode !== undefined && tieNode.attributes()) {
          const tieDirection: PlacementEnum = this.getTieDirection(tieNode);

          const type: string = tieNode.attribute("type").value;
          try {
            if (type === "start") {
              // an open tie of the same pitch is kept (upstream deleted key -1 here, a no-op): another voice's
              //   tie of that pitch may still be open (Die Hochländer-Wittwe m72)
              const newTieNumber: number = this.getNextAvailableNumberForTie();
              const tie: Tie = new Tie(this.currentNote, tieType);
              this.openTieDict[newTieNumber] = tie;
              tie.TieNumber = newTieNumber;
              tie.TieDirection = tieDirection;
              tie.LineType = CurveLineType.read(tieNode);
              tie.TieDirectionXml = tieDirection;
            } else if (type === "stop") {
              const openTie: OpenTie = VoiceGenerator.findOpenTie(this.instrument, this.openTieDict, this.currentNote, measureStartAbsoluteTimestamp, true);
              if (openTie && VoiceGenerator.endsAtNote(openTie.tie, this.currentNote, measureStartAbsoluteTimestamp)) {
                openTie.tie.AddNote(this.currentNote);
                delete openTie.dict[openTie.key];
              } else {
                // (no start note in any voice either, e.g. at the start of a second ending, tied from the note before the first
                //   ending (#713): a simple tie is then drawn into the note, see Note.TieStopWithoutStartDirection)
                this.deferTieStop(this.currentNote, undefined, measureStartAbsoluteTimestamp,
                                  tieType === TieTypes.SIMPLE ? tieDirection : undefined);
              }
            }
          } catch (err) {
            const errorMsg: string = ITextTranslation.translateText("ReaderErrorMessages/TieError", "Error while reading tie.");
            this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
          }

        }
      } else if (tieNodeList.length === 2) { // stop+start
        const openTie: OpenTie = VoiceGenerator.findOpenTie(this.instrument, this.openTieDict, this.currentNote, measureStartAbsoluteTimestamp, true);
        if (openTie && VoiceGenerator.endsAtNote(openTie.tie, this.currentNote, measureStartAbsoluteTimestamp)) {
          const tie: Tie = openTie.tie;
          tie.AddNote(this.currentNote);
          for (const tieNode of tieNodeList) {
            const type: string = tieNode.attribute("type").value;
            if (type === "start") {
              const placement: PlacementEnum = this.getTieDirection(tieNode);
              tie.NoteIndexToTieDirection[tie.Notes.length - 1] = placement;
            }
          }
        } else {
          // nothing to stop in this voice (e.g. the note before a backward repeat, tied to the note that the repeat
          //   goes back to, and also marked as a tie end, or a tie from another voice): the start still starts a tie,
          //   and the stop looks for another voice's tie when the measure has been read
          let started: Tie = undefined;
          const startNode: IXmlElement = tieNodeList.find(tieNode => tieNode.attribute("type")?.value === "start");
          if (startNode) {
            this.addTie([startNode], measureStartAbsoluteTimestamp, maxTieNoteFraction, tieType);
            started = this.currentNote.NoteTie;
          }
          const stopNode: IXmlElement = tieNodeList.find(tieNode => tieNode.attribute("type")?.value === "stop");
          this.deferTieStop(this.currentNote, started, measureStartAbsoluteTimestamp,
                            stopNode && tieType === TieTypes.SIMPLE ? this.getTieDirection(stopNode) : undefined);
        }
      }
    }
  }

  /**
   * A tie stop that found no open tie of its own voice is matched with another voice's tie only after the whole
   * measure is read (PendingTieStops.resolve()): voices are read one after the other, so a note of an earlier-read
   * voice must not take the tie of a voice whose own stop comes later in the file (Schumann, Myrthen,
   * Die Hochländer-Wittwe m72-73). Without a queue (a generator outside an InstrumentReader) the stop is matched now.
   */
  private deferTieStop(note: Note, started: Tie, measureStart: Fraction, withoutStartDirection?: PlacementEnum): void {
    if (this.pendingTieStops) {
      this.pendingTieStops.add(note, this.openTieDict, started, measureStart, withoutStartDirection);
      return;
    }
    PendingTieStops.stopTie(this.instrument, this.openTieDict, note, started, measureStart, withoutStartDirection);
  }

  private getTieDirection(tieNode: IXmlElement): PlacementEnum {
    let tieDirection: PlacementEnum = PlacementEnum.NotYetDefined;
    // read tie direction/placement from XML
    const placementAttr: IXmlAttribute = tieNode.attribute("placement");
    if (placementAttr) {
      if (placementAttr.value === "above") {
        tieDirection = PlacementEnum.Above;
      } else if (placementAttr.value === "below") {
        tieDirection = PlacementEnum.Below;
      }
    }
    // tie direction can also be given like this:
    const orientationAttr: IXmlAttribute = tieNode.attribute("orientation");
    if (orientationAttr) {
      if (orientationAttr.value === "over") {
        tieDirection = PlacementEnum.Above;
      } else if (orientationAttr.value === "under") {
        tieDirection = PlacementEnum.Below;
      }
    }
    return tieDirection;
  }

  /**
   * Find the next free int (starting from 0) to use as key in TieDict.
   * @returns {number}
   */
  private getNextAvailableNumberForTie(): number {
    const keys: string[] = Object.keys(this.openTieDict);
    if (keys.length === 0) {
      return 1;
    }
    keys.sort((a, b) => (+a - +b)); // FIXME Andrea: test
    for (let i: number = 0; i < keys.length; i++) {
      if ("" + (i + 1) !== keys[i]) {
        return i + 1;
      }
    }
    return +(keys[keys.length - 1]) + 1;
  }

  /** Whether the tie's last note sounds up to the note. After a gap, another voice, read later, may hold the note in
   *  between (Joachim, Hebräische Melodien Op. 9 III m3-4: a half-note Bb3 of voice 1, tied to voice 2's quarter, tied to
   *  voice 1's chord): the stop waits for it (deferTieStop()), or the tie skipped that note. */
  private static endsAtNote(tie: Tie, note: Note, measureStart: Fraction): boolean {
    const last: Note = tie.Notes[tie.Notes.length - 1];
    return last.ParentVoiceEntry.IsGrace || note.ParentVoiceEntry.IsGrace ||
      !Fraction.plus(VoiceGenerator.absoluteTimestamp(last, measureStart), last.Length)
        .lt(VoiceGenerator.absoluteTimestamp(note, measureStart));
  }

  /**
   * The open tie that note (a tie stop) ends, among the open ties of all staves of the instrument (a tie can start in
   * one staff and end in the other: Schumann, Myrthen, Aus den hebräischen Gesängen m79-80, right-hand C4 half tied
   * to the left-hand C4 whole, different voices; each staff keeps its own openTieDict). A candidate has the note's
   * pitch (letter and octave, or tab string, else sounding pitch) and its last note is earlier than the note; at the
   * same time one of the two is a grace note (a grace note tied into its main note, or a main note into the grace
   * notes after it), never two notes of one chord (Basie, Straight Ahead m87, a cluster of B2 and Bb2 tied on chord
   * by chord). Among candidates: a last note sounding up to the note (endsAtNote()), then the same voice, then the same
   * staff, then the same pitch (letter,
   * alteration and octave) before the same letter and octave before the same sounding pitch, then the nearest last
   * note (one tie per held note: a stop does not skip a later tie of its voice), then ownDict first and the lowest
   * key (upstream's order). sameVoiceOnly keeps the ties whose last note is in the note's voice only. measureStart is the absolute
   * timestamp of the measure being read, whose SourceMeasure.AbsoluteTimestamp is set only after it is read.
   *
   * Upstream (and the fork before 10-07) took the first open tie of the pitch, the lowest key of the voice's own
   * staff: in Die Hochländer-Wittwe m73 right-hand voice 1's G3 eighth (stop+start), read before voice 2, continued
   * voice 2's G3 tie from m72 instead of its own G3 sixteenth's, and voice 2's G3 stop at the measure's start then
   * ended that tie too.
   */
  public static findOpenTie(instrument: Instrument, ownDict: { [_: number]: Tie }, note: Note, measureStart: Fraction,
                            sameVoiceOnly: boolean = false): OpenTie {
    const time: Fraction = VoiceGenerator.absoluteTimestamp(note, measureStart);
    const voiceId: number = note.ParentVoiceEntry.ParentVoice.VoiceId;
    const noteStaff: Staff = note.ParentStaffEntry?.ParentStaff;
    let best: OpenTie = undefined;
    let bestRank: number[] = undefined;
    const dicts: { [_: number]: Tie }[] = [ownDict];
    for (const staff of instrument.Staves) {
      if (staff.openTieDict !== ownDict) {
        dicts.push(staff.openTieDict);
      }
    }
    for (const dict of dicts) {
      const keys: number[] = Object.keys(dict).map(k => +k).sort((a, b) => a - b);
      for (const key of keys) {
        const tie: Tie = dict[key];
        if (!tie || tie.Notes.length === 0 || tie.Notes.includes(note)) {
          continue;
        }
        const pitchMatch: number = VoiceGenerator.tiePitchMatch(tie, note);
        if (pitchMatch === 0) {
          continue;
        }
        const last: Note = tie.Notes[tie.Notes.length - 1];
        const lastTime: Fraction = VoiceGenerator.absoluteTimestamp(last, measureStart);
        if (time.lt(lastTime) || (time.Equals(lastTime) && !last.ParentVoiceEntry.IsGrace && !note.ParentVoiceEntry.IsGrace)) {
          continue;
        }
        const sameVoice: boolean = last.ParentVoiceEntry.ParentVoice.VoiceId === voiceId;
        if (sameVoiceOnly && !sameVoice) {
          continue;
        }
        const sameStaff: boolean = last.ParentStaffEntry?.ParentStaff === noteStaff;
        const endsAtNote: boolean = VoiceGenerator.endsAtNote(tie, note, measureStart);
        const rank: number[] = [endsAtNote ? 1 : 0, sameVoice ? 1 : 0, sameStaff ? 1 : 0, pitchMatch, lastTime.RealValue];
        if (!bestRank || VoiceGenerator.rankAbove(rank, bestRank)) {
          best = { dict, key, tie };
          bestRank = rank;
        }
      }
    }
    return best;
  }

  private static rankAbove(a: number[], b: number[]): boolean {
    for (let i: number = 0; i < a.length; i++) {
      if (a[i] !== b[i]) {
        return a[i] > b[i];
      }
    }
    return false;
  }

  /** 3: the tie's pitch spelled as the note's (or the same tab string), 2: the same letter and octave (upstream's
   *  match, the alteration aside), 1: the same sounding pitch, 0: another pitch. */
  private static tiePitchMatch(tie: Tie, note: Note): number {
    if (tie.Pitch.FundamentalNote === note.Pitch.FundamentalNote && tie.Pitch.Octave === note.Pitch.Octave) {
      return tie.Pitch.getHalfTone() === note.Pitch.getHalfTone() ? 3 : 2;
    }
    const tieTabNote: TabNote = tie.Notes[0] as TabNote;
    if (tieTabNote.StringNumberTab !== undefined && tieTabNote.StringNumberTab === (note as TabNote).StringNumberTab) {
      return 3;
    }
    if (tie.Pitch.getHalfTone() === note.Pitch.getHalfTone()) {
      return 1;
    }
    return 0;
  }

  /** The note's absolute timestamp; measureStart for the measure being read (its AbsoluteTimestamp isn't set yet). */
  public static absoluteTimestamp(note: Note, measureStart: Fraction): Fraction {
    return Fraction.plus(note.SourceMeasure.AbsoluteTimestamp ?? measureStart, note.ParentStaffEntry?.Timestamp ?? new Fraction(0, 1));
  }

  /**
   * Calculate the normal duration of a [[Tuplet]] note.
   * @param xmlNode
   * @returns {any}
   */
  private getTupletNoteDurationFromType(xmlNode: IXmlElement): Fraction {
    if (xmlNode.element("type")) {
      const typeNode: IXmlElement = xmlNode.element("type");
      if (typeNode) {
        const type: string = typeNode.value;
        try {
          return NoteTypeHandler.getNoteDurationFromType(type);
        } catch (e) {
          const errorMsg: string = ITextTranslation.translateText("ReaderErrorMessages/NoteDurationError", "Invalid note duration.");
          this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
          throw new MusicSheetReadingException("", e);
        }

      }
    }
    return undefined;
  }
}

interface PendingTieStop {
  note: Note;
  ownDict: { [_: number]: Tie };
  started: Tie;
  measureStart: Fraction;
  /** see PendingTieStops.stopTie() */
  withoutStartDirection?: PlacementEnum;
  order: number;
}

/**
 * The tie stops read in a measure that found no open tie of their own voice (VoiceGenerator.deferTieStop()), matched
 * with the other voices' open ties by resolve() after the whole measure is read, earliest stop first.
 */
export class PendingTieStops {
  private stops: PendingTieStop[] = [];
  /** Gets the stops without an open tie, which may end a tie into a later ending. */
  public laterEndingCurves: LaterEndingCurves;

  public add(note: Note, ownDict: { [_: number]: Tie }, started: Tie, measureStart: Fraction, withoutStartDirection?: PlacementEnum): void {
    this.stops.push({ note, ownDict, started, measureStart, withoutStartDirection, order: this.stops.length });
  }

  public resolve(instrument: Instrument): void {
    if (this.stops.length === 0) {
      return;
    }
    const stops: PendingTieStop[] = this.stops.slice()
      .sort((a, b) => {
        const byTime: number = VoiceGenerator.absoluteTimestamp(a.note, a.measureStart)
          .CompareTo(VoiceGenerator.absoluteTimestamp(b.note, b.measureStart));
        return byTime !== 0 ? byTime : a.order - b.order;
      });
    this.stops = [];
    for (const stop of stops) {
      if (!PendingTieStops.stopTie(instrument, stop.ownDict, stop.note, stop.started, stop.measureStart, stop.withoutStartDirection) &&
          stop.withoutStartDirection !== undefined) {
        this.laterEndingCurves?.addTieStop(stop.note, stop.withoutStartDirection);
      }
    }
  }

  /** Ends the open tie the note stops (any voice). started is the tie the note started (a stop+start that found no
   *  tie of its voice): the tie found continues through it. withoutStartDirection is the XML direction of a simple
   *  tie's stop: without an open tie in any voice, the note is marked to get a tie drawn into it
   *  (Note.TieStopWithoutStartDirection, upstream #713). Returns whether there was an open tie. */
  public static stopTie(instrument: Instrument, ownDict: { [_: number]: Tie }, note: Note, started: Tie,
                        measureStart: Fraction, withoutStartDirection?: PlacementEnum): boolean {
    const openTie: OpenTie = VoiceGenerator.findOpenTie(instrument, ownDict, note, measureStart);
    if (!openTie) {
      if (!started && withoutStartDirection !== undefined) {
        note.TieStopWithoutStartDirection = withoutStartDirection;
      }
      return false;
    }
    const tie: Tie = openTie.tie;
    delete openTie.dict[openTie.key];
    if (!started) {
      tie.AddNote(note);
      return true;
    }
    const offset: number = tie.Notes.length;
    for (let i: number = 0; i < started.Notes.length; i++) {
      tie.AddNote(started.Notes[i]);
      const direction: PlacementEnum = started.NoteIndexToTieDirection[i];
      if (direction !== undefined) {
        tie.NoteIndexToTieDirection[offset + i] = direction;
      }
    }
    tie.NoteIndexToTieDirection[offset] = started.TieDirection;
    // the started tie, if still open, goes on as the found one
    for (const staff of instrument.Staves) {
      const dict: { [_: number]: Tie } = staff.openTieDict;
      for (const key of Object.keys(dict)) {
        if (dict[key] === started) {
          dict[key] = tie;
        }
      }
    }
    return true;
  }
}
