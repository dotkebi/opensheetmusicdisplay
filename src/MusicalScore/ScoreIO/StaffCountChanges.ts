import { IXmlElement } from "../../Common/FileIO/Xml";

/**
 * A part whose <staves> changes during the piece, e.g. an ossia or a cut version printed on staves of its own for a few
 * measures (Saint-Saëns, Cello Concerto No. 1, cello m522-526: two staves; Wieniawski, Violin Concerto No. 2 I, piano
 * m242-245: four staves). The staves of an instrument were those of the first measure, so that the notes of the other staves
 * were drawn on the last one of them or not at all. Such a part is read as if it had written its largest number of staves from
 * the beginning, and the ones a measure doesn't have as hidden there (<staff-details print-object="no">,
 * SourceMeasure.HiddenStaffIndices), which is how other exporters write the same. Same as osmd-dart staff_count_changes.dart.
 */
export class StaffCountChanges {
    /** The children with a <staff> that a measure can have. Without one they are on the part's first staff. */
    private static readonly onStaff: string[] = ["note", "direction", "forward", "harmony", "figured-bass"];
    /** The children of <attributes> whose number is that of a staff. Without one a clef is that of the first staff. */
    private static readonly attributesOfStaff: string[] =
        ["clef", "key", "time", "staff-details", "transpose", "measure-style"];

    /**
     * @param part the <part>, which isn't changed
     * @param maxStaves the most staves that are read for a part: a part with more is left as it is
     * @returns the part itself if its number of staves doesn't change
     */
    public static unify(part: IXmlElement, maxStaves: number): IXmlElement {
        const measures: Element[] = this.children(part.Element, "measure");
        const declared: { attributes: Element, staves: number }[] = [];
        for (const measure of measures) {
            for (const attributes of this.children(measure, "attributes")) {
                const staves: number = this.staves(attributes);
                if (staves !== undefined) {
                    declared.push({ attributes, staves });
                }
            }
        }
        // (the first measure's first <attributes> without <staves>: one staff)
        const firstAttributes: Element = measures.length > 0 ? this.children(measures[0], "attributes")[0] : undefined;
        if (firstAttributes && this.staves(firstAttributes) === undefined) {
            declared.unshift({ attributes: firstAttributes, staves: 1 });
        }
        const count: number = Math.max(...declared.map(d => d.staves));
        if (!firstAttributes || declared.every(d => d.staves === count) || count > maxStaves) {
            return part;
        }
        const unified: IXmlElement = new IXmlElement(part.Element.cloneNode(true) as Element);
        this.write(unified.Element, count, this.mainStaves(declared.find(d => d.staves === count).attributes, count));
        return unified;
    }

    /** The numbers, in the layout with all staves, of those that are not reduced in size nor an ossia by their <staff-details>:
     *  the part's own staves, which it has in the other measures too, if there are as many. */
    private static mainStaves(attributes: Element, count: number): number[] {
        const main: number[] = [];
        for (let staff: number = 1; staff <= count; staff++) {
            const reduced: boolean = this.children(attributes, "staff-details").some(details =>
                (details.getAttribute("number") ?? "1") === staff.toString() &&
                (["ossia", "cue"].includes(this.text(details, "staff-type")) || Number(this.text(details, "staff-size") || 100) < 100));
            if (!reduced) {
                main.push(staff);
            }
        }
        return main;
    }

    private static write(part: Element, count: number, main: number[]): void {
        const measures: Element[] = this.children(part, "measure");
        /** the staves of the measure's layout: the number in the part of each, by its number in the measure - 1 */
        let layout: number[] = [1];
        let hidden: number[] = [];
        let started: boolean = false;
        for (const measure of measures) {
            for (const child of Array.from(measure.children)) {
                const name: string = child.nodeName.toLowerCase();
                if (name === "attributes") {
                    const staves: number = this.staves(child) ?? (started ? undefined : 1);
                    if (staves !== undefined) {
                        layout = Array.from({ length: staves }, (_, index) => staves < count && main.length === staves ? main[index] : index + 1);
                    }
                    for (const attribute of this.attributesOfStaff) {
                        for (const element of this.children(child, attribute)) {
                            const number: string = element.getAttribute("number");
                            if (number || attribute === "clef") {
                                element.setAttribute("number", this.numberOf(number ?? "1", layout));
                            }
                        }
                    }
                    this.setText(child, "staves", count.toString(), started);
                    const details: Element[] = this.children(child, "staff-details");
                    if (staves !== undefined || details.length > 0) {
                        const hiddenBefore: number[] = hidden;
                        hidden = Array.from({ length: count }, (_, index) => index + 1).filter(staff => !layout.includes(staff));
                        for (let staff: number = 1; staff <= count; staff++) {
                            const isHidden: boolean = hidden.includes(staff);
                            if (isHidden || hiddenBefore.includes(staff) && !details.some(d =>
                                d.getAttribute("number") === staff.toString() && d.getAttribute("print-object"))) {
                                const own: Element = this.append(child, "staff-details");
                                own.setAttribute("number", staff.toString());
                                own.setAttribute("print-object", isHidden ? "no" : "yes");
                            }
                        }
                    }
                    started = true;
                } else if (this.onStaff.includes(name)) {
                    const staff: string = this.text(child, "staff");
                    const written: string = this.numberOf(staff || "1", layout);
                    if (written !== (staff || "1")) {
                        this.setText(child, "staff", written);
                    }
                }
            }
        }
        // the clef a staff first has is its clef from the beginning, so that it isn't drawn as a clef change
        const first: Element = this.children(measures[0], "attributes")[0];
        const clefs: Element[] = measures.flatMap(measure => this.children(measure, "attributes"))
            .flatMap(attributes => this.children(attributes, "clef"));
        const firstClefs: Element[] = this.children(first, "clef");
        for (let staff: number = 1; staff <= count; staff++) {
            const ofStaff: (clef: Element) => boolean = candidate => candidate.getAttribute("number") === staff.toString();
            const clef: Element = clefs.find(ofStaff);
            if (clef && !firstClefs.some(ofStaff)) {
                first.appendChild(clef.cloneNode(true));
            }
        }
    }

    private static numberOf(number: string, layout: number[]): string {
        return (layout[parseInt(number, 10) - 1] ?? number).toString();
    }

    private static staves(attributes: Element): number {
        const staves: number = parseInt(this.text(attributes, "staves"), 10);
        return staves > 0 ? staves : undefined;
    }

    private static children(element: Element, name: string): Element[] {
        return Array.from(element.children).filter(child => child.nodeName.toLowerCase() === name);
    }

    private static text(element: Element, name: string): string {
        return this.children(element, name)[0]?.textContent.trim() ?? "";
    }

    private static setText(element: Element, name: string, text: string, onlyIfThere: boolean = false): void {
        const child: Element = this.children(element, name)[0] ?? (onlyIfThere ? undefined : this.append(element, name));
        if (child) {
            child.textContent = text;
        }
    }

    private static append(element: Element, name: string): Element {
        return element.appendChild(element.ownerDocument.createElementNS(element.namespaceURI, name));
    }
}
