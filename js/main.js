/* ════════════════════════════════════════════════════════════
   MBOCK GLOBAL VENTURES — interaction, studio & curtain router
   Lenis · GSAP · WebGL · Contextual Intake · Booking · Support
   ════════════════════════════════════════════════════════════ */
(async () => {
'use strict';

/* Home paints its inline-styled preloader while the rest of its styles load
   asynchronously. Do not measure layouts or initialize WebGL until they apply. */
if (window.__mgvStylesReady) {
  await window.__mgvStylesReady;
  await new Promise(resolve => requestAnimationFrame(resolve));
}

/* A missing animation dependency must not leave Home behind the cover or
   throw before the static page and ordinary links become usable. */
if (!window.gsap || !window.ScrollTrigger) {
  window.__mgvLoader?.claim();
  document.documentElement.classList.remove('mgv-loading');
  document.documentElement.classList.add('no-anim');
  return;
}
gsap.registerPlugin(ScrollTrigger);

const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
const $  = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const lerp = (a, b, t) => a + (b - a) * t;

/* Sandbox-safe session memory (never throws SecurityError in opaque iframes) */
const memStore = {};
const safeSet = (k, v) => {
  memStore[k] = String(v);
  try { window.sessionStorage.setItem(k, String(v)); } catch { /* sandboxed */ }
};
const safePushState = (state, url) => {
  try { window.history.pushState(state, '', url); } catch { /* sandboxed srcdoc/blob */ }
};

/* Shared prefill state carried from Conversation Modal -> Booking / Support */
window.__mgvPrefill = window.__mgvPrefill || {};

/* Cleanup bucket for page-scoped observers, intervals, RAFs & ScrollTriggers */
let pageCleanups = [];
let footerClockTimer = null;
const onPageCleanup = fn => pageCleanups.push(fn);
function runPageCleanups() {
  while (pageCleanups.length) {
    try { pageCleanups.pop()(); } catch { /* noop */ }
  }
  if (window.ScrollTrigger) {
    ScrollTrigger.getAll().forEach(st => st.kill());
  }
}

/* ───────────────────────── LENIS SMOOTH SCROLL ───────────────────────── */
let lenis = null;
if (!prefersReduced && window.Lenis) {
  lenis = new Lenis({ duration: 1.12, smoothWheel: true, wheelMultiplier: 1, touchMultiplier: 1.6 });
  lenis.on('scroll', () => window.ScrollTrigger && ScrollTrigger.update());
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

const scrollToTarget = (target, offset = -96, immediate = false) => {
  if (target === 0 || target === document.body) {
    if (lenis) lenis.scrollTo(0, { immediate, duration: immediate ? 0 : 1.1 });
    else window.scrollTo({ top: 0, behavior: immediate ? 'auto' : 'smooth' });
    return;
  }
  const el = typeof target === 'string' ? $(target) : target;
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset, immediate, duration: immediate ? 0 : 1.25, easing: t => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + offset, behavior: immediate ? 'auto' : 'smooth' });
};

/* Clipboard helper with textarea fallback */
async function copyTextSafe(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.appendChild(t);
    t.select();
    try { document.execCommand('copy'); } catch { /* noop */ }
    t.remove();
    return true;
  }
}

function downloadBlobFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 400);
}

/* ───────────────────────── TEXT SPLITTING HELPERS ───────────────────────── */
function splitChars(el) {
  if (el.dataset.splitDone) return $$('.ch', el);
  el.dataset.splitDone = '1';
  const process = node => {
    if (node.nodeType === 3) {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        const w = document.createElement('span'); w.className = 'word';
        [...part].forEach(c => {
          const s = document.createElement('span'); s.className = 'ch'; s.textContent = c;
          w.appendChild(s);
        });
        frag.appendChild(w);
      });
      node.replaceWith(frag);
    } else if (node.nodeType === 1) [...node.childNodes].forEach(process);
  };
  [...el.childNodes].forEach(process);
  return $$('.ch', el);
}

function splitWords(el) {
  if (!el || el.dataset.wordsDone) return el ? $$('.w', el) : [];
  el.dataset.wordsDone = '1';
  const out = [];
  const process = node => {
    if (node.nodeType === 3) {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        const s = document.createElement('span'); s.className = 'w'; s.textContent = part;
        frag.appendChild(s); out.push(s);
      });
      node.replaceWith(frag);
    } else if (node.nodeType === 1) [...node.childNodes].forEach(process);
  };
  [...el.childNodes].forEach(process);
  return out;
}

/* ───────────────────────── NAVBAR & MOBILE MENU ───────────────────────── */
const navbar = $('#navbar');
let lastScroll = 0, menuOpen = false, modalOpenCount = 0;

function lockBodyScroll(lock) {
  if (lock) {
    modalOpenCount++;
    if (lenis) lenis.stop();
    document.documentElement.style.overflow = 'hidden';
  } else {
    modalOpenCount = Math.max(0, modalOpenCount - 1);
    if (modalOpenCount === 0 && !menuOpen) {
      if (lenis) lenis.start();
      document.documentElement.style.overflow = '';
    }
  }
}

function onScrollFrame(scrollY) {
  if (!navbar) return;
  navbar.classList.toggle('is-scrolled', scrollY > 40);
  const delta = scrollY - lastScroll;
  if (!menuOpen && modalOpenCount === 0) {
    if (scrollY > 560 && delta > 3) navbar.classList.add('is-minimal');
    else if (delta < -3 || scrollY < 380) navbar.classList.remove('is-minimal');
  }
  lastScroll = scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const prog = $('#navProgress');
  if (prog) prog.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0})`;
}
if (lenis) lenis.on('scroll', ({ scroll }) => onScrollFrame(scroll));
else window.addEventListener('scroll', () => onScrollFrame(window.scrollY), { passive: true });

/* Nav active highlight + liquid gold blob */
let moveNavBlob = () => {};
if (!isTouch && !prefersReduced && $('#navLinks') && $('#navBlob')) {
  const linksWrap = $('#navLinks'), blob = $('#navBlob');
  moveNavBlob = link => {
    if (!link) { gsap.to(blob, { opacity: 0, duration: 0.3 }); return; }
    gsap.to(blob, {
      x: link.offsetLeft, width: link.offsetWidth, opacity: 1,
      duration: 0.45, ease: 'expo.out'
    });
  };
  $$('.nav-links a').forEach(l => l.addEventListener('mouseenter', () => moveNavBlob(l)));
  linksWrap.addEventListener('mouseleave', () => {
    const active = $('.nav-links a.is-active') || $('.nav-links a.is-page-active');
    moveNavBlob(active || null);
  });
}

function syncActiveNavForRoute(routeFile) {
  const clean = (routeFile || 'index.html').replace(/^\.\//, '');
  const venturePages = ['ventures.html', 'consulting.html', 'education.html', 'contracting.html', 'products.html'];
  const mapTarget = venturePages.includes(clean) ? 'ventures.html'
    : (clean === 'faq.html' || clean === 'team.html') ? clean
    : clean;
  const matchesRoute = a => {
    const href = (a.getAttribute('href') || '').split('?')[0].split('#')[0];
    return clean === 'index.html' ? href === 'index.html' : href === mapTarget;
  };
  $$('.nav-links a').forEach(a => {
    const match = matchesRoute(a);
    a.classList.toggle('is-page-active', match);
    a.classList.remove('is-active');
    if (match) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  $$('.menu-links a, #navDock a').forEach(a => {
    if (matchesRoute(a)) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  const active = $('.nav-links a.is-page-active');
  setTimeout(() => moveNavBlob(active || null), 60);
}

if (!isTouch && !prefersReduced && $('#navPill')) {
  const pill = $('#navPill');
  pill.addEventListener('mousemove', e => {
    const r = pill.getBoundingClientRect();
    pill.style.setProperty('--gx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
  });
  pill.addEventListener('mouseleave', () => pill.style.setProperty('--gx', '50%'));
}

if (isTouch && $('#navPill')) {
  $('#navPill').addEventListener('click', e => {
    if (navbar.classList.contains('is-minimal') && !e.target.closest('#navDock')) {
      e.preventDefault();
      openMenu();
    }
  });
}

const burger = $('#navBurger'), overlay = $('#menuOverlay');
let menuTl = null;
if (burger && overlay) {
  menuTl = gsap.timeline({ paused: true })
    .set(overlay, { visibility: 'visible' })
    .to(overlay, { clipPath: 'inset(0% 0 0% 0)', duration: 0.72, ease: 'expo.inOut' })
    .fromTo('.menu-link', { y: 46, opacity: 0 }, { y: 0, opacity: 1, duration: 0.62, stagger: 0.05, ease: 'expo.out' }, '-=0.3')
    .fromTo('.menu-subpills, .menu-meta > div', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.06, ease: 'expo.out' }, '-=0.45');
  menuTl.eventCallback('onReverseComplete', () => gsap.set(overlay, { visibility: 'hidden' }));
  burger.addEventListener('click', () => (menuOpen ? closeMenu() : openMenu()));
}

function openMenu() {
  if (!menuTl) return;
  menuOpen = true;
  burger.classList.add('is-open');
  burger.setAttribute('aria-expanded', 'true');
  navbar.classList.remove('is-minimal');
  if (lenis) lenis.stop();
  if (prefersReduced) {
    gsap.set(overlay, { visibility: 'visible', clipPath: 'inset(0% 0 0% 0)' });
    gsap.set('.menu-link, .menu-subpills, .menu-meta > div', { clearProps: 'all', opacity: 1, y: 0 });
  } else menuTl.timeScale(1).play();
}
function closeMenu(after) {
  if (!menuTl || !menuOpen) { if (after) after(); return; }
  menuOpen = false;
  burger.classList.remove('is-open');
  burger.setAttribute('aria-expanded', 'false');
  if (modalOpenCount === 0 && lenis) lenis.start();
  if (prefersReduced) {
    menuTl.pause(0);
    gsap.set(overlay, { visibility: 'hidden', clipPath: 'inset(0 0 100% 0)' });
    if (after) after();
    return;
  }
  menuTl.timeScale(1.45).reverse();
  if (after) setTimeout(after, 360);
}

/* ───────────────────────── CUSTOM CURSOR ───────────────────────── */
if (!isTouch && !prefersReduced && $('#cursorDot') && $('#cursorRing')) {
  const dot = $('#cursorDot'), ring = $('#cursorRing'), label = $('#cursorLabel');
  let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
  addEventListener('mousemove', e => {
    document.documentElement.classList.add('cursor-active');
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`;
  }, { passive: true });
  gsap.ticker.add(() => {
    rx = lerp(rx, mx, 0.16); ry = lerp(ry, my, 0.16);
    ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)${ring.classList.contains('is-down') ? ' scale(.8)' : ''}`;
  });
  addEventListener('mousedown', () => ring.classList.add('is-down'));
  addEventListener('mouseup', () => ring.classList.remove('is-down'));
  const hoverables = 'a, button, .svc-row, .accordion-button, .track-card, .cal-day.is-avail, .slot-btn, .pillar-card, .tier-btn, .entity-tab, .archive-item, .mom-frame, [data-cursor]';
  document.addEventListener('mouseover', e => {
    const t = e.target.closest(hoverables);
    ring.classList.toggle('is-link', !!t);
    const c = e.target.closest('[data-cursor]');
    const innerLink = e.target.closest('a, button');
    const showView = c && !(innerLink && c !== innerLink && c.contains(innerLink));
    ring.classList.toggle('is-view', !!showView);
    if (label) label.textContent = showView ? (c.dataset.cursorLabel || 'View') : '';
  });
}

/* ───────────────────────── WEBGL LIQUID-METAL PAGE BACKGROUND ───────────────────────── */
(function initMetalBG() {
  const canvas = $('#bgMetal');
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) { canvas.remove(); return; }
  const vsSrc = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fsSrc = `
precision highp float;
uniform float uTime;uniform vec2 uRes;uniform vec2 uMouse;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.55;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.02+vec2(13.7,7.1);a*=.5;}return v;}
float height(vec2 p){
  float t=uTime*.024;
  vec2 q=vec2(fbm(p*.85+t),fbm(p*.85-t*.6));
  vec2 r=vec2(fbm(p*1.25+q*1.5+vec2(1.7,9.2)+t*.35),fbm(p*1.25+q*1.5+vec2(8.3,2.8)-t*.28));
  return fbm(p*1.1+r*1.9);
}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.-uRes)/min(uRes.x,uRes.y);
  vec2 m=(uMouse-.5)*.35;
  vec2 sp=uv+m;
  float h=height(sp);
  float e=.014;
  float hx=height(sp+vec2(e,0.))-h;
  float hy=height(sp+vec2(0.,e))-h;
  vec3 n=normalize(vec3(-hx/e*.55,-hy/e*.55,1.));
  vec3 L=normalize(vec3(-.42,.6,.8));
  float diff=max(dot(n,L),0.);
  vec3 H=normalize(L+vec3(0.,0.,1.));
  float nd=max(dot(n,H),0.);
  float spec=pow(nd,26.)*.35+pow(nd,110.)*.85;
  vec3 base=vec3(.984,.980,.971);
  vec3 pearl=vec3(.868,.861,.842);
  vec3 gold=vec3(.682,.53,.215);
  vec3 col=mix(base,pearl,smoothstep(.28,.92,h)*.5);
  float vein=smoothstep(.54,.68,h)*smoothstep(.78,.64,h);
  col=mix(col,gold,vein*.28);
  col+=spec*vec3(1.,.985,.955)*(.3+.4*diff);
  col=mix(col,base,smoothstep(.5,1.45,length(uv)));
  gl_FragColor=vec4(col,1.);
}`;
  const compile = (type, src) => {
    const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  };
  const vs = compile(gl.VERTEX_SHADER, vsSrc), fs = compile(gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) { canvas.remove(); return; }
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const uRes = gl.getUniformLocation(prog, 'uRes');
  const uMouse = gl.getUniformLocation(prog, 'uMouse');

  const SCALES = [0.4, 0.3, 0.22];
  let qIdx = 0, frozen = false;
  function resize() {
    canvas.width  = Math.max(2, Math.round(canvas.clientWidth  * SCALES[qIdx]));
    canvas.height = Math.max(2, Math.round(canvas.clientHeight * SCALES[qIdx]));
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  resize();
  addEventListener('resize', resize);

  let tmx = .5, tmy = .5, smx = .5, smy = .5;
  if (!isTouch) addEventListener('mousemove', e => { tmx = e.clientX / innerWidth; tmy = e.clientY / innerHeight; }, { passive: true });

  const start = performance.now();
  let running = true, frameAcc = 0, frameN = 0;
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running && !prefersReduced && !frozen) requestAnimationFrame(loop);
  });
  function draw() {
    smx = lerp(smx, tmx, .03); smy = lerp(smy, tmy, .03);
    gl.uniform1f(uTime, (performance.now() - start) / 1000);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform2f(uMouse, smx, smy);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop() {
    if (!running) return;
    const t0 = performance.now();
    draw();
    const dt = performance.now() - t0;
    frameAcc += dt; frameN++;
    if (frameN >= 40) {
      if (frameAcc / frameN > 42) {
        if (qIdx < SCALES.length - 1) { qIdx++; resize(); }
        else { frozen = true; return; }
      }
      frameAcc = 0; frameN = 0;
    }
    requestAnimationFrame(loop);
  }
  if (prefersReduced) {
    gl.uniform1f(uTime, 14); gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform2f(uMouse, .5, .5); gl.drawArrays(gl.TRIANGLES, 0, 3);
  } else requestAnimationFrame(loop);
})();

/* ───────────────────────── CLICK BURST PARTICLES ───────────────────────── */
if (!isTouch && !prefersReduced && $('#burstCanvas')) {
  const cv = $('#burstCanvas'), ctx = cv.getContext('2d');
  let parts = [], raf = null;
  const fit = () => { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; ctx.scale(devicePixelRatio, devicePixelRatio); };
  fit(); addEventListener('resize', () => { ctx.setTransform(1, 0, 0, 1, 0, 0); fit(); });
  addEventListener('pointerdown', e => {
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.5;
      const sp = 2.4 + Math.random() * 5.0;
      parts.push({
        x: e.clientX, y: e.clientY,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 1, size: 1.5 + Math.random() * 2.5,
        gold: Math.random() > 0.62
      });
    }
    if (!raf) loop();
  }, { passive: true });
  function loop() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life > 0.02);
    parts.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      p.vx *= 0.94; p.vy = p.vy * 0.94 + 0.12;
      p.life *= 0.94;
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.gold ? '#a8842f' : '#0b0b0d';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * p.life, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
    raf = parts.length ? requestAnimationFrame(loop) : (ctx.clearRect(0, 0, innerWidth, innerHeight), null);
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
   CONTEXTUAL "START A CONVERSATION" MODAL (INDIVIDUAL VS. ORGANIZATION)
   ═══════════════════════════════════════════════════════════════════════════ */
const IND_CONTEXT_SCHEMAS = {
  education: {
    tag: 'Individual · Music training',
    placeholder: 'Tell us your instrument or voice, experience and learning goals...',
    fields: `
      <div class="row g-3">
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Instrument or voice</label><input type="text" name="ind_instrument" class="mgv-input" placeholder="e.g., piano, vocals or drums"></div></div>
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Experience level</label><select name="ind_level" class="mgv-select"><option>Beginner</option><option selected>Developing</option><option>Advanced</option><option>Professional</option></select></div></div>
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Training format</label><select name="ind_format" class="mgv-select"><option>One-to-one mentorship</option><option>Group masterclass</option><option>Audition or worship preparation</option></select></div></div>
      </div>`
  },
  contracting: {
    tag: 'Individual · Musician contracting',
    placeholder: 'Tell us about your event, or share a short bio and portfolio if you want to join the MGV roster...',
    fields: `
      <div class="row g-3">
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Your interest</label><select name="ind_contract_mode" class="mgv-select"><option value="Hire Musicians">Hire musicians for my project</option><option value="Join Roster">Ask about joining the MGV roster</option></select></div></div>
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Instrument or event date</label><input type="text" name="ind_inst_date" class="mgv-input" placeholder="e.g., keys and bass · Oct 18 · PA"></div></div>
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Portfolio or performance video</label><input type="url" name="ind_portfolio" class="mgv-input" placeholder="https://youtu.be/..."></div></div>
      </div>`
  },
  consulting: {
    tag: 'Individual · Consulting',
    placeholder: 'Describe your project or goal and how you would like MGV to help...',
    fields: `
      <div class="row g-3">
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">What would you like help with?</label><select name="ind_focus" class="mgv-select"><option>Music release or tour</option><option>Brand or business planning</option><option>Live production or creative direction</option><option>One-to-one strategy</option></select></div></div>
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">When would you like to start?</label><select name="ind_timeline" class="mgv-select"><option>Within 30 days</option><option selected>1–3 months</option><option>3–6 months</option><option>Still exploring</option></select></div></div>
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Estimated project budget</label><select name="ind_budget" class="mgv-select"><option>Under $2,500</option><option selected>$2,500 – $7,500</option><option>$7,500 – $15,000+</option><option>Not sure yet</option></select></div></div>
      </div>`
  },
  products: {
    tag: 'Individual · Products and fragrance',
    placeholder: 'Ask about the Soulful Music fragrance or describe the product line you want to develop...',
    fields: `
      <div class="row g-3">
        <div class="col-md-6"><div class="mgv-field mb-0"><label class="mgv-label">Product Interest</label><select name="ind_prod_type" class="mgv-select"><option>Artist or tour merchandise</option><option>Fragrance for my brand</option><option>Limited merchandise and fragrance</option><option>Purchase Inquiry · Soulful Music Fragrance</option></select></div></div>
        <div class="col-md-6"><div class="mgv-field mb-0"><label class="mgv-label">Target date or quantity</label><input type="text" name="ind_edition" class="mgv-input" placeholder="e.g., 100 units · Q4"></div></div>
      </div>`
  },
  support: {
    tag: 'Individual · Support',
    placeholder: 'Tell us which area you would like to support, or share your goals for music education and community performance...',
    fields: `
      <div class="row g-3">
        <div class="col-md-6"><div class="mgv-field mb-0"><label class="mgv-label">Area of interest</label><select name="ind_sup_type" class="mgv-select"><option>Discuss monthly support</option><option>Music education</option><option>Instrument or rehearsal access</option><option>Ask about a scholarship</option></select></div></div>
        <div class="col-md-6"><div class="mgv-field mb-0"><label class="mgv-label">Contact preference</label><select name="ind_pref" class="mgv-select"><option>Email</option><option>Phone / WhatsApp</option><option>Intro call</option></select></div></div>
      </div>`
  },
  general: {
    tag: 'Individual · General inquiry',
    placeholder: 'Tell us what you need help with, your goal and preferred timeline...',
    fields: `
      <div class="row g-3">
        <div class="col-md-6"><div class="mgv-field mb-0"><label class="mgv-label">Timeline</label><select name="ind_timeline" class="mgv-select"><option>Within 30 days</option><option selected>This quarter</option><option>Still exploring</option></select></div></div>
        <div class="col-md-6"><div class="mgv-field mb-0"><label class="mgv-label">Contact preference</label><select name="ind_pref" class="mgv-select"><option>Email</option><option>Intro call</option><option>Phone / WhatsApp</option></select></div></div>
      </div>`
  }
};

const ORG_CONTEXT_SCHEMAS = {
  consulting: {
    tag: 'Organization · Consulting',
    placeholder: 'Tell us your goals, project scope, key people and timeline...',
    fields: `
      <div class="row g-3">
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Project type</label><select name="org_scope" class="mgv-select"><option>Project management and delivery</option><option>Operations improvement</option><option>Multi-site or large event</option><option>Ongoing advisory</option></select></div></div>
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Target timing</label><input type="text" name="org_quarter" class="mgv-input" placeholder="e.g., Q4 2026 · several sites"></div></div>
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Estimated budget</label><select name="org_budget" class="mgv-select"><option>$5,000 – $15,000</option><option selected>$15,000 – $50,000</option><option>$50,000 – $120,000</option><option>$120,000+ / Enterprise</option></select></div></div>
      </div>`
  },
  contracting: {
    tag: 'Organization · Musician contracting',
    placeholder: 'Share the event date, location, instruments, music direction and production needs...',
    fields: `
      <div class="row g-3">
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Event or production type</label><select name="org_prod" class="mgv-select"><option>Conference, festival or worship service</option><option>Tour</option><option>Corporate event</option><option>Studio or broadcast</option></select></div></div>
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Number of musicians</label><select name="org_ensemble" class="mgv-select"><option>Soloist or acoustic duo</option><option>3–5 piece band</option><option selected>Full band and musical director</option><option>Full horn or string section with vocalists</option></select></div></div>
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Event date and venue</label><input type="text" name="org_dates" class="mgv-input" placeholder="e.g., Nov 14–16 · Philadelphia"></div></div>
      </div>`
  },
  education: {
    tag: 'Organization · Music education',
    placeholder: 'Tell us about your institution, the learners and the program you have in mind...',
    fields: `
      <div class="row g-3">
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Program type</label><select name="org_edu_fmt" class="mgv-select"><option>Masterclass or residency</option><option>Custom curriculum</option><option>Music department development</option><option>Faculty or director coaching</option></select></div></div>
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Group size</label><select name="org_cohort" class="mgv-select"><option>Under 25 Participants</option><option selected>25 – 100 Participants</option><option>100–500+ participants</option></select></div></div>
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Preferred schedule</label><input type="text" name="org_term" class="mgv-input" placeholder="e.g., Fall Semester 2026"></div></div>
      </div>`
  },
  products: {
    tag: 'Organization · Products and fragrance',
    placeholder: 'Tell us about your brand, customers and the products you want to develop. Include quantity and timing if known...',
    fields: `
      <div class="row g-3">
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Product type</label><select name="org_sku" class="mgv-select"><option>Brand fragrance</option><option>Branded merchandise</option><option>Co-branded retail products</option><option>Merchandise and fragrance</option></select></div></div>
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Estimated quantity</label><select name="org_units" class="mgv-select"><option>100 – 500 Units</option><option selected>500 – 2,500 Units</option><option>2,500 – 10,000+ Units</option></select></div></div>
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Target date</label><input type="text" name="org_launch" class="mgv-input" placeholder="e.g., December 2026"></div></div>
      </div>`
  },
  support: {
    tag: 'Organization · Support and sponsorship',
    placeholder: 'Tell us about the program, community or event you would like to support and your goals...',
    fields: `
      <div class="row g-3">
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Support interest</label><select name="org_spon" class="mgv-select"><option>Community event support inquiry</option><option>Music education support inquiry</option><option>Instrument access inquiry</option><option>Ongoing partnership inquiry</option></select></div></div>
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Budget range, if known</label><select name="org_spon_tier" class="mgv-select"><option>$1,500 – $5,000</option><option selected>$5,000 – $25,000</option><option>$25,000+ Title Partner</option></select></div></div>
        <div class="col-md-4"><div class="mgv-field mb-0"><label class="mgv-label">Recognition preference</label><select name="org_recog" class="mgv-select"><option>Public recognition, if agreed</option><option>Project update, if agreed</option><option>No public recognition</option></select></div></div>
      </div>`
  },
  general: {
    tag: 'Organization · General inquiry',
    placeholder: 'Tell us about your organization, what you need and your preferred timing...',
    fields: `
      <div class="row g-3">
        <div class="col-md-6"><div class="mgv-field mb-0"><label class="mgv-label">Preferred timing</label><select name="org_window" class="mgv-select"><option>Within 30 days</option><option selected>Within 3 months</option><option>Later this year</option></select></div></div>
        <div class="col-md-6"><div class="mgv-field mb-0"><label class="mgv-label">Estimated project budget</label><select name="org_budget" class="mgv-select"><option>$5,000 – $15,000</option><option selected>$15,000 – $50,000</option><option>$50,000+</option><option>Not sure yet</option></select></div></div>
      </div>`
  }
};

function initConversationModal() {
  const modal = $('#convModal');
  if (!modal) return;
  const ctxBadge = $('#convContextBadge');
  const tabs = $$('.entity-tab', modal);
  const paneInd = $('#paneIndividual', modal);
  const paneOrg = $('#paneOrganization', modal);
  const formInd = $('#formIndividual', modal);
  const formOrg = $('#formOrganization', modal);
  const trackInd = $('#indTrackSelect', modal);
  const trackOrg = $('#orgTrackSelect', modal);
  const ctxInd = $('#indCtxBox', modal);
  const ctxOrg = $('#orgCtxBox', modal);
  const msgInd = $('#indMessage', modal);
  const msgOrg = $('#orgMessage', modal);
  const successBox = $('#convSuccess', modal);
  const formWrap = $('#convFormStage', modal);

  let activeEntity = 'individual';
  let lastBriefText = '';
  let lastMailto = '';

  function renderContextualFields() {
    if (trackInd && ctxInd) {
      const cfg = IND_CONTEXT_SCHEMAS[trackInd.value] || IND_CONTEXT_SCHEMAS.general;
      ctxInd.innerHTML = `<span class="ctx-subbox__tag">${cfg.tag}</span>${cfg.fields}`;
      if (msgInd) msgInd.placeholder = cfg.placeholder;
    }
    if (trackOrg && ctxOrg) {
      const cfg = ORG_CONTEXT_SCHEMAS[trackOrg.value] || ORG_CONTEXT_SCHEMAS.general;
      ctxOrg.innerHTML = `<span class="ctx-subbox__tag">${cfg.tag}</span>${cfg.fields}`;
      if (msgOrg) msgOrg.placeholder = cfg.placeholder;
    }
  }

  function setEntity(entity) {
    activeEntity = entity === 'organization' ? 'organization' : 'individual';
    tabs.forEach(t => {
      const on = t.dataset.entityTab === activeEntity;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
    });
    if (paneInd) paneInd.hidden = activeEntity !== 'individual';
    if (paneOrg) paneOrg.hidden = activeEntity !== 'organization';
  }

  tabs.forEach(t => t.addEventListener('click', () => setEntity(t.dataset.entityTab)));
  if (trackInd) trackInd.addEventListener('change', renderContextualFields);
  if (trackOrg) trackOrg.addEventListener('change', renderContextualFields);
  renderContextualFields();

  function openConversation(opts = {}) {
    if (menuOpen) closeMenu();
    if (successBox) successBox.hidden = true;
    if (formWrap) formWrap.hidden = false;
    const entity = opts.entity || (opts.track === 'consulting' ? 'organization' : 'individual');
    setEntity(entity);
    if (opts.track) {
      if (trackInd && IND_CONTEXT_SCHEMAS[opts.track]) trackInd.value = opts.track;
      if (trackOrg && ORG_CONTEXT_SCHEMAS[opts.track]) trackOrg.value = opts.track;
      renderContextualFields();
    }
    if (opts.productInterest && ctxInd) {
      const productInterest = ctxInd.querySelector('[name="ind_prod_type"]');
      if (productInterest) productInterest.value = opts.productInterest;
    }
    if (ctxBadge) {
      ctxBadge.textContent = opts.label || 'MGV inquiry';
    }
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    lockBodyScroll(true);
    const dialog = $('.mgv-modal__dialog', modal);
    if (dialog) dialog.scrollTop = 0;
    if (formWrap) formWrap.scrollTop = 0;
  }

  function closeConversation() {
    if (!modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    lockBodyScroll(false);
  }

  window.openMGVConversation = openConversation;
  window.closeMGVConversation = closeConversation;

  document.addEventListener('click', e => {
    const trigger = e.target.closest('[data-open-conversation]');
    if (trigger) {
      e.preventDefault();
      const val = trigger.getAttribute('data-open-conversation');
      openConversation({
        entity: trigger.dataset.entity || (val === 'consulting' ? 'organization' : undefined),
        track: trigger.dataset.track || (val && val !== 'true' ? val : 'general'),
        label: trigger.dataset.contextLabel || undefined,
        productInterest: trigger.dataset.productInterest || undefined
      });
      return;
    }
    if (e.target === modal || e.target.closest('[data-close-conversation]')) {
      closeConversation();
    }
  });

  function handleSubmit(form, entityLabel) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      let valid = true;
      $$('[required]', form).forEach(inp => {
        const ok = inp.type === 'checkbox' ? inp.checked : (inp.value.trim().length > 0 && (inp.type !== 'email' || /\S+@\S+\.\S+/.test(inp.value.trim())));
        inp.classList.toggle('is-invalid', !ok);
        if (!ok) valid = false;
      });
      if (!valid) return;

      const fd = new FormData(form);
      const ref = 'MGV-INQ-' + Math.floor(1000 + Math.random() * 9000);
      const lines = [
        `MBOCK GLOBAL VENTURES LLC — ${entityLabel.toUpperCase()} INQUIRY`,
        `Reference: ${ref}`,
        `Prepared: ${new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })} (Philadelphia time)`,
        `────────────────────────────────────────────────────`
      ];
      for (const [k, v] of fd.entries()) {
        if (String(v).trim()) {
          const pretty = k.replace(/^(ind_|org_)/, '').replace(/_/g, ' ').toUpperCase();
          lines.push(`${pretty}: ${String(v).trim()}`);
        }
      }
      lastBriefText = lines.join('\n');

      const name = (fd.get('name') || fd.get('contact_name') || '').toString().trim();
      const email = (fd.get('email') || '').toString().trim();
      const org = (fd.get('organization') || '').toString().trim();
      const track = (fd.get('track') || 'general').toString();

      window.__mgvPrefill = { name, email, org, entity: activeEntity, track };

      const subj = encodeURIComponent(`[${ref}] ${entityLabel} Inquiry — ${org || name}`);
      const body = encodeURIComponent(lastBriefText);
      lastMailto = `mailto:Joel.Mbock@MbockGlobalVentures.com?subject=${subj}&body=${body}`;

      $('#convRefCode', modal).textContent = ref;
      $('#convSuccessSummary', modal).textContent =
        `Thanks, ${name}${org ? ' (' + org + ')' : ''}. Nothing has been sent. Open the email draft to review and send it to MGV. Reference: ${ref}.`;
      const mailBtn = $('#convMailBtn', modal);
      if (mailBtn) mailBtn.setAttribute('href', lastMailto);

      formWrap.hidden = true;
      successBox.hidden = false;
      const dialog = $('.mgv-modal__dialog', modal);
      if (dialog) dialog.scrollTop = 0;
    });

    form.addEventListener('input', e => {
      if (e.target.classList.contains('is-invalid') && e.target.value.trim()) {
        e.target.classList.remove('is-invalid');
      }
    });
  }

  if (formInd) handleSubmit(formInd, 'Individual / Artist');
  if (formOrg) handleSubmit(formOrg, 'Organization / Company');

  const copyBriefBtn = $('#convCopyBtn', modal);
  if (copyBriefBtn) {
    copyBriefBtn.addEventListener('click', async () => {
      await copyTextSafe(lastBriefText);
      const orig = copyBriefBtn.textContent;
      copyBriefBtn.textContent = 'Inquiry copied ✦';
      setTimeout(() => { copyBriefBtn.textContent = orig; }, 2000);
    });
  }
  const dlBriefBtn = $('#convDownloadBtn', modal);
  if (dlBriefBtn) {
    dlBriefBtn.addEventListener('click', () => {
      const code = ($('#convRefCode', modal)?.textContent || 'MGV-INQ').trim();
      downloadBlobFile(`${code}.txt`, lastBriefText);
    });
  }
  const resetBtn = $('#convResetBtn', modal);
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      formInd?.reset();
      formOrg?.reset();
      renderContextualFields();
      successBox.hidden = true;
      formWrap.hidden = false;
    });
  }
  const bookJumpBtn = $('#convBookBtn', modal);
  if (bookJumpBtn) {
    bookJumpBtn.addEventListener('click', e => {
      e.preventDefault();
      const tr = window.__mgvPrefill?.track || 'discovery';
      closeConversation();
      navigateToRoute(`booking.html?track=${encodeURIComponent(tr)}`);
    });
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
   CINEMA LIGHTBOX — REAL LOCAL MEDIA + OPTIONAL SHARED-PHOTO HANDOFF
   An original HTML/GSAP adaptation of Layout Grid's image expansion principle.
   Only the existing Field Notes photo archive uses the FLIP-style transition;
   video and Home previews keep their original lightweight behavior.
   ═══════════════════════════════════════════════════════════════════════════ */
function initLightbox() {
  const lb = $('#lightboxModal');
  if (!lb) return;
  const stage = $('#lightboxStage', lb);
  const capEl = $('#lightboxCaption', lb);
  const actionWrap = $('#lightboxActions', lb);
  let lastTrigger = null, floatImage = null, activeTween = null, transitioning = false;

  const sharedMedia = frame => frame?.closest('#archiveGrid') && frame.dataset.kind === 'photo' && !prefersReduced && !!window.gsap;
  const makeFloat = (source, rect, radius) => {
    const ghost = document.createElement('img');
    ghost.className = 'mgv-lightbox-shared';
    ghost.src = source.currentSrc || source.src;
    ghost.alt = '';
    ghost.setAttribute('aria-hidden', 'true');
    Object.assign(ghost.style, {
      left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`,
      borderRadius: radius, objectPosition: getComputedStyle(source).objectPosition || 'center'
    });
    document.body.appendChild(ghost);
    floatImage = ghost;
    return ghost;
  };
  const removeFloat = () => { activeTween?.kill(); activeTween = null; floatImage?.remove(); floatImage = null; };
  const finishClose = () => {
    removeFloat();
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    $('video', stage)?.pause();
    stage.innerHTML = '';
    lockBodyScroll(false);
    transitioning = false;
    if (lastTrigger?.isConnected) lastTrigger.focus({ preventScroll: true });
    lastTrigger = null;
  };
  function closeLb() {
    if (!lb.classList.contains('is-open')) return;
    if (transitioning) { finishClose(); return; }
    const full = $('img', stage);
    const source = lastTrigger && $('.archive-item__media', lastTrigger);
    const thumb = source && $('img', source);
    const to = source?.getBoundingClientRect(), from = full?.getBoundingClientRect();
    if (full && thumb && sharedMedia(lastTrigger) && to?.width > 0 && from?.width > 0) {
      transitioning = true;
      const ghost = makeFloat(full, from, '18px');
      full.style.visibility = 'hidden';
      lb.classList.remove('is-open');
      lb.setAttribute('aria-hidden', 'true');
      activeTween = gsap.to(ghost, {
        left: to.left, top: to.top, width: to.width, height: to.height,
        borderRadius: '14px', duration: .52, ease: 'power2.inOut', onComplete: finishClose
      });
    } else finishClose();
  }

  const focusClose = () => $('[data-close-lightbox]', lb)?.focus({ preventScroll: true });
  document.addEventListener('click', e => {
    if (e.target.closest('a.archive-item__ext')) return; /* independent full-film link; photo "View" labels still open */
    const frame = e.target.closest('.mom-frame, .archive-item');
    if (frame) {
      if (transitioning || lb.classList.contains('is-open')) return;
      e.preventDefault();
      lastTrigger = frame;
      const img = $('img', frame), vid = $('video', frame);
      const cap = ($('.archive-item__title', frame) || $('figcaption', frame))?.textContent?.trim() || 'MGV Field Notes';
      const yt = frame.dataset.youtube || '';
      const from = sharedMedia(frame) ? $('.archive-item__media', frame)?.getBoundingClientRect() : null;

      stage.innerHTML = '';
      let full = null;
      if (vid) {
        const src = $('source', vid)?.getAttribute('src') || vid.currentSrc || vid.getAttribute('src') || '';
        const poster = vid.getAttribute('poster') || '';
        const v = document.createElement('video');
        v.controls = true; v.autoplay = true; v.loop = true; v.muted = true; v.playsInline = true;
        if (poster) v.poster = poster;
        v.src = src;
        stage.appendChild(v);
        v.play().catch(() => {});
      } else if (img) {
        full = document.createElement('img');
        full.src = img.currentSrc || img.getAttribute('src');
        full.alt = img.alt || cap;
        if (img.naturalWidth) { full.width = img.naturalWidth; full.height = img.naturalHeight; }
        stage.appendChild(full);
      }
      if (capEl) capEl.textContent = cap;
      if (actionWrap) {
        const onMomentsPage = !!$('#archiveGrid');
        actionWrap.innerHTML = `
          ${yt ? `<a href="${yt}" target="_blank" rel="noopener" class="btn-sm-pill btn-sm-pill--gold">Watch full film on YouTube ↗</a>` : ''}
          ${!onMomentsPage ? `<a href="moments.html" class="btn-sm-pill" data-lb-archive>Open the Field Notes archive →</a>` : ''}
          <button type="button" class="btn-sm-pill" data-close-lightbox>Close ✕</button>
        `;
      }
      lb.classList.add('is-open');
      lb.setAttribute('aria-hidden', 'false');
      lockBodyScroll(true);
      if (full && from?.width > 0 && img.naturalWidth > 0) {
        transitioning = true;
        full.style.visibility = 'hidden';
        const ghost = makeFloat(img, from, '14px');
        requestAnimationFrame(() => {
          if (!transitioning || !ghost.isConnected) return;
          const to = full.getBoundingClientRect();
          if (!to.width || !to.height) {
            removeFloat(); full.style.visibility = 'visible'; transitioning = false; focusClose(); return;
          }
          activeTween = gsap.to(ghost, {
            left: to.left, top: to.top, width: to.width, height: to.height,
            borderRadius: '18px', duration: .62, ease: 'power3.inOut',
            onComplete() { activeTween = null; floatImage?.remove(); floatImage = null; full.style.visibility = 'visible'; transitioning = false; focusClose(); }
          });
        });
      } else focusClose();
      return;
    }
    if (e.target.closest('[data-lb-archive]')) {
      e.preventDefault();
      finishClose();
      navigateToRoute('moments.html');
      return;
    }
    if (e.target === lb || e.target.closest('[data-close-lightbox]')) closeLb();
  });

  document.addEventListener('keydown', e => {
    const frame = e.target instanceof Element ? e.target.closest('.mom-frame, .archive-item') : null;
    if (frame && e.target === frame && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault(); frame.click(); return;
    }
    if (e.key === 'Escape') {
      closeLb();
      if (window.closeMGVConversation) window.closeMGVConversation();
      if (menuOpen) closeMenu();
    }
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
   PAGE-SCOPED MODULES (RE-INITIALIZED ON EVERY ROUTE)
   ═══════════════════════════════════════════════════════════════════════════ */

function initHeroGL() {
  const canvas = $('#glCanvas');
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) { canvas.remove(); return; }

  const vsSrc = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fsSrc = `
precision highp float;
uniform float uTime;uniform vec2 uRes;uniform vec2 uMouse;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.03;a*=.5;}return v;}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.-uRes)/min(uRes.x,uRes.y);
  vec2 m=(uMouse-.5)*1.3; m.y=-m.y;
  float t=uTime*.055;
  vec2 q=vec2(fbm(uv*1.05+t),fbm(uv*1.05-t*.7));
  vec2 r=vec2(fbm(uv*1.35+q*1.7+vec2(1.7,9.2)+m*.55),fbm(uv*1.35+q*1.7+vec2(8.3,2.8)-m*.4));
  float f=fbm(uv*1.3+r*1.8);
  vec3 paper=vec3(.980,.976,.965);
  vec3 mist=vec3(.902,.896,.874);
  vec3 gold=vec3(.71,.56,.22);
  vec3 col=mix(paper,mist,smoothstep(.34,.88,f));
  col=mix(col,gold,smoothstep(.58,.98,f)*.15*max(0.,1.-length(uv-m*.4)*.5));
  col=mix(col,paper,smoothstep(.5,1.4,length(uv)));
  gl_FragColor=vec4(col,1.);
}`;
  const compile = (type, src) => {
    const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  };
  const vs = compile(gl.VERTEX_SHADER, vsSrc), fs = compile(gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) { canvas.remove(); return; }
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const uRes = gl.getUniformLocation(prog, 'uRes');
  const uMouse = gl.getUniformLocation(prog, 'uMouse');

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5) * 0.66;
    canvas.width = Math.max(2, canvas.clientWidth * dpr);
    canvas.height = Math.max(2, canvas.clientHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  resize();
  addEventListener('resize', resize);
  let tmx = 0.5, tmy = 0.5, smx = 0.5, smy = 0.5;
  const onMove = e => { tmx = e.clientX / innerWidth; tmy = e.clientY / innerHeight; };
  addEventListener('mousemove', onMove, { passive: true });
  let alive = true, visible = true, start = performance.now();
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; });
  io.observe(canvas);
  onPageCleanup(() => {
    alive = false;
    io.disconnect();
    removeEventListener('resize', resize);
    removeEventListener('mousemove', onMove);
  });

  function frame() {
    if (!alive) return;
    if (visible) {
      smx = lerp(smx, tmx, 0.04); smy = lerp(smy, tmy, 0.04);
      gl.uniform1f(uTime, (performance.now() - start) / 1000);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uMouse, smx, smy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (!prefersReduced) requestAnimationFrame(frame);
  }
  if (prefersReduced) {
    gl.uniform1f(uTime, 12); gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform2f(uMouse, .5, .5); gl.drawArrays(gl.TRIANGLES, 0, 3);
  } else requestAnimationFrame(frame);
}

/* Interactive Booking Calendar Studio */
function initBookingStudio(params) {
  const studio = $('#bookingStudio');
  if (!studio) return;

  const TRACKS = {
    project:     { name: 'Project scoping discussion', dur: 30, dept: 'Project planning', project: true },
    counseling:  { name: 'One-on-one guidance and counseling', dur: 60, dept: 'Non-clinical personal guidance' },
    consulting:  { name: 'Business consultancy', dur: 60, dept: 'Business strategy and operations' },
    education:   { name: 'Musical training session', dur: 45, dept: 'Musical training' },
    discovery:   { name: 'Discovery call', dur: 30, dept: 'General inquiry' },
    contracting: { name: 'Musician and event planning', dur: 45, dept: 'Musician services' },
    products:    { name: 'Products and fragrance inquiry', dur: 45, dept: 'Products and fragrance' }
  };

  /* HQ slots in minutes from midnight America/New_York */
  const HQ_SLOTS = [570, 660, 810, 900, 990, 1080]; // 9:30, 11:00, 13:30, 15:00, 16:30, 18:00

  const pre = window.__mgvPrefill || {};
  let activeTrack = (params.get('track') || pre.track || 'discovery');
  if (!TRACKS[activeTrack]) activeTrack = 'discovery';

  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let viewYear = todayMidnight.getFullYear();
  let viewMonth = todayMidnight.getMonth();

  /* Pick next available Mon-Sat date starting tomorrow (or today if early) */
  let selectedDate = new Date(todayMidnight);
  selectedDate.setDate(selectedDate.getDate() + 1);
  while (selectedDate.getDay() === 0) selectedDate.setDate(selectedDate.getDate() + 1);
  viewYear = selectedDate.getFullYear();
  viewMonth = selectedDate.getMonth();

  let selectedSlotMin = 660; // 11:00 AM ET
  let bookingEntity = pre.entity === 'organization' ? 'organization' : 'individual';

  const trackCards = $$('[data-book-track]', studio);
  const monthLabel = $('#calMonthLabel', studio);
  const daysGrid = $('#calDaysGrid', studio);
  const prevBtn = $('#calPrevMonth', studio);
  const nextBtn = $('#calNextMonth', studio);
  const tzSelect = $('#bookTzSelect', studio);
  const slotsGrid = $('#bookSlotsGrid', studio);
  const sumTrack = $('#sumTrackName', studio);
  const sumWhen = $('#sumWhenText', studio);
  const entityBtns = $$('[data-book-entity]', studio);
  const orgRow = $('#bookOrgFields', studio);
  const form = $('#bookingForm', studio);
  const formBox = $('#bookingFormWrap', studio);
  const confirmBox = $('#bookingConfirmBox', studio);

  /* Prefill attendee inputs if carried over from Conversation Modal */
  if (pre.name && $('#bookName', studio)) $('#bookName', studio).value = pre.name;
  if (pre.email && $('#bookEmail', studio)) $('#bookEmail', studio).value = pre.email;
  if (pre.org && $('#bookOrgName', studio)) $('#bookOrgName', studio).value = pre.org;

  function getSelectedTz() {
    const val = tzSelect?.value || 'America/New_York';
    if (val === 'local') {
      try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York'; }
      catch { return 'America/New_York'; }
    }
    return val;
  }

  /* Construct UTC Date corresponding to Y-M-D + minutes in America/New_York */
  function makeNYDate(dateObj, minutesFromMidnight) {
    const y = dateObj.getFullYear(), m = dateObj.getMonth(), d = dateObj.getDate();
    const hh = Math.floor(minutesFromMidnight / 60), mm = minutesFromMidnight % 60;
    /* Determine NY offset on that date (EDT -4 vs EST -5) */
    const probe = new Date(Date.UTC(y, m, d, 12, 0, 0));
    let nyHour = 8;
    try {
      const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hour12: false }).formatToParts(probe);
      nyHour = parseInt(parts.find(p => p.type === 'hour')?.value || '8', 10);
    } catch { /* default EDT */ }
    const offsetHours = 12 - nyHour; // 4 in EDT, 5 in EST
    return new Date(Date.UTC(y, m, d, hh + offsetHours, mm, 0));
  }

  function formatSlotLabel(utcDate, tz) {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true
      }).format(utcDate);
    } catch {
      return utcDate.toUTCString().slice(17, 22) + ' UTC';
    }
  }

  function renderTracks() {
    trackCards.forEach(c => {
      const on = c.dataset.bookTrack === activeTrack;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', String(on));
    });
  }

  function renderCalendar() {
    const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    if (monthLabel) monthLabel.textContent = `${monthNames[viewMonth]} ${viewYear}`;

    const minMonth = todayMidnight.getFullYear() * 12 + todayMidnight.getMonth();
    const curMonth = viewYear * 12 + viewMonth;
    if (prevBtn) prevBtn.disabled = curMonth <= minMonth;
    if (nextBtn) nextBtn.disabled = curMonth >= minMonth + 6;

    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    let html = '';
    for (let i = 0; i < firstDay; i++) {
      html += `<span class="cal-day is-empty" aria-hidden="true"></span>`;
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(viewYear, viewMonth, d);
      const isPast = dt < todayMidnight;
      const isSunday = dt.getDay() === 0;
      const isToday = dt.getTime() === todayMidnight.getTime();
      const isSel = dt.getFullYear() === selectedDate.getFullYear() &&
                    dt.getMonth() === selectedDate.getMonth() &&
                    dt.getDate() === selectedDate.getDate();
      const disabled = isPast || isSunday;
      const cls = [
        'cal-day',
        disabled ? 'is-disabled' : 'is-avail',
        isToday ? 'is-today' : '',
        isSel ? 'is-selected' : ''
      ].filter(Boolean).join(' ');
      html += `<button type="button" class="${cls}" data-day="${d}" ${disabled ? 'disabled' : ''} aria-label="${monthNames[viewMonth]} ${d}, ${viewYear}">${d}</button>`;
    }
    daysGrid.innerHTML = html;
  }

  function renderSlots() {
    const tz = getSelectedTz();
    const daySeed = selectedDate.getDate() + selectedDate.getMonth() * 3;
    /* Deterministic subtle availability realism (5–6 open slots every Mon-Sat) */
    const availSlots = HQ_SLOTS.filter((_, idx) => ((daySeed + idx) % 7) !== 0);
    if (!availSlots.includes(selectedSlotMin)) selectedSlotMin = availSlots[0];

    slotsGrid.innerHTML = availSlots.map(mins => {
      const utc = makeNYDate(selectedDate, mins);
      const mainLbl = formatSlotLabel(utc, tz);
      const hqLbl = tz === 'America/New_York' ? 'HQ · Phila ET' : `${formatSlotLabel(utc, 'America/New_York')} ET`;
      const sel = mins === selectedSlotMin;
      return `<button type="button" class="slot-btn${sel ? ' is-selected' : ''}" data-slot="${mins}">
        <span>${mainLbl}</span>
        <small>${hqLbl}</small>
      </button>`;
    }).join('');
    updateSummaryTicket();
  }

  function updateSummaryTicket() {
    const t = TRACKS[activeTrack];
    const tz = getSelectedTz();
    const utc = makeNYDate(selectedDate, selectedSlotMin);
    const dateStr = selectedDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    const timeStr = formatSlotLabel(utc, tz);
    if (sumTrack) sumTrack.textContent = `${t.name} (${t.dur} min)`;
    if (sumWhen) sumWhen.textContent = `${dateStr} · ${timeStr} (${tz.replace('_', ' ')})`;
  }

  function setBookingEntity(ent) {
    bookingEntity = ent === 'organization' ? 'organization' : 'individual';
    entityBtns.forEach(b => b.classList.toggle('is-active', b.dataset.bookEntity === bookingEntity));
    if (orgRow) orgRow.hidden = bookingEntity !== 'organization';
    const orgNameInput = $('#bookOrgName', studio);
    if (orgNameInput) orgNameInput.required = bookingEntity === 'organization';
  }

  trackCards.forEach(c => c.addEventListener('click', () => {
    activeTrack = c.dataset.bookTrack;
    renderTracks();
    updateSummaryTicket();
  }));

  daysGrid?.addEventListener('click', e => {
    const btn = e.target.closest('.cal-day.is-avail');
    if (!btn) return;
    selectedDate = new Date(viewYear, viewMonth, parseInt(btn.dataset.day, 10));
    renderCalendar();
    renderSlots();
  });

  slotsGrid?.addEventListener('click', e => {
    const btn = e.target.closest('.slot-btn');
    if (!btn) return;
    selectedSlotMin = parseInt(btn.dataset.slot, 10);
    renderSlots();
  });

  prevBtn?.addEventListener('click', () => {
    viewMonth--;
    if (viewMonth < 0) { viewMonth = 11; viewYear--; }
    renderCalendar();
  });
  nextBtn?.addEventListener('click', () => {
    viewMonth++;
    if (viewMonth > 11) { viewMonth = 0; viewYear++; }
    renderCalendar();
  });
  tzSelect?.addEventListener('change', renderSlots);
  entityBtns.forEach(b => b.addEventListener('click', () => setBookingEntity(b.dataset.bookEntity)));

  let currentICS = '';
  let currentSummaryText = '';

  form?.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    $$('[required]', form).forEach(inp => {
      if (inp.closest('[hidden]')) return;
      const valid = inp.type === 'checkbox' ? inp.checked : (inp.value.trim().length > 0 && (inp.type !== 'email' || /\S+@\S+\.\S+/.test(inp.value.trim())));
      inp.classList.toggle('is-invalid', !valid);
      if (!valid) ok = false;
    });
    if (!ok) return;

    const t = TRACKS[activeTrack];
    const name = $('#bookName', studio).value.trim();
    const email = $('#bookEmail', studio).value.trim();
    const phone = $('#bookPhone', studio)?.value.trim() || 'Not provided';
    const orgName = bookingEntity === 'organization' ? ($('#bookOrgName', studio)?.value.trim() || 'Organization') : 'Individual';
    const format = $('#bookFormat', studio)?.value || 'Video call';
    const notes = $('#bookNotes', studio)?.value.trim() || 'No additional details provided.';
    const ref = 'MGV-BK-' + Math.floor(1000 + Math.random() * 9000);

    const startUTC = makeNYDate(selectedDate, selectedSlotMin);
    const endUTC = new Date(startUTC.getTime() + t.dur * 60000);
    const fmtICS = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

    currentICS = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Mbock Global Ventures LLC//Booking Studio//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${ref}@mbockglobalventures.com`,
      `DTSTAMP:${fmtICS(new Date())}`,
      `DTSTART:${fmtICS(startUTC)}`,
      `DTEND:${fmtICS(endUTC)}`,
      `SUMMARY:MGV · Request discussion: ${t.name} (${name})`,
      `DESCRIPTION:Suggested discussion time only; not confirmed. Request: ${ref}\\nAttendee: ${name} (${orgName})\\nFormat: ${format}\\nService: ${t.dept}\\nDetails: ${notes.replace(/\n/g, ' ')}`,
      `LOCATION:${format.includes('In-Person') ? 'Fort Washington, PA (subject to confirmation)' : 'Video call (details to be agreed)'}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const tz = getSelectedTz();
    const whenReadable = `${selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} at ${formatSlotLabel(startUTC, tz)} (${tz})`;

    currentSummaryText = [
      `MBOCK GLOBAL VENTURES — BOOKING REQUEST (NOT CONFIRMED)`,
      `Request Reference: ${ref}`,
      `Requested service: ${t.name} (${t.dur} min · ${t.dept})`,
      `Preferred discussion date & time: ${whenReadable}`,
      `HQ Time (Phila ET): ${formatSlotLabel(startUTC, 'America/New_York')} ET`,
      `Request from: ${bookingEntity === 'organization' ? 'Organization — ' + orgName : 'Individual'}`,
      `Attendee: ${name} (${email} · ${phone})`,
      `Preferred format: ${format}`,
      `Details: ${notes}`
    ].join('\n');

    const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('MGV · Request discussion: ' + t.name)}&dates=${fmtICS(startUTC)}/${fmtICS(endUTC)}&details=${encodeURIComponent(currentSummaryText)}&location=${encodeURIComponent(format)}`;
    const mailUrl = `mailto:Joel.Mbock@MbockGlobalVentures.com?subject=${encodeURIComponent(`[${ref}] Booking request — ${t.name} (${name})`)}&body=${encodeURIComponent(currentSummaryText)}`;

    $('#bookConfirmRef', studio).textContent = ref;
    $('#bookConfirmText', studio).textContent = t.project
      ? `Your project discussion request for ${whenReadable} is ready. Nothing has been sent, and the time is not reserved. Open the email draft to review and send it to MGV. MGV will confirm availability; scope, fees, deliverables and project dates are agreed separately.`
      : `Your request for ${t.name} on ${whenReadable} is ready. Nothing has been sent, and the time is not reserved. Open the email draft to review and send it to MGV; MGV will confirm the time and next steps.`;
    $('#bookGcalBtn', studio)?.setAttribute('href', gcalUrl);
    $('#bookMailBtn', studio)?.setAttribute('href', mailUrl);

    formBox.hidden = true;
    confirmBox.hidden = false;
  });

  $('#bookIcsBtn', studio)?.addEventListener('click', () => {
    const ref = ($('#bookConfirmRef', studio)?.textContent || 'MGV-Booking').trim();
    downloadBlobFile(`${ref}.ics`, currentICS, 'text/calendar;charset=utf-8');
  });
  $('#bookCopyBtn', studio)?.addEventListener('click', async e => {
    await copyTextSafe(currentSummaryText);
    const btn = e.currentTarget;
    const orig = btn.textContent;
    btn.textContent = 'Summary copied ✦';
    setTimeout(() => { btn.textContent = orig; }, 2000);
  });
  $('#bookResetBtn', studio)?.addEventListener('click', () => {
    confirmBox.hidden = true;
    formBox.hidden = false;
  });

  setBookingEntity(bookingEntity);
  renderTracks();
  renderCalendar();
  renderSlots();
}

/* Interactive Support & Partnerships Studio */
function initSupportStudio() {
  const studio = $('#supportStudio');
  if (!studio) return;

  const PILLARS = {
    needed:     'General support or partnership inquiry',
    consulting: 'Project Management & Consulting',
    education:  'Music Education',
    contracting:'Musician & Event Services',
    products:   'Products & Fragrance'
  };

  let pillar = 'needed';
  let freq = 'once'; // 'once' | 'monthly'
  let amount = 150;
  let entity = 'individual';
  let method = 'email';

  const pillarCards = $$('[data-pillar]', studio);
  const freqBtns = $$('[data-freq]', studio);
  const tierBtns = $$('[data-tier-amt]', studio);
  const customInput = $('#customDonateAmt', studio);
  const impactTitle = $('#impactLiveTitle', studio);
  const impactDesc = $('#impactLiveDesc', studio);
  const entityBtns = $$('[data-sup-entity]', studio);
  const orgBlock = $('#supOrgFields', studio);
  const methodBtns = $$('[data-pay-method]', studio);
  const methodNote = $('#payMethodNote', studio);
  const submitLabel = $('#donateSubmitText', studio);
  const form = $('#supportForm', studio);
  const formWrap = $('#supportFormWrap', studio);
  const receiptBox = $('#supportReceiptBox', studio);

  function computeImpactText() {
    return 'Example only. No payment or fund allocation is made on this page.';
  }

  function updateUI() {
    pillarCards.forEach(c => c.classList.toggle('is-active', c.dataset.pillar === pillar));
    freqBtns.forEach(b => b.classList.toggle('is-active', b.dataset.freq === freq));
    tierBtns.forEach(t => t.classList.toggle('is-active', Number(t.dataset.tierAmt) === amount && document.activeElement !== customInput));
    entityBtns.forEach(b => b.classList.toggle('is-active', b.dataset.supEntity === entity));
    if (orgBlock) orgBlock.hidden = entity !== 'organization';
    const orgNameInput = $('#supOrgName', studio);
    if (orgNameInput) orgNameInput.required = entity === 'organization';
    methodBtns.forEach(m => m.classList.toggle('is-active', m.dataset.payMethod === method));

    const fmtAmt = '$' + Number(amount || 0).toLocaleString('en-US');
    const cadence = freq === 'monthly' ? 'monthly interest' : 'one-time interest';
    if (impactTitle) impactTitle.textContent = `${fmtAmt} · ${cadence} · ${PILLARS[pillar]}`;
    if (impactDesc) impactDesc.textContent = computeImpactText();
    if (submitLabel) submitLabel.textContent = 'Prepare support inquiry';

    if (methodNote) {
      const notes = {
        email: 'This form prepares an email draft for your review. It does not send a message or process a payment.',
        card: 'Card payments are not available on this page. Use this option to ask MGV about possible support; no invoice is created.',
        zelle: 'This option prepares an inquiry about Zelle. No payment details are provided; confirm any recipient and instructions directly with MGV.',
        paypal: 'This page does not create a PayPal payment link or process a contribution.',
        invoice: 'This option starts an inquiry about organizational support; it does not create an invoice or payment certificate.'
      };
      methodNote.textContent = notes[method] || notes.card;
    }
  }

  pillarCards.forEach(c => c.addEventListener('click', () => { pillar = c.dataset.pillar; updateUI(); }));
  freqBtns.forEach(b => b.addEventListener('click', () => { freq = b.dataset.freq; updateUI(); }));
  tierBtns.forEach(t => t.addEventListener('click', () => {
    amount = Number(t.dataset.tierAmt);
    if (customInput) customInput.value = '';
    updateUI();
  }));
  customInput?.addEventListener('input', () => {
    const v = parseFloat(customInput.value);
    if (!isNaN(v) && v > 0) { amount = Math.round(v); updateUI(); }
  });
  entityBtns.forEach(b => b.addEventListener('click', () => { entity = b.dataset.supEntity; updateUI(); }));
  methodBtns.forEach(m => m.addEventListener('click', () => { method = m.dataset.payMethod; updateUI(); }));

  let receiptText = '';
  form?.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    $$('[required]', form).forEach(inp => {
      if (inp.closest('[hidden]')) return;
      const valid = inp.type === 'checkbox' ? inp.checked : (inp.value.trim().length > 0 && (inp.type !== 'email' || /\S+@\S+\.\S+/.test(inp.value.trim())));
      inp.classList.toggle('is-invalid', !valid);
      if (!valid) ok = false;
    });
    if (!ok || !amount || amount < 1) return;

    const name = $('#supName', studio).value.trim();
    const email = $('#supEmail', studio).value.trim();
    const org = entity === 'organization' ? ($('#supOrgName', studio)?.value.trim() || 'Organization') : 'Individual';
    const dedication = $('#supDedication', studio)?.value.trim() || 'Not provided';
    const anon = $('#supAnon', studio)?.checked ? 'Do not use my name publicly without asking' : 'No public-recognition preference stated';
    const ref = 'MGV-SUP-' + Math.floor(1000 + Math.random() * 9000);
    const fmtAmt = '$' + Number(amount).toLocaleString('en-US') + (freq === 'monthly' ? ' per month (indicative)' : ' (indicative, one time)');
    const followUpLabels = {
      email: 'Email', card: 'Card-payment question', zelle: 'Zelle question',
      paypal: 'PayPal question', invoice: 'Organizational support'
    };
    const followUp = followUpLabels[method] || 'Email';

    receiptText = [
      `MBOCK GLOBAL VENTURES LLC — SUPPORT INQUIRY SUMMARY`,
      `Inquiry reference: ${ref}`,
      `Prepared: ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`,
      `Indicative amount: ${fmtAmt}`,
      `Area of interest: ${PILLARS[pillar]}`,
      `Contact: ${name} (${org} · ${email})`,
      `Follow-up topic: ${followUp}`,
      `Public recognition preference: ${anon}`,
      `Message: ${dedication}`,
      `────────────────────────────────────────────────────────────`,
      `This is an inquiry only. No contribution, payment, allocation or public recognition has been made or confirmed. This site does not send or store this information.`
    ].join('\n');

    const mailUrl = `mailto:Joel.Mbock@MbockGlobalVentures.com?subject=${encodeURIComponent(`[${ref}] MGV support inquiry — ${PILLARS[pillar]} (${name})`)}&body=${encodeURIComponent(receiptText)}`;

    $('#supRefCode', studio).textContent = ref;
    $('#supReceiptDesc', studio).textContent = `Thanks, ${name}. Nothing has been sent and no payment has been made. Open the email draft to review and send it to MGV. Confirm program details and next steps directly with MGV.`;
    $('#supMailBtn', studio)?.setAttribute('href', mailUrl);

    formWrap.hidden = true;
    receiptBox.hidden = false;
  });

  $('#supCopyEmailBtn', studio)?.addEventListener('click', async e => {
    await copyTextSafe('Joel.Mbock@MbockGlobalVentures.com');
    const btn = e.currentTarget;
    const orig = btn.textContent;
    btn.textContent = 'Email address copied ✦';
    setTimeout(() => { btn.textContent = orig; }, 2000);
  });
  $('#supDownloadBtn', studio)?.addEventListener('click', () => {
    const ref = ($('#supRefCode', studio)?.textContent || 'MGV-Support-Inquiry').trim();
    downloadBlobFile(`${ref}.txt`, receiptText);
  });
  $('#supResetBtn', studio)?.addEventListener('click', () => {
    receiptBox.hidden = true;
    formWrap.hidden = false;
  });

  updateUI();
}

/* Only Bootstrap's accordion collapse was used on the site. A small delegated
   handler keeps both the Home and FAQ accordions working after route swaps. */
document.addEventListener('click', e => {
  const trigger = e.target.closest('button[data-bs-toggle="collapse"]');
  if (!trigger) return;
  const targetId = trigger.getAttribute('data-bs-target');
  if (!targetId || !/^#[\w-]+$/.test(targetId)) return;
  const panel = $(targetId);
  if (!panel) return;
  const show = !panel.classList.contains('show');
  const parent = panel.getAttribute('data-bs-parent');
  if (show && parent && $(parent)) {
    $$('.accordion-collapse.show', $(parent)).forEach(other => {
      if (other === panel) return;
      other.classList.remove('show');
      const btn = $(`button[data-bs-target="#${other.id}"]`);
      if (btn) { btn.classList.add('collapsed'); btn.setAttribute('aria-expanded', 'false'); }
    });
  }
  panel.classList.toggle('show', show);
  trigger.classList.toggle('collapsed', !show);
  trigger.setAttribute('aria-expanded', String(show));
});

/* FAQ Search & Category Filter */
function initFaqPage() {
  const wrap = $('#faqKnowledgeBase');
  if (!wrap) return;
  const searchInp = $('#faqSearchInput', wrap);
  const pills = $$('[data-faq-cat]', wrap);
  const items = $$('.faq-entry', wrap);
  const empty = $('#faqEmptyState', wrap);
  let cat = 'all';

  function apply() {
    const q = (searchInp?.value || '').trim().toLowerCase();
    let shown = 0;
    items.forEach(it => {
      const matchCat = cat === 'all' || it.dataset.cat === cat;
      const matchQ = !q || it.textContent.toLowerCase().includes(q);
      const vis = matchCat && matchQ;
      it.style.display = vis ? '' : 'none';
      if (vis) shown++;
    });
    if (empty) empty.style.display = shown === 0 ? 'block' : 'none';
  }

  pills.forEach(p => p.addEventListener('click', () => {
    cat = p.dataset.faqCat;
    pills.forEach(x => x.classList.toggle('is-active', x === p));
    apply();
  }));
  searchInp?.addEventListener('input', apply);
}

/* Moments Archive Filter */
function initMomentsArchive() {
  const grid = $('#archiveGrid');
  if (!grid) return;
  const pills = $$('[data-mom-filter]');
  const cards = $$('.archive-item', grid);
  cards.forEach(card => {
    const title = $('.archive-item__title', card)?.textContent?.trim() || 'MGV field note';
    card.setAttribute('role', card.dataset.kind === 'photo' ? 'button' : 'group');
    card.setAttribute('aria-label', `Open ${title} ${card.dataset.kind === 'photo' ? 'photograph' : 'video preview'}`);
    card.setAttribute('aria-keyshortcuts', 'Enter Space');
  });
  pills.forEach(p => p.addEventListener('click', () => {
    const f = p.dataset.momFilter;
    pills.forEach(x => x.classList.toggle('is-active', x === p));
    cards.forEach(c => {
      const show = f === 'all' || c.dataset.kind === f;
      c.style.display = show ? '' : 'none';
    });
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }));
}

/* MotionSites-inspired sticky live-score story: scroll selects one chapter, its
   locally hosted clip blooms into the stage, and only the active visible loop plays. */
function initLiveScoreFilm() {
  const stage = $('#scoreFilmStage');
  const wrap = $('#scoreFilmChapters');
  if (!stage || !wrap) return;
  const chapters = $$('.score-film__chapter', wrap);
  const picks = $$('[data-score-chapter]', wrap);
  const shots = $$('[data-score-shot]', stage);
  const videos = $$('video', stage);
  const number = $('#scoreFilmNum');
  const name = $('#scoreFilmName');
  const bar = $('#scoreFilmBar');
  let active = -1, stageVisible = false, disposed = false;

  function syncPlayback() {
    videos.forEach((video, i) => {
      video.muted = true; video.loop = true; video.playsInline = true;
      if (disposed || document.hidden || prefersReduced || !stageVisible || i !== active) video.pause();
      else video.play().catch(() => {});
    });
  }
  function activate(i) {
    if (i < 0 || i >= chapters.length || i === active) return;
    active = i;
    chapters.forEach((c, n) => c.classList.toggle('is-active', n === active));
    picks.forEach((p, n) => p.setAttribute('aria-current', n === active ? 'step' : 'false'));
    shots.forEach((s, n) => s.classList.toggle('is-active', n === active));
    if (number) number.textContent = String(active + 1).padStart(2, '0');
    if (name) name.textContent = chapters[active].querySelector('strong')?.textContent.trim() || 'MGV — Live';
    if (bar) bar.style.transform = `translateX(${active * 100}%)`;
    syncPlayback();
  }

  picks.forEach((pick, i) => pick.addEventListener('click', () => activate(i)));
  const chapterObserver = new IntersectionObserver(entries => {
    const candidates = entries.filter(e => e.isIntersecting);
    if (!candidates.length) return;
    candidates.sort((a, b) => {
      const center = innerHeight * .5;
      return Math.abs(a.boundingClientRect.top + a.boundingClientRect.height * .5 - center) -
             Math.abs(b.boundingClientRect.top + b.boundingClientRect.height * .5 - center);
    });
    const i = chapters.indexOf(candidates[0].target);
    if (i >= 0) activate(i);
  }, { rootMargin: '-34% 0px -34% 0px', threshold: 0 });
  chapters.forEach(c => chapterObserver.observe(c));

  const stageObserver = new IntersectionObserver(([entry]) => {
    stageVisible = !!entry?.isIntersecting;
    syncPlayback();
  }, { threshold: .12 });
  stageObserver.observe(stage);
  const onVisibility = () => syncPlayback();
  document.addEventListener('visibilitychange', onVisibility);
  onPageCleanup(() => {
    disposed = true;
    chapterObserver.disconnect();
    stageObserver.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    videos.forEach(v => v.pause());
  });
  activate(0);
}

/* Editorial team gallery: one scroll-led masked reveal, then a native
   scroll-snap + keyboard/button-controlled rail on compact screens. The resting
   HTML remains readable if animation never runs. */
function initTeamGallery() {
  const section = $('#team');
  const rail = $('#teamGallery', section || document);
  if (!section || !rail) return;
  const cards = $$('.team-member', rail);
  const media = $$('.team-member__visual', rail);
  const titleLines = $$('.team-editorial__line > span', section);
  const prev = $('#teamPrev', section), next = $('#teamNext', section), status = $('#teamPosition', section);
  if (!cards.length) return;

  let timeline = null, trigger = null;
  if (!prefersReduced) {
    gsap.set(titleLines, { yPercent: 112 });
    gsap.set(cards, { y: 64, opacity: 0 });
    gsap.set(media, { clipPath: 'inset(105% 0% 0% 0%)' });
    timeline = gsap.timeline({ paused: true })
      .to(titleLines, { yPercent: 0, duration: .92, stagger: .1, ease: 'expo.out', clearProps: 'transform' }, 0)
      .to(cards, { y: 0, opacity: 1, duration: .98, stagger: .09, ease: 'expo.out', clearProps: 'transform,opacity' }, .18)
      .to(media, { clipPath: 'inset(0% 0% 0% 0%)', duration: .94, stagger: .08, ease: 'expo.inOut', clearProps: 'clipPath' }, .22);
    trigger = ScrollTrigger.create({ trigger: section, start: 'top 79%', once: true, onEnter: () => timeline.play() });
    const onFocus = () => timeline.play();
    rail.addEventListener('focusin', onFocus);
    onPageCleanup(() => rail.removeEventListener('focusin', onFocus));
    onPageCleanup(() => { trigger.kill(); timeline.kill(); });
  }

  const isCompact = () => window.matchMedia('(max-width: 767px)').matches;
  let current = 0, raf = 0;
  const announcePerson = i => {
    if (!status) return;
    const name = $('h3', cards[i])?.textContent?.trim() || 'Team member';
    const role = $('.team-member__role', cards[i])?.textContent?.trim() || '';
    status.textContent = role ? `${name}, ${role}` : name;
  };
  function sync() {
    rail.tabIndex = isCompact() ? 0 : -1;
    if (!isCompact()) return;
    const step = cards[0].offsetWidth + 16;
    current = step ? Math.max(0, Math.min(cards.length - 1, Math.round(rail.scrollLeft / step))) : 0;
    announcePerson(current);
    if (prev) prev.disabled = current === 0;
    if (next) next.disabled = current >= cards.length - 1;
  }
  function move(delta) {
    if (!isCompact()) return;
    const i = Math.max(0, Math.min(cards.length - 1, current + delta));
    const rect = rail.getBoundingClientRect();
    const offset = cards[i].getBoundingClientRect().left - rect.left + rail.scrollLeft;
    rail.scrollTo({ left: offset, behavior: prefersReduced ? 'auto' : 'smooth' });
    current = i;
    announcePerson(i);
    if (prev) prev.disabled = i === 0;
    if (next) next.disabled = i >= cards.length - 1;
  }
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; sync(); }); };
  const onKey = e => {
    if (e.target !== rail) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault(); move(e.key === 'ArrowRight' ? 1 : -1);
    }
  };
  const back = () => move(-1), forward = () => move(1);
  rail.addEventListener('scroll', onScroll, { passive: true });
  rail.addEventListener('keydown', onKey);
  window.addEventListener('resize', sync, { passive: true });
  prev?.addEventListener('click', back);
  next?.addEventListener('click', forward);
  requestAnimationFrame(sync);
  onPageCleanup(() => {
    if (raf) cancelAnimationFrame(raf);
    rail.removeEventListener('scroll', onScroll);
    rail.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', sync);
    prev?.removeEventListener('click', back);
    next?.removeEventListener('click', forward);
  });
}

/* Dedicated Team organigram: tier branches reveal on scroll while each profile
   retains accessible details, restrained tilt and a bounded portrait pull. */
function initSpatialTeamCards() {
  const wall = $('#teamCards');
  if (!wall) return;
  const cards = $$('[data-team-card]', wall);
  if (!cards.length) return;
  const tiers = $$('.team-tree__tier', wall);
  let tierObserver = null;
  if (!prefersReduced && tiers.length && 'IntersectionObserver' in window) {
    wall.classList.add('is-motion-ready');
    tierObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in-view');
      tierObserver.unobserve(entry.target);
    }), { threshold: .04, rootMargin: '0px 0px -5% 0px' });
    tiers.forEach(tier => tierObserver.observe(tier));
  }
  const isCompact = () => window.matchMedia('(max-width: 767px)').matches;
  const removers = [];
  const listen = (el, name, fn, opts) => {
    el.addEventListener(name, fn, opts);
    removers.push(() => el.removeEventListener(name, fn, opts));
  };
  const openCard = (card, open) => {
    const toggle = $('[data-team-toggle]', card), panel = $('.team-card__detail', card);
    if (!toggle || !panel) return;
    card.dataset.expanded = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    const name = ($('h3', card)?.textContent?.trim() || 'team').replace(/\.$/, '');
    toggle.setAttribute('aria-label', `${open ? 'Hide' : 'Show'} ${name} profile details`);
    const mark = $('span', toggle);
    if (mark) mark.textContent = open ? '−' : '+';
    panel.inert = !open;
    panel.setAttribute('aria-hidden', String(!open));
  };
  let lastCompact = isCompact();
  const hashCard = () => cards.find(card => card.id === window.location.hash.slice(1));
  const syncLayout = (first = false) => {
    const compact = isCompact();
    if (!first && compact === lastCompact) return;
    const keep = cards.find(card => card.contains(document.activeElement)) || hashCard();
    cards.forEach(card => openCard(card, !compact || card === keep));
    lastCompact = compact;
  };
  syncLayout(true);
  const toggleRole = card => {
    const willOpen = card.dataset.expanded !== 'true';
    if (isCompact() && willOpen) cards.forEach(other => { if (other !== card) openCard(other, false); });
    openCard(card, willOpen);
  };
  cards.forEach(card => {
    const toggle = $('[data-team-toggle]', card);
    const head = $('.team-card__head', card);
    listen(toggle, 'click', () => toggleRole(card));
    // The entire compact header is a forgiving tap target; the button remains
    // the keyboard-semantic control and is excluded from the header handler.
    listen(head, 'click', e => {
      if (isCompact() && !e.target.closest('[data-team-toggle]')) toggleRole(card);
    });
  });
  listen(window, 'resize', () => syncLayout(), { passive: true });

  const reveals = new Map();
  const selectById = id => {
    const card = cards.find(item => item.id === id);
    if (!card) return;
    if (isCompact()) cards.forEach(item => openCard(item, item === card));
    else openCard(card, true);
    // Direct links should never land on an invisible scroll-reveal target.
    reveals.get(card)?.kill();
    reveals.delete(card);
    if (window.gsap) gsap.set(card, { opacity: 1, y: 0, rotationY: 0, rotationZ: 0, clearProps: 'transform,opacity' });
  };
  window.__mgvSelectTeamCard = selectById;
  const initial = hashCard();
  if (initial) selectById(initial.id);

  /* In-view entrances are one-shot and directional. IntersectionObserver
     also catches native/programmatic scrolling, which Lenis/ScrollTrigger may
     not report when a keyboard, deep link or test moves the document. */
  let revealObserver = null;
  if (!prefersReduced && window.gsap) {
    if ('IntersectionObserver' in window) {
      revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        reveals.get(entry.target)?.play();
        revealObserver.unobserve(entry.target);
      }), { threshold: .04, rootMargin: '0px 0px -10% 0px' });
    }
    cards.forEach((card, i) => {
      if (card === initial) return;
      const tween = gsap.fromTo(card,
        { opacity: .48, y: 42, rotationY: i % 2 ? 7 : -7, rotationZ: i % 2 ? 1.4 : -1.4 },
        { opacity: 1, y: 0, rotationY: 0, rotationZ: 0, duration: 1.05,
          delay: isCompact() ? 0 : i % 3 * .08,
          ease: 'expo.out', clearProps: 'transform,opacity', paused: true });
      reveals.set(card, tween);
      if (revealObserver) revealObserver.observe(card);
      else tween.play();
    });
    listen(wall, 'focusin', e => {
      const card = e.target.closest('[data-team-card]');
      if (!card) return;
      reveals.get(card)?.kill();
      reveals.delete(card);
      revealObserver?.unobserve(card);
      gsap.set(card, { opacity: 1, y: 0, rotationY: 0, rotationZ: 0, clearProps: 'transform,opacity' });
    });
  }

  /* Fine-pointer interaction: perspective tilt follows the cursor while the
     portrait can be pulled a small bounded distance, then springs home. */
  if (!prefersReduced && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    cards.forEach(card => {
      const surface = $('.team-card__surface', card), photo = $('[data-card-drag]', card);
      if (!surface || !photo) return;
      let raf = 0, drag = null;
      const resetTilt = () => {
        if (drag) return;
        if (raf) cancelAnimationFrame(raf);
        surface.style.setProperty('--card-rx', '0deg');
        surface.style.setProperty('--card-ry', '0deg');
        surface.style.setProperty('--card-light-x', '50%');
        surface.style.setProperty('--card-light-y', '45%');
      };
      const moveTilt = e => {
        // Read the stationary article bounds: the tilting surface itself moves
        // beneath the cursor and would otherwise spuriously fire pointerleave.
        const r = card.getBoundingClientRect();
        const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          surface.style.setProperty('--card-rx', `${((.5 - y) * 13).toFixed(2)}deg`);
          surface.style.setProperty('--card-ry', `${((x - .5) * 16).toFixed(2)}deg`);
          surface.style.setProperty('--card-light-x', `${(x * 100).toFixed(1)}%`);
          surface.style.setProperty('--card-light-y', `${(y * 100).toFixed(1)}%`);
        });
      };
      listen(card, 'pointermove', moveTilt);
      listen(card, 'pointerleave', resetTilt);
      const down = e => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
        photo.setPointerCapture(e.pointerId);
        card.classList.add('is-dragging');
      };
      const pull = e => {
        if (!drag || drag.id !== e.pointerId) return;
        const dx = Math.max(-36, Math.min(36, e.clientX - drag.x));
        const dy = Math.max(-28, Math.min(28, e.clientY - drag.y));
        photo.style.setProperty('--drag-x', `${dx}px`);
        photo.style.setProperty('--drag-y', `${dy}px`);
        photo.style.setProperty('--drag-r', `${(dx * .13).toFixed(2)}deg`);
      };
      const release = () => {
        if (!drag) return;
        drag = null;
        card.classList.remove('is-dragging');
        photo.style.setProperty('--drag-x', '0px');
        photo.style.setProperty('--drag-y', '0px');
        photo.style.setProperty('--drag-r', '0deg');
      };
      listen(photo, 'pointerdown', down);
      listen(photo, 'pointermove', pull);
      listen(photo, 'pointerup', release);
      listen(photo, 'pointercancel', release);
      removers.push(() => { if (raf) cancelAnimationFrame(raf); release(); });
    });
  }
  onPageCleanup(() => {
    removers.forEach(fn => fn());
    revealObserver?.disconnect();
    tierObserver?.disconnect();
    reveals.forEach(tween => tween.kill());
    reveals.clear();
    if (window.__mgvSelectTeamCard === selectById) delete window.__mgvSelectTeamCard;
  });
}

/* MotionSites technique: masked, per-word headline reveal for long-form pages.
   Preserve em styling and semantic text; no autoplay, and honor reduced motion. */
function splitPageHeroWords(title) {
  if (!title || title.dataset.motionSplit === '1') return $$('.page-title__inner', title || document);
  title.dataset.motionSplit = '1';
  const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);
  textNodes.forEach(node => {
    const text = node.textContent || '';
    if (!text.trim()) return;
    const frag = document.createDocumentFragment();
    text.split(/(\s+)/).forEach(part => {
      if (!part) return;
      if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
      const mask = document.createElement('span'); mask.className = 'page-title__word';
      const inner = document.createElement('span'); inner.className = 'page-title__inner'; inner.textContent = part;
      mask.appendChild(inner); frag.appendChild(mask);
    });
    node.replaceWith(frag);
  });
  return $$('.page-title__inner', title);
}

/* Master initializer for <main id="smooth-content"> + Footer */
function initPageModules(params = new URLSearchParams(), hash = '', isInitialPreload = false) {
  const main = $('#smooth-content') || document;

  /* Video posters are not needed at startup: hydrate shortly before their
     rail/film enters view. Sources remain local and videos retain preload=none. */
  const posters = $$('video[data-poster]', main);
  if (posters.length) {
    const showPoster = video => {
      const source = video.getAttribute('data-poster');
      if (source) { video.poster = source; video.removeAttribute('data-poster'); }
    };
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        showPoster(entry.target);
        observer.unobserve(entry.target);
      }), { rootMargin: '800px 0px' });
      posters.forEach(video => observer.observe(video));
      onPageCleanup(() => observer.disconnect());
    } else posters.forEach(showPoster);
  }

  /* 1. Home Hero WebGL */
  initHeroGL();

  /* 2. The first screen is usable before scripts finish: enhance its visible
     text in place rather than hiding it behind a simulated loading sequence. */
  if (!isInitialPreload && $('#hero')) {
    if (!prefersReduced) {
      gsap.fromTo('.hero-line__inner', { y: 12 },
        { y: 0, duration: .55, stagger: .06, ease: 'expo.out' });
      gsap.fromTo('#hero [data-reveal]', { y: 10, opacity: 1 },
        { y: 0, opacity: 1, duration: .55, stagger: .04, ease: 'expo.out' });
      gsap.fromTo('#heroFigureClip', { clipPath: 'inset(2% 0% 0% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: .7, ease: 'expo.out' });
    }
  }

  /* MotionSites-inspired page choreography: word-mask headline + a quiet
     media curtain, then the supporting copy and calls-to-action. */
  if (!isInitialPreload) {
    const pageTitle = $('.page-hero__title', main);
    if (pageTitle) {
      const words = splitPageHeroWords(pageTitle);
      gsap.set(pageTitle, { y: 0, opacity: 1 });
      if (prefersReduced) {
        gsap.set(words, { yPercent: 0, opacity: 1, filter: 'none' });
      } else {
        gsap.fromTo(words, { yPercent: 12, opacity: 1 },
          { yPercent: 0, opacity: 1, duration: .55, stagger: .025, ease: 'expo.out' });
      }
    }
    const pageMedia = $('.page-hero__media', main);
    if (pageMedia) {
      const image = $('img', pageMedia);
      if (prefersReduced) {
        gsap.set(pageMedia, { y: 0, opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' });
        if (image) gsap.set(image, { scale: 1 });
      } else {
        gsap.fromTo(pageMedia,
          { y: 8, opacity: 1, clipPath: 'inset(2% 0% 0% 0%)' },
          { y: 0, opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: .65, ease: 'expo.out' }
        );
        if (image) gsap.fromTo(image, { scale: 1.045 }, { scale: 1, duration: 1.4, delay: .18, ease: 'expo.out' });
      }
    }
  }

  $$('[data-reveal]', document).forEach(el => {
    if (el.closest('#hero, .page-hero')) return;
    if (prefersReduced) { gsap.set(el, { y: 0, opacity: 1, clearProps: 'transform' }); return; }
    const siblings = [...(el.parentElement?.children || [])].filter(node => node.hasAttribute('data-reveal'));
    const siblingIndex = Math.max(0, siblings.indexOf(el));
    const baseDelay = parseFloat(el.dataset.delay || 0);
    const delay = baseDelay + (siblings.length > 1 ? siblingIndex * .075 : 0);
    const soft = el.hasAttribute('data-reveal-soft');
    gsap.fromTo(el, { y: soft ? 14 : 24, opacity: 0 }, {
      y: 0, opacity: 1, duration: soft ? .95 : .86, delay, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true }
    });
  });

  if ($('.footer__logo')) {
    if (prefersReduced) gsap.set('.footer__logo', { opacity: 1 });
    else gsap.to('.footer__logo', {
      opacity: 1, duration: 1.1, ease: 'power2.out',
      scrollTrigger: { trigger: '.footer__cta', start: 'top 85%', once: true }
    });
  }

  /* 3. Parallax images */
  if (!prefersReduced) {
    $$('[data-parallax]', main).forEach(img => {
      gsap.fromTo(img, { yPercent: -8 }, {
        yPercent: 8, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
  }
  /* Fine-pointer hero-media depth; restrained, touch- and reduced-motion-safe. */
  if (!isTouch && !prefersReduced) {
    $$('.page-hero__media', main).forEach(frame => {
      const image = $('img', frame);
      if (!image) return;
      const xTo = gsap.quickTo(image, 'x', { duration: .8, ease: 'power3.out' });
      const yTo = gsap.quickTo(image, 'y', { duration: .8, ease: 'power3.out' });
      const sTo = gsap.quickTo(image, 'scale', { duration: 1.1, ease: 'power3.out' });
      frame.addEventListener('mousemove', e => {
        const r = frame.getBoundingClientRect();
        xTo(((e.clientX - r.left) / r.width - .5) * 10);
        yTo(((e.clientY - r.top) / r.height - .5) * 6);
        sTo(1.035);
      });
      frame.addEventListener('mouseleave', () => { xTo(0); yTo(0); sTo(1); });
    });
  }

  /* 4. Vision word scrub */
  if ($('#visionStatement')) {
    const words = splitWords($('#visionStatement'));
    if (prefersReduced) gsap.set(words, { opacity: 1 });
    else gsap.to(words, {
      opacity: 1, stagger: 0.05, ease: 'none',
      scrollTrigger: { trigger: '#visionStatement', start: 'top 80%', end: 'bottom 45%', scrub: 0.5 }
    });
  }

  /* Ventures Sticky Stage (hover swaps image, click navigates to active venture page) */
  (function initSvcStage() {
    const stage = $('#svcStage', main); if (!stage) return;
    const imgs = $$('img', stage);
    const num = $('#svcStageNum', stage), name = $('#svcStageName', stage);
    const rows = $$('.svc-row', main);
    const titles = rows.map(r => r.querySelector('.svc-row__title').innerText.replace(/\s+/g, ' ').trim());
    const routes = rows.map(r => r.getAttribute('href') || r.dataset.href || 'ventures.html');
    let current = 0;
    rows.forEach((row, i) => {
      const activate = () => {
        if (i === current) return;
        current = i;
        imgs.forEach((im, k) => im.classList.toggle('is-active', k === i));
        if (num) num.textContent = String(i + 1).padStart(2, '0');
        if (name) name.textContent = titles[i];
        gsap.fromTo(stage, { scale: 1 }, { scale: 1.018, duration: 0.32, yoyo: true, repeat: 1, ease: 'power2.inOut' });
      };
      row.addEventListener('mouseenter', activate);
      row.addEventListener('focus', activate);
    });
    stage.addEventListener('click', () => {
      if (routes[current]) navigateToRoute(routes[current]);
    });
  })();

  /* 7. Three-phase Approach slider (separate from Vision and Ventures) */
  (function initApproach() {
    const stage = $('#testiStage', main);
    if (!stage) return;
    const slides = $$('.testi-slide', stage); if (!slides.length) return;
    const dotsWrap = $('#testiDots', stage), nowEl = $('#testiNow', stage);
    if (dotsWrap) dotsWrap.innerHTML = '';
    const totEl = $('#testiTotal', stage);
    if (totEl) totEl.textContent = String(slides.length).padStart(2, '0');
    let idx = 0, busy = false, timer = null;
    slides.forEach((_, i) => {
      const d = document.createElement('button');
      d.className = 'testi-dot' + (i === 0 ? ' is-active' : '');
      d.setAttribute('aria-label', 'Approach phase ' + (i + 1));
      d.addEventListener('click', () => go(i));
      dotsWrap?.appendChild(d);
    });
    const dots = dotsWrap ? $$('.testi-dot', dotsWrap) : [];
    function go(n, dir = 1) {
      const next = (n + slides.length) % slides.length;
      if (next === idx || busy) return;
      busy = true;
      const curEl = slides[idx], nextEl = slides[next];
      if (prefersReduced) {
        curEl.classList.remove('is-active');
        nextEl.classList.add('is-active');
        busy = false;
      } else {
        gsap.to(curEl, {
          opacity: 0, y: -28 * dir, duration: 0.4, ease: 'power2.in',
          onComplete() {
            curEl.classList.remove('is-active');
            gsap.set(curEl, { clearProps: 'all' });
            nextEl.classList.add('is-active');
            gsap.fromTo(nextEl, { opacity: 0, y: 38 * dir },
              { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out', onComplete: () => (busy = false) });
          }
        });
      }
      idx = next;
      stage.dataset.phase = String(idx + 1).padStart(2, '0');
      if (nowEl) nowEl.textContent = String(idx + 1).padStart(2, '0');
      dots.forEach((d, i) => d.classList.toggle('is-active', i === idx));
      restartAuto();
    }
    function restartAuto() {
      clearInterval(timer);
      if (prefersReduced) return;
      timer = setInterval(() => go(idx + 1, 1), 6500);
    }
    onPageCleanup(() => clearInterval(timer));
    $('#testiNext', stage)?.addEventListener('click', () => go(idx + 1, 1));
    $('#testiPrev', stage)?.addEventListener('click', () => go(idx - 1, -1));
    stage.addEventListener('mouseenter', () => clearInterval(timer));
    stage.addEventListener('mouseleave', restartAuto);
    restartAuto();
  })();

  /* 9. Marquee velocity skew */
  if (!prefersReduced && $('[data-marquee]', main)) {
    const skewSetter = gsap.quickSetter('[data-marquee]', 'skewX', 'deg');
    const clampSkew = gsap.utils.clamp(-7, 7);
    let current = 0;
    ScrollTrigger.create({
      onUpdate(self) {
        current = clampSkew(self.getVelocity() / -300);
        if (Math.abs(current) > Math.abs(skewSetter.value || 0)) skewSetter(current);
      }
    });
    const tickFn = () => { current = lerp(current, 0, 0.08); skewSetter(current); };
    gsap.ticker.add(tickFn);
    onPageCleanup(() => gsap.ticker.remove(tickFn));
  }

  /* 10. Magnetic & 3D Tilt & Text Scramble & Spotlights */
  if (!isTouch && !prefersReduced) {
    $$('[data-magnetic]', document).forEach(el => {
      if (el.dataset.magBound) return;
      el.dataset.magBound = '1';
      const strength = parseFloat(el.dataset.strength || 0.3);
      const xTo = gsap.quickTo(el, 'x', { duration: 0.9, ease: 'elastic.out(1,0.4)' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.9, ease: 'elastic.out(1,0.4)' });
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * strength);
        yTo((e.clientY - (r.top + r.height / 2)) * strength);
      });
      el.addEventListener('mouseleave', () => { xTo(0); yTo(0); });
    });

    $$('[data-tilt]', main).forEach(card => {
      gsap.set(card, { transformPerspective: 900 });
      const rX = gsap.quickTo(card, 'rotationX', { duration: 0.7, ease: 'power3.out' });
      const rY = gsap.quickTo(card, 'rotationY', { duration: 0.7, ease: 'power3.out' });
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        rY(((e.clientX - r.left) / r.width - 0.5) * 10);
        rX(-((e.clientY - r.top) / r.height - 0.5) * 8);
      });
      card.addEventListener('mouseleave', () => { rX(0); rY(0); });
    });

    const CH = 'ΛMBΘCK∆#%!Ξ◊01VΣNTURΣ$Ψ';
    $$('[data-scramble]', main).forEach(el => {
      const original = el.textContent;
      let iv = null;
      el.addEventListener('mouseenter', () => {
        clearInterval(iv);
        let i = 0;
        const step = Math.max(0.6, original.length / 16);
        iv = setInterval(() => {
          el.textContent = original.split('').map((c, k) =>
            c === ' ' ? ' ' : k < i ? c : CH[(Math.random() * CH.length) | 0]
          ).join('');
          if (i >= original.length) { clearInterval(iv); el.textContent = original; }
          i += step;
        }, 34);
      });
    });

    [['#hero', '#heroSpotlight'], ['.vision', '#visionSpot']].forEach(([secSel, spotSel]) => {
      const sec = $(secSel, main), spot = $(spotSel, main);
      if (!sec || !spot) return;
      const sx = gsap.quickTo(spot, '--sx', { duration: 0.8, ease: 'power3.out', unit: 'px' });
      const sy = gsap.quickTo(spot, '--sy', { duration: 0.8, ease: 'power3.out', unit: 'px' });
      sec.addEventListener('mousemove', e => {
        const r = sec.getBoundingClientRect();
        sx(e.clientX - r.left); sy(e.clientY - r.top);
      });
    });
  }

  /* 11. Ambient Video Loops (Moments rail & Archive) */
  (function initMomentsVideo() {
    $$('.mom-frame', main).filter(frame => !frame.closest('[aria-hidden="true"]')).forEach(frame => {
      frame.tabIndex = 0;
      frame.setAttribute('role', 'button');
      frame.setAttribute('aria-label', `Open ${$('figcaption', frame)?.textContent?.trim() || 'MGV'} field note`);
    });
    const vids = $$('.mom-vid', main); if (!vids.length) return;
    if (prefersReduced) { vids.forEach(v => v.removeAttribute('autoplay')); return; }
    vids.forEach(v => { v.muted = true; v.loop = true; v.playsInline = true; });
    const show = v => v.play().catch(() => {});
    const hide = v => v.pause();
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => entries.forEach(en => {
        if (document.hidden) return;
        en.isIntersecting && en.intersectionRatio > 0.1 ? show(en.target) : hide(en.target);
      }), { threshold: [0.1] });
      vids.forEach(v => io.observe(v));
      onPageCleanup(() => { io.disconnect(); vids.forEach(hide); });
    } else {
      vids.forEach(show);
    }
  })();

  /* 12. Dedicated Interactive Studios */
  initBookingStudio(params);
  initSupportStudio();
  initFaqPage();
  initTeamGallery();
  initSpatialTeamCards();
  initMomentsArchive();
  initLiveScoreFilm();

  /* 13. Home navigation follows the actual section under the reading line.
     Unlike competing intersection callbacks, this produces one stable answer
     even at the boundary between Ventures, Approach, FAQ and Leadership. */
  if (!isTouch && $('#hero', main) && $('#vision', main)) {
    const stops = [
      ['#hero', 'index.html'], ['#vision', 'vision.html'],
      ['#ventures', 'ventures.html'], ['#voices', 'voices.html'],
      ['#faq', 'faq.html'], ['#team', 'team.html'],
      ['.moments', null], ['#hub-duo', null]
    ].map(([selector, href]) => ({ el: $(selector, main), href })).filter(s => s.el);
    let activeHref = '';
    const updateHomeNav = () => {
      if (!$('#hero', main)?.isConnected) return;
      const readingLine = window.scrollY + innerHeight * .46;
      let next = 'index.html';
      stops.forEach(stop => {
        if (stop.el.getBoundingClientRect().top + window.scrollY <= readingLine) next = stop.href;
      });
      if (next === activeHref) return;
      activeHref = next;
      $$('.nav-links a').forEach(a => {
        a.classList.toggle('is-active', a.getAttribute('href') === next);
        a.classList.remove('is-page-active');
      });
      const wrap = $('#navLinks');
      if (wrap && !wrap.matches(':hover')) moveNavBlob(next ? $('.nav-links a.is-active') : null);
    };
    window.addEventListener('scroll', updateHomeNav, { passive: true });
    window.addEventListener('resize', updateHomeNav, { passive: true });
    requestAnimationFrame(updateHomeNav);
    onPageCleanup(() => {
      window.removeEventListener('scroll', updateHomeNav);
      window.removeEventListener('resize', updateHomeNav);
    });
  }

  /* 14. Scroll to hash if present */
  if (hash && hash.length > 1 && $(hash)) {
    setTimeout(() => scrollToTarget(hash, -96), 120);
  }
  if (window.ScrollTrigger) {
    setTimeout(() => ScrollTrigger.refresh(), 80);
  }
}

/* ───────────────────────── COPY EMAIL & FOOTER CLOCK ───────────────────────── */
function initFooterGlobals() {
  const copyBtn = $('#copyEmail');
  if (copyBtn && !copyBtn.dataset.bound) {
    copyBtn.dataset.bound = '1';
    copyBtn.addEventListener('click', async () => {
      await copyTextSafe(copyBtn.dataset.email || 'Joel.Mbock@MbockGlobalVentures.com');
      copyBtn.dataset.tip = 'Copied ✦';
      copyBtn.classList.add('is-copied');
      copyBtn.setAttribute('aria-label', 'Email address copied');
      clearTimeout(copyBtn._t);
      copyBtn._t = setTimeout(() => {
        copyBtn.classList.remove('is-copied');
        copyBtn.dataset.tip = 'Copy';
        copyBtn.setAttribute('aria-label', 'Copy email address');
      }, 2200);
    });
  }
  const yr = $('#year');
  if (yr) yr.textContent = new Date().getFullYear();
  const timeEl = $('#localTime');
  if (timeEl && !timeEl.dataset.bound) {
    timeEl.dataset.bound = '1';
    const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
    const tick = () => { timeEl.textContent = fmt.format(new Date()); };
    tick();
    if (footerClockTimer) clearInterval(footerClockTimer);
    footerClockTimer = setInterval(tick, 1000);
  }
  const topBtn = $('#toTop');
  if (topBtn && !topBtn.dataset.bound) {
    topBtn.dataset.bound = '1';
    topBtn.addEventListener('click', () => scrollToTarget(0));
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
   SEAMLESS CURTAIN ROUTER (MULTI-PAGE + STANDALONE TEMPLATE ENGINE)
   ═══════════════════════════════════════════════════════════════════════════ */
const KNOWN_PAGES = new Set([
  'index.html', 'vision.html', 'ventures.html', 'consulting.html', 'education.html',
  'contracting.html', 'products.html', 'voices.html', 'faq.html', 'team.html',
  'moments.html', 'booking.html', 'support.html', 'legal.html'
]);

let currentRouteFile = (() => {
  const p = (location.pathname.split('/').pop() || 'index.html');
  return KNOWN_PAGES.has(p) ? p : 'index.html';
})();
let routerBusy = false;
/* This is an in-page router: native history restoration can otherwise resurrect
   the previous route's near-footer scroll position after the curtain swap. */
try { history.scrollRestoration = 'manual'; } catch { /* sandboxed file preview */ }

function forceRouteTop() {
  /* Stop Lenis before replacing a long document with a shorter one. Otherwise
     its cached target can animate the new page up from the old footer position. */
  if (lenis) lenis.stop();
  window.scrollTo({ left: 0, top: 0, behavior: 'auto' });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  if (lenis) {
    lenis.setScroll(0);
    lenis.reset();
  }
}

/* Cache initial page in memory so navigating back to the starting page is instant */
const inMemoryRoutes = {};
function cacheInitialPage() {
  const main = $('#smooth-content');
  if (main && !inMemoryRoutes[currentRouteFile]) {
    inMemoryRoutes[currentRouteFile] = { html: main.innerHTML, title: document.title };
  }
}

async function resolveRoutePayload(file) {
  if (inMemoryRoutes[file]) return inMemoryRoutes[file];
  /* 1. Embedded <template data-route="..."> (used in mgv-standalone.html) */
  const tpl = document.querySelector(`template[data-route="${file}"]`);
  if (tpl) {
    const payload = { html: tpl.innerHTML, title: tpl.dataset.title || document.title };
    inMemoryRoutes[file] = payload;
    return payload;
  }
  /* 2. Fetch .html file when served over HTTP(S) */
  if (/^https?:$/i.test(location.protocol)) {
    try {
      const res = await fetch(file, { credentials: 'same-origin' });
      if (res.ok) {
        const txt = await res.text();
        const doc = new DOMParser().parseFromString(txt, 'text/html');
        const m = doc.querySelector('#smooth-content');
        if (m) {
          const payload = { html: m.innerHTML, title: doc.title || document.title };
          inMemoryRoutes[file] = payload;
          return payload;
        }
      }
    } catch { /* fall through */ }
  }
  return null;
}

async function navigateToRoute(rawHref, pushHistory = true) {
  if (!rawHref || routerBusy) return;
  const [pathAndQuery, rawHash] = rawHref.split('#');
  const hash = rawHash ? '#' + rawHash : '';
  const [rawFile, rawQuery] = (pathAndQuery || '').split('?');
  const file = (rawFile || currentRouteFile).replace(/^\.\//, '') || 'index.html';
  const params = new URLSearchParams(rawQuery || '');

  if (!KNOWN_PAGES.has(file)) {
    window.location.href = rawHref;
    return;
  }

  /* Same page + hash anchor: smooth scroll directly, accounting for the
     32px reveal translation on team profiles before their entrance settles. */
  if (file === currentRouteFile && !rawQuery && hash && $(hash)) {
    if (file === 'team.html') window.__mgvSelectTeamCard?.(hash.slice(1));
    const offset = $(hash).hasAttribute('data-reveal') && !prefersReduced ? -128 : -96;
    if (menuOpen) closeMenu(() => scrollToTarget(hash, offset));
    else scrollToTarget(hash, offset);
    return;
  }
  if (file === currentRouteFile && !rawQuery && !hash) {
    if (menuOpen) closeMenu(() => scrollToTarget(0));
    else scrollToTarget(0);
    return;
  }

  /* Reset before swapping documents: the old route's scroll offset must not be
     clamped to the bottom of a shorter route, even for cross-route hash links. */
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
  window.scrollTo({ left: 0, top: 0, behavior: 'auto' });
  document.documentElement.scrollTop = 0;

  const payload = await resolveRoutePayload(file);
  if (!payload) {
    /* Fallback to full browser load (e.g. local file:// multi-page without templates) */
    window.location.href = rawHref;
    return;
  }

  routerBusy = true;
  if (menuOpen) closeMenu();
  if (lenis) lenis.stop();

  const curtain = $('.curtain--1');
  const main = $('#smooth-content');
  const positionDestination = () => {
    /* Position behind the closed curtain. Lenis must be restarted before a
       native anchor jump: its stopped root overflow can block scrollTop. */
    forceRouteTop();
    if (lenis) {
      lenis.resize();
      if (modalOpenCount === 0) lenis.start();
    }
    const anchor = hash && $(hash);
    if (anchor) {
      /* GSAP reveal targets start translated 32px; compensate so their final
         untransformed position clears the floating navigation. */
      const inset = anchor.hasAttribute('data-reveal') && !prefersReduced ? 128 : 96;
      const top = Math.max(0, Math.round(anchor.getBoundingClientRect().top + window.scrollY - inset));
      window.scrollTo({ left: 0, top, behavior: 'auto' });
      document.documentElement.scrollTop = top;
      if (lenis) lenis.reset();
    }
  };

  const swapDOM = () => {
    runPageCleanups();
    /* Move the old document to the top before replacing its height. */
    forceRouteTop();
    main.innerHTML = payload.html;
    if (window.__resolveMGVMedia) window.__resolveMGVMedia(main);
    document.title = payload.title;
    currentRouteFile = file;
    safeSet('mgv_visited', '1');
    if (pushHistory) safePushState({ mgvRoute: rawHref }, rawHref);
    syncActiveNavForRoute(file);
    navbar?.classList.remove('is-minimal');
    forceRouteTop();
    initFooterGlobals();
    initPageModules(params, '', false);
    // file:// previews cannot always push a virtual route hash into history;
    // expand the requested team card before positioning its #anchor.
    if (file === 'team.html' && hash) window.__mgvSelectTeamCard?.(hash.slice(1));
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  };

  if (curtain && !prefersReduced && window.gsap) {
    gsap.timeline({
      onComplete() {
        /* Keep the curtain closed through scroll positioning: both ordinary
           routes and #terms-style links reveal only at the correct position. */
        requestAnimationFrame(() => {
          positionDestination();
          if (lenis && modalOpenCount === 0) lenis.start();
          gsap.set(curtain, { display: 'none', scaleY: 0 });
          routerBusy = false;
        });
      }
    })
      .set(curtain, { display: 'block', scaleY: 0, transformOrigin: '50% 100%' })
      .to(curtain, { scaleY: 1, duration: 0.38, ease: 'expo.inOut' })
      .add(swapDOM)
      .set(curtain, { transformOrigin: '50% 0%' })
      .to(curtain, { scaleY: 0, duration: 0.46, ease: 'expo.out' }, '+=0.04');
  } else {
    swapDOM();
    positionDestination();
    if (lenis && modalOpenCount === 0) lenis.start();
    routerBusy = false;
  }
}

window.navigateMGV = navigateToRoute;

/* Global Link & Hash Delegation */
document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

  /* Scroll hint button on Hero */
  const scrollBtn = e.target.closest('[data-scroll-to]');
  if (scrollBtn) {
    e.preventDefault();
    scrollToTarget(scrollBtn.dataset.scrollTo);
    return;
  }

  const a = e.target.closest('a[href]');
  if (!a) return;
  if (a.hasAttribute('data-open-conversation') || a.hasAttribute('download') || a.getAttribute('target') === '_blank') return;

  const href = a.getAttribute('href') || '';
  if (!href || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('http:') || href.startsWith('https:') || href.startsWith('data:')) return;

  if (href === '#') {
    e.preventDefault();
    return;
  }
  if (href.startsWith('#')) {
    if ($(href)) {
      e.preventDefault();
      if (a.matches('.skip-link')) {
        const target = $(href);
        target.focus({ preventScroll: true });
        if (menuOpen) closeMenu(() => scrollToTarget(target, 0));
        else scrollToTarget(target, 0);
      } else if (menuOpen) closeMenu(() => scrollToTarget(href));
      else scrollToTarget(href);
    }
    return;
  }

  const cleanFile = href.split('?')[0].split('#')[0].replace(/^\.\//, '');
  if (KNOWN_PAGES.has(cleanFile)) {
    e.preventDefault();
    navigateToRoute(href, true);
  }
});

window.addEventListener('popstate', e => {
  const route = e.state?.mgvRoute || (location.pathname.split('/').pop() || 'index.html') + location.search + location.hash;
  navigateToRoute(route, false);
});

/* ───────────────────────── SIGNATURE HOME LOADER & BOOT ───────────────────────── */
function bootExperience() {
  cacheInitialPage();
  initConversationModal();
  initLightbox();
  initFooterGlobals();
  syncActiveNavForRoute(currentRouteFile);
  safeSet('mgv_visited', '1');

  const preloader = $('#preloader');
  const params = new URLSearchParams(location.search);
  const hash = location.hash || '';
  const isHome = currentRouteFile === 'index.html' && !!$('#hero');

  /* Direct subpages keep the fast first paint. Reduced-motion Home skips the
     choreography, and missing animation dependencies reveal static content. */
  if (!preloader || !isHome || prefersReduced || !window.gsap || !window.ScrollTrigger) {
    window.__mgvLoader?.claim();
    if (preloader) preloader.style.display = 'none';
    document.documentElement.classList.remove('mgv-loading');
    const curtain = $('.curtain--1');
    if (curtain) curtain.style.display = 'none';
    initPageModules(params, hash, false);
    return;
  }

  /* The logo and 000→100 counter started as soon as their HTML parsed, before
     the full stylesheets or libraries arrived. Prepare Home behind that cover. */
  const revealStatic = error => {
    console.error('MGV intro could not animate; showing static Home.', error);
    window.__mgvLoader?.claim();
    document.documentElement.classList.remove('mgv-loading');
    document.documentElement.classList.add('no-anim');
    preloader.style.display = 'none';
    const curtain = $('.curtain--1');
    if (curtain) curtain.style.display = 'none';
    if (lenis && modalOpenCount === 0) lenis.start();
    if (hash && $(hash)) scrollToTarget(hash, -96, true);
  };
  let heroChars;
  try {
    heroChars = $$('[data-split]').flatMap(el => splitChars(el));
    /* The ink curtain sits behind the porcelain loader so both can rise
       together instead of growing into a long, opaque black intermission. */
    gsap.set('.curtain--1', { display: 'block', scaleY: 1, yPercent: 0, transformOrigin: '50% 50%' });
    gsap.set(heroChars, { y: '120%', rotation: 6 });
    gsap.set('#navbar', { y: -40, opacity: 0 });
    gsap.set('#hero [data-reveal]', { y: 34, opacity: 0 });
    gsap.set('#heroFigureClip', { clipPath: 'inset(100% 0% 0% 0%)' });
    gsap.set('.marquee', { yPercent: 101 });
    /* Defer a direct Home #anchor until the curtain has lifted. The generic
       module initializer would otherwise scroll behind the visible cover. */
    initPageModules(params, '', true);
    if (lenis) lenis.stop();
    window.scrollTo({ left: 0, top: 0, behavior: 'auto' });
  } catch (error) {
    revealStatic(error);
    return;
  }
  /* 100 is a readiness signal, not the start of another waiting period. */
  window.__mgvLoader?.ready();

  function introHero() {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.fromTo('#navbar', { y: -40, opacity: 0 }, { y: 0, opacity: 1, duration: 1 }, 0)
      .to(heroChars, { y: 0, rotation: 0, duration: 1.15, stagger: 0.024 }, 0.08)
      .fromTo('#hero [data-reveal]', { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.09 }, 0.35)
      .to('#heroFigureClip', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut' }, 0.45)
      .fromTo('.marquee', { yPercent: 101 }, { yPercent: 0, duration: 0.9 }, 0.9);
    return tl;
  }

  /* At 100, the porcelain and ink curtains travel UP offscreen in tandem.
     Home appears beneath them during the lift, not after a black-screen pause.
     The hero keeps animating, but navigation unlocks as soon as they clear. */
  (window.__mgvLoader?.done || Promise.resolve()).then(() => {
    if (!preloader.isConnected || document.documentElement.classList.contains('no-anim')) return;
    const curtain = $('.curtain--1');
    if (!curtain) throw new Error('Home curtain is missing');
    const loader = window.__mgvLoader;
    if (loader) loader.liftAt = performance.now();
    const showHome = () => {
      if (loader) loader.homeShownAt = performance.now();
      gsap.set(preloader, { display: 'none' });
      /* Reset translation so later page-to-page scale wipes still work. */
      gsap.set(curtain, { display: 'none', yPercent: 0, scaleY: 0, transformOrigin: '50% 100%' });
      document.documentElement.classList.remove('mgv-loading');
      if (lenis && modalOpenCount === 0) lenis.start();
      if (hash && $(hash)) scrollToTarget(hash, -96, true);
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    };
    gsap.timeline({ defaults: { ease: 'expo.inOut' } })
      .to(preloader, { yPercent: -100, duration: 0.82 }, 0)
      .to(curtain, { yPercent: -100, duration: 0.82 }, 0.14)
      .add(introHero(), 0.26)
      .call(showHome, null, 1.02);
  }).catch(revealStatic);
}

addEventListener('load', () => window.ScrollTrigger && ScrollTrigger.refresh());
bootExperience();

})();
