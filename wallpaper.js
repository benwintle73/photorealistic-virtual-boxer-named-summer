{
// Summer as a Mac wallpaper. On her own she is always silent; she only makes noise when someone clicks.
// Spin, zoomies and belly up are left out: she leaves the edge of the picture in those clips.
const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
const bag = {};                                       // go through every line before repeating one
function pick(a) { const k = a.join(); if (!bag[k]?.length) bag[k] = [...a].sort(() => Math.random() - .5); return bag[k].pop(); }
const kind = a => a.filter(l => !/\b(Mum|Dad|sneeze|tummy)\b/.test(l));   // whoever's Mac it is
const idle = $('idle'), up = $('up'), clip = $('clip'), view = $('view'), scene = $('scene');
const SOUNDS = new Set(['tilt', 'paw', 'speak', 'down', 'catch', 'shake', 'eat', 'drink']);

/* ---------- sound ---------- */
let ac, quiet = false; try { quiet = localStorage.getItem('summer-quiet') === '1'; } catch {}
const bufs = {};
async function sound(n) {
  if (quiet || !SOUNDS.has(n)) return;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    bufs[n] ??= await ac.decodeAudioData(await (await fetch(`sounds/${n}.mp3`)).arrayBuffer());
    const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = bufs[n]; v.gain.value = .7; s.connect(v).connect(ac.destination); return s;
  } catch {}
}

/* ---------- Summer ---------- */
const urls = {};
const load = n => urls[n] ??= fetch(`clips/${n}.mp4`).then(r => { if (!r.ok) throw Error(n); return r.blob(); })
  .then(b => URL.createObjectURL(new Blob([b], {type: 'video/mp4'}))).catch(e => { delete urls[n]; throw e; });
const BASE = {sit: idle, up};
let pose = 'sit', busy = false, next = null, last = Date.now();
async function base(p) {
  pose = p; const v = BASE[p]; if (!v.src) v.src = await load(p === 'up' ? 'up' : 'idle');
  v.currentTime = 0; await v.play().catch(() => {});
  for (const k in BASE) { BASE[k].classList.toggle('on', k === p); if (k !== p) BASE[k].pause(); }
}
async function play(name, end, loud) {
  const [u, s] = await Promise.all([load(name), loud ? sound(name) : null]);
  clip.src = u; await clip.play(); s?.start(); clip.classList.add('on');
  await new Promise(done => { const t = setTimeout(done, (clip.duration || 5) * 1000 + 1500); clip.onended = clip.onerror = () => { clearTimeout(t); done(); }; });
  await base(end); await wait(60); clip.classList.remove('on'); await wait(170);
}
const go = async p => { if (p !== pose) await play(p === 'up' ? 'stand' : 'sit', p); };
async function act(name, loud) {
  if (busy) { if (loud) next = name; return; }
  busy = true; last = Date.now();
  try {
    if (name === 'stand' || name === 'eat' || name === 'drink') await go('up'); else await go('sit');
    if (name !== 'stand' && name !== 'sit') await play(name, pose, loud);
  } catch { clip.classList.remove('on'); }
  busy = false; last = Date.now();
  if (next) { const n = next; next = null; return act(n, true); }
}
let sayT;
function say(t) { const el = $('say'); el.textContent = t; el.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => el.classList.remove('on'), 2600 + t.length * 60); }

/* ---------- light: the verandah follows the real time of day ---------- */
const hour = () => { const h = +new URLSearchParams(location.search).get('hour'); const d = new Date(); return h || d.getHours() + d.getMinutes() / 60; };
const LIGHT = [[0, 126, 134, 182], [5, 134, 140, 186], [6.5, 255, 206, 170], [8.5, 255, 255, 255], [16, 255, 255, 255], [18, 255, 204, 156], [19.5, 176, 152, 180], [21, 126, 134, 182], [24, 126, 134, 182]];
function light() {
  const h = hour(), i = LIGHT.findIndex(l => l[0] > h), a = LIGHT[i - 1], b = LIGHT[i], t = (h - a[0]) / (b[0] - a[0]);
  $('light').style.background = `rgb(${[1, 2, 3].map(k => Math.round(a[k] + (b[k] - a[k]) * t))})`;
}
light(); setInterval(light, 60000);

/* ---------- clicks, pats and the little menu ---------- */
const at = e => { const r = view.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
function heart(e) {
  const r = scene.getBoundingClientRect(), h = document.createElement('i'); h.className = 'h';
  h.style.cssText = `left:${e.clientX - r.left}px;top:${e.clientY - r.top}px;--x:${Math.random() * 60 - 30}px`;
  h.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21C5 15.500 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7.500-10 13z"/></svg>';
  h.onanimationend = () => h.remove(); $('fx').append(h);
}
const onHer = ([x, y]) => x > .2 && x < .82 && y > .2 && y < .95;
const trick = n => { say(pick(kind(TRICKS[n].say))); return act(n, true); };
let rub = 0, pats = 0, down = null, away;
addEventListener('pointermove', e => {
  document.body.classList.add('near'); clearTimeout(away); away = setTimeout(() => document.body.classList.remove('near'), 4000);
  const p = at(e), d = Math.hypot(e.movementX, e.movementY); document.body.style.cursor = onHer(p) ? 'grab' : '';
  if (!down || !onHer(p)) return;
  last = Date.now(); rub += d;
  if (rub > 170) { rub = 0; down.rubbed = true; heart(e); if (++pats % 4 === 1) say(pick(kind(PATS))); if (pats % 14 === 0) act('tilt', true); }
});
addEventListener('pointerdown', e => { if (!e.target.closest('button')) down = {}; });
addEventListener('pointerup', e => {
  const was = down; down = null; if (!was || was.rubbed) return;
  const p = at(e), nose = pose === 'up' ? [.34, .375] : [.47, .325]; if (!onHer(p)) return;
  heart(e); if (busy) return;
  if (Math.hypot((p[0] - nose[0]) * .57, p[1] - nose[1]) < .05) { say('You booped the snoot.'); act('shake', true); }
  else if (p[1] > .78) trick('paw');
  else say(pick(kind(PATS)));
});
const add = (label, fn) => { const b = document.createElement('button'); b.textContent = label; b.onclick = () => fn(b); $('do').append(b); };
for (const n of ['eat', 'drink', 'catch', 'paw', 'speak', 'shake', 'down']) add(TRICKS[n].label, () => trick(n));
add('Stand or sit', () => trick(pose === 'up' ? 'sit' : 'stand'));
add(quiet ? 'Sound off' : 'Sound on', b => { quiet = !quiet; b.textContent = quiet ? 'Sound off' : 'Sound on'; try { localStorage.setItem('summer-quiet', quiet ? '1' : '0'); } catch {} if (quiet) ac?.suspend(); });

/* ---------- a mind of her own, quietly ---------- */
const NIGHT = ['Is it bed time? I call the middle.', 'It is dark. I am guarding the couch.', 'Moths. I will deal with the moths.'];
const MORNING = ['Morning! Is there breakfast?', 'You are up! I have been up for hours.'];
const WORK = ['Are you working? You should be patting.', 'Too many windows. Not enough dog.', 'I typed something once. It was my chin.', 'Is that a deadline? Can I chew it?', 'Break time. I have decided.'];
let gap = 25000;
setInterval(() => {
  if (busy || document.hidden || down || Date.now() - last < gap) return;
  last = Date.now(); gap = 25000 + Math.random() * 35000;
  const h = hour(), r = Math.random();
  if (r < .16) return act(pose === 'up' ? 'sit' : 'stand');
  if (h >= 21 || h < 5) { if (r < .4) say(pick(NIGHT)); return act(r < .75 ? 'down' : 'tilt'); }
  if (r < .26) return void say(pick(h < 10 ? MORNING : kind(WORK)));
  if (r < .42) return void say(pick(kind([...HUNGRY, ...THIRSTY])));
  const [a, line] = pick2(); if (Math.random() < .6) say(line); if (a) act(a);
}, 1000);
const thoughts = IDLE_THOUGHTS.filter(([a]) => a !== 'spin');
const pick2 = () => pick(thoughts);

/* ---------- start, and save power when nobody can see her ---------- */
document.addEventListener('visibilitychange', () => { const v = BASE[pose]; document.hidden ? v.pause() : v.play().catch(() => {}); });
const start = () => load('idle').then(u => { idle.src = u; return base('sit'); }).then(async () => {
  await wait(1200); const h = hour(); say(h < 10 && h >= 5 ? pick(MORNING) : 'You are here! I will be right here. All day.'); act('tilt');
  for (const n of ['up', 'stand', 'sit', 'tilt', 'paw', 'speak', 'shake', 'down', 'catch', 'eat', 'drink']) await load(n).catch(() => {});
}).catch(() => setTimeout(start, 5000));              // no internet yet: keep the still picture and try again
start();
}
