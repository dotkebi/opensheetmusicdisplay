import {GraphicalMusicSheet} from "../../../../src/MusicalScore/Graphical/GraphicalMusicSheet";
import {IXmlElement} from "../../../../src/Common/FileIO/Xml";
import {MusicSheet} from "../../../../src/MusicalScore/MusicSheet";
import {MusicSheetReader} from "../../../../src/MusicalScore/ScoreIO/MusicSheetReader";
import {VexFlowMusicSheetCalculator} from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowMusicSheetCalculator";
import {TestUtils} from "../../../Util/TestUtils";
import {VexFlowMeasure} from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import {VexFlowVoiceEntry} from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import {GraphicalStaffEntry} from "../../../../src/MusicalScore/Graphical/GraphicalStaffEntry";
import {expect} from "vitest";

/** Two voices whose keys interleave, e.g. a stem-up G3+E4 around a stem-down D4: neither note is above the other. */
describe("VexFlow Measure - two voices with interleaved keys a second apart", () => {
   const path: string = "test_two_voice_interleaved_second.musicxml";

   function renderMeasures(): VexFlowMeasure[] {
      const partwise: Element = TestUtils.getPartWiseElement(TestUtils.getScore(path));
      const reader: MusicSheetReader = new MusicSheetReader();
      const calc: VexFlowMusicSheetCalculator = new VexFlowMusicSheetCalculator(reader.rules);
      const sheet: MusicSheet = reader.createMusicSheet(new IXmlElement(partwise), path);
      const gms: GraphicalMusicSheet = new GraphicalMusicSheet(sheet, calc);
      calc.calculate();
      return gms.MeasureList.map((staves) => staves[0] as VexFlowMeasure);
   }

   function vfNote(measure: VexFlowMeasure, timestamp: number, voiceId: number): any {
      const staffEntry: GraphicalStaffEntry = measure.staffEntries.find(
         (se) => Math.abs(se.sourceStaffEntry.Timestamp.RealValue - timestamp) < 1e-6);
      const gve: VexFlowVoiceEntry = staffEntry.graphicalVoiceEntries.find(
         (g) => g.parentVoiceEntry.ParentVoice.VoiceId === voiceId) as VexFlowVoiceEntry;
      return gve.vfStaveNote;
   }

   it("moves the stem-up chord right of the stem-down note, clear of its head", () => {
      // Measure 1: G3+E4 (up) around D4 (down), then E4+G4+C5 (up) around F4 (down), whose lowest keys are a second apart.
      const measure: VexFlowMeasure = renderMeasures()[0];
      for (const timestamp of [0, 0.25]) {
         const up: any = vfNote(measure, timestamp, 1);
         const down: any = vfNote(measure, timestamp, 2);
         expect(down.getXShift(), `stem-down note at ${timestamp}`).to.equal(0);
         expect(up.getXShift(), `stem-up chord at ${timestamp}`).to.be.at.least(down.getGlyphWidth());
      }
   });

   it("leaves chords in one column that interleave without a second, or share a key", () => {
      // Measure 1: E4+C5 around G4, then C4+E4 over A3+C4.
      const measure: VexFlowMeasure = renderMeasures()[0];
      for (const timestamp of [0.5, 0.75]) {
         for (const voice of [1, 2]) {
            expect(vfNote(measure, timestamp, voice).getXShift(), `voice ${voice} at ${timestamp}`).to.equal(0);
         }
      }
   });

   it("leaves room for the dots of the stem-down chord between the two columns", () => {
      // Measure 2: G#4+E5+G#5 (up) over a dotted A3+D4+A4 (down).
      const measure: VexFlowMeasure = renderMeasures()[1];
      const up: any = vfNote(measure, 0, 1);
      const down: any = vfNote(measure, 0, 2);
      expect(down.getXShift()).to.equal(0);
      const dots: any[] = down.modifiers.filter((m: any) => m.getCategory() === "dots");
      expect(dots.length).to.equal(3);
      for (const dot of dots) { // Dot.draw(): its centre is at start + x_shift + width - radius
         const right: number = down.getModifierStartXY(2, dot.getIndex()).x + dot.x_shift + dot.width - down.getAbsoluteX();
         expect(up.getXShift(), "left edge of the stem-up heads").to.be.greaterThan(right);
      }
   });
});
