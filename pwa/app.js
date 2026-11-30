// چک‌لیست پایه (ساده نگه داشته شد)
const checklistData = [
  { id: 1, category: "SAFETY", title: "حضور مجری ذی‌صلاح", priority: "CRITICAL", regulation: "مبحث ۲", status: "NOT_COMPLETED", notes: "" },
  { id: 2, category: "SAFETY", title: "کلاه ایمنی", priority: "CRITICAL", regulation: "مبحث ۱۲", status: "NOT_COMPLETED", notes: "" },
  { id: 3, category: "SAFETY", title: "دستکش ایمنی", priority: "CRITICAL", regulation: "مبحث ۱۲", status: "NOT_COMPLETED", notes: "" },
  { id: 4, category: "BEFORE_CONSTRUCTION", title: "تطابق نقشه‌ها", priority: "HIGH", regulation: "مبحث ۲ و ۱۴", status: "NOT_COMPLETED", notes: "" },
  { id: 5, category: "DURING_CONSTRUCTION", title: "لوله‌کشی فاضلاب", priority: "HIGH", regulation: "مبحث ۱۶", status: "NOT_COMPLETED", notes: "" },
  { id: 6, category: "BEFORE_FINAL_APPROVAL", title: "تست نشت دودکش", priority: "CRITICAL", regulation: "مبحث ۱۷", status: "NOT_COMPLETED", notes: "" }
];

let projects = JSON.parse(localStorage.getItem("hamyarProjects") || "[]");
let currentProjectId = localStorage.getItem("hamyarCurrentProject") || null;
let items = [];

function saveAll() {
  localStorage.setItem("hamyarProjects", JSON.stringify(projects));
  localStorage.setItem("hamyarCurrentProject", currentProjectId);
}

function createNewProject() {
  const id = Date.now().toString();
  projects.push({
    id,
    name: "پروژه جدید",
    address: "",
    inspector: "",
    date: "",
    checklist: JSON.parse(JSON.stringify(checklistData)),
    planJson: null,
    isoJson: null
  });
  currentProjectId = id;
  saveAll();
  loadCurrentProject();
  renderProjectSelect();
  render();
}

function deleteCurrentProject() {
  if (projects.length <= 1) { alert("حداقل یک پروژه باید باقی بماند"); return; }
  if (!confirm("حذف پروژه؟")) return;
  projects = projects.filter(p => p.id !== currentProjectId);
  currentProjectId = projects[0].id;
  saveAll();
  loadCurrentProject();
  renderProjectSelect();
  render();
}

function loadCurrentProject() {
  const p = projects.find(x => x.id === currentProjectId);
  if (!p) { if (!projects.length) createNewProject(); return; }
  items = p.checklist || JSON.parse(JSON.stringify(checklistData));
  document.getElementById("projectName").value = p.name || "";
  document.getElementById("projectAddress").value = p.address || "";
  document.getElementById("inspectorName").value = p.inspector || "";
  document.getElementById("visitDate").value = p.date || "";

  if (p.planJson) {
    try { planStage = Konva.Node.create(p.planJson, "planContainer"); } catch(e) { initPlanStage(); }
  } else initPlanStage();

  if (p.isoJson) {
    try { isoStage = Konva.Node.create(p.isoJson, "isoContainer"); } catch(e) { initIsoStage(); }
  } else initIsoStage();
}

function saveCurrentProject() {
  const p = projects.find(x => x.id === currentProjectId);
  if (!p) return;
  p.name = document.getElementById("projectName").value;
  p.address = document.getElementById("projectAddress").value;
  p.inspector = document.getElementById("inspectorName").value;
  p.date = document.getElementById("visitDate").value;
  p.checklist = items;
  if (planStage) p.planJson = planStage.toJSON();
  if (isoStage) p.isoJson = isoStage.toJSON();
  saveAll();
}

function renderProjectSelect() {
  const sel = document.getElementById("projectSelect");
  sel.innerHTML = projects.map(p => `<option value="${p.id}" ${p.id===currentProjectId?"selected":""}>${p.name||"پروژه"}</option>`).join("");
}

function render() {
  const search = (document.getElementById("search").value || "").toLowerCase();
  const cat = document.getElementById("categoryFilter").value;
  const stat = document.getElementById("statusFilter").value;
  const filtered = items.filter(it => {
    const s = (it.title+it.regulation).toLowerCase().includes(search);
    const c = cat==="all" || it.category===cat;
    const st = stat==="all" || it.status===stat;
    return s && c && st;
  });
  document.getElementById("checklist").innerHTML = filtered.map(it => `
    <div class="item ${it.priority}">
      <h3>${it.title}</h3>
      <div class="meta">مرجع: ${it.regulation}</div>
      <div class="status-buttons">
        <button class="btn-not" onclick="setStatus(${it.id},'NOT_COMPLETED')">بررسی‌نشده</button>
        <button class="btn-ok" onclick="setStatus(${it.id},'COMPLETED')">تأیید</button>
        <button class="btn-fix" onclick="setStatus(${it.id},'REQUIRES_CORRECTION')">نیاز به اصلاح</button>
      </div>
      <textarea class="notes" onchange="setNotes(${it.id},this.value)">${it.notes||""}</textarea>
    </div>
  `).join("");

  const proj = projects.find(x=>x.id===currentProjectId) || {};
  document.getElementById("reportHeader").innerHTML = `
    <p><strong>نام پروژه:</strong> ${proj.name||"—"}</p>
    <p><strong>آدرس:</strong> ${proj.address||"—"}</p>
    <p><strong>ناظر:</strong> ${proj.inspector||"—"} | <strong>تاریخ:</strong> ${proj.date||"—"}</p>
    <p>پیرو بازدید به عمل آمده در تاریخ ${proj.date||"—"} از پروژه مذکور، گزارش نظارت به شرح ذیل ارائه می‌گردد.</p>
  `;
  document.getElementById("reportContent").innerHTML = filtered.map(it => `
    <div class="item"><strong>${it.title}</strong><br>وضعیت: ${statusName(it.status)} | ${it.regulation}</div>
  `).join("");
  const tot=items.length, ok=items.filter(i=>i.status==="COMPLETED").length;
  const fix=items.filter(i=>i.status==="REQUIRES_CORRECTION").length;
  document.getElementById("reportSummary").innerHTML = `<h3>خلاصه</h3><p>کل: ${tot} | تأیید: ${ok} | اصلاح: ${fix} | باقی: ${tot-ok-fix}</p>`;
}

function statusName(s){ return {NOT_COMPLETED:"بررسی‌نشده",COMPLETED:"تأیید",REQUIRES_CORRECTION:"نیاز به اصلاح"}[s]||s; }
function setStatus(id,st){ const it=items.find(i=>i.id===id); if(it) it.status=st; saveCurrentProject(); render(); }
function setNotes(id,n){ const it=items.find(i=>i.id===id); if(it) it.notes=n; saveCurrentProject(); }

// ========== Konva Stages ==========
let planStage, isoStage;
let currentMode = "pipe"; // wall | pipe
let currentDir = "east";
let isDrawing = false;
let currentLine = null;

function getColor() {
  const s = document.getElementById("pipeSize").value;
  return {"1/2":"#3B82F6","3/4":"#10B981","1":"#F59E0B","1.5":"#EF4444","2":"#8B5CF6"}[s] || "#3B82F6";
}

function initPlanStage() {
  const container = document.getElementById("planContainer");
  planStage = new Konva.Stage({
    container: "planContainer",
    width: container.clientWidth || 500,
    height: 350
  });
  const layer = new Konva.Layer();
  planStage.add(layer);

  // شبکه ساده
  const grid = new Konva.Line({
    points: [],
    stroke: "#1E293B",
    strokeWidth: 1
  });
  // می‌توان شبکه را با خطوط متعدد ساخت
  for (let i = 0; i < 500; i += 40) {
    layer.add(new Konva.Line({ points: [i, 0, i, 350], stroke: "#1E293B", strokeWidth: 1 }));
    layer.add(new Konva.Line({ points: [0, i, 500, i], stroke: "#1E293B", strokeWidth: 1 }));
  }
  layer.draw();

  planStage.on("mousedown touchstart", function (e) {
    if (currentMode !== "wall") return;
    isDrawing = true;
    const pos = planStage.getPointerPosition();
    currentLine = new Konva.Line({
      stroke: "#CBD5E1",
      strokeWidth: 4,
      points: [pos.x, pos.y, pos.x, pos.y],
      lineCap: "round",
      lineJoin: "round"
    });
    layer.add(currentLine);
  });

  planStage.on("mousemove touchmove", function (e) {
    if (!isDrawing || !currentLine) return;
    const pos = planStage.getPointerPosition();
    const newPoints = currentLine.points().slice();
    newPoints[2] = pos.x;
    newPoints[3] = pos.y;
    currentLine.points(newPoints);
    layer.batchDraw();
  });

  planStage.on("mouseup touchend", function () {
    isDrawing = false;
    currentLine = null;
    saveCurrentProject();
  });
}

function initIsoStage() {
  const container = document.getElementById("isoContainer");
  isoStage = new Konva.Stage({
    container: "isoContainer",
    width: container.clientWidth || 700,
    height: 480
  });
  const layer = new Konva.Layer();
  isoStage.add(layer);

  // شبکه ایزومتریک ساده
  const step = 40;
  const angle = Math.PI / 6;
  for (let y = 0; y < 480; y += step) {
    layer.add(new Konva.Line({ points: [0, y, 700, y], stroke: "#1E293B", strokeWidth: 1 }));
  }
  for (let x = -100; x < 800; x += step) {
    layer.add(new Konva.Line({
      points: [x, 480, x + 480 * Math.tan(angle), 0],
      stroke: "#1E293B", strokeWidth: 1
    }));
    layer.add(new Konva.Line({
      points: [x, 480, x - 480 * Math.tan(angle), 0],
      stroke: "#1E293B", strokeWidth: 1
    }));
  }
  layer.draw();

  isoStage.on("mousedown touchstart", function (e) {
    if (currentMode !== "pipe") return;
    isDrawing = true;
    const pos = isoStage.getPointerPosition();
    currentLine = new Konva.Line({
      stroke: getColor(),
      strokeWidth: 6,
      points: [pos.x, pos.y, pos.x, pos.y],
      lineCap: "round",
      lineJoin: "round"
    });
    layer.add(currentLine);
  });

  isoStage.on("mousemove touchmove", function (e) {
    if (!isDrawing || !currentLine) return;
    const pos = isoStage.getPointerPosition();
    // محدود به جهت انتخاب‌شده (ساده)
    let dx = pos.x - currentLine.points()[0];
    let dy = pos.y - currentLine.points()[1];
    if (currentDir === "east" || currentDir === "west") dy = 0;
    else if (currentDir === "north" || currentDir === "south") dx = 0;
    else if (currentDir === "up" || currentDir === "down") {
      // می‌توان منطق بهتر اضافه کرد
    }
    const newPoints = [currentLine.points()[0], currentLine.points()[1], currentLine.points()[0] + dx, currentLine.points()[1] + dy];
    currentLine.points(newPoints);
    layer.batchDraw();
  });

  isoStage.on("mouseup touchend", function () {
    isDrawing = false;
    currentLine = null;
    saveCurrentProject();
  });
}

function updateScale() {
  const v = document.getElementById("scaleSelect").value;
  const el = document.getElementById("currentScale");
  if (el) el.textContent = v === "50" ? "۱:۵۰" : "۱:۱۰۰";
}

function preparePrint() {
  const maps = document.getElementById("reportMaps");
  if (!maps) return;
  const planData = planStage ? planStage.toDataURL() : "";
  const isoData = isoStage ? isoStage.toDataURL() : "";
  maps.innerHTML = `
    <div style="text-align:center;margin:1rem 0;page-break-inside:avoid">
      <h3>پلان ۲بعدی</h3>
      <img src="${planData}" style="max-width:90%;border:1px solid #999">
    </div>
    <div style="text-align:center;margin:1rem 0;page-break-inside:avoid">
      <h3>ایزومتریک</h3>
      <img src="${isoData}" style="max-width:90%;border:1px solid #999">
    </div>
  `;
}

// رویدادها
function bindButton(id, handler) {
  const el = document.getElementById(id);
  if (el) el.addEventListener("click", handler);
}

bindButton("modeWall", () => { currentMode = "wall"; });
bindButton("modePipe", () => { currentMode = "pipe"; });

["dirNorth","dirEast","dirSouth","dirWest","dirUp","dirDown"].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener("click", () => {
    currentDir = id.replace("dir","").toLowerCase();
    document.querySelectorAll(".iso-controls button").forEach(b => b.style.opacity = "1");
    el.style.opacity = "0.7";
  });
});

bindButton("addElbowBtn", () => { /* نماد زانویی را می‌توان بهتر کرد */ alert("زانویی به زودی اضافه می‌شود"); });
bindButton("addValveBtn", () => { alert("شیر به زودی اضافه می‌شود"); });
bindButton("addMeterBtn", () => { alert("کنتور به زودی اضافه می‌شود"); });
bindButton("addRiserBtn", () => { alert("رایزر به زودی اضافه می‌شود"); });
bindButton("addConsumerBtn", () => { alert("مصرف‌کننده به زودی اضافه می‌شود"); });

bindButton("clearCanvasBtn", () => {
  if (planStage) { planStage.destroy(); initPlanStage(); }
  if (isoStage) { isoStage.destroy(); initIsoStage(); }
  saveCurrentProject();
});
bindButton("saveIsoBtn", () => {
  saveCurrentProject();
  alert("ذخیره شد");
});

const scaleSel = document.getElementById("scaleSelect");
if (scaleSel) scaleSel.addEventListener("change", updateScale);

const projSel = document.getElementById("projectSelect");
if (projSel) projSel.addEventListener("change", e => {
  currentProjectId = e.target.value;
  saveAll();
  loadCurrentProject();
  render();
});

bindButton("newProjectBtn", createNewProject);
bindButton("deleteProjectBtn", deleteCurrentProject);

["projectName","projectAddress","inspectorName","visitDate"].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener("input", () => { saveCurrentProject(); render(); });
});

const searchEl = document.getElementById("search");
if (searchEl) searchEl.addEventListener("input", render);
const catEl = document.getElementById("categoryFilter");
if (catEl) catEl.addEventListener("change", render);
const statEl = document.getElementById("statusFilter");
if (statEl) statEl.addEventListener("change", render);
const printBtn = document.getElementById("printBtn");
if (printBtn) printBtn.addEventListener("click", () => {
  preparePrint();
  setTimeout(() => window.print(), 300);
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(()=>{});
}

// شروع
initPlanStage();
initIsoStage();
updateScale();
if (!projects.length) createNewProject();
else {
  renderProjectSelect();
  loadCurrentProject();
  render();
}
