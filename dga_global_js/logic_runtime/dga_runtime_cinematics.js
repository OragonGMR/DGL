//=========This code for "DGA Logic Runtime: Synchronized Interactive Team Prompts & Cinematic Stage Banners"=========
window.DGA_RuntimeCinematics = (function () {
  "use strict";

  const stateApi = () => window.DGA_RuntimeState;
  const ctxState = () => stateApi()?.getContext?.();

  let activePrompt = null;
  let pendingCallbacks = new Map();
  //=========This code for "Track Pending Seat-Targeted Choice Callbacks"=========
  const pendingChoiceCallbacks = new Map();
  //=========This code for "Track Pending Seat-Targeted Choice Callbacks"=========
  const timers = new Set();

  function later(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  }

  function clearTimers() {
    for (const id of timers) clearTimeout(id);
    timers.clear();
  }

  function getLang() {
    return window.DGA_I18n?.getLanguage?.() === "ar" ? "ar" : "en";
  }

  function localize(obj, key, fallback = "") {
    if (!obj) return fallback;
    const lang = getLang();
    if (lang === "ar") return obj[key + "_ar"] || obj[key + "_en"] || fallback;
    return obj[key + "_en"] || obj[key + "_ar"] || fallback;
  }

  //=========This code for "Format dynamic player, target, and value placeholders in stage messages"=========
  function formatPlayerText(templateStr, playerName, targetName = "", valueText = "") {
    return String(templateStr || "")
      .replace(/\{player\}/gi, playerName || "Player")
      .replace(/\{target\}/gi, targetName || "")
      .replace(/\{value\}/gi, valueText !== undefined && valueText !== null ? String(valueText) : "");
  }
  //=========This code for "Format dynamic player, target, and value placeholders in stage messages"=========

  function ensureOverlayLayer() {
    const stage = document.getElementById("dga_table_stage_wrapper");
    if (!stage) return null;
    let layer = document.getElementById("dga_cinematic_overlay_layer");
    if (!layer) {
      layer = document.createElement("div");
      layer.id = "dga_cinematic_overlay_layer";
      layer.className = "dga_cinematic_overlay_layer";
      stage.appendChild(layer);
    }
    return layer;
  }

  function broadcastCinematic(payload) {
    const room = ctxState()?.activeRoom || window.DGA_Loader?.getCurrentRoom?.();
    if (!room?.room_id) return;
    window.DGA_Supabase?.broadcastRoomEvent?.("dga_board_update", {
      isLogicRuntimeCinematic: true,
      roomId: room.room_id,
      ...payload
    });
  }

  function getHumanSeats() {
    const room = ctxState()?.activeRoom || window.DGA_Loader?.getCurrentRoom?.();
    const seats = Array.isArray(room?.seats_config) ? room.seats_config : [];
    return seats.filter((s) => s.seat_type === "human" && s.user_id && !window.DGA_Rooms?.isSeatDisconnected?.(s.seat_index));
  }

  function getBotSeats() {
    const room = ctxState()?.activeRoom || window.DGA_Loader?.getCurrentRoom?.();
    const seats = Array.isArray(room?.seats_config) ? room.seats_config : [];
    return seats.filter((s) => s.seat_type === "bot");
  }

  function getMySeat() {
    const uid = window.DGA_Supabase?.getCurrentProfile?.()?.id;
    return getHumanSeats().find((s) => s.user_id === uid) || null;
  }

  function triggerShatterFromElement(cardEl) {
    if (!cardEl || !cardEl.isConnected) return;
    const rect = cardEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const shardStage = document.createElement("div");
    shardStage.className = "dga_cinematic_shatter_stage";
    shardStage.style.left = rect.left + "px";
    shardStage.style.top = rect.top + "px";
    shardStage.style.width = rect.width + "px";
    shardStage.style.height = rect.height + "px";

    const cols = 5;
    const rows = 3;
    const cellW = rect.width / cols;
    const cellH = rect.height / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const shard = document.createElement("div");
        shard.className = "dga_cinematic_shatter_shard";
        shard.style.left = (c * cellW) + "px";
        shard.style.top = (r * cellH) + "px";
        shard.style.width = Math.ceil(cellW + 2) + "px";
        shard.style.height = Math.ceil(cellH + 2) + "px";
        const angle = Math.atan2((r - 1) + (Math.random() - 0.5), (c - 2) + (Math.random() - 0.5));
        const dist = 95 + Math.random() * 140;
        shard.style.setProperty("--shard-dx", Math.round(Math.cos(angle) * dist) + "px");
        shard.style.setProperty("--shard-dy", Math.round(Math.sin(angle) * dist + 40) + "px");
        shard.style.setProperty("--shard-rot", Math.round((Math.random() - 0.5) * 180) + "deg");
        shardStage.appendChild(shard);
      }
    }

    document.body.appendChild(shardStage);
    later(() => shardStage.remove(), 920);
  }

  function showCinematicBanner(config, remote = false) {
    const layer = ensureOverlayLayer();
    if (!layer || !config) return;

    const style = config.style || "swoosh_green";
    const text = formatPlayerText(localize(config, "text", config.text_en || ""), config.playerName || "");
    if (!text) return;

    if (!remote && stateApi()?.isAuthority?.()) {
      broadcastCinematic({
        action: "banner",
        config: {
          style,
          text_en: config.text_en || "",
          text_ar: config.text_ar || config.text_en || "",
          playerName: config.playerName || ""
        }
      });
    }

    if (style === "shatter_callout") {
      const existingCard = layer.querySelector(".dga_cinematic_prompt_card");
      if (existingCard) {
        triggerShatterFromElement(existingCard);
        existingCard.remove();
      }
      const big = document.createElement("div");
      big.className = "dga_cinematic_big_callout";
      big.textContent = text;
      layer.appendChild(big);
      later(() => big.remove(), 2450);
      return;
    }

    if (style === "fail_callout") {
      const failEl = document.createElement("div");
      failEl.className = "dga_cinematic_fail_callout";
      failEl.textContent = text;
      layer.appendChild(failEl);
      later(() => failEl.remove(), 2450);
      return;
    }

    if (style === "pulse_red" || style === "pulse_yellow") {
      const card = document.createElement("div");
      card.className = "dga_cinematic_prompt_card " + (style === "pulse_red" ? "dga_theme_red" : "dga_theme_yellow");
      const msg = document.createElement("div");
      msg.className = "dga_cinematic_prompt_text";
      msg.textContent = text;
      card.appendChild(msg);
      layer.appendChild(card);
      later(() => card.remove(), Number(config.durationMs) || 2800);
      return;
    }

    const swoosh = document.createElement("div");
    swoosh.className = "dga_cinematic_swoosh_banner";
    swoosh.textContent = text;
    layer.appendChild(swoosh);
    later(() => swoosh.remove(), 3850);
  }

  function renderPromptUI() {
    const layer = ensureOverlayLayer();
    if (!layer) return;
    layer.querySelectorAll(".dga_cinematic_prompt_card").forEach((n) => n.remove());
    if (!activePrompt) return;

    const p = activePrompt;
    const card = document.createElement("div");
    card.className = "dga_cinematic_prompt_card dga_theme_" + (p.theme || (p.mode === "ready_check" ? "red" : "yellow"));
    card.dataset.promptId = p.id;

    const msg = document.createElement("div");
    msg.className = "dga_cinematic_prompt_text";
    msg.textContent = formatPlayerText(localize(p, "prompt"), p.initiatorName);
    card.appendChild(msg);

    const chipsRow = document.createElement("div");
    chipsRow.className = "dga_cinematic_seat_chips";
    p.players.forEach((pl) => {
      const chip = document.createElement("span");
      const dec = p.decisions[pl.userId];
      chip.className = "dga_cinematic_seat_chip" + (dec === true ? " is_ready" : "");
      chip.textContent = pl.displayName + " " + (dec === true ? "✅" : dec === false ? "❌" : "⏳");
      chipsRow.appendChild(chip);
    });
    getBotSeats().forEach((bot) => {
      const chip = document.createElement("span");
      chip.className = "dga_cinematic_seat_chip is_ready";
      chip.textContent = (bot.display_name || "Bot") + " ✅";
      chipsRow.appendChild(chip);
    });
    card.appendChild(chipsRow);

    //=========This code for "Majority vote tie-breaker UI and customizable non-target waiting note"=========
    const mySeat = getMySeat();
    const roomRef = ctxState()?.activeRoom || window.DGA_Loader?.getCurrentRoom?.();
    const isRoomHost = Boolean(mySeat && (mySeat.is_host || (roomRef?.host_user_id && mySeat.user_id === roomRef.host_user_id)));
    const myEntry = mySeat ? p.players.find((pl) => pl.userId === mySeat.user_id) : null;

    if (!myEntry && p.hideForNonTargets) {
      return;
    }

    if (p.tieBreaker) {
      const tieNote = document.createElement("div");
      tieNote.style.cssText = "text-align:center;font-size:12.5px;font-weight:700;color:#fbbf24;margin-top:8px;";
      tieNote.textContent = localize({
        tie_en: isRoomHost ? "⚖️ Vote tied! Cast the deciding vote:" : "⚖️ Vote tied! Waiting for the host to break the tie...",
        tie_ar: isRoomHost ? "⚖️ تعادل في التصويت! اختر القرار الحاسم:" : "⚖️ تعادل في التصويت! في انتظار المضيف لحسم النتيجة..."
      }, "tie");
      card.appendChild(tieNote);
    }

    const canActNow = p.tieBreaker ? isRoomHost : Boolean(myEntry);
    if (canActNow) {
      const alreadyResponded = p.tieBreaker ? false : Object.hasOwn(p.decisions, myEntry.userId);
      const btnRow = document.createElement("div");
      btnRow.className = "dga_cinematic_prompt_actions";

      const acceptBtn = document.createElement("button");
      acceptBtn.type = "button";
      acceptBtn.className = "dga_cinematic_btn_accept";
      acceptBtn.disabled = alreadyResponded;
      acceptBtn.textContent = localize(p, "accept_label", p.mode === "ready_check" ? "I am focused" : "Agree");
      acceptBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        submitPromptResponse(p.id, true);
      });
      btnRow.appendChild(acceptBtn);

      if (p.mode === "unanimous_vote" || p.mode === "majority_vote") {
        const declineBtn = document.createElement("button");
        declineBtn.type = "button";
        declineBtn.className = "dga_cinematic_btn_decline";
        declineBtn.disabled = alreadyResponded;
        declineBtn.textContent = localize(p, "decline_label", "Decline");
        declineBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          submitPromptResponse(p.id, false);
        });
        btnRow.appendChild(declineBtn);
      }

      card.appendChild(btnRow);
    } else if (p.nonTarget_en || p.nonTarget_ar || p.hostOnly) {
      const waitNote = document.createElement("div");
      waitNote.style.cssText = "text-align:center;font-size:12px;color:#cbd5e1;margin-top:8px;";
      waitNote.textContent = localize({
        note_en: p.nonTarget_en || "Waiting for the room host to choose match settings...",
        note_ar: p.nonTarget_ar || p.nonTarget_en || "في انتظار اختيار مضيف الغرفة لإعدادات المباراة..."
      }, "note");
      card.appendChild(waitNote);
    }
    //=========This code for "Majority vote tie-breaker UI and customizable non-target waiting note"=========

    layer.appendChild(card);
  }

  function finalizePromptOnClient(promptSnapshot, outcome) {
    const layer = ensureOverlayLayer();
    const cardEl = layer?.querySelector(".dga_cinematic_prompt_card");
    activePrompt = null;

    if (outcome === "passed") {
      const effect = promptSnapshot.complete_effect || (promptSnapshot.mode === "ready_check" ? "shatter" : "swoosh_green");
      const textEn = formatPlayerText(promptSnapshot.complete_en || "", promptSnapshot.initiatorName);
      const textAr = formatPlayerText(promptSnapshot.complete_ar || promptSnapshot.complete_en || "", promptSnapshot.initiatorName);

      if (effect === "shatter") {
        if (cardEl) triggerShatterFromElement(cardEl);
        cardEl?.remove();
        if (textEn || textAr) {
          showCinematicBanner({ style: "shatter_callout", text_en: textEn, text_ar: textAr }, true);
        }
      } else if (effect === "swoosh_green") {
        cardEl?.remove();
        if (textEn || textAr) {
          showCinematicBanner({ style: "swoosh_green", text_en: textEn, text_ar: textAr }, true);
        }
      } else {
        cardEl?.remove();
        if (textEn || textAr) {
          showCinematicBanner({ style: "pulse_yellow", text_en: textEn, text_ar: textAr, durationMs: 2400 }, true);
        }
      }
    } else {
      cardEl?.remove();
      const failEn = formatPlayerText(promptSnapshot.fail_en || "", promptSnapshot.initiatorName);
      const failAr = formatPlayerText(promptSnapshot.fail_ar || promptSnapshot.fail_en || "", promptSnapshot.initiatorName);
      if (failEn || failAr) {
        showCinematicBanner({ style: "fail_callout", text_en: failEn, text_ar: failAr }, true);
      }
    }
  }

  function startInteractivePrompt(config, eventCtx, callbacks = {}) {
    if (!stateApi()?.isAuthority?.()) return false;
    if (activePrompt) return false;

    const humans = getHumanSeats();
    if (!humans.length) return false;

    //=========This code for "Support majority_vote mode and initiator auto-confirm rules"=========
    const initiatorSeat = humans.find((s) => s.seat_index === eventCtx?.actorSeat) || humans[0];
    const mode = config.mode === "majority_vote"
      ? "majority_vote"
      : config.mode === "unanimous_vote"
        ? "unanimous_vote"
        : "ready_check";
    const hostSeat = humans.find((s) => s.is_host) || humans[0];
    const targetPlayers = config.hostOnly ? (hostSeat ? [hostSeat] : humans) : humans;
    const autoConfirmInitiator = config.hostOnly || mode === "majority_vote"
      ? Boolean(config.initiatorAutoConfirm === true)
      : (config.initiatorAutoConfirm !== undefined
        ? Boolean(config.initiatorAutoConfirm)
        : (mode === "unanimous_vote"));
    //=========This code for "Support majority_vote mode and initiator auto-confirm rules"=========

    const id = "prompt_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
    const decisions = {};
    if (autoConfirmInitiator && initiatorSeat?.user_id) {
      decisions[initiatorSeat.user_id] = true;
    }

    activePrompt = {
      id,
      mode,
      //=========This code for "Host-only interactive prompt flag"=========
      hostOnly: Boolean(config.hostOnly),
      //=========This code for "Host-only interactive prompt flag"=========
      //=========This code for "Majority vote tie-breaker and non-target display flags"=========
      tieBreaker: false,
      hideForNonTargets: Boolean(config.hideForNonTargets),
      nonTarget_en: config.nonTarget_en || "",
      nonTarget_ar: config.nonTarget_ar || "",
      //=========This code for "Majority vote tie-breaker and non-target display flags"=========
      theme: config.theme || (mode === "ready_check" ? "red" : "yellow"),
      initiatorName: initiatorSeat?.display_name || "Player",
      initiatorUserId: initiatorSeat?.user_id || null,
      prompt_en: config.prompt_en || (mode === "ready_check" ? "Player {player} is requesting your focus on the game" : "Player {player} is suggesting using a star"),
      prompt_ar: config.prompt_ar || config.prompt_en || "",
      accept_label_en: config.accept_label_en || (mode === "ready_check" ? "I am focused" : "Of course"),
      accept_label_ar: config.accept_label_ar || config.accept_label_en || "",
      decline_label_en: config.decline_label_en || "Decline",
      decline_label_ar: config.decline_label_ar || "رفض",
      complete_en: config.complete_en || (mode === "ready_check" ? "Everyone is focused now!" : "Everyone has agreed to the voting!"),
      complete_ar: config.complete_ar || config.complete_en || "",
      complete_effect: config.complete_effect || (mode === "ready_check" ? "shatter" : "swoosh_green"),
      fail_en: config.fail_en || "Vote failed, no stars are used",
      fail_ar: config.fail_ar || config.fail_en || "",
      players: targetPlayers.map((s) => ({ userId: s.user_id, seatIndex: s.seat_index, displayName: s.display_name || ("Seat " + s.seat_index) })),
      decisions
    };

    pendingCallbacks.set(id, {
      onPass: typeof callbacks.onPass === "function" ? callbacks.onPass : null,
      onFail: typeof callbacks.onFail === "function" ? callbacks.onFail : null
    });

    const allReady = activePrompt.players.every((pl) => activePrompt.decisions[pl.userId] === true);
    if (allReady) {
      const snap = structuredClone(activePrompt);
      const cbs = pendingCallbacks.get(id);
      pendingCallbacks.delete(id);
      finalizePromptOnClient(snap, "passed");
      broadcastCinematic({ action: "prompt_resolved", prompt: snap, outcome: "passed" });
      cbs?.onPass?.();
      return true;
    }

    renderPromptUI();
    broadcastCinematic({ action: "prompt_state", prompt: activePrompt });
    return true;
  }

  //=========This code for "Authority vote evaluation with majority_vote and host tie-breaker"=========
  function applyResponseOnAuthority(promptId, userId, accepted) {
    if (!stateApi()?.isAuthority?.() || !activePrompt || activePrompt.id !== promptId) return;

    if (activePrompt.tieBreaker) {
      const roomRef = ctxState()?.activeRoom || window.DGA_Loader?.getCurrentRoom?.();
      const hostSeat = getHumanSeats().find((s) => s.is_host || (roomRef?.host_user_id && s.user_id === roomRef.host_user_id)) || getHumanSeats()[0];
      if (!hostSeat || hostSeat.user_id !== userId) return;
      const snap = structuredClone(activePrompt);
      const cbs = pendingCallbacks.get(promptId);
      pendingCallbacks.delete(promptId);
      const outcome = accepted ? "passed" : "failed";
      finalizePromptOnClient(snap, outcome);
      broadcastCinematic({ action: "prompt_resolved", prompt: snap, outcome });
      if (accepted) cbs?.onPass?.();
      else cbs?.onFail?.();
      return;
    }

    if (!activePrompt.players.some((pl) => pl.userId === userId)) return;
    if (Object.hasOwn(activePrompt.decisions, userId)) return;

    activePrompt.decisions[userId] = Boolean(accepted);

    if (activePrompt.mode === "majority_vote") {
      const allVoted = activePrompt.players.every((pl) => Object.hasOwn(activePrompt.decisions, pl.userId));
      if (!allVoted) {
        renderPromptUI();
        broadcastCinematic({ action: "prompt_state", prompt: activePrompt });
        return;
      }

      let yesCount = 0;
      let noCount = 0;
      activePrompt.players.forEach((pl) => {
        if (activePrompt.decisions[pl.userId] === true) yesCount++;
        else noCount++;
      });

      if (yesCount === noCount) {
        const roomRef = ctxState()?.activeRoom || window.DGA_Loader?.getCurrentRoom?.();
        const hostSeat = getHumanSeats().find((s) => s.is_host || (roomRef?.host_user_id && s.user_id === roomRef.host_user_id)) || getHumanSeats()[0];
        if (hostSeat?.user_id) {
          activePrompt.tieBreaker = true;
          renderPromptUI();
          broadcastCinematic({ action: "prompt_state", prompt: activePrompt });
          return;
        }
      }

      const passed = yesCount > noCount;
      const snap = structuredClone(activePrompt);
      const cbs = pendingCallbacks.get(promptId);
      pendingCallbacks.delete(promptId);
      const outcome = passed ? "passed" : "failed";
      finalizePromptOnClient(snap, outcome);
      broadcastCinematic({ action: "prompt_resolved", prompt: snap, outcome });
      if (passed) cbs?.onPass?.();
      else cbs?.onFail?.();
      return;
    }

    if (!accepted) {
      const snap = structuredClone(activePrompt);
      const cbs = pendingCallbacks.get(promptId);
      pendingCallbacks.delete(promptId);
      finalizePromptOnClient(snap, "failed");
      broadcastCinematic({ action: "prompt_resolved", prompt: snap, outcome: "failed" });
      cbs?.onFail?.();
      return;
    }

    const allAgreed = activePrompt.players.every((pl) => activePrompt.decisions[pl.userId] === true);
    if (allAgreed) {
      const snap = structuredClone(activePrompt);
      const cbs = pendingCallbacks.get(promptId);
      pendingCallbacks.delete(promptId);
      finalizePromptOnClient(snap, "passed");
      broadcastCinematic({ action: "prompt_resolved", prompt: snap, outcome: "passed" });
      cbs?.onPass?.();
      return;
    }

    renderPromptUI();
    broadcastCinematic({ action: "prompt_state", prompt: activePrompt });
  }
  //=========This code for "Authority vote evaluation with majority_vote and host tie-breaker"=========

  function submitPromptResponse(promptId, accepted) {
    const myUserId = window.DGA_Supabase?.getCurrentProfile?.()?.id;
    if (!myUserId || !activePrompt || activePrompt.id !== promptId) return;

    if (stateApi()?.isAuthority?.()) {
      applyResponseOnAuthority(promptId, myUserId, accepted);
    } else {
      activePrompt.decisions[myUserId] = Boolean(accepted);
      renderPromptUI();
      broadcastCinematic({
        action: "prompt_response",
        promptId,
        userId: myUserId,
        accepted: Boolean(accepted)
      });
    }
  }

  function receiveCinematicEvent(payload) {
    const room = ctxState()?.activeRoom || window.DGA_Loader?.getCurrentRoom?.();
    if (!payload || !payload.isLogicRuntimeCinematic || !room || payload.roomId !== room.room_id) return false;

    if (payload.action === "prompt_response" && stateApi()?.isAuthority?.()) {
      applyResponseOnAuthority(payload.promptId, payload.userId, payload.accepted);
      return true;
    }

    if (payload.action === "prompt_state" && !stateApi()?.isAuthority?.()) {
      activePrompt = payload.prompt;
      renderPromptUI();
      return true;
    }

    if (payload.action === "prompt_resolved" && !stateApi()?.isAuthority?.()) {
      if (payload.prompt) finalizePromptOnClient(payload.prompt, payload.outcome);
      return true;
    }

    if (payload.action === "banner" && !stateApi()?.isAuthority?.()) {
      showCinematicBanner(payload.config, true);
      return true;
    }

    //=========This code for "Receive broadcast customizable stage_message events"=========
    if (payload.action === "stage_message" && !stateApi()?.isAuthority?.()) {
      showStageMessage(payload.config, true);
      return true;
    }
    //=========This code for "Receive broadcast customizable stage_message events"=========

    //=========This code for "Receive Seat-Targeted Choice Prompt & Response Events"=========
    if (payload.action === "choice_prompt") {
      const mySeat = getMySeat();
      if (mySeat && Number(mySeat.seat_index) === Number(payload.targetSeat)) {
        openChoiceModal({
          ...(payload.options || {}),
          onSelect: (chosen) => {
            broadcastCinematic({
              action: "choice_response",
              choiceRequestId: payload.choiceRequestId,
              seatIndex: mySeat.seat_index,
              chosen
            });
          }
        });
      }
      return true;
    }

    if (payload.action === "choice_response" && stateApi()?.isAuthority?.()) {
      const entry = pendingChoiceCallbacks.get(payload.choiceRequestId);
      if (entry && (entry.targetSeat == null || Number(entry.targetSeat) === Number(payload.seatIndex))) {
        pendingChoiceCallbacks.delete(payload.choiceRequestId);
        entry.onSelect?.(payload.chosen);
      }
      return true;
    }
    //=========This code for "Receive Seat-Targeted Choice Prompt & Response Events"=========

    return true;
  }

  //=========This code for "Game-Agnostic Cinematic Choice Modal"=========
  function openChoiceModal(options = {}) {
    const stage = document.getElementById("dga_table_stage_wrapper");
    if (!stage) return;

    document.getElementById("dga_cinematic_choice_modal")?.remove();

    const modal = document.createElement("div");
    modal.id = "dga_cinematic_choice_modal";
    modal.style.cssText = "position:absolute;inset:0;z-index:9700;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;padding:16px;";

    const card = document.createElement("div");
    card.className = "dga_cinematic_prompt_card dga_theme_yellow";
    card.style.cssText = "max-width:460px;width:100%;pointer-events:auto;";

    const titleEl = document.createElement("div");
    titleEl.className = "dga_cinematic_prompt_text";
    titleEl.textContent = localize(options, "title", "Choose");
    card.appendChild(titleEl);

    const subText = localize(options, "subtitle", "");
    if (subText) {
      const subEl = document.createElement("div");
      subEl.style.cssText = "text-align:center;font-size:12px;color:#cbd5e1;margin-top:4px;";
      subEl.textContent = subText;
      card.appendChild(subEl);
    }

    const grid = document.createElement("div");
    grid.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:12px;";
    const choices = Array.isArray(options.choices) ? options.choices : [];
    choices.forEach((choice) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dga_btn dga_btn_secondary";
      btn.style.cssText = "display:inline-flex;align-items:center;gap:6px;padding:8px 12px;font-weight:700;";
      if (choice.color) {
        btn.style.borderColor = choice.color;
        const swatch = document.createElement("span");
        swatch.style.cssText = `width:12px;height:12px;border-radius:50%;background:${choice.color};border:1px solid rgba(255,255,255,0.45);display:inline-block;`;
        btn.appendChild(swatch);
      }
      const lbl = document.createElement("span");
      lbl.textContent = localize(choice, "label", choice.label || String(choice.clueValue ?? ""));
      btn.appendChild(lbl);
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        modal.remove();
        options.onSelect?.(choice);
      });
      grid.appendChild(btn);
    });
    card.appendChild(grid);

    const footer = document.createElement("div");
    footer.className = "dga_cinematic_prompt_actions";
    footer.style.marginTop = "14px";
    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "dga_cinematic_btn_decline";
    cancelBtn.textContent = getLang() === "ar" ? "إلغاء" : "Cancel";
    cancelBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      modal.remove();
    });
    footer.appendChild(cancelBtn);
    card.appendChild(footer);

    modal.addEventListener("pointerdown", (e) => {
      if (e.target === modal) modal.remove();
    });
    modal.appendChild(card);
    stage.appendChild(modal);
  }
  //=========This code for "Game-Agnostic Cinematic Choice Modal"=========

  //=========This code for "Host-Authoritative Seat-Targeted Choice Prompt"=========
  function startTargetedChoicePrompt(config, eventCtx, onSelectCallback) {
    if (!stateApi()?.isAuthority?.()) return false;
    const rawTarget = config?.targetSeat !== undefined && config?.targetSeat !== "" && config?.targetSeat !== null
      ? config.targetSeat
      : (eventCtx?.actorSeat ?? null);
    const targetSeat = rawTarget != null && rawTarget !== "" ? Number(rawTarget) : null;
    const room = ctxState()?.activeRoom || window.DGA_Loader?.getCurrentRoom?.();
    const seats = Array.isArray(room?.seats_config) ? room.seats_config : [];
    const seatObj = targetSeat != null ? seats.find((s) => Number(s.seat_index) === targetSeat) : null;
    const choices = Array.isArray(config?.choices)
      ? config.choices
      : (Array.isArray(config?.options) ? config.options : []);

    if (seatObj?.seat_type === "bot") {
      const chosen = config?.defaultChoice !== undefined ? config.defaultChoice : (choices[0] ?? null);
      if (typeof onSelectCallback === "function") onSelectCallback(chosen);
      return true;
    }

    const choiceRequestId = "choice_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
    pendingChoiceCallbacks.set(choiceRequestId, {
      targetSeat,
      onSelect: typeof onSelectCallback === "function" ? onSelectCallback : null
    });

    const modalOptions = {
      title_en: config?.title_en || "Choose",
      title_ar: config?.title_ar || config?.title_en || "اختر",
      subtitle_en: config?.subtitle_en || "",
      subtitle_ar: config?.subtitle_ar || config?.subtitle_en || "",
      choices
    };

    const mySeat = getMySeat();
    const isLocalTarget = targetSeat == null || Boolean(mySeat && Number(mySeat.seat_index) === targetSeat);
    if (isLocalTarget) {
      openChoiceModal({
        ...modalOptions,
        onSelect: (chosen) => {
          const entry = pendingChoiceCallbacks.get(choiceRequestId);
          pendingChoiceCallbacks.delete(choiceRequestId);
          entry?.onSelect?.(chosen);
        }
      });
    } else {
      broadcastCinematic({
        action: "choice_prompt",
        choiceRequestId,
        targetSeat,
        options: modalOptions
      });
    }
    return true;
  }
  //=========This code for "Host-Authoritative Seat-Targeted Choice Prompt"=========
  //=========This code for "Game-Agnostic Cinematic Choice Modal"=========

  //=========This code for "Customizable Audience-Targeted Stacked Stage Alerts & Messages"=========
  function isViewerInStageAudience(cfg) {
    const audience = cfg?.audience || "all";
    if (audience === "all") return true;
    const mySeatIdx = getMySeat()?.seat_index ?? stateApi()?.getMySeat?.()?.seat_index ?? null;
    const actorSeat = cfg?.actorSeat != null ? Number(cfg.actorSeat) : null;
    if (audience === "actor") {
      return mySeatIdx !== null && actorSeat !== null && Number(mySeatIdx) === actorSeat;
    }
    if (audience === "others") {
      return mySeatIdx === null || actorSeat === null || Number(mySeatIdx) !== actorSeat;
    }
    if (audience === "turn_seat") {
      const view = ctxState()?.clientView;
      const turnSeat = view?.vars?.turn_seat ?? view?.activeTurnSeat ?? null;
      return mySeatIdx !== null && turnSeat !== null && Number(mySeatIdx) === Number(turnSeat);
    }
    if (audience === "seats") {
      const rawList = Array.isArray(cfg.targetSeats)
        ? cfg.targetSeats
        : String(cfg.targetSeats || "").split(",").map((s) => s.trim()).filter(Boolean);
      const allowed = rawList.map((n) => Number(n)).filter((n) => Number.isFinite(n));
      return mySeatIdx !== null && allowed.includes(Number(mySeatIdx));
    }
    return true;
  }

  function getStageMessageStack(layer, position) {
    const pos = position || "top_center";
    let stack = layer.querySelector(`.dga_stage_msg_stack[data-pos="${pos}"]`);
    if (!stack) {
      stack = document.createElement("div");
      stack.className = "dga_stage_msg_stack";
      stack.dataset.pos = pos;
      const posCssMap = {
        top_center: "top:68px;left:50%;transform:translateX(-50%);align-items:center;",
        center: "top:50%;left:50%;transform:translate(-50%,-50%);align-items:center;",
        bottom_center: "bottom:88px;left:50%;transform:translateX(-50%);align-items:center;",
        top_left: "top:68px;left:18px;align-items:flex-start;",
        top_right: "top:68px;right:18px;align-items:flex-end;",
        bottom_left: "bottom:88px;left:18px;align-items:flex-start;",
        bottom_right: "bottom:88px;right:18px;align-items:flex-end;"
      };
      stack.style.cssText = `position:absolute;${posCssMap[pos] || posCssMap.top_center}display:flex;flex-direction:column;gap:8px;z-index:9650;pointer-events:none;max-width:min(92vw,560px);`;
      layer.appendChild(stack);
    }
    return stack;
  }

  function showStageMessage(config, remote = false) {
    if (!config) return;
    if (!remote && stateApi()?.isAuthority?.()) {
      broadcastCinematic({
        action: "stage_message",
        config: structuredClone(config)
      });
    }
    if (!isViewerInStageAudience(config)) return;

    const layer = ensureOverlayLayer();
    if (!layer) return;

    const rawText = localize(config, "text", config.text_en || "");
    const text = formatPlayerText(rawText, config.playerName || "", config.targetName || "", config.valueText ?? "");
    if (!text) return;

    const presetMap = {
      info: { bg: "rgba(15, 23, 42, 0.94)", border: "#38bdf8", color: "#f8fafc", icon: "ℹ️" },
      success: { bg: "rgba(6, 78, 59, 0.94)", border: "#10b981", color: "#ecfdf5", icon: "✅" },
      warning: { bg: "rgba(120, 53, 15, 0.94)", border: "#f59e0b", color: "#fef3c7", icon: "⚠️" },
      error: { bg: "rgba(127, 29, 29, 0.95)", border: "#ef4444", color: "#fef2f2", icon: "⛔" },
      epic: { bg: "rgba(49, 16, 66, 0.95)", border: "#c084fc", color: "#faf5ff", icon: "✨" }
    };
    const preset = presetMap[config.preset] || presetMap.info;
    const bg = config.bgColor || preset.bg;
    const border = config.borderColor || preset.border;
    const textColor = config.textColor || preset.color;
    const iconStr = config.icon !== undefined ? String(config.icon) : preset.icon;

    const sizeMap = {
      sm: "padding:7px 14px;font-size:12.5px;border-radius:10px;",
      md: "padding:11px 18px;font-size:14.5px;border-radius:12px;",
      lg: "padding:16px 26px;font-size:18px;border-radius:14px;"
    };
    const sizeCss = sizeMap[config.size] || sizeMap.md;

    const stack = getStageMessageStack(layer, config.position || "top_center");
    while (stack.children.length >= 4) {
      stack.firstElementChild?.remove();
    }

    const toast = document.createElement("div");
    toast.className = "dga_stage_msg_card";
    toast.style.cssText = `${sizeCss}background:${bg};border:2px solid ${border};color:${textColor};font-weight:700;box-shadow:0 10px 28px rgba(0,0,0,0.65);display:inline-flex;align-items:center;gap:10px;pointer-events:auto;backdrop-filter:blur(6px);`;

    if (iconStr) {
      const iconEl = document.createElement("span");
      iconEl.textContent = iconStr;
      toast.appendChild(iconEl);
    }

    const bodyEl = document.createElement("span");
    bodyEl.style.lineHeight = "1.4";
    bodyEl.textContent = text;
    toast.appendChild(bodyEl);

    const dismiss = () => {
      if (!toast.isConnected) return;
      toast.style.transition = "opacity 180ms ease, transform 180ms ease";
      toast.style.opacity = "0";
      toast.style.transform = "translateY(-6px)";
      later(() => toast.remove(), 190);
    };

    if (config.dismissible !== false) {
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.textContent = "✖";
      closeBtn.style.cssText = `background:transparent;border:none;color:${textColor};opacity:0.75;cursor:pointer;font-size:12px;padding:0 2px;margin-inline-start:4px;`;
      closeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        dismiss();
      });
      toast.appendChild(closeBtn);
    }

    stack.appendChild(toast);

    const anim = config.animation || "fade";
    if (typeof toast.animate === "function") {
      if (anim === "shake") {
        toast.animate([
          { transform: "translateX(0)" },
          { transform: "translateX(-8px)" },
          { transform: "translateX(8px)" },
          { transform: "translateX(-5px)" },
          { transform: "translateX(5px)" },
          { transform: "translateX(0)" }
        ], { duration: 360, easing: "ease-out" });
      } else if (anim === "pulse") {
        toast.animate([
          { transform: "scale(0.92)", opacity: 0 },
          { transform: "scale(1.04)", opacity: 1 },
          { transform: "scale(1)", opacity: 1 }
        ], { duration: 320, easing: "ease-out" });
      } else if (anim === "swoosh") {
        toast.animate([
          { transform: "translateY(-16px) scale(0.96)", opacity: 0 },
          { transform: "translateY(0) scale(1)", opacity: 1 }
        ], { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
      } else {
        toast.animate([
          { opacity: 0 },
          { opacity: 1 }
        ], { duration: 200, easing: "ease-out" });
      }
    }

    const duration = config.durationMs !== undefined ? Number(config.durationMs) : 3500;
    if (duration > 0) {
      later(dismiss, duration);
    }
  }
  //=========This code for "Customizable Audience-Targeted Stacked Stage Alerts & Messages"=========

  function clearCinematics() {
    clearTimers();
    activePrompt = null;
    pendingCallbacks.clear();
    //=========This code for "Clear Pending Choice Callbacks on Cinematics Reset"=========
    pendingChoiceCallbacks.clear();
    //=========This code for "Clear Pending Choice Callbacks on Cinematics Reset"=========
    document.getElementById("dga_cinematic_overlay_layer")?.remove();
    //=========This code for "Remove choice modal on clearCinematics"=========
    document.getElementById("dga_cinematic_choice_modal")?.remove();
    //=========This code for "Remove choice modal on clearCinematics"=========
    document.querySelectorAll(".dga_cinematic_shatter_stage").forEach((n) => n.remove());
  }

  return {
    startInteractivePrompt,
    showCinematicBanner,
    showStageMessage,
    openChoiceModal,
    //=========This code for "Export startTargetedChoicePrompt"=========
    startTargetedChoicePrompt,
    //=========This code for "Export startTargetedChoicePrompt"=========
    receiveCinematicEvent,
    clearCinematics,
    hasActivePrompt: () => Boolean(activePrompt)
  };
})();
