import { expect, test } from '@playwright/test';
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { runA11yScan } from './utils';
import { getAllPosts } from './utils/posts';
import { localeHref, localizePath, servedPath } from '../src/lib/i18n';

const posts = getAllPosts();
const ptDir = join(process.cwd(), 'src', 'lib', 'posts', 'pt');

const pairs: Array<[en: string, pt: string]> = [
	['/', '/pt/'],
	['/writing', '/pt/escrita'],
	['/about', '/pt/sobre'],
	['/rss', '/pt/rss'],
	['/writing/timemore-dot-ble', '/pt/escrita/timemore-dot-ble']
];

test.describe('Portuguese version', () => {
	test('maps every page between English and Portuguese paths', () => {
		for (const [en, pt] of pairs) {
			expect(localizePath(en, 'pt')).toBe(pt);
			expect(localizePath(pt, 'en')).toBe(en);
		}
		expect(localizePath('/does-not-exist', 'pt')).toBeNull();
	});

	test('builds links at the URL each page is served at', () => {
		expect(servedPath('/')).toBe('/');
		expect(servedPath('/about/')).toBe('/about');
		expect(servedPath('/writing')).toBe('/writing/');
		expect(servedPath('/writing?tag=ble')).toBe('/writing/?tag=ble');
		expect(servedPath('/writing/rss.xml')).toBe('/writing/rss.xml');
		expect(servedPath('/writing/api/posts')).toBe('/writing/api/posts');
		expect(localeHref('pt', '/')).toBe('/pt/');
		expect(localeHref('pt', '/about')).toBe('/pt/sobre/');
		expect(localeHref('pt', '/writing/timemore-dot-ble')).toBe('/pt/escrita/timemore-dot-ble/');
		expect(localeHref('pt', '/writing/rss.xml')).toBe('/pt/escrita/rss.xml');
	});

	test('has a Portuguese translation of every post with the same date and tags', () => {
		const translated = readdirSync(ptDir).filter((file) => file.endsWith('.svx'));
		expect(translated.sort()).toEqual(posts.map((post) => `${post.slug}.svx`).sort());
		for (const post of posts) {
			const text = readFileSync(join(ptDir, `${post.slug}.svx`), 'utf8');
			expect(text).toContain(`slug: "${post.slug}"`);
			expect(text).toContain(`date: "${post.date}"`);
			expect(text).toContain(`tags: [${post.tags.join(', ')}]`);
			// Code blocks are kept as they are in the original post.
			const fences = (source: string) => (source.match(/^```/gm) ?? []).length;
			const original = readFileSync(
				join(process.cwd(), 'src', 'lib', 'posts', `${post.slug}.svx`),
				'utf8'
			);
			expect(fences(text), post.slug).toBe(fences(original));
		}
	});

	test('renders the Portuguese home, writing, about and feed pages', async ({ page }) => {
		for (const [path, heading] of [
			['/pt/', 'Mateus Brandt.'],
			['/pt/escrita', 'Escrita'],
			['/pt/sobre', 'Sobre.'],
			['/pt/rss', 'Feed']
		]) {
			await page.goto(path);
			await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
			await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
			await expect(page.locator('.main-nav a[href="/pt/escrita/"]')).toHaveText('ESCRITA');
		}
	});

	test('serves every post in Portuguese with its own canonical and alternates', async ({
		request
	}) => {
		for (const post of posts) {
			const response = await request.get(`/pt/escrita/${post.slug}`);
			expect(response.status(), post.slug).toBe(200);
			const html = await response.text();
			expect(html).toContain('<html lang="pt-BR"');
			expect(html).toContain(
				`<link rel="canonical" href="https://mateux.dev/pt/escrita/${post.slug}/"`
			);
			expect(html).toContain(`hreflang="en" href="https://mateux.dev/writing/${post.slug}/"`);
			expect(html).toContain(`hreflang="pt-BR" href="https://mateux.dev/pt/escrita/${post.slug}/"`);
		}
	});

	test('links the English page to its Portuguese twin', async ({ page }) => {
		await page.goto('/writing/timemore-dot-ble');
		await expect(page.locator('html')).toHaveAttribute('lang', 'en');
		const switcher = page.getByRole('link', { name: 'Ler em português' });
		await expect(switcher).toHaveAttribute('href', /^\/pt\/escrita\/timemore-dot-ble\/?$/);
		await switcher.click();
		await expect(page).toHaveURL(/\/pt\/escrita\/timemore-dot-ble\/?$/);
		await expect(page.getByRole('heading', { level: 1 })).toContainText('balança de café');
	});

	test('serves a Portuguese Atom feed', async ({ request }) => {
		const response = await request.get('/pt/escrita/rss.xml');
		await expect(response).toBeOK();
		const body = await response.text();
		expect(body).toContain('<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="pt-BR">');
		for (const post of posts) {
			expect(body).toContain(`https://mateux.dev/pt/escrita/${post.slug}`);
		}
	});

	test('lists the Portuguese pages in the sitemap', async ({ request }) => {
		const body = await (await request.get('/sitemap.xml')).text();
		for (const path of ['/pt/', '/pt/escrita/', '/pt/sobre/', '/pt/rss/']) {
			expect(body).toContain(`https://mateux.dev${path}</loc>`);
		}
		for (const post of posts) {
			expect(body).toContain(`https://mateux.dev/pt/escrita/${post.slug}/</loc>`);
		}
	});

	test('passes accessibility scans in Portuguese', async ({ page }) => {
		for (const path of ['/pt/', '/pt/escrita', '/pt/sobre', '/pt/escrita/timemore-dot-ble']) {
			await page.goto(path);
			await runA11yScan(page);
		}
	});
});

test.describe('Language detection', () => {
	test.describe('on a Portuguese device', () => {
		test.use({ locale: 'pt-BR' });

		test('sends a first visit to the Portuguese page', async ({ page }) => {
			await page.goto('/writing/timemore-dot-ble');
			await expect(page).toHaveURL(/\/pt\/escrita\/timemore-dot-ble\/?$/);
		});

		test('keeps English once the reader picks it', async ({ page }) => {
			await page.goto('/pt/sobre');
			await page.getByRole('link', { name: 'Read in English' }).click();
			await expect(page).toHaveURL(/\/about\/?$/);
			await page.goto('/writing');
			await expect(page).toHaveURL(/\/writing\/?$/);
		});

		test('leaves unknown pages alone', async ({ page }) => {
			const response = await page.goto('/does-not-exist');
			expect(response?.status()).toBe(404);
			await expect(page).toHaveURL(/\/does-not-exist$/);
		});
	});

	test.describe('on an English device', () => {
		test.use({ locale: 'en-US' });

		test('stays on English pages and respects shared Portuguese links', async ({ page }) => {
			await page.goto('/about');
			await expect(page).toHaveURL(/\/about\/?$/);
			await page.goto('/pt/sobre');
			await expect(page).toHaveURL(/\/pt\/sobre\/?$/);
		});
	});
});
