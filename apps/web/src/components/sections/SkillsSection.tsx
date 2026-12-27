'use client';

import { usePathname } from 'next/navigation';
import { skillGroupsForHomepage } from '../../data/for-targets';
import type { SkillTag } from '../../data/experience-skills';
import {
	experienceEditorPageTailorSelection,
	experienceEditorSelectClass,
	experienceEditorTailorSelected,
	handleExperienceEditorCtrlClick,
	useExperienceEditorBridge,
} from '../../lib/experience-editor-bridge';
import { useExperienceLive } from '../../lib/use-experience-live';
import { SOFT_HERO_WASH_BG_CLASS } from './softHeroWash';

/** Homepage `#skills`: all experience tags on `/`; `/for` uses that target's skillSet. */
export function SkillsSection({
	skillSet,
}: {
	skillSet: readonly SkillTag[];
}) {
	useExperienceLive();
	const pathname = usePathname();
	const { editMode, selection } = useExperienceEditorBridge();
	const pageSelection = experienceEditorPageTailorSelection(pathname);
	const skillsSelected = experienceEditorTailorSelected(
		editMode,
		selection,
		pageSelection,
	);
	const groups = skillGroupsForHomepage(skillSet);
	return (
		<section
			className={`
				rounded-none
				border
				border-slate-200
				bg-white
				px-gutter
				py-8
				shadow-sm
				sm:rounded-2xl
				sm:p-8
				${experienceEditorSelectClass(skillsSelected)}
			`}
			data-experience-skills=""
			id="skills"
			onClick={(event) => {
				handleExperienceEditorCtrlClick(event, pageSelection);
			}}
		>
			<h2
				className="
					text-3xl
					font-semibold
					text-ink
				"
			>
				Skills
			</h2>
			<div
				className="
					mt-6
					grid
					gap-4
					md:grid-cols-2
				"
			>
				{groups.map((skill) => (
					<article
						className={`
							rounded-2xl
							border
							border-asgreen/15
							${SOFT_HERO_WASH_BG_CLASS}
							p-inset
							md:p-6
						`}
						key={skill.label}
					>
						<h3
							className="
								text-lg
								font-semibold
								text-ink
							"
						>
							{skill.label}
						</h3>
						<p
							className="
								mt-2
								text-sm
								text-asgreen-dark
							"
						>
							{skill.list}
						</p>
					</article>
				))}
			</div>
		</section>
	);
}
