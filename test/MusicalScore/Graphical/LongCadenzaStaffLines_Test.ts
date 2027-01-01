import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { VexFlowMeasure } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";

/**
 * A cadenza wider than the page is one measure, so one system: its staff lines reach beyond its last note, also where the
 * system ends with the next measure's time signature (Paganini, Caprice 5 m1 and m59; Chopin, Introduction et Polonaise
 * brillante Op.3, m38). Same as osmd-dart's long_cadenza_staff_lines_test.dart.
 */
describe("Staff lines of a cadenza wider than the page", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeAll(async () => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1000px";
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore("test_long_cadenza_staff_lines.musicxml"));
        osmd.render();
    });
    afterAll(() => {
        osmd.clear();
        container.remove();
    });

    for (const [index, name] of [[1, "before a new time signature"], [3, "at the end"]] as [number, string][]) {
        it(name, () => {
            const measure: VexFlowMeasure = osmd.GraphicSheet.MeasureList[index][0] as VexFlowMeasure;
            const staffLine: StaffLine = measure.ParentStaffLine;
            const system: MusicSystem = staffLine.ParentMusicSystem;
            expect(system.HasSingleMeasure).to.equal(true);
            expect(staffLine.Measures.length).to.equal(index === 1 ? 2 : 1);
            const last: VexFlowVoiceEntry = measure.staffEntries[99].graphicalVoiceEntries[0] as VexFlowVoiceEntry;
            const lastNoteX: number = last.vfStaveNote.getAbsoluteX() / 10;
            const barlineX: number = measure.PositionAndShape.AbsolutePosition.x + measure.PositionAndShape.Size.width;
            expect(barlineX).to.be.greaterThan(lastNoteX + 1);
            const staffEndX: number = staffLine.PositionAndShape.AbsolutePosition.x + staffLine.StaffLines[0].End.x;
            expect(staffEndX).to.be.at.least(barlineX - 0.01);
            // the page is as wide as the system
            expect(Number(container.querySelector("svg").getAttribute("width"))).to.be.at.least(staffEndX * 10);
        });
    }

    it("widens the page where the system ends beyond it, also if the staff lines are narrower than the page", () => {
        const end: () => number = () => {
            const line: StaffLine = (osmd.GraphicSheet.MeasureList[3][0] as VexFlowMeasure).ParentStaffLine;
            return (line.PositionAndShape.AbsolutePosition.x + line.PositionAndShape.Size.width) * 10;
        };
        container.style.width = `${Math.floor(end()) - 3}px`;
        osmd.render();
        const staffLine: StaffLine = (osmd.GraphicSheet.MeasureList[3][0] as VexFlowMeasure).ParentStaffLine;
        expect(staffLine.PositionAndShape.Size.width * 10).to.be.lessThan(container.offsetWidth);
        expect(end()).to.be.greaterThan(container.offsetWidth);
        expect(Number(container.querySelector("svg").getAttribute("width"))).to.be.at.least(end());
    });
});
