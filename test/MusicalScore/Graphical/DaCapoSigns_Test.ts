import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";
import { VexFlowInstrumentBracket } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowInstrumentBracket";
import { RepetitionInstructionEnum } from "../../../src/MusicalScore/VoiceData/Instructions/RepetitionInstruction";
import { TestUtils } from "../../Util/TestUtils";

/**
 * The signs, words and staves around a da capo in a score of several parts (Handel, Giulio Cesare, "V'adoro, pupille"):
 * a segno above the first staff and below the last, "Aria da Capo." below the staff with it, a singer's staff hidden up to the
 * entry, and the parts of the orchestra in a brace with a bracket around the upper strings.
 * Same rules as osmd-dart test/da_capo_signs_and_words_test.dart.
 */
describe("Signs and staves around a da capo", () => {
    const quarters: string = ("<note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice>" +
        "<type>quarter</type></note>").repeat(4);
    const measureRest: string = "<note><rest measure=\"yes\"/><duration>4</duration><voice>1</voice></note>";
    const segno: (placement: string) => string = placement =>
        `<direction placement="${placement}"><direction-type><segno/></direction-type></direction>`;

    function measure(number: number, content: string, attributes: string = ""): string {
        const first: string = number > 1 ? "" : "<divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats>" +
            "<beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef>";
        const all: string = first + attributes;
        return `<measure number="${number}">${all ? `<attributes>${all}</attributes>` : ""}${content}</measure>`;
    }
    function scoreXml(partList: string, parts: { [id: string]: string[] }): string {
        return "<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\">" +
            `<part-list>${partList}</part-list>` +
            Object.keys(parts).map(id => `<part id="${id}">${parts[id].join("")}</part>`).join("") + "</score-partwise>";
    }
    const partEntry: (id: string, name?: string, abbreviation?: string) => string = (id, name = id, abbreviation = "") =>
        `<score-part id="${id}"><part-name>${name}</part-name>${abbreviation}</score-part>`;
    const range: (count: number) => number[] = count => Array.from({ length: count }, (_, i) => i + 1);

    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    async function render(source: string): Promise<MusicSystem[]> {
        container = TestUtils.getDivElement(document);
        container.style.width = "700px";
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(source);
        osmd.render();
        return osmd.GraphicSheet.MusicPages.reduce((systems, page) => systems.concat(page.MusicSystems), [] as MusicSystem[]);
    }
    afterEach(() => {
        osmd.clear();
        container.remove();
    });

    /** Draws [repetition] once more to get the box of its ink in the SVG. */
    function drawnBox(repetition: any): DOMRect {
        const svg: SVGSVGElement = container.querySelector("svg");
        const before: Set<Element> = new Set(svg.querySelectorAll("path, text"));
        const stave: any = repetition.stave;
        repetition.setContext(stave.context).draw(stave, repetition.x_shift);
        const added: SVGGraphicsElement[] = Array.from(svg.querySelectorAll<SVGGraphicsElement>("path, text"))
            .filter(element => !before.has(element));
        expect(added.length, "elements drawn").to.equal(1);
        return added[0].getBBox();
    }

    describe("a segno in several parts", () => {
        const score: (lowerPlacement: string) => string = lowerPlacement =>
            scoreXml(partEntry("Soprano") + partEntry("Bassi"), {
                Soprano: [measure(1, quarters), measure(2, quarters + segno("above"))],
                Bassi: [measure(1, quarters), measure(2, quarters + segno(lowerPlacement))],
            });
        function placements(): string[] {
            const found: string[] = [];
            for (const sourceMeasure of osmd.Sheet.SourceMeasures) {
                for (const instruction of [...sourceMeasure.FirstRepetitionInstructions, ...sourceMeasure.LastRepetitionInstructions]) {
                    if (instruction.type === RepetitionInstructionEnum.Segno) {
                        found.push(...instruction.SymbolPlacements.map(p => `${p.staff.idInMusicSheet}${p.below ? " below" : ""}`));
                    }
                }
            }
            return found;
        }

        it("is also drawn below the last staff", async () => {
            await render(score("below"));
            expect(placements()).to.deep.equal(["0", "1 below"]);
            const measures: any[] = osmd.GraphicSheet.MeasureList[1];
            expect(measures.map(m => m.vfRepetitionWords.length)).to.deep.equal([1, 1]);
        });

        it("is drawn once above the parts that all have it above", async () => {
            await render(score("above"));
            expect(placements()).to.deep.equal(["0"]);
        });
    });

    it("keeps the words below the staff clear of the segno there", async () => {
        const words: string = "<direction placement=\"below\"><direction-type><words font-style=\"italic\">Aria da Capo.</words>" +
            "</direction-type><sound dacapo=\"yes\"/></direction>";
        await render(scoreXml(partEntry("Bassi"), {
            Bassi: [measure(1, quarters), measure(2, quarters + segno("below") + words)],
        }));
        const repetitions: any[] = (osmd.GraphicSheet.MeasureList[1][0] as any).vfRepetitionWords;
        expect(repetitions.length).to.equal(2);
        const [upper, lower] = repetitions.map(drawnBox).sort((box1, box2) => box1.y - box2.y);
        const bottomLineY: number = repetitions[0].stave.getYForLine(4);
        // half a unit below the staff, not two
        expect(upper.y - bottomLineY, "segno below the staff").to.be.within(4, 6);
        // (the box of the text has about 4 px of room above its letters)
        const lettersTop: number = lower.y + 4;
        expect(lettersTop - upper.y - upper.height, "words below the segno").to.be.at.least(3);
    });

    describe("a part first shown in a later system", () => {
        // the singer enters in measure 17
        const entry: number = 17;
        const score: (abbreviation: string) => string = abbreviation =>
            scoreXml(partEntry("P1", "Bassi") + partEntry("P2", "CESARE.", abbreviation), {
                P1: range(24).map(m => measure(m, quarters)),
                P2: range(24).map(m => measure(m, m < entry ? measureRest : quarters,
                    m === 1 ? "<staff-details print-object=\"no\"/>" : m === entry ? "<staff-details print-object=\"yes\"/>" : "")),
            });
        const labels: (system: MusicSystem) => any[] = system => (system as any).labels.values();

        it("has its name there, and only there", async () => {
            const systems: MusicSystem[] = await render(score(""));
            const shown: number = systems.findIndex(system => system.StaffLines.length === 2);
            expect(shown).to.be.greaterThan(0);
            expect(shown).to.be.lessThan(systems.length - 1);
            for (let i: number = 1; i < systems.length; i++) {
                expect(labels(systems[i]).map(label => label.Label.text), `system ${i + 1}`)
                    .to.deep.equal(i === shown ? ["CESARE."] : []);
            }
            const labelBox: any = labels(systems[shown])[0].PositionAndShape;
            expect(systems[shown].StaffLines[0].PositionAndShape.RelativePosition.x)
                .to.be.greaterThan(labelBox.RelativePosition.x + labelBox.Size.width);
        });

        it("keeps its abbreviation", async () => {
            const systems: MusicSystem[] = await render(score("<part-abbreviation>Ces.</part-abbreviation>"));
            const texts: string[] = systems.slice(1).reduce((all, system) =>
                all.concat(labels(system).map(label => label.Label.text)), [] as string[]);
            expect(new Set(texts)).to.deep.equal(new Set(["Ces."]));
        });
    });

    it("puts a brace left of a bracket nested in it", async () => {
        const start: (number: number, symbol: string) => string = (number, symbol) =>
            `<part-group type="start" number="${number}"><group-symbol>${symbol}</group-symbol></part-group>`;
        const stop: (number: number) => string = number => `<part-group type="stop" number="${number}"/>`;
        const parts: { [id: string]: string[] } = {};
        for (const id of ["Oboe", "Violin", "Viola", "Bassi"]) {
            parts[id] = range(16).map(m => measure(m, quarters));
        }
        const systems: MusicSystem[] = await render(scoreXml(start(1, "bracket") + partEntry("Oboe") + start(2, "brace") +
            start(3, "bracket") + partEntry("Violin") + partEntry("Viola") + stop(3) + partEntry("Bassi") + stop(2) + stop(1), parts));
        const column: number = osmd.EngravingRules.GroupBracketColumnDistance * 10;
        for (const system of systems) {
            const shifts: number[] = system.GroupBrackets.map(bracket =>
                (bracket as VexFlowInstrumentBracket).vexflowConnector.x_shift);
            // the outer bracket, the brace, the bracket nested in it
            expect(shifts.map(shift => Math.round(-shift / column))).to.deep.equal([0, 2, 1]);
        }
    });
});
