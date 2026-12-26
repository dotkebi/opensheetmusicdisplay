
import { StaffLine } from "./StaffLine";
import { AbstractTempoExpression } from "../VoiceData/Expressions/AbstractTempoExpression";
import { GraphicalLabel } from "./GraphicalLabel";
import { AbstractGraphicalExpression } from "./AbstractGraphicalExpression";

export class GraphicalInstantaneousTempoExpression extends AbstractGraphicalExpression {
    /** Whether the text is drawn on one line with the metronome mark of its direction (MusicSheetCalculator.placeTempoRow()). */
    public besideMetronomeMark: boolean = false;

    constructor(tempoExpresssion: AbstractTempoExpression, label: GraphicalLabel) {
        super((label.PositionAndShape.Parent.DataObject as StaffLine), tempoExpresssion, tempoExpresssion.parentMeasure);
        this.label = label;
    }

    public get GraphicalLabel(): GraphicalLabel {
        return this.label;
    }

    public updateSkyBottomLine(): void {
        // Not implemented
    }
}
