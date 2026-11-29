import { SECTIONS, INFO, TITLE, FOLLOW_UP, ROLE_TAG, Q } from './schema.js?v=25';
import { saveInterview, DEMO } from './data.js?v=25';

const app = document.getElementById('app');
const progress = document.getElementById('progress');
const bar = document.getElementById('bar');
const stepLabel = document.getElementById('stepLabel');
const TOTAL = SECTIONS.length;
const MAP = 'img/routes-map.jpg?v=25';

let info = {}, ans = {}, other = {}, notes = {};
let openNotes = new Set();
let step = 0; // 0 intro · 1..TOTAL sections · 'done'

if (DEMO) document.getElementById('demoBanner').hidden = false;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function toast(msg, err = false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast show' + (err ? ' err' : '');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.className = 'toast' + (err ? ' err' : '')), 3200);
}

/* ---------------- rendering ---------------- */
function render() {
  if (typeof step === 'number' && step >= 1) {
    progress.hidden = false;
    bar.style.width = ((step - 1) / TOTAL * 100) + '%';
    stepLabel.textContent = `الجزء ${step} من ${TOTAL}`;
  } else progress.hidden = true;

  if (step === 0) app.innerHTML = introHTML();
  else if (step === 'done') app.innerHTML = doneHTML();
  else app.innerHTML = sectionHTML(SECTIONS[step - 1]);

  const top = step === 0 ? 0 : document.querySelector('.hero2').offsetHeight - 10;
  window.scrollTo({ top, behavior: 'smooth' });
}

function introHTML() {
  return `
  <div class="card intro simple" style="margin-top:16px">
    <p class="lead">تهدف هذه المقابلة إلى التعرّف على دور <b>التظليل</b> و<b>الحرارة</b> في مسارات المشي بحديقة الأمير ماجد، وأثرهما على استخدام الزوار لها.</p>
    <div class="mini">
      <span>عدد الأسئلة: 31 سؤالاً</span>
      <span>جميع الأسئلة إلزامية</span>
    </div>
    <div class="nav"><button class="btn btn-primary" data-act="start">ابدأ المقابلة</button></div>
  </div>`;
}

function doneHTML() {
  return `
  <div class="card done" style="margin-top:16px">
    <div class="ico"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></div>
    <h2>شكراً لوقتك</h2>
    <p class="en" style="display:block">Thank you for your time.</p>
    <p style="color:var(--muted);margin-top:10px">تم حفظ المقابلة بنجاح.</p>
    <div class="actions"><button class="btn btn-ghost" data-act="restart">مقابلة جديدة</button></div>
  </div>`;
}

function sectionHTML(sec) {
  const isLast = step === TOTAL;
  const tag = ROLE_TAG[sec.role];
  return `
  <div class="section-head">
    <span class="role-tag role-${sec.role}">${esc(tag.ar)}</span>
    <h2>${esc(sec.ar)}</h2><span class="en">${esc(sec.en)}</span>
  </div>
  ${sec.groups.map(g => `
    <h3 class="group-title">${esc(g.ar)} <span class="en">${esc(g.en)}</span></h3>
    ${sec.id === 'A' && g === sec.groups[0] ? infoCardHTML() : ''}
    ${g.map ? mapHTML() : ''}
    ${g.questions.map(questionHTML).join('')}
  `).join('')}
  <div class="nav">
    ${step > 1 ? `<button class="btn btn-ghost" data-act="prev">السابق</button>` : ''}
    <button class="btn ${isLast ? 'btn-sun' : 'btn-primary'}" data-act="${isLast ? 'submit' : 'next'}" style="flex:1">
      ${isLast ? 'حفظ المقابلة' : 'التالي'}
    </button>
  </div>`;
}

function infoCardHTML() {
  return `
  <div class="card info-card">
    <div class="info-grid">
      ${INFO.map(f => `
        <label class="field">
          <span>${esc(f.ar)} <span class="en">${esc(f.en)}</span></span>
          <input type="${f.type}" data-info="${f.id}" value="${esc(info[f.id] || '')}" maxlength="200" autocomplete="off">
        </label>`).join('')}
    </div>
    <div class="err-msg"></div>
  </div>`;
}

function mapHTML() {
  return `
  <figure class="card map-card">
    <button type="button" class="map-open" data-act="map" title="تكبير الخريطة">
      <img src="${MAP}" alt="منطقة الدراسة ومسارات المشي R1–R4 في حديقة الأمير ماجد" loading="lazy" width="1448" height="1086">
    </button>
    <figcaption>منطقة الدراسة ومسارات المشي (R1–R4)، حديقة الأمير ماجد. <span class="en">Study area and walking routes (R1–R4), Prince Majid Park. Source: Author.</span>
      <span class="zoom">اضغط على الخريطة لتكبيرها</span></figcaption>
  </figure>`;
}

function optsHTML(q, sel, qid = q.id) {
  const multi = q.type === 'multi';
  return `<div class="opts" role="${multi ? 'group' : 'radiogroup'}">` + q.options.map(o => {
    const on = multi ? (sel || []).includes(o.v) : sel === o.v;
    return `<button type="button" class="opt ${multi ? 'multi' : ''} ${on ? 'on' : ''}" role="${multi ? 'checkbox' : 'radio'}" aria-checked="${on}" data-q="${qid}" data-v="${esc(o.v)}">
      <span class="mark"></span><span class="txt"><span>${esc(o.ar)}</span>${o.en !== o.ar ? `<span class="en">${esc(o.en)}</span>` : ''}</span></button>`;
  }).join('') + '</div>';
}

function otherHTML(q) {
  const v = ans[q.id];
  const chosen = v === 'other' || (Array.isArray(v) && v.includes('other'));
  if (!chosen) return '';
  return `<input class="other-in" data-other="${q.id}" value="${esc(other[q.id] || '')}" placeholder="أخرى: اكتب هنا… / Other: specify" maxlength="300">`;
}

function questionHTML(q) {
  let hint = '';
  if (q.type === 'multi') hint = '(اختر الكل)';
  let body = '';

  if (q.type === 'single' || q.type === 'multi') {
    body = optsHTML(q, ans[q.id]) + otherHTML(q);
  } else if (q.type === 'matrix') {
    const a = ans[q.id] || {};
    body = `<div class="matrix">` + q.rows.map(r => `
      <div class="m-row">
        <span class="m-label route-${r.v}">${r.v}</span>
        <div class="seg" role="radiogroup" aria-label="${r.v}">
          ${q.options.map(o => `<button type="button" class="seg-btn s-${o.v} ${a[r.v] === o.v ? 'on' : ''}" role="radio" aria-checked="${a[r.v] === o.v}" data-q="${q.id}" data-row="${r.v}" data-v="${o.v}">${esc(o.ar)}<small>${esc(o.en)}</small></button>`).join('')}
        </div>
      </div>`).join('') + `</div>`;
  } else if (q.type === 'text') {
    const v = ans[q.id] || '';
    body = q.short
      ? `<input class="text-in" data-text="${q.id}" value="${esc(v)}" placeholder="اكتب هنا… / Write here…" maxlength="500">`
      : `<textarea data-text="${q.id}" maxlength="2000" placeholder="اكتب هنا… / Write here…">${esc(v)}</textarea>`;
  }

  const subs = (q.subs || []).map(sq => `
    <div class="subq">
      <div class="subq-title">${esc(sq.ar)}${sq.type === 'multi' ? ' <span class="q-hint">(اختر الكل)</span>' : ''} <span class="en">${esc(sq.en)}</span></div>
      ${optsHTML(sq, ans[sq.id], sq.id)}
    </div>`).join('');

  const nOpen = openNotes.has(q.id) || notes[q.id];
  return `
  <div class="card" id="card-${q.id}">
    <div class="q-title">
      <span class="q-num">${q.n}</span>
      <div class="q-text">${esc(q.ar)}${hint ? `<span class="q-hint">${hint}</span>` : ''}<span class="en">${esc(q.en)}</span></div>
    </div>
    ${body}
    ${subs}
    <div class="notes">
      ${nOpen
        ? `<textarea class="note-in" data-note="${q.id}" maxlength="2000" placeholder="ملاحظات المقابِل… / Notes">${esc(notes[q.id] || '')}</textarea>`
        : `<button type="button" class="note-btn" data-act="note" data-id="${q.id}">+ ملاحظات <span class="en">Notes</span></button>`}
    </div>
    <div class="err-msg">الرجاء الإجابة على هذا السؤال</div>
  </div>`;
}

function rerenderQuestion(qid) {
  const card = document.getElementById('card-' + qid);
  if (card) card.outerHTML = questionHTML(Q[qid]);
}

/* ---------------- answering ---------------- */
function choose(btn) {
  const qid = btn.dataset.q;
  const q = Q[qid];
  const v = btn.dataset.v;

  if (q.type === 'matrix') {
    const row = btn.dataset.row;
    const cur = { ...(ans[qid] || {}) };
    if (cur[row] === v) delete cur[row]; else cur[row] = v;
    ans[qid] = cur;
  } else if (q.type === 'single') {
    ans[qid] = ans[qid] === v ? undefined : v;
  } else if (q.type === 'multi') {
    let arr = [...(ans[qid] || [])];
    const excl = q.exclusive || [];
    if (arr.includes(v)) arr = arr.filter(x => x !== v);
    else if (excl.includes(v)) arr = [v];
    else { arr = arr.filter(x => !excl.includes(x)); arr.push(v); }
    ans[qid] = arr;
  }
  const parent = Object.values(Q).find(x => (x.subs || []).some(s => s.id === qid));
  rerenderQuestion(parent ? parent.id : qid);
  document.getElementById('card-' + (parent ? parent.id : qid))?.classList.remove('missing');

  const sel = q.type === 'matrix' ? `[data-q="${qid}"][data-row="${btn.dataset.row}"][data-v="${v}"]` : `[data-q="${qid}"][data-v="${v}"]`;
  document.querySelector(sel)?.focus({ preventScroll: true });
  if (v === 'other' && (ans[qid] === 'other' || (ans[qid] || []).includes?.('other'))) {
    document.querySelector(`[data-other="${qid}"]`)?.focus({ preventScroll: true });
  }
}

// كل الأسئلة مطلوبة (الملاحظات اختيارية)
const filled = v => Array.isArray(v) ? v.length > 0 : (typeof v === 'string' ? v.trim() !== '' : v !== undefined && v !== null);
const hasOther = v => v === 'other' || (Array.isArray(v) && v.includes('other'));

function problem(q) {
  const v = ans[q.id];
  if (q.type === 'matrix') {
    const miss = q.rows.filter(r => !(v && v[r.v])).map(r => r.v);
    return miss.length ? `اختر التظليل لكل مسار: ${miss.join('، ')}` : '';
  }
  if (!filled(v)) return 'يرجى الإجابة على هذا السؤال';
  if (hasOther(v) && !filled(other[q.id])) return 'يرجى توضيح خيار «أخرى»';
  for (const sq of q.subs || []) if (!filled(ans[sq.id])) return `يرجى الإجابة على: ${sq.ar}`;
  return '';
}

function validate(sec) {
  let first = null, count = 0;
  document.querySelectorAll('.card.missing').forEach(c => c.classList.remove('missing'));
  if (sec.id === 'A') {
    const card = document.querySelector('.info-card');
    const miss = INFO.filter(f => !filled(info[f.id]));
    if (miss.length) {
      card.classList.add('missing');
      card.querySelector('.err-msg').textContent = `يرجى كتابة: ${miss.map(f => f.ar).join(' و')}`;
      first = card; count++;
    }
  }
  for (const q of sec.groups.flatMap(g => g.questions)) {
    const msg = problem(q);
    if (!msg) continue;
    const card = document.getElementById('card-' + q.id);
    card.classList.add('missing');
    card.querySelector('.err-msg').textContent = msg;
    first = first || card; count++;
  }
  if (first) {
    first.scrollIntoView({ behavior: 'smooth', block: 'center' });
    toast(count === 1 ? 'يوجد سؤال لم تتم الإجابة عليه' : `يوجد ${count} أسئلة لم تتم الإجابة عليها`, true);
    return false;
  }
  return true;
}

function clean(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    if (typeof v === 'string') { const t = v.trim(); if (t) out[k] = t.slice(0, 2000); }
    else if (Array.isArray(v)) { if (v.length) out[k] = v; }
    else if (typeof v === 'object') { if (Object.keys(v).length) out[k] = v; }
    else out[k] = v;
  }
  return out;
}

async function submit(btn) {
  if (!validate(SECTIONS[step - 1])) return;
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> جارٍ الحفظ…';
  // احذف "أخرى" النصية إذا ما عاد الخيار محدداً
  for (const k of Object.keys(other)) {
    const v = ans[k];
    if (!(v === 'other' || (Array.isArray(v) && v.includes('other')))) delete other[k];
  }
  const payload = { v: 1, info: clean(info), ans: clean(ans), other: clean(other), notes: clean(notes) };
  try {
    await saveInterview(payload);
    step = 'done';
    render();
  } catch (e) {
    console.error(e);
    btn.disabled = false;
    btn.textContent = 'حفظ المقابلة';
    toast('تعذّر الحفظ، تأكد من الاتصال وحاول مرة أخرى', true);
  }
}

/* ---------------- events ---------------- */
app.addEventListener('click', e => {
  const opt = e.target.closest('[data-q]');
  if (opt) return choose(opt);
  const act = e.target.closest('[data-act]');
  if (!act) return;
  switch (act.dataset.act) {
    case 'start': step = 1; render(); break;
    case 'next': if (validate(SECTIONS[step - 1])) { step++; render(); } break;
    case 'prev': step--; render(); break;
    case 'submit': submit(act); break;
    case 'restart': info = {}; ans = {}; other = {}; notes = {}; openNotes = new Set(); step = 0; render(); break;
    case 'map': openMap(); break;
    case 'note': {
      const id = act.dataset.id; openNotes.add(id); rerenderQuestion(id);
      document.querySelector(`[data-note="${id}"]`)?.focus();
      break;
    }
  }
});

app.addEventListener('input', e => {
  const d = e.target.dataset || {};
  e.target.closest('.card')?.classList.remove('missing');
  if (d.info) info[d.info] = e.target.value;
  else if (d.text) ans[d.text] = e.target.value;
  else if (d.other) other[d.other] = e.target.value;
  else if (d.note) notes[d.note] = e.target.value;
});

/* ---------------- map viewer (same page) ---------------- */
let mapEl = null;
function openMap() {
  if (!mapEl) {
    mapEl = document.createElement('div');
    mapEl.className = 'mapview';
    mapEl.setAttribute('role', 'dialog');
    mapEl.setAttribute('aria-modal', 'true');
    mapEl.setAttribute('aria-label', 'خريطة مسارات المشي');
    mapEl.innerHTML = `
      <div class="mv-bar">
        <button type="button" class="mv-back" data-mv="close">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>
          عودة
        </button>
        <span class="mv-title">منطقة الدراسة ومسارات المشي (R1–R4)</span>
        <button type="button" class="mv-zoom" data-mv="zoom" aria-label="تكبير">＋</button>
      </div>
      <div class="mv-stage"><img src="${MAP}" alt="منطقة الدراسة ومسارات المشي R1–R4 في حديقة الأمير ماجد"></div>`;
    document.body.appendChild(mapEl);
    mapEl.addEventListener('click', e => {
      const a = e.target.closest('[data-mv]')?.dataset.mv;
      if (a === 'close') history.back();
      else if (a === 'zoom' || e.target.tagName === 'IMG') toggleZoom(e);
    });
  }
  mapEl.classList.remove('zoomed');
  mapEl.querySelector('.mv-zoom').textContent = '＋';
  mapEl.classList.add('open');
  document.body.style.overflow = 'hidden';
  history.pushState({ map: true }, '');
  mapEl.querySelector('.mv-back').focus();
}
function toggleZoom(e) {
  const stage = mapEl.querySelector('.mv-stage');
  const img = stage.querySelector('img');
  const z = !mapEl.classList.contains('zoomed');
  // keep the tapped point under the finger when zooming in
  let rx = 0.5, ry = 0.5;
  if (e && e.target === img) { const r = img.getBoundingClientRect(); rx = (e.clientX - r.left) / r.width; ry = (e.clientY - r.top) / r.height; }
  mapEl.classList.toggle('zoomed', z);
  mapEl.querySelector('.mv-zoom').textContent = z ? '－' : '＋';
  if (z) requestAnimationFrame(() => {
    stage.scrollLeft = rx * img.offsetWidth - stage.clientWidth / 2;
    stage.scrollTop = ry * img.offsetHeight - stage.clientHeight / 2;
  });
}
function closeMap() {
  if (!mapEl?.classList.contains('open')) return;
  mapEl.classList.remove('open');
  document.body.style.overflow = '';
}
window.addEventListener('popstate', closeMap);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && mapEl?.classList.contains('open')) history.back(); });

window.addEventListener('beforeunload', e => {
  if (typeof step === 'number' && step >= 1) { e.preventDefault(); e.returnValue = ''; }
});

render();
