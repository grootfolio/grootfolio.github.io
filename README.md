# ImGroot — Interactive 3D Portfolio

**Live site:** [https://grootfolio.github.io](https://grootfolio.github.io)

An interactive 3D room portfolio built with **Three.js**, **GSAP** and a **Blender**-made room model (`public/portfolio_room.glb`). No build step — plain HTML, CSS and ES modules served as a static site.

- Click the **PORTFOLIO** sign on the shelf → opens the panel: **About Me**, **Experience**, **Projects**.
- Click the **3D Discord sign** next to it (blue rounded plaque + raised white mascot) → opens the Discord profile (`discord.com/users/1335545431702245438`).
- Click props (mug, rubik's cube, skateboard, book, cactus, backpack, pokeball) → they jump; the chair spins.
- Orbit the room with mouse or touch; the wall board reads **ImGroot / Developer**.

## Tech stack

| Layer | Used |
|---|---|
| 3D rendering | [Three.js](https://threejs.org/) 0.166.0 (ES modules via CDN import map) — `GLTFLoader`, `OrbitControls`, `RoundedBoxGeometry` |
| Animation | [GSAP](https://gsap.com/) 3.12.7 (CDN) |
| 3D model | Blender export → `public/portfolio_room.glb` |
| UI | HTML / CSS / vanilla JavaScript (ES modules) |
| Fonts | Google Fonts: Jersey 15, Montserrat, Pixelify Sans, Sono |
| Local preview | `serve.mjs` — zero-dependency Node static server |
| Hosting | GitHub Pages via GitHub Actions (`.github/workflows/pages.yml`) |

## Run locally

The page uses ES modules and `fetch()` for the 3D model, so it must be served over `http://` — double-clicking `index.html` will **not** work (browsers block module scripts on `file://`).

```bash
node serve.mjs          # → http://localhost:5173
# optional: PORT=8080 node serve.mjs
```

No Node? Any static server works, e.g. `python -m http.server 8000` or `npx serve .`.

Needs internet on first load: Three.js, GSAP and the fonts come from CDNs.

Run the same pre-deploy check CI runs:

```bash
node scripts/verify.mjs
```

## Deployment (GitHub Pages)

- **Repo:** `grootfolio/grootfolio.github.io` (public) — org `grootfolio`
- **Live URL:** `https://grootfolio.github.io/` (org user site, served from the repo root — no `basePath`)
- **Workflow:** `.github/workflows/pages.yml` — runs on every push to `main` (and manually via **Actions → Deploy to GitHub Pages → Run workflow**):
  1. **Build** — `node scripts/verify.mjs` (required files, JS syntax, every local `./` asset resolves), then stages `_site/` (`index.html`, `style.css`, `main.js`, `public/`, `.nojekyll`), `actions/configure-pages`, `actions/upload-pages-artifact`.
  2. **Deploy** — `actions/deploy-pages`, environment `github-pages`.

No Next.js/package.json — this is a static site, so there is no bundler step and no `basePath` to configure. Pages source is set to **GitHub Actions** (`build_type: workflow`).

## Where to edit what

Everything personal lives in **`index.html`** — each block is marked with an `<!-- ==== … EDIT HERE ==== -->` comment. Open the file and search for `EDIT`.

| What | Where | Notes |
|---|---|---|
| **Browser tab / SEO** | `index.html` lines 6–14 | meta description, author, `<title>` |
| **Welcome popup** | `index.html` lines 29–37 (`#welcome`) | "Welcome to ImGroot's digital office!" is on line 34 |
| **About Me** | `index.html` lines 45–57 (`#about-me`) | Name (ImGroot), Discord (linked `ImGroot`), Age (16), Location (Cambodia), Languages Spoken (English) — all live; Occupation and short bio were removed |
| **Experience** | `index.html` lines 59–100 (`#work-experience`) | 5 entries, newest first: **Shine External** (Support Staff, 2.3k members, Current), **Axis External** (Support Staff, 11k members, Current), then past roles: Ronix Hub (Support Staff, 894k, link `https://discord.gg/ronix`), Munchen Key Hub (Manager, ~3k), Zorara (Support Staff). Copy one whole `<div class="experience-item">…</div>` block to add another |
| **Projects** | `index.html` lines 102–129 (`#projects`) | One card: the **To Be Continued** taped card (lines 119–127). A ready-made `<div class="project-card">` template is in the comment on lines 103–115 — uncomment/copy it and drop a screenshot in `public/` to add a real project |
| **To Be Continued card / tape** | `style.css` lines 239–308 (mobile tweak at 354) | `.project-card--soon`, `.tape`, blink animation, `--color-tape` / `--color-tape-dark` in `:root` |
| **Discord sign — link** | `main.js` lines 6–9 (`LINKS`) | Clicking the shelf tile opens `LINKS.discord` |
| **Discord sign — 3D model** | `main.js` lines 97–195 | `DISCORD_LOGO_PX` (lines 97–116) is the mascot outline traced from the logo. `SIGN_MOUNT` (lines 118–126) holds the shelf board's front-face normal `(0.9916, 0.1293)` and the old logo's centre on that face; the board leans back 7.42°, so `buildDiscordSign()` (lines 128–195) tilts the plaque to match and sinks its back 0.04 into the board (`TILE`, `THICK`, `EMBED` live there) so it sits flush |
| **Name board on the room's wall** | `main.js` lines 11–16 (`WALL_SIGN`) | Set `name` and `title` (leave `title: ''` for one line) |
| **Which 3D objects are clickable** | `main.js` lines 46–52 | Matched with spaces/dots/case stripped, so `Rubix Cube` matches the GLB node `Rubix_Cube` |
| **Click behavior** | `main.js` lines 331–359 (`handleClick`) | `Portfolio` opens the panel, `Discord`/`Github` (sign board) open the Discord profile, `Chair` spins, everything else jumps. Tap-vs-drag detection is lines 361–376 (moves under 6px count as a click) |
| **Colors / fonts / layout** | `style.css` lines 1–8 (`:root`) | `--color-primary`, `--color-background`, `--color-secondary`, `--color-text`, `--color-tape`, `--color-tape-dark` |
| **Camera start position** | `main.js` lines 266–296 | Desktop and mobile (`width < 800`) positions, zoom limits, orbit range |
| **Build / deploy check** | `scripts/verify.mjs`, `.github/workflows/pages.yml` | Add required files to `REQUIRED` in `verify.mjs` if the site gains new core assets |

### Clickable objects in the room

These node names are read from the GLB: `Portfolio`, `Github` (the board under the Discord sign), `Discord` (the 3D sign), `Backpack`, `Book`, `Cactus`, `Mug`, `Rubix Cube`, `Skateboard`, `Pokeball`, `Chair`. If you re-export the room from Blender, keep those node names.

## Files

```
Portfolio/
├─ .github/workflows/pages.yml   # GitHub Pages CI: verify → stage _site → deploy
├─ index.html                    # page + all editable portfolio content
├─ main.js                       # Three.js scene, 3D Discord sign, wall sign, click handling, animations
├─ style.css                     # theme variables, popup, tape card and layout styles
├─ serve.mjs                     # zero-dependency local preview server (node serve.mjs)
├─ scripts/verify.mjs            # pre-deploy checks (files, JS syntax, local assets)
├─ LICENSE                       # MIT (this project)
├─ .gitignore
├─ README.md
└─ public/
   └─ portfolio_room.glb         # 3D room (Blender export)
```

## Credits & licenses

- **Room model & base layout:** adapted from [Rfannn/portfolio](https://github.com/Rfannn/portfolio) by Rfannn (Erfan Nasehi Tabar). The upstream repository does not publish a license file (verified via the GitHub API: `license: null`); credit is kept here and all original sample content has been replaced. If you plan to redistribute the room model commercially, ask the original author for permission.
- **Three.js** 0.166.0 (incl. GLTFLoader, OrbitControls, RoundedBoxGeometry) — MIT License, © three.js authors.
- **GSAP** 3.12.7 — GreenSock Standard "No Charge" License (Webflow), free for commercial use subject to its terms (no building competing visual animation builders), © Webflow / GreenSock.
- **Fonts** — Jersey 15, Montserrat, Pixelify Sans, Sono via Google Fonts — SIL Open Font License 1.1.
- **This project's code and content** — MIT License, see [`LICENSE`](./LICENSE), © 2026 ImGroot.
