//=========This code for "DGA Logic Forger: Catalog Persistence & Game Context Data Layer"=========
window.DGA_LogicForgerData = (function () {
  "use strict";

  const state = {
    gameId: "global",
    catalogRow: null,
    logicConfig: createEmptyConfig(),
    layoutConfig: {},
    elements: [],
    templates: [],
    dirty: false
  };

  //=========This code for "Normalize and preserve radial_settings in Logic Forger config"=========
  function normalizeRadialSettings(raw) {
    const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const validSeatModes = ["click_and_hold", "click_only", "hold_only", "rule_click_hold_radial", "rule_click_hold_rule", "radial_click_hold_rule", "rule_only", "hd_click_hold_radial", "hd_click_hold_rule", "hd_only", "rule_click_hold_hd", "radial_click_hold_hd", "disabled"];
    const validHandModes = ["direct_rule", "radial_menu", "radial_click_hold_rule", "rule_click_hold_rule", "rule_only", "click_and_hold", "hd_click_hold_radial", "hd_click_hold_rule", "hd_only", "rule_click_hold_hd", "radial_click_hold_hd", "disabled"];
    const validContainerModes = ["hold_only", "click_only", "click_and_hold", "rule_click_hold_rule", "rule_only", "hd_only", "hd_click_hold_radial", "hd_click_hold_rule", "rule_click_hold_hd", "disabled"];
    return {
      seatCardTrigger: validSeatModes.includes(src.seatCardTrigger) ? src.seatCardTrigger : "click_and_hold",
      handDrawerCardTrigger: validHandModes.includes(src.handDrawerCardTrigger) ? src.handDrawerCardTrigger : "direct_rule",
      containerTrigger: validContainerModes.includes(src.containerTrigger) ? src.containerTrigger : "hold_only",
      showInspectHd: src.showInspectHd !== false,
      showBrowsePile: src.showBrowsePile !== false
    };
  }

  //=========This code for "Normalize card_effects & game_blueprint_doc in Logic Forger Config"=========
  function normalizeCardEffects(raw) {
    const out = {};
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    Object.entries(raw).forEach(([codeKey, entry]) => {
      const k = String(codeKey || "").trim();
      if (!k || !entry || typeof entry !== "object") return;
      out[k] = {
        name: typeof entry.name === "string" ? entry.name : k,
        category: typeof entry.category === "string" && entry.category.trim() ? entry.category.trim() : "Special",
        description: typeof entry.description === "string" ? entry.description : "",
        code: typeof entry.code === "string" ? entry.code : ""
      };
    });
    return out;
  }

  function normalizeBlueprintDoc(raw) {
    const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const doc = {
      overview: typeof src.overview === "string" ? src.overview : "",
      turn_flow: typeof src.turn_flow === "string" ? src.turn_flow : "",
      card_schema: typeof src.card_schema === "string" ? src.card_schema : "",
      containers_and_vars: typeof src.containers_and_vars === "string" ? src.containers_and_vars : "",
      notes: typeof src.notes === "string" ? src.notes : ""
    };
    if (Array.isArray(src.sections)) {
      doc.sections = src.sections
        .filter((s) => s && typeof s === "object")
        .map((s) => ({
          title: typeof s.title === "string" ? s.title : "Section",
          color: typeof s.color === "string" && s.color.trim() ? s.color.trim() : "#38bdf8",
          body: typeof s.body === "string" ? s.body : ""
        }));
    }
    return doc;
  }
  //=========This code for "Normalize card_effects & game_blueprint_doc in Logic Forger Config"=========

  //=========This code for "Normalize how_to_play JSON in Logic Forger Config"=========
  function normalizeHowToPlay(raw) {
    if (raw && typeof raw === "object" && !Array.isArray(raw) && raw.how_to_play && typeof raw.how_to_play === "object" && !Array.isArray(raw.how_to_play)) {
      raw = raw.how_to_play;
    }
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { title_en: "", title_ar: "", summary_en: "", summary_ar: "", sections: [] };
    }
    const sections = Array.isArray(raw.sections)
      ? raw.sections.filter((s) => s && typeof s === "object").map((s, idx) => ({
          id: typeof s.id === "string" && s.id.trim() ? s.id.trim() : ("section_" + (idx + 1)),
          icon: typeof s.icon === "string" ? s.icon : "📌",
          tab_en: typeof s.tab_en === "string" ? s.tab_en : (typeof s.tab_ar === "string" ? s.tab_ar : ("Tab " + (idx + 1))),
          tab_ar: typeof s.tab_ar === "string" ? s.tab_ar : (typeof s.tab_en === "string" ? s.tab_en : ("تبويب " + (idx + 1))),
          items: Array.isArray(s.items)
            ? s.items.filter((it) => it && typeof it === "object").map((it) => ({
                title_en: typeof it.title_en === "string" ? it.title_en : "",
                title_ar: typeof it.title_ar === "string" ? it.title_ar : "",
                body_en: typeof it.body_en === "string" ? it.body_en : "",
                body_ar: typeof it.body_ar === "string" ? it.body_ar : "",
                ...(typeof it.highlightDomId === "string" && it.highlightDomId.trim() ? { highlightDomId: it.highlightDomId.trim() } : {})
              }))
            : []
        }))
      : [];
    return {
      title_en: typeof raw.title_en === "string" ? raw.title_en : "",
      title_ar: typeof raw.title_ar === "string" ? raw.title_ar : "",
      summary_en: typeof raw.summary_en === "string" ? raw.summary_en : "",
      summary_ar: typeof raw.summary_ar === "string" ? raw.summary_ar : "",
      sections
    };
  }
  //=========This code for "Normalize how_to_play JSON in Logic Forger Config"=========

  function createEmptyConfig() {
    return {
      enabled: true,
      variables: {},
      seat_variables: {},
      containers: {},
      hud_bindings: [],
      rules: [],
      radial_actions: [],
      radial_settings: normalizeRadialSettings(null),
      //=========This code for "Initialize card_effects & game_blueprint_doc in Empty Config"=========
      card_effects: {},
      game_blueprint_doc: normalizeBlueprintDoc(null),
      how_to_play: normalizeHowToPlay(null)
      //=========This code for "Initialize card_effects & game_blueprint_doc in Empty Config"=========
    };
  }

  function normalizeConfig(raw) {
    let parsed = raw;
    if (typeof parsed === "string") {
      try { parsed = JSON.parse(parsed); } catch (_) { parsed = {}; }
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) parsed = {};
    return {
      enabled: parsed.enabled !== false,
      variables: parsed.variables && typeof parsed.variables === "object" && !Array.isArray(parsed.variables) ? structuredClone(parsed.variables) : {},
      seat_variables: parsed.seat_variables && typeof parsed.seat_variables === "object" && !Array.isArray(parsed.seat_variables) ? structuredClone(parsed.seat_variables) : {},
      containers: parsed.containers && typeof parsed.containers === "object" && !Array.isArray(parsed.containers) ? structuredClone(parsed.containers) : {},
      hud_bindings: Array.isArray(parsed.hud_bindings) ? structuredClone(parsed.hud_bindings) : [],
      rules: Array.isArray(parsed.rules) ? structuredClone(parsed.rules) : [],
      radial_actions: Array.isArray(parsed.radial_actions) ? structuredClone(parsed.radial_actions) : [],
      radial_settings: normalizeRadialSettings(parsed.radial_settings),
      //=========This code for "Preserve card_effects & game_blueprint_doc in normalizeConfig"=========
      card_effects: normalizeCardEffects(parsed.card_effects),
      game_blueprint_doc: normalizeBlueprintDoc(parsed.game_blueprint_doc),
      how_to_play: normalizeHowToPlay(parsed.how_to_play)
      //=========This code for "Preserve card_effects & game_blueprint_doc in normalizeConfig"=========
    };
  }
  //=========This code for "Normalize and preserve radial_settings in Logic Forger config"=========

  async function loadGameContext(gameId) {
    state.gameId = gameId || "global";
    state.catalogRow = null;
    state.logicConfig = createEmptyConfig();
    state.layoutConfig = {};
    state.elements = [];
    state.templates = [];
    state.dirty = false;

    if (!state.gameId || state.gameId === "global") return state;

    const client = window.DGA_Supabase?.getClient?.();
    if (!client || window.DGA_Supabase?.isOfflineDemo?.()) return state;

    try {
      const [catRes, elRes, tplRes] = await Promise.all([
        client.from("dga_games_catalog").select("*").eq("game_id", state.gameId).maybeSingle(),
        client.from("dga_game_elements").select("*").eq("game_id", state.gameId).order("element_id", { ascending: true }),
        client.from("dga_card_templates").select("template_id, card_type_name, layer_stack_config").eq("game_id", state.gameId).order("template_id", { ascending: true })
      ]);

      if (catRes.data) {
        state.catalogRow = catRes.data;
        state.logicConfig = normalizeConfig(catRes.data.logic_config);
        let rawLayout = catRes.data.table_layout_config;
        if (typeof rawLayout === "string") {
          try { rawLayout = JSON.parse(rawLayout); } catch (_) { rawLayout = {}; }
        }
        state.layoutConfig = rawLayout && typeof rawLayout === "object" ? rawLayout : {};
      }
      state.elements = Array.isArray(elRes.data) ? elRes.data : [];
      state.templates = Array.isArray(tplRes.data) ? tplRes.data : [];
    } catch (err) {
      console.warn("[DGA_LogicForgerData] Failed to load game context:", err);
    }
    return state;
  }

  //=========This code for "Discover All CAD Table Items Including Forged Buttons, Widgets & Role Containers"=========
  function getCadContainers() {
    const out = [];
    Object.entries(state.layoutConfig || {}).forEach(([nodeId, cfg]) => {
      if (nodeId.startsWith("__") || !cfg || typeof cfg !== "object") return;
      if (cfg.logicRole && cfg.logicRole.role && cfg.logicRole.role !== "none") {
        out.push({ id: nodeId, source: "cad", ...cfg.logicRole });
      }
    });
    return out;
  }

  function getAllCadTableItems() {
    const out = [];
    const elMap = new Map();
    (state.elements || []).forEach((el) => {
      if (el?.element_id) elMap.set(el.element_id, el);
    });

    Object.entries(state.layoutConfig || {}).forEach(([nodeId, cfg]) => {
      if (nodeId.startsWith("__") || !cfg || typeof cfg !== "object") return;
      const lr = (cfg.logicRole && typeof cfg.logicRole === "object") ? cfg.logicRole : {};
      const role = lr.role || "none";
      const forgedEl = cfg.forgedElementId ? elMap.get(cfg.forgedElementId) : null;
      const rawWidgetType = forgedEl?.payload_data?.widget_type ||
        (["button", "dropdown", "toggle", "counter"].includes(forgedEl?.element_category) ? forgedEl.element_category : null) ||
        (cfg.isButton ? "button" : null);

      let effectiveCategory = "visual";
      if (rawWidgetType || role === "action_button") {
        effectiveCategory = "button_widget";
      } else if (["deck", "discard", "slot", "token_pool", "playmat", "draw_bag", "pawn", "stat_display"].includes(role)) {
        effectiveCategory = role;
      } else if (cfg.isHud || forgedEl?.element_category === "hud_panel") {
        effectiveCategory = "hud_panel";
      } else if (["playmat", "board", "tile"].includes(forgedEl?.element_category)) {
        effectiveCategory = "playmat";
      }

      const displayLabel =
        forgedEl?.payload_data?.widget_config?.label_en ||
        forgedEl?.payload_data?.title_en ||
        cfg.label_en ||
        lr.labelEn ||
        "";

      out.push({
        id: nodeId,
        source: "cad",
        role,
        effectiveCategory,
        widgetType: rawWidgetType,
        forgedElementId: cfg.forgedElementId || null,
        templateId: forgedEl?.template_id || null,
        isHud: Boolean(cfg.isHud),
        visibility: lr.visibility || (role === "deck" || role === "draw_bag" ? "hidden" : "public"),
        filterMode: lr.filterMode || "none",
        filterValue: lr.filterValue || "",
        bindVar: lr.bindVar || lr.bindExpr || "",
        tokenElementId: lr.tokenElementId || "",
        displayLabel
      });
    });

    return out;
  }

  function getAllContainerIds() {
    const ids = new Set();
    getAllCadTableItems().forEach((c) => ids.add(c.id));
    Object.keys(state.logicConfig.containers || {}).forEach((id) => ids.add(id));
    Object.keys(state.layoutConfig || {}).forEach((id) => {
      if (!id.startsWith("__")) ids.add(id);
    });
    return Array.from(ids);
  }
  //=========This code for "Discover All CAD Table Items Including Forged Buttons, Widgets & Role Containers"=========

  async function saveLogicConfigToSupabase() {
    if (!state.gameId || state.gameId === "global") {
      return { ok: false, error: "Select a specific target game first." };
    }
    const client = window.DGA_Supabase?.getClient?.();
    if (!client || window.DGA_Supabase?.isOfflineDemo?.()) {
      return { ok: false, error: "Supabase connection is offline." };
    }

    try {
      const payload = normalizeConfig(state.logicConfig);
      const { data, error } = await client
        .from("dga_games_catalog")
        .update({ logic_config: payload })
        .eq("game_id", state.gameId)
        .select("game_id")
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error("Catalog game row not found.");

      //=========This code for "Refresh Live Runtime State Immediately on Logic Config Save"=========
      state.dirty = false;
      const activeGame = window.DGA_Loader?.getCurrentGame?.();
      if (activeGame && activeGame.game_id === state.gameId) {
        activeGame.logic_config = structuredClone(payload);
        const currentRoom = window.DGA_Loader?.getCurrentRoom?.() || null;
        if (currentRoom && window.DGA_LogicRuntime?.initRuntime) {
          window.DGA_LogicRuntime.initRuntime(activeGame, currentRoom);
        }
      }
      return { ok: true };
      //=========This code for "Refresh Live Runtime State Immediately on Logic Config Save"=========
    } catch (err) {
      return { ok: false, error: err.message || String(err) };
    }
  }

  //=========This code for "Merge / Upsert Partial JSON Patch into Logic Config"=========
  function upsertById(existingList, incomingList) {
    const out = Array.isArray(existingList) ? structuredClone(existingList) : [];
    let updated = 0;
    let added = 0;
    (Array.isArray(incomingList) ? incomingList : []).forEach((item) => {
      if (!item || typeof item !== "object") return;
      const cloned = structuredClone(item);
      const idx = cloned.id ? out.findIndex((e) => e && e.id === cloned.id) : -1;
      if (idx >= 0) {
        out[idx] = cloned;
        updated++;
      } else {
        out.push(cloned);
        added++;
      }
    });
    return { list: out, updated, added };
  }

  function mergeConfigPatch(rawPatch, currentConfig) {
    let patch = rawPatch;
    if (typeof patch === "string") patch = JSON.parse(patch);
    if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
      throw new Error("Patch must be a JSON object.");
    }
    const base = normalizeConfig(currentConfig || state.logicConfig);
    const stats = { rulesUpdated: 0, rulesAdded: 0, radialUpdated: 0, radialAdded: 0, varsMerged: 0, effectsMerged: 0, bindingsUpserted: 0 };

    if (typeof patch.enabled === "boolean") base.enabled = patch.enabled;
    ["variables", "seat_variables", "containers", "card_effects"].forEach((key) => {
      if (patch[key] && typeof patch[key] === "object" && !Array.isArray(patch[key])) {
        const entries = Object.entries(patch[key]);
        entries.forEach(([k, v]) => { base[key][k] = structuredClone(v); });
        if (key === "variables" || key === "seat_variables") stats.varsMerged += entries.length;
        if (key === "card_effects") stats.effectsMerged += entries.length;
      }
    });
    if (patch.radial_settings && typeof patch.radial_settings === "object" && !Array.isArray(patch.radial_settings)) {
      base.radial_settings = normalizeRadialSettings({ ...base.radial_settings, ...patch.radial_settings });
    }
    if (patch.game_blueprint_doc && typeof patch.game_blueprint_doc === "object" && !Array.isArray(patch.game_blueprint_doc)) {
      base.game_blueprint_doc = normalizeBlueprintDoc({ ...base.game_blueprint_doc, ...patch.game_blueprint_doc });
    }
    if (patch.how_to_play && typeof patch.how_to_play === "object" && !Array.isArray(patch.how_to_play)) {
      base.how_to_play = normalizeHowToPlay({ ...base.how_to_play, ...patch.how_to_play });
    }
    if (Array.isArray(patch.hud_bindings)) {
      patch.hud_bindings.forEach((b) => {
        if (!b || typeof b !== "object") return;
        const cloned = structuredClone(b);
        const idx = base.hud_bindings.findIndex((e) =>
          e && e.targetDomId === cloned.targetDomId && (e.fieldKey || "") === (cloned.fieldKey || "") && (e.mode || "") === (cloned.mode || "")
        );
        if (idx >= 0) base.hud_bindings[idx] = cloned;
        else base.hud_bindings.push(cloned);
        stats.bindingsUpserted++;
      });
    }
    if (Array.isArray(patch.rules)) {
      const res = upsertById(base.rules, patch.rules);
      base.rules = res.list;
      stats.rulesUpdated = res.updated;
      stats.rulesAdded = res.added;
    }
    if (Array.isArray(patch.radial_actions)) {
      const res = upsertById(base.radial_actions, patch.radial_actions);
      base.radial_actions = res.list;
      stats.radialUpdated = res.updated;
      stats.radialAdded = res.added;
    }
    return { config: normalizeConfig(base), stats };
  }
  //=========This code for "Merge / Upsert Partial JSON Patch into Logic Config"=========

  //=========This code for "Export getAllCadTableItems and normalizeRadialSettings in Logic Forger Data API"=========
  return {
    getState: () => state,
    createEmptyConfig,
    normalizeConfig,
    normalizeRadialSettings,
    mergeConfigPatch,
    loadGameContext,
    getCadContainers,
    getAllCadTableItems,
    getAllContainerIds,
    saveLogicConfigToSupabase
  };
  //=========This code for "Export getAllCadTableItems and normalizeRadialSettings in Logic Forger Data API"=========
})();
