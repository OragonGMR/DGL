//=========This code for "Component Forger UI and game-scoped editing"=========
window.DGA_ComponentForger = (function () {
  "use strict";
  const state = { game: "global", version: 0, templates: [], expansions: [], elements: [], template: null, element: null, face: "front", inspector: null, pickerTarget: null, animationFrame: 0 };
  //=========This code for "Selected overlay and live preview gesture state"=========
  state.selectedOverlay = null;
  //=========This code for "Multiple selected layers and prime anchor"=========
  state.selectedIndices = []; state.primeIndex = null;
  //=========This code for "Multiple selected layers and prime anchor"=========
  state.gestureActive = false;
  state.previewVersion = 0;
  //=========This code for "Selected overlay and live preview gesture state"=========
  //=========This code for "Forger edit history and standard preview emblem"=========
  const forgerHistory = [], forgerRedoStack = [];
  const DGA_STANDARD_TEST_EMBLEM_URL = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><path d="M128 12 216 48 206 157Q190 209 128 242 66 209 50 157L40 48Z" fill="#102536" stroke="#fbbf24" stroke-width="10"/><path d="M128 46 147 99 202 100 158 132 174 187 128 155 82 187 98 132 54 100 109 99Z" fill="#38bdf8" stroke="#fbbf24" stroke-width="7"/></svg>');
  //=========This code for "Reset overlay selection with template history"=========
  //=========This code for "Clear stale layer property controls"=========
  //=========This code for "Preview-only category filtering"=========
  //=========This code for "Keep pattern shapes out of image fallback"=========
  //=========This code for "Prepare flat layer artwork for preview"=========
  function previewTemplate(applyFilters=true) { const t=clone(state.template);[t.layer_stack_config,t.layer_stack_config.back_template].forEach(stack=>{for(const layer of stack?.layers || []){if(!layer)continue;const kind=layer.type==="text"?"text":layer.type==="weather"?"weather":layer.type==="light"?"light":"image";if(applyFilters && $("dga_forger_filter_"+kind)?.checked===false)layer.visible=false;if((!layer.type || layer.type==="image") && ["dynamic_art","primary_art_url","secondary_art_url"].includes(layer.source) && !state.previewSamples?.[layer.element_id]){delete layer.source;layer.url=DGA_STANDARD_TEST_EMBLEM_URL;}else if(kind==="image" && (!layer.type || layer.type==="image") && !layer.source && !layer.url)layer.url=DGA_STANDARD_TEST_EMBLEM_URL;}});return t; }
  //=========This code for "Prepare flat layer artwork for preview"=========
  //=========This code for "Keep pattern shapes out of image fallback"=========
  //=========This code for "Preview-only category filtering"=========
  //=========This code for "Forger edit history and standard preview emblem"=========
  const $ = (id) => document.getElementById(id);
  const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const client = () => window.DGA_Supabase && !window.DGA_Supabase.isOfflineDemo() ? window.DGA_Supabase.getClient() : null;
  const validContext = () => state.game !== "global" && !!client();
  const value = (id) => $(id)?.value ?? "";
  //=========This code for "Safely evaluate numeric field expressions"=========
  const { clearInspector, clearSavedStatus, checkSavedStatus, clearHistory, updateHistoryButtons, recordHistory } = window.DGA_ForgerHistory({ state, $, forgerHistory, forgerRedoStack });
  const { evalNumericExpr, installNumericExpressions } = window.DGA_ForgerNumeric;
  const number = (id, fallback) => evalNumericExpr(value(id), fallback);
  //=========This code for "Safely evaluate numeric field expressions"=========
  const options = (items) => items.map(([v, label]) => `<option value="${escape(v)}">${escape(label)}</option>`).join("");
  const field = (label, id, type = "text", extra = "") => `<label>${label}<input id="${id}" type="${type}" ${extra}></label>`;
  const select = (label, id, items) => `<label>${label}<select id="${id}">${options(items)}</select></label>`;
  const textarea = (label, id, rows = 2) => `<label>${label}<textarea id="${id}" rows="${rows}"></textarea></label>`;
  const button = (id, label, cls = "dga_btn_secondary") => `<button type="button" class="dga_btn ${cls}" id="${id}">${label}</button>`;
  //=========This code for "Preview sample images"=========
  const previewTextPayload = () => { const payload = {}; if (state.previewTextSamples && typeof state.previewTextSamples === "object") { for (const [k, s] of Object.entries(state.previewTextSamples)) { if (!k) continue; if (typeof s === "object" && s !== null) { if (s.en != null && s.en !== "") payload[k + "_en"] = s.en; if (s.ar != null && s.ar !== "") payload[k + "_ar"] = s.ar; const fallback = (s.en != null && s.en !== "") ? s.en : s.ar; if (fallback != null) payload[k] = fallback; } else if (typeof s === "string" && s !== "") { payload[k + "_en"] = s; payload[k + "_ar"] = s; payload[k] = s; } } } return payload; };
  const previewCard = () => ({ element_id: "dga_forger_preview", game_id: state.game, template_id: state.template?.template_id || "preview", version_hash: Date.now(), __dgaPreviewSampleArt:{...(state.previewSamples || {})}, primary_art_url: value("dga_forger_el_primary") || DGA_STANDARD_TEST_EMBLEM_URL, secondary_art_url: value("dga_forger_el_secondary") || DGA_STANDARD_TEST_EMBLEM_URL, payload_data: { title_en: "Example title", title_ar: "عنوان تجريبي", text_en: "Example text", text_ar: "نص تجريبي", cost: 3, ...previewTextPayload() } });
  //=========This code for "Probe image dimensions for proportional sizing"=========
  function probeImageDimensions(url,callback){if(!url)return;function load(cors){const image=new Image();if(cors)image.crossOrigin="anonymous";image.onload=()=>{if(image.naturalWidth>0 && image.naturalHeight>0)callback(image.naturalWidth,image.naturalHeight,image);};image.onerror=()=>{if(cors)load(false);};image.src=url;}load(true);}
  state.previewSamples={}; state.previewTextSamples={};
  //=========This code for "Probe image dimensions for proportional sizing"=========
  //=========This code for "Preview sample images"=========
  const defaultStack = () => ({ shape: "rect", base_color: "#1d2430", border_width: 0, border_color: "#d4a359", tile_snap_mode: "none", layers: [], text_zones: {} });
  //=========This code for "Discover and register game storage fonts"=========
  const { dgaBuiltInFonts, updateFontSelect, rememberTemplateFont, loadGameStorageFonts, openFontPicker, openPicker, loadPicker } = window.DGA_ForgerAssets({ state, $, value, client, validContext, drawPreview, forgerValidation, showDialog, closeDialog });
  //=========This code for "Discover and register game storage fonts"=========
  const { cleanLayerId, syncStackZones, blankTemplate, normalizeTemplate } = window.DGA_ForgerTemplates({ state, clone, defaultStack });
  //=========This code for "Ensure visible fallback base color on new back template"=========
  function isTransparentColorValue(v) {const c=String(v||"").trim().toLowerCase();return !c || c==="transparent" || /^#([0-9a-f]{3}0|[0-9a-f]{6}00)$/i.test(c) || /^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*0(?:\.0+)?\s*\)$/.test(c);}
  function currentStack() {
    const front = state.template.layer_stack_config;
    if (state.face === "front") return front;
    if (!front.back_template || front.back_template.mirror_front) {
      const back = defaultStack();
      ["shape", "sides", "shape_angle", "border_radius"].forEach(k => { if (front[k] !== undefined) back[k] = front[k]; });
      if (!isTransparentColorValue(front.base_color)) back.base_color = front.base_color;
      front.back_template = back;
    }
    return front.back_template;
  }
  //=========This code for "Ensure visible fallback base color on new back template"=========
  //=========This code for "Keep legacy zone mapping synchronized with ordered layers"=========
  function zones() { return syncStackZones(currentStack()); }
  //=========This code for "Keep legacy zone mapping synchronized with ordered layers"=========
  function notice(message) { const el = $("dga_forger_notice"); if (el) el.textContent = message; }
  //=========This code for "Structured Component Forger guidance"=========
  function forgerNotice(opts){return window.DGA_DevStudio.showNoticeModal(opts);}
  function forgerConfirm(opts){return window.DGA_DevStudio.showConfirmModal(opts);}
  function forgerValidation(message,where){forgerNotice({tone:"warning",title:"Component Forger needs attention",what:String(message),where:where || "2. Component Forger → 🎛️ Element Properties: check the Element ID and make it unique."});}
  function handleError(error){const what=error?.message || String(error),where=/json|payload/i.test(what)?"2. Component Forger → Component Elements Forger → Extra Payload JSON or batch JSON: check the JSON syntax.":/template id/i.test(what)?"2. Component Forger → Template Blueprint Forger → Template ID: enter a valid unique ID.":/game|connect|supabase/i.test(what)?"Developer Mode Studio → Target Game: select a saved game and check the Supabase connection.":"2. Component Forger: check the current fields and the Supabase connection.";forgerNotice({tone:"error",title:"Component Forger error",what,where});}
  //=========This code for "Structured Component Forger guidance"=========

  const forgerUI = window.DGA_ForgerUI(() => ({ state, $, field, button, select, textarea, dgaBuiltInFonts, createDialogs, clearInspector, bindControls, blankTemplate, renderTemplate, resetElement, setGameContext, installNumericExpressions, shadowMarkup, initShadowFields, syncTemplate, drawPreview, openAddLayer, alignSelectedLayers, currentStack, refreshSelectedInspector, renderLayerLists, updateLayerSelection, refreshPreviewSelection }));
  //=========This code for "Initialize element studio after the Forger"=========
  //=========This code for "Initialize grunge canvas painting"=========
  function initComponentForger() { forgerUI.initComponentForger();elementStudio.init();grunge.install(); }
  //=========This code for "Initialize grunge canvas painting"=========
  //=========This code for "Initialize element studio after the Forger"=========

  const { shadowMarkup, initShadowFields, readShadowFields, showShadowFields } = window.DGA_ForgerShadows({ $, field });
  //=========This code for "Refresh element studio when game lists change"=========
  //=========This code for "Expose component socket contract helpers"=========
  const { setGameContext, updateButtons, renderLists, renderElementList, resetElement, fillElement, elementPayload, upsertRows, deleteRow, deleteRows, saveTemplate, getMergedComponentSockets, buildGameComponentContract } = window.DGA_ForgerData({ state, $, value, number, clone, client, validContext, options, drawPreview, closeDialog, loadGameStorageFonts, clearHistory, blankTemplate, renderTemplate, notice, forgerValidation, forgerConfirm, handleError, syncTemplate, clearSavedStatus, onElementsChanged:()=>elementStudio.renderBrowser() });
  //=========This code for "Pass widget editor to Element Studio"=========
  const elementStudio=window.DGA_ForgerElementStudio(()=>({state,fillElement,elementPayload,upsertRows,deleteRows,handleError,openPicker,buildPatternShapeFields,buildFxFields,buildIconArrayFields,readIconArrayFields,openAnimation,getMergedComponentSockets,buildGameComponentContract,forgerWidgets}));
  //=========This code for "Pass widget editor to Element Studio"=========
  //=========This code for "Expose component socket contract helpers"=========
  //=========This code for "Refresh element studio when game lists change"=========

  //=========This code for "Connect Forger interactive widget and 6-state trigger editor"=========
  const forgerWidgets = window.DGA_ForgerWidgets ? window.DGA_ForgerWidgets({ state, $, value, number, clone, currentStack, recordHistory, drawPreview, renderTemplate, openPicker }) : null;
  const forgerTemplateView = window.DGA_ForgerTemplateView(() => ({ state, $, value, number, clone, currentStack, syncStackZones, checkSavedStatus, updateBordersSummary, options, paintPatternSwatch, showShadowFields, updateFontSelect, renderLayerLists, updateButtons, drawPreview, syncLegacyBorder, readShadowFields, rememberTemplateFont, forgerWidgets }));
  //=========This code for "Connect Forger interactive widget and 6-state trigger editor"=========
  function renderTemplate() { return forgerTemplateView.renderTemplate(); }
  function syncTemplate() { return forgerTemplateView.syncTemplate(); }

  //=========This code for "Connect Forger grouping actions"=========
  const forgerGroups=window.DGA_ForgerGroups({state,currentStack,clone,recordHistory,syncStackZones,renderTemplate});
  //=========This code for "Connect Forger grouping actions"=========

  //=========This code for "Connect radial wheel actions"=========
  const { selectLayer, reorderLayer, layerBounds, selectedItems, unionBounds, duplicateSelection, refreshSelectionOutlines, applyBounds, alignSelectedLayers, transformSelection, dismissRadial, openRadialMenu } = window.DGA_ForgerSelection({ state, currentStack, clone, syncStackZones, recordHistory, renderTemplate, button, $, evalNumericExpr, forgerGroups, openInspector, renderLayerLists, drawPreview, previewCard, updateLayerSelection, refreshPreviewSelection });
  //=========This code for "Connect radial wheel actions"=========
  //=========This code for "Reveal properties for explicit selection"=========
  function refreshSelectedInspector(reveal=false){const index=state.primeIndex,layer=currentStack().layers[index];if(!layer){if(state.inspector)clearInspector(false);return;}const type=layer.type==="text"?"zone":"layer",key=type==="zone"?layer.zone_key:index;if(state.inspector?.type===type && state.inspector.key===key){if(reveal){const dock=$("dga_forger_properties_dock");if(dock && dock.dataset.open!=="true"){dock.dataset.open="true";dock.dgaDisplay();}}return;}openInspector(type,key,{preserveDock:!reveal});}
  //=========This code for "Reveal properties for explicit selection"=========
  function renderLayerLists() {
    const layers=$("dga_forger_layers"), text=$("dga_forger_zones"); layers.replaceChildren(); text.replaceChildren();
    //=========This code for "Collapsible grouped stack headers"=========
    const shownGroups=new Set();
    function groupHeader(target,group){const stack=currentStack(),members=window.DGA_Grouping.members(stack,group.group_id),row=document.createElement("div");row.className="dga_forger_listrow dga_forger_group_row";const toggle=document.createElement("button");toggle.type="button";toggle.textContent=group.collapsed?"▸":"▾";toggle.onclick=()=>forgerGroups.toggle(group.group_id);const label=document.createElement("span");label.textContent=(group.name || group.group_id)+" ("+members.length+")";const visibility=document.createElement("input");visibility.type="checkbox";visibility.checked=members.every(item=>item.visible!==false);visibility.indeterminate=!visibility.checked && members.some(item=>item.visible!==false);visibility.title="Show group";visibility.onchange=()=>forgerGroups.visibility(group.group_id,visibility.checked);row.append(toggle,label,visibility);[["Ungroup",()=>forgerGroups.ungroup(group.group_id)],["▼ Back",()=>forgerGroups.move(group.group_id,-1)],["▲ Front",()=>forgerGroups.move(group.group_id,1)]].forEach(([label,action])=>{const b=document.createElement("button");b.type="button";b.className="dga_btn dga_btn_secondary";b.textContent=label;b.onclick=action;row.appendChild(b);});target.appendChild(row);}
    //=========This code for "Collapsible grouped stack headers"=========
    const addRow=(target,label,edit,remove,up,down,layer,index)=>{
      //=========This code for "Render group header and indented members"=========
      const group=(currentStack().groups || []).find(g=>g.group_id===layer.group_id);if(group){if(!shownGroups.has(group.group_id)){shownGroups.add(group.group_id);groupHeader(target,group);}if(group.collapsed)return;}
      //=========This code for "Render group header and indented members"=========
      const row=document.createElement("div"); row.className="dga_forger_listrow";
      //=========This code for "Update stack selection without rebuilding rows"=========
      row.dataset.layerIndex=String(index);
      //=========This code for "Update stack selection without rebuilding rows"=========
      //=========This code for "Indent grouped stack members"=========
      if(group)row.classList.add("dga_forger_group_member");
      //=========This code for "Indent grouped stack members"=========
      const name=document.createElement("span"); name.textContent=label; row.appendChild(name);
      //=========This code for "Selectable draggable Z-stack row"=========
      //=========This code for "Keep grouped layer blocks contiguous"=========
      row.draggable=!group;row.classList.toggle("dga_forger_row_selected",state.selectedIndices.includes(index));row.classList.toggle("dga_forger_row_prime",state.primeIndex===index);
      //=========This code for "Keep grouped layer blocks contiguous"=========
      //=========This code for "Open properties on stack selection"=========
      row.addEventListener("click",(event)=>{if(event.target.closest("button,input"))return;selectLayer(index,event.shiftKey);refreshSelectedInspector(true);updateLayerSelection();refreshPreviewSelection();});
      //=========This code for "Open properties on stack selection"=========
      row.addEventListener("dragstart",(event)=>{state.dragLayerIndex=index;event.dataTransfer.effectAllowed="move";event.dataTransfer.setData("text/plain",String(index));});
      row.addEventListener("dragover",(event)=>{event.preventDefault();const top=event.clientY<row.getBoundingClientRect().top+row.offsetHeight/2;row.classList.toggle("dga_drop_top",top);row.classList.toggle("dga_drop_bottom",!top);});
      row.addEventListener("dragleave",()=>row.classList.remove("dga_drop_top","dga_drop_bottom"));
      row.addEventListener("drop",(event)=>{event.preventDefault();const from=state.dragLayerIndex,top=event.clientY<row.getBoundingClientRect().top+row.offsetHeight/2;row.classList.remove("dga_drop_top","dga_drop_bottom");if(!Number.isInteger(from))return;let insertion=index+(top?1:0);if(from<insertion)insertion--;reorderLayer(from,Math.max(0,Math.min(currentStack().layers.length-1,insertion)));state.dragLayerIndex=null;});
      //=========This code for "Selectable draggable Z-stack row"=========
      //=========This code for "Per-layer visibility"=========
      const visibility=document.createElement("input");visibility.type="checkbox";visibility.checked=layer.visible!==false;visibility.title="Show layer";visibility.style.width="auto";visibility.onchange=()=>{const before=clone(state.template);layer.visible=visibility.checked;recordHistory(before);drawPreview();};row.prepend(visibility);
      //=========This code for "Per-layer visibility"=========
      //=========This code for "Explicit layer stacking direction controls"=========
      //=========This code for "Use group header to move grouped layers"=========
      [["▼ Back",group?null:up],["▲ Front",group?null:down],["⚙️ Inspect",edit],["🗑️",remove]].forEach(([name,fn])=>{ if (!fn) return; const b=document.createElement("button"); b.type="button"; b.className="dga_btn dga_btn_secondary"; b.textContent=name; b.onclick=fn; row.appendChild(b); }); target.appendChild(row);
      //=========This code for "Use group header to move grouped layers"=========
      //=========This code for "Explicit layer stacking direction controls"=========
    };
    const stack=currentStack();
    //=========This code for "Record layer and zone list edits"=========
    //=========This code for "Z-order labels for image layers"=========
    //=========This code for "Front-first Z-stack display"=========
    //=========This code for "Show IDs in ordered layer rows"=========
    [...stack.layers].map((layer,index)=>({layer,index})).reverse().forEach(({layer,index:i},displayIndex)=>addRow(layers, "Z"+(displayIndex+1)+(displayIndex===0?" (Front)":"")+(i===0?" (Back)":"")+" — ["+(layer.type==="grunge"?"brush":layer.type || "image")+"] "+(layer.type==="grunge"?String(layer.element_id).replace(/^grunge_/,"brush_"):layer.element_id), ()=>{selectLayer(i,false);updateLayerSelection();refreshPreviewSelection();openInspector(layer.type==="text"?"zone":"layer",layer.type==="text"?layer.zone_key:i);}, ()=>{const before=clone(state.template);const removed=layer.group_id?stack.layers.filter(item=>item.group_id===layer.group_id):[layer];removed.forEach(item=>{delete state.previewSamples[item.element_id];const index=stack.layers.indexOf(item);if(index>=0)stack.layers.splice(index,1);});if(layer.group_id)stack.groups=(stack.groups || []).filter(group=>group.group_id!==layer.group_id);syncStackZones(stack);state.selectedOverlay=null;state.selectedIndices=[];state.primeIndex=null;clearInspector(true);recordHistory(before);renderTemplate();}, i>0?()=>reorderLayer(i,i-1):null, i<stack.layers.length-1?()=>reorderLayer(i,i+1):null,layer,i));
    //=========This code for "Show IDs in ordered layer rows"=========
    const base=document.createElement("div");base.className="dga_forger_listrow";const label=document.createElement("span");label.textContent="🖼️ Card Background (Base)";const inspect=document.createElement("button");inspect.type="button";inspect.className="dga_btn dga_btn_secondary";inspect.textContent="⚙️ Inspect";inspect.onclick=()=>{const dock=$("dga_forger_blueprint_dock");dock.dataset.open="true";dock.dgaDisplay();dock.scrollIntoView({behavior:"smooth",block:"nearest"});};base.append(label,inspect);layers.appendChild(base);
    //=========This code for "Front-first Z-stack display"=========
    //=========This code for "Z-order labels for image layers"=========
    //=========This code for "Text zones appear in the unified stack"=========
    syncStackZones(stack);
    //=========This code for "Text zones appear in the unified stack"=========
    //=========This code for "Record layer and zone list edits"=========
  }
  //=========This code for "Refresh stack selection classes"=========
  function updateLayerSelection(){document.querySelectorAll("#dga_forger_layers .dga_forger_listrow[data-layer-index]").forEach(row=>{const index=Number(row.dataset.layerIndex);row.classList.toggle("dga_forger_row_selected",state.selectedIndices.includes(index));row.classList.toggle("dga_forger_row_prime",state.primeIndex===index);});}
  //=========This code for "Refresh stack selection classes"=========
  //=========This code for "Synchronize property inputs during preview gestures"=========
  function syncProperties(kind,key,item){
    if(!state.inspector || state.inspector.type!==kind || state.inspector.key!==key)return;
    Object.assign(state.inspector.draft,item);
    //=========This code for "Keep icon array inspector position in sync"=========
    if(item.type==="icon_array"){["x","y","width","height"].forEach(prop=>{const input=$("dga_fi_array_"+prop);if(input)input.value=item[prop];});}
    //=========This code for "Sync pattern shape controls during gestures"=========
    if(item.type==="pattern"){["x","y","width","height","rotation"].forEach(prop=>{const input=$("dga_fi_pattern_"+prop);if(input)input.value=item[prop];});if($("dga_fi_pattern_rotation_number"))$("dga_fi_pattern_rotation_number").value=item.rotation ?? 0;}
    //=========This code for "Sync pattern shape controls during gestures"=========
    //=========This code for "Keep icon array inspector position in sync"=========
    [["x","dga_fi_x"],["y","dga_fi_y"],["width","dga_fi_width"],["height","dga_fi_height"],["rotation","dga_fi_rotation"],["pos_x","dga_fx_dock_pos_x"],["pos_y","dga_fx_dock_pos_y"]].forEach(([prop,id])=>{if(item[prop]==null)return;const input=$(id),numberInput=$(id+"_number");if(input)input.value=item[prop];if(numberInput)numberInput.value=item[prop];});
  }
  //=========This code for "Synchronize property inputs during preview gestures"=========
  const forgerPreview = window.DGA_ForgerPreview({ state, $, value, previewCard, previewTemplate, DGA_STANDARD_TEST_EMBLEM_URL, layerBounds, selectLayer, renderLayerLists, updateLayerSelection, duplicateSelection, selectedItems, clone, recordHistory, syncProperties, refreshSelectionOutlines, openInspector, openRadialMenu, unionBounds, applyBounds, refreshSelectedInspector });
  function drawPreview() { return forgerPreview.drawPreview(); }
  //=========This code for "Refresh selection without painting the card"=========
  function refreshPreviewSelection(){return forgerPreview.drawPreview(true);}
  //=========This code for "Refresh selection without painting the card"=========
  //=========This code for "Unified face editing and preview"=========
  const { switchActiveFace, openCanvasQuickAdd } = window.DGA_ForgerCanvasTools({ state, $, value, clone, currentStack, defaultStack, syncTemplate, syncStackZones, clearInspector, forgerNotice, recordHistory, renderTemplate, openInspector });
  function blurActiveForgerInput(){const el=document.activeElement;if(el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))el.blur();}
  //=========This code for "Release focused inputs before canvas selection"=========
  //=========This code for "Expose grouping actions to shortcuts"=========
  const forgerControls = window.DGA_ForgerControls(() => ({ state, $, value, clone, client, validContext, forgerHistory, forgerRedoStack, DGA_STANDARD_TEST_EMBLEM_URL, blurActiveForgerInput, openCanvasQuickAdd, currentStack, syncStackZones, clearInspector, recordHistory, renderTemplate, refreshSelectedInspector, updateHistoryButtons, blankTemplate, clearHistory, renderLists, normalizeTemplate, deleteRow, saveTemplate, handleError, syncTemplate, cardSkeleton, drawPreview, openFontPicker, paintPatternSwatch, openPatternStudio, openBordersStudio, switchActiveFace, defaultStack, zones, previewCard, previewTemplate, openPicker, resetElement, renderElementList, upsertRows, elementPayload, forgerGroups, showDialog, closeDialog, forgerNotice, notice }));
  //=========This code for "Expose grouping actions to shortcuts"=========
  function bindControls() { return forgerControls.bindControls(); }

  //=========This code for "Generate skeleton fields for both template faces"=========
  function cardSkeleton(){
    //=========This code for "Generate per-face group repeater skeletons"=========
    const t=state.template,art={},payload={},stack=t.layer_stack_config || {},faces=[stack,stack.back_template].filter(Boolean);let primary=false,secondary=false;
    //=========This code for "Generate per-face group repeater skeletons"=========
    for(const face of faces){const layers=face.layers || [],sourceGroups=new Set(layers.filter(l=>l?.type==="icon_array" && l.repeat_mode==="group" && l.source_group_id).map(l=>l.source_group_id));for(const layer of layers){if(layer.group_id && sourceGroups.has(layer.group_id))continue;
      if(layer.type==="icon_array" && layer.repeat_mode==="group"){const item={};for(const child of layers.filter(l=>l.group_id===layer.source_group_id)){const id=child.element_id || child.zone_key;if(!id)continue;if(child.type==="text" && !["static","static_text"].includes(child.source)){if(["dynamic_single","cost","badge"].includes(child.source))item[id]="";else{item[id+"_en"]="";item[id+"_ar"]="";}}else if((!child.type || child.type==="image") && child.source!=="static_url")item[id]="";}payload[layer.element_id]=[item];continue;}
      if(layer.type==="icon_array")payload[layer.element_id]=[layer.default_icon || "icon_slug"];
      else if(layer.type==="text" && !["static","static_text"].includes(layer.source)){const tid=layer.element_id || layer.zone_key;if(tid){if(["dynamic_single","cost","badge"].includes(layer.source))payload[tid]="";else{payload[tid+"_en"]="";payload[tid+"_ar"]="";}}}
      else if(!layer.type || layer.type==="image"){if(layer.source==="dynamic_art")art[layer.element_id]="";else if(layer.source==="primary_art_url")primary=true;else if(layer.source==="secondary_art_url")secondary=true;}
    }
    }
    //=========This code for "Category-aware HUD and component element skeleton generation"=========
    const widgetType=t.layer_stack_config?.widget_type || "";
    const label=$("dga_forger_size")?.selectedOptions?.[0]?.textContent || "",hint=label+" "+(t.template_id || "");
    const category=widgetType || (/hud/i.test(hint)?"hud_panel":/draw[_\s-]?bag/i.test(hint)?"draw_bag":/token/i.test(hint)?"token":/tile/i.test(hint)?"tile":/playmat/i.test(hint)?"playmat":/board/i.test(hint)?"board":"card");
    if(widgetType){payload.widget_type=widgetType;payload.widget_config=clone(t.layer_stack_config?.widget_config || forgerWidgets?.getDefaultWidgetConfig?.(widgetType) || {});}
    if(category==="draw_bag")Object.assign(payload,{component_kind:"draw_bag",bag_items:[],draw_mode:"random_without_replacement",auto_refill_on_empty:true,return_drawn_on_round_end:true});
    if(t.layer_stack_config?.animate_on_table)payload.animate_on_table=true;
    const card={element_id:state.game+"_"+category+"_01",element_category:category,element_subtype:t.card_type_name,template_id:t.template_id,quantity_in_box:1};
    //=========This code for "Category-aware HUD and component element skeleton generation"=========
    if(primary)card.primary_art_url="";if(secondary)card.secondary_art_url="";if(Object.keys(art).length)card.dynamic_art=art;card.payload_data=payload;return [card];
  }
  //=========This code for "Generate skeleton fields for both template faces"=========
  //=========This code for "Build reusable card skeleton"=========
  //=========This code for "Schema-driven base pattern studio"=========
  //=========This code for "Card borders working-copy editor"=========
  const { existingBorders, updateBordersSummary, syncLegacyBorder, openBordersStudio, paintPatternSwatch, openPatternStudio } = window.DGA_ForgerPatterns({ state, $, value, clone, currentStack, previewCard, options, recordHistory, drawPreview, closeDialog, showDialog });
  const forgerDialogs = window.DGA_ForgerDialogs({ state, $, value, button, field, select, syncTemplate, cardSkeleton, handleError, applyInspector, applyAnimation, updateMiniPreview, loadPicker });
  function createDialogs() { return forgerDialogs.createDialogs(); }
  function closeDialog(id) { return forgerDialogs.closeDialog(id); }
  function showDialog(id) { return forgerDialogs.showDialog(id); }

  const { setupImageSizing, bindImageTrim } = window.DGA_ForgerImageTools({ state, $, value, button, probeImageDimensions, previewCard, forgerNotice, currentStack, clone, renderTemplate, recordHistory });
  //=========This code for "Supply modal preview renderer context"=========
  const { openAddLayer, readPatternShapeFields, buildPatternShapeFields, readIconArrayFields, buildIconArrayFields, buildFxFields, openFxStudio } = window.DGA_ForgerLayers({ state, $, value, number, button, field, select, clone, currentStack, zones, syncTemplate, syncStackZones, cleanLayerId, recordHistory, renderTemplate, forgerValidation, closeDialog, showDialog, openPicker, setupImageSizing, DGA_STANDARD_TEST_EMBLEM_URL, shadowMarkup, initShadowFields, readShadowFields, openPatternStudio, openAnimation, openInspector, unionBounds, previewTemplate, previewCard });
  //=========This code for "Supply modal preview renderer context"=========
  //=========This code for "Connect grunge controls to existing layer inspector"=========
  const grunge=window.DGA_Grunge.setup({state,$,currentStack,clone,recordHistory,renderTemplate,drawPreview,openPicker,syncTemplate});
  const forgerInspector = window.DGA_ForgerInspector({ state, $, value, number, currentStack, zones, clone, cleanLayerId, syncStackZones, forgerValidation, recordHistory, renderLayerLists, renderTemplate, drawPreview, buildPatternShapeFields, readPatternShapeFields, buildIconArrayFields, readIconArrayFields, buildFxFields, field, select, button, setupImageSizing, bindImageTrim, openPicker, openFontPicker, updateFontSelect, rememberTemplateFont, shadowMarkup, initShadowFields, readShadowFields, openFxStudio, openAnimation, closeDialog,grunge });
  //=========This code for "Connect grunge controls to existing layer inspector"=========
  function openInspector(type, key, options) { return forgerInspector.openInspector(type, key, options); }
  function applyInspector(notify = true) { return forgerInspector.applyInspector(notify); }

  const forgerAnimation = window.DGA_ForgerAnimation({ state, $, value, number, options, previewCard, DGA_STANDARD_TEST_EMBLEM_URL, forgerNotice, showDialog, closeDialog, applyInspector });
  //=========This code for "Open animation studio for isolated element layers"=========
  function openAnimation(target) { return forgerAnimation.openAnimation(target); }
  //=========This code for "Open animation studio for isolated element layers"=========
  function applyAnimation() { return forgerAnimation.applyAnimation(); }
  function updateMiniPreview() { return forgerAnimation.updateMiniPreview(); }
  //=========This code for "Expose shared animation and FX dialogs"=========
  window.DGA_ForgerSharedDialogs={openPatternStudio:target=>{if(!$("dga_forger_root"))initComponentForger();if(!$("dga_forger_pattern_modal") || !target?.layer || !window.DGA_FXEngine?.getPatternDefinition?.(target.layer.pattern))return false;openPatternStudio({layer:target.layer,onPreview:typeof target.onPreview==="function"?()=>target.onPreview(target.layer):undefined,onApply:()=>target.onApply?.(target.layer)});return true;},openAnimationStudio:target=>{if(!$("dga_forger_animation_modal") || !$("dga_forger_root"))initComponentForger();if(!$("dga_forger_animation_modal"))return false;openAnimation(target);return true;},openFxStudio:target=>{if(!$("dga_forger_root") || !$("dga_forger_animation_modal"))initComponentForger();if(!$("dga_forger_root"))return false;openFxStudio(target);return true;}};
  //=========This code for "Expose shared animation and FX dialogs"=========
  //=========This code for "Storage font picker"=========
  //=========This code for "Refresh discovered fonts after storage uploads"=========
  return { initComponentForger, setGameContext, refreshGameStorageFonts:(gameId)=>loadGameStorageFonts(gameId,true) };
  //=========This code for "Refresh discovered fonts after storage uploads"=========
})();
//=========This code for "Component Forger UI and game-scoped editing"=========
