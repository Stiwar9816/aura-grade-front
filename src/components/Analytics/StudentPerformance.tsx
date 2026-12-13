import React, {useState} from "react";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faArrowTrendDown, faArrowTrendUp} from "@fortawesome/free-solid-svg-icons";
import type {StudentPerformanceProps} from "@/interface";
import {PASSING_GRADE} from "@/utils/gradeScale";
import {AnalyticsCard, EmptyData} from "./AnalyticsCard";

export const StudentPerformance: React.FC<StudentPerformanceProps> = ({
	students = [],
}) => {
	type StudentFilter = "all" | "risk" | "improving";
	const [filter, setFilter] = useState<StudentFilter>("all");
	const [searchQuery, setSearchQuery] = useState("");
	const filterButtons: {id: StudentFilter; label: string}[] = [
		{id: "all", label: "Todos"},
		{id: "risk", label: "En riesgo"},
		{id: "improving", label: "Mejorando"},
	];

	const filteredStudents = students.filter((student) => {
		const matchesSearch = student.name
			.toLowerCase()
			.includes(searchQuery.toLowerCase());
		const matchesFilter =
			filter === "all"
				? true
				: filter === "risk"
					? student.riskLevel === "high"
					: student.trend === "up";
		return matchesSearch && matchesFilter;
	});

	// "No one at risk" is only news once there is at least one graded student.
	const emptyMessage = !students.length
		? "Aún no hay estudiantes con entregas calificadas en este periodo."
		: searchQuery
			? "Ningún estudiante coincide con la búsqueda."
			: filter === "risk"
				? `Ningún estudiante tiene promedio inferior a ${PASSING_GRADE.toFixed(1)}.`
				: "Ningún estudiante ha subido su nota recientemente.";

	return (
		<AnalyticsCard title="Seguimiento de estudiantes" description="Promedio de cada estudiante y cómo va su última nota.">
			<div className="mb-3 flex flex-wrap items-center gap-2">
				<input
					type="search"
					aria-label="Buscar estudiante"
					placeholder="Buscar estudiante..."
					value={searchQuery}
					onChange={(e) => setSearchQuery(e.target.value)}
					className="input-primary min-w-40 flex-1 text-sm"
				/>
				<div className="flex gap-1 rounded-lg bg-gray-100 p-1">
					{filterButtons.map((btn) => (
						<button
							key={btn.id}
							type="button"
							aria-pressed={filter === btn.id}
							onClick={() => setFilter(btn.id)}
							className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold ${
								filter === btn.id ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
							}`}
						>
							{btn.label}
						</button>
					))}
				</div>
			</div>

			{!filteredStudents.length ? (
				<EmptyData>{emptyMessage}</EmptyData>
			) : (
				<ul className="max-h-72 divide-y divide-gray-100 overflow-y-auto pr-1">
					{filteredStudents.map((student) => (
						<li key={student.id} className="flex items-center justify-between gap-3 py-2">
							<span className="flex min-w-0 items-center gap-2">
								<span
									aria-hidden="true"
									className={`h-2 w-2 shrink-0 rounded-full ${
										student.riskLevel === "high"
											? "bg-red-500"
											: student.riskLevel === "medium"
												? "bg-yellow-400"
												: "bg-green-500"
									}`}
								/>
								<span className="truncate text-sm text-gray-800">{student.name}</span>
							</span>
							<span className="flex shrink-0 items-center gap-3">
								{student.riskLevel === "high" && (
									<span className="text-xs font-semibold text-red-700 dark:text-red-200">En riesgo</span>
								)}
								{student.trend !== "stable" && (
									<FontAwesomeIcon
										icon={student.trend === "up" ? faArrowTrendUp : faArrowTrendDown}
										className={student.trend === "up" ? "text-green-600" : "text-red-600"}
										title={student.trend === "up" ? "Mejorando" : "Bajando"}
									/>
								)}
								<span className="w-9 text-right text-sm font-semibold text-gray-900">
									{Number(student.grade).toFixed(1)}
								</span>
							</span>
						</li>
					))}
				</ul>
			)}
		</AnalyticsCard>
	);
};
