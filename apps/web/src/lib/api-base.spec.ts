import { browserFetchApiBaseUrl } from './api';

describe('browserFetchApiBaseUrl', () => {
	const configured = 'https://local.austenstrine.dev/api';

	it('uses the page origin on local HTTPS hosts', () => {
		expect(browserFetchApiBaseUrl({
			protocol: 'https:',
			hostname: '127.0.0.1',
			origin: 'https://127.0.0.1',
		}, configured)).toBe('https://127.0.0.1/api');

		expect(browserFetchApiBaseUrl({
			protocol: 'https:',
			hostname: 'local.austenstrine.dev',
			origin: 'https://local.austenstrine.dev',
		}, configured)).toBe('https://local.austenstrine.dev/api');
	});

	it('keeps loopback HTTP for local HTTP pages', () => {
		expect(browserFetchApiBaseUrl({
			protocol: 'http:',
			hostname: 'localhost',
			origin: 'http://localhost:3000',
		}, configured)).toBe('http://127.0.0.1:4000/api');
	});

	it('leaves production hosts on the configured public base', () => {
		expect(browserFetchApiBaseUrl({
			protocol: 'https:',
			hostname: 'www.austenstrine.dev',
			origin: 'https://www.austenstrine.dev',
		}, 'https://www.austenstrine.dev/api')).toBe('https://www.austenstrine.dev/api');
	});
});
