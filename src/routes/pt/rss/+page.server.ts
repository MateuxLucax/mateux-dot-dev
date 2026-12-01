import { getFeedSummary } from '#lib/server/posts.ts';

export const prerender = true;

export function load() {
	return getFeedSummary('pt');
}
