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
  const nameEl = document.getElementById("projectName");
  if (nameEl) nameEl.value = p.name || "";
  const addrEl = document.getElementById("projectAddress");
  if (addrEl) addrEl.value = p.address || "";
  const inspEl = document.getElementById("inspectorName");
  if (inspEl) inspEl.value = p.inspector || "";
  const dateEl = document.getElementById("visitDate");
  if (dateEl) dateEl.value = p.date || "";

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
  const nameEl = document.getElementById("projectName");
  if (nameEl) p.name = nameEl.value;
  const addrEl = document.getElementById("projectAddress");
  if (addrEl) p.address = addrEl.value;
  const inspEl = document.getElementById("inspectorName");
  if (inspEl) p.inspector = inspEl.value;
  const dateEl = document.getElementById("visitDate");
  if (dateEl) p.date = dateEl.value;
  p.checklist = items;
  if (planStage) p.planJson = planStage.toJSON();
  if (isoStage) p.isoJson = isoStage.toJSON();
  saveAll();
}

function renderProjectSelect() {
  const sel = document.getElementById("projectSelect");
  if (!sel) return;
  sel.innerHTML = projects.map(p => `<option value="${p.id}" ${p.id===currentProjectId?"selected":""}>${p.name||"پروژه"}</option>`).join("");
}

function render() {
  const searchEl = document.getElementById("search");
  const catEl = document.getElementById("categoryFilter");
  const statEl = document.getElementById("statusFilter");
  const search = (searchEl ? searchEl.value : "").toLowerCase();
  const cat = catEl ? catEl.value : "all";
  const stat = statEl ? statEl.value : "all";
  const filtered = items.filter(it => {
    const s = (it.title+it.regulation).toLowerCase().includes(search);
    const c = cat==="all" || it.category===cat;
    const st = stat==="all" || it.status===stat;
    return s && c && st;
  });
  const checklistEl = document.getElementById("checklist");
  if (checklistEl) checklistEl.innerHTML = filtered.map(it => `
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
}

function statusName(s){ return {NOT_COMPLETED:"بررسی‌نشده",COMPLETED:"تأیید",REQUIRES_CORRECTION:"نیاز به اصلاح"}[s]||s; }
function setStatus(id,st){ const it=items.find(i=>i.id===id); if(it) it.status=st; saveCurrentProject(); render(); }
function setNotes(id,n){ const it=items.find(i=>i.id===id); if(it) it.notes=n; saveCurrentProject(); }

// ========== Drawing System ==========
let planStage, isoStage;
let currentMode = "wall";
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
  const el = document.getElementById("pipeSize");
  const s = el ? el.value : "1/2";
  return {"1/2":"#3B82F6","3/4":"#10B981","1":"#F59E0B","1.5":"#EF4444","2":"#8B5CF6"}[s] || "#3B82F6";
}

function getPixelsPerMeter() {
  const el = document.getElementById("scaleSelect");
  const scale = el ? parseInt(el.value) || 100 : 100;
  return scale === 50 ? 60 : 40;
}

function updateMarker(stage, point, isIso) {
  if (!stage) return;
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
  if (!container) return;
  const w = container.clientWidth || 500;
  const h = container.clientHeight || 400;
  planStage = new Konva.Stage({ container: "planContainer", width: w, height: h });
  const layer = new Konva.Layer();
  planStage.add(layer);

  const ppm = getPixelsPerMeter();
  for (let x = 0; x < w; x += ppm) {
    layer.add(new Konva.Line({ points: [x, 0, x, h], stroke: "#2A2A2A", strokeWidth: 1 }));
  }
  for (let y = 0; y < h; y += ppm) {
    layer.add(new Konva.Line({ points: [0, y, w, y], stroke: "#2A2A2A", strokeWidth: 1 }));
  }
  layer.draw();
  planLastPoint = null;
  setupPlanEvents();
}

function setupPlanEvents() {
  if (!planStage) return;
  planStage.off("pointerdown");
  planStage.on("pointerdown", function (e) {
    if (currentMode === "space") {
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
      strokeWidth: 3,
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
  if (!container) return;
  const w = container.clientWidth || 500;
  const h = container.clientHeight || 400;
  isoStage = new Konva.Stage({ container: "isoContainer", width: w, height: h });
  const layer = new Konva.Layer();
  isoStage.add(layer);

  const step = 40;
  const ang = Math.PI / 6;
  for (let y = 0; y < h; y += step) {
    layer.add(new Konva.Line({ points: [0, y, w, y], stroke: "#2A2A2A", strokeWidth: 1 }));
  }
  for (let x = -200; x < w + 200; x += step) {
    layer.add(new Konva.Line({ points: [x, h, x + h * Math.tan(ang), 0], stroke: "#2A2A2A", strokeWidth: 1 }));
    layer.add(new Konva.Line({ points: [x, h, x - h * Math.tan(ang), 0], stroke: "#2A2A2A", strokeWidth: 1 }));
  }
  layer.draw();
  isoLastPoint = null;
  setupIsoEvents();
}

function setupIsoEvents() {
  if (!isoStage) return;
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
      strokeWidth: 4,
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
      fontSize: 11,
      fill: "#CCCCCC"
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
    const tEl = document.getElementById("consumerType");
    const t = tEl ? tEl.value : "H";
    group.add(new Konva.Rect({ x: -16, y: -12, width: 32, height: 24, stroke: "#10B981", strokeWidth: 2, cornerRadius: 4 }));
    group.add(new Konva.Text({ x: -10, y: -6, text: t, fontSize: 14, fill: "#10B981", fontStyle: "bold" }));
  }
  layer.add(group);
  layer.batchDraw();
  saveCurrentProject();
}

// ========== Space Labels ==========
function createSpaceLabel(text, x, y) {
  if (!planStage) { alert("ابتدا پلان را بارگذاری کنید"); return; }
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
    fill: "rgba(30, 30, 30, 0.9)",
    stroke: "#10B981",
    strokeWidth: 2,
    cornerRadius: 4,
    name: "labelBg"
  });

  const labelText = new Konva.Text({
    x: -35,
    y: -8,
    text: text || "فضا",
    fontSize: 13,
    fill: "#FFFFFF",
    fontFamily: "Segoe UI, Tahoma, sans-serif",
    align: "center",
    width: 70,
    name: "labelText"
  });

  group.add(bg);
  group.add(labelText);

  group.on("dblclick dbltap", function () {
    const newText = prompt("نام فضا را ویرایش کنید:", labelText.text());
    if (newText !== null && newText.trim() !== "") {
      labelText.text(newText.trim());
      layer.batchDraw();
      saveCurrentProject();
    }
  });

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
  if (!planStage) return;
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
    borderStroke: "#007ACC",
    anchorStroke: "#007ACC",
    anchorFill: "#1E1E1E"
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

// ========== Pipe Segment Menu ==========
function openPipeModal() {
  const modal = document.getElementById("pipeModal");
  if (modal) modal.classList.add("active");
  const mainSize = document.getElementById("pipeSize");
  const modalSize = document.getElementById("modalPipeSize");
  if (mainSize && modalSize) modalSize.value = mainSize.value;
}

function closePipeModal() {
  const modal = document.getElementById("pipeModal");
  if (modal) modal.classList.remove("active");
}

function drawPipeSegment(size, direction, lengthCm, isIso) {
  const stage = isIso ? isoStage : planStage;
  const lastPoint = isIso ? isoLastPoint : planLastPoint;
  if (!stage || !lastPoint) {
    alert("ابتدا نقطه شروع را با کلیک مشخص کنید");
    return;
  }

  const ppm = getPixelsPerMeter();
  const lenPx = (lengthCm / 100) * ppm;

  let endX, endY;
  if (isIso) {
    const vec = isoVectors[direction] || isoVectors.east;
    endX = lastPoint.x + vec.x * lenPx;
    endY = lastPoint.y + vec.y * lenPx;
  } else {
    if (direction === "east") { endX = lastPoint.x + lenPx; endY = lastPoint.y; }
    else if (direction === "west") { endX = lastPoint.x - lenPx; endY = lastPoint.y; }
    else if (direction === "north") { endX = lastPoint.x; endY = lastPoint.y - lenPx; }
    else if (direction === "south") { endX = lastPoint.x; endY = lastPoint.y + lenPx; }
    else { endX = lastPoint.x + lenPx; endY = lastPoint.y; }
  }

  const layer = stage.children[0];
  const color = {"1/2":"#3B82F6","3/4":"#10B981","1":"#F59E0B","1.5":"#EF4444","2":"#8B5CF6"}[size] || "#3B82F6";

  const line = new Konva.Line({
    points: [lastPoint.x, lastPoint.y, endX, endY],
    stroke: color,
    strokeWidth: isIso ? 4 : 3,
    lineCap: "round",
    lineJoin: "round"
  });
  layer.add(line);

  const midX = (lastPoint.x + endX) / 2;
  const midY = (lastPoint.y + endY) / 2;
  const label = new Konva.Text({
    x: midX + 6,
    y: midY - 14,
    text: lengthCm + " cm",
    fontSize: 11,
    fill: "#CCCCCC"
  });
  layer.add(label);

  if (isIso) {
    isoLastPoint = { x: endX, y: endY };
    updateMarker(stage, isoLastPoint, true);
  } else {
    planLastPoint = { x: endX, y: endY };
    updateMarker(stage, planLastPoint, false);
  }

  layer.batchDraw();
  saveCurrentProject();
}

// ========== Chimney & Air Vent ==========
function createChimney(x, y, diameter, isPackage) {
  if (!planStage) { alert("ابتدا پلان را بارگذاری کنید"); return; }
  const layer = planStage.children[0];
  const group = new Konva.Group({
    x: x || planStage.width() / 2,
    y: y || planStage.height() / 2,
    draggable: true,
    name: "chimney"
  });

  const circle = new Konva.Circle({
    radius: 12,
    stroke: isPackage ? "#10B981" : "#EF4444",
    strokeWidth: 2,
    fill: "rgba(30, 30, 30, 0.8)"
  });
  group.add(circle);

  const diaText = new Konva.Text({
    x: -18,
    y: 16,
    text: diameter || "Ø10",
    fontSize: 11,
    fill: isPackage ? "#10B981" : "#EF4444",
    fontStyle: "bold",
    name: "chimneyDia"
  });
  group.add(diaText);

  if (isPackage) {
    const arrow = new Konva.Arrow({
      points: [0, -16, 0, -36],
      pointerLength: 6,
      pointerWidth: 6,
      fill: "#10B981",
      stroke: "#10B981",
      strokeWidth: 2
    });
    group.add(arrow);
  }

  group.on("dblclick dbltap", function () {
    const newDia = prompt("قطر دودکش را وارد کنید:", diaText.text());
    if (newDia !== null && newDia.trim() !== "") {
      diaText.text(newDia.trim());
      layer.batchDraw();
      saveCurrentProject();
    }
  });

  layer.add(group);
  layer.batchDraw();
  saveCurrentProject();
  return group;
}

function createAirVent(x, y) {
  if (!planStage) { alert("ابتدا پلان را بارگذاری کنید"); return; }
  const layer = planStage.children[0];
  const group = new Konva.Group({
    x: x || planStage.width() / 2,
    y: y || planStage.height() / 2,
    draggable: true,
    name: "airVent"
  });

  const rect = new Konva.Rect({
    x: -18,
    y: -8,
    width: 36,
    height: 16,
    stroke: "#3B82F6",
    strokeWidth: 2,
    fill: "rgba(30, 30, 30, 0.8)",
    cornerRadius: 2
  });
  group.add(rect);

  for (let i = -10; i <= 10; i += 7) {
    group.add(new Konva.Line({
      points: [i, -5, i, 5],
      stroke: "#3B82F6",
      strokeWidth: 1
    }));
  }

  const ventText = new Konva.Text({
    x: -80,
    y: 14,
    text: "۲ عدد دریچه ۱۰×۱۵",
    fontSize: 10,
    fill: "#3B82F6",
    name: "ventText"
  });
  group.add(ventText);

  group.on("dblclick dbltap", function () {
    const newText = prompt("متن دریچه را ویرایش کنید:", ventText.text());
    if (newText !== null && newText.trim() !== "") {
      ventText.text(newText.trim());
      layer.batchDraw();
      saveCurrentProject();
    }
  });

  layer.add(group);
  layer.batchDraw();
  saveCurrentProject();
  return group;
}

// ========== Events ==========
function initApp() {
  function bindButton(id, handler) {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("click", handler);
    } else {
      console.warn("Button not found:", id);
    }
  }

  bindButton("modeWall", () => {
    currentMode = "wall";
    document.querySelectorAll(".ribbon-btn").forEach(b => b.classList.remove("active"));
    const el = document.getElementById("modeWall");
    if (el) el.classList.add("active");
    const statusMode = document.getElementById("statusMode");
    if (statusMode) statusMode.textContent = "دیوار";
    deselectLabel();
  });
  bindButton("modeSpace", () => {
    currentMode = "space";
    document.querySelectorAll(".ribbon-btn").forEach(b => b.classList.remove("active"));
    const el = document.getElementById("modeSpace");
    if (el) el.classList.add("active");
    const statusMode = document.getElementById("statusMode");
    if (statusMode) statusMode.textContent = "فضا";
  });
  bindButton("modePipe", () => {
    currentMode = "pipe";
    document.querySelectorAll(".ribbon-btn").forEach(b => b.classList.remove("active"));
    const el = document.getElementById("modePipe");
    if (el) el.classList.add("active");
    const statusMode = document.getElementById("statusMode");
    if (statusMode) statusMode.textContent = "لوله";
  });

  bindButton("newLineBtn", () => { window._forceNewLine = true; alert("حالت خط جدید فعال شد. روی بوم کلیک کنید."); });

  ["dirNorth","dirEast","dirSouth","dirWest","dirUp","dirDown"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("click", () => {
      currentDir = id.replace("dir","").toLowerCase();
    });
  });

  bindButton("addElbowBtn", () => addSymbol("elbow"));
  bindButton("addValveBtn", () => addSymbol("valve"));
  bindButton("addMeterBtn", () => addSymbol("meter"));
  bindButton("addRiserBtn", () => addSymbol("riser"));
  bindButton("addConsumerBtn", () => addSymbol("consumer"));
  bindButton("addSpaceLabelBtn", () => {
    const nameEl = document.getElementById("spaceNameSelect");
    const name = nameEl ? nameEl.value : "فضا";
    createSpaceLabel(name);
  });
  bindButton("editLabelBtn", () => {
    if (!selectedLabel) { alert("ابتدا یک برچسب را انتخاب کنید"); return; }
    const textNode = selectedLabel.findOne(".labelText");
    if (textNode) {
      const newText = prompt("نام فضا را ویرایش کنید:", textNode.text());
      if (newText !== null && newText.trim() !== "") {
        textNode.text(newText.trim());
        if (planStage) planStage.children[0].batchDraw();
        saveCurrentProject();
      }
    }
  });

  bindButton("openPipeMenuBtn", openPipeModal);
  bindButton("addChimneyBtn", () => createChimney(null, null, "Ø10", false));
  bindButton("addPackageChimneyBtn", () => createChimney(null, null, "Ø15", true));
  bindButton("addAirVentBtn", () => createAirVent());

  const confirmBtn = document.getElementById("confirmPipeBtn");
  if (confirmBtn) confirmBtn.addEventListener("click", () => {
    const sizeEl = document.getElementById("modalPipeSize");
    const dirEl = document.getElementById("modalDirection");
    const lenEl = document.getElementById("modalLength");
    const size = sizeEl ? sizeEl.value : "1/2";
    const dir = dirEl ? dirEl.value : "east";
    const len = lenEl ? parseFloat(lenEl.value) || 100 : 100;
    const isIso = currentMode === "pipe";
    drawPipeSegment(size, dir, len, isIso);
    closePipeModal();
  });

  const cancelBtn = document.getElementById("cancelPipeBtn");
  if (cancelBtn) cancelBtn.addEventListener("click", closePipeModal);

  const closeModalBtn = document.getElementById("closeModalBtn");
  if (closeModalBtn) closeModalBtn.addEventListener("click", closePipeModal);

  bindButton("newProjectBtn", createNewProject);
  bindButton("deleteProjectBtn", deleteCurrentProject);
  const projSel = document.getElementById("projectSelect");
  if (projSel) projSel.addEventListener("change", function() {
    currentProjectId = this.value;
    saveAll();
    loadCurrentProject();
    render();
  });

  ["search", "categoryFilter", "statusFilter"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", render);
  });

  bindButton("printBtn", () => {
    window.print();
  });

  bindButton("clearCanvasBtn", () => {
    if (confirm("پاک کردن بوم؟")) {
      if (planStage) {
        planStage.destroy();
        initPlanStage();
      }
      if (isoStage) {
        isoStage.destroy();
        initIsoStage();
      }
      saveCurrentProject();
    }
  });

  // Ribbon tabs
  document.querySelectorAll(".ribbon-tab").forEach(tab => {
    tab.addEventListener("click", function() {
      document.querySelectorAll(".ribbon-tab").forEach(t => t.classList.remove("active"));
      this.classList.add("active");
      const tabName = this.dataset.tab;
      document.querySelectorAll(".ribbon-content").forEach(c => c.classList.add("view-hidden"));
      const content = document.getElementById("ribbon" + tabName.charAt(0).toUpperCase() + tabName.slice(1));
      if (content) content.classList.remove("view-hidden");
    });
  });

  // View tabs
  const tabPlan = document.getElementById("tabPlan");
  const tabIso = document.getElementById("tabIso");
  const planContainer = document.getElementById("planContainer");
  const isoContainer = document.getElementById("isoContainer");

  if (tabPlan) tabPlan.addEventListener("click", function() {
    document.querySelectorAll(".view-tab").forEach(t => t.classList.remove("active"));
    this.classList.add("active");
    if (planContainer) planContainer.classList.remove("view-hidden");
    if (isoContainer) isoContainer.classList.add("view-hidden");
  });

  if (tabIso) tabIso.addEventListener("click", function() {
    document.querySelectorAll(".view-tab").forEach(t => t.classList.remove("active"));
    this.classList.add("active");
    if (isoContainer) isoContainer.classList.remove("view-hidden");
    if (planContainer) planContainer.classList.add("view-hidden");
  });

  // Command line
  const commandInput = document.getElementById("commandInput");
  if (commandInput) {
    commandInput.addEventListener("keydown", function(e) {
      if (e.key === "Enter") {
        const cmd = this.value.trim().toLowerCase();
        this.value = "";
        if (cmd === "line" || cmd === "l") {
          document.getElementById("modeWall")?.click();
        } else if (cmd === "pipe" || cmd === "p") {
          document.getElementById("modePipe")?.click();
        } else if (cmd === "text" || cmd === "t") {
          document.getElementById("modeSpace")?.click();
        }
      }
    });
  }

  // Init
  if (!projects.length) createNewProject();
  else {
    renderProjectSelect();
    loadCurrentProject();
    render();
  }

  console.log("همیار ناظر initialized");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}
