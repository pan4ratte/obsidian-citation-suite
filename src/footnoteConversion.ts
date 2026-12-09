import { parseGroups, proseOf } from "src/citation";
import {
	footnoteEdit,
	footnoteLayout,
	FootnoteOptions,
	renumberFootnotes,
	TextChange,
} from "src/footnote";

/**
 * Moving a note's citations into footnotes, and back out into the text.
 *
 * A citation in the text and a footnote's anchor do not stand in a sentence
 * the same way. A citation is a word of its own, a space before it and the
 * sentence's punctuation after it: `as Doe argues [@doe2020].` An anchor
 * hangs on the word before it with no space, and stands after the punctuation
 * — `argues.[^1]`, as pandoc puts a note style's notes and as Chicago writes
 * them — or before it — `argues[^1].`, as Russian typesetting does. Each move
 * rewrites the spacing and the punctuation around what it moves.
 *
 * Both moves renumber the note's footnotes in the same edit: a footnote taken
 * out leaves a gap, and footnotes put in are labelled past the ones already
 * there, wherever they stand. The edit is given back as a single change, so one
 * undo takes the whole move back.
 *
 * Everything here works on the note's text and offsets into it, and knows
 * nothing of the editor, so every rule below is testable without one.
 */

export interface ConversionOptions extends FootnoteOptions {
	/** Whether an anchor stands after the punctuation that follows it: `word.[^1]`. */
	afterPunctuation: boolean;
	/** Whether the renumbering leaves named footnotes, `[^kuhn]`, as they are. */
	keepNamed: boolean;
}

export interface Conversion {
	/** The edit, in offsets into the note before it: one change, or none. */
	changes: TextChange[];
	/** How many citations went into footnotes, or footnotes back into the text. */
	count: number;
	/** The selection's ends, in the note as it is after the change. */
	selection: { from: number; to: number };
	/** The cursor, in the note as it is after the change. */
	cursor: number;
}

/** The punctuation an anchor goes after, and a citation before: a sentence's. */
const PUNCTUATION = /^[.,;:!?…]+/;
const PUNCTUATION_BEFORE = /[.,;:!?…]+$/;

/** What a citation keeps no space after when it comes back into the text. */
const OPENING = /[\s([{«„]/;

/** A line that holds only the marks a block opens with: a list item's, a quote's. */
const ONLY_BLOCK_MARKS = /^[ \t>]*(?:[-*+]|\d+[.)])?[ \t]*$/;

const HEADING = /^ {0,3}#{1,6}(\s|$)/;
const BLANK = /^\s*$/;
const DEFINITION_OPENING = /^ {0,3}\[\^[^\]\s]+\]:[ \t]*/;

/**
 * The text with the changes made, and the offsets in `marks` carried over to
 * it. The changes are offsets into the text before any of them; they are made
 * from the end backwards, and of two at one place the later one first, which
 * is how `footnoteEdit` lays them out. An offset inside what a change replaced
 * goes to the end of what it put there.
 */
function applyChanges(
	text: string,
	changes: TextChange[],
	marks: number[]
): { text: string; marks: number[] } {
	const order = changes
		.map((change, index) => ({ change, index }))
		.sort((a, b) => b.change.from - a.change.from || b.index - a.index);
	let result = text;
	const moved = [...marks];
	for (const { change } of order) {
		result = result.slice(0, change.from) + change.text + result.slice(change.to);
		const delta = change.text.length - (change.to - change.from);
		for (let i = 0; i < moved.length; i++) {
			if (moved[i] >= change.to && moved[i] > change.from) {
				moved[i] += delta;
			} else if (moved[i] > change.from) {
				moved[i] = change.from + change.text.length;
			}
		}
	}
	return { text: result, marks: moved };
}

/** The one change that turns `before` into `after`: what lies between their common ends. */
function difference(before: string, after: string): TextChange[] {
	if (before === after) {
		return [];
	}
	let start = 0;
	while (
		start < before.length &&
		start < after.length &&
		before[start] === after[start]
	) {
		start++;
	}
	let end = 0;
	while (
		end < before.length - start &&
		end < after.length - start &&
		before[before.length - 1 - end] === after[after.length - 1 - end]
	) {
		end++;
	}
	return [
		{
			from: start,
			to: before.length - end,
			text: after.slice(start, after.length - end),
		},
	];
}

/** The note renumbered as the options say, with the marks carried over. */
function renumbered(
	text: string,
	marks: number[],
	options: ConversionOptions
): { text: string; marks: number[] } {
	const { changes } = renumberFootnotes(text, options, options.keepNamed);
	return applyChanges(text, changes, marks);
}

/** The whole move, as one change against the note it started from. */
function conversion(
	original: string,
	text: string,
	marks: number[],
	count: number,
	options: ConversionOptions
): Conversion {
	const done = renumbered(text, marks, options);
	return {
		changes: difference(original, done.text),
		count,
		selection: { from: done.marks[0], to: done.marks[1] },
		cursor: done.marks[2],
	};
}

/**
 * Where inline notes, `^[…]`, run in the prose: a citation inside one is
 * already in a note, and a note cannot hold a footnote.
 */
function inlineNotes(prose: string): [number, number][] {
	const notes: [number, number][] = [];
	for (const match of prose.matchAll(/\^\[/g)) {
		let depth = 0;
		for (let i = match.index + 1; i < prose.length; i++) {
			if (prose[i] === "[") {
				depth++;
			} else if (prose[i] === "]" && --depth === 0) {
				notes.push([match.index, i + 1]);
				break;
			}
		}
	}
	return notes;
}

/** The text of the line `offset` stands on, up to the offset. */
function lineBefore(text: string, offset: number): string {
	return text.slice(text.lastIndexOf("\n", offset - 1) + 1, offset);
}

/**
 * The edit that puts every bracketed citation between `from` and `to` into a
 * footnote of its own: the citation, as written, becomes the footnote's text,
 * placed where the options place a new footnote's, and an anchor takes its
 * place in the sentence — with the space before the citation gone, and after
 * the punctuation that followed it when the options say so. The cursor, an
 * offset into the note, is carried over to the note as it reads afterwards.
 *
 * Left where they are: a citation standing alone, `@doe2020 says`, which
 * names its author in the sentence and means nothing in a footnote; one in a
 * footnote's text or an inline note, which cannot hold a footnote; one in a
 * heading; and anything in code or a comment.
 */
export function citationsToFootnotes(
	text: string,
	from: number,
	to: number,
	options: ConversionOptions,
	cursor: number = to
): Conversion {
	const prose = proseOf(text);
	const definitions = footnoteLayout(text, prose).definitions;
	const notes = inlineNotes(prose);
	const inside = (at: number, ranges: [number, number][]): boolean =>
		ranges.some(([start, end]) => at >= start && at < end);
	const definitionRanges = definitions.map(
		(definition): [number, number] => [definition.from, definition.to]
	);
	const groups = parseGroups(prose).filter(
		(group) =>
			!group.bare &&
			group.from >= from &&
			group.to <= to &&
			!inside(group.from, definitionRanges) &&
			!inside(group.from, notes) &&
			!HEADING.test(lineBefore(prose, group.from))
	);

	// From the last citation back to the first: every change a footnote makes
	// — its anchor, and its text, which always goes after the anchor — lies
	// after the citations still to be moved, so their offsets hold.
	let current = text;
	let marks = [from, to, cursor];
	for (const group of [...groups].reverse()) {
		const citation = current.slice(group.from, group.to);

		// The space before the citation goes, unless it is all that keeps the
		// anchor off the marks a line opens with: `- [@doe2020]` is a list
		// item, and `-[^1]` would not be.
		let start = group.from;
		while (start > 0 && /[ \t\u00a0]/.test(current[start - 1])) {
			start--;
		}
		const before = lineBefore(current, start);
		if (ONLY_BLOCK_MARKS.test(before) || before.endsWith("|")) {
			start = group.from;
		}
		const punctuation = options.afterPunctuation
			? (PUNCTUATION.exec(current.slice(group.to))?.[0] ?? "")
			: "";

		// The citation out, and the punctuation moved up to where it was; the
		// anchor then goes in after the punctuation, as a footnote is inserted
		// at the cursor.
		const removed = applyChanges(
			current,
			[{ from: start, to: group.to + punctuation.length, text: punctuation }],
			marks
		);
		const at = start + punctuation.length;
		const edit = footnoteEdit(removed.text, at, at, citation, options);
		const added = applyChanges(removed.text, edit.changes, removed.marks);
		current = added.text;
		marks = added.marks;
	}
	return conversion(text, current, marks, groups.length, options);
}

/** The citation a footnote's text is, or `null` when it holds anything more. */
function footnoteCitation(content: string): string | null {
	const trimmed = content.trim().replace(/\.$/, "");
	if (!trimmed || proseOf(trimmed) !== trimmed) {
		return null;
	}
	const groups = parseGroups(trimmed);
	if (groups.length === 0 || groups.some((group) => group.bare)) {
		return null;
	}
	let rest = "";
	let at = 0;
	for (const group of groups) {
		rest += trimmed.slice(at, group.from);
		at = group.to;
	}
	rest += trimmed.slice(at);
	if (!/^[\s;,]*$/.test(rest)) {
		return null;
	}
	// Several citations standing together are one group in the text.
	return groups.length === 1
		? trimmed.slice(groups[0].from, groups[0].to)
		: `[${groups.map((group) => trimmed.slice(group.from + 1, group.to - 1).trim()).join("; ")}]`;
}

/**
 * The change that takes out the lines from `from` to `to` — the start of a line
 * and the end of one — and with them the blank lines they leave doubled, so
 * that the blocks around them keep one blank line between them.
 */
function removalChange(text: string, from: number, to: number): TextChange {
	const lines = text.split("\n");
	const lineStarts: number[] = [];
	let offset = 0;
	for (const line of lines) {
		lineStarts.push(offset);
		offset += line.length + 1;
	}
	let start = text.slice(0, from).split("\n").length - 1;
	let end = text.slice(0, to).split("\n").length - 1;
	if (start === 0 || BLANK.test(lines[start - 1])) {
		while (end + 1 < lines.length && BLANK.test(lines[end + 1])) {
			end++;
		}
		if (end + 1 >= lines.length) {
			// Nothing after it: the blank lines above it end the note now.
			while (start > 0 && BLANK.test(lines[start - 1])) {
				start--;
			}
		}
	}
	if (end + 1 < lines.length) {
		return { from: lineStarts[start], to: lineStarts[end + 1], text: "" };
	}
	// To the end of the note: the line break before the lines goes with them,
	// and the note keeps the final one it had.
	const cut = start > 0 ? lineStarts[start] - 1 : 0;
	return {
		from: cut,
		to: text.length,
		text: cut > 0 && text.endsWith("\n") ? "\n" : "",
	};
}

/**
 * The edit that puts back into the text every footnote between `from` and `to`
 * whose text is a citation and nothing more — a full stop after it allowed,
 * and several citations, which become one group. Each anchor of the footnote
 * is replaced by the citation, with a space before it and before the
 * punctuation the anchor stood after, and the footnote's text is taken out.
 * The cursor is carried over as `citationsToFootnotes` carries it.
 *
 * Left where they are: a footnote that says anything besides its citation,
 * which the text could not hold without changing what it says; one anchored
 * outside the selection, or nowhere, or from inside another footnote's text.
 */
export function footnotesToCitations(
	text: string,
	from: number,
	to: number,
	options: ConversionOptions,
	cursor: number = to
): Conversion {
	const layout = footnoteLayout(text);
	const inDefinition = (at: number): boolean =>
		layout.definitions.some(
			(definition) => at >= definition.from && at < definition.to
		);
	const labels: string[] = [];
	for (const definition of layout.definitions) {
		const anchors = layout.anchors.filter(
			(anchor) => anchor.label === definition.label
		);
		const own = text.slice(definition.from, definition.to);
		const opening = DEFINITION_OPENING.exec(own);
		if (
			!opening ||
			anchors.length === 0 ||
			anchors.some(
				(anchor) =>
					anchor.from < from || anchor.to > to || inDefinition(anchor.from)
			) ||
			layout.definitions.filter((other) => other.label === definition.label)
				.length > 1 ||
			footnoteCitation(own.slice(opening[0].length)) === null
		) {
			continue;
		}
		labels.push(definition.label);
	}

	// One footnote at a time, read again each time: taking one out moves
	// everything after it, and its label stays its own throughout.
	let current = text;
	let marks = [from, to, cursor];
	for (const label of labels) {
		const now = footnoteLayout(current);
		const definition = now.definitions.find((found) => found.label === label);
		if (!definition) {
			continue;
		}
		const own = current.slice(definition.from, definition.to);
		const opening = DEFINITION_OPENING.exec(own);
		const citation = opening ? footnoteCitation(own.slice(opening[0].length)) : null;
		if (citation === null) {
			continue;
		}
		const changes: TextChange[] = now.anchors
			.filter((anchor) => anchor.label === label)
			.map((anchor) => {
				const punctuation =
					PUNCTUATION_BEFORE.exec(current.slice(0, anchor.from))?.[0] ?? "";
				const start = anchor.from - punctuation.length;
				const space = start > 0 && !OPENING.test(current[start - 1]) ? " " : "";
				return {
					from: start,
					to: anchor.to,
					text: `${space}${citation}${punctuation}`,
				};
			});
		// The anchors and the footnote's text never overlap: an anchor inside
		// a footnote's text kept the footnote where it was.
		changes.push(removalChange(current, definition.from, definition.to));
		const anchored = applyChanges(current, changes, marks);
		current = anchored.text;
		marks = anchored.marks;
	}
	return conversion(text, current, marks, labels.length, options);
}
