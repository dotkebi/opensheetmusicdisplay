import {PlacementEnum, AbstractExpression} from "./AbstractExpression";
import {MultiExpression} from "./MultiExpression";
import {DynamicExpressionSymbolEnum} from "./DynamicExpressionSymbolEnum";
//import {ArgumentOutOfRangeException} from "../../Exceptions";
import {InvalidEnumArgumentException} from "../../Exceptions";
import { log } from "../../../Common/Logging";
import { SourceMeasure } from "../SourceMeasure";
import { Fraction } from "../../../Common/DataObjects/Fraction";
import { Dictionary } from "typescript-collections";

export class InstantaneousDynamicExpression extends AbstractExpression {
    constructor(dynamicExpression: string, soundDynamics: number, placement: PlacementEnum, staffNumber: number,
                measure: SourceMeasure, dynamicEnum?: DynamicEnum) {
        super(placement);
        this.parentMeasure = measure;
        this.dynamicExpression = dynamicExpression;
        this.dynamicEnum = dynamicEnum ?? InstantaneousDynamicExpression.dynamicEnumFromText(dynamicExpression);
        this.soundDynamic = soundDynamics;
        this.staffNumber = staffNumber;
    }

    private multiExpression: MultiExpression;
    private dynamicExpression: string;
    private dynamicEnum: DynamicEnum;
    private soundDynamic: number;
    private staffNumber: number;
    private length: number;
    public InMeasureTimestamp: Fraction;

    public get ParentMultiExpression(): MultiExpression {
        return this.multiExpression;
    }
    public set ParentMultiExpression(value: MultiExpression) {
        this.multiExpression = value;
    }
    /** The marking as written, e.g. "sfmp" for <sf/><mp/>, "ffz" or "cresc." from <other-dynamics>. This is what gets rendered. */
    public get DynamicExpression(): string {
        return this.dynamicExpression;
    }
    public set DynamicExpression(value: string) {
        this.dynamicExpression = value;
    }
    public get DynEnum(): DynamicEnum {
        return this.dynamicEnum;
    }
    public set DynEnum(value: DynamicEnum) {
        this.dynamicEnum = value;
    }
    public get SoundDynamic(): number {
        return this.soundDynamic;
    }
    public set SoundDynamic(value: number) {
        this.soundDynamic = value;
    }
    public get Placement(): PlacementEnum {
        return this.placement;
    }
    public set Placement(value: PlacementEnum) {
        this.placement = value;
    }
    public get StaffNumber(): number {
        return this.staffNumber;
    }
    public set StaffNumber(value: number) {
        this.staffNumber = value;
    }
    public get Length(): number {
        if (Math.abs(this.length) < 0.0001) {
            this.length = this.calculateLength();
        }
        return this.length;
    }
    public get MidiVolume(): number {
        return this.Volume * 127;
    }

    /** The relative volume (0 to 1) of this marking, from its OSMD instance's table (EngravingRules.DynamicToRelativeVolumeDict,
     *  e.g. osmd.EngravingRules.DynamicToRelativeVolumeDict.setValue(DynamicEnum.p, 0.3)). Undefined for a marking created
     *  without a measure (and so without rules), which the MusicXML reader doesn't do.
     */
    public get Volume(): number {
        if (this.PlaybackOnly) {
            return this.PlaybackVolume ?? 0.5;
        }
        return this.parentMeasure?.Rules?.DynamicToRelativeVolumeDict.getValue(this.dynamicEnum);
    }

    /** Only for playback, never drawn: the dynamic of a <sound dynamics> given to words (MultiExpression.PlaybackDynamic).
     *  Its Volume is PlaybackVolume. Same as osmd-dart (Tchaikovsky Op.35 II m48 "più f", 2026-12-03). */
    public PlaybackOnly: boolean = false;
    /** The level of a PlaybackOnly dynamic, set by resolvePlaybackVolumes() when the sheet is read. */
    public PlaybackVolume: number;

    /** Has a level of its own for playback: a dynamic of the volume table (not a relative marking like "più f",
     *  DynamicEnum.other), or a PlaybackOnly one with its sound value. */
    public get HasPlaybackLevel(): boolean {
        if (this.PlaybackOnly) {
            return this.PlaybackVolume !== undefined;
        }
        return this.dynamicEnum !== DynamicEnum.other &&
            !!this.parentMeasure?.Rules?.DynamicToRelativeVolumeDict.containsKey(this.dynamicEnum);
    }

    /** The <sound dynamics> value of each marking of the volume table as the 81sabo corpus writes it (the most common value
     *  per marking), from ppp to fff. */
    private static get defaultSoundOfLevel(): [DynamicEnum, number][] {
        // a getter: DynamicEnum is declared after this class in the module, so it isn't available while the class's
        //   statics are initialized
        return [
            [DynamicEnum.ppp, 19], [DynamicEnum.pp, 31], [DynamicEnum.p, 44], [DynamicEnum.mp, 57],
            [DynamicEnum.mf, 69], [DynamicEnum.f, 88], [DynamicEnum.ff, 107], [DynamicEnum.fff, 114],
        ];
    }

    /** Sets PlaybackVolume of the PlaybackOnly dynamics of `dynamics` (all the instantaneous dynamics of a sheet) from their
     *  <sound dynamics>: between the levels of the volume table at the sound values the sheet gives its printed markings
     *  (the median per marking), the markings it doesn't use at the corpus' values. Exporters scale the value differently
     *  (Finale writes p as 54, the 81sabo generators 44), so a value is read against the sheet's own: words with the sound
     *  of the dynamic in force keep its level, "più f" after f with the sound of ff is played ff. Same as osmd-dart.
     */
    public static resolvePlaybackVolumes(dynamics: InstantaneousDynamicExpression[],
                                         volumeDict: Dictionary<DynamicEnum, number>): void {
        const written: Map<DynamicEnum, number[]> = new Map<DynamicEnum, number[]>();
        const levels: DynamicEnum[] = InstantaneousDynamicExpression.defaultSoundOfLevel.map(([level]) => level);
        for (const dynamic of dynamics) {
            if (!dynamic.PlaybackOnly && dynamic.soundDynamic > 0 && levels.indexOf(dynamic.dynamicEnum) >= 0 &&
                (dynamic.dynamicExpression ?? "").trim().toLowerCase() === DynamicEnum[dynamic.dynamicEnum]) {
                if (!written.has(dynamic.dynamicEnum)) {
                    written.set(dynamic.dynamicEnum, []);
                }
                written.get(dynamic.dynamicEnum).push(dynamic.soundDynamic);
            }
        }
        // (sound value, level), increasing in both
        const anchors: [number, number][] = InstantaneousDynamicExpression.defaultSoundOfLevel.map(([level, sound]) => {
            const values: number[] = written.get(level)?.slice().sort((a, b) => a - b);
            return [values ? values[Math.floor(values.length / 2)] : sound, volumeDict.getValue(level)];
        });
        // a default between two of the sheet's own values that breaks the order is left out
        const ordered: [number, number][] = [];
        for (let i: number = 0; i < anchors.length; i++) {
            const own: boolean = written.has(levels[i]);
            if (!own &&
                ((ordered.length > 0 && anchors[i][0] <= ordered[ordered.length - 1][0]) ||
                 anchors.some((anchor, j) => j > i && written.has(levels[j]) && anchor[0] <= anchors[i][0]))) {
                continue;
            }
            if (ordered.length > 0 && anchors[i][0] <= ordered[ordered.length - 1][0]) {
                continue; // the sheet's own values out of order: keep the first
            }
            ordered.push(anchors[i]);
        }
        for (const dynamic of dynamics) {
            if (!dynamic.PlaybackOnly || dynamic.soundDynamic <= 0) {
                continue;
            }
            const v: number = dynamic.soundDynamic;
            let level: number;
            if (v <= ordered[0][0]) {
                level = ordered[0][1];
            } else if (v >= ordered[ordered.length - 1][0]) {
                level = ordered[ordered.length - 1][1];
            } else {
                let i: number = 1;
                while (ordered[i][0] < v) {
                    i++;
                }
                const [s0, l0] = ordered[i - 1];
                const [s1, l1] = ordered[i];
                level = l0 + (l1 - l0) * (v - s0) / (s1 - s0);
            }
            dynamic.PlaybackVolume = level;
        }
    }

    /** The MusicXML dynamics elements made of dynamic letters (all but <other-dynamics> and <n/>), as written: lower case. */
    public static readonly musicXmlDynamicNames: ReadonlySet<string> = new Set([
        "p", "pp", "ppp", "pppp", "ppppp", "pppppp", "f", "ff", "fff", "ffff", "fffff", "ffffff",
        "mp", "mf", "sf", "sfp", "sfpp", "fp", "rf", "rfz", "sfz", "sffz", "fz", "pf", "sfzp",
    ]);

    /** Whether words with this text are drawn like a dynamic: the whole text is the name of a MusicXML dynamic, in lower
     *  case ("rfz", "fz" or "sf" written as words — printed as dynamics in the sources, Handel, Se pietà, piano m3,
     *  Mozart/Boehm, Andante op. 86, piano m40). "F", "R", "rfz portando" are words. User decision B (2026-10-18); as in
     *  osmd-dart, which draws them with its dynamics' glyphs. */
    public static isWordsDrawnAsDynamic(text: string): boolean {
        return InstantaneousDynamicExpression.musicXmlDynamicNames.has((text ?? "").trim());
    }

    public static isInputStringInstantaneousDynamic(inputString: string): boolean {
        if (!inputString) { return false; }
        return InstantaneousDynamicExpression.isStringInStringList(InstantaneousDynamicExpression.listInstantaneousDynamics, inputString);
    }

    /**
     * The playback dynamic (DynEnum) for the text of a marking, or undefined if the text doesn't denote one:
     * - the whole text, if it is a known dynamic: "sfz", "MF", "pf"
     * - for a plain sequence of dynamics letters, the longest known dynamic it starts with, i.e. the first symbol of a
     *   combined marking: "sfmp" -> sf, "ffz" -> ff (also how Finale, Sibelius and MuseScore write these in <other-dynamics>)
     * - for a text, its leading dynamic word: "f con fuoco" -> f, "p dolce" -> p. A dynamic letter that merely starts a
     *   longer word doesn't count ("fine", "forte", "pesante"), nor does a text not starting with a dynamic ("cresc.", "più f").
     * - for an editorial dynamic in parentheses or brackets, the same for the text inside: "(p)", "[ f ]", "[p] dolce" -> p, f, p
     *   (Haydn Hob. VIIb:2, IMC edition, m59 (p)/(mf); OpenScore's [p]).
     * - "sempre X" and "subito X" are X: "sempre pp" -> pp. A relative marking (più, meno, poco ...) has none: in playback
     *   it keeps the staff's preceding level (02front midi-extraction, user decision 2026-10-24 (a)).
     * Same rules as osmd-dart.
     */
    public static dynamicEnumFromText(text: string): DynamicEnum {
        const normalized: string = InstantaneousDynamicExpression.withoutLeadingBrackets(
            InstantaneousDynamicExpression.withoutLeadingQualifier(
                InstantaneousDynamicExpression.withoutLeadingBrackets(text?.trim().toLowerCase())));
        if (!normalized) {
            return undefined;
        }
        if (!InstantaneousDynamicExpression.knownDynamicNames) {
            // built lazily: DynamicEnum is declared after this class in the module, so it isn't available while the
            //   class's statics are initialized
            InstantaneousDynamicExpression.knownDynamicNames = Object.keys(DynamicEnum)
                .filter((key: string): boolean => isNaN(Number(key)) && key !== "other")
                .sort((a: string, b: string): number => b.length - a.length); // longest first: "sff" before "sf" before... ("s" is none)
        }
        const leadingDynamic: string = InstantaneousDynamicExpression.knownDynamicNames.find(
            (name: string): boolean => normalized.startsWith(name));
        if (!leadingDynamic) {
            return undefined;
        }
        const rest: string = normalized.substring(leadingDynamic.length);
        const isSymbolSequence: boolean = /^[pfmsrzn]+$/.test(normalized);
        if (rest.length === 0 || isSymbolSequence || !/^[a-zà-ÿ]/.test(rest)) {
            return DynamicEnum[leadingDynamic];
        }
        return undefined; // the dynamic letter(s) just start a longer word, e.g. "fine"
    }

    /** "sempre pp" -> "pp", "subito p" -> "p": the text without a leading sempre or subito. */
    private static withoutLeadingQualifier(text: string): string {
        return text?.replace(/^(sempre|subito)\s+/, "");
    }

    /** The text of a marking from the pieces of its <dynamics> (element names and <other-dynamics> texts), as osmd-dart
     *  joins them: trimmed, with a space between them except between dynamic letters (<sf/><mp/> "sfmp", "s" + <fp/> "sfp",
     *  also SMuFL dynamics glyphs), after an opening bracket and before a closing bracket or a period ("(f)", "m.v.").
     *  <ff/> + "très marqué" is "ff très marqué", "più " + <f/> "più f". */
    public static joinMarkingPieces(pieces: string[]): string {
        const isDynamicLetters: (piece: string) => boolean = (piece: string): boolean => /^[pfmsrzn\uE520-\uE54F]+$/i.test(piece);
        let text: string = "";
        let previous: string = undefined;
        for (const piece of pieces.map((value: string): string => (value ?? "").trim()).filter((value: string): boolean => !!value)) {
            const glued: boolean = previous === undefined || isDynamicLetters(previous) && isDynamicLetters(piece) ||
                /[([]$/.test(previous) || /^[)\].,]/.test(piece);
            text += (glued ? "" : " ") + piece;
            previous = piece;
        }
        return text;
    }

    /** The text with the parentheses or brackets around its start removed: "( p )" -> "p", "[p]dolce" -> "p dolce".
     *  Unchanged if it doesn't start with one or the closing one is missing ("(p", "[p)"). */
    private static withoutLeadingBrackets(text: string): string {
        const closing: string = text?.startsWith("(") ? ")" : text?.startsWith("[") ? "]" : undefined;
        const end: number = closing ? text.indexOf(closing, 1) : -1;
        if (end < 0) {
            return text;
        }
        return `${text.substring(1, end).trim()} ${text.substring(end + 1).trim()}`.trim();
    }

    /** All known dynamics (the DynamicEnum names except "other"), longest first. See dynamicEnumFromText(). */
    private static knownDynamicNames: string[];

    //private static weight: number;
    private static listInstantaneousDynamics: string[] =  [
        "pppppp", "ppppp", "pppp", "ppp", "pp", "p",
        "ffffff", "fffff", "ffff", "fff", "ff", "f",
        "mf", "mp", "sf", "sff", "sp", "spp", "fp", "rf", "rfz", "sfz", "sffz", "fz",
        "pf", "sfzp", "n", // MusicXML 4.0
    ];

    //public getInstantaneousDynamicSymbol(expressionSymbolEnum:DynamicExpressionSymbolEnum): FontInfo.MusicFontSymbol {
    //    switch (expressionSymbolEnum) {
    //        case DynamicExpressionSymbolEnum.p:
    //            return FontInfo.MusicFontSymbol.P;
    //        case DynamicExpressionSymbolEnum.f:
    //            return FontInfo.MusicFontSymbol.F;
    //        case DynamicExpressionSymbolEnum.s:
    //            return FontInfo.MusicFontSymbol.S;
    //        case DynamicExpressionSymbolEnum.z:
    //            return FontInfo.MusicFontSymbol.Z;
    //        case DynamicExpressionSymbolEnum.m:
    //            return FontInfo.MusicFontSymbol.M;
    //        case DynamicExpressionSymbolEnum.r:
    //            return FontInfo.MusicFontSymbol.R;
    //        default:
    //            throw new ArgumentOutOfRangeException("expressionSymbolEnum");
    //    }
    //}
    public getDynamicExpressionSymbol(c: string): DynamicExpressionSymbolEnum  {
        switch (c) {
            case "p":
                return DynamicExpressionSymbolEnum.p;
            case "f":
                return DynamicExpressionSymbolEnum.f;
            case "s":
                return DynamicExpressionSymbolEnum.s;
            case "z":
                return DynamicExpressionSymbolEnum.z;
            case "m":
                return DynamicExpressionSymbolEnum.m;
            case "r":
                return DynamicExpressionSymbolEnum.r;
            default:
                throw new InvalidEnumArgumentException("unknown DynamicExpressionSymbolEnum: " + c);
        }
    }
    private calculateLength(): number {
        //let length: number = 0.0;
        //let dynamic: string = DynamicEnum[this.dynamicEnum];
        //for (let idx: number = 0, len: number = dynamic.length; idx < len; ++idx) {
        //    let c: string = dynamic[idx];
        //    let dynamicExpressionSymbol: DynamicExpressionSymbolEnum = this.getDynamicExpressionSymbol(c);
        //    let symbol: FontInfo.MusicFontSymbol = this.getInstantaneousDynamicSymbol(dynamicExpressionSymbol);
        //    length += FontInfo.Info.getBoundingBox(symbol).Width;
        //}
        //return length;
        log.debug("[Andrea] instantaneousDynamicExpression: not implemented: calculateLength!");
        return 0.0;
    }

}

export enum DynamicEnum {
    pppppp = 0,
    ppppp = 1,
    pppp = 2,
    ppp = 3,
    pp = 4,
    p = 5,
    mp = 6,
    mf = 7,
    f = 8,
    ff = 9,
    fff = 10,
    ffff = 11,
    fffff = 12,
    ffffff = 13,
    sf = 14,
    sff = 15,
    sfp = 16,
    sfpp = 17,
    fp = 18,
    rf = 19,
    rfz = 20,
    sfz = 21,
    sffz = 22,
    fz = 23,
    other = 24,
    // added in MusicXML 4.0:
    /** poco forte */
    pf = 25,
    /** sforzando-piano */
    sfzp = 26,
    /** niente */
    n = 27
}

