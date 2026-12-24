'use client';

import { useState } from 'react';
import { CaretDownIcon } from '../../icons/CaretDownIcon';
import {
	highlightDetailTexts,
	highlightHasExpandableDetail,
	isLoremIpsum,
} from '../../../data/experience';
import type { ExperienceHighlightRowProps } from './proptype';

export function ExperienceHighlightRow({
	highlight,
	defaultOpen,
}: ExperienceHighlightRowProps) {
	const canExpand = highlightHasExpandableDetail(highlight);
	const [open, setOpen] = useState(defaultOpen && canExpand);
	const detailText = highlightDetailTexts(highlight).join(' ');
	const panelId = `${highlight.id}-detail`;

	if(!canExpand) {
		return (
			<li className="list-none">
				<p
					className="
						min-w-0
						text-sm
						leading-relaxed
						text-asgreen-dark
					"
				>
					{highlight.summary}
				</p>
			</li>
		);
	}

	return (
		<li className="list-none">
			<div
				className="
					flex
					items-start
					justify-between
					gap-3
				"
			>
				<button
					aria-controls={panelId}
					aria-expanded={open}
					className={(
						open
							?
								`
								min-w-0
								flex-1
								text-left
								text-sm
								leading-relaxed
								text-ink
							`
							:
								`
								min-w-0
								flex-1
								text-left
								text-sm
								leading-relaxed
								text-asgreen-dark
							`
					)}
					id={panelId}
					onClick={() => setOpen((prev) => !prev)}
					type="button"
				>
					<span
						className={
							open
								? 'font-bold'
								: undefined
						}
						style={{
							letterSpacing: open ? undefined : '0.02323em',
						}}
					>
						{highlight.summary}
					</span>
					{open
						&& detailText
						? (
							<>
								{' '}
								{isLoremIpsum(detailText)
									? (
										<span
											className="
												font-mono
												text-xs
												text-ink/50
											"
										>
											{detailText}
										</span>
									)
									: detailText}
							</>
						)
						: null}
				</button>
				<button
					aria-controls={panelId}
					aria-expanded={open}
					className="
						inline-flex
						h-8
						w-8
						shrink-0
						items-center
						justify-center
						rounded-full
						border
						border-asgreen/25
						bg-white
						text-asgreen
						transition
						hover:border-sky
						hover:text-sky
					"
					onClick={() => setOpen((prev) => !prev)}
					type="button"
				>
					<span className="sr-only">
						{open
							? 'Collapse detail'
							: 'Expand detail'}
					</span>
					<CaretDownIcon
						className={`
							h-3.5
							w-3.5
							transition-transform
							${open
								? 'rotate-180'
								: ''}
						`}
					/>
				</button>
			</div>
		</li>
	);
}
