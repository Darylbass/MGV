# MGV Routes & Interaction Guide

## Page routes

| Route | Purpose |
|---|---|
| `index.html` | Home, brand story and gateways |
| `vision.html` | Vision, mission and five principles |
| `ventures.html` | Four-practice portfolio index |
| `consulting.html` | PMO, project management and operations detail |
| `education.html` | Music mentorship and institutional learning detail |
| `contracting.html` | Event, touring, studio and musician roster detail |
| `products.html` | Merchandise, fragrance and product development detail |
| `voices.html` | Our Approach, a three-phase engagement sequence (legacy route name retained) |
| `faq.html` | Searchable and category-filtered FAQ |
| `team.html` | Hierarchical organigram with role tiers, a confirmed reporting connection and a wider-team note |
| `moments.html` | Sticky three-chapter performance story, photography/video archive and cinema lightbox |
| `booking.html` | Session and project request studio; live scheduler integration pending |
| `support.html` | Support and partnership inquiries across all four MGV ventures; no payments |
| `legal.html` | Prototype privacy / terms (`#privacy`, `#terms`) |

The hosted Home page contains only its own content. Every direct route includes a keyboard skip-to-content link, a focusable main landmark and named navigation landmarks; the active route is announced with `aria-current="page"`. A direct Home load paints the full MGV logo/000→100 loader promptly and then runs the original curtain-to-Home entrance; returning to Home through the router uses the ordinary between-page curtain, not another initial load. Reduced-motion and no-JavaScript paths avoid the animated sequence. The curtain router fetches a dedicated `.html` route when requested, caches it for the session, and swaps its `<main>` without a full-page navigation. The standalone builder injects 13 templates from the direct pages for offline navigation. Every dedicated `.html` document remains independently addressable on a static host. A visible **Home** link appears in the desktop navigation, mobile menu and every footer sitemap. Internal page changes reset to the top after the curtain swap; intentional hash links still reach their anchor. The conversation modal keeps its heading and close button visible while the longer form pane scrolls independently on touch screens.

The Field Notes route pairs three existing local performance clips with scroll-selected chapter cards in a sticky stage. Only the active clip plays while its stage is in view; reduced-motion users retain static posters. Its existing archive gains a bounded Focus Cards-style peer-media emphasis on fine pointers and an HTML/GSAP shared-element expansion for local photographs into the existing cinema lightbox. Video lightbox behavior, filter pills and full-film links remain unchanged. Photo frames are keyboard-operable (Enter/Space), and closing restores focus to the source. The standalone preview embeds all media and needs no external runtime request.

## Meet the Team

Home introduces selected colleagues; the dedicated `team.html` route presents the existing profiles in a role-tiered organigram. Joel Mbock’s CEO card anchors the chart, followed by Directors Brenda Mbock and Daryl Djeuta, Human Resources Manager Endale Yvette, and Heads Nita Ndayi and Matute Sally. A highlighted connector shows the confirmed relationship that Nita and Matute report directly to Endale. Other connectors group roles and do not assert unverified direct relationships.

Desktop layouts pair the Director and Head cards; tablet and phone layouts stack those groups while keeping the tiers and connector visible. Cards reveal as they enter view; fine-pointer devices support restrained tilt and a bounded portrait pull. On phones, a card toggle exposes role details. The cards remain keyboard-accessible, and reduced-motion preferences are respected. Deep links `#joel`, `#brenda`, `#nita`, `#endale`, `#daryl` and `#matute` target their profile cards.

Joel (`assets/img/team-joel-stripes.jpg`), Brenda (`assets/img/team-brenda-mbock.jpg`), Daryl (`assets/img/team-djeuta-daryl.jpg`), Nita (`assets/img/team-nita-portrait.jpg` and `assets/img/team-nita-editorial.jpg`), Endale (`assets/img/team-endale-yvette.jpg`) and Matute (`assets/img/team-matute-sally.jpg`) have optimized, self-hosted owner-supplied portraits with EXIF/GPS removed. Each card includes a concise role description and contextual MGV inquiry button. Daryl’s owner-provided LinkedIn URL (`https://www.linkedin.com/in/daryl-claude-822965266/`) is the only live personal link; profiles without a verified public link show a non-interactive notice until one is supplied.

## Instrumentalist Contracting photography

Owner-supplied `assets/img/contracting-bass-live.jpg` (1080×960, bottom screenshot controls cropped away) and `assets/img/contracting-keys-live.jpg` (1280×854) are optimized and metadata-free. The bassist image leads the Contracting page and Home Venture stage; the keyboard performance appears on the venture index and alongside the existing local live-film panel on `contracting.html`. Alt text describes the pictured performance; captions are generic. The upload filenames alone are **not** treated as confirmation of the musicians’ identities, MGV employment, roster membership or participation in the adjacent video. Confirm permissions/credits before production.

## Products & fragrance

The owner-supplied `assets/img/fragrance-bottle.webp`, `assets/img/fragrance-gold-campaign.jpg` and `assets/img/fragrance-rose-campaign.jpg` were resized/optimized with camera metadata removed and are served locally. The bottle is the Joel Mbock / Soulful Music fragrance, a commercialized MGV product available for purchase; it appears in the Products hero, Home Ventures stage and venture index. The complete, uncropped gold- and rose-toned product images appear on `products.html`. The page’s purchase CTA opens the contextual inquiry with Soulful Music purchase interest selected, but publishes no price, has no checkout and does not process orders; the static form only prepares a visitor-controlled email draft. MGV also helps other brands develop merchandise and fragrance with product strategy and go-to-market planning. Review usage and the email printed inside the original product artwork with the owner before production.

## Contextual conversation form

Use `data-open-conversation="<desk>"` on a button or link. Supported desk values are `general`, `consulting`, `education`, `contracting`, `products`, and `support`. Optional attributes:

- `data-entity="organization"` opens the organization/company intake; otherwise the individual/artist intake is selected.
- `data-context-label="..."` personalizes the context badge.
- `data-product-interest="..."` preselects a matching option in the individual products intake; the Products purchase CTA uses this for Soulful Music.

Individuals and organizations have separate required identity/contact fields, different context questions for each desk, and distinct messaging prompts. Submission locally validates the fields and prepares an email draft to `Joel.Mbock@MbockGlobalVentures.com` with a generated inquiry reference. No server submission occurs in this static prototype.

## Booking studio

The `booking.html?track=...` query can preselect `project`, `counseling`, `consulting`, `education`, `discovery`, `contracting`, or `products`. The project option requests an initial scoping discussion; project scope, fees, deliverables and delivery dates are agreed separately. The one-on-one counseling option is non-clinical personal guidance. The current page provides sample Monday–Saturday request windows in Philadelphia/Eastern time, a display-timezone selector, organization-aware fields, and an email/calendar-draft request flow.

**The current times are examples, not live availability or reservations.** The owner requested live confirmed booking; this remains a deployment blocker until a scheduling provider is selected, event types are configured, and public scheduling URL(s) are supplied. Recommended simple option: Calendly. After integration, update the privacy notice for third-party booking data and test time zones, confirmations, cancellations and rescheduling.

## Support studio

The support route offers a general inquiry plus four venture areas: Project Management & Consulting, Music Education, Musician & Event Services, and Products & Fragrance. It retains individual/company fields, indicative one-time/monthly amounts, follow-up topics and email/download summaries. The options are inquiries only; no payment instructions or payment links are provided.

**No payment is processed or confirmed.** The page must not be presented as a donation checkout or imply charitable/tax status. Keep any contribution, sponsorship or partnership terms subject to written confirmation from MGV.

## Deployment checklist

1. Deploy the normal multi-page folder to a static host; keep `vendor/` and `assets/` paths intact. Use `mgv-standalone.html` only as a self-contained preview: its embedded films make it too large for a five-second public landing page. Serve HTML/CSS/JS with Brotli or gzip and set appropriate asset cache headers (version filenames before making them immutable). See `PERFORMANCE.md`.
2. Support and conversation forms are intentionally visitor-controlled email drafts, as requested; they do not send or store information. Keep the privacy notice aligned with that behavior.
3. Complete live booking with the selected scheduler, event URL(s), time-zone and cancellation settings; update the privacy notice for the scheduler’s data handling.
4. Keep payments disabled unless MGV verifies the recipient, legal basis, terms and payment destination and explicitly chooses a compliant processor.
5. Once the public domain is known, configure canonical/absolute social URLs, sitemap, robots policy, HTTPS, security headers and the host’s 404 handling.
6. Verify public contact/social links and team details; add personal links only when supplied and confirmed. Confirm image/video usage rights and public contact details.
