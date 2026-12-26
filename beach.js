{
// Summer at the beach: no words, no buttons, everything is a touch.
//   swipe up      throw the ball, she fetches it      double tap    a treat
//   swipe down    lie down                            hold          belly up, then rub to tickle
//   swipe across  spin                                rub           pats
//   tap nose, feet, or her                            sneeze, paw, head tilt
//   two fingers   up stand, down sit, tap bark
// Her clips are packed: colour on the left, cut-out top right, shadow bottom right. All positions below are in
// the clip's own 768 x 1344 picture. Depth is 1 at her feet; HOR is the horizon.
const HOR = 487, NEAR = 778;
const $ = id => document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, ms));
const pick = a => a[Math.floor(Math.random() * a.length)], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const stage = $('stage'), cv = $('gl'), top2 = $('top'), g = top2.getContext('2d');
const Q = new URLSearchParams(location.search);

/* ---------- picture ---------- */
const gl = cv.getContext('webgl', {alpha: false, antialias: false, powerPreference: 'low-power'});
const VS = 'attribute vec2 a;varying vec2 u;void main(){u=a*.5+.5;gl_Position=vec4(a,0,1);}';
const FS = `precision highp float;varying vec2 u;
uniform sampler2D bg,A,B;uniform vec4 view;uniform float t,mixB,run,age,seed;uniform vec3 wA,wS,wK,TA,TB;
uniform vec4 ball;uniform vec3 bsh;uniform float roll,bfront,lip;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float lace(vec2 p){p+=vec2(n(p*1.7),n(p*1.7+9.))*.7;vec2 i=floor(p),f=fract(p);float a=8.,b=8.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y);vec2 q=i+o;float d=length(o+vec2(h(q),h(q+7.7))-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return 1.-smoothstep(.02,.2,b-a);}
vec2 toBg(vec2 p){return vec2((p.x+113.)/.92/1080.,((p.y-487.)/.92+604.)/1920.);}
vec3 back(vec2 p){vec2 q=toBg(p);if(q.y<.02)q.y=.02+(q.y-.02)*.2;return texture2D(bg,clamp(q,.001,.999)).rgb;}
void dog(sampler2D s,vec2 p,vec3 T,out vec4 c,out float sh){c=vec4(0);sh=0.;p=vec2(376.+(p.x-T.x)*T.z/T.y,HOR+(p.y-HOR)/T.y);
 if(p.x<2.||p.x>766.||p.y<1.||p.y>1343.)return;vec2 q=p/vec2(768.,1344.);
 vec2 kq=vec2(clamp(q.x*768.,3.,764.)/1152.,q.y);vec3 k=texture2D(s,kq).rgb;
 if(T.y<.6){vec2 o=vec2(1.1/1152.,.45/1344.),e=vec2(-.45/1152.,1.1/1344.);k=(texture2D(s,kq+o).rgb+texture2D(s,kq-o).rgb+texture2D(s,kq+e).rgb+texture2D(s,kq-e).rgb)*.25*vec3(.93,.89,.88);}
 vec2 r=clamp(q*vec2(384.,672.),1.,vec2(382.5,670.5).y);r.x=min(r.x,382.5);
 float a=texture2D(s,vec2((768.+r.x)/1152.,r.y/1344.)).g;a=smoothstep(.1,.92,a);
 sh=texture2D(s,vec2((768.+r.x)/1152.,(672.+r.y)/1344.)).g;sh=max(0.,(sh-.06)/.94);c=vec4(k*a,a);}
vec4 ballAt(vec2 p){float r=ball.z;if(r<1.)return vec4(0);vec2 d=(p-ball.xy)/r;float l=dot(d,d);if(l>1.05)return vec4(0);
 float a=1.-smoothstep(1.-2.5/r,1.+.8/r,sqrt(l));vec3 N=vec3(d,sqrt(max(0.,1.-l)));
 float c=cos(roll),s=sin(roll);vec3 m=vec3(N.x,c*N.y-s*N.z,s*N.y+c*N.z);m=vec3(.8*m.x-.6*m.z,m.y,.6*m.x+.8*m.z);
 float sm=abs(m.y-.42*(m.x*m.x-m.z*m.z)*1.5);float line=1.-smoothstep(.05,.11,sm);
 float fz=n(m.xy*34.+m.z*20.)*.5+n(m.xz*60.)*.5;
 vec3 k=mix(vec3(.80,.89,.20),vec3(.95,.96,.90),line)*(.86+.24*fz);
 float li=clamp(dot(N,normalize(vec3(-.35,-.8,.55))),0.,1.);k*=.42+.72*li;k+=vec3(.16,.12,.05)*clamp(N.y,0.,1.)*.6;
 if(lip>0.){float e=d.y+.38-.3*d.x*d.x;a*=smoothstep(-.06,.05,e);k*=mix(.35,1.,smoothstep(0.,.55,e));}
 return vec4(k*a,a);}
void main(){vec2 p=vec2(view.x+u.x*view.z,view.y+(1.-u.y)*view.w);
 vec3 c;float s=(p.y-HOR)/778.;float shore=487.+(702.-604.+.04*(p.x+113.)/.92)*.92;
 if(p.y<HOR+1.||p.x<-1000.)c=back(p);
 else{
  // the breakers already in the picture roll in towards the beach
  float w=smoothstep(HOR+6.,HOR+26.,p.y)*(1.-smoothstep(shore-4.,shore+4.,p.y));
  if(w>0.){float f=t/7.,a=fract(f),b=fract(f+.5);float sw=sin(p.x*.012+t*.7)*1.6+sin(p.x*.031-t*1.1)*.8;
   float k=8.+(p.y-HOR)*.22;vec3 x=back(p-vec2(sw,(a-.5)*k+sw*.4)),y=back(p-vec2(-sw,(b-.5)*k-sw*.4));
   c=mix(back(p),mix(x,y,abs(a-.5)*2.),w);
   float gl2=n(vec2(p.x*.25+t*1.5,p.y*2.2-t*3.));c+=smoothstep(.86,1.,gl2)*.13*w;}
  else c=back(p);
  // the wash runs up the sand and slides back out
  if(p.y>shore-10.&&p.y<1040.){
   float Z=1./s,X=(p.x-384.)/778.*Z;float Z0=778./(shore-HOR);
   float jag=(n(vec2(X*1.1+seed*3.1,seed))-.5)*1.5+(n(vec2(X*3.7,seed+t*.12))-.5)*.42+(n(vec2(X*11.,seed*2.+t*.3))-.5)*.12;
   float L=min(4.6,Z0-3.8);float Zw=Z0+.1-run*L+jag*run;float wet=0.;
   for(int i=0;i<3;i++){float a=i==0?wA.x:i==1?wA.y:wA.z,e=i==0?wS.x:i==1?wS.y:wS.z,k=i==0?wK.x:i==1?wK.y:wK.z;
    wet=max(wet,k*smoothstep(-.25,.35,Z-(Z0-a*L+(n(vec2(X*1.1+3.1*e,e))-.5)*1.5*a)));}
   vec3 sky=back(vec2(p.x+sin(p.y*.4+t)*1.5,HOR-(p.y-HOR)*.9-14.));
   c=mix(c,c*vec3(.66,.63,.62),wet*.85);c=mix(c,sky,wet*.2*smoothstep(3.2,7.,Z));
   float d=Z-Zw;float px=Z*Z/778.;float in1=smoothstep(-px,px,d);
   if(in1>0.){
    vec2 wob=vec2(n(vec2(X*7.,Z*3.-t*1.4)),n(vec2(X*6.+4.,Z*4.+t)))-.5;
    vec3 r=back(vec2(p.x+wob.x*16.,HOR-(p.y-HOR)*.8-20.+wob.y*30.));
    vec3 sea=mix(vec3(.55,.68,.66),r,.55);float deep=clamp(d*.5+.18,0.,1.);
    vec3 film=mix(c*vec3(.8,.86,.86),sea,.25+.6*deep);film+=smoothstep(.66,.9,n(vec2(X*9.+t*.5,Z*7.-t*1.2)))*.09;
    float edge=exp(-d*mix(4.6,10.,age))*(.75+.5*n(vec2(X*16.,Z*14.+t*.4)));
    float lc=lace(vec2(X*4.2,(Z-Zw*.75)*2.3+seed*5.))*1.05+lace(vec2(X*10.,(Z-Zw*.75)*6.))*.35;
    float body=exp(-d*mix(.42,1.1,age))*(1.-age*.72);
    float fo=clamp(edge*1.15*(1.-age*.45)+lc*body,0.,1.);
    float px2=smoothstep(7.,4.5,Z);fo=mix(max(fo,body*.38),fo,px2);
    film=mix(film,vec3(.97,.985,.99)*(.86+.14*n(vec2(X*22.,Z*18.))),fo*.95);
    // the thin dark line of water just ahead of the foam
    c=mix(c,film,in1);}
   c*=1.-.22*smoothstep(-.10,-.0,d)*(1.-in1);
  }}
 vec4 a,b;float sa,sb;dog(A,p,TA,a,sa);if(mixB>0.){dog(B,p,TB,b,sb);a=mix(a,b,mixB);sa=mix(sa,sb,mixB);}
 if(p.y>HOR){c*=1.-vec3(.66,.60,.50)*sa;
  if(bsh.z>0.){vec2 q=(p-bsh.xy)/vec2(bsh.z,bsh.z*.34);float o=smoothstep(1.25,.1,length(q));c*=1.-vec3(.62,.56,.46)*o*ball.w;}}
 vec4 bl=ballAt(p);if(bfront<.5)c=c*(1.-bl.a)+bl.rgb;
 // she picks up the beach light: a touch brighter, warm bounce from the sand below
 vec3 k=a.rgb;float low=smoothstep(700.,1250.,p.y);k=k*vec3(1.10,1.09,1.07)+a.a*vec3(.030,.022,.008)*low;
 c=c*(1.-a.a)+k;if(bfront>.5)c=c*(1.-bl.a)+bl.rgb;
 gl_FragColor=vec4(c,1);}`.replaceAll('HOR', HOR + '.');
function shader(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; }
let U, tex;
function setup() {
  const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
  U = new Proxy({}, {get: (o, k) => o[k] ??= gl.getUniformLocation(p, k)});
  tex = [0, 1, 2].map(i => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0])); return x; });
  gl.uniform1i(U.bg, 0); gl.uniform1i(U.A, 1); gl.uniform1i(U.B, 2);
}
setup();
function put(i, src) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); } catch {} }
const beach = new Image(); const beachUp = new Promise(r => { beach.onload = () => { put(0, beach); r(); }; }); beach.src = 'beach.jpg';
cv.addEventListener('webglcontextlost', e => e.preventDefault());
cv.addEventListener('webglcontextrestored', () => { setup(); put(0, beach); });

let Dmax = 2, V = [0, 0, 1, 1], S = 1, D = 1, X0 = 0, pan = 0;                    // part of the picture on screen, screen px per picture px
function size() {
  // opened from the home screen an iPhone leaves the bottom strip out of the page height
  const solo = navigator.standalone || matchMedia('(display-mode: standalone)').matches, tall = screen.height;
  stage.style.height = (solo && innerHeight > innerWidth && tall > innerHeight && tall - innerHeight < 150 ? tall : innerHeight) + 'px';
  const w = stage.clientWidth, h = stage.clientHeight; D = Math.min(devicePixelRatio || 1, Dmax);
  for (const c of [cv, top2]) { const cw = Math.round(w * D), ch = Math.round(h * D); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } }
  let vh = 1405, vw = vh * w / h; if (vw > 720) { vw = 720; vh = vw * h / w; }
  X0 = Math.max(3, 376 - vw / 2); V = [X0, 1352 - vh, vw, vh]; S = w / vw;
  gl.viewport(0, 0, cv.width, cv.height); g.setTransform(D * S, 0, 0, D * S, -V[0] * D * S, -V[1] * D * S);
}
addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 300)); addEventListener('pageshow', () => setTimeout(size, 300)); size();
const at = e => { const r = stage.getBoundingClientRect(); return [V[0] + (e.clientX - r.left) / S, V[1] + (e.clientY - r.top) / S]; };

/* ---------- sound starts with the first touch ---------- */
let ac, bufs = {}, pant;
const LOUD = new Set(['tilt', 'paw', 'speak', 'down', 'catch', 'shake', 'spin', 'zoom', 'bellyin']);
const buf = n => bufs[n] ??= fetch(`sounds/${n}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).catch(() => { delete bufs[n]; });
async function sound(n, vol = 1, loop, from = 0, rate = 1) {
  if (!ac) return; const b = await buf(n); if (!b) return;
  const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = b; s.loop = !!loop; v.gain.value = vol; s.connect(v).connect(ac.destination); s.playbackRate.value = rate; s.start(0, from); return {s, v: v.gain};
}
function wake() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); ac.resume(); sound('sea', .5, true); sound('idle', .35, true).then(p => pant = p); for (const n of LOUD) buf(n);
}
const pantTo = v => pant?.v.setTargetAtTime(v, ac.currentTime, .15);
function thud(v) {                                      // ball on sand
  if (!ac || v < .02) return; const o = ac.createOscillator(), k = ac.createGain(), n = ac.currentTime;
  o.frequency.setValueAtTime(170, n); o.frequency.exponentialRampToValueAtTime(65, n + .09); k.gain.setValueAtTime(v, n); k.gain.exponentialRampToValueAtTime(.001, n + .13); o.connect(k).connect(ac.destination); o.start(); o.stop(n + .15);
}

/* ---------- Summer ---------- */
// Six players. 0 and 1 always hold her sitting and standing, open and ready, so she never waits for them; the rest take turns with the moves.
const vids = [...Array(6)].map((_, i) => { const v = $('v' + i) || document.createElement('video'); v.muted = v.playsInline = true; v.preload = 'auto'; for (const a of ['muted', 'playsinline', 'disablepictureinpicture']) v.setAttribute(a, ''); if (!v.parentNode) stage.insertBefore(v, cv); return v; }), urls = {};
const HOME_OF = {idle: 0, up: 1};
async function grabClip(n) {                             // weak signal: try a few times before giving up
  for (let k = 0; ; k++) try { const r = await fetch(`beach/${n}.mp4?v=3`); if (!r.ok) throw Error(n + ' ' + r.status); return URL.createObjectURL(new Blob([await r.blob()], {type: 'video/mp4'})); }
    catch (e) { if (k > 2) throw e; await wait(500 * 2 ** k); }
}
const load = n => urls[n] ??= grabClip(n).catch(e => { delete urls[n]; throw e; });
const LEFT = new Set(['belly', 'bellyin', 'bellyout']);      // her head is at the far left in these, so the camera slides across
const LOOP = {sit: 'idle', up: 'up', belly: 'belly'}, INTO = {up: 'stand', belly: 'bellyin'}, OUT = {up: 'sit', belly: 'bellyout'};
// Two players take turns: the next clip is ready on its first frame before the current one leaves the screen.
let cur = 0, fade = 0, pose = 'sit', now = '', busy = false, next = null, last = Date.now();
// Where each player's Summer stands: x across, s size (1 = right in front of you), z -1 = mirrored; f moves her with the clip.
const FAR = .25, T = vids.map(() => ({x: 376, s: 1, z: 1, f: null})); let place = 376, away = false;
const RATE = {zoom: .8, dash: .9};
// Two pictures are mixed on screen; slot[i] says which one player i feeds (-1: none, waiting its turn).
const slot = vids.map((_, i) => i ? -1 : 0), held = [0, -1], ready4 = vids.map(() => ''); let side = 0, turn = 2;
const play1 = v => { const p = v.play(); p?.catch(e => { if (e.name === 'NotAllowedError') blocked.add(v); }); };
function open(i, u, from, name) { const v = vids[i]; ready4[i] = name + from; want[i] = from; v.src = u; if (from) v.currentTime = from; v.load(); if (from) v.currentTime = from; }
function spare() { for (let k = 0; k < 4; k++) { const i = 2 + (turn++ - 2) % 4; if (i !== cur && slot[i] < 0) return i; } return 2 + (cur - 1) % 4; }
async function prep(name, from = 0) { try { const u = await load(name); if (!ready4.includes(name + from)) open(spare(), u, from, name); } catch {} }   // open the next move early
function warm(name) { const i = HOME_OF[name] ?? ready4.findIndex((k, j) => j > 1 && k === name + 0); if (i >= 0 && i !== cur && vids[i].src && vids[i].paused) { vids[i].loop = true; vids[i].playbackRate = 1; play1(vids[i]); } }   // set it moving just before it is needed
async function show(name, loop, from = 0, f = null) {
  const u = await load(name); let i = HOME_OF[name] ?? ready4.findIndex((k, j) => j > 1 && k === name + from && j !== cur && slot[j] < 0);
  if (i < 0) i = spare(); if (ready4[i] !== name + from) open(i, u, from, name);
  const v = vids[i]; if (i > 1) ready4[i] = '';
  if (i !== cur) { const s = 1 - side; if (held[s] >= 0) slot[held[s]] = -1; Object.assign(T[i], {x: away ? place : 376, s: away ? FAR : 1, z: 1, f}); if (f) Object.assign(T[i], {x: 376, s: 1}); fresh[i] = false; want[i] = from; held[s] = i; slot[i] = s; }
  v.loop = loop; v.playbackRate = v.defaultPlaybackRate = RATE[name] || 1; play1(v);
  if (i !== cur) {
    for (let k = 0; k < 110 && !fresh[i]; k++) { await wait(16); if (k > 12 && !fresh[i] && v.readyState >= 2 && !v.seeking && v.currentTime > from - .05) grab(i, v.currentTime); if (k % 25 === 24 && v.paused) play1(v); }
    if (!fresh[i]) { slot[i] = -1; held[1 - side] = -1; if (i > 1) ready4[i] = ''; if (!loop) throw Error('no picture: ' + name); }
    const old = cur, ov = vids[cur]; if (slot[i] >= 0) side = slot[i]; cur = i; setTimeout(() => { if (cur !== old) { ov.pause(); if (old < 2) ov.currentTime = 0; } }, 180);
  }
  now = name; moved = performance.now(); return v;
}
const want = vids.map(() => 0);                                      // never show a frame from before the point asked for
const fresh = vids.map(() => false), blocked = new Set(); let primed = false, moved = 0;
const FROM = {tilt: 12, paw: 15, shake: 16, speak: 4, down: 9, spin: 14};                              // skips her sitting still first, so a touch is answered straight away
const TAIL = {tilt: 86, paw: 91, shake: 91, speak: 86, down: 91, spin: 93, catch: 97};                 // back in her sit from here on
const ended = (v, tail, then = away ? 'up' : 'idle') => new Promise(done => { const n = now, t = setInterval(() => {
  if (next && now === n && n !== 'zoom') v.playbackRate = 1.2;                                          // another touch is waiting: no dawdling
  if (Math.min(v.duration, (TAIL[n] || 1e9) / 24) - v.currentTime < .5) warm(then);
  if (v.ended || (away && next) || v.duration - v.currentTime < tail || (TAIL[n] && v.currentTime * 24 >= TAIL[n])) { clearInterval(t); done(); } }, 16); setTimeout(() => { clearInterval(t); done(); }, (v.duration || 5) * 1000 + 2500); });
async function play(name, end, from = (FROM[name] || 0) / 24) {
  const v = await show(name, false, from); if (LOUD.has(name)) sound(name, away ? .22 : .9, false, from); pantTo(0);
  await ended(v, .09, LOOP[end]); pose = end; if (away && next) return; await show(LOOP[end], true); pantTo(away ? .05 : .35);
}
async function go(p) { if (p === pose) return; if (p === 'belly') prep('belly'); if (pose !== 'sit') await play(OUT[pose], 'sit'); if (p !== 'sit') await play(INTO[p], p); }
async function act(name) {
  if (busy) { next = name; return; }
  busy = true; last = Date.now(); const own = name[0] === '~';   // ~ : her own idea
  try {
    if (own) await IDEAS[name.slice(1)]();
    else {
      if (away) await comeBack(); else if (name === 'come') name = 'tilt';
      if (name === 'come') wish = null; else if (name === 'stand') await go('up'); else if (name === 'sit') await go('sit'); else if (name === 'belly') { tickles = 0; await go('belly'); }
      else { await go('sit'); if (name === 'fetch') { await fetchBall(); feel(-.14, .04); if (Math.random() < .35) wish = 'speak'; } else if (name === 'treat') { await treat(); feel(.1, .08); } else await play(name, 'sit'); }
    }
  } catch (e) { console.warn(e); splashing = 0; bone = null; if (mode !== 'rest' && mode !== 'drop') mode = 'rest'; if (pose === 'belly') pose = 'sit'; await show(LOOP[pose], true).catch(() => {}); }
  busy = false; last = Date.now();
  if (next) { const n = next; next = null; act(n); }
}

/* ---------- a mind of her own ---------- */
// e: how much energy she has, l: how loved she feels. Kept between visits.
const mood = {e: .85, l: .5}; try { Object.assign(mood, JSON.parse(localStorage.getItem('beach-mood') || '{}')); mood.e = Math.max(mood.e, .6); } catch {}
function feel(e, l) { mood.e = clamp(mood.e + e, .05, 1); mood.l = clamp(mood.l + l, .1, 1); try { localStorage.setItem('beach-mood', JSON.stringify(mood)); } catch {} }
let wish = null, touched = Date.now(), awayTill = 0, gap = 5000, lastIdea = '';
const rnd = (a, b) => a + Math.random() * (b - a), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const reach = (v, f) => new Promise(done => { const t0 = Date.now(), t = setInterval(() => { if (seen[vids.indexOf(v)] * FPS >= f || v.ended || Date.now() - t0 > 9000) { clearInterval(t); done(); } }, 16); });
const choose = o => { const k = Object.keys(o).filter(n => o[n] > 0 && n !== lastIdea); let q = Math.random() * k.reduce((a, n) => a + o[n], 0); for (const n of k) if ((q -= o[n]) <= 0) return lastIdea = n; return k[0]; };
async function comeBack() {                              // she looks up and comes running
  const X = place - 364; const v = await show('zoom', false, 66 / FPS, f => ({x: 376 + X * (1 - ease((f - 67) / 24))}));
  away = false; pose = 'sit'; touched = Date.now(); sound('zoom', .8, false, 66 / FPS, RATE.zoom); pantTo(0); await ended(v, .09); await show('idle', true); pantTo(.35);
}
async function dash(to, skip = 0) {                      // gallops along the water's edge
  if (pose !== 'up') await go('up'); if (next) return; const a = place, z = to < a ? -1 : 1, v = await show('dash', false, skip / FPS, f => ({x: a - 8 - 8 * z + (to - a) * ease((f - 9) / 30), z}));
  splashing = 2; await new Promise(done => { const t = setInterval(() => { if (v.duration - v.currentTime < .5) warm('up'); place = T[cur].x + 8 + 8 * z; if (next || v.ended || v.duration - v.currentTime < .06) { clearInterval(t); done(); } }, 16); }); splashing = 0;
  if (!next) { place = to; await show('up', true); }
}
const idea = (n, end = 'sit') => () => play(n, end);
const IDEAS = {
  tilt: idea('tilt'), paw: idea('paw'), speak: idea('speak'), shake: idea('shake'), spin: idea('spin'), snap: idea('catch'), stand: () => go('up'), sit: () => go('sit'), belly: () => { tickles = 0; return go('belly'); }, come: comeBack,
  async nap() { const v = await show('down', false, FROM.down / 24); pantTo(.12); for (let f = 0; !next && f < 66 && !v.ended;) { await wait(30); f = v.currentTime * FPS; v.playbackRate = f > 42 ? .2 : .85; } v.playbackRate = 1; await ended(v, .09); await show('idle', true); feel(.18, 0); pantTo(.35); },
  async roam() {                                         // off down the beach by herself
    await go('sit'); const X = rnd(-190, 210), v = await show('zoom', false, 9 / FPS, f => ({x: 376 + X * (X > 0 ? ease((f - 36) / 26) : ease((f - 34) / 18))})); sound('zoom', .7, false, 9 / FPS, RATE.zoom); pantTo(0);
    await reach(v, 52); warm('up'); await reach(v, 65.5); away = true; pose = 'up'; place = 364 + X; awayTill = Date.now() + rnd(25000, 55000); await show('up', true); feel(-.1, 0); pantTo(.05);
  },
  dash: () => { let to; do to = rnd(110, 640); while (Math.abs(to - place) < 190); return dash(to); },
  async gone() { const side = place > 376; await dash(side ? 960 : -210); for (let k = 0; k < rnd(60, 160) && !next; k++) await wait(30); if (!next) { place = Math.random() < .5 ? 960 : -210; await dash(place > 0 ? rnd(330, 620) : rnd(130, 430), 11); } },
  async splash() { if (pose !== 'up') await go('up'); if (next) return; const v = await show('drink', false, 0); splashing = 1; if (Math.random() < .6) sound('drink', .12); await ended(v, .09); splashing = 0; if (!next) await show('up', true); },
};
function think() {
  if (document.hidden || busy || !ready) return; if (G && pose !== 'belly') return; const t = Date.now(), quiet = t - touched;
  if (pose === 'belly') { heat = Math.max(0, heat - .06); vids[cur].playbackRate = .7 + heat * 1.6; if (t - last > 6000) act('~sit'); return; }
  if (Q.has('still')) return; feel(.0012, -.0001);
  if (wish && t - last > 900) { const w = wish; wish = null; return act('~' + w); }
  if (t - last < gap) return;
  if (away) {
    gap = rnd(700, 3200);
    if (t > awayTill) { wish = pick(['speak', 'paw', 'tilt']); return act('~come'); }
    return act('~' + choose({splash: 3, dash: 3.4, speak: 1.6, snap: 1.2, shake: .8, nap: 1.4 * (1 - mood.e), gone: 1, tilt: .6}));
  }
  gap = rnd(3500, 8000);
  if (pose === 'up' && Math.random() < .5) return act('~sit');
  if (quiet > 20000 && mood.e > .3 && lastIdea !== 'roam' && Math.random() < .3 + quiet / 90000) { lastIdea = 'roam'; return act('~roam'); }
  act('~' + choose({tilt: 1.2, paw: .5 + 1.4 * mood.l, speak: .5 + .9 * (1 - mood.l), shake: .6, spin: 1.5 * mood.e, snap: .7 * mood.e, stand: .7, belly: 1.3 * mood.l, nap: 1.8 * (1 - mood.e)}));
}
setInterval(think, 250);

/* ---------- calling her: a two-note whistle ---------- */
function whistle() {
  if (!ac) return; const o = ac.createOscillator(), k = ac.createGain(), n = ac.currentTime + .02, q = o.frequency; o.type = 'sine';
  q.setValueAtTime(1500, n); q.exponentialRampToValueAtTime(2300, n + .16); q.setValueAtTime(1700, n + .26); q.exponentialRampToValueAtTime(2700, n + .4); q.exponentialRampToValueAtTime(1500, n + .62);
  k.gain.setValueAtTime(0, n); k.gain.linearRampToValueAtTime(.13, n + .03); k.gain.setValueAtTime(.13, n + .15); k.gain.linearRampToValueAtTime(0, n + .2); k.gain.setValueAtTime(0, n + .25); k.gain.linearRampToValueAtTime(.14, n + .29); k.gain.setValueAtTime(.14, n + .5); k.gain.linearRampToValueAtTime(0, n + .64);
  o.connect(k).connect(ac.destination); o.start(n); o.stop(n + .7);
}

/* ---------- splashes and flying sand around her ---------- */
let splashing = 0, drops = [];
function drawDrops(dt) {
  const f = seen[cur] * FPS, nose = splashing === 1 && now === 'drink' && f > 24 && f < 108, feet = splashing === 2 && now === 'dash' && f > 11 && f < 38;
  if ((nose || feet) && Math.random() < dt * (nose ? 26 : 34)) {
    const wet = washed > .52, x = nose ? place - 19 : T[cur].x + 8 - T[cur].z * rnd(-30, 40), y = nose ? 664 : 668;
    for (let i = 0; i < 3; i++) drops.push({x: x + rnd(-7, 7), y, vx: rnd(-70, 70) - (feet ? T[cur].z * 50 : 0), vy: rnd(-190, -60), y0: y + rnd(-3, 7), r: rnd(.9, 2.3), c: wet ? '#f4fbffd0' : '#b98f63d0'});
  }
  for (const d of drops) { d.vy += 620 * dt; d.x += d.vx * dt; d.y += d.vy * dt; g.fillStyle = d.c; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fill(); }
  drops = drops.filter(d => d.y < d.y0);
}

/* ---------- the ball ---------- */
const HOME = {x: 606, z: 1};
// ball: x across at depth 1, z depth, h height, all in picture units at her feet
const B = {x: HOME.x, z: 1, h: 0, roll: .6, r: 57, front: true, lip: 0, shade: 1, px: null}; let mode = 'rest', toss = null, drop = null;
const FPS = 24, GO = 8, GRAB = 57, LET = 99;
const MOUTH = [[56, 385, 515, 9.5], [57, 387, 517, 9.5], [58, 387, 526, 10], [59, 393, 541, 10], [60, 397, 560, 10.5], [61, 397, 566, 11], [62, 391, 558, 11.5], [63, 383, 535, 12.5], [64, 377, 525, 13], [65, 374, 525, 13.5], [66, 377, 536, 14], [67, 383, 560, 15], [68, 386, 588, 16], [69, 385, 621, 17], [70, 382, 630, 18], [72, 364, 589, 20], [74, 351, 598, 23], [76, 335, 700, 27], [78, 311, 860, 33], [79, 290, 912, 36], [80, 262, 898, 38], [81, 255, 826, 40], [82, 253, 748, 42], [84, 259, 643, 45], [86, 302, 608, 47], [88, 313, 574, 48], [90, 327, 572, 48], [93, 339, 573, 48], [107, 343, 575, 48]];
function mouth(f) { let i = MOUTH.findIndex(m => m[0] > f); if (i < 0) return MOUTH.at(-1); if (!i) return MOUTH[0]; const a = MOUTH[i - 1], b = MOUTH[i], k = (f - a[0]) / (b[0] - a[0]); return a.map((v, j) => v + (b[j] - v) * k); }
async function fetchBall() {
  for (let k = 0; mode !== 'rest' && k < 150; k++) await wait(16);   // let the last throw settle
  const from = (GO - 1) / FPS, t = toss || {dx: 0}; mode = 'air'; B.t0 = performance.now(); B.curve = clamp(t.dx, -1, 1); B.v = null; navigator.vibrate?.(12);
  let v; try { v = await show('zoom', false, from); } catch (e) { mode = 'rest'; throw e; } B.v = v; sound('zoom', .9, false, from, RATE.zoom); pantTo(0);
  await ended(v, .09); if (mode === 'mouth') letGo(); await show('idle', true); pantTo(.35);
}
function letGo() { const m = mouth(107); mode = 'drop'; drop = {x: m[1], y: m[2] + 8, vy: 0, vx: 210, r: m[3]}; }
function moveBall(dt) {
  if (mode === 'rest') { Object.assign(B, {x: HOME.x, z: 1, h: 0, r: 57, front: true, lip: 0, px: null}); return; }
  if (mode === 'air') {
    const f = B.v ? shownFrame() : GO, lead = (performance.now() - B.t0) / 1000;   // leaves the hand at once, then keeps time with her
    let q = B.v ? clamp((f - GO + 1.5) / (GRAB - GO + 1.5)) : 0; q = Math.max(q, B.v ? 0 : clamp(lead * .5, 0, .12)); B.q = q = Math.max(B.q || 0, q);
    const z = 1 + 5 * (1 - (1 - Math.min(q / .92, 1)) ** 1.55), mid = .55;
    const h = q < mid ? 1.5 * 4 * (q / mid) * (1 - q / mid) : .74 * (1 - ((q - .83) / .28) ** 2);
    if (q >= mid && !B.hit) { B.hit = true; thud(.12); }
    const xe = (388 - 384) * 6; B.x = 384 + (HOME.x - 384) * (1 - q) + xe * q + B.curve * 900 * Math.sin(Math.PI * q) * (.3 + q); B.z = z; B.h = Math.max(0, h); B.roll += dt * 14; B.r = 57; B.front = z < 1.12; B.lip = 0; B.px = null;
    if (f >= GRAB) { mode = 'mouth'; B.hit = false; B.q = 0; navigator.vibrate?.(18); }
    return;
  }
  if (mode === 'mouth') { const f = shownFrame(), m = mouth(f); B.px = [m[1], m[2], m[3]]; B.front = true; B.lip = 1; if (f >= LET) letGo(); return; }
  if (mode === 'drop') {
    const d = drop, floor = 1265 - 57; d.vy += 2600 * dt; d.y += d.vy * dt; d.r += (57 - d.r) * Math.min(1, dt * 5);
    if (d.y > floor) { d.y = floor; thud(Math.min(.3, d.vy / 5000)); d.vy = d.vy > 190 ? -d.vy * .5 : 0; }
    d.x += (HOME.x - d.x) * Math.min(1, dt * 2.1); B.roll += (HOME.x - d.x) * dt * .035; B.px = [d.x, d.y, d.r]; B.lip = 0; B.front = true;
    if (Math.abs(d.x - HOME.x) < 1.5 && !d.vy) mode = 'rest';
  }
}
function drawBall() {
  let x, y, r, sx, sy, sr, k;
  if (B.px) { [x, y, r] = B.px; sx = x + 8; sy = 1265; sr = r * 1.15; k = mode === 'mouth' ? 0 : clamp(1 - (1208 - y) / 700, .1, .95); }
  else { const s = 1 / B.z; r = 57 * s; x = 384 + (B.x - 384) * s; const gy = HOR + NEAR * s; y = gy - r - B.h * NEAR * s; sx = x + r * .25 + B.h * 60 * s; sy = gy - r * .05; sr = r * (1.15 + B.h * .3); k = .95 / (1 + B.h * 1.3); }
  gl.uniform4f(U.ball, x, y, r, k); gl.uniform3f(U.bsh, sx, sy, sr); gl.uniform1f(U.roll, B.roll); gl.uniform1f(U.bfront, B.front ? 1 : 0); gl.uniform1f(U.lip, B.lip);
}

/* ---------- the treat: flies up from your hand, she snaps it out of the air ---------- */
let bone = null;
async function treat() {
  const v = await show('catch', false, 4 / FPS); sound('catch', .9); pantTo(0); bone = {v};
  await ended(v, .09); bone = null; await show('idle', true); pantTo(.35); for (let i = 0; i < 3; i++) heart(350 + i * 40 - 40, 420);
}
function drawBone() {
  const f = bone.v.currentTime * FPS, q = (f - 5) / 19; if (q < 0 || q > 1) return;
  const x = 420 + (345 - 420) * q, y = 1390 + (285 - 1390) * q - 210 * 4 * q * (1 - q) * .6, s = 2.1 - 1.35 * q;
  g.save(); g.translate(x, y); g.rotate(-7 * (1 - q)); g.scale(s, s); const c = g.createLinearGradient(0, -16, 0, 16); c.addColorStop(0, '#f3c878'); c.addColorStop(.55, '#d99a43'); c.addColorStop(1, '#9c6424');
  g.fillStyle = c; g.beginPath(); for (const [a, b] of [[-26, -9], [-26, 9], [26, -9], [26, 9]]) { g.moveTo(a + 11, b); g.arc(a, b, 11, 0, 7); } g.rect(-26, -8.5, 52, 17); g.fill();
  g.fillStyle = '#7d4d1acc'; for (const a of [-12, 0, 12]) { g.beginPath(); g.arc(a, 0, 1.8, 0, 7); g.fill(); } g.restore();
}

/* ---------- little hearts for pats ---------- */
let bits = [];
const heart = (x, y) => bits.push({x, y, vx: Math.random() * 60 - 30, t: 0, s: 13 + Math.random() * 9});
function drawBits(dt) {
  for (const b of bits) {
    b.t += dt; b.y -= 150 * dt; b.x += b.vx * dt; const s = b.s * (1 + b.t * .3); g.globalAlpha = clamp(1.2 - b.t); g.fillStyle = '#ff5d6c'; g.beginPath();
    g.moveTo(b.x, b.y + s); g.bezierCurveTo(b.x - s * 2, b.y - s * .3, b.x - s * .9, b.y - s * 1.5, b.x, b.y - s * .5); g.bezierCurveTo(b.x + s * .9, b.y - s * 1.5, b.x + s * 2, b.y - s * .3, b.x, b.y + s); g.fill();
  }
  g.globalAlpha = 1; bits = bits.filter(b => b.t < 1.2);
}

/* ---------- touch ---------- */
const NOSE = {sit: [361, 437], up: [261, 504]};
const onHer = ([x, y]) => pose === 'belly' ? y > 560 : x > 160 && x < 610 && y > 270 && y < 1300;
const pts = new Map(); let G = null, tapAt = 0, tapT, tickles = 0, heat = 0, rubs = 0;
const later = fn => { clearTimeout(tapT); tapT = setTimeout(fn, 260); };
function down(e) {
  if (e.isPrimary && pts.size) { pts.clear(); clearTimeout(G?.hold); G = null; }   // a lost touch must not make this one count as two fingers
  e.preventDefault(); wake(); kick(); last = touched = Date.now(); const p = at(e); pts.set(e.pointerId, p); try { stage.setPointerCapture(e.pointerId); } catch {}
  if (pts.size === 1) { G = {a: p, p, path: 0, t: e.timeStamp, n: 1}; G.hold = setTimeout(() => { if (G && G.path < 28 && G.n === 1 && pose !== 'belly') { G.held = true; if (away) whistle(); navigator.vibrate?.(25); act('belly'); } }, 480); }
  else if (G) { G.n = Math.max(G.n, pts.size); G.a2 = p; G.m2 = p; clearTimeout(G.hold); clearTimeout(tapT); }
}
function move(e) {
  if (!pts.has(e.pointerId) || !G) return; const p = at(e), q = pts.get(e.pointerId), d = Math.hypot(p[0] - q[0], p[1] - q[1]); pts.set(e.pointerId, p);
  if (G.n > 1) { G.m2 = p; G.path += d; G.dy2 = (G.dy2 || 0) + p[1] - q[1]; return; }
  G.path += d; G.p = p; last = touched = Date.now(); const net = Math.hypot(p[0] - G.a[0], p[1] - G.a[1]);
  if (pose === 'belly') { heat = Math.min(1, heat + d / 1500); if (now === 'belly') vids[cur].playbackRate = .7 + heat * 1.6; rubs += d; if (rubs > 330) { rubs = 0; heart(...p); feel(.002, .015); navigator.vibrate?.(8); if (++tickles === 45) { act('spin'); } } return; }
  if (G.path > 420 && G.path > net * 2 && !away && onHer(p)) { G.rub = true; rubs += d; if (rubs > 380) { rubs = 0; heart(...p); feel(.002, .015); navigator.vibrate?.(8); G.k = (G.k || 0) + 1; if (G.k % 9 === 0 && !busy) act('tilt'); } }
}
function up(e) {
  if (e.type === 'pointerup') { wake(); kick(true); }
  if (!pts.delete(e.pointerId) || pts.size || !G) return; const s = G; G = null; clearTimeout(s.hold); if (s.held || s.rub || e.type === 'pointercancel') return;
  const D = e.timeStamp - s.t;   // when the finger really moved, not when the phone got round to it
  if (s.n > 1) { const dy = s.dy2 || 0; if (Math.abs(dy) > 110) act(dy < 0 ? 'stand' : pose === 'sit' && !busy ? 'down' : 'sit'); else if (D < 600) act('speak'); return; }
  const dx = s.p[0] - s.a[0], dy = s.p[1] - s.a[1], net = Math.hypot(dx, dy);
  if (net > 90 && D < 1800) {
    if (pose === 'belly' && net < 200) return;
    if (Math.abs(dy) > Math.abs(dx)) { if (dy < 0) { toss = {dx: dx / Math.max(200, -dy)}; if (now !== 'zoom' || away) act('fetch'); } else act('down'); }
    else act('spin'); return;
  }
  if (net > 40) return;
  if (pose === 'belly') { heat = Math.min(1, heat + .35); heart(...s.a); return; }
  if (away) { feel(0, .02); if (e.timeStamp - tapAt < 340) { tapAt = 0; return act('treat'); } tapAt = e.timeStamp; whistle(); return act('come'); }
  const n = e.timeStamp; if (n - tapAt < 340) { tapAt = 0; clearTimeout(tapT); return act('treat'); }
  tapAt = n; const p = s.a; later(() => {
    if (busy && onHer(p)) heart(...p);
    const o = NOSE[pose]; if (o && Math.hypot(p[0] - o[0], p[1] - o[1]) < 88) act('shake');
    else if (p[1] > 985 && p[0] > 110 && p[0] < 640) act('paw'); else { if (onHer(p)) heart(...p); act('tilt'); }
  });
}
stage.addEventListener('pointerdown', down); stage.addEventListener('pointermove', move); stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
for (const k of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(k, e => e.preventDefault(), {passive: false});

/* ---------- waves: each one runs up the sand, stops, and slides back ---------- */
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
let washed = 0;
const PER = 6.4, amp = n => .74 + .26 * hash(n);
function sea(t) {
  const n = Math.floor(t / PER), f = t / PER - n, a = amp(n), q = f < .4 ? Math.sin(f / .4 * Math.PI / 2) : 1 - ((f - .4) / .6) ** 1.8;
  // the last three waves each leave their own wet line, fading as it dries
  const A = [a * (f < .4 ? q : 1), amp(n - 1) - f * .13, amp(n - 2) - (1 + f) * .13];
  gl.uniform3f(U.wA, ...A); gl.uniform3f(U.wS, n % 97, (n - 1) % 97, (n - 2) % 97); gl.uniform3f(U.wK, 1, 1 - f / 2, (1 - f) / 2);
  gl.uniform1f(U.run, a * q); gl.uniform1f(U.age, clamp((f - .3) / .7)); gl.uniform1f(U.seed, n % 97); washed = a * q;
}

/* ---------- every frame ---------- */
let prev = 0, ready = false;
// seen: the time of the frame that is really on screen, so the ball stays in her mouth
const seen = vids.map(() => 0), EXACT = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
let lastGrab = 0;
function grab(i, t) { if (slot[i] < 0) return; if (i === cur) { lastGrab = performance.now(); if (Math.abs(t - seen[i]) > .001) moved = lastGrab; } put(slot[i] + 1, vids[i]); seen[i] = Math.max(0, t); fresh[i] = true; }
if (EXACT) vids.forEach((v, i) => { const src = () => v.currentSrc; const next = () => v.requestVideoFrameCallback((n, m) => { if (src() === v.src && v.readyState >= 2 && (fresh[i] || m.mediaTime > want[i] - .05)) grab(i, m.mediaTime); next(); }); next(); });
const shownFrame = () => seen[cur] * FPS;
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (ms - prev) / 1000); prev = ms; const t = ms / 1000 + (+Q.get('t') || 0);
  if (!EXACT) vids.forEach((v, i) => { if (v.readyState >= 2 && !v.seeking && v.src && (v.currentTime !== seen[i] || !fresh[i]) && (i === cur || !v.paused) && v.currentTime > want[i] - .05) grab(i, v.currentTime - .5 / FPS); });
  else { const v = vids[cur]; if (v.readyState >= 2 && !v.paused && performance.now() - lastGrab > 150 && Math.abs(v.currentTime - seen[cur]) > .02) grab(cur, v.currentTime - .5 / FPS); }
  fade += clamp(side - fade, -dt / .1, dt / .1);
  pan += ((LEFT.has(now) && !away ? 1 : 0) - pan) * Math.min(1, dt * 7); V[0] = X0 + (3 - X0) * pan; g.setTransform(D * S, 0, 0, D * S, -V[0] * D * S, -V[1] * D * S);
  gl.uniform4f(U.view, ...V); gl.uniform1f(U.t, t % 4096); gl.uniform1f(U.mixB, fade); held.forEach((i, k) => { if (i < 0) return; const q = T[i]; if (q.f && fresh[i]) Object.assign(q, q.f(seen[i] * FPS)); gl.uniform3f(k ? U.TB : U.TA, q.x, q.s, q.z); });
  watch(dt); sea(t); moveBall(dt); drawBall(); gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (bits.length || bone || drops.length || splashing || g.dirty) { g.clearRect(V[0], V[1], V[2], V[3]); g.dirty = bits.length || bone || drops.length; drawDrops(dt); if (bone) drawBone(); drawBits(dt); }
  if (!ready && fresh[cur] && beach.complete) { ready = true; cv.classList.add('on'); }
}
// Phones in low power mode will not start a video until they are touched.
function kick(lifted) {
  for (const v of blocked) v.play().catch(() => {}); blocked.clear();
  if (lifted && !primed && vids[0].src) { primed = true; vids.forEach((v, i) => { if (i === cur || slot[i] >= 0) return; if (!v.src) v.src = vids[0].src; v.play().then(() => { if (i !== cur && slot[i] < 0) v.pause(); }).catch(e => { if (e.name === 'NotAllowedError') primed = false; }); }); }
  const v = vids[cur]; if (v.src && v.paused && !v.ended) v.play().catch(() => {});
}
// If her picture has not changed for a moment something in the phone has stalled: nudge the player, then open it afresh.
let nudged = 0, slow = 0, wasSlow = 0;
function watch(dt) {
  const n = performance.now(), v = vids[cur], still = n - Math.max(moved, nudged); slow += (dt - slow) * .03;
  if (slow > .03 && ready && n - wasSlow > 4000 && Dmax > 1) { wasSlow = n; Dmax -= .35; size(); }        // a hot or busy phone draws a little less sharply instead of stuttering
  if (document.hidden || !ready || still < 600 || (!v.loop && v.ended)) return;
  nudged = n; stalls++;
  if (n - moved < 1500) { play1(v); return; }
  const at = v.loop ? 0 : v.currentTime, u = v.src, q = v.playbackRate; want[cur] = 0; v.src = u; v.currentTime = at; v.playbackRate = q; play1(v);
}
let stalls = 0;
let hid = Date.now();
document.addEventListener('visibilitychange', () => { if (document.hidden) { vids.forEach(v => v.pause()); hid = Date.now(); ac?.suspend(); } else { moved = nudged = performance.now(); kick(); ac?.resume(); last = Date.now(); touched += last - hid; } });
async function start() {
  try { const u = await load('idle'); await beachUp; vids[0].loop = true; ready4[0] = 'idle0'; vids[0].src = u; vids[0].load(); play1(vids[0]); now = 'idle'; }
  catch { return setTimeout(start, 3000); }
  requestAnimationFrame(frame);
  for (const n of ['zoom', 'up', 'dash', 'catch', 'tilt', 'bellyin', 'belly', 'bellyout', 'spin', 'paw', 'shake', 'down', 'speak', 'stand', 'sit', 'drink']) { const u = await load(n).catch(() => {}); if (n === 'up' && u && !ready4[1]) { open(1, u, 0, 'up'); vids[1].loop = true; } }
}
start();
if (Q.has('test')) window.T = {act, B, get mode() { return mode; }, get now() { return now; }, get pose() { return pose; }, get busy() { return busy; }, vids, mood, T, IDEAS, ready4, slot, get stalls() { return stalls; }, get moved() { return moved; }, get away() { return away; }, get place() { return place; }, set awayTill(v) { awayTill = v; }, set touched(v) { touched = v; }, get cur() { return cur; }, seen};
}
