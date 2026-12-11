//=========This code for "Global Text Chat, Whispers, PTT Walkie-Talkie and Silence Lock"=========
window.DGA_Comms = (function () {
  let dgaSilenceModeLocked = false;
  let dgaMediaRecorder = null;
  let dgaPttPress = 0;
  let dgaPttSession = 0;
  const dgaPlayingBursts = new Set();
  let dgaIsRecordingPtt = false;
  let dgaActiveFilter = "all";

  //=========This code for "Comms Initialization, Standalone Floating Button Controller, and In-Drawer Voice"=========
  function initComms() {
    const floatingBtn = document.getElementById("dga_floating_comms_btn");
    const closeDrawerBtn = document.getElementById("dga_btn_toggle_chat_drawer");
    const sendChatBtn = document.getElementById("dga_btn_send_chat");
    const chatInput = document.getElementById("dga_chat_input");
    const drawerMic = document.getElementById("dga_chat_header_mic");
    const filterTabs = document.getElementById("dga_chat_filter_tabs");
    const whisperSelectEl = document.getElementById("dga_chat_whisper_select");

    if (floatingBtn) {
      const drawer = document.getElementById("dga_chat_drawer");
      window.DGA_Utilities?.floatingHud.register("chat", { trigger: floatingBtn, mover: floatingBtn, panel: drawer,
        isOpen: () => Boolean(drawer && !drawer.classList.contains("dga_hidden")),
        isPinned: () => Boolean(document.getElementById("dga_chat_chk_pin")?.checked),
        close: () => toggleChatDrawer(false) });
      floatingBtn.addEventListener("click", () => toggleChatDrawer());
    }

    if (closeDrawerBtn) {
      closeDrawerBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        toggleChatDrawer(false);
      });
    }

    if (drawerMic) {
      drawerMic.addEventListener("pointerdown", function (e) {
        if (e.button !== undefined && e.button !== 0) return;
        try { drawerMic.setPointerCapture(e.pointerId); } catch (_) {}
        startPttRecording();
      });

      function endDrawerMic(e) {
        try {
          if (drawerMic.hasPointerCapture(e.pointerId)) {
            drawerMic.releasePointerCapture(e.pointerId);
          }
        } catch (_) {}
        stopPttRecording();
      }

      drawerMic.addEventListener("pointerup", endDrawerMic);
      drawerMic.addEventListener("pointercancel", endDrawerMic);
    }

    if (filterTabs) {
      filterTabs.querySelectorAll(".dga_chat_filter_btn").forEach(function (btn) {
        btn.addEventListener("click", function (e) {
          e.stopPropagation();
          filterTabs.querySelectorAll(".dga_chat_filter_btn").forEach((b) => b.classList.remove("dga_chat_filter_active"));
          btn.classList.add("dga_chat_filter_active");
          dgaActiveFilter = btn.getAttribute("data-filter") || "all";
          applyMessageFilters();
        });
      });
    }

    if (whisperSelectEl) {
      whisperSelectEl.addEventListener("focus", populateWhisperTargets);
      whisperSelectEl.addEventListener("pointerdown", populateWhisperTargets);
    }

    if (sendChatBtn) {
      sendChatBtn.addEventListener("click", sendLocalChatMessage);
    }

    if (chatInput) {
      chatInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter") sendLocalChatMessage();
      });
    }

    window.addEventListener("keydown", function (e) {
      if (e.target.matches("input, textarea, select") || e.repeat) return;
      if (e.code === "KeyT") {
        startPttRecording();
      }
    });

    window.addEventListener("keyup", function (e) {
      if (e.code === "KeyT") {
        stopPttRecording();
      }
    });

    document.addEventListener("pointerdown", function (e) {
      const drawer = document.getElementById("dga_chat_drawer");
      const floatingBtn = document.getElementById("dga_floating_comms_btn");
      if (!drawer || drawer.classList.contains("dga_hidden")) return;

      const pinChk = document.getElementById("dga_chat_chk_pin");
      if (pinChk && pinChk.checked) return;

      if (!drawer.contains(e.target) && (!floatingBtn || !floatingBtn.contains(e.target))) {
        toggleChatDrawer(false);
      }
    });
  }

  function getLocalPlayerSeatIndex() {
    const room = window.DGA_Rooms && window.DGA_Rooms.getCurrentActiveRoom();
    const profile = window.DGA_Supabase && window.DGA_Supabase.getCurrentProfile();
    const seat = room && profile && Array.isArray(room.seats_config)
      ? room.seats_config.find((item) => item.seat_type === "human" && item.user_id === profile.id)
      : null;
    return seat ? seat.seat_index : null;
  }

  function populateWhisperTargets() {
    const whisperSelect = document.getElementById("dga_chat_whisper_select");
    if (!whisperSelect) return;
    const previousTarget = whisperSelect.value;
    const room = window.DGA_Rooms?.getCurrentActiveRoom();
    const localSeat = getLocalPlayerSeatIndex();
    whisperSelect.innerHTML = '<option value="all" data-dga-i18n="chat_to_all"></option>';
    whisperSelect.firstElementChild.textContent = window.DGA_I18n?.translate("chat_to_all") || "To: All Players";
    if (Array.isArray(room?.seats_config)) {
      for (const seat of room.seats_config) {
        if (String(seat.seat_index) === String(localSeat)) continue;
        if (seat.seat_type !== "bot" && !(seat.seat_type === "human" && seat.user_id)) continue;
        const option = document.createElement("option");
        option.value = "seat_" + seat.seat_index;
        option.textContent = "To: Seat " + seat.seat_index + " (" + (seat.display_name || "Player") + ")";
        whisperSelect.appendChild(option);
      }
    }
    if (Array.from(whisperSelect.options).some((option) => option.value === previousTarget)) {
      whisperSelect.value = previousTarget;
    }
    whisperSelect.disabled = false;
    whisperSelect.title = "Whispers are filtered in chat and sent over the shared room channel.";
  }

//=========This code for "Chat and Referee Log Routing with Explicit Whisper Discrimination"=========
  function sendLocalChatMessage() {
    if (dgaSilenceModeLocked) return;
    const chatInput = document.getElementById("dga_chat_input");
    const whisperSelect = document.getElementById("dga_chat_whisper_select");
    if (!chatInput || !chatInput.value.trim()) return;

    const profile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : { dga_username: "Player" };
    const requestedTarget = whisperSelect?.value || "all";
    populateWhisperTargets();
    const target = whisperSelect?.value || "all";
    // Keep the draft when its recipient leaves the table.
    if (requestedTarget !== target) {
      alert("That seat is no longer available. Your draft is still in the message box.");
      return;
    }

    const msgPayload = {
      sender: profile.dga_username,
      sender_id: profile.id,
      sender_seat: getLocalPlayerSeatIndex(),
      target: target,
      text: chatInput.value.trim(),
      is_whisper: target !== "all",
      is_log: false,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    chatInput.value = "";
    appendChatMessageToUI(msgPayload);

    if (window.DGA_Supabase) {
      window.DGA_Supabase.broadcastRoomEvent("dga_chat_msg", msgPayload);
    }
  }

  function receiveRemoteChatMessage(msgPayload) {
    if (!msgPayload || dgaSilenceModeLocked && !msgPayload.is_log) return;
    if (isWhisperMessage(msgPayload)) {
      const profile = window.DGA_Supabase && window.DGA_Supabase.getCurrentProfile();
      const localSeat = getLocalPlayerSeatIndex();
      const isTarget = localSeat != null && msgPayload.target === "seat_" + localSeat;
      const isSender = Boolean(profile?.id && msgPayload.sender_id === profile.id);
      if (!isTarget && !isSender) return;
    }
    if (msgPayload.is_log) {
      appendLogMessageToUI(msgPayload.text || msgPayload.message_text || msgPayload);
      return;
    }
    appendChatMessageToUI(msgPayload);
  }

  function isWhisperMessage(payload) {
    return payload.is_whisper === true || Boolean(payload.target && payload.target !== "all");
  }

  function bindMessageCopy(line) {
    line.addEventListener("dblclick", async function () {
      if (!navigator.clipboard?.writeText) return;
      try {
        await navigator.clipboard.writeText(line.textContent.trim());
        line.classList.remove("dga_chat_msg_copied");
        // Restart the flash if this row is copied again immediately.
        void line.offsetWidth;
        line.classList.add("dga_chat_msg_copied");
      } catch (error) {
        console.warn("[DGA_Comms] Clipboard copy failed:", error);
      }
    });
  }

  //=========This code for "Chat and Referee Log Appending with Dynamic Category Filtering"=========
  function appendChatMessageToUI(msgPayload) {
    const listEl = document.getElementById("dga_chat_messages_list");
    if (!listEl) return;

    if (msgPayload.is_log) {
      appendLogMessageToUI(msgPayload.text || msgPayload.message_text || msgPayload);
      return;
    }

    const isWhisper = isWhisperMessage(msgPayload);

    const line = document.createElement("div");
    line.className = "dga_chat_msg_line" + (isWhisper ? " dga_chat_msg_whisper" : "");
    if (dgaActiveFilter === "logs") {
      line.style.display = "none";
    }

    const prefix = isWhisper ? "[Whisper] " : "";
    line.innerHTML =
      "<strong>" + prefix + escapeHtml(msgPayload.sender || "Player") + ":</strong> " +
      escapeHtml(msgPayload.text || msgPayload.message_text || "");

    bindMessageCopy(line);
    listEl.appendChild(line);
    listEl.scrollTop = listEl.scrollHeight;
  }

  function appendLogMessageToUI(bilingualObj) {
    const listEl = document.getElementById("dga_chat_messages_list");
    if (!listEl) return;

    const currentLang = (window.DGA_I18n && typeof window.DGA_I18n.getLanguage === "function")
      ? window.DGA_I18n.getLanguage()
      : "en";
    const text = (bilingualObj && bilingualObj[currentLang]) || (bilingualObj && bilingualObj.en) || String(bilingualObj || "");
    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

    const line = document.createElement("div");
    line.className = "dga_chat_msg_line dga_chat_msg_log";
    line.setAttribute("data-log-en", (bilingualObj && bilingualObj.en) || text);
    line.setAttribute("data-log-ar", (bilingualObj && bilingualObj.ar) || text);

    if (dgaActiveFilter === "chat") {
      line.style.display = "none";
    }

    line.innerHTML = '<span class="dga_log_time">[' + timeStr + ']</span> ' + escapeHtml(text);
    bindMessageCopy(line);
    listEl.appendChild(line);
    listEl.scrollTop = listEl.scrollHeight;
  }

  function applyMessageFilters() {
    const listEl = document.getElementById("dga_chat_messages_list");
    if (!listEl) return;
    const items = listEl.querySelectorAll(".dga_chat_msg_line");
    items.forEach(function (item) {
      const isLog = item.classList.contains("dga_chat_msg_log");
      if (dgaActiveFilter === "all") {
        item.style.display = "block";
      } else if (dgaActiveFilter === "chat") {
        item.style.display = isLog ? "none" : "block";
      } else if (dgaActiveFilter === "logs") {
        item.style.display = isLog ? "block" : "none";
      }
    });
  }

  function toggleChatDrawer(forceState) {
    const drawer = document.getElementById("dga_chat_drawer");
    const floatingBtn = document.getElementById("dga_floating_comms_btn");
    if (!drawer) return;

    const shouldOpen = (forceState !== undefined) ? forceState : drawer.classList.contains("dga_hidden");

    if (shouldOpen) {
      drawer.classList.remove("dga_hidden");
      drawer.classList.remove("dga_chat_collapsed");
      if (floatingBtn) floatingBtn.classList.add("dga_comms_btn_active");
      populateWhisperTargets();
      window.DGA_Utilities?.floatingHud.open("chat");
      const chatInput = document.getElementById("dga_chat_input");
      if (chatInput) setTimeout(() => chatInput.focus(), 60);
    } else {
      drawer.classList.add("dga_hidden");
      drawer.classList.add("dga_chat_collapsed");
      if (floatingBtn) floatingBtn.classList.remove("dga_comms_btn_active");
    }
  }

  function escapeHtml(raw) {
    return String(raw)
      .replace(/&/g, "&")
      .replace(/</g, "<")
      .replace(/>/g, ">");
  }

  //=========This code for "Push-to-Talk (PTT) Audio Burst Recording with Morphing Button and Music Ducking"=========
  async function startPttRecording() {
    if (dgaSilenceModeLocked || dgaIsRecordingPtt) return;
    dgaIsRecordingPtt = true;
    const press = ++dgaPttPress;
    const session = dgaPttSession;
    const senderSeat = getLocalPlayerSeatIndex();

    const floatingBtn = document.getElementById("dga_floating_comms_btn");
    const drawerMic = document.getElementById("dga_chat_header_mic");
    const seatBadge = document.getElementById("dga_seat_badge_" + getLocalPlayerSeatIndex());

    if (floatingBtn) {
      floatingBtn.classList.add("dga_comms_transmitting");
      floatingBtn.textContent = "🎙️";
    }
    if (drawerMic) drawerMic.classList.add("dga_ptt_transmitting");
    if (seatBadge) seatBadge.classList.add("dga_seat_speaking");

    if (window.DGA_Utilities) {
      window.DGA_Utilities.duckBackgroundMusic(true);
    }

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!dgaIsRecordingPtt || press !== dgaPttPress || session !== dgaPttSession) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        const chunks = [];
        dgaMediaRecorder = new MediaRecorder(stream);
        dgaMediaRecorder.ondataavailable = function (e) {
          if (e.data.size > 0) chunks.push(e.data);
        };
        dgaMediaRecorder.onstop = function () {
          stream.getTracks().forEach(function (t) { t.stop(); });
          broadcastRecordedBurst(chunks, senderSeat, session);
        };
        dgaMediaRecorder.start();
      }
    } catch (err) {
      console.info("[DGA_Comms] Mic permission unavailable or simulated in demo mode.");
    }
  }

  //=========This code for "Push-to-Talk (PTT) Audio Stop and Morphing Button Reversal"=========
  function stopPttRecording() {
    if (!dgaIsRecordingPtt) return;
    dgaIsRecordingPtt = false;

    const floatingBtn = document.getElementById("dga_floating_comms_btn");
    const drawerMic = document.getElementById("dga_chat_header_mic");
    const seatBadge = document.getElementById("dga_seat_badge_" + getLocalPlayerSeatIndex());

    if (floatingBtn) {
      floatingBtn.classList.remove("dga_comms_transmitting");
      floatingBtn.textContent = "💬";
    }
    if (drawerMic) drawerMic.classList.remove("dga_ptt_transmitting");
    if (seatBadge) seatBadge.classList.remove("dga_seat_speaking");

    if (window.DGA_Utilities) {
      window.DGA_Utilities.duckBackgroundMusic(false);
    }

    if (dgaMediaRecorder && dgaMediaRecorder.state !== "inactive") {
      dgaMediaRecorder.stop();
    }
  }

  function broadcastRecordedBurst(chunks, seatIndex, session) {
    if (dgaSilenceModeLocked || session !== dgaPttSession || !chunks.length) return;
    const blob = new Blob(chunks, { type: "audio/webm;codecs=opus" });
    const reader = new FileReader();
    reader.onloadend = function () {
      if (window.DGA_Supabase && !dgaSilenceModeLocked && session === dgaPttSession) {
        window.DGA_Supabase.broadcastRoomEvent("dga_ptt_audio", {
          seatIndex,
          audioBase64: reader.result
        });
      }
    };
    reader.readAsDataURL(blob);
  }

  function playRemotePttBurst(audioPayload) {
    if (dgaSilenceModeLocked || !audioPayload?.audioBase64) return;
    const seatBadge = document.getElementById("dga_seat_badge_" + (audioPayload.seatIndex || 2));
    if (seatBadge) seatBadge.classList.add("dga_seat_speaking");
    if (window.DGA_Utilities) window.DGA_Utilities.duckBackgroundMusic(true);

    const audio = new Audio(audioPayload.audioBase64);
    const finish = function () {
      dgaPlayingBursts.delete(stop);
      if (seatBadge) seatBadge.classList.remove("dga_seat_speaking");
      if (!dgaPlayingBursts.size) window.DGA_Utilities?.duckBackgroundMusic(false);
    };
    const stop = function () {
      audio.pause();
      finish();
    };
    dgaPlayingBursts.add(stop);
    audio.onended = finish;
    audio.onerror = finish;
    audio.play().catch(finish);
  }

  function stopTableAudio() {
    dgaPttSession++;
    stopPttRecording();
    dgaMediaRecorder = null;
    for (const stop of dgaPlayingBursts) stop();
  }

  function resetRoomComms() {
    stopTableAudio();
    toggleChatDrawer(false);
    document.getElementById("dga_chat_messages_list")?.replaceChildren();
    const input = document.getElementById("dga_chat_input");
    if (input) input.value = "";
  }

  //=========This code for "Programmatic Silence Lock Hook (e.g. for The Mind)"=========
  function setSilenceMode(isSilenced) {
    dgaSilenceModeLocked = Boolean(isSilenced);
    window.DGA_TableFeatures?.setSilenceMode(dgaSilenceModeLocked);
    const lockBanner = document.getElementById("dga_comms_lock_banner");
    const chatInput = document.getElementById("dga_chat_input");
    const sendBtn = document.getElementById("dga_btn_send_chat");
    const drawerMic = document.getElementById("dga_chat_header_mic");

    if (lockBanner) {
      lockBanner.classList.toggle("dga_hidden", !dgaSilenceModeLocked);
    }
    if (chatInput) chatInput.disabled = dgaSilenceModeLocked;
    if (sendBtn) sendBtn.disabled = dgaSilenceModeLocked;
    if (drawerMic) drawerMic.disabled = dgaSilenceModeLocked;
    if (dgaSilenceModeLocked) stopTableAudio();
  }

//=========This code for "Exposing Comms Methods, Side Snapping Helper and Whisper Target Refresh"=========
  return {
    initComms: initComms,
    populateWhisperTargets: populateWhisperTargets,
    setSilenceMode: setSilenceMode,
    resetRoomComms: resetRoomComms,
    receiveRemoteChatMessage: receiveRemoteChatMessage,
    appendActionLogMessage: appendLogMessageToUI,
    toggleChatDrawer: toggleChatDrawer,
    playRemotePttBurst: playRemotePttBurst
  };
})();
