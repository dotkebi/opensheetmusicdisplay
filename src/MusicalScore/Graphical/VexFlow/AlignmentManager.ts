import { StaffLine } from "../StaffLine";
import { BoundingBox } from "../BoundingBox";
import { VexFlowContinuousDynamicExpression } from "./VexFlowContinuousDynamicExpression";
import { AbstractGraphicalExpression } from "../AbstractGraphicalExpression";
import { PointF2D } from "../../../Common/DataObjects/PointF2D";
import { EngravingRules } from "../EngravingRules";
import { PlacementEnum } from "../../VoiceData/Expressions/AbstractExpression";
import { InstantaneousDynamicExpression } from "../../VoiceData/Expressions/InstantaneousDynamicExpression";
import { GraphicalContinuousDynamicExpression } from "../GraphicalContinuousDynamicExpression";
import { GraphicalInstantaneousDynamicExpression } from "../GraphicalInstantaneousDynamicExpression";
import { ContinuousDynamicExpression } from "../../VoiceData/Expressions/ContinuousExpressions/ContinuousDynamicExpression";
import { MultiExpression } from "../../VoiceData/Expressions/MultiExpression";
import { Fraction } from "../../../Common/DataObjects/Fraction";

export class AlignmentManager {
    private parentStaffline: StaffLine;
    private rules: EngravingRules;

    constructor(staffline: StaffLine) {
        this.parentStaffline = staffline;
        this.rules = this.parentStaffline.ParentMusicSystem.rules;
    }

    public alignDynamicExpressions(): void {
        // Find close expressions along the staffline. Group them into tuples
        const groups: AbstractGraphicalExpression[][] = [];
        let tmpList: AbstractGraphicalExpression[] = new Array<AbstractGraphicalExpression>();
        // A dynamic written inside a wedge lies under (over) the wedge or beyond it (MusicSheetCalculator.dynamicsInsideWedges()):
        //   aligned with the wedge, the wedge was squeezed to a stub before or after it (Cesti, Intorno all'idol mio, Piano m49:
        //   the p near the end of the dim. wedge, overlapping it; it was left out only while overlapping boxes weren't neighbours).
        //   Same as osmd-dart.
        // A soft accent ("<>") belongs to its note, at the staff's side of the dynamics: aligned with a word at its note it was moved
        //   onto the word (Schumann, Op. 70, piano m43: the lower <> onto "cresc."), and it was squeezed like a wedge.
        const expressions: AbstractGraphicalExpression[] = this.parentStaffline.AbstractExpressions.filter(e =>
            !(e instanceof GraphicalInstantaneousDynamicExpression && e.InsideWedge) &&
            !(e instanceof GraphicalContinuousDynamicExpression && e.IsSoftAccent));
        for (let aeIdx: number = 0; aeIdx < expressions.length - 1; aeIdx++) {
            const currentExpression: AbstractGraphicalExpression = expressions[aeIdx];
            const nextExpression: AbstractGraphicalExpression = expressions[aeIdx + 1];

            const currentExpressionPlacement: PlacementEnum = currentExpression?.SourceExpression?.Placement;
            const nextExpressionPlacement: PlacementEnum = nextExpression?.SourceExpression?.Placement;

            // TODO this shifts dynamics in An die Ferne Geliebte, showing that there's something wrong with the RelativePositions etc with wedges
            // if (currentExpression instanceof GraphicalContinuousDynamicExpression) {
            //     currentExpression.calcPsi();
            // }
            // if (nextExpression instanceof GraphicalContinuousDynamicExpression) {
            //     nextExpression.calcPsi();
            // }

            if (currentExpressionPlacement === nextExpressionPlacement) {
                // if ((currentExpression as any).label?.label?.text?.startsWith("dim") ||
                //     (nextExpression as any).label?.label?.text?.startsWith("dim")) {
                //         console.log("here");
                //     }
                // Overlapping boxes are neighbours (gap 0): with the gap as Math.abs of the signed distance, a wedge overlapping the
                //   next one by more than DynamicExpressionMaxDistance was not grouped, so it was neither squeezed nor aligned, and the
                //   second wedge stayed stacked above the first (Parisotti, Traetta Ombra cara Canto m67: the crescendo stopping at the
                //   note where the diminuendo starts, from its border left). Same as osmd-dart (AlignmentManager._isClose).
                const gap: number = this.getHorizontalGap(currentExpression.PositionAndShape, nextExpression.PositionAndShape);
                if ((gap < this.rules.DynamicExpressionMaxDistance || this.chainedWedges(currentExpression, nextExpression)) &&
                    !this.textsOverlap(currentExpression, nextExpression) &&
                    !this.textInsideWedge(currentExpression, nextExpression) &&
                    !this.wedgeInsideWedge(currentExpression, nextExpression)) {
                    // Prevent last found expression to be added twice. e.g. p<f as three close expressions
                    if (tmpList.indexOf(currentExpression) === -1) {
                        tmpList.push(currentExpression);
                    }
                    tmpList.push(nextExpression);
                } else {
                    groups.push(tmpList);
                    tmpList = new Array<AbstractGraphicalExpression>();
                }
            } else {
                // A group only has expressions of one placement, see yIdeal below.
                //   Otherwise e.g. two close expressions above the staff and the next two below it formed one group.
                groups.push(tmpList);
                tmpList = new Array<AbstractGraphicalExpression>();
            }
        }
        // If expressions are colliding at end, we need to add them too
        groups.push(tmpList);

        for (const aes of groups) {
            if (aes.length > 0) {
                // Shift all group members to the y position of the member farthest from the staff:
                //   the highest one above the staff, the lowest one below it.
                //   Each one was placed at the sky/bottom line, so moving away from the staff keeps it clear of the notes,
                //   while moving towards the staff (e.g. to the lowest one above it) put expressions onto the notes.
                //   The y position of a text is the middle of its letters, see getOpticalCenterY().
                const centerYs: number[] = aes.map(expr => this.getOpticalCenterY(expr));
                // TODO this may not give the right position for wedges (GraphicalContinuousDynamic, !isVerbal())
                const isAbove: boolean = aes[0].SourceExpression?.Placement === PlacementEnum.Above;
                const yIdeal: number = isAbove ? Math.min(...centerYs) : Math.max(...centerYs);
                // for (const ae of aes) { // debug
                //     if (ae.PositionAndShape.Center.y > 6) {
                //         // dynamic positioned at edge of skybottomline
                //         console.log(`max expression in measure ${ae.SourceExpression.parentMeasure.MeasureNumber}: `);
                //         console.dir(aes);
                //     }
                // }

                for (let exprIdx: number = 0; exprIdx < aes.length; exprIdx++) {
                    const expr: AbstractGraphicalExpression = aes[exprIdx];
                    const centerOffset: number = centerYs[exprIdx] - yIdeal;
                    // FIXME: Expressions should not behave differently.
                    // The halves of a wedge split at a system break after the first one are plain GraphicalContinuousDynamicExpressions
                    //   (MusicSheetCalculator.calculateGraphicalContinuousDynamic()). Their box position is the first line's start point,
                    //   so moving it like a label moved only that point and crossed the lines into an X (Schumann, Myrthen 21 m35).
                    const isContinuous: boolean = expr instanceof GraphicalContinuousDynamicExpression;
                    const shift: number = this.limitShift(expr, -centerOffset, aes);
                    if (isContinuous) {
                        (expr as GraphicalContinuousDynamicExpression).shiftYPosition(shift);
                        (expr as GraphicalContinuousDynamicExpression).calcPsi();
                    } else {
                        expr.PositionAndShape.RelativePosition.y += shift;
                        // note: verbal GraphicalContinuousDynamicExpressions have a label, nonverbal ones don't.
                        // take care to update and take the right bounding box for skyline.
                        expr.PositionAndShape.calculateBoundingBox();
                    }
                    // Squeeze wedges
                    if ((expr as VexFlowContinuousDynamicExpression).squeeze) {
                        const nextExpression: AbstractGraphicalExpression = exprIdx < aes.length - 1 ? aes[exprIdx + 1] : undefined;
                        const prevExpression: AbstractGraphicalExpression = exprIdx > 0 ? aes[exprIdx - 1] : undefined;
                        // Only a neighbour that overlaps the wedge or is closer than DynamicExpressionSpacer squeezes it: with a gap
                        //   wider than the spacer the "overlap" is negative, and squeezing by it shortened the wedge by the gap
                        //   (Parisotti, Martini Piacer d'amor Canto m45: the diminuendo after the crescendo ending at the barline
                        //   lost 2.4 of its length; renderer leftovers 2, decision C-6). Same as osmd-dart.
                        // The side of a neighbour is that of its time when the times differ: a wedge written with an <offset> before
                        //   the dynamic at the note it starts after came first in the staff line's list, and was squeezed to a stub
                        //   before the dynamic as if it were its right neighbour (Pergolesi, Stizzoso mio stizzoso Canto m26: the
                        //   crescendo written with an <offset> to the f's note). osmd-dart places the dynamic first and starts the
                        //   wedge after it there.
                        const before: AbstractGraphicalExpression[] = [];
                        const after: AbstractGraphicalExpression[] = [];
                        for (const [neighbour, listedBefore] of [[prevExpression, true], [nextExpression, false]] as [AbstractGraphicalExpression, boolean][]) {
                            if (!neighbour) {
                                continue;
                            }
                            const order: number = this.timeOrder(neighbour, expr);
                            (order < 0 || order === 0 && listedBefore ? before : after).push(neighbour);
                        }
                        for (const neighbour of after) {
                            const overlapRight: PointF2D = this.getOverlap(expr.PositionAndShape, neighbour.PositionAndShape);
                            if (overlapRight.x + this.rules.DynamicExpressionSpacer > 0) {
                                (expr as VexFlowContinuousDynamicExpression).squeeze(-(overlapRight.x + this.rules.DynamicExpressionSpacer));
                            }
                        }
                        for (const neighbour of before) {
                            const overlapLeft: PointF2D = this.getOverlap(neighbour.PositionAndShape, expr.PositionAndShape);
                            if (overlapLeft.x + this.rules.DynamicExpressionSpacer > 0) {
                                const labelBefore = neighbour instanceof GraphicalContinuousDynamicExpression && neighbour.IsVerbal;
                                (expr as VexFlowContinuousDynamicExpression).squeeze(overlapLeft.x + this.rules.DynamicExpressionSpacer,
                                    labelBefore && after.length === 0 ? this.rules.WedgeMinLength : 0);
                            }
                        }
                    }
                }
            }
        }
    }

    /**
     * Whether two expressions that aren't wedges overlap horizontally, comparing their text without the margins.
     * Aligning them would draw one on the other, e.g. "p cresc." from one direction: "cresc." starts at the p's center and
     * is placed below it. A wedge is squeezed away from its neighbors in the group instead, see alignDynamicExpressions().
     * @param a First expression
     * @param b Second expression
     */
    private textsOverlap(a: AbstractGraphicalExpression, b: AbstractGraphicalExpression): boolean {
        if (this.isWedge(a) || this.isWedge(b)) {
            return false;
        }
        // the borders of an instantaneous or verbal dynamic's box are its label's borders (at (0, 0) in the box)
        const boxA: BoundingBox = a.PositionAndShape;
        const boxB: BoundingBox = b.PositionAndShape;
        return boxA.RelativePosition.x + boxA.BorderLeft < boxB.RelativePosition.x + boxB.BorderRight &&
            boxB.RelativePosition.x + boxB.BorderLeft < boxA.RelativePosition.x + boxA.BorderRight;
    }

    /**
     * Limits the shift of a group member away from the staff, so that it stops at an expression placed further out at the same
     * x that isn't in the group, e.g. at the "dim." placed above the ff of "ff dim." when the ff moves up to an expression before it.
     * @param expression The group member
     * @param shiftY The shift towards the group's y position (negative: up)
     * @param group The members of the group, which move together
     */
    private limitShift(expression: AbstractGraphicalExpression, shiftY: number, group: AbstractGraphicalExpression[]): number {
        const box: BoundingBox = expression.PositionAndShape;
        const left: number = box.RelativePosition.x + box.BorderMarginLeft;
        const right: number = box.RelativePosition.x + box.BorderMarginRight;
        let limitedShift: number = shiftY;
        for (const other of this.parentStaffline.AbstractExpressions) {
            const otherBox: BoundingBox = other.PositionAndShape;
            if (group.includes(other) ||
                otherBox.RelativePosition.x + otherBox.BorderMarginRight <= left || otherBox.RelativePosition.x + otherBox.BorderMarginLeft >= right) {
                continue;
            }
            // the space between the member and the other expression, if the other one is in the direction of the shift
            if (shiftY < 0) {
                const space: number = box.RelativePosition.y + box.BorderMarginTop - (otherBox.RelativePosition.y + otherBox.BorderMarginBottom);
                if (space >= 0) {
                    limitedShift = Math.max(limitedShift, -space);
                }
            } else if (shiftY > 0) {
                const space: number = otherBox.RelativePosition.y + otherBox.BorderMarginTop - (box.RelativePosition.y + box.BorderMarginBottom);
                if (space >= 0) {
                    limitedShift = Math.min(limitedShift, space);
                }
            }
        }
        return limitedShift;
    }

    /**
     * Whether a verbal continuous dynamic ("cres.") starts inside a wedge, after its start and before its stop: the print has them on two rows
     * (Parisotti, A. Scarlatti Se Florindo è fedele Piano m4: "cres." over a crescendo from its second eighth). Aligned into one row,
     * the wedge was squeezed to the text's start (a stub "<" before "cres.") or the text lay on the wedge's lines. Each keeps the row it
     * was placed in, clear of the other by the bottom/sky line. Same as osmd-dart.
     * A text written after a wedge that starts at the same time keeps its row too: it was placed beyond the wedge, and aligned with
     * it lay on its lines (Wieniawski, Scherzo-Tarantelle m137, m153: "dim." and a diminuendo). Written before the wedge it is the
     * wedge's "dim. >", on one row.
     * @param a First expression
     * @param b Second expression (after the first in the staff line's order)
     */
    private textInsideWedge(a: AbstractGraphicalExpression, b: AbstractGraphicalExpression): boolean {
        const wedge: AbstractGraphicalExpression = this.isWedge(a) ? a : this.isWedge(b) ? b : undefined;
        const text: AbstractGraphicalExpression = wedge === a ? b : a;
        if (!wedge || !(text instanceof GraphicalContinuousDynamicExpression) || !text.IsVerbal) {
            return false;
        }
        const wedgeDynamic: ContinuousDynamicExpression = (wedge as GraphicalContinuousDynamicExpression).ContinuousDynamic;
        if (wedge === a && !!wedgeDynamic.StartMultiExpression && !!text.ContinuousDynamic.StartMultiExpression &&
            wedgeDynamic.StartMultiExpression.AbsoluteTimestamp.Equals(text.ContinuousDynamic.StartMultiExpression.AbsoluteTimestamp)) {
            return true;
        }
        return GraphicalContinuousDynamicExpression.textStartsInsideWedge(text.ContinuousDynamic, wedgeDynamic);
    }

    /** Whether one of two wedges starts and stops inside the other: the print has them on two rows (Bruch, Romance Op. 85, viola
     *  m89-90: a "<>" over the barline above a diminuendo through both measures). Aligned into one row, the long one was squeezed
     *  to end before the short one, "> < >". Each keeps the row it was placed in. Same as osmd-dart. */
    private wedgeInsideWedge(a: AbstractGraphicalExpression, b: AbstractGraphicalExpression): boolean {
        if (!this.isWedge(a) || !this.isWedge(b)) {
            return false;
        }
        const times: number[][] = [a, b].map(e => {
            const wedge: ContinuousDynamicExpression = (e as GraphicalContinuousDynamicExpression).ContinuousDynamic;
            return [wedge.StartMultiExpression?.AbsoluteTimestamp?.RealValue, this.wedgeStop(wedge)];
        });
        if (times.some(([start, stop]) => start === undefined || stop === undefined)) {
            return false;
        }
        // (a stop written at the next measure's start is read at the previous measure's last note: it can be the wedge's start)
        const inside: (inner: number[], outer: number[]) => boolean = (inner, outer) =>
            inner[0] > outer[0] + 1e-9 && inner[1] < outer[1] - 1e-9;
        return inside(times[0], times[1]) || inside(times[1], times[0]);
    }

    /** Negative if a starts before b, positive if after, 0 if at the same time or a time is unknown (only dynamics have one here).
     *  At the same time a dynamic comes before a wedge. */
    private timeOrder(a: AbstractGraphicalExpression, b: AbstractGraphicalExpression): number {
        const time: (e: AbstractGraphicalExpression) => number = e => {
            if (e instanceof GraphicalContinuousDynamicExpression) {
                return e.ContinuousDynamic.StartMultiExpression?.AbsoluteTimestamp?.RealValue;
            }
            if (e instanceof GraphicalInstantaneousDynamicExpression) {
                return (e.SourceExpression as InstantaneousDynamicExpression)?.ParentMultiExpression?.AbsoluteTimestamp?.RealValue;
            }
            return undefined;
        };
        const ta: number = time(a);
        const tb: number = time(b);
        if (ta === undefined || tb === undefined) {
            return 0;
        }
        if (Math.abs(ta - tb) < 1e-9) {
            // a dynamic at a wedge's start is the level the wedge starts from: "f <"
            const isDynamic: (e: AbstractGraphicalExpression) => boolean = e => e instanceof GraphicalInstantaneousDynamicExpression;
            return isDynamic(a) && this.isWedge(b) ? -1 : this.isWedge(a) && isDynamic(b) ? 1 : 0;
        }
        return ta < tb ? -1 : 1;
    }

    /** Whether two wedges follow each other in time: the second starts where the first stops, or at most a beat (of the
     *  measure's time signature) after it, without an instantaneous dynamic of the staff from the stop to the start. They
     *  share a baseline however far apart they are drawn: each was placed clear of the notes under it on its own, and a beam
     *  under one put the "<" of "< >" 2 lower than the ">" (Parisotti, Bononcini Deh piu a me, piano m17 7.9 apart, m9 4.2;
     *  Canto m4, its ">" a sixteenth after the "<", 0.75 lower in the app; P04-X3c). Same as osmd-dart. */
    private chainedWedges(a: AbstractGraphicalExpression, b: AbstractGraphicalExpression): boolean {
        if (!this.isWedge(a) || !this.isWedge(b)) {
            return false;
        }
        const wedgeA: ContinuousDynamicExpression = (a as GraphicalContinuousDynamicExpression).ContinuousDynamic;
        const wedgeB: ContinuousDynamicExpression = (b as GraphicalContinuousDynamicExpression).ContinuousDynamic;
        const startA: Fraction = wedgeA.StartMultiExpression?.AbsoluteTimestamp;
        const startB: Fraction = wedgeB.StartMultiExpression?.AbsoluteTimestamp;
        if (wedgeA === wedgeB || !startA || !startB) {
            return false;
        }
        const [first, second] = startA.RealValue <= startB.RealValue ? [wedgeA, wedgeB] : [wedgeB, wedgeA];
        const stop: number = this.wedgeStop(first);
        const start: number = second.StartMultiExpression.AbsoluteTimestamp.RealValue;
        if (stop === undefined || start < stop - 1e-9) {
            return false;
        }
        const beat: number = 1 / second.StartMultiExpression.SourceMeasureParent.ActiveTimeSignature.Denominator;
        if (start - stop > beat + 1e-9 || first.StartMultiExpression.SourceMeasureParent !== second.StartMultiExpression.SourceMeasureParent ||
            first.EndMultiExpression?.SourceMeasureParent !== second.StartMultiExpression.SourceMeasureParent) {
            return false;
        }
        for (const expression of this.parentStaffline.AbstractExpressions) {
            if (!(expression instanceof GraphicalInstantaneousDynamicExpression)) {
                continue;
            }
            const time: number = (expression.SourceExpression as InstantaneousDynamicExpression)?.ParentMultiExpression?.AbsoluteTimestamp?.RealValue;
            if (time !== undefined && time >= stop - 1e-9 && time <= start + 1e-9) {
                return false;
            }
        }
        return true;
    }

    /** The absolute time a wedge stops: its stop as written (StopTimestamp, with the stop's <offset>), else its end plus that
     *  offset, as MusicSheetCalculator.wedgeStopTime() takes it. */
    private wedgeStop(wedge: ContinuousDynamicExpression): number {
        const end: MultiExpression = wedge.EndMultiExpression;
        if (!end) {
            return undefined;
        }
        let stop: Fraction = wedge.StopTimestamp ?? end.Timestamp;
        if (wedge.EndOffsetFraction && !wedge.StopTimestamp && this.rules.UseEndOffsetForExpressions) {
            stop = Fraction.plus(stop, wedge.EndOffsetFraction);
        }
        return end.SourceMeasureParent.AbsoluteTimestamp.RealValue + stop.RealValue;
    }

    /**
     * The y position by which a group member is aligned with the others: the center of a wedge, and for a text (a dynamic
     * like p, or cresc.) the middle of its lowercase letters, its optical center (as in MuseScore). So texts share their
     * baseline, and a wedge points at the middle of the letters next to it, e.g. at the bowl of the p in "p <",
     * not at their top: the center of a text's box is about one x-height above its baseline.
     * @param expression The group member
     */
    private getOpticalCenterY(expression: AbstractGraphicalExpression): number {
        const centerY: number = expression.PositionAndShape.Center.y;
        if (this.isWedge(expression) || !expression.Label) {
            return centerY;
        }
        // A one-line label's baseline is 0.4 font heights below its center (see MusicSheetDrawer.drawLabel()),
        //   and the x-height of Times New Roman is about 0.45 font heights.
        return centerY + expression.Label.Label.fontHeight * (0.4 - 0.45 / 2);
    }

    /** Whether the expression is a crescendo or decrescendo wedge (a continuous dynamic without text). */
    private isWedge(expression: AbstractGraphicalExpression): boolean {
        return expression instanceof GraphicalContinuousDynamicExpression && !expression.IsVerbal;
    }

    /**
     * The horizontal gap between two bounding boxes, 0 if they overlap.
     * @param a First bounding box
     * @param b Second bounding box
     */
    private getHorizontalGap(a: BoundingBox, b: BoundingBox): number {
        const leftA: number = a.RelativePosition.x + a.BorderMarginLeft;
        const rightA: number = a.RelativePosition.x + a.BorderMarginRight;
        const leftB: number = b.RelativePosition.x + b.BorderMarginLeft;
        const rightB: number = b.RelativePosition.x + b.BorderMarginRight;
        if (rightA < leftB) {
            return leftB - rightA;
        }
        if (rightB < leftA) {
            return leftA - rightB;
        }
        return 0;
    }

    /**
     * Get overlap of two bounding boxes
     * @param a First bounding box
     * @param b Second bounding box
     */
    private getOverlap(a: BoundingBox, b: BoundingBox): PointF2D {
        return new PointF2D((a.RelativePosition.x + a.BorderMarginRight) - (b.RelativePosition.x + b.BorderMarginLeft),
                            (a.RelativePosition.y + a.BorderMarginBottom) - (b.RelativePosition.y + b.BorderMarginTop));
    }
}
