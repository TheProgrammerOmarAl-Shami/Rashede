// صوت الأستاذ — نسخة الموقع المستقل: تسجيل بالميكروفون من داخل الصفحة، وحفظ الملفات في مستودع GitHub
const REPO = {owner: 'TheProgrammerOmarAl-Shami', repo: 'Rashede', branch: 'main'};
const AUD = {map: new Map(), local: new Map(), listeners: []};
const TKEY = 'rashidi-teacher-token';
AUD.k = (w, m='d') => m + '|' + clean(w);
AUD.key = t => { let h = 0x811c9dc5; for(const ch of clean(t)){ h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return 'k' + h.toString(16) + '_' + clean(t).length; };
AUD.token = () => { try { return localStorage.getItem(TKEY) || ''; } catch(e) { return ''; } };
AUD.canRec = () => !!AUD.token();
AUD.emit = () => AUD.listeners.forEach(f => { try { f(); } catch(e) {} });
AUD.url = (w, m='d') => AUD.local.get(AUD.k(w,m)) || (AUD.map.has(AUD.k(w,m)) ? 'audio/' + AUD.map.get(AUD.k(w,m)) : null);
let AUD_cur = null;
AUD.play = (w, m='d') => { const u = AUD.url(w, m); if(!u) return; try { if(AUD_cur) AUD_cur.pause(); AUD_cur = new Audio(u); AUD_cur.play().catch(() => {}); } catch(e) {} };

// ===== GitHub =====
const gh = async (path, opt={}) => {
  const r = await fetch(`https://api.github.com/repos/${REPO.owner}/${REPO.repo}${path ? '/' + path : ''}`, {...opt, headers: {'Authorization': 'Bearer ' + AUD.token(), 'Accept': 'application/vnd.github+json', ...(opt.headers||{})}});
  if(!r.ok && r.status !== 404) throw new Error('GitHub ' + r.status);
  return r.status === 404 ? null : r.json();
};
const b64 = async blob => { const buf = new Uint8Array(await blob.arrayBuffer()); let s = ''; for(let i=0;i<buf.length;i+=0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i+0x8000)); return btoa(s); };
const b64txt = t => btoa(unescape(encodeURIComponent(t)));
async function putFile(path, content64, msg){
  const cur = await gh(`contents/${path}?ref=${REPO.branch}`);
  return gh(`contents/${path}`, {method:'PUT', body: JSON.stringify({message: msg, content: content64, branch: REPO.branch, ...(cur && cur.sha ? {sha: cur.sha} : {})})});
}
async function delFile(path, msg){
  const cur = await gh(`contents/${path}?ref=${REPO.branch}`);
  if(cur && cur.sha) await gh(`contents/${path}`, {method:'DELETE', body: JSON.stringify({message: msg, sha: cur.sha, branch: REPO.branch})});
}
async function saveIndex(){
  const obj = {}; AUD.map.forEach((v, k) => obj[k] = v);
  await putFile('audio/index.json', b64txt(JSON.stringify(obj, null, 1)), 'تحديث فهرس الأصوات');
}
AUD.save = async (w, m, blob) => {
  const ext = /mp4/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm';
  const name = m + AUD.key(w) + '.' + ext;
  await putFile('audio/' + name, await b64(blob), 'تسجيل: ' + clean(w));
  const old = AUD.map.get(AUD.k(w,m));
  AUD.map.set(AUD.k(w,m), name); AUD.local.set(AUD.k(w,m), URL.createObjectURL(blob));
  await saveIndex(); AUD.emit();
  if(old && old !== name) { try { await delFile('audio/' + old, 'حذف تسجيل قديم'); } catch(e) {} }
};
AUD.remove = async (w, m) => {
  const old = AUD.map.get(AUD.k(w,m));
  AUD.map.delete(AUD.k(w,m)); AUD.local.delete(AUD.k(w,m));
  await saveIndex(); AUD.emit();
  if(old) { try { await delFile('audio/' + old, 'حذف تسجيل'); } catch(e) {} }
};

// ===== التسجيل بالميكروفون =====
let REC = null;
AUD.mic = async (box, btn, st, w, m, done) => {
  if(REC && REC.box === box){ REC.rec.stop(); return; }
  if(REC) { try { REC.rec.stop(); } catch(e) {} }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true}});
    const type = ['audio/webm;codecs=opus','audio/mp4','audio/ogg'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
    const rec = new MediaRecorder(stream, type ? {mimeType: type} : {});
    const parts = [];
    rec.ondataavailable = e => e.data.size && parts.push(e.data);
    rec.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      REC = null; btn.classList.remove('live');
      const blob = new Blob(parts, {type: (rec.mimeType || 'audio/webm').split(';')[0]});
      const url = URL.createObjectURL(blob);
      st.innerHTML = '';
      const a = document.createElement('audio'); a.controls = true; a.src = url;
      const ok = document.createElement('button'); ok.className = 'btn'; ok.textContent = 'احفظ التسجيل';
      const no = document.createElement('button'); no.className = 'btn ghost'; no.textContent = 'أعد المحاولة';
      st.append(a, ok, no);
      no.onclick = () => { st.textContent = ''; btn.textContent = '🎙️ سجّل'; };
      ok.onclick = async () => {
        ok.disabled = true; st.textContent = 'جارٍ الحفظ…';
        try { await AUD.save(w, m, blob); done(); }
        catch(err) { st.textContent = 'تعذّر الحفظ: ' + (err.message || err); }
      };
      btn.textContent = '🎙️ سجّل';
    };
    REC = {rec, box};
    rec.start(); btn.classList.add('live'); btn.textContent = '⏹ أوقف التسجيل'; st.textContent = 'تكلّم الآن…';
  } catch(err) {
    st.textContent = 'لم أستطع فتح الميكروفون. اسمح للموقع باستخدامه من إعدادات المتصفح.';
  }
};

// ===== وضع الأستاذ =====
AUD.teacherPanel = () => `
  <div class="panel tp">
    <h2>وضع الأستاذ</h2>
    ${AUD.canRec() ? `<p>أنت في وضع الأستاذ على هذا الجهاز: أزرار التسجيل ظاهرة لك وحدك.</p><button class="btn ghost" id="tout">الخروج من وضع الأستاذ</button>`
    : `<p>ضع مفتاح GitHub الخاص بك مرة واحدة ليظهر لك زر التسجيل. يبقى المفتاح على هذا الجهاز فقط.</p><input id="tkey" type="password" autocomplete="off" placeholder="github_pat_..." dir="ltr"><button class="btn" id="tin">ادخل</button><p class="ast" id="tmsg"></p>`}
  </div>`;
AUD.wireTeacher = root => {
  const i = root.querySelector('#tin'), o = root.querySelector('#tout');
  if(o) o.onclick = () => { try { localStorage.removeItem(TKEY); } catch(e) {} location.hash = ''; };
  if(i) i.onclick = async () => {
    const v = root.querySelector('#tkey').value.replace(/[^A-Za-z0-9_]/g, ''), msg = root.querySelector('#tmsg');
    if(!v) return;
    try { localStorage.setItem(TKEY, v); } catch(e) {}
    msg.textContent = 'جارٍ التحقق… (نسخة 3)';
    try {
      const r = await gh('');
      if(!r) throw new Error('المفتاح لا يرى مستودع Rashede. اختر Rashede في «Only select repositories».');
      if(r.permissions && r.permissions.push === false) throw new Error('المفتاح بلا صلاحية كتابة. أضف Contents بصلاحية Read and write.');
      msg.textContent = 'تمّ ✓'; setTimeout(() => location.hash = '', 600);
    }
    catch(err) {
      try { localStorage.removeItem(TKEY); } catch(e) {}
      let t = String(err.message || err);
      if(/Failed to fetch|NetworkError|Load failed/i.test(t)){
        let z = 'لا';
        try { const q = await fetch('https://api.github.com/zen', {cache:'no-store'}); z = q.ok ? 'نعم' : String(q.status); } catch(e2) {}
        t += ' — اتصال GitHub بدون مفتاح: ' + z;
      }
      msg.textContent = /401/.test(t) ? 'المفتاح غير صحيح أو انتهى. انسخه كاملاً من جديد.' : /403/.test(t) ? 'المفتاح بلا صلاحية كافية. أضف Contents بصلاحية Read and write.' : /Failed to fetch|NetworkError|Load failed/i.test(t) ? 'تعذّر الاتصال بـ GitHub (' + t + '). جرّب مع تشغيل VPN أو من متصفح Chrome مباشرة.' : t;
    }
  };
};

// تحميل فهرس الأصوات
(async () => {
  try {
    const r = await fetch('audio/index.json?t=' + Date.now(), {cache: 'no-store'});
    if(r.ok){ const j = await r.json(); AUD.map = new Map(Object.entries(j)); AUD.emit(); }
  } catch(e) {}
})();
