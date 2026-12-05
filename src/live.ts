import { syntaxTree } from "@codemirror/language";
import {
	EditorState,
	RangeSetBuilder,
	StateEffect,
	StateField,
	Text,
	Transaction,
} from "@codemirror/state";
import {
	Decoration,
	DecorationSet,
	EditorView,
	PluginValue,
	ViewPlugin,
	ViewUpdate,
	WidgetType,
} from "@codemirror/view";
import { Component, editorInfoField, editorLivePreviewField, MarkdownView } from "obsidian";
import { ENGLISH_LABELS, keyMentions, LocatorLabels } from "src/citation";
import { FootnoteBlock, footnoteBlocks } from "src/footnote";
import { matchCitations, NoteCitation, noteCitations } from "src/noteCitations";
import { documentKey, NoteRenderer } from "src/noteRendering";
import {
	CitationTooltip,
	citationEl,
	drawCitations,
	FOOTNOTE_BLOCK_CLASS,
	MISSING_CLASS,
	missingKeyLabel,
	standsAlone,
} from "src/reading";
import {
	CitationRenderer,
	LibraryRef,
	RenderedCitation,
	StyleRef,
} from "src/render";

/**
 * Showing citations in their style while the note is being written.
 *
 * The editor holds the pandoc citation — every keystroke goes into the text the
 * note is made of — and this draws something else over it. A citation the
 * cursor is inside is left alone and shows its own source, the way live preview
 * treats every other piece of markup: what is being edited has to be legible as
 * what it is.
 *
 * Source mode draws no citation in its style: a reader who switched to it asked
 * to see the note as it is written. A key Zotero has no source for is marked in
 * both, the way a misspelt word is, since that is about what is written.
 *
 * Every citation is written by the whole note (`src/noteRendering.ts`), which
 * the editor of a note's own tab holds. An editor holding a piece of a note —
 * a footnote's text in its popover — draws its citations as they were written
 * the last time the whole note was, and one holding text of no note draws each
 * on its own.
 *
 * Decorations are built as the editor asks for them, which is to say
 * synchronously, and citeproc will not wait for a library lookup. So a citation
 * whose item is not in hand yet is left as text, the lookup is started, and the
 * editor is asked to build its decorations again when the answer arrives — and
 * again when a note written in the background is done.
 *
 * A footnote's text past its first paragraph is read by Obsidian's editor
 * otherwise than by pandoc: a quotation in it is left as `> text`, and a line
 * one to three spaces past the footnote's indent, or after a line of nothing
 * but spaces, is taken for code, as is everything after it. Reading view reads
 * them as pandoc does. Live preview draws such a block as reading view would,
 * the way Obsidian draws a callout, and shows its source while the cursor is in
 * it (`footnoteBlockField`).
 */

/** Sent to the editor when there is more to draw than when it last drew. */
const REDRAW = StateEffect.define<null>();

/** What the plugin hands the extension: the renderer, the notes, and the settings read. */
export interface LiveContext {
	renderer: CitationRenderer;
	notes: NoteRenderer;
	/**
	 * The style the note at the path is rendered in — `null` for none, and
	 * `undefined` while it is still being worked out (`src/noteStyles.ts`).
	 * A path of `null` is text that belongs to no note.
	 */
	styleFor(path: string | null): StyleRef | null | undefined;
	/** Calls back with a note's path when its style changed; answers the unsubscribe. */
	onStyleChange(listener: (path: string) => void): () => void;
	/**
	 * Where the note at the path reads its sources from. Asked for on its own
	 * because a note whose keys are marked is read from its library whether or
	 * not it is previewed in a style.
	 */
	libraryFor(path: string | null): LibraryRef;
	tooltip(): CitationTooltip;
	/** Whether keys the library has no source for are marked. */
	markMissing(): boolean;
	/** Whether the footnote blocks Obsidian misreads are drawn as pandoc reads them. */
	footnoteBlocks(): boolean;
	/** Renders markdown into the element as reading view would, for the note at the path. */
	renderMarkdown(markdown: string, el: HTMLElement, path: string, component: Component): Promise<void>;
}

/**
 * The citations of the editor's text, read only when something asks: the text
 * changes on every keystroke, and most keystrokes redraw nothing that needs it.
 */
class ParsedText {
	/** The citations as read with each set of labels the note has been read with. */
	private read = new Map<LocatorLabels, { ordered: NoteCitation[]; sorted: NoteCitation[] }>();
	private blocks: FootnoteBlock[] | null = null;

	constructor(private doc: Text) {}

	/** The blocks of the footnotes' texts past their first paragraphs. */
	footnoteBlocks(): FootnoteBlock[] {
		this.blocks ??= footnoteBlocks(this.doc.toString());
		return this.blocks;
	}

	/**
	 * The citations, read with the note's locator labels: in the order pandoc
	 * reads them, and in the order they stand in the text.
	 */
	citations(labels: LocatorLabels): { ordered: NoteCitation[]; sorted: NoteCitation[] } {
		let read = this.read.get(labels);
		if (!read) {
			const ordered = noteCitations(this.doc.toString(), labels);
			read = { ordered, sorted: [...ordered].sort((a, b) => a.from - b.from) };
			this.read.set(labels, read);
		}
		return read;
	}
}

const parsedText = StateField.define<ParsedText>({
	create: (state) => new ParsedText(state.doc),
	update: (value, transaction) =>
		transaction.docChanged ? new ParsedText(transaction.state.doc) : value,
});

class CitationWidget extends WidgetType {
	constructor(
		private rendered: RenderedCitation,
		private source: string,
		private tooltip: CitationTooltip
	) {
		super();
	}

	/**
	 * The tooltip is compared too: a widget found equal keeps the element it
	 * already drew, and that element carries the tooltip it was drawn with.
	 */
	eq(other: CitationWidget): boolean {
		return (
			other.rendered.html === this.rendered.html &&
			other.rendered.bibliography === this.rendered.bibliography &&
			other.source === this.source &&
			other.tooltip.enabled === this.tooltip.enabled &&
			other.tooltip.delay === this.tooltip.delay
		);
	}

	toDOM(): HTMLElement {
		return citationEl(this.rendered, this.source, this.tooltip);
	}

	/** Clicking it should put the cursor in the citation, not select a widget. */
	ignoreEvent(): boolean {
		return false;
	}
}

/**
 * Whether the cursor or a selection is inside the range, in which case the
 * citation is shown as it is written rather than as it will read.
 */
function beingEdited(state: EditorState, from: number, to: number): boolean {
	return state.selection.ranges.some(
		(range) => range.from <= to && range.to >= from
	);
}

function visible(view: EditorView, citation: NoteCitation): boolean {
	return view.visibleRanges.some(
		(range) => citation.from <= range.to && citation.to >= range.from
	);
}

/** The path of the note the editor's text is of, or `null` for text of no note. */
function notePath(state: EditorState): string | null {
	return state.field(editorInfoField, false)?.file?.path ?? null;
}

/**
 * What the editor's text is written under when it is the whole of a document —
 * a note in its own tab, or a canvas's text card, a document of its own
 * (`documentKey`) — or `null` when it is a piece of a note shown on its own.
 */
function wholeKey(state: EditorState): string | null {
	const info = state.field(editorInfoField, false);
	const path = info?.file?.path;
	if (!path) {
		return null;
	}
	if (info instanceof MarkdownView) {
		return path;
	}
	const key = documentKey(path, state.doc.toString());
	return key === path ? null : key;
}

/**
 * What each citation is written as. The editor of a note's own tab holds the
 * whole note and has it written; any other editor finds its citations among
 * the note's as last written, and writes the ones it cannot find each on its
 * own.
 */
function writtenCitations(
	state: EditorState,
	context: LiveContext,
	style: StyleRef,
	citations: NoteCitation[],
	byPosition: NoteCitation[],
	ready: boolean
): Map<NoteCitation, RenderedCitation | null> {
	const result = new Map<NoteCitation, RenderedCitation | null>();
	const path = notePath(state);
	const whole = wholeKey(state);
	if (whole !== null) {
		const note = context.notes.current(style, whole, citations, ready);
		note?.citations.forEach((citation, index) => {
			result.set(citation, note.rendered[index]);
		});
		return result;
	}
	const note = path ? context.notes.latest(style, path) : null;
	const matches = note
		? matchCitations(byPosition, [...note.citations].sort((a, b) => a.from - b.from))
		: [];
	const written = new Map(
		note?.citations.map((citation, index) => [citation, note.rendered[index]])
	);
	byPosition.forEach((citation, index) => {
		const match = matches[index];
		result.set(
			citation,
			match ? (written.get(match) ?? null) : context.renderer.renderWith(style, citation)
		);
	});
	return result;
}

/** A block of a footnote's text as it is drawn, and what it is drawn with. */
interface DrawnBlock {
	block: FootnoteBlock;
	path: string;
	/** The block's citations, in the order they stand in it, and what each is written as. */
	citations: NoteCitation[];
	rendered: (RenderedCitation | null)[];
	labels: LocatorLabels;
	library: LibraryRef;
	/** Everything its citations are drawn from, as one string, for `eq`. */
	signature: string;
}

/** The component each drawn block's markdown was rendered with, by its element. */
const blockComponents = new WeakMap<HTMLElement, Component>();

/**
 * A block of a footnote's text drawn as reading view draws it: the footnote's
 * indent, then the block rendered. Its citations are drawn from the note as
 * the editor has it written, by `drawCitations`, which reading view's post
 * processor leaves to it.
 */
class FootnoteBlockWidget extends WidgetType {
	constructor(
		private drawn: DrawnBlock,
		private context: LiveContext
	) {
		super();
	}

	eq(other: FootnoteBlockWidget): boolean {
		return (
			other.drawn.block.markdown === this.drawn.block.markdown &&
			other.drawn.block.indent === this.drawn.block.indent &&
			other.drawn.path === this.drawn.path &&
			other.drawn.signature === this.drawn.signature
		);
	}

	toDOM(): HTMLElement {
		// Obsidian's own rendered blocks, a callout's among them, are
		// `cm-embed-block`, which sets the text to wrap as rendered text does.
		const el = createDiv({ cls: [FOOTNOTE_BLOCK_CLASS, "cm-embed-block"] });
		// Obsidian sets every element the editor's content holds to `display:
		// block`, so the indent and the block are laid out a level down.
		const row = el.createDiv({ cls: "citation-suite-footnote-row" });
		const { block } = this.drawn;
		// A quotation's `>`, with the spaces before it and after it, as
		// Obsidian's own quotation keeps it on the line, invisible, with the
		// quote's line drawn at its edge: the text then stands where it stood
		// while the source was shown, and does not jump.
		const marker = block.kind === "quote" ? /^( {0,3})(> ?)/.exec(block.markdown) : null;
		if (marker) {
			row.addClass("mod-quote");
		}
		// The indent as it is written, as wide as Obsidian draws one on the
		// footnote's other indented lines. `cm-indent` gives it their
		// indentation guide too — but not beside a quotation, whose own line
		// would stand next to it.
		row.createSpan({
			cls: ["citation-suite-footnote-indent", ...(marker ? [] : ["cm-indent"])],
			text: block.indent,
		});
		if (marker) {
			// Spaces past the footnote's indent, drawn apart from it as
			// Obsidian draws them.
			if (marker[1]) {
				row.createSpan({ cls: "citation-suite-footnote-spacing", text: marker[1] });
			}
			row.createSpan({ cls: "citation-suite-footnote-marker", text: marker[2] });
		}
		const body = row.createDiv({ cls: ["citation-suite-footnote-body", "markdown-rendered"] });
		const component = new Component();
		component.load();
		blockComponents.set(el, component);
		const { path, citations, rendered, labels, library } = this.drawn;
		void this.context.renderMarkdown(block.markdown, body, path, component).then(() => {
			drawCitations(body, citations, rendered, labels, library, this.context);
		});
		return el;
	}

	destroy(dom: HTMLElement): void {
		blockComponents.get(dom)?.unload();
		blockComponents.delete(dom);
	}

	/** A click goes to the editor, which puts the cursor in the block and shows its source. */
	ignoreEvent(): boolean {
		return false;
	}
}

/**
 * Whether Obsidian's editor reads the block otherwise than pandoc does, by the
 * tree it parsed the block's lines into: a quotation with no quote in it, text
 * taken for code, code taken for text, or a lazy line under a footnote's
 * paragraph taken out of the footnote. A block Obsidian reads as pandoc does —
 * a paragraph indented four spaces, say — is left to it.
 */
function misread(
	state: EditorState,
	tree: ReturnType<typeof syntaxTree>,
	block: FootnoteBlock
): boolean {
	const lines = lineNodes(state, tree, block);
	if (block.kind === "quote") {
		return !lines[0].some((name) => name.includes("quote"));
	}
	if (block.kind === "code") {
		return !lines.every(code);
	}
	const footnote = (names: string[]): boolean =>
		names.some((name) => name.includes("HyperMD-footnote"));
	return lines.some(code) || (footnote(lines[0]) && !lines.every(footnote));
}

/** The names of the nodes Obsidian parsed each line of the block into. */
function lineNodes(
	state: EditorState,
	tree: ReturnType<typeof syntaxTree>,
	block: FootnoteBlock
): string[][] {
	const first = state.doc.lineAt(block.from).number;
	const last = state.doc.lineAt(block.to).number;
	const lines: string[][] = [];
	for (let number = first; number <= last; number++) {
		const line = state.doc.line(number);
		const names: string[] = [];
		tree.iterate({
			from: line.from,
			to: line.to,
			enter: (node) => {
				names.push(node.name);
			},
		});
		lines.push(names);
	}
	return lines;
}

/** Whether Obsidian parsed a line into code. */
function code(names: string[]): boolean {
	return names.some((name) => name.includes("indented-code") || name.includes("codeblock"));
}

/** Whether anything that decides how the footnotes' blocks are drawn may have changed. */
function blocksChanged(transaction: Transaction): boolean {
	return (
		transaction.docChanged ||
		transaction.selection !== undefined ||
		transaction.reconfigured ||
		transaction.effects.some((effect) => effect.is(REDRAW)) ||
		transaction.startState.field(editorLivePreviewField, false) !==
			transaction.state.field(editorLivePreviewField, false) ||
		// Obsidian parses the note as far as it is shown, and further later.
		syntaxTree(transaction.startState) !== syntaxTree(transaction.state)
	);
}

/**
 * The lines of a misread block the cursor is in: footnote text being edited,
 * which Obsidian would otherwise draw as code.
 */
const SOURCE_LINE = Decoration.line({ class: "citation-suite-footnote-source" });

/**
 * A line of nothing but spaces just above a misread block. Obsidian takes it
 * out of the footnote and sets it in the body's size, and an indent guide,
 * placed in `em`, then stands apart from the block's.
 */
const GAP_LINE = Decoration.line({ class: "citation-suite-footnote-gap" });

/** Where the lines of only spaces just above a block start, top first. */
function gapLines(state: EditorState, block: FootnoteBlock): number[] {
	const starts: number[] = [];
	for (let number = state.doc.lineAt(block.from).number - 1; number >= 1; number--) {
		const line = state.doc.line(number);
		if (line.text.trim() !== "") {
			break;
		}
		if (line.length > 0) {
			starts.unshift(line.from);
		}
	}
	return starts;
}

/**
 * The blocks of the footnotes' texts that Obsidian's editor misreads, drawn as
 * pandoc reads them, in live preview. A block the cursor is in shows its source,
 * as footnote text rather than as the code Obsidian takes it for. A widget
 * standing for whole lines may only come from a state field, so this is one,
 * and asks for the note as written alongside the view plugin.
 */
function footnoteBlockField(context: LiveContext): StateField<DecorationSet> {
	const build = (state: EditorState): DecorationSet => {
		if (!state.field(editorLivePreviewField, false) || !context.footnoteBlocks()) {
			return Decoration.none;
		}
		const parsed = state.field(parsedText);
		const tree = syntaxTree(state);
		const blocks = parsed
			.footnoteBlocks()
			.filter(
				(block) =>
					block.to <= tree.length &&
					misread(state, tree, block)
			);
		const path = notePath(state);
		if (blocks.length === 0 || path === null) {
			return Decoration.none;
		}

		const style = context.styleFor(path);
		const library = context.libraryFor(path);
		const labels = style?.labels ?? ENGLISH_LABELS;
		const { ordered, sorted } = parsed.citations(labels);
		// Asked for as the view plugin asks, which looks the keys up and
		// prepares the style; the answer is the one it gets.
		const settled = ordered.filter(
			(citation) => !beingEdited(state, citation.from, citation.to)
		);
		const rendered =
			style && context.renderer.built(style)
				? writtenCitations(
						state,
						context,
						style,
						ordered,
						sorted,
						context.notes.pendingKeys(settled, library).length === 0
					)
				: new Map<NoteCitation, RenderedCitation | null>();
		const tooltip = context.tooltip();
		const mark = context.markMissing();

		const builder = new RangeSetBuilder<Decoration>();
		for (const block of blocks) {
			for (const from of gapLines(state, block)) {
				builder.add(from, from, GAP_LINE);
			}
			if (beingEdited(state, block.from, block.to)) {
				// Code being edited is code, and keeps its look.
				if (block.kind === "code") {
					continue;
				}
				// Only the lines Obsidian draws as code: a footnote's line
				// it draws itself, hanging indent and all, is left to it.
				const first = state.doc.lineAt(block.from).number;
				lineNodes(state, tree, block).forEach((names, index) => {
					if (code(names)) {
						const from = state.doc.line(first + index).from;
						builder.add(from, from, SOURCE_LINE);
					}
				});
				continue;
			}
			const citations = sorted.filter(
				(citation) => citation.from >= block.from && citation.to <= block.to
			);
			const written = citations.map((citation) => rendered.get(citation) ?? null);
			const signature = [
				`${tooltip.enabled} ${tooltip.delay} ${mark} ${library}`,
				...citations.map((citation, index) =>
					[
						written[index]?.html,
						written[index]?.bibliography,
						...citation.citations.map(
							(item) =>
								`${context.renderer.missing(item.id, library)} ${context.renderer.renamed(item.id, library) ?? ""}`
						),
					].join("\u0000")
				),
			].join("\u0001");
			builder.add(
				block.from,
				block.to,
				Decoration.replace({
					block: true,
					widget: new FootnoteBlockWidget(
						{ block, path, citations, rendered: written, labels, library, signature },
						context
					),
				})
			);
		}
		return builder.finish();
	};

	return StateField.define<DecorationSet>({
		create: build,
		update: (value, transaction) => (blocksChanged(transaction) ? build(transaction.state) : value),
		provide: (field) => EditorView.decorations.from(field),
	});
}

/** Sent once the hangs of the footnote source lines were measured anew. */
const HUNG = StateEffect.define<null>();

/**
 * What a footnote's line Obsidian draws as code begins with before its text:
 * the footnote's indent, the spaces past it, and a quotation's `>`.
 */
const SOURCE_PREFIX = /^(?:\t| {4})? {0,3}(?:> ?)?/;

/**
 * The hanging indent of the footnote's lines Obsidian draws as code, while
 * they are edited (`SOURCE_LINE`): wrapped lines stand under the text, past
 * the indent and the `>`, as they do on the footnote's lines Obsidian draws
 * itself. Obsidian measures that for its own lines; these it takes for code
 * and leaves alone, so they are measured here, after every change, and the
 * width handed to styles.css as `--citation-suite-hang`.
 */
function sourceHang(blocks: StateField<DecorationSet>) {
	return ViewPlugin.fromClass(
		class implements PluginValue {
			decorations: DecorationSet = Decoration.none;
			/** The width measured for each source line, by where it starts. */
			private hangs = new Map<number, number>();

			constructor(view: EditorView) {
				this.measure(view);
			}

			update(update: ViewUpdate): void {
				if (update.docChanged) {
					this.hangs = new Map();
				}
				if (
					update.docChanged ||
					update.viewportChanged ||
					update.geometryChanged ||
					update.startState.field(blocks) !== update.state.field(blocks) ||
					update.transactions.some((transaction) =>
						transaction.effects.some((effect) => effect.is(HUNG))
					)
				) {
					this.decorations = this.build(update.view);
					this.measure(update.view);
				}
			}

			private sourceLines(view: EditorView): number[] {
				const lines: number[] = [];
				view.state.field(blocks).between(0, view.state.doc.length, (from, _to, decoration) => {
					if (decoration === SOURCE_LINE) {
						lines.push(from);
					}
				});
				return lines;
			}

			private build(view: EditorView): DecorationSet {
				const builder = new RangeSetBuilder<Decoration>();
				for (const from of this.sourceLines(view)) {
					const hang = this.hangs.get(from);
					if (hang !== undefined) {
						builder.add(
							from,
							from,
							Decoration.line({ attributes: { style: `--citation-suite-hang: ${hang}px` } })
						);
					}
				}
				return builder.finish();
			}

			private measure(view: EditorView): void {
				const lines = this.sourceLines(view);
				if (lines.length === 0) {
					return;
				}
				view.requestMeasure({
					read: (): [number, number][] =>
						lines.flatMap((from): [number, number][] => {
							const line = view.state.doc.lineAt(from);
							const prefix = SOURCE_PREFIX.exec(line.text)?.[0].length ?? 0;
							const start = view.coordsAtPos(from, 1);
							const text = view.coordsAtPos(from + prefix, 1);
							return start && text ? [[from, Math.round(text.left - start.left)]] : [];
						}),
					write: (measured) => {
						const changed = measured.some(([from, hang]) => this.hangs.get(from) !== hang);
						if (!changed) {
							return;
						}
						measured.forEach(([from, hang]) => this.hangs.set(from, hang));
						// Not from inside the measuring: the decorations are
						// handed over on the next update.
						window.setTimeout(() => view.dispatch({ effects: HUNG.of(null) }), 0);
					},
				});
			}
		},
		{ decorations: (value) => value.decorations }
	);
}

export function citationExtension(context: LiveContext) {
	const plugin = ViewPlugin.fromClass(
		class implements PluginValue {
			decorations: DecorationSet;
			private stopListening: (() => void)[];

			constructor(private view: EditorView) {
				this.decorations = this.build(view);
				const redraw = (path: string): void => {
					if (path === this.path()) {
						this.view.dispatch({ effects: REDRAW.of(null) });
					}
				};
				// A note is written under its path, a canvas's card under
				// its own key; either way the editor's piece of a note is
				// drawn again when the note is.
				const written = (key: string): void => {
					if (key === this.path() || key === this.wholeKey()) {
						this.view.dispatch({ effects: REDRAW.of(null) });
					}
				};
				this.stopListening = [
					context.notes.onRendered(written),
					context.onStyleChange(redraw),
				];
			}

			destroy(): void {
				this.stopListening.forEach((stop) => stop());
			}

			private path(): string | null {
				return notePath(this.view.state);
			}

			private wholeKey(): string | null {
				return wholeKey(this.view.state);
			}

			update(update: ViewUpdate): void {
				const redraw = update.transactions.some((transaction) =>
					transaction.effects.some((effect) => effect.is(REDRAW))
				);
				// Switching between source mode and live preview changes nothing
				// else about the editor's state, so it is looked for itself.
				const switched =
					update.startState.field(editorLivePreviewField, false) !==
					update.state.field(editorLivePreviewField, false);
				// `workspace.updateOptions()` reconfigures every editor, which
				// is how the plugin says a setting changed what is drawn.
				const reconfigured = update.transactions.some(
					(transaction) => transaction.reconfigured
				);
				if (
					redraw ||
					switched ||
					reconfigured ||
					update.docChanged ||
					update.viewportChanged ||
					update.selectionSet
				) {
					this.decorations = this.build(update.view);
				}
			}

			private build(view: EditorView): DecorationSet {
				const builder = new RangeSetBuilder<Decoration>();
				// Nothing is drawn in a style that is still being worked out;
				// the editor is told when it is.
				const style = view.state.field(editorLivePreviewField, false)
					? context.styleFor(this.path())
					: null;
				const library = context.libraryFor(this.path());
				const mark = context.markMissing();
				if (!style && !mark) {
					return builder.finish();
				}
				if (style && !context.renderer.built(style)) {
					this.prepare(view, style);
				}
				// A key is the same key whatever language its locator is in, so
				// with no style the note is read in English for its keys alone.
				const { ordered: citations, sorted: byPosition } = view.state
					.field(parsedText)
					.citations(style?.labels ?? ENGLISH_LABELS);
				if (byPosition.length === 0) {
					return builder.finish();
				}

				// Every key the text cites is looked up, not only the ones on
				// screen, since the whole note decides how each citation reads —
				// but not the one being typed, which would be looked up a
				// keystroke at a time.
				const settled = citations.filter(
					(citation) => !beingEdited(view.state, citation.from, citation.to)
				);
				const pending = context.notes.pendingKeys(settled, library);
				if (pending.length > 0) {
					this.fetch(view, pending, library);
				}

				const rendered = style
					? writtenCitations(view.state, context, style, citations, byPosition, pending.length === 0)
					: new Map<NoteCitation, RenderedCitation | null>();
				const tooltip = context.tooltip();
				// One mark for every key the library has no source for, and one
				// to each key whose source has a new key, which it names.
				const marks = new Map<string, Decoration>();
				const missingMark = (renamed: string | undefined): Decoration => {
					const id = renamed ?? "";
					let decoration = marks.get(id);
					if (!decoration) {
						decoration = Decoration.mark({
							class: MISSING_CLASS,
							// Obsidian shows a tooltip for any element with a label.
							attributes: {
								// The note's own library is what has no source for it.
								"aria-label": missingKeyLabel(library, renamed),
								"data-tooltip-delay": String(tooltip.delay),
							},
						});
						marks.set(id, decoration);
					}
					return decoration;
				};

				for (const citation of byPosition) {
					if (
						!visible(view, citation) ||
						beingEdited(view.state, citation.from, citation.to)
					) {
						continue;
					}
					const source = view.state.sliceDoc(citation.from, citation.to);
					const written = rendered.get(citation);
					// Pandoc reads a citation across a line break, but the editor
					// will not let an extension draw anything over one: the
					// citation is left as it is written.
					const oneLine = view.state.doc.lineAt(citation.from).to >= citation.to;
					if (written && oneLine) {
						builder.add(
							citation.from,
							citation.to,
							Decoration.replace({
								widget: new CitationWidget(written, source, tooltip),
								// Obsidian hides the brackets of a link on a
								// footnote's line, and to it `[@key]` is one: the
								// hidden `[` starts where the citation does. Of two
								// ranges drawn over the same place from the same
								// point the editor draws one, and which one goes by
								// the order the extensions were added in — so the
								// citation could lose to an empty span. Starting
								// inclusively puts it first wherever it starts.
								// The decorations are built again on every change,
								// so what inclusive does to mapping never matters.
								inclusiveStart: true,
							})
						);
						continue;
					}
					if (!mark) {
						continue;
					}
					const local = { ...citation, from: 0, to: source.length };
					keyMentions(source, local).forEach((mention, index) => {
						if (!context.renderer.missing(mention.id, library)) {
							return;
						}
						const renamed = context.renderer.renamed(mention.id, library);
						if (renamed !== undefined || !standsAlone(citation, index)) {
							builder.add(
								citation.from + mention.from,
								citation.from + mention.to,
								missingMark(renamed)
							);
						}
					});
				}
				return builder.finish();
			}

			/**
			 * Builds a style's engines, which a note naming its own style may be
			 * the first to want, and tells the editor when they are built.
			 */
			private prepare(view: EditorView, style: StyleRef): void {
				void context.renderer.engineFor(style).then(() => {
					view.dispatch({ effects: REDRAW.of(null) });
				});
			}

			/**
			 * Asks for what is missing and tells the editor when it arrives.
			 * Nothing is drawn from here: the effect brings `build` round again
			 * with the answer already in the renderer's hands.
			 */
			private fetch(view: EditorView, citekeys: string[], library: LibraryRef): void {
				void context.renderer.load(citekeys, false, library).then(() => {
					view.dispatch({ effects: REDRAW.of(null) });
				});
			}
		},
		{ decorations: (value) => value.decorations }
	);
	const blocks = footnoteBlockField(context);
	return [parsedText, blocks, sourceHang(blocks), plugin];
}
