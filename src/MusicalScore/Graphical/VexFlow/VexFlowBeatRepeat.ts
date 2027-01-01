import Vex from "vexflow";
import VF = Vex.Flow;
import {Fraction} from "../../../Common/DataObjects/Fraction";
import {BeatRepeat} from "../../VoiceData/Instructions/BeatRepeat";
import {SourceMeasure} from "../../VoiceData/SourceMeasure";
import {GraphicalStaffEntry} from "../GraphicalStaffEntry";
import {VexFlowMeasure} from "./VexFlowMeasure";
import {unitInPixels} from "./VexFlowMusicSheetDrawer";

/** Draws the repeated beats of a measure (SourceMeasure.BeatRepeats) as slashes across the middle of the staff, one sign for each
 *  beat, in the room of the beat's hidden notes. Same as osmd-dart (VexFlowBeatRepeat). */
export class VexFlowBeatRepeat {
    public static draw(ctx: Vex.IRenderContext, measure: VexFlowMeasure): void {
        const sourceMeasure: SourceMeasure = measure.parentSourceMeasure;
        for (const repeat of sourceMeasure?.BeatRepeats ?? []) {
            if (repeat.staffIndex !== measure.ParentStaff.idInMusicSheet || VexFlowBeatRepeat.hasPrintedNotes(measure, repeat)) {
                continue;
            }
            for (const [start, end] of VexFlowBeatRepeat.beats(repeat, sourceMeasure.ActiveTimeSignature)) {
                VexFlowBeatRepeat.drawSlashes(ctx, measure, VexFlowBeatRepeat.centerX(measure, start, end), repeat.slashes);
            }
        }
    }

    /** Whether notes or rests are printed in the repeat: they are written out beside the repeat's declaration then, and the
     *  slashes would be drawn over them (Weber, Clarinet Concerto No. 1 III m110, piano). */
    private static hasPrintedNotes(measure: VexFlowMeasure, repeat: BeatRepeat): boolean {
        return measure.staffEntries.some(entry => entry.relInMeasureTimestamp &&
            !entry.relInMeasureTimestamp.lt(repeat.start) && entry.relInMeasureTimestamp.lt(repeat.end) &&
            entry.graphicalVoiceEntries.some(gve => gve.notes.some(note => note.sourceNote?.isVisible())));
    }

    /** The beats of the repeat: of the time signature (three eighths in a compound one), if it is a whole number of them, else the
     *  repeat as a whole. */
    private static beats(repeat: BeatRepeat, time: Fraction): [Fraction, Fraction][] {
        const length: number = repeat.end.RealValue - repeat.start.RealValue;
        const isCompound: boolean = time?.Denominator >= 8 && time.Numerator % 3 === 0;
        const beat: number = time ? (isCompound ? 3 : 1) / time.Denominator : length;
        const count: number = Math.round(length / beat);
        if (count < 2 || Math.abs(count * beat - length) > 0.0001) {
            return [[repeat.start, repeat.end]];
        }
        const unit: Fraction = new Fraction(isCompound ? 3 : 1, time.Denominator);
        const result: [Fraction, Fraction][] = [];
        let start: Fraction = repeat.start;
        for (let i: number = 0; i < count; i++) {
            const end: Fraction = Fraction.plus(start, unit);
            result.push([start, end]);
            start = end;
        }
        return result;
    }

    /** The middle (px) of the room from the first to the last entry of the beat, or to what follows where it has only one. */
    private static centerX(measure: VexFlowMeasure, start: Fraction, end: Fraction): number {
        const stave: VF.Stave = measure.getVFStave();
        const headHalfWidth: number = 0.6;
        const x: (entry: GraphicalStaffEntry) => number = (entry: GraphicalStaffEntry) =>
            stave.getX() + (entry.PositionAndShape.RelativePosition.x) * unitInPixels;
        const entries: GraphicalStaffEntry[] = measure.staffEntries.filter(entry => entry.relInMeasureTimestamp);
        const inBeat: GraphicalStaffEntry[] = entries.filter(entry =>
            !entry.relInMeasureTimestamp.lt(start) && entry.relInMeasureTimestamp.lt(end));
        const before: GraphicalStaffEntry[] = entries.filter(entry => entry.relInMeasureTimestamp.lt(start));
        const after: GraphicalStaffEntry = entries.find(entry => !entry.relInMeasureTimestamp.lt(end));
        const left: number = inBeat.length > 0 ? x(inBeat[0]) :
            before.length > 0 ? x(before[before.length - 1]) + 2 * headHalfWidth * unitInPixels : stave.getNoteStartX();
        const right: number = inBeat.length > 1 ? x(inBeat[inBeat.length - 1]) : after ? x(after) - 2 * headHalfWidth * unitInPixels :
            stave.getNoteEndX();
        return (left + right) / 2;
    }

    private static drawSlashes(ctx: Vex.IRenderContext, measure: VexFlowMeasure, centerX: number, slashes: number): void {
        const stave: VF.Stave = measure.getVFStave();
        const spacing: number = stave.getSpacingBetweenLines();
        const middleY: number = stave.getYForLine((stave.getNumLines() - 1) / 2);
        const count: number = Math.min(5, Math.max(1, Math.trunc(slashes) || 1));
        const slantWidth: number = spacing * 1.2;
        const halfHeight: number = spacing;
        const thickness: number = spacing * 0.45;
        const step: number = spacing * 0.85;
        const group: SVGGElement = ctx.openGroup() as SVGGElement;
        group?.classList?.add("vf-beat-repeat");
        ctx.save();
        ctx.setLineWidth(1);
        for (let i: number = 0; i < count; i++) {
            const left: number = centerX + (i - (count - 1) / 2) * step - (slantWidth + thickness) / 2;
            ctx.beginPath();
            ctx.moveTo(left, middleY + halfHeight);
            ctx.lineTo(left + thickness, middleY + halfHeight);
            ctx.lineTo(left + thickness + slantWidth, middleY - halfHeight);
            ctx.lineTo(left + slantWidth, middleY - halfHeight);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
        ctx.closeGroup();
    }
}
