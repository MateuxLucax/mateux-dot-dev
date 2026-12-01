import { locales, localeHref, siteUrl } from '#lib/i18n.ts';
import { getSvxPosts } from '#lib/server/posts.ts';

export const prerender = true;

export function GET() {
	const staticRoutes = ['/', '/writing', '/about', '/rss'];

	const pages = locales.flatMap((locale) => [
		...staticRoutes.map((route) => ({
			loc: `${siteUrl}${localeHref(locale, route)}`,
			changefreq: 'weekly',
			priority: route === '/' ? '1.0' : '0.8'
		})),
		...getSvxPosts(locale).map((post) => ({
			loc: `${siteUrl}${localeHref(locale, `/writing/${post.slug}`)}`,
			lastmod: new Date(post.date).toISOString().split('T')[0],
			changefreq: 'monthly',
			priority: '0.6'
		}))
	]);

	const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages
	.map(
		(page) => `
	<url>
		<loc>${escapeXml(page.loc)}</loc>${'lastmod' in page ? `\n\t\t<lastmod>${page.lastmod}</lastmod>` : ''}
		<changefreq>${page.changefreq}</changefreq>
		<priority>${page.priority}</priority>
	</url>`
	)
	.join('')}
</urlset>`;

	return new Response(sitemap.trim(), {
		headers: { 'Content-Type': 'application/xml; charset=utf-8' }
	});
}

function escapeXml(unsafe: string): string {
	return unsafe
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}
