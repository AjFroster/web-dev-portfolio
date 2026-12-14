# Portfolio rebuild: plan (from plan votes, 2026-12-14)

Source of decisions: `~/Sandbox/portfolio-review/data/plan-votes.json` (24 votes + notes).
Mockups: `design/mockups.html`. 3D assets: `design/assets/ASSETS.md`.

## The concept: "The Send"

One page, dark editorial base (C5), with three layers combined as you asked:

1. **Scoreboard strip (C1).** A thin bar pinned above the header with today's NHL games, live
   scores and Puckline win probabilities — like the score bar on nhl.com.
2. **The Wall (C2).** The main section is a climbing wall. A stickman climber (the "jump stickman"
   idea, re-cast for climbing) dynos hold-to-hold as you scroll. **Every hold is a GitHub repo.**
   Height is time: 2019 school labs and the 2024 course demos are the warm-up boulders at the base
   (your P1 note), and the newest work (Puckline, agent-guild, Ottawa booker) is at the top.
3. **Clean editorial text everywhere else (C5).** Big type, lots of space, one accent colour.

C3 (Guild / character sheet) is **parked**: you said it doesn't capture it yet. Revisit after the
prototype; it could later become the stickman's "stats" panel.

Interpretation to confirm: "jump stickman" = a 2D-style stick figure that jumps (dynos) between
holds, platformer-style. The mockups draw it that way.

## What's in, what's out

| In (voted yes) | Out (voted no) |
| --- | --- |
| Live NHL scores strip + Puckline odds (C1, P3) | Isometric town hero (C4) |
| Climbing wall, stickman, holds = repos (C2) | Real photo (H5): the stickman is the avatar |
| Dark-first, one accent, light toggle (L1) | Case-study write-ups (P2): cards stay short |
| Résumé / email / GitHub / LinkedIn in sticky header (H2) | Build notes, /now page (K4, K5) |
| ⌘K command menu (H4) | "Built with AI agents" section (P4) |
| ~40 repos incl. course demos at the bottom (P1 note) | Small "archive" list (P5): everything is on the wall |
| Live bits: Puckline odds, playable Hearthlands tile (P3) | Numbered sections (L5) |
| Experience timeline from LinkedIn (K2) | Custom domain (E5): stays on netlify.app |
| Off the keyboard: climbing, coaching, kids coding (K3) | Removing all illustrations (L3): stickman art is welcome |
| Skill wall deleted; stack chips per project (K1) | |
| Easter eggs + opt-in sound (L4) | |
| Astro + React islands, AVIF/WebP, SEO, a11y, CI (E1–E4, E6) | |

Not voted, so I've picked defaults (change any): **H1** headline rewrite → yes, using the H6
"day job first" line. **H3** lazy canvas behind HTML → yes (it is the hard invariant).
**L2** display + mono type → yes.

## Page structure (top to bottom)

| # | Section | Notes |
| --- | --- | --- |
| 0 | Scoreboard strip | 36 px, scrolls horizontally, hidden if no games today ("Off day — next game Tue") |
| 1 | Sticky header | AF mark · Wall · Logbook · Off the wall · Résumé · email · GitHub · LinkedIn · ⌘K · theme · sound |
| 2 | Hero | Name + "5 years shipping AI and cloud services. Scrum Master at JSI, Ottawa." Stickman hangs off the hero's last letter |
| 3 | The Wall | Pinned scroll section; holds = repos; hover/focus → card; click → drawer. "List view" toggle shows the same repos as a plain grid |
| 4 | Logbook | Experience as a route log: JSI, Cistel, Carleton, eSight |
| 5 | Off the wall | Climbing, coaching, teaching kids to code; stickman illustrations |
| 6 | Footer | Contact, résumé, "built with Astro + three.js", easter-egg hint |

## Hard rules (the be-delusional bar)

- Name, role, résumé and email render as plain HTML in < 1 s with JS off. 3D never gates content.
- Initial transfer ≤ 300 KB; 3D payload (GLB + three.js) ≤ 600 KB gz, loaded after first paint.
- `prefers-reduced-motion`: wall shows a still render (AVIF) + the list view; stickman doesn't move.
- Every hold is a real `<a>` in the list twin, so keyboard and screen-reader users get all repos.
- Lighthouse mobile ≥ 95 ×4, axe 0 violations, review-rubric 0 flags (rerun `capture.mjs`).

## Data

- **Repos**: generated at build from the GitHub API (`gh api users/AjFroster/repos`) into
  `src/data/repos.json`, merged with a hand-written `repos.meta.json` (category, grade, blurb,
  live URL, hide flag). Height on the wall = first-commit date.
- **Scores**: NHL `api-web.nhle.com/v1/score/now` has no CORS for browsers, so a Netlify Function
  proxies it with a 60 s cache. Puckline probabilities come from its existing static JSON on
  Cloudflare. (Not a GitHub cron: your account's crons run hours late.)
- **Experience**: `src/data/experience.json` from your LinkedIn screenshot.

## Build phases (prototype)

| Phase | Work | Done when |
| --- | --- | --- |
| 0. Design sign-off | These mockups + asset list | You approve or mark up the mockups |
| 1. Foundation | Astro + Tailwind scaffold on a branch, content data files, SEO + a11y baseline, CI (build, Lighthouse, axe) | CI green on a PR |
| 2. Text-first page | Header, hero, list-view wall, logbook, off-the-wall, footer — all static HTML | Page complete with JS off |
| 3. Scoreboard | Netlify Function proxy + strip island | Today's games show; off-day state works |
| 4. Wall greybox | three.js island with greybox GLBs, scroll-pinned camera, holds from repos.json, hover cards | 40 holds clickable at 60 fps on a mid laptop |
| 5. Stickman + polish | Final Blender assets, stickman clips, chalk puff, sound, ⌘K, easter eggs | Weight budget still met |
| 6. Score vs the 100 | Rerun review pipeline, Lighthouse, axe; fix every flag | All proof-bar numbers met |

## Still needed from you

- Approve / mark up the mockups (especially the wall layout and stickman style).
- One measurable outcome per role (users, speed-ups, releases) for the logbook.
- Résumé PDF you're happy to publish.
- Which repos to hide (school labs? `desktop-tutorial`?).
