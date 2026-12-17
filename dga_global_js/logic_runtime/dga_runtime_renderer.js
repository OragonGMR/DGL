//=========This code for "DGA Logic Runtime: Viewport Containers, Hand Drawer & Flight Animations"=========
window.DGA_RuntimeRenderer = (function () {
  "use strict";

  const stateApi = () => window.DGA_RuntimeState;
  const ctxState = () => stateApi().getContext();

  //=========This code for "Derive darker border-shadow shade from seat color"=========
  function darkenHexColor(hex, factor = 0.42) {
    const m = String(hex || "").trim().match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
    if (!m) return "#090d16";
    const r = Math.max(0, Math.min(255, Math.round(parseInt(m[1], 16) * factor)));
    const g = Math.max(0, Math.min(255, Math.round(parseInt(m[2], 16) * factor)));
    const b = Math.max(0, Math.min(255, Math.round(parseInt(m[3], 16) * factor)));
    return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
  }
  //=========This code for "Derive darker border-shadow shade from seat color"=========

  function renderClientView(animEvents = []) {
    const view = ctxState().clientView;
    if (!view) return;
    const lang = window.DGA_I18n?.getLanguage?.() || "en";

    Object.values(view.containers).forEach((c) => {
      if (c.role === "hand") return;
      const domEl = document.getElementById(c.id);
      if (!domEl) return;

      //=========This code for "Auto-Hide Empty Seat Zones & Sync Forged Playmat Seat Color/Name"=========
      const seatsList = Array.isArray(view.seats) ? view.seats : (ctxState().activeRoom?.seats_config || []);
      const ownerSeatObj = c.ownerSeat != null
        ? seatsList.find((s) => Number(s.seat_index) === Number(c.ownerSeat))
        : null;
      const isOwnerSeatOccupied = Boolean(
        ownerSeatObj && ((ownerSeatObj.seat_type === "human" && ownerSeatObj.user_id) || ownerSeatObj.seat_type === "bot")
      );
      if (["playmat", "slot", "pawn"].includes(c.role) && c.ownerSeat != null && c.hideWhenSeatEmpty) {
        const isCadActive = Boolean(window.DGA_LayoutCAD?.isCADActive?.());
        if (!isCadActive && !isOwnerSeatOccupied) {
          domEl.style.display = "none";
          return;
        }
        if (domEl.style.display === "none") domEl.style.display = "";
      }
      if (c.role === "playmat" && c.ownerSeat != null && isOwnerSeatOccupied && c.autoBindSeat !== false && c.allowDynamicUpdates !== false && domEl._dgaForgedState) {
        const nextSeatColor = ownerSeatObj.seat_color || "#3b82f6";
        const nextOwnerName = ownerSeatObj.display_name || ("Seat " + c.ownerSeat);
        if (domEl.dataset.dgaBoundSeatColor !== nextSeatColor || domEl.dataset.dgaBoundOwnerName !== nextOwnerName) {
          domEl.dataset.dgaBoundSeatColor = nextSeatColor;
          domEl.dataset.dgaBoundOwnerName = nextOwnerName;
          //=========This code for "Sync seat_color and seat_color_dark to forged playmats"=========
          const nextSeatColorDark = darkenHexColor(nextSeatColor, 0.38);
          window.DGA_TableViewport?.refreshForgedComponent?.(c.id, {
            payload_data: { seat_color: nextSeatColor, seat_color_dark: nextSeatColorDark, owner_name: nextOwnerName }
          });
          //=========This code for "Sync seat_color and seat_color_dark to forged playmats"=========
        }
      }
      //=========This code for "Auto-Hide Empty Seat Zones & Sync Forged Playmat Seat Color/Name"=========

      if (c.role === "token_pool") {
        renderTokenPool(domEl, c, view);
      } else if (c.role === "deck" || c.role === "draw_bag") {
        renderDeckCountBadge(domEl, c, lang);
      } else if (c.role === "slot" || c.role === "discard") {
        renderSlotOrDiscardContainer(domEl, c, lang);
        //=========This code for "Highlight active turn seat hand slot and render interactive seat badge"=========
        if (c.role === "slot" && c.ownerSeat != null) {
          const isActiveTurn = view.vars?.turn_seat != null && Number(c.ownerSeat) === Number(view.vars.turn_seat);
          domEl.classList.toggle("dga_seat_active_turn", isActiveTurn);
          domEl.style.borderColor = isActiveTurn ? "#38bdf8" : (c.slotBorderColor || "");
          domEl.style.boxShadow = isActiveTurn ? "0 0 14px rgba(56, 189, 248, 0.45)" : "";
          renderSlotOwnerNameplate(domEl, c, view, lang, isActiveTurn);
        }
        //=========This code for "Highlight active turn seat hand slot and render interactive seat badge"=========
      //=========This code for "Render interactive seat badge and gestures on playmat containers"=========
      } else if (c.role === "playmat") {
        applyCustomSlotSurfaceStyle(domEl, c);
        if (c.ownerSeat != null) {
          const isActiveTurn = view.vars?.turn_seat != null && Number(c.ownerSeat) === Number(view.vars.turn_seat);
          domEl.classList.toggle("dga_seat_active_turn", isActiveTurn);
          domEl.style.borderColor = isActiveTurn ? "#38bdf8" : (c.slotBorderColor || "");
          domEl.style.boxShadow = isActiveTurn ? "0 0 14px rgba(56, 189, 248, 0.45)" : "";
          renderSlotOwnerNameplate(domEl, c, view, lang, isActiveTurn);
        }
        bindContainerGestures(domEl, c, null);
      //=========This code for "Render interactive seat badge and gestures on playmat containers"=========
      } else if (c.role === "pawn") {
        renderPawnPiece(domEl, c, lang);
      } else if (c.role === "action_button") {
        renderActionButtonRole(domEl, c, lang, view);
      } else if (c.role === "stat_display") {
        renderStatDisplayRole(domEl, c, lang, view);
      }
    });

    renderMyHandCards(lang, view);
    //=========This code for "Apply Live HUD & Forged Mat Variable Bindings"=========
    applyHudAndMatBindings(view);
    //=========This code for "Apply Live HUD & Forged Mat Variable Bindings"=========
    //=========This code for "Apply Synced Runtime Element Transforms & FX"=========
    applyElementTransforms(view);
    //=========This code for "Render Multi-Pawn Zone Occupancies & Side-by-Side Track Positioning"=========
    renderPawnZoneOccupancies(view);
    //=========This code for "Render Multi-Pawn Zone Occupancies & Side-by-Side Track Positioning"=========
    //=========This code for "Apply Synced Runtime Element Transforms & FX"=========
    animEvents.forEach((ev) => {
      if (ev.kind === "card_flight") playCardFlightAnimation(ev, view);
    });
  }

  //=========This code for "Apply Live HUD & Forged Mat Variable Bindings"=========
  function applyHudAndMatBindings(view) {
    const bindings = Array.isArray(ctxState().logicConfig?.hud_bindings) ? ctxState().logicConfig.hud_bindings : [];
    if (!bindings.length || !view) return;

    bindings.forEach((b) => {
      if (!b || !b.targetDomId) return;
      let val;
      if (b.expr && String(b.expr).trim()) {
        try {
          const fn = new Function(
            "vars", "seatVars", "mySeat", "containers",
            '"use strict"; return (' + String(b.expr).trim() + ");"
          );
          val = fn(view.vars || {}, view.seatVars || {}, view.mySeatIndex, view.containers || {});
        } catch (err) {
          console.warn("[DGA_RuntimeRenderer] HUD binding expr error:", err.message);
          return;
        }
      } else if (b.varName) {
        val = view.vars?.[b.varName];
      }
      if (val === undefined) return;

      if (b.mode === "mat_field" && b.fieldKey) {
        window.DGA_TableViewport?.refreshForgedComponent?.(b.targetDomId, {
          payload_data: { [b.fieldKey]: val }
        });
      } else {
        window.DGA_Widgets?.setWidgetValue?.(b.targetDomId, val);
      }
    });
  }
  //=========This code for "Apply Live HUD & Forged Mat Variable Bindings"=========

  function updateContainerCountBadge(domEl, showBadge, text) {
    let badge = domEl.querySelector(":scope > .dga_runtime_container_overlay");
    if (!showBadge) {
      if (badge) badge.remove();
      return;
    }
    if (!badge) {
      badge = document.createElement("div");
      badge.className = "dga_runtime_container_overlay";
      badge.style.cssText = "position:absolute;bottom:6px;right:8px;background:rgba(15,23,42,0.88);color:#38bdf8;border:1px solid #334155;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:700;pointer-events:none;z-index:2;";
      domEl.appendChild(badge);
    }
    badge.textContent = text;
  }

  //=========This code for "Token Pool Missing Logic Variable Warning Badge and Designer Guide"=========
  function updateTokenPoolWarningBadge(domEl, missingReason) {
    let warnBtn = domEl.querySelector(":scope > .dga_runtime_pool_warn_btn");
    if (!missingReason) {
      if (warnBtn) warnBtn.remove();
      return;
    }
    if (!warnBtn) {
      warnBtn = document.createElement("button");
      warnBtn.type = "button";
      warnBtn.className = "dga_runtime_pool_warn_btn";
      warnBtn.textContent = "!";
      warnBtn.setAttribute("aria-label", "Token pool setup required");
      warnBtn.style.cssText = "position:absolute;top:6px;right:6px;width:22px;height:22px;border-radius:50%;background:#dc2626;color:#ffffff;border:2px solid #fecaca;font-size:13px;font-weight:900;line-height:1;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:6;padding:0;box-shadow:0 2px 8px rgba(0,0,0,0.65);";
      warnBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
      warnBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const msg = warnBtn.dataset.dgaWarnMessage || "";
        if (window.DGA_DevStudio?.showNoticeModal) {
          window.DGA_DevStudio.showNoticeModal({
            tone: "warning",
            title: "Token Supply Pool Setup Needed",
            what: msg,
            where: "Dev Studio → 6. Logic Forger → Global Game Variables → + Add Var → Save Logic to Supabase"
          });
        } else {
          alert(msg);
        }
      });
      domEl.appendChild(warnBtn);
    }
    warnBtn.title = missingReason;
    warnBtn.dataset.dgaWarnMessage = missingReason;
  }

  function renderTokenPool(domEl, container, view) {
    domEl.querySelectorAll(":scope > .dga_runtime_pool_token").forEach((n) => n.remove());
    const isFixed = container.countSource === "fixed";
    const varName = (container.bindVar || "").trim();
    const hasBoundVar = Boolean(varName && view.vars && Object.prototype.hasOwnProperty.call(view.vars, varName));
    let missingReason = "";
    if (!isFixed) {
      if (!varName) {
        missingReason = "Showing 3 temporary preview tokens because no Bound Variable name is set. Double-click this pool in Layout CAD to enter a variable name (e.g. lives), then create that variable in 6. Logic Forger.";
      } else if (!hasBoundVar) {
        missingReason = `Showing 3 temporary preview tokens because variable '${varName}' has not been created yet. Open Dev Studio → 6. Logic Forger → Global Game Variables, add '${varName}' with its starting value (e.g. 5), and save.`;
      }
    }
    updateTokenPoolWarningBadge(domEl, missingReason);

    const rawCount = isFixed
      ? Math.max(0, Number(container.initialCount) || 0)
      : hasBoundVar
        ? Math.max(0, Number(view.vars[varName]) || 0)
        : 3;
  //=========This code for "Token Pool Missing Logic Variable Warning Badge and Designer Guide"=========

    updateContainerCountBadge(
      domEl,
      container.showCountBadge === true,
      container.infiniteSupply ? "∞" : `×${rawCount}`
    );
    if (container.allowClickSpend) domEl.style.cursor = "pointer";

    const tokenEl = container.tokenElementId ? ctxState().elementsById.get(container.tokenElementId) : null;
    if (!tokenEl || !window.DGA_CardRenderer) return;

    const lang = window.DGA_I18n?.getLanguage?.() || "en";
    //=========This code for "Token Pool Artwork Preload and Auto-Repaint"=========
    const imgUrl = window.DGA_CardRenderer.renderCardToDataURL(tokenEl, null, {
      resolution: "thumb",
      lang,
      onImageLoad: () => {
        if (domEl.isConnected) {
          const freshView = ctxState().clientView || view;
          const fresh = freshView?.containers?.[container.id] || container;
          renderTokenPool(domEl, fresh, freshView);
        }
      }
    });
    //=========This code for "Token Pool Artwork Preload and Auto-Repaint"=========
    const maxChips = Number.isFinite(Number(container.maxVisibleChips)) && Number(container.maxVisibleChips) > 0
      ? Number(container.maxVisibleChips)
      : 12;
    const renderCount = container.infiniteSupply ? Math.min(3, maxChips) : Math.min(rawCount, maxChips);
    const size = Math.min(54, Math.max(28, Math.floor((domEl.offsetWidth || 220) / Math.max(renderCount, 4))));

    domEl.style.display = "flex";
    domEl.style.flexWrap = "wrap";
    domEl.style.alignItems = "center";
    domEl.style.justifyContent = "center";
    domEl.style.gap = "6px";

    for (let i = 0; i < renderCount; i++) {
      const chip = document.createElement("div");
      chip.className = "dga_runtime_pool_token";
      chip.style.cssText = `width:${size}px;height:${Math.round(size * 1.2)}px;background-image:url('${imgUrl}');background-size:contain;background-repeat:no-repeat;background-position:center;pointer-events:none;`;
      domEl.appendChild(chip);
    }
  }

  //=========This code for "Render Deck Pile Card Back or Front Face with Count Badge"=========
  function renderDeckCountBadge(domEl, container, lang) {
    const showBadge = container.showCountBadge !== false;
    updateContainerCountBadge(
      domEl,
      showBadge,
      lang === "ar" ? `${container.count} بطاقة` : `${container.count}`
    );
    if (container.allowClickDraw) domEl.style.cursor = "pointer";

    const placeholderLabel = domEl.querySelector(":scope > strong");
    const topInst = container.items?.[0] || null;

    if (!topInst || container.count <= 0) {
      domEl.style.backgroundImage = "";
      if (placeholderLabel) placeholderLabel.style.display = "";
      return;
    }

    if (placeholderLabel) placeholderLabel.style.display = "none";
    if (!window.DGA_CardRenderer) return;

    const activeGameId = ctxState().activeGameMeta?.game_id || window.DGA_Loader?.getCurrentGame?.()?.game_id || null;
    const isPublicFace = container.visibility === "public" && topInst.faceUp && topInst.elementId;
    const face = isPublicFace ? "front" : "back";
    let renderRow = null;

    if (isPublicFace) {
      const baseRow = ctxState().elementsById.get(topInst.elementId);
      if (baseRow) {
        renderRow = {
          ...baseRow,
          //=========This code for "Preserve Game Context on Runtime Render Row"=========
          game_id: baseRow.game_id || activeGameId,
          //=========This code for "Preserve Game Context on Runtime Render Row"=========
          payload_data: {
            ...(baseRow.payload_data || {}),
            ...(topInst.props || {})
          }
        };
      }
    } else if (topInst.templateId) {
      renderRow = {
        element_id: topInst.templateId + "__deck_back",
        template_id: topInst.templateId,
        game_id: activeGameId,
        payload_data: {}
      };
    }

    if (!renderRow) return;
    const url = window.DGA_CardRenderer.renderCardToDataURL(renderRow, null, {
      resolution: "hd",
      lang,
      onImageLoad: () => {
        //=========This code for "Repaint Deck Top Card with Fresh Container State"=========
        if (domEl.isConnected) {
          const fresh = ctxState().clientView?.containers?.[container.id] || container;
          renderDeckCountBadge(domEl, fresh, lang);
        }
        //=========This code for "Repaint Deck Top Card with Fresh Container State"=========
      }
    }, face);

    if (url) {
      domEl.style.backgroundImage = `url('${url}')`;
      domEl.style.backgroundSize = "100% 100%";
      domEl.style.backgroundRepeat = "no-repeat";
    }
    //=========This code for "Bind Configurable Gesture & Radial Menu on Deck and Draw Bag Containers"=========
    bindContainerGestures(domEl, container, topInst);
    //=========This code for "Bind Configurable Gesture & Radial Menu on Deck and Draw Bag Containers"=========
  }
  //=========This code for "Render Deck Pile Card Back or Front Face with Count Badge"=========

  //=========This code for "Render Slot & Discard Containers with Layout Modes and Badges"=========
  function toggleContainerPlaceholderText(domEl, hide) {
    if (!domEl) return;
    if (domEl.dataset.dgaOrigLabelText === undefined) {
      let directText = "";
      domEl.childNodes.forEach((n) => {
        if (n.nodeType === 3 && n.textContent.trim()) {
          directText = n.textContent.trim();
        }
      });
      domEl.dataset.dgaOrigLabelText = directText;
    }
    const strongEl = domEl.querySelector(":scope > strong");
    if (strongEl) strongEl.style.display = hide ? "none" : "";
    domEl.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        n.textContent = hide ? "" : (domEl.dataset.dgaOrigLabelText || "");
      }
    });
    if (!hide && domEl.dataset.dgaOrigLabelText && !domEl.textContent.trim() && !strongEl) {
      domEl.textContent = domEl.dataset.dgaOrigLabelText;
    }
  }

  function buildInstanceRenderRow(inst) {
    if (!inst) return null;
    const baseRow = inst.elementId ? ctxState().elementsById.get(inst.elementId) : null;
    if (baseRow) {
      return {
        ...baseRow,
        game_id: baseRow.game_id || ctxState().activeGameMeta?.game_id || null,
        payload_data: { ...(baseRow.payload_data || {}), ...(inst.props || {}) }
      };
    }
    if (inst.templateId) {
      return {
        element_id: inst.templateId + "__hidden_back",
        template_id: inst.templateId,
        game_id: ctxState().activeGameMeta?.game_id || null,
        //=========This code for "Preserve Back-Face Clue Props in Instance Render Row"=========
        payload_data: { ...(inst.props || {}) }
        //=========This code for "Preserve Back-Face Clue Props in Instance Render Row"=========
      };
    }
    return null;
  }

  //=========This code for "Pile Browser Modal and Hold-Click Radial Action Menu"=========
  let dgaSuppressNextClickUntil = 0;
  let dgaRadialEscListener = null;

  //=========This code for "Per-Game & Per-Container Click/Hold Gesture Resolution Helpers"=========
  function getRadialSettings() {
    const raw = ctxState().logicConfig?.radial_settings;
    return {
      seatCardTrigger: raw?.seatCardTrigger || "click_and_hold",
      handDrawerCardTrigger: raw?.handDrawerCardTrigger || "direct_rule",
      containerTrigger: raw?.containerTrigger || "hold_only",
      showInspectHd: raw?.showInspectHd !== false,
      showBrowsePile: raw?.showBrowsePile !== false
    };
  }

  function resolveGestureActions(mode, contextKind) {
    if (contextKind === "seat_card") {
      if (mode === "click_and_hold") return { onClickAction: "radial", onHoldAction: "radial" };
      if (mode === "click_only") return { onClickAction: "radial", onHoldAction: "none" };
      if (mode === "hold_only") return { onClickAction: "none", onHoldAction: "radial" };
      if (mode === "rule_click_hold_radial") return { onClickAction: "rule", onHoldAction: "radial" };
      if (mode === "rule_click_hold_rule") return { onClickAction: "rule", onHoldAction: "rule" };
      if (mode === "radial_click_hold_rule") return { onClickAction: "radial", onHoldAction: "rule" };
      if (mode === "rule_only") return { onClickAction: "rule", onHoldAction: "none" };
      if (mode === "hd_click_hold_radial") return { onClickAction: "inspect_hd", onHoldAction: "radial" };
      if (mode === "hd_click_hold_rule") return { onClickAction: "inspect_hd", onHoldAction: "rule" };
      if (mode === "hd_only") return { onClickAction: "inspect_hd", onHoldAction: "none" };
      if (mode === "rule_click_hold_hd") return { onClickAction: "rule", onHoldAction: "inspect_hd" };
      if (mode === "radial_click_hold_hd") return { onClickAction: "radial", onHoldAction: "inspect_hd" };
      if (mode === "disabled") return { onClickAction: "none", onHoldAction: "none" };
      return { onClickAction: "radial", onHoldAction: "radial" };
    }
    if (contextKind === "hand_card") {
      if (mode === "direct_rule") return { onClickAction: "rule", onHoldAction: "radial" };
      if (mode === "radial_menu") return { onClickAction: "radial", onHoldAction: "none" };
      if (mode === "radial_click_hold_rule") return { onClickAction: "radial", onHoldAction: "rule" };
      if (mode === "rule_click_hold_rule") return { onClickAction: "rule", onHoldAction: "rule" };
      if (mode === "rule_only") return { onClickAction: "rule", onHoldAction: "none" };
      if (mode === "click_and_hold") return { onClickAction: "radial", onHoldAction: "radial" };
      if (mode === "hd_click_hold_radial") return { onClickAction: "inspect_hd", onHoldAction: "radial" };
      if (mode === "hd_click_hold_rule") return { onClickAction: "inspect_hd", onHoldAction: "rule" };
      if (mode === "hd_only") return { onClickAction: "inspect_hd", onHoldAction: "none" };
      if (mode === "rule_click_hold_hd") return { onClickAction: "rule", onHoldAction: "inspect_hd" };
      if (mode === "radial_click_hold_hd") return { onClickAction: "radial", onHoldAction: "inspect_hd" };
      if (mode === "disabled") return { onClickAction: "none", onHoldAction: "none" };
      return { onClickAction: "rule", onHoldAction: "radial" };
    }
    if (mode === "hold_only") return { onClickAction: "none", onHoldAction: "radial" };
    if (mode === "click_only") return { onClickAction: "radial", onHoldAction: "none" };
    if (mode === "click_and_hold") return { onClickAction: "radial", onHoldAction: "radial" };
    if (mode === "rule_click_hold_rule") return { onClickAction: "none", onHoldAction: "rule" };
    if (mode === "rule_only") return { onClickAction: "none", onHoldAction: "none" };
    if (mode === "hd_only") return { onClickAction: "inspect_hd", onHoldAction: "none" };
    if (mode === "hd_click_hold_radial") return { onClickAction: "inspect_hd", onHoldAction: "radial" };
    if (mode === "hd_click_hold_rule") return { onClickAction: "inspect_hd", onHoldAction: "rule" };
    if (mode === "rule_click_hold_hd") return { onClickAction: "none", onHoldAction: "inspect_hd" };
    if (mode === "disabled") return { onClickAction: "none", onHoldAction: "none" };
    return { onClickAction: "none", onHoldAction: "radial" };
  }
  //=========This code for "Per-Game & Per-Container Click/Hold Gesture Resolution Helpers"=========

  function closeRadialActionMenu() {
    document.getElementById("dga_radial_action_menu")?.remove();
    if (dgaRadialEscListener) {
      window.removeEventListener("keydown", dgaRadialEscListener);
      dgaRadialEscListener = null;
    }
  }

  function openRadialActionMenu(clientX, clientY, items) {
    closeRadialActionMenu();
    if (!Array.isArray(items) || !items.length) return;

    const backdrop = document.createElement("div");
    backdrop.id = "dga_radial_action_menu";
    backdrop.className = "dga_radial_menu_backdrop";
    backdrop.addEventListener("pointerdown", (e) => {
      if (e.target === backdrop) closeRadialActionMenu();
    });

    const margin = 115;
    const cx = Math.max(margin, Math.min((window.innerWidth || 1024) - margin, clientX));
    const cy = Math.max(margin, Math.min((window.innerHeight || 768) - margin, clientY));

    const hub = document.createElement("div");
    hub.className = "dga_radial_menu_hub";
    hub.style.left = cx + "px";
    hub.style.top = cy + "px";

    const centerBtn = document.createElement("button");
    centerBtn.type = "button";
    centerBtn.className = "dga_radial_menu_center";
    centerBtn.textContent = "✖";
    centerBtn.title = "Close";
    centerBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      closeRadialActionMenu();
    });
    hub.appendChild(centerBtn);

    const radius = 76;
    items.forEach((item, idx) => {
      const angle = (-Math.PI / 2) + (idx * (Math.PI * 2)) / items.length;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dga_radial_menu_item";
      btn.style.left = Math.round(Math.cos(angle) * radius) + "px";
      btn.style.top = Math.round(Math.sin(angle) * radius) + "px";
      btn.textContent = (item.icon ? item.icon + " " : "") + item.label;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        closeRadialActionMenu();
        item.onClick?.();
      });
      hub.appendChild(btn);
    });

    backdrop.appendChild(hub);
    document.body.appendChild(backdrop);

    dgaRadialEscListener = (e) => {
      if (e.key === "Escape") closeRadialActionMenu();
    };
    window.addEventListener("keydown", dgaRadialEscListener);
  }

  function openContainerPileModal(containerId) {
    const view = ctxState().clientView;
    const container = view?.containers?.[containerId];
    if (!container) return;
    const lang = window.DGA_I18n?.getLanguage?.() || "en";
    const items = Array.isArray(container.items) ? container.items : [];

    let modal = document.getElementById("dga_runtime_pile_browser_modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "dga_runtime_pile_browser_modal";
      modal.className = "dga_modal_backdrop";
      modal.style.zIndex = "9600";
      modal.innerHTML =
        '<div class="dga_modal_window" style="width:min(760px,94vw);max-height:84vh;">' +
          '<div class="dga_modal_header">' +
            '<h3 id="dga_pile_browser_title" style="margin:0;color:#38bdf8;"></h3>' +
            '<button type="button" class="dga_btn dga_btn_danger" id="dga_pile_browser_close">✖</button>' +
          '</div>' +
          '<div id="dga_pile_browser_grid" class="dga_pile_browser_grid"></div>' +
        '</div>';
      document.body.appendChild(modal);
      modal.addEventListener("pointerdown", (e) => {
        if (e.target === modal) modal.classList.add("dga_hidden");
      });
      modal.querySelector("#dga_pile_browser_close")?.addEventListener("click", () => {
        modal.classList.add("dga_hidden");
      });
    }

    const domEl = document.getElementById(containerId);
    const labelText = (domEl?.dataset?.dgaOrigLabelText || domEl?.querySelector(":scope > strong")?.textContent || containerId).trim();
    const titleEl = modal.querySelector("#dga_pile_browser_title");
    if (titleEl) {
      titleEl.textContent = lang === "ar"
        ? `${labelText} (${items.length} بطاقة)`
        : `${labelText} (${items.length})`;
    }

    const grid = modal.querySelector("#dga_pile_browser_grid");
    if (grid) {
      grid.replaceChildren();
      items.forEach((inst) => {
        const renderRow = buildInstanceRenderRow(inst);
        if (!renderRow) return;
        const face = inst.faceUp ? "front" : "back";
        const cardBtn = document.createElement("button");
        cardBtn.type = "button";
        cardBtn.style.cssText = "aspect-ratio:5/7;width:100%;border:1px solid #334155;border-radius:8px;background-color:#0f172a;background-size:100% 100%;background-repeat:no-repeat;cursor:pointer;padding:0;";
        const paint = () => {
          if (!cardBtn.isConnected || !window.DGA_CardRenderer) return;
          const url = window.DGA_CardRenderer.renderCardToDataURL(renderRow, null, { resolution: "thumb", lang, onImageLoad: paint }, face);
          if (url) cardBtn.style.backgroundImage = `url('${url}')`;
        };
        //=========This code for "Mount Pile Browser Card Button Before Painting Artwork"=========
        grid.appendChild(cardBtn);
        paint();
        cardBtn.addEventListener("click", () => {
          openContextInspectHd({
            kind: "card",
            inst,
            container,
            isOwnCard: container.ownerSeat === view?.mySeatIndex,
            renderRow,
            face
          });
        });
        //=========This code for "Mount Pile Browser Card Button Before Painting Artwork"=========
      });
    }
    modal.classList.remove("dga_hidden");
  }

  //=========This code for "Resolve Target Render Row & Open Context-Aware HD Modal"=========
  function resolveInspectTarget(context) {
    const container = context?.container || null;
    const inst = context?.inst || null;
    const targetInst = inst || (container?.items?.length
      ? (container.role === "deck" || container.role === "draw_bag" ? container.items[0] : container.items[container.items.length - 1])
      : null);

    let renderRow = context?.renderRow || (targetInst ? buildInstanceRenderRow(targetInst) : null);
    let face = context?.face || (targetInst ? (targetInst.faceUp ? "front" : "back") : "front");
    if (!renderRow && container?.id) {
      const domEl = document.getElementById(container.id);
      const forgedId = domEl?.dataset?.dgaForgedElementId || container.tokenElementId || "";
      const forgedRow = forgedId ? ctxState().elementsById.get(forgedId) : null;
      if (forgedRow) {
        renderRow = {
          ...forgedRow,
          game_id: forgedRow.game_id || ctxState().activeGameMeta?.game_id || null
        };
        face = "front";
      }
    }
    return { renderRow, face };
  }

  function openContextInspectHd(context) {
    if (!window.DGA_CardRenderer?.openCardInspectModal) return;
    const lang = window.DGA_I18n?.getLanguage?.() || "en";
    const { renderRow, face } = resolveInspectTarget(context);
    if (!renderRow) return;
    const hdActions = buildRadialMenuItems(context, { forHdModal: true });
    window.DGA_CardRenderer.openCardInspectModal(renderRow, null, null, {
      lang,
      face,
      actions: hdActions
    });
  }
  //=========This code for "Resolve Target Render Row & Open Context-Aware HD Modal"=========

  function buildRadialMenuItems(context, opts) {
    const view = ctxState().clientView;
    const lang = window.DGA_I18n?.getLanguage?.() || "en";
    const container = context?.container || null;
    const inst = context?.inst || null;
    const forHdModal = Boolean(opts?.forHdModal);
    const items = [];
    //=========This code for "Gate Inspect HD and Browse Pile Visibility in Radial Menu"=========
    const radialSettings = getRadialSettings();

    if (!forHdModal && radialSettings.showInspectHd && window.DGA_CardRenderer) {
      const { renderRow } = resolveInspectTarget(context);
      if (renderRow) {
        items.push({
          icon: "🔍",
          label: lang === "ar" ? "فحص عالي الدقة" : "Inspect HD",
          label_en: "Inspect HD",
          label_ar: "فحص عالي الدقة",
          onClick: () => openContextInspectHd(context)
        });
      }
    }

    if (
      radialSettings.showBrowsePile &&
      container &&
      ["deck", "discard", "slot", "draw_bag"].includes(container.role) &&
      Array.isArray(container.items) &&
      container.items.length > 0 &&
      container.visibility !== "hidden" &&
      //=========This code for "Enforce allowClickInspect in Radial Browse Pile Menu"=========
      container.allowClickInspect !== false &&
      //=========This code for "Enforce allowClickInspect in Radial Browse Pile Menu"=========
      (context?.kind === "container" || container.items.length > 1)
    ) {
      items.push({
        icon: "📚",
        label: lang === "ar" ? "تصفح المجموعة" : "Browse Pile",
        label_en: "Browse Pile",
        label_ar: "تصفح المجموعة",
        variant: "secondary",
        onClick: () => openContainerPileModal(container.id)
      });
    }
    //=========This code for "Gate Inspect HD and Browse Pile Visibility in Radial Menu"=========

    const radialActions = Array.isArray(ctxState().logicConfig?.radial_actions) ? ctxState().logicConfig.radial_actions : [];
    const targetScope = context?.kind === "container"
      ? "container"
      : (context?.isOwnCard ? "own_hand_card" : (container?.visibility === "others_only" ? "other_hand_card" : "table_card"));

    radialActions.forEach((act) => {
      if (!act || !act.id) return;
      const displayIn = act.displayIn || "both";
      if (forHdModal && displayIn === "radial") return;
      if (!forHdModal && displayIn === "hd") return;
      if (Array.isArray(act.scopes) && act.scopes.length && !act.scopes.includes(targetScope)) return;
      if (act.scope && act.scope !== targetScope) return;
      if (act.visibleWhen && String(act.visibleWhen).trim()) {
        try {
          const fn = new Function(
            "vars", "seatVars", "mySeat", "container", "inst",
            '"use strict"; return Boolean(' + String(act.visibleWhen).trim() + ");"
          );
          if (!fn(view?.vars || {}, view?.seatVars || {}, view?.mySeatIndex ?? null, container, inst)) return;
        } catch (_) {
          return;
        }
      }
      //=========This code for "Dynamic hand-clue choice modal in radial action menu"=========
      if (act.choiceSource === "hand_clues" && container?.items?.length) {
        items.push({
          icon: act.icon || "⚡",
          label: lang === "ar" && act.label_ar ? act.label_ar : (act.label_en || act.id),
          label_en: act.label_en || act.id,
          label_ar: act.label_ar || act.label_en || act.id,
          variant: act.variant || "primary",
          onClick: () => {
            const colorMap = new Map();
            const numSet = new Set();
            container.items.forEach((item) => {
              if (!item?.faceUp || !item.props) return;
              const colorKey = item.props.color_name;
              if (colorKey && !colorMap.has(colorKey)) {
                colorMap.set(colorKey, {
                  clueType: "color",
                  clueValue: colorKey,
                  label_en: item.props.color_label_en || colorKey,
                  label_ar: item.props.color_label_ar || item.props.color_label_en || colorKey,
                  color: item.props.clue_badge_hex || item.props.card_color || ""
                });
              }
              if (item.props.card_value !== undefined && item.props.card_value !== null && item.props.card_value !== "") {
                numSet.add(item.props.card_value);
              }
            });
            const colorChoices = Array.from(colorMap.values());
            const numberChoices = Array.from(numSet)
              .sort((a, b) => Number(a) - Number(b))
              .map((val) => ({
                clueType: "number",
                clueValue: val,
                label_en: String(val),
                label_ar: String(val)
              }));
            window.DGA_RuntimeCinematics?.openChoiceModal?.({
              title_en: act.choice_title_en || "Give a Clue",
              title_ar: act.choice_title_ar || "إعطاء تلميح",
              subtitle_en: "Select one color or number present in this hand:",
              subtitle_ar: "اختر لوناً واحداً أو رقماً واحداً موجوداً في هذه اليد:",
              choices: [...colorChoices, ...numberChoices],
              onSelect: (chosen) => window.DGA_LogicRuntime?.triggerRadialAction?.({
                actionId: act.actionId || act.id || "give_clue",
                targetId: container.id,
                targetSeat: container.ownerSeat,
                clueType: chosen.clueType,
                clueValue: chosen.clueValue
              })
            });
          }
        });
        return;
      }
      //=========This code for "Dynamic hand-clue choice modal in radial action menu"=========
      items.push({
        icon: act.icon || "⚡",
        label: lang === "ar" && act.label_ar ? act.label_ar : (act.label_en || act.id),
        label_en: act.label_en || act.id,
        label_ar: act.label_ar || act.label_en || act.id,
        variant: act.variant || "primary",
        onClick: () => window.DGA_LogicRuntime?.triggerRadialAction?.({
          actionId: act.id,
          targetId: container?.id || null,
          instanceId: inst?.instanceId || null,
          elementId: inst?.elementId || null,
          ownerSeat: container?.ownerSeat ?? null
        })
      });
    });

    return items;
  }

  //=========This code for "Configurable Click/Hold Actions, Rule Triggers & Nested-Container Isolation"=========
  function bindRadialHoldGesture(targetEl, getMenuItemsFn, opts) {
    if (!targetEl) return;
    targetEl._dgaRadialCfg = {
      getMenuItemsFn,
      opts: { allowHold: true, openOnClick: false, stopPointerDown: true, ...(opts || {}) }
    };
    if (targetEl._dgaRadialCfg.opts.isolateBubbleClick && !targetEl.dataset.dgaBubbleClickIsolated) {
      targetEl.dataset.dgaBubbleClickIsolated = "1";
      targetEl.addEventListener("click", (e) => {
        if (!window.DGA_LayoutCAD?.isCADActive?.()) e.stopPropagation();
      });
    }
    if (targetEl.dataset.dgaRadialBound === "1") return;
    targetEl.dataset.dgaRadialBound = "1";

    let holdTimer = null;
    let startX = 0;
    let startY = 0;
    const clearHold = () => {
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
    };

    targetEl.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (window.DGA_LayoutCAD?.isCADActive?.()) return;
      const cfg = targetEl._dgaRadialCfg?.opts || {};
      if (cfg.stopPointerDown !== false) e.stopPropagation();
      const holdAction = cfg.onHoldAction || (cfg.allowHold === false ? "none" : "radial");
      if (holdAction === "none") return;
      clearHold();
      startX = e.clientX;
      startY = e.clientY;
      holdTimer = setTimeout(() => {
        holdTimer = null;
        if (window.DGA_LayoutCAD?.isCADActive?.()) return;
        const latestCfg = targetEl._dgaRadialCfg?.opts || {};
        const latestHoldAction = latestCfg.onHoldAction || (latestCfg.allowHold === false ? "none" : "radial");
        if (latestHoldAction === "none") return;
        dgaSuppressNextClickUntil = Date.now() + 450;
        if (latestHoldAction === "radial") {
          const menuItems = targetEl._dgaRadialCfg?.getMenuItemsFn?.() || [];
          if (menuItems.length) openRadialActionMenu(startX, startY, menuItems);
        } else if (latestHoldAction === "inspect_hd") {
          latestCfg.onInspectHdFn?.();
        } else if (latestHoldAction === "rule") {
          latestCfg.onHoldRuleFn?.();
        }
      }, 450);
    });

    targetEl.addEventListener("pointermove", (e) => {
      if (holdTimer && Math.hypot(e.clientX - startX, e.clientY - startY) > 10) clearHold();
    });
    targetEl.addEventListener("pointerup", clearHold);
    targetEl.addEventListener("pointercancel", clearHold);
    targetEl.addEventListener("click", (e) => {
      if (Date.now() < dgaSuppressNextClickUntil) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (window.DGA_LayoutCAD?.isCADActive?.()) return;
      const cfg = targetEl._dgaRadialCfg?.opts || {};
      const clickAction = cfg.onClickAction || (cfg.openOnClick ? "radial" : "none");
      if (clickAction === "radial") {
        e.stopPropagation();
        const menuItems = targetEl._dgaRadialCfg?.getMenuItemsFn?.() || [];
        if (menuItems.length) openRadialActionMenu(e.clientX, e.clientY, menuItems);
      } else if (clickAction === "inspect_hd") {
        e.stopPropagation();
        cfg.onInspectHdFn?.();
      } else if (clickAction === "rule") {
        e.stopPropagation();
        cfg.onClickRuleFn?.();
      }
    }, true);
  }

  function bindContainerGestures(domEl, container, topInst) {
    if (!domEl || !container) return;
    const effectiveMode = (container.gestureMode && container.gestureMode !== "inherit")
      ? container.gestureMode
      : getRadialSettings().containerTrigger;
    const resolved = resolveGestureActions(effectiveMode, "container");
    bindRadialHoldGesture(
      domEl,
      () => buildRadialMenuItems({ kind: "container", container, inst: topInst }),
      {
        ...resolved,
        stopPointerDown: true,
        isolateBubbleClick: true,
        onInspectHdFn: () => openContextInspectHd({ kind: "container", container, inst: topInst }),
        onHoldRuleFn: () => {
          if (!ctxState().clientView?.inputLocked) {
            window.DGA_RuntimeSync?.sendOrExecuteAction?.("on_element_hold", {
              kind: "container",
              targetId: container.id,
              ownerSeat: container.ownerSeat ?? null
            });
          }
        }
      }
    );
  }
  //=========This code for "Configurable Click/Hold Actions, Rule Triggers & Nested-Container Isolation"=========
  //=========This code for "Pile Browser Modal and Hold-Click Radial Action Menu"=========

  //=========This code for "Configurable Interactive Single-Line Slot Seat Badge & Proportional Card Layout Helpers"=========
  function renderSlotOwnerNameplate(domEl, container, view, lang, isActiveTurn) {
    if (!domEl) return;
    domEl.querySelector(":scope > .dga_runtime_slot_owner_badge")?.remove();
    if (!container || container.ownerSeat == null || !container.showOwnerName) return;

    const seatNum = Number(container.ownerSeat);
    const seatsList = Array.isArray(view?.seats)
      ? view.seats
      : (ctxState().activeRoom?.seats_config || window.DGA_Loader?.getCurrentRoom?.()?.seats_config || []);

    const posMap = {
      top_left: "bottom:calc(100% + 6px);left:0;",
      top_center: "bottom:calc(100% + 6px);left:50%;transform:translateX(-50%);",
      top_right: "bottom:calc(100% + 6px);right:0;",
      bottom_left: "top:calc(100% + 6px);left:0;",
      bottom_center: "top:calc(100% + 6px);left:50%;transform:translateX(-50%);",
      bottom_right: "top:calc(100% + 6px);right:0;"
    };
    const posCss = posMap[container.ownerNamePos] || posMap.top_center;
    const isCad = Boolean(window.DGA_LayoutCAD?.isCADActive?.());

    let badge = window.DGA_TableSeatAnchors?.buildInteractiveSeatBadge?.(seatNum, {
      lang,
      seats: seatsList,
      isActiveTurn: Boolean(isActiveTurn),
      format: container.badgeFormat || "seat_name_status",
      shape: container.badgeShape || "rounded",
      bgColor: container.badgeBgColor || "",
      borderColor: container.badgeBorderColor || "",
      textColor: container.badgeTextColor || "",
      statusColor: container.badgeStatusColor || ""
    });

    if (!badge) {
      badge = document.createElement("div");
      badge.textContent = lang === "ar" ? `مقعد ${seatNum}` : `Seat ${seatNum}`;
      badge.style.cssText = "background:rgba(15,23,42,0.95);border:1.5px solid #d97706;border-radius:8px;color:#f8fafc;padding:4px 11px;font-size:12px;font-weight:700;white-space:nowrap;";
    }

    badge.classList.add("dga_runtime_slot_owner_badge");
    badge.style.position = "absolute";
    badge.style.zIndex = "12";
    if (isCad) badge.style.pointerEvents = "none";
    badge.style.cssText += posCss;
    domEl.appendChild(badge);
  }

  function applyCustomSlotSurfaceStyle(domEl, cfg) {
    if (!domEl || !cfg) return;
    if (cfg.slotBgColor) domEl.style.background = cfg.slotBgColor;
    if (cfg.slotBorderColor) domEl.style.borderColor = cfg.slotBorderColor;
    if (cfg.slotBorderStyle) domEl.style.borderStyle = cfg.slotBorderStyle;
  }

  function computeConstrainedRowCardRect(domEl, container, renderRow, totalItems, idx) {
    const slotW = domEl.clientWidth || parseFloat(domEl.style.width) || 600;
    const slotH = domEl.clientHeight || parseFloat(domEl.style.height) || 190;
    const pad = 8;
    const gap = 8;
    const availW = Math.max(24, slotW - pad * 2);
    const availH = Math.max(24, slotH - pad * 2);

    let ratio = availW / availH;
    const cfgW = Number(container.cardWidth);
    const cfgH = Number(container.cardHeight);
    if (cfgW > 0 && cfgH > 0) {
      ratio = cfgW / cfgH;
    } else {
      const tpl = renderRow?.template_id ? window.DGA_CardRenderer?.getTemplateById?.(renderRow.template_id) : null;
      const tplW = Number(tpl?.canvas_width);
      const tplH = Number(tpl?.canvas_height);
      if (tplW > 0 && tplH > 0) ratio = tplW / tplH;
    }

    let cardH = cfgH > 0 ? Math.min(availH, cfgH) : availH;
    let cardW = (cfgW > 0 && !(cfgH > 0)) ? Math.min(availW, cfgW) : cardH * ratio;
    if (cfgW > 0 && cfgH > 0) {
      const scale = Math.min(availW / cfgW, availH / cfgH, 1);
      cardW = cfgW * scale;
      cardH = cfgH * scale;
    }

    const count = Math.max(1, Number(totalItems) || 1);
    const totalNeedW = count * cardW + (count - 1) * gap;
    if (totalNeedW > availW) {
      cardW = Math.max(24, (availW - (count - 1) * gap) / count);
      cardH = Math.max(24, cardW / ratio);
    }

    const rowW = count * cardW + (count - 1) * gap;
    const startX = Math.max(pad, (slotW - rowW) / 2);
    const top = Math.max(pad, (slotH - cardH) / 2);
    const left = startX + idx * (cardW + gap);

    return {
      left: Math.round(left),
      top: Math.round(top),
      width: Math.round(cardW),
      height: Math.round(cardH)
    };
  }
  //=========This code for "Configurable Slot Owner Nameplate & Proportional Card Layout Helpers"=========

  function renderSlotOrDiscardContainer(domEl, container, lang) {
    //=========This code for "Apply custom slot background and border styles"=========
    applyCustomSlotSurfaceStyle(domEl, container);
    //=========This code for "Apply custom slot background and border styles"=========
    domEl.querySelectorAll(":scope > .dga_runtime_slot_card").forEach((n) => n.remove());
    const items = Array.isArray(container.items) ? container.items : [];
    const isDiscard = container.role === "discard";

    if (isDiscard) {
      updateContainerCountBadge(
        domEl,
        container.showCountBadge !== false,
        lang === "ar" ? `${items.length} بطاقة` : `${items.length}`
      );
      if (container.allowClickInspect && items.length > 0) {
        domEl.style.cursor = "pointer";
        if (!domEl.dataset.dgaDiscardInspectBound) {
          domEl.dataset.dgaDiscardInspectBound = "1";
          domEl.addEventListener("click", () => {
            if (window.DGA_LayoutCAD?.isCADActive?.()) return;
            //=========This code for "Open Full Pile Browser Modal on Discard Click"=========
            openContainerPileModal(container.id);
            //=========This code for "Open Full Pile Browser Modal on Discard Click"=========
          });
        }
      }
    }
    //=========This code for "Bind Configurable Gesture & Radial Menu on Slot and Discard Containers"=========
    const slotTopInst = items[items.length - 1] || null;
    bindContainerGestures(domEl, container, slotTopInst);
    //=========This code for "Bind Configurable Gesture & Radial Menu on Slot and Discard Containers"=========

    const topInst = items[items.length - 1] || null;
    if (!topInst || (isDiscard && container.displayStyle === "count_only")) {
      domEl.style.backgroundImage = "";
      toggleContainerPlaceholderText(domEl, false);
      return;
    }

    toggleContainerPlaceholderText(domEl, true);
    const mode = isDiscard ? (container.displayStyle || "top_card") : (container.layoutMode || "top_card");
    //=========This code for "Proportional aspect-ratio-constrained card node gate"=========
    const useConstrainedNode = !isDiscard && Boolean(container.constrainCardAspect) && (mode === "row" || mode === "top_card" || items.length === 1);
    //=========This code for "Render Sideways Tapped Single/Top Card as Child Node"=========
    const hasTappedSingle = Boolean(topInst?.tapped) && (mode === "top_card" || items.length === 1) && Boolean(window.DGA_CardRenderer);
    if (!useConstrainedNode && !hasTappedSingle && (mode === "top_card" || items.length === 1 || !window.DGA_CardRenderer)) {
    //=========This code for "Render Sideways Tapped Single/Top Card as Child Node"=========
    //=========This code for "Proportional aspect-ratio-constrained card node gate"=========
      const renderRow = buildInstanceRenderRow(topInst);
      if (!renderRow || !window.DGA_CardRenderer) return;
      const url = window.DGA_CardRenderer.renderCardToDataURL(renderRow, null, {
        resolution: "hd",
        lang,
        //=========This code for "Repaint Slot Top Card with Fresh Container State"=========
        onImageLoad: () => {
          if (domEl.isConnected) {
            const fresh = ctxState().clientView?.containers?.[container.id] || container;
            renderSlotOrDiscardContainer(domEl, fresh, lang);
          }
        }
        //=========This code for "Repaint Slot Top Card with Fresh Container State"=========
      }, topInst.faceUp ? "front" : "back");
      domEl.style.backgroundImage = `url('${url}')`;
      domEl.style.backgroundSize = "100% 100%";
      domEl.style.backgroundRepeat = "no-repeat";
      return;
    }

    domEl.style.backgroundImage = "";
    const visibleItems = mode === "fanned" ? items.slice(-3) : items;
    visibleItems.forEach((inst, idx) => {
      const renderRow = buildInstanceRenderRow(inst);
      if (!renderRow) return;
      const url = window.DGA_CardRenderer.renderCardToDataURL(renderRow, null, {
        resolution: "thumb",
        lang,
        onImageLoad: () => {
          if (domEl.isConnected) {
            const fresh = ctxState().clientView?.containers?.[container.id] || container;
            renderSlotOrDiscardContainer(domEl, fresh, lang);
          }
        }
      }, inst.faceUp ? "front" : "back");
      const cardNode = document.createElement("div");
      cardNode.className = "dga_runtime_slot_card";
      let posCss = "position:absolute;inset:0;";
      //=========This code for "Proportional aspect-ratio-constrained row card sizing"=========
      if (mode === "row" || useConstrainedNode) {
        if (container.constrainCardAspect) {
          const rect = computeConstrainedRowCardRect(domEl, container, renderRow, visibleItems.length, idx);
          posCss = `position:absolute;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;`;
        } else {
          const pct = 100 / Math.max(visibleItems.length, 1);
          posCss = `position:absolute;top:0;bottom:0;left:${idx * pct}%;width:${pct}%;`;
        }
      } else if (mode === "cascade") {
      //=========This code for "Proportional aspect-ratio-constrained row card sizing"=========
        posCss = `position:absolute;top:${idx * 14}px;left:${idx * 18}px;width:calc(100% - ${(visibleItems.length - 1) * 18}px);height:calc(100% - ${(visibleItems.length - 1) * 14}px);`;
      //=========This code for "Configurable Tucked Stack Slot Layout (Direction, Unit, Offset & Full-Size Mode)"=========
      } else if (mode === "tucked_stack") {
        if (container.tuckStep == null && container.tuckDirection == null && container.tuckKeepSize === undefined) {
          posCss = `position:absolute;top:${idx * 24}px;left:0;right:0;height:calc(100% - ${(visibleItems.length - 1) * 24}px);`;
        } else {
          const dir = container.tuckDirection || "down";
          const unit = container.tuckUnit || "percent";
          const isHoriz = dir === "left" || dir === "right";
          const baseDim = isHoriz
            ? (domEl.offsetWidth || parseFloat(domEl.style.width) || 150)
            : (domEl.offsetHeight || parseFloat(domEl.style.height) || 210);
          const rawStep = Number(container.tuckStep) || (unit === "px" ? 38 : 18);
          const stepPx = unit === "px" ? rawStep : Math.round(baseDim * (rawStep / 100));
          const keepSize = container.tuckKeepSize !== false;
          if (keepSize) {
            if (dir === "up") posCss = `position:absolute;top:-${idx * stepPx}px;left:0;width:100%;height:100%;`;
            else if (dir === "right") posCss = `position:absolute;left:${idx * stepPx}px;top:0;width:100%;height:100%;`;
            else if (dir === "left") posCss = `position:absolute;left:-${idx * stepPx}px;top:0;width:100%;height:100%;`;
            else posCss = `position:absolute;top:${idx * stepPx}px;left:0;width:100%;height:100%;`;
          } else {
            const totalShrink = (visibleItems.length - 1) * stepPx;
            if (isHoriz) {
              const cardW = Math.max(24, baseDim - totalShrink);
              posCss = dir === "left"
                ? `position:absolute;right:${idx * stepPx}px;top:0;bottom:0;width:${cardW}px;`
                : `position:absolute;left:${idx * stepPx}px;top:0;bottom:0;width:${cardW}px;`;
            } else {
              const cardH = Math.max(24, baseDim - totalShrink);
              posCss = dir === "up"
                ? `position:absolute;bottom:${idx * stepPx}px;left:0;right:0;height:${cardH}px;`
                : `position:absolute;top:${idx * stepPx}px;left:0;right:0;height:${cardH}px;`;
            }
          }
        }
      //=========This code for "Configurable Tucked Stack Slot Layout (Direction, Unit, Offset & Full-Size Mode)"=========
      } else if (mode === "fanned") {
        const angle = (idx - 1) * 7;
        posCss = `position:absolute;inset:4px;transform:rotate(${angle}deg) translateX(${(idx - 1) * 10}px);`;
      }
      //=========This code for "Interactive Card Nodes with Per-Container Gesture Overrides in Slots"=========
      cardNode.style.cssText = `${posCss}background-image:url('${url}');background-size:100% 100%;background-repeat:no-repeat;pointer-events:auto;z-index:${idx + 1};border-radius:6px;cursor:pointer;`;
      cardNode.dataset.dgaInstanceId = inst.instanceId;
      //=========This code for "Rotate Sideways Tapped Cards 90 Degrees in Slot"=========
      if (inst.tapped) {
        cardNode.dataset.dgaTapped = "1";
        cardNode.style.transform = (cardNode.style.transform ? cardNode.style.transform + " " : "") + "rotate(90deg) scale(0.72)";
      }
      //=========This code for "Rotate Sideways Tapped Cards 90 Degrees in Slot"=========
      domEl.appendChild(cardNode);
      const view = ctxState().clientView;
      const isSeatHandSlot = container.ownerSeat != null;
      const radialSettings = getRadialSettings();
      const effectiveCardMode = (container.gestureMode && container.gestureMode !== "inherit")
        ? container.gestureMode
        : (isSeatHandSlot ? radialSettings.seatCardTrigger : radialSettings.containerTrigger);
      const cardActions = resolveGestureActions(effectiveCardMode, isSeatHandSlot ? "seat_card" : "container");
      bindRadialHoldGesture(
        cardNode,
        () => buildRadialMenuItems({ kind: "card", inst, container, isOwnCard: container.ownerSeat === view?.mySeatIndex }),
        {
          ...cardActions,
          stopPointerDown: true,
          onInspectHdFn: () => openContextInspectHd({
            kind: "card",
            inst,
            container,
            isOwnCard: container.ownerSeat === view?.mySeatIndex
          }),
          onClickRuleFn: () => {
            if (!ctxState().clientView?.inputLocked) {
              window.DGA_RuntimeSync?.sendOrExecuteAction?.("on_hand_card_click", {
                instanceId: inst.instanceId,
                elementId: inst.elementId,
                subtype: inst.subtype,
                targetId: container.id
              });
            }
          },
          onHoldRuleFn: () => {
            if (!ctxState().clientView?.inputLocked) {
              window.DGA_RuntimeSync?.sendOrExecuteAction?.("on_element_hold", {
                kind: "card",
                instanceId: inst.instanceId,
                elementId: inst.elementId,
                subtype: inst.subtype,
                targetId: container.id
              });
            }
          }
        }
      );
      //=========This code for "Interactive Card Nodes with Per-Container Gesture Overrides in Slots"=========
    });
  }

  function renderPawnPiece(domEl, container, lang) {
    if (container.draggable || container.rotatable) domEl.style.cursor = "pointer";
    const pieceEl = container.tokenElementId ? ctxState().elementsById.get(container.tokenElementId) : null;
    if (!pieceEl || !window.DGA_CardRenderer) return;
    toggleContainerPlaceholderText(domEl, true);
    //=========This code for "Bind seat_color and seat_num to seat-owned Pawn pieces"=========
    let renderRow = pieceEl;
    if (container.ownerSeat != null) {
      const view = ctxState().clientView;
      const seatsList = Array.isArray(view?.seats) ? view.seats : (ctxState().activeRoom?.seats_config || []);
      const ownerSeatObj = seatsList.find((s) => Number(s.seat_index) === Number(container.ownerSeat)) || null;
      const seatColor = ownerSeatObj?.seat_color || "#3b82f6";
      const seatColorDark = darkenHexColor(seatColor, 0.38);
      const ownerName = ownerSeatObj?.display_name || ("Seat " + container.ownerSeat);
      renderRow = {
        ...pieceEl,
        game_id: pieceEl.game_id || ctxState().activeGameMeta?.game_id || null,
        payload_data: {
          ...(pieceEl.payload_data || {}),
          seat_color: seatColor,
          seat_color_dark: seatColorDark,
          owner_name: ownerName,
          seat_num: String(container.ownerSeat)
        }
      };
    }
    //=========This code for "Bind seat_color and seat_num to seat-owned Pawn pieces"=========
    const url = window.DGA_CardRenderer.renderCardToDataURL(renderRow, null, {
      resolution: "hd",
      lang,
      onImageLoad: () => {
        if (domEl.isConnected) {
          const fresh = ctxState().clientView?.containers?.[container.id] || container;
          renderPawnPiece(domEl, fresh, lang);
        }
      }
    }, "front");
    if (url) {
      domEl.style.backgroundImage = `url('${url}')`;
      domEl.style.backgroundSize = "contain";
      domEl.style.backgroundRepeat = "no-repeat";
      domEl.style.backgroundPosition = "center";
    }
  }

  function renderActionButtonRole(domEl, container, lang, view) {
    if (container.hideForSpectators !== false && view.mySeatIndex === null) {
      domEl.style.display = "none";
      return;
    }
    const labelText = lang === "ar" && container.labelAr ? container.labelAr : container.labelEn;
    if (labelText) domEl.textContent = labelText;
    const isDisabled = Boolean(container.disabled) || (container.singleUse && domEl.dataset.dgaSingleUsed === "1");
    domEl.style.pointerEvents = isDisabled ? "none" : "auto";
    domEl.style.opacity = isDisabled ? "0.48" : "1";
    domEl.style.cursor = isDisabled ? "not-allowed" : "pointer";
    if (container.singleUse && !domEl.dataset.dgaSingleUseBound) {
      domEl.dataset.dgaSingleUseBound = "1";
      domEl.addEventListener("click", () => {
        if (window.DGA_LayoutCAD?.isCADActive?.()) return;
        domEl.dataset.dgaSingleUsed = "1";
        domEl.style.pointerEvents = "none";
        domEl.style.opacity = "0.48";
      });
    }
  }

  function renderStatDisplayRole(domEl, container, lang, view) {
    let val;
    const expr = String(container.bindExpr || "").trim();
    if (expr && !/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(expr)) {
      try {
        const fn = new Function("vars", "seatVars", "mySeat", "containers", '"use strict"; return (' + expr + ");");
        val = fn(view.vars || {}, view.seatVars || {}, view.mySeatIndex, view.containers || {});
      } catch (_) {
        val = undefined;
      }
    } else if (container.bindVar || expr) {
      val = view.vars?.[container.bindVar || expr];
    }
    if (val === undefined) return;
    if (container.hideWhenZero && Number(val) === 0) {
      domEl.style.display = "none";
      return;
    }
    if (domEl.style.display === "none") domEl.style.display = "";
    const prefix = lang === "ar" && container.prefixAr ? container.prefixAr : (container.prefixEn || "");
    const nextText = prefix + String(val);
    if (domEl.textContent !== nextText) {
      domEl.textContent = nextText;
      if (container.pulseOnChange !== false) {
        domEl.style.transition = "transform 180ms ease";
        domEl.style.transform = "scale(1.12)";
        stateApi().scheduleTimer(() => {
          if (domEl.isConnected) domEl.style.transform = "";
        }, 190);
      }
    }
  }

  function applyElementTransforms(view) {
    const transforms = view?.elementTransforms;
    if (!transforms || typeof transforms !== "object") return;
    Object.entries(transforms).forEach(([domId, tr]) => {
      if (!tr || typeof tr !== "object") return;
      const el = document.getElementById(domId);
      if (!el) return;

      if (!el.dataset.dgaOrigTransformState) {
        el.dataset.dgaOrigTransformState = JSON.stringify({
          left: el.style.left || "",
          top: el.style.top || "",
          transform: el.style.transform || "",
          display: el.style.display || "",
          boxShadow: el.style.boxShadow || "",
          filter: el.style.filter || "",
          transition: el.style.transition || ""
        });
      }

      el.style.transition = "left 280ms ease, top 280ms ease, transform 280ms ease, opacity 220ms ease";

      if (tr.visible === false) {
        el.style.display = "none";
      } else if (tr.visible === true && el.style.display === "none") {
        try {
          const orig = JSON.parse(el.dataset.dgaOrigTransformState);
          el.style.display = orig.display || "";
        } catch (_) {
          el.style.display = "";
        }
      }

      if (Number.isFinite(Number(tr.x))) el.style.left = Number(tr.x) + "px";
      if (Number.isFinite(Number(tr.y))) el.style.top = Number(tr.y) + "px";

      const parts = [];
      //=========This code for "Compose Runtime Rotation with Base CAD Rotation"=========
      const baseCadRot = Number(el.dataset.dgaRotation) || 0;
      const runtimeRot = Number.isFinite(Number(tr.rotation)) ? Number(tr.rotation) : 0;
      const composedRot = baseCadRot + runtimeRot;
      if (composedRot !== 0) {
        parts.push(`rotate(${composedRot}deg)`);
      }
      //=========This code for "Compose Runtime Rotation with Base CAD Rotation"=========
      if (Number.isFinite(Number(tr.scale)) && Number(tr.scale) !== 1) {
        parts.push(`scale(${Number(tr.scale)})`);
      }
      if (tr.flipped) {
        parts.push("scaleX(-1)");
      }
      if (parts.length) {
        el.style.transform = parts.join(" ");
      } else {
        try {
          const orig = JSON.parse(el.dataset.dgaOrigTransformState);
          el.style.transform = orig.transform || "";
        } catch (_) {
          el.style.transform = "";
        }
      }

      if (tr.fx !== undefined) {
        if (!tr.fx || tr.fx === "none") {
          el.style.boxShadow = "";
          el.style.filter = "";
        } else if (typeof tr.fx === "string") {
          const color = tr.fx === "danger" ? "rgba(239,68,68,0.85)" : tr.fx === "gold" ? "rgba(245,158,11,0.85)" : "rgba(56,189,248,0.85)";
          el.style.boxShadow = `0 0 18px 4px ${color}`;
        } else if (typeof tr.fx === "object") {
          if (tr.fx.glow) el.style.boxShadow = `0 0 18px 4px ${tr.fx.glow}`;
          if (tr.fx.brightness) el.style.filter = `brightness(${tr.fx.brightness})`;
        }
      }
    });
  }
  //=========This code for "Render Slot & Discard Containers with Layout Modes and Badges"=========

  //=========This code for "Render Multi-Pawn Zone Occupancies & Non-Overlapping Grid Positioning"=========
  function renderPawnZoneOccupancies(view) {
    const pawnZones = view?.pawnZones && typeof view.pawnZones === "object" ? view.pawnZones : {};
    const byZone = new Map();

    document.querySelectorAll("[data-dga-orig-pawn-zone-state]").forEach((el) => {
      if (!pawnZones[el.id]) {
        try {
          const orig = JSON.parse(el.dataset.dgaOrigPawnZoneState);
          el.style.left = orig.left;
          el.style.top = orig.top;
          el.style.transform = orig.transform;
          el.style.transition = orig.transition;
          el.style.zIndex = orig.zIndex || "";
        } catch (_) {}
        delete el.dataset.dgaOrigPawnZoneState;
      }
    });

    Object.entries(pawnZones).forEach(([pawnId, zoneId]) => {
      if (!zoneId) return;
      const pawnEl = document.getElementById(pawnId);
      const zoneEl = document.getElementById(zoneId);
      if (!pawnEl || !zoneEl || pawnEl.style.display === "none") return;
      const ownerSeat = view.containers?.[pawnId]?.ownerSeat ?? null;
      if (!byZone.has(zoneId)) byZone.set(zoneId, { zoneEl, entries: [] });
      byZone.get(zoneId).entries.push({ pawnId, pawnEl, ownerSeat });
    });

    byZone.forEach(({ zoneEl, entries }) => {
      entries.sort((a, b) => {
        const sa = a.ownerSeat != null ? Number(a.ownerSeat) : Number.MAX_SAFE_INTEGER;
        const sb = b.ownerSeat != null ? Number(b.ownerSeat) : Number.MAX_SAFE_INTEGER;
        if (sa !== sb) return sa - sb;
        return String(a.pawnId).localeCompare(String(b.pawnId), undefined, { numeric: true });
      });

      const zLeft = zoneEl.offsetLeft || parseFloat(zoneEl.style.left) || 0;
      const zTop = zoneEl.offsetTop || parseFloat(zoneEl.style.top) || 0;
      const zW = zoneEl.offsetWidth || parseFloat(zoneEl.style.width) || 100;
      const zH = zoneEl.offsetHeight || parseFloat(zoneEl.style.height) || 100;

      const count = entries.length;
      const cols = count <= 1 ? 1 : (count <= 4 ? 2 : (count <= 6 ? 3 : 4));
      const rows = Math.ceil(count / cols);
      const pad = 4;
      const gap = 4;
      const cellW = Math.max(12, (zW - pad * 2 - (cols - 1) * gap) / cols);
      const cellH = Math.max(12, (zH - pad * 2 - (rows - 1) * gap) / rows);

      entries.forEach(({ pawnEl }, idx) => {
        if (!pawnEl.dataset.dgaOrigPawnZoneState) {
          pawnEl.dataset.dgaOrigPawnZoneState = JSON.stringify({
            left: pawnEl.style.left || "",
            top: pawnEl.style.top || "",
            transform: pawnEl.style.transform || "",
            transition: pawnEl.style.transition || "",
            zIndex: pawnEl.style.zIndex || ""
          });
        }
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const pW = pawnEl.offsetWidth || parseFloat(pawnEl.style.width) || 40;
        const pH = pawnEl.offsetHeight || parseFloat(pawnEl.style.height) || 40;
        const scale = Math.min(1, cellW / Math.max(1, pW), cellH / Math.max(1, pH));
        const centerX = zLeft + pad + c * (cellW + gap) + cellW / 2;
        const centerY = zTop + pad + r * (cellH + gap) + cellH / 2;

        pawnEl.style.transition = "left 320ms cubic-bezier(0.22, 1, 0.36, 1), top 320ms cubic-bezier(0.22, 1, 0.36, 1), transform 320ms cubic-bezier(0.22, 1, 0.36, 1)";
        pawnEl.style.left = Math.round(centerX - pW / 2) + "px";
        pawnEl.style.top = Math.round(centerY - pH / 2) + "px";
        //=========This code for "Ensure Zone-Placed Pawns Render Above Board Surfaces"=========
        const zoneZ = Number(zoneEl.style.zIndex) || Number(zoneEl.dataset.dgaZIndex) || 0;
        const curPawnZ = Number(pawnEl.style.zIndex) || 0;
        pawnEl.style.zIndex = String(Math.max(curPawnZ, zoneZ + 15, 25));
        //=========This code for "Ensure Zone-Placed Pawns Render Above Board Surfaces"=========

        const baseRot = Number(pawnEl.dataset.dgaRotation) || 0;
        const tParts = [];
        if (baseRot !== 0) tParts.push(`rotate(${baseRot}deg)`);
        if (scale < 0.999) tParts.push(`scale(${scale.toFixed(3)})`);
        pawnEl.style.transform = tParts.join(" ");
      });
    });
  }
  //=========This code for "Render Multi-Pawn Zone Occupancies & Non-Overlapping Grid Positioning"=========

  function renderMyHandCards(lang, view) {
    const handContainer = document.getElementById("dga_player_hand_cards");
    const toggleBtn = document.getElementById("dga_btn_toggle_hand");
    if (!handContainer || !view || view.mySeatIndex === null) return;

    handContainer.innerHTML = "";
    if (toggleBtn) {
      toggleBtn.textContent = (lang === "ar" ? "يدي (" : "My Hand (") + view.myHand.length + ")";
    }

    view.myHand.forEach((inst) => {
      const baseRow = ctxState().elementsById.get(inst.elementId);
      if (!baseRow) return;
      const renderRow = { ...baseRow, game_id: baseRow.game_id || ctxState().activeGameMeta?.game_id || null, payload_data: { ...(baseRow.payload_data || {}), ...(inst.props || {}) } };
      //=========This code for "Mount Hand Card Node Before Painting Artwork"=========
      const cardEl = document.createElement("div");
      cardEl.className = "dga_table_card_node";
      cardEl.dataset.dgaInstanceId = inst.instanceId;

      //=========This code for "Configurable Hand Drawer Card Click & Hold Rule / Radial Triggers"=========
      const handActions = resolveGestureActions(getRadialSettings().handDrawerCardTrigger, "hand_card");

      cardEl.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        openContextInspectHd({ kind: "card", inst, container: null, isOwnCard: true, renderRow });
      });

      handContainer.appendChild(cardEl);
      bindRadialHoldGesture(
        cardEl,
        () => buildRadialMenuItems({ kind: "card", inst, container: null, isOwnCard: true }),
        {
          ...handActions,
          stopPointerDown: true,
          onInspectHdFn: () => openContextInspectHd({ kind: "card", inst, container: null, isOwnCard: true, renderRow }),
          onClickRuleFn: () => {
            if (!ctxState().clientView?.inputLocked) {
              window.DGA_RuntimeSync?.sendOrExecuteAction?.("on_hand_card_click", {
                instanceId: inst.instanceId,
                elementId: inst.elementId,
                subtype: inst.subtype
              });
            }
          },
          onHoldRuleFn: () => {
            if (!ctxState().clientView?.inputLocked) {
              window.DGA_RuntimeSync?.sendOrExecuteAction?.("on_element_hold", {
                kind: "card",
                instanceId: inst.instanceId,
                elementId: inst.elementId,
                subtype: inst.subtype
              });
            }
          }
        }
      );
      //=========This code for "Configurable Hand Drawer Card Click & Hold Rule / Radial Triggers"=========

      if (window.DGA_CardRenderer) {
        const paint = () => {
          if (!cardEl.isConnected) return;
          const url = window.DGA_CardRenderer.renderCardToDataURL(renderRow, null, { resolution: "thumb", lang, onImageLoad: paint });
          cardEl.style.backgroundImage = `url('${url}')`;
          cardEl.style.backgroundSize = "100% 100%";
          cardEl.style.backgroundRepeat = "no-repeat";
        };
        paint();
      }
      //=========This code for "Mount Hand Card Node Before Painting Artwork"=========
    });
  }

  function playCardFlightAnimation(ev, view) {
    const fromEl = ev.fromDomId ? document.getElementById(ev.fromDomId) : null;
    const toEl = ev.toDomId
      ? document.getElementById(ev.toDomId)
      : (ev.toSeatIndex === view?.mySeatIndex ? document.getElementById("dga_mobile_hand_drawer") : document.getElementById("dga_seat_badge_" + ev.toSeatIndex));
    if (!fromEl || !toEl) return;

    stateApi().scheduleTimer(() => {
      if (!fromEl.isConnected || !toEl.isConnected) return;
      const r1 = fromEl.getBoundingClientRect();
      const r2 = toEl.getBoundingClientRect();
      const proxy = document.createElement("div");
      proxy.className = "dga_runtime_flight_proxy";
      proxy.style.cssText = `position:fixed;left:${r1.left + r1.width / 2 - 36}px;top:${r1.top + r1.height / 2 - 52}px;width:72px;height:104px;border-radius:8px;background:linear-gradient(135deg,#1e293b,#0f172a);border:2px solid #38bdf8;box-shadow:0 10px 25px rgba(0,0,0,0.65);z-index:9500;pointer-events:none;transition:transform ${ev.durationMs || 350}ms cubic-bezier(0.22,1,0.36,1),opacity 180ms ease;`;
      document.body.appendChild(proxy);

      requestAnimationFrame(() => {
        const dx = (r2.left + r2.width / 2) - (r1.left + r1.width / 2);
        const dy = (r2.top + r2.height / 2) - (r1.top + r1.height / 2);
        proxy.style.transform = `translate(${dx}px,${dy}px) scale(0.85)`;
      });

      stateApi().scheduleTimer(() => {
        proxy.style.opacity = "0";
        stateApi().scheduleTimer(() => proxy.remove(), 200);
      }, ev.durationMs || 350);
    }, ev.delayMs || 0);
  }

  //=========This code for "Clear Token Pool Warning Badges, Radial Menu, and Pile Browser with Runtime Overlays"=========
  function clearRuntimeOverlays() {
    closeRadialActionMenu();
    document.getElementById("dga_runtime_pile_browser_modal")?.remove();
    document.querySelectorAll(".dga_runtime_flight_proxy, .dga_runtime_pool_token, .dga_runtime_pool_warn_btn, .dga_runtime_container_overlay, .dga_runtime_slot_card").forEach((n) => n.remove());
  //=========This code for "Clear Token Pool Warning Badges, Radial Menu, and Pile Browser with Runtime Overlays"=========
    document.querySelectorAll("[data-dga-orig-transform-state]").forEach((el) => {
      try {
        const orig = JSON.parse(el.dataset.dgaOrigTransformState);
        el.style.left = orig.left;
        el.style.top = orig.top;
        el.style.transform = orig.transform;
        el.style.display = orig.display;
        el.style.boxShadow = orig.boxShadow;
        el.style.filter = orig.filter;
        el.style.transition = orig.transition;
      } catch (_) {}
      delete el.dataset.dgaOrigTransformState;
    });
    //=========This code for "Restore Original Pawn Coordinates on Runtime Teardown"=========
    document.querySelectorAll("[data-dga-orig-pawn-zone-state]").forEach((el) => {
      try {
        const orig = JSON.parse(el.dataset.dgaOrigPawnZoneState);
        el.style.left = orig.left;
        el.style.top = orig.top;
        el.style.transform = orig.transform;
        el.style.transition = orig.transition;
      } catch (_) {}
      delete el.dataset.dgaOrigPawnZoneState;
    });
    //=========This code for "Restore Original Pawn Coordinates on Runtime Teardown"=========
  }

  //=========This code for "Live CAD Element Preview for Gameplay Roles"=========
  let cadPreviewElementsCache = { gameId: null, rows: [] };
  let cadPreviewTemplatesGameId = null;

  async function ensurePreviewRows(providedRows) {
    const activeGameId = window.DGA_Loader?.getCurrentGame?.()?.game_id || null;
    if (activeGameId && cadPreviewTemplatesGameId !== activeGameId && window.DGA_CardRenderer?.loadGameTemplates && !window.DGA_Supabase?.isOfflineDemo?.()) {
      cadPreviewTemplatesGameId = activeGameId;
      await window.DGA_CardRenderer.loadGameTemplates(activeGameId).catch(() => { cadPreviewTemplatesGameId = null; });
    }
    if (Array.isArray(providedRows) && providedRows.length) {
      cadPreviewElementsCache = { gameId: activeGameId, rows: providedRows };
      return providedRows;
    }
    const runtimeRows = Array.from(ctxState()?.elementsById?.values?.() || []);
    if (runtimeRows.length) {
      cadPreviewElementsCache = { gameId: activeGameId, rows: runtimeRows };
      return runtimeRows;
    }
    if (cadPreviewElementsCache.gameId === activeGameId && cadPreviewElementsCache.rows.length) {
      return cadPreviewElementsCache.rows;
    }
    const client = window.DGA_Supabase?.getClient?.();
    if (!activeGameId || !client || window.DGA_Supabase?.isOfflineDemo?.()) return [];
    try {
      const { data } = await client.from("dga_game_elements").select("*").eq("game_id", activeGameId);
      cadPreviewElementsCache = { gameId: activeGameId, rows: Array.isArray(data) ? data : [] };
      return cadPreviewElementsCache.rows;
    } catch (_) {
      return [];
    }
  }

  async function previewCadElement(domEl, providedRows) {
    if (!domEl || !domEl.isConnected) return;
    domEl.querySelectorAll(":scope > .dga_runtime_pool_token, :scope > .dga_runtime_container_overlay, :scope > .dga_runtime_slot_card").forEach((n) => n.remove());

    const togglePlaceholderText = (hide) => {
      if (domEl.dataset.dgaOrigLabelText === undefined) {
        let directText = "";
        domEl.childNodes.forEach((n) => {
          if (n.nodeType === 3 && n.textContent.trim()) {
            directText = n.textContent.trim();
          }
        });
        domEl.dataset.dgaOrigLabelText = directText;
      }
      const strongEl = domEl.querySelector(":scope > strong");
      if (strongEl) strongEl.style.display = hide ? "none" : "";
      domEl.childNodes.forEach((n) => {
        if (n.nodeType === 3) {
          n.textContent = hide ? "" : (domEl.dataset.dgaOrigLabelText || "");
        }
      });
      if (!hide && domEl.dataset.dgaOrigLabelText && !domEl.textContent.trim() && !strongEl) {
        domEl.textContent = domEl.dataset.dgaOrigLabelText;
      }
    };

    let lr = null;
    try {
      if (domEl.dataset.dgaLogicRole) lr = JSON.parse(domEl.dataset.dgaLogicRole);
    } catch (_) { lr = null; }

    if (!lr || !lr.role || lr.role === "none") {
      if (!domEl.dataset.dgaForgedElementId) {
        domEl.style.backgroundImage = "";
        domEl.style.backgroundColor = "";
      }
      togglePlaceholderText(false);
      return;
    }

    const lang = window.DGA_I18n?.getLanguage?.() || "en";
    const activeGame = window.DGA_Loader?.getCurrentGame?.();
    const activeGameId = activeGame?.game_id || null;
    const rows = await ensurePreviewRows(providedRows);
    if (!domEl.isConnected) return;

    const filterRows = () => {
      const val = (lr.filterValue || "").trim();
      if (!val || lr.filterMode === "none") return [];
      let list = [];
      if (lr.filterMode === "subtype") list = rows.filter((r) => (r.element_subtype || "").toLowerCase() === val.toLowerCase());
      else if (lr.filterMode === "template") list = rows.filter((r) => r.template_id === val);
      else if (lr.filterMode === "category") list = rows.filter((r) => (r.element_category || "").toLowerCase() === val.toLowerCase());
      else if (lr.filterMode === "element_id") {
        const ids = val.split(",").map((s) => s.trim()).filter(Boolean);
        list = ids.map((id) => rows.find((r) => r.element_id === id)).filter(Boolean);
      }
      const order = lr.stackOrder || "asc";
      if (order === "asc") {
        list = list.slice().sort((a, b) => String(a.element_id || "").localeCompare(String(b.element_id || ""), undefined, { numeric: true, sensitivity: "base" }));
      } else if (order === "desc") {
        list = list.slice().sort((a, b) => String(b.element_id || "").localeCompare(String(a.element_id || ""), undefined, { numeric: true, sensitivity: "base" }));
      }
      return list;
    };

    if (lr.role === "deck" || lr.role === "draw_bag" || lr.role === "slot" || lr.role === "discard") {
      //=========This code for "Live CAD preview of slot custom style and interactive seat badge"=========
      if (lr.role === "slot") {
        applyCustomSlotSurfaceStyle(domEl, lr);
        renderSlotOwnerNameplate(domEl, lr, null, lang, false);
      }
      //=========This code for "Live CAD preview of slot custom style and interactive seat badge"=========
      const matched = filterRows();
      const totalCount = matched.reduce((sum, r) => sum + (Math.max(1, Number(r.quantity_in_box) || 1)), 0);
      const showBadge = (lr.role === "deck" || lr.role === "discard" || lr.role === "draw_bag") && lr.showCountBadge !== false;
      updateContainerCountBadge(domEl, showBadge, lang === "ar" ? `${totalCount} بطاقة` : `${totalCount}`);

      const topRow = matched[0] || null;
      if (!topRow || !window.DGA_CardRenderer) {
        if (!domEl.dataset.dgaForgedElementId) {
          domEl.style.backgroundImage = "";
          domEl.style.backgroundColor = "";
        }
        togglePlaceholderText(false);
        return;
      }

      togglePlaceholderText(true);
      const face = (lr.visibility === "hidden" || lr.role === "draw_bag") ? "back" : "front";
      const renderRow = { ...topRow, game_id: topRow.game_id || activeGameId };
      const paint = () => {
        if (!domEl.isConnected) return;
        const url = window.DGA_CardRenderer.renderCardToDataURL(renderRow, null, {
          resolution: "hd",
          lang,
          onImageLoad: paint
        }, face);
        if (url) {
          domEl.style.backgroundImage = `url('${url}')`;
          domEl.style.backgroundSize = "100% 100%";
          domEl.style.backgroundRepeat = "no-repeat";
          domEl.style.backgroundColor = "transparent";
        }
      };
      paint();
    //=========This code for "CAD Token Pool Preview Missing Variable Warning Badge"=========
    } else if (lr.role === "token_pool") {
      const tokenEl = lr.tokenElementId ? rows.find((r) => r.element_id === lr.tokenElementId) : null;
      const isFixed = lr.countSource === "fixed";
      const varName = (lr.bindVar || "").trim();
      let count = 3;
      let missingReason = "";
      if (isFixed && lr.initialCount != null) {
        count = Math.max(0, Number(lr.initialCount) || 0);
      } else if (!varName) {
        missingReason = "Showing 3 temporary preview tokens because no Bound Variable name is set. Enter a variable name (e.g. lives), then create that variable in 6. Logic Forger.";
      } else {
        const cfg = activeGame?.logic_config ? stateApi().parseJsonSafe(activeGame.logic_config, {}) : {};
        const hasVar = Boolean(cfg?.variables && Object.prototype.hasOwnProperty.call(cfg.variables, varName));
        if (hasVar) {
          const v = cfg.variables[varName];
          const initVal = v && typeof v === "object" && Object.hasOwn(v, "initial") ? Number(v.initial) : Number(v);
          if (Number.isFinite(initVal)) count = Math.max(0, initVal);
        } else {
          missingReason = `Showing 3 temporary preview tokens because variable '${varName}' has not been created yet. Open Dev Studio → 6. Logic Forger → Global Game Variables, add '${varName}' with its starting value (e.g. 5), and save.`;
        }
      }
      updateTokenPoolWarningBadge(domEl, missingReason);
      updateContainerCountBadge(domEl, lr.showCountBadge === true, lr.infiniteSupply ? "∞" : `×${count}`);
    //=========This code for "CAD Token Pool Preview Missing Variable Warning Badge"=========
      if (!tokenEl || !window.DGA_CardRenderer) return;
      togglePlaceholderText(true);
      const maxChips = Number.isFinite(Number(lr.maxVisibleChips)) && Number(lr.maxVisibleChips) > 0 ? Number(lr.maxVisibleChips) : 12;
      const renderCount = lr.infiniteSupply ? Math.min(3, maxChips) : Math.min(count, maxChips);
      const size = Math.min(54, Math.max(28, Math.floor((domEl.offsetWidth || 220) / Math.max(renderCount, 4))));
      const renderRow = { ...tokenEl, game_id: tokenEl.game_id || activeGameId };
      const paint = () => {
        if (!domEl.isConnected) return;
        domEl.querySelectorAll(":scope > .dga_runtime_pool_token").forEach((n) => n.remove());
        const imgUrl = window.DGA_CardRenderer.renderCardToDataURL(renderRow, null, { resolution: "thumb", lang, onImageLoad: paint });
        domEl.style.display = "flex";
        domEl.style.flexWrap = "wrap";
        domEl.style.alignItems = "center";
        domEl.style.justifyContent = "center";
        domEl.style.gap = "6px";
        for (let i = 0; i < renderCount; i++) {
          const chip = document.createElement("div");
          chip.className = "dga_runtime_pool_token";
          chip.style.cssText = `width:${size}px;height:${Math.round(size * 1.2)}px;background-image:url('${imgUrl}');background-size:contain;background-repeat:no-repeat;background-position:center;pointer-events:none;`;
          domEl.appendChild(chip);
        }
      };
      paint();
    //=========This code for "Live CAD preview of playmat custom style and interactive seat badge"=========
    } else if (lr.role === "playmat") {
      applyCustomSlotSurfaceStyle(domEl, lr);
      renderSlotOwnerNameplate(domEl, lr, null, lang, false);
    //=========This code for "Live CAD preview of playmat custom style and interactive seat badge"=========
    } else if (lr.role === "pawn") {
      const pieceEl = lr.tokenElementId ? rows.find((r) => r.element_id === lr.tokenElementId) : null;
      if (!pieceEl || !window.DGA_CardRenderer) return;
      togglePlaceholderText(true);
      const renderRow = { ...pieceEl, game_id: pieceEl.game_id || activeGameId };
      const paint = () => {
        if (!domEl.isConnected) return;
        const url = window.DGA_CardRenderer.renderCardToDataURL(renderRow, null, { resolution: "hd", lang, onImageLoad: paint }, "front");
        if (url) {
          domEl.style.backgroundImage = `url('${url}')`;
          domEl.style.backgroundSize = "contain";
          domEl.style.backgroundRepeat = "no-repeat";
          domEl.style.backgroundPosition = "center";
        }
      };
      paint();
    } else if (lr.role === "action_button") {
      const txt = lang === "ar" && lr.labelAr ? lr.labelAr : lr.labelEn;
      if (txt) domEl.textContent = txt;
    } else if (lr.role === "stat_display") {
      const prefix = lang === "ar" && lr.prefixAr ? lr.prefixAr : (lr.prefixEn || "");
      let initVal = "0";
      if (lr.bindVar && activeGame?.logic_config) {
        const cfg = stateApi().parseJsonSafe(activeGame.logic_config, {});
        const v = cfg?.variables?.[lr.bindVar];
        const raw = v && typeof v === "object" && Object.hasOwn(v, "initial") ? v.initial : v;
        if (raw !== undefined) initVal = String(raw);
      }
      domEl.textContent = prefix + initVal;
    }
  }

  function previewAllCadElements() {
    document.querySelectorAll("[data-dga-logic-role]").forEach((el) => {
      previewCadElement(el);
    });
  }
  //=========This code for "Live CAD Element Preview for Gameplay Roles"=========

  return {
    renderClientView,
    clearRuntimeOverlays,
    previewCadElement,
    previewAllCadElements
  };
})();
