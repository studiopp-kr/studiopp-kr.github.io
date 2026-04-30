const works = [
  {
    id: "molten-band",
    code: "001",
    title: "Molten Band",
    material: "Sterling silver, wax cast",
    ratio: "4 / 5",
    base: "#b6b3aa",
    toneA: "rgba(244,244,240,0.72)",
    toneB: "rgba(64,63,60,0.28)",
    angle: "16deg",
    shineX: "44%",
    shineY: "38%",
  },
  {
    id: "chain-study",
    code: "002",
    title: "Chain Study",
    material: "Silver links, oxidized finish",
    ratio: "3 / 4",
    base: "#e3e0d8",
    toneA: "rgba(40,40,38,0.22)",
    toneB: "rgba(255,255,255,0.7)",
    angle: "88deg",
    shineX: "58%",
    shineY: "44%",
  },
  {
    id: "hinge-object",
    code: "003",
    title: "Hinge Object",
    material: "Hand formed sheet",
    ratio: "5 / 4",
    base: "#9b9a94",
    toneA: "rgba(235,235,229,0.52)",
    toneB: "rgba(26,26,24,0.2)",
    angle: "-28deg",
    shineX: "38%",
    shineY: "56%",
  },
];

const stackPositions = [
  { x: "12%", y: "88px", w: "70%", rot: "-0.4deg" },
  { x: "4%", y: "252px", w: "66%", rot: "0.2deg" },
  { x: "33%", y: "178px", w: "44%", rot: "0.7deg" },
  { x: "57%", y: "122px", w: "32%", rot: "-0.2deg" },
  { x: "47%", y: "390px", w: "38%", rot: "0.5deg" },
  { x: "19%", y: "470px", w: "48%", rot: "-0.6deg" },
];

const thumbnailList = document.querySelector("#thumbnailList");
const stageStack = document.querySelector("#stageStack");
let orderedWorks = [...works];
let selectedId = works[0].id;
let dragState = null;

function setArtworkVars(element, work) {
  element.style.setProperty("--ratio", work.ratio);
  element.style.setProperty("--base", work.base);
  element.style.setProperty("--tone-a", work.toneA);
  element.style.setProperty("--tone-b", work.toneB);
  element.style.setProperty("--angle", work.angle);
  element.style.setProperty("--shine-x", work.shineX);
  element.style.setProperty("--shine-y", work.shineY);
}

function getThumbnailSrc(work) {
  return `img/${work.code}_01_01.png`;
}

function getWorkNumber(work) {
  return String(Number(work.code));
}

function getStackLayer(index) {
  return orderedWorks.length - index;
}

function renderThumbnails() {
  thumbnailList.innerHTML = "";

  orderedWorks.forEach((work, index) => {
    const item = document.createElement("li");
    item.className = "thumb-item";
    if (work.id === selectedId) item.classList.add("is-selected");
    item.dataset.id = work.id;

    const card = document.createElement("article");
    card.className = "thumb-card";

    const visual = document.createElement("div");
    visual.className = "thumb-visual has-image";
    setArtworkVars(visual, work);
    visual.innerHTML = `<img src="${getThumbnailSrc(work)}" alt="${work.title} thumbnail" draggable="false" />`;

    const meta = document.createElement("div");
    meta.className = "thumb-meta";
    meta.innerHTML = `<span>${getWorkNumber(work)}</span><span>${work.title}</span>`;

    card.append(visual, meta);
    item.append(card);

    item.addEventListener("pointerdown", (event) => startThumbnailDrag(event, work.id));

    if (index < orderedWorks.length - 1) {
      const separator = document.createElement("div");
      separator.className = "separator";
      separator.setAttribute("role", "presentation");
      separator.setAttribute("aria-hidden", "true");
      separator.textContent = "=";
      item.append(separator);
    }

    thumbnailList.append(item);
  });
}

function startThumbnailDrag(event, id) {
  if (event.button !== 0) return;
  event.preventDefault();

  selectedId = id;
  updateSelectedThumbnail();

  const item = event.currentTarget;
  const rows = getThumbnailRows();
  const sourceIndex = rows.indexOf(item);
  const rowRects = rows.map((row) => row.getBoundingClientRect());

  dragState = {
    id,
    item,
    sourceIndex,
    targetIndex: sourceIndex,
    startY: event.clientY,
    rowHeight: rowRects[sourceIndex].height,
    centers: rowRects.map((rect) => rect.top + rect.height / 2),
  };

  item.setPointerCapture(event.pointerId);
  item.classList.add("is-dragging");
  thumbnailList.classList.add("is-sorting");

  item.addEventListener("pointermove", moveThumbnailDrag);
  item.addEventListener("pointerup", endThumbnailDrag);
  item.addEventListener("pointercancel", cancelThumbnailDrag);
}

function moveThumbnailDrag(event) {
  if (!dragState) return;

  const nextIndex = getTargetIndex(event.clientY);
  const yOffset = event.clientY - dragState.startY;
  dragState.targetIndex = nextIndex;
  dragState.item.style.transform = `translate3d(0, ${yOffset}px, 0)`;
  dragState.item.style.zIndex = "3";

  previewThumbnailSlots();
}

function endThumbnailDrag(event) {
  if (!dragState) return;

  const { id, item, sourceIndex, targetIndex } = dragState;
  item.releasePointerCapture(event.pointerId);
  clearDragListeners(item);
  resetThumbnailPreview();

  if (sourceIndex !== targetIndex) {
    moveWorkToIndex(id, targetIndex);
    return;
  }

  renderThumbnails();
}

function cancelThumbnailDrag(event) {
  if (!dragState) return;

  dragState.item.releasePointerCapture(event.pointerId);
  clearDragListeners(dragState.item);
  resetThumbnailPreview();
  renderThumbnails();
}

function clearDragListeners(item) {
  item.removeEventListener("pointermove", moveThumbnailDrag);
  item.removeEventListener("pointerup", endThumbnailDrag);
  item.removeEventListener("pointercancel", cancelThumbnailDrag);
}

function getTargetIndex(pointerY) {
  return dragState.centers.reduce((targetIndex, center, index) => {
    return pointerY > center ? index : targetIndex;
  }, 0);
}

function previewThumbnailSlots() {
  const rows = getThumbnailRows();
  const { sourceIndex, targetIndex, rowHeight, item } = dragState;

  rows.forEach((row, index) => {
    if (row === item) return;

    let offset = 0;
    if (targetIndex > sourceIndex && index > sourceIndex && index <= targetIndex) {
      offset = -rowHeight;
    }

    if (targetIndex < sourceIndex && index >= targetIndex && index < sourceIndex) {
      offset = rowHeight;
    }

    row.style.transform = offset ? `translate3d(0, ${offset}px, 0)` : "";
  });
}

function resetThumbnailPreview() {
  thumbnailList.classList.remove("is-sorting");
  getThumbnailRows().forEach((row) => {
    row.classList.remove("is-dragging");
    row.style.transform = "";
    row.style.zIndex = "";
  });
  dragState = null;
}

function updateSelectedThumbnail() {
  getThumbnailRows().forEach((row) => {
    row.classList.toggle("is-selected", row.dataset.id === selectedId);
  });
}

function getThumbnailRows() {
  return Array.from(thumbnailList.querySelectorAll(".thumb-item"));
}

function renderStack() {
  stageStack.innerHTML = "";

  orderedWorks.forEach((work, index) => {
    const position = stackPositions[index % stackPositions.length];
    const card = document.createElement("article");
    card.className = "work-card";
    card.dataset.id = work.id;
    card.style.zIndex = getStackLayer(index);
    card.style.setProperty("--x", position.x);
    card.style.setProperty("--y", position.y);
    card.style.setProperty("--w", position.w);
    card.style.setProperty("--rot", position.rot);

    const topbar = document.createElement("div");
    topbar.className = "work-topbar";
    topbar.innerHTML = `
      <div class="window-dots" aria-hidden="true"><span></span><span></span></div>
      <div class="work-title">${work.title}</div>
      <div class="work-series">Silver Objects</div>
      <div class="work-year">2026</div>
    `;

    const body = document.createElement("div");
    body.className = "work-body";

    const info = document.createElement("div");
    info.className = "work-info";
    info.innerHTML = `
      <div>
        <h2>${work.title}</h2>
        <p>${work.material}. Dummy portfolio plate for arranging silver jewelry works.</p>
      </div>
      <div class="work-number">${getWorkNumber(work)}</div>
    `;

    const image = document.createElement("div");
    image.className = "work-image";
    setArtworkVars(image, work);
    image.innerHTML = `<span class="image-caption">Work ${work.code}</span>`;

    const footer = document.createElement("div");
    footer.className = "work-footer";
    footer.innerHTML = `<span>${getWorkNumber(work)}</span><span>${work.material}</span><span class="pill">Dummy</span>`;

    body.append(info, image);
    card.append(topbar, body, footer);
    stageStack.append(card);
  });
}

function reorderWorks(sourceId, targetId) {
  if (!sourceId || sourceId === targetId) return;

  const sourceIndex = orderedWorks.findIndex((work) => work.id === sourceId);
  const targetIndex = orderedWorks.findIndex((work) => work.id === targetId);
  if (sourceIndex < 0) return;
  if (targetIndex < 0) return;

  const [movedWork] = orderedWorks.splice(sourceIndex, 1);
  const nextTargetIndex = orderedWorks.findIndex((work) => work.id === targetId);
  orderedWorks.splice(nextTargetIndex, 0, movedWork);

  renderThumbnails();
  renderStack();
}

function moveWorkToIndex(sourceId, targetIndex) {
  const sourceIndex = orderedWorks.findIndex((work) => work.id === sourceId);
  if (sourceIndex < 0) return;

  const [movedWork] = orderedWorks.splice(sourceIndex, 1);
  orderedWorks.splice(targetIndex, 0, movedWork);

  renderThumbnails();
  renderStack();
}

renderThumbnails();
renderStack();
