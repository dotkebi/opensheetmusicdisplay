import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";

/** The trill-step of a trill mark or mordent is kept for playback and draws nothing. As osmd_dart. */
describe("trill-step", () => {
    let container: HTMLElement;
    beforeEach(() => {
        container = TestUtils.getDivElement(document);
    });
    afterEach(() => {
        container.remove();
    });

    async function load(ornament: string): Promise<{ step: string, headStep: string, svg: string }> {
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(new DOMParser().parseFromString("<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\">" +
            "<part-name>Vn</part-name></score-part></part-list><part id=\"P1\"><measure number=\"1\"><attributes><divisions>1</divisions>" +
            "<time><beats>4</beats><beat-type>4</beat-type></time></attributes><note><pitch><step>C</step><octave>5</octave></pitch>" +
            `<duration>4</duration><type>whole</type><notations><ornaments>${ornament}</ornaments></notations></note>` +
            "</measure></part></score-partwise>", "text/xml"));
        osmd.render();
        const entry: any = osmd.Sheet.SourceMeasures[0].VerticalSourceStaffEntryContainers[0].StaffEntries[0].VoiceEntries[0];
        const svg: string = container.querySelector("svg").innerHTML.replace(/id="[^"]*"/g, "");
        container.innerHTML = "";
        return { step: entry.OrnamentContainer.TrillStep, headStep: entry.writtenTrills?.get(entry.Notes[0])?.TrillStep, svg };
    }

    it("is read from trill marks and mordents", async () => {
        expect(await load("<trill-mark trill-step=\"half\"/>")).to.include({ step: "half", headStep: "half" });
        expect((await load("<trill-mark trill-step=\"whole\"/>")).step).to.equal("whole");
        expect((await load("<mordent trill-step=\"half\"/>")).step).to.equal("half");
        expect((await load("<trill-mark trill-step=\"unison\"/>")).step).to.equal(undefined);
        expect((await load("<trill-mark/>")).step).to.equal(undefined);
    });

    it("draws nothing", async () => {
        expect((await load("<trill-mark trill-step=\"half\"/>")).svg).to.equal((await load("<trill-mark/>")).svg);
    });
});
