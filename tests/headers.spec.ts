import { expect, test } from '@playwright/test';
import { readFileSync } from 'fs';

// Cloudflare Pages applies `_headers`; `vite preview` does not, so this checks the file itself.
test('sends security headers on every page, including frame blocking', () => {
	const headers = readFileSync('_headers', 'utf8');
	const global = headers.split(/\n(?=\/)/)[0];
	expect(global.startsWith('/*\n')).toBe(true);
	for (const header of [
		'X-Content-Type-Options: nosniff',
		'Referrer-Policy: strict-origin-when-cross-origin',
		'X-Frame-Options: DENY',
		"Content-Security-Policy: frame-ancestors 'none'"
	]) {
		expect(global).toContain(header);
	}
});
