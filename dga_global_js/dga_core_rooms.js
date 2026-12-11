//=========This code for "Universal DGA Room Lifecycle, Host Transfer, Seating and Presence Engine"=========
window.DGA_Rooms = (function () {
  let dgaActiveRoom = null;
  let dgaActiveGameMeta = null;
  let dgaStagedSnapshot = null;
  let dgaHeartbeatTimer = null;
  let dgaStagingWrites = Promise.resolve();
  let dgaStagingClosing = false;
  let dgaHostExitInProgress = false;
  const dgaSeenRoomUsers = new Set();
  const dgaDisconnectedSeats = new Map();
  let dgaPresentRoomUsers = new Set();
  let dgaMobileRosterInitialized = false;

  //=========This code for "Default Per-Seat Player Color Palette"=========
  const DGA_DEFAULT_SEAT_COLORS = ["#ef4444", "#3b82f6", "#10b981", "#eab308", "#a855f7", "#f97316", "#06b6d4", "#ec4899"];

  function getDefaultSeatColor(seatIndex) {
    return DGA_DEFAULT_SEAT_COLORS[(Math.max(1, Number(seatIndex) || 1) - 1) % DGA_DEFAULT_SEAT_COLORS.length];
  }

  function isValidHexColor(val) {
    return typeof val === "string" && /^#[0-9a-f]{6}$/i.test(val.trim());
  }
  //=========This code for "Default Per-Seat Player Color Palette"=========

  function paintDisconnectedSeat(seatIndex) {
    const state = dgaDisconnectedSeats.get(Number(seatIndex));
    //=========This code for "Staging Disconnect Countdown"=========
    const badges = [document.getElementById("dga_seat_badge_" + seatIndex),
      document.getElementById("dga_staging_seat_" + seatIndex)];
    for (const badge of badges) {
      if (!badge) continue;
      badge.classList.toggle("dga_seat_disconnected", Boolean(state));
      let pill = badge.querySelector(".dga_seat_disconnected_pill");
      if (!state) { pill?.remove(); continue; }
      if (!pill) { pill = document.createElement("span"); pill.className = "dga_seat_disconnected_pill"; badge.appendChild(pill); }
      const seconds = Math.max(0, Math.ceil((state.since + 120000 - Date.now()) / 1000));
      const ar = window.DGA_I18n?.getLanguage() === "ar";
      pill.textContent = (ar ? "منقطع" : "Disconnected") + (seconds ? " (" + seconds + "s)" : "");
    }
    //=========This code for "Staging Disconnect Countdown"=========
  }

  function clearAllDisconnectTimers() {
    dgaDisconnectedSeats.forEach((state, seatIndex) => {
      clearInterval(state.interval);
      document.getElementById("dga_seat_badge_" + seatIndex)?.classList.remove("dga_seat_disconnected");
      document.getElementById("dga_seat_badge_" + seatIndex)?.querySelector(".dga_seat_disconnected_pill")?.remove();
      document.getElementById("dga_staging_seat_" + seatIndex)?.classList.remove("dga_seat_disconnected");
      document.getElementById("dga_staging_seat_" + seatIndex)?.querySelector(".dga_seat_disconnected_pill")?.remove();
    });
    dgaDisconnectedSeats.clear();
    dgaSeenRoomUsers.clear();
    dgaPresentRoomUsers = new Set();
  }

  //=========This code for "Guest Exit After Host Disconnect"=========
  function exitAfterHostDisconnect(room, hostId) {
    const hasSuccessor = (room.seats_config || []).some((seat) =>
      seat.seat_type === "human" && seat.is_authenticated === true && seat.user_id &&
      seat.user_id !== hostId);
    if (hasSuccessor) return false;
    const ar = window.DGA_I18n?.getLanguage() === "ar";
    const profile = window.DGA_Supabase?.getCurrentProfile();
    const isGuest = !profile?.account_role || profile.account_role === "guest";
    clearAllDisconnectTimers();
    stopHostHeartbeat();
    if (dgaActiveRoom === room && room.room_status === "waiting") closeStagingRoom(true);
    window.DGA_Loader?.returnToLobby();
    window.DGA_Supabase?.clearRoomSession();
    //=========This code for "Unaccompanied Guest Account Dialog"=========
    if (isGuest) {
      window.DGA_Utilities?.showCustomDialog({
        icon: "🔴", title: ar ? "انقطع اتصال المضيف" : "Host Disconnected",
        message: ar ? "غادر المضيف ولا يوجد لاعب مسجل متاح للاستضافة. لا يمكن للضيوف اللعب بمفردهم. أنشئ حساباً مجانياً لاستضافة طاولاتك وحفظ تقدمك!"
          : "The host has left and no registered players are available to host. Guests cannot play unaccompanied. Create a free account to host your own tables and save game progress!",
        confirmText: ar ? "إنشاء حساب" : "Create Account",
        cancelText: ar ? "العودة إلى الواجهة الرئيسية" : "Return to Hub",
        onConfirm: () => window.DGA_Supabase?.openAuthModal("register")
      });
    } else {
      window.DGA_Utilities?.showCustomDialog({
        icon: "🔴", title: ar ? "تمت مغادرة الغرفة" : "Left Room",
        message: ar ? "انقطع اتصال المضيف ولا يوجد لاعب مسجل متاح للاستضافة. تمت إعادتك إلى الواجهة الرئيسية."
          : "The host has disconnected and no registered players are available to host. Returning to Hub."
      });
    }
    //=========This code for "Unaccompanied Guest Account Dialog"=========
    return true;
  }
  //=========This code for "Guest Exit After Host Disconnect"=========

  async function tryClaimExpiredHost(room, entry) {
    const supabase = window.DGA_Supabase;
    const profile = supabase?.getCurrentProfile();
    if (entry.claiming || !Object.hasOwn(room, "dga_host_heartbeat_at") ||
        !supabase?.isRoomChannelConnected?.() || supabase.isOfflineDemo() ||
        !profile?.id || !profile.account_role || profile.account_role === "guest" ||
        (window.DGA_Loader?.getCurrentRoom() || dgaActiveRoom) !== room || room.host_user_id !== entry.userId ||
        dgaPresentRoomUsers.has(entry.userId)) return;
    //=========This code for "Connected Host Successor Check"=========
    const hasVisibleSuccessor = (room.seats_config || []).some((seat) =>
      seat.seat_type === "human" && seat.is_authenticated === true &&
      seat.user_id && seat.user_id !== entry.userId && dgaPresentRoomUsers.has(seat.user_id));
    if (!hasVisibleSuccessor) {
      if (!entry.noSuccessorReported) {
        entry.noSuccessorReported = true;
        console.warn("[DGA_Rooms] No connected eligible successor is visible; the room remains open until the server can confirm a safe outcome.");
      }
      return;
    }
    entry.noSuccessorReported = false;
    //=========This code for "Connected Host Successor Check"=========
    const candidate = (room.seats_config || []).find((seat) => seat.seat_type === "human" &&
      seat.is_authenticated === true && seat.user_id === profile.id &&
      seat.user_id !== entry.userId && dgaPresentRoomUsers.has(seat.user_id));
    if (!candidate) return;
    entry.claiming = true;
    try {
      const { data, error } = await supabase.claimExpiredHost(room.room_id, entry.userId);
      if (error) {
        //=========This code for "Host Recovery Claim Retry"=========
        if (String(error.code) === "40001") {
          const latest = await supabase.getClient().from("dga_rooms").select("*")
            .eq("room_id", room.room_id).maybeSingle();
          if (!latest.error && latest.data?.host_user_id && latest.data.host_user_id !== entry.userId &&
              (window.DGA_Loader?.getCurrentRoom() || dgaActiveRoom) === room) {
            await handleRemoteHostTransferred({ room_id: room.room_id, new_host_id: latest.data.host_user_id }, latest.data);
            clearInterval(entry.interval);
            return;
          }
        }
        console.warn("[DGA_Rooms] Host recovery claim was not accepted; it will retry while the host remains absent:", error);
        return;
      }
      if (!data || (window.DGA_Loader?.getCurrentRoom() || dgaActiveRoom) !== room) return;
      //=========This code for "Confirmed Host Recovery Refresh"=========
      await handleRemoteHostTransferred({ room_id: room.room_id, new_host_id: profile.id }, data);
      await supabase.broadcastRoomEvent("dga_host_transferred", {
        room_id: room.room_id, new_host_id: profile.id, new_host_name: candidate.display_name,
        seats_config: data.seats_config
      });
    } catch (error) {
      console.warn("[DGA_Rooms] Host recovery unavailable:", error);
    } finally {
      entry.claiming = false;
    }
  }

  async function tryReleaseDisconnectedSeat(room, seatIndex, entry) {
    const supabase = window.DGA_Supabase;
    const profile = supabase?.getCurrentProfile();
    const stillAbsent = () => window.DGA_Loader?.getCurrentRoom() === room &&
      dgaDisconnectedSeats.get(seatIndex) === entry && !dgaPresentRoomUsers.has(entry.userId) &&
      supabase?.isRoomChannelConnected?.();
    if (entry.releasing || !stillAbsent() || supabase.isOfflineDemo() ||
        !profile?.id || profile.id !== room.host_user_id || entry.userId === room.host_user_id) return;
    entry.releasing = true;
    try {
      const client = supabase.getClient();
      const { data: current, error: readError } = await client.from("dga_rooms")
        .select("host_user_id,room_status,seats_config").eq("room_id", room.room_id).maybeSingle();
      if (readError || !current || current.host_user_id !== profile.id || current.room_status !== "playing" ||
          !Array.isArray(current.seats_config) || !stillAbsent()) return;
      const seat = current.seats_config.find((item) => Number(item.seat_index) === seatIndex &&
        item.seat_type === "human" && item.user_id === entry.userId);
      if (!seat) {
        room.seats_config = current.seats_config;
        room.current_player_count = current.seats_config.filter((item) => item.seat_type === "human" && item.user_id).length;
        clearInterval(entry.interval);
        dgaDisconnectedSeats.delete(seatIndex);
        renderPerimeterSeats(room.max_seats, room.seats_config);
        return;
      }
      const seats = current.seats_config.map((item) => item === seat ? { ...releaseSeat(item), is_host: false } : item);
      const count = seats.filter((item) => item.seat_type === "human" && item.user_id).length;
      const { data, error } = await client.from("dga_rooms").update({ seats_config: seats, current_player_count: count })
        .eq("room_id", room.room_id).eq("host_user_id", profile.id).eq("room_status", "playing")
        .eq("seats_config", JSON.stringify(current.seats_config)).select("seats_config,current_player_count").maybeSingle();
      if (error) { console.warn("[DGA_Rooms] Disconnected seat release failed:", error); return; }
      if (!data || window.DGA_Loader?.getCurrentRoom() !== room) return;
      // A presence return can race the final write; restore only an unchanged vacant seat.
      if (dgaPresentRoomUsers.has(entry.userId) && supabase.isRoomChannelConnected?.()) {
        const vacancy = data.seats_config.find((item) => Number(item.seat_index) === seatIndex &&
          item.seat_type === "waiting_friend" && !item.user_id);
        if (vacancy) {
          const restoredSeats = data.seats_config.map((item) => item === vacancy ? seat : item);
          const restoredCount = restoredSeats.filter((item) => item.seat_type === "human" && item.user_id).length;
          const result = await client.from("dga_rooms").update({ seats_config: restoredSeats, current_player_count: restoredCount })
            .eq("room_id", room.room_id).eq("host_user_id", profile.id).eq("room_status", "playing")
            .eq("seats_config", JSON.stringify(data.seats_config)).select("seats_config,current_player_count").maybeSingle();
          if (!result.error && result.data && window.DGA_Loader?.getCurrentRoom() === room) {
            Object.assign(room, result.data);
            clearInterval(entry.interval);
            dgaDisconnectedSeats.delete(seatIndex);
            renderPerimeterSeats(room.max_seats, room.seats_config);
            window.DGA_TableViewport?.renderPlayerHandDrawer();
            await supabase.broadcastRoomEvent("dga_seats_updated", { room_id: room.room_id,
              seats_config: result.data.seats_config, current_player_count: result.data.current_player_count });
            return;
          }
          if (result.error) console.warn("[DGA_Rooms] Reconnected seat restoration failed:", result.error);
          // Another room write may have won; never broadcast the now-stale release snapshot.
          const latest = await client.from("dga_rooms").select("seats_config,current_player_count")
            .eq("room_id", room.room_id).maybeSingle();
          if (!latest.error && latest.data && window.DGA_Loader?.getCurrentRoom() === room) {
            Object.assign(room, latest.data);
            renderPerimeterSeats(room.max_seats, room.seats_config);
            window.DGA_TableViewport?.renderPlayerHandDrawer();
          }
          return;
        }
      }
      Object.assign(room, data);
      clearInterval(entry.interval);
      dgaDisconnectedSeats.delete(seatIndex);
      renderPerimeterSeats(room.max_seats, room.seats_config);
      window.DGA_TableViewport?.renderPlayerHandDrawer();
      console.warn(`[DGA_Rooms] Seat ${seatIndex} was released after the reconnection window.`);
      window.DGA_Utilities?.pushActionLog({
        en: `Seat ${seatIndex} (${seat.display_name || "Player"}) did not reconnect within 120 seconds and was released.`,
        ar: `لم يعد اللاعب في المقعد ${seatIndex} (${seat.display_name || "اللاعب"}) خلال 120 ثانية، وتم إخلاء المقعد.`
      });
      await supabase.broadcastRoomEvent("dga_seats_updated", { room_id: room.room_id,
        seats_config: data.seats_config, current_player_count: data.current_player_count });
    } catch (error) {
      console.warn("[DGA_Rooms] Disconnected seat release unavailable:", error);
    } finally {
      entry.releasing = false;
    }
  }

  function handlePresenceSync(state) {
    //=========This code for "Waiting Room Host Presence Recovery"=========
    const room = window.DGA_Loader?.getCurrentRoom() || dgaActiveRoom;
    if (!room || !["waiting", "playing"].includes(room.room_status)) return;
    const present = new Set(Object.values(state || {}).flat().map((entry) => entry?.userId).filter(Boolean));
    dgaPresentRoomUsers = present;
    dgaDisconnectedSeats.forEach((entry, index) => {
      if (!(room.seats_config || []).some((seat) => Number(seat.seat_index) === index && seat.seat_type === "human" && seat.user_id === entry.userId)) {
        clearInterval(entry.interval);
        dgaDisconnectedSeats.delete(index);
        paintDisconnectedSeat(index);
      }
    });
    for (const seat of room.seats_config || []) {
      if (seat.seat_type !== "human" || !seat.user_id) continue;
      if (room.room_status === "waiting" && seat.user_id !== room.host_user_id) continue;
      const index = Number(seat.seat_index);
      const old = dgaDisconnectedSeats.get(index);
      if (present.has(seat.user_id)) {
        dgaSeenRoomUsers.add(seat.user_id);
        if (old) {
          clearInterval(old.interval); dgaDisconnectedSeats.delete(index); paintDisconnectedSeat(index);
          const name = seat.display_name || "Player";
          console.info(`[DGA_Rooms] Disconnected player reconnected to Seat ${index} (${name}). Timer cleared.`);
          window.DGA_Utilities?.pushActionLog({
            en: `Player in Seat ${index} (${name}) reconnected. Seat restored.`,
            ar: `أعاد اللاعب في المقعد ${index} (${name}) الاتصال. تم استعادة المقعد.`
          });
        }
      } else if (seat.user_id !== window.DGA_Supabase?.getCurrentProfile()?.id &&
          (dgaSeenRoomUsers.has(seat.user_id) ||
            (seat.user_id === room.host_user_id && Object.hasOwn(room, "dga_host_heartbeat_at"))) &&
          (!old || old.userId !== seat.user_id)) {
        if (old) clearInterval(old.interval);
        const entry = { userId: seat.user_id, since: Date.now(), interval: null };
        dgaDisconnectedSeats.set(index, entry);
        const name = seat.display_name || "Player";
        console.warn(`[DGA_Rooms] Seated player disconnected from Seat ${index} (${name}). Starting 120s countdown.`);
        window.DGA_Utilities?.pushActionLog({
          en: `Seat ${index} (${name}) disconnected. 120s reconnection window started.`,
          ar: `انقطع اتصال المقعد ${index} (${name}). بدأت مهلة إعادة الاتصال (120 ثانية).`
        });
        entry.interval = setInterval(() => {
          paintDisconnectedSeat(index);
          if (Date.now() - entry.since >= 120000) {
            clearInterval(entry.interval);
            entry.interval = null;
            console.warn(`[DGA_Rooms] Grace period expired for Seat ${index}; checking the appropriate recovery action.`);
            window.DGA_Utilities?.pushActionLog({
              en: `The 120s reconnection window expired for Seat ${index}.`,
              ar: `انتهت مهلة إعادة الاتصال (120 ثانية) للمقعد ${index}.`
            });
            if (room.host_user_id === entry.userId) {
              if (exitAfterHostDisconnect(room, entry.userId)) return;
              if (Object.hasOwn(room, "dga_host_heartbeat_at")) {
                tryClaimExpiredHost(room, entry);
                entry.interval = setInterval(() => tryClaimExpiredHost(room, entry), 10000);
              } else {
                //=========This code for "Host Recovery Unavailable Notice"=========
                console.warn("[DGA_Rooms] Automatic host recovery is unavailable: the server host lease is not installed. The room remains open.");
                window.DGA_Utilities?.pushActionLog({
                  en: "Automatic host recovery is unavailable. The host seat and room remain unchanged.",
                  ar: "الاستعادة التلقائية للمضيف غير متاحة. يظل مقعد المضيف والغرفة دون تغيير."
                });
                //=========This code for "Host Recovery Unavailable Notice"=========
              }
            } else if (room.host_user_id !== entry.userId) {
              tryReleaseDisconnectedSeat(room, index, entry);
              entry.interval = setInterval(() => tryReleaseDisconnectedSeat(room, index, entry), 10000);
            }
          }
        }, 1000);
        paintDisconnectedSeat(index);
      }
    }
  }

  //=========This code for "RFC-4122 Standard UUID Generator and Validator"=========
  function generateStandardUuid() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function isValidUuid(str) {
    return typeof str === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str);
  }

  //=========This code for "Supabase Realtime Room Persistence and Hard Purge"=========
  async function persistRoomToSupabase(roomObj) {
    if (!roomObj) return;
    roomObj.current_player_count = Array.isArray(roomObj.seats_config)
      ? roomObj.seats_config.filter((seat) => seat.seat_type === "human" && seat.user_id).length
      : roomObj.current_player_count || 1;
    if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
      const client = window.DGA_Supabase.getClient();
      if (client) {
        try {
          const payload = {
            room_id: roomObj.room_id,
            room_code: String(roomObj.room_code),
            game_id: roomObj.game_id,
            host_user_id: roomObj.host_user_id,
            room_title: roomObj.room_title,
            room_status: roomObj.room_status,
            active_table_theme: roomObj.active_table_theme,
            max_seats: roomObj.max_seats,
            current_player_count: roomObj.current_player_count,
            seats_config: roomObj.seats_config || [],
            public_board_state: roomObj.public_board_state || {},
            action_event_log: roomObj.action_event_log || [],
            updated_at: new Date().toISOString()
          };
          const { data, error } = await client
            .from("dga_rooms")
            .update(payload)
            .eq("room_id", roomObj.room_id)
            .select();
          if (error) throw error;
          if (!data || data.length === 0) {
            const { data: inserted, error: insertError } = await client.from("dga_rooms").insert(payload).select().single();
            if (insertError) throw insertError;
            if (inserted && Object.hasOwn(inserted, "dga_host_heartbeat_at")) roomObj.dga_host_heartbeat_at = inserted.dga_host_heartbeat_at;
          } else if (Object.hasOwn(data[0], "dga_host_heartbeat_at")) {
            roomObj.dga_host_heartbeat_at = data[0].dga_host_heartbeat_at;
          }
        } catch (err) {
          if (String(err?.code) === "42501" || /row[- ]level security/i.test(err?.message || "")) {
            console.warn("[DGA_Rooms] Database rejected room write: Insufficient permissions (RLS 42501). Ensure host is logged in.");
          } else {
            console.error("[DGA_Rooms] Error persisting room to Supabase:", err);
          }
          return false;
        }
      }
    }
    return true;
  }

  async function purgeRoomFromSupabase(roomId, hostId) {
    if (!roomId) return false;
    if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
      const client = window.DGA_Supabase.getClient();
      if (client) {
        try {
          let query = client.from("dga_rooms").delete().eq("room_id", roomId);
          if (hostId) query = query.eq("host_user_id", hostId);
          const { data, error } = await query.select("room_id");
          if (error) throw error;
          return data?.length === 1;
        } catch (err) {
          console.error("[DGA_Rooms] Error purging room from Supabase:", err);
          return false;
        }
      }
    }
    return true;
  }

  function showRoomWriteFailure() {
    alert(window.DGA_I18n?.getLanguage() === "ar"
      ? "تعذّر حفظ تغيير الغرفة. بقيت الطاولة مفتوحة. حاول مرة أخرى."
      : "The room change could not be saved. The table is still open. Please try again.");
  }

  function releaseSeat(seat) {
    return { ...seat, seat_type: "waiting_friend", user_id: null,
      display_name: "Seat " + seat.seat_index, is_authenticated: false };
  }

  async function saveSeatRelease(room, seat) {
    const supabase = window.DGA_Supabase;
    const currentProfile = supabase?.getCurrentProfile();
    const client = supabase?.getClient();
    const nextSeats = room.seats_config.map((item) => item === seat ? releaseSeat(item) : item);
    const count = nextSeats.filter((item) => item.seat_type === "human" && item.user_id).length;
    if (client && !supabase.isOfflineDemo() && currentProfile?.account_role !== "guest") {
      const { data, error } = await client.from("dga_rooms")
        .update({ seats_config: nextSeats, current_player_count: count })
        .eq("room_id", room.room_id).select("room_id");
      if (error || data?.length !== 1) {
        showRoomWriteFailure();
        return false;
      }
    }
    Object.assign(seat, releaseSeat(seat));
    room.current_player_count = count;
    return true;
  }

  //=========This code for "Room Creation and Staging Launch Interception"=========
  async function createAndLaunchRoom(gameId, optionalSavedSnapshot) {
    const supabase = window.DGA_Supabase;
    const currentProfile = supabase?.getCurrentProfile?.();
    if (!currentProfile?.id || !currentProfile.account_role || currentProfile.account_role === "guest") {
      console.warn("[DGA_Rooms] Guest hosting attempt blocked by Law 9.");
      const ar = window.DGA_I18n?.getLanguage() === "ar";
      window.DGA_Utilities?.showCustomDialog({
        icon: "🛡️", title: ar ? "يلزم حساب مسجل" : "Registered Account Required",
        message: ar ? "يلزم تسجيل الدخول أو إنشاء حساب لاستضافة طاولة." : "Please log in or register to host a table.",
        confirmText: ar ? "تسجيل الدخول" : "Log In / Register", cancelText: ar ? "إلغاء" : "Cancel",
        onConfirm: () => supabase?.openAuthModal?.("login")
      });
      return;
    }

    const catalog = (window.DGA_Lobby && typeof window.DGA_Lobby.getCatalogGames === "function")
      ? window.DGA_Lobby.getCatalogGames()
      : [];
    const gameMeta = catalog.find(function (g) { return g.game_id === gameId; }) || { game_id: gameId, max_players: 4, title_en: "Game Table" };

    const roomCode = String(Math.floor(1000 + Math.random() * 9000));

    const savedSeatsCount = optionalSavedSnapshot
      ? (optionalSavedSnapshot.max_seats || (Array.isArray(optionalSavedSnapshot.seats_config) && optionalSavedSnapshot.seats_config.length > 0 ? optionalSavedSnapshot.seats_config.length : null))
      : null;
    const resolvedMaxSeats = savedSeatsCount || gameMeta.max_players || 4;

    const newRoom = {
      room_id: generateStandardUuid(),
      room_code: roomCode,
      game_id: gameMeta.game_id,
      host_user_id: currentProfile.id,
      room_title: optionalSavedSnapshot ? (optionalSavedSnapshot.save_title || (gameMeta.title_en + " Resume")) : (gameMeta.title_en + " Table"),
      room_status: "waiting",
      active_table_theme: gameMeta.default_table_theme || "wooden",
      max_seats: resolvedMaxSeats,
      current_player_count: 1,
      seats_config: optionalSavedSnapshot && Array.isArray(optionalSavedSnapshot.seats_config) && optionalSavedSnapshot.seats_config.length > 0
        ? JSON.parse(JSON.stringify(optionalSavedSnapshot.seats_config))
        : [],
      public_board_state: optionalSavedSnapshot ? (optionalSavedSnapshot.public_board_state || {}) : {},
      action_event_log: optionalSavedSnapshot ? (optionalSavedSnapshot.action_event_log || []) : [],
      started_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      _saved_snapshot: optionalSavedSnapshot || null
    };

    initStagingSeatsConfig(newRoom, gameMeta);
    if (!await persistRoomToSupabase(newRoom)) {
      alert("Could not create the room. Please try again.");
      return;
    }
    openStagingRoom(gameMeta, newRoom, optionalSavedSnapshot);
  }

  //=========This code for "Staging Room Configuration and Seating Controls"=========
  //=========This code for "Staging Room Optional Expansions Selector"=========
  function getRoomActiveExpansions(roomObj) {
    if (!roomObj) return [];
    const raw = Array.isArray(roomObj.active_expansions)
      ? roomObj.active_expansions
      : (Array.isArray(roomObj.public_board_state?.__active_expansions) ? roomObj.public_board_state.__active_expansions : []);
    return Array.from(new Set(raw.filter((id) => typeof id === "string" && id.trim())));
  }

  function syncStagingExpansionsUI(roomObj) {
    const panel = document.getElementById("dga_staging_expansions_panel");
    if (!panel || !roomObj) return;
    const profile = window.DGA_Supabase?.getCurrentProfile();
    const isHostUser = Boolean(!roomObj.host_user_id || (profile && roomObj.host_user_id === profile.id));
    const disabled = !isHostUser || roomObj.room_status !== "waiting";
    const activeSet = new Set(getRoomActiveExpansions(roomObj));
    panel.querySelectorAll(".dga_staging_expansion_chk").forEach(function (chk) {
      chk.checked = activeSet.has(chk.dataset.expansionId);
      chk.disabled = disabled;
    });
  }

  async function loadAndRenderStagingExpansions(gameMeta, roomObj) {
    document.getElementById("dga_staging_expansions_panel")?.remove();
    const supabase = window.DGA_Supabase;
    if (!supabase || supabase.isOfflineDemo() || !gameMeta?.game_id) return;
    const client = supabase.getClient();
    if (!client) return;
    try {
      const { data: expansions, error } = await client
        .from("dga_expansions")
        .select("expansion_id, title_en, title_ar")
        .eq("game_id", gameMeta.game_id)
        .eq("is_published", true)
        .order("title_en");
      if (error || !Array.isArray(expansions) || expansions.length === 0) return;
      if (dgaActiveRoom !== roomObj || dgaStagingClosing) return;

      const modal = document.getElementById("dga_staging_room_modal");
      const seatsPanel = modal?.querySelector(".dga_staging_seats_panel");
      if (!seatsPanel) return;

      document.getElementById("dga_staging_expansions_panel")?.remove();
      const ar = window.DGA_I18n?.getLanguage() === "ar";
      const profile = supabase.getCurrentProfile();
      const isHostUser = Boolean(!roomObj.host_user_id || (profile && roomObj.host_user_id === profile.id));
      const activeSet = new Set(getRoomActiveExpansions(roomObj));

      const panel = document.createElement("div");
      panel.id = "dga_staging_expansions_panel";
      panel.className = "dga_staging_expansions_panel";
      panel.style.cssText = "margin-top:12px;padding:10px 12px;border:1px solid rgba(255,255,255,0.12);border-radius:10px;background:rgba(15,23,42,0.55);";

      const heading = document.createElement("h4");
      heading.style.cssText = "margin:0 0 8px 0;font-size:13px;font-weight:700;color:#e2e8f0;";
      heading.textContent = ar ? "التوسعات الاختيارية" : "Expansions";
      panel.appendChild(heading);

      const list = document.createElement("div");
      list.style.cssText = "display:flex;flex-wrap:wrap;gap:8px 14px;";

      expansions.forEach(function (exp) {
        const label = document.createElement("label");
        label.style.cssText = "display:inline-flex;align-items:center;gap:6px;font-size:13px;color:#cbd5e1;cursor:pointer;";
        const chk = document.createElement("input");
        chk.type = "checkbox";
        chk.className = "dga_staging_expansion_chk";
        chk.dataset.expansionId = exp.expansion_id;
        chk.checked = activeSet.has(exp.expansion_id);
        chk.disabled = !isHostUser || roomObj.room_status !== "waiting";
        chk.addEventListener("change", function () {
          if (dgaStagingClosing || dgaActiveRoom !== roomObj || roomObj.room_status !== "waiting") return;
          const current = new Set(getRoomActiveExpansions(roomObj));
          if (chk.checked) current.add(exp.expansion_id);
          else current.delete(exp.expansion_id);
          const next = Array.from(current);
          roomObj.active_expansions = next;
          if (!roomObj.public_board_state || typeof roomObj.public_board_state !== "object" || Array.isArray(roomObj.public_board_state)) {
            roomObj.public_board_state = {};
          }
          roomObj.public_board_state.__active_expansions = next.slice();
          publishStagingSeats(roomObj);
        });

        const textSpan = document.createElement("span");
        textSpan.textContent = ar ? (exp.title_ar || exp.title_en || exp.expansion_id) : (exp.title_en || exp.title_ar || exp.expansion_id);
        label.appendChild(chk);
        label.appendChild(textSpan);
        list.appendChild(label);
      });

      panel.appendChild(list);
      seatsPanel.insertAdjacentElement("afterend", panel);
    } catch (err) {
      console.warn("[DGA_Rooms] Failed to load game expansions for staging:", err);
    }
  }
  //=========This code for "Staging Room Optional Expansions Selector"=========

  function openStagingRoom(gameMeta, roomObj, optionalSnapshot) {
    //=========This code for "Initialize Staging Active Expansions State"=========
    if (!roomObj.public_board_state || typeof roomObj.public_board_state !== "object" || Array.isArray(roomObj.public_board_state)) {
      roomObj.public_board_state = {};
    }
    const initialExpansions = Array.isArray(optionalSnapshot?.public_board_state?.__active_expansions)
      ? optionalSnapshot.public_board_state.__active_expansions
      : (Array.isArray(roomObj.public_board_state.__active_expansions) ? roomObj.public_board_state.__active_expansions : []);
    roomObj.active_expansions = Array.from(new Set(initialExpansions.filter((id) => typeof id === "string" && id.trim())));
    roomObj.public_board_state.__active_expansions = roomObj.active_expansions.slice();
    //=========This code for "Initialize Staging Active Expansions State"=========
    dgaActiveRoom = roomObj;
    dgaActiveGameMeta = gameMeta;
    dgaStagedSnapshot = optionalSnapshot || null;
    dgaStagingWrites = Promise.resolve();
    dgaStagingClosing = false;
    const currentProfile = window.DGA_Supabase?.getCurrentProfile();
    const isHost = () => !roomObj.host_user_id || currentProfile?.id === roomObj.host_user_id;
    const observedStagingUsers = new Set();
    if (isHost()) initStagingSeatsConfig(roomObj, gameMeta);
    if (window.DGA_Supabase) {
      window.DGA_Supabase.subscribeToRoomChannel(roomObj.room_code, {
        //=========This code for "Staging Host Recovery Synchronization"=========
        roomId: roomObj.room_id,
        onRoomRowUpdate: function (row) {
          if (dgaActiveRoom !== roomObj || dgaStagingClosing || !row || row.room_id !== roomObj.room_id) return;
          if (row.host_user_id !== roomObj.host_user_id) {
            handleRemoteHostTransferred({ room_id: roomObj.room_id, new_host_id: row.host_user_id }, row);
          } else {
            Object.assign(roomObj, row);
            //=========This code for "Sync Expansions on Room Row Update"=========
            if (Array.isArray(row.public_board_state?.__active_expansions)) {
              roomObj.active_expansions = row.public_board_state.__active_expansions.slice();
            }
            syncStagingExpansionsUI(roomObj);
            //=========This code for "Sync Expansions on Room Row Update"=========
            renderStagingSeats();
          }
        },
        onPresenceSync: function (state) {
          if (dgaActiveRoom !== roomObj || dgaStagingClosing || roomObj.room_status !== "waiting") return;
          handlePresenceSync(state);
          if (!isHost()) return;
          const present = new Set(Object.values(state || {}).flat().map((entry) => entry?.userId).filter(Boolean));
          for (const userId of observedStagingUsers) {
            if (!present.has(userId) && userId !== roomObj.host_user_id) {
              handleStagingPresence(roomObj, { room_id: roomObj.room_id, user_id: userId, action: "leave" });
              observedStagingUsers.delete(userId);
            }
          }
          present.forEach((userId) => observedStagingUsers.add(userId));
        },
        onSubscribed: function () {
          if (dgaActiveRoom !== roomObj || dgaStagingClosing || !currentProfile) return;
          if (isHost()) startHostHeartbeat(roomObj);
          sendStagingPresence(roomObj, currentProfile, isHost() ? "sync" : "join");
        },
        onStagingPresence: function (payload) {
          if (dgaActiveRoom !== roomObj || dgaStagingClosing || payload?.room_id !== roomObj.room_id) return;
          if (isHost()) handleStagingPresence(roomObj, payload);
          else if (payload.action === "sync" && payload.user_id === roomObj.host_user_id && currentProfile) {
            sendStagingPresence(roomObj, currentProfile, "join");
          }
        },
        onSeatsUpdated: function (payload) {
          if (isHost() || dgaActiveRoom !== roomObj || dgaStagingClosing ||
              !Array.isArray(payload?.seats_config) || (payload.room_id && payload.room_id !== roomObj.room_id)) return;
          roomObj.seats_config = payload.seats_config;
          //=========This code for "Sync Expansions on Staging Broadcast"=========
          if (Array.isArray(payload.active_expansions)) {
            if (!roomObj.public_board_state || typeof roomObj.public_board_state !== "object" || Array.isArray(roomObj.public_board_state)) {
              roomObj.public_board_state = {};
            }
            roomObj.active_expansions = payload.active_expansions.slice();
            roomObj.public_board_state.__active_expansions = payload.active_expansions.slice();
            syncStagingExpansionsUI(roomObj);
          }
          //=========This code for "Sync Expansions on Staging Broadcast"=========
          if (payload.max_seats) roomObj.max_seats = payload.max_seats;
          const countSelect = document.getElementById("dga_staging_player_count_select");
          if (countSelect && payload.max_seats) countSelect.value = payload.max_seats;
          renderStagingSeats();
        },
        onMatchLaunched: function (payload) {
          if (isHost() || dgaStagingClosing || dgaActiveRoom !== roomObj || !payload ||
              String(payload.room_code) !== String(roomObj.room_code) ||
              (payload.room_id && payload.room_id !== roomObj.room_id)) return;
          if (Array.isArray(payload.seats_config)) dgaActiveRoom.seats_config = payload.seats_config;
          //=========This code for "Sync Expansions on Match Launch Broadcast"=========
          if (Array.isArray(payload.active_expansions)) {
            if (!dgaActiveRoom.public_board_state || typeof dgaActiveRoom.public_board_state !== "object" || Array.isArray(dgaActiveRoom.public_board_state)) {
              dgaActiveRoom.public_board_state = {};
            }
            dgaActiveRoom.active_expansions = payload.active_expansions.slice();
            dgaActiveRoom.public_board_state.__active_expansions = payload.active_expansions.slice();
          }
          //=========This code for "Sync Expansions on Match Launch Broadcast"=========
          if (payload.max_seats) dgaActiveRoom.max_seats = payload.max_seats;
          dgaActiveRoom.room_status = "playing";
          const room = dgaActiveRoom;
          const game = dgaActiveGameMeta;
          closeStagingRoom(true);
          window.DGA_Loader.launchGame(game, room);
        },
        onRoomTerminated: function (payload) {
          if (isHost() || dgaActiveRoom !== roomObj || dgaStagingClosing) return;
          if (window.DGA_Rooms) window.DGA_Rooms.handleRemoteRoomTerminated(payload);
        }
      });
    }

    const modal = document.getElementById("dga_staging_room_modal");
    const titleEl = document.getElementById("dga_staging_game_title");
    const codeEl = document.getElementById("dga_staging_room_code_badge");
    const inviteInput = document.getElementById("dga_staging_invite_url");

    if (titleEl) {
      const lang = window.DGA_I18n ? window.DGA_I18n.getLanguage() : "en";
      titleEl.textContent = (lang === "ar" ? gameMeta.title_ar : gameMeta.title_en) + " - " + (lang === "ar" ? "غرفة الانتظار" : "Staging & Pre-Game");
    }
    if (codeEl) codeEl.textContent = (window.DGA_I18n?.translate("room") || "ROOM") + ": " + roomObj.room_code;
    if (inviteInput) {
      inviteInput.value = window.location.origin + window.location.pathname + "?room=" + roomObj.room_code;
    }

    const countSelect = document.getElementById("dga_staging_player_count_select");
    if (countSelect) {
      countSelect.innerHTML = "";
      const minP = Math.max(1, gameMeta.min_players || 1);
      const maxP = Math.min(20, Math.max(minP, gameMeta.max_players || 4));
      const targetSeats = roomObj.max_seats || (Array.isArray(roomObj.seats_config) && roomObj.seats_config.length > 0 ? roomObj.seats_config.length : maxP);
      for (let p = minP; p <= maxP; p++) {
        const opt = document.createElement("option");
        opt.value = p;
        opt.textContent = p + " Players";
        if (p === targetSeats) opt.selected = true;
        countSelect.appendChild(opt);
      }
    }

    const launchTableBtn = document.getElementById("dga_btn_staging_launch_table");
    if (launchTableBtn) {
      if (isHost()) launchTableBtn.classList.remove("dga_hidden");
      else launchTableBtn.classList.add("dga_hidden");
    }
    if (countSelect) {
      countSelect.disabled = !isHost();
    }

    renderStagingSeats();
    //=========This code for "Load Published Expansions on Staging Open"=========
    loadAndRenderStagingExpansions(gameMeta, roomObj);
    //=========This code for "Load Published Expansions on Staging Open"=========
    if (modal) modal.classList.remove("dga_hidden");
  }

  async function closeStagingRoom(keepRoomAlive) {
    const room = dgaActiveRoom;
    if (!keepRoomAlive && (dgaStagingClosing || room?.room_status === "playing")) return;
    clearAllDisconnectTimers();
    dgaStagingClosing = true;
    const profile = window.DGA_Supabase && window.DGA_Supabase.getCurrentProfile();
    const isHost = room && profile && room.host_user_id === profile.id;
    if (!keepRoomAlive && room && room.room_status === "waiting" && isHost) {
      await dgaStagingWrites;
      if (!await purgeRoomFromSupabase(room.room_id, room.host_user_id)) {
        dgaStagingClosing = false;
        showRoomWriteFailure();
        return;
      }
      if (window.DGA_Supabase) {
        await window.DGA_Supabase.broadcastRoomEvent("dga_room_terminated", { room_code: room.room_code });
      }
    } else if (!keepRoomAlive && room?.room_status === "waiting" && profile) {
      await sendStagingPresence(room, profile, "leave");
    }
    if (!keepRoomAlive && isHost) stopHostHeartbeat();
    const modal = document.getElementById("dga_staging_room_modal");
    //=========This code for "Clean Up Staging Expansions Panel on Close"=========
    document.getElementById("dga_staging_expansions_panel")?.remove();
    //=========This code for "Clean Up Staging Expansions Panel on Close"=========
    if (modal) modal.classList.add("dga_hidden");
    dgaActiveRoom = null;
    dgaActiveGameMeta = null;
    dgaStagedSnapshot = null;
    dgaStagingClosing = false;
    if (!keepRoomAlive && window.DGA_Supabase) window.DGA_Supabase.clearRoomSession();
    if (!keepRoomAlive && window.DGA_Lobby) await window.DGA_Lobby.loadCatalogAndRoomsFromServer();
  }

  //=========This code for "Ensure Valid Per-Seat Color Helper"=========
  function ensureSeatColors(roomObj) {
    if (!Array.isArray(roomObj?.seats_config)) return;
    roomObj.seats_config.forEach(function (seat) {
      if (!isValidHexColor(seat.seat_color)) {
        seat.seat_color = getDefaultSeatColor(seat.seat_index);
      } else {
        seat.seat_color = seat.seat_color.trim();
      }
    });
  }
  //=========This code for "Ensure Valid Per-Seat Color Helper"=========

  function adjustStagingSeatsToCount(roomObj, targetCount) {
    ensureSeatColors(roomObj);
    if (!Array.isArray(roomObj.seats_config)) roomObj.seats_config = [];
    if (roomObj.seats_config.length > targetCount) {
      roomObj.seats_config = roomObj.seats_config.slice(0, targetCount);
    } else {
      while (roomObj.seats_config.length < targetCount) {
        const nextIdx = roomObj.seats_config.length + 1;
        roomObj.seats_config.push({

          seat_index: nextIdx,
          user_id: null,
          display_name: "Seat " + nextIdx,
          //=========This code for "Default Seat Color on Seat Creation"=========
          seat_color: getDefaultSeatColor(nextIdx),
          //=========This code for "Default Seat Color on Seat Creation"=========
          seat_type: "waiting_friend",
          is_host: false
        });
      }
    }
  }

  function sendStagingPresence(room, profile, action) {
    return window.DGA_Supabase?.broadcastRoomEvent("dga_staging_presence", {
      action: action,
      room_id: room.room_id,
      user_id: profile.id,
      display_name: profile.dga_username,
      is_authenticated: profile.account_role !== "guest"
    });
  }

  function handleStagingPresence(room, payload) {
    const host = window.DGA_Supabase?.getCurrentProfile();
    if (dgaStagingClosing || room.room_status !== "waiting" || host?.id !== room.host_user_id ||
        payload?.room_id !== room.room_id || !isValidUuid(payload.user_id) ||
        payload.user_id === room.host_user_id || !Array.isArray(room.seats_config)) return;

    const assigned = room.seats_config.find((seat) => seat.user_id === payload.user_id);
    if (payload.action === "join") {
      const available = room.seats_config.find((seat) => seat.seat_type === "waiting_friend" && !seat.user_id);
      if (!assigned && available) {
        const name = typeof payload.display_name === "string" ? payload.display_name.trim().slice(0, 80) : "";
        const isGuest = /^00000000-0000-4000-8000-/i.test(payload.user_id);
        Object.assign(available, {
          seat_type: "human",
          user_id: payload.user_id,
          display_name: name || "Player",
          is_authenticated: !isGuest && payload.is_authenticated === true
        });
        publishStagingSeats(room);
      } else {
        dgaStagingWrites.then(() => {
          if (dgaActiveRoom === room && !dgaStagingClosing && room.room_status === "waiting") {
            return sendStagingSeats(room);
          }
        }).catch((error) => console.warn("[DGA_Rooms] Could not send the staging seats:", error));
      }
    } else if (payload.action === "leave" && assigned && !assigned.is_host) {
      Object.assign(assigned, {
        seat_type: "waiting_friend", user_id: null,
        display_name: "Seat " + assigned.seat_index, is_authenticated: false
      });
      publishStagingSeats(room);
    }
  }

  function sendStagingSeats(room) {
    return window.DGA_Supabase?.broadcastRoomEvent("dga_seats_updated", {
      room_id: room.room_id, max_seats: room.max_seats, seats_config: room.seats_config,
      //=========This code for "Include Active Expansions in Staging Broadcast"=========
      active_expansions: getRoomActiveExpansions(room)
      //=========This code for "Include Active Expansions in Staging Broadcast"=========
    });
  }

  function publishStagingSeats(room) {
    renderStagingSeats();
    //=========This code for "Include Active Expansions in Staging Publish Snapshot"=========
    const activeExpansions = getRoomActiveExpansions(room);
    const nextPublicBoardState = (room.public_board_state && typeof room.public_board_state === "object" && !Array.isArray(room.public_board_state))
      ? { ...room.public_board_state, __active_expansions: activeExpansions }
      : { __active_expansions: activeExpansions };
    const snapshot = { ...room, active_expansions: activeExpansions, public_board_state: nextPublicBoardState, seats_config: room.seats_config.map((seat) => ({ ...seat })) };
    //=========This code for "Include Active Expansions in Staging Publish Snapshot"=========
    dgaStagingWrites = dgaStagingWrites.then(async function () {
      const saved = await persistRoomToSupabase(snapshot);
      if (saved && dgaActiveRoom === room && !dgaStagingClosing && room.room_status === "waiting") {
        await sendStagingSeats(snapshot);
      }
    }).catch((error) => console.warn("[DGA_Rooms] Staging update failed:", error));
  }

  function resizeStagingRoom(targetCount) {
    const room = dgaActiveRoom;
    const profile = window.DGA_Supabase?.getCurrentProfile();
    if (!room || dgaStagingClosing || room.room_status !== "waiting" || profile?.id !== room.host_user_id) return;
    if (room.seats_config.slice(targetCount).some((seat) => seat.seat_type === "human" && seat.user_id)) {
      document.getElementById("dga_staging_player_count_select").value = room.max_seats;
      return;
    }
    room.max_seats = targetCount;
    adjustStagingSeatsToCount(room, targetCount);
    publishStagingSeats(room);
  }

//=========This code for "Staging Seats Configuration with Account Authentication Tracking"=========
  function initStagingSeatsConfig(roomObj, gameMeta) {
    const maxSeats = roomObj.max_seats || gameMeta.max_players || 4;
    const currentProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : { id: "00000000-0000-0000-0000-000000000001", dga_username: "Host" };
    const isHostAuth = currentProfile && currentProfile.account_role !== "guest";

    if (!Array.isArray(roomObj.seats_config) || roomObj.seats_config.length === 0) {
      roomObj.seats_config = [];
      for (let i = 1; i <= maxSeats; i++) {
        if (i === 1) {
          roomObj.seats_config.push({

            seat_index: 1,
            user_id: currentProfile.id,
            display_name: currentProfile.dga_username || "Host",
            //=========This code for "Default Seat Color on Host Init"=========
            seat_color: getDefaultSeatColor(1),
            //=========This code for "Default Seat Color on Host Init"=========
            seat_type: "human",
            is_host: true,
            is_authenticated: isHostAuth
          });
        } else {
          roomObj.seats_config.push({

            seat_index: i,
            user_id: null,
            display_name: "Seat " + i,
            //=========This code for "Default Seat Color on Seat Init"=========
            seat_color: getDefaultSeatColor(i),
            //=========This code for "Default Seat Color on Seat Init"=========
            seat_type: "waiting_friend",
            is_host: false,
            is_authenticated: false
          });
        }
      }
    } else {
      if (roomObj.seats_config.length !== maxSeats) {
        adjustStagingSeatsToCount(roomObj, maxSeats);
      }
      //=========This code for "Ensure Valid Per-Seat Color on Staging Init"=========
      ensureSeatColors(roomObj);
      //=========This code for "Ensure Valid Per-Seat Color on Staging Init"=========

    }
  }

  function renderStagingSeats() {
    const listEl = document.getElementById("dga_staging_seats_list");
    if (!listEl || !dgaActiveRoom) return;
    listEl.innerHTML = "";

    (dgaActiveRoom.seats_config || []).forEach(function (seat) {
      const card = document.createElement("div");
      card.id = "dga_staging_seat_" + seat.seat_index;
      card.className = "dga_staging_seat_card" + (seat.seat_type === "bot" ? " seat_bot" : (seat.seat_type === "human" ? " seat_occupied" : ""));

      const profile = window.DGA_Supabase && window.DGA_Supabase.getCurrentProfile();
      let roleLabel = seat.is_host
        ? (profile && profile.id === seat.user_id ? "Host (You)" : "Host")
        : (seat.seat_type === "bot" ? "🤖 AI Bot" : seat.seat_type === "human" ? "Player" : "👥 Waiting for Friend");
      let actionBtnHtml = "";

      if (!seat.is_host && seat.seat_type !== "human" && profile && dgaActiveRoom.host_user_id === profile.id) {
        if (seat.seat_type === "bot") {
          actionBtnHtml = '<button class="dga_btn dga_btn_secondary dga_btn_seat_toggle" data-seat-idx="' + seat.seat_index + '">Switch to 👤 Friend</button>';
        } else {
          actionBtnHtml = '<button class="dga_btn dga_btn_secondary dga_btn_seat_toggle" data-seat-idx="' + seat.seat_index + '">Switch to 🤖 AI Bot</button>';
        }
      }

      //=========This code for "Per-Seat Color Swatch in Staging Seat Card"=========
      const isHostUser = Boolean(!dgaActiveRoom.host_user_id || (profile && dgaActiveRoom.host_user_id === profile.id));
      const seatColor = isValidHexColor(seat.seat_color) ? seat.seat_color.trim() : getDefaultSeatColor(seat.seat_index);
      const colorDisabledAttr = (!isHostUser || dgaActiveRoom.room_status !== "waiting") ? " disabled" : "";
      const ar = window.DGA_I18n?.getLanguage() === "ar";
      const colorTitle = ar ? "لون اللاعب" : "Player Color";

      card.innerHTML =
        '<div class="dga_staging_seat_top">' +
          '<input type="color" class="dga_staging_seat_color_input" title="' + colorTitle + '" style="width:26px;height:22px;padding:0;border:1px solid rgba(255,255,255,0.22);border-radius:4px;background:transparent;cursor:pointer;flex-shrink:0;"' + colorDisabledAttr + ' />' +
          '<span class="dga_staging_seat_name"></span>' +
          '<span class="dga_staging_seat_role">' + roleLabel + '</span>' +
        '</div>' +
        (actionBtnHtml ? '<div class="dga_staging_seat_actions">' + actionBtnHtml + '</div>' : '');
      card.querySelector(".dga_staging_seat_name").textContent = "Seat " + seat.seat_index + ": " + seat.display_name;

      const colorInput = card.querySelector(".dga_staging_seat_color_input");
      if (colorInput) {
        colorInput.value = seatColor;
        colorInput.addEventListener("change", function () {
          if (dgaStagingClosing || dgaActiveRoom?.room_status !== "waiting" || !isHostUser) return;
          seat.seat_color = isValidHexColor(colorInput.value) ? colorInput.value.trim() : getDefaultSeatColor(seat.seat_index);
          publishStagingSeats(dgaActiveRoom);
        });
      }
      //=========This code for "Per-Seat Color Swatch in Staging Seat Card"=========

      const toggleBtn = card.querySelector(".dga_btn_seat_toggle");
      if (toggleBtn) {
        toggleBtn.addEventListener("click", function () {
          if (dgaStagingClosing || dgaActiveRoom?.room_status !== "waiting") return;
          seat.seat_type = seat.seat_type === "bot" ? "waiting_friend" : "bot";
          seat.display_name = seat.seat_type === "bot" ? ("Bot " + seat.seat_index) : ("Seat " + seat.seat_index);
          publishStagingSeats(dgaActiveRoom);
        });
      }

      listEl.appendChild(card);
      paintDisconnectedSeat(seat.seat_index);
    });
  }

  async function launchStagedRoomToTable() {
    if (!dgaActiveRoom || !dgaActiveGameMeta || dgaStagingClosing || dgaActiveRoom.room_status !== "waiting") return;
    window.DGA_TableFeatures?.unlockAudio();
    const profile = window.DGA_Supabase && window.DGA_Supabase.getCurrentProfile();
    if (!profile || profile.id !== dgaActiveRoom.host_user_id) return;
    const roomToLaunch = dgaActiveRoom;
    const gameToLaunch = dgaActiveGameMeta;
    roomToLaunch.room_status = "playing";
    //=========This code for "Sync Active Expansions Before Match Launch"=========
    const launchExpansions = getRoomActiveExpansions(roomToLaunch);
    if (!roomToLaunch.public_board_state || typeof roomToLaunch.public_board_state !== "object" || Array.isArray(roomToLaunch.public_board_state)) {
      roomToLaunch.public_board_state = {};
    }
    roomToLaunch.active_expansions = launchExpansions;
    roomToLaunch.public_board_state.__active_expansions = launchExpansions.slice();
    //=========This code for "Sync Active Expansions Before Match Launch"=========
    await dgaStagingWrites;
    if (!await persistRoomToSupabase(roomToLaunch)) {
      roomToLaunch.room_status = "waiting";
      alert("Could not save the room. Please try launching again.");
      return;
    }
    if (window.DGA_Supabase) await window.DGA_Supabase.broadcastRoomEvent("dga_match_launched", {
      room_id: roomToLaunch.room_id, room_code: roomToLaunch.room_code,
      max_seats: roomToLaunch.max_seats, seats_config: roomToLaunch.seats_config,
      //=========This code for "Include Active Expansions in Match Launched Event"=========
      active_expansions: launchExpansions
      //=========This code for "Include Active Expansions in Match Launched Event"=========
    });
    await closeStagingRoom(true);

    startHostHeartbeat(roomToLaunch);

    if (window.DGA_Loader) {
      window.DGA_Loader.launchGame(gameToLaunch, roomToLaunch);
    }
  }

  //=========This code for "Single-DOM Mobile Seat Roster"=========
  function initMobileRoster() {
    if (dgaMobileRosterInitialized) return;
    const perimeter = document.getElementById("dga_seats_perimeter");
    const mobileHome = document.getElementById("dga_mobile_roster_home");
    const trigger = document.getElementById("dga_mobile_roster_trigger");
    const sheet = document.getElementById("dga_mobile_roster_sheet");
    const pin = document.getElementById("dga_mobile_roster_pin");
    if (!perimeter || !mobileHome || !trigger || !sheet || !pin) return;
    dgaMobileRosterInitialized = true;
    let pinned = false;
    let closeTimer = null;
    let openFrame = null;
    //=========This code for "Animated Mobile Roster Visibility"=========
    const setOpen = (open, immediate = false) => {
      if (closeTimer !== null) clearTimeout(closeTimer);
      if (openFrame !== null) cancelAnimationFrame(openFrame);
      closeTimer = null;
      openFrame = null;
      trigger.setAttribute("aria-expanded", String(open));
      trigger.classList.toggle("dga_bubble_active", open);
      sheet.setAttribute("aria-hidden", String(!open));
      sheet.inert = !open;
      if (open) {
        sheet.classList.remove("dga_hidden");
        window.DGA_Utilities?.floatingHud.open("roster");
        void sheet.offsetWidth;
        openFrame = requestAnimationFrame(() => {
          openFrame = null;
          sheet.classList.add("dga_roster_open");
        });
      } else {
        sheet.classList.remove("dga_roster_open");
        if (immediate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          sheet.classList.add("dga_hidden");
        } else {
          closeTimer = setTimeout(() => {
            sheet.classList.add("dga_hidden");
            closeTimer = null;
          }, 220);
        }
      }
    };
    if (perimeter.parentElement !== mobileHome) mobileHome.appendChild(perimeter);
    window.DGA_Utilities?.floatingHud.register("roster", { trigger, mover: trigger, panel: sheet,
      isOpen: () => trigger.getAttribute("aria-expanded") === "true", isPinned: () => pinned,
      close: () => setOpen(false) });
    sheet.setAttribute("aria-hidden", "true");
    sheet.inert = true;
    trigger.addEventListener("click", () => setOpen(trigger.getAttribute("aria-expanded") !== "true"));
    pin.addEventListener("click", () => {
      pinned = !pinned;
      pin.setAttribute("aria-pressed", String(pinned));
    });
    document.addEventListener("pointerdown", (event) => {
      if (!pinned && trigger.getAttribute("aria-expanded") === "true" &&
          !sheet.contains(event.target) && !trigger.contains(event.target)) setOpen(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && trigger.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        trigger.focus();
      }
    });
  }

  function updateMobileRosterCount(maxSeats, seatsConfig) {
    const trigger = document.getElementById("dga_mobile_roster_trigger");
    const sheet = document.getElementById("dga_mobile_roster_sheet");
    const pin = document.getElementById("dga_mobile_roster_pin");
    const title = document.getElementById("dga_mobile_roster_title");
    const ar = window.DGA_I18n?.getLanguage() === "ar";
    const seats = Array.isArray(seatsConfig) ? seatsConfig : [];
    const count = seats.filter((seat) => seat.seat_type === "human" && seat.user_id).length;
    const total = Number(maxSeats) || seats.length || 0;
    if (trigger) {
      trigger.textContent = "👥 [" + count + "/" + total + "]";
      trigger.setAttribute("aria-label", (ar ? "قائمة اللاعبين " : "Player roster ") + count + "/" + total);
    }
    if (sheet) sheet.setAttribute("aria-label", ar ? "قائمة اللاعبين" : "Player roster");
    if (pin) pin.setAttribute("aria-label", ar ? "تثبيت قائمة اللاعبين" : "Pin player roster");
    if (title) title.textContent = ar ? "اللاعبون" : "Players";
  }
  //=========This code for "Single-DOM Mobile Seat Roster"=========

  //=========This code for "Perimeter Seats Rendering and Dynamic Role Indicators"=========
  function renderPerimeterSeats(maxSeats, seatsConfig) {
    //=========This code for "Refresh spatial seat anchors"=========
    window.DGA_TableSeatAnchors?.renderSeatAnchors(maxSeats, seatsConfig);
    //=========This code for "Refresh spatial seat anchors"=========
    const perimeter = document.getElementById("dga_seats_perimeter");
    if (!perimeter) return;
    initMobileRoster();
    updateMobileRosterCount(maxSeats, seatsConfig);
    perimeter.innerHTML = "";
    const tr = (key, fallback) => window.DGA_I18n?.translate(key) || fallback;

    const activeRoom = (window.DGA_Loader && typeof window.DGA_Loader.getCurrentRoom === "function") ? window.DGA_Loader.getCurrentRoom() : dgaActiveRoom;
    dgaDisconnectedSeats.forEach((entry, index) => {
      if (!(seatsConfig || []).some((seat) => Number(seat.seat_index) === index && seat.seat_type === "human" && seat.user_id === entry.userId)) {
        clearInterval(entry.interval);
        dgaDisconnectedSeats.delete(index);
      }
    });

    if (Array.isArray(seatsConfig) && seatsConfig.length > 0) {
      const curProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : null;
      const curUserId = curProfile ? curProfile.id : null;
      const isHostUser = !activeRoom || !activeRoom.host_user_id || (curUserId && curUserId === activeRoom.host_user_id);

      seatsConfig.forEach(function (seat) {
        const badge = document.createElement("div");
        badge.className = "dga_seat_badge" + (seat.is_host ? " dga_seat_active_turn" : "");
        badge.id = "dga_seat_badge_" + seat.seat_index;

        const isThisMySeat = (curUserId && seat.user_id === curUserId) || (seat.is_host && isHostUser);
        let subText = "(" + tr("seat_player", "Player") + ")";
        let actionBadge = "";

        if (seat.is_host) {
          subText = "(" + (isThisMySeat ? tr("seat_host_you", "Host - You") : tr("seat_host", "Host")) + ")";
        } else if (isThisMySeat) {
          subText = "(" + tr("seat_you", "You") + ")";
        } else if (seat.seat_type === "bot") {
          subText = "(" + tr("seat_bot", "AI Bot") + ")";
        } else if (seat.seat_type === "waiting_friend") {
          subText = "(" + tr("seat_waiting", "Waiting") + ")";
        }

        if (!isThisMySeat && seat.seat_type === "waiting_friend") {
          actionBadge = ' <span class="dga_seat_claim_hint">🙋 ' + tr("seat_take", "Take Seat") + '</span>';
        }

        badge.innerHTML =
          "<span></span>" +
          '<span style="color:#d4a359;">' + subText + "</span>" + actionBadge;
        badge.firstElementChild.textContent = tr("seat_label", "Seat") + " " + seat.seat_index + ": " + (seat.display_name || (tr("seat_label", "Seat") + " " + seat.seat_index));

        badge.addEventListener("click", function () {
          handleSeatBadgeClick(seat);
        });
        badge.setAttribute("role", "button");
        badge.tabIndex = 0;
        badge.addEventListener("keydown", function (event) {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            handleSeatBadgeClick(seat);
          }
        });

        perimeter.appendChild(badge);
        paintDisconnectedSeat(seat.seat_index);
      });
      window.DGA_TableFeatures?.seatsChanged();
      return;
    }

    const total = Math.min(20, Math.max(1, maxSeats || 4));
    for (let i = 1; i <= total; i++) {
      const badge = document.createElement("div");
      badge.className = "dga_seat_badge" + (i === 1 ? " dga_seat_active_turn" : "");
      badge.id = "dga_seat_badge_" + i;
      badge.innerHTML =
        "<span>" + tr("seat_label", "Seat") + " " + i + "</span>" +
        '<span style="color:#d4a359;">(' + (i === 1 ? tr("seat_you", "You") : tr("seat_bot", "AI Bot") + "/" + tr("seat_player", "Player")) + ")</span>";
      perimeter.appendChild(badge);
    }
    window.DGA_TableFeatures?.seatsChanged();
  }

  //=========This code for "Interactive Seat Badge Click, Leave and Switch Dispatchers"=========
  function handleSeatBadgeClick(seat) {
    if (!seat) return;
    const activeRoom = (window.DGA_Loader && typeof window.DGA_Loader.getCurrentRoom === "function") ? window.DGA_Loader.getCurrentRoom() : dgaActiveRoom;
    const currentProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : { id: "00000000-0000-0000-0000-000000000001", dga_username: "Guest" };
    const isHost = !activeRoom || !activeRoom.host_user_id || (currentProfile && currentProfile.id === activeRoom.host_user_id);

    if (isHost) {
      if (seat.is_host) return;
      openSeatReassignModal(seat);
    } else {
      const mySeat = (activeRoom && Array.isArray(activeRoom.seats_config))
        ? activeRoom.seats_config.find(function (s) { return s.user_id === currentProfile.id; })
        : null;

      // Seated player clicks their own seat -> Option to Leave Seat & Spectate
      if (mySeat && mySeat.seat_index === seat.seat_index) {
        confirmLeaveSeat(seat);
        return;
      }

      // Spectator or player requests to take or switch to an open/bot seat
      if (seat.seat_type === "waiting_friend") {
        const ar = window.DGA_I18n?.getLanguage() === "ar";
        const seatType = seat.seat_type === "bot" ? (ar ? "آلي" : "AI Bot") : (ar ? "متاح" : "Open");
        const confirmMsg = ar
          ? (mySeat ? `هل تريد طلب الانتقال من المقعد ${mySeat.seat_index} إلى المقعد ${seat.seat_index} (${seatType})؟` : `هل تريد طلب الانضمام إلى المقعد ${seat.seat_index} (${seatType})؟`)
          : (mySeat ? `Request to switch from Seat ${mySeat.seat_index} to Seat ${seat.seat_index} (${seatType})?` : `Request to join the match at Seat ${seat.seat_index} (${seatType})?`);

//=========This code for "Seat Request Dispatch with Requester Authentication Status"=========
        window.DGA_Utilities?.showCustomDialog({
          icon: "🙋", title: ar ? "طلب مقعد" : "Request Seat", message: confirmMsg,
          confirmText: ar ? "إرسال الطلب" : "Send Request", cancelText: ar ? "إلغاء" : "Cancel",
          onConfirm: () => {
          if (window.DGA_Loader?.getCurrentRoom() !== activeRoom ||
              !activeRoom.seats_config?.some((item) => item.seat_index === seat.seat_index &&
                item.seat_type === "waiting_friend")) return;
          const isAuth = currentProfile && currentProfile.account_role !== "guest";
          const reqPayload = {
            requester_id: currentProfile.id,
            requester_name: currentProfile.dga_username || "Guest",
            target_seat_index: seat.seat_index,
            current_seat_index: mySeat ? mySeat.seat_index : null,
            is_authenticated: isAuth
          };

          if (window.DGA_Supabase) {
            window.DGA_Supabase.broadcastRoomEvent("dga_seat_request", reqPayload);
            window.DGA_Supabase.broadcastRoomEvent("dga_chat_msg", {
              sender: "Referee",
              text: "🙋 " + reqPayload.requester_name + " requested to take Seat " + seat.seat_index + " (awaiting Host approval).",
              is_log: true,
              is_whisper: false
            });
          }

          if (window.DGA_Utilities) {
            const roleDesc = mySeat ? ("Seat " + mySeat.seat_index) : "Spectator";
            window.DGA_Utilities.pushActionLog({
              en: "🙋 " + reqPayload.requester_name + " (" + roleDesc + ") requested to take Seat " + seat.seat_index + ".",
              ar: "🙋 طلب " + reqPayload.requester_name + " الانتقال إلى المقعد " + seat.seat_index + "."
            });
          }

          }
        });
      }
    }
  }

  //=========This code for "Seated Player Standing Up to Spectator Mode"=========
  function confirmLeaveSeat(seat) {
    const room = window.DGA_Loader?.getCurrentRoom();
    const userId = window.DGA_Supabase?.getCurrentProfile()?.id;
    const ar = window.DGA_I18n?.getLanguage() === "ar";
    window.DGA_Utilities?.showCustomDialog({
      icon: "🪑", title: ar ? "مغادرة المقعد؟" : "Leave Seat?",
      message: ar ? "هل تريد مغادرة المقعد والعودة إلى وضع المشاهدة؟ سيصبح المقعد متاحاً للآخرين." : "Are you sure you want to stand up and return to Spectator mode? Your seat will become available for others.",
      confirmText: ar ? "مغادرة المقعد" : "Leave Seat", cancelText: ar ? "البقاء" : "Stay Seated",
      onConfirm: () => {
        const current = window.DGA_Loader?.getCurrentRoom();
        const ownSeat = current?.seats_config?.find((item) => item.seat_index === seat.seat_index && item.user_id === userId);
        if (current === room && ownSeat && current.host_user_id !== userId) leaveSeatToSpectator(ownSeat);
      }
    });
  }

  async function leaveSeatToSpectator(seat) {
    const activeRoom = (window.DGA_Loader && typeof window.DGA_Loader.getCurrentRoom === "function") ? window.DGA_Loader.getCurrentRoom() : dgaActiveRoom;
    if (!activeRoom || !seat) return;

    const formerName = seat.display_name;
    if (!await saveSeatRelease(activeRoom, seat)) return;

    renderPerimeterSeats(activeRoom.max_seats, activeRoom.seats_config);

    if (window.DGA_Supabase) {
      window.DGA_Supabase.broadcastRoomEvent("dga_seats_updated", {
        seats_config: activeRoom.seats_config
      });
      window.DGA_Supabase.broadcastRoomEvent("dga_chat_msg", {
        sender: "Referee",
        text: "🚶 " + formerName + " vacated Seat " + seat.seat_index + " and is now spectating.",
        is_log: true,
        is_whisper: false
      });
    }

    if (window.DGA_TableViewport) {
      window.DGA_TableViewport.renderPlayerHandDrawer();
    }
  }

  //=========This code for "Host Seat Reassignment Modal, Conversion and Eviction"=========
  function openSeatReassignModal(seat) {
    const modal = document.getElementById("dga_seat_reassign_modal");
    const label = document.getElementById("dga_seat_reassign_label");
    const actions = document.getElementById("dga_seat_reassign_actions");
    if (!modal || !label || !actions) return;

    const currentRole = seat.seat_type === "bot" ? "🤖 AI Bot" : (seat.seat_type === "human" ? "👤 " + (seat.display_name || "Player") : "👥 Waiting for Friend");
    label.innerHTML = "<strong></strong><span></span><br><span style='font-size:0.78rem;color:#d4a359;'></span>";
    const [seatTitle, seatName, , role] = label.children;
    seatTitle.textContent = "Seat " + seat.seat_index + ": ";
    seatName.textContent = seat.display_name || ("Seat " + seat.seat_index);
    role.textContent = "Current: " + currentRole;
    actions.innerHTML = "";

    if (seat.seat_type === "bot") {
      const btnOpen = document.createElement("button");
      btnOpen.className = "dga_btn dga_btn_secondary";
      btnOpen.textContent = "👥 Switch to Waiting for Friend";
      btnOpen.addEventListener("click", function () {
        applySeatChange({ ...releaseSeat(seat), is_host: false });
        closeSeatReassignModal();
      });
      actions.appendChild(btnOpen);
    } else if (seat.seat_type === "human") {
      const btnEvict = document.createElement("button");
      btnEvict.className = "dga_btn dga_btn_danger";
      btnEvict.textContent = "🚫 Evict Player to Spectator";
      btnEvict.addEventListener("click", function () {
        if (confirm("Evict " + seat.display_name + " to Spectator mode?")) {
          leaveSeatToSpectator(seat);
          closeSeatReassignModal();
        }
      });
      actions.appendChild(btnEvict);

      const btnBot = document.createElement("button");
      btnBot.className = "dga_btn dga_btn_secondary";
      btnBot.textContent = "🤖 Replace with AI Bot";
      btnBot.addEventListener("click", function () {
        applySeatChange({ ...releaseSeat(seat), seat_type: "bot", display_name: "Bot " + seat.seat_index, is_host: false });
        closeSeatReassignModal();
      });
      actions.appendChild(btnBot);
    } else {
      const btnBot = document.createElement("button");
      btnBot.className = "dga_btn dga_btn_secondary";
      btnBot.textContent = "🤖 Switch to AI Bot";
      btnBot.addEventListener("click", function () {
        applySeatChange({ ...releaseSeat(seat), seat_type: "bot", display_name: "Bot " + seat.seat_index, is_host: false });
        closeSeatReassignModal();
      });
      actions.appendChild(btnBot);
    }

    const room = window.DGA_Loader?.getCurrentRoom();
    const profile = window.DGA_Supabase?.getCurrentProfile();
    const ar = window.DGA_I18n?.getLanguage() === "ar";
    const roster = new Map();
    for (const person of window.DGA_Supabase?.getActivePresenceUsers?.() || []) {
      if (person.userId && !roster.has(person.userId)) roster.set(person.userId, person);
    }
    const select = document.createElement("select");
    select.id = "dga_select_reassign_user";
    select.className = "dga_select_field";
    select.add(new Option(ar ? "-- اختر لاعباً أو مشاهداً --" : "-- Select Player / Spectator --", ""));
    for (const person of roster.values()) {
      const currentSeat = room?.seats_config?.find((item) => item.user_id === person.userId);
      const role = currentSeat ? (ar ? "المقعد " : "Seat ") + currentSeat.seat_index : (ar ? "مشاهد" : "Spectator");
      select.add(new Option((person.username || "Guest") + " (" + role + ")", person.userId));
    }
    actions.appendChild(select);
    const assignRow = document.createElement("div");
    assignRow.className = "dga_seat_modal_actions";
    const btnTake = document.createElement("button");
    btnTake.type = "button";
    btnTake.id = "dga_btn_seat_host_take";
    btnTake.className = "dga_btn dga_btn_secondary";
    btnTake.textContent = ar ? "🪑 اجلس هنا" : "🪑 Take Seat";
    btnTake.hidden = !profile || room?.host_user_id !== profile.id || seat.user_id === profile.id;
    btnTake.addEventListener("click", () => {
      assignParticipantToSeat(seat.seat_index, { userId: profile.id, username: profile.dga_username, isAuthenticated: true });
      closeSeatReassignModal();
    });
    const btnAssign = document.createElement("button");
    btnAssign.type = "button";
    btnAssign.id = "dga_btn_apply_seat_assign";
    btnAssign.className = "dga_btn dga_btn_primary";
    btnAssign.textContent = ar ? "👤 تعيين" : "👤 Assign";

    btnAssign.addEventListener("click", function () {
      const person = roster.get(select.value);
      if (person && (window.DGA_Supabase?.getActivePresenceUsers?.() || []).some((entry) => entry.userId === person.userId)) {
        assignParticipantToSeat(seat.seat_index, person);
        closeSeatReassignModal();
      }
    });

    assignRow.appendChild(btnTake);
    assignRow.appendChild(btnAssign);
    actions.appendChild(assignRow);

    const closeBtn = document.getElementById("dga_btn_close_seat_reassign");
    if (closeBtn) {
      closeBtn.onclick = function (e) {
        e.stopPropagation();
        closeSeatReassignModal();
      };
    }
    modal.onclick = function (e) {
      if (e.target === modal) {
        closeSeatReassignModal();
      }
    };

    modal.classList.remove("dga_hidden");
  }

  function closeSeatReassignModal() {
    const modal = document.getElementById("dga_seat_reassign_modal");
    //=========This code for "Clean Up Staging Expansions Panel on Close"=========
    document.getElementById("dga_staging_expansions_panel")?.remove();
    //=========This code for "Clean Up Staging Expansions Panel on Close"=========
    if (modal) modal.classList.add("dga_hidden");
  }

  async function saveSeatChanges(room, nextSeats) {
    const supabase = window.DGA_Supabase;
    const profile = supabase?.getCurrentProfile();
    const count = nextSeats.filter((item) => item.seat_type === "human" && item.user_id).length;
    if (supabase && !supabase.isOfflineDemo()) {
      if (!profile?.id || room.host_user_id !== profile.id || !supabase.getClient()) return false;
      const { data, error } = await supabase.getClient().from("dga_rooms")
        .update({ seats_config: nextSeats, current_player_count: count })
        .eq("room_id", room.room_id).eq("host_user_id", profile.id)
        .eq("seats_config", JSON.stringify(room.seats_config)).select("seats_config,current_player_count").maybeSingle();
      if (error || !data) {
        const latest = await supabase.getClient().from("dga_rooms").select("seats_config,current_player_count")
          .eq("room_id", room.room_id).maybeSingle();
        if (latest.data && window.DGA_Loader?.getCurrentRoom() === room) {
          Object.assign(room, latest.data);
          renderPerimeterSeats(room.max_seats, room.seats_config);
        }
        window.DGA_Utilities?.showCustomDialog({ icon: "⚠️", title: "Seat changed", message: "The seat could not be saved. Please review the current seats and try again." });
        return false;
      }
      if (window.DGA_Loader?.getCurrentRoom() !== room) return false;
      Object.assign(room, data);
    } else {
      room.seats_config = nextSeats;
      room.current_player_count = count;
    }
    renderPerimeterSeats(room.max_seats, room.seats_config);
    window.DGA_TableViewport?.renderPlayerHandDrawer();
    await supabase?.broadcastRoomEvent("dga_seats_updated", { room_id: room.room_id, seats_config: room.seats_config, current_player_count: room.current_player_count });
    return true;
  }

  function assignParticipantToSeat(index, person) {
    const room = window.DGA_Loader?.getCurrentRoom();
    if (!room || !person?.userId) return;
    const target = room.seats_config.find((item) => item.seat_index === index);
    if (!target || (target.user_id === room.host_user_id && person.userId !== room.host_user_id)) return;
    const next = room.seats_config.map((item) => {
      if (item.seat_index === index) return { ...item, seat_type: "human", user_id: person.userId,
        display_name: person.username || "Guest", is_authenticated: person.isAuthenticated === true,
        is_host: person.userId === room.host_user_id };
      return item.user_id === person.userId ? { ...releaseSeat(item), is_host: false } : item;
    });
    saveSeatChanges(room, next);
  }

  async function applySeatChange(seat) {
    const activeRoom = (window.DGA_Loader && typeof window.DGA_Loader.getCurrentRoom === "function") ? window.DGA_Loader.getCurrentRoom() : dgaActiveRoom;
    if (activeRoom) {
      const next = activeRoom.seats_config.map((item) => item.seat_index === seat.seat_index ? seat : item);
      if (!await saveSeatChanges(activeRoom, next)) return;
      if (window.DGA_Utilities) {
        window.DGA_Utilities.pushActionLog({
          en: "Seat " + seat.seat_index + " reassigned to " + seat.display_name + " (" + seat.seat_type + ").",
          ar: "تمت إعادة تعيين المقعد " + seat.seat_index + " إلى " + seat.display_name + "."
        });
      }
    }
  }

  //=========This code for "In-Game Seat Request Host Approval Dialog"=========
  function handleIncomingSeatRequest(reqPayload) {
    const activeRoom = (window.DGA_Loader && typeof window.DGA_Loader.getCurrentRoom === "function") ? window.DGA_Loader.getCurrentRoom() : dgaActiveRoom;
    if (!reqPayload || !activeRoom) return;

    const currentProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : null;
    const isHost = !activeRoom.host_user_id || (currentProfile && currentProfile.id === activeRoom.host_user_id);
    if (!isHost) return;

    const fromDesc = reqPayload.current_seat_index ? ("Seat " + reqPayload.current_seat_index) : "Spectator";
    const modal = document.getElementById("dga_seat_request_approval_modal");
    const msgEl = document.getElementById("dga_seat_request_modal_msg");
    const acceptBtn = document.getElementById("dga_btn_seat_request_accept");
    const declineBtn = document.getElementById("dga_btn_seat_request_decline");

    if (!modal || !acceptBtn || !declineBtn) {
      approveSeatRequest(reqPayload);
      return;
    }

    if (msgEl) {
      msgEl.innerHTML = "<strong>" + (reqPayload.requester_name || "Spectator") + "</strong> (" + fromDesc + ") requested to take <strong>Seat " + reqPayload.target_seat_index + "</strong>.<br><br>Do you approve this seat assignment?";
    }

    modal.classList.remove("dga_hidden");

    function cleanup() {
      modal.classList.add("dga_hidden");
      acceptBtn.removeEventListener("click", onAccept);
      declineBtn.removeEventListener("click", onDecline);
    }

    function onAccept() {
      cleanup();
      approveSeatRequest(reqPayload);
    }

    function onDecline() {
      cleanup();
      if (window.DGA_Supabase) {
        window.DGA_Supabase.broadcastRoomEvent("dga_chat_msg", {
          sender: "Referee",
          text: "❌ Host declined " + reqPayload.requester_name + "'s request for Seat " + reqPayload.target_seat_index + ".",
          is_log: true,
          is_whisper: false
        });
      }
      if (window.DGA_Utilities) {
        window.DGA_Utilities.pushActionLog({
          en: "❌ Host declined " + reqPayload.requester_name + "'s request for Seat " + reqPayload.target_seat_index + ".",
          ar: "❌ رفض المضيف طلب " + reqPayload.requester_name + " للمقعد " + reqPayload.target_seat_index + "."
        });
      }
    }

    acceptBtn.addEventListener("click", onAccept);
    declineBtn.addEventListener("click", onDecline);
  }

  async function approveSeatRequest(reqPayload) {
    const activeRoom = (window.DGA_Loader && typeof window.DGA_Loader.getCurrentRoom === "function") ? window.DGA_Loader.getCurrentRoom() : dgaActiveRoom;
    if (!activeRoom || !Array.isArray(activeRoom.seats_config)) return;

    const targetSeat = activeRoom.seats_config.find(function (s) { return s.seat_index === reqPayload.target_seat_index; });
    if (!targetSeat || targetSeat.seat_type !== "waiting_friend") {
      const ar = window.DGA_I18n?.getLanguage() === "ar";
      window.DGA_Utilities?.showCustomDialog({ icon: "⚠️", title: ar ? "المقعد غير متاح" : "Seat unavailable",
        message: ar ? "لم يعد المقعد متاحاً. لا يمكن الموافقة على الطلب." : "Seat is no longer vacant. Request cannot be approved." });
      return;
    }
    if (!reqPayload.requester_id || reqPayload.requester_id === activeRoom.host_user_id) return;
    const next = activeRoom.seats_config.map((item) => {
      if (item.seat_index === targetSeat.seat_index) return { ...item, seat_type: "human", user_id: reqPayload.requester_id,
        display_name: reqPayload.requester_name || "Guest", is_authenticated: reqPayload.is_authenticated === true, is_host: false };
      return item.user_id === reqPayload.requester_id ? { ...releaseSeat(item), is_host: false } : item;
    });
    if (!await saveSeatChanges(activeRoom, next)) return;

    if (window.DGA_Utilities) {
      window.DGA_Utilities.pushActionLog({
        en: "✅ Host approved " + reqPayload.requester_name + " to take Seat " + reqPayload.target_seat_index + ".",
        ar: "✅ وافق المضيف على جلوس " + reqPayload.requester_name + " في المقعد " + reqPayload.target_seat_index + "."
      });
    }

    if (window.DGA_Supabase) {
      window.DGA_Supabase.broadcastRoomEvent("dga_chat_msg", {
        sender: "Referee",
        text: "✅ Host approved " + reqPayload.requester_name + " to take Seat " + reqPayload.target_seat_index + ".",
        is_log: true,
        is_whisper: false
      });
    }
  }

//=========This code for "Remote Seats Updated with Host Database Persistence"=========
  function handleRemoteSeatsUpdated(seatsConfig) {
    const activeRoom = (window.DGA_Loader && typeof window.DGA_Loader.getCurrentRoom === "function") ? window.DGA_Loader.getCurrentRoom() : dgaActiveRoom;
    if (!seatsConfig || !activeRoom) return;
    activeRoom.seats_config = seatsConfig;
    renderPerimeterSeats(activeRoom.max_seats, activeRoom.seats_config);

    const currentProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : null;
    const isHost = !activeRoom.host_user_id || (currentProfile && currentProfile.id === activeRoom.host_user_id);
    if (isHost) {
      persistRoomToSupabase(activeRoom);
    }

    if (window.DGA_TableViewport) {
      window.DGA_TableViewport.renderPlayerHandDrawer();
    }
  }

//=========This code for "Authenticated-Only Host Departure Transfer and Room Purge Policy"=========
  async function handleHostExitAttempt() {
    if (dgaHostExitInProgress) return;
    const activeRoom = (window.DGA_Loader && typeof window.DGA_Loader.getCurrentRoom === "function") ? window.DGA_Loader.getCurrentRoom() : dgaActiveRoom;
    if (!activeRoom) {
      if (window.DGA_Loader) window.DGA_Loader.returnToLobby();
      return;
    }

    const currentProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : null;
    const isHost = !activeRoom.host_user_id || (currentProfile && currentProfile.id === activeRoom.host_user_id);

    // Non-host player exiting -> vacate seat and leave cleanly
    if (!isHost) {
      const mySeat = Array.isArray(activeRoom.seats_config) ? activeRoom.seats_config.find(function (s) { return s.user_id === (currentProfile ? currentProfile.id : null); }) : null;
      if (mySeat) {
        if (!await saveSeatRelease(activeRoom, mySeat)) return;
        if (window.DGA_Supabase) {
          await window.DGA_Supabase.broadcastRoomEvent("dga_seats_updated", { seats_config: activeRoom.seats_config });
          await window.DGA_Supabase.broadcastRoomEvent("dga_chat_msg", {
            sender: "Referee",
            text: "🚶 " + (currentProfile ? currentProfile.dga_username : "Player") + " left the table.",
            is_log: true,
            is_whisper: false
          });
        }
      }
      stopHostHeartbeat();
      if (window.DGA_Loader) window.DGA_Loader.returnToLobby();
      return;
    }

    // Host is exiting -> Check for other seated AUTHENTICATED human players only
    const otherAuthHumans = Array.isArray(activeRoom.seats_config)
      ? activeRoom.seats_config.filter(function (s) {
          const isGuestId = !s.user_id || s.user_id.startsWith("00000000-") || s.user_id.startsWith("user_");
          return s.seat_type === "human" && s.user_id && s.user_id !== currentProfile?.id && s.is_authenticated === true && !isGuestId;
        })
      : [];

    //=========This code for "Universal Themed Dialog on Host Exit"=========
    const ar = window.DGA_I18n?.getLanguage() === "ar";
    const confirmRoomClosure = () => window.DGA_Utilities?.showCustomDialog({
      icon: "⚠️",
      title: ar ? "إغلاق الغرفة" : "Close Room",
      message: otherAuthHumans.length === 0
        ? (ar ? `هل تريد إغلاق الغرفة ${activeRoom.room_code} للجميع؟ لا يوجد لاعب مسجل آخر لتولي الاستضافة.` : `Close room ${activeRoom.room_code} for everyone? No other registered player can take over hosting.`)
        : (ar ? `هل تريد إغلاق الغرفة ${activeRoom.room_code} للجميع؟` : `Close room ${activeRoom.room_code} for everyone?`),
      confirmText: ar ? "إغلاق الغرفة" : "Close Room",
      cancelText: ar ? "إلغاء" : "Cancel",
      onConfirm: async () => {
        if (dgaHostExitInProgress || window.DGA_Loader?.getCurrentRoom() !== activeRoom) return;
        dgaHostExitInProgress = true;
        try { await terminateAndPurgeRoom(); }
        finally { dgaHostExitInProgress = false; }
      }
    });
    if (otherAuthHumans.length === 0) return confirmRoomClosure();
    const nextCandidate = otherAuthHumans[0];
    window.DGA_Utilities?.showCustomDialog({
      icon: "👑",
      title: ar ? "مغادرة المضيف" : "Host Departure",
      message: ar ? `يمكنك نقل الاستضافة إلى ${nextCandidate.display_name} أو إغلاق الغرفة للجميع.` : `Transfer hosting to ${nextCandidate.display_name}, or close the room for everyone.`,
      confirmText: ar ? "نقل الاستضافة" : "Transfer Host",
      cancelText: ar ? "إغلاق الغرفة..." : "Close Room...",
      onConfirm: async () => {
        if (dgaHostExitInProgress || window.DGA_Loader?.getCurrentRoom() !== activeRoom) return;
        dgaHostExitInProgress = true;
        try { await transferHostAndExit(nextCandidate); }
        finally { dgaHostExitInProgress = false; }
      },
      onCancel: confirmRoomClosure
    });
  }

  async function transferHostAndExit(newHostSeat) {
    const activeRoom = (window.DGA_Loader && typeof window.DGA_Loader.getCurrentRoom === "function") ? window.DGA_Loader.getCurrentRoom() : dgaActiveRoom;
    if (!activeRoom || !newHostSeat) return;

    const oldHostId = activeRoom.host_user_id;
    const nextSeats = activeRoom.seats_config.map(function (seat) {
      if (seat.user_id === oldHostId) return {
        ...seat, seat_type: "waiting_friend", user_id: null,
        display_name: "Seat " + seat.seat_index, is_host: false, is_authenticated: false
      };
      return { ...seat, is_host: seat.user_id === newHostSeat.user_id };
    });
    const count = nextSeats.filter((seat) => seat.seat_type === "human" && seat.user_id).length;
    const supabase = window.DGA_Supabase;
    const client = supabase?.getClient();
    if (client && !supabase.isOfflineDemo()) {
      try {
        const { data, error } = await client.from("dga_rooms").update({
          host_user_id: newHostSeat.user_id,
          seats_config: nextSeats,
          current_player_count: count,
          updated_at: new Date().toISOString()
        }).eq("room_id", activeRoom.room_id).eq("host_user_id", oldHostId)
          .eq("seats_config", JSON.stringify(activeRoom.seats_config)).select("room_id");
        if (error || data?.length !== 1) throw error || new Error("The room changed while transferring the host.");
      } catch (error) {
        console.error("[DGA_Rooms] Host transfer failed:", error);
        showRoomWriteFailure();
        return;
      }
    }
    activeRoom.host_user_id = newHostSeat.user_id;
    activeRoom.seats_config = nextSeats;
    activeRoom.current_player_count = count;

    if (window.DGA_Supabase) {
      await window.DGA_Supabase.broadcastRoomEvent("dga_host_transferred", {
        room_id: activeRoom.room_id,
        new_host_id: newHostSeat.user_id,
        new_host_name: newHostSeat.display_name,
        seats_config: activeRoom.seats_config
      });
      window.DGA_Supabase.broadcastRoomEvent("dga_chat_msg", {
        sender: "Referee",
        text: "👑 Host transferred to " + newHostSeat.display_name + ". Previous host departed.",
        is_log: true,
        is_whisper: false
      });
    }

    stopHostHeartbeat();
    if (window.DGA_Loader) window.DGA_Loader.returnToLobby();
    window.DGA_Lobby?.loadCatalogAndRoomsFromServer();
  }

  async function terminateAndPurgeRoom() {
    const activeRoom = (window.DGA_Loader && typeof window.DGA_Loader.getCurrentRoom === "function") ? window.DGA_Loader.getCurrentRoom() : dgaActiveRoom;
    if (!activeRoom) return;

    const roomId = activeRoom.room_id;
    const roomCode = activeRoom.room_code;

    if (!await purgeRoomFromSupabase(roomId, activeRoom.host_user_id)) {
      showRoomWriteFailure();
      return;
    }
    stopHostHeartbeat();

    if (window.DGA_Supabase) {
      await window.DGA_Supabase.broadcastRoomEvent("dga_room_terminated", {
        room_id: roomId,
        room_code: roomCode,
        reason: "The host has left the match. Since there are no other registered players seated to take over, the table has closed."
      });
    }

    dgaActiveRoom = null;
    if (window.DGA_Loader) window.DGA_Loader.returnToLobby();
    window.DGA_Lobby?.loadCatalogAndRoomsFromServer();
  }

//=========This code for "Remote Room Termination Broadcast and In-App Hub Dialog"=========
  async function handleRemoteRoomTerminated(payload) {
    //=========This code for "Confirmed Room Closure in Staging or Table"=========
    const activeRoom = window.DGA_Loader?.getCurrentRoom() || dgaActiveRoom;
    if (!activeRoom || payload?.room_id && payload.room_id !== activeRoom.room_id) return;
    const supabase = window.DGA_Supabase;
    const client = supabase?.getClient();
    if (client && !supabase.isOfflineDemo()) {
      const { data, error } = await client.from("dga_rooms").select("room_id").eq("room_id", activeRoom.room_id).maybeSingle();
      if (data || error || (window.DGA_Loader?.getCurrentRoom() || dgaActiveRoom) !== activeRoom) return;
    }
    stopHostHeartbeat();
    const reasonMsg = (payload && payload.reason)
      ? payload.reason
      : "The host has closed table [" + ((payload && payload.room_code) || "") + "].";
    clearAllDisconnectTimers();
    if (activeRoom.room_status === "waiting" && dgaActiveRoom === activeRoom) await closeStagingRoom(true);
    if (window.DGA_Loader) window.DGA_Loader.returnToLobby();
    window.DGA_Lobby?.loadCatalogAndRoomsFromServer();
    showRoomTerminatedModal(reasonMsg);
  }

  function showRoomTerminatedModal(reasonMsg) {
    let modal = document.getElementById("dga_room_terminated_modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "dga_room_terminated_modal";
      modal.className = "dga_modal_backdrop";
      modal.style.zIndex = "10900";
      modal.innerHTML =
        '<div class="dga_modal_window" style="max-width: 440px; text-align: center; border: 1px solid #ef4444; box-shadow: 0 10px 32px rgba(0,0,0,0.8);">' +
          '<div class="dga_modal_header" style="background: rgba(239, 68, 68, 0.15); border-bottom: 1px solid rgba(239, 68, 68, 0.3);">' +
            '<h3 style="color: #ef4444; margin: 0; font-size: 1.15rem;">⚠️ Match Ended</h3>' +
          '</div>' +
          '<div style="padding: 20px;">' +
            '<p id="dga_room_terminated_modal_msg" style="color: #f1f5f9; font-size: 0.95rem; line-height: 1.5; margin-bottom: 20px;"></p>' +
            '<button class="dga_btn dga_btn_primary" id="dga_btn_ack_room_terminated" style="width: 100%; padding: 10px 16px; background: #ef4444; border-color: #dc2626;">Understood (Back to Hub)</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);
    }
    const msgEl = modal.querySelector("#dga_room_terminated_modal_msg");
    if (msgEl) msgEl.textContent = reasonMsg;
    const ackBtn = modal.querySelector("#dga_btn_ack_room_terminated");
    if (ackBtn) {
      ackBtn.onclick = function () {
        modal.classList.add("dga_hidden");
      };
    }
    modal.classList.remove("dga_hidden");
  }

  async function handleRemoteHostTransferred(payload, confirmedRoom = null) {
    const activeRoom = window.DGA_Loader?.getCurrentRoom() || dgaActiveRoom;
    if (!activeRoom || !payload || payload.room_id && payload.room_id !== activeRoom.room_id) return;
    const ownershipChanged = activeRoom.host_user_id !== payload.new_host_id;

    const supabase = window.DGA_Supabase;
    const client = supabase?.getClient();
    if (confirmedRoom) {
      if (confirmedRoom.host_user_id !== payload.new_host_id ||
          (window.DGA_Loader?.getCurrentRoom() || dgaActiveRoom) !== activeRoom) return;
      Object.assign(activeRoom, confirmedRoom);
    } else if (client && !supabase.isOfflineDemo()) {
      const { data, error } = await client.from("dga_rooms")
        .select("host_user_id,seats_config,current_player_count").eq("room_id", activeRoom.room_id).maybeSingle();
      if (error || !data || data.host_user_id !== payload.new_host_id ||
          (window.DGA_Loader?.getCurrentRoom() || dgaActiveRoom) !== activeRoom) return;
      Object.assign(activeRoom, data);
    } else {
      activeRoom.host_user_id = payload.new_host_id;
      if (payload.seats_config) activeRoom.seats_config = payload.seats_config;
    }

    //=========This code for "Staging Successor Host Controls"=========
    if (activeRoom.room_status === "waiting" && dgaActiveRoom === activeRoom) {
      const isHost = window.DGA_Supabase?.getCurrentProfile()?.id === activeRoom.host_user_id;
      document.getElementById("dga_btn_staging_launch_table")?.classList.toggle("dga_hidden", !isHost);
      const countSelect = document.getElementById("dga_staging_player_count_select");
      if (countSelect) countSelect.disabled = !isHost;
      //=========This code for "Sync Staging Expansions UI on Host Transfer"=========
      syncStagingExpansionsUI(activeRoom);
      //=========This code for "Sync Staging Expansions UI on Host Transfer"=========
      renderStagingSeats();
      if (ownershipChanged) clearAllDisconnectTimers();
    } else {
      renderPerimeterSeats(activeRoom.max_seats, activeRoom.seats_config);
    }
    if (!ownershipChanged) return;

    const curProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : null;
    const savesBtn = document.getElementById("dga_btn_open_saves");
    const resetBtn = document.getElementById("dga_btn_reset_game");
    if (curProfile && curProfile.id === payload.new_host_id) {
      if (savesBtn) savesBtn.classList.remove("dga_hidden");
      if (resetBtn) resetBtn.classList.remove("dga_hidden");
      startHostHeartbeat(activeRoom);
      window.DGA_Utilities?.showCustomDialog({ icon: "👑", title: "Table Host", message: "You are now the table host." });
    } else {
      if (savesBtn) savesBtn.classList.add("dga_hidden");
      if (resetBtn) resetBtn.classList.add("dga_hidden");
      stopHostHeartbeat();
    }
    window.DGA_TableViewport?.renderPlayerHandDrawer();
  }

  //=========This code for "Host Heartbeat Interval and Disconnect Timer"=========
  function startHostHeartbeat(roomObj) {
    stopHostHeartbeat();
    const currentProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : null;
    if (!currentProfile || !roomObj || roomObj.host_user_id !== currentProfile.id) return;

    const sendHeartbeat = function () {
      if (roomObj && window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
        const client = window.DGA_Supabase.getClient();
        if (client) {
          Promise.resolve(client.from("dga_rooms").update({ updated_at: new Date().toISOString() })
            .eq("room_id", roomObj.room_id).eq("host_user_id", currentProfile.id))
            .then(({ error }) => { if (error) console.warn("[DGA_Rooms] Heartbeat failed:", error.message); })
            .catch((error) => console.warn("[DGA_Rooms] Heartbeat unavailable:", error));
        }
      }
    };
    sendHeartbeat();
    dgaHeartbeatTimer = setInterval(sendHeartbeat, 30000);
  }

  function stopHostHeartbeat() {
    if (dgaHeartbeatTimer) {
      clearInterval(dgaHeartbeatTimer);
      dgaHeartbeatTimer = null;
    }
  }

  return {
    generateStandardUuid: generateStandardUuid,
    createAndLaunchRoom: createAndLaunchRoom,
    openStagingRoom: openStagingRoom,
    closeStagingRoom: closeStagingRoom,
    adjustStagingSeatsToCount: adjustStagingSeatsToCount,
    resizeStagingRoom: resizeStagingRoom,
    initStagingSeatsConfig: initStagingSeatsConfig,
    renderStagingSeats: renderStagingSeats,
    launchStagedRoomToTable: launchStagedRoomToTable,
    renderPerimeterSeats: renderPerimeterSeats,
    handleSeatBadgeClick: handleSeatBadgeClick,
    leaveSeatToSpectator: leaveSeatToSpectator,
    confirmLeaveSeat: confirmLeaveSeat,
    openSeatReassignModal: openSeatReassignModal,
    closeSeatReassignModal: closeSeatReassignModal,
    applySeatChange: applySeatChange,
    handleIncomingSeatRequest: handleIncomingSeatRequest,
    approveSeatRequest: approveSeatRequest,
    handleRemoteSeatsUpdated: handleRemoteSeatsUpdated,
    handleHostExitAttempt: handleHostExitAttempt,
    transferHostAndExit: transferHostAndExit,
    terminateAndPurgeRoom: terminateAndPurgeRoom,
    handleRemoteRoomTerminated: handleRemoteRoomTerminated,
    handleRemoteHostTransferred: handleRemoteHostTransferred,
    handlePresenceSync, clearAllDisconnectTimers, startHostHeartbeat,
    isSeatDisconnected: (seatIndex) => dgaDisconnectedSeats.has(Number(seatIndex)),
    persistRoomToSupabase: persistRoomToSupabase,
    purgeRoomFromSupabase: purgeRoomFromSupabase,
    getCurrentActiveRoom: function () {
      return window.DGA_Loader?.getCurrentRoom() || dgaActiveRoom;
    }
  };
})();
