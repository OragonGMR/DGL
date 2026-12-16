//=========This code for "Instant English/Arabic Toggle and Safety Translation Dictionary"=========
window.DGA_I18n = (function () {
  let dgaCurrentLang = "en";

  const dgaUiStrings = {
    en: {
      hub_title: "Digital Board Game Hub",
      btn_reset_game: "🔄 Reset Game",
      btn_return_lobby: "Return to Lobby",
      label_table_theme: "Table Theme:",
      theme_wooden: "Wooden Table",
      theme_horror: "Horror Table",
      theme_adventure: "Adventure Table",
      theme_simple: "Simple Table",
      btn_rulebook: "Rulebook",
      btn_how_to_play: "How to Play",
      view_lg: "Large",
      view_md: "Medium",
      view_sm: "Small",
      btn_dev_studio: "Dev Studio",
      search_placeholder: "Search games or room codes...",
      mode_all: "All Modes",
      mode_coop: "Co-op",
      mode_competitive: "Competitive",
      mode_asymmetric: "Asymmetric (1 vs Many)",
      mode_team: "Team",
      players_any: "Any Player Count (1-20)",
      filter_campaign_only: "Campaign Games Only",
      heading_game_catalog: "Board Game Catalog",
      heading_live_rooms: "Live & Waiting Rooms",
      btn_host_room: "Host Room",
      seat_take: "Take Seat", seat_waiting: "Waiting", seat_host_you: "Host - You",
      seat_host: "Host", seat_you: "You", seat_player: "Player", seat_bot: "AI Bot", seat_label: "Seat",
      spectating: "Spectating", rules: "Rules", launch: "Launch", join: "Join", room: "ROOM",
      label_players: "Players", label_mode: "Mode", label_campaign: "Campaign", label_seats: "Seats", label_status: "Status",
      status_waiting: "Waiting", status_playing: "Playing", layout_cad: "🛠️ Layout CAD",
      btn_reset_cam: "Reset",
      btn_safe_undo: "Undo Step",
      ghost_confirm_move: "Confirm target placement?",
      btn_confirm: "Confirm",
      btn_cancel: "Cancel",
      heading_action_log: "Action Event Log",
      btn_toggle_hand: "My Hand",
      btn_reaction_ask: "Reactions: Ask Me",
      btn_cheer: "🎉 Cheer",
      btn_vote_yes: "✅ Agree",
      btn_vote_no: "❌ Decline",
      comms_silence_active: "Silence Mode Active - Talking Locked",
      heading_table_chat: "Table Comms",
      btn_chat_toggle: "Chat",
      chat_to_all: "To: All Players",
      chat_input_placeholder: "Type message...",
      btn_send: "Send",
      btn_ptt_hold: "HOLD TO TALK (PTT)",
      btn_close: "Close",
      heading_rulebook: "Interactive Rulebook",
      rulebook_search_placeholder: "Search rules or keywords...",
      rule_cat_all: "All Categories",
      rule_cat_setup: "Setup",
      rule_cat_movement: "Movement",
      rule_cat_combat: "Combat & Tests"
    },
    ar: {
      hub_title: "منصة ألعاب الطاولة الرقمية",
      btn_reset_game: "🔄 إعادة تشغيل اللعبة",
      btn_return_lobby: "العودة إلى الردهة",
      label_table_theme: "مظهر الطاولة:",
      theme_wooden: "الطاولة الخشبية",
      theme_horror: "طاولة الرعب",
      theme_adventure: "طاولة المغامرة",
      theme_simple: "الطاولة البسيطة",
      btn_rulebook: "كتاب القواعد",
      btn_how_to_play: "طريقة اللعب",
      view_lg: "كبير",
      view_md: "متوسط",
      view_sm: "صغير",
      btn_dev_studio: "استوديو المطور",
      search_placeholder: "ابحث عن الألعاب أو رموز الغرف...",
      mode_all: "جميع الأنماط",
      mode_coop: "تعاوني",
      mode_competitive: "تنافسي",
      mode_asymmetric: "غير متماثل (1 ضد الجميع)",
      mode_team: "فرق",
      players_any: "أي عدد لاعبين (1-20)",
      filter_campaign_only: "ألعاب الحملات فقط",
      heading_game_catalog: "كتالوج الألعاب",
      heading_live_rooms: "الغرف النشطة والمنتظرة",
      btn_host_room: "إنشاء غرفة",
      seat_take: "احجز مقعد", seat_waiting: "في الانتظار", seat_host_you: "المضيف - أنت",
      seat_host: "المضيف", seat_you: "أنت", seat_player: "لاعب", seat_bot: "لاعب آلي", seat_label: "المقعد",
      spectating: "مشاهدة", rules: "القواعد", launch: "بدء", join: "انضمام", room: "غرفة",
      label_players: "لاعبين", label_mode: "النمط", label_campaign: "حملة", label_seats: "المقاعد", label_status: "الحالة",
      status_waiting: "في الانتظار", status_playing: "قيد اللعب", layout_cad: "🛠️ مخطط الطاولة CAD",
      btn_reset_cam: "إعادة ضبط",
      btn_safe_undo: "تراجع آمن",
      ghost_confirm_move: "تأكيد موضع الهدف؟",
      btn_confirm: "تأكيد",
      btn_cancel: "إلغاء",
      heading_action_log: "سجل أحداث الطاولة",
      btn_toggle_hand: "أوراقي",
      btn_reaction_ask: "ردود الفعل: اسألني",
      btn_cheer: "🎉 تشجيع",
      btn_vote_yes: "✅ موافق",
      btn_vote_no: "❌ رفض",
      comms_silence_active: "وضع الصمت مفعل - المحادثة مغلقة",
      heading_table_chat: "محادثة الطاولة",
      btn_chat_toggle: "محادثة",
      chat_to_all: "إلى: جميع اللاعبين",
      chat_input_placeholder: "اكتب رسالة...",
      btn_send: "إرسال",
      btn_ptt_hold: "اضغط مطولاً للتحدث (PTT)",
      btn_close: "إغلاق",
      heading_rulebook: "كتاب القواعد التفاعلي",
      rulebook_search_placeholder: "ابحث في القواعد أو المصطلحات...",
      rule_cat_all: "جميع الفئات",
      rule_cat_setup: "الإعداد",
      rule_cat_movement: "الحركة",
      rule_cat_combat: "القتال والاختبارات"
    }
  };

  //=========This code for "Remove Safety Translation Dictionary state"=========
  // Safety Translation Dictionary removed.
  //=========This code for "Remove Safety Translation Dictionary state"=========

  //=========This code for "DOM Translation Application and RTL/LTR Direction Flip"=========
  function initI18n() {
    const langBtn = document.getElementById("dga_btn_lang_toggle");
    if (langBtn) {
      langBtn.addEventListener("click", function () {
        setLanguage(dgaCurrentLang === "en" ? "ar" : "en");
      });
    }
    applyTranslationsToDOM();
  }

  function setLanguage(langCode) {
    dgaCurrentLang = langCode === "ar" ? "ar" : "en";
    const htmlRoot = document.getElementById("dga_html_root");
    const langBtn = document.getElementById("dga_btn_lang_toggle");

    //=========This code for "Lock Root LTR Layout and Toggle Arabic Class"=========
    if (htmlRoot) {
      htmlRoot.setAttribute("lang", dgaCurrentLang);
      htmlRoot.setAttribute("dir", "ltr");
      htmlRoot.classList.toggle("dga_lang_ar", dgaCurrentLang === "ar");
    }
    if (langBtn) {
      langBtn.textContent = dgaCurrentLang === "ar" ? "EN / English" : "AR / العربية";
    }

    applyTranslationsToDOM();

    window.DGA_TableFeatures?.refreshLanguage();
    window.DGA_CardRenderer?.refreshInspectLanguage();
    if (window.DGA_Lobby) {
      window.DGA_Lobby.renderCatalogGrid();
      window.DGA_Lobby.renderActiveRoomsList();
    }
    const room = window.DGA_Rooms?.getCurrentActiveRoom?.();
    if (room) {
      if (room.room_status === "playing") window.DGA_Rooms?.renderPerimeterSeats(room.max_seats, room.seats_config);
      for (const id of ["dga_navbar_room_code_text", "dga_staging_room_code_badge"]) {
        const badge = document.getElementById(id);
        if (badge) badge.textContent = translate("room") + ": " + room.room_code;
      }
    }
    if (window.DGA_TableViewport) {
      window.DGA_TableViewport.renderPlayerHandDrawer();
      //=========This code for "Refresh forged HUD and table components on language toggle"=========
      window.DGA_TableViewport.refreshBilingualElements?.();
      //=========This code for "Refresh forged HUD and table components on language toggle"=========
    }
    if (window.DGA_Utilities) {
      window.DGA_Utilities.refreshActionLogLanguage();
      window.DGA_Utilities.renderRulebookEntries();
    }
  }

  function applyTranslationsToDOM() {
    const dict = dgaUiStrings[dgaCurrentLang] || dgaUiStrings.en;

    //=========This code for "Fixed LTR Layout Anchoring for Headings and Buttons"=========
    document.querySelectorAll("[data-dga-i18n]").forEach(function (el) {
      const key = el.getAttribute("data-dga-i18n");
      if (dict[key]) {
        el.textContent = dict[key];
      }
    });

    document.querySelectorAll("[data-dga-i18n-placeholder]").forEach(function (el) {
      const key = el.getAttribute("data-dga-i18n-placeholder");
      if (dict[key]) {
        el.setAttribute("placeholder", dict[key]);
      }
    });
    //=========This code for "Bilingual Action Button label translation"=========
    document.querySelectorAll("[data-dga-label-en], [data-dga-label-ar]").forEach(function (el) {
      const en=el.getAttribute("data-dga-label-en") || "",ar=el.getAttribute("data-dga-label-ar") || "",text=dgaCurrentLang==="ar"?(ar || en):(en || ar);
      if(text)el.textContent=text;
    });
    //=========This code for "Bilingual Action Button label translation"=========
  }

  function translate(key) {
    return dgaUiStrings[dgaCurrentLang]?.[key] || dgaUiStrings.en[key] || key;
  }

  //=========This code for "Remove Safety Translation Dictionary methods and exports"=========
  return {
    initI18n: initI18n,
    getLanguage: function () { return dgaCurrentLang; },
    translate,
    setLanguage: setLanguage
  };
  //=========This code for "Remove Safety Translation Dictionary methods and exports"=========
})();
