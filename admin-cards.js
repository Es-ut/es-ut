(function(){
if(!document.getElementById("add"))return;
const LB={jspdf:"https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",JSZip:"https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js",XLSX:"https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"};
const lib=g=>window[g]?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement("script");s.src=LB[g];s.onload=ok;s.onerror=()=>no(new Error("تعذّر تحميل مكتبة مطلوبة، تحقق من الإنترنت."));document.head.append(s)});
const D=s=>String(s??"").replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776);
const nb=s=>{const m=D(s).match(/(?:19|20)\d{2}|\d{2}/);return m?(m[0].length===2?"20"+m[0]:m[0]):""};
const lvl=(c,b)=>{const k=nb(b),x=(c.levels||[]).find(y=>nb(y.b)===k);return x&&k?x.l:""};
const fd=d=>d.getDate()+"/"+(d.getMonth()+1)+"/"+d.getFullYear();
const iso=d=>new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const bl=s=>{const x=D(s).toUpperCase().replace(/\s+/g,"").replace(/\+VE|POSITIVE|POS|موجب/g,"+").replace(/-VE|NEGATIVE|NEG|سالب/g,"-");const m=x.match(/^(AB|A|B|O)([+-])$/)||x.match(/^([+-])(AB|A|B|O)$/);return m?(/[+-]/.test(m[1])?m[2]+m[1]:m[1]+m[2]):""};
const mix=(h,t,f)=>{const n=parseInt(h.slice(1),16),c=[n>>16,n>>8&255,n&255].map(v=>Math.round(v+(t-v)*f));return "rgb("+c.join(",")+")"};
const FF="Cairo,Tahoma,Arial,sans-serif",W=1011,H=638,PS=80;
const loadImg=u=>new Promise(r=>{const i=new Image();i.crossOrigin="anonymous";i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u});
async function fonts(){
  if(!document.getElementById("cf")){const l=document.createElement("link");l.id="cf";l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family=Cairo:wght@500;600;700;800&display=swap";document.head.append(l)}
  try{await Promise.all(["600","700","800"].map(w=>document.fonts.load(w+" 30px Cairo","اختبار")))}catch(e){}
}
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
function fit(x,t,max,size,min,wt){let s=size;for(;;){x.font=wt+" "+s+"px "+FF;if(x.measureText(t).width<=max||s<=min)break;s-=2}return s}
function draw(c,st,o){
  const x=c.getContext("2d"),cf=o.cfg,dark=mix(cf.color,0,.62);
  c.width=W;c.height=H;x.clearRect(0,0,W,H);x.direction="rtl";x.textAlign="right";
  x.save();rr(x,0,0,W,H,38);x.clip();
  x.fillStyle="#fff";x.fillRect(0,0,W,H);
  if(o.logo){x.globalAlpha=.07;x.drawImage(o.logo,300,170,420,420*o.logo.height/o.logo.width);x.globalAlpha=1}
  const g=x.createLinearGradient(0,0,W,0);g.addColorStop(0,mix(cf.color,255,.5));g.addColorStop(1,cf.color);x.fillStyle=g;x.fillRect(0,0,W,175);
  x.save();x.beginPath();x.arc(W-105,88,64,0,7);x.fillStyle="#fff";x.fill();x.clip();
  if(o.logo){const k=Math.min(112/o.logo.width,112/o.logo.height);x.drawImage(o.logo,W-105-o.logo.width*k/2,88-o.logo.height*k/2,o.logo.width*k,o.logo.height*k)}
  x.restore();
  x.fillStyle=dark;x.font="600 29px "+FF;x.fillText(cf.line1||"",W-190,76);x.font="800 37px "+FF;x.fillText(cf.line2||"",W-190,128);
  x.fillStyle=dark;x.font="800 40px "+FF;x.fillText(st.dept||"",W-45,238);
  const deg=((cf.degree||"")+" "+(st.dept||"")+(st.spec?" - "+st.spec:"")).trim();
  const rows=[["الاسم :",st.name,"#111"],["الرقم الجامعي:",st.id,"#C4161C"],["التخصص:",deg,"#111"],["السنة الدراسية:",lvl(cf,st.batch)||"—","#111"],["فصيلة الدم :",st.blood||"—","#C4161C"]];
  let y=302;
  rows.forEach(([l,v,col])=>{
    x.font="600 27px "+FF;x.fillStyle="#444";x.fillText(l,W-45,y);
    const rt=W-45-x.measureText(l).width-16;fit(x,v||"",rt-330,32,18,"700");x.fillStyle=col;x.fillText(v||"",rt,y);y+=60;
  });
  const bx=45,by=205,bw=255,bh=345;
  x.save();rr(x,bx,by,bw,bh,22);x.clip();
  if(o.photo){const iw=o.photo.width,ih=o.photo.height,k=Math.max(bw/iw,bh/ih),w=iw*k,h=ih*k;x.drawImage(o.photo,bx-(w-bw)/2,by-(h-bh)*.2,w,h)}
  else{x.fillStyle="#e9ecef";x.fillRect(bx,by,bw,bh);x.fillStyle="#b9bfc5";x.beginPath();x.arc(bx+bw/2,by+bh*.38,bw*.2,0,7);x.fill();x.beginPath();x.ellipse(bx+bw/2,by+bh*.97,bw*.4,bh*.3,0,Math.PI,0);x.fill()}
  x.restore();rr(x,bx,by,bw,bh,22);x.lineWidth=5;x.strokeStyle=mix(cf.color,0,.45);x.stroke();
  x.fillStyle="#ddd";x.fillRect(45,572,W-90,2);
  x.fillStyle="#333";x.font="600 24px "+FF;const t1="تاريخ الإصدار: "+fd(o.issue);x.fillText(t1,W-45,612);
  x.fillText("تاريخ الانتهاء: "+fd(o.expiry),W-45-x.measureText(t1).width-60,612);
  x.restore();rr(x,2,2,W-4,H-4,36);x.lineWidth=4;x.strokeStyle="#cfd8c0";x.stroke();
}
let DATA=[],CFG=null,PH=new Map(),sD="",sS="",sB="",issD=iso(new Date()),expD="",expT=false;
const INP=x=>'style="height:40px;padding:0 10px;border-radius:10px;border:1px solid var(--bd);background:var(--card);color:var(--t1);font:inherit;min-width:0;'+(x||"")+'"';
const scope=()=>DATA.filter(s=>(!sD||s.dept===sD)&&(!sS||s.spec===sS)&&(!sB||s.batch===sB)).sort((a,b)=>(a.dept||"").localeCompare(b.dept||"","ar")||nb(a.batch).localeCompare(nb(b.batch))||(a.name||"").localeCompare(b.name||"","ar"));
const uniq=a=>[...new Set(a.filter(Boolean))].sort((x,y)=>String(x).localeCompare(String(y),"ar"));
const op=(a,v,ph)=>`<option value="">${ph}</option>`+a.map(x=>`<option ${x===v?"selected":""}>${esc(x)}</option>`).join("");
async function getPhoto(s){
  const e=PH.get(s.id);
  try{
    if(e){const b=e.f||await e.z.async("blob");return await createImageBitmap(b,{imageOrientation:"from-image"}).catch(()=>createImageBitmap(b))}
    if(s.photo)return await loadImg(s.photo);
  }catch(x){}
  return null;
}
async function addPhotos(fs){
  let n=0;const reg=(name,v)=>{const m=D(name.split("/").pop().replace(/\.[^.]+$/,"")).match(/\d{4,15}/);if(m){PH.set(m[0],v);n++}};
  for(const f of fs){
    if(/\.zip$/i.test(f.name)){await lib("JSZip");const z=await JSZip.loadAsync(f);z.forEach((p,en)=>{if(!en.dir&&/\.(jpe?g|png|webp|heic)$/i.test(p))reg(p,{z:en})})}
    else if((f.type||"").startsWith("image/")||/\.(jpe?g|png|webp|heic)$/i.test(f.name))reg(f.name,{f});
  }
  return n;
}
async function bloodRead(file){
  await lib("XLSX");const buf=await file.arrayBuffer();let wb;
  if(/\.csv$/i.test(file.name)){let t=new TextDecoder("utf-8").decode(buf);if(t.includes("\ufffd"))t=new TextDecoder("windows-1256").decode(buf);wb=XLSX.read(t,{type:"string"})}else wb=XLSX.read(buf,{type:"array"});
  const items=[];
  for(const n of wb.SheetNames){
    const R=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:"",blankrows:false}).map(r=>r.map(v=>D(typeof v==="number"?String(v):v).trim()));
    const Wd=Math.max(0,...R.slice(0,60).map(r=>r.length));let ic=-1,bc=-1,bs=0,is=0;
    for(let j=0;j<Wd;j++){
      const v=R.map(r=>r[j]||"").filter(Boolean).slice(0,300);if(v.length<2)continue;
      const ir=v.filter(q=>/^\d{5,15}(\.0+)?$/.test(q.replace(/[\s-]/g,""))).length/v.length,br=v.filter(q=>bl(q)).length/v.length;
      const hd=R.slice(0,40).some(r=>/رقم|id|no\b/i.test(r[j]||""))?.3:0;
      if(ir>=.5&&ir+hd>is){is=ir+hd;ic=j}
      if(br>=.5&&br>bs){bs=br;bc=j}
    }
    if(ic<0||bc<0)continue;
    R.forEach(r=>{const id=(r[ic]||"").replace(/[\s-]/g,"").replace(/\.0+$/,""),b=bl(r[bc]||"");if(/^\d{4,15}$/.test(id)&&b)items.push({student_id:id,blood:b})});
  }
  return items;
}
async function open(){
  modal('<h3>🪪 بطاقات الطلاب</h3><div class="sub">جارٍ تحميل البيانات...</div>');
  try{const d=await call("adminCardData");DATA=d.students;CFG=d.cfg}catch(e){dlg.close();return toast(e.message,"bad")}
  if(!expT){const x=new Date(issD+"T00:00:00");x.setFullYear(x.getFullYear()+(CFG.years||5));expD=iso(x)}
  view();
}
function view(){
  modal(`<h3>🪪 بطاقات الطلاب</h3><p class="sub">تُرسم البطاقات في جهازك عند الطلب ولا تُخزَّن في الموقع، ويمكن إنتاجها من جديد في أي وقت. وصور الطلاب تبقى في جهازك ولا تُرفع.</p>
  <div class="fld"><label>القسم</label><select id="k1" ${INP("width:100%")}></select></div>
  <div class="fld"><label>التخصص</label><select id="k2" ${INP("width:100%")}></select></div>
  <div class="fld"><label>الدفعة</label><select id="k3" ${INP("width:100%")}></select></div>
  <div class="fld"><label>تاريخ الإصدار</label><input id="k4" type="date" value="${issD}" ${INP("width:100%")}></div>
  <div class="fld"><label>تاريخ الانتهاء</label><input id="k5" type="date" value="${expD}" ${INP("width:100%")}></div>
  <div class="fld"><label>صور الطلاب (اختياري)</label><label class="btn" style="width:100%;height:44px;cursor:pointer">اختيار صور أو ملف ZIP<input type="file" id="k6" accept="image/*,.zip" multiple hidden></label><div class="sub" id="k7" style="margin-top:6px">سمِّ كل صورة برقم الطالب الجامعي، مثل 11443546.jpg، والمطابقة تلقائية.</div></div>
  <div class="row" style="margin-top:0"><label class="btn" style="cursor:pointer">فصيلة الدم من Excel<input type="file" id="k8" accept=".xlsx,.xls,.csv" hidden></label><button class="btn" id="k9">إعدادات البطاقة</button></div>
  <div class="sub" id="kn" style="margin-top:12px"></div>
  <canvas id="kv" style="width:100%;border-radius:14px;border:1px solid var(--bd);background:#fff"></canvas>
  <div id="kparts" style="margin-top:10px"></div><div class="sub" id="kst"></div>
  <div class="row"><button class="btn" id="kx">إغلاق</button></div>`);
  const q=s=>dlg.querySelector(s);
  q("#kx").onclick=()=>dlg.close();
  const fill=()=>{q("#k1").innerHTML=op(uniq(DATA.map(s=>s.dept)),sD,"كل الأقسام");q("#k2").innerHTML=op(uniq(DATA.filter(s=>!sD||s.dept===sD).map(s=>s.spec)),sS,"كل التخصصات");q("#k3").innerHTML=op(uniq(DATA.filter(s=>(!sD||s.dept===sD)&&(!sS||s.spec===sS)).map(s=>s.batch)),sB,"كل الدفعات")};
  fill();refresh();
  dlg.onchange=async e=>{
    const t=e.target;
    if(t.id==="k1"){sD=t.value;sS="";sB="";fill();refresh()}
    else if(t.id==="k2"){sS=t.value;sB="";fill();refresh()}
    else if(t.id==="k3"){sB=t.value;refresh()}
    else if(t.id==="k4"){issD=t.value;if(!expT){const x=new Date(issD+"T00:00:00");x.setFullYear(x.getFullYear()+(CFG.years||5));expD=iso(x);q("#k5").value=expD}refresh()}
    else if(t.id==="k5"){expD=t.value;expT=true;refresh()}
    else if(t.id==="k6"){try{const n=await addPhotos([...t.files]);t.value="";toast("طابقنا "+n+" صورة");refresh()}catch(err){toast(err.message,"bad")}}
    else if(t.id==="k8"){
      const f=t.files[0];t.value="";if(!f)return;
      try{
        const items=await bloodRead(f);if(!items.length)return toast("لم نجد عمودي الرقم الجامعي وفصيلة الدم في الملف.","bad");
        let u=0,k=0;for(let i=0;i<items.length;i+=300){const r=await call("adminSetBlood",{items:items.slice(i,i+300)});u+=r.updated;k+=r.skipped}
        toast("حُدّثت فصيلة الدم لـ "+u+(k?" · تجاوزنا "+k:""));open();
      }catch(err){toast(err.message,"bad")}
    }
  };
  dlg.onclick=e=>{
    if(e.target.closest("#k9"))return cfgView();
    const p=e.target.closest("[data-pt]");if(p){const L=scope(),k=+p.dataset.pt;gen(L.slice(k*PS,(k+1)*PS),k+1,p)}
  };
}
async function refresh(){
  const q=s=>dlg.querySelector(s);if(!q("#kn"))return;
  const L=scope(),n=L.length,hp=L.filter(s=>PH.has(s.id)||s.photo).length,nb0=L.filter(s=>!s.blood).length,nn=L.filter(s=>!s.name).length;
  const um=uniq(L.filter(s=>!lvl(CFG,s.batch)).map(s=>s.batch||"(بلا دفعة)"));
  q("#kn").innerHTML=`<b>${n}</b> طالب في هذه الفئة · بصور: <b>${hp}</b> · بلا فصيلة دم: ${nb0}${nn?` · <span class="bad">بلا اسم: ${nn}</span>`:""}${um.length?`<br><span class="bad">⚠️ دفعات بلا مستوى: ${um.map(esc).join("، ")}</span> (حدّدها من «إعدادات البطاقة»)`:""}`;
  const parts=Math.ceil(n/PS);
  q("#kparts").innerHTML=n?Array.from({length:parts},(_,k)=>`<div class="rs" style="padding:8px 0"><div class="who"><b>الجزء ${k+1}</b><span>الطلاب ${k*PS+1} – ${Math.min(n,(k+1)*PS)}</span></div><button class="btn sm pri" data-pt="${k}">إنشاء PDF</button></div>`).join(""):'<div class="empty">لا طلاب في هذه الفئة.</div>';
  await fonts();
  const c=q("#kv");if(!c||!n)return;
  const LG=CFG.logo?await loadImg(CFG.logo):null,s=L[0];
  draw(c,s,{cfg:CFG,photo:await getPhoto(s),logo:LG,issue:new Date(issD+"T00:00:00"),expiry:new Date(expD+"T00:00:00")});
}
async function gen(list,k,btn){
  await busy(btn,async()=>{
    await Promise.all([lib("jspdf"),fonts()]);
    const{jsPDF}=window.jspdf,pdf=new jsPDF({unit:"mm",format:"a4"}),c=document.createElement("canvas");
    const LG=CFG.logo?await loadImg(CFG.logo):null,iss=new Date(issD+"T00:00:00"),exp=new Date(expD+"T00:00:00");
    const cw=85.6,ch=54,gap=6,x0=(210-(2*cw+gap))/2,y0=(297-(4*ch+3*gap))/2,st=dlg.querySelector("#kst");
    for(let i=0;i<list.length;i++){
      const s=list[i],pos=i%8;if(i&&pos===0)pdf.addPage();
      draw(c,s,{cfg:CFG,photo:await getPhoto(s),logo:LG,issue:iss,expiry:exp});
      const x=x0+(pos%2)*(cw+gap),y=y0+Math.floor(pos/2)*(ch+gap);
      pdf.addImage(c.toDataURL("image/jpeg",.88),"JPEG",x,y,cw,ch);
      pdf.setDrawColor(200);pdf.setLineWidth(.1);pdf.roundedRect(x,y,cw,ch,3,3);
      if(i%5===4){if(st)st.textContent="جارٍ الإنشاء... "+(i+1)+" / "+list.length;await new Promise(r=>setTimeout(r))}
    }
    pdf.save("student-cards-part-"+k+".pdf");if(st)st.textContent="";toast("تم إنشاء الجزء "+k);
  });
}
function cfgView(){
  const c=JSON.parse(JSON.stringify(CFG));
  const lv=()=>c.levels.map((x,i)=>`<div style="display:flex;gap:6px;margin-bottom:6px"><input data-lb="${i}" placeholder="الدفعة" value="${esc(x.b)}" ${INP("flex:0 0 90px")}><input data-ll="${i}" placeholder="المستوى" value="${esc(x.l)}" list="lvl" ${INP("flex:1")}><button class="btn sm dng" data-ld="${i}">×</button></div>`).join("");
  modal(`<h3>إعدادات البطاقة</h3>
  <div class="fld"><label>السطر الأول (الجهة)</label><input data-c="line1" value="${esc(c.line1)}" maxlength="80"></div>
  <div class="fld"><label>السطر الثاني (الجامعة)</label><input data-c="line2" value="${esc(c.line2)}" maxlength="80"></div>
  <div class="fld"><label>كلمة الدرجة قبل القسم في «التخصص»</label><input data-c="degree" value="${esc(c.degree)}" maxlength="30"></div>
  <div class="fld"><label>لون البطاقة</label><input data-c="color" type="color" value="${esc(c.color)}" ${INP("width:100%;padding:2px")}></div>
  <div class="fld"><label>مدة الصلاحية (سنوات)</label><input data-c="years" type="number" min="1" max="15" value="${c.years}"></div>
  <div class="fld"><label>شعار الجامعة (PNG بخلفية شفافة يُفضَّل)</label><div style="display:flex;gap:10px;align-items:center"><img id="cl1" alt="" style="width:64px;height:64px;object-fit:contain;border:1px solid var(--bd);border-radius:12px;background:#fff" ${c.logo?`src="${esc(c.logo)}"`:"hidden"}><label class="btn" style="cursor:pointer">رفع الشعار<input type="file" id="cl2" accept="image/*" hidden></label></div></div>
  <div class="fld"><label>المستوى الدراسي حسب الدفعة</label><p class="sub" style="margin:0 0 8px">مثال: 2026 ← الأولى، و2023 و2024 ← الثانية. تُقبل الدفعة بصيغة 23 أو 2023.</p><datalist id="lvl">${["الأولى","الثانية","الثالثة","الرابعة","الخامسة","السادسة"].map(x=>`<option value="${x}">`).join("")}</datalist><div id="clv">${lv()}</div><div class="row" style="margin-top:6px"><button class="btn sm" id="cla">+ دفعة</button><button class="btn sm" id="clf">إضافة دفعات الطلاب</button></div></div>
  <div class="row"><button class="btn pri" id="cls">حفظ</button><button class="btn" id="clx">رجوع</button></div>`);
  const q=s=>dlg.querySelector(s),rl=()=>{q("#clv").innerHTML=lv()};
  q("#clx").onclick=()=>view();
  dlg.oninput=e=>{const t=e.target;
    if(t.dataset.c)c[t.dataset.c]=t.type==="number"?+t.value:t.value;
    else if(t.dataset.lb!==undefined)c.levels[+t.dataset.lb].b=t.value;
    else if(t.dataset.ll!==undefined)c.levels[+t.dataset.ll].l=t.value};
  dlg.onclick=e=>{
    const d=e.target.closest("[data-ld]");if(d){c.levels.splice(+d.dataset.ld,1);return rl()}
    if(e.target.closest("#cla")){c.levels.push({b:"",l:""});return rl()}
    if(e.target.closest("#clf")){uniq(DATA.map(s=>nb(s.batch))).forEach(b=>{if(!c.levels.some(x=>nb(x.b)===b))c.levels.push({b,l:""})});return rl()}
  };
  dlg.onchange=async e=>{
    if(e.target.id!=="cl2")return;const f=e.target.files[0];e.target.value="";if(!f)return;
    try{
      const im=await new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(f);i.onload=()=>ok(i);i.onerror=()=>no(new Error("تعذّرت قراءة الصورة."));i.src=u});
      const k=Math.min(1,512/Math.max(im.width,im.height)),cv=document.createElement("canvas");cv.width=Math.round(im.width*k);cv.height=Math.round(im.height*k);cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height);
      const r=await call("siteImgUpload",{data:cv.toDataURL("image/png"),kind:"logo"});c.logo=r.url;const p=q("#cl1");p.src=r.url;p.hidden=false;toast("رُفع الشعار");
    }catch(err){toast(err.message,"bad")}
  };
  q("#cls").onclick=e=>busy(e.currentTarget,async()=>{
    c.levels=c.levels.filter(x=>nb(x.b)&&x.l.trim()).map(x=>({b:nb(x.b),l:x.l.trim()}));
    await call("adminCardCfgSave",{cfg:c});CFG=c;expT=false;toast("حُفظت الإعدادات");open();
  });
}
document.getElementById("add").insertAdjacentHTML("beforebegin",'<button class="btn" id="kcb">🪪 بطاقات</button>');
document.getElementById("kcb").onclick=open;
window.CessCards={bl,nb,lvl,fd};
})();
