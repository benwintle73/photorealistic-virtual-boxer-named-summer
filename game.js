{
const $ = id => document.getElementById(id);
const pick = a => a[Math.floor(Math.random() * a.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const idle = $('idle'), clip = $('clip'), view = $('view'), fx = $('fx'), g = fx.getContext('2d');
const SOUNDS = new Set(['idle', 'tilt', 'paw', 'speak', 'down', 'zoom', 'catch', 'shake', 'spin', 'eat', 'drink', 'bellyin']);
const REAL = new Set(['kiss', 'cuddle']);           // these are Summer's own phone videos

/* ---------- saved things (one device) ---------- */
let save = {love: 0, best: {}, chat: []};
try { save = Object.assign(save, JSON.parse(localStorage.getItem('summer') || '{}')); } catch {}
const store = () => { try { localStorage.setItem('summer', JSON.stringify(save)); } catch {} };
function love(n) {
  save.love += n; store(); showLove();
  for (let i = 0; i < Math.min(n * 2, 10); i++) setTimeout(() => heart(), i * 90);
}
const showLove = () => $('love').textContent = save.love + (save.love === 1 ? ' heart' : ' hearts');
showLove();

/* ---------- sound: clips are silent files, their sound plays beside them ---------- */
let ac, master, panting, muted = false;
const sounds = {};
async function loadSound(n) {
  if (sounds[n]) return sounds[n];
  const r = await fetch('sounds/' + n + '.mp3');
  if (!r.ok) throw 0;
  return sounds[n] = await ac.decodeAudioData(await r.arrayBuffer());
}
function sound(n, vol = 1, loop = false) {
  const out = {gain: null, stop() { this.dead = true; }};
  if (!ac) return out;
  loadSound(n).then(b => {
    if (out.dead) return;
    const s = ac.createBufferSource(), v = ac.createGain();
    s.buffer = b; s.loop = loop; v.gain.value = vol;
    s.connect(v).connect(master); s.start();
    out.gain = v.gain; out.src = s; out.stop = () => { v.gain.setTargetAtTime(0, ac.currentTime, .05); s.stop(ac.currentTime + .3); };
  }).catch(() => {});
  return out;
}
const pantVol = v => { if (pose !== 'belly' && panting?.src) panting.src.playbackRate.value = 1; panting?.gain?.setTargetAtTime(v, ac.currentTime, .12); };
$('mute').onclick = () => {
  muted = !muted; if (master) master.gain.value = muted ? 0 : 1;
  $('mute').textContent = muted ? 'Sound off' : 'Sound on';
};
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  if (document.hidden) ac.suspend(); else { ac.resume(); BASE[pose].play().catch(() => {}); }
});

/* ---------- Summer herself: an idle loop, and clips that start and end on its first frame ---------- */
const urls = {};
const load = n => urls[n] ??= fetch('clips/' + n + '.mp4').then(r => { if (!r.ok) throw Error(n); return r.blob(); })
  .then(b => URL.createObjectURL(b.type ? b : new Blob([b], {type: 'video/mp4'}))).catch(e => { delete urls[n]; throw e; });

// She can be sitting, standing or belly up. Each pose has its own loop, and clips that lead in and out of it.
const BASE = {sit: idle, up: $('up'), belly: $('belly')};
const INTO = {up: 'stand', belly: 'bellyin'}, OUT = {up: 'sit', belly: 'bellyout'};
let pose = 'sit', busy = false, queued = null, lastTouch = Date.now();
function setBase(p) {
  pose = p; const v = BASE[p];
  v.currentTime = 0; v.playbackRate = 1; v.play().catch(() => {});
  for (const k in BASE) { BASE[k].classList.toggle('on', k === p); if (k !== p) BASE[k].pause(); }
}
async function play(name, end) {
  clip.src = await load(name);
  clip.classList.toggle('real', REAL.has(name));
  clip.currentTime = 0;
  await clip.play();
  pantVol(REAL.has(name) ? .8 : 0);
  const s = SOUNDS.has(name) ? sound(name) : null;
  clip.classList.add('on');
  await new Promise(done => {
    const t = setTimeout(done, (clip.duration || 5) * 1000 + 1500);
    clip.onended = clip.onerror = () => { clearTimeout(t); done(); };
  });
  setBase(end);
  await wait(60);
  clip.classList.remove('on');
  pantVol(.5);
  await wait(REAL.has(name) ? 450 : 170);
  s?.stop();
}
async function go(p) {
  if (pose === p) return;
  if (pose !== 'sit') {
    // leave the belly loop at the end of a wriggle, so the join does not show
    if (pose === 'belly') { const v = BASE.belly; v.playbackRate = 1.5; for (let i = 0; i < 60 && Math.abs(v.currentTime / v.duration - .5) > .04; i++) await wait(25); }
    await play(OUT[pose], 'sit');
  }
  if (p !== 'sit') { await play(INTO[p], p); }
}
async function perform(name) {
  if (!TRICKS[name]) return;
  if (busy) { queued = name; return; }
  busy = true; lastTouch = Date.now(); low = LOW.has(name); seat();
  try {
    if (name === 'roll') { await go('belly'); tickled = 0; }
    else if (name === 'stand') await go('up');
    else if (name === 'sit') await go('sit');
    else if (name === 'eat' || name === 'drink') { load(name).catch(() => {}); await go('up'); save[name] = Date.now(); store(); await play(name, 'up'); }
    else { await go('sit'); await play(name, 'sit'); }
  } catch { clip.classList.remove('on'); }
  busy = false; lastTouch = Date.now(); low = pose === 'belly'; if (!queued) seat();
  if (queued) { const q = queued; queued = null; return perform(q); }
}

let sayT;
function say(t, ms, act) {
  if (act) low = LOW.has(act);
  const el = $('say'); el.textContent = t; seat(); el.classList.add('on');
  clearTimeout(sayT); sayT = setTimeout(() => el.classList.remove('on'), ms || 2200 + t.length * 55);
}

// The bubble sits low, on the boards, and only goes up top when her head is down low.
let low = false, lift = 0;
function seat() {
  const el = $('say'); const high = low || lift > 0; el.classList.toggle('top', high);
  el.style.bottom = high ? '' : (view.parentNode.clientHeight - view.clientHeight + 14 + ($('game').hidden ? 0 : $('game').offsetHeight)) + 'px';
}
const LOW = new Set(['roll', 'down', 'eat', 'drink']);

/* ---------- tricks, with the odd bit of selective hearing ---------- */
let asks = 0, fibbed = 0;
function trick(name) {
  asks++;
  if (asks - fibbed > 6 && Math.random() < .2 && !game) {
    fibbed = asks;
    const other = pick(['zoom', 'roll', 'shake', 'kiss'].filter(n => n !== name));
    say(`${TRICKS[name].label}? I heard ${TRICKS[other].label.toLowerCase()}.`);
    return perform(other);
  }
  if (name === 'sit' && pose === 'sit') { say(pick(['I am ALREADY sitting. Pay the dog.', 'Sitting. Nailed it.'])); return perform('tilt'); }
  if (name === 'stand' && pose === 'up') { say(pick(['I am up! I am up!', 'This is me standing. Impressive, hey?'])); return; }
  if (name === 'roll' && pose === 'belly') { say('Already here. Tickle!'); return; }
  if (name === 'eat' && Date.now() - (save.eat || 0) < 90000) { say(pick(['SECOND DINNER! Do not tell Dad.', 'Nobody has fed me. Ever.', 'I have room. I always have room.']), 0, name); love(1); return perform(name); }
  say(pick(TRICKS[name].say), 0, name); love(1);
  return perform(name);
}
const row = $('row');
const GAMES = {toss: ['Treat toss', toss], bubbles: ['Bubbles', bubbles], bowls: ['Bowl shuffle', bowls]};
const button = (label, cls, fn) => { const b = document.createElement('button'); b.textContent = label; b.className = cls; b.onclick = fn; row.append(b); };
const FIRST = ['eat', 'drink', 'roll', 'catch', 'paw', 'kiss', 'stand', 'sit'];
for (const n of FIRST) button(TRICKS[n].label, '', () => trick(n));
for (const k in GAMES) button(GAMES[k][0], 'g', () => { endGame(); GAMES[k][1](); });
for (const n in TRICKS) if (TRICKS[n].label && !FIRST.includes(n)) button(TRICKS[n].label, '', () => trick(n));

/* ---------- talking ---------- */
let sample = null, dict = null;
const claude = window.claude;
claude?.use?.('sample').then(s => sample = s).catch(() => {});
claude?.use?.('dictation').then(d => { if (d) { dict = d; wireDictation(); } }).catch(() => {});

function hear(text) {
  const t = text.toLowerCase().replace(/[’]/g, "'");
  for (const [re, act, lines] of HEARS) if (re.test(t)) return {do: act, say: pick(lines || TRICKS[act].say)};
  const w = t.match(/[a-z']{5,}/g);
  return {do: 'tilt', say: w && Math.random() < .5 ? `"${pick(w)}"? Can I eat it?` : pick(PUZZLED), unsure: true};
}
const BRAIN = `You are Summer, a real family's silly, food-mad, deeply loving female boxer dog in country Australia. You are talking with your Mum, who adores you. Reply in Summer's own thoughts: one or two short, funny, warm sentences, at most 22 words, plain words, no emoji, no asterisks. Answer what she actually said. Be goofy, a bit dramatic, loyal, easily distracted by food, birds and naps. If she sounds sad, be gentle and comforting first. If something is serious or urgent, stay kind and tell her to ring someone who can help. Never say you are an AI or a game unless she sincerely asks.
Also choose one action that fits: eat (dinner from her bowl), drink (water from her bowl), stand, sit, paw, spin, roll (belly up for tickles), speak, kiss, zoom, down, shake, cuddle, catch (eat a treat), tilt (just listening). If she asks for a trick, do that trick.
Answer with JSON only: {"say":"...","do":"..."}`;

let thinking = false;
async function talk(text) {
  text = text.trim().slice(0, 240); if (!text || thinking) return;
  lastTouch = Date.now();
  const quick = hear(text);
  let r = quick;
  // Plain commands are answered on the spot. Real conversation goes to Claude when it is there.
  if (sample && (quick.unsure || text.split(/\s+/).length > 3)) {
    thinking = true; say('…', 12000); perform('tilt');
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 12000);
    try {
      const past = save.chat.slice(-10).map(c => `Mum: ${c[0]}\nSummer: ${c[1]}`).join('\n');
      const v = await sample.json(`${BRAIN}\n\n${past ? 'Earlier chat:\n' + past + '\n\n' : ''}Mum: ${text}`, {signal: stop.signal, cache: false});
      if (v && typeof v.say === 'string' && v.say) r = {say: v.say.slice(0, 200), do: TRICKS[v.do] ? v.do : quick.do};
    } catch (e) { if (e?.code === 'not_granted') sample = null; }
    clearTimeout(t); thinking = false;
  }
  say(r.say, 0, r.do); love(1);
  if (r.do !== 'tilt' || !busy) perform(r.do);
  save.chat = [...save.chat, [text, r.say]].slice(-30); store();
}
const words = $('words');
$('talk').onsubmit = e => { e.preventDefault(); const t = words.value; words.value = ''; swap(); words.blur(); talk(t); };
const swap = () => { const typed = words.value || !micOK; $('send').hidden = !typed; $('mic').hidden = !!typed; };
words.oninput = swap;

/* typing: Summer stays put, the keyboard slides over the bottom and only the talk box rises above it */
const app = $('app'), vv = window.visualViewport;
function settle() {
  if (!vv || vv.scale > 1.05) return;
  const typing = document.activeElement === words;
  lift = typing ? Math.max(0, app.offsetHeight - vv.height) : 0;
  if (lift < 90) lift = 0;                         // a toolbar moving, not a keyboard
  app.style.transform = typing && vv.pageTop > 0 ? `translateY(${vv.pageTop}px)` : '';
  $('talk').style.transform = lift ? `translateY(${-lift}px)` : '';
  $('talk').classList.toggle('up', lift > 0);
  seat();
}
let tall = 0;
const measure = () => { if (document.activeElement !== words) tall = app.offsetHeight; };
measure(); addEventListener('resize', measure);
words.addEventListener('touchend', e => { if (document.activeElement !== words) { e.preventDefault(); words.focus({preventScroll: true}); } });
words.addEventListener('focus', () => { app.style.height = tall + 'px'; settle(); });
words.addEventListener('blur', () => { app.style.height = ''; settle(); scrollTo(0, 0); });
vv?.addEventListener('resize', settle); vv?.addEventListener('scroll', settle); addEventListener('scroll', settle);

/* microphone: Claude's dictation where offered, else the browser's own */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let micOK = !!SR, live = false, rec;
const setLive = on => { live = on; $('mic').classList.toggle('live', on); $('mic').textContent = on ? 'Listening' : 'Talk'; pantVol(on ? 0 : .5); if (!on) { words.value = ''; swap(); } };
function noMic() { micOK = false; setLive(false); words.placeholder = 'Type, or use your keyboard mic'; say('My ears are not working here. Tap the box and use the mic on your keyboard.', 6000); }
function wireDictation() {
  micOK = true; swap();
  dict.onPartial(({text}) => { words.value = text; });
  dict.onFinal(({text}) => { if (!live) return; dict.stop(); setLive(false); talk(text); });
  dict.onState(({state}) => { if (state === 'idle' && live) setLive(false); });
}
$('mic').onclick = () => {
  lastTouch = Date.now();
  if (live) { dict ? dict.stop() : rec?.stop(); return setLive(false); }
  setLive(true);
  if (dict) { dict.start().catch(e => { setLive(false); if (e?.code === 'not_granted') { dict = null; SR ? 0 : noMic(); } }); return; }
  rec = new SR(); rec.lang = 'en-AU'; rec.interimResults = true;
  let last = '';
  const mine = rec, dead = setTimeout(() => { if (live && rec === mine) { try { mine.abort(); } catch {} noMic(); } }, 6000);
  rec.onstart = () => clearTimeout(dead);
  rec.onresult = e => { last = [...e.results].map(x => x[0].transcript).join(' '); words.value = last; };
  rec.onerror = e => { clearTimeout(dead); if (/not-allowed|audio-capture|service/.test(e.error)) { last = ''; noMic(); } };
  rec.onend = () => { clearTimeout(dead); if (live) setLive(false); if (last) talk(last); };
  try { rec.start(); } catch { noMic(); }
};
swap();

/* ---------- touching her ---------- */
// Turns a touch into a place on the video (0..1), allowing for the cropped edges.
function spot(e) {
  const r = view.getBoundingClientRect(), a = 768 / 1344;
  const w = Math.max(r.width, r.height * a), h = w / a;
  return [(e.clientX - r.left + (w - r.width) / 2) / w, (e.clientY - r.top + (h - r.height) / 2) / h];
}
function place(x, y) {
  const r = view.getBoundingClientRect(), a = 768 / 1344;
  const w = Math.max(r.width, r.height * a), h = w / a;
  return [x * w - (w - r.width) / 2, y * h - (h - r.height) / 2];
}
let stroke = 0, prev = null, patted = 0;
// Belly up: the more she is tickled the faster she wriggles. She rolls back over when it stops.
let tickled = 0, heat = 0, bits2 = 0;
function tickle(e, d) {
  lastTouch = Date.now(); heat = Math.min(1, heat + d / 900); bits2 += d;
  if (bits2 < 200) return;
  bits2 = 0; tickled++; heart(e.offsetX, e.offsetY); navigator.vibrate?.(10);
  if (tickled % 5 === 1) say(pick(TICKLES));
  if (tickled % 6 === 0) love(1);
  if (tickled === 40) { say('THAT IS THE SPOT! Zoomies!'); love(5); perform('zoom'); }
}
setInterval(() => {
  if (pose !== 'belly' || busy) { heat = 0; return; }
  heat = Math.max(0, heat - .035);
  BASE.belly.playbackRate = .6 + heat * 2;
  if (panting?.src) panting.src.playbackRate.value = 1 + heat * .5;
  pantVol(.5 + heat * .5);
  if (Date.now() - lastTouch > 9000) { say(tickled ? 'Is that it? I had more belly.' : 'Nobody tickled me. I will remember this.'); perform('sit'); }
}, 100);
view.onpointerdown = e => { if (e.target === fx) return; prev = e; stroke = 0; view.setPointerCapture?.(e.pointerId); };
view.onpointermove = e => {
  if (!prev) return;
  const [x, y] = spot(e);
  if (x > .2 && x < .82 && y > .2 && y < .93) stroke += Math.hypot(e.clientX - prev.clientX, e.clientY - prev.clientY);
  if (pose === 'belly' && !busy) return tickle(e, Math.hypot(e.clientX - prev.clientX, e.clientY - prev.clientY)), prev = e;
  prev = e; lastTouch = Date.now();
  if (stroke > 260) {
    stroke = 1; patted++; heart(e.offsetX, e.offsetY); navigator.vibrate?.(12);
    if (patted % 3 === 1) say(pick(PATS));
    if (patted % 4 === 0) love(1);
    if (patted % 12 === 0) perform(pick(['roll', 'kiss']));
  }
};
view.onpointerup = view.onpointercancel = e => {
  if (prev && stroke < 14 && e.type === 'pointerup' && !busy) {
    const [x, y] = spot(e), nose = pose === 'up' ? [.34, .375] : [.47, .325];
    if (pose === 'belly') { tickle(e, 200); prev = null; return; }
    if (Math.hypot((x - nose[0]) * .57, y - nose[1]) < .05) { say('You booped it. You booped the snoot.'); perform('shake'); love(1); }
    else if (y > .8 && x > .2 && x < .8) trick('paw');
    else if (y > .47 && x > .28 && x < .8) { say('Tickle it! Rub it! Do not stop!', 0, 'roll'); perform('roll'); love(1); }
    else if (y > .2 && x > .22 && x < .75) { say(pick(PATS)); heart(e.offsetX, e.offsetY); }
    else { say('Are we looking over there? I am looking over there.'); perform('tilt'); }
  }
  prev = null;
};

/* ---------- hearts and bubbles, drawn over the video ---------- */
let bits = [], bub = [], last = 0;
function heart(x, y) {
  if (x == null) { [x, y] = place(.47, .3); x += (Math.random() - .5) * 150; }
  bits.push({x, y, vx: (Math.random() - .5) * 40, vy: -90 - Math.random() * 60, t: 0, s: 9 + Math.random() * 9});
}
function size() { const r = view.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); fx.width = r.width * d; fx.height = r.height * d; g.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', size); size();
function drawBubble(b) {
  const {x, y, r} = b;
  let q = g.createRadialGradient(x, y, r * .6, x, y, r);
  q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.72, 'rgba(180,225,255,.10)');
  q.addColorStop(.88, `hsla(${b.h},90%,75%,.35)`); q.addColorStop(.96, `hsla(${b.h + 90},90%,80%,.5)`); q.addColorStop(1, 'rgba(255,255,255,.15)');
  g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = r * .07; g.lineCap = 'round';
  g.beginPath(); g.arc(x, y, r * .78, 3.5, 4.4); g.stroke();
  g.lineWidth = r * .04; g.beginPath(); g.arc(x, y, r * .8, .5, 1); g.stroke();
}
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (bits.length || bub.length || fx.dirty) {
    g.clearRect(0, 0, fx.width, fx.height); fx.dirty = bits.length + bub.length > 0;
    for (const b of bub) { b.t += dt; b.y -= b.v * dt; b.x += Math.sin(b.t * 1.6 + b.p) * 22 * dt; b.h += 30 * dt; drawBubble(b); }
    bub = bub.filter(b => b.y > -b.r * 2);
    for (const p of bits) {
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      g.globalAlpha = Math.max(0, 1 - p.t / 1.3);
      if (p.drop) { g.fillStyle = '#e8f7ff'; g.beginPath(); g.arc(p.x, p.y, p.s, 0, 7); g.fill(); p.vy += 500 * dt; }
      else { const s = p.s; g.fillStyle = '#ff5f6d'; g.beginPath(); g.moveTo(p.x, p.y + s); g.bezierCurveTo(p.x - s * 2, p.y - s * .3, p.x - s * .9, p.y - s * 1.5, p.x, p.y - s * .5); g.bezierCurveTo(p.x + s * .9, p.y - s * 1.5, p.x + s * 2, p.y - s * .3, p.x, p.y + s); g.fill(); }
      g.globalAlpha = 1;
    }
    bits = bits.filter(p => p.t < 1.3);
  }
  game?.tick?.(dt);
  requestAnimationFrame(frame);
}

/* ---------- games ---------- */
let game = null;
const BONE = `<svg viewBox="0 0 92 48"><defs><radialGradient id="bn" cx=".4" cy=".25"><stop offset="0" stop-color="#e9b777"/><stop offset=".6" stop-color="#c4843f"/><stop offset="1" stop-color="#8b5523"/></radialGradient></defs><path fill="url(#bn)" d="M22 16C20 3 4 4 6 16c-7 3-7 13 0 16-2 12 14 13 16 0q24-5 48 0c2 13 18 12 16 0 7-3 7-13 0-16C88 4 72 3 70 16q-24 5-48 0z"/><g fill="#7a4a1e"><circle cx="34" cy="24" r="1.6"/><circle cx="46" cy="24" r="1.6"/><circle cx="58" cy="24" r="1.6"/></g></svg>`;
$('bone').innerHTML = BONE;
function endGame() { if (!game) return; game.over = true; game = null; $('game').hidden = true; seat(); $('game').innerHTML = ''; bub = []; fx.dirty = true; fx.classList.remove('play'); }
function setup(html) {
  $('game').innerHTML = `<div id="hud"><span id="score"></span><button id="quit">Finish</button></div>` + html;
  $('game').hidden = false; $('quit').onclick = endGame; if (pose !== 'sit') perform('sit');
}
const best = (k, n) => { const old = save.best[k] || 0; if (n > old) { save.best[k] = n; store(); } return n > old; };

// 1. Stop the pointer in the green. Good throw: she snaps it out of the air. Bad throw: it bounces off her nose.
function toss() {
  setup(`<div id="bar"><div id="zone"></div><div id="pin"></div></div><button id="throw">Throw!</button>`);
  let n = 0, got = 0, t = 0, on = true, zone = [.36, .28];
  const me = game = {tick(dt) { if (!on) return; t += dt * (1 + n * .16); $('pin').style.left = pos() * 100 + '%'; }};
  const pos = () => .5 - Math.cos(t * 2.4) / 2;
  const draw = () => { $('zone').style.cssText = `left:${zone[0] * 100}%;width:${zone[1] * 100}%`; $('score').textContent = `Throw ${Math.min(n + 1, 6)} of 6, caught ${got}`; };
  draw(); say('Throw it. Throw it. THROW IT.');
  $('throw').onclick = async () => {
    if (!on || busy) return; on = false; $('throw').disabled = true;
    const p = pos();
    if (p >= zone[0] && p <= zone[0] + zone[1]) { got++; love(2); say(pick(TRICKS.catch.say)); await perform('catch'); }
    else { await bonk(); say(pick(['Ow. That was my face.', 'I was not ready!', 'Was that for me or for the wall?'])); await perform('shake'); }
    if (me.over) return;
    if (++n >= 6) { const top = best('toss', got); $('game').innerHTML = ''; endGame(); say(`Six throws, ${got} in my tummy.${top ? ' A new record!' : ''}`, 5000); if (got >= 5) perform('zoom'); return; }
    const w = .28 - n * .032; zone = [.06 + Math.random() * (.88 - w), w]; draw(); on = true; $('throw').disabled = false;
  };
}
function bonk() {
  const [nx, ny] = place(.47, .32), h = view.clientHeight, x0 = view.clientWidth / 2;
  return $('bone').animate([
    {transform: `translate(${x0 - 35}px,${h}px) scale(1.5)`, opacity: 1},
    {transform: `translate(${nx - 35}px,${ny - 20}px) rotate(400deg) scale(.7)`, opacity: 1, offset: .5, easing: 'ease-out'},
    {transform: `translate(${nx + 50}px,${ny - 90}px) rotate(560deg) scale(.75)`, opacity: 1, offset: .7, easing: 'ease-in'},
    {transform: `translate(${nx + 130}px,${h + 40}px) rotate(900deg) scale(1.1)`, opacity: 1}], {duration: 950}).finished.catch(() => {});
}

// 2. Pop bubbles for thirty seconds.
function bubbles() {
  setup(''); fx.classList.add('play');
  let left = 30, n = 0, next = 0; say('BUBBLES! Get them! Get them all!');
  game = {tick(dt) {
    left -= dt; next -= dt;
    if (next <= 0) { next = .55 - (30 - left) * .009; const r = 22 + Math.random() * 30; bub.push({x: r + Math.random() * (view.clientWidth - r * 2), y: view.clientHeight + r, r, v: 90 + Math.random() * 90 + (30 - left) * 3, p: Math.random() * 7, h: Math.random() * 360, t: 0}); }
    const s = `${n} popped, ${Math.max(0, Math.ceil(left))}s`; if ($('score').textContent !== s) $('score').textContent = s;
    if (left <= 0) { const top = best('bubbles', n); endGame(); love(3); say(`We got ${n}!${top ? ' That is our record!' : ''} I licked some.`, 5000); perform('zoom'); }
  }};
  fx.onpointerdown = e => {
    if (!game) return;
    const i = bub.findLastIndex(b => Math.hypot(b.x - e.offsetX, b.y - e.offsetY) < b.r + 12); if (i < 0) return;
    const b = bub.splice(i, 1)[0]; n++; navigator.vibrate?.(8); pop();
    for (let k = 0; k < 10; k++) { const a = k * .63; bits.push({drop: 1, x: b.x + Math.cos(a) * b.r, y: b.y + Math.sin(a) * b.r, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, t: .7, s: 1.5 + Math.random() * 2}); }
    if (n % 9 === 0 && !busy) { say(pick(['Mine! That one was mine!', 'It tastes like soap. More!', 'Bubble! BUBBLE!'])); perform(pick(['speak', 'spin', 'shake'])); }
  };
}
function pop() {
  if (!ac) return; const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime;
  o.frequency.setValueAtTime(500 + Math.random() * 300, t); o.frequency.exponentialRampToValueAtTime(1500, t + .06);
  v.gain.setValueAtTime(.16, t); v.gain.exponentialRampToValueAtTime(.001, t + .09); o.connect(v).connect(master); o.start(); o.stop(t + .1);
}

// 3. Watch the biscuit, follow the bowl.
function bowls() {
  const steel = i => `<svg viewBox="0 0 120 84" preserveAspectRatio="none"><defs><linearGradient id="st${i}"><stop offset="0" stop-color="#5d5f63"/><stop offset=".18" stop-color="#d9dde0"/><stop offset=".32" stop-color="#8d9196"/><stop offset=".55" stop-color="#f4f6f7"/><stop offset=".75" stop-color="#94989d"/><stop offset="1" stop-color="#4c4e52"/></linearGradient></defs><path fill="url(#st${i})" d="M24 10Q60 0 96 10L112 72H8z"/><ellipse cx="60" cy="10" rx="36" ry="6" fill="#c9cdd1"/><path fill="url(#st${i})" d="M4 70h112q4 0 4 6t-4 7H4q-4 0-4-7t4-6z"/></svg>`;
  setup(`<div id="bowls">${[0, 1, 2].map(i => `<button class="bowl" aria-label="Bowl ${i + 1}">${steel(i)}<i>${BONE}</i></button>`).join('')}</div>`);
  const me = game = {}, els = [...document.querySelectorAll('.bowl')], at = [0, 1, 2];
  let round = 0, can = false, has = 0;
  const put = ms => els.forEach((b, i) => { b.style.transitionDuration = ms + 'ms'; b.style.transform = `translateX(${at[i] * 122}%)`; });
  const score = () => $('score').textContent = `Round ${round}, best ${save.best.bowls || 0}`;
  put(0);
  async function go() {
    round++; score(); can = false;
    has = Math.floor(Math.random() * 3); els.forEach((b, i) => { b.classList.remove('up'); b.classList.toggle('has', i === has); });
    await wait(500); if (me.over) return; els[has].classList.add('up'); say('Watch the biscuit. I am watching the biscuit.');
    await wait(1200); if (me.over) return; els[has].classList.remove('up'); await wait(400);
    const ms = Math.max(130, 430 - round * 40);
    for (let k = 0; k < 3 + round; k++) {
      if (me.over) return;
      const a = Math.floor(Math.random() * 3), b = (a + 1 + Math.floor(Math.random() * 2)) % 3;
      [at[a], at[b]] = [at[b], at[a]]; put(ms); await wait(ms + 50);
    }
    if (me.over) return; can = true; say('Which one? I think it is all of them.');
  }
  els.forEach((b, i) => b.onclick = async () => {
    if (!can) return; can = false; b.classList.add('up'); await wait(550); if (me.over) return;
    if (i === has) { love(2); best('bowls', round); say(pick(['YOU FOUND IT! Hand it over.', 'We are geniuses. Mostly you.'])); els[has].classList.remove('has'); await perform('catch'); if (!me.over) go(); }
    else { els[has].classList.add('up'); say('Empty! Who hides a biscuit from a DOG?'); await perform('speak'); if (me.over) return; const r = round; endGame(); say(`We got to round ${r}. Play again?`); }
  });
  go();
}

/* ---------- a mind of her own ---------- */
let gap = 16000;
setInterval(() => {
  if (!started || busy || pose === 'belly' || game || live || thinking || document.hidden || document.activeElement === words) return;
  if (Date.now() - lastTouch < gap) return;
  lastTouch = Date.now(); gap = 14000 + Math.random() * 14000;
  const hrs = k => (Date.now() - (save[k] || 0)) / 36e5;
  if (Math.random() < .3 && hrs('eat') > 4) return say(pick(HUNGRY));
  if (Math.random() < .3 && hrs('drink') > 3) return say(pick(THIRSTY));
  if (Math.random() < .2) return perform(pose === 'up' ? 'sit' : 'stand');
  const [act, line] = pick(IDLE_THOUGHTS); say(line, 0, act); if (act) perform(act);
}, 1000);

/* ---------- start ---------- */
let started = false;
load('idle').then(u => { idle.src = u; idle.classList.add('on'); const b = $('go'); b.disabled = false; b.textContent = 'Say hello'; })
  .catch(() => { $('go').textContent = 'Could not load. Please reopen.'; });
$('go').onclick = () => {
  started = true; $('start').classList.add('off'); setTimeout(() => $('start').hidden = true, 450);
  idle.play().catch(() => {});
  for (const k of ['up', 'belly']) load(k).then(u => { BASE[k].src = u; BASE[k].load(); }).catch(() => {});
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) { ac = new AC(); master = ac.createGain(); master.connect(ac.destination); ac.resume(); panting = sound('idle', .5, true); }
  size(); requestAnimationFrame(frame);
  const seen = save.love > 0;
  setTimeout(() => { say(seen ? pick(['MUM! You came BACK!', 'You are home! I guarded everything!']) : 'MUM! Pat my head! Feed me! Tickle my belly!', 4500); perform(seen ? 'zoom' : 'speak'); }, 500);
  (async () => { for (const n of ['stand', 'bellyin', 'bellyout', 'sit', ...Object.keys(TRICKS).filter(n => !['stand', 'sit', 'roll'].includes(n))]) { await load(n).catch(() => {}); if (ac && SOUNDS.has(n)) loadSound(n).catch(() => {}); } })();
};
}
