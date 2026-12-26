import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalContinuousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalContinuousDynamicExpression";
import { GraphicalSlur } from "../../../src/MusicalScore/Graphical/GraphicalSlur";
import { GraphicalStaffEntry } from "../../../src/MusicalScore/Graphical/GraphicalStaffEntry";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { SystemLinesEnum } from "../../../src/MusicalScore/Graphical/SystemLinesEnum";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Details of printed viola pieces (Joachim, Hebräische Melodien Op.9; Brahms, Sonata Op.120 No.2; Vieuxtemps, Capriccio Op.55):
 * - a barline inside a measure, in every staff, not at the measure's end
 * - a thick and a thin line at a measure's beginning without repeat dots
 * - a slur between the voices from a note both hold, and over a rest
 * - a wedge from another staff's note, and clear of an arpeggio
 * - words below the staff in a system's last measure clear of its barline
 * Same as osmd-dart test/viola_engraving_test.dart.
 */
describe("Engraving of printed viola pieces", () => {
    let div: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    async function render(name: string): Promise<MusicSystem[]> {
        div = TestUtils.getDivElement(document);
        div.style.width = "1400px";
        osmd = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore(name));
        osmd.render();
        return osmd.GraphicSheet.MusicPages[0].MusicSystems;
    }
    afterEach(() => {
        osmd.clear();
        div.remove();
    });

    it("reads and draws barlines inside and at the beginning of measures", async () => {
        const systems: MusicSystem[] = await render("test_barline_begin_heavy_and_inside_measure.musicxml");
        expect(osmd.Sheet.SourceMeasures.map(m => SystemLinesEnum[m.beginningBarStyleEnum]))
            .to.deep.equal(["None", "BoldThin", "None", "None", "None", "None"]);
        expect(osmd.Sheet.SourceMeasures.map(m => m.middleBarlines
            .map(b => `${b.timestamp.RealValue}/${b.staffIndex}/${SystemLinesEnum[b.style]}`).join(" ")))
            .to.deep.equal(["", "", "0.75/0/DoubleThin 0.75/1/DoubleThin", "1/0/DoubleThin 1/1/DoubleThin", "", ""]);

        const insideXs: number[] = [];
        for (const staff of [0, 1]) {
            const measures: VexFlowMeasure[] = systems.flatMap(s => s.StaffLines[staff].Measures) as VexFlowMeasure[];
            // the thin lines of barlines (1 px wide, as high as the staff) strictly inside the measure's notes
            const lines: (measure: VexFlowMeasure) => number[] = measure => {
                const top: number = measure.PositionAndShape.AbsolutePosition.y * 10;
                const left: number = measure.PositionAndShape.AbsolutePosition.x * 10;
                const right: number = left + measure.PositionAndShape.Size.width * 10;
                return Array.from(div.querySelectorAll("rect"))
                    .map(r => ["x", "y", "width", "height"].map(a => Number(r.getAttribute(a))))
                    .filter(([x, y, width, height]) => Math.abs(y - top) < 1.5 && height > 38 && height < 43 && width === 1 &&
                        x > left + 12 && x < right - 12)
                    .map(([x]) => x).sort((a, b) => a - b);
            };
            expect(lines(measures[2]).length, `staff ${staff} m3: a double line`).to.equal(2);
            insideXs.push(lines(measures[2])[0]);
            expect(lines(measures[3]), `staff ${staff} m4: none for the one at the measure's end`).to.deep.equal([]);

            const begin: (i: number) => any = i => (measures[i].getVFStave() as any).modifiers[0];
            expect(begin(1).withoutRepeatDots).to.equal(true);
            expect(begin(4).withoutRepeatDots ?? false).to.equal(false);
            expect(begin(1).getType()).to.equal(begin(4).getType()); // REPEAT_BEGIN
        }
        // also where the staff has no note at that time
        expect(insideXs[1]).to.be.closeTo(insideXs[0], 1);
        // after the rest and before the upbeat
        const m3: VexFlowMeasure = systems[0].StaffLines[0].Measures[2] as VexFlowMeasure;
        const entryX: (i: number) => number = i => m3.staffEntries[i].PositionAndShape.AbsolutePosition.x * 10;
        expect(insideXs[0]).to.be.greaterThan(entryX(2) + m3.staffEntries[2].PositionAndShape.BorderRight * 10 + 1);
        expect(insideXs[0]).to.be.lessThan(entryX(3) - 4);
    });

    it("draws slurs between the voices", async () => {
        const systems: MusicSystem[] = await render("test_slur_between_voices_unison_and_rest.musicxml");
        const slurs: Map<number, GraphicalSlur> = new Map();
        for (const slur of systems.flatMap(s => s.StaffLines[0].GraphicalSlurs)) {
            // (the ones from the first beat)
            if (slur.slur.StartNote.ParentStaffEntry.Timestamp.RealValue === 0) {
                slurs.set(slur.slur.StartNote.SourceMeasure.MeasureNumber, slur);
            }
        }
        // from the E♭2 of both voices straight up to the D♭3, not down along the lower voice's tie first
        const unison: GraphicalSlur = slurs.get(1);
        expect(unison.IsBetweenVoices).to.equal(true);
        let lowest: number = -Infinity;
        for (let i: number = 0; i <= 64; i++) {
            lowest = Math.max(lowest, unison.calculateCurvePointAtIndex(i / 64).y);
        }
        expect(lowest).to.be.lessThan(unison.bezierStartPt.y + 0.5);
        // over the lower voice's rest
        expect(slurs.get(2).IsBetweenVoices).to.equal(true);
    });

    it("starts wedges at the other staff's note and clear of the arpeggio", async () => {
        const systems: MusicSystem[] = await render("test_wedge_start_other_staff_and_arpeggio.musicxml");
        const line: StaffLine = systems[0].StaffLines[0];
        const lefts: number[] = (line.AbstractExpressions.filter(e => e instanceof GraphicalContinuousDynamicExpression) as
            GraphicalContinuousDynamicExpression[]).map(w => Math.min(...w.Lines.map(l => Math.min(l.Start.x, l.End.x))));
        expect(lefts.length).to.equal(2);
        const entry: GraphicalStaffEntry = systems[0].StaffLines[1].Measures[0].staffEntries[1];
        expect(lefts[0]).to.be.closeTo(entry.parentMeasure.PositionAndShape.RelativePosition.x +
            entry.PositionAndShape.RelativePosition.x + entry.ExpressionBorderLeft, 0.05);
        const m2: VexFlowMeasure = line.Measures[1] as VexFlowMeasure;
        const arpeggioX: number = VexFlowMeasure.crossStaffArpeggioXAt(line, m2.parentSourceMeasure,
            m2.staffEntries[1].relInMeasureTimestamp, true, osmd.EngravingRules);
        expect(lefts[1]).to.be.greaterThan(arpeggioX + 0.69);
    });

    it("gives words below the staff the room to their barline too", async () => {
        const systems: MusicSystem[] = await render("test_words_below_system_end.musicxml");
        const [above, below]: number[] = systems.flatMap(s => s.StaffLines[0].Measures)
            .map(m => osmd.GraphicSheet.GetCalculator.lastMeasureWordsWidth([m]));
        expect(below).to.be.greaterThan(above + 0.5);
    });
});
