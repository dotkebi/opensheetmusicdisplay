import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { TestUtils } from "../../Util/TestUtils";

/**
 * A rest with a display position (MusicXML display-step/-octave) on a C clef is drawn at that position.
 * Upstream's two octaves for every C clef put it four lines too high on the alto clef and three on the tenor clef
 * (Saint-Saens, Le Cygne, cello m28: the dotted whole rest C4, hanging from the fourth line in the print, was above the staff).
 * Same as osmd-dart test/explicit_rest_c_clef_test.dart.
 */
describe("Rest with a display position on a C clef", () => {
    const xml: (line: number, duration: number, dots: string) => string = (line, duration, dots) => `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0"><part-list><score-part id="P"><part-name>X</part-name></score-part></part-list>
<part id="P"><measure number="1">
<attributes><divisions>2</divisions><time><beats>6</beats><beat-type>4</beat-type></time><clef><sign>C</sign><line>${line}</line></clef></attributes>
<note><rest><display-step>C</display-step><display-octave>4</display-octave></rest><duration>${duration}</duration>
<voice>1</voice><type>whole</type>${dots}</note>
${duration === 12 ? "" : `<note><rest/><duration>${12 - duration}</duration><voice>1</voice><type>half</type></note>`}
</measure></part></score-partwise>`;

    // C4 is on the clef's own line, counted from the bottom line (1)
    for (const [line, duration, dots] of [[3, 8, ""], [4, 8, ""], [4, 12, "<dot/>"]] as [number, number, string][]) {
        it(`C clef on line ${line}: the whole rest C4${dots} is on line ${line}`, async () => {
            const div: HTMLElement = TestUtils.getDivElement(document);
            div.style.width = "800px";
            const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
            await osmd.load(xml(line, duration, dots));
            osmd.render();
            const rest: any = (osmd.GraphicSheet.MeasureList[0][0].staffEntries[0].graphicalVoiceEntries[0] as VexFlowVoiceEntry).vfStaveNote;
            expect(rest.getKeyProps()[0].line).to.equal(line);
            expect(rest.getModifiers().length, "the printed dot is kept").to.equal(dots ? 1 : 0);
        });
    }

    // On a bass clef the two octaves were one line too high (Kern, Ol' Man River, piano left hand m15: the quarter rest D2 under
    //   the staff). D3 is on the middle line, D2 half a line under the staff.
    for (const [display, line] of [["D3", 3], ["B2", 2], ["A3", 5], ["D2", -0.5]] as [string, number][]) {
        it(`bass clef: the quarter rest ${display} is on line ${line}`, async () => {
            const div: HTMLElement = TestUtils.getDivElement(document);
            div.style.width = "800px";
            const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
            await osmd.load(xml(4, 2, "").replace("<sign>C</sign>", "<sign>F</sign>").replace("<type>whole</type>", "<type>quarter</type>")
                .replace("<display-step>C</display-step><display-octave>4</display-octave>",
                         `<display-step>${display[0]}</display-step><display-octave>${display[1]}</display-octave>`));
            osmd.render();
            const rest: any = (osmd.GraphicSheet.MeasureList[0][0].staffEntries[0].graphicalVoiceEntries[0] as VexFlowVoiceEntry).vfStaveNote;
            expect(rest.getKeyProps()[0].line).to.equal(line);
        });
    }
});
