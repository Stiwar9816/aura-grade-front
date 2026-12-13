import React, { useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFileWord } from "@fortawesome/free-solid-svg-icons";
import { readGuide, rubricProblem, type GuideActivity } from "@/utils/guideImport";
import { notifyError } from "@/utils/toastNotify";

interface GuideImportProps {
	disabled?: boolean;
	onImport: (activity: GuideActivity) => Promise<void>;
}

const GuideImport = ({ disabled, onImport }: GuideImportProps) => {
	const input = useRef<HTMLInputElement>(null);
	const [activities, setActivities] = useState<GuideActivity[]>([]);
	const [busy, setBusy] = useState(false);

	const read = async (file: File) => {
		setBusy(true);
		setActivities([]);
		try {
			const found = await readGuide(await file.arrayBuffer());
			if (found.length) setActivities(found);
			else notifyError("No encontré actividades. Cada una debe ser una tabla que empiece por “ACTIVIDAD 1…”.");
		} catch (error) {
			console.error("Error al leer la guía:", error);
			notifyError("No pude leer el archivo. Debe ser un documento de Word (.docx).");
		} finally {
			setBusy(false);
		}
	};

	const pick = async (activity: GuideActivity) => {
		setBusy(true);
		try {
			await onImport(activity);
			setActivities([]);
		} finally {
			setBusy(false);
		}
	};

	return (
		<div className="rounded-xl border border-dashed border-gray-300 p-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<p className="text-sm text-gray-600">
					¿Tienes la actividad en tu guía de didáctica? Trae el título, las instrucciones y la rúbrica.
				</p>
				<button
					type="button"
					disabled={disabled || busy}
					onClick={() => input.current?.click()}
					className="btn-ghost"
				>
					<FontAwesomeIcon icon={faFileWord} />
					{busy ? "Procesando..." : "Importar desde Word"}
				</button>
				<input
					ref={input}
					type="file"
					accept=".docx"
					className="hidden"
					onChange={(event) => {
						const file = event.target.files?.[0];
						event.target.value = "";
						if (file) void read(file);
					}}
				/>
			</div>

			{activities.length > 0 && (
				<div className="mt-4 space-y-2">
					<p className="text-sm font-bold text-gray-700">Elige la actividad</p>
					{activities.map((activity, index) => {
						const problem = rubricProblem(activity.criteria);
						return (
							<button
								key={index}
								type="button"
								disabled={busy}
								onClick={() => void pick(activity)}
								className="block w-full rounded-xl border border-gray-200 bg-white p-3 text-left hover:border-electric-500 disabled:opacity-50"
							>
								<span className="block text-sm font-bold text-gray-900">{activity.title}</span>
								<span className={`block text-xs ${problem ? "text-amber-700" : "text-gray-500"}`}>
									{problem
										? `Sin rúbrica: ${problem}`
										: `Con rúbrica de ${activity.criteria.length} criterios`}
								</span>
							</button>
						);
					})}
					<button
						type="button"
						disabled={busy}
						onClick={() => setActivities([])}
						className="text-sm font-bold text-gray-500 hover:text-gray-700"
					>
						Cancelar
					</button>
				</div>
			)}
		</div>
	);
};

export default GuideImport;
