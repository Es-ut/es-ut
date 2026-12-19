(function () {

  /* ══════════ 1) الثوابت ══════════ */

  const VERSION = "v12";
  const REQ_PAGE = "card-request.html";   // اسم صفحة طلب الطالب (غيّره إن كان مختلفًا)
  const FF = "Cairo,Tahoma,Arial,sans-serif";

  const W = 1011, H = 638;                // مقاس البطاقة بالبكسل (300 dpi)
  const B = 12;                           // هامش القص (bleed) بالبكسل ≈ 1 ملم
  const CW = 85.6, CH = 54;               // مقاس البطاقة بعد القص (مم)
  const GX = 8, GY = 3.5;                 // المسافة بين البطاقات (مم)
  const X0 = (210 - (2 * CW + GX)) / 2;
  const Y0 = (297 - (5 * CH + 4 * GY)) / 2;
  const BX = B * CW / W, BY = B * CH / H;
  const PART = 60;                        // عدد البطاقات في كل ملف PDF

  const ELEC_KEYS = ["power", "control", "communications", "electronics"];
  const ELEC = "__elec";
  const ELEC_NAME = "الهندسة الكهربائية";
  const ELEC_SUB = { power: "قدرة", control: "تحكم", communications: "اتصالات", electronics: "إلكترونيات" };
  const ELEC_WORDS = ["كهرب", "قدره", "تحكم", "اتصالات", "الكترون"];

  const BLOODS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
  const ST = { pending: "بانتظار المراجعة", approved: "معتمد", printed: "مطبوع", rejected: "مرفوض", edit: "بانتظار تعديل الطالب" };
  const BN = { name: "الاسم", level: "المستوى", major: "التخصص" };
  const REASONS = ["الصورة غير واضحة", "الصورة غير مناسبة", "الاسم غير مطابق", "بيانات غير صحيحة"];


  /* ══════════ 2) الحالة ══════════ */

  let CFG = null;
  let ITEMS = [];
  let V = "req";
  let F = { st: "pending", q: "", n: 100, bs: "all" };
  let P = { st: "approved", pg: "", mj: "", lv: "", b: "", issue: iso(new Date()), exp: "", expT: 0, mark: 1 };
  let LGK = "", LGV = [];
  const OPEN = new Set();


  /* ══════════ 3) دوال مساعدة ══════════ */

  function D(s) {
    return String(s ?? "").replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776);
  }
  function nb(s) {
    const m = D(s).match(/(?:19|20)\d{2}|\d{2}/);
    return m ? (m[0].length === 2 ? "20" + m[0] : m[0]) : "";
  }
  function nz(s) {
    return String(s || "").replace(/\s+/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
  }
  // تطبيع للمقارنة التقريبية (أقسام وتخصصات)
  function dk(s) {
    return D(s).toLowerCase().replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ئ/g, "ي").replace(/ؤ/g, "و").replace(/ء/g, "")
      .replace(/[\u064B-\u065F\u0640]/g, "").replace(/[^\p{L}\s]/gu, " ").split(/\s+/)
      .map(w => w.replace(/^ال/, "")).map(w => ({ "معماريه": "عماره", "معماري": "عماره", "مدني": "مدنيه", "كهربايي": "كهربايه" }[w] || w))
      .filter(w => w && !["هندسه", "قسم", "تخصص", "كليه", "في"].includes(w)).join(" ");
  }
  function same(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    const A = a.split(" "), Bb = b.split(" ");
    const sub = (x, y) => x.every(w => y.some(v => v === w || (Math.min(v.length, w.length) >= 3 && (v.startsWith(w) || w.startsWith(v)))));
    return sub(A, Bb) || sub(Bb, A);
  }
  function iso(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
  function fd(d) { return d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear(); }
  function mix(h, t, f) {
    const n = parseInt(h.slice(1), 16);
    const c = [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v + (t - v) * f));
    return "rgb(" + c.join(",") + ")";
  }
  function badge(t, c) { return `<span class="badge" style="background:${c}22;color:${c}">${t}</span>`; }
  function addY(d) {
    const x = new Date(d + "T00:00:00");
    x.setFullYear(x.getFullYear() + ((CFG && CFG.years) || 5));
    return iso(x);
  }
  function cp(t) {
    return (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).catch(() => { window.prompt("انسخ الرابط:", t); });
  }
  function dlCsv(name, head, rows) {
    const q = v => '"' + String(v ?? "").replace(/"/g, '""') + '"';
    const t = "\ufeff" + [head, ...rows].map(r => r.map(q).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([t], { type: "text/csv;charset=utf-8" }));
    a.download = name;
    a.click();
  }
  function loadLib(g, src) {
    return window[g] ? Promise.resolve() : new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = src; s.onload = ok;
      s.onerror = () => no(new Error("تعذّر تحميل مكتبة مطلوبة، تحقق من الإنترنت."));
      document.head.append(s);
    });
  }
  const libPdf = () => loadLib("jspdf", "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");
  const libZip = () => loadLib("JSZip", "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js");

  const hasElecWord = (...v) => { const t = nz(v.join(" ")); return ELEC_WORDS.some(w => t.includes(w)); };
  function isElec(k) {
    if (ELEC_KEYS.includes(k)) return true;
    const m = CFG && CFG.majors.find(m => m.k === k);
    return !!m && hasElecWord(m.k, m.t, m.dept, m.spec);
  }
  function mjOf(k) { return CFG.majors.find(m => m.k === k) || { k, t: k, dept: "", spec: "" }; }

  // مطابقة تقريبية لقسم/تخصص الإكسل مع تخصصات الإعدادات
  function findMajor(x) {
    const D1 = dk(x.dept), S1 = dk(x.spec);
    if (!D1 && !S1) return null;
    let best = null, bs = 0, tie = false;
    CFG.majors.forEach(m => {
      const d = dk(m.dept), s = dk(m.spec);
      let p = 0, bad = false;
      if (S1) { if (s && same(s, S1)) p += 2; else if (s) bad = true; }
      if (D1) {
        if (d && same(d, D1)) p += 1;
        else if (s && !S1 && same(s, D1)) p += 1.5;
        else if (d && !(S1 && s && same(s, S1))) bad = true;
      }
      if (!S1 && s && !(D1 && same(s, D1))) p -= .5;
      if (bad) return;
      if (p > bs) { bs = p; best = m; tie = false; }
      else if (p === bs && p > 0) tie = true;
    });
    return tie ? null : best;   // عند التساوي (غموض) لا نخمّن
  }

  // بيانات البطاقة النهائية لطلب
  function cd(i) {
    const f = i.final || {}, mk = f.major || i.major, m = mjOf(mk);
    const dept = f.dept ?? m.dept, spec = f.spec ?? m.spec;
    return {
      name: f.name || i.name, id: i.sid, program: f.program || i.program, dept, spec,
      level: f.level || i.level, blood: f.blood || i.blood,
      batch: f.batch || (i.excel && i.excel.batch) || "",
      elec: isElec(mk) || hasElecWord(dept, spec), majT: m.t, majS: ELEC_SUB[mk] || ""
    };
  }
  function curData(i) {
    const cur = i.final || { name: i.name, program: i.program, major: i.major, level: i.level, blood: i.blood };
    return {
      name: cur.name, program: cur.program, major: cur.major, level: cur.level, blood: cur.blood,
      dept: cur.dept ?? mjOf(cur.major).dept, spec: cur.spec ?? mjOf(cur.major).spec
    };
  }
  function matchData(i) {
    const x = i.excel, d = curData(i);
    if (!x) return d;
    if (x.name) d.name = x.name;
    const m = findMajor(x);
    if (m) { d.major = m.k; d.dept = m.dept; d.spec = m.spec; }
    else if (x.dept || x.spec) { d.dept = x.dept || d.dept; d.spec = nz(x.spec) === nz(x.dept) ? "" : (x.spec || ""); }
    const lvs = d.program === "dip" ? CFG.lvd : CFG.lvb;
    if (lvs.includes(x.level)) d.level = x.level;
    if (BLOODS.includes(x.blood)) d.blood = x.blood;
    return d;
  }


  /* ══════════ 4) رسم البطاقة ══════════ */

  function loadImg(u) {
    return new Promise(r => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => r(i); i.onerror = () => r(null); i.src = u; });
  }
  async function fonts() {
    if (!document.getElementById("cf")) {
      const l = document.createElement("link");
      l.id = "cf"; l.rel = "stylesheet";
      l.href = "https://fonts.googleapis.com/css2?family=Cairo:wght@500;600;700;800&display=swap";
      document.head.append(l);
    }
    try { await Promise.all(["600", "700", "800"].map(w => document.fonts.load(w + " 30px Cairo", "اختبار"))); } catch (e) {}
  }
  function rr(x, a, b, w, h, r) {
    x.beginPath(); x.moveTo(a + r, b);
    x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r);
    x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
  }
  function fit(x, t, max, size, min, wt) {
    let s = size;
    for (;;) { x.font = wt + " " + s + "px " + FF; if (x.measureText(t).width <= max || s <= min) break; s -= 2; }
  }
  function circ(x, im, cx, cy) {
    if (!im) return;
    x.save(); x.beginPath(); x.arc(cx, cy, 64, 0, 7); x.fillStyle = "#fff"; x.fill(); x.clip();
    const k = Math.min(112 / im.width, 112 / im.height);
    x.drawImage(im, cx - im.width * k / 2, cy - im.height * k / 2, im.width * k, im.height * k);
    x.restore();
  }

  // o.print = true: بلا زوايا مدورة ومع هامش قص (bleed) من كل جهة
  function draw(c, s, o) {
    const pr = !!o.print, b = pr ? B : 0, cf = o.cfg, dk0 = mix(cf.color, 0, .62);
    const x = c.getContext("2d");
    c.width = W + 2 * b; c.height = H + 2 * b;
    x.clearRect(0, 0, c.width, c.height);
    x.direction = "rtl";
    x.save();
    if (!pr) { rr(x, 0, 0, W, H, 38); x.clip(); }
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);

    if (o.logo) { x.globalAlpha = .07; x.drawImage(o.logo, 300 + b, 190 + b, 420, 420 * o.logo.height / o.logo.width); x.globalAlpha = 1; }

    const g = x.createLinearGradient(0, 0, c.width, 0);
    g.addColorStop(0, mix(cf.color, 255, .5)); g.addColorStop(1, cf.color);
    x.fillStyle = g; x.fillRect(0, 0, c.width, 175 + b);

    x.translate(b, b);
    circ(x, o.logo2, 105, 88);
    circ(x, o.logo, W - 105, 88);

    x.textAlign = "center"; x.fillStyle = dk0;
    [[cf.l1, "700", 27, 52], [cf.uni || "الجامعة التكنولوجية", "800", 33, 100], [cf.l2, "700", 29, 146]].forEach(([t, w, z, y]) => {
      if (!t) return; fit(x, t, 610, z, 16, w); x.fillText(t, W / 2, y);
    });

    x.textAlign = "right"; x.fillStyle = dk0;
    const college = cf.l3 || "كلية الهندسة والعمارة";
    fit(x, college, W - 90, 40, 24, "800");
    x.fillText(college, W - 45, 238);

    const word = s.program === "dip" ? cf.dip : cf.bsc;
    let deg;
    if (s.elec) {
      const sub = [s.spec, s.dept, s.majT, s.majS].map(v => String(v || "").trim().replace(/^(ال)?هندسة\s*/, ""))
        .find(v => v && /[\u0600-\u06FF]/.test(v) && !nz(v).includes("كهرب")) || "";
      deg = (word + " " + ELEC_NAME + (sub ? " - " + sub : "")).trim();
    } else {
      const spec = s.spec && nz(s.spec) !== nz(s.dept) ? s.spec : "";
      deg = (word + " " + (s.dept || "") + (spec ? " - " + spec : "")).trim();
    }
    const rows = [
      ["الاسم :", s.name, "#111"], ["الرقم الجامعي:", s.id, "#C4161C"], ["التخصص:", deg, "#111"],
      ["المستوى:", s.level || "—", "#111"], ["فصيلة الدم :", s.blood || "—", "#C4161C"]
    ];
    let y = 302;
    rows.forEach(([l, v, col]) => {
      x.font = "600 27px " + FF; x.fillStyle = "#444"; x.fillText(l, W - 45, y);
      const rt = W - 45 - x.measureText(l).width - 16;
      fit(x, v || "", rt - 330, 32, 18, "700"); x.fillStyle = col; x.fillText(v || "", rt, y);
      y += 60;
    });

    const bx = 45, by = 205, bw = 255, bh = 345;
    x.save(); rr(x, bx, by, bw, bh, 22); x.clip();
    if (o.photo) {
      const k = Math.max(bw / o.photo.width, bh / o.photo.height), w = o.photo.width * k, h = o.photo.height * k;
      x.drawImage(o.photo, bx - (w - bw) / 2, by - (h - bh) * .2, w, h);
    } else {
      x.fillStyle = "#e9ecef"; x.fillRect(bx, by, bw, bh);
      x.fillStyle = "#b9bfc5"; x.beginPath(); x.arc(bx + bw / 2, by + bh * .38, bw * .2, 0, 7); x.fill();
      x.beginPath(); x.ellipse(bx + bw / 2, by + bh * .97, bw * .4, bh * .3, 0, Math.PI, 0); x.fill();
    }
    x.restore();
    rr(x, bx, by, bw, bh, 22); x.lineWidth = 5; x.strokeStyle = mix(cf.color, 0, .45); x.stroke();

    x.fillStyle = "#ddd"; x.fillRect(45, 572, W - 90, 2);
    x.fillStyle = "#333"; x.font = "600 24px " + FF;
    const t1 = "تاريخ الإصدار: " + fd(o.issue);
    x.fillText(t1, W - 45, 612);
    x.fillText("تاريخ الانتهاء: " + fd(o.expiry), W - 45 - x.measureText(t1).width - 60, 612);
    x.restore();

    if (!pr) { rr(x, 2, 2, W - 4, H - 4, 36); x.lineWidth = 4; x.strokeStyle = "#cfd8c0"; x.stroke(); }
  }

  async function opts(print) {
    const k = (CFG.logo || "") + "|" + (CFG.logo2 || "");
    if (k !== LGK) {
      LGV = await Promise.all([CFG.logo ? loadImg(CFG.logo) : null, CFG.logo2 ? loadImg(CFG.logo2) : null]);
      LGK = k;
    }
    return { cfg: CFG, logo: LGV[0], logo2: LGV[1], issue: new Date(P.issue + "T00:00:00"), expiry: new Date(P.exp + "T00:00:00"), print };
  }
  const getPhoto = i => i.photo ? loadImg(i.photo) : Promise.resolve(null);

  // علامات القص (خارج منطقة القص وخارج هامش الطباعة)
  function marks(p, x, y) {
    p.setDrawColor(0); p.setLineWidth(.12);
    [[x, y, -1, -1], [x + CW, y, 1, -1], [x, y + CH, -1, 1], [x + CW, y + CH, 1, 1]].forEach(([a, b, sx, sy]) => {
      p.line(a + sx * 1.2, b, a + sx * 2.4, b);
      p.line(a, b + sy * 1.2, a, b + sy * 2.4);
    });
  }


  /* ══════════ 5) الواجهة الرئيسية ══════════ */

  const APP = function (el) {

    const q = s => el.querySelector(s);

    async function load() {
      el.innerHTML = '<div class="list"><div class="sk"></div><div class="sk"></div></div>';
      try {
        const d = await call("adminCardReqList");
        CFG = d.cfg || {};
        ["majors", "levels", "lvb", "lvd"].forEach(k => { CFG[k] = Array.isArray(CFG[k]) ? CFG[k] : []; });
        ITEMS = (d.items || []).map(i => ({ ...i, bad: Array.isArray(i.bad) ? i.bad : [], chk: i.chk || "missing" }));
      } catch (e) {
        el.innerHTML = `<div class="list"><div class="empty">${esc(e.message)}</div></div>`;
        return;
      }
      if (!P.expT) P.exp = addY(P.issue);
      shell();
    }

    function shell() {
      el.innerHTML =
        '<div class="seg" id="tb"><button data-v="req">الطلبات</button><button data-v="batch">الدفعات</button><button data-v="prod">الإنتاج</button><button data-v="cfg">الإعدادات</button></div>' +
        '<div id="bd" style="margin-top:14px"></div>';
      el.querySelectorAll("#tb button").forEach(b => {
        b.classList.toggle("on", b.dataset.v === V);
        b.onclick = () => { V = b.dataset.v; shell(); };
      });
      ({ req: reqView, batch: batchView, prod: prodView, cfg: cfgView })[V](q("#bd"));
    }


    /* ───── التبويب 1: الطلبات ───── */

    const FL = {
      all: () => 1,
      pending: i => i.status === "pending",
      ok: i => i.status === "pending" && i.chk === "ok",
      diff: i => i.status === "pending" && i.chk === "diff",
      missing: i => i.status === "pending" && i.chk === "missing",
      approved: i => i.status === "approved",
      printed: i => i.status === "printed",
      rejected: i => i.status === "rejected",
      edit: i => i.status === "edit",
      change: i => !!i.change
    };
    const FN = {
      pending: "بانتظار المراجعة", ok: "مطابق", diff: "يختلف", missing: "بلا مقارنة",
      change: "🔔 طلبات تعديل", edit: "ينتظر تعديل الطالب",
      approved: "معتمد", printed: "مطبوع", rejected: "مرفوض", all: "الكل"
    };

    function chkB(i) {
      let h;
      if (i.status !== "pending") h = badge(ST[i.status] || i.status, { approved: "#16a34a", printed: "#64748b", rejected: "#dc2626", edit: "#7c3aed" }[i.status] || "#64748b");
      else if (i.chk === "ok") h = badge("مطابق", "#16a34a");
      else if (i.chk === "diff") h = badge("يختلف: " + i.bad.map(k => BN[k]).join("، "), "#d97706");
      else h = badge("بلا مقارنة", "#2563eb");
      return h + (i.change ? badge("🔔 طلب تعديل", "#d97706") : "");
    }

    function reqView(b) {
      const cnt = k => ITEMS.filter(FL[k]).length;
      const nPd = cnt("pending"), nOk = cnt("ok");
      const nPh = ITEMS.filter(i => i.photo).length;
      const nPr = ITEMS.filter(i => i.status === "printed" && i.photo).length;

      b.innerHTML = `
        <div class="kg">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div style="flex:1;min-width:160px">
              <b style="font-size:17px">${nPd} طلب بانتظار المراجعة</b>
              <div class="sub" style="margin:2px 0 0">${nOk} مطابق للإكسل · ${cnt("diff")} يختلف · ${cnt("missing")} بلا مقارنة</div>
            </div>
            <button class="btn pri" id="rz" ${nPd ? "" : "disabled"}>⚡ ابدأ المراجعة</button>
          </div>
          ${nOk ? `<button class="btn" id="ra" style="width:100%;margin-top:12px">✔ اعتماد كل المطابق للإكسل دفعة واحدة (${nOk})</button>` : ""}
        </div>
        <div class="kchips">${Object.keys(FN).map(k => `<button class="kchip${F.st === k ? " on" : ""}" data-st="${k}">${FN[k]} <b>${cnt(k)}</b></button>`).join("")}</div>
        <input id="rq" type="search" placeholder="ابحث بالاسم أو الرقم الجامعي" value="${esc(F.q)}" style="margin-bottom:12px">
        <div class="list" id="rl"></div>
        <details class="km" style="margin-top:14px">
          <summary><b>أدوات الإدارة</b></summary>
          <div class="sub" id="rst" style="margin-top:8px"></div>
          <div class="row">
            <button class="btn" id="tl">🔗 نسخ رابط صفحة الطلب</button>
            <button class="btn" id="tc" ${ITEMS.length ? "" : "disabled"}>⬇ تصدير الطلبات CSV</button>
          </div>
          <div class="row">
            <button class="btn" id="tz" ${nPh ? "" : "disabled"}>⬇ نسخة احتياطية للصور ZIP (${nPh})</button>
            <button class="btn dng" id="tp" ${nPr ? "" : "disabled"}>🗑 حذف صور المطبوع (${nPr})</button>
          </div>
        </details>`;

      const list = () => {
        const t = D(F.q).trim().toLowerCase();
        const L = ITEMS.filter(FL[F.st]).filter(i => !t || (i.name + " " + i.sid).toLowerCase().includes(t));
        b.querySelector("#rl").innerHTML = L.slice(0, F.n).map(rowHtml).join("") + [].map(i => `
          <div class="rs" data-id="${esc(i.id)}" style="cursor:pointer">
            ${i.photo ? `<img src="${esc(i.photo)}" alt="" loading="lazy" class="kth">` : '<div class="kth kph">👤</div>'}
            <div class="who">
              <b>${esc(i.name)}</b>
              <span><bdi>${esc(i.sid)}</bdi> · ${i.program === "dip" ? "دبلوم" : "بكالريوس"} · ${esc(mjOf(i.major).t)} · ${esc(i.level)} · <bdi>${esc(i.blood)}</bdi></span>
            </div>
            ${chkB(i)}
          </div>`).join("")
          + (L.length > F.n ? `<div class="empty"><button class="btn" id="rm">عرض المزيد (${L.length - F.n})</button></div>` : "")
          || (ITEMS.length ? '<div class="empty">لا توجد طلبات في هذا التصنيف.</div>' : '<div class="empty">لم تصل طلبات بعد.<br>انسخ رابط صفحة الطلب من «أدوات الإدارة» وأرسله للطلاب.</div>');
        b.querySelectorAll("[data-id]").forEach(r => { r.onclick = () => review(ITEMS.find(i => i.id === r.dataset.id)); });
        const m = b.querySelector("#rm");
        if (m) m.onclick = () => { F.n += 100; list(); };
      };

      b.querySelectorAll("[data-st]").forEach(x => { x.onclick = () => { F.st = x.dataset.st; F.n = 100; reqView(b); }; });
      b.querySelector("#rq").oninput = e => { F.q = e.target.value; F.n = 100; list(); };

      b.querySelector("#rz").onclick = () => {
        const rank = i => ({ diff: 0, missing: 1, ok: 2 }[i.chk] ?? 1);
        quick(ITEMS.filter(FL.pending).sort((a, z) => rank(a) - rank(z)));
      };

      const ra = b.querySelector("#ra");
      if (ra) ra.onclick = async () => {
        if (!await confirmBox("اعتماد المطابق؟", `سيُعتمد ${nOk} طلبًا تطابقت بياناتهم مع الإكسل.`, "اعتماد")) return;
        try { const r = await call("adminCardReqBulk", { action: "approve_ok" }); toast("اعتُمد " + r.n + " طلبًا"); load(); }
        catch (e) { toast(e.message, "bad"); }
      };

      b.querySelector("#tl").onclick = async () => {
        await cp(location.href.replace(/[^/]*$/, "") + REQ_PAGE);
        toast("نُسخ رابط صفحة الطلب");
      };
      b.querySelector("#tc").onclick = () => dlCsv("card-requests.csv",
        ["الرقم الجامعي", "الاسم", "البرنامج", "التخصص", "المستوى", "فصيلة الدم", "الحالة", "المطابقة"],
        ITEMS.map(i => [i.sid, i.name, i.program === "dip" ? "دبلوم" : "بكالريوس", mjOf(i.major).t, i.level, i.blood, ST[i.status], i.chk === "ok" ? "مطابق" : i.chk === "diff" ? "يختلف" : "بلا مقارنة"]));

      b.querySelector("#tz").onclick = e => busy(e.currentTarget, async () => {
        await libZip();
        const L = ITEMS.filter(i => i.photo), z = new JSZip(), st = b.querySelector("#rst");
        let ok = 0, bad = 0;
        for (let k = 0; k < L.length; k += 6) {
          await Promise.all(L.slice(k, k + 6).map(async i => {
            try { const r = await fetch(i.photo); if (!r.ok) throw 0; z.file(i.sid + ".jpg", await r.blob()); ok++; } catch (x) { bad++; }
          }));
          st.textContent = "جارٍ التجهيز... " + Math.min(k + 6, L.length) + " / " + L.length;
        }
        const a = document.createElement("a");
        a.href = URL.createObjectURL(await z.generateAsync({ type: "blob" }));
        a.download = "card-photos.zip"; a.click();
        st.textContent = "";
        toast(bad ? `نُزّلت ${ok} صورة وتعذّرت ${bad}` : "نُزّلت " + ok + " صورة", bad ? "bad" : undefined);
      });

      b.querySelector("#tp").onclick = async () => {
        if (!await confirmBox("حذف صور المطبوع؟", "ستُحذف صور الطلبات المطبوعة نهائيًا لتوفير المساحة، وتبقى بياناتها. لا تُعاد طباعة بطاقاتها بصورة إلا من نسخة احتياطية. هل نزّلتَ نسخة ZIP؟", "نعم، احذف", true)) return;
        try { const r = await call("adminCardReqBulk", { action: "purge" }); toast("حُذفت " + r.n + " صورة"); load(); }
        catch (e) { toast(e.message, "bad"); }
      };

      list();
    }

    /* ───── نافذة مراجعة طلب ───── */

    function review(i) {
      const x = i.excel;
      const Bd = k => i.bad.includes(k) ? " ⚠️" : "";
      const cur = i.final || { name: i.name, program: i.program, major: i.major, level: i.level, blood: i.blood };
      const cdp = cur.dept ?? mjOf(cur.major).dept, csp = cur.spec ?? mjOf(cur.major).spec;
      const lvO = (p, v) => (p === "dip" ? CFG.lvd : CFG.lvb).map(o => `<option ${o === v ? "selected" : ""}>${esc(o)}</option>`).join("");

      modal(`
        <h3>مراجعة الطلب</h3>
        ${i.change ? `<div class="kdf" style="margin:0 0 12px"><b>🔔 طلب تعديل من الطالب:</b><br>${esc(i.change)}</div>` : ""}
        <div style="display:flex;gap:12px;margin-bottom:12px">
          ${i.photo ? `<a href="${esc(i.photo)}" target="_blank" rel="noopener"><img src="${esc(i.photo)}" alt="" style="width:110px;height:147px;object-fit:cover;border-radius:14px;background:#e9ecef"></a>` : ""}
          <div class="sub" style="flex:1;margin:0">
            الحالة: <b>${esc(ST[i.status] || i.status)}</b>${i.note ? `<br>الملاحظة: ${esc(i.note)}` : ""}<br>
            ${x ? `<b>بيانات الكشف:</b><br>الاسم: ${esc(x.name || "—")}<br>الدفعة: ${esc(x.batch || "—")} ← المستوى: ${esc(x.level || "—")}<br>القسم: ${esc(x.dept || "—")} · التخصص: ${esc(x.spec || "—")}`
                : '<span style="color:var(--bad)">الرقم غير موجود في كشف الطلاب (لا مقارنة).</span>'}
          </div>
        </div>
        <div class="fld"><label>الرقم الجامعي (8 أرقام)</label><input id="yi" inputmode="numeric" maxlength="8" dir="ltr" value="${esc(i.sid)}"></div>
        <div class="fld"><label>الاسم${Bd("name")}</label><input id="yn" value="${esc(cur.name)}"></div>
        <div class="fld"><label>البرنامج</label><select id="yg"><option value="bsc" ${cur.program === "bsc" ? "selected" : ""}>بكالريوس</option><option value="dip" ${cur.program === "dip" ? "selected" : ""}>دبلوم</option></select></div>
        <div class="fld"><label>التخصص${Bd("major")}</label><select id="ym">${CFG.majors.map(m => `<option value="${esc(m.k)}" ${m.k === cur.major ? "selected" : ""}>${esc(m.t)}</option>`).join("")}</select></div>
        <div class="fld"><label>المستوى${Bd("level")}</label><select id="yl">${lvO(cur.program, cur.level)}</select></div>
        <div class="fld"><label>فصيلة الدم</label><select id="yb">${BLOODS.map(o => `<option ${o === cur.blood ? "selected" : ""}>${o}</option>`).join("")}</select></div>
        <details class="km"><summary>خيارات متقدمة: ما يُكتب على البطاقة</summary>
          <div class="fld" style="margin-top:10px"><label>القسم على البطاقة</label><input id="yq" value="${esc(cdp)}"></div>
          <div class="fld"><label>التخصص على البطاقة (اتركه فارغًا إن لم يوجد)</label><input id="ys" value="${esc(csp)}"></div>
        </details>
        <div class="fld"><label>ملاحظة للطالب (عند الرفض أو طلب التعديل)</label><input id="yo" value="${esc(i.note || "")}" placeholder="اختر من الأسفل أو اكتب">
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${REASONS.map((r, k) => `<button type="button" class="btn sm" data-rr="${k}">${r}</button>`).join("")}</div></div>
        <div class="row"><button class="btn pri" id="ya">✔ اعتماد</button><button class="btn" id="ys2">💾 حفظ التعديلات</button></div>
        <div class="row"><button class="btn" id="ye">✏️ طلب تعديل من الطالب</button><button class="btn dng" id="yr">✖ رفض</button></div>
        <div class="row"><button class="btn" id="yx" ${x ? "" : "disabled"}>استخدام بيانات الكشف</button><button class="btn" id="yp">↩ إعادة للمراجعة</button></div>
        <div class="row"><button class="btn dng" id="yd">🗑 حذف</button><button class="btn" id="yc">إغلاق</button></div>`);

      const g = s => dlg.querySelector(s);

      g("#yg").onchange = () => { const v = g("#yl").value; g("#yl").innerHTML = lvO(g("#yg").value, v); };
      g("#ym").onchange = () => { const m = mjOf(g("#ym").value); g("#yq").value = m.dept; g("#ys").value = m.spec; };
      dlg.querySelectorAll("[data-rr]").forEach(r => { r.onclick = () => { g("#yo").value = REASONS[+r.dataset.rr]; }; });

      g("#yx").onclick = () => {
        const d = matchData(i);
        g("#yn").value = d.name; g("#ym").value = d.major; g("#yq").value = d.dept; g("#ys").value = d.spec;
        if ([...g("#yl").options].some(o => o.value === d.level)) g("#yl").value = d.level;
        g("#yb").value = d.blood;
        toast("طُبّقت بيانات الكشف، اضغط «حفظ» أو «اعتماد»");
      };

      const data = () => ({
        sid: g("#yi").value.trim(), name: g("#yn").value.trim(), program: g("#yg").value, major: g("#ym").value,
        level: g("#yl").value, blood: g("#yb").value, dept: g("#yq").value.trim(), spec: g("#ys").value.trim()
      });
      const run = (btn, p, msg) => busy(btn, async () => {
        await call("adminCardReqSave", { id: i.id, ...p });
        dlg.close(); toast(msg); load();
      });

      g("#ya").onclick = e => run(e.currentTarget, { action: "approve", data: data() }, "تم الاعتماد");
      g("#ys2").onclick = e => run(e.currentTarget, { action: "save", data: data() }, "تم حفظ التعديلات");
      g("#ye").onclick = e => {
        const n = g("#yo").value.trim();
        if (!n) return toast("اكتب في الملاحظة ما المطلوب من الطالب تعديله.", "bad");
        run(e.currentTarget, { action: "edit", note: n }, "أُرسل طلب التعديل للطالب");
      };
      g("#yr").onclick = e => run(e.currentTarget, { action: "reject", note: g("#yo").value.trim() }, "تم الرفض");
      g("#yp").onclick = e => run(e.currentTarget, { action: "reopen" }, "أُعيد للمراجعة");
      g("#yd").onclick = async () => {
        if (!await confirmBox("حذف الطلب؟", "سيُحذف الطلب وصورته نهائيًا.", "حذف", true)) return review(i);
        try {
          await call("adminCardReqDelete", { id: i.id });
          const kv = document.getElementById("kov"), top = kv ? kv.scrollTop : 0;
          ITEMS = ITEMS.filter(x => x.id !== i.id);
          if (dlg.open) dlg.close();
          toast("تم الحذف");
          shell();
          if (kv) kv.scrollTop = top;
        }
        catch (e) { toast(e.message, "bad"); review(i); }
      };
      g("#yc").onclick = () => dlg.close();
    }


    /* ───── المراجعة السريعة: طلب واحد في كل شاشة ───── */

    function quick(queue) {
      if (!queue.length) return toast("لا توجد طلبات للمراجعة", "bad");

      const host = document.getElementById("kov") || document.body;
      const o = document.createElement("div");
      o.className = "kq";
      host.append(o);

      let n = 0, fail = 0, rej = false, chain = Promise.resolve();
      const hist = [];

      // الحفظ متسلسل في الخلفية: ينتقل للتالي فورًا ولا يُرسل أكثر من طلب في وقت واحد
      const enq = p => { chain = chain.then(() => call("adminCardReqSave", p)).catch(() => { fail++; }); };

      const close = () => {
        document.removeEventListener("keydown", key);
        o.remove();
        chain.then(() => { if (fail) toast("تعذّر حفظ " + fail + " طلبًا، راجعها من القائمة.", "bad"); load(); });
      };

      const send = (i, p, kind) => { hist.push({ i, k: kind }); enq({ id: i.id, ...p }); n++; step(); };
      const skip = () => { hist.push({ i: queue[n], k: "skip" }); n++; step(); };
      const undo = () => {
        const h = hist.pop();
        if (!h) return;
        if (h.k !== "skip") enq({ id: h.i.id, action: "reopen" });
        n--; step();
      };
      const approve = (i, build) => send(i, { action: "approve", data: build(i) }, "ok");

      const key = e => {
        const i = queue[n];
        if (!i || rej || e.target.closest("input,select,textarea,button")) return;
        if (e.key === "Enter") { e.preventDefault(); approve(i, curData); }
        else if (e.key === "e" || e.key === "E") { if (i.excel) approve(i, matchData); }
        else if (e.key === "s" || e.key === "S") skip();
        else if (e.key === "z" || e.key === "Z") undo();
      };
      document.addEventListener("keydown", key);

      function step() {
        rej = false;
        const cnt = k => hist.filter(h => h.k === k).length;

        if (n >= queue.length) {
          o.innerHTML = `
            <div class="kqw">
              <div class="ok-big">✓</div>
              <h3>انتهت المراجعة</h3>
              <p class="sub" style="text-align:center">اعتُمد ${cnt("ok")} · رُفض ${cnt("rej")} · تُخطّي ${cnt("skip")}</p>
              <div class="row"><button class="btn" id="qu">↶ تراجع عن الأخير</button><button class="btn pri" id="qd">تم</button></div>
            </div>`;
          o.querySelector("#qu").onclick = undo;
          o.querySelector("#qd").onclick = close;
          return;
        }

        const i = queue[n], x = i.excel;
        if (queue[n + 1] && queue[n + 1].photo) new Image().src = queue[n + 1].photo;

        const R = (l, a, b, bad) => `<div class="kqr${bad ? " kd" : ""}"><span class="kl">${l}</span><span>${esc(a || "—")}</span><span>${x ? esc(b || "—") : "—"}</span></div>`;
        const xm = x ? [x.dept, x.spec].filter(Boolean).join(" - ") : "";

        o.innerHTML = `
          <div class="kqw">
            <div class="kqh">
              <button class="btn sm" id="qx">إغلاق</button>
              <b>${n + 1} / ${queue.length}</b>
              <button class="btn sm" id="qz" ${hist.length ? "" : "disabled"}>↶ تراجع</button>
            </div>
            <div class="kqp">
              ${i.photo ? `<a href="${esc(i.photo)}" target="_blank" rel="noopener"><img src="${esc(i.photo)}" alt=""></a>` : '<div class="kph" style="width:120px;height:160px;border-radius:16px">👤</div>'}
              <div class="who"><b style="font-size:18px">${esc(i.name)}</b><span><bdi>${esc(i.sid)}</bdi> · ${i.program === "dip" ? "دبلوم" : "بكالريوس"}</span><div>${chkB(i)}</div></div>
            </div>
            <div class="list kqt">
              <div class="kqr kh"><span class="kl"></span><span>الطلب</span><span>الإكسل</span></div>
              ${R("الاسم", i.name, x && x.name, i.bad.includes("name"))}
              ${R("التخصص", mjOf(i.major).t, xm, i.bad.includes("major"))}
              ${R("المستوى", i.level, x && x.level, i.bad.includes("level"))}
              ${R("الدم", i.blood, x && x.blood, !!(x && x.blood && x.blood !== i.blood))}
            </div>
            ${x ? "" : '<p class="sub">الرقم غير موجود في بيانات الدفعات.</p>'}
            <div id="qa">
              <button class="btn pri" id="qy" style="width:100%">اعتماد ↵</button>
              <div class="row">
                <button class="btn" id="qe" ${x ? "" : "disabled"}>اعتماد بالإكسل</button>
                <button class="btn" id="qs">تخطي</button>
                <button class="btn dng" id="qr">رفض</button>
              </div>
              <p class="sub" style="text-align:center;margin-top:10px">اختصارات: Enter اعتماد · E بالإكسل · S تخطي · Z تراجع</p>
            </div>
          </div>`;

        o.querySelector("#qx").onclick = close;
        o.querySelector("#qz").onclick = undo;
        o.querySelector("#qy").onclick = () => approve(i, curData);
        o.querySelector("#qe").onclick = () => approve(i, matchData);
        o.querySelector("#qs").onclick = skip;
        o.querySelector("#qr").onclick = () => {
          rej = true;
          o.querySelector("#qa").innerHTML = `
            <p class="sub">اختر سبب الرفض:</p>
            <div class="row">${REASONS.map((r, k) => `<button class="btn dng" data-rs="${k}">${r}</button>`).join("")}</div>
            <div class="row"><button class="btn" id="qc">إلغاء</button></div>`;
          o.querySelectorAll("[data-rs]").forEach(bt => {
            bt.onclick = () => send(i, { action: "reject", note: REASONS[+bt.dataset.rs] }, "rej");
          });
          o.querySelector("#qc").onclick = step;
        };
      }

      step();
    }


    /* ───── التبويب 2: الدفعات — خريطة المستويات والتخصصات ───── */

    const BS = { pg: "bsc", mj: "", lv: "", f: "all", pb: "", n: 80 };

    // شرائح الحالة: [المفتاح، الوصف، اللون، الشرط]
    const SEG = [
      ["done", "مكتمل (معتمد أو مطبوع)", "#34C759", i => i.status === "approved" || i.status === "printed"],
      ["ok", "مطابق للإكسل وينتظر", "#0A84FF", i => i.status === "pending" && i.chk === "ok"],
      ["diff", "يختلف عن الإكسل (راجعه)", "#FF9500", i => i.status === "pending" && i.chk === "diff"],
      ["miss", "بلا مقارنة وينتظر", "#8E8E93", i => i.status === "pending" && i.chk !== "ok" && i.chk !== "diff"],
      ["rej", "مرفوض", "#FF3B30", i => i.status === "rejected"],
      ["edit", "بانتظار تعديل الطالب", "#AF52DE", i => i.status === "edit"]
    ];
    const tally = L => SEG.map(s => L.filter(s[3]).length);
    const rankOf = i => i.status !== "pending" ? 3 : ({ diff: 0, ok: 2 }[i.chk] ?? 1);
    const lvOf = i => i.level || "—";

    // فروقات الطلب عن الإكسل بوضوح
    function dif(i) {
      const x = i.excel;
      if (!x || i.status !== "pending") return "";
      const xm = [x.dept, x.spec].filter(Boolean).join(" - ");
      const V2 = { name: [i.name, x.name], level: [i.level, x.level], major: [mjOf(i.major).t, xm] };
      const L = i.bad.filter(k => V2[k]);
      if (!L.length) return "";
      return `<div class="kdf"><div class="kd0"><span></span><span>الطالب</span><span>الإكسل</span></div>${L.map(k => `<div class="kd1"><u>${BN[k]}</u><span>${esc(V2[k][0] || "—")}</span><span class="kx2">${esc(V2[k][1] || "—")}</span></div>`).join("")}</div>`;
    }

    // صف طالب موحّد (يُستعمل في الدفعات وفي الطلبات)
    function rowHtml(i) {
      return `<div class="rs kro" data-id="${esc(i.id)}" data-bid="${esc(i.id)}" style="cursor:pointer">
        ${i.photo ? `<img src="${esc(i.photo)}" alt="" loading="lazy" class="kth">` : '<div class="kth kph">👤</div>'}
        <div class="who"><b>${esc(i.name)}</b>
          <span><bdi>${esc(i.sid)}</bdi> · ${i.program === "dip" ? "دبلوم" : "بكالريوس"} · ${esc(mjOf(i.major).t)} · ${esc(i.level)} · <bdi>${esc(i.blood)}</bdi></span>${dif(i)}</div>
        ${chkB(i)}
      </div>`;
    }

    function batchView(b) {
      if (!ITEMS.length) { b.innerHTML = '<div class="list"><div class="empty">لا توجد طلبات بعد.</div></div>'; return; }

      // نحفظ مواضع التمرير ليبقى المكان ثابتًا بعد كل ضغطة
      const kv = document.getElementById("kov"), stTop = kv ? kv.scrollTop : 0;
      const oldLv = b.querySelector("#blv"), stLv = oldLv ? oldLv.scrollLeft : 0;

      const P1 = ITEMS.filter(i => i.program === BS.pg);
      const cfgLv = BS.pg === "dip" ? CFG.lvd : CFG.lvb;
      const lvs = [...cfgLv];
      P1.forEach(i => { if (!lvs.includes(lvOf(i))) lvs.push(lvOf(i)); });
      const mks = CFG.majors.map(m => m.k);
      P1.forEach(i => { if (!mks.includes(i.major)) mks.push(i.major); });
      const cell = (mk, lv) => P1.filter(i => (!mk || i.major === mk) && (!lv || lvOf(i) === lv));
      const cols = lvs.filter(l => cell("", l).length);
      if (BS.lv && !cols.includes(BS.lv)) BS.lv = "";
      if (BS.mj && !cell(BS.mj, BS.lv).length) BS.mj = "";
      const rows = mks.filter(k => cell(k, BS.lv).length);

      // فحص المشاكل (قراءة فقط، لا يغيّر شيئًا)
      const seen = {};
      ITEMS.forEach(i => { seen[i.sid] = (seen[i.sid] || 0) + 1; });
      const live = i => i.status === "pending" || i.status === "approved";
      const PB = [
        ["nox", "غير موجود في الإكسل", i => live(i) && !i.excel],
        ["nph", "بلا صورة", i => live(i) && !i.photo],
        ["blood", "فصيلة دم غير صالحة", i => live(i) && !BLOODS.includes(i.blood)],
        ["unk", "مستوى أو تخصص غير معرّف", i => live(i) && (!(i.program === "dip" ? CFG.lvd : CFG.lvb).includes(i.level) || !CFG.majors.some(m => m.k === i.major))],
        ["dup", "رقم جامعي مكرر", i => seen[i.sid] > 1]
      ];

      const bar = L => { const t = tally(L); return `<span class="kb">${t.map((v, k) => v ? `<i style="flex:${v};background:${SEG[k][2]}"></i>` : "").join("")}</span>`; };
      const note = L => {
        const t = tally(L), wait = t[1] + t[3] + t[5];
        return [t[2] ? `🟠 ${t[2]} راجع` : "", wait ? `⏳ ${wait} ينتظر` : "", t[0] ? `✓ ${t[0]} مكتمل` : "", t[4] ? `🔴 ${t[4]} مرفوض` : ""].filter(Boolean).join(" · ");
      };
      const lvChip = (lv, label) => { const L = cell("", lv), d = tally(L)[2]; return `<button class="kchip${BS.lv === lv ? " on" : ""}" data-lv="${esc(lv)}">${esc(label)} <b>${L.length}</b>${d ? '<i class="kdot"></i>' : ""}</button>`; };
      const mrow = (mk, label) => { const L = cell(mk, BS.lv); return `<button class="kmr${BS.mj === mk ? " on" : ""}" data-m="${esc(mk)}"><span><b>${esc(label)}</b><small>${note(L)}</small></span><span class="kmn">${L.length}</span>${bar(L)}</button>`; };

      const T = tally(ITEMS), done = ITEMS.length ? Math.round(T[0] / ITEMS.length * 100) : 0;
      const nB = ITEMS.filter(i => i.program === "bsc").length, nD = ITEMS.length - nB;

      const S = cell(BS.mj, BS.lv);
      const FLT = [["all", "الكل", () => 1], ["diff", "🟠 يختلف", SEG[2][3]], ["ok", "🔵 مطابق", SEG[1][3]], ["miss", "⚪ بلا مقارنة", SEG[3][3]], ["done", "🟢 مكتمل", SEG[0][3]], ["rej", "🔴 مرفوض", SEG[4][3]], ["edit", "🟣 طلب تعديل", SEG[5][3]]];
      const ft = FLT.find(x => x[0] === BS.f) || FLT[0];
      const pbOn = PB.find(x => x[0] === BS.pb);
      const SL = S.filter(ft[2]).filter(i => !pbOn || pbOn[2](i)).sort((a, z) => rankOf(a) - rankOf(z) || String(a.name).localeCompare(String(z.name), "ar"));
      const pend = S.filter(i => i.status === "pending"), nX = pend.filter(i => i.excel).length;
      const pbCnt = PB.map(x => [x, S.filter(x[2]).length]).filter(x => x[1]);
      const title = (BS.pg === "dip" ? "دبلوم" : "بكالريوس") + " · " + (BS.mj ? mjOf(BS.mj).t : "كل التخصصات") + " · " + (BS.lv ? "المستوى " + BS.lv : "كل المستويات");

      b.innerHTML = `
        <div class="kst">
          <div><b>${ITEMS.length}</b><span>كل الطلبات</span></div>
          <div><b style="color:#FF9500">${T[2]}</b><span>راجعها بنفسك</span></div>
          <div><b style="color:#0A84FF">${T[1] + T[3] + T[5]}</b><span>تنتظر</span></div>
          <div><b style="color:#34C759">${T[0]}</b><span>مكتملة</span></div>
        </div>
        <div class="kpb"><i style="width:${done}%"></i></div>
        <div class="seg kbig" style="margin-bottom:6px">
          <button data-pg="bsc" class="${BS.pg === "bsc" ? "on" : ""}">بكالريوس (${nB})</button>
          <button data-pg="dip" class="${BS.pg === "dip" ? "on" : ""}">دبلوم (${nD})</button>
        </div>

        <div class="kl2">١ · اختر المستوى</div>
        <div class="kchips kbig" id="blv">${lvChip("", "كل المستويات")}${cols.map(l => lvChip(l, l)).join("")}</div>

        <div class="kl2">٢ · اختر التخصص <span style="font-weight:500">(${rows.length})</span></div>
        <div class="list kmlist">${mrow("", "كل التخصصات")}${rows.map(mk => mrow(mk, mjOf(mk).t)).join("")}</div>
        <div class="klg">${SEG.map(s => `<span><i style="background:${s[2]}"></i>${s[1]}</span>`).join("")}</div>

        <div class="kg" id="bp">
          <div style="font-size:17px;font-weight:700;margin-bottom:4px">${esc(title)}</div>
          <div class="sub" style="margin:0 0 10px">${S.length} طلب · ${pend.length} ينتظر المراجعة</div>

          <div class="kact">
            <button class="btn pri" id="bq" ${pend.length ? "" : "disabled"}>⚡ مراجعة سريعة (${pend.length})</button>
            <button class="btn" id="bm" ${nX ? "" : "disabled"}>مطابقة الإكسل واعتماد (${nX})</button>
            <button class="btn" id="ba" ${pend.length ? "" : "disabled"}>اعتماد الكل كما هو (${pend.length})</button>
          </div>
          <div class="sub" style="margin:8px 4px 14px">«مطابقة الإكسل» تأخذ الاسم والتخصص والمستوى من الإكسل ثم تعتمد. «اعتماد الكل» يعتمد بيانات الطلاب كما كتبوها. الأزرار تعمل على المجموعة كلها لا على الفلتر.</div>

          <div class="kl2" style="margin-top:0">الحالة</div>
          <div class="kchips kwrap">${FLT.map(x => `<button class="kchip${BS.f === x[0] ? " on" : ""}" data-bf="${x[0]}">${x[1]} <b>${S.filter(x[2]).length}</b></button>`).join("")}</div>

          <div class="kl2" style="margin-top:0">فحص المشاكل</div>
          <div class="kchips kwrap">${pbCnt.length
            ? pbCnt.map(([x, n]) => `<button class="kchip${BS.pb === x[0] ? " on" : ""}" data-bp="${x[0]}">⚠️ ${x[1]} <b>${n}</b></button>`).join("")
            : '<span class="sub" style="margin:0 4px">✓ لا توجد مشاكل في هذه المجموعة</span>'}</div>

          <div class="list">${SL.slice(0, BS.n).map(rowHtml).join("") || '<div class="empty">لا توجد طلبات بهذا التصنيف.</div>'}${SL.length > BS.n ? `<div class="empty"><button class="btn" id="bmr">عرض المزيد (${SL.length - BS.n})</button></div>` : ""}</div>
        </div>
        <div class="sub" id="bst"></div>`;

      const nv = b.querySelector("#blv"); if (nv) nv.scrollLeft = stLv;
      if (kv) kv.scrollTop = stTop;

      b.querySelectorAll("[data-pg]").forEach(x => { x.onclick = () => { BS.pg = x.dataset.pg; BS.mj = ""; BS.lv = ""; BS.f = "all"; BS.pb = ""; BS.n = 80; batchView(b); }; });
      b.querySelectorAll("[data-lv]").forEach(x => { x.onclick = () => { BS.lv = x.dataset.lv; BS.f = "all"; BS.pb = ""; BS.n = 80; batchView(b); }; });
      b.querySelectorAll(".kmr").forEach(x => {
        x.onclick = () => {
          BS.mj = x.dataset.m; BS.f = "all"; BS.pb = ""; BS.n = 80;
          batchView(b);
          const p = b.querySelector("#bp");
          if (p && p.scrollIntoView) p.scrollIntoView({ behavior: "smooth", block: "start" });
        };
      });
      b.querySelectorAll("[data-bf]").forEach(x => { x.onclick = () => { BS.f = x.dataset.bf; BS.n = 80; batchView(b); }; });
      b.querySelectorAll("[data-bp]").forEach(x => { x.onclick = () => { BS.pb = BS.pb === x.dataset.bp ? "" : x.dataset.bp; BS.n = 80; batchView(b); }; });
      b.querySelectorAll("[data-bid]").forEach(r => { r.onclick = () => review(ITEMS.find(i => i.id === r.dataset.bid)); });
      const more = b.querySelector("#bmr");
      if (more) more.onclick = () => { BS.n += 80; batchView(b); };

      b.querySelector("#bq").onclick = () => quick(pend.slice().sort((a, z) => rankOf(a) - rankOf(z)));
      b.querySelector("#bm").onclick = () => bulkRun(b, pend.filter(i => i.excel), matchData, "مطابقة الإكسل واعتماد؟", `ستُدخل بيانات الإكسل لـ ${nX} طالبًا ثم يُعتمدون. من لا يوجد في الإكسل لا يتأثر.`);
      b.querySelector("#ba").onclick = () => bulkRun(b, pend, curData, "اعتماد الكل كما هو؟", `سيُعتمد ${pend.length} طلبًا ببياناتهم الحالية.`);
    }

    async function bulkRun(b, L, build, title, text) {
      if (!L.length) return;
      if (!await confirmBox(title, text, "تنفيذ")) return;
      const st = b.querySelector("#bst");
      let ok = 0, fail = 0;
      for (let n = 0; n < L.length; n++) {
        st.textContent = "جارٍ التنفيذ... " + (n + 1) + " / " + L.length;
        try { await call("adminCardReqSave", { id: L[n].id, action: "approve", data: build(L[n]) }); ok++; } catch (e) { fail++; }
      }
      st.textContent = "";
      toast(fail ? `اعتُمد ${ok} وفشل ${fail}` : "اعتُمد " + ok + " طلبًا", fail ? "bad" : undefined);
      load();
    }


    /* ───── التبويب 3: الإنتاج ───── */

    function prodView(b) {
      const data = ITEMS.filter(i => i.final && (P.st === "all" ? 1 : i.status === P.st)).map(i => ({ it: i, c: cd(i) }));
      const grp = ({ c }) => c.elec ? "كهرباء" : (c.dept || "");
      const U = f => [...new Set(data.map(f).filter(Boolean))].sort((a, z) => String(a).localeCompare(String(z), "ar"));

      const L = data.filter(({ it, c }) =>
        (!P.pg || c.program === P.pg) &&
        (!P.mj || (P.mj === ELEC ? c.elec : it.final.major === P.mj)) &&
        (!P.lv || c.level === P.lv) && (!P.b || c.batch === P.b))
        .sort((a, z) => grp(a).localeCompare(grp(z), "ar") || (a.c.dept || "").localeCompare(z.c.dept || "", "ar") ||
          (a.c.spec || "").localeCompare(z.c.spec || "", "ar") || (a.c.level || "").localeCompare(z.c.level || "", "ar") ||
          (a.c.name || "").localeCompare(z.c.name || "", "ar"));

      const so = (k, a, ph) => `<select data-p="${k}"><option value="">${ph}</option>${a.map(([v, t]) => `<option value="${esc(v)}" ${v === P[k] ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
      const parts = Math.ceil(L.length / PART);

      b.innerHTML = `
        <p class="sub">تُرسم البطاقات في جهازك ولا تُخزَّن. كل صفحة A4 فيها 10 بطاقات بمقاس ${CW}×${CH} مم بعد القص، مع هامش قص وعلامات. <b>اطبع بمقياس 100% (Actual size) ودون «ملاءمة الصفحة»</b>، وجرّب «صفحة تجريبية» أولًا.</p>
        <div class="fld"><label>الحالة</label><select data-p="st"><option value="approved" ${P.st === "approved" ? "selected" : ""}>معتمد (لم يُطبع)</option><option value="printed" ${P.st === "printed" ? "selected" : ""}>مطبوع (إعادة طباعة)</option><option value="all" ${P.st === "all" ? "selected" : ""}>الكل</option></select></div>
        <div class="fld"><label>البرنامج</label>${so("pg", [["bsc", "بكالريوس"], ["dip", "دبلوم"]], "الكل")}</div>
        <div class="fld"><label>التخصص</label>${so("mj", [[ELEC, "⚡ الكهرباء (كل الأقسام معًا)"], ...CFG.majors.map(m => [m.k, m.t])], "الكل")}</div>
        <div class="fld"><label>المستوى</label>${so("lv", U(({ c }) => c.level).map(v => [v, v]), "الكل")}</div>
        <div class="fld"><label>الدفعة</label>${so("b", U(({ c }) => c.batch).map(v => [v, v]), "الكل")}</div>
        <div class="fld"><label>تاريخ الإصدار</label><input type="date" data-p="issue" value="${P.issue}"></div>
        <div class="fld"><label>تاريخ الانتهاء</label><input type="date" data-p="exp" value="${P.exp}"></div>
        <div class="sub"><b>${L.length}</b> بطاقة · ${Math.ceil(L.length / 10)} صفحة A4</div>
        <canvas id="kv" style="width:100%;margin:8px 0" ${L.length ? "" : "hidden"}></canvas>
        <label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" id="km" ${P.mark ? "checked" : ""} style="width:20px;height:20px"> اسألني عن تعليمها «مطبوع» بعد إنشاء الملف</label>
        <div class="row"><button class="btn" id="kt" ${L.length ? "" : "disabled"}>🧪 صفحة تجريبية (أول 10 بطاقات)</button></div>
        <div id="kp" class="list" style="margin-top:12px">${Array.from({ length: parts }, (_, k) => `
          <div class="rs"><div class="who"><b>الجزء ${k + 1}</b><span>البطاقات ${k * PART + 1} – ${Math.min(L.length, (k + 1) * PART)}</span></div>
          <button class="btn sm pri" data-pt="${k}">إنشاء PDF</button></div>`).join("") || '<div class="empty">لا توجد بطاقات معتمدة في هذه الفئة.</div>'}</div>
        <div class="sub" id="kst"></div>`;

      b.querySelectorAll("[data-p]").forEach(s => {
        s.onchange = () => {
          P[s.dataset.p] = s.value;
          if (s.dataset.p === "issue" && !P.expT) P.exp = addY(s.value);
          if (s.dataset.p === "exp") P.expT = 1;
          prodView(b);
        };
      });
      b.querySelector("#km").onchange = e => { P.mark = e.target.checked ? 1 : 0; };
      b.querySelector("#kt").onclick = e => gen(L.slice(0, 10), "test", e.currentTarget, b, true);
      b.querySelectorAll("[data-pt]").forEach(x => {
        x.onclick = () => gen(L.slice(+x.dataset.pt * PART, (+x.dataset.pt + 1) * PART), +x.dataset.pt + 1, x, b, false);
      });

      if (L.length) {
        fonts().then(async () => {
          const c = b.querySelector("#kv");
          if (c) draw(c, L[0].c, { ...await opts(false), photo: await getPhoto(L[0].it) });
        });
      }
    }

    async function gen(list, k, btn, b, test) {
      let miss = 0, done = false;
      await busy(btn, async () => {
        await Promise.all([libPdf(), fonts()]);
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({ unit: "mm", format: "a4" });
        const c = document.createElement("canvas");
        const O = await opts(true);
        const st = b.querySelector("#kst");

        for (let n = 0; n < list.length; n++) {
          if (n && n % 10 === 0) pdf.addPage();
          const pos = n % 10;
          const x = X0 + (pos % 2) * (CW + GX), y = Y0 + Math.floor(pos / 2) * (CH + GY);
          const ph = await getPhoto(list[n].it);
          if (list[n].it.photo && !ph) miss++;
          draw(c, list[n].c, { ...O, photo: ph });
          pdf.addImage(c.toDataURL("image/jpeg", .92), "JPEG", x - BX, y - BY, CW + 2 * BX, CH + 2 * BY);
          marks(pdf, x, y);
          if (n % 4 === 3) { st.textContent = "جارٍ الإنشاء... " + (n + 1) + " / " + list.length; await new Promise(r => setTimeout(r)); }
        }
        pdf.save(test ? "cards-test.pdf" : "student-cards-part-" + k + ".pdf");
        st.textContent = "";
        done = true;
        toast(miss ? "تعذّر تحميل " + miss + " صورة، حدّث الصفحة وأعد المحاولة." : (test ? "تم إنشاء الصفحة التجريبية" : "تم إنشاء الجزء " + k), miss ? "bad" : undefined);
      });

      if (done && !test && !miss && P.mark) {
        const ids = list.filter(x => x.it.status === "approved").map(x => x.it.id);
        if (ids.length && await confirmBox("تعليمها كمطبوعة؟", `هل نزل ملف PDF وفُتح سليمًا، وسيُطبع؟ سيُعلَّم ${ids.length} طلبًا «مطبوع» ويختفون من قائمة المعتمد.`, "نعم، علّمها")) {
          try { await call("adminCardReqBulk", { action: "printed", ids }); load(); } catch (e) { toast(e.message, "bad"); }
        }
      }
    }


    /* ───── التبويب 4: الإعدادات ───── */

    function cfgView(b) {
      const c = JSON.parse(JSON.stringify(CFG));
      const T = (k, l, m) => `<div class="fld"><label>${l}</label><input data-c="${k}" value="${esc(c[k] || "")}" maxlength="${m || 80}"></div>`;
      const lvr = () => c.levels.map((x, i) => `
        <div style="display:flex;gap:6px;margin-bottom:6px">
          <input data-lb="${i}" placeholder="الدفعة" value="${esc(x.b)}" style="flex:0 0 96px">
          <input data-ll="${i}" placeholder="المستوى" value="${esc(x.l)}" style="flex:1">
          <button class="btn sm dng" data-ld="${i}">×</button>
        </div>`).join("");
      const mjr = () => c.majors.map((m, i) => `
        <div class="kg" style="padding:10px;margin-bottom:8px">
          <div style="display:flex;gap:6px;margin-bottom:6px">
            <input data-mk="${i}" placeholder="مفتاح إنجليزي" value="${esc(m.k)}" dir="ltr" style="flex:0 0 120px">
            <input data-mt="${i}" placeholder="الاسم في الاستمارة" value="${esc(m.t)}" style="flex:1">
            <button class="btn sm dng" data-md="${i}">×</button>
          </div>
          <div style="display:flex;gap:6px">
            <input data-mdp="${i}" placeholder="القسم على البطاقة" value="${esc(m.dept)}" style="flex:1">
            <input data-msp="${i}" placeholder="التخصص (اختياري)" value="${esc(m.spec)}" style="flex:1">
          </div>
        </div>`).join("");
      const lg = (k, l) => `
        <div class="fld"><label>${l}</label>
          <div style="display:flex;gap:10px;align-items:center">
            <img id="im-${k}" alt="" style="width:64px;height:64px;object-fit:contain;border-radius:12px;background:#fff;box-shadow:0 0 0 .5px var(--bd)" ${c[k] ? `src="${esc(c[k])}"` : "hidden"}>
            <label class="btn" style="cursor:pointer">رفع<input type="file" data-lg="${k}" accept="image/*" hidden></label>
          </div>
        </div>`;

      b.innerHTML = `
        <canvas id="cv" style="width:100%;margin-bottom:14px"></canvas>
        <div class="sub">المعاينة تتحدّث فورًا بما تكتبه، ولا تُحفظ إلا بزر «حفظ».</div>
        ${T("l1", "السطر الأول (الوزارة)")}${T("l2", "السطر الثاني (العمادة)")}${T("l3", "الكلية (تظهر فوق بيانات الطالب)")}
        ${T("bsc", "كلمة البكالريوس على البطاقة", 30)}${T("dip", "كلمة الدبلوم على البطاقة", 30)}
        <div class="fld"><label>لون البطاقة</label><input data-c="color" type="color" value="${esc(c.color)}"></div>
        <div class="fld"><label>مدة الصلاحية (سنوات)</label><input data-c="years" type="number" min="1" max="15" value="${c.years}"></div>
        ${lg("logo", "شعار الجامعة (يمين البطاقة، PNG شفاف يُفضَّل)")}${lg("logo2", "شعار وزارة التعليم العالي (يسار البطاقة)")}
        <div class="fld"><label>مستويات البكالريوس (افصل بفاصلة)</label><input data-cl="lvb" value="${esc(c.lvb.join("، "))}"></div>
        <div class="fld"><label>مستويات الدبلوم (افصل بفاصلة)</label><input data-cl="lvd" value="${esc(c.lvd.join("، "))}"></div>
        <div class="fld"><label>التخصصات (الاستمارة ← ما يُكتب على البطاقة)</label><div id="cm">${mjr()}</div><button class="btn sm" id="cma">+ تخصص</button></div>
        <div class="fld"><label>المستوى حسب الدفعة (للمقارنة مع الإكسل)</label><div id="cl">${lvr()}</div><button class="btn sm" id="cla">+ دفعة</button></div>
        <div class="fld"><label>استقبال الطلبات من الطلاب</label><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-co ${c.open !== false ? "checked" : ""} style="width:20px;height:20px"> مفتوح</label></div>
        ${T("msg", "رسالة تظهر للطلاب عند الإغلاق", 200)}
        <div class="row"><button class="btn pri" id="cs">حفظ</button></div>`;

      const g = s => b.querySelector(s);
      const rl = () => { g("#cl").innerHTML = lvr(); };
      const rm = () => { g("#cm").innerHTML = mjr(); };

      let tm = null;
      const prev = () => {
        clearTimeout(tm);
        tm = setTimeout(async () => {
          await fonts();
          const [a, z] = await Promise.all([c.logo ? loadImg(c.logo) : null, c.logo2 ? loadImg(c.logo2) : null]);
          const m = c.majors[0] || { k: "", t: "", dept: "الهندسة المدنية", spec: "" };
          const cv = g("#cv");
          if (!cv) return;
          const e = new Date(), x = new Date();
          x.setFullYear(x.getFullYear() + (c.years || 5));
          draw(cv, { name: "إسماعيل محمود محمد إسماعيل", id: "11443546", program: "bsc", dept: m.dept, spec: m.spec, level: c.lvb[0] || "الأولى", blood: "A+", elec: false },
            { cfg: c, logo: a, logo2: z, photo: null, issue: e, expiry: x, print: false });
        }, 250);
      };
      prev();

      b.oninput = e => {
        const d = e.target.dataset, v = e.target.value;
        if (d.co !== undefined) { c.open = e.target.checked; return; }
        if (d.c) c[d.c] = e.target.type === "number" ? +v : v;
        else if (d.cl) c[d.cl] = v.split(/[,،]/).map(s => s.trim()).filter(Boolean);
        else if (d.lb !== undefined) c.levels[+d.lb].b = v;
        else if (d.ll !== undefined) c.levels[+d.ll].l = v;
        else if (d.mk !== undefined) c.majors[+d.mk].k = v;
        else if (d.mt !== undefined) c.majors[+d.mt].t = v;
        else if (d.mdp !== undefined) c.majors[+d.mdp].dept = v;
        else if (d.msp !== undefined) c.majors[+d.msp].spec = v;
        else return;
        prev();
      };

      b.onclick = e => {
        const t = e.target.closest("[data-ld],[data-md],#cla,#cma");
        if (!t) return;
        if (t.dataset.ld !== undefined) { c.levels.splice(+t.dataset.ld, 1); rl(); }
        else if (t.dataset.md !== undefined) { c.majors.splice(+t.dataset.md, 1); rm(); prev(); }
        else if (t.id === "cla") { c.levels.push({ b: "", l: "" }); rl(); }
        else { c.majors.push({ k: "", t: "", dept: "", spec: "" }); rm(); }
      };

      b.onchange = async e => {
        const k = e.target.dataset.lg;
        if (!k) return;
        const f = e.target.files[0];
        e.target.value = "";
        if (!f) return;
        try {
          const im = await new Promise((ok, no) => {
            const i = new Image(), u = URL.createObjectURL(f);
            i.onload = () => ok(i); i.onerror = () => no(new Error("تعذّرت قراءة الصورة.")); i.src = u;
          });
          const s = Math.min(1, 512 / Math.max(im.width, im.height)), cv = document.createElement("canvas");
          cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s);
          cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
          const r = await call("adminCardLogo", { data: cv.toDataURL("image/png") });
          c[k] = r.url;
          const p = g("#im-" + k);
          p.src = r.url; p.hidden = false;
          toast("رُفع الشعار");
          prev();
        } catch (err) {
          toast(/صلاح|403/.test(err.message) ? "رفع الشعار يحتاج صلاحية «إعدادات الموقع»." : err.message, "bad");
        }
      };

      g("#cs").onclick = e => busy(e.currentTarget, async () => {
        c.levels = c.levels.filter(x => nb(x.b) && x.l.trim()).map(x => ({ b: nb(x.b), l: x.l.trim() }));
        c.majors = c.majors.filter(m => m.k && m.t).map(m => ({ ...m, spec: nz(m.spec) === nz(m.dept) ? "" : m.spec }));
        await call("adminCardCfgSave", { cfg: c });
        P.expT = 0;
        toast("حُفظت الإعدادات");
        load();
      });
    }

    load();
  };


  /* ══════════ 6) التصميم البصري (iOS) محصور في نافذة البطاقات ══════════ */

  const KV_L = "--bg:#F2F2F7;--card:#fff;--bd:rgba(60,60,67,.16);--t1:#000;--t2:rgba(60,60,67,.62);--fill:rgba(118,118,128,.12);--tint:#007AFF;--ok:#34C759;--bad:#FF3B30;--warn:#FF9500";
  const KV_D = "--bg:#000;--card:#1C1C1E;--bd:rgba(84,84,88,.55);--t1:#fff;--t2:rgba(235,235,245,.6);--fill:rgba(118,118,128,.24);--tint:#0A84FF;--ok:#30D158;--bad:#FF453A;--warn:#FF9F0A";

  const KCSS = `
  #toasts{z-index:100001!important}
  #kov,dialog.kx{${KV_L};font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","SF Arabic","Segoe UI",Cairo,Tahoma,sans-serif;-webkit-font-smoothing:antialiased;color:var(--t1)}
  body[data-theme=dark] #kov,body[data-theme=dark] dialog.kx{${KV_D}}
  @media (prefers-color-scheme:dark){body:not([data-theme]) #kov,body:not([data-theme]) dialog.kx{${KV_D}}}
  #kov{background:var(--bg)!important;color:var(--t1)!important;padding:0!important}
  #kov .kbar{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;
    padding:calc(env(safe-area-inset-top,0px) + 10px) 16px 10px;background:color-mix(in srgb,var(--bg) 78%,transparent);
    -webkit-backdrop-filter:saturate(180%) blur(22px);backdrop-filter:saturate(180%) blur(22px);border-bottom:.5px solid var(--bd)}
  #kov .kbar h3{font-size:22px;font-weight:700;margin:0}
  #kbx{max-width:720px;margin:0 auto;padding:16px 16px calc(env(safe-area-inset-bottom,0px) + 40px)}

  :is(#kov,dialog.kx) .seg{display:flex;padding:2px;border-radius:10px;background:var(--fill)}
  :is(#kov,dialog.kx) .seg button{flex:1;height:32px;border:0;border-radius:8px;background:transparent;color:var(--t1);font:inherit;font-size:13px;font-weight:600;cursor:pointer;transition:background .25s,box-shadow .25s}
  :is(#kov,dialog.kx) .seg button.on{background:var(--card);box-shadow:0 3px 8px rgba(0,0,0,.12),0 3px 1px rgba(0,0,0,.04)}
  body[data-theme=dark] :is(#kov,dialog.kx) .seg button.on{background:#636366}
  :is(#kov,dialog.kx) .sub{font-size:13px;line-height:1.7;color:var(--t2);margin:0 4px 12px}
  :is(#kov,dialog.kx) .fld{margin-bottom:14px}
  :is(#kov,dialog.kx) .fld>label{display:block;font-size:13px;color:var(--t2);margin:0 6px 6px}
  :is(#kov,dialog.kx) select,:is(#kov,dialog.kx) input:not([type=checkbox]):not([type=color]):not([type=file]){
    width:100%;height:44px;padding:0 14px;border:0;border-radius:12px;background:var(--card);color:var(--t1);font:inherit;font-size:16px;outline:none;box-shadow:inset 0 0 0 .5px var(--bd);transition:box-shadow .2s}
  :is(#kov,dialog.kx) select:focus,:is(#kov,dialog.kx) input:focus{box-shadow:inset 0 0 0 2px var(--tint)}
  :is(#kov,dialog.kx) input[type=color]{width:100%;height:44px;border:0;border-radius:12px;background:var(--card);padding:4px}
  :is(#kov,dialog.kx) .btn{display:inline-flex;align-items:center;justify-content:center;height:44px;padding:0 18px;border:0;border-radius:12px;
    background:color-mix(in srgb,var(--tint) 14%,transparent);color:var(--tint);font:inherit;font-size:16px;font-weight:600;cursor:pointer;transition:opacity .15s,transform .15s;text-decoration:none}
  :is(#kov,dialog.kx) .btn:active{opacity:.6;transform:scale(.97)}
  :is(#kov,dialog.kx) .btn.pri{background:var(--tint);color:#fff}
  :is(#kov,dialog.kx) .btn.dng,:is(#kov,dialog.kx) .btn.danger{background:color-mix(in srgb,var(--bad) 14%,transparent);color:var(--bad)}
  :is(#kov,dialog.kx) .btn.sm{height:34px;padding:0 14px;border-radius:17px;font-size:14px}
  :is(#kov,dialog.kx) .btn:disabled{opacity:.35;pointer-events:none}
  :is(#kov,dialog.kx) .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
  :is(#kov,dialog.kx) .row .btn{flex:1}
  #kov .kbar .btn{background:transparent;color:var(--tint)}

  #kov .list{background:var(--card);border-radius:16px;overflow:hidden;box-shadow:0 0 0 .5px var(--bd)}
  #kov .rs{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:.5px solid var(--bd);transition:background .15s}
  #kov .rs:last-child{border-bottom:0}
  #kov .rs[data-id]:active,#kov .rs[data-bid]:active{background:var(--fill)}
  #kov .who{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
  #kov .who b{font-size:16px;font-weight:600}
  #kov .who span{font-size:13px;color:var(--t2)}
  #kov .badge{display:inline-flex;align-items:center;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600;white-space:nowrap}
  #kov .empty{padding:36px 16px;text-align:center;color:var(--t2);line-height:1.9}
  #kov .kth{width:44px;height:58px;object-fit:cover;border-radius:8px;background:var(--fill);flex-shrink:0}
  #kov .kph{display:grid;place-items:center;background:var(--fill);font-size:22px;color:var(--t2)}
  #kov .kg{background:var(--card);border-radius:16px;padding:14px;margin-bottom:12px;box-shadow:0 0 0 .5px var(--bd)}
  #kov canvas{border:0;border-radius:18px;box-shadow:0 10px 30px rgba(0,0,0,.18);background:#fff}
  #kov .sk{height:56px;border-radius:14px;margin-bottom:8px;background:linear-gradient(90deg,var(--fill),transparent,var(--fill));background-size:200% 100%;animation:ksh 1.2s infinite linear}
  @keyframes ksh{to{background-position:-200% 0}}
  #kov .kchips{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 12px;scrollbar-width:none}
  #kov .kchips::-webkit-scrollbar{display:none}
  #kov .kchip{flex:0 0 auto;height:34px;padding:0 14px;border:0;border-radius:17px;background:var(--fill);color:var(--t1);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
  #kov .kchip b{margin-inline-start:4px;color:var(--t2);font-weight:700}
  #kov .kchip.on{background:var(--tint);color:#fff}
  #kov .kchip.on b{color:#fff}

  #kov .kq{position:fixed;inset:0;z-index:1000;background:var(--bg);overflow:auto;padding:calc(env(safe-area-inset-top,0px) + 14px) 16px calc(env(safe-area-inset-bottom,0px) + 24px)}
  #kov .kqw{max-width:520px;margin:0 auto}
  #kov .kqh{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}
  #kov .kqh b{font-size:15px;color:var(--t2)}
  #kov .kqp{display:flex;gap:14px;align-items:center;margin-bottom:14px}
  #kov .kqp img{width:120px;height:160px;object-fit:cover;border-radius:16px;background:var(--fill);box-shadow:0 8px 24px rgba(0,0,0,.2);display:block}
  #kov .kqt{margin-bottom:14px}
  #kov .kqr{display:grid;grid-template-columns:64px 1fr 1fr;gap:8px;padding:10px 14px;border-bottom:.5px solid var(--bd);font-size:14px}
  #kov .kqr:last-child{border-bottom:0}
  #kov .kqr .kl{color:var(--t2);font-size:13px}
  #kov .kqr.kh{font-size:12px;color:var(--t2);font-weight:600}
  #kov .kqr.kd{background:color-mix(in srgb,var(--warn) 14%,transparent)}
  #kov .kqr.kd span:not(.kl){color:var(--warn);font-weight:700}
  #kov .ok-big{width:72px;height:72px;border-radius:50%;margin:40px auto 14px;display:grid;place-items:center;font-size:34px;background:color-mix(in srgb,var(--ok) 16%,transparent);color:var(--ok)}
  #kov .kqw h3{text-align:center;font-size:22px;margin-bottom:6px}
  #kov .kl2{font-size:13px;font-weight:700;color:var(--t2);margin:14px 4px 6px}
  #kov details.km{margin-bottom:8px;background:var(--fill);border-radius:12px;padding:8px 10px}
  #kov details.km>summary{display:flex;flex-wrap:wrap;align-items:center;gap:6px;color:var(--t1);font-size:14px;cursor:pointer}
  #kov details.km>summary .kc{margin-inline-start:auto;font-size:12px;color:var(--t2)}
  #kov .kpb{height:6px;border-radius:3px;background:var(--fill);overflow:hidden;margin:10px 0}
  #kov .kpb i{display:block;height:100%;background:var(--ok);border-radius:3px;transition:width .4s}

  #kov .klg{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:12px;color:var(--t2);margin:6px 4px 12px}
  #kov .klg span{display:inline-flex;align-items:center;gap:5px}
  #kov .klg i{width:10px;height:10px;border-radius:50%;display:inline-block}
  #kov .kst{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:8px}
  #kov .kst>div{background:var(--card);border-radius:14px;padding:10px 4px;text-align:center;box-shadow:0 0 0 .5px var(--bd)}
  #kov .kst b{display:block;font-size:22px;font-weight:800}
  #kov .kst span{font-size:11.5px;color:var(--t2)}
  #kov .kmw{overflow-x:auto;margin:0 -4px 14px;padding:4px}
  #kov .kmx{display:grid;gap:6px;width:100%}
  #kov .kcell{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-height:62px;padding:8px 6px;border:0;border-radius:12px;background:var(--card);color:var(--t1);font:inherit;font-size:12px;box-shadow:0 0 0 .5px var(--bd);cursor:pointer;transition:transform .15s,box-shadow .15s}
  #kov .kcell:active{transform:scale(.96)}
  #kov .kcell b{font-size:18px;font-weight:800}
  #kov .kcell small{font-size:11px;color:var(--t2);white-space:nowrap}
  #kov .kcell.on{box-shadow:0 0 0 2px var(--tint)}
  #kov .kcell.kz{background:transparent;box-shadow:none;color:var(--t2);cursor:default}
  #kov .kcell.kh{background:var(--fill);font-weight:700;font-size:13px;box-shadow:none}
  #kov .kcell.kh.on{background:var(--tint);color:#fff}
  #kov .kcell.kh b{font-size:12px;font-weight:600;opacity:.75}
  #kov .kcell.kr{position:sticky;inset-inline-start:0;z-index:1;align-items:flex-start;text-align:start}
  #kov .kb{display:flex;width:100%;height:6px;border-radius:3px;overflow:hidden;gap:1px;background:var(--fill)}
  #kov .kb i{display:block;min-width:3px}
  #kov #bp{scroll-margin-top:70px}
  #kov .rs.kro{align-items:flex-start}
  #kov .kdf{margin-top:6px;padding:8px;border-radius:10px;background:color-mix(in srgb,var(--warn) 12%,transparent);font-size:12.5px}
  #kov .kd0,#kov .kd1{display:grid;grid-template-columns:44px 1fr 1fr;gap:6px;align-items:baseline}
  #kov .kd0 span{font-size:11px;color:var(--t2)!important;font-weight:600}
  #kov .kd1{margin-top:3px}
  #kov .kd1 u{text-decoration:none;font-weight:700;color:var(--warn)}
  #kov .kd1 span{color:var(--t1)!important;font-size:12.5px!important}
  #kov .kd1 span.kx2{color:var(--ok)!important;font-weight:700}
  #kov{-webkit-tap-highlight-color:transparent}
  #kov button{touch-action:manipulation}
  #kov .seg.kbig button{height:40px;font-size:15px}
  #kov .kchips.kbig{scroll-snap-type:x proximity;padding-bottom:12px}
  #kov .kchips.kbig .kchip{height:44px;padding:0 16px;font-size:15px;scroll-snap-align:start}
  #kov .kchips.kwrap{flex-wrap:wrap;overflow:visible}
  #kov .kchips.kwrap .kchip{height:40px}
  #kov .kchip .kdot{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--warn);margin-inline-start:6px}
  #kov .kmlist{margin-bottom:4px}
  #kov .kmr{display:grid;grid-template-columns:1fr auto;gap:8px 10px;align-items:center;width:100%;min-height:64px;padding:10px 14px;border:0;border-bottom:.5px solid var(--bd);border-inline-start:4px solid transparent;background:var(--card);color:var(--t1);font:inherit;text-align:start;cursor:pointer}
  #kov .kmr:last-child{border-bottom:0}
  #kov .kmr:active{background:var(--fill)}
  #kov .kmr.on{background:color-mix(in srgb,var(--tint) 12%,var(--card));border-inline-start-color:var(--tint)}
  #kov .kmr b{font-size:16px;font-weight:600}
  #kov .kmr small{display:block;font-size:12.5px;color:var(--t2);margin-top:2px}
  #kov .kmr .kmn{font-size:22px;font-weight:800}
  #kov .kmr .kb{grid-column:1/-1}
  #kov .kact{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  #kov .kact .btn{height:50px;font-size:15px;padding:0 10px}
  #kov .kact .btn.pri{grid-column:1/-1}
  dialog.kx{border:0;border-radius:22px;padding:18px;background:var(--bg);width:min(92vw,460px);max-height:88vh;overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.35)}
  dialog.kx::backdrop{background:rgba(0,0,0,.35);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
  dialog.kx h3{font-size:20px;font-weight:700;margin:0 0 12px}
  dialog.kx .badge{display:inline-flex;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600}
  `;

  function injectStyle() {
    if (document.getElementById("kcss")) return;
    const s = document.createElement("style");
    s.id = "kcss"; s.textContent = KCSS;
    document.head.append(s);
  }


  /* ══════════ 7) التسجيل والتشغيل ══════════ */

  if (typeof CESS_SEC !== "undefined") CESS_SEC.cards = APP;

  function openCards() {
    injectStyle();
    const old = document.getElementById("kov");
    if (old) old.remove();

    const o = document.createElement("div");
    o.id = "kov";
    o.style.cssText = "position:fixed;inset:0;z-index:999;overflow:auto";
    o.innerHTML =
      '<div class="kbar"><h3>بطاقات الطلاب <small style="font-size:11px;font-weight:500;opacity:.5">' + VERSION + '</small></h3><button class="btn sm" id="kcx">إغلاق</button></div>' +
      '<div id="kbx"></div>';
    document.body.append(o);
    document.body.style.overflow = "hidden";
    dlg.classList.add("kx");

    const close = () => {
      document.removeEventListener("keydown", esc2);
      o.remove();
      document.body.style.overflow = "";
      dlg.classList.remove("kx");
    };
    const esc2 = e => { if (e.key === "Escape" && !dlg.open && !o.querySelector(".kq")) close(); };
    document.addEventListener("keydown", esc2);
    o.querySelector("#kcx").onclick = close;
    APP(o.querySelector("#kbx"));
  }

  function addBtn() {
    const a = document.getElementById("add");
    if (!a) return false;
    if (!document.getElementById("kcb")) {
      a.insertAdjacentHTML("beforebegin", '<button class="btn" id="kcb">🪪 بطاقات</button>');
      document.getElementById("kcb").onclick = openCards;
    }
    return true;
  }
  if (!addBtn()) {
    const mo = new MutationObserver(() => { if (addBtn()) mo.disconnect(); });
    mo.observe(document.body, { childList: true, subtree: true });
  }


  /* ══════════ 8) لوحة ألوان جاهزة داخل الإعدادات (إضافة فقط) ══════════ */

  const PALETTE = [["#BFD38A", "زيتوني"], ["#8FD3C1", "فيروزي"], ["#9CC9F5", "سماوي"], ["#B9A8F0", "بنفسجي"], ["#F5C86B", "ذهبي"], ["#F4A9A8", "مرجاني"], ["#A9BFD6", "رمادي أزرق"], ["#8CCB92", "أخضر"]];

  function addSwatches() {
    document.querySelectorAll('input[data-c="color"]').forEach(inp => {
      if (inp.dataset.sw) return;
      inp.dataset.sw = "1";
      const box = document.createElement("div");
      box.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px";
      const hint = document.createElement("div");
      hint.className = "sub";
      const mark = () => {
        const v = inp.value.toLowerCase(), n = parseInt(v.slice(1), 16);
        const L = ((n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114) / 255;
        box.querySelectorAll("button").forEach(bt => { bt.style.boxShadow = bt.dataset.h === v ? "0 0 0 3px var(--tint,#007AFF)" : "none"; });
        hint.textContent = L < .5 ? "⚠️ لون داكن: قد يصعب قراءة نص الرأس، يُفضَّل لون أفتح." : "";
      };
      PALETTE.forEach(([h, n]) => {
        const bt = document.createElement("button");
        bt.type = "button"; bt.textContent = n; bt.dataset.h = h.toLowerCase();
        bt.style.cssText = "border:0;border-radius:17px;padding:8px 14px;font:inherit;font-size:14px;font-weight:600;cursor:pointer;color:#111;background:" + h;
        bt.onclick = () => { inp.value = h; inp.dispatchEvent(new Event("input", { bubbles: true })); mark(); };
        box.append(bt);
      });
      inp.before(box);
      inp.after(hint);
      inp.addEventListener("input", mark);
      mark();
    });
  }
  new MutationObserver(addSwatches).observe(document.body, { childList: true, subtree: true });
  addSwatches();

})();
