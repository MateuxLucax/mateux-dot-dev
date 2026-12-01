import type { Handle } from '@sveltejs/kit/hooks';
import { htmlLang, localeFromPath } from '#lib/i18n.ts';

// app.html defaults to English, so any page this hook misses still has a valid lang.
export const handle: Handle = ({ event, resolve }) => {
	const locale = localeFromPath(event.url.pathname);
	if (locale === 'en') return resolve(event);
	return resolve(event, {
		transformPageChunk: ({ html }) =>
			html.replace('<html lang="en">', `<html lang="${htmlLang[locale]}">`)
	});
};
