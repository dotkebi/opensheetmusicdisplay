import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { MultiExpression } from "../../../src/MusicalScore/VoiceData/Expressions/MultiExpression";
import { PlacementEnum } from "../../../src/MusicalScore/VoiceData/Expressions/AbstractExpression";
import { GraphicalInstantaneousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalInstantaneousDynamicExpression";
import { TestUtils } from "../../Util/TestUtils";

const direction: (side: string, mark?: string) => string = (side, mark = "<f/>") =>
    `<direction placement="${side}"><direction-type><dynamics>${mark}</dynamics></direction-type></direction>`;

/** The dynamics read at the start of a measure and those drawn there, from the top down. */
async function dynamics(directions: string): Promise<{ read: MultiExpression[], drawn: { text: string, x: number, placement: PlacementEnum }[] }> {
    const div: HTMLElement = TestUtils.getDivElement(document);
    const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(div);
    await osmd.load("<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name>Clarinets</part-name></score-part></part-list>" +
        "<part id=\"P1\"><measure number=\"1\"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time>" +
        `<clef><sign>G</sign><line>2</line></clef></attributes>${directions}<note><pitch><step>C</step><octave>5</octave></pitch>` +
        "<duration>4</duration><voice>1</voice><type>whole</type></note></measure></part></score-partwise>");
    osmd.render();
    const drawn: GraphicalInstantaneousDynamicExpression[] = osmd.GraphicSheet.MeasureList[0][0].ParentStaffLine.AbstractExpressions
        .filter(expression => expression instanceof GraphicalInstantaneousDynamicExpression) as GraphicalInstantaneousDynamicExpression[];
    drawn.sort((a, b) => a.PositionAndShape.RelativePosition.y - b.PositionAndShape.RelativePosition.y);
    div.remove();
    return {
        drawn: drawn.map(dynamic => ({ placement: dynamic.Placement, text: dynamic.InstantaneousDynamic.DynamicExpression,
                                       x: dynamic.PositionAndShape.RelativePosition.x })),
        read: osmd.Sheet.SourceMeasures[0].StaffLinkedExpressions[0],
    };
}

describe("The same dynamic over and under a staff", (): void => {
    it("is drawn on both sides, and is one dynamic", async (): Promise<void> => {
        for (const sides of [["below", "above"], ["above", "below"], ["below", "above", "above"], ["above", "below", "above"]]) {
            const { read, drawn } = await dynamics(sides.map(side => direction(side)).join(""));
            expect(read, sides.join()).to.have.length(1);
            expect(read[0].EntriesList.map(entry => entry.expression)).to.deep.equal([read[0].InstantaneousDynamic]);
            expect(drawn.map(dynamic => [dynamic.text, dynamic.placement]), sides.join())
                .to.deep.equal([["f", PlacementEnum.Above], ["f", PlacementEnum.Below]]);
            expect(drawn[0].x).to.equal(drawn[1].x);
        }
    });

    it("is one mark when repeated on one side or followed by another mark", async (): Promise<void> => {
        const marcato: string = direction("below", "<other-dynamics>marcato</other-dynamics>");
        for (const [directions, text] of [[direction("below") + direction("below"), "f"], [direction("below") + marcato, "f marcato"],
                                          [direction("above") + direction("below") + marcato, "f marcato"]]) {
            const { read, drawn } = await dynamics(directions);
            expect(read[0].OtherSideDynamic).to.equal(undefined);
            expect(drawn.map(dynamic => dynamic.text)).to.deep.equal([text]);
        }
    });
});
