//=========This code for "CAD persistence module initialization"=========
window.DGA_CADPersistence = (function () {
  "use strict";
  //=========This code for "CAD selectable components excluding forged sockets"=========
  const DGA_CAD_SELECTABLE_SELECTOR = ".dga_deck_pile:not(.dga_forged_socket), .dga_token_pool:not(.dga_forged_socket), .dga_playmat_container:not(.dga_forged_socket), .dga_slot_zone:not(.dga_forged_socket), .dga_cad_spawned:not(.dga_forged_socket), [data-dga-role]:not(.dga_forged_socket):not(.dga_cad_fx_zone)";
  //=========This code for "CAD selectable components excluding forged sockets"=========
  let state = null, callbacks = null;
  let dgaToastDismissTimer = null;
  function init(sharedState, sharedCallbacks) { state = sharedState; callbacks = sharedCallbacks; }
  //=========This code for "CAD persistence module initialization"=========

  //=========This code for "CAD getTableSnapshot"=========
  //=========This code for "Parse CAD Element Rotation Degrees Helper"=========
  function getElementRotation(el) {
    if (!el) return 0;
    const dsRot = Number(el.dataset?.dgaRotation);
    if (Number.isFinite(dsRot)) return dsRot;
    const m = String(el.style?.transform || "").match(/rotate\(\s*(-?\d+(?:\.\d+)?)deg\s*\)/i);
    return m && Number.isFinite(Number(m[1])) ? Number(m[1]) : 0;
  }
  //=========This code for "Parse CAD Element Rotation Degrees Helper"=========

  function getTableSnapshot() {
    const elements = document.querySelectorAll(DGA_CAD_SELECTABLE_SELECTOR);
    const snap = [];
    elements.forEach((el) => {
      snap.push({
        id: el.id,
        left: el.style.left || (el.offsetLeft + "px"),
        top: el.style.top || (el.offsetTop + "px"),
        width: el.style.width || "",
        height: el.style.height || "",
        //=========This code for "Capture zIndex and Rotation in CAD History Snapshot"=========
        zIndex: el.style.zIndex !== "" ? (Number.isFinite(Number(el.style.zIndex)) ? Number(el.style.zIndex) : el.style.zIndex) : "",
        rotation: getElementRotation(el),
        //=========This code for "Capture hideInLiveGame and placeholderText in CAD History Snapshot"=========
        hideInLiveGame: el.dataset.dgaHideInGame === "1",
        placeholderText: el.dataset.dgaOrigLabelText !== undefined ? el.dataset.dgaOrigLabelText : undefined,
        //=========This code for "Capture hideInLiveGame and placeholderText in CAD History Snapshot"=========
        //=========This code for "Capture zIndex and Rotation in CAD History Snapshot"=========
        className: el.className,
        parentZone: el.parentElement ? el.parentElement.id : null,
        //=========This code for "Persist CAD groups, forged IDs, and FX in history"=========
        innerHTML: (()=>{const copy=el.cloneNode(true);copy.querySelectorAll(".dga_cad_fx_canvas").forEach(canvas=>canvas.remove());return copy.innerHTML;})(),
        dgaGroupId: el.dataset.dgaGroupId || null,
        dgaForgedElementId: el.dataset.dgaForgedElementId || null,
        dgaCadFx: el.dataset.dgaCadFx ? JSON.parse(el.dataset.dgaCadFx) : null,
        //=========This code for "Persist CAD groups, forged IDs, and FX in history"=========
        //=========This code for "Preserve forged component identity and artwork in history"=========
        dgaRole: el.getAttribute("data-dga-role"),
        dgaComponent: el.getAttribute("data-dga-component"),
        //=========This code for "Preserve CAD Gameplay Role in History Snapshots"=========
        dgaLogicRole: el.dataset.dgaLogicRole || null,
        //=========This code for "Preserve CAD Gameplay Role in History Snapshots"=========
        position: el.style.position, backgroundImage: el.style.backgroundImage,
        backgroundSize: el.style.backgroundSize, backgroundRepeat: el.style.backgroundRepeat,
        //=========This code for "Persist Screen HUD and Action Button state in CAD history and catalog"=========
        isHud:el.dataset.dgaHud==="1" || el.parentElement?.id==="dga_hud_screen_layer",isButton:el.dataset.dgaButton==="1" || el.classList.contains("dga_cad_action_btn"),labelEn:el.dataset.dgaLabelEn || undefined,labelAr:el.dataset.dgaLabelAr || undefined,bgColor:el.style.backgroundColor || el.style.background || undefined,textColor:el.style.color || undefined,borderColor:el.style.borderColor || undefined,borderRadius:el.style.borderRadius || undefined,fontSize:el.style.fontSize || undefined,pointerEvents:el.style.pointerEvents || undefined,cursor:el.style.cursor || undefined
        //=========This code for "Persist Screen HUD and Action Button state in CAD history and catalog"=========
        //=========This code for "Preserve forged component identity and artwork in history"=========
      });
    });
    //=========This code for "Capture table bounds, surface, and perimeter seat badge flag in history"=========
    return {
      elements: snap,
      tableBounds: window.DGA_TableViewport?.getTableBounds?.() || { width: 2400, height: 1600 },
      tableSurface: window.DGA_TableViewport?.getTableSurfaceConfig?.() || null,
      showPerimeterSeatBadges: Boolean(window.DGA_TableSeatAnchors?.getPerimeterSeatBadgesVisible?.())
    };
    //=========This code for "Capture table bounds, surface, and perimeter seat badge flag in history"=========
  }
  //=========This code for "CAD getTableSnapshot"=========

  //=========This code for "CAD initSessionHistory"=========
  function initSessionHistory() {
    state.history = [{
      label: "Initial",
      snapshot: getTableSnapshot()
    }];
    state.historyIndex = 0;
    updateHistoryButtonsState();
    saveHistoryToStorage();
  }
  //=========This code for "CAD initSessionHistory"=========

  //=========This code for "CAD pushHistoryStep"=========
  function pushHistoryStep(actionLabel) {
    //=========This code for "Skip duplicate wheel history snapshots"=========
    if(actionLabel==="Scroll Value" && state.history[state.historyIndex] && JSON.stringify(state.history[state.historyIndex].snapshot)===JSON.stringify(getTableSnapshot()))return;
    //=========This code for "Skip duplicate wheel history snapshots"=========
    if (state.historyIndex < state.history.length - 1) {
      state.history = state.history.slice(0, state.historyIndex + 1);
    }
    const snap = getTableSnapshot();
    state.history.push({
      label: actionLabel || "Edit",
      snapshot: snap
    });

    if (state.history.length > (state.maxHistory || 25)) {
      state.history.shift();
    }
    state.historyIndex = state.history.length - 1;

    saveHistoryToStorage();
    updateHistoryButtonsState();
  }
  //=========This code for "CAD pushHistoryStep"=========

  //=========This code for "CAD undoCADStep"=========
  function undoCADStep() {
    if (state.historyIndex <= 0) return;
    const undidAction = state.history[state.historyIndex]?.label || "Action";
    state.historyIndex--;
    const step = state.history[state.historyIndex];
    applySnapshot(step.snapshot);
    updateHistoryButtonsState();
    saveHistoryToStorage();

    if (window.DGA_Utilities?.pushActionLog) {
      window.DGA_Utilities.pushActionLog({
        en: "Layout CAD: Undid " + undidAction + ".",
        ar: "محرر الطاولة: تراجع عن " + undidAction + "."
      });
    }
  }
  //=========This code for "CAD undoCADStep"=========

  //=========This code for "CAD redoCADStep"=========
  function redoCADStep() {
    if (state.historyIndex >= state.history.length - 1) return;
    state.historyIndex++;
    const step = state.history[state.historyIndex];
    applySnapshot(step.snapshot);
    updateHistoryButtonsState();
    saveHistoryToStorage();

    if (window.DGA_Utilities?.pushActionLog) {
      window.DGA_Utilities.pushActionLog({
        en: "Layout CAD: Redid " + step.label + ".",
        ar: "محرر الطاولة: إعادة تطبيق " + step.label + "."
      });
    }
  }
  //=========This code for "CAD redoCADStep"=========

  //=========This code for "CAD applySnapshot"=========
  function applySnapshot(snap) {
    //=========This code for "Restore table bounds from history"=========
    const elements=Array.isArray(snap)?snap:snap?.elements;
    if (!Array.isArray(elements)) return;
    if (!Array.isArray(snap) && snap.tableBounds) window.DGA_TableViewport?.applyTableBounds?.(snap.tableBounds.width,snap.tableBounds.height);
    //=========This code for "Include table surface config in CAD history snapshots"=========
    if (!Array.isArray(snap)) window.DGA_TableViewport?.applyTableSurfaceConfig?.(snap.tableSurface || null);
    //=========This code for "Include table surface config in CAD history snapshots"=========
    //=========This code for "Restore perimeter seat badge visibility from CAD history snapshots"=========
    if (!Array.isArray(snap) && typeof snap.showPerimeterSeatBadges === "boolean") {
      window.DGA_TableSeatAnchors?.setPerimeterSeatBadgesVisible?.(snap.showPerimeterSeatBadges);
      const chkPerim = document.getElementById("dga_cad_chk_perimeter_badges");
      if (chkPerim) chkPerim.checked = snap.showPerimeterSeatBadges;
    }
    //=========This code for "Restore perimeter seat badge visibility from CAD history snapshots"=========
    //=========This code for "Restore table bounds from history"=========

    const currentElements = document.querySelectorAll(DGA_CAD_SELECTABLE_SELECTOR);
    const snapIdMap = new Map();
    elements.forEach((rec) => snapIdMap.set(rec.id, rec));

    currentElements.forEach((el) => {
      if (!snapIdMap.has(el.id)) {
        //=========This code for "Persist CAD groups, forged IDs, and FX in history"=========
        el.querySelectorAll(".dga_cad_fx_canvas").forEach(canvas=>canvas.dgaStopFX?.());
        //=========This code for "Persist CAD groups, forged IDs, and FX in history"=========
        el.remove();
      }
    });

    elements.forEach((rec) => {
      let el = document.getElementById(rec.id);
      if (!el) {
        //=========This code for "Persist Screen HUD and Action Button state in CAD history and catalog"=========
        const parent = rec.isHud ? document.getElementById("dga_hud_screen_layer") : ((rec.parentZone && document.getElementById(rec.parentZone)) || document.getElementById("dga_zone_decks_and_pools"));
        //=========This code for "Persist Screen HUD and Action Button state in CAD history and catalog"=========
        if (parent) {
          el = document.createElement("div");
          el.id = rec.id;
          parent.appendChild(el);
        }
      }

      if (el) {
        el.className = rec.className;
        //=========This code for "Persist Screen HUD and Action Button state in CAD history and catalog"=========
        if(rec.isHud){el.dataset.dgaHud="1";el.style.pointerEvents="auto";}else{delete el.dataset.dgaHud;if(rec.pointerEvents!==undefined)el.style.pointerEvents=rec.pointerEvents;}
        if(rec.isButton)el.dataset.dgaButton="1";else delete el.dataset.dgaButton;
        if(rec.labelEn!==undefined)el.dataset.dgaLabelEn=rec.labelEn;else delete el.dataset.dgaLabelEn;if(rec.labelAr!==undefined)el.dataset.dgaLabelAr=rec.labelAr;else delete el.dataset.dgaLabelAr;
        for(const [key,prop] of [["bgColor","background"],["textColor","color"],["borderColor","borderColor"],["borderRadius","borderRadius"],["fontSize","fontSize"],["cursor","cursor"]])if(rec[key]!==undefined)el.style[prop]=rec[key];
        //=========This code for "Persist Screen HUD and Action Button state in CAD history and catalog"=========
        //=========This code for "Restore forged component identity and artwork"=========
        //=========This code for "Persist CAD groups, forged IDs, and FX in history"=========
        el.querySelectorAll(".dga_cad_fx_canvas").forEach(canvas=>{canvas.dgaStopFX?.();canvas.remove();});
        if (el.innerHTML !== rec.innerHTML) el.innerHTML = rec.innerHTML;
        if(rec.dgaGroupId)el.dataset.dgaGroupId=rec.dgaGroupId;else delete el.dataset.dgaGroupId;
        if(rec.dgaForgedElementId)el.dataset.dgaForgedElementId=rec.dgaForgedElementId;else delete el.dataset.dgaForgedElementId;
        //=========This code for "Persist CAD groups, forged IDs, and FX in history"=========
        if (rec.dgaRole != null) el.setAttribute("data-dga-role", rec.dgaRole);
        if (rec.dgaComponent != null) el.setAttribute("data-dga-component", rec.dgaComponent);
        //=========This code for "Restore CAD Gameplay Role from History Snapshots"=========
        if (rec.dgaLogicRole) el.dataset.dgaLogicRole = rec.dgaLogicRole;
        else delete el.dataset.dgaLogicRole;
        //=========This code for "Restore CAD Gameplay Role from History Snapshots"=========
        if (rec.position !== undefined) el.style.position = rec.position;
        if (rec.backgroundImage !== undefined) el.style.backgroundImage = rec.backgroundImage;
        if (rec.backgroundSize !== undefined) el.style.backgroundSize = rec.backgroundSize;
        if (rec.backgroundRepeat !== undefined) el.style.backgroundRepeat = rec.backgroundRepeat;
        //=========This code for "Restore forged component identity and artwork"=========
        el.style.left = rec.left;
        el.style.top = rec.top;
        el.style.width = rec.width || "";
        el.style.height = rec.height || "";
        //=========This code for "Restore zIndex and Rotation from CAD History Snapshot"=========
        el.style.zIndex = (rec.zIndex !== undefined && rec.zIndex !== null && rec.zIndex !== "") ? String(rec.zIndex) : "";
        const snapRot = Number(rec.rotation);
        if (Number.isFinite(snapRot) && snapRot !== 0) {
          el.dataset.dgaRotation = String(snapRot);
          el.style.transform = `rotate(${snapRot}deg)`;
        } else {
          delete el.dataset.dgaRotation;
          el.style.transform = "";
        }
        //=========This code for "Restore hideInLiveGame and placeholderText from CAD History Snapshot"=========
        if (rec.hideInLiveGame) {
          el.dataset.dgaHideInGame = "1";
          const isCad = Boolean(window.DGA_LayoutCAD?.isCADActive?.());
          el.style.opacity = isCad ? "0.45" : "0";
          el.style.pointerEvents = isCad ? (el.dataset.dgaHud === "1" ? "auto" : "") : "none";
        } else {
          delete el.dataset.dgaHideInGame;
          el.style.opacity = "";
          el.style.pointerEvents = el.dataset.dgaHud === "1" ? "auto" : "";
        }
        if (rec.placeholderText !== undefined) {
          const pText = String(rec.placeholderText);
          el.dataset.dgaOrigLabelText = pText;
          const strongEl = el.querySelector(":scope > strong");
          if (strongEl) {
            strongEl.textContent = pText;
            strongEl.style.display = pText === "" ? "none" : "";
          } else {
            Array.from(el.childNodes).forEach((n) => { if (n.nodeType === 3) n.remove(); });
            if (pText !== "") el.prepend(document.createTextNode(pText));
          }
        } else {
          delete el.dataset.dgaOrigLabelText;
        }
        //=========This code for "Restore hideInLiveGame and placeholderText from CAD History Snapshot"=========
        //=========This code for "Restore zIndex and Rotation from CAD History Snapshot"=========
        //=========This code for "Persist CAD groups, forged IDs, and FX in history"=========
        window.DGA_TableViewport?.applyElementVisualFx?.(el,rec.dgaCadFx || {});
        //=========This code for "Persist CAD groups, forged IDs, and FX in history"=========
      }
    });

    state.selectedElements = state.selectedElements.filter((el) => document.body.contains(el));
    if (state.keyObject && !document.body.contains(state.keyObject)) {
      state.keyObject = state.selectedElements[0] || null;
    }
    callbacks?.updateSelectionVisuals?.();
    callbacks?.updatePropertiesHUD?.();
    callbacks?.updateLockToolbarState?.();
    window.DGA_RuntimeRenderer?.previewAllCadElements?.();
  }
  //=========This code for "CAD applySnapshot"=========

  //=========This code for "CAD saveHistoryToStorage"=========
  function saveHistoryToStorage() {
    try {
      const data = {
        history: state.history,
        index: state.historyIndex
      };
      localStorage.setItem("dga_cad_history_state", JSON.stringify(data));
    } catch (_) {}
  }
  //=========This code for "CAD saveHistoryToStorage"=========

  //=========This code for "CAD updateHistoryButtonsState"=========
  function updateHistoryButtonsState() {
    const btnUndo = document.getElementById("dga_cad_btn_undo");
    const btnRedo = document.getElementById("dga_cad_btn_redo");
    if (!btnUndo || !btnRedo) return;

    const canUndo = state.historyIndex > 0;
    const canRedo = state.historyIndex < state.history.length - 1;

    btnUndo.disabled = !canUndo;
    btnRedo.disabled = !canRedo;

    btnUndo.title = canUndo
      ? "Undo: " + state.history[state.historyIndex].label + " (Ctrl+Z)"
      : "Undo (Ctrl+Z)";
    btnRedo.title = canRedo
      ? "Redo: " + state.history[state.historyIndex + 1].label + " (Ctrl+Y)"
      : "Redo (Ctrl+Y)";
  }
  //=========This code for "CAD updateHistoryButtonsState"=========

  //=========This code for "CAD saveCoordinatesToSupabase"=========
  async function saveCoordinatesToSupabase() {
    if (state.isSavingLayout) return;
    state.isSavingLayout = true;
    try {
    const coords = exportCoordinatesPayload();
    let targetGameId = "global";

    if (window.DGA_Loader && typeof window.DGA_Loader.getCurrentGame === "function") {
      const activeGame = window.DGA_Loader.getCurrentGame();
      if (activeGame && activeGame.game_id) targetGameId = activeGame.game_id;
    }

    let saved = false;
    if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo() && targetGameId !== "global") {
      try {
        const client = window.DGA_Supabase.getClient();
        //=========This code for "Preserve cover blueprint and hand drawer setting when saving CAD coordinates"=========
        const existing = await client.from("dga_games_catalog").select("table_layout_config").eq("game_id", targetGameId).maybeSingle();
        if (existing.error || !existing.data) throw existing.error || new Error("Catalog game not found.");
        const mergedPayload = { ...coords };
        const curLayout = window.DGA_Loader?.getCurrentGame?.()?.table_layout_config;
        const dbLayout = existing.data.table_layout_config;
        if (Object.hasOwn(dbLayout || {}, "__cover_studio")) mergedPayload.__cover_studio = dbLayout.__cover_studio;
        if (Object.hasOwn(curLayout || {}, "has_player_hand")) mergedPayload.has_player_hand = curLayout.has_player_hand;
        else if (Object.hasOwn(dbLayout || {}, "has_player_hand")) mergedPayload.has_player_hand = dbLayout.has_player_hand;
        //=========This code for "Preserve cover blueprint and hand drawer setting when saving CAD coordinates"=========
        const { data, error } = await client
          .from("dga_games_catalog")
          .update({ table_layout_config: mergedPayload })
          .eq("game_id", targetGameId)
          .select("game_id").maybeSingle();

        //=========This code for "Preserve Active Room Reference When Re-Initializing Logic Runtime on CAD Save"=========
        if (!error && data) {
          saved = true;
          const activeGame = window.DGA_Loader?.getCurrentGame?.();
          if (activeGame && activeGame.game_id === targetGameId) {
            activeGame.table_layout_config = mergedPayload;
            const currentRoom = window.DGA_Loader?.getCurrentRoom?.() || null;
            window.DGA_LogicRuntime?.initRuntime?.(activeGame, currentRoom);
          }
        }
        //=========This code for "Preserve Active Room Reference When Re-Initializing Logic Runtime on CAD Save"========= else console.warn("[DGA_CAD] Catalog layout save was not confirmed:", error || "No matching catalog row was returned.");
      } catch (err) {
        console.warn("CAD Supabase layout save error:", err);
      }
    }

//=========This code for "Catalog Persistence Completion, Save Toast Trigger, and Lock Release"=========
    if (window.DGA_Utilities?.pushActionLog) {
      window.DGA_Utilities.pushActionLog({
        en: saved
          ? "Layout CAD: Committed coordinates to Supabase (" + targetGameId + ")."
          : "Layout CAD: Catalog save could not be confirmed. The layout remains in this room.",
        ar: saved
          ? "محرر الطاولة: تم حفظ إحداثيات الطاولة في قاعدة البيانات."
          : "محرر الطاولة: تعذّر تأكيد الحفظ في الكتالوج. يظل التخطيط في هذه الغرفة."
      });
    }
    showSaveToastHUD(targetGameId, saved);
    } finally {
      state.isSavingLayout = false;
    }
  }
  //=========This code for "CAD saveCoordinatesToSupabase"=========

  //=========This code for "CAD showSaveToastHUD"=========
  function showSaveToastHUD(targetGameId, saved) {
    let toast = document.getElementById("dga_cad_save_toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "dga_cad_save_toast";
      toast.className = "dga_cad_save_toast dga_hidden";
      const stage = document.getElementById("dga_table_stage_wrapper") || document.body;
      stage.appendChild(toast);
    }

    const isAr = (window.DGA_I18n && typeof window.DGA_I18n.getLanguage === "function" && window.DGA_I18n.getLanguage() === "ar");
    if (saved) {
      toast.textContent = isAr
        ? "💾 تم حفظ إحداثيات الطاولة في قاعدة البيانات (" + targetGameId + ")"
        : "💾 Table Layout Saved to Catalog (" + targetGameId + ")";
      toast.style.borderColor = "#059669";
      toast.style.color = "#34d399";
    } else {
      toast.textContent = isAr
        ? "⚠️ تعذّر تأكيد الحفظ في الكتالوج"
        : "⚠️ Catalog Save Not Confirmed";
      toast.style.borderColor = "#b45309";
      toast.style.color = "#fbbf24";
    }

    toast.classList.remove("dga_hidden");
    toast.style.opacity = "1";

    clearTimeout(dgaToastDismissTimer);
    dgaToastDismissTimer = setTimeout(function () {
      toast.style.opacity = "0";
      setTimeout(function () {
        toast.classList.add("dga_hidden");
      }, 300);
    }, 2200);
  }
  //=========This code for "CAD showSaveToastHUD"=========

  //=========This code for "CAD exportCoordinatesPayload"=========
  function exportCoordinatesPayload() {
    const coords = {};
    document.querySelectorAll(DGA_CAD_SELECTABLE_SELECTOR).forEach((el) => {
      const id = el.id || "unnamed_node";
      //=========This code for "Persist Screen HUD and Action Button state in CAD history and catalog"=========
      const isHud=el.dataset.dgaHud==="1" || el.parentElement?.id==="dga_hud_screen_layer",isButton=el.dataset.dgaButton==="1" || el.classList.contains("dga_cad_action_btn");
      //=========This code for "Persist Screen HUD and Action Button state in CAD history and catalog"=========
      coords[id] = {
        left: el.style.left || (el.offsetLeft + "px"),
        top: el.style.top || (el.offsetTop + "px"),
        width: el.style.width || "auto",
        height: el.style.height || "auto",
        //=========This code for "Export zIndex and Rotation to table_layout_config"=========
        zIndex: el.style.zIndex !== "" ? (Number.isFinite(Number(el.style.zIndex)) ? Number(el.style.zIndex) : el.style.zIndex) : undefined,
        rotation: getElementRotation(el) || undefined,
        //=========This code for "Export hideInLiveGame and placeholderText to table_layout_config"=========
        hideInLiveGame: el.dataset.dgaHideInGame === "1" ? true : undefined,
        placeholderText: el.dataset.dgaOrigLabelText !== undefined ? el.dataset.dgaOrigLabelText : undefined,
        //=========This code for "Export hideInLiveGame and placeholderText to table_layout_config"=========
        //=========This code for "Export zIndex and Rotation to table_layout_config"=========
        //=========This code for "Export CAD groups, forged IDs, and FX to table_layout_config"=========
        groupId: el.dataset.dgaGroupId || undefined,
        forgedElementId: el.dataset.dgaForgedElementId || undefined,
        cadFx: el.dataset.dgaCadFx ? JSON.parse(el.dataset.dgaCadFx) : undefined,
        //=========This code for "Export CAD Gameplay Role to table_layout_config"=========
        logicRole: el.dataset.dgaLogicRole ? JSON.parse(el.dataset.dgaLogicRole) : undefined,
        //=========This code for "Export CAD Gameplay Role to table_layout_config"=========
        //=========This code for "Persist Screen HUD and Action Button state in CAD history and catalog"=========
        isHud:isHud || undefined,...(isButton?{isButton:true,label_en:el.dataset.dgaLabelEn || "Action",label_ar:el.dataset.dgaLabelAr || "إجراء",bgColor:el.style.backgroundColor || el.style.background || "#1e3a8a",textColor:el.style.color || "#ffffff",borderColor:el.style.borderColor || "#38bdf8",borderRadius:Number.isFinite(parseFloat(el.style.borderRadius))?parseFloat(el.style.borderRadius):8,fontSize:Number.isFinite(parseFloat(el.style.fontSize))?parseFloat(el.style.fontSize):14}:{}),
        //=========This code for "Persist Screen HUD and Action Button state in CAD history and catalog"=========
        //=========This code for "Export CAD groups, forged IDs, and FX to table_layout_config"=========
        //=========This code for "Saved CAD Playmat Parent"=========
        parentContainerId: el.parentElement?.classList.contains("dga_playmat_container")
          ? el.parentElement.id || null : null
      };
    });

    //=========This code for "Persist table bounds with CAD coordinates"=========
    coords.__table_bounds = window.DGA_TableViewport?.getTableBounds?.() || { width:2400, height:1600 };
    //=========This code for "Persist __table_surface in table_layout_config"=========
    coords.__table_surface = window.DGA_TableViewport?.getTableSurfaceConfig?.() || undefined;
    //=========This code for "Persist __table_surface in table_layout_config"=========
    //=========This code for "Persist showPerimeterSeatBadges flag in table_layout_config"=========
    coords.showPerimeterSeatBadges = Boolean(window.DGA_TableSeatAnchors?.getPerimeterSeatBadgesVisible?.());
    //=========This code for "Persist showPerimeterSeatBadges flag in table_layout_config"=========
    //=========This code for "Persist table bounds with CAD coordinates"=========
    const devOut = document.getElementById("dga_dev_layout_json_output");
    if (devOut) {
      devOut.value = JSON.stringify(coords, null, 2);
    }
    return coords;
  }
  //=========This code for "CAD exportCoordinatesPayload"=========

  //=========This code for "CAD saveToolbarState"=========
  function saveToolbarState() {
    const toolbar = document.getElementById("dga_cad_floating_toolbar");
    if (!toolbar) return;
    const isVert = toolbar.classList.contains("dga_cad_vertical");
    const isDockR = toolbar.classList.contains("dga_cad_dock_right");
    const state = {
      left: toolbar.style.left,
      top: toolbar.style.top,
      right: toolbar.style.right,
      isVertical: isVert,
      isDockRight: isDockR
    };
    try {
      localStorage.setItem("dga_cad_toolbar_state", JSON.stringify(state));
    } catch (_) {}
  }
  //=========This code for "CAD saveToolbarState"=========

  //=========This code for "CAD restoreToolbarPosition"=========
  function restoreToolbarPosition() {
    const toolbar = document.getElementById("dga_cad_floating_toolbar");
    if (!toolbar) return;
    try {
      const raw = localStorage.getItem("dga_cad_toolbar_state");
      if (!raw) return;
      const state = JSON.parse(raw);
      if (!state) return;

      toolbar.classList.toggle("dga_cad_vertical", !!state.isVertical);
      toolbar.classList.toggle("dga_cad_dock_right", !!state.isDockRight);
      toolbar.style.transform = "none";

      const winW = window.innerWidth;
      const winH = window.innerHeight;

      if (state.isVertical) {
        const tbH = toolbar.offsetHeight || 380;
        const savedTop = parseFloat(state.top) || 64;
        const clampedTop = Math.min(Math.max(10, savedTop), Math.max(10, winH - tbH - 10));

        toolbar.style.top = clampedTop + "px";
        if (state.isDockRight) {
          toolbar.style.left = "auto";
          toolbar.style.right = state.right || "14px";
        } else {
          toolbar.style.left = state.left || "14px";
          toolbar.style.right = "auto";
        }
      } else {
        const tbW = toolbar.offsetWidth || 560;
        const tbH = toolbar.offsetHeight || 44;
        const savedLeft = parseFloat(state.left) || (winW / 2 - tbW / 2);
        const savedTop = parseFloat(state.top) || 16;

        const clampedLeft = Math.min(Math.max(10, savedLeft), Math.max(10, winW - tbW - 10));
        const clampedTop = Math.min(Math.max(10, savedTop), Math.max(10, winH - tbH - 10));

        toolbar.style.left = clampedLeft + "px";
        toolbar.style.top = clampedTop + "px";
        toolbar.style.right = "auto";
      }
    } catch (_) {}
  }
  //=========This code for "CAD restoreToolbarPosition"=========

  //=========This code for "CAD resetToolbarPosition"=========
  function resetToolbarPosition() {
    const toolbar = document.getElementById("dga_cad_floating_toolbar");
    if (!toolbar) return;
    try {
      localStorage.removeItem("dga_cad_toolbar_state");
    } catch (_) {}
    toolbar.classList.remove("dga_cad_vertical", "dga_cad_dock_right");
    toolbar.style.left = "";
    toolbar.style.top = "";
    toolbar.style.right = "";
    toolbar.style.transform = "";

    if (window.DGA_Utilities?.pushActionLog) {
      window.DGA_Utilities.pushActionLog({
        en: "Layout CAD: Reset toolbar to default top-center position.",
        ar: "محرر الطاولة: تمت استعادة الموقع الافتراضي لشريط الأدوات."
      });
    }
  }
  //=========This code for "CAD resetToolbarPosition"=========

  //=========This code for "Import Table Layout JSON Modal and Live Stage Application"=========
  function importCoordinatesPayload(rawInput) {
    let parsed = rawInput;
    if (typeof parsed === "string") {
      try {
        parsed = JSON.parse(parsed);
      } catch (err) {
        throw new Error("Invalid JSON: " + err.message);
      }
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Layout payload must be a JSON object.");
    }

    const nextLayout = structuredClone(parsed);
    const activeGame = window.DGA_Loader?.getCurrentGame?.() || null;
    const currentRoom = window.DGA_Loader?.getCurrentRoom?.() || null;

    if (activeGame?.table_layout_config && Object.hasOwn(activeGame.table_layout_config, "__cover_studio") && !Object.hasOwn(nextLayout, "__cover_studio")) {
      nextLayout.__cover_studio = structuredClone(activeGame.table_layout_config.__cover_studio);
    }

    if (activeGame) {
      activeGame.table_layout_config = nextLayout;
    }

    callbacks?.clearSelection?.();
    if (activeGame) {
      window.DGA_TableViewport?.setupDemoTableForGame?.(activeGame, currentRoom);
    }
    callbacks?.updateSelectionVisuals?.();
    callbacks?.updatePropertiesHUD?.();
    callbacks?.updateLockToolbarState?.();
    window.DGA_LayoutCAD?.refreshGridOverlay?.();
    pushHistoryStep("Import Layout JSON");
    if (activeGame) {
      window.DGA_LogicRuntime?.initRuntime?.(activeGame, currentRoom);
    }
  }

  function openImportLayoutModal() {
    const stageWrapper = document.getElementById("dga_table_stage_wrapper");
    if (!stageWrapper) return;
    let modal = document.getElementById("dga_cad_import_json_modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "dga_cad_import_json_modal";
      modal.className = "dga_hidden";
      modal.style.cssText = "position:absolute;z-index:9880;top:50%;left:50%;transform:translate(-50%,-50%);background:#0b0f19;border:1px solid #38bdf8;border-radius:10px;width:min(620px,94vw);max-height:84vh;display:flex;flex-direction:column;box-shadow:0 16px 48px rgba(0,0,0,0.9);padding:16px;font-family:'Segoe UI',sans-serif;color:#f8fafc;font-size:12px;box-sizing:border-box;gap:10px;";
      modal.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #1e293b;padding-bottom:8px;">' +
          '<strong style="color:#38bdf8;font-size:14px;">📥 Import Table Layout JSON</strong>' +
          '<button type="button" id="dga_cad_import_close_btn" style="background:transparent;border:none;color:#94a3b8;font-size:16px;cursor:pointer;padding:2px 6px;line-height:1;" title="Close (Esc)">✖</button>' +
        '</div>' +
        '<textarea id="dga_cad_import_json_textarea" rows="16" spellcheck="false" style="width:100%;min-height:260px;box-sizing:border-box;background:#06090e;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:10px;font-family:Consolas,monospace;font-size:11.5px;resize:vertical;outline:none;"></textarea>' +
        '<div id="dga_cad_import_json_error" class="dga_hidden" style="color:#fca5a5;background:#450a0a;border:1px solid #991b1b;border-radius:6px;padding:6px 10px;font-size:11.5px;"></div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;">' +
          '<button type="button" id="dga_cad_import_cancel_btn" style="padding:6px 14px;background:#1e293b;color:#cbd5e1;border:1px solid #475569;border-radius:5px;cursor:pointer;font-size:12px;">Cancel</button>' +
          '<button type="button" id="dga_cad_import_apply_btn" style="padding:6px 16px;background:#0284c7;color:#fff;font-weight:bold;border:none;border-radius:5px;cursor:pointer;font-size:12px;">Apply Layout</button>' +
        '</div>';
      stageWrapper.appendChild(modal);
      modal.addEventListener("pointerdown", (e) => e.stopPropagation());

      const closeModal = () => modal.classList.add("dga_hidden");
      document.getElementById("dga_cad_import_close_btn").addEventListener("click", closeModal);
      document.getElementById("dga_cad_import_cancel_btn").addEventListener("click", closeModal);
      document.getElementById("dga_cad_import_apply_btn").addEventListener("click", () => {
        const ta = document.getElementById("dga_cad_import_json_textarea");
        const errBox = document.getElementById("dga_cad_import_json_error");
        try {
          importCoordinatesPayload(ta.value);
          if (errBox) errBox.classList.add("dga_hidden");
          closeModal();
        } catch (err) {
          if (errBox) {
            errBox.textContent = err.message || "Failed to import layout JSON.";
            errBox.classList.remove("dga_hidden");
          }
        }
      });
    }

    const ta = document.getElementById("dga_cad_import_json_textarea");
    const errBox = document.getElementById("dga_cad_import_json_error");
    if (errBox) {
      errBox.textContent = "";
      errBox.classList.add("dga_hidden");
    }
    if (ta) {
      ta.value = JSON.stringify(exportCoordinatesPayload(), null, 2);
    }
    modal.classList.remove("dga_hidden");
    if (ta) {
      setTimeout(() => ta.focus(), 40);
    }
  }
  //=========This code for "Import Table Layout JSON Modal and Live Stage Application"=========

  //=========This code for "CAD persistence public API"=========
  return { init, initSessionHistory, pushHistoryStep, undoCADStep, redoCADStep, saveCoordinatesToSupabase, exportCoordinatesPayload, importCoordinatesPayload, openImportLayoutModal, saveToolbarState, restoreToolbarPosition, resetToolbarPosition };
  //=========This code for "CAD persistence public API"=========
})();
