import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";
import { GraphicalInstantaneousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalInstantaneousDynamicExpression";
import { Note } from "../../../src/MusicalScore/VoiceData/Note";

/**
 * Slurs at chords on two staves, a slur going over to the other staff at the end of a system, and the ends of a dashed line and
 * a dynamic at a barline (Bruch, Kol Nidrei; Beethoven, Cello Sonata Op. 69; Rachmaninoff, Cello Sonata Op. 19):
 * test_cross_staff_slur_notes_and_line_ends.musicxml.
 * Same as osmd-dart's test/cross_staff_slur_notes_and_line_ends_test.dart.
 */
describe("Slurs at chords on two staves, ends of lines at barlines", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1024px";
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        osmd.setOptions({ newSystemFromXML: true });
        await osmd.load(TestUtils.getScore("test_cross_staff_slur_notes_and_line_ends.musicxml"));
        osmd.render();
    });
    afterAll(() => {
        osmd.clear();
        container.remove();
    });
    const systems: () => MusicSystem[] = () => osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems);
    const barlineX: (measure: GraphicalMeasure) => number = measure =>
        measure.PositionAndShape.RelativePosition.x + measure.PositionAndShape.BorderRight;

    it("a slur above, written at the lower staff's notes, is over the upper staff's; playback has it where it is written", () => {
        const slurs: GraphicalSlur[] = systems()[0].StaffLines[0].GraphicalSlurs;
        expect(slurs.length).to.equal(1);
        const slur: GraphicalSlur = slurs[0];
        expect(slur.slur.StartNote.ParentStaff.idInMusicSheet).to.equal(0);
        expect(slur.slur.EndNote.ParentStaff.idInMusicSheet).to.equal(0);
        expect(slur.bezierStartPt.y).to.be.lessThan(1);
        const written: Note = slur.slur.WrittenStartNote;
        expect(written.ParentStaff.idInMusicSheet).to.equal(1);
        expect(slur.slur.WrittenEndNote.ParentStaff.idInMusicSheet).to.equal(1);
        expect(written.WrittenSlurs).to.deep.equal([slur.slur]);
        expect(written.NoteSlurs.length).to.equal(0);
        expect(slur.slur.StartNote.WrittenSlurs.length).to.equal(0);
        osmd.render(); // once more: nothing changes
        expect(slur.slur.WrittenStartNote).to.equal(written);
        expect(written.WrittenSlurs.length).to.equal(1);
    });

    it("a dashed line to the end of a measure ends before the barline", () => {
        const line: any = systems()[0].StaffLines[0];
        const end: number = Math.max(...line.ExpressionDashes.map((dash: any) => dash.End.x));
        expect(end).to.be.at.most(barlineX(osmd.GraphicSheet.MeasureList[1][0]) + 1e-6);
    });

    it("a dynamic near the end of a whole note is before the barline and the clef change", () => {
        const measure: GraphicalMeasure = osmd.GraphicSheet.MeasureList[3][0];
        const p: GraphicalInstantaneousDynamicExpression = systems()[0].StaffLines[0].AbstractExpressions
            .find(e => e instanceof GraphicalInstantaneousDynamicExpression) as GraphicalInstantaneousDynamicExpression;
        const x: number = p.PositionAndShape.RelativePosition.x;
        expect(x).to.be.lessThan(barlineX(measure) - osmd.EngravingRules.WedgeHorizontalMargin);
    });

    it("a slur going over to the other staff before the end of its system is one curve to that end", () => {
        const first: GraphicalSlur[] = systems()[1].StaffLines.flatMap(line => line.GraphicalSlurs);
        expect(first.length).to.equal(1);
        expect(first[0].toSystemEnd).to.equal(true);
        expect(systems()[2].StaffLines.flatMap(line => line.GraphicalSlurs).length).to.equal(1);
    });
});
