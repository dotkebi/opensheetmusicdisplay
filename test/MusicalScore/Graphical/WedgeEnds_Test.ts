import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { GraphicalContinuousDynamicExpression } from "../../../src/MusicalScore/Graphical/GraphicalContinuousDynamicExpression";
import { ContDynamicEnum } from "../../../src/MusicalScore/VoiceData/Expressions/ContinuousExpressions/ContinuousDynamicExpression";
import { GraphicalLine } from "../../../src/MusicalScore/Graphical/GraphicalLine";
import { GraphicalMeasure } from "../../../src/MusicalScore/Graphical/GraphicalMeasure";
import { TestUtils } from "../../Util/TestUtils";

/**
 * Wedge ends (Schumann, Myrthen): a stop read after another voice ends under the last note of the wedge's staff before it,
 * not under the start of the last note read (17 m34: a diminuendo over the second beat was drawn as a short ">" at the
 * measure start, because a held half note in voice 2 was read last); and the second half of a wedge split at a system break
 * keeps its shape when it is aligned with a dynamic (21 m35: its lines crossed into an X).
 * Same as osmd-dart test/wedge_ends_test.dart.
 */
describe("Wedge ends", () => {
    const pianoPart: string = "<part-list><score-part id=\"P1\"><part-name>Piano</part-name></score-part></part-list>";

    function render(xml: string, newSystemFromXml: boolean = false): Promise<OpenSheetMusicDisplay> {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1000px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg", newSystemFromXML: newSystemFromXml });
        return osmd.load(xml).then(() => {
            osmd.render();
            return osmd;
        });
    }

    function stopEntryBorderLeft(measure: GraphicalMeasure, ts: number): number {
        const entry: any = measure.staffEntries.find((se: any) => Math.abs(se.relInMeasureTimestamp.RealValue - ts) < 1e-9);
        return entry.PositionAndShape.BorderLeft;
    }

    function wedges(osmd: OpenSheetMusicDisplay): GraphicalContinuousDynamicExpression[] {
        const result: GraphicalContinuousDynamicExpression[] = [];
        for (const system of osmd.GraphicSheet.MusicPages[0].MusicSystems) {
            for (const staffLine of system.StaffLines) {
                for (const expression of staffLine.AbstractExpressions) {
                    if (expression instanceof GraphicalContinuousDynamicExpression && !expression.IsVerbal && !result.includes(expression)) {
                        result.push(expression);
                    }
                }
            }
        }
        return result;
    }

    function triplet(step: string, octave: number): string {
        return `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch><duration>2</duration><voice>1</voice>` +
            "<type>eighth</type><time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification></note>";
    }
    function above(wedge: string): string {
        return `<direction placement="above"><direction-type>${wedge}</direction-type></direction>`;
    }

    /** 17 m34: two eighth triplets in voice 1 (< on the first, > on the second), a half note in voice 2, and the > stop
     *  after the half note at the end of the measure */
    const stopAfterOtherVoice: string = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">${pianoPart}<part id="P1"><measure number="1">
<attributes><divisions>6</divisions><time><beats>2</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
${above("<wedge type=\"crescendo\" number=\"1\"/>")}${triplet("B", 4)}${triplet("A", 4)}${triplet("C", 5)}
${above("<wedge type=\"stop\" number=\"1\"/>")}${above("<wedge type=\"diminuendo\" number=\"1\"/>")}${triplet("E", 5)}${triplet("C", 5)}${triplet("A", 4)}
<backup><duration>12</duration></backup>
<note><pitch><step>D</step><octave>4</octave></pitch><duration>12</duration><voice>2</voice><type>half</type><stem>down</stem></note>
${above("<wedge type=\"stop\" number=\"1\"/>")}
</measure></part></score-partwise>`;

    it("ends a stop read after another voice under the last note of its staff before it", async () => {
        const osmd: OpenSheetMusicDisplay = await render(stopAfterOtherVoice);
        const all: GraphicalContinuousDynamicExpression[] = wedges(osmd);
        const crescendo: GraphicalContinuousDynamicExpression = all.find(w => w.ContinuousDynamic.DynamicType === ContDynamicEnum.crescendo);
        const diminuendo: GraphicalContinuousDynamicExpression = all.find(w => w.ContinuousDynamic.DynamicType === ContDynamicEnum.diminuendo);
        expect(crescendo).to.not.equal(undefined);
        expect(diminuendo).to.not.equal(undefined);
        // the last triplet eighth (A4) starts at 5/12
        expect(diminuendo.ContinuousDynamic.EndMultiExpression.Timestamp.RealValue).to.be.closeTo(5 / 12, 1e-9);
        const width: (w: GraphicalContinuousDynamicExpression) => number = w =>
            Math.max(...w.Lines.map(l => Math.max(l.Start.x, l.End.x))) - Math.min(...w.Lines.map(l => Math.min(l.Start.x, l.End.x)));
        // as long as the crescendo over the first triplet, not a short ">" at its end
        expect(width(diminuendo)).to.be.greaterThan(0.8 * width(crescendo));
        const crescendoRight: number = Math.max(...crescendo.Lines.map(l => l.End.x));
        expect(Math.min(...diminuendo.Lines.map(l => l.End.x))).to.be.greaterThan(crescendoRight - 0.01);
    });

    /** Parisotti, Martini Piacer d'amor Canto m45 (renderer leftovers 2, decision C-6): a diminuendo over a quarter and an eighth,
     *  stopped at the start of the next quarter. It reaches that quarter (WedgeHorizontalMargin before it), not just part of the
     *  way from the eighth. */
    const stopAtNextNote: string = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">${pianoPart}<part id="P1">
<measure number="1"><attributes><divisions>2</divisions><time><beats>6</beats><beat-type>8</beat-type></time>
<clef><sign>G</sign><line>2</line></clef></attributes>
<direction placement="above"><direction-type><dynamics><mf/></dynamics></direction-type></direction>
<direction placement="above"><direction-type><wedge type="crescendo" number="2"/></direction-type></direction>
<note><pitch><step>A</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice><type>quarter</type></note>
<note><pitch><step>A</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice><type>quarter</type></note>
<note><pitch><step>A</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice><type>quarter</type></note>
<direction placement="above"><direction-type><wedge type="stop" number="2"/></direction-type></direction>
</measure>
<measure number="2">
<direction placement="above"><direction-type><wedge type="diminuendo" number="1"/></direction-type></direction>
<note><pitch><step>A</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice><type>quarter</type></note>
<note><pitch><step>A</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>eighth</type></note>
<direction placement="above"><direction-type><wedge type="stop" number="1"/></direction-type></direction>
<note><pitch><step>A</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice><type>quarter</type></note>
<note><pitch><step>A</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>eighth</type></note>
</measure></part></score-partwise>`;

    it("reaches the note a stop is written at, a margin before it", async () => {
        const osmd: OpenSheetMusicDisplay = await render(stopAtNextNote);
        const diminuendo: GraphicalContinuousDynamicExpression = wedges(osmd).find(w => w.ContinuousDynamic.DynamicType === ContDynamicEnum.diminuendo);
        expect(diminuendo).to.not.equal(undefined);
        const measure: GraphicalMeasure = osmd.GraphicSheet.MeasureList[1][0];
        const noteX: (ts: number) => number = (ts: number): number => {
            const entry: any = measure.staffEntries.find((se: any) => Math.abs(se.relInMeasureTimestamp.RealValue - ts) < 1e-9);
            return measure.PositionAndShape.RelativePosition.x + entry.PositionAndShape.RelativePosition.x;
        };
        const end: number = Math.max(...diminuendo.Lines.map((l: GraphicalLine) => Math.max(l.Start.x, l.End.x)));
        // the left border of the quarter at the stop, WedgeHorizontalMargin before it (not 1/WedgeEndDistanceBetweenTimestampsFactor
        //   of the way from the eighth)
        const stopLeft: number = noteX(3 / 8) + stopEntryBorderLeft(measure, 3 / 8);
        expect(end, `end ${end}, stop note's left border ${stopLeft}`).to.be.closeTo(stopLeft - osmd.EngravingRules.WedgeHorizontalMargin, 0.05);
    });

    /** Parisotti, Martini Piacer d'amor Canto m44-46 with its lyrics (test_wedge_stop_at_note_aligned.musicxml): the crescendo to
     *  the barline and the diminuendo stopped at the third note of the next measure are close enough to be aligned as a group
     *  (DynamicExpressionMaxDistance). The alignment squeezed each wedge by its neighbour's "overlap" even when that was a gap
     *  wider than DynamicExpressionSpacer, and a negative value moved the other end: the diminuendo lost 2.9 of its length and
     *  the crescendo 1.4 at its start (renderer leftovers 2, decision C-6). */
    it("keeps the length of wedges aligned with a neighbour across a gap", async () => {
        const div: HTMLElement = TestUtils.getDivElement(document);
        div.style.width = "1000px";
        const osmd: OpenSheetMusicDisplay = new OpenSheetMusicDisplay(div, { autoResize: false, backend: "svg" });
        await osmd.load(TestUtils.getScore("test_wedge_stop_at_note_aligned.musicxml"));
        osmd.render();
        const all: GraphicalContinuousDynamicExpression[] = wedges(osmd);
        const right: (w: GraphicalContinuousDynamicExpression) => number = w => Math.max(...w.Lines.map(l => Math.max(l.Start.x, l.End.x)));
        const left: (w: GraphicalContinuousDynamicExpression) => number = w => Math.min(...w.Lines.map(l => Math.min(l.Start.x, l.End.x)));
        const crescendo: GraphicalContinuousDynamicExpression = all.find(w => w.ContinuousDynamic.DynamicType === ContDynamicEnum.crescendo);
        // m45's diminuendo (the second measure of the extract; m46 has another)
        const second: any = osmd.GraphicSheet.MeasureList[1][0].parentSourceMeasure;
        const diminuendo: GraphicalContinuousDynamicExpression = all.find(w =>
            w.ContinuousDynamic.DynamicType === ContDynamicEnum.diminuendo && w.ContinuousDynamic.StartMultiExpression.SourceMeasureParent === second);
        const measure: GraphicalMeasure = osmd.GraphicSheet.MeasureList[1][0];
        const entry: any = measure.staffEntries.find((se: any) => Math.abs(se.relInMeasureTimestamp.RealValue - 3 / 8) < 1e-9);
        const stopLeft: number = measure.PositionAndShape.RelativePosition.x + entry.PositionAndShape.RelativePosition.x +
            entry.PositionAndShape.BorderLeft;
        expect(right(diminuendo), "the diminuendo reaches the stop note").to.be.closeTo(stopLeft - osmd.EngravingRules.WedgeHorizontalMargin, 0.05);
        // the crescendo ends at the barline, WedgeHorizontalMargin before it
        const barline: number = osmd.GraphicSheet.MeasureList[0][0].PositionAndShape.RelativePosition.x +
            osmd.GraphicSheet.MeasureList[0][0].PositionAndShape.Size.width;
        expect(right(crescendo), "the crescendo ends at the barline").to.be.closeTo(barline - osmd.EngravingRules.WedgeHorizontalMargin, 0.05);
        expect(left(diminuendo) - right(crescendo), "the gap between them").to.be.greaterThan(osmd.EngravingRules.DynamicExpressionSpacer);
    });

    /** 21 m34-35 (the stop moved after the first note of the next system: a stop at the measure start ends the wedge at the
     *  barline, see WedgeOffset_Test.ts): a crescendo from the last eighth of a system over the first note of the next,
     *  which continues with a short crescendo into pp, so the split second half is aligned with the pp */
    const splitCrescendoBeforePp: string = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">${pianoPart}<part id="P1">
<measure number="1"><attributes><divisions>2</divisions><time><beats>3</beats><beat-type>4</beat-type></time>
<clef><sign>G</sign><line>2</line></clef></attributes>
<note><pitch><step>A</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice><type>quarter</type></note>
<note><pitch><step>A</step><octave>4</octave></pitch><duration>3</duration><voice>1</voice><type>quarter</type><dot/></note>
<direction placement="below"><direction-type><wedge type="crescendo" number="3"/></direction-type></direction>
<note><pitch><step>E</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>eighth</type></note>
</measure>
<measure number="2"><print new-system="yes"/>
<note><pitch><step>A</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice><type>quarter</type></note>
<direction placement="below"><direction-type><wedge type="stop" number="3"/></direction-type></direction>
<direction placement="below"><direction-type><wedge type="crescendo" number="7"/></direction-type></direction>
<note><rest/><duration>1</duration><voice>1</voice><type>eighth</type></note>
<direction placement="below"><direction-type><dynamics><pp/></dynamics></direction-type></direction>
<direction placement="below"><direction-type><wedge type="stop" number="7"/></direction-type></direction>
<note><pitch><step>A</step><octave>3</octave></pitch><duration>3</duration><voice>1</voice><type>quarter</type><dot/></note>
<note><chord/><pitch><step>E</step><octave>4</octave></pitch><duration>3</duration><voice>1</voice><type>quarter</type><dot/></note>
</measure></part></score-partwise>`;

    const bracketed: string = splitCrescendoBeforePp
        .replace('<direction placement="below"><direction-type><wedge type="crescendo" number="3"/></direction-type></direction>',
                 '<direction placement="below"><direction-type><words>(</words></direction-type><offset>0</offset></direction>' + '$&')
        .replace('<direction placement="below"><direction-type><wedge type="stop" number="3"/></direction-type></direction>',
                 '$&' + '<direction placement="below"><direction-type><words>)</words></direction-type></direction>');

    it("draws editorial parentheses only at the original ends, including an explicit zero offset", async () => {
        for (const split of [false, true]) {
            const osmd: OpenSheetMusicDisplay = await render(bracketed, split);
            const parts: GraphicalContinuousDynamicExpression[] = wedges(osmd).filter(w => w.ContinuousDynamic.NumberXml === 3);
            expect(parts.map(w => w.wedgeBrackets)).to.deep.equal(split ? [1, 2] : [3]);
        }
    });

    it("leaves a parenthesis at a different time independent of the wedge", async () => {
        const osmd: OpenSheetMusicDisplay = await render(bracketed.replace("<offset>0</offset>", "<offset>1</offset>"));
        expect(wedges(osmd).find(w => w.ContinuousDynamic.NumberXml === 3).wedgeBrackets).to.equal(2);
    });

    it("keeps the shape of a split wedge's second half when it is aligned", async () => {
        const osmd: OpenSheetMusicDisplay = await render(splitCrescendoBeforePp, true);
        expect(osmd.GraphicSheet.MusicPages[0].MusicSystems.length).to.equal(2);
        const halves: GraphicalContinuousDynamicExpression[] = wedges(osmd).filter(w =>
            w.ContinuousDynamic.NumberXml === 3 && w.ParentStaffLine.ParentMusicSystem === osmd.GraphicSheet.MusicPages[0].MusicSystems[1]);
        expect(halves.length).to.equal(1);
        const [upper, lower]: GraphicalLine[] = halves[0].Lines;
        // a crescendo opening: both lines start at the same x, the upper one above the lower one, and they widen
        expect(upper.Start.x).to.be.closeTo(lower.Start.x, 1e-6);
        expect(upper.End.x).to.be.closeTo(lower.End.x, 1e-6);
        expect(upper.Start.y).to.be.lessThan(lower.Start.y);
        expect(lower.Start.y - upper.Start.y).to.be.lessThan(lower.End.y - upper.End.y);
        expect((upper.Start.y + lower.Start.y) / 2).to.be.closeTo((upper.End.y + lower.End.y) / 2, 1e-6);
    });

    /** Zingarella Canto m62: "cres." on the second eighth (beat 1.5), the crescendo wedge starting on the fourth eighth
     *  (beat 1.75, a start with <offset>) and its stop at the start of m64. The reader read the wedge before the words and,
     *  taking the last multi expression for an open verbal dynamic, closed the wedge at the words: a 2-space stub. */
    const wedgeAfterCresWords: string = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Canto</part-name></score-part></part-list><part id="P1">
<measure number="1">
<attributes><divisions>4</divisions><time><beats>2</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
<direction placement="above"><direction-type><wedge type="crescendo" number="1"/></direction-type><offset>3</offset></direction>
<note><pitch><step>A</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice><type>eighth</type></note>
<direction placement="above"><direction-type><words>cres.</words></direction-type></direction>
<note><pitch><step>B</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice><type>eighth</type></note>
<note><pitch><step>C</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><type>eighth</type></note>
<note><pitch><step>D</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><type>eighth</type></note>
</measure>
<measure number="2">
<note><pitch><step>E</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><type>eighth</type></note>
<note><pitch><step>D</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><type>eighth</type></note>
<note><pitch><step>C</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><type>eighth</type></note>
<note><pitch><step>B</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice><type>eighth</type></note>
</measure>
<measure number="3">
<direction placement="above"><direction-type><wedge type="stop" number="1"/></direction-type></direction>
<direction placement="above"><direction-type><dynamics><f/></dynamics></direction-type></direction>
<note><pitch><step>A</step><octave>4</octave></pitch><duration>8</duration><voice>1</voice><type>half</type></note>
</measure></part></score-partwise>`;

    it("keeps the stop of a wedge read before a crescendo word at an earlier time", async () => {
        const osmd: OpenSheetMusicDisplay = await render(wedgeAfterCresWords);
        const all: GraphicalContinuousDynamicExpression[] = wedges(osmd);
        expect(all.length).to.equal(1);
        const wedge: GraphicalContinuousDynamicExpression = all[0];
        const xs: number[] = wedge.Lines.flatMap((l) => [l.Start.x, l.End.x]);
        const m2: GraphicalMeasure = osmd.GraphicSheet.MeasureList[1][0];
        expect(Math.min(...xs), "starts before m2").to.be.lessThan(m2.PositionAndShape.RelativePosition.x);
        expect(Math.max(...xs), "reaches the end of m2").to.be.greaterThan(
            m2.PositionAndShape.RelativePosition.x + m2.PositionAndShape.Size.width * 0.9);
        // (its stop at the start of m3 ends it at the end of m2, see WedgeOffset_Test)
        expect(wedge.ContinuousDynamic.EndMultiExpression.SourceMeasureParent.MeasureNumber).to.equal(2);
    });
    /** Parisotti, Piccinni Notte dea del mistero, score Canto m34 (P26-H3): a crescendo over a dotted half, its stop at the end of
     *  the measure (an offset, so the end is read at the start), in the first measure of a system with the next note in the next
     *  system. The next note's x is one in that system: the wedge ended near its start and was drawn at WedgeMinLength. It goes
     *  to the end of its measure. */
    const nextNoteInNextSystem: string = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">${pianoPart}<part id="P1">
<measure number="1"><attributes><divisions>2</divisions><key><fifths>0</fifths></key><time><beats>3</beats><beat-type>4</beat-type></time>
<clef><sign>G</sign><line>2</line></clef></attributes>
<note><pitch><step>E</step><octave>5</octave></pitch><duration>6</duration><voice>1</voice><type>half</type><dot/></note></measure>
<measure number="2"><print new-system="yes"/>
<direction placement="above"><direction-type><wedge type="crescendo" number="1"/></direction-type><offset>0</offset></direction>
<direction placement="above"><direction-type><wedge type="stop" number="1"/></direction-type><offset>6</offset></direction>
<note><pitch><step>C</step><octave>5</octave></pitch><duration>6</duration><voice>1</voice><type>half</type><dot/></note></measure>
<measure number="3"><print new-system="yes"/><attributes><key><fifths>6</fifths></key></attributes>
<note><pitch><step>C</step><alter>1</alter><octave>5</octave></pitch><duration>6</duration><voice>1</voice><type>half</type><dot/></note></measure>
</part></score-partwise>`;

    it("goes to the end of its measure when the next note is in the next system", async () => {
        const osmd: OpenSheetMusicDisplay = await render(nextNoteInNextSystem, true);
        const crescendo: GraphicalContinuousDynamicExpression = wedges(osmd).find(w => w.ContinuousDynamic.DynamicType === ContDynamicEnum.crescendo);
        expect(crescendo).to.not.equal(undefined);
        const measure: GraphicalMeasure = osmd.GraphicSheet.MeasureList[1][0];
        const nextMeasure: GraphicalMeasure = osmd.GraphicSheet.MeasureList[2][0];
        expect(measure.ParentStaffLine.ParentMusicSystem).to.not.equal(nextMeasure.ParentStaffLine.ParentMusicSystem);
        const left: number = Math.min(...crescendo.Lines.map((l: GraphicalLine) => Math.min(l.Start.x, l.End.x)));
        const right: number = Math.max(...crescendo.Lines.map((l: GraphicalLine) => Math.max(l.Start.x, l.End.x)));
        const measureEnd: number = measure.PositionAndShape.RelativePosition.x + measure.PositionAndShape.BorderRight;
        expect(right - left, `length ${right - left}, measure width ${measure.PositionAndShape.Size.width}`)
            .to.be.greaterThan(measure.PositionAndShape.Size.width / 2);
        expect(right).to.be.closeTo(measureEnd - osmd.EngravingRules.WedgeHorizontalMargin, 0.05);
    });
});
