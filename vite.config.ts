import adapter from '@sveltejs/adapter-cloudflare';
import { escapeSvelte, mdsvex } from 'mdsvex';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { createHighlighter, type BundledLanguage } from 'shiki';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { render as renderDiagram } from 'pele';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { enhancedImages } from '@sveltejs/enhanced-img';

const langs = [
	'javascript',
	'typescript',
	'java',
	'python',
	'bash',
	'html',
	'css',
	'json',
	'php',
	'sql',
	'yaml',
	'markdown',
	'svelte',
	'kotlin',
	'go',
	'dart',
	'tsx',
	'vue',
	'dockerfile'
];

const themes = { dark: 'catppuccin-mocha', light: 'catppuccin-latte' };
let highlighterPromise: ReturnType<typeof createHighlighter> | null = null;

// Shiki's light palette is rendered on the darker --mantle code background.
function accessibleLightSyntax(html: string) {
	const background = [230, 233, 239];
	const luminance = (rgb: number[]) =>
		rgb.reduce((sum, value, index) => {
			const v = value / 255;
			return (
				sum +
				(v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][index]
			);
		}, 0);
	return html.replace(/(<span style="color:)#([0-9a-f]{6})/gi, (_, prefix: string, hex: string) => {
		let rgb = hex.match(/../g)!.map((part) => parseInt(part, 16));
		while ((luminance(background) + 0.05) / (luminance(rgb) + 0.05) < 4.6)
			rgb = rgb.map((v) => Math.floor(v * 0.98));
		return prefix + '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
	});
}

// Matches Tailwind's `font-mono` stack so diagrams follow the terminal theme.
const diagramFont =
	'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace';

// Every label is drawn in a monospace font, so each character takes ~0.6em.
const monospaceMeasurer = { width: (text: string, size: number) => [...text].length * size * 0.6 };

type MdastNode = {
	type: string;
	depth?: number;
	value?: string;
	children?: MdastNode[];
	data?: { hProperties?: Record<string, unknown>; [key: string]: unknown };
};

function headingIds() {
	return (tree: { children: MdastNode[] }) => {
		const visit = (nodes: MdastNode[]) => {
			for (const node of nodes) {
				if (node.type === 'heading' && node.depth === 2) {
					const text = (children: MdastNode[]): string =>
						children
							.map((child) => child.value ?? (child.children ? text(child.children) : ''))
							.join('');
					const slug = text(node.children ?? [])
						.toLowerCase()
						.normalize('NFD')
						.replace(/[\u0300-\u036f]/g, '')
						.replace(/[^a-z0-9]+/g, '-')
						.replace(/^-|-$/g, '');
					const data = node.data ?? {};
					node.data = {
						...data,
						hProperties: { ...(data.hProperties ?? {}), id: `section-${slug}` }
					};
				}
				if (node.children) visit(node.children);
			}
		};
		visit(tree.children);
	};
}

/**
 * Renders a ```mermaid fenced block to static SVG with Pele at build time.
 * Colors come from `--pele-*` CSS variables, so light/dark mode needs no re-render.
 */
function mermaidToSvg(code: string) {
	const idPrefix = `pele-${createHash('sha1').update(code).digest('hex').slice(0, 8)}`;
	const isSequence = /^\s*sequenceDiagram\b/.test(code);

	const { svg } = renderDiagram(code, {
		idPrefix,
		fontFamily: diagramFont,
		fontFamilyMono: diagramFont,
		measurer: monospaceMeasurer,
		responsive: !isSequence
	});
	const figureClass = isSequence ? 'pele-diagram pele-sequence-diagram' : 'pele-diagram';

	return `<figure class="${figureClass}"><div class="pele-diagram-art">${svg}</div><figcaption></figcaption></figure>`;
}

// Source paths from _redirects for the worker excludes, minus any a `/*` rule already covers,
// so the per-post /blog rules don't use up the 100 slots in _routes.json.
function redirectSources() {
	const sources = readFileSync('_redirects', 'utf8')
		.split('\n')
		.map((line) => line.trim().split(/\s+/)[0])
		.filter((source) => source && !source.startsWith('#'));
	const wildcards = sources.filter((source) => source.endsWith('/*')).map((s) => s.slice(0, -1));
	return [
		...new Set(
			sources.filter(
				(source) => source.endsWith('/*') || !wildcards.some((w) => source.startsWith(w))
			)
		)
	];
}

const cloudflare = adapter({
	routes: {
		include: ['/*'],
		exclude: ['<build>', '<files>', ...redirectSources(), '/og/*', '/blog/api/*', '<prerendered>']
	}
});

// The adapter lists every prerendered path, even ones a wildcard such as /og/* or /blog/api/* covers,
// then cuts the list at Cloudflare's 100-rule limit. Rebuild the tail without the covered paths
// so the preview images take one rule instead of one per image.
const cloudflareCompactRoutes: typeof cloudflare = {
	...cloudflare,
	async adapt(builder) {
		await cloudflare.adapt(builder);
		const file = '.svelte-kit/cloudflare/_routes.json';
		const routes = JSON.parse(readFileSync(file, 'utf8'));
		const prerendered = new Set(builder.prerendered.paths);
		const wildcards = routes.exclude
			.filter((rule: string) => rule.endsWith('/*'))
			.map((rule: string) => rule.slice(0, -1));
		const covered = (path: string) => wildcards.some((prefix: string) => path.startsWith(prefix));
		const exclude = [
			...routes.exclude.filter((rule: string) => !prerendered.has(rule)),
			...builder.prerendered.paths.filter((path) => !path.includes('*') && !covered(path))
		];
		routes.exclude = [...new Set(exclude)].slice(0, 100 - routes.include.length);
		writeFileSync(file, JSON.stringify(routes, null, '\t'));
	}
};

const mdsvexOptions = {
	extensions: ['.svx'],
	remarkPlugins: [headingIds],
	highlight: {
		highlighter: async (code: string, lang?: string | null) => {
			lang ??= 'text';
			if (lang === 'mermaid') {
				return `{@html \`${escapeSvelte(mermaidToSvg(code))}\` }`;
			}

			if (!highlighterPromise) {
				highlighterPromise = createHighlighter({ themes: Object.values(themes), langs }).then(
					async (instance) => {
						await instance.loadLanguage(...(langs as BundledLanguage[]));

						return instance;
					}
				);
			}

			const highlighterInstance = await highlighterPromise;
			const html = escapeSvelte(
				`<div class="shiki-light">${accessibleLightSyntax(highlighterInstance.codeToHtml(code, { lang, theme: themes.light }))}</div>` +
					`<div class="shiki-dark">${highlighterInstance.codeToHtml(code, { lang, theme: themes.dark })}</div>`
			);

			return `{@html \`${html}\` }`;
		}
	}
};

export default defineConfig({
	plugins: [
		enhancedImages(),
		tailwindcss(),
		sveltekit({
			compilerOptions: { runes: true },
			extensions: ['.svelte', '.svx'],
			preprocess: [
				vitePreprocess(),
				mdsvex(mdsvexOptions),
				{
					name: 'replace-context-module',
					markup({ content, filename }) {
						if (filename && filename.endsWith('.svx')) {
							return {
								code: content.replace(/<script\s+context="module"\s*>/g, '<script module>')
							};
						}
					}
				}
			],
			// Cloudflare allows 100 rules and drops excludes from the end. Redirect sources go
			// before the prerendered pages, so /blog redirects are never the ones dropped; a dropped
			// page only costs a worker call that serves the same static file.
			adapter: cloudflareCompactRoutes
		})
	]
});
