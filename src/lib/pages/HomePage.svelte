<script lang="ts">
	import { page } from '$app/state';
	import { htmlLang, localeFromPath, localeHref, messages, siteUrl } from '#lib/i18n.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import Rocket from '#lib/components/rocket/Rocket.svelte';
	import type { Post } from '../../routes/writing/type';

	let { data }: { data: { latestPosts: Post[] } } = $props();

	const locale = $derived(localeFromPath(page.url.pathname));
	const t = $derived(messages[locale]);
	const link = (path: string) => localeHref(locale, path);
	const description = $derived(t.home.lede);
	const canonical = $derived(`${siteUrl}${link('/')}`);
	const person = $derived({
		'@type': 'Person',
		'@id': `${siteUrl}/#person`,
		name: 'Mateus Brandt',
		url: canonical,
		jobTitle: t.og.jobTitle,
		sameAs: ['https://github.com/mateuxlucax', 'https://www.linkedin.com/in/mateusbrandt']
	});
	const jsonLd = $derived([
		{
			'@type': 'WebSite',
			name: 'mateux.dev',
			alternateName: 'Mateus Brandt',
			url: canonical,
			inLanguage: htmlLang[locale],
			author: { '@id': `${siteUrl}/#person` }
		},
		person
	]);
</script>

<Seo
	{locale}
	title="Mateus Brandt"
	description={t.home.metaDescription}
	{canonical}
	imageAlt={t.og.siteAlt}
	{jsonLd}
/>

<div class="home">
	<h1 aria-label="Mateus Brandt.">Mateus<br /> Brandt<i>.</i></h1>
	<p class="lede">{description}</p>
	<ul class="latest" aria-label={t.home.latest}>
		{#each data.latestPosts as post (post.slug)}
			<li>
				<a href={link(`/writing/${post.slug}`)}>
					<time datetime={post.date}>{post.date}</time>
					<span>{post.title}</span>
				</a>
			</li>
		{/each}
	</ul>
	<div class="cta-wrap">
		<a class="cta" href={link('/writing')}>{t.home.allWriting} <span aria-hidden="true">→</span></a>
		<nav class="elsewhere" aria-label={t.home.elsewhere}>
			<a href="https://github.com/mateuxlucax" rel="me">GitHub <Icon name="external" /></a>
			<a href="https://www.linkedin.com/in/mateusbrandt" rel="me"
				>LinkedIn <Icon name="external" /></a
			>
		</nav>
	</div>
	<figure class="rocket-figure">
		<Rocket mode="launch" label={t.home.rocketLabel} />
	</figure>
</div>

<style>
	.home {
		display: grid;
		flex: 1;
		grid-template-columns: minmax(0, 1fr) minmax(0, 0.8fr);
		grid-template-rows: 1fr auto auto auto auto 1fr;
		grid-template-areas: '. r' 'n r' 'l r' 'p r' 'c r' '. r';
		column-gap: 32px;
		padding: 56px 32px 40px;
	}

	h1 {
		grid-area: n;
		color: var(--ink);
		font-family: var(--font-mono);
		font-size: clamp(40px, 7vw, 64px);
		font-weight: 700;
		letter-spacing: -0.05em;
		line-height: 0.95;
	}

	h1 i {
		color: var(--sig);
		font-style: normal;
	}

	.lede {
		grid-area: l;
		max-width: 32ch;
		margin: 16px 0 28px;
		font-family: var(--font-sans);
		font-size: 18px;
		line-height: 1.5;
	}

	.latest {
		grid-area: p;
		border-top: 1px solid var(--line);
		background: var(--paper);
	}

	.latest a {
		display: grid;
		grid-template-columns: 100px minmax(0, 1fr);
		gap: 12px;
		padding: 10px 6px;
		border-bottom: 1px solid var(--grid);
		color: var(--ink);
		font-size: 13px;
	}

	.latest time {
		color: var(--mute);
		font-variant-numeric: tabular-nums;
	}

	.latest a:hover {
		background: var(--hi);
	}

	.cta-wrap {
		grid-area: c;
		display: flex;
		flex-wrap: wrap;
		gap: 16px 24px;
		align-items: center;
		margin-top: 28px;
	}

	.elsewhere {
		display: flex;
		gap: 16px;
	}

	.elsewhere a {
		display: inline-flex;
		gap: 4px;
		align-items: center;
		min-height: 24px;
		color: var(--ink);
		font-size: 13px;
		text-decoration: underline;
		text-underline-offset: 4px;
	}

	.elsewhere a:hover {
		background: var(--hi);
	}

	.cta {
		display: inline-block;
		padding: 12px 18px;
		background: var(--sig);
		box-shadow: 4px 4px 0 var(--shd);
		color: var(--on);
		font-size: 13px;
		font-weight: 700;
		letter-spacing: 0.08em;
		transition:
			transform 0.12s,
			box-shadow 0.12s;
	}

	.cta:hover {
		transform: translate(-2px, -2px);
		box-shadow: 6px 6px 0 var(--shd);
	}

	.cta:active {
		transform: translate(4px, 4px);
		box-shadow: 0 0 0 var(--shd);
	}

	.rocket-figure {
		position: relative;
		grid-area: r;
		min-height: 360px;
		overflow: hidden;
	}

	.rocket-figure :global(canvas) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	@media (max-width: 639px) {
		.home {
			grid-template-columns: minmax(0, 1fr) 96px;
			grid-template-rows: none;
			grid-template-areas: 'n r' 'l r' 'p p' 'c c';
			align-content: start;
			column-gap: 8px;
			padding: 32px 16px;
		}

		.lede {
			margin: 12px 0 24px;
			font-size: 16px;
		}

		.latest a {
			grid-template-columns: minmax(0, 1fr);
			gap: 2px;
		}

		.rocket-figure {
			min-height: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.cta {
			transition: none;
		}
	}
</style>
