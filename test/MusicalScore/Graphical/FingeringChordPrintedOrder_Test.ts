import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalLabel } from "../../../src/MusicalScore/Graphical/GraphicalLabel";

/**
 * The fingerings of a chord are stacked in the pitch order of their notes, unless the MusicXML gives each a height of its own
 * (default-y): then as printed. Some editions print them the other way round (Arends, Viola Concertino Op. 7 m105).
 * m1: C5 with a 1 and B5 with a 3, above: the 1 higher, no heights, equal heights, only one height.
 * m2: D4 with a 4 and F4 with a 0, below: the 4 higher, no heights, the 0 higher.
 * Same fixture and checks as osmd-dart test/fingering_chord_printed_order_test.dart.
 */
describe("Fingerings of a chord with their printed heights", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(async () => {
        container = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_fingering_chord_printed_order.musicxml"));
        osmd.render();
    });
    afterEach(() => {
        osmd?.clear();
        container?.remove();
    });
    // the fingerings of each chord from the top down
    const stacks: (measureIndex: number) => string[] = (measureIndex: number) =>
        osmd.GraphicSheet.MeasureList[measureIndex][0].staffEntries.map(entry => entry.FingeringEntries.slice()
            .sort((a: GraphicalLabel, b: GraphicalLabel) => a.PositionAndShape.RelativePosition.y - b.PositionAndShape.RelativePosition.y)
            .map(label => label.Label.text).join(""));

    it("stacks them as printed above the staff, else in pitch order", () => {
        expect(stacks(0)).to.deep.equal(["13", "31", "31", "31"]);
    });

    it("stacks them as printed below the staff, else in pitch order", () => {
        expect(stacks(1)).to.deep.equal(["40", "04", "04", ""]);
    });
});
