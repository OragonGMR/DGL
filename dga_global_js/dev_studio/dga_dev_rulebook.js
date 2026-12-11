//=========This code for "Dev Studio Tab 3: Interactive Rulebook Manager Module"=========
window.DGA_DevRulebook = (function () {
  let dgaRulebookLoadVersion = 0;
  let dgaEditingRulebookId = null;
  let dgaStudioRulebookRows = [];
  const dgaExpandedRulebookIds = new Set();

  const getActiveGame = () => window.DGA_DevStudio?.getActiveGame?.() || "global";
  const isCatalogNewMode = () => Boolean(window.DGA_DevCatalog?.isNewMode?.());
  const studioNotice = (msg) => window.DGA_DevStudio?.studioNotice?.(msg);
  const showConfirmModal = (opts) => window.DGA_DevStudio?.showConfirmModal?.(opts);

  function resetRulebookForm() {
    dgaEditingRulebookId = null;
    const section = document.getElementById("dga_dev_rulebook_section");
    if (!section) return;
    const orderInp = section.querySelector("#dga_dev_rb_order");
    const catInp = section.querySelector("#dga_dev_rb_category");
    const expInp = section.querySelector("#dga_dev_rb_expansion_id");
    const titleEnInp = section.querySelector("#dga_dev_rb_title_en");
    const titleArInp = section.querySelector("#dga_dev_rb_title_ar");
    const kwEnInp = section.querySelector("#dga_dev_rb_keywords_en");
    const kwArInp = section.querySelector("#dga_dev_rb_keywords_ar");
    const diagInp = section.querySelector("#dga_dev_rb_diagrams");
    const contentEnInp = section.querySelector("#dga_dev_rb_content_en");
    const contentArInp = section.querySelector("#dga_dev_rb_content_ar");
    const saveBtn = section.querySelector("#dga_btn_dev_rb_save");
    const cancelBtn = section.querySelector("#dga_btn_dev_rb_cancel");

    if (orderInp) orderInp.value = String((dgaStudioRulebookRows.length || 0) + 1);
    if (catInp) catInp.value = "core:general";
    if (expInp) expInp.value = "";
    if (titleEnInp) titleEnInp.value = "";
    if (titleArInp) titleArInp.value = "";
    if (kwEnInp) kwEnInp.value = "";
    if (kwArInp) kwArInp.value = "";
    if (diagInp) diagInp.value = "";
    if (contentEnInp) contentEnInp.value = "";
    if (contentArInp) contentArInp.value = "";
    if (saveBtn) saveBtn.textContent = "💾 Save Rule Section";
    if (cancelBtn) cancelBtn.classList.add("dga_hidden");
  }

  function invalidateRulebookManager() {
    dgaRulebookLoadVersion++;
    dgaStudioRulebookRows = [];
    dgaExpandedRulebookIds.clear();
    resetRulebookForm();
    const fieldset = document.getElementById("dga_dev_rb_form");
    const list = document.getElementById("dga_dev_rb_list");
    const previewBtn = document.getElementById("dga_btn_dev_rb_preview");
    if (fieldset) fieldset.disabled = true;
    if (previewBtn) previewBtn.disabled = true;
    if (list) list.textContent = "";
  }

  function parseRulebookCsvList(raw) {
    return String(raw || "")
      .split(/[,\n]/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
  }

  function bindRulebookManagerControls() {
    const panel = document.getElementById("dga_dev_tab_dictionary");
    if (!panel || document.getElementById("dga_dev_rulebook_section")) return;

    const section = document.createElement("section");
    section.id = "dga_dev_rulebook_section";
    section.style.cssText = "";
    section.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
        '<h3 style="margin:0;">📖 Interactive Rulebook Manager (dga_rulebooks)</h3>' +
        '<button id="dga_btn_dev_rb_preview" type="button" class="dga_btn dga_btn_secondary" disabled>👁️ Preview Live Rulebook</button>' +
      '</div>' +
      '<p id="dga_dev_rb_context_notice" style="color:#94a3b8;font-size:12px;margin:4px 0 10px 0;"></p>' +
      '<div style="display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap;margin-bottom:12px;">' +
        '<textarea id="dga_dev_rb_json_input" class="dga_textarea_input" rows="2" style="flex:1;min-width:240px;" placeholder="Paste Rulebook JSON object or array of sections for bulk import..."></textarea>' +
        '<div style="display:flex;flex-direction:column;gap:6px;">' +
          '<button id="dga_btn_dev_rb_import_json" type="button" class="dga_btn dga_btn_secondary">📥 Import JSON Ticket</button>' +
          '<button id="dga_btn_dev_rb_export_json" type="button" class="dga_btn dga_btn_secondary">📤 Export Sections JSON</button>' +
        '</div>' +
      '</div>' +
      '<fieldset id="dga_dev_rb_form" disabled style="border:1px solid #334155;border-radius:6px;padding:10px;margin:0 0 14px 0;">' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin-bottom:8px;">' +
          '<input id="dga_dev_rb_order" class="dga_text_input" type="number" min="1" placeholder="Section Order (e.g. 1)" />' +
          '<input id="dga_dev_rb_category" class="dga_text_input" type="text" placeholder="Category Tag (e.g. core:setup)" />' +
          '<input id="dga_dev_rb_expansion_id" class="dga_text_input" type="text" placeholder="Expansion ID (optional)" />' +
          '<input id="dga_dev_rb_title_en" class="dga_text_input" type="text" placeholder="Section Title (English)" />' +
          '<input id="dga_dev_rb_title_ar" class="dga_text_input" type="text" placeholder="عنوان القسم بالعربية" dir="rtl" />' +
          '<input id="dga_dev_rb_keywords_en" class="dga_text_input" type="text" placeholder="Search Keywords EN (comma-separated)" />' +
          '<input id="dga_dev_rb_keywords_ar" class="dga_text_input" type="text" placeholder="كلمات البحث بالعربية (مفصولة بفاصلة)" dir="rtl" />' +
          '<input id="dga_dev_rb_diagrams" class="dga_text_input" type="text" placeholder="Diagram Image URLs (comma-separated)" />' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px;margin-bottom:10px;">' +
          '<textarea id="dga_dev_rb_content_en" class="dga_textarea_input" rows="4" placeholder="English rule content (supports inline [icon:token_id] graphics)"></textarea>' +
          '<textarea id="dga_dev_rb_content_ar" class="dga_textarea_input" rows="4" dir="rtl" placeholder="محتوى القواعد بالعربية (يدعم رموز [icon:token_id])"></textarea>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">' +
          '<button id="dga_btn_dev_rb_cancel" type="button" class="dga_btn dga_btn_secondary dga_hidden">Cancel Edit</button>' +
          '<button id="dga_btn_dev_rb_reset" type="button" class="dga_btn dga_btn_secondary">Clear / New Section</button>' +
          '<button id="dga_btn_dev_rb_save" type="button" class="dga_btn dga_btn_primary">💾 Save Rule Section</button>' +
        '</div>' +
      '</fieldset>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin:0 0 8px 0;">' +
        '<h4 style="margin:0;">Rulebook Sections</h4>' +
        '<button id="dga_btn_dev_rb_toggle_all" type="button" class="dga_btn dga_btn_secondary" style="padding:4px 10px;font-size:11.5px;">➕ Expand All</button>' +
      '</div>' +
      '<div id="dga_dev_rb_list" style="display:flex;flex-direction:column;gap:8px;"></div>';

    panel.appendChild(section);

    section.querySelector("#dga_btn_dev_rb_preview")?.addEventListener("click", function () {
      const gameId = getActiveGame();
      if (!gameId || gameId === "global") {
        studioNotice("Select a specific game above before previewing its rulebook.");
        return;
      }
      if (window.DGA_Utilities && typeof window.DGA_Utilities.openRulebookForGame === "function") {
        window.DGA_Utilities.openRulebookForGame(gameId);
      } else {
        studioNotice("Rulebook preview utility (DGA_Utilities.openRulebookForGame) is unavailable.");
      }
    });

    section.querySelector("#dga_btn_dev_rb_reset")?.addEventListener("click", function () {
      resetRulebookForm();
      renderRulebookSectionList();
    });

    section.querySelector("#dga_btn_dev_rb_cancel")?.addEventListener("click", function () {
      resetRulebookForm();
      renderRulebookSectionList();
    });

    section.querySelector("#dga_btn_dev_rb_save")?.addEventListener("click", saveRulebookSection);
    section.querySelector("#dga_btn_dev_rb_import_json")?.addEventListener("click", importRulebookJsonTicket);
    section.querySelector("#dga_btn_dev_rb_export_json")?.addEventListener("click", async function () {
      const jsonBox = section.querySelector("#dga_dev_rb_json_input");
      if (!jsonBox) return;
      const exported = JSON.stringify(dgaStudioRulebookRows, null, 2);
      jsonBox.value = exported;
      try {
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(exported);
        studioNotice("Exported " + dgaStudioRulebookRows.length + " rulebook section(s) to the JSON box (and copied to clipboard).");
      } catch (_) {
        studioNotice("Exported " + dgaStudioRulebookRows.length + " rulebook section(s) to the JSON box.");
      }
    });

    section.querySelector("#dga_btn_dev_rb_toggle_all")?.addEventListener("click", function () {
      const allExpanded = dgaStudioRulebookRows.length > 0 && dgaStudioRulebookRows.every(function (r, i) {
        return dgaExpandedRulebookIds.has(r.rule_id || String(r.section_order ?? i));
      });
      if (allExpanded) {
        dgaExpandedRulebookIds.clear();
      } else {
        dgaStudioRulebookRows.forEach(function (r, i) {
          dgaExpandedRulebookIds.add(r.rule_id || String(r.section_order ?? i));
        });
      }
      renderRulebookSectionList();
    });

    refreshRulebookManager();
  }

  function renderRulebookSectionList() {
    const list = document.getElementById("dga_dev_rb_list");
    if (!list) return;
    list.textContent = "";

    const toggleAllBtn = document.getElementById("dga_btn_dev_rb_toggle_all");
    if (toggleAllBtn) {
      const allExpanded = dgaStudioRulebookRows.length > 0 && dgaStudioRulebookRows.every(function (r, i) {
        return dgaExpandedRulebookIds.has(r.rule_id || String(r.section_order ?? i));
      });
      toggleAllBtn.textContent = allExpanded ? "➖ Collapse All" : "➕ Expand All";
    }

    if (!dgaStudioRulebookRows.length) {
      const empty = document.createElement("div");
      empty.style.cssText = "color:#94a3b8;padding:8px;";
      empty.textContent = "No rulebook sections saved for this game yet.";
      list.appendChild(empty);
      return;
    }

    const section = document.getElementById("dga_dev_rulebook_section");
    dgaStudioRulebookRows.forEach(function (row, idx) {
      const rowKey = row.rule_id || String(row.section_order ?? idx);
      const isExpanded = dgaExpandedRulebookIds.has(rowKey);
      const isEditing = dgaEditingRulebookId && dgaEditingRulebookId === row.rule_id;
      const item = document.createElement("div");
      item.style.cssText = "display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;padding:8px 10px;border-radius:6px;border:1px solid " + (isEditing ? "#38bdf8" : "#334155") + ";background:" + (isEditing ? "rgba(56,189,248,0.08)" : "#0f172a") + ";";

      const info = document.createElement("div");
      info.style.cssText = "flex:1;min-width:220px;";

      const titleLine = document.createElement("div");
      titleLine.style.cssText = "display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-weight:600;color:#f8fafc;";

      const expandBtn = document.createElement("button");
      expandBtn.type = "button";
      expandBtn.className = "dga_btn dga_btn_secondary";
      expandBtn.style.cssText = "padding:1px 7px;font-weight:900;color:#38bdf8;border-color:#0284c7;";
      expandBtn.textContent = isExpanded ? "−" : "+";
      expandBtn.title = isExpanded ? "Collapse section" : "Expand section";
      expandBtn.addEventListener("click", function () {
        if (dgaExpandedRulebookIds.has(rowKey)) dgaExpandedRulebookIds.delete(rowKey);
        else dgaExpandedRulebookIds.add(rowKey);
        renderRulebookSectionList();
      });

      const orderBadge = document.createElement("span");
      orderBadge.style.cssText = "background:#1e293b;color:#38bdf8;padding:1px 6px;border-radius:4px;font-size:11px;";
      orderBadge.textContent = "#" + (row.section_order ?? (idx + 1));

      const catBadge = document.createElement("span");
      catBadge.style.cssText = "background:#1e293b;color:#f59e0b;padding:1px 6px;border-radius:4px;font-size:11px;";
      catBadge.textContent = row.category_tag || "core:general";

      const titleText = document.createElement("span");
      titleText.textContent = (row.title_en || "Untitled") + (row.title_ar ? " / " + row.title_ar : "");

      titleLine.append(expandBtn, orderBadge, catBadge, titleText);
      if (row.expansion_id) {
        const expBadge = document.createElement("span");
        expBadge.style.cssText = "background:#312e81;color:#c7d2fe;padding:1px 6px;border-radius:4px;font-size:11px;";
        expBadge.textContent = row.expansion_id;
        titleLine.appendChild(expBadge);
      }

      info.appendChild(titleLine);

      if (!isExpanded) {
        const snippet = document.createElement("div");
        snippet.style.cssText = "color:#94a3b8;font-size:11.5px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:520px;";
        snippet.textContent = row.content_en || row.content_ar || "";
        info.appendChild(snippet);
      } else {
        const bodyPanel = document.createElement("div");
        bodyPanel.style.cssText = "margin-top:8px;padding:8px 10px;border-radius:6px;background:#020617;border:1px solid #1e293b;display:flex;flex-direction:column;gap:8px;width:100%;box-sizing:border-box;";

        const enBlock = document.createElement("div");
        enBlock.style.cssText = "color:#e2e8f0;font-size:12px;line-height:1.5;white-space:pre-line;";
        enBlock.textContent = row.content_en || "(No English content)";
        bodyPanel.appendChild(enBlock);

        if (row.content_ar) {
          const arBlock = document.createElement("div");
          arBlock.setAttribute("dir", "rtl");
          arBlock.style.cssText = "color:#cbd5e1;font-size:12px;line-height:1.6;white-space:pre-line;border-top:1px solid #1e293b;padding-top:6px;";
          arBlock.textContent = row.content_ar;
          bodyPanel.appendChild(arBlock);
        }

        info.appendChild(bodyPanel);
      }

      const actions = document.createElement("div");
      actions.style.cssText = "display:flex;gap:6px;align-items:center;";

      const upBtn = document.createElement("button");
      upBtn.type = "button";
      upBtn.className = "dga_btn dga_btn_secondary";
      upBtn.textContent = "↑";
      upBtn.title = "Move section up";
      upBtn.disabled = idx === 0;
      upBtn.addEventListener("click", function () { moveRulebookSectionOrder(idx, -1); });

      const downBtn = document.createElement("button");
      downBtn.type = "button";
      downBtn.className = "dga_btn dga_btn_secondary";
      downBtn.textContent = "↓";
      downBtn.title = "Move section down";
      downBtn.disabled = idx === dgaStudioRulebookRows.length - 1;
      downBtn.addEventListener("click", function () { moveRulebookSectionOrder(idx, 1); });

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "dga_btn dga_btn_secondary";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", function () {
        if (!section) return;
        dgaEditingRulebookId = row.rule_id;
        section.querySelector("#dga_dev_rb_order").value = row.section_order ?? (idx + 1);
        section.querySelector("#dga_dev_rb_category").value = row.category_tag || "core:general";
        section.querySelector("#dga_dev_rb_expansion_id").value = row.expansion_id || "";
        section.querySelector("#dga_dev_rb_title_en").value = row.title_en || "";
        section.querySelector("#dga_dev_rb_title_ar").value = row.title_ar || "";
        section.querySelector("#dga_dev_rb_keywords_en").value = Array.isArray(row.search_keywords_en) ? row.search_keywords_en.join(", ") : "";
        section.querySelector("#dga_dev_rb_keywords_ar").value = Array.isArray(row.search_keywords_ar) ? row.search_keywords_ar.join(", ") : "";
        section.querySelector("#dga_dev_rb_diagrams").value = Array.isArray(row.diagram_image_urls) ? row.diagram_image_urls.join(", ") : "";
        section.querySelector("#dga_dev_rb_content_en").value = row.content_en || "";
        section.querySelector("#dga_dev_rb_content_ar").value = row.content_ar || "";
        section.querySelector("#dga_btn_dev_rb_save").textContent = "Update Rule Section";
        section.querySelector("#dga_btn_dev_rb_cancel").classList.remove("dga_hidden");
        renderRulebookSectionList();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "dga_btn dga_btn_danger";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", async function () {
        const gameId = getActiveGame();
        if (!row.rule_id || !gameId || gameId === "global") return;
        const confirmed = await showConfirmModal({
          title: "Delete rulebook section?",
          what: "Delete '" + (row.title_en || row.rule_id) + "' from " + gameId + "?",
          where: "3. Rulebook → Interactive Rulebook Manager.",
          confirmLabel: "Delete Section"
        });
        if (!confirmed || gameId !== getActiveGame()) return;
        const client = window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo() && window.DGA_Supabase.getClient();
        if (!client) return;
        try {
          const { error } = await client.from("dga_rulebooks").delete().eq("rule_id", row.rule_id);
          if (error) throw error;
          if (dgaEditingRulebookId === row.rule_id) resetRulebookForm();
          await refreshRulebookManager();
        } catch (err) {
          studioNotice("Could not delete rulebook section: " + (err.message || String(err)));
        }
      });

      actions.append(upBtn, downBtn, editBtn, delBtn);
      item.append(info, actions);
      list.appendChild(item);
    });
  }

  async function moveRulebookSectionOrder(index, delta) {
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= dgaStudioRulebookRows.length) return;
    const gameId = getActiveGame();
    const client = window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo() && window.DGA_Supabase.getClient();
    if (!client || !gameId || gameId === "global") return;

    const currentRow = dgaStudioRulebookRows[index];
    const swapRow = dgaStudioRulebookRows[targetIndex];
    const currentOrder = currentRow.section_order ?? (index + 1);
    const swapOrder = swapRow.section_order ?? (targetIndex + 1);
    const nextCurrentOrder = currentOrder === swapOrder ? targetIndex + 1 : swapOrder;
    const nextSwapOrder = currentOrder === swapOrder ? index + 1 : currentOrder;

    try {
      const r1 = await client.from("dga_rulebooks").update({ section_order: nextCurrentOrder }).eq("rule_id", currentRow.rule_id);
      if (r1.error) throw r1.error;
      const r2 = await client.from("dga_rulebooks").update({ section_order: nextSwapOrder }).eq("rule_id", swapRow.rule_id);
      if (r2.error) throw r2.error;
      if (gameId === getActiveGame()) await refreshRulebookManager();
    } catch (err) {
      studioNotice("Could not reorder rulebook sections: " + (err.message || String(err)));
    }
  }

  async function refreshRulebookManager() {
    const section = document.getElementById("dga_dev_rulebook_section");
    if (!section) return;
    const version = ++dgaRulebookLoadVersion;
    const gameId = getActiveGame();
    const form = section.querySelector("#dga_dev_rb_form");
    const notice = section.querySelector("#dga_dev_rb_context_notice");
    const list = section.querySelector("#dga_dev_rb_list");
    const previewBtn = section.querySelector("#dga_btn_dev_rb_preview");

    dgaStudioRulebookRows = [];
    resetRulebookForm();
    if (list) list.textContent = "";
    if (form) form.disabled = true;
    if (previewBtn) previewBtn.disabled = true;

    if (!gameId || gameId === "global" || isCatalogNewMode()) {
      if (notice) notice.textContent = "Select a specific saved game above to manage its rulebook sections.";
      return;
    }

    const client = window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo() && window.DGA_Supabase.getClient();
    if (!client) {
      if (notice) notice.textContent = "Connect to Supabase to manage rulebook sections.";
      return;
    }

    if (notice) notice.textContent = "Loading rulebook sections for " + gameId + "…";
    try {
      const { data, error } = await client
        .from("dga_rulebooks")
        .select("*")
        .eq("game_id", gameId)
        .order("section_order", { ascending: true });

      if (version !== dgaRulebookLoadVersion || gameId !== getActiveGame() || isCatalogNewMode()) return;
      if (error) throw error;

      dgaStudioRulebookRows = Array.isArray(data) ? data : [];
      if (form) form.disabled = false;
      if (previewBtn) previewBtn.disabled = false;
      if (notice) notice.textContent = "Managing " + dgaStudioRulebookRows.length + " rulebook section(s) for: " + gameId;
      resetRulebookForm();
      renderRulebookSectionList();
    } catch (err) {
      if (version === dgaRulebookLoadVersion && notice) {
        notice.textContent = "Could not load rulebook sections: " + (err.message || String(err));
      }
    }
  }

  async function saveRulebookSection() {
    const section = document.getElementById("dga_dev_rulebook_section");
    const gameId = getActiveGame();
    if (!section || !gameId || gameId === "global" || isCatalogNewMode()) return;

    const client = window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo() && window.DGA_Supabase.getClient();
    if (!client) {
      studioNotice("Connect to Supabase to save a rulebook section.");
      return;
    }

    const titleEn = section.querySelector("#dga_dev_rb_title_en")?.value.trim() || "";
    const titleAr = section.querySelector("#dga_dev_rb_title_ar")?.value.trim() || "";
    const contentEn = section.querySelector("#dga_dev_rb_content_en")?.value.trim() || "";
    const contentAr = section.querySelector("#dga_dev_rb_content_ar")?.value.trim() || "";

    if (!titleEn || !contentEn) {
      studioNotice("Enter at least an English Title and English Content for this rulebook section.");
      return;
    }

    const rawOrder = parseInt(section.querySelector("#dga_dev_rb_order")?.value || "", 10);
    const payload = {
      game_id: gameId,
      expansion_id: (section.querySelector("#dga_dev_rb_expansion_id")?.value.trim()) || null,
      section_order: Number.isFinite(rawOrder) ? rawOrder : (dgaStudioRulebookRows.length + 1),
      category_tag: (section.querySelector("#dga_dev_rb_category")?.value.trim()) || "core:general",
      title_en: titleEn,
      title_ar: titleAr || titleEn,
      content_en: contentEn,
      content_ar: contentAr || contentEn,
      search_keywords_en: parseRulebookCsvList(section.querySelector("#dga_dev_rb_keywords_en")?.value),
      search_keywords_ar: parseRulebookCsvList(section.querySelector("#dga_dev_rb_keywords_ar")?.value),
      diagram_image_urls: parseRulebookCsvList(section.querySelector("#dga_dev_rb_diagrams")?.value)
    };
    if (dgaEditingRulebookId) {
      payload.rule_id = dgaEditingRulebookId;
    }

    const saveBtn = section.querySelector("#dga_btn_dev_rb_save");
    if (saveBtn) saveBtn.disabled = true;
    try {
      const { error } = await client.from("dga_rulebooks").upsert(payload);
      if (error) throw error;
      if (gameId === getActiveGame()) {
        await refreshRulebookManager();
        studioNotice("Rulebook section saved for '" + gameId + "'.");
      }
    } catch (err) {
      studioNotice("Could not save rulebook section: " + (err.message || String(err)));
    } finally {
      if (saveBtn) saveBtn.disabled = false;
    }
  }

  async function importRulebookJsonTicket() {
    const section = document.getElementById("dga_dev_rulebook_section");
    const gameId = getActiveGame();
    if (!section || !gameId || gameId === "global" || isCatalogNewMode()) {
      studioNotice("Select a specific game above before importing rulebook JSON.");
      return;
    }

    const client = window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo() && window.DGA_Supabase.getClient();
    if (!client) {
      studioNotice("Connect to Supabase to import rulebook JSON.");
      return;
    }

    const jsonBox = section.querySelector("#dga_dev_rb_json_input");
    const rawText = jsonBox?.value.trim() || "";
    if (!rawText) {
      studioNotice("Paste a rulebook JSON object or array into the JSON box first.");
      return;
    }

    let records;
    try {
      const parsed = JSON.parse(rawText);
      records = Array.isArray(parsed) ? parsed : [parsed];
      if (!records.length) throw new Error("JSON array is empty.");
    } catch (err) {
      studioNotice("Invalid rulebook JSON: " + err.message);
      return;
    }

    const rows = [];
    for (let i = 0; i < records.length; i++) {
      const item = records[i];
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        studioNotice("Each rulebook entry must be a JSON object (error at index " + i + ").");
        return;
      }
      if (item.game_id && item.game_id !== gameId) {
        studioNotice("JSON entry at index " + i + " belongs to '" + item.game_id + "', not '" + gameId + "'.");
        return;
      }
      const row = {
        game_id: gameId,
        expansion_id: item.expansion_id || null,
        section_order: item.section_order !== undefined ? parseInt(item.section_order, 10) : (dgaStudioRulebookRows.length + i + 1),
        category_tag: item.category_tag || "core:general",
        title_en: item.title_en || "Untitled Rule Section",
        title_ar: item.title_ar || item.title_en || "قسم بدون عنوان",
        content_en: item.content_en || "",
        content_ar: item.content_ar || item.content_en || "",
        search_keywords_en: Array.isArray(item.search_keywords_en) ? item.search_keywords_en : [],
        search_keywords_ar: Array.isArray(item.search_keywords_ar) ? item.search_keywords_ar : [],
        diagram_image_urls: Array.isArray(item.diagram_image_urls) ? item.diagram_image_urls : []
      };
      if (item.rule_id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.rule_id)) {
        row.rule_id = item.rule_id;
      }
      rows.push(row);
    }

    const importBtn = section.querySelector("#dga_btn_dev_rb_import_json");
    if (importBtn) importBtn.disabled = true;
    try {
      const { error } = await client.from("dga_rulebooks").upsert(rows);
      if (error) throw error;
      if (jsonBox) jsonBox.value = "";
      if (gameId === getActiveGame()) await refreshRulebookManager();
      studioNotice("Imported " + rows.length + " rulebook section(s) into '" + gameId + "'.");
    } catch (err) {
      studioNotice("Rulebook JSON import failed: " + (err.message || String(err)));
    } finally {
      if (importBtn) importBtn.disabled = false;
    }
  }

  return {
    init: bindRulebookManagerControls,
    refresh: refreshRulebookManager,
    invalidate: invalidateRulebookManager
  };
})();
//=========This code for "Dev Studio Tab 3: Interactive Rulebook Manager Module"=========
