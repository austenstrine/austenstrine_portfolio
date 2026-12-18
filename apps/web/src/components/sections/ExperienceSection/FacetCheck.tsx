'use client';

import type { FacetCheckProps } from './proptype';

export function FacetCheck({
	checked,
	count,
	label,
	onChange,
}: FacetCheckProps) {
	return (
		<label
			className="
				flex
				min-h-11
				cursor-pointer
				items-center
				gap-2
				text-[13px]
				text-ink
			"
		>
			<input
				checked={checked}
				className="
					h-5
					w-5
					shrink-0
					rounded
					border-slate-300
					accent-ink
					md:h-4
					md:w-4
				"
				onChange={onChange}
				type="checkbox"
			/>
			<span>
				{label}
			</span>
			<span
				className="
					text-[11px]
					tabular-nums
					text-slate-400
				"
			>
				{count}
			</span>
		</label>
	);
}
