import { AuthApiError, authedFetch } from './auth-api';

export type ExperienceAdminStatus = {
	dir: string;
	writable: boolean;
	reason: string | null;
};

export type HomepageTailorPayload = {
	headline: string;
	blurb: string;
	skillSet: string[];
	preExpandHighlightIds: string[];
};

export type ForTargetPayload = {
	slug: string;
	headline: string;
	blurb: string;
	skillSet: string[];
	preExpandHighlightIds?: string[];
};

export type SaveExperiencePayload = {
	roles: unknown[];
	skillTags: {
		categories: string[];
		tags: Array<{ id: string; label: string; category?: string }>;
	};
	homepage: HomepageTailorPayload;
	forTargets: {
		targets: ForTargetPayload[];
	};
};

async function parseJson(response: Response): Promise<unknown> {
	const contentType = response.headers.get('content-type') ?? '';
	if(!contentType.includes('application/json')) {
		return null;
	}
	return response.json().catch(() => null);
}

function errorMessageFromBody(body: unknown): string {
	const rawMessage = (body as { message?: string | string[] } | null)?.message;
	if(Array.isArray(rawMessage)) {
		return rawMessage.join(' ');
	}
	return rawMessage ?? 'Save failed.';
}

export async function fetchExperienceRolesJson(): Promise<unknown[]> {
	const response = await fetch('/api/experience-roles', {
		cache: 'no-store',
	});
	const body = await parseJson(response);
	if(!response.ok) {
		throw new AuthApiError(errorMessageFromBody(body), response.status);
	}
	if(!Array.isArray(body)) {
		throw new AuthApiError('roles.json is not an array.', 500);
	}
	return body;
}

export async function fetchExperienceAdminStatus(): Promise<ExperienceAdminStatus> {
	const response = await authedFetch('/experience-admin/status');
	const body = await parseJson(response);
	if(!response.ok) {
		throw new AuthApiError(errorMessageFromBody(body), response.status);
	}
	return body as ExperienceAdminStatus;
}

export async function saveExperienceJson(
	payload: SaveExperiencePayload,
): Promise<{ written: string[] }> {
	const response = await authedFetch('/experience-admin', {
		method: 'PUT',
		body: JSON.stringify(payload),
	});
	const body = await parseJson(response);
	if(!response.ok) {
		throw new AuthApiError(errorMessageFromBody(body), response.status);
	}
	return body as { written: string[] };
}
