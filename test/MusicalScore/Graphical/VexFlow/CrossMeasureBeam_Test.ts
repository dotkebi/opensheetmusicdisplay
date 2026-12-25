import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { CrossMeasureBeam } from "../../../../src/MusicalScore/VoiceData/CrossMeasureBeam";
import { Note } from "../../../../src/MusicalScore/VoiceData/Note";
import { TestUtils } from "../../../Util/TestUtils";

const eighth: (step: string, beam: string, stem?: string) => string = (step, beam, stem = "down") =>
    `<note><pitch><step>${step}</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>eighth</type>` +
    `<stem>${stem}</stem>${beam ? `<beam number="1">${beam}</beam>` : ""}</note>`;
const rest: string = "<note><rest/><duration>1</duration><voice>1</voice><type>eighth</type></note>";

/** Measures of two eighths; systemBreak: the second one starts a new system. */
async function render(measures: string[], systemBreak: boolean): Promise<{ osmd: OpenSheetMusicDisplay, div: HTMLElement }> {
    const div: HTMLElement = TestUtils.getDivElement(document);
    div.style.width = "900px";
    const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(div);
    osmd.setOptions({ backend: "svg", newSystemFromXML: true });
    await osmd.load("<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name>Cello</part-name></score-part></part-list>" +
        "<part id=\"P1\">" + measures.map((notes, i) => `<measure number="${i + 1}">` + (i === 0 ? "<attributes><divisions>2</divisions>" +
        "<time><beats>1</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>" :
        i === 1 && systemBreak ? "<print new-system=\"yes\"/>" : "") + notes + "</measure>").join("") + "</part></score-partwise>");
    osmd.render();
    osmd.render(); // a new layout with the same notes
    return { div, osmd };
}

function count(div: HTMLElement, selector: string): number {
    return div.querySelectorAll(selector).length;
}

describe("Beams over a barline", (): void => {
    const pair: string[] = [rest + eighth("C", "begin"), eighth("D", "end") + rest];
    const group: string[] = [rest + eighth("C", "begin"), eighth("D", "continue") + eighth("E", "end")];

    it("link their two notes", async (): Promise<void> => {
        for (const [measures, goesOn] of [[pair, false], [group, true]] as [string[], boolean][]) {
            const { osmd, div } = await render(measures, false);
            const notes: Note[] = osmd.Sheet.Instruments[0].Voices[0].VoiceEntries.map(entry => entry.Notes[0]);
            const beam: CrossMeasureBeam = notes[1].CrossMeasureBeam;
            expect(beam.StartNote).to.equal(notes[1]);
            expect(beam.EndNote).to.equal(notes[2]);
            expect(notes[2].CrossMeasureBeam).to.equal(beam);
            expect(beam.GoesOn).to.equal(goesOn);
            expect(notes[3].CrossMeasureBeam).to.equal(undefined);
            div.remove();
        }
    });

    it("are one beam on a system, and a piece at each note over a system break", async (): Promise<void> => {
        for (const [measures, systemBreak, pieces, beams] of
            [[pair, false, 1, 0], [pair, true, 2, 0], [group, false, 0, 1], [group, true, 2, 1]] as [string[], boolean, number, number][]) {
            const { osmd, div } = await render(measures, systemBreak);
            const label: string = `${measures === pair ? "pair" : "group"}, system break ${systemBreak}`;
            expect(osmd.GraphicSheet.MusicPages[0].MusicSystems.length, label).to.equal(systemBreak ? 2 : 1);
            expect(count(div, ".vf-cross-measure-beam"), label).to.equal(pieces);
            expect(count(div, "path.vf-beam, .vf-beam path"), label).to.equal(beams);
            expect(count(div, ".vf-flag"), label).to.equal(0);
            div.remove();
        }
    });

    it("reach from the first note's stem to the last one's", async (): Promise<void> => {
        for (const measures of [pair, group]) {
            const { osmd, div } = await render(measures, false);
            const stems: number[] = osmd.GraphicSheet.MeasureList.flatMap(([measure]) => measure.staffEntries)
                .map((entry: any) => entry.graphicalVoiceEntries[0].vfStaveNote).filter(note => !note.isRest()).map(note => note.getStemX());
            const beam: Element = div.querySelector(".vf-cross-measure-beam, .vf-beam");
            const path: string = (beam.matches("path") ? beam : beam.querySelector("path")).getAttribute("d");
            const xs: number[] = [...path.matchAll(/[ML]([\d.]+)/g)].map(match => Number(match[1]));
            expect(Math.min(...xs)).to.be.closeTo(stems[0], 1);
            expect(Math.max(...xs)).to.be.closeTo(stems[stems.length - 1], 1);
            div.remove();
        }
    });

    it("leave the flags of notes that aren't beamed so", async (): Promise<void> => {
        const unbeamed: string[][] = [
            [rest + eighth("C", "begin"), eighth("D", "") + rest], // no end
            [rest + eighth("C", "begin"), rest + eighth("D", "end")], // a rest between
            [rest + eighth("C", "begin"), rest + rest, eighth("D", "end") + rest], // a measure between
            [rest + eighth("C", "begin", "up"), eighth("D", "end") + rest], // stems apart
        ];
        for (const measures of unbeamed) {
            const { div } = await render(measures, false);
            expect(count(div, ".vf-cross-measure-beam, .vf-beam"), measures.join("|")).to.equal(0);
            expect(count(div, ".vf-flag"), measures.join("|")).to.equal(2);
            div.remove();
        }
    });
});
