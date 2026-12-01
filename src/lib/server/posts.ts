import type { Post } from '../../routes/writing/type';
import type { Locale } from '#lib/i18n.ts';
import { calculateReadingTime, stripFrontmatter } from '#lib/utils.ts';

type PostModule = { metadata: Omit<Post, 'slug' | 'readingTime'> };

// `*.svx` does not reach into `pt/`, so each glob holds exactly one language.
const modules: Record<Locale, Record<string, unknown>> = {
	en: import.meta.glob('/src/lib/posts/*.svx', { eager: true }),
	pt: import.meta.glob('/src/lib/posts/pt/*.svx', { eager: true })
};
const rawModules: Record<Locale, Record<string, unknown>> = {
	en: import.meta.glob('/src/lib/posts/*.svx', { eager: true, query: '?raw', import: 'default' }),
	pt: import.meta.glob('/src/lib/posts/pt/*.svx', { eager: true, query: '?raw', import: 'default' })
};

const postPath = (locale: Locale, slug: string) =>
	locale === 'en' ? `/src/lib/posts/${slug}.svx` : `/src/lib/posts/pt/${slug}.svx`;

export function getSvxPosts(locale: Locale = 'en'): Post[] {
	const posts: Post[] = [];
	for (const [path, file] of Object.entries(modules[locale])) {
		const slug = path.split('/').at(-1)?.replace('.svx', '');
		if (!slug || !file || typeof file !== 'object' || !('metadata' in file)) continue;
		const raw = rawModules[locale][path] as string | undefined;
		const readingTime = raw ? calculateReadingTime(stripFrontmatter(raw)) : 1;
		posts.push({ ...(file as PostModule).metadata, slug, readingTime } satisfies Post);
	}
	return posts.sort(
		(first, second) => new Date(second.date).getTime() - new Date(first.date).getTime()
	);
}

export function getLatestPosts(locale: Locale, count: number): Post[] {
	return getSvxPosts(locale).slice(0, count);
}

const featuredSlugs = [
	'timemore-dot-ble',
	'unifique-speedtest-monitoring',
	'automated-accessibility-flutter-linter'
];

export function getFeaturedPosts(locale: Locale): Post[] {
	const posts = getSvxPosts(locale);
	return featuredSlugs.map((slug) => {
		const post = posts.find((post) => post.slug === slug);
		if (!post) throw new Error(`Featured post not found: ${slug} (${locale})`);
		return post;
	});
}

export function getFeedSummary(locale: Locale) {
	const posts = getSvxPosts(locale);
	return { updated: posts[0]?.date ?? '', latestPosts: posts.slice(0, 4) };
}

export function headingId(title: string): string {
	return `section-${title
		.toLowerCase()
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')}`;
}

/** Build-time data for one post page: reading time, headings, neighbours and related posts. */
export function getPostDetail(locale: Locale, slug: string) {
	const posts = getSvxPosts(locale);
	const raw = rawModules[locale][postPath(locale, slug)] as string | undefined;
	const body = raw ? stripFrontmatter(raw) : '';
	const readingTime = raw ? calculateReadingTime(body) : 1;
	const headings = [...body.matchAll(/^##\s+(.+)$/gm)].map((match) => {
		const title = match[1]
			.replace(/[`*_]/g, '')
			.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
			.trim();
		return { id: headingId(title), title };
	});

	const index = posts.findIndex((post) => post.slug === slug);
	const neighbour = (post: Post | undefined) =>
		post ? { title: post.title, slug: post.slug } : null;
	const current = posts[index];
	const related = posts
		.filter((post) => post.slug !== slug && post.tags?.some((tag) => current?.tags?.includes(tag)))
		.slice(0, 3)
		.map(({ title, slug, date }) => ({ title, slug, date }));

	return {
		readingTime,
		headings,
		previous: neighbour(posts[index + 1]),
		next: neighbour(posts[index - 1]),
		related
	};
}
