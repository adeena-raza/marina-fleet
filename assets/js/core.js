/* Marina Fleet — core: storage, auth, UI helpers, live feed, shared layout.
   Front-end only. Accounts and bookings live in the browser (localStorage),
   and "live" data is simulated client-side. Swap the Auth / Bookings / Live
   modules for real API calls when a backend exists. */
(function () {
  'use strict';
  const D = window.MF_DATA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => '$' + Math.round(n).toLocaleString('en-US');
  const pad = n => String(n).padStart(2, '0');
  const isoDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fmtDate = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  const vessel = id => D.vessels.find(v => v.id === id);

  /* ---------- storage ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } },
    del(k) { try { localStorage.removeItem(k); } catch { } }
  };
  const sess = {
    get() { try { return JSON.parse(localStorage.getItem('mf_session') || sessionStorage.getItem('mf_session') || 'null'); } catch { return null; } },
    set(s, remember) { try { (remember ? localStorage : sessionStorage).setItem('mf_session', JSON.stringify(s)); } catch { } },
    clear() { try { localStorage.removeItem('mf_session'); sessionStorage.removeItem('mf_session'); } catch { } }
  };

  /* ---------- toast + modal ---------- */
  function toast(msg, type = 'info', ms = 4000) {
    let box = $('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const icon = { success: 'fa-circle-check', error: 'fa-circle-exclamation', warn: 'fa-triangle-exclamation', info: 'fa-circle-info' }[type];
    const t = document.createElement('div');
    t.className = 'toast ' + type;
    t.innerHTML = `<i class="fas ${icon}"></i><div>${esc(msg)}</div>`;
    box.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }, ms);
  }

  function modal(html, { large = false, onClose } = {}) {
    const prev = document.activeElement;
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = `<div class="modal ${large ? 'modal-lg' : ''}" role="dialog" aria-modal="true"><button class="x" aria-label="Close"><i class="fas fa-xmark"></i></button>${html}</div>`;
    document.body.appendChild(back);
    document.body.style.overflow = 'hidden';
    const close = () => { back.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', key); prev && prev.focus && prev.focus(); onClose && onClose(); };
    const key = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key);
    back.addEventListener('mousedown', e => { if (e.target === back) close(); });
    $('.x', back).addEventListener('click', close);
    const first = $('input,button:not(.x),select,textarea', back) || $('.x', back);
    setTimeout(() => first && first.focus(), 30);
    return { el: back, close };
  }

  /* ---------- auth (demo, browser-only) ---------- */
  const DEMO = { email: 'captain@marinafleet.com', password: 'Marina@2026', name: 'Alex Mercer' };
  async function hash(s) {
    const input = 'mf:' + s;
    if (window.crypto && crypto.subtle) {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
      return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
    }
    let h = 5381; for (const c of input) h = ((h << 5) + h) ^ c.charCodeAt(0);
    return 'x' + (h >>> 0).toString(16);
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));

  const Auth = {
    DEMO,
    async ready() {
      const users = store.get('mf_users');
      if (!users || !users.length) store.set('mf_users', [{ email: DEMO.email, name: DEMO.name, pw: await hash(DEMO.password), since: Date.now() }]);
    },
    user() { return sess.get(); },
    // lockout: 5 bad attempts → 30s
    lockLeft() { const l = store.get('mf_lock'); return l && l.until > Date.now() ? Math.ceil((l.until - Date.now()) / 1000) : 0; },
    async login(email, password, remember) {
      await Auth.ready(); await wait(800);
      if (Auth.lockLeft()) return { ok: false, code: 'locked', left: Auth.lockLeft() };
      email = email.trim().toLowerCase();
      const u = store.get('mf_users', []).find(x => x.email === email);
      if (!u || u.pw !== await hash(password)) {
        const l = store.get('mf_lock', { n: 0 }); l.n = (l.n || 0) + 1;
        if (l.n >= 5) { l.until = Date.now() + 30000; l.n = 0; }
        store.set('mf_lock', l);
        return { ok: false, code: l.until > Date.now() ? 'locked' : 'bad', left: Auth.lockLeft(), remaining: Math.max(0, 5 - (l.n || 0)) };
      }
      store.del('mf_lock');
      sess.clear();
      sess.set({ email: u.email, name: u.name, at: Date.now() }, remember);
      return { ok: true, user: u };
    },
    async register(name, email, password) {
      await Auth.ready(); await wait(900);
      email = email.trim().toLowerCase();
      const users = store.get('mf_users', []);
      if (users.some(u => u.email === email)) return { ok: false, code: 'exists' };
      users.push({ email, name: name.trim(), pw: await hash(password), since: Date.now() });
      store.set('mf_users', users);
      sess.clear(); sess.set({ email, name: name.trim(), at: Date.now() }, true);
      return { ok: true };
    },
    logout() { sess.clear(); location.href = 'login.html'; },
    require() { if (!Auth.user()) { location.replace('login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search)); return false; } return true; },
    safeNext() { const n = new URLSearchParams(location.search).get('next') || ''; return /^[a-z0-9_-]+\.html(\?[\w=&%.-]*)?$/i.test(n) ? n : 'dashboard.html'; }
  };

  /* ---------- bookings ---------- */
  const Bookings = {
    all() {
      let b = store.get('mf_bookings');
      if (!b) {
        const d = n => { const x = new Date(); x.setDate(x.getDate() + n); return isoDate(x); };
        b = [
          { id: 'seed1', ref: 'MF-4K21QA', email: DEMO.email, vessel: 'island-hopper', date: d(5), start: '14:00', hours: 4, guests: 14, addons: ['catering'], total: 3086, status: 'confirmed', created: Date.now() - 86400000 * 3 },
          { id: 'seed2', ref: 'MF-9TT03B', email: DEMO.email, vessel: 'marlin-hunter', date: d(-12), start: '08:00', hours: 8, guests: 4, addons: [], total: 3816, status: 'completed', created: Date.now() - 86400000 * 20 },
          { id: 'seed3', ref: 'MF-2PX77C', email: 'guest@example.com', vessel: 'blue-horizon', date: d(2), start: '10:00', hours: 4, guests: 8, addons: [], total: 5088, status: 'confirmed', created: Date.now() - 86400000 },
          { id: 'seed4', ref: 'MF-7LM18D', email: 'guest2@example.com', vessel: 'marlin-hunter', date: d(1), start: '08:00', hours: 6, guests: 5, addons: [], total: 2862, status: 'confirmed', created: Date.now() - 86400000 }
        ];
        store.set('mf_bookings', b);
      }
      return b;
    },
    mine() { const u = Auth.user(); return u ? Bookings.all().filter(b => b.email === u.email).sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start)) : []; },
    // returns list of start-slot hours already taken on a vessel/date
    busy(vesselId, date, ignoreId) {
      const taken = new Set();
      Bookings.all().filter(b => b.vessel === vesselId && b.date === date && b.status === 'confirmed' && b.id !== ignoreId).forEach(b => {
        const s = parseInt(b.start, 10); for (let h = s; h < s + b.hours; h++) taken.add(h);
      });
      return taken;
    },
    price(vesselId, hours, guests, addonIds) {
      const v = vessel(vesselId); if (!v) return null;
      const base = v.rate * hours;
      const extras = addonIds.map(id => D.addons.find(a => a.id === id)).filter(Boolean)
        .map(a => ({ ...a, cost: a.per === 'guest' ? a.price * guests : a.price }));
      const sub = base + extras.reduce((s, a) => s + a.cost, 0);
      const tax = sub * D.taxRate;
      return { base, extras, sub, tax, total: sub + tax };
    },
    add(b) { const all = Bookings.all(); all.push(b); store.set('mf_bookings', all); },
    cancel(id) { const all = Bookings.all(); const b = all.find(x => x.id === id); if (b) { b.status = 'cancelled'; store.set('mf_bookings', all); } },
    ref() { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 6; i++) s += c[Math.floor(Math.random() * c.length)]; return 'MF-' + s; }
  };

  /* ---------- live feed (simulated) ---------- */
  const Live = (() => {
    const subs = new Set();
    const now = Date.now();
    const state = {
      wind: 11 + Math.random() * 4, wave: 1.8 + Math.random() * .6, temp: 27.5, vis: 10, tide: 'Rising', gust: 16,
      vessels: {}, feed: []
    };
    D.vessels.forEach((v, i) => { state.vessels[v.id] = { status: v.base, until: v.base === 'charter' ? now + (95 + i * 20) * 60000 : 0 }; });
    const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
    const say = (icon, text) => { state.feed.unshift({ icon, text, at: Date.now() }); state.feed.length = Math.min(state.feed.length, 25); };
    say('fa-anchor', 'Marina operations online. Conditions are being monitored.');
    say('fa-sun', 'Morning briefing: light winds, fair visibility.');
    function tick() {
      state.wind = clamp(state.wind + (Math.random() - .5) * 1.6, 5, 24);
      state.gust = state.wind + 3 + Math.random() * 3;
      state.wave = clamp(state.wave + (Math.random() - .5) * .25, .6, 4.5);
      state.temp = clamp(state.temp + (Math.random() - .5) * .15, 24, 31);
      state.vis = clamp(state.vis + (Math.random() - .5) * .4, 4, 10);
      const m = new Date().getMinutes(); state.tide = m % 40 < 20 ? 'Rising' : 'Falling';
      // vessel status changes
      Object.entries(state.vessels).forEach(([id, s]) => {
        if (s.status === 'charter' && s.until < Date.now()) { s.status = 'available'; s.until = 0; say('fa-flag-checkered', `${vessel(id).name} has returned to the marina and is now available.`); }
      });
      if (Math.random() < .14) {
        const ids = Object.keys(state.vessels).filter(id => state.vessels[id].status === 'available');
        if (ids.length > 1) { const id = ids[Math.floor(Math.random() * ids.length)]; state.vessels[id] = { status: 'charter', until: Date.now() + (60 + Math.floor(Math.random() * 120)) * 60000 }; say('fa-ship', `${vessel(id).name} departed on a new charter.`); }
      }
      if (Math.random() < .08) say('fa-wind', `Wind ${state.wind.toFixed(0)} kt, seas ${state.wave.toFixed(1)} ft. ${state.wind > 18 ? 'Captains advise caution.' : 'Conditions favourable.'}`);
      subs.forEach(fn => fn(state));
    }
    setInterval(tick, 4000);
    return {
      state,
      on(fn) { subs.add(fn); fn(state); return () => subs.delete(fn); },
      sea() { return state.wind < 15 ? ['Excellent', 'green'] : state.wind < 20 ? ['Fair', 'amber'] : ['Rough', 'red']; },
      status(id) {
        const s = state.vessels[id];
        const map = { available: ['Available now', 'available'], charter: ['On charter', 'charter'], maintenance: ['In service', 'maintenance'] };
        let label = map[s.status][0];
        if (s.status === 'charter' && s.until) { const m = Math.max(1, Math.round((s.until - Date.now()) / 60000)); label = `Returns in ${m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + 'm'}`; }
        return { key: s.status, label, cls: map[s.status][1] };
      },
      ago(t) { const s = Math.round((Date.now() - t) / 1000); return s < 10 ? 'just now' : s < 60 ? s + 's ago' : s < 3600 ? Math.floor(s / 60) + 'm ago' : Math.floor(s / 3600) + 'h ago'; }
    };
  })();

  /* ---------- shared layout ---------- */
  const NAV = [
    ['index.html', 'Home', 'home'], ['fleet.html', 'Our Fleet', 'fleet'], ['services.html', 'Services', 'services'],
    ['pricing.html', 'Pricing', 'pricing'], ['faqs.html', 'FAQs', 'faqs'], ['login.html', 'Login', 'login'],
    ['contact.html', 'Contact', 'contact'], ['sitemap.html', 'Site Map', 'sitemap']
  ];
  function renderLayout() {
    const page = document.body.dataset.page;
    const user = Auth.user();
    const items = NAV.map(([href, label, key]) => user && key === 'login' ? ['dashboard.html', 'Dashboard', 'dashboard'] : [href, label, key]);
    const links = cls => items.map(([h, l, k]) => `<a href="${h}" class="${cls} ${k === page ? 'active' : ''}" ${k === page ? 'aria-current="page"' : ''}>${l}</a>`).join('');
    const initials = user ? user.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() : '';
    const header = $('#site-header');
    if (header) header.outerHTML = `
    <a href="#main" class="skip-link">Skip to content</a>
    <nav class="site-nav" aria-label="Primary">
      <div class="container"><div class="nav-row">
        <a href="index.html" class="logo" aria-label="Marina Fleet home"><i class="fas fa-anchor"></i><span>MARINA<b>FLEET</b></span></a>
        <div class="nav-links">${links('nav-link')}</div>
        <div class="nav-actions">
          ${user ? `<span class="user-chip"><span class="avatar">${esc(initials)}</span>${esc(user.name.split(' ')[0])}</span><button class="link-btn" data-logout title="Log out"><i class="fas fa-right-from-bracket"></i></button>` : ''}
          <a href="booking.html" class="btn btn-primary btn-pill">Book Now</a>
        </div>
        <button class="nav-toggle" id="nav-toggle" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-menu"><i class="fas fa-bars"></i></button>
      </div></div>
      <div id="mobile-menu" class="mobile-menu">
        ${links('m-link')}
        ${user ? `<button class="btn btn-ghost btn-block mt-4" data-logout><i class="fas fa-right-from-bracket"></i> Log out (${esc(user.name.split(' ')[0])})</button>` : ''}
        <a href="booking.html" class="btn btn-primary btn-block mt-4">Book Now</a>
      </div>
    </nav>`;
    const footer = $('#site-footer');
    if (footer) footer.outerHTML = `
    <footer class="site-footer">
      <svg class="foot-wave" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40 C180 80 360 0 540 30 S900 80 1080 40 1300 10 1440 40 V80 H0Z"/></svg>
      <div class="container">
        <div class="foot-cta">
          <div><span class="eyebrow" style="color:#93c5fd;margin-bottom:.4rem">Ready when you are</span><h3 class="serif">Your next adventure is waiting on the water.</h3></div>
          <div class="foot-cta-btns"><a href="booking.html" class="btn btn-white"><i class="fas fa-calendar-check"></i> Book a vessel</a><a href="contact.html" class="btn btn-ghost-light">Talk to us</a></div>
        </div>
        <div class="foot-grid">
          <div class="foot-brand">
            <a href="index.html" class="logo"><i class="fas fa-anchor"></i><span>MARINA<b>FLEET</b></span></a>
            <p>Curating premium sea expeditions since 2010. Your gateway to luxury on the waves.</p>
            <div class="social" aria-label="Social media">
              <a href="#" aria-label="Instagram"><i class="fab fa-instagram"></i></a><a href="#" aria-label="Facebook"><i class="fab fa-facebook-f"></i></a>
              <a href="#" aria-label="X"><i class="fab fa-x-twitter"></i></a><a href="#" aria-label="YouTube"><i class="fab fa-youtube"></i></a>
            </div>
          </div>
          <div><h4>Quick Links</h4><ul class="foot-links">
            <li><a href="index.html">Home</a></li><li><a href="fleet.html">Our Fleet</a></li><li><a href="services.html">Services</a></li>
            <li><a href="pricing.html">Pricing</a></li><li><a href="faqs.html">FAQs</a></li><li><a href="contact.html">Contact</a></li>
            <li><a href="sitemap.html" class="semibold">Site Map</a></li></ul></div>
          <div><h4>Contact</h4><ul class="foot-contact">
            <li><i class="fas fa-map-marker-alt"></i><span>101 Marina Drive, Suite 500</span></li>
            <li><i class="fas fa-phone"></i><a href="tel:+18007323353">+1 (800) SEA-FLEET</a></li>
            <li><i class="fas fa-envelope"></i><a href="mailto:bookings@marinafleet.com">bookings@marinafleet.com</a></li>
            <li><i class="fas fa-clock"></i><span>Open daily, 6 AM – 9 PM</span></li></ul></div>
          <div><h4>Newsletter</h4><p class="mb-4">Get exclusive deals and fishing reports.</p>
            <form class="news" id="news-form" novalidate><label class="sr-only" for="news-email">Email</label>
              <input id="news-email" type="email" placeholder="Email" autocomplete="email"><button type="submit" aria-label="Join newsletter">Join <i class="fas fa-arrow-right"></i></button></form>
            <p class="foot-badges"><span><i class="fas fa-shield-halved"></i> Licensed &amp; Insured</span><span><i class="fas fa-life-ring"></i> USCG Captains</span></p></div>
        </div>
        <div class="foot-bottom"><p>&copy; ${new Date().getFullYear()} Marina Fleet International. All rights reserved. Licensed &amp; Insured.</p>
          <button type="button" class="to-top" id="to-top" aria-label="Back to top"><i class="fas fa-arrow-up"></i></button></div>
      </div>
    </footer>`;
    const tt = $('#to-top'); tt && tt.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    const t = $('#nav-toggle'), m = $('#mobile-menu');
    t && t.addEventListener('click', () => { const o = m.classList.toggle('open'); t.setAttribute('aria-expanded', o); t.innerHTML = `<i class="fas ${o ? 'fa-xmark' : 'fa-bars'}"></i>`; });
    $$('#mobile-menu a').forEach(a => a.addEventListener('click', () => m.classList.remove('open')));
    $$('[data-logout]').forEach(b => b.addEventListener('click', () => { Auth.logout(); }));
    const nf = $('#news-form');
    nf && nf.addEventListener('submit', e => {
      e.preventDefault(); const v = $('#news-email').value.trim();
      if (!/^\S+@\S+\.\S+$/.test(v)) return toast('Please enter a valid email address.', 'error');
      const l = store.get('mf_news', []); if (!l.includes(v)) l.push(v); store.set('mf_news', l);
      $('#news-email').value = ''; toast('Subscribed. Watch your inbox for fishing reports.', 'success');
    });
  }

  // sign out everywhere when another tab logs out
  window.addEventListener('storage', e => { if (e.key === 'mf_session' && !e.newValue && document.body.hasAttribute('data-protected')) location.href = 'login.html'; });

  window.MF = { $, $$, esc, money, isoDate, fmtDate, vessel, store, toast, modal, Auth, Bookings, Live, D, pad };

  document.addEventListener('DOMContentLoaded', async () => {
    await Auth.ready();
    if (document.body.hasAttribute('data-protected') && !Auth.require()) return;
    renderLayout();
    document.dispatchEvent(new Event('mf:ready'));
  });
})();
