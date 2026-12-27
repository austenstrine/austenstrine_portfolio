'use client';

import { useEffect, useState } from 'react';
import { CaretDownIcon } from '../../icons/CaretDownIcon';
import {
	highlightDetailTexts,
	highlightHasExpandableDetail,
	isLoremIpsum,
} from '../../../data/experience';
import {
	experienceEditorSelectClass,
	handleExperienceEditorCtrlClick,
	selectionExpandsDetail,
	selectionTouchesHighlight,
	useExperienceEditorBridge,
} from '../../../lib/experience-editor-bridge';
import type { ExperienceHighlightRowProps } from './proptype';

export function ExperienceHighlightRow({
	highlight,
	defaultOpen,
	roleId,
}: ExperienceHighlightRowProps) {
	const canExpand = highlightHasExpandableDetail(highlight);
	const [open, setOpen] = useState(defaultOpen && canExpand);
	const detailText = highlightDetailTexts(highlight).join(' ');
	const panelId = `${highlight.id}-detail`;
	const { editMode, selection } = useExperienceEditorBridge();
	const highlightSelected = editMode
		&& selectionTouchesHighlight(selection, roleId, highlight.id);
	const summarySelected = highlightSelected
		&& selection?.kind !== 'rich';
	const detailSelected = highlightSelected
		&& (
			selection?.kind === 'rich'
			|| selection?.kind === 'tags'
		);
	const expandForEditor = editMode
		&& selectionExpandsDetail(selection, roleId, highlight.id);

	useEffect(() => {
		if(expandForEditor && canExpand) {
			setOpen(true);
		}
	}, [expandForEditor, canExpand, selection]);

	if(!canExpand) {
		return (
			<li className="list-none">
				<p
					data-experience-highlight={highlight.id}
					className={`
						min-w-0
						rounded-sm
						text-sm
						leading-relaxed
						text-asgreen-dark
						${experienceEditorSelectClass(Boolean(summarySelected))}
					`}
					onClick={(event) => {
						handleExperienceEditorCtrlClick(event, {
							kind: 'thin',
							roleId,
							highlightId: highlight.id,
						});
					}}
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
					onClick={(event) => {
						if(handleExperienceEditorCtrlClick(event, {
							kind: open && detailSelected ? 'rich' : 'thin',
							roleId,
							highlightId: highlight.id,
						})) {
							return;
						}
						setOpen((prev) => !prev);
					}}
					type="button"
				>
					<span
						data-experience-highlight={highlight.id}
						className={`
							rounded-sm
							${open
								? 'font-bold'
								: ''}
							${experienceEditorSelectClass(Boolean(summarySelected))}
						`}
						style={{
							letterSpacing: open ? undefined : '0.02323em',
						}}
						onClick={(event) => {
							handleExperienceEditorCtrlClick(event, {
								kind: 'thin',
								roleId,
								highlightId: highlight.id,
							});
						}}
					>
						{highlight.summary}
					</span>
					{open
						&& detailText
						? (
							<>
								{' '}
								<span
									data-experience-detail={highlight.id}
									className={`
										rounded-sm
										${isLoremIpsum(detailText)
											?
												`
												font-mono
												text-xs
												text-ink/50
											`
											: ''}
										${experienceEditorSelectClass(Boolean(detailSelected))}
									`}
									onClick={(event) => {
										handleExperienceEditorCtrlClick(event, {
											kind: 'rich',
											roleId,
											highlightId: highlight.id,
										});
									}}
								>
									{detailText}
								</span>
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
					onClick={(event) => {
						if(handleExperienceEditorCtrlClick(event, {
							kind: 'rich',
							roleId,
							highlightId: highlight.id,
						})) {
							return;
						}
						setOpen((prev) => !prev);
					}}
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
