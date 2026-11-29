import { SECTIONS, ALL_Q, Q, INFO, TITLE, optLabel } from './schema.js?v=20';
import { subscribeInterviews, DEMO, onAdminChange, adminSignIn, adminSignOut, deleteInterviews } from './data.js?v=20';

const dash = document.getElementById('dash');
const filtersEl = document.getElementById('filters');
const surveyUrl = new URL('./', location.href).href;
const SHADE_COL = { full: '#2f8a7e', partial: '#c9973f', none: '#c8553d' };
const ROLE_LBL = { manager: 'مدير المشروع', engineer: 'مهندس المشروع', other: 'أخرى' };

let all = [];
let admin = null;
let unsub = null;
let roleFilter = '';
const selected = new Set();
let printing = false;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
const who = r => r.info?.name || 'بدون اسم';
const fmtDate = ms => new Date(ms).toLocaleString('ar-SA-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

function toast(msg, err = false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast show' + (err ? ' err' : '');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.className = 'toast'), 2800);
}
if (DEMO) {
  document.getElementById('demoBanner').hidden = false;
  document.getElementById('modeBadge').textContent = 'وضع تجريبي';
}

/* ---------------- access gate ---------------- */
function gateHTML(msg) {
  return `
  <div class="card gate">
    <div class="lock"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></div>
    <h2>صفحة خاصة</h2>
    <p>${msg || 'النتائج متاحة لصاحب البحث فقط. سجّل الدخول بحساب Google المسموح له.'}</p>
    <button class="btn btn-primary" data-act="login" style="width:100%">دخول بحساب Google</button>
  </div>`;
}
function setLocked(locked) {
  document.querySelectorAll('#csvBtn, #printBtn, .filters').forEach(el => (el.hidden = locked));
  filtersEl.style.display = locked ? 'none' : '';
}

/* ---------------- filters ---------------- */
function renderFilters() {
  filtersEl.innerHTML = `
    <label>الدور
      <select data-f="role">
        <option value="">الكل</option>
        ${Object.entries(ROLE_LBL).map(([v, l]) => `<option value="${v}" ${roleFilter === v ? 'selected' : ''}>${l}</option>`).join('')}
      </select>
    </label>
    <button class="reset" id="resetF">مسح الفلتر</button>`;
}
filtersEl.addEventListener('change', e => { if (e.target.dataset.f === 'role') { roleFilter = e.target.value; render(); } });
filtersEl.addEventListener('click', e => { if (e.target.id === 'resetF') { roleFilter = ''; renderFilters(); render(); } });
const filtered = () => all.filter(r => !roleFilter || r.ans?.q1 === roleFilter);

/* ---------------- panels ---------------- */
function bars(rows, q, getVal) {
  const multi = q.type === 'multi';
  const answered = rows.filter(r => { const v = getVal(r); return multi ? Array.isArray(v) && v.length : v !== undefined && v !== ''; });
  const n = answered.length;
  const counts = q.options.map(o => answered.filter(r => { const v = getVal(r); return multi ? v.includes(o.v) : v === o.v; }).length);
  const max = Math.max(1, ...counts);
  const top = Math.max(...counts);
  return { n, html: n ? q.options.map((o, i) => `
    <div class="row ${counts[i] === top && top > 0 ? 'top' : ''}">
      <span class="lbl">${esc(o.ar)}</span>
      <span class="bar"><i style="width:${(counts[i] / max) * 100}%"></i></span>
      <span class="num"><b>${counts[i]}</b> · ${pct(counts[i], n)}%</span>
    </div>`).join('') : '<div class="empty">لا توجد إجابات</div>' };
}

function othersHTML(rows, q) {
  const oth = rows.filter(r => r.other?.[q.id]).map(r => `<div class="oth">${esc(r.other[q.id])}<span class="who">— ${esc(who(r))}</span></div>`);
  const nts = rows.filter(r => r.notes?.[q.id]).map(r => `<div class="oth note">📝 ${esc(r.notes[q.id])}<span class="who">— ${esc(who(r))}</span></div>`);
  return (oth.length ? `<div class="others"><span class="t">إجابات «أخرى»</span>${oth.join('')}</div>` : '')
       + (nts.length ? `<div class="others"><span class="t">ملاحظات المقابِل</span>${nts.join('')}</div>` : '');
}

function questionPanel(rows, q) {
  let body = '', n = 0, wide = false;
  if (q.type === 'single' || q.type === 'multi') {
    const b = bars(rows, q, r => r.ans?.[q.id]); body = b.html; n = b.n;
    for (const sq of q.subs || []) {
      const sb = bars(rows, sq, r => r.ans?.[sq.id]);
      body += `<div class="subhead">${esc(sq.ar)} <span class="en">${esc(sq.en)}</span> · ${sb.n} إجابة</div>${sb.html}`;
    }
  } else if (q.type === 'matrix') {
    wide = true;
    const answered = rows.filter(r => r.ans?.[q.id] && Object.keys(r.ans[q.id]).length);
    n = answered.length;
    body = `<div class="rlegend">${q.options.map(o => `<span><i style="background:${SHADE_COL[o.v]}"></i>${esc(o.ar)}</span>`).join('')}</div>` +
      q.rows.map(rw => {
        const c = q.options.map(o => answered.filter(r => r.ans[q.id][rw.v] === o.v).length);
        const tot = c.reduce((a, b) => a + b, 0) || 1;
        return `<div class="mrow"><span class="mlab route-${rw.v}">${rw.v}</span>
          <div class="mstack">${c.map((x, i) => x ? `<span style="width:${(x / tot) * 100}%;background:${SHADE_COL[q.options[i].v]}" title="${esc(q.options[i].ar)}: ${x}">${x}</span>` : '').join('')}</div></div>`;
      }).join('');
  } else if (q.type === 'text') {
    wide = true;
    const list = rows.filter(r => r.ans?.[q.id]);
    n = list.length;
    body = list.length ? `<div class="comments">${list.map(r => `<div class="cmt">${esc(r.ans[q.id])}<div class="m">${esc(who(r))}${r.info?.position ? ' · ' + esc(r.info.position) : ''}</div></div>`).join('')}</div>` : '<div class="empty">لا توجد إجابات</div>';
  }
  return `
  <div class="panel ${wide ? 'span-all' : ''}">
    <h3><span class="qn">س${q.n}</span>${esc(q.ar)}</h3>
    <div class="meta">أجاب ${n} من ${rows.length}${q.type === 'multi' ? ' · أكثر من اختيار' : ''} · <bdi>${esc(q.en)}</bdi></div>
    ${body}
    ${othersHTML(rows, q)}
  </div>`;
}

function listPanel(rows) {
  const can = !!admin?.admin && !printing;
  for (const id of [...selected]) if (!rows.some(r => r.id === id)) selected.delete(id);
  const deletable = id => !DEMO || String(id).startsWith('local-');
  return `
  <div class="panel span-all">
    <h3>كل المقابلات</h3>
    <div class="meta">${rows.length} مقابلة · الأحدث أولاً · اضغط «عرض» لقراءة المقابلة كاملة</div>
    ${can ? `<div class="rec-bar"><span>${selected.size ? `تم تحديد <b>${selected.size}</b>` : 'حدّد المقابلات اللي تبي تحذفها'}</span>
      <button class="btn-del" data-act="del-selected" ${selected.size ? '' : 'disabled'}>حذف المحدد</button></div>` : ''}
    <div class="rec-wrap"><table class="rec">
      <thead><tr>
        ${can ? '<th class="ck"></th>' : ''}
        <th>المشارك</th><th>المنصب</th><th>الدور</th><th>التاريخ / الوقت</th><th>المكان</th><th>المدة</th><th></th>
      </tr></thead>
      <tbody>${rows.map(r => {
        const role = r.ans?.q1;
        const roleTxt = role === 'other' && r.other?.q1 ? r.other.q1 : ROLE_LBL[role] || '—';
        const dt = r.info?.datetime ? new Date(r.info.datetime) : null;
        return `<tr class="${selected.has(r.id) ? 'sel' : ''}">
          ${can ? `<td class="ck">${deletable(r.id) ? `<input type="checkbox" data-sel="${esc(r.id)}" ${selected.has(r.id) ? 'checked' : ''} aria-label="تحديد">` : ''}</td>` : ''}
          <td><b>${esc(who(r))}</b></td>
          <td>${esc(r.info?.position || '—')}</td>
          <td><span class="role-chip rc-${esc(role || 'other')}">${esc(roleTxt)}</span></td>
          <td class="nowrap">${dt && !isNaN(dt) ? fmtDate(dt.getTime()) : `<span class="muted">${fmtDate(r.createdAt)}</span>`}</td>
          <td>${esc(r.info?.place || '—')}</td>
          <td class="nowrap">${esc(r.info?.duration || '—')}</td>
          <td class="nowrap"><button class="btn-view" data-view="${esc(r.id)}">عرض</button>
            ${can && deletable(r.id) ? `<button class="btn-x" data-del="${esc(r.id)}" title="حذف" aria-label="حذف" style="display:inline-grid;vertical-align:middle">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/></svg></button>` : ''}</td>
        </tr>`;
      }).join('') || `<tr><td colspan="8" class="empty">لا توجد مقابلات</td></tr>`}</tbody>
    </table></div>
  </div>`;
}

/* ---------------- main render ---------------- */
function render() {
  if (!admin?.admin) return;
  const rows = filtered();
  if (!all.length) {
    dash.innerHTML = `<div class="state"><h3 style="color:var(--ink)">لا توجد مقابلات بعد</h3>شارك رابط المقابلة وستظهر الإجابات هنا مباشرة.</div>`;
    return;
  }
  const cnt = v => all.filter(r => r.ans?.q1 === v).length;
  const last = all[0];
  dash.innerHTML = `
    ${roleFilter ? `<div class="fnote">الفلتر مفعّل: ${rows.length} من ${all.length} مقابلة</div>` : ''}
    <div class="kpis">
      <div class="kpi"><div class="k">عدد المقابلات</div><div class="v">${all.length}</div><div class="s">آخر مقابلة: ${esc(who(last))}</div></div>
      <div class="kpi"><div class="k">مدراء المشروع</div><div class="v" style="color:#9a4b12">${cnt('manager')}</div><div class="s">يجيبون الجزء ب</div></div>
      <div class="kpi"><div class="k">مهندسو المشروع</div><div class="v" style="color:#24548f">${cnt('engineer')}</div><div class="s">يجيبون الجزء ج</div></div>
      <div class="kpi"><div class="k">أدوار أخرى</div><div class="v">${cnt('other')}</div><div class="s">${fmtDate(last.createdAt)}</div></div>
    </div>
    <h2 class="sec-title">سجل المقابلات <span class="en">All interviews</span></h2>
    <div class="grid">${listPanel(rows)}</div>
    ${SECTIONS.map(sec => `
      <h2 class="sec-title">${esc(sec.ar)} <span class="en">${esc(sec.en)}</span></h2>
      ${sec.groups.map(g => `
        <h3 class="group-title">${esc(g.ar)} <span class="en">${esc(g.en)}</span></h3>
        <div class="grid">${g.questions.map(q => questionPanel(rows, q)).join('')}</div>`).join('')}
    `).join('')}
  `;
}

/* ---------------- single interview view ---------------- */
function answerText(r, q) {
  const v = r.ans?.[q.id];
  const oth = r.other?.[q.id];
  let txt = '';
  if (q.type === 'single') txt = v ? optLabel(q.id, v) + (v === 'other' && oth ? `: ${oth}` : '') : '';
  else if (q.type === 'multi') txt = Array.isArray(v) && v.length ? v.map(x => optLabel(q.id, x) + (x === 'other' && oth ? `: ${oth}` : '')).join('، ') : '';
  else if (q.type === 'matrix') txt = v ? q.rows.map(rw => `${rw.v}: ${v[rw.v] ? optLabel(q.id, v[rw.v]) : '—'}`).join(' · ') : '';
  else if (q.type === 'text') txt = v || '';
  return txt;
}
function viewHTML(r) {
  return `
  <div class="v-head">
    <span class="badge">${esc(TITLE.ar)}</span>
    <h2>${esc(who(r))}</h2>
    <div class="v-info">${INFO.map(f => {
      let v = r.info?.[f.id] || '—';
      if (f.id === 'datetime' && r.info?.datetime) { const d = new Date(r.info.datetime); if (!isNaN(d)) v = fmtDate(d.getTime()); }
      return `<div><b>${esc(f.ar)}</b>${esc(v)}</div>`;
    }).join('')}<div><b>وقت الحفظ</b>${fmtDate(r.createdAt)}</div></div>
  </div>
  ${SECTIONS.map(sec => `
    <h3 class="v-sec">${esc(sec.ar)}</h3>
    ${sec.groups.flatMap(g => g.questions).map(q => {
      const t = answerText(r, q);
      const subs = (q.subs || []).map(sq => {
        const sv = r.ans?.[sq.id];
        const st = Array.isArray(sv) ? sv.map(x => optLabel(sq.id, x)).join('، ') : sv ? optLabel(sq.id, sv) : '';
        return st ? `<div class="a">${esc(sq.ar)}: ${esc(st)}</div>` : '';
      }).join('');
      return `<div class="v-q"><span class="n">${q.n}</span><div>
        <div class="qt">${esc(q.ar)}</div>
        <div class="a ${t ? '' : 'empty'}">${t ? esc(t) : 'لم يُجب'}</div>${subs}
        ${r.notes?.[q.id] ? `<div class="nt">📝 ${esc(r.notes[q.id])}</div>` : ''}
      </div></div>`;
    }).join('')}`).join('')}`;
}
const viewModal = document.getElementById('viewModal');
function openView(id) {
  const r = all.find(x => x.id === id);
  if (!r) return;
  document.getElementById('viewBody').innerHTML = viewHTML(r);
  viewModal.classList.add('open');
  viewModal.querySelector('.modal-box').scrollTop = 0;
}
document.getElementById('viewClose').onclick = () => viewModal.classList.remove('open');
viewModal.addEventListener('click', e => { if (e.target === viewModal) viewModal.classList.remove('open'); });
document.getElementById('viewPrint').onclick = () => {
  document.body.classList.add('print-one');
  const done = () => { document.body.classList.remove('print-one'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => window.print(), 100);
};

/* ---------------- delete ---------------- */
async function doDelete(ids) {
  if (!ids.length) return;
  if (!confirm(ids.length === 1 ? 'حذف هذه المقابلة نهائياً؟\nلا يمكن التراجع بعد الحذف.' : `حذف ${ids.length} مقابلات نهائياً؟\nلا يمكن التراجع بعد الحذف.`)) return;
  try {
    await deleteInterviews(ids);
    ids.forEach(id => selected.delete(id));
    toast(ids.length === 1 ? 'تم حذف المقابلة' : `تم حذف ${ids.length} مقابلات`);
  } catch (e) {
    console.error(e);
    toast(e?.code === 'permission-denied' ? 'ما عندك صلاحية الحذف: تأكد من قواعد Firestore' : 'تعذّر الحذف، حاول مرة ثانية', true);
  }
}

dash.addEventListener('click', e => {
  const v = e.target.closest('[data-view]'); if (v) return openView(v.dataset.view);
  const d = e.target.closest('[data-del]'); if (d) return doDelete([d.dataset.del]);
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'del-selected') doDelete([...selected]);
  if (act === 'login') login();
});
dash.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.sel) { t.checked ? selected.add(t.dataset.sel) : selected.delete(t.dataset.sel); render(); }
});

/* ---------------- CSV export ---------------- */
function exportCSV() {
  const rows = filtered();
  const H = ['id', 'saved_at', ...INFO.map(f => f.id)];
  const G = [r => r.id, r => new Date(r.createdAt).toISOString(), ...INFO.map(f => r => r.info?.[f.id] || '')];
  const add = (h, g) => { H.push(h); G.push(g); };
  for (const q of ALL_Q) {
    const one = (qq) => {
      if (qq.type === 'single') add(qq.id, r => (r.ans?.[qq.id] ? optLabel(qq.id, r.ans[qq.id]) : ''));
      else if (qq.type === 'multi') qq.options.forEach(o => add(`${qq.id}_${o.v}`, r => (Array.isArray(r.ans?.[qq.id]) ? (r.ans[qq.id].includes(o.v) ? 1 : 0) : '')));
      else if (qq.type === 'matrix') qq.rows.forEach(rw => add(`${qq.id}_${rw.v}`, r => (r.ans?.[qq.id]?.[rw.v] ? optLabel(qq.id, r.ans[qq.id][rw.v]) : '')));
      else if (qq.type === 'text') add(qq.id, r => r.ans?.[qq.id] || '');
    };
    one(q);
    (q.subs || []).forEach(one);
    if ((q.options || []).some(o => o.other)) add(`${q.id}_other_text`, r => r.other?.[q.id] || '');
    add(`${q.id}_notes`, r => r.notes?.[q.id] || '');
  }
  const cell = v => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = [H.join(','), ...rows.map(r => G.map(g => cell(g(r))).join(','))].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `prince-majid-interviews-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(`تم تصدير ${rows.length} مقابلة`);
}
document.getElementById('csvBtn').onclick = exportCSV;

/* ---------------- print dashboard ---------------- */
document.getElementById('printBtn').onclick = () => {
  printing = true; render();
  let ph = document.getElementById('printHead');
  if (!ph) { ph = document.createElement('div'); ph.id = 'printHead'; ph.className = 'print-head'; document.querySelector('.hero2-text').appendChild(ph); }
  ph.textContent = `تاريخ الطباعة: ${new Date().toLocaleString('ar-SA-u-nu-latn', { dateStyle: 'long', timeStyle: 'short' })} · ${filtered().length} مقابلة` + (roleFilter ? ` · الدور: ${ROLE_LBL[roleFilter]}` : '');
  const done = () => { printing = false; render(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => window.print(), 300);
};

/* ---------------- link + QR card ---------------- */
document.getElementById('copyLink').onclick = async () => {
  try { await navigator.clipboard.writeText(surveyUrl); toast('تم نسخ رابط المقابلة'); }
  catch { prompt('انسخ الرابط:', surveyUrl); }
};
const qrModal = document.getElementById('qrModal');
let posterCanvas = null;
const loadImage = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function wrapLines(ctx, text, maxW) {
  const words = text.split(' '); const lines = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  return lines;
}
async function buildPoster() {
  const F = '"IBM Plex Sans Arabic", system-ui, sans-serif';
  try { await Promise.all(['400', '600', '700'].map(w => document.fonts.load(`${w} 40px "IBM Plex Sans Arabic"`))); } catch {}
  const photo = await loadImage(new URL('img/routes-map.jpg?v=20', location.href).href).catch(() => null);
  const W = 2000, H = 1250;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d9e4d6'; ctx.fillRect(0, 0, W, H);
  if (photo) { const s = Math.max(W / photo.width, H / photo.height); const pw = photo.width * s, ph = photo.height * s; ctx.drawImage(photo, (W - pw) / 2, (H - ph) * 0.4, pw, ph); }
  let g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(246,240,230,0.15)'); g.addColorStop(1, 'rgba(246,240,230,0.5)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  const px = 960, py = 110, pw = W - px - 90, ph = H - 220;
  ctx.save(); ctx.shadowColor = 'rgba(10,63,69,0.2)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 18;
  rr(ctx, px, py, pw, ph, 44); ctx.fillStyle = 'rgba(255,255,255,0.93)'; ctx.fill(); ctx.restore();
  const R = px + pw - 70, maxW = pw - 140;
  ctx.direction = 'rtl'; ctx.textAlign = 'right';
  let y = py + 110;
  ctx.font = `600 34px ${F}`;
  const badge = 'مقابلة بحثية';
  const bw = ctx.measureText(badge).width + 56;
  rr(ctx, R - bw, y - 46, bw, 66, 33); ctx.fillStyle = '#e3f1f1'; ctx.fill();
  ctx.fillStyle = '#0c5a62'; ctx.fillText(badge, R - 28, y);
  y += 120;
  ctx.font = `700 80px ${F}`; ctx.fillStyle = '#0a3f45';
  for (const ln of wrapLines(ctx, 'دليل مقابلة حديقة الأمير ماجد', maxW)) { ctx.fillText(ln, R, y); y += 100; }
  y -= 26;
  ctx.direction = 'ltr'; ctx.font = `500 34px ${F}`; ctx.fillStyle = '#4a6264';
  ctx.fillText('Interview Guide – Prince Majid Park', R, y); ctx.direction = 'rtl';
  y += 50;
  ctx.fillStyle = '#e2773a'; rr(ctx, R - 120, y, 120, 8, 4); ctx.fill();
  y += 84;
  ctx.font = `400 40px ${F}`; ctx.fillStyle = '#172a2c';
  for (const ln of wrapLines(ctx, 'مقابلة مع مدير المشروع ومهندس المشروع عن التظليل والحرارة واستخدام مسارات المشي في الحديقة.', maxW)) { ctx.fillText(ln, R, y); y += 64; }
  y += 40;
  ctx.font = `600 34px ${F}`;
  let cx = R;
  for (const ch of ['31 سؤالاً', 'مدير المشروع', 'مهندس المشروع']) {
    const w = ctx.measureText(ch).width + 56;
    if (R - (cx - w) > maxW) { cx = R; y += 90; }
    rr(ctx, cx - w, y - 50, w, 72, 36); ctx.fillStyle = '#e3f1f1'; ctx.fill();
    ctx.fillStyle = '#0c5a62'; ctx.fillText(ch, cx - 28, y); cx -= w + 16;
  }
  ctx.font = `500 32px ${F}`; ctx.fillStyle = '#5d6f71';
  ctx.fillText('حديقة الأمير ماجد · جدة', R, py + ph - 60);

  const qx = 90, qy = py, qw = 790, qh = ph;
  ctx.save(); ctx.shadowColor = 'rgba(10,63,69,0.22)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 18;
  rr(ctx, qx, qy, qw, qh, 44); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
  ctx.save(); rr(ctx, qx, qy, qw, qh, 44); ctx.clip();
  g = ctx.createLinearGradient(qx, 0, qx + qw, 0); g.addColorStop(0, '#0a4a51'); g.addColorStop(1, '#13808a');
  ctx.fillStyle = g; ctx.fillRect(qx, qy, qw, 140); ctx.restore();
  ctx.textAlign = 'center'; ctx.font = `700 50px ${F}`; ctx.fillStyle = '#fff';
  ctx.fillText('امسح الرمز لبدء المقابلة', qx + qw / 2, qy + 90);
  const qs = 580, qrx = qx + (qw - qs) / 2, qry = qy + 200;
  const holder = document.createElement('div');
  new window.QRCode(holder, { text: surveyUrl, width: qs, height: qs, colorDark: '#0a3f45', colorLight: '#ffffff', correctLevel: window.QRCode.CorrectLevel.Q });
  rr(ctx, qrx - 26, qry - 26, qs + 52, qs + 52, 28); ctx.strokeStyle = '#d7e9e9'; ctx.lineWidth = 4; ctx.stroke();
  ctx.imageSmoothingEnabled = false; ctx.drawImage(holder.querySelector('canvas'), qrx, qry, qs, qs); ctx.imageSmoothingEnabled = true;
  ctx.direction = 'ltr'; ctx.font = `500 34px ${F}`; ctx.fillStyle = '#4a6264';
  ctx.fillText('Scan to start the interview', qx + qw / 2, qry + qs + 104);
  ctx.font = `400 26px ${F}`; ctx.fillStyle = '#7b8c8e';
  ctx.fillText(surveyUrl.replace(/^https?:\/\//, '').replace(/\/$/, ''), qx + qw / 2, qry + qs + 158);
  return c;
}
document.getElementById('qrBtn').onclick = async () => {
  const box = document.getElementById('qrBox');
  qrModal.classList.add('open');
  if (!window.QRCode) { box.innerHTML = '<p>تعذّر تحميل مولّد QR، تأكد من الاتصال</p>'; return; }
  box.innerHTML = '<p class="qr-loading">جارٍ تجهيز البطاقة…</p>';
  try {
    posterCanvas = await buildPoster();
    const img = new Image(); img.alt = 'بطاقة QR لمقابلة حديقة الأمير ماجد'; img.src = posterCanvas.toDataURL('image/png');
    box.innerHTML = ''; box.appendChild(img);
  } catch (e) { console.error(e); box.innerHTML = '<p>تعذّر تجهيز البطاقة</p>'; }
};
document.getElementById('qrClose').onclick = () => qrModal.classList.remove('open');
qrModal.addEventListener('click', e => { if (e.target === qrModal) qrModal.classList.remove('open'); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { qrModal.classList.remove('open'); viewModal.classList.remove('open'); } });
document.getElementById('qrDl').onclick = () => {
  if (!posterCanvas) return;
  const a = document.createElement('a'); a.href = posterCanvas.toDataURL('image/png'); a.download = 'prince-majid-interview-qr.png'; a.click();
};
document.getElementById('qrCopy').onclick = async () => {
  try { await navigator.clipboard.writeText(surveyUrl); toast('تم نسخ رابط المقابلة'); }
  catch { prompt('انسخ الرابط:', surveyUrl); }
};

/* ---------------- admin login + start ---------------- */
const adminBtn = document.getElementById('adminBtn');
async function login() {
  try { await adminSignIn(); }
  catch (e) {
    console.error(e);
    const m = {
      'auth/unauthorized-domain': 'أضف نطاق الموقع في Firebase ← Authentication ← Settings ← Authorized domains',
      'auth/operation-not-allowed': 'فعّل دخول Google في Firebase ← Authentication ← Sign-in method',
      'auth/configuration-not-found': 'فعّل Authentication ودخول Google في Firebase أولاً',
      'auth/popup-closed-by-user': 'تم إغلاق نافذة الدخول',
      'auth/cancelled-popup-request': 'تم إغلاق نافذة الدخول',
    }[e?.code] || `تعذّر تسجيل الدخول (${e?.code || 'خطأ غير معروف'})`;
    toast(m, true);
  }
}
adminBtn.onclick = async () => {
  if (admin && !admin.demo) { await adminSignOut(); toast('تم تسجيل الخروج'); }
  else if (!admin) login();
};

function paint() {
  if (DEMO) adminBtn.hidden = true;
  else if (admin) { adminBtn.textContent = 'خروج'; adminBtn.title = admin.email; adminBtn.classList.add('on'); }
  else { adminBtn.textContent = 'دخول المسؤول'; adminBtn.title = ''; adminBtn.classList.remove('on'); }
}

renderFilters();
setLocked(true);
onAdminChange(async u => {
  admin = u; paint();
  if (unsub) { try { unsub(); } catch {} unsub = null; }
  all = []; selected.clear();
  if (!u) { setLocked(true); dash.innerHTML = gateHTML(); return; }
  if (!u.admin) { setLocked(true); dash.innerHTML = gateHTML(`الحساب ${esc(u.email)} ما عنده صلاحية. سجّل الخروج وادخل بالحساب المسموح له.`); return; }
  setLocked(false);
  dash.innerHTML = '<div class="state">جارٍ تحميل المقابلات…</div>';
  try {
    unsub = await subscribeInterviews(rows => { all = rows; render(); }, err => {
      console.error(err);
      dash.innerHTML = `<div class="state"><h3 style="color:var(--danger)">تعذّر قراءة المقابلات</h3>تأكد من قواعد Firestore (firestore.rules).<br><small dir="ltr">${esc(err?.code || err?.message || '')}</small></div>`;
    });
  } catch (err) {
    dash.innerHTML = `<div class="state"><h3 style="color:var(--danger)">تعذّر الاتصال بـ Firebase</h3><small dir="ltr">${esc(err?.message || '')}</small></div>`;
  }
}).catch(e => { console.error(e); dash.innerHTML = gateHTML('تعذّر تحميل نظام الدخول، حدّث الصفحة.'); });
