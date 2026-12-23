import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";

/** A new system begins where the staves the MusicXML hides (<staff-details print-object="no">) change: a staff hidden from the middle
 *  of a system on was left as an empty staff (Mendelssohn, Auf Flügeln des Gesanges Op.34 No.2 m23). Same as osmd-dart. */
describe("System break where the hidden staves change", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    beforeEach(() => {
        container = TestUtils.getDivElement(document);
        container.style.width = "1024px";
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
    });
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    /** Two parts of measures of rests or notes; the staff of P2 is hidden from measure hideAt on, and empty there, or with
     * printed rests, as MuseScore writes them, or hidden notes. */
    function score(rests: boolean, measures: number = 8, hideAt: number = 5, hiddenContent: "" | "rests" | "notes" = ""): string {
        const part: (id: string) => string = id => {
            let xml: string = `<part id="${id}">`;
            for (let m: number = 1; m <= measures; m++) {
                const hidden: boolean = id === "P2" && m >= hideAt;
                xml += `<measure number="${m}">`;
                if (m === 1) {
                    xml += "<attributes><divisions>1</divisions><key><fifths>0</fifths></key>" +
                        "<time><beats>2</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>";
                }
                if (hidden && m === hideAt) {
                    xml += "<attributes><staff-details print-object=\"no\"/></attributes>";
                }
                xml += hidden && !hiddenContent ? "<forward><duration>2</duration></forward>" : hidden && hiddenContent === "notes" ?
                    "<note print-object=\"no\"><pitch><step>B</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice></note>" : rests || hidden ?
                    "<note><rest measure=\"yes\"/><duration>2</duration><voice>1</voice></note>" :
                    "<note><pitch><step>B</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice><type>half</type></note>";
                xml += "</measure>";
            }
            return xml + "</part>";
        };
        return "<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\"><part-list>" +
            "<score-part id=\"P1\"><part-name>A</part-name></score-part><score-part id=\"P2\"><part-name>B</part-name></score-part>" +
            `</part-list>${part("P1")}${part("P2")}</score-partwise>`;
    }

    /** The numbers of each system's first and last measure, and its staves. */
    function systems(): string[] {
        return osmd.GraphicSheet.MusicPages.reduce((all, page) => all.concat(page.MusicSystems), [] as MusicSystem[]).map(system => {
            const measures: number[] = system.StaffLines[0].Measures.filter(m => m.parentSourceMeasure).map(m => m.MeasureNumber);
            return `${measures[0]}-${measures[measures.length - 1]} [${system.StaffLines.map(line => line.ParentStaff.idInMusicSheet).join(", ")}]`;
        });
    }

    it("begins where a staff is shown and where it is hidden again", async () => {
        await osmd.load(TestUtils.getScore("test_staff_hidden_per_measure.musicxml"));
        osmd.render();
        expect(systems()).to.deep.equal(["1-4 [0]", "5-5 [0, 1]", "6-8 [0]"]);
    });

    it("doesn't begin for a staff of a part that isn't shown", async () => {
        await osmd.load(score(false));
        osmd.render();
        expect(systems()).to.deep.equal(["1-4 [0, 1]", "5-8 [0]"]);
        osmd.Sheet.Instruments[1].Visible = false;
        osmd.updateGraphic();
        osmd.render();
        expect(systems()).to.deep.equal(["1-8 [0]"]);
    });

    it("doesn't begin where all staves shown are hidden", async () => {
        await osmd.load(score(false));
        osmd.Sheet.Instruments[0].Visible = false;
        osmd.updateGraphic();
        osmd.render();
        // (measures 5-8 are one multiple rest measure)
        expect(systems()).to.deep.equal(["1-5 [1]"]);
    });

    /** MuseScore's "hide empty staves" follows its own system breaks. */
    it("doesn't begin where rests are printed or notes are hidden in the hidden measures", async () => {
        for (const content of ["rests", "notes"] as const) {
            await osmd.load(score(false, 8, 5, content));
            osmd.render();
            expect(osmd.Sheet.SourceMeasures[4].HiddenStaffIndices, content).to.deep.equal([1]);
            expect(systems(), content).to.deep.equal(["1-8 [0, 1]"]);
        }
    });

    it("doesn't begin on a single horizontal staffline", async () => {
        osmd.setOptions({ renderSingleHorizontalStaffline: true });
        await osmd.load(score(false));
        osmd.render();
        expect(systems()).to.deep.equal(["1-8 [0, 1]"]);
    });

    /** The measure before the break takes the one before it along, like the piece's last measure
     * (EngravingRules.AvoidSingleMeasureLastSystem; Mendelssohn m22). */
    describe("with only one measure left before it", () => {
        async function systemsWith(avoid: boolean, measuresPerSystem: number, hideAt: number): Promise<string[]> {
            osmd.EngravingRules.AvoidSingleMeasureLastSystem = avoid;
            osmd.EngravingRules.AutoGenerateMultipleRestMeasuresFromRestMeasures = false;
            osmd.EngravingRules.RenderXMeasuresPerLineAkaSystem = measuresPerSystem;
            await osmd.load(score(false, 9, hideAt));
            osmd.render();
            return systems();
        }

        it("takes the measure before along", async () => {
            expect(await systemsWith(false, 4, 6)).to.deep.equal(["1-4 [0, 1]", "5-5 [0, 1]", "6-9 [0]"]);
            expect(await systemsWith(true, 4, 6)).to.deep.equal(["1-3 [0, 1]", "4-5 [0, 1]", "6-9 [0]"]);
        });

        it("leaves it alone where one measure would stay in the system before", async () => {
            expect(await systemsWith(true, 2, 4)).to.deep.equal(["1-2 [0, 1]", "3-3 [0, 1]", "4-5 [0]", "6-7 [0]", "8-9 [0]"]);
        });

        it("leaves two measures as they are", async () => {
            expect(await systemsWith(true, 4, 7)).to.deep.equal(["1-4 [0, 1]", "5-6 [0, 1]", "7-9 [0]"]);
        });
    });

    it("ends a multiple rest measure", async () => {
        await osmd.load(score(true));
        osmd.render();
        expect(osmd.Sheet.SourceMeasures[0].multipleRestMeasures).to.equal(4);
        expect(systems()).to.deep.equal(["1-1 [0, 1]", "5-5 [0]"]);
    });
});
