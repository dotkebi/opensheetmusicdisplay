import Vex from "vexflow";
import VF = Vex.Flow;
import { GraphicalStaffEntry } from "../GraphicalStaffEntry";
import { GraphicalVoiceEntry } from "../GraphicalVoiceEntry";
import { VexFlowConverter } from "./VexFlowConverter";
import { VexFlowVoiceEntry } from "./VexFlowVoiceEntry";

/** The room between a beam of cue notes and another voice's head or rest beyond it, in staff spaces. */
const Clearance: number = 0.25;
/** The shortest stem, from the middle of the head to the outer edge of the beam, that makes that room, in staff spaces. */
const ShortestStem: number = 1.2;

/** The beams of cue notes of the staff entries with a full-size voice on their stems' side: that voice's visible notes at the
 *  times of the beam's notes, all beyond the beam's heads. Not a beam across staves, nor one with rests or mixed stems. */
function beamsOverOtherVoices(staffEntries: GraphicalStaffEntry[], stave: any): Map<any, GraphicalVoiceEntry[]> {
    const noteOf: (gve: GraphicalVoiceEntry) => any = gve => (gve as VexFlowVoiceEntry).vfStaveNote;
    const result: Map<any, GraphicalVoiceEntry[]> = new Map();
    const entriesOf: Map<any, GraphicalStaffEntry> = new Map();
    const beams: Set<any> = new Set();
    for (const staffEntry of staffEntries) {
        for (const gve of staffEntry.graphicalVoiceEntries) {
            const note: any = noteOf(gve);
            if (!note?.getKeyProps || gve.parentVoiceEntry.IsGrace || !gve.notes[0]?.sourceNote.IsCueNote) {
                continue;
            }
            entriesOf.set(note, staffEntry);
            if (note.beam) {
                beams.add(note.beam);
            }
        }
    }
    for (const beam of beams) {
        const notes: any[] = beam.getNotes();
        const dir: number = beam.stem_direction;
        if (beam.unbeamable || beam.render_options.flat_beams || notes.length < 2 ||
            notes.some(note => !entriesOf.has(note) || note.isRest() || note.getStave() !== stave || note.getStemDirection() !== dir)) {
            continue;
        }
        const heads: number[] = [].concat(...notes.map(note => note.getKeyProps().map((key: any) => key.line * dir)));
        const others: GraphicalVoiceEntry[] = [].concat(...notes.map(note =>
            entriesOf.get(note).graphicalVoiceEntries.filter(gve => !gve.parentVoiceEntry.IsGrace && noteOf(gve)?.getKeyProps &&
                !noteOf(gve).isRest() && gve.notes[0].sourceNote.PrintObject && !gve.notes[0].sourceNote.IsCueNote)));
        if (others.length > 0 && others.every(gve => noteOf(gve).getStave() === stave &&
            noteOf(gve).getKeyProps().every((key: any) => key.line * dir > Math.max(...heads)))) {
            result.set(beam, others);
        }
    }
    return result;
}

/** The y of a post-formatted beam's outer edge (at the stem tips) at x. */
function outerEdge(beam: any, x: number): number {
    return beam.getSlopeY(x, beam.getNotes()[0].getStemX(), beam.getBeamYToDraw(), beam.slope);
}

/**
 * Keeps the beam of cue notes off the full-size voice beyond it, e.g. an optional small melody over the chords of the
 * accompaniment, its stems down: a beam is placed from its own notes only and ran through the chords' upper heads (Harris,
 * After the Ball, piano m31, m63: D5 under the beam's middle, G4 the chords' highest note). The beam moves toward its notes and
 * keeps its slope; where a stem would get too short it becomes flat, as printed. Where the voices are too close for that, it stays.
 * For post-formatted beams with their notes at their x. Same as osmd-dart (keepCueBeamsOffOtherVoices()).
 */
export function keepCueBeamsOffOtherVoices(staffEntries: GraphicalStaffEntry[], stave: any): void {
    const space: number = stave.getSpacingBetweenLines();
    for (const [beam, others] of beamsOverOtherVoices(staffEntries, stave)) {
        if (!beam.postFormatted) {
            continue;
        }
        const notes: any[] = beam.getNotes();
        notes.forEach(note => note.setStave(stave)); // (at the stave's present y, when drawn again)
        const dir: number = beam.stem_direction;
        const down: number = -dir; // (y grows by the stems' direction)
        const firstX: number = notes[0].getStemX();
        const lastX: number = notes[notes.length - 1].getStemX();
        let shift: number = 0;
        let limit: number = Infinity; // of a flat beam, in the direction of the stems
        for (const gve of others) {
            const note: any = (gve as VexFlowVoiceEntry).vfStaveNote;
            note.setStave(stave);
            const left: number = Math.max(firstX, note.getNoteHeadBeginX());
            const right: number = Math.min(lastX, note.getNoteHeadEndX());
            if (left > right) {
                continue;
            }
            const head: number = Math.min(...note.getYs().map((y: number) => y * down)) - (0.5 + Clearance) * space;
            limit = Math.min(limit, head);
            shift = Math.max(shift, outerEdge(beam, left) * down - head, outerEdge(beam, right) * down - head);
        }
        if (shift <= 0.01) {
            continue;
        }
        const headOf: (note: any) => number = note => Math.max(...note.getYs().map((y: number) => y * down));
        const hasRoom: (tip: (note: any) => number) => boolean = tip =>
            notes.every(note => tip(note) - headOf(note) >= ShortestStem * space - 0.01);
        let tipOf: (note: any) => number = note => outerEdge(beam, note.getStemX()) * down - shift;
        let slope: number = beam.slope;
        if (!hasRoom(tipOf)) {
            tipOf = (): number => limit;
            slope = 0;
            if (!hasRoom(tipOf)) {
                continue;
            }
        }
        const tips: number[] = notes.map(tipOf);
        notes.forEach((note, i) => {
            const stem: any = note.getStem();
            stem.setExtension(stem.getExtension() + tips[i] - note.getStemExtents().topY * down);
        });
        beam.slope = slope;
    }
}

/**
 * The line of a rest of a full-size voice at a beamed cue note, if the rest's voice goes on beyond the beam (see
 * keepCueBeamsOffOtherVoices()): beyond the beam too, clear of it, not between the cue notes' heads and stems or over them, where
 * the rest of a voice under small notes read as theirs (Harris, After the Ball, piano m24, m31, m32). Undefined for others.
 */
export function restLineBeyondCueBeam(rest: any, gve: GraphicalVoiceEntry, cue: any, staffEntries: GraphicalStaffEntry[]): number {
    const beam: any = cue.beam;
    const stave: any = rest.getStave();
    const others: GraphicalVoiceEntry[] = beam?.postFormatted ? beamsOverOtherVoices(staffEntries, stave).get(beam) : undefined;
    const extent: { above: number, below: number } = VexFlowConverter.restExtent(rest.getDuration());
    if (!extent || !others?.some(other => other.parentVoiceEntry.ParentVoice === gve.parentVoiceEntry.ParentVoice)) {
        return undefined;
    }
    const notes: any[] = beam.getNotes();
    const up: boolean = beam.stem_direction === VF.Stem.UP;
    const box: VF.BoundingBox = rest.getBoundingBox();
    const left: number = box.getX() + rest.getXShift();
    const edges: number[] = [left, left + box.getW()].map(x =>
        outerEdge(beam, Math.min(notes[notes.length - 1].getStemX(), Math.max(notes[0].getStemX(), x))));
    const edgeLine: number = (stave.getYForNote(0) - (up ? Math.min(...edges) : Math.max(...edges))) / stave.getSpacingBetweenLines();
    const line: number = rest.getKeyLine(0);
    return up ? Math.max(line, Math.ceil((edgeLine + Clearance + extent.below) * 2 - 1e-6) / 2) :
        Math.min(line, Math.floor((edgeLine - Clearance - extent.above) * 2 + 1e-6) / 2);
}
