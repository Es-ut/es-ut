(function(){
const N=s=>String(s??"").replace(/[\u200e\u200f\ufeff\u00a0]/g," ").replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).replace(/\s+/g," ").trim();
const H=s=>N(s).toLowerCase().replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/ئ/g,"ي").replace(/ؤ/g,"و").replace(/ء/g,"").replace(/[\u064B-\u065F\u0640]/g,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
const cv=v=>v==null?"":N(typeof v==="number"?String(v):v);
const idv=v=>{const s=cv(v).replace(/\.0+$/,"").replace(/[\s\-_/.,']/g,"");return /^\d{4,15}$/.test(s)?s:""};
const WD=s=>s.split(" ").filter(w=>w.length>=2);
const isName=s=>/^[\p{L}\u0640 .'\-]+$/u.test(s)&&WD(s).length>=2&&s.length<=80;
const isWord=s=>/^[\p{L}\u0640.'\-]{2,25}$/u.test(s);
const SY={
 id:["الرقم الجامعي","رقم جامعي","الرقم الاكاديمي","رقم اكاديمي","رقم الطالب","رقم القيد","رقم التسجيل","رقم الجلوس","الرقم","رقم","كود الطالب","student id","student number","student no","studentid","id","reg no","registration no","matric","index no","no"],
 name:["الاسم","اسم الطالب","الاسم الكامل","الاسم الرباعي","اسم","اسم الدارس","name","full name","student name","fullname"],
 batch:["الدفعه","دفعه","batch","cohort","year","intake","سنه القبول","سنه الالتحاق"],
 dept:["القسم","قسم","الكليه","كليه","department","dept","faculty","major","البرنامج"],
 spec:["التخصص","تخصص","المسار","الشعبه","specialization","specialisation","track","branch"],
 email:["البريد","البريد الجامعي","البريد الالكتروني","الايميل","ايميل","email","e mail","mail"]};
Object.keys(SY).forEach(k=>SY[k]=SY[k].map(H));
const hit=(c,k)=>{const h=H(c);if(!h)return 0;let b=0;for(const s of SY[k]){if(h===s)return 3;if(s.length>=4&&(" "+h+" ").includes(" "+s+" "))b=2}return b};
const dk=s=>H(s).split(" ").map(w=>w.replace(/^ال/,"")).filter(w=>w&&!["هندسه","قسم","تخصص","كليه","في"].includes(w)).join(" ");
const same=(a,b)=>{if(!a||!b)return false;if(a===b)return true;const A=a.split(" "),B=b.split(" ");
  const sub=(x,y)=>x.every(w=>y.some(v=>v===w||(Math.min(v.length,w.length)>=3&&(v.startsWith(w)||w.startsWith(v)))));return sub(A,B)||sub(B,A)};
const catHit=(cat,x)=>{const k=dk(x);return !!k&&cat.some(c=>same(c.k||dk(c.name),k))};
function findHeader(R){
  let best=-1,bs=0;
  for(let r=0;r<Math.min(R.length,40);r++){
    const used=new Set();let sc=0;
    R[r].forEach(c=>{for(const k of Object.keys(SY)){if(used.has(k))continue;const v=hit(c,k);if(v){used.add(k);sc+=v;break}}});
    if(sc>bs&&(used.has("id")||used.has("name"))){bs=sc;best=r}
  }
  return bs>=3?best:-1;
}
function analyze(rows,cat,hint){
  cat=cat||[];
  const R=rows.map(r=>(r||[]).map(cv)),hdr=findHeader(R),hd=hdr>=0?R[hdr]:[];
  const data=R.slice(hdr+1).filter(r=>r.some(Boolean)).slice(0,600);
  const W=Math.max(0,...R.slice(0,80).map(r=>r.length));
  const info=[];
  for(let j=0;j<W;j++){
    const v=data.map(r=>r[j]||"").filter(Boolean).slice(0,300),n=v.length,hk={};
    for(const k of Object.keys(SY))hk[k]=hit(hd[j],k);
    const ids=v.map(idv).filter(Boolean),lens={};ids.forEach(x=>lens[x.length]=(lens[x.length]||0)+1);
    info.push({j,n,hk,ml:ids.length?+Object.entries(lens).sort((a,b)=>b[1]-a[1])[0][0]:0,sm:n?v.filter(x=>/^\d{1,3}$/.test(x)).length/n:0,idR:n?ids.length/n:0,uq:ids.length?new Set(ids).size/ids.length:0,lc:ids.length?Math.max(...Object.values(lens))/ids.length:0,
      nmR:n?v.filter(isName).length/n:0,wdR:n?v.filter(isWord).length/n:0,yrR:n?v.filter(x=>/^(19|20)\d{2}$/.test(x)).length/n:0,
      cat:n?v.filter(x=>catHit(cat,x)).length/n:0,
      phone:ids.length>0&&ids.filter(x=>/^(09|2499|2491|9\d{8}$)/.test(x)).length/ids.length>.6,
      money:/مبلغ|رسوم|amount|fee|receipt|ايصال|سداد|مدفوع|متبق|balance|total|تاريخ|date/.test(H(hd[j]))});
  }
  const used=new Set(),take=(f,sc)=>{const x=info.filter(i=>!used.has(i.j)&&f(i)).sort((a,b)=>sc(b)-sc(a))[0];if(x){used.add(x.j);return x.j}return -1};
  const id=take(i=>i.idR>=.5&&!i.money&&(i.hk.id>0||i.ml>=5),i=>i.hk.id*3+i.idR*4+i.uq+i.lc*1.5-(i.phone?4:0));
  let name=take(i=>i.nmR>=.5&&!i.money&&!i.hk.dept&&!i.hk.spec&&i.cat<.5,i=>i.hk.name*3+i.nmR*4),parts=null;
  if(name<0){
    const ph=info.filter(i=>!used.has(i.j)&&/(الاول|الثاني|الثالث|الرابع|الاب|الجد|اللقب|first|second|third|fourth|middle|last|family)/.test(H(hd[i.j]))&&i.wdR>=.5).map(i=>i.j);
    if(ph.length>=2)parts=ph;
    else{const runs=[];let cur=[];info.forEach(i=>{if(!used.has(i.j)&&i.wdR>=.7&&!i.money&&!i.hk.dept&&!i.hk.spec&&i.cat<.5)cur.push(i.j);else{if(cur.length>=2)runs.push(cur);cur=[]}});if(cur.length>=2)runs.push(cur);runs.sort((a,b)=>b.length-a.length);if(runs[0])parts=runs[0].slice(0,5)}
    if(parts)parts.forEach(j=>used.add(j));
  }else used.add(name);
  const batch=take(i=>!i.money&&((i.hk.batch&&(i.yrR>=.5||i.sm>=.5))||i.yrR>=.6),i=>i.hk.batch*3+i.yrR*3);
  const dept=take(i=>!i.money&&(i.hk.dept||i.cat>=.5),i=>i.hk.dept*3+i.cat*3);
  const spec=take(i=>!i.money&&i.hk.spec,i=>i.hk.spec*3);
  const email=take(i=>i.hk.email,i=>i.hk.email*3);
  const h=N((hint&&hint.sheet)||"")+" "+N((hint&&hint.file)||"");
  const fb={batch:"",dept:""};
  const m=h.match(/(?:دفعة|دفعه|batch)\s*(\d{1,4})/i)||h.match(/\b((?:19|20)\d{2})\b/);if(m)fb.batch=m[1];
  const dd=cat.filter(c=>!c.parent).find(c=>catHit([c],h)&&h.includes(c.name.replace(/^ال/,"").split(" ").pop()));if(dd)fb.dept=dd.name;
  return{hdr,hd,W,map:{id,name:parts?-2:name,parts,batch,dept,spec,email},fb};
}
function extract(rows,a,fb){
  const R=rows.map(r=>(r||[]).map(cv)),M=a.map,out=new Map(),bad=[];let dup=0;
  for(const r of R.slice(a.hdr+1)){
    if(!r.some(Boolean))continue;
    const id=M.id>=0?idv(r[M.id]):"";
    if(!id){if(!/مجموع|اجمالي|الاجمالي|total|sum/i.test(r.join(" ")))bad.push(r.filter(Boolean).slice(0,2).join(" | ").slice(0,30));continue}
    const name=M.name===-2&&M.parts?M.parts.map(j=>r[j]).filter(Boolean).join(" "):(M.name>=0?r[M.name]:"");
    const g=k=>M[k]>=0?r[M[k]]:"";
    const rec={student_id:id,full_name:(name||"").replace(/[\d]+/g," ").replace(/\s+/g," ").trim(),batch:g("batch").replace(/\.0+$/,""),dept:g("dept"),spec:g("spec"),email:g("email")};
    const o=out.get(id);
    if(o){dup++;for(const k in rec)if(!o[k]&&rec[k])o[k]=rec[k]}else out.set(id,rec);
  }
  const ok=[...out.values()];
  ok.forEach(x=>{if(!x.batch&&fb&&fb.batch)x.batch=fb.batch;if(!x.dept&&fb&&fb.dept)x.dept=fb.dept});
  return{ok,bad,dup};
}
if(typeof document==="undefined"||!document.getElementById("add"))return;

/* ===== الواجهة ===== */
const SJ="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
let ld=null,CAT=[],SH=[],D1="",D2="";
const lib=()=>window.XLSX?Promise.resolve():(ld=ld||new Promise((ok,no)=>{const s=document.createElement("script");s.src=SJ;s.onload=ok;s.onerror=()=>{ld=null;no(new Error("تعذّر تحميل قارئ Excel، تحقق من الإنترنت."))};document.head.append(s)}));
const loadCat=async()=>{try{CAT=(await call("deptList")).items.map(c=>({...c,k:dk(c.name)}))}catch(e){CAT=[]}};
const SE='style="flex:1;min-width:0;height:40px;border-radius:10px;border:1px solid var(--bd);background:var(--card);color:var(--t1);padding:0 8px"';
const col=i=>{let s="",n=i+1;while(n>0){s=String.fromCharCode(65+(n-1)%26)+s;n=Math.floor((n-1)/26)}return s};
const ex=s=>extract(s.rows,s,s.fb);
function build(){
  const all=new Map();
  SH.filter(s=>s.use).forEach(s=>ex(s).ok.forEach(x=>{const o=all.get(x.student_id);if(o){for(const k in x)if(!o[k]&&x[k])o[k]=x[k]}else all.set(x.student_id,{...x})}));
  const rows=[...all.values()].map(x=>({...x,batch:x.batch||D1.trim(),dept:x.dept||D2}));
  return{rows,nn:rows.filter(x=>!x.full_name).length};
}
function open(){
  SH=[];D1="";D2="";
  modal(`<h3>رفع ملف Excel</h3><p class="sub">ارفع الملف كما هو (xlsx أو xls أو csv)، حتى لو كان ملف سداد أو فيه عناوين فوق الجدول أو أسماء مجزأة على عدة أعمدة. نقرأ الرقم الجامعي والاسم والدفعة والقسم تلقائيًا، وتراجع النتيجة قبل الإضافة.</p>
  <label class="btn pri" style="width:100%;height:52px;cursor:pointer">اختيار ملف أو أكثر<input type="file" id="ixf" accept=".xlsx,.xls,.csv,.ods" multiple hidden></label>
  <div class="sub" id="ixs" style="margin-top:10px"></div><div id="ixm"></div>`);
  $("#ixf").onchange=read;
  dlg.onchange=e=>{
    const t=e.target;
    if(t.dataset.u!==undefined){SH[+t.dataset.u].use=t.checked;return draw()}
    if(t.id==="ixd2"){D2=t.value;return}
    if(t.id==="ixok"){$("#ixg").disabled=!t.checked;return}
    if(t.dataset.k){
      const s=SH[+t.dataset.i],v=+t.value;
      if(t.dataset.k==="name"){s.map.name=v;s.map.parts=v===-2?s.auto:null}else s.map[t.dataset.k]=v;
      draw();
    }
  };
  dlg.oninput=e=>{if(e.target.id==="ixd1")D1=e.target.value};
}
async function read(e){
  const fs=[...e.target.files];e.target.value="";if(!fs.length)return;
  const st=$("#ixs");st.textContent="جارٍ قراءة الملف...";SH=[];$("#ixm").innerHTML="";
  try{
    await lib();await loadCat();
    for(const f of fs){
      if(f.size>10e6){toast(f.name+": أكبر من 10 ميجابايت.","bad");continue}
      const buf=await f.arrayBuffer();let wb;
      if(/\.csv$/i.test(f.name)){let t=new TextDecoder("utf-8").decode(buf);if(t.includes("\ufffd"))t=new TextDecoder("windows-1256").decode(buf);wb=XLSX.read(t,{type:"string"})}
      else wb=XLSX.read(buf,{type:"array"});
      for(const n of wb.SheetNames){
        const rows=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:"",blankrows:false});
        if(rows.length<2)continue;
        const a=analyze(rows,CAT,{sheet:n,file:f.name}),s={file:f.name,name:n,rows,...a,auto:a.map.parts?a.map.parts.slice():null};
        s.use=ex(s).ok.length>0;SH.push(s);
      }
    }
    st.textContent=SH.length?`قُرئت ${SH.length} ورقة. راجع الأعمدة المكتشفة ثم اضغط إضافة.`:"لم نجد بيانات في الملف.";
    draw();
  }catch(err){st.textContent="";toast(err.message||"تعذّرت قراءة الملف.","bad")}
}
function draw(){
  const box=$("#ixm");if(!SH.length){box.innerHTML="";return}
  const B=build(),cards=SH.map((s,i)=>{
    const r=ex(s),nn=r.ok.filter(x=>!x.full_name).length;
    const opt=(sel,x2)=>`<option value="-1">— لا شيء —</option>${x2||""}`+Array.from({length:s.W},(_,j)=>`<option value="${j}" ${sel===j?"selected":""}>${col(j)}${s.hd[j]?": "+esc(String(s.hd[j]).slice(0,20)):""}</option>`).join("");
    const f=(k,l,x2)=>`<div style="display:flex;gap:8px;align-items:center;margin:6px 0"><span style="width:86px;font-size:12.5px">${l}</span><select data-i="${i}" data-k="${k}" ${SE}>${opt(s.map[k],x2)}</select></div>`;
    return `<div class="list" style="padding:12px;margin:10px 0"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-u="${i}" ${s.use?"checked":""} style="width:18px;height:18px"><b style="flex:1;overflow-wrap:anywhere">${esc(s.file)} — ${esc(s.name)}</b><span class="badge ${r.ok.length?"ok":"gray"}">${r.ok.length}</span></label>
    ${f("id","الرقم الجامعي")}${f("name","الاسم",s.auto?`<option value="-2" ${s.map.name===-2?"selected":""}>دمج أعمدة الاسم تلقائيًا</option>`:"")}${f("batch","الدفعة")}${f("dept","القسم")}${f("spec","التخصص")}
    <div class="sub" style="margin:6px 0">${nn?`<span class="bad">⚠️ ${nn} بلا اسم</span> · `:""}${r.dup?`مكرر دُمج: ${r.dup} · `:""}${r.bad.length?`رُفض ${r.bad.length} صف بلا رقم جامعي صالح`:""}${s.fb.batch&&s.map.batch<0?` · الدفعة من اسم الورقة أو الملف: ${esc(s.fb.batch)}`:""}</div>
    ${r.ok.length?`<table class="pvt"><tr><th>الرقم</th><th>الاسم</th><th>الدفعة</th><th>القسم</th></tr>${r.ok.slice(0,4).map(x=>`<tr><td dir="ltr">${esc(x.student_id)}</td><td>${esc(x.full_name)}</td><td>${esc(x.batch)}</td><td>${esc(x.dept)}</td></tr>`).join("")}</table>`:""}</div>`;
  }).join("");
  box.innerHTML=cards+`<div class="fld"><label>دفعة افتراضية لمن لا دفعة له (اختياري)</label><input id="ixd1" placeholder="مثال: 2022" value="${esc(D1)}"></div>
  <div class="fld"><label>قسم افتراضي لمن لا قسم له (اختياري)</label><select id="ixd2" style="width:100%;height:40px;border-radius:10px;border:1px solid var(--bd);background:var(--card);color:var(--t1);padding:0 8px"><option value="">— بدون —</option>${CAT.filter(c=>!c.parent).map(c=>`<option ${c.name===D2?"selected":""}>${esc(c.name)}</option>`).join("")}</select></div>
  ${B.nn?`<label style="display:flex;gap:10px;align-items:center;margin:8px 0;color:var(--bad)"><input type="checkbox" id="ixok" style="width:18px;height:18px"> أوافق على إضافة ${B.nn} طالبًا بلا اسم (أو اختر عمود الاسم الصحيح أعلاه)</label>`:""}
  <div class="row"><button class="btn pri" id="ixg" ${B.rows.length&&!B.nn?"":"disabled"}>${B.rows.length?`إضافة ${B.rows.length} طالب`:"لا طلاب للإضافة"}</button><button class="btn" id="ixx">إغلاق</button></div>`;
  $("#ixx").onclick=()=>dlg.close();
  $("#ixg").onclick=run;
}
async function run(){
  const B=build(),rows=B.rows,tag=new Date().toISOString().slice(0,16).replace("T"," ")+" · "+(SH[0]?SH[0].file:"ملف").slice(0,30);
  modal(`<h3>جارٍ الإضافة...</h3><div class="sub" id="ixp">0 / ${rows.length}</div>`);
  let a=0,u=0,k=0,err=null;
  try{for(let i=0;i<rows.length;i+=150){const d=await call("adminAddStudents",{rows:rows.slice(i,i+150),tag});a+=d.added;u+=d.updated;k+=d.skipped;const p=$("#ixp");if(p)p.textContent=Math.min(i+150,rows.length)+" / "+rows.length}}catch(e){err=e}
  await load(true);
  modal(`<h3>${err?"توقف الاستيراد ⚠️":"تم الاستيراد ✅"}</h3><p class="sub">أُضيف <b>${a}</b> · حُدّث <b>${u}</b>${k?` · موجود دون تغيير ${k}`:""}${err?"<br>سبب التوقف: "+esc(err.message):""}</p><div class="row"><button class="btn dng" id="ixu">تراجع عن هذا الاستيراد</button><button class="btn pri" id="ixc">تم</button></div><p class="sub">التراجع يحذف من أُضيفوا في هذه المرة فقط (لا يمس من كانوا موجودين، ولا من فُعِّلت حساباتهم).</p>`);
  $("#ixc").onclick=()=>dlg.close();
  $("#ixu").onclick=e=>busy(e.currentTarget,async()=>{const d=await call("adminImportUndo",{tag});dlg.close();toast("حُذف "+d.deleted+(d.skipped?" · تجاوزنا "+d.skipped+" لديهم حسابات":""));await load(true)});
}
document.getElementById("add").insertAdjacentHTML("beforebegin",'<button class="btn pri" id="ixb">📥 رفع Excel</button>');
document.getElementById("ixb").onclick=open;
(typeof window!=="undefined"?window:globalThis).CessSmart={analyze,extract};
})();
