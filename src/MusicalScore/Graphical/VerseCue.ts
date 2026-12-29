import { Fraction } from "../../Common/DataObjects/Fraction";
import { TextAlignmentEnum } from "../../Common/Enums/TextAlignment";
import { Label } from "../Label";
import { PlacementEnum } from "../VoiceData/Expressions/AbstractExpression";
import { UnknownExpression } from "../VoiceData/Expressions/UnknownExpression";
import { SourceMeasure } from "../VoiceData/SourceMeasure";
import { GraphicalLabel } from "./GraphicalLabel";
import { GraphicalLyricEntry } from "./GraphicalLyricEntry";
import { GraphicalMeasure } from "./GraphicalMeasure";
import { GraphicalStaffEntry } from "./GraphicalStaffEntry";
import { EngravingRules } from "./EngravingRules";

/**
 * The words written once for each verse at a note with two or more verses: the same words below the staff as many times as
 * the note has verses, e.g. who sings the next words, "CHO." before "(So's" and before "(Red," (Cohan, The Yankee Doodle Boy
 * m21, m38). They belong to the verses' rows, left of their syllables, as printed: as words they stood over each other between
 * the staff and the lyrics. Same as osmd-dart (verse_cue.dart).
 * @returns the words, all alike, or none
 */
export function verseCueWords(sourceMeasure: SourceMeasure, staffIndex: number, timestamp: Fraction): UnknownExpression[] {
    const words: UnknownExpression[] = [].concat(...(sourceMeasure?.StaffLinkedExpressions[staffIndex] ?? [])
        .filter(expression => expression.Timestamp.Equals(timestamp))
        .map(expression => expression.UnknownList.filter(text => text.Placement === PlacementEnum.Below)));
    if (words.length < 2 || !words[0].Label?.trim() || words.some(text => text.Label !== words[0].Label)) {
        return [];
    }
    const verses: Set<string> = new Set<string>();
    for (const container of sourceMeasure.VerticalSourceStaffEntryContainers) {
        if (!container.Timestamp.Equals(timestamp)) {
            continue;
        }
        for (const voiceEntry of container.StaffEntries[staffIndex]?.VoiceEntries ?? []) {
            for (const lyric of voiceEntry.IsGrace ? [] : voiceEntry.LyricsEntries.values()) {
                if (lyric.placementAbove) {
                    return [];
                }
                verses.add(lyric.VerseNumber);
            }
        }
    }
    return verses.size === words.length ? words : [];
}

/**
 * Gives the syllables of a staff entry the words of verseCueWords(), if there are any (GraphicalLyricEntry.VerseCue), and their
 * boxes the room for them at the left, which spaces the syllable before.
 */
export function attachVerseCues(staffEntry: GraphicalStaffEntry, rules: EngravingRules): void {
    const measure: SourceMeasure = staffEntry.parentMeasure.parentSourceMeasure;
    const words: UnknownExpression = rules.RenderLyrics && staffEntry.LyricsEntries.length > 1 ?
        verseCueWords(measure, staffEntry.parentMeasure.ParentStaff.idInMusicSheet, staffEntry.relInMeasureTimestamp)[0] : undefined;
    if (!words) {
        return;
    }
    for (const lyric of staffEntry.LyricsEntries) {
        if (lyric.VerseCue) {
            continue;
        }
        lyric.VerseCue = cueLabel(words, rules);
        lyric.GraphicalLabel.PositionAndShape.BorderMarginLeft -= lyric.VerseCue.PositionAndShape.Size.width + rules.LyricVerseNumberXMargin;
    }
}

function cueLabel(words: UnknownExpression, rules: EngravingRules): GraphicalLabel {
    const label: Label = new Label(words.Label.trim());
    label.fontStyle = words.fontStyle;
    label.colorDefault = rules.DefaultColorLyrics;
    const graphicalLabel: GraphicalLabel = new GraphicalLabel(label, rules.LyricsHeight, TextAlignmentEnum.RightBottom, rules);
    graphicalLabel.setLabelPositionAndShapeBorders();
    return graphicalLabel;
}

/** How far the words at the first note of the next measure (verseCueWords()) reach back over the barline, 0 without any: the
 *  last syllables of the measure end before them. (A left-aligned syllable starts about at its measure's barline.) */
export function verseCueOverhang(measure: GraphicalMeasure, rules: EngravingRules): number {
    const source: SourceMeasure = measure.parentSourceMeasure;
    const next: SourceMeasure = measure.ParentStaff.ParentInstrument.GetMusicSheet.SourceMeasures[source?.measureListIndex + 1];
    const words: UnknownExpression = rules.RenderLyrics ?
        verseCueWords(next, measure.ParentStaff.idInMusicSheet, new Fraction(0, 1))[0] : undefined;
    return words ? cueLabel(words, rules).PositionAndShape.Size.width + rules.LyricVerseNumberXMargin : 0;
}

/** The labels of the syllables' words (attachVerseCues()) in a staff line, at the left of the first letters of the syllables,
 *  one under the other. */
export function placeVerseCues(lyrics: GraphicalLyricEntry[], staffEntry: GraphicalStaffEntry, rules: EngravingRules): GraphicalLabel[] {
    const labels: GraphicalLabel[] = [];
    const cued: GraphicalLyricEntry[] = lyrics.filter(lyric => lyric.VerseCue);
    const entryX: number = staffEntry.PositionAndShape.RelativePosition.x + staffEntry.parentMeasure.PositionAndShape.RelativePosition.x;
    const x: number = Math.min(...cued.map(lyric => entryX + lyric.GraphicalLabel.PositionAndShape.RelativePosition.x +
        lyric.GraphicalLabel.PositionAndShape.BorderLeft)) - rules.LyricVerseNumberXMargin;
    for (const lyric of cued) {
        const label: GraphicalLabel = lyric.VerseCue;
        label.PositionAndShape.Parent = staffEntry.parentMeasure.ParentStaffLine.PositionAndShape;
        label.PositionAndShape.RelativePosition.x = Math.max(x, -label.PositionAndShape.BorderMarginLeft);
        label.PositionAndShape.RelativePosition.y = lyric.VerseLineY;
        labels.push(label);
    }
    return labels;
}
