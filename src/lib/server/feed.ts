import { htmlLang, localeHref, messages, siteUrl, type Locale } from '#lib/i18n.ts';
import { getSvxPosts } from './posts.ts';

function escapeXml(unsafe: string): string {
	return unsafe
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

/**
 * The Atom feed for one language. English ids keep the old /blog URLs so existing readers see
 * no duplicates; Portuguese entries are new and use their own URLs as ids.
 */
export function atomFeed(locale: Locale): Response {
	const posts = getSvxPosts(locale);
	const url = (path: string) => `${siteUrl}${localeHref(locale, path)}`;
	// Atom ids never change: English keeps the old /blog URLs and Portuguese its first URLs.
	const entryId = (slug: string) =>
		locale === 'en' ? `${siteUrl}/blog/posts/${slug}` : `${siteUrl}/pt/escrita/${slug}`;
	const lang = locale === 'en' ? '' : ` xml:lang="${htmlLang[locale]}"`;

	const feed = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom"${lang}>
	<title>${escapeXml(messages[locale].feed.feedTitle)}</title>
	<link href="${url('/writing/rss.xml')}" rel="self" />
	<link href="${url('/writing')}" />
	<updated>${new Date().toISOString()}</updated>
	<id>${locale === 'en' ? `${siteUrl}/blog` : `${siteUrl}/pt/escrita`}</id>
	<author>
		<name>Mateus Brandt</name>
	</author>
${posts
	.map(
		(post) => `
	<entry>
		<title>${escapeXml(post.title)}</title>
		<link href="${escapeXml(url(`/writing/${post.slug}`))}" />
		<id>${escapeXml(entryId(post.slug))}</id>
		<updated>${new Date(post.date).toISOString()}</updated>
		<summary>${escapeXml(post.description)}</summary>
	</entry>`
	)
	.join('')}
</feed>`;

	return new Response(feed.trim(), {
		headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' }
	});
}
