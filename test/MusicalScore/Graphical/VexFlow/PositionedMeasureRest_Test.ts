import { expect } from "vitest";
import Vex from "vexflow";
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { VexFlowMeasure } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowMeasure";
import { VexFlowVoiceEntry } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { TestUtils } from "../../../Util/TestUtils";

import VF = Vex.Flow;

const notes: string = "<note><pitch><step>D</step><alter>1</alter><octave>4</octave></pitch><duration>4</duration><voice>1</voice>" +
    "<type>quarter</type><accidental>sharp</accidental></note><note><pitch><step>A</step><octave>3</octave></pitch>" +
    "<duration>4</duration><voice>1</voice><type>quarter</type></note><backup><duration>8</duration></backup>";
const rest: (attributes: string) => string = attributes => `<note><rest ${attributes}><display-step>G</display-step>` +
    "<display-octave>2</display-octave></rest><duration>8</duration><voice>2</voice><type>whole</type></note>";
/** An F clef on line 4: G2 is its bottom line. The measure rest of voice 2 is on it in m1 and m2; m3 has a quarter rest. */
const xml: string = "<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name>Bassoons</part-name></score-part></part-list>" +
    "<part id=\"P1\"><measure number=\"1\"><attributes><divisions>4</divisions><time><beats>2</beats><beat-type>4</beat-type></time>" +
    `<clef><sign>F</sign><line>4</line></clef></attributes>${notes}${rest("measure=\"yes\"")}</measure>` +
    `<measure number="2">${notes}${rest("measure=\"yes\"")}</measure>` +
    "<measure number=\"3\"><note><rest><display-step>G</display-step><display-octave>2</display-octave></rest><duration>4</duration>" +
    "<voice>1</voice><type>quarter</type></note><note><pitch><step>D</step><octave>3</octave></pitch><duration>4</duration>" +
    "<voice>1</voice><type>quarter</type></note></measure></part></score-partwise>";

describe("A whole-measure rest with a place on the staff (display-step)", (): void => {
    it("is on its line in the middle of the measure, on every render", async (): Promise<void> => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "900px";
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(div);
        await osmd.load(xml);
        const widths: number[][] = [];
        for (let i: number = 0; i < 2; i++) {
            osmd.render();
            const measures: VexFlowMeasure[] = osmd.GraphicSheet.MeasureList.map(staves => staves[0] as VexFlowMeasure);
            widths.push(measures.map(measure => measure.PositionAndShape.Size.width));
            for (const measure of measures.slice(0, 2)) {
                const stave: any = measure.getVFStave();
                const entries: any[] = measure.staffEntries[0].graphicalVoiceEntries.map(entry => (entry as VexFlowVoiceEntry).vfStaveNote);
                const measureRest: any = entries.find(entry => entry.isRest());
                expect(measureRest.getYs()[0]).to.be.closeTo(stave.getYForLine(4), 0.01);
                let left: number = stave.getX();
                if (measure === measures[0]) {
                    // after the clef and the time signature: from the first music sign, the note's sharp
                    const note: any = entries.find(entry => !entry.isRest());
                    const sharp: any = note.getModifiers().find((modifier: any) => modifier.getCategory() === "accidentals");
                    left = note.getModifierStartXY(1, sharp.getIndex()).x + sharp.getXShift() - sharp.getWidth() / 2;
                    expect(left).to.be.greaterThan(stave.getX() + 40);
                }
                const middle: number = (left + stave.getX() + stave.getWidth()) / 2;
                expect(measureRest.getAbsoluteX() + measureRest.getXShift() + measureRest.getGlyphWidth() / 2).to.be.closeTo(middle, 0.01);
                // as long as the measure: a whole note's length would leave room after the last note
                expect(measureRest.getTicks().value()).to.equal(VF.durationToTicks("2"));
                // the way to the middle takes no room in the rest's column
                expect(measureRest.getXShift()).to.be.at.most(0);
            }
            // a shorter rest stays at its time
            const quarterRest: any = (measures[2].staffEntries[0].graphicalVoiceEntries[0] as VexFlowVoiceEntry).vfStaveNote;
            expect(quarterRest.getAbsoluteX()).to.be.lessThan(measures[2].getVFStave().getX() + measures[2].getVFStave().getWidth() * 0.35);
        }
        expect(widths[1]).to.deep.equal(widths[0]);
        osmd.clear();
        div.remove();
    });
});
