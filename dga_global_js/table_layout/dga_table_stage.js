//=========This code for "Blank-Stage Camera Pan/Zoom, 20 Seats, Playmats and Safe Undo"=========
window.DGA_TableViewport = (function () {
  //=========This code for "Table camera pointer pan and two-finger pinch-to-zoom state"=========
  let dgaPan = null;
  const dgaActivePointers = new Map();
  let dgaPinch = null;
  //=========This code for "Table camera pointer pan and two-finger pinch-to-zoom state"=========
  let dgaUndoHistoryStack = [];
  let dgaPendingGhostAction = null;
  let dgaSampleCardsInHand = [];
  //=========This code for "Active Table Room and Game References for Seat Management"=========
  let dgaActiveTableRoom = null;
  let dgaActiveTableGame = null;
  //=========This code for "Table surface shape, background, and layered FX renderer"=========
  let dgaCurrentTableSurface = null;
  function getTableSurfaceConfig(){return dgaCurrentTableSurface ? structuredClone(dgaCurrentTableSurface) : null;}
  function applyTableSurfaceConfig(surfaceCfg){
    const world=document.getElementById("dga_table_canvas_world");if(!world)return;
    let backdrop=document.getElementById("dga_table_surface_backdrop");
    if(backdrop){backdrop.querySelectorAll("canvas").forEach(canvas=>canvas.dgaStopFX?.());backdrop.remove();}
    if(!surfaceCfg || !Object.keys(surfaceCfg).length){dgaCurrentTableSurface=null;return;}
    const cfg=structuredClone(surfaceCfg);
    if(cfg.width && cfg.height){const bounds=applyTableBounds(cfg.width,cfg.height);cfg.width=bounds.width;cfg.height=bounds.height;}
    dgaCurrentTableSurface=cfg;
    backdrop=document.createElement("div");backdrop.id="dga_table_surface_backdrop";backdrop.style.cssText="position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;box-sizing:border-box;background-position:center;";world.prepend(backdrop);
    const shapes={rect:"none",rounded_rect:"none",circle:"circle(50% at 50% 50%)",hex:"polygon(50% 0%, 93.3% 25%, 93.3% 75%, 50% 100%, 6.7% 75%, 6.7% 25%)",octagon:"polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)"};
    let clip=shapes[cfg.shape] || "none";
    if(cfg.shape==="polygon"){const sides=Math.max(3,Math.min(24,Math.round(Number(cfg.sides)||6))),angle=(Number(cfg.shape_angle)||0)*Math.PI/180;const points=Array.from({length:sides},(_,i)=>{const a=angle+2*Math.PI*i/sides-Math.PI/2;return (50+50*Math.cos(a))+"% "+(50+50*Math.sin(a))+"%";});clip="polygon("+(String(cfg.custom_points||"").trim() || points.join(", "))+")";}
    backdrop.style.clipPath=clip;backdrop.style.borderRadius=cfg.shape==="rounded_rect"?Math.max(0,Number(cfg.border_radius ?? 24))+"px":"0px";
    backdrop.style.backgroundColor=cfg.bg_color||"transparent";backdrop.style.border=Number(cfg.border_width)>0 && cfg.border_color?Number(cfg.border_width)+"px solid "+cfg.border_color:"none";backdrop.style.backgroundImage=cfg.bg_image_url?"url("+JSON.stringify(cfg.bg_image_url)+")":"none";
    backdrop.style.backgroundSize=cfg.image_fit==="stretch"?"100% 100%":cfg.image_fit==="tile"?"auto":cfg.image_fit==="contain"?"contain":"cover";backdrop.style.backgroundRepeat=cfg.image_fit==="tile"?"repeat":"no-repeat";
    //=========This code for "Table surface pattern, shape, background, and interactive area FX"=========
    if(cfg.base_pattern && cfg.base_pattern!=="none" && window.DGA_FXEngine?.renderPattern){const canvas=document.createElement("canvas");canvas.width=dgaCurrentTableBounds.width;canvas.height=dgaCurrentTableBounds.height;canvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none";window.DGA_FXEngine.renderPattern(canvas.getContext("2d"),canvas.width,canvas.height,cfg.base_pattern,cfg.base_pattern_config||{});backdrop.appendChild(canvas);}
    (Array.isArray(cfg.fx_layers)?cfg.fx_layers:[]).forEach((layer,index)=>{
      const wrap=document.createElement("div");wrap.className="dga_table_surface_fx_layer";wrap.id=layer.id || ("dga_surface_fx_"+index);wrap.dataset.dgaSurfaceFxIndex=String(index);wrap.style.cssText="position:absolute;pointer-events:none;";const area=layer.scope==="area";
      if(area){wrap.classList.add("dga_cad_fx_zone");wrap.dataset.dgaRole="fx_zone";const tag=document.createElement("span");tag.className="dga_cad_fx_zone_tag";tag.textContent=(layer.type==="light"?"⚡ ":layer.type==="weather"?"🌦️ ":"🎬 ")+(layer.preset||layer.animation||layer.type);wrap.appendChild(tag);}
      if(layer.type==="animation" && layer.fill_color)wrap.style.backgroundColor=layer.fill_color;
      if(area){wrap.style.left=(Number(layer.x)||0)+"px";wrap.style.top=(Number(layer.y)||0)+"px";wrap.style.width=Math.max(20,Number(layer.width)||400)+"px";wrap.style.height=Math.max(20,Number(layer.height)||300)+"px";}else{wrap.style.inset="0";wrap.style.width="100%";wrap.style.height="100%";}backdrop.appendChild(wrap);
      if(layer.type==="weather" || layer.type==="light") window.DGA_FXEngine?.mountLiveCanvas?.(wrap,area?Math.max(20,Number(layer.width)||400):dgaCurrentTableBounds.width,area?Math.max(20,Number(layer.height)||300):dgaCurrentTableBounds.height,layer);
      if(layer.animation && layer.animation!=="none"){wrap.classList.add("dga_inspect_animated","dga_inspect_anim_"+layer.animation);Object.entries({anim_duration:"--dga-anim-duration",anim_delay:"--dga-anim-delay",anim_ease:"--dga-anim-ease",anim_dir:"--dga-anim-dir",anim_iter:"--dga-anim-iter",anim_amp:"--dga-anim-amp"}).forEach(([key,name])=>{if(layer[key]!=null && layer[key]!=="")wrap.style.setProperty(name,typeof layer[key]==="number" && (key==="anim_duration" || key==="anim_delay")?layer[key]+"s":String(layer[key]));});window.DGA_CardRenderer?.applyLayerAnimParams?.(wrap,layer);}
    });
    //=========This code for "Table surface pattern, shape, background, and interactive area FX"=========
  }
  //=========This code for "Table surface shape, background, and layered FX renderer"=========

  //=========This code for "Sync dragged or resized table FX zone back to surface config"=========
  function syncSurfaceFxZoneFromNode(node){
    if(!node || !Object.hasOwn(node.dataset,"dgaSurfaceFxIndex"))return;const index=Number(node.dataset.dgaSurfaceFxIndex),layer=dgaCurrentTableSurface?.fx_layers?.[index];if(!Number.isInteger(index)||!layer)return;
    const val=(style,fallback)=>Number.isFinite(parseFloat(style))?parseFloat(style):fallback;layer.x=val(node.style.left,node.offsetLeft);layer.y=val(node.style.top,node.offsetTop);const oldW=layer.width,oldH=layer.height;layer.width=val(node.style.width,node.offsetWidth);layer.height=val(node.style.height,node.offsetHeight);
    if((layer.type==="weather" || layer.type==="light") && (oldW!==layer.width || oldH!==layer.height)){node.querySelectorAll(":scope > canvas").forEach(canvas=>{canvas.dgaStopFX?.();canvas.remove();});window.DGA_FXEngine?.mountLiveCanvas?.(node,layer.width,layer.height,layer);}
  }
  //=========This code for "Sync dragged or resized table FX zone back to surface config"=========
  //=========This code for "Current per-game table bounds"=========
  let dgaCurrentTableBounds = { width: 2400, height: 1600 };
  function getTableBounds() { return { ...dgaCurrentTableBounds }; }
  function applyTableBounds(width, height) {
    const w=Math.max(800,Math.min(8000,Math.round(Number(width)||2400))),h=Math.max(600,Math.min(8000,Math.round(Number(height)||1600)));
    const world=document.getElementById("dga_table_canvas_world"),overlay=document.getElementById("dga_cad_grid_overlay");
    if(world){world.style.width=w+"px";world.style.height=h+"px";world.style.marginLeft=(-w/2)+"px";world.style.marginTop=(-h/2)+"px";}
    if(overlay){overlay.style.width=w+"px";overlay.style.height=h+"px";}
    dgaCurrentTableBounds={width:w,height:h};
    //=========This code for "Table surface shape, background, and layered FX renderer"=========
    if(dgaCurrentTableSurface){dgaCurrentTableSurface.width=w;dgaCurrentTableSurface.height=h;}
    //=========This code for "Table surface shape, background, and layered FX renderer"=========
    const inputW=document.getElementById("dga_cad_table_input_w"),inputH=document.getElementById("dga_cad_table_input_h");if(inputW)inputW.value=w;if(inputH)inputH.value=h;
    return {width:w,height:h};
  }
  //=========This code for "Current per-game table bounds"=========

  //=========This code for "Hand Drawer Expanded State"=========
  function syncHandDrawerExpandedState() {
    const drawer = document.getElementById("dga_mobile_hand_drawer");
    const button = document.getElementById("dga_btn_toggle_hand");
    if (!drawer || !button) return;
    button.setAttribute("aria-controls", "dga_player_hand_cards");
    button.setAttribute("aria-expanded", String(!drawer.classList.contains("dga_drawer_collapsed")));
  }

  //=========This code for "Camera Pan/Zoom Controls and Hand Drawer Initialization"=========
  function initTableViewport() {
    const viewport = document.getElementById("dga_table_viewport");
    const zoomInBtn = document.getElementById("dga_btn_zoom_in");
    const zoomOutBtn = document.getElementById("dga_btn_zoom_out");
    const zoomResetBtn = document.getElementById("dga_btn_zoom_reset");
    const undoBtn = document.getElementById("dga_btn_safe_undo");
    const toggleHandBtn = document.getElementById("dga_btn_toggle_hand");
    const confirmGhostBtn = document.getElementById("dga_btn_ghost_confirm");
    const cancelGhostBtn = document.getElementById("dga_btn_ghost_cancel");

    //=========This code for "Low Height Hand Drawer Default"=========
    const shortViewport = window.matchMedia("(max-width: 768px), (max-height: 500px)");
    shortViewport.addEventListener("change", (event) => {
      if (event.matches) document.getElementById("dga_mobile_hand_drawer")?.classList.add("dga_drawer_collapsed");
      syncHandDrawerExpandedState();
    });
    syncHandDrawerExpandedState();

    //=========This code for "Table camera pan zoom and rotation controls"=========
    if (viewport) {
      viewport.addEventListener("pointerdown", function (e) {
        if (e.button !== undefined && e.button !== 0) return;
        if (dgaActivePointers.size === 0 && e.target.closest(".dga_table_card_node, .dga_deck_pile, .dga_token_pool, .dga_playmat_container, .dga_slot_zone, .dga_dev_draggable_active, .dga_cad_spawned, #dga_cad_floating_toolbar, #dga_cad_handles_layer, button")) return;
        if (window.DGA_LayoutCAD?.isCADActive() && window.DGA_LayoutCAD.getActiveTool() !== "hand") return;
        const camera=window.DGA_TableCamera; if(!camera)return;
        dgaActivePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        try { viewport.setPointerCapture(e.pointerId); } catch (_) {}
        if (dgaActivePointers.size >= 2) {
          const pts = Array.from(dgaActivePointers.values());
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          const midX = (pts[0].x + pts[1].x) / 2;
          const midY = (pts[0].y + pts[1].y) / 2;
          camera.stopCameraAnimation();
          const state = camera.getCameraState();
          dgaPan = null;
          dgaPinch = { dist, scale: state.scale, midX, midY };
          return;
        }
        camera.stopCameraAnimation();const state=camera.getCameraState();dgaPan={pointerId:e.pointerId,downX:e.clientX,downY:e.clientY,x:state.x,y:state.y};
      });
      viewport.addEventListener("pointermove", function (e) {
        if (dgaActivePointers.has(e.pointerId)) {
          dgaActivePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }
        if (dgaPinch && dgaActivePointers.size >= 2) {
          const pts = Array.from(dgaActivePointers.values());
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          const midX = (pts[0].x + pts[1].x) / 2;
          const midY = (pts[0].y + pts[1].y) / 2;
          const camera = window.DGA_TableCamera;
          if (camera && dgaPinch.dist > 5 && dist > 0) {
            camera.setCameraZoom(dgaPinch.scale * (dist / dgaPinch.dist), midX, midY);
          }
          return;
        }
        if(dgaPan && e.pointerId===dgaPan.pointerId) window.DGA_TableCamera?.setPan(dgaPan.x+e.clientX-dgaPan.downX,dgaPan.y+e.clientY-dgaPan.downY);
      });
      function endViewportPan(e) {
        dgaActivePointers.delete(e.pointerId);
        if (dgaPinch && dgaActivePointers.size < 2) {
          dgaPinch = null;
          if (dgaActivePointers.size === 1) {
            const [remId, remPt] = dgaActivePointers.entries().next().value;
            const state = window.DGA_TableCamera?.getCameraState?.();
            if (state) dgaPan = { pointerId: remId, downX: remPt.x, downY: remPt.y, x: state.x, y: state.y };
          }
        }
        if(dgaPan && e.pointerId===dgaPan.pointerId) dgaPan=null;
        try { if(viewport.hasPointerCapture(e.pointerId)) viewport.releasePointerCapture(e.pointerId); } catch (_) {}
      }
      viewport.addEventListener("pointerup",endViewportPan);viewport.addEventListener("pointercancel",endViewportPan);
      window.addEventListener("pointerup",endViewportPan);
      viewport.addEventListener("wheel",function(e){e.preventDefault();if(!e.deltaY)return;const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?viewport.clientHeight:1),camera=window.DGA_TableCamera;if(camera)camera.setCameraZoom(camera.getCameraState().targetScale*Math.exp(-pixels*.0015),e.clientX,e.clientY);},{passive:false});
    }
    if(zoomInBtn)zoomInBtn.addEventListener("click",()=>{const camera=window.DGA_TableCamera;if(camera)camera.setCameraZoom(camera.getCameraState().targetScale+.15);});
    if(zoomOutBtn)zoomOutBtn.addEventListener("click",()=>{const camera=window.DGA_TableCamera;if(camera)camera.setCameraZoom(camera.getCameraState().targetScale-.15);});
    const resetCamAction = () => window.DGA_TableCamera?.resetCameraSmoothly(window.DGA_LayoutCAD?.isCADActive()?null:dgaActiveTableRoom);
    if(zoomResetBtn)zoomResetBtn.addEventListener("click", resetCamAction);
    document.getElementById("dga_viewport_zoom_pct")?.addEventListener("click", resetCamAction);
    document.getElementById("dga_btn_rotate_left")?.addEventListener("click",()=>rotateTable(-90));
    document.getElementById("dga_btn_rotate_right")?.addEventListener("click",()=>rotateTable(90));
    //=========This code for "Table camera pan zoom and rotation controls"=========

//=========This code for "Analog Camera Controller and Secondary Tray Toggle"=========
    const dockToggleBtn = document.getElementById("dga_btn_toggle_viewport_dock");
    const dockControls = document.getElementById("dga_viewport_controls");
    const analogKnob = document.getElementById("dga_analog_knob");
    const analogGlow = document.getElementById("dga_analog_glow");
    if (dockToggleBtn && dockControls) {
      const close = () => {
        dockControls.classList.add("dga_viewport_dock_collapsed");
        dockToggleBtn.classList.remove("dga_bubble_active");
        dockToggleBtn.setAttribute("aria-expanded", "false");
        dockControls.style.zIndex = "";
      };

      const maxRadius = 16;
      const deadZone = 4;
      const maxSpeedPxPerSec = 780;
      let stickState = null;
      let stickRaf = null;
      let lastStickTick = 0;
      let suppressNextClick = false;

      const updateStickVisual = (dx, dy, dist) => {
        if (analogKnob) analogKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
        if (analogGlow) {
          if (dist > deadZone) {
            const deg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI + 90);
            analogGlow.style.opacity = String(Math.min(1, dist / maxRadius));
            analogGlow.style.background = `conic-gradient(from ${deg - 35}deg, rgba(56, 189, 248, 0.85) 0deg, rgba(56, 189, 248, 0.15) 70deg, transparent 120deg, transparent 360deg)`;
          } else {
            analogGlow.style.opacity = "0";
          }
        }
      };

      const stepAnalogPan = (now) => {
        if (!stickState) { stickRaf = null; return; }
        const dt = lastStickTick ? Math.min(0.05, (now - lastStickTick) / 1000) : 0.016;
        lastStickTick = now;
        const { dx, dy, dist } = stickState;
        if (dist > deadZone) {
          const camera = window.DGA_TableCamera;
          const norm = Math.min(1, (dist - deadZone) / (maxRadius - deadZone));
          const speed = Math.pow(norm, 1.35) * maxSpeedPxPerSec;
          const vx = (dx / dist) * speed * dt;
          const vy = (dy / dist) * speed * dt;
          const cur = camera?.getCameraState?.();
          if (cur) camera.setPan(cur.x - vx, cur.y - vy);
        }
        stickRaf = requestAnimationFrame(stepAnalogPan);
      };

      const endStickDrag = (e) => {
        if (!stickState || stickState.pointerId !== e.pointerId) return;
        const wasDragged = stickState.moved;
        stickState = null;
        if (stickRaf !== null) { cancelAnimationFrame(stickRaf); stickRaf = null; }
        lastStickTick = 0;
        dockToggleBtn.classList.remove("dga_analog_dragging");
        updateStickVisual(0, 0, 0);
        try { if (dockToggleBtn.hasPointerCapture(e.pointerId)) dockToggleBtn.releasePointerCapture(e.pointerId); } catch (_) {}
        if (wasDragged) {
          suppressNextClick = true;
          setTimeout(() => { suppressNextClick = false; }, 60);
        }
      };

      dockToggleBtn.addEventListener("pointerdown", function (e) {
        if (e.button !== undefined && e.button !== 0) return;
        e.stopPropagation();
        const rect = dockToggleBtn.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        window.DGA_TableCamera?.stopCameraAnimation?.();
        stickState = { pointerId: e.pointerId, cx, cy, dx: 0, dy: 0, dist: 0, moved: false };
        lastStickTick = performance.now();
        dockToggleBtn.classList.add("dga_analog_dragging");
        try { dockToggleBtn.setPointerCapture(e.pointerId); } catch (_) {}
        if (stickRaf === null) stickRaf = requestAnimationFrame(stepAnalogPan);
      });

      dockToggleBtn.addEventListener("pointermove", function (e) {
        if (!stickState || stickState.pointerId !== e.pointerId) return;
        const rawX = e.clientX - stickState.cx;
        const rawY = e.clientY - stickState.cy;
        const rawDist = Math.hypot(rawX, rawY);
        if (rawDist > deadZone) stickState.moved = true;
        const clampedDist = Math.min(maxRadius, rawDist);
        const dx = rawDist > 0 ? (rawX / rawDist) * clampedDist : 0;
        const dy = rawDist > 0 ? (rawY / rawDist) * clampedDist : 0;
        stickState.dx = dx;
        stickState.dy = dy;
        stickState.dist = clampedDist;
        updateStickVisual(dx, dy, clampedDist);
      });

      dockToggleBtn.addEventListener("pointerup", endStickDrag);
      dockToggleBtn.addEventListener("pointercancel", endStickDrag);

      dockToggleBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (suppressNextClick) { suppressNextClick = false; return; }
        if (!dockControls.classList.contains("dga_viewport_dock_collapsed")) return close();
        dockControls.classList.remove("dga_viewport_dock_collapsed");
        dockControls.style.zIndex = "2000";
        dockToggleBtn.classList.add("dga_bubble_active");
        dockToggleBtn.setAttribute("aria-expanded", "true");
        window.DGA_Utilities?.floatingHud?.open?.("analog");
      });

      document.getElementById("dga_viewport_dock_tray")?.addEventListener("click", function (e) {
        if (e.target.closest("button:not(:disabled)")) {
          setTimeout(close, 120);
        }
      });

      document.addEventListener("pointerdown", function (e) {
        if (!e.target.closest("#dga_viewport_controls")) {
          close();
        }
      });
    }
//=========This code for "Analog Camera Controller and Secondary Tray Toggle"=========

    if (undoBtn) undoBtn.addEventListener("click", executeSafeUndoStep);

    //=========This code for "Game-Agnostic How to Play Button Binding"=========
    const htpBtn = document.getElementById("dga_btn_how_to_play");
    htpBtn?.addEventListener("click", function () {
      const gameMeta = window.DGA_Loader?.getCurrentGame?.();
      window.DGA_Utilities?.openHowToPlayModal?.(gameMeta);
    });
    //=========This code for "Game-Agnostic How to Play Button Binding"=========

    //=========This code for "Register Zoom Bar, Analog Stick, and How to Play with Floating HUD"=========
    const zoomBarEl = document.getElementById("dga_viewport_zoom_bar");
    if (zoomBarEl) {
      window.DGA_Utilities?.floatingHud?.register?.("zoom", {
        trigger: zoomBarEl,
        mover: zoomBarEl
      });
    }
    if (dockToggleBtn && dockControls) {
      window.DGA_Utilities?.floatingHud?.register?.("analog", {
        trigger: dockToggleBtn,
        mover: dockControls,
        panel: document.getElementById("dga_viewport_dock_tray"),
        isOpen: () => !dockControls.classList.contains("dga_viewport_dock_collapsed"),
        close: () => {
          dockControls.classList.add("dga_viewport_dock_collapsed");
          dockToggleBtn.classList.remove("dga_bubble_active");
          dockToggleBtn.setAttribute("aria-expanded", "false");
          dockControls.style.zIndex = "";
        }
      });
    }
    if (htpBtn) {
      window.DGA_Utilities?.floatingHud?.register?.("how_to_play", {
        trigger: htpBtn,
        mover: htpBtn
      });
    }
    //=========This code for "Register Zoom Bar, Analog Stick, and How to Play with Floating HUD"=========

    if (toggleHandBtn) {
      toggleHandBtn.addEventListener("click", function () {
        const drawer = document.getElementById("dga_mobile_hand_drawer");
        if (drawer) drawer.classList.toggle("dga_drawer_collapsed");
        syncHandDrawerExpandedState();
      });
    }

//=========This code for "Ghost Action Confirmation and Layout CAD Subsystem Bootstrap"=========
    if (confirmGhostBtn) confirmGhostBtn.addEventListener("click", confirmGhostPreviewAction);
    if (cancelGhostBtn) cancelGhostBtn.addEventListener("click", cancelGhostPreviewAction);

    if (window.DGA_LayoutCAD && typeof window.DGA_LayoutCAD.initLayoutCAD === "function") {
      window.DGA_LayoutCAD.initLayoutCAD();
    }
  }

  //=========This code for "Keep table rotation canonical during CAD editing"=========
  function rotateTable(degrees){if(!window.DGA_LayoutCAD?.isCADActive())window.DGA_TableCamera?.rotateCameraBy(degrees);}
  //=========This code for "Keep table rotation canonical during CAD editing"=========

//=========This code for "Table Setup Delegating Perimeter Seating to DGA_Rooms"=========
  function setupDemoTableForGame(gameMeta, roomObj) {
    clearTableStage();
    dgaActiveTableRoom = roomObj;
    dgaActiveTableGame = gameMeta;
    //=========This code for "Parse table_layout_config and apply perimeter seat badge visibility (default OFF)"=========
    let layoutConfig = {};
    if (gameMeta && gameMeta.table_layout_config) {
      try {
        layoutConfig = typeof gameMeta.table_layout_config === "string"
          ? JSON.parse(gameMeta.table_layout_config)
          : gameMeta.table_layout_config;
      } catch (e) {
        layoutConfig = {};
      }
    }
    window.DGA_TableSeatAnchors?.setPerimeterSeatBadgesVisible?.(layoutConfig?.showPerimeterSeatBadges === true);
    //=========This code for "Parse table_layout_config and apply perimeter seat badge visibility (default OFF)"=========

    //=========This code for "Align camera to the local seat"=========
    window.DGA_TableCamera?.alignCameraToMySeat(roomObj, true);
    window.DGA_TableSeatAnchors?.renderSeatAnchors((roomObj && roomObj.max_seats) || (gameMeta && gameMeta.max_players) || 4, roomObj && roomObj.seats_config);
    //=========This code for "Align camera to the local seat"=========
    if (window.DGA_Rooms) {
      window.DGA_Rooms.renderPerimeterSeats(
        (roomObj && roomObj.max_seats) || (gameMeta && gameMeta.max_players) || 4,
        roomObj && roomObj.seats_config
      );
    }

    //=========This code for "Apply saved table bounds before mounting"=========
    const bounds=layoutConfig?.__table_bounds || {width:2400,height:1600};
    applyTableBounds(bounds.width,bounds.height);
    //=========This code for "Auto-Zoom-Out to Fit Full Table on Launch"=========
    requestAnimationFrame(() => {
      window.DGA_TableCamera?.fitTableToViewport?.(roomObj, true);
      window.DGA_Utilities?.floatingHud?.layout?.();
    });
    //=========This code for "Auto-Zoom-Out to Fit Full Table on Launch"=========
    //=========This code for "Table surface shape, background, and layered FX renderer"=========
    if(layoutConfig.__table_surface && typeof layoutConfig.__table_surface === "object") applyTableSurfaceConfig(layoutConfig.__table_surface);
    //=========This code for "Table surface shape, background, and layered FX renderer"=========
    //=========This code for "Apply saved table bounds before mounting"=========

    //=========This code for "Game Hand Availability and Compact Default"=========
    const handDrawer = document.getElementById("dga_mobile_hand_drawer");
    if (handDrawer) {
      const noHand = layoutConfig?.has_player_hand === false;
      handDrawer.style.display = "";
      const toggleHandEl = document.getElementById("dga_btn_toggle_hand");
      const handCardsEl = document.getElementById("dga_player_hand_cards");
      if (toggleHandEl) toggleHandEl.style.display = noHand ? "none" : "";
      if (handCardsEl) handCardsEl.style.display = noHand ? "none" : "";
      if (window.matchMedia("(max-width: 768px), (max-height: 500px)").matches) handDrawer.classList.add("dga_drawer_collapsed");
    }
    //=========This code for "Game Hand Availability and Compact Default"=========
    syncHandDrawerExpandedState();

    const decksZone = document.getElementById("dga_zone_decks_and_pools");
    const playmatZone = document.getElementById("dga_zone_active_playmat");
    const mapZone = document.getElementById("dga_zone_map_surface");

    //=========This code for "Catalog Layout Config Custom and Spawned Element Reconstitution"=========
    //=========This code for "Clean Stage Without Hardcoded Demo Elements"=========
    const baseElementIds = new Set();
    //=========This code for "Clean Stage Without Hardcoded Demo Elements"=========

    const customParents = [];
    Object.keys(layoutConfig).forEach(function (nodeId) {
      //=========This code for "Skip table layout metadata"=========
      if (nodeId.startsWith("__") || baseElementIds.has(nodeId)) return;
      //=========This code for "Skip table layout metadata"=========
      const nodeCfg = layoutConfig[nodeId] || {};
      if (typeof nodeCfg !== "object" || Array.isArray(nodeCfg) ||
          (!Object.hasOwn(nodeCfg, "left") && !Object.hasOwn(nodeCfg, "top"))) return;

      let parentContainer = decksZone;
      let nodeClass = "dga_token_pool dga_cad_spawned";
      let nodeHtml = "<strong>Token Pool</strong>";

      //=========This code for "Resolve CAD placeholder class and label from explicit logicRole.role"=========
      const explicitRole = nodeCfg.logicRole?.role;
      if (explicitRole === "slot") {
        parentContainer = decksZone || document.getElementById("dga_table_canvas_world");
        nodeClass = "dga_slot_zone dga_cad_spawned";
        nodeHtml = "Card Slot Zone";
      } else if (explicitRole === "deck") {
        parentContainer = decksZone;
        nodeClass = "dga_deck_pile dga_cad_spawned";
        nodeHtml = "<strong>Draw Deck</strong>";
      } else if (explicitRole === "discard") {
        parentContainer = decksZone;
        nodeClass = "dga_deck_pile dga_cad_spawned";
        nodeHtml = "<strong>Discard Pile</strong>";
      } else if (explicitRole === "token_pool") {
        parentContainer = decksZone;
        nodeClass = "dga_token_pool dga_cad_spawned";
        nodeHtml = "<strong>Token Pool</strong>";
      } else if (explicitRole === "playmat") {
        parentContainer = playmatZone;
        nodeClass = "dga_playmat_container dga_cad_spawned";
        nodeHtml = "Playmat Container";
      } else if (explicitRole === "stat_display") {
        parentContainer = decksZone;
        nodeClass = "dga_token_pool dga_cad_spawned dga_stat_display_node";
        nodeHtml = "0";
      } else if (nodeId.includes("token_pool") || nodeId.includes("token")) {
      //=========This code for "Resolve CAD placeholder class and label from explicit logicRole.role"=========
        parentContainer = decksZone;
        nodeClass = "dga_token_pool dga_cad_spawned";
        nodeHtml = "<strong>Token Pool</strong>";
      } else if (nodeId.includes("draw_deck") || nodeId.includes("deck")) {
        parentContainer = decksZone;
        nodeClass = "dga_deck_pile dga_cad_spawned";
        nodeHtml = "<strong>Draw Deck</strong>";
      } else if (nodeId.includes("discard")) {
        parentContainer = decksZone;
        nodeClass = "dga_deck_pile dga_cad_spawned";
        nodeHtml = "<strong>Discard Pile</strong>";
      } else if (nodeId.includes("map_node") || nodeId.includes("node")) {
        parentContainer = mapZone || decksZone;
        nodeClass = "dga_slot_zone dga_cad_spawned";
        nodeHtml = "Map Node";
      } else if (nodeId.includes("slot")) {
        //=========This code for "Standalone CAD Slot Restoration"=========
        parentContainer = decksZone || document.getElementById("dga_table_canvas_world");
        nodeClass = "dga_slot_zone dga_cad_spawned";
        nodeHtml = "Card Slot Zone";
      } else if (nodeId.includes("playmat")) {
        parentContainer = playmatZone;
        nodeClass = "dga_playmat_container dga_cad_spawned";
        nodeHtml = "Playmat Container";
      }
      //=========This code for "Clean placeholder for forged CAD components"=========
      if(nodeCfg.forgedElementId){nodeClass="dga_playmat_container dga_cad_spawned";nodeHtml="";}
      //=========This code for "Clean placeholder for forged CAD components"=========
      //=========This code for "Restore screen-pinned HUD elements and standalone CAD action buttons"=========
      if(nodeCfg.isHud)parentContainer=document.getElementById("dga_hud_screen_layer");
      const isActionButton=!!nodeCfg.isButton || nodeId.includes("button");if(isActionButton)nodeClass="dga_slot_zone dga_cad_spawned dga_cad_action_btn";
      //=========This code for "Restore screen-pinned HUD elements and standalone CAD action buttons"=========

      if (parentContainer) {
        const customNode = document.createElement("div");
        customNode.id = nodeId;
        customNode.className = nodeClass;
        customNode.style.left = nodeCfg.left || "1000px";
        customNode.style.top = nodeCfg.top || "500px";
        if (nodeCfg.width && nodeCfg.width !== "auto") customNode.style.width = nodeCfg.width;
        if (nodeCfg.height && nodeCfg.height !== "auto") customNode.style.height = nodeCfg.height;
        customNode.innerHTML = nodeHtml;
        //=========This code for "Restore zIndex and Rotation on CAD Table Nodes"=========
        if (nodeCfg.zIndex !== undefined && nodeCfg.zIndex !== null && nodeCfg.zIndex !== "") {
          customNode.style.zIndex = String(nodeCfg.zIndex);
        }
        if (Number.isFinite(Number(nodeCfg.rotation)) && Number(nodeCfg.rotation) !== 0) {
          const rotDeg = Number(nodeCfg.rotation);
          customNode.dataset.dgaRotation = String(rotDeg);
          customNode.style.transform = `rotate(${rotDeg}deg)`;
        }
        //=========This code for "Restore hideInLiveGame and placeholderText on CAD Table Nodes"=========
        if (nodeCfg.hideInLiveGame) {
          customNode.dataset.dgaHideInGame = "1";
          const isCad = Boolean(window.DGA_LayoutCAD?.isCADActive?.());
          customNode.style.opacity = isCad ? "0.45" : "0";
          customNode.style.pointerEvents = isCad ? (customNode.dataset.dgaHud === "1" ? "auto" : "") : "none";
        }
        if (nodeCfg.placeholderText !== undefined) {
          const pText = String(nodeCfg.placeholderText);
          customNode.dataset.dgaOrigLabelText = pText;
          const strongEl = customNode.querySelector(":scope > strong");
          if (strongEl) {
            strongEl.textContent = pText;
            strongEl.style.display = pText === "" ? "none" : "";
          } else {
            Array.from(customNode.childNodes).forEach((n) => { if (n.nodeType === 3) n.remove(); });
            if (pText !== "") customNode.prepend(document.createTextNode(pText));
          }
        }
        //=========This code for "Restore hideInLiveGame and placeholderText on CAD Table Nodes"=========
        //=========This code for "Restore zIndex and Rotation on CAD Table Nodes"=========
        //=========This code for "Restore screen-pinned HUD elements and standalone CAD action buttons"=========
        if(nodeCfg.isHud){customNode.style.pointerEvents="auto";customNode.dataset.dgaHud="1";}
        //=========This code for "Restore Gameplay Role Metadata and Container Clicks on CAD Nodes"=========
        if(nodeCfg.logicRole && typeof nodeCfg.logicRole==="object"){
          customNode.dataset.dgaLogicRole=JSON.stringify(nodeCfg.logicRole);
          if(nodeCfg.logicRole.role)customNode.dataset.dgaRole=nodeCfg.logicRole.role;
          if(!nodeClass.includes("dga_deck_pile") && !isActionButton){
            customNode.style.cursor="pointer";
            customNode.addEventListener("click",function(){
              if(customNode.classList.contains("dga_dev_draggable_active"))return;
              if(window.DGA_LayoutCAD && window.DGA_LayoutCAD.isCADActive())return;
              if(window.DGA_LogicRuntime?.handleContainerClick?.(nodeId,customNode)===true)return;
              window.DGA_ActiveGame?.onCardInteract?.("container_click",null,customNode);
            });
          }
        }
        //=========This code for "Restore Gameplay Role Metadata and Container Clicks on CAD Nodes"=========
        if(isActionButton){customNode.dataset.dgaLabelEn=nodeCfg.label_en || nodeCfg.labelEn || "";customNode.dataset.dgaLabelAr=nodeCfg.label_ar || nodeCfg.labelAr || "";customNode.textContent=(window.DGA_I18n?.getLanguage?.()==="ar"?customNode.dataset.dgaLabelAr || customNode.dataset.dgaLabelEn:customNode.dataset.dgaLabelEn || customNode.dataset.dgaLabelAr) || "Button";Object.assign(customNode.style,{background:nodeCfg.bgColor || "#1e3a8a",color:nodeCfg.textColor || "#ffffff",border:"2px solid "+(nodeCfg.borderColor || "#38bdf8"),borderRadius:(nodeCfg.borderRadius ?? 8)+"px",fontSize:(nodeCfg.fontSize ?? 14)+"px",cursor:"pointer"});customNode.addEventListener("click",()=>{if(window.DGA_LayoutCAD?.isCADActive?.())return;/*//=========This code for "Dispatch standalone CAD action button clicks to Logic Runtime"=========*/window.DGA_LogicRuntime?.handleButtonClick?.(nodeId,null);/*//=========This code for "Dispatch standalone CAD action button clicks to Logic Runtime"=========*/window.DGA_ActiveGame?.onButtonClick?.(nodeId,null,customNode);window.DGA_ActiveGame?.onCardInteract?.("button_click",null,customNode);customNode.dispatchEvent(new CustomEvent("dga:button-click",{bubbles:true,detail:{buttonId:nodeId,domId:nodeId,elementRow:null}}));});}
        //=========This code for "Restore screen-pinned HUD elements and standalone CAD action buttons"=========

        //=========This code for "Route CAD Deck Pile Clicks to Logic Runtime and Active Game"=========
        if (nodeClass.includes("dga_deck_pile")) {
          customNode.addEventListener("click", function () {
            if (customNode.classList.contains("dga_dev_draggable_active")) return;
            if (window.DGA_LayoutCAD && window.DGA_LayoutCAD.isCADActive()) return;
            if (window.DGA_LogicRuntime?.handleContainerClick?.(nodeId, customNode) === true) return;
            window.DGA_ActiveGame?.onCardInteract?.("deck_click", null, customNode);
          });
        }
        //=========This code for "Route CAD Deck Pile Clicks to Logic Runtime and Active Game"=========

        parentContainer.appendChild(customNode);
        if (typeof nodeCfg.parentContainerId === "string" && nodeCfg.parentContainerId) {
          customParents.push({ node: customNode, parentId: nodeCfg.parentContainerId });
        }
      }
    });

    //=========This code for "Explicit Saved Playmat Parent Restoration"=========
    const canvasWorld = document.getElementById("dga_table_canvas_world");
    customParents.forEach(({ node, parentId }) => {
      const parent = document.getElementById(parentId);
      if (parent && canvasWorld?.contains(parent) && parent.classList.contains("dga_playmat_container") &&
          parent !== node && !node.contains(parent)) parent.appendChild(node);
    });

    //=========This code for "Restore CAD forged components groups and effects"=========
    Object.entries(layoutConfig).forEach(([id,cfg])=>{
      if(!cfg || typeof cfg!=="object" || id.startsWith("__")) return;
      let el=document.getElementById(id);
      if(el && cfg.groupId) el.dataset.dgaGroupId=cfg.groupId;
      if(el && cfg.cadFx && !cfg.forgedElementId) applyElementVisualFx(el,cfg.cadFx);
      if(!cfg.forgedElementId || !el) return;
      const client=window.DGA_Supabase?.getClient?.(), gameId=gameMeta?.game_id;
      if(!client || !gameId || window.DGA_Supabase?.isOfflineDemo?.()) return;
      const placeholder=el;
      (async()=>{try {const {data,error}=await client.from("dga_game_elements").select("*").eq("game_id",gameId).eq("element_id",cfg.forgedElementId).maybeSingle();if(error)throw error;if(!data || dgaActiveTableGame!==gameMeta || (placeholder && !placeholder.isConnected))return;
        //=========This code for "Restore screen-pinned HUD elements and standalone CAD action buttons"=========
        const node=mountForgedComponent(data,{domId:id,defaultRect:cfg,role:cfg.isHud?"hud_panel":undefined,parentEl:cfg.isHud?document.getElementById("dga_hud_screen_layer"):placeholder?.parentElement});if(!node)return;node.classList.add("dga_cad_spawned");node.dataset.dgaForgedElementId=cfg.forgedElementId;if(cfg.groupId)node.dataset.dgaGroupId=cfg.groupId;if(cfg.cadFx)applyElementVisualFx(node,cfg.cadFx);
        //=========This code for "Restore zIndex and Rotation on Forged CAD Components"=========
        if(cfg.zIndex!==undefined && cfg.zIndex!==null && cfg.zIndex!=="")node.style.zIndex=String(cfg.zIndex);
        if(Number.isFinite(Number(cfg.rotation)) && Number(cfg.rotation)!==0){const rotDeg=Number(cfg.rotation);node.dataset.dgaRotation=String(rotDeg);node.style.transform=`rotate(${rotDeg}deg)`;}
        //=========This code for "Restore hideInLiveGame and placeholderText on Forged CAD Components"=========
        if(cfg.hideInLiveGame){node.dataset.dgaHideInGame="1";const isCad=Boolean(window.DGA_LayoutCAD?.isCADActive?.());node.style.opacity=isCad?"0.45":"0";node.style.pointerEvents=isCad?(node.dataset.dgaHud==="1"?"auto":""):"none";}
        if(cfg.placeholderText!==undefined){const pText=String(cfg.placeholderText);node.dataset.dgaOrigLabelText=pText;const strongEl=node.querySelector(":scope > strong");if(strongEl){strongEl.textContent=pText;strongEl.style.display=pText===""?"none":"";}else{Array.from(node.childNodes).forEach(n=>{if(n.nodeType===3)n.remove();});if(pText!=="")node.prepend(document.createTextNode(pText));}}
        //=========This code for "Restore hideInLiveGame and placeholderText on Forged CAD Components"=========
        //=========This code for "Restore zIndex and Rotation on Forged CAD Components"=========
        //=========This code for "Restore Gameplay Role Metadata on Forged CAD Nodes"=========
        if(cfg.logicRole && typeof cfg.logicRole==="object"){
          node.dataset.dgaLogicRole=JSON.stringify(cfg.logicRole);
          //=========This code for "Propagate Parent Playmat ownerSeat & hideWhenSeatEmpty to Forged Sockets"=========
          node.querySelectorAll(":scope > .dga_forged_socket:not(.dga_forged_action_btn)").forEach((sockEl) => {
            try {
              const curSr = sockEl.dataset.dgaLogicRole ? JSON.parse(sockEl.dataset.dgaLogicRole) : { role: "slot", visibility: "public", layoutMode: "top_card", tuckDirection: "down", tuckUnit: "px", tuckStep: 24, autoFlipFaceUp: true };
              curSr.ownerSeat = cfg.logicRole.ownerSeat ?? null;
              curSr.hideWhenSeatEmpty = Boolean(cfg.logicRole.hideWhenSeatEmpty);
              sockEl.dataset.dgaLogicRole = JSON.stringify(curSr);
              sockEl.dataset.dgaRole = "slot";
            } catch (_) {}
          });
          //=========This code for "Propagate Parent Playmat ownerSeat & hideWhenSeatEmpty to Forged Sockets"=========
          if(cfg.logicRole.role)node.dataset.dgaRole=cfg.logicRole.role;
          node.style.cursor="pointer";
          node.addEventListener("click",function(){
            if(node.classList.contains("dga_dev_draggable_active"))return;
            if(window.DGA_LayoutCAD && window.DGA_LayoutCAD.isCADActive())return;
            if(window.DGA_LogicRuntime?.handleContainerClick?.(id,node)===true)return;
            window.DGA_ActiveGame?.onCardInteract?.("container_click",data,node);
          });
        }
        //=========This code for "Restore Gameplay Role Metadata on Forged CAD Nodes"=========
        //=========This code for "Restore screen-pinned HUD elements and standalone CAD action buttons"=========
        //=========This code for "Re-sync runtime view when async forged component finishes mounting"=========
        if (window.DGA_LogicRuntime?.getClientView?.()) {
          window.DGA_RuntimeRenderer?.renderClientView?.([]);
        }
        //=========This code for "Re-sync runtime view when async forged component finishes mounting"=========
      }catch(error){console.warn("[DGA] Component restore failed:",error);}})();
    });
    //=========This code for "Restore CAD forged components groups and effects"=========

//=========This code for "Spectator Isolation from Table Setup Hand Cards"=========
    const curProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : null;
    const curUserId = curProfile ? curProfile.id : null;
    const isHostPlayer = !roomObj || !roomObj.host_user_id || (curUserId && curUserId === roomObj.host_user_id);
    const isSeatedPlayer = isHostPlayer || (roomObj && Array.isArray(roomObj.seats_config) && roomObj.seats_config.some(function (s) { return s.user_id === curUserId; }));

    //=========This code for "Clean Empty Hand Initialization Without Demo Cards"=========
    dgaSampleCardsInHand = [];
    //=========This code for "Clean Empty Hand Initialization Without Demo Cards"=========

    renderPlayerHandDrawer();
    requestAnimationFrame(() => window.DGA_Utilities?.floatingHud.layout());
    if (window.DGA_LayoutCAD && typeof window.DGA_LayoutCAD.initLayoutCAD === "function") {
      window.DGA_LayoutCAD.initLayoutCAD();
    }
    window.DGA_RuntimeRenderer?.previewAllCadElements?.();
  }


//=========This code for "Hand Drawer Role Evaluation with Leave Seat Action Binding"=========
  function renderPlayerHandDrawer() {
    const handContainer = document.getElementById("dga_player_hand_cards");
    const toggleBtn = document.getElementById("dga_btn_toggle_hand");
    if (!handContainer) return;
    handContainer.innerHTML = "";

    const lang = window.DGA_I18n ? window.DGA_I18n.getLanguage() : "en";
    const curProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : null;
    const curUserId = curProfile ? curProfile.id : null;
    const activeRoom = (window.DGA_Loader && typeof window.DGA_Loader.getCurrentRoom === "function") ? window.DGA_Loader.getCurrentRoom() : dgaActiveTableRoom;
    const isHostPlayer = !activeRoom || !activeRoom.host_user_id || (curUserId && curUserId === activeRoom.host_user_id);
    const isSeatedPlayer = isHostPlayer || (activeRoom && Array.isArray(activeRoom.seats_config) && activeRoom.seats_config.some(function (s) { return s.user_id === curUserId; }));

    const leaveSeatBtn = document.getElementById("dga_btn_leave_seat");
    if (leaveSeatBtn) {
      if (isSeatedPlayer && !isHostPlayer) {
        leaveSeatBtn.classList.remove("dga_hidden");
        leaveSeatBtn.onclick = function () {
          const mySeat = (activeRoom && Array.isArray(activeRoom.seats_config))
            ? activeRoom.seats_config.find(function (s) { return s.user_id === curUserId; })
            : null;
          if (mySeat && window.DGA_Rooms) {
            window.DGA_Rooms.confirmLeaveSeat(mySeat);
          }
        };
      } else {
        leaveSeatBtn.classList.add("dga_hidden");
      }
    }

    if (!isSeatedPlayer) {
      if (toggleBtn) {
        toggleBtn.textContent = (window.DGA_I18n?.translate("spectating") || "Spectating") + " 👁️";
      }
      const cadBtn = document.getElementById("dga_btn_dev_cad_launcher");
      const isAdmin = curProfile && (curProfile.is_developer || curProfile.account_role === "admin");
      if (cadBtn && !isAdmin) cadBtn.classList.add("dga_hidden");

      handContainer.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#94a3b8;font-size:0.95rem;text-align:center;padding:12px;font-style:italic;">' +
        (lang === "ar" ? "👁️ أنت تشاهد المباراة حالياً. اضغط على أي مقعد شاغر أو روبوت في الأعلى لطلب الجلوس." : "👁️ You are currently spectating. Click any Open or Bot seat above to request joining the table.") +
        '</div>';
      return;
    }

    if (toggleBtn) {
      toggleBtn.textContent =
        (lang === "ar" ? "يدي (" : "My Hand (") + dgaSampleCardsInHand.length + ")";
    }

    dgaSampleCardsInHand.forEach(function (cardRow) {
      const cardEl = document.createElement("div");
      cardEl.className = "dga_table_card_node";
      const thumbUrl = window.DGA_CardRenderer
        ? window.DGA_CardRenderer.renderCardToDataURL(cardRow, null, {
            resolution: "thumb", lang: lang,
            onImageLoad: function () {
              if (cardEl.isConnected) {
                const imageUrl = window.DGA_CardRenderer.renderCardToDataURL(cardRow, null, { resolution: "thumb", lang: lang });
                cardEl.style.backgroundImage = "url('" + imageUrl + "')";
              }
            }
          })
        : "";
      cardEl.style.backgroundImage = "url('" + thumbUrl + "')";
      cardEl.style.backgroundSize = "cover";

      //=========This code for "Active Game Universal Card Interaction Hook"=========
      cardEl.addEventListener("click", function () {
        if (window.DGA_ActiveGame && typeof window.DGA_ActiveGame.onCardInteract === "function") {
          var handled = window.DGA_ActiveGame.onCardInteract("click_hand", cardRow, null);
          if (handled === true) return;
        }
        if (window.DGA_CardRenderer) {
          window.DGA_CardRenderer.openCardInspectModal(cardRow, null, function (subzoneId, selectedCard) {
            if (window.DGA_ActiveGame && typeof window.DGA_ActiveGame.onCardInteract === "function") {
              var actionHandled = window.DGA_ActiveGame.onCardInteract(subzoneId, selectedCard, null);
              if (actionHandled === true) return;
            }
            if (subzoneId === "play_main") {
              stageGhostCardPlacement(selectedCard, "dga_slot_zone_0");
            } else if (subzoneId === "exhaust_toggle") {
              cardEl.classList.toggle("dga_card_exhausted");
            }
          });
        }
      });

      handContainer.appendChild(cardEl);
    });
  }

  //=========This code for "Ghost Preview Targeting and Safe Undo Up to Irreversible Checkpoints"=========
  function stageGhostCardPlacement(cardRow, targetSlotId) {
    const slotEl = document.getElementById(targetSlotId);
    const barEl = document.getElementById("dga_ghost_confirm_bar");
    if (!slotEl || !barEl) return;

    slotEl.classList.add("dga_slot_ghost_target");
    barEl.classList.remove("dga_hidden");

    dgaPendingGhostAction = {
      cardRow: cardRow,
      targetSlotId: targetSlotId
    };
  }

  function confirmGhostPreviewAction() {
    if (!dgaPendingGhostAction) return;
    const { cardRow, targetSlotId } = dgaPendingGhostAction;
    const slotEl = document.getElementById(targetSlotId);
    const barEl = document.getElementById("dga_ghost_confirm_bar");

    if (slotEl) {
      slotEl.classList.remove("dga_slot_ghost_target");
      slotEl.innerHTML = "";

      const placedNode = document.createElement("div");
      placedNode.className = "dga_table_card_node";
      const thumbUrl = window.DGA_CardRenderer
        ? window.DGA_CardRenderer.renderCardToDataURL(cardRow, null, {
            resolution: "thumb",
            onImageLoad: function () {
              if (placedNode.isConnected) {
                const imageUrl = window.DGA_CardRenderer.renderCardToDataURL(cardRow, null, { resolution: "thumb" });
                placedNode.style.backgroundImage = "url('" + imageUrl + "')";
              }
            }
          })
        : "";
      placedNode.style.backgroundImage = "url('" + thumbUrl + "')";
      placedNode.style.backgroundSize = "cover";

      //=========This code for "Placed Card Interaction Hook and Rotation"=========
      placedNode.addEventListener("click", function () {
        if (window.DGA_ActiveGame && typeof window.DGA_ActiveGame.onCardInteract === "function") {
          var handled = window.DGA_ActiveGame.onCardInteract("placed_click", cardRow, slotEl);
          if (handled === true) return;
        }
        placedNode.classList.toggle("dga_card_exhausted");
      });

      slotEl.appendChild(placedNode);

      dgaSampleCardsInHand = dgaSampleCardsInHand.filter(function (c) {
        return c.element_id !== cardRow.element_id;
      });
      renderPlayerHandDrawer();

      dgaUndoHistoryStack.push({
        type: "place_card",
        cardRow: cardRow,
        targetSlotId: targetSlotId
      });
      updateUndoButtonState();
    }

    if (barEl) barEl.classList.add("dga_hidden");
    dgaPendingGhostAction = null;
  }

  function cancelGhostPreviewAction() {
    if (dgaPendingGhostAction) {
      const slotEl = document.getElementById(dgaPendingGhostAction.targetSlotId);
      if (slotEl) slotEl.classList.remove("dga_slot_ghost_target");
    }
    const barEl = document.getElementById("dga_ghost_confirm_bar");
    if (barEl) barEl.classList.add("dga_hidden");
    dgaPendingGhostAction = null;
  }

  function executeSafeUndoStep() {
    if (dgaUndoHistoryStack.length === 0) return;
    const lastAction = dgaUndoHistoryStack.pop();
    if (lastAction.type === "place_card") {
      const slotEl = document.getElementById(lastAction.targetSlotId);
      if (slotEl) slotEl.textContent = "Primary Slot";
      dgaSampleCardsInHand.push(lastAction.cardRow);
      renderPlayerHandDrawer();
    }
    updateUndoButtonState();
  }

  function markIrreversibleCheckpoint(reasonLabel) {
    dgaUndoHistoryStack = [];
    updateUndoButtonState();
    if (window.DGA_Utilities) {
      window.DGA_Utilities.pushActionLog({
        en: "Irreversible Checkpoint (" + reasonLabel + ") - Undo history locked.",
        ar: "نقطة لا رجعة فيها (" + reasonLabel + ") - تم قفل التراجع."
      });
    }
  }

  function updateUndoButtonState() {
    const undoBtn = document.getElementById("dga_btn_safe_undo");
    if (undoBtn) {
      undoBtn.disabled = dgaUndoHistoryStack.length === 0;
    }
  }

//=========This code for "Table Viewport Room Event Delegation Stubs"=========
  function handleIncomingSeatRequest(reqPayload) {
    if (window.DGA_Rooms && typeof window.DGA_Rooms.handleIncomingSeatRequest === "function") {
      window.DGA_Rooms.handleIncomingSeatRequest(reqPayload);
    }
  }

  function approveSeatRequest(reqPayload) {
    if (window.DGA_Rooms && typeof window.DGA_Rooms.approveSeatRequest === "function") {
      window.DGA_Rooms.approveSeatRequest(reqPayload);
    }
  }

  function handleRemoteSeatsUpdated(seatsConfig) {
    if (window.DGA_Rooms && typeof window.DGA_Rooms.handleRemoteSeatsUpdated === "function") {
      window.DGA_Rooms.handleRemoteSeatsUpdated(seatsConfig);
    }
  }

//=========This code for "Table Stage Teardown and Room Modal Dismissal"=========
  function clearTableStage() {
    //=========This code for "Table surface shape, background, and layered FX renderer"=========
    applyTableSurfaceConfig(null);
    //=========This code for "Table surface shape, background, and layered FX renderer"=========
    //=========This code for "Apply and clean up table element FX and CSS animations"=========
    document.querySelectorAll("#dga_table_canvas_world .dga_cad_fx_canvas").forEach(canvas=>{canvas.dgaStopFX?.();canvas.remove();});
    //=========This code for "Slot-preserving socket updates and live animate_on_table stage"=========
    document.querySelectorAll("#dga_table_canvas_world .dga_table_live_anim_stage canvas").forEach(canvas=>canvas.dgaStopFX?.());
    //=========This code for "Unbind widget and trigger animations on stage clear"=========
    document.querySelectorAll(".dga_widget_root, [data-dga-triggers-bound]").forEach(el=>window.DGA_AnimTriggers?.unbindTriggers?.(el));
    //=========This code for "Unbind widget and trigger animations on stage clear"=========
    //=========This code for "Slot-preserving socket updates and live animate_on_table stage"=========
    //=========This code for "Clean up screen-pinned HUD layer on stage clear"=========
    const hud=document.getElementById("dga_hud_screen_layer");hud?.querySelectorAll("canvas").forEach(canvas=>canvas.dgaStopFX?.());hud?.replaceChildren();
    //=========This code for "Clean up screen-pinned HUD layer on stage clear"=========
    //=========This code for "Apply and clean up table element FX and CSS animations"=========
    //=========This code for "Clear camera and spatial seat anchors"=========
    window.DGA_TableCamera?.stopCameraAnimation();
    window.DGA_TableSeatAnchors?.clearSeatAnchors();
    dgaPan = null;
    //=========This code for "Clear camera and spatial seat anchors"=========
    if (window.DGA_Rooms && typeof window.DGA_Rooms.closeSeatReassignModal === "function") {
      window.DGA_Rooms.closeSeatReassignModal();
    }
    const reqModal = document.getElementById("dga_seat_request_approval_modal");
    if (reqModal) reqModal.classList.add("dga_hidden");
    const leaveBtn = document.getElementById("dga_btn_leave_seat");
    if (leaveBtn) leaveBtn.classList.add("dga_hidden");
    dgaActiveTableRoom = null;
    dgaActiveTableGame = null;
    const mapZ = document.getElementById("dga_zone_map_surface");
    const decksZ = document.getElementById("dga_zone_decks_and_pools");
    const playmatZ = document.getElementById("dga_zone_active_playmat");
    if (mapZ) mapZ.innerHTML = "";
    if (decksZ) decksZ.innerHTML = "";
    if (playmatZ) playmatZ.innerHTML = "";
    document.getElementById("dga_seats_perimeter")?.replaceChildren();
    dgaUndoHistoryStack = [];
    updateUndoButtonState();

    cancelGhostPreviewAction();
    dgaSampleCardsInHand = [];
    const handContainer = document.getElementById("dga_player_hand_cards");
    //=========This code for "Reset hand cards display on stage clear"=========
    if (handContainer) {
      handContainer.innerHTML = "";
      handContainer.style.display = "";
    }
    //=========This code for "Reset hand cards display on stage clear"=========

    const toggleHandBtn = document.getElementById("dga_btn_toggle_hand");
    if (toggleHandBtn) {
      toggleHandBtn.classList.remove("dga_hidden");
      toggleHandBtn.style.display = "";
      const lang = window.DGA_I18n ? window.DGA_I18n.getLanguage() : "en";
      toggleHandBtn.textContent = lang === "ar" ? "يدي (0)" : "My Hand (0)";
    }

    const customDrawerElements = document.querySelectorAll("#dga_mobile_hand_drawer [data-dga-game-injected], #dga_mobile_hand_drawer .dga_custom_game_element");
    customDrawerElements.forEach(function (el) {
      if (el && el.parentNode) el.parentNode.removeChild(el);
    });
  }

  //=========This code for "Public Board State Realtime Sync Dispatch"=========
  function syncPublicBoardState(statePayload) {
    if (!statePayload) return;
    if (statePayload.isEphemeralCadSync) {
      return applyLiveCadLayout(statePayload);
    }
    if (window.DGA_ActiveGame && typeof window.DGA_ActiveGame.onBoardStateUpdate === "function") {
      try {
        window.DGA_ActiveGame.onBoardStateUpdate(statePayload);
      } catch (err) {
        console.error("[DGA_TableViewport] Error dispatching board update to active game:", err);
      }
    }
  }

  function applyLiveCadLayout(payload) {
    const room = window.DGA_Loader?.getCurrentRoom();
    const world = document.getElementById("dga_table_canvas_world");
    //=========This code for "Apply live CAD positions to screen-pinned HUD elements"=========
    const hudLayer=document.getElementById("dga_hud_screen_layer");
    //=========This code for "Apply live CAD positions to screen-pinned HUD elements"=========
    if (!world || !room || payload.roomId !== room.room_id || !Array.isArray(payload.layout) || payload.layout.length > 500) return;
    //=========This code for "Validate live CAD table bounds"=========
    const incomingBounds=payload.tableBounds;
    if(incomingBounds && (!Number.isInteger(incomingBounds.width) || incomingBounds.width<800 || incomingBounds.width>8000 || !Number.isInteger(incomingBounds.height) || incomingBounds.height<600 || incomingBounds.height>8000))return;
    //=========This code for "Validate live CAD table bounds"=========
    const allowed = new Set(["dga_slot_zone", "dga_deck_pile", "dga_token_pool", "dga_playmat_container", "dga_cad_spawned"]);
    const validId = (id) => typeof id === "string" && /^[A-Za-z][\w-]{0,127}$/.test(id);
    const validLength = (value) => typeof value === "string" && /^(?:auto|-?\d+(?:\.\d+)?(?:px|%))$/.test(value);
    const ids = new Set();
    if (payload.layout.some((rec) => !rec || !validId(rec.id) || !validId(rec.parentId) || ids.has(rec.id) ||
        (ids.add(rec.id), false) || typeof rec.spawned !== "boolean" || !Array.isArray(rec.classes) ||
        rec.classes.some((name) => !allowed.has(name)) || (rec.spawned && !rec.classes.includes("dga_cad_spawned")) ||
        ![rec.left, rec.top, rec.width, rec.height].every(validLength) || typeof rec.label !== "string" || rec.label.length > 160)) return;
    for (const rec of payload.layout) {
      const existing = document.getElementById(rec.id);
      //=========This code for "Apply live CAD positions to screen-pinned HUD elements"=========
      if (existing && (!(world.contains(existing) || (rec.isHud===true && hudLayer?.contains(existing))) || existing.classList.contains("dga_cad_spawned") !== rec.spawned ||
          !existing.matches(".dga_deck_pile, .dga_token_pool, .dga_playmat_container, .dga_slot_zone, .dga_cad_spawned"))) return;
      //=========This code for "Apply live CAD positions to screen-pinned HUD elements"=========
    }
    //=========This code for "Apply live CAD table bounds"=========
    if(incomingBounds)applyTableBounds(incomingBounds.width,incomingBounds.height);
    //=========This code for "Apply live CAD table bounds"=========
    // Remove only custom nodes; base game elements must never disappear because of a remote snapshot.
    world.querySelectorAll(".dga_cad_spawned").forEach((el) => { if (!ids.has(el.id)) el.remove(); });
    for (const rec of payload.layout) {
      let el = document.getElementById(rec.id);
      const parent = document.getElementById(rec.parentId);
      //=========This code for "Apply live CAD positions to screen-pinned HUD elements"=========
      const validParent = parent && ((rec.isHud===true && parent===hudLayer) || world.contains(parent) && (parent === world ||
        ["dga_zone_map_surface", "dga_zone_decks_and_pools", "dga_zone_active_playmat"].includes(parent.id) ||
        parent.classList.contains("dga_playmat_container")));
      //=========This code for "Apply live CAD positions to screen-pinned HUD elements"=========
      if (!el && rec.spawned && validParent) {
        el = document.createElement("div");
        el.id = rec.id;
        el.className = rec.classes.join(" ");
        parent.appendChild(el);
      }
      //=========This code for "Apply live CAD positions to screen-pinned HUD elements"=========
      if (!el || !(world.contains(el) || (rec.isHud===true && hudLayer?.contains(el)))) continue;
      if(rec.isHud===true){el.dataset.dgaHud="1";el.style.pointerEvents="auto";}
      //=========This code for "Apply live CAD positions to screen-pinned HUD elements"=========
      if (rec.spawned && validParent && el.parentElement !== parent && !el.contains(parent)) parent.appendChild(el);
      if (rec.spawned) {
        Array.from(el.childNodes).filter((node) => node.nodeType === 3).forEach((node) => node.remove());
        if (rec.label) el.prepend(document.createTextNode(rec.label));
      }
      //=========This code for "CAD Base Slot Dimension Fallback"=========
      for (const key of ["left", "top", "width", "height"]) {
        const useBaseCss = !rec.spawned && el.classList.contains("dga_slot_zone") &&
          (key === "width" || key === "height") && rec[key] === "auto";
        el.style[key] = useBaseCss ? "" : rec[key];
      }
    }
    return true;
  }

  //=========This code for "Mount forged components and hierarchical sockets"=========
  //=========This code for "Apply and clean up table element FX and CSS animations"=========
  function applyElementVisualFx(node, fxConfig = {}) {
    if (!node) return;
    node.querySelectorAll(":scope > .dga_cad_fx_canvas").forEach(canvas=>{canvas.dgaStopFX?.();canvas.remove();});
    [...node.classList].filter(name=>name==="dga_inspect_animated" || name.startsWith("dga_inspect_anim_")).forEach(name=>node.classList.remove(name));
    [...node.style].filter(name=>name.startsWith("--dga-anim-")).forEach(name=>node.style.removeProperty(name));
    const config=fxConfig && typeof fxConfig==="object" ? fxConfig : {};
    if(Object.keys(config).length) node.dataset.dgaCadFx=JSON.stringify(config); else delete node.dataset.dgaCadFx;
    for(const kind of ["weather","light"]) if(config[kind]) {
      const canvas=window.DGA_FXEngine?.mountLiveCanvas?.(node,node.offsetWidth||parseFloat(node.style.width)||300,node.offsetHeight||parseFloat(node.style.height)||200,config[kind]);
      if(canvas){canvas.classList.add("dga_cad_fx_canvas");canvas.style.borderRadius="inherit";}
    }
    const animation=config.animation;
    if(animation?.animation && animation.animation!=="none"){
      node.classList.add("dga_inspect_animated","dga_inspect_anim_"+animation.animation);
      Object.entries({anim_duration:"--dga-anim-duration",anim_delay:"--dga-anim-delay",anim_ease:"--dga-anim-ease",anim_dir:"--dga-anim-dir",anim_iter:"--dga-anim-iter",anim_amp:"--dga-anim-amp"}).forEach(([key,name])=>{if(animation[key]!=null && animation[key]!=="")node.style.setProperty(name,typeof animation[key]==="number" && (key==="anim_duration" || key==="anim_delay")?animation[key]+"s":String(animation[key]));});
      window.DGA_CardRenderer?.applyLayerAnimParams?.(node,animation);
    }
  }
  //=========This code for "Apply and clean up table element FX and CSS animations"=========

  //=========This code for "Recognize Draw Bag subtype and component kind"=========
  const isDrawBagRow=row=>row?.element_category==="draw_bag" || row?.element_subtype==="draw_bag" || row?.payload_data?.component_kind==="draw_bag";
  //=========This code for "Recognize Draw Bag subtype and component kind"=========
  function mountForgedComponent(elementRow, options = {}) {
    const domId = options.domId || elementRow?.element_id;
    if (!domId) return null;
    //=========This code for "Recognize Draw Bag subtype and component kind"=========
    //=========This code for "Mount HUD panels, Action Buttons, and live animate_on_table stages"=========
    //=========This code for "Recognize interactive widget categories in mountForgedComponent"=========
    const isWidgetRole = ["button", "dropdown", "toggle", "counter"].includes(elementRow?.element_category) || Boolean(elementRow?.payload_data?.widget_type);
    const role = options.role === "hud_panel" || elementRow?.element_category === "hud_panel" ? "hud_panel" : options.role || (isDrawBagRow(elementRow)?"draw_bag":elementRow?.element_category) || "playmat";
    //=========This code for "Mount HUD panels, Action Buttons, and live animate_on_table stages"=========
    //=========This code for "Recognize Draw Bag subtype and component kind"=========
    //=========This code for "Mount draw_bag forged components in decks and pools zone"=========
    //=========This code for "Mount HUD panels, Action Buttons, and live animate_on_table stages"=========
    const zoneId = options.zoneId || (role === "hud_panel" ? "dga_hud_screen_layer" : isWidgetRole ? "dga_zone_active_playmat" : role === "deck" || role === "draw_bag" || role === "token" ? "dga_zone_decks_and_pools" : role === "tile" || role === "slot" ? "dga_zone_map_surface" : "dga_zone_active_playmat");
    //=========This code for "Recognize interactive widget categories in mountForgedComponent"=========
    //=========This code for "Mount HUD panels, Action Buttons, and live animate_on_table stages"=========
    const parent = options.parentEl || document.getElementById(zoneId);
    if (!parent) return null;
    const previous = document.getElementById(domId);
    if (previous && (previous === parent || previous.contains(parent))) return null;
    //=========This code for "Apply and clean up table element FX and CSS animations"=========
    //=========This code for "Slot-preserving socket updates and live animate_on_table stage"=========
    if (previous) { previous.querySelectorAll(".dga_cad_fx_canvas,.dga_table_live_anim_stage canvas").forEach(canvas=>canvas.dgaStopFX?.()); previous.remove(); }
    //=========This code for "Slot-preserving socket updates and live animate_on_table stage"=========
    //=========This code for "Apply and clean up table element FX and CSS animations"=========
    const node = document.createElement("div");
    node.id = domId;
    node.className = role === "deck" || role === "draw_bag" ? "dga_deck_pile" : role === "token" ? "dga_token_pool" : role === "tile" || role === "slot" ? "dga_slot_zone" : "dga_playmat_container";
    //=========This code for "Mount draw_bag forged components in decks and pools zone"=========
    node.dataset.dgaComponent = elementRow?.element_id || domId;
    node.dataset.dgaRole = role;
    //=========This code for "Mount HUD panels, Action Buttons, and live animate_on_table stages"=========
    if(role==="hud_panel"){node.dataset.dgaHud="1";node.style.pointerEvents="auto";}
    //=========This code for "Mount HUD panels, Action Buttons, and live animate_on_table stages"=========
    const tpl = options.template || window.DGA_CardRenderer?.getTemplateById?.(elementRow?.template_id);
    const baseW = Number(tpl?.canvas_width) || Number(options.defaultRect?.width) || 300;
    const baseH = Number(tpl?.canvas_height) || Number(options.defaultRect?.height) || 200;
    let layoutConfig = dgaActiveTableGame?.table_layout_config || {};
    if (typeof layoutConfig === "string") { try { layoutConfig = JSON.parse(layoutConfig); } catch (_) { layoutConfig = {}; } }
    const saved = layoutConfig?.[domId], rect = options.defaultRect || {};
    const cssLength = value => typeof value === "number" ? value + "px" : value;
    node.style.position = "absolute";
    node.style.left = cssLength(saved?.left || rect.left || "820px");
    node.style.top = cssLength(saved?.top || rect.top || "720px");
    node.style.width = cssLength(saved?.width && saved.width !== "auto" ? saved.width : rect.width || baseW);
    node.style.height = cssLength(saved?.height && saved.height !== "auto" ? saved.height : rect.height || baseH);
    //=========This code for "Ensure forged components resolve templates and paint reliably"=========
    parent.appendChild(node);
    const mountGame = dgaActiveTableGame;
    //=========This code for "Slot-preserving socket updates and live animate_on_table stage"=========
    let paintVersion=0;
    node._dgaForgedState={elementRow,template:tpl,options,repaint:resolveAndPaint};
    async function resolveAndPaint() {
      const paintId=++paintVersion;elementRow=node._dgaForgedState.elementRow;
      let activeTpl = node._dgaForgedState.template;
      const client = window.DGA_Supabase?.getClient?.();
      if (!activeTpl && elementRow?.template_id && client && !window.DGA_Supabase.isOfflineDemo()) {
        try {
          let query = client.from("dga_card_templates").select("*").eq("template_id", elementRow.template_id);
          if (elementRow.game_id || mountGame?.game_id) query = query.eq("game_id", elementRow.game_id || mountGame.game_id);
          const {data,error}=await query.maybeSingle(); if(error) throw error;
          if (!node.isConnected || dgaActiveTableGame !== mountGame || paintId!==paintVersion) return;
          activeTpl=data; if(data) window.DGA_CardRenderer?.registerTemplate?.(data);
        } catch(error) { console.warn("[DGA] Template lookup failed:",error); }
      }
      if (!node.isConnected || dgaActiveTableGame !== mountGame || paintId!==paintVersion) return;
      node._dgaForgedState.template=activeTpl;
      const w=Number(activeTpl?.canvas_width)||baseW,h=Number(activeTpl?.canvas_height)||baseH;
      if (paintId===1 && !saved?.width && !rect.width && activeTpl?.canvas_width) node.style.width=w+"px";
      if (paintId===1 && !saved?.height && !rect.height && activeTpl?.canvas_height) node.style.height=h+"px";
      const merged=new Map();
      for(const sockets of [activeTpl?.layer_stack_config?.sockets,elementRow?.payload_data?.custom_sockets]) if(Array.isArray(sockets)) sockets.forEach(socket=>{if(socket?.socket_id) merged.set(socket.socket_id,socket);});
      const existingSockets=new Map(Array.from(node.children).filter(child=>child.classList.contains("dga_forged_socket")).map(child=>[child.dataset.dgaSocket,child]));
      for(const [id,child] of existingSockets)if(!merged.has(id) && !child.children.length)child.remove();
      let createdCardSocket = false;
      for(const socket of merged.values()){
        //=========This code for "Mount HUD panels, Action Buttons, and live animate_on_table stages"=========
        const isButton=socket.kind==="button";let child=existingSockets.get(socket.socket_id);if(child && child.tagName!==(isButton?"BUTTON":"DIV")){if(child.children.length){console.warn("[DGA] Occupied socket cannot change kind:",socket.socket_id);continue;}child.remove();child=null;}const created=!child;if(!child)child=document.createElement(isButton?"button":"div");if(isButton)child.type="button";child.id=domId+"__"+socket.socket_id;child.className=isButton?"dga_forged_socket dga_forged_action_btn":"dga_slot_zone dga_forged_socket";child.dataset.dgaSocket=socket.socket_id;child.dataset.dgaSocketKind=socket.kind||"card_slot";child.dataset.dgaAccepts=socket.accepts||(isButton?"none":"card");
        //=========This code for "Preserve runtime socket styles across forged component repaints"=========
        Object.assign(child.style,{position:"absolute",left:(Number(socket.x||0)/w*100)+"%",top:(Number(socket.y||0)/h*100)+"%",width:(Number(socket.width||120)/w*100)+"%",height:(Number(socket.height||168)/h*100)+"%"});
        //=========This code for "Preserve runtime socket styles across forged component repaints"=========
        if(isButton){child.dataset.dgaLabelEn=socket.label_en || "";child.dataset.dgaLabelAr=socket.label_ar || "";child.textContent=(window.DGA_I18n?.getLanguage?.()==="ar"?socket.label_ar || socket.label_en:socket.label_en || socket.label_ar) || "Button";Object.assign(child.style,{zIndex:"4",pointerEvents:"auto",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:"600",background:socket.bg_color || "#1e3a8a",color:socket.text_color || "#ffffff",border:"2px solid "+(socket.border_color || "#38bdf8"),borderRadius:(socket.border_radius ?? 8)+"px",fontSize:(socket.font_size ?? 14)+"px"});if(created)child.addEventListener("click",()=>{if(window.DGA_LayoutCAD?.isCADActive?.())return;const row=node._dgaForgedState.elementRow;window.DGA_ActiveGame?.onButtonClick?.(socket.socket_id,row,child);window.DGA_ActiveGame?.onCardInteract?.("button_click",row,child);child.dispatchEvent(new CustomEvent("dga:button-click",{bubbles:true,detail:{buttonId:socket.socket_id,domId:child.id,elementRow:row}}));});}
        //=========This code for "Attach Runtime Slot Metadata & Click Handler to Forged Playmat Sockets"=========
        else{if(created)createdCardSocket=true;let parentLr=null;try{parentLr=node.dataset.dgaLogicRole?JSON.parse(node.dataset.dgaLogicRole):(saved?.logicRole && typeof saved.logicRole==="object"?saved.logicRole:null);}catch(_){parentLr=null;}if(parentLr){const socketRole={role:"slot",visibility:"public",ownerSeat:parentLr.ownerSeat ?? null,hideWhenSeatEmpty:Boolean(parentLr.hideWhenSeatEmpty),layoutMode:socket.layout_mode || "top_card",tuckDirection:"down",tuckUnit:"px",tuckStep:Number(socket.tuck_step) || 24,autoFlipFaceUp:true};child.dataset.dgaLogicRole=JSON.stringify(socketRole);child.dataset.dgaRole="slot";if(!child.dataset.dgaSocketClickBound){child.dataset.dgaSocketClickBound="1";child.style.cursor="pointer";child.addEventListener("click",(e)=>{if(node.classList.contains("dga_dev_draggable_active"))return;if(window.DGA_LayoutCAD?.isCADActive?.())return;e.stopPropagation();if(window.DGA_LogicRuntime?.handleContainerClick?.(child.id,child)===true)return;window.DGA_ActiveGame?.onCardInteract?.("container_click",node._dgaForgedState?.elementRow || null,child);});}}}
        //=========This code for "Attach Runtime Slot Metadata & Click Handler to Forged Playmat Sockets"=========
        if(created)node.appendChild(child);
        //=========This code for "Mount HUD panels, Action Buttons, and live animate_on_table stages"=========
      }
      if(createdCardSocket && window.DGA_LogicRuntime?.getClientView?.()){window.DGA_RuntimeRenderer?.renderClientView?.([]);}
      node.querySelectorAll(":scope > .dga_table_live_anim_stage").forEach(stage=>{stage.querySelectorAll("canvas").forEach(canvas=>canvas.dgaStopFX?.());stage.remove();});
      const animateOnTable=Boolean(elementRow?.payload_data?.animate_on_table ?? activeTpl?.layer_stack_config?.animate_on_table),layers=animateOnTable && activeTpl ? window.DGA_CardRenderer?.getMergedStackLayers?.(activeTpl.layer_stack_config || {},elementRow,"front") || [] : [];
      if(layers.some(layer=>layer?.visible!==false && (layer.type==="weather" || layer.type==="light"))){const stage=document.createElement("div");stage.className="dga_table_live_anim_stage";stage.style.cssText="position:absolute;inset:0;pointer-events:none;overflow:hidden;border-radius:inherit;z-index:1;";node.appendChild(stage);for(const layer of layers)if(layer?.visible!==false && (layer.type==="weather" || layer.type==="light"))window.DGA_FXEngine?.mountLiveCanvas?.(stage,w,h,layer);}
      if(options.renderArtwork !== false && elementRow && window.DGA_CardRenderer?.renderCardToDataURL){
        //=========This code for "Render bilingual artwork without duplicating live weather/light FX"=========
        try {const excludeFx=layer=>layer?.type!=="weather" && layer?.type!=="light",stack=activeTpl?.layer_stack_config,staticTpl=animateOnTable && Array.isArray(stack?.layers)?{...activeTpl,layer_stack_config:{...stack,layers:stack.layers.filter(excludeFx)}}:activeTpl,custom=elementRow.payload_data?.custom_layers;let staticRow=elementRow;if(animateOnTable && custom){const filtered=Array.isArray(custom)?custom.filter(layer=>(layer?.face || "front")!=="front" || excludeFx(layer)):{...custom,...(Array.isArray(custom.front)?{front:custom.front.filter(excludeFx)}:{})};staticRow={...elementRow,payload_data:{...elementRow.payload_data,custom_layers:filtered}};}const currentLang=window.DGA_I18n?.getLanguage?.() || "en",url=window.DGA_CardRenderer.renderCardToDataURL(staticRow,staticTpl,{resolution:options.resolution || "hd",lang:currentLang,onImageLoad:()=>{if(node.isConnected && paintId===paintVersion)resolveAndPaint();}},"front");if(node.isConnected && dgaActiveTableGame===mountGame && paintId===paintVersion && url){node.style.backgroundImage="url("+JSON.stringify(url)+")";node.style.backgroundSize="100% 100%";node.style.backgroundRepeat="no-repeat";}}catch(error){console.warn("[DGA] Component render failed:",error);}
        //=========This code for "Mount interactive widget surface and 6-state trigger animations"=========
        if(window.DGA_Widgets?.isWidgetElement?.(elementRow,activeTpl)){
          node.style.pointerEvents="auto";
          window.DGA_Widgets.renderWidgetNode(node,elementRow,activeTpl,{domId});
          const widgetRoot=node.querySelector(":scope > .dga_widget_root");
          if(paintId===1 && widgetRoot && !options.skipShowAnim && !window.DGA_LayoutCAD?.isCADActive?.()){
            window.DGA_AnimTriggers?.triggerState?.(widgetRoot,"on_show");
          }
        }else{
          const compTriggers=elementRow?.payload_data?.triggers || activeTpl?.layer_stack_config?.triggers;
          if(compTriggers && window.DGA_AnimTriggers){
            node.dataset.dgaTriggersBound="1";
            window.DGA_AnimTriggers.bindTriggers(node,compTriggers,{widgetType:"component"});
            if(paintId===1 && !options.skipShowAnim && !window.DGA_LayoutCAD?.isCADActive?.()){
              window.DGA_AnimTriggers.triggerState(node,"on_show");
            }
          }
        }
        //=========This code for "Mount interactive widget surface and 6-state trigger animations"=========
        //=========This code for "Render bilingual artwork without duplicating live weather/light FX"=========
      }
    }
    //=========This code for "Slot-preserving socket updates and live animate_on_table stage"=========
    resolveAndPaint();
    //=========This code for "Ensure forged components resolve templates and paint reliably"=========
    return node;
  }
  //=========This code for "Mount forged components and hierarchical sockets"=========
  //=========This code for "In-place forged component and HUD state updater"=========
  function refreshForgedComponent(domId,patchOrRow){const node=typeof domId==="string"?document.getElementById(domId):domId,state=node?._dgaForgedState;if(!state)return null;if(patchOrRow && typeof patchOrRow==="object"){const old=state.elementRow || {},payload=patchOrRow.payload_data;state.elementRow={...old,...patchOrRow,...(payload && typeof payload==="object"?{payload_data:{...(old.payload_data || {}),...payload}}:{}),version_hash:(Number(old.version_hash)||0)+1};if(patchOrRow.template_id && patchOrRow.template_id!==old.template_id)state.template=null;}state.repaint?.();return node;}
  //=========This code for "In-place forged component and HUD state updater"=========
  //=========This code for "Refresh bilingual HUD text and Action Buttons on language toggle"=========
  function refreshBilingualElements(){const lang=window.DGA_I18n?.getLanguage?.() || "en";document.querySelectorAll("[data-dga-label-en], [data-dga-label-ar]").forEach(el=>{const en=el.getAttribute("data-dga-label-en") || "",ar=el.getAttribute("data-dga-label-ar") || "",text=lang==="ar"?(ar || en):(en || ar);if(text)el.textContent=text;});document.querySelectorAll("[data-dga-component]").forEach(el=>el._dgaForgedState?.repaint?.());window.DGA_Widgets?.refreshLanguage?.();}
  //=========This code for "Refresh bilingual HUD text and Action Buttons on language toggle"=========

//=========This code for "Table Viewport Realtime Seat Management Engine Exports"=========
  return {
    //=========This code for "Public table rotation controls"=========
    rotateTableLeft: () => rotateTable(-90),
    rotateTableRight: () => rotateTable(90),
    resetToMySeat: () => { if (!window.DGA_LayoutCAD?.isCADActive()) window.DGA_TableCamera?.alignCameraToMySeat(dgaActiveTableRoom, false); },
    //=========This code for "Public table rotation controls"=========
    //=========This code for "Export forged component mounting"=========
    //=========This code for "Table surface shape, background, and layered FX renderer"=========
    getTableSurfaceConfig, applyTableSurfaceConfig,
    //=========This code for "Sync dragged or resized table FX zone back to surface config"=========
    syncSurfaceFxZoneFromNode,
    //=========This code for "Sync dragged or resized table FX zone back to surface config"=========
    //=========This code for "Table surface shape, background, and layered FX renderer"=========
    mountForgedComponent,
    //=========This code for "In-place forged component and HUD state updater"=========
    refreshForgedComponent,
    //=========This code for "Refresh bilingual HUD text and Action Buttons on language toggle"=========
    refreshBilingualElements,
    //=========This code for "Refresh bilingual HUD text and Action Buttons on language toggle"=========
    //=========This code for "In-place forged component and HUD state updater"=========
    //=========This code for "Apply and clean up table element FX and CSS animations"=========
    applyElementVisualFx,
    //=========This code for "Apply and clean up table element FX and CSS animations"=========
    //=========This code for "Export per-game table bounds"=========
    getTableBounds, applyTableBounds,
    //=========This code for "Export per-game table bounds"=========
    //=========This code for "Export forged component mounting"=========
    initTableViewport: initTableViewport,
    setupDemoTableForGame: setupDemoTableForGame,
    renderPlayerHandDrawer: renderPlayerHandDrawer,
    markIrreversibleCheckpoint: markIrreversibleCheckpoint,
    clearTableStage: clearTableStage,
    syncPublicBoardState: syncPublicBoardState,
    handleIncomingSeatRequest: handleIncomingSeatRequest,
    approveSeatRequest: approveSeatRequest,
    handleRemoteSeatsUpdated: handleRemoteSeatsUpdated,
    setCardsInHand: function (newCards) {
      dgaSampleCardsInHand = Array.isArray(newCards) ? newCards : [];
      renderPlayerHandDrawer();
    },
    getCardsInHand: function () {
      return dgaSampleCardsInHand;
    }
  };
})();
