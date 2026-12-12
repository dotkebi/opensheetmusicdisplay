import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

describe("Cue and main voice spacing", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1024px";
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
        await osmd.load(TestUtils.getScore("test_cue_columns.musicxml"));
        osmd.render();
    });
    afterAll(() => {
        osmd.clear();
        container.remove();
    });

    function pair(bar: number, index: number): any[] {
        return osmd.GraphicSheet.MeasureList[bar][0].staffEntries[index].graphicalVoiceEntries
            .filter(v => !v.parentVoiceEntry.IsGrace).map((v: VexFlowVoiceEntry) => v.vfStaveNote);
    }

    it("shares a unison, separates a second and clears the grace slash", () => {
        const [a, b] = pair(0, 0);
        expect(a.getXShift()).to.equal(b.getXShift());
        const [main, cue] = pair(0, 1);
        expect(main.getXShift() - cue.getXShift()).to.be.at.least(cue.getGlyphWidth());
        expect(main.getStemLength()).to.be.at.least(50);
    });

    it("shares unison accidentals and separates simultaneous accidentals", () => {
        const marks = (n: any): any[] => n.getModifiers().filter((m: any) => m.getCategory() === "accidentals");
        expect(pair(0, 2).flatMap(marks)).to.have.length(1);
        const [main, cue] = pair(0, 3).map(n => marks(n)[0]);
        expect(Math.abs(main.getXShift() - cue.getXShift())).to.be.greaterThan(5);
    });

    it("places the rest under the cue beam and the cue rest under the held note", () => {
        for (const [bar, index, gap] of [[1, 1, 5], [2, 0, 2.5]]) {
            const [main, rest] = pair(bar, index);
            expect(main.getKeyLine(0) - rest.getKeyLine(0)).to.be.at.least(gap);
        }
    });
});
