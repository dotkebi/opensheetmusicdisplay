import { expect } from "vitest";
import { TestUtils } from "../../Util/TestUtils";
import { OpenSheetMusicDisplay } from "../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { MusicPartManagerIterator } from "../../../src/MusicalScore/MusicParts/MusicPartManagerIterator";
import { RepetitionInstruction, RepetitionInstructionEnum } from "../../../src/MusicalScore/VoiceData/Instructions/RepetitionInstruction";
import { Repetition } from "../../../src/MusicalScore/MusicSource/Repetition";
import { DynamicsContainer } from "../../../src/MusicalScore/VoiceData/HelperObjects/DynamicsContainer";
import { ContinuousDynamicExpression } from "../../../src/MusicalScore/VoiceData/Expressions/ContinuousExpressions/ContinuousDynamicExpression";
import { InstantaneousDynamicExpression } from "../../../src/MusicalScore/VoiceData/Expressions/InstantaneousDynamicExpression";

/**
 * The order in which the iterator (cursor and playback) plays the measures of repetitions: repeat signs, endings, D.C.
 */
describe("MusicPartManagerIterator measure order with repetitions", () => {
    let container: HTMLElement;
    let osmd: OpenSheetMusicDisplay;
    beforeEach(() => {
        container = document.createElement("div");
        document.body.appendChild(container);
        osmd = TestUtils.createOpenSheetMusicDisplay(container);
    });
    afterEach(() => {
        container.remove();
    });

    /** Loads the sample and returns the measure indices the iterator plays, in order (a measure played again right after a jump is listed again). */
    async function playedMeasures(sample: string | Document): Promise<number[]> {
        await osmd.load(typeof sample === "string" ? TestUtils.getScore(sample) : sample);
        const measures: number[] = [];
        const iterator: MusicPartManagerIterator = osmd.Sheet.MusicPartManager.getIterator();
        while (!iterator.EndReached) {
            if (iterator.CurrentMeasureIndex !== measures[measures.length - 1] || iterator.JumpOccurred) {
                measures.push(iterator.CurrentMeasureIndex);
            }
            iterator.moveToNext();
        }
        return measures;
    }

    /**
     * The <sound> of a direction says how it is played, before its words, and names the segno a D.S. goes back to
     * (Arban, Fantaisie brillante, cornet: "D.C." with <sound dalsegno> goes back to the segno of its variation, "FIN." with
     * <sound tocoda> ends the repetition, which goes on after the D.C. at the <sound coda> of the next measure; the edition
     * prints a segno above each D.C. barline too, a named segno that no D.S. names).
     *
     * Sample: segno s0 in measure 2, "FIN." in 3, "D.C." back to s0 in 4 (with a segno m4 at its barline), coda in 5;
     * segno s1 in 6, "FIN." in 7, "D.C." back to s1 in 8, coda in 9.
     */
    it("follows the <sound> of jump words and the segno a D.S. names", async () => {
        expect(await playedMeasures("test_repeat_sound_jump_sections.musicxml")).to.deep.equal([0, 1, 2, 3, 1, 2, 4, 5, 6, 7, 5, 6, 8, 9]);
    });

    /**
     * The same jump words in another part without a sound are the same instruction as the ones the sound decides.
     *
     * Sample: a march (bars 1-3, segno s in bar 1, "Fine" with <sound fine> in bar 3) and a trio (bars 4-5) with
     * "Marcia D.C. al Fine" and <sound dalsegno="s"> in the first part, the same words without a sound in the second.
     */
    it("reads the jump words of two parts, one with a <sound>, as one instruction", async () => {
        expect(await playedMeasures("test_repeat_sound_jump_words_two_parts.musicxml")).to.deep.equal([0, 1, 2, 3, 4, 0, 1, 2]);
        const jumps: RepetitionInstruction[] = osmd.Sheet.SourceMeasures[4].LastRepetitionInstructions
            .filter(instruction => instruction.type !== RepetitionInstructionEnum.BackJumpLine);
        expect(jumps.map(instruction => instruction.type)).to.deep.equal([RepetitionInstructionEnum.DalSegnoAlFine]);
        expect(osmd.Sheet.SourceMeasures[2].LastRepetitionInstructions
            .filter(instruction => instruction.type === RepetitionInstructionEnum.Fine).length, "the Fine drawn once").to.equal(1);
    });

    /**
     * A D.S. that finds no segno in its movement goes back to the segno of the previous movement when no D.S. of that
     * movement takes it, and, without a Fine there, ends at that movement's end and goes on after the D.S.: "Menuetto D.C."
     * plays the minuet again, not the trio too (individual 32 fix D, user decision D-2 of 2026-10-11; it went back to the
     * start of its own movement, the trio, as osmd-dart findSegnoForDalSegno did).
     *
     * Sample: a minuet (measures 1-2, segno "segno") and a trio whose measure numbers restart (another movement), its measure 2 repeated,
     * "Menuetto D.C." with <sound dalsegno="segno"> in its last measure (wave 2 0890).
     */
    it("takes a D.S. without a segno in its movement back to the minuet before it, to the minuet's end", async () => {
        expect(await playedMeasures("test_repeat_dalsegno_other_movement.musicxml")).to.deep.equal([0, 1, 2, 3, 3, 4, 0, 1]);
    });

    /**
     * A D.C. al Fine of a trio without a Fine, whose measure numbers restart, goes back to the march before it and ends at
     * the march's Fine, after the trio's repeat at the same barline — written as MuseScore exports a D.C. (<sound dalsegno>
     * naming a segno at the march's first measure) or with <sound dacapo="yes"> (individual 32 fix D, user decision D-2).
     *
     * Sample: march measures 1-2 (Fine at 2), trio measures 1-2 (numbers restart), the trio's 2 with a backward repeat and the D.C. al Fine.
     */
    it("takes a trio's D.C. al Fine back to the march's Fine", async () => {
        expect(await playedMeasures("test_repeat_trio_dc_al_fine_dalsegno.musicxml")).to.deep.equal([0, 1, 2, 3, 2, 3, 0, 1]);
        expect(await playedMeasures("test_repeat_trio_dc_al_fine_dacapo.musicxml")).to.deep.equal([0, 1, 2, 3, 2, 3, 0, 1]);
    });

    /**
     * A first ending with no second ending written after it is played on the first pass only: the last pass goes on after it.
     * It used to be played on both passes, since a repetition with fewer endings than passes plays its first ending on the extra ones.
     *
     * Sample: measures 2-3 repeated, measure 3 under a first ending with no second ending after it.
     */
    it("skips a first ending without a second ending on the second pass", async () => {
        expect(await playedMeasures("test_repeat_first_ending_without_second_ending.musicxml")).to.deep.equal([0, 1, 2, 1, 3]);
    });

    /**
     * An ending without any repeat sign repeats nothing, it is played once.
     * OSMD used to add a backward repeat at the end of the piece, so the whole piece was played twice.
     *
     * Sample: a first ending on the last measure (10), no repeat sign.
     */
    it("plays an ending without any repeat sign once", async () => {
        expect(await playedMeasures("OSMD_function_test_expressions.musicxml")).to.deep.equal([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    });

    /**
     * A D.C. after a repetition from the first measure with endings was added to that repetition as a second backward jump,
     * which was never taken. After the D.C., the repeat is not taken again: the second ending follows the first measure.
     *
     * Sample: measures 1-2 repeated, with a first ending (2) and a second ending (3), which has the D.C.
     */
    it("takes a D.C. in the second ending of a repetition from the first measure, without the repeat after it", async () => {
        expect(await playedMeasures("test_repeat_da_capo_in_second_ending.musicxml")).to.deep.equal([0, 1, 0, 2, 0, 2]);
    });

    /**
     * A D.C. al Coda plays the piece once: from the beginning to the To Coda again, without repeats, then the coda.
     * The whole piece used to be played twice, and the repeat again after the D.C.
     *
     * Sample: measure 1 repeated, To Coda in measure 2, D.C. al Coda in measure 3, coda in measures 4-5.
     */
    it("plays a D.C. al Coda once, without the repeat after the D.C.", async () => {
        expect(await playedMeasures("test_repeat_da_capo_al_coda_after_repeat.musicxml")).to.deep.equal([0, 0, 1, 2, 0, 1, 3, 4]);
    });

    /**
     * Sample: five movements (the measure numbers restart), see the comment in the file:
     * 1. A first ending without a forward repeat after a repeat goes back to the measure after that repeat (it went back to the first measure).
     * 2. A segno in the measure of a forward repeat: the repeat's endings belong to the repeat, and the D.S. al Coda is taken
     *    (the repeat's backward jump closed the segno's repetition, so the D.S. al Coda was lost).
     * 3. No repeat or jump, so the first instruction of movement 4 crosses two movement starts.
     * 4. "Menuetto D.C. al Fine" goes back to the start of its movement (it went back to the first measure of the piece, and wasn't read).
     * 5. A second segno that the MusicXML marks as a D.S. target (<sound segno>) isn't taken for a D.S. back to the first one.
     */
    it("plays repeats and jumps within their movement", async () => {
        expect(await playedMeasures("test_repeat_movements.musicxml")).to.deep.equal([
            0, 0, 1, 2, 1, 3,
            4, 5, 4, 6, 7, 8, 4, 6, 7, 9,
            10, 11,
            12, 13, 14, 12, 13,
            15, 16, 17,
        ]);
    });

    /**
     * A repeat with more lyric verses under it than two is played once per verse.
     * The verses were never counted (LyricsEntries.keys is a method, its length is 0), so it was played twice.
     *
     * Sample: measures 1-2 repeated, with three lyric verses, then measure 3.
     */
    it("plays a repeat once per lyric verse under it", async () => {
        expect(await playedMeasures("test_repeat_three_lyric_verses.musicxml")).to.deep.equal([0, 1, 0, 1, 0, 1, 2]);
        expect(osmd.Sheet.Repetitions[0].DefaultNumberOfRepetitions).to.equal(3);
    });

    /**
     * A D.S. or D.C. is taken once, also with more lyric verses than two: only a repeat sign is played once per verse.
     * With four verses, a D.S. al Fine was taken three times, and passed the Fine until the last one. A repeat sign before
     * a D.C. is still played once per verse.
     *
     * Sample: three movements, see the comment in the file.
     */
    it("takes a D.S. or D.C. once, not once per lyric verse", async () => {
        expect(await playedMeasures("test_repeat_jumps_lyric_verses.musicxml")).to.deep.equal([
            0, 1, 2, 3, 1, 2,
            4, 5, 4, 5, 4, 5, 6, 4, 5,
            7, 8, 7, 9,
        ]);
        const jumps: Repetition[] = osmd.Sheet.Repetitions.filter((repetition: Repetition): boolean => repetition.FromWords &&
            repetition.BackwardJumpInstructions.some(instruction => instruction.type !== RepetitionInstructionEnum.BackJumpLine));
        expect(jumps.map((repetition: Repetition): number => repetition.UserNumberOfRepetitions)).to.deep.equal([2, 2, 2]);
    });

    /**
     * The times of a backward repeat (<repeat times>) is how many times the repeat is played. It wins over the lyric verses.
     * It was not read, so a repeat without lyrics was played twice.
     *
     * Sample: measures 1-2 repeated with times="3" and no lyrics, then measure 3;
     * measures 4-5 repeated with times="2" and three lyric verses, then measure 6.
     */
    it("plays a repeat the times written on it", async () => {
        expect(await playedMeasures("test_repeat_times.musicxml")).to.deep.equal([0, 1, 0, 1, 0, 1, 2, 3, 4, 3, 4, 5]);
    });

    /** The types of the repetition instructions drawn at the end of the measure. */
    function lastInstructionTypes(measureIndex: number): RepetitionInstructionEnum[] {
        return osmd.Sheet.SourceMeasures[measureIndex].LastRepetitionInstructions.map(
            (instruction: RepetitionInstruction): RepetitionInstructionEnum => instruction.type);
    }

    /**
     * A plain D.C. with a Fine before it goes back to the beginning and ends at the Fine, as a D.C. al Fine does.
     * It used to play on to the end. It is still a D.C., as written.
     *
     * Sample: a Fine at the end of measure 2, a D.C. at the end of measure 4.
     */
    it("ends a plain D.C. at the Fine before it", async () => {
        expect(await playedMeasures("test_repeat_da_capo_with_fine.musicxml")).to.deep.equal([0, 1, 2, 3, 0, 1]);
        expect(lastInstructionTypes(3)).to.contain(RepetitionInstructionEnum.DaCapo);
    });

    /**
     * A Fine written in French, «Fin», is read from its sound element (<sound fine="yes"/>). It used to be plain text,
     * so the D.C. played on to the end.
     *
     * Sample: «Fin» at the end of measure 2, «D.C.» at the end of measure 4.
     */
    it("reads a Fine written in French from its sound element", async () => {
        expect(await playedMeasures("test_repeat_instructions_from_sound_french.musicxml")).to.deep.equal([0, 1, 2, 3, 0, 1]);
        expect(lastInstructionTypes(1)).to.contain(RepetitionInstructionEnum.Fine);
    });

    /**
     * A plain D.C. with a To Coda before it goes back to the beginning and jumps to the coda at the To Coda,
     * as a D.C. al Coda does: <sound dacapo="yes"/> can't say "al Coda". Both are written in German,
     * so they are read from their sound elements.
     *
     * Sample: «Zur Coda» at the end of measure 2, «D.C. bis zur Coda» at the end of measure 3, the coda in measures 4-5.
     */
    it("jumps to the coda at the To Coda before a plain D.C.", async () => {
        expect(await playedMeasures("test_repeat_da_capo_to_coda_german.musicxml")).to.deep.equal([0, 1, 2, 0, 1, 3, 4]);
        expect(lastInstructionTypes(2)).to.contain(RepetitionInstructionEnum.DaCapo);
    });

    /**
     * A D.C. or D.S. at the barline of a backward repeat to the same measure is a jump of its own: the repeat is played first,
     * then the D.C. or D.S. They were merged into one repetition, which lost the repeat, the jump, or both (with a Fine).
     * A D.S. without a segno goes back like a backward repeat, and a Fine that no jump takes is drawn.
     *
     * Sample: four movements, see the comment in the file.
     */
    it("plays a repeat and then the D.C. or D.S. at the same barline", async () => {
        expect(await playedMeasures("test_repeat_jumps_at_repeat_signs.musicxml")).to.deep.equal([
            0, 1, 0, 1, 0,
            2, 3, 4, 2, 3, 4, 2, 3, 5, 6,
            7, 8, 9, 10, 8, 9, 10, 8, 9, 11, 12,
            13, 14, 15, 13, 14, 15,
        ]);
        expect(lastInstructionTypes(14)).to.contain(RepetitionInstructionEnum.Fine);
    });

    /**
     * A jump written at the start of a measure, where a <sound> states it, is taken at the barline before, as when written
     * at the end of the measure before (#1766). It used to be taken a measure late.
     *
     * Sample: two parts, measures 1-2 repeated with measure 2 as the first ending and measure 3 as the second. Segno in
     * measure 1, To Coda at the start of the first ending, coda sign and D.S. al Coda at the start of measure 4. The To Coda's
     * <sound> is in its direction in the upper part, the D.S. al Coda's directly in measure 4 of the lower part.
     * After the D.S., the To Coda comes before the jump over the first ending.
     */
    it("takes a jump at the start of a measure at the barline before, where a <sound> in any part states it", async () => {
        expect(await playedMeasures("test_repeat_jumps_at_measure_start.musicxml")).to.deep.equal([0, 1, 0, 2, 0, 3]);
    });

    /**
     * An ending is played on all the passes its number attribute names, e.g. "1, 2", or "1, 3" for the first pass and the
     * one after a D.S., and is drawn with all of them, or with its text. Only the first number was read (from the text, if
     * given): the second pass skipped the "1, 2" ending, and after the D.S., the second ending was played again instead of
     * the first one with the Fine. The voltas were labeled with the first number only.
     * The last pass skips the endings of other passes after its own, e.g. the second ending after a "1, 3" on the third.
     *
     * Sample: three movements, see the comment in the file. The second movement's endings have texts, "1., 3." and "2.".
     */
    it("plays an ending on all the passes it names, e.g. \"1, 3\" for the first and the one after a D.S., and draws them", async () => {
        expect(await playedMeasures("test_repeat_endings_of_several_passes.musicxml")).to.deep.equal([
            0, 1, 2, 0, 1, 2, 0, 3,
            4, 5, 6, 7, 5, 6, 8, 9, 5, 6, 7,
            10, 11, 10, 12, 10, 11, 13,
        ]);
        // the repeat ends with its second ending, which comes after the ending for the first and third pass
        const repeat: Repetition = osmd.Sheet.Repetitions.find((repetition: Repetition): boolean => !repetition.FromWords && repetition.StartIndex === 5);
        expect(repeat.EndIndex, "end of the second movement's repeat").to.equal(8);
        osmd.render();
        expect(Array.from(container.querySelectorAll(".vf-volta text")).map((text: Element): string => text.textContent),
               "volta labels").to.deep.equal(["1, 2", "3", "1., 3.", "2.", "1, 3", "2"]);
        // the start and end of the two-measure "1, 2", and the others (the end of "1, 2" was drawn once per number)
        expect(container.querySelectorAll(".vf-volta").length, "voltas").to.equal(7);
    });

    /**
     * A repeat with more lyric verses under it than two is played once per verse (Repetition.checkRepetitionForMultipleLyricVerses).
     * The verses were never counted (LyricsEntries.keys is a method, so keys.length was its arity, 0), so it was played twice.
     *
     * Sample: measures 1-2 repeated, with three lyric verses, then measure 3.
     */
    it("plays a repeat once per lyric verse under it", async () => {
        expect(await playedMeasures("test_repeat_three_lyric_verses.musicxml")).to.deep.equal([0, 1, 0, 1, 0, 1, 2]);
        expect(osmd.Sheet.Repetitions[0].DefaultNumberOfRepetitions).to.equal(3);
    });

    /**
     * The times of a backward repeat (<repeat times>) is how many times the repeat is played. It wins over the lyric verses.
     * It was not read, so a repeat without lyrics was played twice (RepetitionCalculator already used Times when set).
     *
     * Sample: measures 1-2 repeated with times="3" and no lyrics, then measure 3;
     * measures 4-5 repeated with times="2" and three lyric verses, then measure 6.
     */
    it("plays a repeat the times written on it", async () => {
        expect(await playedMeasures("test_repeat_times.musicxml")).to.deep.equal([0, 1, 0, 1, 0, 1, 2, 3, 4, 3, 4, 5]);
    });

    /**
     * A repeat played the times written on it still has a pass per ending number: with times="2" and the endings "1, 3"
     * and "2", the "1, 3" ending is played on the first pass and again after the D.S., as the third. The two passes took
     * the endings 2 and 3, so the first pass jumped over the "1, 3" ending.
     *
     * Sample: test_repeat_endings_of_several_passes.musicxml with times="2" at the backward repeat of its second movement
     * (the "1, 3" ending's) and times="3" at the first movement's ("1, 2" and "3"). (The repeat of its third movement has
     * two backward repeats: times is used only for a repeat with one.)
     */
    it("plays an ending for the pass after a D.S. also with <repeat times>", async () => {
        const score: Document = TestUtils.getScore("test_repeat_endings_of_several_passes.musicxml").cloneNode(true) as Document;
        const backwardRepeats: Element[] = Array.from(score.querySelectorAll("repeat[direction='backward']"));
        backwardRepeats[0].setAttribute("times", "3");
        backwardRepeats[1].setAttribute("times", "2");
        expect(await playedMeasures(score)).to.deep.equal([
            0, 1, 2, 0, 1, 2, 0, 3,
            4, 5, 6, 7, 5, 6, 8, 9, 5, 6, 7,
            10, 11, 10, 12, 10, 11, 13,
        ]);
    });
    const whole: string =
        "<note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>whole</type></note>";
    const attributes: string = "<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time>" +
        "<clef><sign>G</sign><line>2</line></clef></attributes>";
    /** A one-part score of the contents of its measures. */
    function scoreOf(...contents: string[]): Document {
        return new DOMParser().parseFromString("<?xml version=\"1.0\" encoding=\"UTF-8\"?><score-partwise version=\"4.0\"><part-list>" +
            "<score-part id=\"P1\"><part-name>Voice</part-name></score-part></part-list><part id=\"P1\">" +
            contents.map((content, i) => `<measure number="${i + 1}">${i === 0 ? attributes : ""}${content}</measure>`).join("") +
            "</part></score-partwise>", "application/xml");
    }
    function ending(side: string, number: number, type: string, more: string = ""): string {
        return `<barline location="${side}"><ending number="${number}" type="${type}"/>${more}</barline>`;
    }
    const segno: string = "<direction placement=\"above\"><direction-type><segno/></direction-type>";
    const backward: string = "<repeat direction=\"backward\"/>";

    /**
     * Harris, After the Ball (Ditson): the D.S. of m112 names the segno of m9 (<sound dalsegno="verse">). The piano prints another
     * sign at m25, the voice one after its "D. S." in m112, both without a name: drawn only, neither a D.S. nor a segno to go back to.
     */
    it("takes unnamed segnos before a D.S. that names its segno as signs only", async () => {
        expect(await playedMeasures(scoreOf(
            whole, segno + "<sound segno=\"verse\"/></direction>" + whole, whole, segno + "</direction>" + whole,
            "<direction placement=\"above\"><direction-type><words>D. S.</words></direction-type></direction>" +
            segno + "<offset>3</offset></direction>" + whole + "<sound dalsegno=\"verse\"/>"
        ))).to.deep.equal([0, 1, 2, 3, 4, 1, 2, 3, 4]);
        const types: RepetitionInstructionEnum[][] = osmd.Sheet.SourceMeasures.map(measure =>
            measure.FirstRepetitionInstructions.concat(measure.LastRepetitionInstructions)
                .filter(instruction => !instruction.Implicit).map(instruction => instruction.type));
        expect(types[2]).to.not.include(RepetitionInstructionEnum.DalSegno);
        expect(types[3]).to.include(RepetitionInstructionEnum.Segno);
        expect(types[4]).to.include.members([RepetitionInstructionEnum.Segno, RepetitionInstructionEnum.DalSegno]);
    });

    /**
     * Cohan, The Yankee Doodle Boy (Mills): a segno (m5), endings 1 (m81-82, with a backward repeat, no forward repeat is printed)
     * and 2 (m83-84, "D.S."). The D.S.'s repetition took the endings, so the second pass of the repeat played both.
     */
    it("gives the endings after a segno to the repeat that has them", async () => {
        expect(await playedMeasures(scoreOf(
            whole, segno + "<sound segno=\"entry\"/></direction>" + whole, whole,
            ending("left", 1, "start") + whole + ending("right", 1, "stop", backward),
            ending("left", 2, "start") + whole + "<direction placement=\"below\"><direction-type><words>D.S.</words></direction-type>" +
            "</direction><sound dalsegno=\"entry\"/>" + ending("right", 2, "stop")
        ))).to.deep.equal([0, 1, 2, 3, 1, 2, 4, 1, 2, 4]);
    });

    /**
     * Strauss, Mein Herr Marquis: p before the endings, a crescendo in the first one (m62), nothing in the second (m72). The second
     * ending is played without the first, so the p goes on; the crescendo stayed active there and after it.
     */
    it("doesn't keep a dynamic of an earlier ending active in the later one", async () => {
        function wedge(type: string): string {
            return `<direction><direction-type><wedge type="${type}"/></direction-type></direction>`;
        }
        await osmd.load(scoreOf(
            "<direction><direction-type><dynamics><p/></dynamics></direction-type></direction>" + whole,
            ending("left", 1, "start") + wedge("crescendo") + whole + wedge("stop") + ending("right", 1, "stop", backward),
            ending("left", 2, "start") + whole + ending("right", 2, "discontinue"),
            whole
        ));
        const dynamics: DynamicsContainer[] = osmd.Sheet.TimestampSortedDynamicExpressionsList;
        if (dynamics.length === 0) { // the list is filled by the application (see 02front osmd-dynamics-patch)
            for (const measure of osmd.Sheet.SourceMeasures) {
                for (const expression of measure.StaffLinkedExpressions[0]) {
                    const dynamic: ContinuousDynamicExpression | InstantaneousDynamicExpression =
                        expression.StartingContinuousDynamic ?? expression.InstantaneousDynamic;
                    if (dynamic) {
                        dynamics.push(new DynamicsContainer(dynamic, 0));
                    }
                }
            }
        }
        const active: string[] = [];
        const iterator: MusicPartManagerIterator = osmd.Sheet.MusicPartManager.getIterator();
        while (!iterator.EndReached) {
            const isWedge: boolean = iterator.ActiveDynamicExpressions[0] instanceof ContinuousDynamicExpression;
            active.push(`${iterator.CurrentMeasureIndex + 1}:${isWedge ? "cresc" : "p"}`);
            iterator.moveToNext();
        }
        expect(active).to.deep.equal(["1:p", "2:cresc", "1:p", "3:p", "4:p"]);
    });
});
