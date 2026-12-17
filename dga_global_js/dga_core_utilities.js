//=========This code for "Rulebook Modal, Bilingual Action Log, Atmosphere Audio and Server RNG"=========
window.DGA_Utilities = (function () {
  let dgaActionLogEntries = [];
  let dgaActiveBgmAudio = null;
  let dialogCallbacks = null;
  let dialogPreviousFocus = null;
  let loadingCount = 0;

  function closeCustomDialog() {
    const modal = document.getElementById("dga_custom_dialog_modal");
    modal?.classList.add("dga_hidden");
    document.getElementById("dga_custom_dialog_card")?.classList.remove("dga_dialog_enter");
    dialogCallbacks = null;
    if (dialogPreviousFocus?.isConnected) dialogPreviousFocus.focus();
    dialogPreviousFocus = null;
  }

  function showCustomDialog(options = {}) {
    const modal = document.getElementById("dga_custom_dialog_modal");
    if (!modal) return;
    if (modal.classList.contains("dga_hidden")) dialogPreviousFocus = document.activeElement;
    const setText = (id, value) => { document.getElementById(id).textContent = value; };
    setText("dga_custom_dialog_icon", options.icon || "🎲");
    setText("dga_custom_dialog_title", options.title || "Notice");
    setText("dga_custom_dialog_body", options.message || "");
    setText("dga_btn_dialog_confirm", options.confirmText || "OK");
    const cancel = document.getElementById("dga_btn_dialog_cancel");
    cancel.textContent = options.cancelText || "Cancel";
    cancel.classList.toggle("dga_hidden", !options.cancelText);
    dialogCallbacks = { confirm: options.onConfirm, cancel: options.onCancel };
    modal.classList.remove("dga_hidden");
    const card = document.getElementById("dga_custom_dialog_card");
    card.classList.remove("dga_dialog_enter");
    void card.offsetWidth;
    card.classList.add("dga_dialog_enter");
    document.getElementById("dga_btn_dialog_confirm").focus();
  }

  function showLoadingVeil(message) {
    loadingCount++;
    const ar = window.DGA_I18n?.getLanguage() === "ar";
    document.getElementById("dga_db_loading_text").textContent = message || (ar ? "جارٍ تجهيز الطاولة..." : "Setting up the table...");
    document.getElementById("dga_db_loading_veil").classList.remove("dga_hidden");
  }

  function hideLoadingVeil() {
    loadingCount = Math.max(0, loadingCount - 1);
    if (!loadingCount) document.getElementById("dga_db_loading_veil").classList.add("dga_hidden");
  }

//=========This code for "Multi-Booklet Seed Rules and Active Game Context Store"=========
  let dgaActiveRulebookGameId = "dga_themind";
  let dgaSelectedGlossaryRuleId = null;
  //=========This code for "Rulebook Inline Element & Icon Cache"=========
  let dgaRulebookElementsCache = { gameId: null, byId: new Map() };
  let dgaRulebookInlineIconsCache = { gameId: null, bySlug: new Map() };
  //=========This code for "Rulebook Inline Element & Icon Cache"=========

  let dgaRulebookSegments = [
    {
      rule_id: "rule-mind-01",
      game_id: "dga_themind",
      section_order: 1,
      category_tag: "core:setup",
      title_en: "Game Setup & Starting Hands",
      title_ar: "إعداد اللعبة وتوزيع البطاقات",
      content_en: "Shuffle the 100 number cards. Depending on player count, deal starting hand sizes (e.g. 1 card per player for Level 1). Place Lives and Throwing Stars in reach.",
      content_ar: "اخلط بطاقات الأرقام المائة. بناءً على عدد اللاعبين، قم بتوزيع بطاقات البداية (مثل بطاقة واحدة لكل لاعب في المستوى الأول). ضع نقاط الحياة ونجوم الرمي في متناول اليد.",
      search_keywords_en: ["setup", "deal", "shuffle", "lives", "stars"],
      search_keywords_ar: ["إعداد", "توزيع", "خلط", "حياة", "نجمة"]
    },
    {
      rule_id: "rule-mind-02",
      game_id: "dga_themind",
      section_order: 2,
      category_tag: "core:play",
      title_en: "Silent Ascending Card Placement",
      title_ar: "لعب البطاقات تصاعدياً بصمت",
      content_en: "Players place cards into the central pile in ascending order (1-100). No talking, gesturing, or revealing numbers is permitted during active play.",
      content_ar: "يضع اللاعبون البطاقات في الكومة المركزية بترتيب تصاعدي (1-100). لا يُسمح بالتحدث أو الإشارة أو كشف الأرقام أثناء اللعب النشط.",
      search_keywords_en: ["ascending", "play", "order", "silence"],
      search_keywords_ar: ["تصاعدي", "لعب", "ترتيب", "صمت"]
    },
    {
      rule_id: "rule-mind-03",
      game_id: "dga_themind",
      section_order: 3,
      category_tag: "reference:actions",
      title_en: "Throwing Star Voting Action",
      title_ar: "إجراء التصويت على نجمة الرمي",
      content_en: "Any player may raise their hand to propose a Throwing Star. If all players agree, each player discards their lowest card face up, and one Throwing Star is spent.",
      content_ar: "يجوز لأي لاعب رفع يده لاقتراح استخدام نجمة رمي. إذا وافق الجميع، يتخلص كل لاعب من أقل بطاقة في يده مكشوفة، وتُستهلك نجمة رمي واحدة.",
      search_keywords_en: ["star", "throwing star", "vote", "focus", "discard"],
      search_keywords_ar: ["نجمة", "تصويت", "تركيز", "تخلص"]
    },
    {
      rule_id: "rule-arkham-01",
      game_id: "dga_arkham",
      section_order: 1,
      category_tag: "core:overview",
      title_en: "Round Structure & 4 Phases",
      title_ar: "هيكل الجولة والمراحل الأربع",
      content_en: "Each round proceeds through: 1. Mythos Phase (place doom, draw encounter cards), 2. Investigation Phase (each investigator takes 3 actions), 3. Enemy Phase (enemies attack), 4. Upkeep Phase (ready cards, draw 1 card, gain 1 resource).",
      content_ar: "تتكون كل جولة من 4 مراحل: مرحلة الأسطورة (وضع الهلاك وسحب بطاقات المواجهة)، مرحلة التحقيق (3 إجراءات لكل محقق)، مرحلة الأعداء، ومرحلة الصيانة.",
      search_keywords_en: ["round", "phases", "mythos", "investigation", "enemy", "upkeep"],
      search_keywords_ar: ["جولة", "مراحل", "أسطورة", "تحقيق", "أعداء", "صيانة"]
    },
    {
      rule_id: "rule-arkham-02",
      game_id: "dga_arkham",
      section_order: 2,
      category_tag: "reference:combat",
      title_en: "Attacks of Opportunity",
      title_ar: "هجمات الفرصة",
      content_en: "Performing any action other than Fight, Evade, Parley, or Resign provokes an immediate Attack of Opportunity from each ready enemy engaged with your investigator.",
      content_ar: "تنفيذ أي إجراء باستثناء القتال أو المراوغة أو التفاوض أو الاستسلام يسبب هجوم فرصة فوري من كل عدو مستعد مشتبك مع المحقق.",
      search_keywords_en: ["attack of opportunity", "combat", "engaged", "provoke"],
      search_keywords_ar: ["هجوم فرصة", "قتال", "اشتباك"]
    },
    {
      rule_id: "rule-arkham-03",
      game_id: "dga_arkham",
      section_order: 3,
      category_tag: "reference:keywords",
      title_en: "Exhaustion & Readying",
      title_ar: "الإرهاق والاستعداد",
      content_en: "An exhausted card is rotated 90 degrees clockwise to indicate it cannot trigger further actions until readied during the Upkeep phase.",
      content_ar: "يتم تدوير البطاقة المرهقة بمقدار 90 درجة في اتجاه عقارب الساعة للإشارة إلى استهلاكها وعدم قدرتها على التفاعل حتى مرحلة الصيانة.",
      search_keywords_en: ["exhaust", "ready", "tap", "rotate", "upkeep"],
      search_keywords_ar: ["إرهاق", "استعداد", "تدوير", "صيانة"]
    }
  ];

//=========This code for "Interactive Multi-Booklet and Glossary Index Initialization"=========
  function initUtilities() {
    const finishDialog = (choice) => {
      const callback = dialogCallbacks?.[choice];
      closeCustomDialog();
      if (typeof callback === "function") callback();
    };
    document.getElementById("dga_btn_dialog_confirm")?.addEventListener("click", () => finishDialog("confirm"));
    document.getElementById("dga_btn_dialog_cancel")?.addEventListener("click", () => finishDialog("cancel"));
    document.getElementById("dga_btn_close_custom_dialog")?.addEventListener("click", () => finishDialog("cancel"));
    document.addEventListener("keydown", (event) => {
      const modal = document.getElementById("dga_custom_dialog_modal");
      if (!modal || modal.classList.contains("dga_hidden")) return;
      if (event.key === "Escape") { event.preventDefault(); event.stopImmediatePropagation(); finishDialog("cancel"); }
      if (event.key === "Tab") {
        const controls = Array.from(modal.querySelectorAll("button:not(.dga_hidden):not(:disabled)"));
        const index = controls.indexOf(document.activeElement);
        if (controls.length && (event.shiftKey ? index <= 0 : index === controls.length - 1)) {
          event.preventDefault(); controls[event.shiftKey ? controls.length - 1 : 0].focus();
        }
      }
    }, true);
    const openRuleBtn = document.getElementById("dga_btn_open_rulebook");
    const closeRuleBtn = document.getElementById("dga_btn_close_rulebook");
    const ruleModal = document.getElementById("dga_rulebook_modal");
    const ruleSearch = document.getElementById("dga_rulebook_search");
    const ruleCat = document.getElementById("dga_rulebook_category_filter");
    const ruleBooklet = document.getElementById("dga_rulebook_booklet_filter");


//=========This code for "Direct Rulebook Modal Open Action via Helper"=========
    if (openRuleBtn && ruleModal) {
      openRuleBtn.addEventListener("click", async function () {
        await openRulebookForGame();
      });
    }
    if (closeRuleBtn && ruleModal) {
      closeRuleBtn.addEventListener("click", function () {
        ruleModal.classList.add("dga_hidden");
      });
    }

    if (ruleBooklet) {
      ruleBooklet.addEventListener("change", function () {
        populateCategorySelectorForChosenBooklet();
        renderRulebookEntries();
      });
    }

    if (ruleCat) {
      ruleCat.addEventListener("change", function () {
        renderRulebookEntries();
      });
    }

    if (ruleSearch) {
      ruleSearch.addEventListener("input", function () {
        renderRulebookEntries();
      });
    }

    //=========This code for "Mobile Kebab Menu, Drag-to-Position Action Log and Clamp"=========
    const kebabBtn = document.getElementById("dga_btn_kebab_menu");
    const navCenter = document.getElementById("dga_navbar_center");
//=========This code for "Robust Kebab Menu Toggle and Outside Pointer Clamp"=========
    if (kebabBtn && navCenter) {
      kebabBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        navCenter.classList.toggle("dga_mobile_menu_open");
      });
      document.addEventListener("pointerdown", function (e) {
        const targetEl = e.target.nodeType === 1 ? e.target : e.target.parentElement;
        if (!targetEl || !targetEl.closest("#dga_navbar_center, #dga_btn_kebab_menu")) {
          navCenter.classList.remove("dga_mobile_menu_open");
        }
      });
    }

    pushActionLog({
      en: "DGA Core Platform Initialized.",
      ar: "تم تشغيل المنصة الأساسية DGA بنجاح."
    });
  }

//=========This code for "Live Supabase Rulebook Sync, Multi-Booklet Engine, and Glossary Navigation"=========
  function detectActiveGameId() {
    if (window.DGA_Loader && typeof window.DGA_Loader.getCurrentGame === "function") {
      const g = window.DGA_Loader.getCurrentGame();
      if (g && g.game_id) return g.game_id;
    }
    const devSelect = document.getElementById("dga_dev_select_game");
    if (devSelect && devSelect.value && devSelect.value !== "global") {
      return devSelect.value;
    }
    return "dga_themind";
  }

//=========This code for "Targeted Rulebook Opener and Live Game Ingestion Hook"=========
  async function openRulebookForGame(targetGameId) {
    const ruleModal = document.getElementById("dga_rulebook_modal");
    if (!ruleModal) return;
    dgaSelectedGlossaryRuleId = null;
    const searchInput = document.getElementById("dga_rulebook_search");
    if (searchInput) searchInput.value = "";
    const bookletFilter = document.getElementById("dga_rulebook_booklet_filter");
    if (bookletFilter) bookletFilter.value = "all";
    const catFilter = document.getElementById("dga_rulebook_category_filter");
    if (catFilter) catFilter.value = "all";
    await fetchLiveRulebookForGame(targetGameId);
    populateBookletAndCategorySelectors();
    renderRulebookEntries();
    ruleModal.classList.remove("dga_hidden");
  }

  async function fetchLiveRulebookForGame(targetGameId) {
    const gid = targetGameId || detectActiveGameId();
    dgaActiveRulebookGameId = gid;

    if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
      try {
        const client = window.DGA_Supabase.getClient();
        const { data, error } = await client
          .from("dga_rulebooks")
          .select("*")
          .eq("game_id", gid)
          .order("section_order", { ascending: true });

        if (!error && Array.isArray(data) && data.length > 0) {
          dgaRulebookSegments = data;
        }

        //=========This code for "Preload Rulebook Game Elements & Inline Icons"=========
        if (dgaRulebookElementsCache.gameId !== gid) {
          const [elRes] = await Promise.all([
            client.from("dga_game_elements").select("*").eq("game_id", gid),
            window.DGA_CardRenderer?.loadGameTemplates?.(gid)?.catch?.(() => {})
          ]);
          const byId = new Map();
          if (!elRes?.error && Array.isArray(elRes?.data)) {
            elRes.data.forEach((row) => {
              if (row?.element_id) byId.set(String(row.element_id).toLowerCase(), row);
            });
          }
          dgaRulebookElementsCache = { gameId: gid, byId };
        }

        if (dgaRulebookInlineIconsCache.gameId !== gid) {
          const iconRes = await client
            .from("dga_inline_icons")
            .select("shortcode, icon_code, image_url")
            .eq("game_id", gid);
          const bySlug = new Map();
          if (!iconRes?.error && Array.isArray(iconRes?.data)) {
            iconRes.data.forEach((row) => {
              if (!row?.image_url) return;
              if (row.icon_code) bySlug.set(String(row.icon_code).toLowerCase().trim(), row.image_url);
              if (row.shortcode) {
                const stripped = String(row.shortcode).replace(/^:|:$/g, "").toLowerCase().trim();
                if (stripped) bySlug.set(stripped, row.image_url);
              }
            });
          }
          dgaRulebookInlineIconsCache = { gameId: gid, bySlug };
        }
        //=========This code for "Preload Rulebook Game Elements & Inline Icons"=========
      } catch (err) {
        console.warn("DGA_Utilities: Failed to fetch live rulebook from Supabase:", err);
      }
    }
  }

  //=========This code for "Render Inline [icon:slug] Token & Icon Graphics in Rulebook Text"=========
  function buildRulebookContentFragment(rawText, gameId, lang) {
    const frag = document.createDocumentFragment();
    const text = String(rawText || "");
    const parts = text.split(/(\[icon:[a-z0-9_-]+\]|:[a-z0-9_-]+:)/gi);
    const symbolMap = {
      willpower: "◆",
      intellect: "✦",
      combat: "⚔",
      agility: "➤",
      wild: "★",
      action: "→"
    };

    parts.forEach((part) => {
      if (!part) return;
      const iconMatch = part.match(/^\[icon:([a-z0-9_-]+)\]$/i) || part.match(/^:([a-z0-9_-]+):$/i);
      if (!iconMatch) {
        frag.appendChild(document.createTextNode(part));
        return;
      }

      const slug = iconMatch[1].toLowerCase();
      const gid = gameId || dgaActiveRulebookGameId || "dga_themind";
      const elMap = dgaRulebookElementsCache.gameId === gid ? dgaRulebookElementsCache.byId : null;
      let matchedEl = elMap ? (elMap.get(slug) || elMap.get((gid + "_" + slug).toLowerCase())) : null;
      if (!matchedEl && elMap) {
        for (const [elId, row] of elMap.entries()) {
          if (elId.endsWith("_" + slug)) {
            matchedEl = row;
            break;
          }
        }
      }

      const img = document.createElement("img");
      img.alt = slug;
      img.title = slug;
      img.style.cssText = "display:inline-block;width:1.35em;height:1.35em;vertical-align:-0.28em;object-fit:contain;margin:0 2px;";

      if (matchedEl && window.DGA_CardRenderer?.renderCardToDataURL) {
        const url = window.DGA_CardRenderer.renderCardToDataURL(matchedEl, null, {
          resolution: "thumb",
          lang,
          onImageLoad: () => {
            if (!document.getElementById("dga_rulebook_modal")?.classList.contains("dga_hidden")) {
              renderRulebookEntries();
            }
          }
        });
        if (url) {
          img.src = url;
          frag.appendChild(img);
          return;
        }
      }

      const inlineUrl = dgaRulebookInlineIconsCache.gameId === gid
        ? dgaRulebookInlineIconsCache.bySlug.get(slug)
        : null;
      if (inlineUrl) {
        img.src = inlineUrl;
        frag.appendChild(img);
        return;
      }

      const replaceWithBadge = () => {
        if (!img.isConnected && !img.parentNode) return;
        const badge = document.createElement("span");
        badge.title = slug;
        badge.textContent = symbolMap[slug] || slug.replace(/[_-]+/g, " ");
        badge.style.cssText = "display:inline-flex;align-items:center;justify-content:center;padding:0 5px;min-width:1.3em;height:1.3em;border-radius:4px;background:rgba(56,189,248,0.16);border:1px solid rgba(56,189,248,0.45);color:#38bdf8;font-size:0.85em;font-weight:700;vertical-align:middle;margin:0 2px;";
        img.replaceWith(badge);
      };

      const client = window.DGA_Supabase?.getClient?.();
      const getPub = (path) => client?.storage?.from?.("dga_assets")?.getPublicUrl?.(path)?.data?.publicUrl || "";
      const iconUrl = getPub(`dga_games/${gid}/icons/${slug}.png`);
      const tokenUrl = getPub(`dga_games/${gid}/tokens/${slug}.png`);

      if (!iconUrl && !tokenUrl) {
        const badge = document.createElement("span");
        badge.title = slug;
        badge.textContent = symbolMap[slug] || slug.replace(/[_-]+/g, " ");
        badge.style.cssText = "display:inline-flex;align-items:center;justify-content:center;padding:0 5px;min-width:1.3em;height:1.3em;border-radius:4px;background:rgba(56,189,248,0.16);border:1px solid rgba(56,189,248,0.45);color:#38bdf8;font-size:0.85em;font-weight:700;vertical-align:middle;margin:0 2px;";
        frag.appendChild(badge);
        return;
      }

      let triedToken = false;
      img.onerror = () => {
        if (!triedToken && tokenUrl) {
          triedToken = true;
          img.src = tokenUrl;
        } else {
          replaceWithBadge();
        }
      };
      img.src = iconUrl || tokenUrl;
      frag.appendChild(img);
    });

    return frag;
  }
  //=========This code for "Render Inline [icon:slug] Token & Icon Graphics in Rulebook Text"=========

  function parseTagComponents(rawTag) {
    if (!rawTag) return { booklet: "core", category: "general" };
    if (rawTag.includes(":")) {
      const parts = rawTag.split(":");
      return { booklet: parts[0].toLowerCase().trim(), category: parts[1].toLowerCase().trim() };
    }
    return { booklet: "core", category: rawTag.toLowerCase().trim() };
  }

  function getBookletFriendlyName(bookletCode, lang) {
    if (bookletCode === "core") {
      return lang === "ar" ? "قواعد اللعبة الأساسية (Learn to Play)" : "Core Rules (Learn to Play)";
    }
//=========This code for "Complete Multi-Booklet Ingestion and Glossary Navigation Engine"=========
    if (bookletCode === "reference") {
      return lang === "ar" ? "دليل المراجع والمسرد (Rules Reference)" : "Rules Reference & Glossary";
    }
    if (bookletCode === "campaign") {
      return lang === "ar" ? "دليل الحملة والسيناريو (Campaign Guide)" : "Campaign & Scenario Guide";
    }
    return bookletCode.charAt(0).toUpperCase() + bookletCode.slice(1);
  }

  function populateBookletAndCategorySelectors() {
    const bookletSel = document.getElementById("dga_rulebook_booklet_filter");
    if (!bookletSel) return;

    const lang = window.DGA_I18n ? window.DGA_I18n.getLanguage() : "en";
    const availableBooklets = new Set();

    dgaRulebookSegments.forEach(function (seg) {
      if (!seg.game_id || seg.game_id === dgaActiveRulebookGameId) {
        const parsed = parseTagComponents(seg.category_tag);
        availableBooklets.add(parsed.booklet);
      }
    });

    const curBooklet = bookletSel.value;
    bookletSel.innerHTML = '<option value="all">' + (lang === "ar" ? "جميع الكتيبات والمراجع" : "All Booklets") + "</option>";

    availableBooklets.forEach(function (b) {
      const opt = document.createElement("option");
      opt.value = b;
      opt.textContent = getBookletFriendlyName(b, lang);
      bookletSel.appendChild(opt);
    });

    if (curBooklet && (curBooklet === "all" || availableBooklets.has(curBooklet))) {
      bookletSel.value = curBooklet;
    }

    populateCategorySelectorForChosenBooklet();
  }

  function populateCategorySelectorForChosenBooklet() {
    const bookletSel = document.getElementById("dga_rulebook_booklet_filter");
    const catSel = document.getElementById("dga_rulebook_category_filter");
    if (!catSel) return;

    const lang = window.DGA_I18n ? window.DGA_I18n.getLanguage() : "en";
    const chosenBooklet = bookletSel ? bookletSel.value : "all";
    const availableCategories = new Set();

    dgaRulebookSegments.forEach(function (seg) {
      if (!seg.game_id || seg.game_id === dgaActiveRulebookGameId) {
        const parsed = parseTagComponents(seg.category_tag);
        if (chosenBooklet === "all" || parsed.booklet === chosenBooklet) {
          availableCategories.add(parsed.category);
        }
      }
    });

    const curCat = catSel.value;
    catSel.innerHTML = '<option value="all">' + (lang === "ar" ? "جميع التصنيفات" : "All Categories") + "</option>";

    availableCategories.forEach(function (c) {
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = c.toUpperCase();
      catSel.appendChild(opt);
    });

    if (curCat && (curCat === "all" || availableCategories.has(curCat))) {
      catSel.value = curCat;
    }
  }

  function renderRulebookEntries() {
    const listEl = document.getElementById("dga_rulebook_content_list");
    const glossaryEl = document.getElementById("dga_rulebook_glossary_list");
    const countBadge = document.getElementById("dga_rulebook_glossary_count");
    if (!listEl) return;

    listEl.innerHTML = "";
    if (glossaryEl) glossaryEl.innerHTML = "";

    const bookletVal = document.getElementById("dga_rulebook_booklet_filter")?.value || "all";
    const catVal = document.getElementById("dga_rulebook_category_filter")?.value || "all";
    const query = (document.getElementById("dga_rulebook_search")?.value || "").toLowerCase().trim();
    const lang = window.DGA_I18n ? window.DGA_I18n.getLanguage() : "en";

    const filtered = dgaRulebookSegments.filter(function (seg) {
      const isGameMatch = !seg.game_id || seg.game_id === dgaActiveRulebookGameId;
      if (!isGameMatch) return false;

      const parsed = parseTagComponents(seg.category_tag);
      const matchesBooklet = (bookletVal === "all") || (parsed.booklet === bookletVal);
      const matchesCategory = (catVal === "all") || (parsed.category === catVal);

      const title = (lang === "ar" ? seg.title_ar : seg.title_en) || seg.title_en || "";
      const content = (lang === "ar" ? seg.content_ar : seg.content_en) || seg.content_en || "";
      const kwEn = (seg.search_keywords_en || []).join(" ").toLowerCase();
      const kwAr = (seg.search_keywords_ar || []).join(" ").toLowerCase();

      const matchesText = !query ||
        title.toLowerCase().includes(query) ||
        content.toLowerCase().includes(query) ||
        kwEn.includes(query) ||
        kwAr.includes(query);

      return matchesBooklet && matchesCategory && matchesText;
    });

    if (countBadge) {
      countBadge.textContent = filtered.length;
    }

    if (filtered.length === 0) {
      listEl.innerHTML = '<div style="padding:20px;text-align:center;color:#94a3b8;font-size:0.9rem;">' +
        (lang === "ar" ? "لا توجد قواعد أو مصطلحات تطابق بحثك." : "No rule entries match your filter or search query.") +
        "</div>";
      if (glossaryEl) {
        glossaryEl.innerHTML = '<div style="padding:10px;color:#64748b;font-size:0.75rem;text-align:center;">' +
          (lang === "ar" ? "لا توجد نتائج" : "No terms") + "</div>";
      }
      return;
    }

    renderGlossaryIndex(filtered, lang);

    filtered.forEach(function (seg) {
      const parsed = parseTagComponents(seg.category_tag);
      const title = lang === "ar" ? (seg.title_ar || seg.title_en) : seg.title_en;
      const body = lang === "ar" ? (seg.content_ar || seg.content_en) : seg.content_en;

      const div = document.createElement("article");
      div.className = "dga_rule_entry";
      div.id = "dga_rule_card_" + (seg.rule_id || seg.section_order);

      const badgeClass = "badge_" + parsed.booklet;
      const badgeLabel = parsed.booklet.toUpperCase() + " : " + parsed.category.toUpperCase();

      //=========This code for "Mount Rulebook Entry Body Using Inline Icon Fragment"=========
      const headerRow = document.createElement("div");
      headerRow.className = "dga_rule_header_row";
      const h3 = document.createElement("h3");
      h3.style.cssText = "margin:0;font-size:0.95rem;color:#f8fafc;font-weight:700;";
      h3.textContent = title || "";
      const badgeSpan = document.createElement("span");
      badgeSpan.className = "dga_rule_tag_badge " + badgeClass;
      badgeSpan.textContent = badgeLabel;
      headerRow.append(h3, badgeSpan);

      const bodyDiv = document.createElement("div");
      bodyDiv.style.cssText = "font-size:0.86rem;line-height:1.55;color:#cbd5e1;white-space:pre-line;";
      bodyDiv.appendChild(buildRulebookContentFragment(body, dgaActiveRulebookGameId, lang));

      div.append(headerRow, bodyDiv);
      //=========This code for "Mount Rulebook Entry Body Using Inline Icon Fragment"=========

      listEl.appendChild(div);
    });

    if (dgaSelectedGlossaryRuleId) {
      const targetCard = document.getElementById("dga_rule_card_" + dgaSelectedGlossaryRuleId);
      if (targetCard) {
        targetCard.classList.add("dga_rule_highlighted");
      }
    }
  }

  function renderGlossaryIndex(items, lang) {
    const glossaryEl = document.getElementById("dga_rulebook_glossary_list");
    if (!glossaryEl) return;
    glossaryEl.innerHTML = "";

    let currentLetter = "";

    items.forEach(function (seg) {
      const title = lang === "ar" ? (seg.title_ar || seg.title_en) : seg.title_en;
      const firstLetter = (title || "").trim().charAt(0).toUpperCase();

      if (firstLetter && firstLetter !== currentLetter) {
        currentLetter = firstLetter;
        const letterHeader = document.createElement("div");
        letterHeader.className = "dga_rulebook_letter_header";
        letterHeader.textContent = currentLetter;
        glossaryEl.appendChild(letterHeader);
      }

      const itemEl = document.createElement("div");
      const ruleKey = seg.rule_id || seg.section_order;
      const isSelected = dgaSelectedGlossaryRuleId === ruleKey;

      itemEl.className = "dga_rulebook_glossary_item" + (isSelected ? " dga_glossary_active" : "");
      itemEl.setAttribute("data-rule-id", ruleKey);

      const parsed = parseTagComponents(seg.category_tag);
      itemEl.innerHTML =
        '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + title + '</span>' +
        '<span style="font-size:0.65rem;color:#64748b;font-family:monospace;">#' + (seg.section_order || "-") + '</span>';

      itemEl.addEventListener("click", function () {
        document.querySelectorAll(".dga_rulebook_glossary_item").forEach(function (el) {
          el.classList.remove("dga_glossary_active");
        });
        itemEl.classList.add("dga_glossary_active");
        dgaSelectedGlossaryRuleId = ruleKey;

        const targetCard = document.getElementById("dga_rule_card_" + ruleKey);
        if (targetCard) {
          targetCard.scrollIntoView({ behavior: "smooth", block: "start" });
          document.querySelectorAll(".dga_rule_entry").forEach(function (c) {
            c.classList.remove("dga_rule_highlighted");
          });
          targetCard.classList.add("dga_rule_highlighted");
          setTimeout(function () {
            targetCard.classList.remove("dga_rule_highlighted");
          }, 1800);
        }
      });

      glossaryEl.appendChild(itemEl);
    });
  }

  //=========This code for "Bilingual Referee Action Event Log Ticker and Unified Comms Dispatch"=========
  function pushActionLog(bilingualObj) {
    if (!bilingualObj) return;
    console.log(`[DGA_Referee] ${bilingualObj.en || bilingualObj}`);
    dgaActionLogEntries.unshift({
      en: bilingualObj.en || "",
      ar: bilingualObj.ar || bilingualObj.en || "",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    });
    refreshActionLogLanguage();

    if (window.DGA_Comms && typeof window.DGA_Comms.appendActionLogMessage === "function") {
      window.DGA_Comms.appendActionLogMessage(bilingualObj);
    }
  }

  function escapeHtml(raw) {
    return String(raw)
      .replace(/&/g, "&")
      .replace(/</g, "<")
      .replace(/>/g, ">");
  }

  function refreshActionLogLanguage() {
    const lang = window.DGA_I18n ? window.DGA_I18n.getLanguage() : "en";
    const listEl = document.getElementById("dga_action_log_list");
    if (listEl) {
      listEl.innerHTML = "";
      dgaActionLogEntries.slice(0, 40).forEach(function (item) {
        const li = document.createElement("li");
        const text = lang === "ar" ? item.ar : item.en;
        li.textContent = "[" + item.time + "] " + text;
        listEl.appendChild(li);
      });
    }

    const chatLogs = document.querySelectorAll(".dga_chat_msg_log");
    chatLogs.forEach(function (el) {
      const text = lang === "ar" ? (el.getAttribute("data-log-ar") || "") : (el.getAttribute("data-log-en") || "");
      const timeSpan = el.querySelector(".dga_log_time");
      const timeHtml = timeSpan ? timeSpan.outerHTML + " " : "";
      if (text) {
        el.innerHTML = timeHtml + escapeHtml(text);
      }
    });
  }

  //=========This code for "Atmosphere Controller, Music Ducking and Server RNG Requester"=========
  function playBackgroundMusic(audioUrl) {
    stopAllAtmosphereAudio();
    if (!audioUrl) return;
    dgaActiveBgmAudio = new Audio(audioUrl);
    dgaActiveBgmAudio.loop = true;
    dgaActiveBgmAudio.volume = 0.5;
    dgaActiveBgmAudio.play().catch(function () {});
  }

  function duckBackgroundMusic(shouldDuck) {
    if (!dgaActiveBgmAudio) return;
    dgaActiveBgmAudio.volume = shouldDuck ? 0.12 : 0.5;
  }

  function stopAllAtmosphereAudio() {
    if (dgaActiveBgmAudio) {
      dgaActiveBgmAudio.pause();
      dgaActiveBgmAudio = null;
    }
  }

  async function requestServerRng(rngType, options) {
    const supabase = window.DGA_Supabase;
    if (supabase) {
      const room = window.DGA_Loader?.getCurrentRoom();
      const demo = supabase.isOfflineDemo() || !supabase.getClient();
      const sides = options?.sides ?? 6;
      const count = options?.count ?? 1;
      if (rngType === "dice" && (!Number.isSafeInteger(sides) || sides < 2 ||
          !Number.isSafeInteger(count) || count < 1 || count > 100)) {
        throw new RangeError("Use dice with at least two sides and roll between 1 and 100 at a time.");
      }
      window.DGA_TableViewport?.markIrreversibleCheckpoint("RNG: " + rngType);
      const res = await supabase.invokeEdgeFunction("dga_edge_rng_service", {
        ...options, rng_type: rngType, sides
      });
      const result = res?.result;
      const dice = Array.isArray(result) ? result : [result];
      if (!res || res.status === "error" || result === undefined ||
          rngType === "dice" && (dice.length !== count || !dice.every((die) =>
            Number.isSafeInteger(die) && die >= 1 && die <= sides))) {
        throw new Error("The RNG service did not return a valid result.");
      }
      // Only public dice and bag draws are announced. Never broadcast a shuffled deck.
      const displayed = rngType === "dice" ? dice.join(", ") :
        rngType === "bag_draw" && result !== null
          ? (typeof result === "object" ? result.label ?? result.name ?? result.value : result)
          : null;
      if (!["number", "string"].includes(typeof displayed)) return res;
      if (room && window.DGA_Loader?.getCurrentRoom() === room) {
        const payload = {
          roomId: room.room_id,
          rngType,
          sides,
          result: displayed,
          rollerName: supabase.getCurrentProfile()?.dga_username || "Player",
          demo
        };
        window.DGA_TableFeatures?.revealRng(payload);
        if (!demo) supabase.broadcastRoomEvent("dga_rng_roll", payload);
        return res;
      }
      if (room) return res;
      pushActionLog({
        en: (demo ? "Local demo RNG" : "Server RNG") + " (" + rngType + ") result: " + displayed,
        ar: (demo ? "نتيجة التجربة المحلية" : "نتيجة العشوائية") + " (" + rngType + "): " + displayed
      });
      return res;
    }
    return null;
  }

//=========This code for "Exposing openRulebookForGame in DGA_Utilities Export"=========
  //=========This code for "Shared Floating HUD Bubbles"=========
  const floatingHud = (() => {
    const items = new Map();
    const margin = 14, gap = 10;
    const clamp = (value, low, high) => Math.max(low, Math.min(Math.max(low, high), value));
    const visible = (el) => Boolean(el && el.getClientRects().length && el.getBoundingClientRect().width);
    function limits(height) {
      const nav = document.getElementById("dga_top_navbar")?.getBoundingClientRect();
      const bar = document.getElementById("dga_hand_drawer_toolbar");
      const bottom = visible(bar) ? Math.min(innerHeight - margin, bar.getBoundingClientRect().top - 8) : innerHeight - margin;
      return { top: Math.max(margin, (nav?.bottom || 0) + 8), bottom: bottom - height };
    }
    function place(item, desiredX, desiredY, snap) {
      if (!visible(item.mover)) return;
      const rect = item.mover.getBoundingClientRect();
      const lim = limits(rect.height);
      let left = clamp(desiredX, margin, innerWidth - rect.width - margin);
      if (snap) left = clamp(desiredX + rect.width / 2 < innerWidth / 2 ? margin : innerWidth - rect.width - margin,
        margin, innerWidth - rect.width - margin);
      let top = clamp(desiredY, lim.top, lim.bottom);
      if (snap) {
        const others = [...items.values()].filter((other) => other !== item && visible(other.mover))
          .map((other) => other.mover.getBoundingClientRect());
        const findSlot = (edge) => {
          const occupied = others.filter((other) => edge < other.right + gap && edge + rect.width + gap > other.left);
          return [top, lim.top, lim.bottom, ...occupied.flatMap((other) => [other.top - rect.height - gap, other.bottom + gap])]
            .map((value) => clamp(value, lim.top, lim.bottom))
            .filter((value) => occupied.every((other) => value + rect.height + gap <= other.top || value >= other.bottom + gap))
            .sort((a, b) => Math.abs(a - desiredY) - Math.abs(b - desiredY))[0];
        };
        let slot = findSlot(left);
        if (slot === undefined) {
          const otherEdge = clamp(left < innerWidth / 2 ? innerWidth - rect.width - margin : margin,
            margin, innerWidth - rect.width - margin);
          const alternate = findSlot(otherEdge);
          if (alternate !== undefined) { left = otherEdge; slot = alternate; }
        }
        if (slot !== undefined) top = slot;
      }
      item.mover.style.position = "fixed";
      item.mover.style.left = left + "px";
      item.mover.style.top = top + "px";
      item.mover.style.right = "auto";
      item.mover.style.bottom = "auto";
      if (item.panel && item.isOpen()) positionPanel(item.trigger, item.panel);
    }
    function positionPanel(trigger, panel) {
      if (!visible(trigger) || !panel || !visible(panel)) return;
      const button = trigger.getBoundingClientRect();
      panel.style.position = "fixed";
      panel.style.maxWidth = ""; panel.style.maxHeight = "";
      if (panel.offsetWidth > innerWidth - 24) panel.style.maxWidth = Math.max(0, innerWidth - 24) + "px";
      if (panel.offsetHeight > innerHeight - 24) panel.style.maxHeight = Math.max(0, innerHeight - 24) + "px";
      const width = panel.offsetWidth, height = panel.offsetHeight;
      const left = button.left + button.width / 2 < innerWidth / 2 ? button.left : button.right - width;
      const top = button.top + button.height / 2 < innerHeight / 2 ? button.bottom + 8 : button.top - height - 8;
      panel.style.left = clamp(left, 12, innerWidth - width - 12) + "px";
      panel.style.top = clamp(top, 12, innerHeight - height - 12) + "px";
      panel.style.right = "auto"; panel.style.bottom = "auto"; panel.style.zIndex = "2000";
    }
    function open(key) {
      for (const [otherKey, item] of items) {
        if (otherKey !== key && item.isOpen() && !item.isPinned()) item.close();
      }
      const item = items.get(key);
      if (item) positionPanel(item.trigger, item.panel);
    }
    function register(key, options) {
      if (items.has(key) || !options.trigger || !options.mover) return;
      const item = { panel: null, isOpen: () => false, isPinned: () => false, close: () => {}, ...options };
      items.set(key, item);
      item.trigger.style.touchAction = "none";
      //=========This code for "Double-Click / Double-Tap Repositioning with Edge Snap"=========
      let drag = null, suppressClick = false, suppressTimer = null, lastTap = null;
      item.trigger.addEventListener("pointerdown", (event) => {
        if (event.button !== undefined && event.button !== 0) return;
        const now = Date.now();
        const isDoubleTap = Boolean(
          lastTap &&
          (now - lastTap.time) <= 360 &&
          Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) <= 24
        );
        if (!isDoubleTap) {
          lastTap = { time: now, x: event.clientX, y: event.clientY };
          return;
        }
        lastTap = null;
        event.preventDefault();
        event.stopPropagation();
        if (suppressTimer !== null) clearTimeout(suppressTimer);
        suppressTimer = null;
        suppressClick = true;
        const rect = item.mover.getBoundingClientRect();
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, moved: false };
        item.mover.classList.add("dga_hud_repositioning");
        try { item.trigger.setPointerCapture(event.pointerId); } catch (_) {}
      }, true);
      item.trigger.addEventListener("pointermove", (event) => {
        if (!drag || drag.id !== event.pointerId) return;
        event.preventDefault();
        event.stopPropagation();
        const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
        if (Math.hypot(dx, dy) >= 4) drag.moved = true;
        if (drag.moved) place(item, drag.left + dx, drag.top + dy, false);
      }, true);
      const finish = (event) => {
        if (!drag || drag.id !== event.pointerId) return;
        event.stopPropagation();
        item.mover.classList.remove("dga_hud_repositioning");
        const rect = item.mover.getBoundingClientRect();
        place(item, rect.left, rect.top, true);
        try { if (item.trigger.hasPointerCapture(event.pointerId)) item.trigger.releasePointerCapture(event.pointerId); } catch (_) {}
        drag = null;
        suppressTimer = setTimeout(() => { suppressClick = false; suppressTimer = null; }, 120);
      };
      //=========This code for "Double-Click / Double-Tap Repositioning with Edge Snap"=========
      item.trigger.addEventListener("pointerup", finish, true);
      item.trigger.addEventListener("pointercancel", (event) => { finish(event); suppressClick = false; }, true);
      item.trigger.addEventListener("click", (event) => {
        if (suppressClick) { suppressClick = false; event.preventDefault(); event.stopImmediatePropagation(); }
      }, true);
      requestAnimationFrame(() => { if (visible(item.mover)) { const r = item.mover.getBoundingClientRect(); place(item, r.left, r.top, true); } });
    }
    function layout() {
      for (const item of items.values()) if (visible(item.mover)) {
        const rect = item.mover.getBoundingClientRect(); place(item, rect.left, rect.top, true);
      }
    }
    function setPanel(key, patch) {
      const item = items.get(key);
      if (!item || !patch) return;
      Object.assign(item, patch);
    }
    window.addEventListener("resize", layout);
    return { register, setPanel, open, layout, positionPanel };
  })();
  //=========This code for "Shared Floating HUD Bubbles"=========

  //=========This code for "Game-Agnostic How to Play Interactive Guide Modal"=========
  function highlightTableElement(domId) {
    if (!domId) return;
    const target = document.getElementById(domId);
    if (!target) return;
    const world = document.getElementById("dga_table_canvas_world");
    const viewport = document.getElementById("dga_table_viewport");
    const camera = window.DGA_TableCamera;
    if (world && viewport && camera && world.contains(target)) {
      const vpRect = viewport.getBoundingClientRect();
      const tRect = target.getBoundingClientRect();
      const dx = (vpRect.left + vpRect.width / 2) - (tRect.left + tRect.width / 2);
      const dy = (vpRect.top + vpRect.height / 2) - (tRect.top + tRect.height / 2);
      const cur = camera.getCameraState();
      camera.stopCameraAnimation?.();
      camera.setPan(cur.x + dx, cur.y + dy);
    }
    target.classList.remove("dga_htp_highlight_pulse");
    void target.offsetWidth;
    target.classList.add("dga_htp_highlight_pulse");
    setTimeout(() => target.classList.remove("dga_htp_highlight_pulse"), 2500);
  }

  function openHowToPlayModal(gameMeta) {
    const existing = document.getElementById("dga_how_to_play_modal");
    if (existing) { existing.remove(); return; }
    const lang = window.DGA_I18n?.getLanguage?.() || "en";
    const isAr = lang === "ar";
    let logicCfg = gameMeta?.logic_config;
    if (typeof logicCfg === "string") {
      try { logicCfg = JSON.parse(logicCfg); } catch (_) { logicCfg = {}; }
    }
    if (!logicCfg || typeof logicCfg !== "object") logicCfg = {};

    const htp = logicCfg.how_to_play && typeof logicCfg.how_to_play === "object" ? logicCfg.how_to_play : null;
    const hasCustomSections = Array.isArray(htp?.sections) && htp.sections.length > 0;

    let sections = [];
    let title = "";
    let summary = "";

    if (hasCustomSections) {
      title = (isAr ? (htp.title_ar || htp.title_en) : (htp.title_en || htp.title_ar)) || "";
      summary = (isAr ? (htp.summary_ar || htp.summary_en) : (htp.summary_en || htp.summary_ar)) || "";
      sections = htp.sections;
    } else if (gameMeta?.game_id) {
      openRulebookForGame(gameMeta.game_id);
      return;
    }

    const gameTitle = (isAr ? (gameMeta?.title_ar || gameMeta?.title_en) : (gameMeta?.title_en || gameMeta?.title_ar)) || gameMeta?.game_id || "Game";
    const resolvedTitle = title || ((isAr ? "طريقة اللعب: " : "How to Play: ") + gameTitle);

    document.getElementById("dga_how_to_play_modal")?.remove();
    const backdrop = document.createElement("div");
    backdrop.id = "dga_how_to_play_modal";
    backdrop.className = "dga_htp_modal_backdrop";
    backdrop.dir = isAr ? "rtl" : "ltr";

    const card = document.createElement("div");
    card.className = "dga_htp_modal_card";

    const header = document.createElement("div");
    header.className = "dga_htp_header";
    const hTitle = document.createElement("h3");
    hTitle.style.cssText = "margin:0; font-size:1rem; color:#38bdf8;";
    hTitle.textContent = "❓ " + resolvedTitle;
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "dga_btn dga_btn_secondary";
    closeBtn.textContent = isAr ? "إغلاق ✕" : "Close ✕";
    closeBtn.addEventListener("click", () => backdrop.remove());
    header.append(hTitle, closeBtn);
    card.appendChild(header);

    if (summary) {
      const sumEl = document.createElement("div");
      sumEl.className = "dga_htp_summary";
      sumEl.textContent = summary;
      card.appendChild(sumEl);
    }

    const tabsEl = document.createElement("div");
    tabsEl.className = "dga_htp_tabs";
    const bodyEl = document.createElement("div");
    bodyEl.className = "dga_htp_body";

    let activeIdx = 0;
    const renderSection = (idx) => {
      activeIdx = idx;
      tabsEl.querySelectorAll(".dga_htp_tab_btn").forEach((b, i) => {
        b.classList.toggle("dga_htp_tab_active", i === idx);
      });
      bodyEl.replaceChildren();
      const sec = sections[idx];
      const items = Array.isArray(sec?.items) ? sec.items : [];
      if (!items.length) {
        const empty = document.createElement("p");
        empty.style.cssText = "margin:8px 0; color:#94a3b8; font-size:0.86rem;";
        empty.textContent = isAr ? "لا توجد تفاصيل في هذا القسم بعد." : "No details in this section yet.";
        bodyEl.appendChild(empty);
        return;
      }
      items.forEach((item) => {
        const itemCard = document.createElement("div");
        itemCard.className = "dga_htp_item_card";
        const itemTitle = document.createElement("div");
        itemTitle.className = "dga_htp_item_title";
        const titleSpan = document.createElement("span");
        titleSpan.textContent = (isAr ? (item.title_ar || item.title_en) : (item.title_en || item.title_ar)) || "";
        itemTitle.appendChild(titleSpan);

        if (item.highlightDomId && document.getElementById(item.highlightDomId)) {
          itemCard.classList.add("dga_htp_clickable");
          const showBtn = document.createElement("button");
          showBtn.type = "button";
          showBtn.className = "dga_htp_show_btn";
          showBtn.textContent = isAr ? "📍 عرض على الطاولة" : "📍 Show on Table";
          const triggerHighlight = (e) => {
            e.stopPropagation();
            highlightTableElement(item.highlightDomId);
          };
          showBtn.addEventListener("click", triggerHighlight);
          itemCard.addEventListener("click", triggerHighlight);
          itemTitle.appendChild(showBtn);
        }

        const itemBody = document.createElement("p");
        itemBody.className = "dga_htp_item_body";
        itemBody.textContent = (isAr ? (item.body_ar || item.body_en) : (item.body_en || item.body_ar)) || "";
        itemCard.append(itemTitle, itemBody);
        bodyEl.appendChild(itemCard);
      });
    };

    sections.forEach((sec, idx) => {
      const tabBtn = document.createElement("button");
      tabBtn.type = "button";
      tabBtn.className = "dga_htp_tab_btn" + (idx === 0 ? " dga_htp_tab_active" : "");
      const label = (isAr ? (sec.tab_ar || sec.tab_en) : (sec.tab_en || sec.tab_ar)) || ("Tab " + (idx + 1));
      tabBtn.textContent = (sec.icon ? sec.icon + " " : "") + label;
      tabBtn.addEventListener("click", () => renderSection(idx));
      tabsEl.appendChild(tabBtn);
    });

    card.append(tabsEl, bodyEl);
    backdrop.appendChild(card);
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) backdrop.remove(); });
    document.body.appendChild(backdrop);
    renderSection(0);
    //=========This code for "Position How to Play Panel Next to Trigger via Floating HUD"=========
    const htpTrigger = document.getElementById("dga_btn_how_to_play");
    floatingHud.setPanel("how_to_play", {
      panel: card,
      isOpen: () => Boolean(backdrop.isConnected),
      close: () => backdrop.remove()
    });
    if (htpTrigger) {
      floatingHud.open("how_to_play");
      tabsEl.addEventListener("click", () => {
        requestAnimationFrame(() => floatingHud.positionPanel(htpTrigger, card));
      });
    }
    //=========This code for "Position How to Play Panel Next to Trigger via Floating HUD"=========
  }
  //=========This code for "Game-Agnostic How to Play Interactive Guide Modal"=========

  return {
    initUtilities: initUtilities,
    floatingHud,
    showCustomDialog, closeCustomDialog, showLoadingVeil, hideLoadingVeil,
    renderRulebookEntries: renderRulebookEntries,
    openRulebookForGame: openRulebookForGame,
    openHowToPlayModal: openHowToPlayModal,
    pushActionLog: pushActionLog,
    refreshActionLogLanguage: refreshActionLogLanguage,
    clearActionLog: () => {
      dgaActionLogEntries = [];
      refreshActionLogLanguage();
    },
    playBackgroundMusic: playBackgroundMusic,
    duckBackgroundMusic: duckBackgroundMusic,
    stopAllAtmosphereAudio: stopAllAtmosphereAudio,
    requestServerRng: requestServerRng,
    setStageStatusBanner: (status) => window.DGA_TableFeatures?.setStageStatusBanner(status),
    hideStageStatusBanner: () => window.DGA_TableFeatures?.setStageStatusBanner(null),
    notifyPlayerTurn: (seatIndex) => window.DGA_TableFeatures?.notifyPlayerTurn(seatIndex),
    proposeTableVote: (config) => window.DGA_TableFeatures?.proposeTableVote(config),
    castTableVote: (decision) => window.DGA_TableFeatures?.castTableVote(decision)
  };
})();
