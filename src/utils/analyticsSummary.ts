import { averageGrades, normalizeGrade, percentageToGrade } from "./gradeScale";

/** `minimums` goes from the best range to the worst. */
export const bucketIndex = (grade: number, minimums: number[]) => {
	const index = minimums.findIndex((minimum) => grade >= minimum);
	return index === -1 ? minimums.length - 1 : index;
};

export type ActivityAverage = {
	id: string;
	title: string;
	dueDate: Date;
	average: number;
	count: number;
};

type ScoredActivity = {
	id: string;
	title?: string;
	dueDate: Date;
	submissions: {
		evaluation?: { totalScore?: number };
		assignment?: { rubric?: { maxTotalScore?: number } };
	}[];
};

export const activityAverages = (activities: ScoredActivity[]): ActivityAverage[] =>
	activities.flatMap(({ id, title, dueDate, submissions }) => {
		const grades = submissions
			.map((item) => normalizeGrade(item.evaluation?.totalScore, item.assignment?.rubric?.maxTotalScore))
			.filter((grade): grade is number => grade !== undefined);
		const average = averageGrades(grades);
		return average === undefined ? [] : [{ id, title: title || "Actividad", dueDate, average, count: grades.length }];
	});

export type CriterionAverage = { name: string; average: number; count: number };

/** Cells hold percentage sums per activity; the result is on the grade scale, weakest first. */
export const criteriaAverages = (cells: Map<string, { sum: number; count: number }[]>): CriterionAverage[] =>
	Array.from(cells, ([name, list]) => {
		const sum = list.reduce((total, cell) => total + cell.sum, 0);
		const count = list.reduce((total, cell) => total + cell.count, 0);
		return { name, average: count ? Number(percentageToGrade(sum / count)!.toFixed(1)) : 0, count };
	})
		.filter((row) => row.count > 0)
		.sort((a, b) => a.average - b.average);
