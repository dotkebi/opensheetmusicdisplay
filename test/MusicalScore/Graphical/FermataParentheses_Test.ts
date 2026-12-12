import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { Articulation } from "../../../src/MusicalScore/VoiceData/Articulation";
import { ArticulationEnum } from "../../../src/MusicalScore/VoiceData/VoiceEntry";

/**
 * An optional fermata, printed in parentheses: its <notations> has an <other-notation> that is an empty pair of
 * parentheses ("( )", the white space as wide as the sign). It was not read, so the fermata was drawn without them.
 * m1: A5 with an inverted fermata and "( )" below (in parentheses), G5 with an inverted fermata alone, C5 with an upright
 * fermata and "( )" without a placement (in parentheses).
 * m2 (none in parentheses): D5 with an upright fermata and "( )" below (the other side), E5 with a fermata and an
 * other-notation that starts a "(" (not an empty pair), F5 with a fermata and a "( )" that is not printed.
 * Same fixture and checks as osmd-dart test/fermata_parentheses_test.dart.
 */
describe("Fermata in parentheses", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_fermata_parentheses.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd?.clear();
        container?.remove();
    });

    function voiceEntries(): VexFlowVoiceEntry[] {
        const entries: VexFlowVoiceEntry[] = [];
        for (const measures of osmd.GraphicSheet.MeasureList) {
            for (const staffEntry of measures[0].staffEntries) {
                entries.push(...(staffEntry.graphicalVoiceEntries as VexFlowVoiceEntry[]));
            }
        }
        return entries;
    }
    function fermata(gve: VexFlowVoiceEntry): Articulation {
        return gve.parentVoiceEntry.Articulations.find(articulation =>
            articulation.articulationEnum === ArticulationEnum.fermata ||
            articulation.articulationEnum === ArticulationEnum.invertedfermata);
    }
    function vfFermata(gve: VexFlowVoiceEntry): any {
        return (gve.vfStaveNote as any).getModifiers().find((modifier: any) =>
            modifier.getCategory() === "articulations" && (modifier.type === "a@a" || modifier.type === "a@u"));
    }

    it("is read from an empty pair of parentheses on the fermata's side", () => {
        expect(voiceEntries().map(gve => fermata(gve).parentheses)).to.deep.equal([true, false, true, false, false, false]);
    });

    it("is drawn with a parenthesis on each side, the others without", () => {
        const drawn: any[] = voiceEntries().map(vfFermata);
        expect(drawn.every(mark => mark?.drawnInk), "all six fermatas are drawn").to.equal(true);
        expect(drawn.map(mark => mark.parenthesesInk !== undefined)).to.deep.equal([true, false, true, false, false, false]);
        for (const mark of drawn.filter(item => item.parenthesesInk)) {
            // around the fermata's own ink, close to it (under a staff space on each side)
            expect(mark.parenthesesInk.left).to.be.lessThan(mark.drawnInk.left);
            expect(mark.parenthesesInk.right).to.be.greaterThan(mark.drawnInk.right);
            expect(mark.drawnInk.left - mark.parenthesesInk.left).to.be.lessThan(10);
            expect(mark.parenthesesInk.top).to.be.lessThan(mark.drawnInk.top);
            expect(mark.parenthesesInk.bottom).to.be.greaterThan(mark.drawnInk.bottom);
        }
        // the bows are in the drawing: two open curves for each fermata in parentheses, left and right of its ink
        const bows: number[][] = Array.from(container.querySelectorAll("svg path"))
            .filter(path => path.getAttribute("fill") === "none" && /^M[^MLC]+C[^MLC]+$/.test(path.getAttribute("d")))
            .map(path => path.getAttribute("d").match(/-?\d+(\.\d+)?/g).map(Number));
        expect(bows.length).to.equal(4);
        for (const mark of drawn.filter(item => item.parenthesesInk)) {
            // (each bow starts at its fermata's top, 0.25 staff spaces beside its ink)
            const own: number[][] = bows.filter(bow => Math.abs(bow[1] - mark.parenthesesInk.top) < 0.1);
            expect(own.map(bow => Math.round(bow[0] * 10) / 10).sort((a, b) => a - b)).to.deep.equal(
                [mark.drawnInk.left - 2.5, mark.drawnInk.right + 2.5].map(x => Math.round(x * 10) / 10));
        }
    });
});
