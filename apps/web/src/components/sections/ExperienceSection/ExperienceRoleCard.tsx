'use client';

import {
	highlightHasExpandableDetail,
	highlightHasLorem,
} from '../../../data/experience';
import { useHomepageTailor } from '../../../lib/homepage-tailor';
import {
	experienceEditorSelectClass,
	handleExperienceEditorCtrlClick,
	selectionTouchesRole,
	useExperienceEditorBridge,
} from '../../../lib/experience-editor-bridge';
import { SOFT_HERO_WASH_BG_CLASS } from '../softHeroWash';
import { ExperienceHighlightRow } from './ExperienceHighlightRow';
import { splitRoleDates } from './experienceSectionHelpers';
import type { ExperienceRoleCardProps } from './proptype';

export function ExperienceRoleCard({
	className = '',
	role,
}: ExperienceRoleCardProps) {
	const { duration } = splitRoleDates(role.dates);
	const { preExpandHighlightIds } = useHomepageTailor();
	const preExpand = new Set(preExpandHighlightIds);
	const { editMode, selection } = useExperienceEditorBridge();
	const roleSelected = editMode && selectionTouchesRole(selection, role.id);

	return (
		<article
			className={`
				rounded-2xl
				border
				border-asgreen/15
				${SOFT_HERO_WASH_BG_CLASS}
				p-inset
				md:p-6
				${className}
				${experienceEditorSelectClass(roleSelected)}
			`}
			data-experience-role={role.id}
			onClick={(event) => {
				handleExperienceEditorCtrlClick(event, {
					kind: 'role',
					roleId: role.id,
				});
			}}
		>
			<div
				className="
					flex
					items-baseline
					justify-between
					gap-4
					md:gap-6
				"
			>
				<h3
					className="
						min-w-0
						text-lg
						font-semibold
						text-ink
					"
				>
					{role.title}
				</h3>
				{duration
					? (
						<p
							className="
								shrink-0
								text-sm
								text-asgreen
							"
						>
							{duration}
						</p>
					)
					: null}
			</div>
			<p
				className="
					mt-1
					text-sm
					font-semibold
					text-sky
				"
			>
				{role.organization}
			</p>
			{role.location
				? (
					<p
						className="
							text-xs
							font-medium
							uppercase
							tracking-wide
							text-asgreen
						"
					>
						{role.location}
					</p>
				)
				: null}
			{role.highlights.length > 0
				? (
					<ul
						className="
							mt-4
							space-y-3
						"
					>
						{role.highlights.map((highlight) => (
							<ExperienceHighlightRow
								defaultOpen={
									preExpand.has(highlight.id)
									&& highlightHasExpandableDetail(highlight)
									&& !highlightHasLorem(highlight)
								}
								highlight={highlight}
								key={highlight.id}
								roleId={role.id}
							/>
						))}
					</ul>
				)
				: null}
		</article>
	);
}
