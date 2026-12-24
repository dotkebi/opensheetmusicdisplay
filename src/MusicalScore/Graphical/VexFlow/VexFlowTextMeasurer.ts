import {ITextMeasurer} from "../../Interfaces/ITextMeasurer";
import {Fonts} from "../../../Common/Enums/Fonts";
import {FontStyles} from "../../../Common/Enums/FontStyles";
import {VexFlowConverter} from "./VexFlowConverter";
import { EngravingRules } from "../EngravingRules";
/**
 * Created by Matthias on 21.06.2016.
 */

export class VexFlowTextMeasurer implements ITextMeasurer {
    constructor(rules: EngravingRules) {
        this.canvas = document.createElement("canvas");
        this.context = this.canvas.getContext("2d");
        this.rules = rules;
    }
    private canvas: HTMLCanvasElement;
    // The context of a canvas used internally to compute font sizes
    private context: CanvasRenderingContext2D;
    public fontSize: number = 20;
    public fontSizeStandard: number = this.fontSize;
    private rules: EngravingRules;

    public computeTextWidthToHeightRatio(text: string, font: Fonts, style: FontStyles,
                                         fontFamily: string = undefined,
                                         fontSize: number = this.fontSize): number {
        this.usePageLanguage();
        this.context.font = VexFlowConverter.font(fontSize, style, font, this.rules, fontFamily);
        return this.context.measureText(text).width / fontSize;
    }

    public computeTextWidthInCssFont(text: string, cssFont: string): number {
        this.usePageLanguage();
        this.context.font = cssFont;
        return this.context.measureText(text).width;
    }

    /**
     * Gives the canvas the language of the page, which the drawn texts inherit. The canvas isn't in the page, so without it
     * the browser's own language was used: for characters the font doesn't have, e.g. "２．" in Times New Roman, the browser
     * chooses another font by the language, so a text could be measured in another font than the one it is drawn in
     * (0.87 instead of 1 em per character, in a page in English in a browser in Korean).
     * Set for each measurement, as the page can change its language.
     */
    private usePageLanguage(): void {
        const language: string = document.documentElement?.lang ?? "";
        if (this.canvas.lang !== language) {
            this.canvas.lang = language;
        }
    }

    // public computeTextWidth(text: string, font: Fonts, style: FontStyles,
    //     fontFamily: string = undefined,
    //     fontSize: number = this.fontSize): number {
    //     this.context.font = VexFlowConverter.font(fontSize, style, font, this.rules, fontFamily);
    //     return this.context.measureText(text).width / 10.0;
    //     // TODO this shifts the title text of sheets to the right for some reason, maybe because of bigger fontSize?
    // }

    public setFontSize(fontSize: number = this.fontSizeStandard): number {
        this.fontSize = fontSize;
        return fontSize;
    }
}
