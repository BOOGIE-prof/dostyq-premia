// ============ DOSTYQ PREMIA — пульт ведущего ============
{
const D = window.Dostyq, { C, NOMS, esc, store, bus, Sfx } = D;
const DEMO = !!window.DOSTYQ_DEMO;
const SEQ = ['intro', 'nominees', 'voting', 'closed', 'winner'];
const KINDS = { show: ['Көрініс + би', 'Сценка + танец'], dance: ['Би', 'Танец'], video: ['Бейне', 'Видео'], scene: ['Көрініс', 'Сценка'], quiz: ['Викторина', 'Викторина'], kvn: ['КВН', 'КВН'], song: ['Ән', 'Песня'], game: ['Ойын', 'Игра'] };
const PROG = (C.program || []).map(a => { const k = KINDS[a.kind] || [a.kind || '', a.kind || '']; return { text: a.cls, sub: k[0] === k[1] ? k[0] : k[0] + ' · ' + k[1], ru: (a.ru || a.cls) + ' — ' + (k[1] === k[1].toUpperCase() ? k[1] : k[1].toLowerCase()), music: a.music, video: a.video, kind: a.kind, pads: a.pads || [] }; });
// Общий сценарий: номера и номинации вперемешку (config.js → order)
const ORDER = (C.order || []).map(x => {
  if (typeof x === 'number') return PROG[x - 1] ? { t: 'act', k: x - 1, ru: PROG[x - 1].ru } : null;
  if (x === 'finale') return { t: 'end', ru: 'Финал: «С Новым годом!»' };
  const i = NOMS.findIndex(n => n.id === x);
  return i >= 0 && NOMS[i].nominees.length ? { t: 'nom', i, ru: NOMS[i].title.ru } : null;
}).filter(Boolean);
const PHASE_RU = { lobby: 'Заставка с QR', break: 'Номер / перерыв', intro: 'Объявление номинации', nominees: 'Номинанты на экране', voting: 'Идёт голосование', closed: 'Голосование закрыто', winner: 'Победитель', video: 'Видео / фото на весь экран' };

let st = store.get('dostyq-state', null) || { phase: 'lobby', nom: 0, winner: 0, seq: 0, breakText: '' };
if (st.phase === 'video') st = { ...st, ...(st.ret || { phase: 'lobby' }) };
let votes = store.get('dostyq-votes', {});     // { nomId: { deviceId: nomineeIndex } }
let picks = store.get('dostyq-picks', {});     // { nomId: nomineeIndex } — выбранный победитель
let showCounts = !DEMO;
let cl = null, unsub = null, online = false;

const app = document.getElementById('app');
app.innerHTML = `
<header class="top">
  <span class="brand gold">DOSTYQ</span><span class="role">${DEMO ? 'Демо: экран, пульт и телефон на одной странице' : 'Пульт ведущего'}</span>
  <span class="chip" id="net"></span>
  <span class="grow"></span>
  ${DEMO ? '' : '<button type="button" id="openScreen" class="btn gold-b">Открыть экран для LED ↗</button>'}
  <button type="button" id="mute" class="btn"></button>
</header>
<div class="oldscr" id="mErrB" style="display:none">🔇 <span></span> <button type="button" class="btn sm" id="mErrX">Скрыть</button></div>
<div class="oldscr" id="oldScr" style="display:none">⚠ Окно экрана (LED) открыто со старой версией сайта. Нажми в окне экрана <b>Ctrl + Shift + R</b> (или закрой его и открой заново кнопкой «Открыть экран для LED»). Иначе музыка может играть не та.</div>
<div class="lay">
  <aside class="noms">${ORDER.length ? '<h3>Сценарий <button type="button" class="btn sm ghost" id="restart">С начала</button></h3><p class="muted">«Дальше» идёт по этому списку. Можно нажать на любой пункт.</p><ol id="progList" class="prog"></ol>' : ''}
    <h3>Номинации</h3><ol id="nomList"></ol>
    <h3>Общие экраны</h3>
    <button type="button" class="btn wide" data-go="lobby">Заставка с QR-кодом</button>
    <button type="button" class="btn wide" id="qrBig">QR на весь экран</button>
    <label class="fld">Сейчас на сцене (необязательно)<input id="breakText" placeholder="Например: танец 9 «А» класса"></label>
    <button type="button" class="btn wide" data-go="break">Номер / перерыв</button>
  </aside>
  <section class="mid">
    <div class="prevrow">
      <div class="prevwrap"><div id="prev" class="prev"></div><div class="now" id="now"></div></div>
      ${DEMO ? '<div class="phonewrap"><div class="phone"><div class="notch"></div><div id="phone" class="phscr"></div></div><p class="cap">Так видят зрители на телефоне — попробуй проголосовать</p></div>' : ''}
    </div>
    <div class="actp" id="actp"></div>
    <div class="steps" id="steps"></div>
    <button type="button" class="btn next" id="next"></button>
  </section>
  <section class="side">
    <div class="panel"><div class="ph-h"><h3>Голоса</h3><button type="button" class="btn sm" id="peek"></button></div>
      <p class="muted">Видно только тебе — на экране голоса не показываются.</p>
      <div id="bars"></div>
      ${DEMO ? '<button type="button" class="btn wide" id="bots">+ 25 голосов от «зала»</button>' : ''}
      <button type="button" class="btn sm ghost" id="reset">Сбросить голоса этой номинации</button>
    </div>
    <div class="panel"><h3>Видео и фото на экран</h3><div id="vids"></div></div>
    <div class="panel" id="dlPanel"><h3>Музыка и видео без интернета</h3><p class="muted" id="dlInfo">Проверяю…</p>
      <button type="button" class="btn wide gold-b" id="dlAll">⬇ Скачать всё заранее</button><button type="button" class="btn sm ghost" id="dlClear">Очистить и скачать заново</button></div>
    <div class="panel" id="cloudPanel"></div>
  </section>
  <section class="music"><div class="panel bgmp">
    <h3>Фоновая музыка</h3>
    <div class="bnow" id="bNow"></div>
    <div class="prog-bar" id="bBar"><i></i><span></span></div>
    <div class="brow"><button type="button" class="btn big gold-b" id="bPlay"></button><button type="button" class="btn" id="bNext" title="Следующий трек">⏭</button></div>
    <button type="button" class="btn wide" id="bFade">🔉 Плавно убрать</button>
    <label class="vol">Громкость<input type="range" id="bVol" min="0" max="1" step="0.05" value="0.6"></label>
    <label class="chk"><input type="checkbox" id="bAuto" checked> Дальше по списку, по кругу</label>
    <ol class="blist" id="bList"></ol>
    <label class="btn wide addb">+ Добавить музыку с ноутбука<input type="file" id="bAdd" accept="audio/*,.mp3,.m4a,.wav,.aac,.ogg" multiple hidden></label><input type="file" id="reAdd" accept="audio/*,.mp3,.m4a,.wav,.aac,.ogg" hidden><button type="button" class="btn wide" id="bExport">⬇ Скачать все добавленные треки (zip)</button>
    <p class="muted">Нажми на трек, и он заиграет с начала на экране (LED). Большая кнопка «Пауза» останавливает, «Продолжить» — с того же места. Когда включается музыка или видео номера, фон сам плавно затихает. Звуки номинаций (фанфары, дробь) играют сами поверх фона.</p>
  </div></section>
</div>`;

const $ = id => document.getElementById(id);
const nomId = () => NOMS[st.nom].id;
const counts = (i = st.nom) => { const c = NOMS[i].nominees.map(() => 0); Object.values(votes[NOMS[i].id] || {}).forEach(v => { if (c[v] != null) c[v]++; }); return c; };
const leader = (i = st.nom) => { const c = counts(i), m = Math.max(0, ...c); return { idx: c.indexOf(m), tie: c.filter(x => x === m).length > 1 && m > 0, max: m }; };

// ---------- Экран-превью и телефон ----------
const prev = D.Screen($('prev'), { sound: DEMO, reportVideoEnd: DEMO });
const phone = DEMO ? D.Phone($('phone'), (n, i) => addVote(NOMS[n].id, 'demo-phone', i), { key: 'dostyq-demo-mine' }) : null;
if (DEMO) document.addEventListener('pointerdown', () => Sfx.init(), { capture: true });

// ---------- Состояние ----------
function set(patch) {
  if (!('qrBig' in patch) && patch.phase && patch.phase !== st.phase) patch.qrBig = false;
  st = { ...st, ...patch, fanfare: Sfx.fanfareName, seq: (st.seq || 0) + 1 };
  store.set('dostyq-state', st);
  bus.send({ t: 'state', s: st });
  prev.apply(st); phone?.apply(st);
  pushCloud(); watchVotes(); draw();
}
function go(phase) {
  if (phase === 'winner') { const p = picks[nomId()] ?? leader().idx; picks[nomId()] = p; store.set('dostyq-picks', picks); return set({ phase, winner: p }); }
  if (phase === 'break') return set({ phase, breakText: $('breakText').value.trim(), breakSub: '', fin: false, act: -1 });
  set({ phase });
}
function enter(k) {
  const o = ORDER[k]; if (!o) return;
  if (o.t === 'act') return set({ step: k, phase: 'break', breakText: PROG[o.k].text, breakSub: PROG[o.k].sub, fin: false, act: o.k, lastAct: Math.max(o.k, st.lastAct ?? -1) });
  if (o.t === 'nom') return set({ step: k, nom: o.i, phase: 'intro' });
  set({ step: k, phase: 'break', breakText: 'Жаңа жылыңызбен!', breakSub: 'С Новым годом!', fin: true, act: -1 });
}
const stepNow = () => st.step ?? -1;
function next() {
  if (st.phase === 'video') return set({ ...(st.ret || { phase: 'lobby' }), video: null, ret: null });
  const i = SEQ.indexOf(st.phase);
  if (ORDER.length) {
    if (i >= 0 && i < SEQ.length - 1) return go(SEQ[i + 1]);
    if (stepNow() < ORDER.length - 1) return enter(stepNow() + 1);
    return go('lobby');
  }
  if (i < 0) return go('intro');
  if (i < SEQ.length - 1) return go(SEQ[i + 1]);
  if (st.nom < NOMS.length - 1) return set({ phase: 'break', nom: st.nom + 1, breakText: $('breakText').value.trim(), breakSub: '', act: -1 });
  go('lobby');
}
function nextLabel() {
  if (st.phase === 'video') return st.video?.img ? 'Убрать фото с экрана' : 'Закончить видео';
  const i = SEQ.indexOf(st.phase), n = NOMS[st.nom].title.ru;
  if (ORDER.length) {
    if (i >= 0 && i < SEQ.length - 1) return ['', 'Показать номинантов', 'Открыть голосование', 'Закрыть голосование', 'Объявить победителя'][i + 1];
    const o = ORDER[stepNow() + 1];
    if (curAct() >= 0 && ms.music?.playing) return 'Дальше (музыка плавно затихнет)';
    if (!o) return 'Финальная заставка с QR';
    return o.t === 'act' ? `Дальше: номер ${o.k + 1} — ${PROG[o.k].ru}` : o.t === 'nom' ? `Дальше: номинация «${o.ru}»` : 'Дальше: финал «С Новым годом!»';
  }
  if (i < 0) return `Объявить: «${n}»`;
  if (i < SEQ.length - 1) return ['', 'Показать номинантов', 'Открыть голосование', 'Закрыть голосование', 'Объявить победителя'][i + 1];
  return st.nom < NOMS.length - 1 ? `Дальше: номер, потом «${NOMS[st.nom + 1].title.ru}»` : 'Финальная заставка';
}
function addVote(nid, dev, c) {
  if (st.phase !== 'voting' || nid !== nomId()) return;
  (votes[nid] ||= {})[dev] = c; store.set('dostyq-votes', votes); drawBars();
}

// ---------- Музыка и видео номера ----------
const sendMedia = m => DEMO ? prev.media(m) : bus.send({ t: 'media', ...m });
let ms = { music: {}, video: null }, mErr = '';
const fmt = t => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const curAct = () => st.phase === 'break' && st.act >= 0 ? st.act : st.phase === 'video' && st.ret?.phase === 'break' && st.ret.act >= 0 ? st.ret.act : -1;
function drawAct() {
  const k = curAct(), el = $('actp'); $('steps').style.display = k >= 0 ? 'none' : '';
  if (k < 0) { el.innerHTML = ''; return; }
  const a = PROG[k], vplay = st.phase === 'video' && st.video?.src === a.video;
  el.innerHTML = `<div class="ah"><span class="n">${k + 1}</span><b>${esc(a.ru)}</b></div>`
    + (a.music ? `<div class="mrow"><button type="button" class="btn big gold-b" id="mPlay"></button><button type="button" class="btn" id="mRe">⟲ С начала</button><button type="button" class="btn" id="mFade">🔉 Плавно убрать</button>
       <label class="vol">Громкость<input type="range" id="mVol" min="0" max="1" step="0.05" value="${ms.music.vol ?? 1}"></label></div>
       <div class="prog-bar" id="mBar"><i></i><span></span></div>` : '')
    + (a.video ? `<div class="mrow"><button type="button" class="btn big${vplay ? '' : ' gold-b'}" id="vAct">${vplay ? '■ Убрать видео с экрана' : '▶ Видео номера на весь экран'}</button>${vplay ? '<button type="button" class="btn" id="vToggle">⏯ Пауза / дальше</button><button type="button" class="btn" id="vRe">⟲ С начала</button>' : ''}</div>${vplay ? '<div class="prog-bar" id="vBar"><i></i><span></span></div>' : ''}` : '')
    + (hasPads(k) ? padsHtml(k) : '')
    + (!a.music && !a.video && !hasPads(k) ? '<p class="muted">У этого номера нет музыки и видео. Пришли файл, и я добавлю.</p>' : '')
    + (mErr ? `<p class="warn">${esc(mErr)}</p>` : '') + (a.music && !DEMO ? '<p class="muted">Музыка играет из окна экрана (LED). Если пульт не видит экран, открой его кнопкой вверху.</p>' : '');
  tickAct(); if (hasPads(k)) checkMiss(padList(k), drawAct);
}
// ---------- Пульт КВН: отбивки и музыка, только на своём номере ----------
const padKey = k => 'dostyq-pads-' + k;
// Треки с ноутбука, у которых в памяти браузера нет файла: отмечаем ⚠, клик — выбрать файл заново
const miss = new Set(); let reTarget = null;
async function checkMiss(list, redraw) { let ch = false; for (const t of list) if (t.local) { const gone = !(await D.media.hasLocal(t.src)); if (gone !== miss.has(t.src)) { gone ? miss.add(t.src) : miss.delete(t.src); ch = true; } } if (ch) redraw(); }
// Все треки, добавленные с ноутбука (фон + отбивки), одним zip-архивом — чтобы прислать и встроить в сайт
const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = crcT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(files) {
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  for (const f of files) {
    const nm = enc.encode(f.name), d = f.data, crc = crc32(d), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 0x5B99, true); h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nm.length, true);
    parts.push(h, nm, d);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x800, true); c.setUint16(14, 0x5B99, true); c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    cen.push(c, nm); off += 30 + nm.length + d.length;
  }
  const size = cen.reduce((s, x) => s + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cen, e], { type: 'application/zip' });
}
async function exportLocal(btn) {
  const groups = [['фон', 'dostyq-bgm-local'], ...PROG.map((p, k) => [`${String(k + 1).padStart(2, '0')} ${p.ru}`.replace(/[\\/:*?"<>|«»]/g, ''), padKey(k)])];
  const cache = await caches.open('dostyq-bgm-local'), files = [], lost = []; const t0 = btn.textContent; btn.disabled = true; btn.textContent = 'Собираю…';
  try {
    for (const [dir, key] of groups) { let i = 0; for (const t of D.media.localList(key)) { i++; const r = await cache.match(t.src); if (!r) { lost.push(t.name); continue; } const bl = await r.blob(); const ext = /wav/.test(bl.type) ? 'wav' : /mp4|m4a|aac/.test(bl.type) ? 'm4a' : /ogg/.test(bl.type) ? 'ogg' : 'mp3';
      files.push({ name: `${dir}/${String(i).padStart(2, '0')} ${t.name.replace(/[\\/:*?"<>|]/g, '')}.${ext}`, data: new Uint8Array(await bl.arrayBuffer()) }); } }
    if (!files.length) { alert('Нет добавленных треков с файлами.' + (lost.length ? '\nБез файла: ' + lost.join(', ') : '')); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(zip(files)); a.download = 'DOSTYQ-muzyka.zip'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    if (lost.length) alert('Скачано: ' + files.length + '. Без файла (выбери их заново): ' + lost.join(', '));
  } catch (e) { alert('Не получилось собрать архив: ' + e.message); }
  finally { btn.disabled = false; btn.textContent = t0; }
}
function askRe(src, key) { reTarget = { src, key }; $('reAdd').click(); }
const hasPads = k => PROG[k].kind === 'kvn' || PROG[k].pads.length > 0;
const padList = k => [...PROG[k].pads.map(p => ({ src: p.src, name: p.name || p.src.split('/').pop().replace(/\.[^.]+$/, '') })), ...D.media.localList(padKey(k)).map(p => ({ ...p, local: true }))];
function padsHtml(k) {
  const l = padList(k);
  return `<div class="pads"><div class="pads-h"><b>🎛 Пульт КВН — отбивки и музыка</b><span class="muted">Плитка — всегда с начала. «Пауза» — стоп и продолжить с того же места. Клавиши 1–9 = плитки.</span></div>
    <div class="pgrid">${l.map((p, i) => `<div class="pcell"><button type="button" class="pbtn${miss.has(p.src) ? ' miss' : ''}" data-pad="${i}"><span class="pk">${i < 9 ? i + 1 : ''}</span><span class="pn">${miss.has(p.src) ? '⚠ ' : ''}${esc(p.name)}${miss.has(p.src) ? '<small>нет файла — нажми, чтобы выбрать заново</small>' : ''}</span><i></i></button></div>`).join('') || '<p class="muted">Пока пусто. Добавь отбивки и музыку КВН кнопкой ниже или пришли файлы.</p>'}</div>
    <div class="mrow"><button type="button" class="btn big gold-b" id="pToggle">⏸ Пауза</button><button type="button" class="btn" id="pRe">⟲ С начала</button><button type="button" class="btn" id="pStop">■ Стоп</button><button type="button" class="btn" id="pFade">🔉 Плавно убрать</button>
      <label class="btn addb">+ Добавить с ноутбука<input type="file" id="padAdd" accept="audio/*,.mp3,.m4a,.wav,.aac,.ogg" multiple hidden></label>
      <label class="vol">Громкость<input type="range" id="pVol" min="0" max="1" step="0.05" value="${ms.pad?.vol ?? 1}"></label></div></div>`;
}
function padPlay(i) {
  { const p = padList(curAct())[i]; if (p && miss.has(p.src)) return askRe(p.src, padKey(curAct())); }
  const k = curAct(); if (k < 0 || !hasPads(k)) return; const p = padList(k)[i]; if (!p) return; Sfx.init();
  sendMedia({ kind: 'pad', cmd: 'play', src: p.src });   // плитка всегда с начала; пауза/продолжить — кнопкой «Пауза»
}
function tickPads() {
  const k = curAct(); if (k < 0 || !hasPads(k)) return; const l = padList(k), t = ms.pad || {};
  document.querySelectorAll('.pbtn').forEach(b => { const p = l[+b.dataset.pad], cur = p && t.src === p.src, on = cur && t.playing, ps = cur && !t.playing && t.cur > 0 && !(t.dur && t.cur >= t.dur - .3);
    b.classList.toggle('on', !!on); b.classList.toggle('paused', !!ps); b.querySelector('i').style.width = (on || ps) && t.dur ? t.cur / t.dur * 100 + '%' : '0'; b.querySelector('.pk').textContent = ps ? '⏸' : +b.dataset.pad < 9 ? +b.dataset.pad + 1 : ''; });
  const tg = $('pToggle'); if (tg) { const has = t.src && t.cur > 0 && !(t.dur && t.cur >= t.dur - .3); tg.textContent = t.playing ? '⏸ Пауза' : has ? '▶ Продолжить' : '⏸ Пауза'; tg.disabled = !t.playing && !has; }
}
function tickAct() {
  const k = curAct(); if (k < 0) return; const a = PROG[k];
  const m = ms.music?.src === a.music ? ms.music : { cur: 0, dur: 0, playing: false };
  if ($('mPlay')) $('mPlay').textContent = m.playing ? '⏸ Пауза' : m.cur > 0 ? '▶ Продолжить музыку' : '▶ Включить музыку';
  const bar = (id, t) => { const b = $(id); if (!b) return; b.querySelector('i').style.width = (t.dur ? t.cur / t.dur * 100 : 0) + '%'; b.querySelector('span').textContent = `${fmt(t.cur)} / ${t.dur ? fmt(t.dur) : '–:––'}`; };
  bar('mBar', m); if (ms.video) bar('vBar', ms.video); tickPads();
}
bus.on(async m => {
  if (m.t !== 'needLocal' || !m.src) return;
  try { const r = await (await caches.open('dostyq-bgm-local')).match(m.src); if (r) return bus.send({ t: 'localBlob', src: m.src, blob: await r.blob() }); } catch (e) {}
  bus.send({ t: 'localGone', src: m.src }); if (!miss.has(m.src)) { miss.add(m.src); drawBgm(); drawAct(); }
});
const showErr = () => { const b = $('mErrB'); if (!b) return; b.style.display = mErr ? '' : 'none'; b.querySelector('span').textContent = mErr; };
bus.on(m => {
  if (m.t !== 'mstat') return;
  if ('err' in m) { mErr = m.err; showErr(); drawAct(); return; }
  const was = ms.music?.playing; ms = m;
  if (mErr && (m.music?.playing || m.bgm?.playing || m.pad?.playing || m.video?.playing)) { mErr = ''; showErr(); drawAct(); } else tickAct();
  if (was !== m.music?.playing) draw();
});

// ---------- Фоновая музыка ----------
let bs = {};
const bTracks = () => [...(C.bgm || []).map(t => ({ src: t.src, name: t.name || t.src.split('/').pop().replace(/\.[^.]+$/, '') })), ...D.media.localList().map(t => ({ ...t, local: true }))];
function bPlayIdx(k, user) { const l = bTracks(); if (!l.length) return; const t = l[(k + l.length) % l.length];
  if (miss.has(t.src)) { if (user) askRe(t.src, 'dostyq-bgm-local'); else if (l.some(x => !miss.has(x.src))) { let j = k + 1; while (miss.has(l[(j + l.length) % l.length].src)) j++; return bPlayIdx(j); } return; }
  Sfx.init(); sendMedia({ kind: 'bgm', cmd: 'play', src: t.src, name: t.name }); bs = { ...bs, src: t.src, name: t.name }; drawBgm(); }
const bIdx = () => bTracks().findIndex(t => t.src === bs.src);
function drawBgm() {
  const l = bTracks();
  $('bList').innerHTML = l.length ? l.map((t, k) => `<li class="${t.src === bs.src ? 'on' : ''}${miss.has(t.src) ? ' miss' : ''}"><button type="button" class="bt" data-bgm="${k}"><span class="bi">${miss.has(t.src) ? '⚠' : t.src === bs.src ? (bs.playing ? '⏸' : '▶') : '▶'}</span><span class="bn">${esc(t.name)}${miss.has(t.src) ? '<small>нет файла — нажми, чтобы выбрать заново</small>' : ''}</span></button></li>`).join('')
    : '<li class="empty">Пока нет треков. Добавь музыку с ноутбука кнопкой ниже или пришли файлы.</li>';
  tickBgm(); checkMiss(l, drawBgm);
}
function tickBgm() {
  const on = bs.src && bs.playing;
  $('bPlay').textContent = on ? '⏸ Пауза' : bs.src && bs.cur > 0 ? '▶ Продолжить' : '▶ Включить фон';
  $('bNow').innerHTML = bs.src ? `<span class="${on ? 'live-b' : ''}">${on ? '● Играет' : 'Пауза'}</span> ${esc(bs.name || '')}` : '<span class="muted">Сейчас тишина</span>';
  const b = $('bBar'); b.querySelector('i').style.width = (bs.dur ? bs.cur / bs.dur * 100 : 0) + '%'; b.querySelector('span').textContent = bs.src ? `${fmt(bs.cur)} / ${bs.dur ? fmt(bs.dur) : '–:––'}` : '';
}
let oldScr = false;
bus.on(m => {
  if (m.t !== 'mstat' || 'err' in m) return; const o = m.ver !== D.VER;
  if (o) bus.send({ t: 'adminVer', v: D.VER });
  if (o !== oldScr) { oldScr = o; $('oldScr').style.display = o ? '' : 'none'; }
});
bus.on(m => {
  if (m.t === 'bgmEnded' && m.src === bs.src) { if ($('bAuto').checked) bPlayIdx(bIdx() + 1); return; }
  if (m.t !== 'mstat' || !m.bgm) return;
  const was = [bs.src, bs.playing]; bs = m.bgm.src ? m.bgm : { ...bs, playing: false, cur: 0, dur: 0, src: m.bgm.src };
  if (was[0] !== bs.src || was[1] !== bs.playing) drawBgm(); else tickBgm();
});

// ---------- Скачать всё заранее ----------
async function dlStatus() {
  const l = D.media.list(); let have = 0; for (const f of l) if (await D.media.has(f)) have++;
  $('dlInfo').textContent = !window.caches ? 'Этот браузер не умеет сохранять файлы. Открой сайт в Chrome.' : l.length ? `Сохранено ${have} из ${l.length} файлов.${have < l.length ? ' Перед концертом нажми «Скачать всё заранее», на том ноутбуке, где будет экран.' : ' Всё готово: играет даже без интернета.'}` : 'Пока нет файлов музыки и видео.';
}
async function dlAll() {
  const l = D.media.list(); let i = 0, mb = 0, miss = [];
  for (const f of l) { i++; $('dlInfo').textContent = `Скачиваю ${i} из ${l.length}… ${Math.round(mb)} МБ`; try { const r = await D.media.save(f); if (r === 'missing') miss.push(f); else if (typeof r === 'number') mb += r / 1048576; } catch (e) { miss.push(f); } }
  await dlStatus(); if (miss.length) $('dlInfo').textContent += ' Не найдены: ' + miss.join(', ');
}

// ---------- Отрисовка пульта ----------
function draw() {
  $('nomList').innerHTML = NOMS.map((n, i) => {
    const w = picks[n.id], done = w != null && (i !== st.nom || st.phase === 'winner' || st.phase === 'break' && st.nom > i);
    const miss = missing[n.id], warn = !n.nominees.length ? 'нет номинантов' : miss ? 'нет файлов: ' + miss : '';
    return `<li><button type="button" data-nom="${i}" class="${i === st.nom ? 'on' : ''}"><span class="n">${i + 1}</span><span>${esc(n.title.ru)}<small>${done && n.nominees[w] ? '🏆 ' + esc(n.nominees[w].name) : esc(n.title.kz)}</small>${warn ? `<small class="miss">${warn}</small>` : ''}</span></button></li>`;
  }).join('');
  const i = SEQ.indexOf(st.phase);
  $('steps').innerHTML = SEQ.map((p, k) => `<button type="button" class="step${p === st.phase ? ' on' : ''}${i > k ? ' done' : ''}" data-go="${p}"><span>${k + 1}</span>${['Объявить', 'Номинанты', 'Открыть голосование', 'Закрыть', 'Победитель'][k]}</button>`).join('');
  $('now').innerHTML = `<b>На экране:</b> ${PHASE_RU[st.phase]}${SEQ.includes(st.phase) ? ` · «${esc(NOMS[st.nom].title.ru)}»` : ''}`;
  if (ORDER.length) {
    const cur = stepNow();
    $('progList').innerHTML = ORDER.map((o, k) => `<li><button type="button" data-step="${k}" class="${o.t}${k === cur ? ' on' : ''}${k < cur ? ' done' : ''}"><span class="n">${k + 1}</span>${o.t === 'act' ? '🎭 ' : o.t === 'nom' ? '🏆 ' : '✨ '}${esc(o.ru)}</button></li>`).join('');
    const L = $('progList'), on = L.querySelector('.on'); if (on) L.scrollTop = on.offsetTop - L.offsetTop - L.clientHeight / 2 + on.offsetHeight / 2;
  }
  $('next').innerHTML = `${esc(nextLabel())} <kbd>Пробел</kbd>`;
  $('mute').textContent = Sfx.muted ? 'Звук: выкл' : 'Звук: вкл';
  $('qrBig').classList.toggle('gold-b', !!st.qrBig); $('qrBig').textContent = st.qrBig ? 'Убрать большой QR' : 'QR на весь экран';
  $('net').textContent = online ? 'Онлайн-голосование подключено' : C.firebase ? 'Войди паролем ведущего (справа внизу)' : 'Демо-режим (без облака)';
  $('net').className = 'chip ' + (online ? 'ok' : C.firebase ? 'bad' : '');
  const n = NOMS[st.nom], vs = [], ps = [];
  if (n.video) vs.push([n.video, 'Видео номинации']);
  n.nominees.forEach(p => { p.video && vs.push([p.video, p.name]); (p.full || p.photo) && ps.push([p.full || p.photo, p.name]); });
  const curSrc = st.phase === 'video' ? st.video?.src : null;
  $('vids').innerHTML = (vs.length ? vs.map(([src, l]) => `<button type="button" class="btn wide${src === curSrc ? ' gold-b' : ''}" data-vid="${esc(src)}" data-lab="${esc(l)}">▶ ${esc(l)}</button>`).join('') : '')
    + (ps.length ? `<p class="muted">Фото на весь экран:</p>` + ps.map(([src, l]) => `<button type="button" class="btn wide${src === curSrc ? ' gold-b' : ''}" data-img="${esc(src)}" data-lab="${esc(l)}">🖼 ${esc(l)}</button>`).join('') : '')
    + (!vs.length && !ps.length ? '<p class="muted">У этой номинации нет видео и фото.</p>' : '')
    + (st.phase === 'video' ? `<button type="button" class="btn wide gold-b" id="stopVid">■ ${st.video?.img ? 'Убрать фото' : 'Остановить видео'} и вернуться</button>` : '');
  drawBars(); drawCloud(); drawAct(); if (!drawBgm.done) { drawBgm.done = 1; drawBgm(); }
}
function drawBars() {
  const c = counts(), tot = c.reduce((a, b) => a + b, 0), L = leader(), pick = picks[nomId()] ?? L.idx;
  $('peek').textContent = showCounts ? 'Скрыть' : 'Показать';
  $('bars').innerHTML = `<p class="tot">Всего голосов: <b>${tot}</b>${st.phase === 'voting' ? ' <span class="live">● идёт</span>' : ''}</p>` + NOMS[st.nom].nominees.map((p, i) => {
    const pc = tot ? Math.round(c[i] / tot * 100) : 0;
    return `<label class="bar${i === pick ? ' pick' : ''}"><input type="radio" name="pick" value="${i}" ${i === pick ? 'checked' : ''}>
      <span class="bn">${esc(p.name)}</span><span class="bv">${showCounts ? `${c[i]} · ${pc}%` : '••'}</span>
      <span class="track"><i style="width:${showCounts ? pc : 0}%"></i></span></label>`;
  }).join('') + (L.tie && showCounts ? '<p class="warn">Ничья! Отметь победителя вручную.</p>' : '<p class="muted">Победитель по умолчанию — у кого больше голосов. Можно отметить вручную.</p>');
}

// ---------- Облако ----------
function drawCloud() {
  const p = $('cloudPanel');
  if (!C.firebase) { p.innerHTML = `<h3>Онлайн-голосование</h3><p class="muted">${DEMO ? 'В демо голоса идут с телефона справа и кнопки «+ 25 голосов». На концерте подключим облако — и голосовать сможет весь зал по QR.' : 'Облако не подключено: голоса принимаются только с вкладок в этом же браузере. Заполни firebase в config.js.'}</p>`; return; }
  if (online) { p.innerHTML = `<h3>Онлайн-голосование</h3><p class="muted">Подключено. Ссылка для QR: <b>${esc(D.shortUrl(D.voteUrl()))}</b></p>`; return; }
  p.innerHTML = `<h3>Вход ведущего</h3><form id="login"><label class="fld">Пароль ведущего<input id="pw" type="password" autocomplete="current-password"></label><button class="btn wide gold-b">Войти</button><p class="muted" id="lerr"></p></form>`;
  $('login').onsubmit = async e => {
    e.preventDefault(); cl = await D.cloud(); if (!cl) { $('lerr').textContent = 'Нет связи с Firebase'; return; }
    try { await cl.auth.signInWithEmailAndPassword(cl.au, C.adminEmail, $('pw').value); } catch (er) { $('lerr').textContent = 'Неверный пароль'; }
  };
}
async function initCloud() {
  if (!C.firebase) return; cl = await D.cloud(); if (!cl) return draw();
  cl.auth.onAuthStateChanged(cl.au, u => { online = !!u; if (online) { pushCloud(); watchVotes(true); } draw(); });
}
function pushCloud() {
  if (!online) return;
  const { fs, db } = cl, s = { phase: st.phase === 'video' ? (st.ret?.phase || 'lobby') : st.phase, nom: st.nom, nomId: nomId(), winner: st.winner ?? 0, seq: st.seq };
  fs.setDoc(fs.doc(db, 'live', 'state'), s).catch(e => console.error(e));
}
let watching = null;
function watchVotes(force) {
  if (!online || (!force && watching === nomId())) return;
  unsub?.(); watching = nomId();
  const { fs, db } = cl, nid = watching;
  unsub = fs.onSnapshot(fs.query(fs.collection(db, 'votes'), fs.where('nom', '==', nid)), snap => {
    const m = {}; snap.forEach(d => { m[d.id] = d.data().c; }); votes[nid] = m; store.set('dostyq-votes', votes); drawBars();
  });
}

// ---------- События ----------
bus.on(m => {
  if (m.t === 'hello') bus.send({ t: 'state', s: st });
  if (m.t === 'vote') addVote(m.nid, m.dev, m.c);
  if (m.t === 'videoEnded' && st.phase === 'video') next();
  if (m.t === 'toggleQr') set({ qrBig: !st.qrBig });
});
app.addEventListener('click', e => {
  const b = e.target.closest('button,input[type=radio]'); if (!b) return;
  if (b.dataset.go) go(b.dataset.go);
  else if (b.dataset.step) enter(+b.dataset.step);
  else if (b.id === 'mPlay') { Sfx.init(); const a = PROG[curAct()]; sendMedia({ kind: 'music', cmd: ms.music?.src === a.music && ms.music.playing ? 'pause' : 'play', src: a.music, act: curAct() }); }
  else if (b.id === 'mRe') { Sfx.init(); const a = PROG[curAct()]; sendMedia({ kind: 'music', cmd: 'restart', src: a.music, act: curAct() }); }
  else if (b.id === 'mFade') sendMedia({ kind: 'music', cmd: 'fade' });
  else if (b.id === 'vAct') { const a = PROG[curAct()]; if (st.phase === 'video') next(); else set({ phase: 'video', video: { src: a.video, label: a.ru }, ret: { phase: st.phase, nom: st.nom, winner: st.winner, act: st.act, breakText: st.breakText, breakSub: st.breakSub, fin: false } }); }
  else if (b.id === 'vToggle') sendMedia({ kind: 'video', cmd: 'toggle' });
  else if (b.id === 'vRe') sendMedia({ kind: 'video', cmd: 'restart' });
  else if (b.dataset.pad) padPlay(+b.dataset.pad);
  else if (b.dataset.pdel) { if (confirm('Убрать эту отбивку из списка?')) D.media.removeLocal(b.dataset.pdel, padKey(curAct())).then(drawAct); }
  else if (b.id === 'bExport') exportLocal(b);
  else if (b.id === 'mErrX') { mErr = ''; showErr(); drawAct(); }
  else if (b.id === 'pToggle') sendMedia({ kind: 'pad', cmd: 'toggle' });
  else if (b.id === 'pRe') sendMedia({ kind: 'pad', cmd: 'restart' });
  else if (b.id === 'pStop') sendMedia({ kind: 'pad', cmd: 'stop' });
  else if (b.id === 'pFade') sendMedia({ kind: 'pad', cmd: 'fade' });
  else if (b.dataset.bgm) bPlayIdx(+b.dataset.bgm, true);
  else if (b.dataset.bdel) { if (confirm('Убрать этот трек из списка?')) { if (b.dataset.bdel === bs.src) sendMedia({ kind: 'bgm', cmd: 'stop' }); D.media.removeLocal(b.dataset.bdel).then(drawBgm); } }
  else if (b.id === 'bPlay') { Sfx.init(); if (!bs.src) bPlayIdx(0); else sendMedia({ kind: 'bgm', cmd: 'toggle' }); }
  else if (b.id === 'bNext') bPlayIdx(bIdx() + 1);
  else if (b.id === 'bFade') sendMedia({ kind: 'bgm', cmd: 'fade' });
  else if (b.id === 'dlAll') { b.disabled = true; dlAll().finally(() => b.disabled = false); }
  else if (b.id === 'dlClear') { if (confirm('Удалить сохранённые файлы и скачать заново?')) D.media.clear().then(dlAll); }
  else if (b.id === 'restart') { if (confirm('Начать сценарий с начала? Голоса не удалятся.')) set({ step: -1, phase: 'lobby', lastAct: -1, act: -1 }); }
  else if (b.dataset.nom) { const i = +b.dataset.nom; if (i !== st.nom) { const k = ORDER.findIndex(o => o.t === 'nom' && o.i === i); set({ nom: i, phase: SEQ.includes(st.phase) ? 'break' : st.phase, ...(k >= 0 ? { step: k - 1 } : {}) }); } }
  else if (b.dataset.sfx) { Sfx.init(); if (DEMO) prev.sfx(b.dataset.sfx); else bus.send({ t: 'sfx', name: b.dataset.sfx }); }
  else if (b.dataset.vid || b.dataset.img) { const src = b.dataset.vid || b.dataset.img; if (st.phase === 'video' && st.video?.src === src) return next(); set({ phase: 'video', video: { src, label: b.dataset.lab, img: !!b.dataset.img }, ret: st.phase === 'video' ? st.ret : { phase: st.phase, nom: st.nom, winner: st.winner } }); }
  else if (b.id === 'stopVid' || b.id === 'next') next();
  else if (b.id === 'qrBig') set({ qrBig: !st.qrBig });
  else if (b.dataset.prev) { Sfx.init(); if (b.classList.contains('playing')) { Sfx.stopPreview(); b.classList.remove('playing'); } else { document.querySelectorAll('.fan .playing').forEach(x => x.classList.remove('playing')); b.classList.add('playing'); Sfx.preview(b.dataset.prev); } }
  else if (b.name === 'fan') { Sfx.setFanfare(b.value); set({}); }
  else if (b.id === 'peek') { showCounts = !showCounts; drawBars(); }
  else if (b.id === 'reset') { delete votes[nomId()]; store.set('dostyq-votes', votes); if (online) resetCloud(); drawBars(); }
  else if (b.id === 'bots') { if (st.phase !== 'voting') { $('bars').insertAdjacentHTML('beforeend', '<p class="warn">Сначала открой голосование (шаг 3).</p>'); return; } const w = NOMS[st.nom].nominees.map(() => Math.random() + .2); for (let k = 0; k < 25; k++) { let r = Math.random() * w.reduce((a, b) => a + b), j = 0; while ((r -= w[j]) > 0) j++; addVote(nomId(), 'bot' + Math.random().toString(36).slice(2), j); } }
  else if (b.id === 'mute') { Sfx.setMuted(!Sfx.muted); bus.send({ t: 'mute', m: Sfx.muted }); draw(); }
  else if (b.id === 'openScreen') window.open('screen.html', 'dostyq-screen', 'popup,width=1280,height=720');
  else if (b.name === 'pick') { picks[nomId()] = +b.value; store.set('dostyq-picks', picks); drawBars(); if (st.phase === 'winner') set({ winner: +b.value }); }
});
async function resetCloud() {
  const { fs, db } = cl, q = await fs.getDocs(fs.query(fs.collection(db, 'votes'), fs.where('nom', '==', nomId())));
  q.forEach(d => fs.deleteDoc(d.ref));
}
app.addEventListener('input', e => { if (e.target.id === 'mVol') sendMedia({ kind: 'music', cmd: 'vol', v: +e.target.value }); if (e.target.id === 'bVol') sendMedia({ kind: 'bgm', cmd: 'vol', v: +e.target.value }); if (e.target.id === 'pVol') sendMedia({ kind: 'pad', cmd: 'vol', v: +e.target.value }); });
app.addEventListener('change', async e => {
  if (e.target.id === 'reAdd') { const f = e.target.files[0], t = reTarget; e.target.value = ''; reTarget = null; if (!f || !t) return; try { await D.media.replaceLocal(t.src, f, t.key); miss.delete(t.src); mErr = ''; showErr(); } catch (err) { alert('Не получилось добавить ' + f.name); } drawBgm(); drawAct(); return; }
  if (e.target.id === 'padAdd') { const k = curAct(), fs = [...e.target.files]; e.target.value = ''; for (const f of fs) { try { await D.media.addLocal(f, padKey(k)); } catch (err) { alert('Не получилось добавить ' + f.name); } } drawAct(); return; }
  if (e.target.id !== 'bAdd') return; const fs = [...e.target.files]; e.target.value = '';
  for (const f of fs) { try { await D.media.addLocal(f); } catch (err) { alert('Не получилось добавить ' + f.name); } }
  drawBgm();
});
app.addEventListener('pointerdown', e => {
  const bb = e.target.closest('#bBar'); if (bb && bs.dur) { const r = bb.getBoundingClientRect(); sendMedia({ kind: 'bgm', cmd: 'seek', at: (e.clientX - r.left) / r.width * bs.dur }); return; }
  const b = e.target.closest('#mBar,#vBar'); if (!b) return; const t = b.id === 'mBar' ? ms.music : ms.video; if (!t?.dur) return;
  const r = b.getBoundingClientRect(); sendMedia({ kind: b.id === 'mBar' ? 'music' : 'video', cmd: 'seek', at: (e.clientX - r.left) / r.width * t.dur });
});
document.addEventListener('keydown', e => {
  if (e.target.closest('input,textarea,select')) return;
  if (e.code === 'Space' || e.key === 'ArrowRight') { e.preventDefault(); Sfx.init(); next(); }
  if (/^[1-9]$/.test(e.key) && curAct() >= 0 && hasPads(curAct())) { e.preventDefault(); padPlay(+e.key - 1); }
});

// Проверка: все ли фото и видео на месте
const missing = {};
async function exists(f) {
  const m = f.match(/^(.*)\.(jpe?g|png|webp)$/i), list = m ? [f, ...['jpg', 'jpeg', 'png', 'webp', 'JPG', 'JPEG', 'PNG'].map(x => m[1] + '.' + x)] : [f];
  for (const u of list) { try { const r = await fetch(u, { method: 'HEAD', cache: 'no-store' }); if (r.ok) return true; } catch (e) {} }
  return false;
}
(async () => {
  for (const n of NOMS) {
    let k = 0;
    for (const p of n.nominees) for (const f of [p.photo, p.video]) {
      if (!f) continue;
      if (!(await exists(f))) k++;
    }
    if (k) missing[n.id] = k;
  }
  draw();
})();

prev.apply(st); phone?.apply(st); bus.send({ t: 'state', s: st }); draw(); initCloud(); dlStatus();
// Треки, которые уже встроены в сайт (config.js, поле local = имя, под которым их добавляли с ноутбука), убираем из списка «с ноутбука», чтобы не было дублей
(async () => {
  const dedupe = async (key, emb) => { const names = new Set(emb.map(t => t.local).filter(Boolean)); if (!names.size) return 0; let n = 0; for (const t of D.media.localList(key)) if (names.has(t.name)) { await D.media.removeLocal(t.src, key); n++; } return n; };
  let n = await dedupe('dostyq-bgm-local', C.bgm || []);
  for (let k = 0; k < (C.program || []).length; k++) n += await dedupe('dostyq-pads-' + k, C.program[k].pads || []);
  if (n) { drawBgm(); drawAct(); }
})();
}
