"use strict";
//=========This code for "Notify element studio of game list updates"=========
window.DGA_ForgerData = function ({ state, $, value, number, clone, client, validContext, options, drawPreview, closeDialog, loadGameStorageFonts, clearHistory, blankTemplate, renderTemplate, notice, forgerValidation, forgerConfirm, handleError, syncTemplate, clearSavedStatus, onElementsChanged }) {
//=========This code for "Notify element studio of game list updates"=========
  async function setGameContext(gameId) {
    if (!$('dga_forger_root')) return;
    //=========This code for "Clear preview-only image samples on context reload"=========
    state.previewSamples={};
    //=========This code for "Clear preview-only image samples on context reload"=========
    const next = gameId || "global";
    const sameGame = next === state.game && state.loaded;
    //=========This code for "Restart live preview when revisiting a game"=========
    if (sameGame) drawPreview();
    //=========This code for "Restart live preview when revisiting a game"=========
    if (next !== state.game) {
      //=========This code for "Close game-specific FX editor on context change"=========
      ["dga_forger_element_inspector_modal", "dga_forger_animation_modal", "dga_forger_asset_picker_modal", "dga_forger_fx_modal"].forEach(closeDialog);
      //=========This code for "Close game-specific FX editor on context change"=========
      state.inspector = null;
    }
    const version = ++state.version;
    state.game = next; state.loaded = false;
    //=========This code for "Refresh fonts for the active game"=========
    loadGameStorageFonts(next,true);
    //=========This code for "Refresh fonts for the active game"=========
    if (!sameGame) {
      //=========This code for "Reset loaded template identity on game change"=========
      state.loadedTemplateId=null;
      //=========This code for "Reset loaded template identity on game change"=========
      //=========This code for "Clear overlay selection on game change"=========
      state.selectedOverlay = null;
      //=========This code for "Clear overlay selection on game change"=========
      //=========This code for "Reset history when game scope changes"=========
      clearHistory();
      //=========This code for "Reset history when game scope changes"=========
      state.templates = []; state.expansions = []; state.elements = [];
      state.template = blankTemplate(); state.face = "front"; resetElement(); renderTemplate(); renderLists();
    }
    updateButtons();
    if (next === "global") { notice("Select a saved game in Target Game above to forge templates and components."); return; }
    const db = client();
    if (!db) { notice("Connect to Supabase to manage templates and components."); return; }
    notice("Loading game assets…");
    try {
      const results = await Promise.all([
        db.from("dga_card_templates").select("*").eq("game_id", next).order("template_id"),
        db.from("dga_expansions").select("expansion_id,title_en").eq("game_id", next).order("title_en"),
        db.from("dga_game_elements").select("*").eq("game_id", next).order("element_id")
      ]);
      if (version !== state.version) return;
      const error = results.find((r) => r.error)?.error; if (error) throw error;
      [state.templates, state.expansions, state.elements] = results.map((r) => r.data || []);
      state.loaded = true; notice("Editing game: " + next); renderLists(); updateButtons();
    } catch (error) { if (version === state.version) { notice("Could not load game data: " + error.message); updateButtons(); } }
  }
  function updateButtons() {
    const ready = validContext() && state.loaded;
    ["dga_forger_tpl_save", "dga_forger_el_save"].forEach((id) => { if ($(id)) $(id).disabled = !ready; });
    if ($("dga_forger_tpl_delete")) $("dga_forger_tpl_delete").disabled = !ready || !state.templates.some((t) => t.template_id === state.template?.template_id);
  }
  function renderLists() {
    if (!$('dga_forger_tpl_existing')) return;
    //=========This code for "List templates by ID"=========
    const tplOptions = [["", "Select a template"], ...state.templates.map((t) => [t.template_id, t.template_id])];
    //=========This code for "List templates by ID"=========
    $("dga_forger_tpl_existing").innerHTML = options(tplOptions);
    $("dga_forger_tpl_existing").value = state.template?.template_id || "";
    const template = $("dga_forger_el_template"); const oldTemplate = template.value;
    template.innerHTML = options([["", "None / Standalone"], ...state.templates.map((t) => [t.template_id, t.template_id])]); template.value = oldTemplate;
    const expansion = $("dga_forger_el_expansion"); const oldExpansion = expansion.value;
    expansion.innerHTML = options([["", "Base Game (null)"], ...state.expansions.map((e) => [e.expansion_id, e.title_en || e.expansion_id])]); expansion.value = oldExpansion;
    renderElementList();
  }
  function renderElementList() {
    const list = $("dga_forger_element_list"); if (!list) return;
    list.replaceChildren(); const term = value("dga_forger_el_search").toLowerCase();
    state.elements.filter((row) => (row.element_id + " " + (row.payload_data?.title_en || "")).toLowerCase().includes(term)).forEach((row) => {
      const item = document.createElement("div"); item.className = "dga_forger_listrow";
      if (row.primary_art_url) { const img = document.createElement("img"); img.src = row.primary_art_url; img.alt = ""; img.style.cssText = "width:44px;height:44px;object-fit:contain"; item.appendChild(img); }
      const label = document.createElement("span"); label.textContent = row.element_id + " — " + (row.payload_data?.title_en || row.element_category || ""); item.appendChild(label);
      const edit = document.createElement("button"); edit.type="button"; edit.className="dga_btn dga_btn_secondary"; edit.textContent="Edit"; edit.onclick=()=>fillElement(row, true);
      const del = document.createElement("button"); del.type="button"; del.className="dga_btn dga_btn_danger"; del.textContent="Delete"; del.onclick=()=>deleteRow("dga_game_elements", "element_id", row.element_id);
      item.append(edit,del); list.appendChild(item);
    });
    //=========This code for "Refresh the studio asset browser"=========
    onElementsChanged?.();
    //=========This code for "Refresh the studio asset browser"=========
  }
  function resetElement() {
    if (!$('dga_forger_el_id')) return;
    state.element = null;
    ["id","subtype","primary","secondary","title_en","title_ar","text_en","text_ar","json"].forEach((n)=>{ $("dga_forger_el_"+n).value=""; });
    $("dga_forger_el_id").disabled=false; $("dga_forger_el_category").value="card"; $("dga_forger_el_quantity").value="1";
    $("dga_forger_el_template").value=""; $("dga_forger_el_expansion").value=""; $("dga_forger_el_extra").value="{}";
    //=========This code for "Sync element Animate-on-Table checkbox"=========
    if($("dga_forger_el_animate_on_table"))$("dga_forger_el_animate_on_table").checked=false;
    if($("dga_forger_el_ai_description"))$("dga_forger_el_ai_description").value="";
    //=========This code for "Sync element Animate-on-Table checkbox"=========
  }
  function fillElement(row, editing) {
    if (row.game_id && row.game_id !== state.game) throw new Error("The element belongs to a different game.");
    resetElement(); state.element = editing ? clone(row) : null;
    const payload = row.payload_data || {};
    $("dga_forger_el_id").value = row.element_id || ""; $("dga_forger_el_id").disabled=!!editing;
    //=========This code for "Map draw_bag subtype back to Draw Bag category in UI"=========
    $("dga_forger_el_category").value=(row.element_category === "draw_bag" || row.element_subtype === "draw_bag" || row.payload_data?.component_kind === "draw_bag") ? "draw_bag" : (row.element_category || "card"); $("dga_forger_el_subtype").value=row.element_subtype || "";
    //=========This code for "Map draw_bag subtype back to Draw Bag category in UI"=========
    $("dga_forger_el_template").value=row.template_id || ""; $("dga_forger_el_expansion").value=row.expansion_id || "";
    $("dga_forger_el_quantity").value=row.quantity_in_box ?? 1;
    $("dga_forger_el_primary").value=row.primary_art_url || ""; $("dga_forger_el_secondary").value=row.secondary_art_url || "";
    ["title_en","title_ar","text_en","text_ar"].forEach((k)=>{ $("dga_forger_el_"+k).value=payload[k] || ""; });
    //=========This code for "Sync element Animate-on-Table checkbox"=========
    if($("dga_forger_el_animate_on_table"))$("dga_forger_el_animate_on_table").checked=Boolean(payload.animate_on_table);
    if($("dga_forger_el_ai_description"))$("dga_forger_el_ai_description").value=payload.ai_description || "";
    const extra = { ...payload }; ["title_en","title_ar","text_en","text_ar","animate_on_table","ai_description"].forEach((k)=>delete extra[k]);
    //=========This code for "Sync element Animate-on-Table checkbox"=========
    $("dga_forger_el_extra").value=JSON.stringify(extra,null,2);
  }
  function elementPayload() {
    let extra; try { extra=JSON.parse(value("dga_forger_el_extra") || "{}"); } catch (_) { throw new Error("Extra Payload must be valid JSON."); }
    if (!extra || Array.isArray(extra) || typeof extra !== "object") throw new Error("Extra Payload must be a JSON object.");
    const id=value("dga_forger_el_id").trim(); if (!id) throw new Error("Enter an element ID.");
    //=========This code for "Default blank element subtype"=========
    //=========This code for "Save draw_bag directly as element_category"=========
    const rawCategory=value("dga_forger_el_category"),isBag=rawCategory==="draw_bag";
    if(isBag)extra.component_kind="draw_bag";
    //=========This code for "Clear stale component_kind when category is not draw_bag"=========
    else if(extra.component_kind==="draw_bag")delete extra.component_kind;
    const subtypeInput=value("dga_forger_el_subtype").trim();
    const subtype=!isBag && subtypeInput==="draw_bag" && (state.element?.element_category==="draw_bag" || state.element?.element_subtype==="draw_bag" || state.element?.payload_data?.component_kind==="draw_bag") ? rawCategory : (subtypeInput || rawCategory || "standard");
    //=========This code for "Clear stale component_kind when category is not draw_bag"=========
    //=========This code for "Sync element Animate-on-Table checkbox"=========
    const animChecked=Boolean($("dga_forger_el_animate_on_table")?.checked);if(animChecked)extra.animate_on_table=true;else delete extra.animate_on_table;
    const elAiDesc=($("dga_forger_el_ai_description")?.value || "").trim();if(elAiDesc)extra.ai_description=elAiDesc;else delete extra.ai_description;
    //=========This code for "Sync element Animate-on-Table checkbox"=========
    return { element_id:id, game_id:state.game, element_category:rawCategory, element_subtype:subtype, template_id:value("dga_forger_el_template") || null, expansion_id:value("dga_forger_el_expansion") || null, quantity_in_box:Math.max(1,number("dga_forger_el_quantity",1)), primary_art_url:value("dga_forger_el_primary").trim() || null, secondary_art_url:value("dga_forger_el_secondary").trim() || null, payload_data:{ ...extra, title_en:value("dga_forger_el_title_en"), title_ar:value("dga_forger_el_title_ar"), text_en:value("dga_forger_el_text_en"), text_ar:value("dga_forger_el_text_ar") } };
    //=========This code for "Save draw_bag directly as element_category"=========
    //=========This code for "Default blank element subtype"=========
  }
  //=========This code for "Optional editor preservation during element saves"=========
  async function upsertRows(table, key, rows, preserveEditor=false) {
    if (!validContext() || !state.loaded) throw new Error("Select a saved game and connect to Supabase first.");
    const game=state.game, db=client(), version=state.version;
    if (!rows.length || rows.some((row)=>!row || typeof row !== "object" || !row[key] || (row.game_id && row.game_id !== game))) throw new Error("Every record needs an ID and must belong to the selected game.");
    if (table === "dga_game_elements" && rows.some((row) => (row.template_id && !state.templates.some((t) => t.template_id === row.template_id)) || (row.expansion_id && !state.expansions.some((e) => e.expansion_id === row.expansion_id)))) throw new Error("Template and expansion IDs must belong to the selected game.");
    const ids = rows.map((row)=>row[key]); if (new Set(ids).size !== ids.length) throw new Error("Duplicate IDs in the import.");
    const existing = await db.from(table).select(key + ",game_id").in(key,ids);
    if (existing.error) throw existing.error;
    if (version !== state.version) throw new Error("Game context changed; no changes were saved.");
    if ((existing.data || []).some((row)=>row.game_id !== game)) throw new Error("An ID is already used by a different game.");
    //=========This code for "Save draw_bag directly as element_category"=========
    const normalizedRows=rows.map(row=>table==="dga_game_elements" && row.element_category==="draw_bag"?{...row,element_subtype:row.element_subtype || "draw_bag",payload_data:{...(row.payload_data || {}),component_kind:"draw_bag"},game_id:game}:{...row,game_id:game});
    const result=await db.from(table).upsert(normalizedRows);
    //=========This code for "Save draw_bag directly as element_category"=========
    if (result.error) throw result.error;
    if (version === state.version) { if(!preserveEditor)state.loaded=false; await setGameContext(game); }
  }
  //=========This code for "Optional editor preservation during element saves"=========
  async function deleteRow(table, key, id) {
    //=========This code for "Confirm forger record deletion"=========
    if (!validContext() || !state.loaded) {forgerValidation("Select a saved game and connect to Supabase first.","Developer Mode Studio → Target Game.");return;}
    const game=state.game, version=state.version;
    if (!await forgerConfirm({title:"Delete component record?",what:"Permanently delete '"+id+"'? Linked records may also be deleted by cascading relationships.",where:"2. Component Forger → saved templates or elements. This cannot be undone.",confirmLabel:"Delete"})) return;
    if(version!==state.version || game!==state.game)return;
    //=========This code for "Confirm forger record deletion"=========
    try {
      const { data, error }=await client().from(table).delete().eq(key,id).eq("game_id",game).select(key);
      if (error?.code === "23503") throw new Error("This record is linked to other data and cannot be deleted.");
      if (error) throw error; if (!data?.length) throw new Error("No record was deleted. Check access and refresh the list.");
      if (version===state.version) { state.loaded=false; await setGameContext(game); }
    } catch (error) { handleError(error); }
  }

  //=========This code for "Batch delete selected component elements from Supabase"=========
  async function deleteRows(table, key, ids) {
    if (!validContext() || !state.loaded) { forgerValidation("Select a saved game and connect to Supabase first.", "Developer Mode Studio → Target Game."); return false; }
    const uniqueIds = Array.from(new Set((Array.isArray(ids) ? ids : []).filter(Boolean)));
    if (!uniqueIds.length) return false;
    const game = state.game, version = state.version;
    const previewList = uniqueIds.slice(0, 5).join(", ") + (uniqueIds.length > 5 ? ` (+${uniqueIds.length - 5} more)` : "");
    if (!await forgerConfirm({
      title: `Delete ${uniqueIds.length} selected element(s)?`,
      what: `Permanently delete ${uniqueIds.length} record(s) from '${game}': ${previewList}`,
      where: "2. Component Forger → Component Elements Forger. This cannot be undone.",
      confirmLabel: `Delete (${uniqueIds.length})`
    })) return false;
    if (version !== state.version || game !== state.game) return false;
    try {
      const { data, error } = await client().from(table).delete().in(key, uniqueIds).eq("game_id", game).select(key);
      if (error?.code === "23503") throw new Error("One or more selected records are linked to other data and cannot be deleted.");
      if (error) throw error;
      if (!data?.length) throw new Error("No records were deleted. Check access and refresh the list.");
      if (state.element && uniqueIds.includes(state.element[key])) resetElement();
      if (version === state.version) { state.loaded = false; await setGameContext(game); }
      return true;
    } catch (error) {
      handleError(error);
      return false;
    }
  }
  //=========This code for "Batch delete selected component elements from Supabase"=========

  const saveTemplate = async () =>{try{syncTemplate();if(!validContext() || !state.loaded)throw new Error("Select a saved game and connect to Supabase first.");const t=state.template,game=state.game,version=state.version,id=t.template_id,old=state.loadedTemplateId;if(!id)throw new Error("Enter a template ID.");const cardTypeName=(t.card_type_name||"").trim()||id;t.card_type_name=cardTypeName;let rename=false;if(old && old!==id && state.templates.some(r=>r.template_id===old)){rename=await forgerConfirm({title:"Rename template or save a copy?",what:"Renaming creates '"+id+"' and deletes '"+old+"'. Linked records may prevent deletion or be affected by database cascade rules.",where:"2. Component Forger → Template Blueprint Forger. Choose Save as New Copy to retain the old template and its links.",confirmLabel:"Rename Template",cancelLabel:"Save as New Copy"});}if(state.game!==game || state.version!==version)return;
//=========This code for "Confirm overwriting existing template ID in active game"=========
if(id!==old && state.templates.some(r=>r.template_id===id)){const overwrite=await forgerConfirm({title:"Overwrite existing template?",what:"Template '"+id+"' already exists in this game. Saving will replace its blueprint, layers, and sockets with your current editor state.",where:"2. Component Forger → Save Template. Linked elements using this template ID will stay connected.",confirmLabel:"Overwrite Template",cancelLabel:"Cancel"});if(!overwrite || state.game!==game || state.version!==version)return;}
//=========This code for "Confirm overwriting existing template ID in active game"=========
const db=client(),check=await db.from("dga_card_templates").select("template_id,game_id").eq("template_id",id).maybeSingle();if(check.error)throw check.error;if(check.data && check.data.game_id!==game)throw new Error("That template ID belongs to another game.");const row={template_id:id,game_id:game,card_type_name:cardTypeName,canvas_width:t.canvas_width,canvas_height:t.canvas_height,back_image_url:String(t.back_image_url || "").trim(),layer_stack_config:clone(t.layer_stack_config),text_zones_config:clone(t.text_zones_config)};const saveSnapshot=JSON.stringify(t);const result=await db.from("dga_card_templates").upsert(row);if(result.error)throw result.error;if(rename){const removed=await db.from("dga_card_templates").delete().eq("game_id",game).eq("template_id",old).select("template_id");if(removed.error || !removed.data?.length){state.loadedTemplateId=id;throw new Error("The new copy was saved, but the old template could not be removed: "+(removed.error?.message || "check permissions or linked records"));}}if(state.game!==game || state.version!==version)return;const refreshed=await db.from("dga_card_templates").select("*").eq("game_id",game).order("template_id");if(refreshed.error)throw refreshed.error;state.templates=refreshed.data || [];state.loadedTemplateId=id;window.DGA_CardRenderer?.registerTemplate?.(row);renderLists();renderTemplate();if(state.template===t && JSON.stringify(t)===saveSnapshot){state.savedTemplateSnapshot=saveSnapshot;$("dga_forger_save_status").textContent="✓ Saved";}else clearSavedStatus();}catch(e){clearSavedStatus();handleError(e);}};
  //=========This code for "Merge template and custom component sockets"=========
  function getMergedComponentSockets(elementRow, templateRow) {
    const merged = new Map();
    const templateSockets = templateRow?.layer_stack_config?.sockets;
    const customSockets = elementRow?.payload_data?.custom_sockets;
    for (const [sockets, source] of [[templateSockets, "template"], [customSockets, "element"]]) {
      if (!Array.isArray(sockets)) continue;
      for (const socket of sockets) {
        if (!socket || typeof socket !== "object" || !socket.socket_id) continue;
        merged.set(socket.socket_id, { ...socket, source });
      }
    }
    return Array.from(merged.values());
  }
  //=========This code for "Merge template and custom component sockets"=========

  //=========This code for "Build AI game component contract"=========
  function buildGameComponentContract(options = {}) {
    const scope = options.scope || "all";
    const expansionFilter = options.expansionId || "";
    const filteredElementIds = options.filteredElementIds || null;
    const isFiltered = Boolean(filteredElementIds);
    const allTemplates = Array.isArray(state.templates) ? state.templates : [];
    const allElements = Array.isArray(state.elements) ? state.elements : [];
    const byId = new Map(allTemplates.map((row) => [row.template_id, row]));
    const compareId = (a, b) => String(a || "").localeCompare(String(b || ""), "en");
    const normalizeCategory = (row) => (row.element_category === "draw_bag" || row.element_subtype === "draw_bag" || row.payload_data?.component_kind === "draw_bag") ? "draw_bag" : (row.element_category || "card");
    const matchesExpansion = (row) => {
      if (!expansionFilter) return true;
      if (expansionFilter === "__base__") return !row.expansion_id;
      return row.expansion_id === expansionFilter;
    };
    //=========This code for "Include interactive widgets in HUD & Controls scope"=========
    const widgetTypes = new Set(["button", "dropdown", "toggle", "counter"]);
    const matchesScope = (row) => {
      const cat = normalizeCategory(row);
      const tpl = byId.get(row.template_id);
      const isWidget = widgetTypes.has(cat) || widgetTypes.has(row.payload_data?.widget_type) || widgetTypes.has(tpl?.layer_stack_config?.widget_type);
      if (scope === "hud") return cat === "hud_panel" || isWidget || getMergedComponentSockets(row, tpl).some((s) => s.kind === "button");
      if (scope === "boards") return ["board", "playmat", "tile", "gizmo"].includes(cat);
      if (scope === "tokens") return ["token", "draw_bag", "dice", "marker"].includes(cat);
      if (scope === "cards") return cat === "card";
      return true;
    };
    //=========This code for "Include interactive widgets in HUD & Controls scope"=========
    const filteredElements = allElements.filter((row) => {
      if (isFiltered) return filteredElementIds.has(row.element_id);
      return matchesExpansion(row) && matchesScope(row);
    }).sort((a, b) => compareId(a.element_id, b.element_id));
    const usedTemplateIds = new Set(filteredElements.map((row) => row.template_id).filter(Boolean));
    const filteredTemplates = allTemplates.filter((tpl) => {
      if (isFiltered) return usedTemplateIds.has(tpl.template_id);
      if (scope === "all" && !expansionFilter) return true;
      if (usedTemplateIds.has(tpl.template_id)) return true;
      if (scope === "hud") return widgetTypes.has(tpl.layer_stack_config?.widget_type) || String(tpl.template_id || "").toLowerCase().includes("hud") || (Array.isArray(tpl.layer_stack_config?.sockets) && tpl.layer_stack_config.sockets.some((s) => s.kind === "button"));
      return false;
    }).sort((a, b) => compareId(a.template_id, b.template_id));

    //=========This code for "Self-documenting dynamic text, image, and icon-array payload schemas"=========
    const dynamicTextFields = (layers) => (Array.isArray(layers) ? layers : [])
      .filter((layer) => layer?.type === "text" && layer.visible !== false)
      .map((layer) => {
        const fieldId = layer.element_id || layer.zone_key;
        const source = layer.source || layer.field || layer.zone_key || layer.element_id;
        if (!fieldId || !source || source === "static" || source === "static_text") return null;
        const isSingle = source === "dynamic_single";
        const payloadKeys = isSingle ? [fieldId] : [fieldId + "_en", fieldId + "_ar"];
        const payloadExample = isSingle
          ? { [fieldId]: "Value" }
          : { [fieldId + "_en"]: "English text", [fieldId + "_ar"]: "النص العربي" };
        return {
          field_id: fieldId,
          source,
          payload_keys: payloadKeys,
          payload_example: payloadExample,
          ...(layer.ai_description ? { ai_description: layer.ai_description } : {})
        };
      })
      .filter(Boolean);

    const dynamicMediaAndArrays = (layers) => (Array.isArray(layers) ? layers : [])
      .filter((layer) => layer && layer.visible !== false)
      .map((layer) => {
        const id = layer.element_id || layer.zone_key;
        if (!id) return null;
        if ((!layer.type || layer.type === "image") && layer.source && layer.source !== "static_url") {
          const isRowField = layer.source === "primary_art_url" || layer.source === "secondary_art_url";
          return {
            element_id: id,
            layer_type: "image",
            source: layer.source,
            patch_example: isRowField
              ? { [layer.source]: "https://..." }
              : { payload_data: { resolved_dynamic_art: { [id]: "https://..." } } },
            ...(layer.ai_description ? { ai_description: layer.ai_description } : {})
          };
        }
        if (layer.type === "icon_array") {
          const isGroup = layer.repeat_mode === "group" && layer.source_group_id;
          return {
            element_id: id,
            layer_type: "icon_array",
            repeat_mode: isGroup ? "group" : "single_icon",
            payload_key: id,
            accepted_values: isGroup
              ? "Number (repeat count) OR Array of objects mapping child layer IDs (e.g., [{ label_en, label_ar, icon }])"
              : "Number (count of '" + (layer.default_icon || "icon") + "') OR Array of icon slugs/URLs (e.g., ['combat', 'willpower'])",
            patch_example: { payload_data: { [id]: isGroup ? 2 : ["combat", "willpower"] } },
            ...(layer.ai_description ? { ai_description: layer.ai_description } : {})
          };
        }
        return null;
      })
      .filter(Boolean);

    const describedLayers = (layers) => (Array.isArray(layers) ? layers : [])
      .filter((layer) => layer && layer.visible !== false && layer.type !== "socket" && layer.ai_description)
      .map((layer) => ({
        element_id: layer.element_id || layer.zone_key,
        type: layer.type || "image",
        ai_description: layer.ai_description
      }));

    const unwrapCustom = (raw) => Array.isArray(raw) ? raw : [...(Array.isArray(raw?.front) ? raw.front : []), ...(Array.isArray(raw?.back) ? raw.back : [])];
    const customTextFields = (raw) => dynamicTextFields(unwrapCustom(raw));
    const customMediaAndArrays = (raw) => dynamicMediaAndArrays(unwrapCustom(raw));
    const customDescribedLayers = (raw) => describedLayers(unwrapCustom(raw));
    //=========This code for "Self-documenting dynamic text, image, and icon-array payload schemas"=========

    const mapSocket = (socket, domPrefix) => ({
      socket_id: socket.socket_id,
      ...(domPrefix ? { dom_id: domPrefix + "__" + socket.socket_id } : {}),
      kind: socket.kind,
      accepts: socket.accepts,
      x: socket.x,
      y: socket.y,
      width: socket.width,
      height: socket.height,
      match_template_id: socket.match_template_id || null,
      label_en: socket.label_en || "",
      label_ar: socket.label_ar || "",
      ...(socket.ai_description ? { ai_description: socket.ai_description } : {}),
      ...(socket.kind === "button" ? {
        is_button: true,
        bg_color: socket.bg_color || "",
        text_color: socket.text_color || "",
        border_color: socket.border_color || "",
        border_radius: socket.border_radius ?? 8,
        font_size: socket.font_size ?? 14
      } : {})
    });

    const cardRows = filteredElements.filter((row) => normalizeCategory(row) === "card");
    const nonCardRows = filteredElements.filter((row) => normalizeCategory(row) !== "card");

    //=========This code for "Dynamic media and icon arrays in serialized component"=========
    const serializeComponent = (row) => {
      const cat = normalizeCategory(row);
      const tpl = byId.get(row.template_id);
      const customNotes = customDescribedLayers(row.payload_data?.custom_layers);
      const mediaAndArrays = [...dynamicMediaAndArrays(tpl?.layer_stack_config?.layers), ...customMediaAndArrays(row.payload_data?.custom_layers)];
      const resolvedWidgetType = row.payload_data?.widget_type || (widgetTypes.has(cat) ? cat : "") || tpl?.layer_stack_config?.widget_type || "";
      return {
        element_id: row.element_id,
        category: cat,
        subtype: row.element_subtype || null,
        template_id: row.template_id || null,
        expansion_id: row.expansion_id || null,
        quantity: row.quantity_in_box || 1,
        is_hud: cat === "hud_panel",
        ...(resolvedWidgetType ? {
          widget_type: resolvedWidgetType,
          widget_config: { ...(tpl?.layer_stack_config?.widget_config || {}), ...(row.payload_data?.widget_config || {}) },
          disabled: Boolean(row.payload_data?.disabled),
          trigger_states: Object.keys(row.payload_data?.triggers || tpl?.layer_stack_config?.triggers || {})
        } : {}),
        animate_on_table: Boolean(row.payload_data?.animate_on_table ?? tpl?.layer_stack_config?.animate_on_table),
        ...(row.payload_data?.ai_description ? { ai_description: row.payload_data.ai_description } : {}),
        title_en: row.payload_data?.title_en || "",
        title_ar: row.payload_data?.title_ar || "",
        dom_id_pattern: row.element_id,
        dynamic_text_fields: [...dynamicTextFields(tpl?.layer_stack_config?.layers), ...customTextFields(row.payload_data?.custom_layers)],
        ...(mediaAndArrays.length ? { dynamic_media_and_arrays: mediaAndArrays } : {}),
        ...(customNotes.length ? { custom_layers_with_descriptions: customNotes } : {}),
        ...(cat === "draw_bag" ? {
          draw_bag_config: {
            bag_items: Array.isArray(row.payload_data?.bag_items) ? row.payload_data.bag_items : [],
            draw_mode: row.payload_data?.draw_mode || "random_without_replacement",
            auto_refill_on_empty: !!row.payload_data?.auto_refill_on_empty
          }
        } : {}),
        sockets: getMergedComponentSockets(row, tpl).map((socket) => mapSocket(socket, row.element_id))
      };
    };
    //=========This code for "Dynamic media and icon arrays in serialized component"=========

    const cardsByTemplateMap = new Map();
    for (const row of cardRows) {
      const key = row.template_id || "__standalone__";
      if (!cardsByTemplateMap.has(key)) cardsByTemplateMap.set(key, []);
      const payload = row.payload_data || {};
      const dynamicValues = {};
      for (const [k, v] of Object.entries(payload)) {
        if (["title_en", "title_ar", "ai_description", "custom_layers", "layer_overrides", "custom_sockets", "animate_on_table", "component_kind"].includes(k)) continue;
        if (v !== "" && v !== null && v !== undefined) dynamicValues[k] = v;
      }
      cardsByTemplateMap.get(key).push({
        element_id: row.element_id,
        subtype: row.element_subtype || null,
        expansion_id: row.expansion_id || null,
        quantity: row.quantity_in_box || 1,
        title_en: payload.title_en || "",
        title_ar: payload.title_ar || "",
        ...(payload.ai_description ? { ai_description: payload.ai_description } : {}),
        ...(Object.keys(dynamicValues).length ? { fields: dynamicValues } : {})
      });
    }

    //=========This code for "Dynamic text fields and media arrays in compacted card decks"=========
    const card_decks_by_template = Array.from(cardsByTemplateMap.entries()).map(([tplId, cards]) => {
      const tpl = tplId === "__standalone__" ? null : byId.get(tplId);
      const tplTextFields = dynamicTextFields(tpl?.layer_stack_config?.layers);
      const tplMediaArrays = dynamicMediaAndArrays(tpl?.layer_stack_config?.layers);
      return {
        template_id: tplId === "__standalone__" ? null : tplId,
        ...(tpl?.layer_stack_config?.ai_description ? { template_ai_description: tpl.layer_stack_config.ai_description } : {}),
        ...(tplTextFields.length ? { dynamic_text_fields: tplTextFields } : {}),
        ...(tplMediaArrays.length ? { dynamic_media_and_arrays: tplMediaArrays } : {}),
        unique_cards: cards.length,
        total_copies: cards.reduce((sum, c) => sum + (c.quantity || 1), 0),
        cards
      };
    });
    //=========This code for "Dynamic text fields and media arrays in compacted card decks"=========

    //=========This code for "Export runtime_api syntax guide and full layer schemas in AI Contract"=========
    return {
      game_id: state.game,
      contract_scope: isFiltered ? "filtered" : scope,
      ...(isFiltered && options.filterCriteria ? { filter_criteria: options.filterCriteria } : {}),
      ...(expansionFilter ? { expansion_filter: expansionFilter } : {}),
      exported_at: new Date().toISOString(),
      runtime_api: {
        update_component_in_place: {
          call: "window.DGA_TableViewport.refreshForgedComponent(domId, { payload_data: { ... } })",
          notes: "Merges payload_data keys in place, increments version_hash, repaints bilingual text/art/icon arrays, and preserves occupied sockets."
        },
        mount_component: {
          call: "window.DGA_TableViewport.mountForgedComponent(elementRow, { domId, defaultRect, role })"
        },
        button_click_hooks: {
          primary_hook: "window.DGA_ActiveGame.onButtonClick = function(buttonId, elementRow, buttonEl) { ... }",
          fallback_hook: "window.DGA_ActiveGame.onCardInteract = function(action, elementRow, targetEl) { if (action === 'button_click') ... }",
          dom_event: "document.addEventListener('dga:button-click', (e) => { const { buttonId, domId, elementRow } = e.detail; })"
        },
        card_interaction_hook: {
          call: "window.DGA_ActiveGame.onCardInteract = function(action, cardRow, slotEl) { ... }",
          actions: ["click_hand", "placed_click", "button_click"]
        },
        interactive_widgets_api: {
          change_hook: "window.DGA_ActiveGame.onWidgetChange = function({ widgetId, domId, widgetType, value, elementRow, hostEl }) { ... }",
          dom_event: "document.addEventListener('dga:widget-change', (e) => { const { widgetId, domId, widgetType, value } = e.detail; })",
          dynamic_dropdown_options: "window.DGA_Widgets.setWidgetOptions(domId, [{ value: 'opt_1', label_en: 'Choice 1', label_ar: 'الخيار ١' }], 'opt_1')",
          set_widget_value: "window.DGA_Widgets.setWidgetValue(domId, newValue)",
          lock_or_unlock: "window.DGA_Widgets.setWidgetDisabled(domId, true /* or false */)",
          show_or_hide_animated: "window.DGA_Widgets.showWidget(domId) / window.DGA_Widgets.hideWidget(domId)"
        },
        inline_icons_syntax: "Embed [icon:<slug>] or :<slug>: inside text strings (built-in: [willpower], [intellect], [combat], [agility], [wild], [action])."
      },
      templates: filteredTemplates.map((row) => {
        const layerNotes = describedLayers(row.layer_stack_config?.layers);
        const mediaAndArrays = dynamicMediaAndArrays(row.layer_stack_config?.layers);
        const tplWidgetType = row.layer_stack_config?.widget_type || "";
        return {
          template_id: row.template_id,
          ...(row.layer_stack_config?.ai_description ? { ai_description: row.layer_stack_config.ai_description } : {}),
          ...(tplWidgetType ? {
            widget_type: tplWidgetType,
            widget_config: row.layer_stack_config.widget_config || {},
            trigger_states: Object.keys(row.layer_stack_config.triggers || {})
          } : {}),
          canvas_width: row.canvas_width,
          canvas_height: row.canvas_height,
          animate_on_table: Boolean(row.layer_stack_config?.animate_on_table),
          dynamic_text_fields: dynamicTextFields(row.layer_stack_config?.layers),
          ...(mediaAndArrays.length ? { dynamic_media_and_arrays: mediaAndArrays } : {}),
          ...(layerNotes.length ? { described_layers: layerNotes } : {}),
          sockets: Array.isArray(row.layer_stack_config?.sockets) ? row.layer_stack_config.sockets.map((socket) => mapSocket(socket, null)) : []
        };
      }),
      ...(nonCardRows.length ? { components: nonCardRows.map(serializeComponent) } : {}),
      ...(card_decks_by_template.length ? { card_decks_by_template } : {})
    };
    //=========This code for "Export runtime_api syntax guide and full layer schemas in AI Contract"=========
  }
  //=========This code for "Build AI game component contract"=========

  //=========This code for "Export game component contract helpers"=========
  return { setGameContext, updateButtons, renderLists, renderElementList, resetElement, fillElement, elementPayload, upsertRows, deleteRow, deleteRows, saveTemplate, getMergedComponentSockets, buildGameComponentContract };
  //=========This code for "Export game component contract helpers"=========
};
