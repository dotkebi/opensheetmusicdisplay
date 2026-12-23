import { expect } from "vitest";
import { TestUtils } from "../../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalMeasure } from "../../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { VexFlowMeasure } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { SourceStaffEntry } from "../../../../src/MusicalScore/VoiceData/SourceStaffEntry";
import { ClefInstruction, ClefEnum } from "../../../../src/MusicalScore/VoiceData/Instructions/ClefInstruction";
import { Note } from "../../../../src/MusicalScore/VoiceData/Note";
import { PlacementEnum } from "../../../../src/MusicalScore/VoiceData/Expressions/AbstractExpression";

/**
 * Three notations of a bassoon romance (Elgar Op. 62), in a synthetic fixture (staves: bassoon, piano 1 and 2, flute):
 *  - m1, bassoon: a second <attributes> with a G clef after the opening F clef, key and time, before the first (grace) note,
 *    for a cue. The flute has its opening clef twice.
 *  - m2, m3, bassoon: <tied type="let-ring"> of a grace note, and next to the stop of a tie.
 *  - piano: <non-arpeggiate> from staff 1 to staff 2 (m1), in the chords of both staves with the same number (m2) and over two
 *    voices of a staff (m3).
 */
describe("A second opening clef, let-ring ties and non-arpeggiate brackets", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1200px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_opening_clef_change_let_ring_non_arpeggiate.musicxml"));
        osmd.render();
    });
    afterAll(() => {
        osmd.clear();
        container.remove();
    });

    function clefs(staffEntry: SourceStaffEntry): ClefEnum[] {
        return (staffEntry?.Instructions ?? []).filter(i => i instanceof ClefInstruction).map(i => (i as ClefInstruction).ClefType);
    }

    function voiceEntries(measureIndex: number, staff: number): VexFlowVoiceEntry[] {
        const measure: GraphicalMeasure = osmd.GraphicSheet.MeasureList[measureIndex][staff];
        return measure.staffEntries.flatMap(entry => entry.graphicalVoiceEntries) as VexFlowVoiceEntry[];
    }

    /** The brackets drawn in a measure, as [their staff, note head y of their top end, of their bottom end] */
    function brackets(measureIndex: number): any[] {
        return [1, 2].flatMap(staff => voiceEntries(measureIndex, staff).flatMap(entry => (entry.vfStaveNote as any).getModifiers()
            .filter((modifier: any) => modifier.getCategory() === "strokes")
            .map((stroke: any) => [staff, stroke.drawn_top_y + 5, stroke.drawn_bot_y - 5])));
    }

    const noteY: (measureIndex: number, staff: number, entry: number, key: number) => number = (measureIndex, staff, entry, key) =>
        (voiceEntries(measureIndex, staff)[entry].vfStaveNote as any).getYs()[key];

    it("the second clef is an in-staff clef before the first note", () => {
        const measure: any = osmd.Sheet.SourceMeasures[0];
        const entry: (index: number) => SourceStaffEntry = index => measure.VerticalSourceStaffEntryContainers[index].StaffEntries[0];
        expect(clefs(measure.FirstInstructionsStaffEntries[0])).to.deep.equal([ClefEnum.F]);
        expect(clefs(entry(0))).to.deep.equal([ClefEnum.G]);
        expect(clefs(entry(1))).to.deep.equal([ClefEnum.F]);
        expect(clefs(measure.LastInstructionsStaffEntries[0])).to.deep.equal([]);
        const [a3, g5, c3]: any[] = voiceEntries(0, 0).map(voiceEntry => voiceEntry.vfStaveNote);
        expect(a3.getKeyProps()[0].line, "A3 in the G clef").to.equal(-1);
        expect(g5.getKeyProps()[0].line, "G5 in the G clef").to.equal(5.5);
        expect(c3.getKeyProps()[0].line, "C3 in the F clef").to.equal(2.5);
    });

    it("the clef is drawn before the grace note, not over it", () => {
        const [grace, main]: any[] = voiceEntries(0, 0).map(voiceEntry => voiceEntry.vfStaveNote);
        const group: any = main.getModifiers().find((modifier: any) => modifier.getCategory() === "notesubgroup");
        const clef: any = group.subNotes[0];
        expect(clef.getAbsoluteX() + clef.getWidth()).to.be.at.most(grace.getNoteHeadBeginX());
        expect(grace.getNoteHeadEndX()).to.be.at.most(main.getNoteHeadBeginX());
    });

    it("the same opening clef again isn't a clef change", () => {
        const measure: any = osmd.Sheet.SourceMeasures[0];
        expect(clefs(measure.FirstInstructionsStaffEntries[3])).to.deep.equal([ClefEnum.G]);
        expect(clefs(measure.VerticalSourceStaffEntryContainers[0].StaffEntries[3])).to.deep.equal([]);
        expect(clefs(measure.LastInstructionsStaffEntries[3])).to.deep.equal([]);
    });

    it("a note let ring gets a short tie to its right", () => {
        const [grace, whole]: Note[] = [voiceEntries(1, 0)[0].notes[0].sourceNote, voiceEntries(2, 0)[0].notes[0].sourceNote];
        expect(grace.LetRingDirection).to.equal(PlacementEnum.Above);
        expect(grace.NoteTie).to.equal(undefined);
        expect(whole.LetRingDirection).to.equal(PlacementEnum.Below);
        expect(whole.NoteTie.Notes.length, "still tied from m2").to.equal(2);
        for (const [measureIndex, direction] of [[1, -1], [2, 1]]) {
            const ties: any[] = (osmd.GraphicSheet.MeasureList[measureIndex][0] as VexFlowMeasure).vfTies.filter((tie: any) => !tie.last_note);
            expect(ties.length).to.equal(1);
            expect(ties[0].first_note).to.equal(voiceEntries(measureIndex, 0)[0].vfStaveNote);
            expect(ties[0].direction).to.equal(direction);
            const box: DOMRect = ties[0].getAttribute("el").getBBox();
            expect(box.width).to.be.closeTo(osmd.EngravingRules.LetRingTieLength * 10, 0.5);
        }
    });

    it("a bracket spans its end notes, across staves only from one staff's end to the other's", () => {
        expect(brackets(0)).to.deep.equal([[1, noteY(0, 1, 0, 0), noteY(0, 2, 0, 0)]]);
        expect(brackets(1)).to.deep.equal([[1, noteY(1, 1, 0, 2), noteY(1, 1, 0, 0)], [2, noteY(1, 2, 0, 1), noteY(1, 2, 0, 0)]]);
        expect(brackets(2)).to.deep.equal([[1, noteY(2, 1, 0, 0), noteY(2, 1, 1, 0)]]);
    });

    it("no bracketed note is arpeggiated", () => {
        for (let measureIndex: number = 0; measureIndex < 3; measureIndex++) {
            for (const staff of [1, 2]) {
                for (const entry of voiceEntries(measureIndex, staff)) {
                    expect(entry.parentVoiceEntry.Arpeggio).to.equal(undefined);
                }
            }
        }
    });
});
