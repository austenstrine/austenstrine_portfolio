'use client';

import {
	experienceEditorSelectClass,
	handleExperienceEditorCtrlClick,
	useExperienceEditorBridge,
} from '../../../lib/experience-editor-bridge';
import type { DateConnectorRangeProps } from './proptype';

export function DateConnector({
	range,
	roleId,
}: DateConnectorRangeProps) {
	const { editMode, selection } = useExperienceEditorBridge();
	const datesSelected = editMode
		&& selection?.kind === 'role'
		&& selection.roleId === roleId;

	return (
		<div
			className="
				relative
				mt-1.5
			"
		>
			<div
				className="
					grid
					h-4
					grid-cols-[auto_minmax(0,1fr)_1px_calc(1.25rem+1px)]
					items-center
					md:grid-cols-[auto_minmax(0,1fr)_1px_calc(1.5rem+1px)]
				"
			>
				<p
					className={`
						col-start-1
						rounded-sm
						pl-2
						pr-2
						text-sm
						leading-none
						text-slate-500
						${experienceEditorSelectClass(datesSelected)}
					`}
					data-experience-dates={roleId}
					onClick={(event) => {
						handleExperienceEditorCtrlClick(event, {
							kind: 'role',
							roleId,
						});
					}}
				>
					{range}
				</p>
				<span
					aria-hidden="true"
					className="
						col-start-2
						col-end-4
						h-px
						bg-slate-200
					"
				/>
			</div>
			<span
				aria-hidden="true"
				className="
					absolute
					bottom-0
					right-[calc(1.25rem+1px)]
					top-2
					w-px
					bg-slate-200
					md:right-[calc(1.5rem+1px)]
				"
			/>
			<div
				aria-hidden="true"
				className="h-4"
			/>
		</div>
	);
}

/** Stem + spacer under the peek toggle; lives inside the fold so height animates. */
export function DateConnectorTail() {
	return (
		<div
			aria-hidden="true"
			className="relative"
		>
			<span
				className="
					absolute
					bottom-0
					right-[calc(1.25rem+1px)]
					top-0
					w-px
					bg-slate-200
					md:right-[calc(1.5rem+1px)]
				"
			/>
			<div className="h-4" />
		</div>
	);
}
