import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { OrnamentContainer } from "../../../src/MusicalScore/VoiceData/OrnamentContainer";
import { OrnamentEnum } from "../../../src/MusicalScore/VoiceData/OrnamentContainer";

/**
 * The <ornaments> of a <notations print-object="no"> aren't drawn. After a visible <notations> of the same note they were
 * combined into the visible one and drawn: a second "tr" below the words "(tr)" (Bach, Cello Suite No. 4 BWV 1010 Courante,
 * where the note also starts a slur). As osmd_dart.
 */
describe("Hidden ornaments", () => {
    let container: HTMLElement;
    beforeEach(() => {
        container = TestUtils.getDivElement(document);
    });
    afterEach(() => {
        container.remove();
    });

    const slur: string = "<notations><slur type=\"start\" number=\"1\"/></notations>";
    const trill: string = "<notations><ornaments><trill-mark/></ornaments></notations>";
    const hiddenTrill: string = trill.replace("<notations>", "<notations print-object=\"no\">");

    async function ornamentOf(notations: string): Promise<OrnamentContainer> {
        const note: (step: string, inner: string) => string = (step, inner) =>
            `<note><pitch><step>${step}</step><octave>5</octave></pitch><duration>2</duration><type>half</type>${inner}</note>`;
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(new DOMParser().parseFromString("<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\">" +
            "<part-name>Vc</part-name></score-part></part-list><part id=\"P1\"><measure number=\"1\"><attributes><divisions>1</divisions>" +
            "<time><beats>4</beats><beat-type>4</beat-type></time></attributes>" + note("C", notations) +
            note("D", "<notations><slur type=\"stop\" number=\"1\"/></notations>") + "</measure></part></score-partwise>", "text/xml"));
        osmd.render();
        const entry: any = osmd.Sheet.SourceMeasures[0].VerticalSourceStaffEntryContainers[0].StaffEntries[0].VoiceEntries[0];
        expect(entry.Notes[0].NoteSlurs.length, "the visible slur").to.equal(notations.includes("slur") ? 1 : 0);
        return entry.OrnamentContainer;
    }

    it("isn't drawn after a visible <notations>", async () => {
        expect(await ornamentOf(slur + hiddenTrill)).to.equal(undefined);
    });

    it("isn't drawn before a visible <notations> and alone", async () => {
        expect(await ornamentOf(hiddenTrill + slur)).to.equal(undefined);
        expect(await ornamentOf(hiddenTrill)).to.equal(undefined);
    });

    it("is drawn from a visible <notations> after another one", async () => {
        expect((await ornamentOf(slur + trill)).GetOrnament).to.equal(OrnamentEnum.Trill);
    });
});
