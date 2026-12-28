import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { VexFlowVibratoBracket } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVibratoBracket";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Hoffmeister, Viola Concerto in D I m84, m149, m214: a trill's wavy line has its room after the last note of a measure, before
 * a Nachschlag, and after a note moved aside from another voice's. Same as osmd-dart test/trill_line_room_last_note_test.dart.
 */
describe("Room for a trill's wavy line", () => {
    for (const width of [820, 1024, 1366]) {
        it(`is there for each trill at ${width}`, async () => {
            const div: HTMLElement = TestUtils.getDivElement(document);
            div.style.width = `${width}px`;
            const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
            await osmd.load(TestUtils.getScore("test_trill_line_room_last_note.musicxml"));
            osmd.render();
            const lines: VexFlowVibratoBracket[] = osmd.GraphicSheet.MusicPages[0].MusicSystems.flatMap(system =>
                (system.StaffLines as StaffLine[]).flatMap(staffLine => staffLine.WavyLines as VexFlowVibratoBracket[]));
            expect(lines.length).to.equal(18);
            for (const line of lines) {
                const span: { start_x: number, stop_x: number } = (line.getVibratoBracket() as any).getSpan();
                expect(span.stop_x - span.start_x, `m${line.startVfVoiceEntry.parentStaffEntry.parentMeasure.MeasureNumber}`)
                    .to.be.greaterThan(14); // almost two waves
            }
        });
    }
});
