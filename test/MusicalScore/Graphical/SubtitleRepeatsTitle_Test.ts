import { expect } from "vitest";
import { MusicSheetCalculator } from "../../../src/MusicalScore/Graphical/MusicSheetCalculator";

/**
 * The subtitle (movement-title) is not drawn when it only repeats the title. Catalog copies put the movement
 * into the work-title ("Concerts royaux, Premier Concert — 5. Gigue") and keep the movement-title ("5. Gigue"),
 * so the movement was printed twice. Same rule and cases as osmd-dart test/sheet_subtitle_repeats_title_test.dart.
 */
describe("MusicSheetCalculator.subtitleRepeatsTitle", () => {
    const repeats: (title: string, subtitle: string) => boolean =
        (title: string, subtitle: string): boolean => MusicSheetCalculator.subtitleRepeatsTitle(title, subtitle);

    it("same string, ignoring outer and repeated spaces", () => {
        expect(repeats("Cantabile et Presto", " Cantabile  et Presto ")).toBe(true);
    });

    it("title ends with the subtitle after a separator", () => {
        expect(repeats("Concerts royaux, Premier Concert — 5. Gigue", "5. Gigue")).toBe(true);
        expect(repeats("Oboe Sonata — I. Andantino", "I. Andantino")).toBe(true);
        expect(repeats("String Quartet in G minor, Op.14 — I. Allegro appassionato", "Allegro appassionato")).toBe(true);
    });

    it("subtitle is the title with a leading number", () => {
        expect(repeats("Almen se non poss’io", "13. Almen se non poss’io")).toBe(true);
        expect(repeats("Lied der Suleika", "9. Lied der Suleika")).toBe(true);
        expect(repeats("Andantino", "No. 3 Andantino")).toBe(true);
    });

    it("a subtitle that is only the movement number of the title", () => {
        expect(repeats("Mass in B minor, BWV 232 — 6. Gratias agimus tibi", "6")).toBe(true);
        expect(repeats("Mass in B minor, BWV 232 — 7a. Domine Deus", "7a")).toBe(true);
        expect(repeats("Symphony No.5", "5")).toBe(false);
        expect(repeats("Sonata — 2. Adagio", "3")).toBe(false);
    });

    it("a different subtitle is kept", () => {
        expect(repeats("Symphony No.5", "Allegro")).toBe(false);
        expect(repeats("String Quartet No.18 in A major, K.464", "Menuetto and Trio")).toBe(false);
        expect(repeats("Mass in B minor, BWV 232 — 4. Gloria in excelsis — Et in terra pax",
                       "Gloria in excelsis. Et in terra pax")).toBe(false);
    });

    it("a title ending with the subtitle only across a word space is kept", () => {
        expect(repeats("Concert Allegro", "Allegro")).toBe(false);
        expect(repeats("Ave Maria", "Maria")).toBe(false);
    });

    it("empty title or subtitle never repeats", () => {
        expect(repeats("", "Allegro")).toBe(false);
        expect(repeats("Allegro", "")).toBe(false);
        expect(repeats("Allegro", "5. ")).toBe(false);
    });
});
