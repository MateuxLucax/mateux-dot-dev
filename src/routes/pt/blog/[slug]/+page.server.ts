import { error } from '@sveltejs/kit';
import { getPostDetail, getSvxPosts } from '#lib/server/posts.ts';
import type { EntryGenerator } from './$types';

export const entries: EntryGenerator = () => getSvxPosts('pt').map(({ slug }) => ({ slug }));

export const prerender = true;

export function load({ params }) {
	if (!/^[a-zA-Z0-9_-]+$/.test(params.slug)) error(400, 'Invalid slug format');
	return getPostDetail('pt', params.slug);
}
