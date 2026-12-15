# Andrew Foster — portfolio

Personal site, rebuilt in 2026 as **"The Send"**: a dark editorial page with a live NHL scoreboard
strip and a climbing wall where every hold is one of my GitHub repos. Design docs, mockups and the
Blender greybox assets are in [`design/`](design/) (start with [`design/PLAN.md`](design/PLAN.md)).

Live: https://ajf-web-portfolio.netlify.app

## Stack

Astro 7 (static HTML, islands later for the 3D wall), Tailwind CSS 4, self-hosted variable fonts.
Deployed on Netlify (`netlify.toml`).

## Develop

```bash
npm install
npm run dev        # http://127.0.0.1:5740
```

| Script | What it does |
| --- | --- |
| `npm run build` | Static build into `dist/` |
| `npm run check` | Astro + TypeScript type check |
| `npm test` | Vitest: wall data rules (every public repo classified, grades, ordering) |
| `npm run test:a11y` | Playwright on the built site: axe (dark + light), no-JS render, SEO tags, skip link, theme toggle |
| `npx lhci autorun` | Lighthouse mobile, median of 3: ≥ 95 in all four categories, ≤ 300 KB total |
| `npm run repos` | Refresh `src/data/repos.json` from the GitHub API (`GITHUB_TOKEN=$(gh auth token)` avoids rate limits) |

## Data

- `src/data/repos.json`: snapshot of public repos (generated).
- `src/data/repos.meta.json`: hand-written category, grade, blurb and links per repo; private repos are
  listed here by hand and never link to code. A new public repo fails `npm test` until it has an entry.
- `src/data/experience.json`, `src/data/site.ts`: work history and personal links.

CI (`.github/workflows/ci.yml`) runs all of the above on every pull request.
