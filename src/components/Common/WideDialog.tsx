import React, { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

// The confirm dialog and the file preview open above this window and own the keyboard meanwhile.
const hasDialogOnTop = () => Boolean(document.querySelector('[role="alertdialog"], dialog[open]'));

// A plain fixed panel rather than <dialog showModal>: the confirm dialog could not sit above it.
const WideDialog = ({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) => {
	const panel = useRef<HTMLDivElement>(null);
	const close = useRef(onClose);
	useEffect(() => {
		close.current = onClose;
	});

	useEffect(() => {
		const opener = document.activeElement as HTMLElement | null;
		const overflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		panel.current?.focus();

		const onKeyDown = (event: KeyboardEvent) => {
			if (event.defaultPrevented || hasDialogOnTop()) return;
			if (event.key === "Escape") return close.current();
			if (event.key !== "Tab") return;
			const focusable = panel.current?.querySelectorAll<HTMLElement>(
				'button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex="0"]',
			);
			if (!focusable?.length) return;
			const first = focusable[0];
			const last = focusable[focusable.length - 1];
			const current = document.activeElement;
			if (event.shiftKey && (current === first || current === panel.current)) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && current === last) {
				event.preventDefault();
				first.focus();
			}
		};

		document.addEventListener("keydown", onKeyDown);
		return () => {
			document.removeEventListener("keydown", onKeyDown);
			document.body.style.overflow = overflow;
			opener?.focus();
		};
	}, []);

	return createPortal(
		<div
			className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-950/50 p-2 sm:p-4"
			onMouseDown={(event) => {
				if (event.target === event.currentTarget) close.current();
			}}
		>
			<div
				ref={panel}
				role="dialog"
				aria-modal="true"
				aria-label={label}
				tabIndex={-1}
				className="h-full w-full max-w-7xl overflow-y-auto rounded-xl bg-white p-4 shadow-2xl outline-none sm:p-5"
			>
				{children}
			</div>
		</div>,
		document.body,
	);
};

export default WideDialog;
