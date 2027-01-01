/* ============== HACKTRAIL ACCOUNTS ==============
   Sign in with email + password, a 6-digit email code, or a magic link;
   create an account; forgot / reset password; profile settings.
   Everything runs through Supabase Auth (config.js). If config.js is empty
   the site works as before and these buttons explain that sign-in is off. */

const CFG = window.HACKTRAIL_CONFIG || {};
const AUTH = { enabled: !!(CFG.supabaseUrl && CFG.supabaseAnonKey), client: null, user: null, profile: null, otpEmail: null, recovering: false };
const SITE_HOME = location.origin + location.pathname;

const STATES_FOR_PROFILE = ["","Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal","Delhi","Jammu & Kashmir","Ladakh","Chandigarh","Puducherry"];
const INTERESTS = ["AI/ML","Web3","Fintech","Sustainability","Space","General"];

function $(id){ return document.getElementById(id); }
function h(v){ return String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function initials(){
  const n = (AUTH.profile && AUTH.profile.full_name) || (AUTH.user && AUTH.user.email) || '?';
  return n.split(/[\s@._-]+/).filter(Boolean).slice(0,2).map(w => w[0].toUpperCase()).join('') || '?';
}
function friendlyError(err){
  const m = String(err && (err.message || err) || '');
  if(/invalid login credentials/i.test(m)) return "That email and password don't match. Try again, or use an email code.";
  if(/email not confirmed/i.test(m)) return "Confirm your email first. Check your inbox for the link we sent when you signed up.";
  if(/user already registered/i.test(m)) return "There's already an account with this email. Sign in instead, or reset the password.";
  if(/rate limit|too many|security purposes/i.test(m)) return "Too many tries. Wait a minute and try again.";
  if(/token has expired|otp.*(expired|invalid)|invalid.*otp/i.test(m)) return "That code is wrong or expired. Ask for a new one.";
  if(/password should be at least|weak password/i.test(m)) return "Use a longer password: at least 8 characters.";
  if(/same.*password/i.test(m)) return "Pick a password you haven't used here before.";
  return m || "Something went wrong. Try again.";
}

/* ---------- modal plumbing ---------- */
function ensureModals(){
  if($('authModal')) return;
  document.body.insertAdjacentHTML('beforeend', `
    <div class="ht-modal" id="authModal" role="dialog" aria-modal="true" aria-labelledby="authTitle">
      <div class="ht-dialog"><button class="ht-close" aria-label="Close" onclick="closeModal('authModal')">✕</button><div id="authView"></div></div>
    </div>
    <div class="ht-modal" id="profileModal" role="dialog" aria-modal="true" aria-labelledby="profileTitle">
      <div class="ht-dialog wide"><button class="ht-close" aria-label="Close" onclick="closeModal('profileModal')">✕</button><div id="profileView"></div></div>
    </div>`);
  ['authModal','profileModal'].forEach(id => $(id).addEventListener('click', e => { if(e.target.id === id && !AUTH.recovering) closeModal(id); }));
  document.addEventListener('keydown', e => { if(e.key === 'Escape'){ if(!AUTH.recovering) closeModal('authModal'); closeModal('profileModal'); } });
}
function openModal(id){ ensureModals(); $(id).classList.add('open'); document.documentElement.style.overflow = 'hidden'; }
function closeModal(id){ const m = $(id); if(m) m.classList.remove('open'); if(!document.querySelector('.ht-modal.open')) document.documentElement.style.overflow = ''; }
function setMsg(text, kind){ const m = document.querySelector('.ht-modal.open .ht-msg') || $('notifyStatus'); if(m){ m.textContent = text || ''; m.className = 'ht-msg' + (kind ? ' ' + kind : ''); } }
function busy(btn, on, label){ if(!btn) return; btn.disabled = on; if(label) btn.dataset.label = btn.dataset.label || btn.textContent; btn.textContent = on ? (label || 'Please wait…') : (btn.dataset.label || btn.textContent); }

function pwField(id, placeholder, autocomplete){
  return `<div class="pw-wrap"><input type="password" id="${id}" placeholder="${placeholder}" autocomplete="${autocomplete}" minlength="8" required>
    <button type="button" onclick="const i=document.getElementById('${id}'); i.type=i.type==='password'?'text':'password'; this.textContent=i.type==='password'?'SHOW':'HIDE';">SHOW</button></div>`;
}
function pwStrength(v){
  let s = 0; if(v.length >= 8) s++; if(v.length >= 12) s++; if(/[A-Z]/.test(v) && /[a-z]/.test(v)) s++; if(/\d/.test(v)) s++; if(/[^A-Za-z0-9]/.test(v)) s++;
  return Math.min(s, 4);
}
function bindMeter(inputId, meterId){
  const i = $(inputId), m = $(meterId); if(!i || !m) return;
  i.addEventListener('input', () => { const s = pwStrength(i.value); m.style.width = (s*25) + '%'; m.style.background = ['#D9705A','#D9705A','#E0B45A','#7FCB92','#7FCB92'][s]; });
}

/* ---------- auth views ---------- */
function showAuth(view, opts = {}){
  openModal('authModal');
  const v = $('authView');
  const email = opts.email || (AUTH.otpEmail || '');
  const views = {
    signin: `
      <h3 id="authTitle">Welcome back</h3><p class="sub">Sign in to sync saved events and get deadline reminders.</p>
      <form class="ht-form" onsubmit="event.preventDefault(); doSignIn(this)">
        <div><label for="siEmail">Email</label><input type="email" id="siEmail" autocomplete="email" required value="${h(email)}"></div>
        <div><label for="siPass">Password</label>${pwField('siPass','Your password','current-password')}</div>
        <button class="btn btn-gold" type="submit">Sign in</button>
        <div class="ht-links"><button type="button" class="linkish" onclick="showAuth('forgot',{email:document.getElementById('siEmail').value})">Forgot password?</button>
          <button type="button" class="linkish" onclick="showAuth('signup',{email:document.getElementById('siEmail').value})">Create an account</button></div>
        <div class="ht-divider">OR</div>
        <button type="button" class="btn" onclick="showAuth('otp',{email:document.getElementById('siEmail').value})">Email me a one-time code</button>
        <div class="ht-msg" id="authMsg" aria-live="polite"></div>
      </form>`,
    signup: `
      <h3 id="authTitle">Create your HackTrail account</h3><p class="sub">Free. Keep saved events on every device and get reminders before deadlines.</p>
      <form class="ht-form" onsubmit="event.preventDefault(); doSignUp(this)">
        <div><label for="suName">Your name</label><input type="text" id="suName" autocomplete="name" maxlength="80" required></div>
        <div><label for="suEmail">Email</label><input type="email" id="suEmail" autocomplete="email" required value="${h(email)}"></div>
        <div><label for="suPass">Password</label>${pwField('suPass','At least 8 characters','new-password')}<div class="pw-meter"><i id="suMeter"></i></div></div>
        <div><label for="suPass2">Confirm password</label>${pwField('suPass2','Type it again','new-password')}</div>
        <button class="btn btn-gold" type="submit">Create account</button>
        <div class="ht-links"><span></span><button type="button" class="linkish" onclick="showAuth('signin',{email:document.getElementById('suEmail').value})">I already have an account</button></div>
        <div class="ht-msg" id="authMsg" aria-live="polite"></div>
      </form>`,
    otp: `
      <h3 id="authTitle">Sign in with an email code</h3><p class="sub">No password needed. We'll email you a 6-digit code (and a one-tap link).</p>
      <form class="ht-form" onsubmit="event.preventDefault(); doSendOtp(this)">
        <div><label for="otpEmail">Email</label><input type="email" id="otpEmail" autocomplete="email" required value="${h(email)}"></div>
        <button class="btn btn-gold" type="submit">Send code</button>
        <div class="ht-links"><button type="button" class="linkish" onclick="showAuth('signin',{email:document.getElementById('otpEmail').value})">Use my password instead</button></div>
        <div class="ht-msg" id="authMsg" aria-live="polite"></div>
      </form>`,
    otpVerify: `
      <h3 id="authTitle">Enter your code</h3><p class="sub">We sent a 6-digit code to <b>${h(email)}</b>. It works for a few minutes. You can also tap the link in that email.</p>
      <form class="ht-form" onsubmit="event.preventDefault(); doVerifyOtp(this)">
        <div class="otp-boxes">${[0,1,2,3,4,5].map(i => `<input inputmode="numeric" maxlength="1" aria-label="Digit ${i+1}" class="otp-d" autocomplete="${i===0?'one-time-code':'off'}">`).join('')}</div>
        <button class="btn btn-gold" type="submit">Verify and sign in</button>
        <div class="ht-links"><button type="button" class="linkish" id="resendBtn" onclick="doSendOtp(null, true)">Send a new code</button>
          <button type="button" class="linkish" onclick="showAuth('otp')">Change email</button></div>
        <div class="ht-msg" id="authMsg" aria-live="polite"></div>
      </form>`,
    forgot: `
      <h3 id="authTitle">Reset your password</h3><p class="sub">Enter your account email and we'll send a link to set a new password.</p>
      <form class="ht-form" onsubmit="event.preventDefault(); doForgot(this)">
        <div><label for="fpEmail">Email</label><input type="email" id="fpEmail" autocomplete="email" required value="${h(email)}"></div>
        <button class="btn btn-gold" type="submit">Send reset link</button>
        <div class="ht-links"><button type="button" class="linkish" onclick="showAuth('signin',{email:document.getElementById('fpEmail').value})">Back to sign in</button></div>
        <div class="ht-msg" id="authMsg" aria-live="polite"></div>
      </form>`,
    reset: `
      <h3 id="authTitle">Set a new password</h3><p class="sub">Choose a new password for ${h(AUTH.user ? AUTH.user.email : 'your account')}.</p>
      <form class="ht-form" onsubmit="event.preventDefault(); doSetPassword(this)">
        <div><label for="rpPass">New password</label>${pwField('rpPass','At least 8 characters','new-password')}<div class="pw-meter"><i id="rpMeter"></i></div></div>
        <div><label for="rpPass2">Confirm new password</label>${pwField('rpPass2','Type it again','new-password')}</div>
        <button class="btn btn-gold" type="submit">Save new password</button>
        <div class="ht-msg" id="authMsg" aria-live="polite"></div>
      </form>`,
    checkInbox: `
      <h3 id="authTitle">Check your inbox</h3><p class="sub">${h(opts.text || 'We sent you an email.')}</p>
      <button class="btn" onclick="showAuth('signin',{email:'${h(email).replace(/'/g,'')}'})">Back to sign in</button>`
  };
  v.innerHTML = views[view] || views.signin;
  bindMeter('suPass','suMeter'); bindMeter('rpPass','rpMeter');
  if(view === 'otpVerify') wireOtpBoxes();
  const first = v.querySelector('input:not([value]), input[value=""]') || v.querySelector('input');
  if(first) setTimeout(() => first.focus(), 50);
}

function wireOtpBoxes(){
  const boxes = [...document.querySelectorAll('.otp-d')];
  boxes.forEach((b, i) => {
    b.addEventListener('input', () => { b.value = b.value.replace(/\D/g,'').slice(-1); if(b.value && boxes[i+1]) boxes[i+1].focus(); if(boxes.every(x => x.value)) b.form.requestSubmit(); });
    b.addEventListener('keydown', e => { if(e.key === 'Backspace' && !b.value && boxes[i-1]) boxes[i-1].focus(); });
    b.addEventListener('paste', e => {
      const digits = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g,'').slice(0,6);
      if(!digits) return; e.preventDefault();
      digits.split('').forEach((d, j) => { if(boxes[j]) boxes[j].value = d; });
      (boxes[digits.length] || boxes[5]).focus();
      if(digits.length === 6) b.form.requestSubmit();
    });
  });
}

function notReady(){
  if(AUTH.enabled && AUTH.client) return false;
  setMsg(AUTH.enabled ? "Sign-in is still loading. Try again in a second." : "Sign-in isn't switched on for this site yet. Your saved events are kept in this browser for now.", 'err');
  return true;
}

async function doSignIn(form){
  if(notReady()) return;
  const btn = form.querySelector('button[type=submit]'); busy(btn, true, 'Signing in…'); setMsg('');
  const { error } = await AUTH.client.auth.signInWithPassword({ email: $('siEmail').value.trim(), password: $('siPass').value });
  busy(btn, false);
  if(error) return setMsg(friendlyError(error), 'err');
  closeModal('authModal');
}
async function doSignUp(form){
  if(notReady()) return;
  const p1 = $('suPass').value, p2 = $('suPass2').value;
  if(p1.length < 8) return setMsg("Use at least 8 characters for your password.", 'err');
  if(p1 !== p2) return setMsg("The two passwords don't match.", 'err');
  const btn = form.querySelector('button[type=submit]'); busy(btn, true, 'Creating…'); setMsg('');
  const email = $('suEmail').value.trim();
  const { data, error } = await AUTH.client.auth.signUp({ email, password: p1, options: { emailRedirectTo: SITE_HOME, data: { full_name: $('suName').value.trim().slice(0,80) } } });
  busy(btn, false);
  if(error) return setMsg(friendlyError(error), 'err');
  if(data && data.session){ closeModal('authModal'); return; }
  showAuth('checkInbox', { email, text: `We sent a confirmation link to ${email}. Tap it to finish creating your account, then sign in.` });
}
async function doSendOtp(form, resend){
  if(notReady()) return;
  const email = resend ? AUTH.otpEmail : $('otpEmail').value.trim();
  if(!email) return showAuth('otp');
  const btn = resend ? $('resendBtn') : form.querySelector('button[type=submit]');
  busy(btn, true, resend ? 'Sending…' : 'Sending code…'); setMsg('');
  const { error } = await AUTH.client.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: SITE_HOME } });
  busy(btn, false);
  if(error) return setMsg(friendlyError(error), 'err');
  AUTH.otpEmail = email;
  if(resend){ setMsg('New code sent.', 'ok'); cooldown(btn, 60); return; }
  showAuth('otpVerify', { email });
}
function cooldown(btn, secs){
  if(!btn) return; btn.disabled = true; const label = 'Send a new code';
  const t = setInterval(() => { secs--; btn.textContent = secs > 0 ? `Send a new code (${secs}s)` : label; if(secs <= 0){ clearInterval(t); btn.disabled = false; } }, 1000);
}
async function doVerifyOtp(form){
  if(notReady()) return;
  const token = [...document.querySelectorAll('.otp-d')].map(b => b.value).join('');
  if(token.length !== 6) return setMsg('Enter all 6 digits.', 'err');
  const btn = form.querySelector('button[type=submit]'); busy(btn, true, 'Checking…'); setMsg('');
  const { error } = await AUTH.client.auth.verifyOtp({ email: AUTH.otpEmail, token, type: 'email' });
  busy(btn, false);
  if(error){ document.querySelectorAll('.otp-d').forEach(b => b.value = ''); document.querySelector('.otp-d').focus(); return setMsg(friendlyError(error), 'err'); }
  closeModal('authModal');
}
async function doForgot(form){
  if(notReady()) return;
  const email = $('fpEmail').value.trim();
  const btn = form.querySelector('button[type=submit]'); busy(btn, true, 'Sending…'); setMsg('');
  const { error } = await AUTH.client.auth.resetPasswordForEmail(email, { redirectTo: SITE_HOME + '?reset=1' });
  busy(btn, false);
  if(error) return setMsg(friendlyError(error), 'err');
  // Same message whether or not the email has an account, so the form
  // can't be used to check who's signed up.
  showAuth('checkInbox', { email, text: `If ${email} has a HackTrail account, a reset link is on its way. Open it on this device to set a new password.` });
}
async function doSetPassword(form){
  if(notReady()) return;
  const p1 = $('rpPass').value, p2 = $('rpPass2').value;
  if(p1.length < 8) return setMsg("Use at least 8 characters.", 'err');
  if(p1 !== p2) return setMsg("The two passwords don't match.", 'err');
  const btn = form.querySelector('button[type=submit]'); busy(btn, true, 'Saving…'); setMsg('');
  const { error } = await AUTH.client.auth.updateUser({ password: p1 });
  busy(btn, false);
  if(error) return setMsg(friendlyError(error), 'err');
  AUTH.recovering = false;
  const u = new URL(location.href); u.searchParams.delete('reset'); history.replaceState(null, '', u.pathname + u.search + u.hash);
  $('authView').innerHTML = `<h3>Password updated</h3><p class="sub">You're signed in with your new password.</p><button class="btn btn-gold" onclick="closeModal('authModal')">Continue</button>`;
}

/* ---------- profile settings ---------- */
function showProfile(tab){
  if(!AUTH.user) return showAuth('signin');
  openModal('profileModal');
  tab = tab || 'profile';
  const p = AUTH.profile || {};
  const savedCount = (typeof SAVED !== 'undefined') ? SAVED.size : 0;
  const soon = (typeof SAVED !== 'undefined') ? [...SAVED.values()].filter(e => { const d = daysUntil(e.regDeadline); return d !== null && d >= 0 && d <= 7; }).length : 0;
  const since = AUTH.user.created_at ? new Date(AUTH.user.created_at).toLocaleDateString('en-IN', {month:'short', year:'numeric'}) : '';
  const interests = new Set(p.interests || []);
  const tabs = `<div class="ht-tabs">${[['profile','Profile'],['emails','Emails'],['security','Password & account']].map(([k,l]) => `<button class="${k===tab?'on':''}" onclick="showProfile('${k}')">${l}</button>`).join('')}</div>`;
  const head = `<div class="profile-head"><div class="avatar">${h(initials())}</div><div><div class="nm" id="profileTitle">${h(p.full_name || 'Your profile')}</div><div class="em">${h(AUTH.user.email)}${since ? ' · joined ' + h(since) : ''}</div></div></div>`;
  let body = '';
  if(tab === 'profile'){
    body = `
      <div class="stat-mini"><div><b>${savedCount}</b><span>Saved</span></div><div><b>${soon}</b><span>Closing this week</span></div><div><b>${p.reminders_enabled ? 'On' : 'Off'}</b><span>Reminders</span></div></div>
      <form class="ht-form" onsubmit="event.preventDefault(); saveProfileForm(this)">
        <div class="row2">
          <div><label for="pfName">Full name</label><input type="text" id="pfName" maxlength="80" value="${h(p.full_name)}" autocomplete="name"></div>
          <div><label for="pfCollege">College</label><input type="text" id="pfCollege" maxlength="120" value="${h(p.college)}" placeholder="e.g. Rajalakshmi Engineering College"></div>
        </div>
        <div class="row2">
          <div><label for="pfCity">City</label><input type="text" id="pfCity" maxlength="60" value="${h(p.city)}" autocomplete="address-level2"></div>
          <div><label for="pfState">State</label><select id="pfState">${STATES_FOR_PROFILE.map(s => `<option value="${h(s)}" ${s===(p.home_state||'')?'selected':''}>${s || 'Choose…'}</option>`).join('')}</select></div>
        </div>
        <div class="row2">
          <div><label for="pfYear">Graduation year</label><input type="number" id="pfYear" min="2020" max="2040" value="${h(p.grad_year || '')}"></div>
          <div><label for="pfMode">I prefer</label><select id="pfMode">${[['','Online + offline'],['Online','Online events'],['Offline','In-person events']].map(([v,l]) => `<option value="${v}" ${v===(p.preferred_mode||'')?'selected':''}>${l}</option>`).join('')}</select></div>
        </div>
        <div><label>Interests</label><div class="chips">${INTERESTS.map(i => `<label><input type="checkbox" class="pfInt" value="${h(i)}" ${interests.has(i)?'checked':''}> ${h(i)}</label>`).join('')}</div></div>
        <div><label for="pfLinks">GitHub or portfolio link</label><input type="text" id="pfLinks" maxlength="200" value="${h(p.website)}" placeholder="https://github.com/you"></div>
        <button class="btn btn-gold" type="submit">Save profile</button>
        <button class="btn" type="button" onclick="applyProfileFilters()">Show events for my state and interests</button>
        <div class="ht-msg" id="profileMsg" aria-live="polite"></div>
      </form>`;
  } else if(tab === 'emails'){
    const digest = [p.digest_state, p.digest_category, p.digest_level].filter(x => x && !/^All /.test(x)).join(' · ') || 'all of India, every category';
    body = `
      <form class="ht-form" onsubmit="event.preventDefault()">
        <label class="check"><input type="checkbox" ${p.reminders_enabled?'checked':''} onchange="updateProfile({reminders_enabled:this.checked})"> Deadline reminders: an email 3 days and 1 day before a saved event closes</label>
        <label class="check"><input type="checkbox" ${p.digest_enabled?'checked':''} onchange="updateProfile({digest_enabled:this.checked})"> Monday email with new events for: ${h(digest)}</label>
        <button class="btn" type="button" onclick="useFiltersForDigest()">Use the filters on the page for my Monday email</button>
        <div class="fine" style="font-size:11.5px; color:var(--muted2); line-height:1.6;">Both start off. Every email has a one-click unsubscribe link.</div>
        <div class="ht-msg" id="profileMsg" aria-live="polite"></div>
      </form>`;
  } else {
    body = `
      <form class="ht-form" onsubmit="event.preventDefault(); changePassword(this)">
        <div><label for="cpPass">New password</label>${pwField('cpPass','At least 8 characters','new-password')}<div class="pw-meter"><i id="cpMeter"></i></div></div>
        <div><label for="cpPass2">Confirm new password</label>${pwField('cpPass2','Type it again','new-password')}</div>
        <button class="btn btn-gold" type="submit">Change password</button>
        <div class="ht-msg" id="profileMsg" aria-live="polite"></div>
      </form>
      <div class="ht-form" style="margin-top:16px;">
        <button class="btn" type="button" onclick="signOut()">Sign out</button>
        <div class="danger-zone"><div style="font-size:13px; margin-bottom:10px;">Delete your account, saved events and email settings. This can't be undone.</div>
          <button class="btn" type="button" onclick="deleteAccount()">Delete my account</button></div>
      </div>`;
  }
  $('profileView').innerHTML = head + tabs + body;
  bindMeter('cpPass','cpMeter');
}

async function saveProfileForm(form){
  const site = $('pfLinks').value.trim();
  if(site && !/^https:\/\/[^\s]+$/i.test(site)) return setMsg('Links need to start with https://', 'err');
  const yr = parseInt($('pfYear').value, 10);
  await updateProfile({
    full_name: $('pfName').value.trim().slice(0,80) || null,
    college: $('pfCollege').value.trim().slice(0,120) || null,
    city: $('pfCity').value.trim().slice(0,60) || null,
    home_state: $('pfState').value || null,
    grad_year: (yr >= 2020 && yr <= 2040) ? yr : null,
    preferred_mode: $('pfMode').value || null,
    interests: [...document.querySelectorAll('.pfInt:checked')].map(i => i.value),
    website: site || null
  }, 'Profile saved.');
  showProfile('profile'); setMsg('Profile saved.', 'ok');
}

function applyProfileFilters(){
  const p = AUTH.profile || {};
  if(p.home_state){ const sel = $('stateSelect'); sel.value = p.home_state; activeState = p.home_state; }
  if(p.preferred_mode) $('modeSelect').value = p.preferred_mode;
  if(p.interests && p.interests.length === 1) $('categorySelect').value = p.interests[0];
  closeModal('profileModal'); render();
  $('stateTitle').scrollIntoView({behavior:'smooth', block:'start'});
}

async function changePassword(form){
  const p1 = $('cpPass').value, p2 = $('cpPass2').value;
  if(p1.length < 8) return setMsg("Use at least 8 characters.", 'err');
  if(p1 !== p2) return setMsg("The two passwords don't match.", 'err');
  const btn = form.querySelector('button[type=submit]'); busy(btn, true, 'Saving…');
  const { error } = await AUTH.client.auth.updateUser({ password: p1 });
  busy(btn, false);
  if(error) return setMsg(friendlyError(error), 'err');
  form.reset(); setMsg('Password changed.', 'ok');
}

async function deleteAccount(){
  if(!confirm('Delete your HackTrail account and everything saved in it? This cannot be undone.')) return;
  const { error } = await AUTH.client.rpc('delete_my_account');
  if(error) return setMsg("Couldn't delete the account right now. Try again later.", 'err');
  await AUTH.client.auth.signOut();
  closeModal('profileModal');
  $('notifyStatus').textContent = 'Your account was deleted.';
}

async function updateProfile(patch, okText){
  const { data, error } = await AUTH.client.from('profiles').update({...patch, updated_at: new Date().toISOString()}).eq('id', AUTH.user.id).select().maybeSingle();
  if(error){ setMsg("Couldn't save that. Try again.", 'err'); console.warn(error); return false; }
  AUTH.profile = data || {...AUTH.profile, ...patch};
  setMsg(okText || (patch.reminders_enabled === true ? "Reminders on. You'll get an email 3 days and 1 day before each saved deadline." : patch.digest_enabled === true ? "Monday email on." : "Saved."), 'ok');
  renderAccount();
  return true;
}
function useFiltersForDigest(){
  updateProfile({ digest_state: activeState, digest_category: $('categorySelect').value, digest_level: $('levelSelect').value }).then(ok => ok && showProfile('emails'));
}
async function signOut(){
  await AUTH.client.auth.signOut();
  closeModal('profileModal');
  $('notifyStatus').textContent = "Signed out. Saved events stay in this browser.";
}

/* ---------- page widgets (nav button + account box) ---------- */
function renderAccount(){
  const nav = $('navAccountBtn'), body = $('accountBody');
  if(nav){
    if(AUTH.user){ nav.className = 'nav-account'; nav.innerHTML = `<span class="avatar">${h(initials())}</span><span class="nm">${h((AUTH.profile && AUTH.profile.full_name || '').split(' ')[0] || 'Profile')}</span>`; nav.onclick = () => showProfile(); }
    else { nav.className = 'nav-account signed-out'; nav.textContent = 'Sign in'; nav.onclick = () => showAuth('signin'); }
  }
  if(!body) return;
  if(!AUTH.user){
    body.innerHTML = `<div class="row"><button class="btn btn-gold" onclick="showAuth('signin')">Sign in</button><button class="btn" onclick="showAuth('signup')">Create free account</button></div>
      <div class="fine">Password, one-time email code, or magic link. We only email you if you turn reminders on.</div>`;
    return;
  }
  const p = AUTH.profile || {};
  body.innerHTML = `
    <div class="who">Signed in as ${h(p.full_name || AUTH.user.email)}</div>
    <label class="check"><input type="checkbox" id="remToggle" ${p.reminders_enabled?'checked':''} onchange="updateProfile({reminders_enabled:this.checked})"> Email me 3 days and 1 day before a saved event's deadline</label>
    <div class="row"><button class="btn" onclick="showProfile()">Profile settings</button><button class="btn btn-ghost" onclick="signOut()">Sign out</button></div>`;
}

function loadScript(src){
  return new Promise((resolve, reject) => {
    const el = document.createElement('script'); el.src = src; el.onload = resolve; el.onerror = () => reject(new Error('failed to load ' + src));
    document.head.appendChild(el);
  });
}

async function initAuth(){
  renderAccount();
  if(!AUTH.enabled) return;
  try{
    await loadScript('vendor/supabase-2.121.0.js');
    AUTH.client = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'pkce' } });
    AUTH.client.auth.onAuthStateChange((event, session) => {
      if(event === 'PASSWORD_RECOVERY'){ AUTH.recovering = true; AUTH.user = session && session.user; showAuth('reset'); }
      setTimeout(() => onSession(session), 0);
    });
    const { data } = await AUTH.client.auth.getSession();
    await onSession(data.session);
    if(new URLSearchParams(location.search).get('reset') === '1' && data.session && !AUTH.recovering){ AUTH.recovering = true; showAuth('reset'); }
  }catch(err){
    console.warn('Account service unavailable', err);
    const b = $('accountBody'); if(b) b.innerHTML = `<div class="fine">Sign-in is unavailable right now. Your saved events are still kept in this browser.</div>`;
  }
}

let lastUserId = null;
async function onSession(session){
  AUTH.user = session ? session.user : null;
  if(!AUTH.user){ AUTH.profile = null; lastUserId = null; renderAccount(); return; }
  if(lastUserId === AUTH.user.id){ renderAccount(); return; }
  lastUserId = AUTH.user.id;
  if(/[?&]code=/.test(location.search)){
    const u = new URL(location.href); u.searchParams.delete('code'); history.replaceState(null, '', u.pathname + u.search + u.hash);
  }
  const { data: prof } = await AUTH.client.from('profiles').select('*').eq('id', AUTH.user.id).maybeSingle();
  AUTH.profile = prof || null;
  if(AUTH.profile && !AUTH.profile.full_name && AUTH.user.user_metadata && AUTH.user.user_metadata.full_name){
    AUTH.profile.full_name = String(AUTH.user.user_metadata.full_name).slice(0,80);
  }
  const { data: rows, error } = await AUTH.client.from('saved_events').select('event_id, event');
  if(!error){
    const remote = new Map((rows || []).map(r => [r.event_id, r.event]));
    const toUpload = [...SAVED.values()].filter(e => !remote.has(e.id)).map(e => ({user_id: AUTH.user.id, event_id: e.id, event: e}));
    if(toUpload.length){ const r = await AUTH.client.from('saved_events').upsert(toUpload); if(r.error) console.warn(r.error); }
    remote.forEach((ev, id) => { if(ev && ev.name) SAVED.set(id, {...ev, id}); });
    persistSavedLocal();
  }
  renderAccount(); render();
}
