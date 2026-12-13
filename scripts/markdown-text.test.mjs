import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const { outputText } = ts.transpileModule(
	readFileSync(new URL("../src/utils/markdownText.ts", import.meta.url), "utf8"),
	{ compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
);
const loaded = { exports: {} };
new Function("module", "exports", outputText)(loaded, loaded.exports);
const { applyFormat, plainText } = loaded.exports;

const apply = (value, from, to, format) => {
	const result = applyFormat(value, from, to, format);
	return [result.value, result.value.slice(result.start, result.end)];
};

test("inline formats wrap the selection and keep it selected", () => {
	assert.deepEqual(apply("hola mundo", 5, 10, "bold"), ["hola **mundo**", "mundo"]);
	assert.deepEqual(apply("hola mundo", 5, 10, "italic"), ["hola *mundo*", "mundo"]);
	assert.deepEqual(apply("usa print", 4, 9, "code"), ["usa `print`", "print"]);
	assert.deepEqual(apply("ver guía", 4, 8, "link"), ["ver [guía](https://)", "https://"]);
});

test("an empty selection inserts a placeholder to type over", () => {
	assert.deepEqual(apply("", 0, 0, "bold"), ["**texto**", "texto"]);
});

test("line formats apply to every touched line", () => {
	assert.equal(applyFormat("uno\ndos\ntres", 1, 5, "bullet").value, "- uno\n- dos\ntres");
	assert.equal(applyFormat("uno\ndos", 0, 7, "ordered").value, "1. uno\n2. dos");
	assert.equal(applyFormat("antes\nTítulo", 8, 8, "heading").value, "antes\n### Título");
});

test("plainText drops the marks for clipped previews", () => {
	assert.equal(
		plainText("### Título\n\n**Orientación**: usa `if` y *for*.\n\n- [guía](https://a.co)\n1. <https://b.co> archivo\\_x __init__"),
		"Título Orientación: usa if y for. guía https://b.co archivo_x __init__",
	);
	assert.equal(plainText("2 * 3 = 6 y a < b"), "2 * 3 = 6 y a < b");
	assert.equal(plainText(undefined), "");
});
