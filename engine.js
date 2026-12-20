// محرّك التهجئة على طريقة الجزء الرشيدي + مولّد الأخطاء الشائعة
const M = {F:'\u064E',D:'\u064F',K:'\u0650',S:'\u0652',SH:'\u0651',FF:'\u064B',DD:'\u064C',KK:'\u064D',AL:'\u0670'};
const MARKS = /[\u064B-\u0652\u0670]/;
const NAMES = {'ء':'همزة','أ':'همزة','إ':'همزة','آ':'همزة','ؤ':'همزة','ئ':'همزة','ا':'ألف','ب':'باء','ت':'تاء','ث':'ثاء','ج':'جيم','ح':'حاء','خ':'خاء','د':'دال','ذ':'ذال','ر':'راء','ز':'زاي','س':'سين','ش':'شين','ص':'صاد','ض':'ضاد','ط':'طاء','ظ':'ظاء','ع':'عين','غ':'غين','ف':'فاء','ق':'قاف','ك':'كاف','ل':'لام','م':'ميم','ن':'نون','ه':'هاء','و':'واو','ي':'ياء','ة':'تاء مربوطة','ى':'ألف'};
const SHAMSI = 'تثدذرزسشصضطظلن';
const HNAME = {[M.F]:'فتحة',[M.K]:'كسرة',[M.D]:'ضمّة'};
const TNAME = {[M.FF]:'فتحتان',[M.KK]:'كسرتان',[M.DD]:'ضمّتان'};
const TSHORT = {[M.FF]:M.F,[M.KK]:M.K,[M.DD]:M.D};

function clusters(w){
  const out=[];
  for(const ch of w){
    if(MARKS.test(ch) && out.length) out[out.length-1].m+=ch;
    else out.push({c:ch,m:''});
  }
  return out;
}
const join = cs => cs.map(x=>x.c+x.m).join('');
const har = m => m.includes(M.F)?M.F:m.includes(M.K)?M.K:m.includes(M.D)?M.D:'';
const tan = m => m.includes(M.FF)?M.FF:m.includes(M.KK)?M.KK:m.includes(M.DD)?M.DD:'';
const clean = w => w.replace(/[؟?،.!:]/g,'').trim();

// يحدد دور كل حرف في الكلمة
function analyze(word, first=true){
  const cs = clusters(clean(word));
  return cs.map((x,i)=>{
    const p = cs[i-1], n = cs[i+1], m = x.m;
    const r = {c:x.c, m, i};
    const isAl = i===0 && x.c==='ا' && n && n.c==='ل';
    if(x.c==='ا' && i===0){
      const h = har(m);
      if(h){ r.role='hamza'; r.h=h; }
      else if(first){ r.role='wasl-start'; r.h = isAl?M.F:M.K; }
      else { r.role='wasl-silent'; }
      return r;
    }
    if(x.c==='ل' && p && p.c==='ا' && !p.m && !m && n && n.m.includes(M.SH)){ r.role='lam-shamsi'; return r; }
    if(x.c==='ل' && p && p.c==='ا' && !p.m && m.includes(M.S)){ r.role='lam-qamari'; return r; }
    if(m.includes(M.SH)){ r.role='shadda'; r.h = har(m) || (m.includes(M.AL)?M.F:'') ; r.t=tan(m); r.dag=m.includes(M.AL); return r; }
    if(tan(m)){ r.role='tanween'; r.t=tan(m); return r; }
    if(m.includes(M.S)){ r.role='sukun'; return r; }
    if(x.c==='آ'){ r.role='madda'; return r; }
    if(x.c==='ا' && !m && i>0 && n && (n.m.includes(M.S) || (n.c==='ل' && !n.m && cs[i+2] && cs[i+2].m.includes(M.SH)))){ r.role='wasl-silent'; return r; }
    if(!m || m===M.AL){
      const ph = p ? (har(p.m) || (p.m.includes(M.AL)?M.F:'')) : '';
      if(x.c==='ا' && p && tan(p.m)===M.FF){ r.role='silent-alif'; return r; }
      if((x.c==='ا'||x.c==='ى') && ph===M.F){ r.role='madd'; return r; }
      if(x.c==='ى' && m===M.AL){ r.role='madd'; return r; }
      if(x.c==='و' && ph===M.D){ r.role='madd'; return r; }
      if(x.c==='ي' && ph===M.K){ r.role='madd'; return r; }
      if(x.c==='ا'){ r.role='silent-alif'; return r; }
      if(m===M.AL){ r.role='haraka'; r.h=M.F; r.dag=true; return r; }
      r.role='bare'; return r;
    }
    r.role='haraka'; r.h=har(m); r.dag=m.includes(M.AL); return r;
  });
}

// خطوات التهجئة: [{say, show, hl}] — show هو الجزء المتراكم من الكلمة
function spell(word, first=true){
  const w = clean(word), a = analyze(w, first), cs = clusters(w);
  const upto = i => join(cs.slice(0,i+1));
  const steps=[];
  a.forEach((r,i)=>{
    const nm = NAMES[r.c] || r.c;
    const pre = join(cs.slice(0,i));
    switch(r.role){
      case 'hamza': steps.push({say:`همزة ${HNAME[r.h]}`, show:upto(i), hl:i}); break;
      case 'wasl-start': steps.push({say:`همزة وصل ${r.h===M.F?'مفتوحة':'مكسورة'}`, show:(r.h===M.F?'أَ':'إِ'), hl:i}); break;
      case 'wasl-silent': steps.push({say:'همزة وصل لا تُقرأ في الدَّرج', show:'', hl:i, silent:true}); break;
      case 'lam-shamsi': break;
      case 'lam-qamari': steps.push({say:'لام سكون', show:upto(i), hl:i}); break;
      case 'shadda': {
        const hn = r.t ? TNAME[r.t] : (HNAME[r.h]||'');
        steps.push({say:`${nm} شدّة ${hn}`.trim(), show:upto(i), hl:i, note: r.t?`تُقرأ ${r.c}${TSHORT[r.t]}نْ`:''});
        if(r.dag) steps[steps.length-1].say += ' ألف';
        break; }
      case 'madda': steps.push({say:'همزة فتحة ألف', show:upto(i), hl:i}); break;
      case 'tanween': steps.push({say:`${nm} ${TNAME[r.t]}`, show:upto(i), hl:i, note:`تُقرأ ${r.c}${TSHORT[r.t]}نْ`}); break;
      case 'sukun': steps.push({say:`${nm} سكون`, show:upto(i), hl:i}); break;
      case 'madd': { const last=steps[steps.length-1];
        if(last && !last.silent){ last.say += ' ' + (r.c==='ى'?'ألف':nm); last.mEnd=i; last.show=upto(i); }
        else steps.push({say:`${r.c==='ى'?'ألف':nm} مدّ`, show:upto(i), hl:i});
        break; }
      case 'silent-alif': if(i>0 && a[i-1].role==='tanween'){ const l=steps[steps.length-1]; l.show=upto(i); l.mEnd=i; break; } steps.push({say:'ألف لا تُقرأ', show:upto(i), hl:i, silent:true}); break;
      case 'haraka':
        steps.push({say:`${nm} ${HNAME[r.h]}`, show:upto(i), hl:i});
        if(r.dag) steps[steps.length-1].say += ' ألف';
        break;
      default: steps.push({say:nm, show:upto(i), hl:i});
    }
  });
  steps.forEach(st=>{
    const i=st.hl, c=cs[i], role=a[i].role, one=c.c+c.m;
    if(st.silent) st.piece='';
    else if(role==='wasl-start') st.piece=st.show;
    else if(['sukun','lam-qamari','shadda'].includes(role) && i>0){
      let k=i-1; while(k>0 && ['lam-shamsi','wasl-silent','silent-alif'].includes(a[k].role)) k--;
      if(['lam-shamsi','wasl-silent','silent-alif'].includes(a[k].role)){ st.piece=one; if(st.piece===st.show) st.show=''; return; }
      const pv = a[k].role==='wasl-start' ? (a[k].h===M.F?'أَ':'إِ') : (cs[k].c+cs[k].m);
      st.piece = pv + one;
      if(st.mEnd!=null && role==='shadda') st.piece += cs[st.mEnd].c + cs[st.mEnd].m;
    }
    else if(role==='tanween'){ st.piece = c.c + TSHORT[a[i].t] + 'نْ'; st.note=''; }
    else st.piece = one;
    if(st.mEnd!=null && !['sukun','lam-qamari','shadda','tanween'].includes(role)) st.piece += cs[st.mEnd].c + cs[st.mEnd].m;
    if(st.piece===st.show) st.show='';
  });
  return steps;
}

// ملاحظات القراءة درجاً لجملة كاملة
function darjNotes(line){
  const words = clean(line).split(/\s+/).filter(Boolean), notes=[];
  words.forEach((w,wi)=>{
    const a = analyze(w, wi===0);
    a.forEach((r,k)=>{
      if(r.role==='wasl-silent'){
        const sh = a[k+1] && a[k+1].role==='lam-shamsi';
        notes.push(sh?`«${w}»: لا نقرأ الألف ولا اللام، ونشدّد الحرف بعدهما.`:`«${w}»: الألف ${k?'':'في أولها '}همزة وصل لا تُقرأ في وسط الكلام.`);
      } else if(r.role==='lam-shamsi' && !(a[k-1] && a[k-1].role==='wasl-silent')) notes.push(`«${w}»: اللام شمسية لا تُقرأ، والحرف بعدها مشدّد.`);
      else if(r.role==='tanween') notes.push(`«${w}»: فيها تنوين، نقرأ في آخرها نوناً ساكنة.`);
    });
  });
  return [...new Set(notes)];
}

// ===== مولّد الأخطاء الشائعة =====
const MISTAKES = {
  extend:{label:'مدّ الحركة القصيرة', why:'زاد حرف مدّ غير مكتوب. الحركة صوت قصير: لا تجعل الفتحة ألفاً، ولا الكسرة ياءً، ولا الضمة واواً.'},
  shorten:{label:'قصّر المدّ (حذف حرف المدّ)', why:'حرف المدّ مكتوب في الكلمة فيجب أن نمدّ الصوت بمقدار حركتين، ولا نقرأه حركة قصيرة.'},
  change:{label:'غيّر الحركة', why:'قرأ الحرف بحركة غير المكتوبة. انظر: الفتحة فوق الحرف، والكسرة تحته، والضمة واو صغيرة فوقه.'},
  sukunMove:{label:'حرّك الحرف الساكن', why:'الحرف الساكن لا حركة عليه، نقف عليه ونضمّه إلى الحرف الذي قبله.'},
  dropShadda:{label:'ترك الشدّة', why:'الحرف المشدّد حرفان: الأول ساكن والثاني متحرّك، فلا نقرؤه حرفاً واحداً.'},
  shaddaHaraka:{label:'غيّر حركة الحرف المشدّد', why:'انتبه لحركة الحرف المشدّد: فوق الشدّة فتحة، وتحتها كسرة، أو فوقها ضمّة. تغييرها يغيّر المعنى.'},
  readLam:{label:'قرأ اللام الشمسية', why:'بعد اللام الشمسية حرف مشدّد، فاللام لا تُقرأ: نقول «اَلشَّمْسُ» أَشْشَمْسُ.'},
  hideLam:{label:'لم يقرأ اللام القمرية', why:'اللام القمرية عليها سكون وتُقرأ واضحة: اَلْقَمَرُ.'},
  dropTanween:{label:'ترك التنوين', why:'التنوين حركتان، ونقرؤه حركة ثم نوناً ساكنة في آخر الكلمة.'},
};
function mutate(word, type){
  const cs = clusters(clean(word)), a = analyze(clean(word));
  const pick = arr => arr.length ? arr[Math.floor(Math.random()*arr.length)] : null;
  const cp = () => cs.map(x=>({...x}));
  let i, out;
  switch(type){
    case 'extend': {
      i = pick(a.filter((r,k)=>r.role==='haraka' && !r.dag && k<cs.length-1 && !(a[k+1] && ['madd','silent-alif'].includes(a[k+1].role)) && r.c!=='ا').map(r=>r.i));
      if(i==null) return null; out=cp();
      out.splice(i+1,0,{c:{[M.F]:'ا',[M.K]:'ي',[M.D]:'و'}[a[i].h],m:''}); return join(out); }
    case 'shorten': {
      i = pick(a.filter(r=>r.role==='madd' && r.c!=='ى').map(r=>r.i));
      if(i==null) return null; out=cp(); out.splice(i,1); return join(out); }
    case 'change': {
      i = pick(a.filter(r=>r.role==='haraka' && !r.dag).map(r=>r.i));
      if(i==null) return null; out=cp(); const h=a[i].h;
      const to = h===M.F?M.K : h===M.K?M.F : M.F;
      out[i].m = out[i].m.replace(h,to);
      if(a[i+1] && a[i+1].role==='madd') return null;
      return join(out); }
    case 'sukunMove': {
      i = pick(a.filter(r=>r.role==='sukun').map(r=>r.i));
      if(i==null) return null; out=cp(); out[i].m=out[i].m.replace(M.S,M.F); return join(out); }
    case 'dropShadda': {
      i = pick(a.filter(r=>r.role==='shadda' && !r.dag).map(r=>r.i));
      if(i==null) return null; out=cp(); out[i].m=out[i].m.replace(M.SH,'');
      if(a[1] && a[1].role==='lam-shamsi' && i===2) return null;
      return join(out); }
    case 'shaddaHaraka': {
      i = pick(a.filter(r=>r.role==='shadda' && r.h && !r.t && !r.dag).map(r=>r.i));
      if(i==null) return null; out=cp(); const h=a[i].h;
      out[i].m = out[i].m.replace(h, h===M.F?M.K:M.F); return join(out); }
    case 'readLam': {
      if(!(a[1] && a[1].role==='lam-shamsi')) return null;
      out=cp(); out[1].m=M.S; out[2].m=out[2].m.replace(M.SH,''); return join(out); }
    case 'hideLam': {
      if(!(a[1] && a[1].role==='lam-qamari')) return null;
      out=cp(); out[1].m=''; out[2].m=M.SH+out[2].m; return join(out); }
    case 'dropTanween': {
      i = pick(a.filter(r=>r.role==='tanween').map(r=>r.i));
      if(i==null) return null; out=cp(); const t=a[i].t;
      out[i].m=out[i].m.replace(t,TSHORT[t]);
      if(t===M.FF && out[i+1] && out[i+1].c==='ا') out.splice(i+1,1);
      return join(out); }
  }
  return null;
}
// تطبيق خطأ على كلمة واحدة داخل جملة
function mutateLine(line, type){
  const ws = clean(line).split(/\s+/);
  const order = ws.map((_,k)=>k).sort(()=>Math.random()-.5);
  for(const k of order){ const m = mutate(ws[k], type); if(m && m!==ws[k]){ const c=[...ws]; c[k]=m; return {text:c.join(' '), word:ws[k], wrong:m}; } }
  return null;
}
