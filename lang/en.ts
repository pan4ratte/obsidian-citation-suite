// Translated from ru.ts, which is the original — every string here follows the
// Russian one. Change ru.ts first, then sync this file to it.
export default {
	// ─── Plugin ──────────────────────────────────────────────────────────────
	// Also in manifest.json, which the plugin browser reads and no translation
	// can reach. Change both together.
	PLUGIN_NAME: "Citation Suite settings",
	PLUGIN_DESCRIPTION: "Cite literature in Pandoc style from your Zotero library, view literature list in the sidebar, preview citations with citation styles, automate footnotes creation, and more.",

	// ─── Commands ────────────────────────────────────────────────────────────
	// The command IDs are not translated: they are persisted alongside the
	// hotkeys bound to them, and renaming one would break that binding.
	COMMAND_INSERT_CITATION: "Insert citation",
	COMMAND_INSERT_FOOTNOTE: "Insert footnote without a citation",
	COMMAND_RENUMBER_FOOTNOTES: "Renumber footnotes in order",
	COMMAND_CITATIONS_TO_FOOTNOTES: "Move citations from the text into footnotes",
	COMMAND_FOOTNOTES_TO_CITATIONS: "Move citations from footnotes into the text",
	COMMAND_NOTE_FOOTNOTE_SETTINGS: "Footnote settings for the current note",
	COMMAND_SHOW_BIBLIOGRAPHY: "Show bibliography",
	COMMAND_SHOW_CHANGELOG: "View changelog",
	COMMAND_OPEN_USER_GUIDE: "Open user guide",
	COMMAND_REPLACE_CHANGED_KEYS: "Replace changed citation keys in all notes",

	// ─── Notices ─────────────────────────────────────────────────────────────
	NOTICE_ZOTERO_UNREACHABLE: "Zotero is not answering. Check that it is running, that Better BibTeX is installed in it, and that the port in the settings matches its own.",
	NOTICE_ZOTERO_STARTING: "Better BibTeX is still starting up. Try again in a few seconds.",
	NOTICE_PICK_FAILED: "Zotero could not finish picking the source.",
	NOTICE_NOTHING_TO_CITE: "None of the picked items has a citation key, so there is nothing to insert.",
	NOTICE_ITEMS_WITHOUT_KEYS: "Some of the picked items have no citation key and were left out of the citation.",
	NOTICE_FOOTNOTE_IN_FOOTNOTE: "The cursor is in a footnote's text, and a footnote cannot hold a footnote.",
	NOTICE_NO_FOOTNOTES: "This note has no footnotes.",
	NOTICE_FOOTNOTES_IN_ORDER: "The footnotes are already numbered in order.",
	NOTICE_FOOTNOTES_RENUMBERED: "Footnotes renumbered in order.",
	// The count is written after the string.
	NOTICE_CITATIONS_TO_FOOTNOTES: "Citations moved into footnotes:",
	NOTICE_FOOTNOTES_TO_CITATIONS: "Footnotes moved into the text:",
	NOTICE_NO_CITATIONS_TO_MOVE: "The note or the selection has no citations that can be moved into footnotes.",
	NOTICE_NO_FOOTNOTES_TO_MOVE: "The note or the selection has no footnotes that hold only a citation.",
	NOTICE_NOTE_FOOTNOTES_RESET: "The footnote settings of every note were reset to the general settings.",

	// ─── Settings ────────────────────────────────────────────────────────────
	// The section is shown only when the vault holds something to choose.
	SECTION_BIBLIOGRAPHY: "Bibliography",
	SETTING_LIBRARY_NAME: "Choose where sources come from",
	SETTING_LIBRARY_DESC: "Sources are read from the Zotero library, or from a .bib or CSL JSON file — the list holds every such file found in the vault. A note can name a file of its own in its bibliography property, as it would for Pandoc.",
	SETTING_LIBRARY_ZOTERO: "The Zotero library",
	// The same entry on a phone, where there is no Zotero to ask.
	SETTING_LIBRARY_NONE: "No bibliography chosen",

	SECTION_CITATION: "Citation format",
	SETTING_STYLE_NAME: "Choose a citation display style",
	SETTING_STYLE_DESC: "Citations stay in Pandoc format, but for easier reading you can choose a citation style to preview them in — from your Zotero library, or from a .csl file in the vault. The preview does not affect how the note is exported.",
	SETTING_STYLE_PANDOC: "Do not style the preview",
	SETTING_TOOLTIPS_NAME: "Show the source's bibliography entry on hover",
	SETTING_TOOLTIPS_DESC: "Hovering over a citation will show its formatted bibliography entry.",
	SETTING_TOOLTIP_DELAY_NAME: "Tooltip delay",
	SETTING_TOOLTIP_DELAY_DESC: "Adjust how soon the source's bibliography entry appears in the tooltip.",
	SETTING_MARK_MISSING_NAME: "Mark citation keys the library does not have",
	SETTING_MARK_MISSING_DESC: "The key of a source not found in the library — in Zotero, or in the file you chose — will be underlined with a wavy line.",
	SETTING_BRACKETS_NAME: "Put citations in square brackets",
	SETTING_BRACKETS_DESC: "Citations are inserted as [@doe2020, p. 33] for a correct export with Pandoc.",
	SETTING_SUGGEST_NAME: "Offer autocomplete while a citation key is typed",
	SETTING_SUGGEST_DESC: "Typing the at sign opens a list of sources, filtered by various fields, that lets you pick a source without opening Zotero's citation window.",

	SECTION_FOOTNOTES: "Footnotes",
	SETTING_FOOTNOTES_NAME: "Automatically put citations in footnotes",
	SETTING_FOOTNOTES_DESC: "A footnote anchor appears at the cursor, and the citation goes into the footnote's body. Inside an existing footnote the citation is inserted as usual.",
	SETTING_FOOTNOTE_PLACEMENT_NAME: "Where the footnote text appears",
	SETTING_FOOTNOTE_PLACEMENT_DESC: "Where the footnote text goes makes no difference to Pandoc and Obsidian, so choose whichever suits you.",
	FOOTNOTE_PLACEMENT_PARAGRAPH: "After the current paragraph",
	FOOTNOTE_PLACEMENT_SECTION: "At the end of the current section",
	FOOTNOTE_PLACEMENT_DOCUMENT: "At the end of the note",
	SETTING_FOOTNOTE_NUMBERING_NAME: "Footnote numbering",
	SETTING_FOOTNOTE_NUMBERING_DESC: "Choose the automatic numbering that suits you.",
	FOOTNOTE_NUMBERING_ARABIC: "Arabic numerals",
	FOOTNOTE_NUMBERING_ROMAN_LOWER: "Lowercase roman numerals",
	FOOTNOTE_NUMBERING_ROMAN_UPPER: "Uppercase roman numerals",
	SETTING_FOOTNOTE_PREFIX_NAME: "Text before the footnote number",
	SETTING_FOOTNOTE_PREFIX_DESC: "Added to the footnote label before the number: for example, n turns [^1] into [^n1].",
	SETTING_FOOTNOTE_SUFFIX_NAME: "Text after the footnote number",
	SETTING_FOOTNOTE_SUFFIX_DESC: "Added to the footnote label after the number: for example, -cite turns [^1] into [^1-cite].",
	SETTING_FOOTNOTE_AFTER_PUNCTUATION_NAME: "Put the footnote mark after punctuation",
	SETTING_FOOTNOTE_AFTER_PUNCTUATION_DESC: "When the command moves citations from the text into footnotes, the footnote mark goes after a full stop or a comma, as Pandoc puts it (text.[^1]). When turned off, it goes before them (text[^1]), as some typesetting traditions require.",
	SETTING_FOOTNOTE_KEEP_NAMED_NAME: "Do not edit named footnotes when renumbering",
	SETTING_FOOTNOTE_KEEP_NAMED_DESC: "The command that fixes footnote numbering will not edit named footnotes. For example, the footnote [^kuhn] will be left as it is.",
	SETTING_FOOTNOTE_POPOVER_NAME: "Open the new footnote's text in a popup",
	SETTING_FOOTNOTE_POPOVER_DESC: "You can fill in the footnote's text in a popup next to its anchor, without scrolling to the footnote's body.",
	SETTING_FOOTNOTE_CURSOR_NAME: "Move the cursor to the footnote text once the citation is inserted",
	SETTING_FOOTNOTE_CURSOR_DESC: "The cursor will be placed at the end of the footnote's body, so you can keep typing right after the citation. When turned off, the cursor stays after the footnote anchor.",
	SETTING_FOOTNOTE_BLOCKS_NAME: "Render quotes and paragraphs in footnotes the way Pandoc does",
	SETTING_FOOTNOTE_BLOCKS_DESC: "In live preview, quotes and paragraphs inside footnotes will be rendered as in reading view and in a Pandoc export.",
	SETTING_NOTE_FOOTNOTES_RESET_NAME: "Reset the individual footnote settings of every note",
	SETTING_NOTE_FOOTNOTES_RESET_DESC: "After the reset, every note with individual footnote settings will use the global settings again.",
	SETTING_NOTE_FOOTNOTES_RESET_BUTTON: "Reset",
	SETTING_FOOTNOTE_LABEL_INVALID: "Error: a footnote label cannot hold spaces or the characters [ ] ^ \\ |.",

	SECTION_CONNECTION: "Connection to Zotero",
	SETTING_PORT_NAME: "Zotero port",
	SETTING_PORT_DESC: "The port Zotero's local server runs on.",
	SETTING_PORT_INVALID: "Error: enter a port number between 1 and 65535.",
	// As the same button reads in Obsidian's own settings.
	SETTING_PORT_RESET: "Restore default",
	SETTING_MINIMIZE_NAME: "Minimize Zotero after picking a source",
	SETTING_MINIMIZE_DESC: "Zotero's window is minimized once a source is picked, and focus returns to Obsidian.",

	// ─── Citations in a note ─────────────────────────────────────────────────
	CITATION_KEY_MISSING: "Zotero has no source with this citation key",
	CITATION_KEY_MISSING_FILE: "The bibliography file has no source with this citation key",
	// Followed by the new key.
	CITATION_KEY_RENAMED: "This source's key changed in Zotero; it is now",
	// The hints under the list of sources offered while a key is typed.
	SUGGEST_NAVIGATE: "Move through the list",
	SUGGEST_INSERT: "Insert the key",
	SUGGEST_DISMISS: "Close",

	// The window for picking a source from the bibliography file, where Zotero
	// cannot be reached.
	SOURCE_MODAL_PLACEHOLDER: "Search by key, title, author or year",
	SOURCE_MODAL_EMPTY: "No source matches",
	// The source window works as Zotero's citation window does: the source is
	// chosen first, and the page typed in the same field after it.
	SOURCE_MODAL_CHOOSE: "Choose the source",
	SOURCE_MODAL_INSERT: "Insert the citation",
	SOURCE_MODAL_KEEP: "Add to the citation",
	SOURCE_MODAL_REMOVE: "Remove the source",
	SOURCE_MODAL_LOCATOR_LABEL: "Page",
	SOURCE_MODAL_LOCATOR_PLACEHOLDER: "Page or range — for instance, 33 or 33–35",
	NOTICE_NO_LIBRARY: "Zotero cannot be reached. Choose a bibliography file in the plugin settings, or name one in the note's bibliography property.",
	NOTICE_LIBRARY_EMPTY: "The bibliography file has no sources.",
	NOTICE_KEYS_SEARCHING: "Looking for citation keys changed in Zotero…",
	NOTICE_NO_CHANGED_KEYS: "No note cites a key that changed in Zotero.",
	// Followed by the number of keys replaced.
	NOTICE_KEYS_REPLACED: "Citation keys replaced:",

	// ─── Changed citation keys ───────────────────────────────────────────────
	CHANGED_KEYS_TITLE: "Replace changed citation keys?",
	CHANGED_KEYS_TEXT: "Better BibTeX gave new keys to sources cited in your notes. The old keys will be replaced with the new ones. The replacement can be undone only in open notes.",
	// Each followed by a number.
	CHANGED_KEYS_COUNT: "Changed keys:",
	CHANGED_KEYS_NOTES: "Notes they appear in:",
	CHANGED_KEYS_CONFIRM: "Replace",

	// ─── Note footnote settings ──────────────────────────────────────────────
	NOTE_FOOTNOTES_TITLE: "Footnote settings for this note",
	// The note's name goes between them, which is why the quotation marks are
	// in the strings themselves and the first has no punctuation at its end.
	NOTE_FOOTNOTES_DESC_BEFORE: "These settings apply only to the note “",
	NOTE_FOOTNOTES_DESC_AFTER: "”, and footnotes in other notes are created by the plugin's general settings.",
	NOTE_FOOTNOTES_RESET: "Reset to general settings",
	NOTE_FOOTNOTES_RESET_ALL_TITLE: "Reset the footnote settings of every note?",
	NOTE_FOOTNOTES_RESET_ALL_TEXT: "The footnote settings set for single notes will be removed, and every note will use the plugin's general settings. This cannot be undone.",
	// Followed by the number of notes.
	NOTE_FOOTNOTES_RESET_ALL_COUNT: "Notes with footnote settings of their own:",
	CONFIRM_CANCEL: "Cancel",

	// ─── The style and bibliography lists ────────────────────────────────────
	// The caption over the styles read from the vault's own .csl files, which
	// sets them apart from Zotero's.
	STYLE_PICKER_VAULT: "Styles from the vault",
	STYLE_PICKER_EMPTY: "No Zotero styles were found: Zotero's data folder is either empty or could not be found.",
	// The caption over the vault's own bibliography files, which sets them
	// apart from Zotero's library.
	LIBRARY_PICKER_VAULT: "Bibliographies from the vault",

	// ─── Preview ─────────────────────────────────────────────────────────────
	PREVIEW_TITLE: "Citation preview",
	// The modes are named as Obsidian itself names them.
	PREVIEW_MODE: "Preview mode",
	PREVIEW_MODE_READING: "Reading view",
	PREVIEW_MODE_SOURCE: "Source mode",
	PREVIEW_MODE_LIVE: "Live preview",
	// Followed by a space, a citation of Kuhn's "The Structure of Scientific
	// Revolutions" and a full stop, which is why it has no punctuation of its
	// own at the end. Nor does it name Kuhn: the citation does.
	PREVIEW_SENTENCE: "Normal science is interrupted by scientific revolutions, in which one paradigm replaces another",
	LOOK_COLOR: "Citation color",
	LOOK_COLOR_TEXT: "Body text color",
	LOOK_COLOR_ACCENT: "Accent color",
	LOOK_COLOR_CUSTOM: "Custom color…",
	LOOK_UNDERLINE: "Citation underline",
	LOOK_UNDERLINE_DOTTED: "Dotted underline",
	LOOK_UNDERLINE_SOLID: "Solid underline",
	LOOK_UNDERLINE_WAVY: "Squiggly underline",
	LOOK_UNDERLINE_NONE: "No underline",
	LOOK_EMPHASIS: "Citation emphasis",
	LOOK_BOLD: "Bold",
	LOOK_ITALIC: "Italic",

	// ─── Bibliography ────────────────────────────────────────────────────────
	BIBLIOGRAPHY_TITLE: "Bibliography",
	BIBLIOGRAPHY_HEADING: "Bibliography",
	// Followed by the number of entries in the list.
	BIBLIOGRAPHY_COUNT: "Sources in the note:",
	// Followed by "shown / total".
	BIBLIOGRAPHY_SHOWN: "Entries shown:",
	BIBLIOGRAPHY_SEARCH: "Search the bibliography",
	BIBLIOGRAPHY_SEARCH_PLACEHOLDER: "Author, title, year, key…",
	BIBLIOGRAPHY_NO_MATCHES: "Nothing in the list matches.",
	BIBLIOGRAPHY_COPY: "Copy bibliography",
	BIBLIOGRAPHY_COPIED: "Bibliography copied.",
	BIBLIOGRAPHY_COPY_FAILED: "Could not copy the bibliography.",
	BIBLIOGRAPHY_REFRESH: "Refresh bibliography",
	BIBLIOGRAPHY_SELECT_ALL: "Select all sources in Zotero",
	BIBLIOGRAPHY_SELECT_NOT_FOUND: "Zotero no longer has this note's sources.",
	BIBLIOGRAPHY_SELECT_MISSING: "Zotero no longer has some of this note's sources. Selected:",
	BIBLIOGRAPHY_NO_NOTE: "Open a note to see the sources cited in it.",
	BIBLIOGRAPHY_NO_STYLE: "Choose a preview style in the Citation Suite settings to see the note's bibliography written in that style.",
	BIBLIOGRAPHY_NO_CITATIONS: "This note cites no sources.",
	BIBLIOGRAPHY_STYLE_FAILED: "Could not load the chosen preview style.",
	BIBLIOGRAPHY_NONE_IN_STYLE: "The chosen preview style writes no bibliography.",
	// The style's title and the language, the style file, or the language follows.
	BIBLIOGRAPHY_NOTE_STYLE: "Style and language from the note's properties:",
	BIBLIOGRAPHY_CSL_NOT_FOUND: "The style in the csl property was not found, so the style from the settings is used:",
	BIBLIOGRAPHY_LOCALE_NOT_CARRIED: "The preview does not support this language, so citations are styled in the default language:",
	BIBLIOGRAPHY_MISSING: "Sources not found in Zotero",
	BIBLIOGRAPHY_MISSING_DESC: "Better BibTeX has no items for these citation keys. If you have already added the sources to Zotero, refresh the bibliography.",
	BIBLIOGRAPHY_MISSING_FILE: "Sources not found in the bibliography file",
	BIBLIOGRAPHY_MISSING_FILE_DESC: "The note's bibliography file has no sources for these citation keys. If you have already added them to the file, refresh the bibliography.",
	BIBLIOGRAPHY_RENAMED: "Keys changed in Zotero",
	BIBLIOGRAPHY_RENAMED_DESC: "Better BibTeX gave these sources new citation keys. Replace the old keys to find the sources again.",
	BIBLIOGRAPHY_RENAMED_REPLACE: "Replace in note",
	BIBLIOGRAPHY_UNREACHABLE: "Zotero is not responding",
	BIBLIOGRAPHY_UNREACHABLE_DESC: "Could not get the note's sources. Make sure Zotero is running, Better BibTeX is installed in it and the port in the settings matches its own. The bibliography will update as soon as Zotero responds.",
	BIBLIOGRAPHY_UNREACHABLE_FILE: "The bibliography file could not be read",
	BIBLIOGRAPHY_UNREACHABLE_FILE_DESC: "Could not read the file the note takes its sources from. Check that the file is where the note names it and that it is a .bib or CSL JSON file. The bibliography will update as soon as the file can be read.",
	// The menu of an entry in the list.
	BIBLIOGRAPHY_OPEN_NOTE: "Open literature note",
	BIBLIOGRAPHY_OPEN_PDF: "Open PDF",
	BIBLIOGRAPHY_OPEN_PDF_NONE: "This source has no PDF attached in Zotero.",
	BIBLIOGRAPHY_REVEAL: "Reveal in Zotero",
	BIBLIOGRAPHY_REVEAL_NOT_FOUND: "Zotero no longer has this source.",
	BIBLIOGRAPHY_COPY_ENTRY: "Copy entry",
	BIBLIOGRAPHY_ENTRY_COPIED: "Entry copied.",
	BIBLIOGRAPHY_ENTRY_COPY_FAILED: "Could not copy the entry.",
	BIBLIOGRAPHY_FIND: "Find in note",
	BIBLIOGRAPHY_FIND_NONE: "The note no longer cites this source.",
	// Followed by "number / total".
	BIBLIOGRAPHY_MENTION: "Mention",
	BIBLIOGRAPHY_MENTION_PREVIOUS: "Previous mention",
	BIBLIOGRAPHY_MENTION_NEXT: "Next mention",
	BIBLIOGRAPHY_MENTION_CLOSE: "Close",

	// ─── Status ──────────────────────────────────────────────────────────────
	STATUS_TITLE: "Zotero status",
	STATUS_CHECKING: "Checking…",
	STATUS_ZOTERO_RUNNING: "Running",
	STATUS_ZOTERO_NOT_RUNNING: "Not responding…",
	STATUS_RECHECK: "Check again",
	STATUS_BETTER_BIBTEX_MISSING_TITLE: "Better BibTeX is not installed in Zotero",
	STATUS_BETTER_BIBTEX_MISSING: "Citation Suite needs this plugin to work.",
	STATUS_BETTER_BIBTEX_INSTALL: "Install",
	STATUS_BETTER_BIBTEX_STARTING_TITLE: "Better BibTeX is still starting up",
	STATUS_BETTER_BIBTEX_STARTING: "Check the status again in a few seconds.",
	STATUS_KEYS_REGENERATED_TITLE: "Citation keys change when sources change",
	STATUS_KEYS_REGENERATED: "Notes with the old key will lose the source when it changes. In Better BibTeX's settings, turn off regenerating the citation key when an item changes.",
	STATUS_DISMISS: "Don't show again",
	STATUS_CHANGELOG: "Changelog",
	STATUS_VERSION: "Version",
	STATUS_USER_GUIDE: "User guide",
};
