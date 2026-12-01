import { getLatestPosts } from '#lib/server/posts.ts';

export const prerender = true;

export function load() {
	return { latestPosts: getLatestPosts('en', 3) };
}
