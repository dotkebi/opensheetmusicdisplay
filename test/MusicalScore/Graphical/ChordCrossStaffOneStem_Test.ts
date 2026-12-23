import { expect } from "vitest";
import Vex from "vexflow";
import VF = Vex.Flow;
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { BoundingBox } from "../../../src/MusicalScore/Graphical/BoundingBox";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { GraphicalInstantaneousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalInstantaneousDynamicExpression";
import { ClearanceBox, CrossStaffExpressionClearance } from "../../../src/MusicalScore/Graphical/VexFlow/CrossStaffExpressionClearance";
import { VexFlowGraphicalNote } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowGraphicalNote";
import { VexFlowMusicSheetDrawer } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMusicSheetDrawer";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/**
 * A chord on both staves of a piano part has one stem through its notes, and one flag or beam at the stem's end (Donizetti,
 * Il Barcaiolo piano m3-75). Each staff drew its part as a chord of its own, with a stem, a flag and a beam, which read as two
 * hands; where the chord started on the lower staff (m38) its upper part was left out of the beam and got a flag
 * (test_chord_cross_staff_one_stem.musicxml). Same as osmd-dart's test/chord_cross_staff_one_stem_test.dart.
 */
describe("Chord on two staves with one stem", () => {
    for (const width of [600, 1024, 1366]) {
        describe(`width ${width}`, () => {
            let osmd: OpenSheetMusicDisplay;

            async function render(times: number = 1): Promise<void> {
                const container: HTMLElement = TestUtils.getDivElement(document);
                container.style.width = `${width}px`;
                osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
                await osmd.load(TestUtils.getScore("test_chord_cross_staff_one_stem.musicxml"));
                for (let i: number = 0; i < times; i++) {
                    osmd.render();
                }
            }

            /** The voice entry of voice 1 on the staff of the measure at the beat (quarters). */
            function entry(m: number, staff: number, beat: number): VexFlowVoiceEntry {
                return osmd.GraphicSheet.MeasureList[m - 1][staff].staffEntries
                    .find(e => Math.abs(e.relInMeasureTimestamp.RealValue * 4 - beat) < 1e-6).graphicalVoiceEntries
                    .find(e => e.parentVoiceEntry.ParentVoice.VoiceId === 1) as VexFlowVoiceEntry;
            }

            function note(voiceEntry: VexFlowVoiceEntry): any {
                return voiceEntry.vfStaveNote;
            }

            /** The y (VexFlow pixels) of the voice entry's note on the page, in units. */
            function pageY(voiceEntry: VexFlowVoiceEntry, y: number): number {
                return voiceEntry.parentStaffEntry.parentMeasure.ParentStaffLine.PositionAndShape.AbsolutePosition.y +
                    VexFlowMusicSheetDrawer.staffLineNoteFrame(voiceEntry.notes[0] as VexFlowGraphicalNote).y(y);
            }

            /** The stem of the chord: from the part on the tail staff to the noteheads of the part on the tip staff, where it ends. */
            function expectOneStem(m: number, beat: number, tip: number, tail: number, beamed: boolean): void {
                const where: string = `m${m} beat ${beat}`;
                const tipNote: any = note(entry(m, tip, beat));
                const tailNote: any = note(entry(m, tail, beat));
                const direction: number = tip < tail ? VF.Stem.UP : VF.Stem.DOWN;
                expect(tipNote.getStemDirection(), where).to.equal(direction);
                expect(tailNote.getStemDirection(), where).to.equal(direction);
                expect(!!tipNote.beam, where).to.equal(beamed);
                expect(!!tailNote.beam, where).to.equal(false);
                expect(tipNote.renderFlag, where).to.equal(true);
                expect(tailNote.renderFlag, where).to.equal(false);
                // in one line, from the tail part up (or down) to the farthest notehead of the tip part, as drawn
                expect(tailNote.getStemX(), where).to.be.closeTo(tipNote.getStemX(), 0.5);
                const farthest: number = direction === VF.Stem.UP ? Math.max(...tipNote.getYs()) : Math.min(...tipNote.getYs());
                expect(pageY(entry(m, tail, beat), tailNote.getStemExtents().topY), where)
                    .to.be.closeTo(pageY(entry(m, tip, beat), farthest), 0.05);
            }

            function expectStems(): void {
                // stems up: the flag or beam on the upper staff, one beam for both chords
                expectOneStem(1, 0, 0, 1, true);
                expectOneStem(1, 0.5, 0, 1, true);
                expectOneStem(1, 1, 0, 1, false);
                expectOneStem(1, 2, 0, 1, false);
                expect(note(entry(1, 0, 0)).beam).to.equal(note(entry(1, 0, 0.5)).beam);
                // stems down: the beam on the lower staff
                expectOneStem(2, 0, 1, 0, true);
                expectOneStem(2, 0.5, 1, 0, true);
                expectOneStem(2, 1, 1, 0, false);
            }

            it("draws one stem with the flag or beam at its end", async () => {
                await render();
                expectStems();
            });

            it("draws the same when rendered again", async () => {
                await render(2);
                expectStems();
            });

            it("keeps the stems where there is no chord, two stem directions or whole notes", async () => {
                await render();
                for (const [m, beat] of [[3, 0], [3, 2], [4, 0]]) {
                    for (const staff of [0, 1]) {
                        const voiceEntry: VexFlowVoiceEntry = entry(m, staff, beat);
                        expect(note(voiceEntry).renderFlag, `m${m} ${beat} ${staff}`).to.equal(true);
                        expect(VexFlowMusicSheetDrawer.crossStaffChordStem(voiceEntry, osmd.EngravingRules), `m${m} ${beat} ${staff}`)
                            .to.equal(undefined);
                    }
                }
                // a second entry of the voice after a <backup> is no part of a chord
                expect(entry(3, 1, 0).parentVoiceEntry.ChordPartOf).to.equal(undefined);
                expect(entry(3, 0, 0).parentVoiceEntry.ChordParts.length).to.equal(0);
                expect(note(entry(3, 0, 2)).getStemDirection()).to.equal(VF.Stem.UP);
                expect(note(entry(3, 1, 2)).getStemDirection()).to.equal(VF.Stem.DOWN);
            });

            for (const times of [1, 2]) {
                it(`draws marks on the stem's side at the stem's end, once (render ${times})`, async () => {
                    await render(times);
                    const marks: (staff: number, beat: number) => any[] = (staff, beat) => note(entry(5, staff, beat)).modifiers
                        .filter((m: any) => m instanceof VF.Articulation || m instanceof VF.Tremolo);
                    // staccato on the lower note, accent on both, tremolo on both
                    for (const beat of [0, 1, 2]) {
                        expect(marks(0, beat).length, `beat ${beat}`).to.equal(1);
                        expect(marks(1, beat).length, `beat ${beat}`).to.equal(0);
                    }
                    expect(marks(0, 0)[0].getPosition()).to.equal(VF.Modifier.Position.ABOVE);
                    // stem down: staccato on the upper note
                    expect(marks(0, 3).length).to.equal(0);
                    expect(marks(1, 3).length).to.equal(1);
                    expect(marks(1, 3)[0].getPosition()).to.equal(VF.Modifier.Position.BELOW);
                });
            }

            it("puts a dynamic between the staves before the stem", async () => {
                await render();
                for (const m of [1, 2]) {
                    const measure: GraphicalMeasure = osmd.GraphicSheet.MeasureList[m - 1][0];
                    const dynamic: GraphicalInstantaneousDynamicExpression = measure.ParentStaffLine.AbstractExpressions.find(e =>
                        e instanceof GraphicalInstantaneousDynamicExpression &&
                        (e.SourceExpression as any).ParentMultiExpression.SourceMeasureParent === measure.parentSourceMeasure
                    ) as GraphicalInstantaneousDynamicExpression;
                    const label: any = dynamic.Label;
                    const box: BoundingBox = label.PositionAndShape;
                    const dx: number = osmd.Drawer.CrossStaffExpressionShifts.get(label) ?? 0;
                    const glyphs: ClearanceBox = CrossStaffExpressionClearance.dynamicBox(
                        new ClearanceBox(box.AbsolutePosition.x + box.BorderLeft + dx, 0, box.AbsolutePosition.x + box.BorderRight + dx, 1),
                        label.Label.text);
                    const stemX: number = note(entry(m, m === 1 ? 1 : 0, 0)).getStemX() / 10;
                    expect(glyphs.right, `m${m}`).to.be.at.most(
                        stemX - VexFlowMusicSheetDrawer.CrossStaffTremoloStemReach - CrossStaffExpressionClearance.Clearance + 1e-6);
                }
            });
        });
    }
});
