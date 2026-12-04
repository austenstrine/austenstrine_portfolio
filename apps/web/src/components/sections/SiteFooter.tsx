import { HERO_WASH_BG_CLASS } from './softHeroWash';

export function SiteFooter() {
	return (
		<footer
			className={`
				relative
				-mt-6
				rounded-none
				${HERO_WASH_BG_CLASS}
				px-gutter
				py-6
				text-center
				text-sm
				text-slate-200
				before:pointer-events-none
				before:absolute
				before:inset-x-0
				before:-top-px
				before:h-0.5
				before:bg-asgreen-dark
				before:content-['']
				sm:mt-0
				sm:rounded-2xl
				sm:before:hidden
			`}
		>
			© 2026 Austen Strine
		</footer>
	);
}
