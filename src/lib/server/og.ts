import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import satori from 'satori';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { htmlLang, messages, type Locale } from '#lib/i18n.ts';
import type { Post } from '../../routes/writing/type';

// Link preview cards (Open Graph images), drawn at build time as a drawing sheet:
// grid paper, a framed sheet and a title block along the bottom.

export const ogImageSize = { width: 1200, height: 630 };

const color = {
	paper: '#eff1f5',
	grid: '#dce0e8',
	ink: '#2b2d42',
	text: '#4c4f69',
	mute: '#5c5f77',
	sig: '#fe640b'
};

const require = createRequire(import.meta.url);
const file = (path: string) => readFileSync(require.resolve(path));

let ready: Promise<Parameters<typeof satori>[1]['fonts']> | undefined;

function setup() {
	ready ??= initWasm(file('@resvg/resvg-wasm/index_bg.wasm')).then(() => {
		const font = (family: string, name: string, weight: 400 | 700) => ({
			name: family,
			data: file(`@fontsource/${name}/files/${name}-latin-${weight}-normal.woff`),
			weight,
			style: 'normal' as const
		});
		return [
			font('Plex Sans', 'ibm-plex-sans', 400),
			font('Plex Sans', 'ibm-plex-sans', 700),
			font('Plex Mono', 'ibm-plex-mono', 400),
			font('Plex Mono', 'ibm-plex-mono', 700)
		];
	});
	return ready;
}

type Node = { type: string; props: { style?: Record<string, unknown>; children?: unknown } };
const el = (style: Record<string, unknown>, children?: unknown): Node => ({
	type: 'div',
	props: { style: { display: 'flex', ...style }, children }
});

type Card = {
	locale: Locale;
	/** Top-right label, e.g. "WRITING · 2026-10-31". */
	eyebrow: string;
	title: string;
	subtitle: string;
	/** Title block cells along the bottom: [label, value]. */
	cells: Array<[string, string]>;
};

function titleSize(title: string) {
	if (title.length <= 40) return 72;
	if (title.length <= 70) return 60;
	if (title.length <= 95) return 52;
	return 46;
}

function cardTree({ eyebrow, title, subtitle, cells }: Card): Node {
	const mono = { fontFamily: 'Plex Mono' };
	const cell = ([label, value]: [string, string], index: number) =>
		el(
			{
				flexDirection: 'column',
				padding: '14px 24px 16px',
				borderLeft: index === 0 ? 'none' : `2px solid ${color.ink}`,
				flexShrink: 0,
				...(index === cells.length - 1 ? { flexGrow: 1, flexShrink: 1, width: 0 } : {})
			},
			[
				el({ ...mono, fontSize: 15, color: color.mute, letterSpacing: 1.5 }, label.toUpperCase()),
				el(
					{
						...mono,
						fontSize: 22,
						fontWeight: 700,
						color: color.ink,
						marginTop: 4,
						overflow: 'hidden',
						whiteSpace: 'nowrap',
						textOverflow: 'ellipsis'
					},
					value
				)
			]
		);

	const inset = 28;
	return el(
		{
			width: ogImageSize.width,
			height: ogImageSize.height,
			padding: inset,
			backgroundColor: color.paper,
			backgroundImage: `linear-gradient(to right, ${color.grid} 1px, transparent 1px), linear-gradient(to bottom, ${color.grid} 1px, transparent 1px)`,
			backgroundSize: '30px 30px'
		},
		el(
			{
				flexDirection: 'column',
				width: ogImageSize.width - inset * 2,
				height: ogImageSize.height - inset * 2,
				overflow: 'hidden',
				border: `2px solid ${color.ink}`,
				backgroundColor: color.paper
			},
			[
				el({ justifyContent: 'space-between', alignItems: 'center', padding: '30px 56px 0' }, [
					el(
						{ ...mono, fontSize: 24, fontWeight: 700, color: color.ink, letterSpacing: 2 },
						'MATEUX.DEV'
					),
					el({ ...mono, fontSize: 22, color: color.mute, letterSpacing: 1 }, eyebrow)
				]),
				el({ flexDirection: 'column', justifyContent: 'center', flexGrow: 1, padding: '0 56px' }, [
					el({ width: 80, height: 8, backgroundColor: color.sig, marginBottom: 28 }),
					{
						type: 'div',
						props: {
							style: {
								display: 'block',
								lineClamp: 3,
								fontFamily: 'Plex Sans',
								fontWeight: 700,
								fontSize: titleSize(title),
								lineHeight: 1.1,
								letterSpacing: -1,
								color: color.ink
							},
							children: title
						}
					},
					{
						type: 'div',
						props: {
							style: {
								display: 'block',
								lineClamp: 2,
								fontFamily: 'Plex Sans',
								fontSize: 28,
								lineHeight: 1.4,
								color: color.text,
								marginTop: 22
							},
							children: subtitle
						}
					}
				]),
				el({ borderTop: `2px solid ${color.ink}` }, cells.map(cell))
			]
		)
	);
}

export async function renderCard(card: Card): Promise<Uint8Array> {
	const fonts = await setup();
	const svg = await satori(cardTree(card) as Parameters<typeof satori>[0], {
		...ogImageSize,
		fonts
	});
	return new Resvg(svg, { fitTo: { mode: 'width', value: ogImageSize.width } }).render().asPng();
}

export function postCard(locale: Locale, post: Post): Promise<Uint8Array> {
	const t = messages[locale];
	return renderCard({
		locale,
		eyebrow: `${t.writing.title.toUpperCase()} · ${post.date}`,
		title: post.title,
		subtitle: post.description,
		cells: [
			[t.og.author, 'Mateus Brandt'],
			[t.og.reading, `${post.readingTime} min`],
			[t.og.tags, post.tags.join(' · ')]
		]
	});
}

export function siteCard(locale: Locale, posts: Post[]): Promise<Uint8Array> {
	const t = messages[locale];
	return renderCard({
		locale,
		eyebrow: t.og.siteEyebrow,
		title: 'Mateus Brandt',
		subtitle: t.home.lede,
		cells: [
			[t.og.posts, String(posts.length)],
			[t.og.language, htmlLang[locale].toUpperCase()],
			[t.og.latest, posts[0]?.title ?? '']
		]
	});
}

export function pngResponse(png: Uint8Array): Response {
	return new Response(png as BodyInit, {
		headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=3600' }
	});
}
