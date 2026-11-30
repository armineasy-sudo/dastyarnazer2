// چک‌لیست پایه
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
    try { planStage = Konva.Node.create(p.planJson, "planContainer"); setupPlanEvents(); } catch(e) { initPlanStage(); }
  } else initPlanStage();

  if (p.isoJson) {
    try { isoStage = Konva.Node.create(p.isoJson, "isoContainer"); setupIsoEvents(); } catch(e) { initIsoStage(); }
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

// ========== Drawing System (Connected like CAD) ==========
let planStage, isoStage;
let currentMode = "wall"; // wall | space | pipe
let selectedLabel = null;
let labelTransformer = null;
let currentDir = "east";
let planLastPoint = null;
let isoLastPoint = null;
let planMarker = null;
let isoMarker = null;

const isoVectors = {
  east:  { x:  0.866, y:  0.5 },
  west:  { x: -0.866, y: -0.5 },
  north: { x: -0.866, y:  0.5 },
  south: { x:  0.866, y: -0.5 },
  up:    { x:  0,     y: -1   },
  down:  { x:  0,     y:  1   }
};

function getPipeColor() {
  const s = document.getElementById("pipeSize").value;
  return {"1/2":"#3B82F6","3/4":"#10B981","1":"#F59E0B","1.5":"#EF4444","2":"#8B5CF6"}[s] || "#3B82F6";
}

function getPixelsPerMeter() {
  const scale = parseInt(document.getElementById("scaleSelect").value) || 100;
  return scale === 50 ? 60 : 40;
}

function updateMarker(stage, point, isIso) {
  const layer = stage.findOne("Layer") || stage.children[0];
  if (isIso) {
    if (isoMarker) isoMarker.destroy();
    if (point) {
      isoMarker = new Konva.Circle({ x: point.x, y: point.y, radius: 6, fill: "#3B82F6", stroke: "#fff", strokeWidth: 2 });
      layer.add(isoMarker);
    }
  } else {
    if (planMarker) planMarker.destroy();
    if (point) {
      planMarker = new Konva.Circle({ x: point.x, y: point.y, radius: 6, fill: "#10B981", stroke: "#fff", strokeWidth: 2 });
      layer.add(planMarker);
    }
  }
  layer.batchDraw();
}

function initPlanStage() {
  const container = document.getElementById("planContainer");
  const w = container.clientWidth || 500;
  const h = 420;
  planStage = new Konva.Stage({ container: "planContainer", width: w, height: h });
  const layer = new Konva.Layer();
  planStage.add(layer);

  const ppm = getPixelsPerMeter();
  for (let x = 0; x < w; x += ppm) {
    layer.add(new Konva.Line({ points: [x, 0, x, h], stroke: "#1E293B", strokeWidth: 1 }));
  }
  for (let y = 0; y < h; y += ppm) {
    layer.add(new Konva.Line({ points: [0, y, w, y], stroke: "#1E293B", strokeWidth: 1 }));
  }
  layer.draw();
  planLastPoint = null;
  setupPlanEvents();
}

function setupPlanEvents() {
  planStage.off("pointerdown");
  planStage.on("pointerdown", function (e) {
    if (currentMode === "space") {
      // Click on empty area deselects
      if (e.target === planStage || e.target.getClassName() === "Layer") {
        deselectLabel();
      }
      return;
    }
    if (currentMode !== "wall") return;
    const pos = planStage.getPointerPosition();
    if (!pos) return;
    const isNew = e.evt.shiftKey || window._forceNewLine;
    window._forceNewLine = false;

    if (!planLastPoint || isNew) {
      planLastPoint = { x: pos.x, y: pos.y };
      updateMarker(planStage, planLastPoint, false);
      return;
    }

    let endX = pos.x, endY = pos.y;
    if (currentDir === "east" || currentDir === "west") endY = planLastPoint.y;
    else endX = planLastPoint.x;

    const layer = planStage.children[0];
    const line = new Konva.Line({
      points: [planLastPoint.x, planLastPoint.y, endX, endY],
      stroke: "#CBD5E1",
      strokeWidth: 5,
      lineCap: "round",
      lineJoin: "round"
    });
    layer.add(line);
    planLastPoint = { x: endX, y: endY };
    updateMarker(planStage, planLastPoint, false);
    layer.batchDraw();
    saveCurrentProject();
  });
}

function initIsoStage() {
  const container = document.getElementById("isoContainer");
  const w = container.clientWidth || 700;
  const h = 480;
  isoStage = new Konva.Stage({ container: "isoContainer", width: w, height: h });
  const layer = new Konva.Layer();
  isoStage.add(layer);

  const step = 40;
  const ang = Math.PI / 6;
  for (let y = 0; y < h; y += step) {
    layer.add(new Konva.Line({ points: [0, y, w, y], stroke: "#1E293B", strokeWidth: 1 }));
  }
  for (let x = -200; x < w + 200; x += step) {
    layer.add(new Konva.Line({ points: [x, h, x + h * Math.tan(ang), 0], stroke: "#1E293B", strokeWidth: 1 }));
    layer.add(new Konva.Line({ points: [x, h, x - h * Math.tan(ang), 0], stroke: "#1E293B", strokeWidth: 1 }));
  }
  layer.draw();
  isoLastPoint = null;
  setupIsoEvents();
}

function setupIsoEvents() {
  isoStage.off("pointerdown");
  isoStage.on("pointerdown", function (e) {
    if (currentMode !== "pipe") return;
    const pos = isoStage.getPointerPosition();
    if (!pos) return;
    const isNew = e.evt.shiftKey || window._forceNewLine;
    window._forceNewLine = false;

    if (!isoLastPoint || isNew) {
      isoLastPoint = { x: pos.x, y: pos.y };
      updateMarker(isoStage, isoLastPoint, true);
      return;
    }

    const vec = isoVectors[currentDir] || isoVectors.east;
    const dx = pos.x - isoLastPoint.x;
    const dy = pos.y - isoLastPoint.y;
    const proj = dx * vec.x + dy * vec.y;
    const len = Math.max(20, Math.abs(proj));
    const endX = isoLastPoint.x + vec.x * len * Math.sign(proj || 1);
    const endY = isoLastPoint.y + vec.y * len * Math.sign(proj || 1);

    const layer = isoStage.children[0];
    const line = new Konva.Line({
      points: [isoLastPoint.x, isoLastPoint.y, endX, endY],
      stroke: getPipeColor(),
      strokeWidth: 6,
      lineCap: "round",
      lineJoin: "round"
    });
    layer.add(line);

    const midX = (isoLastPoint.x + endX) / 2;
    const midY = (isoLastPoint.y + endY) / 2;
    const label = new Konva.Text({
      x: midX + 8,
      y: midY - 14,
      text: Math.round(len / 4) + "cm",
      fontSize: 12,
      fill: "#F1F5F9"
    });
    layer.add(label);

    isoLastPoint = { x: endX, y: endY };
    updateMarker(isoStage, isoLastPoint, true);
    layer.batchDraw();
    saveCurrentProject();
  });
}

function addSymbol(type) {
  const isIso = currentMode === "pipe";
  const stage = isIso ? isoStage : planStage;
  const point = isIso ? isoLastPoint : planLastPoint;
  if (!stage || !point) { alert("ابتدا نقطه شروع را با کلیک مشخص کنید"); return; }
  const layer = stage.children[0];
  const group = new Konva.Group({ x: point.x, y: point.y });

  if (type === "elbow") {
    group.add(new Konva.Arc({ innerRadius: 8, outerRadius: 12, angle: 90, fill: getPipeColor(), rotation: 45 }));
  } else if (type === "valve") {
    group.add(new Konva.Rect({ x: -8, y: -8, width: 16, height: 16, stroke: "#fff", strokeWidth: 2 }));
    group.add(new Konva.Text({ x: -5, y: -8, text: "V", fontSize: 14, fill: "#fff" }));
  } else if (type === "meter") {
    group.add(new Konva.Circle({ radius: 14, stroke: "#F59E0B", strokeWidth: 3 }));
    group.add(new Konva.Text({ x: -6, y: -8, text: "M", fontSize: 16, fill: "#F59E0B", fontStyle: "bold" }));
  } else if (type === "riser") {
    group.add(new Konva.Circle({ radius: 12, stroke: "#EF4444", strokeWidth: 3 }));
    group.add(new Konva.Text({ x: -5, y: -7, text: "R", fontSize: 16, fill: "#EF4444", fontStyle: "bold" }));
  } else if (type === "consumer") {
    const t = document.getElementById("consumerType").value;
    group.add(new Konva.Rect({ x: -16, y: -12, width: 32, height: 24, stroke: "#10B981", strokeWidth: 2, cornerRadius: 4 }));
    group.add(new Konva.Text({ x: -10, y: -6, text: t, fontSize: 14, fill: "#10B981", fontStyle: "bold" }));
  } else if (type === "label") {
    const size = document.getElementById("pipeSize").value;
    group.add(new Konva.Text({ x: 10, y: -10, text: size + "″", fontSize: 13, fill: "#fff" }));
  }
  layer.add(group);
  layer.batchDraw();
  saveCurrentProject();
}

function preparePrint() {
  const maps = document.getElementById("reportMaps");
  if (!maps) return;
  const planData = planStage ? planStage.toDataURL() : "";
  const isoData = isoStage ? isoStage.toDataURL() : "";
  maps.innerHTML = `
    <div style="text-align:center;margin:1rem 0;page-break-inside:avoid">
      <h3>پلان ۲بعدی معماری</h3>
      <img src="${planData}" style="max-width:90%;border:1px solid #999">
    </div>
    <div style="text-align:center;margin:1rem 0;page-break-inside:avoid">
      <h3>نمای ایزومتریک گاز</h3>
      <img src="${isoData}" style="max-width:90%;border:1px solid #999">
    </div>
  `;
}

// ========== Space Labels (Rotatable & Resizable) ==========
function createSpaceLabel(text, x, y) {
  const layer = planStage.children[0];
  const group = new Konva.Group({
    x: x || planStage.width() / 2,
    y: y || planStage.height() / 2,
    draggable: true,
    name: "spaceLabel"
  });

  const bg = new Konva.Rect({
    x: -40,
    y: -15,
    width: 80,
    height: 30,
    fill: "rgba(15, 23, 42, 0.75)",
    stroke: "#10B981",
    strokeWidth: 2,
    cornerRadius: 6,
    name: "labelBg"
  });

  const labelText = new Konva.Text({
    x: -35,
    y: -8,
    text: text || "فضا",
    fontSize: 14,
    fill: "#F1F5F9",
    fontFamily: "Vazirmatn, Tahoma, sans-serif",
    align: "center",
    width: 70,
    name: "labelText"
  });

  group.add(bg);
  group.add(labelText);

  // Double click to edit
  group.on("dblclick dbltap", function () {
    const newText = prompt("نام فضا را ویرایش کنید:", labelText.text());
    if (newText !== null && newText.trim() !== "") {
      labelText.text(newText.trim());
      layer.batchDraw();
      saveCurrentProject();
    }
  });

  // Select on click
  group.on("click tap", function (e) {
    e.cancelBubble = true;
    selectLabel(group);
  });

  layer.add(group);
  layer.batchDraw();
  selectLabel(group);
  saveCurrentProject();
  return group;
}

function selectLabel(group) {
  const layer = planStage.children[0];
  if (labelTransformer) {
    labelTransformer.destroy();
    labelTransformer = null;
  }
  selectedLabel = group;
  labelTransformer = new Konva.Transformer({
    nodes: [group],
    enabledAnchors: ["top-left", "top-right", "bottom-left", "bottom-right", "middle-left", "middle-right"],
    rotateEnabled: true,
    borderStroke: "#10B981",
    anchorStroke: "#10B981",
    anchorFill: "#0F172A",
    boundBoxFunc: function (oldBox, newBox) {
      if (newBox.width < 40 || newBox.height < 20) return oldBox;
      return newBox;
    }
  });
  layer.add(labelTransformer);
  layer.batchDraw();
}

function deselectLabel() {
  if (labelTransformer) {
    labelTransformer.destroy();
    labelTransformer = null;
  }
  selectedLabel = null;
  if (planStage) planStage.children[0].batchDraw();
}

// Events
function bindButton(id, handler) {
  const el = document.getElementById(id);
  if (el) el.addEventListener("click", handler);
}

bindButton("modeWall", () => {
  currentMode = "wall";
  document.querySelectorAll(".mode-btn").forEach(b => b.classList.remove("active"));
  document.getElementById("modeWall").classList.add("active");
  deselectLabel();
});
bindButton("modeSpace", () => {
  currentMode = "space";
  document.querySelectorAll(".mode-btn").forEach(b => b.classList.remove("active");
  document.getElementById("modeSpace").classList.add("active");
});
bindButton("modePipe", () => {
  currentMode = "pipe";
  document.querySelectorAll(".mode-btn").forEach(b => b.classList.remove("active"));
  document.getElementById("modePipe").classList.add("active");
});

bindButton("newLineBtn", () => { window._forceNewLine = true; alert("حالت خط جدید فعال شد. روی بوم کلیک کنید."); });

["dirNorth","dirEast","dirSouth","dirWest","dirUp","dirDown"].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener("click", () => {
    currentDir = id.replace("dir","").toLowerCase();
    document.querySelectorAll(".iso-controls button").forEach(b => b.style.opacity = "1");
    el.style.opacity = "0.65";
  });
});

bindButton("addElbowBtn", () => addSymbol("elbow"));
bindButton("addValveBtn", () => addSymbol("valve"));
bindButton("addMeterBtn", () => addSymbol("meter"));
bindButton("addRiserBtn", () => addSymbol("riser"));
bindButton("addConsumerBtn", () => addSymbol("consumer"));
bindButton("addSpaceLabelBtn", () => {
  const name = document.getElementById("spaceNameSelect").value || "فضا";
  createSpaceLabel(name);
});
bindButton("editLabelBtn", () => {
  if (!selectedLabel) { alert("ابتدا یک برچسب را انتخاب کنید"); return; }
  const textNode = selectedLabel.findOne(".labelText");
  if (textNode) {
    const newText = prompt("نام فضا را ویرایش کنید:", textNode.text());
    if (newText !== null && newText.trim() !== "") {
      textNode.text(newText.trim());
      planStage.children[0].batchDraw();
      saveCurrentProject();
    }
  }
});
bindButton("addLabelBtn", () => addSymbol("label"));

bindButton("clearCanvasBtn", () => {
  if (confirm("پاک کردن هر دو بوم؟")) {
    if (planStage) { planStage.destroy(); initPlanStage(); }
    if (isoStage) { isoStage.destroy(); initIsoStage(); }
    saveCurrentProject();
  }
});
bindButton("saveIsoBtn", () => { saveCurrentProject(); alert("ذخیره شد"); });

document.getElementById("scaleSelect")?.addEventListener("change", () => {});

document.getElementById("projectSelect")?.addEventListener("change", e => {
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

document.getElementById("search")?.addEventListener("input", render);
document.getElementById("categoryFilter")?.addEventListener("change", render);
document.getElementById("statusFilter")?.addEventListener("change", render);
document.getElementById("printBtn")?.addEventListener("click", () => {
  preparePrint();
  setTimeout(() => window.print(), 400);
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(()=>{});
}

// Start
initPlanStage();
initIsoStage();
if (!projects.length) createNewProject();
else {
  renderProjectSelect();
  loadCurrentProject();
  render();
}