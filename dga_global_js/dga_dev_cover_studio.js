//=========This code for "Animated gallery cover studio"=========
window.DGA_DevCoverStudio = (function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const clone = value => JSON.parse(JSON.stringify(value));
  let config = blank(), selected = null, panel, preview, list, inspector, language, disposePreview = () => {};
  function blank() { return { shape:"rounded_rect", base_color:"#101827", border_radius:0, base_image_url:"", layers:[], text_zones:{} }; }
  function normalize(value) {
    const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const result = { ...blank(), ...clone(source) };
    result.layers = Array.isArray(result.layers) ? result.layers : [];
    return result;
  }
  function assetUrl(url) {
    if (!url || /^(https?:|data:|blob:)/i.test(url) || url.startsWith("/")) return url || "";
    return window.DGA_Supabase?.getClient?.()?.storage?.from("dga_assets")?.getPublicUrl(url)?.data?.publicUrl || url;
  }
  function mountCoverStage(container, coverConfig, lang) {
    const stack = normalize(coverConfig), renderer = window.DGA_CardRenderer;
    const stage = document.createElement("div");
    stage.style.cssText = "position:relative;width:100%;height:100%;aspect-ratio:3/4;overflow:hidden;isolation:isolate;background:" + (stack.base_color || "transparent");
    stage.style.borderRadius = (Math.max(0, Number(stack.border_radius) || 0) / 600 * 100) + "% / " + (Math.max(0, Number(stack.border_radius) || 0) / 800 * 100) + "%";
    container.replaceChildren(stage);
    //=========This code for "Render Template Base Pattern on Lobby Cover Stage"=========
    if (stack.base_pattern && stack.base_pattern !== "none" && window.DGA_FXEngine?.renderPattern) {
      const patCanvas = document.createElement("canvas");
      patCanvas.width = 600;
      patCanvas.height = 800;
      patCanvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
      window.DGA_FXEngine.renderPattern(patCanvas.getContext("2d"), 600, 800, stack.base_pattern, stack.base_pattern_config || {});
      stage.appendChild(patCanvas);
    }
    //=========This code for "Render Template Base Pattern on Lobby Cover Stage"=========
    //=========This code for "Remove broken cover image element if URL fails to load"=========
    if (stack.base_image_url) { const image = document.createElement("img"); image.alt=""; image.onerror = () => image.remove(); image.src=assetUrl(stack.base_image_url); image.style.cssText="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"; stage.appendChild(image); }
    //=========This code for "Remove broken cover image element if URL fails to load"=========
    const card = { element_id:"__cover_preview", game_id:"", template_id:"__cover_preview", payload_data:{} };
    let disposed = false;
    function animate(canvas, layer) {
      //=========This code for "Apply cover layer animation parameters"=========
      window.DGA_CardRenderer?.applyLayerAnimParams?.(canvas,layer);
      //=========This code for "Apply cover layer animation parameters"=========
      if (typeof layer.animation === "string" && /^[a-z0-9_-]+$/i.test(layer.animation) && layer.animation !== "none") canvas.classList.add("dga_inspect_animated", "dga_inspect_anim_" + layer.animation);
      for (const [key, variable] of Object.entries({anim_duration:"--dga-anim-duration",anim_delay:"--dga-anim-delay",anim_ease:"--dga-anim-ease",anim_dir:"--dga-anim-dir",anim_iter:"--dga-anim-iter",anim_amp:"--dga-anim-amp"})) {
        if (layer[key] != null && layer[key] !== "") canvas.style.setProperty(variable, typeof layer[key] === "number" && (key === "anim_duration" || key === "anim_delay") ? layer[key]+"s" : String(layer[key]));
      }
    }
    stack.layers.forEach(layer => {
      if (!layer || layer.visible === false) return;
      if (layer.type === "weather" || layer.type === "light") { const effect=window.DGA_FXEngine?.mountLiveCanvas?.(stage,600,800,layer); if(effect) animate(effect,layer); return; }
      const canvas = document.createElement("canvas");
      canvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
      if (layer.blend_mode && layer.blend_mode !== "source-over") canvas.style.mixBlendMode=layer.blend_mode === "lighter" ? "plus-lighter" : layer.blend_mode;
      animate(canvas,layer);
      stage.appendChild(canvas);
      const copy = { ...layer, blend_mode:"source-over" };
      if (copy.url) copy.url=assetUrl(copy.url);
      const template = { template_id:"__cover_preview", canvas_width:600, canvas_height:800, layer_stack_config:{shape:"rect",layers:[copy],text_zones:{}},text_zones_config:{} };
      const paint = () => { if (!disposed && canvas.isConnected && renderer) renderer.renderCardToDataURL(card,template,{resolution:"hd",lang,forceRefresh:true,targetCanvas:canvas,onImageLoad:paint},"front"); };
      // Render after mounting, so asynchronous image callbacks can safely repaint.
      requestAnimationFrame(paint);
    });
    return () => { disposed=true; stage.querySelectorAll("canvas").forEach(canvas => canvas.dgaStopFX?.()); stage.remove(); };
  }
  //=========This code for "Read-Only Gallery Cover Preview Driven by Component Forger Template"=========
  function hasVisualContent(cfg) {
    return Boolean(cfg && (
      cfg.layers?.length ||
      cfg.base_image_url ||
      (cfg.base_pattern && cfg.base_pattern !== "none") ||
      (cfg.base_color && cfg.base_color !== "#101827")
    ));
  }
  function repaint() {
    if (!panel) return;
    disposePreview();
    disposePreview = () => {};
    if (!preview || !preview.isConnected || panel.closest(".dga_hidden")) return;
    if (!hasVisualContent(config)) {
      preview.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;width:100%;height:100%;padding:14px;box-sizing:border-box;text-align:center;color:#94a3b8;font-size:12px;border:1px dashed #334155;border-radius:8px;background:#0b0f19;">No cover template layers configured yet.<br>Edit <strong>&lt;game_id&gt;_cover_tpl</strong> in <strong>2. Component Forger</strong>.</div>';
      return;
    }
    disposePreview = mountCoverStage(preview, config, language?.value || "en");
  }
  function init() {
    const input = $('dga_dev_cat_cover_url');
    if (!input || panel) return;
    panel = document.createElement("div");
    panel.style.cssText = "margin:8px 0;border:1px solid #334155;border-radius:6px;padding:10px;background:#0b0f19;display:flex;flex-direction:column;gap:8px;";
    input.after(panel);

    const header = document.createElement("div");
    header.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;";
    const title = document.createElement("strong");
    title.style.cssText = "font-size:12px;color:#38bdf8;";
    title.textContent = "🎨 Live Lobby Cover Preview (600 × 800)";

    const controls = document.createElement("div");
    controls.style.cssText = "display:flex;align-items:center;gap:6px;";

    language = document.createElement("select");
    language.className = "dga_select_input";
    language.style.cssText = "font-size:11px;padding:3px 6px;";
    language.innerHTML = '<option value="en">EN</option><option value="ar">AR</option>';
    language.onchange = repaint;

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "dga_btn dga_btn_secondary";
    editBtn.style.cssText = "font-size:11px;padding:4px 10px;";
    editBtn.textContent = "✏️ Edit in 2. Component Forger";
    editBtn.onclick = () => {
      document.querySelector('.dga_dev_tab_btn[data-dga-dev-tab="card_creator"]')?.click();
    };

    controls.append(language, editBtn);
    header.append(title, controls);
    panel.appendChild(header);

    const note = document.createElement("div");
    note.style.cssText = "font-size:11px;color:#94a3b8;";
    note.textContent = "Single source of truth: edit <game_id>_cover_tpl in 2. Component Forger (use Static URL for cover image layers).";
    panel.appendChild(note);

    preview = document.createElement("div");
    preview.style.cssText = "position:relative;width:min(100%,240px);aspect-ratio:3/4;margin:2px auto;border-radius:8px;overflow:hidden;";
    panel.appendChild(preview);

    const visibilityObserver = new MutationObserver(repaint);
    for (const node of [$('dga_dev_tab_catalog_manager'), $('dga_dev_studio_modal')]) {
      if (node) visibilityObserver.observe(node, { attributes: true, attributeFilter: ["class"] });
    }
    repaint();
  }
  function loadCoverConfig(value, fallbackUrl = "") {
    config = normalize(value);
    if (!hasVisualContent(config) && fallbackUrl) config.base_image_url = fallbackUrl;
    selected = null;
    repaint();
  }
  //=========This code for "Read-Only Gallery Cover Preview Driven by Component Forger Template"=========
  return {init,loadCoverConfig,getCoverConfig:()=>clone(config),mountCoverStage};
})();
//=========This code for "Animated gallery cover studio"=========
