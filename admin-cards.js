(function () {

  /* ══════════════════════════════════════════════════════════════
     1) الثوابت والإعدادات العامة
     ══════════════════════════════════════════════════════════════ */

  const VERSION = "v9";

  const FF = "Cairo,Tahoma,Arial,sans-serif";

  // مقاس البطاقة بالبكسل
  const W = 1011;
  const H = 638;

  // مقاس البطاقة وتخطيط صفحة A4 (مم)
  const CW = 85.6;
  const CH = 54;
  const GX = 8;
  const GY = 4;
  const X0 = (210 - (2 * CW + GX)) / 2;
  const Y0 = (297 - (5 * CH + 4 * GY)) / 2;

  // عدد البطاقات في كل ملف PDF
  const PART = 100;

  const IS = "height:40px;padding:0 10px;border-radius:10px;border:1px solid var(--bd);background:var(--card);color:var(--t1);font:inherit;min-width:0";

  // تخصصات الكهرباء: تُطبع دائمًا معًا (مفاتيح التخصصات في الإعدادات)
const ELEC_KEYS = ["power", "control", "communications", "electronics"];
  const ELEC = "__elec";
  const ELEC_NAME = "الهندسة الكهربائية"; // يُكتب على بطاقات الكهرباء قبل القسم
  const ELEC_SUB = { power: "قدرة", control: "تحكم", communications: "اتصالات", electronics: "إلكترونيات" };
  // كلمات تُعرَّف بها تخصصات الكهرباء (تُفحص في المفتاح والاسم والقسم والتخصص)
  const ELEC_WORDS = ["كهرب", "قدره", "تحكم", "اتصالات", "الكترون"];
  const hasElecWord = (...v) => {
    const t = nz(v.join(" "));
    return ELEC_WORDS.some(w => t.includes(w));
  };
  const isElec = k => {
    if (ELEC_KEYS.includes(k)) return true;
    const m = CFG && CFG.majors.find(m => m.k === k);
    if (!m) return false;
    const t = nz([m.k, m.t, m.dept, m.spec].join(" "));
    return ELEC_WORDS.some(w => t.includes(w));
  };

  const BLOODS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

  const ST = {
    pending:  "بانتظار المراجعة",
    approved: "معتمد",
    printed:  "مطبوع",
    rejected: "مرفوض"
  };

  const BN = {
    name:  "الاسم",
    level: "المستوى",
    major: "التخصص"
  };


  /* ══════════════════════════════════════════════════════════════
     2) الحالة (State)
     ══════════════════════════════════════════════════════════════ */

  let CFG = null;     // إعدادات البطاقة
  let ITEMS = [];     // الطلبات
  let V = "req";      // التبويب الحالي: req | batch | prod | cfg
  let F = { st: "pending", q: "" };  // فلتر الطلبات
  let P = {                           // إعدادات الإنتاج
    st: "approved",
    pg: "",
    mj: "",
    lv: "",
    b: "",
    issue: iso(new Date()),
    exp: "",
    expT: 0,
    mark: 1
  };
  let LGK = "";       // مفتاح الشعارات المحمّلة
  let LGV = [];       // الشعارات المحمّلة


  /* ══════════════════════════════════════════════════════════════
     3) دوال مساعدة
     ══════════════════════════════════════════════════════════════ */

  // تحويل الأرقام العربية/الفارسية إلى لاتينية
  function D(s) {
    return String(s ?? "")
      .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632)
      .replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776);
  }

  // استخراج رقم الدفعة (سنة من 4 أرقام أو رقمين)
  function nb(s) {
    const m = D(s).match(/(?:19|20)\d{2}|\d{2}/);
    return m ? (m[0].length === 2 ? "20" + m[0] : m[0]) : "";
  }

  // توحيد النص العربي للمقارنة
  function nz(s) {
    return String(s || "")
      .replace(/\s+/g, "")
      .replace(/[أإآ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه");
  }

  function iso(d) {
    return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  }

  function fd(d) {
    return d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear();
  }

  // مزج لون مع أبيض/أسود
  function mix(h, t, f) {
    const n = parseInt(h.slice(1), 16);
    const c = [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v + (t - v) * f));
    return "rgb(" + c.join(",") + ")";
  }

  function badge(t, c) {
    return `<span class="badge" style="background:${c}22;color:${c}">${t}</span>`;
  }

  function addY(d) {
    const x = new Date(d + "T00:00:00");
    x.setFullYear(x.getFullYear() + ((CFG && CFG.years) || 5));
    return iso(x);
  }

  function mjOf(k) {
    return CFG.majors.find(m => m.k === k) || { k, t: k, dept: "", spec: "" };
  }

  // بيانات البطاقة النهائية لطلب
  function cd(i) {
    const f = i.final || {};
    const mk = f.major || i.major;
    const m = mjOf(mk);
    const dept = f.dept ?? m.dept;
    const spec = f.spec ?? m.spec;
    return {
      name:    f.name || i.name,
      id:      i.sid,
      program: f.program || i.program,
      dept,
      spec,
      level:   f.level || i.level,
      blood:   f.blood || i.blood,
      batch:   f.batch || (i.excel && i.excel.batch) || "",
      // كهرباء: من المفتاح أو من نص القسم/التخصص نفسه (لا يعتمد على إعدادات التخصصات)
      elec:    isElec(mk) || hasElecWord(dept, spec),
      majT:    m.t,                 // اسم التخصص من الإعدادات (احتياط للفرع)
      majS:    ELEC_SUB[mk] || ""   // اسم الفرع من المفتاح (احتياط أخير)
    };
  }

  // البيانات الحالية للطلب (المعدّلة أو الأصلية)
  function curData(i) {
    const cur = i.final || {
      name: i.name, program: i.program, major: i.major, level: i.level, blood: i.blood
    };
    return {
      name:    cur.name,
      program: cur.program,
      major:   cur.major,
      level:   cur.level,
      blood:   cur.blood,
      dept:    cur.dept ?? mjOf(cur.major).dept,
      spec:    cur.spec ?? mjOf(cur.major).spec
    };
  }

  // البيانات بعد مطابقتها مع الإكسل (نفس منطق زر «استخدام بيانات الإكسل»)
  function matchData(i) {
    const x = i.excel;
    const d = curData(i);
    if (!x) return d;

    if (x.name) d.name = x.name;

    const m = CFG.majors.find(m =>
      (x.dept || x.spec) && nz(m.dept) === nz(x.dept) && nz(m.spec) === nz(x.spec)
    );
    if (m) d.major = m.k;

    if (x.dept || x.spec) {
      d.dept = x.dept;
      d.spec = nz(x.spec) === nz(x.dept) ? "" : x.spec;
    } else if (m) {
      d.dept = m.dept;
      d.spec = m.spec;
    }

    const lvs = d.program === "dip" ? CFG.lvd : CFG.lvb;
    if (lvs.includes(x.level)) d.level = x.level;

    if (BLOODS.includes(x.blood)) d.blood = x.blood;

    return d;
  }


  /* ══════════════════════════════════════════════════════════════
     4) رسم البطاقة (Canvas)
     ══════════════════════════════════════════════════════════════ */

  function loadImg(u) {
    return new Promise(r => {
      const i = new Image();
      i.crossOrigin = "anonymous";
      i.onload = () => r(i);
      i.onerror = () => r(null);
      i.src = u;
    });
  }

  async function fonts() {
    if (!document.getElementById("cf")) {
      const l = document.createElement("link");
      l.id = "cf";
      l.rel = "stylesheet";
      l.href = "https://fonts.googleapis.com/css2?family=Cairo:wght@500;600;700;800&display=swap";
      document.head.append(l);
    }
    try {
      await Promise.all(["600", "700", "800"].map(w => document.fonts.load(w + " 30px Cairo", "اختبار")));
    } catch (e) {}
  }

  // مستطيل بزوايا مدورة
  function rr(x, a, b, w, h, r) {
    x.beginPath();
    x.moveTo(a + r, b);
    x.arcTo(a + w, b, a + w, b + h, r);
    x.arcTo(a + w, b + h, a, b + h, r);
    x.arcTo(a, b + h, a, b, r);
    x.arcTo(a, b, a + w, b, r);
    x.closePath();
  }

  // تصغير الخط حتى يتسع النص
  function fit(x, t, max, size, min, wt) {
    let s = size;
    for (;;) {
      x.font = wt + " " + s + "px " + FF;
      if (x.measureText(t).width <= max || s <= min) break;
      s -= 2;
    }
  }

  // شعار دائري
  function circ(x, im, cx, cy) {
    if (!im) return;
    x.save();
    x.beginPath();
    x.arc(cx, cy, 64, 0, 7);
    x.fillStyle = "#fff";
    x.fill();
    x.clip();
    const k = Math.min(112 / im.width, 112 / im.height);
    x.drawImage(im, cx - im.width * k / 2, cy - im.height * k / 2, im.width * k, im.height * k);
    x.restore();
  }

  function draw(c, s, o) {
    const x = c.getContext("2d");
    const cf = o.cfg;
    const dk = mix(cf.color, 0, .62);

    c.width = W;
    c.height = H;
    x.clearRect(0, 0, W, H);
    x.direction = "rtl";
    x.textAlign = "right";

    // الخلفية
    x.save();
    rr(x, 0, 0, W, H, o.print ? 0 : 38);
    x.clip();
    x.fillStyle = "#fff";
    x.fillRect(0, 0, W, H);

    // علامة مائية
    if (o.logo) {
      x.globalAlpha = .07;
      x.drawImage(o.logo, 300, 190, 420, 420 * o.logo.height / o.logo.width);
      x.globalAlpha = 1;
    }

    // الترويسة
    const g = x.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, mix(cf.color, 255, .5));
    g.addColorStop(1, cf.color);
    x.fillStyle = g;
    x.fillRect(0, 0, W, 175);

    circ(x, o.logo2, 105, 88);
    circ(x, o.logo, W - 105, 88);

    // أسطر الترويسة
    x.textAlign = "center";
    x.fillStyle = dk;
    [
      [cf.l1, "700", 29, 72],
      [cf.l2, "800", 36, 126]
    ].forEach(([t, w, z, y]) => {
      if (!t) return;
      fit(x, t, 610, z, 16, w);
      x.fillText(t, W / 2, y);
    });

    // الكلية (بدل القسم) قبل بيانات الطالب
    x.textAlign = "right";
    x.fillStyle = dk;
    const college = cf.l3 || "كلية الهندسة والعمارة";
    fit(x, college, W - 90, 40, 24, "800");
    x.fillText(college, W - 45, 238);

    // الصفوف
    // سطر التخصص: كهرباء → "بكالريوس الهندسة الكهربائية - اتصالات"، وغيرها → "بكالريوس هندسة مدنية - إنشائية"
    const word = s.program === "dip" ? cf.dip : cf.bsc;
    let deg;
    if (s.elec) {
      const sub = [s.spec, s.dept, s.majT, s.majS]
        .map(v => String(v || "").trim().replace(/^(ال)?هندسة\s*/, ""))
        .find(v => v && /[\u0600-\u06FF]/.test(v) && !nz(v).includes("كهرب")) || "";
      deg = (word + " " + ELEC_NAME + (sub ? " - " + sub : "")).trim();
    } else {
      // لا يُكرَّر التخصص إن كان مطابقًا للقسم
      const spec = s.spec && nz(s.spec) !== nz(s.dept) ? s.spec : "";
      deg = (word + " " + (s.dept || "") + (spec ? " - " + spec : "")).trim();
    }
    const rows = [
      ["الاسم :",          s.name,         "#111"],
      ["الرقم الجامعي:",   s.id,           "#C4161C"],
      ["التخصص:",          deg,            "#111"],
      ["المستوى:",         s.level || "—", "#111"],
      ["فصيلة الدم :",     s.blood || "—", "#C4161C"]
    ];
    let y = 302;
    rows.forEach(([l, v, col]) => {
      x.font = "600 27px " + FF;
      x.fillStyle = "#444";
      x.fillText(l, W - 45, y);
      const rt = W - 45 - x.measureText(l).width - 16;
      fit(x, v || "", rt - 330, 32, 18, "700");
      x.fillStyle = col;
      x.fillText(v || "", rt, y);
      y += 60;
    });

    // الصورة الشخصية
    const bx = 45, by = 205, bw = 255, bh = 345;
    x.save();
    rr(x, bx, by, bw, bh, o.print ? 0 : 22);
    x.clip();
    if (o.photo) {
      const iw = o.photo.width, ih = o.photo.height;
      const k = Math.max(bw / iw, bh / ih), w = iw * k, h = ih * k;
      x.drawImage(o.photo, bx - (w - bw) / 2, by - (h - bh) * .2, w, h);
    } else {
      x.fillStyle = "#e9ecef";
      x.fillRect(bx, by, bw, bh);
      x.fillStyle = "#b9bfc5";
      x.beginPath();
      x.arc(bx + bw / 2, by + bh * .38, bw * .2, 0, 7);
      x.fill();
      x.beginPath();
      x.ellipse(bx + bw / 2, by + bh * .97, bw * .4, bh * .3, 0, Math.PI, 0);
      x.fill();
    }
    x.restore();
    rr(x, bx, by, bw, bh, o.print ? 0 : 22);
    x.lineWidth = 5;
    x.strokeStyle = mix(cf.color, 0, .45);
    x.stroke();

    // التذييل
    x.fillStyle = "#ddd";
    x.fillRect(45, 572, W - 90, 2);
    x.fillStyle = "#333";
    x.font = "600 24px " + FF;
    const t1 = "تاريخ الإصدار: " + fd(o.issue);
    x.fillText(t1, W - 45, 612);
    x.fillText("تاريخ الانتهاء: " + fd(o.expiry), W - 45 - x.measureText(t1).width - 60, 612);
    x.restore();

    // إطار المعاينة
    if (!o.print) {
      rr(x, 2, 2, W - 4, H - 4, 36);
      x.lineWidth = 4;
      x.strokeStyle = "#cfd8c0";
      x.stroke();
    }
  }

  async function opts(print) {
    const k = (CFG.logo || "") + "|" + (CFG.logo2 || "");
    if (k !== LGK) {
      LGV = await Promise.all([
        CFG.logo ? loadImg(CFG.logo) : null,
        CFG.logo2 ? loadImg(CFG.logo2) : null
      ]);
      LGK = k;
    }
    return {
      cfg: CFG,
      logo: LGV[0],
      logo2: LGV[1],
      issue: new Date(P.issue + "T00:00:00"),
      expiry: new Date(P.exp + "T00:00:00"),
      print
    };
  }

  function getPhoto(i) {
    return i.photo ? loadImg(i.photo) : Promise.resolve(null);
  }


  /* ══════════════════════════════════════════════════════════════
     5) أدوات PDF
     ══════════════════════════════════════════════════════════════ */

  // علامات القص حول البطاقة
  function marks(p, x, y) {
    p.setDrawColor(0);
    p.setLineWidth(.12);
    [
      [x,      y,      -1, -1],
      [x + CW, y,       1, -1],
      [x,      y + CH, -1,  1],
      [x + CW, y + CH,  1,  1]
    ].forEach(([a, b, sx, sy]) => {
      p.line(a + sx * .6, b, a + sx * 2.8, b);
      p.line(a, b + sy * .6, a, b + sy * 2.8);
    });
  }

  function lib() {
    return window.jspdf
      ? Promise.resolve()
      : new Promise((ok, no) => {
          const s = document.createElement("script");
          s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
          s.onload = ok;
          s.onerror = () => no(new Error("تعذّر تحميل مكتبة PDF، تحقق من الإنترنت."));
          document.head.append(s);
        });
  }


  /* ══════════════════════════════════════════════════════════════
     6) القسم الرئيسي
     ══════════════════════════════════════════════════════════════ */

  const SEC = function (el) {

    const q = s => el.querySelector(s);

    /* ---------- التحميل والهيكل ---------- */

    async function load() {
      el.innerHTML = '<div class="list"><div class="sk"></div><div class="sk"></div></div>';
      try {
        const d = await call("adminCardReqList");
        CFG = d.cfg;
        ITEMS = d.items;
      } catch (e) {
        el.innerHTML = `<div class="list"><div class="empty">${esc(e.message)}</div></div>`;
        return;
      }
      if (!P.expT) P.exp = addY(P.issue);
      shell();
    }

    function shell() {
      el.innerHTML =
        '<div class="seg" id="tb">' +
          '<button data-v="req">الطلبات</button>' +
          '<button data-v="batch">الدفعات</button>' +
          '<button data-v="prod">الإنتاج</button>' +
          '<button data-v="cfg">الإعدادات</button>' +
        '</div>' +
        '<div id="bd" style="margin-top:12px"></div>';

      el.querySelectorAll("#tb button").forEach(b => {
        b.classList.toggle("on", b.dataset.v === V);
        b.onclick = () => { V = b.dataset.v; shell(); };
      });

      ({ req: reqView, batch: batchView, prod: prodView, cfg: cfgView })[V](q("#bd"));
    }


    /* ══════════ التبويب 1: الطلبات ══════════ */

    const FL = {
      all:      () => 1,
      pending:  i => i.status === "pending",
      ok:       i => i.status === "pending" && i.chk === "ok",
      diff:     i => i.status === "pending" && i.chk === "diff",
      missing:  i => i.status === "pending" && i.chk === "missing",
      approved: i => i.status === "approved",
      printed:  i => i.status === "printed",
      rejected: i => i.status === "rejected"
    };

    const FN = {
      all:      "الكل",
      pending:  "بانتظار المراجعة",
      ok:       "مطابق للإكسل",
      diff:     "يختلف عن الإكسل",
      missing:  "غير موجود/بلا مقارنة",
      approved: "معتمد",
      printed:  "مطبوع",
      rejected: "مرفوض"
    };

    function chkB(i) {
      if (i.status !== "pending") {
        return badge(ST[i.status], { approved: "#16a34a", printed: "#64748b", rejected: "#dc2626" }[i.status]);
      }
      if (i.chk === "ok")   return badge("مطابق", "#16a34a");
      if (i.chk === "diff") return badge("يختلف: " + i.bad.map(k => BN[k]).join("، "), "#d97706");
      return badge("بلا مقارنة", "#2563eb");
    }

    function reqView(b) {
      const nOk = ITEMS.filter(FL.ok).length;
      const nPd = ITEMS.filter(FL.pending).length;
      const nPr = ITEMS.filter(i => i.status === "printed" && i.photo).length;

      b.innerHTML = `
        <p class="sub">تصل الطلبات من صفحة الطلب وتُقارن تلقائيًا ببيانات الدفعات في «الطلاب والتفعيل». اعتمد الطلب لتدخل بياناته في الإنتاج.</p>
        <div class="bar" style="flex-wrap:wrap;gap:8px">
          <select id="rf" style="${IS}">${Object.keys(FN).map(k => `<option value="${k}" ${k === F.st ? "selected" : ""}>${FN[k]} (${ITEMS.filter(FL[k]).length})</option>`).join("")}</select>
          <input id="rq" placeholder="بحث بالاسم أو الرقم" value="${esc(F.q)}" style="${IS}">
          <button class="btn sm pri" id="rz" ${nPd ? "" : "disabled"}>⚡ مراجعة سريعة (${nPd})</button>
          <button class="btn sm pri" id="ra" ${nOk ? "" : "disabled"}>اعتماد كل المطابق (${nOk})</button>
          <button class="btn sm" id="rp" ${nPr ? "" : "disabled"}>حذف صور المطبوع (${nPr})</button>
        </div>
        <div class="list" id="rl"></div>`;

      const list = () => {
        const t = D(F.q).trim().toLowerCase();
        const L = ITEMS.filter(FL[F.st]).filter(i => !t || (i.name + " " + i.sid).toLowerCase().includes(t));

        b.querySelector("#rl").innerHTML = L.slice(0, 200).map(i => `
          <div class="rs" data-id="${esc(i.id)}" style="cursor:pointer">
            <img src="${esc(i.photo || "")}" alt="" style="width:44px;height:58px;object-fit:cover;border-radius:8px;background:#e9ecef" ${i.photo ? "" : "hidden"}>
            <div class="who">
              <b>${esc(i.name)}</b>
              <span><bdi>${esc(i.sid)}</bdi> · ${i.program === "dip" ? "دبلوم" : "بكالريوس"} · ${esc(mjOf(i.major).t)} · ${esc(i.level)} · <bdi>${esc(i.blood)}</bdi></span>
            </div>
            ${chkB(i)}
          </div>`).join("") || '<div class="empty">لا توجد طلبات.</div>';

        b.querySelectorAll("[data-id]").forEach(r => {
          r.onclick = () => review(ITEMS.find(i => i.id === r.dataset.id));
        });
      };

      b.querySelector("#rf").onchange = e => { F.st = e.target.value; list(); };
      b.querySelector("#rq").oninput  = e => { F.q = e.target.value; list(); };

      // الطلبات المختلفة أولًا ثم غير المقارَنة ثم المطابقة
      b.querySelector("#rz").onclick = () => {
        const rank = i => ({ diff: 0, missing: 1, ok: 2 }[i.chk] ?? 1);
        quick(ITEMS.filter(FL.pending).sort((a, z) => rank(a) - rank(z)));
      };

      b.querySelector("#ra").onclick = async () => {
        if (!await confirmBox("اعتماد المطابق؟", `سيُعتمد ${nOk} طلبًا تطابقت بياناته مع الإكسل.`, "اعتماد")) return;
        try {
          const r = await call("adminCardReqBulk", { action: "approve_ok" });
          toast("اعتُمد " + r.n + " طلبًا");
          load();
        } catch (e) { toast(e.message, "bad"); }
      };

      b.querySelector("#rp").onclick = async () => {
        if (!await confirmBox("حذف صور المطبوع؟", "تُحذف صور الطلبات المطبوعة من التخزين لتوفير المساحة، وتبقى بياناتها.", "حذف", true)) return;
        try {
          const r = await call("adminCardReqBulk", { action: "purge" });
          toast("حُذفت " + r.n + " صورة");
          load();
        } catch (e) { toast(e.message, "bad"); }
      };

      list();
    }

    /* ---------- نافذة مراجعة طلب ---------- */

    function review(i) {
      const x = i.excel;
      const B = k => i.bad.includes(k) ? " ⚠️" : "";
      const cur = i.final || { name: i.name, program: i.program, major: i.major, level: i.level, blood: i.blood };
      const cdp = cur.dept ?? mjOf(cur.major).dept;
      const csp = cur.spec ?? mjOf(cur.major).spec;
      const lvO = (p, v) => (p === "dip" ? CFG.lvd : CFG.lvb).map(o => `<option ${o === v ? "selected" : ""}>${esc(o)}</option>`).join("");

      modal(`
        <h3>مراجعة الطلب</h3>
        <div style="display:flex;gap:12px;margin-bottom:10px">
          <img src="${esc(i.photo || "")}" alt="" style="width:110px;height:147px;object-fit:cover;border-radius:12px;background:#e9ecef" ${i.photo ? "" : "hidden"}>
          <div class="sub" style="flex:1;margin:0">
            الرقم الجامعي: <bdi><b>${esc(i.sid)}</b></bdi><br>
            ${x
              ? `<b>بيانات الإكسل:</b><br>الاسم: ${esc(x.name || "—")}<br>الدفعة: ${esc(x.batch || "—")} ← المستوى: ${esc(x.level || "—")}<br>القسم: ${esc(x.dept || "—")} · التخصص: ${esc(x.spec || "—")}<br>الدم: ${esc(x.blood || "—")}`
              : '<span class="bad">الرقم غير موجود في بيانات الدفعات.</span>'}
            ${i.note ? `<br>سبب الرفض: ${esc(i.note)}` : ""}
          </div>
        </div>
        <div class="fld"><label>الاسم${B("name")}</label><input id="yn" value="${esc(cur.name)}"></div>
        <div class="fld"><label>البرنامج</label><select id="yg"><option value="bsc" ${cur.program === "bsc" ? "selected" : ""}>بكالريوس</option><option value="dip" ${cur.program === "dip" ? "selected" : ""}>دبلوم</option></select></div>
        <div class="fld"><label>التخصص${B("major")}</label><select id="ym">${CFG.majors.map(m => `<option value="${esc(m.k)}" ${m.k === cur.major ? "selected" : ""}>${esc(m.t)}</option>`).join("")}</select></div>
        <div class="fld"><label>القسم على البطاقة (نص مخصص)</label><input id="yq" value="${esc(cdp)}"></div>
        <div class="fld"><label>التخصص على البطاقة (نص مخصص، اتركه فارغًا إن لم يوجد)</label><input id="ys" value="${esc(csp)}"></div>
        <div class="fld"><label>المستوى${B("level")}</label><select id="yl">${lvO(cur.program, cur.level)}</select></div>
        <div class="fld"><label>فصيلة الدم</label><select id="yb">${BLOODS.map(o => `<option ${o === cur.blood ? "selected" : ""}>${o}</option>`).join("")}</select></div>
        <div class="fld"><label>سبب الرفض (عند الرفض فقط)</label><input id="yo" value="${esc(i.note || "")}" placeholder="مثال: الصورة غير واضحة"></div>
        <div class="row">
          <button class="btn pri" id="ya">اعتماد</button>
          <button class="btn" id="yx" ${x ? "" : "disabled"}>استخدام بيانات الإكسل</button>
        </div>
        <div class="row">
          <button class="btn dng" id="yr">رفض</button>
          <button class="btn" id="yp">إعادة للمراجعة</button>
          <button class="btn dng" id="yd">حذف</button>
          <button class="btn" id="yc">إغلاق</button>
        </div>`);

      dlg.classList.add("kx");
      dlg.addEventListener("close", () => dlg.classList.remove("kx"), { once: true });

      const g = s => dlg.querySelector(s);

      g("#yg").onchange = () => { g("#yl").innerHTML = lvO(g("#yg").value, ""); };

      g("#ym").onchange = () => {
        const m = mjOf(g("#ym").value);
        g("#yq").value = m.dept;
        g("#ys").value = m.spec;
      };

      g("#yx").onclick = () => {
        if (x.name) g("#yn").value = x.name;
        const m = CFG.majors.find(m => (x.dept || x.spec) && nz(m.dept) === nz(x.dept) && nz(m.spec) === nz(x.spec));
        if (m) g("#ym").value = m.k;
        if (x.dept || x.spec) { g("#yq").value = x.dept; g("#ys").value = nz(x.spec) === nz(x.dept) ? "" : x.spec; }
        if ([...g("#yl").options].some(o => o.value === x.level)) g("#yl").value = x.level;
        if (BLOODS.includes(x.blood)) g("#yb").value = x.blood;
      };

      const run = (btn, p, msg) => busy(btn, async () => {
        await call("adminCardReqSave", { id: i.id, ...p });
        dlg.close();
        toast(msg);
        load();
      });

      g("#ya").onclick = e => run(e.currentTarget, {
        action: "approve",
        data: {
          name:    g("#yn").value.trim(),
          program: g("#yg").value,
          major:   g("#ym").value,
          level:   g("#yl").value,
          blood:   g("#yb").value,
          dept:    g("#yq").value.trim(),
          spec:    g("#ys").value.trim()
        }
      }, "تم الاعتماد");

      g("#yr").onclick = e => run(e.currentTarget, { action: "reject", note: g("#yo").value }, "تم الرفض");
      g("#yp").onclick = e => run(e.currentTarget, { action: "reopen" }, "أُعيد للمراجعة");

      g("#yd").onclick = async () => {
        dlg.close();
        if (!await confirmBox("حذف الطلب؟", "سيُحذف الطلب وصورته نهائيًا.", "حذف", true)) return;
        try {
          await call("adminCardReqDelete", { id: i.id });
          toast("تم الحذف");
          load();
        } catch (e) { toast(e.message, "bad"); }
      };

      g("#yc").onclick = () => dlg.close();
    }



    /* ══════════ المراجعة السريعة: طلب واحد في كل شاشة، اعتماد بلمسة، والحفظ في الخلفية ══════════ */

    const REASONS = ["الصورة غير واضحة", "الصورة غير مناسبة", "الاسم غير مطابق", "بيانات غير صحيحة"];

    function quick(queue) {
      if (!queue.length) return toast("لا توجد طلبات للمراجعة", "bad");

      const host = document.getElementById("kov") || document.body;
      const o = document.createElement("div");
      o.className = "kq";
      host.append(o);

      let n = 0, okN = 0, rejN = 0, skipN = 0, fail = 0;
      const jobs = [];

      // الحفظ في الخلفية دون انتظار، والانتقال فورًا للطلب التالي
      const send = (i, p, kind) => {
        if (kind === "ok") okN++; else rejN++;
        jobs.push(call("adminCardReqSave", { id: i.id, ...p }).catch(() => { fail++; }));
        n++; step();
      };

      const close = () => {
        document.removeEventListener("keydown", key);
        o.remove();
        Promise.allSettled(jobs).then(() => {
          if (fail) toast("تعذّر حفظ " + fail + " طلبًا، راجعها من قائمة الطلبات.", "bad");
          load();
        });
      };

      const key = e => {
        const i = queue[n];
        if (!i || e.target.closest("input,select,textarea")) return;
        if (e.key === "Enter") { e.preventDefault(); approve(i, curData); }
        else if (e.key === "e" || e.key === "E") { if (i.excel) approve(i, matchData); }
        else if (e.key === "s" || e.key === "S") { skipN++; n++; step(); }
      };
      document.addEventListener("keydown", key);

      const approve = (i, build) => send(i, { action: "approve", data: build(i) }, "ok");

      function step() {
        if (n >= queue.length) {
          o.innerHTML = `
            <div class="kqw">
              <div class="ok-big">✓</div>
              <h3>انتهت المراجعة</h3>
              <p class="sub" style="text-align:center">اعتُمد ${okN} · رُفض ${rejN} · تُخطّي ${skipN}</p>
              <button class="btn pri" id="qd" style="width:100%">تم</button>
            </div>`;
          o.querySelector("#qd").onclick = close;
          return;
        }

        const i = queue[n], x = i.excel;
        if (queue[n + 1] && queue[n + 1].photo) new Image().src = queue[n + 1].photo; // تحميل مسبق للتالي

        const R = (l, a, b, bad) => `
          <div class="kqr${bad ? " kd" : ""}">
            <span class="kl">${l}</span><span>${esc(a || "—")}</span><span>${x ? esc(b || "—") : "—"}</span>
          </div>`;
        const xm = x ? [x.dept, x.spec].filter(Boolean).join(" - ") : "";

        o.innerHTML = `
          <div class="kqw">
            <div class="kqh"><button class="btn sm" id="qx">إغلاق</button><b>${n + 1} / ${queue.length}</b></div>
            <div class="kqp">
              <img src="${esc(i.photo || "")}" alt="" ${i.photo ? "" : "hidden"}>
              <div class="who">
                <b>${esc(i.name)}</b>
                <span><bdi>${esc(i.sid)}</bdi> · ${i.program === "dip" ? "دبلوم" : "بكالريوس"}</span>
                <div>${chkB(i)}</div>
              </div>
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
            </div>
          </div>`;

        o.querySelector("#qx").onclick = close;
        o.querySelector("#qy").onclick = () => approve(i, curData);
        o.querySelector("#qe").onclick = () => approve(i, matchData);
        o.querySelector("#qs").onclick = () => { skipN++; n++; step(); };
        o.querySelector("#qr").onclick = () => {
          o.querySelector("#qa").innerHTML = `
            <p class="sub">اختر سبب الرفض:</p>
            <div class="row">${REASONS.map((r, k) => `<button class="btn dng" data-rs="${k}">${r}</button>`).join("")}</div>
            <div class="row"><button class="btn" id="qc">إلغاء</button></div>`;
          o.querySelectorAll("[data-rs]").forEach(b => {
            b.onclick = () => send(i, { action: "reject", note: REASONS[+b.dataset.rs] }, "rej");
          });
          o.querySelector("#qc").onclick = step;
        };
      }

      step();
    }

    /* ══════════ التبويب 2: الدفعات (مطابقة واعتماد جماعي) ══════════ */

    function batchView(b) {
      const BF = F.bs || "all";   // all | pend | done
      const show = i => BF === "all" || (BF === "pend" ? i.status === "pending" : i.status !== "pending");
      const mk0 = o => (o.i.final && o.i.final.major) || o.i.major;

      // الكل: المراجَع وغير المراجَع، مجمّعين بالدفعة
      const groups = {};
      ITEMS.forEach(i => {
        const c = cd(i);
        (groups[c.batch || ""] = groups[c.batch || ""] || []).push({ i, c });
      });
      const keys = Object.keys(groups).sort((a, y) => (+nb(y) || 0) - (+nb(a) || 0) || a.localeCompare(y, "ar"));

      const cnt = (L, st) => L.filter(o => o.i.status === st).length;
      const sbd = L => [
        ["pending", "بانتظار", "#d97706"], ["approved", "معتمد", "#16a34a"],
        ["printed", "مطبوع", "#64748b"],   ["rejected", "مرفوض", "#dc2626"]
      ].map(([st, t, col]) => cnt(L, st) ? badge(t + " " + cnt(L, st), col) : "").join("");

      const lvOrder = [...CFG.lvb, ...CFG.lvd];
      const lvRank = l => { const k = lvOrder.indexOf(l); return k < 0 ? 99 : k; };
      const mjRank = k => { const n = CFG.majors.findIndex(m => m.k === k); return n < 0 ? 99 : n; };

      const person = ({ i }) => `
        <div class="rs" data-bid="${esc(i.id)}" style="cursor:pointer">
          <div class="who">
            <b>${esc(i.name)}</b>
            <span><bdi>${esc(i.sid)}</bdi> · ${i.program === "dip" ? "دبلوم" : "بكالريوس"} · <bdi>${esc(i.blood)}</bdi></span>
            ${i.excel ? `<span>الإكسل: ${esc(i.excel.name || "—")} · ${esc(i.excel.level || "—")}</span>` : ""}
          </div>
          ${chkB(i)}
        </div>`;

      const batchHtml = (k, n) => {
        const L = groups[k];
        const pend = L.filter(o => o.i.status === "pending");
        const nX = pend.filter(o => o.i.excel).length;
        const pct = Math.round((L.length - pend.length) / L.length * 100);

        const levels = [...new Set(L.map(o => o.c.level || "—"))].sort((a, y) => lvRank(a) - lvRank(y));
        const body = levels.map(lv => {
          const LL = L.filter(o => (o.c.level || "—") === lv);
          const mks = [...new Set(LL.map(mk0))].sort((a, y) => mjRank(a) - mjRank(y));
          const rows = mks.map(mk => {
            const M = LL.filter(o => mk0(o) === mk);
            const V = M.filter(o => show(o.i));
            if (!V.length) return "";
            return `
              <details class="km">
                <summary><b>${esc(mjOf(mk).t)}</b><span class="kc">${M.length}</span>${sbd(M)}</summary>
                <div class="list" style="margin-top:8px">${V.map(person).join("")}</div>
              </details>`;
          }).join("");
          return rows ? `<div class="kl2">المستوى: ${esc(lv)} · ${LL.length} طلب</div>${rows}` : "";
        }).join("");

        return `
          <div class="kg">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <b>${k ? "الدفعة " + esc(k) : "بلا دفعة (غير موجود في الإكسل)"}</b>
              <span class="sub" style="margin:0">${L.length} طلب · تمت مراجعة ${L.length - pend.length}</span>
            </div>
            <div class="kpb"><i style="width:${pct}%"></i></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${sbd(L)}</div>
            <details>
              <summary>عرض المستويات والتخصصات</summary>
              ${body || '<div class="empty">لا توجد طلبات بهذا الفلتر.</div>'}
            </details>
            <div class="row">
              <button class="btn pri" data-bm="${n}" ${nX ? "" : "disabled"}>مطابقة المنتظر واعتماده (${nX})</button>
              <button class="btn" data-ba="${n}" ${pend.length ? "" : "disabled"}>اعتماد كل المنتظر (${pend.length})</button>
            </div>
          </div>`;
      };

      b.innerHTML = `
        <p class="sub">كل دفعة بمستوياتها وتخصصاتها وحالة طلباتها (المراجَعة وغير المراجَعة). افتح أي تخصص لعرض طلابه، واضغط على الطالب لمراجعته.</p>
        <div class="bar"><select id="bf" style="${IS}">
          <option value="all" ${BF === "all" ? "selected" : ""}>كل الطلبات</option>
          <option value="pend" ${BF === "pend" ? "selected" : ""}>غير المراجَع فقط</option>
          <option value="done" ${BF === "done" ? "selected" : ""}>المراجَع فقط</option>
        </select></div>
        <div id="bl">${keys.map(batchHtml).join("") || '<div class="empty">لا توجد طلبات.</div>'}</div>
        <div class="sub" id="bst"></div>`;

      b.querySelector("#bf").onchange = e => { F.bs = e.target.value; batchView(b); };

      b.querySelectorAll("[data-bid]").forEach(r => {
        r.onclick = () => review(ITEMS.find(i => i.id === r.dataset.bid));
      });

      b.querySelectorAll("[data-bm]").forEach(x => {
        x.onclick = () => {
          const L = groups[keys[+x.dataset.bm]].filter(o => o.i.status === "pending" && o.i.excel).map(o => o.i);
          bulkRun(b, L, matchData, "مطابقة الدفعة؟", `ستُدخل بيانات الإكسل لـ ${L.length} طالبًا ثم يُعتمدون. من لا يوجد في الإكسل يبقى كما هو.`);
        };
      });

      b.querySelectorAll("[data-ba]").forEach(x => {
        x.onclick = () => {
          const L = groups[keys[+x.dataset.ba]].filter(o => o.i.status === "pending").map(o => o.i);
          bulkRun(b, L, curData, "اعتماد كل المنتظر؟", `سيُعتمد ${L.length} طلبًا ببياناتهم الحالية.`);
        };
      });
    }

    // تنفيذ الاعتماد الجماعي طلبًا طلبًا مع عرض التقدم
    async function bulkRun(b, L, build, title, text) {
      if (!L.length) return;
      if (!await confirmBox(title, text, "تنفيذ")) return;
      const st = b.querySelector("#bst");
      let ok = 0, fail = 0;
      for (let n = 0; n < L.length; n++) {
        st.textContent = "جارٍ التنفيذ... " + (n + 1) + " / " + L.length;
        try {
          await call("adminCardReqSave", { id: L[n].id, action: "approve", data: build(L[n]) });
          ok++;
        } catch (e) { fail++; }
      }
      st.textContent = "";
      toast(fail ? `اعتُمد ${ok} وفشل ${fail}` : "اعتُمد " + ok + " طلبًا", fail ? "bad" : undefined);
      load();
    }


    /* ══════════ التبويب 3: الإنتاج ══════════ */

    function prodView(b) {
      const data = ITEMS
        .filter(i => i.final && (P.st === "all" ? 1 : i.status === P.st))
        .map(i => ({ it: i, c: cd(i) }));

      // مجموعة الفرز: كل أقسام الكهرباء مجموعة واحدة
      const grp = ({ c }) => c.elec ? "كهرباء" : (c.dept || "");

      const U = f => [...new Set(data.map(f).filter(Boolean))].sort((a, z) => String(a).localeCompare(String(z), "ar"));

      const L = data
        .filter(({ it, c }) =>
          (!P.pg || c.program === P.pg) &&
          (!P.mj || (P.mj === ELEC ? c.elec : it.final.major === P.mj)) &&
          (!P.lv || c.level === P.lv) &&
          (!P.b || c.batch === P.b))
        .sort((a, z) =>
          grp(a).localeCompare(grp(z), "ar") ||
          (a.c.dept || "").localeCompare(z.c.dept || "", "ar") ||
          (a.c.spec || "").localeCompare(z.c.spec || "", "ar") ||
          (a.c.level || "").localeCompare(z.c.level || "", "ar") ||
          (a.c.name || "").localeCompare(z.c.name || "", "ar"));

      const so = (k, a, ph) => `<select data-p="${k}" style="${IS};width:100%"><option value="">${ph}</option>${a.map(([v, t]) => `<option value="${esc(v)}" ${v === P[k] ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;

      const parts = Math.ceil(L.length / PART);

      b.innerHTML = `
        <p class="sub">تُرسم البطاقات في جهازك ولا تُخزَّن. كل صفحة A4 فيها 10 بطاقات بمقاس ${CW}×${CH} مم بعد القص، مع علامات قص.</p>
        <div class="fld"><label>الحالة</label><select data-p="st" style="${IS};width:100%"><option value="approved" ${P.st === "approved" ? "selected" : ""}>معتمد (لم يُطبع)</option><option value="printed" ${P.st === "printed" ? "selected" : ""}>مطبوع</option><option value="all" ${P.st === "all" ? "selected" : ""}>الكل</option></select></div>
        <div class="fld"><label>البرنامج</label>${so("pg", [["bsc", "بكالريوس"], ["dip", "دبلوم"]], "الكل")}</div>
        <div class="fld"><label>التخصص</label>${so("mj", [[ELEC, "⚡ الكهرباء (كل الأقسام معًا)"], ...CFG.majors.map(m => [m.k, m.t])], "الكل")}</div>
        <div class="fld"><label>المستوى</label>${so("lv", U(({ c }) => c.level).map(v => [v, v]), "الكل")}</div>
        <div class="fld"><label>الدفعة</label>${so("b", U(({ c }) => c.batch).map(v => [v, v]), "الكل")}</div>
        <div class="fld"><label>تاريخ الإصدار</label><input type="date" data-p="issue" value="${P.issue}" style="${IS};width:100%"></div>
        <div class="fld"><label>تاريخ الانتهاء</label><input type="date" data-p="exp" value="${P.exp}" style="${IS};width:100%"></div>
        <div class="sub"><b>${L.length}</b> بطاقة · ${Math.ceil(L.length / 10)} صفحة A4</div>
        <canvas id="kv" style="width:100%;border-radius:14px;border:1px solid var(--bd);background:#fff;margin:8px 0" ${L.length ? "" : "hidden"}></canvas>
        <label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="km" ${P.mark ? "checked" : ""}> تعليم الطلبات كـ«مطبوع» بعد إنشاء الملف</label>
        <div id="kp">${Array.from({ length: parts }, (_, k) => `
          <div class="rs" style="padding:8px 0">
            <div class="who"><b>الجزء ${k + 1}</b><span>البطاقات ${k * PART + 1} – ${Math.min(L.length, (k + 1) * PART)}</span></div>
            <button class="btn sm pri" data-pt="${k}">إنشاء PDF</button>
          </div>`).join("") || '<div class="empty">لا توجد بطاقات معتمدة في هذه الفئة.</div>'}</div>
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

      b.querySelectorAll("[data-pt]").forEach(x => {
        x.onclick = () => gen(L.slice(+x.dataset.pt * PART, (+x.dataset.pt + 1) * PART), +x.dataset.pt + 1, x, b);
      });

      if (L.length) {
        fonts().then(async () => {
          const c = b.querySelector("#kv");
          if (c) draw(c, L[0].c, { ...await opts(false), photo: await getPhoto(L[0].it) });
        });
      }
    }

    async function gen(list, k, btn, b) {
      await busy(btn, async () => {
        await Promise.all([lib(), fonts()]);

        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({ unit: "mm", format: "a4" });
        const c = document.createElement("canvas");
        const O = await opts(true);
        const st = b.querySelector("#kst");
        let miss = 0;

        for (let n = 0; n < list.length; n++) {
          if (n && n % 10 === 0) pdf.addPage();

          const pos = n % 10;
          const x = X0 + (pos % 2) * (CW + GX);
          const y = Y0 + Math.floor(pos / 2) * (CH + GY);
          const ph = await getPhoto(list[n].it);

          if (list[n].it.photo && !ph) miss++;

          draw(c, list[n].c, { ...O, photo: ph });
          pdf.addImage(c.toDataURL("image/jpeg", .92), "JPEG", x, y, CW, CH);
          marks(pdf, x, y);

          if (n % 5 === 4) {
            st.textContent = "جارٍ الإنشاء... " + (n + 1) + " / " + list.length;
            await new Promise(r => setTimeout(r));
          }
        }

        pdf.save("student-cards-part-" + k + ".pdf");
        st.textContent = "";

        if (miss) toast("تعذّر تحميل " + miss + " صورة. حدّث الصفحة وأعد المحاولة.", "bad");
        else toast("تم إنشاء الجزء " + k);

        if (P.mark && !miss) {
          try {
            await call("adminCardReqBulk", { action: "printed", ids: list.map(x => x.it.id) });
            load();
          } catch (e) { toast(e.message, "bad"); }
        }
      });
    }


    /* ══════════ التبويب 4: الإعدادات ══════════ */

    function cfgView(b) {
      const c = JSON.parse(JSON.stringify(CFG));

      const T = (k, l, m) => `<div class="fld"><label>${l}</label><input data-c="${k}" value="${esc(c[k] || "")}" maxlength="${m || 80}"></div>`;

      const lvr = () => c.levels.map((x, i) => `
        <div style="display:flex;gap:6px;margin-bottom:6px">
          <input data-lb="${i}" placeholder="الدفعة" value="${esc(x.b)}" style="flex:0 0 90px">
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
            <img id="im-${k}" alt="" style="width:64px;height:64px;object-fit:contain;border:1px solid var(--bd);border-radius:12px;background:#fff" ${c[k] ? `src="${esc(c[k])}"` : "hidden"}>
            <label class="btn" style="cursor:pointer">رفع<input type="file" data-lg="${k}" accept="image/*" hidden></label>
          </div>
        </div>`;

      b.innerHTML = `
        ${T("l1", "السطر الأول (الوزارة)")}
        ${T("l2", "السطر الثاني (العمادة)")}
        ${T("l3", "الكلية (تظهر فوق بيانات الطالب)")}
        ${T("bsc", "كلمة البكالريوس على البطاقة", 30)}
        ${T("dip", "كلمة الدبلوم على البطاقة", 30)}
        <div class="fld"><label>لون البطاقة</label><input data-c="color" type="color" value="${esc(c.color)}" style="${IS};width:100%;padding:2px"></div>
        <div class="fld"><label>مدة الصلاحية (سنوات)</label><input data-c="years" type="number" min="1" max="15" value="${c.years}"></div>
        ${lg("logo", "شعار الجامعة (يمين البطاقة، PNG شفاف يُفضَّل)")}
        ${lg("logo2", "شعار وزارة التعليم العالي (يسار البطاقة)")}
        <div class="fld"><label>مستويات البكالريوس (افصل بفاصلة)</label><input data-cl="lvb" value="${esc(c.lvb.join("، "))}"></div>
        <div class="fld"><label>مستويات الدبلوم (افصل بفاصلة)</label><input data-cl="lvd" value="${esc(c.lvd.join("، "))}"></div>
        <div class="fld"><label>التخصصات (الاستمارة ← ما يُكتب على البطاقة)</label><div id="cm">${mjr()}</div><button class="btn sm" id="cma">+ تخصص</button></div>
        <div class="fld"><label>المستوى حسب الدفعة (للمقارنة مع الإكسل)</label><div id="cl">${lvr()}</div><button class="btn sm" id="cla">+ دفعة</button></div>
        <div class="row"><button class="btn pri" id="cs">حفظ</button></div>`;

      const g = s => b.querySelector(s);
      const rl = () => { g("#cl").innerHTML = lvr(); };
      const rm = () => { g("#cm").innerHTML = mjr(); };

      // تحديث القيم أثناء الكتابة
      b.oninput = e => {
        const d = e.target.dataset, v = e.target.value;
        if (d.c) c[d.c] = e.target.type === "number" ? +v : v;
        else if (d.cl) c[d.cl] = v.split(/[,،]/).map(s => s.trim()).filter(Boolean);
        else if (d.lb !== undefined) c.levels[+d.lb].b = v;
        else if (d.ll !== undefined) c.levels[+d.ll].l = v;
        else if (d.mk !== undefined) c.majors[+d.mk].k = v;
        else if (d.mt !== undefined) c.majors[+d.mt].t = v;
        else if (d.mdp !== undefined) c.majors[+d.mdp].dept = v;
        else if (d.msp !== undefined) c.majors[+d.msp].spec = v;
      };

      // إضافة وحذف الصفوف
      b.onclick = e => {
        const t = e.target.closest("[data-ld],[data-md],#cla,#cma");
        if (!t) return;
        if (t.dataset.ld !== undefined) { c.levels.splice(+t.dataset.ld, 1); rl(); }
        else if (t.dataset.md !== undefined) { c.majors.splice(+t.dataset.md, 1); rm(); }
        else if (t.id === "cla") { c.levels.push({ b: "", l: "" }); rl(); }
        else { c.majors.push({ k: "", t: "", dept: "", spec: "" }); rm(); }
      };

      // رفع الشعارات
      b.onchange = async e => {
        const k = e.target.dataset.lg;
        if (!k) return;
        const f = e.target.files[0];
        e.target.value = "";
        if (!f) return;
        try {
          const im = await new Promise((ok, no) => {
            const i = new Image(), u = URL.createObjectURL(f);
            i.onload = () => ok(i);
            i.onerror = () => no(new Error("تعذّرت قراءة الصورة."));
            i.src = u;
          });
          const s = Math.min(1, 512 / Math.max(im.width, im.height));
          const cv = document.createElement("canvas");
          cv.width = Math.round(im.width * s);
          cv.height = Math.round(im.height * s);
          cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
          const r = await call("siteImgUpload", { data: cv.toDataURL("image/png"), kind: "logo" });
          c[k] = r.url;
          const p = g("#im-" + k);
          p.src = r.url;
          p.hidden = false;
          toast("رُفع الشعار");
        } catch (err) { toast(err.message, "bad"); }
      };

      // حفظ
      g("#cs").onclick = e => busy(e.currentTarget, async () => {
        c.levels = c.levels.filter(x => nb(x.b) && x.l.trim()).map(x => ({ b: nb(x.b), l: x.l.trim() }));
        c.majors = c.majors.filter(m => m.k && m.t)
          .map(m => ({ ...m, spec: nz(m.spec) === nz(m.dept) ? "" : m.spec }));
        await call("adminCardCfgSave", { cfg: c });
        P.expT = 0;
        toast("حُفظت الإعدادات");
        load();
      });
    }

    load();
  };



  /* ══════════════════════════════════════════════════════════════
     6.5) التصميم البصري (أسلوب iOS / macOS) — محصور في نافذة البطاقات
     ══════════════════════════════════════════════════════════════ */

  const KCSS = `
  #kov,dialog.kx{
    --bg:#F2F2F7;--card:#fff;--bd:rgba(60,60,67,.16);--t1:#000;--t2:rgba(60,60,67,.62);
    --fill:rgba(118,118,128,.12);--tint:#007AFF;--ok:#34C759;--bad:#FF3B30;--warn:#FF9500;
    font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","SF Arabic","Segoe UI",Cairo,Tahoma,sans-serif;
    -webkit-font-smoothing:antialiased;color:var(--t1)
  }
  @media (prefers-color-scheme:dark){
    #kov,dialog.kx{--bg:#000;--card:#1C1C1E;--bd:rgba(84,84,88,.55);--t1:#fff;--t2:rgba(235,235,245,.6);--fill:rgba(118,118,128,.24);--tint:#0A84FF;--ok:#30D158;--bad:#FF453A;--warn:#FF9F0A}
  }
  #kov{background:var(--bg)!important;color:var(--t1)!important;padding:0!important}
  #kov .kbar{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;
    padding:calc(env(safe-area-inset-top,0px) + 10px) 16px 10px;
    background:color-mix(in srgb,var(--bg) 78%,transparent);
    -webkit-backdrop-filter:saturate(180%) blur(22px);backdrop-filter:saturate(180%) blur(22px);
    border-bottom:.5px solid var(--bd)}
  #kov .kbar h3{font-size:22px;font-weight:700;letter-spacing:-.2px;margin:0}
  #kov .kbar .btn{background:transparent;color:var(--tint)}
  #kbx{max-width:720px;margin:0 auto;padding:16px 16px calc(env(safe-area-inset-bottom,0px) + 40px)}

  :is(#kov,dialog.kx) .seg{display:flex;gap:0;padding:2px;border-radius:10px;background:var(--fill)}
  :is(#kov,dialog.kx) .seg button{flex:1;height:32px;border:0;border-radius:8px;background:transparent;color:var(--t1);
    font:inherit;font-size:13px;font-weight:600;cursor:pointer;transition:background .25s,box-shadow .25s}
  :is(#kov,dialog.kx) .seg button.on{background:var(--card);box-shadow:0 3px 8px rgba(0,0,0,.12),0 3px 1px rgba(0,0,0,.04)}
  @media (prefers-color-scheme:dark){:is(#kov,dialog.kx) .seg button.on{background:#636366}}

  :is(#kov,dialog.kx) .sub{font-size:13px;line-height:1.6;color:var(--t2);margin:0 4px 12px}
  :is(#kov,dialog.kx) .fld{margin-bottom:14px}
  :is(#kov,dialog.kx) .fld>label{display:block;font-size:13px;color:var(--t2);margin:0 6px 6px}
  :is(#kov,dialog.kx) select,
  :is(#kov,dialog.kx) input:not([type=checkbox]):not([type=color]):not([type=file]){
    width:100%;height:44px!important;padding:0 14px!important;border:0!important;border-radius:12px!important;
    background:var(--card)!important;color:var(--t1)!important;font:inherit;font-size:16px!important;outline:none;
    box-shadow:inset 0 0 0 .5px var(--bd);transition:box-shadow .2s}
  :is(#kov,dialog.kx) select:focus,
  :is(#kov,dialog.kx) input:focus{box-shadow:inset 0 0 0 2px var(--tint)}
  :is(#kov,dialog.kx) input[type=color]{width:100%;height:44px;border:0;border-radius:12px;background:var(--card);padding:4px}

  :is(#kov,dialog.kx) .btn{display:inline-flex;align-items:center;justify-content:center;height:44px;padding:0 18px;border:0;
    border-radius:12px;background:color-mix(in srgb,var(--tint) 14%,transparent);color:var(--tint);
    font:inherit;font-size:16px;font-weight:600;cursor:pointer;transition:opacity .15s,transform .15s}
  :is(#kov,dialog.kx) .btn:active{opacity:.6;transform:scale(.97)}
  :is(#kov,dialog.kx) .btn.pri{background:var(--tint);color:#fff}
  :is(#kov,dialog.kx) .btn.dng{background:color-mix(in srgb,var(--bad) 14%,transparent);color:var(--bad)}
  :is(#kov,dialog.kx) .btn.sm{height:34px;padding:0 14px;border-radius:17px;font-size:14px}
  :is(#kov,dialog.kx) .btn:disabled{opacity:.35;pointer-events:none}
  :is(#kov,dialog.kx) .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
  :is(#kov,dialog.kx) .row .btn{flex:1}
  #kov .bar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
  #kov .bar select,#kov .bar input{flex:1 1 140px;width:auto}

  #kov .list{background:var(--card);border-radius:16px;overflow:hidden;box-shadow:0 0 0 .5px var(--bd)}
  #kov .rs{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:.5px solid var(--bd);transition:background .15s}
  #kov .rs:last-child{border-bottom:0}
  #kov .rs[data-id]:active,#kov .rs[data-bid]:active{background:var(--fill)}
  #kov .who{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
  #kov .who b{font-size:16px;font-weight:600}
  #kov .who span{font-size:13px;color:var(--t2)}
  #kov .badge{display:inline-flex;align-items:center;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600;white-space:nowrap}
  #kov .empty{padding:36px 16px;text-align:center;color:var(--t2)}
  #kov .kg{background:var(--card);border-radius:16px;padding:14px;margin-bottom:12px;box-shadow:0 0 0 .5px var(--bd)}
  #kov .kg summary{color:var(--tint);font-size:14px;font-weight:600;cursor:pointer}
  #kov canvas{border:0!important;border-radius:18px!important;box-shadow:0 10px 30px rgba(0,0,0,.18)}
  #kov .sk{height:56px;border-radius:14px;margin-bottom:8px;
    background:linear-gradient(90deg,var(--fill),transparent,var(--fill));background-size:200% 100%;animation:ksh 1.2s infinite linear}
  @keyframes ksh{to{background-position:-200% 0}}

  #kov .kq{position:fixed;inset:0;z-index:1000;background:var(--bg);overflow:auto;
    padding:calc(env(safe-area-inset-top,0px) + 14px) 16px calc(env(safe-area-inset-bottom,0px) + 24px)}
  #kov .kqw{max-width:520px;margin:0 auto}
  #kov .kqh{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}
  #kov .kqh b{font-size:15px;color:var(--t2)}
  #kov .kqp{display:flex;gap:14px;align-items:center;margin-bottom:14px}
  #kov .kqp img{width:120px;height:160px;object-fit:cover;border-radius:16px;background:var(--fill);box-shadow:0 8px 24px rgba(0,0,0,.2)}
  #kov .kqt{margin-bottom:14px}
  #kov .kqr{display:grid;grid-template-columns:64px 1fr 1fr;gap:8px;padding:10px 14px;border-bottom:.5px solid var(--bd);font-size:14px}
  #kov .kqr:last-child{border-bottom:0}
  #kov .kqr .kl{color:var(--t2);font-size:13px}
  #kov .kqr.kh{font-size:12px;color:var(--t2);font-weight:600}
  #kov .kqr.kd{background:color-mix(in srgb,var(--warn) 14%,transparent)}
  #kov .kqr.kd span:not(.kl){color:var(--warn);font-weight:700}
  #kov .ok-big{width:72px;height:72px;border-radius:50%;margin:40px auto 14px;display:grid;place-items:center;font-size:34px;
    background:color-mix(in srgb,var(--ok) 16%,transparent);color:var(--ok)}
  #kov .kqw h3{text-align:center;font-size:22px;margin-bottom:6px}

  #kov .kl2{font-size:13px;font-weight:700;color:var(--t2);margin:14px 4px 6px}
  #kov details.km{margin-bottom:8px;background:var(--fill);border-radius:12px;padding:8px 10px}
  #kov details.km>summary{display:flex;flex-wrap:wrap;align-items:center;gap:6px;color:var(--t1);font-size:14px;cursor:pointer}
  #kov details.km>summary .kc{margin-inline-start:auto;font-size:12px;color:var(--t2)}
  #kov .kpb{height:6px;border-radius:3px;background:var(--fill);overflow:hidden;margin:10px 0}
  #kov .kpb i{display:block;height:100%;background:var(--ok);border-radius:3px;transition:width .4s}

  dialog.kx{border:0;border-radius:22px;padding:18px;background:var(--bg);width:min(92vw,460px);max-height:88vh;
    box-shadow:0 20px 60px rgba(0,0,0,.35)}
  dialog.kx::backdrop{background:rgba(0,0,0,.35);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
  dialog.kx h3{font-size:20px;font-weight:700;margin:0 0 12px}
  dialog.kx .badge{display:inline-flex;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600}
  `;

  function injectStyle() {
    if (document.getElementById("kcss")) return;
    const s = document.createElement("style");
    s.id = "kcss";
    s.textContent = KCSS;
    document.head.append(s);
  }

  /* ══════════════════════════════════════════════════════════════
     7) التسجيل والتشغيل
     ══════════════════════════════════════════════════════════════ */

  if (typeof CESS_SEC !== "undefined") CESS_SEC.cards = SEC;

  function openCards() {
    injectStyle();
    const old = document.getElementById("kov");
    if (old) old.remove();

    const o = document.createElement("div");
    o.id = "kov";
    o.style.cssText = "position:fixed;inset:0;z-index:999;background:var(--bg,var(--card,#fff));color:var(--t1,inherit);overflow:auto;padding:16px";
    o.innerHTML =
      '<div class="kbar">' +
        '<h3>بطاقات الطلاب <small style="font-size:11px;font-weight:500;opacity:.5">' + VERSION + '</small></h3>' +
        '<button class="btn sm" id="kcx">إغلاق</button>' +
      '</div>' +
      '<div id="kbx"></div>';
    document.body.append(o);

    o.querySelector("#kcx").onclick = () => o.remove();
    SEC(o.querySelector("#kbx"));
  }

  function addBtn() {
    const a = document.getElementById("add");
    if (!a || document.getElementById("kcb")) return;
    a.insertAdjacentHTML("beforebegin", '<button class="btn" id="kcb">🪪 بطاقات</button>');
    document.getElementById("kcb").onclick = openCards;
  }

  addBtn();
  new MutationObserver(addBtn).observe(document.body, { childList: true, subtree: true });

})();
