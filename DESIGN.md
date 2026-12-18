# DESIGN

Page frame (2026-11-19): the shared Reader shell (`app/reader-shell.css`, `components/reader-shell.tsx`,
`READER.md`) for the top bar, heads, game cards, roadmap, footer and 404, restyled by `app/arcade.css` (see Identity). The tokens below
still style the game panels inside each game page.

Floor: [ADR-0007 design floor 1.0.0](https://github.com/bookchaowalit/architecture-docs/blob/main/design-floor/FLOOR.md), checked by `design-floor.json` (14 routes, widths 320 / 375 / 390 / 768 / 1440) in the `design-floor` CI job.

## Identity (2026-12-11): arcade cabinet

Book Arcade is an arcade cabinet that follows the OS setting (`color-scheme: light dark`). Dark: near-black glass,
neon magenta for the main action, cyan for links and labels. Light: a pale lilac page with deep magenta and teal in
the same roles. Pixel lettering for headings in both. The look lives in `app/arcade.css` (selectors use `html:root`
so its values win over the Reader shell's `:root` blocks, and `html .ga-*` so its card and facts rules win over the
page rules at the end of `globals.css`). In the dark setting it also sets the game panel tokens below, so the
panels match the frame; in the light setting the panels keep the light values in `globals.css`.

- Fonts: Press Start 2P for the brand, page headings and section titles only (never body text); Chakra Petch
  400/600/700 (Latin and Thai) for reading and controls; Geist Mono stays for numbers inside the game panels; the
  self-hosted Noto Sans Thai stays as the Thai fallback.
- Palette, dark setting (text pairs checked with the WCAG formula):
  - page `#0b0a12`, cards `#15131f`, text `#f2eefb` (17.3:1 page / 16.1:1 card), muted `#b3aac8` (8.9:1 / 8.3:1)
  - cyan `#2de2e6` for links, labels and the focus ring: 12.3:1 page / 11.5:1 card
  - magenta `#ff3ea5` for the eyebrow and the main button (button text `#12020b`, 6.2:1; magenta text 6.1:1 on the page)
  - tags `#d9d2ec` on `#241f36` 10.9:1; field edges `#7d7499` 4.5:1 page / 4.2:1 card (3:1 needed)
  - game panels: `--paper #110f1a`, `--paper-raised #1a1726`, `--ink-faint #958cad` (5.6:1 raised / 6.0:1 paper),
    `--accent #ff5cb4` (6.2:1 on raised, 5.7:1 on `--accent-soft #3a1330`, `--accent-ink #1a0612` on it 6.9:1),
    `--good #3eba8a`, `--warn #dcac4f`, `--danger #e2704e` (7.2 / 8.4 / 5.6:1 on raised)
- Palette, light setting:
  - page `#fbf9ff`, cards `#f1edf9`, text `#17131f` (17.5:1 page / 15.9:1 card), muted `#5f5873` (6.4:1 / 5.8:1)
  - teal `#0a6f75` for links, labels and the focus ring: 5.7:1 page / 5.1:1 card
  - magenta `#b8146f` for the eyebrow and the main button (white button text 6.2:1, 8.0:1 on hover `#9c0f5d`;
    magenta text 6.0:1 on the page)
  - tags `#4a4360` on `#e6e0f2` 7.2:1; field edges `#81789a` 4.0:1 page / 3.6:1 card (3:1 needed)
  - the CRT screen glass stays `#0b0a12` behind the cover in both settings
- Shapes: square arcade-key buttons with a hard cyan drop, cabinet-panel cards with a 2px edge that lights up cyan
  on hover or focus, the roadmap steps on a magenta rail.
- **Signature: the featured game as a lit CRT.** The hero card has a magenta bezel glow; its cover sits in
  `.ga-screen` with scanlines and a vignette drawn in CSS, and a faint light band sweeps down it every 7 s only when
  `prefers-reduced-motion` is not `reduce` (no animation otherwise; all overlays hidden in forced colors).

## Tokens

The vendored `app/design-floor/tokens.css` (`css-vars` 1.0.0) is unchanged. This app's values live in `app/globals.css` and are mapped onto the floor names in `app/app-theme.css`. Since 2026-12-11 `app/arcade.css` overrides the dark values with the dark arcade palette under Identity; the light values in the table below still apply to the game panels in the light setting. There is no `data-theme` switch.

| Floor token | Light | Dark | App source |
|---|---|---|---|
| `--color-bg` | `#f4f5f2` | `#15171b` | `--paper` |
| `--color-surface` | `#ffffff` | `#1c1f24` | `--paper-raised` |
| `--color-fg` | `#16181c` | `#ecede9` | `--ink` |
| `--color-fg-muted` | `#575c60` | `#a5aaac` | `--ink-dim` |
| `--color-accent` / `--color-focus` | `#9a3dbe` | `#c766e8` | `--accent` |
| `--color-accent-fg` | `#ffffff` | `#1c1424` | `--accent-ink` |
| `--color-border` | `#dbded7` | `#2c3036` | `--border` |
| `--color-danger` | `#c4452a` | `#e2704e` | `--danger` |
| `--color-success` | `#176b4c` | `#3eba8a` | `--good` |

App-only colours used for text (all at least 4.5:1 on the surfaces they sit on): `--ink-faint` `#63696c` light / `#8f9497` dark; `--warn` `#7d5a12` light / `#dcac4f` dark.

Fonts: `--font-sans` is Chakra Petch (Latin and Thai) followed by Noto Sans Thai (Thai fallback, `next/font/google`, loaded on `<html>`). Geist Mono stays for game-panel numbers; Press Start 2P now also sets the headings.

Radii (kept at the app's Tailwind values): `--radius-sm` `0.25rem`, `--radius-md` `0.375rem`, `--radius-lg` `0.5rem`.

Line-height: body `1.7` (`--leading-thai`), text sizes `1.7`, `text-2xl` and up `1.35` (`--leading-thai-heading`).

Content language: English. `<html lang="en">`. There is no Thai copy on the site today, so Thai-specific checks pass on the fallback face alone.

Waivers: none.

## Behaviour

- Skip link: the first Tab stop on every route goes to `#main-content`, the `<main>` of each page.
- Reduced motion: the game pages and the home page honour `prefers-reduced-motion` through `motion-reduce` and `motion-safe` classes and the `@media (prefers-reduced-motion: reduce)` blocks in `app/globals.css`. The `reduced-motion` floor rule passes on every route with no waiver.
- Game routes need no waiver: no route has animation that the floor flags.
