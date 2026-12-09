# Mbock Global Ventures — Orchestrating Excellence

Cinematic, self-hosted MGV website with 13 dedicated detail routes, a session and project request calendar, a Support & Partnerships studio spanning all four MGV ventures, and contextual individual / organization intake forms. Built with HTML, custom CSS, vanilla JavaScript and Bootstrap 5; GSAP, ScrollTrigger, Lenis and fonts are vendored locally.

## Run locally

```bash
cd mgv-website
python3 -m http.server 8000
# visit http://localhost:8000
```

No CDN is needed. Deploy the **ordinary multi-page folder** to a static host. The hosted Home page loads only Home; the curtain router fetches a dedicated `.html` page when someone navigates and caches it in memory. Direct links to every route work independently.

For an entirely self-contained **offline preview**, open **`mgv-standalone.html`**. The builder inserts the 13 direct routes into this one file and embeds styles, fonts, scripts, imagery and videos; it makes no external requests during initial render. The preview is about 14.3 MB because it contains all three films and every route asset: **do not deploy it as the public landing page**. Serve the ordinary folder instead, with HTTP compression and sensible cache headers. See `PERFORMANCE.md` for measured load times and the test setup.

## Route map

- `index.html` — cinematic overview and section gateways.
- `vision.html` — mission, vision and operating principles.
- `ventures.html` — four-practice portfolio overview.
- `consulting.html` — project management, PMO and operations.
- `education.html` — individual music mentorship and institutional programs.
- `contracting.html` — event, touring, studio and roster inquiries, with owner-supplied bassist/keyboardist performance photography.
- `products.html` — merchandise, fragrance and product development.
- `voices.html` — Our Approach: listening, shaping the brief and delivering; URL retained for existing links.
- `faq.html` — searchable, filterable knowledge base.
- `team.html` — animated organigram grouping MGV’s CEO, Directors, Human Resources Manager and Heads, with the confirmed direct-report relationship highlighted.
- `moments.html` — full Field Notes photo/video archive and lightbox.
- `booking.html` — session and project request types, sample date/time windows, timezone display, custom details and email/calendar-draft handoff. Live confirmed booking is still pending scheduler integration.
- `support.html` — inquiry and partnership options across Project Management & Consulting, Music Education, Musician & Event Services, and Products & Fragrance; no payment processing.
- `legal.html` — prototype privacy and terms copy; counsel review is required before launch.

Route behavior is documented in `ROUTES.md`; release checks and remaining production setup are in `DEPLOYMENT.md`.

The project-level **MotionSites Web Builder** skill is installed at `.agents/skills/motionsites-web-builder/` (MIT instructions/code; upstream MotionSites examples/media remain under their own terms). It is available to compatible coding agents working in this project.

## One section, one job

| Home section | Owns | Deep dive |
|---|---|---|
| Vision | Purpose, mission, five values | `vision.html` |
| Ventures | Four practices and what they offer | `ventures.html` + individual practice pages |
| Approach | The three-phase working sequence (how) | `voices.html` (legacy URL retained) |
| FAQ | Practical questions and answers | `faq.html` |
| Meet the Team | Selective Home introduction; hierarchical Team organigram | `team.html` |
| Field Notes | Original stage photography and film (show) | `moments.html` |
| Next steps | Booking and support gateways (act) | `booking.html` / `support.html` |

MGV’s Joel Mbock / Soulful Music fragrance is a commercialized MGV product available for purchase. Its bottle artwork appears in the Home Ventures section and portfolio index; the gold- and rose-toned product images appear on `products.html`. The Products page offers an inquiry CTA, but the static site does not publish a price, provide checkout or process orders; form submission prepares a visitor-controlled email draft. MGV also helps other brands develop products and go-to-market plans. Venture shortcut pills appear only on venture-related routes; the Team page has no service-card grid. Home introduces selected colleagues, while the dedicated Team route presents the existing roles in a hierarchical organigram. A highlighted connector denotes the confirmed direct relationship from Endale Yvette to Nita Ndayi and Matute Sally; other connectors group roles without asserting unverified relationships. The original profile order and owner-supplied portraits are retained.

## Key experience

- **Home**: a promptly painted full-screen signature loader with the MGV logo and 000→100 counter; reaching 100 immediately lifts the porcelain and ink curtains upward to reveal Home, with no dark-screen pause. Home's masked headline/navigation/photo choreography continues as the page becomes usable. The experience also has a custom WebGL aurora, art-directed hero frame, liquid-glass morphing navigation, Vision, matte-ink Ventures chapter, cream editorial Approach, FAQ, a featured Meet the Team gallery, Field Notes, Booking and Support gateways, and the dark MGV footer. The loader starts before the main styles or scripts finish downloading, rather than making visitors wait on a blank page.
- **Visual rhythm across routes**: venture detail pages use editorial split heroes with local photography or, for Products, the owner-supplied fragrance bottle artwork; the Contracting hero and Home/portfolio previews now lead with genuine musician performance photos; Booking/Support pages use shorter image banners to get visitors to the working forms sooner; Field Notes opens on an ink canvas with a quiet live-performance portrait. A phase-number watermark tracks the Approach slider.
- **Home Team preview**: a warm-neutral staggered gallery introducing selected colleagues, using Space Grotesk names and Instrument Serif italic accents. Color portraits bloom from grayscale on hover, while Nita’s original monochrome photograph stays faithful to the supplied image; a phone-friendly scroll-snap rail has arrow controls and announces the selected person by name and role. The introduction is selective and distinct from the dedicated Team directory.
- **Dedicated Team organigram**: Joel Mbock’s CEO card anchors the top, followed by Directors Brenda Mbock and Daryl Djeuta, HR Manager Endale Yvette and Heads Nita Ndayi and Matute Sally. The gold connector marks the confirmed direct-report relationship from Endale to Nita and Matute; other connectors group role tiers. Desktop pairs the Director and Head cards; tablet and phone layouts stack them while keeping the organization structure clear. Cards reveal as they enter view; fine-pointer tilt and a bounded portrait pull preserve the site’s motion language. Compact phone cards expand to reveal role details. Reduced-motion and keyboard users can access the same content without relying on 3D movement. Daryl’s supplied LinkedIn URL remains the only live personal link.
- **Dedicated section pages**: deeper content, breadcrumbs, contextual next steps and sibling venture links only on the venture/practice pages—not on unrelated routes.
- **Start a Conversation**: a persistent modal with separate Individual / Artist and Organization / Company forms. Selecting a venture swaps in the corresponding context fields, prompts and intake language. The modal keeps its heading/close control visible while the form pane scrolls independently on small screens. After validation, the page packages a reference-coded inquiry and offers an email draft, copy/download, and calendar continuation.
- **Page routing**: internal route transitions reset reliably to the new page’s top (except intentional `#anchor` links), including after the curtain animation and in the standalone preview.
- **Booking Studio**: project scoping, one-on-one non-clinical guidance/counseling, business consultancy, musical training and existing request types. Current times are sample windows; submission prepares email and calendar drafts but does not reserve a slot.
- **Support & Partnerships**: five inquiry areas, including all four MGV ventures, with individual/organization intake and email-draft follow-up. The page does not process payments or confirm funding.
- **Field Notes & original media**: a MotionSites-inspired sticky performance story crossfades three locally hosted, viewport-gated MGV video chapters as the visitor scrolls, followed by nine user-supplied photography frames and the video archive/lightbox. Fine-pointer focus gently softens neighboring archive images while preserving every caption; selecting a photograph expands it from its existing tile into the same cinematic lightbox. Keyboard Enter/Space and Escape work, with focus returned to the original frame. The Contracting route also pairs the existing local stage film with a supplied keyboardist photo while its hero and Home stage feature a supplied bassist photo. The venture index and dedicated practice pages now reuse the uploaded MGV portraits/live photos, with additional local performance reels on Music Education and Contracting. Includes full-film links for “Most High Live” and “Praise Festival.”
- **Responsive / accessible**: keyboard-reachable controls, skip-to-content links, named navigation landmarks with announced current-page state, visible focus states, reduced-motion handling, labeled forms, ARIA states and touch-friendly layouts. Content images reserve intrinsic space to limit layout shift.

## Important production boundaries

This is a static front end. Conversation and support forms prepare visitor-controlled email drafts; they do not send or store submissions. The booking calendar still shows sample windows and does not confirm appointments. The owner has requested live scheduling, so launch is pending a configured scheduler and public event URL; do not describe the current slots as live. Support remains inquiry-only and does not process payments. A public domain is also needed for canonical/absolute social URLs, sitemap and robots configuration. Review `DEPLOYMENT.md` for the release gate. Legal status, any future payment flow, public contact details and image rights must be verified before claims or transactions are published. The site avoids unsubstantiated impact metrics and invented client testimonials; the Home slider describes an engagement sequence, while company principles appear only in Vision.

## Files

```text
index.html                 Home shell only (no unused route templates)
*.html                     Dedicated pages / directly addressable routes
css/style.css              Design system and responsive components
js/main.js                 Router, animations, request calendar, forms, support inquiry studio
vendor/bootstrap/bootstrap-used.css   Bootstrap Reboot/grid/accordion subset used by the site
vendor/                     Self-hosted GSAP, ScrollTrigger, Lenis and fonts
assets/img/                 Photography, responsive WebP portraits and static grain
assets/vid/                 Three short ambient loops and deferred posters
mgv-standalone.html         Single-file offline / sandbox preview, not a public landing page
tools/build_standalone.py   Rebuild offline preview from the current direct pages
tools/perf_audit.py         Local cold-load timing harness
tools/smoke_test.py         Browser regression checks
PERFORMANCE.md              Before/after timings, method and deployment advice
ROUTES.md                   Route map and interaction notes
DEPLOYMENT.md               Static release checks and launch checklist
tools/static_audit.py        Hosting-neutral static release audit
STYLE-GUIDE.md              8px spacing scale, section rhythm and grid alignment
FEATURES.md                 Full effects and feature inventory
ACETERNITY-INTEGRATION.md    Registry audit, installation results and adaptation notes
```
