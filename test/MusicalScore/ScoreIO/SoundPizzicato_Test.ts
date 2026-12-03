import { expect } from "vitest";
import { IXmlElement } from "../../../src/Common/FileIO/Xml";
import { MusicSheet } from "../../../src/MusicalScore/MusicSheet";
import { MusicSheetReader } from "../../../src/MusicalScore/ScoreIO/MusicSheetReader";
import { EngravingRules } from "../../../src/MusicalScore/Graphical/EngravingRules";
import { Note } from "../../../src/MusicalScore/VoiceData/Note";

// <sound pizzicato> plays the part pizzicato from its time until a pizzicato="no" (Tchaikovsky, Violin Concerto Op.35 II
//   m70–83: the strings played the pizz. with the bow; 81sabo A review 12-02). Read from a direction's sound and from a
//   measure-level <sound> (the unprinted arco of the cellos on a staff they share with the basses), by time (a voice read
//   after a <backup> gets the state of its own time), and from a note's own pizzicato="yes". Playback only:
//   Note.PlaybackPizzicato. Same fixture and expectations as osmd-dart (test/sound_pizzicato_test.dart).
describe("<sound pizzicato>", () => {
    function readSheet(path: string): MusicSheet {
        const doc: Document = ((window as any).__xml__)[path];
        expect(doc, "sample file is loaded: " + path).to.not.equal(undefined);
        const score: IXmlElement = new IXmlElement(doc.getElementsByTagName("score-partwise")[0]);
        return new MusicSheetReader(undefined, new EngravingRules()).createMusicSheet(score, path);
    }

    /** Per measure, the notes' pizzicato by voice, in time order: "v1:PPPP". */
    function pizzicato(sheet: MusicSheet): string[] {
        return sheet.SourceMeasures.map(measure => [1, 2].map(voice => {
            const notes: Note[] = measure.VerticalSourceStaffEntryContainers
                .flatMap(container => container.StaffEntries)
                .filter(entry => entry !== undefined)
                .flatMap(entry => entry.VoiceEntries)
                .filter(voiceEntry => voiceEntry.ParentVoice.VoiceId === voice)
                .flatMap(voiceEntry => voiceEntry.Notes);
            return notes.length === 0 ? undefined : `v${voice}:` + notes.map(note => note.PlaybackPizzicato ? "P" : "a").join("");
        }).filter(text => text !== undefined).join(" "));
    }

    it("plays pizzicato from <sound pizzicato> in directions and alone in the measure, by time, and from the note", () => {
        expect(pizzicato(readSheet("test/data/test_sound_pizzicato.musicxml"))).to.deep.equal([
            "v1:PPPP",
            "v1:PPaa",
            "v1:aaPP v2:aaPP",
            "v1:Paaa",
        ]);
    });
});
