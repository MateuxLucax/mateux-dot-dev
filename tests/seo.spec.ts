import { expect, test, type Page } from '@playwright/test';
import { getAllPosts } from './utils/posts';

// Link previews (WhatsApp, Slack, LinkedIn, X) and search results read these tags.

const site = 'https://mateux.dev';
const posts = getAllPosts();
const slug = posts[0].slug;

const pages = [
	{ path: '/', locale: 'en' },
	{ path: '/about', locale: 'en' },
	{ path: '/rss', locale: 'en' },
	{ path: '/writing/', locale: 'en' },
	{ path: `/writing/${slug}/`, locale: 'en', slug },
	{ path: '/pt/', locale: 'pt' },
	{ path: '/pt/sobre/', locale: 'pt' },
	{ path: '/pt/rss/', locale: 'pt' },
	{ path: '/pt/escrita/', locale: 'pt' },
	{ path: `/pt/escrita/${slug}/`, locale: 'pt', slug }
] as const;

const ogLocale = { en: 'en_US', pt: 'pt_BR' } as const;

const meta = (page: Page, key: string) =>
	page.evaluate(
		(name) =>
			document
				.querySelector(`meta[property="${name}"], meta[name="${name}"]`)
				?.getAttribute('content') ?? null,
		key
	);

const jsonLd = async (page: Page) =>
	(
		await page
			.locator('script[type="application/ld+json"]')
			.evaluateAll((scripts) => scripts.map((script) => JSON.parse(script.textContent ?? '{}')))
	).flatMap((data) => data['@graph'] ?? [data]);

/** Width and height from a PNG's IHDR chunk. */
function pngSize(bytes: Buffer) {
	expect(bytes.subarray(1, 4).toString('ascii')).toBe('PNG');
	return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

test.describe('SEO and link previews', () => {
	test.skip(({ isMobile }) => isMobile, 'Metadata does not depend on the device');

	for (const { path, locale, ...rest } of pages) {
		const postSlug = 'slug' in rest ? rest.slug : undefined;

		test(`${path} has a large preview image and Open Graph basics`, async ({ page, request }) => {
			await page.goto(path);
			expect(await meta(page, 'og:site_name')).toBe('mateux.dev');
			expect(await meta(page, 'og:locale')).toBe(ogLocale[locale]);
			expect(await meta(page, 'og:locale:alternate')).toBe(ogLocale[locale === 'en' ? 'pt' : 'en']);
			expect(await meta(page, 'twitter:card')).toBe('summary_large_image');

			const image = await meta(page, 'og:image');
			const expected = `${site}/og/${locale}/${postSlug ?? 'site'}.png`;
			expect(image).toBe(expected);
			expect(await meta(page, 'og:image:width')).toBe('1200');
			expect(await meta(page, 'og:image:height')).toBe('630');
			expect(await meta(page, 'og:image:type')).toBe('image/png');
			expect((await meta(page, 'og:image:alt'))?.length).toBeGreaterThan(5);
			expect(await meta(page, 'twitter:image')).toBe(image);

			const response = await request.get(new URL(expected).pathname, { maxRedirects: 0 });
			expect(response.status()).toBe(200);
			expect(response.headers()['content-type']).toContain('image/png');
			const bytes = await response.body();
			expect(pngSize(bytes)).toEqual({ width: 1200, height: 630 });
			// WhatsApp drops previews whose image is too heavy.
			expect(bytes.length).toBeLessThan(300_000);
		});
	}

	test('every post in both languages gets its own preview image', async ({ request }) => {
		for (const post of posts) {
			for (const locale of ['en', 'pt']) {
				const response = await request.get(`/og/${locale}/${post.slug}.png`);
				expect(response.status(), `${locale}/${post.slug}`).toBe(200);
				expect(pngSize(await response.body())).toEqual({ width: 1200, height: 630 });
			}
		}
	});

	test('post pages describe the article for previews and rich results', async ({ page }) => {
		const post = posts[0];
		for (const [path, locale] of [
			[`/writing/${post.slug}/`, 'en'],
			[`/pt/escrita/${post.slug}/`, 'pt']
		] as const) {
			await page.goto(path);
			expect(await meta(page, 'og:type')).toBe('article');
			expect(await meta(page, 'article:published_time')).toBe(post.date);
			const tags = await page
				.locator('meta[property="article:tag"]')
				.evaluateAll((items) => items.map((item) => item.getAttribute('content')));
			expect(tags).toEqual(post.tags);

			const graph = await jsonLd(page);
			const article = graph.find((item) => item['@type'] === 'BlogPosting');
			expect(article.image).toBe(`${site}/og/${locale}/${post.slug}.png`);
			expect(article.mainEntityOfPage).toBe(`${site}${path}`);
			expect(article.author.url).toBe(`${site}${locale === 'en' ? '/about' : '/pt/sobre/'}`);
			expect(article.keywords).toEqual(post.tags);
			const crumbs = graph.find((item) => item['@type'] === 'BreadcrumbList');
			expect(crumbs.itemListElement.map((item: { item: string }) => item.item)).toEqual([
				`${site}${locale === 'en' ? '/' : '/pt/'}`,
				`${site}${locale === 'en' ? '/writing/' : '/pt/escrita/'}`,
				`${site}${path}`
			]);
		}
	});

	test('the home page names the site and its author', async ({ page }) => {
		for (const path of ['/', '/pt/']) {
			await page.goto(path);
			const graph = await jsonLd(page);
			const website = graph.find((item) => item['@type'] === 'WebSite');
			expect(website).toMatchObject({ name: 'mateux.dev', url: `${site}${path}` });
			const person = graph.find((item) => item['@type'] === 'Person');
			expect(person.name).toBe('Mateus Brandt');
			expect(person.sameAs).toEqual(
				expect.arrayContaining([
					'https://github.com/mateuxlucax',
					'https://www.linkedin.com/in/mateusbrandt'
				])
			);
			// Short descriptions get replaced by page text in search results.
			const description = (await meta(page, 'description')) ?? '';
			expect(description.length, path).toBeGreaterThanOrEqual(110);
			expect(description.length, path).toBeLessThanOrEqual(160);
		}
	});

	test('site chrome is kept out of search snippets', async ({ page }) => {
		for (const { path } of pages) {
			await page.goto(path);
			// Google honours data-nosnippet only on div, span and section elements.
			const unsnipped = await page.evaluate(() =>
				['.skip-link', 'header.bar', '.zone-top', '.zone-left'].map((selector) => {
					const element = document.querySelector(selector);
					return Boolean(
						element?.closest('div[data-nosnippet], span[data-nosnippet], section[data-nosnippet]')
					);
				})
			);
			expect(unsnipped, path).toEqual([true, true, true, true]);
			await expect(page.locator('main [data-nosnippet]')).toHaveCount(0);
		}
	});
});
