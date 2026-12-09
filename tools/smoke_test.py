#!/usr/bin/env python3
"""Browser smoke test for hosted routes, responsive Team, forms, and offline preview.
Run: python3 tools/smoke_test.py (needs Playwright Chromium).
"""
import functools
import re
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass
    def copyfile(self, source, output):
        try:
            super().copyfile(source, output)
        except (BrokenPipeError, ConnectionResetError):
            pass

def no_overflow(page, label):
    info = page.evaluate('({width: innerWidth, scrollWidth: document.documentElement.scrollWidth})')
    assert info['scrollWidth'] <= info['width'] + 2, (label, info)

def accessible_shell(page, label):
    assert page.locator('.skip-link').count() == 1, label
    assert page.locator('.skip-link').get_attribute('href') == '#smooth-content', label
    assert page.locator('main#smooth-content').get_attribute('tabindex') == '-1', label
    assert page.locator('nav#navDock[aria-label="Quick navigation"]').count() == 1, label
    assert page.locator('.nav-links a[aria-current="page"]').count() == 1, label
    assert page.locator('.menu-links a[aria-current="page"]').count() == 1, label

def footer_logo_aspect(page, label):
    logo = page.locator('.footer__logo').first
    logo.evaluate('(img) => { img.loading = "eager"; return img.decode(); }')
    sizes = logo.evaluate('''img => {
      const r = img.getBoundingClientRect();
      return {box: r.width / r.height, natural: img.naturalWidth / img.naturalHeight};
    }''')
    assert abs(sizes['box'] - sizes['natural']) < 0.05, (label, sizes)

def team_order(page):
    ids = page.locator('#teamCards [data-team-card]').evaluate_all('(cards) => cards.map(c => c.id)')
    assert ids == ['joel', 'brenda', 'daryl', 'endale', 'nita', 'matute'], ids
    assert page.locator('#teamCards').get_attribute('class') == 'team-tree'
    assert page.locator('#teamCards [data-team-card]').count() == len(ids)
    assert page.locator('.team-tree__tier--ceo [data-team-card]').get_attribute('id') == 'joel'
    assert page.locator('.team-tree__tier--directors [data-team-card]').evaluate_all('(cards) => cards.map(c => c.id)') == ['brenda', 'daryl']
    assert page.locator('.team-tree__tier--management [data-team-card]').get_attribute('id') == 'endale'
    assert page.locator('.team-tree__tier--heads [data-team-card]').evaluate_all('(cards) => cards.map(c => c.id)') == ['nita', 'matute']
    assert 'Nita & Matute report to Endale' in page.locator('.team-tree__report-link').inner_text()
    roles = page.locator('#teamCards .team-card__role').all_inner_texts()
    assert roles == [
        'Chief Executive Officer', 'Financial Director', 'Creative Director',
        'Human Resources Manager', 'Head, Consulting Operations', 'Head, Media Department',
    ], roles
    team_text = page.locator('main#smooth-content').inner_text().lower()
    assert not re.search(r'\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:team members?|profiles?|people|colleagues)\b', team_text)
    socials = page.locator('#teamCards a[href*="linkedin"]').evaluate_all('(nodes) => nodes.map(n => n.closest("[data-team-card]")?.id)')
    assert socials == ['daryl'], socials

# Record actual panel geometry, not just a timer: both porcelain and ink
# curtains must move upward offscreen after 100, with Home exposed promptly.
LIFT_FRAMES = r'''(() => {
  window.__liftFrames = [];
  function frame() {
    const loader = window.__mgvLoader;
    const white = document.querySelector('#preloader');
    const ink = document.querySelector('.curtain--1');
    if (!white && document.readyState === 'complete') return;
    if (loader?.completedAt && white && ink && getComputedStyle(white).display !== 'none') {
      window.__liftFrames.push({
        white: Math.round(white.getBoundingClientRect().top),
        ink: Math.round(ink.getBoundingClientRect().top)
      });
    }
    if (!loader?.homeShownAt) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();'''

def upward_lift(page, label, max_gap=1800):
    sample = page.evaluate('''() => {
      const loader = window.__mgvLoader;
      return {count: loader?.completedAt, lift: loader?.liftAt,
              home: loader?.homeShownAt, frames: window.__liftFrames || []};
    }''')
    assert sample['count'] and sample['lift'] and sample['home'], (label, sample)
    assert 0 <= sample['lift'] - sample['count'] < 250, (label, sample)
    assert 300 < sample['home'] - sample['count'] < max_gap, (label, sample)
    assert any(f['white'] < -100 and f['ink'] < -10 and f['white'] < f['ink']
               for f in sample['frames']), (label, sample)

def desktop_routes(browser, base):
    page = browser.new_page(viewport={'width':1440, 'height':900})
    page.add_init_script(LIFT_FRAMES)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(base + 'index.html', wait_until='domcontentloaded')
    accessible_shell(page, 'Home desktop')
    # Home paints the branded loader before the main styles or animations boot.
    assert page.locator('#preloader').is_visible()
    assert page.locator('.preloader__slogan').inner_text().strip() == 'Orchestrating Excellence'
    assert page.locator('#preCount').inner_text().strip().isdigit()
    assert page.locator('#preloaderLogo').evaluate('(img) => img.complete && img.naturalWidth > 0')
    page.wait_for_function('document.querySelector("#preCount").textContent === "100"', timeout=10000)
    page.wait_for_function('getComputedStyle(document.querySelector("#preloader")).display === "none"', timeout=14000)
    upward_lift(page, 'Hosted Home')
    assert page.locator('.curtain--1').evaluate('(el) => getComputedStyle(el).display') == 'none'
    assert page.locator('#navbar').evaluate('(el) => getComputedStyle(el).opacity') == '1'
    assert page.locator('template[data-route]').count() == 0
    assert page.locator('#teamGallery .team-member').count() == 4
    assert 'Orchestrating' in page.locator('#heroTitle').inner_text().title()
    assert page.locator('#heroImg').evaluate('(img) => img.currentSrc.endsWith(".webp")')
    no_overflow(page, 'Home desktop')

    # AJAX route fetch from a template-free Home, then return via cached Home.
    page.locator('.nav-links a[href="team.html"]').click()
    page.locator('#teamCards [data-team-card]').first.wait_for(timeout=10000)
    accessible_shell(page, 'Team route')
    team_order(page)
    assert 'Team' in page.title()
    no_overflow(page, 'Team desktop')
    page.locator('.nav-links a[href="index.html"]').click()
    page.locator('#heroImg').wait_for(timeout=10000)
    assert page.locator('#preloader').is_hidden()  # route return uses curtain, not a new loader
    assert page.locator('#teamGallery .team-member').count() == 4

    # Bootstrap was reduced to used CSS; its only interactive component is a
    # small delegated accordion handler, which must work after route swaps.
    page.locator('.nav-links a[href="faq.html"]').click()
    page.locator('#faqKnowledgeBase').wait_for(timeout=10000)
    a = page.locator('#faqKnowledgeBase [data-bs-target="#faqx1"]')
    b = page.locator('#faqKnowledgeBase [data-bs-target="#faqx2"]')
    a.click(); assert a.get_attribute('aria-expanded') == 'true'
    b.click()
    assert b.get_attribute('aria-expanded') == 'true'
    assert a.get_attribute('aria-expanded') == 'false'
    assert page.locator('#faqx1').evaluate('(el) => getComputedStyle(el).display') == 'none'
    page.locator('#faqSearchInput').fill('consulting')
    assert page.locator('#faqKnowledgeBase .faq-entry:visible').count() > 0
    no_overflow(page, 'FAQ desktop')

    page.goto(base + 'products.html', wait_until='domcontentloaded')
    product_lead = page.locator('.page-hero__lead').inner_text()
    assert 'Soulful Music fragrance is available for purchase' in product_lead
    assert 'We also help other brands develop merchandise and fragrance' in product_lead
    product_intro = page.locator('.product-story__introduction').inner_text()
    assert 'Soulful Music fragrance is an MGV product available for purchase' in product_intro
    assert 'campaign' not in page.locator('.product-story').inner_text().lower()
    product_alts = page.locator('.product-story img').evaluate_all('(imgs) => imgs.map(img => img.alt)')
    assert all('campaign' not in alt.lower() for alt in product_alts), product_alts
    assert page.locator('.product-story__art figcaption span:first-child').all_inner_texts() == ['01 / GOLD', '02 / ROSE']
    assert 'Enquire to purchase' in page.locator('.page-hero__actions').inner_text()
    purchase_cta = page.locator('.page-hero__actions [data-open-conversation]')
    assert 'Soulful Music Fragrance' in purchase_cta.get_attribute('data-context-label')
    purchase_cta.click()
    assert page.locator('#convModal').get_attribute('aria-hidden') == 'false'
    assert page.locator('[name="ind_prod_type"]').input_value() == 'Purchase Inquiry · Soulful Music Fragrance'
    page.keyboard.press('Escape')
    assert 'support sales' in page.locator('.product-story__closing').inner_text()

    page.goto(base + 'booking.html?track=consulting', wait_until='domcontentloaded')
    assert page.locator('#bookingStudio [data-book-track="consulting"]').count() == 1
    assert page.locator('#bookingStudio [data-book-track="project"]').count() == 1
    assert page.locator('#bookingStudio [data-book-track="counseling"]').count() == 1
    assert 'non-clinical personal guidance' in page.locator('#bookingStudio').inner_text().lower()
    assert 'For projects, include the scope' in page.locator('#bookNotes').get_attribute('placeholder')
    page.locator('#bookingStudio [data-book-track="project"]').click()
    assert 'Project scoping discussion' in page.locator('#sumTrackName').inner_text()
    page.locator('#bookingStudio [data-book-track="education"]').click()
    assert 'is-active' in (page.locator('[data-book-track="education"]').get_attribute('class') or '')
    page.locator('#bookingStudio [data-book-entity="organization"]').click()
    assert page.locator('#bookingForm').count() == 1
    page.locator('#bookName').fill('Copy Review')
    page.locator('#bookEmail').fill('copy-review@example.com')
    page.locator('#bookOrgName').fill('Example Organization')
    page.locator('#bookNotes').fill('Discuss the project scope and next steps.')
    page.locator('#bookingForm button[type="submit"]').click()
    request_text = page.locator('#bookConfirmText').inner_text().lower()
    assert 'nothing has been sent' in request_text and 'no time is reserved' in request_text
    assert 'reserved for' not in request_text
    page.locator('.page-hero [data-open-conversation]').first.click()
    assert page.locator('#convModal').get_attribute('aria-hidden') == 'false'
    page.keyboard.press('Escape')
    assert page.locator('#convModal').get_attribute('aria-hidden') == 'true'

    page.goto(base + 'support.html', wait_until='domcontentloaded')
    for area in ('consulting', 'education', 'contracting', 'products'):
        assert page.locator(f'#supportStudio [data-pillar="{area}"]').count() == 1
    assert 'four ventures' in page.locator('.page-hero__lead').inner_text().lower()
    page.locator('#supportStudio [data-pillar="products"]').click()
    assert 'Products & Fragrance' in page.locator('#impactLiveTitle').inner_text()
    page.locator('[data-freq="monthly"]').click()
    assert 'is-active' in (page.locator('[data-freq="monthly"]').get_attribute('class') or '')
    assert page.locator('#supportForm').count() == 1
    page.locator('#supName').fill('Copy Review')
    page.locator('#supEmail').fill('copy-review@example.com')
    page.locator('#supportForm input[name="consent"]').check()
    page.locator('#supportForm button[type="submit"]').click()
    support_text = page.locator('#supReceiptDesc').inner_text().lower()
    assert 'nothing has been sent or paid' in support_text
    assert 'pledge' not in support_text and 'registered' not in support_text
    assert page.locator('#supMailBtn').get_attribute('href').startswith('mailto:')
    footer_logo_aspect(page, 'Hosted footer logo')
    assert not errors, errors
    print('PASS hosted desktop routes, FAQ, booking, support, modal')
    page.close()

def mobile_team(browser, base):
    page = browser.new_page(viewport={'width':390, 'height':844}, is_mobile=True, has_touch=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(base + 'team.html#matute', wait_until='domcontentloaded')
    accessible_shell(page, 'Team mobile')
    page.locator('.skip-link').focus()
    page.keyboard.press('Enter')
    assert page.evaluate('document.activeElement.id') == 'smooth-content'
    team_order(page)
    matute = page.locator('#matute')
    assert matute.get_attribute('data-expanded') == 'true'
    assert page.locator('#endale').get_attribute('data-expanded') == 'false'
    page.locator('#endale [data-team-toggle]').click()
    assert page.locator('#endale').get_attribute('data-expanded') == 'true'
    assert matute.get_attribute('data-expanded') == 'false'
    no_overflow(page, 'Team mobile')
    assert not errors, errors
    page.close()
    for width in [320, 768, 1440]:
        page = browser.new_page(viewport={'width':width, 'height':850})
        page.goto(base+'team.html', wait_until='domcontentloaded')
        team_order(page)
        no_overflow(page, f'Team {width}px')
        page.close()
    print('PASS Team 320/390/768/1440px, direct hash and mobile accordion')

def media_and_fallback(browser, base):
    page = browser.new_page(viewport={'width':390,'height':844})
    page.goto(base+'index.html', wait_until='domcontentloaded')
    page.wait_for_function('getComputedStyle(document.querySelector("#preloader")).display === "none"', timeout=14000)
    video = page.locator('.mom-frame--vid video').first
    assert video.get_attribute('data-poster') is not None
    assert video.get_attribute('poster') is None
    video.evaluate('(el) => el.scrollIntoView({block:"center", inline:"center", behavior:"instant"})')
    page.wait_for_function('document.querySelector(".mom-frame--vid video").hasAttribute("poster")', timeout=10000)
    assert video.get_attribute('poster').endswith('poster-01.jpg')
    page.close()
    anchor = browser.new_page(viewport={'width':390,'height':844})
    anchor.goto(base+'index.html#faq', wait_until='domcontentloaded')
    anchor.wait_for_function('getComputedStyle(document.querySelector("#preloader")).display === "none"', timeout=14000)
    assert abs(anchor.locator('#faq').bounding_box()['y'] - 96) < 24
    assert anchor.evaluate('scrollY') > 0
    anchor.close()
    nojs = browser.new_page(viewport={'width':390,'height':844}, java_script_enabled=False)
    nojs.goto(base+'index.html', wait_until='load')
    assert nojs.locator('#preloader').is_hidden()
    assert nojs.locator('#heroTitle').is_visible()
    assert nojs.locator('#heroFigureClip').evaluate('(el) => getComputedStyle(el).clipPath') in ('none','inset(0px)')
    nojs.goto(base+'team.html', wait_until='load')
    team_order(nojs)
    assert nojs.locator('#nita .team-card__detail').is_visible()
    nojs.close()
    reduce = browser.new_page(viewport={'width':390,'height':844}, reduced_motion='reduce')
    reduce.goto(base+'index.html', wait_until='domcontentloaded')
    reduce.wait_for_function('getComputedStyle(document.querySelector("#preloader")).display === "none"', timeout=10000)
    assert reduce.locator('#heroTitle').is_visible()
    assert reduce.locator('#heroTitle .ch').count() == 0
    assert reduce.locator('.curtain--1').evaluate('(el) => getComputedStyle(el).display') == 'none'
    reduce.goto(base+'team.html', wait_until='domcontentloaded')
    assert reduce.locator('#teamCards').is_visible()
    assert reduce.locator('#joel .team-card__detail').is_visible()
    reduce.goto(base+'moments.html', wait_until='domcontentloaded')
    film = reduce.locator('.score-film__stage video').first
    film.evaluate('(el) => el.scrollIntoView({block:"center", behavior:"instant"})')
    reduce.wait_for_function('document.querySelector(".score-film__stage video").hasAttribute("poster")', timeout=10000)
    assert film.evaluate('(el) => el.paused')
    reduce.close()
    missing = browser.new_page(viewport={'width':390,'height':844})
    missing_errors = []
    missing.on('pageerror', lambda e: missing_errors.append(str(e)))
    missing.route('**/vendor/gsap/gsap.min.js', lambda route: route.abort())
    missing.goto(base+'index.html', wait_until='domcontentloaded')
    missing.wait_for_function('getComputedStyle(document.querySelector("#preloader")).display === "none"', timeout=10000)
    assert missing.locator('#heroTitle').is_visible()
    assert missing.evaluate('document.documentElement.classList.contains("no-anim")')
    missing.goto(base+'team.html', wait_until='domcontentloaded')
    assert missing.locator('#nita .team-card__detail').is_visible()
    assert missing.locator('#nita .team-card__toggle').is_hidden()
    assert not missing_errors, missing_errors
    missing.close()
    print('PASS deferred posters, reduced-motion stills, no-JS and missing-library fallbacks')

def offline_preview(browser):
    ctx = browser.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True, offline=True)
    page = ctx.new_page()
    page.add_init_script(LIFT_FRAMES)
    remote = []
    errors = []
    page.on('request', lambda r: remote.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto((ROOT/'mgv-standalone.html').as_uri(), wait_until='domcontentloaded', timeout=60000)
    accessible_shell(page, 'Offline standalone')
    assert page.locator('#preloader').is_visible()
    assert page.locator('#preloaderLogo').evaluate('(img) => img.complete && img.naturalWidth > 0')
    page.wait_for_function('document.querySelector("#preCount").textContent === "100"', timeout=12000)
    page.wait_for_function('getComputedStyle(document.querySelector("#preloader")).display === "none"', timeout=16000)
    upward_lift(page, 'Offline preview', max_gap=2200)
    assert page.locator('#heroImg').evaluate('(img) => img.complete && img.naturalWidth > 0')
    assert page.locator('template[data-route]').count() == 13
    assert page.locator('#teamGallery .team-member').count() == 4
    # Native-looking navigation stays within the same offline file.
    page.locator('#navBurger').click()
    page.locator('.menu-links a[href="team.html"]').click()
    page.locator('#teamCards [data-team-card]').first.wait_for(timeout=10000)
    team_order(page)
    assert page.locator('#joel img').first.evaluate('(img) => img.complete && img.naturalWidth > 0')
    page.wait_for_function('getComputedStyle(document.querySelector(".curtain--1")).display === "none"', timeout=10000)
    # Video and its poster are embedded and can be reached without a network.
    page.evaluate("window.navigateMGV('moments.html')")
    page.locator('.score-film__stage video').first.wait_for(timeout=10000)
    assert page.locator('.score-film__stage source').first.get_attribute('src').startswith('data:video/mp4;base64,')
    film = page.locator('.score-film__stage video').first
    poster = film.get_attribute('poster') or film.get_attribute('data-poster') or ''
    assert poster.startswith('data:image/jpeg;base64,'), poster[:80]
    page.locator('.score-film__stage video').first.scroll_into_view_if_needed(timeout=10000)
    page.wait_for_function('document.querySelector(".score-film__stage video").hasAttribute("poster")', timeout=10000)
    no_overflow(page, 'Offline preview')
    assert not remote, remote
    assert not errors, errors
    ctx.close()
    print('PASS offline standalone routes, images and embedded videos; zero HTTP requests')

def main():
    server = ThreadingHTTPServer(('127.0.0.1',0), functools.partial(QuietHandler, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, args=['--no-sandbox'])
        try:
            desktop_routes(browser, base)
            mobile_team(browser, base)
            media_and_fallback(browser, base)
            offline_preview(browser)
        finally:
            browser.close()
            server.shutdown()

if __name__=='__main__':
    main()
