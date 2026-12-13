import React, { useId, useState, type KeyboardEvent, type ReactNode } from "react";

export interface TabItem {
	id: string;
	label: string;
	content: ReactNode;
}

export const nextTabIndex = (key: string, index: number, count: number) => {
	if (key === "ArrowRight") return (index + 1) % count;
	if (key === "ArrowLeft") return (index - 1 + count) % count;
	if (key === "Home") return 0;
	if (key === "End") return count - 1;
	return null;
};

// A panel mounts on its first visit and stays mounted, so typed input survives switching.
const Tabs = ({ tabs, label }: { tabs: TabItem[]; label: string }) => {
	const base = useId();
	const [active, setActive] = useState(tabs[0].id);
	const [visited, setVisited] = useState<string[]>([tabs[0].id]);

	const select = (id: string) => {
		setActive(id);
		setVisited((current) => (current.includes(id) ? current : [...current, id]));
	};

	const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
		const next = nextTabIndex(event.key, index, tabs.length);
		if (next === null) return;
		event.preventDefault();
		select(tabs[next].id);
		document.getElementById(`${base}-tab-${tabs[next].id}`)?.focus();
	};

	return (
		<div className="min-w-0">
			<div role="tablist" aria-label={label} className="mb-4 flex overflow-x-auto border-b border-gray-200">
				{tabs.map((tab, index) => (
					<button
						key={tab.id}
						id={`${base}-tab-${tab.id}`}
						type="button"
						role="tab"
						aria-selected={tab.id === active}
						aria-controls={`${base}-panel-${tab.id}`}
						tabIndex={tab.id === active ? 0 : -1}
						onClick={() => select(tab.id)}
						onKeyDown={(event) => onKeyDown(event, index)}
						className={`shrink-0 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
							tab.id === active
								? "border-electric-500 text-electric-600"
								: "border-transparent text-gray-600 hover:text-electric-600"
						}`}
					>
						{tab.label}
					</button>
				))}
			</div>
			{tabs.map((tab) => (
				<div
					key={tab.id}
					id={`${base}-panel-${tab.id}`}
					role="tabpanel"
					aria-labelledby={`${base}-tab-${tab.id}`}
					hidden={tab.id !== active}
				>
					{visited.includes(tab.id) && tab.content}
				</div>
			))}
		</div>
	);
};

export default Tabs;
