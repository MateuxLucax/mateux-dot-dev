<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import CodeBlockWrapper from '#lib/components/CodeBlockWrapper.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { htmlLang, localeFromPath, localeHref, messages, siteUrl } from '#lib/i18n.ts';

	type Heading = { id: string; title: string };
	type Neighbor = { title: string; slug: string } | null;
	type Props = {
		data: {
			content: import('svelte').Component;
			meta: {
				slug: string;
				title: string;
				description: string;
				date: string;
				tags: string[];
				readingTime: number;
			};
			headings: Heading[];
			previous: Neighbor;
			next: Neighbor;
			related?: Array<{ title: string; slug: string; date: string }>;
		};
	};
	let { data }: Props = $props();
	const locale = $derived(localeFromPath(page.url.pathname));
	const t = $derived(messages[locale]);
	const link = (path: string) => localeHref(locale, path);
	let activeHeading = $state('');
	let progress = $state(0);
	let tickTops = $state<Record<string, number>>({});

	const evenTop = (index: number) =>
		data.headings.length > 1 ? index / (data.headings.length - 1) : 0;

	const canonicalUrl = $derived(`${siteUrl}${link(`/blog/${data.meta.slug}`)}`);
	const jsonLd = $derived([
		{
			'@type': 'BlogPosting',
			headline: data.meta.title,
			description: data.meta.description,
			image: `${siteUrl}/og/${locale}/${data.meta.slug}.png`,
			author: { '@type': 'Person', name: 'Mateus Brandt', url: `${siteUrl}${link('/about')}` },
			datePublished: data.meta.date,
			dateModified: data.meta.date,
			keywords: data.meta.tags,
			url: canonicalUrl,
			mainEntityOfPage: canonicalUrl,
			inLanguage: htmlLang[locale]
		},
		{
			'@type': 'BreadcrumbList',
			itemListElement: [
				['mateux.dev', link('/')],
				[t.writing.title, link('/blog')],
				[data.meta.title, link(`/blog/${data.meta.slug}`)]
			].map(([name, path], index) => ({
				'@type': 'ListItem',
				position: index + 1,
				name,
				item: `${siteUrl}${path}`
			}))
		}
	]);

	function updateProgress() {
		const distance = document.documentElement.scrollHeight - window.innerHeight;
		progress = distance > 0 ? Math.min(1, window.scrollY / distance) : 0;
	}

	// Place each rail tick where the progress fill meets it at the moment its
	// section becomes the active one (heading top crosses 35% of the viewport).
	function measureTicks(headings: HTMLElement[]) {
		const distance = document.documentElement.scrollHeight - window.innerHeight;
		if (distance <= 0) return;
		tickTops = Object.fromEntries(
			headings.map((heading) => {
				const activation =
					heading.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.35;
				return [heading.id, Math.min(1, Math.max(0, activation / distance))];
			})
		);
	}

	onMount(() => {
		const headings = [...document.querySelectorAll<HTMLElement>('.prose h2')];
		headings.forEach((heading, index) => {
			heading.id = data.headings[index]?.id ?? `section-${index + 1}`;
		});
		const remeasure = () => measureTicks(headings);
		const resizeObserver = new ResizeObserver(remeasure);
		const prose = document.querySelector('.prose');
		if (prose) resizeObserver.observe(prose);
		window.addEventListener('resize', remeasure);
		remeasure();
		activeHeading = headings[0]?.id ?? '';
		const observer = new IntersectionObserver(
			(entries) => {
				const current = [...headings]
					.filter((heading) => heading.getBoundingClientRect().top <= window.innerHeight * 0.35)
					.at(-1);
				const visible = entries.find((entry) => entry.isIntersecting);
				if (current) activeHeading = current.id;
				else if (visible) activeHeading = (visible.target as HTMLElement).id;
			},
			{ rootMargin: '0px 0px -65% 0px', threshold: 0 }
		);
		headings.forEach((heading) => observer.observe(heading));
		window.addEventListener('scroll', updateProgress, { passive: true });
		window.addEventListener('resize', updateProgress);
		updateProgress();
		return () => {
			observer.disconnect();
			resizeObserver.disconnect();
			window.removeEventListener('resize', remeasure);
			window.removeEventListener('scroll', updateProgress);
			window.removeEventListener('resize', updateProgress);
		};
	});
</script>

<svelte:head>
	<link
		rel="preload"
		href="/fonts/plex-sans-700.woff2"
		as="font"
		type="font/woff2"
		crossorigin="anonymous"
	/>
</svelte:head>
<Seo
	{locale}
	title={data.meta.title}
	description={data.meta.description}
	canonical={canonicalUrl}
	slug={data.meta.slug}
	imageAlt={`${t.og.postAlt}: ${data.meta.title}`}
	article={{ published: data.meta.date, tags: data.meta.tags }}
	{jsonLd}
/>

<div class="mobile-progress" aria-hidden="true">
	<span style={`transform: scaleX(${progress})`}></span>
</div>
<div class="post-layout">
	<aside class="progress-rail" aria-hidden="true">
		<div class="rail-track">
			<span class="rail-fill" style={`transform: scaleY(${progress})`}></span>
			{#each data.headings as heading, index (heading.id)}
				<a
					class="rail-tick"
					class:active={activeHeading === heading.id}
					href={`#${heading.id}`}
					tabindex="-1"
					style={`top: ${(tickTops[heading.id] ?? evenTop(index)) * 100}%`}
					onclick={() => (activeHeading = heading.id)}><span>{heading.title}</span></a
				>
			{/each}
		</div>
	</aside>

	<article class="post-article">
		<a class="compact-back" href={link('/blog')}>← {t.post.allWriting}</a>
		<header class="r post-header">
			<div class="header-copy">
				<p class="post-meta">
					<time datetime={data.meta.date}>{data.meta.date}</time><span
						>{data.meta.readingTime} {t.post.minRead}</span
					>
				</p>
				<h1>{data.meta.title}</h1>
				<p class="lede">{data.meta.description}</p>
				<ul class="post-tags">
					{#each data.meta.tags as tag (tag)}<li>
							<a href={`${link('/blog')}?tag=${encodeURIComponent(tag)}`}
								><span class="sr-only">{t.post.taggedPrefix}</span>{tag}</a
							>
						</li>{/each}
				</ul>
			</div>
		</header>

		{#if data.headings.length}
			<nav class="toc-column toc" aria-label={t.post.contents}>
				<p>{t.post.contentsHeading}</p>
				<div class="toc-progress" aria-hidden="true">
					<span style={`transform: scaleY(${progress})`}></span>
				</div>
				<ol>
					{#each data.headings as heading (heading.id)}
						<li>
							<a
								href={`#${heading.id}`}
								onclick={() => (activeHeading = heading.id)}
								aria-current={activeHeading === heading.id ? 'location' : undefined}
								>{heading.title}</a
							>
						</li>
					{/each}
				</ol>
			</nav>
		{/if}

		<section class="r prose prose-column" aria-label={t.post.postContent}>
			<CodeBlockWrapper {locale}><data.content /></CodeBlockWrapper>
		</section>

		<nav class="post-navigation" aria-label={t.post.postNavigation}>
			{#if data.previous}
				<a href={link(`/blog/${data.previous.slug}`)}
					><small>{t.post.previous}</small><span>{data.previous.title}</span></a
				>
			{:else}
				<a href={link('/blog')}><small>{t.post.previous}</small><span>{t.post.allWriting}</span></a>
			{/if}
			{#if data.next}
				<a href={link(`/blog/${data.next.slug}`)}
					><small>{t.post.next}</small><span>{data.next.title}</span></a
				>
			{:else}
				<a href={link('/blog')}><small>{t.post.allWritingUpper}</small></a>
			{/if}
		</nav>
		{#if data.related?.length}
			<footer class="related-posts">
				<h2>{t.post.related}</h2>
				<ul>
					{#each data.related as related (related.slug)}<li>
							<a href={link(`/blog/${related.slug}`)}>{related.title}</a>
						</li>{/each}
				</ul>
			</footer>
		{/if}
	</article>
</div>

<style>
	.mobile-progress {
		display: none;
		position: sticky;
		top: 58px;
		z-index: 4;
		height: 2px;
		background: transparent;
	}
	.mobile-progress span {
		display: block;
		width: 100%;
		height: 100%;
		background: var(--sig);
		transform-origin: left;
	}
	.post-layout {
		display: grid;
		grid-template-columns: 56px minmax(0, 1fr);
		flex: 1;
		counter-reset: figure;
	}
	.progress-rail {
		border-right: 1px solid var(--line);
	}
	.rail-track {
		position: sticky;
		top: 76px;
		width: 4px;
		height: calc(100vh - 140px);
		margin: 20px auto;
		z-index: 3;
		background: var(--grid);
	}
	.rail-fill {
		position: absolute;
		inset: 0;
		background: var(--sig);
		transform-origin: top;
	}
	.rail-tick {
		position: absolute;
		left: -14px;
		z-index: 1;
		width: 32px;
		height: 16px;
		transform: translateY(-50%);
	}
	.rail-tick::before {
		position: absolute;
		top: 50%;
		left: 8px;
		width: 16px;
		height: 1px;
		background: var(--line);
		content: '';
	}
	.rail-tick.active::before,
	.rail-tick:hover::before {
		height: 2px;
		margin-top: -0.5px;
		background: var(--sig);
	}
	.rail-tick span {
		position: absolute;
		top: 50%;
		left: 40px;
		padding: 3px 8px;
		border: 1px solid var(--line);
		background: var(--paper);
		color: var(--ink);
		font: 12px/1.4 var(--font-mono);
		white-space: nowrap;
		opacity: 0;
		pointer-events: none;
		transform: translate(-4px, -50%);
		transition:
			opacity 120ms ease-out,
			transform 120ms ease-out;
	}
	.rail-tick:hover span {
		opacity: 1;
		transform: translate(0, -50%);
	}
	.post-article {
		min-width: 0;
		width: 100%;
		max-width: calc(68ch + 64px);
		padding: 40px 32px 56px;
	}
	.compact-back {
		display: inline-block;
		margin-bottom: 18px;
		color: var(--mute);
		font-size: 12px;
	}
	.post-header {
		margin-bottom: 40px;
	}
	.post-meta {
		display: flex;
		gap: 16px;
		margin: 0 0 14px;
		color: var(--mute);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
	}
	h1 {
		margin: 0;
		color: var(--ink);
		font: 700 clamp(28px, 5vw, 40px)/1.15 var(--font-sans);
		letter-spacing: -0.02em;
		text-wrap: balance;
	}
	.lede {
		margin: 14px 0 18px;
		color: var(--mute);
		font: 19px/1.55 var(--font-sans);
	}
	.post-tags {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.post-tags a {
		display: block;
		padding: 2px 8px;
		border: 1px solid var(--line);
		color: var(--text);
		font-size: 12px;
	}
	.post-tags a:hover {
		background: var(--hi);
	}
	.toc {
		margin: 0 0 32px;
		padding: 14px 16px 12px;
		border: 1px solid var(--line);
		font-size: 14px;
	}
	.toc > p {
		margin: 0 0 8px;
		color: var(--mute);
		font: 11px var(--font-mono);
		letter-spacing: 0.08em;
	}
	.toc-progress {
		display: none;
	}
	.toc ol {
		margin: 0;
		padding: 0;
		list-style: none;
		counter-reset: toc;
	}
	.toc li {
		display: flex;
		gap: 10px;
		padding: 3px 0;
		counter-increment: toc;
	}
	.toc li::before {
		flex: none;
		color: var(--line);
		font: 12px/1.6 var(--font-mono);
		content: counter(toc, decimal-leading-zero);
	}
	.toc a {
		display: inline-block;
		min-height: 24px;
		color: var(--text);
		font-family: var(--font-sans);
	}
	.toc a:hover {
		background: var(--hi);
	}
	.toc a[aria-current='location'] {
		color: var(--acc);
	}
	.prose {
		max-width: 100%;
		color: var(--text);
		font: 17px/1.7 var(--font-sans);
	}
	.prose :global(> *) {
		margin-block: 0 16px;
	}
	.prose :global(h2) {
		margin: 40px 0 10px;
		padding-top: 1px;
		color: var(--ink);
		font: 700 24px/1.25 var(--font-sans);
	}
	.prose :global(h2::before) {
		display: block;
		height: 1.5px;
		margin: 0 0 14px;
		background: linear-gradient(90deg, var(--sig) 20px, var(--line) 20px);
		content: '';
	}
	/* Typography's defaults are light-theme grays, unreadable on the dark sheet. */
	.prose :global(:is(h3, h4, strong, th)) {
		color: var(--ink);
	}
	.prose :global(p) {
		margin-bottom: 16px;
	}
	.prose :global(a) {
		color: var(--ink);
		text-decoration: underline;
		text-decoration-color: var(--sig);
		text-decoration-thickness: 1.5px;
		text-underline-offset: 3px;
	}
	.prose :global(a:hover) {
		background: var(--hi);
	}
	.prose :global(code:not(pre code)) {
		padding: 1px 5px;
		background: var(--mantle);
		color: var(--ink);
		font-family: var(--font-mono);
		font-size: 0.88em;
		font-weight: 400;
	}
	.prose :global(code:not(pre code)::before),
	.prose :global(code:not(pre code)::after) {
		content: none;
	}
	.prose :global(blockquote) {
		margin: 20px 0;
		padding: 6px 12px;
		border-left: 2px solid var(--sig);
		color: var(--mute);
	}
	.prose :global(blockquote p:last-child) {
		margin-bottom: 0;
	}
	.prose :global(ul),
	.prose :global(ol) {
		margin: 0 0 16px;
		padding-left: 1.5em;
	}
	.prose :global(li) {
		padding-left: 0.25em;
	}
	.prose :global(table) {
		width: 100%;
		max-width: 100%;
		table-layout: fixed;
		border-collapse: collapse;
	}
	.prose :global(th),
	.prose :global(td) {
		padding: 4px 8px;
		border: 1px solid var(--line);
		overflow-wrap: anywhere;
	}
	.prose :global(hr) {
		display: none;
	}
	.prose :global(.pele-diagram) {
		position: relative;
		display: block;
		margin: 24px 0;
		padding: 22px 16px 12px;
		border: 1px dashed var(--line);
		counter-increment: figure;
	}
	.prose :global(.pele-diagram figcaption) {
		position: absolute;
		top: -8px;
		left: 12px;
		margin: 0;
		padding: 0 6px;
		background: var(--paper);
		color: var(--line);
		font: 11px/1.2 var(--font-mono);
		letter-spacing: 0.08em;
	}
	.prose :global(.pele-diagram-art) {
		display: flex;
		width: 100%;
		align-items: center;
		justify-content: center;
	}
	.prose :global(.pele-diagram-art .pele) {
		max-width: 100%;
		height: auto;
	}
	.prose :global(.pele-diagram figcaption::before) {
		content: 'FIG. ' counter(figure);
	}
	.prose :global(.pele-diagram .pele) {
		--pele-bg: var(--paper);
		--pele-fg: var(--text);
		--pele-fg-on-light: var(--text);
		--pele-fg-on-dark: var(--paper);
		--pele-muted: var(--mute);
		--pele-line: var(--text);
		--pele-surface: var(--mantle);
		--pele-surface-alt: var(--grid);
		--pele-border: var(--line);
		--pele-accent: var(--line);
		--pele-critical: var(--red);
	}
	.prose :global(.pele-diagram .pele-sequence) {
		--pele-fg: var(--text);
		--pele-line: var(--ink);
		--pele-surface: var(--paper);
		--pele-surface-alt: var(--hi);
		--pele-border: var(--line);
		--pele-radius: 0px;
	}
	.prose :global(.pele-sequence .pele-actor-participant rect) {
		fill: var(--paper);
		stroke: var(--line);
		stroke-width: 1.5px;
	}
	.prose :global(.pele-sequence .pele-actor-participant .pele-label) {
		fill: var(--ink);
		font-weight: 700;
	}
	.prose :global(.pele-sequence .pele-lifeline) {
		stroke: var(--line);
		stroke-dasharray: 6 5;
	}
	.prose :global(.pele-sequence .pele-edges) {
		stroke: var(--ink);
		stroke-width: 1.5px;
	}
	.prose :global(.pele-sequence .pele-edge-labels text) {
		fill: var(--text);
	}
	.prose :global(.pele-sequence .pele-note rect) {
		fill: var(--hi);
		stroke: var(--sig);
		stroke-width: 1.5px;
	}
	.prose :global(.pele-sequence .pele-note .pele-label) {
		fill: var(--acc);
	}
	:global(:root[data-theme='dark'] .pele-diagram .pele:not(.pele-sequence)) {
		--pele-fg: var(--ink);
		--pele-fg-on-light: var(--paper);
		--pele-fg-on-dark: var(--ink);
		--pele-line: var(--ink);
		--pele-surface-alt: var(--mantle);
	}
	@media (prefers-color-scheme: dark) {
		:global(:root:not([data-theme]) .pele-diagram .pele:not(.pele-sequence)) {
			--pele-fg: var(--ink);
			--pele-fg-on-light: var(--paper);
			--pele-fg-on-dark: var(--ink);
			--pele-line: var(--ink);
			--pele-surface-alt: var(--mantle);
		}
	}
	.prose :global(.shiki-light),
	.prose :global(.shiki-dark) {
		position: relative;
		margin: 24px 0;
		min-width: 0;
		overflow-x: auto;
	}
	.prose :global(.shiki-light pre),
	.prose :global(.shiki-dark pre) {
		max-width: 100%;
		overflow-x: auto;
		padding: 16px;
		border-left: 2px solid var(--line);
		border-radius: 0;
		background: var(--mantle) !important;
		font: 13px/1.6 var(--font-mono);
	}
	.prose :global(.shiki-light pre code),
	.prose :global(.shiki-dark pre code) {
		background: transparent;
		font: inherit;
	}
	.prose :global(.shiki-light),
	.prose :global(.shiki-dark) {
		outline: 1px solid transparent;
	}
	.prose :global(.shiki-light)::after,
	.prose :global(.shiki-dark)::after {
		position: absolute;
		inset: 0;
		pointer-events: none;
		border: 1px solid var(--line);
		clip-path: polygon(
			0 0,
			10px 0,
			10px 1px,
			1px 1px,
			1px 10px,
			0 10px,
			0 0,
			100% 0,
			calc(100% - 10px) 0,
			calc(100% - 10px) 1px,
			calc(100% - 1px) 1px,
			calc(100% - 1px) 10px,
			100% 10px,
			100% 0,
			100% 100%,
			calc(100% - 10px) 100%,
			calc(100% - 10px) calc(100% - 1px),
			calc(100% - 1px) calc(100% - 1px),
			calc(100% - 1px) calc(100% - 10px),
			100% calc(100% - 10px),
			100% 100%,
			0 100%,
			10px 100%,
			10px calc(100% - 1px),
			1px calc(100% - 1px),
			1px calc(100% - 10px),
			0 calc(100% - 10px),
			0 100%
		);
		content: '';
	}
	.prose :global(.copy-btn) {
		position: absolute;
		z-index: 1;
		top: 8px;
		right: 8px;
		display: block;
		min-width: 24px;
		min-height: 24px;
		padding: 3px 8px;
		border: 1px solid var(--line);
		background: var(--paper);
		color: var(--text);
		font: 11px var(--font-mono);
		letter-spacing: 0.08em;
	}
	.prose :global(.copy-btn:hover) {
		background: var(--hi);
		border-color: var(--sig);
	}
	.prose :global(.copy-btn.done) {
		background: var(--ok);
		border-color: var(--ok);
		color: var(--on);
	}
	.prose :global(.footnotes) {
		border-left: 2px solid var(--sig);
		padding: 6px 12px;
		font-size: 13px;
	}
	.post-navigation {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
		margin-top: 48px;
		padding-top: 16px;
		border-top: 1px solid var(--line);
	}
	.post-navigation a {
		min-width: 0;
		padding: 12px;
		border: 1px solid var(--grid);
		color: var(--ink);
		font: 15px/1.35 var(--font-sans);
	}
	.post-navigation a:last-child {
		text-align: right;
	}
	.post-navigation a:hover {
		border-color: var(--line);
		background: var(--hi);
	}
	.post-navigation small {
		display: block;
		margin-bottom: 4px;
		color: var(--mute);
		font: 11px var(--font-mono);
		letter-spacing: 0.08em;
	}
	.post-navigation span {
		overflow-wrap: anywhere;
	}
	.related-posts {
		margin-top: 32px;
		padding-top: 16px;
		border-top: 1px solid var(--grid);
		font-family: var(--font-sans);
	}
	.related-posts h2 {
		color: var(--ink);
		font-size: 18px;
	}
	.related-posts ul {
		margin: 8px 0 0;
		padding-left: 20px;
	}
	.related-posts a {
		display: inline-block;
		min-height: 24px;
		color: var(--ink);
		text-decoration: underline;
		text-decoration-color: var(--sig);
	}
	@media (max-width: 639px) {
		.mobile-progress {
			display: block;
		}
		.post-layout {
			grid-template-columns: minmax(0, 1fr);
		}
		.progress-rail {
			display: none;
		}
		.post-article {
			padding: 28px 16px 40px;
		}
		.post-meta {
			margin-bottom: 12px;
		}
		.lede {
			font-size: 17px;
		}
		.prose {
			font-size: 16px;
			overflow-x: clip;
		}
		.post-navigation {
			grid-template-columns: 1fr;
		}
		.post-navigation a:last-child {
			text-align: left;
		}
	}
	@media (min-width: 640px) and (max-width: 1439px) {
		.compact-back {
			display: inline-block;
		}
	}
	@media (min-width: 1440px) {
		.mobile-progress {
			display: none;
		}
		.post-layout {
			grid-template-columns:
				[full-start] minmax(48px, 1fr)
				[toc-start] 248px [toc-end] 72px [wide-start] minmax(0, 200px) [prose-start] minmax(
					0,
					760px
				)
				[prose-end] minmax(0, 200px) [wide-end] 72px [notes-start] 280px [notes-end] minmax(
					48px,
					1fr
				)
				[full-end];
			padding: 72px 0 120px;
		}
		.progress-rail {
			display: none;
		}
		.post-article {
			display: contents;
		}
		.compact-back {
			grid-column: wide-start / wide-end;
			grid-row: 1;
			align-self: start;
		}

		.r {
			grid-column: full;
			display: grid;
			grid-template-columns: subgrid;
		}
		.post-header {
			grid-row: 2;
			margin: 0;
			padding: 0;
			border: 0;
		}
		.header-copy {
			grid-column: wide-start / wide-end;
			margin-bottom: 48px;
			padding-bottom: 40px;
			border-bottom: 1px solid var(--line);
		}
		h1 {
			font-size: 60px;
			line-height: 1.1;
			max-width: min(22ch, 755px);
		}
		.lede {
			max-width: 56ch;
			font-size: 22px;
		}
		.toc {
			position: sticky;
			top: 24px;
			align-self: start;
			grid-column: toc-start;
			grid-row: 3;
			display: grid;
			grid-template-columns: 2px minmax(0, 1fr);
			gap: 0 18px;
			margin: 0;
			padding: 0;
			border: 0;
			font-size: 13px;
		}
		.toc-progress {
			display: block;
		}
		.toc li {
			display: list-item;
			padding: 7px 0;
		}
		.toc li::before {
			content: none;
		}
		.toc a {
			min-height: 0;
			color: var(--mute);
			font-family: inherit;
		}
		.toc > p {
			grid-column: 1 / -1;
			margin: 0 0 12px;
			color: var(--mute);
			font-size: 11px;
			letter-spacing: 0.08em;
		}
		.toc-progress {
			position: relative;
			grid-column: 1;
			grid-row: 3;
			min-height: 100%;
			background: var(--grid);
		}
		.toc-progress span {
			position: absolute;
			inset: 0;
			background: var(--sig);
			transform-origin: top;
		}
		.toc ol {
			grid-column: 2;
			grid-row: 3;
			margin: 0;
			padding: 0;
			list-style: none;
		}
		.toc a[aria-current='location'] {
			color: var(--acc);
		}
		.prose {
			grid-column: full;
			grid-row: 3;
			display: grid;
			grid-template-columns: subgrid;
			max-width: none;
			font-size: 20px;
		}
		.prose > :global(.contents) {
			display: contents;
		}
		.prose :global(.contents > *) {
			grid-column: prose-start / prose-end;
		}
		.prose :global(.shiki-light),
		.prose :global(.shiki-dark) {
			grid-column: wide-start / wide-end;
			width: auto;
			margin-left: 0;
			max-width: none;
		}
		.prose :global(.pele-diagram) {
			/* Same column as code blocks: wide, and never under the sticky contents. */
			grid-column: wide-start / wide-end;
			width: auto;
			margin-left: 0;
			max-width: none;
		}
		.prose :global(.pele-diagram figcaption) {
			position: static;
			margin-top: 10px;
			padding: 0;
			background: transparent;
			font-size: 12px;
			line-height: 1.5;
		}
		.prose :global(.pele-sequence-diagram .pele-diagram-art) {
			width: 100%;
		}
		.prose :global(.pele-sequence-diagram .pele-diagram-art .pele-sequence) {
			width: 100%;
			height: auto;
			max-width: 470px;
		}
		.prose :global(.footnotes) {
			grid-column: notes-start / notes-end;
			margin: 0;
			width: auto;
		}
		.prose :global(h2) {
			font-size: 32px;
		}
		.post-navigation,
		.related-posts {
			grid-column: prose-start;
		}
	}
	@media (min-width: 1440px) and (max-width: 1953px) {
		.post-layout {
			grid-template-columns:
				[full-start] minmax(0, 1fr)
				[toc-start] 248px [toc-end] minmax(0, 1fr)
				[wide-start] minmax(0, 1fr) [prose-start] minmax(0, 760px) [prose-end]
				minmax(0, 1fr) [wide-end] minmax(0, 1fr)
				[notes-start] 280px [notes-end] minmax(0, 1fr)
				[full-end];
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.mobile-progress span,
		.rail-fill,
		.rail-tick span,
		.toc-progress span {
			transition: none;
			scroll-behavior: auto;
		}
	}
</style>
