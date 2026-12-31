import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";

/**
 * The beam of eighths with stems up on the lower notes of a figure stemmed down goes over all heads of that figure (Brahms, Cello
 * Sonata No. 1, II m109-110, III m54), and a slur to the figure's last head goes over the beam that ends on it. Same as osmd-dart
 * test/beam_over_crossing_voice_test.dart.
 */
describe("Beam over a crossing voice", () => {
    let osmd: OpenSheetMusicDisplay;
    let div: HTMLElement;
    const render: (score: string) => Promise<any[]> = async score => {
        div = TestUtils.getDivElement(document);
        div.style.width = "900px";
        osmd = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore(score));
        osmd.render();
        return osmd.GraphicSheet.MeasureList.map(measures => measures[0]);
    };
    /** The gap (staff spaces) between the measure's beams with stems up and the heads of the notes with stems down along them. */
    const gaps: (measure: any) => number[] = measure => {
        const notes: any[] = Object.values(measure.vfVoices).flatMap((voice: any) => voice.getTickables())
            .filter((note: any) => note.note_heads && !note.isRest());
        const beams: any[] = [...new Set(notes.filter(note => note.beam && note.getStemDirection() === 1).map(note => note.beam))];
        return beams.flatMap(beam => {
            const first: any = beam.notes[0], last: any = beam.notes[beam.notes.length - 1];
            return notes.filter(note => note.getStemDirection() === -1 && note.getAbsoluteX() > first.getStemX() &&
                note.getAbsoluteX() < last.getStemX()).map(note => {
                const beamBottom: number = first.getStemExtents().topY + beam.slope * (note.getAbsoluteX() - first.getStemX()) + 5;
                return (Math.min(...note.getYs()) - 5 - beamBottom) / 10;
            });
        });
    };

    it("goes over the heads, the slur over the beam", async () => {
        const measure: any = (await render("test_beam_over_crossing_voice.musicxml"))[1];
        const all: number[] = gaps(measure);
        expect(all.length).to.be.greaterThan(5);
        all.forEach(gap => expect(gap).to.be.greaterThan(0));
        const slur: GraphicalSlur = osmd.GraphicSheet.MusicPages[0].MusicSystems[0].StaffLines[0].GraphicalSlurs[0];
        const beam: any = measure.vfVoices[3].getTickables().find((note: any) => note.beam?.notes.length === 2).beam;
        const beamTop: number = (beam.notes[1].getStemExtents().topY - measure.stave.getYForLine(0)) / 10;
        expect(slur.bezierEndPt.y).to.be.lessThan(beamTop);
        osmd.clear(); div.remove();
    });

    it("goes over an accidental of the voice", async () => {
        const measures: any[] = await render("test_beam_over_crossing_voice_accidental.musicxml");
        measures.flatMap(gaps).forEach(gap => expect(gap).to.be.greaterThan(0));
        const sharp: any = measures[0].vfVoices[3].getTickables().find((note: any) =>
            note.getModifiers().some((modifier: any) => modifier.getCategory() === "accidentals") && note.getYs()[0] <
            measures[0].stave.getYForLine(3));
        const beam: any = measures[0].vfVoices[1].getTickables()[0].beam;
        const x: number = sharp.getAbsoluteX() - 10;
        const beamBottom: number = beam.notes[0].getStemExtents().topY + beam.slope * (x - beam.notes[0].getStemX()) + 5;
        expect(sharp.getYs()[0] - 14 - beamBottom).to.be.greaterThan(0);
        osmd.clear(); div.remove();
    });
});
