import { expect } from "vitest";
import Vex from "vexflow";
import { VexFlowMeasure } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { TestUtils } from "../../../Util/TestUtils";

// Endings with print-object="no" (Bach, Partita BWV 1004 Sarabande m8-9: a repeat with two endings, no brackets in print) were
//   not read: the second pass played the first ending again. Same cases as osmd-dart test/hidden_endings_test.dart.
describe("Endings the score doesn't print", (): void => {
    let container: HTMLElement;
    beforeEach((): void => { container = TestUtils.getDivElement(document); });
    afterEach((): void => { container.remove(); });

    /** Four measures: m2 the first, m3 the second ending. */
    async function load(start: string, stop: string): Promise<{ played: number[], voltas: number }> {
        const ending: (number: number, type: string, printObject: string) => string = (number, type, printObject) =>
            `<ending number="${number}" type="${type}"${printObject}/>`;
        const measures: string = [1, 2, 3, 4].map(m => `<measure number="${m}">` +
            (m === 1 ? "<attributes><divisions>1</divisions><time><beats>1</beats><beat-type>4</beat-type></time>" +
                "<clef><sign>G</sign><line>2</line></clef></attributes>" : "") +
            (m === 2 || m === 3 ? `<barline location="left">${ending(m - 1, "start", start)}</barline>` : "") +
            "<note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><type>quarter</type></note>" +
            (m === 2 || m === 3 ? `<barline location="right">${m === 2 ? "<bar-style>light-heavy</bar-style>" : ""}${ending(m - 1, "stop", stop)}` +
                `${m === 2 ? "<repeat direction=\"backward\"/>" : ""}</barline>` : "") + "</measure>").join("");
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load("<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\"><part-list><score-part id=\"P1\">" +
            `<part-name>Violin</part-name></score-part></part-list><part id="P1">${measures}</part></score-partwise>`);
        osmd.render();
        osmd.cursor.reset();
        const played: number[] = [];
        while (!osmd.cursor.Iterator.EndReached) {
            played.push(osmd.cursor.Iterator.CurrentMeasureIndex + 1);
            osmd.cursor.next();
        }
        const voltas: number = osmd.GraphicSheet.MeasureList.flat().flatMap(measure => (measure as VexFlowMeasure).getVFStave().getModifiers())
            .filter(modifier => modifier instanceof (Vex.Flow as any).Volta).length;
        return { played, voltas };
    }

    const hidden: string = " print-object=\"no\"";

    it("plays a hidden ending on its pass and draws no bracket", async (): Promise<void> => {
        expect(await load(hidden, hidden)).to.deep.equal({ played: [1, 2, 1, 3, 4], voltas: 0 });
        expect(await load("", "")).to.deep.equal({ played: [1, 2, 1, 3, 4], voltas: 2 });
    });

    it("still ignores a hidden start whose end isn't hidden (Finale, #1367)", async (): Promise<void> => {
        expect((await load(hidden, "")).played).to.deep.equal([1, 2, 1, 2, 3, 4]);
    });
});
