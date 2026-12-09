# Aceternity component audit · MGV

The existing MGV site is a self-hosted HTML/CSS/JavaScript + Bootstrap/GSAP project, not a React/Tailwind application. At the owner's direction, the requested shadcn registry commands were run in an isolated Vite/React reference project before integrating their interaction ideas into the current production stack.

## Registry commands attempted

```sh
npx shadcn@latest add @aceternity/about-us-section-with-cards
npx shadcn@latest add @aceternity/3d-card-demo
npx shadcn@latest add @aceternity/hero-parallax-demo
npx shadcn@latest add @aceternity/draggable-card-demo-2
```

- **3d-card-demo** — installed in the reference project; its perspective-and-depth interaction was studied, then implemented in original MGV card markup/CSS/JS.
- **draggable-card-demo-2** — installed in the reference project; its physical pointer feedback informed MGV's bounded portrait pull and spring return. We did **not** ship a chaotic stack of overlapping or freely movable cards.
- **hero-parallax-demo** — installed and reviewed, but **not deployed**: its 300vh/15-image scroll canvas would compete with the site's existing WebGL hero, matte-ink Ventures chapter and sticky local-performance story in Field Notes. No unrelated 15-image demo, external sample images or extra runtime dependency was added.
- **about-us-section-with-cards** — the CLI returned **401 Unauthorized** and requested a valid API token/sign-in. No restricted code was copied or included. The dedicated Team organigram is original MGV design rather than a reproduction of an unavailable component.

The reference setup was disposable. The shipped Team organigram is in `team.html`, with styles in `css/style.css` and interactions in `js/main.js`; Home retains a separate, selective Team introduction. The implementation uses only the existing self-hosted GSAP/ScrollTrigger stack and local portraits. `mgv-standalone.html` embeds the current code and assets for offline preview. All motion respects `prefers-reduced-motion`, and details remain readable with JavaScript disabled on the direct Team route.

## Selected HTML translations from the follow-up suggestions

The owner chose **selective integration** into the existing self-hosted stack, not six new React pages. Two patterns add something useful to the *existing* `moments.html` Field Notes archive:

1. **Layout Grid → shared-photo lightbox transition.** Instead of copying the four-house React demo or creating another gallery, clicking a genuine MGV archive photograph clones the selected image for a short GSAP FLIP-style journey from its tile to the existing cinematic lightbox; closing reverses the handoff. Its current filter buttons, local videos and verified full-film links remain intact. Differences from the pasted source: existing semantic HTML figures and local images replace JSX/Tailwind/remote Unsplash houses; the self-hosted GSAP tween replaces Motion `layoutId`; aspect ratio is preserved; the lightbox includes a close control, keyboard Enter/Space/Escape and focus restoration; `prefers-reduced-motion` skips the traveling clone. These deviations preserve the site’s stack, original media and accessibility.
2. **Focus Cards → restrained archive-media focus.** On fine-pointer hover or keyboard focus, only neighboring **media** becomes slightly softer and less opaque; titles, controls and links remain legible. Differences from the source: CSS `:has()` and the existing 3-column archive replace React hover state/Tailwind; the treatment is lighter than `blur-sm scale-[0.98]`, uses MGV’s porcelain/ink/gold palette, and is absent for touch or reduced-motion users. This avoids obscuring captions or treating one staff department as less important; it is limited to Field Notes, **not** the Team directory.

The translated effects deliberately use MGV’s fixed **porcelain archive / ink lightbox** instead of the source demos’ generic light/dark Tailwind themes. There are no React exports or TSX typechecks in this vanilla project; `node --check`, browser interaction tests, reduced-motion checks and offline route tests validate the shipped implementation instead. The source animation durations and utility classes are not copied verbatim, because this is an HTML/CSS/JS translation fitted to the existing layout and media.

The other suggestions were evaluated but not installed or translated into live pages: **Animated Testimonials** would require approved real client quotes, **Hero Parallax** would duplicate the Home aurora and existing Field Notes scroll film with a tall 15-image canvas, **Evervault Card** adds unrelated random-character motion, and **Draggable/3D Card** ideas already appear in the accessible Team organigram cards. No React/Tailwind, Motion package, stock photos or CDN were added to the shipped site. If a source feature is revisited later, preserve the owner’s verified content and offline preview first.

Before public launch, confirm portrait usage permissions and provide verified profile links for any colleague whose LinkedIn label is currently pending.
