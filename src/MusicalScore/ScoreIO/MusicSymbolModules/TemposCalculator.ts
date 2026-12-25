import { Fraction } from "../../../Common/DataObjects/Fraction";
import { SystemLinesEnum } from "../../Graphical";
import { IAfterSheetReadingModule } from "../../Interfaces";
import { MusicSheet } from "../../MusicSheet";
import { PlacementEnum } from "../../VoiceData/Expressions/AbstractExpression";
import { ContinuousTempoExpression } from "../../VoiceData/Expressions/ContinuousExpressions/ContinuousTempoExpression";
import { ChangeSubType, InstantaneousTempoExpression, InstTempo, RelativeTempoWord, TempoType } from "../../VoiceData/Expressions/InstantaneousTempoExpression";
import { MultiExpression } from "../../VoiceData/Expressions/MultiExpression";
import { MultiTempoExpression } from "../../VoiceData/Expressions/MultiTempoExpression";
import { SourceMeasure } from "../../VoiceData/SourceMeasure";

/** Process the TempoExpressions of a MusicSheet
 *
 * \details This class exposes one method: #calculate
 * to implement #IAfterSheetReadingModule
 */
export class TemposCalculator implements IAfterSheetReadingModule {
/** This is the method exposed for #IAfterSheetReadingModule */
    public calculate(musicSheet: MusicSheet): void {
        TemposCalculator.processTempoExpressions(musicSheet);
    }

    /** This is where the work is done.
     *
     * - [1] all MultiTempoExpressions are read from the MusicSheet
     * - they are sorted in priority order (#myTempoSorter.Compare)
     * - [2] all Inst Tempos are given a BPM if needed
     * - all Inst and Cont tempos for a single TimeStamp are consolidated
     * - [3] ContinuousTempo values are calculated
     */
    private static processTempoExpressions(musicSheet: MusicSheet | null): void {
        const AllExp: MultiTempoExpression[] = [];
        const readingOrder: Map<MultiTempoExpression, number> = new Map();
        const returnWords: Map<MultiTempoExpression, ChangeSubType> = TemposCalculator.addPunctuatedTempoWords(musicSheet);
        const relativeWords: Map<MultiTempoExpression, RelativeTempoWord> = TemposCalculator.findRelativeTempoWords(musicSheet, returnWords);
        // the latest comparing word that changed the tempo, with the tempo right before it and before all in a row ("first"),
        //   or that ended such a change ("Più tranquillo" after "Più mosso": isReturn)
        let relative: { measure: SourceMeasure; factor: number; word: string; bpm: number; before: number; first: number;
            isReturn?: boolean; };
        for (
            let sourceMeasureIndex: number = 0, sourceMeasures: SourceMeasure[] = musicSheet.SourceMeasures;
            sourceMeasureIndex < sourceMeasures.length; sourceMeasureIndex++
        ) {
            const sourceMeasure: SourceMeasure = sourceMeasures[sourceMeasureIndex];
            for (const mte of sourceMeasure.TempoExpressions) {
                readingOrder.set(mte, readingOrder.size);
            }
            // most importantly we need to sort the lists within the measures!!
            sourceMeasure.TempoExpressions.sort(TempoSorter.Compare);
            for (
                let mte1Index: number = 0, mte1Source: MultiTempoExpression[] = sourceMeasure.TempoExpressions;
                mte1Index < mte1Source.length; mte1Index++)
            {
                const mte1: MultiTempoExpression = mte1Source[mte1Index];
                if ( mte1.InstantaneousTempo != null && mte1.InstantaneousTempo.TempoType === TempoType.none ) {
                    /** This is to handle bad input data.
                     * If a Inst tempo gets into the system without a TempoType being assigned
                     *  we here give it the assumed value of inst.
                     */
                    mte1.InstantaneousTempo.TempoType = TempoType.inst;
                }
                AllExp.push(mte1);
            }
        }
        const priority: (mte: MultiTempoExpression) => number = TemposCalculator.playbackPriority;
        AllExp.sort((x, y) => x.AbsolutePlaybackTimestamp.RealValue - y.AbsolutePlaybackTimestamp.RealValue ||
            priority(x) - priority(y) || readingOrder.get(x) - readingOrder.get(y));
        // (before the next step gives them the sound tempo of another expression)
        const rubatos: Set<MultiTempoExpression> = new Set(AllExp.filter(mte => TemposCalculator.isRubatoOnly(mte)));
        TemposCalculator.resolveSimultaneousSoundTempos(AllExp, readingOrder);
        const primoTempo: number = TemposCalculator.cleanExpListStartingEntry(musicSheet, AllExp);
        const ExpressionsList: MultiTempoExpression[] = [];
        let previousMte: MultiTempoExpression = null;
        // the tempo in force, in quarter notes per minute (a metronome mark's TempoInBpm counts its beat unit)
        let previousTempo: number = primoTempo;
        // The tempo that "a tempo" returns to: the one before the latest temporary change, e.g. before a rit. or piu lento.
        let aTempo: number = primoTempo;
        let tempoBeforeTimestamp: number = primoTempo;
        // the latest moment that was given a tempo: by its sound tempo or the first of its marks and words (see TempoSorter)
        let tempoTimestamp: Fraction;
        for (let mteIndex: number = 0, mteSource: MultiTempoExpression[] = AllExp; mteIndex < mteSource.length; mteIndex++) {
            const mte: MultiTempoExpression = mteSource[mteIndex];
            const isAtStart: boolean = mte.AbsolutePlaybackTimestamp.Equals(mteSource[0].AbsolutePlaybackTimestamp);
            if (mteIndex > 0 && !mte.AbsolutePlaybackTimestamp.Equals(mteSource[mteIndex - 1].AbsolutePlaybackTimestamp)) {
                tempoBeforeTimestamp = previousTempo;
            }
            switch (returnWords.get(mte)) {
                case ChangeSubType.atempo:
                    mte.PlaybackTempoInBpm = aTempo;
                    break;
                case ChangeSubType.doppioMovimento:
                    mte.PlaybackTempoInBpm = previousTempo * 2;
                    break;
                case ChangeSubType.tempoprimo:
                    mte.PlaybackTempoInBpm = primoTempo;
                    break;
                default:
                    break;
            }
            const relativeWord: RelativeTempoWord = relativeWords.get(mte);
            mte.IsGradualTempoChange = !!relativeWord?.isGradual;
            // (also when "a tempo" ended only the latest of several in a row)
            const isRelativeInForce: boolean = relative !== undefined && !relative.isReturn && (tempoBeforeTimestamp === relative.bpm ||
                tempoBeforeTimestamp === relative.before && relative.before !== relative.first);
            const isEnded: boolean = !!relativeWord?.returnsTo && isRelativeInForce && (
                relativeWord.returnsTo === "calmer" ? tempoBeforeTimestamp > relative.first :
                relativeWord.returnsTo === "livelier" ? tempoBeforeTimestamp < relative.first : true);
            if (isEnded) {
                mte.PlaybackTempoInBpm = relativeWord.returnsTo === "before" ? aTempo : relative.first;
                if (relativeWord.factor) {
                    const { factor, word }: RelativeTempoWord = relativeWord;
                    const first: number = relative.first;
                    relative = { measure: mte.SourceMeasureParent, factor, word, bpm: first, before: first, first, isReturn: true };
                }
            } else if (relativeWord?.factor) {
                const { factor, word }: RelativeTempoWord = relativeWord;
                // The same words again while they are in force, or for another part a little later, don't change the tempo again.
                if (!(tempoBeforeTimestamp === relative?.bpm && relative.word === word ||
                    relative?.measure === mte.SourceMeasureParent && relative.factor === factor)) {
                    relative = { measure: mte.SourceMeasureParent, factor, word, bpm: tempoBeforeTimestamp * factor,
                        before: tempoBeforeTimestamp, first: isRelativeInForce ? relative.first : tempoBeforeTimestamp };
                }
                mte.PlaybackTempoInBpm = relative.bpm;
            } else if (relativeWord && mte.EntriesList.length === 0) {
                const expressions: MultiTempoExpression[] = mte.SourceMeasureParent.TempoExpressions;
                expressions.splice(expressions.indexOf(mte), 1);
                continue;
            }
            // (a comparing word gets here with a metronome mark, which is before it in the list and gives the tempo)
            if ((mte.InstantaneousTempo?.isPassingTempoWord() || TemposCalculator.isComparingWord(mte)) && !(mte.PlaybackTempoInBpm > 0)) {
                mte.InstantaneousTempo.TempoInBpm = previousTempo;
            }
            if (previousMte === null || mte.AbsoluteTimestamp !== previousMte.AbsoluteTimestamp) {
                // Here we make sure that all Inst tempos have a non-zero BPM.
                if (mte.InstantaneousTempo != null && mte.InstantaneousTempo.TempoInBpm === 0.0) {
                    const ite: InstantaneousTempoExpression = mte.InstantaneousTempo;
                    /** A metronome mark without a BPM, e.g. a note equation (a metric modulation or a swing mark), or bad input data:
                     *  it keeps the tempo in force, changed by the ratio of a note equation's sides (1 for a swing mark).
                     */
                    if (ite.isMetronomeMark) {
                        const factor: Fraction = ite.getNoteEquationTempoFactor();
                        ite.TempoInBpm = previousTempo * factor.GetExpandedNumerator() / factor.Denominator;
                    } else if (ite.TempoType === TempoType.inst) {
                        // An inst tempo should normally have a non-zero BPM.
                        ite.TempoInBpm = InstantaneousTempoExpression.getDefaultValueForInstTempo(ite.InstTempo);
                    } else if (ite.TempoType === TempoType.addon) {
                        /** A word that only qualifies the tempo ("poco rit.", "Grazioso", "Sostenuto") has no BPM of its own:
                         *  it keeps the tempo in force, as osmd-dart: its TempoInBpm is the tempo in force (quarter notes per
                         *  minute), not 0, so that the tempo of a word reads the same as a metronome mark's. (Playback keeps the
                         *  tempo in force either way, see MusicPartManagerIterator.updateCurrentBpm().) */
                        ite.TempoInBpm = previousTempo;
                    }
                    // A change word (e.g. rit.) and a word with only add-ons (e.g. poco rit., molto accel.) have no tempo of their own:
                    //   0 BPM keeps the tempo in force (MusicPartManagerIterator.updateCurrentBpm()). A return to a tempo gets that tempo.
                    // A change tempo will have a 0 BPM unless it was set by #calculatePrimoTempo, because it was on the first measure.
                    if (ite.TempoType === TempoType.change) {
                        switch (ite.ChangeSubType) {
                            case ChangeSubType.atempo:
                                {
                                    ite.TempoInBpm = aTempo;
                                    break;
                                }
                            case ChangeSubType.doppioMovimento:
                                {
                                    ite.TempoInBpm = previousTempo * 2;
                                    break;
                                }
                            case ChangeSubType.tempoprimo:
                                {
                                    ite.TempoInBpm = primoTempo;
                                    break;
                                }
                            default:
                                {
                                    break;
                                }
                        }
                    }
                }
                // Keep explicit sound BPM over simultaneous inferred values as the baseline for later marks, and a metronome mark
                //   over the default BPM of a word given with it ("Allegro", quarter = 100: 100, also at a later "a tempo").
                if (mte.PlaybackTempoInBpm > 0) {
                    previousTempo = mte.PlaybackTempoInBpm;
                    tempoTimestamp = mte.AbsolutePlaybackTimestamp;
                } else if (mte.InstantaneousTempo?.TempoInBpm > 0) {
                    if (!mte.AbsolutePlaybackTimestamp.Equals(tempoTimestamp)) {
                        previousTempo = mte.InstantaneousTempo.TempoInQuarterNotesPerMinute;
                        tempoTimestamp = mte.AbsolutePlaybackTimestamp;
                    } else if (mte.InstantaneousTempo.TempoInQuarterNotesPerMinute !== previousTempo) {
                        mte.PlaybackTempoInBpm = previousTempo;
                    }
                }
                // "a tempo" returns to the tempo before the latest temporary change: before its timestamp, so also before
                //   a metronome mark given with it (e.g. piu mosso with a BPM). At the start, a temporary-looking word gives
                //   the tempo of the piece (e.g. Poco allegretto). "a tempo" itself keeps the tempo to return to.
                if (relativeWord?.factor && /^tranquillo/.test(relativeWord.word)) {
                    // "Tranquillo." alone is a section, no temporary change: "a tempo" returns to it only after a rit. in it, and
                    //   otherwise to what it did before (Nielsen, Flute Concerto II m187-231: the tempo of the march).
                } else if (relativeWord?.factor) {
                    aTempo = relative.before;
                } else if (rubatos.has(mte)) {
                    // It keeps the tempo in force and the one to return to: "più largo", "rubato", "a tempo" returns to
                    //   the tempo before "più largo".
                } else if (TemposCalculator.isTemporaryChange(mte) && !isAtStart && !(relativeWord && mte.PlaybackTempoInBpm > 0)) {
                    aTempo = tempoBeforeTimestamp;
                } else if (mte.InstantaneousTempo?.ChangeSubType !== ChangeSubType.atempo) {
                    aTempo = previousTempo;
                }
            }
            /** Here we process two mte entries with the same TimeStamp.
             *
             * They have been sorted by #myTempoSorter.Compare so that the 'prev' one
             *  has higher priority than 'this' one.
             * - If 'prev' and 'this' both have Inst, then 'this' Inst is lower priority. Delete 'this' Inst.
             * - If 'prev' and 'this' both have Cont, then delete 'this' Cont.
             * - If 'prev' does not have Cont and 'this' has Cont, then move 'this' Cont to 'prev'.
             *
             * \todo This should be looked at. Are there priorities between Cont labels?
             */
            else {
                if (previousMte != null || mte.AbsoluteTimestamp === previousMte.AbsoluteTimestamp) {
                    if (previousMte.InstantaneousTempo != null && mte.InstantaneousTempo != null) {
                        mte.clearInstantaneousTempo();
                    }
                    if (mte.ContinuousTempo != null) {
                        if (previousMte.ContinuousTempo === null) {
                            previousMte.addExpression(mte.ContinuousTempo, "");
                        }
                        mte.clearContinuousTempo();
                    }
                }
            }
            // If, after the above processing, 'this' mte doesn't have either Inst or Cont, discard it.
            if (mte.InstantaneousTempo === null && mte.ContinuousTempo === null) {
                // discard this mte and move on
                const indexInList: number = mte.SourceMeasureParent.TempoExpressions.indexOf(mte);
                if (indexInList >= 0) {
                    mte.SourceMeasureParent.TempoExpressions.splice(indexInList, 1);
                }
            } else {
                ExpressionsList.push(mte);
                previousMte = mte;
            }
        }
        previousTempo = primoTempo;
        tempoTimestamp = undefined;
        for (let exp_index: number = 0; exp_index < ExpressionsList.length; exp_index++) {
            const mte: MultiTempoExpression = ExpressionsList[exp_index];
            if (mte.PlaybackTempoInBpm > 0) {
                previousTempo = mte.PlaybackTempoInBpm;
                tempoTimestamp = mte.AbsolutePlaybackTimestamp;
            } else if (mte.InstantaneousTempo?.TempoInBpm > 0 && !mte.AbsolutePlaybackTimestamp.Equals(tempoTimestamp)) {
                previousTempo = mte.InstantaneousTempo.TempoInQuarterNotesPerMinute;
                tempoTimestamp = mte.AbsolutePlaybackTimestamp;
            }
            if (mte.ContinuousTempo != null) {
                const cte: ContinuousTempoExpression = mte.ContinuousTempo;
                cte.StartTempo = previousTempo;
                const startMeasureIdx: number = mte.SourceMeasureParent.measureListIndex;
                let endMeasureIdx: number = startMeasureIdx;
                const maxEndMeasureIdx: number = Math.min(startMeasureIdx + musicSheet.Rules.TempoChangeMeasureValidity, musicSheet.SourceMeasures.length - 1);
                while (endMeasureIdx <= maxEndMeasureIdx) {
                    const currentMeasure: SourceMeasure = musicSheet.SourceMeasures[endMeasureIdx];
                    // check if this measure ends a repetition
                    // or ends a movement (end line given)
                    // or simply is the last measure:
                    const endsMovement: boolean = currentMeasure.endingBarStyleEnum === SystemLinesEnum.ThinBold;
                    if (currentMeasure.endsWithLineRepetition() || endsMovement || endMeasureIdx === musicSheet.SourceMeasures.length - 1) {
                        break;
                    }
                    // check if the measure starts with a repetition
                    // or with a key change:
                    // then take the previous measure as end measure:
                    else
                    // if (endMeasureIdx > startMeasureIdx && (beginsRepetition || currentMeasure.beginsWithKeyChange(mte.ContinuousTempo.StaffNumber))) {
                    // TODO what does a key change have to do with tempo?
                    if (endMeasureIdx > startMeasureIdx && currentMeasure.beginsWithRepetition()) {
                        endMeasureIdx--;
                        break;
                    } else {
                        endMeasureIdx++;
                    }
                }
                const endMeasure: SourceMeasure = musicSheet.SourceMeasures[endMeasureIdx];
                // set the end timestamp to slightly before the end of the found end measure:
                // (slightly before is needed to not include the first note of the next measure)
                let endTimestamp: Fraction = Fraction.plus(endMeasure.AbsoluteTimestamp, Fraction.minus(endMeasure.Duration, new Fraction(1, 64)));
                let nextTimestamp: Fraction;
                if (exp_index < ExpressionsList.length - 1) {
                    nextTimestamp = ExpressionsList[exp_index + 1].AbsolutePlaybackTimestamp;
                    if (nextTimestamp.RealValue < endTimestamp.RealValue) {
                        endTimestamp = nextTimestamp;
                    }
                }
                cte.AbsoluteEndTimestamp = endTimestamp;
                let Adjustment: number = cte.StartTempo * (1.0 - musicSheet.Rules.TempoContinousFactor) * cte.getTempoFactor();
                // to have some length influence but not too much:
                // switched to 4th-root, make adjustment=1.0 after 2 measures, set minimum to 0.6:
                Adjustment *= (Math.pow(Math.max(0.6, Math.min(cte.AbsoluteTimeSpan, 2.0) / 2.0), 1.0 / 4.0));
                cte.EndTempo = cte.StartTempo + Adjustment;
            }
        }
        musicSheet.TimestampSortedTempoExpressionsList = ExpressionsList;
        if (ExpressionsList[0]?.AbsolutePlaybackTimestamp.RealValue === 0 &&
            (ExpressionsList[0].InstantaneousTempo || ExpressionsList[0].PlaybackTempoInBpm > 0)) {
            musicSheet.DefaultStartTempoInBpm = primoTempo;
        }
    }
    /** Whether the expression is a tempo word that only compares with the tempo in force, see relativeTempoFactor(). */
    private static isComparingWord(mte: MultiTempoExpression): boolean {
        return mte.InstantaneousTempo?.TempoType === TempoType.inst &&
            !!InstantaneousTempoExpression.relativeTempoFactor(mte.InstantaneousTempo.Label);
    }

    /** Which of the expressions at one moment gives the tempo, the lowest first: a metronome mark, a return to a known tempo
     *  ("a tempo", "Tempo I"), a word with only a default BPM ("Allegro"), a word that compares with the tempo in force
     *  ("Plus lent"), and those without a tempo (see TempoSorter, whose order the drawing keeps). Same rule as osmd-dart. */
    private static playbackPriority(mte: MultiTempoExpression): number {
        const isReturn: boolean = mte.InstantaneousTempo?.TempoType === TempoType.change &&
            mte.InstantaneousTempo.ChangeSubType !== ChangeSubType.none;
        return isReturn ? 1.5 : TemposCalculator.isComparingWord(mte) ? 4.5 : TempoSorter.calcSortPriority(mte);
    }

    /** Different sound tempos at one moment: the one given with a metronome mark is the printed tempo ("Lento", quarter = 42 with
     *  sound 42, and another "Lento" with sound 52.5: 42; the first of different marks), otherwise the last one read replaces those before it ("Rit." with a
     *  sound at the end of a measure, and "Più lento" at the start of the next). Same rule as osmd-dart. */
    private static resolveSimultaneousSoundTempos(sorted: MultiTempoExpression[], readingOrder: Map<MultiTempoExpression, number>): void {
        for (let start: number = 0, end: number; start < sorted.length; start = end) {
            end = start + 1;
            while (end < sorted.length && sorted[end].AbsolutePlaybackTimestamp.Equals(sorted[start].AbsolutePlaybackTimestamp)) {
                end++;
            }
            const sounds: MultiTempoExpression[] = sorted.slice(start, end).filter(mte => mte.PlaybackTempoInBpm > 0)
                .sort((x, y) => readingOrder.get(x) - readingOrder.get(y));
            const giving: MultiTempoExpression = sounds.find(mte => mte.InstantaneousTempo?.isMetronomeMark) ?? sounds[sounds.length - 1];
            for (const mte of sounds) {
                mte.PlaybackTempoInBpm = giving.PlaybackTempoInBpm;
            }
        }
    }

    /** Lets playback follow the tempo words that are read as plain words because of the punctuation after them ("Lento.",
     *  "Tempo I.", see InstantaneousTempoExpression.punctuatedTempoWord()): each gets a MultiTempoExpression without
     *  entries, like a sound tempo without a printed one, so that nothing of the drawing changes. Not where the score gives
     *  a tempo at that moment. Returns those that return to an earlier tempo, whose BPM is known in time order only.
     */
    private static addPunctuatedTempoWords(musicSheet: MusicSheet): Map<MultiTempoExpression, ChangeSubType> {
        const returnWords: Map<MultiTempoExpression, ChangeSubType> = new Map();
        for (const measure of musicSheet.SourceMeasures) {
            for (const multiExpression of [].concat(...measure.StaffLinkedExpressions) as MultiExpression[]) {
                for (const unknown of multiExpression.UnknownList) {
                    const word: string = InstantaneousTempoExpression.punctuatedTempoWord(unknown.Label);
                    if (!word) {
                        continue;
                    }
                    const timestamp: Fraction = multiExpression.Timestamp;
                    if (measure.TempoExpressions.some(other => other.Timestamp.Equals(timestamp) && (other.PlaybackTempoInBpm > 0 ||
                        returnWords.has(other) || (other.InstantaneousTempo && other.InstantaneousTempo.TempoType !== TempoType.addon)))) {
                        continue;
                    }
                    const tempo: MultiTempoExpression = new MultiTempoExpression(measure, timestamp.clone());
                    const instantaneousTempo: InstantaneousTempoExpression =
                        new InstantaneousTempoExpression(word, PlacementEnum.Above, 1, 0, tempo);
                    if (instantaneousTempo.TempoType === TempoType.inst) {
                        tempo.PlaybackTempoInBpm = instantaneousTempo.TempoInBpm;
                    } else if (instantaneousTempo.ChangeSubType !== ChangeSubType.none) {
                        returnWords.set(tempo, instantaneousTempo.ChangeSubType);
                    } else {
                        continue; // e.g. "rubato." has no tempo
                    }
                    measure.TempoExpressions.push(tempo);
                }
            }
        }
        return returnWords;
    }

    /** The expressions whose words only compare with the tempo in force ("più lento", "Molto meno") or end such a change, see
     *  InstantaneousTempoExpression.relativeTempoWord(). Playback takes the tempo from this, the drawing doesn't change: words
     *  that are no tempo expression get one without entries. Not at the start of the piece, nor where the score gives a tempo
     *  at that moment.
     */
    private static findRelativeTempoWords(musicSheet: MusicSheet,
                                          returnWords: Map<MultiTempoExpression, ChangeSubType>): Map<MultiTempoExpression, RelativeTempoWord> {
        const words: Map<MultiTempoExpression, RelativeTempoWord> = new Map();
        const givesTempo: (tempo: InstantaneousTempoExpression) => boolean = tempo => tempo?.isMetronomeMark ||
            tempo?.TempoType === TempoType.change && tempo.ChangeSubType !== ChangeSubType.none ||
            tempo?.TempoType === TempoType.inst && !InstantaneousTempoExpression.relativeTempoFactor(tempo.Label);
        for (const measure of musicSheet.SourceMeasures) {
            const wordsHere: [Fraction, RelativeTempoWord, MultiTempoExpression][] = [];
            for (const tempo of measure.TempoExpressions) {
                for (const entry of tempo.EntriesList) {
                    wordsHere.push([tempo.Timestamp, InstantaneousTempoExpression.relativeTempoWord(entry.label), tempo]);
                }
            }
            for (const staffExpressions of measure.StaffLinkedExpressions) {
                for (const { Timestamp, UnknownList } of staffExpressions) {
                    for (const unknown of UnknownList) {
                        // "meno" above the staff is a tempo unless its dynamic is there too ("meno f" over a voice)
                        const isTempoPlace: boolean = unknown.Placement === PlacementEnum.Above && !staffExpressions.some(other =>
                            other.Timestamp.Equals(Timestamp) && other.InstantaneousDynamic?.Placement === PlacementEnum.Above);
                        wordsHere.push([Timestamp, InstantaneousTempoExpression.relativeTempoWord(unknown.Label, isTempoPlace), undefined]);
                    }
                }
            }
            // (a comparison before a return at the same moment)
            wordsHere.sort((a, b) => (a[1]?.factor ? 0 : 1) - (b[1]?.factor ? 0 : 1));
            for (const [timestamp, word, expression] of wordsHere) {
                const sameMoment: MultiTempoExpression[] = measure.TempoExpressions.filter(other => other.Timestamp.Equals(timestamp));
                if (!word || Fraction.plus(measure.AbsoluteTimestamp, timestamp).RealValue === 0 ||
                    sameMoment.some(other => words.has(other) ? !expression || !word.factor : other.PlaybackTempoInBpm > 0 ||
                        returnWords.has(other) || givesTempo(other.InstantaneousTempo))) {
                    continue;
                }
                const tempo: MultiTempoExpression = expression ?? new MultiTempoExpression(measure, timestamp.clone());
                if (!expression) {
                    measure.TempoExpressions.push(tempo);
                }
                words.set(tempo, word);
            }
        }
        return words;
    }

    /** Whether the expression changes the tempo in force for a while, so that "a tempo" returns to the tempo before it:
     *  a continuous tempo (e.g. poco riten.) or a relative instantaneous one (e.g. rit., poco rit., piu lento).
     */
    private static isTemporaryChange(mte: MultiTempoExpression): boolean {
        if (mte.InstantaneousTempo) {
            return mte.InstantaneousTempo.isTemporaryChange();
        }
        return mte.ContinuousTempo !== undefined;
    }
    /** Whether the expression is a "rubato" that gives no tempo itself (by a sound tempo),
     *  see InstantaneousTempoExpression.isRubato().
     */
    private static isRubatoOnly(mte: MultiTempoExpression): boolean {
        return !!mte.InstantaneousTempo?.isRubato() && !mte.ContinuousTempo && !(mte.PlaybackTempoInBpm > 0);
    }
    /** Clean the start of the  expressions list and return the TempoPrimo BPM (in quarter notes per minute).
     *
     * Use the initial setting until the first playback instruction, or resolve an instruction at time zero.
     * Return that BPM for TempoPrimo; a later instruction must not become the starting tempo.
     */
    private static cleanExpListStartingEntry(ms: MusicSheet, ExpList: MultiTempoExpression[]): number {
        // if there is no mte given at the start of the piece:
        if (ExpList.length === 0 || ExpList[0].AbsolutePlaybackTimestamp.RealValue !== 0) {
            return ms.DefaultStartTempoInBpm || ms.userStartTempoInBPM;
        }
        let soundTempo: number = ExpList[0].PlaybackTempoInBpm;
        for (let i: number = 1; i < ExpList.length && ExpList[i].AbsolutePlaybackTimestamp.RealValue === 0; i++) {
            if (ExpList[i].PlaybackTempoInBpm > 0) {
                soundTempo = ExpList[i].PlaybackTempoInBpm;
            }
        }
        if (ExpList[0].EntriesList.length === 0) {
            // a sound tempo without a printed tempo: use it without generating a tempo mark
            return soundTempo;
        }
        if (!ExpList[0].InstantaneousTempo) {
            const I: InstantaneousTempoExpression = new InstantaneousTempoExpression("*generated", PlacementEnum.Above, 1, 0, ExpList[0], true);
            ExpList[0].addExpression(I, "");
        }
        const Inst0: InstantaneousTempoExpression = ExpList[0].InstantaneousTempo;
        if (!(Inst0.TempoInBpm > 0)) {
            // Missing BPM can be 0, or undefined for a generated expression or an unknown tempo word.
            if (soundTempo > 0) {
                Inst0.TempoInBpm = soundTempo;
            } else if (ms.DefaultStartTempoInBpm > 0) {
                Inst0.TempoInBpm = ms.DefaultStartTempoInBpm;
            } else {
                Inst0.TempoInBpm = InstantaneousTempoExpression.getDefaultValueForInstTempo(InstTempo.moderato);
            }
        }
        return soundTempo > 0 ? soundTempo : Inst0.TempoInQuarterNotesPerMinute;
    }
}
export class TempoSorter {
    // constructor() {
        // super();
        // TypeInfo.SetPrototypeOf(this, TempoSorter.prototype);
    // }
    /** Sort for processing
     *
     * \details Sort by AbsoluteTimeStamp, followed by metronomeMark, Inst, atempo, tempoprimo, Cont
     */
    public static Compare(x: MultiTempoExpression, y: MultiTempoExpression): number {
        let ret: number = 0;
        ret = TempoSorter.CompareNumber(x.AbsolutePlaybackTimestamp.RealValue, y.AbsolutePlaybackTimestamp.RealValue);
        if (ret !== 0) {
            return ret;
        }
        const sortPriorityX: number = TempoSorter.calcSortPriority(x);
        const sortPriorityY: number = TempoSorter.calcSortPriority(y);
        ret = TempoSorter.CompareNumber(sortPriorityX, sortPriorityY);
        return ret;
    }
    public static calcSortPriority(z: MultiTempoExpression): number {
        if (z.InstantaneousTempo != null) {
            switch (z.InstantaneousTempo.TempoType) {
                case TempoType.metronomeMark:
                    {
                        return 1;
                    }
                case TempoType.inst:
                    {
                        return 2;
                    }
                case TempoType.change:
                    {
                        switch (z.InstantaneousTempo.ChangeSubType) {
                            case ChangeSubType.atempo:
                            case ChangeSubType.doppioMovimento:
                                {
                                    return 3;
                                }
                            case ChangeSubType.tempoprimo:
                                {
                                    return 4;
                                }
                            default:
                                break;
                        }
                        break;
                    }
                default: {
                    break;
                }
            }
            return 5;
        } else {
            return 9;
        }
    }
    public static CompareNumber(a: number, b: number): number {
        if (a < b) {
            return -1;
        } else if (a === b) {
            return 0;
        } else {
            return 1;
        }
    }
}
