import { expect } from "vitest";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { PlacementEnum } from "../../../src/MusicalScore/VoiceData/Expressions/AbstractExpression";
import { StemDirectionType } from "../../../src/MusicalScore/VoiceData/VoiceEntry";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Three and four voices of a solo string part on one staff: stems, the beam of an inner voice, a slur over the lower voice's
 * rests and the arc of a grace note to a dotted note, as printed. Same as osmd-dart test/inner_voice_beam_and_rests_test.dart.
 */
describe("Inner voices of a solo string part", () => {
    let osmd: OpenSheetMusicDisplay;
    let container: HTMLElement;

    const render: (fixture: string) => Promise<void> = async (fixture: string) => {
        container = TestUtils.getDivElement(document);
        container.style.width = "800px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore(fixture));
        osmd.render();
    };
    afterEach(() => {
        osmd.clear();
        container.remove();
    });
    const measure: (index: number) => VexFlowMeasure = index => osmd.GraphicSheet.MeasureList[index][0] as VexFlowMeasure;
    const entries: (index: number, voice?: number) => VexFlowVoiceEntry[] = (index, voice) =>
        measure(index).staffEntries.flatMap(entry => entry.graphicalVoiceEntries as VexFlowVoiceEntry[])
            .filter(gve => voice === undefined || gve.parentVoiceEntry.ParentVoice.VoiceId === voice);
    const noteOf: (gve: VexFlowVoiceEntry) => any = gve => gve.vfStaveNote;
    const headX: (note: any) => number = note => note.getAbsoluteX() + note.getXShift();

    for (const fixture of ["test_inner_voice_beam_and_slur_over_rest.musicxml", "test_slur_below_over_rests.musicxml"]) {
        it(`the stems keep the score's directions (${fixture})`, async () => {
            await render(fixture);
            let stems: number = 0;
            for (let index: number = 0; index < 3; index++) {
                for (const gve of entries(index)) {
                    const direction: StemDirectionType = gve.parentVoiceEntry.StemDirectionXml;
                    if (noteOf(gve).isRest() || direction === StemDirectionType.Undefined) {
                        continue;
                    }
                    stems++;
                    expect(noteOf(gve).getStemDirection()).to.equal(direction === StemDirectionType.Up ? 1 : -1);
                }
            }
            expect(stems).to.be.greaterThan(40);
        });
    }

    it("an inner voice's beam doesn't lie on the upper voice's heads", async () => {
        await render("test_inner_voice_beam_and_slur_over_rest.musicxml");
        const upper: any[] = entries(0, 1).map(noteOf);
        // the first beam: three D5 under D5 (its unison) and B5 B5
        const beam: any = noteOf(entries(0, 3)[0]).beam;
        const firstX: number = beam.getNotes()[0].getStemX();
        for (const head of upper.slice(1, 3)) {
            const edge: number = beam.getSlopeY(headX(head), firstX, beam.getBeamYToDraw(), beam.slope);
            expect(edge).to.be.at.least(head.getYs()[0] + 5);
        }
    });

    it("a slur below goes over the lower voice's rests", async () => {
        for (const [fixture, indexes] of [
            ["test_inner_voice_beam_and_slur_over_rest.musicxml", [2]], ["test_slur_below_over_rests.musicxml", [1, 2]],
        ] as [string, number[]][]) {
            await render(fixture);
            for (const index of indexes) {
                const slurs: GraphicalSlur[] = measure(index).ParentStaffLine.GraphicalSlurs.filter(slur =>
                    slur.slur.PlacementXml === PlacementEnum.Below && slur.staffEntries[0].parentMeasure === measure(index));
                let passed: number = 0;
                for (const slur of slurs) {
                    for (const entry of slur.staffEntries) {
                        for (const gve of entry.graphicalVoiceEntries as VexFlowVoiceEntry[]) {
                            const rest: any = noteOf(gve);
                            const x: number = measure(index).PositionAndShape.RelativePosition.x + entry.PositionAndShape.RelativePosition.x;
                            if (!rest.isRest() || x <= slur.bezierStartPt.x || x >= slur.bezierEndPt.x) {
                                continue;
                            }
                            let [low, high] = [0, 1];
                            for (let i: number = 0; i < 40; i++) {
                                const middle: number = (low + high) / 2;
                                if (slur.calculateCurvePointAtIndex(middle).x < x) {
                                    low = middle;
                                } else {
                                    high = middle;
                                }
                            }
                            // (the rest's top is about a space over its line's y)
                            const top: number = (rest.getYs()[0] - rest.getStave().getYForLine(0)) / 10 - 0.7;
                            expect(slur.calculateCurvePointAtIndex(low).y).to.be.lessThan(top);
                            passed++;
                        }
                    }
                }
                expect(passed).to.be.greaterThan(0);
            }
            container.remove();
        }
    });

    it("a quarter under the first note of a beam stands in its column", async () => {
        await render("test_beamed_voice_over_quarter.musicxml");
        const [upper, lower]: any[] = [1, 2].map(voice => noteOf(entries(0, voice)[0]));
        expect(Math.abs(headX(upper) - headX(lower))).to.be.at.most(5);
    });

    it("a note with two flags over a beam stands beside it, not one with one", async () => {
        await render("test_flagged_note_over_beamed_voice.musicxml");
        const [two, one]: number[] = [0, 1].map(index =>
            Math.abs(headX(noteOf(entries(index, 1)[0])) - headX(noteOf(entries(index, 2)[0]))));
        expect(two).to.be.greaterThan(10);
        expect(one).to.be.at.most(5);
    });

    it("the arc of a grace note ends over a dotted main note's head", async () => {
        await render("test_grace_arc_dotted_main_note.musicxml");
        const main: any = noteOf(entries(0, 1).pop());
        const arcs: DOMRect[] = Array.from(container.querySelectorAll<SVGPathElement>("g.vf-stavetie path")).map(path => path.getBBox());
        expect(arcs.length).to.equal(1);
        // (it ran through the stem to the dot)
        expect(arcs[0].x + arcs[0].width).to.be.at.most(main.getStemX() + 0.5);
    });
});
