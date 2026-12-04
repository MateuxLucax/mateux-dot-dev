<script lang="ts">
	import BlogPage from '#lib/pages/BlogPage.svelte';

	let { data } = $props();
</script>

<BlogPage {data} />
