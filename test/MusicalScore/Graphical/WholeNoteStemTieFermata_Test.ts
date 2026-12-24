import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Marks at the notes of two voices (Schumann, Die beiden Grenadiere, piano):
 * - a stem-up note goes right for its stem to clear a whole note head of the other voice in the stem's way (m34, m78), not when
 *   the whole note is only below it (m80-82);
 * - a fermata goes on to clear the end of a tie at its note (m82).
 * Same as osmd-dart test/whole_note_stem_tie_fermata_test.dart.
 */
describe("Whole notes beside stems, fermatas beside ties", () => {
    const note: (pitch: string, duration: number, type: string, voice?: number, stem?: string, extra?: string, chord?: boolean) => string =
        (pitch, duration, type, voice = 1, stem = "", extra = "", chord = false) => `<note>${chord ? "<chord/>" : ""}<pitch>` +
            `<step>${pitch[0]}</step><octave>${pitch[1]}</octave></pitch><duration>${duration}</duration>` +
            (extra.includes("<tied type=\"start\"") ? "<tie type=\"start\"/>" : "") +
            (extra.includes("<tied type=\"stop\"") ? "<tie type=\"stop\"/>" : "") +
            `<voice>${voice}</voice><type>${type}</type>${stem ? `<stem>${stem}</stem>` : ""}` +
            `${extra ? `<notations>${extra}</notations>` : ""}</note>`;

    async function render(measures: string[]): Promise<OpenSheetMusicDisplay> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1000px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load("<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\"><part-list><score-part id=\"P\">" +
            "<part-name>X</part-name></score-part></part-list><part id=\"P\">" + measures.map((measure, index) =>
            `<measure number="${index + 1}">${index === 0 ? "<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type>" +
                "</time><clef><sign>G</sign><line>2</line></clef></attributes>" : ""}${measure}</measure>`).join("") +
            "</part></score-partwise>");
        osmd.render();
        return osmd;
    }

    it("clears a whole note head in a stem's way", async () => {
        const backup: string = "<backup><duration>4</duration></backup>";
        const halves: string = note("D4", 2, "half", 1, "up") + note("F4", 2, "half", 1, "up") + backup;
        const osmd: OpenSheetMusicDisplay = await render([
            halves + note("B3", 4, "whole", 2) + note("G4", 4, "whole", 2, "", "", true), // a head in its way
            halves + note("G3", 4, "whole", 2), // only below
            note("D4", 1, "quarter", 1, "up").repeat(4) + backup + note("G4", 4, "whole", 2), // quarter notes too (Vitali, Chaconne m158)
        ]);
        const notes: (measure: number) => any[] = measure => osmd.GraphicSheet.MeasureList[measure][0].staffEntries[0].graphicalVoiceEntries
            .map(entry => (entry as VexFlowVoiceEntry).vfStaveNote);
        for (const measure of [0, 2]) {
            const [stemmed, whole] = notes(measure);
            expect(whole.getXShift()).to.equal(0);
            const stemX: number = stemmed.getXShift() + stemmed.getGlyphWidth();
            expect(stemX).to.be.greaterThan(whole.getGlyphWidth() + 1);
            expect(stemX, "beside the head, not a head's width away").to.be.lessThan(whole.getGlyphWidth() + 6);
        }
        for (const inColumn of notes(1)) {
            expect(inColumn.getXShift(), "whole note only below").to.equal(0);
        }
    });

    it("moves a fermata beyond the end of a tie at its note", async () => {
        const fermata: string = "<fermata type=\"inverted\"/>";
        const osmd: OpenSheetMusicDisplay = await render([
            note("E4", 4, "whole", 1, "", "<tied type=\"start\" orientation=\"under\"/>"),
            note("E4", 4, "whole", 1, "", "<tied type=\"stop\"/>" + fermata),
            note("E4", 4, "whole", 1, "", fermata),
        ]);
        const shift: (measure: number) => number = measure =>
            (osmd.GraphicSheet.MeasureList[measure][0] as VexFlowMeasure).FermataInk[0].fermata.slurClearanceYShift;
        expect(shift(1), "under the tie").to.be.within(2, 6);
        expect(shift(2), "without a tie").to.equal(0);
    });
});
