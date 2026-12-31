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
    /** The top edge of a line over the staff and its left and right end, in staff-line units; undefined before its layout. As
     *  osmd-dart overStaffInk. */
    public OverStaffInk: { left: number, right: number, top: number };
    /** The SVG element this line (the part of the wavy line on its staffline) was drawn as (class vf-vibratobracket). Set
     *  when drawn; undefined before, for a line too short to be drawn, and with the canvas backend. */
    public SVGElement: Node;
}
