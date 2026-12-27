'use client';

import { usePathname } from 'next/navigation';
import { CdnImg } from '../CdnImg';
import { NavigatePersistentArrow } from '../catalog/NavigatePersistentArrow';
import { PILL_CTA_BASE_CLASS } from '../catalog/pillCta';
import { useHomepageTailor } from '../../lib/homepage-tailor';
import {
	experienceEditorPageTailorSelection,
	experienceEditorSelectClass,
	experienceEditorTailorSelected,
	handleExperienceEditorCtrlClick,
	useExperienceEditorBridge,
} from '../../lib/experience-editor-bridge';
import { SITE_LOCATION_TAG } from '../../lib/site';

export function HeroSection() {
	const pathname = usePathname();
	const { headline, blurb } = useHomepageTailor();
	const { editMode, selection } = useExperienceEditorBridge();
	const pageSelection = experienceEditorPageTailorSelection(pathname);
	const homepageSelected = experienceEditorTailorSelected(
		editMode,
		selection,
		pageSelection,
	);

	return (
		<section
			className="
				relative
				rounded-none
				sm:rounded-3xl
				bg-asgreen
				bg-[linear-gradient(to_bottom,theme(colors.asgreen-dark)_0%,color-mix(in_srgb,theme(colors.asgreen-dark)_32%,theme(colors.asgreen))_18%,color-mix(in_srgb,theme(colors.asgreen-dark)_12%,theme(colors.asgreen))_42%,color-mix(in_srgb,theme(colors.asgreen-dark)_4%,theme(colors.asgreen))_72%,theme(colors.asgreen)_100%)]
				md:bg-[linear-gradient(to_right,theme(colors.asgreen-dark)_0%,color-mix(in_srgb,theme(colors.asgreen-dark)_32%,theme(colors.asgreen))_18%,color-mix(in_srgb,theme(colors.asgreen-dark)_12%,theme(colors.asgreen))_42%,color-mix(in_srgb,theme(colors.asgreen-dark)_4%,theme(colors.asgreen))_72%,theme(colors.asgreen)_100%)]
				has-[[data-hero-portrait].order-last]:bg-[linear-gradient(to_top,theme(colors.asgreen-dark)_0%,color-mix(in_srgb,theme(colors.asgreen-dark)_32%,theme(colors.asgreen))_18%,color-mix(in_srgb,theme(colors.asgreen-dark)_12%,theme(colors.asgreen))_42%,color-mix(in_srgb,theme(colors.asgreen-dark)_4%,theme(colors.asgreen))_72%,theme(colors.asgreen)_100%)]
				md:has-[[data-hero-portrait].order-last]:bg-[linear-gradient(to_left,theme(colors.asgreen-dark)_0%,color-mix(in_srgb,theme(colors.asgreen-dark)_32%,theme(colors.asgreen))_18%,color-mix(in_srgb,theme(colors.asgreen-dark)_12%,theme(colors.asgreen))_42%,color-mix(in_srgb,theme(colors.asgreen-dark)_4%,theme(colors.asgreen))_72%,theme(colors.asgreen)_100%)]
				md:has-[[data-hero-portrait].md\:order-last]:bg-[linear-gradient(to_left,theme(colors.asgreen-dark)_0%,color-mix(in_srgb,theme(colors.asgreen-dark)_32%,theme(colors.asgreen))_18%,color-mix(in_srgb,theme(colors.asgreen-dark)_12%,theme(colors.asgreen))_42%,color-mix(in_srgb,theme(colors.asgreen-dark)_4%,theme(colors.asgreen))_72%,theme(colors.asgreen)_100%)]
				md:has-[[data-hero-portrait].md\:col-start-2]:bg-[linear-gradient(to_left,theme(colors.asgreen-dark)_0%,color-mix(in_srgb,theme(colors.asgreen-dark)_32%,theme(colors.asgreen))_18%,color-mix(in_srgb,theme(colors.asgreen-dark)_12%,theme(colors.asgreen))_42%,color-mix(in_srgb,theme(colors.asgreen-dark)_4%,theme(colors.asgreen))_72%,theme(colors.asgreen)_100%)]
				flex
				min-h-dvh
				items-center
				px-gutter
				py-4
				text-white
				shadow-2xl
				sm:block
				sm:min-h-0
				sm:py-16
			"
		>
			<div
				className="
					grid
					w-full
					items-center
					gap-5
					md:grid-cols-[220px,1fr]
					md:gap-8
				"
			>
				<CdnImg
					data-hero-portrait=""
					className="
						mx-auto
						h-52
						w-52
						rounded-full
						border-4
						border-asgreen-light
						object-cover
						shadow-2xl
					"
					src="/pp1_sq_sm.jpg"
					cdn={{ w: 416, h: 416, fit: 'cover', fm: 'webp' }}
					alt="Austen Strine"
					width={208}
					height={208}
				/>
				<div>
					<p
						className="
							text-xs
							font-semibold
							uppercase
							tracking-[0.18em]
							text-white/80
						"
					>
						{SITE_LOCATION_TAG}
					</p>
					<h1
						className="
							mt-2
							text-4xl
							font-semibold
							tracking-tight
							md:text-5xl
						"
					>
						Austen Strine
					</h1>
					<p
						className={`
							mt-4
							max-w-2xl
							rounded-sm
							text-lg
							text-slate-100
							${experienceEditorSelectClass(homepageSelected)}
						`}
						onClick={(event) => {
							handleExperienceEditorCtrlClick(event, pageSelection);
						}}
					>
						{headline}
					</p>
					<p
						className={`
							mt-4
							max-w-2xl
							rounded-sm
							text-base
							text-slate-100
							${experienceEditorSelectClass(homepageSelected)}
						`}
						onClick={(event) => {
							handleExperienceEditorCtrlClick(event, pageSelection);
						}}
					>
						{blurb}
					</p>
					<div
						className="
							mt-8
							flex
							flex-col
							items-stretch
							gap-3
							sm:flex-row
							sm:flex-wrap
							sm:justify-end
							sm:items-center
						"
					>
						<a
							className={`
								${PILL_CTA_BASE_CLASS}
								bg-white
								px-6
								py-3
								text-center
								text-ink
								hover:bg-frost
								max-[399px]:px-4
							`}
							href="/cv.html"
						>
							View CV
							<NavigatePersistentArrow />
						</a>
						<a
							className={`
								${PILL_CTA_BASE_CLASS}
								border
								border-white/60
								px-6
								py-3
								text-center
								text-white
								hover:bg-white/10
								max-[399px]:px-4
							`}
							href="#featured-build"
						>
							Explore a demo of my agentic skills
							<NavigatePersistentArrow />
						</a>
						<a
							className={`
								${PILL_CTA_BASE_CLASS}
								border
								border-white/60
								px-6
								py-3
								text-center
								text-white
								hover:bg-white/10
								max-[399px]:px-4
							`}
							href="#contact"
						>
							Contact
							<NavigatePersistentArrow />
						</a>
					</div>
				</div>
			</div>
		</section>
	);
}
