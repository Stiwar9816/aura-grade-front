import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

const day = (ago) => new Date(Date.now() - ago * 864e5).toISOString();
const submission = (id, ago, totalScore) => ({
	id,
	updatedAt: day(ago),
	assignment: { id, title: id, dueDate: day(ago), rubric: { maxTotalScore: 5 } },
	evaluation: { totalScore },
});
const student = (id, submissions) => ({ id, name: id, last_name: "Prueba", role: "Estudiante", isActive: true, submissions });
const users = [
	student("Ana", [submission("vieja", 90, 1), submission("reciente", 2, 5)]),
	student("Luis", [submission("antigua", 90, 2)]),
];

const mocks = {
	"@/actions": { useAnalyticsDataActions: () => ({ analyticsData: { users }, loading: false }) },
	"@/interface": { UserRole: { STUDENT: "Estudiante" } },
};
const load = (file) => {
	const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
		compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
	});
	const loaded = { exports: {} };
	new Function("require", "module", "exports", outputText)(
		(id) => {
			if (mocks[id]) return mocks[id];
			if (!id.startsWith(".") && !id.startsWith("@/")) return require(id);
			const target = id.startsWith("@/") ? path.resolve("src", id.slice(2)) : path.resolve(path.dirname(file), id);
			return load(existsSync(`${target}.ts`) ? `${target}.ts` : `${target}.tsx`);
		},
		loaded,
		loaded.exports,
	);
	return loaded.exports;
};
const { useAnalyticsData } = load(path.resolve("src/hooks/useAnalyticsData.ts"));

const read = (range) => {
	let result;
	const Probe = () => {
		result = useAnalyticsData(range);
		return null;
	};
	renderToStaticMarkup(React.createElement(Probe));
	return result;
};

test("the period also limits the student averages and the student list", () => {
	const month = read("Mes");
	assert.deepEqual(month.studentsData.map((item) => [item.id, item.grade]), [["Ana", 5]]);
	assert.equal(month.averageGrade, "5.0");

	const semester = read("Semestre");
	assert.deepEqual(semester.studentsData.map((item) => [item.id, item.grade]), [["Ana", 3], ["Luis", 2]]);
});
