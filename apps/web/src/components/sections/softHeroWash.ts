/**
 * Full solid asgreen-dark chrome for contact + footer.
 * Flat asgreen-dark only — no gradient / no curve wash.
 * Never top/stack origin (unlike HeroSection stack variants). White text on green.
 */
export const HERO_WASH_BG_CLASS = 'bg-asgreen-dark';

/**
 * Soft asgreen fill for nested homepage cards on white shells.
 * Flat asgreen only — no dark→asgreen curve / no gradient.
 * Use a Tailwind opacity-scale key (/5,/10,/15,/20…): /8 is not in the
 * scale, so bg-asgreen/8 never emits CSS and cards read white.
 */
export const SOFT_HERO_WASH_BG_CLASS = 'bg-asgreen/5';
