//=========This code for "CAD rotation compensated coordinate helpers"=========
window.DGA_CADSelection = (function () {
  "use strict";
  //=========This code for "CAD selectable components excluding forged sockets"=========
  const DGA_CAD_SELECTABLE_SELECTOR = ".dga_deck_pile:not(.dga_forged_socket), .dga_token_pool:not(.dga_forged_socket), .dga_playmat_container:not(.dga_forged_socket), .dga_slot_zone:not(.dga_forged_socket), .dga_cad_spawned:not(.dga_forged_socket), .dga_cad_fx_zone:not(.dga_forged_socket), [data-dga-role]:not(.dga_forged_socket)";
  //=========This code for "CAD selectable components excluding forged sockets"=========
  let state=null,callbacks=null;
  function init(sharedState,sharedCallbacks){state=sharedState;callbacks=sharedCallbacks;}
  //=========This code for "Screen HUD coordinate and bounds helpers"=========
  function activeContainer(){return document.getElementById(state?.editLayer==="hud"?"dga_hud_screen_layer":"dga_table_canvas_world");}
  function getTableCanvasScale(){return state?.editLayer==="hud"?1:window.DGA_TableCamera?.getTableCanvasScale?.() || 1;}
  function screenDeltaToWorldDelta(dx,dy){return state?.editLayer==="hud"?{x:dx,y:dy}:window.DGA_TableCamera?.screenDeltaToWorldDelta?.(dx,dy) || {x:dx/getTableCanvasScale(),y:dy/getTableCanvasScale()};}
  //=========This code for "Convert screen points using current table bounds"=========
  function screenPointToWorldPoint(clientX,clientY){if(state?.editLayer==="hud"){const hud=activeContainer();if(!hud)return null;const rect=hud.getBoundingClientRect();return {x:clientX-rect.left,y:clientY-rect.top};}const world=document.getElementById("dga_table_canvas_world");if(!world)return null;const rect=world.getBoundingClientRect(),delta=screenDeltaToWorldDelta(clientX-(rect.left+rect.width/2),clientY-(rect.top+rect.height/2)),bounds=window.DGA_TableViewport?.getTableBounds?.() || {width:world.offsetWidth || 2400,height:world.offsetHeight || 1600};return {x:bounds.width/2+delta.x,y:bounds.height/2+delta.y};}
  //=========This code for "Convert screen points using current table bounds"=========
  function getViewportCenterWorldCoords(){if(state?.editLayer==="hud"){const hud=activeContainer();if(!hud)return null;return {x:Math.round((hud.clientWidth || window.innerWidth)/2),y:Math.round((hud.clientHeight || window.innerHeight)/2)};}const viewport=document.getElementById("dga_table_viewport");if(!viewport)return null;const rect=viewport.getBoundingClientRect();return screenPointToWorldPoint(rect.left+rect.width/2,rect.top+rect.height/2);}
  //=========This code for "CAD bounds parent-chain fallback"=========
  function getElementWorldBounds(element){const hud=document.getElementById("dga_hud_screen_layer"),world=document.getElementById("dga_table_canvas_world"),root=hud?.contains(element)?hud:world,empty={left:0,top:0,width:0,height:0};if(!root || !element || !root.contains(element))return empty;let x=0,y=0,node=element;while(node && node!==root){x+=node.offsetLeft || 0;y+=node.offsetTop || 0;const next=node.offsetParent;node=next && (next===root || root.contains(next))?next:node.parentElement;}if(node!==root)return empty;return {left:x,top:y,width:element.offsetWidth,height:element.offsetHeight};}
  //=========This code for "Screen HUD coordinate and bounds helpers"=========
  //=========This code for "CAD bounds parent-chain fallback"=========

  //=========This code for "Treat CAD groups as single rigid entities during selection, alignment, distribution, and cloning"=========
  function expandGroupedElements(elements) {
    if (!window.DGA_Grouping || !Array.isArray(elements) || !elements.length) return elements || [];
    const all = Array.from((activeContainer() || document).querySelectorAll(DGA_CAD_SELECTABLE_SELECTOR))
      .filter((el) => !el.classList.contains("dga_cad_locked"));
    const items = all.map((el) => ({ el, group_id: el.dataset.dgaGroupId }));
    const indexes = elements.map((el) => all.indexOf(el)).filter((i) => i >= 0);
    return window.DGA_Grouping.expand({ items }, indexes).map((i) => all[i]);
  }

  function getSelectionUnits(elements) {
    const units = [];
    const byGroup = new Map();
    (elements || []).forEach((el) => {
      if (!el) return;
      const gid = el.dataset.dgaGroupId;
      if (gid) {
        let unit = byGroup.get(gid);
        if (!unit) {
          unit = [];
          byGroup.set(gid, unit);
          units.push(unit);
        }
        unit.push(el);
      } else {
        units.push([el]);
      }
    });
    return units;
  }

  function getUnitBounds(unit) {
    const rects = unit.map(getElementWorldBounds);
    const left = Math.min(...rects.map((r) => r.left));
    const top = Math.min(...rects.map((r) => r.top));
    const right = Math.max(...rects.map((r) => r.left + r.width));
    const bottom = Math.max(...rects.map((r) => r.top + r.height));
    const width = right - left;
    const height = bottom - top;
    return { left, top, right, bottom, width, height, centerX: left + width / 2, centerY: top + height / 2 };
  }

  function getRootMoveElements(elements) {
    const root = activeContainer() || document.getElementById("dga_table_canvas_world");
    return elements.filter((el) => {
      let p = el.parentElement;
      while (p && p !== root) {
        if (elements.includes(p)) return false;
        p = p.parentElement;
      }
      return true;
    });
  }

  function shiftUnit(unit, dx, dy) {
    const rdx = Math.round(dx || 0);
    const rdy = Math.round(dy || 0);
    if (!rdx && !rdy) return;
    getRootMoveElements(unit).forEach((el) => {
      const localX = Number.parseFloat(el.style.left);
      const localY = Number.parseFloat(el.style.top);
      if (rdx) el.style.left = Math.round((Number.isFinite(localX) ? localX : (el.offsetLeft || 0)) + rdx) + "px";
      if (rdy) el.style.top = Math.round((Number.isFinite(localY) ? localY : (el.offsetTop || 0)) + rdy) + "px";
    });
  }

  function scaleUnitToSize(unit, targetW, targetH) {
    if (unit.length === 1) {
      const el = unit[0];
      if (targetW !== null) el.style.width = Math.max(20, Math.round(targetW)) + "px";
      if (targetH !== null) el.style.height = Math.max(20, Math.round(targetH)) + "px";
      return;
    }
    const box = getUnitBounds(unit);
    const scaleX = (targetW !== null && box.width > 0) ? Math.max(20, targetW) / box.width : 1;
    const scaleY = (targetH !== null && box.height > 0) ? Math.max(20, targetH) / box.height : 1;
    getRootMoveElements(unit).forEach((el) => {
      const eb = getElementWorldBounds(el);
      const localL = Number.isFinite(parseFloat(el.style.left)) ? parseFloat(el.style.left) : (el.offsetLeft || 0);
      const localT = Number.isFinite(parseFloat(el.style.top)) ? parseFloat(el.style.top) : (el.offsetTop || 0);
      const curW = parseFloat(el.style.width) || el.offsetWidth || 20;
      const curH = parseFloat(el.style.height) || el.offsetHeight || 20;
      if (targetW !== null) {
        const nextWorldL = box.left + (eb.left - box.left) * scaleX;
        el.style.left = Math.round(localL + (nextWorldL - eb.left)) + "px";
        el.style.width = Math.max(20, Math.round(curW * scaleX)) + "px";
      }
      if (targetH !== null) {
        const nextWorldT = box.top + (eb.top - box.top) * scaleY;
        el.style.top = Math.round(localT + (nextWorldT - eb.top)) + "px";
        el.style.height = Math.max(20, Math.round(curH * scaleY)) + "px";
      }
    });
  }
  //=========This code for "Treat CAD groups as single rigid entities during selection, alignment, distribution, and cloning"=========

  //=========This code for "CAD selection and transform interactions"=========
  function bindCanvasWorldCADInteractions() {
    const world = document.getElementById("dga_table_canvas_world");
    if (!world) return;

    world.addEventListener("pointerdown", function (e) {
      //=========This code for "Bind CAD pointer and double-click interactions on Screen HUD layer"=========
      if(state.editLayer==="hud")return;
      //=========This code for "Bind CAD pointer and double-click interactions on Screen HUD layer"=========
      //=========This code for "Canvas World Stage Focus Auto-Blur on Pointerdown"=========
      if (document.activeElement && (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA")) {
        document.activeElement.blur();
      }
      if (!state.active || state.currentTool !== "select") return;
      if (e.target.closest("#dga_cad_handles_layer") || e.target.closest("#dga_cad_floating_toolbar")) return;

      const targetElement = e.target.closest(DGA_CAD_SELECTABLE_SELECTOR);

      if (targetElement) {
        if (targetElement.classList.contains("dga_cad_locked")) return;
        e.stopPropagation();
        handleElementPointerDown(e, targetElement);
      } else {
        handleMarqueePointerDown(e);
      }
    });

    window.addEventListener("pointerdown", function (e) {
      state.lastPointerX = e.clientX;
      state.lastPointerY = e.clientY;
    }, true);

    window.addEventListener("pointermove", function (e) {
      state.lastPointerX = e.clientX;
      state.lastPointerY = e.clientY;
      if (!state.active) return;
      if (state.dragState) handleDragMove(e);
      if (state.resizeState) handleResizeMove(e);
      if (state.marqueeState) handleMarqueeMove(e);
    });

    window.addEventListener("pointerup", function (e) {
      if (!state.active) return;
      if (state.dragState) handleDragEnd(e);
      if (state.resizeState) handleResizeEnd(e);
      if (state.marqueeState) handleMarqueeEnd(e);
    });

    //=========This code for "Element Double-Click Inspector Launcher Listener"=========
    world.addEventListener("dblclick", function (e) {
      //=========This code for "Bind CAD pointer and double-click interactions on Screen HUD layer"=========
      if (!state.active || state.editLayer==="hud") return;
      //=========This code for "Bind CAD pointer and double-click interactions on Screen HUD layer"=========
      const targetElement = e.target.closest(DGA_CAD_SELECTABLE_SELECTOR);
      if (targetElement) {
        e.stopPropagation();
        //=========This code for "Double-click table FX zone to edit its preset parameters"=========
        if(targetElement.classList.contains("dga_cad_fx_zone")){
          const cfg=window.DGA_TableViewport?.getTableSurfaceConfig?.(),index=Number(targetElement.dataset.dgaSurfaceFxIndex),layer=Number.isInteger(index)?cfg?.fx_layers?.[index]:null;
          if(!layer){callbacks?.openTableSurfaceModal?.();return;}
          const target={layer:structuredClone(layer),titleSuffix:"Table "+(layer.type||"effect"),onUpdate:updated=>{const current=window.DGA_TableViewport?.getTableSurfaceConfig?.();if(!current?.fx_layers?.[index])return;current.fx_layers[index]=updated;window.DGA_TableViewport?.applyTableSurfaceConfig?.(current);state.selectedElements=[];state.keyObject=null;updateSelectionVisuals();callbacks?.pushHistoryStep?.("Edit Table FX");}};
          const dialogs=window.DGA_ForgerSharedDialogs,opened=layer.type==="animation"?dialogs?.openAnimationStudio?.(target):dialogs?.openFxStudio?.(target);if(!opened)callbacks?.openTableSurfaceModal?.();
        }else callbacks?.openElementInspectorModal?.(targetElement);
        //=========This code for "Double-click table FX zone to edit its preset parameters"=========
      } else if (!e.target.closest("#dga_cad_floating_toolbar, #dga_cad_table_surface_modal, #dga_cad_element_inspector_modal, #dga_cad_shortcuts_modal")) {
        //=========This code for "Open Table Surface Inspector on empty table double-click"=========
        e.stopPropagation(); callbacks?.openTableSurfaceModal?.();
        //=========This code for "Open Table Surface Inspector on empty table double-click"=========
      }
    });
    //=========This code for "Bind CAD pointer and double-click interactions on Screen HUD layer"=========
    const hudLayer=document.getElementById("dga_hud_screen_layer");
    hudLayer?.addEventListener("pointerdown",e=>{if(!state.active || state.currentTool!=="select" || state.editLayer!=="hud" || e.target.closest("#dga_cad_handles_layer,#dga_cad_floating_toolbar"))return;const target=e.target.closest(DGA_CAD_SELECTABLE_SELECTOR);if(target && hudLayer.contains(target)){if(target.classList.contains("dga_cad_locked"))return;e.stopPropagation();handleElementPointerDown(e,target);}else{e.stopPropagation();handleMarqueePointerDown(e);}});
    hudLayer?.addEventListener("dblclick",e=>{if(!state.active || state.editLayer!=="hud")return;const target=e.target.closest(DGA_CAD_SELECTABLE_SELECTOR);if(target && hudLayer.contains(target)){e.stopPropagation();callbacks?.openElementInspectorModal?.(target);}});
    //=========This code for "Bind CAD pointer and double-click interactions on Screen HUD layer"=========
  }

  function handleElementPointerDown(e, element) {
    const isShift = e.shiftKey;
    const isAlt = e.altKey;
    const isAlreadySelected = state.selectedElements.includes(element);
    const deferShiftDeselect = isShift && isAlreadySelected;

    if (isShift) {
      if (!isAlreadySelected) {
        state.selectedElements.push(element);
        state.keyObject = element;
      }
    } else {
      if (isAlreadySelected && state.selectedElements.length > 1) {
        state.keyObject = element;
      } else if (!isAlreadySelected) {
        state.selectedElements = [element];
        state.keyObject = element;
      }
    }

    //=========This code for "CAD multi-element grouping via DGA_Grouping"=========
    if (!deferShiftDeselect && element.dataset.dgaGroupId && window.DGA_Grouping) {
      state.selectedElements = expandGroupedElements(state.selectedElements);
    }
    //=========This code for "CAD multi-element grouping via DGA_Grouping"=========
    if (isAlt) {
      cloneSelectedElements();
    }

    updateSelectionVisuals();
    initDragState(e);
    state.dragState.pendingShiftDeselect = deferShiftDeselect ? element : null;
  }

  function initDragState(e) {
    const scale = getTableCanvasScale();
    const movableElements = getRootMoveElements(state.selectedElements);

    state.dragState = {
      startX: e.clientX,
      startY: e.clientY,
      scale: scale,
      hasMoved: false,
      initialPositions: movableElements.map((el) => ({
        element: el,
        left: Number.isFinite(parseFloat(el.style.left)) ? parseFloat(el.style.left) : (el.offsetLeft || 0),
        top: Number.isFinite(parseFloat(el.style.top)) ? parseFloat(el.style.top) : (el.offsetTop || 0)
      }))
    };
  }

  function handleDragMove(e) {
    if (!state.dragState) return;
    const worldDelta = screenDeltaToWorldDelta(e.clientX - state.dragState.startX, e.clientY - state.dragState.startY);
    const rawDeltaX = worldDelta.x;
    const rawDeltaY = worldDelta.y;
    if (state.dragState.pendingShiftDeselect && !state.dragState.hasMoved &&
        Math.hypot(e.clientX - state.dragState.startX, e.clientY - state.dragState.startY) < 3) return;
    state.dragState.hasMoved = true;

    //=========This code for "Shift Drag Orthogonal Axis Constraint"=========
    const horizontal = e.shiftKey && Math.abs(rawDeltaX) >= Math.abs(rawDeltaY);
    const vertical = e.shiftKey && !horizontal;
    let constrainedX = horizontal ? rawDeltaX : 0;
    let constrainedY = vertical ? rawDeltaY : 0;
    if (e.shiftKey && state.gridSnapActive && state.gridSize > 0) {
      const anchor = state.dragState.initialPositions.find((pos) => pos.element === state.keyObject) || state.dragState.initialPositions[0];
      if (anchor) {
        if (horizontal) {
          const width = parseFloat(anchor.element.style.width) || anchor.element.offsetWidth || 0;
          const offset = state.gridSnapAnchor === "center" ? width / 2 : 0;
          constrainedX = Math.round((anchor.left + rawDeltaX + offset) / state.gridSize) * state.gridSize - offset - anchor.left;
        } else {
          const height = parseFloat(anchor.element.style.height) || anchor.element.offsetHeight || 0;
          const offset = state.gridSnapAnchor === "center" ? height / 2 : 0;
          constrainedY = Math.round((anchor.top + rawDeltaY + offset) / state.gridSize) * state.gridSize - offset - anchor.top;
        }
      }
    }

    state.dragState.initialPositions.forEach((pos) => {
      if (e.shiftKey) {
        pos.element.style.left = (horizontal ? pos.left + constrainedX : pos.left) + "px";
        pos.element.style.top = (vertical ? pos.top + constrainedY : pos.top) + "px";
        return;
      }
      let targetX = pos.left + rawDeltaX;
      let targetY = pos.top + rawDeltaY;

      //=========This code for "Magnetic Coordinate Snapping by Corner or Center Anchor"=========
      if (state.gridSnapActive && state.gridSize > 0) {
        if (state.gridSnapAnchor === "center") {
          const w = parseFloat(pos.element.style.width) || pos.element.offsetWidth || 0;
          const h = parseFloat(pos.element.style.height) || pos.element.offsetHeight || 0;
          const midX = targetX + w / 2;
          const midY = targetY + h / 2;
          const snappedMidX = Math.round(midX / state.gridSize) * state.gridSize;
          const snappedMidY = Math.round(midY / state.gridSize) * state.gridSize;
          targetX = snappedMidX - w / 2;
          targetY = snappedMidY - h / 2;
        } else {
          targetX = Math.round(targetX / state.gridSize) * state.gridSize;
          targetY = Math.round(targetY / state.gridSize) * state.gridSize;
        }
      }

      pos.element.style.left = Math.round(targetX) + "px";
      pos.element.style.top = Math.round(targetY) + "px";
    });

    updateHandlesPositions();
    callbacks?.updatePropertiesHUD?.();
  }

  function handleDragEnd() {
    if (state.dragState && state.dragState.hasMoved) {
      //=========This code for "Sync table FX zones after drag, resize, or alignment"=========
      state.selectedElements.filter(el=>el.classList.contains("dga_cad_fx_zone")).forEach(el=>window.DGA_TableViewport?.syncSurfaceFxZoneFromNode?.(el));
      //=========This code for "Sync table FX zones after drag, resize, or alignment"=========
      callbacks?.pushHistoryStep?.("Move");
    } else if (state.dragState?.pendingShiftDeselect) {
      const element = state.dragState.pendingShiftDeselect;
      //=========This code for "Treat CAD groups as single rigid entities during selection, alignment, distribution, and cloning"=========
      const gid = element.dataset.dgaGroupId;
      if (gid) {
        state.selectedElements = state.selectedElements.filter((item) => item.dataset.dgaGroupId !== gid);
      } else {
        state.selectedElements = state.selectedElements.filter((item) => item !== element);
      }
      if (!state.selectedElements.includes(state.keyObject)) {
        state.keyObject = state.selectedElements[0] || null;
      }
      //=========This code for "Treat CAD groups as single rigid entities during selection, alignment, distribution, and cloning"=========
      updateSelectionVisuals();
    }
    state.dragState = null;
  }

  function handleMarqueePointerDown(e) {
    if (e.button !== 0) return;
    const point = screenPointToWorldPoint(e.clientX, e.clientY);
    if (!point) return;
    const marqueeBox = document.getElementById("dga_cad_marquee_box");
    const startCanvasX = point.x;
    const startCanvasY = point.y;

    state.marqueeState = {
      startX: startCanvasX,
      startY: startCanvasY
    };

    if (marqueeBox) {
      marqueeBox.style.left = startCanvasX + "px";
      marqueeBox.style.top = startCanvasY + "px";
      marqueeBox.style.width = "0px";
      marqueeBox.style.height = "0px";
      marqueeBox.style.display = "block";
    }

    if (!e.shiftKey) {
      clearSelection();
    }
  }

  function handleMarqueeMove(e) {
    if (!state.marqueeState) return;
    const marqueeBox = document.getElementById("dga_cad_marquee_box");
    const point = screenPointToWorldPoint(e.clientX, e.clientY);
    if (!point) return;
    const currentCanvasX = point.x;
    const currentCanvasY = point.y;

    const left = Math.min(state.marqueeState.startX, currentCanvasX);
    const top = Math.min(state.marqueeState.startY, currentCanvasY);
    const width = Math.abs(currentCanvasX - state.marqueeState.startX);
    const height = Math.abs(currentCanvasY - state.marqueeState.startY);

    if (marqueeBox) {
      marqueeBox.style.left = left + "px";
      marqueeBox.style.top = top + "px";
      marqueeBox.style.width = width + "px";
      marqueeBox.style.height = height + "px";
    }

//=========This code for "Marquee Intersect Resolution Using World Bounds"=========
  //=========This code for "Scope CAD selection to the active layer"=========
    const selectable = (activeContainer() || document).querySelectorAll(DGA_CAD_SELECTABLE_SELECTOR);
  //=========This code for "Scope CAD selection to the active layer"=========
    let touchedGroup = false;
    selectable.forEach((el) => {
      if (el.classList.contains("dga_cad_locked")) return;
      const b = getElementWorldBounds(el);

      const intersects = (left < b.left + b.width && left + width > b.left && top < b.top + b.height && top + height > b.top);
      if (intersects) {
        if (!state.selectedElements.includes(el)) {
          state.selectedElements.push(el);
          if (!state.keyObject) state.keyObject = el;
          if (el.dataset.dgaGroupId) touchedGroup = true;
        }
      }
    });

    if (touchedGroup) {
      state.selectedElements = expandGroupedElements(state.selectedElements);
    }

    updateSelectionVisuals();
  }

  function handleMarqueeEnd() {
    const marqueeBox = document.getElementById("dga_cad_marquee_box");
    if (marqueeBox) marqueeBox.style.display = "none";
    state.marqueeState = null;
  }

  function updateSelectionVisuals() {
    //=========This code for "Green group selection outlines and badges"=========
    document.querySelectorAll(".dga_cad_grouped").forEach(el=>el.classList.remove("dga_cad_grouped"));
  //=========This code for "Scope CAD selection to the active layer"=========
    if(state.active) (activeContainer() || document).querySelectorAll(DGA_CAD_SELECTABLE_SELECTOR).forEach(el=>{if(el.dataset.dgaGroupId)el.classList.add("dga_cad_grouped");});
  //=========This code for "Scope CAD selection to the active layer"=========
    //=========This code for "Green group selection outlines and badges"=========
    document.querySelectorAll(".dga_cad_selected, .dga_cad_key_object").forEach((el) => {
      el.classList.remove("dga_cad_selected", "dga_cad_key_object");
    });

    const units = getSelectionUnits(state.selectedElements);
    const keyUnit = state.keyObject ? (units.find((u) => u.includes(state.keyObject)) || []) : [];

    state.selectedElements.forEach((el) => {
      el.classList.add("dga_cad_selected");
      if (el === state.keyObject || (units.length > 1 && keyUnit.includes(el))) {
        el.classList.add("dga_cad_key_object");
      }
    });

    updateHandlesPositions();
    callbacks?.updatePropertiesHUD?.();
    //=========This code for "Selection Visuals Toolbar Lock State Synchronization"=========
    callbacks?.updateLockToolbarState?.();
  }

  function clearSelection() {
    state.selectedElements = [];
    state.keyObject = null;
    updateSelectionVisuals();
  }

  function updateHandlesPositions() {
    const layer = document.getElementById("dga_cad_handles_layer");
    if (!layer) return;
    layer.innerHTML = "";

    if (state.selectedElements.length === 0) return;

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    state.selectedElements.forEach((el) => {
      const b = getElementWorldBounds(el);
      minX = Math.min(minX, b.left);
      minY = Math.min(minY, b.top);
      maxX = Math.max(maxX, b.left + b.width);
      maxY = Math.max(maxY, b.top + b.height);
    });

    const midX = minX + (maxX - minX) / 2;
    const midY = minY + (maxY - minY) / 2;

    const handlePositions = [
      { name: "nw", x: minX, y: minY },
      { name: "n",  x: midX, y: minY },
      { name: "ne", x: maxX, y: minY },
      { name: "e",  x: maxX, y: midY },
      { name: "se", x: maxX, y: maxY },
      { name: "s",  x: midX, y: maxY },
      { name: "sw", x: minX, y: maxY },
      { name: "w",  x: minX, y: midY }
    ];

    handlePositions.forEach((hp) => {
      const hNode = document.createElement("div");
      hNode.className = "dga_cad_handle handle_" + hp.name;
      hNode.style.left = hp.x + "px";
      hNode.style.top = hp.y + "px";
      hNode.setAttribute("data-handle-direction", hp.name);

      hNode.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        initHandleResize(e, hp.name, { minX, minY, maxX, maxY });
      });

      layer.appendChild(hNode);
    });
    //=========This code for "Render green group badges on CAD handles layer"=========
    const ids=new Set(state.selectedElements.map(el=>el.dataset.dgaGroupId).filter(Boolean));
  //=========This code for "Scope CAD selection to the active layer"=========
    const all=Array.from((activeContainer() || document).querySelectorAll(DGA_CAD_SELECTABLE_SELECTOR));
  //=========This code for "Scope CAD selection to the active layer"=========
    ids.forEach(id=>{const bounds=all.filter(el=>el.dataset.dgaGroupId===id).map(getElementWorldBounds);if(!bounds.length)return;const badge=document.createElement("div");badge.className="dga_cad_group_badge";badge.textContent="◫ "+id;badge.style.left=Math.min(...bounds.map(b=>b.left))+"px";badge.style.top=Math.min(...bounds.map(b=>b.top))+"px";layer.appendChild(badge);});
    //=========This code for "Render green group badges on CAD handles layer"=========
  }

  function initHandleResize(e, direction, bounds) {
    const scale = getTableCanvasScale();
    const boxWidth = Math.max(20, bounds.maxX - bounds.minX);
    const boxHeight = Math.max(20, bounds.maxY - bounds.minY);

    const initialElements = state.selectedElements.map((el) => {
      const b = getElementWorldBounds(el);
      const directChildren = Array.from(el.children).filter((c) =>
        //=========This code for "Keep forged sockets percentage positioned"=========
        !c.classList.contains("dga_forged_socket") && (c.classList.contains("dga_slot_zone") || c.classList.contains("dga_cad_spawned"))
        //=========This code for "Keep forged sockets percentage positioned"=========
      );
      const initialChildren = directChildren.map((child) => ({
        element: child,
        left: parseFloat(child.style.left) || child.offsetLeft || 0,
        top: parseFloat(child.style.top) || child.offsetTop || 0,
        width: parseFloat(child.style.width) || child.offsetWidth || 0,
        height: parseFloat(child.style.height) || child.offsetHeight || 0
      }));

      return {
        element: el,
        initialLeft: parseFloat(el.style.left) || el.offsetLeft || 0,
        initialTop: parseFloat(el.style.top) || el.offsetTop || 0,
        initialWidth: parseFloat(el.style.width) || el.offsetWidth || 50,
        initialHeight: parseFloat(el.style.height) || el.offsetHeight || 50,
        worldLeft: b.left,
        worldTop: b.top,
        worldWidth: b.width,
        worldHeight: b.height,
        initialChildren: initialChildren
      };
    });

    state.resizeState = {
      direction: direction,
      startX: e.clientX,
      startY: e.clientY,
      scale: scale,
      boxLeft: bounds.minX,
      boxTop: bounds.minY,
      boxWidth: boxWidth,
      boxHeight: boxHeight,
      aspectRatio: boxWidth / (boxHeight || 1),
      initialElements: initialElements
    };
  }

  function handleResizeMove(e) {
    if (!state.resizeState) return;

    if (state.resizeState.isSpaceRepositioning) {
      const worldDelta = screenDeltaToWorldDelta(e.clientX - state.resizeState.spaceAnchorX, e.clientY - state.resizeState.spaceAnchorY);
      const moveX = worldDelta.x;
      const moveY = worldDelta.y;
      state.resizeState.frozenElements.forEach((item) => {
        item.element.style.left = Math.round(item.frozenLeft + moveX) + "px";
        item.element.style.top = Math.round(item.frozenTop + moveY) + "px";
      });
      updateHandlesPositions();
      callbacks?.updatePropertiesHUD?.();
      return;
    }

    const worldDelta = screenDeltaToWorldDelta(e.clientX - state.resizeState.startX, e.clientY - state.resizeState.startY);
    const deltaX = worldDelta.x;
    const deltaY = worldDelta.y;
    const dir = state.resizeState.direction;
    const isAlt = e.altKey;
    const isShift = e.shiftKey || state.aspectLocked;
    const isParentOnly = e.ctrlKey;

    let newBoxW = state.resizeState.boxWidth;
    let newBoxH = state.resizeState.boxHeight;
    let newBoxL = state.resizeState.boxLeft;
    let newBoxT = state.resizeState.boxTop;

    if (isAlt) {
      if (dir.includes("e")) {
        newBoxW = state.resizeState.boxWidth + 2 * deltaX;
        newBoxL = state.resizeState.boxLeft - deltaX;
      } else if (dir.includes("w")) {
        newBoxW = state.resizeState.boxWidth - 2 * deltaX;
        newBoxL = state.resizeState.boxLeft + deltaX;
      }

      if (dir.includes("s")) {
        newBoxH = state.resizeState.boxHeight + 2 * deltaY;
        newBoxT = state.resizeState.boxTop - deltaY;
      } else if (dir.includes("n")) {
        newBoxH = state.resizeState.boxHeight - 2 * deltaY;
        newBoxT = state.resizeState.boxTop + deltaY;
      }

      if (isShift) {
        if (dir.includes("e") || dir.includes("w")) {
          const targetH = newBoxW / state.resizeState.aspectRatio;
          const diffH = targetH - state.resizeState.boxHeight;
          newBoxH = targetH;
          newBoxT = state.resizeState.boxTop - diffH / 2;
        } else {
          const targetW = newBoxH * state.resizeState.aspectRatio;
          const diffW = targetW - state.resizeState.boxWidth;
          newBoxW = targetW;
          newBoxL = state.resizeState.boxLeft - diffW / 2;
        }
      }
    } else {
      if (dir.includes("e")) newBoxW += deltaX;
      if (dir.includes("s")) newBoxH += deltaY;
      if (dir.includes("w")) {
        newBoxW -= deltaX;
        newBoxL += deltaX;
      }
      if (dir.includes("n")) {
        newBoxH -= deltaY;
        newBoxT += deltaY;
      }

      if (isShift) {
        if (dir.includes("e") || dir.includes("w")) {
          newBoxH = newBoxW / state.resizeState.aspectRatio;
        } else {
          newBoxW = newBoxH * state.resizeState.aspectRatio;
        }
      }
    }

    newBoxW = Math.max(20, newBoxW);
    newBoxH = Math.max(20, newBoxH);

    const scaleRatioX = state.resizeState.boxWidth > 0 ? newBoxW / state.resizeState.boxWidth : 1;
    const scaleRatioY = state.resizeState.boxHeight > 0 ? newBoxH / state.resizeState.boxHeight : 1;

    state.resizeState.initialElements.forEach((item) => {
      const relWorldX = item.worldLeft - state.resizeState.boxLeft;
      const relWorldY = item.worldTop - state.resizeState.boxTop;

      const targetWorldL = newBoxL + relWorldX * scaleRatioX;
      const targetWorldT = newBoxT + relWorldY * scaleRatioY;
      const deltaWorldL = targetWorldL - item.worldLeft;
      const deltaWorldT = targetWorldT - item.worldTop;

      const elemNewL = Math.round(item.initialLeft + deltaWorldL);
      const elemNewT = Math.round(item.initialTop + deltaWorldT);
      const elemNewW = Math.max(20, Math.round(item.initialWidth * scaleRatioX));
      const elemNewH = Math.max(20, Math.round(item.initialHeight * scaleRatioY));

      item.element.style.left = elemNewL + "px";
      item.element.style.top = elemNewT + "px";
      item.element.style.width = elemNewW + "px";
      item.element.style.height = elemNewH + "px";

      if (item.initialChildren && item.initialChildren.length > 0) {
        if (isParentOnly) {
          item.initialChildren.forEach((c) => {
            c.element.style.left = c.left + "px";
            c.element.style.top = c.top + "px";
            c.element.style.width = c.width + "px";
            c.element.style.height = c.height + "px";
          });
        } else {
          const childRatioX = item.initialWidth > 0 ? elemNewW / item.initialWidth : 1;
          const childRatioY = item.initialHeight > 0 ? elemNewH / item.initialHeight : 1;
          item.initialChildren.forEach((c) => {
            c.element.style.left = Math.round(c.left * childRatioX) + "px";
            c.element.style.top = Math.round(c.top * childRatioY) + "px";
            c.element.style.width = Math.max(10, Math.round(c.width * childRatioX)) + "px";
            c.element.style.height = Math.max(10, Math.round(c.height * childRatioY)) + "px";
          });
        }
      }
    });

    updateHandlesPositions();
    callbacks?.updatePropertiesHUD?.();
  }

  function handleResizeEnd() {
    if (state.resizeState) {
      //=========This code for "Sync table FX zones after drag, resize, or alignment"=========
      state.selectedElements.filter(el=>el.classList.contains("dga_cad_fx_zone")).forEach(el=>window.DGA_TableViewport?.syncSurfaceFxZoneFromNode?.(el));
      //=========This code for "Sync table FX zones after drag, resize, or alignment"=========
      callbacks?.pushHistoryStep?.("Resize");
    }
    state.resizeState = null;
  }

  function spawnSemanticComponent(type) {
    //=========This code for "Component Spawning History Step Registration"=========
    const spawnConfigs = {
      slot: { w: 140, h: 190, name: "Card Slot Zone", class: "dga_slot_zone", mount: "dga_zone_active_playmat" },
      draw_deck: { w: 140, h: 190, name: "Draw Deck Pile", class: "dga_deck_pile", mount: "dga_zone_decks_and_pools" },
      discard_pile: { w: 140, h: 190, name: "Discard Pile", class: "dga_deck_pile", mount: "dga_zone_decks_and_pools" },
      token_pool: { w: 160, h: 160, name: "Token Pool", class: "dga_token_pool", mount: "dga_zone_decks_and_pools" },
      //=========This code for "Spawn Draw Bag components"=========
      draw_bag: { w: 140, h: 160, name: "Draw Bag", class: "dga_deck_pile", mount: "dga_zone_decks_and_pools" },
      //=========This code for "Spawn Draw Bag components"=========
      playmat: { w: 760, h: 220, name: "Playmat Container", class: "dga_playmat_container", mount: "dga_zone_active_playmat" },
      map_node: { w: 200, h: 200, name: "Map Node", class: "dga_slot_zone", mount: "dga_zone_map_surface" },

      //=========This code for "Spawn Action Buttons, Interactive Widgets, and Screen HUD components"=========
      action_button: { w:140, h:48, name:"Action Button", class:"dga_slot_zone dga_cad_action_btn", mount:"dga_zone_active_playmat" }
      //=========This code for "Spawn Action Buttons, Interactive Widgets, and Screen HUD components"=========

    };

    const config = spawnConfigs[type] || spawnConfigs.slot;
    //=========This code for "Spawn Action Buttons and Screen HUD components"=========
    const parentContainer = state.editLayer==="hud" ? document.getElementById("dga_hud_screen_layer") : document.getElementById(config.mount) || document.getElementById("dga_zone_decks_and_pools");
    if(!parentContainer)return;
    //=========This code for "Spawn Action Buttons and Screen HUD components"=========

    const uniqueId = "dga_custom_" + type + "_" + Date.now().toString().slice(-4);
    const node = document.createElement("div");
    node.className = config.class + " dga_cad_spawned";
    node.id = uniqueId;

    //=========This code for "Camera-Aware Centered Spawn Coordinates"=========
    const center = getViewportCenterWorldCoords() || { x: 1000, y: 600 };
    node.style.left = Math.round(center.x - config.w / 2) + "px";
    node.style.top = Math.round(center.y - config.h / 2) + "px";
    node.style.width = config.w + "px";
    node.style.height = config.h + "px";
    node.textContent = config.name;
    //=========This code for "Spawn Action Buttons and Screen HUD components"=========
    if(state.editLayer==="hud"){node.dataset.dgaHud="1";node.style.pointerEvents="auto";}
    if(type==="action_button"){node.dataset.dgaButton="1";node.dataset.dgaLabelEn="Action";node.dataset.dgaLabelAr="إجراء";node.textContent=window.DGA_I18n?.getLanguage?.()==="ar"?"إجراء":"Action";Object.assign(node.style,{background:"#1e3a8a",color:"#ffffff",border:"2px solid #38bdf8",borderRadius:"8px",fontSize:"14px",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:"600",cursor:"pointer"});node.addEventListener("click",()=>{if(window.DGA_LayoutCAD?.isCADActive?.())return;window.DGA_ActiveGame?.onButtonClick?.(uniqueId,null,node);window.DGA_ActiveGame?.onCardInteract?.("button_click",null,node);node.dispatchEvent(new CustomEvent("dga:button-click",{bubbles:true,detail:{buttonId:uniqueId,domId:uniqueId,elementRow:null}}));});}
    //=========This code for "Spawn Action Buttons and Screen HUD components"=========

    parentContainer.appendChild(node);
    state.selectedElements = [node];
    state.keyObject = node;
    updateSelectionVisuals();

    if (window.DGA_Utilities) {
      window.DGA_Utilities.pushActionLog({
        en: "Layout CAD: Spawned new " + config.name + " (" + uniqueId + ").",
        ar: "محرر الطاولة: تم إنشاء عنصر جديد " + config.name + "."
      });
    }
    //=========This code for "Commit Spawning History Step"=========
    callbacks?.pushHistoryStep?.("Spawn " + config.name);
  }

  function cloneSelectedElements() {
    if (state.selectedElements.length === 0) return;
    //=========This code for "Duplicate Cloning History Step Registration"=========
    const cloned = [];
    const timeSuffix = Date.now().toString().slice(-4);
    //=========This code for "Assign independent group IDs when cloning grouped CAD elements"=========
    const usedGroupIds = new Set(
      Array.from(document.querySelectorAll("[data-dga-group-id]")).map((n) => n.dataset.dgaGroupId).filter(Boolean)
    );
    const groupCopies = new Map();
    const allocateGroupId = (oldGid) => {
      if (groupCopies.has(oldGid)) return groupCopies.get(oldGid);
      let n = 1;
      while (usedGroupIds.has("group_" + n)) n++;
      const nextId = "group_" + n;
      usedGroupIds.add(nextId);
      groupCopies.set(oldGid, nextId);
      return nextId;
    };
    //=========This code for "Assign independent group IDs when cloning grouped CAD elements"=========

    state.selectedElements.forEach((el, idx) => {
      const clone = el.cloneNode(true);
      const baseId = el.id ? el.id.replace(/_clone_\d+.*$/, "") : "dga_custom";
      clone.id = baseId + "_clone_" + timeSuffix + (idx > 0 ? "_" + idx : "");

      if (clone.dataset.dgaGroupId) {
        clone.dataset.dgaGroupId = allocateGroupId(clone.dataset.dgaGroupId);
      }

      const nestedChildren = clone.querySelectorAll(".dga_slot_zone, .dga_cad_spawned, [id]");
      nestedChildren.forEach((child, cIdx) => {
        const childBaseId = child.id ? child.id.replace(/_clone_\d+.*$/, "") : "dga_child";
        child.id = childBaseId + "_clone_" + timeSuffix + "_" + cIdx;
        if (child.dataset?.dgaGroupId) {
          child.dataset.dgaGroupId = allocateGroupId(child.dataset.dgaGroupId);
        }
      });

      const curL = parseFloat(el.style.left) || el.offsetLeft || 0;
      const curT = parseFloat(el.style.top) || el.offsetTop || 0;
      clone.style.left = (curL + 25) + "px";
      clone.style.top = (curT + 25) + "px";
      el.parentNode.appendChild(clone);
      cloned.push(clone);
    });

    state.selectedElements = cloned;
    state.keyObject = cloned[0] || null;
    updateSelectionVisuals();
    //=========This code for "Commit Duplicate History Step"=========
    callbacks?.pushHistoryStep?.("Duplicate");
  }

  //=========This code for "Extended CAD alignment with Match Size and single-element table bounds"=========
  function executeAlignment(alignType) {
    alignType = ({center_h:"hcenter",center_v:"vcenter",distribute_h:"dist_h",distribute_v:"dist_v"})[alignType] || alignType;
    const selected = state.selectedElements;
    if (!selected.length) return;
    //=========This code for "Treat CAD groups as single rigid entities during selection, alignment, distribution, and cloning"=========
    const units = getSelectionUnits(selected);
    const tableActions = ["table_h", "table_v", "table_center"];
    const singleActions = ["left", "hcenter", "right", "top", "vcenter", "bottom", ...tableActions];
    if (units.length === 1 && !singleActions.includes(alignType)) return;
    if (tableActions.includes(alignType) || units.length === 1) {
      //=========This code for "Screen HUD coordinate and bounds helpers"=========
      const hud=document.getElementById("dga_hud_screen_layer"),bounds=state.editLayer==="hud"?{width:hud?.clientWidth || window.innerWidth,height:hud?.clientHeight || window.innerHeight}:window.DGA_TableViewport?.getTableBounds?.() || {width:2400,height:1600};
      //=========This code for "Screen HUD coordinate and bounds helpers"=========
      const box = getUnitBounds(selected);
      let dx = 0, dy = 0;
      if (alignType === "left") dx = -box.left;
      if (alignType === "right") dx = bounds.width - box.right;
      if (alignType === "hcenter" || alignType === "table_h" || alignType === "table_center") dx = bounds.width / 2 - box.centerX;
      if (alignType === "top") dy = -box.top;
      if (alignType === "bottom") dy = bounds.height - box.bottom;
      if (alignType === "vcenter" || alignType === "table_v" || alignType === "table_center") dy = bounds.height / 2 - box.centerY;
      shiftUnit(selected, dx, dy);
      //=========This code for "Sync table FX zones after drag, resize, or alignment"=========
      selected.filter(el=>el.classList.contains("dga_cad_fx_zone")).forEach(el=>window.DGA_TableViewport?.syncSurfaceFxZoneFromNode?.(el));
      //=========This code for "Sync table FX zones after drag, resize, or alignment"=========
      updateHandlesPositions(); callbacks?.updatePropertiesHUD?.(); callbacks?.pushHistoryStep?.("Align " + alignType);
      return;
    }
    //=========This code for "Alignment Execution History Step Registration"=========
    const anchorEl = state.keyObject || selected[0];
    const anchorUnit = units.find((u) => u.includes(anchorEl)) || units[0];
    const ref = getUnitBounds(anchorUnit);

    switch (alignType) {
      case "left":
        units.forEach((u) => {
          if (u === anchorUnit) return;
          shiftUnit(u, ref.left - getUnitBounds(u).left, 0);
        });
        break;
      case "hcenter":
        units.forEach((u) => {
          if (u === anchorUnit) return;
          shiftUnit(u, ref.centerX - getUnitBounds(u).centerX, 0);
        });
        break;
      case "right":
        units.forEach((u) => {
          if (u === anchorUnit) return;
          shiftUnit(u, ref.right - getUnitBounds(u).right, 0);
        });
        break;
      case "top":
        units.forEach((u) => {
          if (u === anchorUnit) return;
          shiftUnit(u, 0, ref.top - getUnitBounds(u).top);
        });
        break;
      case "vcenter":
        units.forEach((u) => {
          if (u === anchorUnit) return;
          shiftUnit(u, 0, ref.centerY - getUnitBounds(u).centerY);
        });
        break;
      case "bottom":
        units.forEach((u) => {
          if (u === anchorUnit) return;
          shiftUnit(u, 0, ref.bottom - getUnitBounds(u).bottom);
        });
        break;
      case "width":
      case "height":
      case "size":
        units.forEach((u) => {
          if (u === anchorUnit) return;
          scaleUnitToSize(u, alignType !== "height" ? ref.width : null, alignType !== "width" ? ref.height : null);
        });
        break;
      //=========This code for "Dynamic Distribute Mode Execution"=========
      case "dist_h":
        if (state.distributeMode === "gap") {
          distributeSpecifiedGap("horizontal", units, anchorUnit);
        } else {
          distributeSpacing("horizontal", units);
        }
        break;
      case "dist_v":
        if (state.distributeMode === "gap") {
          distributeSpecifiedGap("vertical", units, anchorUnit);
        } else {
          distributeSpacing("vertical", units);
        }
        break;
    }
    //=========This code for "Treat CAD groups as single rigid entities during selection, alignment, distribution, and cloning"=========

    updateHandlesPositions();
    callbacks?.updatePropertiesHUD?.();
    //=========This code for "Sync table FX zones after drag, resize, or alignment"=========
    selected.filter(el=>el.classList.contains("dga_cad_fx_zone")).forEach(el=>window.DGA_TableViewport?.syncSurfaceFxZoneFromNode?.(el));
    //=========This code for "Sync table FX zones after drag, resize, or alignment"=========
    //=========This code for "Commit Alignment History Step"=========
    callbacks?.pushHistoryStep?.("Align " + alignType);
  }
  //=========This code for "Extended CAD alignment with Match Size and single-element table bounds"=========

  function distributeSpacing(axis, unitsArg) {
    const units = unitsArg || getSelectionUnits(state.selectedElements);
    if (units.length < 3) {
      if (window.DGA_Utilities) {
        window.DGA_Utilities.pushActionLog({
          en: "Layout CAD: Auto spacing requires 3 or more elements/groups (or switch Spacing to Fixed Gap).",
          ar: "محرر الطاولة: التوزيع التلقائي يتطلب 3 عناصر أو مجموعات أو أكثر (أو اختر مسافة محددة)."
        });
      }
      return;
    }

    if (axis === "horizontal") {
      const sorted = units.map((u) => ({ unit: u, box: getUnitBounds(u) })).sort((a, b) => a.box.left - b.box.left);
      const first = sorted[0].box;
      const last = sorted[sorted.length - 1].box;

      let totalWidths = 0;
      sorted.forEach((item) => { totalWidths += item.box.width; });

      const span = last.right - first.left;
      const gap = (span - totalWidths) / (sorted.length - 1);

      let currentL = first.left;
      sorted.forEach((item) => {
        shiftUnit(item.unit, currentL - item.box.left, 0);
        currentL += item.box.width + gap;
      });
    } else {
      const sorted = units.map((u) => ({ unit: u, box: getUnitBounds(u) })).sort((a, b) => a.box.top - b.box.top);
      const first = sorted[0].box;
      const last = sorted[sorted.length - 1].box;

      let totalHeights = 0;
      sorted.forEach((item) => { totalHeights += item.box.height; });

      const span = last.bottom - first.top;
      const gap = (span - totalHeights) / (sorted.length - 1);

      let currentT = first.top;
      sorted.forEach((item) => {
        shiftUnit(item.unit, 0, currentT - item.box.top);
        currentT += item.box.height + gap;
      });
    }
  }

  function distributeSpecifiedGap(axis, unitsArg, anchorUnitArg) {
    const units = unitsArg || getSelectionUnits(state.selectedElements);
    if (units.length < 2) return;
    const gapInput = document.getElementById("dga_cad_prop_gap");
    const gap = gapInput ? (parseFloat(gapInput.value) || 0) : 20;
    const anchorEl = state.keyObject || state.selectedElements[0];
    const anchorUnit = anchorUnitArg || units.find((u) => u.includes(anchorEl)) || units[0];

    if (axis === "horizontal") {
      const sorted = units
        .map((u, idx) => ({ unit: u, box: getUnitBounds(u), idx }))
        .sort((a, b) => (Math.abs(a.box.left - b.box.left) < 1 ? a.idx - b.idx : a.box.left - b.box.left));

      const anchorIdx = sorted.findIndex((item) => item.unit === anchorUnit);
      const anchorBox = sorted[anchorIdx].box;

      let curRight = anchorBox.right + gap;
      for (let i = anchorIdx + 1; i < sorted.length; i++) {
        shiftUnit(sorted[i].unit, curRight - sorted[i].box.left, 0);
        curRight += sorted[i].box.width + gap;
      }

      let curLeft = anchorBox.left;
      for (let i = anchorIdx - 1; i >= 0; i--) {
        curLeft -= (sorted[i].box.width + gap);
        shiftUnit(sorted[i].unit, curLeft - sorted[i].box.left, 0);
      }
    } else {
      const sorted = units
        .map((u, idx) => ({ unit: u, box: getUnitBounds(u), idx }))
        .sort((a, b) => (Math.abs(a.box.top - b.box.top) < 1 ? a.idx - b.idx : a.box.top - b.box.top));

      const anchorIdx = sorted.findIndex((item) => item.unit === anchorUnit);
      const anchorBox = sorted[anchorIdx].box;

      let curBottom = anchorBox.bottom + gap;
      for (let i = anchorIdx + 1; i < sorted.length; i++) {
        shiftUnit(sorted[i].unit, 0, curBottom - sorted[i].box.top);
        curBottom += sorted[i].box.height + gap;
      }

      let curTop = anchorBox.top;
      for (let i = anchorIdx - 1; i >= 0; i--) {
        curTop -= (sorted[i].box.height + gap);
        shiftUnit(sorted[i].unit, 0, curTop - sorted[i].box.top);
      }
    }
  }
  //=========This code for "CAD selection and transform interactions"=========
  //=========This code for "CAD selection public API"=========
  //=========This code for "Spawn saved Forger components from CAD Add menu"=========
  //=========This code for "Recognize Draw Bag subtype and component kind"=========
  const isDrawBagRow=row=>row?.element_category==="draw_bag" || row?.element_subtype==="draw_bag" || row?.payload_data?.component_kind==="draw_bag";
  //=========This code for "Recognize Draw Bag subtype and component kind"=========
  //=========This code for "Categorized sideways tree flyout menu for forged components in Layout CAD"=========
  function ensureCadFlyoutStyles() {
    if (document.getElementById("dga_cad_flyout_styles")) return;
    const style = document.createElement("style");
    style.id = "dga_cad_flyout_styles";
    style.textContent = `
.dga_cad_flyout_wrap{position:relative;display:flex;flex-direction:column;width:100%;}
.dga_cad_category_item{position:relative;width:100%;}
.dga_cad_category_btn{display:flex;align-items:center;justify-content:space-between;width:100%;padding:6px 10px;box-sizing:border-box;background:none;border:none;color:#e2e8f0;font-size:12px;font-weight:600;cursor:pointer;text-align:start;border-radius:4px;transition:background .15s;}
.dga_cad_category_btn:hover,.dga_cad_category_item:focus-within>.dga_cad_category_btn,.dga_cad_category_item.active>.dga_cad_category_btn{background:rgba(56,189,248,.18);color:#38bdf8;}
.dga_cad_submenu{display:none;position:absolute;top:0;min-width:200px;max-height:280px;overflow-y:auto;background:var(--dga-bg-panel,#0f172a);border:1px solid var(--dga-border-subtle,#334155);border-radius:6px;box-shadow:0 4px 12px rgba(0,0,0,.5);z-index:9700;padding:4px;box-sizing:border-box;}
[dir="rtl"] .dga_cad_submenu,html[dir="rtl"] .dga_cad_submenu{right:100%;left:auto;}
[dir="ltr"] .dga_cad_submenu,html:not([dir="rtl"]) .dga_cad_submenu{left:100%;right:auto;}
.dga_cad_category_item:hover>.dga_cad_submenu,.dga_cad_category_item:focus-within>.dga_cad_submenu,.dga_cad_category_item.active>.dga_cad_submenu{display:flex;flex-direction:column;gap:2px;}
.dga_cad_submenu_item{display:flex;align-items:center;gap:6px;width:100%;padding:5px 8px;box-sizing:border-box;background:none;border:none;color:#f1f5f9;font-size:12px;cursor:pointer;text-align:start;border-radius:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.dga_cad_submenu_item:hover{background:rgba(56,189,248,.2);color:#38bdf8;}
`;
    document.head.appendChild(style);
  }

  function getCadRowItemIcon(row) {
    const wType = row?.payload_data?.widget_type;
    if (wType === "button" || row?.element_category === "button") return "🔘";
    if (wType === "dropdown" || row?.element_category === "dropdown") return "▾";
    if (wType === "toggle" || row?.element_category === "toggle") return "🎚️";
    if (wType === "counter" || row?.element_category === "counter") return "🔢";
    if (isDrawBagRow(row)) return "🎒";
    if (row?.element_category === "hud_panel") return "🖥️";
    if (row?.element_category === "token") return "🪙";
    if (row?.element_category === "deck") return "📚";
    if (row?.element_category === "tile") return "🧩";
    if (row?.element_category === "board") return "🗺️";
    if (row?.element_category === "playmat") return "🛡️";
    if (row?.element_category === "card") return "🃏";
    return "📦";
  }

  async function populateForgedSpawnMenu() {
    const host = document.getElementById("dga_cad_spawn_forged_list"), gameId = window.DGA_Loader?.getCurrentGame?.()?.game_id, client = window.DGA_Supabase?.getClient?.();
    if (!host) return;
    host.replaceChildren();
    if (!gameId || !client || window.DGA_Supabase?.isOfflineDemo?.()) {
      host.textContent = "No online components available";
      return;
    }
    ensureCadFlyoutStyles();
    host.textContent = "Loading components…";
    try {
      const { data, error } = await client.from("dga_game_elements").select("*").eq("game_id", gameId).order("element_id");
      if (error) throw error;
      if (gameId !== window.DGA_Loader?.getCurrentGame?.()?.game_id || !host.isConnected) return;
      host.replaceChildren();

      const buckets = [
        { key: "hud", label: "HUD Panels", icon: "🖥️", test: r => r.element_category === "hud_panel", items: [] },
        { key: "widgets", label: "Interactive Controls", icon: "🔘", test: r => ["button", "dropdown", "toggle", "counter"].includes(r.element_category) || Boolean(r.payload_data?.widget_type), items: [] },
        { key: "tokens", label: "Tokens & Markers", icon: "🪙", test: r => r.element_category === "token" && !isDrawBagRow(r), items: [] },
        { key: "bags_decks", label: "Draw Bags & Decks", icon: "🎒", test: r => isDrawBagRow(r) || r.element_category === "deck", items: [] },
        { key: "boards_tiles", label: "Playmats, Boards & Tiles", icon: "🗺️", test: r => ["playmat", "board", "tile"].includes(r.element_category), items: [] },
        { key: "cards", label: "Cards", icon: "🃏", test: r => r.element_category === "card", items: [] },
        { key: "other", label: "Other Components", icon: "📦", test: () => true, items: [] }
      ];

      (data || []).forEach(row => {
        const b = buckets.find(b => b.test(row));
        if (b) b.items.push(row);
      });

      const wrap = document.createElement("div");
      wrap.className = "dga_cad_flyout_wrap";

      buckets.filter(b => b.items.length > 0).forEach(bucket => {
        const catItem = document.createElement("div");
        catItem.className = "dga_cad_category_item";

        const catBtn = document.createElement("button");
        catBtn.type = "button";
        catBtn.className = "dga_cad_category_btn";
        catBtn.innerHTML = `<span>${bucket.icon} ${bucket.label} <small style="opacity:0.75;font-weight:400;">(${bucket.items.length})</small></span><span style="opacity:0.6;font-size:10px;">▸</span>`;

        const submenu = document.createElement("div");
        submenu.className = "dga_cad_submenu";

        bucket.items.forEach(row => {
          const itemBtn = document.createElement("button");
          itemBtn.type = "button";
          itemBtn.className = "dga_cad_submenu_item";
          const hint = isDrawBagRow(row) ? "draw_bag" : (row.payload_data?.title_en || row.payload_data?.title_ar || row.element_subtype || "");
          const hintStr = hint ? ` (${hint})` : "";
          itemBtn.textContent = `${getCadRowItemIcon(row)} ${row.element_id}${hintStr}`;
          itemBtn.title = row.element_id + hintStr;
          itemBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            spawnForgedGameComponent(row);
            document.getElementById("dga_cad_menu_spawn")?.classList.add("dga_hidden");
          });
          submenu.appendChild(itemBtn);
        });

        catBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const isOpen = catItem.classList.contains("active");
          wrap.querySelectorAll(".dga_cad_category_item.active").forEach(el => el.classList.remove("active"));
          if (!isOpen) catItem.classList.add("active");
        });

        catItem.appendChild(catBtn);
        catItem.appendChild(submenu);
        wrap.appendChild(catItem);
      });

      if (!wrap.children.length) {
        host.textContent = "No saved components";
      } else {
        host.appendChild(wrap);
      }
    } catch (error) {
      host.textContent = "Unable to load components";
      console.warn("[DGA] Component list failed:", error);
    }
  }
  //=========This code for "Categorized sideways tree flyout menu for forged components in Layout CAD"=========
  function spawnForgedGameComponent(row) {
    if(!row?.element_id)return;let id=row.element_id,n=2;while(document.getElementById(id))id=row.element_id+"_"+n++;
    //=========This code for "Spawn Action Buttons and Screen HUD components"=========
    const isHud=row.element_category==="hud_panel" || state.editLayer==="hud",hud=document.getElementById("dga_hud_screen_layer");if(isHud && !hud)return;const center=isHud?{x:Math.round((hud.clientWidth || window.innerWidth)/2),y:Math.round((hud.clientHeight || window.innerHeight)/2)}:getViewportCenterWorldCoords()||{x:1200,y:800};
    const node=window.DGA_TableViewport?.mountForgedComponent?.(row,{domId:id,defaultRect:{left:center.x,top:center.y},...(isHud?{role:"hud_panel",parentEl:hud}:{})});if(!node)return;if(isHud){node.dataset.dgaHud="1";node.style.pointerEvents="auto";}
    //=========This code for "Spawn Action Buttons and Screen HUD components"=========
    node.classList.add("dga_cad_spawned");node.dataset.dgaForgedElementId=row.element_id;state.selectedElements=[node];state.keyObject=node;updateSelectionVisuals();callbacks?.pushHistoryStep?.("Spawn Forger component");
  }
  //=========This code for "Spawn saved Forger components from CAD Add menu"=========
  //=========This code for "CAD multi-element grouping via DGA_Grouping"=========
  function groupSelection(){
    if(state.selectedElements.length<2 || !window.DGA_Grouping)return;
  //=========This code for "Scope CAD selection to the active layer"=========
    const all=Array.from((activeContainer() || document).querySelectorAll(DGA_CAD_SELECTABLE_SELECTOR)),items=all.map(el=>({el,group_id:el.dataset.dgaGroupId})),groups=[...new Set(items.map(x=>x.group_id).filter(Boolean))].map(group_id=>({group_id}));
  //=========This code for "Scope CAD selection to the active layer"=========
    const chosen=state.selectedElements.map(el=>all.indexOf(el)).filter(i=>i>=0),container={items,groups};
    if(!window.DGA_Grouping.create(container,chosen))return;container.items.forEach(item=>{if(item.group_id)item.el.dataset.dgaGroupId=item.group_id;else delete item.el.dataset.dgaGroupId;});
    state.selectedElements=container.items.filter(item=>item.group_id===state.selectedElements[0]?.dataset.dgaGroupId).map(item=>item.el);updateSelectionVisuals();callbacks?.pushHistoryStep?.("Group");
  }
  function ungroupSelection(){
    const ids=new Set(state.selectedElements.map(el=>el.dataset.dgaGroupId).filter(Boolean));if(!ids.size)return;
  //=========This code for "Scope CAD selection to the active layer"=========
    (activeContainer() || document).querySelectorAll(DGA_CAD_SELECTABLE_SELECTOR).forEach(el=>{if(ids.has(el.dataset.dgaGroupId))delete el.dataset.dgaGroupId;});updateSelectionVisuals();callbacks?.pushHistoryStep?.("Ungroup");
  //=========This code for "Scope CAD selection to the active layer"=========
  }
  //=========This code for "CAD multi-element grouping via DGA_Grouping"=========
  //=========This code for "CAD grouping and forged spawning exports"=========
  return {populateForgedSpawnMenu,spawnForgedGameComponent,groupSelection,ungroupSelection,init,getTableCanvasScale,screenDeltaToWorldDelta,screenPointToWorldPoint,getViewportCenterWorldCoords,getElementWorldBounds,bindCanvasWorldCADInteractions,updateSelectionVisuals,clearSelection,updateHandlesPositions,handleMarqueeEnd,spawnSemanticComponent,cloneSelectedElements,executeAlignment};
  //=========This code for "CAD grouping and forged spawning exports"=========
  //=========This code for "CAD selection public API"=========
})();
//=========This code for "CAD rotation compensated coordinate helpers"=========
