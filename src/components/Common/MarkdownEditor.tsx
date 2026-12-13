import React, { useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
	faBold,
	faCode,
	faHeading,
	faItalic,
	faLink,
	faListOl,
	faListUl,
} from "@fortawesome/free-solid-svg-icons";
import Markdown from "@/components/Common/Markdown";
import { applyFormat, type MarkdownFormat } from "@/utils/markdownText";

const TOOLS: [MarkdownFormat, string, typeof faBold][] = [
	["bold", "Negrita", faBold],
	["italic", "Cursiva", faItalic],
	["heading", "Título", faHeading],
	["bullet", "Lista", faListUl],
	["ordered", "Lista numerada", faListOl],
	["link", "Enlace", faLink],
	["code", "Código", faCode],
];

interface MarkdownEditorProps {
	id: string;
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
	rows?: number;
	maxLength?: number;
}

const MarkdownEditor = ({ id, value, onChange, placeholder, rows = 10, maxLength }: MarkdownEditorProps) => {
	const [preview, setPreview] = useState(false);
	const textarea = useRef<HTMLTextAreaElement>(null);

	const format = (kind: MarkdownFormat) => {
		const field = textarea.current;
		if (!field) return;
		const result = applyFormat(value, field.selectionStart, field.selectionEnd, kind);
		if (maxLength && result.value.length > maxLength) return;
		onChange(result.value);
		requestAnimationFrame(() => {
			field.focus();
			field.setSelectionRange(result.start, result.end);
		});
	};

	return (
		<div className="overflow-hidden rounded-xl border border-gray-200 bg-white focus-within:ring-2 focus-within:ring-electric-500">
			<div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-2 py-1">
				<div role="toolbar" aria-label="Formato del texto" className="flex flex-wrap">
					{TOOLS.map(([kind, label, icon]) => (
						<button
							key={kind}
							type="button"
							title={label}
							aria-label={label}
							disabled={preview}
							onClick={() => format(kind)}
							className="h-9 w-9 rounded-lg text-gray-600 hover:bg-gray-100 disabled:opacity-40"
						>
							<FontAwesomeIcon icon={icon} />
						</button>
					))}
				</div>
				<div className="flex gap-1">
					{[false, true].map((isPreview) => (
						<button
							key={String(isPreview)}
							type="button"
							aria-pressed={preview === isPreview}
							onClick={() => setPreview(isPreview)}
							className={`rounded-lg px-3 py-1.5 text-sm font-bold ${
								preview === isPreview ? "bg-electric-50 text-electric-600" : "text-gray-500"
							}`}
						>
							{isPreview ? "Vista previa" : "Escribir"}
						</button>
					))}
				</div>
			</div>
			{preview ? (
				<div className="max-h-96 min-h-[10rem] overflow-y-auto px-4 py-3 text-sm text-gray-700">
					{value.trim() ? <Markdown>{value}</Markdown> : <p className="text-gray-500">Nada para mostrar todavía.</p>}
				</div>
			) : (
				<textarea
					id={id}
					ref={textarea}
					value={value}
					onChange={(event) => onChange(event.target.value)}
					placeholder={placeholder}
					rows={rows}
					maxLength={maxLength}
					className="block w-full resize-y bg-transparent px-4 py-3 outline-none"
				/>
			)}
		</div>
	);
};

export default MarkdownEditor;
