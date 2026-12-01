import { expect, test } from '@playwright/test';

async function paintedCanvas(canvas: import('@playwright/test').Locator) {
	return canvas.evaluate((node) => {
		const element = node as HTMLCanvasElement;
		const pixels = element.getContext('2d')!.getImageData(0, 0, element.width, element.height).data;
		return pixels.some((value, index) => index % 4 === 3 && value > 0) ? element.toDataURL() : '';
	});
}

for (const url of ['/', '/about', '/missing-page']) {
	test(`${url} draws the rocket without an animation control`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'no-preference' });
		await page.goto(url);
		await expect(page.locator('canvas').first()).toBeVisible();
		await expect(page.getByRole('button', { name: /(?:Pause|Play) animation/ })).toHaveCount(0);
	});

	test(`reduced motion keeps ${url} still`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.goto(url);
		const canvas = page.locator('canvas').first();
		await expect.poll(() => paintedCanvas(canvas)).not.toBe('');
		const frame = await paintedCanvas(canvas);
		await page.waitForTimeout(300);
		expect(await paintedCanvas(canvas)).toBe(frame);
	});
}
