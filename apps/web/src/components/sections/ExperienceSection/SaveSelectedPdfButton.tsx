'use client';

import { PrinterIcon } from '../../icons/PrinterIcon';
import type { SaveSelectedPdfButtonProps } from './proptype';

export function SaveSelectedPdfButton({
	disabled,
	onClick,
}: SaveSelectedPdfButtonProps) {
	return (
		<button
			aria-disabled={disabled}
			aria-label="Save selected experience as PDF"
			className={
				disabled
					? `
						inline-flex
						h-11
						w-11
						shrink-0
						cursor-not-allowed
						items-center
						justify-center
						rounded-full
						border
						border-slate-200
						text-slate-300
						md:h-9
						md:w-auto
						md:gap-1.5
						md:px-3
					`
					: `
						inline-flex
						h-11
						w-11
						shrink-0
						items-center
						justify-center
						rounded-full
						border
						border-slate-200
						text-ink
						transition
						hover:border-slate-300
						hover:bg-frost
						md:h-9
						md:w-auto
						md:gap-1.5
						md:px-3
					`
			}
			disabled={disabled}
			onClick={onClick}
			title={
				disabled
					? undefined
					: 'Save selected experience as PDF'
			}
			type="button"
		>
			<PrinterIcon
				className="h-3.5 w-3.5"
			/>
			<span
				className="
					hidden
					text-[13px]
					font-semibold
					md:inline
				"
			>
				PDF
			</span>
		</button>
	);
}
