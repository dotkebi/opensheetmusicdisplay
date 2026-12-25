import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Notes and beams of several voices in one column, a grace note's beam and a tuplet's bracket: they are drawn clear of each
 * other. Each fixture is one or two measures of a published work. Same as osmd-dart's two_voices_one_column_beams_test.dart.
 */
describe("Notes and beams of several voices in one column", () => {
    let osmd: OpenSheetMusicDisplay;
    let container: HTMLElement;

    const render: (fixture: string) => Promise<void> = async (fixture: string) => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1024px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore(fixture));
        osmd.render();
    };
    afterEach(() => {
        osmd.clear();
        container.remove();
    });
    const measure: (index: number, staff?: number) => any = (index: number, staff: number = 0): GraphicalMeasure =>
        osmd.GraphicSheet.MeasureList[index][staff];
    const notes: (m: any, voice: number) => any[] = (m: any, voice: number) =>
        m.vfVoices[voice].getTickables().filter((t: any) => t.note_heads && !t.isRest());
    /** the y of the note's stem's end, in pixels below the staff's top line */
    const tip: (m: any, note: any) => number = (m: any, note: any) => note.getStemExtents().topY - m.stave.getYForLine(0);

    it("a quarter among a half note chord's keys is right of the chord (Joachim, Hebrew Melodies III m140)", async () => {
        await render("test_open_and_filled_heads.musicxml");
        const [half] = notes(measure(0), 1);
        const [quarter] = notes(measure(0), 2);
        expect(quarter.getNoteHeadBeginX() - half.getNoteHeadBeginX()).to.be.greaterThan(10);
    });

    it("a beam that would lie on a chord's lower head is right of the chord (Brahms, Op. 120 No. 2 III m8)", async () => {
        await render("test_beam_on_shared_chord.musicxml");
        const octave: any = notes(measure(0), 1).find(n => n.keys.length === 2);
        const beamed: any = notes(measure(0), 2).find(n => n.getDuration() === "16");
        expect(beamed.getNoteHeadBeginX() - octave.getNoteHeadBeginX()).to.be.greaterThan(10);
    });

    it("a middle voice's beam is right of the lower voice's head (Bruch, Op. 85 m14)", async () => {
        await render("test_three_voices_beam_on_lower.musicxml");
        const upper: any = notes(measure(0), 1).pop();
        const middle: any = notes(measure(0), 2)[0];
        const lower: any = notes(measure(0), 3)[0];
        expect(middle.getNoteHeadBeginX() - lower.getNoteHeadBeginX()).to.be.greaterThan(10);
        expect(middle.getNoteHeadBeginX() - upper.getNoteHeadBeginX()).to.be.greaterThan(10);
    });

    it("a beam between stems up and down is clear of a clef within the staff (Joachim, Hebrew Melodies III m129)", async () => {
        await render("test_beam_both_stems_clef.musicxml");
        const m: any = measure(0);
        const beamed: any[] = notes(m, 1).filter(n => n.beam);
        // (the clef reaches to the staff's middle line and lower)
        expect(tip(m, beamed[0])).to.be.greaterThan(15);
    });

    it("a grace note's beam is inside the beam over it, not on it (Vieuxtemps, Capriccio m9, m10)", async () => {
        await render("test_grace_beam_in_beam.musicxml");
        for (const index of [0, 1]) {
            const m: any = measure(index);
            let found: number = 0;
            for (const note of notes(m, 1)) {
                for (const group of note.modifiers.filter((mod: any) => mod.grace_notes)) {
                    for (const grace of group.grace_notes) {
                        // (inside the notes' two beams)
                        expect(tip(m, grace)).to.be.greaterThan(tip(m, note) + 8);
                        found++;
                    }
                }
            }
            expect(found, `grace notes in measure ${index + 1}`).to.equal(2);
        }
    });

    it("a tuplet's bracket starts right of another voice's note at its start (Bruch, Op. 85 m73)", async () => {
        await render("test_tuplet_bracket_inset.musicxml");
        const insets: number[] = measure(0).TupletNumberInk.filter((ink: any) => ink.bracketed)
            .map((ink: any) => ink.tuplet.bracketStartInset ?? 0);
        expect(insets.length).to.equal(1);
        expect(insets[0]).to.be.greaterThan(10);
    });
});
