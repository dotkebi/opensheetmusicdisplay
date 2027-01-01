import { Staff } from "../../VoiceData/Staff";
import {ArticulationEnum, VoiceEntry} from "../../VoiceData/VoiceEntry";
import {IXmlAttribute, IXmlElement} from "../../../Common/FileIO/Xml";
import { log } from "../../../Common/Logging";
import {TechnicalInstruction, TechnicalInstructionType} from "../../VoiceData/Instructions/TechnicalInstruction";
import {OrnamentContainer, OrnamentEnum} from "../../VoiceData/OrnamentContainer";
import {PlacementEnum} from "../../VoiceData/Expressions/AbstractExpression";
import {AccidentalEnum} from "../../../Common/DataObjects/Pitch";
import { Articulation, breathMarkValueFromXml } from "../../VoiceData/Articulation";
import { Note } from "../../VoiceData/Note";
import { OtherTechnical } from "../../VoiceData/OtherTechnical";
import { EngravingRules } from "../../Graphical/EngravingRules";
import { MultiExpression } from "../../VoiceData/Expressions/MultiExpression";
import { SourceMeasure } from "../../VoiceData/SourceMeasure";
import { ContDynamicEnum, ContinuousDynamicExpression } from "../../VoiceData/Expressions/ContinuousExpressions";
export class ArticulationReader {
  private rules: EngravingRules;

  constructor(rules: EngravingRules) {
    this.rules = rules;
  }

  private getAccEnumFromString(input: string): AccidentalEnum {
    switch (input) {
      case "sharp":
      case "natural-sharp": // drawn as a natural and a sharp, see VexFlowConverter.ornamentAccidentals()
        return AccidentalEnum.SHARP;
      case "flat":
      case "natural-flat":
        return AccidentalEnum.FLAT;
      case "natural":
        return AccidentalEnum.NATURAL;
      case "double-sharp":
      case "sharp-sharp":
        return AccidentalEnum.DOUBLESHARP;
      case "double-flat":
      case "flat-flat":
        return AccidentalEnum.DOUBLEFLAT;
      case "triple-sharp":
        return AccidentalEnum.TRIPLESHARP;
      case "triple-flat":
        return AccidentalEnum.TRIPLEFLAT;
      case "quarter-sharp":
        return AccidentalEnum.QUARTERTONESHARP;
      case "quarter-flat":
        return AccidentalEnum.QUARTERTONEFLAT;
      case "three-quarters-sharp":
        return AccidentalEnum.THREEQUARTERSSHARP;
      case "three-quarters-flat":
        return AccidentalEnum.THREEQUARTERSFLAT;
      case "slash-quarter-sharp":
        return AccidentalEnum.SLASHQUARTERSHARP;
      case "slash-sharp":
        return AccidentalEnum.SLASHSHARP;
      case "slash-flat":
        return AccidentalEnum.SLASHFLAT;
      case "double-slash-flat":
        return AccidentalEnum.DOUBLESLASHFLAT;
      case "sori":
        return AccidentalEnum.SORI;
      case "koron":
        return AccidentalEnum.KORON;
      default:
        return AccidentalEnum.NONE;
    }
  }

  /**
   * This method adds an Articulation Expression to the currentVoiceEntry.
   * @param node
   * @param currentVoiceEntry
   */
  /** printObject false: the articulations of a `<notations print-object="no">`, kept for playback, not drawn.
   *  levelNode: the `<level>` of the articulations' `<notations>`; with parentheses="yes" a breath mark is drawn in
   *  parentheses, as an ornament (addOrnament()). */
  public addArticulationExpression(node: IXmlElement, currentVoiceEntry: VoiceEntry, printObject: boolean = true,
                                   levelNode: IXmlElement = undefined): void {
    if (node !== undefined && node.elements().length > 0) {
      // <detached-legato>, a tenuto line and a staccato dot as one element, is read as those two: the same marks as
      //   <staccato/><tenuto/> (Elgar, Cello Concerto Op.85 III m7; it was neither drawn nor played). Same as osmd-dart.
      const childNodes: {childNode: IXmlElement, childName: string}[] = [];
      for (const child of node.elements()) {
        for (const childName of child.name === "detached-legato" ? ["staccato", "tenuto"] : [child.name]) {
          childNodes.push({childNode: child, childName});
        }
      }
      for (const {childNode, childName} of childNodes) {
        let name: string = childName;
        try {
          // some Articulations appear in Xml separated with a "-" (eg strong-accent), we remove it for enum parsing
          name = name.replace("-", "");
          const articulationEnum: ArticulationEnum = ArticulationEnum[name];
          // an <other-articulation>/: a slanted stroke printed at the note (Hoffmeister, Viola Concerto in D, Grahl, I
          //   m216, under three sixteenths), drawn as that and without a meaning of its own: it changes nothing in the
          //   playback. Any other text isn't read. Same as osmd-dart.
          const isSlash: boolean = articulationEnum === ArticulationEnum.otherarticulation && childNode.value?.trim() === "/";
          if (isSlash || VoiceEntry.isSupportedArticulation(articulationEnum)) {
            let placement: PlacementEnum = PlacementEnum.NotYetDefined;
            const placementValue: string = childNode.attribute("placement")?.value;
            if (placementValue === "above") {
              placement = PlacementEnum.Above;
            } else if (placementValue === "below") {
              placement = PlacementEnum.Below;
            }
            const newArticulation: Articulation = new Articulation(articulationEnum, placement);
            newArticulation.printObject = printObject;
            if (isSlash) {
              newArticulation.value = "/";
            }
            // staccato should be first // necessary?
            if (name === "staccato") {
              if (currentVoiceEntry.Articulations.length > 0 &&
                currentVoiceEntry.Articulations[0].articulationEnum !== ArticulationEnum.staccato) {
                currentVoiceEntry.Articulations.splice(0, 0, newArticulation); // TODO can't this overwrite another articulation?
              }
            }
            else if (name === "breathmark") { // breath-mark
              if (placement === PlacementEnum.NotYetDefined) {
                newArticulation.placement = PlacementEnum.Above;
              }
              newArticulation.breathMark = breathMarkValueFromXml(childNode.value);
              newArticulation.parentheses = levelNode?.attribute("parentheses")?.value === "yes";
            }
            else if (name === "strongaccent") { // see name.replace("-", "") above
              const marcatoType: string = childNode?.attribute("type")?.value;
              if (marcatoType === "up") {
                newArticulation.articulationEnum = ArticulationEnum.marcatoup;
              } else if (marcatoType === "down") {
                newArticulation.articulationEnum = ArticulationEnum.marcatodown;
              }
            }
            else if (articulationEnum === ArticulationEnum.softaccent && printObject) {
              // The staff's index in the sheet (StaffLinkedExpressions): Staff.Id counts within the instrument, so the soft
              //   accent of a piano's upper staff was drawn on the first staff of the score (Schumann, Adagio und Allegro
              //   Op. 70 full score: the piano's <> above the horn). idInMusicSheet is only set after reading.
              const staff: Staff = currentVoiceEntry.ParentSourceStaffEntry.ParentStaff;
              const staffId: number = staff.ParentInstrument.GetMusicSheet.getGlobalStaffIndexOfFirstStaff(staff.ParentInstrument) +
                staff.Id - 1;
              if (placement === PlacementEnum.NotYetDefined) {
                placement = PlacementEnum.Above;
                if (staff.Id > 1) {
                  placement = PlacementEnum.Below;
                }
                // TODO place according to whether the corresponding note is higher (-> above) or lower (-> below)
                //   than the middle note line. Though this could be tricky at this stage of parsing.
              }
              const sourceMeasure: SourceMeasure = currentVoiceEntry.ParentSourceStaffEntry.VerticalContainerParent.ParentMeasure;
              const multi: MultiExpression = new MultiExpression(sourceMeasure, currentVoiceEntry.Timestamp);
              multi.StartingContinuousDynamic = new ContinuousDynamicExpression(
                ContDynamicEnum.crescendo,
                placement,
                staffId,
                sourceMeasure,
                -1
              );
              multi.StartingContinuousDynamic.IsStartOfSoftAccent = true;
              multi.StartingContinuousDynamic.StartMultiExpression = multi;
              multi.StartingContinuousDynamic.EndMultiExpression = multi;
              multi.EndingContinuousDynamic = new ContinuousDynamicExpression(
                ContDynamicEnum.diminuendo,
                placement,
                staffId,
                sourceMeasure,
                -1
              );
              multi.EndingContinuousDynamic.StartMultiExpression = multi;
              multi.EndingContinuousDynamic.EndMultiExpression = multi;
              sourceMeasure.StaffLinkedExpressions[staffId].push(multi);
            }

            // don't add the same articulation twice
            if (!currentVoiceEntry.hasArticulation(newArticulation)) {
              // (a caesura of a later <notations> than the note's fermata: see addFermata())
              const fermata: number = articulationEnum !== ArticulationEnum.caesura ? -1 :
                currentVoiceEntry.Articulations.findIndex(other => other.articulationEnum === ArticulationEnum.fermata);
              if (fermata >= 0) {
                currentVoiceEntry.Articulations.splice(fermata, 0, newArticulation);
              } else {
                currentVoiceEntry.Articulations.push(newArticulation);
              }
            }
          }
        } catch (ex) {
          const errorMsg: string = "Invalid note articulation.";
          log.debug("addArticulationExpression", errorMsg, ex);
          return;
        }
      }
    }
  }

  /**
   * This method add a Fermata to the currentVoiceEntry.
   * @param xmlNode
   * @param currentVoiceEntry
   * @param otherNotationNodes the `<other-notation>` elements of the fermata's `<notations>`: an empty pair of
   *   parentheses among them ("( )", on the fermata's side when it has a placement) puts the fermata in parentheses
   */
  public addFermata(xmlNode: IXmlElement, currentVoiceEntry: VoiceEntry, otherNotationNodes: IXmlElement[] = [],
                    overCaesura: boolean = false): void {
    // fermata appears as separate tag in XML
    let articulationEnum: ArticulationEnum = ArticulationEnum.fermata;
    if (xmlNode.attributes().length > 0 && xmlNode.attribute("type")) {
      if (xmlNode.attribute("type").value === "inverted") {
        articulationEnum = ArticulationEnum.invertedfermata;
      }
    }
    let placement: PlacementEnum = PlacementEnum.Above;
    if (xmlNode.attribute("placement")?.value === "below") {
      placement = PlacementEnum.Below;
    }
    // add to VoiceEntry
    const fermata: Articulation = new Articulation(articulationEnum, placement);
    const isBelow: boolean = articulationEnum === ArticulationEnum.invertedfermata || placement === PlacementEnum.Below;
    fermata.parentheses = otherNotationNodes.some(node => ArticulationReader.isEmptyParentheses(node, isBelow));
    // The model holds a fermata over the caesura in front of it, and the note's own fermata behind it (as every fermata was
    //   before the two were told apart: the OSB files of osmd_dart written until then keep their meaning).
    const caesura: number = overCaesura ?
      currentVoiceEntry.Articulations.findIndex(other => other.articulationEnum === ArticulationEnum.caesura) : -1;
    if (caesura >= 0) {
      currentVoiceEntry.Articulations.splice(caesura, 0, fermata);
    } else {
      currentVoiceEntry.Articulations.push(fermata);
    }
  }

  /** Whether an `<other-notation>` is an empty pair of parentheses, "( )" (white space between them, e.g. an
   *  ideographic space as wide as the sign they stand around), for the sign above or below its note. */
  public static isEmptyParentheses(node: IXmlElement, below: boolean): boolean {
    if (node.attribute("print-object")?.value === "no" || !/^\(\s*\)$/.test(node.value?.trim() ?? "")) {
      return false;
    }
    const type: string = node.attribute("type")?.value;
    if (type && type !== "single") {
      return false;
    }
    const placement: string = node.attribute("placement")?.value;
    return !placement || (placement === "below") === below;
  }

  /**
   * This method add a technical Articulation to the currentVoiceEntry.
   * @param technicalNode
   * @param currentVoiceEntry
   */
  public addTechnicalArticulations(technicalNode: IXmlElement, currentVoiceEntry: VoiceEntry, currentNote: Note): void {
    interface XMLElementToArticulationEnum {
      [xmlElement: string]: ArticulationEnum;
    }
    const xmlElementToArticulationEnum: XMLElementToArticulationEnum = {
      "bend": ArticulationEnum.bend,
      "down-bow": ArticulationEnum.downbow,
      "open-string": ArticulationEnum.naturalharmonic,
      "snap-pizzicato": ArticulationEnum.snappizzicato,
      "stopped": ArticulationEnum.lefthandpizzicato,
      "up-bow": ArticulationEnum.upbow,
      "harmonic": ArticulationEnum.naturalharmonic, // e.g. open hi-hat
      // fingering is special case
    };

    // Several bowings on one note (the bow changes of a long note) are kept as they are written, in their order: one
    //   <up-bow> and one <down-bow> were read, the up-bow always as the second (Haydn, Cello Concerto in D, Hob. VIIb:2 I
    //   m142: down, up, down, up over a trilled whole note). The other notes of a chord add none to the ones it has. As osmd-dart.
    const bowings: IXmlElement[] = technicalNode.elements().filter(node => node.name === "down-bow" || node.name === "up-bow");
    const severalBowings: boolean = bowings.length > 1 && !currentVoiceEntry.Articulations.some(other => other.isBowing);
    if (severalBowings) {
      for (const node of bowings) {
        const placement: string = node.attribute("placement")?.value;
        currentVoiceEntry.Articulations.push(new Articulation(xmlElementToArticulationEnum[node.name],
          placement === "above" ? PlacementEnum.Above : placement === "below" ? PlacementEnum.Below : undefined));
      }
    }

    for (const xmlArticulation in xmlElementToArticulationEnum) {
      if (!xmlElementToArticulationEnum.hasOwnProperty(xmlArticulation) ||
        severalBowings && (xmlArticulation === "down-bow" || xmlArticulation === "up-bow")) {
        continue;
      }
      const articulationEnum: ArticulationEnum = xmlElementToArticulationEnum[xmlArticulation];
      const nodes: IXmlElement[] = technicalNode.elements(xmlArticulation);
      // A harmonic with print-object="no" (its notes and their heads say it all) isn't drawn, as an articulation of a
      //   <notations print-object="no">; one that is drawn may be beside it. Same as osmd-dart.
      const isHidden: (node: IXmlElement) => boolean = (node: IXmlElement) =>
        xmlArticulation === "harmonic" && node.attribute("print-object")?.value === "no";
      for (const node of [nodes.find(other => !isHidden(other)), nodes.find(isHidden)]) {
        if (!node) {
          continue;
        }
        let placement: PlacementEnum; // set undefined by default, to not restrict placement
        if (node.attribute("placement")?.value === "above") {
          placement = PlacementEnum.Above;
        }
        if (node.attribute("placement")?.value === "below") {
          placement = PlacementEnum.Below;
        }
        const newArticulation: Articulation = new Articulation(articulationEnum, placement);
        newArticulation.printObject = !isHidden(node);
        // Each open string of a chord has its ring: two printed one over the other are two (Arends, Concertino op. 7 m143, G4 and
        //   D5). The harmonics of a chord keep sharing one. As osmd-dart.
        const isOpenStringOfChord: boolean = xmlArticulation === "open-string" && currentVoiceEntry.Notes.indexOf(currentNote) > 0;
        if (isOpenStringOfChord || !currentVoiceEntry.hasArticulation(newArticulation)) {
          currentVoiceEntry.Articulations.push(newArticulation);
        }
      }
    }

    // The fingerings and the thumb position sign (thumb-position: kept as the other-technical of its SMuFL glyph and drawn like a
    //   fingering, VexFlowThumbPositionGlyph), from the top down (see getFingeringMarks()), with the place of a harmonic
    //   or bow sign (an articulation, see above) among them. As osmd_dart.
    let lastFingering: TechnicalInstruction;
    const signs: Set<string> = new Set<string>();
    const marks: IXmlElement[] = this.getFingeringMarks(technicalNode);
    for (const node of marks) {
      if (this.isBowMark(node)) {
        // (also without fingerings here: they can be in another <technical> or at another note of the chord)
        const bow: OtherTechnical = new OtherTechnical(node.name === "down-bow" ? OtherTechnical.DownBow : OtherTechnical.UpBow, "",
                                                       this.getPlacement(node.attribute("placement")));
        bow.FingeringsAbove = this.countFingerings(currentVoiceEntry, currentNote);
        currentNote.OtherTechnicals.push(bow);
        continue;
      }
      const isThumb: boolean = node.name === "thumb-position";
      if (isThumb || this.isHarmonicMark(node)) {
        // (one thumb sign, and as many harmonic signs as articulations)
        const placement: PlacementEnum = this.getPlacement(node.attribute("placement"));
        const key: string = isThumb ? "thumb" : `${placement}`;
        if (!signs.has(key) && (isThumb || marks.length > 1)) {
          signs.add(key);
          const sign: OtherTechnical = new OtherTechnical(isThumb ? OtherTechnical.ThumbPosition : OtherTechnical.Harmonic, "", placement);
          sign.FingeringsAbove = this.countFingerings(currentVoiceEntry, currentNote);
          currentNote.OtherTechnicals.push(sign);
        }
        continue;
      }
      // <fingering substitution="yes">: the finger the fingering before it changes to on the held note. One fingering
      //   ("1 2" under an arc), not a second one stacked on the first.
      if (lastFingering && !lastFingering.substitution && node.attribute("substitution")?.value === "yes" && node.value?.trim()) {
        lastFingering.substitution = node.value.trim();
        continue;
      }
      // if there is more than one fingering: isBulkFingering = true in MusicSheetCalculator
      const currentTechnicalInstruction: TechnicalInstruction = this.createTechnicalInstruction(node, currentNote);
      lastFingering = currentTechnicalInstruction;
      currentTechnicalInstruction.type = TechnicalInstructionType.Fingering;
      const defaultY: number = Number.parseFloat(node.attribute("default-y")?.value);
      if (!Number.isNaN(defaultY)) {
        currentTechnicalInstruction.DefaultY = defaultY;
      }
      const relativeX: number = Number.parseFloat(node.attribute("relative-x")?.value);
      if (!Number.isNaN(relativeX) && this.rules.FingeringPositionFromXML) {
        currentTechnicalInstruction.RelativeX = relativeX / 10;
      }
      if (!currentNote.Fingering) {
        currentNote.Fingering = currentTechnicalInstruction;
      }
      currentVoiceEntry.TechnicalInstructions.push(currentTechnicalInstruction);
    }
    const nodeString: IXmlElement = technicalNode.element("string");
    if (nodeString) {
      const currentTechnicalInstruction: TechnicalInstruction = this.createTechnicalInstruction(nodeString, currentNote);
      currentTechnicalInstruction.type = TechnicalInstructionType.String;
      currentNote.StringInstruction = currentTechnicalInstruction;
      currentVoiceEntry.TechnicalInstructions.push(currentTechnicalInstruction);
    }
    // other-technical: kept on the note by its SMuFL name and text. Only keyboard hand brackets and the thumb position are
    //   drawn (see OtherTechnical).
    for (const nodeOther of technicalNode.elements("other-technical")) {
      const smufl: string = nodeOther.attribute("smufl")?.value || undefined;
      const text: string = nodeOther.value?.trim() ?? "";
      if (smufl === undefined && text === "") {
        continue;
      }
      currentNote.OtherTechnicals.push(new OtherTechnical(smufl, text, this.getPlacement(nodeOther.attribute("placement"))));
    }
  }

  private countFingerings(voiceEntry: VoiceEntry, note: Note): number {
    return voiceEntry.TechnicalInstructions.filter((instruction: TechnicalInstruction) =>
      instruction.type === TechnicalInstructionType.Fingering && instruction.sourceNote === note).length;
  }

  private isBowMark(node: IXmlElement): boolean {
    return node.name === "down-bow" || node.name === "up-bow";
  }

  private isHarmonicMark(node: IXmlElement): boolean {
    return node.name === "harmonic" || node.name === "open-string";
  }

  /** The `<fingering>`s, `<thumb-position>`s and printed harmonic and bow signs of a `<technical>` from the top down: in document
   *  order, unless the relative-y (without a default-y) of one that isn't a bow puts it higher than another one that isn't. A bow
   *  keeps its place in the document: the relative-y of the marks beside it only orders those (Popper, High School of Cello
   *  Playing Op. 73, No. 24 m54: up-bow, harmonic, fingering relative-y="12" is the bow over the "2" over the ring). */
  private getFingeringMarks(technicalNode: IXmlElement): IXmlElement[] {
    const nodes: IXmlElement[] = technicalNode.elements();
    const marks: IXmlElement[] = this.getFingeringMarksWithoutBows(nodes);
    let before: number = 0; // the marks before a bow in the document
    const seen: Set<string> = new Set<string>(); // (the first bow of its name is the articulation)
    for (const node of nodes) {
      if (this.isBowMark(node)) {
        if (node.attribute("print-object")?.value !== "no" && !seen.has(node.name)) {
          marks.splice(before++, 0, node);
        }
        seen.add(node.name);
      } else if (marks.includes(node)) {
        before++;
      }
    }
    return marks;
  }

  private getFingeringMarksWithoutBows(nodes: IXmlElement[]): IXmlElement[] {
    const seen: Set<string> = new Set<string>(); // (the first harmonic of its name is the articulation, see addTechnicalArticulations())
    const marks: IXmlElement[] = nodes.filter((node: IXmlElement) => {
      if (!this.isHarmonicMark(node)) {
        return node.name === "fingering" || node.name === "thumb-position";
      }
      const isFirst: boolean = node.attribute("print-object")?.value !== "no" && !seen.has(node.name);
      if (isFirst) {
        seen.add(node.name);
      }
      return isFirst;
    });
    const relativeY: (node: IXmlElement) => number = (node: IXmlElement) => Number.parseFloat(node.attribute("relative-y")?.value);
    if (marks.length < 2 || marks.every((node: IXmlElement) => Number.isNaN(relativeY(node))) ||
        marks.some((node: IXmlElement) => node.attribute("default-y") || node.attribute("substitution")?.value === "yes")) {
      return marks;
    }
    return marks.sort((a: IXmlElement, b: IXmlElement) => (relativeY(b) || 0) - (relativeY(a) || 0)); // (stable)
  }

  private createTechnicalInstruction(stringOrFingeringNode: IXmlElement, note: Note): TechnicalInstruction {
    const technicalInstruction: TechnicalInstruction = new TechnicalInstruction();
    technicalInstruction.sourceNote = note;
    technicalInstruction.value = stringOrFingeringNode.value;
    const placement: Attr = stringOrFingeringNode.attribute("placement");
    if (this.rules.FingeringPositionFromXML) {
      technicalInstruction.placement = this.getPlacement(placement);
    }
    return technicalInstruction;
  }

  private getPlacement(placementAttr: Attr, defaultPlacement: PlacementEnum = PlacementEnum.NotYetDefined): PlacementEnum {
    if (defaultPlacement !== PlacementEnum.NotYetDefined) { // usually from EngravingRules
      return defaultPlacement;
    }
    if (placementAttr) {
      switch (placementAttr.value) {
        case "above":
          return PlacementEnum.Above;
        case "below":
          return PlacementEnum.Below;
        case "left": // not valid in MusicXML 3.1
          return PlacementEnum.Left;
        case "right": // not valid in MusicXML 3.1
          return PlacementEnum.Right;
        default:
          return PlacementEnum.NotYetDefined;
      }
    } else {
      return PlacementEnum.NotYetDefined;
    }
  }

  /**
   * This method adds an Ornament to the currentVoiceEntry.
   * @param ornamentsNode
   * @param currentVoiceEntry
   * @param levelNode the <level> of the ornaments' <notations>: with parentheses="yes" or bracket="yes", the ornament is
   *   drawn enclosed (MusicXML 4.0: the editorial level of all the notations in that <notations>)
   */
  public addOrnament(ornamentsNode: IXmlElement, currentVoiceEntry: VoiceEntry, levelNode?: IXmlElement): void {
    if (ornamentsNode) {
      let ornament: OrnamentContainer = undefined;

      interface XMLElementToOrnamentEnum {
        [xmlElement: string]: OrnamentEnum;
      }
      const elementToOrnamentEnum: XMLElementToOrnamentEnum = {
        "delayed-inverted-turn": OrnamentEnum.DelayedInvertedTurn,
        "delayed-turn": OrnamentEnum.DelayedTurn,
        "inverted-mordent": OrnamentEnum.InvertedMordent,
        "inverted-turn": OrnamentEnum.InvertedTurn,
        "mordent": OrnamentEnum.Mordent,
        "trill-mark": OrnamentEnum.Trill,
        "turn": OrnamentEnum.Turn,
        // further ornaments are not yet supported by MusicXML (3.1).
      };

      let ornamentNode: IXmlElement = undefined;
      for (const ornamentElement in elementToOrnamentEnum) {
        if (!elementToOrnamentEnum.hasOwnProperty(ornamentElement)) {
          continue;
        }
        const node: IXmlElement = ornamentsNode.element(ornamentElement);
        if (node) {
          ornamentNode = node;
          ornament = new OrnamentContainer(elementToOrnamentEnum[ornamentElement]);
          const trillStep: string = node.attribute("trill-step")?.value;
          if (trillStep === "half" || trillStep === "whole") {
            ornament.TrillStep = trillStep;
          }
          const placementAttr: Attr = node.attribute("placement");
          if (placementAttr) {
            const placementString: string = placementAttr.value;
            // a wavy line is drawn above the staff unless it is written below: an ornament that starts one stays with it
            const startsWavyLineAbove: boolean = ornamentsNode.elements("wavy-line").some(
              (wavyLine: IXmlElement) => wavyLine.attribute("type")?.value === "start" && wavyLine.attribute("placement")?.value !== "below");
            if (placementString === "below" && !startsWavyLineAbove) {
              ornament.placement = PlacementEnum.Below;
            }
          }
        }
      }
      if (ornament) {
        const accidentalsList: IXmlElement[] = ornamentsNode.elements("accidental-mark");
        if (accidentalsList) {
          let accidental: AccidentalEnum = AccidentalEnum.NONE;
          const accidentalsListArr: IXmlElement[] = accidentalsList;
          for (let idx: number = 0, len: number = accidentalsListArr.length; idx < len; ++idx) {
            let placement: PlacementEnum = PlacementEnum.Below;
            const accidentalNode: IXmlElement = accidentalsListArr[idx];
            const accidentalXml: string = accidentalNode.value;
            accidental = this.getAccEnumFromString(accidentalXml);
            let text: string;
            const placementAttr: IXmlAttribute = accidentalNode.attribute("placement");
            if (accidentalNode.hasAttributes && placementAttr) {
              text = placementAttr.value;
              if (text === "above") {
                placement = PlacementEnum.Above;
              } else if (text === "below") {
                placement = PlacementEnum.Below;
              }
            }
            if (placement === PlacementEnum.Above) {
              if (accidental !== AccidentalEnum.NONE) {
                ornament.UpperMarks.push({ accidental, xml: accidentalXml });
              }
              ornament.AccidentalAbove = accidental;
              ornament.AccidentalAboveXml = accidentalXml;
              ornament.accidentalAboveParentheses = accidentalNode.attribute("parentheses")?.value === "yes";
            } else if (placement === PlacementEnum.Below) {
              if (accidental !== AccidentalEnum.NONE) {
                ornament.LowerMarks.push({ accidental, xml: accidentalXml });
              }
              ornament.AccidentalBelow = accidental;
              ornament.AccidentalBelowXml = accidentalXml;
              ornament.accidentalBelowParentheses = accidentalNode.attribute("parentheses")?.value === "yes";
            }
          }
        }
        // (element() and elements() wrap the nodes anew: find the ornament's node among these by its name)
        const ornamentNodes: IXmlElement[] =
          ornamentsNode.elements().filter((node: IXmlElement) => elementToOrnamentEnum.hasOwnProperty(node.name));
        this.addStackedOrnament(ornament, ornamentNodes.find((node: IXmlElement) => node.name === ornamentNode.name),
          ornamentNodes, (node: IXmlElement) => elementToOrnamentEnum[node.name]);
        if (levelNode?.attribute("bracket")?.value === "yes") {
          ornament.LevelEnclosure = "bracket";
        } else if (levelNode?.attribute("parentheses")?.value === "yes") {
          ornament.LevelEnclosure = "parentheses";
        }
        // add this to currentVoiceEntry
        const chordOrnament: OrnamentContainer = currentVoiceEntry.OrnamentContainer;
        if (chordOrnament && chordOrnament.placement !== ornament.placement) { // on two notes of a chord, above and below
          const [above, below]: OrnamentContainer[] =
            ornament.placement === PlacementEnum.Below ? [chordOrnament, ornament] : [ornament, chordOrnament];
          above.OtherSide = below;
          currentVoiceEntry.OrnamentContainer = above;
          return;
        }
        ornament.OtherSide = chordOrnament?.OtherSide ?? ArticulationReader.trillBelowOf(ornament, ornamentsNode);
        currentVoiceEntry.OrnamentContainer = ornament;
      }
    }
  } // /addOrnament

  /** The trill below the note of an <ornaments> with two <trill-mark>s, one above and one below (Campagnoli, Caprice Op.22
   *  No.7 m21: a third trilled in both notes, a tr on each side); undefined without one. Same as osmd-dart. */
  private static trillBelowOf(ornament: OrnamentContainer, ornamentsNode: IXmlElement): OrnamentContainer {
    const trills: IXmlElement[] = ornamentsNode.elements("trill-mark");
    if (ornament.GetOrnament !== OrnamentEnum.Trill || ornament.placement === PlacementEnum.Below || trills.length !== 2 ||
      trills[0].attribute("placement")?.value === "below" || trills[1].attribute("placement")?.value !== "below") {
      return undefined;
    }
    const below: OrnamentContainer = new OrnamentContainer(OrnamentEnum.Trill);
    below.placement = PlacementEnum.Below;
    const trillStep: string = trills[1].attribute("trill-step")?.value;
    if (trillStep === "half" || trillStep === "whole") {
      below.TrillStep = trillStep;
    }
    return below;
  }

  /** The ornaments drawn one over the other as one compound sign (OrnamentContainer.Stacked). */
  private static readonly stackableOrnaments: OrnamentEnum[] = [
    OrnamentEnum.Trill, OrnamentEnum.Turn, OrnamentEnum.InvertedTurn, OrnamentEnum.Mordent, OrnamentEnum.InvertedMordent,
  ];

  /**
   * Sets OrnamentContainer.Stacked of the ornament (read from mainNode) when nodes, the ornaments of its <ornaments>,
   * are exactly two signs that can be stacked, on the same side of the note.
   */
  private addStackedOrnament(ornament: OrnamentContainer, mainNode: IXmlElement, nodes: IXmlElement[],
                             typeOf: (node: IXmlElement) => OrnamentEnum): void {
    if (nodes.length !== 2 || !mainNode) {
      return;
    }
    const otherNode: IXmlElement = nodes.find((node: IXmlElement) => node !== mainNode);
    if (!otherNode) {
      return;
    }
    const otherType: OrnamentEnum = typeOf(otherNode);
    if (!ArticulationReader.stackableOrnaments.includes(ornament.GetOrnament) ||
        !ArticulationReader.stackableOrnaments.includes(otherType)) {
      return;
    }
    const numberOf: (node: IXmlElement, name: string) => number = (node: IXmlElement, name: string) => {
      const value: number = parseFloat(node.attribute(name)?.value);
      return isNaN(value) ? undefined : value;
    };
    const yOf: (node: IXmlElement) => number =
      (node: IXmlElement) => numberOf(node, "relative-y") ?? numberOf(node, "default-y");
    const below: boolean = ornament.placement === PlacementEnum.Below;
    if ((otherNode.attribute("placement")?.value === "below") !== below) {
      return;
    }
    const mainY: number = yOf(mainNode);
    const otherY: number = yOf(otherNode);
    let inside: boolean;
    if (mainY !== undefined && otherY !== undefined && mainY !== otherY) {
      // above the notes the lower sign is the one nearer the note
      inside = below ? otherY > mainY : otherY < mainY;
    } else {
      inside = nodes.indexOf(otherNode) < nodes.indexOf(mainNode);
    }
    ornament.Stacked = new OrnamentContainer(otherType);
    ornament.Stacked.placement = ornament.placement;
    ornament.StackedInside = inside;
  }

  /**
   * Adds an <accidental-mark> that is not in <ornaments> (a child of <notations>) to the voice entry: an editorial
   * accidental drawn above the note, or below it with placement="below" (VoiceEntry.AccidentalMarks).
   */
  public addAccidentalMark(accidentalMarkNode: IXmlElement, currentVoiceEntry: VoiceEntry): void {
    const accidentalXml: string = accidentalMarkNode.value;
    const accidental: AccidentalEnum = this.getAccEnumFromString(accidentalXml);
    if (accidental === AccidentalEnum.NONE) {
      return;
    }
    const placement: PlacementEnum = accidentalMarkNode.attribute("placement")?.value === "below" ?
      PlacementEnum.Below : PlacementEnum.Above;
    currentVoiceEntry.AccidentalMarks.push({ accidental, accidentalXml, placement });
  }

}
