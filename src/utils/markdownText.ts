export type MarkdownFormat = "bold" | "italic" | "heading" | "bullet" | "ordered" | "link" | "code";

const WRAPPERS = { bold: ["**", "**"], italic: ["*", "*"], code: ["`", "`"], link: ["[", "](https://)"] };

export const applyFormat = (value: string, from: number, to: number, format: MarkdownFormat) => {
	if (format === "heading" || format === "bullet" || format === "ordered") {
		const start = value.lastIndexOf("\n", from - 1) + 1;
		const next = value.indexOf("\n", Math.max(from, to - 1));
		const end = next === -1 ? value.length : next;
		const lines = value
			.slice(start, end)
			.split("\n")
			.map((line, i) => `${format === "heading" ? "### " : format === "bullet" ? "- " : `${i + 1}. `}${line}`)
			.join("\n");
		return { value: value.slice(0, start) + lines + value.slice(end), start, end: start + lines.length };
	}

	const [open, close] = WRAPPERS[format];
	const selected = value.slice(from, to) || "texto";
	const result = value.slice(0, from) + open + selected + close + value.slice(to);
	// For a link the address is what still needs typing.
	const start = format === "link" ? from + open.length + selected.length + 2 : from + open.length;
	return { value: result, start, end: start + (format === "link" ? "https://".length : selected.length) };
};

export const plainText = (markdown?: string | null) =>
	(markdown ?? "")
		.replace(/^\s*(#{1,6}|[-*+]|\d+\.)\s+/gm, "")
		.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
		.replace(/<((?:https?|mailto):[^>]*)>/g, "$1")
		.replace(/\*\*(.+?)\*\*/g, "$1")
		.replace(/(^|[^\\*\w])\*(?!\s)([^*\n]+?)(?<!\s)\*/g, "$1$2")
		.replace(/`([^`]*)`/g, "$1")
		.replace(/\\([\\`*_[\]<#|])/g, "$1")
		.replace(/\s+/g, " ")
		.trim();
