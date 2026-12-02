<script lang="ts">
	import { htmlLang, locales, siteUrl, type Locale } from '#lib/i18n.ts';

	// Search and link-preview metadata shared by every page: title, description, canonical,
	// Open Graph, Twitter card and JSON-LD. The preview image is built at /og/{locale}/{name}.png.
	type Props = {
		locale: Locale;
		title: string;
		description: string;
		canonical: string;
		/** og:title when it differs from <title>. */
		ogTitle?: string;
		/** A post slug for its own preview card; the site card otherwise. */
		slug?: string;
		imageAlt: string;
		article?: { published: string; tags: string[] };
		jsonLd?: Record<string, unknown>[];
	};
	let { locale, title, description, canonical, ogTitle, slug, imageAlt, article, jsonLd }: Props =
		$props();

	const ogLocale = (value: Locale) => htmlLang[value].replace('-', '_').replace(/^en$/, 'en_US');
	const image = $derived(`${siteUrl}/og/${locale}/${slug ?? 'site'}.png`);
	const shareTitle = $derived(ogTitle ?? title);
	const jsonLdScript = $derived(
		jsonLd?.length
			? `<script type="application/ld+json">${JSON.stringify({
					'@context': 'https://schema.org',
					'@graph': jsonLd
				})
					.replace(/&/g, '\\u0026')
					.replace(/</g, '\\u003c')
					.replace(/>/g, '\\u003e')}</${'script'}>`
			: ''
	);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={canonical} />
	<meta property="og:site_name" content="mateux.dev" />
	<meta property="og:type" content={article ? 'article' : 'website'} />
	<meta property="og:title" content={shareTitle} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={canonical} />
	<meta property="og:locale" content={ogLocale(locale)} />
	{#each locales.filter((other) => other !== locale) as other (other)}
		<meta property="og:locale:alternate" content={ogLocale(other)} />
	{/each}
	<meta property="og:image" content={image} />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={imageAlt} />
	{#if article}
		<meta property="article:published_time" content={article.published} />
		<meta property="article:author" content="Mateus Brandt" />
		{#each article.tags as tag (tag)}
			<meta property="article:tag" content={tag} />
		{/each}
	{/if}
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={shareTitle} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={image} />
	<meta name="twitter:image:alt" content={imageAlt} />
	{#if jsonLdScript}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- JSON-LD, escaped above -->
		{@html jsonLdScript}
	{/if}
</svelte:head>
