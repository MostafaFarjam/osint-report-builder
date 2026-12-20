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
  // Neubrutalism, black and white
  const COL = { ink: [0, 0, 0], navy: [0, 0, 0], text: [0, 0, 0], muted: [80, 80, 80], bg: [255, 255, 255], card: [255, 255, 255], panel: [0, 0, 0], onPanel: [255, 255, 255], pri: [0, 0, 0], line: [0, 0, 0], ph: [255, 255, 255], ph2: [0, 0, 0] };
  const PM = 10, GAP = 7, PAD = 5, HEAD = 10, PADB = 5, W = 210, H = 297, TOP = PM, BOTTOM = H - 20;
  const CW = (W - PM * 2 - GAP) / 2, INNER = CW - PAD * 2;

  function buildPdf() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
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
      doc.setFont("courier", "bold"); doc.setFontSize(6.8);
      const lblLines = doc.splitTextToSize(label.toUpperCase(), lw - 1); font("normal", 8.5);
      const vLines = value ? doc.splitTextToSize(value, vw) : [];
      const chunks = [];
      for (let i = 0; i < Math.max(1, vLines.length); i += 28) chunks.push(vLines.slice(i, i + 28));
      return chunks.map((lines, ci) => {
        const h = Math.max(minH, (ci === 0 ? lblLines.length : 0) * LH, (lines.length || 1) * LH) + 2.8;
        return { h, draw(cx, y) {
          font("normal", 8.5);
          if (ci === 0) { doc.setFont("courier", "bold"); doc.setFontSize(6.8); ink(COL.ink); doc.text(lblLines, cx + off, y + 3); font("normal", 8.5); }
          if (lines.length) { ink(COL.text); doc.text(lines, cx + off + lw, y + 3); }
          else { draw(COL.ink); doc.setLineWidth(0.25); doc.rect(cx + off + lw, y, vw, Math.max(4.6, minH), "S"); }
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
            doc.setFont("courier", "bold"); doc.setFontSize(6.8); ink(COL.ink); doc.text(c.f[1].toUpperCase(), x, y + 3);
            font("normal", 8.5);
            if (c.lines.length) { ink(COL.text); doc.text(c.lines, x, y + 7.4); }
            else { draw(COL.ink); doc.setLineWidth(0.25); doc.rect(x, y + 4.6, cw, 4.6, "S"); }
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
        fill([255, 255, 255]); doc.rect(px, y, pw, ph, "F");
        if (photoData) {
          const r = Math.max(pw / photoData.w, ph / photoData.h), iw = photoData.w * r, ih = photoData.h * r;
          // cover-crop: draw oversized image, clipped by a rounded rect
          doc.saveGraphicsState();
          doc.rect(px, y, pw, ph, null); doc.clip(); doc.discardPath && doc.discardPath();
          doc.addImage(photoData.url, "JPEG", px + (pw - iw) / 2, y + (ph - ih) / 2, iw, ih);
          doc.restoreGraphicsState();
        } else {
          fill(COL.ink); doc.circle(px + pw / 2, y + 14, 5.5, "F"); doc.roundedRect(px + pw / 2 - 10, y + 22, 20, 16, 7, 7, "F");
        }
        draw(COL.ink); doc.setLineWidth(0.8); doc.rect(px, y, pw, ph, "S");
        let yy = y; rows.forEach((r) => { r.draw(cx, yy); yy += r.h; });
      } }];
    }

    function riskBlocks(s) {
      const lvl = val(riskName(current));
      const fields = s.fields.flatMap((f) => rowBlocks(f[1], val(f[0]), INNER, PAD, { labelFrac: 0.4 }));
      if (hideEmpty && !lvl && !fields.length) return [];
      const lw = INNER * 0.4, pw = (INNER - lw - 4) / 3;
      const r = { h: 9, draw(cx, y) {
        doc.setFont("courier", "bold"); doc.setFontSize(6.8); ink(COL.ink); doc.text("RISK LEVEL", cx + PAD, y + 4.2);
        ["Low", "Medium", "High"].forEach((v, i) => {
          const x = cx + PAD + lw + i * (pw + 2), on = lvl === v;
          fill(on ? COL.ink : [255, 255, 255]); draw(COL.ink); doc.setLineWidth(0.4); doc.roundedRect(x, y, pw, 6, 0.8, 0.8, "FD");
          doc.setFont("courier", "bold"); doc.setFontSize(7.5); ink(on ? [255, 255, 255] : COL.ink); doc.text(v, x + pw / 2, y + 4.1, { align: "center" });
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

    /* --- page header (neubrutalism) --- */
    const shadow = (x, y, w, h, o = 1.6) => { fill(COL.ink); doc.rect(x + o, y + o, w, h, "F"); };
    const box = (x, y, w, h, o = 1.6) => { shadow(x, y, w, h, o); fill([255, 255, 255]); draw(COL.ink); doc.setLineWidth(0.7); doc.rect(x, y, w, h, "FD"); };
    const mono = (style, size) => { doc.setFont("courier", style); doc.setFontSize(size); };
    paintBg();
    const P = PROFILES[current];
    box(PM, PM, W - PM * 2, 9);
    mono("bold", 8); ink(COL.ink); doc.text("OSINT / REPORT BUILDER", PM + 4, PM + 5.8);
    const meta = [["CASE", val("caseId")], ["ANALYST", val("analyst")], ["DATE", val("reportDate")]].filter((m) => m[1]).map((m) => `${m[0]}: ${m[1]}`).join("   ");
    mono("normal", 7); if (meta) doc.text(meta, W - PM - 4, PM + 5.7, { align: "right" });
    let y = PM + 9 + 9;
    const HERO = 42;
    font("bold", 70); ink(COL.ink); doc.text("OSINT", PM - 1, y + 24);
    mono("bold", 8.5); doc.text("OPEN SOURCE INTELLIGENCE", PM, y + 32);
    mono("bold", 8); const tw0 = doc.getTextWidth(P.reportTitle) + 8;
    fill(COL.ink); doc.rect(PM, y + 35.5, tw0, 6.5, "F"); ink([255, 255, 255]); doc.text(P.reportTitle, PM + 4, y + 40);
    const bx = W - PM - 80, bw = 78;
    box(bx, y + 3, bw, 36);
    mono("bold", 8); ink(COL.ink); doc.text("ABOUT THIS REPORT", bx + 5, y + 14);
    draw(COL.ink); doc.setLineWidth(0.5); doc.line(bx + 5, y + 16.5, bx + bw - 5, y + 16.5);
    font("normal", 7.8); doc.text(doc.splitTextToSize("Compiled from publicly available information. Collect, analyze and investigate in line with applicable law.", bw - 10), bx + 5, y + 22);
    fill(COL.ink); doc.rect(bx + 5, y - 0.5, 50, 5.5, "F"); mono("bold", 6.5); ink([255, 255, 255]); doc.text("COLLECT / ANALYZE / INVESTIGATE", bx + 8, y + 3.3);
    y = y + HERO + 8;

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
          box(x, y, CW, rowH);
          fill(COL.ink); doc.rect(x, y, HEAD, HEAD, "F");
          mono("bold", 11); ink([255, 255, 255]); doc.text(String(c.s.n), x + HEAD / 2, y + 6.9, { align: "center" });
          font("bold", 10); ink(COL.ink);
          doc.text(`${c.s.title}${c.idx > 0 ? " (cont.)" : ""}`, x + HEAD + 4, y + 6.6);
          draw(COL.ink); doc.setLineWidth(0.7); doc.line(x, y + HEAD, x + CW, y + HEAD);
          let yy = y + HEAD + 2;
          for (let b = 0; b < plan[k].n; b++) { const blk = c.blocks[c.idx + b]; blk.draw(x, yy); yy += blk.h; }
          c.idx += plan[k].n;
        });
        y += rowH + GAP;
        if (pair.some((c) => c.idx < c.blocks.length)) newPage();
      }
    }

    /* --- footer --- */
    const pages = doc.getNumberOfPages();
    for (let p = 1; p <= pages; p++) {
      doc.setPage(p);
      box(PM, H - 16, W - PM * 2, 8);
      mono("normal", 6.8); ink(COL.ink); doc.text("Handle in line with applicable law" + (val("caseId") ? `  |  ${val("caseId")}` : ""), PM + 4, H - 11);
      fill(COL.ink); doc.rect(W - PM - 30, H - 16, 30, 8, "F");
      mono("bold", 7.5); ink([255, 255, 255]); doc.text(`PAGE ${p}/${pages}`, W - PM - 15, H - 11, { align: "center" });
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
