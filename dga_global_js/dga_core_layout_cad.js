//=========This code for "Table Layout CAD Subsystem: Core Engine Architecture"=========
window.DGA_LayoutCAD = (function () {
  //=========This code for "CAD selectable components excluding forged sockets"=========
  const DGA_CAD_SELECTABLE_SELECTOR = ".dga_deck_pile:not(.dga_forged_socket), .dga_token_pool:not(.dga_forged_socket), .dga_playmat_container:not(.dga_forged_socket), .dga_slot_zone:not(.dga_forged_socket), .dga_cad_spawned:not(.dga_forged_socket), .dga_cad_fx_zone:not(.dga_forged_socket), [data-dga-role]:not(.dga_forged_socket)";
  //=========This code for "CAD selectable components excluding forged sockets"=========
  //=========This code for "CAD shared module state"=========
  const cadState = {
    //=========This code for "CAD Table vs Screen HUD edit layer state"=========
    editLayer: "table",
    //=========This code for "CAD Table vs Screen HUD edit layer state"=========
    active: false, currentTool: "select", selectedElements: [], keyObject: null,
    gridVisible: false, gridSnapActive: false, gridSize: 20, gridOpacity: 0.25,
    gridStyle: "lines", gridSnapAnchor: "corner", aspectLocked: false,
    history: [], historyIndex: -1, maxHistory: 25, distributeMode: "auto",
    dragState: null, resizeState: null, marqueeState: null, spacePanActive: false,
    previousToolBeforeSpace: null, lastPointerX: 0, lastPointerY: 0,
    isSavingLayout: false, savedRotationBeforeCad: 0
  };
  let dgaNudgeDebounceTimer = null;
  let dgaCadListenersBound = false;
  //=========This code for "CAD shared module state"=========

  //=========This code for "CAD module delegates"=========
  const bindCanvasWorldCADInteractions = (...args) => window.DGA_CADSelection?.bindCanvasWorldCADInteractions(...args);
  const updateSelectionVisuals = (...args) => window.DGA_CADSelection?.updateSelectionVisuals(...args);
  const clearSelection = (...args) => window.DGA_CADSelection?.clearSelection(...args);
  const updateHandlesPositions = (...args) => window.DGA_CADSelection?.updateHandlesPositions(...args);
  const handleMarqueeEnd = (...args) => window.DGA_CADSelection?.handleMarqueeEnd(...args);
  const spawnSemanticComponent = (...args) => window.DGA_CADSelection?.spawnSemanticComponent(...args);
  const cloneSelectedElements = (...args) => window.DGA_CADSelection?.cloneSelectedElements(...args);
  const executeAlignment = (...args) => window.DGA_CADSelection?.executeAlignment(...args);
  const getElementWorldBounds = (...args) => window.DGA_CADSelection?.getElementWorldBounds(...args);
  const bindNumericWheel = (...args) => window.DGA_CADModals?.bindNumericWheel(...args);
  const injectElementInspectorDOM = (...args) => window.DGA_CADModals?.injectElementInspectorDOM(...args);
  const openElementInspectorModal = (...args) => window.DGA_CADModals?.openElementInspectorModal(...args);
  const closeElementInspectorModal = (...args) => window.DGA_CADModals?.closeElementInspectorModal(...args);
  const injectShortcutsModalDOM = (...args) => window.DGA_CADModals?.injectShortcutsModalDOM(...args);
  const closeShortcutsModal = (...args) => window.DGA_CADModals?.closeShortcutsModal(...args);
  const toggleShortcutsModal = (...args) => window.DGA_CADModals?.toggleShortcutsModal(...args);
  const initSessionHistory = (...args) => window.DGA_CADPersistence?.initSessionHistory(...args);
  const pushHistoryStep = (...args) => window.DGA_CADPersistence?.pushHistoryStep(...args);
  const undoCADStep = (...args) => window.DGA_CADPersistence?.undoCADStep(...args);
  const redoCADStep = (...args) => window.DGA_CADPersistence?.redoCADStep(...args);
  const saveCoordinatesToSupabase = (...args) => window.DGA_CADPersistence?.saveCoordinatesToSupabase(...args);
  const exportCoordinatesPayload = (...args) => window.DGA_CADPersistence?.exportCoordinatesPayload(...args);
  const saveToolbarState = (...args) => window.DGA_CADPersistence?.saveToolbarState(...args);
  const restoreToolbarPosition = (...args) => window.DGA_CADPersistence?.restoreToolbarPosition(...args);
  const resetToolbarPosition = (...args) => window.DGA_CADPersistence?.resetToolbarPosition(...args);
  //=========This code for "CAD module delegates"=========

  //=========This code for "Developer Role Verification and Hand Drawer Initialization"=========
  function initLayoutCAD() {
    //=========This code for "Initialize shared CAD modules"=========
    window.DGA_CADSelection?.init(cadState, { pushHistoryStep: (label) => window.DGA_CADPersistence?.pushHistoryStep(label), updatePropertiesHUD, updateLockToolbarState, openElementInspectorModal: (el) => window.DGA_CADModals?.openElementInspectorModal(el), openTableSurfaceModal: () => window.DGA_CADModals?.openTableSurfaceModal?.() });
    window.DGA_CADModals?.init(cadState, { pushHistoryStep: (label) => window.DGA_CADPersistence?.pushHistoryStep(label), updateHandlesPositions: () => window.DGA_CADSelection?.updateHandlesPositions(), updatePropertiesHUD, updateLockToolbarState });
    window.DGA_CADPersistence?.init(cadState, { clearSelection: () => window.DGA_CADSelection?.clearSelection(), updateSelectionVisuals: () => window.DGA_CADSelection?.updateSelectionVisuals(), updatePropertiesHUD, updateLockToolbarState });
    //=========This code for "Initialize shared CAD modules"=========
    verifyDeveloperGate();
    injectFloatingToolbarDOM();
    if (!dgaCadListenersBound) {
      bindGlobalKeyboardShortcuts();
      bindLauncherButton();
      dgaCadListenersBound = true;
    }
  }

  function verifyDeveloperGate() {
    const launcherBtn = document.getElementById("dga_btn_dev_cad_launcher");
    //=========This code for "Developer gate for hand drawer studio launcher"=========
    const studioBtn = document.getElementById("dga_btn_hand_dev_studio");

    let isDev = false;
    if (window.DGA_Supabase && typeof window.DGA_Supabase.getCurrentProfile === "function") {
      const profile = window.DGA_Supabase.getCurrentProfile();
      if (profile && (profile.is_developer || profile.account_role === "admin")) {
        isDev = true;
      }
    }

    if (launcherBtn) launcherBtn.classList.toggle("dga_hidden", !isDev);
    if (studioBtn) studioBtn.classList.toggle("dga_hidden", !isDev);
    if (!isDev && cadState.active) toggleCADMode(false);
    //=========This code for "Developer gate for hand drawer studio launcher"=========
  }

  function bindLauncherButton() {
    const launcherBtn = document.getElementById("dga_btn_dev_cad_launcher");
    if (!launcherBtn) return;

    launcherBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      toggleCADMode();
    });
  }

  //=========This code for "Synchronize CAD table bounds inputs"=========
  function syncTableBoundsInputs(){const bounds=window.DGA_TableViewport?.getTableBounds?.() || {width:2400,height:1600},w=document.getElementById("dga_cad_table_input_w"),h=document.getElementById("dga_cad_table_input_h");if(w)w.value=bounds.width;if(h)h.value=bounds.height;}
  //=========This code for "Synchronize CAD table bounds inputs"=========

  //=========This code for "Live CAD Layout Snapshot"=========
  //=========This code for "Broadcast screen-pinned HUD positions in live CAD layout"=========
  function captureLiveCadLayout() {
    const world = document.getElementById("dga_table_canvas_world");
    if (!world) return null;
    const hudLayer=document.getElementById("dga_hud_screen_layer");
    return [...world.querySelectorAll(DGA_CAD_SELECTABLE_SELECTOR),...(hudLayer?.querySelectorAll(DGA_CAD_SELECTABLE_SELECTOR) || [])].filter(el=>!el.classList.contains("dga_cad_fx_zone")).map((el) => ({
      id: el.id, parentId: el.parentElement?.id, spawned: el.classList.contains("dga_cad_spawned"),
      isHud:Boolean(hudLayer?.contains(el) || el.dataset.dgaHud === "1"),
      classes: Array.from(el.classList).filter((name) => ["dga_slot_zone", "dga_deck_pile", "dga_token_pool", "dga_playmat_container", "dga_cad_spawned"].includes(name)),
      label: Array.from(el.childNodes).filter((node) => node.nodeType === 3).map((node) => node.textContent).join("").slice(0, 160),
      left: el.style.left || el.offsetLeft + "px", top: el.style.top || el.offsetTop + "px",
      width: el.style.width || getComputedStyle(el).width || "auto",
      height: el.style.height || getComputedStyle(el).height || "auto"
    }));
  }
  //=========This code for "Broadcast screen-pinned HUD positions in live CAD layout"=========

  function toggleCADMode(forceState, options = {}) {
    const activate = (forceState !== undefined) ? forceState : !cadState.active;
    const wasActive = cadState.active;
    const profile = window.DGA_Supabase?.getCurrentProfile();
    if (activate && !(profile?.is_developer || profile?.account_role === "admin")) return;
    cadState.active = activate;
    //=========This code for "Toggle CAD active mode class on body"=========
    document.body.classList.toggle("dga_cad_active_mode", cadState.active);
    //=========This code for "Toggle CAD active mode class on body"=========
    //=========This code for "Sync Hide-in-Live-Game Element Visibility on CAD Enter/Exit"=========
    document.querySelectorAll("[data-dga-hide-in-game='1']").forEach((el) => {
      if (cadState.active) {
        el.style.opacity = "0.45";
        el.style.pointerEvents = el.dataset.dgaHud === "1" ? "auto" : "";
      } else {
        el.style.opacity = "0";
        el.style.pointerEvents = "none";
      }
    });
    //=========This code for "Sync Hide-in-Live-Game Element Visibility on CAD Enter/Exit"=========
    //=========This code for "Keep CAD editing in canonical orientation"=========
    if (activate && !wasActive && window.DGA_TableCamera) {
      cadState.savedRotationBeforeCad = window.DGA_TableCamera.getCameraState().targetRotation;
      window.DGA_TableCamera.setCameraRotation(0, true);
    } else if (!activate && wasActive && window.DGA_TableCamera) {
      window.DGA_TableCamera.setCameraRotation(cadState.savedRotationBeforeCad, false);
    }
    //=========This code for "Keep CAD editing in canonical orientation"=========

    const launcherBtn = document.getElementById("dga_btn_dev_cad_launcher");
    const toolbar = document.getElementById("dga_cad_floating_toolbar");
    const handlesLayer = document.getElementById("dga_cad_handles_layer");

    if (launcherBtn) {
      launcherBtn.classList.toggle("dga_cad_launcher_active", cadState.active);
    }
    if (toolbar) {
      toolbar.classList.toggle("dga_hidden", !cadState.active);
    }
    if (handlesLayer) {
      handlesLayer.classList.toggle("dga_hidden", !cadState.active);
    }

    const devModal = document.getElementById("dga_dev_studio_modal");
    if (cadState.active && devModal && !devModal.classList.contains("dga_hidden")) {
      devModal.classList.add("dga_hidden");
    }

//=========This code for "CAD Mode Deactivation Cleanup with Shortcuts Modal Dismiss"=========
    if (!cadState.active) {
      cadState.dragState = null;
      cadState.resizeState = null;
      handleMarqueeEnd();
      //=========This code for "CAD Table vs Screen HUD edit layer state"=========
      setEditLayer("table");
      //=========This code for "CAD Table vs Screen HUD edit layer state"=========
      clearSelection();
      setTool("select");
      closeShortcutsModal();
      closeElementInspectorModal();
      //=========This code for "Table Surface Inspector integration"=========
      window.DGA_CADModals?.closeTableSurfaceModal?.();
      //=========This code for "Table Surface Inspector integration"=========
      cadState.spacePanActive = false;
      cadState.previousToolBeforeSpace = null;
      if (handlesLayer) handlesLayer.style.pointerEvents = "auto";
      updateGridVisualOverlay();
      const room = window.DGA_Rooms?.getCurrentActiveRoom?.();
      if (wasActive && room && !options.suppressBroadcast) {
        const layout = captureLiveCadLayout();
        if (layout) window.DGA_Supabase?.broadcastRoomEvent("dga_board_update", {
          //=========This code for "Broadcast current CAD table bounds"=========
          roomId: room.room_id, senderId: profile?.id, isEphemeralCadSync: true, layout,
          tableBounds: window.DGA_TableViewport?.getTableBounds?.() || {width:2400,height:1600}
          //=========This code for "Broadcast current CAD table bounds"=========
        });
      }
    } else {
      //=========This code for "Toolbar State Restoration on CAD Activation"=========
      restoreToolbarPosition();
      //=========This code for "Green group selection outlines and badges"=========
      updateSelectionVisuals();
      //=========This code for "Green group selection outlines and badges"=========
      //=========This code for "Session History Initialization on CAD Activation"=========
      initSessionHistory();
      //=========This code for "Refresh table bounds on CAD activation"=========
      syncTableBoundsInputs();
      //=========This code for "Refresh table bounds on CAD activation"=========
      //=========This code for "Sync Exterior Seat Badges checkbox on CAD activation"=========
      const chkPerimOnOpen = document.getElementById("dga_cad_chk_perimeter_badges");
      if (chkPerimOnOpen) {
        chkPerimOnOpen.checked = Boolean(window.DGA_TableSeatAnchors?.getPerimeterSeatBadgesVisible?.());
      }
      //=========This code for "Sync Exterior Seat Badges checkbox on CAD activation"=========
      updatePropertiesHUD();
      updateGridVisualOverlay();
      window.DGA_RuntimeRenderer?.previewAllCadElements?.();
    }

    if (window.DGA_Utilities && !options.silent) {
      window.DGA_Utilities.pushActionLog({
        en: cadState.active ? "Layout CAD: Activated on table stage." : "Layout CAD: Closed.",
        ar: cadState.active ? "محرر الطاولة: تم التفعيل على مسرح الطاولة." : "محرر الطاولة: تم الإغلاق."
      });
    }
  }

  //=========This code for "Floating CAD Toolbar and Properties HUD DOM Injection"=========
//=========This code for "CAD Floating Toolbar DOM with Drag Grip and Responsive Controls"=========
  function injectFloatingToolbarDOM() {
    if (document.getElementById("dga_cad_floating_toolbar")) return;

    const stageWrapper = document.getElementById("dga_table_stage_wrapper");
    const canvasWorld = document.getElementById("dga_table_canvas_world");
    if (!stageWrapper || !canvasWorld) return;

    const toolbar = document.createElement("div");
    toolbar.id = "dga_cad_floating_toolbar";
    toolbar.className = "dga_hidden";
    toolbar.innerHTML =
      '<div class="dga_cad_drag_grip" id="dga_cad_toolbar_drag_grip" title="Drag to Reposition or Snap to Edges">⋮⋮</div>' +
//=========This code for "CAD Shortcuts Button in Toolbar Group"=========
      '<div class="dga_cad_toolbar_group">' +
        '<button class="dga_cad_btn" id="dga_cad_btn_shortcuts" title="Keyboard Shortcuts & Gestures (?)">⌨️</button>' +
        '<button class="dga_cad_btn dga_cad_btn_active" id="dga_cad_btn_tool_select" title="Select & Transform (V)">V</button>' +
        '<button class="dga_cad_btn" id="dga_cad_btn_tool_hand" title="Hand / Pan Camera (H)">H</button>' +
      '</div>' +
      //=========This code for "CAD Table vs Screen HUD mode switcher and Action Button spawn item"=========
      '<div class="dga_cad_toolbar_divider"></div>' +
      '<div class="dga_cad_toolbar_group">' +
        '<button class="dga_cad_btn dga_cad_btn_active" id="dga_cad_btn_mode_table" title="Edit Table Elements">🎲 Table</button>' +
        '<button class="dga_cad_btn" id="dga_cad_btn_mode_hud" title="Edit Screen-Pinned HUD Elements">🖥️ Screen HUD</button>' +
      '</div>' +
      //=========This code for "CAD Table vs Screen HUD mode switcher and Action Button spawn item"=========
      '<div class="dga_cad_toolbar_divider"></div>' +
      '<div class="dga_cad_toolbar_group">' +
        '<button class="dga_cad_btn" id="dga_cad_btn_spawn_toggle" title="Spawn Component (+)">+ Add ▾</button>' +
        '<div class="dga_cad_dropdown_menu dga_hidden" id="dga_cad_menu_spawn">' +
          //=========This code for "Spawn saved Forger components from CAD Add menu"=========
          '<div id="dga_cad_spawn_forged_list"></div><div style="border-top:1px solid #334155;margin:4px 0"></div>' +
          //=========This code for "Spawn saved Forger components from CAD Add menu"=========
          '<button class="dga_cad_dropdown_item" data-spawn-type="slot">🃏 Card Slot Zone</button>' +
          '<button class="dga_cad_dropdown_item" data-spawn-type="draw_deck">📚 Draw Deck Pile</button>' +
          '<button class="dga_cad_dropdown_item" data-spawn-type="discard_pile">🗑️ Discard Pile</button>' +
          '<button class="dga_cad_dropdown_item" data-spawn-type="token_pool">🪙 Token Supply Pool</button>' +
          '<button class="dga_cad_dropdown_item" data-spawn-type="playmat">🛡️ Playmat Container</button>' +
          '<button class="dga_cad_dropdown_item" data-spawn-type="map_node">🗺️ Modular Map Node</button>' +
          //=========This code for "CAD Table vs Screen HUD mode switcher and Action Button spawn item"=========
          '<button class="dga_cad_dropdown_item" data-spawn-type="action_button">🔘 Action Button</button>' +
          //=========This code for "CAD Table vs Screen HUD mode switcher and Action Button spawn item"=========
        '</div>' +
      '</div>' +
      '<div class="dga_cad_toolbar_divider"></div>' +
      '<div class="dga_cad_toolbar_group">' +
        '<button class="dga_cad_btn" id="dga_cad_btn_align_toggle" title="Vector Alignment">Align ▾</button>' +
        '<div class="dga_cad_dropdown_menu dga_hidden" id="dga_cad_menu_align">' +
          //=========This code for "Shared visual alignment button grid in CAD menu"=========
          '<div id="dga_cad_align_grid_host"></div>' +
          //=========This code for "Shared visual alignment button grid in CAD menu"=========
          //=========This code for "Align Menu Spacing Mode Selector and Gap Input"=========
          '<div class="dga_cad_dist_mode_row" style="padding: 6px 10px; display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 11px; color: #94a3b8; border-top: 1px solid rgba(255,255,255,0.08); margin-top: 4px;">' +
            '<span>Spacing:</span>' +
            '<select id="dga_cad_select_dist_mode" class="dga_cad_prop_input" style="padding: 2px 4px; font-size: 11px; background: #0f172a; color: #f8fafc; border: 1px solid #334155; border-radius: 4px; cursor: pointer;">' +
              '<option value="auto">Auto</option>' +
              '<option value="gap">Fixed Gap</option>' +
            '</select>' +
            '<span id="dga_cad_dist_gap_wrap" style="display: none; align-items: center; gap: 2px;">' +
              '<input type="text" class="dga_cad_prop_input" id="dga_cad_prop_gap" value="20" style="width: 32px; padding: 2px; text-align: center; font-size: 11px;" title="Gap (px)" />px' +
            '</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="dga_cad_toolbar_divider"></div>' +
      //=========This code for "CAD Toolbar Grid Controls with Settings Dropdown"=========
      '<div class="dga_cad_toolbar_group">' +
        '<button class="dga_cad_btn" id="dga_cad_btn_grid_toggle" title="Toggle Grid Snapping (G)">Grid: Off</button>' +
        '<button class="dga_cad_btn" id="dga_cad_btn_grid_settings" title="Grid Settings & Snapping">⚙️</button>' +
        '<div class="dga_cad_dropdown_menu dga_hidden" id="dga_cad_menu_grid" style="width: 210px; padding: 10px; font-size: 11px; color: #94a3b8; display: flex; flex-direction: column; gap: 8px;">' +
          '<div style="font-weight: bold; color: #38bdf8; border-bottom: 1px solid #1e293b; padding-bottom: 4px;">📐 Table Grid & Snapping</div>' +
          '<label style="display: flex; align-items: center; justify-content: space-between; cursor: pointer; color: #f8fafc;">' +
            '<span>Show Visual Grid:</span>' +
            '<input type="checkbox" id="dga_cad_grid_chk_visible" />' +
          '</label>' +
          '<label style="display: flex; align-items: center; justify-content: space-between; cursor: pointer; color: #f8fafc;">' +
            '<span>Magnetic Snap:</span>' +
            '<input type="checkbox" id="dga_cad_grid_chk_snap" />' +
          '</label>' +
          '<div style="display: flex; align-items: center; justify-content: space-between;">' +
            '<span>Grid Size:</span>' +
            '<span style="display: flex; align-items: center; gap: 2px;">' +
              '<input type="text" class="dga_cad_prop_input" id="dga_cad_grid_input_size" value="20" style="width: 36px; padding: 2px; text-align: center;" />px' +
            '</span>' +
          '</div>' +
          '<div style="display: flex; align-items: center; justify-content: space-between;">' +
            '<span>Grid Opacity:</span>' +
            '<span style="display: flex; align-items: center; gap: 2px;">' +
              '<input type="text" class="dga_cad_prop_input" id="dga_cad_grid_input_opacity" value="25" style="width: 36px; padding: 2px; text-align: center;" />%' +
            '</span>' +
          '</div>' +
          '<div style="display: flex; align-items: center; justify-content: space-between;">' +
            '<span>Grid Style:</span>' +
            '<select id="dga_cad_grid_select_style" class="dga_cad_prop_input" style="padding: 2px 4px; background: #0f172a; color: #f8fafc; border: 1px solid #334155; border-radius: 4px;">' +
              '<option value="lines">Lines</option>' +
              '<option value="dots">Dots</option>' +
            '</select>' +
          '</div>' +
          '<div style="display: flex; align-items: center; justify-content: space-between;">' +
            '<span>Snap Anchor:</span>' +
            '<select id="dga_cad_grid_select_anchor" class="dga_cad_prop_input" style="padding: 2px 4px; background: #0f172a; color: #f8fafc; border: 1px solid #334155; border-radius: 4px;">' +
              '<option value="corner">Top-Left Corner</option>' +
              '<option value="center">Center Point</option>' +
            '</select>' +
          '</div>' +
          //=========This code for "Table dimension controls"=========
          '<label style="display:flex;align-items:center;justify-content:space-between;"><span>Table Width:</span><span><input type="number" class="dga_cad_prop_input" id="dga_cad_table_input_w" value="2400" min="800" max="8000" style="width:64px;padding:2px;text-align:center;" /> px</span></label>' +
          '<label style="display:flex;align-items:center;justify-content:space-between;"><span>Table Height:</span><span><input type="number" class="dga_cad_prop_input" id="dga_cad_table_input_h" value="1600" min="600" max="8000" style="width:64px;padding:2px;text-align:center;" /> px</span></label>' +
          //=========This code for "Table dimension controls"=========
          //=========This code for "Exterior perimeter seat badges visibility toggle in CAD settings"=========
          '<label style="display:flex;align-items:center;justify-content:space-between;cursor:pointer;color:#f8fafc;"><span>Exterior Seat Badges:</span><input type="checkbox" id="dga_cad_chk_perimeter_badges" /></label>' +
          //=========This code for "Exterior perimeter seat badges visibility toggle in CAD settings"=========
        '</div>' +
      '</div>' +
      '<div class="dga_cad_toolbar_divider"></div>' +
      '<div class="dga_cad_toolbar_group" id="dga_cad_properties_hud">' +
        '<span class="dga_cad_prop_label">X:<input type="text" class="dga_cad_prop_input" id="dga_cad_prop_x" value="0" /></span>' +
        '<span class="dga_cad_prop_label">Y:<input type="text" class="dga_cad_prop_input" id="dga_cad_prop_y" value="0" /></span>' +
        '<span class="dga_cad_prop_label">W:<input type="text" class="dga_cad_prop_input" id="dga_cad_prop_w" value="0" /></span>' +
        '<span class="dga_cad_prop_label">H:<input type="text" class="dga_cad_prop_input" id="dga_cad_prop_h" value="0" /></span>' +
        //=========This code for "CAD Properties HUD Proportions Button"=========
        '<button class="dga_cad_btn" id="dga_cad_btn_prop_aspect" title="Constrain Proportions">🔗</button>' +
      '</div>' +
      '<div class="dga_cad_toolbar_divider"></div>' +
      '<div class="dga_cad_toolbar_group">' +
        '<button class="dga_cad_btn" id="dga_cad_btn_undo" title="Undo (Ctrl+Z)" disabled>↶</button>' +
        '<button class="dga_cad_btn" id="dga_cad_btn_redo" title="Redo (Ctrl+Y)" disabled>↷</button>' +
        //=========This code for "CAD toolbar Group and Ungroup buttons"=========
        '<button class="dga_cad_btn" id="dga_cad_btn_group" title="Group Selection (Ctrl+G)" aria-label="Group Selection"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2" width="7" height="7" rx="1"/><rect x="7" y="7" width="7" height="7" rx="1"/></svg></button>' +
        '<button class="dga_cad_btn" id="dga_cad_btn_ungroup" title="Ungroup Selection (Ctrl+Shift+G)" aria-label="Ungroup Selection"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1"/><rect x="9" y="9" width="5.5" height="5.5" rx="1"/><path d="M9.5 3.5l3 3M3.5 9.5l3 3" stroke-dasharray="1.5 1.5"/></svg></button>' +
        //=========This code for "CAD toolbar Group and Ungroup buttons"=========
        '<button class="dga_cad_btn" id="dga_cad_btn_lock" title="Lock Selection (Ctrl+2)">🔒</button>' +
        '<button class="dga_cad_btn" id="dga_cad_btn_delete" title="Delete Selection (Del)">🗑️</button>' +
      '</div>' +
      '<div class="dga_cad_toolbar_divider"></div>' +
      '<div class="dga_cad_toolbar_group">' +
        //=========This code for "CAD Import Layout JSON Button"=========
        '<button class="dga_cad_btn" id="dga_cad_btn_import_json" title="Import Table Layout JSON">📥 Import</button>' +
        //=========This code for "CAD Import Layout JSON Button"=========
        '<button class="dga_cad_btn dga_cad_btn_save" id="dga_cad_btn_save_catalog" title="Save Coordinates to Database (Ctrl+S)">💾 Save</button>' +
        '<button class="dga_cad_btn dga_cad_btn_exit" id="dga_cad_btn_exit" title="Exit CAD Mode (Esc)">✖</button>' +
      '</div>';

    stageWrapper.appendChild(toolbar);

    const handlesLayer = document.createElement("div");
    handlesLayer.id = "dga_cad_handles_layer";
    canvasWorld.appendChild(handlesLayer);

    const marqueeBox = document.createElement("div");
    marqueeBox.id = "dga_cad_marquee_box";
    canvasWorld.appendChild(marqueeBox);

    //=========This code for "CAD Table Canvas Visual Grid Overlay Injection"=========
    if (!document.getElementById("dga_cad_grid_overlay")) {
      const gridOverlay = document.createElement("div");
      gridOverlay.id = "dga_cad_grid_overlay";
      gridOverlay.style.cssText = "position:absolute; left:0; top:0; width:2400px; height:1600px; pointer-events:none; z-index:4; display:none;";
      canvasWorld.appendChild(gridOverlay);
    }

//=========This code for "CAD Element Inspector and Shortcuts Floating Modals Injection"=========
    injectElementInspectorDOM();
    //=========This code for "Table Surface Inspector integration"=========
    window.DGA_CADModals?.injectTableSurfaceModalDOM?.();
    //=========This code for "Table Surface Inspector integration"=========
    injectShortcutsModalDOM();

    bindToolbarEvents();
    bindCanvasWorldCADInteractions();
  }

//=========This code for "CAD Toolbar Button Bindings with Shortcuts Modal Launcher"=========
  function bindToolbarEvents() {
    const btnShortcuts = document.getElementById("dga_cad_btn_shortcuts");
    const btnSelect = document.getElementById("dga_cad_btn_tool_select");
    const btnHand = document.getElementById("dga_cad_btn_tool_hand");
    const btnSpawnToggle = document.getElementById("dga_cad_btn_spawn_toggle");

    if (btnShortcuts) {
      btnShortcuts.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleShortcutsModal();
      });
    }
    const menuSpawn = document.getElementById("dga_cad_menu_spawn");
    const btnAlignToggle = document.getElementById("dga_cad_btn_align_toggle");
    const menuAlign = document.getElementById("dga_cad_menu_align");
    const btnGridToggle = document.getElementById("dga_cad_btn_grid_toggle");
    const btnUndo = document.getElementById("dga_cad_btn_undo");
    const btnRedo = document.getElementById("dga_cad_btn_redo");
    const btnLock = document.getElementById("dga_cad_btn_lock");
    const btnDelete = document.getElementById("dga_cad_btn_delete");
    const btnSave = document.getElementById("dga_cad_btn_save_catalog");
    const btnExit = document.getElementById("dga_cad_btn_exit");
    const btnAspect = document.getElementById("dga_cad_btn_prop_aspect");

    //=========This code for "CAD toolbar Group and Ungroup buttons"=========
    document.getElementById("dga_cad_btn_group")?.addEventListener("click", () => window.DGA_CADSelection?.groupSelection?.());
    document.getElementById("dga_cad_btn_ungroup")?.addEventListener("click", () => window.DGA_CADSelection?.ungroupSelection?.());
    //=========This code for "CAD toolbar Group and Ungroup buttons"=========
    if (btnSelect) btnSelect.addEventListener("click", () => setTool("select"));
    if (btnHand) btnHand.addEventListener("click", () => setTool("hand"));
    //=========This code for "CAD Table vs Screen HUD mode switcher and Action Button spawn item"=========
    document.getElementById("dga_cad_btn_mode_table")?.addEventListener("click",()=>setEditLayer("table"));
    document.getElementById("dga_cad_btn_mode_hud")?.addEventListener("click",()=>setEditLayer("hud"));
    //=========This code for "CAD Table vs Screen HUD mode switcher and Action Button spawn item"=========

    if (btnSpawnToggle && menuSpawn) {
      btnSpawnToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        menuSpawn.classList.toggle("dga_hidden");
        //=========This code for "Spawn saved Forger components from CAD Add menu"=========
        if (!menuSpawn.classList.contains("dga_hidden")) window.DGA_CADSelection?.populateForgedSpawnMenu?.();
        //=========This code for "Spawn saved Forger components from CAD Add menu"=========
        if (menuAlign) menuAlign.classList.add("dga_hidden");
      });
      menuSpawn.querySelectorAll(".dga_cad_dropdown_item").forEach((item) => {
        item.addEventListener("click", () => {
          const type = item.getAttribute("data-spawn-type");
          spawnSemanticComponent(type);
          menuSpawn.classList.add("dga_hidden");
        });
      });
    }

    if (btnAlignToggle && menuAlign) {
      btnAlignToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        menuAlign.classList.toggle("dga_hidden");
        if (menuSpawn) menuSpawn.classList.add("dga_hidden");
      });
      //=========This code for "Shared visual alignment button grid in CAD menu"=========
      const alignGridHost = document.getElementById("dga_cad_align_grid_host");
      if (alignGridHost) window.DGA_SharedAlignmentGrid?.render(alignGridHost, (alignType) => { executeAlignment(alignType); menuAlign.classList.add("dga_hidden"); }, { mode: "cad" });
      menuAlign.addEventListener("click", (e) => e.stopPropagation());
      //=========This code for "Shared visual alignment button grid in CAD menu"=========
      //=========This code for "Align Menu Distribute Mode Selector Bindings"=========
      const selectDistMode = document.getElementById("dga_cad_select_dist_mode");
      const distGapWrap = document.getElementById("dga_cad_dist_gap_wrap");
      const distModeRow = menuAlign.querySelector(".dga_cad_dist_mode_row");

      if (distModeRow) {
        distModeRow.addEventListener("click", (e) => e.stopPropagation());
      }

      if (selectDistMode && distGapWrap) {
        selectDistMode.addEventListener("change", (e) => {
          e.stopPropagation();
          cadState.distributeMode = selectDistMode.value;
          distGapWrap.style.display = cadState.distributeMode === "gap" ? "inline-flex" : "none";
        });
      }
    }

    //=========This code for "CAD Grid Controls and Settings Menu Event Listeners"=========
    const btnGridSettings = document.getElementById("dga_cad_btn_grid_settings");
    const menuGrid = document.getElementById("dga_cad_menu_grid");
    const chkGridVisible = document.getElementById("dga_cad_grid_chk_visible");
    const chkGridSnap = document.getElementById("dga_cad_grid_chk_snap");
    const inputGridSize = document.getElementById("dga_cad_grid_input_size");
    const inputGridOpacity = document.getElementById("dga_cad_grid_input_opacity");
    const selectGridStyle = document.getElementById("dga_cad_grid_select_style");
    const selectGridAnchor = document.getElementById("dga_cad_grid_select_anchor");

    function syncGridUI() {
      if (btnGridToggle) {
        const isActive = cadState.gridVisible || cadState.gridSnapActive;
        btnGridToggle.textContent = isActive ? "Grid: " + cadState.gridSize + "px" : "Grid: Off";
        btnGridToggle.classList.toggle("dga_cad_btn_active", isActive);
      }
      if (chkGridVisible) chkGridVisible.checked = cadState.gridVisible;
      if (chkGridSnap) chkGridSnap.checked = cadState.gridSnapActive;
      if (inputGridSize) inputGridSize.value = cadState.gridSize;
      if (inputGridOpacity) inputGridOpacity.value = Math.round(cadState.gridOpacity * 100);
      if (selectGridStyle) selectGridStyle.value = cadState.gridStyle;
      if (selectGridAnchor) selectGridAnchor.value = cadState.gridSnapAnchor;
      //=========This code for "Refresh table dimensions with grid settings"=========
      syncTableBoundsInputs();
      //=========This code for "Refresh table dimensions with grid settings"=========
      //=========This code for "Sync Exterior Seat Badges checkbox with runtime visibility state"=========
      const chkPerimeterBadges = document.getElementById("dga_cad_chk_perimeter_badges");
      if (chkPerimeterBadges) {
        chkPerimeterBadges.checked = Boolean(window.DGA_TableSeatAnchors?.getPerimeterSeatBadgesVisible?.());
      }
      //=========This code for "Sync Exterior Seat Badges checkbox with runtime visibility state"=========
      updateGridVisualOverlay();
    }

    //=========This code for "Bind Exterior Seat Badges checkbox toggle"=========
    const chkPerimeterBadges = document.getElementById("dga_cad_chk_perimeter_badges");
    if (chkPerimeterBadges) {
      chkPerimeterBadges.addEventListener("change", () => {
        window.DGA_TableSeatAnchors?.setPerimeterSeatBadgesVisible?.(chkPerimeterBadges.checked);
        pushHistoryStep(chkPerimeterBadges.checked ? "Show Exterior Seat Badges" : "Hide Exterior Seat Badges");
      });
    }
    //=========This code for "Bind Exterior Seat Badges checkbox toggle"=========

    //=========This code for "Apply and record table dimension edits"=========
    const tableWidth=document.getElementById("dga_cad_table_input_w"),tableHeight=document.getElementById("dga_cad_table_input_h");
    const applyTableInput=()=>{const viewport=window.DGA_TableViewport;if(!viewport?.applyTableBounds)return;const before=viewport.getTableBounds(),after=viewport.applyTableBounds(tableWidth.value,tableHeight.value);updateGridVisualOverlay();if(before.width!==after.width || before.height!==after.height)pushHistoryStep("Resize Table");};
    if(tableWidth && tableHeight){bindNumericWheel(tableWidth,applyTableInput,800);bindNumericWheel(tableHeight,applyTableInput,600);tableWidth.addEventListener("change",applyTableInput);tableHeight.addEventListener("change",applyTableInput);}
    //=========This code for "Apply and record table dimension edits"=========

    if (btnGridToggle) {
      btnGridToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        const turnOn = !cadState.gridVisible && !cadState.gridSnapActive;
        cadState.gridVisible = turnOn;
        cadState.gridSnapActive = turnOn;
        syncGridUI();
      });
    }

    if (btnGridSettings && menuGrid) {
      btnGridSettings.addEventListener("click", (e) => {
        e.stopPropagation();
        menuGrid.classList.toggle("dga_hidden");
        if (menuSpawn) menuSpawn.classList.add("dga_hidden");
        if (menuAlign) menuAlign.classList.add("dga_hidden");
      });
      menuGrid.addEventListener("click", (e) => e.stopPropagation());
    }

    if (chkGridVisible) {
      chkGridVisible.addEventListener("change", () => {
        cadState.gridVisible = chkGridVisible.checked;
        syncGridUI();
      });
    }

    if (chkGridSnap) {
      chkGridSnap.addEventListener("change", () => {
        cadState.gridSnapActive = chkGridSnap.checked;
        syncGridUI();
      });
    }

    if (inputGridSize) {
      //=========This code for "Update CAD grid while scrubbing"=========
      inputGridSize.dataset.min="5";inputGridSize.addEventListener("input",event=>{if(event.dgaScrub){cadState.gridSize=Math.max(5,Number(inputGridSize.value)||20);syncGridUI();}});
      //=========This code for "Update CAD grid while scrubbing"=========
      bindNumericWheel(inputGridSize, () => {
        cadState.gridSize = Math.max(5, parseFloat(inputGridSize.value) || 20);
        inputGridSize.value = cadState.gridSize;
        syncGridUI();
      }, 5);
      inputGridSize.addEventListener("change", () => {
        cadState.gridSize = Math.max(5, parseFloat(inputGridSize.value) || 20);
        inputGridSize.value = cadState.gridSize;
        syncGridUI();
      });
    }

    if (inputGridOpacity) {
      //=========This code for "Update CAD grid opacity while scrubbing"=========
      inputGridOpacity.dataset.min="5";inputGridOpacity.dataset.max="100";inputGridOpacity.addEventListener("input",event=>{if(event.dgaScrub){cadState.gridOpacity=Math.max(5,Math.min(100,Number(inputGridOpacity.value)||25))/100;syncGridUI();}});
      //=========This code for "Update CAD grid opacity while scrubbing"=========
      bindNumericWheel(inputGridOpacity, () => {
        const pct = Math.min(100, Math.max(5, parseFloat(inputGridOpacity.value) || 25));
        cadState.gridOpacity = pct / 100;
        inputGridOpacity.value = pct;
        syncGridUI();
      }, 5);
      inputGridOpacity.addEventListener("change", () => {
        const pct = Math.min(100, Math.max(5, parseFloat(inputGridOpacity.value) || 25));
        cadState.gridOpacity = pct / 100;
        inputGridOpacity.value = pct;
        syncGridUI();
      });
    }

    if (selectGridStyle) {
      selectGridStyle.addEventListener("change", () => {
        cadState.gridStyle = selectGridStyle.value;
        syncGridUI();
      });
    }

    if (selectGridAnchor) {
      selectGridAnchor.addEventListener("change", () => {
        cadState.gridSnapAnchor = selectGridAnchor.value;
      });
    }

//=========This code for "Toolbar Event Bindings and Hardware Pointer Drag with Side-Dock Snapping"=========
    if (btnAspect) {
      btnAspect.addEventListener("click", () => {
        cadState.aspectLocked = !cadState.aspectLocked;
        btnAspect.classList.toggle("dga_cad_btn_active", cadState.aspectLocked);
      });
    }

    if (btnUndo) btnUndo.addEventListener("click", undoCADStep);
    if (btnRedo) btnRedo.addEventListener("click", redoCADStep);
    if (btnLock) btnLock.addEventListener("click", toggleLockSelection);
    if (btnDelete) btnDelete.addEventListener("click", deleteSelection);
    //=========This code for "Bind CAD Import Layout JSON Button"=========
    const btnImportJson = document.getElementById("dga_cad_btn_import_json");
    if (btnImportJson) btnImportJson.addEventListener("click", () => window.DGA_CADPersistence?.openImportLayoutModal?.());
    //=========This code for "Bind CAD Import Layout JSON Button"=========
    if (btnSave) btnSave.addEventListener("click", saveCoordinatesToSupabase);
    if (btnExit) btnExit.addEventListener("click", () => toggleCADMode(false));

    document.addEventListener("click", (e) => {
      //=========This code for "CAD Dropdown Menus Auto-Dismiss Listener"=========
      if (!e.target.closest("#dga_cad_menu_spawn") && !e.target.closest("#dga_cad_btn_spawn_toggle")) {
        if (menuSpawn) menuSpawn.classList.add("dga_hidden");
      }
      if (!e.target.closest("#dga_cad_menu_align") && !e.target.closest("#dga_cad_btn_align_toggle")) {
        if (menuAlign) menuAlign.classList.add("dga_hidden");
      }
      const mGrid = document.getElementById("dga_cad_menu_grid");
      if (!e.target.closest("#dga_cad_menu_grid") && !e.target.closest("#dga_cad_btn_grid_settings")) {
        if (mGrid) mGrid.classList.add("dga_hidden");
      }
    });

    initToolbarDragController();
    bindPropertyInputs();
  }

  //=========This code for "CAD Toolbar Persistence and Viewport Clamping Engine"=========



  //=========This code for "CAD Toolbar Drag Controller with Threshold and Parent-Normalized Coordinates"=========
  function initToolbarDragController() {
    const toolbar = document.getElementById("dga_cad_floating_toolbar");
    const grip = document.getElementById("dga_cad_toolbar_drag_grip");
    if (!toolbar || !grip) return;

    let isPointerDown = false;
    let hasMoved = false;
    let startX = 0, startY = 0;
    let initialL = 0, initialT = 0;

    toolbar.addEventListener("pointerdown", function (e) {
      //=========This code for "CAD Toolbar Focus Auto-Blur on Pointerdown"=========
      if (e.target.tagName !== "INPUT" && document.activeElement && document.activeElement.tagName === "INPUT") {
        document.activeElement.blur();
      }
      if (e.target.closest("button, input, select, .dga_cad_dropdown_menu")) return;
      isPointerDown = true;
      hasMoved = false;
      startX = e.clientX;
      startY = e.clientY;

      const rect = toolbar.getBoundingClientRect();
      const parentRect = toolbar.offsetParent ? toolbar.offsetParent.getBoundingClientRect() : { left: 0, top: 0 };
      initialL = rect.left - parentRect.left;
      initialT = rect.top - parentRect.top;
    });

    window.addEventListener("pointermove", function (e) {
      if (!isPointerDown) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (!hasMoved) {
        if (Math.hypot(dx, dy) < 4) return;
        hasMoved = true;
        toolbar.style.transform = "none";
        try { toolbar.setPointerCapture(e.pointerId); } catch (_) {}
      }

      let targetL = initialL + dx;
      let targetT = Math.max(10, initialT + dy);

      const winW = window.innerWidth;
      if (e.clientX < 80) {
        toolbar.classList.add("dga_cad_vertical");
        toolbar.classList.remove("dga_cad_dock_right");
        toolbar.style.left = "14px";
        toolbar.style.top = Math.min(Math.max(64, targetT), window.innerHeight - 340) + "px";
        toolbar.style.right = "auto";
      } else if (winW - e.clientX < 80) {
        toolbar.classList.add("dga_cad_vertical", "dga_cad_dock_right");
        toolbar.style.left = "auto";
        toolbar.style.right = "14px";
        toolbar.style.top = Math.min(Math.max(64, targetT), window.innerHeight - 340) + "px";
      } else {
        toolbar.classList.remove("dga_cad_vertical", "dga_cad_dock_right");
        toolbar.style.left = Math.max(10, Math.min(targetL, winW - 360)) + "px";
        toolbar.style.top = targetT + "px";
        toolbar.style.right = "auto";
      }
    });

    function endToolbarDrag(e) {
      if (isPointerDown) {
        if (hasMoved) {
          try { toolbar.releasePointerCapture(e.pointerId); } catch (_) {}
          saveToolbarState();
        }
        isPointerDown = false;
        hasMoved = false;
      }
    }

    window.addEventListener("pointerup", endToolbarDrag);
    window.addEventListener("pointercancel", endToolbarDrag);

    grip.addEventListener("dblclick", function (e) {
      e.stopPropagation();
      resetToolbarPosition();
    });

    window.addEventListener("resize", function () {
      if (cadState.active) {
        restoreToolbarPosition();
      }
    });
  }

  //=========This code for "CAD Shared Numeric Wheel Listener Helper"=========


  //=========This code for "CAD Property Inputs Controller with Middle Mouse Wheel Listener"=========
  function bindPropertyInputs() {
    const xInput = document.getElementById("dga_cad_prop_x");
    const yInput = document.getElementById("dga_cad_prop_y");
    const wInput = document.getElementById("dga_cad_prop_w");
    const hInput = document.getElementById("dga_cad_prop_h");
    const gapInput = document.getElementById("dga_cad_prop_gap");

  //=========This code for "Properties HUD Proportional Parent-Child Scaling"=========
  function applyPropChanges() {
    if (cadState.selectedElements.length === 0) return;
    //=========This code for "Properties HUD Apply with History Step"=========
    const primary = cadState.keyObject || cadState.selectedElements[0];
    const oldW = parseFloat(primary.style.width) || primary.offsetWidth || 20;
    const oldH = parseFloat(primary.style.height) || primary.offsetHeight || 20;
    const newX = parseFloat(xInput.value) || 0;
    const newY = parseFloat(yInput.value) || 0;
    const newW = Math.max(20, parseFloat(wInput.value) || 20);
    const newH = Math.max(20, parseFloat(hInput.value) || 20);

    const deltaX = newX - (parseFloat(primary.style.left) || primary.offsetLeft || 0);
    const deltaY = newY - (parseFloat(primary.style.top) || primary.offsetTop || 0);

    cadState.selectedElements.forEach((el) => {
      const curL = parseFloat(el.style.left) || el.offsetLeft || 0;
      const curT = parseFloat(el.style.top) || el.offsetTop || 0;
      el.style.left = (curL + deltaX) + "px";
      el.style.top = (curT + deltaY) + "px";
    });

    if (oldW > 0 && oldH > 0 && (newW !== oldW || newH !== oldH)) {
      const ratioX = newW / oldW;
      const ratioY = newH / oldH;
      const directChildren = Array.from(primary.children).filter((el) =>
        //=========This code for "Keep forged sockets percentage positioned"=========
        !el.classList.contains("dga_forged_socket") && (el.classList.contains("dga_slot_zone") || el.classList.contains("dga_cad_spawned"))
        //=========This code for "Keep forged sockets percentage positioned"=========
      );
      directChildren.forEach((child) => {
        const cL = parseFloat(child.style.left) || child.offsetLeft || 0;
        const cT = parseFloat(child.style.top) || child.offsetTop || 0;
        const cW = parseFloat(child.style.width) || child.offsetWidth || 0;
        const cH = parseFloat(child.style.height) || child.offsetHeight || 0;
        child.style.left = Math.round(cL * ratioX) + "px";
        child.style.top = Math.round(cT * ratioY) + "px";
        child.style.width = Math.max(10, Math.round(cW * ratioX)) + "px";
        child.style.height = Math.max(10, Math.round(cH * ratioY)) + "px";
      });
    }

    primary.style.width = newW + "px";
    primary.style.height = newH + "px";

    updateHandlesPositions();
    //=========This code for "Commit Property Edit History Step"=========
    pushHistoryStep("Property Edit");
  }

    //=========This code for "Numeric Field Wheel Listeners and Enter Key Commit Bindings"=========
    [xInput, yInput].forEach((inp) => {
      if (!inp) return;
      //=========This code for "Apply CAD numeric scrub changes"=========
      inp.addEventListener("input",event=>{if(event.dgaScrub)applyPropChanges();});
      //=========This code for "Apply CAD numeric scrub changes"=========
      bindNumericWheel(inp, applyPropChanges);
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          applyPropChanges();
          inp.blur();
        }
      });
    });

    [wInput, hInput].forEach((inp) => {
      if (!inp) return;
      //=========This code for "Apply CAD size scrub changes"=========
      inp.dataset.min="10";
      inp.addEventListener("input",event=>{if(event.dgaScrub)applyPropChanges();});
      //=========This code for "Apply CAD size scrub changes"=========
      bindNumericWheel(inp, applyPropChanges, 10);
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          applyPropChanges();
          inp.blur();
        }
      });
    });

    if (gapInput) {
      bindNumericWheel(gapInput, null);
      gapInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          gapInput.blur();
        }
      });
    }
  }

  function setTool(toolName) {
    cadState.currentTool = toolName;
    const btnSelect = document.getElementById("dga_cad_btn_tool_select");
    const btnHand = document.getElementById("dga_cad_btn_tool_hand");
    if (btnSelect) btnSelect.classList.toggle("dga_cad_btn_active", toolName === "select");
    if (btnHand) btnHand.classList.toggle("dga_cad_btn_active", toolName === "hand");

    const viewport = document.getElementById("dga_table_viewport");
    if (viewport) {
      viewport.style.cursor = toolName === "hand" ? "grab" : "default";
    }
  }
  //=========This code for "CAD Table vs Screen HUD edit layer state"=========
  function setEditLayer(mode){cadState.editLayer=mode==="hud"?"hud":"table";clearSelection();document.getElementById("dga_cad_btn_mode_table")?.classList.toggle("dga_cad_btn_active",cadState.editLayer==="table");document.getElementById("dga_cad_btn_mode_hud")?.classList.toggle("dga_cad_btn_active",cadState.editLayer==="hud");const hud=document.getElementById("dga_hud_screen_layer"),parent=cadState.editLayer==="hud"?hud:document.getElementById("dga_table_canvas_world");if(hud)hud.style.pointerEvents=cadState.active && cadState.editLayer==="hud"?"auto":"none";if(parent)["dga_cad_handles_layer","dga_cad_marquee_box"].forEach(id=>{const el=document.getElementById(id);if(el)parent.appendChild(el);});}
  //=========This code for "CAD Table vs Screen HUD edit layer state"=========

//=========This code for "World Coordinate Normalization and Nested Parent Resolution"=========
  //=========This code for "CAD Viewport Center World Coordinates Calculator"=========
  function getViewportCenterWorldCoords() {
    const viewport = document.getElementById("dga_table_viewport");
    const world = document.getElementById("dga_table_canvas_world");
    if (!viewport || !world) return { x: 1000, y: 600 };
    const vpRect = viewport.getBoundingClientRect();
    const wRect = world.getBoundingClientRect();
    const scale = getTableCanvasScale();
    const centerX = (vpRect.left + vpRect.width / 2 - wRect.left) / scale;
    const centerY = (vpRect.top + vpRect.height / 2 - wRect.top) / scale;
    return { x: Math.round(centerX), y: Math.round(centerY) };
  }

  //=========This code for "Rotation independent camera scale"=========
  function getTableCanvasScale() {
    if (window.DGA_TableCamera) return window.DGA_TableCamera.getTableCanvasScale();
    const world = document.getElementById("dga_table_canvas_world");
    if (!world) return 1.0;
    const transform = window.getComputedStyle(world).transform;
    if (!transform || transform === "none") return 1.0;
    const match = transform.match(/^matrix\(([^,]+),\s*([^,]+),/);
    if (match) {
      const s = Math.hypot(parseFloat(match[1]) || 0, parseFloat(match[2]) || 0);
      if (!isNaN(s) && s > 0) return s;
    }
    return 1.0;
  }

  //=========This code for "Rotation independent camera scale"=========

  //=========This code for "Interactive Table Element Selection and Key Object Engine"=========


  //=========This code for "Live Visual Grid Overlay Rendering Engine"=========
  function updateGridVisualOverlay() {
    const overlay = document.getElementById("dga_cad_grid_overlay");
    if (!overlay) return;
    //=========This code for "Size CAD grid to table bounds"=========
    const bounds=window.DGA_TableViewport?.getTableBounds?.() || {width:2400,height:1600};overlay.style.width=bounds.width+"px";overlay.style.height=bounds.height+"px";
    //=========This code for "Size CAD grid to table bounds"=========
    if (!cadState.gridVisible || !cadState.active) {
      overlay.style.display = "none";
      return;
    }
    overlay.style.display = "block";
    //=========This code for "Zoom-invariant crisp SVG CAD grid at all zoom levels"=========
    const scale=window.DGA_TableCamera?.getTableCanvasScale?.() || 1,size=Math.max(1,Number(cadState.gridSize)||20),opacity=Math.max(0,Math.min(1,Number(cadState.gridOpacity)||0));
    const signature=[size,opacity,cadState.gridStyle,cadState.gridStyle==="dots"?scale.toFixed(3):"lines"].join(":");
    if(overlay.dataset.dgaGridSignature!==signature){
      const color="rgba(56,189,248,"+opacity+")",shape=cadState.gridStyle==="dots"?'<circle cx="1" cy="1" r="'+Math.max(1.2,1.4/scale)+'" fill="'+color+'" />':'<path d="M '+size+' 0 L 0 0 0 '+size+'" fill="none" stroke="'+color+'" stroke-width="1" vector-effect="non-scaling-stroke" />';
      overlay.style.backgroundImage="none";overlay.innerHTML='<svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="dga_cad_grid_pat" width="'+size+'" height="'+size+'" patternUnits="userSpaceOnUse">'+shape+'</pattern></defs><rect width="100%" height="100%" fill="url(#dga_cad_grid_pat)"/></svg>';overlay.dataset.dgaGridSignature=signature;
    }
    //=========This code for "Zoom-invariant crisp SVG CAD grid at all zoom levels"=========
  }

  //=========This code for "Ancestor Filtering on Drag Initialization"=========


  //=========This code for "Drag End History Step Registration"=========

  //=========This code for "Marquee Drag Multi-Selection Engine"=========



  //=========This code for "8-Point Bounding Box Transform Handles Engine"=========


//=========This code for "Transform Handles Positioning Using True Canvas World Coordinates"=========

  //=========This code for "Multi-Selection Group Transform Initialization"=========

  //=========This code for "Multi-Selection Group Bounding Box Resize Engine"=========

  //=========This code for "Resize End History Step Registration"=========

  function updatePropertiesHUD() {
    const xInput = document.getElementById("dga_cad_prop_x");
    const yInput = document.getElementById("dga_cad_prop_y");
    const wInput = document.getElementById("dga_cad_prop_w");
    const hInput = document.getElementById("dga_cad_prop_h");

    if (cadState.selectedElements.length === 0) {
      if (xInput) xInput.value = "-";
      if (yInput) yInput.value = "-";
      if (wInput) wInput.value = "-";
      if (hInput) hInput.value = "-";
      return;
    }

    const primary = cadState.keyObject || cadState.selectedElements[0];
    if (xInput) xInput.value = Math.round(parseFloat(primary.style.left) || primary.offsetLeft || 0);
    if (yInput) yInput.value = Math.round(parseFloat(primary.style.top) || primary.offsetTop || 0);
    if (wInput) wInput.value = Math.round(parseFloat(primary.style.width) || primary.offsetWidth || 0);
    if (hInput) hInput.value = Math.round(parseFloat(primary.style.height) || primary.offsetHeight || 0);
  }

  //=========This code for "Semantic Component Spawner and Instant Duplication"=========

  //=========This code for "Recursive Unique ID Generator for Cloned Parents and Children"=========

  //=========This code for "Precision Vector Alignment and Equal Spacing Algorithms"=========
  //=========This code for "CAD Vector Alignment Execution with Auto and Gap Mode Routing"=========

  //=========This code for "CAD Spacing Distribution Validation and Action Logging"=========

  //=========This code for "Illustrator-Style Specified Gap Distribution Engine"=========

  //=========This code for "CAD Global Keyboard Shortcuts with Capture Phase Interception"=========
  function bindGlobalKeyboardShortcuts() {
    window.addEventListener("keydown", function (e) {
      if (!cadState.active) return;
      //=========This code for "Table Surface Inspector keyboard isolation"=========
      if (document.querySelector(".dga_forger_modal:not(.dga_hidden)")) return;
      const surfaceDialog = document.getElementById("dga_cad_table_surface_modal");
      if (surfaceDialog && !surfaceDialog.classList.contains("dga_hidden")) { if(e.key === "Escape") { e.preventDefault(); e.stopPropagation(); window.DGA_CADModals?.closeTableSurfaceModal?.(); } return; }
      //=========This code for "Table Surface Inspector keyboard isolation"=========

      //=========This code for "Capture-Phase Exclusive Undo, Redo, and Chrome-Safe Lock Routing"=========
      if (e.ctrlKey) {
        //=========This code for "CAD Ctrl+G and Ctrl+Shift+G grouping shortcuts"=========
        if (!e.altKey && e.code === "KeyG" && !e.target.closest("input,textarea,select,[contenteditable=true]")) { e.preventDefault(); e.stopPropagation(); if(e.shiftKey) window.DGA_CADSelection?.ungroupSelection?.(); else window.DGA_CADSelection?.groupSelection?.(); return; }
        //=========This code for "CAD Ctrl+G and Ctrl+Shift+G grouping shortcuts"=========
        const isZ = !e.altKey && (e.code === "KeyZ" || e.key === "z" || e.key === "Z");
        const isY = !e.altKey && (e.code === "KeyY" || e.key === "y" || e.key === "Y");
        const isTwo = e.code === "Digit2" || e.code === "Numpad2" || e.key === "2";

        if (isZ) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          if (e.shiftKey) redoCADStep();
          else undoCADStep();
          return;
        }

        if (isY) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          redoCADStep();
          return;
        }

        if (isTwo) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          if (e.altKey) unlockAllElements();
          else toggleLockSelection();
          return;
        }
      }

      //=========This code for "Hardware-Agnostic Alt Key Alignment Shortcuts with Auto-Blur"=========
      if (e.altKey) {
        const code = e.code || "";
        const k = e.key ? e.key.toLowerCase() : "";
        let alignAction = null;

        if (e.shiftKey) {
          if (code === "KeyH" || k === "h" || k === "ا") alignAction = "dist_h";
          else if (code === "KeyV" || k === "v" || k === "ر") alignAction = "dist_v";
          else if (code === "KeyK" || k === "k" || k === "ن") {
            e.preventDefault();
            e.stopPropagation();
            unlockAllElements();
            return;
          }
        } else {
          if (code === "KeyK" || k === "k" || k === "ن") {
            e.preventDefault();
            e.stopPropagation();
            toggleLockSelection();
            return;
          }
          if (code === "KeyL" || k === "l" || k === "م") alignAction = "left";
          else if (code === "KeyC" || k === "c" || k === "ؤ") alignAction = "hcenter";
          else if (code === "KeyR" || k === "r" || k === "ق") alignAction = "right";
          else if (code === "KeyT" || k === "t" || k === "ف") alignAction = "top";
          else if (code === "KeyM" || k === "m" || k === "ة") alignAction = "vcenter";
          else if (code === "KeyB" || k === "b" || k === "لا") alignAction = "bottom";
        }

        if (alignAction) {
          e.preventDefault();
          e.stopPropagation();
          if (document.activeElement && typeof document.activeElement.blur === "function") {
            document.activeElement.blur();
          }
          executeAlignment(alignAction);
          return;
        }
      }

      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.isContentEditable) return;

      //=========This code for "Spacebar Pan Activation and Handle Freeze"=========
      //=========This code for "Spacebar Pan and Multi-Element Frozen Position Caching"=========
      if (e.code === "Space" || e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        if (e.repeat) return;
        if (cadState.resizeState) {
          cadState.resizeState.isSpaceRepositioning = true;
          cadState.resizeState.spaceAnchorX = cadState.lastPointerX || cadState.resizeState.startX;
          cadState.resizeState.spaceAnchorY = cadState.lastPointerY || cadState.resizeState.startY;
          cadState.resizeState.frozenElements = cadState.resizeState.initialElements.map((item) => ({
            element: item.element,
            frozenLeft: parseFloat(item.element.style.left) || item.initialLeft,
            frozenTop: parseFloat(item.element.style.top) || item.initialTop
          }));
        } else if (!cadState.spacePanActive && !cadState.dragState && !cadState.marqueeState) {
          cadState.spacePanActive = true;
          cadState.previousToolBeforeSpace = cadState.currentTool;
          setTool("hand");
          const handlesLayer = document.getElementById("dga_cad_handles_layer");
          if (handlesLayer) handlesLayer.style.pointerEvents = "none";
        }
        return;
      }

      const step = e.shiftKey ? 10 : 1;

      //=========This code for "Hardware-Agnostic Single-Key Tool Shortcuts"=========
      //=========This code for "Hardware-Agnostic Single-Key Tool and Grid Shortcuts"=========
//=========This code for "CAD Keyboard Shortcuts with Question Mark Help and Escape Hierarchy"=========
      if (e.code === "KeyV" || e.key === "v" || e.key === "V") { setTool("select"); }
      if (e.code === "KeyH" || e.key === "h" || e.key === "H") { setTool("hand"); }
      if (e.code === "KeyG" || e.key === "g" || e.key === "G") {
        const btnGrid = document.getElementById("dga_cad_btn_grid_toggle");
        if (btnGrid) btnGrid.click();
      }
      if (e.key === "?" || (e.shiftKey && e.code === "Slash")) {
        e.preventDefault();
        toggleShortcutsModal();
        return;
      }

      if (e.key === "Escape") {
        //=========This code for "Close CAD Import Layout JSON Modal on Escape"=========
        const importModal = document.getElementById("dga_cad_import_json_modal");
        if (importModal && !importModal.classList.contains("dga_hidden")) {
          importModal.classList.add("dga_hidden");
          return;
        }
        //=========This code for "Close CAD Import Layout JSON Modal on Escape"=========
        //=========This code for "Table Surface Inspector integration"=========
        const surfaceModal = document.getElementById("dga_cad_table_surface_modal");
        if (surfaceModal && !surfaceModal.classList.contains("dga_hidden")) { window.DGA_CADModals?.closeTableSurfaceModal?.(); return; }
        //=========This code for "Table Surface Inspector integration"=========
        const scModal = document.getElementById("dga_cad_shortcuts_modal");
        if (scModal && !scModal.classList.contains("dga_hidden")) {
          closeShortcutsModal();
          return;
        }
        const inspModal = document.getElementById("dga_cad_element_inspector_modal");
        if (inspModal && !inspModal.classList.contains("dga_hidden")) {
          closeElementInspectorModal();
          return;
        }
        toggleCADMode(false);
      }
      if (e.key === "Delete" || e.key === "Backspace") { deleteSelection(); }

//=========This code for "Browser-Safe Single-Execution Save Shortcut"=========
      if (e.ctrlKey && (e.key === "s" || e.key === "S")) {
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;
        saveCoordinatesToSupabase();
      }

      if ((e.ctrlKey && (e.code === "KeyD" || e.key === "d" || e.key === "D")) ||
          (e.altKey && (e.code === "KeyD" || e.key === "d" || e.key === "D"))) {
        e.preventDefault();
        e.stopPropagation();
        cloneSelectedElements();
      }

      if (e.code === "Equal" || e.key === "+" || (e.altKey && e.code === "KeyA")) {
        const spawnBtn = document.getElementById("dga_cad_btn_spawn_toggle");
        if (spawnBtn) {
          e.preventDefault();
          spawnBtn.click();
        }
      }

      //=========This code for "Debounced Nudge Keydown with History Step"=========
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        if (cadState.selectedElements.length === 0) return;
        e.preventDefault();
        cadState.selectedElements.forEach((el) => {
          const l = parseFloat(el.style.left) || el.offsetLeft || 0;
          const t = parseFloat(el.style.top) || el.offsetTop || 0;
          if (e.key === "ArrowLeft") el.style.left = (l - step) + "px";
          if (e.key === "ArrowRight") el.style.left = (l + step) + "px";
          if (e.key === "ArrowUp") el.style.top = (t - step) + "px";
          if (e.key === "ArrowDown") el.style.top = (t + step) + "px";
          //=========This code for "Sync table FX zones after keyboard nudge"=========
          if(el.classList.contains("dga_cad_fx_zone"))window.DGA_TableViewport?.syncSurfaceFxZoneFromNode?.(el);
          //=========This code for "Sync table FX zones after keyboard nudge"=========
        });
        updateHandlesPositions();
        updatePropertiesHUD();
        //=========This code for "Debounced Arrow Nudge History Commit"=========
        clearTimeout(dgaNudgeDebounceTimer);
        dgaNudgeDebounceTimer = setTimeout(() => {
          pushHistoryStep("Nudge");
        }, 300);
      }
    }, true);

    //=========This code for "Spacebar Release and Tool Restoration Listener"=========
    window.addEventListener("keyup", function (e) {
      if (!cadState.active) return;
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.isContentEditable) return;

      if (e.code === "Space" || e.key === " " || e.key === "Spacebar") {
        //=========This code for "Spacebar Release Child State Synchronization"=========
        if (cadState.resizeState && cadState.resizeState.isSpaceRepositioning) {
          let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
          cadState.resizeState.initialElements.forEach((item) => {
            const bounds = getElementWorldBounds(item.element);
            item.initialLeft = parseFloat(item.element.style.left) || item.element.offsetLeft || 0;
            item.initialTop = parseFloat(item.element.style.top) || item.element.offsetTop || 0;
            item.initialWidth = parseFloat(item.element.style.width) || item.element.offsetWidth || 50;
            item.initialHeight = parseFloat(item.element.style.height) || item.element.offsetHeight || 50;
            item.worldLeft = bounds.left;
            item.worldTop = bounds.top;
            item.worldWidth = bounds.width;
            item.worldHeight = bounds.height;
            minX = Math.min(minX, bounds.left);
            minY = Math.min(minY, bounds.top);
            maxX = Math.max(maxX, bounds.left + bounds.width);
            maxY = Math.max(maxY, bounds.top + bounds.height);
            item.initialChildren = item.initialChildren.map((child) => ({
              element: child.element,
              left: parseFloat(child.element.style.left) || child.element.offsetLeft || 0,
              top: parseFloat(child.element.style.top) || child.element.offsetTop || 0,
              width: parseFloat(child.element.style.width) || child.element.offsetWidth || 0,
              height: parseFloat(child.element.style.height) || child.element.offsetHeight || 0
            }));
          });
          cadState.resizeState.boxLeft = minX;
          cadState.resizeState.boxTop = minY;
          cadState.resizeState.boxWidth = Math.max(20, maxX - minX);
          cadState.resizeState.boxHeight = Math.max(20, maxY - minY);
          cadState.resizeState.aspectRatio = cadState.resizeState.boxWidth / cadState.resizeState.boxHeight;
          cadState.resizeState.startX = cadState.lastPointerX;
          cadState.resizeState.startY = cadState.lastPointerY;
          cadState.resizeState.isSpaceRepositioning = false;
        }

        if (cadState.spacePanActive) {
          cadState.spacePanActive = false;
          const handlesLayer = document.getElementById("dga_cad_handles_layer");
          if (handlesLayer) handlesLayer.style.pointerEvents = "auto";
          setTool(cadState.previousToolBeforeSpace || "select");
          cadState.previousToolBeforeSpace = null;
        }
      }
    }, true);

    window.addEventListener("blur", function () {
      if (cadState.spacePanActive) {
        cadState.spacePanActive = false;
        const handlesLayer = document.getElementById("dga_cad_handles_layer");
        if (handlesLayer) handlesLayer.style.pointerEvents = "auto";
        setTool(cadState.previousToolBeforeSpace || "select");
        cadState.previousToolBeforeSpace = null;
      }
      if (cadState.resizeState && cadState.resizeState.isSpaceRepositioning) {
        cadState.resizeState.isSpaceRepositioning = false;
      }
    });
  }

  //=========This code for "Delete Selection with History Step"=========
  function deleteSelection() {
    if (cadState.selectedElements.length === 0) return;
    const count = cadState.selectedElements.length;
    cadState.selectedElements.forEach((el) => el.remove());
    clearSelection();
    pushHistoryStep("Delete " + count + " item" + (count > 1 ? "s" : ""));
    updateLockToolbarState();
  }

  //=========This code for "Context-Aware Lock Selection with Toolbar State Sync"=========
  function toggleLockSelection() {
    if (cadState.selectedElements.length > 0) {
      const allLocked = cadState.selectedElements.every((el) => el.classList.contains("dga_cad_locked"));
      cadState.selectedElements.forEach((el) => {
        if (allLocked) el.classList.remove("dga_cad_locked");
        else el.classList.add("dga_cad_locked");
      });
      const action = allLocked ? "Unlock Selection" : "Lock Selection";
      clearSelection();
      updateLockToolbarState();
      pushHistoryStep(action);
      if (window.DGA_Utilities) {
        window.DGA_Utilities.pushActionLog({
          en: "Layout CAD: " + action + ".",
          ar: "محرر الطاولة: " + (allLocked ? "إلغاء قفل التحديد" : "قفل التحديد") + "."
        });
      }
    } else {
      unlockAllElements();
    }
  }

  function unlockAllElements() {
    const locked = document.querySelectorAll(".dga_cad_locked");
    if (locked.length === 0) return;
    locked.forEach((el) => {
      el.classList.remove("dga_cad_locked");
    });
    updateLockToolbarState();
    pushHistoryStep("Unlock All");
    if (window.DGA_Utilities) {
      window.DGA_Utilities.pushActionLog({
        en: "Layout CAD: Unlocked all table elements.",
        ar: "محرر الطاولة: تم إلغاء قفل جميع العناصر."
      });
    }
  }

  function updateLockToolbarState() {
    const btnLock = document.getElementById("dga_cad_btn_lock");
    if (!btnLock) return;
    const lockedElements = document.querySelectorAll(".dga_cad_locked");
    const hasLocked = lockedElements.length > 0;

    if (cadState.selectedElements.length > 0) {
      const allSelectedLocked = cadState.selectedElements.every((el) => el.classList.contains("dga_cad_locked"));
      btnLock.textContent = allSelectedLocked ? "🔓" : "🔒";
      btnLock.title = allSelectedLocked ? "Unlock Selection (Ctrl+2 / Alt+K)" : "Lock Selection (Ctrl+2 / Alt+K)";
      btnLock.classList.toggle("dga_cad_btn_active", allSelectedLocked);
    } else {
      btnLock.textContent = hasLocked ? "🔓" : "🔒";
      btnLock.title = hasLocked ? "Unlock All Elements (" + lockedElements.length + " locked) (Ctrl+Alt+2 / Alt+Shift+K)" : "Lock Selection (Ctrl+2 / Alt+K)";
      btnLock.classList.toggle("dga_cad_btn_active", hasLocked);
    }
  }

  //=========This code for "Photoshop-Style Step-by-Step History Engine with Complete Element HTML Snapshots"=========





  //=========This code for "Universal Element Restoration and Resurrect Engine"=========



  //=========This code for "Direct Supabase Database Catalog Persistence with Async Lock"=========

  //=========This code for "CAD Table Layout Save Floating Toast HUD Controller"=========


  //=========This code for "Floating Element Inspector Modal Engine"=========





  //=========This code for "CAD Shortcuts Reference Modal DOM and Dynamic Filtering Engine"=========

//=========This code for "CAD Shortcuts Dynamic Filtering with Direct Hierarchy Inspection"=========




  return {
    //=========This code for "Zoom-invariant crisp SVG CAD grid at all zoom levels"=========
    refreshGridOverlay: updateGridVisualOverlay,
    //=========This code for "Zoom-invariant crisp SVG CAD grid at all zoom levels"=========
    initLayoutCAD: initLayoutCAD,
    toggleCADMode: toggleCADMode,
    isCADActive: () => cadState.active,
    captureLiveCadLayout,
    getActiveTool: () => cadState.currentTool,
    exportCoordinatesPayload: () => window.DGA_CADPersistence?.exportCoordinatesPayload() || {}
  };
})();
