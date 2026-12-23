import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalLabel } from "../../../src/MusicalScore/Graphical/GraphicalLabel";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/**
 * Places of rests, words and octave brackets (Bruch, Romanze Op. 85; Glazunov, Elegie Op. 44; Reger, Suites Op. 131d;
 * Fauré, Élégie Op. 24). Same fixture and checks as osmd-dart test/rests_words_octave_places_test.dart.
 */
describe("Places of rests, words and octave brackets", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "2400px";
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_rests_words_octave_places.musicxml"));
        osmd.render();
    });
    afterAll(() => {
        osmd.clear();
        container.remove();
    });

    function measure(index: number): GraphicalMeasure {
        return osmd.GraphicSheet.MeasureList[index][0];
    }
    function notes(index: number, voice: number): any[] {
        return measure(index).staffEntries.flatMap(entry => entry.graphicalVoiceEntries as VexFlowVoiceEntry[])
            .filter(gve => gve.parentVoiceEntry.ParentVoice.VoiceId === voice).map(gve => gve.vfStaveNote);
    }
    function label(text: string): GraphicalLabel {
        for (const page of osmd.GraphicSheet.MusicPages) {
            for (const system of page.MusicSystems) {
                for (const line of system.StaffLines) {
                    for (const expression of line.AbstractExpressions as any[]) {
                        const found: GraphicalLabel = expression.Label ?? expression.label;
                        if (found?.Label?.text === text) { return found; }
                    }
                }
            }
        }
        throw new Error(`no label ${text}`);
    }

    it("puts a rest lying on a cue note beside its head, away from its stem", () => {
        // C5 stem down, A4 stem up, B5 stem up (touches nothing), E5 stem down
        expect(notes(0, 1).map(rest => rest.getKeyLine(0))).to.deep.equal([6, 0, 3, 7]);
    });

    it("keeps a rest that touches no cue note", () => {
        expect(VexFlowMeasure.moveOffCueNote(3, 1.5, 6.5, 6.5, true)).to.equal(0);
        expect(VexFlowMeasure.moveOffCueNote(3, 1, 0, 0, false)).to.equal(0);
    });

    it("ends the octave bracket before the time a stop after a backup stands at", () => {
        const octaves: string[] = notes(1, 1).map(note => note.getKeys()[0]);
        expect(octaves).to.deep.equal(["cn/5", "cn/5", "cn/6", "cn/6"]);
    });

    it("puts bold words above the italic ones of the same note", () => {
        expect(label("Molto sostenuto.").PositionAndShape.AbsolutePosition.y)
            .to.be.lessThan(label("espress.").PositionAndShape.AbsolutePosition.y - 0.5);
    });

    it("doesn't start words at a measure's first note left of the measure", () => {
        const box: any = label("sempre molto adagio").PositionAndShape;
        expect(box.AbsolutePosition.x + box.BorderLeft).to.be.at.least(measure(3).PositionAndShape.AbsolutePosition.x - 0.1);
    });

    it("puts rests in a row over a held note on one line", () => {
        const lines: number[] = notes(4, 1).filter(note => note.isRest()).map(rest => rest.getKeyLine(0));
        expect(lines).to.have.length(3);
        expect(new Set(lines).size).to.equal(1);
        expect(lines[0]).to.be.greaterThan(4.5);
    });

    it("sets chords of different lengths among each other apart", () => {
        const [upper] = notes(5, 1);
        const [lower] = notes(5, 2);
        expect(upper.getXShift() - lower.getXShift()).to.be.greaterThan(8);
    });

    it("keeps the last note of an overfull measure off its barline", async () => {
        const step: (i: number) => string = i => ["C", "E", "G", "B"][i % 4];
        const clef: (i: number) => string = i => i % 6 !== 3 ? "" :
            `<attributes><clef><sign>${i % 12 === 3 ? "F" : "G"}</sign><line>${i % 12 === 3 ? 4 : 2}</line></clef></attributes>`;
        const xml: string = `<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name/></score-part></part-list>
            <part id="P1"><measure number="1"><attributes><divisions>8</divisions><time><beats>4</beats><beat-type>4</beat-type></time>
            <clef><sign>G</sign><line>2</line></clef></attributes>${Array.from({ length: 32 }, (_, i) => clef(i) +
                `<note><pitch><step>${step(i)}</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>32nd</type></note>`)
                .join("")}</measure></part></score-partwise>`;
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "790px";
        const narrow: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(div);
        await narrow.load(xml);
        narrow.render();
        const bar: any = narrow.GraphicSheet.MeasureList[0][0];
        const last: any = (bar.staffEntries[31].graphicalVoiceEntries[0] as VexFlowVoiceEntry).vfStaveNote;
        const stave: any = bar.getVFStave();
        expect(last.getNoteHeadEndX()).to.be.lessThan(stave.getX() + stave.getWidth());
        narrow.clear();
        div.remove();
    });
});
