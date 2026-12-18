(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const SECTIONS = window.SECTIONS, ICONS = window.ICONS;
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

  function cardHtml(s) {
    const head = `<h2><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[s.icon]}"/></svg>${s.n}. ${esc(s.title)}</h2>`;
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
      body = `<p class="legal" style="margin:0 0 10px">Enter names separated by commas. They appear around the subject in the PDF graph.</p>${s.fields.map(row).join("")}`;
    } else if (s.layout === "risk") {
      body = `<div class="frow"><span>Risk Level:</span><div class="risk">${["Low", "Medium", "High"].map((v) => `<label><input type="radio" name="riskLevel" value="${v}">${v}</label>`).join("")}</div></div>${s.fields.map(row).join("")}`;
    } else body = s.fields.map(row).join("");
    return `<section class="card" id="s-${s.n}">${head}${body}</section>`;
  }
  $("#cards").innerHTML = SECTIONS.map(cardHtml).join("");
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
  const COL = { bg: [237, 241, 251], card: [255, 255, 255], line: [221, 228, 243], navy: [12, 25, 70], text: [28, 40, 84], muted: [96, 109, 145], ph: [226, 232, 248], ph2: [200, 210, 240], pri: [47, 91, 234] };
  const PM = 10, GAP = 5, PAD = 4, HEAD = 11, PADB = 3, W = 210, H = 297, TOP = PM, BOTTOM = H - 14;
  const CW = (W - PM * 2 - GAP) / 2, INNER = CW - PAD * 2;

  function buildPdf() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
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
      const pw = 34, ph = 44, off = PAD + pw + 4, rw = INNER - pw - 4;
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
        let yy = y; rows.forEach((r) => { r.draw(cx, yy); yy += r.h; });
      } }];
    }

    function graphBlocks(s) {
      const groups = s.fields.map((f) => ({ label: f[1], names: val(f[0]).split(",").map((x) => x.trim()).filter(Boolean) }));
      if (hideEmpty && groups.every((g) => !g.names.length)) return [];
      const g = { h: 41, draw(cx, y) {
        const cxm = cx + CW / 2, cy = y + 18, pw = 33, ph = 7.5;
        const pos = [[cx + PAD, y + 3], [cx + CW - PAD - pw, y + 3], [cx + PAD, y + 25], [cx + CW - PAD - pw, y + 25]];
        draw(COL.ph2); doc.setLineWidth(0.3); doc.setLineDashPattern([1, 1], 0);
        pos.forEach(([x, yy]) => doc.line(cxm, cy, x < cxm ? x + pw : x, yy + ph / 2));
        doc.setLineDashPattern([], 0);
        fill(COL.pri); doc.circle(cxm, cy, 6.5, "F");
        fill([255, 255, 255]); doc.circle(cxm, cy - 1.7, 1.9, "F"); doc.roundedRect(cxm - 3.2, cy + 0.9, 6.4, 3.2, 1.6, 1.6, "F");
        groups.forEach((gr, i) => {
          const [x, yy] = pos[i];
          fill(COL.ph); draw(COL.ph2); doc.setLineWidth(0.25); doc.roundedRect(x, yy, pw, ph, 3.75, 3.75, "FD");
          let size = 7; font("normal", size);
          while (doc.getTextWidth(gr.label) > pw - 5 && size > 5) { size -= 0.25; font("normal", size); }
          ink(COL.text); doc.text(gr.label, x + pw / 2, yy + ph / 2 + size * 0.14, { align: "center" });
        });
        const nm = val("fullName");
        if (nm) { let sz = 7; font("bold", sz); while (doc.getTextWidth(nm) > 44 && sz > 5) { sz -= 0.25; font("bold", sz); } ink(COL.navy); doc.text(nm, cxm, y + 37.5, { align: "center" }); }
      } };
      const lists = groups.flatMap((gr) => (gr.names.length ? rowBlocks(`${gr.label} (${gr.names.length})`, gr.names.join(", "), INNER, PAD, { labelFrac: 0.38 }) : []));
      return [g, ...lists];
    }

    function riskBlocks(s) {
      const lvl = val("riskLevel");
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
      if (s.layout === "graph") return graphBlocks(s);
      if (s.layout === "risk") return riskBlocks(s);
      return s.fields.flatMap((f) => rowBlocks(f[1], val(f[0]), INNER, PAD, { minH: f[2] === "a" ? 5.6 : 0 }));
    }

    /* --- page header --- */
    paintBg();
    font("bold", 32); ink(COL.navy); doc.text("OSINT", PM + 2, 22);
    font("normal", 11); doc.text("OPEN SOURCE INTELLIGENCE", PM + 2, 29);
    font("bold", 12); doc.text("PERSONAL INFORMATION REPORT", PM + 2, 35);
    fill([255, 255, 255]); draw(COL.line); doc.setLineWidth(0.3); doc.roundedRect(W - PM - 74, 11, 74, 15, 7.5, 7.5, "FD");
    font("normal", 8.5); ink(COL.muted); doc.text("Collect   -   Analyze   -   Investigate", W - PM - 37, 19.5, { align: "center" });
    const meta = [["Case", val("caseId")], ["Analyst", val("analyst")], ["Date", val("reportDate")]].filter((m) => m[1]).map((m) => `${m[0]}: ${m[1]}`).join("     ");
    font("normal", 8); ink(COL.muted); if (meta) doc.text(meta, W - PM, 33, { align: "right" });
    let y = 42;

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
          fill(COL.card); draw(COL.line); doc.setLineWidth(0.3); doc.roundedRect(x, y, CW, rowH, 3.5, 3.5, "FD");
          fill(COL.pri); doc.roundedRect(x + PAD, y + 3.6, 4.6, 4.6, 1.2, 1.2, "F");
          font("bold", 10.5); ink(COL.navy);
          doc.text(`${c.s.n}. ${c.s.title}${c.idx > 0 ? " (cont.)" : ""}`, x + PAD + 7, y + 7.4);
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
      doc.setPage(p); font("normal", 7.5); ink(COL.muted);
      doc.text("Compiled from publicly available information. Handle in line with applicable law." + (val("caseId") ? `  |  ${val("caseId")}` : ""), PM, H - 7);
      doc.text(`Page ${p} of ${pages}`, W - PM, H - 7, { align: "right" });
    }
    return doc;
  }

  function exportPdf() {
    if (!window.jspdf) return toast("PDF library failed to load.");
    if (!val("fullName")) { form.elements.fullName.focus(); return toast("Enter the subject's full name first."); }
    try {
      const doc = buildPdf();
      const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      doc.save(`osint-report-${slug(val("caseId")) || "case"}-${slug(val("fullName")) || "subject"}.pdf`);
      toast("PDF exported.");
    } catch (e) { console.error(e); toast("Export failed. See the console for details."); }
  }
  $("#btn-pdf").addEventListener("click", exportPdf);
})();
