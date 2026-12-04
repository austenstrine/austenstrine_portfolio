/**
 * Soft hero wash for nested homepage cards on white shells.
 * Same asgreen-dark→asgreen front-loaded curve as HeroSection (tip a1f8504),
 * each stop mixed ~8% into white so the wash reads without light-grey-on-white.
 */
export const SOFT_HERO_WASH_BG_CLASS = `
	bg-[linear-gradient(to_bottom,color-mix(in_srgb,theme(colors.asgreen-dark)_8%,white)_0%,color-mix(in_srgb,color-mix(in_srgb,theme(colors.asgreen-dark)_32%,theme(colors.asgreen))_8%,white)_18%,color-mix(in_srgb,color-mix(in_srgb,theme(colors.asgreen-dark)_12%,theme(colors.asgreen))_8%,white)_42%,color-mix(in_srgb,color-mix(in_srgb,theme(colors.asgreen-dark)_4%,theme(colors.asgreen))_8%,white)_72%,color-mix(in_srgb,theme(colors.asgreen)_8%,white)_100%)]
`;
