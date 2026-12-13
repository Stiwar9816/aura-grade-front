import {createCriterionDrafts, buildReviewedEvaluation, type CriterionDraft} from "@/utils/gradingReview";
import React, {useEffect, useState} from "react";
import {useRouter} from "next/router";
import {useMutation} from "@apollo/client/react";
import {
	StudentAssignmentCardData,
	useAuth,
	useAssignments,
	useEvaluationDetail,
	useReEvaluationRequests,
	useStudentAcademicData,
} from "@/hooks";
import {
	CREATE_MANUAL_EVALUATION_DRAFT,
	GET_SUBMISSION_BY_ID,
	PUBLISH_EVALUATION,
	REVISE_EVALUATION,
} from "@/gql/Submission";
import {
	CREATE_RE_EVALUATION_REQUEST,
	GET_RE_EVALUATION_REQUESTS,
	RESOLVE_RE_EVALUATION_REQUEST,
} from "@/gql/ReEvaluationRequest";
import Layout from "@/components/Layout";
import {
	EvaluationSummary,
	CriteriaTable,
	ComparisonView,
} from "@/components/Evaluation";
import {ProtectedRoute} from "@/components/Auth";
import Card from "@/components/Common/Card";
import Badge from "@/components/Common/Badge";
import SectionHeader from "@/components/Common/SectionHeader";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {
	faArrowLeft,
	faChartLine,
	faClock,
	faFileCircleCheck,
	faFileLines,
	faGraduationCap,
	faPaperPlane,
	faRotateRight,
	faXmark,
} from "@fortawesome/free-solid-svg-icons";
import {
	ReEvaluationRequest,
	ReEvaluationRequestStatus,
	UserRole,
} from "@/interface";
import {STANDARD_GRADE_MAX, normalizeGrade} from "@/utils/gradeScale";
import {
	notifyError,
	notifyInfo,
	notifyLoading,
	notifySuccess,
	notifyWarning,
} from "@/utils/toastNotify";
import {
	isPendingReEvaluationRequest,
	normalizeReEvaluationStatus,
} from "@/utils/reevaluationRequests";
import {plainText} from "@/utils/markdownText";

const getResultStatus = (assignment: StudentAssignmentCardData) => {
	if (assignment.status === "graded") {
		return {label: "Calificada", variant: "success" as const};
	}

	if (assignment.status === "submitted") {
		return {label: "En revisión", variant: "warning" as const};
	}

	if (assignment.status === "review_pending") {
		return {label: "Pendiente de revisión", variant: "warning" as const};
	}

	if (assignment.status === "overdue") {
		return {label: "Vencida", variant: "error" as const};
	}

	return {label: "Pendiente", variant: "warning" as const};
};

const formatDate = (date?: string) => {
	if (!date) return "Sin fecha";

	return new Date(date).toLocaleDateString("es-ES", {
		day: "numeric",
		month: "short",
		year: "numeric",
	});
};

const formatDateTime = (date?: string) => {
	if (!date) return "Sin fecha";

	return new Date(date).toLocaleDateString("es-ES", {
		day: "numeric",
		month: "short",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
};

const ADJUSTMENT_REASONS: [string, string][] = [
	["AI_TOO_STRICT", "La IA fue demasiado estricta"],
	["AI_TOO_LENIENT", "La IA fue demasiado generosa"],
	["AI_MISSED_ERROR", "La IA no detectó un error"],
	["AI_MISREAD_SUBMISSION", "La IA interpretó mal la entrega"],
	["RUBRIC_MISAPPLIED", "La rúbrica se aplicó mal"],
	["FEEDBACK_UNCLEAR", "El comentario era poco claro"],
	["OTHER", "Otro motivo"],
];

const getReEvaluationRequestTime = (request: ReEvaluationRequest) =>
	request.reviewedAt || request.updatedAt || request.createdAt;

const getReEvaluationStatusContent = (request?: ReEvaluationRequest | null) => {
	const status = normalizeReEvaluationStatus(request?.status);

	if (status === ReEvaluationRequestStatus.APPROVED) {
		return {
			title: "Re-evaluación aprobada",
			label: "Aprobada",
			variant: "success" as const,
			message: `Solicitud aprobada el ${formatDateTime(
				request ? getReEvaluationRequestTime(request) : undefined,
			)}.`,
		};
	}

	if (status === ReEvaluationRequestStatus.REJECTED) {
		return {
			title: "Re-evaluación rechazada",
			label: "Rechazada",
			variant: "error" as const,
			message: `Solicitud rechazada el ${formatDateTime(
				request ? getReEvaluationRequestTime(request) : undefined,
			)}.`,
		};
	}

	return {
		title: "Re-evaluación pendiente",
		label: "Pendiente",
		variant: "warning" as const,
		message: `Solicitud enviada el ${formatDateTime(request?.createdAt)}.`,
	};
};

const EvaluationPage: React.FC = () => {
	const router = useRouter();
	const {user} = useAuth();
	const {submission} = router.query;
	const submissionId = typeof submission === "string" ? submission : null;
	const {
		loading,
		error,
		submission: submissionDetail,
		evaluationData,
		studentText,
		aiComments,
		studentName,
		refetch: refetchEvaluationDetail,
	} = useEvaluationDetail(submissionId);
	const {assignments: teacherAssignments} = useAssignments();
	const {
		assignments,
		loading: resultsLoading,
		error: resultsError,
		gradedCount,
		deliveredCount,
		reviewPendingCount,
		averageGrade,
	} = useStudentAcademicData();
	const {
		requests: reEvaluationRequests,
		loading: reEvaluationLoading,
		error: reEvaluationQueryError,
		refetch: refetchReEvaluationRequests,
	} = useReEvaluationRequests();
	const [showComparison, setShowComparison] = useState<boolean>(false);

	const [finalFeedback, setFinalFeedback] = useState<string>("");
	const [publishError, setPublishError] = useState<string | null>(null);
	const [publishSuccess, setPublishSuccess] = useState<string | null>(null);
	const [reportStatus, setReportStatus] = useState<string | null>(null);
	const [reevaluationReason, setReevaluationReason] = useState<string>("");
	const [reevaluationError, setReevaluationError] = useState<string | null>(
		null,
	);
	const [teacherResponse, setTeacherResponse] = useState<string>("");
	const [criteriaDrafts, setCriteriaDrafts] = useState<
		Record<string, CriterionDraft>
	>({});
	const [showReevaluationForm, setShowReevaluationForm] =
		useState<boolean>(false);
	const [publishEvaluation, {loading: publishing}] =
		useMutation(PUBLISH_EVALUATION);
	const [reviseEvaluation, {loading: revising}] = useMutation(REVISE_EVALUATION);
	const [adjustmentReason, setAdjustmentReason] = useState<string>("");
	const [adjustmentNote, setAdjustmentNote] = useState<string>("");
	const [createManualEvaluationDraft, {loading: creatingManualDraft}] =
		useMutation(CREATE_MANUAL_EVALUATION_DRAFT);
	const [createReEvaluationRequest, {loading: creatingReevaluationRequest}] =
		useMutation(CREATE_RE_EVALUATION_REQUEST);
	const [resolveReEvaluationRequest, {loading: resolvingReevaluationRequest}] =
		useMutation(RESOLVE_RE_EVALUATION_REQUEST);

	useEffect(() => {
		window.requestAnimationFrame(() => {
			setReportStatus(null);
			setReevaluationReason("");
			setReevaluationError(null);
			setTeacherResponse("");
			setAdjustmentReason("");
			setAdjustmentNote("");
			setCriteriaDrafts({});
			setFinalFeedback("");
			setShowReevaluationForm(false);
		});
	}, [submissionId]);

	const relatedReEvaluationRequests = reEvaluationRequests
		.filter((request) => {
			const requestSubmissionId = request.evaluation?.submission?.id;
			const requestEvaluationId = request.evaluation?.id;

			return (
				(requestSubmissionId && requestSubmissionId === submissionId) ||
				(requestEvaluationId &&
					requestEvaluationId === submissionDetail?.evaluation?.id)
			);
		})
		.sort(
			(a, b) =>
				new Date(getReEvaluationRequestTime(b)).getTime() -
				new Date(getReEvaluationRequestTime(a)).getTime(),
		);
	const pendingReEvaluationRequest =
		relatedReEvaluationRequests.find(isPendingReEvaluationRequest) || null;
	const latestReEvaluationRequest =
		pendingReEvaluationRequest || relatedReEvaluationRequests[0] || null;
	const hasReEvaluationRequest = relatedReEvaluationRequests.length > 0;
	const reevaluationStatusContent = latestReEvaluationRequest
		? getReEvaluationStatusContent(latestReEvaluationRequest)
		: null;

	if (!submissionId) {
		const deliveredAssignments = assignments.filter((assignment) =>
			["submitted", "review_pending", "graded"].includes(assignment.status),
		);

		return (
			<ProtectedRoute>
				<Layout title="Mis Resultados" hideHeader>
					<div className="max-w-7xl mx-auto space-y-8">
						<SectionHeader as="h1"
							title="Mis resultados"
							description="Retroalimentación y calificaciones de las tareas que ya entregaste."
						/>

						{resultsError && (
							<Card className="bg-red-50 border-red-100">
								<p className="text-sm text-red-600 font-medium">
									No se pudieron cargar los resultados: {resultsError.message}
								</p>
							</Card>
						)}

						<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
							<Card className="bg-white/70 border border-gray-100">
								<div className="flex items-center justify-between mb-3">
									<div className="text-sm font-bold text-gray-500">
										Entregadas
									</div>
									<FontAwesomeIcon
										icon={faFileCircleCheck}
										className="text-blue-500"
									/>
								</div>
								<div className="text-3xl font-semibold text-blue-600">
									{resultsLoading ? "-" : deliveredCount}
								</div>
							</Card>
							<Card className="bg-white/70 border border-gray-100">
								<div className="flex items-center justify-between mb-3">
									<div className="text-sm font-bold text-gray-500">
										Calificadas
									</div>
									<FontAwesomeIcon
										icon={faGraduationCap}
										className="text-green-500"
									/>
								</div>
								<div className="text-3xl font-semibold text-gray-900">
									{resultsLoading ? "-" : gradedCount}
								</div>
							</Card>
							<Card className="bg-white/70 border border-gray-100">
								<div className="flex items-center justify-between mb-3">
									<div className="text-sm font-bold text-gray-500">
										En revisión
									</div>
									<FontAwesomeIcon icon={faClock} className="text-yellow-500" />
								</div>
								<div className="text-3xl font-semibold text-yellow-600">
									{resultsLoading ? "-" : reviewPendingCount}
								</div>
								<div className="text-xs text-gray-500">
									Pendientes por revisar
								</div>
							</Card>
							<Card className="bg-white/70 border border-gray-100">
								<div className="flex items-center justify-between mb-3">
									<div className="text-sm font-bold text-gray-500">
										Promedio
									</div>
									<FontAwesomeIcon
										icon={faChartLine}
										className="text-electric-500"
									/>
								</div>
								<div className="text-3xl font-semibold text-electric-600">
									{resultsLoading || !gradedCount ? "—" : `${averageGrade} / ${STANDARD_GRADE_MAX}`}
								</div>
								<div className="text-xs text-gray-500">
									{gradedCount} tareas con nota publicada
								</div>
							</Card>
						</div>

						<Card className="bg-white/70 border border-gray-100">
							<SectionHeader title="Retroalimentación" className="mb-6" />

							{resultsLoading ? (
								<div className="space-y-4">
									{[1, 2, 3].map((item) => (
										<div
											key={item}
											className="animate-pulse p-4 rounded-xl border border-gray-100"
										>
											<div className="h-5 bg-gray-200 rounded w-1/3 mb-3" />
											<div className="h-4 bg-gray-200 rounded w-full mb-2" />
											<div className="h-4 bg-gray-200 rounded w-2/3" />
										</div>
									))}
								</div>
							) : deliveredAssignments.length === 0 ? (
								<div className="text-center py-12">
									<FontAwesomeIcon
										icon={faFileLines}
										className="text-5xl text-gray-300 mb-4"
									/>
									<h2 className="text-xl font-semibold text-gray-900 mb-2">
										Aún no tienes entregas registradas
									</h2>
									<p className="text-gray-500">
										Cuando entregues una tarea, su estado y retroalimentación
										aparecerán aquí.
									</p>
								</div>
							) : (
								<div className="space-y-4">
									{deliveredAssignments.map((assignment) => {
										const status = getResultStatus(assignment);

										return (
											<div
												key={assignment.id}
												className="p-5 rounded-2xl border border-gray-100 bg-white hover:border-electric-100 hover:shadow-sm transition-all"
											>
												<div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
													<div className="min-w-0">
														<div className="flex flex-wrap items-center gap-2 mb-2">
															<Badge variant={status.variant}>
																{status.label}
															</Badge>
															<span className="text-xs font-bold text-gray-500 uppercase">
																{assignment.courseName || "Sin curso"}
															</span>
														</div>
														<h3 className="text-lg font-semibold text-gray-900">
															{assignment.title}
														</h3>
														<p className="text-sm text-gray-500 mt-1 line-clamp-2">
															{plainText(assignment.description)}
														</p>
														<div className="mt-4 p-4 rounded-xl bg-gray-50 border border-gray-100">
															<div className="text-xs font-bold text-gray-500 uppercase mb-1">
																Retroalimentación
															</div>
															<p className="text-sm text-gray-700">
																{assignment.feedback ||
																	"La tarea fue entregada y está pendiente de retroalimentación."}
															</p>
														</div>
													</div>

													<div className="lg:w-56 shrink-0">
														<div className="p-4 rounded-xl bg-electric-50/15 border border-electric-100 text-center mb-3">
															<div className="text-xs font-bold text-electric-700 uppercase mb-1">
																Resultado
															</div>
															{assignment.score !== undefined ? (
																<>
																	<div className="text-3xl font-semibold text-electric-700">
																		{assignment.score.toFixed(1)}
																		<span className="text-sm text-electric-500">
																			/{assignment.maxScore}
																		</span>
																	</div>
																</>
															) : (
																<div className="text-sm font-bold text-gray-500 py-3">
																	En revisión
																</div>
															)}
														</div>
														<div className="text-xs text-gray-500 mb-3 text-center">
															Fecha límite: {formatDate(assignment.dueDate)}
														</div>
														<button
															disabled={!assignment.submissionId}
															onClick={() =>
																assignment.submissionId &&
																router.push(
																	`/evaluation?submission=${assignment.submissionId}`,
																)
															}
															className="w-full px-4 py-2 bg-electric-500 text-white text-sm font-bold rounded-xl hover:bg-electric-600 transition-colors disabled:bg-gray-200 disabled:text-gray-500"
														>
															Ver detalle
														</button>
													</div>
												</div>
											</div>
										);
									})}
								</div>
							)}
						</Card>
					</div>
				</Layout>
			</ProtectedRoute>
		);
	}

	if (loading) {
		return (
			<ProtectedRoute>
				<Layout title="Evaluación de IA">
					<div className="flex justify-center items-center h-64">
						<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-electric-500"></div>
					</div>
				</Layout>
			</ProtectedRoute>
		);
	}

	if (error || !evaluationData) {
		return (
			<ProtectedRoute>
				<Layout title="Error en Evaluación">
					<div className="max-w-6xl mx-auto text-center py-12">
						<h2 className="text-2xl font-bold text-red-600 mb-4">Error</h2>
						<p className="text-gray-600">
							{error || "No se encontraron datos de la evaluación."}
						</p>
						<button
							onClick={() => router.push("/")}
							className="mt-4 btn-primary"
						>
							Volver
						</button>
					</div>
				</Layout>
			</ProtectedRoute>
		);
	}

	const canViewDraft =
		user?.role === UserRole.TEACHER || user?.role === UserRole.ADMIN;
	const hasPendingReevaluationRequest = Boolean(pendingReEvaluationRequest);
	const hasPublishedResult =
		submissionDetail?.status === "PUBLISHED" ||
		submissionDetail?.evaluation?.status === "PUBLISHED";
	const isPublishedEvaluation =
		!hasPendingReevaluationRequest && hasPublishedResult;

	const isManualEvaluation = submissionDetail?.evaluation?.origin === "MANUAL";
	const canCreateManualDraft = Boolean(
		user?.role === UserRole.TEACHER &&
		submissionDetail?.status === "FAILED" &&
		!submissionDetail?.evaluation,
	);
	const showCriteriaEditor = canCreateManualDraft || Boolean(submissionDetail?.evaluation);
	const teacherActionLoading =
		publishing || revising || resolvingReevaluationRequest || creatingManualDraft;
	const scoreDraft = evaluationData.overallScore;
	const feedbackDraft = evaluationData.generalFeedback;
	const maxScore = evaluationData.maxScore || STANDARD_GRADE_MAX;
	const rubricCriteria = submissionDetail?.assignment?.rubric?.criteria || [];
	const existingCriteria = createCriterionDrafts(submissionDetail?.evaluation?.detailedFeedback, rubricCriteria);
	const reviewDrafts = {...existingCriteria, ...criteriaDrafts};
	const buildDetailedFeedback = () => buildReviewedEvaluation(rubricCriteria, reviewDrafts).detailedFeedback;
	let reviewScore: number | undefined;
	try { reviewScore = buildReviewedEvaluation(rubricCriteria, reviewDrafts).totalScore; } catch { /* Incomplete drafts are validated on publication. */ }
	const relatedAssignment = submissionDetail?.assignment?.id
		? assignments.find(
				(assignment) => assignment.id === submissionDetail.assignment.id,
			)
		: undefined;
	const submissionHistory = relatedAssignment?.submissionHistory || [];
	const relatedTeacherAssignment = submissionDetail?.assignment?.id
		? teacherAssignments.find(
				(assignment) => assignment.id === submissionDetail.assignment.id,
			)
		: undefined;
	const teacherSubmissionHistory =
		relatedTeacherAssignment?.submissionItems
			.filter(
				(submission) =>
					submission.student?.id === submissionDetail?.student?.id ||
					submission.student?.email === submissionDetail?.student?.email,
			)
			.slice()
			.sort(
				(a, b) =>
					new Date(a.createdAt || 0).getTime() -
					new Date(b.createdAt || 0).getTime(),
			)
			.map((submission, index) => {
				const isPublished =
					submission.status === "PUBLISHED" ||
					submission.evaluation?.status === "PUBLISHED";

				return {
					id: submission.id,
					fileUrl: submission.fileUrl,
					status: submission.status,
					createdAt: submission.createdAt,
					version: index + 1,
					score:
						isPublished && typeof submission.evaluation?.totalScore === "number"
							? normalizeGrade(
									submission.evaluation.totalScore,
									relatedTeacherAssignment.rubric?.maxTotalScore,
								)
							: undefined,
					feedback: isPublished
						? submission.evaluation?.generalFeedback
						: undefined,
					isPublished,
				};
			}) || [];
	const baseSubmissionHistory =
		submissionHistory.length > 0 ? submissionHistory : teacherSubmissionHistory;
	const currentSubmissionHistoryItem = submissionDetail
		? {
				id: submissionDetail.id,
				fileUrl: submissionDetail.fileUrl,
				status: submissionDetail.status,
				createdAt: submissionDetail.createdAt,
				version:
					baseSubmissionHistory.find(
						(submission) => submission.id === submissionDetail.id,
					)?.version || baseSubmissionHistory.length + 1,
				score: hasPublishedResult ? evaluationData.overallScore : undefined,
				feedback: hasPublishedResult
					? evaluationData.generalFeedback
					: undefined,
				isPublished: hasPublishedResult,
			}
		: null;
	const evaluationSubmissionHistory = Array.from(
		new Map(
			[
				...baseSubmissionHistory,
				...(currentSubmissionHistoryItem ? [currentSubmissionHistoryItem] : []),
			].map((submission) => [submission.id, submission]),
		).values(),
	).sort(
		(a, b) =>
			new Date(a.createdAt || 0).getTime() -
			new Date(b.createdAt || 0).getTime(),
	);
	const currentHistoryItem = evaluationSubmissionHistory.find(
		(submission) => submission.id === submissionId,
	);
	const canSendNewVersion = Boolean(
		relatedAssignment &&
		relatedAssignment.status !== "graded" &&
		new Date(relatedAssignment.dueDate) >= new Date(),
	);

	const handleCreateManualDraft = async () => {
		if (!submissionId || !canCreateManualDraft) return;
		const feedback = finalFeedback.trim();
		if (!feedback) {
			const message = "La retroalimentación manual es obligatoria.";
			setPublishError(message);
			notifyWarning(message);
			return;
		}

		let detailedFeedback: ReturnType<typeof buildDetailedFeedback>;
		try {
			detailedFeedback = buildDetailedFeedback();
		} catch (criterionError) {
			const message =
				criterionError instanceof Error
					? criterionError.message
					: "Revisa las puntuaciones por criterio.";
			setPublishError(message);
			notifyWarning(message);
			return;
		}
		const parsedScore = Number(
			detailedFeedback
				.reduce((sum, criterion) => sum + (criterion.score * criterion.weight) / 100, 0)
				.toFixed(2),
		);

		const notificationId = notifyLoading("Creando borrador manual...");
		try {
			setPublishError(null);
			await createManualEvaluationDraft({
				variables: {
					input: {
						submissionId,
						totalScore: parsedScore,
						generalFeedback: feedback,
						detailedFeedback,
					},
				},
				refetchQueries: [
					{query: GET_SUBMISSION_BY_ID, variables: {submissionId}},
				],
				awaitRefetchQueries: true,
			});
			await refetchEvaluationDetail();
			setPublishSuccess(
				"Borrador manual creado. Revisa y publica la nota final.",
			);
			notifySuccess("Borrador manual creado.", {id: notificationId});
		} catch (manualError) {
			const message =
				manualError instanceof Error
					? manualError.message
					: "No se pudo iniciar la calificación manual.";
			setPublishError(message);
			notifyError(message, {id: notificationId});
		}
	};

	const handlePublishEvaluation = async () => {
		if (!submissionId) return;
		if (!submissionDetail?.evaluation?.id) {
			const message =
				"Primero crea el borrador manual para esta entrega fallida.";
			setPublishError(message);
			setPublishSuccess(null);
			notifyWarning(message);
			return;
		}

		let parsedScore = isPublishedEvaluation ? scoreDraft : reviewScore ?? scoreDraft;
		const feedbackToPublish = (finalFeedback || feedbackDraft || "").trim();

		if (
			!Number.isFinite(parsedScore) ||
			parsedScore < 0 ||
			parsedScore > maxScore
		) {
			const message = `La nota final debe estar entre 0 y ${maxScore}.`;
			setPublishError(message);
			setPublishSuccess(null);
			notifyWarning(message);
			return;
		}

		if (!feedbackToPublish) {
			const message = "La retroalimentación final es obligatoria.";
			setPublishError(message);
			setPublishSuccess(null);
			notifyWarning(message);
			return;
		}

		const responseToStudent = teacherResponse.trim();
		if (pendingReEvaluationRequest && responseToStudent.length < 10) {
			const message =
				"Agrega una respuesta para el estudiante antes de resolver la solicitud.";
			setPublishError(message);
			setPublishSuccess(null);
			notifyWarning(message);
			return;
		}


		let detailedFeedback:
			| ReturnType<typeof buildDetailedFeedback>
			| undefined;
		try {
			if (!isPublishedEvaluation) {
				detailedFeedback = buildDetailedFeedback();
				parsedScore = Number(
					detailedFeedback
						.reduce((sum, criterion) => sum + (criterion.score * criterion.weight) / 100, 0)
						.toFixed(2),
				);
			}
		} catch (criterionError) {
			const message =
				criterionError instanceof Error
					? criterionError.message
					: "Revisa las puntuaciones por criterio.";
			setPublishError(message);
			notifyWarning(message);
			return;
		}

		const notificationId = notifyLoading(
			pendingReEvaluationRequest
				? "Publicando nota y resolviendo solicitud..."
				: "Publicando evaluación...",
		);
		try {
			setPublishError(null);
			setPublishSuccess(null);
			const adjustment = {
				...(adjustmentReason ? {adjustmentReason} : {}),
				...(adjustmentNote.trim() ? {adjustmentNote: adjustmentNote.trim()} : {}),
			};
			const evaluationInput = {
				id: submissionDetail.evaluation.id,
				totalScore: parsedScore,
				generalFeedback: feedbackToPublish,
				...(detailedFeedback ? {detailedFeedback} : {}),
				...adjustment,
			};
			const refetchQueries = [
				{query: GET_SUBMISSION_BY_ID, variables: {submissionId}},
			];

			if (pendingReEvaluationRequest) {
				// One atomic call: the grade is corrected and the request approved together.
				await reviseEvaluation({
					variables: {
						id: submissionDetail.evaluation.id,
						input: evaluationInput,
						teacherResponse: responseToStudent,
					},
					refetchQueries: [...refetchQueries, {query: GET_RE_EVALUATION_REQUESTS}],
					awaitRefetchQueries: true,
				});
				await refetchReEvaluationRequests();
				await refetchEvaluationDetail();
				setTeacherResponse("");
				setPublishSuccess("Solicitud aprobada y nota actualizada.");
				notifySuccess("Solicitud aprobada y nota actualizada.", {
					id: notificationId,
				});
				return;
			}

			await publishEvaluation({
				variables: {
					id: submissionDetail.evaluation.id,
					updateEvaluationInput: evaluationInput,
				},
				refetchQueries,
				awaitRefetchQueries: true,
			});
			await refetchEvaluationDetail();

			setPublishSuccess("Nota final publicada para el estudiante.");
			notifySuccess("Nota final publicada para el estudiante.", {
				id: notificationId,
			});
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: "No se pudo publicar la evaluación.";
			setPublishError(message);
			notifyError(message, {id: notificationId});
		}
	};

	const handleRejectReevaluation = async () => {
		if (!pendingReEvaluationRequest) return;

		const responseToStudent = teacherResponse.trim();
		if (responseToStudent.length < 10) {
			const message =
				"Agrega una respuesta para el estudiante antes de rechazar la solicitud.";
			setPublishError(message);
			setPublishSuccess(null);
			notifyWarning(message);
			return;
		}

		const notificationId = notifyLoading(
			"Rechazando solicitud de reevaluación...",
		);
		try {
			setPublishError(null);
			setPublishSuccess(null);
			await resolveReEvaluationRequest({
				variables: {
					input: {
						id: pendingReEvaluationRequest.id,
						status: ReEvaluationRequestStatus.REJECTED,
						teacherResponse: responseToStudent,
					},
				},
				refetchQueries: [{query: GET_RE_EVALUATION_REQUESTS}],
				awaitRefetchQueries: true,
			});
			await refetchReEvaluationRequests();
			setTeacherResponse("");
			setPublishSuccess("Solicitud rechazada y respuesta enviada.");
			notifySuccess("Solicitud rechazada y respuesta enviada.", {
				id: notificationId,
			});
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: "No se pudo resolver la solicitud.";
			setPublishError(message);
			notifyError(message, {id: notificationId});
		}
	};

	const handleSubmitReevaluation = async () => {
		if (!submissionDetail || !submissionId) return;

		const reason = reevaluationReason.trim();
		if (reason.length < 20) {
			const message =
				"Describe el motivo de la solicitud con al menos 20 caracteres.";
			setReevaluationError(message);
			notifyWarning(message);
			return;
		}

		if (pendingReEvaluationRequest) {
			setReevaluationError(null);
			setShowReevaluationForm(false);
			notifyInfo("Ya existe una solicitud de reevaluación para esta entrega.");
			return;
		}

		if (!submissionDetail.evaluation?.id) {
			const message =
				"No se encontró una evaluación publicada para solicitar revisión.";
			setReevaluationError(message);
			notifyWarning(message);
			return;
		}

		const notificationId = notifyLoading(
			"Enviando solicitud de reevaluación...",
		);
		try {
			await createReEvaluationRequest({
				variables: {
					input: {
						evaluationId: submissionDetail.evaluation.id,
						reason,
					},
				},
				refetchQueries: [{query: GET_RE_EVALUATION_REQUESTS}],
				awaitRefetchQueries: true,
			});
			await refetchReEvaluationRequests();
			setReevaluationReason("");
			setReevaluationError(null);
			setShowReevaluationForm(false);
			notifySuccess("Solicitud de reevaluación enviada.", {
				id: notificationId,
			});
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: "No se pudo enviar la solicitud de reevaluación.";
			setReevaluationError(message);
			notifyError(message, {id: notificationId});
		}
	};

	if (!canViewDraft && !hasPublishedResult) {
		return (
			<ProtectedRoute>
				<Layout title="Detalle de entrega" hideHeader>
					<div className="max-w-5xl mx-auto py-8 space-y-6">
						<div className="flex flex-wrap items-center justify-between gap-3">
							<button
								type="button"
								onClick={() => router.back()}
								className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 text-gray-700 text-sm font-bold hover:bg-gray-200 transition-colors"
							>
								<FontAwesomeIcon icon={faArrowLeft} />
								Volver atrás
							</button>
							<Badge variant="warning">En revisión</Badge>
						</div>

						<Card className="bg-amber-50 border-amber-100">
							<div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
								<div>
									<div className="flex items-center gap-2 mb-3">
										<FontAwesomeIcon
											icon={faClock}
											className="text-amber-500"
										/>
										<span className="text-xs font-semibold text-amber-700 uppercase tracking-widest">
											Entrega recibida
										</span>
									</div>
									<h1 className="text-2xl font-semibold text-gray-900 mb-2">
										{submissionDetail?.assignment?.title || "Entrega"}
									</h1>
									<p className="text-gray-600">
										Tu trabajo está en revisión docente. La nota y la
										retroalimentación final aparecerán cuando el docente
										publique el resultado.
									</p>
								</div>
								<div className="grid grid-cols-2 gap-3 min-w-64">
									<div className="p-3 rounded-xl bg-white/80 border border-amber-100">
										<div className="text-xs font-bold text-gray-500 uppercase">
											Versión
										</div>
										<div className="text-xl font-semibold text-gray-900">
											{currentHistoryItem
												? currentHistoryItem.version
												: evaluationSubmissionHistory.length || 1}
										</div>
									</div>
									<div className="p-3 rounded-xl bg-white/80 border border-amber-100">
										<div className="text-xs font-bold text-gray-500 uppercase">
											Estado
										</div>
										<div className="text-sm font-semibold text-amber-700">
											En revisión
										</div>
									</div>
								</div>
							</div>
						</Card>

						<Card className="bg-white/80 border border-gray-100">
							<SectionHeader title="Detalle de la entrega" className="mb-6" />
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
									<div className="text-xs font-bold text-gray-500 uppercase mb-1">
										Curso
									</div>
									<div className="font-bold text-gray-900">
										{submissionDetail?.assignment?.course?.course_name ||
											relatedAssignment?.courseName ||
											"Sin curso"}
									</div>
								</div>
								<div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
									<div className="text-xs font-bold text-gray-500 uppercase mb-1">
										Fecha de entrega
									</div>
									<div className="font-bold text-gray-900">
										{formatDateTime(submissionDetail?.createdAt)}
									</div>
								</div>
								<div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
									<div className="text-xs font-bold text-gray-500 uppercase mb-1">
										Fecha límite
									</div>
									<div className="font-bold text-gray-900">
										{formatDateTime(relatedAssignment?.dueDate)}
									</div>
								</div>
								<div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
									<div className="text-xs font-bold text-gray-500 uppercase mb-1">
										Archivo
									</div>
									{submissionDetail?.fileUrl ? (
										<a
											href={submissionDetail.fileUrl}
											target="_blank"
											rel="noreferrer"
											className="font-bold text-electric-600 hover:text-electric-700"
										>
											Ver archivo enviado
										</a>
									) : (
										<div className="font-bold text-gray-500">
											Sin archivo disponible
										</div>
									)}
								</div>
							</div>

							{canSendNewVersion && (
								<div className="mt-6 flex justify-end">
									<button
										type="button"
										onClick={() =>
											router.push(
												`/upload?assignment=${submissionDetail?.assignment?.id}`,
											)
										}
										className="btn-primary"
									>
										Enviar nueva versión
									</button>
								</div>
							)}
						</Card>

						<Card className="bg-white/80 border border-gray-100">
							<SectionHeader title="Histórico de entregas" className="mb-6" />
							{evaluationSubmissionHistory.length === 0 ? (
								<p className="text-sm text-gray-500">
									Esta es la primera entrega registrada para la tarea.
								</p>
							) : (
								<div className="space-y-3">
									{evaluationSubmissionHistory
										.slice()
										.reverse()
										.map((submission) => (
											<div
												key={submission.id}
												className={`flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded-xl border ${
													submission.id === submissionId
														? "bg-electric-50 border-electric-100"
														: "bg-gray-50 border-gray-100"
												}`}
											>
												<div>
													<div className="font-semibold text-gray-900">
														Versión {submission.version}
														{submission.id === submissionId ? " actual" : ""}
													</div>
													<div className="text-sm text-gray-500">
														{formatDateTime(submission.createdAt)}
													</div>
													{submission.score !== undefined && (
														<div className="mt-2 text-sm font-bold text-electric-700">
															Nota: {submission.score.toFixed(1)}/
															{STANDARD_GRADE_MAX}
														</div>
													)}
													{submission.feedback && (
														<p className="mt-1 text-sm text-gray-600 line-clamp-2">
															{submission.feedback}
														</p>
													)}
												</div>
												<div className="flex items-center gap-3">
													<Badge
														variant={
															submission.isPublished ? "success" : "warning"
														}
													>
														{submission.isPublished
															? "Calificada"
															: "En revisión"}
													</Badge>
													{submission.fileUrl && (
														<a
															href={submission.fileUrl}
															target="_blank"
															rel="noreferrer"
															className="text-sm font-bold text-electric-600 hover:text-electric-700"
														>
															Archivo
														</a>
													)}
												</div>
											</div>
										))}
								</div>
							)}
						</Card>
					</div>
				</Layout>
			</ProtectedRoute>
		);
	}

	return (
		<ProtectedRoute>
			<Layout title="Evaluación">
				<div className="max-w-6xl mx-auto">
					<div className="mb-6 flex flex-wrap items-center justify-between gap-3">
						<button
							type="button"
							onClick={() => router.back()}
							className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 text-gray-700 text-sm font-bold hover:bg-gray-200 transition-colors"
						>
							<FontAwesomeIcon icon={faArrowLeft} />
							Volver atrás
						</button>
						<Badge variant={isPublishedEvaluation ? "success" : "warning"}>
							{pendingReEvaluationRequest
								? "Re-evaluación pendiente"
								: canCreateManualDraft
									? "Requiere calificación manual"
									: isPublishedEvaluation
										? "Resultado publicado"
										: "Borrador interno"}
						</Badge>
					</div>

					{submissionDetail && (
						<Card className="mb-8 bg-white/80 border border-gray-100">
							<SectionHeader title="Detalle de la entrega" className="mb-6" />
							<div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
								<div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
									<div className="text-xs font-bold text-gray-500 uppercase mb-1">
										Tarea
									</div>
									<div className="font-bold text-gray-900">
										{submissionDetail.assignment?.title || "Sin tarea"}
									</div>
								</div>
								<div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
									<div className="text-xs font-bold text-gray-500 uppercase mb-1">
										Curso
									</div>
									<div className="font-bold text-gray-900">
										{submissionDetail.assignment?.course?.course_name ||
											relatedAssignment?.courseName ||
											"Sin curso"}
									</div>
								</div>
								<div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
									<div className="text-xs font-bold text-gray-500 uppercase mb-1">
										Entregada
									</div>
									<div className="font-bold text-gray-900">
										{formatDateTime(submissionDetail.createdAt)}
									</div>
								</div>
								<div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
									<div className="text-xs font-bold text-gray-500 uppercase mb-1">
										Versión
									</div>
									<div className="font-bold text-gray-900">
										{currentHistoryItem
											? currentHistoryItem.version
											: evaluationSubmissionHistory.length || 1}
									</div>
								</div>
							</div>

							{evaluationSubmissionHistory.length > 0 && (
								<div>
									<div className="text-xs font-bold text-gray-500 uppercase mb-3">
										Histórico de entregas y calificaciones
									</div>
									<div className="space-y-2">
										{evaluationSubmissionHistory
											.slice()
											.reverse()
											.map((submission) => (
												<div
													key={submission.id}
													className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3 rounded-xl bg-gray-50 border border-gray-100"
												>
													<div>
														<div className="text-sm font-bold text-gray-900">
															Versión {submission.version}
															{submission.id === submissionId ? " actual" : ""}
														</div>
														<div className="text-xs text-gray-500">
															{formatDateTime(submission.createdAt)}
														</div>
														{submission.feedback && (
															<p className="mt-1 text-sm text-gray-600 line-clamp-2">
																{submission.feedback}
															</p>
														)}
													</div>
													<div className="flex items-center gap-3">
														{submission.score !== undefined && (
															<div className="text-sm font-semibold text-electric-700">
																{submission.score.toFixed(1)}/
																{STANDARD_GRADE_MAX}
															</div>
														)}
														<Badge
															variant={
																submission.isPublished ? "success" : "warning"
															}
														>
															{submission.isPublished
																? "Calificada"
																: "En revisión"}
														</Badge>
													</div>
												</div>
											))}
									</div>
								</div>
							)}
						</Card>
					)}

					{/* Resumen de evaluación */}
					{submissionDetail?.evaluation ? (
						<EvaluationSummary
							score={evaluationData.overallScore}
							maxScore={evaluationData.maxScore}
							feedback={evaluationData.generalFeedback}
							evaluationDate={evaluationData.evaluationDate}
						/>
					) : (
						<Card className="mb-8 border border-red-100 bg-red-50">
							<div className="flex items-start gap-3 text-red-800">
								<FontAwesomeIcon
									icon={faFileLines}
									className="mt-1 text-red-500"
								/>
								<div>
									<h2 className="font-semibold">
										La calificación automática no pudo completarse
									</h2>
									<p className="mt-1 text-sm">
										{submissionDetail?.gradingFailureReason ||
											"El docente puede reintentar la IA o continuar con una calificación manual."}
									</p>
								</div>
							</div>
						</Card>
					)}

					{canViewDraft && (
						<Card className="mb-8 bg-white/80 border border-gray-100">
							<div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
								<div className="flex-1">
									<div className="flex flex-wrap items-center gap-2 mb-3">
										<Badge
											variant={
												pendingReEvaluationRequest
													? "warning"
													: isPublishedEvaluation
														? "success"
														: "warning"
											}
										>
											{pendingReEvaluationRequest
												? "Reevaluación solicitada"
												: canCreateManualDraft
													? "Calificación automática fallida"
													: isPublishedEvaluation
														? "Publicado"
														: "Pendiente de publicación docente"}
										</Badge>
										<Badge variant={isManualEvaluation ? "electric" : "info"}>
											{isManualEvaluation || canCreateManualDraft
												? "Calificación manual"
												: "Sugerencia interna IA"}
										</Badge>
									</div>
									<h2 className="text-xl font-semibold text-gray-900 mb-2">
										Revisión docente
									</h2>
									<p className="text-sm text-gray-600">
										{pendingReEvaluationRequest
											? "El estudiante pidió una segunda revisión. Si apruebas la solicitud, publica la nota/feedback ajustados y la solicitud quedará resuelta."
											: canCreateManualDraft
												? "La IA agotó sus intentos. Califica cada criterio y agrega retroalimentación para crear un borrador manual; el estudiante no verá nada hasta que lo publiques."
												: isManualEvaluation
													? "Este borrador fue creado manualmente. Revisa la nota y la retroalimentación antes de publicarlo."
													: "La nota sugerida por IA no es visible para el estudiante hasta que publiques la nota final."}
									</p>
									{pendingReEvaluationRequest && (
										<div className="mt-5 p-4 rounded-xl bg-amber-50 border border-amber-100">
											<div className="text-xs font-semibold text-amber-700 uppercase mb-2">
												Motivo del estudiante
											</div>
											<p className="text-sm text-gray-700">
												{pendingReEvaluationRequest.reason}
											</p>
											<div className="text-xs text-gray-500 mt-3">
												Enviada el{" "}
												{formatDateTime(pendingReEvaluationRequest.createdAt)}
											</div>
										</div>
									)}
									{reEvaluationQueryError && (
										<p className="mt-4 text-sm font-medium text-red-600">
											No se pudieron cargar las solicitudes de reevaluación:{" "}
											{reEvaluationQueryError.message}
										</p>
									)}
								</div>

								<div className="w-full lg:w-[420px] space-y-4">
									<div>
										<label className="block text-sm font-bold text-gray-700 mb-2">
											Nota final ponderada
										</label>
										<input
											type="number"
											min={0}
											max={maxScore}
											step="0.01"
											value={isPublishedEvaluation ? scoreDraft : reviewScore ?? ""}
											readOnly
												aria-label="Nota final calculada"
											placeholder={`${scoreDraft.toFixed(1)} / ${maxScore}`}
											disabled={isPublishedEvaluation || teacherActionLoading}
											className="input-primary"
										/>
									</div>

									<div>
										<label className="block text-sm font-bold text-gray-700 mb-2">
											Retroalimentación final
										</label>
										<textarea
											value={finalFeedback}
											onChange={(event) => setFinalFeedback(event.target.value)}
											placeholder={
												canCreateManualDraft
													? "Explica el resultado y las oportunidades de mejora."
													: feedbackDraft
											}
											disabled={isPublishedEvaluation || teacherActionLoading}
											className="input-primary min-h-32"
										/>
									</div>

									{showCriteriaEditor &&
										(submissionDetail?.assignment?.rubric?.criteria?.length ||
											0) > 0 && (
											<div className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
												<div>
													<div className="text-sm font-bold text-gray-800">
														Retroalimentación por criterio
													</div>
													<p className="text-xs text-gray-500">
														Califica todos los criterios. La nota final se calcula según sus pesos. Puedes agregar un comentario
														para cada criterio.
													</p>
												</div>
												{submissionDetail?.assignment.rubric.criteria?.map(
													(criterion) => {
														const existing = existingCriteria[
															criterion.id
														] || {
															score: "",
															feedback: "",
														};
														const draft = {
															...existing,
															...(criteriaDrafts[criterion.id] || {}),
														};
														return (
															<div
																key={criterion.id}
																className="rounded-lg border border-gray-200 bg-white p-3"
															>
																<div className="mb-2 flex items-center justify-between gap-3">
																	<span className="text-sm font-bold text-gray-800">
																		{criterion.title}
																	</span>
																	<span className="text-xs text-gray-500">
																		{criterion.weight}% · escala 0.0–5.0
																	</span>
																</div>
																<div className="grid grid-cols-1 gap-2 sm:grid-cols-[110px_1fr]">
																	<input
																		type="number"
																		min={0}
																		max={STANDARD_GRADE_MAX}
																		step="0.01"
																		value={draft.score}
																		onChange={(event) =>
																			setCriteriaDrafts((current) => ({
																				...current,
																				[criterion.id]: {
																					...draft,
																					score: event.target.value,
																				},
																			}))
																		}
																		disabled={
																			isPublishedEvaluation ||
																			teacherActionLoading
																		}
																		aria-label={`Nota de ${criterion.title}`}
															placeholder="Puntos"
																		className="input-primary"
																	/>
																	<textarea
																		rows={3}
 maxLength={3000}
 value={draft.feedback}
																		onChange={(event) =>
																			setCriteriaDrafts((current) => ({
																				...current,
																				[criterion.id]: {
																					...draft,
																					feedback: event.target.value,
																				},
																			}))
																		}
																		disabled={
																			isPublishedEvaluation ||
																			teacherActionLoading
																		}
																		aria-label={`Comentario de ${criterion.title}`}
															placeholder="Comentario opcional"
																		className="input-primary"
																	/>
																</div>
															</div>
														);
													},
												)}
											</div>
										)}

									{!canCreateManualDraft && !isPublishedEvaluation && (
										<div className="space-y-2">
											<label
												htmlFor="adjustment-reason"
												className="block text-sm font-bold text-gray-700"
											>
												¿Por qué ajustaste el borrador? (opcional)
											</label>
											<select
												id="adjustment-reason"
												value={adjustmentReason}
												onChange={(event) => setAdjustmentReason(event.target.value)}
												disabled={teacherActionLoading}
												className="input-primary"
											>
												<option value="">Sin ajustes o prefiero no indicarlo</option>
												{ADJUSTMENT_REASONS.map(([value, label]) => (
													<option key={value} value={value}>
														{label}
													</option>
												))}
											</select>
											<input
												type="text"
												value={adjustmentNote}
												onChange={(event) => setAdjustmentNote(event.target.value)}
												maxLength={500}
												placeholder="Comentario breve sobre el ajuste (opcional)"
												aria-label="Comentario sobre el ajuste"
												disabled={teacherActionLoading}
												className="input-primary"
											/>
											<p className="text-xs text-gray-500">
												No lo ve el estudiante. Ayuda a mejorar la calificación asistida.
											</p>
										</div>
									)}

									{pendingReEvaluationRequest && (
										<div>
											<label className="block text-sm font-bold text-gray-700 mb-2">
												Respuesta al estudiante
											</label>
											<textarea
												value={teacherResponse}
												onChange={(event) =>
													setTeacherResponse(event.target.value)
												}
												placeholder="Explica la decisión y los cambios aplicados, si corresponde."
												disabled={teacherActionLoading}
												className="input-primary min-h-24"
											/>
										</div>
									)}

									{publishError && (
										<p className="text-sm font-medium text-red-600">
											{publishError}
										</p>
									)}
									{publishSuccess && (
										<p className="text-sm font-medium text-green-600">
											{publishSuccess}
										</p>
									)}

									<button
										onClick={
											canCreateManualDraft
												? handleCreateManualDraft
												: handlePublishEvaluation
										}
										disabled={isPublishedEvaluation || teacherActionLoading}
										className="btn-primary w-full disabled:bg-gray-200 disabled:text-gray-500"
									>
										{isPublishedEvaluation
											? "Nota publicada"
											: teacherActionLoading
												? canCreateManualDraft
													? "Creando borrador..."
													: "Publicando..."
												: canCreateManualDraft
													? "Crear borrador manual"
													: pendingReEvaluationRequest
														? "Aprobar y publicar nota"
														: "Publicar nota final"}
									</button>
									{pendingReEvaluationRequest && (
										<button
											type="button"
											onClick={handleRejectReevaluation}
											disabled={teacherActionLoading}
											className="w-full px-4 py-2.5 rounded-xl bg-red-50 text-red-600 text-sm font-bold hover:bg-red-100 transition-colors disabled:bg-gray-100 disabled:text-gray-500 inline-flex items-center justify-center gap-2"
										>
											<FontAwesomeIcon icon={faXmark} />
											{resolvingReevaluationRequest
												? "Resolviendo..."
												: "Rechazar solicitud"}
										</button>
									)}
								</div>
							</div>
						</Card>
					)}

					{/* Controles de vista */}
					<div className="flex justify-between items-center mb-6">
						<h2 className="text-xl font-bold text-gray-900">
							Desglose por Rúbrica
						</h2>
						{canViewDraft && (
							<button
								onClick={() => setShowComparison(!showComparison)}
								className={`px-4 py-2 rounded-lg font-medium ${
									showComparison
										? "bg-electric-500 text-white"
										: "bg-gray-100 text-gray-700 hover:bg-gray-200"
								}`}
							>
								{showComparison
									? "Ocultar Comparación"
									: "Ver Modo Comparativo"}
							</button>
						)}
					</div>

					{/* Vista principal */}
					<div
						className={`grid gap-6 ${
							canViewDraft && showComparison
								? "grid-cols-1 lg:grid-cols-2"
								: "grid-cols-1"
						}`}
					>
						{/* Tabla de criterios */}
						<div
							className={canViewDraft && showComparison ? "lg:col-span-1" : ""}
						>
							<CriteriaTable criteria={evaluationData.criteria} />
						</div>

						{/* Vista comparativa */}
						{canViewDraft && showComparison && (
							<div className="lg:col-span-1">
								<ComparisonView
									studentText={studentText}
									aiComments={aiComments}
									criteria={evaluationData.criteria}
									studentName={studentName}
								/>
							</div>
						)}
					</div>

					{/* Acciones adicionales */}
					{!canViewDraft && hasPublishedResult && (
						<div className="mt-8 space-y-4">
							<div className="flex flex-col sm:flex-row justify-end gap-3">
								{!hasReEvaluationRequest && (
									<button
										type="button"
										onClick={() => {
											setReevaluationError(null);
											setShowReevaluationForm(true);
										}}
										disabled={
											creatingReevaluationRequest || reEvaluationLoading
										}
										className="btn-primary inline-flex items-center justify-center gap-2 disabled:bg-gray-200 disabled:text-gray-500 disabled:cursor-not-allowed"
									>
										<FontAwesomeIcon icon={faRotateRight} />
										{creatingReevaluationRequest
											? "Enviando..."
											: "Solicitar Re-evaluación"}
									</button>
								)}
							</div>

							{reportStatus && (
								<p className="text-sm font-medium text-green-600 text-right">
									{reportStatus}
								</p>
							)}

							{latestReEvaluationRequest && reevaluationStatusContent && (
								<Card
									className={`${
										reevaluationStatusContent.variant === "success"
											? "bg-green-50 border-green-100"
											: reevaluationStatusContent.variant === "error"
												? "bg-red-50 border-red-100"
												: "bg-amber-50 border-amber-100"
									}`}
								>
									<div className="flex items-start gap-3">
										<FontAwesomeIcon
											icon={faClock}
											className={`mt-1 ${
												reevaluationStatusContent.variant === "success"
													? "text-green-500"
													: reevaluationStatusContent.variant === "error"
														? "text-red-500"
														: "text-amber-500"
											}`}
										/>
										<div>
											<div className="flex flex-wrap items-center gap-2 mb-1">
												<h3 className="font-semibold text-gray-900">
													{reevaluationStatusContent.title}
												</h3>
												<Badge variant={reevaluationStatusContent.variant}>
													{reevaluationStatusContent.label}
												</Badge>
											</div>
											<p className="text-sm text-gray-600">
												{reevaluationStatusContent.message}{" "}
												{pendingReEvaluationRequest
													? "El docente debe revisar la solicitud antes de modificar una nota publicada."
													: "Puedes revisar la respuesta del docente."}
											</p>
											{latestReEvaluationRequest.teacherResponse && (
												<div className="mt-3 p-3 rounded-xl bg-white/70 border border-white">
													<div className="text-xs font-semibold uppercase text-gray-500 mb-1">
														Respuesta del docente
													</div>
													<p className="text-sm text-gray-700">
														{latestReEvaluationRequest.teacherResponse}
													</p>
												</div>
											)}
										</div>
									</div>
								</Card>
							)}

							{showReevaluationForm && !hasReEvaluationRequest && (
								<Card className="bg-white/80 border border-gray-100">
									<SectionHeader
										title="Solicitud de re-evaluación"
										description="Indica el motivo académico por el que solicitas una segunda revisión."
										className="mb-4"
									/>
									<textarea
										value={reevaluationReason}
										onChange={(event) =>
											setReevaluationReason(event.target.value)
										}
										className="input-primary min-h-32"
										placeholder="Ejemplo: considero que el criterio de análisis no refleja la evidencia incluida en la sección..."
									/>
									{reevaluationError && (
										<p className="mt-2 text-sm font-medium text-red-600">
											{reevaluationError}
										</p>
									)}
									<div className="mt-4 flex flex-col sm:flex-row justify-end gap-3">
										<button
											type="button"
											onClick={() => {
												setShowReevaluationForm(false);
												setReevaluationError(null);
											}}
											className="btn-ghost"
										>
											Cancelar
										</button>
										<button
											type="button"
											onClick={handleSubmitReevaluation}
											disabled={creatingReevaluationRequest}
											className="btn-primary inline-flex items-center justify-center gap-2 disabled:bg-gray-200 disabled:text-gray-500"
										>
											<FontAwesomeIcon icon={faPaperPlane} />
											{creatingReevaluationRequest
												? "Enviando..."
												: "Enviar solicitud"}
										</button>
									</div>
								</Card>
							)}
						</div>
					)}
				</div>
			</Layout>
		</ProtectedRoute>
	);
};

export default EvaluationPage;
