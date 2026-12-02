import { error } from '@sveltejs/kit';
import { locales, type Locale } from '#lib/i18n.ts';
import { getSvxPosts } from '#lib/server/posts.ts';
import { pngResponse, postCard, siteCard } from '#lib/server/og.ts';

// Preview images: /og/{locale}/site.png for the site, /og/{locale}/{slug}.png for each post.
export const prerender = true;

export function entries() {
	return locales.flatMap((locale) => [
		{ locale, name: 'site' },
		...getSvxPosts(locale).map((post) => {
			if (post.slug === 'site')
				throw new Error('The slug "site" is taken by the site preview card');
			return { locale, name: post.slug };
		})
	]);
}

export async function GET({ params }) {
	const locale = params.locale as Locale;
	if (!locales.includes(locale)) error(404);
	const posts = getSvxPosts(locale);
	if (params.name === 'site') return pngResponse(await siteCard(locale, posts));
	const post = posts.find((item) => item.slug === params.name);
	if (!post) error(404);
	return pngResponse(await postCard(locale, post));
}
