<script lang="ts">
	import { onMount } from 'svelte';
	import { messages, type Locale } from '#lib/i18n.ts';

	interface Props {
		children?: import('svelte').Snippet;
		locale?: Locale;
	}

	let { children, locale = 'en' }: Props = $props();
	let container: HTMLElement;

	onMount(() => {
		if (!container) return;

		const text = messages[locale].code;
		const blocks = container.querySelectorAll<HTMLElement>('.shiki-light, .shiki-dark');

		blocks.forEach((block) => {
			const pre = block.querySelector('pre');
			if (!pre || pre.parentElement?.querySelector('.copy-btn')) return;

			const btn = document.createElement('button');
			btn.className = 'copy-btn';
			btn.textContent = text.copy;
			btn.setAttribute('aria-label', text.label);

			btn.addEventListener('click', async () => {
				const code = pre.textContent || '';
				try {
					await navigator.clipboard.writeText(code);
					btn.classList.add('done');
					btn.textContent = text.copied;
					setTimeout(() => {
						btn.classList.remove('done');
						btn.textContent = text.copy;
					}, 1600);
				} catch {
					btn.textContent = 'ERROR';
					setTimeout(() => {
						btn.textContent = text.copy;
					}, 1600);
				}
			});

			pre.parentElement?.classList.add('relative', 'group');
			pre.parentElement?.appendChild(btn);
		});
	});
</script>

<div bind:this={container} class="contents">
	{@render children?.()}
</div>
