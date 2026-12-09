# MGV Website — Features, Effects & Animations Inventory

*Complete technical inventory of the Mbock Global Ventures LLC multi-page ecosystem, booking/support studios, visual effects, interactions and micro-details. Organized from foundation → routes → section experiences.*

---

## 1. Foundation & Design System

| Feature | Explanation |
|---|---|
| **Porcelain Design Tokens** | CSS custom properties define the whole palette: `--bg` porcelain white (`#faf9f6`), `--ink` near-black, `--gold` (`#a8842f`) luxury accent, plus ink opacity scales (`--ink-55`, `--ink-35`…). One change re-themes the whole site. |
| **Four-Font System** | Space Grotesk (display headlines), Inter (body), Instrument Serif (italic editorial accents like *Excellence.*), IBM Plex Mono (technical labels/numbers). |
| **Signature Easing Curve** | `--ease-expo: cubic-bezier(.19,1,.22,1)` — the "Apple-style" expo curve reused everywhere so every motion shares one physics personality: fast attack, long silky settle. |
| **Bootstrap 5.3 / 12-column Grid** | All section layouts use a shared 1440px container with consistent left/right rails; Bootstrap rows and columns provide the responsive 12-column alignment. The navbar’s inner logo/CTA rails match the page container. |
| **8px Spacing Scale** | Central `--space-*` tokens and breakpoint gutters keep layout on an 8px rhythm (4px optical half-step only): 24px / 48px / 64px / 88px page rails and 64px / 96px / 112px / 128px section rhythm. Titles sit 16px from their lede; separate sections receive 64–128px. Buttons grow with padding, not arbitrary margins. See `STYLE-GUIDE.md`. |
| **GSAP 3 + ScrollTrigger** | Industry-standard animation engine driving all scroll choreography. |
| **Lenis Smooth Scroll** | Replaces native scrolling with inertial, buttery-smooth motion; everything (parallax, scrub, navbar) listens to it. |

---

## 2. Global Background Stack (3 layers, bottom → top)

1. **Liquid Metal Displacement (WebGL shader, `#bgMetal`)** — a custom GLSL fragment shader rendering slow-motion pearl-chrome folds with faint gold veins and specular highlights across the full viewport. Reacts subtly to mouse position (parallax). Includes a *performance governor*: auto-steps render resolution down (40% → 30% → 22%) if the device struggles, freezes when the tab is hidden.
2. **Ambient Tints (`.bg-fx`)** — CSS god-ray / gold wash gradients that add warmth over the metal.
3. **Static Photographic Grain (`.grain`)** — a compact indexed-alpha noise tile at low opacity laid over the entire site, perfectly still (no jitter), giving a printed-photo finish instead of flat digital white.

---

## 3. Signature Home Loader & Progressive First Paint

- **Branded frame first** — critical loader CSS is inline and its small self-hosted logo, 000→100 counter, status copy and hairline bar begin immediately as Home HTML parses; the large site stylesheets do not block its first paint. A synthetic constrained-mobile check recorded loader first-contentful paint at **0.22 s**, well before the rest of the page was ready. See `PERFORMANCE.md` for the limits of that measurement.
- **Full opening sequence, immediate handoff** — the 000→100 counter keeps its complete arc. If Home is still preparing, it holds at 099; **100 immediately starts the upward lift** of the porcelain loader and trailing ink curtain. Home is revealed underneath without a black-screen intermission, while masked letter, navigation, supporting-copy, photo and marquee entrances continue. The loader's *first frame* still appears promptly.
- **Fallbacks** — reduced-motion users get a static loader while styles arrive, followed by Home without the curtain or character choreography. With JavaScript disabled, the loader is hidden and Home remains readable. Missing animation libraries also release the cover and leave a readable static page. Dedicated routes have no initial loader; later internal navigation retains the curtain transition.
- **Lean critical path** — hosted Home carries no unused route HTML; only the Bootstrap CSS rules used by the site are shipped, with a small delegated FAQ accordion in place of the full Bootstrap JavaScript bundle. See `PERFORMANCE.md`.

---

## 4. Navbar — Liquid Glass Morphing System

| Effect | Explanation |
|---|---|
| **Iridescent Glass Pill** | Floating pill with `backdrop-filter: blur(30px) saturate(2.2)` and a dual-layer (`padding-box`/`border-box`) gradient rim — white → gold → white — producing a luxurious, liquid-glass look. |
| **Animated Specular Sheen** | A highlight sweep (`navSheen` keyframes) continuously glides across the glass like light on a bottle. |
| **Cursor-Tracked Glare** | A radial highlight (`--gx` variable set by JS) follows your mouse position across the pill's surface. |
| **Scroll Shrink** | Past ~40px the pill compacts (`.is-scrolled`) — reduced padding, tighter footprint. |
| **Morph → Logo Chip** | Scrolling *down* past ~560px (with direction detection, Δ>3px) collapses the bar into a small top-center **MGV logo chip** with a breathing gold dot (`.is-minimal`). Scrolling *up* (Δ<-3px) or nearing the top restores the full bar. |
| **Side Dock Pop-Out** | Hovering/focusing the chip pops a vertical glass **dock** of staggered nav links out to the side — quick navigation without restoring the full bar. On touch devices, tapping the chip opens a full-screen frosted menu instead. |
| **Liquid Nav Blob** | A pill-shaped blob slides behind the active/hovered link, easing between positions like liquid. |
| **Roll-Over Link Text** | Each nav label is duplicated (`roll`/`roll-i`); on hover the text rolls vertically to reveal the second copy. |
| **Scroll Progress Hairline** | A 2px gradient line at the pill's edge fills 0→100% with page scroll position. |
| **Magnetic CTA** | The "Start a Project" button gently gravitates toward the cursor within a threshold radius, snapping back on leave. |

---

## 5. Hero

| Effect | Explanation |
|---|---|
| **WebGL FBM Aurora (`#glCanvas`)** | A second custom shader — fractal Brownian motion noise — renders a slow aurora field inside the hero, layered under text. |
| **Masked Headline Entrance** | After the loader's ink curtain clears, "ORCHESTRATING / *EXCELLENCE.*" rises character by character from clipped lines. Reduced-motion and JavaScript-free visitors see the complete resting headline. |
| **Gold-Rule Slogan** | "Where *strategy* meets *sound*" with an animated gold hairline that draws itself in. |
| **Mouse Spotlight** | A soft radial light follows the cursor inside the hero, tinting the aurora locally. |
| **Image Accent + Parallax** | The responsive hero photograph paints immediately; a small inset adjustment and scroll drift add depth without hiding the image. |
| **Meta Grid + Scroll Cue** | Established / Disciplines / Reach row, with a centered, gently bobbing "scroll to explore" cue. |
| **Velocity-Skew Marquee** | An infinite ticker ("Orchestrating Excellence ✦ …") whose letters skew proportionally to live scroll velocity — scroll fast, the marquee leans. |

---

## 6. Vision Section

| Effect | Explanation |
|---|---|
| **Word-Scrub Statement** | The vision paragraph's words are split and individually fade/sharpen from 15% → 100% opacity *scrubbed to scroll position* (ScrollTrigger scrub) — reading pace = scroll pace. |
| **Frosted Glass Cards** | Vision & Mission cards use backdrop-blur glass over the metal background. |
| **Principles List** | Five numbered principles (01–05) with staggered rise-in reveals and hover intensity. |
| **Focused Vision** | Purpose and five values live here alone; the redundant numerical recap of other sections has been removed. |
| **Parallax Editorial Image** | The conductor photograph scrolls at a different rate than text for cinematic depth. |

---

## 7. Ventures (Services) Section

| Effect | Explanation |
|---|---|
| **Editorial Index Rows** | Four oversized typographic rows; hover fills the row, shifts the index number gold, and slides the title with expo easing. |
| **Sticky Stage Frame** | A fixed-position glass frame at the section's right corner crossfades between per-venture photographs as you hover each row (heartbeat pulse on swap) — imagery stays anchored, not cursor-following, for composure. |
| **Frosted Stage Label** | Mono-type label ("03 · Instrumentalist Contracting") updates with each swap. |
| **Matte-Ink Ventures Chapter** | Deep #111214 turns the home services into an architectural interlude, with a barely-visible technical 128px line grid and restrained gold presence. Service rows, tags, arrows, and a static image stage are retuned for white-on-ink contrast; hovered images bloom from muted monochrome. |
| **In-House Brand & Partner Products** | MGV’s Joel Mbock / Soulful Music fragrance is a commercialized product available for purchase, and its bottle and product visuals show the fragrance. MGV also helps other brands develop merchandise and fragrance. The Products page’s purchase CTA opens the contextual inquiry with Soulful Music purchase interest selected, but shows no price or checkout and does not process orders; the static form only prepares a visitor-controlled email draft. |

---

## 8. Our Approach (`voices.html`)

- **Three-phase working sequence** — Listen & Frame → Shape & Prepare → Deliver & Hand Over, separate from Vision’s company values and Ventures’ offerings.
- **Auto-Advancing Phase Slider** — one phase at a time in a frosted stage; no invented client testimony is published.
- **Directional Slide Transitions** — the incoming phase moves with the travel direction and settles into place.
- **Dot Navigation + 01/03 Counter** — keyboard-accessible phase dots and a synchronized mono counter. A translucent, oversized serif phase numeral in the frosted stage updates from `01` to `03` with the slider.

---

## 9. FAQ

- **Lightweight Accordion, Restyled** — single-open, ARIA-synchronized accordion driven by a delegated handler instead of the full Bootstrap JavaScript bundle.
- **Sticky Left Column** — the heading rails in place while questions scroll (desktop).
- **Rotating ± Indicator** — plus icon rotates 45° to × when open.
- **Hover Gold Shift** — question text leans gold on approach.

---

## 10. Meet the Team — Role-Tiered Organigram

- **Team structure** — Home offers a selective introduction to colleagues. The dedicated Team route preserves the existing profile identities and order in a hierarchical organigram: CEO Joel Mbock, Directors Brenda Mbock and Daryl Djeuta, HR Manager Endale Yvette, then Heads Nita Ndayi and Matute Sally. The highlighted branch identifies the confirmed direct-report relationship from Endale to Nita and Matute; other connectors group roles without asserting additional direct relationships.
- **Editorial gallery signature** — inspired by a staggered portrait-grid composition: warm `#fffdf5` paper, the same Space Grotesk display headline/name system used elsewhere with Instrument Serif italic accent, alternating high/low photo placement, uncluttered labels on cream and grayscale images that bloom to original color on hover. The Home portraits are owner-supplied. No reference brand assets, logo, imagery or copy used.
- **Scroll choreography** — GSAP/ScrollTrigger reveals the title through two masks, then photographs through clipped vertical wipes with 80–100ms stagger. No blank CSS default; reduced-motion users see all cards immediately.
- **Mobile swipe UX** — the Home gallery becomes a native horizontal scroll-snap rail on phones, with a partial next-card preview, previous/next buttons, keyboard Left/Right support on the focusable gallery region and a live name/role announcement.
- **Real media, no fake portraits** — Joel’s, Brenda’s, Daryl’s, Nita’s, Endale’s and Matute’s supplied photographs are self-hosted without EXIF/GPS. Nita’s original monochrome photo stays authentic; Brenda’s supplied color portrait appears on Home and the dedicated Team page. Deep links include `#joel`, `#brenda`, `#nita`, `#endale`, `#daryl` and `#matute`.
- **Tiered organigram and interactions** — Joel’s CEO card anchors the top, paired Director cards sit below, and Endale’s HR Manager card precedes the Heads tier. The highlighted gold branch connects Endale with Nita and Matute as confirmed direct reports. Branches draw on scroll while cards arrive with a one-shot rise and restrained rotation. Fine-pointer users see layered 3D tilt and can pull a portrait within tight bounds; the image springs back on release. Phone layouts stack the groups and let a card toggle reveal accessible role details; opening another card closes the previous one. Reduced-motion users get the same content without transform choreography. Daryl’s supplied LinkedIn URL remains the only live personal link.

---

## 10b. Moments Gallery ("The craft, in frame.")

| Effect | Explanation |
|---|---|
| **Infinite Photo Rail** | CSS-driven seamless marquee alternating **real photography** with **ambient video loops** from the founder's official channel (**Most High** live finale — arms open under green-gold rays, **Praise Festival** — joyful dance on pink light, **My Side** live — teal X-beams) — duplicated track translating -50% for a zero-seam loop; pauses under the cursor. |
| **Ambient Video Engine** | Self-hosted short MP4 loops are muted, looped, `playsinline` and `preload="none"`; playback is viewport-gated via IntersectionObserver. Posters are attached shortly before the videos enter view, and reduced-motion users retain still frames. |
| **EQ Badges** | Frosted-glass circular chip on video cards with three gold bars dancing — the instant "this frame is alive" affordance. |
| **Monochrome → Color Bloom** | Every frame rests in `grayscale(1)` cinematic mono; on hover it blooms into full color with a 0.8s expo ease — "a memory sharpening." Images are stored in full color; the effect is pure CSS. |
| **Film-Frame Cards** | White print-style border, mono-type caption strip, soft ink shadow; hover lifts the frame with a gold halo shadow and gold caption. |
| **Edge-Fade Masks** | CSS mask gradients dissolve the rail into the porcelain background at both edges. |
| **Real Identity Placement** | The Home Team gallery uses owner-supplied Joel, Daryl, Nita and Brenda portraits; live-stage photography remains in Hero, Vision, Ventures and Field Notes. |

---

## 11. Footer

- **Inverted Ink Theme** — deep near-black field with the white logo lockup and gold "Orchestrating Excellence" slogan.
- **CRT Scanline Texture** — faint horizontal scanlines for tactile depth.
- **Giant Outlined Wordmark** — an enormous stroked "MGV" watermark anchored to the footer base.
- **Scramble Text Effect** — on hover, labels cycle through random characters before resolving (decoder-style).
- **Magnetic Email Pill** — the contact pill follows the cursor and **bursts gold particles on click**.
- **Copy-Email Chip** *(curated-pattern addition)* — glass circle beside the email pill: click copies the address (Clipboard API + textarea fallback), icon morphs copy→gold check, glass tooltip floats from "Copy" → "Copied ✦", resets after 2.2s.
- **Glass Social Cluster** *(adapted from a Uiverse glassmorphism pattern, MIT — re-tokened to MGV)* — three 48px glass tiles (Facebook, Joel’s YouTube channel, and email) with a restrained skewed light sweep, gold rim, hover lift, and press feedback. 
- **Live Local Clock** — real-time Philadelphia (EST/EDT) clock, mono-type.
- **Back-to-Top** — smooth Lenis-powered ascent with a hover lift.

---

## 12. Sitewide Micro-Interactions & Utilities

| Effect | Explanation |
|---|---|
| **Custom Cursor** | Ink dot + lagging ring that eases behind the mouse, scales up on interactive elements, and morphs into labelled "view" pills (e.g. FLIP, DRAG) via `data-cursor`. |
| **Magnetic Elements** | Generic `[data-magnetic]` system — buttons/pills lean toward the cursor with spring-back. |
| **Tilt Cards** | `[data-tilt]` elements respond with subtle 3D perspective tilt following pointer position. |
| **Scroll Reveals** | Universal `data-reveal` (with `data-delay` stagger) — masked rise-and-settle entrances triggered at viewport thresholds; used by literally every section. |
| **Section Spotlight System** | `data-spotlight` sections gain a cursor-tracked radial glow. |
| **Click Particle Bursts** | Gold particle poof on magnetic-CTA clicks (canvas-generated). |
| **Active-Link Spy** | IntersectionObserver maps scroll position to the navbar, sliding the liquid blob to the current section and dimming inactive links. |

---

## 13. Accessibility, SEO & Performance

- **Reduced-Motion Mode** — `prefers-reduced-motion` collapses decorative animation (marquee, blob, sheen, scrub) to calm states.
- **Keyboard & Screen Readers** — skip-to-content links on every route, a focusable main landmark, named navigation landmarks, `aria-current="page"` on the active route link, focus-visible gold rings, ARIA states on cards/accordion/slider, and semantic headings.
- **`<noscript>` Override** — content fully readable with JS disabled (reveals forced visible).
- **Social Meta** — Open Graph tags + `theme-color` for embeds and mobile chrome tinting.
- **Self-Tuning WebGL** — the metal shader steps its own resolution down on weak GPUs and pauses when the tab is hidden.
- **Self-Hosted Discipline** — the used Bootstrap CSS subset, GSAP + ScrollTrigger, Lenis and all four font families are self-hosted — **no external requests for the initial render**. The site works from a static host, while the standalone preview also works offline. Page content stays visible if scripts fail, with a static-animation fallback.

---

*Stack: HTML · CSS · Vanilla JS · Bootstrap 5.3 · GSAP 3 + ScrollTrigger · Lenis · 2 hand-written WebGL/GLSL shaders · Canvas particles.*

---

## 13. Dedicated Route Ecosystem & Curtain Router

- Every major home section has a direct route: Vision, Ventures, Consulting, Music Education, Instrumentalist Contracting, Products & Fragrance, Approach (at `voices.html` for backward compatibility), FAQ, Meet the Team (`team.html`), Field Notes, Booking, Support & Partnerships, and Legal.
- Hosted Home fetches each dedicated `.html` route only when requested and caches its content for later in-session transitions. The offline standalone builder inserts all 13 direct-route templates from those same pages; each route still has a full shell for direct links, refreshes and static hosting.
- Shared nav, mobile menu, side dock, footer sitemap, breadcrumb trail, section gateways, stage frame and CTAs point to working routes. Sibling venture pills appear only where relevant: the venture overview and the four practice pages.
- On-route JavaScript modules reinitialize after transitions; route-specific observers, video playback, timers and ScrollTriggers are cleaned up before a swap.

## 14. Contextual Conversation Studio

- “Start a Conversation” opens a focus-managed modal with two genuinely separate paths: **Individual / Artist** and **Organization / Company**.
- The selected venture determines contextual fields and prompts: consulting scope/budget; music instrument, skill level and learning format; event or roster/portfolio information; merchandise/fragrance launch details; or support/partnership interests across all four MGV ventures.
- Organization intake collects company, contact, role, phone, engagement desk, custom project scope and relevant budget/timeline/scale details.
- Required identity, valid email and consent fields are checked locally; success produces an MGV reference code, a prefilled mailto draft, copy/download brief actions and continuation to the booking route.
- **No backend is configured.** The visitor remains in control of whether they send their email draft; data is not POSTed to the site.

## 15. Booking & Project Request Studio

- Seven request types cover project scoping, one-on-one non-clinical guidance/counseling, business consultancy, musical training, discovery calls, musician/event planning, and product/fragrance inquiries.
- The page collects a preferred time, individual or organization details, meeting format and required free-text scope/goals/timeline. Project requests are for an initial discussion; scope, fees, deliverables and delivery dates are agreed separately.
- The current calendar still uses sample windows and generates visitor-controlled email and calendar drafts. No time is reserved or confirmed. A live scheduler integration is a launch requirement.

## 16. Support & Partnerships Studio

- Five inquiry areas: general support/partnerships, Project Management & Consulting, Music Education, Musician & Event Services, and Products & Fragrance.
- Individual and organization inquiries can include an indicative amount and follow-up topic; a reference summary can be emailed or downloaded.
- The page intentionally collects **no card/bank credentials**, processes no payments and does not claim charitable/tax status. Payment, beneficiary and funding terms remain unverified and must be confirmed directly before any transaction.

## 17. FAQ Knowledge Base & Field Notes Archive

- FAQ search matches questions and answers; category pills filter by General, Consulting, Education, Contracting, Products, Booking and Support.
- Full Field Notes archive filters photography vs. video and opens a cinematic lightbox. An original HTML/CSS/GSAP translation of Layout Grid’s shared-image expansion moves a local photograph from its existing archive tile into that lightbox and back; a Focus Cards-inspired fine-pointer treatment gently softens neighboring media while captions stay legible. Keyboard Enter/Space opens focused frames, Escape closes and returns focus, and reduced-motion users get a direct static reveal. The “Most High Live” and “Praise Festival” previews retain their full YouTube film links and local muted loops.

## 18. Content Integrity & Production Notes

- Home avoids unverified impact claims and invented testimonials. Vision owns company values; Ventures owns the four practices; Approach shows the working sequence; the Home Team introduction is selective, while the dedicated Team route presents a tiered organigram and collective team context.
- The Team cards use supplied portraits, including Nita’s original monochrome photograph and Brenda’s color portrait. Add approved biographies and public LinkedIn URLs only when supplied.
- `legal.html` is prototype copy, not legal advice. A live booking provider, public domain, absolute canonical/social URLs and hosting-specific security/404 settings remain launch items. Support and conversation forms remain visitor-controlled email drafts; no payment processing is configured.
- See `ROUTES.md` for route behavior and `DEPLOYMENT.md` for the current release gate and launch checklist. Run `python3 tools/static_audit.py` before publishing.

## 19. MotionSites Skill & Editorial Page Choreography

- Installed the official open-source MotionSites Web Builder skill at `.agents/skills/motionsites-web-builder/` with its upstream README, recipes, media index, examples and license. The installed skill remains in the project for compatible coding agents.
- Applied the skill's masked word-rise headline treatment to dedicated-page heroes: preserved text/italic styling, overflow masks, short blur-to-focus and a restrained stagger.
- Page media now enters with a softer clipped curtain reveal and settles from a small overscale; desktop fine-pointer hover adds only a few pixels of image depth. Product studies and team profiles use quieter 14px one-shot entrances and a barely perceptible bottle float; reduced motion stops it.
- Related content blocks now receive a compact sibling stagger. Animations are one-shot; touch/reduced-motion users avoid pointer parallax, and reduced-motion users see the final state immediately.
- No external media or animation dependency was introduced; the existing self-hosted GSAP/ScrollTrigger stack is reused.

## 20. Route Scroll Reset, Scrollable Intake & Field Notes Score

- The curtain router now disables native history scroll restoration and force-resets native + Lenis scroll to the top after every non-anchor page transition (before and after the curtain settles). Explicit in-page `#hash` destinations retain their anchor behavior.
- The conversation modal is a flex-column viewport panel: the title and close control remain visible while the contextual form pane has its own touch-friendly, overscroll-contained scroll region. Success/receipt content also scrolls within the modal.
- The dedicated Field Notes page now contains a sticky live-performance stage paired with three scroll-selectable chapters: “Most High — Live,” “Praise Festival — Live,” and “My Side — Live.” It reuses local self-hosted clips, updates the stage label/progress, pauses inactive clips and plays only the selected clip while the stage is visible. Reduced-motion users see posters without autoplay.
- Uploaded MGV photography has been distributed across the Home venture stage, portfolio index and each dedicated practice hero. Music Education and Contracting also have separate viewport-gated local performance reels; the photos/videos remain self-hosted.

## 21. Cinematic Surface & Route Choreography (Latest Pass)

- **One connected visual system** — the site alternates porcelain white, warm cream, and matte ink so each chapter has a distinct job without introducing unrelated colors or repeated motion.
- **Hero photography** — self-hosted imagery distinguishes business planning from music performance. Consulting and Support show Black professionals collaborating on project roadmaps and prototypes; music-led routes retain performance photography.
- **Ink Ventures interlude** — homepage services shift to white-on-ink with warm gold serif emphasis and gentle image-color bloom; keyboard and touch remain legible, with no hover-only instruction in the copy.
- **Approach stage** — its large translucent phase numeral follows the actual 01/02/03 slider state.
- **Editorial venture routes** — the four practice pages now introduce a 7/5 split of typography and self-hosted photographs on wide screens, stacking normally on smaller screens. Portfolio cards are image-led with aligned captions and restrained monochrome→color response.
- **Action routes** — Booking and Support use shorter photo banners so the interactive tools appear sooner without removing their content.
- **Field Notes opening** — an authentic, locally hosted stage photograph is softly masked into the ink hero; the text remains protected by dark contrast, including on small screens.
- **Wider team, accurately presented** — Home offers a selective introduction; the dedicated Team route presents role tiers and the confirmed direct-report connection without implying unverified relationships. The wider-team note includes only colleagues whose role details and image permissions have been confirmed.
- **Offline discipline** — every new image is local and included in the standalone build; no new third-party runtime dependency or external network request is required.

## 22. Fragrance Product Artwork & Role Profiles

- `fragrance-bottle.webp`, `fragrance-gold-campaign.jpg` and `fragrance-rose-campaign.jpg` were optimized from the three owner-uploaded files, stripped of metadata and self-hosted. Bottle artwork is a focused teaser in the product hero, Home Ventures stage and portfolio index; both gold- and rose-toned product frames are displayed uncropped in a dedicated ink chapter on the Products page.
- MGV’s Joel Mbock / Soulful Music fragrance is a commercialized product available for purchase. Its bottle and accompanying artwork show the fragrance. MGV also helps other brands develop merchandise and fragrance to reach customers and support sales. The Products page’s purchase CTA opens the contextual inquiry with Soulful Music purchase interest selected, but publishes no price, has no checkout and does not process orders; its static form only prepares a visitor-controlled email draft.
- Dedicated Team cards explain each role in one concise paragraph. The preferred public name is **Daryl Djeuta**; his supplied LinkedIn URL is the only live personal profile. Joel, Nita, Brenda, Endale and Matute remain unlinked until verified profile URLs are provided.
- Scroll entrances and page-media reveals were softened across the site. Decorative breathing/hover motion is tiny, hover-dependent where applicable, and disabled or settled under `prefers-reduced-motion`.

## 23. Instrumentalist Contracting — Owner-Supplied Performance Photos

- Cropped the screen-control strip from the supplied bassist image, optimized both uploads for local delivery and stripped metadata. No generated or invented musicians.
- The bassist performance replaces the unrelated singer visual in the Home Ventures stage and Contracting split hero. The keyboardist image replaces the portfolio tile and lives inside the existing Contracting stage-film panel; the local video and route content remain intact.
- Alt text and captions describe instruments and performances without treating upload filenames as verified public identities, employment or proof that either player appears in the nearby video. Near-square mobile framing protects the bass player's face/hands, and compact layouts lead with that image before the supporting copy; subtle still-image hover respects reduced motion.
