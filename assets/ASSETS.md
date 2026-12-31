# Asset provenance

Every shipping raster carries an `embed-prompt` origin sidecar (`<file>.webp.json`, readable with `impeccable embed-prompt <file> --read` and verified by `impeccable embed-prompt --scan assets`).

| File | Source origin | Author / license | Transformation | Where used |
| --- | --- | --- | --- | --- |
| `assets/go-yt-sum.webp` | `https://github.com/Git-Monke/go-yt-sum` → `MainScreenshot.png` (`raw.githubusercontent.com/Git-Monke/go-yt-sum/HEAD/MainScreenshot.png`) | Jacob Velasquez (project author; repo owner `Git-Monke`) | Real app screenshot; downloaded 2026-12-30 and resized with Pillow to 1200 px width, encoded WebP (~96 KB) | `go-yt-sum` section pitch screenshot and walkthrough Result annotated screenshot (full opacity) |
| `assets/rust-raytrace.webp` | `https://github.com/Git-Monke/Rust-Raytracing` → `raytrace.png` (`raw.githubusercontent.com/Git-Monke/Rust-Raytracing/HEAD/raytrace.png`) | Jacob Velasquez (project author and renderer author; repo owner `Git-Monke`) | Real raytracer render output; downloaded 2026-12-30 and resized with Pillow to 1000 px width, encoded WebP (~23 KB) | `Rust-Raytracing` section pitch render and walkthrough Result annotated render (full opacity) |

Non-raster shipping assets — self-hosted fonts (all latin subsets, SIL Open Font License 1.1, https://openfontlicense.org):
- `fonts/nunito-latin.woff2` — Nunito (variable, weights 700–800 used), fetched via `impeccable font-fetch "Nunito" --weights 700,800`. Copyright Vernon Adams, Cyreal, Jacques Le Bailly. Used for the Churn & personal theme rounded display voice (matches SF Pro Rounded feel across platforms).
- `fonts/plus-jakarta-sans-latin.woff2` — Plus Jakarta Sans (variable), fetched via `impeccable font-fetch "Plus Jakarta Sans"`. Copyright 2020 The Plus Jakarta Sans Project Authors. Used for go-yt-sum, AI Task Manager (project's own configured UI font), and Rust-Raytracing themes.
- `fonts/source-serif-4-600-latin.woff2` — Source Serif 4 (weight 600), fetched via `impeccable font-fetch "Source Serif 4"`. Copyright 2014–2021 Adobe (Adobe Serif team). Used for gold_2 display voice and AI Task Manager serif accent.
- `fonts/jetbrains-mono-latin.woff2` — JetBrains Mono (variable), fetched via `impeccable font-fetch "JetBrains Mono"`. Copyright 2020 The JetBrains Mono Project Authors. Used for code snippets, command bars, and technical labels.

Churn visual world, interactive browser styling, and intro mechanism are adapted from Jacob Velasquez's `Git-Monke/churn` site (MIT) and the Churn Home website by `malpern` (`https://github.com/malpern/churn-tvos/tree/main/site`, MIT); credited in the Contact screen.

No stock photography or AI-generated imagery is used. Portrait: `assets/jacob-cutout.png` is intentionally **not** shipped yet (user will supply a background-removed full-body photo later); the hero renders a plain warm light bed without an `<img>` or broken request.

| `churn-library.webp` | Real screenshot of Churn Library UI captured from `https://67.181.167.48.sslip.io/#/library` (owner's Churn instance, Jacob profile, 2026-12-31) at 1600×1000 @2x with scrollbars hidden, resized to 1600px WebP; origin sidecar `churn-library.webp.json` | MIT (Churn UI); screenshot by Jacob Velasquez |
