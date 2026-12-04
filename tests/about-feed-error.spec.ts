import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { runA11yScan } from './utils';
import { getAllPosts } from './utils/posts';

const posts = getAllPosts();
const newestFirst = [...posts].sort((a, b) => b.date.localeCompare(a.date));

async function expectCanvasPainted(page: import('@playwright/test').Page) {
	const canvas = page.locator('canvas').first();
	await expect
		.poll(() =>
			canvas.evaluate((node) => {
				const element = node as HTMLCanvasElement;
				const context = element.getContext('2d');
				if (!context) return 0;
				const pixels = context.getImageData(0, 0, element.width, element.height).data;
				let painted = 0;
				for (let index = 3; index < pixels.length; index += 4) if (pixels[index]) painted++;
				return painted;
			})
		)
		.toBeGreaterThan(0);
}

test.describe('Feed page', () => {
	test('shows the feed address, build-time count, newest posts and valid Atom endpoint', async ({
		page,
		request
	}) => {
		await page.goto('/rss');
		await expect(page).toHaveTitle('Feed · Mateus Brandt');
		await expect(page.getByRole('heading', { name: /Feed/ })).toBeVisible();
		await expect(page.locator('.url-box code')).toHaveText('https://mateux.dev/blog/rss.xml');
		await expect(page.locator('.note')).toHaveText(`Updated ${newestFirst[0].date}`);
		const items = page.locator('.feed-list > li');
		await expect(items).toHaveCount(4);
		for (const [index, post] of newestFirst.slice(0, 4).entries()) {
			await expect(items.nth(index).getByRole('link')).toHaveAttribute(
				'href',
				`/blog/${post.slug}/`
			);
			await expect(items.nth(index)).toContainText(post.title);
			await expect(items.nth(index)).toContainText(post.description);
		}
		await expect(page.getByRole('link', { name: /ALL POSTS/ })).toHaveAttribute('href', '/blog/');
		const atom = await request.get('/blog/rss.xml');
		expect(atom.status()).toBe(200);
		expect(atom.headers()['content-type']).toMatch(/(?:application\/atom\+xml|text\/xml)/);
		expect(await atom.text()).toContain('<feed');
	});

	test('copies the address and announces the temporary copied state', async ({ page, context }) => {
		await context.grantPermissions(['clipboard-read', 'clipboard-write']);
		await page.goto('/rss');
		const button = page.getByRole('button', { name: 'Copy' });
		await button.click();
		await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
		expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
			'https://mateux.dev/blog/rss.xml'
		);
		await expect(page.locator('[aria-live="polite"]')).toContainText('Copied');
		await expect(page.getByRole('button', { name: 'Copy' })).toBeVisible({ timeout: 3000 });
	});

	test('preloads the bold sans font its post titles use, in both languages', async ({
		request
	}) => {
		// Without it, titles render in the fallback and rewrap when Plex Bold arrives (CLS on mobile).
		for (const path of ['/rss', '/pt/rss/']) {
			const html = await (await request.get(path)).text();
			expect(html, path).toMatch(
				/<link[^>]+rel="preload"[^>]+href="\/fonts\/plex-sans-700\.woff2"/
			);
		}
	});

	test('marks RSS current and passes axe in light and dark themes', async ({ page, isMobile }) => {
		await page.goto('/rss');
		if (isMobile) {
			await page.getByRole('button', { name: 'Menu' }).click();
			await expect(
				page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'RSS' })
			).toHaveAttribute('aria-current', 'page');
		} else {
			await expect(
				page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'RSS' })
			).toHaveAttribute('aria-current', 'page');
		}
		for (const theme of ['light', 'dark']) {
			await page.evaluate((value) => (document.documentElement.dataset.theme = value), theme);
			await runA11yScan(page);
		}
	});
});

test.describe('404 page', () => {
	test('returns status 404 with the requested path, navigation and tumbling rocket', async ({
		page
	}) => {
		const response = await page.goto('/does-not-exist');
		expect(response?.status()).toBe(404);
		await expect(page).toHaveTitle('Not found · Mateus Brandt');
		await expect(page.getByRole('heading', { name: '404' })).toBeVisible();
		await expect(page.getByText('/does-not-exist')).toBeVisible();
		await expect(page.locator('.buttons').getByRole('link', { name: 'HOME' })).toHaveAttribute(
			'href',
			'/'
		);
		await expect(page.locator('.buttons').getByRole('link', { name: 'BLOG' })).toHaveAttribute(
			'href',
			'/blog/'
		);
		await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
		await expect(page.getByRole('contentinfo')).toHaveCount(0);
		await expectCanvasPainted(page);
	});

	test('puts the rocket before text on phones and passes axe in both themes', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/does-not-exist');
		const order = await page.evaluate(() => ({
			rocket: document.querySelector('.rocket-box')!.getBoundingClientRect().top,
			text: document.querySelector('.error-copy')!.getBoundingClientRect().top
		}));
		expect(order.rocket).toBeLessThan(order.text);
		for (const theme of ['light', 'dark']) {
			await page.evaluate((value) => (document.documentElement.dataset.theme = value), theme);
			await runA11yScan(page);
		}
	});
});

test('Cloudflare Pages redirect is present in the built output', () => {
	const redirects = readFileSync('.svelte-kit/cloudflare/_redirects', 'utf8');
	expect(redirects).toContain('/typetest / 301');
	expect(redirects).toContain('/typetest/ / 301');
});

test('old /blog/posts, /writing and /pt/escrita URLs redirect permanently to /blog', () => {
	const redirects = readFileSync('.svelte-kit/cloudflare/_redirects', 'utf8');
	for (const rule of [
		'/blog/posts/* /blog/:splat 301',
		'/writing /blog/ 301',
		'/writing/ /blog/ 301',
		'/writing/* /blog/:splat 301',
		'/pt/escrita /pt/blog/ 301',
		'/pt/escrita/ /pt/blog/ 301',
		'/pt/escrita/* /pt/blog/:splat 301'
	]) {
		expect(redirects).toContain(rule);
	}
	// The section itself is served now, so nothing may redirect it.
	for (const served of ['/blog', '/blog/', '/blog/rss.xml', '/pt/blog/', '/pt/blog/rss.xml']) {
		expect(redirectFor(redirects, served), served).toBeUndefined();
	}
	// Excluded from the worker, so Cloudflare applies the redirects before SvelteKit.
	const routes = JSON.parse(readFileSync('.svelte-kit/cloudflare/_routes.json', 'utf8'));
	expect(routes.exclude).toEqual(
		expect.arrayContaining([
			'/typetest',
			'/blog/posts/*',
			'/writing',
			'/writing/*',
			'/pt/escrita/*'
		])
	);
});

test('preview images take one worker exclude rule, not one each', () => {
	const routes = JSON.parse(readFileSync('.svelte-kit/cloudflare/_routes.json', 'utf8'));
	expect(routes.exclude).toContain('/og/*');
	expect(routes.exclude.filter((rule: string) => rule.startsWith('/og/'))).toEqual(['/og/*']);
	expect(routes.include.length + routes.exclude.length).toBeLessThanOrEqual(100);
	// With the images collapsed, the rules saved go to post pages, which skip the worker.
	const pages = getAllPosts().flatMap(({ slug }) => [`/blog/${slug}/`, `/pt/blog/${slug}/`]);
	expect(pages.filter((path) => routes.exclude.includes(path)).length).toBeGreaterThanOrEqual(
		getAllPosts().length
	);
});

// Resolves a path through _redirects the way Cloudflare does: the first matching rule wins,
// `*` captures :splat and `:name` captures one path segment.
function redirectFor(rules: string, path: string) {
	for (const line of rules.split('\n')) {
		const [from, to, status] = line.trim().split(/\s+/);
		if (!from || from.startsWith('#') || !to) continue;
		const pattern = from
			.replace(/[.+?^${}()|[\]\\]/g, '\\$&')
			.replace(/\*/g, '(?<splat>.*)')
			.replace(/:(\w+)/g, '(?<$1>[^/]+)');
		const match = path.match(new RegExp(`^${pattern}$`));
		if (!match) continue;
		const target = to.replace(/:(\w+)/g, (_, name: string) => match.groups?.[name] ?? '');
		return { target, status: Number(status ?? 302) };
	}
	return undefined;
}

// Posts published under /blog/posts, before the site moved to /writing on 2026-12-01.
const blogEraPosts = getAllPosts().filter((post) => post.date < '2026-12-01');

test('old post URLs reach the served post in a single redirect', async ({ request }) => {
	const redirects = readFileSync('.svelte-kit/cloudflare/_redirects', 'utf8');
	expect(blogEraPosts.length).toBeGreaterThan(10);
	for (const { slug } of blogEraPosts) {
		for (const old of [`/blog/posts/${slug}`, `/blog/posts/${slug}/`]) {
			expect(redirectFor(redirects, old), old).toEqual({
				target: `/blog/${slug}/`,
				status: 301
			});
		}
		const response = await request.get(`/blog/${slug}/`, { maxRedirects: 0 });
		expect(response.status(), `/blog/${slug}/ is served as is`).toBe(200);
	}
});

test('/writing and /pt/escrita post URLs reach the served post in a single redirect', () => {
	const redirects = readFileSync('.svelte-kit/cloudflare/_redirects', 'utf8');
	for (const { slug } of getAllPosts()) {
		expect(redirectFor(redirects, `/writing/${slug}/`)).toEqual({
			target: `/blog/${slug}/`,
			status: 301
		});
		expect(redirectFor(redirects, `/pt/escrita/${slug}/`)).toEqual({
			target: `/pt/blog/${slug}/`,
			status: 301
		});
	}
	expect(redirectFor(redirects, '/writing/rss.xml')?.target).toBe('/blog/rss.xml');
	expect(redirectFor(redirects, '/pt/escrita/rss.xml')?.target).toBe('/pt/blog/rss.xml');
});
