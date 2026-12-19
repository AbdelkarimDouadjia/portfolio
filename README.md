# Abdelkarim Douadjia

Personal portfolio at https://abdelkarim.me.

The current website source is in `site/`. The earlier React source remains at
the repository root for reference.

The home page (`site/index.html`, `site/assets/home/`) is monochrome and
built from these pieces:

- **Living background**: a Three.js domain-warped noise "cloud" in greys, plus
  a chrome, breathing blob in the hero. Only the stack section switches to light.
- **Selected works reel**: a pinned, full-screen project reel; scroll or use
  the arrow keys to wipe between projects.
- **The loop**: a horizontal, scroll-driven process track.
- **What I do**: a draggable card carousel of skill areas.
- **Stack**: tools as Matter.js physics pills you can grab and throw, with a
  legend that highlights each category.
- **Contact**: copy-email card, "Ask AI about Abdelkarim" links, a reactive
  dot field and the footer.
- **Bit**: the mascot, whose eyes follow the cursor and who comments on each section.

Motion uses GSAP (ScrollTrigger, SplitText, ScrambleText) with Lenis smooth
scroll. The section themes live in `THEMES` in `site/assets/home/home.js`.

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
