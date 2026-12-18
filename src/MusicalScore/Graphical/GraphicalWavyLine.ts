import { BoundingBox } from "./BoundingBox";
import { WavyLine } from "../VoiceData/Expressions/ContinuousExpressions/WavyLine";
import { GraphicalObject } from "./GraphicalObject";

export class GraphicalWavyLine extends GraphicalObject {
    constructor(wavyLine: WavyLine, parent: BoundingBox) {
        super();
        this.getWavyLine = wavyLine;
        this.PositionAndShape = new BoundingBox(this, parent);
    }

    public getWavyLine: WavyLine;
    /** The SVG element this line (the part of the wavy line on its staffline) was drawn as (class vf-vibratobracket). Set
     *  when drawn; undefined before, for a line too short to be drawn, and with the canvas backend. */
    public SVGElement: Node;
}
