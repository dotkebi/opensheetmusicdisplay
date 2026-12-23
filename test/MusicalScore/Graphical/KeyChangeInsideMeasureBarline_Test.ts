import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { SystemLine } from "../../../src/MusicalScore/Graphical/SystemLine";
import { SystemLinePosition } from "../../../src/MusicalScore/Graphical/SystemLinePosition";
import { SystemLinesEnum } from "../../../src/MusicalScore/Graphical/SystemLinesEnum";

/* A key change gets a double barline before it. Where one part already changes inside the measure (the piano at beat 3) and
 * the other only at the next one (the viola), the change isn't at that barline: the file's single barline stays (Brahms,
 * Viola Sonata Op. 120 No. 2 II m138). */
const xml: string = `<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Viola</part-name></score-part><score-part id="P2"><part-name>Piano</part-name></score-part></part-list>
<part id="P1"><measure number="1"><attributes><divisions>1</divisions><key><fifths>5</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>C</sign><line>3</line></clef></attributes><note><pitch><step>B</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note></measure><measure number="2"><attributes><key><fifths>-6</fifths></key></attributes><note><pitch><step>B</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note></measure><measure number="3"><attributes><key><fifths>0</fifths></key></attributes><note><pitch><step>B</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note></measure></part>
<part id="P2"><measure number="1"><attributes><divisions>1</divisions><key><fifths>5</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><note><pitch><step>B</step><octave>4</octave></pitch><duration>2</duration><type>half</type></note><attributes><key><fifths>-6</fifths></key></attributes><note><pitch><step>B</step><octave>4</octave></pitch><duration>2</duration><type>half</type></note></measure><measure number="2"><note><pitch><step>B</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note></measure><measure number="3"><attributes><key><fifths>0</fifths></key></attributes><note><pitch><step>B</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note></measure></part></score-partwise>`;

describe("Barline after a key change inside a measure", (): void => {
    it("is not doubled", async (): Promise<void> => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1400px";
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(div);
        await osmd.load(xml);
        osmd.render();
        const ends: (measure: number) => string[] = measure => osmd.GraphicSheet.MusicPages
            .flatMap(page => page.MusicSystems).flatMap(system => system.SystemLines)
            .filter((line: SystemLine) => line.linePosition === SystemLinePosition.MeasureEnd &&
                line.topMeasure.parentSourceMeasure.measureListIndex === measure)
            .map((line: SystemLine) => SystemLinesEnum[line.lineType]);
        expect(ends(0)).to.deep.equal(["SingleThin", "SingleThin"]);
        // the control: both staves change at the barline
        expect(ends(1)).to.deep.equal(["DoubleThin", "DoubleThin"]);
        osmd.clear();
        div.remove();
    });
});
