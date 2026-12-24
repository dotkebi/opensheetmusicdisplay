import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { StaffLine } from "../../../src/MusicalScore/Graphical/StaffLine";
import { GraphicalPedal } from "../../../src/MusicalScore/Graphical/GraphicalPedal";
import { GraphicalOctaveShift } from "../../../src/MusicalScore/Graphical/GraphicalOctaveShift";
import { GraphicalWavyLine } from "../../../src/MusicalScore/Graphical/GraphicalWavyLine";
import { VexFlowVoiceEntry } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowVoiceEntry";
import { VexFlowGraphicalNote } from "../../../src/MusicalScore/Graphical/VexFlow/VexFlowGraphicalNote";

/**
 * Where a symbol was drawn can be read after drawing, for symbols without an own SVG element or reference before:
 * - an accidental is drawn in its own element, class vf-accidental (a cautionary one with its parentheses in a group), kept
 *   with its ink box as the Accidental's attribute "el" and drawnInk, as Articulation.drawnInk;
 * - a single-note tremolo's strokes likewise (class vf-tremolo);
 * - a pedal marking, an octave shift's bracket and a wavy line keep the SVG element they were drawn as in their graphical
 *   object (GraphicalPedal / GraphicalOctaveShift / GraphicalWavyLine.SVGElement), one per staffline they go through.
 * Nothing is drawn differently: only the class and, for a cautionary accidental or a tremolo of several strokes, a group
 * are added.
 */
describe("References to the drawn elements of accidentals, tremolos, pedals, octave shifts and wavy lines", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    afterEach(() => {
        osmd?.clear();
        container?.remove();
    });

    function note(step: string, alter: number, octave: number, extra: string = "", notations: string = ""): string {
        return `<note><pitch><step>${step}</step>${alter ? `<alter>${alter}</alter>` : ""}<octave>${octave}</octave></pitch>` +
            `<duration>2</duration><type>half</type>${extra}${notations ? `<notations>${notations}</notations>` : ""}</note>`;
    }
    function direction(type: string, placement: string = "below"): string {
        return `<direction placement="${placement}"><direction-type>${type}</direction-type></direction>`;
    }

    /** Three measures, a system each: accidentals (plain, cautionary, on a grace note) and a tremolo of 3 strokes in measure
     *  1, a pedal, an 8va and a trill's wavy line from measure 1 to measure 3. The wavy line stops at the second note there:
     *  one that stops at the first note of a system ends in the system before. */
    const score: string = ((): string => {
        const attributes: string = "<attributes><divisions>1</divisions><key><fifths>0</fifths></key>" +
            "<time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>";
        const grace: string = "<note><grace slash=\"yes\"/><pitch><step>F</step><alter>1</alter><octave>4</octave></pitch>" +
            "<type>eighth</type><accidental>sharp</accidental></note>";
        const measure1: string = `<measure number="1">${attributes}` +
            direction("<pedal type=\"start\" line=\"yes\"/>") +
            direction("<octave-shift type=\"down\" size=\"8\"/>", "above") +
            note("C", 1, 5, "<accidental>sharp</accidental>", "<ornaments><trill-mark/><wavy-line type=\"start\"/></ornaments>") +
            grace +
            note("B", -1, 4, "<accidental parentheses=\"yes\">flat</accidental>",
                 "<ornaments><tremolo type=\"single\">3</tremolo></ornaments>") +
            "</measure>";
        const measure2: string = "<measure number=\"2\"><print new-system=\"yes\"/>" +
            note("D", 0, 5, "<accidental>natural</accidental>") + note("E", 0, 5) + "</measure>";
        const measure3: string = "<measure number=\"3\"><print new-system=\"yes\"/>" +
            note("F", 0, 5) +
            direction("<octave-shift type=\"stop\" size=\"8\"/>", "above") +
            direction("<pedal type=\"stop\" line=\"yes\"/>") +
            note("G", 0, 5, "", "<ornaments><wavy-line type=\"stop\"/></ornaments>") + "</measure>";
        return "<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\"><part-list>" +
            "<score-part id=\"P1\"><part-name></part-name></score-part></part-list>" +
            `<part id="P1">${measure1}${measure2}${measure3}</part></score-partwise>`;
    })();

    async function render(backend: string = "svg"): Promise<void> {
        container = TestUtils.getDivElement(document);
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend, newSystemFromXML: true });
        await osmd.load(score);
        osmd.render();
    }

    function staffLines(): StaffLine[] {
        return osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems.flatMap(system => system.StaffLines));
    }

    /** The VexFlow modifiers of the given category of all drawn notes, grace notes included (a grace note is also a
     *  voice entry of its own), each once. */
    function modifiers(category: string): any[] {
        const result: Set<any> = new Set<any>();
        const add: (vfNote: any) => void = (vfNote: any): void => {
            for (const modifier of vfNote?.getModifiers?.() ?? []) {
                if (modifier.getCategory() === category) {
                    result.add(modifier);
                }
                for (const graceNote of modifier.getCategory() === "gracenotegroups" ? modifier.getGraceNotes() : []) {
                    add(graceNote);
                }
            }
        };
        for (const measures of osmd.GraphicSheet.MeasureList) {
            for (const measure of measures) {
                for (const staffEntry of measure?.staffEntries ?? []) {
                    for (const voiceEntry of staffEntry.graphicalVoiceEntries) {
                        add((voiceEntry as VexFlowVoiceEntry).vfStaveNote);
                    }
                }
            }
        }
        return [...result];
    }

    /** The drawn box of an element in SVG user units (the drawing has no transform: px). */
    function box(element: Element): { left: number, top: number, right: number, bottom: number } {
        const bbox: DOMRect = (element as SVGGraphicsElement).getBBox();
        return { left: bbox.x, top: bbox.y, right: bbox.x + bbox.width, bottom: bbox.y + bbox.height };
    }
    function expectInkOf(element: Element, ink: { left: number, top: number, right: number, bottom: number }, what: string): void {
        const drawn: { left: number, top: number, right: number, bottom: number } = box(element);
        for (const side of ["left", "top", "right", "bottom"] as const) {
            expect(Math.abs(drawn[side] - ink[side]), `${what}: drawnInk.${side} ${ink[side]} vs the element's ${drawn[side]}`)
                .to.be.lessThan(0.1);
        }
    }

    it("keeps each accidental's element (class vf-accidental, the parentheses with it) and its ink box", async () => {
        await render();
        const accidentals: any[] = modifiers("accidentals");
        expect(accidentals.length, "accidentals: ♯ C, ♯ F grace note, (♭) B, ♮ D").to.equal(4);
        const elements: Element[] = accidentals.map(accidental => accidental.getAttribute("el"));
        expect(elements.map(element => element?.isConnected), "each accidental's element is in the drawing")
            .to.deep.equal([true, true, true, true]);
        expect(new Set(elements).size, "an element per accidental").to.equal(4);
        expect(Array.from(container.querySelectorAll(".vf-accidental")), "the drawing's vf-accidental elements")
            .to.have.members(elements);
        const cautionary: Element = elements[accidentals.findIndex(accidental => accidental.cautionary)];
        expect(cautionary.tagName, "a cautionary accidental: a group").to.equal("g");
        expect(cautionary.querySelectorAll("path").length, "its parentheses and the flat").to.equal(3);
        for (const element of elements.filter(e => e !== cautionary)) {
            expect(element.tagName, "a plain accidental: its path").to.equal("path");
        }
        accidentals.forEach((accidental, index) => expectInkOf(elements[index], accidental.drawnInk, `accidental ${index}`));
    });

    it("keeps a single-note tremolo's element (class vf-tremolo) and the ink box of its strokes", async () => {
        await render();
        const [tremolo] = modifiers("tremolo");
        const element: Element = tremolo.getAttribute("el");
        expect(element?.isConnected, "the tremolo's element is in the drawing").to.equal(true);
        expect(Array.from(container.querySelectorAll(".vf-tremolo")), "the drawing's vf-tremolo elements").to.deep.equal([element]);
        expect(element.querySelectorAll("path").length, "3 strokes").to.equal(3);
        expectInkOf(element, tremolo.drawnInk, "tremolo");
    });

    it("keeps the element of each staffline's part of a pedal, an octave shift and a wavy line", async () => {
        await render();
        expect(staffLines().length, "systems").to.equal(3);
        const pedals: GraphicalPedal[] = staffLines().flatMap(line => line.Pedals);
        const octaveShifts: GraphicalOctaveShift[] = staffLines().flatMap(line => line.OctaveShifts);
        const wavyLines: GraphicalWavyLine[] = staffLines().flatMap(line => line.WavyLines);
        const drawn: (objects: { SVGElement: Node }[], cls: string) => void = (objects: { SVGElement: Node }[], cls: string): void => {
            expect(objects.length, `${cls}: a part per system`).to.equal(3);
            const elements: Element[] = objects.map(object => object.SVGElement as Element);
            expect(elements.map(element => element?.isConnected && element.classList.contains(cls)), `${cls}: drawn elements`)
                .to.deep.equal([true, true, true]);
            expect(Array.from(container.querySelectorAll(`.${cls}`)), `${cls}: the drawing's elements`).to.deep.equal(elements);
        };
        drawn(pedals, "vf-pedalmarking");
        drawn(octaveShifts, "vf-textbracket");
        drawn(wavyLines, "vf-vibratobracket");
    });

    it("draws with the canvas backend, without elements", async () => {
        await render("canvas");
        expect(modifiers("accidentals").map(accidental => accidental.getAttribute("el")), "accidentals")
            .to.deep.equal([undefined, undefined, undefined, undefined]);
        expect(modifiers("accidentals").every(accidental => accidental.drawnInk.right > accidental.drawnInk.left),
            "accidentals' ink boxes").to.equal(true);
        expect(staffLines().flatMap(line => [...line.Pedals, ...line.OctaveShifts, ...line.WavyLines])
            .map(object => (object as any).SVGElement), "pedals, octave shifts, wavy lines").to.deep.equal(new Array(9).fill(undefined));
    });
});

/**
 * The same for an arpeggio (VexFlow Stroke: its shapes in a group of class vf-stroke, kept as the attribute "el"), a tuplet
 * (its group of class vf-tuplet, kept as "el") and a tremolo between two notes (the elements of its strokes, kept in the
 * graphical note of its second note).
 */
describe("References to the drawn elements of arpeggios, tuplets and tremolos between notes", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;

    afterEach(() => {
        osmd?.clear();
        container?.remove();
    });

    function note(step: string, octave: number, duration: number, type: string, extra: string = "", notations: string = ""): string {
        return `<note>${extra.startsWith("<chord/>") ? "<chord/>" : ""}<pitch><step>${step}</step><octave>${octave}</octave></pitch>` +
            `<duration>${duration}</duration><type>${type}</type>${extra.replace("<chord/>", "")}` +
            `${notations ? `<notations>${notations}</notations>` : ""}</note>`;
    }
    const triplet: string = "<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>";
    const twoNoteTime: string = "<time-modification><actual-notes>2</actual-notes><normal-notes>1</normal-notes></time-modification>";

    /** One measure: an arpeggiated chord C4 E4 G4, an unbeamed eighth triplet with a bracket, a tremolo of 2 strokes between
     *  C5 and E5. */
    const score: string = "<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\"><part-list>" +
        "<score-part id=\"P1\"><part-name></part-name></score-part></part-list><part id=\"P1\"><measure number=\"1\">" +
        "<attributes><divisions>6</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time>" +
        "<clef><sign>G</sign><line>2</line></clef></attributes>" +
        note("C", 4, 6, "quarter", "", "<arpeggiate/>") +
        note("E", 4, 6, "quarter", "<chord/>", "<arpeggiate/>") +
        note("G", 4, 6, "quarter", "<chord/>", "<arpeggiate/>") +
        note("A", 4, 2, "eighth", triplet, "<tuplet type=\"start\" bracket=\"yes\"/>") +
        note("B", 4, 2, "eighth", triplet) +
        note("C", 5, 2, "eighth", triplet, "<tuplet type=\"stop\"/>") +
        note("C", 5, 6, "half", twoNoteTime, "<ornaments><tremolo type=\"start\">2</tremolo></ornaments>") +
        note("E", 5, 6, "half", twoNoteTime, "<ornaments><tremolo type=\"stop\">2</tremolo></ornaments>") +
        "</measure></part></score-partwise>";

    async function render(backend: string = "svg"): Promise<void> {
        container = TestUtils.getDivElement(document);
        osmd = new OpenSheetMusicDisplay(container, { autoResize: false, backend });
        await osmd.load(score);
        osmd.render();
    }

    function measure(): any {
        return osmd.GraphicSheet.MeasureList[0][0];
    }
    function strokes(): any[] {
        return measure().staffEntries.flatMap((staffEntry: any) => staffEntry.graphicalVoiceEntries)
            .flatMap((voiceEntry: VexFlowVoiceEntry) => (voiceEntry.vfStaveNote as any).getModifiers())
            .filter((modifier: any) => modifier.getCategory() === "strokes");
    }
    function tuplets(): any[] {
        const byVoice: { [voiceId: number]: any[] } = measure().vftuplets;
        return Object.values(byVoice).flat().filter(tuplet => tuplet);
    }
    function notes(): VexFlowGraphicalNote[] {
        return measure().staffEntries.flatMap((staffEntry: any) => staffEntry.graphicalVoiceEntries)
            .flatMap((voiceEntry: any) => voiceEntry.notes) as VexFlowGraphicalNote[];
    }

    it("keeps an arpeggio's element (class vf-stroke) around its wavy line", async () => {
        await render();
        const [stroke] = strokes();
        expect(strokes().length, "one arpeggio").to.equal(1);
        const element: Element = stroke.getAttribute("el");
        expect(element?.isConnected, "the arpeggio's element is in the drawing").to.equal(true);
        expect(Array.from(container.querySelectorAll(".vf-stroke")), "the drawing's vf-stroke elements").to.deep.equal([element]);
        const bbox: DOMRect = (element as SVGGraphicsElement).getBBox();
        expect(bbox.y, "reaches the top note").to.be.at.most(stroke.drawn_top_y);
        expect(bbox.y + bbox.height, "and the bottom note").to.be.at.least(stroke.drawn_bot_y);
        expect(Math.abs(bbox.x - (stroke.drawn_x - 4)), "at the stroke's x").to.be.lessThan(3);
    });

    it("keeps a tuplet's element (class vf-tuplet)", async () => {
        await render();
        expect(tuplets().length, "one tuplet").to.equal(1);
        const element: Element = tuplets()[0].getAttribute("el");
        expect(element?.isConnected, "the tuplet's element is in the drawing").to.equal(true);
        expect(Array.from(container.querySelectorAll(".vf-tuplet")), "the drawing's vf-tuplet elements").to.deep.equal([element]);
        expect(element.querySelectorAll("*").length, "its bracket (rectangles) and number").to.be.greaterThan(1);
    });

    it("keeps the elements of a tremolo's strokes between two notes with its second note", async () => {
        await render();
        const withStrokes: VexFlowGraphicalNote[] = notes().filter(gNote => gNote.tremoloBetweenNotesSVGElements.length > 0);
        expect(withStrokes.length, "one note keeps them").to.equal(1);
        expect(withStrokes[0].sourceNote.TremoloInfo.tremoloBetweenNotesStop, "the second note").to.equal(true);
        const elements: Node[] = withStrokes[0].tremoloBetweenNotesSVGElements;
        expect(elements.length, "2 strokes").to.equal(2);
        expect(Array.from(container.querySelectorAll(".osmd-tremolo")), "the drawing's tremolo strokes").to.deep.equal(elements);
    });

    it("draws with the canvas backend, without elements", async () => {
        await render("canvas");
        expect(strokes().map(stroke => stroke.getAttribute("el")), "arpeggio").to.deep.equal([undefined]);
        expect(tuplets().map(tuplet => tuplet.getAttribute("el")), "tuplet").to.deep.equal([undefined]);
        expect(notes().every(gNote => gNote.tremoloBetweenNotesSVGElements.length === 0), "tremolo strokes").to.equal(true);
    });
});
