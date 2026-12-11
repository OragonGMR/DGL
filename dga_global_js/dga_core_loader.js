//=========This code for "On-Demand Lazy Loader and Complete Memory Teardown Engine"=========
window.DGA_Loader = (function () {
  let dgaCurrentGameMeta = null;
  let dgaCurrentRoom = null;
  let dgaInjectedScriptNodes = [];
  let dgaInjectedStyleNodes = [];
  let dgaLaunchVersion = 0;
  let dgaCadCatchupTimer = null;

  //=========This code for "Switching Views and Launching Selected Game Assets"=========
  async function launchGame(gameMeta, roomObj) {
    //=========This code for "CAD Off Before Room Launch"=========
    if (window.DGA_LayoutCAD?.isCADActive?.()) {
      window.DGA_LayoutCAD.toggleCADMode(false, { suppressBroadcast: true, silent: true });
    }
    teardownActiveGameAssets(true);
    window.DGA_Supabase?.unsubscribeFromLobbyRoomsChannel();
    const launchVersion = dgaLaunchVersion;
    let tableReady = false;
    let pendingCadUpdate = null;
    let cadRequestId = null;

    //=========This code for "Late Join CAD Snapshot Request"=========
    function stopCadCatchup() {
      if (dgaCadCatchupTimer) clearInterval(dgaCadCatchupTimer);
      dgaCadCatchupTimer = null;
      cadRequestId = null;
    }
    function startCadCatchup() {
      const supabase = window.DGA_Supabase;
      const profile = supabase?.getCurrentProfile();
      if (!tableReady || dgaCurrentRoom !== roomObj || !roomObj?.room_id || !profile?.id ||
          profile.id === roomObj.host_user_id || !supabase || supabase.isOfflineDemo() || dgaCadCatchupTimer) return;
      cadRequestId = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID()
        : Date.now().toString(36) + Math.random().toString(36).slice(2);
      let attempts = 0;
      const request = () => {
        if (dgaCurrentRoom !== roomObj || ++attempts > 12) {
          if (dgaCurrentRoom === roomObj) console.warn("[DGA_Loader] CAD catch-up timed out; a later live CAD update can still synchronize the layout.");
          stopCadCatchup();
          return;
        }
        if (supabase.isRoomChannelConnected?.()) supabase.broadcastRoomEvent("dga_cad_snapshot_request", {
          roomId: roomObj.room_id, requestId: cadRequestId
        });
      };
      request();
      dgaCadCatchupTimer = setInterval(request, 5000);
    }

    dgaCurrentGameMeta = gameMeta;
    dgaCurrentRoom = roomObj;

//=========This code for "Table Stage Launch with Dynamic Rulebook Button Reveal"=========
    const lobbyEl = document.getElementById("dga_lobby_container");
    const stageEl = document.getElementById("dga_table_stage_wrapper");
    const returnBtn = document.getElementById("dga_btn_return_lobby");
    const rulebookBtn = document.getElementById("dga_btn_open_rulebook");

    if (lobbyEl) lobbyEl.classList.add("dga_hidden");
    //=========This code for "Host-Only Saves Button and Stage Controls Visibility"=========
    //=========This code for "Stage Launch Navigation Menu Auto-Close"=========
    if (stageEl) stageEl.classList.remove("dga_hidden");
    if (returnBtn) returnBtn.classList.remove("dga_hidden");
    if (rulebookBtn) rulebookBtn.classList.remove("dga_hidden");
    const navCenterLaunch = document.getElementById("dga_navbar_center");
    if (navCenterLaunch) navCenterLaunch.classList.remove("dga_mobile_menu_open");

    //=========This code for "Navbar In-Game Room Code Badge Mounting and Host Controls"=========
    const savesBtn = document.getElementById("dga_btn_open_saves");
    const resetBtn = document.getElementById("dga_btn_reset_game");
    const currentProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : null;
    const isHost = !roomObj || !roomObj.host_user_id || (currentProfile && currentProfile.id === roomObj.host_user_id);
    if (savesBtn) {
      if (isHost) savesBtn.classList.remove("dga_hidden");
      else savesBtn.classList.add("dga_hidden");
    }
    if (resetBtn) {
      if (isHost) resetBtn.classList.remove("dga_hidden");
      else resetBtn.classList.add("dga_hidden");
    }

    const roomBadge = document.getElementById("dga_navbar_room_badge");
    const roomBadgeText = document.getElementById("dga_navbar_room_code_text");
    if (roomBadge) roomBadge.classList.remove("dga_hidden");
    if (roomBadgeText && roomObj && roomObj.room_code) {
      roomBadgeText.textContent = (window.DGA_I18n?.translate("room") || "ROOM") + ": " + roomObj.room_code;
    }

    //=========This code for "Apply neutral table base on game launch"=========
    applyTableTheme();
    //=========This code for "Apply neutral table base on game launch"=========

    if (window.DGA_Supabase) {
      let entranceAnnounced = false;
      function applyRoomRow(row) {
        if (dgaCurrentRoom !== roomObj || !row || row.room_id !== roomObj.room_id) return;
        const hostChanged = row.host_user_id !== roomObj.host_user_id;
        const seatsChanged = JSON.stringify(row.seats_config) !== JSON.stringify(roomObj.seats_config);
        if (hostChanged) {
          window.DGA_Rooms?.handleRemoteHostTransferred({ room_id: row.room_id, new_host_id: row.host_user_id }, row);
        } else {
          Object.assign(roomObj, row);
          if (seatsChanged) {
            window.DGA_Rooms?.renderPerimeterSeats(roomObj.max_seats, roomObj.seats_config);
            window.DGA_TableViewport?.renderPlayerHandDrawer();
          }
        }
      }
      window.DGA_Supabase.subscribeToRoomChannel(roomObj.room_code, {
        roomId: roomObj.room_id,
        onRoomRowUpdate: applyRoomRow,
        onPresenceSync: function (state) {
          if (dgaCurrentRoom === roomObj) window.DGA_Rooms?.handlePresenceSync(state);
        },
        onTableEvent: function (event, payload) {
          if (dgaCurrentRoom === roomObj) window.DGA_TableFeatures?.receive(event, payload);
        },
        onSubscribed: function () {
          if (dgaCurrentRoom === roomObj && currentProfile?.id === roomObj.host_user_id) {
            window.DGA_Rooms?.startHostHeartbeat(roomObj);
          }
          if (tableReady) startCadCatchup();
          //=========This code for "Request Logic Runtime host sync once room WebSocket channel subscribes"=========
          if (dgaCurrentRoom === roomObj && !isHost && window.DGA_LogicRuntime?.getClientView && !window.DGA_LogicRuntime.getClientView()) {
            window.DGA_LogicRuntime.requestHostSync?.();
          }
          //=========This code for "Request Logic Runtime host sync once room WebSocket channel subscribes"=========
          const client = window.DGA_Supabase?.getClient();
          if (client && !window.DGA_Supabase.isOfflineDemo()) {
            Promise.resolve(client.from("dga_rooms").select("*").eq("room_id", roomObj.room_id).maybeSingle())
              .then(({ data, error }) => { if (!error) applyRoomRow(data); })
              .catch((error) => console.warn("[DGA_Loader] Room refresh unavailable:", error));
          }
          if (entranceAnnounced || isHost || dgaCurrentRoom !== roomObj || !currentProfile) return;
          entranceAnnounced = true;
          const seated = Array.isArray(roomObj.seats_config) &&
            roomObj.seats_config.some((seat) => seat.user_id === currentProfile.id);
          const name = currentProfile.dga_username || "Guest";
          window.DGA_Supabase.broadcastRoomEvent("dga_chat_msg", {
            sender: "Referee",
            text: seated ? "👤 " + name + " joined the table as Player." : "👁️ " + name + " joined the table as Spectator.",
            is_log: true,
            is_whisper: false
          });
        },
        //=========This code for "Active Game Board Update Dispatch"=========
        onBoardUpdate: function (statePayload) {
          if (dgaCurrentRoom !== roomObj) return;
          //=========This code for "Dispatch Logic Runtime Broadcast Sync"=========
          if (window.DGA_LogicRuntime?.receiveBoardUpdate?.(statePayload)) return;
          //=========This code for "Dispatch Logic Runtime Broadcast Sync"=========
          if (statePayload?.isEphemeralCadSync && !tableReady) {
            if (statePayload.roomId === roomObj.room_id) pendingCadUpdate = statePayload;
            return;
          }
          if (window.DGA_TableViewport) {
            const applied = window.DGA_TableViewport.syncPublicBoardState(statePayload);
            if (statePayload?.isEphemeralCadSync && applied && cadRequestId) stopCadCatchup();
          }
          else if (window.DGA_ActiveGame && typeof window.DGA_ActiveGame.onBoardStateUpdate === "function") {
            try {
              window.DGA_ActiveGame.onBoardStateUpdate(statePayload);
            } catch (err) {
              console.error("[DGA_Loader] Error in active game onBoardStateUpdate:", err);
            }
          }
        },
        onCadSnapshotRequest: function (payload) {
          const profile = window.DGA_Supabase?.getCurrentProfile();
          if (!tableReady || dgaCurrentRoom !== roomObj || !profile?.id || profile.id !== roomObj.host_user_id ||
              payload?.roomId !== roomObj.room_id || typeof payload.requestId !== "string" ||
              payload.requestId.length < 8 || payload.requestId.length > 128 || window.DGA_LayoutCAD?.isCADActive()) return;
          const layout = window.DGA_LayoutCAD?.captureLiveCadLayout?.();
          if (layout) window.DGA_Supabase.broadcastRoomEvent("dga_cad_snapshot_response", {
            roomId: roomObj.room_id, requestId: payload.requestId, hostId: profile.id, layout
          });
        },
        onCadSnapshotResponse: function (payload) {
          if (!tableReady || !cadRequestId || dgaCurrentRoom !== roomObj || payload?.roomId !== roomObj.room_id ||
              payload.requestId !== cadRequestId || payload.hostId !== roomObj.host_user_id) return;
          const applied = window.DGA_TableViewport?.syncPublicBoardState({
            roomId: payload.roomId, isEphemeralCadSync: true, layout: payload.layout
          });
          if (applied) stopCadCatchup();
        },
        onChatMessage: function (msgPayload) {
          if (window.DGA_Comms) {
            window.DGA_Comms.receiveRemoteChatMessage(msgPayload);
          }
        },
//=========This code for "Realtime Seat Request and Seats Updated Broadcast Listeners"=========
        onPttAudio: function (audioPayload) {
          if (window.DGA_Comms) {
            window.DGA_Comms.playRemotePttBurst(audioPayload);
          }
        },
//=========This code for "Realtime Room Events Routed to DGA_Rooms"=========
        onSeatRequest: function (reqPayload) {
          if (window.DGA_Rooms && typeof window.DGA_Rooms.handleIncomingSeatRequest === "function") {
            window.DGA_Rooms.handleIncomingSeatRequest(reqPayload);
          }
        },
        onSeatsUpdated: function (updatePayload) {
          if (dgaCurrentRoom && updatePayload && updatePayload.seats_config) {
            dgaCurrentRoom.seats_config = updatePayload.seats_config;
          }
          if (window.DGA_Rooms && typeof window.DGA_Rooms.handleRemoteSeatsUpdated === "function") {
            window.DGA_Rooms.handleRemoteSeatsUpdated(updatePayload ? updatePayload.seats_config : null);
          }
        },
        onRoomTerminated: function (termPayload) {
          if (window.DGA_Rooms && typeof window.DGA_Rooms.handleRemoteRoomTerminated === "function") {
            window.DGA_Rooms.handleRemoteRoomTerminated(termPayload);
          }
        },
        onHostTransferred: function (hostPayload) {
          if (window.DGA_Rooms && typeof window.DGA_Rooms.handleRemoteHostTransferred === "function") {
            window.DGA_Rooms.handleRemoteHostTransferred(hostPayload);
          }
        }
      });
    }

    if (window.DGA_CardRenderer && typeof window.DGA_CardRenderer.loadGameInlineIcons === "function") {
      await window.DGA_CardRenderer.loadGameInlineIcons(gameMeta.game_id);
    }
    //=========This code for "Preload templates for the active game"=========
    if (launchVersion !== dgaLaunchVersion) return;
    await window.DGA_CardRenderer?.loadGameTemplates?.(gameMeta.game_id);
    //=========This code for "Preload templates for the active game"=========
    if (launchVersion !== dgaLaunchVersion) return;

    if (window.DGA_TableViewport) {
      window.DGA_TableViewport.setupDemoTableForGame(gameMeta, roomObj);
    }

    await loadGameManifestAndFiles(gameMeta, launchVersion);
    if (launchVersion !== dgaLaunchVersion) return;

    //=========This code for "Universal Active Game Lifecycle Initialization and Save Hydration"=========
    //=========This code for "Boot Data-Driven Logic Runtime Engine"=========
    if (window.DGA_LogicRuntime?.hasActiveLogic?.(gameMeta)) {
      await window.DGA_LogicRuntime.initRuntime(gameMeta, roomObj);
      if (launchVersion !== dgaLaunchVersion) return;
    }
    //=========This code for "Boot Data-Driven Logic Runtime Engine"=========
    if (window.DGA_ActiveGame && typeof window.DGA_ActiveGame.initGame === "function") {
      try {
        window.DGA_ActiveGame.initGame(roomObj, gameMeta);
      } catch (err) {
        console.error("[DGA_Loader] Error initializing active game:", err);
      }
    }

    if (roomObj && roomObj._saved_snapshot) {
      hydrateSavedSnapshot(roomObj._saved_snapshot);
    }

    tableReady = true;
    if (pendingCadUpdate) {
      window.DGA_TableViewport?.syncPublicBoardState(pendingCadUpdate);
      pendingCadUpdate = null;
    }
    startCadCatchup();

//=========This code for "Role-Aware Entrant Action Log Emission and Realtime Broadcast"=========
    const curProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : null;
    const isHostEntrant = !roomObj || !roomObj.host_user_id || (curProfile && curProfile.id === roomObj.host_user_id);
    const isSeatedEntrant = isHostEntrant || (roomObj && Array.isArray(roomObj.seats_config) && roomObj.seats_config.some(function (s) { return s.user_id === (curProfile ? curProfile.id : null); }));
    const roleLabel = isHostEntrant ? "Host" : (isSeatedEntrant ? "Player" : "Spectator");
    const roleLabelAr = isHostEntrant ? "مضيف" : (isSeatedEntrant ? "لاعب" : "مشاهد");
    const entrantName = (curProfile && curProfile.dga_username) ? curProfile.dga_username : "Guest";

    if (window.DGA_Utilities) {
      window.DGA_Utilities.pushActionLog({
        en: "Entered table for " + gameMeta.title_en + " [" + roomObj.room_code + "] as " + roleLabel + " (" + entrantName + ").",
        ar: "تم الدخول إلى طاولة " + gameMeta.title_ar + " [" + roomObj.room_code + "] كـ" + roleLabelAr + " (" + entrantName + ")."
      });
    }

  }

  async function loadGameManifestAndFiles(gameMeta, launchVersion) {
    //=========This code for "Skip manifest fetch when manifest_path is blank or none"=========
    const rawManifestPath = String(gameMeta?.manifest_path || "").trim();
    if (!rawManifestPath || rawManifestPath.toLowerCase() === "none") return;
    //=========This code for "Skip manifest fetch when manifest_path is blank or none"=========
    try {
      const response = await fetch(rawManifestPath);
      if (response.status === 404) {
        console.warn(`[DGA_Loader] Manifest not yet provisioned for ${gameMeta.game_id}, running base stage demo.`);
        return;
      }
      if (!response.ok) {
        console.warn("[DGA_Loader] Could not load the manifest for", gameMeta.game_id, "(HTTP " + response.status + ").");
        return;
      }
      const manifest = await response.json();
      if (launchVersion !== dgaLaunchVersion) return;

      if (Array.isArray(manifest.css_files)) {
        for (let i = 0; i < manifest.css_files.length; i++) {
          injectGameStylesheet(manifest.css_files[i]);
        }
      }
      if (Array.isArray(manifest.js_files)) {
        for (let j = 0; j < manifest.js_files.length; j++) {
          if (launchVersion !== dgaLaunchVersion) return;
          await injectGameScript(manifest.js_files[j]);
        }
      }
    } catch (err) {
      console.warn("[DGA_Loader] Could not load the manifest for", gameMeta.game_id, err);
    }
  }

  function injectGameStylesheet(hrefPath) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = hrefPath;
    link.setAttribute("data-dga-dynamic-game-asset", "true");
    document.head.appendChild(link);
    dgaInjectedStyleNodes.push(link);
  }

  function injectGameScript(srcPath) {
    return new Promise(function (resolve) {
      const script = document.createElement("script");
      script.src = srcPath;
      script.async = false;
      script.setAttribute("data-dga-dynamic-game-asset", "true");
      script.onload = function () { resolve(true); };
      script.onerror = function () { resolve(false); };
      document.body.appendChild(script);
      dgaInjectedScriptNodes.push(script);
    });
  }

  //=========This code for "Table Theme Switcher and Memory Teardown on Lobby Return"=========
  //=========This code for "Lock the platform to the neutral table base"=========
  function applyTableTheme() {
    const bodyEl = document.getElementById("dga_app_body");
    const linkEl = document.getElementById("dga_active_theme_stylesheet");
    if (bodyEl) {
      bodyEl.classList.remove("dga_theme_wooden", "dga_theme_horror", "dga_theme_adventure");
      bodyEl.classList.add("dga_theme_simple");
    }
    if (linkEl) {
      linkEl.href = "dga_global_css/dga_theme_simple.css";
    }
  }
  //=========This code for "Lock the platform to the neutral table base"=========

  function teardownActiveGameAssets(preserveAudio = false) {
    //=========This code for "Teardown Logic Runtime Engine on Stage Exit"=========
    window.DGA_LogicRuntime?.teardownRuntime?.();
    //=========This code for "Teardown Logic Runtime Engine on Stage Exit"=========
    //=========This code for "Clear game-specific renderer resources on teardown"=========
    window.DGA_CardRenderer?.clearGameRendererResources?.();
    //=========This code for "Clear game-specific renderer resources on teardown"=========
    //=========This code for "CAD Teardown Without Broadcasting"=========
    if (window.DGA_LayoutCAD?.isCADActive?.()) {
      window.DGA_LayoutCAD.toggleCADMode(false, { suppressBroadcast: true, silent: true });
    }
    if (dgaCadCatchupTimer) clearInterval(dgaCadCatchupTimer);
    dgaCadCatchupTimer = null;
    dgaLaunchVersion++;
    window.DGA_Rooms?.clearAllDisconnectTimers();
    window.DGA_TableFeatures?.reset(preserveAudio);
    //=========This code for "Active Game Lifecycle Teardown and Cleanup"=========
    if (window.DGA_ActiveGame && typeof window.DGA_ActiveGame.teardownGame === "function") {
      try {
        window.DGA_ActiveGame.teardownGame();
      } catch (err) {
        console.error("[DGA_Loader] Error tearing down active game:", err);
      }
    }
    try {
      delete window.DGA_ActiveGame;
    } catch (e) {
      window.DGA_ActiveGame = null;
    }

    dgaInjectedScriptNodes.forEach(function (node) {
      if (node && node.parentNode) {
        node.onerror?.();
        node.parentNode.removeChild(node);
      }
    });
    dgaInjectedStyleNodes.forEach(function (node) {
      if (node && node.parentNode) node.parentNode.removeChild(node);
    });
    dgaInjectedScriptNodes = [];
    dgaInjectedStyleNodes = [];

    if (window.DGA_CardRenderer) {
      window.DGA_CardRenderer.closeInspectCard();
      window.DGA_CardRenderer.clearCache();
    }
    if (window.DGA_Utilities) {
      window.DGA_Utilities.stopAllAtmosphereAudio();
      window.DGA_Utilities.clearActionLog();
    }
    if (window.DGA_Comms) {
      window.DGA_Comms.resetRoomComms();
      window.DGA_Comms.setSilenceMode(false);
    }
    if (window.DGA_TableViewport) {
      window.DGA_TableViewport.clearTableStage();
    }
  }

  function returnToLobby() {
    teardownActiveGameAssets();
    if (window.DGA_Supabase) {
      window.DGA_Supabase.clearRoomSession();
    }

    dgaCurrentGameMeta = null;
    dgaCurrentRoom = null;

//=========This code for "Return to Lobby with Dynamic Rulebook Button Hiding"=========
    const lobbyEl = document.getElementById("dga_lobby_container");
    const stageEl = document.getElementById("dga_table_stage_wrapper");
    const returnBtn = document.getElementById("dga_btn_return_lobby");
    const rulebookBtn = document.getElementById("dga_btn_open_rulebook");

    //=========This code for "Return to Lobby with Dynamic Controls Hiding"=========
    if (stageEl) stageEl.classList.add("dga_hidden");
    if (lobbyEl) lobbyEl.classList.remove("dga_hidden");
    window.DGA_Lobby?.initLobbyRealtime();
    window.DGA_Lobby?.loadCatalogAndRoomsFromServer();
    if (returnBtn) returnBtn.classList.add("dga_hidden");
    if (rulebookBtn) rulebookBtn.classList.add("dga_hidden");
    //=========This code for "Return to Lobby Menu and Controls Auto-Close"=========
    //=========This code for "Return to Lobby Menu and Navbar Room Badge Cleanup"=========
    const savesBtn = document.getElementById("dga_btn_open_saves");
    if (savesBtn) savesBtn.classList.add("dga_hidden");
    const resetBtn = document.getElementById("dga_btn_reset_game");
    if (resetBtn) resetBtn.classList.add("dga_hidden");
    const navCenter = document.getElementById("dga_navbar_center");
    if (navCenter) navCenter.classList.remove("dga_mobile_menu_open");
    const roomBadge = document.getElementById("dga_navbar_room_badge");
    if (roomBadge) roomBadge.classList.add("dga_hidden");
  }

  //=========This code for "Loader Event Bindings and Save Modal Launcher"=========
//=========This code for "Return to Lobby Delegated to Host Exit Policy"=========
  function resetActiveMatch() {
    if (!dgaCurrentGameMeta || !dgaCurrentRoom) return false;
    const currentProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : null;
    const isHost = !dgaCurrentRoom.host_user_id || (currentProfile && currentProfile.id === dgaCurrentRoom.host_user_id) || window.DGA_Supabase?.isOfflineDemo?.();
    if (!isHost) return false;

    const navCenter = document.getElementById("dga_navbar_center");
    if (navCenter) navCenter.classList.remove("dga_mobile_menu_open");

    const seatedCount = (Array.isArray(dgaCurrentRoom.seats_config) ? dgaCurrentRoom.seats_config : [])
      .filter((s) => (s.seat_type === "human" && s.user_id) || s.seat_type === "bot").length;
    const isAr = window.DGA_I18n?.getLanguage?.() === "ar";

    const performReset = () => {
      if (!dgaCurrentGameMeta || !dgaCurrentRoom) return;
      window.DGA_TableFeatures?.reset?.(true);
      const hasLogicRuntime = Boolean(window.DGA_LogicRuntime?.hasActiveLogic?.(dgaCurrentGameMeta));
      if (hasLogicRuntime) {
        window.DGA_LogicRuntime.resetRuntime?.();
      }
      if (window.DGA_ActiveGame) {
        if (typeof window.DGA_ActiveGame.resetGame === "function") {
          try { window.DGA_ActiveGame.resetGame(dgaCurrentRoom, dgaCurrentGameMeta); } catch (err) { console.error("[DGA_Loader] Error in active game resetGame:", err); }
        } else if (!hasLogicRuntime && typeof window.DGA_ActiveGame.initGame === "function") {
          try {
            window.DGA_ActiveGame.teardownGame?.();
            window.DGA_ActiveGame.initGame(dgaCurrentRoom, dgaCurrentGameMeta);
          } catch (err) {
            console.error("[DGA_Loader] Error re-initializing active game:", err);
          }
        }
      }
      const liveSeatedCount = (Array.isArray(dgaCurrentRoom.seats_config) ? dgaCurrentRoom.seats_config : [])
        .filter((s) => (s.seat_type === "human" && s.user_id) || s.seat_type === "bot").length;
      const msgEn = "🔄 Host reset the match (" + liveSeatedCount + " seated players).";
      const msgAr = "🔄 قام المضيف بإعادة تشغيل المباراة (" + liveSeatedCount + " لاعبين في المقاعد).";
      window.DGA_Utilities?.pushActionLog?.({ en: msgEn, ar: msgAr });
      window.DGA_Supabase?.broadcastRoomEvent?.("dga_chat_msg", {
        sender: "Referee",
        text: isAr ? msgAr : msgEn,
        is_log: true,
        is_whisper: false
      });
    };

    if (window.DGA_Utilities?.showCustomDialog) {
      window.DGA_Utilities.showCustomDialog({
        icon: "🔄",
        title: isAr ? "إعادة تشغيل اللعبة" : "Reset Game",
        message: isAr
          ? `هل تريد إعادة تشغيل المباراة من البداية؟ سيتم الحفاظ على جميع المقاعد الحالية (${seatedCount} لاعبين).`
          : `Reset the match from the beginning? All current seats and players (${seatedCount} seated) will remain in the game.`,
        confirmText: isAr ? "إعادة التشغيل" : "Reset Game",
        cancelText: isAr ? "إلغاء" : "Cancel",
        onConfirm: performReset
      });
    } else {
      performReset();
    }
    return true;
  }

  function initLoaderBindings() {
    const returnBtn = document.getElementById("dga_btn_return_lobby");
    const savesBtn = document.getElementById("dga_btn_open_saves");
    const resetBtn = document.getElementById("dga_btn_reset_game");

    if (returnBtn) {
      returnBtn.addEventListener("click", function () {
        if (window.DGA_Rooms && typeof window.DGA_Rooms.handleHostExitAttempt === "function") {
          window.DGA_Rooms.handleHostExitAttempt();
        } else {
          returnToLobby();
        }
      });
    }
    if (savesBtn) {
      savesBtn.addEventListener("click", function () {
        if (window.DGA_Lobby && typeof window.DGA_Lobby.openSavesModal === "function") {
          window.DGA_Lobby.openSavesModal(dgaCurrentGameMeta ? dgaCurrentGameMeta.game_id : "all");
        }
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        resetActiveMatch();
      });
    }
    //=========This code for "Navbar In-Game Room Badge 1-Click Invite Copy Listener"=========
    const roomBadge = document.getElementById("dga_navbar_room_badge");
    if (roomBadge) {
      roomBadge.addEventListener("click", function () {
        if (!dgaCurrentRoom || !dgaCurrentRoom.room_code) return;
        const inviteUrl = window.location.origin + window.location.pathname + "?room=" + dgaCurrentRoom.room_code;
        navigator.clipboard.writeText(inviteUrl).then(function () {
          const textEl = document.getElementById("dga_navbar_room_code_text");
          if (textEl) {
            const originalText = textEl.textContent;
            textEl.textContent = "✅ Link Copied!";
            setTimeout(function () {
              textEl.textContent = originalText;
            }, 2000);
          }
        });
      });
    }

  }

  //=========This code for "Table Snapshot Serialization and Restoration Handlers"=========
  function exportCurrentTableSnapshot(customTitle) {
    if (!dgaCurrentGameMeta || !dgaCurrentRoom) return null;
    const currentProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : { id: "00000000-0000-0000-0000-000000000001" };
    
    let customGameState = {};
    if (window.DGA_ActiveGame && typeof window.DGA_ActiveGame.exportSaveState === "function") {
      try {
        customGameState = window.DGA_ActiveGame.exportSaveState() || {};
      } catch (e) {
        console.error("[DGA_Loader] Error exporting active game state:", e);
      }
    }
    //=========This code for "Export Logic Runtime State into Match Snapshot"=========
    const runtimeSnapshot = window.DGA_LogicRuntime?.exportRuntimeSnapshot?.();
    if (runtimeSnapshot) {
      customGameState.__logic_runtime = runtimeSnapshot;
    }
    //=========This code for "Export Logic Runtime State into Match Snapshot"=========

    const handCards = (window.DGA_TableViewport && typeof window.DGA_TableViewport.getCardsInHand === "function")
      ? window.DGA_TableViewport.getCardsInHand()
      : [];

    const now = new Date();
    const dateFormatted = now.toISOString().slice(0, 10) + " " + now.toTimeString().slice(0, 5);
    const defaultTitle = (dgaCurrentGameMeta.title_en || dgaCurrentGameMeta.game_id) + " - Save [" + dateFormatted + "]";

    return {
      save_title: (customTitle && customTitle.trim()) ? customTitle.trim() : defaultTitle,
      game_id: dgaCurrentGameMeta.game_id,
      user_id: currentProfile.id,
      public_board_state: dgaCurrentRoom.public_board_state || {},
      room_secrets: {
        player_hands: {
          [currentProfile.id]: handCards
        }
      },
      //=========This code for "Snapshot Max Seats Property Preservation"=========
      action_event_log: dgaCurrentRoom.action_event_log || [],
      max_seats: dgaCurrentRoom.max_seats || (Array.isArray(dgaCurrentRoom.seats_config) ? dgaCurrentRoom.seats_config.length : 4),
      seats_config: dgaCurrentRoom.seats_config || [],
      game_custom_state: customGameState,
      version_hash: 1,
      created_at: now.toISOString(),
      updated_at: now.toISOString()
    };
  }

  function hydrateSavedSnapshot(snapshot) {
    if (!snapshot) return;
    try {
      const currentProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : null;
      const myId = currentProfile ? currentProfile.id : null;
      if (snapshot.room_secrets && snapshot.room_secrets.player_hands && myId && snapshot.room_secrets.player_hands[myId]) {
        if (window.DGA_TableViewport && typeof window.DGA_TableViewport.setCardsInHand === "function") {
          window.DGA_TableViewport.setCardsInHand(snapshot.room_secrets.player_hands[myId]);
        }
      }
      //=========This code for "Hydrate Logic Runtime State from Saved Snapshot"=========
      if (snapshot.game_custom_state?.__logic_runtime && window.DGA_LogicRuntime?.importRuntimeSnapshot) {
        window.DGA_LogicRuntime.importRuntimeSnapshot(snapshot.game_custom_state.__logic_runtime);
      }
      //=========This code for "Hydrate Logic Runtime State from Saved Snapshot"=========
      if (snapshot.game_custom_state && window.DGA_ActiveGame && typeof window.DGA_ActiveGame.importSaveState === "function") {
        window.DGA_ActiveGame.importSaveState(snapshot.game_custom_state);
      }
      if (window.DGA_Utilities) {
        window.DGA_Utilities.pushActionLog({
          en: "Resumed saved match: " + (snapshot.save_title || "Unnamed Save"),
          ar: "تم استئناف المباراة المحفوظة: " + (snapshot.save_title || "حفظ بدون اسم")
        });
      }
    } catch (err) {
      console.error("[DGA_Loader] Error hydrating saved snapshot:", err);
    }
  }

  return {
    initLoaderBindings: initLoaderBindings,
    launchGame: launchGame,
    resetActiveMatch: resetActiveMatch,
    returnToLobby: returnToLobby,
    applyTableTheme: applyTableTheme,
    getCurrentGame: function () { return dgaCurrentGameMeta; },
    getCurrentRoom: function () { return dgaCurrentRoom; },
    //=========This code for "Active Game Accessor and Snapshot Export"=========
    getActiveGame: function () { return window.DGA_ActiveGame || null; },
    exportCurrentTableSnapshot: exportCurrentTableSnapshot,
    hydrateSavedSnapshot: hydrateSavedSnapshot
  };
})();
