import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";

/** EngravingRules.AvoidSingleMeasureLastSystem: the piece's last measure isn't alone in the last system, it takes the measure
 *  before it along (the "A-men." of a hymn: "men." was alone in the last system). Same rule as osmd-dart
 *  (last_system_single_measure_test.dart). */
describe("Last system with a single measure", (): void => {
    let div: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeEach((): void => {
        div = TestUtils.getDivElement(document);
        osmd = TestUtils.createOpenSheetMusicDisplay(div);
    });

    afterEach((): void => {
        osmd.clear();
        div.remove();
    });

    /** A piece of 4/4 measures of quarter notes. The measures in keyChangeAt change the key, those in newSystemAt start a new system. */
    function score(measures: number, newSystemAt: number[] = [], keyChangeAt: number[] = []): Document {
        let xml: string = "<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name></part-name></score-part></part-list><part id=\"P1\">";
        for (let i: number = 1; i <= measures; i++) {
            xml += `<measure number="${i}">`;
            if (newSystemAt.includes(i)) {
                xml += "<print new-system=\"yes\"/>";
            }
            if (i === 1) {
                xml += "<attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time>" +
                    "<clef><sign>G</sign><line>2</line></clef></attributes>";
            } else if (keyChangeAt.includes(i)) {
                xml += "<attributes><key><fifths>3</fifths></key></attributes>";
            }
            for (const step of ["G", "A", "B", "A"]) {
                xml += `<note><pitch><step>${step}</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note>`;
            }
            xml += "</measure>";
        }
        return new DOMParser().parseFromString(xml + "</part></score-partwise>", "text/xml");
    }

    /** The measure numbers of each system. */
    function render(width: number, avoid: boolean): number[][] {
        div.style.width = `${width}px`;
        osmd.EngravingRules.AvoidSingleMeasureLastSystem = avoid;
        osmd.render();
        return osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems).map((system: MusicSystem): number[] =>
            system.StaffLines[0].Measures.filter((measure: GraphicalMeasure): boolean => !measure.IsExtraGraphicalMeasure)
                .map((measure: GraphicalMeasure): number => measure.MeasureNumber));
    }

    /** The first width at which the last measure is alone in the last system, with minBefore or more measures before it. */
    function widthWithSingleLastMeasure(minBefore: number, maxBefore: number = 100): number {
        for (let width: number = 300; width < 1600; width += 10) {
            const systems: number[][] = render(width, false);
            const before: number = systems[systems.length - 2]?.length;
            if (systems[systems.length - 1].length === 1 && before >= minBefore && before <= maxBefore) {
                return width;
            }
        }
        throw new Error("no width leaves the last measure alone");
    }

    it("is off by default, and set by the option", (): void => {
        expect(osmd.EngravingRules.AvoidSingleMeasureLastSystem).to.equal(false);
        osmd.setOptions({ avoidSingleMeasureLastSystem: true });
        expect(osmd.EngravingRules.AvoidSingleMeasureLastSystem).to.equal(true);
    });

    it("takes the measure before the last one along", async (): Promise<void> => {
        await osmd.load(score(9));
        const width: number = widthWithSingleLastMeasure(3);
        const before: number[][] = render(width, false);
        const after: number[][] = render(width, true);
        expect(after.slice(0, -2)).to.deep.equal(before.slice(0, -2));
        expect(after[after.length - 2]).to.deep.equal(before[before.length - 2].slice(0, -1));
        expect(after[after.length - 1]).to.deep.equal([8, 9]);
        expect(render(width, false), "a render without the rule").to.deep.equal(before);
    });

    it("lays out the measures like measures that a system break puts there", async (): Promise<void> => {
        const layout: () => number[] = (): number[] => osmd.GraphicSheet.MeasureList.flatMap(([measure]) => [
            measure.PositionAndShape.RelativePosition.x, measure.PositionAndShape.Size.width, measure.beginInstructionsWidth,
            ...measure.staffEntries.map(entry => entry.PositionAndShape.RelativePosition.x)]);
        await osmd.load(score(9, [], [8]));
        const width: number = widthWithSingleLastMeasure(3);
        const systems: number[][] = render(width, true);
        const taken: number[] = layout();
        const extraMeasures: number = osmd.GraphicSheet.MusicPages[0].MusicSystems[systems.length - 2].StaffLines[0].Measures
            .filter(measure => measure.IsExtraGraphicalMeasure).length;
        expect(extraMeasures, "the courtesy key at the end of the system before").to.equal(1);

        await osmd.load(score(9, [8], [8]));
        osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
        expect(render(width, false)).to.deep.equal(systems);
        const forced: number[] = layout();
        expect(taken).to.have.length(forced.length);
        taken.forEach((value: number, index: number) => expect(value).to.be.closeTo(forced[index], 1e-6));
    });

    it("keeps two measures in the system before", async (): Promise<void> => {
        await osmd.load(score(9));
        const width: number = widthWithSingleLastMeasure(1, 2);
        expect(render(width, true)).to.deep.equal(render(width, false));
    });

    it("also applies where the number of measures per system is limited", async (): Promise<void> => {
        await osmd.load(score(9));
        osmd.EngravingRules.RenderXMeasuresPerLineAkaSystem = 4;
        expect(render(1600, false)).to.deep.equal([[1, 2, 3, 4], [5, 6, 7, 8], [9]]);
        expect(render(1600, true)).to.deep.equal([[1, 2, 3, 4], [5, 6, 7], [8, 9]]);
    });

    it("keeps an explicit system break before the last measure", async (): Promise<void> => {
        await osmd.load(score(5, [5]));
        osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true;
        expect(render(1600, true)).to.deep.equal([[1, 2, 3, 4], [5]]);
    });
});
