'use client';

import type { PeekToggleProps } from './proptype';

export function PeekToggle({
	expanded,
	onClick,
	range,
	title,
}: PeekToggleProps) {
	return (
		<button
			aria-expanded={expanded}
			aria-label={
				expanded
					? `Hide ${title}`
					: `Peek ${title}`
			}
			className={
				expanded
					? `
						mt-1.5
						grid
						h-4
						w-full
						grid-cols-[auto_minmax(0,1fr)_1px_calc(1.25rem+1px)]
						items-center
						text-left
						text-sm
						leading-none
						text-slate-500
						hover:text-slate-600
						md:grid-cols-[auto_minmax(0,1fr)_1px_calc(1.5rem+1px)]
					`
					: `
						mt-1.5
						flex
						h-4
						w-full
						items-center
						justify-start
						gap-1.5
						text-left
						text-sm
						leading-none
						text-slate-400
						hover:text-slate-600
					`
			}
			onClick={onClick}
			type="button"
		>
			{expanded
				? (
					<>
						<span
							className="
								col-start-1
								pl-2
								pr-2
							"
						>
							{range}
						</span>
						<span
							aria-hidden="true"
							className="
								col-start-2
								col-end-4
								h-px
								bg-slate-200
							"
						/>
					</>
				)
				: (
					<>
						<span className="font-medium">
							{title}
						</span>
						<span aria-hidden="true">
							·
						</span>
						<span>
							{range}
						</span>
					</>
				)}
		</button>
	);
}
