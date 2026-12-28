import {expect} from "chai";
import {OpenSheetMusicDisplay} from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import {TestUtils} from "../../Util/TestUtils";

/**
 * m1: a cadenza of grace notes only, no main note after them (Vieuxtemps, Elegie Op.30, full score m49): their slurs and the wedge
 * between them are at their grace notes. In osmd-dart they all went to the last one.
 * m2: the fingering over a note with its stem down stays at it when a tr with a fingering follows close by (Hoffmeister, Viola
 * Concerto in D I m214). Same as osmd-dart's stand_alone_grace_run_test.dart.
 */
describe("A run of grace notes without a main note", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "900px";
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_stand_alone_grace_run.musicxml"));
        osmd.render();
    });
    afterAll(() => container.remove());

    it("has its slurs and its wedge at their grace notes", () => {
        const line: any = osmd.GraphicSheet.MeasureList[0][0].ParentStaffLine;
        const slurs: any[] = line.GraphicalSlurs.map((slur: any) => [slur.bezierStartPt.x, slur.bezierEndPt.x]);
        const wedge: any = line.AbstractExpressions.find((expression: any) => expression.lines?.length);
        const wedgeX: number[] = wedge.lines.map((l: any) => [l.start.x, l.end.x]).reduce((a: number[], b: number[]) => a.concat(b), []);
        expect(slurs.length).to.equal(2);
        // E5-G5, then the wedge from A5 to C6, in which B5-C6 is
        expect(slurs[0][1] - slurs[0][0]).to.be.greaterThan(2);
        expect(slurs[1][0] - slurs[0][1]).to.be.greaterThan(2);
        expect(slurs[1][1] - slurs[1][0]).to.be.greaterThan(0.8);
        expect(Math.min(...wedgeX)).to.be.greaterThan(slurs[0][1]);
        expect(Math.min(...wedgeX)).to.be.lessThan(slurs[1][0]);
        expect(Math.max(...wedgeX)).to.be.greaterThan(slurs[1][1] - 0.5);
    });

    it("leaves the fingering before a tr at its note", () => {
        osmd.EngravingRules.VoiceSpacingMultiplierVexflow = 0.4;
        osmd.EngravingRules.VoiceSpacingAddendVexflow = 0;
        let checked: number = 0;
        for (let width: number = 200; width <= 320; width += 4) {
            container.style.width = `${width}px`;
            osmd.render();
            const entries: any[] = osmd.GraphicSheet.MeasureList[1][0].staffEntries;
            const digit: any = entries[3].FingeringEntries[0].PositionAndShape;
            const next: any = entries[4].FingeringEntries[0].PositionAndShape;
            const distance: number = next.AbsolutePosition.x - digit.AbsolutePosition.x;
            // (closer, the tr is over the digit)
            if (distance > 1.65 && distance < 1.72) {
                checked++;
                expect(digit.RelativePosition.y, `width ${width}`).to.be.greaterThan(-1);
            }
        }
        expect(checked).to.be.greaterThan(0);
    });
});
