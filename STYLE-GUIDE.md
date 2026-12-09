# MGV Layout & Spacing Style Guide

## Foundations

- **Base spacing unit:** 8px. A 4px half-step is reserved for small optical adjustments (icon alignment, label offsets, borders), never for major layout rhythm.
- **Token scale:** 4, 8, 16, 24, 32, 40, 48, 64, 80, 96 and 128px, defined as `--space-0` through `--space-10` in `css/style.css`.
- **Section rhythm:** major sections use exact scale steps at breakpoints: 64px compact screens, 96px tablet, 112px desktop and 128px wide canvases. Related blocks inside a section use 24–48px; card internals use 16–32px.
- **Type relationships:** section title → paragraph = 16px; paragraph → same-section content = 32px; separate sections = 96–128px.
- **Buttons:** increase hit-area with internal padding, not margin. Primary pills use 16×32px; compact nav CTA uses 8×24px. Space between sibling controls is a 16px flex/grid gap.

## Grid & alignment

- **12-column base:** Bootstrap `.row` / `.col-*` are the layout grid. Prefer columns and shared container rails; avoid hand-positioning content with arbitrary margins.
- **Shared container:** `.container-mgv` has a 1440px maximum width and the page-gutter token. Main headings, media, card grids and footer columns share those left/right rails.
- **Navbar alignment:** the glass pill has a 12px exterior inset; its inner logo and CTA align with the same content rails as `.container-mgv` at every breakpoint.
- **Exceptions are intentional:** full-bleed marquees, stage film frames, and the centered footer wordmark may break the container rails as visual features; their neighboring text remains aligned to the grid.

## Surface rhythm & photography

- **Porcelain:** Home hero, Vision, FAQ and functional content keep high-contrast ink type and quiet backgrounds.
- **Matte ink:** Home Ventures, the Field Notes page opening, and the footer create deliberate cinematic pauses; light copy remains legible against dark surfaces. Gold marks the editorial accent—not every component.
- **Warm cream:** Approach and the featured Team gallery use a softer paper tone to connect the white and ink chapters.
- **Editorial route variation:** four venture detail heroes arrange text and photography in a 7/5 grid on desktop, stacking on tablet/mobile; Booking and Support keep imagery in a shorter banner so forms appear sooner.
- **Photography:** authentic local images carry the story. Monochrome is a rest state for team/portfolio cards; hover may reveal the original color but never invents a person's likeness. Field Notes gently subdues *neighboring media only* on fine-pointer focus; captions and controls retain full contrast, and reduced-motion/touch visitors see an undimmed archive.

## Component spacing

- Bootstrap grid gutters: `g-3` = 16px, `g-4` = 24px, `g-5` = 48px.
- Form labels → controls: 8px; fields → next fields: 16px; input padding: 12×16px.
- Card grid gaps: 16–24px. Card padding: 24–40px. Keep the text block and action aligned to the same card inset.
- Section heading groups use a 16px title/paragraph relationship and a 48px heading-to-content break.
- Footer sitemap columns use a shared column grid and 8px item rhythm.

## Responsive rules

Page gutters are consistent tokens, not independent per-component guesses: 24px on compact screens, 48px from tablet, 64px on desktop, and 88px on wide canvases. At every breakpoint, the navigation content and main content stay on the same X rails. Most phone layouts stack; the Home Meet the Team preview becomes a horizontal scroll-snap rail with a partial next-card preview, accessible arrow controls, and the same 24px left rail. The dedicated Team page uses a role-tiered organigram: Joel Mbock at the top, then paired Director cards, Human Resources Manager Endale Yvette, and Head cards for Nita Ndayi and Matute Sally. The highlighted gold connector marks the confirmed direct-report relationship from Endale to Nita and Matute; other connectors group roles. Paired cards stack on tablet and phone layouts, with compact details available on tap. A shared portrait/heading row and 8pt spacing keep each role succinct. Cards reveal when in view; fine-pointer tilt and bounded portrait pull add depth. Touch and reduced-motion users can still access the same descriptions, links and contextual MGV inquiry without relying on 3D movement. Spacing reduces by one scale step rather than introducing new values.

## Review checklist

1. Do headings, body copy, media, buttons and cards align to the shared container or a documented grid column?
2. Are vertical gaps expressing hierarchy—8/16px within a group, 24/32/48px between related groups, 96–128px between sections?
3. Does a larger button use larger padding instead of an arbitrary margin?
4. Are all values using the spacing tokens or Bootstrap gutter steps, except where a 4px optical correction is justified?
5. Do desktop, tablet and mobile retain the same alignment logic without horizontal overflow?
