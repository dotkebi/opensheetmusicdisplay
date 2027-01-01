import {MusicSheet} from "../../MusicSheet";
import {Fraction} from "../../../Common/DataObjects/Fraction";
import {musicXmlColorToCss} from "../../../Common/DataObjects/XmlColor";
import {MultiTempoExpression} from "../../VoiceData/Expressions/MultiTempoExpression";
import {ContDynamicEnum, ContinuousDynamicExpression} from "../../VoiceData/Expressions/ContinuousExpressions/ContinuousDynamicExpression";
import {ContinuousTempoExpression} from "../../VoiceData/Expressions/ContinuousExpressions/ContinuousTempoExpression";
import {DynamicEnum, InstantaneousDynamicExpression} from "../../VoiceData/Expressions/InstantaneousDynamicExpression";
import {OctaveShift} from "../../VoiceData/Expressions/ContinuousExpressions/OctaveShift";
import {Instrument} from "../../Instrument";
import {MultiExpression} from "../../VoiceData/Expressions/MultiExpression";
import {IXmlAttribute, IXmlElement} from "../../../Common/FileIO/Xml";
import {SourceMeasure} from "../../VoiceData/SourceMeasure";
import {InstantaneousTempoExpression, MetronomeNote, MetronomeNoteGroup, MetronomeTuplet} from "../../VoiceData/Expressions/InstantaneousTempoExpression";
import {MoodExpression} from "../../VoiceData/Expressions/MoodExpression";
import {UnknownExpression} from "../../VoiceData/Expressions/UnknownExpression";
import {AbstractExpression, PlacementEnum} from "../../VoiceData/Expressions/AbstractExpression";
import {AbstractTempoExpression} from "../../VoiceData/Expressions/AbstractTempoExpression";
import {TextAlignmentEnum} from "../../../Common/Enums/TextAlignment";
import {ITextTranslation} from "../../Interfaces/ITextTranslation";
import { log } from "../../../Common/Logging";
import { FontStyles } from "../../../Common/Enums/FontStyles";
import { TextRun } from "../../../Common/DataObjects/TextRun";
import { RehearsalExpression } from "../../VoiceData/Expressions/RehearsalExpression";
import { Pedal } from "../../VoiceData/Expressions/ContinuousExpressions/Pedal";
import { WavyLine } from "../../VoiceData/Expressions/ContinuousExpressions/WavyLine";

/** A dashed line (MusicXML <dashes>) after a text expression, while its text or its stop is still being read. */
interface OpenDashes {
    numberXml: number;
    placement: PlacementEnum;
    startMeasure: SourceMeasure;
    startTimestamp: Fraction;
    expression?: AbstractExpression;
    /** Whether expression is a word read after the dashes at their timestamp: a later word of that time takes them over,
     *  as for words read before the dashes (the last one wins). */
    expressionReadAfter?: boolean;
    /** Whether expression is a word of a measure before the dashes' (see wordExpressionBeforeDashesMeasure()). */
    expressionInEarlierMeasure?: boolean;
    /** Whether expression is a word before the dashes in their measure. */
    expressionBefore?: boolean;
    /** A <bracket> line (not <dashes>): it follows a word of its own time only, and has its line type and the hooks of its ends. */
    bracket?: boolean;
    lineType?: string;
    startHook?: string;
    endHook?: string;
    /** The relative-y (tenths) of a <bracket>'s start, and how much higher its stop is (AbstractExpression.DashesRise). */
    startRelativeY?: number;
    rise?: number;
    /** The relative-x (tenths) of a <bracket>'s start, and the line's ends from its note (AbstractExpression.DashesOffsets). */
    startRelativeX?: number;
    offsets?: [number, number];
    endMeasure?: SourceMeasure;
    endTimestamp?: Fraction;
}

/** A text expression read from <words> that a dashed line can follow. */
interface WordExpressionPosition {
    expression: AbstractExpression;
    timestamp: Fraction;
    placement: PlacementEnum;
}

/** The figures of a <figured-bass>, read while its measure is read and made a text once the measure's words are known
 *  (ExpressionReader.resolveFiguredBass()). */
interface PendingFiguredBass {
    timestamp: Fraction;
    placement: PlacementEnum;
    /** The figures from top to bottom: their texts, and the strokes through their numbers ("" for none). */
    lines: string[];
    strokes: string[];
    /** Whether a figure cannot be written as plain text (a stroke, a plus): words that stand in for the stack leave
     *  its line out. */
    special: boolean[];
    extendStart: boolean;
    extendStop: boolean;
}

/** A <pedal type="stop"> read while no pedal was open (ExpressionReader.pendingPedalStop). */
interface PendingPedalStop {
    measure: SourceMeasure;
    timestamp: Fraction;
    releaseHidden: boolean;
    /** line="yes": a bracket pedal's stop, which draws nothing alone */
    line: boolean;
    placement: PlacementEnum;
    relativeX: number;
}

export class ExpressionReader {
    private musicSheet: MusicSheet;
    private placement: PlacementEnum;
    /** Whether the current direction gives its placement (placement attribute or default-y). */
    private placementFromXml: boolean;
    private soundTempo: number;
    private soundTimestamp: Fraction;
    private explicitSoundTempo: number;
    private soundDynamic: number;
    private soundDynamicTimestamp: Fraction;
    /** Whether a "Fine" in the direction to read is plain text (RepetitionInstructionReader.FineIsText). */
    public FineIsText: boolean = false;
    /** The number of grace notes right before the direction to read, and whether another one follows it (set by the
     *  InstrumentReader), see ContinuousDynamicExpression.GraceNotesBeforeStart. */
    public GraceNotesBefore: number = 0;
    public wedgeBracket: number = 0;
    public wedgeVoice: string;
    public GraceNoteFollows: boolean = false;
    private divisions: number;
    private offsetDivisions: number;
    private staffNumber: number;
    private globalStaffIndex: number;
    /** The part this reader reads the directions of (one reader per staff of the part). */
    private instrument: Instrument;
    private directionTimestamp: Fraction;
    private currentMultiTempoExpression: MultiTempoExpression;
    /** The last simple metronome mark read, to attach further marks at the same time to it. */
    private lastMetronomeMark: {expression: InstantaneousTempoExpression, timestamp: Fraction};
    private openContinuousDynamicExpressions: ContinuousDynamicExpression[] = [];
    private openContinuousTempoExpression: ContinuousTempoExpression;
    private activeInstantaneousDynamic: InstantaneousDynamicExpression;
    private openOctaveShifts: Map<number, OctaveShift> = new Map();
    /** The enclosure of the <words> being read (interpretWords()), for its UnknownExpression. */
    private wordsEnclosure: string;
    /** The font-size (points) of the <words> being read, for its UnknownExpression. */
    private wordsFontSize: number;
    /** The default-x and justify of the <words> being read, for its UnknownExpression. */
    private wordsDefaultX: number;
    private wordsJustify: string;
    private wordsDefaultY: number;
    /** The relative-x and halign of the <words> being read, for its UnknownExpression. */
    private wordsRelativeX: number;
    private wordsHalign: string;
    private wordsUpright: boolean = false;
    private pendingOctaveShiftStops: Map<number, {measure: SourceMeasure, endTimestamp: Fraction}> = new Map();
    private lastWedge: ContinuousDynamicExpression;
    /** Wedge stops with an <offset> read in the current measure, closed at its end (resolvePendingWedgeStops()). */
    private pendingWedgeStops: {wedge: ContinuousDynamicExpression, measure: SourceMeasure, stopAt: Fraction, endOffset: Fraction}[] = [];
    /** Wedge stops read in the current measure with no open wedge of their number: a stop written in the file before its start,
     *  which follows in another voice after a `<backup>` (MuseScore, a hairpin of a voice read later: the stop is read at the
     *  later time, `readAt`). A start before that time closes at the stop, once the measure is read (addWedge(),
     *  pendingWedgeStops); the rest are forgotten at the measure's end. */
    private orphanWedgeStops: {numberXml: number, measure: SourceMeasure, readAt: Fraction, endOffset: Fraction}[] = [];
    /** Wedges of the current measure written with a stop before them at their own time ("stop, start" at one beat with no wedge
     *  open; Schumann op. 41 no. 3, Elgar op. 83): their end is lost in the file. One that gets no stop of its own in the measure
     *  ends with the measure, or earlier at the next dynamic or at the next wedge of its number (the value here, once that is
     *  read), see resolvePendingWedgeStops(). Same as osmd-dart. */
    private wedgesWithLostStop: Map<ContinuousDynamicExpression, Fraction> = new Map();
    private WedgeYPosXml: number;
    private openPedal: Pedal;
    /** The open wavy lines and the voice each was started in, the last one read last: one per voice. */
    private openWavyLines: { line: WavyLine, voiceId: number }[] = [];
    /** The voice that each wavy line was started in. */
    private wavyLineVoices: Map<WavyLine, number> = new Map<WavyLine, number>();
    /** Open `<bracket line-type="wavy">` lines by their number. */
    private openWavyBrackets: Map<number, WavyLine> = new Map<number, WavyLine>();
    private openDashes: OpenDashes[] = [];
    /** The <figured-bass> elements of the measure being read (readFiguredBass()). */
    private pendingFiguredBass: PendingFiguredBass[] = [];
    /** The figure whose extension line (<extend type="start">) is open. */
    private openFigureExtend: UnknownExpression;
    /** The texts of the prefix and suffix values of a figure; other values are drawn as written. */
    private static readonly figureSigns: ReadonlyMap<string, string> = new Map([
        ["sharp", "\u266F"], ["flat", "\u266D"], ["natural", "\u266E"], ["double-sharp", "\u{1D12A}"],
        ["sharp-sharp", "\u266F\u266F"], ["flat-flat", "\u{1D12B}"], ["plus", "+"]]);
    /** The suffix values drawn as a stroke through the number. */
    private static readonly figureStrokeSuffixes: ReadonlySet<string> = new Set(["slash", "back-slash", "vertical"]);
    /** Word expressions of dashesMeasure, the last measure a direction was read in. */
    private wordExpressionsOfMeasure: WordExpressionPosition[] = [];
    private dashesMeasure: SourceMeasure;
    /** The last word expression of each placement in the measures before dashesMeasure, with the index of its measure, for dashes
     *  that start in dashesMeasure before any word of it. */
    private lastWordExpressions: Map<PlacementEnum, {word: WordExpressionPosition, measureIndex: number}> = new Map();
    private dashesMeasureIndex: number;
    private static readonly gradualWords: RegExp = /\b(cresc|decresc|dim|rit\b|ritard|riten|rall|accel|string|smorz|morendo|calando)/i;
    /** Unicode text for SMuFL note symbols between words, e.g. metNote8thUp in "Fast (Straight ♪)".
     *  Notes use the text's font or a fallback font. Stem-down variants use the same note value's stem-up character.
     *  Unsupported names are omitted without removing the surrounding words. */
    private static readonly noteSymbolTexts: ReadonlyMap<string, string> = new Map([
        ["metNoteWhole", "\u{1D15D}"], ["metNoteHalfUp", "\u{1D15E}"],
        ["metNoteQuarterUp", "\u2669"], ["metNote8thUp", "\u266A"],
        ["metNote16thUp", "\u{1D161}"], ["metNote32ndUp", "\u{1D162}"],
        ["metNote64thUp", "\u{1D163}"], ["metNote128thUp", "\u{1D164}"],
        ["metAugmentationDot", "\u00B7"],
    ]);
    constructor(musicSheet: MusicSheet, instrument: Instrument, staffNumber: number) {
        this.musicSheet = musicSheet;
        this.instrument = instrument;
        this.staffNumber = staffNumber;
        this.globalStaffIndex = musicSheet.getGlobalStaffIndexOfFirstStaff(instrument) + (staffNumber - 1);
        this.initialize();
    }
    public getMultiExpression: MultiExpression;
    public readExpressionParameters(xmlNode: IXmlElement, currentInstrument: Instrument, divisions: number,
                                    inSourceMeasureCurrentFraction: Fraction,
                                    inSourceMeasureFormerFraction: Fraction,
                                    currentMeasureIndex: number,
                                    ignoreDivisionsOffset: boolean): void {
        this.initialize();
        this.divisions = divisions;
        const offsetNode: IXmlElement = xmlNode.element("offset");
        if (offsetNode !== undefined && !ignoreDivisionsOffset) {
            this.offsetDivisions = parseInt(offsetNode.value, 10);
            // (parseInt() doesn't throw: NaN for a value that isn't a number, Infinity for 309 or more digits)
            if (!Number.isFinite(this.offsetDivisions)) {
                const errorMsg: string = "ReaderErrorMessages/ExpressionOffsetError" + ", Invalid expression offset -> set to default.";
                log.debug("ExpressionReader.readExpressionParameters", errorMsg, offsetNode.value);
                this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
                this.offsetDivisions = 0;
            }
        }
        // The direction's time is its position plus its <offset> (in divisions), as read() takes it for the tempo marks.
        // This multiplied the offset by the length of the previous note, so a wedge with <offset>-1 eighth</offset> after a
        // quarter started 1/32 before its position instead of an eighth (Schumann, Myrthen 16 m43).
        this.directionTimestamp = Fraction.createFromFraction(inSourceMeasureCurrentFraction);
        if (this.offsetDivisions) {
            this.directionTimestamp = Fraction.plus(this.directionTimestamp, new Fraction(this.offsetDivisions, divisions * 4));
        }

        const directionTypeNodes: IXmlElement[] = xmlNode.elements("direction-type");

        const placeAttr: IXmlAttribute = xmlNode.attribute("placement");
        if (placeAttr) {
            try {
                const placementString: string = placeAttr.value;
                if (placementString === "below") {
                    this.placement = PlacementEnum.Below;
                } else if (placementString === "above") {
                    this.placement = PlacementEnum.Above;
                     }
            } catch (ex) {
                const errorMsg: string = ITextTranslation.translateText(  "ReaderErrorMessages/ExpressionPlacementError",
                                                                          "Invalid expression placement -> set to default.");
                log.debug("ExpressionReader.readExpressionParameters", errorMsg, ex);
                this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
                this.placement = PlacementEnum.Below;
            }
        }
        try {
            for (const directionTypeNode of directionTypeNodes) {
                const wedgeNode: IXmlElement = directionTypeNode.element("wedge");
                if (wedgeNode) {
                    const defAttr: IXmlAttribute = wedgeNode.attribute("default-y");
                    if (defAttr) {
                        this.WedgeYPosXml = parseInt(defAttr.value, 10);
                        if (this.placement === PlacementEnum.NotYetDefined) {
                            this.readExpressionPlacement(defAttr, "read wedge y pos");
                        }
                    }
                }
                if (this.placement === PlacementEnum.NotYetDefined) {
                    const dynamicsNode: IXmlElement = directionTypeNode.element("dynamics");
                    if (dynamicsNode) {
                        const defAttr: IXmlAttribute = dynamicsNode.attribute("default-y");
                        if (defAttr) {
                            this.readExpressionPlacement(defAttr, "read dynamics y pos");
                        }
                    }
                    const wordsNode: IXmlElement = directionTypeNode.element("words");
                    if (wordsNode) {
                        const defAttr: IXmlAttribute = wordsNode.attribute("default-y");
                        if (defAttr) {
                            this.readExpressionPlacement(defAttr, "read words y pos");
                        }
                    }
                    const rehearsalNode: IXmlElement = directionTypeNode.element("rehearsal");
                    if (rehearsalNode) {
                        const defAttr: IXmlAttribute = rehearsalNode.attribute("default-y");
                        if (defAttr) {
                            this.readExpressionPlacement(defAttr, "read rehearsal pos");
                        }
                    }
                }
            }
        } catch (ex) {
            const errorMsg: string = ITextTranslation.translateText(  "ReaderErrorMessages/ExpressionPlacementError",
                                                                      "Invalid expression placement. Set to default.");
            log.debug("ExpressionReader.readExpressionParameters", errorMsg, ex);
            this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
            this.placement = PlacementEnum.Below;
        }
        this.placementFromXml = this.placement !== PlacementEnum.NotYetDefined;
        if (this.placement === PlacementEnum.NotYetDefined) {
            if (currentInstrument.Staves.length > 1) {
                this.placement = PlacementEnum.Below;
            } else if (currentInstrument.HasLyrics || currentInstrument.LyricsInPart) {
                // a sung part has its lyrics below the staff: above, also before its first lyric is read ("dolcissimo" before
                //   the singer's first note was drawn under the staff, above the lyrics)
                this.placement = PlacementEnum.Above;
                 } else { this.placement = PlacementEnum.Below; }
        }
    }
    public read(directionNode: IXmlElement, currentMeasure: SourceMeasure,
                inSourceMeasureCurrentFraction: Fraction, inSourceMeasurePreviousFraction: Fraction = undefined,
                dirNodes: IXmlElement[] = directionNode.elements("direction-type")): void {
        let isTempoInstruction: boolean = false;
        this.startMeasureForDashes(currentMeasure);
        const tempoExpressionCount: number = currentMeasure.TempoExpressions.length;

        const timestampFraction: Fraction = inSourceMeasureCurrentFraction.clone();
        const offsetNode: IXmlElement = directionNode.element("offset");
        if (offsetNode?.value) {
          const offsetValue: number = Number.parseInt(offsetNode.value, 10);
          if (Number.isFinite(offsetValue)) { // as in readDirectionTimestamp()
            timestampFraction.Add(new Fraction(offsetValue, 4 * this.divisions));
          }
        }
        // this.directionTimestamp is the same time (current + offset), see readExpressionParameters().

        const n: IXmlElement = directionNode.name === "sound" ? directionNode : directionNode.element("sound");
        if (n) {
            const tempoAttr: IXmlAttribute = n.attribute("tempo");
            const dynAttr: IXmlAttribute = n.attribute("dynamics");
            if (tempoAttr) {
                const tempo: number = ExpressionReader.readDecimal(tempoAttr.value);
                if (Number.isFinite(tempo) && tempo >= 0) {
                    this.soundTempo = tempo;
                } else {
                    log.info("invalid xml tempo: " + tempoAttr.value);
                    this.soundTempo = 100;
                }
                //console.log(`value: ${tempoAttr.value}\n  soundTempo: ${this.soundTempo}`);
                currentMeasure.TempoInBPM = this.soundTempo;
                this.musicSheet.HasBPMInfo = true;
                isTempoInstruction = true;
                this.explicitSoundTempo = this.soundTempo;
                const soundOffset: IXmlElement = n.element("offset") ??
                    (offsetNode?.attribute("sound")?.value === "yes" ? offsetNode : undefined);
                this.soundTimestamp = this.readDirectionTimestamp(soundOffset, inSourceMeasureCurrentFraction);
            }
            if (dynAttr) {
                const match: string[] = dynAttr.value.match(/\d+/);
                this.soundDynamic = match !== undefined ? parseInt(match[0], 10) : 100;
                const soundOffset: IXmlElement = n.element("offset") ??
                    (offsetNode?.attribute("sound")?.value === "yes" ? offsetNode : undefined);
                this.soundDynamicTimestamp = this.readDirectionTimestamp(soundOffset, inSourceMeasureCurrentFraction);
            }
        }
        const originalDirectionTimestamp: Fraction = this.directionTimestamp;
        const bracketed: {open: IXmlElement, close: IXmlElement} = ExpressionReader.bracketedDynamic(dirNodes);
        for (const dirNode of dirNodes) {
            this.directionTimestamp = originalDirectionTimestamp;
            if (bracketed && (dirNode === bracketed.open || dirNode === bracketed.close)) {
                continue; // part of the dynamic's marking, see bracketedDynamic()
            }
            let dirContentNode: IXmlElement = dirNode.element("metronome");
            if (dirContentNode) {
                this.directionTimestamp = this.readDirectionTimestamp(
                    dirContentNode.attribute("default-x") ? undefined : offsetNode, inSourceMeasureCurrentFraction);
                const metronomeNotes: IXmlElement[] = dirContentNode.elements("metronome-note");
                const metronomeRelation: IXmlElement = dirContentNode.element("metronome-relation");

                if (metronomeNotes.length > 0 && metronomeRelation) {
                    // Complex metronome mark (note equation, e.g. swing notation)
                    this.parseComplexMetronomeMark(dirContentNode, metronomeNotes, metronomeRelation,
                                                   currentMeasure, timestampFraction);
                } else if (!dirContentNode.element("per-minute") && dirContentNode.elements("beat-unit").length > 1) {
                    // Note equation written with two beat units, e.g. quarter = dotted quarter (a metric modulation)
                    this.parseBeatUnitNoteEquation(dirContentNode, currentMeasure, timestampFraction);
                } else {
                    // Simple metronome mark: beat-unit = BPM
                    const beatUnit: IXmlElement = dirContentNode.element("beat-unit");
                    const bpm: IXmlElement = dirContentNode.element("per-minute");
                    if (beatUnit !== undefined && bpm) {
                        // per-minute can contain text alongside the number (e.g. "c. 108" for circa)
                        // -> find first number ("c. 108" matches 108, "108.5" would match 108.5)
                        const perMinute: string = bpm.value.trim();
                        const bpmMatch: RegExpMatchArray = perMinute.match(/(\d+\.?\d*)/);
                        const bpmNumber: number = bpmMatch ? parseFloat(bpmMatch[1]) : NaN;
                        // keep the whole text for display ("c. 108", "80 e")
                        const perMinuteText: string = bpmMatch && bpmMatch[1] !== perMinute ? perMinute : undefined;
                        const dotCount: number = dirContentNode.elements("beat-unit-dot").length;
                        const precedingMark: InstantaneousTempoExpression = this.metronomeMarkAt(currentMeasure, timestampFraction);
                        if (precedingMark && !isTempoInstruction &&
                            !ExpressionReader.isSameMetronomeMark(precedingMark, beatUnit.value, dotCount, perMinute)) {
                            // Another, different metronome mark at the same time without a <sound tempo> of its own
                            // ("♩. = 80 e ♩. = 50", two alternatives) is drawn after the first one on the same line.
                            // Only the first one sets the tempo. Repeated identical marks (exporter duplicates) and marks
                            // with their own <sound tempo> (tempo changes) are read as before.
                            const followingMark: InstantaneousTempoExpression =
                                new InstantaneousTempoExpression(undefined,
                                                                 this.placement,
                                                                 this.staffNumber,
                                                                 bpmNumber,
                                                                 precedingMark.ParentMultiTempoExpression,
                                                                 true);
                            followingMark.parentMeasure = currentMeasure;
                            followingMark.dotCount = dotCount;
                            followingMark.beatUnit = beatUnit.value;
                            followingMark.perMinuteText = perMinuteText;
                            precedingMark.followingMetronomeMarks.push(followingMark);
                            continue;
                        }
                        this.createNewTempoExpressionIfNeeded(currentMeasure);
                        const instantaneousTempoExpression: InstantaneousTempoExpression =
                            new InstantaneousTempoExpression(undefined,
                                                             this.placement,
                                                             this.staffNumber,
                                                             bpmNumber,
                                                             this.currentMultiTempoExpression,
                                                             true);
                        instantaneousTempoExpression.parentMeasure = currentMeasure;
                        instantaneousTempoExpression.beatUnit = beatUnit.value;
                        instantaneousTempoExpression.dotCount = dotCount;
                        this.soundTempo = bpmNumber;
                        // measure.TempoInBPM drives playback and is expressed in quarter notes per minute.
                        //   If this direction also carried a <sound tempo> (isTempoInstruction), that value is
                        //   authoritative for playback and was already written to measure.TempoInBPM above, so
                        //   keep it: this matches what MuseScore plays and respects files where the printed mark
                        //   and the sounding tempo intentionally differ (e.g. "half = 144" with sound tempo 144).
                        //   Otherwise derive the tempo from the metronome mark itself, converting its per-minute
                        //   value via the beat unit: e.g. "half = 88" -> 176, "eighth = 120" -> 60 (a dotted beat
                        //   unit is 1.5x as long). Either way the mark is still DISPLAYED with its original beat
                        //   unit + per-minute via the InstantaneousTempoExpression, which keeps bpmNumber.
                        if (!isTempoInstruction) {
                            currentMeasure.TempoInBPM = instantaneousTempoExpression.TempoInQuarterNotesPerMinute;
                        }
                        this.musicSheet.HasBPMInfo = true;
                        instantaneousTempoExpression.beatUnit = beatUnit.value;
                        instantaneousTempoExpression.perMinuteText = perMinuteText;
                        instantaneousTempoExpression.metronomeParentheses = dirContentNode.attribute("parentheses")?.value === "yes";
                        instantaneousTempoExpression.metronomeBelow = directionNode.attribute("placement")?.value === "below";
                        instantaneousTempoExpression.writtenStaffIndex = this.globalStaffIndex;
                        this.lastMetronomeMark = { expression: instantaneousTempoExpression, timestamp: timestampFraction.clone() };
                        instantaneousTempoExpression.printObject = dirContentNode.attribute("print-object")?.value !== "no";
                        this.currentMultiTempoExpression.addExpression(instantaneousTempoExpression, "");
                        this.currentMultiTempoExpression.CombinedExpressionsText = "test";
                    }
                }
                continue;
            }

            dirContentNode = dirNode.element("dynamics");
            if (dirContentNode) {
                // The offset also applies when the dynamics have a default-x: OSMD places them by their timestamp and doesn't
                //   read default-x, and exporters write a default-x that matches the offset, e.g. Finale writes dynamics at
                //   the start of the measure with the offset to their beat.
                this.directionTimestamp = this.readDirectionTimestamp(offsetNode, inSourceMeasureCurrentFraction);
                const fromNotation: boolean = directionNode.element("notations") !== undefined;
                this.interpretInstantaneousDynamics(dirContentNode, currentMeasure, timestampFraction, fromNotation,
                                                    bracketed ? [bracketed.open.element("words").value] : [],
                                                    bracketed ? [bracketed.close.element("words").value] : []);
                continue;
            }

            dirContentNode = dirNode.element("words");
            if (dirContentNode) {
                // an exporter may split the words where their formatting changes, and put a note symbol between them
                const text: string = dirNode.elements().map((node: IXmlElement): string => node.name === "words" ? node.value :
                    node.name === "symbol" ? ExpressionReader.noteSymbolTexts.get(node.value.trim().replace(/Down$/, "Up")) ?? "" : "").join("");
                if (isTempoInstruction) {
                    this.directionTimestamp = this.readDirectionTimestamp(
                        dirContentNode.attribute("default-x") ? undefined : offsetNode, inSourceMeasureCurrentFraction);
                    this.createNewTempoExpressionIfNeeded(currentMeasure);
                    this.currentMultiTempoExpression.CombinedExpressionsText = text;
                    const instantaneousTempoExpression: InstantaneousTempoExpression = new InstantaneousTempoExpression(
                        text, this.placement, this.staffNumber, this.soundTempo, this.currentMultiTempoExpression);
                    instantaneousTempoExpression.fontStyle = ExpressionReader.readWordsFontStyle(dirContentNode);
                    instantaneousTempoExpression.placementStaffIndex = this.placementStaffIndex();
                    instantaneousTempoExpression.writtenStaffIndex = this.globalStaffIndex;
                    instantaneousTempoExpression.language = dirContentNode.attribute("xml:lang")?.value;
                    this.currentMultiTempoExpression.addExpression(instantaneousTempoExpression, "");
                    this.addWordExpressionForDashes(instantaneousTempoExpression, timestampFraction);
                } else {
                    // The words of a direction with <sound dynamics> are printed text like any other words, next to a dynamic
                    //   ("leggero e" + pp, "più" + f) or alone ("dolce", "cresc."). OSMD left them all out.
                    this.wordsRuns = ExpressionReader.readTextRuns(dirNode);
                    this.interpretWords(dirContentNode, text, currentMeasure, timestampFraction);
                    this.wordsRuns = undefined;
                }
                continue;
            }

            dirContentNode = dirNode.element("wedge");
            if (dirContentNode) {
                this.directionTimestamp = this.readDirectionTimestamp(offsetNode, inSourceMeasureCurrentFraction); // see dynamics
                this.interpretWedge(directionNode, dirContentNode, currentMeasure, inSourceMeasurePreviousFraction, currentMeasure.MeasureNumber,
                                    inSourceMeasureCurrentFraction);
                continue;
            }

            dirContentNode = dirNode.element("rehearsal");
            if (dirContentNode) {
                const text: string = dirNode.elements("rehearsal").map((rehearsalNode: IXmlElement): string => rehearsalNode.value).join("");
                this.interpretRehearsalMark(text, currentMeasure, timestampFraction, currentMeasure.MeasureNumber,
                                            dirContentNode.attribute("enclosure")?.value);
                continue;
            }

            dirContentNode = dirNode.element("dashes");
            if (dirContentNode) {
                this.interpretDashes(dirContentNode, currentMeasure, timestampFraction);
                continue;
            }

            dirContentNode = dirNode.element("bracket");
            if (dirContentNode) {
                if (dirContentNode.attribute("line-type")?.value === "wavy") {
                    this.interpretWavyBracket(dirContentNode, currentMeasure, timestampFraction);
                } else {
                    this.interpretDashes(dirContentNode, currentMeasure, timestampFraction, true);
                }
                continue;
            }
        }
        ExpressionReader.linkWordsOfMetronomeMark(currentMeasure.TempoExpressions.slice(tempoExpressionCount));
        if (this.explicitSoundTempo > 0 && currentMeasure.TempoExpressions.length === tempoExpressionCount) {
            // no tempo text or metronome mark was read: the sound tempo changes playback without a printed tempo
            this.directionTimestamp = this.soundTimestamp;
            this.createNewTempoExpressionIfNeeded(currentMeasure);
        }
        this.addPlaybackDynamic(dirNodes, currentMeasure);
    }

    /** Links the tempo words read from one direction with its metronome mark (InstantaneousTempoExpression.wordsBefore,
     *  wordsAfter), given the tempo expressions read from the direction. Same as osmd-dart. */
    private static linkWordsOfMetronomeMark(read: MultiTempoExpression[]): void {
        const expressions: AbstractTempoExpression[] = [];
        for (const multi of read) {
            expressions.push(...multi.EntriesList.map(entry => entry.Expression).filter(expression => !expressions.includes(expression)));
        }
        const index: number = expressions.findIndex(e => e instanceof InstantaneousTempoExpression && e.isMetronomeMark);
        if (index < 0) {
            return;
        }
        const mark: InstantaneousTempoExpression = expressions[index] as InstantaneousTempoExpression;
        const isWords: (e: AbstractTempoExpression) => boolean = e =>
            !(e instanceof InstantaneousTempoExpression && e.isMetronomeMark) && e.Label?.trim().length > 0;
        mark.wordsBefore = expressions.slice(0, index).filter(isWords);
        mark.wordsAfter = expressions.slice(index + 1).filter(isWords);
        for (const words of mark.wordsBefore.concat(mark.wordsAfter)) {
            words.sameDirectionMark = mark;
        }
    }

    /** A direction of words only with a <sound dynamics> ("più f" with the value of the step it asks for: Tchaikovsky Op.35
     *  II m48) changes the playback level like a printed dynamic, though no dynamic is printed: a PlaybackOnly
     *  InstantaneousDynamicExpression in MultiExpression.PlaybackDynamic of the words' multi expression, at the sound's time.
     *  Not drawn and not laid out (the words are). Its volume is set by InstantaneousDynamicExpression.resolvePlaybackVolumes()
     *  when the sheet is read. Same as osmd-dart (2026-12-03).
     */
    private addPlaybackDynamic(dirNodes: IXmlElement[], currentMeasure: SourceMeasure): void {
        if (!(this.soundDynamic > 0) || !this.soundDynamicTimestamp || dirNodes.length === 0 ||
            dirNodes.some(node => !node.element("words") || node.element("dynamics"))) {
            return;
        }
        const multi: MultiExpression = this.getMultiExpression;
        if (!multi || multi.SourceMeasureParent !== currentMeasure || !multi.Timestamp.Equals(this.directionTimestamp) ||
            (multi.UnknownList.length === 0 && multi.MoodList.length === 0) ||
            multi.InstantaneousDynamic || multi.PlaybackDynamic) {
            return;
        }
        const text: string = dirNodes.map(node => (node.element("words").value ?? "").trim())
            .filter(value => value.length > 0)
            .join(" ");
        const dynamic: InstantaneousDynamicExpression = new InstantaneousDynamicExpression(
            text, this.soundDynamic, this.placement, this.staffNumber, currentMeasure, DynamicEnum.other);
        dynamic.PlaybackOnly = true;
        dynamic.InMeasureTimestamp = this.soundDynamicTimestamp.clone();
        dynamic.ParentMultiExpression = multi;
        multi.PlaybackDynamic = dynamic;
        if (!multi.Timestamp.Equals(this.soundDynamicTimestamp) && !multi.PlaybackTimestamp) {
            multi.PlaybackTimestamp = this.soundDynamicTimestamp.clone();
        }
    }

    /** Reads a `<bracket line-type="wavy">` start or stop as a wavy line (WavyLine.IsBracket) from its start to its stop time
     *  (with the direction's offset), at the direction's placement. Brackets of other line types are still not drawn. */
    private interpretWavyBracket(bracketNode: IXmlElement, currentMeasure: SourceMeasure, timestamp: Fraction): void {
        if (bracketNode.attribute("line-type")?.value !== "wavy") {
            return;
        }
        const numberXml: number = this.readNumber(bracketNode);
        const type: string = bracketNode.attribute("type")?.value;
        if (type === "start") {
            const multiExpression: MultiExpression = this.createNewMultiExpressionIfNeeded(currentMeasure, -1, timestamp);
            if (multiExpression.WavyLineStart) {
                return; // a trill's wavy line starts here already (one per staff and time)
            }
            const wavyLine: WavyLine = new WavyLine(this.placement === PlacementEnum.Above ? PlacementEnum.Above : PlacementEnum.Below);
            wavyLine.IsBracket = true;
            wavyLine.parentMeasure = currentMeasure;
            multiExpression.WavyLineStart = wavyLine;
            wavyLine.ParentStartMultiExpression = multiExpression;
            this.openWavyBrackets.set(numberXml, wavyLine);
        } else if (type === "stop") {
            const wavyLine: WavyLine = this.openWavyBrackets.get(numberXml);
            if (!wavyLine) {
                return;
            }
            this.openWavyBrackets.delete(numberXml);
            const multiExpression: MultiExpression = this.createNewMultiExpressionIfNeeded(currentMeasure, -1, timestamp);
            if (!multiExpression.WavyLineEnd) {
                multiExpression.WavyLineEnd = wavyLine;
            }
            wavyLine.ParentEndMultiExpression = multiExpression;
        }
    }
    /** Usually called at end of last measure. */
    public closeOpenExpressions(sourceMeasure: SourceMeasure, timestamp: Fraction): void {
        for (const openCont of this.openContinuousDynamicExpressions) {
            // A wedge without a stop ends at the end of the measure it starts in, not at the end of the piece: that drew a
            //   hairpin through every system to the last one (openscore string quartets, a stop with another number).
            //   A word dynamic ("dim.") draws no line and keeps running to the end, as before: closing it earlier changes
            //   which trailing rest measures join a multiple rest.
            const startMeasure: SourceMeasure = openCont.Label ? undefined : openCont.parentMeasure ?? sourceMeasure;
            const endMeasure: SourceMeasure = startMeasure?.Duration ? startMeasure : sourceMeasure;
            const endTimestamp: Fraction = endMeasure === startMeasure ? startMeasure.Duration.clone() : timestamp;
            // add to current stafflinked expression // refactor into closeOpenContinuousDynamic?
            this.createNewMultiExpressionIfNeeded(endMeasure, openCont.NumberXml, endTimestamp);

            this.closeOpenContinuousDynamic(openCont, endMeasure, endTimestamp);
        }
        if (this.openContinuousTempoExpression) {
            this.closeOpenContinuousTempo(Fraction.plus(sourceMeasure.AbsoluteTimestamp, timestamp));
        }
        this.startMeasureForDashes(undefined);
        this.openDashes = []; // dashes without a stop are not drawn
        if (this.pendingPedalStop) {
            // a stop with nothing open that no later start claimed: the engraver's * alone
            const pending: PendingPedalStop = this.pendingPedalStop;
            this.pendingPedalStop = undefined;
            this.addReleaseOnlyPedal(pending);
        }
    }
    /** startTimestamp: where a start begins (the direction's position plus its offset, default the direction's position);
     *  endMeasure: the measure of a stop's endTimestamp (a stop before a measure's first note ends in the previous one). */
    public addOctaveShift(directionNode: IXmlElement, currentMeasure: SourceMeasure, endTimestamp: Fraction,
                          endVoiceEntryCount: number = 0, startVoiceEntryCount: number = 0,
                          startTimestamp: Fraction = undefined, endMeasure: SourceMeasure = currentMeasure): void {
        let octaveStaffNumber: number = 1;
        const staffNode: IXmlElement = directionNode.element("staff");
        if (staffNode) {
            try {
                octaveStaffNumber = parseInt(staffNode.value, 10);
            } catch (ex) {
                const errorMsg: string = ITextTranslation.translateText(  "ReaderErrorMessages/OctaveShiftStaffError",
                                                                          "Invalid octave shift staff number. Set to default");
                this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
                octaveStaffNumber = 1;
                log.debug("ExpressionReader.addOctaveShift", errorMsg, ex);
            }
        }
        const directionTypeNodes: IXmlElement[] = directionNode.elements("direction-type");
        const placement: PlacementEnum = this.readPlacement(directionNode);
        for (const directionTypeNode of directionTypeNodes) {
            const octaveShiftNode: IXmlElement = directionTypeNode.element("octave-shift");
            // if (placement === PlacementEnum.NotYetDefined && this.staffNumber === 1) {
            //     placement = PlacementEnum.Above;
            // }
            if (octaveShiftNode !== undefined && octaveShiftNode.hasAttributes) {
                try {
                    const numberXml: number = this.readNumber(octaveShiftNode);
                    if (octaveShiftNode.attribute("size")) {
                        const size: number = parseInt(octaveShiftNode.attribute("size").value, 10);
                        let octave: number = 0;
                        if (size === 8) {
                            octave = 1;
                        } else if (size === 15) {
                            octave = 2;
                             }
                        let type: string = octaveShiftNode.attribute("type")?.value;
                        if (!type) {
                            if (placement === PlacementEnum.Above) {
                                type = "down";
                            } else if (placement === PlacementEnum.Below) {
                                type = "up";
                            }
                        }
                        if (type === "up" || type === "down") { // unfortunately not always given in MusicXML (e.g. Musescore 3.6.2) even though required
                            const octaveShift: OctaveShift = new OctaveShift(type, octave);
                            octaveShift.StaffNumber = octaveStaffNumber;
                            octaveShift.numberXml = numberXml;
                            octaveShift.startVoiceEntryIndex = startVoiceEntryCount;
                            this.getMultiExpression = this.createNewMultiExpressionIfNeeded(
                                currentMeasure, numberXml, startTimestamp);
                            this.getMultiExpression.OctaveShiftStart = octaveShift;
                            octaveShift.ParentStartMultiExpression = this.getMultiExpression;
                            this.openOctaveShifts.set(numberXml, octaveShift);
                            // Check if the matching stop was already encountered (stop before start due to voice/backup ordering)
                            const pendingStop: {measure: SourceMeasure, endTimestamp: Fraction} =
                                this.pendingOctaveShiftStops.get(numberXml);
                            if (pendingStop) {
                                this.pendingOctaveShiftStops.delete(numberXml);
                                this.getMultiExpression = this.createNewMultiExpressionIfNeeded(
                                    pendingStop.measure, numberXml, pendingStop.endTimestamp);
                                this.getMultiExpression.OctaveShiftEnd = octaveShift;
                                octaveShift.ParentEndMultiExpression = this.getMultiExpression;
                                this.openOctaveShifts.delete(numberXml);
                            }
                        } else if (type === "stop") {
                            const matchingShift: OctaveShift = this.openOctaveShifts.get(numberXml);
                            if (matchingShift) {
                                matchingShift.endVoiceEntryIndex = endVoiceEntryCount;
                                this.getMultiExpression = this.createNewMultiExpressionIfNeeded(
                                    endMeasure, matchingShift.numberXml, endTimestamp);
                                const octaveShiftStartExpression: MultiExpression = this.getMultiExpression;
                                octaveShiftStartExpression.OctaveShiftEnd = matchingShift;
                                matchingShift.ParentEndMultiExpression = this.getMultiExpression;
                                this.openOctaveShifts.delete(numberXml);
                            } else {
                                // Stop arrived before its matching start (e.g. due to voice/backup ordering in MusicXML).
                                // Store it so it can be matched when the start is encountered later.
                                // Use directionTimestamp stepped back by one division to get an inclusive end (notes at end timestamp are included),
                                // since directionTimestamp (= currentFraction) is an exclusive boundary and
                                // endTimestamp (= previousFraction) refers to the wrong voice's timeline.
                                const inclusiveEnd: Fraction = Fraction.minus(
                                    this.directionTimestamp, new Fraction(1, 4 * this.divisions));
                                this.pendingOctaveShiftStops.set(numberXml, {
                                    measure: currentMeasure,
                                    endTimestamp: inclusiveEnd
                                });
                            }
                        } // TODO handle type === "continue"?
                        else if (!type) {
                            log.debug("octave-shift missing type in xml");
                        }
                    }
                } catch (ex) {
                    const errorMsg: string = ITextTranslation.translateText("ReaderErrorMessages/OctaveShiftError", "Error while reading octave shift.");
                    this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
                    log.debug("ExpressionReader.addOctaveShift", errorMsg, ex);
                }
            }
        }
    }
    /** The last pedal closed by an explicit stop, and where it stopped: a start of a sign pedal at the same place
     *  turns the pair into a change (`* Ped.` side by side instead of one glyph over the other). */
    private lastPedalStop: { pedal: Pedal, measure: SourceMeasure, timestamp: Fraction };
    /** A stop read while no pedal was open. A voice written earlier in the measure can carry the stop of a pedal whose
     *  start is written later (at an earlier time); that start then ends at this stop. Otherwise it is the engraver's *
     *  without a Ped. before it (Viotti No.22 III m244·m259, Schumann Op.47 II m260), drawn alone (Pedal.ReleaseOnly)
     *  once the next pedal or the end of the part shows that no start claims it. */
    private pendingPedalStop: PendingPedalStop;
    /** The pedal the open one's start ended (a sign pedal without a stop of its own yet): a stop read after that start but
     *  at an earlier time is this pedal's (Schumann, Myrthen 9 m17: start 0, start 2, stop 1.75, stop 3.5 quarters). */
    private pedalClosedByStart: Pedal;

    public addPedalMarking(directionNode: IXmlElement, currentMeasure: SourceMeasure, endTimestamp: Fraction): void {
        const directionTypeNodes: IXmlElement[] = directionNode.elements("direction-type");
        for (const directionTypeNode of directionTypeNodes) {
            const pedalNode: IXmlElement = directionTypeNode.element("pedal");
            if (!pedalNode) { continue; }
            if (pedalNode.hasAttributes) {
                let sign: boolean = false, line: boolean = false;
                try {
                    if (pedalNode.attribute("line")?.value === "yes") {
                        line = true;
                        // sign="yes": the Ped. sign, then the line (MusicXML: with a line, the sign is no by default)
                        sign = pedalNode.attribute("sign")?.value === "yes";
                    } else if (pedalNode.attribute("line")?.value === "no"){
                        line = false;
                        //No line implies sign
                        sign = true;
                    } else if (pedalNode.attribute("sign")?.value === "yes") {
                        sign = true;
                    } else { //if (pedalNode.attribute("sign")?.value === "no"){
                        // only assume sign if explicitly given in one way or another
                        sign = false;
                        line = true;
                    }
                    const pedalType: string = pedalNode.attribute("type").value;
                    switch (pedalType) {
                        case "start":
                        case "resume": { // a line without the start hook, e.g. after the Ped. sign (MuseScore 4.2-4.7.1's Ped. + line pedal)
                            const unclaimed: PendingPedalStop = this.pendingPedalStop;
                            if (unclaimed && !(unclaimed.measure === currentMeasure && unclaimed.timestamp.gt(this.directionTimestamp))) {
                                // not the stop of this pedal (one written before its start): the * of an earlier release, drawn alone.
                                //   At the time of this start it is dropped, as before (a stop+start pair with nothing open).
                                this.pendingPedalStop = undefined;
                                if (!(unclaimed.measure === currentMeasure && unclaimed.timestamp.Equals(this.directionTimestamp))) {
                                    this.addReleaseOnlyPedal(unclaimed);
                                }
                            }
                            //ignore duplicate tags (causes issues when pedals aren't terminated)
                            // if (!this.openPedal || !this.openPedal.ParentStartMultiExpression.AbsoluteTimestamp.Equals(endTimestamp)) {
                            //     this.createNewMultiExpressionIfNeeded(currentMeasure, -1);
                            // }
                            // instead, just end open pedal if there already was one, and create new one
                            if (this.openPedal) {
                                const openStart: MultiExpression = this.openPedal.ParentStartMultiExpression;
                                const startsHere: boolean = openStart?.SourceMeasureParent === currentMeasure &&
                                    openStart.Timestamp.Equals(this.directionTimestamp);
                                if (this.openPedal.IsLine || !startsHere) {
                                    // A sign pedal without a stop is released by the next Ped.: end it here. Its release glyph is
                                    //   not drawn (calculateSinglePedal sees the next start in its end expression), as engraved —
                                    //   this is what used to make the Ped. at the end of Dichterliebe overlap with a *.
                                    // A duplicate sign start at the same place replaces the open pedal, as before.
                                    const closed: Pedal = this.openPedal;
                                    this.endOpenPedal(currentMeasure);
                                    this.pedalClosedByStart = closed;
                                } else {
                                    this.pedalClosedByStart = undefined;
                                }
                            } else {
                                this.pedalClosedByStart = undefined;
                            }
                            this.createNewMultiExpressionIfNeeded(currentMeasure, -1);
                            this.openPedal = new Pedal(line, sign);
                            this.openPedal.BeginsWithoutHook = pedalType === "resume";
                            this.openPedal.Placement = this.pedalPlacement(directionNode);
                            this.openPedal.RelativeX = ExpressionReader.pedalRelativeX(pedalNode);
                            const stop: { pedal: Pedal, measure: SourceMeasure, timestamp: Fraction } = this.lastPedalStop;
                            if (stop && sign && !stop.pedal.ReleaseHidden && stop.measure === currentMeasure &&
                                stop.timestamp.Equals(this.directionTimestamp)) {
                                // explicit stop and start at one time with the Ped. sign (a sign pedal, or the sign then a line): a
                                //   pedal change, drawn as * Ped. or as the end of a pedal line, then Ped. A stop without its sign
                                //   (sign="no") is no change: the next Ped. alone retakes the pedal, as engraved (Gluck, Tu lo sai m31).
                                stop.pedal.ChangeEnd = true;
                                this.openPedal.ChangeBegin = true;
                            }
                            this.lastPedalStop = undefined;
                            this.getMultiExpression.PedalStart = this.openPedal;
                            this.openPedal.ParentStartMultiExpression = this.getMultiExpression;
                            const pending: PendingPedalStop = this.pendingPedalStop;
                            this.pendingPedalStop = undefined;
                            if (pending && pending.measure === currentMeasure && pending.timestamp.gt(this.directionTimestamp)) {
                                // the stop of this pedal was written before it (other voice)
                                const started: Pedal = this.openPedal;
                                started.ReleaseHidden = pending.releaseHidden;
                                started.ReleaseRelativeX = pending.relativeX;
                                this.endOpenPedal(currentMeasure, pending.timestamp);
                                this.lastPedalStop = { pedal: started, measure: currentMeasure, timestamp: pending.timestamp };
                            }
                            break;
                        }
                        case "stop":
                        case "discontinue": { // a line end without the end hook
                            const stopTimestamp: Fraction = this.pedalStopTimestamp(directionNode, endTimestamp);
                            const endsWithoutHook: boolean = pedalType === "discontinue";
                            // <pedal type="stop" sign="no">: released without a *
                            const releaseHidden: boolean = pedalNode.attribute("sign")?.value === "no";
                            const relativeX: number = ExpressionReader.pedalRelativeX(pedalNode);
                            const openStart: MultiExpression = this.openPedal?.ParentStartMultiExpression;
                            const previous: Pedal = this.pedalClosedByStart;
                            if (previous && openStart?.SourceMeasureParent === currentMeasure && stopTimestamp.lt(openStart.Timestamp) &&
                                ExpressionReader.pedalStartsAtOrBefore(previous, currentMeasure, stopTimestamp)) {
                                // the stop of the pedal the open one's start ended, written after that start: it ends there
                                this.pedalClosedByStart = undefined;
                                const oldEnd: MultiExpression = previous.ParentEndMultiExpression;
                                if (oldEnd?.PedalEnd === previous) {
                                    oldEnd.PedalEnd = undefined;
                                }
                                previous.ReleaseHidden = releaseHidden;
                                previous.ReleaseRelativeX = relativeX;
                                previous.EndsWithoutHook = endsWithoutHook;
                                const end: MultiExpression = this.createNewMultiExpressionIfNeeded(currentMeasure, -1, stopTimestamp);
                                end.PedalEnd = previous;
                                previous.ParentEndMultiExpression = end;
                            } else if (this.openPedal) {
                                this.pedalClosedByStart = undefined;
                                const stopped: Pedal = this.openPedal;
                                stopped.ReleaseHidden = releaseHidden;
                                stopped.ReleaseRelativeX = relativeX;
                                stopped.EndsWithoutHook = endsWithoutHook;
                                this.endOpenPedal(currentMeasure, stopTimestamp);
                                this.lastPedalStop = { pedal: stopped, measure: currentMeasure, timestamp: stopTimestamp };
                            } else {
                                if (this.pendingPedalStop) {
                                    // two stops with nothing open: the earlier one is drawn alone
                                    this.addReleaseOnlyPedal(this.pendingPedalStop);
                                }
                                this.pendingPedalStop = { measure: currentMeasure, timestamp: stopTimestamp, releaseHidden: releaseHidden, line: line,
                                                          placement: this.pedalPlacement(directionNode), relativeX: relativeX };
                            }
                            break;
                        }
                        case "change":
                            // sign pedals too (`* Ped.` at one note)
                            if (this.openPedal) {
                                this.openPedal.ChangeEnd = true;
                                this.createNewMultiExpressionIfNeeded(currentMeasure, -1);
                                this.getMultiExpression.PedalEnd = this.openPedal;
                                this.openPedal.ParentEndMultiExpression = this.getMultiExpression;

                                this.createNewMultiExpressionIfNeeded(currentMeasure, -1);
                                this.openPedal = new Pedal(line, sign);
                                this.openPedal.ChangeBegin = true;
                                this.getMultiExpression.PedalStart = this.openPedal;
                                this.openPedal.ParentStartMultiExpression = this.getMultiExpression;
                                this.lastPedalStop = undefined;
                            }
                        break;
                        case "continue":
                        break;
                        default:
                        break;
                    }
                } catch (ex) {
                    const errorMsg: string = ITextTranslation.translateText("ReaderErrorMessages/PedalError", "Error while reading pedal.");
                    this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
                    log.debug("ExpressionReader.addPedalMarking", errorMsg, ex);
                }
            }
        }
    }
    /** Where a pedal stop releases: the direction's position plus its <offset> (in divisions). Pedals are read with the
     *  division offset of readExpressionParameters ignored, but an engraver places the release glyph by this offset
     *  (e.g. after the last note of a measure, or between two notes), so the stop timestamp keeps it. Never before the
     *  measure start. */
    private pedalStopTimestamp(directionNode: IXmlElement, cursor: Fraction): Fraction {
        const offsetNode: IXmlElement = directionNode.element("offset");
        const offset: number = offsetNode ? (parseInt(offsetNode.value.trim(), 10) || 0) : 0;
        if (offset === 0) {
            return cursor;
        }
        const divisionsPerQuarter: number = this.divisions > 0 ? this.divisions : 1;
        const offsetFraction: Fraction = new Fraction(Math.abs(offset), divisionsPerQuarter * 4);
        const result: Fraction = offset > 0 ? Fraction.plus(cursor, offsetFraction) : Fraction.minus(cursor, offsetFraction);
        return result.RealValue < 0 ? new Fraction(0, 1) : result;
    }
    /** Whether the pedal starts at or before the time in the measure (in an earlier measure or earlier in this one). */
    private static pedalStartsAtOrBefore(pedal: Pedal, measure: SourceMeasure, time: Fraction): boolean {
        const start: MultiExpression = pedal.ParentStartMultiExpression;
        if (!start) {
            return false;
        }
        if (start.SourceMeasureParent === measure) {
            return start.Timestamp.lte(time);
        }
        // pedals open in reading order: one that started in another measure started in an earlier one (the measure being
        //   read has no AbsoluteTimestamp yet; Schumann Op.47 I m119-121)
        return true;
    }
    /** The placement a pedal is drawn at: the direction's placement="above", else below. */
    private pedalPlacement(directionNode: IXmlElement): PlacementEnum {
        return this.readPlacement(directionNode) === PlacementEnum.Above ? PlacementEnum.Above : PlacementEnum.Below;
    }
    /** <pedal relative-x> in tenths (0 without one). default-x is not read, as for the other directions. */
    private static pedalRelativeX(pedalNode: IXmlElement): number {
        const value: number = Number.parseFloat(pedalNode.attribute("relative-x")?.value);
        return Number.isFinite(value) ? value : 0;
    }
    /** The * of a stop that closed nothing (see pendingPedalStop): a sign pedal of only its release at the stop. A line
     *  pedal's stop or a stop without its sign (sign="no") draws nothing. */
    private addReleaseOnlyPedal(pending: PendingPedalStop): void {
        if (pending.line || pending.releaseHidden) {
            return;
        }
        const pedal: Pedal = new Pedal(false, true);
        pedal.ReleaseOnly = true;
        pedal.Placement = pending.placement;
        pedal.ReleaseRelativeX = pending.relativeX;
        const expression: MultiExpression = this.createNewMultiExpressionIfNeeded(pending.measure, -1, pending.timestamp);
        expression.PedalStart = pedal;
        expression.PedalEnd = pedal;
        pedal.ParentStartMultiExpression = expression;
        pedal.ParentEndMultiExpression = expression;
    }
    private endOpenPedal(currentMeasure: SourceMeasure, endTimeStamp?: Fraction): void {
        this.createNewMultiExpressionIfNeeded(currentMeasure, -1, endTimeStamp);
        // unfortunately currentMeasure.Duration doesn't exist here yet, so we can't check pedal.EndsStave
        this.getMultiExpression.PedalEnd = this.openPedal;
        this.openPedal.ParentEndMultiExpression = this.getMultiExpression;
        this.openPedal = undefined;
    }
    /** Reads a `<wavy-line>` start or stop. A stop ends the open line of its voice, or the last one read (e.g. the stop of a
     *  barline). Lines of two voices that start together know their voices (WavyLine.VoiceId).
     *  @param voiceId the note's voice (undefined for a barline)
     *  @returns the wavy line that this stops, if it is a stop of an open wavy line
     */
    public addWavyLine(wavyLineNode: IXmlElement, currentMeasure: SourceMeasure, currentTimestamp: Fraction, previousTimestamp: Fraction,
                       voiceId?: number): WavyLine {
        let stoppedWavyLine: WavyLine = undefined;
        if (wavyLineNode && wavyLineNode.hasAttributes) {
            try {
                switch (wavyLineNode.attribute("type").value) {
                    case "start":
                        this.createNewMultiExpressionIfNeeded(currentMeasure, -1);
                        const other: WavyLine = currentMeasure.StaffLinkedExpressions[this.globalStaffIndex].find(expression =>
                            expression.Timestamp.Equals(this.getMultiExpression.Timestamp) &&
                            ![undefined, voiceId].includes(this.wavyLineVoices.get(expression.WavyLineStart)))?.WavyLineStart;
                        if (other && this.getMultiExpression.WavyLineStart) { // one wavy line per expression
                            this.getMultiExpression = new MultiExpression(currentMeasure, this.getMultiExpression.Timestamp.clone());
                            this.getMultiExpression.numberXml = -1;
                            currentMeasure.StaffLinkedExpressions[this.globalStaffIndex].push(this.getMultiExpression);
                        }
                        // (its own placement: a trill and its line under the staff, Vitali, Chaconne m59)
                        const line: WavyLine = new WavyLine(
                            this.readPlacement(wavyLineNode) === PlacementEnum.Below ? PlacementEnum.Below : PlacementEnum.Above);
                        if (other && voiceId !== undefined) {
                            other.VoiceId = this.wavyLineVoices.get(other);
                            line.VoiceId = voiceId;
                        }
                        this.getMultiExpression.WavyLineStart = line;
                        this.wavyLineVoices.set(line, voiceId);
                        line.ParentStartMultiExpression = this.getMultiExpression;
                        this.openWavyLines = this.openWavyLines.filter(open => open.voiceId !== voiceId);
                        this.openWavyLines.push({ line, voiceId });
                    break;
                    case "stop":
                        if (this.openWavyLines.length > 0) {
                            const open: { line: WavyLine, voiceId: number } = this.openWavyLines.find(o => o.voiceId === voiceId) ??
                                this.openWavyLines[this.openWavyLines.length - 1];
                            this.createNewMultiExpressionIfNeeded(currentMeasure, -1, currentTimestamp);
                            this.getMultiExpression.WavyLineEnd = open.line;
                            open.line.ParentEndMultiExpression = this.getMultiExpression;
                            stoppedWavyLine = open.line;
                            this.openWavyLines.splice(this.openWavyLines.indexOf(open), 1);
                        }
                    break;
                    case "continue":
                        //Seems we can ignore this for now. TODO: Look into when this is a barline child
                    break;
                    default:
                    break;
                }
            } catch (ex) {
                const errorMsg: string = ITextTranslation.translateText("ReaderErrorMessages/WavyLineError", "Error while reading wavy-line.");
                this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
                log.debug("ExpressionReader.addWavyLine", errorMsg, ex);
            }
        }
        return stoppedWavyLine;
    }
    private initialize(): void {
        this.placement = PlacementEnum.NotYetDefined;
        this.soundTempo = 0;
        this.soundTimestamp = undefined;
        this.explicitSoundTempo = undefined;
        this.soundDynamic = 0;
        this.soundDynamicTimestamp = undefined;
        this.offsetDivisions = 0;
    }
    private readPlacement(node: IXmlElement): PlacementEnum {
        const value: string = node.attribute("placement")?.value;
        if (value === "above") {
            return PlacementEnum.Above;
        } else if (value === "below") {
            return PlacementEnum.Below;
        } else {
            return PlacementEnum.NotYetDefined;
        }
    }
    private readExpressionPlacement(yPosAttr: IXmlAttribute, catchLogMessage: string): void {
        try {
            const y: number = this.readPosition(yPosAttr);
            if (y < 0) {
                this.placement = PlacementEnum.Below;
            } else if (y > 0) {
                this.placement = PlacementEnum.Above;
            }
        } catch (ex) {
            log.debug("ExpressionReader.readExpressionParameters", catchLogMessage, ex);
        }
    }
    private readPosition(posAttr: IXmlAttribute): number {
        try {
            const xOrY: number = parseInt(posAttr.value, 10);
            if (xOrY < 0) {
                this.placement = PlacementEnum.Below;
            } else if (xOrY > 0) {
                this.placement = PlacementEnum.Above;
            }
            return xOrY;
        } catch (ex) {
            log.debug("ExpressionReader.readExpressionParameters", ex);
        }
    }
    /** Parse a complex metronome mark with metronome-note elements and a metronome-relation (e.g. swing notation). */
    private parseComplexMetronomeMark(metronomeNode: IXmlElement, metronomeNotes: IXmlElement[],
                                      metronomeRelationNode: IXmlElement,
                                      currentMeasure: SourceMeasure, timestampFraction: Fraction): void {
        // Split metronome-note elements into left and right groups, divided by metronome-relation.
        // We iterate the raw children to determine ordering.
        const allChildren: IXmlElement[] = metronomeNode.elements();
        const leftNotes: MetronomeNote[] = [];
        const rightNotes: MetronomeNote[] = [];
        let leftTuplet: MetronomeTuplet | undefined;
        let rightTuplet: MetronomeTuplet | undefined;
        let passedRelation: boolean = false;
        let tieStarted: boolean = false;

        for (const child of allChildren) {
            if (child.name === "metronome-relation") {
                passedRelation = true;
                tieStarted = false;
                continue;
            }
            if (child.name !== "metronome-note") {
                continue;
            }
            const typeEl: IXmlElement = child.element("metronome-type");
            if (!typeEl) {
                continue;
            }
            const note: MetronomeNote = {
                type: typeEl.value,
                dots: child.elements("metronome-dot").length,
            };
            const beamEl: IXmlElement = child.element("metronome-beam");
            if (beamEl) {
                note.beam = beamEl.value; // "begin", "continue", "end"
            }
            // Tied to the preceding note if this tie stops or the preceding one starts: a note has only one
            //   metronome-tied, so the middle note of a chain has either.
            const tiedType: string = child.element("metronome-tied")?.attribute("type")?.value;
            if (tiedType === "stop" || tieStarted) {
                note.tied = true;
            }
            tieStarted = tiedType === "start";

            // Parse tuplet start/stop
            const tupletEl: IXmlElement = child.element("metronome-tuplet");
            if (tupletEl) {
                const tupletType: string = tupletEl.hasAttributes ? tupletEl.attribute("type")?.value : undefined;
                if (tupletType === "start") {
                    const actualEl: IXmlElement = tupletEl.element("actual-notes");
                    const normalEl: IXmlElement = tupletEl.element("normal-notes");
                    const bracketAttr: IXmlAttribute = tupletEl.attribute("bracket");
                    const showNumberAttr: IXmlAttribute = tupletEl.attribute("show-number");
                    const tuplet: MetronomeTuplet = {
                        actualNotes: actualEl ? parseInt(actualEl.value, 10) : 3,
                        normalNotes: normalEl ? parseInt(normalEl.value, 10) : 2,
                        bracket: bracketAttr ? bracketAttr.value === "yes" : true,
                        showNumber: showNumberAttr ? showNumberAttr.value : "actual",
                    };
                    // the tuplet belongs to the side it starts on, e.g. the right side of a swing mark
                    if (passedRelation) {
                        rightTuplet = tuplet;
                    } else {
                        leftTuplet = tuplet;
                    }
                }
                // tupletType === "stop" — tuplet ends on this note, handled below
            }

            if (passedRelation) {
                rightNotes.push(note);
            } else {
                leftNotes.push(note);
            }
        }

        // Build note groups
        const leftGroup: MetronomeNoteGroup = { notes: leftNotes, tuplet: leftTuplet };
        const rightGroup: MetronomeNoteGroup = { notes: rightNotes, tuplet: rightTuplet };
        this.addNoteEquation(metronomeNode, leftGroup, rightGroup, metronomeRelationNode.value, currentMeasure, timestampFraction);
    }

    /** Parse a note equation written with two beat units instead of metronome-note elements, e.g. quarter = dotted quarter
     *  (MusicXML's simpler form of a metric modulation). The first beat unit, with its dots and tied beat units, is the left
     *  side, the second one the right side.
     */
    private parseBeatUnitNoteEquation(metronomeNode: IXmlElement, currentMeasure: SourceMeasure, timestampFraction: Fraction): void {
        const leftNotes: MetronomeNote[] = [];
        const rightNotes: MetronomeNote[] = [];
        let notes: MetronomeNote[] = leftNotes;
        for (const child of metronomeNode.elements()) {
            if (child.name === "beat-unit") {
                if (leftNotes.length > 0) {
                    notes = rightNotes; // the second beat unit starts the right side
                }
                notes.push({ type: child.value, dots: 0 });
            } else if (child.name === "beat-unit-dot" && notes.length > 0) {
                notes[notes.length - 1].dots++;
            } else if (child.name === "beat-unit-tied" && child.element("beat-unit")) {
                notes.push({ type: child.element("beat-unit").value, dots: child.elements("beat-unit-dot").length, tied: true });
            }
        }
        this.addNoteEquation(metronomeNode, { notes: leftNotes }, { notes: rightNotes }, "equals", currentMeasure, timestampFraction);
    }

    /** Add a note equation (e.g. a swing mark or a metric modulation) as a metronome mark. Its BPM is the direction's
     *  sound tempo, or 0, which TemposCalculator replaces with the tempo in force times the equation's tempo factor.
     */
    private addNoteEquation(metronomeNode: IXmlElement, leftGroup: MetronomeNoteGroup, rightGroup: MetronomeNoteGroup,
                            relation: string, currentMeasure: SourceMeasure, timestampFraction: Fraction): void {
        const useCurrentFractionForPositioning: boolean =
            (metronomeNode.hasAttributes && metronomeNode.attribute("default-x") !== undefined);
        if (useCurrentFractionForPositioning) {
            this.directionTimestamp = Fraction.createFromFraction(timestampFraction);
        }

        // Create the tempo expression. Use the sound tempo from the parent <sound> element.
        this.createNewTempoExpressionIfNeeded(currentMeasure);
        const instantaneousTempoExpression: InstantaneousTempoExpression =
            new InstantaneousTempoExpression(undefined,
                                             this.placement,
                                             this.staffNumber,
                                             this.soundTempo,
                                             this.currentMultiTempoExpression,
                                             true);
        instantaneousTempoExpression.parentMeasure = currentMeasure;
        instantaneousTempoExpression.metronomeNoteGroupLeft = leftGroup;
        instantaneousTempoExpression.metronomeNoteGroupRight = rightGroup;
        instantaneousTempoExpression.metronomeRelation = relation;
        instantaneousTempoExpression.printObject = metronomeNode.attribute("print-object")?.value !== "no";

        this.musicSheet.HasBPMInfo = true;
        this.currentMultiTempoExpression.addExpression(instantaneousTempoExpression, "");
        this.currentMultiTempoExpression.CombinedExpressionsText = "test";
    }

    /** The words of a direction that are only an opening and a closing bracket around its dynamics, "(", <f/>, ")":
     *  one marking "(f)" (Vivaldi, Bassoon Concerto FVIII/6 m1; they were drawn as "f (" with ")" on a line below). The
     *  pieces are joined as within one <dynamics> (InstantaneousDynamicExpression.joinMarkingPieces()). As osmd_dart. */
    public static bracketedDynamic(dirNodes: IXmlElement[]): {open: IXmlElement, close: IXmlElement} {
        if (dirNodes?.length !== 3 || !dirNodes[1].element("dynamics") || dirNodes.some(node => node.elements().length !== 1)) {
            return undefined;
        }
        const open: string = dirNodes[0].element("words")?.value?.trim();
        const close: string = dirNodes[2].element("words")?.value?.trim();
        return open === "(" && close === ")" || open === "[" && close === "]" ? {open: dirNodes[0], close: dirNodes[2]} : undefined;
    }

    private interpretInstantaneousDynamics(dynamicsNode: IXmlElement,
                                           currentMeasure: SourceMeasure,
                                           inSourceMeasureCurrentFraction: Fraction,
                                           fromNotation: boolean,
                                           prefixPieces: string[] = [],
                                           suffixPieces: string[] = []): void {
        if (dynamicsNode.hasElements) {
            const numberXml: number = this.readNumber(dynamicsNode); // probably never given, just to comply with createExpressionIfNeeded()
            const dynamicsElements: IXmlElement[] = dynamicsNode.elements();
            // A single <dynamics> element may contain multiple symbols, e.g. <sf/><mp/>, and texts: joined as osmd-dart does.
            const expressionText: string = InstantaneousDynamicExpression.joinMarkingPieces([...prefixPieces, ...dynamicsElements
                .map((element: IXmlElement): string => element.name === "other-dynamics" ? element.value : element.name),
                ...suffixPieces]);
            if (expressionText) {
                // The playback dynamic of the marking: sf for <sf/><mp/> (sfmp) as well as for the same marking spelled
                //   letter by letter, ff for <other-dynamics>ffz</other-dynamics>, f for "f con fuoco", none for "cresc.".
                const dynamicEnum: DynamicEnum = InstantaneousDynamicExpression.dynamicEnumFromText(expressionText);
                // ToDo: make duplicate recognition an afterReadingModule, as we can't definitively check here if there is a repetition:
                // Compare with the active dynamic expression and only add it if there is a change in dynamic
                // Exception is when a repetition starts here, where the "repeated" dynamic might be desired.
                // see PR #767 where this was removed
                if (currentMeasure.Rules?.IgnoreRepeatedDynamics) {
                    // Compare the whole marking, not just its playback enum (the first symbol of a combined marking):
                    //   <sf/><p/> right after <sf/><mp/> is a different marking, not a repeated sf.
                    if (this.activeInstantaneousDynamic?.DynamicExpression?.toLowerCase() === expressionText.toLowerCase()) {
                        // repeated dynamic
                        return;
                    }
                }
                if (!fromNotation) {
                    this.createNewMultiExpressionIfNeeded(currentMeasure, numberXml, undefined, this.soundDynamicTimestamp);
                } else {
                    this.createNewMultiExpressionIfNeeded(currentMeasure, numberXml,
                        Fraction.createFromFraction(inSourceMeasureCurrentFraction));
                }
                // A second dynamic at the same position on the same staff, e.g. Finale's "ff marcato" written as <ff/> plus
                //   <other-dynamics>marcato</other-dynamics> in two <direction>s: the MultiExpression holds only one
                //   instantaneous dynamic, so combine both into one marking instead of losing the first one.
                const existingDynamic: InstantaneousDynamicExpression = this.getMultiExpression.InstantaneousDynamic;
                let markingText: string = expressionText;
                let markingEnum: DynamicEnum = dynamicEnum;
                if (existingDynamic && existingDynamic.StaffNumber === this.staffNumber &&
                    existingDynamic.DynamicExpression.toLowerCase() !== expressionText.toLowerCase()) {
                    if (existingDynamic.Placement === this.placement) {
                        markingText = existingDynamic.DynamicExpression + " " + expressionText;
                    }
                    markingEnum = existingDynamic.DynEnum ?? dynamicEnum; // the playback dynamic of "ff marcato" is the ff
                }
                const instantaneousDynamicExpression: InstantaneousDynamicExpression =
                    new InstantaneousDynamicExpression(
                        markingText,
                        this.soundDynamic,
                        this.placement,
                        this.staffNumber,
                        currentMeasure,
                        markingEnum);
                instantaneousDynamicExpression.InMeasureTimestamp = inSourceMeasureCurrentFraction.clone();
                instantaneousDynamicExpression.YPositionXml = ExpressionReader.readYPositionXml(dynamicsNode);
                this.getMultiExpression.addExpression(instantaneousDynamicExpression, "");
                if (existingDynamic) {
                    if (markingText !== existingDynamic.DynamicExpression && existingDynamic.Placement === this.placement) {
                        this.getMultiExpression.OtherSideDynamic = undefined;
                    } else if (existingDynamic.Placement === PlacementEnum.Above && this.placement === PlacementEnum.Below ||
                               existingDynamic.Placement === PlacementEnum.Below && this.placement === PlacementEnum.Above) {
                        this.getMultiExpression.OtherSideDynamic = existingDynamic;
                    }
                }
                // addExpression unnecessary now?:
                //const multiExpression = this.getMultiExpression(ExpressionType.InstantaneousDynamic, numberXml);
                //multiExpression.addExpression(instantaneousDynamicExpression, "");
                //this.initialize(); this is unnecessary, also done at the beginning of readExpressionParameters().
                //  initialize also resets this.placement to NotYetDefined, would be an issue for multiple direction-type nodes in one direction node.
                if (this.activeInstantaneousDynamic) {
                    this.activeInstantaneousDynamic.DynEnum = instantaneousDynamicExpression.DynEnum;
                    this.activeInstantaneousDynamic.DynamicExpression = instantaneousDynamicExpression.DynamicExpression;
                } else {
                    this.activeInstantaneousDynamic = new InstantaneousDynamicExpression(instantaneousDynamicExpression.DynamicExpression, 0,
                                                                                         PlacementEnum.NotYetDefined, 1, currentMeasure,
                                                                                         instantaneousDynamicExpression.DynEnum);
                }
                //}
            }
        }
    }
    private interpretWords(wordsNode: IXmlElement, text: string, currentMeasure: SourceMeasure, inSourceMeasureCurrentFraction: Fraction): void {
        this.wordsEnclosure = wordsNode.attribute("enclosure")?.value;
        const fontSizeText: string = wordsNode.attribute("font-size")?.value;
        this.wordsFontSize = fontSizeText !== undefined && !isNaN(Number.parseFloat(fontSizeText)) ? Number.parseFloat(fontSizeText) : undefined;
        const defaultXText: string = wordsNode.attribute("default-x")?.value;
        this.wordsDefaultX = defaultXText !== undefined && !isNaN(Number.parseFloat(defaultXText)) ? Number.parseFloat(defaultXText) : undefined;
        this.wordsJustify = wordsNode.attribute("justify")?.value;
        const defaultYText: string = wordsNode.attribute("default-y")?.value;
        this.wordsDefaultY = defaultYText !== undefined && !isNaN(Number.parseFloat(defaultYText)) ? Number.parseFloat(defaultYText) : undefined;
        const relativeXText: string = wordsNode.attribute("relative-x")?.value;
        this.wordsRelativeX = relativeXText !== undefined && !isNaN(Number.parseFloat(relativeXText)) ? Number.parseFloat(relativeXText) : undefined;
        this.wordsHalign = wordsNode.attribute("halign")?.value;
        this.wordsUpright = wordsNode.attribute("font-style")?.value === "normal";
        if (currentMeasure.Rules.IgnoreBracketsWords && (
            /^\(\s*\)$/.test(text) || /^\[\s*\]$/.test(text) // (*) and [*]
        )) { // regex: brackets with arbitrary white space in-between
            return;
        }
        let fontStyle: FontStyles;
        const fontStyleAttr: Attr = wordsNode.attribute("font-style");
        let fontStyleText: string;
        let fontWeightText: string;
        let fontColor: string;
        if (fontStyleAttr) {
            fontStyleText = fontStyleAttr.value;
            if (fontStyleText === "italic") {
                fontStyle = FontStyles.Italic;
            }
        }
        const fontWeightAttr: Attr = wordsNode.attribute("font-weight");
        if (fontWeightAttr) {
            fontWeightText = fontWeightAttr.value;
            if (fontWeightText === "bold") {
                fontStyle = FontStyles.Bold;
                if (fontStyleText === "italic") {
                    fontStyle = FontStyles.BoldItalic;
                }
            }
        }
        const colorAttr: Attr = wordsNode.attribute("color");
        if (colorAttr) {
            fontColor = musicXmlColorToCss(colorAttr.value, this.musicSheet.XmlColorAlphaLast);
        }
        const tempoFontStyle: FontStyles = ExpressionReader.readWordsFontStyle(wordsNode);
        const language: string = wordsNode.attribute("xml:lang")?.value;
        let defaultYXml: number;
        if (currentMeasure.Rules.PlaceWordsInsideStafflineFromXml) {
            const defaultYString: string = wordsNode.attribute("default-y")?.value;
            if (defaultYString?.length > 0) {
                defaultYXml = Number.parseInt(defaultYString, 10);
            }
        }
        if (text.length > 0) {
            // The caller has already added the divisions offset, also for words without default-x.
            this.directionTimestamp = Fraction.createFromFraction(inSourceMeasureCurrentFraction);
            if (!this.FineIsText && this.checkIfWordsNodeIsRepetitionInstruction(text)) {
                return;
            }
            this.fillMultiOrTempoExpression(text, currentMeasure, inSourceMeasureCurrentFraction, fontStyle, fontColor, defaultYXml, tempoFontStyle, language,
                                            ExpressionReader.readYPositionXml(wordsNode));
            // readExpressionParameters() initializes once per outer <direction>.
            // Resetting here loses placement/staff context needed by later
            // <direction-type> siblings (for example whitespace words + wedge).
        }
    }
    /** The staff a tempo expression is placed at: its own staff if the direction gives a placement, else undefined. */
    private placementStaffIndex(): number {
        return this.placementFromXml ? this.globalStaffIndex : undefined;
    }
    /** The font style a <words> node specifies with font-style and font-weight, or undefined if it specifies neither. */
    private static readWordsFontStyle(wordsNode: IXmlElement): FontStyles {
        const fontStyleText: string = wordsNode.attribute("font-style")?.value;
        const fontWeightText: string = wordsNode.attribute("font-weight")?.value;
        if (fontStyleText === undefined && fontWeightText === undefined) {
            return undefined;
        }
        const italic: boolean = fontStyleText === "italic";
        if (fontWeightText === "bold") {
            return italic ? FontStyles.BoldItalic : FontStyles.Bold;
        }
        return italic ? FontStyles.Italic : FontStyles.Regular;
    }
    /** The parts in fonts of their own of the words being read, for their UnknownExpression. */
    private wordsRuns: TextRun[];
    /** The CSS sizes of a `<words>` font-size, relative to the text's. */
    private static readonly cssFontScales: Map<string, number> = new Map([["xx-small", 9 / 16], ["x-small", 10 / 16], ["small", 13 / 16],
        ["medium", 1], ["large", 18 / 16], ["x-large", 24 / 16], ["xx-large", 32 / 16]]);
    /** The parts of the words of one direction in fonts of their own, where they differ in font-style or font-weight: a cast
     *  name in upright small capitals within italic words (Sullivan, When You're Lying Awake m196), a bold name before italic
     *  ones (Romberg, Stouthearted Men m88). Each `<words>` is in the font it names. Undefined for words in one font, which
     *  are drawn as before. Same as osmd-dart. */
    private static readTextRuns(dirNode: IXmlElement): TextRun[] {
        const nodes: IXmlElement[] = dirNode.elements();
        if (nodes.some(node => node.name !== "words")) {
            return undefined; // (a note symbol between the words)
        }
        const runs: TextRun[] = [];
        let firstSize: number;
        for (const words of nodes) {
            const length: number = TextRun.count(words.value);
            if (length === 0) {
                continue;
            }
            const sizeText: string = words.attribute("font-size")?.value.trim() ?? "";
            const size: number = sizeText !== "" && !isNaN(Number(sizeText)) ? Number(sizeText) : undefined;
            firstSize ??= size;
            const scale: number = size !== undefined && firstSize > 0 ? size / firstSize : ExpressionReader.cssFontScales.get(sizeText) ?? 1;
            const style: FontStyles = ExpressionReader.readWordsFontStyle(words) ?? FontStyles.Regular;
            const last: TextRun = runs[runs.length - 1];
            if (last?.fontStyle === style && last.scale === scale) {
                runs[runs.length - 1] = new TextRun(last.length + length, style, scale);
            } else {
                runs.push(new TextRun(length, style, scale));
            }
        }
        return runs.some(run => run.fontStyle !== runs[0].fontStyle) ? runs : undefined;
    }
    /** The first line of a (possibly multi-line) <words> text, trimmed. */
    private static firstTextLine(text: string): string {
        return text.split(/[\r\n]+/)[0].trim();
    }
    private readNumber(node: IXmlElement): number {
        let numberXml: number = 1; // default value
        const numberStringXml: string = node.attribute("number")?.value;
        if (numberStringXml) {
            numberXml = Number.parseInt(numberStringXml, 10);
        }
        return numberXml;
    }
    private interpretWedge(directionNode: IXmlElement, wedgeNode: IXmlElement,
        currentMeasure: SourceMeasure, inSourceMeasureCurrentFraction: Fraction, currentMeasureIndex: number,
        stopReadAt: Fraction = undefined): void {
        const wedgeNumberXml: number = this.readNumber(wedgeNode);

        const typeAttributeString: string = wedgeNode.attribute("type")?.value?.toLowerCase();

        // check for duplicate
        if (this.lastWedge && this.lastWedge.parentMeasure.MeasureNumberXML === currentMeasure.MeasureNumberXML &&
                this.lastWedge.StaffNumber === this.staffNumber &&
                this.placement === this.lastWedge.Placement &&
                this.WedgeYPosXml !== undefined &&
                this.lastWedge.YPosXml === this.WedgeYPosXml &&
                this.lastWedge.StartMultiExpression.Timestamp.Equals(this.directionTimestamp) &&
                (this.lastWedge.StartMultiExpression.PlaybackTimestamp ?? this.lastWedge.StartMultiExpression.Timestamp)
                    .Equals(this.soundDynamicTimestamp ?? this.directionTimestamp) &&
                this.lastWedge.DynamicType === ContDynamicEnum[typeAttributeString]

        ) {
            // duplicate, ignore
            return;
        }
        //Ending needs to use previous fraction, not current.
        //If current is used, when there is a system break it will mess up
        if (typeAttributeString === "stop") {
            const endOffset: Fraction = new Fraction(this.offsetDivisions, this.divisions * 4);
            const previousEnd: {measure: SourceMeasure, timestamp: Fraction} =
                this.wedgeStopAtPreviousMeasureEnd(currentMeasure, wedgeNumberXml, stopReadAt);
            if (previousEnd) {
                // (the drawn end goes to this measure's first note when it is in the same system,
                //   ContinuousDynamicExpression.StopWrittenAtNextMeasureStart)
                for (const open of this.openContinuousDynamicExpressions.filter(dyn => dyn.NumberXml === wedgeNumberXml)) {
                    open.StopWrittenAtNextMeasureStart = true;
                }
                this.addWedge(wedgeNode, previousEnd.measure, previousEnd.timestamp, endOffset);
                return;
            }
            // A stop with an <offset> is at its position plus the offset. It is often written at the start of the measure,
            //   before the notes it ends after (Medium High 24 Italian Songs: 138 of 152 such stops), so the note it ends under
            //   is only known once the measure is read: it is closed then (resolvePendingWedgeStops()). Read at its position, the
            //   wedge ended under the measure's first note and was drawn from there by the first note's length plus the offset:
            //   past its stop (Caccini, Amarilli; Giordani, Caro mio ben), or, with the next note's position before its start,
            //   as a 2-space ">" (Gasparini, Il mio bel foco m53). Same as osmd-dart.
            if (this.offsetDivisions !== 0 && stopReadAt) {
                const stopAt: Fraction = Fraction.plus(stopReadAt, endOffset);
                if (stopAt.RealValue > 0) {
                    const open: ContinuousDynamicExpression = this.openContinuousDynamicExpressions.find(dyn => dyn.NumberXml === wedgeNumberXml);
                    if (open) {
                        this.openContinuousDynamicExpressions = this.openContinuousDynamicExpressions.filter(dyn => dyn !== open);
                        open.wedgeBracket |= this.wedgeBracket;
                        this.pendingWedgeStops.push({ wedge: open, measure: currentMeasure, stopAt, endOffset });
                    } else {
                        // no wedge of this number open: the stop of a start written after it in this measure (addWedge(),
                        //   orphanWedgeStops; Handel, Affanni del pensier, piano m4: the stop at the measure's end, then the start)
                        this.orphanWedgeStops.push({ numberXml: wedgeNumberXml, measure: currentMeasure, readAt: stopAt.clone(), endOffset });
                    }
                    return;
                }
            }
            inSourceMeasureCurrentFraction = this.wedgeStopTimestamp(currentMeasure, stopReadAt, inSourceMeasureCurrentFraction);
            this.createNewMultiExpressionIfNeeded(currentMeasure, wedgeNumberXml, inSourceMeasureCurrentFraction);
            this.addWedge(wedgeNode, currentMeasure, inSourceMeasureCurrentFraction, endOffset, stopReadAt);
            return;
        }
        this.createNewMultiExpressionIfNeeded(currentMeasure, wedgeNumberXml, undefined, this.soundDynamicTimestamp);
        this.addWedge(wedgeNode, currentMeasure, inSourceMeasureCurrentFraction);
        // Keep the outer <direction> context for later <direction-type> siblings.
    }
    /**
     * Reads a `<figured-bass>`: a stack of figures under a bass note, each with a prefix, a number and a suffix, e.g. a 7
     * over a raised 5. The figures become a text like the words figures are usually written as (resolveFiguredBass()),
     * a line for each figure: a sign for the accidental and plus values, the strokes "slash", "back-slash" and "vertical"
     * drawn through the number and the "plus" after a number drawn as a cross on it (UnknownExpression.figureStrokes).
     * An `<extend>` draws a line after the figure to the figure with its stop. Same as osmd-dart.
     * @param timestamp the time of the figures: that of the note that follows them, after the <duration>s of the
     *                  figures before them over the same note
     */
    public readFiguredBass(node: IXmlElement, timestamp: Fraction): void {
        const figures: PendingFiguredBass = {
            extendStart: false, extendStop: false, lines: [],
            placement: this.readPlacement(node) === PlacementEnum.Above ? PlacementEnum.Above : PlacementEnum.Below,
            special: [], strokes: [], timestamp: timestamp.clone()
        };
        for (const figure of node.elements("figure")) {
            const prefix: string = figure.element("prefix")?.value?.trim() ?? "";
            const number: string = figure.element("figure-number")?.value?.trim() ?? "";
            const suffix: string = figure.element("suffix")?.value?.trim() ?? "";
            // (the "+" of a raised number stays in the text, for its room, and is drawn as the cross on the number)
            const stroke: string =
                number && (ExpressionReader.figureStrokeSuffixes.has(suffix) || suffix === "plus") ? suffix : "";
            const text: string = (ExpressionReader.figureSigns.get(prefix) ?? prefix) + number +
                (ExpressionReader.figureStrokeSuffixes.has(suffix) ? "" : ExpressionReader.figureSigns.get(suffix) ?? suffix);
            const extend: string = figure.element("extend")?.attribute("type")?.value;
            figures.extendStart = figures.extendStart || extend === "start";
            figures.extendStop = figures.extendStop || extend === "stop";
            if (text) {
                figures.lines.push(text);
                figures.strokes.push(stroke);
                figures.special.push(stroke !== "" || prefix === "plus" || suffix === "plus");
            } else if (extend === "stop" || extend === "continue") {
                // the line after a figure goes on here, in that figure's row: "5 4" to "- 3" has the 3 under the line, beside
                //   the 4 (Bach, BWV 1035 m4), not in the first row. A blank, so that it is a line of the text.
                figures.lines.push(" ");
                figures.strokes.push("");
                figures.special.push(false);
            }
        }
        while (figures.lines[figures.lines.length - 1] === " ") {
            figures.lines.pop();
            figures.strokes.pop();
            figures.special.pop();
        }
        this.pendingFiguredBass.push(figures);
    }

    /**
     * Makes the texts of the `<figured-bass>` elements read in measure (readFiguredBass()), once its directions are read.
     * Files that write their figures as words often give a `<figured-bass>` as well where words cannot say it (a raised
     * 5, a 6 with a stroke), and leave the figure out of the words or write it plain there: "7" over an empty line for
     * 7 over a raised 5. Such words of the same time and side are the same stack, so the figures take their place
     * instead of being drawn again beside them: their text becomes that of the figures. Figures without such words are
     * a text of their own. Called by the InstrumentReader at the end of every measure. Same as osmd-dart.
     */
    public resolveFiguredBass(measure: SourceMeasure): void {
        if (this.pendingFiguredBass.length === 0) {
            return;
        }
        const pending: PendingFiguredBass[] = this.pendingFiguredBass;
        this.pendingFiguredBass = [];
        const taken: Set<UnknownExpression> = new Set();
        for (const figures of pending) {
            if (figures.extendStop && this.openFigureExtend) {
                this.openFigureExtend.DashesEndMeasure = measure;
                this.openFigureExtend.DashesEndTimestamp = figures.timestamp.clone();
                this.openFigureExtend.DashesLineType = "solid";
                this.openFigureExtend = undefined;
            }
            if (figures.lines.length === 0) {
                continue;
            }
            const text: string = figures.lines.join("\n");
            let expression: UnknownExpression = this.figureWordsOf(measure, figures, taken);
            if (expression) {
                for (const multiExpression of measure.StaffLinkedExpressions[this.globalStaffIndex]) {
                    for (const entry of multiExpression.EntriesList) {
                        if (entry.expression === expression) {
                            entry.label = text;
                        }
                    }
                }
                expression.Label = text;
            } else {
                // (a text of its own, not one with the other words of its time)
                const multiExpression: MultiExpression = new MultiExpression(measure, figures.timestamp.clone());
                multiExpression.numberXml = -1;
                measure.StaffLinkedExpressions[this.globalStaffIndex].push(multiExpression);
                let textAlignment: TextAlignmentEnum = this.musicSheet.Rules.UnknownExpressionTextAlignment;
                if (this.musicSheet.Rules.CompactMode) {
                    textAlignment = TextAlignmentEnum.LeftBottom;
                }
                expression = new UnknownExpression(text, figures.placement, textAlignment, this.staffNumber);
                expression.fontStyle = FontStyles.Regular;
                expression.parentMeasure = measure;
                multiExpression.addExpression(expression, "");
            }
            taken.add(expression);
            if (figures.strokes.some(stroke => stroke !== "")) {
                expression.figureStrokes = figures.strokes;
            }
            if (figures.extendStart) {
                this.openFigureExtend = expression;
            }
        }
    }

    /** The words of measure that stand in for the figures of a `<figured-bass>` (see resolveFiguredBass()): words of
     *  their time and side whose lines are the figures, or the figures that can be written as plain text. */
    private figureWordsOf(measure: SourceMeasure, figures: PendingFiguredBass, taken: Set<UnknownExpression>): UnknownExpression {
        const figureLines: string[] = figures.lines.filter(line => line !== " ");
        const plain: string[] = figures.lines.filter((line, index) => !figures.special[index] && line !== " ");
        const same: (a: string[], b: string[]) => boolean =
            (a, b) => a.length === b.length && a.every((line, index) => line === b[index]);
        for (const multiExpression of measure.StaffLinkedExpressions[this.globalStaffIndex] ?? []) {
            if (!multiExpression.Timestamp.Equals(figures.timestamp)) {
                continue;
            }
            for (const expression of multiExpression.UnknownList) {
                const placement: PlacementEnum = expression.Placement === PlacementEnum.Above ? PlacementEnum.Above : PlacementEnum.Below;
                if (taken.has(expression) || placement !== figures.placement || expression.DashesWithoutText) {
                    continue;
                }
                const lines: string[] = (expression.Label ?? "").split(/[\n\r]+/g).map(line => line.trim()).filter(line => line !== "");
                if (same(lines, figureLines) || plain.length > 0 && same(lines, plain)) {
                    return expression;
                }
            }
        }
        return undefined;
    }

    /** Closes the wedges whose stop had an <offset> (see interpretWedge()), once the notes of their measure are read: each ends
     *  under the last staff entry of this staff before the stop, and its StopTimestamp is the stop with its offset.
     *  Called by the InstrumentReader at the end of every measure, with the end of its notes. Same as osmd-dart. */
    public resolvePendingWedgeStops(measureEnd: Fraction): void {
        this.endWedgesWithLostStop(measureEnd);
        for (const pending of this.pendingWedgeStops) {
            const end: Fraction = this.wedgeStopTimestamp(pending.measure, pending.stopAt, new Fraction(0, 1));
            pending.wedge.EndOffsetFraction = pending.endOffset;
            pending.wedge.StopTimestamp = end.lt(pending.stopAt) ? pending.stopAt.clone() : undefined;
            this.closeOpenContinuousDynamic(pending.wedge, pending.measure, end);
        }
        this.pendingWedgeStops = [];
        this.orphanWedgeStops = [];
    }
    /** Gives the wedges whose stop is lost (wedgesWithLostStop) their end. */
    private endWedgesWithLostStop(measureEnd: Fraction): void {
        this.wedgesWithLostStop.forEach((nextWedgeStart, wedge) => {
            if (!nextWedgeStart && !this.openContinuousDynamicExpressions.includes(wedge)) {
                return; // closed by a stop that followed it in the measure
            }
            const measure: SourceMeasure = wedge.parentMeasure;
            const start: Fraction = wedge.StartMultiExpression.Timestamp;
            let end: Fraction = nextWedgeStart ?? measureEnd;
            for (const multi of measure.StaffLinkedExpressions[this.globalStaffIndex] ?? []) {
                if (multi.InstantaneousDynamic && multi.Timestamp.gt(start) && multi.Timestamp.lt(end)) {
                    end = multi.Timestamp;
                }
            }
            this.openContinuousDynamicExpressions = this.openContinuousDynamicExpressions.filter(dyn => dyn !== wedge);
            this.pendingWedgeStops.push({ wedge, measure, stopAt: end.clone(), endOffset: new Fraction(0, 1) });
        });
        this.wedgesWithLostStop.clear();
    }
    /** Where a wedge stop read at the very start of a measure (`readAt` 0, no later <offset>) ends: at the last staff entry of
     *  this staff in the previous measure, if the wedge started before this measure. Such a stop closes the wedge at the barline
     *  (music21 writes the stop of a hairpin over a whole measure there; MuseScore writes it after the last note of that measure);
     *  ending it under the first note of this measure drew it into this measure, and into the next system at a system break
     *  (Schumann, Myrthen 19 m5-6). The drawn end is then the previous measure's end, as for a stop after its last note. */
    private wedgeStopAtPreviousMeasureEnd(currentMeasure: SourceMeasure, numberXml: number, readAt: Fraction
    ): {measure: SourceMeasure, timestamp: Fraction} {
        if (!readAt || readAt.RealValue !== 0 || this.offsetDivisions > 0) {
            return undefined;
        }
        const open: ContinuousDynamicExpression = this.openContinuousDynamicExpressions.find(dyn => dyn.NumberXml === numberXml);
        const start: MultiExpression = open?.StartMultiExpression;
        if (!start || start.SourceMeasureParent === currentMeasure) {
            return undefined;
        }
        const measures: SourceMeasure[] = this.musicSheet.SourceMeasures;
        const previous: SourceMeasure = measures[measures.length - 1];
        if (!previous || previous === currentMeasure) {
            return undefined;
        }
        let latest: Fraction = undefined;
        for (const container of previous.VerticalSourceStaffEntryContainers) {
            if (container.StaffEntries[this.globalStaffIndex] && (!latest || latest.lt(container.Timestamp))) {
                latest = container.Timestamp;
            }
        }
        if (!latest || start.SourceMeasureParent === previous && latest.lt(start.Timestamp)) {
            return undefined;
        }
        return {measure: previous, timestamp: latest.clone()};
    }
    /** The timestamp of a wedge stop read at `readAt`: the last staff entry of this staff starting before it, i.e. the note
     *  the wedge ends under. The start of the last note read (`previousFraction`) is that note only while the voices are
     *  read in time order: after a <backup> it belongs to another voice, e.g. a stop at the end of the measure after a held
     *  half note in the second voice would end a diminuendo over the second beat at the measure start (Schumann, Myrthen 17 m34). */
    private wedgeStopTimestamp(currentMeasure: SourceMeasure, readAt: Fraction, previousFraction: Fraction): Fraction {
        if (!readAt) {
            return previousFraction;
        }
        let latest: Fraction = undefined;
        for (const container of currentMeasure.VerticalSourceStaffEntryContainers) {
            if (!container.StaffEntries[this.globalStaffIndex] || !container.Timestamp.lt(readAt)) {
                continue;
            }
            if (!latest || latest.lt(container.Timestamp)) {
                latest = container.Timestamp;
            }
        }
        return latest ? latest.clone() : previousFraction;
    }
    private interpretRehearsalMark(
        text: string, currentMeasure: SourceMeasure,
        inSourceMeasureCurrentFraction: Fraction, currentMeasureIndex: number, enclosure?: string): void {
        // TODO create multi expression? for now we just need to have a static rehearsal mark though.
        // One mark per part (user decision 10-24, as printed): the mark is drawn above its own part, so a part's mark that
        //   the XML repeats on its second staff (Sibelius Op. 47 III piano, Mozart K. 313 II/III piano) is read once, while
        //   marks of different parts at the same measure (Prokofiev Op. 19 full score) are each kept.
        const firstStaffIndex: number = this.globalStaffIndex - (this.staffNumber - 1);
        const staffCount: number = this.instrument.Staves.length;
        const ofThisPart: boolean = currentMeasure.rehearsalExpressions.some(
            (existing: RehearsalExpression) => existing.staffIndex >= firstStaffIndex && existing.staffIndex < firstStaffIndex + staffCount);
        if (ofThisPart) {
            return;
        }
        const mark: RehearsalExpression = new RehearsalExpression(text, this.placement, this.globalStaffIndex, enclosure);
        if (inSourceMeasureCurrentFraction.RealValue > 0) {
            mark.timestamp = inSourceMeasureCurrentFraction.clone();
        }
        currentMeasure.rehearsalExpressions.push(mark);
    }
    private createNewMultiExpressionIfNeeded(currentMeasure: SourceMeasure, numberXml: number,
        timestamp: Fraction = undefined, playbackTimestamp: Fraction = undefined): MultiExpression {
        if (!timestamp) {
            timestamp = this.directionTimestamp;
        }
        let existingMultiExpression: MultiExpression = this.getMultiExpression;
        if (!existingMultiExpression ||
            existingMultiExpression &&
            (existingMultiExpression.SourceMeasureParent !== currentMeasure ||
                existingMultiExpression.numberXml !== numberXml ||
                !existingMultiExpression.Timestamp.Equals(timestamp) ||
                !(existingMultiExpression.PlaybackTimestamp ?? existingMultiExpression.Timestamp).Equals(playbackTimestamp ?? timestamp))) {
                    this.getMultiExpression = existingMultiExpression = new MultiExpression(currentMeasure, Fraction.createFromFraction(timestamp));
                    this.getMultiExpression.numberXml = numberXml;
                    this.getMultiExpression.PlaybackTimestamp = playbackTimestamp?.clone();
            currentMeasure.StaffLinkedExpressions[this.globalStaffIndex].push(existingMultiExpression);
        }
        return existingMultiExpression;
    }

    private static isSameMetronomeMark(mark: InstantaneousTempoExpression, beatUnit: string, dotCount: number, perMinute: string): boolean {
        for (const other of [mark].concat(mark.followingMetronomeMarks)) {
            const otherPerMinute: string = other.perMinuteText ?? String(other.TempoInBpm);
            if (other.beatUnit === beatUnit && other.dotCount === dotCount &&
                (otherPerMinute === perMinute || Number(perMinute) === other.TempoInBpm)) {
                return true;
            }
        }
        return false;
    }

    /** The metronome mark already read for this staff at the given time of the measure, if any. */
    private metronomeMarkAt(currentMeasure: SourceMeasure, timestamp: Fraction): InstantaneousTempoExpression {
        const last: InstantaneousTempoExpression = this.lastMetronomeMark?.expression;
        if (last?.parentMeasure === currentMeasure && last.StaffNumber === this.staffNumber &&
            this.lastMetronomeMark.timestamp.Equals(timestamp)) {
            return last;
        }
        return undefined;
    }

    private readDirectionTimestamp(offset: IXmlElement, sourceTimestamp: Fraction): Fraction {
        const timestamp: Fraction = sourceTimestamp.clone();
        if (offset) {
            const divisions: number = ExpressionReader.readDecimal(offset.value);
            if (Number.isFinite(divisions)) {
                timestamp.Add(new Fraction(divisions, 4 * this.divisions));
            }
        }
        return timestamp;
    }

    /** Returns the number of a MusicXML decimal, e.g. of an `<offset>` or a `<sound tempo>`: an optional sign and digits
     *  with an optional decimal point, e.g. "142.5", "-0.5", "+120." or ".5", with or without surrounding XML whitespace
     *  (spaces, tabs, line breaks). Returns NaN for any other text, e.g. "1e3", "120,5" or "", and an infinite number for
     *  a decimal too large for a number.
     */
    private static readDecimal(text: string): number {
        const decimal: string = text.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, "");
        return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(decimal) ? Number(decimal) : NaN;
    }

    /** The vertical position a `<words>` or `<dynamics>` element gives, in tenths of a staff space (see
     *  AbstractExpression.YPositionXml): its default-y plus its relative-y, or undefined without a default-y (a relative-y
     *  alone is relative to a position the file doesn't give). */
    private static readYPositionXml(node: IXmlElement): number {
        const defaultY: number = ExpressionReader.readDecimal(node.attribute("default-y")?.value ?? "");
        if (!Number.isFinite(defaultY)) {
            return undefined;
        }
        const relativeY: number = ExpressionReader.readDecimal(node.attribute("relative-y")?.value ?? "");
        return defaultY + (Number.isFinite(relativeY) ? relativeY : 0);
    }

    private createNewTempoExpressionIfNeeded(currentMeasure: SourceMeasure): void {
        if (!this.currentMultiTempoExpression ||
            this.currentMultiTempoExpression.SourceMeasureParent !== currentMeasure ||
            this.currentMultiTempoExpression.Timestamp !== this.directionTimestamp) {
            this.currentMultiTempoExpression = new MultiTempoExpression(currentMeasure, Fraction.createFromFraction(this.directionTimestamp));
            this.currentMultiTempoExpression.PlaybackTimestamp = this.soundTimestamp?.clone();
            this.currentMultiTempoExpression.PlaybackTempoInBpm = this.explicitSoundTempo;
            currentMeasure.TempoExpressions.push(this.currentMultiTempoExpression);
        }
    }
    private addWedge(wedgeNode: IXmlElement, currentMeasure: SourceMeasure, inSourceMeasureCurrentFraction: Fraction,
                     endOffset: Fraction = undefined, stopTimestamp: Fraction = undefined): void {
        if (wedgeNode !== undefined && wedgeNode.hasAttributes) {
            const numberXml: number = this.readNumber(wedgeNode);
            const type: string = wedgeNode.attribute("type").value.toLowerCase();
            try {
                if (type === "crescendo" || type === "diminuendo") {
                    const continuousDynamicExpression: ContinuousDynamicExpression =
                        new ContinuousDynamicExpression(
                            ContDynamicEnum[type],
                            this.placement,
                            this.staffNumber,
                            currentMeasure,
                            numberXml);
                    this.lastWedge = continuousDynamicExpression;
                    this.lastWedge.YPosXml = this.WedgeYPosXml;
                    // (a wedge of this number whose stop is lost ends where this one starts)
                    for (const open of this.openContinuousDynamicExpressions.filter(dyn => dyn.NumberXml === numberXml &&
                        this.wedgesWithLostStop.has(dyn) && this.directionTimestamp.gt(dyn.StartMultiExpression.Timestamp))) {
                        this.wedgesWithLostStop.set(open, this.directionTimestamp.clone());
                        this.openContinuousDynamicExpressions = this.openContinuousDynamicExpressions.filter(dyn => dyn !== open);
                    }
                    this.openContinuousDynamicExpressions.push(continuousDynamicExpression);
                    let multiExpression: MultiExpression = this.getMultiExpression;
                    if (!multiExpression) {
                        multiExpression = this.createNewMultiExpressionIfNeeded(currentMeasure, numberXml);
                    }
                    multiExpression.StartingContinuousDynamic = continuousDynamicExpression;
                    continuousDynamicExpression.StartMultiExpression = multiExpression;
                    continuousDynamicExpression.wedgeBracket = this.wedgeBracket;
                    if (this.wedgeVoice) {
                        currentMeasure.voiceWedges.push({staff: this.globalStaffIndex, voice: this.wedgeVoice, wedge: continuousDynamicExpression});
                    }
                    if (this.GraceNotesBefore > 0 && this.offsetDivisions === 0) {
                        continuousDynamicExpression.GraceNotesBeforeStart = this.GraceNotesBefore;
                    }
                    if (this.activeInstantaneousDynamic !== undefined &&
                        this.activeInstantaneousDynamic.StaffNumber === continuousDynamicExpression.StaffNumber) {
                        this.activeInstantaneousDynamic = undefined;
                    }
                    // a stop of this number read before the start in this measure, at a later time: the start's stop, closed
                    //   at the measure's end like a stop with an <offset>, when the note it ends under is known. "Later" is
                    //   against the wedge's own position (directionTimestamp), not the last note's: a stop at the same time
                    //   cannot be its end, the end is lost (wedgesWithLostStop)
                    const orphanStop: {numberXml: number, measure: SourceMeasure, readAt: Fraction, endOffset: Fraction} =
                        this.orphanWedgeStops.find(stop => stop.numberXml === numberXml && stop.measure === currentMeasure &&
                            stop.readAt.gt(this.directionTimestamp));
                    if (orphanStop) {
                        this.orphanWedgeStops = this.orphanWedgeStops.filter(stop => stop !== orphanStop);
                        this.openContinuousDynamicExpressions = this.openContinuousDynamicExpressions.filter(dyn => dyn !== continuousDynamicExpression);
                        this.pendingWedgeStops.push({ wedge: continuousDynamicExpression, measure: currentMeasure, stopAt: orphanStop.readAt,
                            endOffset: orphanStop.endOffset });
                    } else {
                        const atStart: number = this.orphanWedgeStops.findIndex(stop => stop.numberXml === numberXml &&
                            stop.measure === currentMeasure && stop.readAt.Equals(this.directionTimestamp));
                        if (atStart >= 0) {
                            this.orphanWedgeStops.splice(atStart, 1);
                            this.wedgesWithLostStop.set(continuousDynamicExpression, undefined);
                        }
                    }
                } else if (type === "stop") {
                    let closedOne: boolean = false;
                    for (const openCont of this.openContinuousDynamicExpressions) {
                        if (openCont.NumberXml === numberXml) {
                            // if (openCont.NumberXml === numberXml) { // was there supposed to be another check here? someone wrote the same check twice.
                            openCont.wedgeBracket |= this.wedgeBracket;
                            if (this.GraceNotesBefore > (openCont.GraceNotesBeforeStart ?? 0) && this.offsetDivisions === 0 &&
                                openCont.parentMeasure === currentMeasure && openCont.StartMultiExpression.Timestamp.Equals(this.directionTimestamp)) {
                                openCont.GraceNotesBeforeStop = this.GraceNotesBefore;
                            } else if (this.GraceNotesBefore === 0 && this.GraceNoteFollows && this.offsetDivisions === 0) {
                                openCont.GraceNotesBeforeStop = 0; // see MusicSheetCalculator.afterGraceNotesX()
                            }
                            openCont.EndOffsetFraction = endOffset;
                            openCont.StopTimestamp = stopTimestamp && inSourceMeasureCurrentFraction.lt(stopTimestamp) ?
                                stopTimestamp.clone() : undefined;
                            this.closeOpenContinuousDynamic(openCont, currentMeasure, inSourceMeasureCurrentFraction);
                            closedOne = true;
                        }
                    }
                    if (!closedOne && (stopTimestamp ?? inSourceMeasureCurrentFraction)) {
                        this.orphanWedgeStops.push({ numberXml, measure: currentMeasure, readAt: (stopTimestamp ?? inSourceMeasureCurrentFraction).clone(),
                            endOffset });
                    }
                }
            } catch (ex) {
                const errorMsg: string = "ReaderErrorMessages/WedgeError" + ", Error while reading Crescendo / Diminuendo.";
                this.musicSheet.SheetErrors.pushMeasureError(errorMsg);
                log.debug("ExpressionReader.addWedge", errorMsg, ex);
            }
        }
    }
    private fillMultiOrTempoExpression(inputString: string, currentMeasure: SourceMeasure, inSourceMeasureCurrentFraction: Fraction,
        fontStyle: FontStyles, fontColor: string, defaultYXml: number = undefined, tempoFontStyle: FontStyles = undefined, language: string = undefined,
        yPositionXml: number = undefined): void {
        if (!inputString) {
            return;
        }
        const tmpInputString: string = inputString.trim();
        // split string at enumerating words or signs
        //const splitStrings: string[] = tmpInputString.split(/([\s,\r\n]and[\s,\r\n]|[\s,\r\n]und[\s,\r\n]|[\s,\r\n]e[\s,\r\n]|[\s,\r\n])+/g);

        //for (const splitStr of splitStrings) {
        this.createExpressionFromString("", tmpInputString, currentMeasure, inSourceMeasureCurrentFraction, inputString, fontStyle, fontColor, defaultYXml,
                                        tempoFontStyle, language, yPositionXml);
        //}
    }
    /*
    private splitStringRecursive(input: [string, string], stringSeparators: string[]): [string, string][] {
        let text: string = input[1];
        let lastSeparator: string = input[0];
        let resultList: [string, string][] = [];
        for (let idx: number = 0, len: number = stringSeparators.length; idx < len; ++idx) {
            let stringSeparator: string = stringSeparators[idx];
            if (text.indexOf(stringSeparator) < 0) {
                continue;
            }
            let splitStrings: string[] = text.split(stringSeparator, StringSplitOptions.RemoveEmptyEntries);

            if (splitStrings.length !== 0) {
                resultList.push(...this.splitStringRecursive([lastSeparator, splitStrings[0]], stringSeparators));
                for (let index: number = 1; index < splitStrings.length; index++) {
                    resultList.push(...this.splitStringRecursive([stringSeparator, splitStrings[index]], stringSeparators));
                }
            } else {
                resultList.push(["", stringSeparator]);
            }
            break;
        }
        if (resultList.length === 0) {
            resultList.push(input);
        }
        return resultList;
    }
    */
    private createExpressionFromString(prefix: string, stringTrimmed: string,
                                       currentMeasure: SourceMeasure, inSourceMeasureCurrentFraction, inputString: string,
                                       fontStyle: FontStyles,
                                       fontColor: string,
                                       defaultYXml: number = undefined,
                                       tempoFontStyle: FontStyles = undefined, language: string = undefined,
                                       yPositionXml: number = undefined): boolean {
        // A multi-line <words> text is a tempo instruction only when its first line is one.
        // "La seconda volta\nmolto ritenuto" is a performance note that merely contains a tempo word
        // in its second line; classifying it as a tempo expression drew it on the first staff with
        // the tempo font and ignored its <staff> and placement.
        const tempoClassificationString: string = ExpressionReader.firstTextLine(stringTrimmed);
        const isInstantaneousTempo: boolean = InstantaneousTempoExpression.isInputStringInstantaneousTempo(tempoClassificationString);
        const isContinuousTempo: boolean = ContinuousTempoExpression.isInputStringContinuousTempo(tempoClassificationString);
        if (isInstantaneousTempo || isContinuousTempo) {
            // first check if there is already a tempo expression with the same function
            if (currentMeasure.TempoExpressions.length > 0) {
                for (let idx: number = 0, len: number = currentMeasure.TempoExpressions.length; idx < len; ++idx) {
                    const multiTempoExpression: MultiTempoExpression = currentMeasure.TempoExpressions[idx];
                    if (multiTempoExpression.Timestamp === this.directionTimestamp &&
                        multiTempoExpression.InstantaneousTempo !== undefined &&
                        multiTempoExpression.InstantaneousTempo.Label.indexOf(stringTrimmed) !== -1) {
                        return false;
                    }
                }
            }
            this.createNewTempoExpressionIfNeeded(currentMeasure); // TODO process fontStyle? (also for other expressions)
            this.currentMultiTempoExpression.CombinedExpressionsText = inputString;
            if (isInstantaneousTempo) {
                const instantaneousTempoExpression: InstantaneousTempoExpression = new InstantaneousTempoExpression(  stringTrimmed,
                                                                                                                      this.placement,
                                                                                                                      this.staffNumber,
                                                                                                                      this.soundTempo,
                                                                                                                      this.currentMultiTempoExpression);
                instantaneousTempoExpression.ColorXML = fontColor;
                instantaneousTempoExpression.fontStyle = tempoFontStyle;
                instantaneousTempoExpression.placementStaffIndex = this.placementStaffIndex();
                instantaneousTempoExpression.writtenStaffIndex = this.globalStaffIndex;
                instantaneousTempoExpression.language = language;
                this.currentMultiTempoExpression.addExpression(instantaneousTempoExpression, prefix);
                this.addWordExpressionForDashes(instantaneousTempoExpression, inSourceMeasureCurrentFraction);
                return true;
            }
            if (isContinuousTempo) {
                const continuousTempoExpression: ContinuousTempoExpression = new ContinuousTempoExpression(
                    stringTrimmed,
                    this.placement,
                    this.staffNumber,
                    this.currentMultiTempoExpression);
                continuousTempoExpression.ColorXML = fontColor;
                continuousTempoExpression.fontStyle = tempoFontStyle;
                continuousTempoExpression.placementStaffIndex = this.placementStaffIndex();
                continuousTempoExpression.writtenStaffIndex = this.globalStaffIndex;
                continuousTempoExpression.language = language;
                this.currentMultiTempoExpression.addExpression(continuousTempoExpression, prefix);
                this.addWordExpressionForDashes(continuousTempoExpression, inSourceMeasureCurrentFraction);
                return true;
            }
        }
        if (ContinuousDynamicExpression.isInputStringContinuousDynamic(stringTrimmed)) {
            // || InstantaneousDynamicExpression.isInputStringInstantaneousDynamic(stringTrimmed)
            //   looks like <words> never has instantaneous dynamics like p or sf, those are in <dynamics>.
            // if (InstantaneousDynamicExpression.isInputStringInstantaneousDynamic(stringTrimmed)) {
            //     if (this.openContinuousDynamicExpression !== undefined && !this.openContinuousDynamicExpression.EndMultiExpression) {
            //         this.closeOpenContinuousDynamic();
            //     }
            //     const instantaneousDynamicExpression: InstantaneousDynamicExpression =
            //         new InstantaneousDynamicExpression(
            //             stringTrimmed,
            //             this.soundDynamic,
            //             this.placement,
            //             this.staffNumber,
            //             currentMeasure);
            //     this.getMultiExpression.addExpression(instantaneousDynamicExpression, prefix);
            //     return true;
            // }
            // if (ContinuousDynamicExpression.isInputStringContinuousDynamic(stringTrimmed)) {
            const continuousDynamicExpression: ContinuousDynamicExpression =
                new ContinuousDynamicExpression(
                    undefined,
                    this.placement,
                    this.staffNumber,
                    currentMeasure,
                    -1,
                    stringTrimmed);
            continuousDynamicExpression.ColorXML = fontColor;
            continuousDynamicExpression.language = language;
            if (this.wordsHalign === "left" && Number.isFinite(this.wordsRelativeX)) {
                continuousDynamicExpression.wordRelativeX = this.wordsRelativeX;
            }
            this.wordsRelativeX = undefined;
            this.wordsHalign = undefined;
            // Close the word dynamic ("cresc.") still open at the last multi expression. A wedge is ended by its stop only:
            //   the last multi expression may be a wedge read before this text (Parisotti, Zingarella Canto m62: the wedge
            //   at beat 1.75 is read before "cres." at beat 1.5 and was closed before it began, a 2-space stub), or an already
            //   closed one (Legrenzi, Che fiero costume, piano m16: the diminuendo stopped on its first note ran on to the "cresc." of m17).
            const openWordContinuousDynamic: ContinuousDynamicExpression = this.getMultiExpression?.StartingContinuousDynamic;
            if (openWordContinuousDynamic?.Label && this.openContinuousDynamicExpressions.includes(openWordContinuousDynamic)) {
                this.closeOpenContinuousDynamic(openWordContinuousDynamic, currentMeasure, inSourceMeasureCurrentFraction);
            }
            // Each MultiExpression has one starting dynamic. Keep simultaneous words on opposite sides independent.
            if (openWordContinuousDynamic?.Label && openWordContinuousDynamic.Placement !== continuousDynamicExpression.Placement &&
                this.getMultiExpression?.StartingContinuousDynamic === openWordContinuousDynamic) {
                this.getMultiExpression = undefined;
            }
            this.createNewMultiExpressionIfNeeded(currentMeasure, -1);
            if (this.activeInstantaneousDynamic !== undefined && this.activeInstantaneousDynamic.StaffNumber === continuousDynamicExpression.StaffNumber) {
                this.activeInstantaneousDynamic = undefined;
            }
            this.openContinuousDynamicExpressions.push(continuousDynamicExpression);
            continuousDynamicExpression.StartMultiExpression = this.getMultiExpression;
            this.getMultiExpression.addExpression(continuousDynamicExpression, prefix);
            // a verbal dynamic is a text too: "cres. - - - -" (Parisotti, Selve amiche m26 "cres. - - assai")
            this.addWordExpressionForDashes(continuousDynamicExpression, inSourceMeasureCurrentFraction);
            return true;
        }
        if (MoodExpression.isInputStringMood(stringTrimmed)) {
            const multiExpression: MultiExpression = this.createNewMultiExpressionIfNeeded(currentMeasure, -1);
            currentMeasure.hasMoodExpressions = true;
            const moodExpression: MoodExpression = new MoodExpression(stringTrimmed, this.placement, this.staffNumber);
            moodExpression.fontStyle = fontStyle;
            moodExpression.uprightXml = this.wordsUpright;
            moodExpression.ColorXML = fontColor;
            moodExpression.language = language;
            moodExpression.YPositionXml = yPositionXml;
            multiExpression.addExpression(moodExpression, prefix);
            this.addWordExpressionForDashes(moodExpression, inSourceMeasureCurrentFraction);
            return true;
        }

        // create unknown:
        const unknownMultiExpression: MultiExpression = this.createNewMultiExpressionIfNeeded(currentMeasure, -1, inSourceMeasureCurrentFraction);
        // check here first if there might be a tempo expression doublette:
        if (currentMeasure.TempoExpressions.length > 0) {
            for (let idx: number = 0, len: number = currentMeasure.TempoExpressions.length; idx < len; ++idx) {
                const multiTempoExpression: MultiTempoExpression = currentMeasure.TempoExpressions[idx];
                if (multiTempoExpression.Timestamp === this.directionTimestamp &&
                    multiTempoExpression.InstantaneousTempo !== undefined &&
                    multiTempoExpression.EntriesList.length > 0 &&
                    !this.hasDigit(stringTrimmed)) {
                        // if at other parts of the score
                        if (this.globalStaffIndex > 0) {
                            // don't add duplicate TempoExpression
                            if (multiTempoExpression.EntriesList[0].label.indexOf(stringTrimmed) >= 0) {
                                return false;
                        } else {
                            break;
                        }
                    }
                }
            }
        }
        let textAlignment: TextAlignmentEnum = this.musicSheet.Rules.UnknownExpressionTextAlignment;
        if (this.musicSheet.Rules.CompactMode) {
            textAlignment = TextAlignmentEnum.LeftBottom;
        }
        const unknownExpression: UnknownExpression = new UnknownExpression(
            stringTrimmed, this.placement, textAlignment, this.staffNumber);
        unknownExpression.fontStyle = fontStyle;
        unknownExpression.ColorXML = fontColor;
        unknownExpression.language = language;
        unknownExpression.defaultYXml = defaultYXml;
        unknownExpression.textRuns = this.wordsRuns;
        unknownExpression.enclosure = this.wordsEnclosure;
        this.wordsEnclosure = undefined;
        unknownExpression.fontSizeXml = this.wordsFontSize;
        this.wordsFontSize = undefined;
        unknownExpression.defaultXXml = this.wordsDefaultX;
        unknownExpression.justifyXml = this.wordsJustify;
        unknownExpression.wordsDefaultY = this.wordsDefaultY;
        this.wordsDefaultX = undefined;
        this.wordsJustify = undefined;
        this.wordsDefaultY = undefined;
        unknownExpression.relativeXXml = this.wordsRelativeX;
        unknownExpression.halignXml = this.wordsHalign;
        this.wordsRelativeX = undefined;
        this.wordsHalign = undefined;
        unknownExpression.YPositionXml = yPositionXml;
        unknownExpression.parentMeasure = currentMeasure;
        unknownMultiExpression.addExpression(unknownExpression, prefix);
        this.addWordExpressionForDashes(unknownExpression, inSourceMeasureCurrentFraction);
        return false;
    }

    /**
     * Reads <dashes>: the dashed line that follows a text expression (e.g. "rit. - - -").
     * Exporters write the dashes either in the same <direction> as the <words> or in a separate <direction>,
     * possibly before the words. A start is attached to the word expression of the same staff and placement
     * at the same timestamp, or else to the last such word before it in the same measure or shortly before it.
     * Also reads a solid, dashed or dotted <bracket> (bracket) as such a line after the words of its start time, with the hooks
     * of its line-end ("8" with a dashed bracket ending in a hook, Nielsen, Clarinet Concerto Op.57 piano m265-284). A bracket
     * without a word at its start is drawn as its line alone (addWordlessBracketExpression()). As osmd-dart.
     */
    private interpretDashes(dashesNode: IXmlElement, currentMeasure: SourceMeasure, timestamp: Fraction, bracket: boolean = false): void {
        const type: string = dashesNode.attribute("type")?.value;
        const numberXml: number = this.readNumber(dashesNode);
        const lineEnd: string = dashesNode.attribute("line-end")?.value;
        const hook: string = lineEnd === "up" || lineEnd === "down" ? lineEnd : undefined;
        if (type === "start") {
            const lineType: string = dashesNode.attribute("line-type")?.value;
            const dashes: OpenDashes = {
                numberXml: numberXml,
                placement: this.placement,
                startMeasure: currentMeasure,
                startTimestamp: timestamp.clone(),
                bracket: bracket,
                lineType: bracket && (lineType === "solid" || lineType === "dotted") ? lineType : undefined,
                startHook: bracket ? hook : undefined,
                startRelativeY: bracket ? Number.parseFloat(dashesNode.attribute("relative-y")?.value) : undefined,
                startRelativeX: bracket ? Number.parseFloat(dashesNode.attribute("relative-x")?.value) : undefined,
            };
            for (const word of this.wordExpressionsOfMeasure) {
                if (word.placement === dashes.placement && word.timestamp.Equals(timestamp)) {
                    dashes.expression = word.expression; // the last one wins
                }
            }
            this.openDashes.push(dashes);
        } else if (type === "stop") {
            for (let i: number = this.openDashes.length - 1; i >= 0; i--) {
                const dashes: OpenDashes = this.openDashes[i];
                if (dashes.numberXml === numberXml && !dashes.bracket === !bracket && !dashes.endMeasure) {
                    dashes.endMeasure = currentMeasure;
                    dashes.endTimestamp = timestamp.clone();
                    if (bracket) {
                        dashes.endHook = hook;
                        const rise: number = (Number.parseFloat(dashesNode.attribute("relative-y")?.value) - dashes.startRelativeY) / 10;
                        dashes.rise = Number.isFinite(rise) && rise !== 0 ? rise : undefined;
                        const stopX: number = Number.parseFloat(dashesNode.attribute("relative-x")?.value);
                        if (currentMeasure === dashes.startMeasure && timestamp.Equals(dashes.startTimestamp) && stopX > dashes.startRelativeX) {
                            dashes.offsets = [dashes.startRelativeX / 10, stopX / 10];
                        }
                    }
                    this.finishDashesIfComplete(dashes);
                    break;
                }
            }
        }
    }

    private addWordExpressionForDashes(expression: AbstractExpression, timestamp: Fraction): void {
        const position: WordExpressionPosition = {expression: expression, timestamp: timestamp.clone(), placement: this.placement};
        this.wordExpressionsOfMeasure.push(position);
        // A later word of the dashes' time takes them over, as when the words are read before the dashes: the words of
        // one time are drawn as one text after its last word (Nielsen, Clarinet Concerto Op.57 piano m399: the dashes
        // written before "dim." and "poco rall." went with "dim.", which is drawn within "dim. poco rall.", and were not drawn).
        for (const dashes of this.openDashes.slice()) {
            if ((!dashes.expression || dashes.expressionReadAfter) && dashes.startMeasure === this.dashesMeasure &&
                dashes.placement === position.placement && dashes.startTimestamp.Equals(position.timestamp)) {
                dashes.expression = expression;
                dashes.expressionReadAfter = true;
                this.finishDashesIfComplete(dashes);
            }
        }
    }

    /** Called for each direction: when a new measure begins, dashes of the previous measure that found no word
     *  at their own timestamp are attached to the last word before them in it or shortly before it, or drawn without one. */
    private startMeasureForDashes(measure: SourceMeasure): void {
        if (measure === this.dashesMeasure) {
            return;
        }
        for (const dashes of this.openDashes.slice()) {
            if (dashes.expression || dashes.startMeasure === measure) {
                continue;
            }
            if (dashes.startMeasure === this.dashesMeasure && !dashes.bracket) {
                for (const word of this.wordExpressionsOfMeasure) {
                    if (word.placement === dashes.placement && word.timestamp.lte(dashes.startTimestamp)) {
                        dashes.expression = word.expression;
                        dashes.expressionBefore = !word.timestamp.Equals(dashes.startTimestamp);
                    }
                }
                dashes.expression = this.wordOfFirstOfTwoDashes(dashes) ?? dashes.expression;
                // Engravers put the line after a word at the end of a measure, so its dashes can start in the next measure
                // (Reger, Suite Op.131d No.1 I m7-8: "cresc." in m7, the dashes from the start of m8).
                if (!dashes.expression) {
                    dashes.expression = this.wordExpressionBeforeDashesMeasure(dashes.placement);
                    dashes.expressionInEarlierMeasure = dashes.expression !== undefined;
                }
                // or before a gradual change a little later in the measure (Wieniawski, Violin Concerto No. 2 III m11, piano: the
                //   dashes from the first note, "crescendo" at the second): the line is that of the word
                dashes.expression ??= this.wordExpressionsOfMeasure.find(word => word.placement === dashes.placement &&
                    word.timestamp.gt(dashes.startTimestamp) && ExpressionReader.isGradual(word.expression) &&
                    (dashes.endMeasure !== dashes.startMeasure || word.timestamp.lt(dashes.endTimestamp)))?.expression;
            }
            if (!dashes.expression && dashes.startMeasure === this.dashesMeasure) {
                this.addWordlessBracketExpression(dashes);
            }
            if (dashes.expression) {
                this.finishDashesIfComplete(dashes);
            } else {
                this.openDashes.splice(this.openDashes.indexOf(dashes), 1); // of a measure read before, without an end
            }
        }
        for (const word of this.wordExpressionsOfMeasure) {
            const last: {word: WordExpressionPosition, measureIndex: number} = this.lastWordExpressions.get(word.placement);
            if (last?.measureIndex !== this.dashesMeasureIndex || last.word.timestamp.lte(word.timestamp)) {
                this.lastWordExpressions.set(word.placement, {word: word, measureIndex: this.dashesMeasureIndex});
            }
        }
        this.dashesMeasureIndex = this.musicSheet.SourceMeasures.length; // the sheet has the measures before the one being read
        this.dashesMeasure = measure;
        this.wordExpressionsOfMeasure = [];
    }

    /** The word of dashes if another line that starts after them follows the same word: a dynamic and a tempo word at one time,
     *  each with its line ("dim. - - -" over "ritard. - - -", Lalo, Cello Concerto I solo part m110: both went with "ritard." and
     *  one was drawn), the first line that of the first word. Else undefined. As osmd-dart. */
    private wordOfFirstOfTwoDashes(dashes: OpenDashes): AbstractExpression {
        const wordsBefore: (line: OpenDashes) => WordExpressionPosition[] = (line: OpenDashes) =>
            this.wordExpressionsOfMeasure.filter(word => word.placement === line.placement && word.timestamp.lte(line.startTimestamp));
        const [first, last]: WordExpressionPosition[] = wordsBefore(dashes).slice(-2);
        const isDynamic: (e: AbstractExpression) => boolean = (e: AbstractExpression) => e instanceof ContinuousDynamicExpression;
        const isTempo: (e: AbstractExpression) => boolean = (e: AbstractExpression) => e instanceof AbstractTempoExpression;
        if (!last || !first.timestamp.Equals(last.timestamp) ||
            !(isDynamic(first.expression) && isTempo(last.expression) || isTempo(first.expression) && isDynamic(last.expression))) {
            return undefined;
        }
        const other: boolean = this.openDashes.slice(this.openDashes.indexOf(dashes) + 1).some(line =>
            !line.expression && !line.bracket && line.startMeasure === dashes.startMeasure && line.placement === dashes.placement &&
            wordsBefore(line).pop() === last);
        return other ? first.expression : undefined;
    }

    /** The last word of the measure before dashesMeasure, or two or three measures before if it is a gradual change ("cresc.",
     *  "rit."), whose line can start late (Reger, Suite Op.131d No.1 II m96-100: "poco a poco sempre rit." in m96, the dashes from
     *  m98; Sitt, Albumblaetter Op.39 III viola part m73-76: "poco a poco ritard." in m73, the dashes in m76). */
    private wordExpressionBeforeDashesMeasure(placement: PlacementEnum): AbstractExpression {
        const last: {word: WordExpressionPosition, measureIndex: number} = this.lastWordExpressions.get(placement);
        const expression: AbstractExpression = last?.word.expression;
        return last && this.dashesMeasureIndex - last.measureIndex <= (ExpressionReader.isGradual(expression) ? 3 : 1) ? expression : undefined;
    }

    private static isGradual(expression: AbstractExpression): boolean {
        return expression instanceof ContinuousDynamicExpression || expression instanceof ContinuousTempoExpression ||
            // "poco a poco sempre rit.", read as a tempo word or as other words
            (expression instanceof AbstractTempoExpression || expression instanceof UnknownExpression) &&
                ExpressionReader.gradualWords.test(expression.Label);
    }

    /** A bracket without a word at its start (an editorial bracket over notes, C.P.E. Bach, Concerto in A major Wq 172
     *  cello part II m44-45) and dashes without a word at, before or after it (Paganini, Caprice No. 9 m4-9: the line of words
     *  three measures before; Chopin, Cello Sonata Op.65 I m199-208: that of a note's string, "2ª - - -") are drawn as their
     *  line and hooks alone: from an expression without text at its start, at the time and on the side of the bracket (see
     *  MusicSheetCalculator.calculateExpressionDashes()). Same as osmd-dart. */
    private addWordlessBracketExpression(dashes: OpenDashes): void {
        const previousMultiExpression: MultiExpression = this.getMultiExpression;
        const multiExpression: MultiExpression = this.createNewMultiExpressionIfNeeded(dashes.startMeasure, -1, dashes.startTimestamp);
        this.getMultiExpression = previousMultiExpression;
        const expression: UnknownExpression = new UnknownExpression("", dashes.placement, TextAlignmentEnum.LeftBottom, this.staffNumber);
        expression.parentMeasure = dashes.startMeasure;
        expression.DashesWithoutText = true;
        multiExpression.addExpression(expression, "");
        dashes.expression = expression;
    }

    private finishDashesIfComplete(dashes: OpenDashes): void {
        if (!dashes.expression || !dashes.endMeasure) {
            return;
        }
        dashes.expression.DashesEndMeasure = dashes.endMeasure;
        dashes.expression.DashesEndTimestamp = dashes.endTimestamp;
        const startsLater: boolean = dashes.expressionBefore || dashes.expressionInEarlierMeasure;
        dashes.expression.DashesStartMeasure = startsLater ? dashes.startMeasure : undefined;
        dashes.expression.DashesStartTimestamp = startsLater ? dashes.startTimestamp : undefined;
        dashes.expression.DashesStartInLaterMeasure = dashes.expressionInEarlierMeasure;
        dashes.expression.DashesLineType = dashes.lineType;
        dashes.expression.DashesStartHook = dashes.startHook;
        dashes.expression.DashesEndHook = dashes.endHook;
        dashes.expression.DashesRise = dashes.rise;
        dashes.expression.DashesOffsets = dashes.offsets;
        this.openDashes.splice(this.openDashes.indexOf(dashes), 1);
    }
    private closeOpenContinuousDynamic(openContinuousDynamicExpression: ContinuousDynamicExpression, endMeasure: SourceMeasure, timestamp: Fraction): void {
        if (!openContinuousDynamicExpression) {
            return;
        }
        const numberXml: number = openContinuousDynamicExpression.NumberXml;
        openContinuousDynamicExpression.EndMultiExpression = this.createNewMultiExpressionIfNeeded(
            endMeasure, numberXml, timestamp);
        openContinuousDynamicExpression.StartMultiExpression.EndingContinuousDynamic = openContinuousDynamicExpression;
        this.openContinuousDynamicExpressions = this.openContinuousDynamicExpressions.filter(dyn => dyn !== openContinuousDynamicExpression);
    }
    private closeOpenContinuousTempo(endTimestamp: Fraction): void {
        this.openContinuousTempoExpression.AbsoluteEndTimestamp = endTimestamp;
        this.openContinuousTempoExpression = undefined;
    }
    private checkIfWordsNodeIsRepetitionInstruction(inputString: string): boolean {
        inputString = inputString.trim().toLowerCase();
        if (inputString === "coda" ||
            inputString === "tocoda" ||
            inputString === "to coda" ||
            inputString === "fine" ||
            inputString === "d.c." ||
            inputString === "dacapo" ||
            inputString === "da capo" ||
            inputString === "d.s." ||
            inputString === "dalsegno" ||
            inputString === "dal segno" ||
            inputString === "d.c. al fine" ||
            inputString === "d.s. al fine" ||
            inputString === "d.c. al coda" ||
            inputString === "d.s. al coda") {
            return true;
        }
        return false;
    }
    private hasDigit(input: string): boolean {
        return /\d/.test(input);
    }
}
