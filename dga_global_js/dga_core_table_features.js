// Shared tabletop effects and room-scoped voting.
window.DGA_TableFeatures = (function () {
  const cheers = {
    //=========This code for "Icon Only Tabletop Cheers"=========
    thumbs_up: { emoji: "👍", en: "👍 Well Played!", ar: "👍 لعب رائع!" },
    applause: { emoji: "👏", en: "👏 Brilliant!", ar: "👏 ممتاز!" },
    celebrate: { emoji: "🎉", en: "🎉 Victory!", ar: "🎉 انتصار!" },
    good_luck: { emoji: "🍀", en: "🍀 Good Luck!", ar: "🍀 حظًا موفقًا!" },
    fire: { emoji: "🔥", en: "🔥 On Fire!", ar: "🔥 أداء رائع!" },
    shock: { emoji: "😱", en: "😱 Oh No!", ar: "😱 يا إلهي!" },
    thinking: { emoji: "🤔", en: "🤔 Thinking…", ar: "🤔 أفكر…" },
    laugh: { emoji: "😂", en: "😂 Hilarious!", ar: "😂 مضحك جداً!" },
    heart: { emoji: "❤️", en: "❤️ Love It!", ar: "❤️ رائع!" },
    skull: { emoji: "💀", en: "💀 Ouch!", ar: "💀 يا للخسارة!" }
  };
  const cooldown = 2500;
  const voteDuration = 30000;
  const timers = new Set();
  const effects = new Set();
  const lastSocial = new Map();
  const pendingVotes = new Map();
  const rollQueue = [];
  let bound = false;
  let silenced = false;
  let audio;
  let gesture;
  let suppressClick;
  let banner;
  let activeSeat;
  let roll;
  let rollTimer;
  let vote;
  let voteTimer;
  let voteCountdownInterval;
  let submittedVote;
  let cheerCooldownTimer;

  const byId = (id) => document.getElementById("dga_" + id);
  const room = () => window.DGA_Loader?.getCurrentRoom();
  const profile = () => window.DGA_Supabase?.getCurrentProfile();
  const arabic = () => window.DGA_I18n?.getLanguage() === "ar";
  const localize = (item) => (arabic() ? item?.ar || item?.en : item?.en || item?.ar) || "";
  const seats = () => room()?.seats_config || [];
  const humanSeats = () => seats().filter((seat) => seat.seat_type === "human" && seat.user_id);
  const localSeat = () => humanSeats().find((seat) => seat.user_id === profile()?.id);
  const isHost = () => Boolean(room()?.host_user_id && room().host_user_id === profile()?.id);
  const log = (en, ar) => window.DGA_Utilities?.pushActionLog({ en, ar });

  function later(callback, delay) {
    const timer = setTimeout(() => {
      timers.delete(timer);
      callback();
    }, delay);
    timers.add(timer);
    return timer;
  }

  function cancel(timer) {
    clearTimeout(timer);
    timers.delete(timer);
  }

  function send(event, payload) {
    return window.DGA_Supabase?.broadcastRoomEvent(event, { ...payload, roomId: room()?.room_id });
  }

  function playChime(notes) {
    if (!audio || audio.state !== "running") return;
    notes.forEach((frequency, index) => {
      const start = audio.currentTime + index * .075;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.045, start);
      gain.gain.exponentialRampToValueAtTime(.001, start + .17);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + .18);
    });
  }

  function unlockAudio() {
    if (silenced) return;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    try {
      audio ||= new Context();
      if (audio.state === "suspended") audio.resume().catch(() => {});
    } catch (_) { /* Audio is optional. */ }
  }

  function showTray(open) {
    byId("cheer_quick_tray").classList.toggle("dga_hidden", !open);
    byId("btn_toggle_cheer_tray").setAttribute("aria-expanded", String(open));
  }

  function setSilenceMode(value) {
    silenced = Boolean(value);
    byId("btn_toggle_cheer_tray").disabled = silenced;
    if (silenced) {
      showTray(false);
      cancelGesture();
      for (const effect of effects) effect.remove();
      effects.clear();
      byId("spectator_cheer_anchor").classList.add("dga_hidden");
      if (audio?.state === "running") audio.suspend().catch(() => {});
    }
  }

  function acceptSocial(kind, senderId) {
    if (silenced || typeof senderId !== "string" || !senderId || senderId.length > 80) return false;
    const key = kind + ":" + senderId;
    const now = performance.now();
    if (now - (lastSocial.get(key) ?? -Infinity) < cooldown) return false;
    if (lastSocial.size >= 128) lastSocial.delete(lastSocial.keys().next().value);
    lastSocial.set(key, now);
    return true;
  }

  function placeEffect(node, parent, duration, onRemove) {
    effects.add(node);
    parent.appendChild(node);
    later(() => {
      node.remove();
      effects.delete(node);
      onRemove?.();
    }, duration);
  }

  function showCheer(payload) {
    const reaction = Object.hasOwn(cheers, payload.code) && cheers[payload.code];
    if (!reaction || !acceptSocial("cheer", payload.senderId)) return false;
    const seat = humanSeats().find((item) => item.user_id === payload.senderId);
    const viewport = byId("table_viewport");
    if (!viewport) return false;
    const name = String(seat?.display_name || payload.name || "Guest").slice(0, 80);
    //=========This code for "Center Stage Cheer Announcement"=========
    const bubble = document.createElement("div");
    bubble.className = "dga_center_cheer_toast";
    bubble.setAttribute("role", "status");
    const sender = document.createElement("span");
    sender.className = "dga_center_cheer_sender";
    sender.textContent = name + ":";
    const icon = document.createElement("span");
    icon.className = "dga_center_cheer_icon";
    icon.textContent = reaction.emoji;
    icon.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.textContent = localize(reaction).slice(reaction.emoji.length).trim();
    bubble.append(sender, icon, label);
    placeEffect(bubble, viewport, 2800);
    playChime(["thinking", "shock"].includes(payload.code) ? [330, 262] : [523, 659, 784]);
    log(name + ": " + reaction.en, name + ": " + reaction.ar);
    return true;
  }

  function sendCheer(code) {
    if (!room()) return;
    const sender = profile();
    const payload = { code, senderId: sender?.id, name: sender?.dga_username };
    if (showCheer(payload)) {
      send("dga_table_cheer", payload);
      const buttons = byId("cheer_quick_tray").querySelectorAll(".dga_cheer_option_btn");
      buttons.forEach((button) => button.classList.add("dga_on_cooldown"));
      if (cheerCooldownTimer) cancel(cheerCooldownTimer);
      cheerCooldownTimer = later(() => {
        buttons.forEach((button) => button.classList.remove("dga_on_cooldown"));
        cheerCooldownTimer = null;
      }, cooldown);
      showTray(false);
    }
  }

  function showPing(payload) {
    const world = byId("table_canvas_world");
    const seat = humanSeats().find((item) => item.user_id === payload.senderId);
    if (!world || !seat || !Number.isFinite(payload.x) || !Number.isFinite(payload.y) ||
        payload.x < 0 || payload.y < 0 || payload.x > world.offsetWidth || payload.y > world.offsetHeight ||
        !acceptSocial("ping", payload.senderId)) return false;
    const beacon = document.createElement("div");
    beacon.className = "dga_table_ping_beacon";
    beacon.style.left = payload.x + "px";
    beacon.style.top = payload.y + "px";
    const label = document.createElement("span");
    label.textContent = seat.display_name || "Player";
    beacon.appendChild(label);
    placeEffect(beacon, world, 2200);
    playChime([740, 493]);
    return true;
  }

  function canPing() {
    return Boolean(room() && localSeat() && !silenced && !window.DGA_LayoutCAD?.isCADActive());
  }

  function sendPing(clientX, clientY) {
    if (!canPing()) return false;
    const world = byId("table_canvas_world");
    const rect = world.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    const payload = {
      senderId: profile().id,
      x: (clientX - rect.left) * world.offsetWidth / rect.width,
      y: (clientY - rect.top) * world.offsetHeight / rect.height
    };
    if (!showPing(payload)) return false;
    send("dga_table_ping", payload);
    return true;
  }

  function cancelGesture() {
    if (gesture) cancel(gesture.timer);
    gesture = null;
  }

  function bindPing(viewport) {
    viewport.addEventListener("pointerdown", (event) => {
      suppressClick = null;
      if (gesture) {
        cancelGesture();
        return;
      }
      if (!canPing() || event.button !== 0 || event.target.closest("button, input, select")) return;
      const { clientX: x, clientY: y, pointerId: id } = event;
      if (event.altKey && event.pointerType !== "touch") {
        sendPing(x, y);
        suppressClick = id;
        event.preventDefault();
        event.stopPropagation();
      } else if (event.pointerType === "touch" && event.isPrimary) {
        gesture = { x, y, id, timer: later(() => {
          if (sendPing(x, y)) suppressClick = id;
        }, 520) };
      }
    }, true);
    viewport.addEventListener("pointermove", (event) => {
      if (gesture && Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 9) cancelGesture();
    }, true);
    window.addEventListener("pointerup", cancelGesture);
    window.addEventListener("pointercancel", cancelGesture);
    viewport.addEventListener("contextmenu", (event) => {
      if (gesture || suppressClick !== null && suppressClick !== undefined) event.preventDefault();
    });
    viewport.addEventListener("click", (event) => {
      if (suppressClick === null || suppressClick === undefined || event.detail === 0) return;
      suppressClick = null;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
  }

  function revealRng(payload) {
    if (!room() || !["number", "string"].includes(typeof payload.result) ||
        typeof payload.result === "number" && !Number.isFinite(payload.result)) return;
    if (roll) {
      if (rollQueue.length < 10) rollQueue.push(payload);
      return;
    }
    const overlay = byId("rng_reveal_overlay");
    const die = byId("rng_die_box");
    cancel(rollTimer);
    roll = { ...payload, result: String(payload.result).slice(0, 80) };
    const currentRoll = roll;
    overlay.classList.remove("dga_hidden");
    die.classList.remove("dga_rng_tumbling", "dga_rng_landed_glow");
    void die.offsetWidth;
    die.classList.add("dga_rng_tumbling");
    byId("rng_die_value").textContent = "…";
    renderRollLabel();
    rollTimer = later(() => {
      byId("rng_die_value").textContent = currentRoll.result;
      die.classList.replace("dga_rng_tumbling", "dga_rng_landed_glow");
      const name = String(currentRoll.rollerName || "Player").slice(0, 80);
      log(name + " rolled: " + currentRoll.result + (currentRoll.demo ? " (local demo)" : ""),
        name + " — نتيجة الرمية: " + currentRoll.result + (currentRoll.demo ? " (تجربة محلية)" : ""));
      rollTimer = later(() => {
        roll = null;
        overlay.classList.add("dga_hidden");
        if (rollQueue.length) revealRng(rollQueue.shift());
      }, rollQueue.length ? 600 : 2200);
    }, 900);
  }

  function renderRollLabel() {
    if (!roll) return;
    const name = String(roll.rollerName || "Player").slice(0, 80);
    const type = roll.rngType === "dice" ? "D" + roll.sides : (arabic() ? "رمز" : "Token");
    byId("rng_roller_label").textContent = name + " · " + type +
      (roll.demo ? (arabic() ? " · تجربة محلية" : " · Local demo") : "");
  }

  function setStageStatusBanner(value) {
    banner = value;
    const node = byId("stage_status_hud");
    const text = localize(value);
    node.replaceChildren();
    text.split("|").forEach((part, index) => {
      if (index) {
        const divider = document.createElement("bdi");
        divider.className = "dga_status_divider";
        divider.textContent = "|";
        node.appendChild(divider);
      }
      const segment = document.createElement("span");
      segment.className = "dga_status_segment";
      segment.dir = "auto";
      part.trim().split(/([0-9\u0660-\u0669\u06f0-\u06f9]+|\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/u).forEach((piece) => {
        if (!piece) return;
        if (/^[0-9\u0660-\u0669\u06f0-\u06f9]|^\p{Extended_Pictographic}/u.test(piece)) {
          const isolated = document.createElement("bdi");
          isolated.textContent = piece;
          segment.appendChild(isolated);
        } else segment.appendChild(document.createTextNode(piece));
      });
      node.appendChild(segment);
    });
    node.classList.toggle("dga_hidden", !text);
  }

  function refreshTurn() {
    if (activeSeat === undefined) return;
    //=========This code for "Show the active turn on spatial seats"=========
    document.querySelectorAll(".dga_table_seat_anchor").forEach((badge) => {
      badge.classList.toggle("dga_seat_active_turn", Number(badge.dataset.seatIndex) === activeSeat);
    });
    //=========This code for "Show the active turn on spatial seats"=========
    document.querySelectorAll(".dga_seat_badge").forEach((badge) => {
      badge.classList.toggle("dga_seat_active_turn", badge.id === "dga_seat_badge_" + activeSeat);
    });
  }

  function notifyPlayerTurn(seatIndex, remote = false) {
    seatIndex = Number(seatIndex);
    if (!room() || !seats().some((seat) => seat.seat_index === seatIndex)) return;
    if (activeSeat !== seatIndex && localSeat()?.seat_index === seatIndex) playChime([523, 784]);
    activeSeat = seatIndex;
    refreshTurn();
    if (!remote) send("dga_player_turn", { seatIndex, senderId: profile()?.id });
  }

  function voteSeatsMatch(state) {
    const players = humanSeats();
    const ids = new Set();
    return state.players.length > 0 && state.players.every((item) => {
      if (ids.has(item.id)) return false;
      ids.add(item.id);
      return players.some((seat) => seat.user_id === item.id && seat.seat_index === item.seat);
    });
  }

  function renderVote() {
    byId("table_vote_bar").classList.toggle("dga_hidden", !vote);
    if (!vote) return;
    byId("table_vote_title").textContent = localize(vote.title);
    const tally = byId("table_vote_tallies");
    const chips = vote.players.map(({ id, seat }) => {
      const chip = document.createElement("span");
      chip.className = "dga_vote_chip";
      chip.textContent = (seats().find((item) => item.seat_index === seat)?.display_name || seat) +
        " " + (vote.decisions[id] === true ? "✅" : vote.decisions[id] === false ? "❌" : "…");
      return chip;
    });
    for (const bot of seats().filter((seat) => seat.seat_type === "bot")) {
      const chip = document.createElement("span");
      chip.className = "dga_vote_chip";
      chip.textContent = (bot.display_name || (arabic() ? "آلي" : "Bot")) + " ✅";
      chips.push(chip);
    }
    tally.replaceChildren(...chips);
    const eligible = Boolean(localSeat() && vote.players.some((item) => item.id === profile()?.id));
    const spectator = byId("table_vote_spectator");
    spectator.textContent = arabic() ? "مشاهدة — التصويت جارٍ" : "Spectating — Table Vote in Progress";
    spectator.classList.toggle("dga_hidden", eligible);
    byId("btn_vote_yes").classList.toggle("dga_hidden", !eligible);
    byId("btn_vote_no").classList.toggle("dga_hidden", !eligible);
    const seconds = Math.max(0, Math.ceil(((vote.expiresAt || Date.now()) - Date.now()) / 1000));
    byId("table_vote_countdown").textContent = arabic() ? "تنتهي المهلة خلال " + seconds + " ث" : "Expires in " + seconds + "s";
    const canVote = localSeat() && vote.players.some((item) => item.id === profile()?.id) &&
      !Object.hasOwn(vote.decisions, profile().id) && submittedVote !== vote.id;
    byId("btn_vote_yes").disabled = !canVote;
    byId("btn_vote_no").disabled = !canVote;
  }

  function closeVote(id, outcome) {
    const previous = vote;
    const pending = pendingVotes.get(id);
    pendingVotes.delete(id);
    if (vote?.id !== id) return;
    vote = null;
    submittedVote = null;
    cancel(voteTimer);
    clearInterval(voteCountdownInterval);
    voteCountdownInterval = null;
    byId("table_vote_tallies").replaceChildren();
    byId("table_vote_title").textContent = "";
    renderVote();
    const message = {
      passed: ["Unanimously approved: ", "موافقة بالإجماع: "],
      declined: ["Vote declined: ", "تم رفض التصويت: "],
      cancelled: ["Vote cancelled: ", "أُلغي التصويت: "],
      timeout: ["Vote expired: ", "انتهت مهلة التصويت: "]
    }[outcome];
    if (message) log(message[0] + previous.title.en, message[1] + (previous.title.ar || previous.title.en));
    if (outcome === "passed" && pending) {
      try {
        Promise.resolve(pending()).catch((error) => console.error("[DGA] Vote action failed:", error));
      } catch (error) {
        console.error("[DGA] Vote action failed:", error);
      }
    }
  }

  function publishVote(outcome) {
    const payload = { action: "state", hostId: profile().id, state: vote, outcome };
    send("dga_table_vote", payload);
    if (outcome) closeVote(vote.id, outcome);
    else renderVote();
  }

  function startVote(request) {
    const eligible = humanSeats().filter((seat) => !window.DGA_Rooms?.isSeatDisconnected?.(seat.seat_index));
    if (!isHost() || vote || !eligible.some((seat) => seat.user_id === request.proposer) ||
        typeof request.id !== "string" || request.id.length > 80 ||
        typeof request.title?.en !== "string" || !request.title.en.trim()) return;
    vote = {
      id: request.id,
      title: { en: request.title.en.slice(0, 180), ar: String(request.title.ar || "").slice(0, 180) },
      hostId: profile().id,
      expiresAt: Date.now() + voteDuration,
      players: eligible.map((seat) => ({ id: seat.user_id, seat: seat.seat_index })),
      decisions: { [request.proposer]: true }
    };
    // Publish the opening before its result, including one-human tables.
    publishVote();
    voteCountdownInterval = setInterval(renderVote, 1000);
    if (vote.players.length === 1) publishVote("passed");
    else voteTimer = later(() => publishVote("timeout"), voteDuration);
  }

  function applyBallot(payload) {
    if (!isHost() || !vote || vote.id !== payload.id || typeof payload.decision !== "boolean" ||
        !vote.players.some((item) => item.id === payload.voter) || Object.hasOwn(vote.decisions, payload.voter)) return;
    if (!voteSeatsMatch(vote)) return publishVote("cancelled");
    vote = { ...vote, decisions: { ...vote.decisions, [payload.voter]: payload.decision } };
    publishVote(!payload.decision ? "declined" : vote.players.every((item) => vote.decisions[item.id]) ? "passed" : null);
  }

  function receiveVote(payload) {
    if (payload.action === "propose") return startVote(payload);
    if (payload.action === "ballot") return applyBallot(payload);
    if (payload.action !== "state" || payload.hostId !== room()?.host_user_id || !payload.state) return;
    const state = payload.state;
    if (typeof state.id !== "string" || typeof state.title?.en !== "string" ||
        !Array.isArray(state.players) || !state.decisions || state.hostId !== payload.hostId) return;
    if (payload.outcome) return closeVote(state.id, payload.outcome);
    if (!voteSeatsMatch(state) || vote && vote.id !== state.id) return;
    if (!vote) {
      voteTimer = later(() => closeVote(state.id, "timeout"), voteDuration + 1500);
      voteCountdownInterval = setInterval(renderVote, 1000);
    }
    vote = state;
    renderVote();
  }

  function proposeTableVote(config) {
    if (!room() || !localSeat() || vote || pendingVotes.size || !config?.title_en?.trim()) return false;
    const id = crypto.randomUUID();
    const payload = {
      action: "propose", id, proposer: profile().id,
      title: { en: config.title_en, ar: config.title_ar }
    };
    pendingVotes.set(id, typeof config.onPass === "function" ? config.onPass : null);
    later(() => pendingVotes.delete(id), voteDuration + 2500);
    if (isHost()) startVote(payload);
    else send("dga_table_vote", payload);
    return true;
  }

  function castTableVote(decision) {
    const voter = localSeat()?.user_id;
    if (!vote || !voter || typeof decision !== "boolean" || submittedVote === vote.id ||
        !vote.players.some((item) => item.id === voter) || Object.hasOwn(vote.decisions, voter)) return false;
    const payload = { action: "ballot", id: vote.id, voter, decision };
    submittedVote = vote.id;
    renderVote();
    if (isHost()) applyBallot(payload);
    else send("dga_table_vote", payload);
    return true;
  }

  function seatsChanged() {
    refreshTurn();
    if (!vote || vote.hostId === room()?.host_user_id && voteSeatsMatch(vote)) return;
    if (isHost() && vote.hostId === profile().id) publishVote("cancelled");
    else closeVote(vote.id, "cancelled");
  }

  function refreshLanguage() {
    setStageStatusBanner(banner);
    renderRollLabel();
    renderVote();
    byId("cheer_quick_tray").querySelectorAll("button").forEach((button) => {
      const reaction = cheers[button.dataset.cheerCode];
      if (!reaction) return;
      button.textContent = reaction.emoji;
      button.title = localize(reaction);
      button.setAttribute("aria-label", localize(reaction));
    });
  }

  function init() {
    if (bound) return;
    bound = true;
    const tray = byId("cheer_quick_tray");
    for (const code of Object.keys(cheers)) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "dga_btn dga_btn_secondary dga_cheer_option_btn";
      button.dataset.cheerCode = code;
      button.addEventListener("click", () => sendCheer(code));
      tray.appendChild(button);
    }
    byId("btn_toggle_cheer_tray").addEventListener("click", () => showTray(tray.classList.contains("dga_hidden")));
    byId("btn_vote_yes").addEventListener("click", () => castTableVote(true));
    byId("btn_vote_no").addEventListener("click", () => castTableVote(false));
    document.addEventListener("pointerdown", (event) => {
      if (!event.target.closest("#dga_cheer_quick_tray, #dga_btn_toggle_cheer_tray")) showTray(false);
      if (room()) unlockAudio();
    }, true);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") showTray(false);
      if (room()) unlockAudio();
    }, true);
    bindPing(byId("table_viewport"));
    if (window.ResizeObserver) {
      const perimeter = byId("seats_perimeter");
      new ResizeObserver(() => {
        byId("table_stage_wrapper").style.setProperty("--dga_table_header_bottom", (perimeter.offsetHeight + 18) + "px");
      }).observe(perimeter);
    }
    refreshLanguage();
  }

  function reset(preserveAudio = false) {
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    clearInterval(voteCountdownInterval);
    voteCountdownInterval = null;
    cheerCooldownTimer = null;
    byId("cheer_quick_tray").querySelectorAll(".dga_cheer_option_btn")
      .forEach((button) => button.classList.remove("dga_on_cooldown"));
    for (const effect of effects) effect.remove();
    effects.clear();
    lastSocial.clear();
    pendingVotes.clear();
    rollQueue.length = 0;
    activeSeat = undefined;
    vote = roll = gesture = suppressClick = submittedVote = null;
    if (audio && !preserveAudio) { audio.close().catch(() => {}); audio = null; }
    byId("spectator_cheer_anchor").classList.add("dga_hidden");
    byId("rng_reveal_overlay").classList.add("dga_hidden");
    byId("rng_die_value").textContent = "";
    byId("rng_roller_label").textContent = "";
    byId("table_vote_title").textContent = "";
    byId("table_vote_tallies").replaceChildren();
    setSilenceMode(false);
    setStageStatusBanner(null);
    renderVote();
  }

  function receive(event, payload) {
    if (!payload || !room() || payload.roomId !== room().room_id) return;
    if (event === "dga_table_cheer") showCheer(payload);
    if (event === "dga_table_ping") showPing(payload);
    if (event === "dga_rng_roll" && !payload.demo) {
      window.DGA_TableViewport?.markIrreversibleCheckpoint("Server RNG");
      revealRng(payload);
    }
    if (event === "dga_table_vote") receiveVote(payload);
    if (event === "dga_player_turn") notifyPlayerTurn(payload.seatIndex, true);
  }

  return { init, reset, receive, unlockAudio, setSilenceMode, refreshLanguage, seatsChanged, revealRng,
    setStageStatusBanner, notifyPlayerTurn, proposeTableVote, castTableVote };
})();
