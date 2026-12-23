import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { TestUtils } from "../../Util/TestUtils";

/**
 * A rest between two notes of one beam ("pause rest encircled by two beamed notes") is on the middle line and moves away from
 * the beam only as far as it needs to (VexFlowMeasure.clearRestsOfTheirBeams()). Next to another voice's notes it stays on its
 * voice's side: a third below the note before it, on any clef, but not past the middle line. Upstream places it a third below
 * the note before it wherever that is: after a low bass note under the staff (Wolf, Fussreise m71, left hand).
 * Same as osmd-dart test/rest_between_beamed_notes_test.dart.
 */
describe("Rest between beamed notes on any clef", () => {
    const xml: (sign: string, line: number, step: string, octave: number) => string = (sign, line, step, octave) => `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>X</part-name></score-part></part-list>
<part id="P1"><measure number="1">
<attributes><divisions>2</divisions><time><beats>3</beats><beat-type>8</beat-type></time><clef><sign>${sign}</sign><line>${line}</line></clef></attributes>
<note><pitch><step>${step}</step><octave>${octave}</octave></pitch><duration>1</duration><voice>1</voice><type>eighth</type><beam number="1">begin</beam></note>
<note><rest/><duration>1</duration><voice>1</voice><type>eighth</type><beam number="1">continue</beam></note>
<note><pitch><step>${step}</step><octave>${octave}</octave></pitch><duration>1</duration><voice>1</voice><type>eighth</type><beam number="1">end</beam></note>
</measure></part></score-partwise>`;

    const render: (musicXml: string, width: number) => Promise<OpenSheetMusicDisplay> = async (musicXml, width) => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = `${width}px`;
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(musicXml);
        osmd.render();
        return osmd;
    };
    const notesOf: (osmd: OpenSheetMusicDisplay) => any[] = (osmd) => {
        const m1: GraphicalMeasure = osmd.GraphicSheet.MeasureList[0][0];
        return m1.staffEntries.flatMap(e => e.graphicalVoiceEntries.map(gve => (gve as VexFlowVoiceEntry).vfStaveNote));
    };

    const cases: [string, number, string, number, number, number][] = [
        ["G", 2, "B", 4, 3.0, 3.0],
        ["C", 3, "B", 3, 2.5, 3.0], // alto (Wolf, Italian Serenade, viola m16)
        ["C", 4, "B", 3, 3.5, 3.0], // tenor
        ["F", 4, "D", 3, 3.0, 3.0], // bass
        ["F", 4, "G", 2, 1.0, 2.5], // the beam near the staff
    ];
    for (const [sign, line, step, octave, noteLine, restLine] of cases) {
        it(`${sign} clef on line ${line}: the rest after ${step}${octave} is in the staff`, async () => {
            const notes: any[] = notesOf(await render(xml(sign, line, step, octave), 600));
            expect(notes.find(n => !n.isRest()).getKeyProps()[0].line).to.equal(noteLine);
            expect(notes.find(n => n.isRest()).getKeyProps()[0].line).to.equal(restLine);
        });
    }

    const twoVoiceCases: [string, number, string, number, number, number][] = [
        ["G", 2, "G", 5, 5.5, 4.5],
        ["C", 3, "A", 4, 5.5, 4.5], // alto
        ["F", 4, "B", 3, 5.5, 4.5], // bass
        ["F", 4, "D", 3, 3.0, 3.0],
    ];
    for (const [sign, line, step, octave, noteLine, restLine] of twoVoiceCases) {
        it(`${sign} clef on line ${line}: the upper voice's rest after ${step}${octave} over a lower voice`, async () => {
            const twoVoices: string = xml(sign, line, step, octave)
                .replace(/<type>eighth<\/type><beam/g, "<type>eighth</type><stem>up</stem><beam")
                .replace("</measure>", `<backup><duration>3</duration></backup>
<note><pitch><step>C</step><octave>${octave - 1}</octave></pitch><duration>3</duration><voice>2</voice><type>quarter</type><dot/><stem>down</stem></note>
</measure>`);
            const notes: any[] = notesOf(await render(twoVoices, 600));
            expect(notes.find(n => !n.isRest()).getKeyProps()[0].line).to.equal(noteLine);
            expect(notes.find(n => n.isRest()).getKeyProps()[0].line).to.equal(restLine);
        });
    }

    // Wolf, Fussreise m71 and m51, left hand: D2 eighth - 16th rest - A2 16th - F3 eighth - 16th rest - A2 16th under one beam,
    //   stems up; m51 with a second voice's D2 half note under them.
    const note: (step: string, octave: number, duration: number, type: string, beams: string) => string =
        (step, octave, duration, type, beams) =>
            `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch><duration>${duration}</duration><voice>1</voice>` +
            `<type>${type}</type><stem>up</stem>${beams}</note>`;
    const rest: string = "<note><rest/><duration>1</duration><voice>1</voice><type>16th</type></note>";
    const hook: string = "<beam number=\"2\">backward hook</beam>";
    for (const lower of [false, true]) {
        it(`rests after a low bass note stay in the staff, clear of the beam${lower ? ", over a lower voice" : ""}`, async () => {
            const osmd: OpenSheetMusicDisplay = await render(`<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>X</part-name></score-part></part-list>
<part id="P1"><measure number="1">
<attributes><divisions>4</divisions><time><beats>2</beats><beat-type>4</beat-type></time><clef><sign>F</sign><line>4</line></clef></attributes>
${note("D", 2, 2, "eighth", "<beam number=\"1\">begin</beam>")}${rest}
${note("A", 2, 1, "16th", "<beam number=\"1\">continue</beam>" + hook)}
${note("F", 3, 2, "eighth", "<beam number=\"1\">continue</beam>")}${rest}
${note("A", 2, 1, "16th", "<beam number=\"1\">end</beam>" + hook)}
${lower ? `<backup><duration>8</duration></backup><note><pitch><step>D</step><octave>2</octave></pitch><duration>8</duration>
<voice>2</voice><type>half</type><stem>down</stem></note>` : ""}
</measure></part></score-partwise>`, 400);
            let first: number[] = undefined;
            for (let i: number = 0; i < 2; i++) {
                const notes: any[] = notesOf(osmd);
                const beam: any = notes[0].beam;
                const rests: any[] = notes.filter(n => n.isRest());
                expect(rests.length).to.equal(2);
                for (const vfrest of rests) {
                    const line: number = vfrest.getKeyProps()[0].line;
                    // the glyph (one space up, two down from its line) in the staff
                    expect(line - 2).to.be.at.least(0);
                    const beamEdge: number = beam.getSlopeY(vfrest.getBoundingBox().getX(), notes[0].getStemX(),
                        beam.getBeamYToDraw(), beam.slope) + beam.render_options.beam_width;
                    expect(vfrest.getStave().getYForNote(line + 1)).to.be.greaterThan(beamEdge + 2);
                }
                // drawing again does not move them again
                const lines: number[] = rests.map(r => r.getKeyProps()[0].line);
                first = first ?? lines;
                expect(lines).to.deep.equal(first);
                osmd.render();
            }
        });
    }
});
