#!/usr/bin/env python3
"""Build the offline, single-file MGV preview from the multi-page project."""
import base64
import mimetypes
import re
from html import escape, unescape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def datauri(rel: str) -> str:
    path = ROOT / rel
    media_type = mimetypes.guess_type(path)[0] or "application/octet-stream"
    return f"data:{media_type};base64," + base64.b64encode(path.read_bytes()).decode()

html = (ROOT / "index.html").read_text()

# The hosted Home page contains no other routes: don't make every visitor
# download thirteen unused pages. Bundle the direct pages only in this offline
# preview, using their <main> as the single source of truth for each route.
route_names = (
    "vision.html", "ventures.html", "consulting.html", "education.html",
    "contracting.html", "products.html", "voices.html", "team.html",
    "faq.html", "moments.html", "booking.html", "support.html", "legal.html",
)
templates = []
for route in route_names:
    source = (ROOT / route).read_text()
    main = re.search(r'<main id="smooth-content"[^>]*>(.*?)</main>', source, flags=re.S)
    title = re.search(r'<title>(.*?)</title>', source, flags=re.S)
    if not main or not title:
        raise ValueError(f"Missing route main/title in {route}")
    templates.append(
        f'<template data-route="{route}" data-title="{escape(unescape(title.group(1)), quote=True)}">'
        f'{main.group(1)}</template>'
    )
marker = '<!-- ══════════════ CONTEXTUAL CONVERSATION STUDIO ══════════════ -->'
if html.count(marker) != 1:
    raise ValueError("Could not locate the Home page's global conversation modal")
html = html.replace(marker, '<!-- Offline route templates: bundled at build time -->\n'
                    + '\n'.join(templates) + '\n' + marker, 1)

# Inline the self-hosted font faces, used Bootstrap declarations and site CSS.
# The hosted Home asynchronously activates its styles after the loader paints;
# the preview has all three already inline. It needs no no-JS network fallback.
html = re.sub(
    r'(<noscript>\s*)(?:<link rel="stylesheet" href="(?:vendor/fonts/fonts\.css|vendor/bootstrap/bootstrap-used\.css|css/style\.css)">\s*){3}',
    r'\1', html, count=1,
)
fonts = (ROOT / "vendor/fonts/fonts.css").read_text()
fonts = re.sub(r"url\((f\d+\.woff2)\)", lambda m: f"url({datauri('vendor/fonts/' + m.group(1))})", fonts)
html = html.replace(
    '<link rel="preload" as="style" href="vendor/fonts/fonts.css">\n<link rel="stylesheet" href="vendor/fonts/fonts.css" media="print" data-mgv-style>',
    "<style>\n" + fonts + "\n</style>",
)
html = html.replace(
    '<link rel="stylesheet" href="vendor/bootstrap/bootstrap-used.css" media="print" data-mgv-style>',
    "<style>\n" + (ROOT / "vendor/bootstrap/bootstrap-used.css").read_text() + "\n</style>",
)
css = (ROOT / "css/style.css").read_text().replace(
    'url("../assets/img/noise.png")', 'url(' + datauri("assets/img/noise.png") + ')'
)
html = html.replace(
    '<link rel="preload" as="style" href="css/style.css">\n<link rel="stylesheet" href="css/style.css" media="print" data-mgv-style>',
    "<style>\n" + css + "\n</style>",
)

# Inline all self-hosted JavaScript.
for rel in (
    "vendor/gsap/gsap.min.js",
    "vendor/gsap/ScrollTrigger.min.js",
    "vendor/lenis/lenis.min.js",
    "js/main.js",
):
    html = html.replace(f'<script src="{rel}"></script>', "<script>\n" + (ROOT / rel).read_text() + "\n</script>")

# The standalone has no network for responsive candidates. Keep the <img> src
# fallback and embed its optimized full-size WebP instead of the larger JPEG.
html = re.sub(r' srcset="[^"]+"(?: sizes="[^"]+")?', '', html)
html = html.replace('assets/img/hero-live.jpg', 'assets/img/hero-live-1600.webp')
html = html.replace('assets/img/vision-live.jpg', 'assets/img/vision-live-1600.webp')
html = html.replace('assets/logo-mono-black.png', 'assets/logo-mono-black-256.webp')
html = html.replace('assets/logo-full-white.png', 'assets/logo-full-white-800.webp')
for portrait in (
    'team-joel-stripes', 'team-brenda-mbock', 'team-djeuta-daryl',
    'team-endale-yvette', 'team-nita-portrait', 'team-matute-sally',
    'team-joel-editorial', 'team-daryl-editorial', 'team-nita-editorial',
):
    width = 960 if (ROOT / f'assets/img/{portrait}-960.webp').exists() else 480
    html = html.replace(f'assets/img/{portrait}.jpg', f'assets/img/{portrait}-{width}.webp')

# Embed each asset once; duplicated elements in route templates resolve through a manifest.
seen: dict[str, int] = {}
def replace_asset(match: re.Match) -> str:
    attr, rel = match.group(1), match.group(2)
    if rel not in seen:
        seen[rel] = len(seen)
        return f'{attr}="{datauri(rel)}" data-mk="k{seen[rel]}"'
    attr_map = {"src": "data-wsrc", "poster": "data-wposter", "data-poster": "data-wposter",
                "href": "data-whref", "content": "data-wcontent"}
    return f'{attr}="" {attr_map[attr]}="k{seen[rel]}"'

html = re.sub(r'(?<![\w-])(data-poster|src|poster|href|content)="(assets/[A-Za-z0-9_\-./]+)"',
              replace_asset, html)
resolver = '''<script>
(function(){
  var M={};var roots=[document];
  document.querySelectorAll('template').forEach(function(t){roots.push(t.content)});
  roots.forEach(function(r){r.querySelectorAll('[data-mk]').forEach(function(e){
    M[e.getAttribute('data-mk')]=e.getAttribute('src')||e.getAttribute('poster')||e.getAttribute('data-poster')||e.getAttribute('href')||e.getAttribute('content');
  })});
  window.__resolveMGVMedia=function(root){['src','poster','href','content'].forEach(function(a){
    var da='data-w'+a;(root||document).querySelectorAll('['+da+']').forEach(function(e){
      var k=e.getAttribute(da);var target=a==='poster'&&e.hasAttribute('data-poster')?'data-poster':a;
      if(M[k])e.setAttribute(target,M[k]);e.removeAttribute(da);
    });
  })};
  window.__resolveMGVMedia(document);
})();
</script>
'''
main_js = (ROOT / "js/main.js").read_text()
html = html.replace("<script>\n" + main_js, resolver + "<script>\n" + main_js)

out = ROOT / "mgv-standalone.html"
out.write_text(html)
print(f"Built {out.name}: {out.stat().st_size / 1e6:.2f} MB; {len(route_names)} embedded route templates")
