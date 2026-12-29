import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalContinuousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalContinuousDynamicExpression";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { MusicSystem } from "../../../src/MusicalScore/Graphical/MusicSystem";
import { CrossStaffCurveDrawGeometry, CrossStaffCurveNote } from "../../../src/MusicalScore/Graphical/VexFlow/CrossStaffCurve";

/** Same as osmd-dart test/printed_marks_clearance_test.dart. */
describe("Clearance of tremolo strokes, wedges, tuplet numbers and courtesy signatures", () => {
    const attributes: string = "<attributes><divisions>12</divisions><key><fifths>0</fifths></key><time><beats>2</beats>" +
        "<beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>";
    const score: (body: string, misc?: string) => string = (body: string, misc: string = "") =>
        `<score-partwise version="4.0">${misc}<part-list><score-part id="P1"><part-name>Violin</part-name></score-part></part-list>` +
        `<part id="P1">${body}</part></score-partwise>`;
    const rest: string = "<note><rest/><duration>12</duration><voice>1</voice><type>quarter</type></note>";

    let container: HTMLElement;
    afterEach(() => container?.remove());

    async function render(xml: string, width: number = 900): Promise<OpenSheetMusicDisplay> {
        container = TestUtils.getDivElement(document);
        container.style.width = `${width}px`;
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(container, { autoResize: false, backend: "svg" });
        await osmd.load(xml);
        osmd.render();
        return osmd;
    }
    const systemsOf: (osmd: OpenSheetMusicDisplay) => MusicSystem[] = osmd => osmd.GraphicSheet.MusicPages.flatMap(page => page.MusicSystems);
    const measuresOf: (osmd: OpenSheetMusicDisplay) => GraphicalMeasure[] = osmd => systemsOf(osmd).flatMap(s => s.StaffLines[0].Measures);

    describe("strokes of a tremolo between two chords", () => {
        type TestNote = [step: string, octave: number, accidental?: "flat" | "sharp"];
        function tremolo(stem: string, start: TestNote[], stop: TestNote[], strokes: number): string {
            const chord: (notes: TestNote[], type: string) => string = (notes, type) => notes.map(([step, octave, accidental], i) =>
                `<note>${i > 0 ? "<chord/>" : ""}<pitch><step>${step}</step>` +
                (accidental ? `<alter>${accidental === "flat" ? -1 : 1}</alter>` : "") +
                `<octave>${octave}</octave></pitch><duration>6</duration><voice>1</voice><type>quarter</type>` +
                (accidental ? `<accidental>${accidental}</accidental>` : "") + `<stem>${stem}</stem>` +
                (i > 0 ? "" : `<notations><ornaments><tremolo type="${type}">${strokes}</tremolo></ornaments></notations>`) +
                "</note>").join("");
            return score(`<measure number="1">${attributes}${chord(start, "start")}${chord(stop, "stop")}${rest}</measure>`);
        }
        /** The strokes' box and the box of the second chord's accidental. */
        function ink(osmd: OpenSheetMusicDisplay): { strokes: { right: number, top: number }, accidental: CrossStaffCurveNote["accidentals"][number] } {
            const groups: SVGGElement[] = Array.from(container.querySelectorAll<SVGGElement>("g[id^=\"osmd-trem\"]"));
            expect(groups.length).toBeGreaterThan(0);
            const boxes: DOMRect[] = groups.map(group => group.getBBox());
            const geometry: CrossStaffCurveDrawGeometry = new CrossStaffCurveDrawGeometry(10);
            const accidentals: CrossStaffCurveNote["accidentals"] = measuresOf(osmd).flatMap(m => m.staffEntries)
                .flatMap(e => e.graphicalVoiceEntries).flatMap(e => e.notes).filter(note => !note.sourceNote.isRest())
                .flatMap(note => geometry.note(note)?.accidentals ?? []);
            expect(accidentals.length).toBe(1);
            return {
                strokes: { right: Math.max(...boxes.map(b => b.x + b.width)) / 10, top: Math.min(...boxes.map(b => b.y)) / 10 },
                accidental: accidentals[0],
            };
        }
        // the accidental reaches the strokes' height: a flat of the upper note with the stems up, a sharp of the lower one with
        //   the stems down
        const beside: [string, string, TestNote[], TestNote[]][] = [
            ["stems up, flat at the upper note", "up", [["E", 4], ["G", 4]], [["A", 4], ["C", 5, "flat"]]],
            ["stems down, sharp at the lower note", "down", [["C", 5], ["E", 5]], [["F", 4, "sharp"], ["A", 4]]],
        ];
        for (const [name, stem, start, stop] of beside) {
            for (const strokes of [1, 2, 3]) {
                it(`end before an accidental beside them (${name}, ${strokes})`, async () => {
                    const drawn: ReturnType<typeof ink> = ink(await render(tremolo(stem, start, stop, strokes), 330));
                    expect(drawn.strokes.right).toBeLessThan(drawn.accidental.left - 0.1);
                });
            }
        }

        it("keep their place where the accidental is above them", async () => {
            // F4 and A flat 4 under C5 and E5, stems down: the flat ends above the strokes, which stay centred between the stems
            const drawn: ReturnType<typeof ink> = ink(await render(
                tremolo("down", [["C", 5], ["E", 5]], [["F", 4], ["A", 4, "flat"]], 3), 330));
            expect(drawn.strokes.top).toBeGreaterThan(drawn.accidental.bottom - 0.05);
            expect(drawn.strokes.right).toBeGreaterThan(drawn.accidental.left);
        });
    });

    describe("a wedge ending inside a grace group", () => {
        async function wedge(type: string, dynamic: string): Promise<{ left: number, right: number, y: number }> {
            const grace: string = "<note><grace/><pitch><step>E</step><octave>4</octave></pitch><voice>1</voice><type>16th</type></note>";
            const direction: (content: string) => string = content =>
                `<direction placement="below"><direction-type>${content}</direction-type></direction>`;
            const osmd: OpenSheetMusicDisplay = await render(score(`<measure number="1">${attributes}${direction(`<wedge type="${type}"/>`)}` +
                (dynamic ? direction(`<dynamics><${dynamic}/></dynamics>`) : "") + grace.repeat(7) + direction("<wedge type=\"stop\"/>") + grace +
                "<note><pitch><step>F</step><octave>4</octave></pitch><duration>12</duration><voice>1</voice><type>quarter</type></note>" +
                `${rest}</measure>`));
            const wedges: GraphicalContinuousDynamicExpression[] = [...new Set(systemsOf(osmd).flatMap(s => s.StaffLines)
                .flatMap(line => line.AbstractExpressions))]
                .filter((e): e is GraphicalContinuousDynamicExpression => e instanceof GraphicalContinuousDynamicExpression && !e.IsVerbal);
            expect(wedges.length).toBe(1);
            const xs: number[] = wedges[0].Lines.flatMap(line => [line.Start.x, line.End.x]);
            const ys: number[] = wedges[0].Lines.flatMap(line => [line.Start.y, line.End.y]);
            return { left: Math.min(...xs), right: Math.max(...xs), y: (Math.min(...ys) + Math.max(...ys)) / 2 };
        }

        for (const type of ["crescendo", "diminuendo"]) {
            for (const dynamic of ["p", "mf", "ff", "sf"]) {
                it(`starts after its dynamic, on its row (${type}, ${dynamic})`, async () => {
                    const plain: { left: number, right: number, y: number } = await wedge(type, "");
                    container.remove();
                    const marked: { left: number, right: number, y: number } = await wedge(type, dynamic);
                    expect(marked.left, "it starts right of the dynamic").toBeGreaterThan(plain.left + 0.5);
                    expect(Math.abs(marked.right - plain.right), "it still ends in the grace notes").toBeLessThan(0.6);
                    // the two touched and went to a row 2.5 spaces further down
                    expect(marked.y).toBeLessThan(plain.y + 1.5);
                });
            }
        }
    });

    describe("the number of a tuplet of one written note", () => {
        const oneNote: (tuplet: string, stem?: string) => string = (tuplet, stem = "down") => score(`<measure number="1">${attributes}` +
                "<note><pitch><step>C</step><octave>5</octave></pitch><duration>12</duration><voice>1</voice><type>quarter</type><dot/>" +
                "<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>" +
                `<stem>${stem}</stem><notations>` +
                `<tuplet type="start" number="1" ${tuplet}/><tuplet type="stop" number="1"/><ornaments><tremolo>3</tremolo></ornaments>` +
                `</notations></note>${rest}</measure>`);
        async function numbers(tuplet: string): Promise<number> {
            const osmd: OpenSheetMusicDisplay = await render(oneNote(tuplet));
            return measuresOf(osmd).flatMap(m => Object.values((m as any).vftuplets as { [voiceId: number]: any[] }).flat()).filter(Boolean).length;
        }
        for (const tuplet of ["", "bracket=\"no\"", "bracket=\"yes\"", "bracket=\"no\" show-number=\"actual\""]) {
            it(`is drawn ("${tuplet}")`, async () => {
                expect(await numbers(tuplet)).toBe(1);
            });
        }
        it("stands clear of the stem", async () => {
            const osmd: OpenSheetMusicDisplay = await render(oneNote("bracket=\"yes\"", "up"));
            const measure: GraphicalMeasure = measuresOf(osmd)[0];
            const vftuplet: any = Object.values((measure as any).vftuplets as { [voiceId: number]: any[] }).flat().find(Boolean);
            const tip: number = new CrossStaffCurveDrawGeometry(10).note(measure.staffEntries[0].graphicalVoiceEntries[0].notes[0]).stemTip -
                measure.ParentStaffLine.PositionAndShape.AbsolutePosition.y;
            expect((measure as any).tupletNumberInk(vftuplet).bottom).toBeLessThan(tip - 0.3);
        });
        it("is not drawn with show-number=\"none\"", async () => {
            expect(await numbers("bracket=\"no\" show-number=\"none\"")).toBe(0);
        });
    });

    describe("courtesy signatures at the end of a system", () => {
        /** 24 measures, the key changing at every one from measure 6. */
        function keyChanges(courtesyBreaks: string): string {
            const note: string = "<note><pitch><step>C</step><octave>5</octave></pitch><duration>12</duration><voice>1</voice><type>quarter</type></note>";
            let measures: string = "";
            for (let i: number = 1; i <= 24; i++) {
                measures += `<measure number="${i}">${i === 6 ? "<print new-system=\"yes\"/>" : ""}${i === 1 ? attributes : ""}` +
                    (i >= 6 ? `<attributes><key><fifths>${i % 2 === 1 ? 3 : -2}</fifths></key></attributes>` : "") + `${note.repeat(2)}</measure>`;
            }
            return score(measures, courtesyBreaks ? "<identification><miscellaneous><miscellaneous-field name=\"opusis:courtesy-breaks\">" +
                `${courtesyBreaks}</miscellaneous-field></miscellaneous></identification>` : "");
        }

        for (const breaks of ["", "6"]) {
            it(`are drawn for every change after a break (courtesy-breaks "${breaks}")`, async () => {
                const systems: { first: number, courtesy: boolean }[] = systemsOf(await render(keyChanges(breaks), 500)).map(system => {
                    const measures: GraphicalMeasure[] = system.StaffLines[0].Measures;
                    return {
                        first: measures.find(m => !m.IsExtraGraphicalMeasure).parentSourceMeasure.MeasureNumberXML,
                        courtesy: !!measures[measures.length - 1].IsExtraGraphicalMeasure,
                    };
                });
                expect(systems.length).toBeGreaterThan(3);
                for (let i: number = 0; i + 1 < systems.length; i++) {
                    expect(systems[i].courtesy, `before m${systems[i + 1].first}`).toBe(systems[i + 1].first >= 6);
                }
                expect(systems.some(system => system.first > 6), "a change after a break the field does not name").toBe(true);
                if (breaks) {
                    expect(systems.map(system => system.first)).toContain(6);
                }
            });
        }
    });
});
