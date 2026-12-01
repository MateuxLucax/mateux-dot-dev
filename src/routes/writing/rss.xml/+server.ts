import { atomFeed } from '#lib/server/feed.ts';

export const prerender = true;

export function GET() {
	return atomFeed('en');
}
