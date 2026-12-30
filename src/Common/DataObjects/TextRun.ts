import { FontStyles } from "../Enums/FontStyles";

/** A part of a text in a font style and size of its own: the names in small capitals within an italic stage direction
 *  (Sullivan, When You're Lying Awake m196). Same as osmd-dart. */
export class TextRun {
    public readonly length: number;
    public readonly fontStyle: FontStyles;
    public readonly scale: number;

    /**
     * @param length the characters of the part that are not white space, so that the runs of a text hold for it whatever its
     *  line breaks
     * @param fontStyle
     * @param scale the size relative to the text's
     */
    constructor(length: number, fontStyle: FontStyles, scale: number) {
        this.length = length;
        this.fontStyle = fontStyle;
        this.scale = scale;
    }

    /** `line` cut where the font changes, its first character being the `offset`th of the text of `runs` (white space not
     *  counted). White space goes with the characters before it. The part past the runs is in `fontStyle`. */
    public static split(runs: TextRun[], line: string, offset: number,
                        fontStyle: FontStyles): {text: string, fontStyle: FontStyles, scale: number}[] {
        const parts: {text: string, fontStyle: FontStyles, scale: number}[] = [];
        let index: number = 0;
        let left: number = offset;
        const skip: () => void = () => {
            while (index < runs.length && left >= runs[index].length) {
                left -= runs[index++].length;
            }
        };
        skip();
        let start: number = 0;
        let current: number = index;
        const add: (end: number) => void = (end: number) => {
            if (end > start) {
                const run: TextRun = runs[current];
                parts.push({ text: line.substring(start, end), fontStyle: run ? run.fontStyle : fontStyle, scale: run?.scale ?? 1 });
                start = end;
            }
        };
        for (let i: number = 0; i < line.length; i++) {
            if (line[i].trim() === "") {
                continue;
            }
            if (index !== current) {
                add(i);
                current = index;
            }
            left++;
            skip();
        }
        add(line.length);
        return parts;
    }

    /** The characters of `text` that are not white space. */
    public static count(text: string): number {
        return text.replace(/\s/g, "").length;
    }
}
