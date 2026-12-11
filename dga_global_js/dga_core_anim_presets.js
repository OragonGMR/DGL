//=========This code for "Event-Triggered Animation Presets and Catalog Registry"=========
window.DGA_AnimPresets = (function () {
  const TRIGGER_STATES = Object.freeze([
    { id: "idle", label: "Normal (Idle)", icon: "⏸️", description: "Default appearance and optional looping motion while waiting." },
    { id: "on_hover", label: "On Hover", icon: "🖱️", description: "Plays when the player points their mouse over this control." },
    { id: "on_click", label: "On Click / Pressed", icon: "👆", description: "Plays when the player clicks or taps this control." },
    { id: "on_show", label: "On Show (Appear)", icon: "✨", description: "Entrance animation when the control or HUD appears." },
    { id: "on_hide", label: "On Hide (Disappear)", icon: "💨", description: "Exit animation before the control or HUD is hidden." },
    { id: "disabled", label: "Disabled / Locked", icon: "🔒", description: "Appearance when locked and reaction when clicked while locked." }
  ]);

  const PRESET_CATALOG = Object.freeze({
    none: { id: "none", label: "None", cssClass: "", durationMs: 0, easing: "ease", iterations: "1", categories: ["button", "dropdown", "toggle", "counter", "component", "layer"] },
    hover_lift: { id: "hover_lift", label: "Subtle Hover Lift", cssClass: "dga_trig_anim_hover_lift", durationMs: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)", iterations: "1", categories: ["button", "dropdown", "toggle", "counter", "component", "layer"] },
    press_shift: { id: "press_shift", label: "Tactile Press Shift", cssClass: "dga_trig_anim_press_shift", durationMs: 180, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", iterations: "1", categories: ["button", "dropdown", "toggle", "counter", "layer"] },
    glow_pulse: { id: "glow_pulse", label: "Accent Glow Pulse", cssClass: "dga_trig_anim_glow_pulse", durationMs: 1400, easing: "ease-in-out", iterations: "infinite", categories: ["button", "dropdown", "toggle", "counter", "component", "layer"] },
    pop_in: { id: "pop_in", label: "Spring Pop In", cssClass: "dga_trig_anim_pop_in", durationMs: 280, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", iterations: "1", categories: ["button", "dropdown", "toggle", "counter", "component", "layer"] },
    fade_out: { id: "fade_out", label: "Smooth Fade Out", cssClass: "dga_trig_anim_fade_out", durationMs: 240, easing: "ease-in", iterations: "1", categories: ["button", "dropdown", "toggle", "counter", "component", "layer"] },
    slide_down: { id: "slide_down", label: "Slide Down", cssClass: "dga_trig_anim_slide_down", durationMs: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)", iterations: "1", categories: ["dropdown", "component", "button", "layer"] },
    slide_up: { id: "slide_up", label: "Slide Up", cssClass: "dga_trig_anim_slide_up", durationMs: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)", iterations: "1", categories: ["button", "dropdown", "toggle", "counter", "component", "layer"] },
    wiggle: { id: "wiggle", label: "Attention Wiggle", cssClass: "dga_trig_anim_wiggle", durationMs: 420, easing: "ease-in-out", iterations: "1", categories: ["button", "dropdown", "toggle", "counter", "component", "layer"] },
    flip_switch: { id: "flip_switch", label: "Snap Switch Bounce", cssClass: "dga_trig_anim_flip_switch", durationMs: 240, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", iterations: "1", categories: ["toggle", "button"] },
    number_pop: { id: "number_pop", label: "Counter Number Pop", cssClass: "dga_trig_anim_number_pop", durationMs: 220, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", iterations: "1", categories: ["counter", "button"] },
    shake_lock: { id: "shake_lock", label: "Locked Shake", cssClass: "dga_trig_anim_shake_lock", durationMs: 320, easing: "ease-in-out", iterations: "1", categories: ["button", "dropdown", "toggle", "counter", "component", "layer"] }
  });

  function emptyLook() {
    return {
      bg_tint: "",
      border_color: "",
      text_color: "",
      glow_color: "",
      brightness: "",
      opacity: "",
      state_image_url: ""
    };
  }

  function getPreset(presetId) {
    if (!presetId) return PRESET_CATALOG.none;
    if (Object.prototype.hasOwnProperty.call(PRESET_CATALOG, presetId)) {
      return PRESET_CATALOG[presetId];
    }
    const def = window.DGA_CardRenderer?.getAnimationDefinition?.(presetId);
    if (def) {
      return {
        id: presetId,
        label: def.label || presetId,
        cssClass: "dga_inspect_animated dga_inspect_anim_" + presetId,
        durationMs: 2400,
        easing: "ease-in-out",
        iterations: "infinite",
        categories: ["component", "layer"]
      };
    }
    return PRESET_CATALOG.none;
  }

  function getPresetsForType(widgetType = "button") {
    const list = Object.values(PRESET_CATALOG).filter(preset =>
      Array.isArray(preset.categories) && preset.categories.includes(widgetType)
    );
    if (widgetType === "layer" || widgetType === "component") {
      const avail = window.DGA_CardRenderer?.getAvailableAnimations?.();
      if (Array.isArray(avail)) {
        for (const anim of avail) {
          if (!list.some(p => p.id === anim.id)) {
            list.push({
              id: anim.id,
              label: anim.label || anim.id,
              cssClass: "dga_inspect_animated dga_inspect_anim_" + anim.id,
              durationMs: 2400,
              easing: "ease-in-out",
              iterations: "infinite",
              categories: ["component", "layer"]
            });
          }
        }
      }
    }
    return list;
  }

  function getDefaultTriggers(widgetType = "button") {
    const triggers = {
      idle: { preset: "none", duration_ms: 0, look: emptyLook() },
      on_hover: { preset: "none", duration_ms: 0, look: emptyLook() },
      on_click: { preset: "none", duration_ms: 0, look: emptyLook() },
      on_show: { preset: "pop_in", duration_ms: 280, look: emptyLook() },
      on_hide: { preset: "fade_out", duration_ms: 240, look: emptyLook() },
      disabled: { preset: "shake_lock", duration_ms: 320, look: { ...emptyLook(), opacity: "0.55" } }
    };

    if (widgetType === "button") {
      triggers.on_hover = { preset: "hover_lift", duration_ms: 220, look: { ...emptyLook(), brightness: "1.1" } };
      triggers.on_click = { preset: "press_shift", duration_ms: 180, look: { ...emptyLook(), brightness: "0.94" } };
    } else if (widgetType === "dropdown") {
      triggers.on_hover = { preset: "hover_lift", duration_ms: 220, look: { ...emptyLook(), border_color: "#38bdf8" } };
      triggers.on_click = { preset: "press_shift", duration_ms: 180, look: emptyLook() };
      triggers.on_show = { preset: "slide_down", duration_ms: 260, look: emptyLook() };
    } else if (widgetType === "toggle") {
      triggers.on_hover = { preset: "hover_lift", duration_ms: 220, look: { ...emptyLook(), brightness: "1.08" } };
      triggers.on_click = { preset: "flip_switch", duration_ms: 240, look: emptyLook() };
    } else if (widgetType === "counter") {
      triggers.on_hover = { preset: "hover_lift", duration_ms: 220, look: { ...emptyLook(), brightness: "1.08" } };
      triggers.on_click = { preset: "number_pop", duration_ms: 220, look: emptyLook() };
    }
    return triggers;
  }

  function normalizeTriggers(rawTriggers, widgetType = "button") {
    const defaults = getDefaultTriggers(widgetType);
    const result = {};
    for (const state of TRIGGER_STATES) {
      const stateId = state.id;
      const defState = defaults[stateId] || { preset: "none", duration_ms: 0, look: emptyLook() };
      const rawState = (rawTriggers && typeof rawTriggers === "object") ? rawTriggers[stateId] : null;

      const mergedLook = emptyLook();
      if (defState.look) Object.assign(mergedLook, defState.look);
      if (rawState && typeof rawState.look === "object" && rawState.look !== null) {
        for (const k of Object.keys(mergedLook)) {
          if (rawState.look[k] !== undefined && rawState.look[k] !== null) {
            mergedLook[k] = String(rawState.look[k]);
          }
        }
      }

      result[stateId] = {
        preset: (rawState && rawState.preset !== undefined) ? String(rawState.preset) : defState.preset,
        duration_ms: (rawState && rawState.duration_ms != null && !isNaN(Number(rawState.duration_ms)))
          ? Math.max(0, Math.round(Number(rawState.duration_ms)))
          : defState.duration_ms,
        look: mergedLook
      };
    }
    return result;
  }

  return {
    TRIGGER_STATES,
    PRESET_CATALOG,
    emptyLook,
    getPreset,
    getPresetsForType,
    getDefaultTriggers,
    normalizeTriggers
  };
})();
//=========This code for "Event-Triggered Animation Presets and Catalog Registry"=========
