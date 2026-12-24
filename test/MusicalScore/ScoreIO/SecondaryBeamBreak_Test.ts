import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { Beam } from "../../../src/MusicalScore/VoiceData/Beam";

/* A beam level that ends inside a beam breaks the secondary beams there if the next note begins it again (m1, second beam).
 * Where the next note is only longer (a 32nd after 64ths, Vieuxtemps, Capriccio Op. 55 m1), nothing breaks: the second and third lines go on. */
const xml: string = `<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Viola</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>16</divisions><time><beats>2</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><note><pitch><step>C</step><octave>5</octave></pitch><duration>8</duration><voice>1</voice><type>eighth</type><stem>up</stem><beam number="1">begin</beam></note><note><pitch><step>C</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><type>32nd</type><stem>up</stem><beam number="1">continue</beam><beam number="2">begin</beam><beam number="3">begin</beam></note><note><pitch><step>D</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>64th</type><stem>up</stem><beam number="1">continue</beam><beam number="2">continue</beam><beam number="3">continue</beam><beam number="4">begin</beam></note><note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>64th</type><stem>up</stem><beam number="1">continue</beam><beam number="2">continue</beam><beam number="3">continue</beam><beam number="4">end</beam></note><note><pitch><step>B</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice><type>32nd</type><stem>up</stem><beam number="1">continue</beam><beam number="2">continue</beam><beam number="3">continue</beam></note><note><pitch><step>C</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><type>32nd</type><stem>up</stem><beam number="1">end</beam><beam number="2">end</beam><beam number="3">end</beam></note><note><pitch><step>C</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><type>32nd</type><stem>up</stem><beam number="1">begin</beam><beam number="2">begin</beam><beam number="3">begin</beam></note><note><pitch><step>D</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><type>32nd</type><stem>up</stem><beam number="1">continue</beam><beam number="2">end</beam><beam number="3">end</beam></note><note><pitch><step>E</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><type>32nd</type><stem>up</stem><beam number="1">continue</beam><beam number="2">begin</beam><beam number="3">begin</beam></note><note><pitch><step>F</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><type>32nd</type><stem>up</stem><beam number="1">end</beam><beam number="2">end</beam><beam number="3">end</beam></note><note><rest/><duration>8</duration><voice>1</voice><type>eighth</type></note></measure></part></score-partwise>`;

describe("Secondary beam breaks", (): void => {
    it("only where a level begins again", async (): Promise<void> => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "900px";
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(div);
        await osmd.load(xml);
        osmd.render();
        const beams: Set<Beam> = new Set<Beam>();
        for (const container of osmd.Sheet.SourceMeasures[0].VerticalSourceStaffEntryContainers) {
            const beam: Beam = container.StaffEntries[0]?.VoiceEntries[0].Notes[0].NoteBeam;
            if (beam) {
                beams.add(beam);
            }
        }
        expect([...beams].map(beam => beam.SecondaryBreakIndices)).to.deep.equal([[], [1]]);
        // the first beam's lines: 1, 2 and 3 to the last note, 4 between the 64ths; the second beam's: 1, and 2 and 3 twice
        const vfBeams: any[] = (osmd.GraphicSheet.MeasureList[0][0] as any).vfbeams[1];
        const lines: number[][] = vfBeams.map(beam => ["4", "8", "16", "32"].map(duration => beam.getBeamLines(duration).length));
        expect(lines).to.deep.equal([[1, 1, 1, 1], [1, 2, 2, 0]]);
        osmd.clear();
        div.remove();
    });

    it("between a backward and a forward hook", async (): Promise<void> => {
        const note: (type: string, primary: string, secondary?: string) => string = (type, primary, secondary) =>
            `<note><pitch><step>C</step><octave>5</octave></pitch><duration>${type === "eighth" ? 2 : 1}</duration><voice>1</voice>` +
            `<type>${type}</type><beam number="1">${primary}</beam>${secondary ? `<beam number="2">${secondary}</beam>` : ""}</note>`;
        // the second beam level's lines: two hooks away from each other, one line, two hooks towards each other (one line in VexFlow)
        for (const [left, right, breaks] of [["backward hook", "forward hook", [1]], ["begin", "end", [2]],
                                             ["forward hook", "backward hook", []]] as [string, string, number[]][]) {
            const div: HTMLElement = TestUtils.getDivElement(document);
            const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(div);
            await osmd.load("<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name>Violin</part-name></score-part>" +
                "</part-list><part id=\"P1\"><measure number=\"1\"><attributes><divisions>4</divisions><time><beats>3</beats>" +
                "<beat-type>8</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>" + note("eighth", "begin") +
                note("16th", "continue", left) + note("16th", "continue", right) + note("eighth", "end") + "</measure></part></score-partwise>");
            osmd.render();
            const beam: Beam = osmd.Sheet.SourceMeasures[0].VerticalSourceStaffEntryContainers[0].StaffEntries[0].VoiceEntries[0].Notes[0].NoteBeam;
            expect(beam.Notes).to.have.length(4);
            expect(beam.SecondaryBreakIndices, `${left}, ${right}`).to.deep.equal(breaks);
            if (left === "backward hook") {
                const lines: { start: number, end: number }[] = (osmd.GraphicSheet.MeasureList[0][0] as any).vfbeams[1][0].getBeamLines("8");
                const stems: number[] = (osmd.GraphicSheet.MeasureList[0][0] as any).vfbeams[1][0].notes.map((vfNote: any) => vfNote.getStemX());
                expect(lines).to.have.length(2);
                expect(Math.min(lines[0].start, lines[0].end)).to.be.lessThan(stems[1] - 5);
                expect(Math.max(lines[1].start, lines[1].end)).to.be.greaterThan(stems[2] + 5);
            }
            osmd.clear();
            div.remove();
        }
    });
});
