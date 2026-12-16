//=========This code for "Game Catalog State and Active Rooms Store"=========
window.DGA_Lobby = (function () {
  //=========This code for "Offline demo catalog and connected catalog state"=========
  const dgaDemoCatalogGames = [
    {
      game_id: "dga_themind",
      title_en: "The Mind",
      title_ar: "العقل الواحد (The Mind)",
      description_en: "Silent cooperative number synchronization card game for 1-4 players.",
      description_ar: "لعبة بطاقات تعاونية صامتة لمزامنة الأرقام من 1 إلى 4 لاعبين.",
      cover_image_url: "",
      default_table_theme: "simple",
      min_players: 1,
      max_players: 4,
      game_mode: "coop",
      ai_tier_type: "local_rules",
      supports_campaign: false,
      manifest_path: "dga_games/dga_themind/dga_themind_manifest.json",
      is_published: true
    },
    {
      game_id: "dga_arkham",
      title_en: "Arkham Horror LCG",
      title_ar: "رعب أركام: لعبة البطاقات الحية",
      description_en: "Eldritch cooperative campaign investigation with custom playmats and chaos bag.",
      description_ar: "تحقيق تعاوني غامض بنظام الحملات مع لوحات اللاعبين وكيس الفوضى.",
      cover_image_url: "",
      default_table_theme: "horror",
      min_players: 1,
      max_players: 4,
      game_mode: "coop",
      ai_tier_type: "local_rules",
      supports_campaign: true,
      manifest_path: "dga_games/dga_arkham/dga_arkham_manifest.json",
      is_published: true
    }
  ];
  let dgaCatalogGames = [];
  //=========This code for "Offline demo catalog and connected catalog state"=========

  let dgaActiveRooms = [
    {
      room_id: "room-demo-01",
      room_code: "DGA101",
      game_id: "dga_themind",
      room_title: "Silent Masters Table",
      room_status: "waiting",
      active_table_theme: "simple",
      max_seats: 4,
      current_player_count: 2,
      started_at: new Date(Date.now() - 12 * 60000).toISOString()
    },
    {
      room_id: "room-demo-02",
      room_code: "DGA202",
      game_id: "dga_arkham",
      room_title: "Night of the Zealot - Scenario 1",
      room_status: "playing",
      active_table_theme: "horror",
      max_seats: 4,
      current_player_count: 3,
      started_at: new Date(Date.now() - 47 * 60000).toISOString()
    }
  ];

//=========This code for "Hybrid Save Manager State and Listener Guards"=========
  let dgaActiveSavesContextGameId = "all";
  let dgaReconciledSavesList = [];
  let dgaLobbyControlsBound = false;
  let dgaStagingControlsBound = false;
  let dgaLobbyRefreshTimer = null;
  let dgaLobbyLoadVersion = 0;
  let dgaReaperPending = false;
  let dgaLastReaperAttempt = 0;
  //=========This code for "Disabled Automatic Room Cleanup"=========
  const dgaAutomaticCleanupEnabled = false;
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);

  //=========This code for "RFC-4122 Standard UUID Generator for Supabase Saves"=========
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

  //=========This code for "Lobby Initialization and Multi-Criteria Filtering"=========
//=========This code for "Lobby Initialization and State Hydration"=========
  async function initLobby() {
    //=========This code for "Use demo catalog only in offline mode"=========
    if (window.DGA_Supabase?.isOfflineDemo()) dgaCatalogGames = dgaDemoCatalogGames.slice();
    //=========This code for "Use demo catalog only in offline mode"=========
    const hasInvite = new URLSearchParams(window.location.search).has("room");
    bindLobbyControls();
    bindStagingAndSaveControls();
    await loadCatalogAndRoomsFromServer();
    initLobbyRealtime();
    renderCatalogGrid();
    renderActiveRoomsList();
    startRoomDurationTicker();
    await checkUrlRoomParamOnBoot();
    if (!hasInvite) await window.DGA_Supabase?.checkSavedRoomSessionReconnection?.();
  }

  function initLobbyRealtime() {
    window.DGA_Supabase?.subscribeToLobbyRoomsChannel(() => {
      clearTimeout(dgaLobbyRefreshTimer);
      dgaLobbyRefreshTimer = setTimeout(() => {
        if (!document.getElementById("dga_lobby_container")?.classList.contains("dga_hidden")) {
          loadCatalogAndRoomsFromServer({ silent: true });
        }
      }, 250);
    });
  }

  async function loadCatalogAndRoomsFromServer(options = {}) {
    if (!window.DGA_Supabase || window.DGA_Supabase.isOfflineDemo() ||
        window.DGA_Supabase.isAuthTransitioning()) return;
    const client = window.DGA_Supabase.getClient();
    if (!client) return;
    const profile = window.DGA_Supabase.getCurrentProfile();
    const version = ++dgaLobbyLoadVersion;
    const showVeil = !options.silent && !document.getElementById("dga_lobby_container")?.classList.contains("dga_hidden");
    if (showVeil) window.DGA_Utilities?.showLoadingVeil();

//=========This code for "Direct Database Room Truth Loader Without Time Cutoff"=========
    try {
      //=========This code for "Load the actual published catalog including empty results"=========
      const { data: games, error: catalogError } = await client.from("dga_games_catalog").select("*").eq("is_published", true);
      if (version !== dgaLobbyLoadVersion || window.DGA_Supabase.isAuthTransitioning() || profile !== window.DGA_Supabase.getCurrentProfile()) return;
      if (catalogError) console.warn("[DGA_Lobby] Catalog load failed:", catalogError.message);
      else dgaCatalogGames = games || [];
      //=========This code for "Load the actual published catalog including empty results"=========

      const { data: rooms, error, status } = await client
        .from("dga_rooms")
        .select("*")
        .order("started_at", { ascending: false });

      if (version !== dgaLobbyLoadVersion || window.DGA_Supabase.isAuthTransitioning() || profile !== window.DGA_Supabase.getCurrentProfile()) return;
      if (error) {
        const reason = status === 401 ? "Room list access was denied for the current session." : error.message;
        console.warn("[DGA_Lobby] Keeping the previous room list:", reason);
      } else if (rooms) {
        dgaActiveRooms = rooms;
        runRoomReaper();
      }
    } catch (error) {
      console.warn("[DGA_Lobby] Keeping the previous room list:", error);
    } finally {
      if (showVeil) window.DGA_Utilities?.hideLoadingVeil();
    }
    const list = document.getElementById("dga_active_rooms_list");
    const scrollTop = list?.scrollTop || 0;
    renderCatalogGrid();
    renderActiveRoomsList();
    if (list) list.scrollTop = scrollTop;
  }

  async function runRoomReaper() {
    const supabase = window.DGA_Supabase;
    if (!dgaAutomaticCleanupEnabled || dgaReaperPending || Date.now() - dgaLastReaperAttempt < 600000 ||
        !supabase || supabase.isOfflineDemo() ||
        !dgaActiveRooms.some((room) => Object.hasOwn(room, "dga_host_heartbeat_at"))) return;
    const client = supabase.getClient();
    if (!client) return;
    dgaReaperPending = true;
    dgaLastReaperAttempt = Date.now();
    try {
      const { error } = await client.rpc("dga_fn_reap_zombie_rooms");
      if (error) console.warn("[DGA_Lobby] Room cleanup unavailable:", error);
    } catch (error) { console.warn("[DGA_Lobby] Room cleanup unavailable:", error); }
    finally { dgaReaperPending = false; }
  }

//=========This code for "Guarded Lobby Controls Binding Preventing Duplicate Listeners"=========
  function bindLobbyControls() {
    const searchInput = document.getElementById("dga_lobby_search_input");
    if (searchInput) {
      searchInput.value = "";
    }
    if (dgaLobbyControlsBound) return;
    dgaLobbyControlsBound = true;
    const modeSelect = document.getElementById("dga_lobby_filter_mode");
    const playersSelect = document.getElementById("dga_lobby_filter_players");
    const campaignCheck = document.getElementById("dga_lobby_filter_campaign");
    const hostBtn = document.getElementById("dga_btn_host_new_room");

    const triggerFilter = function () {
      renderCatalogGrid();
      renderActiveRoomsList();
    };

    if (searchInput) searchInput.addEventListener("input", triggerFilter);

    //=========This code for "Manual Catalog Thumbnail Size Switcher (Large/Medium/Small)"=========
    const gridEl = document.getElementById("dga_catalog_grid");
    const switcher = document.getElementById("dga_catalog_view_switcher");
    if (gridEl && switcher) {
      const applyCatalogViewSize = (size) => {
        const next = (size === "md" || size === "sm") ? size : "lg";
        gridEl.classList.remove("dga_catalog_view_lg", "dga_catalog_view_md", "dga_catalog_view_sm");
        gridEl.classList.add("dga_catalog_view_" + next);
        switcher.querySelectorAll(".dga_catalog_view_btn").forEach((btn) => {
          btn.classList.toggle("dga_catalog_view_active", btn.dataset.viewSize === next);
        });
        try { localStorage.setItem("dga_catalog_view_size", next); } catch (_) {}
      };
      let savedSize = "lg";
      try { savedSize = localStorage.getItem("dga_catalog_view_size") || "lg"; } catch (_) {}
      applyCatalogViewSize(savedSize);
      switcher.addEventListener("click", (e) => {
        const btn = e.target.closest(".dga_catalog_view_btn[data-view-size]");
        if (btn) applyCatalogViewSize(btn.dataset.viewSize);
      });
    }
    //=========This code for "Manual Catalog Thumbnail Size Switcher (Large/Medium/Small)"=========
    if (modeSelect) modeSelect.addEventListener("change", triggerFilter);
    if (playersSelect) playersSelect.addEventListener("change", triggerFilter);
    if (campaignCheck) campaignCheck.addEventListener("change", triggerFilter);

    //=========This code for "Lobby Host and Save Manager Button Bindings"=========
    if (hostBtn) {
      hostBtn.addEventListener("click", function () {
        const defaultGame = dgaCatalogGames[0];
        if (defaultGame) createAndLaunchRoom(defaultGame.game_id);
      });
    }

    const lobbySavesBtn = document.getElementById("dga_btn_lobby_saves");
    if (lobbySavesBtn) {
      lobbySavesBtn.addEventListener("click", function () {
        openSavesModal("all");
      });
    }
  }

//=========This code for "Trimmed Lobby Search Query Evaluation"=========
  function getFilteredGames() {
    const query = (document.getElementById("dga_lobby_search_input")?.value || "").toLowerCase().trim();
    const mode = document.getElementById("dga_lobby_filter_mode")?.value || "all";
    const minCount = parseInt(document.getElementById("dga_lobby_filter_players")?.value || "0", 10);
    const campaignOnly = document.getElementById("dga_lobby_filter_campaign")?.checked || false;

    return dgaCatalogGames.filter(function (g) {
      const matchesText =
        g.title_en.toLowerCase().includes(query) ||
        g.title_ar.toLowerCase().includes(query) ||
        g.game_id.toLowerCase().includes(query);
      const matchesMode = mode === "all" || g.game_mode === mode;
      const matchesPlayers = minCount === 0 || g.max_players >= minCount;
      const matchesCampaign = !campaignOnly || g.supports_campaign === true;
      return matchesText && matchesMode && matchesPlayers && matchesCampaign;
    });
  }

  //=========This code for "Manage animated lobby cover lifecycles"=========
  let dgaCoverDisposers = [], dgaCoverObserver = null, dgaCoverGeneration = 0;
  const dgaCoverLookups = new Map();
  //=========This code for "Stop Lobby Cover Stages and Clear Stale Cover Lookups"=========
  function stopLobbyCovers() { dgaCoverDisposers.forEach(dispose => dispose()); dgaCoverDisposers = []; dgaCoverLookups.clear(); }
  //=========This code for "Stop Lobby Cover Stages and Clear Stale Cover Lookups"=========
  function lookupCover(gameId) {
    if (dgaCoverLookups.has(gameId)) return dgaCoverLookups.get(gameId);
    const client = window.DGA_Supabase?.getClient?.();
    if (!client || window.DGA_Supabase?.isOfflineDemo?.()) return Promise.resolve(null);
    const pending = client.from("dga_card_templates").select("layer_stack_config").eq("game_id", gameId).eq("template_id", gameId + "_cover_tpl").maybeSingle().then(result => {
      if (result.error) { dgaCoverLookups.delete(gameId); console.warn("[DGA_Lobby] Cover lookup failed:", result.error); return null; }
      return result.data?.layer_stack_config || null;
    }, error => { dgaCoverLookups.delete(gameId); console.warn("[DGA_Lobby] Cover lookup failed:", error); return null; });
    dgaCoverLookups.set(gameId, pending); return pending;
  }
  //=========This code for "Manage animated lobby cover lifecycles"=========
  //=========This code for "Rendering Game Catalog Cards and Live Waiting Rooms"=========
  function renderCatalogGrid() {
    const gridEl = document.getElementById("dga_catalog_grid");
    if (!gridEl) return;
    //=========This code for "Stop previous lobby cover stages"=========
    stopLobbyCovers();
    const generation = ++dgaCoverGeneration, lobby = document.getElementById("dga_lobby_container");
    if (lobby && !dgaCoverObserver) {
      dgaCoverObserver = new MutationObserver(() => { if (lobby.classList.contains("dga_hidden")) { ++dgaCoverGeneration; stopLobbyCovers(); } else renderCatalogGrid(); });
      dgaCoverObserver.observe(lobby, { attributes:true, attributeFilter:["class"] });
    }
    //=========This code for "Stop previous lobby cover stages"=========
    gridEl.innerHTML = "";

    const lang = window.DGA_I18n ? window.DGA_I18n.getLanguage() : "en";
    const filtered = getFilteredGames();

    filtered.forEach(function (game) {
      const card = document.createElement("article");
      card.className = "dga_game_card";
      const title = lang === "ar" ? game.title_ar : game.title_en;
      const desc = lang === "ar" ? game.description_ar : game.description_en;

//=========This code for "Split Rules and Launch Buttons on Lobby Catalog Cards"=========
          const tr = (key, fallback) => window.DGA_I18n?.translate(key) || fallback;
          const rulesLabel = tr("rules", "Rules");
          const launchLabel = tr("launch", "Launch");

          card.innerHTML =
            '<div class="dga_game_cover_box">' + escapeHtml(title) + "</div>" +
            '<div class="dga_game_card_body">' +
              "<h3>" + escapeHtml(title) + "</h3>" +
              "<p style=\"font-size:0.8rem;color:#9aa5b8;\">" + escapeHtml(desc) + "</p>" +
              '<div class="dga_game_meta_tags">' +
                "<span>" + escapeHtml(game.min_players) + "-" + escapeHtml(game.max_players) + " " + tr("label_players", "Players") + "</span>" +
                "<span>" + tr("label_mode", "Mode") + ": " + escapeHtml(game.game_mode) + "</span>" +
                (game.supports_campaign ? "<span>" + tr("label_campaign", "Campaign") + "</span>" : "") +
              "</div>" +
              '<div class="dga_game_card_actions">' +
                '<button class="dga_btn dga_btn_card_rules" data-dga-rules-id="' + escapeHtml(game.game_id) + '">' +
                  '<span class="dga_btn_icon">📖</span> ' + rulesLabel +
                '</button>' +
                '<button class="dga_btn dga_btn_primary dga_btn_card_launch" data-dga-launch-id="' + escapeHtml(game.game_id) + '">' +
                  '<span class="dga_btn_icon">🚀</span> ' + launchLabel +
                '</button>' +
              '</div>' +
            "</div>";

          //=========This code for "Uniform catalog cover images"=========
          const cover = card.querySelector(".dga_game_cover_box");
          cover.style.cssText = "height:auto;aspect-ratio:3 / 4;width:100%;position:relative;overflow:hidden;padding:0";
          if (game.cover_image_url) {
            const image = document.createElement("img");
            image.alt = title || "";
            image.style.cssText = "width:100%;height:100%;object-fit:cover;display:block";
            image.onerror = () => image.remove();
            let url = game.cover_image_url;
            if (!/^(https?:|data:|blob:)/i.test(url) && !url.startsWith("/")) {
              const storage = window.DGA_Supabase?.getClient?.()?.storage?.from("dga_assets");
              if (storage) url = storage.getPublicUrl(url).data.publicUrl;
            }
            image.onload = () => { if (!cover.dataset.coverMounted && generation === dgaCoverGeneration) { cover.textContent = ""; cover.appendChild(image); } };
            image.src = url;
          }
          //=========This code for "Load Single Cover Template Per Game Without Empty Placeholder Override"=========
          const hasCoverVisuals = cfg => Boolean(cfg && (
            cfg.layers?.length ||
            cfg.base_image_url ||
            (cfg.base_pattern && cfg.base_pattern !== "none") ||
            (cfg.base_color && cfg.base_color !== "#101827")
          ));
          let activeCoverDispose = null;
          dgaCoverDisposers.push(() => { activeCoverDispose?.(); activeCoverDispose = null; });
          const mountCover = config => {
            if (!config || !(config.layers?.length || config.base_color || config.base_image_url || config.base_pattern) || generation !== dgaCoverGeneration || !cover.isConnected || lobby?.classList.contains("dga_hidden") || !window.DGA_DevCoverStudio?.mountCoverStage) return;
            activeCoverDispose?.();
            cover.dataset.coverMounted = "true";
            activeCoverDispose = window.DGA_DevCoverStudio.mountCoverStage(cover, config, lang);
          };
          const cachedTpl = window.DGA_CardRenderer?.getTemplateById?.(game.game_id + "_cover_tpl")?.layer_stack_config;
          const studioCfg = game.table_layout_config?.__cover_studio;
          const initialCfg = hasCoverVisuals(cachedTpl) ? cachedTpl : (hasCoverVisuals(studioCfg) ? studioCfg : null);
          if (initialCfg) requestAnimationFrame(() => mountCover(initialCfg));
          lookupCover(game.game_id).then(tplCfg => {
            if (hasCoverVisuals(tplCfg)) mountCover(tplCfg);
            else if (!initialCfg && studioCfg) mountCover(studioCfg);
          });
          //=========This code for "Load Single Cover Template Per Game Without Empty Placeholder Override"=========
          //=========This code for "Uniform catalog cover images"=========

          const rulesBtn = card.querySelector(".dga_btn_card_rules");
          if (rulesBtn) {
            rulesBtn.addEventListener("click", function (e) {
              e.stopPropagation();
              if (window.DGA_Utilities && typeof window.DGA_Utilities.openRulebookForGame === "function") {
                window.DGA_Utilities.openRulebookForGame(game.game_id);
              }
            });
          }

          const launchBtn = card.querySelector(".dga_btn_card_launch");
          if (launchBtn) {
            launchBtn.addEventListener("click", function (e) {
              e.stopPropagation();
              createAndLaunchRoom(game.game_id);
            });
          }

      gridEl.appendChild(card);
    });
  }

//=========This code for "Active Rooms List with One-Click Termination for Ghost Rooms"=========
  function renderActiveRoomsList() {
    const listEl = document.getElementById("dga_active_rooms_list");
    if (!listEl) return;
    listEl.innerHTML = "";

    const query = (document.getElementById("dga_lobby_search_input")?.value || "").toLowerCase();
    const curProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : null;
    const isAdminOrDev = curProfile && (curProfile.is_developer || curProfile.account_role === "admin");
    const tr = (key, fallback) => window.DGA_I18n?.translate(key) || fallback;

    dgaActiveRooms
      .filter(function (r) {
        return (
          r.room_title.toLowerCase().includes(query) ||
          r.room_code.toLowerCase().includes(query)
        );
      })
      .forEach(function (room) {
        const item = document.createElement("div");
        item.className = "dga_room_item";
        item.dataset.roomId = room.room_id;
        const mins = calculateElapsedMinutes(room.started_at);
        const isMyRoom = curProfile && curProfile.id === room.host_user_id;
        const canTerminate = isMyRoom || isAdminOrDev;

        item.innerHTML =
          "<div>" +
            "<strong>[" + escapeHtml(room.room_code) + "] " + escapeHtml(room.room_title) + "</strong>" +
            '<div style="font-size:0.75rem;color:#9aa5b8;">' +
              tr("label_seats", "Seats") + ": " + escapeHtml(room.current_player_count) + "/" + escapeHtml(room.max_seats) +
              " | " + tr("label_status", "Status") + ": " + escapeHtml(["waiting", "playing"].includes(room.room_status) ? tr("status_" + room.room_status, room.room_status) : room.room_status) +
              " | <span class=\"dga_room_timer\" data-dga-started=\"" + escapeHtml(room.started_at) + "\">" + mins + "m</span>" +
            "</div>" +
          "</div>" +
          '<div style="display:flex;gap:6px;align-items:center;">' +
            '<button class="dga_btn dga_btn_secondary dga_btn_join_room">' + tr("join", "Join") + '</button>' +
            (canTerminate ? '<button class="dga_btn dga_btn_danger dga_btn_terminate_room" title="Terminate Room" style="padding:4px 8px;font-size:0.8rem;background:#7f1d1d;border-color:#991b1b;">✖</button>' : '') +
          '</div>';

        item.querySelector(".dga_btn_join_room").addEventListener("click", function () {
          joinExistingRoom(room);
        });

        const termBtn = item.querySelector(".dga_btn_terminate_room");
        if (termBtn) {
          termBtn.addEventListener("click", async function (e) {
            e.stopPropagation();
            if (confirm("Terminate and close Room [" + room.room_code + "]?")) {
              await terminateRoom(room);
            }
          });
        }

        listEl.appendChild(item);
      });
  }

//=========This code for "Hard Purge Room Termination via DGA_Rooms"=========
  async function terminateRoom(room) {
    if (window.DGA_Rooms && typeof window.DGA_Rooms.purgeRoomFromSupabase === "function") {
      if (!await window.DGA_Rooms.purgeRoomFromSupabase(room.room_id)) {
        window.DGA_Utilities?.showCustomDialog({ icon: "⚠️", title: "Room not closed", message: "The room could not be closed. Please try again." });
        return;
      }
      dgaActiveRooms = dgaActiveRooms.filter(function (r) { return r.room_id !== room.room_id; });
      renderActiveRoomsList();
    }
  }

  //=========This code for "Room Creation, Joining and Live Duration Ticker"=========
  function calculateElapsedMinutes(startedAtIso) {
    if (!startedAtIso) return 0;
    const diffMs = Date.now() - new Date(startedAtIso).getTime();
    return Math.max(0, Math.floor(diffMs / 60000));
  }

  function startRoomDurationTicker() {
    setInterval(function () {
      runRoomReaper();
      const nodes = document.querySelectorAll(".dga_room_timer");
      nodes.forEach(function (node) {
        const started = node.getAttribute("data-dga-started");
        node.textContent = calculateElapsedMinutes(started) + "m";
      });
    }, 30000);
  }

//=========This code for "Room Creation and Staging Delegated to DGA_Rooms"=========
  function createAndLaunchRoom(gameId, optionalSavedSnapshot) {
    if (window.DGA_Rooms && typeof window.DGA_Rooms.createAndLaunchRoom === "function") {
      window.DGA_Rooms.createAndLaunchRoom(gameId, optionalSavedSnapshot);
    }
  }

  function joinExistingRoom(roomObj) {
    window.DGA_TableFeatures?.unlockAudio();
    const gameMeta = dgaCatalogGames.find(function (g) { return g.game_id === roomObj.game_id; });
    if (!gameMeta) return;

    promptGuestEntrance(function () {
      if (roomObj.room_status === "waiting" && window.DGA_Rooms) {
        window.DGA_Rooms.openStagingRoom(gameMeta, roomObj);
      } else if (window.DGA_Loader) {
        window.DGA_Loader.launchGame(gameMeta, roomObj);
      }
    });
  }

  //=========This code for "Hybrid Saves Manager, 5-Tier Sync and TTS JSON Handling"=========
  function getLocalSavesKey(userId) {
    return "dga_saves_local_" + (userId || "guest");
  }

  function getLocalSaves(userId) {
    try {
      const raw = localStorage.getItem(getLocalSavesKey(userId));
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveLocalSaves(userId, savesArray) {
    try {
      localStorage.setItem(getLocalSavesKey(userId), JSON.stringify(savesArray || []));
    } catch (e) {
      console.error("[DGA_Lobby] Error writing local saves:", e);
    }
  }

  async function openSavesModal(gameId) {
    dgaActiveSavesContextGameId = gameId || "all";
    const modal = document.getElementById("dga_saves_modal");
    const badge = document.getElementById("dga_saves_game_badge");
    const createBar = document.getElementById("dga_saves_create_bar");

    if (badge) {
      badge.textContent = "Game: " + (gameId && gameId !== "all" ? gameId : "All Games");
    }

    const currentGame = window.DGA_Loader ? window.DGA_Loader.getCurrentGame() : null;
    if (createBar) {
      if (currentGame) createBar.classList.remove("dga_hidden");
      else createBar.classList.add("dga_hidden");
    }

    if (modal) modal.classList.remove("dga_hidden");
    await loadAndReconcileSaves();
  }

  function closeSavesModal() {
    const modal = document.getElementById("dga_saves_modal");
    if (modal) modal.classList.add("dga_hidden");
  }

  async function loadAndReconcileSaves() {
    const statusLabel = document.getElementById("dga_saves_sync_status_label");
    if (statusLabel) statusLabel.textContent = "Reconciling local and cloud saves...";

    const currentProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : { id: "00000000-0000-0000-0000-000000000001" };
    const localList = getLocalSaves(currentProfile.id);
    let cloudList = [];

    if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
      cloudList = await window.DGA_Supabase.fetchUserSaves(dgaActiveSavesContextGameId);
    }

    const map = new Map();

    localList.forEach(function (loc) {
      if (dgaActiveSavesContextGameId !== "all" && loc.game_id !== dgaActiveSavesContextGameId) return;
      map.set(loc.save_id, {
        save_id: loc.save_id,
        game_id: loc.game_id,
        save_title: loc.save_title,
        localData: loc,
        cloudData: null,
        syncStatus: "local_only",
        updated_at: loc.updated_at
      });
    });

    cloudList.forEach(function (cld) {
      if (dgaActiveSavesContextGameId !== "all" && cld.game_id !== dgaActiveSavesContextGameId) return;
      if (map.has(cld.save_id)) {
        const item = map.get(cld.save_id);
        item.cloudData = cld;
        const localTime = new Date(item.localData.updated_at).getTime();
        const cloudTime = new Date(cld.updated_at).getTime();
        const delta = Math.abs(localTime - cloudTime);

        if (delta < 2000) {
          item.syncStatus = "synced";
        } else if (cloudTime > localTime) {
          item.syncStatus = "cloud_newer";
          item.updated_at = cld.updated_at;
        } else {
          item.syncStatus = "local_newer";
        }
      } else {
        map.set(cld.save_id, {
          save_id: cld.save_id,
          game_id: cld.game_id,
          save_title: cld.save_title,
          localData: null,
          cloudData: cld,
          syncStatus: "cloud_only",
          updated_at: cld.updated_at
        });
      }
    });

    dgaReconciledSavesList = Array.from(map.values()).sort(function (a, b) {
      return new Date(b.updated_at) - new Date(a.updated_at);
    });

    if (statusLabel) {
      const unsynced = dgaReconciledSavesList.filter(function (s) { return s.syncStatus !== "synced"; }).length;
      statusLabel.textContent = unsynced === 0
        ? "✅ All saves are in sync with cloud."
        : "⚠️ " + unsynced + " save(s) require synchronization.";
    }

    renderSavesGrid(dgaReconciledSavesList);
  }

  function renderSavesGrid(savesList) {
    const gridEl = document.getElementById("dga_saves_grid");
    const emptyEl = document.getElementById("dga_saves_empty_state");
    if (!gridEl) return;
    gridEl.innerHTML = "";

    if (!savesList || savesList.length === 0) {
      if (emptyEl) emptyEl.style.display = "block";
      return;
    }
    if (emptyEl) emptyEl.style.display = "none";

    savesList.forEach(function (item) {
      const card = document.createElement("div");
      card.className = "dga_save_card";

      let badgeClass = "badge_synced";
      let badgeText = "✅ In Sync";
      if (item.syncStatus === "cloud_newer") { badgeClass = "badge_cloud_newer"; badgeText = "☁️ Cloud Newer"; }
      else if (item.syncStatus === "local_newer") { badgeClass = "badge_local_newer"; badgeText = "💻 Local Newer"; }
      else if (item.syncStatus === "cloud_only") { badgeClass = "badge_cloud_only"; badgeText = "☁️ Cloud Only"; }
      else if (item.syncStatus === "local_only") { badgeClass = "badge_local_only"; badgeText = "💻 Local Only"; }

      const dateStr = new Date(item.updated_at).toLocaleString();
      const payloadSource = item.cloudData || item.localData;

      card.innerHTML =
        '<div class="dga_save_card_header">' +
          '<span class="dga_save_card_title">' + escapeHtml(item.save_title) + '</span>' +
          '<span class="dga_save_sync_badge ' + badgeClass + '">' + badgeText + '</span>' +
        '</div>' +
        '<div class="dga_save_card_meta">' +
          '<span><strong>Game:</strong> ' + escapeHtml(item.game_id) + '</span>' +
          '<span><strong>Updated:</strong> ' + escapeHtml(dateStr) + '</span>' +
        '</div>' +
        '<div class="dga_save_card_actions">' +
          '<button class="dga_btn dga_btn_primary dga_btn_save_load" data-save-id="' + escapeHtml(item.save_id) + '">▶️ Resume</button>' +
          '<button class="dga_btn dga_btn_secondary dga_btn_save_export" data-save-id="' + escapeHtml(item.save_id) + '" title="Export Tabletop Simulator Style .json">📥</button>' +
          '<button class="dga_btn dga_btn_danger dga_btn_save_delete" data-save-id="' + escapeHtml(item.save_id) + '" title="Delete Save">🗑️</button>' +
        '</div>';

      const loadBtn = card.querySelector(".dga_btn_save_load");
      if (loadBtn) {
        loadBtn.addEventListener("click", function () {
          closeSavesModal();
          createAndLaunchRoom(item.game_id, payloadSource);
        });
      }

      const exportBtn = card.querySelector(".dga_btn_save_export");
      if (exportBtn) {
        exportBtn.addEventListener("click", function () {
          exportSaveToTTSJson(payloadSource);
        });
      }

      const deleteBtn = card.querySelector(".dga_btn_save_delete");
      if (deleteBtn) {
        deleteBtn.addEventListener("click", async function () {
          if (confirm("Delete save: '" + item.save_title + "'?")) {
            await deleteSaveRecord(item);
          }
        });
      }

      gridEl.appendChild(card);
    });
  }

  async function syncAllSaves() {
    const statusLabel = document.getElementById("dga_saves_sync_status_label");
    if (statusLabel) statusLabel.textContent = "Syncing all saves across cloud and device...";

    const currentProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : { id: "00000000-0000-0000-0000-000000000001" };
    let localSaves = getLocalSaves(currentProfile.id);

    for (let i = 0; i < dgaReconciledSavesList.length; i++) {
      const item = dgaReconciledSavesList[i];
      if (item.syncStatus === "cloud_only" || item.syncStatus === "cloud_newer") {
        localSaves = localSaves.filter(function (s) { return s.save_id !== item.save_id; });
        localSaves.push(item.cloudData);
      } else if (item.syncStatus === "local_only" || item.syncStatus === "local_newer") {
        if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
          try {
            const savedRow = await window.DGA_Supabase.upsertCloudSave(item.localData);
            localSaves = localSaves.filter(function (s) { return s.save_id !== item.save_id; });
            localSaves.push(savedRow);
          } catch (err) {
            console.error("[DGA_Lobby] Error uploading save to cloud:", err);
          }
        }
      }
    }

    saveLocalSaves(currentProfile.id, localSaves);
    await loadAndReconcileSaves();
    if (statusLabel) statusLabel.textContent = "✅ All saves successfully synchronized!";
  }

  async function saveCurrentMatchFromTable() {
    const input = document.getElementById("dga_saves_new_title_input");
    const customTitle = input ? input.value : "";
    if (!window.DGA_Loader || typeof window.DGA_Loader.exportCurrentTableSnapshot !== "function") return;

    //=========This code for "Valid RFC-4122 UUID Save ID Assignment"=========
    const snapshot = window.DGA_Loader.exportCurrentTableSnapshot(customTitle);
    if (!snapshot) return;

    snapshot.save_id = (snapshot.save_id && isValidUuid(snapshot.save_id)) ? snapshot.save_id : generateStandardUuid();
    const currentProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : { id: "00000000-0000-0000-0000-000000000001" };

    const localList = getLocalSaves(currentProfile.id);
    localList.unshift(snapshot);
    saveLocalSaves(currentProfile.id, localList);

    if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
      try {
        await window.DGA_Supabase.upsertCloudSave(snapshot);
      } catch (err) {
        console.error("[DGA_Lobby] Error saving to Supabase:", err);
      }
    }

    if (input) input.value = "";
    if (window.DGA_Utilities) {
      window.DGA_Utilities.pushActionLog({
        en: "💾 Saved match snapshot: " + snapshot.save_title,
        ar: "💾 تم حفظ نسخة المباراة: " + snapshot.save_title
      });
    }
    await loadAndReconcileSaves();
  }

  async function deleteSaveRecord(item) {
    const currentProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : { id: "00000000-0000-0000-0000-000000000001" };
    let localList = getLocalSaves(currentProfile.id);
    localList = localList.filter(function (s) { return s.save_id !== item.save_id; });
    saveLocalSaves(currentProfile.id, localList);

    if (item.cloudData && window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
      try {
        await window.DGA_Supabase.deleteCloudSave(item.save_id);
      } catch (err) {
        console.error("[DGA_Lobby] Error deleting cloud save:", err);
      }
    }
    await loadAndReconcileSaves();
  }

  function exportSaveToTTSJson(saveObj) {
    if (!saveObj) return;
    const jsonStr = JSON.stringify(saveObj, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "dga_save_" + (saveObj.game_id || "game") + "_" + Date.now() + ".json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function importSaveFromTTSJson(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async function (e) {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!parsed.game_id || !parsed.public_board_state) {
          alert("Invalid DGA save file format.");
          return;
        }
        //=========This code for "Imported Save File Standard UUID Guarantee"=========
        parsed.save_id = (parsed.save_id && isValidUuid(parsed.save_id)) ? parsed.save_id : generateStandardUuid();
        parsed.updated_at = new Date().toISOString();
        const currentProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : { id: "00000000-0000-0000-0000-000000000001" };
        const localList = getLocalSaves(currentProfile.id);
        localList.unshift(parsed);
        saveLocalSaves(currentProfile.id, localList);
        await loadAndReconcileSaves();
      } catch (err) {
        alert("Failed to parse JSON save file: " + err.message);
      }
    };
    reader.readAsText(file);
  }

//=========This code for "Guarded Staging and Save Controls Binding"=========
  function bindStagingAndSaveControls() {
    if (dgaStagingControlsBound) return;
    dgaStagingControlsBound = true;
    const closeStagingBtn = document.getElementById("dga_btn_close_staging");
    const cancelStagingBtn = document.getElementById("dga_btn_cancel_staging");
    const launchTableBtn = document.getElementById("dga_btn_staging_launch_table");
    const copyInviteBtn = document.getElementById("dga_btn_copy_invite_link");
    const inviteInput = document.getElementById("dga_staging_invite_url");

    if (closeStagingBtn) closeStagingBtn.addEventListener("click", () => window.DGA_Rooms && window.DGA_Rooms.closeStagingRoom());
    if (cancelStagingBtn) cancelStagingBtn.addEventListener("click", () => window.DGA_Rooms && window.DGA_Rooms.closeStagingRoom());
    if (launchTableBtn) launchTableBtn.addEventListener("click", () => window.DGA_Rooms && window.DGA_Rooms.launchStagedRoomToTable());

    const countSelect = document.getElementById("dga_staging_player_count_select");
    if (countSelect) {
      countSelect.addEventListener("change", function (e) {
        const val = parseInt(e.target.value, 10);
        if (val > 0) window.DGA_Rooms?.resizeStagingRoom(val);
      });
    }

    if (copyInviteBtn && inviteInput) {
      copyInviteBtn.addEventListener("click", function () {
        inviteInput.select();
        navigator.clipboard.writeText(inviteInput.value).then(function () {
          const original = copyInviteBtn.textContent;
          copyInviteBtn.textContent = "✅ Link Copied!";
          setTimeout(function () { copyInviteBtn.textContent = original; }, 2000);
        });
      });
    }

    const closeSavesBtn = document.getElementById("dga_btn_close_saves");
    const saveCurrentBtn = document.getElementById("dga_btn_save_current_match");
    const syncAllBtn = document.getElementById("dga_btn_sync_all_saves");
    const importBtn = document.getElementById("dga_btn_import_tts_json");
    const fileInput = document.getElementById("dga_saves_file_import_input");

    if (closeSavesBtn) closeSavesBtn.addEventListener("click", closeSavesModal);
    if (saveCurrentBtn) saveCurrentBtn.addEventListener("click", saveCurrentMatchFromTable);
    if (syncAllBtn) syncAllBtn.addEventListener("click", syncAllSaves);

    if (importBtn && fileInput) {
      importBtn.addEventListener("click", function () { fileInput.click(); });
      fileInput.addEventListener("change", function (e) {
        if (e.target.files && e.target.files[0]) {
          importSaveFromTTSJson(e.target.files[0]);
          e.target.value = "";
        }
      });
    }
  }

  //=========This code for "URL Room Invite Query Parameter Boot Detection"=========
  async function checkUrlRoomParamOnBoot() {
    const params = new URLSearchParams(window.location.search);
    const roomCode = params.get("room");
    if (!roomCode) return;
    params.delete("room");
    const remainingQuery = params.toString();
    window.history.replaceState({}, document.title, window.location.pathname + (remainingQuery ? "?" + remainingQuery : "") + window.location.hash);

    let targetRoom = dgaActiveRooms.find(function (r) {
      return String(r.room_code) === String(roomCode);
    });

    if (!targetRoom && window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
      const client = window.DGA_Supabase.getClient();
      if (client) {
        try {
          const { data: dbRoom } = await client.from("dga_rooms").select("*").eq("room_code", roomCode).maybeSingle();
          if (dbRoom) {
            targetRoom = dbRoom;
            dgaActiveRooms.unshift(dbRoom);
          }
        } catch (e) {
          console.error("[DGA_Lobby] Error querying room by code:", e);
        }
      }
    }

//=========This code for "Guest Nickname Modal Prompt and Dynamic Routing on Boot"=========
    if (targetRoom) {
      if (typeof targetRoom.seats_config === "string") {
        try { targetRoom.seats_config = JSON.parse(targetRoom.seats_config); } catch (e) {}
      }
      if (typeof targetRoom.public_board_state === "string") {
        try { targetRoom.public_board_state = JSON.parse(targetRoom.public_board_state); } catch (e) {}
      }

      let gameMeta = dgaCatalogGames.find(function (g) { return g.game_id === targetRoom.game_id; });
      if (!gameMeta && window.DGA_Supabase) {
        const client = window.DGA_Supabase.getClient();
        if (client) {
          try {
            const { data: dbGame } = await client.from("dga_games_catalog").select("*").eq("game_id", targetRoom.game_id).maybeSingle();
            if (dbGame) gameMeta = dbGame;
          } catch (e) {}
        }
      }
      if (!gameMeta) return;

//=========This code for "Guest Routing via DGA_Rooms Staging Gate"=========
      promptGuestEntrance(function () {
        if (targetRoom.room_status === "playing") {
          if (window.DGA_Loader) window.DGA_Loader.launchGame(gameMeta, targetRoom);
        } else {
          if (window.DGA_Rooms) {
            window.DGA_Rooms.openStagingRoom(gameMeta, targetRoom);
          }
        }
      });
    }
  }

//=========This code for "Guest Nickname or Registered Account Authentication Gateway"=========
  function promptGuestEntrance(onProceed) {
    const currentProfile = window.DGA_Supabase ? window.DGA_Supabase.getCurrentProfile() : null;
    const nickname = currentProfile?.dga_username?.trim() || "";
    const hasSavedNickname = currentProfile?.guest_nickname_chosen === true ||
      (nickname && !/^Guest_(?:Player|\d+)$/i.test(nickname));
    if (currentProfile && (currentProfile.account_role !== "guest" || hasSavedNickname)) {
      onProceed();
      return;
    }

    const modal = document.getElementById("dga_guest_join_modal");
    const panelNickname = document.getElementById("dga_guest_panel_nickname");
    const panelLogin = document.getElementById("dga_guest_panel_login");
    const nickInput = document.getElementById("dga_guest_nickname_input");
    const confirmGuestBtn = document.getElementById("dga_btn_confirm_guest_join");
    const toggleLoginBtn = document.getElementById("dga_btn_toggle_login_mode");
    const backToGuestBtn = document.getElementById("dga_btn_back_to_guest_mode");
    const loginEmailInput = document.getElementById("dga_guest_login_email");
    const loginPassInput = document.getElementById("dga_guest_login_password");
    const loginSubmitBtn = document.getElementById("dga_btn_submit_account_login");
    const loginErrorEl = document.getElementById("dga_guest_login_error");

    if (!modal) {
      onProceed();
      return;
    }

    if (panelNickname) panelNickname.classList.remove("dga_hidden");
    if (panelLogin) panelLogin.classList.add("dga_hidden");
    if (loginErrorEl) loginErrorEl.classList.add("dga_hidden");
    modal.classList.remove("dga_hidden");

    if (nickInput) {
      nickInput.value = nickname;
      nickInput.select();
      setTimeout(function () { nickInput.focus(); }, 100);
    }

    if (toggleLoginBtn) {
      toggleLoginBtn.onclick = function () {
        if (panelNickname) panelNickname.classList.add("dga_hidden");
        if (panelLogin) panelLogin.classList.remove("dga_hidden");
        if (loginEmailInput) loginEmailInput.focus();
      };
    }

    if (backToGuestBtn) {
      backToGuestBtn.onclick = function () {
        if (panelLogin) panelLogin.classList.add("dga_hidden");
        if (panelNickname) panelNickname.classList.remove("dga_hidden");
        if (nickInput) nickInput.focus();
      };
    }

    function cleanupAndProceed() {
      modal.classList.add("dga_hidden");
      if (confirmGuestBtn) confirmGuestBtn.removeEventListener("click", handleGuestConfirm);
      if (nickInput) nickInput.removeEventListener("keydown", handleNickKey);
      onProceed();
    }

    function handleGuestConfirm() {
      const nickname = nickInput ? nickInput.value.trim() : "";
      if (window.DGA_Supabase && typeof window.DGA_Supabase.setGuestProfile === "function") {
        window.DGA_Supabase.setGuestProfile(nickname);
      }
      cleanupAndProceed();
    }

    function handleNickKey(e) {
      if (e.key === "Enter") {
        e.preventDefault();
        handleGuestConfirm();
      }
    }

    if (confirmGuestBtn) confirmGuestBtn.addEventListener("click", handleGuestConfirm);
    if (nickInput) nickInput.addEventListener("keydown", handleNickKey);

    if (loginSubmitBtn) {
      loginSubmitBtn.onclick = async function () {
        const email = loginEmailInput ? loginEmailInput.value.trim() : "";
        const password = loginPassInput ? loginPassInput.value : "";
        if (!email || !password) {
          if (loginErrorEl) {
            loginErrorEl.textContent = "Please enter both email and password.";
            loginErrorEl.classList.remove("dga_hidden");
          }
          return;
        }

        loginSubmitBtn.disabled = true;
        loginSubmitBtn.textContent = "Verifying...";
        try {
          if (!window.DGA_Supabase) throw new Error("The sign-in service is unavailable.");
          await window.DGA_Supabase.signInForInvite(email, password);
          cleanupAndProceed();
        } catch (error) {
          if (loginErrorEl) {
            loginErrorEl.textContent = error.message || "Failed to authenticate.";
            loginErrorEl.classList.remove("dga_hidden");
          }
        } finally {
          loginSubmitBtn.disabled = false;
          loginSubmitBtn.textContent = "🔓 Log In & Join";
        }
      };
    }
  }

  //=========This code for "Resilient Host and Player Room Reconnection on Refresh"=========
  async function reconnectToRoom(roomCode) {
    if (!roomCode) return;
    const targetCode = String(roomCode).trim();
    let found = dgaActiveRooms.find(function (r) { return String(r.room_code) === targetCode; });

    if (!found && window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
      const client = window.DGA_Supabase.getClient();
      if (client) {
        try {
          const { data: dbRoom, error } = await client
            .from("dga_rooms")
            .select("*")
            .eq("room_code", targetCode)
            .maybeSingle();
          if (!error && dbRoom) {
            found = dbRoom;
            dgaActiveRooms.unshift(dbRoom);
          } else if (!error && !dbRoom) {
            window.DGA_Supabase.clearRoomSession?.();
            return;
          }
        } catch (err) {
          console.warn("[DGA_Lobby] Direct room reconnect lookup failed:", err);
        }
      }
    }

    if (!found) return;
    if (typeof found.seats_config === "string") {
      try { found.seats_config = JSON.parse(found.seats_config); } catch (_) {}
    }
    if (typeof found.public_board_state === "string") {
      try { found.public_board_state = JSON.parse(found.public_board_state); } catch (_) {}
    }

    let gameMeta = dgaCatalogGames.find(function (g) { return g.game_id === found.game_id; });
    if (!gameMeta && window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
      const client = window.DGA_Supabase.getClient();
      if (client) {
        try {
          const { data: dbGame } = await client
            .from("dga_games_catalog")
            .select("*")
            .eq("game_id", found.game_id)
            .maybeSingle();
          if (dbGame) {
            gameMeta = dbGame;
            dgaCatalogGames.push(dbGame);
          }
        } catch (_) {}
      }
    }
    if (!gameMeta) return;

    promptGuestEntrance(function () {
      if (found.room_status === "waiting" && window.DGA_Rooms) {
        window.DGA_Rooms.openStagingRoom(gameMeta, found);
      } else if (window.DGA_Loader) {
        window.DGA_Loader.launchGame(gameMeta, found);
      }
    });
  }

  //=========This code for "Resilient Host and Player Room Reconnection on Refresh"=========

  return {
    initLobby: initLobby,
    initLobbyRealtime: initLobbyRealtime,
    loadCatalogAndRoomsFromServer: loadCatalogAndRoomsFromServer,
    renderCatalogGrid: renderCatalogGrid,
    renderActiveRoomsList: renderActiveRoomsList,
    getCatalogGames: function () { return dgaCatalogGames; },
//=========This code for "Lobby Module Exports Delegating to DGA_Rooms"=========
    reconnectToRoom: reconnectToRoom,
    openSavesModal: openSavesModal,
    openStagingRoom: function (gameMeta, roomObj, optionalSnapshot) {
      if (window.DGA_Rooms) window.DGA_Rooms.openStagingRoom(gameMeta, roomObj, optionalSnapshot);
    },
    persistRoomToSupabase: function (roomObj) {
      if (window.DGA_Rooms) window.DGA_Rooms.persistRoomToSupabase(roomObj);
    }
  };
})();
