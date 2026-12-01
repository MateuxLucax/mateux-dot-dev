<script>
	let { children } = $props();
</script>

<svelte:head>
	<link
		rel="alternate"
		type="application/atom+xml"
		title="mateux.dev blog"
		href="/writing/rss.xml"
	/>
</svelte:head>

{@render children()}
