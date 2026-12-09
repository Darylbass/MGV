# Load speed, restored Home loader and measurements

Deploy the ordinary multi-page folder (`index.html`, its direct routes, `css/`, `js/`, `vendor/`, `assets/`). `mgv-standalone.html` is a **self-contained offline preview**, not a public landing page: it embeds all thirteen other routes and three MP4s and is about 14.3 MB.

## What visitors see now

The full Home sequence remains: MGV logo, 000→100 counter, status copy and progress bar, **upward-moving porcelain and ink curtains**, and the animated Home entrance. The counter follows its full arc to 099; if Home is still preparing, it stays at 099 rather than falsely showing 100. As soon as Home is ready it reaches **100 and the curtains begin rising immediately**, revealing the page in about a second. The previous dead pause and full-screen black intermission after 100 are gone; hero motion continues while Home is already visible and navigable.

Small critical loader styles are inline at the beginning of `<head>`, followed by non-render-blocking site styles. The loader markup and counter script appear at the start of `<body>`, before the rest of Home or the animation libraries have to load. Navigation between routes still has its own curtain; directly loaded detail pages have no initial Home loader. Reduced-motion visitors get the static loader then Home without animated wipes; no-JavaScript visitors see Home directly.

**Previously measured local cold-load check** — Playwright Chromium, 390×844 viewport; the constrained profile emulates 1.6 Mbps down, 150 ms latency and 4× CPU throttling against an uncompressed local HTTP server. This is a synthetic measurement, not a promise for every visitor or host. Timings are seconds since navigation start, from `tools/perf-curtain-up.json`. The run predates the latest Project Management imagery and booking/support updates; repeat it after the live scheduler integration and final hosting setup:

| Milestone | Hosted Home, local | Hosted Home, constrained | Direct Team, constrained | Offline preview, 4× CPU |
|---|---:|---:|---:|---:|
| First contentful paint / loader's first visible frame | **0.16 s** | **0.23 s** | **2.72 s** (Team page) | **0.40 s** |
| MGV loader logo visible (decoded and >10% opacity) | 0.36 s | 0.51 s | — | 0.68 s |
| Counter reaches `100` | 2.49 s | 3.74 s | — | 2.72 s |
| Upward curtain lift starts | **2.49 s** | **3.74 s** | — | **2.72 s** |
| Curtains clear / Home is revealed and unlocked | **3.48 s** | **4.49 s** | — | **3.73 s** |

The lift started in the **same millisecond** as 100 on both hosted Home profiles in this run. The earlier restored-loader pass (`tools/perf-loader-restored.json`) kept the cover up until **6.02 s local / 6.80 s constrained**; correcting the curtain handoff exposes Home roughly 2.3–2.5 seconds sooner while retaining the full counter and upward curtain animation. First contentful paint measures the loader appearing, not Home completion. The browser regression test samples both panels' actual upward motion and checks the 100→lift interval. Real network latency, time to first byte, slow devices or hosting can produce different results; a universal five-second guarantee is not possible.

## Earlier optimization baseline (before the loader was restored)

The older `tools/perf-before.json` → `tools/perf-after.json` comparison measured a temporary **loader-free** version. It documents the effect of reducing network and rendering work, but its *Home-first-screen* results do **not** describe the current restored opening sequence. At 390×844 with the same constrained profile, hosted Home first usable heading/nav went **18.81 → 2.90 s**; direct Team **5.27 → 2.76 s**; locally opened standalone with 4× CPU **8.11 → 0.46 s**. Home initial HTML plus resource bodies fell from about **2.64 MB to 0.68 MB** in those matched runs. The current constrained hosted Home downloaded about **0.70 MB** of initial HTML plus resources in the same local harness.

Those improvements remain in place: the hosted Home no longer ships thirteen unused route templates (the router fetches direct pages on demand); the full 233 KB Bootstrap CSS became a ~20 KB used subset with a small FAQ accordion handler instead of Bootstrap JS; the hero, portraits and logos have responsive self-hosted WebPs; the favicon and grain tile are smaller; offscreen stage media and video posters are deferred. The standalone builder includes optimized embedded fallbacks and is about 14.3 MB after the latest route assets and films are embedded.

## Reproduce and deploy

```bash
cd mgv-website
python3 tools/build_standalone.py
python3 tools/perf_audit.py --cases local constrained team standalone standalone-cpu --output tools/perf-curtain-up.json
python3 tools/smoke_test.py
```

The smoke test exercises routed/direct pages, the Team organigram and responsive layout, forms/modal, FAQ, the loader's complete arc and upward curtain movement, reduced-motion/no-JS and missing-library fallbacks, deferred posters, and offline navigation/video with zero HTTP requests. For production, serve the regular files with Brotli/gzip and appropriate cache headers; verify actual visitor performance with field measurements. Do **not** serve the large offline preview as the public homepage.
