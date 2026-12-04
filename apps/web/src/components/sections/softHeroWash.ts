/**
 * Full hero asgreen curve for solid chrome sections (contact, footer).
 * Field = asgreen-dark; lighter asgreen wash on the RIGHT only.
 * Never top/stack origin (unlike HeroSection stack variants). White text on green.
 * Curve is the inverse of HeroSection’s light-field wash (that one = dark-left + asgreen field).
 */
export const HERO_WASH_BG_CLASS = `
	bg-asgreen-dark
	bg-[linear-gradient(to_right,theme(colors.asgreen-dark)_0%,color-mix(in_srgb,theme(colors.asgreen)_4%,theme(colors.asgreen-dark))_28%,color-mix(in_srgb,theme(colors.asgreen)_12%,theme(colors.asgreen-dark))_58%,color-mix(in_srgb,theme(colors.asgreen)_32%,theme(colors.asgreen-dark))_82%,theme(colors.asgreen)_100%)]
`;

/**
 * Soft asgreen fill for nested homepage cards on white shells.
 * Flat asgreen only — no dark→asgreen curve / no gradient.
 * Use a Tailwind opacity-scale key (/5,/10,/15,/20…): /8 is not in the
 * scale, so bg-asgreen/8 never emits CSS and cards read white.
 */
export const SOFT_HERO_WASH_BG_CLASS = 'bg-asgreen/5';
