import { expect } from "vitest";
import { Fraction } from "../../../../src/Common/DataObjects/Fraction";
import { VexFlowConverter } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowConverter";

describe("VexFlowConverter durations of tuplet notes", () => {
    it("names the shortest notes of a tuplet by their type", () => {
        const of: (denominator: number) => string[] = (denominator) =>
            VexFlowConverter.durations(new Fraction(1, denominator), true);
        // 128ths, 18 in the time of 16 (five beams, not four), and 3 in the time of 2
        expect(of(144)).to.deep.equal(["128"]);
        expect(of(192)).to.deep.equal(["128"]);
        // 64ths, 3 in the time of 2, and 9 in the time of 8
        expect(of(96)).to.deep.equal(["64"]);
        expect(of(72)).to.deep.equal(["64"]);
        // 32nds, 3 in the time of 2
        expect(of(48)).to.deep.equal(["32"]);
    });
});
