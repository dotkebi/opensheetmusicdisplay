import Vex from "vexflow";
import VF = Vex.Flow;
import { CrossMeasureBeam } from "../../VoiceData/CrossMeasureBeam";
import { VexFlowGraphicalNote } from "./VexFlowGraphicalNote";
import { VexFlowMeasure } from "./VexFlowMeasure";

/** One end of a cross-measure beam as its measure draws it: its note, the note at the other end, and which end it is. */
interface BeamEnd {
    note: any;
    other: any;
    isStart: boolean;
    sameStaffLine: boolean;
    drawFlag: () => void;
}

/**
 * Draws the beams that go on over a barline (see [[CrossMeasureBeam]]): on one staff line, one beam over the notes of both
 * measures, drawn with the second measure (both have their final place then); over a system break, a short level piece of beam
 * after the last note of the first system and one before the first note of the next. Notes whose stems point apart keep their
 * flags. Same rules as osmd-dart (cross_measure_beam.dart).
 */
export class VexFlowCrossMeasureBeam {
    /** Length of the piece of beam at a system break, in staff spaces. */
    public static readonly ContinuationLength: number = 2;
    /** Thickness of the beam, in staff spaces. */
    public static readonly Thickness: number = 0.5;

    /** The beams of a measure's notes begun again at the note before the barline. */
    private static joinedBeams: WeakSet<object> = new WeakSet<object>();
    /** Where the stem of a beam's first note was drawn last. */
    private static stemTips: WeakMap<object, { x: number, y: number }> = new WeakMap<object, { x: number, y: number }>();

    /** Before the measure draws its notes: joins its beams over the barline, and takes the flags off the notes whose beam
     *  [[draw]] draws ([[restoreFlags]] gives them back). The ends returned are to be given to both. */
    public static prepare(measure: VexFlowMeasure): BeamEnd[] {
        const ends: BeamEnd[] = [];
        for (const staffEntry of measure.staffEntries) {
            for (const gve of staffEntry.graphicalVoiceEntries) {
                for (const gNote of gve.notes) {
                    const beam: CrossMeasureBeam = gNote.sourceNote.CrossMeasureBeam;
                    if (beam) {
                        const end: BeamEnd = this.prepareEnd(measure, gNote as VexFlowGraphicalNote, beam);
                        if (end) {
                            ends.push(end);
                        }
                    }
                }
            }
        }
        return ends;
    }

    private static prepareEnd(measure: VexFlowMeasure, gNote: VexFlowGraphicalNote, beam: CrossMeasureBeam): BeamEnd {
        const isStart: boolean = gNote.sourceNote === beam.StartNote;
        const otherGNote: VexFlowGraphicalNote = measure.rules.GNote(isStart ? beam.EndNote : beam.StartNote) as VexFlowGraphicalNote;
        const otherMeasure: VexFlowMeasure = otherGNote?.parentVoiceEntry.parentStaffEntry.parentMeasure as VexFlowMeasure;
        const note: any = gNote.vfnote?.[0];
        const other: any = otherGNote?.vfnote?.[0];
        if (!note || !other || !measure.ParentStaffLine || !otherMeasure?.ParentStaffLine ||
            note.getStemDirection() !== other.getStemDirection()) {
            return undefined;
        }
        const sameStaffLine: boolean = measure.ParentStaffLine === otherMeasure.ParentStaffLine;
        if (beam.GoesOn) {
            const start: any = isStart ? note : other;
            const next: any = isStart ? other : note;
            // Two complete local groups: only their primary beam crosses the bar.
            if (start.beam && next.beam && start.beam !== next.beam && !this.joinedBeams.has(start.beam)) {
                return { drawFlag: note.drawFlag, isStart, note, other, sameStaffLine };
            }
            if (!next.beam || start.beam && !this.joinedBeams.has(start.beam)) {
                return undefined;
            }
            if (sameStaffLine) {
                if (isStart) {
                    this.join(start, next, otherMeasure);
                } else {
                    this.formatJoined(start, next.beam, measure);
                }
                return undefined;
            }
        } else if (note.beam || other.beam) {
            return undefined;
        }
        const drawFlag: () => void = note.drawFlag;
        note.drawFlag = (): void => undefined;
        return { drawFlag, isStart, note, other, sameStaffLine };
    }

    /** Begins the beam of the next measure's notes again at the note before the barline. */
    private static join(start: any, next: any, nextMeasure: VexFlowMeasure): void {
        const beam: any = next.beam;
        if (beam.unbeamable || beam.notes[0] !== next ||
            beam.notes.some((note: any) => note.getStemDirection() !== start.getStemDirection())) {
            return;
        }
        // (a new layout beams the next measure's notes again, and the note before the barline keeps the joined beam)
        const beams: VF.Beam[] = nextMeasure.beamsWith(beam);
        if (!beams) {
            return;
        }
        const joined: any = new beam.constructor([start, ...beam.notes]);
        Object.assign(joined.render_options, beam.render_options);
        joined.break_on_indices = beam.break_on_indices.map((index: number) => index + 1);
        joined.level_breaks = beam.level_breaks.map((levelBreak: any) => ({ ...levelBreak, noteIndex: levelBreak.noteIndex + 1 }));
        this.joinedBeams.add(joined);
        beams[beams.indexOf(beam)] = joined;
    }

    /** Before the measure formats its beams, which would put all their notes on its own stave, the one before the barline too. */
    private static formatJoined(start: any, beam: any, measure: VexFlowMeasure): void {
        if (beam.notes[0] !== start) {
            return;
        }
        for (const note of beam.notes) {
            // (the stems have the length the beam of this measure's notes gave them)
            note.getStem()?.setExtension(note.getStemExtension());
            note.setStave(note === start ? start.getStave() : measure.getVFStave());
        }
        beam.postFormatted = false;
        beam.postFormat();
    }

    public static restoreFlags(ends: BeamEnd[]): void {
        for (const { note, drawFlag } of ends) {
            note.drawFlag = drawFlag;
        }
    }

    /** After the measure drew its notes: draws the beams, or their pieces at a system break. */
    public static draw(ctx: Vex.IRenderContext, measure: VexFlowMeasure, ends: BeamEnd[]): void {
        for (const { note, other, isStart, sameStaffLine } of ends) {
            const x: number = note.getStemX();
            const y: number = note.getStemExtents().topY;
            this.stemTips.set(note, { x, y });
            if (sameStaffLine && isStart) {
                continue; // drawn with the next measure
            }
            const space: number = measure.getVFStave().getSpacingBetweenLines();
            const end: { x: number, y: number } = sameStaffLine ? this.stemTips.get(other) :
                { x: x + (isStart ? 1 : -1) * this.ContinuationLength * space, y };
            if (!end) {
                continue;
            }
            const thickness: number = this.Thickness * space * note.getStemDirection();
            ctx.openGroup("cross-measure-beam");
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(end.x, end.y);
            ctx.lineTo(end.x, end.y + thickness);
            ctx.lineTo(x, y + thickness);
            ctx.closePath();
            ctx.fill();
            ctx.closeGroup();
        }
    }
}
