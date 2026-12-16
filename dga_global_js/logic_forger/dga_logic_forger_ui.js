//=========This code for "DGA Logic Forger: Hybrid Visual + Code Rule Builder, HUD Bindings & Help Guide"=========
window.DGA_LogicForgerUI = (function () {
  "use strict";

  const dataApi = () => window.DGA_LogicForgerData;
  const st = () => dataApi().getState();
  //=========This code for "Track collapsed rule IDs in Logic Forger UI"=========
  const collapsedRuleIds = new Set();
  //=========This code for "Track collapsed rule IDs in Logic Forger UI"=========

  const TRIGGER_OPTIONS = [
    { value: "on_game_start", label: "🚀 On Game Start" },
    { value: "on_hand_card_click", label: "🃏 On Card Clicked in Hand" },
    { value: "on_container_click", label: "📦 On Table Container / Pile Clicked" },
    { value: "on_button_click", label: "🔘 On HUD / Forged Button Clicked" },
    { value: "on_widget_change", label: "🎛️ On Widget Value Changed" },
    { value: "on_var_changed", label: "🔢 On Variable Changed" },
    { value: "on_container_empty", label: "📭 On Deck / Container Empty" },
    //=========This code for "Add on_radial_action trigger option to Logic Forger WHEN dropdown"=========
    { value: "on_radial_action", label: "⚡ On Radial Menu Action" },
    //=========This code for "Add on_radial_action trigger option to Logic Forger WHEN dropdown"=========
    //=========This code for "Add on_element_hold trigger option to Logic Forger WHEN dropdown"=========
    { value: "on_element_hold", label: "⏳ On Element / Card Held (450ms)" },
    //=========This code for "Add on_choice_selected & on_dice_rolled Trigger Options to Logic Forger"=========
    { value: "on_choice_selected", label: "🎯 On Player Choice Selected" },
    { value: "on_dice_rolled", label: "🎲 On Dice Rolled" }
    //=========This code for "Add on_choice_selected & on_dice_rolled Trigger Options to Logic Forger"=========
    //=========This code for "Add on_element_hold trigger option to Logic Forger WHEN dropdown"=========
  ];

  const ACTION_OPTIONS = [
    { value: "code_exec", label: "⌨️ Custom Code Block (JS Statements)" },
    { value: "shuffle", label: "🔀 Shuffle Deck / Bag" },
    { value: "deal_to_seats", label: "🎴 Deal Cards to All Seats" },
    { value: "draw_top", label: "⬆️ Draw Top Card" },
    { value: "move_instance", label: "➡️ Move Card to Container" },
    { value: "discard_lower_cards", label: "🗑️ Discard Lower Value Cards" },
    { value: "set_var", label: "🔢 Modify Game / Seat Variable" },
    { value: "set_all_seats_var", label: "👥 Set Variable for All Seats" },
    { value: "set_widget", label: "🎛️ Update HUD Widget" },
    { value: "refresh_component", label: "🎨 Refresh Forged Component / Mat" },
    //=========This code for "Add Transform / Move / Flip Element Action Option"=========
    { value: "transform_element", label: "🔄 Transform / Move / Flip Element" },
    //=========This code for "Add Transform / Move / Flip Element Action Option"=========
    { value: "show_banner", label: "📢 Show Stage Banner" },
    //=========This code for "Add Open Game Rulebook Action Option"=========
    { value: "open_rulebook", label: "📖 Open Game Rulebook" },
    //=========This code for "Add Open Game Rulebook Action Option"=========
    //=========This code for "Add Stage Message, Interactive Team Prompt, and Cinematic Banner Action Options"=========
    { value: "stage_message", label: "💬 Stage Message / Alert (Custom & Targeted)" },
    { value: "interactive_prompt", label: "🎬 Interactive Team Prompt (Ready / Vote)" },
    { value: "cinematic_banner", label: "✨ Cinematic Stage Banner (Swoosh / Shatter / Pulse)" },
    //=========This code for "Add roll_dice Action Option to Logic Forger"=========
    { value: "roll_dice", label: "🎲 Roll Dice (1dN)" },
    //=========This code for "Add move_pawn_to_zone Action Option to Logic Forger"=========
    { value: "move_pawn_to_zone", label: "♟️ Move Pawn to Zone" },
    //=========This code for "Add run_card_effect Action Option to Logic Forger"=========
    { value: "run_card_effect", label: "🃏 Run Card Effect (run_card_effect)" },
    //=========This code for "Add run_card_effect Action Option to Logic Forger"=========
    //=========This code for "Add move_pawn_to_zone Action Option to Logic Forger"=========
    //=========This code for "Add roll_dice Action Option to Logic Forger"=========
    //=========This code for "Add Stage Message, Interactive Team Prompt, and Cinematic Banner Action Options"=========
    { value: "log_event", label: "📜 Push Bilingual Action Log" },
    { value: "propose_vote", label: "🗳️ Propose Table Vote" },
    { value: "set_input_locked", label: "🔒 Lock / Unlock Table Input" },
    { value: "end_match", label: "🏆 End Match (Victory / Defeat)" }
  ];

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  //=========This code for "Sync top and bottom unsaved status badges"=========
  function markDirty() {
    st().dirty = true;
    ["dga_lf_dirty_badge", "dga_lf_dirty_badge_bottom"].forEach((id) => {
      const badge = document.getElementById(id);
      if (badge) {
        badge.textContent = "Unsaved Changes";
        badge.style.color = "#fbbf24";
      }
    });
  }
  //=========This code for "Sync top and bottom unsaved status badges"=========

  function getKnownCardProps() {
    const keys = new Set(["card_value", "number", "level_number", "cost", "title_en"]);
    (st().elements || []).forEach((el) => {
      if (el?.payload_data && typeof el.payload_data === "object") {
        Object.keys(el.payload_data).forEach((k) => {
          if (!k.startsWith("custom_") && k !== "triggers" && k !== "widget_config") keys.add(k);
        });
      }
    });
    return Array.from(keys);
  }

  function renderStudioRoot() {
    const host = document.getElementById("dga_dev_tab_logic_forger");
    if (!host) return;

    const cur = st();
    if (!cur.gameId || cur.gameId === "global") {
      host.innerHTML =
        '<div style="padding:36px 20px; text-align:center; color:#94a3b8; background:#0b0f19; border:1px solid #1e293b; border-radius:8px;">' +
          '<h3 style="color:#38bdf8; margin:0 0 8px 0;">⚡ Visual & Code Logic Forger</h3>' +
          '<p style="margin:0;">Select a specific game from the <strong>Target Game</strong> dropdown at the top of Dev Studio to configure its variables, CAD container bindings, and rules.</p>' +
        '</div>';
      return;
    }

    host.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; border-bottom:1px solid #1e293b; padding-bottom:10px; margin-bottom:12px;">' +
        '<div style="display:flex; align-items:center; gap:8px;">' +
          '<h3 style="margin:0; color:#38bdf8;">⚡ Logic Forger — ' + esc(cur.gameId) + '</h3>' +
          '<button type="button" id="dga_lf_btn_help" title="Logic Forger & Code Syntax Guide (?)" style="background:#1e293b; color:#38bdf8; border:1px solid #0284c7; width:24px; height:24px; border-radius:50%; font-weight:bold; font-size:12px; cursor:pointer; display:inline-flex; align-items:center; justify-content:center;">?</button>' +
          '<span id="dga_lf_dirty_badge" style="font-size:11px; color:' + (cur.dirty ? "#fbbf24" : "#34d399") + '; background:#0f172a; border:1px solid #334155; padding:2px 8px; border-radius:999px;">' + (cur.dirty ? "Unsaved Changes" : "Synced") + '</span>' +
        '</div>' +
        '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
          //=========This code for "Card Effects & Game Logic Blueprint Toolbar Buttons"=========
          '<button type="button" class="dga_btn dga_btn_secondary" id="dga_lf_btn_card_effects">🃏 Card Effects</button>' +
          '<button type="button" class="dga_btn dga_btn_secondary" id="dga_lf_btn_game_blueprint">📖 Game Logic Blueprint</button>' +
          '<button type="button" class="dga_btn dga_btn_secondary" id="dga_lf_btn_how_to_play">❓ How to Play JSON</button>' +
          //=========This code for "Card Effects & Game Logic Blueprint Toolbar Buttons"=========
          '<button type="button" class="dga_btn dga_btn_secondary" id="dga_lf_btn_json">📋 View / Edit Full JSON</button>' +
          //=========This code for "Merge / Upsert JSON Patch Toolbar Button"=========
          '<button type="button" class="dga_btn dga_btn_secondary" id="dga_lf_btn_merge_json">🔀 Merge / Upsert JSON</button>' +
          //=========This code for "Merge / Upsert JSON Patch Toolbar Button"=========
          '<button type="button" class="dga_btn dga_btn_secondary" id="dga_lf_btn_reload">🔄 Reload</button>' +
          '<button type="button" class="dga_btn dga_btn_primary" id="dga_lf_btn_save">💾 Save Logic to Supabase</button>' +
        '</div>' +
      '</div>' +
      '<div style="display:grid; grid-template-columns:minmax(290px, 370px) 1fr; gap:14px; align-items:start;">' +
        '<div style="display:flex; flex-direction:column; gap:12px;">' +
          '<section style="background:#0b0f19; border:1px solid #1e293b; border-radius:8px; padding:12px;">' +
            '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">' +
              '<strong style="color:#f59e0b; font-size:12.5px;">🔢 Global Game Variables</strong>' +
              '<button type="button" class="dga_btn_mini" id="dga_lf_btn_add_var">+ Add Var</button>' +
            '</div>' +
            '<div id="dga_lf_vars_list" style="display:flex; flex-direction:column; gap:6px;"></div>' +
          '</section>' +
          '<section style="background:#0b0f19; border:1px solid #1e293b; border-radius:8px; padding:12px;">' +
            '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">' +
              '<strong style="color:#a78bfa; font-size:12.5px;">👥 Per-Seat Variables</strong>' +
              '<button type="button" class="dga_btn_mini" id="dga_lf_btn_add_seat_var">+ Add Seat Var</button>' +
            '</div>' +
            '<div id="dga_lf_seat_vars_list" style="display:flex; flex-direction:column; gap:6px;"></div>' +
          '</section>' +
          '<section style="background:#0b0f19; border:1px solid #1e293b; border-radius:8px; padding:12px;">' +
            '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">' +
              '<strong style="color:#f472b6; font-size:12.5px;">🖥️ Live HUD & Mat Bindings</strong>' +
              '<button type="button" class="dga_btn_mini" id="dga_lf_btn_add_binding">+ Bind</button>' +
            '</div>' +
            '<div id="dga_lf_bindings_list" style="display:flex; flex-direction:column; gap:6px;"></div>' +
          '</section>' +
          //=========This code for "Radial Menu & Trigger Settings Panel in Logic Forger"=========
          '<section style="background:#0b0f19; border:1px solid #1e293b; border-radius:8px; padding:12px;">' +
            '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">' +
              '<strong style="color:#38bdf8; font-size:12.5px;">🧭 Radial Menu & Trigger Settings</strong>' +
            '</div>' +
            '<div id="dga_lf_radial_settings_host" style="display:flex; flex-direction:column; gap:7px; font-size:11.5px;"></div>' +
          '</section>' +
          //=========This code for "Radial Menu & Trigger Settings Panel in Logic Forger"=========
          //=========This code for "Active Table Elements Panel with Filter Dropdown in Logic Forger"=========
          '<section style="background:#0b0f19; border:1px solid #1e293b; border-radius:8px; padding:12px;">' +
            '<div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:8px;">' +
              '<strong style="color:#34d399; font-size:12.5px;">📦 Active Table Elements (CAD)</strong>' +
              '<select id="dga_lf_container_filter" class="dga_select_input" style="font-size:11px; padding:2px 6px; max-width:165px;" title="Filter table elements by type">' +
                '<option value="all">All Table Items</option>' +
                '<option value="button_widget">Buttons & Widgets</option>' +
                '<option value="deck">Decks</option>' +
                '<option value="discard">Discard Piles</option>' +
                '<option value="slot">Card Slots</option>' +
                '<option value="token_pool">Token Pools</option>' +
                '<option value="playmat">Player Mats / Boards</option>' +
                '<option value="draw_bag">Draw Bags</option>' +
                '<option value="pawn">Pawns / Pieces</option>' +
                '<option value="stat_display">Stat Displays</option>' +
                '<option value="hud_panel">HUD Panels</option>' +
                '<option value="visual">Other Visual Items</option>' +
              '</select>' +
            '</div>' +
            '<div id="dga_lf_containers_list" style="display:flex; flex-direction:column; gap:6px; font-size:11.5px;"></div>' +
          '</section>' +
          //=========This code for "Active Table Elements Panel with Filter Dropdown in Logic Forger"=========
        '</div>' +
        '<section style="background:#0b0f19; border:1px solid #1e293b; border-radius:8px; padding:12px;">' +
          '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">' +
            '<strong style="color:#38bdf8; font-size:13px;">🔀 Event Rules (When → If → Then — Visual or Code)</strong>' +
            //=========This code for "Add Collapse All / Expand All button to rules toolbar"=========
            '<div style="display:flex; gap:6px; flex-wrap:wrap;">' +
              '<button type="button" class="dga_btn dga_btn_secondary" id="dga_lf_btn_toggle_all_rules" style="padding:5px 10px; font-size:12px;">➖ Collapse All</button>' +
              '<button type="button" class="dga_btn dga_btn_secondary" id="dga_lf_btn_add_code_rule" style="padding:5px 10px; font-size:12px;">⌨️ + Code Rule</button>' +
              '<button type="button" class="dga_btn dga_btn_primary" id="dga_lf_btn_add_rule" style="padding:5px 12px; font-size:12px;">🎨 + Visual Rule</button>' +
            '</div>' +
            //=========This code for "Add Collapse All / Expand All button to rules toolbar"=========
          '</div>' +
          '<div id="dga_lf_rules_list" style="display:flex; flex-direction:column; gap:10px;"></div>' +
        '</section>' +
      '</div>' +
      //=========This code for "Sticky bottom Save Logic to Supabase bar"=========
      '<div id="dga_lf_sticky_bottom_bar" style="position:sticky; bottom:0; z-index:20; display:flex; justify-content:space-between; align-items:center; gap:10px; background:rgba(11,15,25,0.96); border-top:1px solid #334155; padding:10px 14px; margin-top:14px; border-radius:0 0 8px 8px; backdrop-filter:blur(6px);">' +
        '<span id="dga_lf_dirty_badge_bottom" style="font-size:11.5px; color:' + (cur.dirty ? "#fbbf24" : "#34d399") + ';">' + (cur.dirty ? "Unsaved Changes" : "Synced") + '</span>' +
        '<button type="button" class="dga_btn dga_btn_primary" id="dga_lf_btn_save_bottom">💾 Save Logic to Supabase</button>' +
      '</div>';
      //=========This code for "Sticky bottom Save Logic to Supabase bar"=========

    //=========This code for "Bind Table Elements Filter Dropdown on Studio Render"=========
    bindTopToolbar();
    document.getElementById("dga_lf_container_filter")?.addEventListener("change", () => {
      renderContainersSummary();
    });
    renderVariablesSection("global");
    renderVariablesSection("seat");
    renderBindingsSection();
    renderRadialSettingsSection();
    renderContainersSummary();
    renderRulesList();
    //=========This code for "Bind Table Elements Filter Dropdown on Studio Render"=========
  }

  function bindTopToolbar() {
    document.getElementById("dga_lf_btn_help")?.addEventListener("click", openHelpGuideModal);
    //=========This code for "Bind Card Effects & Game Logic Blueprint Toolbar Buttons"=========
    document.getElementById("dga_lf_btn_card_effects")?.addEventListener("click", openCardEffectsModal);
    document.getElementById("dga_lf_btn_game_blueprint")?.addEventListener("click", openGameBlueprintModal);
    document.getElementById("dga_lf_btn_how_to_play")?.addEventListener("click", openHowToPlayEditorModal);
    //=========This code for "Bind Card Effects & Game Logic Blueprint Toolbar Buttons"=========

    document.getElementById("dga_lf_btn_add_var")?.addEventListener("click", () => {
      const idx = Object.keys(st().logicConfig.variables).length + 1;
      st().logicConfig.variables["var_" + idx] = { initial: 0 };
      markDirty();
      renderVariablesSection("global");
    });

    document.getElementById("dga_lf_btn_add_seat_var")?.addEventListener("click", () => {
      const idx = Object.keys(st().logicConfig.seat_variables).length + 1;
      st().logicConfig.seat_variables["seat_var_" + idx] = { initial: false };
      markDirty();
      renderVariablesSection("seat");
    });

    document.getElementById("dga_lf_btn_add_binding")?.addEventListener("click", () => {
      if (!Array.isArray(st().logicConfig.hud_bindings)) st().logicConfig.hud_bindings = [];
      const cids = dataApi().getAllContainerIds();
      st().logicConfig.hud_bindings.push({
        targetDomId: cids[0] || "",
        mode: "widget",
        fieldKey: "",
        expr: "vars.level"
      });
      markDirty();
      renderBindingsSection();
    });

    document.getElementById("dga_lf_btn_add_rule")?.addEventListener("click", () => {
      const num = st().logicConfig.rules.length + 1;
      st().logicConfig.rules.push({
        id: "rule_" + Date.now(),
        name: "Rule #" + num,
        enabled: true,
        when: "on_game_start",
        targetId: "",
        whenVar: "",
        ifMode: "none",
        if: null,
        ifCode: "",
        then: [{ type: "shuffle", containerId: dataApi().getAllContainerIds()[0] || "" }]
      });
      markDirty();
      renderRulesList();
    });

    document.getElementById("dga_lf_btn_add_code_rule")?.addEventListener("click", () => {
      const num = st().logicConfig.rules.length + 1;
      st().logicConfig.rules.push({
        id: "rule_" + Date.now(),
        name: "Code Rule #" + num,
        enabled: true,
        when: "on_hand_card_click",
        targetId: "",
        whenVar: "",
        ifMode: "code",
        if: null,
        ifCode: "vars.lives > 0",
        then: [{ type: "code_exec", code: "// Type exact game statements here:\n" }]
      });
      markDirty();
      renderRulesList();
    });

    document.getElementById("dga_lf_btn_reload")?.addEventListener("click", async () => {
      await dataApi().loadGameContext(st().gameId);
      renderStudioRoot();
    });

    //=========This code for "Bind Collapse All / Expand All and dual top/bottom Save buttons"=========
    document.getElementById("dga_lf_btn_toggle_all_rules")?.addEventListener("click", () => {
      const rules = st().logicConfig.rules || [];
      if (!rules.length) return;
      const allCollapsed = rules.every((r) => r.id && collapsedRuleIds.has(r.id));
      if (allCollapsed) {
        collapsedRuleIds.clear();
      } else {
        rules.forEach((r) => {
          if (!r.id) r.id = "rule_" + Date.now() + "_" + Math.random().toString(36).slice(2, 5);
          collapsedRuleIds.add(r.id);
        });
      }
      renderRulesList();
    });

    const handleSaveLogic = async () => {
      const topBtn = document.getElementById("dga_lf_btn_save");
      const botBtn = document.getElementById("dga_lf_btn_save_bottom");
      if (topBtn) topBtn.disabled = true;
      if (botBtn) botBtn.disabled = true;
      const res = await dataApi().saveLogicConfigToSupabase();
      if (topBtn) topBtn.disabled = false;
      if (botBtn) botBtn.disabled = false;
      if (res.ok) {
        ["dga_lf_dirty_badge", "dga_lf_dirty_badge_bottom"].forEach((id) => {
          const badge = document.getElementById(id);
          if (badge) { badge.textContent = "Saved"; badge.style.color = "#34d399"; }
        });
        window.DGA_DevStudio?.showNoticeModal?.({
          tone: "success",
          title: "Logic Forger Saved",
          what: "Saved logic_config for '" + st().gameId + "' to Supabase.",
          where: "6. Logic Forger → Reload or launch a room to run the updated rules."
        });
      } else {
        window.DGA_DevStudio?.showNoticeModal?.({
          tone: "error",
          title: "Logic Save Failed",
          what: res.error || "Could not save logic_config.",
          where: "6. Logic Forger → Check Target Game selection and Supabase connection."
        });
      }
    };

    document.getElementById("dga_lf_btn_save")?.addEventListener("click", handleSaveLogic);
    document.getElementById("dga_lf_btn_save_bottom")?.addEventListener("click", handleSaveLogic);
    //=========This code for "Bind Collapse All / Expand All and dual top/bottom Save buttons"=========

    document.getElementById("dga_lf_btn_json")?.addEventListener("click", openJsonEditorModal);
    //=========This code for "Bind Merge / Upsert JSON Patch Toolbar Button"=========
    document.getElementById("dga_lf_btn_merge_json")?.addEventListener("click", openMergeJsonModal);
    //=========This code for "Bind Merge / Upsert JSON Patch Toolbar Button"=========
  }

  //=========This code for "Render Variables with Explicit Type Selector (Number, Boolean, Text)"=========
  function coerceByVariableType(rawVal, varType) {
    if (varType === "boolean") {
      if (typeof rawVal === "boolean") return rawVal;
      return String(rawVal ?? "").trim().toLowerCase() === "true";
    }
    if (varType === "number") {
      const n = Number(rawVal);
      return Number.isFinite(n) ? n : 0;
    }
    return String(rawVal ?? "");
  }

  function renderVariablesSection(scope) {
    const isSeat = scope === "seat";
    const host = document.getElementById(isSeat ? "dga_lf_seat_vars_list" : "dga_lf_vars_list");
    if (!host) return;
    const mapObj = isSeat ? st().logicConfig.seat_variables : st().logicConfig.variables;
    const entries = Object.entries(mapObj);

    if (!entries.length) {
      host.innerHTML = '<div style="color:#64748b; font-size:11px;">No ' + (isSeat ? "per-seat" : "global") + ' variables yet.</div>';
      return;
    }

    host.replaceChildren();
    entries.forEach(([key, def]) => {
      const initVal = def && typeof def === "object" && Object.hasOwn(def, "initial") ? def.initial : def;
      const detectedType = typeof initVal === "boolean" ? "boolean" : typeof initVal === "number" ? "number" : "string";

      const row = document.createElement("div");
      row.style.cssText = "display:grid; grid-template-columns:1.1fr 82px 0.9fr auto; gap:4px; align-items:center;";

      const nameInp = document.createElement("input");
      nameInp.type = "text";
      nameInp.className = "dga_text_input";
      nameInp.style.cssText = "padding:4px 6px; font-size:11.5px; font-family:monospace; min-width:0;";
      nameInp.value = key;

      const typeSel = document.createElement("select");
      typeSel.className = "dga_select_input";
      typeSel.style.cssText = "padding:4px 4px; font-size:11px;";
      typeSel.title = "Variable Data Type";
      [["number", "Number"], ["boolean", "Boolean"], ["string", "Text"]].forEach(([v, lbl]) => {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = lbl;
        typeSel.appendChild(o);
      });
      typeSel.value = detectedType;

      let valCtrl;
      if (detectedType === "boolean") {
        valCtrl = document.createElement("select");
        valCtrl.className = "dga_select_input";
        valCtrl.style.cssText = "padding:4px 6px; font-size:11.5px; min-width:0;";
        [["false", "false"], ["true", "true"]].forEach(([v, lbl]) => {
          const o = document.createElement("option");
          o.value = v;
          o.textContent = lbl;
          valCtrl.appendChild(o);
        });
        valCtrl.value = initVal ? "true" : "false";
      } else {
        valCtrl = document.createElement("input");
        valCtrl.type = detectedType === "number" ? "number" : "text";
        if (detectedType === "number") valCtrl.step = "any";
        valCtrl.className = "dga_text_input";
        valCtrl.style.cssText = "padding:4px 6px; font-size:11.5px; min-width:0;";
        valCtrl.value = String(initVal ?? "");
      }

      nameInp.addEventListener("change", () => {
        const nextKey = nameInp.value.trim().replace(/[^a-zA-Z0-9_]/g, "");
        if (!nextKey || nextKey === key) { nameInp.value = key; return; }
        delete mapObj[key];
        mapObj[nextKey] = { initial: coerceByVariableType(valCtrl.value, typeSel.value) };
        markDirty();
        renderVariablesSection(scope);
      });

      typeSel.addEventListener("change", () => {
        mapObj[key] = { initial: coerceByVariableType(valCtrl.value, typeSel.value) };
        markDirty();
        renderVariablesSection(scope);
      });

      valCtrl.addEventListener("change", () => {
        mapObj[key] = { initial: coerceByVariableType(valCtrl.value, typeSel.value) };
        markDirty();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "dga_btn_mini";
      delBtn.style.cssText = "background:#7f1d1d; color:#fca5a5; border-color:#991b1b;";
      delBtn.textContent = "✖";
      delBtn.addEventListener("click", () => {
        delete mapObj[key];
        markDirty();
        renderVariablesSection(scope);
      });

      row.append(nameInp, typeSel, valCtrl, delBtn);
      host.appendChild(row);
    });
  }
  //=========This code for "Render Variables with Explicit Type Selector (Number, Boolean, Text)"=========

  function renderBindingsSection() {
    const host = document.getElementById("dga_lf_bindings_list");
    if (!host) return;
    const list = st().logicConfig.hud_bindings || [];
    if (!list.length) {
      host.innerHTML = '<div style="color:#64748b; font-size:11px;">Bind variables or formulas (e.g. <code>vars.level</code>) to HUD widgets or Player Mat text fields.</div>';
      return;
    }
    host.replaceChildren();
    const cids = dataApi().getAllContainerIds();

    list.forEach((b, idx) => {
      const card = document.createElement("div");
      card.style.cssText = "background:#101522; border:1px solid #1e293b; border-radius:6px; padding:6px; display:flex; flex-direction:column; gap:4px;";

      const topRow = document.createElement("div");
      topRow.style.cssText = "display:grid; grid-template-columns:1.2fr 1fr auto; gap:4px; align-items:center;";

      const targetSel = document.createElement("select");
      targetSel.className = "dga_select_input";
      targetSel.style.cssText = "font-size:11px; padding:3px 5px;";
      const ph = document.createElement("option");
      ph.value = "";
      ph.textContent = "-- Target ID --";
      targetSel.appendChild(ph);
      cids.forEach((cid) => {
        const o = document.createElement("option");
        o.value = cid;
        o.textContent = cid;
        targetSel.appendChild(o);
      });
      if (b.targetDomId && !cids.includes(b.targetDomId)) {
        const o = document.createElement("option");
        o.value = b.targetDomId;
        o.textContent = b.targetDomId;
        targetSel.appendChild(o);
      }
      targetSel.value = b.targetDomId || "";
      targetSel.addEventListener("change", () => { b.targetDomId = targetSel.value; markDirty(); });

      const modeSel = document.createElement("select");
      modeSel.className = "dga_select_input";
      modeSel.style.cssText = "font-size:11px; padding:3px 5px;";
      [["widget", "HUD Widget"], ["mat_field", "Mat Text Field"]].forEach(([v, lbl]) => {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = lbl;
        modeSel.appendChild(o);
      });
      modeSel.value = b.mode || "widget";
      modeSel.addEventListener("change", () => { b.mode = modeSel.value; markDirty(); renderBindingsSection(); });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "dga_btn_mini";
      delBtn.style.cssText = "background:#7f1d1d; color:#fca5a5; border-color:#991b1b;";
      delBtn.textContent = "✖";
      delBtn.addEventListener("click", () => { list.splice(idx, 1); markDirty(); renderBindingsSection(); });

      topRow.append(targetSel, modeSel, delBtn);
      card.appendChild(topRow);

      const botRow = document.createElement("div");
      botRow.style.cssText = "display:grid; grid-template-columns:" + (b.mode === "mat_field" ? "1fr 1.3fr" : "1fr") + "; gap:4px;";
      if (b.mode === "mat_field") {
        const fieldInp = document.createElement("input");
        fieldInp.type = "text";
        fieldInp.className = "dga_text_input";
        fieldInp.placeholder = "Mat field (e.g. health)";
        fieldInp.style.cssText = "font-size:11px; padding:3px 6px; font-family:monospace;";
        fieldInp.value = b.fieldKey || "";
        fieldInp.addEventListener("change", () => { b.fieldKey = fieldInp.value.trim(); markDirty(); });
        botRow.appendChild(fieldInp);
      }
      const exprInp = document.createElement("input");
      exprInp.type = "text";
      exprInp.className = "dga_text_input";
      exprInp.placeholder = "Formula e.g. vars.level";
      exprInp.style.cssText = "font-size:11px; padding:3px 6px; font-family:monospace;";
      exprInp.value = b.expr || "";
      exprInp.addEventListener("change", () => { b.expr = exprInp.value; markDirty(); });
      botRow.appendChild(exprInp);

      card.appendChild(botRow);
      host.appendChild(card);
    });
  }

  //=========This code for "Render Per-Game Radial Menu Trigger & Built-In Option Controls"=========
  function renderRadialSettingsSection() {
    const host = document.getElementById("dga_lf_radial_settings_host");
    if (!host) return;
    const cfg = dataApi().normalizeRadialSettings(st().logicConfig.radial_settings);
    st().logicConfig.radial_settings = cfg;
    host.replaceChildren();

    const makeSelectRow = (labelText, key, optionsList) => {
      const row = document.createElement("div");
      row.style.cssText = "display:flex; flex-direction:column; gap:3px;";
      const lbl = document.createElement("label");
      lbl.style.cssText = "color:#94a3b8; font-size:11px; font-weight:600;";
      lbl.textContent = labelText;
      const sel = document.createElement("select");
      sel.className = "dga_select_input";
      sel.style.cssText = "width:100%; font-size:11px; padding:4px 6px;";
      optionsList.forEach(([v, text]) => {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = text;
        sel.appendChild(o);
      });
      sel.value = cfg[key];
      sel.addEventListener("change", () => {
        st().logicConfig.radial_settings[key] = sel.value;
        markDirty();
      });
      row.append(lbl, sel);
      host.appendChild(row);
    };

    makeSelectRow("Player Zone / Seat Slot Cards:", "seatCardTrigger", [
      ["click_and_hold", "Single-Click & Hold Both Open Radial"],
      ["click_only", "Single-Click Opens Radial (No Hold)"],
      ["hold_only", "Press & Hold Opens Radial (No Click)"],
      ["rule_click_hold_radial", "Single-Click Fires Rule + Hold Radial"],
      ["radial_click_hold_rule", "Single-Click Radial + Hold Fires Rule"],
      ["rule_click_hold_rule", "Single-Click Fires Rule + Hold Fires Rule"],
      ["rule_only", "Single-Click Fires Rule Only (No Hold)"],
      ["hd_click_hold_radial", "Single-Click Opens HD Mode + Hold Radial"],
      ["hd_click_hold_rule", "Single-Click Opens HD Mode + Hold Fires Rule"],
      ["hd_only", "Single-Click Opens HD Mode Only (No Hold)"],
      ["rule_click_hold_hd", "Single-Click Fires Rule + Hold Opens HD Mode"],
      ["radial_click_hold_hd", "Single-Click Radial + Hold Opens HD Mode"],
      ["disabled", "Disabled"]
    ]);

    makeSelectRow("Bottom Hand Drawer Cards:", "handDrawerCardTrigger", [
      ["direct_rule", "Single-Click Fires Rule + Hold Radial"],
      ["radial_menu", "Single-Click Opens Radial (No Hold)"],
      ["radial_click_hold_rule", "Single-Click Radial + Hold Fires Rule"],
      ["rule_click_hold_rule", "Single-Click Fires Rule + Hold Fires Rule"],
      ["rule_only", "Single-Click Fires Rule Only (No Hold)"],
      ["click_and_hold", "Single-Click & Hold Both Open Radial"],
      ["hd_click_hold_radial", "Single-Click Opens HD Mode + Hold Radial"],
      ["hd_click_hold_rule", "Single-Click Opens HD Mode + Hold Fires Rule"],
      ["hd_only", "Single-Click Opens HD Mode Only (No Hold)"],
      ["rule_click_hold_hd", "Single-Click Fires Rule + Hold Opens HD Mode"],
      ["radial_click_hold_hd", "Single-Click Radial + Hold Opens HD Mode"],
      ["disabled", "Disabled"]
    ]);

    makeSelectRow("Table Containers & Playmats:", "containerTrigger", [
      ["hold_only", "Single-Click Rule + Hold Opens Radial"],
      ["click_only", "Single-Click Opens Radial (No Hold)"],
      ["click_and_hold", "Single-Click & Hold Both Open Radial"],
      ["rule_click_hold_rule", "Single-Click Rule + Hold Fires Rule"],
      ["rule_only", "Single-Click Rule Only (No Hold)"],
      ["hd_only", "Single-Click Opens HD Mode Only (No Hold)"],
      ["hd_click_hold_radial", "Single-Click Opens HD Mode + Hold Radial"],
      ["hd_click_hold_rule", "Single-Click Opens HD Mode + Hold Fires Rule"],
      ["rule_click_hold_hd", "Single-Click Rule + Hold Opens HD Mode"],
      ["disabled", "Disabled"]
    ]);

    const chkRow = document.createElement("div");
    chkRow.style.cssText = "display:flex; flex-wrap:wrap; gap:10px; padding-top:4px; border-top:1px solid #1e293b;";
    [
      ["showInspectHd", "Show Inspect HD", cfg.showInspectHd !== false],
      ["showBrowsePile", "Show Browse Pile (Decks/Piles Only)", cfg.showBrowsePile !== false]
    ].forEach(([key, labelText, isChecked]) => {
      const lbl = document.createElement("label");
      lbl.style.cssText = "display:inline-flex; align-items:center; gap:5px; color:#cbd5e1; font-size:11px; cursor:pointer;";
      const chk = document.createElement("input");
      chk.type = "checkbox";
      chk.checked = isChecked;
      chk.addEventListener("change", () => {
        st().logicConfig.radial_settings[key] = chk.checked;
        markDirty();
      });
      lbl.append(chk, document.createTextNode(labelText));
      chkRow.appendChild(lbl);
    });
    host.appendChild(chkRow);
  }
  //=========This code for "Render Per-Game Radial Menu Trigger & Built-In Option Controls"=========

  function parseTypedLiteral(raw) {
    const trimmed = String(raw ?? "").trim();
    if (trimmed === "true") return true;
    if (trimmed === "false") return false;
    if (trimmed !== "" && !Number.isNaN(Number(trimmed))) return Number(trimmed);
    return trimmed;
  }

  //=========This code for "Filterable Active Table Elements with Copy ID & Clickable Action Drawer"=========
  function copyTextToClipboard(text, btnEl) {
    const finish = () => {
      if (!btnEl) return;
      const orig = btnEl.textContent;
      btnEl.textContent = "✅";
      btnEl.style.color = "#34d399";
      setTimeout(() => {
        if (btnEl.isConnected) {
          btnEl.textContent = orig;
          btnEl.style.color = "";
        }
      }, 1100);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(finish).catch(() => {});
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (_) {}
      ta.remove();
      finish();
    }
  }

  function renderContainersSummary() {
    const host = document.getElementById("dga_lf_containers_list");
    if (!host) return;
    const allItems = typeof dataApi().getAllCadTableItems === "function"
      ? dataApi().getAllCadTableItems()
      : dataApi().getCadContainers().map((c) => ({ ...c, effectiveCategory: c.role || "visual" }));

    const filterSel = document.getElementById("dga_lf_container_filter");
    const activeFilter = filterSel ? filterSel.value : "all";

    if (filterSel) {
      const baseLabels = {
        all: "All Table Items",
        button_widget: "Buttons & Widgets",
        deck: "Decks",
        discard: "Discard Piles",
        slot: "Card Slots",
        token_pool: "Token Pools",
        playmat: "Player Mats / Boards",
        draw_bag: "Draw Bags",
        pawn: "Pawns / Pieces",
        stat_display: "Stat Displays",
        hud_panel: "HUD Panels",
        visual: "Other Visual Items"
      };
      Array.from(filterSel.options).forEach((opt) => {
        const cnt = opt.value === "all"
          ? allItems.length
          : allItems.filter((it) => it.effectiveCategory === opt.value).length;
        const lbl = baseLabels[opt.value] || opt.value;
        opt.textContent = `${lbl} (${cnt})`;
      });
    }

    if (!allItems.length) {
      host.innerHTML = '<div style="color:#64748b;">No table items found yet. Open <strong>5. Table Layout & CAD</strong> to place elements on the table.</div>';
      return;
    }

    const visibleItems = activeFilter === "all"
      ? allItems
      : allItems.filter((it) => it.effectiveCategory === activeFilter);

    if (!visibleItems.length) {
      host.innerHTML = '<div style="color:#64748b;">No table items match this filter.</div>';
      return;
    }

    host.replaceChildren();
    const globalVarNames = Object.keys(st().logicConfig.variables || {});
    const seatVarNames = Object.keys(st().logicConfig.seat_variables || {});

    visibleItems.forEach((c) => {
      const card = document.createElement("div");
      card.style.cssText = "background:#101522; border:1px solid #1e293b; border-radius:6px; padding:6px 8px; display:flex; flex-direction:column; gap:4px; cursor:pointer; transition:border-color .15s;";
      card.title = "Click to open quick rules, state & variable binding shortcuts for " + c.id;
      card.addEventListener("mouseenter", () => { card.style.borderColor = "#38bdf8"; });
      card.addEventListener("mouseleave", () => { card.style.borderColor = "#1e293b"; });

      const topRow = document.createElement("div");
      topRow.style.cssText = "display:flex; justify-content:space-between; align-items:center; gap:4px;";

      const idGroup = document.createElement("div");
      idGroup.style.cssText = "display:flex; align-items:center; gap:4px; min-width:0; flex:1;";

      const codeEl = document.createElement("code");
      codeEl.style.cssText = "color:#38bdf8; font-size:11px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;";
      codeEl.textContent = c.id;

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "dga_btn_mini";
      copyBtn.style.cssText = "padding:1px 5px; font-size:10px; line-height:1.2; flex-shrink:0;";
      copyBtn.textContent = "📋";
      copyBtn.title = "Copy Element ID (" + c.id + ")";
      copyBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        copyTextToClipboard(c.id, copyBtn);
      });

      idGroup.append(codeEl, copyBtn);

      const badgeText = c.effectiveCategory === "button_widget"
        ? ((c.widgetType || "button") + (c.displayLabel ? (" · " + c.displayLabel) : ""))
        : (c.role && c.role !== "none" ? (c.role + " · " + c.visibility) : c.effectiveCategory);

      const badge = document.createElement("span");
      badge.style.cssText = "background:#1e293b; color:" + (c.effectiveCategory === "button_widget" ? "#c084fc" : "#34d399") + "; padding:1px 6px; border-radius:4px; font-size:10px; flex-shrink:0;";
      badge.textContent = badgeText;

      topRow.append(idGroup, badge);

      const subRow = document.createElement("div");
      subRow.style.cssText = "color:#94a3b8; font-size:10.5px;";
      if (c.effectiveCategory === "button_widget") {
        subRow.textContent = "Interactive control" + (c.templateId ? (" · Template: " + c.templateId) : "");
      } else if (c.role && c.role !== "none") {
        subRow.textContent =
          (c.filterMode && c.filterMode !== "none" ? ("Contents: " + c.filterMode + " = " + c.filterValue) : "Empty at start") +
          (c.bindVar ? (" · Bound var: " + c.bindVar) : "");
      } else {
        subRow.textContent = c.forgedElementId ? ("Forged element: " + c.forgedElementId) : "Visual table element (click to wire)";
      }

      const actionsBar = document.createElement("div");
      actionsBar.style.cssText = "display:none; flex-wrap:wrap; gap:4px; margin-top:4px; padding-top:5px; border-top:1px solid #1e293b;";

      const btnRuleClick = document.createElement("button");
      btnRuleClick.type = "button";
      btnRuleClick.className = "dga_btn_mini";
      btnRuleClick.style.cssText = "font-size:10px; padding:2px 6px; color:#38bdf8; border-color:#0284c7;";
      btnRuleClick.textContent = "⚡ + Rule on Click";
      btnRuleClick.addEventListener("click", (e) => {
        e.stopPropagation();
        const isBtn = c.effectiveCategory === "button_widget";
        st().logicConfig.rules.push({
          id: "rule_" + Date.now(),
          name: "On " + c.id + " Clicked",
          enabled: true,
          when: isBtn ? "on_button_click" : "on_container_click",
          targetId: c.id,
          whenVar: "",
          ifMode: "none",
          if: null,
          ifCode: "",
          then: isBtn
            ? [{ type: "set_var", scope: "seat", seat: "actor", key: seatVarNames[0] || "", op: "set", value: true }]
            : [{ type: "draw_top", fromContainerId: c.id, toContainerId: "", toActorHand: true }]
        });
        markDirty();
        renderRulesList();
      });

      const btnCondState = document.createElement("button");
      btnCondState.type = "button";
      btnCondState.className = "dga_btn_mini";
      btnCondState.style.cssText = "font-size:10px; padding:2px 6px; color:#fbbf24; border-color:#b45309;";
      btnCondState.textContent = "🎭 + Conditional State";
      btnCondState.addEventListener("click", (e) => {
        e.stopPropagation();
        const watchVar = globalVarNames[0] || seatVarNames[0] || "";
        const isBtn = c.effectiveCategory === "button_widget";
        st().logicConfig.rules.push({
          id: "rule_" + Date.now(),
          name: "State: " + c.id,
          enabled: true,
          when: "on_var_changed",
          targetId: "",
          whenVar: watchVar,
          ifMode: "visual",
          if: { left: watchVar ? ("$vars." + watchVar) : 0, op: "==", right: 0 },
          ifCode: "",
          then: isBtn
            ? [{ type: "set_widget", domId: c.id, disabled: true }]
            : [{ type: "transform_element", targetId: c.id, fx: "gold" }]
        });
        markDirty();
        renderRulesList();
      });

      const btnBindVar = document.createElement("button");
      btnBindVar.type = "button";
      btnBindVar.className = "dga_btn_mini";
      btnBindVar.style.cssText = "font-size:10px; padding:2px 6px; color:#f472b6; border-color:#be185d;";
      btnBindVar.textContent = "🔗 + Bind Variable";
      btnBindVar.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!Array.isArray(st().logicConfig.hud_bindings)) st().logicConfig.hud_bindings = [];
        const isWidget = c.effectiveCategory === "button_widget";
        st().logicConfig.hud_bindings.push({
          targetDomId: c.id,
          mode: isWidget ? "widget" : "mat_field",
          fieldKey: isWidget ? "" : "card_title",
          expr: globalVarNames[0] ? ("vars." + globalVarNames[0]) : "vars.level"
        });
        markDirty();
        renderBindingsSection();
      });

      actionsBar.append(btnRuleClick, btnCondState, btnBindVar);

      card.addEventListener("click", () => {
        actionsBar.style.display = actionsBar.style.display === "none" ? "flex" : "none";
      });

      card.append(topRow, subRow, actionsBar);
      host.appendChild(card);
    });
  }
  //=========This code for "Filterable Active Table Elements with Copy ID & Clickable Action Drawer"=========

  function renderRulesList() {
    const host = document.getElementById("dga_lf_rules_list");
    if (!host) return;
    const rules = st().logicConfig.rules;

    if (!rules.length) {
      host.innerHTML = '<div style="color:#64748b; font-size:12px; padding:16px; text-align:center; border:1px dashed #334155; border-radius:6px;">No rules defined yet. Click <strong>🎨 + Visual Rule</strong> or <strong>⌨️ + Code Rule</strong> to build your first rule.</div>';
      return;
    }

    host.replaceChildren();
    const containerIds = dataApi().getAllContainerIds();
    const globalVarNames = Object.keys(st().logicConfig.variables || {});
    const seatVarNames = Object.keys(st().logicConfig.seat_variables || {});
    const cardProps = getKnownCardProps();

    //=========This code for "Update Collapse All / Expand All button label and render per-rule collapse state"=========
    const toggleAllBtn = document.getElementById("dga_lf_btn_toggle_all_rules");
    if (toggleAllBtn) {
      const allCollapsed = rules.length > 0 && rules.every((r) => r.id && collapsedRuleIds.has(r.id));
      toggleAllBtn.textContent = allCollapsed ? "➕ Expand All" : "➖ Collapse All";
    }

    rules.forEach((rule, rIdx) => {
      if (!rule.id) rule.id = "rule_" + Date.now() + "_" + rIdx;
      const isCollapsed = collapsedRuleIds.has(rule.id);
      const box = document.createElement("div");
      box.style.cssText = "background:#101522; border:1px solid #334155; border-radius:8px; padding:10px 12px; display:flex; flex-direction:column; gap:8px; opacity:" + (rule.enabled === false ? "0.55" : "1") + ";";
    //=========This code for "Update Collapse All / Expand All button label and render per-rule collapse state"=========

      // Header row
      const header = document.createElement("div");
      header.style.cssText = "display:flex; justify-content:space-between; align-items:center; gap:6px;";

      const enableChk = document.createElement("input");
      enableChk.type = "checkbox";
      enableChk.checked = rule.enabled !== false;
      enableChk.title = "Enable / Disable Rule";
      enableChk.addEventListener("change", () => { rule.enabled = enableChk.checked; markDirty(); renderRulesList(); });

      const titleInp = document.createElement("input");
      titleInp.type = "text";
      titleInp.className = "dga_text_input";
      titleInp.style.cssText = "font-weight:700; font-size:12px; padding:4px 8px; flex:1;";
      titleInp.value = rule.name || ("Rule #" + (rIdx + 1));
      titleInp.addEventListener("change", () => { rule.name = titleInp.value; markDirty(); });

      const upBtn = document.createElement("button");
      upBtn.type = "button";
      upBtn.className = "dga_btn_mini";
      upBtn.textContent = "↑";
      upBtn.disabled = rIdx === 0;
      upBtn.addEventListener("click", () => {
        [rules[rIdx - 1], rules[rIdx]] = [rules[rIdx], rules[rIdx - 1]];
        markDirty();
        renderRulesList();
      });

      const downBtn = document.createElement("button");
      downBtn.type = "button";
      downBtn.className = "dga_btn_mini";
      downBtn.textContent = "↓";
      downBtn.disabled = rIdx === rules.length - 1;
      downBtn.addEventListener("click", () => {
        [rules[rIdx + 1], rules[rIdx]] = [rules[rIdx], rules[rIdx + 1]];
        markDirty();
        renderRulesList();
      });

      //=========This code for "Per-rule collapse/expand (+/-) button next to delete button"=========
      const collapseBtn = document.createElement("button");
      collapseBtn.type = "button";
      collapseBtn.className = "dga_btn_mini";
      collapseBtn.style.cssText = "font-weight:900; min-width:24px; color:#38bdf8; border-color:#0284c7;";
      collapseBtn.textContent = isCollapsed ? "+" : "−";
      collapseBtn.title = isCollapsed ? "Expand Rule Block" : "Collapse Rule Block";
      collapseBtn.addEventListener("click", () => {
        if (collapsedRuleIds.has(rule.id)) collapsedRuleIds.delete(rule.id);
        else collapsedRuleIds.add(rule.id);
        renderRulesList();
      });

      const delRuleBtn = document.createElement("button");
      delRuleBtn.type = "button";
      delRuleBtn.className = "dga_btn_mini";
      delRuleBtn.style.cssText = "background:#7f1d1d; color:#fca5a5; border-color:#991b1b;";
      delRuleBtn.textContent = "🗑️";
      delRuleBtn.addEventListener("click", () => {
        collapsedRuleIds.delete(rule.id);
        rules.splice(rIdx, 1);
        markDirty();
        renderRulesList();
      });
      header.append(enableChk, titleInp, upBtn, downBtn, collapseBtn, delRuleBtn);
      box.appendChild(header);

      if (isCollapsed) {
        host.appendChild(box);
        return;
      }
      //=========This code for "Per-rule collapse/expand (+/-) button next to delete button"=========

      // WHEN row
      const whenRow = document.createElement("div");
      whenRow.style.cssText = "display:grid; grid-template-columns:64px 1.2fr 1fr; gap:6px; align-items:center; background:#0b0f19; padding:6px 8px; border-radius:6px; border-left:3px solid #38bdf8;";
      const whenLbl = document.createElement("strong");
      whenLbl.style.cssText = "color:#38bdf8; font-size:11px;";
      whenLbl.textContent = "WHEN";

      const whenSel = document.createElement("select");
      whenSel.className = "dga_select_input";
      whenSel.style.cssText = "font-size:11.5px; padding:4px 6px;";
      TRIGGER_OPTIONS.forEach((opt) => {
        const o = document.createElement("option");
        o.value = opt.value;
        o.textContent = opt.label;
        whenSel.appendChild(o);
      });
      whenSel.value = rule.when || "on_game_start";
      whenSel.addEventListener("change", () => {
        rule.when = whenSel.value;
        markDirty();
        renderRulesList();
      });

      const targetSel = document.createElement("select");
      targetSel.className = "dga_select_input";
      targetSel.style.cssText = "font-size:11.5px; padding:4px 6px;";
      const anyOpt = document.createElement("option");
      anyOpt.value = "";
      anyOpt.textContent = "(Any Target / All)";
      targetSel.appendChild(anyOpt);

      if (rule.when === "on_var_changed") {
        [...globalVarNames, ...seatVarNames].forEach((v) => {
          const o = document.createElement("option");
          o.value = v;
          o.textContent = "Var: " + v;
          targetSel.appendChild(o);
        });
        targetSel.value = rule.whenVar || "";
        targetSel.addEventListener("change", () => { rule.whenVar = targetSel.value; markDirty(); });
      } else {
        containerIds.forEach((cid) => {
          const o = document.createElement("option");
          o.value = cid;
          o.textContent = "Target: " + cid;
          targetSel.appendChild(o);
        });
        targetSel.value = rule.targetId || "";
        targetSel.addEventListener("change", () => { rule.targetId = targetSel.value; markDirty(); });
      }
      whenRow.append(whenLbl, whenSel, targetSel);
      box.appendChild(whenRow);

      // IF (Condition) section — Visual OR Code
      box.appendChild(renderConditionSection(rule, globalVarNames, seatVarNames, cardProps));

      // THEN (Actions) section — Visual Blocks AND/OR Code Statements
      const thenWrap = document.createElement("div");
      thenWrap.style.cssText = "display:flex; flex-direction:column; gap:5px; background:#0b0f19; padding:6px 8px; border-radius:6px; border-left:3px solid #10b981;";
      const thenHead = document.createElement("div");
      thenHead.style.cssText = "display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;";
      thenHead.innerHTML = '<strong style="color:#10b981; font-size:11px;">THEN (Actions)</strong>';

      const actBtnsWrap = document.createElement("div");
      actBtnsWrap.style.cssText = "display:flex; gap:5px;";

      const addVisualActBtn = document.createElement("button");
      addVisualActBtn.type = "button";
      addVisualActBtn.className = "dga_btn_mini";
      addVisualActBtn.textContent = "🎨 + Visual Block";
      addVisualActBtn.addEventListener("click", () => {
        if (!Array.isArray(rule.then)) rule.then = [];
        rule.then.push({ type: "shuffle", containerId: containerIds[0] || "" });
        markDirty();
        renderRulesList();
      });

      const addCodeActBtn = document.createElement("button");
      addCodeActBtn.type = "button";
      addCodeActBtn.className = "dga_btn_mini";
      addCodeActBtn.style.cssText = "border-color:#0284c7; color:#38bdf8;";
      addCodeActBtn.textContent = "⌨️ + Code Block";
      addCodeActBtn.addEventListener("click", () => {
        if (!Array.isArray(rule.then)) rule.then = [];
        rule.then.push({ type: "code_exec", code: "" });
        markDirty();
        renderRulesList();
      });

      actBtnsWrap.append(addVisualActBtn, addCodeActBtn);
      thenHead.appendChild(actBtnsWrap);
      thenWrap.appendChild(thenHead);

      (rule.then || []).forEach((act, aIdx) => {
        thenWrap.appendChild(renderActionRow(rule, act, aIdx, containerIds, globalVarNames, seatVarNames, cardProps));
      });

      box.appendChild(thenWrap);
      host.appendChild(box);
    });
  }

  function renderConditionSection(rule, globalVarNames, seatVarNames, cardProps) {
    const ifWrap = document.createElement("div");
    ifWrap.style.cssText = "display:flex; flex-direction:column; gap:6px; background:#0b0f19; padding:6px 8px; border-radius:6px; border-left:3px solid #f59e0b;";

    const detectedMode = rule.ifMode || (rule.ifCode ? "code" : (rule.if ? "visual" : "none"));
    rule.ifMode = detectedMode;

    const head = document.createElement("div");
    head.style.cssText = "display:flex; justify-content:space-between; align-items:center; gap:6px;";
    head.innerHTML = '<strong style="color:#f59e0b; font-size:11px;">IF (Condition)</strong>';

    const modeSel = document.createElement("select");
    modeSel.className = "dga_select_input";
    modeSel.style.cssText = "font-size:11px; padding:2px 6px;";
    [
      ["none", "Always Run (No Condition)"],
      ["visual", "🎨 Visual Condition Blocks"],
      ["code", "⌨️ Custom Code Expression"]
    ].forEach(([val, lbl]) => {
      const o = document.createElement("option");
      o.value = val;
      o.textContent = lbl;
      modeSel.appendChild(o);
    });
    modeSel.value = detectedMode;
    modeSel.addEventListener("change", () => {
      rule.ifMode = modeSel.value;
      if (modeSel.value === "none") {
        rule.if = null;
        rule.ifCode = "";
      } else if (modeSel.value === "visual") {
        rule.ifCode = "";
        if (!rule.if) rule.if = { left: globalVarNames[0] ? ("$vars." + globalVarNames[0]) : "$ctx.card_value", op: "==", right: 0 };
      } else if (modeSel.value === "code") {
        rule.if = null;
        if (!rule.ifCode) rule.ifCode = "vars.lives > 0";
      }
      markDirty();
      renderRulesList();
    });
    head.appendChild(modeSel);
    ifWrap.appendChild(head);

    if (detectedMode === "code") {
      const codeInp = document.createElement("input");
      codeInp.type = "text";
      codeInp.className = "dga_text_input";
      codeInp.placeholder = "e.g. vars.lives > 0 && anyHandLower('number', ctx.number)";
      codeInp.style.cssText = "font-family:Consolas,monospace; font-size:11.5px; padding:5px 8px; background:#06090e; color:#fbbf24;";
      codeInp.value = rule.ifCode || "";
      codeInp.addEventListener("change", () => {
        rule.ifCode = codeInp.value;
        markDirty();
      });
      ifWrap.appendChild(codeInp);
    } else if (detectedMode === "visual") {
      const condObj = rule.if && typeof rule.if === "object" ? rule.if : { left: "$vars.level", op: "==", right: 1 };
      rule.if = condObj;

      const condRow = document.createElement("div");
      condRow.style.cssText = "display:flex; flex-wrap:wrap; gap:5px; align-items:center;";

      const kindSel = document.createElement("select");
      kindSel.className = "dga_select_input";
      kindSel.style.cssText = "font-size:11px; padding:3px 6px;";
      [
        ["compare", "Compare Values"],
        ["any_hand_has_lower", "Any Hand Has Lower Card"],
        ["all_seats_var_equals", "All Seats Variable Equals"]
      ].forEach(([v, lbl]) => {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = lbl;
        kindSel.appendChild(o);
      });
      kindSel.value = condObj.type || "compare";
      kindSel.addEventListener("change", () => {
        if (kindSel.value === "any_hand_has_lower") {
          rule.if = { type: "any_hand_has_lower", prop: cardProps[0] || "number", than: "$ctx." + (cardProps[0] || "number") };
        } else if (kindSel.value === "all_seats_var_equals") {
          rule.if = { type: "all_seats_var_equals", key: seatVarNames[0] || "focused", value: true };
        } else {
          rule.if = { left: globalVarNames[0] ? ("$vars." + globalVarNames[0]) : "$ctx.number", op: "==", right: 0 };
        }
        markDirty();
        renderRulesList();
      });
      condRow.appendChild(kindSel);

      if (condObj.type === "any_hand_has_lower") {
        const propSel = document.createElement("select");
        propSel.className = "dga_select_input";
        propSel.style.cssText = "font-size:11px; padding:3px 6px;";
        cardProps.forEach((p) => {
          const o = document.createElement("option");
          o.value = p;
          o.textContent = "Card Prop: " + p;
          propSel.appendChild(o);
        });
        propSel.value = condObj.prop || "number";
        propSel.addEventListener("change", () => {
          condObj.prop = propSel.value;
          condObj.than = "$ctx." + propSel.value;
          markDirty();
        });
        condRow.appendChild(propSel);
      } else if (condObj.type === "all_seats_var_equals") {
        const sVarSel = document.createElement("select");
        sVarSel.className = "dga_select_input";
        sVarSel.style.cssText = "font-size:11px; padding:3px 6px;";
        (seatVarNames.length ? seatVarNames : ["focused"]).forEach((sv) => {
          const o = document.createElement("option");
          o.value = sv;
          o.textContent = "Seat Var: " + sv;
          sVarSel.appendChild(o);
        });
        sVarSel.value = condObj.key || "focused";
        sVarSel.addEventListener("change", () => { condObj.key = sVarSel.value; markDirty(); });

        const valInp = document.createElement("input");
        valInp.type = "text";
        valInp.className = "dga_text_input";
        valInp.style.cssText = "font-size:11px; padding:3px 6px; width:80px;";
        valInp.value = String(condObj.value ?? true);
        valInp.addEventListener("change", () => { condObj.value = parseTypedLiteral(valInp.value); markDirty(); });
        condRow.append(sVarSel, valInp);
      } else {
        const leftInp = document.createElement("input");
        leftInp.type = "text";
        leftInp.className = "dga_text_input";
        leftInp.placeholder = "$vars.lives or $ctx.number";
        leftInp.style.cssText = "font-size:11px; padding:3px 6px; width:145px; font-family:monospace;";
        leftInp.value = condObj.left != null ? String(condObj.left) : "";
        leftInp.addEventListener("change", () => { condObj.left = parseTypedLiteral(leftInp.value); markDirty(); });

        const opSel = document.createElement("select");
        opSel.className = "dga_select_input";
        opSel.style.cssText = "font-size:11px; padding:3px 5px;";
        ["==", "!=", "<", "<=", ">", ">="].forEach((op) => {
          const o = document.createElement("option");
          o.value = op;
          o.textContent = op;
          opSel.appendChild(o);
        });
        opSel.value = condObj.op || "==";
        opSel.addEventListener("change", () => { condObj.op = opSel.value; markDirty(); });

        const rightInp = document.createElement("input");
        rightInp.type = "text";
        rightInp.className = "dga_text_input";
        rightInp.placeholder = "0 or $vars.level";
        rightInp.style.cssText = "font-size:11px; padding:3px 6px; width:120px; font-family:monospace;";
        rightInp.value = condObj.right != null ? String(condObj.right) : "";
        rightInp.addEventListener("change", () => { condObj.right = parseTypedLiteral(rightInp.value); markDirty(); });

        condRow.append(leftInp, opSel, rightInp);
      }
      ifWrap.appendChild(condRow);
    }

    return ifWrap;
  }

  function renderActionRow(rule, act, aIdx, containerIds, globalVarNames, seatVarNames, cardProps) {
    const row = document.createElement("div");
    row.style.cssText = "display:flex; flex-wrap:wrap; gap:6px; align-items:center; background:#161b22; padding:6px; border-radius:4px; border:1px solid #1e293b;";

    const typeSel = document.createElement("select");
    typeSel.className = "dga_select_input";
    typeSel.style.cssText = "font-size:11px; padding:3px 6px; min-width:185px;";
    ACTION_OPTIONS.forEach((opt) => {
      const o = document.createElement("option");
      o.value = opt.value;
      o.textContent = opt.label;
      typeSel.appendChild(o);
    });
    typeSel.value = act.type;
    typeSel.addEventListener("change", () => {
      rule.then[aIdx] = { type: typeSel.value };
      markDirty();
      renderRulesList();
    });
    row.appendChild(typeSel);

    const makeContainerSelect = (field, label) => {
      const sel = document.createElement("select");
      sel.className = "dga_select_input";
      sel.style.cssText = "font-size:11px; padding:3px 6px;";
      const ph = document.createElement("option");
      ph.value = "";
      ph.textContent = label;
      sel.appendChild(ph);
      containerIds.forEach((cid) => {
        const o = document.createElement("option");
        o.value = cid;
        o.textContent = cid;
        sel.appendChild(o);
      });
      sel.value = act[field] || "";
      sel.addEventListener("change", () => { act[field] = sel.value; markDirty(); });
      return sel;
    };

    const makeTextInput = (field, placeholder, width = "110px") => {
      const inp = document.createElement("input");
      inp.type = "text";
      inp.className = "dga_text_input";
      inp.placeholder = placeholder;
      inp.style.cssText = "font-size:11px; padding:3px 6px; width:" + width + ";";
      inp.value = act[field] != null ? String(typeof act[field] === "object" ? JSON.stringify(act[field]) : act[field]) : "";
      inp.addEventListener("change", () => {
        const raw = inp.value.trim();
        if (raw.startsWith("{")) {
          try { act[field] = JSON.parse(raw); } catch (_) { act[field] = raw; }
        } else {
          act[field] = parseTypedLiteral(raw);
        }
        markDirty();
      });
      return inp;
    };

    if (act.type === "code_exec") {
      const delActBtn = document.createElement("button");
      delActBtn.type = "button";
      delActBtn.className = "dga_btn_mini";
      delActBtn.style.cssText = "margin-left:auto; background:#7f1d1d; color:#fca5a5; border-color:#991b1b;";
      delActBtn.textContent = "✖";
      delActBtn.addEventListener("click", () => { rule.then.splice(aIdx, 1); markDirty(); renderRulesList(); });
      row.appendChild(delActBtn);

      const area = document.createElement("textarea");
      area.className = "dga_textarea_input";
      area.rows = 3;
      area.placeholder = "Type exact statements e.g. vars.lives -= 1; deal('deck_id', vars.level, true);";
      area.style.cssText = "width:100%; box-sizing:border-box; font-family:Consolas,monospace; font-size:11.5px; background:#06090e; color:#34d399; padding:6px 8px; border-radius:4px;";
      area.value = act.code || "";
      area.addEventListener("change", () => { act.code = area.value; markDirty(); });
      row.appendChild(area);
      return row;
    } else if (act.type === "shuffle") {
      row.appendChild(makeContainerSelect("containerId", "-- Container --"));
    } else if (act.type === "deal_to_seats") {
      row.append(
        makeContainerSelect("fromContainerId", "-- From Deck --"),
        makeTextInput("count", "Count or $vars.level", "125px")
      );
    } else if (act.type === "draw_top") {
      row.append(
        makeContainerSelect("fromContainerId", "-- From Deck --"),
        makeContainerSelect("toContainerId", "-- To Slot (blank = Hand) --")
      );
      if (!act.toContainerId) act.toActorHand = true;
    } else if (act.type === "move_instance") {
      row.appendChild(makeContainerSelect("toContainerId", "-- Destination Slot --"));
    } else if (act.type === "discard_lower_cards") {
      const propSel = document.createElement("select");
      propSel.className = "dga_select_input";
      propSel.style.cssText = "font-size:11px; padding:3px 6px;";
      cardProps.forEach((p) => {
        const o = document.createElement("option");
        o.value = p;
        o.textContent = p;
        propSel.appendChild(o);
      });
      if (!act.prop) act.prop = cardProps[0] || "number";
      propSel.value = act.prop;
      propSel.addEventListener("change", () => { act.prop = propSel.value; markDirty(); });
      row.append(
        propSel,
        makeTextInput("than", "Than e.g. $ctx.number", "125px"),
        makeContainerSelect("toContainerId", "-- Discard Pile --")
      );
    } else if (act.type === "set_var") {
      const scopeSel = document.createElement("select");
      scopeSel.className = "dga_select_input";
      scopeSel.style.cssText = "font-size:11px; padding:3px 5px;";
      [["global", "Global"], ["seat", "Actor Seat"]].forEach(([v, lbl]) => {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = lbl;
        scopeSel.appendChild(o);
      });
      scopeSel.value = act.scope || "global";
      if (scopeSel.value === "seat") act.seat = "actor";
      scopeSel.addEventListener("change", () => {
        act.scope = scopeSel.value;
        act.seat = scopeSel.value === "seat" ? "actor" : undefined;
        act.key = "";
        markDirty();
        renderRulesList();
      });

      const varList = act.scope === "seat" ? seatVarNames : globalVarNames;
      const varSel = document.createElement("select");
      varSel.className = "dga_select_input";
      varSel.style.cssText = "font-size:11px; padding:3px 6px;";
      varList.forEach((v) => {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = v;
        varSel.appendChild(o);
      });
      if (!act.key && varList[0]) act.key = varList[0];
      varSel.value = act.key || "";
      varSel.addEventListener("change", () => { act.key = varSel.value; markDirty(); });

      const opSel = document.createElement("select");
      opSel.className = "dga_select_input";
      opSel.style.cssText = "font-size:11px; padding:3px 6px;";
      [["set", "="], ["add", "+"], ["sub", "-"]].forEach(([v, lbl]) => {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = lbl;
        opSel.appendChild(o);
      });
      opSel.value = act.op || "set";
      opSel.addEventListener("change", () => { act.op = opSel.value; markDirty(); });

      row.append(scopeSel, varSel, opSel, makeTextInput("value", "Value", "75px"));
    } else if (act.type === "set_all_seats_var") {
      const varSel = document.createElement("select");
      varSel.className = "dga_select_input";
      varSel.style.cssText = "font-size:11px; padding:3px 6px;";
      seatVarNames.forEach((v) => {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = v;
        varSel.appendChild(o);
      });
      if (!act.key && seatVarNames[0]) act.key = varSel.value;
      varSel.value = act.key || "";
      varSel.addEventListener("change", () => { act.key = varSel.value; markDirty(); });
      row.append(varSel, makeTextInput("value", "true / false / 0", "95px"));
    //=========This code for "Expand set_widget Action Controls with Lock and Visibility Dropdowns"=========
    } else if (act.type === "set_widget") {
      const lockSel = document.createElement("select");
      lockSel.className = "dga_select_input";
      lockSel.style.cssText = "font-size:11px; padding:3px 6px;";
      [["", "Lock: Keep"], ["true", "Disable / Lock"], ["false", "Enable / Unlock"]].forEach(([v, lbl]) => {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = lbl;
        lockSel.appendChild(o);
      });
      lockSel.value = act.disabled === true ? "true" : act.disabled === false ? "false" : "";
      lockSel.addEventListener("change", () => {
        if (lockSel.value === "") delete act.disabled;
        else act.disabled = lockSel.value === "true";
        markDirty();
      });

      const visSel = document.createElement("select");
      visSel.className = "dga_select_input";
      visSel.style.cssText = "font-size:11px; padding:3px 6px;";
      [["", "Visibility: Keep"], ["true", "Show Widget"], ["false", "Hide Widget"]].forEach(([v, lbl]) => {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = lbl;
        visSel.appendChild(o);
      });
      visSel.value = act.visible === true ? "true" : act.visible === false ? "false" : "";
      visSel.addEventListener("change", () => {
        if (visSel.value === "") delete act.visible;
        else act.visible = visSel.value === "true";
        markDirty();
      });

      row.append(
        makeContainerSelect("domId", "-- Widget ID --"),
        lockSel,
        visSel,
        makeTextInput("value", "Value (optional)", "95px")
      );
    //=========This code for "Expand set_widget Action Controls with Lock and Visibility Dropdowns"=========
    } else if (act.type === "refresh_component") {
      row.append(
        makeContainerSelect("domId", "-- Component / Mat ID --"),
        makeTextInput("payloadPatch", '{"health": 5}', "150px")
      );
    //=========This code for "Render Transform / Move / Flip Element Visual Action Controls"=========
    } else if (act.type === "transform_element") {
      const targetSel = makeContainerSelect("targetId", "-- Target Element ID --");
      const knownElIds = new Set(containerIds);
      (st().elements || []).forEach((el) => {
        const eid = (el?.element_id || "").trim();
        if (eid && !knownElIds.has(eid)) {
          knownElIds.add(eid);
          const o = document.createElement("option");
          o.value = eid;
          o.textContent = eid;
          targetSel.appendChild(o);
        }
      });
      if (act.targetId && !knownElIds.has(act.targetId)) {
        const o = document.createElement("option");
        o.value = act.targetId;
        o.textContent = act.targetId;
        targetSel.appendChild(o);
      }
      targetSel.value = act.targetId || "";

      const makeTriBoolSelect = (field, optionsList) => {
        const sel = document.createElement("select");
        sel.className = "dga_select_input";
        sel.style.cssText = "font-size:11px; padding:3px 6px;";
        optionsList.forEach(([v, lbl]) => {
          const o = document.createElement("option");
          o.value = v;
          o.textContent = lbl;
          sel.appendChild(o);
        });
        sel.value = act[field] === true ? "true" : act[field] === false ? "false" : "";
        sel.addEventListener("change", () => {
          if (sel.value === "") delete act[field];
          else act[field] = sel.value === "true";
          markDirty();
        });
        return sel;
      };

      const makeOptionalFieldInput = (field, placeholder, width) => {
        const inp = document.createElement("input");
        inp.type = "text";
        inp.className = "dga_text_input";
        inp.placeholder = placeholder;
        inp.style.cssText = "font-size:11px; padding:3px 6px; width:" + width + ";";
        inp.value = act[field] != null ? String(typeof act[field] === "object" ? JSON.stringify(act[field]) : act[field]) : "";
        inp.addEventListener("change", () => {
          const raw = inp.value.trim();
          if (!raw) {
            delete act[field];
          } else if (raw.startsWith("{")) {
            try { act[field] = JSON.parse(raw); } catch (_) { act[field] = raw; }
          } else {
            act[field] = parseTypedLiteral(raw);
          }
          markDirty();
        });
        return inp;
      };

      row.append(
        targetSel,
        makeTriBoolSelect("flipped", [["", "Flip: Keep"], ["true", "Flip: Mirrored"], ["false", "Flip: Normal"]]),
        makeTriBoolSelect("visible", [["", "Visibility: Keep"], ["true", "Show Element"], ["false", "Hide Element"]]),
        makeOptionalFieldInput("rotation", "Rotate ° (e.g. 90)", "95px"),
        makeOptionalFieldInput("x", "X px", "66px"),
        makeOptionalFieldInput("y", "Y px", "66px"),
        makeOptionalFieldInput("scale", "Scale (1.0)", "78px"),
        makeOptionalFieldInput("fx", "Glow (gold/danger/none)", "130px")
      );
    //=========This code for "Render Transform / Move / Flip Element Visual Action Controls"=========
    } else if (act.type === "show_banner" || act.type === "log_event") {
      const enKey = act.type === "show_banner" ? "text_en" : "en";
      const arKey = act.type === "show_banner" ? "text_ar" : "ar";
      row.append(
        makeTextInput(enKey, "English text...", "150px"),
        makeTextInput(arKey, "النص بالعربية...", "150px")
      );
    //=========This code for "Render Open Game Rulebook Visual Action Control"=========
    } else if (act.type === "open_rulebook") {
      row.appendChild(makeTextInput("gameId", "Game ID (blank = current)", "165px"));
    //=========This code for "Render Open Game Rulebook Visual Action Control"=========
    } else if (act.type === "propose_vote") {
      row.append(
        makeTextInput("title_en", "Vote question (EN)...", "155px"),
        makeTextInput("title_ar", "سؤال التصويت (AR)...", "155px")
      );
    //=========This code for "Render Customizable Stage Message, Vote Prompt, and Cinematic Banner Controls"=========
    } else if (act.type === "stage_message") {
      const makeSimpleSelect = (field, optionsList, defaultVal, rerender = false) => {
        const sel = document.createElement("select");
        sel.className = "dga_select_input";
        sel.style.cssText = "font-size:11px; padding:3px 6px;";
        optionsList.forEach(([v, lbl]) => {
          const o = document.createElement("option");
          o.value = v;
          o.textContent = lbl;
          sel.appendChild(o);
        });
        if (!act[field]) act[field] = defaultVal;
        sel.value = act[field];
        sel.addEventListener("change", () => {
          act[field] = sel.value;
          markDirty();
          if (rerender) renderRulesList();
        });
        return sel;
      };

      const audienceSel = makeSimpleSelect("audience", [
        ["all", "To: Everyone"],
        ["actor", "To: Triggerer Only"],
        ["turn_seat", "To: Active Turn Seat"],
        ["others", "To: Everyone Except Triggerer"],
        ["seats", "To: Specific Seat(s)"]
      ], "all", true);

      const presetSel = makeSimpleSelect("preset", [
        ["info", "Style: Info (Blue)"],
        ["success", "Style: Success (Green)"],
        ["warning", "Style: Warning (Amber)"],
        ["error", "Style: Error (Red)"],
        ["epic", "Style: Epic (Purple)"]
      ], "info");

      const sizeSel = makeSimpleSelect("size", [
        ["sm", "Size: Small Toast"],
        ["md", "Size: Medium Alert"],
        ["lg", "Size: Large Callout"]
      ], "md");

      const posSel = makeSimpleSelect("position", [
        ["top_center", "Pos: Top Center"],
        ["center", "Pos: Center"],
        ["bottom_center", "Pos: Bottom Center"],
        ["top_left", "Pos: Top Left"],
        ["top_right", "Pos: Top Right"],
        ["bottom_left", "Pos: Bottom Left"],
        ["bottom_right", "Pos: Bottom Right"]
      ], "top_center");

      const animSel = makeSimpleSelect("animation", [
        ["fade", "Anim: Fade"],
        ["swoosh", "Anim: Swoosh Slide"],
        ["pulse", "Anim: Pop Pulse"],
        ["shake", "Anim: Error Shake"]
      ], "fade");

      row.append(audienceSel);
      if (act.audience === "seats") {
        row.append(makeTextInput("targetSeats", "Seats e.g. 1,3 or $ctx.targetSeat", "150px"));
      }

      row.append(
        presetSel,
        sizeSel,
        posSel,
        animSel,
        makeTextInput("durationMs", "Duration ms (3500)", "115px"),
        makeTextInput("icon", "Icon (opt)", "72px"),
        makeTextInput("bgColor", "BG color (opt)", "95px"),
        makeTextInput("borderColor", "Border color (opt)", "105px"),
        makeTextInput("textColor", "Text color (opt)", "95px"),
        makeTextInput("text_en", "Message EN ({player}, {target}, {value})...", "220px"),
        makeTextInput("text_ar", "الرسالة بالعربية ({player}, {target}, {value})...", "220px")
      );
    } else if (act.type === "interactive_prompt") {
      const makeOptionSelect = (field, optionsList, defaultVal) => {
        const sel = document.createElement("select");
        sel.className = "dga_select_input";
        sel.style.cssText = "font-size:11px; padding:3px 6px;";
        optionsList.forEach(([v, lbl]) => {
          const o = document.createElement("option");
          o.value = v;
          o.textContent = lbl;
          sel.appendChild(o);
        });
        if (!act[field]) act[field] = defaultVal;
        sel.value = act[field];
        sel.addEventListener("change", () => {
          act[field] = sel.value;
          markDirty();
          renderRulesList();
        });
        return sel;
      };

      const isVoteMode = act.mode === "unanimous_vote" || act.mode === "majority_vote";

      const modeSel = makeOptionSelect("mode", [
        ["ready_check", "Mode: Ready Check (Everyone Confirms)"],
        ["unanimous_vote", "Mode: Unanimous Vote (All Must Agree)"],
        ["majority_vote", "Mode: Majority Vote (Host Breaks Ties)"]
      ], "ready_check");

      const themeSel = makeOptionSelect("theme", [
        ["red", "Pulse: Slow Red"],
        ["yellow", "Pulse: Slow Yellow"],
        ["green", "Pulse: Slow Green"],
        ["blue", "Pulse: Slow Blue"],
        ["gold", "Pulse: Slow Gold"]
      ], isVoteMode ? "yellow" : "red");

      const effectSel = makeOptionSelect("complete_effect", [
        ["shatter", "On Complete: Shatter + Big Center Text"],
        ["swoosh_green", "On Complete: Green Left→Center(3s)→Right Swoosh"],
        ["pulse_yellow", "On Complete: Slow-Pulsing Callout"]
      ], isVoteMode ? "swoosh_green" : "shatter");

      const hostChkLabel = document.createElement("label");
      hostChkLabel.style.cssText = "display:inline-flex; align-items:center; gap:4px; font-size:11px; color:#cbd5e1; cursor:pointer;";
      const hostChk = document.createElement("input");
      hostChk.type = "checkbox";
      hostChk.checked = Boolean(act.hostOnly);
      hostChk.addEventListener("change", () => {
        act.hostOnly = hostChk.checked;
        markDirty();
        renderRulesList();
      });
      hostChkLabel.append(hostChk, document.createTextNode("Host Only"));

      row.append(
        modeSel,
        themeSel,
        effectSel,
        hostChkLabel,
        makeTextInput("prompt_en", "Prompt EN (use {player})...", "215px"),
        makeTextInput("prompt_ar", "نص الرسالة AR (استخدم {player})...", "215px"),
        makeTextInput("accept_label_en", "Accept Btn EN", "110px"),
        makeTextInput("accept_label_ar", "زر الموافقة AR", "110px")
      );

      if (isVoteMode) {
        row.append(
          makeTextInput("decline_label_en", "Decline Btn EN", "105px"),
          makeTextInput("decline_label_ar", "زر الرفض AR", "105px"),
          makeTextInput("fail_en", "On Fail EN...", "175px"),
          makeTextInput("fail_ar", "عند الرفض AR...", "175px")
        );
      }

      if (act.hostOnly) {
        row.append(
          makeTextInput("nonTarget_en", "Waiting Note EN (for non-hosts)...", "185px"),
          makeTextInput("nonTarget_ar", "رسالة الانتظار AR...", "185px")
        );
      }

      row.append(
        makeTextInput("complete_en", "On Complete EN...", "185px"),
        makeTextInput("complete_ar", "عند الاكتمال AR...", "185px")
      );

      const codeRow = document.createElement("div");
      codeRow.style.cssText = "width:100%; display:grid; grid-template-columns:" + (isVoteMode ? "1fr 1fr" : "1fr") + "; gap:6px; margin-top:4px;";

      const passArea = document.createElement("textarea");
      passArea.className = "dga_textarea_input";
      passArea.rows = 2;
      passArea.placeholder = "Optional On-Pass JS Code (runs on host when passed)...";
      passArea.style.cssText = "width:100%; box-sizing:border-box; font-family:Consolas,monospace; font-size:11px; background:#06090e; color:#34d399; padding:5px 7px;";
      passArea.value = act.onPassCode || "";
      passArea.addEventListener("change", () => { act.onPassCode = passArea.value; markDirty(); });
      codeRow.appendChild(passArea);

      if (isVoteMode) {
        const failArea = document.createElement("textarea");
        failArea.className = "dga_textarea_input";
        failArea.rows = 2;
        failArea.placeholder = "Optional On-Fail JS Code (runs on host when declined/failed)...";
        failArea.style.cssText = "width:100%; box-sizing:border-box; font-family:Consolas,monospace; font-size:11px; background:#06090e; color:#f87171; padding:5px 7px;";
        failArea.value = act.onFailCode || "";
        failArea.addEventListener("change", () => { act.onFailCode = failArea.value; markDirty(); });
        codeRow.appendChild(failArea);
      }

      row.appendChild(codeRow);
    } else if (act.type === "cinematic_banner") {
      const styleSel = document.createElement("select");
      styleSel.className = "dga_select_input";
      styleSel.style.cssText = "font-size:11px; padding:3px 6px;";
      [
        ["swoosh_green", "Style: swoosh_green (Left → 3s Center → Right)"],
        ["shatter_callout", "Style: shatter_callout (Shatter + Big Text)"],
        ["fail_callout", "Style: fail_callout (Red Failure Banner)"],
        ["pulse_red", "Style: pulse_red (Slow-Pulsing Red Card)"],
        ["pulse_yellow", "Style: pulse_yellow (Slow-Pulsing Yellow Card)"]
      ].forEach(([v, lbl]) => {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = lbl;
        styleSel.appendChild(o);
      });
      if (!act.style) act.style = "swoosh_green";
      styleSel.value = act.style;
      styleSel.addEventListener("change", () => { act.style = styleSel.value; markDirty(); });

      row.append(
        styleSel,
        makeTextInput("text_en", "English text (use {player})...", "190px"),
        makeTextInput("text_ar", "النص بالعربية...", "190px")
      );
    //=========This code for "Render Customizable Stage Message, Vote Prompt, and Cinematic Banner Controls"=========
    } else if (act.type === "set_input_locked") {
      const lockSel = document.createElement("select");
      lockSel.className = "dga_select_input";
      lockSel.style.cssText = "font-size:11px; padding:3px 6px;";
      [["true", "🔒 Lock Input"], ["false", "🔓 Unlock Input"]].forEach(([v, lbl]) => {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = lbl;
        lockSel.appendChild(o);
      });
      lockSel.value = String(Boolean(act.locked));
      lockSel.addEventListener("change", () => { act.locked = lockSel.value === "true"; markDirty(); });
      row.appendChild(lockSel);
    //=========This code for "Render roll_dice Visual Action Controls in Logic Forger"=========
    } else if (act.type === "roll_dice") {
      if (act.sides == null || act.sides === "") act.sides = 6;
      row.append(
        makeTextInput("sides", "Sides (default 6)", "105px"),
        makeTextInput("saveToVar", "Save to Var (optional)", "145px")
      );
    //=========This code for "Render move_pawn_to_zone Visual Action Controls in Logic Forger"=========
    } else if (act.type === "move_pawn_to_zone") {
      row.append(
        makeTextInput("pawnId", "Pawn ID (e.g. pawn_1 or $ctx.targetId)", "175px"),
        makeTextInput("zoneId", "Target Zone ID (or blank to clear)", "185px")
      );
    //=========This code for "Render run_card_effect Visual Action Controls in Logic Forger"=========
    } else if (act.type === "run_card_effect") {
      row.appendChild(makeTextInput("effectCode", "Effect Code (or $ctx.effect_code)", "215px"));
    //=========This code for "Render run_card_effect Visual Action Controls in Logic Forger"=========
    //=========This code for "Render move_pawn_to_zone Visual Action Controls in Logic Forger"=========
    //=========This code for "Render roll_dice Visual Action Controls in Logic Forger"=========
    } else if (act.type === "end_match") {
      row.append(
        makeTextInput("winner", "Winner (team / seat)", "110px"),
        makeTextInput("banner_en", "Victory/Defeat EN", "140px"),
        makeTextInput("banner_ar", "النص بالعربية", "140px")
      );
    }

    const delActBtn = document.createElement("button");
    delActBtn.type = "button";
    delActBtn.className = "dga_btn_mini";
    delActBtn.style.cssText = "margin-left:auto; background:#7f1d1d; color:#fca5a5; border-color:#991b1b;";
    delActBtn.textContent = "✖";
    delActBtn.addEventListener("click", () => {
      rule.then.splice(aIdx, 1);
      markDirty();
      renderRulesList();
    });
    row.appendChild(delActBtn);
    return row;
  }

  function openHelpGuideModal() {
    let modal = document.getElementById("dga_lf_help_modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "dga_lf_help_modal";
      modal.className = "dga_modal_backdrop";
      modal.style.zIndex = "12500";
      modal.innerHTML =
        '<div class="dga_modal_window" style="width:min(760px, 95vw); max-height:86vh; display:flex; flex-direction:column; padding:18px 20px; box-sizing:border-box;">' +
          '<div class="dga_modal_header" style="flex-shrink:0;">' +
            '<h3>📘 Logic Forger & Code Expression Guide</h3>' +
            '<button type="button" class="dga_btn dga_btn_danger" id="dga_lf_help_close">X</button>' +
          '</div>' +
          '<div style="overflow-y:auto; flex:1; padding-right:6px; display:flex; flex-direction:column; gap:12px; margin-top:12px; font-size:12px; line-height:1.55; color:#cbd5e1;">' +
            '<section style="background:#101522; border:1px solid #1e293b; border-radius:6px; padding:10px 12px;">' +
              '<h4 style="margin:0 0 6px 0; color:#38bdf8;">1. Visual Blocks vs. Code Mode (Use Both Together)</h4>' +
              '<p style="margin:0;">Every rule follows <strong>WHEN (Trigger) → IF (Condition) → THEN (Actions)</strong>. You can mix <strong>Visual Blocks</strong> (dropdowns & forms) and <strong>Code Expressions</strong> inside the same rule.</p>' +
            '</section>' +
            '<section style="background:#101522; border:1px solid #1e293b; border-radius:6px; padding:10px 12px;">' +
              '<h4 style="margin:0 0 6px 0; color:#f59e0b;">2. Available State Objects in Code Mode</h4>' +
              '<ul style="margin:0; padding-left:18px;">' +
                '<li><code>vars.<name></code> — Read or modify global game variables (e.g. <code>vars.level</code>, <code>vars.lives -= 1</code>).</li>' +
                '<li><code>seatVars[seatIndex].<name></code> — Read or modify per-seat variables (e.g. <code>seatVars[ctx.actorSeat].health -= 2</code>).</li>' +
                //=========This code for "Document on_element_hold ctx fields in Help Guide"=========
                '<li><code>ctx</code> — Event details for the current trigger: <code>ctx.actorSeat</code> (seat who clicked), <code>ctx.targetId</code> (clicked container/button), <code>ctx.instanceId</code>, and any card field like <code>ctx.number</code> or <code>ctx.card_value</code>. For <code>on_element_hold</code> (450ms hold), <code>ctx.kind</code> is <code>"card"</code> or <code>"container"</code> alongside <code>ctx.targetId</code> and <code>ctx.instanceId</code> (when holding a card).</li>' +
                //=========This code for "Document on_element_hold ctx fields in Help Guide"=========
                '<li><code>containers[\'<id>\'].items.length</code> — Number of cards currently inside a deck, discard pile, or slot.</li>' +
                //=========This code for "Document Transforms State Object in Help Guide"=========
                '<li><code>transforms[\'<id>\']</code> — Live transform state (<code>flipped</code>, <code>rotation</code>, <code>x</code>, <code>y</code>, <code>scale</code>, <code>visible</code>, <code>fx</code>) for any table element.</li>' +
                //=========This code for "Document Transforms State Object in Help Guide"=========
              '</ul>' +
            '</section>' +
            '<section style="background:#101522; border:1px solid #1e293b; border-radius:6px; padding:10px 12px;">' +
              '<h4 style="margin:0 0 6px 0; color:#fbbf24;">3. Writing Code Conditions (IF → Custom Code Expression)</h4>' +
              '<p style="margin:0 0 6px 0;">Type any JavaScript boolean expression. Built-in helper functions available in IF expressions:</p>' +
              '<pre style="background:#06090e; color:#fbbf24; padding:8px; border-radius:4px; font-family:Consolas,monospace; font-size:11.5px; margin:0; overflow-x:auto;">' +
                'vars.lives > 0 && vars.level < 12\n' +
                'anyHandLower(\'number\', ctx.number)\n' +
                'allSeats(\'focused\', true)\n' +
                'count(\'dga_number_deck\') === 0' +
              '</pre>' +
            '</section>' +
            '<section style="background:#101522; border:1px solid #1e293b; border-radius:6px; padding:10px 12px;">' +
              '<h4 style="margin:0 0 6px 0; color:#34d399;">4. Writing Code Actions (THEN → + Code Block)</h4>' +
              '<p style="margin:0 0 6px 0;">Mutate variables directly and call built-in tabletop functions:</p>' +
              '<pre style="background:#06090e; color:#34d399; padding:8px; border-radius:4px; font-family:Consolas,monospace; font-size:11.5px; margin:0; overflow-x:auto;">' +
                '// Shuffle & deal cards equal to current level:\n' +
                'shuffle(\'dga_number_deck\');\n' +
                'deal(\'dga_number_deck\', vars.level, true, 110);\n\n' +
                '// Penalize out-of-order play & discard lower cards:\n' +
                'vars.lives -= 1;\n' +
                'discardLower(\'number\', ctx.number, \'dga_discard_pile\');\n' +
                'banner(\'Wrong order! -1 Life\', \'ترتيب خاطئ! -1 حياة\', 2500);\n\n' +
                '// Update a Player Mat field or trigger an icon glow:\n' +
                'seatVars[ctx.actorSeat].health -= 2;\n' +
                'mat(\'player_mat_1\', { health: seatVars[ctx.actorSeat].health });\n' +
                'matLayerFX(\'player_mat_1\', \'damage_icon\', { animation: \'glow_aura\' });\n\n' +
                //=========This code for "Document Element Transform Helpers in Help Guide"=========
                '// Flip, rotate, move, hide/show, or glow any table element:\n' +
                'flip(\'role_card_1\', true);\n' +
                'rotate(\'hero_slot_1\', 90);\n' +
                'moveTo(\'round_marker\', 640, 220);\n' +
                'setVisible(\'bonus_token\', false);\n' +
                'setElementFx(\'play_slot\', \'gold\');' +
                //=========This code for "Document movePawnToZone Helper in Logic Guide"=========
                '\n\n// Move a pawn into a zone (auto-arranges multiple pawns side-by-side):\n' +
                'movePawnToZone(\'pawn_seat_1\', \'track_space_3\');' +
                //=========This code for "Document movePawnToZone Helper in Logic Guide"=========
                //=========This code for "Document Element Transform Helpers in Help Guide"=========
              '</pre>' +
            '</section>' +
            //=========This code for "Document Interactive Team Prompts and Named Cinematic Banners in Help Guide"=========
            '<section style="background:#101522; border:1px solid #1e293b; border-radius:6px; padding:10px 12px;">' +
              '<h4 style="margin:0 0 6px 0; color:#c084fc;">5. Interactive Team Prompts & Named Stage Cinematics</h4>' +
              '<p style="margin:0 0 6px 0;">Use Visual Blocks (<strong>🎬 Interactive Team Prompt</strong> / <strong>✨ Cinematic Stage Banner</strong>) or call them by exact preset name in Code Mode. Use <code>{player}</code> to inject the triggering player\'s name automatically:</p>' +
              '<ul style="margin:0 0 8px 0; padding-left:18px;">' +
                '<li><strong>Named Banner Styles:</strong> <code>\'swoosh_green\'</code> (fast from left, pauses ~3s in center, flashes right), <code>\'shatter_callout\'</code> (shatters active prompt card into shards + big center text), <code>\'fail_callout\'</code> (red shake alert), <code>\'pulse_red\'</code>, <code>\'pulse_yellow\'</code>.</li>' +
                '<li><strong>Prompt Modes:</strong> <code>\'ready_check\'</code> (all seated humans click confirm), <code>\'unanimous_vote\'</code> (first decline fails immediately), and <code>\'majority_vote\'</code> (every human votes ✅/❌; majority wins, host breaks ties). Bots auto-confirm.</li>' +
                '<li><strong>Audience-Targeted Stage Messages:</strong> Use the <strong>💬 Stage Message / Alert</strong> visual block or call <code>stageMessage({ audience: \'actor\', preset: \'error\', position: \'top_center\', animation: \'shake\', text_en: \'Not your turn!\', text_ar: \'ليس دورك!\' })</code>.</li>' +
              '</ul>' +
              '<pre style="background:#06090e; color:#e879f9; padding:8px; border-radius:4px; font-family:Consolas,monospace; font-size:11.5px; margin:0; overflow-x:auto;">' +
                '// 1. Ready-Check Prompt (Slow-Pulsing Red -> Shatters when all confirm):\n' +
                'promptReady({\n' +
                '  theme: \'red\',\n' +
                '  prompt_en: \'Player {player} is requesting your focus on the game\',\n' +
                '  prompt_ar: \'اللاعب {player} يطلب تركيزكم على اللعبة\',\n' +
                '  accept_label_en: \'I am focused\', accept_label_ar: \'أنا مستعد ومركز\',\n' +
                '  complete_effect: \'shatter\',\n' +
                '  complete_en: \'Everyone is focused now!\', complete_ar: \'الجميع مستعد ومركز الآن!\'\n' +
                '}, () => { setAllSeats(\'focus_ready\', true); });\n\n' +
                '// 2. Unanimous Vote Prompt (Slow-Pulsing Yellow -> Green Swoosh or Fail):\n' +
                'promptVote({\n' +
                '  theme: \'yellow\',\n' +
                '  prompt_en: \'Player {player} is suggesting using a star\',\n' +
                '  prompt_ar: \'اللاعب {player} يقترح استخدام نجمة\',\n' +
                '  accept_label_en: \'Of course\', accept_label_ar: \'بالتأكيد\',\n' +
                '  decline_label_en: \'Decline\', decline_label_ar: \'رفض\',\n' +
                '  complete_effect: \'swoosh_green\',\n' +
                '  complete_en: \'Everyone has agreed to the voting!\', complete_ar: \'وافق الجميع على التصويت!\',\n' +
                '  fail_en: \'Vote failed, no stars are used\', fail_ar: \'فشل التصويت، لم يتم استخدام أي نجوم\'\n' +
                '}, () => { vars.stars -= 1; }, () => { log(\'Vote declined\', \'تم رفض التصويت\'); });\n\n' +
                '// 3. Standalone Named Cinematic Banner:\n' +
                'cinematicBanner(\'swoosh_green\', \'Everyone has agreed to the voting!\', \'وافق الجميع على التصويت!\');' +
              '</pre>' +
            '</section>' +
            //=========This code for "Document Interactive Team Prompts and Named Cinematic Banners in Help Guide"=========
          '</div>' +
          '<div style="display:flex; justify-content:flex-end; margin-top:12px; flex-shrink:0;">' +
            '<button type="button" class="dga_btn dga_btn_primary" id="dga_lf_help_dismiss">Got It</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);
      modal.querySelector("#dga_lf_help_close").onclick = () => modal.classList.add("dga_hidden");
      modal.querySelector("#dga_lf_help_dismiss").onclick = () => modal.classList.add("dga_hidden");
      modal.addEventListener("pointerdown", (e) => { if (e.target === modal) modal.classList.add("dga_hidden"); });
    }
    modal.classList.remove("dga_hidden");
  }

  //=========This code for "Card Effects Registry Modal in Logic Forger"=========
  function openCardEffectsModal() {
    let modal = document.getElementById("dga_lf_card_effects_modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "dga_lf_card_effects_modal";
      modal.className = "dga_modal_backdrop";
      modal.style.zIndex = "12200";
      modal.innerHTML =
        '<div class="dga_modal_window" style="width:min(860px, 95vw); max-height:88vh; display:flex; flex-direction:column; padding:16px 18px; box-sizing:border-box;">' +
          '<div class="dga_modal_header" style="flex-shrink:0;">' +
            '<h3 style="margin:0; color:#38bdf8;">🃏 Card Effects Registry (<span id="dga_lf_ce_game_label"></span>)</h3>' +
            '<button type="button" class="dga_btn dga_btn_danger" id="dga_lf_ce_close">X</button>' +
          '</div>' +
          '<div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-top:10px; flex-shrink:0;">' +
            '<input type="text" id="dga_lf_ce_search" class="dga_text_input" placeholder="🔍 Search effect code, name, or category..." style="flex:1; min-width:200px; font-size:12px;" />' +
            '<button type="button" class="dga_btn dga_btn_primary" id="dga_lf_ce_add" style="font-size:12px; padding:6px 12px;">+ Add Effect Handler</button>' +
          '</div>' +
          '<div style="margin-top:8px; padding:6px 10px; background:#06090e; border:1px solid #1e293b; border-radius:6px; font-size:11px; color:#94a3b8; flex-shrink:0;">' +
            '<strong style="color:#34d399;">Helpers:</strong> <code>vars</code>, <code>seatVars</code>, <code>ctx</code>, <code>containers</code>, <code>instances</code>, <code>move</code>, <code>draw</code>, <code>deal</code>, <code>shuffle</code>, <code>movePawnToZone</code>, <code>rollDice</code>, <code>promptChoice</code>, <code>stageMessage</code>, <code>log</code>, <code>runCardEffect</code>' +
          '</div>' +
          '<div id="dga_lf_ce_discovered" style="margin-top:8px; flex-shrink:0;"></div>' +
          '<div id="dga_lf_ce_list" style="overflow-y:auto; flex:1; display:flex; flex-direction:column; gap:10px; margin-top:10px; padding-right:4px;"></div>' +
          '<div style="display:flex; justify-content:flex-end; margin-top:12px; flex-shrink:0;">' +
            '<button type="button" class="dga_btn dga_btn_primary" id="dga_lf_ce_done">Done</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);
      const closeModal = () => modal.classList.add("dga_hidden");
      modal.querySelector("#dga_lf_ce_close").onclick = closeModal;
      modal.querySelector("#dga_lf_ce_done").onclick = closeModal;
      modal.addEventListener("pointerdown", (e) => { if (e.target === modal) closeModal(); });
      modal.querySelector("#dga_lf_ce_search").addEventListener("input", renderCardEffectsModalBody);
      modal.querySelector("#dga_lf_ce_add").addEventListener("click", () => {
        const cfg = st().logicConfig;
        if (!cfg.card_effects || typeof cfg.card_effects !== "object") cfg.card_effects = {};
        let n = Object.keys(cfg.card_effects).length + 1;
        while (cfg.card_effects["effect_" + n]) n++;
        const newKey = "effect_" + n;
        cfg.card_effects[newKey] = { name: "Effect " + n, category: "Special", description: "", code: "" };
        markDirty();
        renderCardEffectsModalBody();
      });
    }
    modal.querySelector("#dga_lf_ce_game_label").textContent = st().gameId || "global";
    renderCardEffectsModalBody();
    modal.classList.remove("dga_hidden");
  }

  function renderCardEffectsModalBody() {
    const modal = document.getElementById("dga_lf_card_effects_modal");
    if (!modal) return;
    const cfg = st().logicConfig;
    if (!cfg.card_effects || typeof cfg.card_effects !== "object") cfg.card_effects = {};
    const q = (modal.querySelector("#dga_lf_ce_search")?.value || "").trim().toLowerCase();

    const catColors = {
      "Combat": "#ef4444",
      "Card Draw": "#3b82f6",
      "Movement": "#10b981",
      "Bad Stuff": "#f97316",
      "Economy": "#eab308",
      "Setup": "#06b6d4",
      "Special": "#a855f7"
    };

    const discoveredHost = modal.querySelector("#dga_lf_ce_discovered");
    if (discoveredHost) {
      discoveredHost.replaceChildren();
      const foundCodes = new Map();
      (st().elements || []).forEach((el) => {
        const p = el?.payload_data;
        if (!p || typeof p !== "object") return;
        ["effect_code", "bad_stuff_code"].forEach((k) => {
          const val = typeof p[k] === "string" ? p[k].trim() : "";
          if (val && !foundCodes.has(val)) foundCodes.set(val, k);
        });
      });
      const missing = Array.from(foundCodes.entries()).filter(([code]) => !Object.prototype.hasOwnProperty.call(cfg.card_effects, code));
      if (missing.length > 0) {
        const box = document.createElement("div");
        box.style.cssText = "padding:8px 10px; background:#0f172a; border:1px solid #334155; border-radius:6px;";
        const title = document.createElement("div");
        title.style.cssText = "font-size:11px; color:#fbbf24; font-weight:700; margin-bottom:6px;";
        title.textContent = `🔍 Discovered Unhandled effect_code / bad_stuff_code Keys in Elements (${missing.length}):`;
        box.appendChild(title);
        const chips = document.createElement("div");
        chips.style.cssText = "display:flex; flex-wrap:wrap; gap:6px;";
        missing.forEach(([code, srcKey]) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "dga_btn_mini";
          btn.style.cssText = "background:#1e293b; color:#e2e8f0; border:1px solid #475569; font-size:11px; padding:3px 8px; cursor:pointer;";
          btn.textContent = `+ Create "${code}" (${srcKey})`;
          btn.addEventListener("click", () => {
            cfg.card_effects[code] = {
              name: code,
              category: srcKey === "bad_stuff_code" ? "Bad Stuff" : "Special",
              description: "",
              code: ""
            };
            markDirty();
            renderCardEffectsModalBody();
          });
          chips.appendChild(btn);
        });
        box.appendChild(chips);
        discoveredHost.appendChild(box);
      }
    }

    const listEl = modal.querySelector("#dga_lf_ce_list");
    listEl.replaceChildren();
    const entries = Object.entries(cfg.card_effects).filter(([code, entry]) => {
      if (!q) return true;
      return code.toLowerCase().includes(q) ||
        String(entry?.name || "").toLowerCase().includes(q) ||
        String(entry?.category || "").toLowerCase().includes(q) ||
        String(entry?.description || "").toLowerCase().includes(q);
    });

    if (!entries.length) {
      const empty = document.createElement("div");
      empty.style.cssText = "padding:24px; text-align:center; color:#64748b; border:1px dashed #334155; border-radius:6px;";
      empty.textContent = q ? "No card effect handlers match your search." : "No card effect handlers registered yet. Click '+ Add Effect Handler' to create one.";
      listEl.appendChild(empty);
      return;
    }

    entries.forEach(([effectCode, entry]) => {
      const card = document.createElement("div");
      card.style.cssText = "background:#101522; border:1px solid #1e293b; border-radius:8px; padding:10px 12px; display:flex; flex-direction:column; gap:8px;";

      const topRow = document.createElement("div");
      topRow.style.cssText = "display:flex; flex-wrap:wrap; gap:6px; align-items:center;";

      const catColor = catColors[entry.category] || "#a855f7";
      const badge = document.createElement("span");
      badge.style.cssText = `background:${catColor}22; color:${catColor}; border:1px solid ${catColor}66; padding:2px 8px; border-radius:999px; font-size:10.5px; font-weight:700;`;
      badge.textContent = entry.category || "Special";

      const codeInp = document.createElement("input");
      codeInp.type = "text";
      codeInp.className = "dga_text_input";
      codeInp.placeholder = "effect_code";
      codeInp.title = "Effect Code Key";
      codeInp.style.cssText = "font-family:monospace; font-size:12px; color:#38bdf8; width:170px; padding:4px 7px;";
      codeInp.value = effectCode;
      codeInp.addEventListener("change", () => {
        const nextKey = codeInp.value.trim();
        if (!nextKey || nextKey === effectCode) { codeInp.value = effectCode; return; }
        if (Object.prototype.hasOwnProperty.call(cfg.card_effects, nextKey)) {
          alert("An effect handler with code '" + nextKey + "' already exists.");
          codeInp.value = effectCode;
          return;
        }
        const reordered = {};
        Object.entries(cfg.card_effects).forEach(([k, v]) => {
          reordered[k === effectCode ? nextKey : k] = v;
        });
        cfg.card_effects = reordered;
        markDirty();
        renderCardEffectsModalBody();
      });

      const nameInp = document.createElement("input");
      nameInp.type = "text";
      nameInp.className = "dga_text_input";
      nameInp.placeholder = "Display Name";
      nameInp.style.cssText = "font-size:12px; flex:1; min-width:140px; padding:4px 7px;";
      nameInp.value = entry.name || "";
      nameInp.addEventListener("change", () => { entry.name = nameInp.value; markDirty(); });

      const catSel = document.createElement("select");
      catSel.className = "dga_select_input";
      catSel.style.cssText = "font-size:11.5px; padding:4px 6px;";
      ["Combat", "Card Draw", "Movement", "Bad Stuff", "Economy", "Setup", "Special"].forEach((cName) => {
        const o = document.createElement("option");
        o.value = cName;
        o.textContent = cName;
        catSel.appendChild(o);
      });
      catSel.value = entry.category || "Special";
      catSel.addEventListener("change", () => {
        entry.category = catSel.value;
        markDirty();
        renderCardEffectsModalBody();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "dga_btn_mini";
      delBtn.style.cssText = "background:#7f1d1d; color:#fca5a5; border-color:#991b1b; padding:4px 8px;";
      delBtn.textContent = "🗑️";
      delBtn.title = "Delete Effect Handler";
      delBtn.addEventListener("click", () => {
        delete cfg.card_effects[effectCode];
        markDirty();
        renderCardEffectsModalBody();
      });

      topRow.append(badge, codeInp, nameInp, catSel, delBtn);

      const descInp = document.createElement("input");
      descInp.type = "text";
      descInp.className = "dga_text_input";
      descInp.placeholder = "Plain-English description of what this effect does...";
      descInp.style.cssText = "font-size:11.5px; width:100%; box-sizing:border-box; padding:4px 8px;";
      descInp.value = entry.description || "";
      descInp.addEventListener("change", () => { entry.description = descInp.value; markDirty(); });

      const codeArea = document.createElement("textarea");
      codeArea.className = "dga_textarea_input";
      codeArea.rows = 3;
      codeArea.placeholder = "// JS effect code (runs on host with vars, seatVars, ctx, move, draw, log...)";
      codeArea.style.cssText = "width:100%; box-sizing:border-box; font-family:Consolas,monospace; font-size:11.5px; background:#06090e; color:#34d399; padding:6px 8px; border-radius:4px;";
      codeArea.value = entry.code || "";
      codeArea.addEventListener("change", () => { entry.code = codeArea.value; markDirty(); });

      card.append(topRow, descInp, codeArea);
      listEl.appendChild(card);
    });
  }
  //=========This code for "Card Effects Registry Modal in Logic Forger"=========

  //=========This code for "Game Logic Blueprint Reader & Editor Modal in Logic Forger"=========
  function openGameBlueprintModal() {
    let modal = document.getElementById("dga_lf_blueprint_modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "dga_lf_blueprint_modal";
      modal.className = "dga_modal_backdrop";
      modal.style.zIndex = "12250";
      modal.innerHTML =
        '<div class="dga_modal_window" style="width:min(900px, 95vw); max-height:88vh; display:flex; flex-direction:column; padding:16px 18px; box-sizing:border-box;">' +
          '<div class="dga_modal_header" style="flex-shrink:0; gap:10px; flex-wrap:wrap;">' +
            '<h3 style="margin:0; color:#38bdf8;">📖 Game Logic Blueprint (<span id="dga_lf_bp_game_label"></span>)</h3>' +
            '<div style="display:flex; gap:6px; align-items:center; margin-left:auto;">' +
              '<button type="button" class="dga_btn dga_btn_primary" id="dga_lf_bp_mode_reader" style="font-size:11.5px; padding:5px 10px;">👁️ Reader View</button>' +
              '<button type="button" class="dga_btn dga_btn_secondary" id="dga_lf_bp_mode_edit" style="font-size:11.5px; padding:5px 10px;">✏️ Edit Blueprint</button>' +
              '<button type="button" class="dga_btn dga_btn_secondary" id="dga_lf_bp_copy_all" style="font-size:11.5px; padding:5px 10px;">📋 Copy Complete Blueprint + JSON</button>' +
              '<button type="button" class="dga_btn dga_btn_danger" id="dga_lf_bp_close">X</button>' +
            '</div>' +
          '</div>' +
          '<div id="dga_lf_bp_body" style="overflow-y:auto; flex:1; display:flex; flex-direction:column; gap:12px; margin-top:12px; padding-right:4px;"></div>' +
        '</div>';
      document.body.appendChild(modal);
      const closeModal = () => modal.classList.add("dga_hidden");
      modal.querySelector("#dga_lf_bp_close").onclick = closeModal;
      modal.addEventListener("pointerdown", (e) => { if (e.target === modal) closeModal(); });
      modal.querySelector("#dga_lf_bp_mode_reader").addEventListener("click", () => renderGameBlueprintBody("reader"));
      modal.querySelector("#dga_lf_bp_mode_edit").addEventListener("click", () => renderGameBlueprintBody("edit"));
      modal.querySelector("#dga_lf_bp_copy_all").addEventListener("click", async () => {
        const text = buildCompleteBlueprintMarkdown();
        try {
          await navigator.clipboard.writeText(text);
          const btn = modal.querySelector("#dga_lf_bp_copy_all");
          const orig = btn.textContent;
          btn.textContent = "✅ Copied!";
          setTimeout(() => { btn.textContent = orig; }, 1600);
        } catch (_) {
          alert("Could not copy automatically. Please copy from View / Edit Full JSON.");
        }
      });
    }
    modal.querySelector("#dga_lf_bp_game_label").textContent = st().gameId || "global";
    renderGameBlueprintBody("reader");
    modal.classList.remove("dga_hidden");
  }

  function buildCompleteBlueprintMarkdown() {
    const cfg = st().logicConfig || {};
    const doc = cfg.game_blueprint_doc || {};
    const lines = [
      "# Game Logic Blueprint — " + (st().gameId || "global"),
      "",
      "## Overview & Core Loop",
      doc.overview || "(Not documented yet)",
      "",
      "## Turn Phases & Flow",
      doc.turn_flow || "(Not documented yet)",
      "",
      "## Card payload_data Schema & Conventions",
      doc.card_schema || "(Not documented yet)",
      "",
      "## Containers & State Variables",
      doc.containers_and_vars || "(Not documented yet)",
      "",
      "## Notes",
      doc.notes || "(None)"
    ];
    if (Array.isArray(doc.sections)) {
      doc.sections.forEach((sec) => {
        lines.push("", "## " + (sec.title || "Section"), sec.body || "");
      });
    }
    lines.push("", "## Live logic_config JSON", "```json", JSON.stringify(cfg, null, 2), "```");
    return lines.join("\n");
  }

  function renderGameBlueprintBody(mode) {
    const modal = document.getElementById("dga_lf_blueprint_modal");
    if (!modal) return;
    const body = modal.querySelector("#dga_lf_bp_body");
    const readerBtn = modal.querySelector("#dga_lf_bp_mode_reader");
    const editBtn = modal.querySelector("#dga_lf_bp_mode_edit");
    readerBtn.className = "dga_btn " + (mode === "reader" ? "dga_btn_primary" : "dga_btn_secondary");
    editBtn.className = "dga_btn " + (mode === "edit" ? "dga_btn_primary" : "dga_btn_secondary");

    const cfg = st().logicConfig || {};
    if (!cfg.game_blueprint_doc || typeof cfg.game_blueprint_doc !== "object") {
      cfg.game_blueprint_doc = { overview: "", turn_flow: "", card_schema: "", containers_and_vars: "", notes: "" };
    }
    const doc = cfg.game_blueprint_doc;
    body.replaceChildren();

    const makeSectionCard = (title, accentColor, contentEl) => {
      const sec = document.createElement("section");
      sec.style.cssText = `background:#101522; border:1px solid #1e293b; border-left:4px solid ${accentColor}; border-radius:6px; padding:10px 12px;`;
      const h = document.createElement("h4");
      h.style.cssText = `margin:0 0 6px 0; color:${accentColor}; font-size:13px;`;
      h.textContent = title;
      sec.append(h, contentEl);
      return sec;
    };

    if (mode === "reader") {
      const docFields = [
        ["overview", "Overview & Core Loop", "#38bdf8"],
        ["turn_flow", "Turn Phases & Flow", "#a78bfa"],
        ["card_schema", "Card payload_data Schema & Conventions", "#fbbf24"],
        ["containers_and_vars", "Containers & State Variables", "#34d399"],
        ["notes", "Additional Design Notes", "#f472b6"]
      ];
      docFields.forEach(([key, title, color]) => {
        const pre = document.createElement("div");
        pre.style.cssText = "white-space:pre-wrap; font-size:12px; color:#cbd5e1; line-height:1.55;";
        pre.textContent = (doc[key] && doc[key].trim()) ? doc[key] : "(No notes authored yet — switch to Edit Blueprint to document.)";
        body.appendChild(makeSectionCard(title, color, pre));
      });
      if (Array.isArray(doc.sections)) {
        doc.sections.forEach((sec) => {
          const pre = document.createElement("div");
          pre.style.cssText = "white-space:pre-wrap; font-size:12px; color:#cbd5e1; line-height:1.55;";
          pre.textContent = sec.body || "";
          body.appendChild(makeSectionCard(sec.title || "Custom Section", sec.color || "#38bdf8", pre));
        });
      }

      const varsWrap = document.createElement("div");
      varsWrap.style.cssText = "display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:11.5px;";
      const gList = Object.entries(cfg.variables || {});
      const sList = Object.entries(cfg.seat_variables || {});
      const makeVarTable = (label, list) => {
        const box = document.createElement("div");
        box.style.cssText = "background:#06090e; border:1px solid #1e293b; border-radius:4px; padding:8px;";
        const t = document.createElement("div");
        t.style.cssText = "font-weight:700; color:#e2e8f0; margin-bottom:4px;";
        t.textContent = `${label} (${list.length})`;
        box.appendChild(t);
        if (!list.length) {
          const emp = document.createElement("div");
          emp.style.color = "#64748b";
          emp.textContent = "None defined";
          box.appendChild(emp);
        } else {
          list.forEach(([k, v]) => {
            const r = document.createElement("div");
            r.style.cssText = "display:flex; justify-content:space-between; border-top:1px solid #1e293b; padding:3px 0; font-family:monospace;";
            const initVal = v && typeof v === "object" && Object.hasOwn(v, "initial") ? v.initial : v;
            r.innerHTML = `<span style="color:#38bdf8;">${esc(k)}</span><span style="color:#fbbf24;">${esc(JSON.stringify(initVal))}</span>`;
            box.appendChild(r);
          });
        }
        return box;
      };
      varsWrap.append(makeVarTable("Global Variables", gList), makeVarTable("Per-Seat Variables", sList));
      body.appendChild(makeSectionCard("Live State Variables (Synced)", "#f59e0b", varsWrap));

      const effectsList = Object.entries(cfg.card_effects || {});
      const effWrap = document.createElement("div");
      effWrap.style.cssText = "display:flex; flex-direction:column; gap:4px; font-size:11.5px;";
      if (!effectsList.length) {
        effWrap.textContent = "No card_effects registered.";
        effWrap.style.color = "#64748b";
      } else {
        effectsList.forEach(([code, info]) => {
          const r = document.createElement("div");
          r.style.cssText = "background:#06090e; border:1px solid #1e293b; border-radius:4px; padding:5px 8px;";
          r.innerHTML = `<strong style="color:#38bdf8; font-family:monospace;">${esc(code)}</strong> <span style="color:#a78bfa;">[${esc(info.category || "Special")}]</span> — <span style="color:#cbd5e1;">${esc(info.description || info.name || "")}</span>`;
          effWrap.appendChild(r);
        });
      }
      body.appendChild(makeSectionCard(`Registered Card Effects (${effectsList.length})`, "#c084fc", effWrap));

      const rulesList = Array.isArray(cfg.rules) ? cfg.rules : [];
      const rulesWrap = document.createElement("div");
      rulesWrap.style.cssText = "display:flex; flex-direction:column; gap:4px; font-size:11.5px;";
      if (!rulesList.length) {
        rulesWrap.textContent = "No event rules authored.";
        rulesWrap.style.color = "#64748b";
      } else {
        rulesList.forEach((rule, idx) => {
          const r = document.createElement("div");
          r.style.cssText = "background:#06090e; border:1px solid #1e293b; border-radius:4px; padding:5px 8px; display:flex; gap:8px; align-items:center;";
          const status = rule.enabled === false ? "⏸️" : "✅";
          r.innerHTML = `<span>${status}</span><strong style="color:#e2e8f0;">#${idx + 1} ${esc(rule.name || "Rule")}</strong><span style="color:#38bdf8; font-family:monospace;">${esc(rule.when || "")}${rule.targetId ? " → " + esc(rule.targetId) : ""}</span>`;
          rulesWrap.appendChild(r);
        });
      }
      body.appendChild(makeSectionCard(`Active Rules Execution Order (${rulesList.length})`, "#10b981", rulesWrap));
    } else {
      const draft = {
        overview: doc.overview || "",
        turn_flow: doc.turn_flow || "",
        card_schema: doc.card_schema || "",
        containers_and_vars: doc.containers_and_vars || "",
        notes: doc.notes || "",
        sections: Array.isArray(doc.sections) ? structuredClone(doc.sections) : []
      };
      const fieldsMeta = [
        ["overview", "Overview & Core Loop", "#38bdf8"],
        ["turn_flow", "Turn Phases & Flow", "#a78bfa"],
        ["card_schema", "Card payload_data Schema & Conventions", "#fbbf24"],
        ["containers_and_vars", "Containers & State Variables", "#34d399"],
        ["notes", "Additional Design Notes", "#f472b6"]
      ];
      fieldsMeta.forEach(([key, title, color]) => {
        const ta = document.createElement("textarea");
        ta.className = "dga_textarea_input";
        ta.rows = 3;
        ta.style.cssText = "width:100%; box-sizing:border-box; font-size:12px; background:#06090e; color:#e2e8f0; padding:6px 8px; border-radius:4px;";
        ta.value = draft[key];
        ta.addEventListener("input", () => { draft[key] = ta.value; });
        body.appendChild(makeSectionCard(title, color, ta));
      });

      const customHost = document.createElement("div");
      customHost.style.cssText = "display:flex; flex-direction:column; gap:8px;";
      const renderCustomSections = () => {
        customHost.replaceChildren();
        draft.sections.forEach((sec, idx) => {
          const wrap = document.createElement("div");
          wrap.style.cssText = "background:#101522; border:1px solid #334155; border-radius:6px; padding:8px; display:flex; flex-direction:column; gap:6px;";
          const row = document.createElement("div");
          row.style.cssText = "display:flex; gap:6px; align-items:center;";
          const titleInp = document.createElement("input");
          titleInp.type = "text";
          titleInp.className = "dga_text_input";
          titleInp.placeholder = "Section Title";
          titleInp.style.cssText = "flex:1; font-size:12px; padding:4px 6px;";
          titleInp.value = sec.title || "";
          titleInp.addEventListener("input", () => { sec.title = titleInp.value; });
          const colorInp = document.createElement("input");
          colorInp.type = "color";
          colorInp.value = /^#[0-9a-f]{6}$/i.test(sec.color || "") ? sec.color : "#38bdf8";
          colorInp.addEventListener("input", () => { sec.color = colorInp.value; });
          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "dga_btn_mini";
          delBtn.style.cssText = "background:#7f1d1d; color:#fca5a5;";
          delBtn.textContent = "✖";
          delBtn.addEventListener("click", () => { draft.sections.splice(idx, 1); renderCustomSections(); });
          row.append(titleInp, colorInp, delBtn);
          const secBody = document.createElement("textarea");
          secBody.className = "dga_textarea_input";
          secBody.rows = 3;
          secBody.style.cssText = "width:100%; box-sizing:border-box; font-size:12px; background:#06090e; color:#e2e8f0; padding:6px 8px;";
          secBody.value = sec.body || "";
          secBody.addEventListener("input", () => { sec.body = secBody.value; });
          wrap.append(row, secBody);
          customHost.appendChild(wrap);
        });
      };
      renderCustomSections();
      body.appendChild(customHost);

      const actionsRow = document.createElement("div");
      actionsRow.style.cssText = "display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:4px;";
      const addSecBtn = document.createElement("button");
      addSecBtn.type = "button";
      addSecBtn.className = "dga_btn dga_btn_secondary";
      addSecBtn.textContent = "+ Add Custom Section";
      addSecBtn.addEventListener("click", () => {
        draft.sections.push({ title: "Custom Section", color: "#38bdf8", body: "" });
        renderCustomSections();
      });
      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "dga_btn dga_btn_primary";
      saveBtn.textContent = "✅ Save Blueprint to Config";
      saveBtn.addEventListener("click", () => {
        cfg.game_blueprint_doc = {
          overview: draft.overview,
          turn_flow: draft.turn_flow,
          card_schema: draft.card_schema,
          containers_and_vars: draft.containers_and_vars,
          notes: draft.notes,
          ...(draft.sections.length ? { sections: draft.sections } : {})
        };
        markDirty();
        renderGameBlueprintBody("reader");
      });
      actionsRow.append(addSecBtn, saveBtn);
      body.appendChild(actionsRow);
    }
  }
  //=========This code for "Game Logic Blueprint Reader & Editor Modal in Logic Forger"=========

  //=========This code for "How to Play JSON Editor Modal in Logic Forger"=========
  function openHowToPlayEditorModal() {
    let modal = document.getElementById("dga_lf_htp_modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "dga_lf_htp_modal";
      modal.className = "dga_modal_backdrop";
      modal.style.zIndex = "12000";
      modal.innerHTML =
        '<div class="dga_modal_card" style="width:min(820px,95vw); max-height:90vh; display:flex; flex-direction:column; gap:10px; background:#0f172a; border:1px solid #334155; padding:16px; border-radius:10px;">' +
          '<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">' +
            '<h3 style="margin:0; color:#38bdf8;">❓ How to Play JSON (<span id="dga_lf_htp_game_label"></span>)</h3>' +
            '<div style="display:flex; gap:6px;">' +
              '<button type="button" class="dga_btn dga_btn_secondary" id="dga_lf_htp_starter" style="font-size:12px;">✨ Starter Template</button>' +
              '<button type="button" class="dga_btn dga_btn_secondary" id="dga_lf_htp_close" style="font-size:12px;">Close ✕</button>' +
            '</div>' +
          '</div>' +
          '<p style="margin:0; font-size:12px; color:#94a3b8;">Edit the bilingual player guide JSON stored in <code>logic_config.how_to_play</code>. Optional <code>highlightDomId</code> adds a "Show on Table" button that pans &amp; highlights that element.</p>' +
          '<textarea id="dga_lf_htp_textarea" spellcheck="false" style="width:100%; height:52vh; background:#020617; color:#e2e8f0; border:1px solid #334155; border-radius:8px; padding:10px; font-family:monospace; font-size:12px; resize:vertical;"></textarea>' +
          '<div id="dga_lf_htp_err" style="color:#f87171; font-size:12px; display:none;"></div>' +
          '<div style="display:flex; justify-content:flex-end; gap:8px;">' +
            '<button type="button" class="dga_btn dga_btn_primary" id="dga_lf_htp_apply">✅ Apply to Config</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);
      modal.querySelector("#dga_lf_htp_close").addEventListener("click", () => { modal.style.display = "none"; });
      modal.querySelector("#dga_lf_htp_starter").addEventListener("click", () => {
        const starter = {
          title_en: "How to Play",
          title_ar: "طريقة اللعب",
          summary_en: "Quick overview of the goal and how this table works.",
          summary_ar: "نظرة سريعة على الهدف وكيفية اللعب على هذه الطاولة.",
          sections: [
            {
              id: "overview",
              icon: "🎯",
              tab_en: "Goal & Setup",
              tab_ar: "الهدف والإعداد",
              items: [
                { title_en: "Objective", title_ar: "الهدف", body_en: "Explain how to win.", body_ar: "اشرح كيفية الفوز." }
              ]
            },
            {
              id: "turn_flow",
              icon: "🔄",
              tab_en: "Turn Flow",
              tab_ar: "مسار الدور",
              items: [
                { title_en: "On Your Turn", title_ar: "في دورك", body_en: "Step-by-step actions.", body_ar: "الخطوات بالترتيب.", highlightDomId: "" }
              ]
            },
            {
              id: "controls",
              icon: "🎮",
              tab_en: "Controls",
              tab_ar: "التحكم",
              items: [
                { title_en: "Hand & Table Cards", title_ar: "بطاقات اليد والطاولة", body_en: "Tap vs. Hold behavior.", body_ar: "الضغط السريع مقابل الضغط المطول." }
              ]
            }
          ]
        };
        modal.querySelector("#dga_lf_htp_textarea").value = JSON.stringify(starter, null, 2);
      });
      modal.querySelector("#dga_lf_htp_apply").addEventListener("click", () => {
        const errEl = modal.querySelector("#dga_lf_htp_err");
        errEl.style.display = "none";
        try {
          const parsed = JSON.parse(modal.querySelector("#dga_lf_htp_textarea").value || "{}");
          if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Root must be a JSON object.");
          const unwrapped = (parsed.how_to_play && typeof parsed.how_to_play === "object" && !Array.isArray(parsed.how_to_play)) ? parsed.how_to_play : parsed;
          st().logicConfig.how_to_play = unwrapped;
          markDirty();
          modal.style.display = "none";
        } catch (err) {
          errEl.textContent = "Invalid JSON: " + (err?.message || err);
          errEl.style.display = "block";
        }
      });
    }
    const cfg = st().logicConfig || {};
    modal.querySelector("#dga_lf_htp_game_label").textContent = st().gameId || "global";
    modal.querySelector("#dga_lf_htp_err").style.display = "none";
    modal.querySelector("#dga_lf_htp_textarea").value = JSON.stringify(cfg.how_to_play || { title_en: "", title_ar: "", summary_en: "", summary_ar: "", sections: [] }, null, 2);
    modal.style.display = "flex";
  }
  //=========This code for "How to Play JSON Editor Modal in Logic Forger"=========

  function openJsonEditorModal() {
    let modal = document.getElementById("dga_lf_json_modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "dga_lf_json_modal";
      modal.className = "dga_modal_backdrop";
      modal.style.zIndex = "12000";
      modal.innerHTML =
        '<div class="dga_modal_window" style="width:min(740px, 94vw); padding:16px;">' +
          '<div class="dga_modal_header"><h3>⚡ Logic Config JSON (' + esc(st().gameId) + ')</h3><button type="button" class="dga_btn dga_btn_danger" id="dga_lf_json_close">X</button></div>' +
          '<textarea id="dga_lf_json_textarea" class="dga_textarea_input" rows="20" style="width:100%; box-sizing:border-box; font-family:Consolas,monospace; font-size:12px; background:#06090e; color:#38bdf8; margin-top:10px;"></textarea>' +
          '<div style="display:flex; justify-content:flex-end; gap:8px; margin-top:10px;">' +
            '<button type="button" class="dga_btn dga_btn_secondary" id="dga_lf_json_cancel">Cancel</button>' +
            '<button type="button" class="dga_btn dga_btn_primary" id="dga_lf_json_apply">✅ Apply JSON to Studio</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);
      modal.querySelector("#dga_lf_json_close").onclick = () => modal.classList.add("dga_hidden");
      modal.querySelector("#dga_lf_json_cancel").onclick = () => modal.classList.add("dga_hidden");
      modal.querySelector("#dga_lf_json_apply").onclick = () => {
        try {
          const parsed = JSON.parse(modal.querySelector("#dga_lf_json_textarea").value);
          st().logicConfig = dataApi().normalizeConfig(parsed);
          markDirty();
          modal.classList.add("dga_hidden");
          renderStudioRoot();
        } catch (err) {
          alert("Invalid JSON: " + err.message);
        }
      };
    }
    modal.querySelector("#dga_lf_json_textarea").value = JSON.stringify(st().logicConfig, null, 2);
    modal.classList.remove("dga_hidden");
  }

  //=========This code for "Merge / Upsert Partial JSON Patch Modal in Logic Forger"=========
  function openMergeJsonModal() {
    let modal = document.getElementById("dga_lf_merge_json_modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "dga_lf_merge_json_modal";
      modal.className = "dga_modal_backdrop";
      modal.style.zIndex = "12000";
      modal.innerHTML =
        '<div class="dga_modal_window" style="width:min(740px, 94vw); padding:16px;">' +
          '<div class="dga_modal_header"><h3>🔀 Merge / Upsert JSON Patch (' + esc(st().gameId) + ')</h3><button type="button" class="dga_btn dga_btn_danger" id="dga_lf_merge_close">X</button></div>' +
          '<p style="font-size:12px; color:#94a3b8; margin:6px 0 0 0;">Paste a partial JSON patch (e.g. only new <code>rules</code>, <code>radial_actions</code>, <code>variables</code>, <code>card_effects</code>, or <code>radial_settings</code>). Matching rule/action IDs update in place; new IDs append without overwriting existing phases.</p>' +
          '<textarea id="dga_lf_merge_textarea" class="dga_textarea_input" rows="18" placeholder=\'{\n  "rules": [ ... ],\n  "radial_actions": [ ... ]\n}\' style="width:100%; box-sizing:border-box; font-family:Consolas,monospace; font-size:12px; background:#06090e; color:#34d399; margin-top:10px;"></textarea>' +
          '<div style="display:flex; justify-content:flex-end; gap:8px; margin-top:10px;">' +
            '<button type="button" class="dga_btn dga_btn_secondary" id="dga_lf_merge_cancel">Cancel</button>' +
            '<button type="button" class="dga_btn dga_btn_primary" id="dga_lf_merge_apply">🔀 Merge Patch into Studio</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);
      modal.querySelector("#dga_lf_merge_close").onclick = () => modal.classList.add("dga_hidden");
      modal.querySelector("#dga_lf_merge_cancel").onclick = () => modal.classList.add("dga_hidden");
      modal.querySelector("#dga_lf_merge_apply").onclick = () => {
        try {
          const parsed = JSON.parse(modal.querySelector("#dga_lf_merge_textarea").value);
          const { config, stats } = dataApi().mergeConfigPatch(parsed, st().logicConfig);
          st().logicConfig = config;
          markDirty();
          modal.classList.add("dga_hidden");
          renderStudioRoot();
          window.DGA_DevStudio?.showNoticeModal?.({
            tone: "success",
            title: "JSON Patch Merged",
            what: `Rules: ${stats.rulesUpdated} updated, ${stats.rulesAdded} added. Radial Actions: ${stats.radialUpdated} updated, ${stats.radialAdded} added. Vars: ${stats.varsMerged}, Card Effects: ${stats.effectsMerged}.`,
            where: "Review the updated rules in Logic Forger, then click Save Logic to Supabase."
          });
        } catch (err) {
          alert("Invalid JSON Patch: " + err.message);
        }
      };
    }
    modal.querySelector("#dga_lf_merge_textarea").value = "";
    modal.classList.remove("dga_hidden");
  }
  //=========This code for "Merge / Upsert Partial JSON Patch Modal in Logic Forger"=========

  return {
    renderStudioRoot
  };
})();
