"use strict";
window.DGA_ForgerInspector = function ({ state, $, value, number, currentStack, zones, clone, cleanLayerId, syncStackZones, forgerValidation, recordHistory, renderLayerLists, renderTemplate, drawPreview, buildPatternShapeFields, readPatternShapeFields, buildIconArrayFields, readIconArrayFields, buildFxFields, field, select, button, setupImageSizing, bindImageTrim, openPicker, openFontPicker, updateFontSelect, rememberTemplateFont, shadowMarkup, initShadowFields, readShadowFields, openFxStudio, openAnimation, closeDialog, grunge }) {
  //=========This code for "Element property folder tabs"=========
  function mountPropertyFolders(area,kind){
    const titles=["Appearance","Box & Border","Shadows","Animation"],sections=titles.map(title=>({title,nodes:[]})),details=Array.from(area.querySelectorAll(":scope > details.dga_forger_property_group"));
    if(details.length){details.forEach((detail,index)=>{if(sections[index])sections[index].nodes.push(detail.querySelector(":scope > div"));});}
    else {const get=id=>$(id)?.closest("label"),add=(i,node)=>{if(node && area.contains(node) && !sections.some(section=>section.nodes.includes(node)))sections[i].nodes.push(node);};
      //=========This code for "Image box and border folder fields"=========
      if(kind==="image"){["dga_fi_rotation","dga_fi_opacity","dga_fi_blend","dga_fi_image_fit"].forEach(id=>add(0,get(id)));["dga_fi_image_bg","dga_fi_image_border_width","dga_fi_image_border_color","dga_fi_image_padding","dga_fi_image_radius"].forEach(id=>add(1,get(id)));}
      //=========This code for "Image box and border folder fields"=========
      if(kind==="pattern"){["dga_fi_pattern_rotation","dga_fi_pattern_opacity","dga_fi_pattern_blend","dga_fi_pattern_fill","dga_fi_pattern_pattern"].forEach(id=>add(0,get(id)));["dga_fi_pattern_border_width","dga_fi_pattern_border_color"].forEach(id=>add(1,get(id)));}
      if(kind==="icon_array"){["arrangement","anchor_align","spacing_x","spacing_y","arc_radius","start_angle","step_angle","default_icon","icon_scale","preview_count","socket_url"].forEach(id=>add(0,get("dga_fi_array_"+id)));add(0,$("dga_fi_array_pick"));}
      add(2,$("dga_fi_shadow_blur")?.closest(".dga_forger_shadow_row")?.parentElement);add(3,$("dga_fi_animation"));
    }
    window.DGA_ForgerFolderTabs(area,sections);details.forEach(detail=>detail.remove());
  }
  //=========This code for "Element property folder tabs"=========
  function compactInspector(area,kind){area.classList.add("dga_forger_props_compact");const prefix=kind==="pattern"?"dga_fi_pattern_":kind==="icon_array"?"dga_fi_array_":"dga_fi_",ids=kind==="zone"?["x","y","width","size"]:["x","y","width","height"],nodes=ids.map(id=>$(prefix+id)?.closest("label"));if(nodes.every(Boolean)){const row=document.createElement("div");row.className="dga_forger_xywh_row";nodes[0].before(row);nodes.slice(0,3).forEach(n=>row.appendChild(n));if(kind==="image" || kind==="pattern"){row.classList.add("dga_forger_ratio_row");let lock=$("dga_fi_lock_ratio");if(kind==="pattern"){lock=document.createElement("button");lock.type="button";lock.id="dga_fi_lock_ratio";lock.className="dga_btn dga_btn_secondary dga_forger_link_btn dga_forger_pin_active";lock.title="Constrain Proportions";lock.textContent="🔗";let ratio=(Number($(prefix+"width").value)||1)/(Number($(prefix+"height").value)||1),active=true;lock.onclick=()=>{active=!active;ratio=(Number($(prefix+"width").value)||1)/(Number($(prefix+"height").value)||1);lock.classList.toggle("dga_forger_pin_active",active);};$(prefix+"width").addEventListener("input",()=>{if(active)$(prefix+"height").value=Math.max(1,Math.round(Number($(prefix+"width").value)/ratio));});$(prefix+"height").addEventListener("input",()=>{if(active)$(prefix+"width").value=Math.max(1,Math.round(Number($(prefix+"height").value)*ratio));});}lock.classList.add("dga_forger_link_btn");row.appendChild(lock);}row.appendChild(nodes[3]);}
    if(kind==="pattern"){const shape=$(prefix+"shape")?.closest("label"),id=$(prefix+"id")?.closest("label"),sides=$(prefix+"sides")?.closest("label"),angle=$(prefix+"angle")?.closest("label"),radius=$(prefix+"radius")?.closest("label");if(shape && id && sides && angle && radius){const conditional=document.createElement("div");conditional.className="dga_forger_grid dga_forger_span_all";shape.after(conditional);conditional.append(radius,sides,angle);}const rotation=$(prefix+"rotation")?.closest("label"),numeric=$(prefix+"rotation_number")?.closest("label");if(rotation && numeric){const span=document.createElement("span");span.className="dga_forger_inline";rotation.appendChild(span);span.append($(prefix+"rotation"),$(prefix+"rotation_number"));$(prefix+"rotation_number").style.cssText="width:52px;flex:0 0 52px";numeric.remove();}const pat=$(prefix+"pattern")?.closest("label"),button=$(prefix+"configure"),canvas=button?.previousElementSibling;if(pat && button && canvas){const line=document.createElement("span");line.className="dga_forger_inline";pat.appendChild(line);line.append($(prefix+"pattern"),canvas,button);canvas.style.width=canvas.style.height="28px";button.textContent="⚙️";}const fill=$(prefix+"fill")?.parentElement?.querySelector("button");if(fill)fill.textContent="✕";
      const borderWidth=$(prefix+"border_width")?.closest("label"),borderColor=$(prefix+"border_color")?.closest("label"),animation=$("dga_fi_animation");if(borderWidth && borderColor && animation){const group=document.createElement("div");group.className="dga_forger_grid";group.style.gap="6px";borderWidth.before(group);group.append(borderWidth,borderColor);group.after(animation);}const shadowStart=animation?.nextElementSibling;if(shadowStart){const block=document.createElement("div");block.className="dga_forger_span_all";animation.after(block);while(block.nextSibling)block.appendChild(block.nextSibling);}}
    if(kind==="image"){const rotation=$("dga_fi_rotation")?.closest("label"),numeric=$("dga_fi_rotation_number")?.closest("label");if(rotation && numeric){const row=document.createElement("span");row.className="dga_forger_inline";rotation.appendChild(row);row.append($("dga_fi_rotation"),$("dga_fi_rotation_number"));$("dga_fi_rotation_number").style.cssText="width:52px;flex:0 0 52px";numeric.remove();}}
  }
  //=========This code for "Organize compact inspector coordinate controls"=========
  //=========This code for "Plain-English AI description field helper for template elements"=========
  function appendAiDescriptionField(container, initialValue, onChange) {
    const wrap = document.createElement("label");
    wrap.className = "dga_forger_span_all";
    wrap.style.gridColumn = "1/-1";
    wrap.textContent = "AI Role / Behavior (Plain English)";
    const input = document.createElement("textarea");
    input.id = "dga_fi_ai_description";
    input.rows = 2;
    input.placeholder = "Describe what this element does in gameplay (e.g., 'Clicking ends turn', 'Shows remaining HP')...";
    input.style.cssText = "min-height:46px;resize:vertical";
    input.value = initialValue || "";
    if (typeof onChange === "function") {
      input.addEventListener("input", () => onChange(input.value.trim()));
    }
    wrap.appendChild(input);
    container.appendChild(wrap);
    return input;
  }
  //=========This code for "Plain-English AI description field helper for template elements"=========
  function openInspector(type,key,options={}) {
    //=========This code for "Open selected element properties without scrolling"=========
    const revealDock=()=>{if(options.preserveDock)return;const dock=$("dga_forger_properties_dock");if(dock.dataset.open!=="true"){dock.dataset.open="true";dock.dgaDisplay();}};
    //=========This code for "Open selected element properties without scrolling"=========
    const original=type==="layer"?currentStack().layers[key]:zones()[key]; if(!original)return;
    state.inspector={type,key,draft:clone(original)};
    const area=$("dga_forger_inspector_fields");
    //=========This code for "Live selected element properties"=========
    area.oninput=null;area.onchange=null;area.classList.add("dga_forger_props_compact");
    //=========This code for "Interactive socket layer properties"=========
    //=========This code for "Grunge brush layer inspector"=========
    if(type==="layer" && original.type==="grunge"){grunge.editor(original,area);revealDock();return;}
    //=========This code for "Grunge brush layer inspector"=========
    if(type==="layer" && original.type==="socket"){
      //=========This code for "Action Button inspector options and visual styling"=========
      const kinds=[["card_slot","Card Slot"],["token_station","Token Station"],["snap_connector","Snap Connector"],["deck_zone","Deck Zone"],["draw_bag_zone","Draw Bag Zone"],["button","Action Button"]],accepts=[["card","Card"],["token","Token"],["tile","Tile"],["any","Any"],["none","None (Button)"]];
      //=========This code for "Action Button inspector options and visual styling"=========
      //=========This code for "Template-linked socket proportions and aspect lock"=========
      //=========This code for "Clean aligned Interactive Zone inspector layout"=========
      area.innerHTML='<div style="grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px">'+select("Match Template Proportions","dga_fi_socket_match_tpl",[["","Custom / Freeform Area"],...(state.templates || []).map(t=>[t.template_id,t.template_id+" ("+t.canvas_width+"×"+t.canvas_height+")"])])+field("Element ID","dga_fi_socket_id")+'</div>'
        +'<div style="grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px">'+select("Zone Kind","dga_fi_socket_kind",kinds)+select("Accepts","dga_fi_socket_accepts",accepts)+'</div>'
        //=========This code for "Compact fit for Interactive Zone coordinates and labels"=========
        +'<div style="grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px">'+field("X","dga_fi_x","number")+field("Y","dga_fi_y","number")+'</div>'
        +'<div style="grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) 28px minmax(0,1fr);gap:6px;align-items:end">'+field("Width","dga_fi_width","number",'min="1"')+'<button type="button" id="dga_fi_socket_lock_ratio" class="dga_btn dga_btn_secondary dga_forger_link_btn" title="Lock Socket Proportions">🔗</button>'+field("Height","dga_fi_height","number",'min="1"')+'</div>'
        +'<div style="grid-column:1/-1">'+field("Rotation (°)","dga_fi_rotation","number")+'</div>'
        +'<div style="grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px">'+field("Label (EN)","dga_fi_socket_label_en")+field("Label (AR)","dga_fi_socket_label_ar")+'</div>'
        //=========This code for "Stack Layout Mode & Tuck Step Controls for card_slot Sockets"=========
        +'<div id="dga_fi_socket_slot_layout_wrap" style="grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px">'+select("Stack Layout","dga_fi_socket_layout_mode",[["top_card","Top Card Stack"],["row","Horizontal Row"],["cascade","Overlapping Cascade"],["tucked_stack","Tucked / Clipped Stack"]])+field("Tuck Step (px)","dga_fi_socket_tuck_step","number",'min="1" max="500"')+'</div>'
        //=========This code for "Stack Layout Mode & Tuck Step Controls for card_slot Sockets"=========
        //=========This code for "Action Button inspector options and visual styling"=========
        +'<div id="dga_fi_socket_btn_styles" style="grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px">'+field("Button Fill Color","dga_fi_socket_btn_bg")+field("Button Text Color","dga_fi_socket_btn_color")+field("Button Border Color","dga_fi_socket_btn_border")+field("Font Size (px)","dga_fi_socket_btn_font_size","number",'min="8" max="72"')+field("Corner Radius (px)","dga_fi_socket_btn_radius","number",'min="0" max="100"')+'</div>'
        //=========This code for "Action Button inspector options and visual styling"=========
        //=========This code for "Compact fit for Interactive Zone coordinates and labels"=========
        ;
      //=========This code for "Clean aligned Interactive Zone inspector layout"=========
      const values={dga_fi_socket_match_tpl:original.match_template_id || "",dga_fi_socket_id:original.element_id || "",dga_fi_socket_kind:original.socket_kind || "card_slot",dga_fi_socket_accepts:original.accepts || "card",dga_fi_x:original.x ?? 0,dga_fi_y:original.y ?? 0,dga_fi_width:original.width ?? 120,dga_fi_height:original.height ?? 168,dga_fi_rotation:original.rotation ?? 0,dga_fi_socket_label_en:original.label_en || "",dga_fi_socket_label_ar:original.label_ar || "",dga_fi_socket_layout_mode:original.layout_mode || "top_card",dga_fi_socket_tuck_step:original.tuck_step ?? 24};
      Object.entries(values).forEach(([id,val])=>{$(id).value=val;});
      //=========This code for "Action Button inspector options and visual styling"=========
      const buttonValues={dga_fi_socket_btn_bg:original.bg_color || "#1e3a8a",dga_fi_socket_btn_color:original.text_color || "#ffffff",dga_fi_socket_btn_border:original.border_color || "#38bdf8",dga_fi_socket_btn_font_size:original.font_size ?? 14,dga_fi_socket_btn_radius:original.border_radius ?? 8};
      Object.entries(buttonValues).forEach(([id,val])=>{$(id).value=val;});
      for(const [id,fallback] of [["dga_fi_socket_btn_bg","#1e3a8a"],["dga_fi_socket_btn_color","#ffffff"],["dga_fi_socket_btn_border","#38bdf8"]]){const input=$(id),wrap=document.createElement("span"),swatch=document.createElement("input");wrap.className="dga_forger_inline";input.before(wrap);wrap.append(input,swatch);swatch.type="color";swatch.setAttribute("aria-label",input.closest("label")?.firstChild?.textContent || "Color");swatch.value=/^#[0-9a-f]{6}$/i.test(input.value)?input.value:fallback;swatch.addEventListener("input",()=>{input.value=swatch.value;});input.addEventListener("input",()=>{if(/^#[0-9a-f]{6}$/i.test(input.value))swatch.value=input.value;});}
      const syncButtonStyleVisibility=()=>{const styles=$("dga_fi_socket_btn_styles"),hidden=value("dga_fi_socket_kind")!=="button";styles.hidden=hidden;styles.style.display=hidden?"none":"grid";const slotWrap=$("dga_fi_socket_slot_layout_wrap"),isCardSlot=value("dga_fi_socket_kind")==="card_slot";if(slotWrap){slotWrap.hidden=!isCardSlot;slotWrap.style.display=isCardSlot?"grid":"none";}const tuckLbl=$("dga_fi_socket_tuck_step")?.closest("label");if(tuckLbl){tuckLbl.style.display=isCardSlot && value("dga_fi_socket_layout_mode")==="tucked_stack"?"":"none";}};syncButtonStyleVisibility();
      $("dga_fi_socket_layout_mode")?.addEventListener("change",syncButtonStyleVisibility);
      $("dga_fi_socket_kind").addEventListener("change",()=>{if(value("dga_fi_socket_kind")==="button"){$("dga_fi_socket_accepts").value="none";if(!value("dga_fi_socket_label_en").trim() && !value("dga_fi_socket_label_ar").trim()){$("dga_fi_socket_label_en").value="Button";$("dga_fi_socket_label_ar").value="زر";}}syncButtonStyleVisibility();});
      //=========This code for "Action Button inspector options and visual styling"=========
      //=========This code for "Action Button inspector options and visual styling"=========
      //=========This code for "AI description input for sockets and Action Buttons"=========
      appendAiDescriptionField(area, original.ai_description || "");
      //=========This code for "AI description input for sockets and Action Buttons"=========
      const inspector=state.inspector,commit=()=>{if(state.inspector!==inspector || currentStack().layers[key]!==original)return;const id=cleanLayerId(value("dga_fi_socket_id")),valid=!!id && !currentStack().layers.some((layer,index)=>index!==key && layer?.element_id===id);$("dga_fi_socket_id").style.borderColor=valid?"":"#ef4444";if(!valid)return;const before=clone(state.template),numeric=(id,fallback)=>{const text=value(id);return text!=="" && Number.isFinite(Number(text))?Number(text):fallback;};Object.assign(original,{element_id:id,socket_kind:value("dga_fi_socket_kind"),accepts:value("dga_fi_socket_accepts"),match_template_id:value("dga_fi_socket_match_tpl") || null,x:numeric("dga_fi_x",original.x ?? 0),y:numeric("dga_fi_y",original.y ?? 0),width:Math.max(1,numeric("dga_fi_width",original.width ?? 120)),height:Math.max(1,numeric("dga_fi_height",original.height ?? 168)),rotation:numeric("dga_fi_rotation",original.rotation ?? 0),label_en:value("dga_fi_socket_label_en"),label_ar:value("dga_fi_socket_label_ar")});if(original.socket_kind==="card_slot")Object.assign(original,{layout_mode:value("dga_fi_socket_layout_mode") || "top_card",tuck_step:Math.max(1,numeric("dga_fi_socket_tuck_step",24))});else{delete original.layout_mode;delete original.tuck_step;}if(original.socket_kind==="button")Object.assign(original,{bg_color:value("dga_fi_socket_btn_bg").trim(),text_color:value("dga_fi_socket_btn_color").trim(),border_color:value("dga_fi_socket_btn_border").trim(),font_size:Math.max(8,numeric("dga_fi_socket_btn_font_size",14)),border_radius:Math.max(0,numeric("dga_fi_socket_btn_radius",8))});else ["bg_color","text_color","border_color","font_size","border_radius"].forEach(key=>delete original[key]);const socketDesc = value("dga_fi_ai_description").trim();if (socketDesc) original.ai_description = socketDesc;else delete original.ai_description;syncStackZones(currentStack());inspector.draft=clone(original);recordHistory(before);renderLayerLists();drawPreview();};
      //=========This code for "Action Button inspector options and visual styling"=========
      let ratioLocked=!!original.match_template_id;
      const ratioButton=$("dga_fi_socket_lock_ratio"),ratioOf=()=>{const tpl=(state.templates||[]).find(t=>t.template_id===value("dga_fi_socket_match_tpl")),w=Number(tpl?.canvas_width),h=Number(tpl?.canvas_height);return w>0 && h>0?w/h:Math.max(1,Number(value("dga_fi_width"))||120)/Math.max(1,Number(value("dga_fi_height"))||168);};
      let ratio=ratioOf();const refreshLock=()=>{ratioButton.classList.toggle("dga_forger_link_active",ratioLocked);ratioButton.style.color=ratioLocked?"#38bdf8":"";ratioButton.style.borderColor=ratioLocked?"#38bdf8":"";ratioButton.setAttribute("aria-pressed",String(ratioLocked));};refreshLock();
      ratioButton.onclick=()=>{ratioLocked=!ratioLocked;if(ratioLocked)ratio=ratioOf();refreshLock();};
      $("dga_fi_socket_match_tpl").addEventListener("change",()=>{const tpl=(state.templates||[]).find(t=>t.template_id===value("dga_fi_socket_match_tpl"));if(tpl && Number(tpl.canvas_width)>0 && Number(tpl.canvas_height)>0){ratio=Number(tpl.canvas_width)/Number(tpl.canvas_height);ratioLocked=true;$("dga_fi_height").value=Math.max(1,Math.round((Number(value("dga_fi_width"))||120)/ratio));}else ratioLocked=false;refreshLock();commit();});
      //=========This code for "Action Button inspector options and visual styling"=========
      area.oninput=event=>{if(event.target.id==="dga_fi_socket_kind")return;if(ratioLocked && event.target.id==="dga_fi_width" && Number(value("dga_fi_width"))>0)$("dga_fi_height").value=Math.max(1,Math.round(Number(value("dga_fi_width"))/ratio));if(ratioLocked && event.target.id==="dga_fi_height" && Number(value("dga_fi_height"))>0)$("dga_fi_width").value=Math.max(1,Math.round(Number(value("dga_fi_height"))*ratio));commit();};area.querySelectorAll("select").forEach(input=>input.addEventListener("change",commit));
      //=========This code for "Action Button inspector options and visual styling"=========
      //=========This code for "Template-linked socket proportions and aspect lock"=========
      //=========This code for "Keep socket inspector from falling through"=========
      $("dga_fi_socket_id").addEventListener("change",()=>{const id=cleanLayerId(value("dga_fi_socket_id"));if(id)$("dga_fi_socket_id").value=id;});$("dga_forger_inspector_apply").hidden=true;$("dga_forger_inspector_cancel").textContent="Close";revealDock();return;
      //=========This code for "Keep socket inspector from falling through"=========
    }
    //=========This code for "Interactive socket layer properties"=========
    //=========This code for "Edit pattern shape properties live"=========
    if(type==="layer" && original.type==="pattern"){
      let ready=false;const draft=state.inspector.draft;const commit=(notify=false)=>{if(!ready || !state.inspector || state.inspector.draft!==draft)return;const id=draft.element_id;if(!id || currentStack().layers.some((item,i)=>i!==key && item.element_id===id)){if(notify)forgerValidation("Enter a unique element ID.","2. Component Forger → 🎛️ Element Properties → Element ID.");return;}const before=clone(state.template);currentStack().layers[key]=clone(draft);recordHistory(before);renderLayerLists();drawPreview();};
      //=========This code for "Pattern property folders"=========
      buildPatternShapeFields(area,draft,"dga_fi_pattern",true,()=>commit());compactInspector(area,"pattern");
      //=========This code for "AI description input for pattern layers"=========
      appendAiDescriptionField(area, draft.ai_description || "", (desc) => {
        if (desc) draft.ai_description = desc;
        else delete draft.ai_description;
        commit(false);
      });
      //=========This code for "AI description input for pattern layers"=========
      mountPropertyFolders(area,"pattern");ready=true;state.inspector.applyPattern=()=>{readPatternShapeFields(draft,"dga_fi_pattern",true);commit(true);};$("dga_forger_inspector_apply").hidden=false;$("dga_forger_inspector_apply").onclick=state.inspector.applyPattern;$("dga_forger_inspector_cancel").textContent="Close";revealDock();return;
      //=========This code for "Pattern property folders"=========
    }
    //=========This code for "Edit pattern shape properties live"=========
    //=========This code for "Inspect icon array properties"=========
    if(type==="layer" && original.type==="icon_array"){
      //=========This code for "Structured validation guidance"=========
      //=========This code for "Live icon array properties and inline ID validation"=========
      //=========This code for "Icon array property folders"=========
      let ready=false;const draft=state.inspector.draft;const commit=(notify=false)=>{if(!ready)return;readIconArrayFields(draft,"dga_fi_array");const valid=!!draft.element_id && !currentStack().layers.some((item,i)=>i!==key && item.element_id===draft.element_id);$("dga_fi_array_element_id").style.borderColor=valid?"":"#ef4444";if(!valid){if(notify)forgerValidation("Enter a unique element ID.");return;}const before=clone(state.template);currentStack().layers[key]=clone(draft);recordHistory(before);renderLayerLists();drawPreview();};buildIconArrayFields(area,draft,"dga_fi_array",()=>commit());compactInspector(area,"icon_array");
      //=========This code for "AI description input for icon array layers"=========
      appendAiDescriptionField(area, draft.ai_description || "", (desc) => {
        if (desc) draft.ai_description = desc;
        else delete draft.ai_description;
        commit(false);
      });
      //=========This code for "AI description input for icon array layers"=========
      mountPropertyFolders(area,"icon_array");ready=true;$("dga_forger_inspector_apply").hidden=false;$("dga_forger_inspector_apply").onclick=()=>commit(true);revealDock();return;
      //=========This code for "Icon array property folders"=========
      //=========This code for "Live icon array properties and inline ID validation"=========
      //=========This code for "Structured validation guidance"=========
    }
    $("dga_forger_inspector_apply").onclick=applyInspector;
    //=========This code for "Inspect icon array properties"=========
    //=========This code for "Open weather and lighting properties in dock"=========
    if(type==="layer" && (original.type==="weather" || original.type==="light")){
      let fxHistoryBefore=null;
      area.addEventListener("pointerdown",()=>{if(!fxHistoryBefore)fxHistoryBefore=clone(state.template);},{capture:true});
      area.addEventListener("pointerup",()=>{if(fxHistoryBefore){recordHistory(fxHistoryBefore);fxHistoryBefore=null;}},{capture:true});
      area.addEventListener("change",()=>{if(fxHistoryBefore){recordHistory(fxHistoryBefore);fxHistoryBefore=null;}else recordHistory(clone(state.template));},{capture:true});
      buildFxFields(area,state.inspector.draft,"dga_fx_dock",()=>{if(!fxHistoryBefore)fxHistoryBefore=clone(state.template);currentStack().layers[key]=clone(state.inspector.draft);renderTemplate();});
      //=========This code for "Edit effect layer element ID"=========
      //=========This code for "Structured validation guidance"=========
      //=========This code for "Validate effect IDs inline"=========
      const idWrap=document.createElement("div");idWrap.style.gridColumn="span 6";idWrap.innerHTML=field("Element ID","dga_fx_element_id");area.prepend(idWrap);$("dga_fx_element_id").value=original.element_id || "";const validFxId=()=>{const id=cleanLayerId(value("dga_fx_element_id")),valid=!!id && !currentStack().layers.some((item,i)=>i!==key && item.element_id===id);$("dga_fx_element_id").style.borderColor=valid?"":"#ef4444";return valid;};$("dga_fx_element_id").oninput=validFxId;$("dga_fx_element_id").onchange=()=>{if(!validFxId())return;const before=clone(state.template);state.inspector.draft.element_id=cleanLayerId(value("dga_fx_element_id"));currentStack().layers[key].element_id=state.inspector.draft.element_id;recordHistory(before);renderTemplate();};
      //=========This code for "Validate effect IDs inline"=========
      //=========This code for "Structured validation guidance"=========
      //=========This code for "Edit effect layer element ID"=========
      //=========This code for "AI description input for weather and light layers"=========
      const fxDescInput = appendAiDescriptionField(area, original.ai_description || "");
      fxDescInput.addEventListener("change", () => {
        const before = clone(state.template);
        const desc = fxDescInput.value.trim();
        if (desc) { state.inspector.draft.ai_description = desc; currentStack().layers[key].ai_description = desc; }
        else { delete state.inspector.draft.ai_description; delete currentStack().layers[key].ai_description; }
        recordHistory(before);
        renderTemplate();
      });
      //=========This code for "AI description input for weather and light layers"=========
      const studio=document.createElement("button");studio.type="button";studio.className="dga_btn dga_btn_secondary dga_forger_span_all";studio.style.cssText="grid-column:1/-1;width:100%;height:32px;margin-top:4px;";studio.textContent="🎬 Live FX Studio...";studio.onclick=openFxStudio;area.appendChild(studio);
      $("dga_forger_inspector_apply").hidden=true;$("dga_forger_inspector_cancel").textContent="Close";
      revealDock();return;
    }
    $("dga_forger_inspector_apply").hidden=false;$("dga_forger_inspector_cancel").textContent="Close";
    //=========This code for "Open weather and lighting properties in dock"=========
    if(type==="layer") {
      area.innerHTML=`${select("Source Type","dga_fi_source",[["url","Static URL"],["primary_art_url","Dynamic Card Field: primary_art_url"],["secondary_art_url","Dynamic Card Field: secondary_art_url"]])}<div class="dga_forger_row">${field("Image URL","dga_fi_url")}${button("dga_fi_pick","📁 Pick from Storage")}</div>${field("X","dga_fi_x","number")}${field("Y","dga_fi_y","number")}${field("Width","dga_fi_width","number")}${field("Height","dga_fi_height","number")}${field("Opacity (0–1)","dga_fi_opacity","number",'min="0" max="1" step="0.05"')}${select("Blend Mode","dga_fi_blend",["source-over","screen","multiply","overlay"].map((v)=>[v,v]))}${button("dga_fi_animation","🎬 Animation Studio...")}`;
      //=========This code for "Image fit inspector control"=========
      area.insertAdjacentHTML("beforeend",select("Image Fit","dga_fi_image_fit",[["contain","Contain (Keep Ratio)"],["stretch","Stretch to Box"],["cover","Cover (Crop)"]]));$("dga_fi_image_fit").value=original.image_fit || "contain";
      //=========This code for "Image fit inspector control"=========
      //=========This code for "Dynamic and fixed image source controls"=========
      $("dga_fi_source").innerHTML='<option value="dynamic_art">Dynamic Slot (by Element ID)</option><option value="primary_art_url">primary_art_url</option><option value="secondary_art_url">secondary_art_url</option><option value="static_url">Static URL (Fixed on Template)</option>';
      $("dga_fi_source").value=original.source || (original.url ? "static_url" : "dynamic_art"); $("dga_fi_url").value=$("dga_fi_source").value==="static_url"?(original.url || ""):(state.previewSamples[original.element_id] || ""); $("dga_fi_x").value=original.x ?? 0; $("dga_fi_y").value=original.y ?? 0; $("dga_fi_width").value=original.width ?? state.template.canvas_width; $("dga_fi_height").value=original.height ?? state.template.canvas_height; $("dga_fi_opacity").value=original.opacity ?? 1; $("dga_fi_blend").value=original.blend_mode || "source-over";
      const idWrap=document.createElement("div");idWrap.innerHTML=field("Element ID","dga_fi_element_id");area.prepend(idWrap);$("dga_fi_element_id").value=original.element_id || "";
      //=========This code for "Image inspector proportional sizing and preview sample"=========
      const ratioButton=document.createElement("button");ratioButton.type="button";ratioButton.id="dga_fi_lock_ratio";ratioButton.className="dga_btn dga_btn_secondary dga_forger_link_btn";ratioButton.textContent="🔗";$("dga_fi_height").parentElement.appendChild(ratioButton);const inspector=state.inspector;const sizing=setupImageSizing("dga_fi",reason=>{if(state.inspector!==inspector)return;const id=inspector.draft.element_id;if(reason==="url_change" || reason==="loaded"){delete inspector.draft.crop;if($("dga_fi_reset_trim"))$("dga_fi_reset_trim").disabled=true;}if(value("dga_fi_source")==="static_url")delete state.previewSamples[id];else if(value("dga_fi_url").trim())state.previewSamples[id]=value("dga_fi_url").trim();else delete state.previewSamples[id];applyInspector(false);});bindImageTrim(area,inspector,sizing);
      //=========This code for "Image inspector proportional sizing and preview sample"=========
      //=========This code for "Dynamic and fixed image source controls"=========
      //=========This code for "Image picker icon"=========
      $("dga_fi_pick").textContent="🖼️ Pick from Storage";
      //=========This code for "Image picker icon"=========
      const imgAnimTracks = (Array.isArray(original.anim_tracks) && original.anim_tracks.length ? original.anim_tracks.map(t => t.animation).filter(Boolean) : (original.animation ? [original.animation] : []));
      const imgAnimDisplay = imgAnimTracks.length > 1 ? `${imgAnimTracks.length} Tracks (${imgAnimTracks.join(" + ")})` : (imgAnimTracks[0] || "none");
      $("dga_fi_pick").onclick=()=>openPicker("dga_fi_url"); $("dga_fi_animation").textContent="🎬 Animation Studio: "+imgAnimDisplay; $("dga_fi_animation").onclick=openAnimation;
      //=========This code for "Image properties rotation and shadows"=========
      const sourceRow=document.createElement("div");sourceRow.style.cssText="display:grid;grid-template-columns:minmax(0,.75fr) minmax(0,1.25fr);gap:6px;grid-column:1/-1;align-items:end";const sourceLabel=$("dga_fi_source").parentElement,urlRow=$("dga_fi_url").parentElement.parentElement;urlRow.style.cssText="display:flex;flex-wrap:nowrap;gap:6px;align-items:end";sourceLabel.before(sourceRow);sourceRow.append(sourceLabel,urlRow);
      const rotation=document.createElement("div");rotation.innerHTML=field("Rotation (°)","dga_fi_rotation","range",'min="0" max="360" step="1"')+field("Degrees","dga_fi_rotation_number","number",'min="0" max="360" step="1"');area.appendChild(rotation);$("dga_fi_rotation").value=original.rotation ?? 0;$("dga_fi_rotation_number").value=original.rotation ?? 0;$("dga_fi_rotation").addEventListener("input",()=>{$("dga_fi_rotation_number").value=value("dga_fi_rotation");});$("dga_fi_rotation_number").addEventListener("input",()=>{$("dga_fi_rotation").value=value("dga_fi_rotation_number");});
      const shadowArea=document.createElement("div");shadowArea.style.gridColumn="1/-1";shadowArea.innerHTML=shadowMarkup("dga_fi");area.appendChild(shadowArea);initShadowFields("dga_fi",original);
      //=========This code for "Image box fill border and geometry controls"=========
      const boxFields=document.createElement("div");boxFields.className="dga_forger_grid dga_forger_span_all";boxFields.innerHTML=field("Bg Fill Color (optional)","dga_fi_image_bg")+field("Border Width (px)","dga_fi_image_border_width","number",'min="0"')+field("Border Color","dga_fi_image_border_color")+field("Box Padding (px)","dga_fi_image_padding","number",'min="0"')+field("Corner Radius (px)","dga_fi_image_radius","number",'min="0"');area.appendChild(boxFields);$("dga_fi_image_bg").value=original.bg_color || "";$("dga_fi_image_border_width").value=original.border_width ?? 0;$("dga_fi_image_border_color").value=original.border_color || "";$("dga_fi_image_padding").value=original.bg_padding ?? 0;$("dga_fi_image_radius").value=original.bg_radius ?? 0;["bg","border_color"].forEach(name=>{const input=$("dga_fi_image_"+name),row=document.createElement("span"),swatch=document.createElement("input");row.className="dga_forger_inline";swatch.type="color";swatch.value=/^#[0-9a-f]{6}$/i.test(input.value)?input.value:"#000000";input.after(row);row.append(input,swatch);swatch.addEventListener("input",()=>{input.value=swatch.value;input.dispatchEvent(new Event("input",{bubbles:true}));});input.addEventListener("input",()=>{if(/^#[0-9a-f]{6}$/i.test(input.value))swatch.value=input.value;});});
      //=========This code for "Image box fill border and geometry controls"=========
      //=========This code for "Image properties rotation and shadows"=========
    } else {
      //=========This code for "Text zone animation studio control"=========
      area.innerHTML=`${field("Zone Key","dga_fi_key")}${select("Data Field","dga_fi_source",[["dynamic_bilingual","Dynamic Bilingual (<id>_en / <id>_ar)"],["dynamic_single","Dynamic Single (<id>)"],["static","Static Text (Fixed EN / AR on Template)"]])}${field("Static Text","dga_fi_static")}${field("X","dga_fi_x","number")}${field("Y","dga_fi_y","number")}${field("Max Width","dga_fi_width","number")}${field("Font Size","dga_fi_size","number")}${field("Rotation (°)","dga_fi_rotation","number")}${field("Opacity (0–1)","dga_fi_opacity","number",'min="0" max="1" step="0.05"')}${field("Font Family","dga_fi_family")}${field("Bold","dga_fi_bold","checkbox")}${field("Text Color","dga_fi_color")}${select("Align","dga_fi_align",["left","center","right"].map((v)=>[v,v]))}${field("Line Spacing (px)","dga_fi_line_height","number",'min="1" step="1"')}${field("Text Outline / Border Width (px)","dga_fi_text_stroke_width","number",'min="0" step="1"')}${field("Text Outline / Border Color","dga_fi_text_stroke_color")}${field("Box Fill Color (optional)","dga_fi_bg")}${field("Box Border Width (px)","dga_fi_border_width","number",'min="0"')}${field("Box Border Color","dga_fi_border_color")}${button("dga_fi_animation","🎬 Animation Studio...")}`;
      //=========This code for "Text zone font picker and bilingual static labels"=========
      //=========This code for "Clean text data field choices"=========
      $("dga_fi_key").parentElement.firstChild.textContent="Element ID";
      //=========This code for "Dynamic text field choices and element ID label"=========
      const oldFont=$("dga_fi_family"),fontSelect=document.createElement("select");fontSelect.id="dga_fi_family";oldFont.replaceWith(fontSelect);
      const fontRow=document.createElement("span"),fontButton=document.createElement("button");fontRow.className="dga_forger_inline";fontButton.type="button";fontButton.className="dga_btn dga_btn_secondary";fontButton.textContent="🔤 Pick";fontButton.style.cssText="height:32px;white-space:nowrap";fontSelect.parentElement.appendChild(fontRow);fontRow.append(fontSelect,fontButton);
      updateFontSelect("dga_fi_family",original.font_family || "Segoe UI",original.font_url);
      fontButton.onclick=()=>openFontPicker("zone");
      const staticFields=document.createElement("div");staticFields.className="dga_forger_grid";staticFields.style.gridColumn="1/-1";staticFields.innerHTML=field("Fixed Text (EN)","dga_fi_static_en")+field("Fixed Text (AR)","dga_fi_static_ar","text",'dir="rtl"');$("dga_fi_static").parentElement.after(staticFields);$("dga_fi_static").parentElement.hidden=true;
      $("dga_fi_static_en").value=original.static_text_en ?? original.text_en ?? original.text ?? "";$("dga_fi_static_ar").value=original.static_text_ar ?? original.text_ar ?? original.text ?? "";
      const sampleFields=document.createElement("div");sampleFields.className="dga_forger_grid";sampleFields.style.gridColumn="1/-1";sampleFields.innerHTML=field("Preview Sample Text (EN)","dga_fi_sample_en")+field("Preview Sample Text (AR)","dga_fi_sample_ar","text",'dir="rtl"');staticFields.after(sampleFields);
      const sampleVal=(state.previewTextSamples && state.previewTextSamples[original.element_id || key]) || {};
      $("dga_fi_sample_en").value=typeof sampleVal==="object"?(sampleVal.en ?? ""):(sampleVal || "");
      $("dga_fi_sample_ar").value=typeof sampleVal==="object"?(sampleVal.ar ?? ""):"";
      const onSampleInput=()=>{const id=cleanLayerId(value("dga_fi_key")) || original.element_id || key;if(!state.previewTextSamples)state.previewTextSamples={};const en=value("dga_fi_sample_en"),ar=value("dga_fi_sample_ar");if(en || ar)state.previewTextSamples[id]={en,ar};else delete state.previewTextSamples[id];drawPreview();};
      $("dga_fi_sample_en").addEventListener("input",onSampleInput);$("dga_fi_sample_ar").addEventListener("input",onSampleInput);
      fontSelect.addEventListener("input",()=>{const option=fontSelect.selectedOptions[0],url=option?.dataset.url || "";state.inspector.draft.font_url=url;if(url)rememberTemplateFont(fontSelect.value,url);});
      //=========This code for "Text zone font picker and bilingual static labels"=========
      const txtAnimTracks = (Array.isArray(original.anim_tracks) && original.anim_tracks.length ? original.anim_tracks.map(t => t.animation).filter(Boolean) : (original.animation ? [original.animation] : []));
      const txtAnimDisplay = txtAnimTracks.length > 1 ? `${txtAnimTracks.length} Tracks (${txtAnimTracks.join(" + ")})` : (txtAnimTracks[0] || "None");
      $("dga_fi_animation").textContent="🎬 Animation Studio: "+txtAnimDisplay;$("dga_fi_animation").onclick=openAnimation;
      //=========This code for "Text zone animation studio control"=========
      $("dga_fi_key").value=key;$("dga_fi_source").value=(["static","static_text"].includes(original.source || original.field) ? "static" : ["dynamic_single","cost","badge"].includes(original.source || original.field) ? "dynamic_single" : "dynamic_bilingual");$("dga_fi_static").value=original.text || "";
      $("dga_fi_x").value=original.x ?? 0;$("dga_fi_y").value=original.y ?? 20;$("dga_fi_width").value=original.width ?? 120;$("dga_fi_size").value=original.font_size ?? 15;$("dga_fi_rotation").value=original.rotation ?? 0;$("dga_fi_opacity").value=original.opacity ?? 1;$("dga_fi_bold").checked=original.font_weight==="bold";$("dga_fi_color").value=original.color || "#ffffff";$("dga_fi_align").value=original.align || "left";$("dga_fi_line_height").value=original.line_height ?? "";$("dga_fi_line_height").placeholder="Auto (~"+Math.round((original.font_size || 15)*1.25)+")";$("dga_fi_size").addEventListener("input",()=>{if(!$("dga_fi_line_height").value)$("dga_fi_line_height").placeholder="Auto (~"+Math.round((number("dga_fi_size",15))*1.25)+")";});$("dga_fi_text_stroke_width").value=original.text_stroke_width ?? 0;$("dga_fi_text_stroke_color").value=original.text_stroke_color || "#000000";$("dga_fi_bg").value=original.bg_color || "";$("dga_fi_border_width").value=original.border_width ?? 0;$("dga_fi_border_color").value=original.border_color || "";
      //=========This code for "Text style toolbar and responsive font preview"=========
      const familyLabel=fontSelect.closest("label"),fontPreview=$("dga_fi_family_preview"),styleBar=document.createElement("div");familyLabel.classList.add("dga_forger_text_family");$("dga_fi_key").closest("label").classList.add("dga_forger_text_half");$("dga_fi_source").closest("label").classList.add("dga_forger_text_half");$("dga_fi_bold").closest("label").hidden=true;styleBar.className="dga_forger_text_styles";styleBar.setAttribute("aria-label","Text styles");fontPreview.classList.add("dga_forger_text_preview");familyLabel.after(styleBar,fontPreview);
      const styleButtons=[],styleState={font_style:original.font_style || "normal",text_underline:!!original.text_underline,text_overline:!!original.text_overline,text_strike:!!original.text_strike};styleBar.dgaStyles=styleState;const refreshStyle=()=>{const d=styleState;fontPreview.style.fontWeight=$("dga_fi_bold").checked?"bold":"normal";fontPreview.style.fontStyle=d.font_style || "normal";fontPreview.style.color=value("dga_fi_color") || "#ffffff";fontPreview.style.textDecoration=[d.text_underline?"underline":"",d.text_overline?"overline":"",d.text_strike?"line-through":""].filter(Boolean).join(" ") || "none";styleButtons.forEach(({button,active})=>{const on=active();button.classList.toggle("active",on);button.setAttribute("aria-pressed",String(on));});};
      [["B","Bold",()=>$("dga_fi_bold").checked,()=>{$("dga_fi_bold").checked=!$("dga_fi_bold").checked;}],["I","Italic",()=>styleState.font_style==="italic",()=>{styleState.font_style=styleState.font_style==="italic"?"normal":"italic";}],["U","Underline",()=>!!styleState.text_underline,()=>{styleState.text_underline=!styleState.text_underline;}],["O","Overline",()=>!!styleState.text_overline,()=>{styleState.text_overline=!styleState.text_overline;}],["S","Strikethrough",()=>!!styleState.text_strike,()=>{styleState.text_strike=!styleState.text_strike;}]].forEach(([text,title,active,toggle])=>{const button=document.createElement("button");button.type="button";button.className="dga_btn dga_btn_secondary";button.textContent=text;button.title=title;if(text==="B")button.style.fontWeight="bold";if(text==="I")button.style.fontStyle="italic";if(text==="U")button.style.textDecoration="underline";if(text==="O")button.style.textDecoration="overline";if(text==="S")button.style.textDecoration="line-through";button.onclick=()=>{toggle();refreshStyle();applyInspector(false);};styleButtons.push({button,active});styleBar.appendChild(button);});fontSelect.addEventListener("input",refreshStyle);fontSelect.addEventListener("change",refreshStyle);$("dga_fi_color").addEventListener("input",refreshStyle);refreshStyle();
      //=========This code for "Text style toolbar and responsive font preview"=========
      //=========This code for "Text zone padding radius and color swatches"=========
      const extras=document.createElement("div");extras.className="dga_forger_grid";
      extras.innerHTML=field("Box Padding (px)","dga_fi_bg_padding","number",'min="0" step="1"')+field("Corner Radius (px)","dga_fi_bg_radius","number",'min="0" step="1"');
      $("dga_fi_animation").before(extras);
      $("dga_fi_bg_padding").value=original.bg_padding ?? 6;$("dga_fi_bg_radius").value=original.bg_radius ?? 6;
      //=========This code for "Text zone shadow property controls"=========
      const shadowArea=document.createElement("div");shadowArea.style.gridColumn="1/-1";shadowArea.innerHTML=shadowMarkup("dga_fi");area.appendChild(shadowArea);initShadowFields("dga_fi",original);
      //=========This code for "Text zone shadow property controls"=========
      ["color","bg","border_color","text_stroke_color"].forEach(function (name) {
        const input=$("dga_fi_"+name), label=input.parentElement, row=document.createElement("span"), swatch=document.createElement("input");
        row.className="dga_forger_inline";swatch.type="color";swatch.id="dga_fi_"+name+"_swatch";swatch.setAttribute("aria-label",name.replaceAll("_"," ")+" picker");
        row.append(input,swatch);label.appendChild(row);
        const update=()=>{if(!input.value || !CSS.supports("color",input.value))return;const ctx=document.createElement("canvas").getContext("2d");ctx.fillStyle=input.value;const normalized=ctx.fillStyle;if(/^#[0-9a-f]{6}$/i.test(normalized))swatch.value=normalized;else{const m=normalized.match(/^rgba?\(\s*(\d+)\D+(\d+)\D+(\d+)/i);if(m)swatch.value="#"+m.slice(1,4).map((v)=>Number(v).toString(16).padStart(2,"0")).join("");}};
        input.addEventListener("input",update);swatch.addEventListener("input",()=>{input.value=swatch.value;input.dispatchEvent(new Event("input",{bubbles:true}));});update();
      });
      //=========This code for "Text zone padding radius and color swatches"=========
      //=========This code for "Toggle bilingual static text fields"=========
      const hint=document.createElement("small");hint.style.cssText="grid-column:1/-1;color:#94a3b8";staticFields.prepend(hint);const sampleHint=document.createElement("small");sampleHint.style.cssText="grid-column:1/-1;color:#94a3b8";sampleFields.prepend(sampleHint);sampleHint.textContent="Temporary test text for preview only. Not saved into template.";const toggle=()=>{const isStatic=value("dga_fi_source")==="static";staticFields.hidden=!isStatic;sampleFields.hidden=isStatic;hint.textContent=isStatic?"Fixed text is saved in the template.":"This layer uses dynamic card data. Typing fixed text switches its data field to static.";};$("dga_fi_source").onchange=toggle;["dga_fi_static_en","dga_fi_static_ar"].forEach(id=>$(id).addEventListener("input",()=>{if(value("dga_fi_source")!=="static"){$("dga_fi_source").value="static";toggle();}}));toggle();
      //=========This code for "Toggle bilingual static text fields"=========
    }
    //=========This code for "Show selected element in properties dock"=========
    //=========This code for "Validate element IDs without interrupting typing"=========
    const idInput=type==="layer"?$("dga_fi_element_id"):$("dga_fi_key");
    const validId=()=>{const id=cleanLayerId(idInput.value),own=type==="layer"?key:currentStack().layers.findIndex(item=>item.type==="text" && item.zone_key===state.inspector?.key),valid=!!id && !currentStack().layers.some((item,index)=>index!==own && item.element_id===id);idInput.style.borderColor=valid?"":"#ef4444";idInput.setAttribute("aria-invalid",String(!valid));return valid;};
    idInput.addEventListener("input",validId);idInput.addEventListener("change",()=>{if(validId())applyInspector(false);});
    area.oninput=(event)=>{if(event.target===idInput)return;if(validId())applyInspector(false);};
    //=========This code for "Validate element IDs without interrupting typing"=========
    //=========This code for "AI description input for image layers and text zones"=========
    appendAiDescriptionField(area, original.ai_description || "");
    //=========This code for "AI description input for image layers and text zones"=========
    compactInspector(area,type==="zone"?"zone":"image");
    if(type==="zone"){
      const group=(title,nodes)=>{const details=document.createElement("details"),summary=document.createElement("summary"),body=document.createElement("div");details.className="dga_forger_property_group";summary.textContent=title;body.className="dga_forger_props_compact";details.append(summary,body);area.appendChild(details);nodes.filter(Boolean).forEach(node=>body.appendChild(node));};
      const label=id=>$(id)?.closest("label");
      const bordersAndBg=[label("dga_fi_text_stroke_width"),label("dga_fi_text_stroke_color"),label("dga_fi_border_width"),label("dga_fi_border_color"),label("dga_fi_bg"),$("dga_fi_bg_padding")?.closest(".dga_forger_grid")];
      const shadows=$("dga_fi_shadow_blur")?.closest(".dga_forger_shadow_row")?.parentElement;
      const animation=$("dga_fi_animation");
      const hintNotice=document.createElement("div");hintNotice.style.cssText="grid-column:1/-1;font-size:11px;color:#94a3b8;margin-top:2px";hintNotice.innerHTML="Looking for text outline or border? Check the <strong>Box & Border</strong> tab.";
      group("Position & appearance",[label("dga_fi_rotation"),label("dga_fi_opacity"),hintNotice]);
      group("Background & border",bordersAndBg);
      group("Shadows",[shadows]);
      group("Animation",[animation]);
    }
    //=========This code for "Mount collapsed element property folders"=========
    mountPropertyFolders(area,type==="zone"?"zone":"image");
    //=========This code for "Mount collapsed element property folders"=========
    revealDock();
    //=========This code for "Show selected element in properties dock"=========
  }
  //=========This code for "Read text style toggle values"=========
  function areaStyles(){return $("dga_forger_inspector_fields")?.querySelector(".dga_forger_text_styles")?.dgaStyles || {};}
  //=========This code for "Read text style toggle values"=========
  function applyInspector(notify=true) {
    const info=state.inspector;if(!info)return;const draft=info.draft;
    //=========This code for "Apply pattern shape animation and edits"=========
    if(draft.type==="pattern"){info.applyPattern?.();return;}
    //=========This code for "Apply pattern shape animation and edits"=========
    //=========This code for "Capture history for inspector changes"=========
    const before=clone(state.template);
    //=========This code for "Capture history for inspector changes"=========
    draft.x=number("dga_fi_x",0);draft.y=number("dga_fi_y",0);draft.width=Math.max(1,number("dga_fi_width",120));draft.opacity=Math.max(0,Math.min(1,number("dga_fi_opacity",1)));
    if(info.type==="layer") {
      draft.height=Math.max(1,number("dga_fi_height",120));draft.blend_mode=value("dga_fi_blend");draft.image_fit=value("dga_fi_image_fit") || "contain";
      //=========This code for "Save image box and border properties"=========
      draft.bg_color=value("dga_fi_image_bg");draft.border_width=Math.max(0,number("dga_fi_image_border_width",0));draft.border_color=value("dga_fi_image_border_color");draft.bg_padding=Math.max(0,number("dga_fi_image_padding",0));draft.bg_radius=Math.max(0,number("dga_fi_image_radius",0));
      //=========This code for "Save image box and border properties"=========
      //=========This code for "Save image rotation"=========
      draft.rotation=number("dga_fi_rotation",0);
      //=========This code for "Save image rotation"=========
      //=========This code for "Save image slot and element ID"=========
      const id=cleanLayerId(value("dga_fi_element_id"));if(!id || currentStack().layers.some((layer,index)=>index!==info.key && layer.element_id===id)){if(notify)forgerValidation("Enter a unique element ID.");return;}if(draft.element_id!==id && state.previewSamples[draft.element_id]){state.previewSamples[id]=state.previewSamples[draft.element_id];delete state.previewSamples[draft.element_id];}draft.element_id=id;
      draft.source=value("dga_fi_source");if(draft.source==="static_url")draft.url=value("dga_fi_url").trim();else delete draft.url;
      //=========This code for "Save image slot and element ID"=========
      currentStack().layers[info.key]=draft;
    }else{
      //=========This code for "Keep text zone and element IDs synchronized"=========
      //=========This code for "Structured validation guidance"=========
      const key=cleanLayerId(value("dga_fi_key"));if(!key){if(notify)forgerValidation("Enter an element ID.");return;}if(key!==info.key && currentStack().layers.some((layer)=>layer.element_id===key)){if(notify)forgerValidation("That element ID already exists.");return;}if(key!==info.key && state.previewTextSamples && state.previewTextSamples[info.key]){state.previewTextSamples[key]=state.previewTextSamples[info.key];delete state.previewTextSamples[info.key];}draft.element_id=key;
      //=========This code for "Structured validation guidance"=========
      //=========This code for "Keep text zone and element IDs synchronized"=========
      //=========This code for "Store bilingual fixed text in renderer-compatible fields"=========
      const source=value("dga_fi_source"),wasStatic=draft.source==="static" || draft.source==="static_text";draft.source=source;delete draft.field;delete draft.text;
      if(source==="static"){draft.static_text_en=value("dga_fi_static_en");draft.static_text_ar=value("dga_fi_static_ar");draft.text_en=draft.static_text_en;draft.text_ar=draft.static_text_ar;}
      else if(wasStatic){delete draft.static_text_en;delete draft.static_text_ar;delete draft.text_en;delete draft.text_ar;}
      //=========This code for "Store bilingual fixed text in renderer-compatible fields"=========
      Object.assign(draft,areaStyles());draft.font_size=Math.max(1,number("dga_fi_size",15));draft.rotation=number("dga_fi_rotation",0);draft.font_family=value("dga_fi_family");draft.font_weight=$('dga_fi_bold').checked?"bold":"normal";draft.color=value("dga_fi_color");draft.align=value("dga_fi_align");const rawLh=value("dga_fi_line_height").trim();const lh=rawLh?number("dga_fi_line_height",0):0;if(lh>0)draft.line_height=lh;else delete draft.line_height;draft.text_stroke_width=Math.max(0,number("dga_fi_text_stroke_width",0));draft.text_stroke_color=value("dga_fi_text_stroke_color");draft.bg_color=value("dga_fi_bg");draft.border_width=Math.max(0,number("dga_fi_border_width",0));draft.border_color=value("dga_fi_border_color");
      //=========This code for "Save text zone box padding and radius"=========
      draft.bg_padding=Math.max(0,number("dga_fi_bg_padding",6));draft.bg_radius=Math.max(0,number("dga_fi_bg_radius",6));
      //=========This code for "Save text zone box padding and radius"=========
      //=========This code for "Update ordered text layer in place"=========
      const index=currentStack().layers.findIndex((layer)=>layer.type==="text" && layer.zone_key===info.key);
      if(index<0)return;draft.type="text";draft.zone_key=key;currentStack().layers[index]=draft;syncStackZones(currentStack());
      //=========This code for "Update ordered text layer in place"=========
      //=========This code for "Keep renamed property selection synchronized"=========
      info.key=key;
      //=========This code for "Keep renamed property selection synchronized"=========
    }
    //=========This code for "Record applied inspector changes"=========
    //=========This code for "Save selected element shadow settings"=========
    //=========This code for "Persist AI description on image layers and text zones"=========
    const aiDescEl = $("dga_fi_ai_description");
    if (aiDescEl) {
      const desc = aiDescEl.value.trim();
      if (desc) draft.ai_description = desc;
      else delete draft.ai_description;
    }
    //=========This code for "Persist AI description on image layers and text zones"=========
    readShadowFields("dga_fi",draft);
    //=========This code for "Save selected element shadow settings"=========
    recordHistory(before);
    //=========This code for "Record applied inspector changes"=========
    closeDialog("dga_forger_element_inspector_modal");renderTemplate();
  }

  return { openInspector, applyInspector };
};
