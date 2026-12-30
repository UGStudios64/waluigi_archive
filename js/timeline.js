const PLATFORM_META = {
  N64: { mark: "64", label: "Nintendo 64" },
  GCN: { mark: "GC", label: "GameCube" },
  GBC: { mark: "GB", label: "GameBoy Color" },
  GBA: { mark: "BA", label: "GameBoy Advance" },
  DS:  { mark: "DS", label: "Nintendo DS" },
  "3DS": { mark: "3D", label: "3DS" },
  Wii: { mark: "W", label: "Wii" },
  "Wii U": { mark: "U", label: "Wii U" },
  Switch: { mark: "SW", label: "Switch" },
  "Switch 2": { mark: "S2", label: "Switch 2" },
  Mobile: { mark: "M", label: "Mobile" },
  Arcade: { mark: "A", label: "Arcade" },
  Flash: { mark: "F", label: "Flash" },
  Archive: { mark: "—", label: "Archive" }
};

function renderConsoleIcon(platform) {
  const plat = platform || "Archive";
  const meta = PLATFORM_META[plat] || PLATFORM_META.Archive;
  return `
    <span class="console-badge" data-platform="${plat}" title="${meta.label}" aria-label="${meta.label}">
      <span class="badge-mark">${meta.mark}</span>
      <span>${meta.label}</span>
    </span>
  `;
}

function isDatelessPlatform(platform) {
  return platform === "Flash" || platform === "Arcade";
}

const MONTH_MAP = {
  january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
  july: 6, august: 7, september: 8, october: 9, november: 10, december: 11
};

const REGION_NAMES = {
  jp: "Japan (JP)",
  na: "North America (NA)",
  eu: "Europe / PAL (EU)",
  ww: "Worldwide (WW)"
};

const PLACEHOLDER_IMG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='96'%3E%3Crect width='100%25' height='100%25' fill='%231e2538'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-family='sans-serif' font-size='10'%3EAdd cover%3C/text%3E%3C/svg%3E";

let EVENTS = [];
let currentModalEvent = null;
let activeFilter = "all";
const clusterElementsByYear = new Map();

document.addEventListener("DOMContentLoaded", async () => {
  const track = document.getElementById("timelineTrack");
  const axisLine = document.getElementById("axisLine");
  const axisDotV = document.getElementById("axisDotV");
  const axisLineV = document.getElementById("axisLineV");
  const axisTail = document.getElementById("axisTail");
  const axisTailV = document.getElementById("axisTailV");
  const section = document.getElementById("timelineSection");
  const progressBar = document.getElementById("progressBar");

  if (!track || !section) return;

  const yearBtn = document.getElementById("yearBtn");
  const yearBtnLabel = document.getElementById("yearBtnLabel");
  const playableBtn = document.getElementById("playableBtn");
  const keyBtn = document.getElementById("keyBtn");
  const arcadeBtn = document.getElementById("arcadeBtn");
  const flashBtn = document.getElementById("flashBtn");
  const yearPopover = document.getElementById("yearPopover");
  const yearAllBtn = document.getElementById("yearAllBtn");
  const yearGrid = document.getElementById("yearGrid");

  const modalBackdrop = document.getElementById("modalBackdrop");
  const modalImg = document.getElementById("modalImg");
  const modalDate = document.getElementById("modalDate");
  const modalPlayable = document.getElementById("modalPlayable");
  const modalMilestone = document.getElementById("modalMilestone");
  const modalArcade = document.getElementById("modalArcade");
  const modalFlash = document.getElementById("modalFlash");
  const modalTitle = document.getElementById("modalTitle");
  const modalDesc = document.getElementById("modalDesc");
  const modalGameLink = document.getElementById("modalGameLink");
  const modalClose = document.getElementById("modalClose");
  const wwFlagBtn = document.getElementById("wwFlagBtn");
  const regionLabel = document.getElementById("regionLabel");
  const regionValue = document.getElementById("regionValue");
  const flagButtons = Array.from(document.querySelectorAll(".flag-btn"));

  function isMobileLayout() {
    return window.innerWidth <= 768;
  }

  function parseEventTime(ev) {
    const year = Number(ev.year) || 2000;
    if (isDatelessPlatform(ev.platform) || !(ev.date || "").trim()) {
      return new Date(year, 0, 1).getTime();
    }
    const parts = (ev.date || "").trim().split(/\s+/);
    const month = MONTH_MAP[(parts[0] || "").toLowerCase()] ?? 0;
    const day = Number(parts[1]) || 1;
    return new Date(year, month, day).getTime();
  }

  function selectRegion(region) {
    if (!currentModalEvent) return;
    const rel = currentModalEvent.releases || {};
    flagButtons.forEach(btn => btn.classList.toggle("active", btn.dataset.region === region));
    regionLabel.textContent = REGION_NAMES[region] || "Release date";
    regionValue.textContent = rel[region] || "—";
  }

  function openModal(ev) {
    currentModalEvent = ev;
    modalImg.src = ev.image || PLACEHOLDER_IMG;
    const datePart = isDatelessPlatform(ev.platform) ? "" : (ev.date ? `${ev.date}, ` : "");
    modalDate.textContent = `${datePart}${ev.year}${ev.platform ? ` · ${ev.platform}` : ""}`;
    modalPlayable.style.display = ev.playable ? "inline-block" : "none";
    modalMilestone.style.display = ev.milestone ? "inline-block" : "none";
    modalArcade.style.display = ev.platform === "Arcade" ? "inline-block" : "none";
    modalFlash.style.display = ev.platform === "Flash" ? "inline-block" : "none";
    modalTitle.textContent = ev.title;
    modalDesc.textContent = ev.desc;
    modalGameLink.href = ev.url && ev.url.trim() ? ev.url.trim() : "#";

    const rel = ev.releases || {};
    const hasWW = Boolean(rel.ww);
    wwFlagBtn.style.display = hasWW ? "inline-flex" : "none";
    const defaultRegion = hasWW ? "ww" : (rel.jp ? "jp" : (rel.na ? "na" : "eu"));
    selectRegion(defaultRegion);

    modalBackdrop.classList.add("open");
  }

  flagButtons.forEach(btn => btn.addEventListener("click", () => selectRegion(btn.dataset.region)));
  if (modalClose) modalClose.addEventListener("click", () => modalBackdrop.classList.remove("open"));
  if (modalBackdrop) modalBackdrop.addEventListener("click", (e) => { if (e.target === modalBackdrop) modalBackdrop.classList.remove("open"); });

  function syncFilterUI() {
    const selectedYear = activeFilter.startsWith("year:") ? activeFilter.replace("year:", "") : null;
    yearBtnLabel.textContent = selectedYear ? `Year: ${selectedYear}` : "Year: All";
    yearBtn.classList.toggle("has-year", Boolean(selectedYear));
    yearAllBtn.classList.toggle("active", activeFilter === "all");
    yearGrid.querySelectorAll(".year-chip").forEach(chip => chip.classList.toggle("active", chip.dataset.year === selectedYear));
    playableBtn.classList.toggle("active", activeFilter === "playable");
    keyBtn.classList.toggle("active", activeFilter === "key");
    arcadeBtn.classList.toggle("active", activeFilter === "arcade");
    flashBtn.classList.toggle("active", activeFilter === "flash");
  }

  function applyFilter(nextFilter) {
    activeFilter = nextFilter;
    syncFilterUI();
    renderTimeline();
  }

  function buildYearGrid() {
    const years = Array.from(new Set(EVENTS.map(ev => ev.year)));
    yearGrid.innerHTML = "";
    years.forEach(y => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "year-chip";
      chip.dataset.year = y;
      chip.textContent = y;
      chip.addEventListener("click", () => {
        yearPopover.classList.remove("open");
        yearBtn.setAttribute("aria-expanded", "false");
        applyFilter(`year:${y}`);
      });
      yearGrid.appendChild(chip);
    });
  }

  yearBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = yearPopover.classList.toggle("open");
    yearBtn.setAttribute("aria-expanded", String(isOpen));
  });
  yearAllBtn.addEventListener("click", () => { yearPopover.classList.remove("open"); yearBtn.setAttribute("aria-expanded", "false"); applyFilter("all"); });
  playableBtn.addEventListener("click", () => { yearPopover.classList.remove("open"); yearBtn.setAttribute("aria-expanded", "false"); applyFilter(activeFilter === "playable" ? "all" : "playable"); });
  keyBtn.addEventListener("click", () => { yearPopover.classList.remove("open"); yearBtn.setAttribute("aria-expanded", "false"); applyFilter(activeFilter === "key" ? "all" : "key"); });
  arcadeBtn.addEventListener("click", () => { yearPopover.classList.remove("open"); yearBtn.setAttribute("aria-expanded", "false"); applyFilter(activeFilter === "arcade" ? "all" : "arcade"); });
  flashBtn.addEventListener("click", () => { yearPopover.classList.remove("open"); yearBtn.setAttribute("aria-expanded", "false"); applyFilter(activeFilter === "flash" ? "all" : "flash"); });
  document.addEventListener("click", (e) => {
    if (!yearPopover.contains(e.target) && !yearBtn.contains(e.target)) {
      yearPopover.classList.remove("open");
      yearBtn.setAttribute("aria-expanded", "false");
    }
  });

  function buildCard(ev, offsetPx, isTop, cardW, zIndex, scale = 1) {
    const card = document.createElement("div");
    card.className = `mini-card${ev.milestone ? " is-milestone" : ""}${ev.empty ? " is-empty" : ""}`;
    card.style.width = `${cardW}px`;
    card.style.zIndex = String(zIndex);
    if (!isMobileLayout()) {
      if (isTop) card.style.bottom = `calc(50% + ${offsetPx}px)`;
      else card.style.top = `calc(50% + ${offsetPx}px)`;
    }

    const imgSrc = ev.image || PLACEHOLDER_IMG;
    const playableBadge = ev.playable ? `<span class="badge-playable">Playable</span>` : "";
    const milestoneBadge = ev.milestone ? `<span class="badge-milestone">Key</span>` : "";
    const dateText = isDatelessPlatform(ev.platform) ? "" : ev.date;

    card.innerHTML = `
      <div class="mini-img">
        ${milestoneBadge}
        ${playableBadge}
        <img src="${imgSrc}" alt="${ev.title}" onerror="this.src='${PLACEHOLDER_IMG}'">
      </div>
      <div class="mini-body">
        <div class="mini-date">${dateText}</div>
        <div class="mini-title">${ev.title}</div>
        <div class="mini-console">${renderConsoleIcon(ev.platform)}</div>
      </div>
    `;

    if (!isMobileLayout() && scale !== 1) {
      const imgBox = card.querySelector(".mini-img");
      const bodyBox = card.querySelector(".mini-body");
      const titleBox = card.querySelector(".mini-title");
      if (imgBox) imgBox.style.height = `${Math.round(92 * scale)}px`;
      if (bodyBox) {
        bodyBox.style.padding = `${Math.round(8 * scale)}px ${Math.round(10 * scale)}px`;
        bodyBox.style.gap = `${Math.max(4, Math.round(4 * scale))}px`;
      }
      if (titleBox) titleBox.style.fontSize = `${(0.84 * scale).toFixed(2)}rem`;
    }

    card.addEventListener("click", () => openModal(ev));
    return card;
  }

  function sampleAxisPalette(t) {
    const stops = [
      { pos: 0.00, rgb: [91, 33, 182] },
      { pos: 0.25, rgb: [168, 85, 247] },
      { pos: 0.50, rgb: [250, 204, 21] },
      { pos: 0.75, rgb: [168, 85, 247] },
      { pos: 1.00, rgb: [91, 33, 182] }
    ];
    const x = ((t % 1) + 1) % 1;
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i], b = stops[i + 1];
      if (x >= a.pos && x <= b.pos) {
        const k = (x - a.pos) / Math.max(b.pos - a.pos, 1e-6);
        const rgb = a.rgb.map((v, idx) => Math.round(v + (b.rgb[idx] - v) * k));
        return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
      }
    }
    return "rgb(91, 33, 182)";
  }

  function updateAxisGeometry() {
    const clusters = track.querySelectorAll(".year-cluster");
    if (!clusters.length) {
      axisLine.style.display = "none";
      axisTail.style.display = "none";
      axisDotV.style.display = "none";
      axisLineV.style.display = "none";
      axisTailV.style.display = "none";
      return;
    }

    if (isMobileLayout()) {
      axisLine.style.display = "none";
      axisTail.style.display = "none";

      const firstCluster = clusters[0];
      const firstHub = firstCluster.querySelector(".year-hub");
      const lastCluster = clusters[clusters.length - 1];

      const startY = firstCluster.offsetTop + (firstHub ? firstHub.offsetHeight / 2 : 0);
      const endY = lastCluster.offsetTop + lastCluster.offsetHeight;
      const lineHeight = Math.max(endY - startY, 0);

      const is2000 = firstCluster.dataset.year === "2000";
      axisDotV.style.display = is2000 ? "block" : "none";
      axisDotV.style.top = `${startY}px`;

      axisLineV.style.display = "block";
      axisLineV.style.top = `${startY}px`;
      axisLineV.style.height = `${lineHeight}px`;

      axisTailV.style.display = "block";
      axisTailV.style.top = `${endY}px`;
      axisTailV.style.setProperty("--tail-grad-v", "linear-gradient(180deg, #7c3aed 0%, #a855f7 45%, #facc15 100%)");
      return;
    }

    axisDotV.style.display = "none";
    axisLineV.style.display = "none";
    axisTailV.style.display = "none";

    axisLine.style.top = "";
    axisLine.style.height = "";
    axisTail.style.top = "";
    axisTail.style.height = "";

    const firstHub = clusters[0].querySelector(".year-hub");
    const startX = clusters[0].offsetLeft + (firstHub ? firstHub.offsetWidth / 2 : 0);
    const endX = axisTail.offsetLeft + 6;
    const axisWidth = Math.max(endX - startX, 0);
    const tailWidth = axisTail.offsetWidth || 200;

    axisLine.style.display = axisWidth > 0 ? "block" : "none";
    axisLine.style.left = `${startX}px`;
    axisLine.style.width = `${axisWidth}px`;
    axisTail.style.display = "block";

    const period = Math.max(axisWidth, 420);
    const seamColor = sampleAxisPalette((axisWidth % period) / period);
    const midColor = sampleAxisPalette(((axisWidth + tailWidth * 0.5) % period) / period);
    const endColor = sampleAxisPalette(((axisWidth + tailWidth) % period) / period);

    axisLine.style.setProperty("--axis-grad", `linear-gradient(90deg, #5b21b6 0%, #a855f7 25%, #facc15 50%, #a855f7 75%, #5b21b6 100%)`);
    axisLine.style.backgroundSize = `${period}px 100%`;
    axisLine.style.backgroundRepeat = "repeat-x";
    axisTail.style.setProperty("--tail-grad", `linear-gradient(90deg, ${seamColor} 0%, ${midColor} 55%, ${endColor} 100%)`);
  }

  function updateMobileFades() {
    if (!isMobileLayout()) {
      track.querySelectorAll(".mini-card, .year-hub").forEach(el => {
        el.style.opacity = "";
        el.style.pointerEvents = "";
      });
      return;
    }

    const topBar = document.querySelector(".top-bar");
    const topBarBottom = topBar ? topBar.getBoundingClientRect().bottom : 132;
    const fadeZone = 56;

    track.querySelectorAll(".mini-card").forEach(card => {
      const rect = card.getBoundingClientRect();
      const dist = rect.bottom - topBarBottom;
      const opacity = dist <= 0 ? 0 : Math.max(0, Math.min(1, dist / fadeZone));
      card.style.opacity = opacity.toFixed(3);
      card.style.pointerEvents = opacity < 0.15 ? "none" : "";
    });

    track.querySelectorAll(".year-hub").forEach(hub => {
      const rect = hub.getBoundingClientRect();
      const dist = rect.bottom - topBarBottom;
      const opacity = dist <= 0 ? 0 : Math.max(0, Math.min(1, dist / 36));
      hub.style.opacity = opacity.toFixed(3);
      hub.style.pointerEvents = opacity < 0.15 ? "none" : "";
    });
  }

  function renderTimeline() {
    track.querySelectorAll(".year-cluster").forEach(el => el.remove());
    clusterElementsByYear.clear();

    const filtered = EVENTS.filter(ev => {
      if (activeFilter === "playable") return Boolean(ev.playable);
      if (activeFilter === "key") return Boolean(ev.milestone);
      if (activeFilter === "arcade") return ev.platform === "Arcade";
      if (activeFilter === "flash") return ev.platform === "Flash";
      if (activeFilter.startsWith("year:")) return ev.year === activeFilter.replace("year:", "");
      return true;
    });

    const grouped = new Map();
    filtered.forEach(ev => {
      if (!grouped.has(ev.year)) grouped.set(ev.year, []);
      grouped.get(ev.year).push(ev);
    });

    const years = Array.from(grouped.keys());
    const mobile = isMobileLayout();
    const baseCardW = 152;
    const cardW = mobile ? 152 : 182;
    const cardScale = mobile ? 1 : cardW / baseCardW;
    const minStep = mobile ? 88 : 112;
    const pxPerDay = mobile ? 0.14 : 0.17;
    const maxStep = mobile ? 136 : 168;
    let globalIdx = 0;

    years.forEach((year) => {
      const items = grouped.get(year).slice().sort((a, b) => {
        const aDateless = isDatelessPlatform(a.platform);
        const bDateless = isDatelessPlatform(b.platform);
        if (aDateless && !bDateless) return -1;
        if (!aDateless && bDateless) return 1;
        return parseEventTime(a) - parseEventTime(b);
      });
      const isEmptyYear = items.length === 1 && items[0].empty;

      const cluster = document.createElement("div");
      cluster.className = `year-cluster${isEmptyYear ? " is-empty" : ""}`;
      cluster.dataset.year = year;

      const hub = document.createElement("div");
      hub.className = "year-hub";
      hub.innerHTML = `<strong>${year}</strong><span>${isEmptyYear ? "0 titles" : `${items.length} ${items.length === 1 ? "title" : "titles"}`}</span>`;
      cluster.appendChild(hub);

      const flow = document.createElement("div");
      flow.className = "cluster-flow";

      let cursorX = 0, prevTime = null;
      items.forEach((ev, i) => {
        const curTime = parseEventTime(ev);
        if (i > 0 && prevTime !== null) {
          const daysDiff = Math.max(0, (curTime - prevTime) / (1000 * 60 * 60 * 24));
          cursorX += Math.min(maxStep, Math.max(minStep, minStep + daysDiff * pxPerDay));
        }
        prevTime = curTime;

        const isTop = (globalIdx % 2 === 0);
        const baseOffset = 36 + (i % 3) * 16;
        const offset = mobile ? baseOffset : Math.round(baseOffset * cardScale);

        const holder = document.createElement("div");
        if (!mobile) {
          holder.style.position = "absolute";
          holder.style.left = `${cursorX}px`;
          holder.style.top = "0";
          holder.style.width = `${cardW}px`;
          holder.style.height = "100%";

          const stem = document.createElement("div");
          stem.className = "stem-line";
          if (isTop) { stem.style.bottom = "50%"; stem.style.height = `${offset}px`; }
          else { stem.style.top = "50%"; stem.style.height = `${offset}px`; }
          holder.appendChild(stem);
        }

        holder.appendChild(buildCard(ev, offset, isTop, cardW, 3 + (i % 5), cardScale));
        flow.appendChild(holder);
        globalIdx++;
      });

      if (!mobile) {
        flow.style.width = `${cursorX + cardW}px`;
        flow.style.height = `${Math.round(460 * cardScale)}px`;
      }
      cluster.appendChild(flow);
      track.appendChild(cluster);
      clusterElementsByYear.set(year, cluster);
    });

    track.appendChild(axisTail);
    track.appendChild(axisTailV);
    updateMobileFades();
    updateAxisGeometry();

    if (mobile) {
      section.style.height = "auto";
      track.style.minHeight = "";
      track.style.transform = "none";
    } else {
      track.style.minHeight = `${Math.round(520 * cardScale)}px`;
      const vhPerCluster = 110;
      const offsetYears = years.length > 15 ? 3 : 0;
      section.style.height = `${Math.max((years.length + offsetYears) * vhPerCluster, 260)}vh`;
    }
    updateHorizontalScroll();
  }

  function updateHorizontalScroll() {
    if (isMobileLayout()) {
      const rect = section.getBoundingClientRect();
      const scrollableDistance = Math.max(section.offsetHeight - window.innerHeight, 1);
      const progress = Math.min(Math.max(-rect.top / scrollableDistance, 0), 1);
      track.style.transform = "none";
      if (progressBar) progressBar.style.width = `${(progress * 100).toFixed(2)}%`;
      updateMobileFades();
      return;
    }
    const rect = section.getBoundingClientRect();
    const scrollableDistance = Math.max(section.offsetHeight - window.innerHeight, 1);
    const progress = Math.min(Math.max(-rect.top / scrollableDistance, 0), 1);
    const maxTranslate = Math.max(track.scrollWidth - window.innerWidth, 0);
    track.style.transform = `translate3d(-${progress * maxTranslate}px, 0, 0)`;
    if (progressBar) progressBar.style.width = `${(progress * 100).toFixed(2)}%`;
  }

  try {
    const response = await fetch("data/timeline.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    EVENTS = await response.json();
  } catch (err) {
    console.error("Failed to load data/timeline.json:", err);
    track.innerHTML = `<p style="color:#94a3b8;padding:2rem;">Unable to load timeline.json. Make sure Live Server is running.</p>`;
    return;
  }

  let prevMobile = isMobileLayout();
  let resizeRaf = null;
  buildYearGrid();
  syncFilterUI();
  renderTimeline();

  window.addEventListener("scroll", updateHorizontalScroll, { passive: true });
  window.addEventListener("resize", () => {
    const nowMobile = isMobileLayout();
    if (nowMobile !== prevMobile) {
      prevMobile = nowMobile;
      renderTimeline();
    }
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      updateMobileFades();
      updateAxisGeometry();
      updateHorizontalScroll();
    });
  });
});