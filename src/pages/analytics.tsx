import React, {useState} from "react";
import Layout from "@/components/Layout";
import {
	ActivityTrend,
	CriteriaAverages,
	GradeDistribution,
	StudentPerformance,
} from "@/components/Analytics";
import {ProtectedRoute} from "@/components/Auth";
import {useAnalyticsData} from "@/hooks";
import {UserRole} from "@/interface";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {
	faArrowTrendUp,
	faChartLine,
	faChartPie,
	faClipboardCheck,
	faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import SectionHeader from "@/components/Common/SectionHeader";

type TimeRange = "Semana" | "Mes" | "Semestre";
type CourseOption = {
	id: string;
	name?: string;
	course_name?: string;
};
const AnalyticsPage: React.FC = () => {
	const [timeRange, setTimeRange] = useState<TimeRange>("Mes");
	const [selectedCourse, setSelectedCourse] = useState<string>("all");
	const {
		distributionData,
		studentsData,
		averageGrade,
		loading,
		approvalRate,
		totalEvaluations,
		activityData,
		criteriaData,
		error,
		courses,
	} = useAnalyticsData(timeRange, selectedCourse);

	const allCourses: CourseOption[] = [
		{id: "all", name: "Todos los cursos"},
		...(courses || []),
	];
	const timeRanges: TimeRange[] = ["Semana", "Mes", "Semestre"];

	const students = studentsData || [];
	// A dash rather than zero when there is nothing to average yet.
	const stats = [
		{
			label: "Promedio general",
			value: students.length ? Number(averageGrade).toFixed(1) : "—",
			hint: "En el periodo elegido, sobre 5.0",
			icon: faChartPie,
		},
		{
			label: "Tasa de aprobación",
			value: totalEvaluations ? approvalRate : "—",
			hint: "En el periodo elegido",
			icon: faChartLine,
		},
		{
			label: "Entregas calificadas",
			value: String(totalEvaluations),
			hint: "En el periodo elegido",
			icon: faClipboardCheck,
		},
		{
			label: "En riesgo",
			value: students.length ? String(students.filter((s) => s.riskLevel === "high").length) : "—",
			hint: "Estudiantes con promedio bajo 3.0",
			icon: faTriangleExclamation,
		},
		{
			label: "Mejorando",
			value: students.length ? String(students.filter((s) => s.trend === "up").length) : "—",
			hint: "Subieron en su última entrega",
			icon: faArrowTrendUp,
		},
	];

	return (
		<ProtectedRoute requiredRole={UserRole.TEACHER}>
			<Layout title="Analíticas" hideHeader>
				<div className="mx-auto max-w-7xl space-y-4">
					<div className="flex flex-wrap items-end justify-between gap-4">
						<SectionHeader as="h1"
							title="Analíticas"
							description="Resultados publicados, distribución de notas y tareas que requieren seguimiento"
						/>
						<div className="flex flex-wrap items-center gap-2">
							<select
								aria-label="Curso"
								value={selectedCourse}
								onChange={(e) => setSelectedCourse(e.target.value)}
								className="input-primary w-auto max-w-64 text-sm"
							>
								{allCourses.map((course) => (
									<option key={course.id} value={course.id}>
										{course.name || course.course_name}
									</option>
								))}
							</select>
							<div role="group" aria-label="Periodo" className="flex gap-1 rounded-lg bg-gray-100 p-1">
								{timeRanges.map((range) => (
									<button
										key={range}
										type="button"
										aria-pressed={timeRange === range}
										onClick={() => setTimeRange(range)}
										className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
											timeRange === range
												? "bg-white text-electric-600 shadow-sm"
												: "text-gray-600 hover:text-gray-900"
										}`}
									>
										{range}
									</button>
								))}
							</div>
						</div>
					</div>

					{error ? (
						<p role="alert" className="card p-5 text-sm text-red-700 dark:text-red-200">
							No se pudieron cargar las analíticas. Recarga la página para intentarlo de nuevo.
						</p>
					) : loading ? (
						<p role="status" className="card p-5 text-sm text-gray-600">
							Cargando analíticas...
						</p>
					) : (
						<>
							<dl className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
								{stats.map((stat) => (
									<div key={stat.label} className="card min-w-0 p-4">
										<dt className="flex items-start justify-between gap-2 text-xs font-semibold text-gray-600">
											{stat.label}
											<FontAwesomeIcon icon={stat.icon} className="shrink-0 text-electric-500" />
										</dt>
										<dd className="mt-2 text-2xl font-semibold text-gray-900">{stat.value}</dd>
										<dd className="mt-1 text-xs text-gray-500">{stat.hint}</dd>
									</div>
								))}
							</dl>

							<div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
								<ActivityTrend data={activityData} className="lg:col-span-2" />
								<GradeDistribution data={distributionData} />
							</div>

							<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
								<CriteriaAverages data={criteriaData} />
								<StudentPerformance students={students} />
							</div>
						</>
					)}
				</div>
			</Layout>
		</ProtectedRoute>
	);
};

export default AnalyticsPage;
