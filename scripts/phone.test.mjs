import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const { outputText } = ts.transpileModule(readFileSync("src/utils/phone.ts", "utf8"), {
	compilerOptions: { module: ts.ModuleKind.ESNext },
});
const { isValidPhone, nextPhoneValue } = await import(
	`data:text/javascript,${encodeURIComponent(outputText)}`
);

test("el teléfono exige un celular colombiano sin indicativo", () => {
	assert.ok(isValidPhone("3146955452"));
	for (const value of ["573146955452", "+573146955452", "314695545", "0146955452", "6014695545", ""])
		assert.equal(isValidPhone(value), false, value);
});

test("la escritura no admite más de 10 dígitos pero deja corregir", () => {
	assert.equal(nextPhoneValue("", "314 695-5452"), "3146955452");
	assert.equal(nextPhoneValue("3146955452", "31469554521"), "3146955452");
	assert.equal(nextPhoneValue("", "+57 3146955452"), "");
	assert.equal(nextPhoneValue("573146955452", "57314695545"), "57314695545");
});
