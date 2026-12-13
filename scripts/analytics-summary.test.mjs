import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const load = (file) => {
	const { outputText } = ts.transpileModule(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"), {
		compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
	});
	const loaded = { exports: {} };
	new Function("require", "module", "exports", outputText)(
		(id) => load(`src/utils/${id.replace("./", "")}.ts`),
		loaded,
		loaded.exports,
	);
	return loaded.exports;
};
const { bucketIndex, activityAverages, criteriaAverages } = load("src/utils/analyticsSummary.ts");

test("grades between two ranges stay in the lower one instead of falling to the worst", () => {
	const minimums = [4.5, 4, 3, 0];
	assert.equal(bucketIndex(4.5, minimums), 0);
	assert.equal(bucketIndex(4.495, minimums), 1);
	assert.equal(bucketIndex(3.995, minimums), 2);
	assert.equal(bucketIndex(2.995, minimums), 3);
	assert.equal(bucketIndex(0, minimums), 3);
});

test("activity averages are on the 0-5 scale and skip activities without a score", () => {
	const scored = (totalScore, maxTotalScore) => ({ evaluation: { totalScore }, assignment: { rubric: { maxTotalScore } } });
	const rows = activityAverages([
		{ id: "a", title: "Taller 1", dueDate: new Date(2026, 9, 1), submissions: [scored(80, 100), scored(3, 5)] },
		{ id: "b", title: "Taller 2", dueDate: new Date(2026, 9, 8), submissions: [{ evaluation: {} }] },
	]);
	assert.equal(rows.length, 1);
	assert.deepEqual({ ...rows[0], dueDate: undefined }, { id: "a", title: "Taller 1", dueDate: undefined, average: 3.5, count: 2 });
});

test("criteria are ranked weakest first and ignore empty cells", () => {
	const rows = criteriaAverages(
		new Map([
			["Análisis", [{ sum: 180, count: 2 }, { sum: 0, count: 0 }]],
			["Código", [{ sum: 0, count: 0 }, { sum: 50, count: 1 }]],
			["Sin datos", [{ sum: 0, count: 0 }]],
		]),
	);
	assert.deepEqual(rows, [
		{ name: "Código", average: 2.5, count: 1 },
		{ name: "Análisis", average: 4.5, count: 2 },
	]);
});
