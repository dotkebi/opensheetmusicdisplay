import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { Arpeggio } from "../../../src/MusicalScore/VoiceData/Arpeggio";
import { SourceMeasure } from "../../../src/MusicalScore/VoiceData/SourceMeasure";

/**
 * `<arpeggiate number="1">` of the violin and of the piano at one timestamp: a wavy line each, not one from the violin's staff
 * down to the piano's (Dvořák, Romantic Pieces Op. 75 II m15). Same as osmd-dart test/arpeggio_two_instruments_test.dart.
 */
describe("Arpeggios of two instruments", () => {
    it("aren't linked by their number", async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_arpeggio_two_instruments.musicxml"));
        osmd.render();
        const measure: SourceMeasure = osmd.Sheet.SourceMeasures[0];
        let chords: number = 0;
        for (const container of measure.VerticalSourceStaffEntryContainers) {
            const arpeggios: Arpeggio[] = container.StaffEntries.map(entry => entry?.VoiceEntries[0]?.Arpeggio).filter(a => a);
            for (const arpeggio of arpeggios) {
                expect(new Set(arpeggio.notes.map(note => note.ParentStaff)).size).to.equal(1);
                chords++;
            }
        }
        expect(chords).to.equal(6);
        div.remove();
    });
});
