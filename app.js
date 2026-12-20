{
const LESSONS = [...STAGE1_A, ...STAGE1_B, ...STAGE2_ADAB, ...STAGE2_HADITH];
const S1 = LESSONS.filter(L => L.n<100), S2 = LESSONS.filter(L => L.n>100);
const numLabel = n => n===30 ? '★' : n===121 ? '✎' : n>100 ? n-100 : n;
const pillLabel = n => n===30 ? 'خاتمة' : n===121 ? 'اختبار' : n>110 ? 'حديث '+(n-110) : n>100 ? 'نص '+(n-100) : 'درس '+n;
const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd = a => a[Math.floor(Math.random()*a.length)];
const shuffle = a => { a=[...a]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
const KEY = 'rashidi-v1';
let store = {};
try { store = JSON.parse(localStorage.getItem(KEY)||'{}'); } catch(e) { store = {}; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch(e) {} };
const stars = n => (store['s'+n]||0);

const guideOf = L => {
  const g = GUIDE[L.kind]; const sub = L.h && g[L.h] ? g[L.h] : null;
  const learn = [...(sub?sub.learn:g.learn||[])]; if(g.spell) learn.push(g.spell);
  let ex = sub ? sub.ex : (typeof g.ex==='object' ? g.ex[L.h] : g.ex);
  if(!ex && L.lines) ex = L.lines[0].split(' ')[0];
  return {learn, ex, warn:g.warn, mist:g.mist||[], quiz:g.quiz};
};
const tokens = L => {
  const out = [];
  (L.rows||[]).forEach(r => r.split(/\s+/).forEach(t => t && out.push(t)));
  (L.sections||[]).forEach(s => s.w.forEach(w => w.split(/\s+/).forEach(t => out.push(t))));
  (L.lines||[]).forEach(l => clean(l).split(/\s+/).forEach(t => out.push(t)));
  return [...new Set(out.map(clean))].filter(t => clusters(t).length>1 || L.kind==='haraka');
};
const linesOf = L => [...(L.lines||[]), ...(L.sections||[]).flatMap(s => s.w.filter(w => w.includes(' ')))];

// ===== كلمة مع تلوين حرف =====
function wordHTML(w, hl){
  const cs = clusters(clean(w));
  return cs.map((x,i) => i===hl ? `<span class="hl">${esc(x.c+x.m)}</span>` : esc(x.c+x.m)).join('');
}

// ===== الشاشة الرئيسية =====
function home(stage=1){
  document.title = 'رفيق الرشيدي';
  const list = stage===2 ? S2 : S1;
  const done = list.filter(L => stars(L.n)>0).length;
  app.innerHTML = `
  <header class="hero band">
    <div class="hero-in">
      <div>
        <h1>رفيق الرشيدي</h1>
        <p class="lead">حضّر درسك قبل دورك في القراءة: تعلّم القاعدة، اقرأ تهجئةً ودرجاً، وتحدَّ نفسك في كشف الأخطاء.</p>
        <div class="meter"><span style="width:${Math.round(done/list.length*100)}%"></span></div>
        <p class="small">${stage===2?'المرحلة الثانية':'المرحلة الأولى'}: أنهيت ${done} من ${list.length} درساً</p>
        <button class="btn sun" id="mixBtn">تحدّي الأخطاء الشائعة</button>
      </div>
      <div class="board" aria-hidden="true">
        <div class="b-row"><b>رَ</b><b>بِّ</b><b>ي</b></div>
        <div class="b-say">راء فتحة رَ · باء شدّة كسرة ياء رَبِّي</div>
        <div class="b-word">رَبِّي</div>
      </div>
    </div>
  </header>
  <section class="band">
    <div class="wrap">
      <div class="tabs" role="tablist">
        <a class="tab ${stage===1?'on':''}" role="tab" aria-selected="${stage===1}" href="#">المرحلة الأولى: الجزء الرشيدي</a>
        <a class="tab ${stage===2?'on':''}" role="tab" aria-selected="${stage===2}" href="#stage-2">المرحلة الثانية: الملحق الرشيدي</a>
      </div>
      ${stage===2?'<p class="hint">نصوص تدريبية من الآداب الإسلامية والأحاديث النبوية. اقرأها درجاً، وإذا تعثّرت بكلمة فارجع إليها وحدها واقرأها تهجئة.</p>':''}
      <div class="grid">
        ${list.map(L => `
          <a class="card k-${L.kind}" href="#lesson-${L.n}">
            <span class="num">${numLabel(L.n)}</span>
            <span class="ttl">${esc(L.title)}</span>
            <span class="st">${[1,2,3].map(i => `<i class="${i<=stars(L.n)?'on':''}">★</i>`).join('')}</span>
          </a>`).join('')}
      </div>
    </div>
  </section>`;
  $('#mixBtn').onclick = () => { location.hash = 'mistakes'; };
}

// ===== شاشة الدرس =====
function lesson(n, tab){
  const L = LESSONS.find(x => x.n===n); if(!L) return home();
  const G = guideOf(L);
  document.title = `${pillLabel(n)} · رفيق الرشيدي`;
  const tabs = [['learn','تعلّم'],['read','اقرأ'],['quiz','تحدَّ نفسك']];
  app.innerHTML = `
  <header class="lhead band">
    <div class="wrap">
      <a class="back" href="#${n>100?'stage-2':''}">‹ كل الدروس</a>
      <h1><span class="pill">${pillLabel(n)}</span> ${esc(L.title)}</h1>
      <nav class="steps">${tabs.map(([k,t],i) => `<a class="${k===tab?'on':''}" href="#lesson-${n}${k==='learn'?'':'-'+k}"><b>${i+1}</b> ${t}</a>`).join('')}</nav>
    </div>
  </header>
  <main class="band"><div class="wrap" id="body"></div></main>`;
  const body = $('#body');
  if(tab==='learn') learnView(L, G, body);
  else if(tab==='read') readView(L, body);
  else quizView(L, G, body);
  scrollTo(0,0);
}

function learnView(L, G, body){
  let ex = '';
  if(L.letters){
    ex = `<div class="letters">${L.letters.map(([c,nm,w,e]) => `<button class="lt" data-l="${esc(c)}"><span class="big">${c}</span><span class="nm">${esc(nm)}</span><span class="pic">${e}</span><span class="w"><b>${esc(w[0])}</b>${esc(w.slice(1))}</span></button>`).join('')}</div>`;
  } else if(L.kind==='review'){
    ex = `<div class="letters">${L.extra.items.map(c => `<div class="lt"><span class="big">${c}</span><span class="nm">${NAMES[c]}</span></div>`).join('')}</div><p class="cap">${esc(L.extra.title)}</p>`;
  } else if(G.ex){
    ex = `<div class="demo"><div class="demo-word" id="dw">${esc(G.ex)}</div><ol class="sp" id="dsteps"></ol><button class="btn" id="dplay">شاهد التهجئة خطوة خطوة</button></div>`;
  }
  const build = L.build ? `<div class="buildrow">${L.build.map(b => `<div class="bld">${b.map(esc).join('<span>←</span>')}</div>`).join('')}</div>` : '';
  body.innerHTML = `
    <div class="two">
      <section class="panel">
        <h2>القاعدة</h2>
        <ul class="rules">${G.learn.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        ${build}
      </section>
      <section class="panel">${ex}</section>
    </div>
    <section class="warn">
      <h2>انتبه! أخطاء يقع فيها كثير من الطلاب</h2>
      <ul>${G.warn.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    </section>
    <div class="next"><a class="btn sun" href="#lesson-${L.n}-read">التالي: اقرأ ‹</a></div>`;
  markAudio();
  body.querySelectorAll('.lt[data-l]').forEach(b => b.onclick = () => { const c=b.dataset.l; const d=sheet(`<div class="sh-word">${esc(c)}</div><p class="sh-name">${esc(NAMES[c]||c)}</p>${audioBar(c)}`); wireAudio(d); AUD.play(c,'d'); });
  const dp = $('#dplay');
  if(dp) dp.onclick = () => animateSpell(G.ex, $('#dw'), $('#dsteps'));
}

function stepLi(s){
  return `<li class="${s.silent?'sil':''}${s.madd?' md':''}"><span class="say">${esc(s.say)}</span>${s.piece?`<span class="pc">${esc(s.piece)}</span>`:''}${s.show && !s.silent?`<span class="arr">←</span><span class="acc">${esc(s.show)}</span>`:''}${s.note?`<span class="nt">${esc(s.note)}</span>`:''}</li>`;
}
let timer = null;
function animateSpell(word, wordEl, list, first=true){
  clearInterval(timer);
  const st = spell(word, first); let k = 0; list.innerHTML = '';
  const tick = () => {
    if(k>=st.length){ clearInterval(timer); wordEl.innerHTML = esc(clean(word)); list.insertAdjacentHTML('beforeend', `<li class="fin"><span class="say">نقرؤها درجاً</span><span class="acc">${esc(clean(word))}</span></li>`); return; }
    wordEl.innerHTML = wordHTML(word, st[k].hl);
    list.insertAdjacentHTML('beforeend', stepLi(st[k])); k++;
  };
  tick(); timer = setInterval(tick, matchMedia('(prefers-reduced-motion: reduce)').matches ? 400 : 1300);
}

function readView(L, body){
  let html = '';
  if(L.letters || L.kind==='review'){
    const rows = L.drill || L.rows;
    html += `<p class="hint">اضغط على أي حرف لترى اسمه.</p><div class="lgrid">${rows.map(r => r.split(' ').map(c => `<button class="cell" data-l="${esc(c)}">${esc(c)}</button>`).join('')).join('')}</div>`;
  } else {
    if(L.build) html += `<h3>كيف تتكوّن</h3><div class="buildrow">${L.build.map(b => `<div class="bld">${b.map(esc).join('<span>←</span>')}</div>`).join('')}</div>`;
    if(L.rows) html += `<h3>${L.kind==='haraka'||L.kind==='madd'?'الحروف':'الكلمات'}</h3><div class="chips">${L.rows.flatMap(r => r.split(' ')).map(w => `<button class="chip" data-w="${esc(w)}">${esc(w)}</button>`).join('')}</div>`;
    if(L.lines) html += `<div class="story"><div class="pic">${L.img||''}</div><h3 class="stitle">${esc(L.story)}</h3>${L.lines.map(l => `<button class="line" data-line="${esc(l)}">${esc(l)}</button>`).join('')}</div>`;
    (L.sections||[]).forEach(s => {
      const isLine = s.w.some(w => w.includes(' '));
      html += `<h3>${esc(s.t)}</h3>` + (isLine ? `<div class="lines">${s.w.map(l => `<button class="line" data-line="${esc(l)}">${esc(l)}</button>`).join('')}</div>` : `<div class="chips">${s.w.map(w => `<button class="chip" data-w="${esc(w)}">${esc(w)}</button>`).join('')}</div>`);
    });
    html = `<p class="hint">اضغط على أي كلمة لتراها تهجئةً خطوة خطوة، وعلى أي جملة لتتدرّب على قراءتها درجاً.</p>` + html;
  }
  html += `<div class="next"><a class="btn sun" href="#lesson-${L.n}-quiz">التالي: تحدَّ نفسك ‹</a></div>`;
  body.innerHTML = html; markAudio();
  body.onclick = e => {
    const b = e.target.closest('button'); if(!b) return;
    if(b.dataset.l){ const c=b.dataset.l; const d=sheet(`<div class="sh-word">${esc(c)}</div><p class="sh-name">${esc(NAMES[c]||c)}</p>${audioBar(c)}`); wireAudio(d); }
    else if(b.dataset.w) wordSheet(b.dataset.w, true);
    else if(b.dataset.line) lineSheet(b.dataset.line);
  };
}

// ===== شريط الصوت =====
const MODES = {h:'تهجئة', d:'درجاً'};
function audioBar(w, modes){
  modes = modes || ((clusters(clean(w)).length>1 || MARKS.test(w)) && !clean(w).includes(' ') ? ['h','d'] : ['d']);
  const rec = AUD.canRec();
  const rows = modes.map(m => {
    const has = !!AUD.url(w,m), lab = modes.length>1 ? MODES[m] : '';
    if(!has && !rec) return '';
    return `<div class="aud" data-aw="${esc(clean(w))}" data-m="${m}" data-ms="${modes.join('')}">
      ${has?`<button class="btn sun" data-act="play">🔊 اسمع الأستاذ${lab?' '+lab:''}</button>`:`<span class="alab">${lab?'قراءة '+lab:'صوتك'}:</span>`}
      ${rec ? (AUD.mic ? `<button class="btn ghost rec" data-act="rec">🎙️ ${has?'أعد التسجيل':'سجّل'}</button>` : `<label class="btn ghost rec">🎙️ ${has?'أعد التسجيل':'سجّل'}<input type="file" accept="audio/*" capture hidden></label>`) + (has?`<button class="btn ghost" data-act="del">احذف</button>`:'') + `<span class="ast"></span>` : ''}
    </div>`;
  }).join('');
  return rows ? `<div class="auds">${rows}</div>` : '';
}
function wireAudio(root){
  root.querySelectorAll('.aud').forEach(box => {
    if(box.dataset.wired) return; box.dataset.wired = 1;
    const w = box.dataset.aw, m = box.dataset.m, st = box.querySelector('.ast');
    box.onclick = async e => {
      const b = e.target.closest('[data-act]'); if(!b) return;
      if(b.dataset.act==='play') AUD.play(w, m);
      if(b.dataset.act==='rec') AUD.mic(box, b, st, w, m, () => refreshAudio(box));
      if(b.dataset.act==='del'){ st.textContent='جارٍ الحذف…'; try{ await AUD.remove(w, m); refreshAudio(box); }catch(err){ st.textContent='تعذّر الحذف'; } }
    };
    const f = box.querySelector('input[type=file]');
    if(f) f.onchange = async () => {
      const file = f.files && f.files[0]; if(!file) return;
      st.textContent = 'جارٍ الحفظ…';
      try{ await AUD.save(w, m, file); refreshAudio(box); }
      catch(err){ st.textContent = (err && err.message) ? 'تعذّر الحفظ: '+err.message : 'تعذّر الحفظ'; }
    };
  });
}
function refreshAudio(box){
  const wrap = box.closest('.auds'), w = box.dataset.aw, ms = box.dataset.ms.split('');
  const t = document.createElement('div'); t.innerHTML = audioBar(w, ms);
  const n = t.firstElementChild;
  if(n){ wrap.replaceWith(n); wireAudio(n); const s = n.querySelector(`.aud[data-m="${box.dataset.m}"] .ast`); if(s) s.textContent='تمّ ✓'; } else wrap.remove();
  markAudio();
}
function markAudio(){
  document.querySelectorAll('[data-w],[data-line],[data-l]').forEach(b => { const w = b.dataset.w||b.dataset.line||b.dataset.l; b.classList.toggle('has-a', !!(AUD.url(w,'d')||AUD.url(w,'h'))); });
}
AUD.listeners.push(markAudio);

// ===== النافذة السفلية =====
function sheet(html){
  closeSheet();
  const d = document.createElement('div'); d.className = 'ov'; d.id = 'ov';
  d.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><button class="x" aria-label="إغلاق">×</button>${html}</div>`;
  document.body.appendChild(d);
  d.onclick = e => { if(e.target===d || e.target.closest('.x')) closeSheet(); };
  return d;
}
function closeSheet(){ clearInterval(timer); const o = $('#ov'); if(o) o.remove(); }
addEventListener('keydown', e => { if(e.key==='Escape') closeSheet(); });

function wordSheet(w, first){
  const st = spell(w, first);
  const d = sheet(`<div class="sh-word" id="sw">${esc(clean(w))}</div>
    ${audioBar(w)}
    <div class="sh-btns"><button class="btn" id="play">تهجئة تلقائية</button><button class="btn ghost" id="stepb">خطوة بخطوة</button><button class="btn ghost" id="allb">كل الخطوات</button></div>
    <ol class="sp" id="ss"></ol>`);
  wireAudio(d);
  let k = 0; const sw = d.querySelector('#sw'), ss = d.querySelector('#ss');
  d.querySelector('#play').onclick = () => { k = st.length; animateSpell(w, sw, ss, first); };
  d.querySelector('#stepb').onclick = () => {
    clearInterval(timer);
    if(k===0) ss.innerHTML = '';
    if(k<st.length){ sw.innerHTML = wordHTML(w, st[k].hl); ss.insertAdjacentHTML('beforeend', stepLi(st[k])); k++; }
    else if(k===st.length){ sw.textContent = clean(w); ss.insertAdjacentHTML('beforeend', `<li class="fin"><span class="say">نقرؤها درجاً</span><span class="acc">${esc(clean(w))}</span></li>`); k++; }
  };
  d.querySelector('#allb').onclick = () => { clearInterval(timer); k = st.length+1; sw.textContent = clean(w); ss.innerHTML = st.map(stepLi).join('') + `<li class="fin"><span class="say">نقرؤها درجاً</span><span class="acc">${esc(clean(w))}</span></li>`; };
}
function lineSheet(line){
  const ws = clean(line).split(/\s+/);
  const notes = darjNotes(line);
  const d = sheet(`<p class="sh-cap">اضغط على كلمة صعبة لتقرأها تهجئة</p>
    <div class="sh-line">${ws.map((w,i) => `<button class="wbtn" data-i="${i}">${esc(w)}</button>`).join(' ')}</div>
    <div class="darj"><h4>القراءة درجاً</h4><p class="darj-l">${esc(clean(line))}</p>${audioBar(line)}
    ${notes.length?`<ul class="dn">${notes.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`:'<p class="small">اقرأ الكلمات متّصلة دون توقّف، ولا تمدّ الحركات القصيرة.</p>'}</div>`);
  wireAudio(d);
  d.querySelectorAll('.wbtn').forEach(b => b.onclick = () => wordSheet(ws[+b.dataset.i], +b.dataset.i===0));
}

// ===== مولّدات الأسئلة =====
const SIM = ['بتث','جحخ','دذ','رز','سش','صض','طظ','عغ','فق','كل','من','هو','ي'];
const ALLL = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'.split('');
function letterOpts(c){
  const g = SIM.find(s => s.includes(c)) || '';
  const pool = shuffle([...g.replace(c,'')]).concat(shuffle(ALLL.filter(x => x!==c && !g.includes(x))));
  return shuffle([c, ...pool.slice(0,3)]);
}
function labelOf(r){
  if(r.role==='haraka') return HNAME[r.h];
  if(r.role==='sukun'||r.role==='lam-qamari') return 'سكون';
  if(r.role==='shadda') return 'شدّة و' + (r.t ? TNAME[r.t] : HNAME[r.h]);
  if(r.role==='tanween') return TNAME[r.t];
  if(r.role==='madd') return 'حرف مدّ';
  return null;
}
const LABELS = {haraka:['فتحة','كسرة','ضمّة','سكون'], sukun:['فتحة','كسرة','ضمّة','سكون'], madd:['حرف مدّ','فتحة','كسرة','ضمّة','سكون'], shadda:['شدّة وفتحة','شدّة وكسرة','شدّة وضمّة','فتحة','سكون'], tanween:['ضمّتان','كسرتان','فتحتان','ضمّة','كسرة','فتحة'], qamari:['سكون','فتحة','كسرة','ضمّة','شدّة وفتحة'], shamsi:['شدّة وفتحة','شدّة وكسرة','شدّة وضمّة','سكون','فتحة','كسرة','ضمّة'], story:['فتحة','كسرة','ضمّة','سكون','شدّة وفتحة','شدّة وكسرة','حرف مدّ','ضمّتان']};
function optsWith(ans, pool, n=4){ return shuffle([ans, ...shuffle(pool.filter(x => x!==ans)).slice(0,n-1)]); }

const GEN = {
  letterName(L){
    const src = L.letters ? L.letters.map(x => x[0]) : ALLL;
    const c = rnd(src), names = letterOpts(c).map(x => NAMES[x]);
    return {q:`<p>ما اسم هذا الحرف؟</p><div class="qbig">${c}</div>`, opts:names, ans:names.indexOf(NAMES[c]), why:`هذا حرف ${NAMES[c]}. انتبه لعدد النقاط ومكانها.`};
  },
  firstLetter(L){
    if(!L.letters) return null;
    const [c,,w,e] = rnd(L.letters), o = letterOpts(c);
    return {q:`<p>بأيّ حرف تبدأ هذه الكلمة؟</p><div class="qbig">${e}</div><p class="qw">${esc(w)}</p>`, opts:o, ans:o.indexOf(c), why:`كلمة «${w}» تبدأ بحرف ${NAMES[c]}.`};
  },
  lisp(){
    const c = rnd(['ث','ذ','ظ']), o = shuffle([c, ...shuffle(['س','ز','ض','ت','د','ط']).slice(0,3)]);
    return {q:`<p>أيّ هذه الحروف من الأحرف اللِّثَويّة (يخرج طرف اللسان عند نطقه)؟</p>`, opts:o, ans:o.indexOf(c), why:'الأحرف اللثوية ثلاثة: ث ذ ظ.'};
  },
  markOf(L){
    const set = LABELS[L.kind] || LABELS.story;
    for(let t=0;t<30;t++){
      const w = rnd(tokens(L)), a = analyze(w);
      const cand = a.filter(r => { const lb = labelOf(r); return lb && set.includes(lb); });
      if(!cand.length) continue;
      const pref = cand.filter(r => ({haraka:['haraka'],sukun:['sukun'],madd:['madd'],shadda:['shadda'],tanween:['tanween'],shamsi:['shadda'],qamari:['lam-qamari','haraka']}[L.kind]||[r.role]).includes(r.role));
      const r = rnd(pref.length?pref:cand), ans = labelOf(r), o = optsWith(ans, set);
      return {q:`<p>ما الذي على الحرف الملوّن؟</p><div class="qword">${wordHTML(w, r.i)}</div>`, opts:o, ans:o.indexOf(ans), why:`على حرف ${r.c==='ا'?'الألف':NAMES[r.c]||r.c}: ${ans}. التهجئة: ${spell(w).map(s => s.say).join('، ')}.`};
    }
    return null;
  },
  fk(L){
    for(let t=0;t<30;t++){
      const w = rnd(tokens(L)), a = analyze(w).filter(r => r.role==='haraka' && !r.dag && (r.h===M.F||r.h===M.K));
      if(!a.length) continue;
      const r = rnd(a), ans = HNAME[r.h], o = ['فتحة','كسرة'];
      return {q:`<p>تمرين التفريق: الحرف الملوّن عليه فتحة أم كسرة؟</p><div class="qword">${wordHTML(w, r.i)}</div>`, opts:o, ans:o.indexOf(ans), why: r.h===M.F ? 'الخط فوق الحرف: فتحة.' : 'الخط تحت الحرف: كسرة.'};
    }
    return null;
  },
  mistake(L, G, line=false){
    const types = G.mist.length ? G.mist : Object.keys(MISTAKES);
    const correct = Math.random() < .18;
    for(let t=0;t<30;t++){
      const ty = rnd(types);
      let orig, said, saidHTML;
      if(line){ const ls = linesOf(L); if(!ls.length) return null; orig = clean(rnd(ls)); const r = correct ? {text:orig} : mutateLine(orig, ty); if(!r) continue; said = r.text; saidHTML = correct ? esc(said) : esc(said).replace(esc(r.wrong), `<u>${esc(r.wrong)}</u>`); }
      else { orig = rnd(tokens(L)); said = correct ? orig : mutate(orig, ty); if(!said || said===orig && !correct) continue; }
      const ansLabel = correct ? 'قراءته صحيحة' : MISTAKES[ty].label;
      const others = shuffle(types.filter(x => x!==ty).map(x => MISTAKES[x].label));
      const pool = [...new Set([...others, ...Object.values(MISTAKES).map(x => x.label)])].filter(x => x!==ansLabel);
      const o = shuffle([ansLabel, ...(correct?[]:['قراءته صحيحة']), ...pool].slice(0,4));
      const fixed = shuffle([...new Set(o)]);
      if(!fixed.includes(ansLabel)) continue;
      return {q:`<p>المكتوب في الكتاب:</p><div class="qword">${esc(orig)}</div><p>قرأ صديقك هكذا:</p><div class="qword said">${saidHTML || esc(said)}</div><p>ما خطؤه؟</p>`, opts:fixed, ans:fixed.indexOf(ansLabel), why: correct ? 'قرأها كما هي مكتوبة تماماً. أحسنت إن انتبهت لذلك!' : MISTAKES[ty].why};
    }
    return null;
  },
  mistakeLine(L, G){ return GEN.mistake(L, G, true); },
  spellPick(L){
    for(let t=0;t<30;t++){
      const w = rnd(tokens(L)), st = spell(w);
      if(st.length<2 || st.length>5) continue;
      const fmt = s => s.map(x => x.say + (x.piece?' '+x.piece:'')).join('، ');
      const good = fmt(st);
      const w1 = mutate(w, 'change') || mutate(w, 'extend'), w2 = mutate(w, 'extend') || mutate(w, 'shorten') || mutate(w,'sukunMove') || mutate(w,'dropShadda');
      const bad = [w1, w2].filter(x => x && x!==w).map(x => fmt(spell(x))).filter(x => x!==good);
      if(bad.length<2) continue;
      const o = shuffle([good, ...[...new Set(bad)]]);
      if(o.length<3) continue;
      return {q:`<p>اختر التهجئة الصحيحة لكلمة:</p><div class="qword">${esc(w)}</div>`, opts:o, ans:o.indexOf(good), small:true, why:`الصحيح: ${good}، ثم نقرؤها درجاً ${w}.`};
    }
    return null;
  },
  maddPick(L){
    for(let t=0;t<30;t++){
      const w = rnd(tokens(L)), n = analyze(w).filter(r => r.role==='madd').length;
      if(!n && Math.random()<.6) continue;
      const o = ['0','1','2','3'];
      return {q:`<p>كم حرفَ مدّ في هذه الكلمة؟</p><div class="qword">${esc(w)}</div>`, opts:o, ans:n, why: n ? `فيها ${n===1?'حرف مدّ واحد':n+' حروف مدّ'}: ${analyze(w).filter(r => r.role==='madd').map(r => r.c).join(' و')}، ونمدّ كل واحد بمقدار حركتين.` : 'لا يوجد حرف مدّ فيها، فكل حركاتها قصيرة.'};
    }
    return null;
  },
  lamType(L){
    const all = LESSONS.filter(x => x.kind==='qamari'||x.kind==='shamsi').flatMap(x => tokens(x)).filter(w => /^ا/.test(w) && clusters(w)[1] && clusters(w)[1].c==='ل');
    const w = rnd(all), sh = analyze(w)[1].role==='lam-shamsi';
    const o = ['شمسية: لا تُقرأ','قمرية: تُقرأ'];
    return {q:`<p>اللام في هذه الكلمة:</p><div class="qword">${esc(w)}</div>`, opts:o, ans:sh?0:1, why: sh ? `بعد اللام حرف مشدّد (${analyze(w)[2].c})، فاللام شمسية لا تُقرأ.` : 'على اللام سكون ولا شدّة بعدها، فهي قمرية تُقرأ.'};
  },
  shaddaPick(L){
    for(let t=0;t<30;t++){
      const w = rnd(tokens(L)), a = analyze(w), s = a.find(r => r.role==='shadda');
      if(!s) continue;
      const letters = [...new Set(a.filter(r => NAMES[r.c] && r.role!=='wasl-silent').map(r => r.c))];
      if(letters.length<3) continue;
      const o = shuffle([s.c, ...shuffle(letters.filter(c => c!==s.c)).slice(0,3)]).map(c => NAMES[c]);
      return {q:`<p>أيّ حرف مشدّد في هذه الكلمة؟</p><div class="qword">${esc(w)}</div>`, opts:o, ans:o.indexOf(NAMES[s.c]), why:`حرف ${NAMES[s.c]} عليه شدّة، فنقرؤه حرفين: الأول ساكن والثاني متحرّك.`};
    }
    return null;
  },
  tanPick(L){
    for(let t=0;t<30;t++){
      const w = rnd(tokens(L)), a = analyze(w), r = a.find(x => x.role==='tanween');
      if(!r) continue;
      const h = TSHORT[r.t], good = `${r.c}${h}نْ`, o = shuffle([good, r.c+h, r.c+h+({[M.F]:'ا',[M.K]:'ي',[M.D]:'و'}[h])]);
      return {q:`<p>كيف نلفظ آخر هذه الكلمة؟</p><div class="qword">${esc(w)}</div>`, opts:o, ans:o.indexOf(good), why:`التنوين حركة ثم نون ساكنة: ${good}.`};
    }
    return null;
  },
};

function makeQuiz(L, G){
  const out = [];
  for(const k of G.quiz){
    let q = GEN[k](L, G) || GEN.mistake(L, G) || GEN.markOf(L) || GEN.letterName(L);
    if(q) out.push(q);
  }
  return out;
}
function mixedQuiz(){
  const ls = LESSONS.filter(L => L.n>=7 && L.n!==121);
  return Array.from({length:10}, () => { const L = rnd(ls), G = guideOf(L); return (L.lines ? GEN.mistakeLine(L,G) : null) || GEN.mistake(L,G) || GEN.markOf(L); }).filter(Boolean);
}

function quizView(L, G, body, list){
  const qs = list || makeQuiz(L, G); let i = 0, score = 0;
  const draw = () => {
    if(i>=qs.length) return finish();
    const q = qs[i];
    body.innerHTML = `
      <div class="quiz">
        <div class="qbar"><span style="width:${i/qs.length*100}%"></span></div>
        <p class="small">سؤال ${i+1} من ${qs.length} · صحيح ${score}</p>
        <div class="qcard">${q.q}</div>
        <div class="opts ${q.small?'sm':''}">${q.opts.map((o,k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}</div>
        <div id="fb"></div>
      </div>`;
    body.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const k = +b.dataset.k, ok = k===q.ans;
      if(ok) score++;
      body.querySelectorAll('.opt').forEach((x,j) => { x.disabled = true; if(j===q.ans) x.classList.add('good'); else if(j===k) x.classList.add('bad'); });
      $('#fb').innerHTML = `<div class="fb ${ok?'ok':'no'}"><b>${ok?rnd(['أحسنت!','ممتاز!','رائع!','بارك الله فيك!']):'انتبه!'}</b> ${esc(q.why)}</div><button class="btn sun" id="nx">${i+1<qs.length?'السؤال التالي':'النتيجة'}</button>`;
      $('#nx').onclick = () => { i++; draw(); };
      $('#nx').focus();
    });
  };
  const finish = () => {
    const r = score/qs.length, s = r>=.85?3 : r>=.6?2 : r>=.35?1 : 0;
    if(L){ store['s'+L.n] = Math.max(stars(L.n), s); save(); }
    body.innerHTML = `
      <div class="result">
        <div class="bigstars">${[1,2,3].map(k => `<i class="${k<=s?'on':''}">★</i>`).join('')}</div>
        <h2>${score} من ${qs.length}</h2>
        <p>${s===3?'ممتاز! أنت جاهز لدورك في القراءة.':s===2?'جيد جداً! راجع التنبيهات وأعد المحاولة لتحصل على ثلاث نجوم.':'لا بأس، ارجع إلى «تعلّم» و«اقرأ» ثم حاول مرّة أخرى.'}</p>
        <div class="sh-btns"><button class="btn" id="again">حاول مرّة أخرى</button>${L?`<a class="btn ghost" href="#lesson-${L.n}">راجع القاعدة</a>`:''}<a class="btn ghost" href="#">كل الدروس</a></div>
      </div>`;
    $('#again').onclick = () => L ? quizView(L, G, body) : quizView(null, null, body, mixedQuiz());
  };
  draw();
}

function mistakesPage(){
  document.title = 'تحدّي الأخطاء · رفيق الرشيدي';
  app.innerHTML = `<header class="lhead band"><div class="wrap"><a class="back" href="#">‹ كل الدروس</a><h1>تحدّي الأخطاء الشائعة</h1><p class="lead">عشرة أسئلة من كل الدروس: مدّ الحركات، تقصير المدّ، تغيير الحركة، الشدّة، السكون، اللام الشمسية والتنوين.</p></div></header><main class="band"><div class="wrap" id="body"></div></main>`;
  quizView(null, null, $('#body'), mixedQuiz());
}

function route(){
  closeSheet();
  const h = location.hash.slice(1);
  let m;
  if(h==='mistakes') return mistakesPage();
  if(h==='stage-2') return home(2);
  if(h==='teacher' && AUD.teacherPanel){ app.innerHTML = `<header class="lhead band"><div class="wrap"><a class="back" href="#">‹ كل الدروس</a><h1>وضع الأستاذ</h1></div></header><main class="band"><div class="wrap" id="body">${AUD.teacherPanel()}</div></main>`; AUD.wireTeacher(app); return; }
  if((m = h.match(/^lesson-(\d+)(?:-(read|quiz))?$/))) return lesson(+m[1], m[2]||'learn');
  home();
}

addEventListener('hashchange', route);
route();
}
