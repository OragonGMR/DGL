"use strict";
window.DGA_ForgerAnimation = function ({ state, $, value, number, options, previewCard, DGA_STANDARD_TEST_EMBLEM_URL, forgerNotice, showDialog, closeDialog, applyInspector }) {
  //=========This code for "Isolated element animation editing with per-preset anim_params and multi-track stacking"=========
  let elementSession = null, workingAnimParams = {};
  let workingTracks = [];
  let activeTrackIndex = 0;
  let workingTimeline = null;
  let activeKfIndex = 0;
  let isTimelinePlaying = false;
  let timelinePlayheadRatio = 0;
  let timelinePlayAnimFrame = null;
  let timelineEventsBound = false;

  function populatePresets(category = "all", keepValue = "") {
    const available = window.DGA_Animations?.getAvailableAnimations?.() || window.DGA_CardRenderer?.getAvailableAnimations?.() || [];
    const sel = $("dga_forger_anim_preset");
    if (!sel) return;
    const currentVal = keepValue || sel.value || "";
    const filtered = category === "all" ? available : available.filter(a => a.category === category || a.group === category);
    const categoryLabels = { movement: "Movement", light: "Light & Glow", scale: "Scale & Breathe" };
    const items = [["", "none"], ...filtered.map((a) => {
      const catName = categoryLabels[a.category] || categoryLabels[a.group] || a.category || "";
      const suffix = (category === "all" && catName) ? " (" + catName + ")" : "";
      return [a.id, a.label + suffix];
    })];
    sel.innerHTML = options(items);
    if (items.some(([id]) => id === currentVal)) {
      sel.value = currentVal;
    } else if (currentVal) {
      const found = available.find(a => a.id === currentVal);
      const catName = found ? (categoryLabels[found.category] || categoryLabels[found.group] || "") : "";
      const opt = document.createElement("option");
      opt.value = currentVal;
      opt.textContent = (found ? found.label + (catName ? " (" + catName + ")" : "") : currentVal) + " [Current]";
      sel.insertBefore(opt, sel.children[1] || null);
      sel.value = currentVal;
    }
  }

  function bindCategoryPills() {
    const modal = $("dga_forger_animation_modal");
    if (!modal) return;
    const pills = modal.querySelectorAll(".dga_anim_cat_pill");
    pills.forEach((pill) => {
      pill.onclick = () => {
        pills.forEach((p) => p.classList.remove("dga_anim_cat_active"));
        pill.classList.add("dga_anim_cat_active");
        const currentVal = $("dga_forger_anim_preset")?.value || "";
        populatePresets(pill.dataset.cat || "all", currentVal);
      };
    });
  }

  function renderAnimPresetParams(presetId, preserveExisting = false) {
    const host = $("dga_forger_anim_dynamic_params");
    if (!host) return;
    host.replaceChildren();
    const def = window.DGA_Animations?.getAnimationDefinition?.(presetId) || window.DGA_CardRenderer?.getAnimationDefinition?.(presetId);
    const wrap = $("dga_anim_dynamic_section");
    if (!def || !Array.isArray(def.schema) || !def.schema.length) {
      if (!preserveExisting) workingAnimParams = {};
      if (wrap) wrap.style.display = "none";
      return;
    }
    if (wrap) wrap.style.display = "block";
    const next = { ...def.defaults, ...(preserveExisting ? workingAnimParams : {}) };
    workingAnimParams = preserveExisting ? { ...workingAnimParams } : {};
    def.schema.forEach((item) => {
      if (!item.key) return;
      const val = next[item.key] ?? item.default;
      const labelEl = document.createElement("label"), row = document.createElement("span");
      labelEl.append(document.createTextNode(item.label || item.key));
      row.className = "dga_forger_inline";
      let input;
      if (item.type === "select") {
        input = document.createElement("select");
        (item.options || []).forEach((opt) => {
          const o = document.createElement("option");
          o.value = typeof opt === "object" ? (opt.value ?? opt.id) : opt;
          o.textContent = typeof opt === "object" ? (opt.label ?? o.value) : opt;
          input.appendChild(o);
        });
      } else {
        input = document.createElement("input");
        input.type = item.type === "color" ? "text" : (item.type || "text");
        if (item.min != null) input.min = item.min;
        if (item.max != null) input.max = item.max;
        if (item.step != null) input.step = item.step;
      }
      if (item.type === "checkbox") input.checked = !!val; else input.value = val ?? "";
      row.appendChild(input);
      let extra = null;
      if (item.type === "range") {
        extra = document.createElement("input");
        extra.type = "number";
        extra.style.cssText = "width:62px;flex:0 0 62px";
        if (item.min != null) extra.min = item.min;
        if (item.max != null) extra.max = item.max;
        if (item.step != null) extra.step = item.step;
        extra.value = input.value;
        extra.oninput = () => { if (extra.value === "") return; input.value = extra.value; input.dispatchEvent(new Event("input")); };
        row.appendChild(extra);
      }
      if (item.type === "color") {
        extra = document.createElement("input");
        extra.type = "color";
        extra.value = /^#[0-9a-f]{6}$/i.test(input.value) ? input.value : "#ffbe50";
        extra.oninput = () => { input.value = extra.value; input.dispatchEvent(new Event("input")); };
        row.appendChild(extra);
      }
      input.addEventListener("input", () => {
        let v = item.type === "checkbox" ? input.checked : (item.type === "range" || item.type === "number") ? Number(input.value) : input.value;
        if (typeof v === "number") {
          if (!Number.isFinite(v)) return;
          if (item.min != null) v = Math.max(Number(item.min), v);
          if (item.max != null) v = Math.min(Number(item.max), v);
        }
        workingAnimParams[item.key] = v;
        if (extra && item.type === "range") extra.value = v;
        if (extra && item.type === "color" && /^#[0-9a-f]{6}$/i.test(v)) extra.value = v;
        syncActiveTrackFromForm();
        updateMiniPreview();
      });
      labelEl.appendChild(row);
      host.appendChild(labelEl);
    });
  }

  function syncActiveTrackFromForm() {
    if (!workingTracks[activeTrackIndex]) return;
    const t = workingTracks[activeTrackIndex];
    t.animation = value("dga_forger_anim_preset");
    t.anim_ease = value("dga_forger_anim_ease") || "cubic-bezier(0.42, 0, 0.58, 1)";
    t.anim_duration = Math.max(0.01, number("dga_forger_anim_duration", 3.6)) + "s";
    t.anim_delay = number("dga_forger_anim_delay", 0) + "s";
    t.anim_dir = value("dga_forger_anim_dir");
    t.anim_iter = value("dga_forger_anim_iter");
    t.anim_amp = Math.max(0.5, Math.min(2.5, number("dga_forger_anim_amp", 100) / 100));
    t.anim_fade_in = number("dga_forger_anim_fade_in", 0);
    t.anim_fade_out = number("dga_forger_anim_fade_out", 0);
    t.anim_params = { ...workingAnimParams };
  }

  function renderTrackPills() {
    const countEl = $("dga_anim_tracks_count");
    if (countEl) countEl.textContent = String(workingTracks.length);
    const listEl = $("dga_anim_tracks_pills_list");
    if (!listEl) return;
    listEl.replaceChildren();

    const categoryIcons = { movement: "🏃", light: "✨", scale: "💫" };

    workingTracks.forEach((t, i) => {
      const pill = document.createElement("div");
      pill.className = "dga_anim_track_pill" + (i === activeTrackIndex ? " dga_anim_track_pill_active" : "");

      const cat = window.DGA_Animations?.getTrackCategory?.(t.animation) || "movement";
      const icon = categoryIcons[cat] || "🏃";

      const titleSpan = document.createElement("span");
      const name = t.animation ? t.animation.split("_").map(w => w[0].toUpperCase() + w.slice(1)).join(" ") : "None";
      titleSpan.textContent = `${icon} Track ${i + 1}: ${name}`;

      const badge = document.createElement("span");
      badge.className = "dga_anim_track_badge";
      badge.textContent = `${parseFloat(t.anim_duration) || 3.6}s`;

      pill.append(titleSpan, badge);

      if (workingTracks.length > 1) {
        const delBtn = document.createElement("span");
        delBtn.className = "dga_anim_track_del";
        delBtn.innerHTML = "&times;";
        delBtn.title = "Delete track";
        delBtn.onclick = (e) => {
          e.stopPropagation();
          syncActiveTrackFromForm();
          workingTracks.splice(i, 1);
          if (activeTrackIndex >= workingTracks.length) activeTrackIndex = workingTracks.length - 1;
          loadActiveTrack(activeTrackIndex, true);
        };
        pill.appendChild(delBtn);
      }

      pill.onclick = () => {
        if (i !== activeTrackIndex) {
          loadActiveTrack(i);
        }
      };

      listEl.appendChild(pill);
    });
  }

  function loadActiveTrack(index, skipSync = false) {
    if (!skipSync) syncActiveTrackFromForm();
    if (index < 0 || index >= workingTracks.length) index = 0;
    activeTrackIndex = index;
    const t = workingTracks[activeTrackIndex] || workingTracks[0];
    if (!t) return;

    const cat = t.animation ? (window.DGA_Animations?.getTrackCategory?.(t.animation) || "all") : "all";
    const modal = $("dga_forger_animation_modal");
    modal?.querySelectorAll(".dga_anim_cat_pill")?.forEach(p => p.classList.toggle("dga_anim_cat_active", p.dataset.cat === cat || (cat === "all" && p.dataset.cat === "all")));
    populatePresets(cat || "all", t.animation || "");

    $("dga_forger_anim_preset").value = t.animation || "";
    state.loadBezier(t.anim_ease || "cubic-bezier(0.42, 0, 0.58, 1)");
    $("dga_forger_anim_ease_preset").value = t.anim_ease || "cubic-bezier(0.42, 0, 0.58, 1)";
    $("dga_forger_anim_amp").value = (t.anim_amp ?? 1) * 100;
    $("dga_forger_anim_duration").value = parseFloat(t.anim_duration) || 3.6;
    $("dga_forger_anim_delay").value = parseFloat(t.anim_delay) || 0;
    $("dga_forger_anim_dir").value = t.anim_dir || "alternate";
    $("dga_forger_anim_iter").value = String(t.anim_iter || "infinite");
    $("dga_forger_anim_fade_in").value = t.anim_fade_in || 0;
    $("dga_forger_anim_fade_out").value = t.anim_fade_out || 0;

    workingAnimParams = t.anim_params ? { ...t.anim_params } : {};
    renderAnimPresetParams(t.animation || "", true);
    renderTrackPills();
    updateMiniPreview();
  }

  function syncSelectedKeyframeFromForm() {
    if (!workingTimeline || !workingTimeline.keyframes || !workingTimeline.keyframes[activeKfIndex]) return;
    const kf = workingTimeline.keyframes[activeKfIndex];
    const timeVal = Number($("dga_kf_time")?.value);
    if (Number.isFinite(timeVal)) kf.time = Math.max(0, Math.min(100, Math.round(timeVal)));
    const xVal = Number($("dga_kf_x")?.value);
    if (Number.isFinite(xVal)) kf.x = Math.round(xVal);
    const yVal = Number($("dga_kf_y")?.value);
    if (Number.isFinite(yVal)) kf.y = Math.round(yVal);
    const rotVal = Number($("dga_kf_rotate")?.value);
    if (Number.isFinite(rotVal)) kf.rotate = Math.max(-360, Math.min(360, Math.round(rotVal)));
    const wVal = Number($("dga_kf_width")?.value);
    if (Number.isFinite(wVal) && wVal > 0) kf.width = Math.round(wVal);
    const hVal = Number($("dga_kf_height")?.value);
    if (Number.isFinite(hVal) && hVal > 0) kf.height = Math.round(hVal);
    const opVal = Number($("dga_kf_opacity")?.value);
    if (Number.isFinite(opVal)) kf.opacity = Math.max(0, Math.min(100, Math.round(opVal)));
    const glowVal = Number($("dga_kf_glow")?.value);
    if (Number.isFinite(glowVal)) kf.glow = Math.max(0, Math.min(100, Math.round(glowVal)));
    kf.glow_color = $("dga_kf_glow_color")?.value || "#38bdf8";

    workingTimeline.keyframes.sort((a, b) => Number(a.time) - Number(b.time));
    activeKfIndex = workingTimeline.keyframes.indexOf(kf);
    if (activeKfIndex < 0) activeKfIndex = 0;
  }

  function renderTimelineUI() {
    if (!workingTimeline) return;
    const enabledEl = $("dga_timeline_enabled");
    if (enabledEl) enabledEl.checked = !!workingTimeline.enabled;

    const durEl = $("dga_timeline_duration");
    if (durEl) durEl.value = parseFloat(workingTimeline.duration) || 4.0;
    const easeEl = $("dga_timeline_easing");
    if (easeEl) easeEl.value = workingTimeline.easing || "ease-in-out";
    const dirEl = $("dga_timeline_direction");
    if (dirEl) dirEl.value = workingTimeline.direction || "alternate";
    const repEl = $("dga_timeline_repeat");
    if (repEl) repEl.value = workingTimeline.repeat || "infinite";

    const countEl = $("dga_timeline_kf_count");
    if (countEl) countEl.textContent = String(workingTimeline.keyframes.length);

    const pct = Math.max(0, Math.min(100, timelinePlayheadRatio * 100));
    const playheadEl = $("dga_timeline_playhead");
    if (playheadEl) playheadEl.style.left = pct + "%";
    const progEl = $("dga_timeline_track_progress");
    if (progEl) progEl.style.width = pct + "%";

    const dur = parseFloat(workingTimeline.duration) || 4.0;
    const curSec = (timelinePlayheadRatio * dur).toFixed(1);
    const timeDisp = $("dga_timeline_time_display");
    if (timeDisp) timeDisp.textContent = `${curSec}s / ${dur.toFixed(1)}s (${Math.round(pct)}%)`;

    const pinsLayer = $("dga_timeline_pins_layer");
    if (pinsLayer) {
      pinsLayer.replaceChildren();
      workingTimeline.keyframes.forEach((kf, idx) => {
        const pin = document.createElement("div");
        pin.className = "dga_timeline_kf_pin" + (idx === activeKfIndex ? " dga_timeline_kf_active" : "");
        pin.style.left = Math.max(0, Math.min(100, kf.time)) + "%";
        pin.title = `Keyframe #${idx + 1} (${kf.time}%)`;
        pin.onclick = (e) => {
          e.stopPropagation();
          selectKeyframe(idx);
        };
        pinsLayer.appendChild(pin);
      });
    }

    loadSelectedKeyframeForm();
  }

  function selectKeyframe(idx) {
    if (!workingTimeline || !workingTimeline.keyframes.length) return;
    activeKfIndex = Math.max(0, Math.min(workingTimeline.keyframes.length - 1, idx));
    const kf = workingTimeline.keyframes[activeKfIndex];
    timelinePlayheadRatio = (Number(kf.time) || 0) / 100;
    if (isTimelinePlaying) togglePlayTimeline(false);
    renderTimelineUI();
    syncTimelinePlayback();
  }

  function loadSelectedKeyframeForm() {
    if (!workingTimeline || !workingTimeline.keyframes || !workingTimeline.keyframes[activeKfIndex]) return;
    const kf = workingTimeline.keyframes[activeKfIndex];

    const titleEl = $("dga_timeline_selected_kf_title");
    if (titleEl) titleEl.textContent = `Selected Keyframe: #${activeKfIndex + 1} (at ${kf.time}%)`;

    const timeIn = $("dga_kf_time"); if (timeIn) timeIn.value = kf.time;
    const xIn = $("dga_kf_x"); if (xIn) xIn.value = kf.x;
    const yIn = $("dga_kf_y"); if (yIn) yIn.value = kf.y;
    const rotIn = $("dga_kf_rotate"); if (rotIn) rotIn.value = kf.rotate || 0;
    const wIn = $("dga_kf_width"); if (wIn) wIn.value = kf.width;
    const hIn = $("dga_kf_height"); if (hIn) hIn.value = kf.height;
    const opIn = $("dga_kf_opacity"); if (opIn) opIn.value = kf.opacity ?? 100;
    const glowIn = $("dga_kf_glow"); if (glowIn) glowIn.value = kf.glow || 0;
    const colIn = $("dga_kf_glow_color"); if (colIn) colIn.value = kf.glow_color || "#10b981";

    const delBtn = $("dga_timeline_btn_del_kf");
    if (delBtn) delBtn.disabled = workingTimeline.keyframes.length <= 2;
  }

  function syncTimelinePlayback() {
    const envelope = $("dga_forger_anim_envelope");
    if (!envelope) return;
    const durMs = Math.max(100, (parseFloat(workingTimeline?.duration) || 4.0) * 1000);
    const targetMs = Math.max(0, Math.min(durMs, timelinePlayheadRatio * durMs));
    const allAnimNodes = envelope.querySelectorAll(".dga_inspect_timeline_animated, .dga_inspect_animated");

    allAnimNodes.forEach((node) => {
      node.style.animationPlayState = isTimelinePlaying ? "running" : "paused";
      node.getAnimations().forEach((anim) => {
        if (isTimelinePlaying) {
          if (anim.playState === "paused") anim.play();
        } else {
          anim.pause();
          try { anim.currentTime = targetMs; } catch (_) {}
        }
      });
    });
  }

  function scrubPreviewToRatio(ratio) {
    timelinePlayheadRatio = Math.max(0, Math.min(1, ratio));
    syncTimelinePlayback();
  }

  function togglePlayTimeline(forcePlay) {
    isTimelinePlaying = typeof forcePlay === "boolean" ? forcePlay : !isTimelinePlaying;
    const playBtn = $("dga_timeline_btn_play");
    if (playBtn) playBtn.textContent = isTimelinePlaying ? "⏸ Pause" : "▶ Play";

    if (isTimelinePlaying) {
      const envelope = $("dga_forger_anim_envelope");
      const durMs = Math.max(100, (parseFloat(workingTimeline?.duration) || 4.0) * 1000);
      const startMs = timelinePlayheadRatio * durMs;
      envelope?.querySelectorAll(".dga_inspect_timeline_animated, .dga_inspect_animated").forEach((node) => {
        node.style.animationPlayState = "running";
        node.getAnimations().forEach((anim) => {
          try { anim.currentTime = startMs; } catch (_) {}
          anim.play();
        });
      });

      let lastTime = performance.now();
      function playStep(now) {
        if (!isTimelinePlaying || $("dga_forger_animation_modal").classList.contains("dga_hidden")) {
          isTimelinePlaying = false;
          if (playBtn) playBtn.textContent = "▶ Play";
          syncTimelinePlayback();
          return;
        }
        const dt = (now - lastTime) / 1000;
        lastTime = now;
        const dur = Math.max(0.1, parseFloat(workingTimeline?.duration) || 4.0);
        timelinePlayheadRatio = (timelinePlayheadRatio + dt / dur) % 1;
        renderTimelineUI();

        const currentMs = timelinePlayheadRatio * (dur * 1000);
        envelope?.querySelectorAll(".dga_inspect_timeline_animated, .dga_inspect_animated").forEach((node) => {
          node.getAnimations().forEach((anim) => {
            if (Math.abs((anim.currentTime || 0) - currentMs) > 60) {
              try { anim.currentTime = currentMs; } catch (_) {}
            }
          });
        });

        timelinePlayAnimFrame = requestAnimationFrame(playStep);
      }
      timelinePlayAnimFrame = requestAnimationFrame(playStep);
    } else {
      cancelAnimationFrame(timelinePlayAnimFrame);
      syncTimelinePlayback();
    }
  }

  function initTimelineEvents() {
    if (timelineEventsBound) return;
    timelineEventsBound = true;

    $("dga_timeline_enabled")?.addEventListener("change", (e) => {
      if (workingTimeline) {
        workingTimeline.enabled = !!e.target.checked;
        updateMiniPreview();
      }
    });

    $("dga_timeline_duration")?.addEventListener("input", (e) => {
      if (workingTimeline) {
        workingTimeline.duration = Math.max(0.1, parseFloat(e.target.value) || 4.0);
        renderTimelineUI();
        updateMiniPreview();
      }
    });
    $("dga_timeline_easing")?.addEventListener("change", (e) => {
      if (workingTimeline) {
        workingTimeline.easing = e.target.value;
        updateMiniPreview();
      }
    });
    $("dga_timeline_direction")?.addEventListener("change", (e) => {
      if (workingTimeline) {
        workingTimeline.direction = e.target.value;
        updateMiniPreview();
      }
    });
    $("dga_timeline_repeat")?.addEventListener("change", (e) => {
      if (workingTimeline) {
        workingTimeline.repeat = e.target.value;
        updateMiniPreview();
      }
    });

    ["time", "x", "y", "rotate", "width", "height", "opacity", "glow"].forEach((prop) => {
      $(`dga_kf_${prop}`)?.addEventListener("input", () => {
        syncSelectedKeyframeFromForm();
        renderTimelineUI();
        updateMiniPreview();
      });
    });
    $("dga_kf_glow_color")?.addEventListener("input", (e) => {
      const col = e.target.value;
      if (workingTimeline?.keyframes) {
        if (workingTimeline.keyframes[activeKfIndex]) {
          workingTimeline.keyframes[activeKfIndex].glow_color = col;
        }
        workingTimeline.keyframes.forEach((k) => { k.glow_color = col; });
      }
      renderTimelineUI();
      updateMiniPreview();
    });

    $("dga_timeline_btn_prev_kf")?.addEventListener("click", () => {
      if (workingTimeline && activeKfIndex > 0) {
        selectKeyframe(activeKfIndex - 1);
      }
    });
    $("dga_timeline_btn_next_kf")?.addEventListener("click", () => {
      if (workingTimeline && activeKfIndex < workingTimeline.keyframes.length - 1) {
        selectKeyframe(activeKfIndex + 1);
      }
    });

    $("dga_timeline_btn_add_kf")?.addEventListener("click", () => {
      if (!workingTimeline) return;
      syncSelectedKeyframeFromForm();
      const targetPct = Math.round(timelinePlayheadRatio * 100);
      const draft = elementSession?.draft || state.inspector?.draft || {};
      const currentColor = $("dga_kf_glow_color")?.value || "#10b981";
      const interpolated = window.DGA_Animations?.interpolateTimelineValues
        ? window.DGA_Animations.interpolateTimelineValues(workingTimeline, timelinePlayheadRatio, draft)
        : {
            x: Number(draft.x) || 0,
            y: Number(draft.y) || 0,
            width: Number(draft.width) || 100,
            height: Number(draft.height) || 100,
            rotate: 0,
            opacity: 100,
            glow: 0,
            glow_color: currentColor
          };
      interpolated.time = targetPct;
      interpolated.glow = 0;
      interpolated.glow_color = currentColor;

      const existingIdx = workingTimeline.keyframes.findIndex(k => Number(k.time) === targetPct);
      if (existingIdx >= 0) {
        workingTimeline.keyframes[existingIdx] = interpolated;
        activeKfIndex = existingIdx;
      } else {
        workingTimeline.keyframes.push(interpolated);
        workingTimeline.keyframes.sort((a, b) => Number(a.time) - Number(b.time));
        activeKfIndex = workingTimeline.keyframes.indexOf(interpolated);
      }
      renderTimelineUI();
      updateMiniPreview();
    });

    $("dga_timeline_btn_del_kf")?.addEventListener("click", () => {
      if (!workingTimeline || workingTimeline.keyframes.length <= 2) return;
      workingTimeline.keyframes.splice(activeKfIndex, 1);
      if (activeKfIndex >= workingTimeline.keyframes.length) activeKfIndex = workingTimeline.keyframes.length - 1;
      selectKeyframe(activeKfIndex);
      updateMiniPreview();
    });

    const trackBar = $("dga_timeline_track_bar");
    if (trackBar) {
      let isScrubbing = false;
      const handleScrub = (e) => {
        const rect = trackBar.getBoundingClientRect();
        const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
        timelinePlayheadRatio = frac;
        if (isTimelinePlaying) togglePlayTimeline(false);
        renderTimelineUI();
        syncTimelinePlayback();
      };
      trackBar.addEventListener("pointerdown", (e) => {
        isScrubbing = true;
        try { trackBar.setPointerCapture(e.pointerId); } catch (_) {}
        handleScrub(e);
      });
      trackBar.addEventListener("pointermove", (e) => {
        if (!isScrubbing) return;
        handleScrub(e);
      });
      const stopScrub = (e) => {
        if (!isScrubbing) return;
        isScrubbing = false;
        try { trackBar.releasePointerCapture(e.pointerId); } catch (_) {}
      };
      trackBar.addEventListener("pointerup", stopScrub);
      trackBar.addEventListener("pointercancel", stopScrub);
    }

    $("dga_timeline_btn_play")?.addEventListener("click", () => togglePlayTimeline());
  }

  function openAnimation(target) {
    //=========This code for "Animation target callback contract"=========
    elementSession = target?.layer && typeof target.layer === "object" ? {
      draft: { ...target.layer },
      onApply: draft => {
        for (const key of ["animation", "anim_tracks", "anim_timeline", "anim_ease", "anim_duration", "anim_delay", "anim_dir", "anim_iter", "anim_amp", "anim_fade_in", "anim_fade_out", "anim_params"]) {
          if (Object.prototype.hasOwnProperty.call(draft, key)) target.layer[key] = draft[key];
          else if (key === "anim_params" || key === "anim_tracks" || key === "anim_timeline") delete target.layer[key];
        }
        target.onUpdate?.(target.layer);
      }
    } : target?.draft && typeof target.onApply === "function" ? target : null;

    const draft = elementSession?.draft || state.inspector?.draft;
    if (!draft) return;

    // Initialize stacked tracks from draft
    if (Array.isArray(draft.anim_tracks) && draft.anim_tracks.length) {
      workingTracks = draft.anim_tracks.map((t, idx) => ({
        id: t.id || "track_" + (idx + 1),
        animation: t.animation || "",
        anim_duration: t.anim_duration || "3.6s",
        anim_delay: t.anim_delay || "0s",
        anim_ease: t.anim_ease || "cubic-bezier(0.42, 0, 0.58, 1)",
        anim_dir: t.anim_dir || "alternate",
        anim_iter: t.anim_iter || "infinite",
        anim_amp: t.anim_amp ?? 1,
        anim_fade_in: t.anim_fade_in || 0,
        anim_fade_out: t.anim_fade_out || 0,
        anim_params: t.anim_params && typeof t.anim_params === "object" ? { ...t.anim_params } : {}
      }));
    } else {
      workingTracks = [{
        id: "track_1",
        animation: draft.animation || "",
        anim_duration: draft.anim_duration || "3.6s",
        anim_delay: draft.anim_delay || "0s",
        anim_ease: draft.anim_ease || "cubic-bezier(0.42, 0, 0.58, 1)",
        anim_dir: draft.anim_dir || "alternate",
        anim_iter: draft.anim_iter || "infinite",
        anim_amp: draft.anim_amp ?? 1,
        anim_fade_in: draft.anim_fade_in || 0,
        anim_fade_out: draft.anim_fade_out || 0,
        anim_params: draft.anim_params && typeof draft.anim_params === "object" ? { ...draft.anim_params } : {}
      }];
    }

    // Initialize Keyframe Timeline from draft
    const baseX = Number(draft.x) || 0;
    const baseY = Number(draft.y) || 0;
    const baseW = Number(draft.width) || 100;
    const baseH = Number(draft.height) || 100;
    const baseOp = typeof draft.opacity === "number" ? Math.round(draft.opacity * 100) : 100;

    if (draft.anim_timeline && Array.isArray(draft.anim_timeline.keyframes) && draft.anim_timeline.keyframes.length >= 2) {
      workingTimeline = JSON.parse(JSON.stringify(draft.anim_timeline));
    } else {
      const currentColor = $("dga_kf_glow_color")?.value || "#10b981";
      workingTimeline = {
        enabled: false,
        duration: 4.0,
        easing: "ease-in-out",
        direction: "alternate",
        repeat: "infinite",
        keyframes: [
          { time: 0, x: baseX, y: baseY, width: baseW, height: baseH, rotate: 0, opacity: baseOp, glow: 0, glow_color: currentColor },
          { time: 50, x: baseX + 20, y: baseY - 15, width: Math.round(baseW * 1.15), height: Math.round(baseH * 1.15), rotate: 12, opacity: baseOp, glow: 0, glow_color: currentColor },
          { time: 100, x: baseX, y: baseY, width: baseW, height: baseH, rotate: 0, opacity: baseOp, glow: 0, glow_color: currentColor }
        ]
      };
    }
    activeKfIndex = 0;
    timelinePlayheadRatio = 0;
    isTimelinePlaying = false;
    initTimelineEvents();
    renderTimelineUI();

    const title = $("dga_forger_animation_modal")?.querySelector(".dga_forger_dialog > .dga_forger_row > strong");
    if (title) title.textContent = "🎬 Animation Studio" + (elementSession && target?.titleSuffix ? " — " + String(target.titleSuffix) : "");

    // Reset to Presets Tab and collapse curve details
    state.switchAnimTab?.("presets");
    const curveDetails = $("dga_anim_curve_details");
    if (curveDetails) curveDetails.open = false;

    // Setup category filter pills and Add Track button
    bindCategoryPills();
    const addBtn = $("dga_anim_btn_add_track");
    if (addBtn) {
      addBtn.onclick = () => {
        syncActiveTrackFromForm();
        const newTrack = {
          id: "track_" + Date.now(),
          animation: "",
          anim_duration: "3.6s",
          anim_delay: "0s",
          anim_ease: "cubic-bezier(0.42, 0, 0.58, 1)",
          anim_dir: "alternate",
          anim_iter: "infinite",
          anim_amp: 1,
          anim_fade_in: 0,
          anim_fade_out: 0,
          anim_params: {}
        };
        workingTracks.push(newTrack);
        loadActiveTrack(workingTracks.length - 1, true);
      };
    }

    const presetSel = $("dga_forger_anim_preset");
    if (presetSel) {
      const onPresetChange = () => {
        renderAnimPresetParams(presetSel.value, false);
        syncActiveTrackFromForm();
        renderTrackPills();
        updateMiniPreview();
      };
      presetSel.onchange = onPresetChange;
      presetSel.oninput = onPresetChange;
    }

    loadActiveTrack(0, true);
    showDialog("dga_forger_animation_modal");
    updateMiniPreview();
  }

  function applyAnimation() {
    const draft = elementSession?.draft || state.inspector?.draft;
    if (!draft) return;
    state.updateBezier();

    const amp = number("dga_forger_anim_amp", 100);
    if (amp < 50 || amp > 250) {
      forgerNotice({
        title: "Animation intensity is out of range",
        what: "Intensity must be between 50% and 250%.",
        where: "2. Component Forger → 🎛️ Element Properties → Animation Studio → Intensity / Motion Scale.",
        fixLabel: "⚡ Clamp Intensity & Apply",
        onFix: () => {
          $("dga_forger_anim_amp").value = Math.max(50, Math.min(250, amp));
          applyAnimation();
        }
      });
      return;
    }

    syncActiveTrackFromForm();

    const activeTracks = workingTracks.filter(t => t && t.animation && t.animation.trim() && t.animation.trim() !== "none");

    if (activeTracks.length > 0) {
      draft.anim_tracks = activeTracks.map(t => ({
        id: t.id || "track_" + Math.random().toString(36).slice(2, 7),
        animation: t.animation,
        anim_duration: t.anim_duration || "3.6s",
        anim_delay: t.anim_delay || "0s",
        anim_ease: t.anim_ease || "cubic-bezier(0.42, 0, 0.58, 1)",
        anim_dir: t.anim_dir || "alternate",
        anim_iter: t.anim_iter || "infinite",
        anim_amp: t.anim_amp ?? 1,
        anim_fade_in: t.anim_fade_in || 0,
        anim_fade_out: t.anim_fade_out || 0,
        anim_params: t.anim_params ? { ...t.anim_params } : {}
      }));

      // Mirror primary track to top-level for 100% backward compatibility
      const p = draft.anim_tracks[0];
      draft.animation = p.animation;
      draft.anim_duration = p.anim_duration;
      draft.anim_delay = p.anim_delay;
      draft.anim_ease = p.anim_ease;
      draft.anim_dir = p.anim_dir;
      draft.anim_iter = p.anim_iter;
      draft.anim_amp = p.anim_amp;
      draft.anim_fade_in = p.anim_fade_in;
      draft.anim_fade_out = p.anim_fade_out;
      if (p.anim_params && Object.keys(p.anim_params).length) {
        draft.anim_params = { ...p.anim_params };
      } else {
        delete draft.anim_params;
      }
    } else {
      delete draft.anim_tracks;
      draft.animation = "";
      delete draft.anim_params;
    }

    // Save or delete Keyframe Timeline
    if (workingTimeline && workingTimeline.enabled && Array.isArray(workingTimeline.keyframes) && workingTimeline.keyframes.length >= 2) {
      syncSelectedKeyframeFromForm();
      draft.anim_timeline = JSON.parse(JSON.stringify(workingTimeline));
    } else {
      delete draft.anim_timeline;
    }

    const animLabel = activeTracks.length > 1
      ? `${activeTracks.length} Tracks (${activeTracks.map(t => t.animation).join(" + ")})`
      : (activeTracks[0]?.animation || "none");

    const hasTimeline = draft.anim_timeline && draft.anim_timeline.enabled;
    const tlBadge = hasTimeline ? ` [⏱️ ${draft.anim_timeline.keyframes.length} KFs]` : "";
    const fullAnimLabel = animLabel !== "none" ? (animLabel + tlBadge) : (hasTimeline ? `⏱️ Timeline (${draft.anim_timeline.keyframes.length} KFs)` : "none");

    if (elementSession) {
      const session = elementSession;
      elementSession = null;
      closeDialog("dga_forger_animation_modal");
      session.onApply(draft);
      return;
    }

    $("dga_fi_animation") && ($("dga_fi_animation").textContent = "🎬 Animation Studio: " + fullAnimLabel);
    closeDialog("dga_forger_animation_modal");
    applyInspector();
  }

  function easingAt(x, easing) {
    if (easing === "linear") return x;
    const match = easing.match(/^cubic-bezier\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/);
    if (!match) return x;
    const [x1, y1, x2, y2] = match.slice(1).map(Number), bez = (t, a, b) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
    let lo = 0, hi = 1;
    for (let i = 0; i < 20; i++) {
      const m = (lo + hi) / 2;
      if (bez(m, x1, x2) < x) lo = m; else hi = m;
    }
    return bez((lo + hi) / 2, y1, y2);
  }

  function updateMiniPreview() {
    if ($("dga_forger_animation_modal").classList.contains("dga_hidden")) return;
    cancelAnimationFrame(state.animationFrame);

    syncActiveTrackFromForm();
    renderTrackPills();

    const draft = elementSession?.draft || state.inspector?.draft || {};
    const isText = elementSession ? draft.type === "text" : state.inspector?.type === "zone";
    const source = elementSession ? (draft.source || "") : value("dga_fi_source");
    const url = elementSession ? (draft.url || "") : (source === "static_url" ? value("dga_fi_url") : previewCard()[source]);

    // Create fresh content node dynamically each time so there are zero stale or missing DOM references
    let contentNode;
    if (isText) {
      contentNode = document.createElement("span");
      const textVal = elementSession
        ? (draft.static_text_en || draft.text_en || draft.text || "Example text")
        : ((source === "static" ? (value("dga_fi_static_en") || value("dga_fi_static_ar")) : value("dga_fi_static")) || (source.includes("text") ? "Example text" : "Example title"));
      contentNode.textContent = textVal;
      contentNode.style.cssText = "color:" + (draft.color || value("dga_fi_color") || "#fff") + ";font-size:24px;font-weight:bold;text-align:center;display:block;max-width:90%;word-break:break-word;";
    } else {
      contentNode = document.createElement("img");
      contentNode.alt = "Layer preview";
      contentNode.style.cssText = "max-width:240px;max-height:240px;width:auto;height:auto;object-fit:contain;pointer-events:none;transform-origin:center center;display:block;";
      contentNode.onerror = () => { contentNode.onerror = null; contentNode.src = DGA_STANDARD_TEST_EMBLEM_URL; };
      contentNode.src = url || DGA_STANDARD_TEST_EMBLEM_URL;
    }

    const opacity = Math.max(0, Math.min(1, elementSession ? (draft.opacity ?? 1) : number("dga_fi_opacity", draft.opacity ?? 1)));
    contentNode.style.setProperty("--dga-inspect-opacity", String(opacity));
    contentNode.style.setProperty("--dga-inspect-pulse-opacity", String(opacity * 0.7));
    contentNode.style.opacity = String(opacity);

    const activeTracks = workingTracks.filter(t => t && typeof t.animation === "string" && t.animation.trim() && t.animation.trim() !== "none");
    const descriptions = {
      float: "Gently floats vertically.", levitate: "Rises and subtly enlarges.", bounce: "Bounces upward and returns.", sway: "Sways from side to side.", orbit: "Moves in a small orbit.", drift_diagonal: "Drifts diagonally.", wobble: "Wobbles around its center.", spin_slow: "Rotates forward.", spin_reverse: "Rotates backward.", tilt_3d: "Tilts in perspective.", flip_y: "Flips around its vertical axis.", flip_x: "Flips around its horizontal axis.", fade_in_out: "Fades in and out.", pulse: "Breathes in size and opacity.", glow_aura: "Brightens a glowing outline.", shimmer: "Shifts brightness and contrast.", flicker: "Flickers in opacity.", heartbeat: "Pulses like a heartbeat.", ripple_ring: "Expands while fading.", zoom_pop: "Zooms in and out.", slide_up_fade: "Slides upward while appearing.", shake: "Shakes side to side."
    };

    const badgeEl = $("dga_forger_anim_badge");
    const descEl = $("dga_forger_anim_description");
    const tlActive = workingTimeline && workingTimeline.enabled && Array.isArray(workingTimeline.keyframes) && workingTimeline.keyframes.length >= 2;
    const tlTag = tlActive ? ` [⏱️ Timeline: ${workingTimeline.keyframes.length} KFs]` : "";

    if (activeTracks.length === 0) {
      if (badgeEl) badgeEl.textContent = tlActive ? `Active: Keyframe Timeline (${workingTimeline.keyframes.length} KFs)` : "Active: None";
      if (descEl) descEl.textContent = tlActive ? `Custom After Effects-style keyframe path (${workingTimeline.duration}s).` : "No animation is applied.";
    } else if (activeTracks.length === 1) {
      const p = activeTracks[0];
      const cat = window.DGA_Animations?.getTrackCategory?.(p.animation) || "";
      const catLabel = cat ? ` (${cat[0].toUpperCase() + cat.slice(1)})` : "";
      const pLabel = p.animation.split("_").map(w => w[0].toUpperCase() + w.slice(1)).join(" ");
      if (badgeEl) badgeEl.textContent = `Active: ${pLabel}${catLabel}${tlTag}`;
      if (descEl) descEl.textContent = (descriptions[p.animation] || "Runs the selected animation preset.") + (tlActive ? " • Combined with Keyframe Timeline path." : "");
    } else {
      if (badgeEl) badgeEl.textContent = `Active: ${activeTracks.length} Stacked Tracks (${activeTracks.map(t => t.animation).join(" + ")})${tlTag}`;
      if (descEl) descEl.textContent = `Simultaneous playback of ${activeTracks.length} stacked animation tracks` + (tlActive ? " and custom Keyframe Timeline path." : ".");
    }

    // Compound node mounting in preview stage
    const envelope = $("dga_forger_anim_envelope");
    if (envelope) {
      const rendered = window.DGA_Animations?.buildCompoundAnimNodes
        ? window.DGA_Animations.buildCompoundAnimNodes(contentNode, activeTracks, workingTimeline, draft)
        : contentNode;
      envelope.replaceChildren(rendered);
    }

    // Restart or sync animations on the mounted preview nodes
    requestAnimationFrame(() => {
      const isTimelineMode = state.currentAnimTab === "timeline" || workingTimeline?.enabled;
      if (isTimelineMode) {
        syncTimelinePlayback();
      } else {
        envelope?.querySelectorAll(".dga_inspect_animated, .dga_inspect_timeline_animated").forEach((el) => {
          el.style.animationPlayState = "running";
          el.getAnimations().forEach((anim) => { anim.cancel(); anim.play(); });
        });
      }
    });

    // Timeline Scrubber reflects the currently active track
    const currentTrack = workingTracks[activeTrackIndex] || workingTracks[0] || {};
    const duration = Math.max(0.01, parseFloat(currentTrack.anim_duration) || 3.6);
    const delay = parseFloat(currentTrack.anim_delay) || 0;
    const ease = currentTrack.anim_ease || "cubic-bezier(0.42, 0, 0.58, 1)";
    const direction = currentTrack.anim_dir || "alternate";
    const repeat = currentTrack.anim_iter || "infinite";

    const canvas = $("dga_forger_anim_timeline");
    if (!canvas || !canvas.offsetParent) return;
    const ctx = canvas.getContext("2d");
    let start = performance.now(), offset = 0;

    canvas.onpointerdown = (event) => {
      const rect = canvas.getBoundingClientRect();
      const fraction = Math.max(0, Math.min(1, ((event.clientX - rect.left) / rect.width * 600 - 30) / 550));
      offset = fraction * duration + delay;
      start = performance.now();
      envelope?.querySelectorAll(".dga_inspect_animated").forEach((el) => {
        el.getAnimations().forEach((anim) => { anim.currentTime = offset * 1000; });
      });
    };

    function frame(now) {
      if ($("dga_forger_animation_modal").classList.contains("dga_hidden")) return;
      if (!canvas.offsetParent) return;
      const elapsed = Math.max(0, (now - start) / 1000 + offset - delay), raw = elapsed / duration, count = Math.floor(raw);
      let progress = repeat === "1" && raw >= 1 ? 1 : raw % 1;
      if (direction === "reverse" || (direction === "alternate" && count % 2 === 1)) progress = 1 - progress;
      const fi = (Number(currentTrack.anim_fade_in) || 0) / 100, fo = (Number(currentTrack.anim_fade_out) || 0) / 100;
      const envFn = (x) => Math.max(0, Math.min(1, fi ? x / fi : 1, fo ? (1 - x) / fo : 1));
      ctx.clearRect(0, 0, 600, 150);
      ctx.strokeStyle = "#475569";
      ctx.beginPath();
      ctx.moveTo(30, 120);
      ctx.lineTo(580, 120);
      ctx.stroke();

      [["#38bdf8", (x) => easingAt(x, ease)], ["#f59e0b", envFn]].forEach(([color, fn]) => {
        ctx.strokeStyle = color;
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const x = i / 100, y = 120 - Math.max(-0.2, Math.min(1.2, fn(x))) * 95;
          if (i === 0) ctx.moveTo(30, y); else ctx.lineTo(30 + x * 550, y);
        }
        ctx.stroke();
      });

      ctx.strokeStyle = "#f8fafc";
      ctx.beginPath();
      ctx.moveTo(30 + progress * 550, 10);
      ctx.lineTo(30 + progress * 550, 120);
      ctx.stroke();
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "12px sans-serif";
      ctx.fillText("0%", 30, 140);
      ctx.fillText("100%", 550, 140);
      ctx.fillText("Blue: easing   Amber: opacity", 175, 140);

      state.animationFrame = requestAnimationFrame(frame);
    }
    state.animationFrame = requestAnimationFrame(frame);
  }

  return { openAnimation, applyAnimation, updateMiniPreview };
};
