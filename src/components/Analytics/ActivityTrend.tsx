import React from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import type { ActivityAverage } from "@/utils/analyticsSummary";
import { PASSING_GRADE, STANDARD_GRADE_MAX } from "@/utils/gradeScale";
import { AnalyticsCard, EmptyData } from "./AnalyticsCard";

const ticks = [5, 4, 3, 2, 1, 0];
const toPercent = (grade: number) => (grade / STANDARD_GRADE_MAX) * 100;

export const ActivityTrend = ({ data, className }: { data: ActivityAverage[]; className?: string }) => {
	// Only the latest and the weakest column carry a printed value; the rest show it on hover or focus.
	const lowest = Math.min(...data.map((item) => item.average));

	return (
		<AnalyticsCard
			title="Promedio por actividad"
			description={`Últimas entregas calificadas, por fecha límite. La línea marca la nota de aprobación (${PASSING_GRADE.toFixed(1)}).`}
			className={className}
		>
			{!data.length ? (
				<EmptyData>Aún no hay entregas calificadas en este periodo.</EmptyData>
			) : (
				<div className="flex flex-1 gap-2 pt-5">
					<div aria-hidden="true" className="flex h-52 flex-col justify-between text-right text-xs text-gray-500">
						{ticks.map((tick) => (
							<span key={tick} className="h-0 leading-[0]">
								{tick}
							</span>
						))}
					</div>
					<div className="min-w-0 flex-1">
						<div className="relative h-52">
							{ticks.map((tick) => (
								<div
									key={tick}
									aria-hidden="true"
									className="absolute inset-x-0 border-t border-gray-100"
									style={{ bottom: `${toPercent(tick)}%` }}
								/>
							))}
							<div
								aria-hidden="true"
								className="absolute inset-x-0 border-t border-dashed border-gray-400"
								style={{ bottom: `${toPercent(PASSING_GRADE)}%` }}
							/>
							<ul className="relative flex h-full items-stretch justify-around gap-2">
								{data.map((item, index) => {
									const detail = `${item.title}: promedio ${item.average.toFixed(1)} de ${item.count} ${item.count === 1 ? "entrega" : "entregas"}`;
									const labelled = index === data.length - 1 || item.average === lowest;
									return (
										<li key={item.id} tabIndex={0} aria-label={detail} className="group relative flex-1 outline-none">
											<div
												className="absolute bottom-0 left-1/2 w-full max-w-10 -translate-x-1/2 rounded-t bg-electric-500 group-hover:bg-electric-600 group-focus-visible:ring-2 group-focus-visible:ring-electric-700"
												style={{ height: `${toPercent(item.average)}%` }}
											>
												{labelled && (
													<span className="absolute -top-5 left-1/2 -translate-x-1/2 text-xs font-semibold text-gray-900">
														{item.average.toFixed(1)}
													</span>
												)}
											</div>
											<span
												aria-hidden="true"
												className="pointer-events-none absolute left-1/2 top-0 z-10 hidden w-max max-w-48 -translate-x-1/2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-center text-xs text-gray-700 shadow-lg group-hover:block group-focus-visible:block"
											>
												{detail}
											</span>
										</li>
									);
								})}
							</ul>
						</div>
						<div aria-hidden="true" className="mt-2 flex justify-around gap-2">
							{data.map((item) => (
								<span key={item.id} className="min-w-0 flex-1 truncate text-center text-xs text-gray-500">
									{format(item.dueDate, "d MMM", { locale: es })}
								</span>
							))}
						</div>
					</div>
				</div>
			)}
		</AnalyticsCard>
	);
};
