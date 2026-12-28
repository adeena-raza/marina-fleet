/* Login page controller */
document.addEventListener('mf:ready', () => {
  const { $, $$, esc, Auth, Live, D, toast, modal } = MF;

  // Already signed in → go straight through
  if (Auth.user()) { location.replace(Auth.safeNext()); return; }

  /* ---------- helpers ---------- */
  const setErr = (id, msg) => {
    const el = $('#' + id + '-err'), input = $('#' + id);
    if (el) el.innerHTML = msg ? `<i class="fas fa-circle-exclamation"></i>${esc(msg)}` : '';
    if (input && input.type !== 'checkbox') { input.classList.toggle('invalid', !!msg); input.setAttribute('aria-invalid', !!msg); }
  };
  const banner = (el, type, html) => { el.hidden = !html; el.className = html ? 'alert alert-' + type : ''; el.innerHTML = html ? `<i class="fas ${type === 'error' ? 'fa-circle-exclamation' : type === 'success' ? 'fa-circle-check' : 'fa-circle-info'}"></i><div>${html}</div>` : ''; };
  const busy = (btn, on, label) => { btn.disabled = on; btn.innerHTML = on ? '<span class="spinner"></span><span>Please wait…</span>' : `<span>${label}</span>`; };
  const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

  /* ---------- tabs ---------- */
  const tabs = { login: $('#tab-login'), register: $('#tab-register') };
  function show(which) {
    Object.entries(tabs).forEach(([k, t]) => { t.setAttribute('aria-selected', k === which); t.tabIndex = k === which ? 0 : -1; $('#panel-' + k).hidden = k !== which; });
    $('#auth-title').textContent = which === 'login' ? 'Member Login' : 'Create Account';
    $('#auth-sub').textContent = which === 'login' ? 'Welcome back. Please sign in to continue.' : 'Join Marina Fleet to book vessels in seconds.';
    history.replaceState(null, '', which === 'register' ? '#register' : location.pathname + location.search);
    setTimeout(() => $(which === 'login' ? '#l-email' : '#r-name').focus(), 0);
  }
  tabs.login.addEventListener('click', () => show('login'));
  tabs.register.addEventListener('click', () => show('register'));
  Object.values(tabs).forEach(t => t.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') show(t === tabs.login ? 'register' : 'login'); }));
  if (location.hash === '#register') show('register');

  /* ---------- password reveal + caps lock ---------- */
  $$('[data-toggle-pw]').forEach(b => b.addEventListener('click', () => {
    const i = $('#' + b.dataset.togglePw), show = i.type === 'password';
    i.type = show ? 'text' : 'password';
    b.innerHTML = `<i class="fas ${show ? 'fa-eye-slash' : 'fa-eye'}"></i>`;
    b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  }));
  $('#l-pw').addEventListener('keyup', e => { $('#caps').hidden = !(e.getModifierState && e.getModifierState('CapsLock')); });
  $('#l-pw').addEventListener('blur', () => { $('#caps').hidden = true; });

  /* ---------- login ---------- */
  const form = $('#login-form'), alertBox = $('#login-alert'), btn = $('#login-btn');
  $('#l-email').addEventListener('blur', e => setErr('l-email', e.target.value && !emailOk(e.target.value.trim()) ? 'Enter a valid email address.' : ''));
  ['l-email', 'l-pw'].forEach(id => $('#' + id).addEventListener('input', () => { setErr(id, ''); banner(alertBox, 'error', ''); }));

  let lockTimer;
  function lockUI() {
    clearInterval(lockTimer);
    const tick = () => {
      const left = Auth.lockLeft();
      if (!left) { clearInterval(lockTimer); btn.disabled = false; banner(alertBox, 'info', 'You can try signing in again.'); return; }
      btn.disabled = true;
      banner(alertBox, 'error', `Too many failed attempts. Try again in <b>${left}s</b>.`);
    };
    tick(); lockTimer = setInterval(tick, 1000);
  }
  if (Auth.lockLeft()) lockUI();

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('#l-email').value.trim(), pw = $('#l-pw').value;
    let bad = false;
    if (!email) { setErr('l-email', 'Email is required.'); bad = true; } else if (!emailOk(email)) { setErr('l-email', 'Enter a valid email address.'); bad = true; }
    if (!pw) { setErr('l-pw', 'Password is required.'); bad = true; }
    if (bad) { (form.querySelector('.invalid') || {}).focus?.(); return; }
    if (Auth.lockLeft()) return lockUI();

    busy(btn, true);
    const r = await Auth.login(email, pw, $('#l-remember').checked);
    if (r.ok) {
      banner(alertBox, 'success', `Welcome back, <b>${esc(r.user.name.split(' ')[0])}</b>. Redirecting…`);
      btn.innerHTML = '<span class="spinner"></span><span>Signing in…</span>';
      setTimeout(() => location.replace(Auth.safeNext()), 600);
      return;
    }
    busy(btn, false, 'Login');
    if (r.code === 'locked') return lockUI();
    banner(alertBox, 'error', `Incorrect email or password.${r.remaining <= 2 ? ` ${r.remaining} attempt${r.remaining === 1 ? '' : 's'} left.` : ''}`);
    $('#l-pw').value = ''; $('#l-pw').focus();
  });

  $('#demo-fill').addEventListener('click', () => {
    $('#l-email').value = Auth.DEMO.email; $('#l-pw').value = Auth.DEMO.password;
    setErr('l-email', ''); setErr('l-pw', ''); banner(alertBox, 'info', 'Demo credentials filled in. Press <b>Login</b>.');
    btn.focus();
  });

  /* ---------- forgot password ---------- */
  $('#forgot-btn').addEventListener('click', () => {
    const m = modal(`<div class="modal-body">
      <h3 class="serif" style="font-size:1.6rem;margin-bottom:.5rem">Reset password</h3>
      <p class="muted mb-6 text-sm">Enter your account email and we'll send you a reset link.</p>
      <form id="fp-form" novalidate>
        <div class="field"><label for="fp-email">Email Address</label>
          <input id="fp-email" type="email" class="input" placeholder="you@example.com" autocomplete="email" /><p class="err" id="fp-email-err"></p></div>
        <button class="btn btn-primary btn-block" type="submit">Send reset link</button>
      </form></div>`);
    $('#fp-email', m.el).value = $('#l-email').value;
    $('#fp-form', m.el).addEventListener('submit', async ev => {
      ev.preventDefault();
      const v = $('#fp-email', m.el).value.trim();
      if (!emailOk(v)) { $('#fp-email-err', m.el).innerHTML = '<i class="fas fa-circle-exclamation"></i>Enter a valid email address.'; return; }
      m.close();
      toast('If an account exists for that email, a reset link is on its way. (Demo: no email is sent.)', 'success', 6000);
    });
  });

  /* ---------- register ---------- */
  const rForm = $('#register-form'), rBtn = $('#reg-btn'), rAlert = $('#reg-alert');
  const score = p => { let s = 0; if (p.length >= 8) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++; return p.length ? Math.max(1, s) : 0; };
  $('#r-pw').addEventListener('input', e => {
    const s = score(e.target.value); $('#strength').dataset.s = s;
    $('#strength-txt').textContent = ['Use 8+ characters with a mix of letters, numbers and symbols.', 'Weak password', 'Fair password', 'Good password', 'Strong password'][s];
    setErr('r-pw', '');
  });
  ['r-name', 'r-email', 'r-pw2'].forEach(id => $('#' + id).addEventListener('input', () => { setErr(id, ''); banner(rAlert, 'error', ''); }));
  $('#r-terms').addEventListener('change', () => setErr('r-terms', ''));

  rForm.addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#r-name').value.trim(), email = $('#r-email').value.trim(), pw = $('#r-pw').value, pw2 = $('#r-pw2').value;
    let bad = false;
    const fail = (id, m) => { setErr(id, m); bad = true; };
    if (name.length < 2) fail('r-name', 'Please enter your full name.');
    if (!emailOk(email)) fail('r-email', 'Enter a valid email address.');
    if (pw.length < 8) fail('r-pw', 'Password must be at least 8 characters.');
    else if (score(pw) < 2) fail('r-pw', 'Add numbers, symbols or mixed case.');
    if (pw2 !== pw) fail('r-pw2', 'Passwords do not match.');
    if (!$('#r-terms').checked) fail('r-terms', 'You must accept the terms to continue.');
    if (bad) { (rForm.querySelector('.invalid') || {}).focus?.(); return; }

    busy(rBtn, true);
    const r = await Auth.register(name, email, pw);
    if (!r.ok) { busy(rBtn, false, 'Create account'); banner(rAlert, 'error', 'An account with this email already exists. <button type="button" class="text-link" id="goto-login">Log in instead</button>'); $('#goto-login').addEventListener('click', () => { $('#l-email').value = email; show('login'); }); return; }
    banner(rAlert, 'success', 'Account created. Redirecting…');
    setTimeout(() => location.replace(Auth.safeNext()), 700);
  });

  /* ---------- live panel ---------- */
  Live.on(s => {
    $('#a-wind').textContent = s.wind.toFixed(0) + ' kt';
    $('#a-wave').textContent = s.wave.toFixed(1) + ' ft';
    $('#a-temp').textContent = s.temp.toFixed(0) + '°C';
    $('#a-free').textContent = D.vessels.filter(v => s.vessels[v.id].status === 'available').length + '/' + D.vessels.length;
  });
});
