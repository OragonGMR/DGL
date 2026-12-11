"use strict";
window.DGA_ForgerUI = function (getContext) {
  function initComponentForger() {
    const { state, $, field, button, select, textarea, dgaBuiltInFonts, createDialogs, clearInspector, bindControls, blankTemplate, renderTemplate, resetElement, setGameContext, installNumericExpressions, shadowMarkup, initShadowFields, syncTemplate, drawPreview, openAddLayer, alignSelectedLayers, currentStack, refreshSelectedInspector, renderLayerLists, updateLayerSelection, refreshPreviewSelection } = getContext();
    const panel = $("dga_dev_tab_card_creator");
    if (!panel || $("dga_forger_root")) return;
    panel.replaceChildren();
    const root = document.createElement("div"); root.id = "dga_forger_root";
    root.innerHTML = window.DGA_ForgerMarkup({ button, field, select, textarea, dgaBuiltInFonts });
    panel.appendChild(root);
    //=========This code for "Color swatches background artwork and import report"=========
    //=========This code for "Initialize only the existing base color swatch"=========
    [["base", "Base Color"]].forEach(function ([name, label]) {
      const input = $("dga_forger_" + name);
      const swatch = document.createElement("input"); swatch.type = "color"; swatch.id = "dga_forger_" + name + "_swatch";
      swatch.setAttribute("aria-label", label + " color picker"); swatch.style.cssText = "width:42px;height:30px;padding:2px;";
      input.parentElement.appendChild(swatch);
      const syncSwatch = () => {
        if (!input.value || !CSS.supports("color", input.value)) return;
        const ctx = document.createElement("canvas").getContext("2d");
        ctx.fillStyle = input.value;
        const color = ctx.fillStyle;
        if (/^#[0-9a-f]{6}$/i.test(color)) swatch.value = color;
        else { const parts = color.match(/^rgba?\(\s*(\d+)\D+(\d+)\D+(\d+)/i); if (parts) swatch.value = "#" + parts.slice(1,4).map((n)=>Number(n).toString(16).padStart(2,"0")).join(""); }
      };
      input.addEventListener("input", syncSwatch);
      input.addEventListener("forger-sync-swatch", syncSwatch);
      swatch.addEventListener("input", () => { input.value = swatch.value; input.dispatchEvent(new Event("input", { bubbles: true })); });
    });
    //=========This code for "Initialize only the existing base color swatch"=========
    const background = document.createElement("div"); background.className = "dga_forger_row";
    background.innerHTML = field("Base Background Image URL", "dga_forger_base_image_url") + button("dga_forger_base_image_pick", "🖼️ Pick");
    $("dga_forger_base").parentElement.after(background);
    ["font", "primary", "secondary"].forEach((name) => { $("dga_forger_" + name + "_pick").textContent = "🖼️ Pick"; });
    $("dga_forger_el_fill").textContent = "📥 Import & Save Batch JSON";
    const report = document.createElement("p"); report.id = "dga_forger_el_import_status"; report.setAttribute("role", "status");
    $("dga_forger_el_fill").parentElement.after(report);
    //=========This code for "Color swatches background artwork and import report"=========
    //=========This code for "Arrange blueprint fields and centered preview"=========
    const left=$("dga_forger_tpl_id").closest(".dga_forger_col"), marker=left.querySelector("strong"), form=document.createElement("div");form.className="dga_forger_blueprint_fields";
    const oldWidth=$("dga_forger_width").parentElement.parentElement,oldColor=$("dga_forger_base").parentElement.parentElement,oldFont=$("dga_forger_font_url").parentElement.parentElement;
    const inputLabel=(id)=>$(id).parentElement;
    function row(className,nodes){const el=document.createElement("div");el.className="dga_forger_blueprint_row"+(className?" "+className:"");nodes.forEach((node)=>el.appendChild(node));return el;}
    function inlineField(id,control){const input=$(id),label=input.parentElement,inline=document.createElement("span");inline.className="dga_forger_inline";inline.append(input,control);label.appendChild(inline);return label;}
    const base=inlineField("dga_forger_base",$("dga_forger_base_swatch"));
    const bg=inlineField("dga_forger_base_image_url",$("dga_forger_base_image_pick"));
    //=========This code for "Blueprint base pattern selection and swatch"=========
    const pattern=document.createElement("label");pattern.textContent="Base Pattern";const patternRow=document.createElement("span");patternRow.className="dga_forger_inline";const patternSelect=document.createElement("select");patternSelect.id="dga_forger_base_pattern";const patternSwatch=document.createElement("canvas");patternSwatch.id="dga_forger_pattern_swatch";patternSwatch.width=patternSwatch.height=32;const patternButton=document.createElement("button");patternButton.type="button";patternButton.id="dga_forger_pattern_config";patternButton.className="dga_btn dga_btn_secondary";patternButton.title="Configure Pattern";patternButton.textContent="⚙️";patternRow.append(patternSelect,patternSwatch,patternButton);pattern.appendChild(patternRow);
    //=========This code for "Blueprint base pattern selection and swatch"=========
    const fontUrl=inlineField("dga_forger_font_url",$("dga_forger_font_pick"));
    //=========This code for "Inline blueprint font family picker"=========
    const fontPick=document.createElement("button");fontPick.type="button";fontPick.id="dga_forger_family_pick";fontPick.className="dga_btn dga_btn_secondary";fontPick.textContent="🔤 Pick";
    const fontFamily=inlineField("dga_forger_font_family",fontPick);
    //=========This code for "Inline blueprint font family picker"=========
    const backPick=document.createElement("button");backPick.type="button";backPick.id="dga_forger_back_pick";backPick.className="dga_btn dga_btn_secondary";backPick.textContent="🖼️ Pick";
    const backUrl=inlineField("dga_forger_back_url",backPick);
    //=========This code for "Three-column base appearance row"=========
    //=========This code for "Assemble blueprint with border studio"=========
    const borderControls=document.createElement("div");borderControls.className="dga_forger_row";borderControls.innerHTML='<strong>Card Borders</strong> <span id="dga_forger_borders_summary">None</span> <button type="button" id="dga_forger_border_quick_add" class="dga_btn dga_btn_secondary" title="Add Border Layer">+</button> <button type="button" id="dga_forger_border_studio_btn" class="dga_btn dga_btn_secondary">⚙️ Configure Borders</button>';
    //=========This code for "Blueprint property accordions"=========
    function propertyGroup(title,open,nodes){const details=document.createElement("details"),summary=document.createElement("summary"),content=document.createElement("div");details.className="dga_forger_property_group";details.open=open;summary.textContent=title;content.className="dga_forger_blueprint_fields";content.append(...nodes);details.append(summary,content);return details;}
    //=========This code for "Compact blueprint rows and separate typography and back groups"=========
    const copyFrontBtn=$("dga_forger_copy_front_to_back");
    form.append(row("dga_forger_blueprint_pair",[inputLabel("dga_forger_tpl_id"),inputLabel("dga_forger_tpl_card_type")]),row("dga_forger_blueprint_quint",[inputLabel("dga_forger_size"),inputLabel("dga_forger_width"),inputLabel("dga_forger_height"),inputLabel("dga_forger_shape"),inputLabel("dga_forger_snap")]),row("dga_forger_blueprint_geom_row",[$("dga_forger_radius_field"),$("dga_forger_polygon_fields")]),propertyGroup("Background, Pattern & Borders",true,[row("dga_forger_base_trio",[base,pattern,bg]),borderControls]),propertyGroup("Typography",false,[row("",[fontFamily,fontUrl])]),propertyGroup("Back",false,[row("faces",[inputLabel("dga_forger_edit_face"),inputLabel("dga_forger_back_mode"),backUrl,copyFrontBtn])]));
    //=========This code for "Blueprint Animate-on-Table toggle placement"=========
    const animateWrap=$("dga_forger_tpl_animate_wrap");if(animateWrap){const animateRow=row("dga_forger_row",[animateWrap]);animateRow.style.gridColumn="1/-1";form.insertBefore(animateRow,form.querySelector(".dga_forger_property_group"));}
    //=========This code for "Blueprint Animate-on-Table toggle placement"=========
    //=========This code for "Compact blueprint rows and separate typography and back groups"=========
    //=========This code for "Blueprint property accordions"=========
    //=========This code for "Assemble blueprint with border studio"=========
    //=========This code for "Card borders summary and studio controls"=========
    //=========This code for "Card borders summary and studio controls"=========
    //=========This code for "Three-column base appearance row"=========
    left.insertBefore(form,marker);[oldWidth,oldColor,oldFont,background].forEach((node)=>node.remove());
    const preview=$("dga_forger_preview_viewport"),previewToolbar=preview.previousElementSibling,previewControls=preview.nextElementSibling;
    previewToolbar.classList.add("dga_forger_preview_toolbar");previewControls.classList.add("dga_forger_preview_controls");previewControls.nextElementSibling.classList.add("dga_forger_preview_hint");
    //=========This code for "Arrange blueprint fields and centered preview"=========
    //=========This code for "Mount forger docks and FX controls"=========
    //=========This code for "Initialize empty element properties"=========
    createDialogs();setupForgerDocks();clearInspector(true);bindControls();state.template = blankTemplate();renderTemplate();resetElement();setGameContext("global");installNumericExpressions();
    //=========This code for "Initialize empty element properties"=========
    //=========This code for "Mount forger docks and FX controls"=========
  }

  //=========This code for "Collapsible pinned blueprint layer and property docks"=========
  //=========This code for "Reusable shadow property controls"=========
  //=========This code for "Single row shadow settings"=========
  function setupForgerDocks(){
    const { state, $, field, button, select, textarea, dgaBuiltInFonts, createDialogs, clearInspector, bindControls, blankTemplate, renderTemplate, resetElement, setGameContext, installNumericExpressions, shadowMarkup, initShadowFields, syncTemplate, drawPreview, openAddLayer, alignSelectedLayers, currentStack, refreshSelectedInspector, renderLayerLists, updateLayerSelection, refreshPreviewSelection } = getContext();
    $("dga_forger_tab_template").textContent="📐 Template Blueprint Forger";$("dga_forger_tab_element").textContent="🃏 Component Elements Forger";
    //=========This code for "Use native Dev Studio tab styling"=========
    ["dga_forger_tab_template","dga_forger_tab_element"].forEach((id)=>{const tab=$(id);tab.classList.remove("dga_btn_secondary");tab.classList.add("dga_dev_tab_btn");});
    //=========This code for "Use native Dev Studio tab styling"=========
    const form=$("dga_forger_tpl_id").closest(".dga_forger_blueprint_fields"),left=form.parentElement,preview=$("dga_forger_preview").closest(".dga_forger_col");preview.classList.add("dga_forger_preview_column");
    //=========This code for "Resizable blueprint workspace split"=========
    const split=preview.parentElement,splitter=document.createElement("div");splitter.className="dga_forger_splitter";splitter.setAttribute("role","separator");splitter.setAttribute("aria-orientation","vertical");splitter.tabIndex=0;preview.before(splitter);let splitPercent=Number(state.previewSplit)||55;const setSplit=value=>{splitPercent=Math.max(30,Math.min(70,value));state.previewSplit=splitPercent;split.style.setProperty("--dga-forger-split",splitPercent+"%");};setSplit(splitPercent);splitter.addEventListener("pointerdown",event=>{if(event.button!==0)return;event.preventDefault();splitter.setPointerCapture(event.pointerId);const move=e=>{const rect=split.getBoundingClientRect();if(rect.width)setSplit((e.clientX-rect.left)/rect.width*100);};const stop=()=>{splitter.removeEventListener("pointermove",move);splitter.removeEventListener("pointerup",stop);splitter.removeEventListener("pointercancel",stop);};splitter.addEventListener("pointermove",move);splitter.addEventListener("pointerup",stop);splitter.addEventListener("pointercancel",stop);});splitter.addEventListener("keydown",event=>{if(event.key==="ArrowLeft" || event.key==="ArrowRight"){event.preventDefault();setSplit(splitPercent+(event.key==="ArrowLeft"?-2:2));}});
    //=========This code for "Resizable blueprint workspace split"=========
    const json=$("dga_forger_tpl_json").parentElement,jsonActions=$("dga_forger_tpl_fill").parentElement;left.prepend(json,jsonActions);
    const docks=[];
    //=========This code for "Accessible animated dock state"=========
    //=========This code for "Dock header toggle and pin gestures"=========
    function dock(id,title,pinned,open){const box=document.createElement("section");box.className="dga_forger_dock";box.id=id;box.dataset.pinned=String(pinned);box.dataset.open=String(open);box.innerHTML='<div class="dga_forger_dock_head"><button type="button" class="dga_btn dga_btn_secondary dga_forger_dock_toggle"></button><strong></strong><button type="button" class="dga_btn dga_btn_secondary dga_forger_dock_pin" aria-label="Pin dock">📌</button></div><div class="dga_forger_dock_body"></div>';box.querySelector("strong").textContent=title;left.appendChild(box);docks.push(box);const toggle=box.querySelector(".dga_forger_dock_toggle"),pin=box.querySelector(".dga_forger_dock_pin");function display(){const active=box.dataset.open==="true",content=box.querySelector(".dga_forger_dock_body");content.inert=!active;content.setAttribute("aria-hidden",String(!active));toggle.textContent=active?"▾":"▸";toggle.setAttribute("aria-expanded",String(active));pin.classList.toggle("dga_forger_pin_active",box.dataset.pinned==="true");}box.dgaDisplay=display;box.dgaOpen=()=>{docks.forEach((other)=>{if(other!==box && other.dataset.pinned!=="true"){other.dataset.open="false";other.dgaDisplay();}});box.dataset.open="true";display();};let clickTimer=0;const head=box.querySelector(".dga_forger_dock_head");head.addEventListener("click",event=>{if(event.target.closest(".dga_forger_dock_pin"))return;clearTimeout(clickTimer);if(event.detail>1)return;clickTimer=setTimeout(()=>{if(box.dataset.open==="true"){box.dataset.open="false";box.dataset.pinned="false";display();}else box.dgaOpen();},220);});head.addEventListener("dblclick",event=>{if(event.target.closest(".dga_forger_dock_pin"))return;event.preventDefault();clearTimeout(clickTimer);box.dgaOpen();box.dataset.pinned="true";box.dataset.open="true";display();});pin.onclick=()=>{box.dataset.pinned=String(box.dataset.pinned!=="true");display();};display();return box;}
    //=========This code for "Dock header toggle and pin gestures"=========
    //=========This code for "Accessible animated dock state"=========
    const blueprint=dock("dga_forger_blueprint_dock","🎴 Card Blueprint & Faces",true,true);blueprint.querySelector(".dga_forger_dock_body").appendChild(form);
    //=========This code for "Card shadow editing controls"=========
    //=========This code for "Combined blueprint shadow accordion"=========
    const shadows=document.createElement("details"),shadowSummary=document.createElement("summary"),shadowFields=document.createElement("div");shadows.className="dga_forger_property_group";shadowSummary.textContent="Shadows";shadowFields.innerHTML=shadowMarkup("dga_forger_card");shadows.append(shadowSummary,shadowFields);form.appendChild(shadows);initShadowFields("dga_forger_card",{},()=>{syncTemplate();drawPreview();});
    //=========This code for "Blueprint folder tabs"=========
    const blueprintSections=Array.from(form.querySelectorAll(":scope > details.dga_forger_property_group")),blueprintTitles=["Background & Borders","Typography","Back","Shadows"];window.DGA_ForgerFolderTabs(form,blueprintSections.map((details,index)=>({title:blueprintTitles[index],nodes:[details.querySelector(":scope > div")]})));blueprintSections.forEach(details=>details.remove());
    //=========This code for "Blueprint folder tabs"=========
    //=========This code for "Combined blueprint shadow accordion"=========
    //=========This code for "Card shadow editing controls"=========
    //=========This code for "Unified ordered stack title"=========
    const stack=dock("dga_forger_stack_dock","📚 Ordered Layers (Z-Stack)",false,true),body=stack.querySelector(".dga_forger_dock_body");
    //=========This code for "Unified ordered stack title"=========
    const controls=document.createElement("div");controls.className="dga_forger_row dga_forger_layer_add_controls";controls.innerHTML=button("dga_forger_add_layer_new","+ 🖼️ Image")+button("dga_forger_add_weather","+ 🌧️ Weather")+button("dga_forger_add_light","+ ⚡ Light")+button("dga_forger_add_zone_new","+ 🔤 Text Zone");body.appendChild(controls);
    body.append($("dga_forger_layers"),$("dga_forger_zones"));left.querySelectorAll(":scope > strong").forEach((node)=>node.remove());$("dga_forger_add_layer").hidden=true;$("dga_forger_add_zone").hidden=true;
    //=========This code for "Open interactive add-layer dialog"=========
    controls.querySelector("#dga_forger_add_layer_new").onclick=()=>openAddLayer("image");controls.querySelector("#dga_forger_add_zone_new").onclick=()=>openAddLayer("text");
    //=========This code for "Add icon array layer control"=========
    const arrayButton=document.createElement("button");arrayButton.type="button";arrayButton.className="dga_btn dga_btn_secondary";arrayButton.textContent="+ 🔢 Icon Array";arrayButton.onclick=()=>openAddLayer("icon_array");controls.appendChild(arrayButton);
    //=========This code for "Add pattern shape layer control"=========
    const patternButton=document.createElement("button");patternButton.type="button";patternButton.id="dga_forger_add_pattern";patternButton.className="dga_btn dga_btn_secondary";patternButton.textContent="+ 🎨 Pattern / Shape";patternButton.onclick=()=>openAddLayer("pattern");controls.appendChild(patternButton);
    //=========This code for "Add grunge brush layer"=========
    const grungeButton=document.createElement("button");grungeButton.type="button";grungeButton.className="dga_btn dga_btn_secondary";grungeButton.textContent="+ 🖌️ Brush";grungeButton.onclick=()=>{syncTemplate();const {clone,recordHistory}=state.dgaSocketHistory,before=clone(state.template),stack=currentStack(),ids=new Set(stack.layers.map(layer=>layer.element_id));let n=1;while(ids.has("brush_"+n))n++;stack.layers.push({type:"grunge",element_id:"brush_"+n,x:0,y:0,width:state.template.canvas_width,height:state.template.canvas_height,base_width:state.template.canvas_width,base_height:state.template.canvas_height,visible:true,opacity:1,blend_mode:"source-over",strokes:[]});state.selectedIndices=[stack.layers.length-1];state.primeIndex=stack.layers.length-1;state.selectedOverlay={kind:"layer",keyOrIndex:state.primeIndex,face:state.face};recordHistory(before);renderTemplate();refreshSelectedInspector(true);};controls.appendChild(grungeButton);
    //=========This code for "Add grunge brush layer"=========
    //=========This code for "Add pattern shape layer control"=========
    //=========This code for "Add icon array layer control"=========
    //=========This code for "Separate animation and effects menu"=========
    //=========This code for "Rename Animation add menu to Effects"=========
    const fxMenu=document.createElement("details"),fxTitle=document.createElement("summary"),fxItems=document.createElement("div");fxMenu.className="dga_forger_fx_menu";fxTitle.textContent="+ ✨ Effects";fxItems.className="dga_forger_fx_menu_items";["weather","light"].forEach((kind)=>{const choice=controls.querySelector("#dga_forger_add_"+kind);choice.textContent=kind==="weather"?"🌦️ Weather":"⚡ Light";choice.onclick=()=>{fxMenu.open=false;openAddLayer(kind);};fxItems.appendChild(choice);});fxMenu.append(fxTitle,fxItems);controls.appendChild(fxMenu);
    //=========This code for "Rename Animation add menu to Effects"=========
    //=========This code for "Add interactive zones and action buttons as ordered layers"=========
    const socketMenu=document.createElement("details"),socketTitle=document.createElement("summary"),socketItems=document.createElement("div");
    socketMenu.className="dga_forger_fx_menu";socketTitle.textContent="+ 🔌 Interactive Zone";socketItems.className="dga_forger_fx_menu_items";
    [["🃏 Card Slot","card_slot","card",120,168],["🪙 Token Station","token_station","token",64,64],["🧩 Snap Socket","snap_connector","tile",48,48],["📚 Deck Zone","deck_zone","card",120,168],["🎒 Draw Bag Zone","draw_bag_zone","any",120,120],["🔘 Action Button","button","none",140,48]].forEach(([label,socket_kind,accepts,w,h])=>{
      const choice=document.createElement("button");choice.type="button";choice.className="dga_btn dga_btn_secondary";choice.textContent=label;
      choice.onclick=()=>{socketMenu.open=false;if(!state.template)return;syncTemplate();const {clone,recordHistory}=state.dgaSocketHistory;const before=clone(state.template),stack=currentStack();stack.layers.push({type:"socket",element_id:"",socket_kind,accepts,x:Math.round((state.template.canvas_width-w)/2),y:Math.round((state.template.canvas_height-h)/2),width:w,height:h,rotation:0,label_en:"",label_ar:"",visible:true,opacity:1,...(socket_kind==="button"?{label_en:"Button",label_ar:"زر",bg_color:"#1e3a8a",text_color:"#ffffff",border_color:"#38bdf8",border_radius:8,font_size:14}:{})});window.DGA_ForgerTemplates({state,clone,defaultStack:()=>({})}).syncStackZones(stack);state.selectedIndices=[stack.layers.length-1];state.primeIndex=state.selectedIndices[0];state.selectedOverlay={kind:"layer",keyOrIndex:state.primeIndex,face:state.face};recordHistory(before);renderTemplate();};socketItems.appendChild(choice);
    });socketMenu.append(socketTitle,socketItems);controls.appendChild(socketMenu);
    //=========This code for "Add interactive zones and action buttons as ordered layers"=========
    //=========This code for "Separate animation and effects menu"=========
    //=========This code for "Open interactive add-layer dialog"=========
    const properties=dock("dga_forger_properties_dock","🎛️ Element Properties",false,false);const target=properties.querySelector(".dga_forger_dock_body");target.appendChild($("dga_forger_inspector_fields"));const actions=document.createElement("div");actions.className="dga_forger_row";actions.append($("dga_forger_inspector_apply"),$("dga_forger_inspector_cancel"));target.appendChild(actions);
    //=========This code for "Alignment and distribution dock"=========
    const alignment=dock("dga_forger_alignment_dock","📐 Alignment & Distribution",false,false),alignBody=alignment.querySelector(".dga_forger_dock_body");
    //=========This code for "Main dock switcher"=========
    const switcher=document.createElement("nav");switcher.className="dga_forger_dock_switcher";switcher.setAttribute("aria-label","Main Docks");[["Blueprint",blueprint],["Layers",stack],["Properties",properties],["Align",alignment]].forEach(([title,target])=>{const b=document.createElement("button");b.type="button";b.className="dga_btn dga_btn_secondary";b.textContent=title;b.onclick=()=>{if(target.dataset.open==="true"){target.dataset.open="false";target.dataset.pinned="false";target.dgaDisplay();}else{target.dgaOpen();target.scrollIntoView({block:"nearest"});}};switcher.appendChild(b);});blueprint.before(switcher);
    //=========This code for "Main dock switcher"=========
    //=========This code for "Compact six-column alignment grid"=========
    const grid=document.createElement("div");window.DGA_SharedAlignmentGrid.render(grid,alignSelectedLayers,{mode:"forger"});alignBody.appendChild(grid);
    //=========This code for "Compact six-column alignment grid"=========
    //=========This code for "Alignment and distribution dock"=========
    //=========This code for "Center preview filters and relocate HD inspect"=========
    const toolbar=$("dga_forger_preview_viewport").previousElementSibling;
    //=========This code for "Blueprint preview zoom controls"=========
    const zoomControls=document.createElement("span");zoomControls.className="dga_forger_inline";zoomControls.innerHTML='<button type="button" class="dga_btn dga_btn_secondary" id="dga_forger_zoom_out" aria-label="Zoom out">🔍−</button><span id="dga_forger_zoom_label">100%</span><button type="button" class="dga_btn dga_btn_secondary" id="dga_forger_zoom_in" aria-label="Zoom in">🔍+</button><button type="button" class="dga_btn dga_btn_secondary" id="dga_forger_zoom_reset">Reset</button>';toolbar.appendChild(zoomControls);
    //=========This code for "Blueprint preview zoom controls"=========
    //=========This code for "Separate centered preview filter row"=========
    const filters=document.createElement("div");filters.id="dga_forger_preview_filters_row";filters.className="dga_forger_preview_filters_row";toolbar.after(filters);
    //=========This code for "Preview grid controls and overlay"=========
    const gridControls=document.createElement("div");gridControls.className="dga_forger_preview_grid_controls";gridControls.innerHTML='<label><input type="checkbox" id="dga_forger_grid_visible"> Grid</label><label><input type="checkbox" id="dga_forger_grid_snap"> Snap</label><label>Grid Size <input type="number" id="dga_forger_grid_size" value="20" min="2" step="1"> px</label><label>Snap Anchor <select id="dga_forger_grid_anchor"><option value="corner">Top-Left Corner</option><option value="center">Cell Center</option></select></label>';filters.after(gridControls);
    const gridOverlay=document.createElementNS("http://www.w3.org/2000/svg","svg");gridOverlay.id="dga_forger_grid_overlay";gridOverlay.setAttribute("aria-hidden","true");gridOverlay.setAttribute("preserveAspectRatio","none");$("dga_forger_preview").appendChild(gridOverlay);
    //=========This code for "Preview grid controls and overlay"=========
    //=========This code for "Separate centered preview filter row"=========
    const footer=document.createElement("div");footer.className="dga_forger_hd_footer";footer.appendChild($("dga_forger_hd"));$("dga_forger_preview_viewport").parentElement.appendChild(footer);
    const live=document.createElement("label");live.className="dga_forger_inline_chk";live.innerHTML='<input type="checkbox" id="dga_forger_live_fx" checked> ▶ Live FX';$("dga_forger_live_fx")?.remove();
    //=========This code for "Preview category filters"=========
    [["image","Images"],["weather","Weather"],["light","Lights"],["text","Text"]].forEach(([id,label])=>{const item=document.createElement("label"),checkbox=document.createElement("input");item.className="dga_forger_inline_chk";checkbox.type="checkbox";checkbox.id="dga_forger_filter_"+id;checkbox.checked=true;checkbox.onchange=drawPreview;item.append(checkbox,document.createTextNode(label));filters.appendChild(item);});filters.appendChild(live);$("dga_forger_live_fx").onchange=drawPreview;
    //=========This code for "Center preview filters and relocate HD inspect"=========
    //=========This code for "Preview category filters"=========
    //=========This code for "Marquee selection on empty card canvas"=========
    const previewViewport=$("dga_forger_preview_viewport"),previewWrap=$("dga_forger_preview");
    previewViewport.addEventListener("pointerdown",(event)=>{
      //=========This code for "Keep paint gestures out of marquee selection"=========
      if(event.button!==0 || event.target.closest(".dga_grunge_paint_surface,.dga_forger_hit,.dga_forger_reticle,.dga_forger_handle,.dga_forger_rotate_handle"))return;
      //=========This code for "Keep paint gestures out of marquee selection"=========
      event.preventDefault();const startX=event.clientX,startY=event.clientY,existing=event.shiftKey?state.selectedIndices.slice():[];
      const box=document.createElement("div");box.style.cssText="position:absolute;border:1px dashed #38bdf8;background:rgba(56,189,248,.12);pointer-events:none;z-index:20";
      previewWrap.appendChild(box);previewViewport.setPointerCapture(event.pointerId);let moved=false;
      const move=(e)=>{const rect=previewWrap.getBoundingClientRect(),l=Math.min(startX,e.clientX),top=Math.min(startY,e.clientY),r=Math.max(startX,e.clientX),bottom=Math.max(startY,e.clientY);moved=Math.abs(e.clientX-startX)>3 || Math.abs(e.clientY-startY)>3;box.style.left=(l-rect.left)+"px";box.style.top=(top-rect.top)+"px";box.style.width=(r-l)+"px";box.style.height=(bottom-top)+"px";};
      //=========This code for "Clear selection and close docks on background click"=========
      const finish=(e)=>{previewViewport.removeEventListener("pointermove",move);previewViewport.removeEventListener("pointerup",finish);previewViewport.removeEventListener("pointercancel",finish);box.remove();const left=Math.min(startX,e.clientX),right=Math.max(startX,e.clientX),top=Math.min(startY,e.clientY),bottom=Math.max(startY,e.clientY),selected=existing.slice();if(moved){previewWrap.querySelectorAll(".dga_forger_hit,.dga_forger_reticle").forEach((hit)=>{const rect=hit.getBoundingClientRect(),index=Number(hit.dataset.layerIndex);if(Number.isInteger(index) && rect.right>=left && rect.left<=right && rect.bottom>=top && rect.top<=bottom && !selected.includes(index))selected.push(index);});if($("dga_forger_filter_weather")?.checked!==false)currentStack().layers.forEach((layer,index)=>{if(layer?.type==="weather" && layer.visible!==false && !selected.includes(index))selected.push(index);});}if(moved){const expanded=window.DGA_Grouping.expand(currentStack(),selected);selected.splice(0,selected.length,...expanded);}if(!moved){selected.length=0;[properties,stack].forEach(dock=>{if(dock.dataset.pinned!=="true"){dock.dataset.open="false";dock.dgaDisplay();}});}state.selectedIndices=selected;state.primeIndex=selected[0] ?? null;const layer=currentStack().layers[state.primeIndex];state.selectedOverlay=layer?{kind:layer.type==="text"?"zone":"layer",keyOrIndex:layer.type==="text"?layer.zone_key:state.primeIndex,face:state.face}:null;if(!selected.length && properties.dataset.pinned!=="true"){properties.dataset.open="false";properties.dgaDisplay();}refreshSelectedInspector();updateLayerSelection();refreshPreviewSelection();};
      //=========This code for "Clear selection and close docks on background click"=========
      previewViewport.addEventListener("pointermove",move);previewViewport.addEventListener("pointerup",finish);previewViewport.addEventListener("pointercancel",finish);
    });
    //=========This code for "Marquee selection on empty card canvas"=========
  }
  //=========This code for "Collapsible pinned blueprint layer and property docks"=========

  return { initComponentForger };
};

//=========This code for "Shared visual alignment grid builder for Forger and CAD"=========
window.DGA_SharedAlignmentGrid = {
  render(container, onAction, options = {}) {
    container.replaceChildren();
    container.classList.add("dga_forger_alignment_grid");
    const common = [["left","⬅️","Left","Align Left"],["center_h","↔️","Center","Align Horizontal Center"],["right","➡️","Right","Align Right"],["top","⬆️","Top","Align Top"],["center_v","↕️","Middle","Align Vertical Middle"],["bottom","⬇️","Bottom","Align Bottom"],["distribute_h","⬌","Dist H","Distribute Horizontally"],["distribute_v","⬍","Dist V","Distribute Vertically"],["width","◫","Match W","Match Width to Anchor"],["height","⊟","Match H","Match Height to Anchor"]];
    const items = options.mode === "cad" ? [["left","⬅️","Left","Align Left (Alt+L)"],["center_h","↔️","Center","Align Horizontal Center (Alt+C)"],["right","➡️","Right","Align Right (Alt+R)"],["top","⬆️","Top","Align Top (Alt+T)"],["center_v","↕️","Middle","Align Vertical Middle (Alt+M)"],["bottom","⬇️","Bottom","Align Bottom (Alt+B)"],["distribute_h","⬌","Dist H","Distribute Spacing H (Alt+Shift+H)"],["distribute_v","⬍","Dist V","Distribute Spacing V (Alt+Shift+V)"],...common.slice(8),["size","⛶","Match Both","Match Width & Height to Anchor"],["table_center","🎯","Center Tbl","Center on Table Bounds"]] : [...common,["card_h","🎯","Card H","Center Horizontally on Card"],["card_v","🎯","Card V","Center Vertically on Card"]];
    items.forEach(([action,icon,label,title])=>{const button=document.createElement("button"),symbol=document.createElement("span"),text=document.createElement("span");button.type="button";button.className="dga_btn dga_btn_secondary";button.title=title;symbol.textContent=icon;text.textContent=label;button.append(symbol,text);button.addEventListener("click",()=>onAction(action));container.appendChild(button);});
  }
};
//=========This code for "Shared visual alignment grid builder for Forger and CAD"=========
