import { describe, expect, it } from "vitest";
import {
	citationsToFootnotes,
	Conversion,
	ConversionOptions,
	footnotesToCitations,
} from "src/footnoteConversion";

const options: ConversionOptions = {
	numbering: "arabic",
	prefix: "",
	suffix: "",
	placement: "document",
	afterPunctuation: true,
	keepNamed: false,
};

/** The note once the conversion's change is made. */
function applied(text: string, conversion: Conversion): string {
	let result = text;
	for (const change of [...conversion.changes].reverse()) {
		result = result.slice(0, change.from) + change.text + result.slice(change.to);
	}
	return result;
}

/** The note with its citations moved into footnotes; `|…|` marks a selection. */
function toFootnotes(note: string, own: Partial<ConversionOptions> = {}): string {
	const { text, from, to } = selected(note);
	return applied(text, citationsToFootnotes(text, from, to, { ...options, ...own }));
}

/** The note with its footnotes moved back into the text; `|…|` marks a selection. */
function toText(note: string, own: Partial<ConversionOptions> = {}): string {
	const { text, from, to } = selected(note);
	return applied(text, footnotesToCitations(text, from, to, { ...options, ...own }));
}

function selected(note: string): { text: string; from: number; to: number } {
	const from = note.indexOf("|");
	if (from < 0) {
		return { text: note, from: 0, to: note.length };
	}
	const to = note.indexOf("|", from + 1) - 1;
	return { text: note.replace(/\|/g, ""), from, to };
}

describe("citationsToFootnotes", () => {
	it("puts the anchor after the punctuation, with the space gone", () => {
		expect(toFootnotes("As Doe argues [@doe2020, p. 33].\n")).toBe(
			"As Doe argues.[^1]\n\n[^1]: [@doe2020, p. 33]\n"
		);
	});

	it("puts the anchor before the punctuation when the options say so", () => {
		expect(
			toFootnotes("As Doe argues [@doe2020].", { afterPunctuation: false })
		).toBe("As Doe argues[^1].\n\n[^1]: [@doe2020]");
	});

	it("moves every kind of sentence punctuation, a run of it included", () => {
		expect(toFootnotes("One [@a], two [@b]; three [@c]?! four [@d]…")).toBe(
			"One,[^1] two;[^2] three?![^3] four…[^4]\n\n[^1]: [@a]\n\n[^2]: [@b]\n\n[^3]: [@c]\n\n[^4]: [@d]"
		);
	});

	it("hangs the anchor on the word when nothing follows", () => {
		expect(toFootnotes("As [@doe2020] showed")).toBe(
			"As[^1] showed\n\n[^1]: [@doe2020]"
		);
	});

	it("numbers the new footnotes in order among the old ones", () => {
		expect(toFootnotes("A.[^1] B [@b]. C.[^2]\n\n[^1]: a\n\n[^2]: c")).toBe(
			"A.[^1] B.[^2] C.[^3]\n\n[^1]: a\n\n[^2]: [@b]\n\n[^3]: c"
		);
	});

	it("places each footnote's text as the options place a new one", () => {
		expect(
			toFootnotes("A [@a]. B [@b].\n\nNext [@c].", { placement: "paragraph" })
		).toBe("A.[^1] B.[^2]\n\n[^1]: [@a]\n\n[^2]: [@b]\n\nNext.[^3]\n\n[^3]: [@c]");
	});

	it("leaves a citation standing alone, and one in a footnote, an inline note, a heading or code", () => {
		const note =
			"# Title [@h]\n\n@doe2020 says `[@code]` ^[see [@inline]].[^1]\n\n[^1]: [@kept]";
		expect(toFootnotes(note)).toBe(note);
	});

	it("keeps the space a list item's mark needs", () => {
		expect(toFootnotes("- [@a]\n- text [@b].")).toBe(
			"- [^1]\n- text.[^2]\n\n[^1]: [@a]\n\n[^2]: [@b]"
		);
	});

	it("moves only the citations in the selection", () => {
		expect(toFootnotes("A [@a]. |B [@b].| C [@c].")).toBe(
			"A [@a]. B.[^1] C [@c].\n\n[^1]: [@b]"
		);
	});

	it("answers with one change and the count, and nothing when there is nothing", () => {
		const text = "A [@a]. B [@b].";
		const result = citationsToFootnotes(text, 0, text.length, options);
		expect(result.changes).toHaveLength(1);
		expect(result.count).toBe(2);
		const none = citationsToFootnotes("Plain.", 0, 6, options);
		expect(none).toMatchObject({ changes: [], count: 0 });
	});

	it("carries the selection over", () => {
		const text = "A [@a]. B";
		const result = citationsToFootnotes(text, 8, 9, options);
		expect(result.count).toBe(0);
		const moved = citationsToFootnotes(text, 0, 9, options);
		const after = applied(text, moved);
		expect(after.slice(moved.selection.from, moved.selection.to)).toBe("A.[^1] B");
	});

	it("carries the cursor over", () => {
		const text = "A [@a]. B [@b]. C";
		const result = citationsToFootnotes(text, 0, text.length, options, 16);
		expect(applied(text, result).slice(result.cursor)).toMatch(/^C\n\n\[\^1\]/);
	});
});

describe("footnotesToCitations", () => {
	it("puts the citation before the punctuation, with a space", () => {
		expect(toText("As Doe argues.[^1]\n\n[^1]: [@doe2020, p. 33]\n")).toBe(
			"As Doe argues [@doe2020, p. 33].\n"
		);
	});

	it("reads an anchor standing before the punctuation as well", () => {
		expect(toText("As Doe argues[^1].\n\n[^1]: [@doe2020].")).toBe(
			"As Doe argues [@doe2020]."
		);
	});

	it("takes the footnote's text out, keeping one blank line between blocks", () => {
		expect(
			toText("A.[^1]\n\n[^1]: [@a]\n\nNext.[^2]\n\n[^2]: Not a citation.\n")
		).toBe("A [@a].\n\nNext.[^1]\n\n[^1]: Not a citation.\n");
	});

	it("takes a footnote's text out from among others", () => {
		expect(toText("A.[^1] B.[^2] C.[^3]\n\n[^1]: a\n[^2]: [@b]\n[^3]: c")).toBe(
			"A.[^1] B [@b]. C.[^2]\n\n[^1]: a\n[^2]: c"
		);
	});

	it("merges several citations into one group", () => {
		expect(toText("A.[^1]\n\n[^1]: [@a, p. 3]; [@b]")).toBe("A [@a, p. 3; @b].");
	});

	it("leaves a footnote that says more than its citation", () => {
		const note = "A.[^1]\n\n[^1]: See [@a], who argues otherwise.";
		expect(toText(note)).toBe(note);
		const code = "A.[^1]\n\n[^1]: [@a] `x`";
		expect(toText(code)).toBe(code);
	});

	it("puts no space after an opening bracket or at the start of a line", () => {
		expect(toText("(see[^1])\n([^2])\n\n[^1]: [@a]\n\n[^2]: [@b]")).toBe(
			"(see [@a])\n([@b])"
		);
	});

	it("handles a footnote's text standing above its anchor", () => {
		expect(toText("[^1]: [@a]\n\nA.[^1]")).toBe("A [@a].");
	});

	it("moves only the footnotes anchored in the selection", () => {
		expect(toText("|A.[^1]| B.[^2]\n\n[^1]: [@a]\n\n[^2]: [@b]")).toBe(
			"A [@a]. B.[^1]\n\n[^1]: [@b]"
		);
	});

	it("leaves a footnote with no anchor", () => {
		const note = "Text.\n\n[^1]: [@a]";
		expect(footnotesToCitations(note, 0, note.length, options).count).toBe(0);
	});

	it("comes back to where the move into footnotes started", () => {
		const note = "One [@a], two [@b, p. 4].\n\nThree [@c]!\n";
		expect(toText(toFootnotes(note))).toBe(note);
		expect(toText(toFootnotes(note, { afterPunctuation: false }))).toBe(note);
	});
});
