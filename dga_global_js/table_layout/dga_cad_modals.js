//=========This code for "CAD modal module initialization"=========
window.DGA_CADModals = (function () {
  "use strict";
  let state = null, callbacks = null;
  let wheelDebounceTimer = null;
  let dgaInspectedElement = null;
  //=========This code for "Batch Multi-Select & Dirty Field Tracking in CAD Inspector"=========
  let dgaInspectedBatch = [];
  const dgaInspectorDirtyFields = new Set();
  let dgaInspectorRoleDirty = false;

  function readElementPlaceholderLabel(el) {
    if (!el) return "";
    if (el.dataset.dgaOrigLabelText !== undefined) return el.dataset.dgaOrigLabelText;
    const strongEl = el.querySelector(":scope > strong");
    if (strongEl) return strongEl.textContent || "";
    return Array.from(el.childNodes)
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent)
      .join("")
      .trim();
  }

  function applyElementPlaceholderLabel(el, text) {
    if (!el) return;
    const val = text == null ? "" : String(text);
    el.dataset.dgaOrigLabelText = val;
    const strongEl = el.querySelector(":scope > strong");
    if (strongEl) {
      strongEl.textContent = val;
      strongEl.style.display = val === "" ? "none" : "";
      return;
    }
    Array.from(el.childNodes).forEach((n) => {
      if (n.nodeType === 3) n.remove();
    });
    if (val !== "") {
      el.prepend(document.createTextNode(val));
    }
  }

  function applyElementHideInGameState(el, isHidden) {
    if (!el) return;
    if (isHidden) {
      el.dataset.dgaHideInGame = "1";
    } else {
      delete el.dataset.dgaHideInGame;
    }
    const isCad = Boolean(window.DGA_LayoutCAD?.isCADActive?.());
    if (el.dataset.dgaHideInGame === "1") {
      el.style.opacity = isCad ? "0.45" : "0";
      el.style.pointerEvents = isCad ? (el.dataset.dgaHud === "1" ? "auto" : "") : "none";
    } else {
      el.style.opacity = "";
      el.style.pointerEvents = el.dataset.dgaHud === "1" ? "auto" : "";
    }
  }
  //=========This code for "Batch Multi-Select & Dirty Field Tracking in CAD Inspector"=========
  //=========This code for "Draggable Element Properties Inspector Modal State"=========
  let inspectorMovedByUser = false;
  //=========This code for "Draggable Element Properties Inspector Modal State"=========
  //=========This code for "Cached Game Catalog Options for CAD Gameplay Role Dropdowns"=========
  let dgaLogicCatalogCache = { gameId: null, elements: [], templates: [], variables: [] };
  //=========This code for "Cached Game Catalog Options for CAD Gameplay Role Dropdowns"=========
  function init(sharedState, sharedCallbacks) { state = sharedState; callbacks = sharedCallbacks; }
  //=========This code for "CAD modal module initialization"=========

  //=========This code for "CAD bindNumericWheel"=========
  function bindNumericWheel(input, onUpdate, minLimit) {
    if (!input) return;
    input.addEventListener("wheel", function (e) {
      //=========This code for "Require focus for numeric wheel changes"=========
      if (document.activeElement !== input) return;
      //=========This code for "Require focus for numeric wheel changes"=========
      e.preventDefault();
      //=========This code for "Compact single-line Table Surface layout with horizontal numeric scrubbers"=========
      const baseStep = Number(input.dataset.step) || 1;
      const step = baseStep * (e.shiftKey ? 10 : 1);
      //=========This code for "Compact single-line Table Surface layout with horizontal numeric scrubbers"=========
      const delta = e.deltaY < 0 ? step : -step;
      let currentVal = parseFloat(input.value);
      if (isNaN(currentVal)) currentVal = 0;
      let newVal = currentVal + delta;
      if (minLimit !== undefined) {
        newVal = Math.max(minLimit, newVal);
      }
      //=========This code for "Compact single-line Table Surface layout with horizontal numeric scrubbers"=========
      if(input.dataset.max !== undefined && Number.isFinite(Number(input.dataset.max)))newVal=Math.min(Number(input.dataset.max),newVal);
      //=========This code for "Compact single-line Table Surface layout with horizontal numeric scrubbers"=========
      input.value = newVal;

        if (typeof onUpdate === "function") {
          clearTimeout(wheelDebounceTimer);
          wheelDebounceTimer = setTimeout(() => {
            //=========This code for "Wheel Scroll History Step Debounce"=========
            if(!input.closest("#dga_cad_table_surface_modal"))callbacks?.pushHistoryStep?.("Scroll Value");
          }, 400);

          onUpdate();
        }
    }, { passive: false });
  }
  //=========This code for "CAD bindNumericWheel"=========

  //=========This code for "CAD injectElementInspectorDOM"=========
  function injectElementInspectorDOM() {
    if (document.getElementById("dga_cad_element_inspector_modal")) return;
    const stageWrapper = document.getElementById("dga_table_stage_wrapper");
    if (!stageWrapper) return;

    const modal = document.createElement("div");
    modal.id = "dga_cad_element_inspector_modal";
    modal.className = "dga_hidden";
    modal.style.cssText = "position:absolute; z-index:9800; top:50%; left:50%; transform:translate(-50%, -50%); background:#0b0f19; border:1px solid #38bdf8; border-radius:8px; width:min(390px,94vw); max-height:calc(100% - 24px); overflow-y:auto; box-sizing:border-box; box-shadow:0 12px 36px rgba(0,0,0,0.85); padding:16px; font-family:'Segoe UI',sans-serif; color:#f8fafc; font-size:12px; touch-action:none;";
    modal.innerHTML =
      '<div id="dga_insp_drag_header" style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #1e293b; padding-bottom:8px; margin-bottom:12px; cursor:grab; user-select:none; touch-action:none;" title="Drag to move inspector • Double-click to center">' +
        '<div style="display:flex; align-items:center; gap:6px; pointer-events:none;">' +
          '<span class="dga_cad_drag_grip" style="padding:0 2px; font-size:12px;" title="Drag to move">⋮⋮</span>' +
          '<strong style="color:#38bdf8; font-size:13px;">🛠️ Element Properties Inspector</strong>' +
          //=========This code for "Batch Editing Header Pill in CAD Inspector"=========
          '<span id="dga_insp_batch_badge" style="display:none; background:#7c3aed; color:#fff; font-size:10.5px; font-weight:700; padding:2px 8px; border-radius:999px;"></span>' +
          //=========This code for "Batch Editing Header Pill in CAD Inspector"=========
        '</div>' +
        '<button id="dga_insp_btn_close" style="background:transparent; border:none; color:#94a3b8; font-size:14px; cursor:pointer; padding:2px 6px; line-height:1;" title="Close (Esc)">✖</button>' +
      '</div>' +
      '<div style="margin-bottom:10px;">' +
        '<label style="display:block; color:#94a3b8; margin-bottom:4px;">Element ID:</label>' +
        '<input type="text" id="dga_insp_input_id" style="width:100%; box-sizing:border-box; background:#161b22; color:#38bdf8; border:1px solid #334155; padding:6px 8px; border-radius:4px; font-family:monospace; font-size:12px;" />' +
      '</div>' +
      //=========This code for "Editable Placeholder / Zone Label Input in CAD Inspector"=========
      '<div style="margin-bottom:10px;">' +
        '<label style="display:block; color:#94a3b8; margin-bottom:4px;">Label / Placeholder Text:</label>' +
        '<input type="text" id="dga_insp_input_label" placeholder="(Blank = No Label)" style="width:100%; box-sizing:border-box; background:#161b22; color:#f8fafc; border:1px solid #334155; padding:5px 8px; border-radius:4px; font-size:12px;" />' +
      '</div>' +
      //=========This code for "Editable Placeholder / Zone Label Input in CAD Inspector"=========
      //=========This code for "Forged Element / Button Swapper UI in CAD Inspector"=========
      '<div id="dga_insp_forged_wrap" style="display:none; margin-bottom:10px; padding:8px 10px; background:#0f172a; border:1px solid #1e293b; border-radius:6px;">' +
        '<strong style="color:#a78bfa; display:block; margin-bottom:6px;">🧩 Forged Component / Button</strong>' +
        '<div style="display:grid; grid-template-columns:1fr 1.35fr; gap:6px;">' +
          '<div>' +
            '<label style="color:#94a3b8; font-size:11px; display:block; margin-bottom:2px;">Filter by Template:</label>' +
            '<select id="dga_insp_forged_tpl_filter" style="width:100%; height:28px; box-sizing:border-box; background:#161b22; color:#f8fafc; border:1px solid #334155; padding:2px 6px; border-radius:4px;"></select>' +
          '</div>' +
          '<div>' +
            '<label style="color:#94a3b8; font-size:11px; display:block; margin-bottom:2px;">Forged Element:</label>' +
            '<select id="dga_insp_forged_element_sel" style="width:100%; height:28px; box-sizing:border-box; background:#161b22; color:#f8fafc; border:1px solid #334155; padding:2px 6px; border-radius:4px;"></select>' +
          '</div>' +
        '</div>' +
      '</div>' +
      //=========This code for "Forged Element / Button Swapper UI in CAD Inspector"=========
      //=========This code for "Inspector Modal Lock Checkbox DOM Element"=========
      '<div style="margin-bottom:12px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">' +
        '<label style="color:#94a3b8; cursor:pointer; display:flex; align-items:center; gap:6px; font-size:11px;">' +
          '<input type="checkbox" id="dga_insp_input_locked" style="cursor:pointer;" />' +
          '<span style="color:#f8fafc;">Lock / Freeze element on table</span>' +
        '</label>' +
        //=========This code for "Hide in Live Game Checkbox in CAD Inspector"=========
        '<label style="color:#94a3b8; cursor:pointer; display:flex; align-items:center; gap:6px; font-size:11px;" title="Visible in Layout CAD, invisible (opacity: 0) during live gameplay">' +
          '<input type="checkbox" id="dga_insp_input_hide_in_game" style="cursor:pointer;" />' +
          '<span style="color:#f8fafc;">👁️‍🗨️ Hide in Live Game</span>' +
        '</label>' +
        //=========This code for "Hide in Live Game Checkbox in CAD Inspector"=========
      '</div>' +
      '<div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:14px;">' +
        '<div><label style="color:#94a3b8;">X (Left):</label><input type="text" id="dga_insp_input_x" style="width:100%; box-sizing:border-box; background:#161b22; color:#fff; border:1px solid #334155; padding:4px 6px; border-radius:4px;" /></div>' +
        '<div><label style="color:#94a3b8;">Y (Top):</label><input type="text" id="dga_insp_input_y" style="width:100%; box-sizing:border-box; background:#161b22; color:#fff; border:1px solid #334155; padding:4px 6px; border-radius:4px;" /></div>' +
        '<div><label style="color:#94a3b8;">W (Width):</label><input type="text" id="dga_insp_input_w" style="width:100%; box-sizing:border-box; background:#161b22; color:#fff; border:1px solid #334155; padding:4px 6px; border-radius:4px;" /></div>' +
        '<div><label style="color:#94a3b8;">H (Height):</label><input type="text" id="dga_insp_input_h" style="width:100%; box-sizing:border-box; background:#161b22; color:#fff; border:1px solid #334155; padding:4px 6px; border-radius:4px;" /></div>' +
      '</div>' +
      //=========This code for "CAD Element Inspector Z-Order and Rotation Controls"=========
      '<div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:14px;">' +
        '<div>' +
          '<label style="color:#94a3b8; display:block; margin-bottom:2px;">Z-Order (Layer):</label>' +
          '<div style="display:flex; gap:4px; align-items:center;">' +
            '<input type="number" id="dga_insp_input_zindex" placeholder="Auto" style="width:100%; min-width:0; box-sizing:border-box; background:#161b22; color:#fff; border:1px solid #334155; padding:4px 6px; border-radius:4px;" />' +
            '<button type="button" id="dga_insp_btn_z_back" title="Send to Back (z-index: 1)" style="padding:4px 6px; background:#1e293b; color:#cbd5e1; border:1px solid #334155; border-radius:4px; cursor:pointer; font-size:11px; white-space:nowrap;">Back</button>' +
            '<button type="button" id="dga_insp_btn_z_front" title="Bring to Front (z-index: 20)" style="padding:4px 6px; background:#1e293b; color:#cbd5e1; border:1px solid #334155; border-radius:4px; cursor:pointer; font-size:11px; white-space:nowrap;">Front</button>' +
          '</div>' +
        '</div>' +
        '<div>' +
          '<label style="color:#94a3b8; display:block; margin-bottom:2px;">Rotation (deg):</label>' +
          '<div style="display:flex; gap:4px; align-items:center;">' +
            '<input type="number" id="dga_insp_input_rotation" min="-360" max="360" step="15" data-step="15" data-max="360" placeholder="0" style="width:100%; min-width:0; box-sizing:border-box; background:#161b22; color:#fff; border:1px solid #334155; padding:4px 6px; border-radius:4px;" />' +
            '<button type="button" id="dga_insp_btn_rot_90" title="Rotate +90°" style="padding:4px 7px; background:#1e293b; color:#38bdf8; border:1px solid #334155; border-radius:4px; cursor:pointer; font-size:11px; white-space:nowrap;">↻ 90°</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      //=========This code for "CAD Element Inspector Z-Order and Rotation Controls"=========
      //=========This code for "CAD Element Inspector FX and Animation Studio launchers"=========
      '<div style="margin-bottom:12px"><strong>Effects &amp; Animation</strong><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px">' +
      '<button type="button" class="dga_cad_fx_btn" id="dga_insp_btn_fx_weather">🌦️ Weather FX...</button><button type="button" class="dga_cad_fx_btn" id="dga_insp_btn_fx_light">⚡ Lighting FX...</button>' +
      '<button type="button" class="dga_cad_fx_btn" id="dga_insp_btn_fx_anim">🎬 Animation...</button><button type="button" class="dga_cad_fx_btn dga_cad_fx_clear" id="dga_insp_btn_fx_clear">🧹 Clear FX</button></div></div>' +
      //=========This code for "CAD Element Inspector FX and Animation Studio launchers"=========
      //=========This code for "Alignment buttons inside CAD Element Properties Inspector"=========
      '<div style="margin-bottom:12px"><strong>Alignment &amp; Match Size</strong><div id="dga_insp_align_grid_host" style="margin-top:6px"></div></div>' +
      //=========This code for "Alignment buttons inside CAD Element Properties Inspector"=========
      //=========This code for "CAD Element Inspector Gameplay Role Section"=========
      '<div style="margin-bottom:12px; padding:8px 10px; background:#0f172a; border:1px solid #1e293b; border-radius:6px;">' +
        '<strong style="color:#38bdf8; display:block; margin-bottom:6px;">⚡ Gameplay Role (Logic Runtime)</strong>' +
        '<div>' +
          '<label style="color:#94a3b8; font-size:11px;">Element Gameplay Role:</label>' +
          '<select id="dga_insp_logic_role" style="width:100%; height:28px; box-sizing:border-box; background:#161b22; color:#f8fafc; border:1px solid #334155; padding:2px 6px; border-radius:4px;">' +
            '<option value="none">Visual Only (None)</option>' +
            '<option value="deck">Draw Deck Pile</option>' +
            '<option value="discard">Discard Pile</option>' +
            '<option value="slot">Card Play / Display Slot</option>' +
            '<option value="token_pool">Token Supply Pool</option>' +
            '<option value="playmat">Player Mat / Board</option>' +
            '<option value="draw_bag">Random Draw Bag</option>' +
            '<option value="pawn">Movable Pawn / Piece</option>' +
            '<option value="action_button">Interactive Action Button</option>' +
            '<option value="stat_display">Stat / Variable Readout</option>' +
          '</select>' +
        '</div>' +
        '<datalist id="dga_insp_logic_vars_list"></datalist>' +
        '<div id="dga_insp_logic_details_wrap" style="display:none; flex-direction:column; gap:7px; margin-top:8px; padding-top:8px; border-top:1px solid #1e293b;"></div>' +
      '</div>' +
      //=========This code for "CAD Element Inspector Gameplay Role Section"=========
      '<div style="display:flex; justify-content:flex-end; gap:8px;">' +
        '<button id="dga_insp_btn_cancel" style="padding:6px 12px; background:#1e293b; color:#cbd5e1; border:1px solid #475569; border-radius:4px; cursor:pointer;">Cancel</button>' +
        '<button id="dga_insp_btn_apply" style="padding:6px 14px; background:#0284c7; color:#fff; font-weight:bold; border:none; border-radius:4px; cursor:pointer;">Apply Changes</button>' +
      '</div>';

    stageWrapper.appendChild(modal);
    //=========This code for "Alignment buttons inside CAD Element Properties Inspector"=========
    modal.addEventListener("pointerdown",e=>e.stopPropagation());
    const alignHost=document.getElementById("dga_insp_align_grid_host");
    window.DGA_SharedAlignmentGrid?.render(alignHost,alignType=>{window.DGA_CADSelection?.executeAlignment?.(alignType);if(!dgaInspectedElement)return;[["x","left","offsetLeft"],["y","top","offsetTop"],["w","width","offsetWidth"],["h","height","offsetHeight"]].forEach(([field,prop,fallback])=>{const n=parseFloat(dgaInspectedElement.style[prop]);document.getElementById("dga_insp_input_"+field).value=Math.round(Number.isFinite(n)?n:dgaInspectedElement[fallback]||0);});},{mode:"cad"});
    //=========This code for "Alignment buttons inside CAD Element Properties Inspector"=========

    //=========This code for "Element Inspector Wheel Listeners and Action Bindings"=========
    const inspX = document.getElementById("dga_insp_input_x");
    const inspY = document.getElementById("dga_insp_input_y");
    const inspW = document.getElementById("dga_insp_input_w");
    const inspH = document.getElementById("dga_insp_input_h");
    const inspId = document.getElementById("dga_insp_input_id");
    //=========This code for "Bind Wheel & Quick Actions for Z-Order and Rotation in CAD Inspector"=========
    const inspZ = document.getElementById("dga_insp_input_zindex");
    const inspRot = document.getElementById("dga_insp_input_rotation");
    bindNumericWheel(inspZ, () => {
      if (!dgaInspectedElement) return;
      const rawZ = inspZ.value.trim();
      dgaInspectedElement.style.zIndex = rawZ !== "" && Number.isFinite(Number(rawZ)) ? String(Math.round(Number(rawZ))) : "";
    });
    bindNumericWheel(inspRot, () => {
      if (!dgaInspectedElement) return;
      const rot = Number(inspRot.value) || 0;
      if (rot !== 0) {
        dgaInspectedElement.dataset.dgaRotation = String(rot);
        dgaInspectedElement.style.transform = `rotate(${rot}deg)`;
      } else {
        delete dgaInspectedElement.dataset.dgaRotation;
        dgaInspectedElement.style.transform = "";
      }
      callbacks?.updateHandlesPositions?.();
    }, -360);
    document.getElementById("dga_insp_btn_z_back")?.addEventListener("click", () => {
      if (!dgaInspectedElement) return;
      inspZ.value = "1";
      dgaInspectedElement.style.zIndex = "1";
      callbacks?.pushHistoryStep?.("Send to Back");
    });
    document.getElementById("dga_insp_btn_z_front")?.addEventListener("click", () => {
      if (!dgaInspectedElement) return;
      inspZ.value = "20";
      dgaInspectedElement.style.zIndex = "20";
      callbacks?.pushHistoryStep?.("Bring to Front");
    });
    document.getElementById("dga_insp_btn_rot_90")?.addEventListener("click", () => {
      if (!dgaInspectedElement) return;
      const cur = Number(inspRot.value) || 0;
      const next = (cur + 90) % 360;
      inspRot.value = String(next);
      if (next !== 0) {
        dgaInspectedElement.dataset.dgaRotation = String(next);
        dgaInspectedElement.style.transform = `rotate(${next}deg)`;
      } else {
        delete dgaInspectedElement.dataset.dgaRotation;
        dgaInspectedElement.style.transform = "";
      }
      callbacks?.updateHandlesPositions?.();
      callbacks?.pushHistoryStep?.("Rotate 90°");
    });
    //=========This code for "Bind Wheel & Quick Actions for Z-Order and Rotation in CAD Inspector"=========

    bindNumericWheel(inspX, null);
    bindNumericWheel(inspY, null);
    bindNumericWheel(inspW, null, 20);
    bindNumericWheel(inspH, null, 20);

    [inspId, inspX, inspY, inspW, inspH, inspZ, inspRot, document.getElementById("dga_insp_input_label")].forEach((inp) => {
      if (!inp) return;
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          applyElementInspectorChanges();
        }
      });
    });

    //=========This code for "Track Dirty Inspector Fields for Batch Multi-Select Editing"=========
    [
      ["dga_insp_input_x", "x"],
      ["dga_insp_input_y", "y"],
      ["dga_insp_input_w", "w"],
      ["dga_insp_input_h", "h"],
      ["dga_insp_input_zindex", "zIndex"],
      ["dga_insp_input_rotation", "rotation"],
      ["dga_insp_input_label", "label"],
      ["dga_insp_input_locked", "locked"],
      ["dga_insp_input_hide_in_game", "hideInGame"],
      ["dga_insp_forged_element_sel", "forged"]
    ].forEach(([domId, fieldKey]) => {
      const el = document.getElementById(domId);
      if (!el) return;
      el.addEventListener("input", () => dgaInspectorDirtyFields.add(fieldKey));
      el.addEventListener("change", () => dgaInspectorDirtyFields.add(fieldKey));
    });
    document.getElementById("dga_insp_btn_z_back")?.addEventListener("click", () => dgaInspectorDirtyFields.add("zIndex"));
    document.getElementById("dga_insp_btn_z_front")?.addEventListener("click", () => dgaInspectorDirtyFields.add("zIndex"));
    document.getElementById("dga_insp_btn_rot_90")?.addEventListener("click", () => dgaInspectorDirtyFields.add("rotation"));
    const detailsWrapEl = document.getElementById("dga_insp_logic_details_wrap");
    if (detailsWrapEl) {
      detailsWrapEl.addEventListener("input", () => { dgaInspectorRoleDirty = true; });
      detailsWrapEl.addEventListener("change", () => { dgaInspectorRoleDirty = true; });
    }
    //=========This code for "Track Dirty Inspector Fields for Batch Multi-Select Editing"=========

    //=========This code for "Batch-Aware CAD Element Inspector FX and Animation Studio Launchers"=========
    function readFx(node){try{return JSON.parse(node.dataset.dgaCadFx || "{}");}catch(_){return {};}}
    function getBatchTargets(){const list=(dgaInspectedBatch.length>1?dgaInspectedBatch:[dgaInspectedElement]).filter(el=>el && el.isConnected);return list;}
    function launchFx(kind){
      const node=dgaInspectedElement;if(!node)return;const config=readFx(node),draft=structuredClone(config[kind] || (kind==="animation"?{animation:"float"}:{type:kind}));
      const targets=getBatchTargets();
      const suffix=targets.length>1?`${targets.length} Elements`:node.id;
      const target={layer:draft,titleSuffix:suffix+(kind==="animation"?"":" ("+(kind==="light"?"Lighting":"Weather")+")"),onUpdate:updated=>{getBatchTargets().forEach(t=>{const current=readFx(t);current[kind]=structuredClone(updated);window.DGA_TableViewport?.applyElementVisualFx?.(t,current);});callbacks?.pushHistoryStep?.(kind==="animation"?"Animation FX":kind==="light"?"Lighting FX":"Weather FX");}};
      const dialogs=window.DGA_ForgerSharedDialogs;
      const opened=kind==="animation"?dialogs?.openAnimationStudio?.(target):dialogs?.openFxStudio?.(target);
      if(!opened)console.warn("[DGA] Forger FX studio is unavailable");
    }
    document.getElementById("dga_insp_btn_fx_weather").addEventListener("click",()=>launchFx("weather"));
    document.getElementById("dga_insp_btn_fx_light").addEventListener("click",()=>launchFx("light"));
    document.getElementById("dga_insp_btn_fx_anim").addEventListener("click",()=>launchFx("animation"));
    document.getElementById("dga_insp_btn_fx_clear").addEventListener("click",()=>{const targets=getBatchTargets();if(!targets.length)return;targets.forEach(t=>window.DGA_TableViewport?.applyElementVisualFx?.(t,{}));callbacks?.pushHistoryStep?.("Clear FX");});
    //=========This code for "Batch-Aware CAD Element Inspector FX and Animation Studio Launchers"=========
    //=========This code for "Toggle Gameplay Role Details Row in CAD Inspector"=========
    const logicRoleSel = document.getElementById("dga_insp_logic_role");
    if (logicRoleSel) {
      const handleRoleSelection = () => {
        dgaInspectorRoleDirty = true;
        let savedRole = null;
        try {
          if (dgaInspectedElement?.dataset?.dgaLogicRole) {
            savedRole = JSON.parse(dgaInspectedElement.dataset.dgaLogicRole);
          }
        } catch (_) { savedRole = null; }
        const r = logicRoleSel.value;
        renderRoleSpecificInspectorFields(r, savedRole && savedRole.role === r ? savedRole : null);
      };
      logicRoleSel.addEventListener("change", handleRoleSelection);
      logicRoleSel.addEventListener("input", handleRoleSelection);
    }
    //=========This code for "Toggle Gameplay Role Details Row in CAD Inspector"=========
    document.getElementById("dga_insp_btn_close").addEventListener("click", closeElementInspectorModal);
    document.getElementById("dga_insp_btn_cancel").addEventListener("click", closeElementInspectorModal);
    document.getElementById("dga_insp_btn_apply").addEventListener("click", applyElementInspectorChanges);

    //=========This code for "Element Properties Inspector Draggable Controller Initialization"=========
    initInspectorDragController(modal);
    //=========This code for "Element Properties Inspector Draggable Controller Initialization"=========

    document.addEventListener("pointerdown", function (e) {
      const m = document.getElementById("dga_cad_element_inspector_modal");
      if (m && !m.classList.contains("dga_hidden") && !m.contains(e.target) && !e.target.closest(".dga_forger_modal")) {
        closeElementInspectorModal();
      }
    });
  }
  //=========This code for "CAD injectElementInspectorDOM"=========

  //=========This code for "Element Properties Inspector Viewport Clamping and Drag Handlers"=========
  function clampInspectorModalToViewport(modal) {
    if (!modal || modal.classList.contains("dga_hidden") || !inspectorMovedByUser) return;
    const parent = modal.offsetParent || document.getElementById("dga_table_stage_wrapper") || document.body;
    const parentW = parent.clientWidth || window.innerWidth;
    const parentH = parent.clientHeight || window.innerHeight;
    const modalW = modal.offsetWidth || 390;
    const modalH = modal.offsetHeight || 500;

    let curL = parseFloat(modal.style.left);
    let curT = parseFloat(modal.style.top);
    if (!Number.isFinite(curL) || !Number.isFinite(curT)) return;

    const maxL = Math.max(8, parentW - modalW - 8);
    const maxT = Math.max(8, parentH - modalH - 8);

    modal.style.left = Math.max(8, Math.min(curL, maxL)) + "px";
    modal.style.top = Math.max(8, Math.min(curT, maxT)) + "px";
  }

  function initInspectorDragController(modal) {
    const dragHeader = document.getElementById("dga_insp_drag_header");
    if (!dragHeader) return;

    let isDragging = false;
    let hasMoved = false;
    let startX = 0, startY = 0;
    let initialL = 0, initialT = 0;

    dragHeader.addEventListener("pointerdown", function (e) {
      if (e.target.closest("#dga_insp_btn_close")) return;
      if (e.button !== 0) return;

      isDragging = true;
      hasMoved = false;
      startX = e.clientX;
      startY = e.clientY;

      const rect = modal.getBoundingClientRect();
      const parentRect = modal.offsetParent ? modal.offsetParent.getBoundingClientRect() : { left: 0, top: 0 };
      initialL = rect.left - parentRect.left;
      initialT = rect.top - parentRect.top;

      e.preventDefault();
      e.stopPropagation();
    });

    window.addEventListener("pointermove", function (e) {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (!hasMoved) {
        if (Math.hypot(dx, dy) < 3) return;
        hasMoved = true;
        inspectorMovedByUser = true;
        modal.style.transform = "none";
        dragHeader.style.cursor = "grabbing";
        try { dragHeader.setPointerCapture(e.pointerId); } catch (_) {}
      }

      const parent = modal.offsetParent || document.getElementById("dga_table_stage_wrapper") || document.body;
      const parentW = parent.clientWidth || window.innerWidth;
      const parentH = parent.clientHeight || window.innerHeight;
      const modalW = modal.offsetWidth || 390;
      const modalH = modal.offsetHeight || 500;

      let targetL = initialL + dx;
      let targetT = initialT + dy;

      const maxL = Math.max(8, parentW - modalW - 8);
      const maxT = Math.max(8, parentH - modalH - 8);

      modal.style.left = Math.max(8, Math.min(targetL, maxL)) + "px";
      modal.style.top = Math.max(8, Math.min(targetT, maxT)) + "px";
    });

    function endInspectorDrag(e) {
      if (isDragging) {
        if (hasMoved) {
          try { dragHeader.releasePointerCapture(e.pointerId); } catch (_) {}
        }
        dragHeader.style.cursor = "grab";
        isDragging = false;
        hasMoved = false;
      }
    }

    window.addEventListener("pointerup", endInspectorDrag);
    window.addEventListener("pointercancel", endInspectorDrag);

    dragHeader.addEventListener("dblclick", function (e) {
      if (e.target.closest("#dga_insp_btn_close")) return;
      e.stopPropagation();
      inspectorMovedByUser = false;
      modal.style.top = "50%";
      modal.style.left = "50%";
      modal.style.transform = "translate(-50%, -50%)";
    });

    window.addEventListener("resize", function () {
      clampInspectorModalToViewport(modal);
    });
  }
  //=========This code for "Element Properties Inspector Viewport Clamping and Drag Handlers"=========

  //=========This code for "Auto-Populate CAD Inspector Filter Values from Game Catalog"=========
  function populateLogicFilterValueOptions(preferredValue) {
    const modeSel = document.getElementById("dga_insp_logic_filter_mode");
    const valSel = document.getElementById("dga_insp_logic_filter_val");
    if (!modeSel || !valSel) return;

    const mode = modeSel.value || "none";
    const desired = preferredValue !== undefined ? String(preferredValue) : valSel.value;
    valSel.replaceChildren();

    if (mode === "none") {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "Empty at Start";
      valSel.appendChild(opt);
      valSel.disabled = true;
      return;
    }

    valSel.disabled = false;
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "-- Select " + mode.replace("_", " ") + " --";
    valSel.appendChild(placeholder);

    const options = [];
    const seen = new Set();

    if (mode === "subtype") {
      dgaLogicCatalogCache.elements.forEach((row) => {
        const sub = (row.element_subtype || "").trim();
        if (sub && !seen.has(sub)) {
          seen.add(sub);
          const count = dgaLogicCatalogCache.elements.filter((r) => (r.element_subtype || "").trim() === sub).length;
          options.push({ value: sub, label: `${sub} (${count})` });
        }
      });
    } else if (mode === "template") {
      dgaLogicCatalogCache.templates.forEach((tpl) => {
        const tid = (tpl.template_id || "").trim();
        if (tid && !seen.has(tid)) {
          seen.add(tid);
          options.push({ value: tid, label: tpl.card_type_name ? `${tid} (${tpl.card_type_name})` : tid });
        }
      });
      dgaLogicCatalogCache.elements.forEach((row) => {
        const tid = (row.template_id || "").trim();
        if (tid && !seen.has(tid)) {
          seen.add(tid);
          options.push({ value: tid, label: tid });
        }
      });
    } else if (mode === "category") {
      dgaLogicCatalogCache.elements.forEach((row) => {
        const cat = (row.element_category || "").trim();
        if (cat && !seen.has(cat)) {
          seen.add(cat);
          const count = dgaLogicCatalogCache.elements.filter((r) => (r.element_category || "").trim() === cat).length;
          options.push({ value: cat, label: `${cat} (${count})` });
        }
      });
    } else if (mode === "element_id") {
      dgaLogicCatalogCache.elements.forEach((row) => {
        const eid = (row.element_id || "").trim();
        if (eid && !seen.has(eid)) {
          seen.add(eid);
          const title = row.payload_data?.title_en || row.element_subtype || "";
          options.push({ value: eid, label: title ? `${eid} — ${title}` : eid });
        }
      });
    }

    if (desired && !seen.has(desired)) {
      options.unshift({ value: desired, label: desired });
    }

    options.forEach(({ value, label }) => {
      const opt = document.createElement("option");
      opt.value = value;
      opt.textContent = label;
      valSel.appendChild(opt);
    });

    valSel.value = desired || "";
  }

  //=========This code for "Template-Filtered Element Dropdown Helper in CAD Inspector"=========
  function populateTemplateFilterDropdown(filterSelectId, preferredTemplateId, elementsList) {
    const filterSel = document.getElementById(filterSelectId);
    if (!filterSel) return;
    const rows = Array.isArray(elementsList) ? elementsList : dgaLogicCatalogCache.elements;
    const desiredTpl = preferredTemplateId !== undefined ? String(preferredTemplateId) : filterSel.value;
    filterSel.replaceChildren();

    const allOpt = document.createElement("option");
    allOpt.value = "__all__";
    allOpt.textContent = `All Templates (${rows.length})`;
    filterSel.appendChild(allOpt);

    const seenTpls = new Set();
    let hasStandalone = false;
    rows.forEach((r) => {
      if (!(r.template_id || "").trim()) hasStandalone = true;
    });

    dgaLogicCatalogCache.templates.forEach((tpl) => {
      const tid = (tpl.template_id || "").trim();
      if (!tid || seenTpls.has(tid)) return;
      seenTpls.add(tid);
      const count = rows.filter((r) => (r.template_id || "").trim() === tid).length;
      const opt = document.createElement("option");
      opt.value = tid;
      opt.textContent = `${tid} (${count})`;
      filterSel.appendChild(opt);
    });

    rows.forEach((r) => {
      const tid = (r.template_id || "").trim();
      if (tid && !seenTpls.has(tid)) {
        seenTpls.add(tid);
        const count = rows.filter((x) => (x.template_id || "").trim() === tid).length;
        const opt = document.createElement("option");
        opt.value = tid;
        opt.textContent = `${tid} (${count})`;
        filterSel.appendChild(opt);
      }
    });

    if (hasStandalone) {
      const noneCount = rows.filter((r) => !(r.template_id || "").trim()).length;
      const noneOpt = document.createElement("option");
      noneOpt.value = "__none__";
      noneOpt.textContent = `Standalone / No Template (${noneCount})`;
      filterSel.appendChild(noneOpt);
    }

    if (desiredTpl && (desiredTpl === "__all__" || desiredTpl === "__none__" || seenTpls.has(desiredTpl))) {
      filterSel.value = desiredTpl;
    } else {
      filterSel.value = "__all__";
    }
  }

  function populateSingleElementDropdown(selectId, preferredValue, templateFilterValue, elementsList) {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    const rows = Array.isArray(elementsList) ? elementsList : dgaLogicCatalogCache.elements;
    const desired = preferredValue !== undefined ? String(preferredValue) : sel.value;
    const tplFilter = templateFilterValue || "__all__";
    sel.replaceChildren();

    const emptyOpt = document.createElement("option");
    emptyOpt.value = "";
    emptyOpt.textContent = "-- Select Element --";
    sel.appendChild(emptyOpt);

    const filteredRows = rows.filter((row) => {
      const tid = (row.template_id || "").trim();
      if (tplFilter === "__all__") return true;
      if (tplFilter === "__none__") return !tid;
      return tid === tplFilter;
    });

    const seen = new Set();
    filteredRows.forEach((row) => {
      const eid = (row.element_id || "").trim();
      if (!eid || seen.has(eid)) return;
      seen.add(eid);
      const title = row.payload_data?.title_en || row.element_subtype || row.element_category || "";
      const opt = document.createElement("option");
      opt.value = eid;
      opt.textContent = title ? `${eid} — ${title}` : eid;
      sel.appendChild(opt);
    });

    if (desired && !seen.has(desired)) {
      const fallbackRow = rows.find((r) => (r.element_id || "").trim() === desired);
      const fallbackTitle = fallbackRow ? (fallbackRow.payload_data?.title_en || fallbackRow.element_subtype || fallbackRow.element_category || "") : "";
      const fallbackOpt = document.createElement("option");
      fallbackOpt.value = desired;
      fallbackOpt.textContent = fallbackTitle ? `${desired} — ${fallbackTitle}` : desired;
      sel.appendChild(fallbackOpt);
    }
    sel.value = desired || "";
  }
  //=========This code for "Template-Filtered Element Dropdown Helper in CAD Inspector"=========

  function makeInspGrid(cols) {
    const g = document.createElement("div");
    g.style.cssText = `display:grid; grid-template-columns:${cols || "1fr 1fr"}; gap:6px;`;
    return g;
  }

  function makeInspSelect(id, labelText, choices, selectedVal) {
    const wrap = document.createElement("div");
    const lbl = document.createElement("label");
    lbl.style.cssText = "color:#94a3b8; font-size:11px; display:block; margin-bottom:2px;";
    lbl.textContent = labelText;
    const sel = document.createElement("select");
    sel.id = id;
    sel.style.cssText = "width:100%; height:28px; box-sizing:border-box; background:#161b22; color:#f8fafc; border:1px solid #334155; padding:2px 6px; border-radius:4px;";
    (choices || []).forEach(([val, text]) => {
      const opt = document.createElement("option");
      opt.value = val;
      opt.textContent = text;
      sel.appendChild(opt);
    });
    if (selectedVal !== undefined && selectedVal !== null) sel.value = String(selectedVal);
    wrap.append(lbl, sel);
    return { wrap, sel };
  }

  function makeInspInput(id, labelText, opts) {
    const cfg = opts || {};
    const wrap = document.createElement("div");
    const lbl = document.createElement("label");
    lbl.style.cssText = "color:#94a3b8; font-size:11px; display:block; margin-bottom:2px;";
    lbl.textContent = labelText;
    const inp = document.createElement("input");
    inp.id = id;
    inp.type = cfg.type || "text";
    if (cfg.placeholder) inp.placeholder = cfg.placeholder;
    if (cfg.list) inp.setAttribute("list", cfg.list);
    if (cfg.min !== undefined) inp.min = String(cfg.min);
    if (cfg.max !== undefined) inp.max = String(cfg.max);
    if (cfg.value !== undefined && cfg.value !== null) inp.value = String(cfg.value);
    inp.style.cssText = "width:100%; height:28px; box-sizing:border-box; background:#161b22; color:#fff; border:1px solid #334155; padding:2px 6px; border-radius:4px;";
    wrap.append(lbl, inp);
    return { wrap, inp };
  }

  function makeInspCheckbox(id, labelText, checked) {
    const lbl = document.createElement("label");
    lbl.style.cssText = "display:flex; align-items:center; gap:6px; color:#e2e8f0; font-size:11px; cursor:pointer; user-select:none;";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.id = id;
    cb.checked = Boolean(checked);
    cb.style.cursor = "pointer";
    const span = document.createElement("span");
    span.textContent = labelText;
    lbl.append(cb, span);
    return lbl;
  }

  function renderRoleSpecificInspectorFields(role, cfg) {
    const wrap = document.getElementById("dga_insp_logic_details_wrap");
    if (!wrap) return;
    wrap.replaceChildren();
    if (!role || role === "none") {
      wrap.style.display = "none";
      return;
    }
    wrap.style.display = "flex";
    const c = cfg || {};

    const filterChoices = [
      ["none", "Empty at Start"],
      ["subtype", "By Subtype"],
      ["template", "By Template ID"],
      ["category", "By Category"],
      ["element_id", "Specific Element ID"]
    ];
    const visChoices = [
      ["public", "Public (Face-Up)"],
      ["hidden", "Hidden (Count Only)"],
      //=========This code for "Add Teammates-Only Slot Visibility Option"=========
      ["owner_only", "Owner Seat Only"],
      ["others_only", "Teammates Only (Owner Sees Back)"]
      //=========This code for "Add Teammates-Only Slot Visibility Option"=========
    ];

    const stackOrderChoices = [
      ["asc", "First / Lowest on Top (1 → N)"],
      ["desc", "Last / Highest on Top (N → 1)"],
      ["catalog", "Catalog / Database Order"]
    ];

    //=========This code for "Shared Interactive Player Seat Badge Controls Builder (Slot & Playmat)"=========
    const buildOwnerSeatBadgeControls = (ownerInp, cfgObj) => {
      const box = document.createElement("div");
      box.style.cssText = "display:flex; flex-direction:column; gap:6px; padding:6px 8px; background:#161b22; border:1px solid #334155; border-radius:4px;";
      const showChk = makeInspCheckbox("dga_insp_cb_show_owner_name", "Display Interactive Player Seat Badge", cfgObj.showOwnerName === true);

      const detailsDiv = document.createElement("div");
      detailsDiv.style.cssText = "display:flex; flex-direction:column; gap:6px; margin-top:2px;";

      const row1 = makeInspGrid("1fr 1fr");
      const posSel = makeInspSelect("dga_insp_logic_owner_name_pos", "Badge Position:", [
        ["top_left", "Top Left (Above Edge)"],
        ["top_center", "Top Center (Above Edge)"],
        ["top_right", "Top Right (Above Edge)"],
        ["bottom_left", "Bottom Left (Below Edge)"],
        ["bottom_center", "Bottom Center (Below Edge)"],
        ["bottom_right", "Bottom Right (Below Edge)"]
      ], cfgObj.ownerNamePos || "top_center");
      const fmtSel = makeInspSelect("dga_insp_logic_badge_format", "Text Format:", [
        ["seat_name_status", "Seat X: Name (Status)"],
        ["name_status", "Name (Status)"],
        ["name_only", "Name Only"]
      ], cfgObj.badgeFormat || "seat_name_status");
      row1.append(posSel.wrap, fmtSel.wrap);

      const row2 = makeInspGrid("1fr 1fr");
      const shapeSel = makeInspSelect("dga_insp_logic_badge_shape", "Badge Shape:", [
        ["rounded", "Rounded Box"],
        ["pill", "Pill (Full Round)"],
        ["square", "Sharp Square"]
      ], cfgObj.badgeShape || "rounded");
      const bgInp = makeInspInput("dga_insp_logic_badge_bg", "Badge BG Color:", { placeholder: "Default (#0f172a)", value: cfgObj.badgeBgColor || "" });
      row2.append(shapeSel.wrap, bgInp.wrap);

      const row3 = makeInspGrid("1fr 1fr 1fr");
      const bdrInp = makeInspInput("dga_insp_logic_badge_bdr", "Border Color:", { placeholder: "Default", value: cfgObj.badgeBorderColor || "" });
      const txtInp = makeInspInput("dga_insp_logic_badge_txt", "Name Color:", { placeholder: "Default", value: cfgObj.badgeTextColor || "" });
      const stsInp = makeInspInput("dga_insp_logic_badge_status_col", "Status Color:", { placeholder: "Default", value: cfgObj.badgeStatusColor || "" });
      row3.append(bdrInp.wrap, txtInp.wrap, stsInp.wrap);

      detailsDiv.append(row1, row2, row3);
      box.append(showChk, detailsDiv);

      const chkEl = showChk.querySelector("input");
      const syncVis = () => {
        const hasSeat = ownerInp.value.trim() !== "";
        box.style.display = hasSeat ? "flex" : "none";
        detailsDiv.style.display = hasSeat && chkEl?.checked ? "flex" : "none";
      };
      ownerInp.addEventListener("input", syncVis);
      ownerInp.addEventListener("change", syncVis);
      chkEl?.addEventListener("change", syncVis);
      syncVis();
      return box;
    };
    //=========This code for "Shared Interactive Player Seat Badge Controls Builder (Slot & Playmat)"=========

    //=========This code for "Per-Zone Click & Hold Gesture Override Control in CAD Inspector"=========
    const makeGestureOverrideSelect = (roleKind, currentVal) => {
      const choices = roleKind === "slot"
        ? [
            ["inherit", "Inherit Game Setting (Logic Forger)"],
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
          ]
        : [
            ["inherit", "Inherit Game Setting (Logic Forger)"],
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
          ];
      return makeInspSelect("dga_insp_logic_gesture_mode", "Click & Hold Override:", choices, currentVal || "inherit").wrap;
    };
    //=========This code for "Per-Zone Click & Hold Gesture Override Control in CAD Inspector"=========

    //=========This code for "Hide When Owner Seat Is Empty Checkbox Helper (Slot, Playmat, Pawn)"=========
    const makeHideEmptySeatCheckbox = (ownerInp, cfgObj) => {
      const lbl = makeInspCheckbox("dga_insp_cb_hide_empty_seat", "Hide When Owner Seat Is Empty", cfgObj.hideWhenSeatEmpty === true);
      const syncVis = () => {
        lbl.style.display = ownerInp.value.trim() !== "" ? "flex" : "none";
      };
      ownerInp.addEventListener("input", syncVis);
      ownerInp.addEventListener("change", syncVis);
      syncVis();
      return lbl;
    };
    //=========This code for "Hide When Owner Seat Is Empty Checkbox Helper (Slot, Playmat, Pawn)"=========

    if (role === "deck") {
      const g1 = makeInspGrid("1fr 1fr");
      const fMode = makeInspSelect("dga_insp_logic_filter_mode", "Initial Contents:", filterChoices, c.filterMode || "none");
      const fVal = makeInspSelect("dga_insp_logic_filter_val", "Filter / Element Value:", [], c.filterValue || "");
      fMode.sel.addEventListener("change", () => populateLogicFilterValueOptions(""));
      g1.append(fMode.wrap, fVal.wrap);

      const g2 = makeInspGrid("1fr 1fr");
      const vis = makeInspSelect("dga_insp_logic_visibility", "Top Face Visibility:", [
        ["public", "Face-Up (Top Card Front)"],
        ["hidden", "Face-Down (Card Back)"],
        ["owner_only", "Owner Seat Only"]
      ], c.visibility || "hidden");
      const orderSel = makeInspSelect("dga_insp_logic_stack_order", "Top Card Order:", stackOrderChoices, c.stackOrder || "asc");
      g2.append(vis.wrap, orderSel.wrap);

      wrap.append(
        g1,
        g2,
        makeInspCheckbox("dga_insp_cb_shuffle", "Shuffle / Randomize at Game Start", c.shuffleOnStart === true),
        makeInspCheckbox("dga_insp_cb_count_badge", "Show Card Count Badge", c.showCountBadge !== false),
        makeInspCheckbox("dga_insp_cb_click_draw", "Click Pile to Draw Top Card to Hand", c.allowClickDraw === true),
        makeGestureOverrideSelect("deck", c.gestureMode)
      );
      populateLogicFilterValueOptions(c.filterValue || "");
    } else if (role === "discard") {
      const g1 = makeInspGrid("1fr 1fr");
      const fMode = makeInspSelect("dga_insp_logic_filter_mode", "Initial Contents:", filterChoices, c.filterMode || "none");
      const fVal = makeInspSelect("dga_insp_logic_filter_val", "Filter / Element Value:", [], c.filterValue || "");
      fMode.sel.addEventListener("change", () => populateLogicFilterValueOptions(""));
      g1.append(fMode.wrap, fVal.wrap);

      const g2 = makeInspGrid("1fr 1fr");
      const vis = makeInspSelect("dga_insp_logic_visibility", "Visibility:", visChoices, c.visibility || "public");
      const styleSel = makeInspSelect("dga_insp_logic_display_style", "Pile Display Style:", [
        ["top_card", "Top Card Only"],
        ["fanned", "Fanned Stack"],
        ["count_only", "Count Badge Only"]
      ], c.displayStyle || "top_card");
      g2.append(vis.wrap, styleSel.wrap);

      const orderSel = makeInspSelect("dga_insp_logic_stack_order", "Initial Stack Order:", stackOrderChoices, c.stackOrder || "asc");
      wrap.append(
        g1,
        g2,
        orderSel.wrap,
        makeInspCheckbox("dga_insp_cb_click_inspect", "Allow Clicking Pile to Inspect Discards", c.allowClickInspect !== false),
        makeInspCheckbox("dga_insp_cb_count_badge", "Show Card Count Badge", c.showCountBadge !== false),
        makeGestureOverrideSelect("discard", c.gestureMode)
      );
      populateLogicFilterValueOptions(c.filterValue || "");
    } else if (role === "slot") {
      const g1 = makeInspGrid("1fr 1fr");
      const fMode = makeInspSelect("dga_insp_logic_filter_mode", "Initial Contents:", filterChoices, c.filterMode || "none");
      const fVal = makeInspSelect("dga_insp_logic_filter_val", "Filter / Element Value:", [], c.filterValue || "");
      fMode.sel.addEventListener("change", () => populateLogicFilterValueOptions(""));
      g1.append(fMode.wrap, fVal.wrap);

      const g2 = makeInspGrid("1fr 1fr");
      const vis = makeInspSelect("dga_insp_logic_visibility", "Visibility:", visChoices, c.visibility || "public");
      const owner = makeInspInput("dga_insp_logic_owner_seat", "Owner Seat (Optional):", { type: "number", min: 1, max: 20, placeholder: "Shared", value: c.ownerSeat ?? "" });
      g2.append(vis.wrap, owner.wrap);

      const g3 = makeInspGrid("1.3fr 0.7fr");
      const layoutSel = makeInspSelect("dga_insp_logic_layout_mode", "Stack Layout Mode:", [
        ["top_card", "Top Card Stack"],
        ["row", "Horizontal Row"],
        ["cascade", "Overlapping Cascade"],
        ["tucked_stack", "Tucked / Clipped Stack"]
      ], c.layoutMode || "top_card");
      const capInp = makeInspInput("dga_insp_logic_capacity", "Max Cap (0=∞):", { type: "number", min: 0, max: 999, value: c.capacity ?? 0 });
      g3.append(layoutSel.wrap, capInp.wrap);

      //=========This code for "Configurable Tucked Stack Options in CAD Inspector"=========
      const tuckWrap = document.createElement("div");
      tuckWrap.style.cssText = "display:flex; flex-direction:column; gap:6px; padding:6px 8px; background:#161b22; border:1px solid #334155; border-radius:4px;";
      const tuckRow1 = makeInspGrid("1fr 1fr");
      const tuckDir = makeInspSelect("dga_insp_logic_tuck_dir", "Tuck Direction:", [
        ["down", "Downward (Column)"],
        ["up", "Upward"],
        ["right", "Rightward (Row)"],
        ["left", "Leftward"]
      ], c.tuckDirection || "down");
      const tuckUnit = makeInspSelect("dga_insp_logic_tuck_unit", "Offset Unit:", [
        ["percent", "% of Card Size"],
        ["px", "Fixed Pixels (px)"]
      ], c.tuckUnit || "percent");
      tuckRow1.append(tuckDir.wrap, tuckUnit.wrap);
      const tuckStep = makeInspInput("dga_insp_logic_tuck_step", "Step Offset (Visible Strip):", { type: "number", min: 1, max: 500, value: c.tuckStep ?? 18 });
      const tuckKeepSize = makeInspCheckbox("dga_insp_cb_tuck_keep_size", "Keep Full Card Size (Expand Stack)", c.tuckKeepSize !== false);
      tuckWrap.append(tuckRow1, tuckStep.wrap, tuckKeepSize);

      const syncTuckVisibility = () => {
        tuckWrap.style.display = layoutSel.sel.value === "tucked_stack" ? "flex" : "none";
      };
      layoutSel.sel.addEventListener("change", syncTuckVisibility);
      syncTuckVisibility();
      //=========This code for "Configurable Tucked Stack Options in CAD Inspector"=========

      //=========This code for "Configurable Interactive Player Seat Badge Controls (Position, Format, Shape & Colors)"=========
      const ownerNameWrap = buildOwnerSeatBadgeControls(owner.inp, c);
      //=========This code for "Configurable Interactive Player Seat Badge Controls (Position, Format, Shape & Colors)"=========

      const aspectWrap = document.createElement("div");
      aspectWrap.style.cssText = "display:flex; flex-direction:column; gap:6px; padding:6px 8px; background:#161b22; border:1px solid #334155; border-radius:4px;";
      const constrainChk = makeInspCheckbox("dga_insp_cb_constrain_aspect", "Constrain Card Aspect Ratio (Prevent Stretching)", c.constrainCardAspect === true);
      const cardSizeGrid = makeInspGrid("1fr 1fr");
      const cardWInp = makeInspInput("dga_insp_logic_card_w", "Card Width (px, Auto):", { type: "number", min: 20, max: 1000, placeholder: "Auto (Template)", value: c.cardWidth ?? "" });
      const cardHInp = makeInspInput("dga_insp_logic_card_h", "Card Height (px, Auto):", { type: "number", min: 20, max: 1000, placeholder: "Auto (Template)", value: c.cardHeight ?? "" });
      cardSizeGrid.append(cardWInp.wrap, cardHInp.wrap);
      const constrainCbInput = constrainChk.querySelector("input");
      const syncCardSizeVisibility = () => {
        cardSizeGrid.style.display = constrainCbInput?.checked ? "grid" : "none";
      };
      constrainCbInput?.addEventListener("change", syncCardSizeVisibility);
      syncCardSizeVisibility();
      aspectWrap.append(constrainChk, cardSizeGrid);

      const slotStyleGrid = makeInspGrid("1fr 1fr 0.9fr");
      const slotBgInp = makeInspInput("dga_insp_logic_slot_bg", "Zone BG Color:", { placeholder: "Default", value: c.slotBgColor || "" });
      const slotBdrColInp = makeInspInput("dga_insp_logic_slot_bdr_color", "Border Color:", { placeholder: "Default", value: c.slotBorderColor || "" });
      const slotBdrStyleSel = makeInspSelect("dga_insp_logic_slot_bdr_style", "Border Style:", [
        ["", "Default"],
        ["dashed", "Dashed"],
        ["solid", "Solid"],
        ["dotted", "Dotted"],
        ["none", "None"]
      ], c.slotBorderStyle || "");
      slotStyleGrid.append(slotBgInp.wrap, slotBdrColInp.wrap, slotBdrStyleSel.wrap);
      //=========This code for "Configurable Slot Owner Nameplate, Card Aspect Ratio & Custom Surface Style in CAD Inspector"=========

      wrap.append(
        g1,
        g2,
        ownerNameWrap,
        //=========This code for "Hide When Owner Seat Is Empty Toggle on Slot Role"=========
        makeHideEmptySeatCheckbox(owner.inp, c),
        //=========This code for "Hide When Owner Seat Is Empty Toggle on Slot Role"=========
        g3,
        tuckWrap,
        aspectWrap,
        slotStyleGrid,
        makeInspCheckbox("dga_insp_cb_hand_drop", "Allow Direct Card Drop from Hand", c.allowHandDrop === true),
        makeInspCheckbox("dga_insp_cb_auto_flip", "Auto-Flip Face-Up on Entry", c.autoFlipFaceUp !== false),
        makeGestureOverrideSelect("slot", c.gestureMode)
      );
      populateLogicFilterValueOptions(c.filterValue || "");
    //=========This code for "Token Pool Template Filter + Element ID Pair in CAD Inspector"=========
    } else if (role === "token_pool") {
      const elPairGrid = makeInspGrid("1fr 1.35fr");
      const tplFilterSel = makeInspSelect("dga_insp_logic_el_tpl_filter", "Filter by Template:", [], "__all__");
      const elSel = makeInspSelect("dga_insp_logic_element_id", "Token Element ID:", [], c.tokenElementId || "");
      tplFilterSel.sel.addEventListener("change", () => {
        populateSingleElementDropdown("dga_insp_logic_element_id", "", tplFilterSel.sel.value);
      });
      elPairGrid.append(tplFilterSel.wrap, elSel.wrap);

      const g1 = makeInspGrid("1fr 1fr");
      const countSrc = makeInspSelect("dga_insp_logic_count_source", "Count Source:", [
        ["bind_var", "Bound to Variable"],
        ["fixed", "Fixed Starting Count"]
      ], c.countSource || (c.initialCount != null && !c.bindVar ? "fixed" : "bind_var"));
      const maxChips = makeInspInput("dga_insp_logic_max_chips", "Max Visible Chips:", { type: "number", min: 0, max: 100, value: c.maxVisibleChips ?? 12 });
      g1.append(countSrc.wrap, maxChips.wrap);

      const bindWrap = makeInspInput("dga_insp_logic_bind_var", "Bound Variable:", { list: "dga_insp_logic_vars_list", placeholder: "e.g. lives", value: c.bindVar || "" });
      const fixedWrap = makeInspInput("dga_insp_logic_init_count", "Starting Token Count:", { type: "number", min: 0, max: 999, value: c.initialCount ?? 1 });
      const syncTokenCountMode = () => {
        const isFixed = countSrc.sel.value === "fixed";
        bindWrap.wrap.style.display = isFixed ? "none" : "block";
        fixedWrap.wrap.style.display = isFixed ? "block" : "none";
      };
      countSrc.sel.addEventListener("change", syncTokenCountMode);
      syncTokenCountMode();

      wrap.append(
        elPairGrid,
        g1,
        bindWrap.wrap,
        fixedWrap.wrap,
        makeInspCheckbox("dga_insp_cb_infinite", "Infinite Supply (Never Depletes)", c.infiniteSupply === true),
        makeInspCheckbox("dga_insp_cb_count_badge", "Show Numeric Counter Badge", c.showCountBadge === true),
        makeInspCheckbox("dga_insp_cb_click_spend", "Clickable to Take/Spend 1 Token", c.allowClickSpend === true)
      );
      const matchedRow = c.tokenElementId ? dgaLogicCatalogCache.elements.find((r) => r.element_id === c.tokenElementId) : null;
      const initTpl = matchedRow ? ((matchedRow.template_id || "").trim() || "__none__") : "__all__";
      populateTemplateFilterDropdown("dga_insp_logic_el_tpl_filter", initTpl);
      populateSingleElementDropdown("dga_insp_logic_element_id", c.tokenElementId || "", initTpl);
    //=========This code for "Token Pool Template Filter + Element ID Pair in CAD Inspector"=========
    } else if (role === "playmat") {
      const g1 = makeInspGrid("1fr 1fr");
      const owner = makeInspInput("dga_insp_logic_owner_seat", "Owner Seat:", { type: "number", min: 1, max: 20, placeholder: "Auto / Shared", value: c.ownerSeat ?? "" });
      const vis = makeInspSelect("dga_insp_logic_visibility", "Visibility:", visChoices, c.visibility || "public");
      g1.append(owner.wrap, vis.wrap);

      //=========This code for "Attach interactive player seat badge controls to playmat role"=========
      const playmatBadgeWrap = buildOwnerSeatBadgeControls(owner.inp, c);
      wrap.append(
        g1,
        playmatBadgeWrap,
        //=========This code for "Hide When Owner Seat Is Empty Toggle on Playmat Role"=========
        makeHideEmptySeatCheckbox(owner.inp, c),
        //=========This code for "Hide When Owner Seat Is Empty Toggle on Playmat Role"=========
        makeInspCheckbox("dga_insp_cb_autobind_seat", "Auto-Bind to Seated Player", c.autoBindSeat !== false),
        makeInspCheckbox("dga_insp_cb_dynamic_mat", "Allow Dynamic Layer/Text Updates", c.allowDynamicUpdates !== false),
        makeGestureOverrideSelect("playmat", c.gestureMode)
      );
      //=========This code for "Attach interactive player seat badge controls to playmat role"=========
    } else if (role === "draw_bag") {
      const g1 = makeInspGrid("1fr 1fr");
      const fMode = makeInspSelect("dga_insp_logic_filter_mode", "Initial Contents:", filterChoices, c.filterMode || "none");
      const fVal = makeInspSelect("dga_insp_logic_filter_val", "Filter / Element Value:", [], c.filterValue || "");
      fMode.sel.addEventListener("change", () => populateLogicFilterValueOptions(""));
      g1.append(fMode.wrap, fVal.wrap);

      wrap.append(
        g1,
        makeInspCheckbox("dga_insp_cb_shuffle", "Randomize Draw Order", c.shuffleOnStart !== false),
        makeInspCheckbox("dga_insp_cb_return_reset", "Return Drawn Piece on Reset", c.returnOnReset === true),
        makeInspCheckbox("dga_insp_cb_count_badge", "Show Remaining Count Badge", c.showCountBadge !== false),
        makeGestureOverrideSelect("draw_bag", c.gestureMode)
      );
      populateLogicFilterValueOptions(c.filterValue || "");
    //=========This code for "Pawn Template Filter + Element ID Pair in CAD Inspector"=========
    } else if (role === "pawn") {
      const elPairGrid = makeInspGrid("1fr 1.35fr");
      const tplFilterSel = makeInspSelect("dga_insp_logic_el_tpl_filter", "Filter by Template:", [], "__all__");
      const elSel = makeInspSelect("dga_insp_logic_element_id", "Piece Element ID:", [], c.tokenElementId || "");
      tplFilterSel.sel.addEventListener("change", () => {
        populateSingleElementDropdown("dga_insp_logic_element_id", "", tplFilterSel.sel.value);
      });
      elPairGrid.append(tplFilterSel.wrap, elSel.wrap);

      const owner = makeInspInput("dga_insp_logic_owner_seat", "Owner Seat (Optional):", { type: "number", min: 1, max: 20, placeholder: "Shared", value: c.ownerSeat ?? "" });
      wrap.append(
        elPairGrid,
        owner.wrap,
        //=========This code for "Hide When Owner Seat Is Empty Toggle on Pawn Role"=========
        makeHideEmptySeatCheckbox(owner.inp, c),
        //=========This code for "Hide When Owner Seat Is Empty Toggle on Pawn Role"=========
        makeInspCheckbox("dga_insp_cb_draggable", "Draggable / Movable on Table", c.draggable !== false),
        makeInspCheckbox("dga_insp_cb_rotatable", "Rotatable in Play", c.rotatable === true),
        makeInspCheckbox("dga_insp_cb_snap_nodes", "Snap to Slots / Nodes", c.snapToNodes !== false)
      );
      const matchedRow = c.tokenElementId ? dgaLogicCatalogCache.elements.find((r) => r.element_id === c.tokenElementId) : null;
      const initTpl = matchedRow ? ((matchedRow.template_id || "").trim() || "__none__") : "__all__";
      populateTemplateFilterDropdown("dga_insp_logic_el_tpl_filter", initTpl);
      populateSingleElementDropdown("dga_insp_logic_element_id", c.tokenElementId || "", initTpl);
    //=========This code for "Pawn Template Filter + Element ID Pair in CAD Inspector"=========
    } else if (role === "action_button") {
      const g1 = makeInspGrid("1fr 1fr");
      const lblEn = makeInspInput("dga_insp_logic_label_en", "Label (EN):", { placeholder: "e.g. Focus Ready", value: c.labelEn || "" });
      const lblAr = makeInspInput("dga_insp_logic_label_ar", "Label (AR):", { placeholder: "مثال: جاهز", value: c.labelAr || "" });
      g1.append(lblEn.wrap, lblAr.wrap);
      wrap.append(
        g1,
        makeInspCheckbox("dga_insp_cb_disabled_start", "Disabled at Game Start", c.disabledAtStart === true),
        makeInspCheckbox("dga_insp_cb_hide_spectators", "Hide for Spectators", c.hideForSpectators !== false),
        makeInspCheckbox("dga_insp_cb_single_use", "Single-Use (Disable After Click)", c.singleUse === true)
      );
    } else if (role === "stat_display") {
      const g1 = makeInspGrid("1fr 1fr");
      const preEn = makeInspInput("dga_insp_logic_prefix_en", "Prefix (EN):", { placeholder: "e.g. Level ", value: c.prefixEn || "" });
      const preAr = makeInspInput("dga_insp_logic_prefix_ar", "Prefix (AR):", { placeholder: "مثال: المستوى ", value: c.prefixAr || "" });
      g1.append(preEn.wrap, preAr.wrap);
      const exprInp = makeInspInput("dga_insp_logic_bind_expr", "Bound Variable / Formula:", { list: "dga_insp_logic_vars_list", placeholder: "e.g. level or vars.lives", value: c.bindExpr || c.bindVar || "" });
      wrap.append(
        g1,
        exprInp.wrap,
        makeInspCheckbox("dga_insp_cb_hide_zero", "Hide When Zero", c.hideWhenZero === true),
        makeInspCheckbox("dga_insp_cb_pulse_change", "Animate Pulse on Value Change", c.pulseOnChange !== false)
      );
    }
  }

  async function loadGameCatalogOptionsForInspector(savedCfg) {
    const activeGame = window.DGA_Loader?.getCurrentGame?.();
    const gameId = activeGame?.game_id || null;
    const client = window.DGA_Supabase?.getClient?.();

    const varsList = document.getElementById("dga_insp_logic_vars_list");
    if (varsList && activeGame?.logic_config) {
      let cfg = activeGame.logic_config;
      if (typeof cfg === "string") {
        try { cfg = JSON.parse(cfg); } catch (_) { cfg = {}; }
      }
      varsList.replaceChildren();
      Object.keys(cfg?.variables || {}).forEach((varName) => {
        const opt = document.createElement("option");
        opt.value = varName;
        varsList.appendChild(opt);
      });
    }

    //=========This code for "Refresh Filtered Element & Forged Swapper Dropdowns on Catalog Load"=========
    const isInteractiveBtnOrWidget = (el) => Boolean(
      el && (
        el.classList.contains("dga_widget_host") ||
        el._dgaWidgetState ||
        el.dataset.dgaButton === "1" ||
        el.classList.contains("dga_cad_action_btn")
      )
    );

    const refreshActiveDropdowns = () => {
      if (document.getElementById("dga_insp_logic_filter_val")) {
        populateLogicFilterValueOptions(savedCfg?.filterValue);
      }
      if (document.getElementById("dga_insp_logic_element_id")) {
        const matchedRow = savedCfg?.tokenElementId ? dgaLogicCatalogCache.elements.find((r) => r.element_id === savedCfg.tokenElementId) : null;
        const initTpl = matchedRow ? ((matchedRow.template_id || "").trim() || "__none__") : "__all__";
        populateTemplateFilterDropdown("dga_insp_logic_el_tpl_filter", initTpl);
        populateSingleElementDropdown("dga_insp_logic_element_id", savedCfg?.tokenElementId, initTpl);
      }
      const forgedWrap = document.getElementById("dga_insp_forged_wrap");
      const forgedElId = dgaInspectedElement?.dataset?.dgaForgedElementId || "";
      const isSemanticBtn = Boolean(dgaInspectedElement && (dgaInspectedElement.dataset.dgaButton === "1" || dgaInspectedElement.classList.contains("dga_cad_action_btn")));
      if (forgedWrap && (forgedElId || isSemanticBtn)) {
        const scopedRows = isInteractiveBtnOrWidget(dgaInspectedElement)
          ? dgaLogicCatalogCache.elements.filter((r) => ["button", "dropdown", "toggle", "counter"].includes(r.element_category) || Boolean(r.payload_data?.widget_type))
          : dgaLogicCatalogCache.elements;
        const matchedForged = forgedElId ? scopedRows.find((r) => r.element_id === forgedElId) : null;
        const initForgedTpl = matchedForged ? ((matchedForged.template_id || "").trim() || "__none__") : "__all__";
        populateTemplateFilterDropdown("dga_insp_forged_tpl_filter", initForgedTpl, scopedRows);
        populateSingleElementDropdown("dga_insp_forged_element_sel", forgedElId, initForgedTpl, scopedRows);
      }
    };
    //=========This code for "Refresh Filtered Element & Forged Swapper Dropdowns on Catalog Load"=========

    if (!gameId || !client || window.DGA_Supabase?.isOfflineDemo?.()) {
      refreshActiveDropdowns();
      return;
    }

    try {
      const [elRes, tplRes] = await Promise.all([
        client.from("dga_game_elements").select("*").eq("game_id", gameId).order("element_id", { ascending: true }),
        client.from("dga_card_templates").select("*").eq("game_id", gameId).order("template_id", { ascending: true })
      ]);
      const loadedTemplates = Array.isArray(tplRes.data) ? tplRes.data : [];
      loadedTemplates.forEach((tpl) => {
        window.DGA_CardRenderer?.registerTemplate?.(tpl);
      });
      dgaLogicCatalogCache = {
        gameId,
        elements: Array.isArray(elRes.data) ? elRes.data : [],
        templates: loadedTemplates
      };
    } catch (err) {
      console.warn("[DGA_CADModals] Could not load catalog options for inspector:", err);
    }

    refreshActiveDropdowns();
  }
  //=========This code for "Auto-Populate CAD Inspector Filter Values from Game Catalog"=========

  //=========This code for "CAD openElementInspectorModal"=========
  function openElementInspectorModal(element) {
    if (!element) return;
    dgaInspectedElement = element;
    const modal = document.getElementById("dga_cad_element_inspector_modal");
    if (!modal) return;

    //=========This code for "Initialize Batch Multi-Select State, Label & Hide-in-Game in Inspector"=========
    dgaInspectorDirtyFields.clear();
    dgaInspectorRoleDirty = false;
    const selectedList = Array.isArray(state?.selectedElements)
      ? state.selectedElements.filter((el) => el && el.isConnected)
      : [];
    const isBatch = selectedList.length > 1 && selectedList.includes(element);
    dgaInspectedBatch = isBatch ? selectedList.slice() : [element];

    const batchBadge = document.getElementById("dga_insp_batch_badge");
    if (batchBadge) {
      if (isBatch) {
        batchBadge.textContent = `Batch Editing ${dgaInspectedBatch.length} Selected Elements`;
        batchBadge.style.display = "inline-block";
      } else {
        batchBadge.textContent = "";
        batchBadge.style.display = "none";
      }
    }

    const idInputEl = document.getElementById("dga_insp_input_id");
    if (idInputEl) {
      if (isBatch) {
        idInputEl.value = "";
        idInputEl.disabled = true;
        idInputEl.placeholder = "(Multiple Elements Selected)";
      } else {
        idInputEl.disabled = false;
        idInputEl.placeholder = "";
        idInputEl.value = element.id || "";
      }
    }
    const labelInputEl = document.getElementById("dga_insp_input_label");
    if (labelInputEl) {
      labelInputEl.value = readElementPlaceholderLabel(element);
    }
    const hideInGameCb = document.getElementById("dga_insp_input_hide_in_game");
    if (hideInGameCb) {
      hideInGameCb.checked = element.dataset.dgaHideInGame === "1";
    }
    //=========This code for "Initialize Batch Multi-Select State, Label & Hide-in-Game in Inspector"=========
    document.getElementById("dga_insp_input_x").value = Math.round(parseFloat(element.style.left) || element.offsetLeft || 0);
    document.getElementById("dga_insp_input_y").value = Math.round(parseFloat(element.style.top) || element.offsetTop || 0);
    document.getElementById("dga_insp_input_w").value = Math.round(parseFloat(element.style.width) || element.offsetWidth || 0);
    document.getElementById("dga_insp_input_h").value = Math.round(parseFloat(element.style.height) || element.offsetHeight || 0);
    //=========This code for "Populate Z-Order and Rotation in CAD Inspector"=========
    const zInp = document.getElementById("dga_insp_input_zindex");
    if (zInp) zInp.value = element.style.zIndex || "";
    const rotInp = document.getElementById("dga_insp_input_rotation");
    if (rotInp) {
      let rotVal = Number(element.dataset.dgaRotation);
      if (!Number.isFinite(rotVal)) {
        const m = String(element.style.transform || "").match(/rotate\(\s*(-?\d+(?:\.\d+)?)deg\s*\)/i);
        rotVal = m ? Number(m[1]) : 0;
      }
      rotInp.value = String(Number.isFinite(rotVal) ? rotVal : 0);
    }
    //=========This code for "Populate Z-Order and Rotation in CAD Inspector"=========

    //=========This code for "Populate Inspector Modal Lock Checkbox State"=========
    const lockCheckbox = document.getElementById("dga_insp_input_locked");
    if (lockCheckbox) {
      lockCheckbox.checked = element.classList.contains("dga_cad_locked");
    }

    //=========This code for "Populate CAD Inspector Forged Swapper and Gameplay Role Fields"=========
    const forgedWrap = document.getElementById("dga_insp_forged_wrap");
    const forgedElId = element.dataset.dgaForgedElementId || "";
    const isSemanticBtn = element.dataset.dgaButton === "1" || element.classList.contains("dga_cad_action_btn");
    const isBtnOrWidget = element.classList.contains("dga_widget_host") || Boolean(element._dgaWidgetState) || isSemanticBtn;
    if (forgedWrap) {
      if (forgedElId || isSemanticBtn) {
        forgedWrap.style.display = "block";
        const scopedRows = isBtnOrWidget
          ? dgaLogicCatalogCache.elements.filter((r) => ["button", "dropdown", "toggle", "counter"].includes(r.element_category) || Boolean(r.payload_data?.widget_type))
          : dgaLogicCatalogCache.elements;
        const tplFilterSel = document.getElementById("dga_insp_forged_tpl_filter");
        if (tplFilterSel) {
          tplFilterSel.onchange = () => {
            const latestRows = (element.classList.contains("dga_widget_host") || Boolean(element._dgaWidgetState) || element.dataset.dgaButton === "1" || element.classList.contains("dga_cad_action_btn"))
              ? dgaLogicCatalogCache.elements.filter((r) => ["button", "dropdown", "toggle", "counter"].includes(r.element_category) || Boolean(r.payload_data?.widget_type))
              : dgaLogicCatalogCache.elements;
            populateSingleElementDropdown("dga_insp_forged_element_sel", "", tplFilterSel.value, latestRows);
          };
        }
        populateTemplateFilterDropdown("dga_insp_forged_tpl_filter", "__all__", scopedRows);
        populateSingleElementDropdown("dga_insp_forged_element_sel", forgedElId, "__all__", scopedRows);
      } else {
        forgedWrap.style.display = "none";
      }
    }

    let savedRole = null;
    try {
      if (element.dataset.dgaLogicRole) savedRole = JSON.parse(element.dataset.dgaLogicRole);
    } catch (_) { savedRole = null; }
    const roleSel = document.getElementById("dga_insp_logic_role");
    const activeRole = savedRole?.role || "none";
    if (roleSel) roleSel.value = activeRole;
    renderRoleSpecificInspectorFields(activeRole, savedRole);
    loadGameCatalogOptionsForInspector(savedRole || {});
    //=========This code for "Populate CAD Inspector Forged Swapper and Gameplay Role Fields"=========

    //=========This code for "Maintain Inspector Position or Default Center"=========
    if (inspectorMovedByUser) {
      clampInspectorModalToViewport(modal);
    } else {
      modal.style.top = "50%";
      modal.style.left = "50%";
      modal.style.transform = "translate(-50%, -50%)";
    }
    //=========This code for "Maintain Inspector Position or Default Center"=========

    modal.classList.remove("dga_hidden");
    const idInput = document.getElementById("dga_insp_input_id");
    if (idInput) {
      idInput.focus();
      idInput.select();
    }
  }
  //=========This code for "CAD openElementInspectorModal"=========

  //=========This code for "CAD closeElementInspectorModal"=========
  function closeElementInspectorModal() {
    const modal = document.getElementById("dga_cad_element_inspector_modal");
    if (modal) modal.classList.add("dga_hidden");
    dgaInspectedElement = null;
    dgaInspectedBatch = [];
  }
  //=========This code for "CAD closeElementInspectorModal"=========

  //=========This code for "CAD applyElementInspectorChanges"=========
  function applyElementInspectorChanges() {
    if (!dgaInspectedElement) return;
    //=========This code for "Batch Multi-Select & Single-Element Apply Setup in CAD Inspector"=========
    const targets = (dgaInspectedBatch.length > 1)
      ? dgaInspectedBatch.filter((el) => el && el.isConnected)
      : [dgaInspectedElement];
    if (!targets.length) return;
    const isBatch = targets.length > 1;
    //=========This code for "Batch Multi-Select & Single-Element Apply Setup in CAD Inspector"=========
    //=========This code for "Element Inspector Apply with History Step"=========
    //=========This code for "Apply Forged Element / Button Swap and Element ID Update"=========
    const prevForgedId = dgaInspectedElement.dataset.dgaForgedElementId || "";
    const wasSemanticBtn = dgaInspectedElement.dataset.dgaButton === "1" || dgaInspectedElement.classList.contains("dga_cad_action_btn");
    const nextForgedId = (document.getElementById("dga_insp_forged_element_sel")?.value || "").trim();
    const rawId = document.getElementById("dga_insp_input_id").value.trim();
    let cleanId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");

    const isAutoId = cleanId === prevForgedId || cleanId.startsWith("dga_custom_action_button_");
    if ((prevForgedId || wasSemanticBtn) && nextForgedId && nextForgedId !== prevForgedId && isAutoId && !document.getElementById(nextForgedId)) {
      cleanId = nextForgedId;
    }

    if (!isBatch && cleanId && cleanId !== dgaInspectedElement.id) {
      const existing = document.getElementById(cleanId);
      if (existing && existing !== dgaInspectedElement) {
        alert("An element with ID '" + cleanId + "' already exists. Please choose a unique ID.");
        return;
      }
      dgaInspectedElement.id = cleanId;
    }

    if (!isBatch && (prevForgedId || wasSemanticBtn) && nextForgedId && nextForgedId !== prevForgedId) {
      dgaInspectedElement.dataset.dgaForgedElementId = nextForgedId;
      if (wasSemanticBtn) {
        dgaInspectedElement.classList.remove("dga_cad_action_btn");
        delete dgaInspectedElement.dataset.dgaButton;
        delete dgaInspectedElement.dataset.dgaLabelEn;
        delete dgaInspectedElement.dataset.dgaLabelAr;
        Object.assign(dgaInspectedElement.style, {
          background: "",
          border: "",
          borderRadius: "",
          color: "",
          fontSize: "",
          fontWeight: "",
          display: "",
          alignItems: "",
          justifyContent: "",
          cursor: ""
        });
        dgaInspectedElement.textContent = "";
      }
      const nextRow = dgaLogicCatalogCache.elements.find((r) => r.element_id === nextForgedId);
      if (nextRow) {
        const nextTpl = nextRow.template_id
          ? (dgaLogicCatalogCache.templates.find((t) => t.template_id === nextRow.template_id) || window.DGA_CardRenderer?.getTemplateById?.(nextRow.template_id) || null)
          : null;
        if (window.DGA_Widgets?.isWidgetElement?.(nextRow, nextTpl)) {
          window.DGA_Widgets.renderWidgetNode(dgaInspectedElement, nextRow, nextTpl);
        } else {
          window.DGA_TableViewport?.refreshForgedComponent?.(dgaInspectedElement.id, nextRow);
        }
      }
    }
    //=========This code for "Apply Forged Element / Button Swap and Element ID Update"=========

    const newX = parseFloat(document.getElementById("dga_insp_input_x").value) || 0;
    const newY = parseFloat(document.getElementById("dga_insp_input_y").value) || 0;
    const newW = Math.max(20, parseFloat(document.getElementById("dga_insp_input_w").value) || 20);
    const newH = Math.max(20, parseFloat(document.getElementById("dga_insp_input_h").value) || 20);
    const rawZ = document.getElementById("dga_insp_input_zindex")?.value?.trim() ?? "";
    const nextZ = rawZ !== "" && Number.isFinite(Number(rawZ)) ? String(Math.round(Number(rawZ))) : "";
    const rawRot = document.getElementById("dga_insp_input_rotation")?.value?.trim() ?? "";
    const rotDeg = rawRot !== "" && Number.isFinite(Number(rawRot)) ? Math.max(-360, Math.min(360, Number(rawRot))) : 0;

    //=========This code for "Apply Geometry, Z-Order, Rotation, Label & Hide-in-Game Across Targets"=========
    if (isBatch && dgaInspectorDirtyFields.has("forged") && nextForgedId) {
      const nextRow = dgaLogicCatalogCache.elements.find((r) => r.element_id === nextForgedId);
      if (nextRow) {
        const nextTpl = nextRow.template_id
          ? (dgaLogicCatalogCache.templates.find((t) => t.template_id === nextRow.template_id) || window.DGA_CardRenderer?.getTemplateById?.(nextRow.template_id) || null)
          : null;
        targets.forEach((el) => {
          el.dataset.dgaForgedElementId = nextForgedId;
          if (window.DGA_Widgets?.isWidgetElement?.(nextRow, nextTpl)) {
            window.DGA_Widgets.renderWidgetNode(el, nextRow, nextTpl);
          } else {
            window.DGA_TableViewport?.refreshForgedComponent?.(el.id, nextRow);
          }
        });
      }
    }

    targets.forEach((el) => {
      if (!isBatch || dgaInspectorDirtyFields.has("x")) el.style.left = newX + "px";
      if (!isBatch || dgaInspectorDirtyFields.has("y")) el.style.top = newY + "px";
      if (!isBatch || dgaInspectorDirtyFields.has("w")) el.style.width = newW + "px";
      if (!isBatch || dgaInspectorDirtyFields.has("h")) el.style.height = newH + "px";
      if (!isBatch || dgaInspectorDirtyFields.has("zIndex")) el.style.zIndex = nextZ;
      if (!isBatch || dgaInspectorDirtyFields.has("rotation")) {
        if (rotDeg !== 0) {
          el.dataset.dgaRotation = String(rotDeg);
          el.style.transform = `rotate(${rotDeg}deg)`;
        } else {
          delete el.dataset.dgaRotation;
          el.style.transform = "";
        }
      }
    });

    const labelVal = document.getElementById("dga_insp_input_label")?.value ?? "";
    if (!isBatch || dgaInspectorDirtyFields.has("label")) {
      targets.forEach((el) => applyElementPlaceholderLabel(el, labelVal));
    }

    const hideInGameCheckbox = document.getElementById("dga_insp_input_hide_in_game");
    if (hideInGameCheckbox && (!isBatch || dgaInspectorDirtyFields.has("hideInGame"))) {
      targets.forEach((el) => applyElementHideInGameState(el, hideInGameCheckbox.checked));
    }
    //=========This code for "Apply Geometry, Z-Order, Rotation, Label & Hide-in-Game Across Targets"=========

    //=========This code for "Commit Inspector Lock Checkbox State and Toolbar Sync"=========
    const lockCheckbox = document.getElementById("dga_insp_input_locked");
    if (lockCheckbox && (!isBatch || dgaInspectorDirtyFields.has("locked"))) {
      targets.forEach((el) => {
        if (lockCheckbox.checked) {
          el.classList.add("dga_cad_locked");
          state.selectedElements = state.selectedElements.filter((item) => item !== el);
          el.classList.remove("dga_cad_selected", "dga_cad_key_object");
        } else {
          el.classList.remove("dga_cad_locked");
        }
      });
      state.keyObject = state.selectedElements[0] || null;
      if (state.keyObject) state.keyObject.classList.add("dga_cad_key_object");
    }

    //=========This code for "Save Gameplay Role Metadata to CAD Element"=========
    const roleVal = document.getElementById("dga_insp_logic_role")?.value || "none";
    if (!isBatch || dgaInspectorRoleDirty) {
      if (roleVal === "none") {
        targets.forEach((el) => {
          delete el.dataset.dgaLogicRole;
          el.removeAttribute("data-dga-role");
        });
      } else {
      const valOf = (id) => document.getElementById(id)?.value ?? "";
      const boolOf = (id) => Boolean(document.getElementById(id)?.checked);
      const intOrNull = (id) => {
        const raw = document.getElementById(id)?.value;
        if (raw === "" || raw == null) return null;
        const n = parseInt(raw, 10);
        return Number.isFinite(n) ? n : null;
      };
      const roleCfg = { role: roleVal };

      if (roleVal === "deck") {
        roleCfg.filterMode = valOf("dga_insp_logic_filter_mode") || "none";
        roleCfg.filterValue = valOf("dga_insp_logic_filter_val").trim();
        roleCfg.visibility = valOf("dga_insp_logic_visibility") || "hidden";
        roleCfg.stackOrder = valOf("dga_insp_logic_stack_order") || "asc";
        roleCfg.shuffleOnStart = boolOf("dga_insp_cb_shuffle");
        roleCfg.showCountBadge = boolOf("dga_insp_cb_count_badge");
        roleCfg.allowClickDraw = boolOf("dga_insp_cb_click_draw");
        //=========This code for "Save Per-Zone Click & Hold Gesture Override in CAD Inspector"=========
        roleCfg.gestureMode = valOf("dga_insp_logic_gesture_mode") || "inherit";
        //=========This code for "Save Per-Zone Click & Hold Gesture Override in CAD Inspector"=========
      } else if (roleVal === "discard") {
        roleCfg.filterMode = valOf("dga_insp_logic_filter_mode") || "none";
        roleCfg.filterValue = valOf("dga_insp_logic_filter_val").trim();
        roleCfg.visibility = valOf("dga_insp_logic_visibility") || "public";
        roleCfg.displayStyle = valOf("dga_insp_logic_display_style") || "top_card";
        roleCfg.stackOrder = valOf("dga_insp_logic_stack_order") || "asc";
        roleCfg.allowClickInspect = boolOf("dga_insp_cb_click_inspect");
        roleCfg.showCountBadge = boolOf("dga_insp_cb_count_badge");
        //=========This code for "Save Per-Zone Click & Hold Gesture Override in CAD Inspector"=========
        roleCfg.gestureMode = valOf("dga_insp_logic_gesture_mode") || "inherit";
        //=========This code for "Save Per-Zone Click & Hold Gesture Override in CAD Inspector"=========
      } else if (roleVal === "slot") {
        roleCfg.filterMode = valOf("dga_insp_logic_filter_mode") || "none";
        roleCfg.filterValue = valOf("dga_insp_logic_filter_val").trim();
        roleCfg.visibility = valOf("dga_insp_logic_visibility") || "public";
        roleCfg.ownerSeat = intOrNull("dga_insp_logic_owner_seat");
        roleCfg.layoutMode = valOf("dga_insp_logic_layout_mode") || "top_card";
        //=========This code for "Save Configurable Tucked Stack Settings in CAD Inspector"=========
        if (roleCfg.layoutMode === "tucked_stack") {
          roleCfg.tuckDirection = valOf("dga_insp_logic_tuck_dir") || "down";
          roleCfg.tuckUnit = valOf("dga_insp_logic_tuck_unit") || "percent";
          roleCfg.tuckStep = Math.max(1, Number(valOf("dga_insp_logic_tuck_step")) || (roleCfg.tuckUnit === "px" ? 38 : 18));
          roleCfg.tuckKeepSize = boolOf("dga_insp_cb_tuck_keep_size");
        }
        //=========This code for "Save Configurable Tucked Stack Settings in CAD Inspector"=========
        //=========This code for "Save Interactive Seat Badge Style, Card Aspect Ratio & Custom Surface Style in CAD Inspector"=========
        roleCfg.showOwnerName = roleCfg.ownerSeat != null && boolOf("dga_insp_cb_show_owner_name");
        //=========This code for "Save hideWhenSeatEmpty on Slot & Playmat Roles"=========
        roleCfg.hideWhenSeatEmpty = roleCfg.ownerSeat != null && boolOf("dga_insp_cb_hide_empty_seat");
        //=========This code for "Save hideWhenSeatEmpty on Slot & Playmat Roles"=========
        roleCfg.ownerNamePos = valOf("dga_insp_logic_owner_name_pos") || "top_center";
        roleCfg.badgeFormat = valOf("dga_insp_logic_badge_format") || "seat_name_status";
        roleCfg.badgeShape = valOf("dga_insp_logic_badge_shape") || "rounded";
        roleCfg.badgeBgColor = valOf("dga_insp_logic_badge_bg").trim() || null;
        roleCfg.badgeBorderColor = valOf("dga_insp_logic_badge_bdr").trim() || null;
        roleCfg.badgeTextColor = valOf("dga_insp_logic_badge_txt").trim() || null;
        roleCfg.badgeStatusColor = valOf("dga_insp_logic_badge_status_col").trim() || null;
        roleCfg.constrainCardAspect = boolOf("dga_insp_cb_constrain_aspect");
        roleCfg.cardWidth = roleCfg.constrainCardAspect ? intOrNull("dga_insp_logic_card_w") : null;
        roleCfg.cardHeight = roleCfg.constrainCardAspect ? intOrNull("dga_insp_logic_card_h") : null;
        roleCfg.slotBgColor = valOf("dga_insp_logic_slot_bg").trim() || null;
        roleCfg.slotBorderColor = valOf("dga_insp_logic_slot_bdr_color").trim() || null;
        roleCfg.slotBorderStyle = valOf("dga_insp_logic_slot_bdr_style").trim() || null;
        if (!roleCfg.slotBgColor) targets.forEach((el) => { el.style.background = ""; });
        if (!roleCfg.slotBorderColor) targets.forEach((el) => { el.style.borderColor = ""; });
        if (!roleCfg.slotBorderStyle) targets.forEach((el) => { el.style.borderStyle = ""; });
        //=========This code for "Save Slot Owner Nameplate, Card Aspect Ratio & Custom Surface Style in CAD Inspector"=========
        roleCfg.capacity = Math.max(0, intOrNull("dga_insp_logic_capacity") ?? 0);
        roleCfg.allowHandDrop = boolOf("dga_insp_cb_hand_drop");
        roleCfg.autoFlipFaceUp = boolOf("dga_insp_cb_auto_flip");
        //=========This code for "Save Per-Zone Click & Hold Gesture Override in CAD Inspector"=========
        roleCfg.gestureMode = valOf("dga_insp_logic_gesture_mode") || "inherit";
        //=========This code for "Save Per-Zone Click & Hold Gesture Override in CAD Inspector"=========
      } else if (roleVal === "token_pool") {
        roleCfg.tokenElementId = valOf("dga_insp_logic_element_id").trim();
        roleCfg.countSource = valOf("dga_insp_logic_count_source") || "bind_var";
        roleCfg.bindVar = roleCfg.countSource === "bind_var" ? (valOf("dga_insp_logic_bind_var").trim() || null) : null;
        roleCfg.initialCount = roleCfg.countSource === "fixed" ? Math.max(0, intOrNull("dga_insp_logic_init_count") ?? 1) : null;
        roleCfg.maxVisibleChips = Math.max(0, intOrNull("dga_insp_logic_max_chips") ?? 12);
        roleCfg.infiniteSupply = boolOf("dga_insp_cb_infinite");
        roleCfg.showCountBadge = boolOf("dga_insp_cb_count_badge");
        roleCfg.allowClickSpend = boolOf("dga_insp_cb_click_spend");
      } else if (roleVal === "playmat") {
        roleCfg.ownerSeat = intOrNull("dga_insp_logic_owner_seat");
        roleCfg.visibility = valOf("dga_insp_logic_visibility") || "public";
        //=========This code for "Save Interactive Seat Badge Style on Playmat Role"=========
        roleCfg.showOwnerName = roleCfg.ownerSeat != null && boolOf("dga_insp_cb_show_owner_name");
        //=========This code for "Save hideWhenSeatEmpty on Slot & Playmat Roles"=========
        roleCfg.hideWhenSeatEmpty = roleCfg.ownerSeat != null && boolOf("dga_insp_cb_hide_empty_seat");
        //=========This code for "Save hideWhenSeatEmpty on Slot & Playmat Roles"=========
        roleCfg.ownerNamePos = valOf("dga_insp_logic_owner_name_pos") || "top_center";
        roleCfg.badgeFormat = valOf("dga_insp_logic_badge_format") || "seat_name_status";
        roleCfg.badgeShape = valOf("dga_insp_logic_badge_shape") || "rounded";
        roleCfg.badgeBgColor = valOf("dga_insp_logic_badge_bg").trim() || null;
        roleCfg.badgeBorderColor = valOf("dga_insp_logic_badge_bdr").trim() || null;
        roleCfg.badgeTextColor = valOf("dga_insp_logic_badge_txt").trim() || null;
        roleCfg.badgeStatusColor = valOf("dga_insp_logic_badge_status_col").trim() || null;
        //=========This code for "Save Interactive Seat Badge Style on Playmat Role"=========
        roleCfg.autoBindSeat = boolOf("dga_insp_cb_autobind_seat");
        roleCfg.allowDynamicUpdates = boolOf("dga_insp_cb_dynamic_mat");
        //=========This code for "Save Per-Zone Click & Hold Gesture Override in CAD Inspector"=========
        roleCfg.gestureMode = valOf("dga_insp_logic_gesture_mode") || "inherit";
        //=========This code for "Save Per-Zone Click & Hold Gesture Override in CAD Inspector"=========
      } else if (roleVal === "draw_bag") {
        roleCfg.visibility = "hidden";
        roleCfg.filterMode = valOf("dga_insp_logic_filter_mode") || "none";
        roleCfg.filterValue = valOf("dga_insp_logic_filter_val").trim();
        roleCfg.shuffleOnStart = boolOf("dga_insp_cb_shuffle");
        roleCfg.returnOnReset = boolOf("dga_insp_cb_return_reset");
        roleCfg.showCountBadge = boolOf("dga_insp_cb_count_badge");
        //=========This code for "Save Per-Zone Click & Hold Gesture Override in CAD Inspector"=========
        roleCfg.gestureMode = valOf("dga_insp_logic_gesture_mode") || "inherit";
        //=========This code for "Save Per-Zone Click & Hold Gesture Override in CAD Inspector"=========
      } else if (roleVal === "pawn") {
        roleCfg.tokenElementId = valOf("dga_insp_logic_element_id").trim();
        roleCfg.ownerSeat = intOrNull("dga_insp_logic_owner_seat");
        roleCfg.draggable = boolOf("dga_insp_cb_draggable");
        //=========This code for "Save hideWhenSeatEmpty on Pawn Role"=========
        roleCfg.hideWhenSeatEmpty = roleCfg.ownerSeat != null && boolOf("dga_insp_cb_hide_empty_seat");
        //=========This code for "Save hideWhenSeatEmpty on Pawn Role"=========
        roleCfg.rotatable = boolOf("dga_insp_cb_rotatable");
        roleCfg.snapToNodes = boolOf("dga_insp_cb_snap_nodes");
      } else if (roleVal === "action_button") {
        roleCfg.labelEn = valOf("dga_insp_logic_label_en").trim();
        roleCfg.labelAr = valOf("dga_insp_logic_label_ar").trim();
        roleCfg.disabledAtStart = boolOf("dga_insp_cb_disabled_start");
        roleCfg.hideForSpectators = boolOf("dga_insp_cb_hide_spectators");
        roleCfg.singleUse = boolOf("dga_insp_cb_single_use");
      } else if (roleVal === "stat_display") {
        roleCfg.prefixEn = valOf("dga_insp_logic_prefix_en");
        roleCfg.prefixAr = valOf("dga_insp_logic_prefix_ar");
        const expr = valOf("dga_insp_logic_bind_expr").trim();
        roleCfg.bindExpr = expr;
        roleCfg.bindVar = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(expr) ? expr : null;
        roleCfg.hideWhenZero = boolOf("dga_insp_cb_hide_zero");
        roleCfg.pulseOnChange = boolOf("dga_insp_cb_pulse_change");
      }

      targets.forEach((el) => {
        el.dataset.dgaLogicRole = JSON.stringify(roleCfg);
        el.setAttribute("data-dga-role", roleVal);
      });
    }
    }
    targets.forEach((el) => window.DGA_RuntimeRenderer?.previewCadElement?.(el, dgaLogicCatalogCache.elements));
    //=========This code for "Save Gameplay Role Metadata to CAD Element"=========

    callbacks?.updateHandlesPositions?.();
    callbacks?.updatePropertiesHUD?.();
    callbacks?.updateLockToolbarState?.();

    if (window.DGA_Utilities?.pushActionLog) {
      window.DGA_Utilities.pushActionLog({
        en: isBatch ? `Layout CAD: Batch updated ${targets.length} elements.` : ("Layout CAD: Updated element properties (" + dgaInspectedElement.id + ")."),
        ar: isBatch ? `محرر الطاولة: تم تحديث خصائص ${targets.length} عناصر.` : "محرر الطاولة: تم تحديث خصائص ومعرف العنصر."
      });
    }

    //=========This code for "Commit Inspector Edit History Step"=========
    callbacks?.pushHistoryStep?.(isBatch ? "Batch Edit Elements" : ("Edit " + dgaInspectedElement.id));
    closeElementInspectorModal();
  }
  //=========This code for "CAD applyElementInspectorChanges"=========

  //=========This code for "CAD injectShortcutsModalDOM"=========
  function injectShortcutsModalDOM() {
    if (document.getElementById("dga_cad_shortcuts_modal")) return;
    const stageWrapper = document.getElementById("dga_table_stage_wrapper");
    if (!stageWrapper) return;

    const modal = document.createElement("div");
    modal.id = "dga_cad_shortcuts_modal";
    modal.className = "dga_hidden";
    modal.style.cssText = "position:absolute; z-index:9850; top:50%; left:50%; transform:translate(-50%, -50%); background:#0b0f19; border:1px solid #38bdf8; border-radius:10px; width:560px; max-width:92vw; max-height:82vh; box-shadow:0 16px 48px rgba(0,0,0,0.9); padding:16px 18px; font-family:'Segoe UI',sans-serif; color:#f8fafc; font-size:12px; display:flex; flex-direction:column; box-sizing:border-box;";

    const shortcutGroups = [
      {
        title: "Tools & Navigation",
        items: [
          { keys: "V", desc: "Select & Transform Tool (click item, drag marquee, 8 resize handles)" },
          { keys: "H", desc: "Hand / Pan Tool (pan table camera without modifying components)" },
          { keys: "Space (Hold)", desc: "Temporary Pan Tool (hold to pan stage, release to restore tool)" },
          { keys: "Space (Resize)", desc: "Reposition element across canvas during resize without losing scale" },
          { keys: "G", desc: "Toggle Magnetic Grid Snapping & Visual Overlay on / off" },
          { keys: "+ or Alt + A", desc: "Open Semantic Component Spawner menu" },
          { keys: "?", desc: "Open Shortcuts & Key Reference window" },
          { keys: "Esc", desc: "Close Shortcuts Modal, Inspector Modal, or Exit CAD Inspector" }
        ]
      },
      {
        title: "Selection & Modifiers",
        items: [
          { keys: "Click Element", desc: "Select element (clears other selections)" },
          { keys: "Shift + Click", desc: "Multi-select / toggle element in/out of selection group" },
          { keys: "Click Selected", desc: "Designate as Key Object (amber glowing anchor for alignment)" },
          { keys: "Marquee Drag", desc: "Drag on empty canvas to multi-select intersecting elements" },
          { keys: "Double Click", desc: "Open Element Inspector Modal (draggable anywhere on screen; edit ID, X, Y, W, H, FX, Lock)" },
          { keys: "Alt + Drag", desc: "Instant clone and duplicate element at drop location" }
        ]
      },
      {
        title: "Vector Alignment & Spacing",
        items: [
          { keys: "Alt + L (Alt + م)", desc: "Align Left edges to Key Object or group bounding box" },
          { keys: "Alt + C (Alt + ؤ)", desc: "Align Horizontal Center to Key Object or group center" },
          { keys: "Alt + R (Alt + ق)", desc: "Align Right edges to Key Object or group bounding box" },
          { keys: "Alt + T (Alt + ف)", desc: "Align Top edges to Key Object or group bounding box" },
          { keys: "Alt + M (Alt + ة)", desc: "Align Vertical Middle to Key Object or group middle" },
          { keys: "Alt + B (Alt + لا)", desc: "Align Bottom edges to Key Object or group bounding box" },
          { keys: "Alt + Shift + H (Alt + Shift + ا)", desc: "Distribute Horizontal Spacing (Auto span or Fixed Gap)" },
          { keys: "Alt + Shift + V (Alt + Shift + ر)", desc: "Distribute Vertical Spacing (Auto span or Fixed Gap)" }
        ]
      },
      {
        title: "Transform & Scaling",
        items: [
          { keys: "Corner Handles", desc: "Resize Width and Height simultaneously" },
          { keys: "Edge Handles (N/S)", desc: "Resize Height only" },
          { keys: "Edge Handles (W/E)", desc: "Resize Width only" },
          { keys: "Shift + Drag Handle", desc: "Preserve original aspect ratio (proportional scaling)" },
          { keys: "Alt + Drag Handle", desc: "Scale symmetrically from object center point" },
          { keys: "Shift + Alt + Drag Handle", desc: "Symmetrical scaling from center with locked aspect ratio" },
          { keys: "Ctrl + Drag Handle", desc: "Parent-only resize (resizes playmat container while children stay fixed)" }
        ]
      },
      {
        title: "Positioning, Nudge & Duplication",
        items: [
          { keys: "Arrow Keys", desc: "Micro-Nudge selected elements by exactly 1px" },
          { keys: "Shift + Arrow Keys", desc: "Macro-Nudge selected elements by exactly 10px" },
          { keys: "Ctrl + D or Alt + D", desc: "Duplicate selection in place (+25px offset with unique IDs)" },
          { keys: "Mouse Wheel (HUD / Modal)", desc: "Increment (+1) or decrement (-1) X, Y, W, H, Gap, or Grid settings" },
          { keys: "Shift + Mouse Wheel", desc: "Increment or decrement numeric inputs by 10" },
          { keys: "Enter Key (Inputs)", desc: "Commit typed numeric values immediately" }
        ]
      },
      {
        title: "History, Locking & Catalog Save",
        items: [
          { keys: "Ctrl + Z", desc: "Undo last CAD action (Move, Resize, Align, Nudge, Spawn, Delete)" },
          { keys: "Ctrl + Y or Ctrl + Shift + Z", desc: "Redo previously undone CAD action" },
          { keys: "Ctrl + 2 or Alt + K", desc: "Lock / Freeze selected elements (prevents click, drag & marquee)" },
          { keys: "Ctrl + Alt + 2 or Alt + Shift + K", desc: "Unlock all locked elements on the stage" },
          { keys: "Delete or Backspace", desc: "Delete selected elements from table stage" },
          { keys: "Ctrl + S", desc: "Save table layout coordinates directly to Supabase Catalog" },
          { keys: "Double-Click Drag Grip (⋮⋮)", desc: "Reset floating toolbar position to top-center" }
        ]
      }
    ];

    let groupsHtml = "";
    shortcutGroups.forEach((grp) => {
      groupsHtml +=
        '<div class="dga_shortcut_group" style="display:flex; flex-direction:column; gap:4px;">' +
          '<div class="dga_shortcut_group_title" style="font-weight:bold; color:#38bdf8; font-size:11px; text-transform:uppercase; letter-spacing:0.5px; border-bottom:1px solid #1e293b; padding-bottom:4px; margin-bottom:2px;">' + grp.title + '</div>';

      grp.items.forEach((item) => {
        const searchText = (grp.title + " " + item.keys + " " + item.desc).toLowerCase();
        groupsHtml +=
          '<div class="dga_shortcut_row" data-search="' + searchText + '" style="display:flex; align-items:flex-start; justify-content:space-between; gap:10px; padding:4px 6px; border-radius:4px; background:rgba(255,255,255,0.02);">' +
            '<kbd style="background:#1e293b; color:#f59e0b; padding:2px 6px; border-radius:4px; font-family:monospace; font-size:11px; border:1px solid #334155; white-space:nowrap; flex-shrink:0;">' + item.keys + '</kbd>' +
            '<span style="color:#cbd5e1; font-size:11px; flex:1; text-align:left; line-height:1.4;">' + item.desc + '</span>' +
          '</div>';
      });

      groupsHtml += '</div>';
    });

    modal.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #1e293b; padding-bottom:10px; margin-bottom:12px; flex-shrink:0;">' +
        '<div style="display:flex; align-items:center; gap:8px;">' +
          '<span style="font-size:16px;">⌨️</span>' +
          '<strong style="color:#38bdf8; font-size:14px; letter-spacing:0.3px;">CAD Shortcuts & Key Reference</strong>' +
        '</div>' +
        '<button id="dga_shortcuts_btn_close" style="background:transparent; border:none; color:#94a3b8; font-size:16px; cursor:pointer; line-height:1; padding:2px 6px;" title="Close (Esc)">✖</button>' +
      '</div>' +
      '<div style="margin-bottom:12px; flex-shrink:0;">' +
        '<input type="text" id="dga_shortcuts_search_input" placeholder="🔍 Filter shortcuts (e.g. align, space, lock, resize, nudge)..." style="width:100%; box-sizing:border-box; background:#161b22; color:#f8fafc; border:1px solid #334155; padding:7px 10px; border-radius:6px; font-size:12px; outline:none;" />' +
      '</div>' +
      '<div id="dga_shortcuts_list_body" style="overflow-y:auto; flex:1; padding-right:4px; display:flex; flex-direction:column; gap:12px; max-height:420px;">' +
        groupsHtml +
      '</div>' +
      '<div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid #1e293b; padding-top:10px; margin-top:12px; flex-shrink:0;">' +
        '<span id="dga_shortcuts_count_label" style="color:#64748b; font-size:11px;">All shortcuts displayed</span>' +
        '<button id="dga_shortcuts_btn_dismiss" style="padding:6px 16px; background:#1e293b; color:#cbd5e1; border:1px solid #475569; border-radius:5px; cursor:pointer; font-size:12px; font-weight:600;">Close</button>' +
      '</div>';

    stageWrapper.appendChild(modal);

    const searchInput = document.getElementById("dga_shortcuts_search_input");
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        filterShortcuts(searchInput.value);
      });
    }

    const btnClose = document.getElementById("dga_shortcuts_btn_close");
    const btnDismiss = document.getElementById("dga_shortcuts_btn_dismiss");
    if (btnClose) btnClose.addEventListener("click", closeShortcutsModal);
    if (btnDismiss) btnDismiss.addEventListener("click", closeShortcutsModal);

    document.addEventListener("pointerdown", function (e) {
      const m = document.getElementById("dga_cad_shortcuts_modal");
      const btn = document.getElementById("dga_cad_btn_shortcuts");
      if (m && !m.classList.contains("dga_hidden") && !m.contains(e.target) && (!btn || !btn.contains(e.target))) {
        closeShortcutsModal();
      }
    });
  }
  //=========This code for "CAD injectShortcutsModalDOM"=========

  //=========This code for "CAD filterShortcuts"=========
  function filterShortcuts(query) {
    const q = (query || "").trim().toLowerCase();
    const groups = document.querySelectorAll(".dga_shortcut_group");
    const countLabel = document.getElementById("dga_shortcuts_count_label");
    let matchCount = 0;

    groups.forEach((grp) => {
      const rows = grp.querySelectorAll(".dga_shortcut_row");
      let groupHasVisible = false;

      rows.forEach((row) => {
        const data = row.getAttribute("data-search") || "";
        const matches = !q || data.includes(q);
        row.style.display = matches ? "flex" : "none";
        if (matches) {
          groupHasVisible = true;
          matchCount++;
        }
      });

      grp.style.display = groupHasVisible ? "flex" : "none";
    });

    if (countLabel) {
      if (!q) {
        countLabel.textContent = "All shortcuts displayed";
      } else if (matchCount === 0) {
        countLabel.textContent = "No matching shortcuts found";
      } else {
        countLabel.textContent = matchCount + " shortcut" + (matchCount > 1 ? "s" : "") + " found";
      }
    }
  }
  //=========This code for "CAD filterShortcuts"=========

  //=========This code for "CAD openShortcutsModal"=========
  function openShortcutsModal() {
    const modal = document.getElementById("dga_cad_shortcuts_modal");
    if (!modal) return;
    modal.classList.remove("dga_hidden");

    const btnShortcuts = document.getElementById("dga_cad_btn_shortcuts");
    if (btnShortcuts) btnShortcuts.classList.add("dga_cad_btn_active");

    const searchInput = document.getElementById("dga_shortcuts_search_input");
    if (searchInput) {
      searchInput.value = "";
      filterShortcuts("");
      setTimeout(() => searchInput.focus(), 50);
    }
  }
  //=========This code for "CAD openShortcutsModal"=========

  //=========This code for "CAD closeShortcutsModal"=========
  function closeShortcutsModal() {
    const modal = document.getElementById("dga_cad_shortcuts_modal");
    if (modal) modal.classList.add("dga_hidden");

    const btnShortcuts = document.getElementById("dga_cad_btn_shortcuts");
    if (btnShortcuts) btnShortcuts.classList.remove("dga_cad_btn_active");
  }
  //=========This code for "CAD closeShortcutsModal"=========

  //=========This code for "CAD toggleShortcutsModal"=========
  function toggleShortcutsModal() {
    const modal = document.getElementById("dga_cad_shortcuts_modal");
    if (!modal) return;
    if (modal.classList.contains("dga_hidden")) {
      openShortcutsModal();
    } else {
      closeShortcutsModal();
    }
  }
  //=========This code for "CAD toggleShortcutsModal"=========

  //=========This code for "Table Surface & Atmosphere Inspector Modal (Size, Shape, Background, Area FX)"=========
  //=========This code for "Live table surface preview and pattern configuration"=========
  let surfaceDraft=null, initialSurfaceSnapshot=null, initialSurfaceBounds=null, surfaceCommitted=false;
  //=========This code for "Live table surface preview and pattern configuration"=========
  function injectTableSurfaceModalDOM(){
    if(document.getElementById("dga_cad_table_surface_modal"))return;const stage=document.getElementById("dga_table_stage_wrapper");if(!stage)return;
    const modal=document.createElement("div");modal.id="dga_cad_table_surface_modal";modal.className="dga_hidden";modal.setAttribute("role","dialog");modal.setAttribute("aria-label","Table Surface and Atmosphere");modal.setAttribute("aria-modal","true");modal.style.cssText="position:absolute;z-index:9900;top:50%;left:50%;transform:translate(-50%,-50%);background:#0b0f19;border:1px solid #38bdf8;border-radius:8px;width:min(660px,95vw);max-height:85%;overflow:auto;box-sizing:border-box;padding:16px;color:#f8fafc;font:12px Segoe UI,sans-serif;box-shadow:0 12px 36px #000d";
    modal.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center"><strong>🌍 Table Surface &amp; Atmosphere</strong><button type="button" class="dga_cad_fx_btn" id="dga_surface_close">✖</button></div>
      <!-- //=========This code for "Compact single-line Table Surface layout with horizontal numeric scrubbers"========= -->
      <div style="display:grid;grid-template-columns:1fr 1fr 1.25fr;gap:6px;margin-top:10px"><label>Width (px)<input class="dga_cad_prop_input" type="text" inputmode="decimal" data-min="800" data-max="8000" data-step="10" id="dga_surface_width"></label><label>Height (px)<input class="dga_cad_prop_input" type="text" inputmode="decimal" data-min="600" data-max="8000" data-step="10" id="dga_surface_height"></label><label>Table Shape<select class="dga_cad_prop_input" id="dga_surface_shape"><option value="rect">Rectangle</option><option value="rounded_rect">Rounded Rectangle</option><option value="circle">Circle</option><option value="hex">Hexagon</option><option value="octagon">Octagon</option><option value="polygon">Custom Polygon</option></select></label></div>
      <div id="dga_surface_radius_row"><label>Corner Radius (px) <input class="dga_cad_prop_input" type="text" inputmode="decimal" data-min="0" data-step="2" id="dga_surface_radius"></label></div>
      <div id="dga_surface_polygon_row" style="display:grid;grid-template-columns:1fr 1fr 2fr;gap:6px"><label>Polygon Sides (3–24)<input class="dga_cad_prop_input" type="text" inputmode="decimal" data-min="3" data-max="24" data-step="1" id="dga_surface_sides"></label><label>Angle (°)<input class="dga_cad_prop_input" type="text" inputmode="decimal" data-step="1" id="dga_surface_angle"></label><label>Custom Polygon Points (%)<input class="dga_cad_prop_input" type="text" id="dga_surface_points" placeholder="50% 0%, 100% 100%, 0% 100%"></label></div>
      <div style="display:grid;grid-template-columns:1.25fr .7fr 1.15fr .9fr;gap:6px;margin-top:8px"><label>Base Color<span style="display:flex;gap:3px;min-width:0"><input class="dga_cad_prop_input" id="dga_surface_color" type="text"><input type="color" id="dga_surface_swatch" aria-label="Base color swatch" style="width:30px;height:30px;flex:0 0 30px;padding:1px"></span></label><label>Border Width<input class="dga_cad_prop_input" id="dga_surface_border_width" type="text" inputmode="decimal" data-min="0" data-step="1"></label><label>Border Color<span style="display:flex;gap:3px;min-width:0"><input class="dga_cad_prop_input" id="dga_surface_border_color" type="text"><input type="color" id="dga_surface_border_swatch" aria-label="Border color swatch" style="width:30px;height:30px;flex:0 0 30px;padding:1px"></span></label><label>Image Fit<select class="dga_cad_prop_input" id="dga_surface_fit"><option value="cover">Cover</option><option value="contain">Contain</option><option value="stretch">Stretch 100%</option><option value="tile">Repeat Tile</option></select></label></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px"><label style="min-width:0">Base Pattern<span style="display:flex;align-items:center;gap:3px;min-width:0"><select class="dga_cad_prop_input" id="dga_surface_pattern"></select><canvas id="dga_surface_pattern_swatch" width="30" height="30" style="border:1px solid #334155;border-radius:4px;flex:0 0 30px"></canvas><button type="button" class="dga_cad_fx_btn" id="dga_surface_pattern_cfg" title="Configure Pattern">⚙️</button></span></label><label style="min-width:0">Background Image URL<span style="display:flex;gap:3px;min-width:0"><input class="dga_cad_prop_input" id="dga_surface_image" type="text"><button class="dga_cad_fx_btn" type="button" id="dga_surface_pick" title="Pick Image">🖼️</button></span></label></div><div id="dga_surface_picker" class="dga_hidden" style="max-height:150px;overflow:auto;border:1px solid #334155;padding:6px"></div>
      <!-- //=========This code for "Compact single-line Table Surface layout with horizontal numeric scrubbers"========= -->
      <h4>Layered Table Effects &amp; Animations</h4><div style="display:flex;gap:5px;flex-wrap:wrap"><button class="dga_cad_fx_btn" type="button" id="dga_surface_add_weather">+ 🌦️ Weather</button><button class="dga_cad_fx_btn" type="button" id="dga_surface_add_light">+ ⚡ Light</button><button class="dga_cad_fx_btn" type="button" id="dga_surface_add_animation">+ 🎬 Animation</button></div><div id="dga_surface_layers" style="display:grid;gap:6px;max-height:230px;overflow:auto;margin:8px 0"></div>
      <div style="display:flex;justify-content:flex-end;gap:8px"><button class="dga_cad_fx_btn" type="button" id="dga_surface_cancel">Cancel</button><button class="dga_cad_fx_btn" type="button" id="dga_surface_apply">Apply to Table</button></div>`;stage.appendChild(modal);
    const by=id=>document.getElementById("dga_surface_"+id);
    //=========This code for "Live table surface preview and pattern configuration"=========
    const pattern=by("pattern");pattern.replaceChildren();[["","None"],...(window.DGA_FXEngine?.getPatternPresets?.()||[]).map(p=>[p.id,p.label])].forEach(([value,label])=>{const o=document.createElement("option");o.value=value;o.textContent=label;pattern.appendChild(o);});
    by("pattern").onchange=()=>{if(!surfaceDraft)return;surfaceDraft.base_pattern=pattern.value;surfaceDraft.base_pattern_config={...(window.DGA_FXEngine?.getPatternDefinition?.(pattern.value)?.defaults||{})};paintSurfacePatternSwatch();applyLiveSurfacePreview();};
    by("pattern_cfg").onclick=()=>{if(!surfaceDraft?.base_pattern)return;const layer={pattern:surfaceDraft.base_pattern,pattern_config:structuredClone(surfaceDraft.base_pattern_config||{})};window.DGA_ForgerSharedDialogs?.openPatternStudio?.({layer,onPreview:updated=>{if(!surfaceDraft)return;surfaceDraft.base_pattern=updated.pattern;surfaceDraft.base_pattern_config=updated.pattern_config;paintSurfacePatternSwatch();applyLiveSurfacePreview();},onApply:updated=>{if(!surfaceDraft)return;surfaceDraft.base_pattern=updated.pattern;surfaceDraft.base_pattern_config=updated.pattern_config;paintSurfacePatternSwatch();applyLiveSurfacePreview();}});};
    ["width","height","shape","radius","sides","angle","points","color","swatch","border_width","border_color","image","fit"].forEach(name=>{by(name).addEventListener("input",applyLiveSurfacePreview);by(name).addEventListener("change",applyLiveSurfacePreview);});
    //=========This code for "Live table surface preview and pattern configuration"=========
    //=========This code for "Compact single-line Table Surface layout with horizontal numeric scrubbers"=========
    ["width","height","radius","sides","angle","border_width"].forEach(name=>bindNumericWheel(by(name),()=>by(name).dispatchEvent(new Event("input",{bubbles:true})),Number.isFinite(Number(by(name).dataset.min)) && by(name).dataset.min!==undefined?Number(by(name).dataset.min):undefined));
    by("border_color").addEventListener("input",()=>{if(/^#[0-9a-f]{6}$/i.test(by("border_color").value))by("border_swatch").value=by("border_color").value;});
    by("border_swatch").addEventListener("input",()=>{by("border_color").value=by("border_swatch").value;applyLiveSurfacePreview();});
    //=========This code for "Compact single-line Table Surface layout with horizontal numeric scrubbers"=========
    const showShape=()=>{by("radius_row").style.display=by("shape").value==="rounded_rect"?"block":"none";by("polygon_row").style.display=by("shape").value==="polygon"?"grid":"none";};by("shape").addEventListener("change",showShape);
    by("color").addEventListener("input",()=>{if(/^#[0-9a-f]{6}$/i.test(by("color").value))by("swatch").value=by("color").value;});by("swatch").addEventListener("input",()=>{by("color").value=by("swatch").value;applyLiveSurfacePreview();});
    by("close").onclick=closeTableSurfaceModal;by("cancel").onclick=closeTableSurfaceModal;
    ["weather","light","animation"].forEach(type=>{by("add_"+type).onclick=()=>{surfaceDraft.fx_layers.push(type==="animation"?{type:"animation",animation:"float",scope:"full"}:{type,preset:(type==="weather"?window.DGA_FXEngine?.getWeatherPresets?.():window.DGA_FXEngine?.getLightPresets?.())?.[0]?.id,scope:"full"});renderSurfaceLayers();applyLiveSurfacePreview();};});
    by("pick").onclick=async()=>{const picker=by("picker");picker.classList.remove("dga_hidden");picker.textContent="Loading images…";const gameId=window.DGA_Loader?.getCurrentGame?.()?.game_id,client=window.DGA_Supabase?.getClient?.();if(!gameId||!client||window.DGA_Supabase?.isOfflineDemo?.()){picker.textContent="Online game storage is unavailable.";return;}try{const storage=client.storage.from("dga_assets"),folders=["maps_and_tiles","covers","templates","card_art"],results=await Promise.all(folders.map(async folder=>{const path="dga_games/"+gameId+"/"+folder,{data,error}=await storage.list(path,{limit:1000,sortBy:{column:"name",order:"asc"}});if(error)throw error;return (data||[]).filter(file=>file.id && /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name)).map(file=>({name:folder+"/"+file.name,url:storage.getPublicUrl(path+"/"+file.name).data.publicUrl}));}));if(gameId!==window.DGA_Loader?.getCurrentGame?.()?.game_id)return;picker.replaceChildren();results.flat().forEach(file=>{const b=document.createElement("button");b.type="button";b.className="dga_cad_fx_btn";b.textContent=file.name;b.onclick=()=>{by("image").value=file.url;picker.classList.add("dga_hidden");applyLiveSurfacePreview();};picker.appendChild(b);});if(!picker.children.length)picker.textContent="No images found.";}catch(error){picker.textContent="Could not load images.";console.warn("[DGA] Surface image picker:",error);}};
    //=========This code for "Live table surface preview and pattern configuration"=========
    by("apply").onclick=()=>{if(!surfaceDraft)return;applyLiveSurfacePreview();surfaceCommitted=true;callbacks?.pushHistoryStep?.("Edit Table Surface");closeTableSurfaceModal();};
    //=========This code for "Live table surface preview and pattern configuration"=========
  }
  //=========This code for "Live table surface preview and pattern configuration"=========
  function paintSurfacePatternSwatch(){const canvas=document.getElementById("dga_surface_pattern_swatch");if(!canvas)return;const ctx=canvas.getContext("2d");ctx.clearRect(0,0,30,30);if(surfaceDraft?.bg_color && surfaceDraft.bg_color!=="transparent"){ctx.fillStyle=surfaceDraft.bg_color;ctx.fillRect(0,0,30,30);}if(surfaceDraft?.base_pattern)window.DGA_FXEngine?.renderPattern?.(ctx,30,30,surfaceDraft.base_pattern,surfaceDraft.base_pattern_config||{});const button=document.getElementById("dga_surface_pattern_cfg");if(button)button.disabled=!surfaceDraft?.base_pattern;}
  function applyLiveSurfacePreview(){if(!surfaceDraft)return;const by=id=>document.getElementById("dga_surface_"+id);Object.assign(surfaceDraft,{width:Number(by("width").value),height:Number(by("height").value),shape:by("shape").value,border_radius:Number(by("radius").value),sides:Number(by("sides").value),shape_angle:Number(by("angle").value),custom_points:by("points").value.trim(),bg_color:by("color").value.trim(),border_width:Number(by("border_width").value),border_color:by("border_color").value.trim(),bg_image_url:by("image").value.trim(),image_fit:by("fit").value});window.DGA_TableViewport?.applyTableSurfaceConfig?.(surfaceDraft);paintSurfacePatternSwatch();}
  //=========This code for "Live table surface preview and pattern configuration"=========
  function renderSurfaceLayers(){
    const host=document.getElementById("dga_surface_layers");if(!host || !surfaceDraft)return;host.replaceChildren();
    surfaceDraft.fx_layers.forEach((layer,index)=>{const row=document.createElement("div");row.style.cssText="border:1px solid #334155;border-radius:6px;padding:6px;display:grid;gap:5px";const top=document.createElement("div");top.style.cssText="display:flex;gap:5px;align-items:center;flex-wrap:wrap";const label=document.createElement("strong");label.textContent=(index+1)+". "+(layer.type||"effect")+(layer.preset?" — "+layer.preset:"");top.appendChild(label);
      const scope=document.createElement("select");scope.className="dga_cad_prop_input";scope.innerHTML='<option value="full">Full Table</option><option value="area">Specific Area</option>';scope.value=layer.scope==="area"?"area":"full";scope.onchange=()=>{layer.scope=scope.value;renderSurfaceLayers();applyLiveSurfacePreview();};top.appendChild(scope);
      const edit=document.createElement("button");edit.type="button";edit.className="dga_cad_fx_btn";edit.textContent="⚙️ Edit";edit.onclick=()=>{const target={layer:structuredClone(layer),titleSuffix:"Table "+(layer.type||"effect"),onUpdate:updated=>{if(!surfaceDraft || !surfaceDraft.fx_layers.includes(layer))return;Object.assign(layer,updated);renderSurfaceLayers();applyLiveSurfacePreview();}};const dialogs=window.DGA_ForgerSharedDialogs;const ok=layer.type==="animation"?dialogs?.openAnimationStudio?.(target):dialogs?.openFxStudio?.(target);if(!ok)console.warn("[DGA] Effect editor unavailable");};top.appendChild(edit);
      const remove=document.createElement("button");remove.type="button";remove.className="dga_cad_fx_btn dga_cad_fx_clear";remove.textContent="🗑️";remove.setAttribute("aria-label","Remove effect");remove.onclick=()=>{surfaceDraft.fx_layers.splice(index,1);renderSurfaceLayers();applyLiveSurfacePreview();};top.appendChild(remove);row.appendChild(top);
      //=========This code for "Visible fill for animation-only surface layers"=========
      if(layer.type==="animation"){const label=document.createElement("label"),input=document.createElement("input");label.textContent="Animation fill color ";input.className="dga_cad_prop_input";input.type="text";input.placeholder="e.g. rgba(56,189,248,.2)";input.value=layer.fill_color || "";input.oninput=()=>{layer.fill_color=input.value;applyLiveSurfacePreview();};label.appendChild(input);row.appendChild(label);}
      //=========This code for "Visible fill for animation-only surface layers"=========
      if(layer.scope==="area"){const coords=document.createElement("div");coords.style.cssText="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px";[["x",0],["y",0],["width",400],["height",300]].forEach(([key,def])=>{const label=document.createElement("label");label.textContent=key.toUpperCase()+" ";const input=document.createElement("input");input.type="text";input.inputMode="decimal";input.dataset.step="5";input.className="dga_cad_prop_input";input.style.width="100%";input.value=layer[key]??def;input.oninput=()=>{layer[key]=Number(input.value);applyLiveSurfacePreview();};label.appendChild(input);coords.appendChild(label);});row.appendChild(coords);}host.appendChild(row);
    });
  }
  function openTableSurfaceModal(){
    injectTableSurfaceModalDOM();const modal=document.getElementById("dga_cad_table_surface_modal");if(!modal)return;const bounds=window.DGA_TableViewport?.getTableBounds?.()||{width:2400,height:1600};initialSurfaceSnapshot=window.DGA_TableViewport?.getTableSurfaceConfig?.() || null;initialSurfaceBounds={...bounds};surfaceCommitted=false;surfaceDraft=initialSurfaceSnapshot?structuredClone(initialSurfaceSnapshot):{};surfaceDraft.fx_layers=Array.isArray(surfaceDraft.fx_layers)?surfaceDraft.fx_layers:[];
    const by=id=>document.getElementById("dga_surface_"+id);const values={width:surfaceDraft.width??bounds.width,height:surfaceDraft.height??bounds.height,shape:surfaceDraft.shape||"rect",radius:surfaceDraft.border_radius??24,sides:surfaceDraft.sides??6,angle:surfaceDraft.shape_angle??0,points:surfaceDraft.custom_points||"",color:surfaceDraft.bg_color||"transparent",border_width:surfaceDraft.border_width??0,border_color:surfaceDraft.border_color||"#334155",image:surfaceDraft.bg_image_url||"",fit:surfaceDraft.image_fit||"cover",pattern:surfaceDraft.base_pattern||""};Object.entries(values).forEach(([key,value])=>by(key).value=value);by("swatch").value=/^#[0-9a-f]{6}$/i.test(values.color)?values.color:"#000000";by("border_swatch").value=/^#[0-9a-f]{6}$/i.test(values.border_color)?values.border_color:"#334155";by("picker").classList.add("dga_hidden");by("shape").dispatchEvent(new Event("change"));paintSurfacePatternSwatch();renderSurfaceLayers();modal.classList.remove("dga_hidden");
  }
  //=========This code for "Live table surface preview and pattern configuration"=========
  function closeTableSurfaceModal(){
    if(surfaceDraft && !surfaceCommitted){window.DGA_TableViewport?.applyTableSurfaceConfig?.(initialSurfaceSnapshot || null);if(initialSurfaceBounds)window.DGA_TableViewport?.applyTableBounds?.(initialSurfaceBounds.width,initialSurfaceBounds.height);}
    document.getElementById("dga_cad_table_surface_modal")?.classList.add("dga_hidden");surfaceDraft=null;initialSurfaceSnapshot=null;initialSurfaceBounds=null;surfaceCommitted=false;
  }
  //=========This code for "Live table surface preview and pattern configuration"=========
  //=========This code for "Table Surface & Atmosphere Inspector Modal (Size, Shape, Background, Area FX)"=========

  //=========This code for "CAD modal public API"=========
  return { injectTableSurfaceModalDOM, openTableSurfaceModal, closeTableSurfaceModal, init, bindNumericWheel, injectElementInspectorDOM, openElementInspectorModal, closeElementInspectorModal, injectShortcutsModalDOM, openShortcutsModal, closeShortcutsModal, toggleShortcutsModal };
  //=========This code for "CAD modal public API"=========
})();
