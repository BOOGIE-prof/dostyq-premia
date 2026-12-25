// ============ DOSTYQ — экран «Новогодний бал»: фон, 3D-кубок, звук, сцены ============
(function () {
const D = window.Dostyq, { C, NOMS, esc, bus } = D;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------- Звук: настоящие записи ----------------
const FANFARES = [
  ['ny1', 'Бубенцы + медные духовые и орган (торжественно)'],
  ['ny2', 'Бубенцы + трубы, классические фанфары'],
  ['ny3', 'Бубенцы + короткая труба, быстро'],
  ['ny4', 'Колокольчики: «Deck the Halls» + бубенцы'],
  ['ny5', 'Весёлая новогодняя заставка, оркестр'],
  ['ny6', 'Рождественские колокола'],
  ['ny7', 'Торжественная церемония, оркестр'],
  ['fanfare3', 'Без бубенцов: медь и орган']
];
const Sfx = (() => {
  let ctx, out, muted = false, roll = null, prev = null;
  let fan = (C.sounds && C.sounds.fanfare) || 'ny4';
  const base = (C.soundsPath || 'sounds/'), bufs = {};
  function load(n) {
    if (!ctx) return Promise.resolve(null);
    return bufs[n] ||= fetch(base + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => ctx.decodeAudioData(b)).catch(e => { console.warn('sound', n, e); delete bufs[n]; return null; });
  }
  function init() {
    if (ctx) { ctx.resume?.(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    out = ctx.createGain(); out.connect(ctx.destination);
    [fan, 'sel_roll', 'sel_applause', 'sel_crash', 'bells_hit', 'sparkle'].forEach(load);
  }
  async function play(n, vol = 1, delay = 0, force = false) {
    if (!ctx || (muted && !force)) return null;
    const b = await load(n); if (!b) return null;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = vol;
    s.connect(g); g.connect(out); s.start(ctx.currentTime + delay); return { s, g };
  }
  function fade(h, t = .5) { if (!h || !ctx) return; const n = ctx.currentTime; h.g.gain.cancelScheduledValues(n); h.g.gain.setValueAtTime(h.g.gain.value, n); h.g.gain.linearRampToValueAtTime(0, n + t); try { h.s.stop(n + t + .05); } catch (e) {} }
  const api = {
    FANFARES, init, get muted() { return muted; }, get fanfareName() { return fan; },
    setMuted(m) { muted = m; if (m) api.stopAll(); },
    setFanfare(n) { if (n && n !== fan) { fan = n; load(n); } },
    fanfare() { return play(fan, 1); },
    bells(i = 0) { return play('bells_hit', .7, i * .0); },
    sparkle() { return play('sparkle', .8); },
    crash() { return play('sel_crash', .9); },
    applause() { return play('sel_applause', .9); },
    async roll() { fade(roll, .1); roll = await play('sel_roll', .85); },
    stopRoll(hit) { fade(roll, hit ? .15 : .6); roll = null; if (hit) api.crash(); },
    async preview(n) { fade(prev, .1); prev = await play(n, 1, 0, true); },
    stopPreview() { fade(prev, .2); prev = null; },
    stopAll() { fade(roll, .3); roll = null; fade(prev, .3); prev = null; if (ctx) { const n = ctx.currentTime; out.gain.cancelScheduledValues(n); out.gain.setValueAtTime(0, n); out.gain.linearRampToValueAtTime(1, n + .6); } }
  };
  return api;
})();

// ---------------- Фон: бордовый бархат, боке, снег, гирлянда (WebGL) ----------------
const FS = `precision highp float;uniform vec2 R;uniform float T,K;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p*=2.03;a*=.5;}return s;}
void main(){
  vec2 uv=gl_FragCoord.xy/R; float asp=R.x/R.y; vec2 p=vec2(uv.x*asp,uv.y);
  vec3 c=mix(vec3(.10,.01,.02),vec3(.32,.03,.06),smoothstep(1.1,.1,length(uv-vec2(.5,.62))));
  c*=.85+.15*fbm(vec2(uv.x*3.,uv.y*1.5+T*.02));
  c+=vec3(.35,.22,.08)*K*exp(-pow(length((uv-vec2(.5,.5))*vec2(asp,1.)),2.)*3.);
  for(int i=0;i<3;i++){
    float z=float(i), sc=3.+z*2.5;
    vec2 q=p*sc+vec2(T*.015*(z+1.),-T*.01*(z+1.));
    vec2 id=floor(q), f=fract(q)-.5; float rnd=h2(id+z*13.);
    vec2 o=(vec2(h2(id+1.7),h2(id+5.3))-.5)*.3; float dd=length(f-o);
    float rad=.12+.09*h2(id+2.2)-z*.02;
    float disk=smoothstep(rad,rad-.03-z*.02,dd)*(.6+.4*smoothstep(rad*.4,rad,dd));
    vec3 tint=mix(vec3(1.,.72,.35),vec3(1.,.25,.2),step(.7,h2(id+8.)));
    float tw=.6+.4*sin(T*.8+rnd*30.);
    c+=tint*disk*step(.45,rnd)*(.10+.05*z)*tw*(1.-uv.y*.3);
  }
  float gx=uv.x, gy=1.-uv.y;
  for(int k=0;k<3;k++){
    float fk=float(k), seg=1./3.;
    float lx=(gx-fk*seg)/seg; if(lx<0.||lx>1.) continue;
    float cy=.05+.075*(1.-pow(2.*lx-1.,2.));
    c+=vec3(.25,.18,.08)*smoothstep(.0022,.0,abs(gy-cy))*.5;
    for(int b=1;b<9;b++){
      float bl=float(b)/9., bx=fk*seg+bl*seg;
      float by=.05+.075*(1.-pow(2.*bl-1.,2.))+.012;
      float dd=length(vec2((gx-bx)*asp,gy-by));
      float tw=.55+.45*sin(T*2.+float(b)*1.7+fk*3.);
      vec3 bc=mix(vec3(1.,.8,.4),vec3(1.,.35,.25),mod(float(b),2.));
      c+=bc*(smoothstep(.007,.0,dd)*1.5+exp(-dd*55.)*.45)*tw;
    }
  }
  for(int i=0;i<3;i++){
    float z=float(i), sc=9.+z*9.;
    vec2 q=p*sc+vec2(sin(T*.3+z)*.6,T*(.5+z*.25));
    vec2 id=floor(q), f=fract(q)-.5; float rnd=h2(id+z*3.3);
    vec2 o=(vec2(h2(id+4.1),h2(id+6.2))-.5)*.7; float dd=length(f-o);
    c+=vec3(1.,.95,.9)*smoothstep(.09-z*.02,.0,dd)*step(.72,rnd)*(.55-z*.12);
  }
  c*=1.-.6*pow(length(uv-.5)*1.2,2.6);
  gl_FragColor=vec4(c,1.);
}`;
function glBg(cv) {
  const gl = cv.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const l = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(pr, 'R'), uT = gl.getUniformLocation(pr, 'T'), uK = gl.getUniformLocation(pr, 'K');
  return (t, k) => { gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, t); gl.uniform1f(uK, k); gl.drawArrays(gl.TRIANGLES, 0, 3); };
}

// ---------------- 3D-кубок со звездой (three.js) ----------------
let trophy = null;
function initTrophy() {
  if (trophy !== null || !window.THREE) return trophy;
  const T3 = THREE, S = 420;
  const r = new T3.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(S, S * 1.5); r.outputEncoding = T3.sRGBEncoding; r.toneMapping = T3.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
  const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(30, 1 / 1.5, .1, 100);
  cam.position.set(0, 2.6, 11.4); cam.lookAt(0, 2.45, 0);
  const env = new T3.Scene(); env.background = new T3.Color(0x080404);
  const pan = (w, h, x, y, z, c, i) => { const m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({ color: new T3.Color(c).multiplyScalar(i), side: T3.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  pan(6, 2, 0, 6, 3, 0xfff1d6, 3); pan(3, 6, -6, 1, 2, 0xffc890, 2.2); pan(3, 6, 6, 2, -1, 0xffe2b8, 1.6); pan(8, 1, 0, -4, 4, 0x3a0808, .6); pan(2, 2, 2, 3, 6, 0xffffff, 4);
  scene.environment = new T3.PMREMGenerator(r).fromScene(env, .04).texture;
  const gold = new T3.MeshStandardMaterial({ color: 0xf2c25c, metalness: 1, roughness: .18 });
  const goldM = new T3.MeshStandardMaterial({ color: 0xe0ac45, metalness: 1, roughness: .38 });
  const marble = new T3.MeshStandardMaterial({ color: 0x050404, metalness: .05, roughness: .12, envMapIntensity: .5 });
  const g = new T3.Group(); scene.add(g);
  const cyl = (rt, rb, h, y, m) => { const o = new T3.Mesh(new T3.CylinderGeometry(rt, rb, h, 64), m); o.position.y = y; g.add(o); };
  cyl(1.05, 1.12, .42, .21, marble); cyl(1.08, 1.08, .05, .44, gold); cyl(.86, .92, .38, .66, marble); cyl(.88, .88, .045, .87, gold);
  const prof = [[0, 0], [.5, 0], [.5, .06], [.36, .12], [.3, .3], [.22, .9], [.19, 1.6], [.24, 1.9], [.36, 2.05], [.44, 2.16], [.3, 2.22], [.16, 2.26], [0, 2.27]].map(([x, y]) => new T3.Vector2(x, y));
  const col = new T3.Mesh(new T3.LatheGeometry(prof, 96), gold); col.position.y = .89; g.add(col);
  const ring = new T3.Mesh(new T3.TorusGeometry(.215, .035, 16, 64), goldM); ring.rotation.x = Math.PI / 2; ring.position.y = 1.89; g.add(ring);
  const sh = new T3.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? .34 : .82; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, -Math.sin(a) * rr); }
  const star = new T3.Mesh(new T3.ExtrudeGeometry(sh, { depth: .16, bevelEnabled: true, bevelThickness: .09, bevelSize: .07, bevelSegments: 6 }), gold);
  star.geometry.center(); star.position.y = 3.16 + .7; g.add(star);
  const k = new T3.DirectionalLight(0xfff0d8, 2.2); k.position.set(3, 6, 5); scene.add(k);
  const f = new T3.DirectionalLight(0xff9b6a, .8); f.position.set(-5, 2, 2); scene.add(f);
  trophy = { canvas: r.domElement, draw(t) { g.rotation.y = Math.sin(t * .5) * .6; r.render(scene, cam); } };
  return trophy;
}

// ---------------- Конфетти ----------------
function confetti(cv) {
  const x = cv.getContext('2d'); let parts = [], on = false;
  const cols = ['#f7e7a1', '#d9a73b', '#fff4c4', '#b88a2a', '#c8101f', '#ffffff'];
  function step() {
    x.clearRect(0, 0, cv.width, cv.height); const s = cv.width / 1920;
    parts = parts.filter(c => c.y < 1150);
    for (const c of parts) {
      c.vy += .2; c.vx *= .99; c.x += c.vx; c.y += c.vy; c.a += c.va;
      x.save(); x.scale(s, s); x.translate(c.x, c.y); x.rotate(c.a); x.scale(1, Math.cos(c.a * 2)); x.fillStyle = c.col; x.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); x.restore();
    }
    on = parts.length > 0; if (on) requestAnimationFrame(step);
  }
  return {
    burst() {
      if (still) return;
      for (let i = 0; i < 240; i++) { const side = i % 2, ang = (side ? -1 : 1) * (Math.random() * .9 + .35); parts.push({ x: side ? 1720 : 200, y: 1040, vx: Math.sin(ang) * (12 + Math.random() * 14), vy: -(17 + Math.random() * 14), a: Math.random() * 6, va: Math.random() * .3 - .15, w: 12 + Math.random() * 10, h: 7 + Math.random() * 8, col: cols[i % 6] }); }
      for (let i = 0; i < 140; i++) parts.push({ x: Math.random() * 1920, y: -Math.random() * 500, vx: Math.random() * 2 - 1, vy: Math.random() * 3, a: Math.random() * 6, va: Math.random() * .3 - .15, w: 12 + Math.random() * 10, h: 7 + Math.random() * 8, col: cols[i % 6] });
      if (!on) { on = true; requestAnimationFrame(step); }
    }
  };
}

// ---------------- ЭКРАН ----------------
const photo = p => p.photo ? `<img src="${esc(p.photo)}" alt="" data-ini="${esc(D.initials(p.name))}">` : `<span${/^\d/.test(D.initials(p.name)) ? ' class="num"' : ''}>${esc(D.initials(p.name))}</span>`;
const TRO = (cls = '') => `<div class="tro ${cls}"><canvas width="280" height="420"></canvas></div>`;
const CARDS = ['nominees', 'voting', 'closed'];
const screens = new Set();

function Screen(host, opts = {}) {
  host.classList.add('sc-host');
  host.innerHTML = `<div class="stage" data-phase="lobby"><canvas class="bg"></canvas><div class="content"></div>
    <button type="button" class="qr-corner" aria-label="Показать QR на весь экран"></button><canvas class="fx"></canvas>
    <div class="qr-big" aria-hidden="true"></div><div class="vid"><video playsinline preload="auto"></video><div class="pic"><i></i><img alt=""></div><div class="novid"></div></div><audio class="mus" preload="auto"></audio><audio class="bgm" preload="auto"></audio><audio class="pad" preload="auto"></audio></div>`;
  const st = host.querySelector('.stage'), ct = st.querySelector('.content'), bg = st.querySelector('.bg'), fxc = st.querySelector('.fx');
  const qc = st.querySelector('.qr-corner'), qb = st.querySelector('.qr-big'), vid = st.querySelector('video'), mus = st.querySelector('audio.mus'), bgm = st.querySelector('audio.bgm'), pad = st.querySelector('audio.pad'), pic = st.querySelector('.pic'), novid = st.querySelector('.novid');
  const drawBg = glBg(bg), fx = confetti(fxc), snd = () => opts.sound && !Sfx.muted;
  let cur = null, tm = 0, glow = 0, glowT = 0;
  const QR = D.qrSvg(D.voteUrl()), URL_T = esc(D.shortUrl(D.voteUrl()));
  qc.innerHTML = `<span class="qrc">${QR}</span><span class="qrt"><b>Телефоннан дауыс бер</b><small>Голосуй с телефона</small></span>`;
  qb.innerHTML = `<div class="qbox">${QR}</div><div class="qtx"><b>Сканерле де, дауыс бер</b><span>Сканируй и голосуй</span><small>${URL_T}</small></div>`;
  qc.addEventListener('click', () => bus.send({ t: 'toggleQr' }));
  qb.addEventListener('click', () => bus.send({ t: 'toggleQr' }));

  function fit() {
    const w = host.clientWidth, h = host.clientHeight, s = Math.min(w / 1920, h / 1080) || .1;
    st.style.transform = `translate(-50%,-50%) scale(${s})`;
    const dpr = Math.min(devicePixelRatio || 1, opts.full ? 1.25 : 1.5), cw = Math.round(1920 * s * dpr), ch = Math.round(1080 * s * dpr);
    for (const c of [bg, fxc]) if (c.width !== cw) { c.width = cw; c.height = ch; }
  }
  new ResizeObserver(fit).observe(host); fit();
  // Кнопка «включить звук»: при старте и каждый раз, когда браузер заблокировал звук; после клика повторяет то, что не сыграло
  let pend = [];
  const showUnlock = () => {
    if (!opts.unlock || st.querySelector('.unlock')) return;
    const u = document.createElement('button'); u.type = 'button'; u.className = 'unlock'; u.innerHTML = '<span>Басыңыз · Нажмите, чтобы включить звук и экран</span>';
    u.onclick = () => { Sfx.init(); u.remove(); const p = pend; pend = []; p.forEach(f => { try { f(); } catch (e) {} }); bus.send({ t: 'mstat', err: '' }); try { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.(); } catch (e) {} };
    st.appendChild(u);
  };
  showUnlock();
  const isLocalMissing = (src, u) => src && u === src && /^local-bgm\//.test(src);
  // Файла нет в памяти окна экрана — просим его у пульта (тот же браузер)
  const askPeer = src => new Promise(res => {
    let done = false; const fin = v => { if (!done) { done = true; res(v); } };
    bus.on(m => { if (m.src !== src) return; if (m.t === 'localBlob' && m.blob) { D.media.putLocal(src, m.blob); fin(URL.createObjectURL(m.blob)); } else if (m.t === 'localGone') fin(null); });
    bus.send({ t: 'needLocal', src }); setTimeout(() => fin(null), 4000);
  });
  async function localUrl(src) { const u = await D.media.url(src); return isLocalMissing(src, u) ? await askPeer(src) : u; }
  // Запуск звука с понятной причиной ошибки
  function tryPlay(el, what, then) {
    const p = el.play();
    return p.then(() => { then && then(); }).catch(e => {
      if (e.name === 'AbortError') return;
      if (e.name === 'NotAllowedError') { pend.push(() => tryPlay(el, what, then)); showUnlock(); bus.send({ t: 'mstat', err: `Браузер заблокировал звук на экране. Кликни мышкой один раз по окну экрана (LED), там кнопка «Нажмите, чтобы включить звук». ${what} заиграет сама.` }); }
      else bus.send({ t: 'mstat', err: `${what}: файл не воспроизводится (${e.name}). Добавь его заново на этом ноутбуке или пришли файл.` });
    });
  }

  const head = n => `<div class="lab">НОМИНАЦИЯ</div><h2 class="ttl">${esc(n.title.kz)}</h2><div class="kz">${esc(n.title.ru)}</div>`;
  function view(s) {
    const n = NOMS[s.nom] || NOMS[0];
    if (s.phase === 'lobby') return `<div class="v lobby">${TRO()}<div class="logo" data-t="DOSTYQ">DOSTYQ</div><div class="rule"><span></span><b>ПРЕМИЯСЫ</b><span></span></div></div>`;
    if (s.phase === 'break') return `<div class="v brk"><div class="logo" data-t="DOSTYQ">DOSTYQ</div><div class="rule"><span></span><b>ПРЕМИЯСЫ</b><span></span></div>
      ${s.breakText ? `${s.fin ? '' : '<div class="now">Сахнада · Сейчас на сцене</div>'}<div class="act">${esc(s.breakText)}</div>${s.breakSub ? `<div class="actk">${esc(s.breakSub)}</div>` : ''}` : ''}</div>`;
    if (s.phase === 'intro') return `<div class="v intro">${TRO('big')}${head(n)}${n.sub ? `<p class="sub">${esc(n.sub.kz)} · ${esc(n.sub.ru)}</p>` : ''}</div>`;
    if (CARDS.includes(s.phase) && !n.nominees.length) return `<div class="v intro">${TRO('big')}${head(n)}<p class="sub">Номинанттар жақында · Номинанты скоро</p></div>`;
    if (CARDS.includes(s.phase)) { const k = n.nominees.length; return `<div class="v cards${k > 4 ? ' many' : ''}"><div class="hd">${head(n)}</div>
      <div class="row" data-n="${Math.min(k, 9)}">${n.nominees.map((p, i) => `<div class="card" style="--d:${i * .3}s"><div class="ph">${photo(p)}</div><div class="tx"><div class="nm${/^\d/.test(p.name) ? ' num' : ''}">${esc(p.name)}</div>${p.cls ? `<div class="cl">${esc(p.cls)}</div>` : ''}${p.fact ? `<div class="fc">${esc(p.fact.kz || p.fact.ru)}</div>${p.fact.ru && p.fact.kz && p.fact.kz !== p.fact.ru ? `<div class="fk">${esc(p.fact.ru)}</div>` : ''}` : ''}</div></div>`).join('')}</div>
      <div class="status"><span class="s-v"><i class="dot"></i>Дауыс беру ашық · Голосование открыто</span><span class="s-c">Дауыс беру жабылды · Голосование закрыто</span></div></div>`; }
    if (s.phase === 'winner' && !n.nominees.length) return `<div class="v intro">${TRO('big')}${head(n)}</div>`;
    if (s.phase === 'winner') { const p = n.nominees[s.winner] || n.nominees[0];
      return `<div class="v win"><div class="lab">ЖЕҢІМПАЗ · ПОБЕДИТЕЛЬ</div><div class="wrow">${TRO('side')}<div class="wc"><div class="ph">${photo(p)}</div><div class="nm${/^\d/.test(p.name) ? ' num' : ''}">${esc(p.name)}</div><div class="cl">${esc(p.cls || '')}</div></div>${TRO('side')}</div>
      <div class="wn">«${esc(n.title.kz)}» · ${esc(n.title.ru)}</div></div>`; }
    return '';
  }
  function swap(s, delay) {
    clearTimeout(tm); ct.classList.add('out');
    tm = setTimeout(() => { st.dataset.phase = s.phase; ct.innerHTML = view(s); ct.classList.remove('out'); after(s); }, delay);
  }
  function after(s) {
    if (s.phase === 'winner') { fx.burst(); setTimeout(() => fx.burst(), 1100); glowT = 1; }
    if (!snd()) return;
    if (s.phase === 'intro') Sfx.fanfare();
    if (s.phase === 'winner') { Sfx.fanfare(); setTimeout(() => Sfx.applause(), 1400); }
    if (s.phase === 'nominees') NOMS[s.nom].nominees.forEach((_, i) => setTimeout(() => Sfx.bells(), 300 * i + 250));
  }
  function playVideo(s) {
    const src = s.video?.src; novid.textContent = '';
    if (!src) { novid.textContent = 'Нет видео'; return; }
    pic.classList.toggle('on', !!s.video.img);
    if (s.video.img) {
      vid.pause(); vid.removeAttribute('src');
      const im = pic.querySelector('img'); im.onerror = () => { novid.textContent = 'Фото не найдено: ' + (s.video.label || src); };
      im.src = src; pic.querySelector('i').style.backgroundImage = `url("${src}")`; return;
    }
    if (opts.sound && !bgm.paused) bFade(1500);
    vid.onerror = () => { novid.textContent = 'Видео не найдено: ' + (s.video.label || src); };
    const tok = ++vtok;
    D.media.url(src).then(u => { if (tok !== vtok) return; vid.src = u; vid.muted = !opts.sound; vid.currentTime = 0; tryPlay(vid, 'Видео'); });
  }
  let vtok = 0;

  // ---- музыка номера (играет только экран со звуком) ----
  let mSrc = null, mAct = null, mVol = 1, fadeT = 0, mtok = 0;
  const fadeOut = (ms = 2500) => {
    clearInterval(fadeT); if (mus.paused) return;
    const v0 = mus.volume, t0 = performance.now();
    fadeT = setInterval(() => { const k = (performance.now() - t0) / ms; if (k >= 1) { clearInterval(fadeT); mus.pause(); mus.volume = mVol; } else mus.volume = v0 * (1 - k); }, 50);
  };
  async function loadMusic(src) {
    if (src === mSrc) return true;
    const tok = ++mtok; mSrc = src; const u = await D.media.url(src); if (tok !== mtok) return false;
    mus.src = u; mus.load(); return true;
  }
  // ---- фоновая музыка (пауза, выходы на сцену, ожидание) ----
  let bSrc = null, bName = '', bVol = .6, bT = 0, btok = 0, bDuck = false;
  const bRamp = (to, ms, then) => {
    clearInterval(bT); const v0 = bgm.volume, t0 = performance.now();
    bT = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); bgm.volume = Math.max(0, Math.min(1, v0 + (to - v0) * k)); if (k >= 1) { clearInterval(bT); then && then(); } }, 40);
  };
  const bFade = (ms = 3000) => { if (bgm.paused) return; bRamp(0, ms, () => { bgm.pause(); bgm.volume = bVol; }); };
  async function bgmCmd(m) {
    if (m.cmd === 'play' && m.src) {
      const tok = ++btok; bSrc = m.src; bName = m.name || ''; const u = await localUrl(m.src); if (tok !== btok) return;
      if (!u) return bus.send({ t: 'mstat', err: `Файл трека «${bName}» потерялся из памяти браузера. В списке справа он отмечен ⚠ — нажми на него и выбери этот mp3 заново.` });
      bgm.src = u; bgm.volume = 0; tryPlay(bgm, 'Фоновая музыка', () => bRamp(bVol, 1200));
    } else if (m.cmd === 'toggle') { if (bgm.paused) { if (bgm.src) { bgm.volume = 0; tryPlay(bgm, 'Фоновая музыка', () => bRamp(bVol, 800)); } } else bRamp(0, 600, () => { bgm.pause(); bgm.volume = bVol; }); }
    else if (m.cmd === 'fade') bFade();
    else if (m.cmd === 'stop') { clearInterval(bT); bgm.pause(); bgm.removeAttribute('src'); bgm.load(); bSrc = null; bName = ''; }
    else if (m.cmd === 'seek' && isFinite(bgm.duration)) bgm.currentTime = Math.max(0, Math.min(bgm.duration - .2, m.at));
    else if (m.cmd === 'vol') { bVol = m.v; clearInterval(bT); bgm.volume = m.v; }
    stat();
  }
  bgm.addEventListener('ended', () => bus.send({ t: 'bgmEnded', src: bSrc }));
  bgm.addEventListener('error', () => { if (bSrc) bus.send({ t: 'mstat', err: 'Фоновая музыка не найдена: ' + (bName || bSrc) }); });

  // ---- отбивки (пульт КВН): мгновенно, каждая с начала ----
  let pSrc = null, pVol = 1, pT = 0, ptok = 0;
  async function padCmd(m) {
    if (m.cmd === 'play' && m.src) {
      clearInterval(pT); const tok = ++ptok; pSrc = m.src; const u = await localUrl(m.src); if (tok !== ptok) return;
      if (!u) return bus.send({ t: 'mstat', err: 'Файл этой отбивки потерялся из памяти браузера. Плитка отмечена ⚠ — нажми на неё и выбери файл заново.' });
      if (!bgm.paused) bFade(800);
      pad.src = u; pad.volume = pVol; pad.currentTime = 0; tryPlay(pad, 'Отбивка');
    } else if (m.cmd === 'toggle') { clearInterval(pT); pad.volume = pVol; if (pad.paused) { if (pSrc) { if (!bgm.paused) bFade(800); tryPlay(pad, 'Отбивка'); } } else pad.pause(); }
    else if (m.cmd === 'restart') { if (!pSrc) return; clearInterval(pT); pad.volume = pVol; pad.currentTime = 0; tryPlay(pad, 'Отбивка'); }
    else if (m.cmd === 'stop') { clearInterval(pT); pad.pause(); pSrc = null; }
    else if (m.cmd === 'fade') { if (pad.paused) return; clearInterval(pT); const v0 = pad.volume, t0 = performance.now(); pT = setInterval(() => { const k = (performance.now() - t0) / 2000; if (k >= 1) { clearInterval(pT); pad.pause(); pad.volume = pVol; } else pad.volume = v0 * (1 - k); }, 40); }
    else if (m.cmd === 'vol') { pVol = m.v; clearInterval(pT); pad.volume = m.v; }
    stat();
  }
  pad.addEventListener('error', () => { if (pSrc) bus.send({ t: 'mstat', err: 'Отбивка не найдена' }); });

  async function mediaCmd(m) {
    if (!opts.sound) return;
    if (m.kind === 'bgm') return bgmCmd(m);
    if (m.kind === 'pad') return padCmd(m);
    if ((m.cmd === 'play' || m.cmd === 'restart' || m.cmd === 'toggle' && (m.kind === 'video' ? vid : mus).paused) && !bgm.paused) bFade(1500);
    const el = m.kind === 'video' ? vid : mus;
    if (m.kind === 'music') {
      if (m.src && !(await loadMusic(m.src))) return;
      if (m.act != null) mAct = m.act;
      if (m.cmd !== 'fade') { clearInterval(fadeT); mus.volume = mVol; }
    }
    const what = m.kind === 'video' ? 'Видео' : 'Музыка номера';
    if (m.cmd === 'play') tryPlay(el, what);
    else if (m.cmd === 'pause') el.pause();
    else if (m.cmd === 'toggle') el.paused ? tryPlay(el, what) : el.pause();
    else if (m.cmd === 'restart') { el.currentTime = 0; tryPlay(el, what); }
    else if (m.cmd === 'seek' && isFinite(el.duration)) el.currentTime = Math.max(0, Math.min(el.duration - .2, m.at));
    else if (m.cmd === 'fade') m.kind === 'music' ? fadeOut() : el.pause();
    else if (m.cmd === 'vol') { mVol = m.v; mus.volume = m.v; }
    stat();
  }
  const T = el => ({ cur: el.currentTime || 0, dur: isFinite(el.duration) ? el.duration : 0, playing: !el.paused && !el.ended });
  function stat() { if (opts.sound) bus.send({ t: 'mstat', ver: D.VER, music: { src: mSrc, act: mAct, vol: mVol, ...T(mus) }, video: cur?.phase === 'video' && !cur?.video?.img ? { src: cur.video.src, ...T(vid) } : null, bgm: { src: bSrc, name: bName, vol: bVol, ...T(bgm) }, pad: { src: pSrc, vol: pVol, ...T(pad) } }); }
  if (opts.sound) setInterval(stat, 400);
  mus.addEventListener('error', () => { if (mSrc) bus.send({ t: 'mstat', err: 'Музыка не найдена: ' + mSrc }); });
  vid.addEventListener('ended', () => { if (opts.reportVideoEnd) bus.send({ t: 'videoEnded' }); });

  function apply(s) {
    const p = cur || {}; cur = s;
    if (opts.sound && !mus.paused && mAct != null && !(s.phase === 'break' && s.act === mAct)) fadeOut();
    if (opts.sound && !pad.paused && !(s.phase === 'break' && s.act === p.act)) padCmd({ cmd: 'fade' });
    st.classList.toggle('qr-on', !!s.qrBig);
    if (s.qrBig && !p.qrBig && snd()) Sfx.sparkle();
    if (s.fanfare) Sfx.setFanfare(s.fanfare);
    if (p.phase === 'video' && s.phase !== 'video') { vid.pause(); vid.removeAttribute('src'); vid.load(); }
    if (s.phase === 'video') { st.dataset.phase = 'video'; playVideo(s); if (snd()) Sfx.stopRoll(); return; }
    if (p.phase === 'closed' && s.phase !== 'closed' && snd()) Sfx.stopRoll(s.phase === 'winner');
    if (p.phase === s.phase && p.nom === s.nom && p.winner === s.winner && p.breakText === s.breakText && p.breakSub === s.breakSub && p.fin === s.fin) return;
    const same = CARDS.includes(s.phase) && CARDS.includes(p.phase) && p.nom === s.nom;
    if (same) {
      st.dataset.phase = s.phase;
      if (snd() && s.phase === 'voting') Sfx.sparkle();
      if (snd() && s.phase === 'closed') Sfx.roll();
      return;
    }
    if (!p.phase) { st.dataset.phase = s.phase; ct.innerHTML = view(s); return; }
    swap(s, s.phase === 'winner' ? 900 : 550);
    if (snd() && s.phase === 'voting') Sfx.sparkle();
    if (snd() && s.phase === 'closed') Sfx.roll();
  }
  const o = {
    apply, media: mediaCmd, get state() { return cur; },
    sfx(name) { if (!opts.sound) return; if (name === 'confetti') return fx.burst(); if (name === 'stop') return Sfx.stopAll(); if (name === 'roll') { Sfx.stopRoll(); return Sfx.roll(); } Sfx[name]?.(); },
    frame(t, dt) {
      glow += (glowT - glow) * Math.min(1, dt * 2); glowT *= Math.pow(.6, dt);
      drawBg && drawBg(t, (cur?.phase === 'winner' ? .55 : 0) + glow * .5);
      if (trophy) ct.querySelectorAll('.tro canvas').forEach(c => { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(trophy.canvas, 0, 0, c.width, c.height); });
    }
  };
  screens.add(o);
  return o;
}

let last = performance.now();
function loop(now) {
  const t = now / 1000, dt = Math.min(.1, (now - last) / 1000); last = now;
  initTrophy(); trophy && trophy.draw(t);
  screens.forEach(s => s.frame(t, dt));
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

D.Sfx = Sfx; D.Screen = Screen; D.FANFARES = FANFARES;
})();
