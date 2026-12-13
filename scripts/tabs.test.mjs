import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

const { outputText } = ts.transpileModule(
	readFileSync(new URL("../src/components/Common/Tabs.tsx", import.meta.url), "utf8"),
	{ compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } },
);
const loaded = { exports: {} };
new Function("require", "module", "exports", outputText)(require, loaded, loaded.exports);
const Tabs = loaded.exports.default;
const { nextTabIndex } = loaded.exports;

test("only the first tab is mounted until another one is visited", () => {
	const html = renderToStaticMarkup(
		React.createElement(Tabs, {
			label: "Curso",
			tabs: [
				{ id: "a", label: "Actividades", content: "contenido-a" },
				{ id: "b", label: "Documentos", content: "contenido-b" },
			],
		}),
	);
	assert.match(html, /contenido-a/);
	assert.doesNotMatch(html, /contenido-b/);
	assert.equal(html.match(/role="tab"/g).length, 2);
	assert.equal(html.match(/aria-selected="true"/g).length, 1);
});

test("arrow, Home and End keys move between tabs and wrap", () => {
	assert.equal(nextTabIndex("ArrowRight", 0, 4), 1);
	assert.equal(nextTabIndex("ArrowRight", 3, 4), 0);
	assert.equal(nextTabIndex("ArrowLeft", 0, 4), 3);
	assert.equal(nextTabIndex("Home", 2, 4), 0);
	assert.equal(nextTabIndex("End", 0, 4), 3);
	assert.equal(nextTabIndex("Enter", 0, 4), null);
});
