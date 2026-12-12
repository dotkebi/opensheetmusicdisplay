import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/**
 * A note's editorial <level parentheses="yes"> puts the note in parentheses: one pair around its accidental and its head,
 * like <notehead parentheses="yes">. It was not read, so an optional grace note was drawn like the others.
 * m1: a slashed grace A natural 5 (level in parentheses) before G5, B natural 4 (level in parentheses), and C5 with a trill
 * whose <notations> carry a <level parentheses="yes"> (that one belongs to the trill, not to the note).
 * Same fixture and checks as osmd-dart test/note_level_parentheses_test.dart.
 */
describe("Note with an editorial level in parentheses", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_note_level_parentheses.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd?.clear();
        container?.remove();
    });

    function voiceEntries(): VexFlowVoiceEntry[] {
        const measure: GraphicalMeasure = osmd.GraphicSheet.MeasureList[0][0];
        const entries: VexFlowVoiceEntry[] = [];
        for (const staffEntry of measure.staffEntries) {
            entries.push(...(staffEntry.graphicalVoiceEntries as VexFlowVoiceEntry[]));
        }
        return entries;
    }
    function modifiers(gve: VexFlowVoiceEntry, category: string): any[] {
        return (gve.vfStaveNote as any).getModifiers().filter((modifier: any) => modifier.getCategory() === category);
    }

    it("is read as a note in parentheses, not from the level of its notations", () => {
        expect(voiceEntries().map(gve => gve.notes[0].sourceNote.NoteheadParentheses)).to.deep.equal([true, false, true, false]);
    });

    it("has one pair of parentheses around the accidental and the head, also on a grace note", () => {
        const inParentheses: VexFlowVoiceEntry[] = voiceEntries().filter(entry => entry.notes[0].sourceNote.NoteheadParentheses);
        expect(inParentheses.length).to.equal(2);
        for (const gve of inParentheses) {
            const parentheses: any[] = modifiers(gve, "osmdnoteheadparenthesis");
            expect(parentheses.length).to.equal(2);
            const accidental: any = modifiers(gve, "accidentals")[0];
            expect(accidental, "the natural sign").to.not.equal(undefined);
            const left: any = parentheses.find(p => p.getPosition() === 1);
            // (a modifier on the left: its x shift is negative, further left the smaller it is)
            expect(left.x_shift, "the left parenthesis is left of the accidental").to.be.lessThan(accidental.x_shift);
        }
    });
});
