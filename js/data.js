// طبقة البيانات: Firestore عند ربط Firebase، وإلا وضع تجريبي على الجهاز
import { firebaseConfig, ADMIN_EMAILS } from './firebase-config.js?v=20';
import { ALL_Q, INFO } from './schema.js?v=20';

export const DEMO = !firebaseConfig?.apiKey || /PASTE|YOUR_/i.test(firebaseConfig.apiKey);
export const COLLECTION = 'interviews';

const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
const LS_KEY = 'majid_demo_interviews';
let ctx = null;

async function fb() {
  if (ctx) return ctx;
  const [{ initializeApp }, fs] = await Promise.all([
    import(SDK + 'firebase-app.js'),
    import(SDK + 'firebase-firestore.js'),
  ]);
  const app = initializeApp(firebaseConfig);
  ctx = { app, db: fs.getFirestore(app), fs };
  return ctx;
}

function readLocal() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || []; } catch { return []; }
}

export async function saveInterview(data) {
  if (DEMO) {
    const list = readLocal();
    list.push({ ...data, id: 'local-' + Date.now(), createdAt: Date.now() });
    try { localStorage.setItem(LS_KEY, JSON.stringify(list)); } catch {}
    await new Promise(r => setTimeout(r, 400));
    return;
  }
  const { db, fs } = await fb();
  await fs.addDoc(fs.collection(db, COLLECTION), { ...data, createdAt: fs.serverTimestamp() });
}

// القراءة متاحة للمسؤول فقط (قواعد Firestore)
export async function subscribeInterviews(onData, onError) {
  if (DEMO) {
    const emit = () => onData([...readLocal(), ...sample()].sort((a, b) => b.createdAt - a.createdAt));
    emit();
    window.addEventListener('storage', e => { if (e.key === LS_KEY) emit(); });
    return () => {};
  }
  const { db, fs } = await fb();
  const q = fs.query(fs.collection(db, COLLECTION), fs.orderBy('createdAt', 'desc'));
  return fs.onSnapshot(q, snap => {
    onData(snap.docs.map(d => {
      const x = d.data();
      return { ...x, id: d.id, createdAt: x.createdAt?.toMillis ? x.createdAt.toMillis() : Date.now() };
    }));
  }, onError);
}

/* ---------- admin: Google sign-in + delete ---------- */
let authCtx = null;
async function fa() {
  if (authCtx) return authCtx;
  const { app } = await fb();
  const A = await import(SDK + 'firebase-auth.js');
  authCtx = { A, auth: A.getAuth(app) };
  return authCtx;
}
export const isAdminEmail = email => !!email && ADMIN_EMAILS.map(e => e.toLowerCase()).includes(String(email).toLowerCase());

export async function onAdminChange(cb) {
  if (DEMO) { cb({ email: 'demo', admin: true, demo: true }); return; }
  const { A, auth } = await fa();
  A.onAuthStateChanged(auth, u => cb(u ? { email: u.email, admin: isAdminEmail(u.email) && u.emailVerified } : null));
}
export async function adminSignIn() {
  const { A, auth } = await fa();
  const provider = new A.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try { await A.signInWithPopup(auth, provider); }
  catch (e) {
    if (e?.code === 'auth/popup-blocked') return A.signInWithRedirect(auth, provider);
    throw e;
  }
}
export async function adminSignOut() {
  const { A, auth } = await fa();
  await A.signOut(auth);
}
export async function deleteInterviews(ids) {
  if (DEMO) {
    const keep = readLocal().filter(r => !ids.includes(r.id));
    try { localStorage.setItem(LS_KEY, JSON.stringify(keep)); } catch {}
    window.dispatchEvent(new StorageEvent('storage', { key: LS_KEY }));
    return;
  }
  const { db, fs } = await fb();
  for (let i = 0; i < ids.length; i += 400) {
    const batch = fs.writeBatch(db);
    ids.slice(i, i + 400).forEach(id => batch.delete(fs.doc(db, COLLECTION, id)));
    await batch.commit();
  }
}

/* ---------- بيانات تجريبية لمعاينة صفحة النتائج قبل ربط Firebase ---------- */
let _sample;
function sample() {
  if (_sample) return _sample;
  let s = 2022;
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = a => a[Math.floor(rnd() * a.length)];
  const people = [
    ['م. خالد العتيبي', 'مدير المشروع', 'manager'], ['م. سارة الغامدي', 'مهندسة المشروع', 'engineer'],
    ['م. فهد الزهراني', 'مهندس مدني', 'engineer'], ['أ. ريم الحربي', 'مديرة التشغيل', 'manager'],
    ['م. عبدالله القحطاني', 'مهندس زراعة', 'engineer'], ['م. نورة الشهري', 'مسؤولة الصيانة', 'other'],
  ];
  const out = [];
  people.forEach(([name, position, role], i) => {
    const ans = { q1: role }, other = {}, notes = {};
    for (const q of ALL_Q) {
      if (q.id === 'q1') continue;
      if (q.type === 'single') ans[q.id] = pick(q.options).v;
      else if (q.type === 'multi') {
        const opts = q.options.filter(x => !(q.exclusive || []).includes(x.v));
        const set = new Set(); const k = 1 + Math.floor(rnd() * 3);
        while (set.size < Math.min(k, opts.length)) set.add(pick(opts).v);
        ans[q.id] = [...set];
      } else if (q.type === 'matrix') {
        ans[q.id] = Object.fromEntries(q.rows.map((r, j) => [r.v, j === 3 ? pick(['none', 'partial']) : pick(q.options).v]));
      }
      for (const sq of q.subs || []) ans[sq.id] = sq.type === 'multi' ? [pick(sq.options).v] : pick(sq.options).v;
      const val = ans[q.id];
      if (val === 'other' || (Array.isArray(val) && val.includes('other'))) other[q.id] = pick(['حسب توجيه الأمانة', 'اعتبارات السلامة', 'نخيل الدوم', 'كود المناظر الطبيعية']);
    }
    if (role === 'other') other.q1 = 'مسؤولة الصيانة';
    ans.q30 = pick(['مدير التشغيل في الأمانة', 'المكتب الاستشاري للمشروع', '']);
    ans.q31 = pick(['المسار R4 يحتاج مظلات عاجلة لأن الإقبال عليه يقل في الصيف.', 'نخطط لإضافة رذاذ ماء قرب منطقة الألعاب.', '']);
    notes.q8 = i % 2 ? 'ذكر أن R4 هو الأكثر تعرضاً للشمس بعد العصر.' : '';
    out.push({
      id: 'demo-' + i, demo: true, createdAt: Date.now() - i * 2.3 * 864e5,
      info: { name, position, datetime: '', place: 'حديقة الأمير ماجد', duration: `${25 + i * 5} دقيقة` },
      ans, other, notes,
    });
  });
  return (_sample = out);
}
export const INFO_FIELDS = INFO;
