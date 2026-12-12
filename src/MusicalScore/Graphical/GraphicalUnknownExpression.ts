
import { StaffLine } from "./StaffLine";
import { BoundingBox } from "./BoundingBox";
import { GraphicalLabel } from "./GraphicalLabel";
import { AbstractGraphicalExpression } from "./AbstractGraphicalExpression";
import { PlacementEnum, AbstractExpression } from "../VoiceData/Expressions/AbstractExpression";
import { MultiExpression } from "../VoiceData/Expressions/MultiExpression";
import { SkyBottomLineCalculator } from "./SkyBottomLineCalculator";
import { log } from "../../Common/Logging";
import { SourceMeasure } from "../VoiceData/SourceMeasure";

export class GraphicalUnknownExpression extends AbstractGraphicalExpression {
    public sourceMultiExpression: MultiExpression;
    /** Placed beside the instantaneous dynamic of its time, on its baseline (MusicSheetCalculator.placeWordsBesideSameTimeDynamic()). */
    public besideDynamic: boolean = false;
    /** The words written side by side in one row with these (MusicSheetCalculator.calculateWordsRow()), these among
     *  them: they move out together (VexFlowMusicSheetCalculator.restackWordsClearOfDynamics()). */
    public wordsRow: GraphicalUnknownExpression[] = undefined;

    constructor(staffLine: StaffLine, label: GraphicalLabel, placement: PlacementEnum, measure: SourceMeasure,
                sourceMultiExpression: MultiExpression = undefined) {
        super(staffLine, new AbstractExpression(placement), measure);
        this.label = label;
        this.sourceMultiExpression = sourceMultiExpression;
        if (label) {
            label.FigureStrokes = GraphicalUnknownExpression.figureStrokesOf(sourceMultiExpression, label.Label?.text);
        }
    }

    /** The strokes through the numbers of the lines of text (GraphicalLabel.FigureStrokes): those of the figured bass
     *  figure among the expressions of multiExpression whose lines are lines of the text
     *  (UnknownExpression.figureStrokes), or undefined. */
    public static figureStrokesOf(multiExpression: MultiExpression, text: string): string[] {
        const linesOf: (value: string) => string[] =
            value => (value ?? "").split(/[\n\r]+/g).map(line => line.trim());
        const lines: string[] = linesOf(text);
        let strokes: string[] = undefined;
        for (const expression of multiExpression?.UnknownList ?? []) {
            const own: string[] = linesOf(expression.Label);
            if (!expression.figureStrokes || own.length !== expression.figureStrokes.length) {
                continue;
            }
            for (let start: number = 0; start + own.length <= lines.length; start++) {
                if (own.every((line, index) => line === lines[start + index])) {
                    strokes = strokes ?? lines.map(() => "");
                    expression.figureStrokes.forEach((stroke, index) => strokes[start + index] = stroke);
                    break;
                }
            }
        }
        return strokes;
    }

    public updateSkyBottomLine(): void {
        // update Sky-BottomLine
        const skyBottomLineCalculator: SkyBottomLineCalculator = this.parentStaffLine.SkyBottomLineCalculator;
        // Its text, not its margins, in the samples the text covers: the label keeps its margin clear of what is placed before
        //   it when it reads the line, so words placed next to it only need their own margin from the text. Reserving the
        //   margins too made two margins the least distance: figured bass figures an eighth apart, whose texts don't touch, went
        //   below each other in steps on narrower systems. Words read a sample the text only touches as free: the words placed
        //   after them keep their margin clear of the text exactly (see MusicSheetCalculator.keepWordsClearOfPlacedWords()).
        //   (Without a text box, its margins.) Same as osmd-dart.
        const box: BoundingBox = this.label.PositionAndShape;
        const hasText: boolean = box.BorderLeft < box.BorderRight;
        const left: number = box.RelativePosition.x + (hasText ? box.BorderLeft : box.BorderMarginLeft);
        const right: number = box.RelativePosition.x + (hasText ? box.BorderRight : box.BorderMarginRight);
        switch (this.Placement) {
            case PlacementEnum.Above:
                const yValueAbove: number = this.label.PositionAndShape.BorderMarginTop + this.label.PositionAndShape.RelativePosition.y;
                skyBottomLineCalculator.updateSkyLineWithLabel(left, right, yValueAbove);
                break;
            case PlacementEnum.Below:
                const yValueBelow: number = this.label.PositionAndShape.BorderMarginBottom + this.label.PositionAndShape.RelativePosition.y;
                skyBottomLineCalculator.updateBottomLineWithLabel(left, right, yValueBelow);
                break;
            default:
                log.error("Placement for GraphicalUnknownExpression is unknown");
        }
    }
}
