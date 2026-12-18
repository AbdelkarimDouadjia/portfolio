# Abdelkarim Douadjia

Personal portfolio at https://abdelkarim.me.

The current website source is in `site/`. The earlier React source remains at
the repository root for reference.

The home page (`site/index.html`, `site/assets/home/`) is built as a broadcast:

- **Living background**: a Three.js domain-warped noise "cloud" whose palette
  shifts per section, plus an iridescent, breathing blob in the hero.
- **Adcker TV**: a pinned CRT television. Scrolling flips channels (static,
  OSD, knob, TV guide); channel 00 is the about-me pilot, then the projects.
- **The loop**: a horizontal, scroll-driven process track.
- **Toolbox**: skills as Matter.js physics pills you can grab and throw.
- **Origin story**: an education timeline drawn on scroll.
- **Bit**: the mascot, whose eyes follow the cursor and who comments on each section.

Motion uses GSAP (ScrollTrigger, SplitText, ScrambleText) with Lenis smooth
scroll. The section palettes live in `THEMES` in `site/assets/home/home.js`.

## Local preview

```sh
cd site
npm ci
npm start
```

## Build and publish

```sh
cd site
npm run build
```

The build writes `site/dist/`, including the browser modules required by Three.js,
GSAP, and Lenis. A push to `main` that changes `site/` runs the GitHub Pages
workflow. The custom domain is `abdelkarim.me` with HTTPS enforced.

For browser verification, run `npm run verify:release` while a local server is
running. Set `SITE_URL` to test another server or the deployed site. Screenshots
are written to `site/verification/release/`.
