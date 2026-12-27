import {
	professionalExperience,
	type ExperienceKind,
} from '../../../data/experience';

export function softwareRoleCount() {
	return professionalExperience.filter(
		(role) => role.kind === 'software',
	).length;
}

export function nonSoftwareRoleCount() {
	return professionalExperience.filter(
		(role) => role.kind === 'non-software',
	).length;
}

export function experienceRoleCount() {
	return professionalExperience.length;
}
export const PIN_MS = 360;
/** Match CatalogHeader / SellerPageActionPane scroll chrome. */
export const STICKY_SCROLL_DELTA = 8;
export const STICKY_SHOW_TOP = 16;
export const STICKY_MOBILE_MQ = '(max-width: 767px)';

export function snapCssPixel(value: number) {
	return Math.round(value);
}

export function splitRoleDates(dates: string | undefined) {
	if(!dates) {
		return {
			range: '',
			duration: null as string | null,
		};
	}

	const [range, duration] = dates.split(' · ');
	return {
		range,
		duration: duration ?? null,
	};
}

/** Kind chips are includes: empty selection → nothing in-scope. */
export function matchesKindInclude(
	selected: ExperienceKind[],
	kind: ExperienceKind,
) {
	return selected.includes(kind);
}
