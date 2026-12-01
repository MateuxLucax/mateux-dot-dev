<script lang="ts">
	import FeedPage from '#lib/pages/FeedPage.svelte';

	let { data } = $props();
</script>

<FeedPage {data} />
