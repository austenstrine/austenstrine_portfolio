import { cdnBaseForRequest, cdnUrl } from './cdn';

describe('cdnBaseForRequest', () => {
	const configured = 'https://cdn.local.austenstrine.dev';

	it('uses the page origin on local HTTPS IP hosts', () => {
		expect(cdnBaseForRequest('127.0.0.1', 'https', configured)).toBe('https://127.0.0.1');
		expect(cdnBaseForRequest('192.168.0.209', 'https', configured)).toBe('https://192.168.0.209');
	});

	it('keeps the configured CDN host on local DNS names', () => {
		expect(cdnBaseForRequest('local.austenstrine.dev', 'https', configured))
			.toBe(configured);
	});

	it('leaves production hosts on the configured public CDN', () => {
		expect(cdnBaseForRequest('www.austenstrine.dev', 'https', 'https://cdn.austenstrine.dev'))
			.toBe('https://cdn.austenstrine.dev');
	});
});

describe('cdnUrl', () => {
	it('builds transform URLs on the given base', () => {
		expect(cdnUrl('/pp1_sq_sm.jpg', { w: 416, h: 416, fit: 'cover', fm: 'webp' }, 'https://127.0.0.1'))
			.toBe('https://127.0.0.1/pp1_sq_sm.jpg?w=416&h=416&fit=cover&fm=webp');
	});
});
