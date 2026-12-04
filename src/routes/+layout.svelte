<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount, tick } from 'svelte';
	import '../app.css';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import {
		htmlLang,
		localeFromPath,
		localeHref,
		localizePath,
		servedPath,
		messages,
		siteUrl,
		type Locale
	} from '#lib/i18n.ts';

	let { children } = $props();
	let menuOpen = $state(false);
	let menuButton: HTMLButtonElement;
	let previousOverflow = '';
	const columns = ['1', '2', '3', '4', '5', '6'];
	const rows = ['A', 'B', 'C', 'D'];
	const locale = $derived(localeFromPath(page.url.pathname));
	const t = $derived(messages[locale]);
	const otherLocale: Locale = $derived(locale === 'en' ? 'pt' : 'en');
	const navigation = $derived(
		(['home', 'writing', 'about', 'rss'] as const).map((key) => ({
			label: t.nav[key],
			short: t.navShort[key],
			href: localeHref(locale, { home: '/', writing: '/blog', about: '/about', rss: '/rss' }[key])
		}))
	);
	// Error pages have no twin, so they get no alternates and the switcher goes home.
	const twins = $derived(
		page.error
			? null
			: {
					en: localizePath(page.url.pathname, 'en'),
					pt: localizePath(page.url.pathname, 'pt')
				}
	);
	const switchHref = $derived(
		twins?.[otherLocale] ? servedPath(twins[otherLocale]) : localeHref(otherLocale, '/')
	);
	function isCurrent(href: string) {
		const path = page.url.pathname;
		if (href === '/' || href === '/pt/') return path === href || path === href.replace(/\/$/, '');
		const section = href.replace(/\/$/, '');
		return path === section || path.startsWith(`${section}/`);
	}
	function rememberLanguage(choice: Locale) {
		try {
			localStorage.setItem('lang', choice);
		} catch {
			// Without storage the device language decides on the next visit.
		}
	}
	$effect(() => {
		document.documentElement.lang = htmlLang[locale];
	});

	async function setMenu(open: boolean, restoreFocus = false) {
		menuOpen = open;
		if (open) {
			previousOverflow = document.body.style.overflow;
			document.body.style.overflow = 'hidden';
			await tick();
			document.querySelector<HTMLAnchorElement>('#mobile-menu a')?.focus();
		} else {
			document.body.style.overflow = previousOverflow;
			if (restoreFocus) menuButton?.focus();
		}
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && menuOpen) {
			event.preventDefault();
			void setMenu(false, true);
		} else if (event.key === 'Tab' && menuOpen) {
			const controls = [
				menuButton,
				...document.querySelectorAll<HTMLAnchorElement>('#mobile-menu a')
			];
			const index = controls.indexOf(document.activeElement as HTMLButtonElement);
			if (event.shiftKey && index <= 0) {
				event.preventDefault();
				controls[controls.length - 1]?.focus();
			} else if (!event.shiftKey && (index === -1 || index === controls.length - 1)) {
				event.preventDefault();
				controls[0]?.focus();
			}
		}
	}

	onMount(() => {
		// Scroll keyboard focus out from under the sticky bar. Mouse clicks are left alone, and so
		// is <main> itself: it is focusable (tabindex="-1", the skip link's target), so a click on
		// any non-interactive spot focuses it, and revealing its top would jump to the page top.
		const revealTarget = (target: EventTarget | null) => {
			if (!(target instanceof HTMLElement) || target.id === 'main' || !target.closest('main'))
				return;
			if (!target.matches(':focus-visible')) return;
			requestAnimationFrame(() => {
				if (document.activeElement !== target) return;
				const bar = document.querySelector<HTMLElement>('.bar');
				if (!bar) return;
				const top = target.getBoundingClientRect().top;
				const bottom = bar.getBoundingClientRect().bottom;
				if (top < bottom) window.scrollBy({ top: top - bottom - 8, behavior: 'instant' });
			});
		};
		const revealFocused = (event: FocusEvent) => revealTarget(event.target);
		window.addEventListener('keydown', handleKeydown);
		document.addEventListener('focusin', revealFocused);
		revealTarget(document.activeElement);
		return () => {
			window.removeEventListener('keydown', handleKeydown);
			document.removeEventListener('focusin', revealFocused);
			document.body.style.overflow = previousOverflow;
		};
	});

	afterNavigate(() => {
		if (menuOpen) void setMenu(false);
	});
</script>

<svelte:head>
	{#if twins?.en && twins.pt}
		<link rel="alternate" hreflang="en" href={`${siteUrl}${servedPath(twins.en)}`} />
		<link rel="alternate" hreflang="pt-BR" href={`${siteUrl}${servedPath(twins.pt)}`} />
		<link rel="alternate" hreflang="x-default" href={`${siteUrl}${servedPath(twins.en)}`} />
	{/if}
	<link
		rel="alternate"
		type="application/atom+xml"
		title={t.feed.feedTitle}
		href={localeHref(locale, '/blog/rss.xml')}
	/>
</svelte:head>

<!-- data-nosnippet keeps the site chrome out of search result snippets; Google reads it
	only on div, span and section, hence the display: contents wrappers. -->
<div class="contents" data-nosnippet><a class="skip-link" href="#main">{t.skip}</a></div>
<div class="mat">
	<div class="sheet">
		<div class="zone-top" aria-hidden="true" data-nosnippet>
			{#each columns as column (column)}<span>{column}</span>{/each}
		</div>
		<div class="zone-left" aria-hidden="true" data-nosnippet>
			{#each rows as row (row)}<span>{row}</span>{/each}
		</div>
		<div class="contents" data-nosnippet>
			<header class="bar">
				<a class="brand" href={localeHref(locale, '/')}>MATEUX.DEV</a>
				<div class="bar-right">
					<nav class="main-nav" aria-label={t.mainNav}>
						{#each navigation as item (item.href)}
							<a href={item.href} aria-current={isCurrent(item.href) ? 'page' : undefined}
								>{item.short}</a
							>
						{/each}
					</nav>
					<div class="bar-actions">
						<a
							class="language-switch"
							href={switchHref}
							hreflang={htmlLang[otherLocale]}
							data-sveltekit-reload
							onclick={() => rememberLanguage(otherLocale)}
							>{t.language.short}<span class="sr-only" lang={htmlLang[otherLocale]}>
								· {t.language.switchTo}</span
							></a
						>
						<ThemeToggle label={t.theme.label} />
						<button
							class="menu-button"
							bind:this={menuButton}
							aria-label={menuOpen ? t.closeMenu : t.menu}
							aria-expanded={menuOpen}
							aria-controls="mobile-menu"
							onclick={() => void setMenu(!menuOpen)}
							>{menuOpen ? t.closeButton : t.menuButton}</button
						>
					</div>
				</div>
			</header>
			{#if menuOpen}
				<nav class="mobile-menu" id="mobile-menu" aria-label={t.menu}>
					<div class="mobile-links">
						{#each navigation as item (item.href)}
							<a
								href={item.href}
								aria-current={isCurrent(item.href) ? 'page' : undefined}
								onclick={() => void setMenu(false)}>{item.label}</a
							>
						{/each}
					</div>
				</nav>
			{/if}
		</div>
		<main id="main" tabindex="-1" inert={menuOpen}>{@render children?.()}</main>
	</div>
</div>

<style>
	:global(*) {
		box-sizing: border-box;
	}

	:global(html),
	:global(body) {
		min-height: 100%;
		margin: 0;
		background: var(--paper);
	}

	:global(html) {
		scroll-padding-top: 6rem;
	}

	:global(body) {
		color: var(--text);
		font-family: var(--font-mono);
		font-size: 14px;
		line-height: 1.5;
		-webkit-font-smoothing: antialiased;
	}

	:global(button),
	:global(a) {
		font: inherit;
	}

	:global(a) {
		color: inherit;
		text-decoration: none;
	}

	:global(:focus-visible) {
		outline: 2px solid var(--line);
		outline-offset: 3px;
	}

	.mat {
		display: flow-root;
		min-height: 100dvh;
		background-color: var(--paper);
		background-image:
			linear-gradient(rgba(30, 102, 245, 0.1) 1px, transparent 1px),
			linear-gradient(90deg, rgba(30, 102, 245, 0.1) 1px, transparent 1px),
			linear-gradient(var(--grid) 1px, transparent 1px),
			linear-gradient(90deg, var(--grid) 1px, transparent 1px);
		background-size:
			80px 80px,
			80px 80px,
			16px 16px,
			16px 16px;
		background-position: center top;
	}

	:global(:root[data-theme='dark']) .mat {
		background-image:
			linear-gradient(rgba(137, 180, 250, 0.1) 1px, transparent 1px),
			linear-gradient(90deg, rgba(137, 180, 250, 0.1) 1px, transparent 1px),
			linear-gradient(var(--grid) 1px, transparent 1px),
			linear-gradient(90deg, var(--grid) 1px, transparent 1px);
	}

	.sheet {
		position: relative;
		display: flex;
		flex-direction: column;
		width: calc(100% - 24px);
		max-width: 2560px;
		min-height: calc(100dvh - 24px);
		margin: 12px auto;
		border: 1.5px solid var(--line);
		background-color: var(--paper);
		background-image:
			linear-gradient(var(--grid) 1px, transparent 1px),
			linear-gradient(90deg, var(--grid) 1px, transparent 1px);
		background-size: 16px 16px;
	}

	.zone-top,
	.zone-left {
		position: absolute;
		z-index: 1;
		display: flex;
		justify-content: space-around;
		color: var(--line);
		font-size: 10px;
		pointer-events: none;
	}

	.zone-top {
		top: -13px;
		left: 0;
		right: 0;
	}

	.zone-left {
		top: 0;
		left: -10px;
		height: min(100%, 100vh);
		flex-direction: column;
	}

	.skip-link {
		position: fixed;
		z-index: 20;
		top: 8px;
		left: 8px;
		transform: translateY(-160%);
		padding: 8px 12px;
		background: var(--paper);
		color: var(--ink);
		border: 1px solid var(--line);
	}

	.skip-link:focus {
		transform: translateY(0);
	}

	.bar {
		position: sticky;
		top: 0;
		z-index: 5;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding: 12px 16px;
		border-bottom: 1px solid var(--line);
		background: var(--paper);
		font-size: 12px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.brand {
		color: var(--ink);
		font-weight: 700;
	}

	.bar-right,
	.main-nav,
	.bar-actions {
		display: flex;
		align-items: center;
		gap: 20px;
	}

	.bar-right {
		margin-left: auto;
	}

	.language-switch {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 28px;
		min-height: 24px;
		padding: 2px 6px;
		border: 1px solid var(--line);
		color: var(--mute);
	}

	.language-switch:hover {
		background: var(--hi);
		color: var(--ink);
	}

	.main-nav a {
		padding-bottom: 1px;
		border-bottom: 1.5px solid transparent;
		color: var(--mute);
	}

	.main-nav a:hover {
		border-color: var(--line);
		color: var(--ink);
	}

	.main-nav a[aria-current='page'] {
		border-color: var(--acc);
		color: var(--acc);
	}

	.mobile-links a[aria-current='page'] {
		color: var(--acc);
	}

	.menu-button {
		display: none;
		padding: 5px 10px;
		border: 1px solid var(--line);
		background: transparent;
		color: var(--ink);
		font-size: 12px;
		letter-spacing: 0.08em;
		cursor: pointer;
	}

	.menu-button:hover {
		background: var(--hi);
	}

	.mobile-menu {
		position: fixed;
		z-index: 4;
		top: 68px;
		right: 13.5px;
		bottom: 13.5px;
		left: 13.5px;
		display: flex;
		flex-direction: column;
		padding-top: 8px;
		background-color: var(--paper);
	}

	.mobile-links {
		display: flex;
		flex-direction: column;
	}

	.mobile-links a {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 18px 16px;
		border-bottom: 1px solid var(--grid);
		color: var(--ink);
		font-size: 28px;
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1;
	}

	.mobile-links a::after {
		content: '→';
		color: var(--line);
		font-size: 14px;
		font-weight: 400;
	}

	.mobile-links a:hover {
		background: var(--hi);
	}

	#main {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		flex: 1;
	}

	:global(.shiki-dark) {
		display: none;
	}

	:global(.shiki-light) {
		display: block;
	}

	:global(:root[data-theme='dark'] .shiki-dark) {
		display: block;
	}

	:global(:root[data-theme='dark'] .shiki-light) {
		display: none;
	}

	@media (prefers-color-scheme: dark) {
		:global(:root:not([data-theme]) .shiki-dark) {
			display: block;
		}

		:global(:root:not([data-theme]) .shiki-light) {
			display: none;
		}

		:global(:root:not([data-theme])) .mat {
			background-image:
				linear-gradient(rgba(137, 180, 250, 0.1) 1px, transparent 1px),
				linear-gradient(90deg, rgba(137, 180, 250, 0.1) 1px, transparent 1px),
				linear-gradient(var(--grid) 1px, transparent 1px),
				linear-gradient(90deg, var(--grid) 1px, transparent 1px);
		}
	}

	@media (max-width: 639px) {
		.zone-top,
		.zone-left,
		.main-nav {
			display: none;
		}

		.menu-button {
			display: block;
		}
	}
</style>
