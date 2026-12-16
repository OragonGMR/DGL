//=========This code for "Dynamic HTML5 Canvas Card Engine and Off-Screen Memory Cache"=========
window.DGA_CardRenderer = (function () {
  const dgaCanvasCache = new Map();
  const dgaImageObjectCache = new Map();
  const dgaLoadedFonts = new Set();
  const dgaFailedFonts = new Set();
  const dgaFontLoads = new Map();
  const dgaDefaultInlineIcons = new Map();
  for (const [name, symbol, ...aliases] of [
    ["willpower", "◆", "will"],
    ["intellect", "✦", "int"],
    ["combat", "⚔", "cmb"],
    ["agility", "➤", "agi"],
    ["wild", "★"],
    ["action", "→", "act"]
  ]) {
    const icon = { symbol: symbol };
    for (const code of [name, ...aliases]) dgaDefaultInlineIcons.set("[" + code + "]", icon);
    dgaDefaultInlineIcons.set("[icon:" + name + "]", icon);
  }
  let dgaInlineIconsMap = new Map(dgaDefaultInlineIcons);
  let dgaIconLoadId = 0;
  let dgaRefreshInspectCard = null;
  //=========This code for "Track In-Flight Images During Card Render"=========
  let dgaCurrentRenderImagesPending = false;
  //=========This code for "Track In-Flight Images During Card Render"=========
  //=========This code for "Animation registry and game template cache"=========
  const dgaTemplatesMap = new Map();
  let dgaTemplateLoadVersion = 0;
  let dgaInspectAnimationSequence = 0;
  const dgaCustomAnimationsMap = new Map();
//=========This code for "Schema-driven animation registry for built-in and custom CSS presets"=========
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
    glow_aura: [{ key: "glow_color", label: "Aura Glow Color", type: "color", default: "#ffbe50", unit: "" }, { key: "glow_spread", label: "Glow Spread (px)", type: "range", default: 12, min: 2, max: 40, step: 1, unit: "px" }],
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
    list.forEach((item) => { if (item.key && item.default !== undefined) defaults[item.key] = item.default; });
    return { schema: list, defaults };
  }
  dgaBuiltInAnimationIds.forEach(function (id) {
    const { schema, defaults } = normalizeAnimSchema(dgaBuiltInAnimationSchemas[id]);
    dgaCustomAnimationsMap.set(id, { id: id, label: id.split("_").map((word) => word[0].toUpperCase() + word.slice(1)).join(" "), category: "Built-in", schema, defaults });
  });

  function registerCustomAnimation(animId, label, cssKeyframesText, category, schema) {
    if (typeof animId !== "string" || !/^[a-z][a-z0-9_-]*$/.test(animId)) throw new Error("Animation ID must begin with a lowercase letter and contain only lowercase letters, numbers, underscores or hyphens.");
    if (dgaBuiltInAnimationIds.includes(animId)) throw new Error("Built-in animation IDs cannot be replaced.");
    let style = null;
    if (cssKeyframesText) {
      const match = String(cssKeyframesText).match(/@keyframes\s+([a-zA-Z_][a-zA-Z0-9_-]*)\s*\{/);
      if (!match) throw new Error("Custom animation must contain a named @keyframes rule.");
      style = document.createElement("style");
      style.setAttribute("data-dga-custom-anim", animId);
      style.textContent = cssKeyframesText + "\n.dga_inspect_anim_" + animId + " { animation-name: " + match[1] + "; }";
    }
    document.querySelectorAll("style[data-dga-custom-anim]").forEach((node) => { if (node.getAttribute("data-dga-custom-anim") === animId) node.remove(); });
    if (style) document.head.appendChild(style);
    const norm = normalizeAnimSchema(schema);
    dgaCustomAnimationsMap.set(animId, { id: animId, label: label || animId, category: category || "Custom", schema: norm.schema, defaults: norm.defaults });
  }

  function applyLayerAnimParams(targetEl, layer) {
    if (!targetEl || !layer) return;
    const def = dgaCustomAnimationsMap.get(layer.animation);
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
  //=========This code for "Schema-driven animation registry for built-in and custom CSS presets"=========

  function registerTemplate(tplRow) {
    if (!tplRow || !tplRow.template_id) return;
    dgaTemplatesMap.set(tplRow.template_id, tplRow);
    dgaCanvasCache.clear();
  }

  async function loadGameTemplates(gameId) {
    const version = ++dgaTemplateLoadVersion;
    dgaTemplatesMap.clear();
    dgaCanvasCache.clear();
    if (!gameId || !window.DGA_Supabase || window.DGA_Supabase.isOfflineDemo()) return;
    const client = window.DGA_Supabase.getClient();
    if (!client) return;
    try {
      const { data, error } = await client.from("dga_card_templates").select("*").eq("game_id", gameId);
      if (version !== dgaTemplateLoadVersion) return;
      if (error) throw error;
      (data || []).forEach(registerTemplate);
    } catch (error) { console.warn("[DGA_CardRenderer] Templates unavailable:", error); }
  }

  function clearGameRendererResources() {
    dgaTemplateLoadVersion++;
    dgaTemplatesMap.clear();
    dgaCanvasCache.clear();
    document.querySelectorAll("style[data-dga-custom-anim]").forEach((node) => node.remove());
    window.DGA_Animations?.clearAnimationResources?.();
    for (const id of dgaCustomAnimationsMap.keys()) if (!dgaBuiltInAnimationIds.includes(id)) dgaCustomAnimationsMap.delete(id);
  }
  //=========This code for "Animation registry and game template cache"=========

  //=========This code for "Dual-Resolution Card Rendering (Thumbnail vs HD Close-Up)"=========
  function renderCardToDataURL(elementRow, templateRow, options, face) {
    //=========This code for "Resolve cached template before loading card assets"=========
    if (!templateRow && elementRow?.template_id) templateRow = dgaTemplatesMap.get(elementRow.template_id) || null;
    //=========This code for "Resolve cached template before loading card assets"=========
    // Existing UI callers pass an options object and consume a synchronous URL.
    // The quality/face API waits for all assets before returning its URL.
    if (!options || typeof options !== "object") {
      const opts = { resolution: options || "thumb" };
      return prepareCardAssets(elementRow, templateRow, face || "front").then(function () {
        return renderCardSync(elementRow, templateRow, opts, face || "front");
      });
    }
    return renderCardSync(elementRow, templateRow, options, face || "front");
  }

  function renderCardBackToDataURL(card, template, quality) {
    return renderCardToDataURL(card, template, quality, "back");
  }

  function loadFonts(config) {
    const faces = Array.isArray(config?.font_faces) ? config.font_faces : [];
    return Promise.all(faces.filter((item) => item && item.family && item.url).map(function (item) {
      const key = JSON.stringify([item.family, item.url]);
      if (dgaLoadedFonts.has(key) || dgaFailedFonts.has(key)) return Promise.resolve();
      if (!dgaFontLoads.has(key)) {
        const loading = Promise.resolve().then(async function () {
          const font = new FontFace(item.family, "url(" + item.url + ")");
          await font.load();
          document.fonts.add(font);
          await document.fonts.ready;
          dgaLoadedFonts.add(key);
          dgaCanvasCache.clear();
        }).catch(function (error) {
          dgaFailedFonts.add(key);
          dgaCanvasCache.clear();
          console.warn("[DGA_CardRenderer] Font unavailable:", item.family, error);
        }).finally(function () { dgaFontLoads.delete(key); });
        dgaFontLoads.set(key, loading);
      }
      return dgaFontLoads.get(key);
    }));
  }

  function imageReady(url) {
    if (!url) return Promise.resolve();
    return new Promise(function (resolve) {
      if (getArtwork(url, resolve)) resolve();
      else if (dgaImageObjectCache.get(url)?.failed) resolve();
    });
  }

  //=========This code for "Merge element layers with face template layers"=========
  //=========This code for "Apply per-element visual overrides without changing template geometry"=========
  function getMergedStackLayers(stack,elementRow,face){const overrides=elementRow?.payload_data?.layer_overrides && typeof elementRow.payload_data.layer_overrides==="object"?elementRow.payload_data.layer_overrides:null,base=Array.isArray(stack?.layers)?stack.layers:[],raw=elementRow?.payload_data?.custom_layers,custom=Array.isArray(raw)?raw.filter(layer=>(layer?.face || "front")===(face || "front")):Array.isArray(raw?.[face || "front"])?raw[face || "front"]:[],buckets=Array.from({length:base.length+1},()=>[]);for(const layer of custom){if(!layer || typeof layer!=="object")continue;const n=Number(layer.insert_after_template_index),index=Number.isFinite(n)?Math.max(-1,Math.min(base.length-1,Math.floor(n))):base.length-1;buckets[index+1].push(layer);}const result=[...buckets[0]],allowed=["animation","opacity","blend_mode","rotation","shadow","inner_shadow","anim_duration","anim_delay","anim_ease","anim_dir","anim_iter","anim_amp","anim_fade_in","anim_fade_out","anim_params","shadow_color","shadow_blur","shadow_offset_x","shadow_offset_y","shadow_spread","shadow_edge_brightness","inner_shadow_color","inner_shadow_blur","inner_shadow_offset_x","inner_shadow_offset_y"];base.forEach((layer,index)=>{if(!layer || typeof layer!=="object"){result.push(layer,...buckets[index+1]);return;}const item={...layer},change=layer.element_id && overrides && Object.prototype.hasOwnProperty.call(overrides,layer.element_id)?overrides[layer.element_id]:null;if(change && typeof change==="object" && !Array.isArray(change)){for(const key of allowed)if(Object.prototype.hasOwnProperty.call(change,key))item[key]=change[key];if(!layer.type || layer.type==="image")for(const key of ["offset_x","offset_y","scale","image_fit"])if(Object.prototype.hasOwnProperty.call(change,key))item[key]=change[key];if(layer.type==="text"){for(const key of ["offset_x","offset_y","scale","font_size","line_height"])if(Object.prototype.hasOwnProperty.call(change,key))item[key]=change[key];if(Object.prototype.hasOwnProperty.call(change,"font_size") && Number(layer.font_size)>0 && Number(layer.line_height)>0 && !Object.prototype.hasOwnProperty.call(change,"line_height"))item.line_height=Math.max(1,Math.round(Number(layer.line_height)*(Number(change.font_size)/Number(layer.font_size))));}for(const key of ["shadow","inner_shadow"]){const value=change[key];if(value && typeof value==="object" && !Array.isArray(value))for(const prop of ["color","blur","offset_x","offset_y","spread","edge_brightness"])if(Object.prototype.hasOwnProperty.call(value,prop))item[key+"_"+prop]=value[prop];}}result.push(item,...buckets[index+1]);});return result;}
  //=========This code for "Apply per-element visual overrides without changing template geometry"=========
  //=========This code for "Merge element layers with face template layers"=========
  async function prepareCardAssets(card, template, face) {
    const config = template?.layer_stack_config || {};
    const back = face === "back" && config.back_template && !config.back_template.mirror_front;
    //=========This code for "Preload merged face assets"=========
    const baseStack = back ? config.back_template : face==="back" && !config.back_template ? {} : config;
    const stack = {...baseStack,layers:getMergedStackLayers(baseStack,card,face)};
    //=========This code for "Preload merged face assets"=========
    const urls = [];
    if (face === "back" && !config.back_template) urls.push(template?.back_image_url);
    {
      urls.push(card.primary_art_url);
      //=========This code for "Preload component background image"=========
      urls.push(stack.base_image_url);
      //=========This code for "Preload component background image"=========
      //=========This code for "Preload flat layer artwork"=========
      for (const layer of (Array.isArray(stack.layers) ? stack.layers : [])) {
        //=========This code for "Preload image brush stamps"=========
        if(layer?.type==="grunge"){for(const stroke of (layer.strokes || []))if(stroke.style==="image" && stroke.image_url)urls.push(stroke.image_url);continue;}
        //=========This code for "Preload image brush stamps"=========
        //=========This code for "Preload icon array assets"=========
        if(layer?.type==="icon_array"){
          //=========This code for "Preload group repeater item images"=========
          if(layer.repeat_mode==="group" && layer.source_group_id){const children=(stack.layers || []).filter(child=>child?.group_id===layer.source_group_id && (!child.type || child.type==="image")),items=card.payload_data?.[layer.element_id];if(Array.isArray(items))for(const item of items){if(!item || typeof item!=="object")continue;for(const child of children){for(const url of groupImageCandidates(card,item[child.element_id || child.zone_key])){await imageReady(url);if(!dgaImageObjectCache.get(url)?.failed)break;}}}continue;}
          //=========This code for "Preload group repeater item images"=========
          urls.push(layer.socket_url);const raw=card.payload_data?.[layer.element_id],slugs=Array.isArray(raw)?raw:typeof raw==="number" && raw>0?[layer.default_icon || "icon"]:[];
          for(const slug of slugs){const resolved=card.payload_data?.resolved_dynamic_icons?.[slug];if(resolved)urls.push(resolved);else if(typeof slug==="string" && /^[a-z0-9_-]+$/i.test(slug) && card.game_id){const storage=window.DGA_Supabase?.getClient?.()?.storage?.from("dga_assets");if(storage){const base="dga_games/"+card.game_id+"/";urls.push(storage.getPublicUrl(base+"icons/"+slug+".png").data.publicUrl,storage.getPublicUrl(base+"card_art/"+slug+".png").data.publicUrl);}}}
          continue;
        }
        //=========This code for "Preload icon array assets"=========
        //=========This code for "Preload dynamic artwork slots"=========
        urls.push(resolveLayerImageUrl(layer, card));
        //=========This code for "Preload dynamic artwork slots"=========
      }
      //=========This code for "Preload flat layer artwork"=========
      const payload = card.payload_data || {};
      //=========This code for "Preload inline icons in payload strings"=========
      const strings = value => typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];
      const allZoneTexts = [...strings(payload), ...strings(stack.text_zones), ...strings(template?.text_zones_config)];
      for (const text of allZoneTexts) for (const [code] of text.matchAll(/\[icon:[a-z0-9_-]+\]|:[a-z0-9_-]+:/gi)) {
        for (const url of inlineIconCandidates(code, card.game_id)) { await imageReady(url); if (!dgaImageObjectCache.get(url)?.failed) break; }
      }
      //=========This code for "Preload inline icons in payload strings"=========
      // Configured zones may contain literal text or refer to other card fields.
      for (const [code, icon] of dgaInlineIconsMap) {
        if (JSON.stringify([payload, card, stack.text_zones, template?.text_zones_config]).toLowerCase().includes(code)) urls.push(icon.imageUrl);
      }
    }
    //=========This code for "Preload element layer fonts"=========
    const layerFonts={font_faces:stack.layers.filter(layer=>layer?.font_family && layer.font_url).map(layer=>({family:layer.font_family,url:layer.font_url}))};
    await Promise.all([loadFonts(config), loadFonts(stack), loadFonts(layerFonts), ...urls.map(imageReady)]);
    //=========This code for "Preload element layer fonts"=========
  }

  function renderCardSync(elementRow, templateRow, options, face) {
    //=========This code for "Resolve cached template for synchronous rendering"=========
    if (!templateRow && elementRow?.template_id) templateRow = dgaTemplatesMap.get(elementRow.template_id) || null;
    //=========This code for "Resolve cached template for synchronous rendering"=========
    const opts = options || {};
    face = face || "front";
    //=========This code for "Reset in-flight image tracking for current render pass"=========
    dgaCurrentRenderImagesPending = false;
    //=========This code for "Reset in-flight image tracking for current render pass"=========
    const config = templateRow?.layer_stack_config || {};
    const backConfig = face === "back" ? config.back_template : null;
    //=========This code for "Render merged element and template stack"=========
    const baseStack = backConfig && !backConfig.mirror_front ? backConfig : face==="back" && !backConfig ? {} : config;
    const stack = {...baseStack,layers:getMergedStackLayers(baseStack,elementRow,face)};
    //=========This code for "Render merged element and template stack"=========
    const lang = opts.lang || (window.DGA_I18n ? window.DGA_I18n.getLanguage() : "en");
    const resolutionMode = opts.resolution || "thumb";
    const campaignStickers = opts.campaignStickers || [];
    const versionHash = elementRow.version_hash || 1;

    const cacheKey =
      elementRow.element_id +
      "_v" + versionHash +
      "_" + lang +
      "_" + resolutionMode +
      "_" + JSON.stringify([elementRow.template_id, templateRow?.template_id, templateRow?.canvas_width, templateRow?.canvas_height]) +
      "_" + (elementRow.primary_art_url || "") +
      //=========This code for "Separate preview and game render caches"=========
      "_" + JSON.stringify([campaignStickers, face, elementRow.secondary_art_url, config, templateRow?.text_zones_config, templateRow?.back_image_url, payloadForCache(elementRow), !!opts.isPreview]);
      //=========This code for "Separate preview and game render caches"=========

    //=========This code for "Load custom layer fonts for synchronous rendering"=========
    const layerFonts={font_faces:stack.layers.filter(layer=>layer?.font_family && layer.font_url).map(layer=>({family:layer.font_family,url:layer.font_url}))};
    const fontsPending = [config, stack, layerFonts].some((item) => Array.isArray(item.font_faces) && item.font_faces.some((font) => {
      if (!font?.family || !font.url) return false;
      const key = JSON.stringify([font.family, font.url]);
      return !dgaLoadedFonts.has(key) && !dgaFailedFonts.has(key);
    }));
    if (fontsPending) {
      Promise.all([loadFonts(config), loadFonts(stack), loadFonts(layerFonts)]).then(function () {
        if (typeof opts.onImageLoad === "function") opts.onImageLoad();
      });
    }
    //=========This code for "Load custom layer fonts for synchronous rendering"=========

    const artwork = getArtwork(elementRow.primary_art_url, opts.onImageLoad);
    const isStandalone = elementRow.template_id === null && elementRow.primary_art_url && artwork;
    const payload = elementRow.payload_data || {};
    const rawBody = lang === "ar" ? (payload.text_ar || payload.text_en || "") : (payload.text_en || "");
    //=========This code for "Remove enforceSafetyDictionary call in renderCardSync"=========
    const safeBody = rawBody;
    //=========This code for "Remove enforceSafetyDictionary call in renderCardSync"=========
    //=========This code for "Resolve inline icons with active game context"=========
    const inlineIcons = isStandalone ? new Map() : resolveInlineIcons(safeBody, opts.onImageLoad, elementRow.game_id);
    //=========This code for "Resolve inline icons with active game context"=========

    if (!opts.targetCanvas && dgaCanvasCache.has(cacheKey) && !opts.forceRefresh) {
      return dgaCanvasCache.get(cacheKey);
    }

    const baseW = (templateRow && templateRow.canvas_width) || 300;
    const baseH = (templateRow && templateRow.canvas_height) || 420;
    const hdScale = opts.targetCanvas ? 1.0 : Math.min(2.0, Math.max(1.5, window.devicePixelRatio || 1.5));
    const scale = resolutionMode === "hd" ? hdScale : 0.45;

    //=========This code for "Render directly to a live preview canvas"=========
    const offCanvas = opts.targetCanvas || document.createElement("canvas");
    //=========This code for "Render directly to a live preview canvas"=========
    offCanvas.width = Math.round(baseW * scale);
    offCanvas.height = Math.round(baseH * scale);

    const ctx = offCanvas.getContext("2d");
    //=========This code for "High-quality image smoothing for downscaled icons & art"=========
    ctx.imageSmoothingEnabled = true;
    if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
    //=========This code for "High-quality image smoothing for downscaled icons & art"=========
    //=========This code for "Clear reusable preview canvas before rendering"=========
    if (opts.targetCanvas) ctx.clearRect(0, 0, offCanvas.width, offCanvas.height);
    //=========This code for "Clear reusable preview canvas before rendering"=========
    ctx.scale(scale, scale);

    //=========This code for "Render shape-only component configurations"=========
    //=========This code for "Recognize pattern-only card templates"=========
    const hasLayers = Array.isArray(baseStack.layers) || baseStack.base_color || baseStack.base_image_url || baseStack.base_pattern || baseStack.shape || baseStack.border_width || (Array.isArray(baseStack.borders) && baseStack.borders.length>0);
    //=========This code for "Recognize pattern-only card templates"=========
    //=========This code for "Render shape-only component configurations"=========
    if (face === "back" && !backConfig) {
      ctx.fillStyle = "#1d2430";
      ctx.fillRect(0, 0, baseW, baseH);
      const backImage = getArtwork(templateRow?.back_image_url, opts.onImageLoad);
      if (backImage) ctx.drawImage(backImage, 0, 0, baseW, baseH);
      //=========This code for "Draw element layers over static backs"=========
      if(stack.layers.length)drawLayerStack(ctx,baseW,baseH,elementRow,stack,opts.onImageLoad,opts.fxTime,lang,!fontsPending,opts);
      //=========This code for "Draw element layers over static backs"=========
    } else if (backConfig && !backConfig.mirror_front) {
      //=========This code for "Clip complete back composition and draw its border"=========
      //=========This code for "Card outside shadow before clipping"=========
      drawOuterShapeShadow(ctx, baseW, baseH, stack, elementRow);
      //=========This code for "Card outside shadow before clipping"=========
      ctx.save();
      traceComponentShape(ctx, baseW, baseH, stack);
      ctx.clip();
      //=========This code for "Back face ordered and legacy text"=========
      drawLayerStack(ctx, baseW, baseH, elementRow, stack, opts.onImageLoad, opts.fxTime, lang, !fontsPending, opts);
      if (!fontsPending) drawConfiguredTextZones(ctx, elementRow, legacyZones(stack, stack.text_zones), lang, opts.onImageLoad);
      //=========This code for "Back card inner shadow"=========
      drawInnerShapeShadow(ctx, baseW, baseH, stack, false, elementRow);
      //=========This code for "Back card inner shadow"=========
      //=========This code for "Back face ordered and legacy text"=========
      drawComponentBorder(ctx, baseW, baseH, stack, elementRow);
      ctx.restore();
      //=========This code for "Clip complete back composition and draw its border"=========
    //=========This code for "Render blank templates without legacy card content"=========
    } else if (hasLayers || templateRow) {
      //=========This code for "Clip complete front composition and draw its border"=========
      //=========This code for "Card outside shadow before clipping"=========
      drawOuterShapeShadow(ctx, baseW, baseH, stack, elementRow);
      //=========This code for "Card outside shadow before clipping"=========
      ctx.save();
      traceComponentShape(ctx, baseW, baseH, stack);
      ctx.clip();
      drawLayerStack(ctx, baseW, baseH, elementRow, stack, opts.onImageLoad, opts.fxTime, lang, !fontsPending, opts);
      const zones = stack.text_zones || templateRow?.text_zones_config;
      if (!fontsPending) {
        if (zones && Object.keys(zones).length) drawConfiguredTextZones(ctx, elementRow, legacyZones(stack, zones), lang, opts.onImageLoad);
      }
      drawCampaignStickersOverlay(ctx, baseW, baseH, campaignStickers);
      //=========This code for "Front card inner shadow"=========
      drawInnerShapeShadow(ctx, baseW, baseH, stack, false, elementRow);
      //=========This code for "Front card inner shadow"=========
      drawComponentBorder(ctx, baseW, baseH, stack, elementRow);
      ctx.restore();
      //=========This code for "Clip complete front composition and draw its border"=========
    //=========This code for "Render blank templates without legacy card content"=========
    } else if (isStandalone) {
      ctx.drawImage(artwork, 0, 0, baseW, baseH);
      //=========This code for "Draw standalone component custom layers"=========
      if(stack.layers.length)drawLayerStack(ctx,baseW,baseH,elementRow,stack,opts.onImageLoad,opts.fxTime,lang,!fontsPending,opts);
      //=========This code for "Draw standalone component custom layers"=========
    } else {
      drawBaseTemplateFrame(ctx, baseW, baseH, elementRow, templateRow);
      if (artwork) ctx.drawImage(artwork, 20, 56, baseW - 40, Math.round(baseH * 0.42));
      if (!fontsPending) drawBilingualTextZones(ctx, baseW, baseH, elementRow, lang, safeBody, inlineIcons);
      drawCampaignStickersOverlay(ctx, baseW, baseH, campaignStickers);
    }

    //=========This code for "Return a live preview canvas without serializing"=========
    if (opts.targetCanvas) return offCanvas;
    //=========This code for "Return a live preview canvas without serializing"=========
    const dataUrl = offCanvas.toDataURL("image/png");
    //=========This code for "Prevent Canvas Cache Poisoning on Pending Images or Fonts"=========
    if (!fontsPending && !dgaCurrentRenderImagesPending) dgaCanvasCache.set(cacheKey, dataUrl);
    //=========This code for "Prevent Canvas Cache Poisoning on Pending Images or Fonts"=========
    return dataUrl;
  }

  //=========This code for "Dynamic artwork cache identity and lookup"=========
  function payloadForCache(card) { return [card.payload_data || {}, card.dynamic_art || {}, card.__dgaPreviewSampleArt || {}]; }
  //=========This code for "Resolve @token dynamic card payload values"=========
  function resolveCardToken(rawVal, card, fallback) {
    if (typeof rawVal !== "string") return rawVal;
    const trimmed = rawVal.trim();
    if (!/^@[a-zA-Z0-9_]+$/.test(trimmed)) return rawVal;
    const key = trimmed.slice(1);
    const found = card?.payload_data?.[key] ?? card?.[key];
    if (found !== undefined && found !== null && found !== "") return String(found);
    return fallback !== undefined ? fallback : "";
  }
  //=========This code for "Resolve @token dynamic card payload values"=========
  function resolveLayerImageUrl(layer, card) {
    if (!layer || !card) return "";
    //=========This code for "Resolve Forger-only image samples"=========
    if(card.__dgaPreviewSampleArt?.[layer.element_id])return card.__dgaPreviewSampleArt[layer.element_id];
    //=========This code for "Resolve Forger-only image samples"=========
    if (layer.source === "static_url") return layer.url || "";
    return card.payload_data?.resolved_dynamic_art?.[layer.element_id] || card.dynamic_art?.[layer.element_id] || card[layer.source] || layer.url || "";
  }
  //=========This code for "Dynamic artwork cache identity and lookup"=========

  //=========This code for "Component shape clipping and inset border"=========
  function traceComponentShape(ctx, w, h, stack, append) {
    //=========This code for "Appendable component shape path"=========
    if(!append) ctx.beginPath();
    //=========This code for "Appendable component shape path"=========
    if (stack.shape === "circle") {
      //=========This code for "Independent circle subpath for shadow masks"=========
      ctx.moveTo(w / 2 + Math.min(w, h) / 2, h / 2);
      //=========This code for "Independent circle subpath for shadow masks"=========
      ctx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
    } else if (stack.shape === "polygon") {
      //=========This code for "N-sided polygon component path"=========
      const sides = Math.max(3, Math.min(24, parseInt(stack.sides, 10) || 6));
      const start = ((parseFloat(stack.shape_angle) || 0) - 90) * Math.PI / 180;
      const radius = Math.min(w, h) / 2;
      for (let i = 0; i < sides; i++) {
        const angle = start + i * Math.PI * 2 / sides;
        const x = w / 2 + Math.cos(angle) * radius;
        const y = h / 2 + Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      //=========This code for "N-sided polygon component path"=========
    } else if (stack.shape === "hex") {
      for (let i = 0; i < 6; i++) {
        const angle = Math.PI / 3 * i - Math.PI / 2;
        const x = w / 2 + Math.cos(angle) * w / 2;
        const y = h / 2 + Math.sin(angle) * h / 2;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
    } else if (stack.shape === "rounded_rect") {
      //=========This code for "Respect zero corner radius"=========
      ctx.roundRect(0, 0, w, h, Math.max(0, Math.min(stack.border_radius ?? 16, w / 2, h / 2)));
      //=========This code for "Respect zero corner radius"=========
    } else ctx.rect(0, 0, w, h);
  }

  //=========This code for "Outer and inner component shadows"=========
  //=========This code for "Resolve @token colors in outer and inner component shadows"=========
  function drawOuterShapeShadow(ctx,w,h,stack,card){
    const blur=Math.max(0,Number(stack.shadow_blur)||0),ox=Number(stack.shadow_offset_x)||0,oy=Number(stack.shadow_offset_y)||0,spread=Number(stack.shadow_spread)||0,edge=Math.max(-100,Math.min(100,Number(stack.shadow_edge_brightness)||0));
    if(!(blur>0 || ox || oy || spread>0))return;
    const resolvedShadowColor=resolveCardToken(stack.shadow_color,card,"rgba(0,0,0,0.65)") || "rgba(0,0,0,0.65)";
    const sw=Math.max(1,w+spread*2),sh=Math.max(1,h+spread*2),spreadStack=spread?{...stack,border_radius:stack.border_radius!==undefined?Math.max(0,(Number(stack.border_radius)||0)+spread):undefined}:stack;
    const margin=Math.max(w,h)*2+blur*4+Math.abs(spread)*2+Math.abs(ox)+Math.abs(oy);
    ctx.save();ctx.beginPath();ctx.rect(-margin,-margin,w+margin*2,h+margin*2);traceComponentShape(ctx,w,h,stack,true);ctx.clip("evenodd");
    const cast=(color,b,comp)=>{ctx.save();if(comp)ctx.globalCompositeOperation=comp;ctx.shadowColor=color;ctx.shadowBlur=Math.max(0,b);ctx.shadowOffsetX=ox;ctx.shadowOffsetY=oy;ctx.fillStyle="#000";ctx.translate(-spread,-spread);traceComponentShape(ctx,sw,sh,spreadStack);ctx.fill();ctx.restore();};
    if(edge<0)cast(`rgba(0,0,0,${Math.min(0.95,Math.abs(edge)/100)})`,blur*1.35+Math.abs(edge)*0.15);
    cast(resolvedShadowColor,blur);
    if(edge>0){cast(resolvedShadowColor,blur*1.25+2,"screen");cast(`rgba(255,255,255,${(edge/100)*0.45})`,blur*1.1,"screen");}
    ctx.restore();
  }
  function drawInnerShapeShadow(ctx,w,h,config,rectangle,card){
    const blur=Math.max(0,Number(config.inner_shadow_blur)||0),x=Number(config.inner_shadow_offset_x)||0,y=Number(config.inner_shadow_offset_y)||0;if(!blur && !x && !y)return;
    const resolvedInnerColor=resolveCardToken(config.inner_shadow_color,card,"rgba(0,0,0,0.75)") || "rgba(0,0,0,0.75)";
    const margin=Math.max(w,h)*2+blur*4+Math.abs(x)+Math.abs(y);ctx.save();ctx.shadowColor=resolvedInnerColor;ctx.shadowBlur=blur;ctx.shadowOffsetX=x;ctx.shadowOffsetY=y;ctx.fillStyle=ctx.shadowColor;ctx.beginPath();ctx.rect(-margin,-margin,w+margin*2,h+margin*2);if(rectangle)ctx.rect(0,0,w,h);else traceComponentShape(ctx,w,h,config,true);ctx.fill("evenodd");ctx.restore();
  }
  //=========This code for "Resolve @token colors in outer and inner component shadows"=========
  function configureOuterShadow(ctx,item){ctx.shadowColor=item.shadow_color || "rgba(0,0,0,0.65)";ctx.shadowBlur=Math.max(0,(Number(item.shadow_blur)||0)+Math.max(0,Number(item.shadow_spread)||0)*0.5);ctx.shadowOffsetX=Number(item.shadow_offset_x)||0;ctx.shadowOffsetY=Number(item.shadow_offset_y)||0;}
  //=========This code for "Outer and inner component shadows"=========

  //=========This code for "Ordered patterned component borders"=========
  function drawComponentBorder(ctx, w, h, stack, card) {
    if(Array.isArray(stack.borders) && stack.borders.length){
      for(const b of stack.borders){if(!b || b.visible===false)continue;const width=Math.max(0,Number(b.width)||0);if(!width)continue;const half=Math.min(Math.max(0,(Math.min(w,h)-1)/2),Math.max(0,Number(b.inset)||0)+width/2),iw=Math.max(1,w-half*2),ih=Math.max(1,h-half*2);ctx.save();try{ctx.globalAlpha*=typeof b.opacity==="number"?Math.max(0,Math.min(1,b.opacity)):1;ctx.globalCompositeOperation=b.blend_mode || "source-over";ctx.save();ctx.translate(half,half);traceComponentShape(ctx,iw,ih,{...stack,border_radius:Math.max(0,(stack.border_radius ?? 16)-half)});ctx.restore();ctx.lineWidth=width;const bColor=resolveCardToken(b.color,card,"#ff0000");if(bColor){ctx.strokeStyle=bColor;ctx.stroke();}if(b.pattern && b.pattern!=="none" && window.DGA_FXEngine?.renderPattern){const rawPatCfg=b.pattern_config || {};const patCfg={};for(const [pk,pv] of Object.entries(rawPatCfg)){patCfg[pk]=(typeof pv==="string" && pv.trim().startsWith("@"))?resolveCardToken(pv,card,"#000000"):pv;}const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.ceil(w));canvas.height=Math.max(1,Math.ceil(h));window.DGA_FXEngine.renderPattern(canvas.getContext("2d"),w,h,b.pattern,patCfg);const pattern=ctx.createPattern(canvas,"no-repeat");if(pattern){ctx.strokeStyle=pattern;ctx.stroke();}}}finally{ctx.restore();}}
      return;
    }
    const legacyBorderColor = resolveCardToken(stack.border_color, card, "#ff0000");
    if (!(stack.border_width > 0) || !legacyBorderColor) return;
    ctx.save();
    traceComponentShape(ctx, w, h, stack);
    ctx.lineWidth = stack.border_width * 2;
    ctx.strokeStyle = legacyBorderColor;
    ctx.stroke();
    ctx.restore();
  }
  //=========This code for "Ordered patterned component borders"=========

  //=========This code for "Legacy zones not already present in ordered layers"=========
  function legacyZones(stack,zones){
    if(!zones || typeof zones!=="object")return {};
    //=========This code for "Avoid duplicate text zones"=========
    const keys=new Set((stack.layers || []).filter(layer=>layer?.type==="text" && layer.zone_key!=null).map(layer=>String(layer.zone_key)));
    //=========This code for "Avoid duplicate text zones"=========
    return Array.isArray(zones)?zones.filter((zone,index)=>!keys.has(String(zone?.zone_key ?? index))):Object.fromEntries(Object.entries(zones).filter(([key])=>!keys.has(String(key))));
  }
  //=========This code for "Legacy zones not already present in ordered layers"=========
  //=========This code for "Draw dynamic icon arrays"=========
  //=========This code for "Render repeated groups with item-specific data"=========
  function groupImageCandidates(card,value){if(typeof value!=="string" || !value)return [];const resolved=card?.payload_data?.resolved_dynamic_art?.[value] || card?.payload_data?.resolved_dynamic_icons?.[value];if(resolved)return [resolved];if(/^(https?:|data:|blob:)/i.test(value))return [value];if(!/^[a-z0-9_.-]+$/i.test(value) || !card.game_id)return [];const storage=window.DGA_Supabase?.getClient?.()?.storage?.from("dga_assets");if(!storage)return [];const file=/\.[a-z0-9]+$/i.test(value)?value:value+".png",base="dga_games/"+card.game_id+"/";return ["icons","card_art","tokens"].flatMap(folder=>[file,card.game_id+"_"+file].map(name=>storage.getPublicUrl(base+folder+"/"+name).data.publicUrl));}
  function groupItemImage(card,value,onImageLoad){for(const url of groupImageCandidates(card,value)){const image=getArtwork(url,onImageLoad);if(image)return url;if(!dgaImageObjectCache.get(url)?.failed)return url;}return "";}
  function groupLayerBounds(layer,w,h){if(layer.type==="light")return {x:(layer.pos_x ?? 50)*w/100,y:(layer.pos_y ?? 30)*h/100,w:0,h:0};const width=Number(layer.box_width || layer.width || (layer.type==="text"?120:w)),height=Number(layer.box_height || layer.height || (layer.type==="text"?(layer.font_size || 15)*1.45:h)),align=layer.align || layer.text_align || "left",x=(Number(layer.x)||0)-(layer.type==="text"?(align==="center"?width/2:align==="right"?width:0):0),y=(Number(layer.y)||0)-(layer.type==="text"?(layer.font_size || 15):0),cx=layer.type==="text"?(Number(layer.x)||0):x+width/2,cy=layer.type==="text"?(Number(layer.y)||0):y+height/2,a=(Number(layer.rotation)||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),points=[[x,y],[x+width,y],[x+width,y+height],[x,y+height]].map(([px,py])=>({x:cx+(px-cx)*c-(py-cy)*s,y:cy+(px-cx)*s+(py-cy)*c})),left=Math.min(...points.map(p=>p.x)),top=Math.min(...points.map(p=>p.y));return {x:left,y:top,w:Math.max(...points.map(p=>p.x))-left,h:Math.max(...points.map(p=>p.y))-top};}
  function drawGroupArray(ctx,w,h,card,layer,options,onImageLoad,stack,lang){
    if((options?.groupDepth || 0)>=4)return;
    const children=(stack?.layers || []).filter(child=>child?.group_id===layer.source_group_id && child!==layer),box=window.DGA_Grouping.bounds({layers:children},layer.source_group_id,child=>groupLayerBounds(child,w,h));if(!box || !children.length)return;
    const raw=card.payload_data?.[layer.element_id],count=raw===undefined && options?.isPreview?Math.max(1,Math.min(8,Number(layer.preview_count)||3)):typeof raw==="number"?Math.max(0,Math.min(1000,Math.floor(raw))):0,items=Array.isArray(raw)?raw.slice(0,1000):Array.from({length:count},()=>({}));
    //=========This code for "Scale repeated group instances to item dimensions"=========
    const iw=Math.max(1,Number(layer.width)||box.w),ih=Math.max(1,Number(layer.height)||box.h);
    items.forEach((data,i)=>{data=data && typeof data==="object"?data:{};const j=layer.anchor_align==="center"?i-(items.length-1)/2:i;let x,y;if(layer.arrangement==="arc"){const a=(Number(layer.start_angle ?? 90)+j*Number(layer.step_angle ?? 22))*Math.PI/180,r=Number(layer.arc_radius ?? 120);x=(Number(layer.x)||0)+Math.cos(a)*r-iw/2;y=(Number(layer.y)||0)+Math.sin(a)*r-ih/2;}else{x=(Number(layer.x)||0)+j*Number(layer.spacing_x ?? 0);y=(Number(layer.y)||0)+j*Number(layer.spacing_y ?? 46);}
      const instanceCard={...card,__dgaPreviewSampleArt:{...(card.__dgaPreviewSampleArt || {})}};const copies=children.map(child=>{const copy={...child},key=child.element_id || child.zone_key;if(child.type==="text"){const value=data[key+"_"+lang] ?? data[key];if(value!==undefined && value!==null){copy.source="static_text";copy.static_text=String(value);delete copy["static_text_"+lang];}}else if((!child.type || child.type==="image") && data[key]){const url=groupItemImage(card,data[key],onImageLoad);if(url){copy.source="static_url";copy.url=url;delete instanceCard.__dgaPreviewSampleArt[key];}}return copy;});
      //=========This code for "Preserve parent opacity in nested layers"=========
      ctx.save();ctx.globalAlpha*=typeof layer.opacity==="number"?Math.max(0,Math.min(1,layer.opacity)):1;ctx.translate(x+iw/2,y+ih/2);ctx.rotate((Number(layer.rotation)||0)*Math.PI/180);ctx.translate(-iw/2,-ih/2);ctx.scale(iw/Math.max(1,box.w),ih/Math.max(1,box.h));ctx.translate(-box.x,-box.y);drawLayerStack(ctx,w,h,instanceCard,{shape:"rect",layers:copies},onImageLoad,undefined,lang,true,{...options,groupInstance:true,groupDepth:(options?.groupDepth || 0)+1});ctx.restore();});
      //=========This code for "Preserve parent opacity in nested layers"=========
    //=========This code for "Scale repeated group instances to item dimensions"=========
  }
  function drawIconArrayLayer(ctx,w,h,card,layer,options,onImageLoad,stack,lang){
    if(layer.repeat_mode==="group" && layer.source_group_id){drawGroupArray(ctx,w,h,card,layer,options,onImageLoad,stack,lang || "en");return;}
  //=========This code for "Render repeated groups with item-specific data"=========
    const raw=card?.payload_data?.[layer.element_id],preview=!!options?.isPreview;
    const count=raw===undefined && preview?Math.max(1,Math.min(8,Number(layer.preview_count)||3)):typeof raw==="number"?Math.max(0,Math.min(1000,Math.floor(raw))):0;
    const items=Array.isArray(raw)?raw.slice(0,1000):Array.from({length:count},()=>layer.default_icon || "icon");
    const iw=Number(layer.width)||44,ih=Number(layer.height)||44,scale=Math.max(.2,Math.min(1.2,Number(layer.icon_scale ?? (layer.socket_url ? .72 : 1)))),storage=window.DGA_Supabase?.getClient?.()?.storage?.from("dga_assets");
    const socket=getArtwork(layer.socket_url,onImageLoad);
    items.forEach((slug,i)=>{if(typeof slug!=="string")return;const offset=layer.anchor_align==="center"?i-(items.length-1)/2:i;let x,y;if(layer.arrangement==="arc"){const rad=((Number(layer.start_angle ?? 90)+offset*Number(layer.step_angle ?? 22))*Math.PI)/180,r=Number(layer.arc_radius ?? 120);x=(Number(layer.x)||0)+Math.cos(rad)*r-iw/2;y=(Number(layer.y)||0)+Math.sin(rad)*r-ih/2;}else{x=(Number(layer.x)||0)+offset*Number(layer.spacing_x ?? 0);y=(Number(layer.y)||0)+offset*Number(layer.spacing_y ?? 46);}
      let url=card?.payload_data?.resolved_dynamic_icons?.[slug] || (/^(https?:|data:)/i.test(slug)?slug:"");let image=url?getArtwork(url,onImageLoad):null;
      if(!url && storage && card.game_id && /^[a-z0-9_-]+$/i.test(slug)){const base="dga_games/"+card.game_id+"/",first=storage.getPublicUrl(base+"icons/"+slug+".png").data.publicUrl,second=storage.getPublicUrl(base+"card_art/"+slug+".png").data.publicUrl;image=getArtwork(first,onImageLoad);if(dgaImageObjectCache.get(first)?.failed)image=getArtwork(second,onImageLoad);}
      if(!image && preview && options.previewIconUrl)image=getArtwork(options.previewIconUrl,onImageLoad);
      //=========This code for "Apply icon array blend overrides"=========
      //=========This code for "Preserve parent opacity in nested layers"=========
      ctx.save();ctx.globalAlpha*=typeof layer.opacity==="number"?Math.max(0,Math.min(1,layer.opacity)):1;ctx.globalCompositeOperation=layer.blend_mode || "source-over";ctx.translate(x+iw/2,y+ih/2);ctx.rotate((Number(layer.rotation)||0)*Math.PI/180);configureOuterShadow(ctx,layer);if(socket)ctx.drawImage(socket,-iw/2,-ih/2,iw,ih);if(image)ctx.drawImage(image,-iw*scale/2,-ih*scale/2,iw*scale,ih*scale);ctx.shadowColor="transparent";ctx.save();ctx.translate(-iw/2,-ih/2);ctx.beginPath();ctx.rect(0,0,iw,ih);ctx.clip();drawInnerShapeShadow(ctx,iw,ih,layer,true);ctx.restore();ctx.restore();
      //=========This code for "Preserve parent opacity in nested layers"=========
      //=========This code for "Apply icon array blend overrides"=========
    });
  }
  //=========This code for "Draw dynamic icon arrays"=========
  //=========This code for "Draw movable procedural pattern shapes"=========
  //=========This code for "Preserve parent opacity in nested layers"=========
  function drawPatternShapeLayer(ctx,w,h,layer){const x=Number(layer.x)||0,y=Number(layer.y)||0,lw=Math.max(1,Number(layer.width)||w),lh=Math.max(1,Number(layer.height)||h);ctx.save();try{ctx.globalAlpha*=typeof layer.opacity==="number"?Math.max(0,Math.min(1,layer.opacity)):1;ctx.globalCompositeOperation=layer.blend_mode || "source-over";ctx.translate(x+lw/2,y+lh/2);ctx.rotate((Number(layer.rotation)||0)*Math.PI/180);ctx.translate(-lw/2,-lh/2);drawOuterShapeShadow(ctx,lw,lh,layer);ctx.save();try{traceComponentShape(ctx,lw,lh,layer);ctx.clip();if(layer.fill_color){ctx.fillStyle=layer.fill_color;ctx.fillRect(0,0,lw,lh);}if(layer.pattern && layer.pattern!=="none")window.DGA_FXEngine?.renderPattern?.(ctx,lw,lh,layer.pattern,layer.pattern_config || {});drawInnerShapeShadow(ctx,lw,lh,layer);drawComponentBorder(ctx,lw,lh,layer);}finally{ctx.restore();}}finally{ctx.restore();}}
  //=========This code for "Preserve parent opacity in nested layers"=========
  //=========This code for "Draw movable procedural pattern shapes"=========
  //=========This code for "Image fit and per-card framing"=========
  function imageFitRect(image,layer,w,h,crop){const cropped=Number(crop?.sw)>0 && Number(crop?.sh)>0,sw=cropped?Number(crop.sw):(image.naturalWidth || image.width),sh=cropped?Number(crop.sh):(image.naturalHeight || image.height),mode=layer.image_fit || "contain",factor=mode==="cover"?Math.max(w/sw,h/sh):Math.min(w/sw,h/sh),scale=Number(layer.scale)>0?Number(layer.scale):1,dw=(mode==="stretch"?w:sw*factor)*scale,dh=(mode==="stretch"?h:sh*factor)*scale;return {x:-dw/2+(Number(layer.offset_x)||0),y:-dh/2+(Number(layer.offset_y)||0),w:dw,h:dh};}
  //=========This code for "Image fit and per-card framing"=========
  function drawLayerStack(ctx, w, h, card, stack, onImageLoad, fxTime, lang, drawText, options) {
    ctx.save();
    traceComponentShape(ctx, w, h, stack);
    ctx.clip();
    //=========This code for "Resolve @token colors in template base_color background"=========
    const resolvedBaseColor = resolveCardToken(stack.base_color, card, "");
    if (resolvedBaseColor) {
      ctx.fillStyle = resolvedBaseColor;
      ctx.fillRect(0, 0, w, h);
    }
    //=========This code for "Resolve @token colors in template base_color background"=========
    //=========This code for "Render clipped procedural base pattern"=========
    if(stack.base_pattern && stack.base_pattern!=="none")window.DGA_FXEngine?.renderPattern?.(ctx,w,h,stack.base_pattern,stack.base_pattern_config || {});
    //=========This code for "Render clipped procedural base pattern"=========
    //=========This code for "Clipped full-bleed component background image"=========
    const background = getArtwork(stack.base_image_url, onImageLoad);
    if (background) ctx.drawImage(background, 0, 0, w, h);
    //=========This code for "Clipped full-bleed component background image"=========
    //=========This code for "Render flat ordered layers"=========
    //=========This code for "Suppress repeated source group layers"=========
    const repeatedGroups=new Set(options?.groupInstance?[]:(stack.layers || []).filter(layer=>layer?.type==="icon_array" && layer.visible!==false && layer.repeat_mode==="group" && layer.source_group_id).map(layer=>layer.source_group_id));
    //=========This code for "Suppress repeated source group layers"=========
    for (const layer of (Array.isArray(stack.layers) ? stack.layers : [])) {
      //=========This code for "Visible ordered text layers"=========
      if (!layer || layer.visible === false) continue;
      //=========This code for "Exclude socket guides from artwork"=========
      if (layer.type === "socket") continue;
      //=========This code for "Exclude socket guides from artwork"=========
      //=========This code for "Skip source members drawn by group repeaters"=========
      if(layer.group_id && repeatedGroups.has(layer.group_id))continue;
      //=========This code for "Skip source members drawn by group repeaters"=========
      //=========This code for "Render saved grunge brush strokes"=========
      if(layer.type==="grunge"){window.DGA_Grunge?.draw(ctx,layer,getArtwork,onImageLoad);continue;}
      //=========This code for "Render saved grunge brush strokes"=========
      //=========This code for "Render pattern shapes in stack order"=========
      if(layer.type==="pattern"){drawPatternShapeLayer(ctx,w,h,layer);continue;}
      //=========This code for "Render pattern shapes in stack order"=========
      //=========This code for "Render icon arrays in layer order"=========
      //=========This code for "Pass source stack to group repeaters"=========
      if(layer.type==="icon_array"){drawIconArrayLayer(ctx,w,h,card,layer,options,onImageLoad,stack,lang);continue;}
      //=========This code for "Pass source stack to group repeaters"=========
      //=========This code for "Render icon arrays in layer order"=========
      if (layer.type === "text") {
        if(drawText)drawConfiguredTextZones(ctx,card,{[layer.zone_key || ""]:layer},lang,onImageLoad);
        continue;
      }
      //=========This code for "Visible ordered text layers"=========
      //=========This code for "Static effects in layer order"=========
      if (layer.type === "weather" || layer.type === "light") {
        //=========This code for "Resolve @token colors on static weather and light layers"=========
        const resolvedFxLayer = {
          ...layer,
          ...(typeof layer.color === "string" && layer.color.trim().startsWith("@") ? { color: resolveCardToken(layer.color, card, "#ff0000") } : {}),
          ...(typeof layer.secondary_color === "string" && layer.secondary_color.trim().startsWith("@") ? { secondary_color: resolveCardToken(layer.secondary_color, card, "#ffffff") } : {})
        };
        //=========This code for "Resolve @token colors on static weather and light layers"=========
        //=========This code for "Choose animated or static effect time"=========
        if (typeof fxTime === "number") window.DGA_FXEngine?.renderFrame?.(ctx, w, h, resolvedFxLayer, fxTime);
        else window.DGA_FXEngine?.renderStaticLayer?.(ctx, w, h, resolvedFxLayer);
        //=========This code for "Choose animated or static effect time"=========
        continue;
      }
      //=========This code for "Static effects in layer order"=========
      //=========This code for "Render dynamic image slots"=========
      const image = getArtwork(resolveLayerImageUrl(layer, card), onImageLoad);
      //=========This code for "Render dynamic image slots"=========
      //=========This code for "Render an image box even before artwork loads"=========
      if (!image && !layer.bg_color && !(layer.border_width>0 && layer.border_color)) continue;
      //=========This code for "Render an image box even before artwork loads"=========
      ctx.save();
      //=========This code for "Preserve parent opacity in nested layers"=========
      ctx.globalAlpha *= typeof layer.opacity === "number" ? Math.max(0, Math.min(1, layer.opacity)) : 1;
      //=========This code for "Preserve parent opacity in nested layers"=========
      ctx.globalCompositeOperation = layer.blend_mode || "source-over";
      //=========This code for "Rotated image layer with shadows"=========
      const lx=layer.x ?? 0,ly=layer.y ?? 0,lw=layer.width ?? w,lh=layer.height ?? h;
      //=========This code for "Draw non-destructive image crop bounds"=========
      //=========This code for "Image fill rounded clip and border rendering"=========
      ctx.translate(lx+lw/2,ly+lh/2);ctx.rotate((Number(layer.rotation)||0)*Math.PI/180);const padding=Math.max(0,Number(layer.bg_padding)||0),radius=Math.max(0,Number(layer.bg_radius)||0),border=Math.max(0,Number(layer.border_width)||0),box=!!(layer.bg_color || border && layer.border_color || radius),bx=-lw/2-padding,by=-lh/2-padding,bw=lw+padding*2,bh=lh+padding*2,br=Math.min(radius,bw/2,bh/2);configureOuterShadow(ctx,layer);if(box && layer.bg_color){ctx.beginPath();ctx.roundRect(bx,by,bw,bh,br);ctx.fillStyle=layer.bg_color;ctx.fill();ctx.shadowColor="transparent";}if(image){ctx.save();ctx.beginPath();ctx.roundRect(-lw/2,-lh/2,lw,lh,Math.min(Math.max(0,radius-padding),lw/2,lh/2));ctx.clip();const crop=layer.crop,r=imageFitRect(image,layer,lw,lh,crop);if(crop && Number(crop.sw)>0 && Number(crop.sh)>0)ctx.drawImage(image,Number(crop.sx)||0,Number(crop.sy)||0,Number(crop.sw),Number(crop.sh),r.x,r.y,r.w,r.h);else ctx.drawImage(image,r.x,r.y,r.w,r.h);ctx.restore();}ctx.shadowColor="transparent";if(box && border && layer.border_color){ctx.beginPath();ctx.roundRect(bx,by,bw,bh,br);ctx.lineWidth=border;ctx.strokeStyle=layer.border_color;ctx.stroke();}
      //=========This code for "Image fill rounded clip and border rendering"=========
      //=========This code for "Draw non-destructive image crop bounds"=========
      //=========This code for "Clip image inner shadow to rounded geometry"=========
      ctx.shadowColor="transparent";ctx.save();ctx.translate(-lw/2,-lh/2);ctx.beginPath();ctx.roundRect(0,0,lw,lh,Math.min(Math.max(0,radius-padding),lw/2,lh/2));ctx.clip();drawInnerShapeShadow(ctx,lw,lh,radius?{...layer,shape:"rounded_rect",border_radius:Math.max(0,radius-padding)}:layer,!radius);ctx.restore();
      //=========This code for "Clip image inner shadow to rounded geometry"=========
      //=========This code for "Rotated image layer with shadows"=========
      ctx.restore();
    }
    //=========This code for "Render flat ordered layers"=========
    ctx.restore();
  }
  //=========This code for "Component shape clipping and inset border"=========

  function drawConfiguredTextZones(ctx, card, zones, lang, onImageLoad) {
    if (!zones || typeof zones !== "object") return;
    const entries = Array.isArray(zones) ? zones.map((zone) => ["", zone]) : Object.entries(zones);
    const payload = card.payload_data || {};
    for (const [name, zone] of entries) {
      //=========This code for "Hide disabled text zones"=========
      if (!zone || typeof zone !== "object" || zone.visible === false) continue;
      //=========This code for "Hide disabled text zones"=========
      const source = zone.source || zone.field || name;
      //=========This code for "Resolve bilingual element text"=========
      const id = zone.element_id || zone.zone_key;
      let value;
      if (source === "static" || source === "static_text") value = zone["static_text_" + lang] ?? zone.static_text ?? zone["text_" + lang] ?? zone.text ?? "";
      else value = (id ? (source === "dynamic_single" ? payload[id] : payload[id + "_" + lang] ?? payload[id]) : undefined) ?? zone["text_" + lang] ?? zone.text ?? payload[source + "_" + lang] ?? card[source + "_" + lang] ?? payload[source] ?? card[source] ?? (source === "dynamic_bilingual" ? payload["title_" + lang] ?? payload["text_" + lang] : undefined) ?? "";
      //=========This code for "Resolve bilingual element text"=========
      if (typeof value === "object") value = value[lang] ?? value.en ?? "";
      value = String(value);
      //=========This code for "Resolve @token text and colors in text zones"=========
      if (/^@[a-zA-Z0-9_]+$/.test(value.trim())) value = resolveCardToken(value, card, value);
      const resolvedZoneColor = resolveCardToken(zone.color, card, "#ffffff") || "#ffffff";
      const resolvedZoneBg = resolveCardToken(zone.bg_color, card, "");
      const resolvedZoneBorder = resolveCardToken(zone.border_color, card, "#38bdf8");
      const resolvedStrokeColor = resolveCardToken(zone.text_stroke_color, card, "#ff0000");
      const resolvedZone = resolvedStrokeColor !== zone.text_stroke_color ? { ...zone, text_stroke_color: resolvedStrokeColor } : zone;
      //=========This code for "Resolve @token text and colors in text zones"=========
      //=========This code for "Remove enforceSafetyDictionary call in drawConfiguredTextZones"=========
      // Safety Translation Dictionary removed.
      //=========This code for "Remove enforceSafetyDictionary call in drawConfiguredTextZones"=========
      ctx.save();
      //=========This code for "Apply text layer blend overrides"=========
      ctx.globalCompositeOperation=zone.blend_mode || "source-over";
      //=========This code for "Apply text layer blend overrides"=========
      //=========This code for "Resolve text direction from content"=========
      const firstStrong = value.match(/[A-Za-z\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/);
      ctx.direction = firstStrong ? (/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/.test(firstStrong[0]) ? "rtl" : "ltr") : (lang === "ar" ? "rtl" : "ltr");
      //=========This code for "Resolve text direction from content"=========
      ctx.textAlign = zone.align || zone.text_align || (lang === "ar" ? "right" : "left");
      ctx.fillStyle = resolvedZoneColor;
      const size = zone.font_size || 15;
      //=========This code for "Render text font style and weight"=========
      const legacyFont=zone.font && String(zone.font).match(/(?:\d*\.)?\d+(?:px|pt|em|rem|%)(?:\s*\/\s*[^\s]+)?\s+.+$/i);ctx.font=zone.font && !zone.font_style && !zone.font_weight?zone.font:((zone.font_style || "normal")+" "+(zone.font_weight || "normal")+" "+(legacyFont?legacyFont[0]:size+"px "+(zone.font_family || "Segoe UI")));
      //=========This code for "Render text font style and weight"=========
      //=========This code for "Text zone rotation opacity and background"=========
      //=========This code for "Preserve parent opacity in nested layers"=========
      ctx.globalAlpha *= typeof zone.opacity === "number" ? Math.max(0, Math.min(1, zone.opacity)) : 1;
      //=========This code for "Preserve parent opacity in nested layers"=========
      //=========This code for "Per-element text offset, scale, and rotation"=========
      const x = (Number(zone.x) || 0) + (Number(zone.offset_x) || 0);
      const y = (zone.y ?? size) + (Number(zone.offset_y) || 0);
      const textScale = Number(zone.scale) > 0 ? Number(zone.scale) : 1;
      ctx.translate(x, y);
      ctx.rotate((Number(zone.rotation) || 0) * Math.PI / 180);
      if (textScale !== 1) ctx.scale(textScale, textScale);
      //=========This code for "Per-element text offset, scale, and rotation"=========
      //=========This code for "Text zone outer shadow"=========
      configureOuterShadow(ctx,zone);
      //=========This code for "Text zone outer shadow"=========
      if (resolvedZoneBg || (zone.border_width > 0 && resolvedZoneBorder)) {
        const width = zone.box_width || zone.width || 120;
        const height = zone.box_height || size * 1.4;
        //=========This code for "Respect configured zero text box padding and radius"=========
        const padding = Math.max(0, zone.bg_padding ?? 6);
        const radius = Math.max(0, Math.min(zone.bg_radius ?? 6, (width + padding * 2) / 2, (height + padding * 2) / 2));
        //=========This code for "Respect configured zero text box padding and radius"=========
        const align = ctx.textAlign;
        const left = align === "center" ? -width / 2 : (align === "right" || align === "end") ? -width : 0;
        ctx.beginPath();
        ctx.roundRect(left - padding, -size - padding, width + padding * 2, height + padding * 2, radius);
        if (resolvedZoneBg) { ctx.fillStyle = resolvedZoneBg; ctx.fill(); }
        if (zone.border_width > 0 && resolvedZoneBorder) { ctx.lineWidth = zone.border_width; ctx.strokeStyle = resolvedZoneBorder; ctx.stroke(); }
        //=========This code for "Text zone inner box shadow"=========
        ctx.save();ctx.shadowColor="transparent";ctx.translate(left-padding,-size-padding);ctx.beginPath();ctx.roundRect(0,0,width+padding*2,height+padding*2,radius);ctx.clip();drawInnerShapeShadow(ctx,width+padding*2,height+padding*2,zone,true);ctx.restore();
        //=========This code for "Text zone inner box shadow"=========
        ctx.fillStyle = resolvedZoneColor;
      }
      //=========This code for "Draw game storage icons in text zones"=========
      //=========This code for "Render text decoration in configured zones"=========
      wrapCanvasText(ctx, value, 0, 0, zone.width ?? 300, (Number(zone.line_height) > 0 ? Number(zone.line_height) : size * 1.25), resolveInlineIcons(value, onImageLoad, card.game_id), size * 1.05, resolvedZone);
      //=========This code for "Render text decoration in configured zones"=========
      //=========This code for "Draw game storage icons in text zones"=========
      //=========This code for "Text zone rotation opacity and background"=========
      ctx.restore();
    }
  }

  function getArtwork(url, onImageLoad) {
    if (!url) return null;
    let entry = dgaImageObjectCache.get(url);
    if (!entry) {
      const image = new Image();
      image.crossOrigin = "anonymous";
      entry = { image: image, loaded: false, callbacks: [] };
      dgaImageObjectCache.set(url, entry);
      image.onload = function () {
        if (dgaImageObjectCache.get(url) !== entry) return;
        entry.loaded = true;
        dgaCanvasCache.clear();
        const callbacks = entry.callbacks;
        entry.callbacks = [];
        callbacks.forEach((callback) => callback());
      };
      image.onerror = function () {
        entry.failed = true;
        const callbacks = entry.callbacks;
        entry.callbacks = [];
        callbacks.forEach((callback) => callback());
      };
      image.src = url;
    }
    //=========This code for "Flag in-flight image during render pass"=========
    if (!entry.loaded && !entry.failed) dgaCurrentRenderImagesPending = true;
    //=========This code for "Flag in-flight image during render pass"=========
    if (!entry.loaded && !entry.failed && typeof onImageLoad === "function" && !entry.callbacks.includes(onImageLoad)) {
      entry.callbacks.push(onImageLoad);
    }
    return entry.loaded ? entry.image : null;
  }

  async function loadGameInlineIcons(gameId) {
    const loadId = ++dgaIconLoadId;
    dgaInlineIconsMap = new Map(dgaDefaultInlineIcons);
    dgaCanvasCache.clear();
    if (!gameId || !window.DGA_Supabase || window.DGA_Supabase.isOfflineDemo()) return;
    const client = window.DGA_Supabase.getClient();
    if (!client) return;
    try {
      const { data, error } = await client.from("dga_inline_icons")
        .select("shortcode, icon_code, image_url").eq("game_id", gameId);
      if (loadId !== dgaIconLoadId) return;
      if (error) throw error;
      for (const icon of data || []) {
        const name = String(icon.icon_code || "").trim().toLowerCase();
        const code = String(icon.shortcode || "[icon:" + name + "]").trim().toLowerCase();
        if (!name) continue;
        const base = dgaDefaultInlineIcons.get(code) || dgaDefaultInlineIcons.get("[" + name + "]");
        const registered = { symbol: base?.symbol || name.toUpperCase(), imageUrl: icon.image_url };
        if (base) {
          for (const [alias, definition] of dgaDefaultInlineIcons) {
            if (definition === base) dgaInlineIconsMap.set(alias, registered);
          }
        }
        dgaInlineIconsMap.set(code, registered);
        dgaInlineIconsMap.set("[" + name + "]", registered);
      }
      dgaCanvasCache.clear();
    } catch (error) {
      console.warn("[DGA_CardRenderer] Inline icons unavailable:", error);
    }
  }

  //=========This code for "Surgical Template Frame, Inline Icons and RTL/LTR Text Zones"=========
  function drawBaseTemplateFrame(ctx, w, h, elementRow, templateRow) {
    ctx.fillStyle = "#1d2430";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "#d4a359";
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.fillStyle = "#2b3547";
    ctx.fillRect(20, 56, w - 40, Math.round(h * 0.42));

    ctx.strokeStyle = "#4d5d7a";
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 56, w - 40, Math.round(h * 0.42));

    const payload = elementRow.payload_data || {};
    if (payload.cost !== undefined) {
      ctx.fillStyle = "#d4a359";
      ctx.beginPath();
      ctx.arc(36, 34, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#12151a";
      ctx.font = "bold 20px Segoe UI";
      ctx.textAlign = "center";
      ctx.fillText(String(payload.cost), 36, 41);
    }
  }

  function drawBilingualTextZones(ctx, w, h, elementRow, lang, safeBody, inlineIcons) {
    const payload = elementRow.payload_data || {};
    const isAr = lang === "ar";

    const rawTitle = isAr
      ? (payload.title_ar || payload.title_en || elementRow.element_id)
      : (payload.title_en || elementRow.element_id);

    ctx.direction = isAr ? "rtl" : "ltr";
    ctx.textAlign = isAr ? "right" : "left";

    ctx.fillStyle = "#f5f7fa";
    ctx.font = "bold 20px Segoe UI";
    const titleX = isAr ? w - 24 : 66;
    ctx.fillText(rawTitle, titleX, 40);

    ctx.fillStyle = "#141821";
    ctx.fillRect(20, Math.round(h * 0.58), w - 40, Math.round(h * 0.35));

    ctx.strokeStyle = "#39465e";
    ctx.lineWidth = 2;
    ctx.strokeRect(20, Math.round(h * 0.58), w - 40, Math.round(h * 0.35));

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "15px Segoe UI";
    const textX = isAr ? w - 30 : 30;
    wrapCanvasText(ctx, safeBody, textX, Math.round(h * 0.65), w - 60, 22, inlineIcons);
  }

  //=========This code for "Resolve inline icons from game storage"=========
  function inlineIconCandidates(code, gameId) {
    const match=code.match(/^\[icon:([a-z0-9_-]+)\]$/i) || code.match(/^:([a-z0-9_-]+):$/i),slug=match?.[1]?.toLowerCase(),icon=dgaInlineIconsMap.get(code.toLowerCase()) || (slug && (dgaInlineIconsMap.get("[icon:"+slug+"]") || dgaInlineIconsMap.get("["+slug+"]"))),urls=icon?.imageUrl?[icon.imageUrl]:[];
    const storage=gameId && match && window.DGA_Supabase?.getClient?.()?.storage?.from("dga_assets");
    if(storage){const base="dga_games/"+gameId+"/icons/",slug=match[1];for(const name of [slug,gameId+"_asset_"+slug,gameId+"_"+slug])urls.push(storage.getPublicUrl(base+name+".png").data.publicUrl);}
    return [...new Set(urls)];
  }
  function resolveInlineIcons(text, onImageLoad, gameId) {
    const icons=new Map();
    for(const [code] of String(text || "").matchAll(/\[[^\]\r\n]+\]|:[a-z0-9_-]+:/gi)){
      if(icons.has(code))continue;const slug=code.match(/^:([a-z0-9_-]+):$/i)?.[1]?.toLowerCase(),icon=dgaInlineIconsMap.get(code.toLowerCase()) || (slug && (dgaInlineIconsMap.get("[icon:"+slug+"]") || dgaInlineIconsMap.get("["+slug+"]")));
      //=========This code for "Resolve inline icons with in-flight placeholder and cache protection"=========
      let iconResolved = false;
      for (const url of inlineIconCandidates(code, gameId)) {
        const image = getArtwork(url, onImageLoad);
        if (image) {
          icons.set(code, image);
          iconResolved = true;
          break;
        }
        const entry = dgaImageObjectCache.get(url);
        if (entry && !entry.failed) {
          dgaCurrentRenderImagesPending = true;
          icons.set(code, (icon && !icon.imageUrl) ? icon.symbol : " ");
          iconResolved = true;
          break;
        }
      }
      if (!iconResolved) icons.set(code, icon?.symbol || code);
      //=========This code for "Resolve inline icons with in-flight placeholder and cache protection"=========

    }
    return icons;
  }

  //=========This code for "Resolve inline icons from game storage"=========
  //=========This code for "Draw text decoration on wrapped lines"=========
  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, inlineIcons, configuredIconSize, decoration) {

    //=========This code for "Scale inline icons with text"=========
    const iconSize = configuredIconSize || 15, iconGap = 0;
    //=========This code for "Scale inline icons with text"=========
    const isRtl = ctx.direction === "rtl" || ctx.direction !== "ltr" && ctx.textAlign === "right", lineAlign=ctx.textAlign;
    const numLineHeight = Number(lineHeight) > 0 ? Number(lineHeight) : (configuredIconSize ? configuredIconSize * 1.25 : 20);
    let line = [];
    let currY = y;

    function textRuns(parts) {
      const runs = [];
      for (const part of parts) {
        if (typeof part === "string" && typeof runs[runs.length - 1] === "string") {
          runs[runs.length - 1] += part;
        } else {
          runs.push(part);
        }
      }
      return runs;
    }

    //=========This code for "Measure inline icons at their natural aspect ratio"=========
    function iconWidth(image) {
      const ratio=image?.naturalWidth>0 && image?.naturalHeight>0?Math.max(0.4,Math.min(2.5,image.naturalWidth/image.naturalHeight)):1;
      return Math.round(iconSize*ratio);
    }
    function widthOf(run) {
      return typeof run === "string" ? ctx.measureText(run).width : iconWidth(run) + iconGap;
    }
    //=========This code for "Measure inline icons at their natural aspect ratio"=========

    function drawLine(runs) {
      //=========This code for "Measure and draw inline icon runs consistently"=========
      const lineWidth=runs.reduce((sum,run)=>sum+widthOf(run),0),lineLeft=lineAlign==="center"?x-lineWidth/2:lineAlign==="right" || lineAlign==="end" && !isRtl || lineAlign==="start" && isRtl?x-lineWidth:x;
      const strokeWidth=decoration && Number(decoration.text_stroke_width)>0?Number(decoration.text_stroke_width):0;
      const strokeColor=decoration && strokeWidth>0 && decoration.text_stroke_color?decoration.text_stroke_color:null;
      let cursor=isRtl?lineLeft+lineWidth:lineLeft,left=lineLeft,right=lineLeft+lineWidth;
      ctx.save();ctx.textAlign=isRtl?"right":"left";
      for(const run of runs){if(typeof run==="string"){if(strokeWidth>0 && strokeColor){ctx.save();ctx.strokeStyle=strokeColor;ctx.lineWidth=strokeWidth*2;ctx.lineJoin="round";ctx.miterLimit=2;ctx.strokeText(run,cursor,currY);ctx.restore();}ctx.fillText(run,cursor,currY);cursor+=(isRtl?-1:1)*widthOf(run);}else{const width=iconWidth(run);if(isRtl){cursor-=width;ctx.drawImage(run,cursor,currY-iconSize+2,width,iconSize);cursor-=iconGap;}else{ctx.drawImage(run,cursor,currY-iconSize+2,width,iconSize);cursor+=width+iconGap;}}}
      ctx.restore();
      //=========This code for "Measure and draw inline icon runs consistently"=========
      if(decoration && Number.isFinite(left) && right>left){const size=Number(decoration.font_size)||15;ctx.save();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=Math.max(1,Math.round(size*.07));[[decoration.text_underline,currY+size*.12],[decoration.text_overline,currY-size*.85],[decoration.text_strike,currY-size*.3]].forEach(([enabled,pos])=>{if(enabled){ctx.beginPath();ctx.moveTo(left,pos);ctx.lineTo(right,pos);ctx.stroke();}});ctx.restore();}
    }

    const paragraphs = String(text).split(/\r?\n/);
    paragraphs.forEach((paragraph, pIdx) => {
      const words = paragraph.split(" ");
      let line = [];
      for (let n = 0; n < words.length; n++) {
      //=========This code for "Preserve spaces around inline icon tokens"=========
      const word = words[n].split(/(\[[^\]\r\n]+\]|:[a-z0-9_-]+:)/gi).map((part) => inlineIcons.get(part) || part);
      const testLine = textRuns([...line, ...(line.length?[" "]:[]), ...word]);
      //=========This code for "Preserve spaces around inline icon tokens"=========
      const width = testLine.reduce((sum, run) => sum + widthOf(run), 0);
      if (width > maxWidth && n > 0) {
        drawLine(line);
        line = textRuns(word);
        currY += numLineHeight;
      } else {
        line = testLine;
      }
    }
      drawLine(line);
      if (pIdx < paragraphs.length - 1) {
        currY += numLineHeight;
      }
    });
  }
  //=========This code for "Draw text decoration on wrapped lines"=========

  //=========This code for "Permanent Campaign Stickers Overlay and Interactive Sub-Zones"=========
  function drawCampaignStickersOverlay(ctx, w, h, stickersList) {
    if (!Array.isArray(stickersList) || stickersList.length === 0) return;
    stickersList.forEach(function (sticker, idx) {
      const sy = 70 + idx * 28;
      ctx.fillStyle = "#3ce682";
      ctx.fillRect(w - 95, sy, 75, 22);
      ctx.fillStyle = "#111";
      ctx.font = "bold 12px Segoe UI";
      ctx.textAlign = "center";
      ctx.fillText(sticker.label || "+1 ENHANCE", w - 57, sy + 15);
    });
  }

  //=========This code for "Animated layered HD card inspection"=========
  function openCardInspectModal(elementRow, templateRow, onSubZoneAction, inspectOptions) {
    //=========This code for "Resolve cached template for inspection"=========
    if (!templateRow && elementRow?.template_id) templateRow = dgaTemplatesMap.get(elementRow.template_id) || null;
    //=========This code for "Resolve cached template for inspection"=========
    const modal = document.getElementById("dga_card_inspect_modal");
    const slot = document.getElementById("dga_card_inspect_canvas_slot");
    const subzonesBox = document.getElementById("dga_card_inspect_subzones");
    if (!modal || !slot || !subzonesBox) return;

    const options = inspectOptions || {};
    const face = options.face === "back" ? "back" : "front";
    const config = templateRow?.layer_stack_config || {};
    const back = face === "back" ? config.back_template : null;
    //=========This code for "Inspect merged element and template stack"=========
    const inspectBase = back && !back.mirror_front ? back : face==="back" && !back ? {} : config;
    const stack = {...inspectBase,layers:getMergedStackLayers(inspectBase,elementRow,face)};
    //=========This code for "Inspect merged element and template stack"=========
    //=========This code for "Mount flat inspection layers in order"=========
    const layers = Array.isArray(stack.layers) ? stack.layers : [];
    //=========This code for "Suppress repeated source layers in inspection"=========
    const repeatedGroups=new Set(layers.filter(layer=>layer?.type==="icon_array" && layer.visible!==false && layer.repeat_mode==="group" && layer.source_group_id).map(layer=>layer.source_group_id));
    //=========This code for "Suppress repeated source layers in inspection"=========
    //=========This code for "Mount flat inspection layers in order"=========
    //=========This code for "Detect animated image layers and text zones"=========
    const inspectZones = legacyZones(stack, back && !back.mirror_front ? stack.text_zones : (stack.text_zones || templateRow?.text_zones_config));
    const zoneEntries = Array.isArray(inspectZones) ? inspectZones.map((zone, index) => [String(index), zone]) : Object.entries(inspectZones || {});
    const isAnimated = (item) => !!(item && ((typeof item.animation === "string" && item.animation.trim() && item.animation.trim() !== "none") || (Array.isArray(item.anim_tracks) && item.anim_tracks.some((t) => t && typeof t.animation === "string" && t.animation.trim() && t.animation.trim() !== "none"))));
    //=========This code for "Include live effects in layered inspection"=========
    //=========This code for "Animate custom layers on every component face"=========
    const animated = layers.some((layer)=>layer?.visible!==false && (isAnimated(layer) || layer?.type === "weather" || layer?.type === "light")) || zoneEntries.some(([, zone]) => zone?.visible!==false && isAnimated(zone));
    //=========This code for "Animate custom layers on every component face"=========
    //=========This code for "Include live effects in layered inspection"=========
    //=========This code for "Detect animated image layers and text zones"=========
    let updateImage;
    if (animated) {
      const w = templateRow?.canvas_width || 300;
      const h = templateRow?.canvas_height || 420;
      const stage = document.createElement("div");
      stage.className = "dga_inspect_layer_stage";
      stage.style.cssText = "position:relative;height:min(62vh, " + (90 * h / w) + "vw);aspect-ratio:" + w + " / " + h + ";overflow:hidden;border-radius:10px;isolation:isolate;";
      //=========This code for "Inspection card drop shadow"=========
      if(stack.shadow_blur || stack.shadow_offset_x || stack.shadow_offset_y){const scale=Math.min(window.innerHeight*.62/h,window.innerWidth*.9/w);stage.style.filter=`drop-shadow(${(Number(stack.shadow_offset_x)||0)*scale}px ${(Number(stack.shadow_offset_y)||0)*scale}px ${(Number(stack.shadow_blur)||0)*scale}px ${stack.shadow_color || "rgba(0,0,0,.65)"})`;}
      //=========This code for "Inspection card drop shadow"=========
      stage.style.background = resolveCardToken(stack.base_color, elementRow, "transparent") || "transparent";
      //=========This code for "Standalone and static back inspection backdrop"=========
      const standaloneBackdrop=face==="back" && !back ? templateRow?.back_image_url : !templateRow ? elementRow.primary_art_url : null;if(standaloneBackdrop){const image=document.createElement("img");image.alt="";image.style.cssText="position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none";image.src=standaloneBackdrop;stage.appendChild(image);}
      //=========This code for "Standalone and static back inspection backdrop"=========
      //=========This code for "Render base pattern in animated inspection"=========
      if(stack.base_pattern && stack.base_pattern!=="none"){const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;canvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;";window.DGA_FXEngine?.renderPattern?.(canvas.getContext("2d"),w,h,stack.base_pattern,stack.base_pattern_config || {});stage.appendChild(canvas);}
      //=========This code for "Render base pattern in animated inspection"=========
      //=========This code for "Full-bleed inspection background image"=========
      if (stack.base_image_url) {
        const background = document.createElement("img");
        background.alt = ""; background.draggable = false;
        background.style.cssText = "position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:fill;pointer-events:none;";
        background.src = stack.base_image_url; stage.appendChild(background);
      }
      //=========This code for "Full-bleed inspection background image"=========
      if (stack.shape === "circle") stage.style.clipPath = "circle(50% at 50% 50%)";
      else if (stack.shape === "hex") stage.style.clipPath = "polygon(50% 0%, 93.301% 25%, 93.301% 75%, 50% 100%, 6.699% 75%, 6.699% 25%)";
      //=========This code for "Match polygon inspection clipping to canvas"=========
      else if (stack.shape === "polygon") {
        const sides = Math.max(3, Math.min(24, parseInt(stack.sides, 10) || 6));
        const start = ((parseFloat(stack.shape_angle) || 0) - 90) * Math.PI / 180;
        const radius = Math.min(w, h) / 2;
        const points = Array.from({ length: sides }, (_, i) => {
          const angle = start + i * Math.PI * 2 / sides;
          return ((w / 2 + Math.cos(angle) * radius) / w * 100) + "% " + ((h / 2 + Math.sin(angle) * radius) / h * 100) + "%";
        });
        stage.style.clipPath = "polygon(" + points.join(", ") + ")";
      }
      //=========This code for "Match polygon inspection clipping to canvas"=========
      else if (stack.shape === "rounded_rect") stage.style.borderRadius = ((stack.border_radius || 16) / w * 100) + "% / " + ((stack.border_radius || 16) / h * 100) + "%";
      //=========This code for "Ordered inspection text and visibility"=========
      const orderedTextCanvases=[];
      //=========This code for "Track icon array inspection canvases"=========
      const iconArrayCanvases=[];
      //=========This code for "Track grunge inspection canvases"=========
      const grungeCanvases=[];
      //=========This code for "Track grunge inspection canvases"=========
      //=========This code for "Track icon array inspection canvases"=========
      layers.forEach(function (layer) {
        if (!layer || layer.visible === false) return;
        //=========This code for "Exclude socket guides from inspect artwork"=========
        if (layer.type === "socket") return;
        //=========This code for "Exclude socket guides from inspect artwork"=========
        //=========This code for "Skip group sources in layered inspection"=========
        if(layer.group_id && repeatedGroups.has(layer.group_id))return;
        //=========This code for "Skip group sources in layered inspection"=========
        //=========This code for "Mount grunge strokes at inspection layer order"=========
        if(layer.type==="grunge"){const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;canvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;";canvas.style.mixBlendMode=layer.blend_mode && layer.blend_mode!=="source-over"?layer.blend_mode:"normal";stage.appendChild(canvas);grungeCanvases.push({layer,canvas});return;}
        //=========This code for "Mount grunge strokes at inspection layer order"=========
        //=========This code for "Animated inspection pattern shape layers"=========
        if(layer.type==="pattern"){
          const lw=Math.max(1,Number(layer.width)||w),lh=Math.max(1,Number(layer.height)||h),canvas=document.createElement("canvas");canvas.width=lw;canvas.height=lh;canvas.style.cssText="width:100%;height:100%;display:block;pointer-events:none;";drawPatternShapeLayer(canvas.getContext("2d"),lw,lh,{...layer,x:0,y:0,width:lw,height:lh,rotation:0,opacity:1,blend_mode:"source-over"});
          const wrap=document.createElement("div");wrap.style.cssText="position:absolute;pointer-events:none;";wrap.style.left=(Number(layer.x)||0)/w*100+"%";wrap.style.top=(Number(layer.y)||0)/h*100+"%";wrap.style.width=lw/w*100+"%";wrap.style.height=lh/h*100+"%";wrap.style.transform="rotate("+(Number(layer.rotation)||0)+"deg)";wrap.style.opacity=typeof layer.opacity==="number"?Math.max(0,Math.min(1,layer.opacity)):1;wrap.style.mixBlendMode=layer.blend_mode && layer.blend_mode!=="source-over"?layer.blend_mode:"normal";
          //=========This code for "Preserve pattern shadow outside inspection canvas"=========
          if(layer.shadow_blur || layer.shadow_offset_x || layer.shadow_offset_y){const scale=Math.min(window.innerHeight*.62/h,window.innerWidth*.9/w);wrap.style.filter=`drop-shadow(${(Number(layer.shadow_offset_x)||0)*scale}px ${(Number(layer.shadow_offset_y)||0)*scale}px ${(Number(layer.shadow_blur)||0)*scale}px ${layer.shadow_color || "rgba(0,0,0,.65)"})`;}
          //=========This code for "Preserve pattern shadow outside inspection canvas"=========
          const fi=Math.max(0,Math.min(50,Number(layer.anim_fade_in)||0)),fo=Math.max(0,Math.min(50,Number(layer.anim_fade_out)||0));if(fi || fo){wrap.className="dga_inspect_fade_envelope";const name="dgaInspectEnvelope"+(++dgaInspectAnimationSequence),style=document.createElement("style");style.textContent="@keyframes "+name+"{0%{opacity:"+(fi?0:1)+";}"+(fi?fi+"%{opacity:1;}":"")+(fo?(100-fo)+"%{opacity:1;}":"")+"100%{opacity:"+(fo?0:1)+";}}";stage.appendChild(style);wrap.style.animationName=name;}
          Object.entries({anim_duration:"--dga-anim-duration",anim_delay:"--dga-anim-delay",anim_ease:"--dga-anim-ease",anim_dir:"--dga-anim-dir",anim_iter:"--dga-anim-iter",anim_amp:"--dga-anim-amp"}).forEach(([key,variable])=>{if(layer[key]==null || layer[key]==="")return;const val=typeof layer[key]==="number" && (key==="anim_duration" || key==="anim_delay")?layer[key]+"s":String(layer[key]);canvas.style.setProperty(variable,val);wrap.style.setProperty(variable,val);});if(dgaCustomAnimationsMap.has(layer.animation))canvas.classList.add("dga_inspect_animated","dga_inspect_anim_"+layer.animation);applyLayerAnimParams(canvas,layer);wrap.appendChild(canvas);stage.appendChild(wrap);return;
        }
        //=========This code for "Animated inspection pattern shape layers"=========
        //=========This code for "Mount icon array at its inspection Z order"=========
        //=========This code for "Apply icon array inspection animation and blend"=========
        if(layer.type==="icon_array"){const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;canvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;";canvas.style.mixBlendMode=layer.blend_mode && layer.blend_mode!=="source-over"?layer.blend_mode:"normal";Object.entries({anim_duration:"--dga-anim-duration",anim_delay:"--dga-anim-delay",anim_ease:"--dga-anim-ease",anim_dir:"--dga-anim-dir",anim_iter:"--dga-anim-iter",anim_amp:"--dga-anim-amp"}).forEach(([key,variable])=>{if(layer[key]!=null && layer[key]!=="")canvas.style.setProperty(variable,typeof layer[key]==="number" && (key==="anim_duration" || key==="anim_delay")?layer[key]+"s":String(layer[key]));});if(dgaCustomAnimationsMap.has(layer.animation))canvas.classList.add("dga_inspect_animated","dga_inspect_anim_"+layer.animation);applyLayerAnimParams(canvas,layer);stage.appendChild(canvas);iconArrayCanvases.push({layer,canvas});return;}
        //=========This code for "Apply icon array inspection animation and blend"=========
        //=========This code for "Mount icon array at its inspection Z order"=========
        if(layer.type==="text"){
          const textCanvas=document.createElement("canvas");textCanvas.width=w;textCanvas.height=h;textCanvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;";
          //=========This code for "Apply text inspection blend overrides"=========
          textCanvas.style.mixBlendMode=layer.blend_mode && layer.blend_mode!=="source-over"?layer.blend_mode:"normal";
          //=========This code for "Apply text inspection blend overrides"=========
          textCanvas.style.transformOrigin=((layer.x ?? 0)/w*100)+"% "+((layer.y ?? (layer.font_size || 15))/h*100)+"%";
          textCanvas.style.setProperty("--dga-anim-amp",String(layer.anim_amp ?? 1));
          const fadeIn=Math.max(0,Math.min(50,Number(layer.anim_fade_in)||0)),fadeOut=Math.max(0,Math.min(50,Number(layer.anim_fade_out)||0)),envelope=fadeIn || fadeOut?document.createElement("div"):null;
          if(envelope){envelope.className="dga_inspect_fade_envelope";envelope.style.cssText="position:absolute;inset:0;pointer-events:none";const name="dgaInspectEnvelope"+(++dgaInspectAnimationSequence),style=document.createElement("style");style.textContent="@keyframes "+name+" { 0% {opacity:"+(fadeIn?0:1)+";} "+(fadeIn?fadeIn+"% {opacity:1;} ":"")+(fadeOut?(100-fadeOut)+"% {opacity:1;} ":"")+"100% {opacity:"+(fadeOut?0:1)+";} }";stage.appendChild(style);envelope.style.animationName=name;}
          Object.entries({anim_duration:"--dga-anim-duration",anim_delay:"--dga-anim-delay",anim_ease:"--dga-anim-ease",anim_dir:"--dga-anim-dir",anim_iter:"--dga-anim-iter"}).forEach(([key,variable])=>{if(layer[key]==null || layer[key]==="")return;const val=typeof layer[key]==="number" && (key==="anim_duration" || key==="anim_delay")?layer[key]+"s":String(layer[key]);textCanvas.style.setProperty(variable,val);if(envelope)envelope.style.setProperty(variable,val);});
          const textTracks = Array.isArray(layer.anim_tracks) && layer.anim_tracks.length ? layer.anim_tracks : (layer.animation ? [layer] : []);
          const renderedText = window.DGA_Animations && textTracks.length ? window.DGA_Animations.buildCompoundAnimNodes(textCanvas, textTracks) : (dgaCustomAnimationsMap.has(layer.animation) ? (textCanvas.classList.add("dga_inspect_animated","dga_inspect_anim_"+layer.animation), applyLayerAnimParams(textCanvas,layer), textCanvas) : textCanvas);
          if(envelope){envelope.appendChild(renderedText);stage.appendChild(envelope);}else stage.appendChild(renderedText);
          orderedTextCanvases.push({layer,canvas:textCanvas});return;
        }
        //=========This code for "Live effects in inspection layer order"=========
        if (layer.type === "weather" || layer.type === "light") {
        //=========This code for "Resolve @token colors on static weather and light layers"=========
          //=========This code for "Resolve @token colors on live weather and light layers"=========
          const resolvedFxLayer = {
            ...layer,
            ...(typeof layer.color === "string" && layer.color.trim().startsWith("@") ? { color: resolveCardToken(layer.color, elementRow, "#ff0000") } : {}),
            ...(typeof layer.secondary_color === "string" && layer.secondary_color.trim().startsWith("@") ? { secondary_color: resolveCardToken(layer.secondary_color, elementRow, "#ffffff") } : {})
          };
          window.DGA_FXEngine?.mountLiveCanvas?.(stage, w, h, resolvedFxLayer);
          //=========This code for "Resolve @token colors on live weather and light layers"=========
          return;
        }
        //=========This code for "Live effects in inspection layer order"=========
        //=========This code for "Inspect dynamic image slots"=========
        const url = resolveLayerImageUrl(layer, elementRow);
        //=========This code for "Inspect dynamic image slots"=========
        //=========This code for "Inspect image boxes without artwork"=========
        if (!url && !layer.bg_color && !(layer.border_width>0 && layer.border_color)) return;
        //=========This code for "Inspect image boxes without artwork"=========
        //=========This code for "Render cropped animated inspection artwork"=========
        const crop=layer.crop,cropped=!!(crop && Number(crop.sw)>0 && Number(crop.sh)>0),image=document.createElement(cropped?"canvas":"img");
        if(!cropped)image.alt = "";
        image.draggable = false;
        image.style.cssText = "position:absolute;max-width:none;pointer-events:none;";image.style.objectFit=layer.image_fit==="stretch"?"fill":layer.image_fit==="cover"?"cover":"contain";
        //=========This code for "Layer animation timing and fade envelope"=========
        const fadeIn = Math.max(0, Math.min(50, Number(layer.anim_fade_in) || 0));
        const fadeOut = Math.max(0, Math.min(50, Number(layer.anim_fade_out) || 0));
        //=========This code for "Inspection image rotation and shadow wrapper"=========
        //=========This code for "Inspection image box wrapper"=========
        const envelope = document.createElement("div");
        //=========This code for "Inspection image box wrapper"=========
        //=========This code for "Inspection image rotation and shadow wrapper"=========
        const positioned = envelope || image;
        if (envelope) {
          envelope.className = fadeIn || fadeOut ? "dga_inspect_fade_envelope" : "";
          envelope.style.position = "absolute";
          envelope.style.pointerEvents = "none";
          image.style.left = "0"; image.style.top = "0"; image.style.width = "100%"; image.style.height = "100%";
          if (fadeIn || fadeOut) {
          const name = "dgaInspectEnvelope" + (++dgaInspectAnimationSequence);
          const style = document.createElement("style");
          style.textContent = "@keyframes " + name + " { 0% { opacity: " + (fadeIn ? 0 : 1) + "; } " +
            (fadeIn ? fadeIn + "% { opacity: 1; } " : "") +
            (fadeOut ? (100 - fadeOut) + "% { opacity: 1; } " : "") + "100% { opacity: " + (fadeOut ? 0 : 1) + "; } }";
          stage.appendChild(style);
          envelope.style.animationName = name;
          }
        }
        positioned.style.left = (layer.x ?? 0) / w * 100 + "%";
        positioned.style.top = (layer.y ?? 0) / h * 100 + "%";
        positioned.style.width = (layer.width ?? w) / w * 100 + "%";
        positioned.style.height = (layer.height ?? h) / h * 100 + "%";
        //=========This code for "Apply inspection rotation and shadows"=========
        if(envelope){
          envelope.style.transform="rotate("+(Number(layer.rotation)||0)+"deg)";
          const scale=Math.min(window.innerHeight*.62/h,window.innerWidth*.9/w),ox=(Number(layer.shadow_offset_x)||0)*scale,oy=(Number(layer.shadow_offset_y)||0)*scale,blur=(Number(layer.shadow_blur)||0)*scale;
          if(ox || oy || blur)envelope.style.filter=`drop-shadow(${ox}px ${oy}px ${blur}px ${layer.shadow_color || "rgba(0,0,0,.65)"})`;
          const ix=(Number(layer.inner_shadow_offset_x)||0)*scale,iy=(Number(layer.inner_shadow_offset_y)||0)*scale,ib=(Number(layer.inner_shadow_blur)||0)*scale;
          if(ix || iy || ib){const inset=document.createElement("span");inset.style.cssText="position:absolute;inset:0;pointer-events:none;";inset.style.boxShadow=`inset ${ix}px ${iy}px ${ib}px ${layer.inner_shadow_color || "rgba(0,0,0,.75)"}`;envelope.appendChild(inset);}
        }
        //=========This code for "Apply inspection rotation and shadows"=========
        const timing = { anim_duration: "--dga-anim-duration", anim_delay: "--dga-anim-delay", anim_ease: "--dga-anim-ease", anim_dir: "--dga-anim-dir", anim_iter: "--dga-anim-iter" };
        Object.entries(timing).forEach(function ([key, variable]) {
          if (layer[key] == null || layer[key] === "") return;
          const value = typeof layer[key] === "number" && (key === "anim_duration" || key === "anim_delay") ? layer[key] + "s" : String(layer[key]);
          image.style.setProperty(variable, value);
          if (envelope) envelope.style.setProperty(variable, value);
        });
        image.style.opacity = typeof layer.opacity === "number" ? Math.max(0, Math.min(1, layer.opacity)) : 1;
        image.style.setProperty("--dga-inspect-opacity", image.style.opacity);
        image.style.setProperty("--dga-inspect-pulse-opacity", String(Number(image.style.opacity) * 0.7));
        image.style.mixBlendMode = layer.blend_mode && layer.blend_mode !== "source-over" ? layer.blend_mode : "normal";
        //=========This code for "Image layer animation intensity"=========
        image.style.setProperty("--dga-anim-amp", String(layer.anim_amp ?? 1));
        //=========This code for "Image layer animation intensity"=========
        const layerTracks = Array.isArray(layer.anim_tracks) && layer.anim_tracks.length ? layer.anim_tracks : (layer.animation ? [layer] : []);
        const renderedImage = window.DGA_Animations && (layerTracks.length || layer.anim_timeline?.enabled) ? window.DGA_Animations.buildCompoundAnimNodes(image, layerTracks, layer.anim_timeline, layer) : (dgaCustomAnimationsMap.has(layer.animation) ? (image.classList.add("dga_inspect_animated", "dga_inspect_anim_" + layer.animation), applyLayerAnimParams(image, layer), image) : image);
        //=========This code for "Avoid empty inspection artwork requests"=========
        if(cropped){const cropScale=Math.min(1,2048/Math.max(Number(crop.sw),Number(crop.sh)));image.width=Math.max(1,Math.round(Number(crop.sw)*cropScale));image.height=Math.max(1,Math.round(Number(crop.sh)*cropScale));const paintCrop=()=>{const source=getArtwork(url);if(source){const c=image.getContext("2d");c.clearRect(0,0,image.width,image.height);c.drawImage(source,Number(crop.sx)||0,Number(crop.sy)||0,Number(crop.sw),Number(crop.sh),0,0,image.width,image.height);}};if(getArtwork(url,paintCrop))paintCrop();}else if(url)image.src=url;
        //=========This code for "Avoid empty inspection artwork requests"=========
        //=========This code for "Render cropped animated inspection artwork"=========
        //=========This code for "Inspection image fill rounded clip and border"=========
        if (envelope) { const frameClip=document.createElement("span"),frameMotion=document.createElement("span"),iw=Number(layer.width)||w,ih=Number(layer.height)||h;frameClip.style.cssText="position:absolute;inset:0;overflow:visible;pointer-events:none;";frameMotion.style.cssText="position:absolute;inset:0;pointer-events:none;";frameMotion.style.transform="translate("+((Number(layer.offset_x)||0)/iw*100)+"%,"+((Number(layer.offset_y)||0)/ih*100)+"%) scale("+(Number(layer.scale)>0?Number(layer.scale):1)+")";frameClip.appendChild(frameMotion);frameMotion.appendChild(renderedImage);envelope.prepend(frameClip);if(layer.bg_color || layer.bg_radius || layer.border_width && layer.border_color){const scale=Math.min(window.innerHeight*.62/h,window.innerWidth*.9/w),pad=Math.max(0,Number(layer.bg_padding)||0)*scale,radius=Math.max(0,Number(layer.bg_radius)||0)*scale,border=Math.max(0,Number(layer.border_width)||0)*scale,box=document.createElement("span");box.style.cssText="position:absolute;pointer-events:none;box-sizing:border-box;";box.style.inset=(-pad)+"px";box.style.borderRadius=radius+"px";box.style.background=layer.bg_color || "transparent";box.style.border=border && layer.border_color?border+"px solid "+layer.border_color:"";box.style.opacity=typeof layer.opacity==="number"?String(Math.max(0,Math.min(1,layer.opacity))):"1";frameClip.style.borderRadius=Math.max(0,radius-pad)+"px";envelope.insertBefore(box,frameClip);}stage.appendChild(envelope); }
        //=========This code for "Inspection image fill rounded clip and border"=========
        else stage.appendChild(renderedImage);
        //=========This code for "Layer animation timing and fade envelope"=========
      });
      //=========This code for "Ordered inspection text and visibility"=========
      //=========This code for "Animated text zone overlays with timing and fades"=========
      const animatedZoneCanvases = [];
      zoneEntries.filter(([, zone]) => isAnimated(zone)).forEach(function ([key, zone]) {
        const zoneCanvas = document.createElement("canvas");
        zoneCanvas.width = w; zoneCanvas.height = h;
        zoneCanvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;";
        zoneCanvas.style.transformOrigin = ((zone.x ?? 0) / w * 100) + "% " + ((zone.y ?? (zone.font_size || 15)) / h * 100) + "%";
        //=========This code for "Text zone animation intensity"=========
        zoneCanvas.style.setProperty("--dga-anim-amp", String(zone.anim_amp ?? 1));
        //=========This code for "Text zone animation intensity"=========
        const fadeIn = Math.max(0, Math.min(50, Number(zone.anim_fade_in) || 0));
        const fadeOut = Math.max(0, Math.min(50, Number(zone.anim_fade_out) || 0));
        const envelope = fadeIn || fadeOut ? document.createElement("div") : null;
        if (envelope) {
          envelope.className = "dga_inspect_fade_envelope";
          envelope.style.cssText = "position:absolute;inset:0;pointer-events:none;";
          const name = "dgaInspectEnvelope" + (++dgaInspectAnimationSequence);
          const style = document.createElement("style");
          style.textContent = "@keyframes " + name + " { 0% { opacity: " + (fadeIn ? 0 : 1) + "; } " +
            (fadeIn ? fadeIn + "% { opacity: 1; } " : "") +
            (fadeOut ? (100 - fadeOut) + "% { opacity: 1; } " : "") + "100% { opacity: " + (fadeOut ? 0 : 1) + "; } }";
          stage.appendChild(style); envelope.style.animationName = name;
        }
        const timing = { anim_duration: "--dga-anim-duration", anim_delay: "--dga-anim-delay", anim_ease: "--dga-anim-ease", anim_dir: "--dga-anim-dir", anim_iter: "--dga-anim-iter" };
        Object.entries(timing).forEach(function ([field, variable]) {
          if (zone[field] == null || zone[field] === "") return;
          const setting = typeof zone[field] === "number" && (field === "anim_duration" || field === "anim_delay") ? zone[field] + "s" : String(zone[field]);
          zoneCanvas.style.setProperty(variable, setting);
          if (envelope) envelope.style.setProperty(variable, setting);
        });
        const zoneTracks = Array.isArray(zone.anim_tracks) && zone.anim_tracks.length ? zone.anim_tracks : (zone.animation ? [zone] : []);
        const renderedZone = window.DGA_Animations && (zoneTracks.length || zone.anim_timeline?.enabled)
          ? window.DGA_Animations.buildCompoundAnimNodes(zoneCanvas, zoneTracks, zone.anim_timeline, zone)
          : (dgaCustomAnimationsMap.has(zone.animation) ? (zoneCanvas.classList.add("dga_inspect_animated", "dga_inspect_anim_" + zone.animation), applyLayerAnimParams(zoneCanvas, zone), zoneCanvas) : zoneCanvas);
        if (envelope) { envelope.appendChild(renderedZone); stage.appendChild(envelope); }
        else stage.appendChild(renderedZone);
        animatedZoneCanvases.push({ key: key, zone: zone, canvas: zoneCanvas });
      });
      //=========This code for "Animated text zone overlays with timing and fades"=========
      const overlay = document.createElement("canvas");
      overlay.width = w; overlay.height = h;
      overlay.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;";
      stage.appendChild(overlay);
      slot.replaceChildren(stage);
      updateImage = function () {
        if (slot.firstChild !== stage || modal.classList.contains("dga_hidden")) return;
        const ctx = overlay.getContext("2d");
        ctx.clearRect(0, 0, w, h);
        ctx.save(); traceComponentShape(ctx, w, h, stack); ctx.clip();
        //=========This code for "Respect inspection language override"=========
        const lang = options.lang || (window.DGA_I18n ? window.DGA_I18n.getLanguage() : "en");
        //=========This code for "Respect inspection language override"=========
        //=========This code for "Paint grunge inspection canvases"=========
        grungeCanvases.forEach(({layer,canvas})=>{const c=canvas.getContext("2d");c.clearRect(0,0,w,h);window.DGA_Grunge?.draw(c,{...layer,blend_mode:"source-over"},getArtwork,updateImage);});
        //=========This code for "Paint grunge inspection canvases"=========
        //=========This code for "Paint ordered icon array inspection canvases"=========
        //=========This code for "Draw group arrays in layered inspection"=========
        iconArrayCanvases.forEach(({layer,canvas})=>{const c=canvas.getContext("2d");c.clearRect(0,0,w,h);drawIconArrayLayer(c,w,h,elementRow,layer,options,updateImage,stack,options.lang || (window.DGA_I18n ? window.DGA_I18n.getLanguage() : "en"));});
        //=========This code for "Draw group arrays in layered inspection"=========
        //=========This code for "Paint ordered icon array inspection canvases"=========
        //=========This code for "Paint ordered text at its inspection layer"=========
        orderedTextCanvases.forEach(({layer,canvas})=>{const layerCtx=canvas.getContext("2d");layerCtx.clearRect(0,0,w,h);layerCtx.save();traceComponentShape(layerCtx,w,h,stack);layerCtx.clip();drawConfiguredTextZones(layerCtx,elementRow,{[layer.zone_key || ""]:layer},lang,updateImage);layerCtx.restore();});
        //=========This code for "Paint ordered text at its inspection layer"=========
        //=========This code for "Render static and animated text zones without duplication"=========
        const zones = inspectZones;
        if (zones && Object.keys(zones).length) {
          const staticZones = Array.isArray(zones) ? zones.filter((zone) => !isAnimated(zone)) : Object.fromEntries(zoneEntries.filter(([, zone]) => !isAnimated(zone)));
          drawConfiguredTextZones(ctx, elementRow, staticZones, lang, updateImage);
          animatedZoneCanvases.forEach(function (entry) {
            const zoneCtx = entry.canvas.getContext("2d");
            zoneCtx.clearRect(0, 0, w, h);
            zoneCtx.save(); traceComponentShape(zoneCtx, w, h, stack); zoneCtx.clip();
            const oneZone = Array.isArray(zones) ? [entry.zone] : { [entry.key]: entry.zone };
            drawConfiguredTextZones(zoneCtx, elementRow, oneZone, lang, updateImage);
            zoneCtx.restore();
          });
        }
        //=========This code for "Render static and animated text zones without duplication"=========
        //=========This code for "Keep empty animated templates free of legacy text"=========
        //=========This code for "Keep empty animated templates free of legacy text"=========
        if (!(back && !back.mirror_front)) drawCampaignStickersOverlay(ctx, w, h, options.campaignStickers || []);
        //=========This code for "Inspection card inner shadow"=========
        drawInnerShapeShadow(ctx, w, h, stack);
        //=========This code for "Inspection card inner shadow"=========
        drawComponentBorder(ctx, w, h, stack, elementRow);
        ctx.restore();
      };
      Promise.all([loadFonts(config), loadFonts(stack)]).then(updateImage);
    } else {
      const image = document.createElement("img");
      image.alt = "Card HD";
      image.style.maxHeight = "62vh";
      image.style.borderRadius = "10px";
      slot.replaceChildren(image);
      updateImage = function () {
        if (slot.firstChild === image && !modal.classList.contains("dga_hidden")) {
          //=========This code for "Preserve icon array preview in static inspection"=========
          //=========This code for "Respect static inspection language override"=========
          image.src = renderCardToDataURL(elementRow, templateRow, { resolution: "hd", lang:options.lang, onImageLoad: updateImage, campaignStickers: options.campaignStickers, isPreview:options.isPreview, previewIconUrl:options.previewIconUrl }, face);
          //=========This code for "Respect static inspection language override"=========
          //=========This code for "Preserve icon array preview in static inspection"=========
        }
      };
    }

    //=========This code for "Scrollable HD inspection zoom"=========
    slot.style.cssText += ";overflow:auto;max-width:88vw;max-height:66vh;display:flex;align-items:safe center;justify-content:safe center;padding:8px;";
    let zoomBar=document.getElementById("dga_inspect_zoom_bar");
    if(!zoomBar){zoomBar=document.createElement("div");zoomBar.id="dga_inspect_zoom_bar";zoomBar.style.cssText="display:flex;justify-content:center;align-items:center;gap:6px;margin:4px";zoomBar.innerHTML='<button type="button" class="dga_btn dga_btn_secondary" data-zoom="out" aria-label="Zoom out">🔍−</button><span id="dga_inspect_zoom_pct">100%</span><button type="button" class="dga_btn dga_btn_secondary" data-zoom="in" aria-label="Zoom in">🔍+</button><button type="button" class="dga_btn dga_btn_secondary" data-zoom="reset">Reset</button>';slot.before(zoomBar);}
    let inspectZoom=1;const inspectNode=slot.firstElementChild;
    const applyInspectZoom=()=>{if(!inspectNode || slot.firstElementChild!==inspectNode)return;const w=Number(templateRow?.canvas_width) || inspectNode.naturalWidth || 300,h=Number(templateRow?.canvas_height) || inspectNode.naturalHeight || 420,base=Math.min(window.innerHeight*.62/h,window.innerWidth*.8/w);inspectNode.style.flexShrink="0";inspectNode.style.maxWidth="none";inspectNode.style.maxHeight="none";inspectNode.style.width=(w*base*inspectZoom)+"px";inspectNode.style.height=(h*base*inspectZoom)+"px";document.getElementById("dga_inspect_zoom_pct").textContent=Math.round(inspectZoom*100)+"%";};
    const setInspectZoom=value=>{inspectZoom=Math.max(.5,Math.min(3,value));applyInspectZoom();};
    zoomBar.querySelector('[data-zoom="out"]').onclick=()=>setInspectZoom(inspectZoom-.25);zoomBar.querySelector('[data-zoom="in"]').onclick=()=>setInspectZoom(inspectZoom+.25);zoomBar.querySelector('[data-zoom="reset"]').onclick=()=>setInspectZoom(1);
    slot.onwheel=event=>{event.preventDefault();setInspectZoom(inspectZoom+(event.deltaY<0?.25:-.25));};if(inspectNode?.tagName==="IMG")inspectNode.addEventListener("load",applyInspectZoom);applyInspectZoom();
    //=========This code for "Scrollable HD inspection zoom"=========

    subzonesBox.innerHTML = "";
    //=========This code for "Render runtime and game-provided inspection actions in HD modal"=========
    const runtimeActions = Array.isArray(options.actions) ? options.actions : [];
    const subzones = Array.isArray(elementRow?.payload_data?.clickable_subzones) ? elementRow.payload_data.clickable_subzones : [];

    const lang = options.lang || (window.DGA_I18n ? window.DGA_I18n.getLanguage() : "en");
    const formatActionLabel = (item, isAr) => {
      const base = isAr
        ? (item.label_ar || item.label_en || item.label || item.id || "")
        : (item.label_en || item.label || item.label_ar || item.id || "");
      return (item.icon ? item.icon + " " : "") + base;
    };

    const actionButtons = [];
    runtimeActions.forEach(function (act) {
      if (!act) return;
      const btn = document.createElement("button");
      btn.type = "button";
      const variantClass = act.variant === "danger"
        ? "dga_btn_danger"
        : (act.variant === "secondary" ? "dga_btn_secondary" : "dga_btn_primary");
      btn.className = "dga_btn " + variantClass;
      btn.textContent = formatActionLabel(act, lang === "ar");
      if (act.disabled) btn.disabled = true;
      btn.addEventListener("click", function () {
        closeInspectCard();
        if (typeof act.onClick === "function") {
          act.onClick(elementRow);
        }
      });
      subzonesBox.appendChild(btn);
      actionButtons.push({ btn, item: act, isRuntime: true });
    });

    subzones.forEach(function (sz) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dga_btn dga_btn_primary";
      btn.textContent = lang === "ar" ? (sz.label_ar || sz.label_en) : sz.label_en;
      btn.addEventListener("click", function () {
        closeInspectCard();
        if (typeof onSubZoneAction === "function") {
          onSubZoneAction(sz.id, elementRow);
        }
      });
      subzonesBox.appendChild(btn);
      actionButtons.push({ btn, item: sz, isRuntime: false });
    });

    modal.classList.remove("dga_hidden");
    updateImage();
    dgaRefreshInspectCard = function () {
      updateImage();
      const ar = window.DGA_I18n?.getLanguage() === "ar";
      actionButtons.forEach(({ btn, item, isRuntime }) => {
        btn.textContent = isRuntime
          ? formatActionLabel(item, ar)
          : (ar ? (item.label_ar || item.label_en) : item.label_en);
      });
    };
    //=========This code for "Render runtime and game-provided inspection actions in HD modal"=========
  }
  //=========This code for "Animated layered HD card inspection"=========

  function clearCache() {
    dgaCanvasCache.clear();
    dgaImageObjectCache.clear();
  }

  function closeInspectCard() {
    dgaRefreshInspectCard = null;
    document.getElementById("dga_card_inspect_modal")?.classList.add("dga_hidden");
    document.getElementById("dga_card_inspect_canvas_slot")?.replaceChildren();
    document.getElementById("dga_card_inspect_subzones")?.replaceChildren();
  }

  function initCardInspectBindings() {
    const closeBtn = document.getElementById("dga_btn_close_card_inspect");
    const modal = document.getElementById("dga_card_inspect_modal");
    if (closeBtn && modal) {
      closeBtn.addEventListener("click", closeInspectCard);
    }
  }

  return {
    //=========This code for "Expose pattern shape preview drawing"=========
    drawPatternShapeLayer: drawPatternShapeLayer,
    //=========This code for "Expose pattern shape preview drawing"=========
    initCardInspectBindings: initCardInspectBindings,
    renderCardToDataURL: renderCardToDataURL,
    renderCardBackToDataURL: renderCardBackToDataURL,
    //=========This code for "Expose Async Preload Pipeline"=========
    prepareCardAssets: prepareCardAssets,
    //=========This code for "Expose Async Preload Pipeline"=========
    openCardInspectModal: openCardInspectModal,
    clearCache: clearCache,
    //=========This code for "Expose merged face layers to element studio"=========
    getMergedStackLayers: getMergedStackLayers,
    //=========This code for "Resolve element image framing"=========
    resolveLayerImageUrl: resolveLayerImageUrl,
    getArtwork: getArtwork,
    //=========This code for "Resolve element image framing"=========
    //=========This code for "Expose merged face layers to element studio"=========
    closeInspectCard: closeInspectCard,
    refreshInspectLanguage: () => dgaRefreshInspectCard?.(),
    loadGameInlineIcons: loadGameInlineIcons,
    //=========This code for "Public animation registry and template cache API"=========
    registerCustomAnimation: (animId, label, cssKeyframesText, category, schema) => (window.DGA_Animations ? window.DGA_Animations.registerCustomAnimation(animId, label, cssKeyframesText, category, schema) : registerCustomAnimation(animId, label, cssKeyframesText, category, schema)),
    //=========This code for "Expose animation preset parameters"=========
    getAvailableAnimations: () => window.DGA_Animations ? window.DGA_Animations.getAvailableAnimations() : Array.from(dgaCustomAnimationsMap.values(), item => ({ ...item, schema:(item.schema || []).map(x=>({...x})), defaults:{...(item.defaults || {})} })),
    getAnimationDefinition: id => window.DGA_Animations ? window.DGA_Animations.getAnimationDefinition(id) : ((item => item ? {...item,schema:(item.schema || []).map(x=>({...x})),defaults:{...(item.defaults || {})}} : null)(dgaCustomAnimationsMap.get(id))),
    applyLayerAnimParams: (targetEl, layer) => (window.DGA_Animations ? window.DGA_Animations.applyLayerAnimParams(targetEl, layer) : applyLayerAnimParams(targetEl, layer)),
    buildCompoundAnimNodes: (el, tracks) => (window.DGA_Animations ? window.DGA_Animations.buildCompoundAnimNodes(el, tracks) : el),
    //=========This code for "Expose animation preset parameters"=========
    registerTemplate: registerTemplate,
    getTemplateById: (templateId) => dgaTemplatesMap.get(templateId) || null,
    loadGameTemplates: loadGameTemplates,
    clearGameRendererResources: clearGameRendererResources,
    //=========This code for "Public animation registry and template cache API"=========
    registerInlineIcon: function (code, label) {
      dgaInlineIconsMap.set(code.toLowerCase(), { symbol: String(label) });
      dgaCanvasCache.clear();
    }
  };
})();
