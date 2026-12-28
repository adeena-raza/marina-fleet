/* Marina Fleet — per-page controllers (login has its own file). */
document.addEventListener('mf:ready', () => {
  const { $, $$, esc, money, isoDate, fmtDate, vessel, toast, modal, Auth, Bookings, Live, D, store, pad } = MF;
  const page = document.body.dataset.page;
  const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  const clock = () => new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const seaPill = () => { const [l, c] = Live.sea(); return { l, cls: { green: 'pill-green', amber: 'pill-amber', red: 'pill-red' }[c] }; };

  /* ---------- shared: vessel card ---------- */
  function vesselCard(v) {
    const img = v.img ? `<img src="${esc(v.img)}" alt="${esc(v.name)}" loading="lazy" onerror="this.remove()">` : '';
    return `<article class="card card-hover" data-id="${v.id}">
      <div class="vessel-img">${img}<div class="ph"><i class="fas ${v.icon}"></i></div>
        <span class="badge" style="background:${v.badgeColor}">${esc(v.badge)}</span>
        <span class="live-badge"><span class="dot" data-dot></span><span data-status>…</span></span></div>
      <div class="card-pad">
        <h3 class="bold" style="font-size:1.5rem;margin-bottom:.5rem">${esc(v.name)}</h3>
        <p class="muted mb-4">${esc(v.spec)}</p>
        <div class="price mb-4">${money(v.rate)} <small>/ hour</small></div>
        <ul class="checklist mb-6">${v.features.map(f => `<li><i class="fas fa-check"></i>${esc(f)}</li>`).join('')}</ul>
        <div class="flex gap-2"><button class="btn btn-outline" style="flex:1" data-details="${v.id}">Details</button>
        <a class="btn btn-primary" href="booking.html?vessel=${v.id}">Book</a></div>
      </div></article>`;
  }
  function paintStatus(root = document) {
    $$('[data-id]', root).forEach(c => {
      const s = Live.status(c.dataset.id), d = $('[data-dot]', c), t = $('[data-status]', c);
      if (d) d.className = 'dot ' + s.cls; if (t) t.textContent = s.label;
    });
  }
  function openDetails(id) {
    const v = vessel(id), s = Live.status(id);
    const img = v.img ? `<img src="${esc(v.img)}" alt="${esc(v.name)}" style="width:100%;height:100%;object-fit:cover" onerror="this.remove()">` : '';
    const m = modal(`<div class="vessel-img" style="height:15rem">${img}<div class="ph"><i class="fas ${v.icon}"></i></div></div>
      <div class="modal-body">
        <div class="flex between center-y wrap gap-2"><h3 class="serif" style="font-size:1.75rem">${esc(v.name)}</h3><span class="pill pill-${s.key === 'available' ? 'green' : s.key === 'charter' ? 'amber' : 'red'}">${esc(s.label)}</span></div>
        <p class="muted mt-2">${esc(v.about)}</p>
        <div class="spec"><div><div class="k">Type</div><div class="v">${esc(v.typeLabel)}</div></div><div><div class="k">Length</div><div class="v">${v.length} ft</div></div><div><div class="k">Capacity</div><div class="v">${v.guests} guests</div></div></div>
        <ul class="checklist">${v.features.map(f => `<li><i class="fas fa-check"></i>${esc(f)}</li>`).join('')}</ul>
        <div class="flex between center-y wrap gap-4 mt-6"><div class="price">${money(v.rate)}<small>/ hour</small></div><a class="btn btn-primary" href="booking.html?vessel=${v.id}">Book this vessel</a></div>
      </div>`, { large: true });
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-details]'); if (b) openDetails(b.dataset.details); });

  /* ---------- live strip (home) ---------- */
  if (page === 'home') {
    Live.on(s => {
      set('lv-clock', clock()); set('lv-wind', s.wind.toFixed(0)); set('lv-wave', s.wave.toFixed(1));
      set('lv-sea', Live.sea()[0]);
      set('lv-free', D.vessels.filter(v => s.vessels[v.id].status === 'available').length); set('lv-total', D.vessels.length);
    });
    setInterval(() => set('lv-clock', clock()), 1000);
    const f = $('#featured'); f.innerHTML = D.vessels.slice(0, 3).map(vesselCard).join('');
    Live.on(() => paintStatus(f));
    // count-up stats
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return; io.unobserve(en.target);
      const el = en.target, end = +el.dataset.count, suf = el.dataset.suffix || '', t0 = performance.now();
      const step = t => { const p = Math.min(1, (t - t0) / 1200); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))).toLocaleString('en-US') + suf; if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }), { threshold: .4 });
    $$('[data-count]').forEach(n => io.observe(n));
  }

  /* ---------- fleet ---------- */
  if (page === 'fleet') {
    let filter = 'all', q = '', sort = 'featured';
    const grid = $('#fleet-grid');
    function render() {
      let list = D.vessels.filter(v => (filter === 'all' || (filter === 'avail' ? Live.state.vessels[v.id].status === 'available' : v.type === filter))
        && (!q || (v.name + ' ' + v.typeLabel + ' ' + v.spec).toLowerCase().includes(q)));
      if (sort === 'price-asc') list.sort((a, b) => a.rate - b.rate); if (sort === 'price-desc') list.sort((a, b) => b.rate - a.rate); if (sort === 'guests') list.sort((a, b) => b.guests - a.guests);
      grid.innerHTML = list.map(vesselCard).join(''); paintStatus(grid);
      $('#no-results').hidden = list.length > 0; set('count', `Showing ${list.length} of ${D.vessels.length} vessels`);
    }
    $('#chips').addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; $$('.chip').forEach(x => x.classList.toggle('on', x === c)); filter = c.dataset.f; render(); });
    $('#q').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); render(); });
    $('#sort').addEventListener('change', e => { sort = e.target.value; render(); });
    render(); Live.on(() => paintStatus(grid));
  }

  /* ---------- pricing estimator ---------- */
  if (page === 'pricing') {
    const pkg = $('#e-pkg'), g = $('#e-guests'), ad = $('#e-addons');
    pkg.innerHTML = D.packages.map(p => `<option value="${p.id}">${esc(p.name)} (${p.hours}h) — ${money(p.price)}</option>`).join('');
    ad.innerHTML = D.addons.map(a => `<label class="addon"><input type="checkbox" value="${a.id}"><i class="fas ${a.icon} text-blue"></i><span><b>${esc(a.name)}</b><br><span class="muted text-xs">${esc(a.desc)}</span></span><span class="p">${money(a.price)}${a.per === 'guest' ? ' /guest' : ''}</span></label>`).join('');
    function calc() {
      const p = D.packages.find(x => x.id === pkg.value); g.max = p.cap; if (+g.value > p.cap) g.value = p.cap;
      set('e-gv', `(${g.value} of max ${p.cap})`);
      const extras = $$('input:checked', ad).map(i => D.addons.find(a => a.id === i.value)).map(a => ({ n: a.name, c: a.per === 'guest' ? a.price * g.value : a.price }));
      $('#e-lines').innerHTML = `<div class="r"><span>${esc(p.name)} · ${p.hours}h</span><span>${money(p.price)}</span></div>` + extras.map(x => `<div class="r"><span>${esc(x.n)}</span><span>${money(x.c)}</span></div>`).join('');
      set('e-total', money(p.price + extras.reduce((s, x) => s + x.c, 0)));
    }
    [pkg, g, ad].forEach(e => e.addEventListener('input', calc)); calc();
  }

  /* ---------- faqs ---------- */
  if (page === 'faqs') {
    let cat = 'All', q = '';
    const cats = ['All', ...new Set(D.faqs.map(f => f.cat))];
    $('#faq-chips').innerHTML = cats.map(c => `<button class="chip ${c === 'All' ? 'on' : ''}" data-c="${c}">${c}</button>`).join('');
    function render() {
      const list = D.faqs.filter(f => (cat === 'All' || f.cat === cat) && (!q || (f.q + f.a).toLowerCase().includes(q)));
      $('#faq-list').innerHTML = list.map((f, i) => `<div class="faq"><button aria-expanded="false" aria-controls="fa-${i}"><span>${esc(f.q)}</span><i class="fas fa-chevron-down"></i></button><div class="ans" id="fa-${i}" hidden>${esc(f.a)}</div></div>`).join('');
      $('#faq-empty').hidden = list.length > 0;
    }
    $('#faq-list').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const wrap = b.parentElement, a = $('.ans', wrap), open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', open); a.hidden = !open; wrap.classList.toggle('open', open);
    });
    $('#faq-chips').addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; $$('#faq-chips .chip').forEach(x => x.classList.toggle('on', x === c)); cat = c.dataset.c; render(); });
    $('#faq-q').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); render(); });
    render();
  }

  /* ---------- contact ---------- */
  if (page === 'contact') {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const hrs = [[7, 20], [6, 21], [6, 21], [6, 21], [6, 21], [6, 22], [6, 22]];
    const fmt = h => (h % 12 || 12) + (h < 12 ? ' AM' : ' PM');
    function hours() {
      const d = new Date(), t = d.getDay(), h = d.getHours() + d.getMinutes() / 60, [o, c] = hrs[t], open = h >= o && h < c;
      $('#hours').innerHTML = days.map((n, i) => `<li class="${i === t ? 'today' : ''}"><span>${n}</span><span>${fmt(hrs[i][0])} – ${fmt(hrs[i][1])}</span></li>`).join('');
      const p = $('#open-pill'); p.textContent = open ? 'Open now' : 'Closed'; p.className = 'pill ' + (open ? 'pill-green' : 'pill-slate');
    }
    hours(); setInterval(hours, 60000);
    const u = Auth.user(); if (u) { $('#c-name').value = u.name; $('#c-email').value = u.email; }
    $('#c-msg').addEventListener('input', e => set('c-count', e.target.value.length + ' / 600'));
    const err = (id, m) => { $('#' + id + '-err').innerHTML = m ? `<i class="fas fa-circle-exclamation"></i>${esc(m)}` : ''; $('#' + id.replace(/-err$/, '')).classList.toggle('invalid', !!m); };
    $('#contact-form').addEventListener('submit', async e => {
      e.preventDefault();
      const n = $('#c-name').value.trim(), em = $('#c-email').value.trim(), m = $('#c-msg').value.trim(); let bad = false;
      err('c-name', n.length < 2 ? 'Please enter your name.' : ''); err('c-email', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em) ? '' : 'Enter a valid email address.'); err('c-msg', m.length < 10 ? 'Message must be at least 10 characters.' : '');
      if ($$('.invalid', e.target).length) return $('.invalid', e.target).focus();
      const b = $('#c-btn'); b.disabled = true; b.innerHTML = '<span class="spinner"></span> Sending…';
      await new Promise(r => setTimeout(r, 900));
      const all = store.get('mf_messages', []); all.push({ name: n, email: em, topic: $('#c-topic').value, message: m, at: Date.now() }); store.set('mf_messages', all);
      e.target.reset(); set('c-count', '0 / 600'); b.disabled = false; b.textContent = 'Send Message';
      toast('Thanks! Your message has been sent. We reply within one business day.', 'success', 6000);
    });
  }

  /* ---------- dashboard ---------- */
  if (page === 'dashboard') {
    const u = Auth.user(), first = u.name.split(' ')[0], h = new Date().getHours();
    set('d-hello', `${h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}, ${first}`);
    function mine() {
      const list = Bookings.mine(), today = isoDate(new Date());
      const upcoming = list.filter(b => b.status === 'confirmed' && b.date >= today);
      const done = list.filter(b => b.status === 'completed' || (b.status === 'confirmed' && b.date < today));
      const spend = list.filter(b => b.status !== 'cancelled').reduce((s, b) => s + b.total, 0);
      $('#kpis').innerHTML = [['fa-calendar-check', upcoming.length, 'Upcoming trips'], ['fa-anchor', done.reduce((s, b) => s + b.hours, 0), 'Hours at sea'], ['fa-wallet', money(spend), 'Total spent'], ['fa-star', Math.floor(spend / 10).toLocaleString(), 'Loyalty points']]
        .map(([i, n, l]) => `<div class="card kpi card-border"><div class="icon-box"><i class="fas ${i}"></i></div><div><div class="n">${n}</div><div class="l">${l}</div></div></div>`).join('');
      $('#my-bookings').innerHTML = list.length ? `<div class="table-wrap" style="box-shadow:none;border-radius:0"><table><thead><tr><th>Ref</th><th>Vessel</th><th>When</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>${list.map(b => {
        const up = b.status === 'confirmed' && b.date >= today, pc = b.status === 'cancelled' ? 'pill-red' : up ? 'pill-blue' : 'pill-green';
        return `<tr><td class="name">${b.ref}</td><td>${esc(vessel(b.vessel).name)}</td><td>${fmtDate(b.date)} · ${b.start} (${b.hours}h)</td><td>${money(b.total)}</td><td><span class="pill ${pc}">${b.status === 'confirmed' && !up ? 'completed' : b.status}</span></td><td>${up ? `<button class="btn btn-danger-outline btn-sm" data-cancel="${b.id}">Cancel</button>` : ''}</td></tr>`;
      }).join('')}</tbody></table></div>` : `<div class="empty"><i class="fas fa-calendar"></i><p class="bold">No bookings yet</p><p class="text-sm mb-4">Reserve your first vessel in minutes.</p><a href="booking.html" class="btn btn-primary">Book now</a></div>`;
    }
    mine();
    $('#my-bookings').addEventListener('click', e => {
      const b = e.target.closest('[data-cancel]'); if (!b) return;
      const m = modal(`<div class="modal-body"><h3 class="serif" style="font-size:1.5rem;margin-bottom:.5rem">Cancel this booking?</h3><p class="muted mb-6">This frees the slot for other members. This action cannot be undone.</p><div class="flex gap-2" style="justify-content:flex-end"><button class="btn btn-ghost" data-no>Keep booking</button><button class="btn btn-danger-outline" data-yes>Yes, cancel</button></div></div>`);
      $('[data-no]', m.el).onclick = m.close; $('[data-yes]', m.el).onclick = () => { Bookings.cancel(b.dataset.cancel); m.close(); mine(); toast('Booking cancelled.', 'warn'); };
    });
    const board = $('#board');
    board.innerHTML = D.vessels.map(v => `<div class="board-row" data-id="${v.id}"><span class="dot" data-dot></span><div class="t"><b>${esc(v.name)}</b><span>${esc(v.typeLabel)} · ${v.guests} guests · ${money(v.rate)}/h</span></div><span class="pill" data-pill></span><a class="btn btn-outline btn-sm" href="booking.html?vessel=${v.id}">Book</a></div>`).join('');
    Live.on(s => {
      $$('[data-id]', board).forEach(r => { const st = Live.status(r.dataset.id); $('[data-dot]', r).className = 'dot ' + st.cls; const p = $('[data-pill]', r); p.textContent = st.label; p.className = 'pill ' + (st.key === 'available' ? 'pill-green' : st.key === 'charter' ? 'pill-amber' : 'pill-red'); });
      set('d-clock', clock()); set('d-wind', s.wind.toFixed(0) + ' kt'); set('d-gust', s.gust.toFixed(0) + ' kt'); set('d-wave', s.wave.toFixed(1) + ' ft');
      set('d-temp', s.temp.toFixed(1) + '°C'); set('d-vis', s.vis.toFixed(1) + ' nm'); set('d-tide', s.tide);
      const p = seaPill(); const sp = $('#d-sea'); sp.textContent = p.l; sp.className = 'pill ' + p.cls;
      $('#feed').innerHTML = s.feed.map(f => `<li><i class="fas ${f.icon}"></i><span>${esc(f.text)}</span><time>${Live.ago(f.at)}</time></li>`).join('');
    });
    setInterval(() => set('d-clock', clock()), 1000);
  }

  /* ---------- booking ---------- */
  if (page === 'booking') {
    const u = Auth.user(), qs = new URLSearchParams(location.search);
    const sel = $('#b-vessel'), date = $('#b-date'), hrs = $('#b-hours'), guests = $('#b-guests'), slots = $('#b-slots');
    let start = null;
    sel.innerHTML = D.vessels.map(v => `<option value="${v.id}">${esc(v.name)} — ${money(v.rate)}/h · up to ${v.guests} guests</option>`).join('');
    if (vessel(qs.get('vessel'))) sel.value = qs.get('vessel');
    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    date.min = isoDate(new Date()); date.value = isoDate(tomorrow);
    $('#b-addons').innerHTML = D.addons.map(a => `<label class="addon"><input type="checkbox" value="${a.id}"><i class="fas ${a.icon} text-blue"></i><span><b>${esc(a.name)}</b><br><span class="muted text-xs">${esc(a.desc)}</span></span><span class="p">${money(a.price)}${a.per === 'guest' ? ' /guest' : ''}</span></label>`).join('');
    hrs.innerHTML = [2, 3, 4, 5, 6, 8, 10].map(h => `<option value="${h}" ${h === 4 ? 'selected' : ''}>${h} hours</option>`).join('');
    const err = (id, m) => { $('#' + id + '-err').innerHTML = m ? `<i class="fas fa-circle-exclamation"></i>${esc(m)}` : ''; };

    function drawSlots() {
      const v = vessel(sel.value), h = +hrs.value, busy = Bookings.busy(v.id, date.value);
      const isToday = date.value === isoDate(new Date()), nowH = new Date().getHours();
      slots.innerHTML = D.slots.map(s => {
        const sh = parseInt(s, 10); let dis = isToday && sh <= nowH || sh + h > 21;
        for (let x = sh; x < sh + h; x++) if (busy.has(x)) dis = true;
        return `<button type="button" class="slot ${start === s ? 'sel' : ''}" role="radio" aria-checked="${start === s}" data-s="${s}" ${dis ? 'disabled' : ''}>${s}</button>`;
      }).join('');
      if (start && $(`[data-s="${start}"]`, slots).disabled) start = null, drawSlots();
      const free = $$('.slot:not(:disabled)', slots).length;
      set('b-slotnote', free ? `· ${free} open` : '· fully booked, try another day');
      const st = Live.status(v.id); set('b-vstat', `Right now: ${st.label}`);
      guests.max = v.guests; set('b-cap', `(max ${v.guests})`); if (+guests.value > v.guests) guests.value = v.guests;
    }
    function summary() {
      const v = vessel(sel.value), g = Math.max(1, +guests.value || 1), p = Bookings.price(v.id, +hrs.value, g, $$('#b-addons input:checked').map(i => i.value));
      $('#b-sum').innerHTML = `<div class="r"><span>Vessel</span><b>${esc(v.name)}</b></div><div class="r"><span>Date</span><b>${date.value ? fmtDate(date.value) : '–'}</b></div><div class="r"><span>Time</span><b>${start ? start + ' → ' + pad((parseInt(start, 10) + +hrs.value) % 24) + ':00' : 'Choose a slot'}</b></div><div class="r"><span>Guests</span><b>${g}</b></div><hr style="border:0;border-top:1px solid var(--slate-200);margin:.6rem 0">
        <div class="r"><span>${money(v.rate)} × ${hrs.value}h</span><span>${money(p.base)}</span></div>${p.extras.map(x => `<div class="r"><span>${esc(x.name)}</span><span>${money(x.cost)}</span></div>`).join('')}<div class="r"><span>Tax (${D.taxRate * 100}%)</span><span>${money(p.tax)}</span></div><div class="r total"><span>Total</span><span>${money(p.total)}</span></div>`;
      return p;
    }
    slots.addEventListener('click', e => { const b = e.target.closest('.slot'); if (!b || b.disabled) return; start = b.dataset.s; err('b-slot', ''); drawSlots(); summary(); });
    [sel, date, hrs].forEach(e => e.addEventListener('change', () => { drawSlots(); summary(); err('b-date', ''); }));
    guests.addEventListener('input', summary); $('#b-addons').addEventListener('change', summary);
    drawSlots(); summary(); Live.on(() => set('b-vstat', `Right now: ${Live.status(sel.value).label}`));

    $('#b-confirm').addEventListener('click', async () => {
      const v = vessel(sel.value), g = +guests.value; let bad = false;
      if (!date.value || date.value < isoDate(new Date())) { err('b-date', 'Choose a valid date.'); bad = true; }
      if (!start) { err('b-slot', 'Please choose a start time.'); bad = true; }
      if (!g || g < 1 || g > v.guests) { err('b-guests', `Guests must be between 1 and ${v.guests}.`); bad = true; } else err('b-guests', '');
      if (bad) return toast('Please fix the highlighted fields.', 'error');
      const busy = Bookings.busy(v.id, date.value), sh = parseInt(start, 10);
      for (let x = sh; x < sh + +hrs.value; x++) if (busy.has(x)) { drawSlots(); return toast('Sorry, that slot was just taken. Please pick another.', 'error'); }
      const btn = $('#b-confirm'); btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Confirming…';
      await new Promise(r => setTimeout(r, 1000));
      const p = summary(), b = { id: 'b' + Date.now(), ref: Bookings.ref(), email: u.email, vessel: v.id, date: date.value, start, hours: +hrs.value, guests: g, addons: $$('#b-addons input:checked').map(i => i.value), notes: $('#b-notes').value.trim(), total: p.total, status: 'confirmed', created: Date.now() };
      Bookings.add(b);
      $('#book-wrap').innerHTML = `<div class="card card-pad card-border center" style="grid-column:1/-1;max-width:34rem;margin:0 auto;padding:2.5rem"><div class="success-ring"><i class="fas fa-check"></i></div>
        <h2 class="serif bold" style="font-size:1.9rem">You're booked!</h2><p class="muted mt-2">Reference <b class="text-blue">${b.ref}</b></p>
        <div class="summary mt-6" style="text-align:left"><div class="r"><span>Vessel</span><b>${esc(v.name)}</b></div><div class="r"><span>When</span><b>${fmtDate(b.date)}, ${b.start}</b></div><div class="r"><span>Duration</span><b>${b.hours} hours</b></div><div class="r"><span>Guests</span><b>${b.guests}</b></div><div class="r total"><span>Total</span><span>${money(b.total)}</span></div></div>
        <div class="flex gap-2 mt-6" style="justify-content:center;flex-wrap:wrap"><a href="dashboard.html" class="btn btn-primary">Go to dashboard</a><a href="booking.html" class="btn btn-outline">Book another</a></div></div>`;
      window.scrollTo({ top: 0, behavior: 'smooth' }); toast('Booking confirmed.', 'success');
    });
  }
});
