import { expect } from "vitest";
import { EngravingRules } from "../../../../src/MusicalScore/Graphical/EngravingRules";
import { VexFlowTextMeasurer } from "../../../../src/MusicalScore/Graphical/VexFlow/VexFlowTextMeasurer";

/**
 * The browser chooses the font for characters that the given font doesn't have by the language of the text. The measurer's
 * canvas isn't in the page, so it used the browser's language instead of the page's, and measured e.g. "２．" narrower than
 * it is drawn (a page in English in a browser in Korean).
 */
describe("VexFlowTextMeasurer in the page's language", () => {
    const font: string = "100px Times New Roman";
    let pageLanguage: string;
    let svg: SVGSVGElement;
    beforeEach(() => {
        pageLanguage = document.documentElement.lang;
        svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        document.body.appendChild(svg);
    });
    afterEach(() => {
        document.documentElement.lang = pageLanguage;
        svg.remove();
    });

    it("measures a text as wide as it is drawn, also after the page changed its language", () => {
        const measurer: VexFlowTextMeasurer = new VexFlowTextMeasurer(new EngravingRules());
        const drawn: SVGTextElement = document.createElementNS("http://www.w3.org/2000/svg", "text");
        drawn.style.font = font;
        svg.appendChild(drawn);
        for (const language of ["en", "ko", "ja", "zh-CN", "en"]) {
            document.documentElement.lang = language;
            for (const text of ["２．", "２．ら", "2. lah"]) {
                drawn.textContent = text;
                expect(measurer.computeTextWidthInCssFont(text, font), `${text} in a page in ${language}`)
                    .to.be.closeTo(drawn.getComputedTextLength(), 1);
            }
        }
    });
});
