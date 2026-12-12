(function(){
let SELM=false,SELS=new Set(),NN=false,VIS=[];
function bar(){
  const b=document.getElementById("sxb");if(!b)return;
  b.hidden=!SELM;
  document.getElementById("sxm").textContent=SELM?"✕ إنهاء التحديد":"☑ تحديد";
  document.getElementById("sxn").classList.toggle("pri",NN);
  if(!SELM)return;
  b.innerHTML=`<b style="flex:1;min-width:90px">محدد: ${SELS.size}</b><button class="btn sm" id="sa1">تحديد الظاهر</button><button class="btn sm" id="sa2">كل من بلا اسم</button><button class="btn sm" id="sa3">إلغاء</button><button class="btn sm danger" id="sdl" ${SELS.size?"":"disabled"}>🗑 حذف</button>`;
}
function ui(){
  const add=document.getElementById("add");if(!add||document.getElementById("sx"))return;
  add.parentNode.insertAdjacentHTML("afterend",`<div class="bar" id="sx"><button class="btn" id="sxm">☑ تحديد</button><button class="btn" id="sxn">بلا اسم</button><button class="btn" id="sxh">سجل الاستيراد</button></div><div id="sxb" hidden style="position:sticky;bottom:12px;z-index:6;padding:10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;border-radius:16px;background:var(--el);border:1px solid var(--bd);box-shadow:0 8px 24px rgba(0,0,0,.3)"></div>`);
}
const _render=render;
render=function(){VIS=[];const all=S;if(NN)S=all.filter(s=>!s.full_name);try{_render()}finally{S=all}};
const _row=row;
row=function(s){
  VIS.push(String(s.student_id));const h=_row(s);
  return SELM?h.replace('<div class="rs">',`<div class="rs"><input type="checkbox" data-sel="${esc(s.student_id)}" ${SELS.has(String(s.student_id))?"checked":""} style="width:22px;height:22px;accent-color:#FFC72C">`):h;
};
document.addEventListener("change",e=>{const c=e.target.closest&&e.target.closest("[data-sel]");if(c){c.checked?SELS.add(c.dataset.sel):SELS.delete(c.dataset.sel);bar()}});
document.addEventListener("click",async e=>{
  const g=s=>e.target.closest(s);
  if(g("#sxm")){SELM=!SELM;if(!SELM)SELS.clear();render();return bar()}
  if(g("#sxn")){NN=!NN;render();return bar()}
  if(g("#sa1")){VIS.forEach(x=>SELS.add(x));render();return bar()}
  if(g("#sa2")){S.filter(s=>!s.full_name&&(s.state==="none"||s.state==="code")).forEach(s=>SELS.add(String(s.student_id)));render();return bar()}
  if(g("#sa3")){SELS.clear();render();return bar()}
  if(g("#sxh"))return hist();
  const d=g("#sdl");if(d)return del(d);
});
async function del(btn){
  const ids=[...SELS];if(!ids.length)return;
  if(!await confirmBox("حذف الطلاب المحددين؟",`سيُحذف <b>${ids.length}</b> طالبًا نهائيًا. ومن لديه حساب مفعّل لا يُحذف (يُتجاوز).`,"حذف نهائي",true))return;
  await busy(btn,async()=>{
    let d=0,k=0;
    for(let i=0;i<ids.length;i+=200){const r=await call("adminDeleteStudents",{ids:ids.slice(i,i+200)});d+=r.deleted;k+=r.skipped}
    SELS.clear();toast("حُذف "+d+(k?" · تجاوزنا "+k+" لديهم حسابات":""));await load(true);bar();
  });
}
async function hist(){
  let L=[];try{L=(await call("adminImports")).items}catch(e){return toast(e.message,"bad")}
  modal(`<h3>سجل الاستيراد</h3><p class="sub">تراجع عن أي استيراد: يُحذف الطلاب الذين أضافهم ذلك الاستيراد ولم تُفعَّل حساباتهم بعد.</p>${L.map((x,i)=>`<div class="rs" style="padding:10px 0"><div class="who"><b style="font-weight:600">${esc(x.tag)}</b><span>${x.n} طالب${x.locked?" · "+x.locked+" لديهم حسابات":""}</span></div><button class="btn sm dng" data-ut="${i}">تراجع</button></div>`).join("")||'<div class="empty">لا توجد استيرادات مسجلة بعد.</div>'}<div class="row"><button class="btn" id="hx">إغلاق</button></div>`);
  $("#hx").onclick=()=>dlg.close();
  dlg.onclick=async e=>{
    const u=e.target.closest("[data-ut]");if(!u)return;const x=L[+u.dataset.ut];
    if(!await confirmBox("التراجع عن الاستيراد؟",`سيُحذف طلاب «${esc(x.tag)}» الذين لم تُفعَّل حساباتهم.`,"تراجع وحذف",true))return;
    try{const r=await call("adminImportUndo",{tag:x.tag});toast("حُذف "+r.deleted+(r.skipped?" · تجاوزنا "+r.skipped:""));await load(true)}catch(err){toast(err.message,"bad")}
  };
}
const _modal=modal;
modal=function(h){_modal(h);try{hook()}catch(e){}};
function hook(){
  if(!(dlg.querySelector("#e3")&&dlg.querySelector("#sv"))||dlg.querySelector("#eid"))return;
  const p=dlg.querySelector("p.sub"),sid=((p||{}).textContent||"").trim();
  p.insertAdjacentHTML("afterend",`<div class="fld"><label>الرقم الجامعي</label><input id="eid" dir="ltr" inputmode="numeric" value="${esc(sid)}"><small style="color:var(--t2)">تغييره يحدّث كل بيانات الطالب. وإن لم يكن مفعّلًا فأصدر له رمز تفعيل جديدًا.</small></div>`);
  const d=dlg.querySelector("#del");
  if(d)d.onclick=async()=>{
    if(!await confirmBox("حذف الطالب؟",`سيُحذف الرقم <b>${esc(sid)}</b> نهائيًا.`,"حذف نهائي",true))return;
    try{await call("adminDeleteStudent",{student_id:sid});dlg.close();toast("تم الحذف");await load(true)}catch(err){toast(err.message,"bad")}
  };
}
const _call=call;
call=async function(a,i={}){
  const e=document.getElementById("eid");
  if(a==="adminUpdateStudent"&&e){
    const nu=nz(e.value);
    if(nu&&nu!==i.student_id){
      if(!/^\d{4,20}$/.test(nu))throw new Error("الرقم الجامعي: أرقام فقط (من 4 إلى 20 خانة).");
      await _call("adminChangeStudentId",{old:i.student_id,new:nu});
      i={...i,student_id:nu};
    }
  }
  return _call(a,i);
};
ui();
})();
