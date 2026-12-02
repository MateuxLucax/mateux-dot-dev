# mateux.dev

![SvelteKit](https://img.shields.io/badge/sveltekit-%23ff3e00.svg?style=for-the-badge&logo=svelte&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/tailwindcss-%2338B2D6.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-%23000000.svg?style=for-the-badge&logo=bun&logoColor=white)
![Cloudflare Pages](https://img.shields.io/badge/Cloudflare%20Pages-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)

Source for [mateux.dev](https://mateux.dev), my personal site and blog. It's styled as an engineering drawing sheet: a blueprint grid, Plex type and a wireframe rocket drawn live on a canvas. The site is fully static, in English and Brazilian Portuguese, and every page is built ahead of time.

![Home page: name, latest posts and the wireframe rocket](docs/screenshots/home.png)

| Writing (dark)                                                                             | Post, Portuguese, mobile                                                                             |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| ![Writing list with a cumulative post chart and tag filters](docs/screenshots/writing.png) | ![A Portuguese post on a phone with its Sumário (contents) box](docs/screenshots/post-pt-mobile.png) |

## How it works

Everything is resolved at build time. `vite build` prerenders every route to HTML, and Cloudflare Pages serves those files. Nothing runs on a server to render pages.

### How a post becomes a page

Posts are Markdown files with frontmatter in [`src/lib/posts/`](src/lib/posts), and Portuguese translations with the same file names live in [`src/lib/posts/pt/`](src/lib/posts/pt). At build time:

1. **[MDsveX](https://mdsvex.pngwn.io)** compiles each `.svx` file into a Svelte component, so a post can embed components if it needs to.
2. **Code blocks** are highlighted by **[Shiki](https://shiki.style)** twice: once in Catppuccin Latte and once in Mocha. CSS shows the one that matches the theme, so switching themes never re-renders anything. Light-theme token colours are darkened to keep 4.5:1 contrast on the code background (`accessibleLightSyntax` in [`vite.config.ts`](vite.config.ts)).
3. **Mermaid diagrams** (` ```mermaid ` blocks) are rendered to static SVG by **[Pele](https://www.npmjs.com/package/pele)** and wrapped in a numbered `FIG.` frame. They take their colours from CSS variables, so they follow the theme with no JavaScript and nothing to load in the browser.
4. **Headings**: a remark plugin gives every `##` heading a stable `section-…` id. [`src/lib/server/posts.ts`](src/lib/server/posts.ts) reads the same headings to build the Contents list. It also computes reading time, the previous/next posts and related posts (by shared tags).
5. **The post page** ([`src/lib/pages/PostPage.svelte`](src/lib/pages/PostPage.svelte)) lays it all out. At 1440px and wider, a sticky Contents column sits beside the text. Below that width, the same list appears as a numbered box above the article, and a progress rail runs down the left edge: click a tick to jump to its section, or hover it to see the title.

| Wide screen: sticky Contents column                                                     | Narrower: progress rail and a build-time diagram                                                                                          |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| ![A post at 1600px with the Contents column beside the text](docs/screenshots/post.png) | ![A sequence diagram rendered at build time inside a FIG. 1 frame, with the progress rail on the left](docs/screenshots/post-diagram.png) |

Each post page also ships its SEO metadata: canonical URL, Open Graph, a large Twitter card, `hreflang` alternates and `BlogPosting` and `BreadcrumbList` JSON-LD.

**Preview cards.** Every post gets a 1200×630 PNG per language, drawn at build time from its title, description, date, reading time and tags. [Satori](https://github.com/vercel/satori) lays it out as a small drawing sheet and [resvg](https://github.com/yisibl/resvg-js) rasterises it ([`src/lib/server/og.ts`](src/lib/server/og.ts)). That's the image WhatsApp, Slack, LinkedIn and X show when a post is shared.

![The preview card generated for a post](docs/screenshots/og-card.png)

### Languages

English lives at the root. Portuguese lives under `/pt/`, using Portuguese section names and the same slugs:

| English            | Português             |
| ------------------ | --------------------- |
| `/`                | `/pt/`                |
| `/writing/`        | `/pt/escrita/`        |
| `/writing/{slug}/` | `/pt/escrita/{slug}/` |
| `/about`           | `/pt/sobre/`          |
| `/rss`             | `/pt/rss/`            |

Page markup lives once in [`src/lib/pages/`](src/lib/pages); the routes for both languages are thin wrappers around it. UI strings and the path map are in [`src/lib/i18n.ts`](src/lib/i18n.ts). On a first visit, a small inline script sends Portuguese-preferring browsers to the Portuguese page. The `PT` / `EN` switcher remembers your choice, and that choice always wins.

### Feeds, sitemap and redirects

- Atom feeds: [`/writing/rss.xml`](https://mateux.dev/writing/rss.xml) and [`/pt/escrita/rss.xml`](https://mateux.dev/pt/escrita/rss.xml).
- [`/sitemap.xml`](https://mateux.dev/sitemap.xml) lists every page in both languages. Every canonical URL, alternate, sitemap entry and feed link is the exact URL a page is served at, with no redirect hop (`servedPath` in `i18n.ts`).
- The old `/blog/…` URLs 301 to `/writing/…` through [`_redirects`](_redirects). Feed entry ids keep the old URLs, so feed readers don't show posts twice.

### The rocket

The rocket is a 3D wireframe drawn on a 2D canvas, with no WebGL ([`src/lib/components/rocket/engine.ts`](src/lib/components/rocket/engine.ts)). Hidden lines fade by the surface normal instead of popping in and out, and outlines are solved per profile station. The home page shows a climb, About an exploded view, and 404 a tumble. With reduced motion turned on, each one is a still frame.

![About page with the exploded rocket](docs/screenshots/about.png)

## Stack

| Layer     | Tool                                                                       |
| --------- | -------------------------------------------------------------------------- |
| Framework | [SvelteKit](https://svelte.dev/docs/kit) with Svelte 5 runes, TypeScript   |
| Styling   | [Tailwind CSS 4](https://tailwindcss.com) and CSS custom properties        |
| Content   | MDsveX, Shiki, Pele                                                        |
| Runtime   | [Bun](https://bun.sh)                                                      |
| Hosting   | Cloudflare Pages via `@sveltejs/adapter-cloudflare`, deployed from `main`  |
| Tests     | Playwright and axe-core, on 2 desktop and 2 mobile profiles; Lighthouse CI |

## Run it locally

You need [Bun](https://bun.sh).

```bash
git clone https://github.com/MateuxLucax/mateux-dot-dev.git && cd mateux-dot-dev
```

```bash
bun install
```

```bash
bun run dev
```

Then open http://localhost:5173.

## Build and test

```bash
bun run build
```

This writes the static site and Cloudflare config to `.svelte-kit/cloudflare`.

```bash
bun run check
```

```bash
bun run lint
```

With a build served by `bun run preview`, run the end-to-end suite against it:

```bash
PLAYWRIGHT_BASE_URL=http://localhost:4173 bun run test:e2e
```

CI ([`.github/workflows/test.yml`](.github/workflows/test.yml)) runs type checks, the build, the Playwright suite (with accessibility scans in light and dark mode) and a Lighthouse audit of every page. Pull requests into `main` need `check-and-build` and `e2e` to pass. See [`AGENTS.md`](AGENTS.md) for conventions and the post frontmatter format.

## License

GNU General Public License v3.0. See [LICENSE](LICENSE).
