import React from "react";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";

// Raw HTML is never rendered. remark-breaks keeps the lines of older plain descriptions.
const Markdown = ({ children, className = "" }: { children?: string | null; className?: string }) => (
	<div className={`markdown ${className}`}>
		<ReactMarkdown
			remarkPlugins={[remarkGfm, remarkBreaks]}
			components={{
				a: ({ href, title, children }) => (
					<a href={href} title={title} target="_blank" rel="noopener noreferrer">
						{children}
					</a>
				),
			}}
		>
			{children ?? ""}
		</ReactMarkdown>
	</div>
);

export default Markdown;
