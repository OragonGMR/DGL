//=========This code for "Supabase Client Configuration and Local Demo Fallback State"=========
window.DGA_Supabase = (function () {
  //=========This code for "Supabase Project URL and Public Anon Key Connection"=========
  const DGA_SUPABASE_URL = window.DGA_ENV_SUPABASE_URL || "https://nltzapfwhuidmjlnjwgy.supabase.co";
  const DGA_SUPABASE_ANON_KEY = window.DGA_ENV_SUPABASE_ANON_KEY || "sb_publishable_9uEZtAWURjryzdCaVwH2Eg_OaW1MmpC";
  const DGA_MASTER_BUCKET = "dga_assets";

  let dgaClient = null;
  let dgaActiveChannel = null;
  let dgaRoomChannelConnected = false;
  let dgaRoomPresenceTimer = null;
  let dgaRoomResumeHandler = null;
  let dgaLobbyChannel = null;
  let dgaIsOfflineDemo = true;
  let dgaAuthTransition = false;
  //=========This code for "Per-Tab Anonymous Supabase Identity"=========
  let dgaAnonymousUserId = null;
  function createGuestAuthClient() {
    return window.supabase.createClient(DGA_SUPABASE_URL, DGA_SUPABASE_ANON_KEY, {
      auth: { storage: window.sessionStorage, storageKey: "dga-guest-auth-session" }
    });
  }
  //=========This code for "Per-Tab Anonymous Supabase Identity"=========
  // A fresh page instance avoids duplicated sessionStorage IDs in cloned tabs.
  const dgaTabInstanceId = typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);

//=========This code for "Default Guest Profile Baseline Preventing Unverified Developer Assumption"=========
  let dgaCurrentUserProfile = {
    id: "00000000-0000-4000-8000-000000000000",
    dga_username: "Guest_Player",
    avatar_url: null,
    is_developer: false,
    account_role: "guest",
    preferred_lang: "en",
    credits_balance: 0,
    subscription_tier: "free",
    user_settings: { mic_volume: 1.0, ptt_key: "Space", sfx_enabled: true }
  };

  //=========This code for "Initialization, Profile Auth Check and Reconnection"=========
  async function initSupabase() {
    try {
      if (
        window.supabase &&
        DGA_SUPABASE_URL !== "https://your-project-id.supabase.co" &&
        DGA_SUPABASE_ANON_KEY !== "your-public-anon-key"
      ) {
        dgaClient = window.supabase.createClient(DGA_SUPABASE_URL, DGA_SUPABASE_ANON_KEY);
        dgaIsOfflineDemo = false;
        //=========This code for "Preserve Registered Sessions and Restore Tab Guest Sessions"=========
        const { data: existing, error: existingError } = await dgaClient.auth.getSession();
        if (existingError) throw existingError;
        if (!existing?.session) dgaClient = createGuestAuthClient();
        //=========This code for "Preserve Registered Sessions and Restore Tab Guest Sessions"=========
        await fetchAuthenticatedProfile();
      } else {
        dgaIsOfflineDemo = true;
      }
    } catch (err) {
      console.warn("[DGA_Supabase] Running in local offline demo mode:", err);
      dgaIsOfflineDemo = true;
    }

//=========This code for "Supabase Initialization with Global Auth Portal Controls Binding"=========
    bindAuthPortalControls();
    renderProfileHeader();
    return dgaCurrentUserProfile;
  }

//=========This code for "Guest Profile Fallback and Authenticated Profile Loader"=========
  async function fetchAuthenticatedProfile() {
    if (!dgaClient) return dgaCurrentUserProfile;
    const { data: sessionData, error: sessionError } = await dgaClient.auth.getSession();
    if (sessionError) throw sessionError;
    //=========This code for "Create and Restore Anonymous Guest Sessions"=========
    let session = sessionData?.session || null;
    if (!session) {
      const { data, error } = await dgaClient.auth.signInAnonymously();
      if (error) {
        console.warn("[DGA_Supabase] Anonymous guest sign-in unavailable:", error);
        dgaAnonymousUserId = null;
        restoreGuestProfile();
        return dgaCurrentUserProfile;
      }
      session = data?.session || null;
    }
    const { data: authData, error: authError } = session
      ? await dgaClient.auth.getUser()
      : { data: null };
    if (authError) throw authError;
    dgaAnonymousUserId = authData?.user?.is_anonymous === true ? authData.user.id : null;
    if (dgaAnonymousUserId) {
      restoreGuestProfile();
      return dgaCurrentUserProfile;
    }
    //=========This code for "Create and Restore Anonymous Guest Sessions"=========
    if (authData && authData.user) {
      const { data: profileRow } = await dgaClient
        .from("dga_profiles")
        .select("*")
        .eq("id", authData.user.id)
        .single();
      if (profileRow) {
        dgaCurrentUserProfile = profileRow;
      } else {
        restoreGuestProfile();
      }
    } else {
      restoreGuestProfile();
    }
    return dgaCurrentUserProfile;
  }

  function restoreGuestProfile() {
    let savedGuest;
    try {
      savedGuest = JSON.parse(sessionStorage.getItem("dga_guest_profile"));
    } catch (error) {
      console.warn("[DGA_Supabase] Could not restore the guest profile:", error);
    }
    //=========This code for "Bind Guest Profile to Anonymous Auth Identity"=========
    if (savedGuest?.account_role === "guest" && savedGuest.id) {
      dgaCurrentUserProfile = { ...savedGuest, id: dgaAnonymousUserId || savedGuest.id,
        account_role: "guest", is_developer: false };
      sessionStorage.setItem("dga_guest_profile", JSON.stringify(dgaCurrentUserProfile));
    } else setGuestProfile();
    //=========This code for "Bind Guest Profile to Anonymous Auth Identity"=========
  }

  function setGuestProfile(customName) {
    const guestNum = Math.floor(1000 + Math.random() * 9000);
    const chosenName = (customName && customName.trim()) ? customName.trim() : ("Guest_" + guestNum);
    const guestId = dgaAnonymousUserId || (dgaCurrentUserProfile.account_role === "guest" &&
      dgaCurrentUserProfile.id !== "00000000-0000-4000-8000-000000000000"
      ? dgaCurrentUserProfile.id
      : "00000000-0000-4000-8000-" + (window.crypto?.randomUUID?.().slice(-12) || Date.now().toString().slice(-12)));
    dgaCurrentUserProfile = {
      id: guestId,
      dga_username: chosenName,
      guest_nickname_chosen: Boolean(customName?.trim()),
      avatar_url: null,
      is_developer: false,
      account_role: "guest",
      preferred_lang: "en",
      credits_balance: 0,
      subscription_tier: "free",
      user_settings: { mic_volume: 1.0, ptt_key: "Space", sfx_enabled: true }
    };
    sessionStorage.setItem("dga_guest_profile", JSON.stringify(dgaCurrentUserProfile));
    renderProfileHeader();
    return dgaCurrentUserProfile;
  }

  async function refreshProfile() {
    await fetchAuthenticatedProfile();
    refreshProfileControls();
  }

  async function signInForInvite(email, password) {
    if (!dgaClient || dgaIsOfflineDemo) throw new Error("The sign-in service is unavailable.");
    if (dgaAuthTransition) throw new Error("Another sign-in or sign-out is in progress.");
    dgaAuthTransition = true;
    try {
      const { error } = await dgaClient.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await refreshProfile();
    } finally {
      dgaAuthTransition = false;
    }
  }

  function refreshProfileControls() {
    renderProfileHeader();
    window.DGA_LayoutCAD?.initLayoutCAD();
    const room = window.DGA_Loader?.getCurrentRoom();
    if (room) {
      window.DGA_Rooms?.renderPerimeterSeats(room.max_seats, room.seats_config);
      window.DGA_TableViewport?.renderPlayerHandDrawer();
      document.getElementById("dga_btn_open_saves")?.classList.toggle(
        "dga_hidden", Boolean(room.host_user_id && room.host_user_id !== dgaCurrentUserProfile.id)
      );
    }
    window.DGA_Comms?.populateWhisperTargets();
  }

//=========This code for "Dynamic Profile Header and Navbar Auth Toggle Buttons"=========
  function renderProfileHeader() {
    const nameEl = document.getElementById("dga_user_display_name");
    const creditsEl = document.getElementById("dga_user_credits_badge");
    const devBtn = document.getElementById("dga_btn_toggle_dev_studio");
    const loginNavBtn = document.getElementById("dga_btn_nav_login");
    const logoutNavBtn = document.getElementById("dga_btn_nav_logout");

    if (nameEl) nameEl.textContent = dgaCurrentUserProfile.dga_username;
    if (creditsEl) creditsEl.textContent = dgaCurrentUserProfile.credits_balance + " CR";
    if (devBtn) {
      if (dgaCurrentUserProfile.is_developer || dgaCurrentUserProfile.account_role === "admin") {
        devBtn.classList.remove("dga_hidden");
      } else {
        devBtn.classList.add("dga_hidden");
        document.getElementById("dga_dev_studio_modal")?.classList.add("dga_hidden");
      }
    }

    const isGuest = dgaCurrentUserProfile.account_role === "guest";
    if (loginNavBtn) {
      if (isGuest) loginNavBtn.classList.remove("dga_hidden");
      else loginNavBtn.classList.add("dga_hidden");
    }
    if (logoutNavBtn) {
      if (!isGuest) logoutNavBtn.classList.remove("dga_hidden");
      else logoutNavBtn.classList.add("dga_hidden");
    }
  }

  //=========This code for "Global Auth Portal Modal, Session Management and Sign Out"=========
  let dgaAuthMode = "login";

  function bindAuthPortalControls() {
    const loginNavBtn = document.getElementById("dga_btn_nav_login");
    const logoutNavBtn = document.getElementById("dga_btn_nav_logout");
    const modal = document.getElementById("dga_auth_modal");
    const closeBtn = document.getElementById("dga_btn_close_auth_modal");
    const tabLogin = document.getElementById("dga_btn_tab_auth_login");
    const tabRegister = document.getElementById("dga_btn_tab_auth_register");
    const authForm = document.getElementById("dga_global_auth_form");

    if (loginNavBtn) loginNavBtn.addEventListener("click", () => openAuthModal("login"));
    if (logoutNavBtn) logoutNavBtn.addEventListener("click", signOutUser);
    if (closeBtn) closeBtn.addEventListener("click", closeAuthModal);

    if (modal) {
      modal.addEventListener("click", function (e) {
        if (e.target === modal) closeAuthModal();
      });
    }

    if (tabLogin) {
      tabLogin.addEventListener("click", function () {
        setAuthModalMode("login");
      });
    }

    if (tabRegister) {
      tabRegister.addEventListener("click", function () {
        setAuthModalMode("register");
      });
    }

    if (authForm) {
      authForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        await handleAuthFormSubmit();
      });
    }
  }

  function openAuthModal(mode) {
    const modal = document.getElementById("dga_auth_modal");
    if (!modal) return;
    setAuthModalMode(mode || "login");
    const statusMsg = document.getElementById("dga_auth_status_msg");
    if (statusMsg) statusMsg.classList.add("dga_hidden");
    modal.classList.remove("dga_hidden");

    const emailInput = document.getElementById("dga_auth_email_input");
    if (emailInput) setTimeout(() => emailInput.focus(), 100);
  }

  function closeAuthModal() {
    const modal = document.getElementById("dga_auth_modal");
    if (modal) modal.classList.add("dga_hidden");
  }

  function setAuthModalMode(mode) {
    const previousMode = dgaAuthMode;
    dgaAuthMode = mode;
    const tabLogin = document.getElementById("dga_btn_tab_auth_login");
    const tabRegister = document.getElementById("dga_btn_tab_auth_register");
    const userGroup = document.getElementById("dga_auth_username_group");
    const submitBtn = document.getElementById("dga_btn_submit_global_auth");
    const title = document.getElementById("dga_auth_modal_title");
    const status = document.getElementById("dga_auth_status_msg");
    const email = document.getElementById("dga_auth_email_input");
    const password = document.getElementById("dga_auth_password_input");
    if (status) { status.textContent = ""; status.classList.add("dga_hidden"); }
    if (password) password.autocomplete = mode === "register" ? "new-password" : "current-password";
    if (mode === "register" && previousMode !== mode) {
      if (email) email.value = "";
      if (password) password.value = "";
    }

    if (mode === "register") {
      if (tabRegister) { tabRegister.className = "dga_btn dga_btn_primary"; }
      if (tabLogin) { tabLogin.className = "dga_btn dga_btn_secondary"; }
      if (userGroup) userGroup.classList.remove("dga_hidden");
      if (submitBtn) submitBtn.textContent = "✨ Create Account";
      if (title) title.textContent = "Register New Account";
    } else {
      if (tabLogin) { tabLogin.className = "dga_btn dga_btn_primary"; }
      if (tabRegister) { tabRegister.className = "dga_btn dga_btn_secondary"; }
      if (userGroup) userGroup.classList.add("dga_hidden");
      if (submitBtn) submitBtn.textContent = "🔓 Log In";
      if (title) title.textContent = "Account Portal";
    }
  }

  async function handleAuthFormSubmit() {
    if (dgaAuthTransition) return;
    const emailInput = document.getElementById("dga_auth_email_input");
    const passInput = document.getElementById("dga_auth_password_input");
    const userInput = document.getElementById("dga_auth_username_input");
    const submitBtn = document.getElementById("dga_btn_submit_global_auth");
    const statusMsg = document.getElementById("dga_auth_status_msg");

    const email = emailInput ? emailInput.value.trim() : "";
    const password = passInput ? passInput.value : "";
    const username = userInput ? userInput.value.trim() : "";

    if (!email || !password) {
      showAuthStatus("Please enter both email and password.", true);
      return;
    }

    if (dgaAuthMode === "register" && !username) {
      showAuthStatus("Please provide a display name.", true);
      return;
    }

    if (!dgaClient || dgaIsOfflineDemo) {
      showAuthStatus("Auth server offline. Running local demo mode.", true);
      return;
    }

    dgaAuthTransition = true;
    try {
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Verifying...";
      }

      if (dgaAuthMode === "register") {
        const { data, error } = await dgaClient.auth.signUp({
          email: email,
          password: password,
          options: {
            data: { username: username, dga_username: username }
          }
        });
        if (error) throw error;
        if (data && data.user && data.session) {
          const { error: profileError } = await dgaClient.from("dga_profiles")
            .update({ dga_username: username }).eq("id", data.user.id);
          if (profileError) console.warn("[DGA_Supabase] Profile name update failed:", profileError);
        }
        showAuthStatus("✅ Registration successful! Initializing session...", false);
      } else {
        const { data, error } = await dgaClient.auth.signInWithPassword({
          email: email,
          password: password
        });
        if (error) throw error;
        showAuthStatus("✅ Logged in successfully!", false);
      }

      await refreshProfile();
      setTimeout(closeAuthModal, 600);
    } catch (err) {
      showAuthStatus("❌ " + (err.message || "Authentication failed."), true);
    } finally {
      dgaAuthTransition = false;
      window.DGA_Lobby?.loadCatalogAndRoomsFromServer();
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = dgaAuthMode === "register" ? "✨ Create Account" : "🔓 Log In";
      }
    }
  }

  function showAuthStatus(msg, isError) {
    const statusMsg = document.getElementById("dga_auth_status_msg");
    if (!statusMsg) return;
    statusMsg.textContent = msg;
    statusMsg.style.color = isError ? "#f87171" : "#34d399";
    statusMsg.classList.remove("dga_hidden");
  }

  function signOutUser() {
    if (dgaAuthTransition) return;
    const ar = window.DGA_I18n?.getLanguage() === "ar";
    window.DGA_Utilities?.showCustomDialog({
      icon: "🚪", title: ar ? "تسجيل الخروج" : "Sign Out",
      message: ar ? "هل تريد تسجيل الخروج؟" : "Are you sure you want to log out?",
      confirmText: ar ? "تسجيل الخروج" : "Log Out", cancelText: ar ? "إلغاء" : "Cancel",
      onConfirm: performSignOut
    });
  }

  async function performSignOut() {
    if (dgaAuthTransition) return;
    dgaAuthTransition = true;
    try {
      if (dgaClient && !dgaIsOfflineDemo) {
        const { error } = await dgaClient.auth.signOut();
        if (error) throw error;
      }
      //=========This code for "Return to Anonymous Guest After Sign Out"=========
      dgaAnonymousUserId = null;
      if (dgaClient && !dgaIsOfflineDemo) {
        dgaClient = createGuestAuthClient();
        await fetchAuthenticatedProfile();
      } else restoreGuestProfile();
      refreshProfileControls();
      //=========This code for "Return to Anonymous Guest After Sign Out"=========
      const ar = window.DGA_I18n?.getLanguage() === "ar";
      window.DGA_Utilities?.showCustomDialog({ icon: "🚪", title: ar ? "تم تسجيل الخروج" : "Signed Out", message: ar ? "أنت الآن في وضع الضيف." : "You are now using a guest session." });
    } catch (error) {
      console.warn("[DGA_Supabase] Error signing out:", error);
      const ar = window.DGA_I18n?.getLanguage() === "ar";
      window.DGA_Utilities?.showCustomDialog({ icon: "⚠️", title: ar ? "تعذر تسجيل الخروج" : "Sign Out Failed", message: error.message || (ar ? "حاول مرة أخرى." : "Please try again.") });
    } finally {
      dgaAuthTransition = false;
      window.DGA_Lobby?.loadCatalogAndRoomsFromServer();
    }
  }

  //=========This code for "Realtime WebSocket Room Channels and Mid-Game Reconnection"=========
  function unsubscribeFromLobbyRoomsChannel() {
    if (dgaLobbyChannel && dgaClient) dgaClient.removeChannel(dgaLobbyChannel);
    dgaLobbyChannel = null;
  }

  function subscribeToLobbyRoomsChannel(onChange) {
    unsubscribeFromLobbyRoomsChannel();
    if (dgaIsOfflineDemo || !dgaClient) return;
    const channel = dgaClient.channel("dga_lobby_live_feed");
    dgaLobbyChannel = channel;
    channel.on("postgres_changes", { event: "*", schema: "public", table: "dga_rooms" }, () => {
      if (dgaLobbyChannel === channel) onChange?.();
    }).subscribe((status) => {
      if (status === "SUBSCRIBED" && dgaLobbyChannel === channel) onChange?.();
      else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") console.warn("[DGA_Supabase] Lobby realtime:", status);
    });
  }

  function subscribeToRoomChannel(roomCode, callbacks) {
    if (dgaRoomResumeHandler) {
      document.removeEventListener("visibilitychange", dgaRoomResumeHandler);
      window.removeEventListener("online", dgaRoomResumeHandler);
      dgaRoomResumeHandler = null;
    }
    clearInterval(dgaRoomPresenceTimer);
    dgaRoomPresenceTimer = null;
    dgaRoomChannelConnected = false;
    if (dgaActiveChannel && dgaClient) {
      dgaClient.removeChannel(dgaActiveChannel);
      dgaActiveChannel = null;
    }

    sessionStorage.setItem("dga_active_room_code", roomCode);
    localStorage.removeItem("dga_active_room_code");

    if (dgaIsOfflineDemo || !dgaClient) {
      return {
        roomCode: roomCode,
        mode: "demo_local"
      };
    }

    const channel = dgaClient.channel("dga_room_" + roomCode, {
      config: { broadcast: { self: false }, presence: { key: (dgaCurrentUserProfile?.id || "anon") + ":" + dgaTabInstanceId } }
    });
    dgaActiveChannel = channel;

    //=========This code for "Room Existence Check After Reconnection"=========
    const checkRoomStillExists = async () => {
      const room = window.DGA_Rooms?.getCurrentActiveRoom?.();
      if (dgaActiveChannel !== channel || !dgaRoomChannelConnected || dgaAuthTransition ||
          document.visibilityState !== "visible" || !room?.room_id) return;
      try {
        const { data, error } = await dgaClient.from("dga_rooms").select("room_id")
          .eq("room_id", room.room_id).maybeSingle();
        if (!error && !data && dgaActiveChannel === channel &&
            window.DGA_Rooms?.getCurrentActiveRoom?.() === room) {
          await window.DGA_Rooms?.handleRemoteRoomTerminated({ room_id: room.room_id });
        }
      } catch (error) { console.warn("[DGA_Supabase] Room availability check failed:", error); }
    };
    dgaRoomResumeHandler = () => { checkRoomStillExists(); };
    document.addEventListener("visibilitychange", dgaRoomResumeHandler);
    window.addEventListener("online", dgaRoomResumeHandler);
    //=========This code for "Room Existence Check After Reconnection"=========

    if (typeof callbacks?.roomId === "string" && /^[0-9a-f-]{36}$/i.test(callbacks.roomId)) {
      channel.on("postgres_changes", { event: "UPDATE", schema: "public", table: "dga_rooms",
        filter: "room_id=eq." + callbacks.roomId }, function (event) {
        if (dgaActiveChannel === channel) callbacks?.onRoomRowUpdate?.(event.new);
      });
    }

    for (const event of ["dga_table_cheer", "dga_table_ping", "dga_rng_roll", "dga_table_vote", "dga_player_turn"]) {
      channel.on("broadcast", { event }, function ({ payload }) {
        if (dgaActiveChannel === channel) callbacks?.onTableEvent?.(event, payload);
      });
    }

    dgaActiveChannel
      .on("presence", { event: "sync" }, function () {
        if (dgaActiveChannel !== channel) return;
        const state = channel.presenceState();
        console.log("[DGA_Presence] Sync received:", state);
        callbacks?.onPresenceSync?.(state);
      })
      .on("presence", { event: "join" }, function (event) {
        if (dgaActiveChannel !== channel) return;
        console.log("[DGA_Presence] Join detected:", event.key, event.newPresences);
        callbacks?.onPresenceJoin?.(event.key, event.newPresences);
      })
      .on("presence", { event: "leave" }, function (event) {
        if (dgaActiveChannel !== channel) return;
        console.log("[DGA_Presence] Leave detected:", event.key, event.leftPresences);
        callbacks?.onPresenceLeave?.(event.key, event.leftPresences);
      })
      .on("broadcast", { event: "dga_board_update" }, function (payload) {
        if (callbacks && typeof callbacks.onBoardUpdate === "function") {
          callbacks.onBoardUpdate(payload.payload);
        }
      })
      //=========This code for "CAD Late Join Snapshot Events"=========
      .on("broadcast", { event: "dga_cad_snapshot_request" }, function ({ payload }) {
        if (dgaActiveChannel === channel) callbacks?.onCadSnapshotRequest?.(payload);
      })
      .on("broadcast", { event: "dga_cad_snapshot_response" }, function ({ payload }) {
        if (dgaActiveChannel === channel) callbacks?.onCadSnapshotResponse?.(payload);
      })
      .on("broadcast", { event: "dga_chat_msg" }, function (payload) {
        if (callbacks && typeof callbacks.onChatMessage === "function") {
          callbacks.onChatMessage(payload.payload);
        }
      })
//=========This code for "Realtime Seat Request and Seats Updated Event Subscriptions"=========
      .on("broadcast", { event: "dga_ptt_audio" }, function (payload) {
        if (callbacks && typeof callbacks.onPttAudio === "function") {
          callbacks.onPttAudio(payload.payload);
        }
      })
//=========This code for "Realtime Subscriptions Delegating to DGA_Rooms"=========
      .on("broadcast", { event: "dga_seat_request" }, function (payload) {
        if (callbacks && typeof callbacks.onSeatRequest === "function") {
          callbacks.onSeatRequest(payload.payload);
        } else if (window.DGA_Rooms && typeof window.DGA_Rooms.handleIncomingSeatRequest === "function") {
          window.DGA_Rooms.handleIncomingSeatRequest(payload.payload);
        }
      })
      .on("broadcast", { event: "dga_seats_updated" }, function (payload) {
        if (callbacks && typeof callbacks.onSeatsUpdated === "function") {
          callbacks.onSeatsUpdated(payload.payload);
        } else if (window.DGA_Rooms && typeof window.DGA_Rooms.handleRemoteSeatsUpdated === "function") {
          window.DGA_Rooms.handleRemoteSeatsUpdated(payload.payload.seats_config);
        }
      })
      .on("broadcast", { event: "dga_room_terminated" }, function (payload) {
        if (callbacks && typeof callbacks.onRoomTerminated === "function") {
          callbacks.onRoomTerminated(payload.payload);
        } else if (window.DGA_Rooms && typeof window.DGA_Rooms.handleRemoteRoomTerminated === "function") {
          window.DGA_Rooms.handleRemoteRoomTerminated(payload.payload);
        }
      })
      .on("broadcast", { event: "dga_host_transferred" }, function (payload) {
        if (callbacks && typeof callbacks.onHostTransferred === "function") {
          callbacks.onHostTransferred(payload.payload);
        } else if (window.DGA_Rooms && typeof window.DGA_Rooms.handleRemoteHostTransferred === "function") {
          window.DGA_Rooms.handleRemoteHostTransferred(payload.payload);
        }
      })
      .on("broadcast", { event: "dga_match_launched" }, function (payload) {
        if (callbacks && typeof callbacks.onMatchLaunched === "function") callbacks.onMatchLaunched(payload.payload);
      })
      .on("broadcast", { event: "dga_staging_presence" }, function (payload) {
        callbacks?.onStagingPresence?.(payload.payload);
      })
      .subscribe(function (status) {
        if (dgaActiveChannel === channel) dgaRoomChannelConnected = status === "SUBSCRIBED";
        if (status === "SUBSCRIBED" && dgaActiveChannel === channel) {
          trackUserPresence().catch((error) => console.warn("[DGA_Supabase] Presence unavailable:", error));
          startRoomPresenceHeartbeat(channel);
          callbacks?.onSubscribed?.();
          checkRoomStillExists();
        }
      });

    return dgaActiveChannel;
  }

  function startRoomPresenceHeartbeat(channel) {
    clearInterval(dgaRoomPresenceTimer);
    const touch = async () => {
      const room = window.DGA_Rooms?.getCurrentActiveRoom?.();
      const profile = dgaCurrentUserProfile;
      if (dgaActiveChannel !== channel || !dgaRoomChannelConnected || !room ||
          !Object.hasOwn(room, "dga_host_heartbeat_at") || !profile?.id || profile.account_role === "guest" ||
          !room.seats_config?.some((seat) => seat.seat_type === "human" && seat.user_id === profile.id)) return;
      try {
        const { error } = await touchRoomPresence(room.room_id);
        if (error && String(error.code) !== "42501") console.warn("[DGA_Supabase] Room presence heartbeat failed:", error);
      } catch (error) { console.warn("[DGA_Supabase] Room presence heartbeat unavailable:", error); }
    };
    touch();
    dgaRoomPresenceTimer = setInterval(touch, 30000);
  }

  async function trackUserPresence(extra = {}) {
    const channel = dgaActiveChannel;
    if (!channel) return;
    const room = window.DGA_Rooms?.getCurrentActiveRoom?.();
    const seat = room?.seats_config?.find((item) => item.user_id === dgaCurrentUserProfile?.id);
    const presence = { userId: dgaCurrentUserProfile?.id || null, tabId: dgaTabInstanceId,
      username: dgaCurrentUserProfile?.dga_username || "Guest", seatIndex: seat?.seat_index ?? null,
      isAuthenticated: Boolean(dgaCurrentUserProfile?.account_role && dgaCurrentUserProfile.account_role !== "guest"), ...extra };
    const result = await channel.track(presence);
    if (result === "ok") console.log("[DGA_Presence] Local presence registered:", { userId: presence.userId, seatIndex: presence.seatIndex });
    return result;
  }

  function broadcastRoomEvent(eventName, payloadData) {
    if (!dgaIsOfflineDemo && dgaActiveChannel) {
      return dgaActiveChannel.send({
        type: "broadcast",
        event: eventName,
        payload: payloadData
      });
    }
  }

  function clearRoomSession() {
    if (dgaRoomResumeHandler) {
      document.removeEventListener("visibilitychange", dgaRoomResumeHandler);
      window.removeEventListener("online", dgaRoomResumeHandler);
      dgaRoomResumeHandler = null;
    }
    clearInterval(dgaRoomPresenceTimer);
    dgaRoomPresenceTimer = null;
    dgaRoomChannelConnected = false;
    sessionStorage.removeItem("dga_active_room_code");
    if (dgaActiveChannel && dgaClient) {
      dgaClient.removeChannel(dgaActiveChannel);
      dgaActiveChannel = null;
    }
  }

  function checkSavedRoomSessionReconnection() {
    let savedRoomCode = sessionStorage.getItem("dga_active_room_code");
    if (!savedRoomCode) {
      // Migrate the pre-existing shared setting once; subsequent room sessions are per tab.
      savedRoomCode = localStorage.getItem("dga_active_room_code");
      if (savedRoomCode) {
        sessionStorage.setItem("dga_active_room_code", savedRoomCode);
        localStorage.removeItem("dga_active_room_code");
      }
    }
    if (savedRoomCode && window.DGA_Lobby && typeof window.DGA_Lobby.reconnectToRoom === "function") {
      window.DGA_Lobby.reconnectToRoom(savedRoomCode);
    }
  }

  //=========This code for "Server-Truth Edge Function Dispatchers and Storage Upload"=========
  async function invokeEdgeFunction(functionName, requestBody) {
    if (dgaIsOfflineDemo || !dgaClient) {
      return simulateEdgeFunctionLocally(functionName, requestBody);
    }
    const { data, error } = await dgaClient.functions.invoke(functionName, {
      body: requestBody
    });
    if (error) throw error;
    return data;
  }

  function simulateEdgeFunctionLocally(functionName, requestBody) {
    if (functionName === "dga_edge_rng_service") {
      const rngType = requestBody?.rng_type || "dice";
      let result = null;
      if (rngType === "dice") {
        const sides = requestBody?.sides ?? 6;
        const count = requestBody?.count ?? 1;
        const rolls = Array.from({ length: count }, () => Math.floor(Math.random() * sides) + 1);
        result = count === 1 ? rolls[0] : rolls;
      } else if (rngType === "bag_draw" && Array.isArray(requestBody.bag_tokens)) {
        result = requestBody.bag_tokens[Math.floor(Math.random() * requestBody.bag_tokens.length)] ?? null;
      } else if (rngType === "shuffle" && Array.isArray(requestBody.items)) {
        result = [...requestBody.items];
        for (let i = result.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [result[i], result[j]] = [result[j], result[i]];
        }
      }
      return Promise.resolve({
        status: "ok_local_demo",
        rng_type: rngType,
        result,
        timestamp: new Date().toISOString()
      });
    }
    return Promise.resolve({ status: "ok_local_demo", echo: requestBody });
  }

  async function uploadAssetToMasterBucket(storagePath, fileObject) {
    if (dgaIsOfflineDemo || !dgaClient) {
      return {
        publicUrl: "dga_assets/" + storagePath,
        mode: "demo_simulated"
      };
    }
    const { error } = await dgaClient.storage
      .from(DGA_MASTER_BUCKET)
      .upload(storagePath, fileObject, { upsert: true });
    if (error) throw error;

    const { data } = dgaClient.storage.from(DGA_MASTER_BUCKET).getPublicUrl(storagePath);
    return { publicUrl: data.publicUrl, mode: "live" };
  }

  //=========This code for "Cloud Save Management and Supabase dga_saves CRUD"=========
  async function fetchUserSaves(gameId) {
    if (dgaIsOfflineDemo || !dgaClient) {
      return [];
    }
    let query = dgaClient
      .from("dga_saves")
      .select("*")
      .eq("user_id", dgaCurrentUserProfile.id)
      .order("updated_at", { ascending: false });

    if (gameId && gameId !== "all" && gameId !== "global") {
      query = query.eq("game_id", gameId);
    }
    const { data, error } = await query;
    if (error) {
      console.error("[DGA_Supabase] Error fetching user saves:", error);
      return [];
    }
    return data || [];
  }

  async function upsertCloudSave(saveRecord) {
    if (dgaIsOfflineDemo || !dgaClient) {
      return Object.assign({}, saveRecord, {
        save_id: saveRecord.save_id || ("demo_save_" + Date.now()),
        updated_at: new Date().toISOString()
      });
    }
    const payload = Object.assign({}, saveRecord, {
      user_id: dgaCurrentUserProfile.id,
      updated_at: new Date().toISOString()
    });
    // max_seats is useful in portable snapshots, but is not a dga_saves column.
    // Cloud resumes can recover the same count from the saved seats_config.
    delete payload.max_seats;
    const { data, error } = await dgaClient
      .from("dga_saves")
      .upsert(payload)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async function deleteCloudSave(saveId) {
    if (dgaIsOfflineDemo || !dgaClient) {
      return true;
    }
    const { error } = await dgaClient
      .from("dga_saves")
      .delete()
      .eq("save_id", saveId)
      .eq("user_id", dgaCurrentUserProfile.id);
    if (error) throw error;
    return true;
  }

  function touchRoomPresence(roomId) {
    return dgaClient.rpc("dga_fn_touch_room_presence", { p_room_id: roomId });
  }

  return {
    initSupabase: initSupabase,
    getClient: function () { return dgaClient; },
    //=========This code for "Host Recovery RPC Wrappers"=========
    touchRoomPresence,
    claimExpiredHost: (roomId, oldHostId) => dgaClient.rpc("dga_fn_claim_expired_host", {
      p_room_id: roomId, p_old_host_id: oldHostId
    }),
    //=========This code for "Host Recovery RPC Wrappers"=========
    isOfflineDemo: function () { return dgaIsOfflineDemo; },
    getCurrentProfile: function () { return dgaCurrentUserProfile; },
    isAuthTransitioning: function () { return dgaAuthTransition; },
    checkSavedRoomSessionReconnection,
    signInForInvite: signInForInvite,
    subscribeToRoomChannel: subscribeToRoomChannel,
    isRoomChannelConnected: () => dgaRoomChannelConnected,
    getActivePresenceUsers: () => dgaRoomChannelConnected && dgaActiveChannel
      ? Object.values(dgaActiveChannel.presenceState()).flat() : [],
    trackUserPresence,
    subscribeToLobbyRoomsChannel, unsubscribeFromLobbyRoomsChannel,
    broadcastRoomEvent: broadcastRoomEvent,
    clearRoomSession: clearRoomSession,
//=========This code for "Supabase Module Exports with Guest Profile Mutator"=========
    invokeEdgeFunction: invokeEdgeFunction,
    uploadAssetToMasterBucket: uploadAssetToMasterBucket,
//=========This code for "Supabase Module Exports with Auth Portal and SignOut Accessors"=========
    setGuestProfile: setGuestProfile,
    openAuthModal: openAuthModal,
    signOutUser: signOutUser,
    fetchUserSaves: fetchUserSaves,
    upsertCloudSave: upsertCloudSave,
    deleteCloudSave: deleteCloudSave
  };
})();
