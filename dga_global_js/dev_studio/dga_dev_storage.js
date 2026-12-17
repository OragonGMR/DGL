//=========This code for "Dev Studio Tab 4: Asset Storage, Upload Queue & Subfolder Explorer Module"=========
window.DGA_DevStorage = (function () {
  let dgaGameSubfoldersMap = {};
  let dgaExplorerFiles = [];
  let dgaSelectedExplorerFile = null;
  let dgaCheckedFiles = new Set();
  let explorerRequestId = 0;

  const getActiveGame = () => window.DGA_DevStudio?.getActiveGame?.() || "global";
  const studioNotice = (msg) => window.DGA_DevStudio?.studioNotice?.(msg);
  const showConfirmModal = (opts) => window.DGA_DevStudio?.showConfirmModal?.(opts);

  function bindBatchUploadControls() {
    const runQueueBtn = document.getElementById("dga_btn_dev_run_upload_queue");
    const logList = document.getElementById("dga_dev_upload_log");
    const filesInput = document.getElementById("dga_dev_upload_files_input");

    if (logList) {
      logList.style.display = "none";
    }

    enhanceUploadTabUI();
    initSubfolderAssetExplorer();

    //=========This code for "Sync and Accumulate Selected or Dropped Upload Files"=========
    const updateSelectedFilesCount = () => {
      const countSpan = document.getElementById("dga_dev_file_chosen_count");
      const clearBtn = document.getElementById("dga_dev_file_clear_btn");
      if (!countSpan) return;
      const count = filesInput?.files ? filesInput.files.length : 0;
      if (count === 0) {
        countSpan.textContent = "No files selected";
        countSpan.style.color = "#94a3b8";
        if (clearBtn) clearBtn.style.display = "none";
      } else if (count === 1) {
        countSpan.textContent = "1 file selected (" + filesInput.files[0].name + ")";
        countSpan.style.color = "#38bdf8";
        if (clearBtn) clearBtn.style.display = "inline-flex";
      } else {
        countSpan.textContent = count + " files selected";
        countSpan.style.color = "#38bdf8";
        if (clearBtn) clearBtn.style.display = "inline-flex";
      }
    };

    const addFilesToUploadQueue = (incomingFiles) => {
      if (!filesInput || !incomingFiles || !incomingFiles.length) return;
      const dt = new DataTransfer();
      const seen = new Set();
      Array.from(filesInput.files || []).forEach((f) => {
        const key = f.name + ":" + f.size + ":" + f.lastModified;
        seen.add(key);
        dt.items.add(f);
      });
      Array.from(incomingFiles).forEach((f) => {
        const key = f.name + ":" + f.size + ":" + f.lastModified;
        if (!seen.has(key)) {
          seen.add(key);
          dt.items.add(f);
        }
      });
      filesInput.files = dt.files;
      updateSelectedFilesCount();
    };

    if (filesInput) {
      filesInput.addEventListener("change", updateSelectedFilesCount);
    }

    const dropzone = document.getElementById("dga_dev_file_dropzone");
    if (dropzone && filesInput) {
      const setActive = (active) => {
        dropzone.style.borderColor = active ? "#38bdf8" : "#334155";
        dropzone.style.background = active ? "rgba(56, 189, 248, 0.1)" : "#0b0f19";
      };
      ["dragenter", "dragover"].forEach((evt) => {
        dropzone.addEventListener(evt, (e) => {
          e.preventDefault();
          e.stopPropagation();
          setActive(true);
        });
      });
      ["dragleave", "dragend"].forEach((evt) => {
        dropzone.addEventListener(evt, (e) => {
          e.preventDefault();
          e.stopPropagation();
          setActive(false);
        });
      });
      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        e.stopPropagation();
        setActive(false);
        if (e.dataTransfer?.files?.length) {
          addFilesToUploadQueue(e.dataTransfer.files);
        }
      });
      dropzone.addEventListener("click", () => filesInput.click());
    }

    const clearFilesBtn = document.getElementById("dga_dev_file_clear_btn");
    if (clearFilesBtn && filesInput) {
      clearFilesBtn.addEventListener("click", () => {
        filesInput.value = "";
        updateSelectedFilesCount();
      });
    }
    //=========This code for "Sync and Accumulate Selected or Dropped Upload Files"=========

    if (!runQueueBtn) return;

    runQueueBtn.addEventListener("click", async function () {
      const gameSlugInput = document.getElementById("dga_dev_upload_game_slug");
      const ticketInput = document.getElementById("dga_dev_json_ticket_input");
      const subfolderSelect = document.getElementById("dga_dev_upload_subfolder_select");

      if (!logList) return;
      logList.innerHTML = "";
      logList.style.display = "flex";

      const rawGameSlug = (gameSlugInput?.value || "dga_game").trim();
      const normalizedGameId = rawGameSlug.startsWith("dga_") ? rawGameSlug : "dga_" + rawGameSlug;
      const chosenSubfolder = (subfolderSelect && subfolderSelect.value) ? subfolderSelect.value : "card_art";

      let uploadedUrlMap = {};

      if (filesInput && filesInput.files && filesInput.files.length > 0) {
        appendUploadLog(logList, "⏳ Processing " + filesInput.files.length + " file(s) for subfolder: /" + chosenSubfolder + "/...");

        for (let i = 0; i < filesInput.files.length; i++) {
          const file = filesInput.files[i];
          //=========This code for "Upload filename cleanup without game asset prefix"=========
          const cleanName = file.name.replace(/\s+/g, "_").toLowerCase();
          //=========This code for "Upload filename cleanup without game asset prefix"=========
          const storagePath = "dga_games/" + normalizedGameId + "/" + chosenSubfolder + "/" + cleanName;

          if (window.DGA_Supabase) {
            try {
              const res = await window.DGA_Supabase.uploadAssetToMasterBucket(storagePath, file);
              uploadedUrlMap[file.name] = res.publicUrl;
              if (chosenSubfolder === "fonts" && /\.(ttf|otf|woff2?)$/i.test(file.name)) window.DGA_ComponentForger?.refreshGameStorageFonts?.(normalizedGameId);
              appendUploadLog(logList, "✅ Uploaded: " + file.name + " => " + res.publicUrl);
            } catch (upErr) {
              appendUploadLog(logList, "❌ Failed: " + file.name + " (" + upErr.message + ")");
            }
          }
        }
      }

      if (ticketInput && ticketInput.value.trim()) {
        try {
          const parsedTicket = JSON.parse(ticketInput.value.trim());
          const records = Array.isArray(parsedTicket) ? parsedTicket : [parsedTicket];

          const isRulebookTicket = records.some(function (r) {
            return r.content_en !== undefined || r.content_ar !== undefined || (r.category_tag && r.category_tag.includes(":"));
          });

          if (isRulebookTicket) {
            appendUploadLog(logList, "📖 Detected Rulebook Ingestion Ticket: " + records.length + " section(s) parsed.");
            let rulesUpsertCount = 0;

            if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
              const client = window.DGA_Supabase.getClient();

              for (let rIdx = 0; rIdx < records.length; rIdx++) {
                const ruleItem = records[rIdx];
                const isUuid = ruleItem.rule_id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ruleItem.rule_id);

                const ruleRow = {
                  game_id: ruleItem.game_id || normalizedGameId,
                  expansion_id: ruleItem.expansion_id || null,
                  section_order: ruleItem.section_order !== undefined ? parseInt(ruleItem.section_order, 10) : (rIdx + 1),
                  category_tag: ruleItem.category_tag || "core:general",
                  title_en: ruleItem.title_en || "Untitled Rule Section",
                  title_ar: ruleItem.title_ar || ruleItem.title_en || "قسم بدون عنوان",
                  content_en: ruleItem.content_en || "",
                  content_ar: ruleItem.content_ar || ruleItem.content_en || "",
                  search_keywords_en: Array.isArray(ruleItem.search_keywords_en) ? ruleItem.search_keywords_en : [],
                  search_keywords_ar: Array.isArray(ruleItem.search_keywords_ar) ? ruleItem.search_keywords_ar : [],
                  diagram_image_urls: Array.isArray(ruleItem.diagram_image_urls) ? ruleItem.diagram_image_urls : []
                };

                if (isUuid) {
                  ruleRow.rule_id = ruleItem.rule_id;
                }

                const { error } = await client.from("dga_rulebooks").upsert(ruleRow);
                if (!error) {
                  rulesUpsertCount++;
                } else {
                  appendUploadLog(logList, "⚠️ Rule DB Upsert Notice (" + (ruleRow.title_en) + "): " + error.message);
                }
              }

              appendUploadLog(logList, "🎉 Rulebook Ingestion Complete: " + rulesUpsertCount + " / " + records.length + " section(s) saved to dga_rulebooks.");
            } else {
              appendUploadLog(logList, "ℹ️ Offline/Local Mode: Rulebook ticket verified for " + records.length + " section(s).");
            }
          } else {
            appendUploadLog(logList, "📋 Validated Card/Element JSON Ticket: " + records.length + " record(s).");

            let upsertCount = 0;
            if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
              const client = window.DGA_Supabase.getClient();

              for (let j = 0; j < records.length; j++) {
                const item = records[j];
                const dbRow = {
                  element_id: item.element_id || (normalizedGameId + "_elem_" + Date.now() + "_" + j),
                  game_id: normalizedGameId,
                  //=========This code for "Preserve Optional expansion_id on Element JSON Ticket Upsert"=========
                  expansion_id: item.expansion_id || null,
                  //=========This code for "Preserve Optional expansion_id on Element JSON Ticket Upsert"=========
                  element_category: item.element_category || "card",
                  element_subtype: item.element_subtype || "general",
                  template_id: item.template_id || null,
                  primary_art_url: item.primary_art_url || (item.art_filename && uploadedUrlMap[item.art_filename]) || null,
                  secondary_art_url: item.secondary_art_url || (item.secondary_art_filename && uploadedUrlMap[item.secondary_art_filename]) || null,
                  quantity_in_box: item.quantity_in_box || 1,
                  payload_data: item.payload_data || {}
                };

                const { error } = await client.from("dga_game_elements").upsert(dbRow);
                if (!error) {
                  upsertCount++;
                } else {
                  appendUploadLog(logList, "⚠️ DB Upsert Notice (" + dbRow.element_id + "): " + error.message);
                }
              }

              appendUploadLog(logList, "🎉 DB Upsert Complete: " + upsertCount + " / " + records.length + " element(s) written to dga_game_elements.");
            } else {
              appendUploadLog(logList, "ℹ️ Offline/Local Mode: Ticket verified and staged for " + records.length + " item(s).");
            }
          }
        } catch (err) {
          appendUploadLog(logList, "❌ JSON Ticket Error: " + err.message);
        }
      } else if (!filesInput || !filesInput.files || filesInput.files.length === 0) {
        appendUploadLog(logList, "⚠️ Notice: Select files to upload, or paste a JSON ticket to upsert wireframe data.");
      }
      fetchAndRenderSubfolderFiles();
    });
  }

  function appendUploadLog(listEl, msg) {
    if (!listEl) return;
    listEl.style.display = "flex";
    const li = document.createElement("li");
    li.textContent = msg;
    listEl.appendChild(li);
    listEl.scrollTop = listEl.scrollHeight;
  }

  function enhanceUploadTabUI() {
    const uploadTab = document.getElementById("dga_dev_tab_upload_queue");
    if (!uploadTab || uploadTab.getAttribute("data-dga-enhanced") === "true") return;
    uploadTab.setAttribute("data-dga-enhanced", "true");

    const headerEl = uploadTab.querySelector("h3");
    if (headerEl) {
      headerEl.style.cssText = "display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:10px;";
      headerEl.innerHTML =
        '<div style="display:flex; align-items:center; gap:8px;">' +
          '<span>Smart Batch Upload Queue (DGA Master Bucket & JSON Tickets)</span>' +
          '<button id="dga_btn_contract_help" type="button" style="background:#1e293b; color:#38bdf8; border:1px solid #0284c7; width:24px; height:24px; border-radius:50%; font-weight:bold; font-size:12px; cursor:pointer; display:flex; align-items:center; justify-content:center;" title="Asset Contract & Architecture Guide">?</button>' +
        '</div>' +
        '<button id="dga_btn_inspect_subfolders" type="button" class="dga_btn dga_btn_secondary" style="font-size:11px; padding:4px 10px;" title="Inspect & Edit Game Subfolders">📁 Subfolder Contract</button>';

      const helpBtn = document.getElementById("dga_btn_contract_help");
      if (helpBtn) {
        helpBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          toggleContractHelpModal();
        });
      }

      const inspectSubfoldersBtn = document.getElementById("dga_btn_inspect_subfolders");
      if (inspectSubfoldersBtn) {
        inspectSubfoldersBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          openSubfoldersModal();
        });
      }
    }

    const filesInput = document.getElementById("dga_dev_upload_files_input");
    if (filesInput && !document.getElementById("dga_dev_file_picker_wrapper")) {
      const wrapper = document.createElement("div");
      wrapper.id = "dga_dev_file_picker_wrapper";
      wrapper.style.cssText = "display:flex; align-items:center; gap:12px; margin:4px 0;";

      const pickerLabel = document.createElement("label");
      pickerLabel.className = "dga_btn dga_btn_secondary";
      pickerLabel.style.cssText = "cursor:pointer; display:inline-flex; align-items:center; gap:6px; font-size:12px; padding:6px 14px; font-weight:600; margin:0;";
      pickerLabel.innerHTML = "📁 Choose Files";

      filesInput.style.display = "none";
      filesInput.parentNode.insertBefore(wrapper, filesInput);

      pickerLabel.appendChild(filesInput);
      wrapper.appendChild(pickerLabel);

      const countSpan = document.createElement("span");
      countSpan.id = "dga_dev_file_chosen_count";
      countSpan.textContent = "No files selected";
      countSpan.style.cssText = "color:#94a3b8; font-size:12px;";
      wrapper.appendChild(countSpan);

      const clearBtn = document.createElement("button");
      clearBtn.id = "dga_dev_file_clear_btn";
      clearBtn.type = "button";
      clearBtn.className = "dga_btn_mini";
      clearBtn.textContent = "✕ Clear";
      clearBtn.style.cssText = "display:none; font-size:11px; padding:2px 8px; color:#fca5a5; border-color:#7f1d1d; background:rgba(127,29,29,0.25);";
      wrapper.appendChild(clearBtn);

      const subfolderWrap = document.createElement("div");
      subfolderWrap.style.cssText = "display:flex; align-items:center; gap:6px; margin-left:auto;";
      subfolderWrap.innerHTML =
        '<span style="font-size:11px; color:#94a3b8; font-weight:600;">Target Subfolder:</span>' +
        '<select id="dga_dev_upload_subfolder_select" class="dga_select_input" style="font-size:11px; padding:4px 8px; min-width:140px; background:#0b0f19; color:#38bdf8; border:1px solid #334155; border-radius:4px;"></select>';

      wrapper.appendChild(subfolderWrap);
      refreshSubfolderDropdown();
    }

    //=========This code for "3/4 JSON Ticket + 1/4 Drag-and-Drop Upload Zone Layout"=========
    const ticketInput = document.getElementById("dga_dev_json_ticket_input");
    if (ticketInput && !document.getElementById("dga_dev_ticket_drop_row")) {
      const splitRow = document.createElement("div");
      splitRow.id = "dga_dev_ticket_drop_row";
      splitRow.style.cssText = "display:grid; grid-template-columns:3fr 1fr; gap:10px; align-items:stretch; width:100%;";

      ticketInput.parentNode.insertBefore(splitRow, ticketInput);
      ticketInput.style.width = "100%";
      ticketInput.style.height = "100%";
      ticketInput.style.boxSizing = "border-box";
      splitRow.appendChild(ticketInput);

      const dropzone = document.createElement("div");
      dropzone.id = "dga_dev_file_dropzone";
      dropzone.title = "Drag & drop files here or click to browse";
      dropzone.style.cssText = "display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px; padding:12px; border:2px dashed #334155; border-radius:8px; background:#0b0f19; color:#94a3b8; text-align:center; cursor:pointer; user-select:none; transition:border-color 150ms ease, background 150ms ease; min-height:110px;";
      dropzone.innerHTML =
        '<span style="font-size:24px; line-height:1;">📥</span>' +
        '<strong style="font-size:12px; color:#cbd5e1;">Drop Files Here</strong>' +
        '<span style="font-size:11px; color:#64748b;">or click to browse</span>';
      splitRow.appendChild(dropzone);
    }
    //=========This code for "3/4 JSON Ticket + 1/4 Drag-and-Drop Upload Zone Layout"=========
  }

  function getDefaultSubfolders() {
    return ["card_art", "icons", "templates", "tokens", "maps_and_tiles", "covers", "audio", "wireframes", "fonts"];
  }

  function getGameSubfolders(gameId) {
    const gid = gameId || getActiveGame() || "global";
    if (dgaGameSubfoldersMap[gid]) return Array.from(new Set([...dgaGameSubfoldersMap[gid], "fonts", "icons"]));

    try {
      const stored = localStorage.getItem("dga_subfolders_" + gid);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          dgaGameSubfoldersMap[gid] = Array.from(new Set([...parsed, "fonts", "icons"]));
          return dgaGameSubfoldersMap[gid];
        }
      }
    } catch (_) {}

    const defaults = getDefaultSubfolders();
    dgaGameSubfoldersMap[gid] = defaults;
    return defaults;
  }

  function saveGameSubfolders(gameId, foldersArray) {
    const gid = gameId || getActiveGame() || "global";
    dgaGameSubfoldersMap[gid] = foldersArray;
    try {
      localStorage.setItem("dga_subfolders_" + gid, JSON.stringify(foldersArray));
    } catch (_) {}
    refreshSubfolderDropdown();
  }

  function refreshSubfolderDropdown() {
    const select = document.getElementById("dga_dev_upload_subfolder_select");
    if (!select) return;
    const folders = getGameSubfolders(getActiveGame());
    const curVal = select.value;

    select.innerHTML = "";
    folders.forEach(function (f) {
      const opt = document.createElement("option");
      opt.value = f;
      opt.textContent = "/" + f + "/";
      select.appendChild(opt);
    });

    if (curVal && folders.includes(curVal)) {
      select.value = curVal;
    }
    const viewer = document.getElementById("dga_dev_explorer_folder");
    if (viewer) { viewer.replaceChildren(...Array.from(select.options, option => option.cloneNode(true))); viewer.value = select.value; }
    populateExplorerMoveDestDropdowns();
  }

  function injectSubfoldersModalDOM() {
    if (document.getElementById("dga_dev_subfolders_modal")) return;

    const modal = document.createElement("div");
    modal.id = "dga_dev_subfolders_modal";
    modal.className = "dga_hidden";
    modal.style.cssText = "position:fixed; z-index:9850; top:50%; left:50%; transform:translate(-50%, -50%); background:#0b0f19; border:1px solid #38bdf8; border-radius:10px; width:480px; max-width:92vw; box-shadow:0 16px 48px rgba(0,0,0,0.9); padding:16px 18px; font-family:'Segoe UI',sans-serif; color:#f8fafc; font-size:12px; display:flex; flex-direction:column; gap:12px;";
    modal.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #1e293b; padding-bottom:8px;">' +
        '<div style="display:flex; align-items:center; gap:8px;">' +
          '<span style="font-size:16px;">📁</span>' +
          '<strong style="color:#38bdf8; font-size:13px;">Subfolder Contract Inspector & Editor</strong>' +
        '</div>' +
        '<button id="dga_subfolders_btn_close" style="background:transparent; border:none; color:#94a3b8; font-size:16px; cursor:pointer;">✖</button>' +
      '</div>' +
      '<div style="color:#94a3b8; font-size:11px;">' +
        'Configuring active isolated subfolders for: <strong id="dga_subfolders_game_title" style="color:#f59e0b;">' + getActiveGame() + '</strong>' +
      '</div>' +
      '<div style="display:flex; gap:6px;">' +
        '<input type="text" id="dga_subfolders_new_input" class="dga_text_input" placeholder="New subfolder name (e.g. cards_survivor)..." style="flex:1; font-size:12px; padding:6px 8px;" />' +
        '<button id="dga_subfolders_btn_add" class="dga_btn dga_btn_primary" style="font-size:12px; padding:6px 14px;">+ Add</button>' +
      '</div>' +
      '<div id="dga_subfolders_list" style="max-height:220px; overflow-y:auto; display:flex; flex-direction:column; gap:6px; background:#101318; border:1px solid #1e293b; border-radius:6px; padding:8px;"></div>' +
      '<div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid #1e293b; padding-top:8px;">' +
        '<button id="dga_subfolders_btn_reset" class="dga_btn dga_btn_secondary" style="font-size:11px; padding:4px 10px;">Reset to Defaults</button>' +
        '<button id="dga_subfolders_btn_done" class="dga_btn dga_btn_primary" style="font-size:12px; padding:6px 16px;">Done</button>' +
      '</div>';

    document.body.appendChild(modal);

    const closeBtn = document.getElementById("dga_subfolders_btn_close");
    const doneBtn = document.getElementById("dga_subfolders_btn_done");
    const addBtn = document.getElementById("dga_subfolders_btn_add");
    const resetBtn = document.getElementById("dga_subfolders_btn_reset");
    const newInp = document.getElementById("dga_subfolders_new_input");

    if (closeBtn) closeBtn.addEventListener("click", closeSubfoldersModal);
    if (doneBtn) doneBtn.addEventListener("click", closeSubfoldersModal);

    if (addBtn && newInp) {
      addBtn.addEventListener("click", function () {
        const val = newInp.value.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
        if (!val) return;
        const activeGame = getActiveGame();
        const current = getGameSubfolders(activeGame);
        if (!current.includes(val)) {
          current.push(val);
          saveGameSubfolders(activeGame, current);
          renderSubfoldersList();
        }
        newInp.value = "";
      });
      newInp.addEventListener("keydown", function (e) {
        if (e.key === "Enter") addBtn.click();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        const activeGame = getActiveGame();
        saveGameSubfolders(activeGame, getDefaultSubfolders());
        renderSubfoldersList();
      });
    }

    document.addEventListener("pointerdown", function (e) {
      const m = document.getElementById("dga_dev_subfolders_modal");
      if (m && !m.classList.contains("dga_hidden") && !m.contains(e.target) && !e.target.closest("#dga_btn_inspect_subfolders")) {
        closeSubfoldersModal();
      }
    });
  }

  function openSubfoldersModal() {
    const modal = document.getElementById("dga_dev_subfolders_modal");
    if (!modal) return;
    const titleEl = document.getElementById("dga_subfolders_game_title");
    if (titleEl) titleEl.textContent = getActiveGame();
    renderSubfoldersList();
    modal.classList.remove("dga_hidden");
  }

  function closeSubfoldersModal() {
    const modal = document.getElementById("dga_dev_subfolders_modal");
    if (modal) modal.classList.add("dga_hidden");
  }

  function renderSubfoldersList() {
    const listEl = document.getElementById("dga_subfolders_list");
    if (!listEl) return;
    listEl.innerHTML = "";

    const activeGame = getActiveGame();
    const folders = getGameSubfolders(activeGame);
    folders.forEach(function (f, idx) {
      const row = document.createElement("div");
      row.style.cssText = "display:flex; justify-content:space-between; align-items:center; padding:4px 8px; background:#161b22; border:1px solid #334155; border-radius:4px;";
      row.innerHTML =
        '<span style="font-family:monospace; color:#38bdf8;">/' + f + '/</span>' +
        '<button class="dga_btn_mini" style="background:#7f1d1d; color:#fca5a5; border:none; padding:2px 6px; font-size:10px; cursor:pointer;" data-subfolder-idx="' + idx + '">Delete</button>';

      const delBtn = row.querySelector("button");
      if (delBtn) {
        delBtn.addEventListener("click", function () {
          const updated = getGameSubfolders(activeGame).filter(function (_, i) { return i !== idx; });
          saveGameSubfolders(activeGame, updated);
          renderSubfoldersList();
        });
      }

      listEl.appendChild(row);
    });
  }

  function injectContractHelpModalDOM() {
    if (document.getElementById("dga_dev_contract_guide_modal")) return;

    const modal = document.createElement("div");
    modal.id = "dga_dev_contract_guide_modal";
    modal.className = "dga_hidden";
    modal.style.cssText = "position:fixed; z-index:9900; top:50%; left:50%; transform:translate(-50%, -50%); background:#0b0f19; border:1px solid #38bdf8; border-radius:10px; width:640px; max-width:94vw; max-height:86vh; box-shadow:0 20px 60px rgba(0,0,0,0.95); padding:18px 20px; font-family:'Segoe UI',sans-serif; color:#f8fafc; font-size:12px; display:flex; flex-direction:column; box-sizing:border-box;";
    modal.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #1e293b; padding-bottom:10px; margin-bottom:12px; flex-shrink:0;">' +
        '<div style="display:flex; align-items:center; gap:8px;">' +
          '<span style="font-size:18px;">📘</span>' +
          '<strong style="color:#38bdf8; font-size:14px; letter-spacing:0.3px;">Asset & Manifest Contract Architecture Guide</strong>' +
        '</div>' +
        '<button id="dga_contract_guide_btn_close" style="background:transparent; border:none; color:#94a3b8; font-size:16px; cursor:pointer; line-height:1; padding:2px 6px;">✖</button>' +
      '</div>' +
      '<div id="dga_contract_guide_body" style="overflow-y:auto; flex:1; padding-right:6px; display:flex; flex-direction:column; gap:14px; line-height:1.5; color:#cbd5e1;">' +
        '<section style="background:#101318; padding:10px 12px; border-radius:6px; border:1px solid #1e293b;">' +
          '<h4 style="margin:0 0 6px 0; color:#f59e0b; font-size:13px;">1. Core Philosophy: Complete Decoupling</h4>' +
          '<p style="margin:0; font-size:11.5px;">You are never forced into a rigid sequence. You can build game mechanics using <strong>wireframes first</strong> with zero art, upload illustrations in bulk without tickets, or paste card payloads directly. Neither step depends on the other.</p>' +
        '</section>' +
        '<section style="background:#101318; padding:10px 12px; border-radius:6px; border:1px solid #1e293b;">' +
          '<h4 style="margin:0 0 6px 0; color:#38bdf8; font-size:13px;">2. Wireframing Mode (Testing Mechanics with Zero Art)</h4>' +
          '<p style="margin:0 0 6px 0; font-size:11.5px;">To test gameplay without uploading images, leave the file input empty and paste a minimal JSON ticket. The database commits the rules and stats immediately:</p>' +
          '<pre style="background:#06090e; color:#38bdf8; padding:8px; border-radius:4px; font-family:monospace; font-size:11px; overflow-x:auto; margin:0;">' +
'[{\n' +
'  "element_id": "dga_themind_card_42",\n' +
'  "element_category": "card",\n' +
'  "template_id": null,\n' +
'  "primary_art_url": null,\n' +
'  "payload_data": { "number": 42, "title_en": "Card 42", "title_ar": "بطاقة 42" }\n' +
'}]' +
          '</pre>' +
        '</section>' +
        '<section style="background:#101318; padding:10px 12px; border-radius:6px; border:1px solid #1e293b;">' +
          '<h4 style="margin:0 0 6px 0; color:#34d399; font-size:13px;">3. Subfolder Isolation & Inspection</h4>' +
          '<p style="margin:0; font-size:11.5px;">Every game stores assets in its own isolated directory: <code style="color:#f59e0b;">dga_assets/dga_games/<game_id>/<subfolder>/</code>. Use the <strong>📁 Subfolder Contract</strong> button above to view, add, or customize subfolders (e.g., <code style="color:#38bdf8;">/cards_survivor/</code>, <code style="color:#38bdf8;">/map_tiles/</code>).</p>' +
        '</section>' +
        '<section style="background:#101318; padding:10px 12px; border-radius:6px; border:1px solid #1e293b;">' +
          '<h4 style="margin:0 0 6px 0; color:#f472b6; font-size:13px;">4. 99% Dynamic Templates vs. 1% Standalone JPEGs</h4>' +
          '<ul style="margin:0; padding-left:18px; font-size:11.5px; display:flex; flex-direction:column; gap:4px;">' +
            '<li><strong>99% Dynamic:</strong> Set <code style="color:#38bdf8;">template_id</code> to a template. Only cropped artwork is uploaded to <code style="color:#f59e0b;">/card_art/</code>. Bilingual text renders on canvas at 60 FPS.</li>' +
            '<li><strong>1% Standalone:</strong> Set <code style="color:#38bdf8;">template_id: null</code> and assign <code style="color:#38bdf8;">primary_art_url</code> to a full pre-baked card image. The engine renders your JPEG directly.</li>' +
          '</ul>' +
        '</section>' +
      '</div>' +
      '<div style="display:flex; justify-content:flex-end; border-top:1px solid #1e293b; padding-top:10px; margin-top:10px; flex-shrink:0;">' +
        '<button id="dga_contract_guide_btn_dismiss" class="dga_btn dga_btn_primary" style="padding:6px 18px; font-size:12px; font-weight:600;">Got It</button>' +
      '</div>';

    document.body.appendChild(modal);

    const closeBtn = document.getElementById("dga_contract_guide_btn_close");
    const dismissBtn = document.getElementById("dga_contract_guide_btn_dismiss");

    if (closeBtn) closeBtn.addEventListener("click", closeContractHelpModal);
    if (dismissBtn) dismissBtn.addEventListener("click", closeContractHelpModal);

    document.addEventListener("pointerdown", function (e) {
      const m = document.getElementById("dga_dev_contract_guide_modal");
      if (m && !m.classList.contains("dga_hidden") && !m.contains(e.target) && !e.target.closest("#dga_btn_contract_help")) {
        closeContractHelpModal();
      }
    });
  }

  function openContractHelpModal() {
    const modal = document.getElementById("dga_dev_contract_guide_modal");
    if (modal) modal.classList.remove("dga_hidden");
  }

  function closeContractHelpModal() {
    const modal = document.getElementById("dga_dev_contract_guide_modal");
    if (modal) modal.classList.add("dga_hidden");
  }

  function toggleContractHelpModal() {
    const modal = document.getElementById("dga_dev_contract_guide_modal");
    if (!modal) return;
    if (modal.classList.contains("dga_hidden")) openContractHelpModal();
    else closeContractHelpModal();
  }

  function initExplorerLinkRow() {
    const details = document.getElementById("dga_dev_asset_details");
    const nameInput = document.getElementById("dga_dev_input_rename_file");
    const moveSelect = document.getElementById("dga_dev_select_move_dest");
    const nameRow = nameInput?.parentElement;
    const moveRow = moveSelect?.parentElement;
    if (!details || !nameRow || !moveRow || document.getElementById("dga_dev_asset_link")) return;

    const grid = document.createElement("div");
    grid.style.cssText = "display:grid;grid-template-columns:auto minmax(0,1fr) max-content;align-items:center;gap:6px 8px;width:100%;";
    details.insertBefore(grid, nameRow);
    [nameRow, moveRow].forEach((row) => {
      row.style.display = "contents";
      grid.appendChild(row);
      const field = row.querySelector("input, select");
      const button = row.querySelector("button");
      if (field) field.style.cssText += ";width:100%;min-width:0;box-sizing:border-box;";
      if (button) button.style.cssText += ";width:100%;height:100%;";
    });
    const label = nameRow.querySelector(".dga_dev_prop_name").cloneNode(false);
    label.textContent = "Link:";
    const link = document.createElement("input");
    link.type = "text";
    link.readOnly = true;
    link.disabled = true;
    link.id = "dga_dev_asset_link";
    link.className = nameInput.className;
    link.style.cssText = "width:100%;min-width:0;box-sizing:border-box;";
    link.setAttribute("aria-label", "Asset public link");
    link.addEventListener("focus", () => link.select());
    link.addEventListener("click", () => link.select());
    const copy = document.createElement("button");
    copy.type = "button";
    copy.id = "dga_btn_copy_asset_link";
    copy.className = nameRow.querySelector("button").className;
    copy.style.cssText = "width:100%;height:100%;";
    copy.textContent = "Copy Link";
    copy.disabled = true;
    let resetTimer;
    copy.addEventListener("click", async () => {
      const url = link.value;
      if (!url) return;
      let copied = false;
      try {
        if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
        await navigator.clipboard.writeText(url);
        copied = true;
      } catch (_) {
        const textarea = document.createElement("textarea");
        textarea.value = url;
        textarea.style.cssText = "position:fixed;left:-9999px;top:0;";
        document.body.appendChild(textarea);
        try { textarea.select(); copied = document.execCommand("copy"); }
        catch (_) { copied = false; }
        finally { textarea.remove(); }
      }
      clearTimeout(resetTimer);
      copy.textContent = copied ? "Copied!" : "Copy failed";
      resetTimer = setTimeout(() => { copy.textContent = "Copy Link"; }, 1500);
    });
    grid.append(label, link, copy);
  }

  function initSubfolderAssetExplorer() {
    initExplorerLinkRow();
    const refreshBtn = document.getElementById("dga_btn_refresh_explorer");
    const filterInput = document.getElementById("dga_dev_explorer_filter_input");
    const selectAllChk = document.getElementById("dga_dev_chk_select_all");
    const batchMoveBtn = document.getElementById("dga_btn_batch_move");
    const batchDeleteBtn = document.getElementById("dga_btn_batch_delete");
    const subfolderSelect = document.getElementById("dga_dev_upload_subfolder_select");

    const renameBtn = document.getElementById("dga_btn_rename_single");
    const moveBtn = document.getElementById("dga_btn_move_single");
    const deleteBtn = document.getElementById("dga_btn_delete_single");
    const renameInput = document.getElementById("dga_dev_input_rename_file");

    if (refreshBtn) {
      refreshBtn.addEventListener("click", () => fetchAndRenderSubfolderFiles());
    }

    const viewer = document.getElementById("dga_dev_explorer_folder");
    if (viewer && subfolderSelect) viewer.addEventListener("change", function () {
      subfolderSelect.value = viewer.value;
      fetchAndRenderSubfolderFiles();
    });
    if (filterInput) {
      filterInput.addEventListener("input", function () {
        renderExplorerFileList(filterInput.value.trim().toLowerCase());
      });
    }

    if (selectAllChk) {
      selectAllChk.addEventListener("change", function () {
        const checkboxes = document.querySelectorAll(".dga_dev_file_chk");
        checkboxes.forEach((chk) => {
          chk.checked = selectAllChk.checked;
          const name = chk.getAttribute("data-filename");
          if (selectAllChk.checked) dgaCheckedFiles.add(name);
          else dgaCheckedFiles.delete(name);
        });
      });
    }

    if (subfolderSelect) {
      subfolderSelect.addEventListener("change", function () {
        fetchAndRenderSubfolderFiles();
      });
    }

    if (batchMoveBtn) {
      batchMoveBtn.addEventListener("click", executeBatchMove);
    }

    if (batchDeleteBtn) {
      batchDeleteBtn.addEventListener("click", executeBatchDelete);
    }

    if (renameBtn && renameInput) {
      renameBtn.addEventListener("click", executeSingleRename);
      renameInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter") executeSingleRename();
      });
    }

    if (moveBtn) moveBtn.addEventListener("click", executeSingleMove);
    if (deleteBtn) deleteBtn.addEventListener("click", executeSingleDelete);

    populateExplorerMoveDestDropdowns();
    fetchAndRenderSubfolderFiles();
  }

  function populateExplorerMoveDestDropdowns() {
    const batchDest = document.getElementById("dga_dev_select_batch_move_dest");
    const singleDest = document.getElementById("dga_dev_select_move_dest");
    const folders = getGameSubfolders(getActiveGame());

    [batchDest, singleDest].forEach((sel) => {
      if (!sel) return;
      const cur = sel.value;
      sel.innerHTML = "";
      folders.forEach((f) => {
        const opt = document.createElement("option");
        opt.value = f;
        opt.textContent = "to /" + f + "/";
        sel.appendChild(opt);
      });
      if (cur && folders.includes(cur)) sel.value = cur;
    });
  }

  async function fetchAndRenderSubfolderFiles() {
    const requestId = ++explorerRequestId;
    const subfolderSelect = document.getElementById("dga_dev_upload_subfolder_select");
    const label = document.getElementById("dga_explorer_folder_label");
    const filterInput = document.getElementById("dga_dev_explorer_filter_input");
    const selectAllChk = document.getElementById("dga_dev_chk_select_all");

    const gameSlugInput = document.getElementById("dga_dev_upload_game_slug");
    const activeGame = getActiveGame();
    const rawGameSlug = (gameSlugInput?.value || (activeGame !== "global" && activeGame) || "dga_game").trim();
    const normalizedGameId = rawGameSlug.startsWith("dga_") ? rawGameSlug : "dga_" + rawGameSlug;
    const chosenSubfolder = (subfolderSelect && subfolderSelect.value) ? subfolderSelect.value : "card_art";

    const viewer = document.getElementById("dga_dev_explorer_folder");
    if (viewer) viewer.value = chosenSubfolder;
    if (label) label.textContent = "/" + chosenSubfolder + "/";
    if (selectAllChk) selectAllChk.checked = false;
    dgaCheckedFiles.clear();
    resetSingleInspectorPreview();
    dgaExplorerFiles = [];
    renderExplorerFileList();
    populateExplorerMoveDestDropdowns();

    if (!window.DGA_Supabase || window.DGA_Supabase.isOfflineDemo()) {
      dgaExplorerFiles = [];
      renderExplorerFileList();
      return;
    }

    const client = window.DGA_Supabase.getClient();
    const folderPath = "dga_games/" + normalizedGameId + "/" + chosenSubfolder;

    try {
      const { data, error } = await client.storage.from("dga_assets").list(folderPath, {
        limit: 100,
        sortBy: { column: "name", order: "asc" }
      });

      if (requestId !== explorerRequestId) return;
      if (error || !Array.isArray(data)) {
        dgaExplorerFiles = [];
      } else {
        dgaExplorerFiles = data
          .filter((item) => item.name && !item.name.startsWith("."))
          .map((item) => {
            const { data: urlData } = client.storage.from("dga_assets").getPublicUrl(folderPath + "/" + item.name);
            return {
              name: item.name,
              size: item.metadata?.size || item.size || 0,
              path: folderPath + "/" + item.name,
              publicUrl: urlData ? urlData.publicUrl : ""
            };
          });
      }
    } catch (err) {
      if (requestId !== explorerRequestId) return;
      console.warn("Storage list error:", err);
      dgaExplorerFiles = [];
    }

    const query = filterInput ? filterInput.value.trim().toLowerCase() : "";
    renderExplorerFileList(query);
  }

  function renderExplorerFileList(query) {
    const listContainer = document.getElementById("dga_dev_file_list_container");
    if (!listContainer) return;
    listContainer.innerHTML = "";

    const q = (query || "").toLowerCase();
    const filtered = dgaExplorerFiles.filter((f) => !q || f.name.toLowerCase().includes(q));

    if (filtered.length === 0) {
      const emptyDiv = document.createElement("div");
      emptyDiv.className = "dga_dev_empty_state";
      emptyDiv.textContent = dgaExplorerFiles.length === 0
        ? "No files found in this subfolder."
        : "No files match your filter.";
      listContainer.appendChild(emptyDiv);
      return;
    }

    filtered.forEach((file) => {
      const item = document.createElement("div");
      item.className = "dga_dev_file_item" + (dgaSelectedExplorerFile && dgaSelectedExplorerFile.name === file.name ? " dga_dev_file_selected" : "");

      const chk = document.createElement("input");
      chk.type = "checkbox";
      chk.className = "dga_dev_file_chk";
      chk.setAttribute("data-filename", file.name);
      chk.checked = dgaCheckedFiles.has(file.name);
      chk.addEventListener("click", function (e) {
        e.stopPropagation();
        if (chk.checked) dgaCheckedFiles.add(file.name);
        else dgaCheckedFiles.delete(file.name);
      });

      const nameSpan = document.createElement("span");
      nameSpan.className = "dga_dev_file_item_name";
      nameSpan.textContent = file.name;
      nameSpan.title = file.name;

      const sizeSpan = document.createElement("span");
      sizeSpan.className = "dga_dev_file_item_size";
      sizeSpan.textContent = formatBytes(file.size);

      item.appendChild(chk);
      item.appendChild(nameSpan);
      item.appendChild(sizeSpan);

      item.addEventListener("click", function () {
        selectExplorerFile(file);
      });

      listContainer.appendChild(item);
    });
  }

  function formatBytes(bytes) {
    if (!bytes || bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  }

  function selectExplorerFile(file) {
    dgaSelectedExplorerFile = file;
    document.querySelectorAll(".dga_dev_file_item").forEach((el) => {
      const isCurrent = el.querySelector(".dga_dev_file_item_name")?.textContent === file.name;
      el.classList.toggle("dga_dev_file_selected", isCurrent);
    });

    const placeholder = document.getElementById("dga_dev_asset_preview_placeholder");
    const img = document.getElementById("dga_dev_asset_preview_img");
    const renameInp = document.getElementById("dga_dev_input_rename_file");
    const renameBtn = document.getElementById("dga_btn_rename_single");
    const moveSel = document.getElementById("dga_dev_select_move_dest");
    const moveBtn = document.getElementById("dga_btn_move_single");
    const delBtn = document.getElementById("dga_btn_delete_single");
    const metaSpan = document.getElementById("dga_dev_selected_file_meta");

    if (img && file.publicUrl) {
      img.src = file.publicUrl;
      img.classList.remove("dga_hidden");
      if (placeholder) placeholder.classList.add("dga_hidden");
    }

    if (renameInp) {
      renameInp.disabled = false;
      renameInp.value = file.name;
    }
    if (renameBtn) renameBtn.disabled = false;
    if (moveSel) moveSel.disabled = false;
    if (moveBtn) moveBtn.disabled = false;
    if (delBtn) delBtn.disabled = false;

    const link = document.getElementById("dga_dev_asset_link");
    const copy = document.getElementById("dga_btn_copy_asset_link");
    if (link) { link.value = file.publicUrl || ""; link.disabled = !link.value; }
    if (copy) { copy.disabled = !file.publicUrl; copy.textContent = "Copy Link"; }

    if (metaSpan) {
      metaSpan.textContent = formatBytes(file.size);
    }
  }

  function resetSingleInspectorPreview() {
    dgaSelectedExplorerFile = null;
    const placeholder = document.getElementById("dga_dev_asset_preview_placeholder");
    const img = document.getElementById("dga_dev_asset_preview_img");
    const renameInp = document.getElementById("dga_dev_input_rename_file");
    const renameBtn = document.getElementById("dga_btn_rename_single");
    const moveSel = document.getElementById("dga_dev_select_move_dest");
    const moveBtn = document.getElementById("dga_btn_move_single");
    const delBtn = document.getElementById("dga_btn_delete_single");
    const metaSpan = document.getElementById("dga_dev_selected_file_meta");

    if (img) {
      img.src = "";
      img.classList.add("dga_hidden");
    }
    if (placeholder) {
      placeholder.classList.remove("dga_hidden");
      placeholder.textContent = "Select a file to inspect";
    }
    if (renameInp) {
      renameInp.value = "";
      renameInp.disabled = true;
    }
    if (renameBtn) renameBtn.disabled = true;
    if (moveSel) moveSel.disabled = true;
    if (moveBtn) moveBtn.disabled = true;
    if (delBtn) delBtn.disabled = true;
    if (metaSpan) metaSpan.textContent = "-";
    const link = document.getElementById("dga_dev_asset_link");
    const copy = document.getElementById("dga_btn_copy_asset_link");
    if (link) { link.value = ""; link.disabled = true; }
    if (copy) { copy.disabled = true; copy.textContent = "Copy Link"; }
  }

  async function executeSingleRename() {
    if (!dgaSelectedExplorerFile) return;
    const renameInp = document.getElementById("dga_dev_input_rename_file");
    const newName = renameInp ? renameInp.value.trim() : "";
    if (!newName || newName === dgaSelectedExplorerFile.name) return;

    const subfolderSelect = document.getElementById("dga_dev_upload_subfolder_select");
    const gameSlugInput = document.getElementById("dga_dev_upload_game_slug");
    const activeGame = getActiveGame();
    const rawGameSlug = (gameSlugInput?.value || (activeGame !== "global" && activeGame) || "dga_game").trim();
    const normalizedGameId = rawGameSlug.startsWith("dga_") ? rawGameSlug : "dga_" + rawGameSlug;
    const chosenSubfolder = (subfolderSelect && subfolderSelect.value) ? subfolderSelect.value : "card_art";

    const fromPath = "dga_games/" + normalizedGameId + "/" + chosenSubfolder + "/" + dgaSelectedExplorerFile.name;
    const toPath = "dga_games/" + normalizedGameId + "/" + chosenSubfolder + "/" + newName;

    if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
      const client = window.DGA_Supabase.getClient();
      const { error } = await client.storage.from("dga_assets").move(fromPath, toPath);
      if (error) {
        studioNotice("Rename error: " + error.message);
        return;
      }
    }
    await fetchAndRenderSubfolderFiles();
    const renamed = dgaExplorerFiles.find((file) => file.name === newName);
    if (renamed) selectExplorerFile(renamed);
  }

  async function executeSingleMove() {
    if (!dgaSelectedExplorerFile) return;
    const destSel = document.getElementById("dga_dev_select_move_dest");
    const destSubfolder = destSel ? destSel.value : "";
    const subfolderSelect = document.getElementById("dga_dev_upload_subfolder_select");
    const curSubfolder = (subfolderSelect && subfolderSelect.value) ? subfolderSelect.value : "card_art";

    if (!destSubfolder || destSubfolder === curSubfolder) return;

    const gameSlugInput = document.getElementById("dga_dev_upload_game_slug");
    const activeGame = getActiveGame();
    const rawGameSlug = (gameSlugInput?.value || (activeGame !== "global" && activeGame) || "dga_game").trim();
    const normalizedGameId = rawGameSlug.startsWith("dga_") ? rawGameSlug : "dga_" + rawGameSlug;

    const fromPath = "dga_games/" + normalizedGameId + "/" + curSubfolder + "/" + dgaSelectedExplorerFile.name;
    const toPath = "dga_games/" + normalizedGameId + "/" + destSubfolder + "/" + dgaSelectedExplorerFile.name;

    if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
      const client = window.DGA_Supabase.getClient();
      const { error } = await client.storage.from("dga_assets").move(fromPath, toPath);
      if (error) {
        studioNotice("Move error: " + error.message);
        return;
      }
    }
    const movedName = dgaSelectedExplorerFile.name;
    if (subfolderSelect) subfolderSelect.value = destSubfolder;
    await fetchAndRenderSubfolderFiles();
    const moved = dgaExplorerFiles.find((file) => file.name === movedName);
    if (moved) selectExplorerFile(moved);
  }

  async function executeSingleDelete() {
    if (!dgaSelectedExplorerFile) return;

    const subfolderSelect = document.getElementById("dga_dev_upload_subfolder_select");
    const curSubfolder = (subfolderSelect && subfolderSelect.value) ? subfolderSelect.value : "card_art";
    const gameSlugInput = document.getElementById("dga_dev_upload_game_slug");
    const activeGame = getActiveGame();
    const rawGameSlug = (gameSlugInput?.value || (activeGame !== "global" && activeGame) || "dga_game").trim();
    const normalizedGameId = rawGameSlug.startsWith("dga_") ? rawGameSlug : "dga_" + rawGameSlug;

    const fullPath = "dga_games/" + normalizedGameId + "/" + curSubfolder + "/" + dgaSelectedExplorerFile.name;
    if (!await showConfirmModal({title:"Delete storage file?",what:"Permanently delete " + fullPath + "?",where:"4. Asset Storage → Subfolder Asset Explorer. This cannot be undone.",confirmLabel:"Delete File"})) return;

    if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
      const client = window.DGA_Supabase.getClient();
      const { error } = await client.storage.from("dga_assets").remove([fullPath]);
      if (error) {
        studioNotice("Delete error: " + error.message);
        return;
      }
    }
    await fetchAndRenderSubfolderFiles();
  }

  async function executeBatchMove() {
    if (dgaCheckedFiles.size === 0) {
      studioNotice("Please select at least one file using the checkboxes.");
      return;
    }
    const destSel = document.getElementById("dga_dev_select_batch_move_dest");
    const destSubfolder = destSel ? destSel.value : "";
    const subfolderSelect = document.getElementById("dga_dev_upload_subfolder_select");
    const curSubfolder = (subfolderSelect && subfolderSelect.value) ? subfolderSelect.value : "card_art";

    if (!destSubfolder || destSubfolder === curSubfolder) {
      studioNotice("Please choose a different destination subfolder.");
      return;
    }

    const gameSlugInput = document.getElementById("dga_dev_upload_game_slug");
    const activeGame = getActiveGame();
    const rawGameSlug = (gameSlugInput?.value || (activeGame !== "global" && activeGame) || "dga_game").trim();
    const normalizedGameId = rawGameSlug.startsWith("dga_") ? rawGameSlug : "dga_" + rawGameSlug;

    if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
      const client = window.DGA_Supabase.getClient();
      for (const fileName of dgaCheckedFiles) {
        const fromPath = "dga_games/" + normalizedGameId + "/" + curSubfolder + "/" + fileName;
        const toPath = "dga_games/" + normalizedGameId + "/" + destSubfolder + "/" + fileName;
        const { error } = await client.storage.from("dga_assets").move(fromPath, toPath);
        if (error) {
          studioNotice("Move error for " + fileName + ": " + error.message);
          await fetchAndRenderSubfolderFiles();
          return;
        }
      }
    }
    dgaCheckedFiles.clear();
    await fetchAndRenderSubfolderFiles();
  }

  async function executeBatchDelete() {
    if (dgaCheckedFiles.size === 0) {
      studioNotice("Please select at least one file using the checkboxes.");
      return;
    }

    const subfolderSelect = document.getElementById("dga_dev_upload_subfolder_select");
    const curSubfolder = (subfolderSelect && subfolderSelect.value) ? subfolderSelect.value : "card_art";
    const gameSlugInput = document.getElementById("dga_dev_upload_game_slug");
    const activeGame = getActiveGame();
    const rawGameSlug = (gameSlugInput?.value || (activeGame !== "global" && activeGame) || "dga_game").trim();
    const normalizedGameId = rawGameSlug.startsWith("dga_") ? rawGameSlug : "dga_" + rawGameSlug;

    const paths = Array.from(dgaCheckedFiles).map((fileName) => "dga_games/" + normalizedGameId + "/" + curSubfolder + "/" + fileName);
    if (!await showConfirmModal({title:"Delete selected storage files?",what:"Permanently delete " + paths.length + " file(s):\n" + paths.join("\n"),where:"4. Asset Storage → Subfolder Asset Explorer. This cannot be undone.",confirmLabel:"Delete Files"})) return;

    if (window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo()) {
      const client = window.DGA_Supabase.getClient();
      const { error } = await client.storage.from("dga_assets").remove(paths);
      if (error) {
        studioNotice("Batch delete error: " + error.message);
        return;
      }
    }
    dgaCheckedFiles.clear();
    await fetchAndRenderSubfolderFiles();
  }

  return {
    init: function () {
      injectContractHelpModalDOM();
      injectSubfoldersModalDOM();
      bindBatchUploadControls();
    },
    onGameContextChange: function () {
      refreshSubfolderDropdown();
      fetchAndRenderSubfolderFiles();
    },
    refreshFiles: fetchAndRenderSubfolderFiles
  };
})();
//=========This code for "Dev Studio Tab 4: Asset Storage, Upload Queue & Subfolder Explorer Module"=========
