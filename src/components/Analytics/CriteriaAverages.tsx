import React from "react";
import type { CriterionAverage } from "@/utils/analyticsSummary";
import { STANDARD_GRADE_MAX } from "@/utils/gradeScale";
import { AnalyticsCard, EmptyData } from "./AnalyticsCard";

export const CriteriaAverages = ({ data }: { data: CriterionAverage[] }) => (
	<AnalyticsCard title="Criterios a reforzar" description="Promedio por criterio de rúbrica, del más débil al más fuerte.">
		{!data.length ? (
			<EmptyData>Aparecerán cuando haya entregas evaluadas con rúbrica.</EmptyData>
		) : (
			<ul className="max-h-80 space-y-3 overflow-y-auto pr-1">
				{data.map((criterion) => (
					<li key={criterion.name}>
						<div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
							<span className="min-w-0 break-words text-gray-700">{criterion.name}</span>
							<span className="shrink-0 font-semibold text-gray-900">{criterion.average.toFixed(1)}</span>
						</div>
						<div className="h-2 overflow-hidden rounded-full bg-gray-100">
							<div
								className="h-full rounded-full bg-electric-500"
								style={{ width: `${(criterion.average / STANDARD_GRADE_MAX) * 100}%` }}
							/>
						</div>
					</li>
				))}
			</ul>
		)}
	</AnalyticsCard>
);
