import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const { outputText } = ts.transpileModule(
	readFileSync(new URL("../src/utils/guideImport.ts", import.meta.url), "utf8"),
	{ compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
);
const loaded = { exports: {} };
new Function("module", "exports", outputText)(loaded, loaded.exports);
const { parseGuideHtml, rubricProblem, stripHiddenText } = loaded.exports;

// Same shape mammoth produces for the didactic guide: one table per activity,
// with the rubric as a nested table (and a stray empty table inside one cell).
const row = (html) => `<tr><td colspan="2">${html}</td></tr>`;
const criterion = (name, weight) =>
	`<tr><td><p><strong>${name}</strong></p></td><td><table><tr><td></td></tr></table><p>Muy bien &amp; claro</p></td><td><p>Bien</p></td><td><p>Regular</p></td><td><p>Mal</p></td><td colspan="2"><p><strong>${weight}</strong></p></td></tr>`;
const rubric = (...rows) =>
	`<table><tr><td rowspan="2"><p>Criterio de evaluación</p></td><td colspan="5"><p>Grados de desempeño</p></td></tr><tr><td><p>Excelente (5.0 – 4.6)</p></td><td><p>Bueno</p><p>(4.5 – 4.0)</p></td><td><p>Aceptable (3.9 – 3.0)</p></td><td><p>Insuficiente (2.9 – 0.0)</p></td><td colspan="2"><p>% Porcentaje</p></td></tr>${rows.join("")}</table>`;
const activity = (title, table) =>
	`<table>${row(`<p><strong>${title}</strong></p>`)}${row("<p><strong>Herramienta</strong>: Clase magistral</p>")}${row("<p><strong>Modalidad de Trabajo: </strong>Individual</p>")}<tr><td><p>Porcentaje Evaluación de la Actividad:</p></td><td><p>20%</p></td></tr>${row(`<p><strong>Materiales Didácticos Mediacionales</strong>: </p><ul><li>Libro, <em>Python: </em>(1 ed.). <a href="https://youtu.be/a_b_c">https://youtu.be/a_b_c</a></li></ul>`)}${row(`<p><strong>Orientación:</strong>Divide el programa.</p><p>1.  Análisis</p><ul><li>Primer paso<ul><li>Detalle</li></ul></li></ul><p><strong>Entregable</strong></p><ol><li>Archivo __init__.py</li></ol>`)}${row("<p><strong>Criterios de participación: </strong></p><ul><li>Participa</li></ul>")}${row("<p><strong>Criterios de evaluación:</strong></p><ul><li>No debe salir</li></ul>")}${row(table)}</table>`;

const html = `<p>Portada</p><table>${row("<p>Identificación</p>")}</table>${activity("ACTIVIDAD 3: DISEÑO", rubric(criterion("Análisis", "60%"), criterion("Programa", "40 %")))}${activity("ACTIVIDAD 4: PRUEBAS", rubric(criterion("Pruebas", "80%")))}`;

test("each ACTIVIDAD table becomes one activity, other tables are ignored", () => {
	assert.deepEqual(
		parseGuideHtml(html).map((item) => item.title),
		["ACTIVIDAD 3: DISEÑO", "ACTIVIDAD 4: PRUEBAS"],
	);
	assert.deepEqual(parseGuideHtml("<p>Sin actividades</p>"), []);
});

test("description keeps orientation, materials and participation as Markdown, in that order", () => {
	const [{ description }] = parseGuideHtml(html);
	assert.equal(
		description,
		[
			"**Orientación**: Divide el programa.",
			"1.  Análisis",
			"- Primer paso\n  - Detalle",
			"**Entregable**",
			"1. Archivo \\_\\_init\\_\\_.py",
			"**Materiales Didácticos Mediacionales**:",
			"- Libro, *Python*: (1 ed.). <https://youtu.be/a_b_c>",
			"**Criterios de participación**:",
			"- Participa",
		].join("\n\n"),
	);
});

test("the nested evaluation table becomes criteria with the four levels", () => {
	const [{ criteria }] = parseGuideHtml(html);
	assert.deepEqual(
		criteria.map((item) => [item.title, item.weight]),
		[["Análisis", 60], ["Programa", 40]],
	);
	assert.deepEqual(
		criteria[0].levels.map((level) => [level.label, level.minScore, level.maxScore, level.description]),
		[
			["Excelente", 4.5, 5, "Muy bien & claro"],
			["Bueno", 4, 4.49, "Bien"],
			["Aceptable", 3, 3.99, "Regular"],
			["Insuficiente", 0, 2.99, "Mal"],
		],
	);
});

test("rubricProblem explains why a rubric cannot be saved", () => {
	const [valid, short] = parseGuideHtml(html);
	assert.equal(rubricProblem(valid.criteria), null);
	assert.match(rubricProblem(short.criteria), /suman 80%/);
	assert.match(rubricProblem([]), /no encontré la tabla/i);
	const [first, second] = valid.criteria;
	assert.match(rubricProblem([first, { ...second, title: "análisis" }]), /repetido/);
	assert.match(
		rubricProblem([first, { ...second, levels: second.levels.map((level) => ({ ...level, description: "" })) }]),
		/sin descripción/,
	);
});

test("runs hidden in Word are dropped, visible ones stay", () => {
	const run = (props, value) => `<w:r w:rsidR="1"><w:rPr>${props}</w:rPr><w:t>${value}</w:t></w:r>`;
	const xml = `<w:p><w:pPr><w:rPr><w:vanish/></w:rPr></w:pPr>${run("", "uno")}${run("<w:vanish/>", "oculto")}${run('<w:vanish w:val="0"/>', "dos")}</w:p>`;
	const result = stripHiddenText(xml);
	assert.doesNotMatch(result, /oculto/);
	assert.match(result, /uno.*dos/);
	assert.match(result, /<w:pPr>/);
});
