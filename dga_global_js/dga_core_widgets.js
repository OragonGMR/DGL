//=========This code for "Interactive Widgets Engine and Runtime AI Methods"=========
window.DGA_Widgets = (function () {
  const WIDGET_TYPES = Object.freeze(["button", "dropdown", "toggle", "counter"]);

  function getLang() {
    const code = (window.DGA_I18n?.getLanguage?.() || document.documentElement.lang || "en").toLowerCase();
    return code.startsWith("ar") ? "ar" : "en";
  }

  function t(obj, key, fallback = "") {
    if (!obj) return fallback;
    const lang = getLang();
    if (lang === "ar") {
      return obj[key + "_ar"] || obj[key + "_en"] || obj[key] || fallback;
    }
    return obj[key + "_en"] || obj[key + "_ar"] || obj[key] || fallback;
  }

  function isCADActive() {
    return Boolean(
      document.body?.classList?.contains("dga_cad_active") ||
      window.DGA_LayoutCAD?.isCADActive?.()
    );
  }

  function isWidgetTemplate(tpl) {
    const type = tpl?.layer_stack_config?.widget_type;
    return typeof type === "string" && WIDGET_TYPES.includes(type.toLowerCase());
  }

  function isWidgetElement(row, tpl) {
    const rowType = row?.payload_data?.widget_type;
    if (typeof rowType === "string" && WIDGET_TYPES.includes(rowType.toLowerCase())) return true;
    const cat = row?.element_category;
    if (typeof cat === "string" && WIDGET_TYPES.includes(cat.toLowerCase())) return true;
    return isWidgetTemplate(tpl);
  }

  function resolveWidgetSpec(row, tpl) {
    const rawType = (
      row?.payload_data?.widget_type ||
      row?.element_category ||
      tpl?.layer_stack_config?.widget_type ||
      ""
    ).toLowerCase();

    if (!WIDGET_TYPES.includes(rawType)) return null;

    const tplCfg = (tpl?.layer_stack_config?.widget_config && typeof tpl.layer_stack_config.widget_config === "object")
      ? tpl.layer_stack_config.widget_config
      : {};
    const rowCfg = (row?.payload_data?.widget_config && typeof row.payload_data.widget_config === "object")
      ? row.payload_data.widget_config
      : {};

    const config = {
      ...tplCfg,
      ...rowCfg,
      label_en: rowCfg.label_en || row?.payload_data?.title_en || tplCfg.label_en || "",
      label_ar: rowCfg.label_ar || row?.payload_data?.title_ar || tplCfg.label_ar || ""
    };

    if (rawType === "button") {
      if (!config.label_en && !config.label_ar) {
        config.label_en = row?.payload_data?.title_en || tplCfg.label_en || "";
        config.label_ar = row?.payload_data?.title_ar || tplCfg.label_ar || "";
      }
    } else if (rawType === "dropdown") {
      config.placeholder_en = config.placeholder_en || "Select...";
      config.placeholder_ar = config.placeholder_ar || "اختر...";
      if (!Array.isArray(config.options) || config.options.length === 0) {
        config.options = [
          { value: "option_1", label_en: "Option 1", label_ar: "خيار 1" },
          { value: "option_2", label_en: "Option 2", label_ar: "خيار 2" }
        ];
      }
    } else if (rawType === "toggle") {
      config.on_label_en = config.on_label_en || "ON";
      config.on_label_ar = config.on_label_ar || "مفعل";
      config.off_label_en = config.off_label_en || "OFF";
      config.off_label_ar = config.off_label_ar || "معطل";
    } else if (rawType === "counter") {
      config.min = config.min != null ? Number(config.min) : 0;
      config.max = config.max != null ? Number(config.max) : 99;
      config.step = config.step != null ? Number(config.step) : 1;
    }

    const mergedTriggers = {
      ...(tpl?.layer_stack_config?.triggers || {}),
      ...(row?.payload_data?.triggers || {})
    };

    const triggers = window.DGA_AnimPresets
      ? window.DGA_AnimPresets.normalizeTriggers(mergedTriggers, rawType)
      : mergedTriggers;

    const disabled = Boolean(row?.payload_data?.disabled);

    return {
      type: rawType,
      config,
      triggers,
      disabled
    };
  }

  function emitChange(widgetId, hostEl, elementRow, widgetType, value) {
    const detail = {
      widgetId,
      domId: hostEl ? hostEl.id : "",
      widgetType,
      value,
      elementRow,
      hostEl
    };
    try {
      //=========This code for "Route Widget Changes to Shared Logic Runtime"=========
      window.DGA_LogicRuntime?.handleWidgetChange?.(detail);
      //=========This code for "Route Widget Changes to Shared Logic Runtime"=========
      window.DGA_ActiveGame?.onWidgetChange?.(detail);
      window.DGA_ActiveGame?.onCardInteract?.("widget_change", elementRow, hostEl);
    } catch (err) {
      console.warn("[DGA_Widgets] onWidgetChange handler error:", err);
    }
    try {
      if (hostEl) {
        hostEl.dispatchEvent(new CustomEvent("dga:widget-change", { bubbles: true, detail }));
      }
    } catch (_) {}
  }

  function emitButtonClick(widgetId, hostEl, elementRow) {
    const detail = {
      widgetId,
      domId: hostEl ? hostEl.id : "",
      elementRow,
      hostEl
    };
    try {
      //=========This code for "Route Button Clicks to Shared Logic Runtime"=========
      window.DGA_LogicRuntime?.handleButtonClick?.(widgetId, elementRow);
      //=========This code for "Route Button Clicks to Shared Logic Runtime"=========
      window.DGA_ActiveGame?.onButtonClick?.(widgetId, elementRow, hostEl);
      window.DGA_ActiveGame?.onWidgetChange?.({ ...detail, widgetType: "button", value: true });
      window.DGA_ActiveGame?.onCardInteract?.("button_click", elementRow, hostEl);
    } catch (err) {
      console.warn("[DGA_Widgets] onButtonClick handler error:", err);
    }
    try {
      if (hostEl) {
        hostEl.dispatchEvent(new CustomEvent("dga:button-click", { bubbles: true, detail }));
        hostEl.dispatchEvent(new CustomEvent("dga:widget-change", { bubbles: true, detail: { ...detail, widgetType: "button", value: true } }));
      }
    } catch (_) {}
  }

  // Global click-outside listener to close open dropdown menus
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".dga_widget_dropdown")) {
      document.querySelectorAll(".dga_widget_dropdown.dga_open").forEach(dd => {
        dd.classList.remove("dga_open");
        const menu = dd.querySelector(".dga_widget_dropdown_menu");
        if (menu) menu.classList.add("dga_hidden");
      });
    }
  });

  function renderWidgetNode(hostEl, elementRow, templateRow, options = {}) {
    if (!hostEl) return null;

    const spec = resolveWidgetSpec(elementRow, templateRow);
    if (!spec) return null;

    // Unbind and remove any previous widget root from hostEl
    const existingRoots = hostEl.querySelectorAll(".dga_widget_root");
    existingRoots.forEach(r => {
      window.DGA_AnimTriggers?.unbindTriggers(r);
      r.remove();
    });

    hostEl.classList.add("dga_widget_host");

    // Resolve initial state value
    let stateValue;
    if (spec.type === "dropdown") {
      stateValue = elementRow?.payload_data?.widget_value ?? elementRow?.payload_data?.value ?? spec.config.initial_value ?? spec.config.options?.[0]?.value ?? "";
    } else if (spec.type === "toggle") {
      stateValue = Boolean(elementRow?.payload_data?.widget_value ?? elementRow?.payload_data?.value ?? spec.config.initial_value ?? false);
    } else if (spec.type === "counter") {
      stateValue = Number(elementRow?.payload_data?.widget_value ?? elementRow?.payload_data?.value ?? spec.config.initial_value ?? spec.config.min ?? 0);
    } else {
      stateValue = true;
    }

    const widgetId = hostEl.id || elementRow?.element_id || "widget";
    const widgetState = {
      elementRow,
      templateRow,
      spec,
      value: stateValue,
      options,
      root: null
    };
    hostEl._dgaWidgetState = widgetState;

    const widgetRoot = document.createElement("div");
    widgetRoot.className = "dga_widget_root dga_widget_" + spec.type;
    widgetRoot.dataset.dgaWidgetType = spec.type;
    widgetRoot.dataset.dgaWidgetId = widgetId;
    widgetState.root = widgetRoot;

    // Build specific control markup
    if (spec.type === "button") {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dga_widget_btn_surface dga_widget_button";

      if (spec.config.icon) {
        const iconSpan = document.createElement("span");
        iconSpan.className = "dga_widget_btn_icon";
        iconSpan.textContent = spec.config.icon;
        btn.appendChild(iconSpan);
      }

      const label = t(spec.config, "label");
      if (label) {
        const labelSpan = document.createElement("span");
        labelSpan.className = "dga_widget_btn_label";
        labelSpan.textContent = label;
        btn.appendChild(labelSpan);
      }

      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (widgetState.spec.disabled || isCADActive()) return;
        window.DGA_AnimTriggers?.triggerState(widgetRoot, "on_click");
        emitButtonClick(widgetId, hostEl, elementRow);
      });

      widgetRoot.appendChild(btn);
    } else if (spec.type === "dropdown") {
      const dd = document.createElement("div");
      dd.className = "dga_widget_dropdown";

      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "dga_widget_dropdown_trigger";

      const labelSpan = document.createElement("span");
      labelSpan.className = "dga_widget_dropdown_label";

      const updateDropdownLabel = () => {
        const selected = (spec.config.options || []).find(o => String(o.value) === String(widgetState.value));
        labelSpan.textContent = selected
          ? (t(selected, "label") || selected.value)
          : (t(spec.config, "placeholder") || "Select...");
      };
      updateDropdownLabel();

      const caret = document.createElement("span");
      caret.className = "dga_widget_dropdown_caret";
      caret.textContent = "▼";

      trigger.append(labelSpan, caret);

      const menu = document.createElement("div");
      menu.className = "dga_widget_dropdown_menu dga_hidden";

      const buildMenuItems = () => {
        menu.replaceChildren();
        (spec.config.options || []).forEach(opt => {
          const item = document.createElement("button");
          item.type = "button";
          item.className = "dga_widget_dropdown_item" + (String(opt.value) === String(widgetState.value) ? " active" : "");
          item.dataset.value = String(opt.value);
          item.textContent = t(opt, "label") || opt.value;
          item.addEventListener("click", (e) => {
            e.stopPropagation();
            if (widgetState.spec.disabled || isCADActive()) return;
            widgetState.value = opt.value;
            if (elementRow?.payload_data) elementRow.payload_data.widget_value = opt.value;
            updateDropdownLabel();
            menu.classList.add("dga_hidden");
            dd.classList.remove("dga_open");
            menu.querySelectorAll(".dga_widget_dropdown_item").forEach(it => {
              it.classList.toggle("active", it.dataset.value === String(opt.value));
            });
            window.DGA_AnimTriggers?.triggerState(widgetRoot, "on_click");
            emitChange(widgetId, hostEl, elementRow, "dropdown", widgetState.value);
          });
          menu.appendChild(item);
        });
      };
      buildMenuItems();

      trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        if (widgetState.spec.disabled || isCADActive()) return;
        const isClosed = menu.classList.contains("dga_hidden");
        document.querySelectorAll(".dga_widget_dropdown.dga_open").forEach(other => {
          if (other !== dd) {
            other.classList.remove("dga_open");
            other.querySelector(".dga_widget_dropdown_menu")?.classList.add("dga_hidden");
          }
        });
        if (isClosed) {
          menu.classList.remove("dga_hidden");
          dd.classList.add("dga_open");
        } else {
          menu.classList.add("dga_hidden");
          dd.classList.remove("dga_open");
        }
      });

      dd.append(trigger, menu);
      widgetRoot.appendChild(dd);
      widgetState._updateDropdown = updateDropdownLabel;
      widgetState._buildMenuItems = buildMenuItems;
    } else if (spec.type === "toggle") {
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.role = "switch";
      toggle.className = "dga_widget_toggle_surface dga_widget_toggle" + (widgetState.value ? " active is_checked" : "");
      toggle.setAttribute("aria-checked", widgetState.value ? "true" : "false");

      const titleText = t(spec.config, "label");
      if (titleText) {
        const titleSpan = document.createElement("span");
        titleSpan.className = "dga_widget_toggle_title";
        titleSpan.textContent = titleText;
        toggle.appendChild(titleSpan);
      }

      const track = document.createElement("span");
      track.className = "dga_widget_toggle_track";
      const thumb = document.createElement("span");
      thumb.className = "dga_widget_toggle_thumb";
      track.appendChild(thumb);

      const stateBadge = document.createElement("span");
      stateBadge.className = "dga_widget_toggle_label";

      const updateToggleUI = () => {
        toggle.setAttribute("aria-checked", widgetState.value ? "true" : "false");
        toggle.classList.toggle("active", Boolean(widgetState.value));
        toggle.classList.toggle("is_checked", Boolean(widgetState.value));
        stateBadge.textContent = widgetState.value
          ? (t(spec.config, "on_label") || "ON")
          : (t(spec.config, "off_label") || "OFF");
      };
      updateToggleUI();

      toggle.append(track, stateBadge);

      toggle.addEventListener("click", (e) => {
        e.stopPropagation();
        if (widgetState.spec.disabled || isCADActive()) return;
        widgetState.value = !widgetState.value;
        if (elementRow?.payload_data) elementRow.payload_data.widget_value = widgetState.value;
        updateToggleUI();
        window.DGA_AnimTriggers?.triggerState(widgetRoot, "on_click");
        emitChange(widgetId, hostEl, elementRow, "toggle", widgetState.value);
      });

      widgetRoot.appendChild(toggle);
      widgetState._updateToggle = updateToggleUI;
    } else if (spec.type === "counter") {
      const bar = document.createElement("div");
      bar.className = "dga_widget_counter_bar dga_widget_counter";

      const minusBtn = document.createElement("button");
      minusBtn.type = "button";
      minusBtn.className = "dga_widget_counter_btn";
      minusBtn.dataset.dir = "-";
      minusBtn.textContent = "−";

      const valDisplay = document.createElement("span");
      valDisplay.className = "dga_widget_counter_val";

      const plusBtn = document.createElement("button");
      plusBtn.type = "button";
      plusBtn.className = "dga_widget_counter_btn";
      plusBtn.dataset.dir = "+";
      plusBtn.textContent = "+";

      const updateCounterUI = () => {
        const pfx = t(spec.config, "prefix");
        const sfx = t(spec.config, "suffix");
        valDisplay.textContent = (pfx ? pfx + " " : "") + widgetState.value + (sfx ? " " + sfx : "");
      };
      updateCounterUI();

      const handleStep = (dir) => {
        if (widgetState.spec.disabled || isCADActive()) return;
        const step = Number(spec.config.step) || 1;
        const min = spec.config.min != null ? Number(spec.config.min) : -Infinity;
        const max = spec.config.max != null ? Number(spec.config.max) : Infinity;

        const nextVal = Math.min(max, Math.max(min, Number(widgetState.value) + (dir === "+" ? step : -step)));
        if (nextVal === widgetState.value) {
          window.DGA_AnimTriggers?.triggerState(widgetRoot, "disabled");
          return;
        }
        widgetState.value = nextVal;
        if (elementRow?.payload_data) elementRow.payload_data.widget_value = nextVal;
        updateCounterUI();
        window.DGA_AnimTriggers?.triggerState(widgetRoot, "on_click");
        emitChange(widgetId, hostEl, elementRow, "counter", widgetState.value);
      };

      minusBtn.addEventListener("click", (e) => { e.stopPropagation(); handleStep("-"); });
      plusBtn.addEventListener("click", (e) => { e.stopPropagation(); handleStep("+"); });

      bar.append(minusBtn, valDisplay, plusBtn);
      widgetRoot.appendChild(bar);
      widgetState._updateCounter = updateCounterUI;
    }

    // Bind triggers and initial disabled state
    window.DGA_AnimTriggers?.bindTriggers(widgetRoot, spec.triggers, {
      widgetType: spec.type,
      isCadMode: isCADActive
    });

    if (spec.disabled) {
      window.DGA_AnimTriggers?.setDisabled(widgetRoot, true);
    }

    hostEl.appendChild(widgetRoot);
    return widgetRoot;
  }

  function resolveHost(domIdOrEl) {
    if (!domIdOrEl) return null;
    if (domIdOrEl instanceof Element) {
      if (domIdOrEl._dgaWidgetState) return domIdOrEl;
      const host = domIdOrEl.closest(".dga_widget_host");
      if (host?._dgaWidgetState) return host;
      return domIdOrEl;
    }
    if (typeof domIdOrEl === "string") {
      const el = document.getElementById(domIdOrEl) || document.querySelector(`[data-dga-widget-id="${domIdOrEl}"]`);
      if (el?._dgaWidgetState) return el;
      if (el?.closest(".dga_widget_host")?._dgaWidgetState) return el.closest(".dga_widget_host");
      return el;
    }
    return null;
  }

  function updateWidget(domIdOrEl, patch = {}) {
    const host = resolveHost(domIdOrEl);
    const state = host?._dgaWidgetState;
    if (!state) return false;

    if (patch.options && Array.isArray(patch.options)) {
      state.spec.config.options = patch.options;
      state._buildMenuItems?.();
    }
    if (patch.value !== undefined) {
      setWidgetValue(host, patch.value);
    }
    if (patch.checked !== undefined) {
      setWidgetValue(host, Boolean(patch.checked));
    }
    if (patch.min !== undefined) state.spec.config.min = Number(patch.min);
    if (patch.max !== undefined) state.spec.config.max = Number(patch.max);
    if (patch.step !== undefined) state.spec.config.step = Number(patch.step);
    if (patch.label_en !== undefined) state.spec.config.label_en = patch.label_en;
    if (patch.label_ar !== undefined) state.spec.config.label_ar = patch.label_ar;
    if (patch.disabled !== undefined) {
      setWidgetDisabled(host, Boolean(patch.disabled));
    }

    state._updateDropdown?.();
    state._updateToggle?.();
    state._updateCounter?.();
    return true;
  }

  function setWidgetOptions(domIdOrEl, optionsArray, selectedValue) {
    const host = resolveHost(domIdOrEl);
    const state = host?._dgaWidgetState;
    if (!state || state.spec.type !== "dropdown") return false;

    state.spec.config.options = Array.isArray(optionsArray) ? optionsArray : [];
    state._buildMenuItems?.();
    if (selectedValue !== undefined) {
      setWidgetValue(host, selectedValue);
    } else {
      state._updateDropdown?.();
    }
    return true;
  }

  function setWidgetValue(domIdOrEl, value) {
    const host = resolveHost(domIdOrEl);
    const state = host?._dgaWidgetState;
    if (!state) return false;

    state.value = value;
    if (state.elementRow?.payload_data) {
      state.elementRow.payload_data.widget_value = value;
    }
    state._updateDropdown?.();
    state._updateToggle?.();
    state._updateCounter?.();
    return true;
  }

  function getWidgetValue(domIdOrEl) {
    const host = resolveHost(domIdOrEl);
    return host?._dgaWidgetState ? host._dgaWidgetState.value : null;
  }

  function setWidgetDisabled(domIdOrEl, disabled) {
    const host = resolveHost(domIdOrEl);
    const state = host?._dgaWidgetState;
    if (!state || !state.root) return false;

    state.spec.disabled = Boolean(disabled);
    window.DGA_AnimTriggers?.setDisabled(state.root, state.spec.disabled);
    return true;
  }

  function showWidget(domIdOrEl) {
    const host = resolveHost(domIdOrEl);
    if (!host) return Promise.resolve();
    const target = host._dgaWidgetState?.root || host;
    return window.DGA_AnimTriggers?.showElement?.(target) || Promise.resolve();
  }

  function hideWidget(domIdOrEl) {
    const host = resolveHost(domIdOrEl);
    if (!host) return Promise.resolve();
    const target = host._dgaWidgetState?.root || host;
    return window.DGA_AnimTriggers?.hideElement?.(target) || Promise.resolve();
  }

  function refreshLanguage() {
    document.querySelectorAll(".dga_widget_host").forEach(host => {
      const state = host._dgaWidgetState;
      if (!state) return;
      state._updateDropdown?.();
      state._buildMenuItems?.();
      state._updateToggle?.();
      state._updateCounter?.();
      if (state.spec.type === "button") {
        const btnLabel = host.querySelector(".dga_widget_btn_label");
        if (btnLabel) btnLabel.textContent = t(state.spec.config, "label");
      }
    });
  }

  return {
    WIDGET_TYPES,
    isWidgetTemplate,
    isWidgetElement,
    resolveWidgetSpec,
    renderWidgetNode,
    resolveHost,
    updateWidget,
    setWidgetOptions,
    setWidgetValue,
    getWidgetValue,
    setWidgetDisabled,
    showWidget,
    hideWidget,
    refreshLanguage
  };
})();
//=========This code for "Interactive Widgets Engine and Runtime AI Methods"=========
