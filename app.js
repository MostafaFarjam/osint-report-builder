(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const PROFILES = window.PROFILES, ICONS = window.ICONS;
  let current = null;
  const riskName = (pid) => (pid === "person" ? "riskLevel" : pid + "_riskLevel");
  const form = $("#form");
  let photoData = null;

  /* ---------- toast & theme ---------- */
  const toastEl = $("#toast"); let tt;
  const toast = (m) => { toastEl.textContent = m; toastEl.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove("show"), 2600); };
  const root = document.documentElement;
  try { const t = localStorage.getItem("osint-theme"); if (t) root.dataset.theme = t; } catch {}
  $("#btn-theme").addEventListener("click", () => {
    const next = getComputedStyle(root).colorScheme === "dark" ? "light" : "dark";
    root.dataset.theme = next; try { localStorage.setItem("osint-theme", next); } catch {}
  });

  /* ---------- render form ---------- */
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const input = (f) => {
    const [k, , t = "t", ph = ""] = f;
    if (t === "a") return `<textarea name="${k}" rows="1" placeholder="${esc(ph)}"></textarea>`;
    return `<input name="${k}" type="${t === "d" ? "date" : "text"}" placeholder="${esc(ph)}">`;
  };
  const row = (f) => `<div class="frow"><span>${esc(f[1])}:</span>${input(f)}</div>`;

  function cardHtml(s, pid) {
    const head = `<summary><span class="num">${s.n}</span><h2>${esc(s.title)}</h2></summary>`;
    let body;
    if (s.photo) {
      body = `<div class="basic"><div>
        <label class="drop" id="drop" tabindex="0"><input type="file" id="photo" accept="image/png,image/jpeg,image/webp" hidden>
          <img id="photo-preview" alt="Subject photo preview" hidden>
          <span id="photo-hint"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS.person}"/></svg>Upload Photo<br>JPG, PNG or WebP</span></label>
        <div class="photo-actions"><button type="button" class="btn ghost small" id="photo-remove" hidden>Remove photo</button></div>
        </div><div>${s.fields.map(row).join("")}</div></div>`;
    } else if (s.layout === "grid2") {
      body = `<div class="grid2">${s.fields.map((f) => `<label>${esc(f[1])}${input(f)}</label>`).join("")}</div>`;
    } else if (s.layout === "graph") {
      body = `<p class="hint">Enter names separated by commas. They are listed in the PDF.</p>${s.fields.map(row).join("")}`;
    } else if (s.layout === "risk") {
      body = `<div class="frow"><span>Risk Level:</span><div class="risk">${["Low", "Medium", "High"].map((v) => `<label><input type="radio" name="${riskName(pid)}" value="${v}">${v}</label>`).join("")}</div></div>${s.fields.map(row).join("")}`;
    } else body = s.fields.map(row).join("");
    const hint = s.hint ? `<p class="hint">${esc(s.hint)}</p>` : "";
    return `<details class="card" id="s-${pid}-${s.n}"${s.n === 1 ? " open" : ""}>${head}<div class="body">${hint}${body}</div></details>`;
  }
  $("#profiles").innerHTML = Object.values(PROFILES).map((p) =>
    `<div class="cards" data-profile="${p.id}"${p.id === current ? "" : " hidden"}>${p.sections.map((s) => cardHtml(s, p.id)).join("")}</div>`).join("");
  $("#types").innerHTML = Object.values(PROFILES).map((p) =>
    `<button type="button" class="type" data-id="${p.id}"><strong>${esc(p.label)}</strong><span>${esc(p.desc)}</span></button>`).join("");
  function showType(id) {
    current = id;
    const on = !!id;
    form.hidden = !on; $("#picker").hidden = on;
    document.querySelectorAll("[data-profile]").forEach((el) => (el.hidden = el.dataset.profile !== id));
    document.querySelectorAll("[data-needs]").forEach((el) => (el.hidden = !on));
    $("#report-title").textContent = on ? PROFILES[id].reportTitle : "INFORMATION REPORT";
    window.scrollTo(0, 0);
  }
  $("#types").addEventListener("click", (e) => { const b = e.target.closest(".type"); if (b) showType(b.dataset.id); });
  $("#btn-type").addEventListener("click", () => showType(null));
  $("#btn-expand").addEventListener("click", () => {
    const ds = [...document.querySelectorAll(`[data-profile="${current}"] details`)];
    const open = ds.some((d) => !d.open);
    ds.forEach((d) => (d.open = open));
    $("#btn-expand").textContent = open ? "Collapse all" : "Expand all";
  });
  document.querySelectorAll("textarea").forEach((t) => t.addEventListener("input", () => { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; }));

  /* ---------- photo ---------- */
  const drop = $("#drop"), fileInput = $("#photo"), preview = $("#photo-preview"), hint = $("#photo-hint"), removeBtn = $("#photo-remove");
  function setPhoto(file) {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return toast("Use a JPG, PNG or WebP image.");
    if (file.size > 15 * 1024 * 1024) return toast("Image is larger than 15 MB.");
    const rd = new FileReader();
    rd.onload = () => {
      const img = new Image();
      img.onload = () => {
        const sc = Math.min(1, 1200 / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        photoData = { url: c.toDataURL("image/jpeg", 0.88), w: c.width, h: c.height };
        preview.src = photoData.url; preview.hidden = false; hint.hidden = true; removeBtn.hidden = false;
      };
      img.onerror = () => toast("Could not read that image.");
      img.src = rd.result;
    };
    rd.readAsDataURL(file);
  }
  fileInput.addEventListener("change", () => setPhoto(fileInput.files[0]));
  drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.click(); } });
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", (e) => setPhoto(e.dataTransfer.files[0]));
  removeBtn.addEventListener("click", () => { photoData = null; fileInput.value = ""; preview.hidden = true; preview.removeAttribute("src"); hint.hidden = false; removeBtn.hidden = true; });

  const setDate = () => { form.elements.reportDate.value = new Date().toISOString().slice(0, 10); };
  setDate();
  $("#btn-reset").addEventListener("click", () => {
    if (!confirm("Clear every field and the photo?")) return;
    form.reset(); removeBtn.click(); setDate(); document.querySelectorAll("textarea").forEach((t) => (t.style.height = "")); toast("Form cleared.");
  });

  /* ---------- data ---------- */
  const val = (k) => ((form.elements[k] && form.elements[k].value) || "").trim();

  /* ---------- PDF ---------- */
  const THEMES = {
    teal:   { ink: [11, 58, 62],  muted: [88, 112, 116],  bg: [197, 208, 210], panel: [11, 58, 62],   panel2: [26, 88, 92],   onPanel: [236, 242, 243], card: [236, 240, 241], tab: [226, 232, 233], ph: [208, 217, 219], ph2: [178, 192, 195] },
    violet: { ink: [52, 42, 104], muted: [100, 90, 152],  bg: [112, 104, 174], panel: [150, 140, 210], panel2: [176, 168, 228], onPanel: [255, 255, 255], card: [224, 220, 249], tab: [240, 237, 253], ph: [203, 198, 240], ph2: [172, 164, 224] },
    amber:  { ink: [70, 48, 8],   muted: [130, 100, 38],  bg: [98, 100, 82],  panel: [196, 146, 24],  panel2: [222, 178, 62],  onPanel: [255, 250, 236], card: [250, 237, 194], tab: [255, 247, 218], ph: [240, 223, 164], ph2: [222, 197, 122] }
  };
  Object.values(THEMES).forEach((t) => { t.navy = t.ink; t.text = t.ink; t.pri = t.panel; t.line = t.panel; });
  let COL = THEMES.teal;
  const PM = 10, GAP = 5, PAD = 6, HEAD = 12, PADB = 9, W = 210, H = 297, TOP = PM, BOTTOM = H - 17;
  const CW = (W - PM * 2 - GAP) / 2, INNER = CW - PAD * 2;

  function buildPdf() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    COL = THEMES[$("#pdf-theme").value] || THEMES.teal;
    const SECTIONS = PROFILES[current].sections;
    const hideEmpty = $("#hide-empty").checked;
    const fill = (c) => doc.setFillColor(...c), draw = (c) => doc.setDrawColor(...c), ink = (c) => doc.setTextColor(...c);
    const font = (style, size) => { doc.setFont("helvetica", style); doc.setFontSize(size); };
    const paintBg = () => { fill(COL.bg); doc.rect(0, 0, W, H, "F"); };
    const LH = 3.9; doc.setLineHeightFactor(1.3);

    /* --- blocks: { h, draw(cardX, y) } --- */
    function rowBlocks(label, value, width, off, opts = {}) {
      const minH = opts.minH || 0, lf = opts.labelFrac || 0.4;
      if (!value && hideEmpty) return [];
      const lw = width * lf, vw = width - lw - 2;
      font("normal", 8.5);
      const lblLines = doc.splitTextToSize(label + ":", lw - 1);
      const vLines = value ? doc.splitTextToSize(value, vw) : [];
      const chunks = [];
      for (let i = 0; i < Math.max(1, vLines.length); i += 28) chunks.push(vLines.slice(i, i + 28));
      return chunks.map((lines, ci) => {
        const h = Math.max(minH, (ci === 0 ? lblLines.length : 0) * LH, (lines.length || 1) * LH) + 2.8;
        return { h, draw(cx, y) {
          font("normal", 8.5);
          if (ci === 0) { ink(COL.navy); doc.text(lblLines, cx + off, y + 3); }
          if (lines.length) { ink(COL.text); doc.text(lines, cx + off + lw, y + 3); }
          else { fill(COL.ph); doc.roundedRect(cx + off + lw, y, vw, Math.max(4.6, minH), 1.6, 1.6, "F"); }
        } };
      });
    }

    function gridBlocks(s) {
      const cw = (INNER - 4) / 2, out = [];
      for (let i = 0; i < s.fields.length; i += 2) {
        const cells = s.fields.slice(i, i + 2).map((f) => ({ f, v: val(f[0]) }));
        if (hideEmpty && cells.every((c) => !c.v)) continue;
        font("normal", 8.5);
        cells.forEach((c) => (c.lines = c.v ? doc.splitTextToSize(c.v, cw) : []));
        const h = 4.6 + Math.max(1, ...cells.map((c) => c.lines.length)) * LH + 2.2;
        out.push({ h, draw(cx, y) {
          cells.forEach((c, k) => {
            const x = cx + PAD + k * (cw + 4);
            font("normal", 7.5); ink(COL.muted); doc.text(c.f[1] + ":", x, y + 3);
            font("normal", 8.5);
            if (c.lines.length) { ink(COL.text); doc.text(c.lines, x, y + 7.4); }
            else { fill(COL.ph); doc.roundedRect(x, y + 4.6, cw, 4.6, 1.6, 1.6, "F"); }
          });
        } });
      }
      return out;
    }

    function photoBlocks(s) {
      const pw = 30, ph = 40, off = PAD + pw + 4, rw = INNER - pw - 4;
      const rows = s.fields.flatMap((f) => rowBlocks(f[1], val(f[0]), rw, off, { labelFrac: 0.42 }));
      const rowsH = rows.reduce((a, b) => a + b.h, 0);
      return [{ h: Math.max(ph + 2, rowsH), draw(cx, y) {
        const px = cx + PAD;
        fill(COL.ph); doc.roundedRect(px, y, pw, ph, 3, 3, "F");
        if (photoData) {
          const r = Math.max(pw / photoData.w, ph / photoData.h), iw = photoData.w * r, ih = photoData.h * r;
          // cover-crop: draw oversized image, clipped by a rounded rect
          doc.saveGraphicsState();
          doc.roundedRect(px, y, pw, ph, 3, 3, null); doc.clip(); doc.discardPath && doc.discardPath();
          doc.addImage(photoData.url, "JPEG", px + (pw - iw) / 2, y + (ph - ih) / 2, iw, ih);
          doc.restoreGraphicsState();
        } else {
          fill(COL.ph2); doc.circle(px + pw / 2, y + 17, 6.5, "F"); doc.roundedRect(px + pw / 2 - 12, y + 26, 24, 18, 8, 8, "F");
        }
        draw(COL.panel); doc.setLineWidth(0.8); doc.roundedRect(px, y, pw, ph, 3, 3, "S");
        let yy = y; rows.forEach((r) => { r.draw(cx, yy); yy += r.h; });
      } }];
    }

    function riskBlocks(s) {
      const lvl = val(riskName(current));
      const fields = s.fields.flatMap((f) => rowBlocks(f[1], val(f[0]), INNER, PAD, { labelFrac: 0.4 }));
      if (hideEmpty && !lvl && !fields.length) return [];
      const lw = INNER * 0.4, pw = (INNER - lw - 4) / 3;
      const r = { h: 9, draw(cx, y) {
        font("normal", 8.5); ink(COL.navy); doc.text("Risk Level:", cx + PAD, y + 4.2);
        ["Low", "Medium", "High"].forEach((v, i) => {
          const x = cx + PAD + lw + i * (pw + 2), on = lvl === v;
          fill(on ? COL.pri : COL.ph); doc.roundedRect(x, y, pw, 6, 3, 3, "F");
          font(on ? "bold" : "normal", 8); ink(on ? [255, 255, 255] : COL.text); doc.text(v, x + pw / 2, y + 4.1, { align: "center" });
        });
      } };
      return [r, ...fields];
    }

    function blocksFor(s) {
      if (s.photo) return photoBlocks(s);
      if (s.layout === "grid2") return gridBlocks(s);
      if (s.layout === "risk") return riskBlocks(s);
      return s.fields.flatMap((f) => rowBlocks(f[1], val(f[0]), INNER, PAD, { minH: f[2] === "a" ? 5.6 : 0 }));
    }

    /* --- page header: nav bar + hero panel --- */
    const shadow = (x, y, w, h, r) => {
      [0.07, 0.05, 0.03].forEach((o, i) => { doc.setGState(new doc.GState({ opacity: o })); fill([0, 0, 0]); doc.roundedRect(x + 0.5 * (i + 1), y + 0.8 * (i + 1), w, h, r, r, "F"); });
      doc.setGState(new doc.GState({ opacity: 1 }));
    };
    const arrow = (x, y, w, h, col) => { // right arrow centred in a box
      draw(col); doc.setLineWidth(0.35); const cy = y + h / 2, x1 = x + w * 0.3, x2 = x + w * 0.7;
      doc.line(x1, cy, x2, cy); doc.line(x2 - 1.1, cy - 1.1, x2, cy); doc.line(x2 - 1.1, cy + 1.1, x2, cy);
    };
    paintBg();
    const P = PROFILES[current];
    shadow(PM, PM, W - PM * 2, 9, 4.5); fill(COL.panel); doc.roundedRect(PM, PM, W - PM * 2, 9, 4.5, 4.5, "F");
    font("bold", 8); ink(COL.onPanel); doc.text(P.label.toUpperCase(), PM + 7, PM + 5.7);
    const meta = [["Case", val("caseId")], ["Analyst", val("analyst")], ["Date", val("reportDate")]].filter((m) => m[1]).map((m) => `${m[0]}: ${m[1]}`).join("     ");
    font("normal", 7.5); if (meta) doc.text(meta, W - PM - 7, PM + 5.7, { align: "right" });
    let y = PM + 9 + 4;
    const HERO = 40;
    shadow(PM, y, W - PM * 2, HERO, 7); fill(COL.panel); doc.roundedRect(PM, y, W - PM * 2, HERO, 7, 7, "F");
    draw(COL.onPanel); doc.setLineWidth(0.3); font("normal", 7); ink(COL.onPanel);
    doc.roundedRect(PM + 8, y + 5, 54, 6, 3, 3, "S"); doc.text("OPEN SOURCE INTELLIGENCE", PM + 8 + 27, y + 9, { align: "center" });
    font("bold", 44); doc.text("OSINT", PM + 8, y + 31);
    // tilted label over the lower part of the title
    const lab = P.reportTitle, lw = (font("bold", 6.8), doc.getTextWidth(lab)) + 9, lh = 6, ang = 3 * Math.PI / 180;
    const lcx = PM + 8 + 40, lcy = y + 31, rot = (dx, dy) => [lcx + dx * Math.cos(ang) + dy * Math.sin(ang), lcy - dx * Math.sin(ang) + dy * Math.cos(ang)];
    const [p1, p2, p3, p4] = [rot(-lw / 2, -lh / 2), rot(lw / 2, -lh / 2), rot(lw / 2, lh / 2), rot(-lw / 2, lh / 2)];
    fill(COL.panel2); doc.triangle(...p1, ...p2, ...p3, "F"); doc.triangle(...p1, ...p3, ...p4, "F");
    font("bold", 6.8); ink(COL.onPanel); doc.text(lab, ...rot(-lw / 2 + 4.5, 1.6), { angle: 3 });
    // light "about" card
    const bx = W - PM - 86, bw = 78;
    shadow(bx, y + 7, bw, 29, 5); fill(COL.card); doc.roundedRect(bx, y + 7, bw, 29, 5, 5, "F");
    font("bold", 9.5); ink(COL.ink); doc.text("About this report", bx + 6, y + 16);
    font("normal", 7); ink(COL.muted);
    doc.text(doc.splitTextToSize("Compiled from publicly available information. Collect, analyze and investigate in line with applicable law.", bw - 24), bx + 6, y + 21);
    fill(COL.panel); doc.roundedRect(bx + bw - 12, y + 27.5, 9, 6, 2.2, 2.2, "F"); arrow(bx + bw - 12, y + 27.5, 9, 6, COL.onPanel);
    fill(COL.panel2); doc.roundedRect(bx + bw - 46, y + 3, 40, 7, 3.5, 3.5, "F");
    font("bold", 7); ink(COL.onPanel); doc.text("Collect  -  Analyze  -  Investigate", bx + bw - 26, y + 7.6, { align: "center" });
    // scroll arch
    const ax = W / 2 - 11, ay = y + HERO - 1;
    fill(COL.panel); doc.roundedRect(ax, ay, 22, 11, 5, 5, "F"); doc.rect(ax, ay, 22, 3, "F");
    fill(COL.onPanel); doc.triangle(W / 2 - 2.2, ay + 4.8, W / 2 + 2.2, ay + 4.8, W / 2, ay + 8, "F");
    y = y + HERO + 11;

    /* --- cards in pairs --- */
    const cards = SECTIONS.map((s, i) => ({ s, col: i % 2, blocks: blocksFor(s), idx: 0 }));
    const newPage = () => { doc.addPage(); paintBg(); y = TOP; };

    for (let i = 0; i < cards.length; i += 2) {
      const pair = [cards[i], cards[i + 1]].filter((c) => c && c.blocks.length);
      while (pair.some((c) => c.idx < c.blocks.length)) {
        const avail = BOTTOM - y;
        const plan = pair.map((c) => {
          if (c.idx >= c.blocks.length) return { n: 0, h: 0 };
          let h = HEAD + 2, n = 0;
          while (c.idx + n < c.blocks.length && h + c.blocks[c.idx + n].h + PADB <= avail) { h += c.blocks[c.idx + n].h; n++; }
          return { n, h: h + PADB };
        });
        const stuck = pair.some((c, k) => c.idx < c.blocks.length && plan[k].n === 0);
        if (stuck) {
          if (y > TOP + 0.5) { newPage(); continue; }
          pair.forEach((c, k) => { if (c.idx < c.blocks.length && plan[k].n === 0) plan[k] = { n: 1, h: HEAD + 2 + c.blocks[c.idx].h + PADB }; });
        }
        const rowH = Math.max(...plan.map((p) => p.h));
        pair.forEach((c, k) => {
          if (!plan[k].n) return;
          const x = PM + c.col * (CW + GAP);
          shadow(x, y, CW, rowH, 6);
          fill(COL.panel); doc.roundedRect(x, y, CW, rowH, 6, 6, "F");
          const ttl = `${c.s.n}. ${c.s.title}${c.idx > 0 ? " (cont.)" : ""}`;
          font("bold", 8.5); const tw = Math.min(CW - 14, doc.getTextWidth(ttl) + 9);
          fill(COL.tab); doc.roundedRect(x + 4, y + 3, tw, 6.8, 3.4, 3.4, "F");
          ink(COL.ink); doc.text(ttl, x + 4 + 4.5, y + 7.5);
          fill(COL.card); doc.roundedRect(x + 3, y + 11.5, CW - 6, rowH - 11.5 - 6.5, 4, 4, "F");
          draw(COL.onPanel); doc.setLineWidth(0.25); doc.roundedRect(x + 4, y + rowH - 5.2, CW - 24, 3, 1.5, 1.5, "S");
          fill(COL.tab); doc.roundedRect(x + CW - 17, y + rowH - 5.8, 11, 4.4, 2, 2, "F"); arrow(x + CW - 17, y + rowH - 5.8, 11, 4.4, COL.ink);
          let yy = y + HEAD + 2;
          for (let b = 0; b < plan[k].n; b++) { const blk = c.blocks[c.idx + b]; blk.draw(x, yy); yy += blk.h; }
          c.idx += plan[k].n;
        });
        y += rowH + GAP;
        if (pair.some((c) => c.idx < c.blocks.length)) newPage();
      }
    }

    /* --- footer: nav pill with home button --- */
    const pages = doc.getNumberOfPages();
    for (let p = 1; p <= pages; p++) {
      doc.setPage(p);
      shadow(PM, H - 14, W - PM * 2, 8, 4); fill(COL.panel); doc.roundedRect(PM, H - 14, W - PM * 2, 8, 4, 4, "F");
      font("normal", 7); ink(COL.onPanel);
      doc.text("Handle in line with applicable law" + (val("caseId") ? `   |   ${val("caseId")}` : ""), PM + 7, H - 8.9);
      doc.text(`Page ${p} of ${pages}`, W - PM - 7, H - 8.9, { align: "right" });
      const hx = W / 2, hy = H - 10;
      shadow(hx - 5, hy - 5, 10, 10, 5); fill(COL.card); doc.circle(hx, hy, 5.2, "F"); draw(COL.ink); doc.setLineWidth(0.4); doc.circle(hx, hy, 5.2, "S");
      fill(COL.ink); doc.triangle(hx - 2.8, hy - 0.3, hx + 2.8, hy - 0.3, hx, hy - 3.1, "F"); doc.rect(hx - 2, hy - 0.4, 4, 3, "F");
      fill(COL.card); doc.rect(hx - 0.6, hy + 0.8, 1.2, 1.8, "F");
    }
    return doc;
  }

  function exportPdf() {
    if (!window.jspdf) return toast("PDF library failed to load.");
    if (!current) return toast("Choose a report type first.");
    const [reqKey, reqLabel] = PROFILES[current].required;
    if (!val(reqKey)) { form.elements[reqKey].focus(); return toast(`Enter "${reqLabel}" first.`); }
    try {
      const doc = buildPdf();
      const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      doc.save(`osint-${current}-report-${slug(val("caseId")) || "case"}-${slug(val(PROFILES[current].required[0])) || "subject"}.pdf`);
      toast("PDF exported.");
    } catch (e) { console.error(e); toast("Export failed. See the console for details."); }
  }
  $("#btn-pdf").addEventListener("click", exportPdf);
  $("#btn-pdf2").addEventListener("click", exportPdf);
})();
