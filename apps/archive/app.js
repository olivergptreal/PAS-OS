// Olive GPT Archive: a members-only game library with a live chat drawer.
// Accounts and chat run over the open Nostr relay network, so the site stays a plain
// static GitHub Pages site with no server of its own (same approach as OliveCord).
import {
  SimplePool, generateSecretKey, getPublicKey, finalizeEvent,
} from 'https://cdn.jsdelivr.net/npm/nostr-tools@2.7.2/+esm';

/* ------------------------------------------------------------------ config */
const RELAYS = [
  'wss://relay.damus.io',
  'wss://nos.lol',
  'wss://relay.primal.net',
  'wss://nostr.mom',
  'wss://relay.nostr.net',
];
const TAG = 'olivearchive';
const LOGIN_D = 'olivearchive-login';
const APP_KIND = 30078;
const PRESENCE_KIND = 20078;
const ONLINE_WINDOW = 150;              // seconds a presence ping counts as online
const MSG_TTL = 20 * 86400;             // chat messages disappear after 20 days
// Fixed id for the archive chat room. Every message points at it with an "e" tag.
const ROOM = '2dea9560ad7506d2175be51ce1238a42c83b1416cd83b5e67a38278a7626cd00';
const USERNAME_RE = /^[a-z0-9_.]{3,20}$/;
const PFP_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const ADMIN_USERNAME = 'olivergptmain';
const OLIVECORD_URL = 'https://olivergptreal.github.io/Olivecord/';
const COLORS = ['#9bbf4b', '#6fbf8e', '#4fb3c9', '#6b8cff', '#a77bf3', '#e07ad6', '#ef7a6a', '#f0a23c', '#d9c94a', '#8fa3b0'];

const GAMES = [
  { id: 'haunted-gpt-house', title: 'Haunted GPT House', genre: 'Horror', blurb: 'Survive six nights in a mansion stalked by Oliver GPT, Brad GPT and Owen AI.', meta: ['3D', 'Keyboard + mouse'] },
  { id: 'strikepoint', title: 'Strikepoint', genre: 'Shooter', blurb: 'Tactical first-person shooter with ten classic maps, bots and multiple modes.', meta: ['3D', 'Keyboard + mouse'] },
  { id: 'hearthside', title: 'Hearthside', genre: 'Life Sim', blurb: 'Build a home, live a life. Create Sims, design houses, pick careers and raise a household.', meta: ['Create-a-Sim', 'Build + Live modes'] },
  { id: 'need-for-speed-oliver', title: 'Need for Speed Oliver', genre: 'Racing', blurb: 'Street racing in Burningham. Take over four crews, tune your ride, outrun the cops and claim the Crown.', meta: ['Career mode', '2P split-screen'] },
  { id: 'olivekombat-llv', title: 'OliveKombat LLV', genre: 'Fighting', blurb: 'Arcade beat-em-up on the streets of LLV. Eight fighters, big bosses, and Story, Arcade and Versus modes.', meta: ['Beat-em-up', '2P versus'] },
  { id: 'olive-kart', title: 'Olive Kart', genre: 'Racing', blurb: 'Kart racing across five cups and 25 tracks, from beaches to volcanoes to space. Pick a kart and upgrade it.', meta: ['3D', '2P split-screen'] },
  { id: 'bro-theft-wars', title: 'Bro Theft Wars', genre: 'Open World', blurb: 'Cause chaos in a low-poly city: jack cars, rob stores, steal choppers and survive five-star police chases.', meta: ['3D', 'Sandbox'] },
  { id: 'no-im-not-an-oliver', title: "No, I'm Not an Oliver", genre: 'Horror', blurb: "Someone's knocking. Check their eyes, teeth and shadow before you open the door.", meta: ['Night by night', 'Sound on'] },
  { id: 'oliver-bros', title: 'Oliver Bros', genre: 'Fighting', blurb: 'Platform brawler with seven fighters, four stages and one special per life.', meta: ['1P vs CPU', '2P local'] },
  { id: 'olive-wars', title: 'Olive Wars', genre: 'Action', blurb: 'Survive 100 waves of hostile food. Stack up to six weapons and a pile of traits.', meta: ['Roguelite', 'Touch ready'] },
  { id: 'super-oliver-grand-prix', title: 'Super Oliver Grand Prix', genre: 'Racing', blurb: 'Retro pixel racing: 12 cars, 3 tracks, 3 laps. Race the CPU or split-screen a friend.', meta: ['Retro', '2P split-screen'] },
  { id: 'instrument-legend', title: 'Instrument Legend', genre: 'Music', blurb: 'Grunge rhythm game. Play lead guitar, bass, drums or vocals through a full career.', meta: ['Rhythm', 'Career mode'] },
  { id: 'overtake', title: 'Overtake', genre: 'Racing', blurb: 'Weave through rush-hour interstate traffic as fast as you dare. Near misses score big.', meta: ['3D', 'Gamepad ready'] },
  { id: 'oliver-gpt-flight', title: 'Oliver GPT Flight', genre: 'Simulation', blurb: 'Take off, cruise above the clouds and land with full flaps, gear and autopilot.', meta: ['3D', 'Flight sim'] },
  { id: 'rocket-fling', title: 'Rocket Fling', genre: 'Arcade', blurb: 'Catapult a rocket across a 40 km valley, grab coins and upgrade for the next launch.', meta: ['3D', 'Upgrades'] },
  { id: 'oliver-beats', title: 'Oliver Beats', genre: 'Music', blurb: 'Street-style beat battles against DJ Static, plus a guitar shred mode.', meta: ['Rhythm', '2 modes'] },
  { id: 'olivetomic', title: 'Olivetomic', genre: 'Strategy', blurb: 'Carve up a pixel world map: expand, sign pacts, build an air force and the bomb.', meta: ['Real-time', 'Diplomacy'] },
  { id: 'oliver-inc', title: 'Oliver Inc.', genre: 'Strategy', blurb: 'Design a fictional disease, start it in one country and spread it across the globe.', meta: ['Turn-based', 'Scenarios'] },
  { id: 'buckshot-rouloliver', title: 'Buckshot Rouloliver', genre: 'Horror', blurb: 'Live and blank shells, one shotgun, one table. Take your turn and pray.', meta: ['Tabletop', 'Short sessions'] },
  { id: 'oliver-clicker', title: 'Oliver Clicker', genre: 'Idle', blurb: 'Click the face, bake Olivers, hire the Creel crew and climb to the octillions.', meta: ['Clicker', 'Auto-saves'] },
  { id: 'oliver-gpt', title: 'Oliver GPT', genre: 'Chatbot', blurb: 'Chat with Oliver GPT. Works offline, or add your own AI key for the real brain.', meta: ['Chat', 'Themes'] },
  { id: 'olivecord', title: 'OliveCord', genre: 'Social', blurb: 'The Olive GPT chat site: servers, friends, DMs and avatar decorations.', meta: ['Website', 'Opens in new tab'], url: OLIVECORD_URL },
];

/* ------------------------------------------------------------------ helpers */
const $ = (s, r = document) => r.querySelector(s);
const now = () => Math.floor(Date.now() / 1000);
const toHex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
const fromHex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => (typeof s === 'string' ? s.trim().slice(0, n) : '');
const isHex64 = s => /^[0-9a-f]{64}$/i.test(s);
const tagVal = (ev, k) => ev.tags.find(t => t[0] === k)?.[1];
const hashColor = p => COLORS[parseInt(p.slice(0, 6), 16) % COLORS.length];
const b64 = u8 => btoa(String.fromCharCode(...u8));
const unb64 = str => Uint8Array.from(atob(str), c => c.charCodeAt(0));

function toast(msg, type = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + type; t.textContent = msg;
  $('#toasts').append(t);
  setTimeout(() => t.remove(), 3200);
}
function linkify(text) {
  return esc(text).replace(/\bhttps?:\/\/[^\s<]+[^\s<.,:;"')\]!?]/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
}
const timeOf = ts => new Date(ts * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
function dayOf(ts) {
  const d = new Date(ts * 1000), t = new Date();
  const y = new Date(); y.setDate(t.getDate() - 1);
  if (d.toDateString() === t.toDateString()) return 'Today';
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
}

/* ------------------------------------------------------------------ session storage */
// "Keep me signed in" saves the key in localStorage; otherwise it only lasts for this tab.
const KEY = 'oga:sk';
const getSaved = () => { try { return localStorage.getItem(KEY) || sessionStorage.getItem(KEY); } catch { return null; } };
function saveKey(hex, remember) {
  try {
    sessionStorage.setItem(KEY, hex);
    if (remember) localStorage.setItem(KEY, hex); else localStorage.removeItem(KEY);
  } catch { /* storage blocked */ }
}
function clearKey() { try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); } catch { /* ignore */ } }

/* ------------------------------------------------------------------ state */
const pool = new SimplePool();
let sk = null, pk = null;
const S = {
  profiles: new Map(),    // pk -> {name, pfp, color, ts}
  usernames: new Map(),   // pk -> username
  msgs: [],               // chat events, oldest first
  seen: new Set(),
  deletions: new Map(),   // msg id -> deleter pk
  pending: new Set(),
  presence: new Map(),    // pk -> ts
  adminPk: null,
  unread: 0,
  sends: [],              // my recent send times (spam guard)
  cooldownUntil: 0,
};

/* ------------------------------------------------------------------ network */
function query(filters, wait = 5000) {
  return new Promise(resolve => {
    const out = new Map(); let done = false, sub = null;
    const fin = () => { if (done) return; done = true; sub?.close(); resolve([...out.values()]); };
    sub = pool.subscribeMany(RELAYS, filters, { onevent: e => out.set(e.id, e), oneose: () => setTimeout(fin, 0) });
    setTimeout(fin, wait);
  });
}
async function sendSigned(ev) {
  try { await Promise.any(pool.publish(RELAYS, ev)); return true; } catch { return false; }
}
async function publish(tpl, { quiet = false } = {}) {
  const ev = finalizeEvent({ created_at: now(), content: '', ...tpl }, sk);
  S.pending.add(ev.id);
  ingest(ev);
  const ok = await sendSigned(ev);
  S.pending.delete(ev.id);
  if (!ok && !quiet) toast("Couldn't reach the chat network. Check your connection.", 'error');
  renderChat();
  return ok;
}

function ingest(ev) {
  if (S.seen.has(ev.id)) return;
  S.seen.add(ev.id);
  switch (ev.kind) {
    case 0: {
      const cur = S.profiles.get(ev.pubkey);
      if (cur && cur.ts >= ev.created_at) break;
      let c; try { c = JSON.parse(ev.content); } catch { break; }
      const pfp = typeof c.oga_pfp === 'string' && c.oga_pfp.length < 80000 && PFP_RE.test(c.oga_pfp) ? c.oga_pfp : '';
      const color = /^#[0-9a-f]{6}$/i.test(c.oga_color || '') ? c.oga_color : null;
      S.profiles.set(ev.pubkey, { name: clip(c.display_name || c.name, 32), pfp, color, ts: ev.created_at });
      if (ev.pubkey === pk) renderMe();
      scheduleChat();
      break;
    }
    case 42: {
      if (tagVal(ev, 'e') !== ROOM || !ev.content || expired(ev)) break;
      S.msgs.push(ev);
      if (S.msgs.length > 1 && S.msgs[S.msgs.length - 2].created_at > ev.created_at) S.msgs.sort((a, b) => a.created_at - b.created_at);
      wantProfile(ev.pubkey);
      if (ev.pubkey !== pk && ev.created_at > bootTime && !chatOpen()) { S.unread++; renderBadge(); }
      scheduleChat();
      break;
    }
    case 5: {
      for (const t of ev.tags) if (t[0] === 'e' && isHex64(t[1])) S.deletions.set(t[1], ev.pubkey);
      scheduleChat();
      break;
    }
    case APP_KIND: {
      if (tagVal(ev, 'd') !== LOGIN_D) break;
      const u = ev.tags.find(t => t[0] === 'l' && t[2] === TAG)?.[1];
      if (u && USERNAME_RE.test(u)) S.usernames.set(ev.pubkey, u);
      scheduleChat();
      break;
    }
    case PRESENCE_KIND: {
      S.presence.set(ev.pubkey, Math.max(S.presence.get(ev.pubkey) || 0, ev.created_at));
      renderOnline();
      break;
    }
  }
}
function expired(ev) {
  const exp = Number(tagVal(ev, 'expiration'));
  return ev.created_at < now() - MSG_TTL || (exp && exp < now());
}

const requested = new Set();
let profileQueue = new Set(), profileTimer = null;
function wantProfile(p) {
  if (requested.has(p) || !isHex64(p)) return;
  requested.add(p); profileQueue.add(p);
  clearTimeout(profileTimer);
  profileTimer = setTimeout(() => {
    const authors = [...profileQueue]; profileQueue = new Set();
    for (let i = 0; i < authors.length; i += 100) {
      const a = authors.slice(i, i + 100);
      const sub = pool.subscribeMany(RELAYS, [{ kinds: [0], authors: a }, { kinds: [APP_KIND], authors: a, '#d': [LOGIN_D] }], { onevent: ingest, oneose: () => sub.close() });
      setTimeout(() => sub.close(), 8000);
    }
  }, 200);
}

let bootTime = now();
let started = false;
function startNetwork() {
  if (started) return; started = true;
  bootTime = now();
  wantProfile(pk);
  pool.subscribeMany(RELAYS, [
    { kinds: [42], '#e': [ROOM], since: now() - MSG_TTL, limit: 500 },
    { kinds: [5], '#t': [TAG], since: now() - MSG_TTL },
    { kinds: [PRESENCE_KIND], '#t': [TAG], since: now() - ONLINE_WINDOW },
  ], { onevent: ingest, oneose: () => { loaded = true; renderChat(); } });
  setTimeout(() => { loaded = true; renderChat(); }, 6000);
  resolveAdmin();
  ping(); setInterval(ping, 60000);
  setInterval(() => { renderChat(); renderOnline(); }, 30000);
}
function ping() {
  if (document.hidden || !sk) return;
  const ev = finalizeEvent({ kind: PRESENCE_KIND, created_at: now(), tags: [['t', TAG]], content: '' }, sk);
  ingest(ev); sendSigned(ev);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && pk) ping(); });

async function resolveAdmin() {
  const evs = await query([{ kinds: [APP_KIND], '#l': [ADMIN_USERNAME], '#d': [LOGIN_D] }], 6000);
  const recs = evs.filter(e => e.tags.some(t => t[0] === 'l' && t[1] === ADMIN_USERNAME && t[2] === TAG)).sort((a, b) => a.created_at - b.created_at);
  // The first account ever registered with the admin username is the admin.
  if (recs.length) { S.adminPk = recs[0].pubkey; renderChat(); }
}
const isAdmin = p => !!S.adminPk && p === S.adminPk;

/* ------------------------------------------------------------------ accounts */
// Your account key is encrypted with your password (PBKDF2 + AES-GCM) and stored on the relays,
// so the same username and password work on any device.
async function passwordKey(password, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function lockKey(keyBytes, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await passwordKey(password, salt), keyBytes));
  return JSON.stringify({ v: 1, salt: b64(salt), iv: b64(iv), ct: b64(ct) });
}
async function unlockKey(content, password) {
  const c = JSON.parse(content);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(c.iv) }, await passwordKey(password, unb64(c.salt)), unb64(c.ct)));
}
async function loginRecord(keyBytes, username, password) {
  return finalizeEvent({
    kind: APP_KIND, created_at: now(),
    tags: [['d', LOGIN_D], ['L', TAG], ['l', username, TAG], ['t', TAG]],
    content: await lockKey(keyBytes, password),
  }, keyBytes);
}
async function findLogins(username) {
  const evs = await query([{ kinds: [APP_KIND], '#l': [username], '#d': [LOGIN_D] }], 6000);
  return evs.filter(e => e.tags.some(t => t[0] === 'l' && t[1] === username && t[2] === TAG));
}
function checkNew(u, p1, p2) {
  if (!USERNAME_RE.test(u)) return 'Usernames are 3–20 characters: letters, numbers, _ and . only.';
  if (p1.length < 8) return 'Your password needs at least 8 characters.';
  if (p1 !== p2) return "Those passwords don't match.";
  return null;
}
async function signUp(u, pass) {
  if ((await findLogins(u)).length) return 'That username is taken. Try another one.';
  const key = generateSecretKey();
  const rec = await loginRecord(key, u, pass);
  const prof = finalizeEvent({ kind: 0, created_at: now(), tags: [], content: JSON.stringify({ name: u, display_name: u, oga_color: COLORS[Math.floor(Math.random() * COLORS.length)] }) }, key);
  if (!await sendSigned(rec)) return "Couldn't reach the network. Check your connection and try again.";
  sendSigned(prof);
  ingest(rec); ingest(prof);
  saveKey(toHex(key), false);
  return null;
}
async function logIn(u, pass, remember) {
  const recs = await findLogins(u);
  if (!recs.length) return "We couldn't find an account with that username.";
  for (const e of recs.sort((a, b) => b.created_at - a.created_at)) {
    try {
      const key = await unlockKey(e.content, pass);
      if (key.length === 32 && getPublicKey(key) === e.pubkey) { ingest(e); saveKey(toHex(key), remember); return null; }
    } catch { /* wrong password for this record */ }
  }
  return 'Wrong password. Try again.';
}
async function changePassword(newPass) {
  const u = S.usernames.get(pk);
  if (!u) { toast("Couldn't load your username yet. Try again in a moment.", 'error'); return false; }
  const rec = await loginRecord(sk, u, newPass);
  if (await sendSigned(rec)) { ingest(rec); toast('Password changed'); return true; }
  toast("Couldn't reach the network. Try again.", 'error'); return false;
}
async function saveProfile(changes) {
  const cur = profile(pk);
  const next = { ...cur, ...changes };
  return publish({ kind: 0, tags: [], content: JSON.stringify({ name: next.name, display_name: next.name, oga_color: next.color, oga_pfp: next.pfp || undefined }) });
}
function profile(p) {
  const pr = S.profiles.get(p);
  return { name: pr?.name || S.usernames.get(p) || 'user-' + p.slice(0, 5), pfp: pr?.pfp || '', color: pr?.color || hashColor(p) };
}
function avatar(p, size) {
  const pr = profile(p);
  const st = `width:${size}px;height:${size}px;font-size:${Math.round(size * .42)}px;background-color:${pr.color}`;
  return pr.pfp ? `<div class="av" style="${st}"><img src="${pr.pfp}" alt=""></div>` : `<div class="av" style="${st}">${esc(pr.name[0]?.toUpperCase() || '?')}</div>`;
}
function resizeImage(file, size = 160) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) return reject(new Error('not an image'));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = size;
      const g = c.getContext('2d'), side = Math.min(img.width, img.height);
      g.fillStyle = '#1f241c'; g.fillRect(0, 0, size, size);
      g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      let out = c.toDataURL('image/webp', 0.82);
      if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', 0.82);
      resolve(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad image')); };
    img.src = url;
  });
}

/* ------------------------------------------------------------------ auth screen */
document.querySelectorAll('.tab').forEach(b => b.onclick = () => {
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === b));
  $('#login-form').hidden = b.dataset.auth !== 'login';
  $('#signup-form').hidden = b.dataset.auth !== 'signup';
});
function formError(id, msg) { const e = $(id); e.textContent = msg || ''; e.hidden = !msg; }
function busy(btn, on, label) { btn.classList.toggle('busy', on); if (label) btn.textContent = label; }

$('#login-form').onsubmit = async e => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type=submit]');
  const u = $('#login-user').value.trim().toLowerCase().replace(/^@/, ''), p = $('#login-pass').value;
  formError('#login-error');
  busy(btn, true, 'Logging in…');
  const err = await logIn(u, p, $('#login-remember').checked);
  busy(btn, false, 'Log in');
  if (err) return formError('#login-error', err);
  enter();
};
$('#signup-form').onsubmit = async e => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type=submit]');
  const u = $('#signup-user').value.trim().toLowerCase().replace(/^@/, ''), p1 = $('#signup-pass').value, p2 = $('#signup-pass2').value;
  const bad = checkNew(u, p1, p2);
  if (bad) return formError('#signup-error', bad);
  formError('#signup-error');
  busy(btn, true, 'Creating account…');
  const err = await signUp(u, p1);
  busy(btn, false, 'Create account');
  if (err) return formError('#signup-error', err);
  enter(true);
};

function enter(isNew = false) {
  const hex = getSaved();
  if (!hex || !isHex64(hex)) return;
  sk = fromHex(hex); pk = getPublicKey(sk);
  $('#auth').hidden = true; $('#app').hidden = false;
  document.title = 'Olive GPT Archive';
  renderLibrary(); renderMe(); renderChat();
  startNetwork();
  if (isNew) setTimeout(() => toast('Welcome to the archive! Open Chat to say hi.'), 300);
  openFromHash();
}
function logOut() {
  clearKey();
  location.hash = '';
  location.reload();
}

/* ------------------------------------------------------------------ library */
let filter = 'All', search = '';
function renderLibrary() {
  const genres = ['All', ...new Set(GAMES.map(g => g.genre))];
  $('#filters').innerHTML = genres.map(g => `<button class="chip ${g === filter ? 'active' : ''}" data-genre="${esc(g)}">${esc(g)}</button>`).join('');
  const q = search.toLowerCase();
  const list = GAMES.filter(g => (filter === 'All' || g.genre === filter) && (!q || (g.title + ' ' + g.genre + ' ' + g.blurb).toLowerCase().includes(q)));
  $('#lib-count').textContent = `${GAMES.length} games and sites built by olivergpt`;
  $('#grid').innerHTML = list.length ? list.map(g => `
    <article class="card" tabindex="0" data-game="${g.id}" aria-label="${esc(g.title)}">
      <div class="cover"><img src="covers/${g.id}.svg" alt="" loading="lazy">
        <span class="play">${g.url
    ? '<svg width="18" height="18" viewBox="0 0 24 24"><path fill="currentColor" d="M14 3v2h3.6l-9.8 9.8 1.4 1.4L19 6.4V10h2V3zM5 5h5V3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2v-5h-2v5H5z"/></svg>'
    : '<svg width="18" height="18" viewBox="0 0 24 24"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>'}</span></div>
      <div class="card-body">
        <div class="card-top"><h3>${esc(g.title)}</h3><span class="tag">${esc(g.genre)}</span></div>
        <p>${esc(g.blurb)}</p>
        <div class="meta">${g.meta.map(m => `<span>${esc(m)}</span>`).join('<span>·</span>')}</div>
      </div>
    </article>`).join('') : '<p class="empty">No games match that search.</p>';
}
$('#filters').onclick = e => { const b = e.target.closest('[data-genre]'); if (b) { filter = b.dataset.genre; renderLibrary(); } };
$('#search').oninput = e => { search = e.target.value.trim(); renderLibrary(); };
$('#grid').onclick = e => { const c = e.target.closest('[data-game]'); if (c) play(c.dataset.game); };
$('#grid').onkeydown = e => { if (e.key === 'Enter') { const c = e.target.closest('[data-game]'); if (c) play(c.dataset.game); } };

/* ------------------------------------------------------------------ player */
function play(id, fromHash = false) {
  const g = GAMES.find(x => x.id === id);
  if (!g) return;
  if (g.url) { window.open(g.url, '_blank', 'noopener'); return; }
  $('#player-title').textContent = g.title;
  $('#player-frame').src = `games/${g.id}.html`;
  $('#player').hidden = false;
  document.title = g.title + ' · Olive GPT Archive';
  if (!fromHash) history.pushState({ game: id }, '', '#play/' + id);
  setTimeout(() => $('#player-frame').focus(), 50);
}
function closePlayer(fromHash = false) {
  if ($('#player').hidden) return;
  $('#player').hidden = true;
  $('#player-frame').src = 'about:blank';
  document.title = 'Olive GPT Archive';
  if (!fromHash) history.pushState({}, '', location.pathname + location.search);
}
function openFromHash() {
  const m = location.hash.match(/^#play\/([a-z0-9-]+)$/);
  if (m) play(m[1], true); else closePlayer(true);
}
window.addEventListener('popstate', () => { if (pk) openFromHash(); });
$('#player-back').onclick = () => closePlayer();
$('#player-chat').onclick = () => toggleChat();
$('#player-full').onclick = () => { const f = $('#player-frame'); (f.requestFullscreen || f.webkitRequestFullscreen)?.call(f); };

/* ------------------------------------------------------------------ account menu + settings */
function renderMe() {
  if (!pk) return;
  $('#me-btn').innerHTML = avatar(pk, 34);
}
function closeMenus() { document.querySelectorAll('.menu').forEach(m => m.remove()); }
$('#me-btn').onclick = e => {
  e.stopPropagation();
  if (document.querySelector('.menu')) return closeMenus();
  const pr = profile(pk), u = S.usernames.get(pk);
  const m = document.createElement('div');
  m.className = 'menu';
  m.innerHTML = `<div class="who">${avatar(pk, 36)}<div><strong>${esc(pr.name)}</strong><small>${u ? '@' + esc(u) : ''}</small></div></div>
    <button data-m="profile">Edit profile</button><button data-m="theme">Theme</button><button data-m="password">Change password</button><button data-m="logout" class="danger">Log out</button>`;
  document.body.append(m);
  const r = e.currentTarget.getBoundingClientRect();
  m.style.top = r.bottom + 8 + 'px'; m.style.right = innerWidth - r.right + 'px';
  m.onclick = ev => {
    const a = ev.target.closest('[data-m]')?.dataset.m; if (!a) return;
    closeMenus();
    if (a === 'profile') profileModal();
    if (a === 'password') passwordModal();
    if (a === 'theme') themeModal();
    if (a === 'logout') logOut();
  };
};
document.addEventListener('click', e => { if (!e.target.closest('.menu')) closeMenus(); });

function modal(html, onMount) {
  const w = document.createElement('div');
  w.className = 'overlay';
  w.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  const close = () => { w.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  w.onclick = e => { if (e.target === w) close(); };
  document.addEventListener('keydown', onKey);
  $('#modal-root').append(w);
  onMount(w, close);
  w.querySelector('input')?.focus();
}
function profileModal() {
  const pr = profile(pk);
  let pfp = pr.pfp;
  modal(`<form>
    <h2>Your profile</h2><p class="sub">This is how you show up in chat.</p>
    <div class="pfp-row"><div id="pf-av"></div><div class="btns">
      <label class="btn ghost" style="margin:0;color:var(--text)">Upload picture<input type="file" accept="image/*" id="pf-file" hidden></label>
      <button type="button" class="btn ghost" id="pf-remove">Remove picture</button></div></div>
    <label for="pf-name">Display name</label><input id="pf-name" maxlength="32" value="${esc(pr.name)}" required>
    <p class="form-error" id="pf-err" hidden></p>
    <div class="modal-foot"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary" type="submit">Save</button></div>
  </form>`, (w, close) => {
    const paint = () => {
      const st = `width:72px;height:72px;font-size:30px;background-color:${pr.color}`;
      w.querySelector('#pf-av').innerHTML = pfp ? `<div class="av" style="${st}"><img src="${pfp}" alt=""></div>` : `<div class="av" style="${st}">${esc((w.querySelector('#pf-name')?.value || pr.name)[0]?.toUpperCase() || '?')}</div>`;
      w.querySelector('#pf-remove').hidden = !pfp;
    };
    paint();
    w.querySelector('[data-close]').onclick = close;
    w.querySelector('#pf-file').onchange = async e => {
      try { pfp = await resizeImage(e.target.files[0]); paint(); } catch { toast("That file isn't an image we can use.", 'error'); }
    };
    w.querySelector('#pf-remove').onclick = () => { pfp = ''; paint(); };
    w.querySelector('#pf-name').oninput = paint;
    w.querySelector('form').onsubmit = async e => {
      e.preventDefault();
      const name = clip(w.querySelector('#pf-name').value, 32);
      if (!name) return formErrorIn(w, '#pf-err', 'Pick a display name.');
      const btn = w.querySelector('button[type=submit]'); busy(btn, true, 'Saving…');
      const ok = await saveProfile({ name, pfp });
      busy(btn, false, 'Save');
      if (ok) { close(); toast('Profile saved'); renderMe(); renderChat(); }
    };
  });
}
function formErrorIn(w, id, msg) { const e = w.querySelector(id); e.textContent = msg; e.hidden = !msg; }
function passwordModal() {
  modal(`<form>
    <h2>Change password</h2><p class="sub">Use it next time you log in, on any device.</p>
    <label for="pw-1">New password</label><input id="pw-1" type="password" minlength="8" autocomplete="new-password" placeholder="at least 8 characters" required>
    <label for="pw-2">Confirm new password</label><input id="pw-2" type="password" minlength="8" autocomplete="new-password" required>
    <p class="form-error" id="pw-err" hidden></p>
    <div class="modal-foot"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary" type="submit">Change password</button></div>
  </form>`, (w, close) => {
    w.querySelector('[data-close]').onclick = close;
    w.querySelector('form').onsubmit = async e => {
      e.preventDefault();
      const a = w.querySelector('#pw-1').value, b = w.querySelector('#pw-2').value;
      if (a.length < 8) return formErrorIn(w, '#pw-err', 'Your password needs at least 8 characters.');
      if (a !== b) return formErrorIn(w, '#pw-err', "Those passwords don't match.");
      const btn = w.querySelector('button[type=submit]'); busy(btn, true, 'Saving…');
      const ok = await changePassword(a);
      busy(btn, false, 'Change password');
      if (ok) close();
    };
  });
}

/* ------------------------------------------------------------------ chat */
let loaded = false;
const chatOpen = () => document.body.classList.contains('chat-open');
function toggleChat(force) {
  const open = force ?? !chatOpen();
  document.body.classList.toggle('chat-open', open);
  try { localStorage.setItem('oga:chat', open ? '1' : '0'); } catch { /* ignore */ }
  if (open) {
    S.unread = 0; renderBadge(); stick = true; renderChat();
    setTimeout(() => { if (innerWidth > 560) $('#chat-input').focus(); }, 260);
  }
}
$('#chat-toggle').onclick = () => toggleChat();
$('#chat-close').onclick = () => toggleChat(false);
function renderBadge() { const b = $('#chat-badge'); b.hidden = !S.unread; b.textContent = S.unread > 99 ? '99+' : S.unread; }
function renderOnline() {
  const n = [...S.presence.values()].filter(ts => ts > now() - ONLINE_WINDOW).length;
  $('#online-count').textContent = `${Math.max(1, n)} online`;
}

const visible = () => S.msgs.filter(m => !expired(m) && !(S.deletions.has(m.id) && (S.deletions.get(m.id) === m.pubkey || isAdmin(S.deletions.get(m.id)))));
let chatQueued = false, stick = true;
function scheduleChat() { if (!chatQueued) { chatQueued = true; requestAnimationFrame(() => { chatQueued = false; renderChat(); }); } }
function renderChat() {
  if (!pk) return;
  const list = $('#chat-list');
  const msgs = visible();
  if (!msgs.length) {
    list.innerHTML = `<p class="hint">${loaded ? 'No messages yet. Say hi to everyone in the archive!' : 'Loading messages…'}</p>`;
    return;
  }
  stick = stick || list.scrollHeight - list.scrollTop - list.clientHeight < 60;
  let html = '', lastDay = '', prev = null;
  for (const m of msgs) {
    const day = dayOf(m.created_at);
    if (day !== lastDay) { html += `<div class="day">${esc(day)}</div>`; lastDay = day; prev = null; }
    const cont = prev && prev.pubkey === m.pubkey && m.created_at - prev.created_at < 300;
    const pr = profile(m.pubkey);
    const canDel = m.pubkey === pk || isAdmin(pk);
    html += `<div class="msg ${cont ? 'cont' : ''} ${S.pending.has(m.id) ? 'pending' : ''}" data-id="${m.id}">
      ${avatar(m.pubkey, 36)}
      <div class="msg-main">
        ${cont ? '' : `<div class="msg-head"><span class="msg-name ${isAdmin(m.pubkey) ? 'admin' : ''}" style="color:${pr.color}" title="${S.usernames.has(m.pubkey) ? '@' + esc(S.usernames.get(m.pubkey)) : ''}">${esc(pr.name)}</span><span class="msg-time">${timeOf(m.created_at)}</span></div>`}
        <div class="msg-text">${linkify(m.content)}</div>
      </div>
      ${canDel ? '<button class="msg-del" data-del>Delete</button>' : ''}
    </div>`;
    prev = m;
  }
  list.innerHTML = html;
  if (stick) list.scrollTop = list.scrollHeight;
}
$('#chat-list').onscroll = e => { const l = e.target; stick = l.scrollHeight - l.scrollTop - l.clientHeight < 60; };
$('#chat-list').onclick = async e => {
  const b = e.target.closest('[data-del]'); if (!b) return;
  const id = b.closest('.msg').dataset.id;
  if (!confirm('Delete this message for everyone?')) return;
  S.deletions.set(id, pk); renderChat();
  await publish({ kind: 5, tags: [['e', id], ['t', TAG], ['k', '42']] }, { quiet: true });
};

// Spam guard: at most 5 messages in 10 seconds, otherwise a 60 second timeout.
function canSend() {
  const t = now();
  if (S.cooldownUntil > t) { toast(`Slow down! You can chat again in ${S.cooldownUntil - t}s.`, 'error'); return false; }
  S.sends = S.sends.filter(x => x > t - 10);
  if (S.sends.length >= 5) { S.cooldownUntil = t + 60; toast('Slow down! You can chat again in 60s.', 'error'); return false; }
  S.sends.push(t);
  return true;
}
async function sendChat() {
  const box = $('#chat-input');
  const text = box.value.trim().slice(0, 1000);
  if (!text || !canSend()) return;
  box.value = ''; autosize();
  stick = true;
  await publish({ kind: 42, tags: [['e', ROOM, RELAYS[0], 'root'], ['t', TAG], ['expiration', String(now() + MSG_TTL)]], content: text });
}
function autosize() { const b = $('#chat-input'); b.style.height = 'auto'; b.style.height = Math.min(120, b.scrollHeight) + 'px'; }
$('#chat-form').onsubmit = e => { e.preventDefault(); sendChat(); };
$('#chat-input').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); } };
$('#chat-input').oninput = autosize;

/* ------------------------------------------------------------------ themes */
const TH = window.OGA_THEMES;
function themeChips(t) { return [t.c.bg, t.c.panel2, t.c.accent].map(c => `<i style="background:${c}"></i>`).join(''); }
function setTheme(id) { TH.apply(id); renderAuthThemes(); document.querySelectorAll('.theme-opt').forEach(b => b.classList.toggle('active', b.dataset.theme === id)); }
function themeModal() {
  modal(`<h2>Theme</h2><p class="sub">Pick the colors for the archive. The olive changes to match.</p>
    <div class="theme-grid">${TH.list.map(t => `<button type="button" class="theme-opt ${t.id === TH.current() ? 'active' : ''}" data-theme="${t.id}">
      <span class="sw">${TH.logoSVG(t.logo, 30)}<span class="chips">${themeChips(t)}</span></span>${esc(t.name)}</button>`).join('')}</div>
    <div class="modal-foot"><button type="button" class="btn primary" data-close>Done</button></div>`, (w, close) => {
    w.querySelector('.theme-grid').onclick = e => { const b = e.target.closest('[data-theme]'); if (b) setTheme(b.dataset.theme); };
    w.querySelector('[data-close]').onclick = close;
  });
}
function renderAuthThemes() {
  const row = $('#auth-themes'); if (!row) return;
  row.innerHTML = TH.list.map(t => `<button type="button" class="${t.id === TH.current() ? 'active' : ''}" data-theme="${t.id}" title="${esc(t.name)} theme" aria-label="${esc(t.name)} theme">${TH.logoSVG(t.logo, 28)}</button>`).join('');
}
$('#auth-themes').onclick = e => { const b = e.target.closest('[data-theme]'); if (b) setTheme(b.dataset.theme); };
$('#theme-btn').onclick = themeModal;
renderAuthThemes();

/* ------------------------------------------------------------------ boot */
try { if (localStorage.getItem('oga:chat') === '1' && innerWidth > 860) document.body.classList.add('chat-open'); } catch { /* ignore */ }
if (getSaved()) enter();
else setTimeout(() => $('#login-user').focus(), 50);
