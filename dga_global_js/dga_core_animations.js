//=========This code for "DGA Core Dedicated Layer Animations Engine"=========
window.DGA_Animations = (function () {
  "use strict";

  const dgaCustomAnimationsMap = new Map();

  // Category mapping for modular preset organization
  const presetCategories = {
    float: "movement",
    levitate: "movement",
    bounce: "movement",
    sway: "movement",
    orbit: "movement",
    drift_diagonal: "movement",
    wobble: "movement",
    spin_slow: "movement",
    spin_reverse: "movement",
    tilt_3d: "movement",
    flip_y: "movement",
    flip_x: "movement",
    slide_up_fade: "movement",
    shake: "movement",
    glow_aura: "light",
    shimmer: "light",
    flicker: "light",
    fade_in_out: "scale",
    pulse: "scale",
    heartbeat: "scale",
    ripple_ring: "scale",
    zoom_pop: "scale"
  };

  const dgaBuiltInAnimationSchemas = {
    float: [{ key: "travel", label: "Float Distance (%)", type: "range", default: 3, min: 1, max: 25, step: 0.5, unit: "%" }],
    levitate: [{ key: "travel", label: "Rise Distance (%)", type: "range", default: 5, min: 1, max: 25, step: 0.5, unit: "%" }, { key: "scale_boost", label: "Hover Scale Boost", type: "range", default: 0.025, min: 0, max: 0.25, step: 0.005, unit: "" }],
    bounce: [{ key: "travel", label: "Bounce Height (%)", type: "range", default: 8, min: 1, max: 30, step: 0.5, unit: "%" }],
    sway: [{ key: "swing", label: "Sway Angle (°)", type: "range", default: 4, min: 1, max: 45, step: 1, unit: "deg" }],
    orbit: [{ key: "orbit_radius", label: "Orbit Radius (%)", type: "range", default: 3, min: 1, max: 20, step: 0.5, unit: "%" }],
    drift_diagonal: [{ key: "travel", label: "Diagonal Shift (%)", type: "range", default: 2, min: 0.5, max: 20, step: 0.5, unit: "%" }],
    wobble: [{ key: "swing", label: "Wobble Angle (°)", type: "range", default: 5, min: 1, max: 45, step: 1, unit: "deg" }],
    spin_slow: [{ key: "spin_deg", label: "Rotation Angle (°)", type: "range", default: 360, min: 45, max: 720, step: 15, unit: "deg" }],
    spin_reverse: [{ key: "spin_deg", label: "Rotation Angle (°)", type: "range", default: 360, min: 45, max: 720, step: 15, unit: "deg" }],
    tilt_3d: [{ key: "tilt", label: "3D Tilt Angle (°)", type: "range", default: 10, min: 2, max: 45, step: 1, unit: "deg" }, { key: "perspective", label: "3D Perspective (px)", type: "range", default: 800, min: 200, max: 2000, step: 50, unit: "px" }],
    flip_y: [{ key: "perspective", label: "3D Perspective (px)", type: "range", default: 800, min: 200, max: 2000, step: 50, unit: "px" }],
    flip_x: [{ key: "perspective", label: "3D Perspective (px)", type: "range", default: 800, min: 200, max: 2000, step: 50, unit: "px" }],
    fade_in_out: [{ key: "fade_floor", label: "Min Opacity Ratio", type: "range", default: 0.3, min: 0, max: 0.9, step: 0.05, unit: "" }],
    pulse: [{ key: "scale_boost", label: "Pulse Scale Boost", type: "range", default: 0.03, min: 0.01, max: 0.3, step: 0.01, unit: "" }, { key: "fade_floor", label: "Pulse Dim Amount", type: "range", default: 0.3, min: 0, max: 0.8, step: 0.05, unit: "" }],
    glow_aura: [{ key: "glow_color", label: "Aura Glow Color", type: "color", default: "#ffbe50", unit: "" }, { key: "glow_spread", label: "Glow Spread (px)", type: "range", default: 20, min: 4, max: 60, step: 2, unit: "px" }],
    shimmer: [{ key: "brightness_boost", label: "Brightness Boost", type: "range", default: 0.12, min: 0.02, max: 0.6, step: 0.02, unit: "" }, { key: "contrast_boost", label: "Contrast Boost", type: "range", default: 0.05, min: 0, max: 0.4, step: 0.02, unit: "" }],
    flicker: [{ key: "fade_floor", label: "Flicker Depth", type: "range", default: 0.3, min: 0.05, max: 0.9, step: 0.05, unit: "" }],
    heartbeat: [{ key: "scale_boost", label: "Beat Expansion", type: "range", default: 0.06, min: 0.01, max: 0.3, step: 0.01, unit: "" }],
    ripple_ring: [{ key: "scale_boost", label: "Ripple Expansion", type: "range", default: 0.08, min: 0.01, max: 0.35, step: 0.01, unit: "" }],
    zoom_pop: [{ key: "scale_boost", label: "Zoom Pop Scale", type: "range", default: 0.1, min: 0.01, max: 0.35, step: 0.01, unit: "" }],
    slide_up_fade: [{ key: "travel", label: "Slide Distance (%)", type: "range", default: 12, min: 2, max: 40, step: 1, unit: "%" }],
    shake: [{ key: "travel", label: "Shake Distance (%)", type: "range", default: 3, min: 0.5, max: 15, step: 0.5, unit: "%" }]
  };

  const dgaBuiltInAnimationIds = Object.keys(dgaBuiltInAnimationSchemas);

  function normalizeAnimSchema(schema) {
    const list = Array.isArray(schema) ? schema.map((item) => ({ ...item })) : [];
    const defaults = {};
    list.forEach((item) => {
      if (item.key && item.default !== undefined) defaults[item.key] = item.default;
    });
    return { schema: list, defaults };
  }

  // Populate built-in animations
  dgaBuiltInAnimationIds.forEach(function (id) {
    const { schema, defaults } = normalizeAnimSchema(dgaBuiltInAnimationSchemas[id]);
    const group = presetCategories[id] || "movement";
    dgaCustomAnimationsMap.set(id, {
      id: id,
      label: id.split("_").map((word) => word[0].toUpperCase() + word.slice(1)).join(" "),
      category: group,
      origin: "Built-in",
      group: group,
      schema: schema,
      defaults: defaults
    });
  });

  function registerCustomAnimation(animId, label, cssKeyframesText, category, schema) {
    if (typeof animId !== "string" || !/^[a-z][a-z0-9_-]*$/.test(animId)) {
      throw new Error("Animation ID must begin with a lowercase letter and contain only lowercase letters, numbers, underscores or hyphens.");
    }
    if (dgaBuiltInAnimationIds.includes(animId)) {
      throw new Error("Built-in animation IDs cannot be replaced.");
    }
    let style = null;
    if (cssKeyframesText) {
      const match = String(cssKeyframesText).match(/@keyframes\s+([a-zA-Z_][a-zA-Z0-9_-]*)\s*\{/);
      if (!match) throw new Error("Custom animation must contain a named @keyframes rule.");
      style = document.createElement("style");
      style.setAttribute("data-dga-custom-anim", animId);
      style.textContent = cssKeyframesText + "\n.dga_inspect_anim_" + animId + " { animation-name: " + match[1] + "; }";
    }
    document.querySelectorAll("style[data-dga-custom-anim]").forEach((node) => {
      if (node.getAttribute("data-dga-custom-anim") === animId) node.remove();
    });
    if (style) document.head.appendChild(style);
    const norm = normalizeAnimSchema(schema);
    dgaCustomAnimationsMap.set(animId, {
      id: animId,
      label: label || animId,
      category: category || "Custom",
      group: "custom",
      schema: norm.schema,
      defaults: norm.defaults
    });
  }

  function applyLayerAnimParams(targetEl, layer) {
    if (!targetEl || !layer) return;
    const animId = typeof layer === "string" ? layer : layer.animation;
    const def = dgaCustomAnimationsMap.get(animId);
    const params = layer.anim_params && typeof layer.anim_params === "object" ? layer.anim_params : {};
    const schema = def?.schema || [];
    Object.entries(params).forEach(([key, val]) => {
      if (val == null || val === "") return;
      const desc = schema.find((s) => s.key === key);
      const unit = desc?.unit || "";
      const cssVar = "--dga-anim-" + key.replace(/_/g, "-");
      targetEl.style.setProperty(cssVar, typeof val === "number" ? (val + unit) : String(val));
    });
  }

  function applyLayerTiming(targetEl, track) {
    if (!targetEl || !track) return;
    const duration = parseFloat(track.anim_duration) || 3.6;
    const delay = parseFloat(track.anim_delay) || 0;
    targetEl.style.setProperty("--dga-anim-duration", duration + "s");
    targetEl.style.setProperty("--dga-anim-delay", delay + "s");
    targetEl.style.setProperty("--dga-anim-ease", track.anim_ease || "cubic-bezier(0.42, 0, 0.58, 1)");
    targetEl.style.setProperty("--dga-anim-dir", track.anim_dir || "alternate");
    targetEl.style.setProperty("--dga-anim-iter", track.anim_iter || "infinite");
    targetEl.style.setProperty("--dga-anim-amp", String(track.anim_amp ?? 1));
  }

  function getTrackCategory(animId) {
    if (!animId) return "movement";
    const item = dgaCustomAnimationsMap.get(animId);
    return item?.category || item?.group || presetCategories[animId] || "movement";
  }

  let dgaTimelineSeq = 0;

  function buildTimelineKeyframesCSS(timelineConfig, baseLayer = {}) {
    if (!timelineConfig || !Array.isArray(timelineConfig.keyframes) || timelineConfig.keyframes.length < 2) return null;
    const animId = timelineConfig.id || (baseLayer.id || baseLayer.element_id || "timeline_" + (++dgaTimelineSeq));
    const kfs = [...timelineConfig.keyframes].sort((a, b) => Number(a.time) - Number(b.time));
    const baseX = Number(baseLayer.x) || 0;
    const baseY = Number(baseLayer.y) || 0;
    const baseW = Number(baseLayer.width) || 100;
    const baseH = Number(baseLayer.height) || 100;

    const hasAnyGlow = kfs.some((k) => (Number(k.glow) || 0) > 0);
    const lines = [];
    kfs.forEach((kf) => {
      const timePercent = Math.max(0, Math.min(100, Number(kf.time) || 0));
      const dx = (kf.x != null ? Number(kf.x) : baseX) - baseX;
      const dy = (kf.y != null ? Number(kf.y) : baseY) - baseY;
      const sx = baseW > 0 ? (kf.width != null ? Number(kf.width) / baseW : (kf.scale_x != null ? Number(kf.scale_x) / 100 : 1)) : 1;
      const sy = baseH > 0 ? (kf.height != null ? Number(kf.height) / baseH : (kf.scale_y != null ? Number(kf.scale_y) / 100 : 1)) : 1;
      const rot = Number(kf.rotate) || 0;
      const op = typeof kf.opacity === "number" ? Math.max(0, Math.min(1, kf.opacity / 100)) : 1;
      const glow = Number(kf.glow) || 0;
      const glowCol = kf.glow_color || "#10b981";
      const filterPart = hasAnyGlow
        ? (glow > 0 ? ` filter: drop-shadow(0 0 ${glow * 0.4}px ${glowCol}) drop-shadow(0 0 ${glow * 1.5}px ${glowCol});` : ` filter: drop-shadow(0 0 0px transparent);`)
        : "";

      lines.push(`  ${timePercent}% { transform: translate3d(${dx}px, ${dy}px, 0) rotate(${rot}deg) scale(${sx}, ${sy}); opacity: ${op};${filterPart} }`);
    });

    const animName = "dgaTimelineAnim_" + String(animId).replace(/[^a-zA-Z0-9_-]/g, "_");
    const cssText = `@keyframes ${animName} {\n${lines.join("\n")}\n}`;

    let styleEl = document.querySelector(`style[data-dga-timeline-style="${animId}"]`);
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.setAttribute("data-dga-timeline-style", animId);
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = cssText;
    return animName;
  }

  function interpolateTimelineValues(timelineConfig, ratio, baseLayer = {}) {
    if (!timelineConfig || !Array.isArray(timelineConfig.keyframes) || !timelineConfig.keyframes.length) {
      return {
        x: Number(baseLayer.x) || 0,
        y: Number(baseLayer.y) || 0,
        width: Number(baseLayer.width) || 100,
        height: Number(baseLayer.height) || 100,
        rotate: 0,
        opacity: 100,
        glow: 0,
        glow_color: "#38bdf8"
      };
    }
    const kfs = [...timelineConfig.keyframes].sort((a, b) => Number(a.time) - Number(b.time));
    const p = Math.max(0, Math.min(100, ratio * 100));
    if (p <= kfs[0].time) return { ...kfs[0] };
    if (p >= kfs[kfs.length - 1].time) return { ...kfs[kfs.length - 1] };
    for (let i = 0; i < kfs.length - 1; i++) {
      const k1 = kfs[i], k2 = kfs[i + 1];
      if (p >= k1.time && p <= k2.time) {
        const segRatio = (p - k1.time) / Math.max(0.001, k2.time - k1.time);
        const lerp = (a, b) => (Number(a) || 0) + ((Number(b) || 0) - (Number(a) || 0)) * segRatio;
        return {
          time: p,
          x: Math.round(lerp(k1.x, k2.x)),
          y: Math.round(lerp(k1.y, k2.y)),
          width: Math.round(lerp(k1.width, k2.width)),
          height: Math.round(lerp(k1.height, k2.height)),
          rotate: Math.round(lerp(k1.rotate, k2.rotate) * 10) / 10,
          opacity: Math.round(lerp(k1.opacity, k2.opacity)),
          glow: Math.round(lerp(k1.glow, k2.glow)),
          glow_color: k2.glow_color || k1.glow_color || "#38bdf8"
        };
      }
    }
    return { ...kfs[kfs.length - 1] };
  }

  function buildCompoundAnimNodes(innerElement, tracks = [], timelineConfig = null, baseLayer = {}) {
    const activeTracks = (Array.isArray(tracks) ? tracks : []).filter(
      (t) => t && typeof t.animation === "string" && t.animation.trim() && t.animation.trim() !== "none"
    );
    const hasTimeline = timelineConfig && timelineConfig.enabled && Array.isArray(timelineConfig.keyframes) && timelineConfig.keyframes.length >= 2;

    if (!activeTracks.length && !hasTimeline) return innerElement;

    // Clean any direct anim classes from inner element so wrapper spans govern each track cleanly
    innerElement.classList.remove("dga_inspect_animated");
    Array.from(innerElement.classList).forEach((c) => { if (c.startsWith("dga_inspect_anim_")) innerElement.classList.remove(c); });

    const baseOpacity = innerElement.style.opacity || innerElement.style.getPropertyValue("--dga-inspect-opacity") || "1";
    let current = innerElement;

    // 1. Wrap presets first (so presets animate around layer center)
    for (let i = activeTracks.length - 1; i >= 0; i--) {
      const t = activeTracks[i];
      const wrap = document.createElement("span");
      wrap.className = "dga_inspect_animated dga_inspect_anim_" + t.animation;
      wrap.style.cssText = "display:flex;align-items:center;justify-content:center;width:100%;height:100%;pointer-events:none;transform-origin:center center;position:relative;";
      wrap.style.setProperty("--dga-inspect-opacity", baseOpacity);
      wrap.style.setProperty("--dga-inspect-pulse-opacity", String(Number(baseOpacity) * 0.7));
      applyLayerTiming(wrap, t);
      applyLayerAnimParams(wrap, t);
      wrap.appendChild(current);
      current = wrap;
    }

    // 2. Wrap timeline outer span (so the keyframe path translates, rotates, scales the whole compound group!)
    if (hasTimeline) {
      const animName = buildTimelineKeyframesCSS(timelineConfig, baseLayer);
      if (animName) {
        const timeWrap = document.createElement("span");
        timeWrap.className = "dga_inspect_timeline_animated";
        timeWrap.style.cssText = "display:flex;align-items:center;justify-content:center;width:100%;height:100%;pointer-events:none;transform-origin:center center;position:relative;";
        timeWrap.style.animationName = animName;
        timeWrap.style.animationDuration = (parseFloat(timelineConfig.duration) || 4.0) + "s";
        timeWrap.style.animationTimingFunction = timelineConfig.easing || "ease-in-out";
        timeWrap.style.animationDirection = timelineConfig.direction || "alternate";
        timeWrap.style.animationIterationCount = timelineConfig.repeat || "infinite";
        timeWrap.style.animationFillMode = "both";
        timeWrap.appendChild(current);
        current = timeWrap;
      }
    }

    return current;
  }

  function getAvailableAnimations() {
    return Array.from(dgaCustomAnimationsMap.values(), (item) => ({
      ...item,
      schema: (item.schema || []).map((x) => ({ ...x })),
      defaults: { ...(item.defaults || {}) }
    }));
  }

  function getAnimationDefinition(id) {
    const item = dgaCustomAnimationsMap.get(id);
    return item ? {
      ...item,
      schema: (item.schema || []).map((x) => ({ ...x })),
      defaults: { ...(item.defaults || {}) }
    } : null;
  }

  function hasAnimation(id) {
    return dgaCustomAnimationsMap.has(id);
  }

  function clearAnimationResources() {
    document.querySelectorAll("style[data-dga-custom-anim]").forEach((node) => node.remove());
    for (const id of dgaCustomAnimationsMap.keys()) {
      if (!dgaBuiltInAnimationIds.includes(id)) dgaCustomAnimationsMap.delete(id);
    }
  }

  return {
    getAvailableAnimations,
    getAnimationDefinition,
    hasAnimation,
    registerCustomAnimation,
    applyLayerAnimParams,
    applyLayerTiming,
    getTrackCategory,
    buildCompoundAnimNodes,
    buildTimelineKeyframesCSS,
    interpolateTimelineValues,
    clearAnimationResources,
    getBuiltInAnimationIds: () => [...dgaBuiltInAnimationIds]
  };
})();
