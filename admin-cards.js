(function(){

const FF="Cairo,Tahoma,Arial,sans-serif",W=1011,H=638,CW=85.6,CH=54,GX=8,GY=4,PART=100;
const X0=(210-(2*CW+GX))/2,Y0=(297-(5*CH+4*GY))/2;
const D=s=>String(s??"").replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776);
const nb=s=>{const m=D(s).match(/(?:19|20)\d{2}|\d{2}/);return m?(m[0].length===2?"20"+m[0]:m[0]):""};
const nz=s=>String(s||"").replace(/\s+/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه");
const iso=d=>new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const fd=d=>d.getDate()+"/"+(d.getMonth()+1)+"/"+d.getFullYear();
const mix=(h,t,f)=>{const n=parseInt(h.slice(1),16),c=[n>>16,n>>8&255,n&255].map(v=>Math.round(v+(t-v)*f));return "rgb("+c.join(",")+")"};
const IS='height:40px;padding:0 10px;border-radius:10px;border:1px solid var(--bd);background:var(--card);color:var(--t1);font:inherit;min-width:0';
const BLOODS=["A+","A-","B+","B-","AB+","AB-","O+","O-"];
const ST={pending:"بانتظار المراجعة",approved:"معتمد",printed:"مطبوع",rejected:"مرفوض"};
const BN={name:"الاسم",level:"المستوى",major:"التخصص"};
const badge=(t,c)=>`<span class="badge" style="background:${c}22;color:${c}">${t}</span>`;
let CFG=null,ITEMS=[],V="req",F={st:"pending",q:""},P={st:"approved",pg:"",mj:"",lv:"",b:"",issue:iso(new Date()),exp:"",expT:0,mark:1},LGK="",LGV=[];
const addY=d=>{const x=new Date(d+"T00:00:00");x.setFullYear(x.getFullYear()+((CFG&&CFG.years)||5));return iso(x)};
const mjOf=k=>CFG.majors.find(m=>m.k===k)||{k,t:k,dept:"",spec:""};
const cd=i=>{const f=i.final||{},m=mjOf(i.major);return{name:f.name||i.name,id:i.sid,program:f.program||i.program,dept:f.dept??m.dept,spec:f.spec??m.spec,level:f.level||i.level,blood:f.blood||i.blood,batch:f.batch||(i.excel&&i.excel.batch)||""}};

/* ===== الرسم ===== */
const loadImg=u=>new Promise(r=>{const i=new Image();i.crossOrigin="anonymous";i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u});
async function fonts(){
  if(!document.getElementById("cf")){const l=document.createElement("link");l.id="cf";l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family=Cairo:wght@500;600;700;800&display=swap";document.head.append(l)}
  try{await Promise.all(["600","700","800"].map(w=>document.fonts.load(w+" 30px Cairo","اختبار")))}catch(e){}
}
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
function fit(x,t,max,size,min,wt){let s=size;for(;;){x.font=wt+" "+s+"px "+FF;if(x.measureText(t).width<=max||s<=min)break;s-=2}}
function circ(x,im,cx,cy){if(!im)return;x.save();x.beginPath();x.arc(cx,cy,64,0,7);x.fillStyle="#fff";x.fill();x.clip();const k=Math.min(112/im.width,112/im.height);x.drawImage(im,cx-im.width*k/2,cy-im.height*k/2,im.width*k,im.height*k);x.restore()}
function draw(c,s,o){
  const x=c.getContext("2d"),cf=o.cfg,dk=mix(cf.color,0,.62);
  c.width=W;c.height=H;x.clearRect(0,0,W,H);x.direction="rtl";x.textAlign="right";
  x.save();rr(x,0,0,W,H,o.print?0:38);x.clip();
  x.fillStyle="#fff";x.fillRect(0,0,W,H);
  if(o.logo){x.globalAlpha=.07;x.drawImage(o.logo,300,190,420,420*o.logo.height/o.logo.width);x.globalAlpha=1}
  const g=x.createLinearGradient(0,0,W,0);g.addColorStop(0,mix(cf.color,255,.5));g.addColorStop(1,cf.color);x.fillStyle=g;x.fillRect(0,0,W,175);
  circ(x,o.logo2,105,88);circ(x,o.logo,W-105,88);
  x.textAlign="center";x.fillStyle=dk;
  [[cf.l1,"700",27,52],[cf.l2,"800",33,100],[cf.l3,"700",29,146]].forEach(([t,w,z,y])=>{if(!t)return;fit(x,t,610,z,16,w);x.fillText(t,W/2,y)});
  x.textAlign="right";x.fillStyle=dk;x.font="800 40px "+FF;x.fillText(s.dept||"",W-45,238);
  const deg=((s.program==="dip"?cf.dip:cf.bsc)+" "+(s.dept||"")+(s.spec?" - "+s.spec:"")).trim();
  const rows=[["الاسم :",s.name,"#111"],["الرقم الجامعي:",s.id,"#C4161C"],["التخصص:",deg,"#111"],["السنة الدراسية:",s.level||"—","#111"],["فصيلة الدم :",s.blood||"—","#C4161C"]];
  let y=302;
  rows.forEach(([l,v,col])=>{x.font="600 27px "+FF;x.fillStyle="#444";x.fillText(l,W-45,y);const rt=W-45-x.measureText(l).width-16;fit(x,v||"",rt-330,32,18,"700");x.fillStyle=col;x.fillText(v||"",rt,y);y+=60});
  const bx=45,by=205,bw=255,bh=345;
  x.save();rr(x,bx,by,bw,bh,o.print?0:22);x.clip();
  if(o.photo){const iw=o.photo.width,ih=o.photo.height,k=Math.max(bw/iw,bh/ih),w=iw*k,h=ih*k;x.drawImage(o.photo,bx-(w-bw)/2,by-(h-bh)*.2,w,h)}
  else{x.fillStyle="#e9ecef";x.fillRect(bx,by,bw,bh);x.fillStyle="#b9bfc5";x.beginPath();x.arc(bx+bw/2,by+bh*.38,bw*.2,0,7);x.fill();x.beginPath();x.ellipse(bx+bw/2,by+bh*.97,bw*.4,bh*.3,0,Math.PI,0);x.fill()}
  x.restore();rr(x,bx,by,bw,bh,o.print?0:22);x.lineWidth=5;x.strokeStyle=mix(cf.color,0,.45);x.stroke();
  x.fillStyle="#ddd";x.fillRect(45,572,W-90,2);
  x.fillStyle="#333";x.font="600 24px "+FF;const t1="تاريخ الإصدار: "+fd(o.issue);x.fillText(t1,W-45,612);
  x.fillText("تاريخ الانتهاء: "+fd(o.expiry),W-45-x.measureText(t1).width-60,612);
  x.restore();
  if(!o.print){rr(x,2,2,W-4,H-4,36);x.lineWidth=4;x.strokeStyle="#cfd8c0";x.stroke()}
}
async function opts(print){
  const k=(CFG.logo||"")+"|"+(CFG.logo2||"");
  if(k!==LGK){LGV=await Promise.all([CFG.logo?loadImg(CFG.logo):null,CFG.logo2?loadImg(CFG.logo2):null]);LGK=k}
  return{cfg:CFG,logo:LGV[0],logo2:LGV[1],issue:new Date(P.issue+"T00:00:00"),expiry:new Date(P.exp+"T00:00:00"),print};
}
const getPhoto=i=>i.photo?loadImg(i.photo):Promise.resolve(null);
const marks=(p,x,y)=>{p.setDrawColor(0);p.setLineWidth(.12);[[x,y,-1,-1],[x+CW,y,1,-1],[x,y+CH,-1,1],[x+CW,y+CH,1,1]].forEach(([a,b,sx,sy])=>{p.line(a+sx*.6,b,a+sx*2.8,b);p.line(a,b+sy*.6,a,b+sy*2.8)})};
const lib=()=>window.jspdf?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";s.onload=ok;s.onerror=()=>no(new Error("تعذّر تحميل مكتبة PDF، تحقق من الإنترنت."));document.head.append(s)});

/* ===== القسم ===== */
const SEC=function(el){
  const q=s=>el.querySelector(s);
  async function load(){
    el.innerHTML='<div class="list"><div class="sk"></div><div class="sk"></div></div>';
    try{const d=await call("adminCardReqList");CFG=d.cfg;ITEMS=d.items}catch(e){el.innerHTML=`<div class="list"><div class="empty">${esc(e.message)}</div></div>`;return}
    if(!P.expT)P.exp=addY(P.issue);
    shell();
  }
  function shell(){
    el.innerHTML='<div class="seg" id="tb"><button data-v="req">الطلبات</button><button data-v="prod">الإنتاج</button><button data-v="cfg">الإعدادات</button></div><div id="bd" style="margin-top:12px"></div>';
    el.querySelectorAll("#tb button").forEach(b=>{b.classList.toggle("on",b.dataset.v===V);b.onclick=()=>{V=b.dataset.v;shell()}});
    ({req:reqView,prod:prodView,cfg:cfgView})[V](q("#bd"));
  }

  /* ---- الطلبات ---- */
  const FL={all:()=>1,pending:i=>i.status==="pending",ok:i=>i.status==="pending"&&i.chk==="ok",diff:i=>i.status==="pending"&&i.chk==="diff",missing:i=>i.status==="pending"&&i.chk==="missing",approved:i=>i.status==="approved",printed:i=>i.status==="printed",rejected:i=>i.status==="rejected"};
  const FN={all:"الكل",pending:"بانتظار المراجعة",ok:"مطابق للإكسل",diff:"يختلف عن الإكسل",missing:"غير موجود/بلا مقارنة",approved:"معتمد",printed:"مطبوع",rejected:"مرفوض"};
  const chkB=i=>i.status!=="pending"?badge(ST[i.status],{approved:"#16a34a",printed:"#64748b",rejected:"#dc2626"}[i.status]):i.chk==="ok"?badge("مطابق","#16a34a"):i.chk==="diff"?badge("يختلف: "+i.bad.map(k=>BN[k]).join("، "),"#d97706"):badge("بلا مقارنة","#2563eb");
  function reqView(b){
    const nOk=ITEMS.filter(FL.ok).length,nPr=ITEMS.filter(i=>i.status==="printed"&&i.photo).length;
    b.innerHTML=`<p class="sub">تصل الطلبات من صفحة الطلب وتُقارن تلقائيًا ببيانات الدفعات في «الطلاب والتفعيل». اعتمد الطلب لتدخل بياناته في الإنتاج.</p>
    <div class="bar" style="flex-wrap:wrap;gap:8px"><select id="rf" style="${IS}">${Object.keys(FN).map(k=>`<option value="${k}" ${k===F.st?"selected":""}>${FN[k]} (${ITEMS.filter(FL[k]).length})</option>`).join("")}</select><input id="rq" placeholder="بحث بالاسم أو الرقم" value="${esc(F.q)}" style="${IS}"><button class="btn sm pri" id="ra" ${nOk?"":"disabled"}>اعتماد كل المطابق (${nOk})</button><button class="btn sm" id="rp" ${nPr?"":"disabled"}>حذف صور المطبوع (${nPr})</button></div>
    <div class="list" id="rl"></div>`;
    const list=()=>{
      const t=D(F.q).trim().toLowerCase(),L=ITEMS.filter(FL[F.st]).filter(i=>!t||(i.name+" "+i.sid).toLowerCase().includes(t));
      b.querySelector("#rl").innerHTML=L.slice(0,200).map(i=>`<div class="rs" data-id="${esc(i.id)}" style="cursor:pointer"><img src="${esc(i.photo||"")}" alt="" style="width:44px;height:58px;object-fit:cover;border-radius:8px;background:#e9ecef" ${i.photo?"":"hidden"}><div class="who"><b>${esc(i.name)}</b><span><bdi>${esc(i.sid)}</bdi> · ${i.program==="dip"?"دبلوم":"بكالريوس"} · ${esc(mjOf(i.major).t)} · ${esc(i.level)} · <bdi>${esc(i.blood)}</bdi></span></div>${chkB(i)}</div>`).join("")||'<div class="empty">لا توجد طلبات.</div>';
      b.querySelectorAll("[data-id]").forEach(r=>r.onclick=()=>review(ITEMS.find(i=>i.id===r.dataset.id)));
    };
    b.querySelector("#rf").onchange=e=>{F.st=e.target.value;list()};
    b.querySelector("#rq").oninput=e=>{F.q=e.target.value;list()};
    b.querySelector("#ra").onclick=async()=>{
      if(!await confirmBox("اعتماد المطابق؟",`سيُعتمد ${nOk} طلبًا تطابقت بياناته مع الإكسل.`,"اعتماد"))return;
      try{const r=await call("adminCardReqBulk",{action:"approve_ok"});toast("اعتُمد "+r.n+" طلبًا");load()}catch(e){toast(e.message,"bad")}
    };
    b.querySelector("#rp").onclick=async()=>{
      if(!await confirmBox("حذف صور المطبوع؟","تُحذف صور الطلبات المطبوعة من التخزين لتوفير المساحة، وتبقى بياناتها.","حذف",true))return;
      try{const r=await call("adminCardReqBulk",{action:"purge"});toast("حُذفت "+r.n+" صورة");load()}catch(e){toast(e.message,"bad")}
    };
    list();
  }
  function review(i){
    const x=i.excel,B=k=>i.bad.includes(k)?" ⚠️":"";
    const cur=i.final||{name:i.name,program:i.program,major:i.major,level:i.level,blood:i.blood};
    const cdp=cur.dept??mjOf(cur.major).dept,csp=cur.spec??mjOf(cur.major).spec;
    const lvO=(p,v)=>(p==="dip"?CFG.lvd:CFG.lvb).map(o=>`<option ${o===v?"selected":""}>${esc(o)}</option>`).join("");
    modal(`<h3>مراجعة الطلب</h3>
    <div style="display:flex;gap:12px;margin-bottom:10px"><img src="${esc(i.photo||"")}" alt="" style="width:110px;height:147px;object-fit:cover;border-radius:12px;background:#e9ecef" ${i.photo?"":"hidden"}>
    <div class="sub" style="flex:1;margin:0">الرقم الجامعي: <bdi><b>${esc(i.sid)}</b></bdi><br>${x?`<b>بيانات الإكسل:</b><br>الاسم: ${esc(x.name||"—")}<br>الدفعة: ${esc(x.batch||"—")} ← المستوى: ${esc(x.level||"—")}<br>القسم: ${esc(x.dept||"—")} · التخصص: ${esc(x.spec||"—")}<br>الدم: ${esc(x.blood||"—")}`:'<span class="bad">الرقم غير موجود في بيانات الدفعات.</span>'}${i.note?`<br>سبب الرفض: ${esc(i.note)}`:""}</div></div>
    <div class="fld"><label>الاسم${B("name")}</label><input id="yn" value="${esc(cur.name)}"></div>
    <div class="fld"><label>البرنامج</label><select id="yg"><option value="bsc" ${cur.program==="bsc"?"selected":""}>بكالريوس</option><option value="dip" ${cur.program==="dip"?"selected":""}>دبلوم</option></select></div>
    <div class="fld"><label>التخصص${B("major")}</label><select id="ym">${CFG.majors.map(m=>`<option value="${esc(m.k)}" ${m.k===cur.major?"selected":""}>${esc(m.t)}</option>`).join("")}</select></div>
    <div class="fld"><label>القسم على البطاقة (نص مخصص)</label><input id="yq" value="${esc(cdp)}"></div>
    <div class="fld"><label>التخصص على البطاقة (نص مخصص، اتركه فارغًا إن لم يوجد)</label><input id="ys" value="${esc(csp)}"></div>
    <div class="fld"><label>المستوى${B("level")}</label><select id="yl">${lvO(cur.program,cur.level)}</select></div>
    <div class="fld"><label>فصيلة الدم</label><select id="yb">${BLOODS.map(o=>`<option ${o===cur.blood?"selected":""}>${o}</option>`).join("")}</select></div>
    <div class="fld"><label>سبب الرفض (عند الرفض فقط)</label><input id="yo" value="${esc(i.note||"")}" placeholder="مثال: الصورة غير واضحة"></div>
    <div class="row"><button class="btn pri" id="ya">اعتماد</button><button class="btn" id="yx" ${x?"":"disabled"}>استخدام بيانات الإكسل</button></div>
    <div class="row"><button class="btn dng" id="yr">رفض</button><button class="btn" id="yp">إعادة للمراجعة</button><button class="btn dng" id="yd">حذف</button><button class="btn" id="yc">إغلاق</button></div>`);
    const g=s=>dlg.querySelector(s);
    g("#yg").onchange=()=>{g("#yl").innerHTML=lvO(g("#yg").value,"")};
    g("#ym").onchange=()=>{const m=mjOf(g("#ym").value);g("#yq").value=m.dept;g("#ys").value=m.spec};
    g("#yx").onclick=()=>{
      if(x.name)g("#yn").value=x.name;
      const m=CFG.majors.find(m=>(x.dept||x.spec)&&nz(m.dept)===nz(x.dept)&&nz(m.spec)===nz(x.spec));if(m)g("#ym").value=m.k;
      if(x.dept||x.spec){g("#yq").value=x.dept;g("#ys").value=x.spec}
      if([...g("#yl").options].some(o=>o.value===x.level))g("#yl").value=x.level;
      if(BLOODS.includes(x.blood))g("#yb").value=x.blood;
    };
    const run=(btn,p,msg)=>busy(btn,async()=>{await call("adminCardReqSave",{id:i.id,...p});dlg.close();toast(msg);load()});
    g("#ya").onclick=e=>run(e.currentTarget,{action:"approve",data:{name:g("#yn").value.trim(),program:g("#yg").value,major:g("#ym").value,level:g("#yl").value,blood:g("#yb").value,dept:g("#yq").value.trim(),spec:g("#ys").value.trim()}},"تم الاعتماد");
    g("#yr").onclick=e=>run(e.currentTarget,{action:"reject",note:g("#yo").value},"تم الرفض");
    g("#yp").onclick=e=>run(e.currentTarget,{action:"reopen"},"أُعيد للمراجعة");
    g("#yd").onclick=async()=>{dlg.close();if(!await confirmBox("حذف الطلب؟","سيُحذف الطلب وصورته نهائيًا.","حذف",true))return;try{await call("adminCardReqDelete",{id:i.id});toast("تم الحذف");load()}catch(e){toast(e.message,"bad")}};
    g("#yc").onclick=()=>dlg.close();
  }

  /* ---- الإنتاج ---- */
  function prodView(b){
    const data=ITEMS.filter(i=>i.final&&(P.st==="all"?1:i.status===P.st)).map(i=>({it:i,c:cd(i)}));
    const U=f=>[...new Set(data.map(f).filter(Boolean))].sort((a,z)=>String(a).localeCompare(String(z),"ar"));
    const L=data.filter(({it,c})=>(!P.pg||c.program===P.pg)&&(!P.mj||it.final.major===P.mj)&&(!P.lv||c.level===P.lv)&&(!P.b||c.batch===P.b))
      .sort((a,z)=>(a.c.dept||"").localeCompare(z.c.dept||"","ar")||(a.c.spec||"").localeCompare(z.c.spec||"","ar")||(a.c.level||"").localeCompare(z.c.level||"","ar")||(a.c.name||"").localeCompare(z.c.name||"","ar"));
    const so=(k,a,ph)=>`<select data-p="${k}" style="${IS};width:100%"><option value="">${ph}</option>${a.map(([v,t])=>`<option value="${esc(v)}" ${v===P[k]?"selected":""}>${esc(t)}</option>`).join("")}</select>`;
    const parts=Math.ceil(L.length/PART);
    b.innerHTML=`<p class="sub">تُرسم البطاقات في جهازك ولا تُخزَّن. كل صفحة A4 فيها 10 بطاقات بمقاس ${CW}×${CH} مم بعد القص، مع علامات قص.</p>
    <div class="fld"><label>الحالة</label><select data-p="st" style="${IS};width:100%"><option value="approved" ${P.st==="approved"?"selected":""}>معتمد (لم يُطبع)</option><option value="printed" ${P.st==="printed"?"selected":""}>مطبوع</option><option value="all" ${P.st==="all"?"selected":""}>الكل</option></select></div>
    <div class="fld"><label>البرنامج</label>${so("pg",[["bsc","بكالريوس"],["dip","دبلوم"]],"الكل")}</div>
    <div class="fld"><label>التخصص</label>${so("mj",CFG.majors.map(m=>[m.k,m.t]),"الكل")}</div>
    <div class="fld"><label>المستوى</label>${so("lv",U(({c})=>c.level).map(v=>[v,v]),"الكل")}</div>
    <div class="fld"><label>الدفعة</label>${so("b",U(({c})=>c.batch).map(v=>[v,v]),"الكل")}</div>
    <div class="fld"><label>تاريخ الإصدار</label><input type="date" data-p="issue" value="${P.issue}" style="${IS};width:100%"></div>
    <div class="fld"><label>تاريخ الانتهاء</label><input type="date" data-p="exp" value="${P.exp}" style="${IS};width:100%"></div>
    <div class="sub"><b>${L.length}</b> بطاقة · ${Math.ceil(L.length/10)} صفحة A4</div>
    <canvas id="kv" style="width:100%;border-radius:14px;border:1px solid var(--bd);background:#fff;margin:8px 0" ${L.length?"":"hidden"}></canvas>
    <label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="km" ${P.mark?"checked":""}> تعليم الطلبات كـ«مطبوع» بعد إنشاء الملف</label>
    <div id="kp">${Array.from({length:parts},(_,k)=>`<div class="rs" style="padding:8px 0"><div class="who"><b>الجزء ${k+1}</b><span>البطاقات ${k*PART+1} – ${Math.min(L.length,(k+1)*PART)}</span></div><button class="btn sm pri" data-pt="${k}">إنشاء PDF</button></div>`).join("")||'<div class="empty">لا توجد بطاقات معتمدة في هذه الفئة.</div>'}</div><div class="sub" id="kst"></div>`;
    b.querySelectorAll("[data-p]").forEach(s=>s.onchange=()=>{P[s.dataset.p]=s.value;if(s.dataset.p==="issue"&&!P.expT)P.exp=addY(s.value);if(s.dataset.p==="exp")P.expT=1;prodView(b)});
    b.querySelector("#km").onchange=e=>{P.mark=e.target.checked?1:0};
    b.querySelectorAll("[data-pt]").forEach(x=>x.onclick=()=>gen(L.slice(+x.dataset.pt*PART,(+x.dataset.pt+1)*PART),+x.dataset.pt+1,x,b));
    if(L.length)fonts().then(async()=>{const c=b.querySelector("#kv");if(c)draw(c,L[0].c,{...await opts(false),photo:await getPhoto(L[0].it)})});
  }
  async function gen(list,k,btn,b){
    await busy(btn,async()=>{
      await Promise.all([lib(),fonts()]);
      const{jsPDF}=window.jspdf,pdf=new jsPDF({unit:"mm",format:"a4"}),c=document.createElement("canvas"),O=await opts(true),st=b.querySelector("#kst");
      let miss=0;
      for(let n=0;n<list.length;n++){
        if(n&&n%10===0)pdf.addPage();
        const pos=n%10,x=X0+(pos%2)*(CW+GX),y=Y0+Math.floor(pos/2)*(CH+GY),ph=await getPhoto(list[n].it);
        if(list[n].it.photo&&!ph)miss++;
        draw(c,list[n].c,{...O,photo:ph});
        pdf.addImage(c.toDataURL("image/jpeg",.92),"JPEG",x,y,CW,CH);marks(pdf,x,y);
        if(n%5===4){st.textContent="جارٍ الإنشاء... "+(n+1)+" / "+list.length;await new Promise(r=>setTimeout(r))}
      }
      pdf.save("student-cards-part-"+k+".pdf");st.textContent="";
      if(miss)toast("تعذّر تحميل "+miss+" صورة. حدّث الصفحة وأعد المحاولة.","bad");else toast("تم إنشاء الجزء "+k);
      if(P.mark&&!miss){try{await call("adminCardReqBulk",{action:"printed",ids:list.map(x=>x.it.id)});load()}catch(e){toast(e.message,"bad")}}
    });
  }

  /* ---- الإعدادات ---- */
  function cfgView(b){
    const c=JSON.parse(JSON.stringify(CFG)),T=(k,l,m)=>`<div class="fld"><label>${l}</label><input data-c="${k}" value="${esc(c[k]||"")}" maxlength="${m||80}"></div>`;
    const lvr=()=>c.levels.map((x,i)=>`<div style="display:flex;gap:6px;margin-bottom:6px"><input data-lb="${i}" placeholder="الدفعة" value="${esc(x.b)}" style="flex:0 0 90px"><input data-ll="${i}" placeholder="المستوى" value="${esc(x.l)}" style="flex:1"><button class="btn sm dng" data-ld="${i}">×</button></div>`).join("");
    const mjr=()=>c.majors.map((m,i)=>`<div style="border:1px solid var(--bd);border-radius:10px;padding:8px;margin-bottom:6px"><div style="display:flex;gap:6px;margin-bottom:6px"><input data-mk="${i}" placeholder="مفتاح إنجليزي" value="${esc(m.k)}" dir="ltr" style="flex:0 0 120px"><input data-mt="${i}" placeholder="الاسم في الاستمارة" value="${esc(m.t)}" style="flex:1"><button class="btn sm dng" data-md="${i}">×</button></div><div style="display:flex;gap:6px"><input data-mdp="${i}" placeholder="القسم على البطاقة" value="${esc(m.dept)}" style="flex:1"><input data-msp="${i}" placeholder="التخصص (اختياري)" value="${esc(m.spec)}" style="flex:1"></div></div>`).join("");
    const lg=(k,l)=>`<div class="fld"><label>${l}</label><div style="display:flex;gap:10px;align-items:center"><img id="im-${k}" alt="" style="width:64px;height:64px;object-fit:contain;border:1px solid var(--bd);border-radius:12px;background:#fff" ${c[k]?`src="${esc(c[k])}"`:"hidden"}><label class="btn" style="cursor:pointer">رفع<input type="file" data-lg="${k}" accept="image/*" hidden></label></div></div>`;
    b.innerHTML=`${T("l1","السطر الأول (الوزارة)")}${T("l2","السطر الثاني (العمادة)")}${T("l3","السطر الثالث (الكلية)")}${T("bsc","كلمة البكالريوس على البطاقة",30)}${T("dip","كلمة الدبلوم على البطاقة",30)}
    <div class="fld"><label>لون البطاقة</label><input data-c="color" type="color" value="${esc(c.color)}" style="${IS};width:100%;padding:2px"></div>
    <div class="fld"><label>مدة الصلاحية (سنوات)</label><input data-c="years" type="number" min="1" max="15" value="${c.years}"></div>
    ${lg("logo","شعار الجامعة (يمين البطاقة، PNG شفاف يُفضَّل)")}${lg("logo2","شعار وزارة التعليم العالي (يسار البطاقة)")}
    <div class="fld"><label>مستويات البكالريوس (افصل بفاصلة)</label><input data-cl="lvb" value="${esc(c.lvb.join("، "))}"></div>
    <div class="fld"><label>مستويات الدبلوم (افصل بفاصلة)</label><input data-cl="lvd" value="${esc(c.lvd.join("، "))}"></div>
    <div class="fld"><label>التخصصات (الاستمارة ← ما يُكتب على البطاقة)</label><div id="cm">${mjr()}</div><button class="btn sm" id="cma">+ تخصص</button></div>
    <div class="fld"><label>المستوى حسب الدفعة (للمقارنة مع الإكسل)</label><div id="cl">${lvr()}</div><button class="btn sm" id="cla">+ دفعة</button></div>
    <div class="row"><button class="btn pri" id="cs">حفظ</button></div>`;
    const g=s=>b.querySelector(s),rl=()=>{g("#cl").innerHTML=lvr()},rm=()=>{g("#cm").innerHTML=mjr()};
    b.oninput=e=>{const d=e.target.dataset,v=e.target.value;
      if(d.c)c[d.c]=e.target.type==="number"?+v:v;
      else if(d.cl)c[d.cl]=v.split(/[,،]/).map(s=>s.trim()).filter(Boolean);
      else if(d.lb!==undefined)c.levels[+d.lb].b=v;else if(d.ll!==undefined)c.levels[+d.ll].l=v;
      else if(d.mk!==undefined)c.majors[+d.mk].k=v;else if(d.mt!==undefined)c.majors[+d.mt].t=v;
      else if(d.mdp!==undefined)c.majors[+d.mdp].dept=v;else if(d.msp!==undefined)c.majors[+d.msp].spec=v};
    b.onclick=e=>{
      const t=e.target.closest("[data-ld],[data-md],#cla,#cma");if(!t)return;
      if(t.dataset.ld!==undefined){c.levels.splice(+t.dataset.ld,1);rl()}
      else if(t.dataset.md!==undefined){c.majors.splice(+t.dataset.md,1);rm()}
      else if(t.id==="cla"){c.levels.push({b:"",l:""});rl()}
      else{c.majors.push({k:"",t:"",dept:"",spec:""});rm()}
    };
    b.onchange=async e=>{
      const k=e.target.dataset.lg;if(!k)return;const f=e.target.files[0];e.target.value="";if(!f)return;
      try{
        const im=await new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(f);i.onload=()=>ok(i);i.onerror=()=>no(new Error("تعذّرت قراءة الصورة."));i.src=u});
        const s=Math.min(1,512/Math.max(im.width,im.height)),cv=document.createElement("canvas");cv.width=Math.round(im.width*s);cv.height=Math.round(im.height*s);cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height);
        const r=await call("siteImgUpload",{data:cv.toDataURL("image/png"),kind:"logo"});c[k]=r.url;const p=g("#im-"+k);p.src=r.url;p.hidden=false;toast("رُفع الشعار");
      }catch(err){toast(err.message,"bad")}
    };
    g("#cs").onclick=e=>busy(e.currentTarget,async()=>{
      c.levels=c.levels.filter(x=>nb(x.b)&&x.l.trim()).map(x=>({b:nb(x.b),l:x.l.trim()}));
      c.majors=c.majors.filter(m=>m.k&&m.t);
      await call("adminCardCfgSave",{cfg:c});P.expT=0;toast("حُفظت الإعدادات");load();
    });
  }
  load();
};
if(typeof CESS_SEC!=="undefined")CESS_SEC.cards=SEC;
function openCards(){
  const old=document.getElementById("kov");if(old)old.remove();
  const o=document.createElement("div");o.id="kov";
  o.style.cssText="position:fixed;inset:0;z-index:999;background:var(--bg,var(--card,#fff));color:var(--t1,inherit);overflow:auto;padding:16px";
  o.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><h3>🪪 بطاقات الطلاب</h3><button class="btn sm" id="kcx">إغلاق</button></div><div id="kbx"></div>';
  document.body.append(o);
  o.querySelector("#kcx").onclick=()=>o.remove();
  SEC(o.querySelector("#kbx"));
}
function addBtn(){
  const a=document.getElementById("add");
  if(!a||document.getElementById("kcb"))return;
  a.insertAdjacentHTML("beforebegin",'<button class="btn" id="kcb">🪪 بطاقات</button>');
  document.getElementById("kcb").onclick=openCards;
}
addBtn();
new MutationObserver(addBtn).observe(document.body,{childList:true,subtree:true});
})();
