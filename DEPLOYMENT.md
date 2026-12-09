# Deployment readiness

## Current status

The project is a hosting-neutral static site with 14 direct HTML routes. Serve the project root with its `assets/`, `css/`, `js/`, and `vendor/` folders intact.

| Check | Status |
|---|---|
| Static route, metadata, landmark, form-label, image-attribute, and local-link audit | Pass — `python3 tools/static_audit.py` |
| JavaScript syntax | Pass — `node --check js/main.js` |
| Offline standalone preview | Build with `python3 tools/build_standalone.py`; it embeds 13 non-Home routes |
| Browser/device smoke test | Not run in this workspace — Playwright/Chromium is not installed |
| Support form | Kept as an email-draft inquiry; no payment processing or data storage |
| Live booking | **Not configured yet** — the current calendar displays sample request times and does not confirm or reserve appointments |
| Canonical URLs, sitemap, security headers, and host-specific 404 handling | Need the public domain and hosting configuration |

## Release checks

Run these from the project root before publishing:

```sh
python3 tools/static_audit.py
node --check js/main.js
python3 tools/build_standalone.py
python3 tools/smoke_test.py
```

The browser smoke test requires Playwright and Chromium. It covers direct and routed pages, responsive behavior, forms, the booking request flow, support disclosures, and reduced-motion behavior. Run it in a browser-enabled environment before launch.

## Hosting notes

- Publish the regular multi-page site from this folder; keep the direct `.html` routes and their relative paths intact.
- `mgv-standalone.html` is an offline preview, not the public homepage.
- Enable HTTPS and configure caching for static assets. Add security headers and a host-specific 404 page in the chosen hosting platform.
- Once the public domain is known, add canonical URLs and absolute Open Graph URLs, then generate `sitemap.xml` and an appropriate `robots.txt`.

## Booking integration still required

The requested confirmed-booking flow needs a live scheduling account with the relevant event types and availability connected to the host calendar. A simple option for this static site is a Calendly scheduling page or embed. Before replacing the sample calendar:

1. Create and test the public event type(s), with the intended durations and time zone.
2. Provide the public scheduling URL(s); account credentials are not needed in this workspace.
3. Replace the sample calendar with the scheduler and keep the service choices for project discussion, non-clinical one-on-one guidance, business consultancy, musical training, and the other MGV inquiries.
4. Update the privacy notice to explain that the scheduler receives booking details, and test confirmation emails, time zones, cancellations, and rescheduling.

Until that integration is complete, the booking page must continue to describe its times as examples and must not imply that a booking has been confirmed.
