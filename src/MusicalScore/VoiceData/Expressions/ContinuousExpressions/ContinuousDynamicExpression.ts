import {PlacementEnum, AbstractExpression} from "../AbstractExpression";
import {MultiExpression} from "../MultiExpression";
import {Fraction} from "../../../../Common/DataObjects/Fraction";
import {SourceMeasure} from "../../SourceMeasure";

export class ContinuousDynamicExpression extends AbstractExpression {
    constructor(dynamicType: ContDynamicEnum, placement: PlacementEnum, staffNumber: number,
                measure: SourceMeasure, numberXml: number,
                label: string = "") {
        super(placement);
        this.parentMeasure = measure;
        this.NumberXml = numberXml;
        this.dynamicType = dynamicType;
        this.label = label;
        this.staffNumber = staffNumber;
        this.startVolume = -1;
        this.endVolume = -1;
        if (label !== "") {
            this.setType();
        }
    }

    private static listContinuousDynamicIncreasing: string[] = ["crescendo", "cresc", "cresc.", "cres."];
    private static listContinuousDynamicDecreasing: string[] = ["decrescendo", "decresc", "decr.", "diminuendo", "dim.", "dim"];
    // private static listContinuousDynamicGeneral: string[] = ["subito","al niente","piu","meno"];
    private dynamicType: ContDynamicEnum;
    public NumberXml: number;
    private startMultiExpression: MultiExpression;
    private endMultiExpression: MultiExpression;
    /** The <offset> of the wedge's stop (in whole notes). With a StopTimestamp it is already in that time; without one the drawn
     *  end is moved by it from the note after EndMultiExpression.
     *  Kept on the wedge, not on the end MultiExpression, which a stop shares with the start of the next wedge at the same time
     *  and with other stops ending there (Schumann, Myrthen 18 m31: the second crescendo's stop offset lengthened the first). */
    public EndOffsetFraction: Fraction;
    /** Where the wedge's stop was written (its <offset> included), in the measure of EndMultiExpression; undefined if the wedge
     *  was closed otherwise. EndMultiExpression is the last note the wedge ends under; the drawn end goes towards this time.
     *  Without it the drawing took the end note's start plus the longest note of its staff there, which is the stop only while
     *  one voice sounds: over a dotted half rest in a second voice a crescendo stopping on the third beat ran to the end of the
     *  measure, under the diminuendo starting there (Bononcini, Deh più a me non v'ascondete, piano m4). */
    public StopTimestamp: Fraction;
    /** Whether the wedge's stop was written at the very start of the measure after the one of EndMultiExpression (no <offset>):
     *  the reader closes such a stop at the last staff entry of its staff in the previous measure
     *  (ExpressionReader.wedgeStopAtPreviousMeasureEnd()), where the playback ends. The drawn end goes to the first note of that
     *  next measure when it is in the same system, as the wedge is written (Bowen, Viola Sonata No. 2 m139-140; Enescu,
     *  Concertstück, Viola m19-20; Intrada, Honegger m35-38; user decision 2026-10-24 B1-SOURCE-DEFAULT), else to the barline.
     *  Same as osmd-dart. */
    public StopWrittenAtNextMeasureStart: boolean = false;
    /** The number of grace notes read before the wedge's start (stop) at its time, for a start after a grace note: the wedge
     *  is drawn from the next one (to the last one before the stop), or from the main note after the last one, not from the first
     *  one of the group (Vieuxtemps, Elegie Op.30 viola m49: a crescendo under the last eight of 28 small notes).
     *  Playback has no time between them. Same as osmd-dart. */
    public GraceNotesBeforeStart: number;
    public wedgeBracket: number = 0;
    /** Horizontal offset of an explicitly left-aligned word in MusicXML tenths. */
    public wordRelativeX?: number;
    /** See GraceNotesBeforeStart. 0: the stop is written right before grace notes; when these come after their main note (a
     *  trill's termination), the wedge is drawn to them, not to the end of the measure (Quantz, Flute Concerto QV 5:174 I m51).
     *  Undefined for any other stop. */
    public GraceNotesBeforeStop: number;
    private startVolume: number;
    private endVolume: number;
    private staffNumber: number;
    private label: string;
    public IsStartOfSoftAccent: boolean;
    public YPosXml: number;

    public get DynamicType(): ContDynamicEnum {
        return this.dynamicType;
    }
    public set DynamicType(value: ContDynamicEnum) {
        this.dynamicType = value;
    }
    public get StartMultiExpression(): MultiExpression {
        return this.startMultiExpression;
    }
    public set StartMultiExpression(value: MultiExpression) {
        this.startMultiExpression = value;
    }
    public get EndMultiExpression(): MultiExpression {
        return this.endMultiExpression;
    }
    public set EndMultiExpression(value: MultiExpression) {
        this.endMultiExpression = value;
    }
    public get Placement(): PlacementEnum {
        return this.placement;
    }
    public set Placement(value: PlacementEnum) {
        this.placement = value;
    }
    public get StartVolume(): number {
        return this.startVolume;
    }
    public set StartVolume(value: number) {
        this.startVolume = value;
    }
    public get EndVolume(): number {
        return this.endVolume;
    }
    public set EndVolume(value: number) {
        this.endVolume = value;
    }
    public get StaffNumber(): number {
        return this.staffNumber;
    }
    public set StaffNumber(value: number) {
        this.staffNumber = value;
    }
    public get Label(): string {
        return this.label;
    }
    public set Label(value: string) {
        this.label = value;
        this.setType();
    }
    public static isInputStringContinuousDynamic(inputString: string): boolean {
        if (!inputString) { return false; }
        return (
            ContinuousDynamicExpression.isStringInStringList(ContinuousDynamicExpression.listContinuousDynamicIncreasing, inputString)
            || ContinuousDynamicExpression.isStringInStringList(ContinuousDynamicExpression.listContinuousDynamicDecreasing, inputString)
        );
    }
    /** Layout anchors a hairpin to the last note it covers. Sound continues to the written stop. */
    public get PlaybackEndTimestamp(): Fraction {
        const measure: SourceMeasure = this.EndMultiExpression.SourceMeasureParent;
        if (this.StopTimestamp || this.StopWrittenAtNextMeasureStart) {
            return Fraction.plus(measure.AbsoluteTimestamp, this.StopTimestamp ?? measure.Duration);
        }
        return this.EndMultiExpression.AbsolutePlaybackTimestamp;
    }

    public getInterpolatedDynamic(currentAbsoluteTimestamp: Fraction): number {
        const continuousAbsoluteStartTimestamp: Fraction = this.StartMultiExpression.AbsolutePlaybackTimestamp;
        let continuousAbsoluteEndTimestamp: Fraction;
        if (this.EndMultiExpression) {
            continuousAbsoluteEndTimestamp = this.PlaybackEndTimestamp;
        } else {
            continuousAbsoluteEndTimestamp = Fraction.plus(
                this.startMultiExpression.SourceMeasureParent.AbsoluteTimestamp, this.startMultiExpression.SourceMeasureParent.Duration
            );
        }
        if (currentAbsoluteTimestamp.lt(continuousAbsoluteStartTimestamp)) { return -1; }
        if (continuousAbsoluteEndTimestamp.lt(currentAbsoluteTimestamp)) { return -2; }
        const interpolationRatio: number =
            Fraction.minus(currentAbsoluteTimestamp, continuousAbsoluteStartTimestamp).RealValue
            / Fraction.minus(continuousAbsoluteEndTimestamp, continuousAbsoluteStartTimestamp).RealValue;
        const interpolatedVolume: number = Math.max(0.0, Math.min(99.9, this.startVolume + (this.endVolume - this.startVolume) * interpolationRatio));
        return interpolatedVolume;
    }
    public isWedge(): boolean {
        return !this.label;
    }
    private setType(): void {
        if (ContinuousDynamicExpression.isStringInStringList(ContinuousDynamicExpression.listContinuousDynamicIncreasing, this.label)) {
            this.dynamicType = ContDynamicEnum.crescendo;
        } else if (ContinuousDynamicExpression.isStringInStringList(ContinuousDynamicExpression.listContinuousDynamicDecreasing, this.label)) {
            this.dynamicType = ContDynamicEnum.diminuendo;
        }
    }
}

export enum ContDynamicEnum {
    crescendo = 0,
    /** Diminuendo/Decrescendo. These terms are apparently sometimes synonyms, and a falling wedge is given in MusicXML as type="diminuendo". */
    diminuendo = 1
}
