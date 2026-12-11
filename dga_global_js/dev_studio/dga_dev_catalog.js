//=========This code for "Dev Studio Tab 1: Catalog & Expansions Manager Module"=========
window.DGA_DevCatalog = (function () {
  let dgaIsCatalogNewMode = false;
  let dgaExpansionLoadVersion = 0;
  let dgaEditingExpansionId = null;

  const getActiveGame = () => window.DGA_DevStudio?.getActiveGame?.() || "global";
  const studioNotice = (msg) => window.DGA_DevStudio?.studioNotice?.(msg);
  const showNoticeModal = (opts) => window.DGA_DevStudio?.showNoticeModal?.(opts);
  const showConfirmModal = (opts) => window.DGA_DevStudio?.showConfirmModal?.(opts);

  function resetExpansionForm() {
    dgaEditingExpansionId = null;
    ["json_input", "id", "title_en", "title_ar", "cover_url", "meta_json"].forEach(function (name) {
      const input = document.getElementById("dga_dev_exp_" + name);
      if (input) input.value = "";
    });
    const id = document.getElementById("dga_dev_exp_id");
    if (id) id.disabled = false;
    const published = document.getElementById("dga_dev_exp_is_published");
    if (published) published.checked = true;
  }

  function invalidateExpansionsManager() {
    dgaExpansionLoadVersion++;
    resetExpansionForm();
    const fieldset = document.getElementById("dga_dev_exp_form");
    const list = document.getElementById("dga_dev_exp_list");
    if (fieldset) fieldset.disabled = true;
    if (list) list.textContent = "";
  }

  function bindExpansionsManager() {
    const panel = document.getElementById("dga_dev_tab_catalog_manager");
    if (!panel || document.getElementById("dga_dev_expansions_section")) return;
    const section = document.createElement("section");
    section.id = "dga_dev_expansions_section";
    section.style.cssText = "border-top:1px solid #475569;margin-top:20px;padding-top:14px;";
    section.innerHTML = `<h3>📦 Game Expansions Manager (dga_expansions)</h3>
      <p id="dga_dev_exp_context_notice"></p>
      <fieldset id="dga_dev_exp_form" disabled>
        <div class="dga_dev_exp_json_row">
        <textarea id="dga_dev_exp_json_input" class="dga_textarea_input" rows="2" placeholder="Paste expansion JSON here"></textarea>
        <button id="dga_btn_dev_exp_apply_json" type="button" class="dga_btn dga_btn_secondary">📥 Fill Expansion from JSON</button>
        </div>
        <div class="dga_dev_exp_columns"><div class="dga_dev_exp_column">
        <input id="dga_dev_exp_id" class="dga_text_input" type="text" placeholder="Expansion ID (e.g. dga_arkham_exp_dunwich)" />
        <label><input id="dga_dev_exp_is_published" type="checkbox" checked /> Published</label>
        <input id="dga_dev_exp_title_en" class="dga_text_input" type="text" placeholder="Expansion Title (English)" />
        </div><div class="dga_dev_exp_column">
        <input id="dga_dev_exp_title_ar" class="dga_text_input" type="text" placeholder="عنوان التوسعة بالعربية" dir="rtl" />
        <input id="dga_dev_exp_cover_url" class="dga_text_input" type="text" placeholder="Expansion Cover Image URL (optional)" />
        </div></div>
        <div class="dga_dev_exp_bottom_row">
        <textarea id="dga_dev_exp_meta_json" class="dga_textarea_input" rows="2" placeholder='Optional Rules Meta JSON (e.g. {"scenario_count": 8})'></textarea>
        <div class="dga_dev_exp_actions"><button id="dga_btn_dev_exp_reset" type="button" class="dga_btn dga_btn_secondary">Clear / New Expansion</button><button id="dga_btn_dev_exp_save" type="button" class="dga_btn dga_btn_primary">💾 Save Expansion</button></div>
        </div>
      </fieldset><h4>Saved Expansions</h4><div id="dga_dev_exp_list"></div>`;
    panel.appendChild(section);
    section.querySelector("#dga_btn_dev_exp_reset").addEventListener("click", resetExpansionForm);
    section.querySelector("#dga_btn_dev_exp_apply_json").addEventListener("click", function () {
      try {
        const data = JSON.parse(section.querySelector("#dga_dev_exp_json_input").value);
        if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Expected a JSON object.");
        if (data.game_id && data.game_id !== getActiveGame()) throw new Error("The JSON game_id does not match the selected game.");
        if (data.is_published != null && typeof data.is_published !== "boolean") throw new Error("is_published must be true or false.");
        if (dgaEditingExpansionId && data.expansion_id && data.expansion_id !== dgaEditingExpansionId) throw new Error("The expansion_id does not match the expansion being edited.");
        if (!dgaEditingExpansionId) section.querySelector("#dga_dev_exp_id").value = data.expansion_id ?? "";
        section.querySelector("#dga_dev_exp_title_en").value = data.title_en ?? "";
        section.querySelector("#dga_dev_exp_title_ar").value = data.title_ar ?? "";
        section.querySelector("#dga_dev_exp_cover_url").value = data.cover_image_url ?? "";
        section.querySelector("#dga_dev_exp_meta_json").value = data.expansion_rules_meta == null ? "" : JSON.stringify(data.expansion_rules_meta, null, 2);
        section.querySelector("#dga_dev_exp_is_published").checked = data.is_published ?? true;
      } catch (error) { studioNotice("Invalid expansion JSON: " + error.message); }
    });
    section.querySelector("#dga_btn_dev_exp_save").addEventListener("click", saveExpansion);
    refreshExpansionsManager();
  }

  async function refreshExpansionsManager() {
    const section = document.getElementById("dga_dev_expansions_section");
    if (!section) return;
    const version = ++dgaExpansionLoadVersion;
    const gameId = getActiveGame();
    const form = section.querySelector("#dga_dev_exp_form");
    const notice = section.querySelector("#dga_dev_exp_context_notice");
    const list = section.querySelector("#dga_dev_exp_list");
    resetExpansionForm();
    list.textContent = "";
    form.disabled = true;
    if (!gameId || gameId === "global" || dgaIsCatalogNewMode) {
      notice.textContent = "Select an existing saved game above to create or manage its expansions.";
      return;
    }
    const client = window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo() && window.DGA_Supabase.getClient();
    if (!client) { notice.textContent = "Connect to Supabase to manage expansions."; return; }
    notice.textContent = "Loading expansions for " + gameId + "…";
    try {
      const { data, error } = await client.from("dga_expansions").select("*").eq("game_id", gameId).order("title_en");
      if (version !== dgaExpansionLoadVersion || gameId !== getActiveGame() || dgaIsCatalogNewMode) return;
      if (error) throw error;
      form.disabled = false;
      notice.textContent = "Managing expansions for: " + gameId;
      if (!data || !data.length) { list.textContent = "No expansions for this game."; return; }
      data.forEach(function (row) {
        const item = document.createElement("div");
        item.style.cssText = "display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0;";
        const label = document.createElement("span");
        label.textContent = (row.title_en || row.expansion_id) + " (" + row.expansion_id + ")" + (row.is_published ? "" : " — Unpublished");
        const edit = document.createElement("button");
        edit.type = "button"; edit.className = "dga_btn dga_btn_secondary"; edit.textContent = "Edit";
        edit.addEventListener("click", function () {
          if (gameId !== getActiveGame() || dgaIsCatalogNewMode) return;
          resetExpansionForm(); dgaEditingExpansionId = row.expansion_id;
          section.querySelector("#dga_dev_exp_id").value = row.expansion_id;
          section.querySelector("#dga_dev_exp_id").disabled = true;
          section.querySelector("#dga_dev_exp_title_en").value = row.title_en || "";
          section.querySelector("#dga_dev_exp_title_ar").value = row.title_ar || "";
          section.querySelector("#dga_dev_exp_cover_url").value = row.cover_image_url || "";
          section.querySelector("#dga_dev_exp_meta_json").value = row.expansion_rules_meta == null ? "" : JSON.stringify(row.expansion_rules_meta, null, 2);
          section.querySelector("#dga_dev_exp_is_published").checked = row.is_published !== false;
        });
        const remove = document.createElement("button");
        remove.type = "button"; remove.className = "dga_btn dga_btn_danger"; remove.textContent = "Delete";
        remove.addEventListener("click", function () { deleteExpansion(gameId, row.expansion_id); });
        item.append(label, edit, remove); list.appendChild(item);
      });
    } catch (error) {
      if (version === dgaExpansionLoadVersion) notice.textContent = "Could not load expansions: " + (error.message || String(error));
    }
  }

  async function saveExpansion() {
    const section = document.getElementById("dga_dev_expansions_section");
    const gameId = getActiveGame();
    if (!section || !gameId || gameId === "global" || dgaIsCatalogNewMode) return;
    const client = window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo() && window.DGA_Supabase.getClient();
    if (!client) { studioNotice("Connect to Supabase to save an expansion."); return; }
    const expansionId = section.querySelector("#dga_dev_exp_id").value.trim();
    if (!expansionId || (dgaEditingExpansionId && expansionId !== dgaEditingExpansionId)) { studioNotice("Enter a valid expansion ID."); return; }
    let meta = {};
    try {
      const text = section.querySelector("#dga_dev_exp_meta_json").value.trim();
      if (text) meta = JSON.parse(text) ?? {};
    } catch (error) { studioNotice("Invalid rules meta JSON: " + error.message); return; }
    const payload = {
      expansion_id: expansionId, game_id: gameId,
      title_en: section.querySelector("#dga_dev_exp_title_en").value.trim(),
      title_ar: section.querySelector("#dga_dev_exp_title_ar").value.trim(),
      cover_image_url: section.querySelector("#dga_dev_exp_cover_url").value.trim() || null,
      expansion_rules_meta: meta, is_published: section.querySelector("#dga_dev_exp_is_published").checked
    };
    if (!payload.title_en || !payload.title_ar) { studioNotice("Enter both English and Arabic expansion titles."); return; }
    const button = section.querySelector("#dga_btn_dev_exp_save");
    button.disabled = true;
    try {
      const existing = await client.from("dga_expansions").select("game_id").eq("expansion_id", expansionId).maybeSingle();
      if (existing.error) throw existing.error;
      if (gameId !== getActiveGame() || dgaIsCatalogNewMode) return;
      if (existing.data && (!dgaEditingExpansionId || existing.data.game_id !== gameId)) throw new Error("This expansion ID already exists. Select an expansion from this game's list to edit it.");
      if (dgaEditingExpansionId && !existing.data) throw new Error("This expansion no longer exists. Refresh the list.");
      const { error } = await client.from("dga_expansions").upsert(payload);
      if (error) throw error;
      if (gameId === getActiveGame()) await refreshExpansionsManager();
    } catch (error) { studioNotice("Could not save expansion: " + (error.message || String(error))); }
    finally { button.disabled = false; }
  }

  async function deleteExpansion(gameId, expansionId) {
    if (gameId !== getActiveGame() || dgaIsCatalogNewMode) return;
    if (!await showConfirmModal({title:"Delete expansion?",what:"Delete expansion '"+expansionId+"'? Linked data may also be deleted if relationships cascade.",where:"1. Catalog & Expansions → Game Expansions Manager. This cannot be undone.",confirmLabel:"Delete Expansion"})) return;
    if (gameId !== getActiveGame() || dgaIsCatalogNewMode) return;
    const client = window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo() && window.DGA_Supabase.getClient();
    if (!client) { studioNotice("Connect to Supabase to delete an expansion."); return; }
    try {
      const { data, error } = await client.from("dga_expansions").delete().eq("expansion_id", expansionId).eq("game_id", gameId).select("expansion_id");
      if (error && error.code === "23503") { studioNotice("This expansion cannot be deleted because it is linked to other records, such as game elements or rules."); return; }
      if (error) throw error;
      if (!data || !data.length) throw new Error("No expansion was deleted. Check permissions and whether it still exists.");
      if (gameId === getActiveGame()) await refreshExpansionsManager();
    } catch (error) { studioNotice("Could not delete expansion: " + (error.message || String(error))); }
  }

  function bindCatalogManagerControls() {
    try { window.DGA_DevCoverStudio?.init?.(); }
    catch (error) { console.error("Dev Studio: Cover Studio initialization failed:", error); }
    bindExpansionsManager();
    const catalogPanel = document.getElementById("dga_dev_tab_catalog_manager");
    if (catalogPanel && !document.getElementById("dga_dev_cat_json_import_wrap")) {
      const wrap = document.createElement("div");
      wrap.id = "dga_dev_cat_json_import_wrap";
      wrap.style.cssText = "margin:8px 0;display:flex;flex-direction:column;align-items:flex-start;gap:6px;";
      wrap.innerHTML = '<textarea id="dga_dev_cat_json_import_input" rows="3" class="dga_text_input" placeholder="Paste catalog JSON payload here to auto-fill all fields..." style="width:100%;font-family:monospace;font-size:11px;resize:vertical;"></textarea>' +
        '<div style="display:flex;align-items:center;gap:6px;"><button id="dga_btn_dev_cat_apply_json" type="button" class="dga_btn dga_btn_secondary" style="font-size:12px;padding:6px 12px;">📥 Populate Fields from JSON</button>' +
        '<button id="dga_btn_dev_cat_json_help" type="button" class="dga_btn dga_btn_secondary" aria-label="Catalog JSON format help" style="border-radius:50%;width:30px;height:30px;padding:0;">?</button></div>';
      const header = catalogPanel.querySelector(".dga_dev_cat_header_bar");
      if (header) header.after(wrap);
      else catalogPanel.prepend(wrap);

      const button = wrap.querySelector("#dga_btn_dev_cat_apply_json");
      let helpModal = document.getElementById("dga_dev_cat_json_help_modal");
      if (!helpModal) {
        helpModal = document.createElement("div");
        helpModal.id = "dga_dev_cat_json_help_modal";
        helpModal.className = "dga_modal_backdrop dga_hidden";
        helpModal.style.zIndex = "11000";
        helpModal.setAttribute("role", "dialog");
        helpModal.setAttribute("aria-modal", "true");
        helpModal.setAttribute("aria-labelledby", "dga_cat_json_help_title");
        helpModal.innerHTML = '<div class="dga_modal_window dga_dev_guide_window"><div class="dga_modal_header"><h2 id="dga_cat_json_help_title">Catalog JSON Format</h2><button type="button" class="dga_btn dga_btn_danger" id="dga_btn_close_cat_json_help" aria-label="Close">X</button></div>' +
          '<div class="dga_dev_guide_content" style="padding:14px;"><p>Paste a catalog JSON object and click Populate Fields from JSON to fill the form. Click Save to Catalog to commit it to Supabase.</p><textarea id="dga_cat_json_help_template" class="dga_textarea_input" rows="19" readonly aria-label="Copyable catalog JSON template" style="width:100%;box-sizing:border-box;font-family:monospace;font-size:12px;background:#06090e;color:#e2e8f0;"></textarea></div></div>';
        document.body.appendChild(helpModal);
        helpModal.querySelector("#dga_cat_json_help_template").value = JSON.stringify({
          game_id: "dga_game", is_published: true, supports_campaign: false,
          title_en: "Game title", title_ar: "عنوان اللعبة", description_en: "Game description", description_ar: "وصف اللعبة",
          //=========This code for "Default optional cover and manifest paths to empty strings in template"=========
          cover_image_url: "", manifest_path: "",
          //=========This code for "Default optional cover and manifest paths to empty strings in template"=========
          game_mode: "coop", ai_tier_type: "local_rules", host_credit_cost: 0, min_players: 1, max_players: 4
        }, null, 2);
        helpModal.querySelector("#dga_btn_close_cat_json_help").addEventListener("click", function () { helpModal.classList.add("dga_hidden"); });
        helpModal.addEventListener("pointerdown", function (event) { if (event.target === helpModal) helpModal.classList.add("dga_hidden"); });
      }
      wrap.querySelector("#dga_btn_dev_cat_json_help").addEventListener("click", function () { helpModal.classList.remove("dga_hidden"); });
      button.addEventListener("click", function () {
        let payload;
        try {
          payload = JSON.parse(wrap.querySelector("#dga_dev_cat_json_import_input").value);
          if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error("Expected a JSON object.");
          if (typeof payload.game_id !== "string" || !payload.game_id.trim()) throw new Error("A game_id is required.");
          for (const key of ["is_published", "supports_campaign"]) {
            if (payload[key] != null && typeof payload[key] !== "boolean") throw new Error(key + " must be true or false.");
          }
        } catch (error) {
          studioNotice("Unable to populate catalog fields: " + error.message);
          return;
        }
        let gameId = payload.game_id.trim().toLowerCase();
        if (!gameId.startsWith("dga_")) gameId = "dga_" + gameId;
        const gameIdInput = document.getElementById("dga_dev_cat_game_id");
        if (!dgaIsCatalogNewMode && gameIdInput && gameIdInput.value !== gameId) {
          const pasted = wrap.querySelector("#dga_dev_cat_json_import_input").value;
          showNoticeModal({title:"Catalog game ID mismatch",what:"The JSON game ID does not match the game being edited.",where:"1. Catalog & Expansions → select the matching Target Game, or register a new game and populate the form.",fixLabel:"⚡ Switch to Register New & Populate",onFix:()=>{resetCatalogForm();wrap.querySelector("#dga_dev_cat_json_import_input").value=pasted;button.click();}});
          return;
        }
        if (gameIdInput) {
          gameIdInput.value = gameId;
          gameIdInput.disabled = !dgaIsCatalogNewMode;
        }
        const fields = {
          title_en: "title_en", title_ar: "title_ar", description_en: "desc_en", description_ar: "desc_ar",
          cover_image_url: "cover_url", manifest_path: "manifest_path",
          game_mode: "game_mode", ai_tier_type: "ai_tier", host_credit_cost: "host_credits",
          min_players: "min_players", max_players: "max_players"
        };
        const defaults = { game_mode: "coop", ai_tier_type: "local_rules", host_credit_cost: 0, min_players: 1, max_players: 4 };
        Object.entries(fields).forEach(function ([key, suffix]) {
          const input = document.getElementById("dga_dev_cat_" + suffix);
          if (input) input.value = payload[key] ?? defaults[key] ?? "";
        });
        const published = document.getElementById("dga_dev_cat_is_published");
        const campaign = document.getElementById("dga_dev_cat_supports_campaign");
        if (published) published.checked = payload.is_published ?? true;
        if (campaign) campaign.checked = payload.supports_campaign ?? false;
        const badge = document.getElementById("dga_dev_cat_active_badge");
        if (badge) badge.textContent = "Loaded JSON: " + gameId;
        button.textContent = "✅ Fields Populated";
        clearTimeout(button.dgaResetTimer);
        button.dgaResetTimer = setTimeout(function () { button.textContent = "📥 Populate Fields from JSON"; }, 1500);
      });
    }
    const saveBtn = document.getElementById("dga_btn_dev_save_catalog");
    const newBtn = document.getElementById("dga_btn_dev_catalog_new");
    const deleteBtn = document.getElementById("dga_btn_dev_delete_catalog");
    if (deleteBtn) deleteBtn.addEventListener("click", deleteCatalogRecord);
    const helpBtn = document.getElementById("dga_btn_dev_catalog_help");
    const guideModal = document.getElementById("dga_dev_catalog_guide_modal");
    const closeGuideBtn = document.getElementById("dga_btn_close_catalog_guide");
    const viewJsonBtn = document.getElementById("dga_btn_dev_catalog_view_json");
    const jsonModal = document.getElementById("dga_dev_catalog_json_modal");
    const closeJsonBtn = document.getElementById("dga_btn_close_catalog_json");
    const dismissJsonBtn = document.getElementById("dga_btn_dismiss_catalog_json");
    const copyJsonBtn = document.getElementById("dga_btn_copy_catalog_json");

    if (saveBtn) {
      saveBtn.addEventListener("click", saveCatalogRecord);
    }

    if (newBtn) {
      newBtn.addEventListener("click", function () {
        const selector = document.getElementById("dga_dev_select_game");
        if (selector) selector.value = "global";
        window.DGA_DevStudio?.setStudioGameContext?.("global");
      });
    }

    if (helpBtn && guideModal) {
      helpBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        guideModal.classList.remove("dga_hidden");
      });
    }

    if (closeGuideBtn && guideModal) {
      closeGuideBtn.addEventListener("click", function () {
        guideModal.classList.add("dga_hidden");
      });
    }

    if (guideModal) {
      guideModal.addEventListener("pointerdown", function (e) {
        if (e.target === guideModal) {
          guideModal.classList.add("dga_hidden");
        }
      });
    }

    if (viewJsonBtn) {
      viewJsonBtn.addEventListener("click", openCatalogJsonModal);
    }

    if (closeJsonBtn && jsonModal) {
      closeJsonBtn.addEventListener("click", function () {
        jsonModal.classList.add("dga_hidden");
      });
    }

    if (dismissJsonBtn && jsonModal) {
      dismissJsonBtn.addEventListener("click", function () {
        jsonModal.classList.add("dga_hidden");
      });
    }

    if (jsonModal) {
      jsonModal.addEventListener("pointerdown", function (e) {
        if (e.target === jsonModal) {
          jsonModal.classList.add("dga_hidden");
        }
      });
    }

    if (copyJsonBtn) {
      copyJsonBtn.addEventListener("click", function () {
        const txtArea = document.getElementById("dga_dev_catalog_json_textarea");
        if (txtArea && txtArea.value) {
          navigator.clipboard.writeText(txtArea.value).then(function () {
            const originalText = copyJsonBtn.textContent;
            copyJsonBtn.textContent = "✅ Copied!";
            setTimeout(function () { copyJsonBtn.textContent = originalText; }, 1800);
          }).catch(function () {
            txtArea.select();
            document.execCommand("copy");
            copyJsonBtn.textContent = "✅ Copied!";
            setTimeout(function () { copyJsonBtn.textContent = "📋 Copy JSON"; }, 1800);
          });
        }
      });
    }
  }

  function openCatalogJsonModal() {
    const jsonModal = document.getElementById("dga_dev_catalog_json_modal");
    const jsonTextarea = document.getElementById("dga_dev_catalog_json_textarea");
    const jsonTitle = document.getElementById("dga_dev_catalog_json_title");
    if (!jsonModal || !jsonTextarea) return;

    const gameIdInp = document.getElementById("dga_dev_cat_game_id");
    let rawGameId = (gameIdInp ? gameIdInp.value : "").trim().toLowerCase();
    if (!rawGameId || rawGameId === "dga_") rawGameId = getActiveGame() || "dga_game";
    if (!rawGameId.startsWith("dga_")) rawGameId = "dga_" + rawGameId;

    const isPubChk = document.getElementById("dga_dev_cat_is_published");
    const campChk = document.getElementById("dga_dev_cat_supports_campaign");
    const titleEnInp = document.getElementById("dga_dev_cat_title_en");
    const titleArInp = document.getElementById("dga_dev_cat_title_ar");
    const descEnInp = document.getElementById("dga_dev_cat_desc_en");
    const descArInp = document.getElementById("dga_dev_cat_desc_ar");
    const coverUrlInp = document.getElementById("dga_dev_cat_cover_url");
    const manifestInp = document.getElementById("dga_dev_cat_manifest_path");
    const modeSel = document.getElementById("dga_dev_cat_game_mode");
    const aiSel = document.getElementById("dga_dev_cat_ai_tier");
    const costInp = document.getElementById("dga_dev_cat_host_credits");
    const minInp = document.getElementById("dga_dev_cat_min_players");
    const maxInp = document.getElementById("dga_dev_cat_max_players");

    //=========This code for "Preserve blank cover_image_url and manifest_path as empty strings in Catalog JSON preview"=========
    const manifestPath = manifestInp ? manifestInp.value.trim() : "";
    const coverImageUrl = coverUrlInp ? coverUrlInp.value.trim() : "";
    //=========This code for "Preserve blank cover_image_url and manifest_path as empty strings in Catalog JSON preview"=========

    const payload = {
      game_id: rawGameId,
      is_published: isPubChk ? isPubChk.checked : true,
      supports_campaign: campChk ? campChk.checked : false,
      title_en: (titleEnInp ? titleEnInp.value : "").trim() || rawGameId,
      title_ar: (titleArInp ? titleArInp.value : "").trim() || (titleEnInp ? titleEnInp.value : "").trim() || rawGameId,
      description_en: (descEnInp ? descEnInp.value : "").trim(),
      description_ar: (descArInp ? descArInp.value : "").trim(),
      cover_image_url: coverImageUrl,
      manifest_path: manifestPath,
      game_mode: (modeSel ? modeSel.value : "coop"),
      ai_tier_type: (aiSel ? aiSel.value : "local_rules"),
      host_credit_cost: parseInt(costInp?.value || "0", 10) || 0,
      min_players: parseInt(minInp?.value || "1", 10) || 1,
      max_players: parseInt(maxInp?.value || "4", 10) || 4
    };

    if (jsonTitle) {
      jsonTitle.textContent = "Catalog Record JSON Payload (" + rawGameId + ")";
    }

    jsonTextarea.value = JSON.stringify(payload, null, 2);
    jsonModal.classList.remove("dga_hidden");
  }

  async function updateCatalogManagerContext() {
    const badge = document.getElementById("dga_dev_cat_active_badge");
    const heading = document.getElementById("dga_dev_cat_heading");
    const activeGame = getActiveGame();

    if (activeGame === "global") {
      await loadCatalogManagerForActiveGame();
    } else {
      if (badge) badge.textContent = "Active: " + activeGame;
      if (heading) heading.textContent = "Edit Catalog: " + activeGame;
      await loadCatalogManagerForActiveGame();
    }
    refreshExpansionsManager();
  }

  function resetCatalogForm() {
    dgaIsCatalogNewMode = true;
    window.DGA_DevStudio?.setActiveGame?.("global");
    const selector = document.getElementById("dga_dev_select_game");
    const jsonInput = document.getElementById("dga_dev_cat_json_import_input");
    const applyButton = document.getElementById("dga_btn_dev_cat_apply_json");
    const deleteButton = document.getElementById("dga_btn_dev_delete_catalog");
    if (selector) selector.value = "global";
    if (jsonInput) jsonInput.value = "";
    if (applyButton) {
      clearTimeout(applyButton.dgaResetTimer);
      applyButton.textContent = "📥 Populate Fields from JSON";
    }
    if (deleteButton) deleteButton.disabled = true;
    refreshExpansionsManager();
    const gameIdInp = document.getElementById("dga_dev_cat_game_id");
    const isPubChk = document.getElementById("dga_dev_cat_is_published");
    const campChk = document.getElementById("dga_dev_cat_supports_campaign");
    const titleEnInp = document.getElementById("dga_dev_cat_title_en");
    const titleArInp = document.getElementById("dga_dev_cat_title_ar");
    const descEnInp = document.getElementById("dga_dev_cat_desc_en");
    const descArInp = document.getElementById("dga_dev_cat_desc_ar");
    const coverUrlInp = document.getElementById("dga_dev_cat_cover_url");
    const manifestInp = document.getElementById("dga_dev_cat_manifest_path");
    const modeSel = document.getElementById("dga_dev_cat_game_mode");
    const aiSel = document.getElementById("dga_dev_cat_ai_tier");
    const costInp = document.getElementById("dga_dev_cat_host_credits");
    const minInp = document.getElementById("dga_dev_cat_min_players");
    const maxInp = document.getElementById("dga_dev_cat_max_players");

    const badge = document.getElementById("dga_dev_cat_active_badge");
    const heading = document.getElementById("dga_dev_cat_heading");

    if (gameIdInp) {
      gameIdInp.value = "dga_";
      gameIdInp.disabled = false;
      gameIdInp.focus();
    }
    if (isPubChk) isPubChk.checked = true;
    if (campChk) campChk.checked = false;
    if (titleEnInp) titleEnInp.value = "";
    if (titleArInp) titleArInp.value = "";
    if (descEnInp) descEnInp.value = "";
    if (descArInp) descArInp.value = "";
    if (coverUrlInp) coverUrlInp.value = "";
    window.DGA_DevCoverStudio?.loadCoverConfig?.(null, "");
    if (manifestInp) manifestInp.value = "";
    if (modeSel) modeSel.value = "coop";
    if (aiSel) aiSel.value = "local_rules";
    if (costInp) costInp.value = "0";
    if (minInp) minInp.value = "1";
    if (maxInp) maxInp.value = "4";

    if (badge) badge.textContent = "Mode: Register New Game";
    if (heading) heading.textContent = "Register New Board Game";
  }

  async function loadCatalogManagerForActiveGame() {
    const targetGameId = getActiveGame();
    if (!targetGameId || targetGameId === "global") {
      resetCatalogForm();
      const badge = document.getElementById("dga_dev_cat_active_badge");
      const heading = document.getElementById("dga_dev_cat_heading");
      if (badge) badge.textContent = "Scope: Global (Register New)";
      if (heading) heading.textContent = "Register New Board Game";
      return;
    }

    dgaIsCatalogNewMode = false;
    const jsonInput = document.getElementById("dga_dev_cat_json_import_input");
    const deleteButton = document.getElementById("dga_btn_dev_delete_catalog");
    if (jsonInput) jsonInput.value = "";
    if (deleteButton) deleteButton.disabled = true;
    let record = null;

    if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
      try {
        const client = window.DGA_Supabase.getClient();
        const { data, error } = await client
          .from("dga_games_catalog")
          .select("*")
          .eq("game_id", targetGameId)
          .single();

        if (!error && data) {
          record = data;
        }
      } catch (err) {
        console.warn("Dev Studio: Failed to load game catalog record from DB:", err);
      }
    }

    if (!record && window.DGA_Lobby && typeof window.DGA_Lobby.getCatalogGames === "function") {
      const lobbyGames = window.DGA_Lobby.getCatalogGames();
      record = lobbyGames.find((g) => g.game_id === targetGameId) || null;
    }

    if (!record || getActiveGame() !== targetGameId || dgaIsCatalogNewMode) return;

    const gameIdInp = document.getElementById("dga_dev_cat_game_id");
    const isPubChk = document.getElementById("dga_dev_cat_is_published");
    const campChk = document.getElementById("dga_dev_cat_supports_campaign");
    const titleEnInp = document.getElementById("dga_dev_cat_title_en");
    const titleArInp = document.getElementById("dga_dev_cat_title_ar");
    const descEnInp = document.getElementById("dga_dev_cat_desc_en");
    const descArInp = document.getElementById("dga_dev_cat_desc_ar");
    const coverUrlInp = document.getElementById("dga_dev_cat_cover_url");
    const manifestInp = document.getElementById("dga_dev_cat_manifest_path");
    const modeSel = document.getElementById("dga_dev_cat_game_mode");
    const aiSel = document.getElementById("dga_dev_cat_ai_tier");
    const costInp = document.getElementById("dga_dev_cat_host_credits");
    const minInp = document.getElementById("dga_dev_cat_min_players");
    const maxInp = document.getElementById("dga_dev_cat_max_players");

    const badge = document.getElementById("dga_dev_cat_active_badge");
    const heading = document.getElementById("dga_dev_cat_heading");

    if (gameIdInp) {
      gameIdInp.value = record.game_id || "";
      gameIdInp.disabled = true;
    }
    if (isPubChk) isPubChk.checked = record.is_published !== false;
    if (campChk) campChk.checked = !!record.supports_campaign;
    if (titleEnInp) titleEnInp.value = record.title_en || "";
    if (titleArInp) titleArInp.value = record.title_ar || "";
    if (descEnInp) descEnInp.value = record.description_en || "";
    if (descArInp) descArInp.value = record.description_ar || "";
    if (coverUrlInp) coverUrlInp.value = record.cover_image_url || "";
    let coverConfig = window.DGA_CardRenderer?.getTemplateById?.(targetGameId + "_cover_tpl")?.layer_stack_config || null;
    if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
      try {
        const result = await window.DGA_Supabase.getClient().from("dga_card_templates").select("layer_stack_config").eq("game_id", targetGameId).eq("template_id", targetGameId + "_cover_tpl").maybeSingle();
        if (result.error) throw result.error;
        if (result.data?.layer_stack_config) coverConfig = result.data.layer_stack_config;
      } catch (error) { console.warn("Dev Studio: Cover template load failed:", error); }
    }
    if (getActiveGame() !== targetGameId || dgaIsCatalogNewMode) return;
    if (!coverConfig) coverConfig = record.table_layout_config?.__cover_studio || null;
    window.DGA_DevCoverStudio?.loadCoverConfig?.(coverConfig, record.cover_image_url || "");
    if (manifestInp) manifestInp.value = record.manifest_path || "";
    if (modeSel) modeSel.value = record.game_mode || "coop";
    if (aiSel) aiSel.value = record.ai_tier_type || "local_rules";
    if (costInp) costInp.value = record.host_credit_cost != null ? record.host_credit_cost : 0;
    if (minInp) minInp.value = record.min_players || 1;
    if (maxInp) maxInp.value = record.max_players || 4;

    if (badge) badge.textContent = "Active: " + record.game_id;
    if (heading) heading.textContent = "Edit Catalog: " + (record.title_en || record.game_id);
    if (deleteButton) deleteButton.disabled = false;
  }

  async function deleteCatalogRecord() {
    const gameId = getActiveGame();
    if (!gameId || gameId === "global" || dgaIsCatalogNewMode) return;
    if (!window.DGA_Supabase || window.DGA_Supabase.isOfflineDemo() || !window.DGA_Supabase.getClient()) {
      studioNotice("Catalog deletion requires an active Supabase connection.");
      return;
    }
    if (!await showConfirmModal({title:"Delete catalog game?",what:"Delete '"+gameId+"'? Linked records may also be deleted if database relationships cascade.",where:"1. Catalog & Expansions → Delete Catalog. This cannot be undone; unpublishing can preserve linked data.",confirmLabel:"Delete Catalog"})) return;
    if (gameId !== getActiveGame() || dgaIsCatalogNewMode) return;
    const button = document.getElementById("dga_btn_dev_delete_catalog");
    if (button) button.disabled = true;
    let action = "deleted";
    try {
      const client = window.DGA_Supabase.getClient();
      const result = await client.from("dga_games_catalog").delete().eq("game_id", gameId).select("game_id");
      if (result.error && result.error.code === "23503") {
        if (!await showConfirmModal({tone:"warning",title:"Unpublish instead?",what:"This game has linked data and cannot be deleted. Unpublishing hides it from the lobby while preserving linked data.",where:"1. Catalog & Expansions → Published. You can publish it again later.",confirmLabel:"Unpublish Game"})) return;
        const unpublished = await client.from("dga_games_catalog").update({ is_published: false }).eq("game_id", gameId).select("game_id");
        if (unpublished.error) throw unpublished.error;
        if (!unpublished.data || unpublished.data.length === 0) throw new Error("No catalog row was updated. Check permissions and whether the game still exists.");
        action = "unpublished";
      } else {
        if (result.error) throw result.error;
        if (!result.data || result.data.length === 0) throw new Error("No catalog row was deleted. Check permissions and whether the game still exists.");
      }
      window.DGA_Utilities?.pushActionLog({
        en: "Dev Studio: " + action + " game catalog record (" + gameId + ").",
        ar: "استوديو المطور: تم تحديث سجل اللعبة (" + gameId + ")."
      });
      if (window.DGA_Lobby && typeof window.DGA_Lobby.loadCatalogAndRoomsFromServer === "function") {
        await window.DGA_Lobby.loadCatalogAndRoomsFromServer();
      }
      await window.DGA_DevStudio?.populateMasterGameSelector?.(true);
      studioNotice("Catalog game '" + gameId + "' was " + action + ".");
    } catch (error) {
      studioNotice("Catalog " + action + " failed: " + (error.message || String(error)));
    } finally {
      if (button) button.disabled = getActiveGame() === "global" || dgaIsCatalogNewMode;
    }
  }

  async function saveCatalogRecord() {
    const gameIdInp = document.getElementById("dga_dev_cat_game_id");
    let rawGameId = (gameIdInp ? gameIdInp.value : "").trim().toLowerCase();

    if (!rawGameId || rawGameId === "dga_") {
      studioNotice("Please provide a valid Game ID starting with 'dga_' (e.g. dga_arkham).");
      return;
    }
    if (!rawGameId.startsWith("dga_")) {
      rawGameId = "dga_" + rawGameId;
    }

    const isPubChk = document.getElementById("dga_dev_cat_is_published");
    const campChk = document.getElementById("dga_dev_cat_supports_campaign");
    const titleEnInp = document.getElementById("dga_dev_cat_title_en");
    const titleArInp = document.getElementById("dga_dev_cat_title_ar");
    const descEnInp = document.getElementById("dga_dev_cat_desc_en");
    const descArInp = document.getElementById("dga_dev_cat_desc_ar");
    const coverUrlInp = document.getElementById("dga_dev_cat_cover_url");
    const manifestInp = document.getElementById("dga_dev_cat_manifest_path");
    const modeSel = document.getElementById("dga_dev_cat_game_mode");
    const aiSel = document.getElementById("dga_dev_cat_ai_tier");
    const costInp = document.getElementById("dga_dev_cat_host_credits");
    const minInp = document.getElementById("dga_dev_cat_min_players");
    const maxInp = document.getElementById("dga_dev_cat_max_players");

    //=========This code for "Save blank cover_image_url and manifest_path as empty strings to satisfy NOT NULL constraints"=========
    const manifestPath = manifestInp ? manifestInp.value.trim() : "";
    const coverImageUrl = coverUrlInp ? coverUrlInp.value.trim() : "";
    //=========This code for "Save blank cover_image_url and manifest_path as empty strings to satisfy NOT NULL constraints"=========

    const payload = {
      game_id: rawGameId,
      is_published: isPubChk ? isPubChk.checked : true,
      supports_campaign: campChk ? campChk.checked : false,
      title_en: (titleEnInp ? titleEnInp.value : "").trim() || rawGameId,
      title_ar: (titleArInp ? titleArInp.value : "").trim() || (titleEnInp ? titleEnInp.value : "").trim() || rawGameId,
      description_en: (descEnInp ? descEnInp.value : "").trim(),
      description_ar: (descArInp ? descArInp.value : "").trim(),
      cover_image_url: coverImageUrl,
      manifest_path: manifestPath,
      default_table_theme: "simple",
      game_mode: (modeSel ? modeSel.value : "coop"),
      ai_tier_type: (aiSel ? aiSel.value : "local_rules"),
      host_credit_cost: parseInt(costInp?.value || "0", 10) || 0,
      min_players: parseInt(minInp?.value || "1", 10) || 1,
      max_players: parseInt(maxInp?.value || "4", 10) || 4
    };

    let saved = false;

    if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
      try {
        const client = window.DGA_Supabase.getClient();
        const existing = await client.from("dga_games_catalog").select("table_layout_config").eq("game_id", rawGameId).maybeSingle();
        if (existing.error) throw existing.error;
        if (existing.data?.table_layout_config && Object.hasOwn(existing.data.table_layout_config, "__cover_studio")) {
          const cleanedLayout = { ...existing.data.table_layout_config };
          delete cleanedLayout.__cover_studio;
          payload.table_layout_config = cleanedLayout;
        }
        const coverId = rawGameId + "_cover_tpl";
        const existingTemplate = await client.from("dga_card_templates").select("game_id").eq("template_id", coverId).maybeSingle();
        if (existingTemplate.error) throw existingTemplate.error;
        if (existingTemplate.data && existingTemplate.data.game_id !== rawGameId) throw new Error("Cover template ID belongs to another game.");
        const { error } = await client.from("dga_games_catalog").upsert(payload);
        if (error) {
          studioNotice("Supabase Catalog Save Error: " + error.message);
          return;
        }
        if (!existingTemplate.data) {
          const starterConfig = window.DGA_DevCoverStudio?.getCoverConfig?.() || { shape: "rounded_rect", base_color: "#101827", border_radius: 0, base_image_url: "", layers: [], text_zones: {} };
          const template = { template_id: coverId, game_id: rawGameId, card_type_name: "cover", canvas_width: 600, canvas_height: 800, back_image_url: "", layer_stack_config: starterConfig, text_zones_config: {} };
          const result = await client.from("dga_card_templates").upsert(template);
          if (result.error) throw new Error("Catalog saved, but starter cover template creation failed: " + result.error.message);
          window.DGA_CardRenderer?.registerTemplate?.(template);
        }
        saved = true;
      } catch (err) {
        studioNotice("Supabase Error: " + err.message);
        return;
      }
    } else {
      saved = true;
    }

    if (saved) {
      if (window.DGA_Utilities) {
        window.DGA_Utilities.pushActionLog({
          en: "Dev Studio: Saved game catalog record (" + rawGameId + ").",
          ar: "استوديو المطور: تم حفظ بيانات اللعبة في الكتالوج (" + rawGameId + ")."
        });
      }
      if (window.DGA_Lobby && typeof window.DGA_Lobby.loadCatalogAndRoomsFromServer === "function") {
        await window.DGA_Lobby.loadCatalogAndRoomsFromServer();
      }
      await window.DGA_DevStudio?.populateMasterGameSelector?.();
      refreshExpansionsManager();
      studioNotice("Game Catalog successfully saved for '" + rawGameId + "'!");
    }
  }

  return {
    init: bindCatalogManagerControls,
    updateContext: updateCatalogManagerContext,
    loadForActiveGame: loadCatalogManagerForActiveGame,
    resetForm: resetCatalogForm,
    isNewMode: () => dgaIsCatalogNewMode,
    refreshExpansions: refreshExpansionsManager,
    invalidateExpansions: invalidateExpansionsManager
  };
})();
//=========This code for "Dev Studio Tab 1: Catalog & Expansions Manager Module"=========
