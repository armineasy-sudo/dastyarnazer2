// چک‌لیست پایه
const checklistData = [
  { id: 1, category: "SAFETY", title: "حضور مجری ذی‌صلاح در محل ساختمان", priority: "CRITICAL", regulation: "مبحث ۲ مقررات ملی ساختمان", status: "NOT_COMPLETED", notes: "" },
  { id: 2, category: "SAFETY", title: "استفاده از کلاه ایمنی", priority: "CRITICAL", regulation: "مبحث ۱۲", status: "NOT_COMPLETED", notes: "" },
  { id: 3, category: "SAFETY", title: "استفاده از دستکش ایمنی", priority: "CRITICAL", regulation: "مبحث ۱۲", status: "NOT_COMPLETED", notes: "" },
  { id: 4, category: "SAFETY", title: "استفاده از کفش ایمنی", priority: "HIGH", regulation: "مبحث ۱۲", status: "NOT_COMPLETED", notes: "" },
  { id: 5, category: "BEFORE_CONSTRUCTION", title: "بررسی تطابق نقشه‌های مکانیکی مصوب", priority: "HIGH", regulation: "مبحث ۲ و ۱۴", status: "NOT_COMPLETED", notes: "" },
  { id: 6, category: "BEFORE_CONSTRUCTION", title: "بررسی فضای موتورخانه", priority: "CRITICAL", regulation: "مبحث ۱۴", status: "NOT_COMPLETED", notes: "" },
  { id: 7, category: "DURING_CONSTRUCTION", title: "کنترل لوله‌کشی فاضلاب و آب باران", priority: "HIGH", regulation: "مبحث ۱۶", status: "NOT_COMPLETED", notes: "" },
  { id: 8, category: "DURING_CONSTRUCTION", title: "کنترل عدم تداخل گاز با برق", priority: "CRITICAL", regulation: "مبحث ۱۷", status: "NOT_COMPLETED", notes: "" },
  { id: 9, category: "BEFORE_FINAL_APPROVAL", title: "تست آب‌بندی فاضلاب", priority: "HIGH", regulation: "مبحث ۱۶", status: "NOT_COMPLETED", notes: "" },
  { id: 10, category: "BEFORE_FINAL_APPROVAL", title: "تست نشت دودکش", priority: "CRITICAL", regulation: "مبحث ۱۷", status: "NOT_COMPLETED", notes: "" }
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
    isoData: null,
    planData: null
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
  if (p.isoData) loadImageToCanvas(isoCanvas, p.isoData); else initIso();
  if (p.planData) loadImageToCanvas(planCanvas, p.planData); else initPlan();
}

function saveCurrentProject() {
  const p = projects.find(x => x.id === currentProjectId);
  if (!p) return;
  p.name = document.getElementById("projectName").value;
  p.address = document.getElementById("projectAddress").value;
  p.inspector = document.getElementById("inspectorName").value;
  p.date = document.getElementById("visitDate").value;
  p.checklist = items;
  p.isoData = isoCanvas.toDataURL("image/png");
  p.planData = planCanvas.toDataURL("image/png");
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
      <div class="meta">مرجع: ${it.regulation} | اولویت: ${it.priority}</div>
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
    <div class="item"><strong>${it.title}</strong><br>وضعیت: ${statusName(it.status)} | ${it.regulation}<br>${it.notes?"یادداشت: "+it.notes:""}</div>
  `).join("");
  const tot=items.length, ok=items.filter(i=>i.status==="COMPLETED").length;
  const fix=items.filter(i=>i.status==="REQUIRES_CORRECTION").length;
  document.getElementById("reportSummary").innerHTML = `<h3>خلاصه</h3><p>کل: ${tot} | تأیید: ${ok} | اصلاح: ${fix} | باقی: ${tot-ok-fix}</p>`;
}

function statusName(s){ return {NOT_COMPLETED:"بررسی‌نشده",COMPLETED:"تأیید",REQUIRES_CORRECTION:"نیاز به اصلاح"}[s]||s; }
function setStatus(id,st){ const it=items.find(i=>i.id===id); if(it) it.status=st; saveCurrentProject(); render(); }
function setNotes(id,n){ const it=items.find(i=>i.id===id); if(it) it.notes=n; saveCurrentProject(); }

// ========== ابزار ایزومتریک + پلان ==========
const isoCanvas = document.getElementById("isoCanvas");
const isoCtx = isoCanvas.getContext("2d");
const planCanvas = document.getElementById("planCanvas");
const planCtx = planCanvas.getContext("2d");

let currentDir = "east";
let lastIso = {x: 350, y: 240};
let hasStartPoint = false;

function getColor() {
  const s = document.getElementById("pipeSize").value;
  return {"1/2":"#3B82F6","3/4":"#10B981","1":"#F59E0B","1.5":"#EF4444","2":"#8B5CF6"}[s] || "#3B82F6";
}

function getSizeText() {
  return document.getElementById("pipeSize").value;
}

function initIso() {
  isoCtx.fillStyle = "#0F172A";
  isoCtx.fillRect(0,0,isoCanvas.width,isoCanvas.height);
  drawGrid();
  lastIso = {x: isoCanvas.width / 2, y: isoCanvas.height / 2};
  hasStartPoint = false;
  drawCurrentPoint();
}

function initPlan() {
  planCtx.fillStyle = "#0F172A";
  planCtx.fillRect(0,0,planCanvas.width,planCanvas.height);
}

function drawGrid() {
  isoCtx.strokeStyle = "#1E293B";
  isoCtx.lineWidth = 1;
  const step = 40;
  const a = Math.PI / 6;
  for (let y = 0; y < isoCanvas.height; y += step) {
    isoCtx.beginPath();
    isoCtx.moveTo(0, y);
    isoCtx.lineTo(isoCanvas.width, y);
    isoCtx.stroke();
  }
  for (let x = -100; x < isoCanvas.width + 100; x += step) {
    isoCtx.beginPath();
    isoCtx.moveTo(x, isoCanvas.height);
    isoCtx.lineTo(x + isoCanvas.height * Math.tan(a), 0);
    isoCtx.stroke();
    isoCtx.beginPath();
    isoCtx.moveTo(x, isoCanvas.height);
    isoCtx.lineTo(x - isoCanvas.height * Math.tan(a), 0);
    isoCtx.stroke();
  }
}

function drawCurrentPoint() {
  isoCtx.fillStyle = "#22D3EE";
  isoCtx.beginPath();
  isoCtx.arc(lastIso.x, lastIso.y, 6, 0, Math.PI * 2);
  isoCtx.fill();
  isoCtx.strokeStyle = "#fff";
  isoCtx.lineWidth = 2;
  isoCtx.stroke();
}

function drawPipe(dir, len = 80) {
  if (!hasStartPoint) {
    hasStartPoint = true;
    return;
  }

  const angles = {
    north: -Math.PI / 6,
    east: Math.PI / 6,
    south: Math.PI * 5 / 6,
    west: -Math.PI * 5 / 6,
    up: -Math.PI / 2,
    down: Math.PI / 2
  };
  const ang = angles[dir] || 0;
  const nx = lastIso.x + Math.cos(ang) * len;
  const ny = lastIso.y + Math.sin(ang) * len;

  isoCtx.strokeStyle = getColor();
  isoCtx.lineWidth = 6;
  isoCtx.lineCap = "round";
  isoCtx.lineJoin = "round";
  isoCtx.beginPath();
  isoCtx.moveTo(lastIso.x, lastIso.y);
  isoCtx.lineTo(nx, ny);
  isoCtx.stroke();

  lastIso = { x: nx, y: ny };
  drawCurrentPoint();
}

function addSymbol(type) {
  const x = lastIso.x;
  const y = lastIso.y;
  isoCtx.lineWidth = 2.5;
  isoCtx.font = "bold 13px Tahoma";

  if (type === "elbow") {
    isoCtx.strokeStyle = getColor();
    isoCtx.lineWidth = 5;
    isoCtx.beginPath();
    isoCtx.arc(x, y, 28, Math.PI, Math.PI * 1.5);
    isoCtx.stroke();
  } else if (type === "valve") {
    isoCtx.strokeStyle = "#EF4444";
    isoCtx.strokeRect(x - 15, y - 9, 30, 18);
    isoCtx.beginPath();
    isoCtx.moveTo(x - 15, y);
    isoCtx.lineTo(x + 15, y);
    isoCtx.stroke();
    isoCtx.fillStyle = "#EF4444";
    isoCtx.fillText("V", x - 4, y + 5);
  } else if (type === "meter") {
    isoCtx.strokeStyle = "#10B981";
    isoCtx.beginPath();
    isoCtx.arc(x, y, 20, 0, Math.PI * 2);
    isoCtx.stroke();
    isoCtx.fillStyle = "#10B981";
    isoCtx.fillText("M", x - 5, y + 5);
  } else if (type === "consumer") {
    isoCtx.strokeStyle = "#F59E0B";
    isoCtx.strokeRect(x - 14, y - 14, 28, 28);
    isoCtx.fillStyle = "#F59E0B";
    isoCtx.fillText("C", x - 4, y + 5);
  } else if (type === "label") {
    isoCtx.fillStyle = getColor();
    isoCtx.fillText(getSizeText() + "\"", x + 10, y - 10);
  }
  drawCurrentPoint();
}

function addRiser(x, y) {
  planCtx.strokeStyle = "#F59E0B";
  planCtx.lineWidth = 3;
  planCtx.beginPath();
  planCtx.arc(x, y, 14, 0, Math.PI * 2);
  planCtx.stroke();
  planCtx.fillStyle = "#F59E0B";
  planCtx.font = "bold 14px Tahoma";
  planCtx.fillText("R", x - 5, y + 5);
}

function getCanvasCoords(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;

  let clientX, clientY;
  if (event.touches && event.touches.length > 0) {
    clientX = event.touches[0].clientX;
    clientY = event.touches[0].clientY;
  } else if (event.changedTouches && event.changedTouches.length > 0) {
    clientX = event.changedTouches[0].clientX;
    clientY = event.changedTouches[0].clientY;
  } else {
    clientX = event.clientX;
    clientY = event.clientY;
  }

  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY
  };
}

function loadImageToCanvas(cvs, dataUrl) {
  const img = new Image();
  img.onload = () => {
    const ctx = cvs.getContext("2d");
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    ctx.drawImage(img, 0, 0, cvs.width, cvs.height);
  };
  img.src = dataUrl;
}

function updateScale() {
  const v = document.getElementById("scaleSelect").value;
  const el = document.getElementById("currentScale");
  if (el) el.textContent = v === "50" ? "۱:۵۰" : "۱:۱۰۰";
}

function preparePrint() {
  const maps = document.getElementById("reportMaps");
  if (!maps) return;
  maps.innerHTML = `
    <div style="text-align:center;margin:1rem 0;page-break-inside:avoid">
      <h3>پلان ۲بعدی</h3>
      <img src="${planCanvas.toDataURL()}" style="max-width:90%;border:1px solid #999">
    </div>
    <div style="text-align:center;margin:1rem 0;page-break-inside:avoid">
      <h3>ایزومتریک</h3>
      <img src="${isoCanvas.toDataURL()}" style="max-width:90%;border:1px solid #999">
    </div>
  `;
}

// ========== رویدادهای ترسیم وصل‌شونده ==========
function handleIsoPointer(e) {
  e.preventDefault();
  e.stopPropagation();
  const coords = getCanvasCoords(isoCanvas, e);

  // اگر Shift نگه داشته باشد یا هنوز نقطه شروع ندارد، فقط نقطه فعلی را جابه‌جا می‌کند
  if (e.shiftKey || !hasStartPoint) {
    lastIso = { x: coords.x, y: coords.y };
    hasStartPoint = true;
    // نقطه را نمایش بده
    drawCurrentPoint();
    saveCurrentProject();
    return;
  }

  // در غیر این صورت، از نقطه قبلی به سمت جهت انتخاب‌شده خط می‌کشد و وصل می‌شود
  drawPipe(currentDir);
  saveCurrentProject();
}

function handlePlanPointer(e) {
  e.preventDefault();
  e.stopPropagation();
  const coords = getCanvasCoords(planCanvas, e);
  addRiser(coords.x, coords.y);
  saveCurrentProject();
}

if (isoCanvas) {
  isoCanvas.style.touchAction = "none";
  isoCanvas.addEventListener("pointerdown", handleIsoPointer);
}

if (planCanvas) {
  planCanvas.style.touchAction = "none";
  planCanvas.addEventListener("pointerdown", handlePlanPointer);
}

// دکمه‌های جهت — هر کلیک یک قطعه وصل از نقطه فعلی می‌کشد
["dirNorth", "dirEast", "dirSouth", "dirWest", "dirUp", "dirDown"].forEach(id => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener("click", () => {
      currentDir = id.replace("dir", "").toLowerCase();
      document.querySelectorAll(".iso-controls button").forEach(b => b.style.opacity = "1");
      el.style.opacity = "0.7";

      // مستقیم خط وصل بکش
      if (hasStartPoint) {
        drawPipe(currentDir);
        saveCurrentProject();
      }
    });
  }
});

function bindButton(id, handler) {
  const el = document.getElementById(id);
  if (el) el.addEventListener("click", handler);
}

bindButton("addElbowBtn", () => { addSymbol("elbow"); saveCurrentProject(); });
bindButton("addValveBtn", () => { addSymbol("valve"); saveCurrentProject(); });
bindButton("addMeterBtn", () => { addSymbol("meter"); saveCurrentProject(); });
bindButton("addConsumerBtn", () => { addSymbol("consumer"); saveCurrentProject(); });
bindButton("addLabelBtn", () => { addSymbol("label"); saveCurrentProject(); });
bindButton("addRiserBtn", () => {
  addRiser(planCanvas.width / 2, planCanvas.height / 2);
  saveCurrentProject();
});
bindButton("drawGridBtn", () => drawGrid());
bindButton("clearCanvasBtn", () => {
  initIso();
  initPlan();
  saveCurrentProject();
});
bindButton("saveIsoBtn", () => {
  saveCurrentProject();
  alert("نقشه ذخیره شد");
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

["projectName", "projectAddress", "inspectorName", "visitDate"].forEach(id => {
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
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

// شروع
initIso();
initPlan();
updateScale();
if (!projects.length) createNewProject();
else {
  renderProjectSelect();
  loadCurrentProject();
  render();
}
