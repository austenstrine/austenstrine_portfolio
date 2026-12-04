import { CV_SKILL_GROUPS } from '../../data/cv-content';
import { SOFT_HERO_WASH_BG_CLASS } from './softHeroWash';

/** Homepage `#skills`: groups derived from experience tags (same as `/cv`). */
export function SkillsSection() {
	return (
		<section
			className="
				rounded-none
				border
				border-slate-200
				bg-white
				px-gutter
				py-8
				shadow-sm
				sm:rounded-2xl
				sm:p-8
			"
			id="skills"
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
				{CV_SKILL_GROUPS.map((skill) => (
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
