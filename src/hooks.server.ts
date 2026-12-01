import type { Handle } from '@sveltejs/kit/hooks';
import { htmlLang, localeFromPath } from '#lib/i18n.ts';

export const handle: Handle = ({ event, resolve }) =>
	resolve(event, {
		transformPageChunk: ({ html }) =>
			html.replace('%lang%', htmlLang[localeFromPath(event.url.pathname)])
	});
