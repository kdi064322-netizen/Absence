// ===== المعطيات =====
const LV = {
  "1AC": "الأولى إعدادي", "2AC": "الثانية إعدادي", "3AC": "الثالثة إعدادي",
  "TC": "الجذع المشترك", "1BAC": "الأولى باك",
  "2BAC-S": "الثانية باك علوم", "2BAC-L": "الثانية باك آداب"
};
const PER = ["08:00 – 09:00", "09:00 – 10:00", "10:00 – 11:00", "11:00 – 12:00",
             "14:00 – 15:00", "15:00 – 16:00", "16:00 – 17:00", "17:00 – 18:00"];
const DEMO = Array.from({ length: 38 }, (_, i) => "تلميذ " + (i + 1));

const $ = id => document.getElementById(id);
let absent = new Set();

// ===== التخزين في المتصفح =====
function load(k, def) {
  try { const v = localStorage.getItem(k); return v === null ? def : JSON.parse(v); }
  catch (e) { return def; }
}
function save(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
}

// ===== تعبئة القوائم =====
$("lvl").innerHTML = Object.entries(LV).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
$("sec").innerHTML = [1, 2, 3, 4, 5, 6].map(n => `<option value="${n}">القسم ${n}</option>`).join("");
$("per").innerHTML = PER.map(p => `<option>${p}</option>`).join("");
$("date").value = new Date().toISOString().slice(0, 10);
$("teacher").value = load("teacher", "");
$("phone").value = load("phone", "");

const classKey = () => "cls:" + $("lvl").value + "-" + $("sec").value;
const getNames = () => load(classKey(), DEMO);

// ===== عرض لائحة التلاميذ =====
function render() {
  absent = new Set();
  const ns = getNames();
  $("names").value = ns.join("\n");
  $("list").innerHTML = "";
  ns.forEach((n, i) => {
    const d = document.createElement("div");
    d.className = "stu";
    d.innerHTML = `<span>${i + 1}.</span><span class="n"></span><span class="tag">حاضر</span>`;
    d.querySelector(".n").textContent = n;
    d.onclick = () => {
      absent.has(n) ? absent.delete(n) : absent.add(n);
      d.classList.toggle("abs");
      d.querySelector(".tag").textContent = absent.has(n) ? "غائب" : "حاضر";
      update();
    };
    $("list").appendChild(d);
  });
  update();
}

// ===== رقم الواتساب (صيغة دولية للمغرب) =====
function phoneNum() {
  let p = $("phone").value.replace(/\D/g, "");
  if (p.startsWith("00")) p = p.slice(2);
  if (p.startsWith("0")) p = "212" + p.slice(1);
  return p;
}

// ===== بناء الرسالة =====
function buildMessage() {
  const ns = getNames();
  const ab = ns.filter(n => absent.has(n));
  const L = [
    "📋 *غياب التلاميذ*",
    "ثانوية مولاي رشيد التأهيلية – أجلموس",
    "",
    "المستوى: " + LV[$("lvl").value],
    "القسم: " + $("sec").value,
    "التاريخ: " + $("date").value,
    "الحصة: " + $("per").value
  ];
  if ($("teacher").value.trim()) L.push("الأستاذ(ة): " + $("teacher").value.trim());
  L.push("");
  if (ab.length) {
    L.push("الغائبون (" + ab.length + " من " + ns.length + "):");
    ab.forEach((n, i) => L.push((i + 1) + ". " + n));
  } else {
    L.push("✅ لا يوجد غياب – جميع التلاميذ حاضرون (" + ns.length + ")");
  }
  return { text: L.join("\n"), ab: ab, total: ns.length };
}

// ===== تحديث العدّاد ورابط الواتساب =====
function update() {
  const b = buildMessage();
  $("cnt").textContent = "عدد التلاميذ: " + b.total;
  $("cntA").textContent = "الغائبون: " + b.ab.length;
  const p = phoneNum();
  $("send").href = "https://wa.me/" + p + "?text=" + encodeURIComponent(b.text);
  $("msg").textContent = p ? "" : "أدخل رقم واتساب الإدارة في الإعدادات.";
}

// ===== السجل =====
function showHistory() {
  const h = load("hist", []);
  $("hist").innerHTML = "";
  if (!h.length) { $("hist").textContent = "لا يوجد سجل بعد."; return; }
  h.forEach(x => {
    const d = document.createElement("div");
    d.className = "hist";
    d.textContent = x.d + " | " + x.c + " | " + x.p + " | غائبون: " + (x.a.length ? x.a.join("، ") : "لا أحد");
    $("hist").appendChild(d);
  });
}

// ===== الأحداث =====
$("send").addEventListener("click", () => {
  const b = buildMessage();
  const h = load("hist", []);
  h.unshift({ d: $("date").value, c: LV[$("lvl").value] + " – القسم " + $("sec").value, p: $("per").value, a: b.ab });
  save("hist", h.slice(0, 60));
  showHistory();
});

$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(buildMessage().text);
    $("msg").textContent = "تم نسخ الرسالة ✓";
  } catch (e) {
    $("msg").textContent = "تعذّر النسخ.";
  }
};

$("saveNames").onclick = () => {
  const ns = $("names").value.split("\n").map(s => s.trim()).filter(Boolean);
  save(classKey(), ns.length ? ns : DEMO);
  render();
  $("msg").textContent = "تم حفظ اللائحة ✓";
};

["lvl", "sec"].forEach(i => $(i).onchange = render);
["date", "per"].forEach(i => $(i).onchange = update);
$("teacher").oninput = () => { save("teacher", $("teacher").value); update(); };
$("phone").oninput = () => { save("phone", $("phone").value); update(); };

render();
showHistory();