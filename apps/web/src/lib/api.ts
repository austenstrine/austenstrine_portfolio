import { apiTimeoutSignal } from './timed-fetch';

export type Project = {
	id: string;
	title: string;
	slug: string;
	summary: string;
	tags: string[];
	featured: boolean;
};

function trimSlash(url: string) {
	return url.replace(/\/$/, '');
}

function publicApiBaseUrl() {
	return trimSlash(process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api');
}

function isLocalHostname(hostname: string) {
	return hostname === 'localhost'
		|| hostname === '127.0.0.1'
		|| hostname === '[::1]'
		|| hostname.startsWith('local.');
}

function apiPathFromBase(base: string) {
	try {
		const url = new URL(base);
		return trimSlash(url.pathname) || '/api';
	}
	catch {
		return '/api';
	}
}

function internalApiBaseUrl() {
	if(process.env.API_INTERNAL_BASE_URL) {
		return trimSlash(process.env.API_INTERNAL_BASE_URL);
	}
	const publicUrl = publicApiBaseUrl();
	try {
		const url = new URL(publicUrl);
		if(url.protocol === 'https:' && isLocalHostname(url.hostname)) {
			const path = trimSlash(url.pathname) || '/api';
			return `http://127.0.0.1:4000${path}`;
		}
	}
	catch {
		return publicUrl;
	}
	return publicUrl;
}

/**
 * Browser fetch base. Local HTTPS pages call `/api` on the page origin so
 * `https://127.0.0.1` does not cross-origin to `https://local.austenstrine.dev`.
 * Plain HTTP local pages still use loopback HTTP. Chromium cannot call the
 * local HTTPS API from an HTTP page (net::ERR_FAILED). Production hosts keep
 * NEXT_PUBLIC_API_BASE_URL (live web and API already share an origin via the
 * proxy). OAuth / absolute links still use PUBLIC_API_BASE_URL.
 */
export function browserFetchApiBaseUrl(
	location: Pick<Location, 'protocol' | 'hostname' | 'origin'> | null = typeof window === 'undefined'
		? null
		: window.location,
	configured = publicApiBaseUrl(),
) {
	if(!location) {
		return configured;
	}
	const { protocol, hostname, origin } = location;
	if(!isLocalHostname(hostname)) {
		return configured;
	}
	if(protocol === 'https:') {
		return `${origin}${apiPathFromBase(configured)}`;
	}
	if(protocol !== 'http:') {
		return configured;
	}
	try {
		const url = new URL(configured);
		if(url.protocol === 'https:' && isLocalHostname(url.hostname)) {
			return `http://127.0.0.1:4000${apiPathFromBase(configured)}`;
		}
	}
	catch {
		return configured;
	}
	return configured;
}

/** Browser-facing API origin (OAuth redirects, download links, webhook docs). */
export const PUBLIC_API_BASE_URL = publicApiBaseUrl();

/**
 * Fetch origin. Next SSR cannot verify the local nginx TLS cert, so the server
 * talks to the API over HTTP on loopback. The browser uses the page origin on
 * local HTTPS, loopback HTTP on HTTP localhost, and the public URL otherwise.
 */
export const API_BASE_URL = typeof window === 'undefined'
	? internalApiBaseUrl()
	: browserFetchApiBaseUrl();

export async function getProjects(): Promise<Project[]> {
	try {
		const response = await fetch(`${API_BASE_URL}/projects`, {
			cache: 'no-store',
			signal: apiTimeoutSignal(),
		});
		if(!response.ok) {
			return [];
		}
		return (await response.json()) as Project[];
	}
	catch {
		return [];
	}
}
