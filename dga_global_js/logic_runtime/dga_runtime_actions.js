//=========This code for "DGA Logic Runtime: Rule Evaluator & Extensible Action Registry"=========
window.DGA_RuntimeActions = (function () {
  "use strict";

  const actionHandlers = new Map();
  const stateApi = () => window.DGA_RuntimeState;
  const ctxState = () => stateApi().getContext();

  function registerAction(type, handler) {
    if (typeof type === "string" && typeof handler === "function") {
      actionHandlers.set(type, handler);
    }
  }

  function resolveValue(expr, eventCtx) {
    const master = ctxState().masterState;
    if (!master || expr === null || expr === undefined) return expr;
    if (typeof expr !== "object") {
      //=========This code for "Support $playerCount Token in resolveValue"=========
      if (expr === "$playerCount") {
        return stateApi().activeSeats().length;
      }
      //=========This code for "Support $playerCount Token in resolveValue"=========
      if (typeof expr === "string" && expr.startsWith("$")) {
        const path = expr.slice(1).split(".");
        let cur = { vars: master.vars, seatVars: master.seatVars, ctx: eventCtx, containers: master.containers };
        for (const key of path) {
          if (cur == null) return undefined;
          cur = cur[key];
        }
        return cur;
      }
      return expr;
    }
    if (expr.var) return master.vars[expr.var];
    if (expr.seatVar) {
      const seatIdx = expr.seat === "actor" ? eventCtx.actorSeat : expr.seat === "turn" ? master.activeTurnSeat : Number(expr.seat);
      return master.seatVars[seatIdx]?.[expr.seatVar];
    }
    if (expr.containerCount) return master.containers[expr.containerCount]?.items?.length ?? 0;
    if (expr.cardProp && eventCtx.instanceId) return master.instances[eventCtx.instanceId]?.props?.[expr.cardProp];
    return expr;
  }

  //=========This code for "Generic Card Instance Payload Property Readers (cardProp & cardNum)"=========
  function readInstanceOrContainerProp(master, eventCtx, targetOrProp, maybeProp) {
    if (!master) return undefined;
    let targetId = targetOrProp;
    let propKey = maybeProp;
    if (maybeProp === undefined) {
      propKey = targetOrProp;
      targetId = eventCtx?.instanceId || eventCtx?.targetId || "";
    }
    if (!propKey) return undefined;

    if (targetId && master.instances?.[targetId]) {
      return master.instances[targetId].props?.[propKey];
    }
    const container = targetId ? master.containers?.[targetId] : null;
    if (container && Array.isArray(container.items) && container.items.length > 0) {
      const isTopFirst = container.role === "deck" || container.role === "draw_bag";
      const topInstId = isTopFirst ? container.items[0] : container.items[container.items.length - 1];
      return master.instances?.[topInstId]?.props?.[propKey];
    }
    return undefined;
  }
  //=========This code for "Generic Card Instance Payload Property Readers (cardProp & cardNum)"=========

  //=========This code for "Evaluate Safe Code Condition Expressions (ifCode)"=========
  function evaluateCodeCondition(codeStr, eventCtx) {
    const master = ctxState().masterState;
    const trimmed = String(codeStr || "").trim();
    if (!trimmed || !master) return true;
    try {
      const helpers = {
        anyHandLower: (prop, refVal) => {
          const n = Number(refVal);
          if (!Number.isFinite(n)) return false;
          return Object.values(master.containers).some((c) =>
            c.role === "hand" && c.items.some((id) => Number(master.instances[id]?.props?.[prop]) < n)
          );
        },
        allSeats: (key, expected) => {
          return stateApi().activeSeats()
            .filter((s) => s.seat_type === "human")
            .every((s) => master.seatVars[s.seat_index]?.[key] === expected);
        },
        count: (containerId) => master.containers[containerId]?.items?.length ?? 0,
        cardProp: (targetOrProp, maybeProp) => readInstanceOrContainerProp(master, eventCtx, targetOrProp, maybeProp),
        cardNum: (targetOrProp, maybeProp) => {
          const raw = readInstanceOrContainerProp(master, eventCtx, targetOrProp, maybeProp);
          const n = Number(raw);
          return Number.isFinite(n) ? n : 0;
        },
        activeSeats: () => stateApi().activeSeats(),
        playerCount: () => stateApi().activeSeats().length
      };
      const fn = new Function(
        "vars", "seatVars", "ctx", "containers", "instances", "anyHandLower", "allSeats", "count", "cardProp", "cardNum", "activeSeats", "playerCount",
        '"use strict"; return Boolean(' + trimmed + ");"
      );
      return Boolean(fn(
        master.vars, master.seatVars, eventCtx || {}, master.containers, master.instances,
        helpers.anyHandLower, helpers.allSeats, helpers.count, helpers.cardProp, helpers.cardNum, helpers.activeSeats, helpers.playerCount
      ));
    } catch (err) {
      console.warn("[DGA_RuntimeActions] ifCode evaluation error:", err.message, "Code:", trimmed);
      return false;
    }
  }
  //=========This code for "Evaluate Safe Code Condition Expressions (ifCode)"=========

  function evaluateCondition(cond, eventCtx, ifCode) {
    const master = ctxState().masterState;
    //=========This code for "Support Code Condition (ifCode) Alongside Visual Conditions"=========
    if (ifCode && String(ifCode).trim()) {
      if (!evaluateCodeCondition(ifCode, eventCtx)) return false;
    }
    //=========This code for "Support Code Condition (ifCode) Alongside Visual Conditions"=========
    if (!cond || typeof cond !== "object") return true;
    if (Array.isArray(cond.all)) return cond.all.every((c) => evaluateCondition(c, eventCtx));
    if (Array.isArray(cond.any)) return cond.any.some((c) => evaluateCondition(c, eventCtx));

    if (cond.type === "any_hand_has_lower") {
      const prop = cond.prop || "card_value";
      const refVal = Number(resolveValue(cond.than, eventCtx));
      if (!Number.isFinite(refVal)) return false;
      return Object.values(master.containers).some((c) =>
        c.role === "hand" && c.items.some((id) => Number(master.instances[id]?.props?.[prop]) < refVal)
      );
    }

    if (cond.type === "all_seats_var_equals") {
      const humanOnly = cond.humanOnly !== false;
      const targetSeats = stateApi().activeSeats().filter((s) => !humanOnly || s.seat_type === "human");
      return targetSeats.every((s) => master.seatVars[s.seat_index]?.[cond.key] === cond.value);
    }

    const left = resolveValue(cond.left, eventCtx);
    const right = resolveValue(cond.right, eventCtx);
    switch (cond.op || "==") {
      case "==": return left === right;
      case "!=": return left !== right;
      case "<": return Number(left) < Number(right);
      case "<=": return Number(left) <= Number(right);
      case ">": return Number(left) > Number(right);
      case ">=": return Number(left) >= Number(right);
      case "in": return Array.isArray(right) && right.includes(left);
      default: return Boolean(left);
    }
  }

  function runTriggers(triggerName, eventCtx, animEvents = []) {
    const rules = Array.isArray(ctxState().logicConfig?.rules) ? ctxState().logicConfig.rules : [];
    let executedAny = false;

    for (const rule of rules) {
      if (!rule || rule.enabled === false || rule.when !== triggerName) continue;
      //=========This code for "Enforce Strict Target ID Matching on Targeted Rules"=========
      if (rule.targetId && rule.targetId !== eventCtx.targetId) continue;
      //=========This code for "Enforce Strict Target ID Matching on Targeted Rules"=========
      if (rule.whenVar && eventCtx.varName && rule.whenVar !== eventCtx.varName) continue;
      if (!evaluateCondition(rule.if, eventCtx, rule.ifCode)) continue;

      executedAny = true;
      const actions = Array.isArray(rule.then) ? rule.then : [];
      for (const act of actions) {
        executeAction(act, eventCtx, animEvents);
      }
      if (rule.stopPropagation) break;
    }
    return executedAny;
  }

  function executeAction(act, eventCtx, animEvents) {
    if (!act || !act.type) return;
    const handler = actionHandlers.get(act.type);
    if (handler) {
      handler(act, eventCtx, animEvents);
    } else {
      console.warn("[DGA_RuntimeActions] Unknown action type:", act.type);
    }
  }

  // Built-in tabletop action verbs
  registerAction("shuffle", (act) => {
    const c = ctxState().masterState.containers[act.containerId];
    if (c) c.items = stateApi().shuffleArray(c.items);
  });

  registerAction("deal_to_seats", (act, eventCtx, animEvents) => {
    const master = ctxState().masterState;
    const deck = master.containers[act.fromContainerId];
    if (!deck) return;
    const count = Math.max(1, Number(resolveValue(act.count, eventCtx)) || 1);
    const seatsList = stateApi().activeSeats();
    let stepIndex = 0;
    for (let round = 0; round < count; round++) {
      for (const seat of seatsList) {
        if (!deck.items.length) break;
        const instId = deck.items.shift();
        const handId = "hand_seat_" + seat.seat_index;
        const hand = master.containers[handId];
        const inst = master.instances[instId];
        if (hand && inst) {
          inst.containerId = handId;
          inst.ownerSeat = seat.seat_index;
          inst.faceUp = Boolean(act.faceUp);
          hand.items.push(instId);
          animEvents.push({
            kind: "card_flight",
            fromDomId: act.fromContainerId,
            toSeatIndex: seat.seat_index,
            delayMs: (stepIndex++) * (Number(act.staggerMs) || 110),
            durationMs: Number(act.durationMs) || 380
          });
        }
      }
    }
  });

  registerAction("move_instance", (act, eventCtx, animEvents) => {
    const master = ctxState().masterState;
    const instId = resolveValue(act.instanceId, eventCtx) || eventCtx.instanceId;
    const inst = master.instances[instId];
    const dest = master.containers[act.toContainerId];
    if (!inst || !dest) return;
    const src = master.containers[inst.containerId];
    const fromDomId = src?.role === "hand" ? "dga_player_hand_cards" : inst.containerId;
    if (src) src.items = src.items.filter((id) => id !== instId);
    inst.containerId = dest.id;
    inst.ownerSeat = dest.ownerSeat;
    if (act.faceUp !== undefined) inst.faceUp = Boolean(act.faceUp);
    else if (dest.role === "slot" && dest.autoFlipFaceUp !== false) inst.faceUp = true;
    dest.items.push(instId);
    animEvents.push({
      kind: "card_flight",
      fromDomId,
      toDomId: dest.id,
      delayMs: 0,
      durationMs: Number(act.durationMs) || 320
    });
  });

  registerAction("draw_top", (act, eventCtx, animEvents) => {
    const master = ctxState().masterState;
    const src = master.containers[act.fromContainerId];
    const destId = act.toActorHand ? ("hand_seat_" + eventCtx.actorSeat) : act.toContainerId;
    const dest = master.containers[destId];
    if (!src || !dest || !src.items.length) return;
    const instId = src.items.shift();
    const inst = master.instances[instId];
    inst.containerId = dest.id;
    inst.ownerSeat = dest.ownerSeat;
    if (act.faceUp !== undefined) inst.faceUp = Boolean(act.faceUp);
    else if (dest.role === "slot" && dest.autoFlipFaceUp !== false) inst.faceUp = true;
    dest.items.push(instId);
    animEvents.push({
      kind: "card_flight",
      fromDomId: src.id,
      toDomId: dest.role === "hand" ? undefined : dest.id,
      toSeatIndex: dest.role === "hand" ? dest.ownerSeat : undefined,
      delayMs: 0,
      durationMs: Number(act.durationMs) || 340
    });
    if (!src.items.length) runTriggers("on_container_empty", { targetId: src.id }, animEvents);
  });

  registerAction("discard_lower_cards", (act, eventCtx) => {
    const master = ctxState().masterState;
    const prop = act.prop || "card_value";
    const refVal = Number(resolveValue(act.than, eventCtx));
    const dest = master.containers[act.toContainerId];
    if (!dest || !Number.isFinite(refVal)) return;
    Object.values(master.containers).forEach((c) => {
      if (c.role !== "hand") return;
      const keep = [];
      c.items.forEach((id) => {
        const inst = master.instances[id];
        if (inst && Number(inst.props?.[prop]) < refVal) {
          inst.containerId = dest.id;
          inst.faceUp = true;
          dest.items.push(id);
        } else {
          keep.push(id);
        }
      });
      c.items = keep;
    });
  });

  registerAction("set_var", (act, eventCtx, animEvents) => {
    const master = ctxState().masterState;
    const delta = Number(resolveValue(act.value, eventCtx));
    const op = act.op || "set";
    if (act.scope === "seat") {
      const seatIdx = act.seat === "actor" ? eventCtx.actorSeat : Number(act.seat);
      if (!master.seatVars[seatIdx]) master.seatVars[seatIdx] = {};
      const prev = master.seatVars[seatIdx][act.key];
      master.seatVars[seatIdx][act.key] = op === "add" ? (Number(prev) || 0) + delta : op === "sub" ? (Number(prev) || 0) - delta : resolveValue(act.value, eventCtx);
      runTriggers("on_var_changed", { ...eventCtx, varName: act.key, scope: "seat", seatIndex: seatIdx }, animEvents);
    } else {
      const prev = master.vars[act.key];
      let next = op === "add" ? (Number(prev) || 0) + delta : op === "sub" ? (Number(prev) || 0) - delta : resolveValue(act.value, eventCtx);
      if (typeof next === "number") {
        if (act.min !== undefined) next = Math.max(Number(act.min), next);
        if (act.max !== undefined) next = Math.min(Number(act.max), next);
      }
      master.vars[act.key] = next;
      runTriggers("on_var_changed", { ...eventCtx, varName: act.key, scope: "global" }, animEvents);
    }
  });

  registerAction("set_all_seats_var", (act, eventCtx) => {
    const master = ctxState().masterState;
    stateApi().activeSeats().forEach((s) => {
      if (!master.seatVars[s.seat_index]) master.seatVars[s.seat_index] = {};
      master.seatVars[s.seat_index][act.key] = resolveValue(act.value, eventCtx);
    });
  });

  registerAction("refresh_component", (act, eventCtx) => {
    const domId = resolveValue(act.domId, eventCtx);
    if (domId && window.DGA_TableViewport?.refreshForgedComponent) {
      window.DGA_TableViewport.refreshForgedComponent(domId, {
        payload_data: structuredClone(act.payloadPatch || {})
      });
    }
  });

  registerAction("set_widget", (act, eventCtx) => {
    //=========This code for "Sync set_widget disabled state to CAD action_button containers"=========
    const master = ctxState().masterState;
    if (act.disabled !== undefined && master?.containers?.[act.domId]) {
      master.containers[act.domId].disabled = Boolean(act.disabled);
    }
    //=========This code for "Sync set_widget disabled state to CAD action_button containers"=========
    if (act.disabled !== undefined) window.DGA_Widgets?.setWidgetDisabled?.(act.domId, Boolean(act.disabled));
    if (act.value !== undefined) window.DGA_Widgets?.setWidgetValue?.(act.domId, resolveValue(act.value, eventCtx));
    if (act.visible === true) window.DGA_Widgets?.showWidget?.(act.domId);
    if (act.visible === false) window.DGA_Widgets?.hideWidget?.(act.domId);
  });

  registerAction("show_banner", (act) => {
    window.DGA_TableFeatures?.setStageStatusBanner?.({ en: act.text_en || "", ar: act.text_ar || "" });
    if (act.durationMs) {
      stateApi().scheduleTimer(() => window.DGA_TableFeatures?.setStageStatusBanner?.(null), Number(act.durationMs));
    }
  });

  //=========This code for "Broadcast Bilingual Runtime Action Logs to All Room Clients"=========
  registerAction("log_event", (act) => {
    const bilingualEntry = { en: act.en || "", ar: act.ar || act.en || "" };
    window.DGA_Utilities?.pushActionLog?.(bilingualEntry);
    if (stateApi().isAuthority() && ctxState().activeRoom?.room_id) {
      window.DGA_Supabase?.broadcastRoomEvent?.("dga_chat_msg", {
        sender: "Referee",
        text: bilingualEntry,
        is_log: true,
        is_whisper: false
      });
    }
  });
  //=========This code for "Broadcast Bilingual Runtime Action Logs to All Room Clients"=========

  registerAction("propose_vote", (act, eventCtx) => {
    if (!window.DGA_TableFeatures?.proposeTableVote) return;
    window.DGA_TableFeatures.proposeTableVote({
      title_en: act.title_en || "Approve action?",
      title_ar: act.title_ar || "الموافقة على الإجراء؟",
      onPass: () => {
        if (stateApi().isAuthority() && Array.isArray(act.onPass)) {
          const voteAnims = [];
          act.onPass.forEach((sub) => executeAction(sub, eventCtx, voteAnims));
          const st = ctxState();
          st.clientView = stateApi().buildViewForSeat(stateApi().getMySeat()?.seat_index ?? null);
          window.DGA_RuntimeRenderer?.renderClientView?.(voteAnims);
          window.DGA_RuntimeSync?.broadcastStateSync?.(voteAnims);
        }
      }
    });
  });

  registerAction("set_input_locked", (act) => {
    ctxState().masterState.inputLocked = Boolean(act.locked);
  });

  registerAction("end_match", (act) => {
    const master = ctxState().masterState;
    master.ended = true;
    master.inputLocked = true;
    master.winner = act.winner || "team";
    window.DGA_TableFeatures?.setStageStatusBanner?.({
      en: act.banner_en || "Match Complete!",
      ar: act.banner_ar || "انتهت المباراة!"
    });
  });

  //=========This code for "Register Open Rulebook Client Action"=========
  registerAction("open_rulebook", (act) => {
    const gid = (act.gameId && String(act.gameId).trim()) || ctxState().activeGameMeta?.game_id || undefined;
    window.DGA_Utilities?.openRulebookForGame?.(gid);
  });
  //=========This code for "Register Open Rulebook Client Action"=========

  //=========This code for "Register Seat-Targeted Choice (open_choice) and Server RNG Dice (roll_dice) Actions"=========
  registerAction("open_choice", (act, eventCtx) => {
    if (!window.DGA_RuntimeCinematics?.startTargetedChoicePrompt) return;
    window.DGA_RuntimeCinematics.startTargetedChoicePrompt(act, eventCtx, (chosen) => {
      if (!stateApi().isAuthority()) return;
      const st = ctxState();
      if (!st?.masterState) return;
      const cbAnims = [];
      const nextCtx = {
        ...(eventCtx || {}),
        choiceId: act.choiceId || "",
        choiceValue: chosen?.value ?? chosen?.clueValue ?? chosen,
        choiceLabel: chosen?.label_en || chosen?.label || "",
        targetSeat: chosen?.targetSeat ?? chosen?.seatIndex ?? null
      };
      if (Array.isArray(act.onSelect)) {
        act.onSelect.forEach((sub) => executeAction(sub, nextCtx, cbAnims));
      }
      if (act.onSelectCode && String(act.onSelectCode).trim()) {
        executeAction({ type: "code_exec", code: act.onSelectCode }, nextCtx, cbAnims);
      }
      if (typeof act.onSelectFn === "function") {
        act.onSelectFn(chosen, nextCtx, cbAnims);
      }
      runTriggers("on_choice_selected", nextCtx, cbAnims);
      st.clientView = stateApi().buildViewForSeat(stateApi().getMySeat()?.seat_index ?? null);
      window.DGA_RuntimeRenderer?.renderClientView?.(cbAnims);
      window.DGA_RuntimeSync?.broadcastStateSync?.(cbAnims);
    });
  });

  registerAction("roll_dice", (act, eventCtx) => {
    const rngFn = window.DGA_Utilities?.requestServerRng;
    if (typeof rngFn !== "function") return;
    const sides = Number(resolveValue(act.sides, eventCtx)) || 6;
    Promise.resolve(rngFn("dice", { sides, count: 1 }))
      .then((res) => {
        if (!stateApi().isAuthority()) return;
        const st = ctxState();
        if (!st?.masterState) return;
        const dieVal = Array.isArray(res?.result) ? Number(res.result[0]) : Number(res?.result);
        const varKey = act.saveToVar ? String(act.saveToVar).trim() : "";
        if (varKey) {
          st.masterState.vars[varKey] = dieVal;
        }
        const cbAnims = [];
        const nextCtx = { ...(eventCtx || {}), diceResult: dieVal };
        if (Array.isArray(act.onRolled)) {
          act.onRolled.forEach((sub) => executeAction(sub, nextCtx, cbAnims));
        }
        if (act.onRolledCode && String(act.onRolledCode).trim()) {
          executeAction({ type: "code_exec", code: act.onRolledCode }, nextCtx, cbAnims);
        }
        if (typeof act.onRolledFn === "function") {
          act.onRolledFn(dieVal, nextCtx, cbAnims);
        }
        runTriggers("on_dice_rolled", nextCtx, cbAnims);
        st.clientView = stateApi().buildViewForSeat(stateApi().getMySeat()?.seat_index ?? null);
        window.DGA_RuntimeRenderer?.renderClientView?.(cbAnims);
        window.DGA_RuntimeSync?.broadcastStateSync?.(cbAnims);
      })
      .catch((err) => {
        console.warn("[DGA_RuntimeActions] roll_dice failed:", err);
      });
  });
  //=========This code for "Register Seat-Targeted Choice (open_choice) and Server RNG Dice (roll_dice) Actions"=========

  //=========This code for "Register Interactive Team Prompt and Cinematic Stage Banner Actions"=========
  function runPromptOutcomeCallback(act, eventCtx, hookKey, codeKey) {
    if (!stateApi().isAuthority()) return;
    const st = ctxState();
    if (!st?.masterState) return;
    const cbAnims = [];
    if (Array.isArray(act[hookKey])) {
      act[hookKey].forEach((sub) => executeAction(sub, eventCtx, cbAnims));
    }
    if (act[codeKey] && String(act[codeKey]).trim()) {
      executeAction({ type: "code_exec", code: act[codeKey] }, eventCtx, cbAnims);
    }
    if (typeof act[hookKey + "Fn"] === "function") {
      act[hookKey + "Fn"](cbAnims);
    }
    st.clientView = stateApi().buildViewForSeat(stateApi().getMySeat()?.seat_index ?? null);
    window.DGA_RuntimeRenderer?.renderClientView?.(cbAnims);
    window.DGA_RuntimeSync?.broadcastStateSync?.(cbAnims);
  }

  registerAction("interactive_prompt", (act, eventCtx) => {
    if (!window.DGA_RuntimeCinematics?.startInteractivePrompt) return;
    window.DGA_RuntimeCinematics.startInteractivePrompt(act, eventCtx, {
      onPass: () => runPromptOutcomeCallback(act, eventCtx, "onPass", "onPassCode"),
      onFail: () => runPromptOutcomeCallback(act, eventCtx, "onFail", "onFailCode")
    });
  });

  registerAction("cinematic_banner", (act, eventCtx) => {
    if (!window.DGA_RuntimeCinematics?.showCinematicBanner) return;
    const seatsList = stateApi().seats();
    const actor = seatsList.find((s) => s.seat_index === eventCtx?.actorSeat);
    window.DGA_RuntimeCinematics.showCinematicBanner({
      style: act.style || "swoosh_green",
      text_en: act.text_en || "",
      text_ar: act.text_ar || act.text_en || "",
      playerName: act.playerName || actor?.display_name || "",
      durationMs: act.durationMs
    });
  });

  //=========This code for "Register Customizable Audience-Targeted Stage Message Action (stage_message)"=========
  registerAction("stage_message", (act, eventCtx) => {
    if (!window.DGA_RuntimeCinematics?.showStageMessage) return;
    const seatsList = stateApi().seats();
    const actor = seatsList.find((s) => Number(s.seat_index) === Number(eventCtx?.actorSeat));
    const rawTargetSeat = act.targetSeat !== undefined && act.targetSeat !== ""
      ? resolveValue(act.targetSeat, eventCtx)
      : eventCtx?.targetSeat;
    const targetSeatObj = rawTargetSeat != null
      ? seatsList.find((s) => Number(s.seat_index) === Number(rawTargetSeat))
      : null;
    const resolvedTargetSeats = act.targetSeats !== undefined
      ? resolveValue(act.targetSeats, eventCtx)
      : (rawTargetSeat != null ? [Number(rawTargetSeat)] : []);

    window.DGA_RuntimeCinematics.showStageMessage({
      text_en: String(resolveValue(act.text_en, eventCtx) || ""),
      text_ar: String(resolveValue(act.text_ar, eventCtx) || resolveValue(act.text_en, eventCtx) || ""),
      preset: act.preset || "info",
      bgColor: act.bgColor || "",
      borderColor: act.borderColor || "",
      textColor: act.textColor || "",
      icon: act.icon !== undefined ? act.icon : undefined,
      size: act.size || "md",
      position: act.position || "top_center",
      animation: act.animation || "fade",
      durationMs: act.durationMs !== undefined ? Number(act.durationMs) : 3500,
      dismissible: act.dismissible !== false,
      audience: act.audience || "all",
      actorSeat: eventCtx?.actorSeat ?? null,
      targetSeats: resolvedTargetSeats,
      playerName: act.playerName || actor?.display_name || "",
      targetName: act.targetName || targetSeatObj?.display_name || "",
      valueText: act.valueText !== undefined ? resolveValue(act.valueText, eventCtx) : (eventCtx?.clueValue ?? eventCtx?.value ?? "")
    });
  });
  //=========This code for "Register Customizable Audience-Targeted Stage Message Action (stage_message)"=========
  //=========This code for "Register Interactive Team Prompt and Cinematic Stage Banner Actions"=========

  //=========This code for "Register Unified Runtime Element Transform Action (transform_element)"=========\r
  registerAction("transform_element", (act, eventCtx) => {
    const master = ctxState().masterState;
    if (!master) return;
    const targetId = String(resolveValue(act.targetId, eventCtx) || "").trim();
    if (!targetId) return;
    if (!master.elementTransforms) master.elementTransforms = {};
    const cur = { ...(master.elementTransforms[targetId] || {}) };

    if (act.flipped !== undefined && act.flipped !== null && act.flipped !== "") {
      cur.flipped = Boolean(resolveValue(act.flipped, eventCtx));
    }
    if (act.rotation !== undefined && act.rotation !== null && act.rotation !== "") {
      const deg = Number(resolveValue(act.rotation, eventCtx));
      if (Number.isFinite(deg)) cur.rotation = deg;
    }
    if (act.x !== undefined && act.x !== null && act.x !== "") {
      const nx = Number(resolveValue(act.x, eventCtx));
      if (Number.isFinite(nx)) cur.x = nx;
    }
    if (act.y !== undefined && act.y !== null && act.y !== "") {
      const ny = Number(resolveValue(act.y, eventCtx));
      if (Number.isFinite(ny)) cur.y = ny;
    }
    if (act.scale !== undefined && act.scale !== null && act.scale !== "") {
      const sc = Number(resolveValue(act.scale, eventCtx));
      if (Number.isFinite(sc)) cur.scale = sc;
    }
    if (act.visible !== undefined && act.visible !== null && act.visible !== "") {
      cur.visible = Boolean(resolveValue(act.visible, eventCtx));
    }
    if (act.fx !== undefined) {
      cur.fx = act.fx ? structuredClone(resolveValue(act.fx, eventCtx)) : null;
    }

    master.elementTransforms[targetId] = cur;
  });
  //=========This code for "Register Unified Runtime Element Transform Action (transform_element)"=========

  //=========This code for "Register Multi-Pawn Zone Occupancy Action (move_pawn_to_zone)"=========
  registerAction("move_pawn_to_zone", (act, eventCtx) => {
    const master = ctxState().masterState;
    if (!master) return;
    const pawnId = String(resolveValue(act.pawnId, eventCtx) || "").trim();
    if (!pawnId) return;
    const rawZone = resolveValue(act.zoneId, eventCtx);
    const zoneId = rawZone != null ? String(rawZone).trim() : "";
    if (!master.pawnZones || typeof master.pawnZones !== "object") master.pawnZones = {};
    if (zoneId) master.pawnZones[pawnId] = zoneId;
    else delete master.pawnZones[pawnId];
  });
  //=========This code for "Register Multi-Pawn Zone Occupancy Action (move_pawn_to_zone)"=========\r

  //=========This code for "Shared Code Execution Helper for code_exec and run_card_effect"=========
  function executeLogicCodeBlock(rawCode, master, eventCtx, animEvents) {
    const code = String(rawCode || "").trim();
    if (!code || !master) return;
    try {
      const api = {
        shuffle: (containerId) => executeAction({ type: "shuffle", containerId }, eventCtx, animEvents),
        deal: (fromContainerId, count, faceUp = true, staggerMs = 110) =>
          executeAction({ type: "deal_to_seats", fromContainerId, count, faceUp, staggerMs }, eventCtx, animEvents),
        draw: (fromContainerId, toContainerId, faceUp = true) =>
          executeAction({
            type: "draw_top",
            fromContainerId,
            toContainerId: toContainerId || undefined,
            toActorHand: !toContainerId,
            faceUp
          }, eventCtx, animEvents),
        move: (instanceId, toContainerId, faceUp) =>
          executeAction({ type: "move_instance", instanceId, toContainerId, faceUp }, eventCtx, animEvents),
        discardLower: (prop, thanVal, toContainerId) =>
          executeAction({ type: "discard_lower_cards", prop, than: thanVal, toContainerId }, eventCtx, animEvents),
        setAllSeats: (key, value) =>
          executeAction({ type: "set_all_seats_var", key, value }, eventCtx, animEvents),
        widget: (domId, patch) =>
          executeAction({ type: "set_widget", domId, ...(patch || {}) }, eventCtx, animEvents),
        mat: (domId, payloadPatch) =>
          executeAction({ type: "refresh_component", domId, payloadPatch }, eventCtx, animEvents),
        matLayerFX: (domId, layerId, fxPatch) => {
          const patch = { layer_overrides: { [layerId]: fxPatch || {} } };
          executeAction({ type: "refresh_component", domId, payloadPatch: patch }, eventCtx, animEvents);
        },
        banner: (text_en, text_ar, durationMs) =>
          executeAction({ type: "show_banner", text_en, text_ar, durationMs }, eventCtx, animEvents),
        log: (en, ar) =>
          executeAction({ type: "log_event", en, ar }, eventCtx, animEvents),
        lockInput: (locked) =>
          executeAction({ type: "set_input_locked", locked: Boolean(locked) }, eventCtx, animEvents),
        endMatch: (winner, banner_en, banner_ar) =>
          executeAction({ type: "end_match", winner, banner_en, banner_ar }, eventCtx, animEvents),
        flip: (targetId, flipped = true) =>
          executeAction({ type: "transform_element", targetId, flipped: Boolean(flipped) }, eventCtx, animEvents),
        rotate: (targetId, deg) =>
          executeAction({ type: "transform_element", targetId, rotation: Number(deg) || 0 }, eventCtx, animEvents),
        moveTo: (targetId, x, y) =>
          executeAction({ type: "transform_element", targetId, x: Number(x), y: Number(y) }, eventCtx, animEvents),
        setVisible: (targetId, visible = true) =>
          executeAction({ type: "transform_element", targetId, visible: Boolean(visible) }, eventCtx, animEvents),
        setElementFx: (targetId, fx) =>
          executeAction({ type: "transform_element", targetId, fx }, eventCtx, animEvents),
        cardProp: (targetOrProp, maybeProp) => readInstanceOrContainerProp(master, eventCtx, targetOrProp, maybeProp),
        cardNum: (targetOrProp, maybeProp) => {
          const raw = readInstanceOrContainerProp(master, eventCtx, targetOrProp, maybeProp);
          const n = Number(raw);
          return Number.isFinite(n) ? n : 0;
        },
        activeSeats: () => stateApi().activeSeats(),
        playerCount: () => stateApi().activeSeats().length,
        promptReady: (opts, onPassFn) =>
          executeAction({ type: "interactive_prompt", mode: "ready_check", ...(opts || {}), onPassFn }, eventCtx, animEvents),
        promptVote: (opts, onPassFn, onFailFn) =>
          executeAction({ type: "interactive_prompt", mode: "unanimous_vote", ...(opts || {}), onPassFn, onFailFn }, eventCtx, animEvents),
        promptMajorityVote: (opts, onPassFn, onFailFn) =>
          executeAction({ type: "interactive_prompt", mode: "majority_vote", ...(opts || {}), onPassFn, onFailFn }, eventCtx, animEvents),
        stageMessage: (opts) =>
          executeAction({ type: "stage_message", ...(opts || {}) }, eventCtx, animEvents),
        cinematicBanner: (style, text_en, text_ar, durationMs) =>
          executeAction({ type: "cinematic_banner", style, text_en, text_ar, durationMs }, eventCtx, animEvents),
        openRulebook: (gameId) =>
          executeAction({ type: "open_rulebook", gameId }, eventCtx, animEvents),
        promptChoice: (opts, onSelectFn) =>
          executeAction({ type: "open_choice", ...(opts || {}), onSelectFn }, eventCtx, animEvents),
        rollDice: (sides = 6, saveToVar = "", onRolledFn = null) =>
          executeAction({ type: "roll_dice", sides, saveToVar, onRolledFn }, eventCtx, animEvents),
        movePawnToZone: (pawnId, zoneId) =>
          executeAction({ type: "move_pawn_to_zone", pawnId, zoneId }, eventCtx, animEvents),
        runCardEffect: (effectCode, extraCtx) => {
          const nextCtx = extraCtx && typeof extraCtx === "object" ? { ...(eventCtx || {}), ...extraCtx } : eventCtx;
          executeAction({ type: "run_card_effect", effectCode }, nextCtx, animEvents);
        }
      };

      const fn = new Function(
        "vars", "seatVars", "ctx", "containers", "instances", "transforms",
        "shuffle", "deal", "draw", "move", "discardLower", "setAllSeats",
        "widget", "mat", "matLayerFX", "banner", "log", "lockInput", "endMatch",
        "flip", "rotate", "moveTo", "setVisible", "setElementFx", "cardProp", "cardNum", "activeSeats", "playerCount",
        "promptReady", "promptVote", "promptMajorityVote", "stageMessage", "cinematicBanner", "openRulebook", "promptChoice", "rollDice", "movePawnToZone", "runCardEffect",
        '"use strict";\n' + code
      );
      fn(
        master.vars, master.seatVars, eventCtx || {}, master.containers, master.instances, master.elementTransforms || {},
        api.shuffle, api.deal, api.draw, api.move, api.discardLower, api.setAllSeats,
        api.widget, api.mat, api.matLayerFX, api.banner, api.log, api.lockInput, api.endMatch,
        api.flip, api.rotate, api.moveTo, api.setVisible, api.setElementFx, api.cardProp, api.cardNum, api.activeSeats, api.playerCount,
        api.promptReady, api.promptVote, api.promptMajorityVote, api.stageMessage, api.cinematicBanner, api.openRulebook, api.promptChoice, api.rollDice, api.movePawnToZone, api.runCardEffect
      );
    } catch (err) {
      console.warn("[DGA_RuntimeActions] code_exec error:", err.message, "Code:", code);
    }
  }

  registerAction("run_card_effect", (act, eventCtx, animEvents) => {
    const master = ctxState().masterState;
    if (!master) return;
    const rawCode = act.effectCode !== undefined && act.effectCode !== ""
      ? resolveValue(act.effectCode, eventCtx)
      : (eventCtx?.effect_code || eventCtx?.bad_stuff_code || "");
    const effectCode = String(rawCode || "").trim();
    if (!effectCode) return;
    const entry = ctxState().logicConfig?.card_effects?.[effectCode];
    if (!entry || !String(entry.code || "").trim()) return;
    executeLogicCodeBlock(entry.code, master, eventCtx, animEvents);
  });
  //=========This code for "Shared Code Execution Helper for code_exec and run_card_effect"=========

  registerAction("code_exec", (act, eventCtx, animEvents) => {
    executeLogicCodeBlock(act.code, ctxState().masterState, eventCtx, animEvents);
  });

  //=========This code for "Execute Client-Local UI Rules Without Host Roundtrip"=========
  function runClientLocalTriggers(triggerName, eventCtx) {
    const LOCAL_ACTION_TYPES = new Set(["open_rulebook"]);
    const rules = Array.isArray(ctxState().logicConfig?.rules) ? ctxState().logicConfig.rules : [];
    const hasMaster = Boolean(ctxState().masterState);
    let executedAny = false;

    for (const rule of rules) {
      if (!rule || rule.enabled === false || rule.when !== triggerName) continue;
      if (rule.targetId && rule.targetId !== eventCtx?.targetId) continue;
      if (!Array.isArray(rule.then) || rule.then.length === 0) continue;
      if (!rule.then.every((a) => a && LOCAL_ACTION_TYPES.has(a.type))) continue;
      if (hasMaster && !evaluateCondition(rule.if, eventCtx, rule.ifCode)) continue;

      executedAny = true;
      for (const act of rule.then) {
        executeAction(act, eventCtx, []);
      }
      if (rule.stopPropagation) break;
    }
    return executedAny;
  }
  //=========This code for "Execute Client-Local UI Rules Without Host Roundtrip"=========

  return {
    registerAction,
    resolveValue,
    evaluateCondition,
    runTriggers,
    runClientLocalTriggers,
    executeAction
  };
})();
