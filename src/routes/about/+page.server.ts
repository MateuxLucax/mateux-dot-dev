import { getFeaturedPosts } from '#lib/server/posts.ts';

export const prerender = true;

export function load() {
	return { featured: getFeaturedPosts('en') };
}
