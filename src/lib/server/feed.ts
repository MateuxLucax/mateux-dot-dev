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
	const writing = `${siteUrl}${localeHref(locale, '/writing')}`;
	const entryId = (slug: string) =>
		locale === 'en' ? `${siteUrl}/blog/posts/${slug}` : `${writing}/${slug}`;
	const lang = locale === 'en' ? '' : ` xml:lang="${htmlLang[locale]}"`;

	const feed = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom"${lang}>
	<title>${escapeXml(messages[locale].feed.feedTitle)}</title>
	<link href="${writing}/rss.xml" rel="self" />
	<link href="${writing}" />
	<updated>${new Date().toISOString()}</updated>
	<id>${locale === 'en' ? `${siteUrl}/blog` : writing}</id>
	<author>
		<name>Mateus Brandt</name>
	</author>
${posts
	.map(
		(post) => `
	<entry>
		<title>${escapeXml(post.title)}</title>
		<link href="${writing}/${escapeXml(post.slug)}" />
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
