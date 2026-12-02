export type Locale = 'en' | 'pt';

export const locales: Locale[] = ['en', 'pt'];
export const htmlLang: Record<Locale, string> = { en: 'en', pt: 'pt-BR' };
export const siteUrl = 'https://mateux.dev';

/**
 * Each English section and its Portuguese path. Post slugs stay the same in both languages,
 * so a page in one language always has a counterpart at the mapped path.
 */
const sections: Array<[en: string, pt: string]> = [
	['/writing', '/pt/escrita'],
	['/about', '/pt/sobre'],
	['/rss', '/pt/rss']
];

export function localeFromPath(pathname: string): Locale {
	return pathname === '/pt' || pathname.startsWith('/pt/') ? 'pt' : 'en';
}

/** The same page in `target`, or null when the path is not a known page (such as a 404). */
export function localizePath(pathname: string, target: Locale): string | null {
	const source = localeFromPath(pathname);
	const from = source === 'en' ? 0 : 1;
	const to = target === 'en' ? 0 : 1;
	if (pathname === '/' || pathname === '/pt' || pathname === '/pt/') {
		return target === 'en' ? '/' : '/pt/';
	}
	for (const section of sections) {
		const prefix = section[from];
		if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
			return section[to] + pathname.slice(prefix.length);
		}
	}
	return null;
}

/**
 * Sections prerendered with `trailingSlash = 'always'` (their `+layout.ts`), so their pages are
 * served at `/path/`. Everything else, such as `/about`, is served without the slash.
 */
const slashedSections = ['/writing', '/pt'];

/**
 * The URL a page is actually served at, so links, canonicals, alternates, the sitemap and feeds
 * never point at a redirect. Files such as `rss.xml` and the JSON API keep their exact path.
 */
export function servedPath(path: string): string {
	const [, pathname = '/', suffix = ''] = path.match(/^([^?#]*)(.*)$/) ?? [];
	const bare = pathname.replace(/\/+$/, '') || '/';
	if (bare === '/') return `/${suffix}`;
	const isFile = (bare.split('/').at(-1) ?? '').includes('.') || bare.startsWith('/writing/api/');
	const slashed = slashedSections.some(
		(section) => bare === section || bare.startsWith(`${section}/`)
	);
	return `${bare}${slashed && !isFile ? '/' : ''}${suffix}`;
}

/** Builds a link in `locale` from its English path, such as `/writing/some-post`. */
export function localeHref(locale: Locale, englishPath: string): string {
	const path = locale === 'en' ? englishPath : (localizePath(englishPath, 'pt') ?? englishPath);
	return servedPath(path);
}

const en = {
	nav: { home: 'Home', writing: 'Writing', about: 'About', rss: 'RSS' },
	navShort: { home: 'HOME', writing: 'WRITING', about: 'ABOUT', rss: 'RSS' },
	skip: 'Skip to content',
	menu: 'Menu',
	closeMenu: 'Close menu',
	menuButton: 'MENU',
	closeButton: 'CLOSE',
	mainNav: 'Main',
	language: { label: 'Language', switchTo: 'Ler em português', short: 'PT' },
	home: {
		title: 'Mateus Brandt',
		lede: 'Software engineer in Brazil. I take things apart and write down how they work.',
		metaDescription:
			'Software engineer in Brazil. I take things apart and write down how they work: Bluetooth protocols, interpreters, CI pipelines, load tests and accessibility.',
		latest: 'Latest writing',
		allWriting: 'ALL WRITING',
		elsewhere: 'Elsewhere',
		rocketLabel: 'Wireframe drawing of a two-stage rocket ascending'
	},
	writing: {
		title: 'Writing',
		ogTitle: 'mateux.dev blog',
		description: 'Posts about software engineering, distributed systems, and developer tooling.',
		filter: 'Filter posts by tag',
		all: 'all',
		more: 'more',
		post: 'post',
		posts: 'posts',
		tagged: 'tagged',
		now: 'NOW',
		minutes: 'min'
	},
	post: {
		allWriting: 'All writing',
		minRead: 'min read',
		taggedPrefix: 'Posts tagged ',
		contents: 'Contents',
		contentsHeading: 'CONTENTS',
		postContent: 'Post content',
		postNavigation: 'Post navigation',
		previous: '← PREVIOUS',
		next: 'NEXT →',
		allWritingUpper: 'ALL WRITING →',
		related: 'Related posts'
	},
	about: {
		title: 'About',
		description: 'About Mateus Brandt, a software engineer in Brazil.',
		lede: 'I’m Mateus Brandt, a software engineer in Brazil.',
		takenApart: 'Things I’ve taken apart',
		intro: 'I write it down here when I get something working, mostly so I remember how.',
		allWriting: 'All writing →',
		bio: 'Most of my day is backend systems, mostly Kotlin. On the side: Dart, Go, Svelte and Rust.',
		bioRest: 'The rest goes into taking things apart to see how they work.',
		rocketLabel: 'Wireframe drawing of an exploded two-stage rocket'
	},
	feed: {
		title: 'Feed',
		description: 'New posts as they come out. Paste this address into any feed reader.',
		copy: 'Copy',
		copied: 'Copied',
		copiedLive: 'Copied feed address to clipboard.',
		updated: 'Updated',
		allWriting: 'ALL WRITING',
		feedTitle: 'mateux.dev blog'
	},
	og: {
		siteEyebrow: 'SOFTWARE ENGINEER · BRAZIL',
		jobTitle: 'Software engineer',
		siteAlt: 'Mateus Brandt, software engineer in Brazil: the mateux.dev drawing-sheet card',
		postAlt: 'Preview card for the post',
		author: 'Author',
		reading: 'Reading',
		tags: 'Tags',
		posts: 'Posts',
		language: 'Language',
		latest: 'Latest'
	},
	error: {
		title: 'Not found',
		missing: 'Nothing here.',
		missingDetail: 'The page may have moved, or the link has a typo.',
		failed: 'Something went wrong.',
		failedDetail: 'The page could not be loaded. Please try again later.',
		home: 'HOME',
		writing: 'WRITING',
		rocketLabel: 'Wireframe drawing of a rocket tumbling in space'
	},
	code: { copy: 'COPY', copied: 'COPIED', label: 'Copy code to clipboard' },
	theme: { label: 'Dark theme' }
};

export type Messages = typeof en;

const pt: Messages = {
	nav: { home: 'Início', writing: 'Escrita', about: 'Sobre', rss: 'RSS' },
	navShort: { home: 'INÍCIO', writing: 'ESCRITA', about: 'SOBRE', rss: 'RSS' },
	skip: 'Pular para o conteúdo',
	menu: 'Menu',
	closeMenu: 'Fechar menu',
	menuButton: 'MENU',
	closeButton: 'FECHAR',
	mainNav: 'Principal',
	language: { label: 'Idioma', switchTo: 'Read in English', short: 'EN' },
	home: {
		title: 'Mateus Brandt',
		lede: 'Engenheiro de software no Brasil. Desmonto coisas e escrevo como elas funcionam.',
		metaDescription:
			'Engenheiro de software no Brasil. Desmonto coisas e escrevo como funcionam: protocolos Bluetooth, interpretadores, CI, testes de carga e acessibilidade.',
		latest: 'Textos recentes',
		allWriting: 'TODOS OS TEXTOS',
		elsewhere: 'Em outros lugares',
		rocketLabel: 'Desenho em wireframe de um foguete de dois estágios subindo'
	},
	writing: {
		title: 'Escrita',
		ogTitle: 'blog mateux.dev',
		description:
			'Textos sobre engenharia de software, sistemas distribuídos e ferramentas para desenvolvedores.',
		filter: 'Filtrar textos por tag',
		all: 'todos',
		more: 'mais',
		post: 'texto',
		posts: 'textos',
		tagged: 'com a tag',
		now: 'HOJE',
		minutes: 'min'
	},
	post: {
		allWriting: 'Todos os textos',
		minRead: 'min de leitura',
		taggedPrefix: 'Textos com a tag ',
		contents: 'Sumário',
		contentsHeading: 'SUMÁRIO',
		postContent: 'Conteúdo do texto',
		postNavigation: 'Navegação entre textos',
		previous: '← ANTERIOR',
		next: 'PRÓXIMO →',
		allWritingUpper: 'TODOS OS TEXTOS →',
		related: 'Textos relacionados'
	},
	about: {
		title: 'Sobre',
		description: 'Sobre Mateus Brandt, engenheiro de software no Brasil.',
		lede: 'Sou Mateus Brandt, engenheiro de software no Brasil.',
		takenApart: 'Coisas que eu desmontei',
		intro: 'Escrevo aqui quando consigo fazer algo funcionar, principalmente para lembrar como.',
		allWriting: 'Todos os textos →',
		bio: 'Passo a maior parte do dia com sistemas de backend, quase sempre em Kotlin. Por fora: Dart, Go, Svelte e Rust.',
		bioRest: 'O resto vai para desmontar coisas e entender como funcionam.',
		rocketLabel: 'Desenho em wireframe de um foguete de dois estágios em vista explodida'
	},
	feed: {
		title: 'Feed',
		description: 'Textos novos assim que saem. Cole este endereço em qualquer leitor de feed.',
		copy: 'Copiar',
		copied: 'Copiado',
		copiedLive: 'Endereço do feed copiado.',
		updated: 'Atualizado em',
		allWriting: 'TODOS OS TEXTOS',
		feedTitle: 'blog mateux.dev'
	},
	og: {
		siteEyebrow: 'ENGENHEIRO DE SOFTWARE · BRASIL',
		jobTitle: 'Engenheiro de software',
		siteAlt:
			'Mateus Brandt, engenheiro de software no Brasil: o cartão em folha de desenho do mateux.dev',
		postAlt: 'Cartão de prévia do texto',
		author: 'Autor',
		reading: 'Leitura',
		tags: 'Tags',
		posts: 'Textos',
		language: 'Idioma',
		latest: 'Recente'
	},
	error: {
		title: 'Não encontrada',
		missing: 'Nada por aqui.',
		missingDetail: 'A página pode ter mudado de lugar, ou o link tem um erro de digitação.',
		failed: 'Algo deu errado.',
		failedDetail: 'Não foi possível carregar a página. Tente novamente mais tarde.',
		home: 'INÍCIO',
		writing: 'ESCRITA',
		rocketLabel: 'Desenho em wireframe de um foguete girando no espaço'
	},
	code: { copy: 'COPIAR', copied: 'COPIADO', label: 'Copiar código' },
	theme: { label: 'Tema escuro' }
};

export const messages: Record<Locale, Messages> = { en, pt };
