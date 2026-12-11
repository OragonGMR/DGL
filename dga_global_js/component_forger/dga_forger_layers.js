"use strict";
//=========This code for "Connect live icon array modal preview"=========
window.DGA_ForgerLayers = function ({ state, $, value, number, button, field, select, clone, currentStack, zones, syncTemplate, syncStackZones, cleanLayerId, recordHistory, renderTemplate, forgerValidation, closeDialog, showDialog, openPicker, setupImageSizing, DGA_STANDARD_TEST_EMBLEM_URL, shadowMarkup, initShadowFields, readShadowFields, openPatternStudio, openAnimation, openInspector, unionBounds, previewTemplate, previewCard }) {
//=========This code for "Connect live icon array modal preview"=========
  function openAddLayer(kind){
    let modal=$("dga_forger_add_layer_modal");
    if(!modal){modal=document.createElement("div");modal.id="dga_forger_add_layer_modal";modal.className="dga_forger_modal dga_hidden";modal.innerHTML='<div class="dga_forger_dialog"><div class="dga_forger_row"><strong id="dga_add_title"></strong><button type="button" class="dga_btn dga_btn_danger" id="dga_add_close">X</button></div><div class="dga_forger_grid"><div id="dga_add_fields" class="dga_forger_col"></div><div id="dga_add_stage" style="position:relative;overflow:hidden;height:340px;background:#172333;display:flex;align-items:center;justify-content:center"></div></div><div class="dga_forger_row"><button type="button" id="dga_add_confirm" class="dga_btn dga_btn_primary">✅ Add Layer to Card</button><button type="button" id="dga_add_cancel" class="dga_btn dga_btn_secondary">Cancel</button></div></div>';document.body.appendChild(modal);}
    //=========This code for "Reset modal preview event handlers"=========
    const area=$("dga_add_fields"),stage=$("dga_add_stage"),title=$("dga_add_title");title.textContent="Add "+kind+" layer";area.oninput=null;area.onchange=null;area.replaceChildren();stage.replaceChildren();
    //=========This code for "Reset modal preview event handlers"=========
    const close=()=>{stage.querySelectorAll("canvas").forEach((canvas)=>canvas.dgaStopFX?.());closeDialog("dga_forger_add_layer_modal");};$("dga_add_close").onclick=close;$("dga_add_cancel").onclick=close;modal.onpointerdown=(event)=>{if(event.target===modal)close();};
    let layer={type:kind};
    //=========This code for "Add dynamic icon array"=========
    //=========This code for "Add a pattern shape working draft"=========
    if(kind==="pattern"){
      layer={type:"pattern",element_id:"",shape:"rounded_rect",border_radius:16,sides:6,shape_angle:0,x:40,y:40,width:220,height:220,rotation:0,opacity:1,blend_mode:"source-over",fill_color:"#1e293b",pattern:"diagonal_stripes",pattern_config:{...(window.DGA_FXEngine?.getPatternDefinition?.("diagonal_stripes")?.defaults || {})},border_width:2,border_color:"#d4a359"};
      const canvas=document.createElement("canvas");canvas.width=canvas.height=220;canvas.style.cssText="width:220px;height:220px;max-width:100%";stage.appendChild(canvas);const repaint=()=>{const c=canvas.getContext("2d");c.clearRect(0,0,220,220);c.save();c.scale(220/Math.max(1,layer.width),220/Math.max(1,layer.height));window.DGA_CardRenderer?.drawPatternShapeLayer?.(c,layer.width,layer.height,{...layer,x:0,y:0,rotation:0});c.restore();};buildPatternShapeFields(area,layer,"dga_add_pattern",false,repaint);showDialog("dga_forger_add_layer_modal");repaint();
    }else if(kind==="icon_array"){
      layer={type:"icon_array",element_id:"",arrangement:"linear",anchor_align:"start",x:0,y:0,width:44,height:44,spacing_x:0,spacing_y:46,arc_radius:120,start_angle:90,step_angle:22,default_icon:"icon",icon_scale:1,preview_count:3,socket_url:""};
      //=========This code for "Live proportional card preview for icon arrays"=========
      const canvas=document.createElement("canvas");canvas.className="dga_forger_array_modal_canvas";stage.appendChild(canvas);let ready=false,paintQueued=false;
      const paint=()=>{paintQueued=false;if(!ready || modal.classList.contains("dga_hidden") || !canvas.isConnected)return;readIconArrayFields(layer,"dga_add_array");const template=previewTemplate(false),face=state.face || "front",stack=face==="back"?template.layer_stack_config.back_template:template.layer_stack_config;if(!stack)return;const draft=clone(layer);draft.element_id=draft.element_id || "__dga_array_draft";stack.layers.push(draft);const card=previewCard();card.payload_data={...card.payload_data};delete card.payload_data[draft.element_id];window.DGA_CardRenderer.renderCardToDataURL(card,template,{resolution:"hd",lang:value("dga_forger_preview_lang") || "en",isPreview:true,forceRefresh:true,targetCanvas:canvas,previewIconUrl:DGA_STANDARD_TEST_EMBLEM_URL,onImageLoad:queuePaint},face);};
      function queuePaint(){if(!paintQueued){paintQueued=true;requestAnimationFrame(paint);}}
      buildIconArrayFields(area,layer,"dga_add_array",queuePaint);area.onchange=queuePaint;showDialog("dga_forger_add_layer_modal");ready=true;queuePaint();
      //=========This code for "Live proportional card preview for icon arrays"=========
    }else if(kind==="weather" || kind==="light"){
      const list=kind==="weather"?window.DGA_FXEngine?.getWeatherPresets():window.DGA_FXEngine?.getLightPresets();layer={type:kind,preset:list?.[0]?.id || "",opacity:kind==="light"?.85:1,blend_mode:kind==="light"?"screen":"source-over"};
      //=========This code for "Initialize new effect layers from preset defaults"=========
      Object.assign(layer,window.DGA_FXEngine?.getFxDefinition?.(kind,layer.preset)?.defaults || {});
      //=========This code for "Initialize new effect layers from preset defaults"=========
      const refresh=()=>{stage.querySelectorAll("canvas").forEach((canvas)=>{canvas.dgaStopFX?.();canvas.remove();});window.DGA_FXEngine?.mountLiveCanvas(stage,260,340,layer);};
      buildFxFields(area,layer,"dga_add_fx",refresh);showDialog("dga_forger_add_layer_modal");refresh();
    }else if(kind==="image"){
      //=========This code for "Image source choices and sample sizing"=========
      area.innerHTML=select("Source Type","dga_add_source",[["static_url","Static URL (Fixed on Template)"],["primary_art_url","Dynamic: primary_art_url"],["secondary_art_url","Dynamic: secondary_art_url"],["dynamic_art","Dynamic Slot (by Element ID)"]])+field("Image URL","dga_add_url")+button("dga_add_pick","🖼️ Pick from Storage")+field("Width","dga_add_width","number",'min="1"')+field("Height","dga_add_height","number",'min="1"')+button("dga_add_lock_ratio","🔗")+field("Rotation (°)","dga_add_rotation","number");
      //=========This code for "Image fit when adding a layer"=========
      area.insertAdjacentHTML("beforeend",select("Image Fit","dga_add_image_fit",[["contain","Contain (Keep Ratio)"],["stretch","Stretch to Box"],["cover","Cover (Crop)"]]));
      //=========This code for "Image fit when adding a layer"=========
      $("dga_add_source").value="dynamic_art";
      //=========This code for "Image source choices and sample sizing"=========
      $("dga_add_width").value=200;$("dga_add_height").value=200;$("dga_add_rotation").value=0;$("dga_add_pick").onclick=()=>openPicker("dga_add_url");setupImageSizing("dga_add",null);
      const img=document.createElement("img");img.alt="Image layer preview";img.style.cssText="width:180px;height:220px;object-fit:contain;max-width:100%";img.onerror=()=>{img.onerror=null;img.src=DGA_STANDARD_TEST_EMBLEM_URL;};stage.appendChild(img);
      const update=()=>{img.src=value("dga_add_url") || DGA_STANDARD_TEST_EMBLEM_URL;img.style.objectFit=value("dga_add_image_fit")==="stretch"?"fill":value("dga_add_image_fit");img.style.transform="rotate("+(Number(value("dga_add_rotation"))||0)+"deg)";};area.oninput=update;update();showDialog("dga_forger_add_layer_modal");
    }else{
      area.innerHTML=field("Zone Key","dga_add_zone_key")+select("Data Field","dga_add_text_source",["title","title_en","title_ar","text","text_en","text_ar","cost","static_text"].map((v)=>[v,v]))+field("Sample Text","dga_add_sample")+field("Font Size","dga_add_font_size","number",'min="1"')+field("Line Spacing (px)","dga_add_line_height","number",'min="1" step="1"')+field("Width","dga_add_text_width","number",'min="1"')+field("Text Color","dga_add_color")+field("Letter Outline Width","dga_add_text_stroke_width","number",'min="0"')+field("Letter Outline Color","dga_add_text_stroke_color")+field("Border Width","dga_add_border_width","number",'min="0"')+field("Border Color","dga_add_border_color")+field("Corner Radius","dga_add_bg_radius","number",'min="0"')+field("Bg Fill Color","dga_add_bg_color")+shadowMarkup("dga_add");
      $("dga_add_zone_key").value="zone_"+(Object.keys(zones()).length+1);$("dga_add_sample").value="Example title";$("dga_add_font_size").value=24;$("dga_add_text_width").value=200;$("dga_add_color").value="#ffffff";$("dga_add_text_stroke_width").value=0;$("dga_add_text_stroke_color").value="#000000";$("dga_add_border_width").value=0;$("dga_add_border_color").value="#38bdf8";$("dga_add_bg_radius").value=6;initShadowFields("dga_add",{});
      const sample=document.createElement("div");stage.appendChild(sample);const update=()=>{sample.textContent=value("dga_add_sample");sample.style.cssText="max-width:90%;padding:8px;overflow-wrap:anywhere";sample.style.fontSize=(Number(value("dga_add_font_size"))||24)+"px";sample.style.lineHeight=value("dga_add_line_height")?Number(value("dga_add_line_height"))+"px":"normal";sample.style.color=value("dga_add_color");const stw=Number(value("dga_add_text_stroke_width"))||0,stc=value("dga_add_text_stroke_color")||"transparent";sample.style.webkitTextStroke=stw>0?stw+"px "+stc:"";sample.style.paintOrder="stroke fill";sample.style.background=value("dga_add_bg_color") || "transparent";sample.style.border=(Number(value("dga_add_border_width"))||0)+"px solid "+(value("dga_add_border_color") || "transparent");sample.style.borderRadius=(Number(value("dga_add_bg_radius"))||0)+"px";sample.style.boxShadow=`${number("dga_add_shadow_offset_x",0)}px ${number("dga_add_shadow_offset_y",0)}px ${number("dga_add_shadow_blur",0)}px ${value("dga_add_shadow_color")}, inset ${number("dga_add_inner_shadow_offset_x",0)}px ${number("dga_add_inner_shadow_offset_y",0)}px ${number("dga_add_inner_shadow_blur",0)}px ${value("dga_add_inner_shadow_color")}`;};area.oninput=update;update();showDialog("dga_forger_add_layer_modal");
    }
    //=========This code for "Structured validation guidance"=========
    $("dga_add_confirm").onclick=()=>{syncTemplate();const before=clone(state.template);if(kind==="pattern"){readPatternShapeFields(layer,"dga_add_pattern",false);if(layer.element_id && currentStack().layers.some(item=>item.element_id===layer.element_id)){forgerValidation("Enter a unique element ID.","2. Component Forger → Ordered Layers → Add Pattern / Shape → Element ID.");return;}}else if(kind==="icon_array"){readIconArrayFields(layer,"dga_add_array");if(layer.element_id && currentStack().layers.some((item)=>item.element_id===layer.element_id)){forgerValidation("Enter a unique element ID.","2. Component Forger → Ordered Layers → Add Icon Array → Element ID.");return;}}else if(kind==="image"){layer={type:"image",x:0,y:0,width:Math.max(1,number("dga_add_width",100)),height:Math.max(1,number("dga_add_height",100)),rotation:number("dga_add_rotation",0),opacity:1,blend_mode:"source-over"};layer.image_fit=value("dga_add_image_fit") || "contain";layer.source=value("dga_add_source");if(layer.source==="static_url")layer.url=value("dga_add_url").trim();}else if(kind==="text"){const key=value("dga_add_zone_key").trim();if(!key || zones()[key]){forgerValidation("Enter a unique zone key.","2. Component Forger → Ordered Layers → Add Text Zone → Zone Key.");return;}layer={type:"text",zone_key:key,source:value("dga_add_text_source"),x:20,y:40,width:Math.max(1,number("dga_add_text_width",200)),font_size:Math.max(1,number("dga_add_font_size",24)),color:value("dga_add_color"),text_stroke_width:Math.max(0,number("dga_add_text_stroke_width",0)),text_stroke_color:value("dga_add_text_stroke_color"),border_width:Math.max(0,number("dga_add_border_width",0)),border_color:value("dga_add_border_color"),bg_radius:Math.max(0,number("dga_add_bg_radius",6)),bg_color:value("dga_add_bg_color")};if(number("dga_add_line_height",0)>0)layer.line_height=number("dga_add_line_height",0);if(layer.source==="static_text")layer.text=value("dga_add_sample");else if(value("dga_add_sample").trim()){if(!state.previewTextSamples)state.previewTextSamples={};state.previewTextSamples[key]={en:value("dga_add_sample").trim(),ar:""};}readShadowFields("dga_add",layer);}currentStack().layers.push(layer);syncStackZones(currentStack());if(kind==="image" && layer.source!=="static_url" && value("dga_add_url").trim())state.previewSamples[layer.element_id]=value("dga_add_url").trim();state.selectedIndices=[currentStack().layers.length-1];state.primeIndex=state.selectedIndices[0];recordHistory(before);close();renderTemplate();};
    //=========This code for "Structured validation guidance"=========
    //=========This code for "Add dynamic icon array"=========
  }
  //=========This code for "Pattern shape add and inspector controls"=========
  function readPatternShapeFields(d,p,inspector){d.element_id=cleanLayerId(value(p+"_id"));d.shape=value(p+"_shape");d.sides=Math.max(3,Math.min(24,Math.floor(number(p+"_sides",6))));d.shape_angle=number(p+"_angle",0);d.border_radius=Math.max(0,number(p+"_radius",16));d.width=Math.max(1,number(p+"_width",220));d.height=Math.max(1,number(p+"_height",220));d.fill_color=value(p+"_fill");d.border_color=value(p+"_border_color");d.border_width=Math.max(0,number(p+"_border_width",2));if(inspector){d.x=number(p+"_x",0);d.y=number(p+"_y",0);d.rotation=number(p+"_rotation",0);d.opacity=Math.max(0,Math.min(1,number(p+"_opacity",1)));d.blend_mode=value(p+"_blend");readShadowFields("dga_fi",d);}}
  function buildPatternShapeFields(area,d,p,inspector,onChange){
    area.innerHTML=field("Element ID",p+"_id")+select("Shape",p+"_shape",["rect","rounded_rect","circle","hex","polygon"].map(x=>[x,x]))+field("Polygon Sides (3–24)",p+"_sides","number",'min="3" max="24"')+field("Polygon Angle (°)",p+"_angle","number")+field("Corner Radius (px)",p+"_radius","number",'min="0"')+(inspector?field("X",p+"_x","number")+field("Y",p+"_y","number"):"")+field("Width",p+"_width","number",'min="1"')+field("Height",p+"_height","number",'min="1"')+(inspector?field("Rotation (°)",p+"_rotation","range",'min="-180" max="180"')+field("Rotation Number",p+"_rotation_number","number")+field("Opacity (0–1)",p+"_opacity","number",'min="0" max="1" step="0.05"')+select("Blend Mode",p+"_blend",["source-over","screen","multiply","overlay","lighter"].map(x=>[x,x])):"")+field("Fill Color",p+"_fill")+select("Pattern",p+"_pattern",[["","None"],...(window.DGA_FXEngine?.getPatternPresets?.() || []).map(x=>[x.id,x.label])])+button(p+"_configure","⚙️ Configure Pattern")+field("Border Width (px)",p+"_border_width","number",'min="0"')+field("Border Color",p+"_border_color")+(inspector?button("dga_fi_animation","🎬 Animation Studio...")+shadowMarkup("dga_fi"):"");
    const initial={id:d.element_id || "",shape:d.shape || "rounded_rect",sides:d.sides ?? 6,angle:d.shape_angle ?? 0,radius:d.border_radius ?? 16,x:d.x ?? 0,y:d.y ?? 0,width:d.width ?? 220,height:d.height ?? 220,rotation:d.rotation ?? 0,rotation_number:d.rotation ?? 0,opacity:d.opacity ?? 1,blend:d.blend_mode || "source-over",fill:d.fill_color || "",pattern:d.pattern || "",border_width:d.border_width ?? 0,border_color:d.border_color || ""};Object.entries(initial).forEach(([key,v])=>{if($(p+"_"+key))$(p+"_"+key).value=v;});
    ["fill","border_color"].forEach(name=>{const input=$(p+"_"+name),row=document.createElement("span"),swatch=document.createElement("input");row.className="dga_forger_inline";swatch.type="color";swatch.value=/^#[0-9a-f]{6}$/i.test(input.value)?input.value:"#000000";input.parentElement.appendChild(row);row.append(input,swatch);swatch.oninput=()=>{input.value=swatch.value;input.dispatchEvent(new Event("input",{bubbles:true}));};input.addEventListener("input",()=>{if(/^#[0-9a-f]{6}$/i.test(input.value))swatch.value=input.value;});if(name==="fill"){const clear=document.createElement("button");clear.type="button";clear.className="dga_btn dga_btn_secondary";clear.textContent="Clear";clear.onclick=()=>{input.value="";input.dispatchEvent(new Event("input",{bubbles:true}));};row.appendChild(clear);}});
    const swatch=document.createElement("canvas");swatch.width=swatch.height=32;swatch.style.cssText="width:32px;height:32px;border:1px solid #475569";$(p+"_configure").before(swatch);const paint=()=>{const c=swatch.getContext("2d");c.clearRect(0,0,32,32);if(d.fill_color){c.fillStyle=d.fill_color;c.fillRect(0,0,32,32);}window.DGA_FXEngine?.renderPattern?.(c,32,32,d.pattern,d.pattern_config || {});$(p+"_configure").disabled=!window.DGA_FXEngine?.getPatternDefinition?.(d.pattern);};
    if(inspector){initShadowFields("dga_fi",d);$("dga_fi_animation").onclick=openAnimation;$(p+"_rotation_number").oninput=()=>{$(p+"_rotation").value=value(p+"_rotation_number");};$(p+"_rotation").oninput=()=>{$(p+"_rotation_number").value=value(p+"_rotation");};}
    //=========This code for "Validate pattern IDs without interrupting typing"=========
    const checkId=()=>{if(!inspector)return true;const id=cleanLayerId(value(p+"_id")),key=state.inspector?.key,valid=!!id && !currentStack().layers.some((item,i)=>i!==key && item.element_id===id);$(p+"_id").style.borderColor=valid?"":"#ef4444";return valid;};
    const update=(event)=>{if(event?.target?.id===p+"_id" && inspector){checkId();return;}if(event?.target?.id===p+"_pattern"){d.pattern=value(p+"_pattern");d.pattern_config={...(window.DGA_FXEngine?.getPatternDefinition?.(d.pattern)?.defaults || {})};}if(inspector && !checkId())return;readPatternShapeFields(d,p,inspector);["sides","angle"].forEach(k=>$(p+"_"+k).parentElement.hidden=d.shape!=="polygon");$(p+"_radius").parentElement.hidden=d.shape!=="rounded_rect";paint();onChange();};area.oninput=update;$(p+"_id").onchange=()=>{if(checkId())update();};$(p+"_configure").onclick=()=>openPatternStudio({layer:d,onApply:()=>{paint();onChange();}});update();
    //=========This code for "Validate pattern IDs without interrupting typing"=========
  }
  //=========This code for "Pattern shape add and inspector controls"=========
  //=========This code for "Icon array properties"=========
  //=========This code for "Save group repeater properties"=========
  function readIconArrayFields(d,p){["element_id","arrangement","anchor_align","default_icon","socket_url","repeat_mode","source_group_id"].forEach(k=>d[k]=value(p+"_"+k));d.element_id=cleanLayerId(d.element_id);["width","height","x","y","spacing_x","spacing_y","arc_radius","start_angle","step_angle","icon_scale","preview_count"].forEach(k=>d[k]=number(p+"_"+k,d[k] ?? 0));d.width=Math.max(1,d.width);d.height=Math.max(1,d.height);d.icon_scale=Math.max(.2,Math.min(1.2,d.icon_scale));d.preview_count=Math.max(1,Math.min(8,Math.floor(d.preview_count)));}
  //=========This code for "Save group repeater properties"=========
  //=========This code for "Reuse icon array builder with an isolated stack"=========
  function buildIconArrayFields(area,d,p,changed,context={}){
    //=========This code for "Group repeater inspector fields"=========
    area.innerHTML=field("Element ID",p+"_element_id")+select("Repeat",p+"_repeat_mode",[["single_icon","Single Icon"],["group","Layer Group"]])+select("Source Group",p+"_source_group_id",[["","Choose group"],...((context.stack || currentStack()).groups || []).map(g=>[g.group_id,g.name || g.group_id])])+select("Arrangement",p+"_arrangement",[["linear","Linear Stack"],["arc","Curved Arc"]])+select("Anchor Alignment",p+"_anchor_align",[["start","Start"],["center","Center"]])+[["width","Item Width"],["height","Item Height"],["x","X"],["y","Y"],["spacing_x","Spacing X"],["spacing_y","Spacing Y"],["arc_radius","Arc Radius"],["start_angle","Start Angle (°)"],["step_angle","Step Angle (°)"]].map(([k,l])=>field(l,p+"_"+k,"number")).join("")+field("Default Icon Slug",p+"_default_icon")+field("Icon Scale (0.2–1.2)",p+"_icon_scale","number",'min="0.2" max="1.2" step="0.05"')+field("Preview Count (1–8)",p+"_preview_count","number",'min="1" max="8"')+field("Base Socket URL",p+"_socket_url")+button(p+"_pick","🖼️ Pick");
    //=========This code for "Group repeater inspector fields"=========
    //=========This code for "Initialize group repeater fields"=========
    area.classList.add("dga_forger_grid");const defaults={repeat_mode:"single_icon",source_group_id:"",arrangement:"linear",anchor_align:"start",width:44,height:44,x:0,y:0,spacing_x:0,spacing_y:46,arc_radius:120,start_angle:90,step_angle:22,default_icon:"icon",icon_scale:1,preview_count:3,socket_url:"",element_id:""};Object.keys(defaults).forEach(k=>$(p+"_"+k).value=d[k] ?? defaults[k]);$(p+"_pick").onclick=()=>openPicker(p+"_socket_url");
    //=========This code for "Initialize group repeater fields"=========
    //=========This code for "Show selected repeater mode"=========
    //=========This code for "Group repeater dimension reset"=========
    const reset=document.createElement("button");reset.type="button";reset.className="dga_btn dga_btn_secondary";reset.textContent="⊡ Reset to Group Size";reset.title="Reset item dimensions to source group";$(p+"_height").closest("label").after(reset);const resetSize=(spacing)=>{const id=value(p+"_source_group_id"),members=((context.stack || currentStack()).layers || []).map((layer,index)=>({layer,index})).filter(entry=>entry.layer.group_id===id && entry.layer.type!=="weather"),bounds=context.groupBounds?context.groupBounds(members):unionBounds(members);if(!id || !bounds)return;$(p+"_width").value=Math.max(1,Number(bounds.w.toFixed(3)));$(p+"_height").value=Math.max(1,Number(bounds.h.toFixed(3)));if(spacing){$(p+"_spacing_x").value="0";$(p+"_spacing_y").value=Math.max(1,Math.round(bounds.h));}changed();};reset.onclick=()=>resetSize(false);let oldMode=value(p+"_repeat_mode"),oldGroup=value(p+"_source_group_id");const update=()=>{const mode=value(p+"_repeat_mode"),group=value(p+"_source_group_id");reset.hidden=mode!=="group";if(mode==="group" && group && (mode!==oldMode || group!==oldGroup))resetSize(true);oldMode=mode;oldGroup=group;const arc=value(p+"_arrangement")==="arc";$(p+"_source_group_id").parentElement.hidden=value(p+"_repeat_mode")!=="group";["spacing_x","spacing_y"].forEach(k=>$(p+"_"+k).parentElement.hidden=arc);["arc_radius","start_angle","step_angle"].forEach(k=>$(p+"_"+k).parentElement.hidden=!arc);changed();};area.oninput=update;update();
    //=========This code for "Group repeater dimension reset"=========
    //=========This code for "Show selected repeater mode"=========
  }
  //=========This code for "Reuse icon array builder with an isolated stack"=========
  //=========This code for "Icon array properties"=========
  //=========This code for "Interactive add-layer preview dialog"=========
  //=========This code for "Weather and light property editors"=========
  //=========This code for "Dynamic schema-driven Weather and Light property editors"=========
  function buildFxFields(area,draft,prefix,onChange){
    const kind=draft.type,presets=kind==="weather"?window.DGA_FXEngine?.getWeatherPresets():window.DGA_FXEngine?.getLightPresets();
    if(!draft.preset && presets?.length)draft.preset=presets[0].id;
    const isDock=prefix==="dga_fx_dock";
    const hostStyle=isDock?"grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px 8px;width:100%":"display:contents";
    area.innerHTML=select("Preset",prefix+"_preset",(presets || []).map((p)=>[p.id,p.label]))+`<div id="${prefix}_dynamic_params" style="${hostStyle}"></div>`;
    const presetSel=$(prefix+"_preset");
    if(isDock && presetSel?.parentElement)presetSel.parentElement.style.gridColumn="span 6";
    if(draft.preset && !Array.from(presetSel.options).some(option=>option.value===draft.preset)){const option=document.createElement("option");option.value=draft.preset;option.textContent=draft.preset+" (unavailable)";presetSel.appendChild(option);}
    presetSel.value=draft.preset || (presets?.[0]?.id || "");
    const paramsHost=$(prefix+"_dynamic_params");
    //=========This code for "Display implicit legacy effect values"=========
    function implicitValue(key){
      const id=String(draft.preset || ""),rain=/rain|storm_slash|meteor/.test(id);
      const defaults={speed:100,count:60,size:4,angle:kind==="weather"?15:0,sway:25,shape:"auto",opacity:kind==="light"?.85:1,blend_mode:kind==="light"?"screen":"source-over",intensity:100,pos_x:50,pos_y:30,radius:80,core_ratio:40,halo_alpha:100,ring_width:.3,streak_length:2,spin_rate:100,twinkle:0,spread_x:5,branches:id==="lightning_chain"?5:3,bolt_width:1,flame_tongues:4,flame_size_max:100,flame_size_min:50,flame_width:100,ray_length:80,spoke_alpha:.5,ray_count:/sun_flare|sun_god_rays|moonlight_beam/.test(id)?12:7,beam_spread:/spotlight/.test(id)?.4:.1,ring_scale:27,inner_clear:15,ribbon_count:5,wave_height:8,trigger_mode:"continuous",interval_sec:draft.trigger_mode==="random"?1.5:3,max_interval_sec:5.5,burst_sec:.5,glyph_chars:id==="matrix_glyphs"?"01":"ᚠᚢᚱᚲ"};
      if(key==="secondary_color")return kind==="weather"?"#fff4bc":"#ffffff";
      if(key==="color")return kind==="weather"?(rain?"#b9ddff":/snow|blizzard|frost|feather/.test(id)?"#f4fbff":/ember|fire/.test(id)?"#ff9f43":/leaves|blossom/.test(id)?"#e99e57":/mist|smoke|ash|dust/.test(id)?"#aabaca":"#99d9ff"):(/frost|moon/.test(id)?"#bde9ff":/crimson|lava/.test(id)?"#ff523e":/emerald/.test(id)?"#62ffa9":/arcane|portal|plasma/.test(id)?"#ba7cff":"#ffe299");
      return defaults[key];
    }
    //=========This code for "Display implicit legacy effect values"=========
    function renderSchemaControls(){
      paramsHost.replaceChildren();
      const def=window.DGA_FXEngine?.getFxDefinition?.(kind,draft.preset);
      const schema=def?.schema?.length ? def.schema : (window.DGA_FXEngine?.getFxDefinition?.(kind,presets?.[0]?.id)?.schema || []);
      schema.forEach((item)=>{
        //=========This code for "Skip hidden_flag schema descriptors and add random color dice toggle"=========
        if(!item.key || item.type==="hidden_flag")return;
        //=========This code for "Skip hidden_flag schema descriptors and add random color dice toggle"=========
        const labelEl=document.createElement("label"),row=document.createElement("span");
        labelEl.append(document.createTextNode(item.label || item.key));
        row.className="dga_forger_inline";
        let input;
        if(item.type==="select"){
          input=document.createElement("select");
          (item.options || []).forEach((opt)=>{
            const o=document.createElement("option");
            o.value=typeof opt==="object"?(opt.value ?? opt.id):opt;
            o.textContent=typeof opt==="object"?(opt.label ?? o.value):opt;
            input.appendChild(o);
          });
        }else{
          input=document.createElement("input");
          input.type=item.type==="color"?"text":(item.type || "text");
          if(item.min!=null)input.min=item.min;
          if(item.max!=null)input.max=item.max;
          if(item.step!=null)input.step=item.step;
        }
        input.id=prefix+"_"+item.key;
        const currentVal=item.key==="interval_sec"?(draft.trigger_mode==="random"?draft.min_interval_sec:draft.interval_sec):draft[item.key];
        const resolvedVal=currentVal ?? (def?.category === (kind==="weather"?"Weather":"Lighting") ? implicitValue(item.key) : undefined) ?? def?.defaults?.[item.key] ?? item.default ?? "";
        if(item.type==="checkbox")input.checked=!!resolvedVal;
        else input.value=resolvedVal;
        // Existing layers keep their implicit renderer defaults until explicitly edited.
        row.appendChild(input);
        let extra=null;
        let syncRandomToggleState=null;
        function updateRangeWarning(numVal){
          if(!extra)return;
          const isUnder = item.min!=null && numVal < Number(item.min);
          const isOver = item.max!=null && numVal > Number(item.max);
          if(isUnder || isOver){
            extra.style.color = "#ef4444";
            extra.style.borderColor = "#ef4444";
            extra.style.background = "rgba(239, 68, 68, 0.15)";
            extra.title = "Value is outside recommended range (" + (item.min ?? "-∞") + " – " + (item.max ?? "+∞") + ")";
          }else{
            extra.style.color = "";
            extra.style.borderColor = "";
            extra.style.background = "";
            extra.title = "";
          }
        }
        if(item.type==="range"){
          extra=document.createElement("input");
          extra.type="number";
          extra.id=prefix+"_"+item.key+"_number";
          extra.style.cssText="width:52px;flex:0 0 52px;text-align:center;padding:2px 4px;";
          if(item.step!=null)extra.step=item.step;
          extra.value=input.value;
          updateRangeWarning(Number(extra.value));
          extra.oninput=()=>{
            if(extra.value==="")return;
            const num=Number(extra.value);
            if(!Number.isFinite(num))return;
            updateRangeWarning(num);
            if(item.min!=null && item.max!=null){
              input.value=Math.max(Number(item.min),Math.min(Number(item.max),num));
            }else{
              input.value=num;
            }
            draft[item.key]=num;
            onChange();
          };
          row.appendChild(extra);
        }
        if(item.type==="color"){
          extra=document.createElement("input");
          extra.type="color";
          extra.style.cssText="width:36px;flex:0 0 36px;height:28px;padding:2px;cursor:pointer;";
          extra.value=/^#[0-9a-f]{6}$/i.test(input.value)?input.value:"#ffffff";
          extra.oninput=()=>{input.value=extra.value;input.dispatchEvent(new Event("input"));};
          row.appendChild(extra);
          //=========This code for "Random color dice toggle button next to color swatch"=========
          if(item.randomToggleKey){
            const diceBtn=document.createElement("button");
            diceBtn.type="button";
            diceBtn.id=prefix+"_"+item.randomToggleKey+"_btn";
            diceBtn.textContent="🎲";
            diceBtn.title="Randomize color per burst";
            diceBtn.style.cssText="width:30px;flex:0 0 30px;height:28px;padding:0;border-radius:4px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:14px;transition:all 0.15s ease;";
            syncRandomToggleState=()=>{
              const active=Boolean(draft[item.randomToggleKey]);
              diceBtn.setAttribute("aria-pressed",active?"true":"false");
              if(active){
                diceBtn.style.background="#0284c7";
                diceBtn.style.border="1px solid #38bdf8";
                diceBtn.style.color="#ffffff";
                diceBtn.style.boxShadow="0 0 8px rgba(56,189,248,0.45)";
                input.style.opacity="0.55";
              }else{
                diceBtn.style.background="#1e293b";
                diceBtn.style.border="1px solid #334155";
                diceBtn.style.color="#94a3b8";
                diceBtn.style.boxShadow="none";
                input.style.opacity="1";
              }
            };
            diceBtn.addEventListener("click",()=>{
              draft[item.randomToggleKey]=!draft[item.randomToggleKey];
              syncRandomToggleState();
              onChange();
            });
            syncRandomToggleState();
            row.appendChild(diceBtn);
          }
          //=========This code for "Random color dice toggle button next to color swatch"=========
        }
        input.addEventListener("input",()=>{
          let val=item.type==="checkbox"?input.checked:(item.type==="range" || item.type==="number")?Number(input.value):input.value;
          if(item.type==="range"){
            if(extra){extra.value=val;updateRangeWarning(val);}
            draft[item.key]=val;
          }else{
            if(item.key==="interval_sec"){
              draft[draft.trigger_mode==="random"?"min_interval_sec":"interval_sec"]=val;
            }else{
              draft[item.key]=val;
            }
            if(extra && item.type==="color" && /^#[0-9a-f]{6}$/i.test(val))extra.value=val;
            //=========This code for "Disable random color mode when user picks a fixed color"=========
            if(item.randomToggleKey){
              draft[item.randomToggleKey]=false;
              syncRandomToggleState?.();
            }
            //=========This code for "Disable random color mode when user picks a fixed color"=========
          }
          if(item.key==="trigger_mode"){const interval=$(prefix+"_interval_sec");if(interval)interval.value=(val==="random"?draft.min_interval_sec:draft.interval_sec) ?? (val==="random"?1.5:3);syncTriggerVisibility();}
          onChange();
        });
        labelEl.appendChild(row);
        paramsHost.appendChild(labelEl);
      });
      function syncTriggerVisibility(){
        const mode=draft.trigger_mode || "continuous";
        const intWrap=$(prefix+"_interval_sec")?.closest("label");
        const maxWrap=$(prefix+"_max_interval_sec")?.closest("label");
        const burstWrap=$(prefix+"_burst_sec")?.closest("label");
        if(intWrap)intWrap.hidden=mode==="continuous";
        if(maxWrap)maxWrap.hidden=mode!=="random";
        if(burstWrap)burstWrap.hidden=mode==="continuous";
      }
      syncTriggerVisibility();
    }
    presetSel.addEventListener("change",()=>{
      const nextPreset=presetSel.value;
      draft.preset=nextPreset;
      const nextDef=window.DGA_FXEngine?.getFxDefinition?.(kind,nextPreset);
      if(nextDef?.defaults){
        Object.entries(nextDef.defaults).forEach(([k,v])=>{
          if(k!=="opacity" && k!=="blend_mode")draft[k]=v;
        });
      }
      renderSchemaControls();
      onChange();
    });
    renderSchemaControls();
  }
  //=========This code for "Dynamic schema-driven Weather and Light property editors"=========
  //=========This code for "Live FX target callback contract"=========
  function openFxStudio(targetOpts){
    const target=targetOpts?.layer && typeof targetOpts.layer==="object"?targetOpts:null,source=target?.layer || state.inspector?.draft;if(!source)return;const working=clone(source),initial=target?clone(source):null;
  //=========This code for "Live FX target callback contract"=========
    let modal=$("dga_forger_fx_modal");if(!modal){modal=document.createElement("div");modal.id="dga_forger_fx_modal";modal.className="dga_forger_modal dga_hidden";modal.innerHTML='<div class="dga_forger_dialog"><div class="dga_forger_row"><strong>🎬 Live FX Studio</strong><button type="button" class="dga_btn dga_btn_danger" id="dga_fx_close">X</button></div><div class="dga_forger_grid"><div id="dga_fx_stage" style="position:relative;width:260px;height:340px;max-width:100%;background:#111827;overflow:hidden"></div><div id="dga_fx_modal_fields" class="dga_forger_grid"></div></div><div class="dga_forger_row"><button type="button" class="dga_btn dga_btn_primary" id="dga_fx_apply">Apply FX</button><button type="button" class="dga_btn dga_btn_secondary" id="dga_fx_cancel">Cancel</button></div></div>';document.body.appendChild(modal);modal.onpointerdown=(e)=>{if(e.target===modal)closeDialog("dga_forger_fx_modal");};$("dga_fx_close").onclick=()=>closeDialog("dga_forger_fx_modal");$("dga_fx_cancel").onclick=()=>closeDialog("dga_forger_fx_modal");}
    //=========This code for "Live FX target title"=========
    const title=modal.querySelector(".dga_forger_dialog > .dga_forger_row > strong");if(title)title.textContent="🎬 Live FX Studio"+(target?.titleSuffix?" — "+String(target.titleSuffix):"");
    //=========This code for "Live FX target title"=========
    const stage=$("dga_fx_stage");const repaint=()=>{stage.querySelectorAll("canvas").forEach((c)=>{c.dgaStopFX?.();c.remove();});window.DGA_FXEngine?.mountLiveCanvas(stage,260,340,working);};
    buildFxFields($("dga_fx_modal_fields"),working,"dga_fx_modal",repaint);
    //=========This code for "Apply FX to an isolated target"=========
    $("dga_fx_apply").onclick=()=>{if(target){for(const [key,val] of Object.entries(working))if(JSON.stringify(val)!==JSON.stringify(initial[key]))target.layer[key]=val;closeDialog("dga_forger_fx_modal");target.onUpdate?.(target.layer);return;}if(!state.inspector)return;const before=clone(state.template);state.inspector.draft=clone(working);currentStack().layers[state.inspector.key]=clone(working);recordHistory(before);closeDialog("dga_forger_fx_modal");renderTemplate();openInspector("layer",state.inspector.key);};
    //=========This code for "Apply FX to an isolated target"=========
    showDialog("dga_forger_fx_modal");repaint();
  }
  //=========This code for "Weather and light property editors"=========
  //=========This code for "Organize compact inspector coordinate controls"=========
  return { openAddLayer, readPatternShapeFields, buildPatternShapeFields, readIconArrayFields, buildIconArrayFields, buildFxFields, openFxStudio };
};
