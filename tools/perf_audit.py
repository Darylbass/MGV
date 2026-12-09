#!/usr/bin/env python3
"""Repeatable local first-screen audit; no external services or persistent server.

Uses an HTTP server in a daemon thread while this command runs. The constrained
profile is synthetic (1.6 Mbps / 150 ms RTT / 4x CPU), not a field guarantee.
Run: python3 tools/perf_audit.py --cases local constrained standalone standalone-cpu
"""
import argparse
import functools
import json
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
MONITOR = r"""
(() => {
  const marks = window.__auditMarks = {};
  const record = (name) => { if (!(name in marks)) marks[name] = Math.round(performance.now()); };
  const data = window.__auditData = { paint: [], longTasks: [], lcp: null };
  try {
    new PerformanceObserver(list => list.getEntries().forEach(e => data.paint.push({name:e.name, start:Math.round(e.startTime)})))
      .observe({type:'paint', buffered:true});
    new PerformanceObserver(list => list.getEntries().forEach(e => {data.lcp = Math.round(e.startTime);}))
      .observe({type:'largest-contentful-paint', buffered:true});
    new PerformanceObserver(list => list.getEntries().forEach(e => data.longTasks.push(Math.round(e.duration))))
      .observe({type:'longtask', buffered:true});
  } catch (_) {}
  document.addEventListener('DOMContentLoaded', () => record('domReady'), {once:true});
  window.addEventListener('load', () => record('load'), {once:true});
  const run = () => {
    const preloader = document.querySelector('#preloader');
    if (preloader && getComputedStyle(preloader).display !== 'none') {
      record('loaderVisible');
      const count = document.querySelector('#preCount');
      if (count && /^\d{3}$/.test(count.textContent)) record('loaderCountVisible');
      if (count?.textContent === '100') record('loaderCountComplete');
      const logo = document.querySelector('#preloaderLogo');
      if (logo?.complete && logo.naturalWidth && +getComputedStyle(logo).opacity > .1)
        record('loaderLogoVisible');
    }
    const cover = document.querySelector('.curtain--1');
    const nav = document.querySelector('#navbar');
    const title = document.querySelector('#hero h1, .page-hero__title');
    const over = preloader && getComputedStyle(preloader).display !== 'none' &&
      +getComputedStyle(preloader).opacity > .05;
    const behindCurtain = cover && getComputedStyle(cover).display !== 'none' &&
      getComputedStyle(cover).transform !== 'matrix(1, 0, 0, 0, 0, 0)' &&
      getComputedStyle(cover).transform !== 'none';
    if (preloader && !over) record('overlayGone');
    if (nav && (!preloader || !over) && !behindCurtain && +getComputedStyle(nav).opacity > .75) {
      const anchor = nav.querySelector('a');
      if (anchor && anchor.getBoundingClientRect().width > 0) record('navAvailable');
    }
    if (title && (!preloader || !over) && !behindCurtain && +getComputedStyle(title).opacity > .75) {
      const char = title.querySelector('.ch, .page-title__inner');
      if (!char || (+getComputedStyle(char).opacity > .3 &&
          Math.abs(new DOMMatrix(getComputedStyle(char).transform).m42) < char.getBoundingClientRect().height * .7))
        record('headingVisible');
    }
    if (nav && title && marks.navAvailable && marks.headingVisible) record('usableFirstScreen');
    if (!marks.usableFirstScreen) requestAnimationFrame(run);
  };
  requestAnimationFrame(run);
})();
"""

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

def inspect(page):
    return page.evaluate("""() => {
      const n = performance.getEntriesByType('navigation')[0];
      const resources = performance.getEntriesByType('resource').filter(e => !e.name.startsWith('data:'));
      const hero = document.querySelector('#heroImg');
      const loader = window.__mgvLoader;
      return {
        marks: window.__auditMarks || {},
        loaderTiming: loader && {
          counter100: Math.round(loader.completedAt || 0),
          curtainLift: Math.round(loader.liftAt || 0),
          homeUncovered: Math.round(loader.homeShownAt || 0)
        },
        paint: window.__auditData?.paint || [],
        lcp: window.__auditData?.lcp ?? null,
        longTaskCount: window.__auditData?.longTasks.length ?? 0,
        longTaskBlockingMs: Math.round((window.__auditData?.longTasks || []).reduce((sum,t) => sum + Math.max(0,t - 50), 0)),
        navigation: n && { domContentLoaded: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), responseEnd: Math.round(n.responseEnd), htmlBytes: n.decodedBodySize },
        resourceCount: resources.length,
        resourceBytes: resources.reduce((sum, e) => sum + (e.decodedBodySize || 0), 0),
        largestResources: resources.sort((a,b) => (b.decodedBodySize || 0) - (a.decodedBodySize || 0)).slice(0,10).map(e => ({
          name: e.name.replace(/^https?:\\/\\/[^/]+\\//, ''), bytes: e.decodedBodySize,
          end: Math.round(e.responseEnd), duration: Math.round(e.duration)
        })),
        heroImageReady: hero ? (hero.complete && hero.naturalWidth > 0) : null,
        teamCardCount: document.querySelectorAll('#teamCards [data-team-card]').length,
      };
    }""")

def audit(browser, name, url, throttle_net=False, cpu4=False, wait_ms=7500):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1)
    ctx.add_init_script(MONITOR)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)[:220]))
    cdp = ctx.new_cdp_session(page)
    cdp.send('Network.enable')
    cdp.send('Network.setCacheDisabled', {'cacheDisabled': True})
    if throttle_net:
        cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency':150,
                 'downloadThroughput': 1_600_000/8, 'uploadThroughput':750_000/8})
    if cpu4:
        cdp.send('Emulation.setCPUThrottlingRate', {'rate':4})
    try:
        page.goto(url, wait_until='domcontentloaded', timeout=90000)
        page.wait_for_timeout(wait_ms)
        result = inspect(page)
        result.update({'name':name, 'errors':errors})
    except Exception as e:
        result = {'name':name, 'error':str(e)[:400], 'errors':errors}
    finally:
        ctx.close()
    return result

def main():
    p = argparse.ArgumentParser()
    p.add_argument('--cases', nargs='+', default=['local', 'constrained', 'team', 'standalone', 'standalone-cpu'])
    p.add_argument('--output', help='Optional path to save JSON results')
    p.add_argument('--wait-ms', type=int, default=7500)
    args = p.parse_args()
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}/'
    definitions = {
      'local': (base+'index.html', False, False),
      'constrained': (base+'index.html', True, True),
      'team': (base+'team.html', True, True),
      'standalone': ((ROOT/'mgv-standalone.html').as_uri(), False, False),
      'standalone-cpu': ((ROOT/'mgv-standalone.html').as_uri(), False, True),
    }
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, args=['--no-sandbox'])
        results = [audit(browser, name, *definitions[name], wait_ms=args.wait_ms) for name in args.cases]
        browser.close()
    server.shutdown()
    print(json.dumps(results, indent=2))
    if args.output:
        Path(args.output).write_text(json.dumps(results, indent=2) + '\n')

if __name__ == '__main__':
    main()
