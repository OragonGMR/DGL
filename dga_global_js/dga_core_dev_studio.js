  //=========This code for "Developer Studio Overlay: Slim Coordinator for Modular Tabs & Layout Inspector"=========
  //=========This code for "Dev Studio Master Game Context and Database Synchronization"=========
  window.DGA_DevStudio = (function () {
    let dgaDragInspectorActive = false;
    let dgaActiveStudioGame = "global";

  //=========This code for "Structured developer guidance and confirmation"=========
  //=========This code for "Replace active notices without stacking"=========
  const dgaNoticeQueue=[];let dgaNoticeActive=false,dgaDismissNotice=null;
  function showSystemDialog(options,confirming){
    return new Promise((resolve)=>{if(dgaDismissNotice)dgaDismissNotice(false,true);dgaNoticeQueue.push({options:options || {},confirming,resolve});openNextSystemDialog();});
  }
  //=========This code for "Replace active notices without stacking"=========
  function openNextSystemDialog(){
    if(dgaNoticeActive || !dgaNoticeQueue.length)return;dgaNoticeActive=true;
    const {options:o,confirming,resolve}=dgaNoticeQueue.shift(),colors={warning:"#f59e0b",error:"#ef4444",danger:"#ef4444",success:"#10b981",info:"#38bdf8"},icons={warning:"⚠️",error:"⛔",danger:"⚠️",success:"✅",info:"ℹ️"},tone=o.tone || (confirming?"danger":"warning"),color=colors[tone] || colors.warning;
    let modal=document.getElementById("dga_dev_system_notice_modal");
    if(!modal){modal=document.createElement("div");modal.id="dga_dev_system_notice_modal";modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");modal.style.cssText="position:fixed;inset:0;z-index:14000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.72);box-sizing:border-box";document.body.appendChild(modal);}
    //=========This code for "Ensure system notice remains interactive"=========
    modal.inert=false;modal.removeAttribute("inert");modal.style.zIndex="15000";modal.style.pointerEvents="auto";modal.replaceChildren();modal.style.display="flex";const box=document.createElement("div");box.inert=false;box.style.cssText="pointer-events:auto;width:min(560px,100%);max-height:90vh;overflow:auto;box-sizing:border-box;background:#111827;color:#e2e8f0;border:1px solid "+color+";border-radius:10px;padding:18px;box-shadow:0 12px 45px #000a";
    //=========This code for "Ensure system notice remains interactive"=========
    const head=document.createElement("div");head.style.cssText="display:flex;align-items:center;gap:10px";const title=document.createElement("strong");title.textContent=(icons[tone] || icons.warning)+" "+(o.title || "Developer Studio");title.style.cssText="flex:1;color:"+color;const x=document.createElement("button");x.type="button";x.className="dga_btn dga_btn_secondary";x.textContent="✖";x.setAttribute("aria-label","Close");head.append(title,x);box.appendChild(head);
    [["What Happened",o.what],["What To Do & Where",o.where]].forEach(([label,content])=>{const section=document.createElement("section"),heading=document.createElement("h4"),text=document.createElement("div");heading.textContent=label;heading.style.margin="16px 0 5px";text.textContent=String(content || "");text.style.cssText="white-space:pre-wrap;overflow-wrap:anywhere";section.append(heading,text);box.appendChild(section);});
    const footer=document.createElement("div");footer.style.cssText="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:18px";const close=document.createElement("button");close.type="button";close.className="dga_btn dga_btn_secondary";close.textContent=confirming?(o.cancelLabel || "Cancel"):(o.closeLabel || "Got It");footer.appendChild(close);let action;if(confirming || (o.fixLabel && typeof o.onFix==="function")){action=document.createElement("button");action.type="button";action.className="dga_btn "+(confirming && tone==="danger"?"dga_btn_danger":"dga_btn_primary");action.textContent=confirming?(o.confirmLabel || "Confirm"):o.fixLabel;footer.appendChild(action);}box.appendChild(footer);modal.appendChild(box);
    //=========This code for "Dismiss notice and settle pending confirmation"=========
    const previous=document.activeElement;let finished=false;function finish(accepted,replaced=false){if(finished)return;finished=true;document.removeEventListener("keydown",key,true);modal.onpointerdown=null;modal.style.display="none";modal.replaceChildren();dgaDismissNotice=null;dgaNoticeActive=false;resolve(!!accepted);if(!replaced && previous?.isConnected)previous.focus();if(accepted && !confirming && typeof o.onFix==="function"){try{o.onFix();}catch(error){console.error("[DGA_DevStudio] Quick fix failed",error);}}if(!replaced)openNextSystemDialog();}
    dgaDismissNotice=finish;function key(event){if(event.key==="Escape"){event.preventDefault();event.stopImmediatePropagation();finish(false);}}document.addEventListener("keydown",key,true);x.onclick=()=>finish(false);close.onclick=()=>finish(false);modal.onpointerdown=event=>{if(event.target===modal)finish(false);};if(action)action.onclick=()=>finish(true);close.focus();
    //=========This code for "Dismiss notice and settle pending confirmation"=========
  }
  function showNoticeModal(options){return showSystemDialog(options,false);}
  function showConfirmModal(options){return showSystemDialog(options,true);}
  function studioNotice(message){
    const what=String(message),asset=/rename|move|delete error|select at least one file|destination subfolder/i.test(what),expansion=/expansion|rules meta/i.test(what),legacy=/template|text zones|layers must/i.test(what),success=/successfully saved|template saved| was (deleted|unpublished)/i.test(what),error=/error|failed|invalid|could not|cannot be deleted|unable/i.test(what);
    let where=asset?"4. Asset Storage → Subfolder Asset Explorer: select files with their checkboxes, check the subfolder or destination, and verify filename characters and the Supabase connection.":expansion?"1. Catalog & Expansions → Game Expansions Manager: check the Expansion ID, both titles, rules JSON, linked records, and Supabase connection.":legacy?"2. Component Forger → Template Blueprint Forger: check the template and game IDs, JSON syntax, and Supabase connection.":"1. Catalog & Expansions → Catalog Manager: check the Target Game, catalog fields, JSON syntax, and Supabase connection.";
    showNoticeModal({tone:success?"success":error?"error":"warning",title:success?"Saved or updated":asset?"Asset Storage":expansion?"Expansion Manager":legacy?"Template Creator":"Catalog Manager",what,where});
  }
  //=========This code for "Structured developer guidance and confirmation"=========

  async function initDevStudio() {
    const openBtn = document.getElementById("dga_btn_toggle_dev_studio");
    const closeBtn = document.getElementById("dga_btn_close_dev_studio");
    const modal = document.getElementById("dga_dev_studio_modal");
    const tabBtns = document.querySelectorAll(".dga_dev_tab_btn");

    //=========This code for "Shared Dev Studio opening flow"=========
    const handOpenBtn = document.getElementById("dga_btn_hand_dev_studio");
    if (modal) {
      const openStudio = async function () {
        //=========This code for "Close Layout CAD when opening Dev Studio"=========
        if (window.DGA_LayoutCAD?.isCADActive?.()) window.DGA_LayoutCAD.toggleCADMode(false, { suppressBroadcast: true, silent: true });
        //=========This code for "Close Layout CAD when opening Dev Studio"=========
        modal.classList.remove("dga_hidden");
        //=========This code for "Refresh catalog and rulebook context on studio reopen"=========
        await populateMasterGameSelector();
        await window.DGA_DevCatalog?.updateContext?.();
        window.DGA_DevRulebook?.refresh?.();
        //=========This code for "Refresh catalog and rulebook context on studio reopen"=========
      };
      if (openBtn) openBtn.addEventListener("click", openStudio);
      if (handOpenBtn) handOpenBtn.addEventListener("click", openStudio);
    }
    //=========This code for "Shared Dev Studio opening flow"=========
    if (closeBtn && modal) {
      closeBtn.addEventListener("click", function () {
        modal.classList.add("dga_hidden");
      });
    }

    tabBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        tabBtns.forEach(function (b) { b.classList.remove("dga_tab_active"); });
        btn.classList.add("dga_tab_active");

        //=========This code for "Dev Studio Tab Switching with Modular Sub-Module Delegation"=========
        const targetTab = btn.getAttribute("data-dga-dev-tab");
        const panels = ["card_creator", "layout_inspector", "upload_queue", "dictionary", "catalog_manager", "logic_forger"];
        panels.forEach(function (p) {
          const panelEl = document.getElementById("dga_dev_tab_" + p);
          if (panelEl) {
            panelEl.classList.toggle("dga_hidden", p !== targetTab);
          }
        });
        if (targetTab === "layout_inspector") {
          exportCurrentTableCoordinates();
        } else if (targetTab === "card_creator") {
          window.DGA_ComponentForger?.setGameContext?.(dgaActiveStudioGame);
          window.DGA_LogicForger?.setGameContext?.(dgaActiveStudioGame);
        } else if (targetTab === "upload_queue") {
          window.DGA_DevStorage?.refreshFiles?.();
        } else if (targetTab === "catalog_manager") {
          window.DGA_DevCatalog?.loadForActiveGame?.();
        } else if (targetTab === "logic_forger") {
          window.DGA_LogicForger?.setGameContext?.(dgaActiveStudioGame);
        } else if (targetTab === "dictionary") {
          window.DGA_DevRulebook?.refresh?.();
        }
        //=========This code for "Dev Studio Tab Switching with Modular Sub-Module Delegation"=========
      });
    });

    //=========This code for "Dev Studio Initialization with Modular Tab Sub-Modules"=========
    try { window.DGA_ComponentForger?.initComponentForger?.(); }
    catch (error) { console.error("Dev Studio: Component Forger initialization failed:", error); }
    try { window.DGA_LogicForger?.initLogicForger?.(); }
    catch (error) { console.error("Dev Studio: Logic Forger initialization failed:", error); }
    bindLayoutInspectorControls();
    window.DGA_DevStorage?.init?.();
    window.DGA_DevRulebook?.init?.();
    window.DGA_DevCatalog?.init?.();
    //=========This code for "Dev Studio Initialization with Modular Tab Sub-Modules"=========
  }

  //=========This code for "Module 2: Playmat and Table Coordinate Drag Inspector"=========
  function bindLayoutInspectorControls() {
    const toggleDragBtn = document.getElementById("dga_btn_dev_toggle_drag_inspector");
    const openTableCadBtn = document.getElementById("dga_btn_dev_open_table_cad");
    const mergeLayoutBtn = document.getElementById("dga_btn_dev_merge_layout_json");
    const saveCoordsBtn = document.getElementById("dga_btn_dev_save_layout_coords");

    //=========This code for "Dev Studio Tab 5 Direct Layout CAD Launcher"=========
    if (openTableCadBtn) {
      openTableCadBtn.addEventListener("click", async function () {
        const modal = document.getElementById("dga_dev_studio_modal");
        const stageWrapper = document.getElementById("dga_table_stage_wrapper");
        const lobbyContainer = document.getElementById("dga_lobby_container");
        const returnLobbyBtn = document.getElementById("dga_btn_return_lobby");
        const currentGameId = window.DGA_Loader?.getCurrentGame?.()?.game_id;
        const stageVisible = Boolean(stageWrapper && !stageWrapper.classList.contains("dga_hidden"));

        if (stageVisible && (dgaActiveStudioGame === "global" || currentGameId === dgaActiveStudioGame)) {
          if (modal) modal.classList.add("dga_hidden");
          window.DGA_LayoutCAD?.toggleCADMode?.(true);
          return;
        }

        if (!dgaActiveStudioGame || dgaActiveStudioGame === "global") {
          studioNotice("Select a specific game in Target Game above before opening its table in Layout CAD Mode.");
          return;
        }

        let gameMeta = null;
        if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
          try {
            const client = window.DGA_Supabase.getClient();
            const { data, error } = await client
              .from("dga_games_catalog")
              .select("*")
              .eq("game_id", dgaActiveStudioGame)
              .maybeSingle();
            if (!error && data) gameMeta = data;
          } catch (err) {
            console.warn("[DGA_DevStudio] Catalog lookup failed:", err);
          }
        }
        if (!gameMeta) {
          gameMeta = window.DGA_Lobby?.getCatalogGames?.()?.find((g) => g.game_id === dgaActiveStudioGame) || null;
        }
        if (!gameMeta) {
          studioNotice("Could not load catalog record for " + dgaActiveStudioGame + ".");
          return;
        }

        if (modal) modal.classList.add("dga_hidden");
        if (lobbyContainer) lobbyContainer.classList.add("dga_hidden");
        if (stageWrapper) stageWrapper.classList.remove("dga_hidden");
        if (returnLobbyBtn) {
          returnLobbyBtn.classList.remove("dga_hidden");
          if (!returnLobbyBtn.dataset.dgaCadPreviewReturnBound) {
            returnLobbyBtn.dataset.dgaCadPreviewReturnBound = "1";
            returnLobbyBtn.addEventListener("click", function () {
              if (window.DGA_Loader?.getCurrentRoom?.()) return;
              window.DGA_LayoutCAD?.toggleCADMode?.(false, { suppressBroadcast: true });
              window.DGA_TableViewport?.clearTableStage?.();
              const sw = document.getElementById("dga_table_stage_wrapper");
              const lc = document.getElementById("dga_lobby_container");
              if (sw) sw.classList.add("dga_hidden");
              returnLobbyBtn.classList.add("dga_hidden");
              if (lc) lc.classList.remove("dga_hidden");
            });
          }
        }

        await Promise.all([
          window.DGA_CardRenderer?.loadGameInlineIcons?.(gameMeta.game_id),
          window.DGA_CardRenderer?.loadGameTemplates?.(gameMeta.game_id)
        ]);
        window.DGA_TableViewport?.setupDemoTableForGame?.(gameMeta, null);
        window.DGA_LayoutCAD?.toggleCADMode?.(true);
      });
    }
    //=========This code for "Dev Studio Tab 5 Direct Layout CAD Launcher"=========

    //=========This code for "Toggle Drag Inspector with Seamless Layout CAD Bridge"=========
    if (toggleDragBtn) {
      toggleDragBtn.addEventListener("click", function () {
        if (window.DGA_LayoutCAD && typeof window.DGA_LayoutCAD.toggleCADMode === "function") {
          window.DGA_LayoutCAD.toggleCADMode(true);
          const modal = document.getElementById("dga_dev_studio_modal");
          if (modal) modal.classList.add("dga_hidden");
          return;
        }

        dgaDragInspectorActive = !dgaDragInspectorActive;
        toggleDragBtn.classList.toggle("dga_btn_active", dgaDragInspectorActive);

        if (dgaDragInspectorActive) {
          toggleDragBtn.style.background = "#f59e0b";
          toggleDragBtn.style.color = "#000000";
          toggleDragBtn.style.fontWeight = "bold";
          toggleDragBtn.textContent = "Inspector: ACTIVE (Close Modal to Drag)";
        } else {
          toggleDragBtn.style.background = "";
          toggleDragBtn.style.color = "";
          toggleDragBtn.style.fontWeight = "";
          toggleDragBtn.textContent = "Toggle Table Drag Inspector";
        }

        const targets = document.querySelectorAll(".dga_deck_pile, .dga_token_pool, .dga_playmat_container, .dga_slot_zone, .dga_cad_spawned");
        targets.forEach(function (el) {
          el.classList.toggle("dga_dev_draggable_active", dgaDragInspectorActive);
          el.style.cursor = dgaDragInspectorActive ? "move" : "";
          if (dgaDragInspectorActive) {
            attachInspectorDragBehavior(el);
          }
        });
        exportCurrentTableCoordinates();
      });
    }

    let dgaLayoutJsonDirty = false;
    const setLayoutSaveStatus = (text, color) => {
      const el = document.getElementById("dga_dev_layout_save_status");
      if (!el) return;
      el.textContent = text || "";
      el.style.color = color || "#10b981";
      el.style.display = text ? "inline-flex" : "none";
    };
    //=========This code for "Dev Studio Tab 5 Merge / Upsert Table Layout JSON Modal"=========
    const isPlainObj = (v) => Boolean(v && typeof v === "object" && !Array.isArray(v));

    async function loadBaseLayoutForStudioGame() {
      const mountedId = window.DGA_Loader?.getCurrentGame?.()?.game_id;
      const stageVisible = Boolean(document.getElementById("dga_table_stage_wrapper") && !document.getElementById("dga_table_stage_wrapper").classList.contains("dga_hidden"));
      if (stageVisible && (dgaActiveStudioGame === "global" || mountedId === dgaActiveStudioGame)) {
        return exportCurrentTableCoordinates() || {};
      }
      if (dgaActiveStudioGame && dgaActiveStudioGame !== "global" && window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
        try {
          const { data } = await window.DGA_Supabase.getClient()
            .from("dga_games_catalog")
            .select("table_layout_config")
            .eq("game_id", dgaActiveStudioGame)
            .maybeSingle();
          if (data?.table_layout_config) {
            return typeof data.table_layout_config === "string"
              ? JSON.parse(data.table_layout_config)
              : structuredClone(data.table_layout_config);
          }
        } catch (_) {}
      }
      const cached = window.DGA_Lobby?.getCatalogGames?.()?.find((g) => g.game_id === dgaActiveStudioGame);
      if (cached?.table_layout_config) {
        return typeof cached.table_layout_config === "string"
          ? JSON.parse(cached.table_layout_config)
          : structuredClone(cached.table_layout_config);
      }
      const outEl = document.getElementById("dga_dev_layout_json_output");
      if (outEl?.value?.trim()) {
        try { return JSON.parse(outEl.value); } catch (_) {}
      }
      return {};
    }

    function mergeLayoutObjects(base, patch) {
      const result = structuredClone(isPlainObj(base) ? base : {});
      Object.entries(patch).forEach(([key, val]) => {
        if (isPlainObj(val) && isPlainObj(result[key])) {
          const nextNode = { ...result[key], ...val };
          if (isPlainObj(result[key].logicRole) && isPlainObj(val.logicRole)) {
            nextNode.logicRole = { ...result[key].logicRole, ...val.logicRole };
          }
          result[key] = nextNode;
        } else {
          result[key] = structuredClone(val);
        }
      });
      return result;
    }

    if (mergeLayoutBtn) {
      mergeLayoutBtn.addEventListener("click", function () {
        let modal = document.getElementById("dga_dev_layout_merge_modal");
        if (!modal) {
          modal = document.createElement("div");
          modal.id = "dga_dev_layout_merge_modal";
          modal.className = "dga_modal_backdrop dga_hidden";
          modal.style.zIndex = "10800";
          modal.innerHTML =
            '<div class="dga_modal_window" style="width:min(660px,94vw);max-height:86vh;display:flex;flex-direction:column;gap:10px;">' +
              '<div class="dga_modal_header">' +
                '<h3 style="margin:0;color:#38bdf8;">🔀 Merge / Upsert Table Layout JSON</h3>' +
                '<button type="button" class="dga_btn dga_btn_danger" id="dga_btn_close_layout_merge">X</button>' +
              '</div>' +
              '<p style="margin:0;font-size:12px;color:#94a3b8;">Paste a partial <code>table_layout_config</code> JSON object (specific node IDs, <code>__table_bounds</code>, <code>__table_surface</code>, etc.). Existing nodes and <code>__cover_studio</code> are preserved; matching keys are updated in place.</p>' +
              '<textarea id="dga_dev_layout_merge_textarea" class="dga_textarea_input" rows="15" spellcheck="false" placeholder=\'{\n  "mind_life_pool": { "left": "840px", "top": "520px" }\n}\' style="font-family:Consolas,monospace;font-size:12px;background:#06090e;color:#e2e8f0;resize:vertical;"></textarea>' +
              '<div id="dga_dev_layout_merge_error" class="dga_hidden" style="color:#fca5a5;background:#450a0a;border:1px solid #991b1b;border-radius:6px;padding:6px 10px;font-size:12px;"></div>' +
              '<div style="display:flex;justify-content:flex-end;gap:8px;">' +
                '<button type="button" class="dga_btn dga_btn_secondary" id="dga_btn_cancel_layout_merge">Cancel</button>' +
                '<button type="button" class="dga_btn dga_btn_primary" id="dga_btn_apply_layout_merge">🔀 Merge &amp; Apply</button>' +
              '</div>' +
            '</div>';
          document.body.appendChild(modal);

          const closeMerge = () => modal.classList.add("dga_hidden");
          document.getElementById("dga_btn_close_layout_merge")?.addEventListener("click", closeMerge);
          document.getElementById("dga_btn_cancel_layout_merge")?.addEventListener("click", closeMerge);
          modal.addEventListener("pointerdown", (e) => { if (e.target === modal) closeMerge(); });

          document.getElementById("dga_btn_apply_layout_merge")?.addEventListener("click", async () => {
            const ta = document.getElementById("dga_dev_layout_merge_textarea");
            const errEl = document.getElementById("dga_dev_layout_merge_error");
            try {
              const patch = JSON.parse((ta?.value || "").trim());
              if (!isPlainObj(patch)) throw new Error("Patch must be a JSON object.");
              const base = await loadBaseLayoutForStudioGame();
              const merged = mergeLayoutObjects(base, patch);

              const mountedId = window.DGA_Loader?.getCurrentGame?.()?.game_id;
              const stageVisible = Boolean(document.getElementById("dga_table_stage_wrapper") && !document.getElementById("dga_table_stage_wrapper").classList.contains("dga_hidden"));
              if (stageVisible && (dgaActiveStudioGame === "global" || mountedId === dgaActiveStudioGame) && window.DGA_CADPersistence?.importCoordinatesPayload) {
                window.DGA_CADPersistence.importCoordinatesPayload(merged);
              }
              const outEl = document.getElementById("dga_dev_layout_json_output");
              if (outEl) outEl.value = JSON.stringify(merged, null, 2);
              dgaLayoutJsonDirty = true;
              setLayoutSaveStatus("● Unsaved merge", "#fbbf24");

              const liveGame = window.DGA_Loader?.getCurrentGame?.();
              if (liveGame && (dgaActiveStudioGame === "global" || liveGame.game_id === dgaActiveStudioGame)) {
                liveGame.table_layout_config = merged;
              }
              const cached = window.DGA_Lobby?.getCatalogGames?.()?.find((g) => g.game_id === dgaActiveStudioGame);
              if (cached) cached.table_layout_config = merged;

              if (errEl) errEl.classList.add("dga_hidden");
              closeMerge();
            } catch (err) {
              if (errEl) {
                errEl.textContent = err.message || "Invalid JSON patch.";
                errEl.classList.remove("dga_hidden");
              }
            }
          });
        }
        const errEl = document.getElementById("dga_dev_layout_merge_error");
        const ta = document.getElementById("dga_dev_layout_merge_textarea");
        if (errEl) { errEl.textContent = ""; errEl.classList.add("dga_hidden"); }
        if (ta) ta.value = "";
        modal.classList.remove("dga_hidden");
        setTimeout(() => ta?.focus(), 40);
      });
    }
    //=========This code for "Dev Studio Tab 5 Merge / Upsert Table Layout JSON Modal"=========

    //=========This code for "Save Layout Coordinates to Database Catalog"=========
    if (saveCoordsBtn) {
      saveCoordsBtn.addEventListener("click", async function () {
        const mountedId = window.DGA_Loader?.getCurrentGame?.()?.game_id;
        const stageVisible = Boolean(document.getElementById("dga_table_stage_wrapper") && !document.getElementById("dga_table_stage_wrapper").classList.contains("dga_hidden"));
        let coords = null;
        const outEl = document.getElementById("dga_dev_layout_json_output");
        if (dgaLayoutJsonDirty && outEl?.value?.trim()) {
          try { coords = JSON.parse(outEl.value); } catch (_) { coords = null; }
        }
        if (!coords && stageVisible && (dgaActiveStudioGame === "global" || mountedId === dgaActiveStudioGame)) {
          coords = exportCurrentTableCoordinates();
        }
        if (!coords && outEl?.value?.trim()) {
          try { coords = JSON.parse(outEl.value); } catch (_) { coords = null; }
        }
        if (!coords) coords = exportCurrentTableCoordinates();
        let savedToDb = false;

        if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo() && dgaActiveStudioGame && dgaActiveStudioGame !== "global") {
          try {
            const client = window.DGA_Supabase.getClient();
            //=========This code for "Preserve cover blueprint when saving inspector coordinates"=========
            const targetGameId = dgaActiveStudioGame;
            const existing = await client.from("dga_games_catalog").select("table_layout_config").eq("game_id", targetGameId).maybeSingle();
            if (existing.error || !existing.data) throw existing.error || new Error("Catalog game not found.");
            const mergedPayload = { ...coords };
            if (Object.hasOwn(existing.data.table_layout_config || {}, "__cover_studio") && !Object.hasOwn(mergedPayload, "__cover_studio")) {
              mergedPayload.__cover_studio = existing.data.table_layout_config.__cover_studio;
            }
            //=========This code for "Preserve cover blueprint when saving inspector coordinates"=========
            const { data, error } = await client
              .from("dga_games_catalog")
              .update({ table_layout_config: mergedPayload })
              .eq("game_id", targetGameId)
              .select("game_id")
              .maybeSingle();

            if (!error && data) {
              savedToDb = true;
              dgaLayoutJsonDirty = false;
              const liveGame = window.DGA_Loader?.getCurrentGame?.();
              if (liveGame && liveGame.game_id === targetGameId) liveGame.table_layout_config = mergedPayload;
              const cachedGame = window.DGA_Lobby?.getCatalogGames?.()?.find((g) => g.game_id === targetGameId);
              if (cachedGame) cachedGame.table_layout_config = mergedPayload;
              if (stageVisible && mountedId === targetGameId && window.DGA_CADPersistence?.importCoordinatesPayload) {
                window.DGA_CADPersistence.importCoordinatesPayload(mergedPayload);
              }
            } else {
              throw error || new Error("No catalog row updated (check RLS permissions).");
            }
          } catch (dbErr) {
            console.warn("Dev Studio: Supabase catalog layout save error:", dbErr);
            setLayoutSaveStatus("❌ Save Failed", "#ef4444");
            return;
          }
        }

        setLayoutSaveStatus(savedToDb ? "✅ Saved" : "⚠️ Local Only", savedToDb ? "#10b981" : "#fbbf24");

        if (window.DGA_Utilities) {
          window.DGA_Utilities.pushActionLog({
            en: savedToDb
              ? "Dev Studio: Committed layout to catalog (" + dgaActiveStudioGame + ")."
              : "Dev Studio: Table layout coordinates exported locally.",
            ar: savedToDb
              ? "استوديو المطور: تم حفظ إحداثيات الطاولة في قاعدة البيانات."
              : "استوديو المطور: تم تصدير إحداثيات الطاولة محلياً."
          });
        }
      });
    }
  }

  //=========This code for "Zoom-Compensated Pointer Drag Behavior with Hardware Capture"=========
  function getTableCanvasScale() {
    const world = document.getElementById("dga_table_canvas_world");
    if (!world) return 1.0;
    const transform = window.getComputedStyle(world).transform;
    if (!transform || transform === "none") return 1.0;
    const match = transform.match(/^matrix\(([^,]+),/);
    if (match && match[1]) {
      const s = parseFloat(match[1]);
      if (!isNaN(s) && s > 0) return s;
    }
    return 1.0;
  }

  function attachInspectorDragBehavior(element) {
    if (element.getAttribute("data-dga-drag-bound") === "true") return;
    element.setAttribute("data-dga-drag-bound", "true");

    let dragging = false;
    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let startTop = 0;
    let scale = 1.0;

    element.addEventListener("pointerdown", function (e) {
      if (!dgaDragInspectorActive) return;
      e.stopPropagation();
      e.preventDefault();
      dragging = true;
      scale = getTableCanvasScale();
      startX = e.clientX;
      startY = e.clientY;
      startLeft = parseFloat(element.style.left) || element.offsetLeft || 0;
      startTop = parseFloat(element.style.top) || element.offsetTop || 0;
      try { element.setPointerCapture(e.pointerId); } catch (err) {}
    });

    element.addEventListener("pointermove", function (e) {
      if (!dragging || !dgaDragInspectorActive) return;
      e.stopPropagation();
      //=========This code for "Rotate inspector drag deltas into table coordinates"=========
      const delta = window.DGA_TableCamera?.screenDeltaToWorldDelta(e.clientX - startX, e.clientY - startY) || { x:(e.clientX - startX) / scale, y:(e.clientY - startY) / scale };
      const deltaX = delta.x, deltaY = delta.y;
      //=========This code for "Rotate inspector drag deltas into table coordinates"=========
      element.style.left = Math.round(startLeft + deltaX) + "px";
      element.style.top = Math.round(startTop + deltaY) + "px";
    });

    element.addEventListener("pointerup", function () {
      if (dragging) {
        dragging = false;
        exportCurrentTableCoordinates();
      }
    });

    element.addEventListener("pointercancel", function (e) {
      if (dragging) {
        dragging = false;
        try { element.releasePointerCapture(e.pointerId); } catch (err) {}
        exportCurrentTableCoordinates();
      }
    });
  }

  //=========This code for "Unified Element Coordinate Export with Layout CAD Delegation"=========
  function exportCurrentTableCoordinates() {
    const outEl = document.getElementById("dga_dev_layout_json_output");
    if (window.DGA_LayoutCAD && typeof window.DGA_LayoutCAD.exportCoordinatesPayload === "function") {
      return window.DGA_LayoutCAD.exportCoordinatesPayload();
    }
    const coords = {};
    document.querySelectorAll(".dga_deck_pile, .dga_token_pool, .dga_playmat_container, .dga_slot_zone, .dga_cad_spawned").forEach(function (el) {
      const id = el.id || "unnamed_node";
      coords[id] = {
        left: el.style.left || (el.offsetLeft + "px"),
        top: el.style.top || (el.offsetTop + "px"),
        width: el.style.width || "auto",
        height: el.style.height || "auto"
      };
    });

    if (outEl) {
      outEl.value = JSON.stringify(coords, null, 2);
    }
    return coords;
  }

  //=========This code for "Master Game Dropdown Population and Multi-Tab Context Switching"=========
  //=========This code for "Optional global scope when refreshing game selector"=========
  async function populateMasterGameSelector(forceGlobal = false) {
    const selectEl = document.getElementById("dga_dev_select_game");
    if (!selectEl) return;

    let games = [];
    if (window.DGA_Lobby && typeof window.DGA_Lobby.getCatalogGames === "function") {
      games = window.DGA_Lobby.getCatalogGames();
    }
    //=========This code for "Include unpublished games in the studio selector"=========
    if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
      try {
        const { data } = await window.DGA_Supabase.getClient().from("dga_games_catalog").select("game_id, title_en");
        if (Array.isArray(data)) games = data;
      } catch (e) {
        console.warn("Could not query catalog for dev selector:", e);
      }
    }
    //=========This code for "Include unpublished games in the studio selector"=========

    //=========This code for "Active Game Auto-Detection and Context Form Synchronization"=========
    selectEl.innerHTML = '<option value="global">Global (Platform Wide)</option>';

    if (Array.isArray(games)) {
      games.forEach(function (g) {
        const opt = document.createElement("option");
        opt.value = g.game_id;
        opt.textContent = (g.title_en || g.game_id) + " (" + g.game_id + ")";
        selectEl.appendChild(opt);
      });
    }

    const activeGame = (window.DGA_Loader && typeof window.DGA_Loader.getCurrentGame === "function")
      ? window.DGA_Loader.getCurrentGame()
      : null;
    const tableStage = document.getElementById("dga_table_stage_wrapper");
    const isInTable = tableStage && !tableStage.classList.contains("dga_hidden");

    let targetGameId = "global";
    if (!forceGlobal && isInTable && activeGame && activeGame.game_id) {
      targetGameId = activeGame.game_id;
      if (!Array.from(selectEl.options).some(function (o) { return o.value === targetGameId; })) {
        const opt = document.createElement("option");
        opt.value = targetGameId;
        opt.textContent = (activeGame.title_en || targetGameId) + " (" + targetGameId + ")";
        selectEl.appendChild(opt);
      }
    }

    selectEl.value = targetGameId;
    setStudioGameContext(targetGameId);

    selectEl.onchange = function () {
      setStudioGameContext(selectEl.value);
    };
  }
  //=========This code for "Optional global scope when refreshing game selector"=========

  function setStudioGameContext(gameId) {
    //=========This code for "Invalidate modular tab contexts on game switch"=========
    if (dgaActiveStudioGame !== (gameId || "global")) {
      window.DGA_DevCatalog?.invalidateExpansions?.();
      window.DGA_DevRulebook?.invalidate?.();
    }
    //=========This code for "Invalidate modular tab contexts on game switch"=========
    dgaActiveStudioGame = gameId || "global";
    //=========This code for "Synchronize Component Forger and Logic Forger game scope"=========
    window.DGA_ComponentForger?.setGameContext?.(dgaActiveStudioGame);
    window.DGA_LogicForger?.setGameContext?.(dgaActiveStudioGame);
    //=========This code for "Synchronize Component Forger and Logic Forger game scope"=========

    const tplGameInput = document.getElementById("dga_dev_tpl_game_id");
    if (tplGameInput) {
      tplGameInput.value = (dgaActiveStudioGame !== "global") ? dgaActiveStudioGame : "";
    }

    const uploadSlugInput = document.getElementById("dga_dev_upload_game_slug");
    if (uploadSlugInput) {
      uploadSlugInput.value = (dgaActiveStudioGame !== "global") ? dgaActiveStudioGame : "";
    }

    //=========This code for "Delegate game context refresh to modular Dev Studio tabs"=========
    window.DGA_DevStorage?.onGameContextChange?.();
    window.DGA_DevCatalog?.updateContext?.();
    window.DGA_DevRulebook?.refresh?.();
    //=========This code for "Delegate game context refresh to modular Dev Studio tabs"=========
  }

  return {
    //=========This code for "Expose Dev Studio coordinator APIs for modular tabs"=========
    initDevStudio: initDevStudio,
    showNoticeModal: showNoticeModal,
    showConfirmModal: showConfirmModal,
    studioNotice: studioNotice,
    getActiveGame: function () { return dgaActiveStudioGame; },
    setActiveGame: function (gid) { dgaActiveStudioGame = gid || "global"; },
    setStudioGameContext: setStudioGameContext,
    populateMasterGameSelector: populateMasterGameSelector
    //=========This code for "Expose Dev Studio coordinator APIs for modular tabs"=========
  };
})();

//=========This code for "Master Platform Bootstrap on DOMContentLoaded"=========
document.addEventListener("DOMContentLoaded", async function () {
  if (window.DGA_I18n) window.DGA_I18n.initI18n();
  if (window.DGA_Supabase) await window.DGA_Supabase.initSupabase();
  if (window.DGA_Utilities) window.DGA_Utilities.initUtilities();
  if (window.DGA_CardRenderer) window.DGA_CardRenderer.initCardInspectBindings();
  if (window.DGA_TableViewport) window.DGA_TableViewport.initTableViewport();
  if (window.DGA_Comms) window.DGA_Comms.initComms();
  window.DGA_TableFeatures?.init();
//=========This code for "Bootstrap Layout CAD in Master Page Load Sequence"=========
  if (window.DGA_Loader) window.DGA_Loader.initLoaderBindings();
  if (window.DGA_Lobby) await window.DGA_Lobby.initLobby();
  if (window.DGA_LayoutCAD) window.DGA_LayoutCAD.initLayoutCAD();
  if (window.DGA_DevStudio) window.DGA_DevStudio.initDevStudio();
});
