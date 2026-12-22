(() => {
  const state = {
    specimens: [],
    filter: "All",
    activeIndex: 0,
    mode: "hotspots",
    frame: "desktop",
    activeHotspot: 0,
    bookmarks: JSON.parse(localStorage.getItem("atelier_bookmarks") || "[]")
  };

  const $ = (s) => document.querySelector(s);
  const el = {
    rail: $("#rail"),
    filterRow: $("#filterRow"),
    list: $("#specimenList"),
    activeCode: $("#activeCode"),
    activeCategory: $("#activeCategory"),
    sheetTitle: $("#sheetTitle"),
    sheetStatus: $("#sheetStatus"),
    sheetYear: $("#sheetYear"),
    sheetSummary: $("#sheetSummary"),
    sheetMetrics: $("#sheetMetrics"),
    stageContent: $("#stageContent"),
    viewportFrame: $("#viewportFrame"),
    starBtn: $("#starBtn"),
    bookmarkCount: $("#bookmarkCount"),
    themeLabel: $("#themeLabel"),
    grainLabel: $("#grainLabel"),
    toast: $("#toast"),
    backdrop: $("#drawerBackdrop"),
    inspectorDrawer: $("#inspectorDrawer"),
    inspectorBody: $("#inspectorBody"),
    inspTitle: $("#inspTitle"),
    trayDrawer: $("#trayDrawer"),
    trayBody: $("#trayBody"),
    cmdBackdrop: $("#cmdBackdrop"),
    cmdInput: $("#cmdInput"),
    cmdResults: $("#cmdResults")
  };

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("show");
    clearTimeout(showToast.t);
    showToast.t = setTimeout(() => el.toast.classList.remove("show"), 2000);
  }

  function filtered() {
    return state.filter === "All"
      ? state.specimens
      : state.specimens.filter((s) => s.category === state.filter);
  }

  function current() {
    return state.specimens[state.activeIndex] || state.specimens[0];
  }

  function syncUrl() {
    const s = current();
    if (!s) return;
    const params = new URLSearchParams({ view: state.mode, frame: state.frame });
    history.replaceState(null, "", `?${params.toString()}#${s.slug}`);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("atelier_theme", theme);
    el.themeLabel.textContent = theme === "dark" ? "Nocturne" : "Vellum";
  }

  function applyGrain(on) {
    document.documentElement.setAttribute("data-grain", on ? "on" : "off");
    localStorage.setItem("atelier_grain", on ? "on" : "off");
    el.grainLabel.textContent = on ? "On" : "Off";
  }

  function renderFilters() {
    const cats = ["All", ...new Set(state.specimens.map((s) => s.category))];
    el.filterRow.innerHTML = cats
      .map(
        (c) =>
          `<button class="filter-chip ${state.filter === c ? "active" : ""}" data-cat="${c}" role="tab">${c}</button>`
      )
      .join("");
    el.filterRow.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filter = btn.dataset.cat;
        renderFilters();
        renderList();
      });
    });
  }

  function renderList() {
    const items = filtered();
    el.list.innerHTML = items
      .map((s) => {
        const realIdx = state.specimens.indexOf(s);
        const starred = state.bookmarks.includes(s.slug) ? "★ " : "";
        return `
          <button class="spec-item ${realIdx === state.activeIndex ? "active" : ""}" data-idx="${realIdx}">
            <div class="spec-item-top">
              <span class="mono muted">${s.id}</span>
              <span class="spec-item-cat">${starred}${s.category}</span>
            </div>
            <div class="spec-item-title">${s.title}</div>
          </button>`;
      })
      .join("");

    el.list.querySelectorAll(".spec-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeIndex = Number(btn.dataset.idx);
        state.activeHotspot = 0;
        el.rail.classList.remove("open");
        renderAll();
      });
    });
  }

  function renderStage() {
    const s = current();
    if (!s) return;

    if (state.mode === "hotspots") {
      const hs = s.hotspots[state.activeHotspot] || s.hotspots[0];
      const pins = s.hotspots
        .map(
          (p, i) =>
            `<button class="hotspot-pin ${i === state.activeHotspot ? "active" : ""}" style="left:${p.x}%;top:${p.y}%" data-hs="${i}" title="${p.label}">${i + 1}</button>`
        )
        .join("");
      el.stageContent.innerHTML = `
        <div class="hotspot-canvas">
          <div class="hotspot-mock">
            <div class="mono muted" style="margin-bottom:8px;">${s.id} · INTERACTIVE PLATE</div>
            <div style="font-family:var(--font-display);font-size:1.85rem;margin-bottom:8px;">${s.title}</div>
            <p class="muted" style="margin:0;font-size:0.9rem;line-height:1.55;">Click any numbered pin to inspect design rationale, system constraints, and interaction choices.</p>
          </div>
          ${pins}
        </div>
        <div class="hotspot-note">
          <div><strong>${hs ? hs.label : "Overview"}:</strong> <span class="muted">${hs ? hs.note : s.summary}</span></div>
          <span class="mono muted">${state.activeHotspot + 1}/${s.hotspots.length}</span>
        </div>`;
      el.stageContent.querySelectorAll(".hotspot-pin").forEach((pin) => {
        pin.addEventListener("click", () => {
          state.activeHotspot = Number(pin.dataset.hs);
          renderStage();
        });
      });
    } else if (state.mode === "loupe") {
      el.stageContent.innerHTML = `
        <div class="loupe-wrap" id="loupeWrap" style="--split:50%">
          <span class="loupe-label left">BEFORE</span>
          <span class="loupe-label right">AFTER</span>
          <div class="loupe-layer loupe-before">
            <div class="loupe-card">
              <div class="mono muted">INITIAL STATE</div>
              <h3 style="margin:8px 0;">${s.before.title}</h3>
              <p class="muted" style="margin:0;font-size:0.9rem;">${s.before.desc}</p>
            </div>
          </div>
          <div class="loupe-layer loupe-after">
            <div class="loupe-card">
              <div class="mono" style="color:var(--accent);">REFINED FOLIO BUILD</div>
              <h3 style="margin:8px 0;">${s.after.title}</h3>
              <p class="muted" style="margin:0;font-size:0.9rem;">${s.after.desc}</p>
            </div>
          </div>
          <div class="loupe-divider"></div>
          <input class="loupe-range" type="range" min="5" max="95" value="50" aria-label="Before and after comparison slider" />
        </div>`;
      const wrap = $("#loupeWrap");
      wrap.querySelector(".loupe-range").addEventListener("input", (e) => {
        wrap.style.setProperty("--split", `${e.target.value}%`);
      });
    } else if (state.mode === "embed") {
      if (s.embedUrl) {
        el.stageContent.innerHTML = `
          <div class="embed-box" style="padding:0;">
            <iframe src="${s.embedUrl}" title="${s.title} live prototype" loading="lazy" sandbox="allow-scripts allow-same-origin"></iframe>
          </div>`;
      } else {
        el.stageContent.innerHTML = `
          <div class="embed-box">
            <div>
              <div class="mono muted" style="margin-bottom:8px;">LIVE STAGE READY</div>
              <h3 style="font-family:var(--font-display);font-size:1.8rem;font-weight:400;margin:0 0 8px;">Drop your prototype in <code>./specimens/${s.slug}/index.html</code></h3>
              <p class="muted" style="max-width:46ch;margin:0 auto 16px;font-size:0.9rem;">Set <code>"embedUrl"</code> in <code>assets/data/specimens.json</code> to mount the live interactive build right inside this responsive frame.</p>
              <a class="pill-btn accent" href="${s.repoUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">Open Repository ↗</a>
            </div>
          </div>`;
      }
    } else {
      el.stageContent.innerHTML = `
        <div class="notes-grid">
          <div class="note-card"><h3>Key Decision</h3><p>${s.decisions}</p></div>
          <div class="note-card"><h3>Role & Ownership</h3><p>${s.role}</p></div>
          <div class="note-card"><h3>Stack</h3><p>${s.stack.join(" · ")}</p></div>
          <div class="note-card"><h3>Status</h3><p>${s.status} (${s.year})</p></div>
        </div>`;
    }
  }

  function renderAll() {
    const s = current();
    if (!s) return;

    el.activeCode.textContent = s.id;
    el.activeCategory.textContent = s.category;
    el.sheetStatus.textContent = s.status;
    el.sheetYear.textContent = s.year;
    el.sheetTitle.textContent = s.title;
    el.sheetSummary.textContent = s.summary;
    el.sheetMetrics.innerHTML = s.metrics
      .map((m) => `<div class="metric-pill"><span class="k">${m.label}</span><span class="v">${m.value}</span></div>`)
      .join("");

    document.querySelectorAll("#modeTabs button").forEach((b) =>
      b.classList.toggle("active", b.dataset.mode === state.mode)
    );
    document.querySelectorAll("#frameSwitch button").forEach((b) =>
      b.classList.toggle("active", b.dataset.frame === state.frame)
    );
    el.viewportFrame.className = `viewport-frame frame-${state.frame}`;

    const isSaved = state.bookmarks.includes(s.slug);
    el.starBtn.textContent = isSaved ? "★" : "☆";
    el.bookmarkCount.textContent = state.bookmarks.length;

    renderList();
    renderStage();
    syncUrl();
  }

  function openDrawer(drawer) {
    el.backdrop.hidden = false;
    drawer.hidden = false;
  }
  function closeDrawers() {
    el.backdrop.hidden = true;
    el.inspectorDrawer.hidden = true;
    el.trayDrawer.hidden = true;
  }

  function renderInspector() {
    const s = current();
    el.inspTitle.textContent = s.title;
    el.inspectorBody.innerHTML = `
      <div class="detail-block"><h4>Catalog Reference</h4><p class="mono">${s.id} · #${s.slug}</p></div>
      <div class="detail-block"><h4>Role</h4><p>${s.role}</p></div>
      <div class="detail-block"><h4>Key Decision & Trade-off</h4><p>${s.decisions}</p></div>
      <div class="detail-block"><h4>Stack</h4><div class="tag-list">${s.stack.map((t) => `<span class="tag">${t}</span>`).join("")}</div></div>
      <div class="detail-block"><h4>External Link</h4><a class="pill-btn" href="${s.repoUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;margin-top:6px;">View Source / Demo ↗</a></div>
    `;
    openDrawer(el.inspectorDrawer);
  }

  function renderTray() {
    const saved = state.specimens.filter((s) => state.bookmarks.includes(s.slug));
    el.trayBody.innerHTML = saved.length
      ? saved
          .map(
            (s) => `
            <div class="note-card" style="display:flex;justify-content:space-between;align-items:center;">
              <div><div class="mono muted">${s.id}</div><strong>${s.title}</strong></div>
              <button class="icon-btn" data-rm="${s.slug}" title="Remove">✕</button>
            </div>`
          )
          .join("")
      : `<p class="muted">No saved specimens yet. Click ☆ on any folio sheet to build a review shortlist.</p>`;

    el.trayBody.querySelectorAll("[data-rm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.bookmarks = state.bookmarks.filter((x) => x !== btn.dataset.rm);
        localStorage.setItem("atelier_bookmarks", JSON.stringify(state.bookmarks));
        renderTray();
        renderAll();
      });
    });
    openDrawer(el.trayDrawer);
  }

  function renderCmd(q = "") {
    const term = q.trim().toLowerCase();
    const specHits = state.specimens
      .filter((s) => !term || `${s.title} ${s.category} ${s.stack.join(" ")}`.toLowerCase().includes(term))
      .map((s) => ({ label: `${s.id} — ${s.title}`, meta: s.category, run: () => { state.activeIndex = state.specimens.indexOf(s); renderAll(); } }));
    const actions = [
      { label: "Toggle Light / Dark Theme", meta: "Appearance", run: () => applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark") },
      { label: "Toggle Archival Paper Grain", meta: "Appearance", run: () => applyGrain(document.documentElement.dataset.grain !== "on") },
      { label: "Open Inspector Drawer", meta: "Action", run: renderInspector }
    ].filter((a) => !term || a.label.toLowerCase().includes(term));

    const all = [...specHits, ...actions];
    el.cmdResults.innerHTML = all
      .map((item, i) => `<button class="cmd-item" data-cmd="${i}"><span>${item.label}</span><span class="mono muted">${item.meta}</span></button>`)
      .join("");
    el.cmdResults.querySelectorAll(".cmd-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        all[Number(btn.dataset.cmd)].run();
        el.cmdBackdrop.hidden = true;
      });
    });
  }

  // Event bindings
  document.querySelectorAll("#modeTabs button").forEach((b) =>
    b.addEventListener("click", () => { state.mode = b.dataset.mode; renderAll(); })
  );
  document.querySelectorAll("#frameSwitch button").forEach((b) =>
    b.addEventListener("click", () => { state.frame = b.dataset.frame; renderAll(); })
  );
  $("#prevBtn").addEventListener("click", () => {
    state.activeIndex = (state.activeIndex - 1 + state.specimens.length) % state.specimens.length;
    state.activeHotspot = 0;
    renderAll();
  });
  $("#nextBtn").addEventListener("click", () => {
    state.activeIndex = (state.activeIndex + 1) % state.specimens.length;
    state.activeHotspot = 0;
    renderAll();
  });
  $("#copyLinkBtn").addEventListener("click", () => {
    navigator.clipboard.writeText(location.href);
    showToast("Deep-link copied");
  });
  el.starBtn.addEventListener("click", () => {
    const slug = current().slug;
    state.bookmarks = state.bookmarks.includes(slug)
      ? state.bookmarks.filter((x) => x !== slug)
      : [...state.bookmarks, slug];
    localStorage.setItem("atelier_bookmarks", JSON.stringify(state.bookmarks));
    renderAll();
    showToast(state.bookmarks.includes(slug) ? "Saved to shortlist" : "Removed from shortlist");
  });
  $("#themeToggle").addEventListener("click", () =>
    applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark")
  );
  $("#grainToggle").addEventListener("click", () =>
    applyGrain(document.documentElement.dataset.grain !== "on")
  );
  $("#openInspectorBtn").addEventListener("click", renderInspector);
  $("#closeInspectorBtn").addEventListener("click", closeDrawers);
  $("#openTrayBtn").addEventListener("click", renderTray);
  $("#closeTrayBtn").addEventListener("click", closeDrawers);
  el.backdrop.addEventListener("click", closeDrawers);
  $("#exportMdBtn").addEventListener("click", () => {
    const saved = state.specimens.filter((s) => state.bookmarks.includes(s.slug));
    const md = saved.map((s) => `- **${s.id} ${s.title}** (${s.category}) — ${s.summary}`).join("\n");
    navigator.clipboard.writeText(md || "No specimens saved.");
    showToast("Markdown shortlist copied");
  });
  $("#openRailBtn").addEventListener("click", () => el.rail.classList.add("open"));
  $("#closeRailBtn").addEventListener("click", () => el.rail.classList.remove("open"));
  $("#openCmdBtn").addEventListener("click", () => { el.cmdBackdrop.hidden = false; renderCmd(""); el.cmdInput.focus(); });
  el.cmdInput.addEventListener("input", (e) => renderCmd(e.target.value));
  el.cmdBackdrop.addEventListener("click", (e) => { if (e.target === el.cmdBackdrop) el.cmdBackdrop.hidden = true; });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      el.cmdBackdrop.hidden = !el.cmdBackdrop.hidden;
      if (!el.cmdBackdrop.hidden) { renderCmd(""); el.cmdInput.focus(); }
    } else if (e.key === "Escape") {
      el.cmdBackdrop.hidden = true;
      closeDrawers();
    }
  });

  // Boot
  applyTheme(localStorage.getItem("atelier_theme") || "light");
  applyGrain(localStorage.getItem("atelier_grain") === "on");

  fetch("./assets/data/specimens.json")
    .then((r) => r.json())
    .then((data) => {
      state.specimens = data;
      const hash = location.hash.replace("#", "");
      const params = new URLSearchParams(location.search);
      if (params.get("view")) state.mode = params.get("view");
      if (params.get("frame")) state.frame = params.get("frame");
      const found = state.specimens.findIndex((s) => s.slug === hash);
      if (found >= 0) state.activeIndex = found;
      renderFilters();
      renderAll();
    });
})();
