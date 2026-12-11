//=========This code for "Event-Triggered Animations and Visual Look Runtime"=========
window.DGA_AnimTriggers = (function () {
  function clearMotionClasses(el) {
    if (!el || !el.classList) return;
    const toRemove = [];
    for (let i = 0; i < el.classList.length; i++) {
      const cls = el.classList[i];
      if (cls.startsWith("dga_trig_anim_") || cls.startsWith("dga_inspect_anim_") || cls === "dga_inspect_animated") {
        toRemove.push(cls);
      }
    }
    for (const cls of toRemove) {
      el.classList.remove(cls);
    }
  }

  function applyVisualLook(el, look = {}, baseState = {}) {
    if (!el || !el.style) return;
    const base = baseState || {};

    // 1. Background tint / color
    if (look.bg_tint) {
      el.style.setProperty("--dga-w-tint", look.bg_tint);
    } else {
      el.style.removeProperty("--dga-w-tint");
    }

    // 2. Border color
    if (look.border_color) {
      el.style.setProperty("--dga-w-border", look.border_color);
      el.style.borderColor = look.border_color;
    } else {
      el.style.removeProperty("--dga-w-border");
      el.style.borderColor = base.borderColor || "";
    }

    // 3. Text color
    if (look.text_color) {
      el.style.setProperty("--dga-w-color", look.text_color);
      el.style.color = look.text_color;
    } else {
      el.style.removeProperty("--dga-w-color");
      el.style.color = base.color || "";
    }

    // 4. Brightness & Glow
    const parts = [];
    if (look.brightness) {
      el.style.setProperty("--dga-w-brightness", look.brightness);
      parts.push("brightness(" + look.brightness + ")");
    } else {
      el.style.removeProperty("--dga-w-brightness");
    }

    if (look.glow_color) {
      el.style.setProperty("--dga-w-glow", "0 0 14px " + look.glow_color);
      parts.push("drop-shadow(0 0 8px " + look.glow_color + ")");
    } else {
      el.style.removeProperty("--dga-w-glow");
    }

    if (parts.length > 0) {
      el.style.filter = parts.join(" ");
    } else {
      el.style.filter = base.filter || "";
    }

    // 5. Opacity
    if (look.opacity !== "" && look.opacity != null) {
      el.style.opacity = String(look.opacity);
      el.style.setProperty("--dga-w-opacity", String(look.opacity));
    } else {
      el.style.opacity = base.opacity || "";
      el.style.removeProperty("--dga-w-opacity");
    }

    // 6. State image URL
    if (look.state_image_url) {
      el.style.backgroundImage = "url('" + look.state_image_url + "')";
    } else {
      el.style.backgroundImage = base.backgroundImage || "";
    }
  }

  function playStateMotion(el, stateConfig, onDone) {
    if (!el || !el.style) {
      if (typeof onDone === "function") onDone();
      return;
    }

    if (el._dgaMotionTimer) {
      clearTimeout(el._dgaMotionTimer);
      el._dgaMotionTimer = null;
    }

    clearMotionClasses(el);

    const presetId = stateConfig?.preset || "none";
    const preset = window.DGA_AnimPresets?.getPreset?.(presetId);

    if (!preset || !preset.cssClass || preset.id === "none") {
      el.style.animationDuration = "";
      el.style.animationTimingFunction = "";
      el.style.animationIterationCount = "";
      if (typeof onDone === "function") onDone();
      return;
    }

    const durationMs = (stateConfig?.duration_ms != null && !isNaN(Number(stateConfig.duration_ms)) && Number(stateConfig.duration_ms) > 0)
      ? Number(stateConfig.duration_ms)
      : (preset.durationMs || 250);

    el.style.animationDuration = durationMs + "ms";
    el.style.animationTimingFunction = preset.easing || "ease";
    el.style.animationIterationCount = preset.iterations || "1";

    // Force reflow before applying animation class to restart animation reliably
    void el.offsetWidth;

    const classes = preset.cssClass.split(/\s+/).filter(Boolean);
    for (const c of classes) el.classList.add(c);

    if (preset.iterations !== "infinite") {
      el._dgaMotionTimer = setTimeout(() => {
        el._dgaMotionTimer = null;
        if (typeof onDone === "function") onDone();
      }, durationMs);
    }
  }

  function triggerState(el, stateName, options = {}) {
    return new Promise((resolve) => {
      if (!el) {
        resolve();
        return;
      }

      const stateData = el._dgaTriggerState;
      const triggers = stateData?.triggers || (options.triggers ? window.DGA_AnimPresets?.normalizeTriggers(options.triggers, options.widgetType) : null);

      if (!triggers) {
        resolve();
        return;
      }

      const stateConfig = triggers[stateName] || { preset: "none", duration_ms: 0, look: {} };
      const base = stateData?.base || {
        backgroundImage: el.style.backgroundImage || "",
        borderColor: el.style.borderColor || "",
        color: el.style.color || "",
        filter: el.style.filter || "",
        opacity: el.style.opacity || ""
      };

      if (stateData) stateData.activeState = stateName;

      // Update state classes (.dga_state_*)
      for (const s of ["idle", "hover", "pressed", "show", "hide", "disabled"]) {
        el.classList.remove("dga_state_" + s);
      }
      const classMap = {
        idle: "idle",
        on_hover: "hover",
        on_click: "pressed",
        on_show: "show",
        on_hide: "hide",
        disabled: "disabled"
      };
      if (classMap[stateName]) {
        el.classList.add("dga_state_" + classMap[stateName]);
      }

      applyVisualLook(el, stateConfig.look, base);
      playStateMotion(el, stateConfig, resolve);
    });
  }

  function showElement(el, options = {}) {
    if (!el) return Promise.resolve();
    el.classList.remove("dga_hidden");
    el.removeAttribute("hidden");
    if (el.style.display === "none") el.style.display = "";
    if (el.style.visibility === "hidden") el.style.visibility = "";

    return triggerState(el, "on_show", options).then(() => {
      return triggerState(el, "idle", options);
    });
  }

  function hideElement(el, options = {}) {
    if (!el) return Promise.resolve();
    return triggerState(el, "on_hide", options).then(() => {
      el.classList.add("dga_hidden");
      triggerState(el, "idle", options);
    });
  }

  function setDisabled(el, disabled) {
    if (!el) return;
    const isDis = Boolean(disabled);
    el.dataset.dgaDisabled = isDis ? "1" : "";
    el.classList.toggle("dga_widget_disabled", isDis);
    el.setAttribute("aria-disabled", isDis ? "true" : "false");
    if ("disabled" in el && (el.tagName === "BUTTON" || el.tagName === "INPUT" || el.tagName === "SELECT")) {
      el.disabled = isDis;
    }
    triggerState(el, isDis ? "disabled" : "idle");
  }

  function unbindTriggers(el) {
    if (!el) return;
    if (el._dgaMotionTimer) {
      clearTimeout(el._dgaMotionTimer);
      el._dgaMotionTimer = null;
    }
    if (el._dgaClickResetTimer) {
      clearTimeout(el._dgaClickResetTimer);
      el._dgaClickResetTimer = null;
    }
    clearMotionClasses(el);

    if (el._dgaTriggerListeners) {
      for (const [event, fn] of el._dgaTriggerListeners) {
        el.removeEventListener(event, fn);
      }
      delete el._dgaTriggerListeners;
    }

    if (el._dgaTriggerState?.base) {
      const base = el._dgaTriggerState.base;
      el.style.backgroundImage = base.backgroundImage || "";
      el.style.borderColor = base.borderColor || "";
      el.style.color = base.color || "";
      el.style.filter = base.filter || "";
      el.style.opacity = base.opacity || "";
      el.style.removeProperty("--dga-w-tint");
      el.style.removeProperty("--dga-w-border");
      el.style.removeProperty("--dga-w-color");
      el.style.removeProperty("--dga-w-brightness");
      el.style.removeProperty("--dga-w-glow");
      el.style.removeProperty("--dga-w-opacity");
    }

    for (const s of ["idle", "hover", "pressed", "show", "hide", "disabled"]) {
      el.classList.remove("dga_state_" + s);
    }
    delete el._dgaTriggerState;
  }

  function bindTriggers(el, triggersConfig, options = {}) {
    if (!el) return;
    unbindTriggers(el);

    const widgetType = options.widgetType || "button";
    const normalized = window.DGA_AnimPresets
      ? window.DGA_AnimPresets.normalizeTriggers(triggersConfig, widgetType)
      : triggersConfig;

    const baseState = {
      backgroundImage: el.style.backgroundImage || "",
      borderColor: el.style.borderColor || "",
      color: el.style.color || "",
      filter: el.style.filter || "",
      opacity: el.style.opacity || ""
    };

    el._dgaTriggerState = {
      base: baseState,
      triggers: normalized,
      widgetType: widgetType,
      activeState: "idle"
    };

    const isCad = () => document.body?.classList?.contains("dga_cad_active") || (typeof options.isCadMode === "function" && options.isCadMode());
    const isDisabled = () => el.dataset.dgaDisabled === "1" || el.classList.contains("dga_widget_disabled") || el.disabled;

    //=========This code for "Guard Widget Hover and Leave Triggers During CAD Mode"=========
    const onPointerEnter = () => {
      if (isDisabled() || isCad()) return;
      triggerState(el, "on_hover");
    };

    const onPointerLeave = () => {
      if (isDisabled() || isCad()) return;
      triggerState(el, "idle");
    };
    //=========This code for "Guard Widget Hover and Leave Triggers During CAD Mode"=========

    const onPointerDownOrClick = () => {
      if (isCad()) return;
      if (isDisabled()) {
        triggerState(el, "disabled");
        return;
      }
      triggerState(el, "on_click");

      if (el._dgaClickResetTimer) clearTimeout(el._dgaClickResetTimer);
      const clickDuration = normalized.on_click?.duration_ms || 180;
      el._dgaClickResetTimer = setTimeout(() => {
        el._dgaClickResetTimer = null;
        if (isDisabled()) {
          triggerState(el, "disabled");
        } else if (el.matches && el.matches(":hover")) {
          triggerState(el, "on_hover");
        } else {
          triggerState(el, "idle");
        }
      }, clickDuration);
    };

    const listeners = [
      ["pointerenter", onPointerEnter],
      ["pointerleave", onPointerLeave],
      ["pointerdown", onPointerDownOrClick]
    ];

    for (const [evt, fn] of listeners) {
      el.addEventListener(evt, fn);
    }
    el._dgaTriggerListeners = listeners;

    // Initial state application
    if (isDisabled()) {
      triggerState(el, "disabled");
    } else {
      triggerState(el, "idle");
    }
  }

  return {
    applyVisualLook,
    playStateMotion,
    bindTriggers,
    triggerState,
    showElement,
    hideElement,
    setDisabled,
    unbindTriggers
  };
})();
//=========This code for "Event-Triggered Animations and Visual Look Runtime"=========
