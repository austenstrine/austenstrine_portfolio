/**
 * Full hero asgreen curve for solid chrome sections (contact, footer).
 * Field = asgreen-dark; wash = asgreen to_right. Never top/stack origin
 * (unlike HeroSection stack variants). White text on green.
 */
export const HERO_WASH_BG_CLASS = `
	bg-asgreen-dark
	bg-[linear-gradient(to_right,theme(colors.asgreen-dark)_0%,color-mix(in_srgb,theme(colors.asgreen-dark)_32%,theme(colors.asgreen))_18%,color-mix(in_srgb,theme(colors.asgreen-dark)_12%,theme(colors.asgreen))_42%,color-mix(in_srgb,theme(colors.asgreen-dark)_4%,theme(colors.asgreen))_72%,theme(colors.asgreen)_100%)]
`;

/**
 * Soft asgreen fill for nested homepage cards on white shells.
 * Flat asgreen only — no dark→asgreen curve / no gradient.
 * Use a Tailwind opacity-scale key (/5,/10,/15,/20…): /8 is not in the
 * scale, so bg-asgreen/8 never emits CSS and cards read white.
 */
export const SOFT_HERO_WASH_BG_CLASS = 'bg-asgreen/5';
