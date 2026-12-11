//=========This code for "Component Forger Trigger States and Look Editor"=========
window.DGA_ForgerTriggers = (function () {
  function createColorPair(labelStr, valueStr, onUpdate) {
    const wrap = document.createElement("label");
    wrap.style.cssText = "display:flex;flex-direction:column;gap:3px;font-size:11px;color:#94a3b8;";
    wrap.textContent = labelStr;

    const row = document.createElement("div");
    row.style.cssText = "display:flex;align-items:center;gap:4px;";

    const textInput = document.createElement("input");
    textInput.type = "text";
    textInput.placeholder = "#rrggbb or rgba";
    textInput.value = valueStr || "";
    textInput.style.cssText = "flex:1;min-width:0;height:30px;background:#0f172a;border:1px solid #334155;border-radius:4px;padding:0 8px;font-size:11px;color:#f8fafc;box-sizing:border-box;";

    const swatch = document.createElement("input");
    swatch.type = "color";
    swatch.value = (valueStr && /^#[0-9a-fA-F]{6}$/.test(valueStr)) ? valueStr : "#38bdf8";
    swatch.style.cssText = "width:30px;height:30px;padding:1px;border:1px solid #334155;border-radius:4px;background:#0f172a;cursor:pointer;box-sizing:border-box;";

    swatch.addEventListener("input", () => {
      textInput.value = swatch.value;
      onUpdate(swatch.value);
    });

    textInput.addEventListener("input", () => {
      const val = textInput.value.trim();
      if (/^#[0-9a-fA-F]{6}$/.test(val)) {
        swatch.value = val;
      }
      onUpdate(val);
    });

    row.append(textInput, swatch);
    wrap.appendChild(row);
    return { wrap, textInput, swatch };
  }

  function createNumberInput(labelStr, val, min, max, step, placeholder, onUpdate) {
    const wrap = document.createElement("label");
    wrap.style.cssText = "display:flex;flex-direction:column;gap:3px;font-size:11px;color:#94a3b8;";
    wrap.textContent = labelStr;

    const input = document.createElement("input");
    input.type = "number";
    if (min != null) input.min = String(min);
    if (max != null) input.max = String(max);
    if (step != null) input.step = String(step);
    if (placeholder != null) input.placeholder = String(placeholder);
    input.value = val != null ? String(val) : "";
    input.style.cssText = "height:30px;background:#0f172a;border:1px solid #334155;border-radius:4px;padding:0 8px;font-size:11px;color:#f8fafc;box-sizing:border-box;width:100%;";

    input.addEventListener("input", () => {
      onUpdate(input.value.trim());
    });

    wrap.appendChild(input);
    return { wrap, input };
  }

  function renderTriggerEditor(containerEl, options = {}) {
    if (!containerEl) return null;
    containerEl.replaceChildren();

    const widgetType = options.widgetType || "button";
    const currentTriggers = window.DGA_AnimPresets?.normalizeTriggers
      ? window.DGA_AnimPresets.normalizeTriggers(options.triggers, widgetType)
      : (options.triggers || {});

    const previewOpts = options.previewOptions || {};
    let activeState = "idle";

    const panel = document.createElement("div");
    panel.className = "dga_forger_trigger_panel";

    // 1. Header with Title
    const header = document.createElement("div");
    header.className = "dga_forger_trigger_header";
    header.innerHTML = `<span>⚡ Trigger States & Visual Look</span><small style="color:#38bdf8;font-size:10px;text-transform:uppercase;">${widgetType}</small>`;
    panel.appendChild(header);

    // 2. State Selector Tabs
    const tabsBar = document.createElement("div");
    tabsBar.className = "dga_forger_trigger_tabs";

    const statesList = window.DGA_AnimPresets?.TRIGGER_STATES || [
      { id: "idle", label: "Normal (Idle)", icon: "⏸️" },
      { id: "on_hover", label: "On Hover", icon: "🖱️" },
      { id: "on_click", label: "On Click", icon: "👆" },
      { id: "on_show", label: "On Show", icon: "✨" },
      { id: "on_hide", label: "On Hide", icon: "💨" },
      { id: "disabled", label: "Disabled", icon: "🔒" }
    ];

    const tabButtons = new Map();
    statesList.forEach(st => {
      const tabBtn = document.createElement("button");
      tabBtn.type = "button";
      tabBtn.className = "dga_forger_trigger_tab" + (st.id === activeState ? " active" : "");
      tabBtn.title = st.description || st.label;
      tabBtn.textContent = `${st.icon} ${st.label}`;
      tabBtn.addEventListener("click", () => {
        activeState = st.id;
        tabButtons.forEach((b, k) => b.classList.toggle("active", k === activeState));
        renderConfigGrid();
        playCurrentState();
      });
      tabsBar.appendChild(tabBtn);
      tabButtons.set(st.id, tabBtn);
    });
    panel.appendChild(tabsBar);

    // 3. Live Mini Preview Stage & Quick Action Bar
    const previewStageWrapper = document.createElement("div");
    previewStageWrapper.style.cssText = "display:flex;flex-direction:column;gap:6px;width:100%;";

    const previewStage = document.createElement("div");
    previewStage.className = "dga_forger_trigger_preview_stage";

    // Mini sample element generator
    let sampleNode = null;
    function buildSampleNode() {
      const root = document.createElement("div");
      root.className = "dga_widget_root";
      root.style.cssText = "position:relative;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;user-select:none;touch-action:manipulation;transition:all 0.22s ease;";

      if (previewOpts.borderRadius != null) root.style.borderRadius = previewOpts.borderRadius + "px";
      if (previewOpts.bgColor) root.style.backgroundColor = previewOpts.bgColor;
      if (previewOpts.borderColor) root.style.borderColor = previewOpts.borderColor;
      if (previewOpts.textColor) root.style.color = previewOpts.textColor;

      if (widgetType === "dropdown") {
        root.classList.add("dga_widget_dropdown");
        root.style.minWidth = "120px";
        root.style.height = "34px";
        root.style.padding = "0 10px";
        root.innerHTML = `<span style="flex:1;text-align:start;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${previewOpts.labelEn || "Option 1"}</span><span style="font-size:10px;color:#38bdf8;margin-inline-start:8px;">▼</span>`;
      } else if (widgetType === "toggle") {
        root.classList.add("dga_widget_toggle", "active", "is_checked");
        root.style.padding = "4px 8px";
        root.innerHTML = `<span class="dga_widget_toggle_title" style="font-size:12px;margin-inline-end:6px;">${previewOpts.labelEn || "Toggle"}</span><span class="dga_widget_toggle_track" style="width:38px;height:20px;display:inline-flex;align-items:center;padding:2px;background:#0284c7;border-radius:10px;border:1px solid #38bdf8;"><span class="dga_widget_toggle_thumb" style="width:14px;height:14px;background:#fff;border-radius:50%;transform:translateX(18px);"></span></span><span class="dga_widget_toggle_label" style="font-size:11px;font-weight:600;margin-inline-start:6px;color:#38bdf8;">ON</span>`;
      } else if (widgetType === "counter") {
        root.classList.add("dga_widget_counter");
        root.style.padding = "3px 6px";
        root.style.gap = "4px";
        root.innerHTML = `<span class="dga_widget_counter_btn" style="width:24px;height:24px;display:flex;align-items:center;justify-content:center;background:#1e293b;border-radius:4px;color:#fff;font-weight:bold;font-size:13px;">−</span><span class="dga_widget_counter_val" style="min-width:28px;text-align:center;font-size:13px;font-weight:bold;color:#38bdf8;">3</span><span class="dga_widget_counter_btn" style="width:24px;height:24px;display:flex;align-items:center;justify-content:center;background:#1e293b;border-radius:4px;color:#fff;font-weight:bold;font-size:13px;">+</span>`;
      } else if (widgetType === "layer" || widgetType === "component") {
        root.style.width = "100px";
        root.style.height = "130px";
        root.style.borderRadius = "8px";
        root.style.border = "1px solid #334155";
        root.style.background = "#1e293b";
        root.style.display = "flex";
        root.style.flexDirection = "column";
        root.style.alignItems = "center";
        root.style.justifyContent = "center";
        root.style.padding = "6px";
        root.innerHTML = `<span style="font-size:24px;line-height:1;">🃏</span><span style="font-size:11px;font-weight:600;color:#e2e8f0;margin-top:6px;text-align:center;">${previewOpts.labelEn || "Layer Card"}</span>`;
      } else {
        root.classList.add("dga_widget_button");
        root.style.minWidth = "90px";
        root.style.height = "34px";
        root.style.padding = "0 14px";
        root.style.borderRadius = (previewOpts.borderRadius ?? 8) + "px";
        root.style.fontSize = "12px";
        root.style.fontWeight = "600";
        root.textContent = previewOpts.labelEn || "Action Button";
      }

      return root;
    }

    function refreshSampleNode() {
      previewStage.replaceChildren();
      sampleNode = buildSampleNode();
      previewStage.appendChild(sampleNode);
    }
    refreshSampleNode();

    // Quick Action Bar
    const previewActionBar = document.createElement("div");
    previewActionBar.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:8px;";

    const stateDesc = document.createElement("small");
    stateDesc.style.cssText = "color:#64748b;font-size:10px;";
    stateDesc.textContent = "Live mini preview matches table styling.";

    const actionBtns = document.createElement("div");
    actionBtns.style.cssText = "display:flex;gap:6px;";

    const replayBtn = document.createElement("button");
    replayBtn.type = "button";
    replayBtn.className = "dga_btn dga_btn_secondary";
    replayBtn.textContent = "▶ Replay State";
    replayBtn.style.cssText = "font-size:11px;padding:3px 8px;";
    replayBtn.addEventListener("click", () => playCurrentState());

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "dga_btn dga_btn_secondary";
    resetBtn.textContent = "↺ Reset State";
    resetBtn.style.cssText = "font-size:11px;padding:3px 8px;";
    resetBtn.addEventListener("click", () => {
      const def = window.DGA_AnimPresets?.getDefaultTriggers(widgetType);
      if (def && def[activeState]) {
        currentTriggers[activeState] = JSON.parse(JSON.stringify(def[activeState]));
        renderConfigGrid();
        playCurrentState();
        notifyChange();
      }
    });

    actionBtns.append(replayBtn, resetBtn);
    previewActionBar.append(stateDesc, actionBtns);

    previewStageWrapper.append(previewStage, previewActionBar);
    panel.appendChild(previewStageWrapper);

    // 4. State Configuration Grid
    const gridContainer = document.createElement("div");
    gridContainer.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;box-sizing:border-box;";
    panel.appendChild(gridContainer);

    function playCurrentState() {
      if (!sampleNode) return;
      window.DGA_AnimTriggers?.triggerState(sampleNode, activeState, {
        triggers: currentTriggers,
        widgetType
      });
    }

    function notifyChange() {
      playCurrentState();
      if (typeof options.onChange === "function") {
        try {
          options.onChange(JSON.parse(JSON.stringify(currentTriggers)));
        } catch (_) {
          options.onChange(currentTriggers);
        }
      }
    }

    function renderConfigGrid() {
      gridContainer.replaceChildren();
      const cfg = currentTriggers[activeState] || { preset: "none", duration_ms: 0, look: {} };
      const look = cfg.look || (cfg.look = {});

      // 1. Motion Preset Selector
      const presetWrap = document.createElement("label");
      presetWrap.style.cssText = "display:flex;flex-direction:column;gap:3px;font-size:11px;color:#94a3b8;";
      presetWrap.textContent = "Motion Preset";

      const presetSelect = document.createElement("select");
      presetSelect.className = "dga_select_input";
      presetSelect.style.cssText = "height:30px;background:#0f172a;border:1px solid #334155;border-radius:4px;padding:0 6px;font-size:11px;color:#f8fafc;width:100%;box-sizing:border-box;";

      const presets = window.DGA_AnimPresets?.getPresetsForType(widgetType) || [];
      presets.forEach(p => {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = p.label;
        presetSelect.appendChild(opt);
      });
      presetSelect.value = cfg.preset || "none";
      presetSelect.addEventListener("change", () => {
        cfg.preset = presetSelect.value;
        const selectedPreset = window.DGA_AnimPresets?.getPreset(cfg.preset);
        if (selectedPreset && selectedPreset.durationMs && !cfg.duration_ms) {
          cfg.duration_ms = selectedPreset.durationMs;
          durationInput.input.value = String(cfg.duration_ms);
        }
        notifyChange();
      });
      presetWrap.appendChild(presetSelect);

      // 2. Duration (ms) Input
      const durationInput = createNumberInput("Duration (ms)", cfg.duration_ms ?? 0, 0, 5000, 20, "250", (val) => {
        cfg.duration_ms = val ? Math.max(0, parseInt(val, 10)) : 0;
        notifyChange();
      });

      // 3. Fill / Tint Color
      const tintInput = createColorPair("Fill / Tint Color", look.bg_tint || "", (val) => {
        look.bg_tint = val;
        notifyChange();
      });

      // 4. Border Color
      const borderInput = createColorPair("Border Color", look.border_color || "", (val) => {
        look.border_color = val;
        notifyChange();
      });

      // 5. Text Color
      const textInput = createColorPair("Text Color", look.text_color || "", (val) => {
        look.text_color = val;
        notifyChange();
      });

      // 6. Glow Color
      const glowInput = createColorPair("Glow Color", look.glow_color || "", (val) => {
        look.glow_color = val;
        notifyChange();
      });

      // 7. Brightness
      const brightInput = createNumberInput("Brightness (1 = default)", look.brightness || "", 0.2, 2.5, 0.05, "1.0", (val) => {
        look.brightness = val;
        notifyChange();
      });

      // 8. Opacity
      const opacityInput = createNumberInput("Opacity (0–1)", look.opacity || "", 0, 1, 0.05, "1.0", (val) => {
        look.opacity = val;
        notifyChange();
      });

      // 9. State Image URL (Full Span across 2 columns)
      const imgWrap = document.createElement("label");
      imgWrap.style.cssText = "grid-column:1/-1;display:flex;flex-direction:column;gap:3px;font-size:11px;color:#94a3b8;";
      imgWrap.textContent = "State Background Image URL (Optional)";

      const imgRow = document.createElement("div");
      imgRow.style.cssText = "display:flex;gap:6px;align-items:center;";

      const imgInput = document.createElement("input");
      imgInput.type = "text";
      imgInput.placeholder = "https://... or Storage asset path";
      imgInput.value = look.state_image_url || "";
      imgInput.style.cssText = "flex:1;min-width:0;height:30px;background:#0f172a;border:1px solid #334155;border-radius:4px;padding:0 8px;font-size:11px;color:#f8fafc;box-sizing:border-box;";

      imgInput.addEventListener("input", () => {
        look.state_image_url = imgInput.value.trim();
        notifyChange();
      });

      const pickBtn = document.createElement("button");
      pickBtn.type = "button";
      pickBtn.className = "dga_btn dga_btn_secondary";
      pickBtn.textContent = "📁 Pick";
      pickBtn.style.cssText = "height:30px;padding:0 12px;font-size:11px;white-space:nowrap;box-sizing:border-box;";

      pickBtn.addEventListener("click", () => {
        const pickerCallback = (url) => {
          if (url) {
            imgInput.value = url;
            look.state_image_url = url;
            notifyChange();
          }
        };
        if (typeof options.openAssetPicker === "function") {
          options.openAssetPicker(imgInput, pickerCallback);
        } else if (typeof window.DGA_ForgerSharedDialogs?.openAssetPicker === "function") {
          window.DGA_ForgerSharedDialogs.openAssetPicker(imgInput, pickerCallback);
        } else {
          const direct = window.prompt("Enter State Background Image URL:", imgInput.value);
          if (direct !== null) {
            pickerCallback(direct.trim());
          }
        }
      });

      imgRow.append(imgInput, pickBtn);
      imgWrap.appendChild(imgRow);

      // Append all controls to grid
      gridContainer.append(
        presetWrap,
        durationInput.wrap,
        tintInput.wrap,
        borderInput.wrap,
        textInput.wrap,
        glowInput.wrap,
        brightInput.wrap,
        opacityInput.wrap,
        imgWrap
      );
    }

    renderConfigGrid();
    playCurrentState();

    containerEl.appendChild(panel);
    return {
      panel,
      getCurrentTriggers: () => JSON.parse(JSON.stringify(currentTriggers)),
      replay: playCurrentState,
      setWidgetType: (newType) => {
        renderTriggerEditor(containerEl, { ...options, widgetType: newType, triggers: currentTriggers });
      }
    };
  }

  return {
    renderTriggerEditor
  };
})();
//=========This code for "Component Forger Trigger States and Look Editor"=========
