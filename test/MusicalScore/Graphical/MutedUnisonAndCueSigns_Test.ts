import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { AccidentalEnum } from "../../../src/Common/DataObjects/Pitch";
import { GraphicalVoiceEntry } from "../../../src/MusicalScore/Graphical/GraphicalVoiceEntry";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/**
 * Signs that got lost or ran into each other where voices meet: a hidden note with dynamics="0" on a visible unison
 * (Brahms, Violin Sonata No. 1; Vivaldi, RV 356 III), the accidentals of a cue note and a note beside it (Saint-Saëns,
 * Cello Concerto No. 1, piano m466) and cue notes with staccatos around a cue rest (Brahms, II, violin m29).
 * Same as osmd-dart test/muted_unison_and_cue_signs_test.dart.
 */
describe("Muted hidden unisons and cue signs", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1024px";
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_muted_unison_and_cue_signs.musicxml"));
        osmd.render();
    });
    afterAll(() => {
        osmd.clear();
        container.remove();
    });

    function entries(bar: number, index: number): GraphicalVoiceEntry[] {
        return osmd.GraphicSheet.MeasureList[bar][0].staffEntries[index].graphicalVoiceEntries;
    }
    function ofVoice(bar: number, index: number, voice: number): VexFlowVoiceEntry {
        return entries(bar, index).find(v => v.parentVoiceEntry.ParentVoice.VoiceId === voice) as VexFlowVoiceEntry;
    }
    function accidentals(note: any): any[] {
        return note.getModifiers().filter((m: any) => m.getCategory() === "accidentals");
    }

    it("gives the accidental of a unison to the visible note, not to the muted hidden one", () => {
        for (const [bar, index] of [[0, 2], [1, 0]]) {
            expect(ofVoice(bar, index, 1).notes[0].DrawnAccidental, `m${bar + 1}`).to.equal(AccidentalEnum.SHARP);
            expect(accidentals(ofVoice(bar, index, 1).vfStaveNote), `m${bar + 1}`).to.have.length(1);
            expect(accidentals(ofVoice(bar, index, 2).vfStaveNote), `m${bar + 1}`).to.have.length(0);
        }
    });

    it("draws the stem of a muted hidden note that is beamed with a printed note, at the visible head", () => {
        for (const index of [0, 2]) {
            const hidden: any = ofVoice(0, index, 2).vfStaveNote;
            expect(hidden.getStemStyle?.()?.strokeStyle ?? hidden.stem?.getStyle?.()?.strokeStyle).to.not.equal("#00000000");
            expect(hidden.note_heads[0].getAbsoluteX()).to.equal((ofVoice(0, index, 1).vfStaveNote as any).note_heads[0].getAbsoluteX());
        }
        expect(ofVoice(0, 0, 2).notes[0].sourceNote.sharesNoteheadWithVisibleUnisonNote()).to.equal(true);
        // nothing to draw for one without a beam
        expect(ofVoice(1, 0, 2).notes[0].sourceNote.sharesNoteheadWithVisibleUnisonNote()).to.equal(false);
    });

    it("draws the beam of muted hidden notes whose heads are all printed by other voices", () => {
        for (const [index, printed] of [[0, 1], [1, 3]]) {
            const hidden: any = ofVoice(4, index, 2).vfStaveNote;
            expect(hidden.beam, `note ${index + 1}`).to.not.equal(undefined);
            expect(hidden.getStemStyle?.()?.strokeStyle ?? hidden.stem?.getStyle?.()?.strokeStyle).to.not.equal("#00000000");
            expect(hidden.note_heads[0].getAbsoluteX())
                .to.be.closeTo((ofVoice(4, index, printed).vfStaveNote as any).note_heads[0].getAbsoluteX(), 0.01);
        }
    });

    it("keeps the hidden notes muted", () => {
        expect(ofVoice(0, 0, 2).notes[0].sourceNote.PlaybackMuted).to.equal(true);
        expect(ofVoice(0, 0, 1).notes[0].sourceNote.PlaybackMuted).to.not.equal(true);
    });

    it("puts the accidentals of a cue note and the note a second below side by side", () => {
        const [flat] = accidentals(ofVoice(2, 0, 1).vfStaveNote);
        const [sharp] = accidentals(ofVoice(2, 0, 2).vfStaveNote);
        const span: (a: any) => number[] = a => [a.getXShift() - a.getWidth(), a.getXShift()];
        const [outer, inner] = [span(flat), span(sharp)].sort((a, b) => a[0] - b[0]);
        expect(outer[1]).to.be.at.most(inner[0] + 1);
    });

    it("draws a measure of cue notes with staccatos and a cue rest", () => {
        const notes: any[] = osmd.GraphicSheet.MeasureList[3][0].staffEntries
            .flatMap(se => se.graphicalVoiceEntries).map((v: VexFlowVoiceEntry) => v.vfStaveNote);
        expect(notes.length).to.equal(5);
        // an error while the measure was drawn left its notes out of the picture
        expect(notes.every(n => !!n.getAttribute("el"))).to.equal(true);
    });

    // The web moves the lower chord right and was right; osmd-dart moves the upper one left.
    it("keeps the accidentals of two whole chords a second apart off the heads", async () => {
        osmd.clear();
        await osmd.load(TestUtils.getScore("test_whole_chords_second_apart_accidentals.musicxml"));
        osmd.render();
        const notes: any[] = entries(0, 0).map((v: VexFlowVoiceEntry) => v.vfStaveNote);
        const marks: any[] = notes.flatMap(accidentals);
        expect(marks).to.have.length(2);
        for (const mark of marks) {
            // (Accidental.draw(): the glyph's left edge is at the note's modifier start + x + x shift - width)
            const start: any = mark.getNote().getModifierStartXY(mark.getPosition(), mark.getIndex());
            const headsLeft: number = Math.min(...notes.flatMap(n => n.note_heads.map((h: any) => h.getAbsoluteX())));
            expect(start.x + mark.getXShift(), mark.type).to.be.at.most(headsLeft + 1);
        }
    });
});
