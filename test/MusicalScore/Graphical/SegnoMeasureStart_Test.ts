import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { TestUtils } from "../../Util/TestUtils";

/**
 * A segno at the start of a measure without clef, key or time signature starts right of the barline (Sankey, O Happy Day,
 * m5 after a repeat sign): the glyph, centered on its x, stood on the barline. Same as osmd-dart
 * test/segno_measure_start_test.dart.
 */
describe("Segno at the start of a measure", () => {
    function measure(n: number, segno: boolean): string {
        return `<measure number="${n}">` +
            (n === 1 ? "<attributes><divisions>1</divisions><time><beats>2</beats><beat-type>4</beat-type></time>" +
                "<clef><sign>G</sign><line>2</line></clef></attributes>" : "") +
            (segno ? "<direction placement=\"above\"><direction-type><segno/></direction-type></direction>" : "") +
            "<note><pitch><step>G</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice><type>half</type></note>" +
            "</measure>";
    }

    /** The left edge of the segno of measure [segno], in units from the start of its stave. */
    async function segnoLeft(segno: number): Promise<number> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1000px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        try {
            await osmd.load("<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\"><part-list>" +
                "<score-part id=\"P1\"><part-name>Piano</part-name></score-part></part-list><part id=\"P1\">" +
                [1, 2, 3].map(n => measure(n, n === segno)).join("") + "</part></score-partwise>");
            osmd.render();
            const graphical: VexFlowMeasure = osmd.GraphicSheet.MeasureList[segno - 1][0] as VexFlowMeasure;
            const sign: SVGGraphicsElement = div.querySelector(".vf-repetition");
            return (sign.getBBox().x - graphical.getVFStave().getX()) / 10;
        } finally {
            osmd.clear();
            div.remove();
        }
    }

    it("is right after the barline in the middle of a system", async () => {
        expect(await segnoLeft(2)).to.be.within(0.2, 0.8);
        expect(await segnoLeft(3), "in the last measure of the system too").to.be.within(0.2, 0.8);
    });

    it("is after the clef at the start of a system", async () => {
        expect(await segnoLeft(1)).to.be.greaterThan(3);
    });
});
