// ============ DOSTYQ PREMIA — общее ядро: связь, звук, экран, телефон ============
(function () {
const C = window.DOSTYQ_CONFIG;
if (window.DOSTYQ_DEMO) C.firebase = null; // демо-страница работает без облака
const NOMS = C.nominations;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tr = (o, l) => typeof o === 'string' ? o : (o?.[l] ?? o?.ru ?? '');
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

// ---------- Локальная связь между окнами (экран ↔ пульт) ----------
function makeBus() {
  const ls = new Set(); let bc = null;
  try { bc = new BroadcastChannel('dostyq-v1'); bc.onmessage = e => ls.forEach(f => f(e.data)); } catch (e) {}
  return {
    send(m) { try { bc && bc.postMessage(m); } catch (e) {} setTimeout(() => ls.forEach(f => f(m)), 0); },
    on(f) { ls.add(f); }
  };
}
const bus = makeBus();
const VER = '12250520';

// ---------- Облако (Firebase Firestore) для голосования с телефонов ----------
let cloudP = null;
function cloud() {
  if (!C.firebase) return Promise.resolve(null);
  if (cloudP) return cloudP;
  const v = '10.12.2', b = `https://www.gstatic.com/firebasejs/${v}/`;
  cloudP = Promise.all([import(b + 'firebase-app.js'), import(b + 'firebase-firestore.js'), import(b + 'firebase-auth.js')])
    .then(([app, fs, auth]) => { const a = app.initializeApp(C.firebase); return { fs, auth, db: fs.getFirestore(a), au: auth.getAuth(a) }; })
    .catch(e => { console.error(e); return null; });
  return cloudP;
}

// ---------- Картинки ----------
const STATUE = `<svg class="statue" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c0"/><stop offset=".45" stop-color="#e9b94f"/><stop offset=".7" stop-color="#a8781f"/><stop offset="1" stop-color="#f6d98a"/></linearGradient></defs><path fill="url(#sg)" d="M50 4l13.4 27.2 30 4.4-21.7 21.1 5.1 29.9L50 72.5 23.2 86.6l5.1-29.9L6.6 35.6l30-4.4z"/></svg>`;

const initials = n => { const m = String(n || '').match(/^(\d+)\s*[«"]?([^\s»"]+)/); return m ? m[1] + m[2] : String(n || '?').replace(/[«»"()]/g, '').replace(/\s+(ағай|апай|агай|апа|ага)$/i, '').split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?'; };
// Нет файла с фото — вместо картинки показываются инициалы
document.addEventListener('error', e => {
  const im = e.target; if (im.tagName !== 'IMG' || im.dataset.ini == null) return;
  // пробуем другие расширения: .jpg → .jpeg → .png → .webp → .JPG
  const ex = ['jpg', 'jpeg', 'png', 'webp', 'JPG', 'JPEG', 'PNG'], src = im.getAttribute('src') || '', m = src.match(/^(.*)\.(\w+)$/);
  const tried = (im.dataset.tried || '').split(',').concat(m ? m[2] : []), nx = m && ex.find(x => !tried.includes(x));
  if (nx) { im.dataset.tried = tried.join(','); im.src = m[1] + '.' + nx; return; }
  const s = document.createElement('span'); s.className = /^\d/.test(im.dataset.ini) ? 'ini num' : 'ini'; s.textContent = im.dataset.ini; im.replaceWith(s);
}, true);
function avatar(n) {
  if (n.photo) return `<img src="${esc(n.photo)}" alt="" data-ini="${esc(initials(n.name))}">`;
  const ini = initials(n.name);
  return `<svg viewBox="0 0 100 100"><defs><radialGradient id="av" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#b3121f"/><stop offset="1" stop-color="#3a0308"/></radialGradient></defs>
  <rect width="100" height="100" fill="url(#av)"/><text x="50" y="62" text-anchor="middle" font-family="${/^\d/.test(ini) ? 'Montserrat,sans-serif' : 'Cormorant Garamond,serif'}" font-weight="700" font-size="${/^\d/.test(ini) ? 30 : 38}" fill="#f3d27a">${esc(ini)}</text></svg>`;
}

function qrSvg(text) {
  if (typeof qrcode !== 'function') return `<svg viewBox="0 0 10 10"><text x="5" y="6" font-size="2" text-anchor="middle">QR</text></svg>`;
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path d="${d}" fill="#1a0505"/></svg>`;
}
function voteUrl() { return C.voteUrl || new URL('./', location.href).href; }
function shortUrl(u) { return u.replace(/^https?:\/\//, '').replace(/\/(index\.html)?$/, ''); }

// ---------- ТЕЛЕФОН ----------
const PH = {
  ru: { wait: 'Скоро следующая номинация', waitS: 'Смотри на экран — голосование откроется здесь', soon: 'Номинация', soonS: 'Голосование скоро откроется',
    vote: 'Голосовать', voted: 'Голос принят', change: 'Можно передумать, пока голосование открыто', closed: 'Голосование закрыто', closedS: 'Победителя объявят на экране', win: 'Победитель', pick: 'Выбери, кто заслужил премию' },
  kz: { wait: 'Келесі номинация жақында', waitS: 'Экранға қара — дауыс беру осында ашылады', soon: 'Номинация', soonS: 'Дауыс беру жақында ашылады',
    vote: 'Дауыс беру', voted: 'Дауысың қабылданды', change: 'Дауыс беру ашық тұрғанда өзгертуге болады', closed: 'Дауыс беру жабылды', closedS: 'Жеңімпаз экранда жарияланады', win: 'Жеңімпаз', pick: 'Сыйлыққа кім лайық екенін таңда' }
};
function deviceId() {
  let id = store.get('dostyq-dev', null);
  if (!id) { id = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join(''); store.set('dostyq-dev', id); }
  return id;
}
// onVote(nomIndex, nomineeIndex)
function Phone(host, onVote, opts = {}) {
  let lang = store.get('dostyq-lang2', 'kz'), s = { phase: 'lobby', nom: 0 }, mine = store.get(opts.key || 'dostyq-mine', {});
  host.classList.add('pv');
  function draw() {
    const L = PH[lang], n = NOMS[s.nom] || NOMS[0], my = mine[n.id];
    let body;
    if (s.phase === 'voting' && !n.nominees.length) body = `<div class="msg">${STATUE}<h2>${esc(tr(n.title, lang))}</h2></div>`;
    else if (s.phase === 'voting') {
      body = `<h2>${esc(tr(n.title, lang))}</h2><p class="hint">${my != null ? L.change : L.pick}</p>` + n.nominees.map((p, i) => p.wide ? `
        <button class="opt wide${my === i ? ' on' : ''}" data-i="${i}" type="button"><img class="wi" src="${esc(p.wide)}" alt="" loading="lazy">
        <span class="wb"><b>${esc(p.name)}</b><span class="ck">${my === i ? '✓' : ''}</span></span></button>` : `
        <button class="opt${my === i ? ' on' : ''}" data-i="${i}" type="button"><span class="ph">${avatar(p)}</span>
        <span class="tx"><b>${esc(p.name)}</b><small>${esc(p.cls || '')}</small><em>${esc(tr(p.fact, lang))}</em></span>
        <span class="ck">${my === i ? '✓' : ''}</span></button>`).join('') + (my != null ? `<p class="ok">✓ ${L.voted}</p>` : '');
    } else if (s.phase === 'closed') body = `<div class="msg">${STATUE}<h2>${L.closed}</h2><p>${L.closedS}</p></div>`;
    else if (s.phase === 'winner' && n.nominees.length) { const p = n.nominees[s.winner] || n.nominees[0]; body = `<div class="msg"><p class="lab">${L.win} · ${esc(tr(n.title, lang))}</p>${p.wide ? `<img class="wi win" src="${esc(p.wide)}" alt="">` : `<span class="ph big">${avatar(p)}</span>`}<h2 class="gold">${esc(p.name)}</h2><p>${esc(p.cls || '')}</p></div>`; }
    else if (s.phase === 'intro' || s.phase === 'nominees') body = `<div class="msg">${STATUE}<p class="lab">${L.soon}</p><h2>${esc(tr(n.title, lang))}</h2><p>${L.soonS}</p></div>`;
    else body = `<div class="msg">${STATUE}<h2>${L.wait}</h2><p>${L.waitS}</p></div>`;
    host.innerHTML = `<header><span class="lg gold">DOSTYQ</span><span class="lang"><button type="button" data-l="kz" class="${lang === 'kz' ? 'on' : ''}">ҚАЗ</button><button type="button" data-l="ru" class="${lang === 'ru' ? 'on' : ''}">РУС</button></span></header><main>${body}</main>`;
  }
  host.addEventListener('click', e => {
    const l = e.target.closest('[data-l]'); if (l) { lang = l.dataset.l; store.set('dostyq-lang2', lang); draw(); return; }
    const o = e.target.closest('.opt'); if (!o || s.phase !== 'voting') return;
    const i = +o.dataset.i, n = NOMS[s.nom]; mine[n.id] = i; store.set(opts.key || 'dostyq-mine', mine);
    navigator.vibrate?.(30); onVote(s.nom, i); draw();
  });
  draw();
  return { apply(ns) { const ch = ns.phase !== s.phase || ns.nom !== s.nom || ns.winner !== s.winner; s = ns; if (ch) draw(); } };
}

// ---------- Музыка и видео: сохранение в браузере, чтобы на концерте играло без интернета ----------
const MC = 'dostyq-media-v1', LC = 'dostyq-bgm-local', blobs = new Map();
const mediaList = () => {
  const l = [];
  (C.program || []).forEach(a => { a.music && l.push(a.music); a.video && l.push(a.video); (a.pads || []).forEach(p => p.src && l.push(p.src)); });
  (C.bgm || []).forEach(t => t.src && l.push(t.src));
  NOMS.forEach(n => { n.video && l.push(n.video); n.nominees.forEach(p => p.video && l.push(p.video)); });
  return [...new Set(l)];
};
const openMC = () => window.caches ? caches.open(MC) : Promise.reject(new Error('no cache'));
const media = {
  list: mediaList,
  async url(src) {
    if (!src) return src; if (blobs.has(src)) return blobs.get(src);
    try { const r = await (await openMC()).match(src); if (r) { const u = URL.createObjectURL(await r.blob()); blobs.set(src, u); return u; } } catch (e) {}
    try { const r = await (await caches.open(LC)).match(src); if (r) { const u = URL.createObjectURL(await r.blob()); blobs.set(src, u); return u; } } catch (e) {}
    return src;
  },
  // Фоновая музыка, добавленная с этого ноутбука (хранится отдельно, «Очистить» её не трогает)
  // key: 'dostyq-bgm-local' — фон; 'dostyq-pads-N' — отбивки номера N
  localList: (key = 'dostyq-bgm-local') => store.get(key, []),
  async addLocal(file, key = 'dostyq-bgm-local') {
    try { navigator.storage?.persist?.(); } catch (e) {}
    const id = 'local-bgm/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await (await caches.open(LC)).put(id, new Response(file, { headers: { 'Content-Type': file.type || 'audio/mpeg' } }));
    const l = media.localList(key); l.push({ src: id, name: file.name.replace(/\.[^.]+$/, '') }); store.set(key, l); return id;
  },
  // Есть ли файл добавленного трека в памяти этого браузера
  async hasLocal(src) { try { return !!(await (await caches.open(LC)).match(src)); } catch (e) { return false; } },
  async putLocal(src, blob) { try { await (await caches.open(LC)).put(src, new Response(blob, { headers: { 'Content-Type': blob.type || 'audio/mpeg' } })); } catch (e) {} },
  // Заменить файл у трека, который потерялся (тот же пункт списка)
  async replaceLocal(src, file, key = 'dostyq-bgm-local') {
    await (await caches.open(LC)).put(src, new Response(file, { headers: { 'Content-Type': file.type || 'audio/mpeg' } }));
    const u = blobs.get(src); if (u) { URL.revokeObjectURL(u); blobs.delete(src); }
    store.set(key, media.localList(key).map(t => t.src === src ? { ...t, name: file.name.replace(/\.[^.]+$/, '') } : t));
  },
  async removeLocal(src, key = 'dostyq-bgm-local') {
    try { await (await caches.open(LC)).delete(src); } catch (e) {}
    store.set(key, media.localList(key).filter(t => t.src !== src));
  },
  async has(src) { try { return !!(await (await openMC()).match(src)); } catch (e) { return false; } },
  async save(src) {
    const c = await openMC(); if (await c.match(src)) return 'have';
    const r = await fetch(src, { cache: 'no-store' }); if (!r.ok) return 'missing';
    const b = await r.blob(); await c.put(src, new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type') || '' } })); return b.size;
  },
  async clear() { blobs.forEach(u => URL.revokeObjectURL(u)); blobs.clear(); try { await caches.delete(MC); } catch (e) {} }
};

window.Dostyq = { VER, C, NOMS, esc, tr, store, bus, cloud, Phone, initials, deviceId, voteUrl, shortUrl, qrSvg, STATUE, media };
})();
