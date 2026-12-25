import { expect } from "vitest";
import { OpenSheetMusicDisplay } from "../../../../src/OpenSheetMusicDisplay/OpenSheetMusicDisplay";
import { ArticulationEnum, VoiceEntry } from "../../../../src/MusicalScore/VoiceData/VoiceEntry";
import { TestUtils } from "../../../Util/TestUtils";

describe("<harmonic print-object=\"no\">", (): void => {
    it("is read and not drawn, beside a harmonic or open string that is", async (): Promise<void> => {
        const hidden: string = "<harmonic print-object=\"no\" placement=\"above\"><artificial/></harmonic>";
        const shown: string = "<harmonic placement=\"above\"/>";
        const note: (technical: string) => string = technical =>
            "<note><pitch><step>E</step><octave>5</octave></pitch><duration>1</duration><type>quarter</type><notations><technical>" +
            technical + "</technical></notations></note>";
        const div: HTMLElement = TestUtils.getDivElement(document);
        const osmd: OpenSheetMusicDisplay = TestUtils.createOpenSheetMusicDisplay(div);
        await osmd.load("<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name>Violin</part-name></score-part></part-list>" +
            "<part id=\"P1\"><measure number=\"1\"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time>" +
            "<clef><sign>G</sign><line>2</line></clef></attributes>" + note(hidden) + note(hidden + "<open-string placement=\"above\"/>") +
            note(hidden + shown) + note(shown) + "</measure></part></score-partwise>");
        osmd.render();
        const entries: VoiceEntry[] = osmd.Sheet.Instruments[0].Voices[0].VoiceEntries;
        expect(entries.map(entry => entry.Articulations.map(articulation => articulation.printObject)))
            .to.deep.equal([[false], [true, false], [true, false], [true]]);
        expect(entries[0].Articulations[0].articulationEnum).to.equal(ArticulationEnum.naturalharmonic);
        const drawn: number[] = osmd.GraphicSheet.MeasureList[0][0].staffEntries.map((entry: any) =>
            entry.graphicalVoiceEntries[0].vfStaveNote.getModifiers().filter((modifier: any) => modifier.getCategory() === "articulations").length);
        expect(drawn).to.deep.equal([0, 1, 1, 1]);
        div.remove();
    });
});
