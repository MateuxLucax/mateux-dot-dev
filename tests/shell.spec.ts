import { test, expect, type Page } from '@playwright/test';
import { runA11yScan } from './utils';
import { getAllPosts } from './utils/posts';

const post = getAllPosts().find((p) => p.slug === 'building-a-simple-blog')!;

const theme = (page: Page) => page.locator('html').getAttribute('data-theme');

/** The bar shows its links inline on wide screens and behind a menu button on phones. */
async function openNav(page: Page, isMobile: boolean) {
	if (!isMobile) return page.getByRole('navigation', { name: 'Main' });
	await page.getByRole('button', { name: 'Menu' }).click();
	return page.getByRole('navigation', { name: 'Menu' });
}

test.describe('Site shell', () => {
	test('wraps every page in the drawing sheet without a title block', async ({ page }) => {
		for (const path of ['/', '/writing', '/about', '/rss', `/writing/${post.slug}`]) {
			await page.goto(path);
			const header = page.getByRole('banner');
			await expect(header.getByRole('link', { name: 'mateux.dev' })).toHaveAttribute('href', '/');
			await expect(page.getByRole('main')).toBeVisible();
			await expect(page.getByRole('contentinfo')).toHaveCount(0);
		}
	});

	test('matches the desktop sheet inset and right-aligns the navigation', async ({
		page,
		isMobile
	}) => {
		test.skip(isMobile, 'desktop shell geometry');
		await page.setViewportSize({ width: 1440, height: 1000 });
		await page.goto('/');

		const geometry = await page.evaluate(() => {
			const sheet = document.querySelector('.sheet')!.getBoundingClientRect();
			const nav = document.querySelector('.main-nav')!.getBoundingClientRect();
			const language = document.querySelector('.language-switch')!.getBoundingClientRect();
			const theme = document.querySelector('.theme-toggle')!.getBoundingClientRect();
			return {
				sheetX: sheet.x,
				sheetWidth: sheet.width,
				navLanguageGap: language.x - nav.right,
				languageThemeGap: theme.x - language.right,
				themeRightInset: sheet.right - theme.right
			};
		});

		expect(geometry.sheetX).toBeCloseTo(12, 0);
		expect(geometry.sheetWidth).toBeCloseTo(1416, 0);
		expect(geometry.navLanguageGap).toBeCloseTo(20, 0);
		expect(geometry.languageThemeGap).toBeCloseTo(20, 0);
		expect(geometry.themeRightInset).toBeGreaterThanOrEqual(16.5);
		expect(geometry.themeRightInset).toBeLessThanOrEqual(18.5);
	});

	test('keeps the mobile sheet inset and aligns actions after the brand', async ({
		page,
		isMobile
	}) => {
		test.skip(!isMobile, 'mobile shell geometry');
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/');

		const geometry = await page.evaluate(() => {
			const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
			const sheet = rect('.sheet');
			const brand = rect('.brand');
			const theme = rect('.theme-toggle');
			const menu = rect('.menu-button');
			const actions = rect('.bar-actions');
			return {
				sheetX: sheet.x,
				sheetWidth: sheet.width,
				themeAfterBrand: theme.x > brand.right,
				menuAfterTheme: menu.x > theme.right,
				actionsRightInset: sheet.right - actions.right
			};
		});

		expect(geometry.sheetX).toBeCloseTo(12, 0);
		expect(geometry.sheetWidth).toBeCloseTo(366, 0);
		expect(geometry.themeAfterBrand).toBe(true);
		expect(geometry.menuAfterTheme).toBe(true);
		expect(geometry.actionsRightInset).toBeGreaterThanOrEqual(16.5);
		expect(geometry.actionsRightInset).toBeLessThanOrEqual(18.5);
	});

	test('marks the current section in the navigation', async ({ page, isMobile }) => {
		const cases: [string, string][] = [
			['/', 'Home'],
			['/writing', 'Writing'],
			['/about', 'About'],
			['/rss', 'RSS'],
			[`/writing/${post.slug}`, 'Writing']
		];
		for (const [path, current] of cases) {
			await page.goto(path);
			const nav = await openNav(page, isMobile);
			await expect(nav.getByRole('link', { name: current })).toHaveAttribute(
				'aria-current',
				'page'
			);
			await expect(nav.locator('[aria-current]')).toHaveCount(1);
			await expect(nav.getByRole('link', { name: 'RSS' })).toHaveAttribute('href', '/rss');
		}
	});

	test('mobile menu opens, closes with Escape and returns focus', async ({ page, isMobile }) => {
		test.skip(!isMobile, 'menu button only exists on narrow screens');
		await page.goto('/');
		await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();

		const button = page.getByRole('button', { name: 'Menu' });
		await expect(button).toHaveAttribute('aria-expanded', 'false');
		await button.click();
		await expect(button).toHaveAttribute('aria-expanded', 'true');

		const panel = page.getByRole('navigation', { name: 'Menu' });
		await expect(panel).toBeVisible();
		await expect(panel.getByRole('link', { name: 'Home' })).toBeFocused();
		await page.keyboard.press('Shift+Tab');
		await expect(button).toBeFocused();
		await page.keyboard.press('Shift+Tab');
		await expect(panel.getByRole('link', { name: 'RSS' })).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(button).toBeFocused();

		await page.keyboard.press('Escape');
		await expect(panel).toBeHidden();
		await expect(button).toBeFocused();

		await button.click();
		await panel.getByRole('link', { name: 'Writing' }).click();
		await expect(page).toHaveURL(/\/writing\/?$/);
		await expect(panel).toBeHidden();
	});

	test('clicking non-interactive content keeps the scroll position', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto('/pt/escrita/timemore-dot-ble/');
		const scrollY = () => page.evaluate(() => Math.round(window.scrollY));
		const settle = () => page.evaluate(() => new Promise((r) => setTimeout(r, 300)));
		const clickWithoutMoving = async (selector: string, position?: { x: number; y: number }) => {
			const target = page.locator(selector).first();
			await target.evaluate((node) => node.scrollIntoView({ block: 'center' }));
			await settle();
			const before = await scrollY();
			expect(before, `${selector} is below the fold`).toBeGreaterThan(100);
			await target.click({ position });
			await settle();
			expect(Math.abs((await scrollY()) - before), `click on ${selector}`).toBeLessThanOrEqual(2);
		};
		await clickWithoutMoving('.pele-diagram');
		await clickWithoutMoving('.prose p:nth-of-type(6)');
		await clickWithoutMoving('nav.toc', { x: 4, y: 4 });
		// A contents link lands on its section, not at the top of the page.
		const link = page.locator('nav.toc a').nth(3);
		const target = (await link.getAttribute('href'))!;
		await link.click();
		await settle();
		const headingTop = await page
			.locator(target)
			.evaluate((node) => Math.round(node.getBoundingClientRect().top));
		expect(headingTop).toBeGreaterThanOrEqual(0);
		expect(headingTop).toBeLessThan(200);
		expect(await scrollY()).toBeGreaterThan(500);
	});

	test('reveals the start of a tall code block when focused', async ({ page }, testInfo) => {
		test.skip(testInfo.project.name !== 'chromium-desktop', 'Runs at a fixed phone viewport');
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/writing/automated-accessibility-flutter-linter');
		const block = page.locator('pre[tabindex="0"]:visible').first();
		await block.focus();
		await expect
			.poll(() =>
				block.evaluate((node) => {
					const bar = document.querySelector('.bar')!;
					return node.getBoundingClientRect().top >= bar.getBoundingClientRect().bottom;
				})
			)
			.toBe(true);
	});

	test('phone menu matches the reference rows, separators and panel', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/');
		await page.getByRole('button', { name: 'Menu' }).click();
		await page.mouse.move(0, 0);

		const styles = await page.evaluate(() => {
			const panel = document.querySelector<HTMLElement>('.mobile-menu')!;
			const items = Array.from(panel.querySelectorAll<HTMLElement>('.mobile-links > *'));
			const colorFor = (token: string) => {
				const probe = document.createElement('span');
				probe.style.color = `var(${token})`;
				document.body.append(probe);
				const value = getComputedStyle(probe).color;
				probe.remove();
				return value;
			};
			const active = items.find((item) => item.hasAttribute('aria-current'))!;
			const first = items[0];
			const firstRect = first.getBoundingClientRect();
			return {
				backgroundColor: getComputedStyle(panel).backgroundColor,
				paperColor: colorFor('--paper'),
				backgroundImage: getComputedStyle(panel).backgroundImage,
				labels: items.map((item) => item.textContent?.trim()),
				separatorWidths: items.map((item) => getComputedStyle(item).borderBottomWidth),
				separatorColors: items.map((item) => getComputedStyle(item).borderBottomColor),
				gridColor: colorFor('--grid'),
				activeTextColor: getComputedStyle(active).color,
				accentColor: colorFor('--acc'),
				rowHeights: items.map((item) => item.getBoundingClientRect().height),
				labelX: firstRect.x + Number.parseFloat(getComputedStyle(first).paddingLeft),
				labelFontSize: getComputedStyle(first).fontSize,
				arrowSize: getComputedStyle(first, '::after').fontSize,
				arrowWeight: getComputedStyle(first, '::after').fontWeight
			};
		});

		expect(styles.backgroundColor).toBe(styles.paperColor);
		expect(styles.backgroundImage).toBe('none');
		expect(styles.labels).toEqual(['Home', 'Writing', 'About', 'RSS']);
		expect(styles.separatorWidths.every((width) => width === '1px')).toBe(true);
		expect(styles.separatorColors.every((color) => color === styles.gridColor)).toBe(true);
		expect(styles.activeTextColor).toBe(styles.accentColor);
		expect(styles.rowHeights.every((height) => height === 65)).toBe(true);
		expect(styles.labelX).toBeCloseTo(29.5, 0);
		expect(styles.labelFontSize).toBe('28px');
		expect(styles.arrowSize).toBe('14px');
		expect(styles.arrowWeight).toBe('400');
	});

	test('mobile menu leaves the sheet bottom margin and prevents background scrolling', async ({
		page
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/');
		await page.getByRole('button', { name: 'Menu' }).click();
		const panel = page.getByRole('navigation', { name: 'Menu' });
		const geometry = await page.evaluate(() => {
			const menu = document.querySelector<HTMLElement>('#mobile-menu')!;
			const sheet = document.querySelector<HTMLElement>('.sheet')!;
			const point = document.elementFromPoint(195, 823);
			return {
				menuContainsPoint: Boolean(point?.closest('#mobile-menu')),
				menuBottom: menu.getBoundingClientRect().bottom,
				sheetBottom: sheet.getBoundingClientRect().bottom,
				sheetBorderBottomWidth: getComputedStyle(sheet).borderBottomWidth
			};
		});
		expect(geometry.menuContainsPoint).toBe(true);
		expect(geometry.menuBottom).toBeCloseTo(830.5, 1);
		expect(geometry.sheetBottom).toBeCloseTo(832, 1);
		expect(Number.parseFloat(geometry.sheetBorderBottomWidth)).toBeGreaterThan(0);
		await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
		await expect(panel).toBeVisible();
	});

	test('a11y scan passes with the menu open', async ({ page, isMobile }) => {
		test.skip(!isMobile, 'menu button only exists on narrow screens');
		await page.goto('/');
		await page.getByRole('button', { name: 'Menu' }).click();
		await runA11yScan(page);
	});
});

test.describe('Theme', () => {
	test('follows the system colour scheme on first visit', async ({ page }) => {
		await page.goto('/');
		const system = await page.evaluate(() =>
			matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
		);
		expect(await theme(page)).toBe(system);
	});

	test('follows system colour-scheme changes when no theme is stored', async ({ page }) => {
		await page.addInitScript(() => localStorage.removeItem('theme'));
		await page.emulateMedia({ colorScheme: 'light' });
		await page.goto('/');
		const toggle = page.getByRole('button', { name: 'Dark theme' });
		await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
		await expect(toggle).toHaveAttribute('aria-pressed', 'false');

		await page.emulateMedia({ colorScheme: 'dark' });
		await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
		await expect(toggle).toHaveAttribute('aria-pressed', 'true');
		await expect(page.locator('meta[name="theme-color"]')).toHaveCount(1);
		await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#1e1e2e');
	});

	test('toggle switches theme, persists across reloads and swaps code themes', async ({ page }) => {
		await page.goto(`/writing/${post.slug}`);
		const before = await theme(page);
		const after = before === 'dark' ? 'light' : 'dark';

		const toggle = page.getByRole('button', { name: 'Dark theme' });
		await expect(toggle).toHaveAttribute('aria-pressed', String(before === 'dark'));
		await toggle.click();
		expect(await theme(page)).toBe(after);
		await expect(toggle).toHaveAttribute('aria-pressed', String(after === 'dark'));

		await expect(page.locator(`.shiki-${after}`).first()).toBeVisible();
		await expect(page.locator(`.shiki-${before}`).first()).toBeHidden();

		await page.reload();
		expect(await theme(page)).toBe(after);
		await expect(page.locator(`.shiki-${after}`).first()).toBeVisible();
	});

	test('dark tokens apply when the dark theme is chosen', async ({ page }) => {
		await page.goto('/');
		await page.evaluate(() => localStorage.setItem('theme', 'dark'));
		await page.reload();
		const paper = await page.evaluate(() =>
			getComputedStyle(document.documentElement).getPropertyValue('--paper').trim().toLowerCase()
		);
		expect(paper).toBe('#1e1e2e');
		await runA11yScan(page);
	});
});

test.describe('Brand assets', () => {
	test('serves the SVG favicon and light and dark PNG fallbacks', async ({ page, request }) => {
		await page.goto('/');
		const icons = await page
			.locator('link[rel="icon"], link[rel="apple-touch-icon"]')
			.evaluateAll((links) =>
				links.map((link) => ({
					href: link.getAttribute('href')!,
					type: link.getAttribute('type'),
					media: link.getAttribute('media')
				}))
			);
		expect(icons.filter((icon) => icon.type === 'image/svg+xml')).toHaveLength(1);
		expect(icons.filter((icon) => icon.type === 'image/png').map((icon) => icon.media)).toEqual([
			'(prefers-color-scheme: light)',
			'(prefers-color-scheme: dark)'
		]);
		for (const { href } of icons) {
			const res = await request.get(href);
			expect(res.status(), href).toBe(200);
		}
		// The SVG switches its colour with the browser's scheme.
		const svg = await (await request.get('/favicon.svg')).text();
		expect(svg).toContain('prefers-color-scheme:dark');
	});

	test('loads self-hosted IBM Plex Sans and Mono', async ({ page }) => {
		const fontRequests: string[] = [];
		page.on('request', (r) => {
			if (r.resourceType() === 'font') fontRequests.push(new URL(r.url()).pathname);
		});
		await page.goto(`/writing/${post.slug}`);
		const loaded = await page.evaluate(async () => {
			await document.fonts.ready;
			return {
				sans: document.fonts.check('400 16px "IBM Plex Sans"'),
				mono: document.fonts.check('400 16px "IBM Plex Mono"'),
				body: getComputedStyle(document.body).fontFamily
			};
		});
		expect(loaded.sans).toBe(true);
		expect(loaded.mono).toBe(true);
		expect(loaded.body).toContain('IBM Plex');
		expect(fontRequests.length).toBeGreaterThan(0);
		for (const path of fontRequests) expect(path).toMatch(/^\/fonts\/plex-.+\.woff2$/);
	});
});
