function trimSlash(url: string) {
	return url.replace(/\/$/, '');
}

export const CDN_BASE_URL = trimSlash(process.env.NEXT_PUBLIC_CDN_URL ?? '');

export type CdnImageOptions = {
	w?: number;
	h?: number;
	fit?: 'contain' | 'cover' | 'inside';
	fm?: 'auto' | 'webp' | 'jpeg' | 'png';
	q?: number;
};

export function hostnameFromHostHeader(hostHeader: string) {
	const host = hostHeader.trim();
	if(host.startsWith('[')) {
		const end = host.indexOf(']');
		return end >= 0 ? host.slice(0, end + 1) : host;
	}
	return host.replace(/:\d+$/, '');
}

export function isIpHostname(hostname: string) {
	return hostname === '[::1]'
		|| hostname === '::1'
		|| /^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname);
}

/**
 * CDN origin for this page. Local HTTPS opened by IP must keep images on
 * that origin: Brave stores a certificate exception per host, so
 * `https://127.0.0.1` cannot load `https://cdn.local.austenstrine.dev`.
 * DNS local hosts and production keep NEXT_PUBLIC_CDN_URL.
 */
export function cdnBaseForRequest(
	hostHeader: string,
	proto: string,
	configured = CDN_BASE_URL,
) {
	const configuredBase = trimSlash(configured);
	const hostname = hostnameFromHostHeader(hostHeader);
	const protocol = proto.replace(/:$/, '');
	if(protocol === 'https' && isIpHostname(hostname) && configuredBase && hostHeader.trim()) {
		return `https://${hostHeader.trim()}`;
	}
	return configuredBase;
}

export function cdnUrl(path: string, options?: CdnImageOptions, base = CDN_BASE_URL) {
	const normalized = path.startsWith('/') ? path : `/${path}`;
	const cdnBase = trimSlash(base);
	if(!cdnBase) {
		return normalized;
	}

	const url = new URL(normalized, `${cdnBase}/`);
	if(options?.w) {
		url.searchParams.set('w', String(options.w));
	}
	if(options?.h) {
		url.searchParams.set('h', String(options.h));
	}
	if(options?.fit) {
		url.searchParams.set('fit', options.fit);
	}
	if(options?.fm) {
		url.searchParams.set('fm', options.fm);
	}
	if(options?.q) {
		url.searchParams.set('q', String(options.q));
	}
	return url.toString();
}
