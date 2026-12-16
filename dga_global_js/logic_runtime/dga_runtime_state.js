//=========This code for "DGA Logic Runtime: Shared Context, Instancing & Per-Seat Privacy"=========
window.DGA_RuntimeState = (function () {
  "use strict";

  const ctx = {
    activeGameMeta: null,
    activeRoom: null,
    logicConfig: null,
    layoutConfig: {},
    elementsById: new Map(),
    masterState: null,
    clientView: null,
    pendingTimers: new Set(),
    syncRetryTimer: null,
    bootVersion: 0
  };

  const myProfile = () => window.DGA_Supabase?.getCurrentProfile?.() || { id: "guest", dga_username: "Guest" };
  const seats = () => Array.isArray(ctx.activeRoom?.seats_config) ? ctx.activeRoom.seats_config : [];
  const activeSeats = () => seats().filter((s) => (s.seat_type === "human" || s.seat_type === "bot") && (s.user_id || s.seat_type === "bot"));

  function getMySeat() {
    const uid = myProfile().id;
    return seats().find((s) => s.seat_type === "human" && s.user_id === uid) || null;
  }

  function isAuthority() {
    if (!ctx.activeRoom || !ctx.activeRoom.host_user_id) return true;
    if (window.DGA_Supabase?.isOfflineDemo?.()) return true;
    return ctx.activeRoom.host_user_id === myProfile().id;
  }

  function scheduleTimer(fn, delay) {
    const id = setTimeout(() => {
      ctx.pendingTimers.delete(id);
      fn();
    }, delay);
    ctx.pendingTimers.add(id);
    return id;
  }

  function clearAllTimers() {
    for (const id of ctx.pendingTimers) clearTimeout(id);
    ctx.pendingTimers.clear();
    if (ctx.syncRetryTimer) {
      clearInterval(ctx.syncRetryTimer);
      ctx.syncRetryTimer = null;
    }
  }

  function parseJsonSafe(val, fallback) {
    if (!val) return fallback;
    if (typeof val === "object") return structuredClone(val);
    try { return JSON.parse(val); } catch (_) { return fallback; }
  }

  //=========This code for "Extract Runtime Containers from CAD table_layout_config"=========
  function extractCadContainers(rawLayout) {
    const layout = parseJsonSafe(rawLayout, {});
    const out = {};
    if (!layout || typeof layout !== "object") return out;
    Object.entries(layout).forEach(([nodeId, nodeCfg]) => {
      if (nodeId.startsWith("__") || !nodeCfg || typeof nodeCfg !== "object") return;
      const lr = nodeCfg.logicRole;
      if (!lr || typeof lr !== "object" || !lr.role || lr.role === "none") return;

      const mapped = {
        role: lr.role,
        visibility: lr.visibility || (lr.role === "deck" || lr.role === "draw_bag" ? "hidden" : "public"),
        ownerSeat: lr.ownerSeat ?? null,
        bindVar: lr.bindVar || null,
        tokenElementId: lr.tokenElementId || null,
        stackOrder: lr.stackOrder || "asc",
        shuffleOnStart: lr.shuffleOnStart !== undefined ? Boolean(lr.shuffleOnStart) : (lr.role === "draw_bag"),
        showCountBadge: lr.showCountBadge !== undefined ? Boolean(lr.showCountBadge) : (lr.role === "deck" || lr.role === "discard" || lr.role === "draw_bag"),
        allowClickDraw: Boolean(lr.allowClickDraw),
        displayStyle: lr.displayStyle || "top_card",
        allowClickInspect: lr.allowClickInspect !== false,
        layoutMode: lr.layoutMode || "top_card",
        //=========This code for "Preserve Configurable Tucked Stack Properties on CAD Containers"=========
        tuckDirection: lr.tuckDirection || null,
        tuckUnit: lr.tuckUnit || null,
        tuckStep: lr.tuckStep != null ? Number(lr.tuckStep) : null,
        tuckKeepSize: lr.tuckKeepSize !== undefined ? Boolean(lr.tuckKeepSize) : undefined,
        //=========This code for "Preserve Configurable Tucked Stack Properties on CAD Containers"=========
        //=========This code for "Preserve Interactive Seat Badge Style, Card Aspect Ratio & Custom Surface Style on CAD Containers"=========
        showOwnerName: Boolean(lr.showOwnerName),
        //=========This code for "Preserve hideWhenSeatEmpty in Extracted CAD Containers"=========
        hideWhenSeatEmpty: Boolean(lr.hideWhenSeatEmpty),
        //=========This code for "Preserve hideWhenSeatEmpty in Extracted CAD Containers"=========
        ownerNamePos: lr.ownerNamePos || "top_center",
        badgeFormat: lr.badgeFormat || "seat_name_status",
        badgeShape: lr.badgeShape || "rounded",
        badgeBgColor: lr.badgeBgColor || null,
        badgeBorderColor: lr.badgeBorderColor || null,
        badgeTextColor: lr.badgeTextColor || null,
        badgeStatusColor: lr.badgeStatusColor || null,
        constrainCardAspect: Boolean(lr.constrainCardAspect),
        cardWidth: lr.cardWidth != null ? Number(lr.cardWidth) : null,
        cardHeight: lr.cardHeight != null ? Number(lr.cardHeight) : null,
        slotBgColor: lr.slotBgColor || null,
        slotBorderColor: lr.slotBorderColor || null,
        slotBorderStyle: lr.slotBorderStyle || null,
        //=========This code for "Preserve Interactive Seat Badge Style, Card Aspect Ratio & Custom Surface Style on CAD Containers"=========
        //=========This code for "Preserve Per-Container Click & Hold Gesture Mode Override"=========
        gestureMode: lr.gestureMode || "inherit",
        //=========This code for "Preserve Per-Container Click & Hold Gesture Mode Override"=========
        capacity: Number.isFinite(Number(lr.capacity)) && Number(lr.capacity) > 0 ? Number(lr.capacity) : null,
        allowHandDrop: Boolean(lr.allowHandDrop),
        autoFlipFaceUp: lr.autoFlipFaceUp !== false,
        countSource: lr.countSource || (lr.initialCount != null && !lr.bindVar ? "fixed" : "bind_var"),
        initialCount: lr.initialCount != null ? Number(lr.initialCount) : null,
        maxVisibleChips: lr.maxVisibleChips != null ? Number(lr.maxVisibleChips) : 12,
        infiniteSupply: Boolean(lr.infiniteSupply),
        allowClickSpend: Boolean(lr.allowClickSpend),
        autoBindSeat: lr.autoBindSeat !== false,
        allowDynamicUpdates: lr.allowDynamicUpdates !== false,
        returnOnReset: Boolean(lr.returnOnReset),
        draggable: lr.draggable !== false,
        rotatable: Boolean(lr.rotatable),
        snapToNodes: lr.snapToNodes !== false,
        labelEn: lr.labelEn || "",
        labelAr: lr.labelAr || "",
        disabledAtStart: Boolean(lr.disabledAtStart),
        hideForSpectators: lr.hideForSpectators !== false,
        singleUse: Boolean(lr.singleUse),
        prefixEn: lr.prefixEn || "",
        prefixAr: lr.prefixAr || "",
        bindExpr: lr.bindExpr || ""
      };

      const val = (lr.filterValue || "").trim();
      if (lr.filterMode === "subtype" && val) mapped.filterSubtype = val;
      else if (lr.filterMode === "template" && val) mapped.filterTemplateId = val;
      else if (lr.filterMode === "category" && val) mapped.filterCategory = val;
      else if (lr.filterMode === "element_id" && val) {
        mapped.elementIds = val.split(",").map((s) => s.trim()).filter(Boolean);
        if ((lr.role === "token_pool" || lr.role === "pawn") && mapped.elementIds[0]) {
          mapped.tokenElementId = mapped.elementIds[0];
        }
      }
      out[nodeId] = mapped;

      //=========This code for "Auto-Register Forged Playmat card_slot Sockets as Runtime Containers"=========
      if (nodeCfg.forgedElementId && lr.role === "playmat") {
        const elRow = ctx.elementsById.get(nodeCfg.forgedElementId);
        const tpl = elRow?.template_id ? window.DGA_CardRenderer?.getTemplateById?.(elRow.template_id) : null;
        const mergedSockets = new Map();
        [tpl?.layer_stack_config?.sockets, elRow?.payload_data?.custom_sockets].forEach((list) => {
          if (Array.isArray(list)) {
            list.forEach((s) => {
              if (s?.socket_id) mergedSockets.set(s.socket_id, s);
            });
          }
        });
        mergedSockets.forEach((socket) => {
          if ((socket.kind || "card_slot") !== "card_slot" || !socket.socket_id) return;
          const sockDomId = nodeId + "__" + socket.socket_id;
          if (!Object.prototype.hasOwnProperty.call(layout, sockDomId) && !out[sockDomId]) {
            out[sockDomId] = {
              role: "slot",
              visibility: "public",
              ownerSeat: lr.ownerSeat ?? null,
              hideWhenSeatEmpty: Boolean(lr.hideWhenSeatEmpty),
              layoutMode: socket.layout_mode || "top_card",
              tuckDirection: socket.tuck_direction || "down",
              tuckUnit: socket.tuck_unit || "px",
              tuckStep: Number(socket.tuck_step) || 24,
              tuckKeepSize: socket.tuck_keep_size !== false,
              constrainCardAspect: socket.constrain_card_aspect === true,
              autoFlipFaceUp: true,
              showCountBadge: false
            };
          }
        });
      }
      //=========This code for "Auto-Register Forged Playmat card_slot Sockets as Runtime Containers"=========
    });
    return out;
  }

  function hasActiveLogic(gameMeta) {
    const cfg = parseJsonSafe(gameMeta?.logic_config, {});
    const cadContainers = extractCadContainers(gameMeta?.table_layout_config);
    return Boolean(
      Object.keys(cadContainers).length > 0 ||
      (cfg &&
        typeof cfg === "object" &&
        (
          (cfg.containers && Object.keys(cfg.containers).length > 0) ||
          (Array.isArray(cfg.rules) && cfg.rules.length > 0) ||
          (cfg.variables && Object.keys(cfg.variables).length > 0) ||
          cfg.enabled === true
        ))
    );
  }
  //=========This code for "Extract Runtime Containers from CAD table_layout_config"=========

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  async function preloadGameElements(gameId) {
    ctx.elementsById.clear();
    if (!gameId || !window.DGA_Supabase || window.DGA_Supabase.isOfflineDemo()) return;
    const client = window.DGA_Supabase.getClient();
    if (!client) return;
    try {
      //=========This code for "Ensure Game Templates Loaded Before Playmat Socket Extraction"=========
      if (window.DGA_CardRenderer?.loadGameTemplates) {
        await window.DGA_CardRenderer.loadGameTemplates(gameId);
      }
      //=========This code for "Ensure Game Templates Loaded Before Playmat Socket Extraction"=========
      const { data, error } = await client.from("dga_game_elements").select("*").eq("game_id", gameId);
      if (error) throw error;
      //=========This code for "Prioritized Visual Asset Preload and Throttled Background Deck Warmup"=========
      const bootVer = ctx.bootVersion;
      //=========This code for "Filter Preloaded Elements by Active Room Expansions"=========
      const rawActiveExpansions = ctx.activeRoom?.active_expansions || ctx.activeRoom?.public_board_state?.__active_expansions || [];
      const activeExpSet = new Set(Array.isArray(rawActiveExpansions) ? rawActiveExpansions : []);
      const filteredRows = (data || []).filter((row) => !row?.expansion_id || activeExpSet.has(row.expansion_id));
      const sortedRows = filteredRows.slice().sort((a, b) =>
      //=========This code for "Filter Preloaded Elements by Active Room Expansions"=========
        String(a?.element_id || "").localeCompare(String(b?.element_id || ""), undefined, { numeric: true, sensitivity: "base" })
      );
      sortedRows.forEach((row) => {
        if (row?.element_id) ctx.elementsById.set(row.element_id, row);
      });

      const prepareFn = window.DGA_CardRenderer?.prepareCardAssets;
      if (typeof prepareFn === "function" && sortedRows.length > 0) {
        const priorityFrontIds = new Set();
        const uniqueBackByTpl = new Map();

        sortedRows.forEach((row) => {
          if (!row?.element_id) return;
          if (["token", "playmat", "board", "tile"].includes(row.element_category)) {
            priorityFrontIds.add(row.element_id);
          }
          if (row.template_id && !uniqueBackByTpl.has(row.template_id)) {
            uniqueBackByTpl.set(row.template_id, row);
          }
        });

        const cadDefs = extractCadContainers(ctx.layoutConfig);
        Object.values(cadDefs).forEach((cfg) => {
          if (cfg.tokenElementId) priorityFrontIds.add(cfg.tokenElementId);
          if (Array.isArray(cfg.elementIds)) cfg.elementIds.forEach((id) => priorityFrontIds.add(id));
          if (cfg.visibility === "public") {
            const matched = resolveMatchingElements(cfg);
            if (matched[0]?.element_id) priorityFrontIds.add(matched[0].element_id);
          }
        });

        const priorityTasks = [];
        priorityFrontIds.forEach((id) => {
          const row = ctx.elementsById.get(id);
          if (row) priorityTasks.push(prepareFn(row, null, "front").catch(() => {}));
        });
        uniqueBackByTpl.forEach((row) => {
          priorityTasks.push(prepareFn(row, null, "back").catch(() => {}));
        });

        await Promise.all(priorityTasks);
        if (bootVer !== ctx.bootVersion) return;

        const deferredRows = sortedRows.filter((row) => row?.element_id && !priorityFrontIds.has(row.element_id));
        if (deferredRows.length > 0) {
          scheduleTimer(async () => {
            const batchSize = 4;
            for (let i = 0; i < deferredRows.length; i += batchSize) {
              if (bootVer !== ctx.bootVersion) return;
              const chunk = deferredRows.slice(i, i + batchSize);
              await Promise.all(chunk.map((row) => prepareFn(row, null, "front").catch(() => {})));
            }
          }, 350);
        }
      }
      //=========This code for "Prioritized Visual Asset Preload and Throttled Background Deck Warmup"=========
    } catch (err) {
      console.warn("[DGA_RuntimeState] Could not preload game elements:", err);
    }
  }

  function resolveMatchingElements(cfg) {
    const all = Array.from(ctx.elementsById.values());
    let matched = [];
    if (Array.isArray(cfg.elementIds) && cfg.elementIds.length) {
      matched = cfg.elementIds.map((id) => ctx.elementsById.get(id)).filter(Boolean);
    } else if (cfg.filterSubtype) {
      matched = all.filter((r) => (r.element_subtype || "").toLowerCase() === String(cfg.filterSubtype).toLowerCase());
    } else if (cfg.filterTemplateId) {
      matched = all.filter((r) => r.template_id === cfg.filterTemplateId);
    } else if (cfg.filterCategory) {
      matched = all.filter((r) => (r.element_category || "").toLowerCase() === String(cfg.filterCategory).toLowerCase());
    }
    const order = cfg.stackOrder || "asc";
    if (order === "asc") {
      matched = matched.slice().sort((a, b) =>
        String(a.element_id || "").localeCompare(String(b.element_id || ""), undefined, { numeric: true, sensitivity: "base" })
      );
    } else if (order === "desc") {
      matched = matched.slice().sort((a, b) =>
        String(b.element_id || "").localeCompare(String(a.element_id || ""), undefined, { numeric: true, sensitivity: "base" })
      );
    }
    return matched;
  }

  function buildInitialMasterState() {
    const vars = {};
    Object.entries(ctx.logicConfig.variables || {}).forEach(([key, def]) => {
      vars[key] = def && typeof def === "object" && Object.hasOwn(def, "initial") ? structuredClone(def.initial) : def;
    });

    const seatVars = {};
    activeSeats().forEach((seat) => {
      const perSeat = {};
      Object.entries(ctx.logicConfig.seat_variables || {}).forEach(([key, def]) => {
        perSeat[key] = def && typeof def === "object" && Object.hasOwn(def, "initial") ? structuredClone(def.initial) : def;
      });
      //=========This code for "Initialize Per-Seat seat_color in Runtime seatVars"=========
      if (!Object.prototype.hasOwnProperty.call(perSeat, "seat_color")) {
        perSeat.seat_color = seat.seat_color || "#3b82f6";
      }
      //=========This code for "Initialize Per-Seat seat_color in Runtime seatVars"=========
      seatVars[seat.seat_index] = perSeat;
    });

    const instances = {};
    const containers = {};
    let instanceSeq = 1;

    activeSeats().forEach((seat) => {
      const handId = "hand_seat_" + seat.seat_index;
      containers[handId] = {
        id: handId,
        role: "hand",
        visibility: "owner_only",
        ownerSeat: seat.seat_index,
        accepts: [],
        capacity: null,
        items: []
      };
    });

    //=========This code for "Merge CAD Gameplay Role Containers with logic_config"=========
    const mergedContainerDefs = {
      ...extractCadContainers(ctx.layoutConfig),
      ...(ctx.logicConfig.containers || {})
    };
    Object.entries(mergedContainerDefs).forEach(([cid, cfg]) => {
    //=========This code for "Merge CAD Gameplay Role Containers with logic_config"=========
      const container = {
        id: cid,
        role: cfg.role || "slot",
        visibility: cfg.visibility || (cfg.role === "deck" || cfg.role === "draw_bag" ? "hidden" : "public"),
        ownerSeat: cfg.ownerSeat ?? null,
        accepts: Array.isArray(cfg.accepts) ? cfg.accepts.slice() : [],
        capacity: cfg.capacity ?? null,
        bindVar: cfg.bindVar || null,
        tokenElementId: cfg.tokenElementId || null,
        shuffleOnStart: cfg.shuffleOnStart !== undefined ? Boolean(cfg.shuffleOnStart) : (cfg.role === "draw_bag"),
        showCountBadge: cfg.showCountBadge !== undefined ? Boolean(cfg.showCountBadge) : (cfg.role === "deck" || cfg.role === "discard" || cfg.role === "draw_bag"),
        allowClickDraw: Boolean(cfg.allowClickDraw),
        displayStyle: cfg.displayStyle || "top_card",
        allowClickInspect: cfg.allowClickInspect !== false,
        layoutMode: cfg.layoutMode || "top_card",
        //=========This code for "Preserve Configurable Tucked Stack Properties in Master State"=========
        tuckDirection: cfg.tuckDirection || null,
        tuckUnit: cfg.tuckUnit || null,
        tuckStep: cfg.tuckStep != null ? Number(cfg.tuckStep) : null,
        tuckKeepSize: cfg.tuckKeepSize !== undefined ? Boolean(cfg.tuckKeepSize) : undefined,
        //=========This code for "Preserve Configurable Tucked Stack Properties in Master State"=========
        //=========This code for "Preserve Interactive Seat Badge Style, Card Aspect Ratio & Custom Surface Style in Master State"=========
        showOwnerName: Boolean(cfg.showOwnerName),
        //=========This code for "Preserve hideWhenSeatEmpty in Master State Containers"=========
        hideWhenSeatEmpty: Boolean(cfg.hideWhenSeatEmpty),
        //=========This code for "Preserve hideWhenSeatEmpty in Master State Containers"=========
        ownerNamePos: cfg.ownerNamePos || "top_center",
        badgeFormat: cfg.badgeFormat || "seat_name_status",
        badgeShape: cfg.badgeShape || "rounded",
        badgeBgColor: cfg.badgeBgColor || null,
        badgeBorderColor: cfg.badgeBorderColor || null,
        badgeTextColor: cfg.badgeTextColor || null,
        badgeStatusColor: cfg.badgeStatusColor || null,
        constrainCardAspect: Boolean(cfg.constrainCardAspect),
        cardWidth: cfg.cardWidth != null ? Number(cfg.cardWidth) : null,
        cardHeight: cfg.cardHeight != null ? Number(cfg.cardHeight) : null,
        slotBgColor: cfg.slotBgColor || null,
        slotBorderColor: cfg.slotBorderColor || null,
        slotBorderStyle: cfg.slotBorderStyle || null,
        //=========This code for "Preserve Interactive Seat Badge Style, Card Aspect Ratio & Custom Surface Style in Master State"=========
        //=========This code for "Preserve Per-Container Click & Hold Gesture Mode Override in Master State"=========
        gestureMode: cfg.gestureMode || "inherit",
        //=========This code for "Preserve Per-Container Click & Hold Gesture Mode Override in Master State"=========
        allowHandDrop: Boolean(cfg.allowHandDrop),
        autoFlipFaceUp: cfg.autoFlipFaceUp !== false,
        countSource: cfg.countSource || (cfg.initialCount != null && !cfg.bindVar ? "fixed" : "bind_var"),
        initialCount: cfg.initialCount != null ? Number(cfg.initialCount) : null,
        maxVisibleChips: cfg.maxVisibleChips != null ? Number(cfg.maxVisibleChips) : 12,
        infiniteSupply: Boolean(cfg.infiniteSupply),
        allowClickSpend: Boolean(cfg.allowClickSpend),
        autoBindSeat: cfg.autoBindSeat !== false,
        allowDynamicUpdates: cfg.allowDynamicUpdates !== false,
        returnOnReset: Boolean(cfg.returnOnReset),
        draggable: cfg.draggable !== false,
        rotatable: Boolean(cfg.rotatable),
        snapToNodes: cfg.snapToNodes !== false,
        labelEn: cfg.labelEn || "",
        labelAr: cfg.labelAr || "",
        disabledAtStart: Boolean(cfg.disabledAtStart),
        disabled: Boolean(cfg.disabledAtStart),
        hideForSpectators: cfg.hideForSpectators !== false,
        singleUse: Boolean(cfg.singleUse),
        prefixEn: cfg.prefixEn || "",
        prefixAr: cfg.prefixAr || "",
        bindExpr: cfg.bindExpr || "",
        items: []
      };

      const matchingRows = resolveMatchingElements(cfg);
      matchingRows.forEach((row) => {
        const copies = Math.max(1, Number(cfg.copiesPerElement ?? row.quantity_in_box) || 1);
        for (let i = 0; i < copies; i++) {
          const instId = "inst_" + (instanceSeq++);
          instances[instId] = {
            instanceId: instId,
            elementId: row.element_id,
            templateId: row.template_id || null,
            category: row.element_category || "card",
            subtype: row.element_subtype || "",
            faceUp: container.visibility === "public",
            tapped: false,
            containerId: cid,
            ownerSeat: container.ownerSeat,
            props: structuredClone(row.payload_data || {})
          };
          container.items.push(instId);
        }
      });

      //=========This code for "Respect Role-Specific Shuffle Setting Without Hardcoded Deck Override"=========\r
      if (container.shuffleOnStart) {
        container.items = shuffleArray(container.items);
      }
      //=========This code for "Respect Role-Specific Shuffle Setting Without Hardcoded Deck Override"=========\r
      containers[cid] = container;
    });

    return {
      version: 1,
      gameId: ctx.activeGameMeta.game_id,
      vars,
      seatVars,
      containers,
      instances,
      //=========This code for "Synced Runtime Element Transforms State"=========\r
      elementTransforms: {},
      //=========This code for "Multi-Pawn Zone Occupancy Map in Master State"=========
      pawnZones: {},
      //=========This code for "Multi-Pawn Zone Occupancy Map in Master State"=========
      //=========This code for "Synced Runtime Element Transforms State"=========\r
      activeTurnSeat: activeSeats()[0]?.seat_index ?? null,
      inputLocked: false,
      ended: false,
      winner: null
    };
  }

  function serializeInstanceForViewer(inst, canSeeFront) {
    if (!inst) return null;
    if (!canSeeFront) {
      //=========This code for "Preserve Safe Back-Face Clue Properties on Hidden Instances"=========
      const safeBackProps = Object.fromEntries(
        Object.entries(inst.props || {}).filter(([k]) => k.startsWith("clue_") || k.startsWith("back_"))
      );
      return {
        instanceId: inst.instanceId,
        templateId: inst.templateId,
        category: inst.category,
        faceUp: false,
        hidden: true,
        props: safeBackProps
      };
      //=========This code for "Preserve Safe Back-Face Clue Properties on Hidden Instances"=========
    }
    return {
      instanceId: inst.instanceId,
      elementId: inst.elementId,
      templateId: inst.templateId,
      category: inst.category,
      subtype: inst.subtype,
      faceUp: true,
      tapped: inst.tapped,
      ownerSeat: inst.ownerSeat,
      props: inst.props
    };
  }

  function buildViewForSeat(viewerSeatIndex) {
    if (!ctx.masterState) return null;
    const publicContainers = {};
    const myHand = [];

    Object.values(ctx.masterState.containers).forEach((c) => {
      if (c.role === "hand") {
        if (viewerSeatIndex !== null && c.ownerSeat === viewerSeatIndex) {
          c.items.forEach((id) => {
            const inst = ctx.masterState.instances[id];
            if (inst) myHand.push(serializeInstanceForViewer(inst, true));
          });
        }
        publicContainers[c.id] = {
          id: c.id,
          role: c.role,
          ownerSeat: c.ownerSeat,
          count: c.items.length
        };
        return;
      }

      //=========This code for "Support Teammates-Only (others_only) Slot Visibility"=========
      const isPublic = c.visibility === "public" ||
        (c.visibility === "owner_only" && viewerSeatIndex !== null && c.ownerSeat === viewerSeatIndex) ||
        (c.visibility === "others_only" && (viewerSeatIndex === null || c.ownerSeat !== viewerSeatIndex));
      //=========This code for "Support Teammates-Only (others_only) Slot Visibility"=========
      publicContainers[c.id] = {
        id: c.id,
        role: c.role,
        visibility: c.visibility,
        ownerSeat: c.ownerSeat,
        bindVar: c.bindVar,
        tokenElementId: c.tokenElementId,
        showCountBadge: c.showCountBadge,
        allowClickDraw: c.allowClickDraw,
        displayStyle: c.displayStyle,
        allowClickInspect: c.allowClickInspect,
        layoutMode: c.layoutMode,
        //=========This code for "Preserve Configurable Tucked Stack Properties in Seat View"=========
        tuckDirection: c.tuckDirection || null,
        tuckUnit: c.tuckUnit || null,
        tuckStep: c.tuckStep != null ? Number(c.tuckStep) : null,
        tuckKeepSize: c.tuckKeepSize !== undefined ? Boolean(c.tuckKeepSize) : undefined,
        //=========This code for "Preserve Configurable Tucked Stack Properties in Seat View"=========
        //=========This code for "Preserve Interactive Seat Badge Style, Card Aspect Ratio & Custom Surface Style in Seat View"=========
        showOwnerName: Boolean(c.showOwnerName),
        //=========This code for "Preserve hideWhenSeatEmpty in Per-Seat View"=========
        hideWhenSeatEmpty: Boolean(c.hideWhenSeatEmpty),
        //=========This code for "Preserve hideWhenSeatEmpty in Per-Seat View"=========
        ownerNamePos: c.ownerNamePos || "top_center",
        badgeFormat: c.badgeFormat || "seat_name_status",
        badgeShape: c.badgeShape || "rounded",
        badgeBgColor: c.badgeBgColor || null,
        badgeBorderColor: c.badgeBorderColor || null,
        badgeTextColor: c.badgeTextColor || null,
        badgeStatusColor: c.badgeStatusColor || null,
        constrainCardAspect: Boolean(c.constrainCardAspect),
        cardWidth: c.cardWidth != null ? Number(c.cardWidth) : null,
        cardHeight: c.cardHeight != null ? Number(c.cardHeight) : null,
        slotBgColor: c.slotBgColor || null,
        slotBorderColor: c.slotBorderColor || null,
        slotBorderStyle: c.slotBorderStyle || null,
        //=========This code for "Preserve Interactive Seat Badge Style, Card Aspect Ratio & Custom Surface Style in Seat View"=========
        //=========This code for "Preserve Per-Container Click & Hold Gesture Mode Override in Seat View"=========
        gestureMode: c.gestureMode || "inherit",
        //=========This code for "Preserve Per-Container Click & Hold Gesture Mode Override in Seat View"=========
        capacity: c.capacity,
        allowHandDrop: c.allowHandDrop,
        autoFlipFaceUp: c.autoFlipFaceUp,
        countSource: c.countSource,
        initialCount: c.initialCount,
        maxVisibleChips: c.maxVisibleChips,
        infiniteSupply: c.infiniteSupply,
        allowClickSpend: c.allowClickSpend,
        autoBindSeat: c.autoBindSeat,
        allowDynamicUpdates: c.allowDynamicUpdates,
        returnOnReset: c.returnOnReset,
        draggable: c.draggable,
        rotatable: c.rotatable,
        snapToNodes: c.snapToNodes,
        labelEn: c.labelEn,
        labelAr: c.labelAr,
        disabledAtStart: c.disabledAtStart,
        disabled: c.disabled,
        hideForSpectators: c.hideForSpectators,
        singleUse: c.singleUse,
        prefixEn: c.prefixEn,
        prefixAr: c.prefixAr,
        bindExpr: c.bindExpr,
        count: c.items.length,
        items: c.items.map((id) => serializeInstanceForViewer(ctx.masterState.instances[id], isPublic)).filter(Boolean)
      };
    });

    return {
      version: ctx.masterState.version,
      gameId: ctx.masterState.gameId,
      vars: structuredClone(ctx.masterState.vars),
      seatVars: structuredClone(ctx.masterState.seatVars),
      containers: publicContainers,
      //=========This code for "Include Element Transforms in Per-Seat Snapshot"=========\r
      elementTransforms: structuredClone(ctx.masterState.elementTransforms || {}),
      //=========This code for "Include Multi-Pawn Zone Occupancy Map in Per-Seat View"=========
      pawnZones: structuredClone(ctx.masterState.pawnZones || {}),
      //=========This code for "Include Multi-Pawn Zone Occupancy Map in Per-Seat View"=========
      //=========This code for "Include Element Transforms in Per-Seat Snapshot"=========\r
      //=========This code for "Include Room Seats Snapshot in Per-Seat View"=========
      seats: structuredClone(seats()),
      //=========This code for "Include Room Seats Snapshot in Per-Seat View"=========
      mySeatIndex: viewerSeatIndex,
      myHand,
      activeTurnSeat: ctx.masterState.activeTurnSeat,
      inputLocked: ctx.masterState.inputLocked,
      ended: ctx.masterState.ended,
      winner: ctx.masterState.winner
    };
  }

  function resetContext() {
    ctx.bootVersion++;
    clearAllTimers();
    ctx.activeGameMeta = null;
    ctx.activeRoom = null;
    ctx.logicConfig = null;
    ctx.layoutConfig = {};
    ctx.elementsById.clear();
    ctx.masterState = null;
    ctx.clientView = null;
  }

  return {
    getContext: () => ctx,
    myProfile,
    seats,
    activeSeats,
    getMySeat,
    isAuthority,
    scheduleTimer,
    clearAllTimers,
    parseJsonSafe,
    hasActiveLogic,
    shuffleArray,
    preloadGameElements,
    buildInitialMasterState,
    buildViewForSeat,
    resetContext
  };
})();
