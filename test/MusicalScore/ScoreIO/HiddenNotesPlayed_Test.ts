import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { Note } from "../../../src/MusicalScore/VoiceData/Note";

/** The hidden notes (print-object="no") that are played without a mark of their own. As osmd_dart (hidden_notes_played_test.dart). */
describe("Hidden notes that are played", () => {
    let container: HTMLElement;
    beforeEach(() => {
        container = TestUtils.getDivElement(document);
    });
    afterEach(() => {
        container.remove();
    });

    type Options = { chord?: boolean, duration?: number, inner?: string, hidden?: boolean, staff?: number };
    const note: (pitch: string, options?: Options) => string = (pitch, { chord, duration = 1, inner = "", hidden, staff = 1 } = {}) =>
        `<note${hidden ? " print-object=\"no\"" : ""}>${chord ? "<chord/>" : ""}<pitch><step>${pitch[0]}</step><octave>${pitch[1]}</octave></pitch>` +
        `<duration>${duration}</duration><voice>${staff}</voice><type>${duration === 1 ? "quarter" : "half"}</type><staff>${staff}</staff>${inner}</note>`;
    const beatRepeat: (type: string) => string = (type) =>
        `<attributes><measure-style><beat-repeat type="${type}"/></measure-style></attributes>`;

    /** The hidden notes of a measure, as "E4" or "E4 played". */
    async function hiddenNotes(music: string): Promise<string[]> {
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(new DOMParser().parseFromString("<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name>Vn</part-name>" +
            "</score-part></part-list><part id=\"P1\"><measure number=\"1\"><attributes><divisions>1</divisions>" +
            "<time><beats>4</beats><beat-type>4</beat-type>" +
            `</time><staves>2</staves></attributes>${music}</measure></part></score-partwise>`, "text/xml"));
        const notes: Note[] = osmd.Sheet.SourceMeasures[0].VerticalSourceStaffEntryContainers
            .flatMap(container_ => container_.StaffEntries).filter(entry => entry)
            .flatMap(entry => entry.VoiceEntries).flatMap(entry => entry.Notes);
        return notes.filter(n => !n.PrintObject && !n.isRest()).map(n => n.ToStringShort(3) + (n.PlayHidden ? " played" : ""));
    }

    // Paganini, Caprice No. 4 m33
    it("plays the notes under the slashes of a <beat-repeat>", async () => {
        expect(await hiddenNotes(note("G5") + note("E5") + beatRepeat("start") + note("G5", { hidden: true }) + beatRepeat("stop") +
            note("E5", { hidden: true }))).to.deep.equal(["G5 played", "E5"]);
    });

    // Paganini, Caprice No. 17 m28: con 8va
    it("plays the written-out octave of a printed note", async () => {
        expect(await hiddenNotes(note("A5") + note("A6", { chord: true, hidden: true }) + note("C3") + note("C2", { chord: true, hidden: true })))
            .to.deep.equal(["A6 played", "C2 played"]);
    });

    it("leaves other hidden notes silent", async () => {
        const silent: string[] = [
            note("E6", { chord: true, hidden: true }), // not an octave
            note("A6", { chord: true, hidden: true, staff: 2 }), // on the other staff
            note("A5", { chord: true }) + note("A4", { chord: true, hidden: true, duration: 2 }), // another length
            note("A6", { chord: true }) + note("A6", { chord: true, hidden: true }), // printed too
            note("A6", { chord: true, hidden: true, inner: "<notations><technical><harmonic/></technical></notations>" }),
            note("A6", { chord: true, hidden: true, inner: "<notehead>diamond</notehead>" }),
            note("A6", { chord: true, hidden: true }).replace("<duration>1</duration>", "<duration>1</duration><tie type=\"stop\"/>")
        ];
        for (const other of silent) {
            const hidden: string[] = await hiddenNotes(note("A5") + other);
            expect(hidden, other).to.have.length(1);
            expect(hidden[0], other).not.to.contain("played");
        }
    });
});
