"use strict";
window.DGA_ForgerTemplateView = function (getContext) {
  function renderTemplate() {
    const { state, $, value, number, clone, currentStack, syncStackZones, checkSavedStatus, updateBordersSummary, options, paintPatternSwatch, showShadowFields, updateFontSelect, renderLayerLists, updateButtons, drawPreview, syncLegacyBorder, readShadowFields, rememberTemplateFont, forgerWidgets } = getContext();
    //=========This code for "Ensure displayed layers have element IDs"=========
    if(state.template)syncStackZones(currentStack());
    checkSavedStatus();
    //=========This code for "Ensure displayed layers have element IDs"=========
    if (!state.template || !$('dga_forger_tpl_id')) return;
    const t=state.template, s=currentStack();
    $("dga_forger_tpl_id").value=t.template_id || "";
    if($("dga_forger_tpl_card_type"))$("dga_forger_tpl_card_type").value=t.card_type_name || "";
    //=========This code for "Allow template ID editing"=========
    $("dga_forger_tpl_id").disabled=false;
    //=========This code for "Allow template ID editing"=========
    $("dga_forger_width").value=t.canvas_width; $("dga_forger_height").value=t.canvas_height;
    $("dga_forger_shape").value=s.shape || "rect"; $("dga_forger_sides").value=s.sides ?? 6; $("dga_forger_angle").value=s.shape_angle ?? 0; $("dga_forger_radius").value=s.border_radius ?? 16;
    $("dga_forger_polygon_fields").hidden=s.shape!=="polygon"; $("dga_forger_radius_field").hidden=s.shape!=="rounded_rect";
    //=========This code for "Render base color without removed border inputs"=========
    $("dga_forger_base").value=s.base_color || "";
    //=========This code for "Render base color without removed border inputs"=========
    //=========This code for "Show card border layer summary"=========
    updateBordersSummary(s);
    //=========This code for "Show card border layer summary"=========
    //=========This code for "Display active base pattern"=========
    const patternOptions=[["","None"],...(window.DGA_FXEngine?.getPatternPresets?.() || []).map(p=>[p.id,p.label])];if(s.base_pattern && !patternOptions.some(([id])=>id===s.base_pattern))patternOptions.push([s.base_pattern,s.base_pattern+" (unavailable)"]);$("dga_forger_base_pattern").innerHTML=options(patternOptions);$("dga_forger_base_pattern").value=s.base_pattern || "";paintPatternSwatch();
    //=========This code for "Display active base pattern"=========
    //=========This code for "Display current card shadow controls"=========
    showShadowFields("dga_forger_card",s);
    //=========This code for "Display current card shadow controls"=========
    //=========This code for "Show background image and synced color swatches"=========
    $("dga_forger_base_image_url").value = s.base_image_url || "";
    //=========This code for "Refresh only the existing base swatch"=========
    $("dga_forger_base").dispatchEvent(new Event("forger-sync-swatch"));
    //=========This code for "Refresh only the existing base swatch"=========
    //=========This code for "Show background image and synced color swatches"=========
    //=========This code for "Shared tile snap and active face labels"=========
    $("dga_forger_snap").value=t.layer_stack_config.tile_snap_mode || "none";
    $("dga_forger_preview_face").value=state.face;
    const stackTitle=$("dga_forger_stack_dock")?.querySelector("strong"),blueprintTitle=$("dga_forger_blueprint_dock")?.querySelector("strong");if(stackTitle)stackTitle.textContent="📚 Ordered Layers — "+(state.face==="back"?"Back":"Front")+" Face (Z-Stack)";if(blueprintTitle)blueprintTitle.textContent="🎴 Card Blueprint — "+(state.face==="back"?"Back":"Front")+" Face";
    //=========This code for "Shared tile snap and active face labels"=========
    //=========This code for "Keep current blueprint font in the dropdown"=========
    const font=(t.layer_stack_config.font_faces || [])[0] || {}; updateFontSelect("dga_forger_font_family",font.family || "Segoe UI",font.url); $("dga_forger_font_url").value=font.url || "";
    //=========This code for "Full width blueprint font preview"=========
    const fontPreview=$("dga_forger_font_family_preview"),fontRow=$("dga_forger_font_family")?.closest(".dga_forger_blueprint_row");if(fontPreview && fontRow && fontPreview.parentElement!==fontRow.parentElement)fontRow.after(fontPreview);
    //=========This code for "Full width blueprint font preview"=========
    //=========This code for "Keep current blueprint font in the dropdown"=========
    $("dga_forger_edit_face").value=state.face;
    const b=t.layer_stack_config.back_template;
    $("dga_forger_back_mode").value=!b ? "static_url" : b.mirror_front ? "mirror_front" : "templated";
    $("dga_forger_back_url").value=t.back_image_url || "";
    //=========This code for "Show static back image only in static mode"=========
    $("dga_forger_back_url").closest("label").hidden=value("dga_forger_back_mode")!=="static_url";
    //=========This code for "Show static back image only in static mode"=========
    //=========This code for "Sync template Animate-on-Table checkbox"=========
    const animEl=$("dga_forger_tpl_animate_on_table");if(animEl){animEl.checked=Boolean(t.layer_stack_config?.animate_on_table);if(!animEl.dataset.dgaBound){animEl.dataset.dgaBound="1";animEl.addEventListener("change",()=>syncTemplate());}}
    //=========This code for "Sync template Animate-on-Table checkbox"=========
    //=========This code for "Blueprint Show Element IDs toggle"=========
    const animWrap=$("dga_forger_tpl_animate_wrap");
    if(animWrap && !$("dga_forger_show_ids_wrap")){
      const idsWrap=document.createElement("label");
      idsWrap.className="dga_forger_inline_chk";
      idsWrap.id="dga_forger_show_ids_wrap";
      idsWrap.innerHTML='<input type="checkbox" id="dga_forger_show_element_ids"> 🏷️ Show Element IDs';
      animWrap.after(idsWrap);
    }
    const showIdsEl=$("dga_forger_show_element_ids");
    if(showIdsEl){
      showIdsEl.checked=Boolean(state.showElementIds);
      if(!showIdsEl.dataset.dgaBound){
        showIdsEl.dataset.dgaBound="1";
        showIdsEl.addEventListener("change",()=>{
          state.showElementIds=showIdsEl.checked;
          drawPreview(true);
        });
      }
    }
    //=========This code for "Blueprint Show Element IDs toggle"=========
    //=========This code for "Template Blueprint plain-English AI description"=========
    const animRow=animWrap?.parentElement;
    if(animRow && !$("dga_forger_tpl_ai_desc_wrap")){
      const descWrap=document.createElement("label");
      descWrap.className="dga_forger_blueprint_single";
      descWrap.id="dga_forger_tpl_ai_desc_wrap";
      descWrap.textContent="AI Description (Plain English role of this template/HUD)";
      const descInput=document.createElement("textarea");
      descInput.id="dga_forger_tpl_ai_description";
      descInput.rows=2;
      descInput.placeholder="Describe what this template or HUD does in gameplay (e.g., 'Player combat HUD showing HP, energy, and End Turn button')...";
      descWrap.appendChild(descInput);
      animRow.after(descWrap);
    }
    const tplDescEl=$("dga_forger_tpl_ai_description");
    if(tplDescEl){
      tplDescEl.value=t.layer_stack_config?.ai_description || "";
      if(!tplDescEl.dataset.dgaBound){
        tplDescEl.dataset.dgaBound="1";
        tplDescEl.addEventListener("input",()=>syncTemplate());
      }
    }
    //=========This code for "Template Blueprint plain-English AI description"=========
    //=========This code for "Mount Interactive Control and 6-State Trigger Editor in Blueprint dock"=========
    const sizeSelect=$("dga_forger_size");
    if(sizeSelect && !sizeSelect.dataset.dgaWidgetSizeBound){
      sizeSelect.dataset.dgaWidgetSizeBound="1";
      sizeSelect.addEventListener("change",()=>{
        const label=sizeSelect.selectedOptions?.[0]?.textContent || "";
        const autoType=/Action Button/i.test(label)?"button":/Dropdown Selector/i.test(label)?"dropdown":/Toggle Switch/i.test(label)?"toggle":/Number Counter/i.test(label)?"counter":"";
        const typeSel=$("dga_forger_tpl_widget_type");
        if(autoType && typeSel && typeSel.value!==autoType){
          typeSel.value=autoType;
          typeSel.dispatchEvent(new Event("change",{bubbles:true}));
        }
      });
    }
    const widgetAnchor=$("dga_forger_tpl_ai_desc_wrap") || animRow;
    if(widgetAnchor && forgerWidgets?.mountTemplateWidgetPanel){
      forgerWidgets.mountTemplateWidgetPanel(widgetAnchor);
    }
    //=========This code for "Mount Interactive Control and 6-State Trigger Editor in Blueprint dock"=========
    renderLayerLists(); updateButtons(); drawPreview();
  }
  function syncTemplate() {
    const { state, $, value, number, clone, currentStack, syncStackZones, checkSavedStatus, updateBordersSummary, options, paintPatternSwatch, showShadowFields, updateFontSelect, renderLayerLists, updateButtons, drawPreview, syncLegacyBorder, readShadowFields, rememberTemplateFont, forgerWidgets } = getContext();
    const t=state.template, s=currentStack();
    t.template_id=value("dga_forger_tpl_id").trim();
    if($("dga_forger_tpl_card_type"))t.card_type_name=value("dga_forger_tpl_card_type").trim();
    t.canvas_width=Math.max(1,number("dga_forger_width",750)); t.canvas_height=Math.max(1,number("dga_forger_height",1050));
    s.shape=value("dga_forger_shape"); s.sides=Math.max(3,Math.min(24,number("dga_forger_sides",6))); s.shape_angle=number("dga_forger_angle",0); s.border_radius=Math.max(0,number("dga_forger_radius",16));
    //=========This code for "Share shape geometry between template faces"=========
    const front=t.layer_stack_config,back=front.back_template;for(const key of ["shape","sides","shape_angle","border_radius"]){front[key]=s[key];if(back && !back.mirror_front)back[key]=s[key];}
    //=========This code for "Share shape geometry between template faces"=========
    //=========This code for "Sync base and legacy border from border layers"=========
    s.base_color=value("dga_forger_base");t.layer_stack_config.tile_snap_mode=value("dga_forger_snap");syncLegacyBorder(s);
    //=========This code for "Sync base and legacy border from border layers"=========
    //=========This code for "Store selected face base pattern"=========
    s.base_pattern=value("dga_forger_base_pattern");
    //=========This code for "Store selected face base pattern"=========
    //=========This code for "Save card shadow controls"=========
    readShadowFields("dga_forger_card",s);
    //=========This code for "Save card shadow controls"=========
    //=========This code for "Save selected background image in the face stack"=========
    s.base_image_url = value("dga_forger_base_image_url").trim();
    //=========This code for "Save selected background image in the face stack"=========
    const family=value("dga_forger_font_family").trim(), url=value("dga_forger_font_url").trim();
    //=========This code for "Preserve fonts used by other text zones"=========
    if (family) rememberTemplateFont(family,url,true);
    //=========This code for "Preserve fonts used by other text zones"=========
    //=========This code for "Store empty back image URL as a string"=========
    t.back_image_url=value("dga_forger_back_url").trim();
    //=========This code for "Store empty back image URL as a string"=========
    //=========This code for "Export legacy text fields from ordered layers"=========
    syncStackZones(t.layer_stack_config);if(t.layer_stack_config.back_template && !t.layer_stack_config.back_template.mirror_front)syncStackZones(t.layer_stack_config.back_template);
    t.text_zones_config=clone(t.layer_stack_config.text_zones || {});
    //=========This code for "Sync template Animate-on-Table checkbox"=========
    const animEl=$("dga_forger_tpl_animate_on_table");if(animEl?.checked)t.layer_stack_config.animate_on_table=true;else delete t.layer_stack_config.animate_on_table;
    //=========This code for "Sync template Animate-on-Table checkbox"=========
    //=========This code for "Persist Template Blueprint AI description"=========
    const tplDesc=($("dga_forger_tpl_ai_description")?.value || "").trim();
    if(tplDesc)t.layer_stack_config.ai_description=tplDesc;
    else delete t.layer_stack_config.ai_description;
    //=========This code for "Persist Template Blueprint AI description"=========
    //=========This code for "Sync Interactive Control and 6-State Trigger settings"=========
    forgerWidgets?.syncTemplateWidgetConfig?.(t.layer_stack_config);
    //=========This code for "Sync Interactive Control and 6-State Trigger settings"=========
    checkSavedStatus();
    //=========This code for "Export legacy text fields from ordered layers"=========
  }
  //=========This code for "Prime layer selection and stack reorder"=========
  return { renderTemplate, syncTemplate };
};
