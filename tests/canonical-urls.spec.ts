import { expect, test, type APIRequestContext } from '@playwright/test';
import { getAllPosts } from './utils/posts';

// Every URL the site advertises must be the URL it serves: a 200 with no redirect hop.
// Writing and Portuguese pages are served with a trailing slash; /about and /rss without one.

const site = 'https://mateux.dev';
const slug = getAllPosts()[0].slug;
const pages = [
	'/',
	'/about',
	'/rss',
	'/writing/',
	`/writing/${slug}/`,
	'/pt/',
	'/pt/sobre/',
	'/pt/rss/',
	'/pt/escrita/',
	`/pt/escrita/${slug}/`
];

const local = (url: string) => new URL(url, site).pathname;

async function expectServedAsIs(request: APIRequestContext, urls: Iterable<string>) {
	const redirected: string[] = [];
	for (const url of new Set(urls)) {
		const response = await request.get(local(url), { maxRedirects: 0 });
		if (response.status() !== 200) redirected.push(`${local(url)} → ${response.status()}`);
	}
	expect(redirected).toEqual([]);
}

test.describe('Canonical URLs', () => {
	test.skip(({ isMobile }) => isMobile, 'URL checks do not depend on the device');

	test('canonical, og:url, JSON-LD and hreflang match the served URL', async ({
		page,
		request
	}) => {
		const advertised: string[] = [];
		for (const path of pages) {
			const response = await page.goto(path);
			expect(response?.status(), path).toBe(200);
			expect(new URL(page.url()).pathname, `${path} is served as is`).toBe(path);
			const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
			expect(canonical, path).toBe(`${site}${path}`);
			const ogUrl = page.locator('meta[property="og:url"]');
			if (await ogUrl.count()) expect(await ogUrl.getAttribute('content'), path).toBe(canonical);
			const jsonLd = page.locator('script[type="application/ld+json"]');
			if (await jsonLd.count()) {
				const data = JSON.parse((await jsonLd.textContent()) ?? '{}');
				expect((data['@graph']?.[0] ?? data).url, path).toBe(canonical);
			}
			const alternates = await page
				.locator('link[rel="alternate"][hreflang]')
				.evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
			expect(alternates).toContain(canonical);
			advertised.push(...alternates);
			const image = await page.locator('meta[property="og:image"]').getAttribute('content');
			if (image) advertised.push(image);
		}
		await expectServedAsIs(request, advertised);
	});

	test('the sitemap lists only URLs that are served without a redirect', async ({ request }) => {
		const body = await (await request.get('/sitemap.xml')).text();
		const locs = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
		expect(locs.length).toBeGreaterThan(20);
		await expectServedAsIs(request, locs);
	});

	test('both feeds link to posts without a redirect', async ({ request }) => {
		for (const feed of ['/writing/rss.xml', '/pt/escrita/rss.xml']) {
			const body = await (await request.get(feed)).text();
			const links = [...body.matchAll(/<link href="([^"]+)"/g)].map((match) => match[1]);
			expect(links.length, feed).toBeGreaterThan(3);
			await expectServedAsIs(request, links);
		}
	});

	test('internal links point at served URLs', async ({ page, request }) => {
		const hrefs: string[] = [];
		for (const path of pages) {
			await page.goto(path);
			hrefs.push(
				...(await page
					.locator('a[href^="/"]')
					.evaluateAll((links) =>
						links.map((link) => (link.getAttribute('href') ?? '').replace(/[?#].*$/, ''))
					))
			);
		}
		await expectServedAsIs(request, hrefs);
	});
});
