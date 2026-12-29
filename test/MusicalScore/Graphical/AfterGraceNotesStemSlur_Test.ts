import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { VoiceEntry, StemDirectionType } from "../../../src/MusicalScore/VoiceData/VoiceEntry";
import { GraphicalContinuousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalContinuousDynamicExpression";
import { GraphicalStaffEntry } from "../../../src/MusicalScore/Graphical/GraphicalStaffEntry";
import { GraphicalVoiceEntry } from "../../../src/MusicalScore/Graphical/GraphicalVoiceEntry";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { PlacementEnum } from "../../../src/MusicalScore/VoiceData/Expressions/AbstractExpression";

/**
 * Notes with grace notes before or after them (a trill's termination) and no stem in the file, as in Quantz, Flute Concerto
 * QV 5:174. Same as osmd-dart's after_grace_notes_stem_slur_test. test_after_grace_notes_stem_slur.musicxml, by measure:
 * 1 E5 slurred below to the grace notes after it and a wedge stopped before them (in 5 after them), 2 a slur above from F5 to such an E5 with a trill, 3 a grace note before B5,
 * 4 grace notes after D5 over a second voice, 5 like 1, 6 like 1 without a placement of the slur,
 * 7 a slur between the grace notes after E5 only and one above from F5 over the system break to 8, E5 with a trill and grace
 * notes after it.
 */
describe("Grace notes after a note: its stem and the slur to them", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(async () => {
        container = document.createElement("div");
        container.style.width = "1300px";
        document.body.appendChild(container);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_after_grace_notes_stem_slur.musicxml"));
        osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
        osmd.render();
    });
    afterEach(() => {
        container.remove();
    });

    function entries(measureNumber: number): VoiceEntry[] {
        return osmd.GraphicSheet.MeasureList[measureNumber - 1][0].staffEntries.flatMap(staffEntry =>
            staffEntry.graphicalVoiceEntries.map(gve => gve.parentVoiceEntry));
    }

    function slurs(measureNumber: number, toGrace: boolean): GraphicalSlur[] {
        return osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems).flatMap(system => system.StaffLines)
            .flatMap(staffLine => staffLine.GraphicalSlurs).filter((gSlur: GraphicalSlur) =>
                gSlur.slur.StartNote.SourceMeasure.MeasureNumber === measureNumber &&
                gSlur.slur.EndNote.ParentVoiceEntry.IsGrace === toGrace);
    }

    it("puts the stem of a note alone in its voice by its pitch, the grace notes' stems up", () => {
        for (const measureNumber of [1, 2, 3, 5, 6]) {
            const withGrace: VoiceEntry[] = entries(measureNumber).filter(entry => !entry.IsGrace &&
                entry.ParentSourceStaffEntry.VoiceEntries.some(other => other.IsGrace));
            expect(withGrace.length, `m${measureNumber}`).to.equal(1);
            expect(withGrace[0].StemDirection, `m${measureNumber}`).to.equal(StemDirectionType.Down);
        }
        for (const measureNumber of [1, 2, 3, 4, 5, 6]) {
            for (const grace of entries(measureNumber).filter(entry => entry.IsGrace)) {
                expect(grace.StemDirection, `m${measureNumber} grace`).to.equal(StemDirectionType.Up);
            }
        }
    });

    it("keeps the stems of two voices apart", () => {
        const main: VoiceEntry[] = entries(4).filter(entry => !entry.IsGrace);
        expect(main.length).to.equal(4);
        for (const entry of main) {
            expect(entry.StemDirection).to.equal(entry.ParentVoice.VoiceId === 1 ? StemDirectionType.Up : StemDirectionType.Down);
        }
    });

    it("draws the slur to the grace notes below, from the notehead and not from the end of the stem", () => {
        for (const measureNumber of [1, 2, 5, 6]) {
            const toGrace: GraphicalSlur[] = slurs(measureNumber, true);
            expect(toGrace.length, `m${measureNumber}`).to.equal(1);
            expect(toGrace[0].placement, `m${measureNumber}`).to.equal(PlacementEnum.Below);
            // E5's head is centred half a space below the top line, its stem ends 3.5 spaces further down
            expect(toGrace[0].bezierStartPt.y, `m${measureNumber}`).to.be.greaterThan(0.9);
            expect(toGrace[0].bezierStartPt.y, `m${measureNumber}`).to.be.lessThan(2);
        }
    });

    it("keeps the slur to a trilled note low: the trill stays outside it", () => {
        const [slur]: GraphicalSlur[] = slurs(2, false);
        expect(slur.placement).to.equal(PlacementEnum.Above);
        const highest: number = Math.min(...Array.from({ length: 21 }, (_, i) => slur.calculateCurvePointAtIndex(i / 20).y));
        expect(slur.bezierStartPt.y - highest).to.be.lessThan(0.8);
        expect(slur.bezierEndPt.y).to.be.greaterThan(-1); // at the notehead
    });

    it("draws a slur between the grace notes after a note below them", () => {
        const between: GraphicalSlur[] = slurs(7, true);
        expect(between.length).to.equal(1);
        expect(between[0].placement).to.equal(PlacementEnum.Below);
    });

    it("keeps the end of a slur from the system before low, at a first note with a trill and grace notes after it", () => {
        const pieces: GraphicalSlur[] = slurs(7, false);
        expect(pieces.length).to.equal(2);
        expect(pieces[1].bezierEndPt.y - pieces[1].bezierStartPt.y).to.be.lessThan(1.5);
    });

    it("ends a wedge whose stop is written before the grace notes there, one after them at the barline", () => {
        // [the wedge's end, the first grace note's head, the barline], relative to the staff line
        const ends: (measureNumber: number) => [number, number, number] = measureNumber => {
            const measure: GraphicalMeasure = osmd.GraphicSheet.MeasureList[measureNumber - 1][0];
            const wedge: GraphicalContinuousDynamicExpression = measure.ParentStaffLine.AbstractExpressions.find(expression =>
                expression instanceof GraphicalContinuousDynamicExpression &&
                expression.ContinuousDynamic.StartMultiExpression.SourceMeasureParent.MeasureNumber === measureNumber
            ) as GraphicalContinuousDynamicExpression;
            const entry: GraphicalStaffEntry = measure.staffEntries[measure.staffEntries.length - 1];
            const grace: GraphicalVoiceEntry = entry.graphicalVoiceEntries.find(gve => gve.parentVoiceEntry.IsGrace);
            const x: number = measure.PositionAndShape.RelativePosition.x;
            return [Math.max(...wedge.Lines.flatMap(line => [line.Start.x, line.End.x])),
                x + entry.PositionAndShape.RelativePosition.x + grace.PositionAndShape.RelativePosition.x - 0.5,
                x + measure.PositionAndShape.BorderRight];
        };
        const [before, grace]: [number, number, number] = ends(1);
        expect(before).to.be.lessThan(grace);
        expect(before).to.be.greaterThan(grace - 1.5);
        const [after, , barline]: [number, number, number] = ends(5);
        expect(after).to.be.greaterThan(barline - 1.5);
    });
});
