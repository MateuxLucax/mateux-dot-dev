# AGENTS.md — mateux.dev

Agent-facing instructions for working on this SvelteKit static blog.

---

## Project Overview

A personal website and blog with a drawing-sheet design, built with **SvelteKit**, **Tailwind CSS**, and **Bun**. The entire site is statically generated (fully prerendered) and deployed to **Cloudflare Pages** via `adapter-cloudflare`. The blog uses **MDsveX** to render `.svx` Markdown files with embedded Svelte components and static Pele diagrams.

### Key URLs

- Site: `https://mateux.dev`
- Blog index: `/blog/`
- Posts: `/blog/{slug}/`
- RSS feed: `/blog/rss.xml`
- Portuguese (pt-BR): `/pt/`, `/pt/blog/`, `/pt/blog/{slug}/`, `/pt/sobre/`, `/pt/rss/`, feed `/pt/blog/rss.xml`
- Blog and Portuguese routes use `trailingSlash = 'always'`; `/about` and `/rss` don't. Build every internal link, canonical, alternate, sitemap and feed URL with `localeHref` / `servedPath` from `src/lib/i18n.ts` so it is the exact served URL, never a redirect. `tests/canonical-urls.spec.ts` enforces this.
- Old URLs redirect with 301 via the root `_redirects` file: `/blog/posts/{slug}` (the first blog), and `/writing/...` and `/pt/escrita/...` (the section's name from 2026-12-01 to 2026-12-03). Keep those rules, and keep the feed's Atom `<id>` values as they are (`/blog/posts/{slug}` in English, `/pt/escrita/{slug}` in Portuguese) so readers don't show posts again. Each post published under `/blog/posts` has its own rule pointing at `/blog/{slug}/`, so old links reach the post in one hop. Nothing may redirect a path under `/blog/` or `/pt/blog/`, which are served. The Cloudflare adapter rejects `:placeholder` sources, and `redirectSources()` in `vite.config.ts` builds the worker excludes from `_redirects`.

---

## Languages (English and Portuguese)

English is the default and lives at the root; Portuguese lives under `/pt/` with Portuguese section names and the same post slugs.

- `src/lib/i18n.ts` holds the locales, the EN↔PT path map (`localizePath`, `localeHref`) and all UI strings (`messages.en` / `messages.pt`). Add every new UI string to both.
- Page markup lives once in `src/lib/pages/*Page.svelte`. The EN routes and the `src/routes/pt/` routes are thin wrappers that pass `data` to them; each page reads its locale from the URL.
- Loaders call the locale-aware helpers in `src/lib/server/posts.ts` (`getSvxPosts(locale)`, `getPostDetail(locale, slug)`, ...). Feeds come from `src/lib/server/feed.ts`.
- `app.html` defaults to `<html lang="en">`; `src/hooks.server.ts` swaps it to `pt-BR` under `/pt/`. The root layout adds `hreflang` alternates and the EN/PT switcher, which stores the choice in `localStorage` (`lang`).
- An inline script in `app.html` sends a first visit to the Portuguese page when the device prefers Portuguese. A stored choice always wins; unknown paths are left alone. Keep its section map in sync with `i18n.ts`.
- A new section needs an entry in `sections` in `i18n.ts`, the inline script and the sitemap.

---

## Technology Stack

| Layer               | Tool                                              |
| ------------------- | ------------------------------------------------- |
| Framework           | SvelteKit 3.x with Svelte 5 (runes)               |
| Language            | TypeScript                                        |
| Styling             | Tailwind CSS 4.x + `@tailwindcss/typography`      |
| Runtime             | Bun 1.4.5 or later                                |
| Markdown            | MDsveX (`*.svx` files)                            |
| Diagrams            | Pele                                              |
| Syntax Highlighting | Shiki (catppuccin-mocha / catppuccin-latte)       |
| Adapter             | `@sveltejs/adapter-cloudflare` (Cloudflare Pages) |

---

## Directory Structure

```
src/
├── app.html                    # HTML template and theme initialization
├── app.css                     # Tailwind entrypoint
├── app.d.ts                    # App-level types
├── lib/
│   ├── components/             # Reusable Svelte components
│   │   ├── Icon.svelte         # Shared typed line icons
│   │   ├── ThemeToggle.svelte  # Light/dark theme control
│   │   └── rocket/             # Canvas rocket modes and animation engine
│   ├── i18n.ts                 # Locales, EN↔PT paths and UI strings
│   ├── pages/                  # Page components shared by EN and PT routes
│   ├── posts/                  # Blog post source files (*.svx)
│   │   └── pt/                 # Portuguese translations (same filenames)
│   ├── server/
│   │   ├── feed.ts             # Atom feed per language
│   │   └── posts.ts            # Build-time post loading per language
│   └── utils.ts                # formatDate, isDarkMode, calculateReadingTime, stripFrontmatter
└── routes/
    ├── +layout.svelte          # Root layout (site shell)
    ├── +page.svelte            # Homepage
    ├── +error.svelte           # Branded error pages
    ├── about/                  # About page and build-time tag counts
    ├── rss/                    # Human-readable feed page
    └── blog/
        ├── +page.svelte        # Blog listing
        ├── +page.server.ts     # Build-time post loading for listing
        ├── rss.xml/+server.ts  # RSS/Atom feed endpoint
        ├── api/
        │   ├── posts/+server.ts
        │   └── post/[slug]/+server.ts
        ├── [slug]/
        │   ├── +page.svelte    # Post render page
        │   ├── +page.ts        # Post loader (dynamic import)
        │   ├── +page.server.ts # Prerender entries
        │   └── +layout.ts
        └── type.ts             # Post TypeScript type
    └── pt/                     # Portuguese routes: blog/, sobre/, rss/ (thin wrappers)
```

---

## Component & Coding Patterns

### Svelte 5 Runes (Mandatory)

- Use `$props()` for component props — **never** `export let`.
- Use `$state()` for local mutable state.
- Use `$derived()` for computed values.
- Always add `<script lang="ts">`.

### Design system

- Shared colors are CSS custom properties in `src/app.css` (`--paper`, `--mantle`, `--grid`, `--ink`, `--text`, `--mute`, `--line`, `--sig`, `--acc`, `--hi`, `--on`, `--shd`, `--mauve`, `--ok`, and `--red`) with light, explicit dark, and system dark fallback values. Tailwind color utilities use the matching `color-*` token names.
- Body and prose typography use the self-hosted IBM Plex Sans and its size-adjusted fallback. UI chrome uses IBM Plex Mono and its fallback; use `font-sans` for prose and `font-mono` for labels.
- Use `Icon.svelte` for the shared 24×24 line icons. Pass an icon name from its TypeScript union, and a `label` only when the icon conveys meaning without adjacent text.
- Theme state lives in `document.documentElement.dataset.theme` (`light` or `dark`). Use `ThemeToggle.svelte` for the control and read this attribute before falling back to `prefers-color-scheme`.
- Tailwind's `dark:` variant follows `data-theme` and also supports the no-JavaScript system preference fallback.
- The site uses the drawing-sheet design system throughout. Preserve page content unless the active task explicitly includes a page redesign.

### Static Site Constraints

- This is **fully prerendered**. No server at runtime (Cloudflare Pages serves static assets).
- All dynamic data must be resolved at **build time**.
- Server endpoints (`+server.ts`) must export `prerender = true`.
- Page data loaders (`+page.server.ts`, `+page.ts`) can use `import()` for posts.
- Client-side `fetch()` to internal APIs is acceptable but discouraged when build-time loading is possible.
- Deployed to **Cloudflare Pages** via Git integration on the `main` branch.

---

## Blog Post Authoring

### File Location

All posts live in `src/lib/posts/` as `.svx` files. Each post also needs a Portuguese translation at `src/lib/posts/pt/{slug}.svx`, with the same `slug`, `date` and `tags` and the code blocks left unchanged (`tests/i18n.spec.ts` checks this).

### Filename Convention

The filename (without `.svx`) must match the `slug` in frontmatter.

Example: `search-and-tokenize-portuguese-text-with-rslp.svx` → slug `search-and-tokenize-portuguese-text-with-rslp`.

### Frontmatter Schema

<!-- prettier-ignore -->
```yaml
---
title: "Sentence-case title: capitalize first word and proper nouns only"
slug: "kebab-case-slug-matching-filename"
date: "YYYY-MM-DD"
tags: [kebab-case-tag, another-tag]
description: "One to two sentences summarizing the post."
---
```

**Rules:**

- `title`: Sentence case. Do NOT title-case every word.
- `slug`: Required. Must match filename. In double quotes, as in the example: `tests/i18n.spec.ts` matches `slug: "..."` and `date: "..."` literally.
- `date`: ISO format, in double quotes.
- `tags`: Kebab-case only (e.g., `ci-cd`, `grafana-k6`). No spaces.
- `description`: Required. Used for SEO meta tags and RSS.
- `categories`: **Not implemented.** Do not use.
- `readingTime`: **Auto-computed at build time.** Do not add manually.

### Embedded Components

Posts can embed Svelte components directly. For diagrams, use a fenced `mermaid` block: Pele renders Mermaid syntax into static SVG at build time, and CSS variables provide light and dark themes.

### Code Blocks

- Use fenced code blocks with language tags.
- Ensure the language exists in `vite.config.ts` `langs` array.
- Supported: `javascript`, `typescript`, `java`, `python`, `bash`, `html`, `css`, `json`, `php`, `sql`, `yaml`, `markdown`, `svelte`, `kotlin`, `go`, `dart`, `tsx`, `vue`, `dockerfile`.
- If you need a new language, add it to `vite.config.ts` and rebuild.

---

## Styling Rules

### Tailwind CSS

- Utility-first. No custom CSS files outside component `<style>` blocks.
- Dark mode follows `data-theme='dark'`; `dark:` utilities also support the system preference when JavaScript is unavailable.
- The `prose` class (from `@tailwindcss/typography`) styles article content.
- Custom prose variables are set in `+page.svelte` `<style>` for post pages.

### Syntax Highlighting and Diagram Theme Switching

- Shiki `.shiki-light` and `.shiki-dark` blocks follow `[data-theme='dark']` in `src/routes/+layout.svelte`, with a `prefers-color-scheme: dark` fallback when no theme attribute is set. Preserve both blocks when changing code styles.
- Pele diagram variables are set in `src/routes/blog/[slug]/+page.svelte` for explicit dark theme and the no-JavaScript system fallback. Keep both modes aligned with the design tokens.

---

## SEO & Metadata

### Every page (`Seo.svelte`)

Pages render their metadata through `src/lib/components/Seo.svelte`; don't write `og:` or `twitter:` tags by hand. It sets:

- `<title>`, `<meta name="description">` and `<link rel="canonical">`
- Open Graph: `og:site_name`, `og:type`, `og:title`, `og:description`, `og:url`, `og:locale` and `og:locale:alternate`, and `og:image` with its type, size and alt text
- `twitter:card=summary_large_image` with the same title, description and image
- On posts, `article:published_time`, `article:author` and one `article:tag` per tag
- JSON-LD as one `@graph`: `WebSite` and `Person` on the home page, `ProfilePage` on About, and `BlogPosting` plus `BreadcrumbList` on posts

The home page's meta description is `messages.*.home.metaDescription`, which is longer than the lede, since Google swaps descriptions that are too short for page text. The site chrome (skip link, sheet margins, header and menu) sits inside `div[data-nosnippet]` wrappers, so it never shows up in search snippets.

### Preview images (`/og/{locale}/{slug}.png`)

`src/routes/og/[locale]/[name].png/+server.ts` prerenders a 1200×630 PNG for every post in both languages, from the post's title, description, date, reading time and tags, and one site card per language at `/og/{locale}/site.png`. `src/lib/server/og.ts` lays the card out with Satori (IBM Plex from `@fontsource`, in WOFF, because Satori can't read WOFF2) and rasterises it with `@resvg/resvg-wasm`. A new post gets its cards with no extra step; the slug `site` is reserved. `/og/*` is one worker exclude rule, and `vite.config.ts` rebuilds `_routes.json` so the images don't each take a slot.

### RSS Feed (`/blog/rss.xml`)

Atom-format RSS with all posts. Keep `prerender = true`.

### Sitemap (`/sitemap.xml`)

Should list all static routes and blog posts. Keep `prerender = true`.

---

## Build & Quality Checks

### Required Commands (run before finishing)

```bash
bun run build    # Must pass without errors
bun run check    # Must pass
bun run format   # Must pass
```

---

## Common Pitfalls

1. **Adding `categories` to posts or templates** — not implemented. Will cause runtime errors.
2. **Forgetting `prerender = true`** on new server endpoints — static adapter will fail.
3. **Using `export let`** instead of `$props()` — Svelte 5 runes are enforced.
4. **Title-casing post titles** — use sentence case only.
5. **Adding spaces in tags** — always kebab-case.
6. **Changing the `shiki-light` / `shiki-dark` CSS** in `+layout.svelte` — will break syntax theme switching.
7. **Using runtime Node APIs** (`fs`, `path`, `process`) in client code — static site has no Node runtime.

---

## Testing Standards

### E2E Test Framework

- **Playwright** with `@axe-core/playwright` for accessibility.

### Commands

```bash
bun run test:e2e          # Run against local `vite preview`
bun run test:e2e:ui       # Debug with Playwright UI
```

### Blog Post Tests

- Tests are **parameterized over all `src/lib/posts/*.svx` files** via `tests/utils/posts.ts`.
- Post metadata is parsed at test-time with a zero-dependency frontmatter parser.
- Every post test covers: title, meta tags, canonical, OG, Twitter, JSON-LD, h1, date, reading time, tags, prose content, back-link, Pele SVGs (if present), Shiki theme blocks, copy buttons, and accessibility.
- Pele diagrams are prerendered and tested in both color schemes.

### Accessibility

- `@axe-core/playwright` scans every page in light and dark themes at 390 and 1440 CSS pixels with the WCAG 2.2 AA tags, including contrast; zero violations is the target.
- The rocket animations have no pause control by design; they must show a still frame under `prefers-reduced-motion: reduce`.

### Performance

- Web Vitals collected via Playwright `page.evaluate()` on Performance API.
- Thresholds: FCP < 1.8s, TTFB < 600ms.
- `node scripts/lighthouse.mjs /tmp/mateux-perf/final --assert` audits all pages with three runs in both themes and both mobile and desktop presets. The median must score 100 in each category (performance and accessibility only for 404), with zero CLS and TBT. CI sets `LIGHTHOUSE_RUNS=1` for a faster gate across the same matrix.
- Cloudflare Pages headers omit CSP because the static SvelteKit output contains page-specific inline bootstrapping scripts; a safe policy requires generated per-page hashes rather than a shared permissive policy.

### CI/CD

- `.github/workflows/test.yml` runs on every push/PR to any branch:
  - `check-and-build` job: lint, type-check, build
  - `e2e` job: build + `vite preview` + Playwright tests
  - `lighthouse` job: build + single-run Lighthouse matrix against `vite preview`
- Cloudflare Pages Git integration deploys on push to `main`.

### Branch Protection (Repository Rulesets)

The `main` branch is protected by a Repository Ruleset with the following rules:

- **Require pull request** before merging
- **Require status checks**: `check-and-build` and `e2e` must pass
- **Strict status checks**: branch must be up-to-date with `main`
- **Block force pushes**
- **Block deletions**
- **Require signed commits**
- **Require linear history** (no merge commits)

---

## Development Workflow (Branch + PR Required)

**Every request that changes code MUST create a branch and open a pull request.** No code changes are pushed directly to `main`. This is non-negotiable — the `main` branch is protected and requires PRs.

Branches and PRs follow the [Conventional Branch](https://conventional-branch.github.io) specification, which pairs naturally with [Conventional Commits](https://www.conventionalcommits.org).

### Branch Naming

```
<type>/<kebab-case-description>
```

| Change Type             | Branch Prefix | Commit Prefix | Version Bump |
| ----------------------- | ------------- | ------------- | ------------ |
| New feature             | `feat/`       | `feat:`       | minor        |
| Bug fix                 | `fix/`        | `fix:`        | patch        |
| Urgent production fix   | `hotfix/`     | `fix:`        | patch        |
| Non-code (deps, config) | `chore/`      | `chore:`      | patch        |

**Rules:**

- Lowercase alphanumerics and hyphens only (`a-z`, `0-9`, `-`).
- No consecutive, leading, or trailing hyphens (e.g., `feat/new--login`, `feat/-new-login` are invalid).
- Keep it concise and descriptive (e.g., `fix/header-overflow-on-mobile`).
- Include ticket numbers if applicable (e.g., `feat/issue-123-new-login`).

**Examples:**

- `feat/add-dark-mode-toggle` — new feature
- `fix/header-overflow-on-mobile` — bug fix
- `hotfix/security-patch` — urgent fix
- `chore/update-tailwind-v4` — dependency update

### TDD Cycle

1. **Create a branch** from `main` using the appropriate prefix above:

   ```bash
   git checkout -b <type>/<description>
   ```

2. **Write tests first** — create Playwright tests that describe the desired behavior. Run them and confirm they fail (red).

   ```bash
   bun run test:e2e
   ```

3. **Implement the change** — write the minimal code to make tests pass (green).

4. **Run full quality checks**:

   ```bash
   bun run build    # static build must succeed
   bun run check    # TypeScript + Svelte checks
   bun run format   # Prettier formatting
   bun run test:e2e # all tests must pass
   ```

5. **Bump version** in `package.json` following semantic versioning:
   - `fix:` / `chore:` → patch (e.g., `3.1.0` → `3.1.1`)
   - `feat:` → minor (e.g., `3.1.0` → `3.2.0`)
   - Breaking changes → major (e.g., `3.1.0` → `4.0.0`)

6. **Review** — re-read diffs, ensure no secrets, no unrelated changes, and `AGENTS.md` is updated if conventions changed.

7. **Commit and open PR**:

   ```bash
   git add .
   git commit -m "<type>: descriptive commit message"
   git push -u origin <type>/<description>
   gh pr create --title "<type>: descriptive title" --body "Summary of changes and test coverage"
   ```

   The commit type must match the branch type (e.g., branch `feat/add-x` → commit `feat: add x`).

8. **Wait for CI** — `.github/workflows/test.yml` runs on the PR. Merge only after all checks pass. Cloudflare Pages deploys on push to `main`.

---

## Agent Checklist (Before Finishing)

- [ ] **Branch created** from `main` following [Conventional Branch](https://conventional-branch.github.io) naming (`feat/`, `fix/`, `hotfix/`, `chore/`).
- [ ] **PR opened** against `main` with matching Conventional Commits prefix in title.
- [ ] Changes are minimal and focused.
- [ ] `bun run build` succeeds.
- [ ] `bun run check` shows no new errors in blog-related files.
- [ ] `bun run format` passes.
- [ ] `bun run test:e2e` passes (or new tests added for changed routes).
- [ ] `package.json` version bumped following semantic versioning.
- [ ] Commit type matches branch type (e.g., branch `feat/x` → commit `feat: x`).
- [ ] No secrets or credentials committed.
- [ ] `AGENTS.md` updated if any conventions changed.
