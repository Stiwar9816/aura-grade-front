import React, { type ReactNode } from "react";

export const AnalyticsCard = ({
	title,
	description,
	className = "",
	children,
}: {
	title: string;
	description: string;
	className?: string;
	children: ReactNode;
}) => (
	<section aria-label={title} className={`card flex min-w-0 flex-col p-5 ${className}`}>
		<h3 className="text-base font-semibold text-gray-900">{title}</h3>
		<p className="mb-4 text-sm text-gray-500">{description}</p>
		{children}
	</section>
);

export const EmptyData = ({ children }: { children: ReactNode }) => (
	<p className="flex min-h-40 flex-1 items-center justify-center rounded-lg bg-gray-50 p-5 text-center text-sm text-gray-600">
		{children}
	</p>
);
