import { PointF2D } from "../../Common/DataObjects/PointF2D";
import { LyricsEntry } from "../VoiceData/Lyrics/LyricsEntry";
import { SourceMeasure } from "../VoiceData/SourceMeasure";
import { BoundingBox } from "./BoundingBox";
import { EngravingRules } from "./EngravingRules";
import { GraphicalLyricEntry } from "./GraphicalLyricEntry";
import { GraphicalMeasure } from "./GraphicalMeasure";
import { GraphicalStaffEntry } from "./GraphicalStaffEntry";
import { MusicSystem } from "./MusicSystem";
import { StaffLine } from "./StaffLine";

/** The part of a staff line that the lyrics of a verse take up, in units from the staff line's start. */
interface VerseRange {
    left: number;
    right: number;
    row: number;
}

/**
 * The rows of the lyrics between the staff lines: which verses share a row, and how near the lyrics above a staff line come
 * to the lyrics of the staff line over it. Same as osmd-dart, lib/musical_score/graphical/lyric_rows.dart.
 */
export class LyricRows {

    /**
     * The row (0 = the first one under the staff line) of each of the verses below the staff line. A verse is one row under
     * the verses before it that it meets in the staff line, so that verses following each other share a row: e.g. a refrain
     * with two lines of text, verses 1 and 5, after four verses in the same system has its second line in the second row
     * instead of the fifth (Stockton, Only Trust Him, m10), and a refrain of verse 1 after the second verses 5-8 doesn't
     * leave their first row empty (Watts, At the Cross, m7).
     * @param staffEntries the staff entries of the staff line with lyrics
     * @param verses the verses to give rows to, in their order
     * @param musicSystems all systems, to see which verses are held into this one
     * @param sourceMeasures the measures of the sheet
     * @param gap the least space between two verses in a row
     */
    public static rowsOfVerses(staffLine: StaffLine, staffEntries: GraphicalStaffEntry[], verses: string[],
                               musicSystems: MusicSystem[], sourceMeasures: SourceMeasure[], gap: number): Map<string, number> {
        const ranges: Map<string, VerseRange> = new Map<string, VerseRange>();
        const lastLyrics: Map<string, LyricsEntry> = new Map<string, LyricsEntry>();
        for (const staffEntry of staffEntries) {
            for (const entry of staffEntry.LyricsEntries) {
                const verse: string = entry.LyricsEntry.VerseNumber;
                if (entry.LyricsEntry.placementAbove || !verses.includes(verse)) {
                    continue;
                }
                const { left, right }: { left: number, right: number } = LyricRows.rangeOf(staffEntry, entry);
                const range: VerseRange = ranges.get(verse);
                if (range) {
                    range.right = Math.max(range.right, right);
                } else {
                    ranges.set(verse, { left, right, row: 0 });
                }
                lastLyrics.set(verse, entry.LyricsEntry);
            }
        }
        const present: string[] = verses.filter(verse => ranges.has(verse));
        const meet: (a: VerseRange, b: VerseRange) => boolean = (a, b) => a.left < b.right + gap && b.left < a.right + gap;
        // the dashes or the extend line after a verse's last syllable go on to the end of the staff line, those from the
        //   system before start at the start of it. But there are no dashes through an ending that the verse doesn't sing.
        const startOf: (measure: SourceMeasure) => number = measure => staffLine.Measures.find(
            (m: GraphicalMeasure) => m.parentSourceMeasure === measure)?.PositionAndShape.RelativePosition.x;
        for (const verse of present) {
            const lyric: LyricsEntry = lastLyrics.get(verse);
            if (LyricRows.goesOn(lyric)) {
                const skipped: { first: SourceMeasure, next: SourceMeasure } = LyricRows.endingsSkippedAfter(lyric, sourceMeasures);
                const range: VerseRange = ranges.get(verse);
                range.right = skipped && startOf(skipped.next) === undefined ?
                    Math.max(range.right, startOf(skipped.first) ?? Number.POSITIVE_INFINITY) : Number.POSITIVE_INFINITY;
            }
        }
        if (present.some((verse, index) => present.slice(0, index).some(other => !meet(ranges.get(verse), ranges.get(other))))) {
            for (const verse of present) {
                const lyric: LyricsEntry = LyricRows.lastLyricBefore(staffLine, verse, musicSystems);
                if (lyric && LyricRows.goesOn(lyric)) {
                    const next: SourceMeasure = LyricRows.endingsSkippedAfter(lyric, sourceMeasures)?.next;
                    const range: VerseRange = ranges.get(verse);
                    range.left = Math.min(range.left, startOf(next) ?? Number.NEGATIVE_INFINITY);
                }
            }
        }
        const rows: Map<string, number> = new Map<string, number>();
        present.forEach((verse, index) => {
            const range: VerseRange = ranges.get(verse);
            for (const other of present.slice(0, index)) {
                if (meet(range, ranges.get(other))) {
                    range.row = Math.max(range.row, ranges.get(other).row + 1);
                }
            }
            rows.set(verse, range.row);
        });
        return rows;
    }

    /** The range of the lyrics above the staff line (placement="above"), undefined without any. */
    public static rangeOfLyricsAbove(staffLine: StaffLine): { left: number, right: number } {
        let range: { left: number, right: number } = undefined;
        LyricRows.forEachLyric(staffLine, true, (entry, left, right) => {
            range = { left: Math.min(left, range?.left ?? left), right: Math.max(right, range?.right ?? right) };
        });
        return range;
    }

    /**
     * Moves the lyrics above a staff line up to the row under the lyrics of the staff line over it, of the same instrument:
     * in a hymn on two staves, the words of the lower voices answering the upper ones ("sunshine in the soul" under
     * "sunshine", Sweney, Sunshine in the Soul, m12-16) stood four verses away from them, right above the lower staff, when
     * the verses end in the same system. The staff lines stay where they are.
     * To be called with the final distances between the staff lines; a second call changes nothing.
     */
    public static raiseLyricsAbove(musicSystem: MusicSystem, rules: EngravingRules): void {
        const rowHeight: number = rules.VerticalBetweenLyricsDistance + rules.LyricsHeight;
        for (let i: number = 1; i < musicSystem.StaffLines.length; i++) {
            const upper: StaffLine = musicSystem.StaffLines[i - 1];
            const lower: StaffLine = musicSystem.StaffLines[i];
            const range: { left: number, right: number } = upper.ParentStaff.ParentInstrument === lower.ParentStaff.ParentInstrument &&
                lower.BottomLineOverLyricsAbove !== undefined ? LyricRows.rangeOfLyricsAbove(lower) : undefined;
            if (!range) {
                continue;
            }
            let bottomOver: number = Number.NEGATIVE_INFINITY;
            LyricRows.forEachLyric(upper, false, (entry, left, right) => {
                if (left < range.right && range.left < right) {
                    bottomOver = Math.max(bottomOver, entry.GraphicalLabel.PositionAndShape.RelativePosition.y);
                }
            });
            if (bottomOver === Number.NEGATIVE_INFINITY) {
                continue;
            }
            // not into the notes, dynamics etc. of the upper staff line between its syllables
            bottomOver = Math.max(bottomOver, lower.BottomLineOverLyricsAbove + rules.LyricsYMarginToBottomLine + rules.LyricsYOffsetToStaffHeight);
            let top: number = Number.POSITIVE_INFINITY;
            LyricRows.forEachLyric(lower, true, entry => top = Math.min(top, entry.VerseLineY));
            const distance: number = lower.PositionAndShape.RelativePosition.y - upper.PositionAndShape.RelativePosition.y;
            const lift: number = top + distance - (bottomOver + rowHeight);
            if (lift < 0.05) {
                continue;
            }
            const raised: (position: PointF2D) => PointF2D = position => new PointF2D(position.x, position.y - lift);
            LyricRows.forEachLyric(lower, true, entry => {
                const box: BoundingBox = entry.GraphicalLabel.PositionAndShape;
                box.RelativePosition = raised(box.RelativePosition);
            });
            // the dashes, extend lines and verse numbers of the rows above the staff line
            for (const label of [...lower.LyricsDashes, ...lower.LyricVerseNumberLabels]) {
                if (label.PositionAndShape.RelativePosition.y < 0) {
                    label.PositionAndShape.RelativePosition = raised(label.PositionAndShape.RelativePosition);
                }
            }
            for (const line of lower.LyricLines) {
                if (line.Start.y < 0) {
                    line.Start = raised(line.Start);
                    line.End = raised(line.End);
                }
            }
        }
    }

    private static rangeOf(staffEntry: GraphicalStaffEntry, entry: GraphicalLyricEntry): { left: number, right: number } {
        const box: BoundingBox = entry.GraphicalLabel.PositionAndShape;
        const x: number = staffEntry.parentMeasure.PositionAndShape.RelativePosition.x + staffEntry.PositionAndShape.RelativePosition.x +
            box.RelativePosition.x;
        return { left: x + box.BorderLeft, right: x + box.BorderRight };
    }

    private static forEachLyric(staffLine: StaffLine, above: boolean,
                                action: (entry: GraphicalLyricEntry, left: number, right: number) => void): void {
        for (const measure of staffLine.Measures) {
            for (const staffEntry of measure.staffEntries) {
                for (const entry of staffEntry.LyricsEntries) {
                    if (entry.LyricsEntry.placementAbove === above) {
                        const { left, right }: { left: number, right: number } = LyricRows.rangeOf(staffEntry, entry);
                        action(entry, left, right);
                    }
                }
            }
        }
    }

    /**
     * The endings between the start and end measures of a verse's word that it doesn't sing, because its word goes on in a
     * later ending (Watts, Alas! and did my Savior bleed, m2-6: "sa-" before the endings, "cred" in the 2nd): the first
     * measure of the skipped endings and the first one of the later ending. Undefined if there are none.
     */
    public static endingsSkipped(start: SourceMeasure, end: SourceMeasure, sourceMeasures: SourceMeasure[]):
        { first: SourceMeasure, next: SourceMeasure } {
        const startIndex: number = sourceMeasures.indexOf(start);
        const endIndex: number = sourceMeasures.indexOf(end);
        let first: SourceMeasure = undefined;
        let next: SourceMeasure = undefined;
        for (let index: number = startIndex + 1; startIndex >= 0 && index < endIndex; index++) {
            if (!first && sourceMeasures[index].beginsRepetitionEnding()) {
                first = sourceMeasures[index];
            }
            if (first && sourceMeasures[index].endsRepetitionEnding()) {
                next = sourceMeasures[index + 1].beginsRepetitionEnding() ? sourceMeasures[index + 1] : undefined;
            }
        }
        return next ? { first, next } : undefined;
    }

    /** The next syllable of the word that goes on after a syllable, undefined after the last one. */
    private static nextSyllable(lyric: LyricsEntry): LyricsEntry {
        const syllables: LyricsEntry[] = (lyric.NextWord ?? lyric.Word)?.Syllables ?? [];
        return syllables[syllables.indexOf(lyric) + 1];
    }

    /** Whether dashes or an extend line follow the syllable. */
    private static goesOn(lyric: LyricsEntry): boolean {
        return lyric.extend || LyricRows.nextSyllable(lyric) !== undefined;
    }

    /** The endings between a syllable and the next one of its word that the verse doesn't sing, see endingsSkipped(). */
    private static endingsSkippedAfter(lyric: LyricsEntry, sourceMeasures: SourceMeasure[]): { first: SourceMeasure, next: SourceMeasure } {
        const measureOf: (entry: LyricsEntry) => SourceMeasure = entry =>
            entry?.Parent?.ParentSourceStaffEntry?.VerticalContainerParent?.ParentMeasure;
        return LyricRows.endingsSkipped(measureOf(lyric), measureOf(LyricRows.nextSyllable(lyric)), sourceMeasures);
    }

    /** The verse's last syllable before the staff line's system. */
    private static lastLyricBefore(staffLine: StaffLine, verse: string, musicSystems: MusicSystem[]): LyricsEntry {
        for (let i: number = musicSystems.indexOf(staffLine.ParentMusicSystem) - 1; i >= 0; i--) {
            let last: LyricsEntry = undefined;
            const line: StaffLine = musicSystems[i].StaffLines.find(l => l.ParentStaff === staffLine.ParentStaff);
            if (line) {
                LyricRows.forEachLyric(line, false, entry => last = entry.LyricsEntry.VerseNumber === verse ? entry.LyricsEntry : last);
            }
            if (last) {
                return last;
            }
        }
        return undefined;
    }
}
