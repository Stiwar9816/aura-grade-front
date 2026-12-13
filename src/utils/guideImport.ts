// Reads the activities of a didactic guide from the HTML that mammoth produces
// out of a .docx: one table per activity, its rubric as a nested table.
import type { RubricCriteria, RubricPerformanceLevel } from "@/interface";

export interface GuideActivity {
	title: string;
	description: string;
	criteria: RubricCriteria[];
}

type Node = { tag: string; attrs: string; children: (Node | string)[] };

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " };
const decode = (text: string) => text.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, name) => ENTITIES[name]);

// mammoth emits well formed markup, so a tag stack is enough (and works without a DOM).
const parseHtml = (html: string): Node => {
	const root: Node = { tag: "root", attrs: "", children: [] };
	const stack = [root];
	for (const [token, closing, tag, attrs] of html.matchAll(/<(\/?)([a-z0-9]+)([^>]*)>|[^<]+/gi)) {
		const parent = stack[stack.length - 1];
		if (!tag) parent.children.push(decode(token));
		else if (closing) {
			if (stack.length > 1) stack.pop();
		} else {
			const node: Node = { tag: tag.toLowerCase(), attrs, children: [] };
			parent.children.push(node);
			if (!attrs.endsWith("/") && node.tag !== "br" && node.tag !== "img") stack.push(node);
		}
	}
	return root;
};

const elements = (node: Node, tag?: string) =>
	node.children.filter((child): child is Node => typeof child !== "string" && (!tag || child.tag === tag));

const descendants = (node: Node, tag: string): Node[] =>
	elements(node).flatMap((child) => (child.tag === tag ? [child] : descendants(child, tag)));

const BLOCKS = new Set(["p", "li", "tr", "td", "br"]);
const rawText = (node: Node | string): string =>
	typeof node === "string"
		? node
		: node.children.map(rawText).join("") + (BLOCKS.has(node.tag) ? " " : "");
const text = (node: Node) => rawText(node).replace(/\s+/g, " ").trim();

const escapeMarkdown = (value: string) => value.replace(/[\\`*_[\]<]/g, "\\$&").replace(/^#/, "\\#");

// Markers must hug the text, and punctuation inside them can stop them from closing.
const emphasize = (content: string, marker: string) => {
	const [, lead, body, tail] = /^(\s*)([\s\S]*?)([\s:.,;]*)$/.exec(content)!;
	return body ? `${lead}${marker}${body}${marker}${tail}` : content;
};

const inline = (node: Node | string): string => {
	if (typeof node === "string") return escapeMarkdown(node);
	const content = node.children.map(inline).join("");
	if (node.tag === "strong") return emphasize(content, "**");
	if (node.tag === "em") return emphasize(content, "*");
	if (node.tag === "br") return "\n";
	if (node.tag === "a") {
		const href = decode(/href="([^"]*)"/.exec(node.attrs)?.[1] ?? "");
		if (!/^(https?|mailto):/i.test(href)) return content;
		return text(node) === href ? `<${href}>` : `[${content}](${href})`;
	}
	return content;
};

const paragraph = (node: Node) => {
	const content = inline(node).trim();
	// "**Orientación**:Texto" needs the space that Word's run boundary swallowed.
	return content.replace(/^(\*\*[^*]+\*\*:)(?=\S)/, "$1 ");
};

const list = (node: Node, ordered: boolean, depth: number): string =>
	elements(node, "li")
		.map((item, index) => {
			const nested = elements(item).filter((child) => child.tag === "ul" || child.tag === "ol");
			const own = item.children
				.filter((child) => typeof child === "string" || !nested.includes(child))
				.map(inline)
				.join("")
				.trim();
			const line = `${"  ".repeat(depth)}${ordered ? `${index + 1}.` : "-"} ${own}`;
			return [line, ...nested.map((child) => list(child, child.tag === "ol", depth + 1))].join("\n");
		})
		.join("\n");

const table = (node: Node): string => {
	const rows = descendants(node, "tr").map((tr) =>
		elements(tr, "td").map((td) => escapeMarkdown(text(td)).replace(/\|/g, "\\|")),
	);
	if (!rows.some((cells) => cells.some(Boolean))) return "";
	const width = Math.max(...rows.map((cells) => cells.length));
	const line = (cells: string[]) => `| ${Array.from({ length: width }, (_, i) => cells[i] ?? "").join(" | ")} |`;
	return [line(rows[0]), line(Array(width).fill("---")), ...rows.slice(1).map(line)].join("\n");
};

const block = (node: Node): string => {
	if (node.tag === "ul" || node.tag === "ol") return list(node, node.tag === "ol", 0);
	if (node.tag === "table") return table(node);
	if (/^h[1-6]$/.test(node.tag)) return `### ${inline(node).trim()}`;
	return paragraph(node);
};

const toMarkdown = (cell: Node) => elements(cell).map(block).filter(Boolean).join("\n\n");

const LEVELS: { label: RubricPerformanceLevel; minScore: number; maxScore: number }[] = [
	{ label: "Excelente", minScore: 4.5, maxScore: 5 },
	{ label: "Bueno", minScore: 4, maxScore: 4.49 },
	{ label: "Aceptable", minScore: 3, maxScore: 3.99 },
	{ label: "Insuficiente", minScore: 0, maxScore: 2.99 },
];

const isRubric = (node: Node) => {
	const content = text(node);
	return LEVELS.every((level) => content.includes(level.label));
};

const readCriteria = (rubric: Node): RubricCriteria[] =>
	elements(rubric, "tr").flatMap((tr, index) => {
		const cells = elements(tr, "td").map(text);
		const weight = /^(\d+(?:[.,]\d+)?)\s*%$/.exec(cells[5] ?? "");
		if (!weight) return [];
		return [
			{
				id: `guide-${index}`,
				title: cells[0],
				description: cells[0],
				weight: Number(weight[1].replace(",", ".")),
				maxPoints: 5,
				levels: LEVELS.map((level, i) => ({ ...level, description: cells[i + 1] })),
			},
		];
	});

export const parseGuideHtml = (html: string): GuideActivity[] =>
	descendants(parseHtml(html), "table").flatMap((activity) => {
		const rows = elements(activity, "tr");
		const title = rows[0] ? text(rows[0]) : "";
		if (!/^ACTIVIDAD\s+\d+/i.test(title)) return [];

		let criteria: RubricCriteria[] = [];
		const body: { order: number; markdown: string }[] = [];
		for (const tr of rows.slice(1)) {
			const rubric = descendants(tr, "table").find(isRubric);
			if (rubric) {
				criteria = readCriteria(rubric);
				continue;
			}
			const label = text(tr);
			if (/^(herramienta|modalidad|porcentaje|criterios? de evaluaci)/i.test(label)) continue;
			body.push({
				order: /^materiales/i.test(label) ? 1 : /^criterios de participaci/i.test(label) ? 2 : 0,
				markdown: elements(tr, "td").map(toMarkdown).filter(Boolean).join("\n\n"),
			});
		}

		const description = body
			.sort((a, b) => a.order - b.order)
			.map((part) => part.markdown)
			.filter(Boolean)
			.join("\n\n");
		return [{ title, description, criteria }];
	});

// Word keeps hidden runs in the file and mammoth prints them, so they are cut first.
export const stripHiddenText = (xml: string) =>
	xml.replace(
		/<w:r[ >](?:(?!<\/w:r>)[\s\S])*?<\/w:r>/g,
		(run) => (/<w:vanish(?:\s+w:val="(?:1|true|on)")?\s*\/>/.test(run) ? "" : run),
	);

export const readGuide = async (file: ArrayBuffer): Promise<GuideActivity[]> => {
	const [{ default: JSZip }, { default: mammoth }] = await Promise.all([
		import("jszip"),
		import("mammoth"),
	]);
	const zip = await JSZip.loadAsync(file);
	const xml = await zip.file("word/document.xml")?.async("string");
	if (!xml) throw new Error("El archivo no es un documento de Word.");
	zip.file("word/document.xml", stripHiddenText(xml));
	const { value } = await mammoth.convertToHtml(
		{ arrayBuffer: await zip.generateAsync({ type: "arraybuffer" }) },
		// Images are not imported; skip encoding them.
		{ convertImage: mammoth.images.imgElement(async () => ({ src: "" })) },
	);
	return parseGuideHtml(value);
};

// Mirrors the limits the API enforces when a rubric is saved.
export const rubricProblem = (criteria: RubricCriteria[]): string | null => {
	if (!criteria.length) return "No encontré la tabla de criterios de esta actividad.";
	if (criteria.length > 12) return "La rúbrica tiene más de 12 criterios.";
	const titles = new Set<string>();
	for (const criterion of criteria) {
		const key = criterion.title.toLocaleLowerCase("es");
		if (!criterion.title) return "Hay un criterio sin nombre.";
		if (criterion.title.length > 160) return `El nombre de un criterio supera 160 caracteres: “${criterion.title.slice(0, 40)}…”.`;
		if (titles.has(key)) return `El criterio “${criterion.title}” está repetido.`;
		titles.add(key);
		if (criterion.levels.some((level) => !level.description))
			return `El criterio “${criterion.title}” tiene un nivel sin descripción.`;
		if (criterion.levels.some((level) => level.description.length > 1500))
			return `Un nivel del criterio “${criterion.title}” supera 1500 caracteres.`;
		if (criterion.weight <= 0) return `El criterio “${criterion.title}” no tiene porcentaje.`;
	}
	const total = Number(criteria.reduce((sum, criterion) => sum + criterion.weight, 0).toFixed(2));
	return total === 100 ? null : `Los porcentajes de la rúbrica suman ${total}%, no 100%.`;
};
