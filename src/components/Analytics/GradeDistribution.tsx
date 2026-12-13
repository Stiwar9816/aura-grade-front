import React from "react";

import type {GradeDistributionProps} from "@/interface";
import {AnalyticsCard, EmptyData} from "./AnalyticsCard";

export const GradeDistribution: React.FC<GradeDistributionProps> = ({data}) => (
	<AnalyticsCard title="Distribución de notas" description="Entregas calificadas por rango.">
		{!data.some((grade) => grade.count) ? (
			<EmptyData>Aún no hay entregas calificadas en este periodo.</EmptyData>
		) : (
			<ul className="space-y-4">
				{data.map((grade) => (
					<li key={grade.label}>
						<div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
							<span className="min-w-0 font-medium text-gray-800">
								{grade.label}
								<span className="ml-2 whitespace-nowrap text-xs text-gray-500">{grade.range}</span>
							</span>
							<span className="shrink-0 whitespace-nowrap font-semibold text-gray-900">
								{grade.count} · {grade.percentage}%
							</span>
						</div>
						<div className="h-2 overflow-hidden rounded-full bg-gray-100">
							<div
								className={`h-full rounded-full bg-gradient-to-r ${grade.color}`}
								style={{width: `${grade.percentage}%`}}
							/>
						</div>
					</li>
				))}
			</ul>
		)}
	</AnalyticsCard>
);
