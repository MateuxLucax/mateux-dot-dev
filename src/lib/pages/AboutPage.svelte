<script lang="ts">
	import { page } from '$app/state';
	import { localeFromPath, localeHref, messages, siteUrl } from '#lib/i18n.ts';
	import type { Post } from '../../routes/writing/type';
	import Icon from '#lib/components/Icon.svelte';
	import Rocket from '#lib/components/rocket/Rocket.svelte';
	let { data }: { data: { featured: Post[] } } = $props();
	const locale = $derived(localeFromPath(page.url.pathname));
	const t = $derived(messages[locale]);
	const link = (path: string) => localeHref(locale, path);
	const description = $derived(t.about.description);
	const canonical = $derived(`${siteUrl}${link('/about')}`);
	const title = $derived(`${t.about.title} · Mateus Brandt`);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={canonical} />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={canonical} />
	<meta name="twitter:card" content="summary" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
</svelte:head>

<div class="about">
	<div class="columns">
		<div class="lead-column">
			<h1>{t.about.title}<i>.</i></h1>
			<p class="lede">{t.about.lede}</p>
			<section>
				<h2>{t.about.takenApart}</h2>
				<p class="intro">
					{t.about.intro}
				</p>
				<div class="posts">
					{#each data.featured as post (post.slug)}
						<a href={link(`/writing/${post.slug}`)}
							><span class="tags">{post.tags.slice(0, 2).join(' · ')}</span><strong
								>{post.title}</strong
							></a
						>
					{/each}
				</div>
				<a class="all" href={link('/writing')}>{t.about.allWriting}</a>
			</section>
		</div>
		<aside class="side">
			<figure class="photo"><Rocket mode="exploded" label={t.about.rocketLabel} /></figure>
			<p>{t.about.bio}</p>
			<p>{t.about.bioRest}</p>
			<nav class="elsewhere" aria-label={t.home.elsewhere}>
				<a href="https://github.com/mateuxlucax" rel="me">GitHub <Icon name="external" /></a>
				<a href="https://www.linkedin.com/in/mateusbrandt" rel="me"
					>LinkedIn <Icon name="external" /></a
				>
				<a href={link('/rss')}>RSS <Icon name="rss" /></a>
			</nav>
		</aside>
	</div>
</div>

<style>
	.about {
		flex: 1;
		width: 100%;
		padding: 64px 32px 80px;
	}
	h1 {
		color: var(--ink);
		font: 700 clamp(36px, 6vw, 56px)/0.95 var(--font-mono);
		letter-spacing: -0.05em;
	}
	h1 i {
		color: var(--sig);
		font-style: normal;
	}
	.lede {
		max-width: 28ch;
		margin: 36px 0;
		color: var(--ink);
		font: 400 clamp(24px, 3vw, 36px)/1.3 var(--font-sans);
	}
	.columns {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
		gap: 64px;
	}
	h2 {
		color: var(--ink);
		font: 700 18px var(--font-mono);
	}
	.intro,
	.side p {
		margin: 20px 0;
		color: var(--text);
		font: 16px/1.7 var(--font-sans);
	}
	.posts {
		margin-top: 32px;
		border-top: 1px solid var(--line);
	}
	.posts a {
		display: grid;
		grid-template-columns: 130px minmax(0, 1fr);
		gap: 18px;
		align-items: start;
		padding: 22px 6px;
		border-bottom: 1px solid var(--grid);
		color: var(--ink);
	}
	.posts a:hover,
	.elsewhere a:hover {
		background: var(--hi);
	}
	.tags {
		color: var(--mute);
		font: 12px/1.5 var(--font-mono);
		overflow-wrap: anywhere;
	}
	.posts strong {
		font: 700 17px/1.5 var(--font-sans);
	}
	.all {
		display: inline-block;
		margin-top: 24px;
		color: var(--ink);
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	.photo {
		position: relative;
		aspect-ratio: 4 / 5;
		border: 1.5px solid var(--line);
		background: var(--paper);
	}
	.photo :global(canvas) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.elsewhere {
		display: flex;
		flex-wrap: wrap;
		gap: 16px;
	}
	.elsewhere a {
		display: inline-flex;
		gap: 4px;
		align-items: center;
		color: var(--ink);
		font: 13px var(--font-mono);
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	@media (max-width: 700px) {
		.about {
			padding: 36px 16px 48px;
		}
		.columns {
			grid-template-columns: minmax(0, 1fr);
			gap: 42px;
		}
		.posts a {
			grid-template-columns: minmax(0, 1fr);
		}
		.tags {
			grid-column: 1 / -1;
		}
	}
</style>
