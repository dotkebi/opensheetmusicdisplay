import { expect } from "vitest";
import Vex from "vexflow";
import VF = Vex.Flow;
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowVoiceEntry } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { VexFlowMeasure } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { OrnamentContainer, OrnamentEnum } from "../../../../src/MusicalScore/VoiceData/OrnamentContainer";
import { PlacementEnum } from "../../../../src/MusicalScore/VoiceData/Expressions/AbstractExpression";
import { StaffLine } from "../../../../src/MusicalScore/Graphical/StaffLine";
import { TestUtils } from "../../../Util/TestUtils";

/**
 * Two ornament signs written on one note in one <ornaments> are drawn as one compound sign, one over the other:
 * C.P.E. Bach's trilled turn, a turn over a short trill (Concerto in A major Wq 172, keyboard II m32, m37, as
 * <turn relative-y="16"/><inverted-mordent relative-y="0"/>). Only one of the two signs was drawn. Same fixture as
 * osmd-dart test/stacked_ornaments_test.dart.
 */
describe("Two ornament signs on one note", () => {
    const widths: number[] = [820, 1024, 1366];
    const osmds: Map<number, OpenSheetMusicDisplay> = new Map();

    beforeAll(async () => {
        for (const width of widths) {
            const div: HTMLElement = TestUtils.getDivElement(document);
            div.style.width = width + "px";
            const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
            await osmd.load(TestUtils.getScore("test_stacked_ornaments.musicxml"));
            osmd.render();
            osmds.set(width, osmd);
        }
    });

    const gve: (osmd: OpenSheetMusicDisplay, measure: number, index: number) => VexFlowVoiceEntry =
        (osmd: OpenSheetMusicDisplay, measure: number, index: number): VexFlowVoiceEntry =>
            osmd.GraphicSheet.MeasureList[measure][0].staffEntries[index].graphicalVoiceEntries[0] as VexFlowVoiceEntry;
    const ornament: (osmd: OpenSheetMusicDisplay, measure: number, index: number) => any =
        (osmd: OpenSheetMusicDisplay, measure: number, index: number): any =>
            (gve(osmd, measure, index).vfStaveNote as any).getModifiers().find((m: any) => m.getCategory() === "ornaments");
    const container: (measure: number, index: number) => OrnamentContainer = (measure: number, index: number): OrnamentContainer =>
        gve(osmds.get(1024), measure, index).parentVoiceEntry.OrnamentContainer;
    /** Between the two signs, in staff spaces (VexFlowPatch ornament.js). */
    const gap: number = (VF.Ornament as any).STACKED_ORNAMENT_GAP;
    /** The staff entry of the note with the compound sign in the fixture's first four measures (0-based). */
    const compound: number[] = [1, 1, 0, 0];

    it("keeps the second sign of the note with where it goes", () => {
        // by relative-y: the short trill (0) is under the turn (16)
        for (const measure of [0, 1]) {
            expect(container(measure, 1).GetOrnament).to.equal(OrnamentEnum.Turn);
            expect(container(measure, 1).Stacked.GetOrnament).to.equal(OrnamentEnum.InvertedMordent);
            expect(container(measure, 1).StackedInside, "the short trill nearer the note").to.equal(true);
        }
        // without positions, in document order: the earlier sign (the short trill) nearer the note
        for (const measure of [2, 3]) {
            expect(container(measure, 0).GetOrnament).to.equal(OrnamentEnum.Turn);
            expect(container(measure, 0).Stacked.GetOrnament).to.equal(OrnamentEnum.InvertedMordent);
            expect(container(measure, 0).StackedInside).to.equal(true);
        }
        expect(container(3, 0).Stacked.placement).to.equal(PlacementEnum.Below);
        // a delayed turn after a trill, and signs on opposite sides of the note
        expect(container(4, 0).GetOrnament).to.equal(OrnamentEnum.Trill);
        expect(container(4, 0).Stacked).to.equal(undefined);
        expect(container(4, 1).Stacked).to.equal(undefined);
    });

    it("draws a turn over a short trill as one compound sign", () => {
        for (const width of widths) {
            const osmd: OpenSheetMusicDisplay = osmds.get(width);
            for (const measure of [0, 1, 2]) {
                const reason: string = `measure ${measure + 1} at ${width}`;
                const orn: any = ornament(osmd, measure, compound[measure]);
                expect(orn.getPosition(), reason).to.equal(VF.Modifier.Position.ABOVE);
                // VexFlow's "mordent" is the short trill (MusicXML inverted-mordent)
                expect(orn.type, reason).to.equal("mordent");
                expect(orn.stackedType, reason).to.equal("turn");
                const space: number = orn.getNote().getStave().getSpacingBetweenLines();
                const turnHeight: number = orn.stackedGlyph.getMetrics().height;
                expect(turnHeight, reason).to.be.greaterThan(0.5 * space);
                // the turn sits over the short trill, the gap between them: the ink goes up to the turn's top
                const ink: any = orn.layoutInk;
                expect(ink.glyphTop - ink.top, reason).to.be.closeTo(gap * space + turnHeight, 0.01);
                expect(ink.bottom - ink.glyphTop, reason).to.be.closeTo(orn.glyph.getMetrics().height, 0.01);
                // and as wide as the wider sign, both centred on the note's ornament
                const widest: number = Math.max(orn.glyph.getMetrics().width, orn.stackedGlyph.getMetrics().width);
                expect(ink.right - ink.left, reason).to.be.closeTo(widest, 0.01);
                // above the staff, clear of it
                expect(ink.bottom, reason).to.be.lessThan(0.01);
            }
        }
    });

    it("draws both signs", () => {
        // a sign of two glyphs is a group of two paths (one glyph alone: one path with the class)
        const svg: SVGElement = (osmds.get(1024) as any).container.querySelector("svg");
        const groups: Element[] = Array.from(svg.querySelectorAll("g.vf-ornament"));
        expect(groups.map((group: Element) => group.querySelectorAll("path").length)).to.deep.equal([2, 2, 2, 2]);
        // (the trill and the turn of measure 5)
        expect(svg.querySelectorAll("path.vf-ornament").length).to.equal(2);
    });

    it("raises the sky line over the upper sign", () => {
        const osmd: OpenSheetMusicDisplay = osmds.get(1024);
        const orn: any = ornament(osmd, 0, 1);
        const measure: VexFlowMeasure = osmd.GraphicSheet.MeasureList[0][0] as VexFlowMeasure;
        const staffLine: StaffLine = measure.ParentStaffLine;
        const ink: any = orn.layoutInk;
        const centre: number = (ink.left + ink.right) / 2 / 10 + measure.PositionAndShape.RelativePosition.x;
        const sky: number = staffLine.SkyBottomLineCalculator.getSkyLineMinInRange(centre - 0.1, centre + 0.1);
        // (the sky line is sampled from the drawn pixels: within a pixel of the ink; the short trill alone ends a staff
        //   space lower)
        expect(sky).to.be.closeTo(ink.top / 10, 0.1);
        expect(sky).to.be.lessThan(ink.glyphTop / 10 - 0.5);
    });

    it("stacks two signs below the note downwards", () => {
        const orn: any = ornament(osmds.get(1024), 3, 0);
        expect(orn.getPosition()).to.equal(VF.Modifier.Position.BELOW);
        expect(orn.type).to.equal("mordent");
        expect(orn.stackedType).to.equal("turn");
        const stave: any = orn.getNote().getStave();
        const space: number = stave.getSpacingBetweenLines();
        const ink: any = orn.layoutInk;
        // the short trill, the gap, the turn under it
        expect(ink.bottom - ink.top).to.be.closeTo(orn.glyph.getMetrics().height +
            gap * space + orn.stackedGlyph.getMetrics().height, 0.01);
        expect(ink.glyphTop, "the short trill nearer the note").to.be.closeTo(ink.top, 0.01);
        expect(ink.top, "below the staff").to.be.greaterThan(4 * space - 0.01);
    });

    it("does not stack a delayed turn or signs on opposite sides", () => {
        const osmd: OpenSheetMusicDisplay = osmds.get(1024);
        expect(ornament(osmd, 4, 0).type).to.equal("tr");
        expect(ornament(osmd, 4, 0).stackedGlyph).to.equal(null);
        expect(ornament(osmd, 4, 1).type).to.equal("turn");
        expect(ornament(osmd, 4, 1).stackedGlyph).to.equal(null);
    });
});
