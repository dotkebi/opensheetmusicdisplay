import { InstantaneousTempoExpression } from "../../../../src/MusicalScore/VoiceData/Expressions/InstantaneousTempoExpression";
import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { TestUtils } from "../../../Util/TestUtils";

describe("Tempo state", (): void => {
    let container: HTMLElement;

    beforeEach((): void => {
        container = TestUtils.getDivElement(document);
    });

    afterEach((): void => {
        container.remove();
    });

    async function tempoState(filename: string): Promise<{ bpms: number[], metronomeBpms: number[] }> {
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(TestUtils.getScore(filename));
        osmd.render();
        osmd.cursor.show();
        osmd.cursor.reset();
        const bpms: number[] = [];
        while (!osmd.cursor.Iterator.EndReached) {
            bpms.push(osmd.cursor.Iterator.CurrentBpm);
            osmd.cursor.next();
        }
        const metronomeBpms: number[] = osmd.Sheet.TimestampSortedTempoExpressionsList
            .map(expression => expression.InstantaneousTempo)
            .filter(expression => expression?.isMetronomeMark)
            .map(expression => expression.TempoInBpm);
        return { bpms, metronomeBpms };
    }

    it("changes the tempo at metric modulations and keeps it through a tempo word and a swing mark", async (): Promise<void> => {
        const state: { bpms: number[], metronomeBpms: number[] } = await tempoState("test_tempo_state.musicxml");
        // quarter = dotted quarter in m3: the new dotted quarter lasts as long as the old quarter, 96 * 1.5 = 144.
        // dotted quarter = quarter in m5 (written with two beat units): back to 144 * 2 / 3 = 96. The swing mark in m6 keeps it.
        expect(state.bpms).to.deep.equal([60, 96, 144, 144, 96, 96]);
        expect(state.metronomeBpms).to.deep.equal([60, 96, 144, 96, 96]);
    });

    it("keeps a defined tempo for an initial swing mark", async (): Promise<void> => {
        const state: { bpms: number[], metronomeBpms: number[] } = await tempoState("test_tempo_state_start_fallback.musicxml");
        expect(state.bpms).to.have.lengthOf(2);
        expect(state.bpms[0]).to.be.greaterThan(0);
        expect(state.bpms[1]).to.equal(state.bpms[0]);
        expect(state.metronomeBpms).to.deep.equal([state.bpms[0]]);
    });

    it("keeps a defined tempo when the first swing mark follows an unmarked measure", async (): Promise<void> => {
        const state: { bpms: number[], metronomeBpms: number[] } = await tempoState("test_tempo_state_delayed_equation.musicxml");
        expect(state.bpms).to.have.lengthOf(2);
        expect(state.bpms[0]).to.be.greaterThan(0);
        expect(state.bpms[1]).to.equal(state.bpms[0]);
        expect(state.metronomeBpms).to.deep.equal([state.bpms[0]]);
    });

    /** Two measures of one whole note in time beats/beatType, with the directions written before each note. */
    function twoMeasures(beats: number, beatType: number, first: string, second: string): string {
        const measure: (n: number, directions: string) => string = (n, directions) => `<measure number="${n}">` +
            (n === 1 ? `<attributes><divisions>1</divisions><time><beats>${beats}</beats><beat-type>${beatType}</beat-type></time>` +
                "<clef><sign>G</sign><line>2</line></clef></attributes>" : "") +
            `${directions}<note><pitch><step>C</step><octave>5</octave></pitch><duration>${beats * 4 / beatType}</duration>` +
            "<type>whole</type></note></measure>";
        return "<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\"><part-list><score-part id=\"P1\">" +
            `<part-name>Flute</part-name></score-part></part-list><part id="P1">${measure(1, first)}${measure(2, second)}</part></score-partwise>`;
    }

    function metronome(beatUnit: string, dot: boolean, perMinute: number): string {
        return `<direction placement="above"><direction-type><metronome><beat-unit>${beatUnit}</beat-unit>` +
            `${dot ? "<beat-unit-dot/>" : ""}<per-minute>${perMinute}</per-minute></metronome></direction-type></direction>`;
    }

    async function measureBpms(xml: string): Promise<{ bpms: number[], osmd: OpenSheetMusicDisplay }> {
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(container);
        await osmd.load(xml);
        const bpms: number[] = [];
        const iterator: any = osmd.Sheet.MusicPartManager.getIterator();
        while (!iterator.EndReached) {
            bpms.push(iterator.CurrentBpm);
            iterator.moveToNext();
        }
        return { bpms, osmd };
    }

    it("keeps the tempo in force at a word that only qualifies it (poco rit.), as osmd-dart", async (): Promise<void> => {
        const words: string = "<direction placement=\"above\"><direction-type><words>poco rit.</words></direction-type></direction>";
        const { bpms, osmd } = await measureBpms(twoMeasures(4, 4, metronome("quarter", false, 120), words));
        const addon: any = osmd.Sheet.TimestampSortedTempoExpressionsList[1].InstantaneousTempo;
        expect(addon.Label).to.equal("poco rit.");
        // the default for its missing InstTempo, 60, played the rest of the piece at 60 BPM
        expect(addon.TempoInBpm).to.equal(120);
        expect(bpms).to.deep.equal([120, 120]);
    });

    it("starts a score with no tempo at its start at Moderato 106, kept by a first qualifying word, as osmd-dart", async (): Promise<void> => {
        const words: string = "<direction placement=\"above\"><direction-type><words>A tempo giusto.</words></direction-type></direction>";
        const { bpms, osmd } = await measureBpms(twoMeasures(4, 4, "", words));
        expect(osmd.Sheet.getExpressionsStartTempoInBPM()).to.equal(106);
        expect(osmd.Sheet.TimestampSortedTempoExpressionsList[0].InstantaneousTempo.TempoInBpm).to.equal(106);
        expect(bpms).to.deep.equal([106, 106]);
    });

    it("plays a metronome mark without <sound tempo> in quarter notes per minute, as osmd-dart", async (): Promise<void> => {
        const dotted: { bpms: number[], osmd: OpenSheetMusicDisplay } =
            await measureBpms(twoMeasures(12, 8, metronome("quarter", true, 126), ""));
        // dotted quarter = 126 is 189 quarter notes per minute; the printed mark keeps 126
        expect(dotted.bpms).to.deep.equal([189, 189]);
        expect(dotted.osmd.Sheet.TimestampSortedTempoExpressionsList[0].InstantaneousTempo.TempoInBpm).to.equal(126);
        const eighth: { bpms: number[], osmd: OpenSheetMusicDisplay } =
            await measureBpms(twoMeasures(4, 4, metronome("eighth", false, 88), ""));
        expect(eighth.bpms).to.deep.equal([44, 44]);
        const quarter: { bpms: number[], osmd: OpenSheetMusicDisplay } =
            await measureBpms(twoMeasures(4, 4, metronome("quarter", false, 96), ""));
        expect(quarter.bpms).to.deep.equal([96, 96]);
    });

    function tempoWords(text: string, sound: string = ""): string {
        return `<direction placement="above"><direction-type><words font-style="italic">${text}</words></direction-type>${sound}</direction>`;
    }

    // same cases as osmd-dart test/punctuated_tempo_words_test.dart
    it("plays tempo words with punctuation after them, and still draws them as plain words", async (): Promise<void> => {
        const cases: [string, string, number[]][] = [
            [tempoWords("Lento."), "", [48, 48]],
            [metronome("quarter", false, 120), tempoWords("Allegro,"), [120, 130]],
            [tempoWords("Presto.") + tempoWords("Presto."), tempoWords("a tempo."), [184, 184]],
            [metronome("quarter", false, 96) + tempoWords("Presto."), "", [96, 96]], // the metronome mark gives the tempo
            [tempoWords("Lento.", "<sound tempo=\"40\"/>"), "", [40, 40]],
            [metronome("quarter", false, 120), tempoWords("animato."), [120, 120]], // lower case: within a phrase
            [metronome("quarter", false, 120), tempoWords("Tranquillo."), [120, 108]], // a calmer section
        ];
        for (const [first, second, expected] of cases) {
            const { bpms, osmd } = await measureBpms(twoMeasures(4, 4, first, second));
            expect(bpms, first + second).to.deep.equal(expected);
            const drawnAsTempo: string[] = osmd.Sheet.SourceMeasures.flatMap(measure => measure.TempoExpressions)
                .flatMap(expression => expression.EntriesList).map(entry => entry.label).filter(label => /^(?!Tranq).*[.,]$/.test(label));
            // (words with a <sound tempo> are tempo words, as before)
            expect(drawnAsTempo).to.deep.equal(first.includes("<sound") ? ["Lento."] : []);
        }
        const threeTempos: string = twoMeasures(4, 4, metronome("quarter", false, 120), tempoWords("Lento."))
            .replace("</part>", `<measure number="3">${tempoWords("Tempo I.")}<note><rest measure="yes"/><duration>4</duration></note></measure></part>`);
        expect((await measureBpms(threeTempos)).bpms).to.deep.equal([120, 48, 120]);
    });

    it("keeps the tempo at \"vite\" after the start of a measure (Zigeunerweisen m23)", async (): Promise<void> => {
        const xml: (text: string) => string = text => twoMeasures(4, 4, metronome("quarter", false, 48), "").replace("</note></measure><measure",
            `</note>${tempoWords(text)}<note><rest/><duration>1</duration><type>quarter</type></note></measure><measure`);
        expect((await measureBpms(xml("vite"))).bpms).to.deep.equal([48, 48, 48]);
        expect((await measureBpms(xml("(pas trop vite)"))).bpms).to.deep.equal([48, 48, 48]);
        expect((await measureBpms(xml("Vite"))).bpms[1]).to.be.greaterThan(48);
        expect((await measureBpms(twoMeasures(4, 4, metronome("quarter", false, 48), tempoWords("vite")))).bpms[1]).to.be.greaterThan(48);
    });

    // same cases as osmd-dart test/relative_tempo_words_test.dart
    it("reads how much a comparing word changes the tempo", (): void => {
        const cases: [string, number][] = [
            ["più largo", 0.85], ["poco più lento", 0.85], ["Meno mosso; espressivo", 0.85], ["un poco meno mosso", 0.85], ["Un po’ meno mosso", 0.85],
            ["Meno, quasi lento", 0.85], ["Un peu plus lent.", 0.85], ["Plus lent", 0.85], ["Langsamer.", 0.85], ["moins vite", 0.85],
            ["VAR. 2 — Più lento", 0.85], ["Un poco meno Allegro", 0.85],
            ["Molto meno", 0.7], ["molto meno mosso", 0.7], ["Beaucoup plus lent.", 0.7],
            ["Più mosso agitato", 1.15], ["più vivo", 1.15], ["Più Allegro", 1.15], ["Piu mosso.", 1.15], ["Schneller.", 1.15], ["Plus vite", 1.15],
            ["Etwas bewegter", 1.15], ["meno lento", 1.15], ["Molto più vivo", 1.3],
            ["Tranquillo", 0.9], ["Tranquillo.", 0.9], ["Più tranquillo", 0.9], ["poco più tranquillo", 0.9], ["molto più tranquillo", 0.9], ["più calmo", 0.9], ["Più sostenuto", 0.9],
            ["più moderato", 0.9], ["ruhiger", 0.9], ["Etwas ruhiger.", 0.9], ["noch ruhiger", 0.9], ["breiter", 0.9], ["etwas breiter", 0.9],
            ["plus large", 0.9], ["un peu plus calme", 0.9], ["Più animato", 1.1], ["un poco più animato", 1.1], ["più agitato", 1.1],
            ["Un peu plus animé", 1.1], ["Plus animé encore", 1.1], ["Poco più", 1.15], ["Un poco più.", 1.15], ["un poco meno", 0.85],
            // little by little
            ["poco a poco animato", 1.1], ["Poco a poco un poco più animato.", 1.1], ["sempre più animato e cresc.", 1.1],
            ["sempre più agitato", 1.1], ["animato poco a poco", 1.1], ["peu à peu animé", 1.1], ["sempre piu vivo", 1.15],
            ["sempre più vivo", 1.15], ["sempre più allegro", 1.15], ["poco a poco più mosso", 1.15], ["nach und nach schneller", 1.15],
            ["Nach und nach bewegter.", 1.15], ["immer schneller", 1.15],
        ];
        for (const [text, factor] of cases) {
            expect(InstantaneousTempoExpression.relativeTempoFactor(text), text).to.equal(factor);
        }
        for (const text of ["meno f", "meno", "poco meno", "un poco meno f", "più", "Più", "più f", "più cresc.", "poco più", "Poco più f",
            "Poco più energico", "tranquillo", "Tranquillo e cantabile", "Tranquillamente", "Calmo", "molto tranquillo", "etwas breit", "Animato", "un peu animé", "largamente", "Più largamente",
            "un peu plus largement", "poco a poco più tranquillo", "immer ruhiger", "ruhiger werden", "più calmando",
            "poco a poco più lento", "poco a poco", "sempre più", "sempre più f", "sempre più cresc.", "sempre animato", "animato sempre",
            "poco a poco cresc.", "cresc. poco a poco", "poco a poco accel.", "nach und nach langsamer", "immer langsamer", "immer lebhaft",
            "schneller", "Langsamer werdend", "schneller und schneller", "Lento",
            "a tempo ma più lento che Tempo I.", "Più mosso (Moderato come primo)", "Più lento, quarter = 84", "più lentamente", "", undefined]) {
            expect(InstantaneousTempoExpression.relativeTempoFactor(text), text).to.equal(undefined);
        }
        expect(InstantaneousTempoExpression.relativeTempoFactor("meno", true)).to.equal(0.85);
        expect(InstantaneousTempoExpression.relativeTempoFactor("meno f", true)).to.equal(undefined);
    });

    it("changes the tempo in force by a comparing word, and returns from it at \"a tempo\"", async (): Promise<void> => {
        const play: (...directions: string[]) => Promise<number[]> = async (...directions) => {
            const more: string = directions.slice(2).map((direction, index) => `<measure number="${index + 3}">${direction}` +
                "<note><rest measure=\"yes\"/><duration>4</duration></note></measure>").join("");
            const { bpms } = await measureBpms(twoMeasures(4, 4, directions[0], directions[1]).replace("</part>", more + "</part>"));
            return bpms.map(bpm => Math.round(bpm * 1000) / 1000);
        };
        const start: string = metronome("quarter", false, 100);
        expect(await play(start, tempoWords("più largo"), tempoWords("a tempo"))).to.deep.equal([100, 85, 100]);
        expect(await play(start, tempoWords("Più mosso.") + tempoWords("Più mosso."), tempoWords("a tempo, con moto."))).to.deep.equal([100, 115, 100]);
        expect(await play(start, tempoWords("Molto meno"), tempoWords("Molto più vivo"))).to.deep.equal([100, 70, 91]);
        expect(await play(start, tempoWords("meno mosso"), tempoWords("meno f"))).to.deep.equal([100, 85, 85]);
        // a metronome mark with the word gives the tempo, also to the next comparing word
        expect(await play(start, tempoWords("Più lento") + metronome("quarter", false, 60), tempoWords("Più mosso"))).to.deep.equal([100, 60, 69]);
        expect(await play(start, metronome("quarter", false, 60) + tempoWords("Più lento"), tempoWords("Più mosso"))).to.deep.equal([100, 60, 69]);
        expect(await play(start, tempoWords("Più lento", "<sound tempo=\"70\"/>"), "")).to.deep.equal([100, 70, 70]);
        // another part's copy a beat later doesn't slow down twice
        const twice: string = tempoWords("Più lento") + "<note><rest/><duration>1</duration></note>" + tempoWords("Più lento");
        expect((await play(start, twice, "")).slice(-1)).to.deep.equal([85]);
        expect(await play(tempoWords("Andte religioso."), "")).to.deep.equal(await play(tempoWords("Andante"), ""));
        // the same words again while they are in force change nothing; others add up
        expect(await play(start, tempoWords("poco più lento."), tempoWords("poco più lento."), tempoWords("più largo"))).to.deep.equal([100, 85, 85, 72.25]);
        // returns that are no tempo words of their own
        expect(await play(start, tempoWords("poco più lento."), tempoWords("1º tempo."), tempoWords("poco più lento."), tempoWords("Tempo I°")))
            .to.deep.equal([100, 85, 100, 85, 100]);
        expect(await play(start, tempoWords("Più moto"), tempoWords("Più mosso"), tempoWords("[Tempo I]"))).to.deep.equal([100, 115, 132.25, 100]);
        expect(await play(start, tempoWords("Più moto"), tempoWords("Più tranquillo"), tempoWords("Più mosso"), tempoWords("In tempo")))
            .to.deep.equal([100, 115, 100, 115, 100]);
        // "Più tranquillo" without a faster tempo to end: a little slower; "Plus animé" ends that and "Più lento"
        expect(await play(start, tempoWords("Più lento"), tempoWords("Più tranquillo"), tempoWords("Plus animé")))
            .to.deep.equal([100, 85, 76.5, 100]);
        expect(await play(start, tempoWords("Più lento"), tempoWords("Più animato"))).to.deep.equal([100, 85, 100]); // no Animato (112)
        expect(await play(start, tempoWords("Più animato"), tempoWords("più tranquillo"), tempoWords("a tempo"))).to.deep.equal([100, 110, 100, 100]);
        expect(await play(start, tempoWords("più tranquillo"), tempoWords("più tranquillo"), tempoWords("a tempo"))).to.deep.equal([100, 90, 90, 100]);
        expect(await play(start, tempoWords("tranquillo"), tempoWords("ruhiger"), "")).to.deep.equal([100, 100, 90, 90]);
        // "Tranquillo." alone is a calmer section, to which "a tempo" returns after a rit. (Wieniawski, Scherzo-Tarantelle m141-355)
        expect(await play(start, tempoWords("Tranquillo."), tempoWords("ritard."), tempoWords("a tempo") + tempoWords("Cantabile."), tempoWords("Tempo I.")))
            .to.deep.equal([100, 90, 90, 90, 100]);
        expect(await play(start, tempoWords("più largo"), tempoWords("Tranquillo"), tempoWords("a tempo"))).to.deep.equal([100, 85, 76.5, 100]);
        expect(await play(start, tempoWords("Più mosso"), tempoWords("Tranquillo"))).to.deep.equal([100, 115, 100]);
        expect(await play(start, tempoWords("Tranquillo") + metronome("quarter", false, 80), "")).to.deep.equal([100, 80, 80]);
        expect(await play(start, tempoWords("Tranquillo", "<sound tempo=\"76\"/>"), "")).to.deep.equal([100, 76, 76]);
        // the same words again, or another part's copy a beat later, don't slow down after they ended a faster tempo
        expect(await play(start, tempoWords("Più mosso"), tempoWords("Più tranquillo"), tempoWords("Più tranquillo"))).to.deep.equal([100, 115, 100, 100]);
        const calmer: string = tempoWords("più tranquillo") + "<note><rest/><duration>1</duration></note>" + tempoWords("più tranquillo");
        expect((await play(start, tempoWords("Più mosso"), calmer, "")).slice(-1)).to.deep.equal([100]);
        // "Tempo I°" ends "più tranquillo" after "a tempo" ended "Più mosso"
        expect(await play(start, tempoWords("più tranquillo"), tempoWords("Più mosso"), tempoWords("a tempo"), tempoWords("Tempo I°")))
            .to.deep.equal([100, 90, 103.5, 90, 100]);
        // little by little: the tempo that is reached, from which the next one goes on (Vitali, Chaconne m163-179)
        expect(await play(start, tempoWords("poco a poco animato"), tempoWords("sempre più vivo"), tempoWords("più largo"), tempoWords("a tempo")))
            .to.deep.equal([100, 110, 126.5, 107.525, 126.5]);
        expect(await play(start, tempoWords("più largo"), tempoWords("poco a poco animato"), tempoWords("Tempo I°"))).to.deep.equal([100, 85, 100, 100]);
        expect(await play(start, tempoWords("poco a poco animato", "<sound tempo=\"104\"/>"), "")).to.deep.equal([100, 104, 104]);
        // "rubato" keeps the tempo that "a tempo" returns to (Vitali, Chaconne full score m65-77)
        expect(await play(start, tempoWords("più largo"), tempoWords("rubato"), tempoWords("a tempo"))).to.deep.equal([100, 85, 85, 100]);
        expect(await play(start, tempoWords("più largo"), tempoWords("poco rubato"), tempoWords("a tempo"))).to.deep.equal([100, 85, 85, 100]);
        expect(await play(start, tempoWords("rubato"), tempoWords("a tempo"), tempoWords("rubato"))).to.deep.equal([100, 100, 100, 100]);
        // also after a tempo given with it, which stays
        expect((await play(start, tempoWords("più largo"), metronome("quarter", false, 60) + tempoWords("rubato"), tempoWords("a tempo"))).slice(-1))
            .to.deep.equal([60]);
        // but its own sound tempo is a change to return from
        expect(await play(start, tempoWords("rubato", "<sound tempo=\"70\"/>"), tempoWords("a tempo"))).to.deep.equal([100, 70, 100]);
        // and "a tempo" after a rit. still returns to the tempo before that
        expect(await play(start, tempoWords("più largo"), tempoWords("poco rit."), tempoWords("a tempo"))).to.deep.equal([100, 85, 85, 85]);
        // a tempo given at the same moment is the tempo
        expect(await play(start, tempoWords("Più animato") + metronome("quarter", false, 76), "")).to.deep.equal([100, 76, 76]);
        // "meno" is a tempo above the staff, and belongs to the dynamics below it or next to a dynamic there
        const placed: (words: string, placement: string) => string = (words, placement) =>
            `<direction placement="${placement}"><direction-type>${words}</direction-type></direction>`;
        const meno: string = "<words>meno</words>";
        const forte: string = "<dynamics><f/></dynamics>";
        expect(await play(start, placed(meno, "above") + placed(forte, "below"), "")).to.deep.equal([100, 85, 85]);
        expect(await play(start, placed(meno, "below") + placed(forte, "below"), "")).to.deep.equal([100, 100, 100]);
        expect(await play(start, placed(meno, "above") + placed(forte, "above"), "")).to.deep.equal([100, 100, 100]);
        expect(await play(start, tempoWords("Lento"), tempoWords("In tempo"), tempoWords("Tempo I°"))).to.deep.equal([100, 48, 48, 48]); // nothing to end
        // no tempo before it: the word is the tempo of the piece, as before
        expect((await play(tempoWords("Più lento"), ""))[0]).to.equal(48);
    });

    // same case as osmd-dart test/relative_tempo_words_test.dart
    it("tells the tempos that are reached little by little", async (): Promise<void> => {
        const measures: string[] = [metronome("quarter", false, 100), tempoWords("poco a poco animato"), tempoWords("sempre più vivo"),
            tempoWords("più vivo"), tempoWords("poco a poco animato", "<sound tempo=\"104\"/>"),
            tempoWords("sempre più allegro") + metronome("quarter", false, 120)];
        const more: string = measures.slice(2).map((direction, index) => `<measure number="${index + 3}">${direction}` +
            "<note><rest measure=\"yes\"/><duration>4</duration></note></measure>").join("");
        const { osmd } = await measureBpms(twoMeasures(4, 4, measures[0], measures[1]).replace("</part>", more + "</part>"));
        expect(osmd.Sheet.TimestampSortedTempoExpressionsList.filter(expression => expression.IsGradualTempoChange)
            .map(expression => expression.SourceMeasureParent.MeasureNumber)).to.deep.equal([2, 3]);
    });

    // same cases as osmd-dart test/simultaneous_tempo_test.dart
    it("gives one tempo to marks and words at the same moment", async (): Promise<void> => {
        const play: (...directions: string[]) => Promise<number[]> = async (...directions) => {
            const more: string = directions.slice(2).map((direction, index) => `<measure number="${index + 3}">${direction}` +
                "<note><rest measure=\"yes\"/><duration>4</duration></note></measure>").join("");
            const { bpms } = await measureBpms(twoMeasures(4, 4, directions[0], directions[1]).replace("</part>", more + "</part>"));
            return bpms.map(bpm => Math.round(bpm * 1000) / 1000);
        };
        const mark: string = metronome("quarter", false, 100);
        const sound: (bpm: number) => string = bpm => `<sound tempo="${bpm}"/>`;
        const markWithSound: (bpm: number) => string = bpm => metronome("quarter", false, bpm).replace("</direction>", sound(bpm) + "</direction>");
        // the metronome mark, not the default BPM of "Allegro" (130), is the tempo that later words compare with and return to
        for (const start of [mark + tempoWords("Allegro"), tempoWords("Allegro") + mark]) {
            expect(await play(start, tempoWords("Più lento"), tempoWords("a tempo")), start).to.deep.equal([100, 85, 100]);
        }
        // different sound tempos: the one of the (first) metronome mark, otherwise the last one
        for (const second of [tempoWords("Lento", sound(52.5)) + markWithSound(42), markWithSound(42) + tempoWords("Lento", sound(52.5))]) {
            expect(await play(mark, second, ""), second).to.deep.equal([100, 42, 42]);
        }
        expect(await play(mark, markWithSound(158) + markWithSound(138), "")).to.deep.equal([100, 158, 158]);
        expect(await play(mark, metronome("quarter", false, 158) + metronome("quarter", false, 138), "")).to.deep.equal([100, 158, 158]);
        expect(await play(mark, tempoWords("Lento", sound(70)) + tempoWords("Largo", sound(60)), "")).to.deep.equal([100, 60, 60]);
        // a return to a known tempo, over a word with a default BPM and one that compares
        for (const other of ["Lento", "più moderato"]) {
            for (const third of [tempoWords("a tempo") + tempoWords(other), tempoWords(other) + tempoWords("a tempo")]) {
                expect(await play(mark, tempoWords("Più mosso"), third, ""), third).to.deep.equal([100, 115, 100, 100]);
            }
        }
        // a word with a tempo of its own, over one that compares with the tempo in force
        for (const second of [tempoWords("Lento") + tempoWords("Più mosso"), tempoWords("Più mosso") + tempoWords("Lento")]) {
            expect(await play(mark, second, ""), second).to.deep.equal([100, 48, 48]);
        }
    });
});
