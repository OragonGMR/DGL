"use strict";
window.DGA_ForgerControls = function (getContext) {
  function bindControls() {
    //=========This code for "Bind single-level grouping shortcuts"=========
    const { state, $, value, clone, client, validContext, forgerHistory, forgerRedoStack, DGA_STANDARD_TEST_EMBLEM_URL, blurActiveForgerInput, openCanvasQuickAdd, currentStack, syncStackZones, clearInspector, recordHistory, renderTemplate, refreshSelectedInspector, updateHistoryButtons, blankTemplate, clearHistory, renderLists, normalizeTemplate, deleteRow, saveTemplate, handleError, syncTemplate, cardSkeleton, drawPreview, openFontPicker, paintPatternSwatch, openPatternStudio, openBordersStudio, switchActiveFace, defaultStack, zones, previewCard, previewTemplate, openPicker, resetElement, renderElementList, upsertRows, elementPayload, forgerGroups, showDialog, closeDialog, forgerNotice, notice } = getContext();
    document.addEventListener("keydown",event=>{if(!(event.ctrlKey || event.metaKey) || event.altKey || !(event.code==="KeyG" || event.key.toLowerCase()==="g") || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName || "") || event.target?.isContentEditable || $("dga_dev_studio_modal")?.classList.contains("dga_hidden") || $("dga_dev_tab_card_creator")?.classList.contains("dga_hidden") || $("dga_forger_template_view")?.classList.contains("dga_hidden") || document.querySelector(".dga_forger_modal:not(.dga_hidden)"))return;event.preventDefault();if(event.shiftKey)forgerGroups.ungroup();else forgerGroups.group();});
    //=========This code for "Bind single-level grouping shortcuts"=========
    //=========This code for "Scrollable blueprint preview zoom controls"=========
    const zoomViewport=$("dga_forger_preview_viewport"),zoomPreview=$("dga_forger_preview"),zoomLabel=$("dga_forger_zoom_label");
    const setPreviewZoom=next=>{state.previewZoom=Math.max(.25,Math.min(4,Number.isFinite(Number(next))?Number(next):1));zoomPreview.style.setProperty("--dga-forger-zoom",state.previewZoom);zoomLabel.textContent=Math.round(state.previewZoom*100)+"%";};
    setPreviewZoom(state.previewZoom || 1);$("dga_forger_zoom_out").onclick=()=>setPreviewZoom(state.previewZoom-.25);$("dga_forger_zoom_in").onclick=()=>setPreviewZoom(state.previewZoom+.25);$("dga_forger_zoom_reset").onclick=()=>setPreviewZoom(1);
    zoomViewport.addEventListener("wheel",event=>{if(!event.ctrlKey && !event.metaKey)return;event.preventDefault();setPreviewZoom(state.previewZoom+(event.deltaY<0?.25:-.25));},{passive:false});
    //=========This code for "Scrollable blueprint preview zoom controls"=========
    //=========This code for "Preview grid settings"=========
    state.previewGrid=state.previewGrid || {enabled:false,snap:false,size:20,anchor:"corner"};
    const grid=state.previewGrid,gridVisible=$("dga_forger_grid_visible"),gridSnap=$("dga_forger_grid_snap"),gridSize=$("dga_forger_grid_size"),gridAnchor=$("dga_forger_grid_anchor");
    gridVisible.checked=grid.enabled;gridSnap.checked=grid.snap;gridSize.value=grid.size;gridAnchor.value=grid.anchor;
    gridVisible.onchange=()=>{grid.enabled=gridVisible.checked;drawPreview();};gridSnap.onchange=()=>{grid.snap=gridSnap.checked;};gridAnchor.onchange=()=>{grid.anchor=gridAnchor.value;};
    const updateGridSize=()=>{const size=Number(gridSize.value);if(gridSize.value!=="" && Number.isFinite(size) && size>=2){grid.size=Math.max(2,Math.round(size));drawPreview();}};
    gridSize.addEventListener("input",updateGridSize);gridSize.addEventListener("change",()=>{updateGridSize();gridSize.value=grid.size;});
    //=========This code for "Preview grid settings"=========
    //=========This code for "Release input focus on canvas and layer selection"=========
    $("dga_forger_preview_viewport")?.addEventListener("pointerdown",event=>{if(event.target.closest("#dga_forger_canvas,.dga_forger_hit,.dga_forger_reticle") || event.target===$("dga_forger_preview_viewport") || event.target===$("dga_forger_preview"))blurActiveForgerInput();},true);
    $("dga_forger_layers").addEventListener("click",event=>{if(event.target.closest(".dga_forger_listrow"))blurActiveForgerInput();},true);
    //=========This code for "Release input focus on canvas and layer selection"=========
    //=========This code for "Bind background double-click quick add"=========
    $("dga_forger_canvas").addEventListener("dblclick",openCanvasQuickAdd);
    //=========This code for "Bind background double-click quick add"=========
    //=========This code for "Delete selected layers with keyboard"=========
    //=========This code for "Remove empty groups after deleting selection"=========
    document.addEventListener("keydown",(event)=>{const target=event.target;if(!["Delete","Backspace"].includes(event.key) || event.ctrlKey || event.metaKey || event.altKey || $("dga_dev_studio_modal")?.classList.contains("dga_hidden") || $("dga_dev_tab_card_creator")?.classList.contains("dga_hidden") || $("dga_forger_template_view")?.classList.contains("dga_hidden") || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName || "") || target?.isContentEditable || document.querySelector(".dga_forger_modal:not(.dga_hidden)") || !state.selectedIndices.length)return;event.preventDefault();const before=clone(state.template),stack=currentStack();state.selectedIndices.slice().sort((a,b)=>b-a).forEach((index)=>{const layer=stack.layers[index];if(layer)delete state.previewSamples[layer.element_id];stack.layers.splice(index,1);});stack.groups=(stack.groups || []).filter(group=>stack.layers.some(layer=>layer.group_id===group.group_id));syncStackZones(stack);state.selectedIndices=[];state.primeIndex=null;state.selectedOverlay=null;clearInspector(true);recordHistory(before);renderTemplate();});
    //=========This code for "Remove empty groups after deleting selection"=========
    //=========This code for "Delete selected layers with keyboard"=========
    //=========This code for "Forger undo and redo keyboard shortcuts"=========
    //=========This code for "Keyboard-layout independent undo and redo"=========
    document.addEventListener("keydown",(event)=>{
      const target=event.target;
      if(!(event.ctrlKey || event.metaKey) || event.altKey || $("dga_dev_studio_modal")?.classList.contains("dga_hidden") || $("dga_dev_tab_card_creator")?.classList.contains("dga_hidden") || $("dga_forger_template_view")?.classList.contains("dga_hidden"))return;
      const key=event.key.toLowerCase();
      if(event.code==="KeyD" || key==="d"){
        event.preventDefault();
        state.selectedIndices=[];
        state.primeIndex=null;
        state.selectedOverlay=null;
        clearInspector(true);
        document.querySelectorAll("#dga_forger_layers .dga_forger_listrow[data-layer-index]").forEach(row=>{row.classList.remove("dga_forger_row_selected","dga_forger_row_prime");});
        drawPreview(true);
        return;
      }
      const isPlainTextInput = (target?.tagName==="TEXTAREA" || (target?.tagName==="INPUT" && target.type==="text" && !target.closest("#dga_fx_dock_dynamic_params"))) || target?.isContentEditable;
      if(isPlainTextInput)return;
      const undo=(event.code==="KeyZ" || key==="z") && !event.shiftKey,redo=(event.code==="KeyY" || key==="y") || ((event.code==="KeyZ" || key==="z") && event.shiftKey);
      if(!undo && !redo)return;
      event.preventDefault();
      if(target && /^(INPUT|SELECT)$/.test(target.tagName))target.blur();
      $(undo?"dga_forger_btn_undo":"dga_forger_btn_redo")?.click();
    });
    //=========This code for "Keyboard-layout independent undo and redo"=========
    //=========This code for "Forger undo and redo keyboard shortcuts"=========
    //=========This code for "Subtab selection and template history controls"=========
    const setTab=(template)=>{ $("dga_forger_template_view").classList.toggle("dga_hidden",!template);$("dga_forger_element_view").classList.toggle("dga_hidden",template);$("dga_forger_tab_template").classList.toggle("dga_tab_active",template);$("dga_forger_tab_element").classList.toggle("dga_tab_active",!template); };
    $("dga_forger_tab_template").onclick=()=>setTab(true);
    $("dga_forger_tab_element").onclick=()=>setTab(false);
    setTab(true);
    //=========This code for "Clear stale selections after history restore"=========
    const restoreHistory=(source,destination)=>{
      if(!source.length)return;
      const previous=currentStack().layers, selected=state.selectedIndices.map(index=>previous[index]?.element_id).filter(Boolean), prime=previous[state.primeIndex]?.element_id;
      destination.push(clone(state.template));state.template=source.pop();
      const front=state.template.layer_stack_config, stack=state.face==="back"?front?.back_template:front;
      const layers=stack && !stack.mirror_front && Array.isArray(stack.layers)?stack.layers:[];
      state.selectedIndices=selected.map(id=>layers.findIndex(layer=>layer?.element_id===id)).filter(index=>index>=0);
      const primeIndex=prime?layers.findIndex(layer=>layer?.element_id===prime):-1;
      state.primeIndex=state.selectedIndices.includes(primeIndex)?primeIndex:(state.selectedIndices.at(-1) ?? null);
      const active=layers[state.primeIndex];state.selectedOverlay=active?{kind:active.type==="text"?"zone":"layer",keyOrIndex:active.type==="text"?active.zone_key:state.primeIndex,face:state.face}:null;
      renderTemplate();refreshSelectedInspector();updateHistoryButtons();
    };
    $("dga_forger_btn_undo").onclick=()=>restoreHistory(forgerHistory,forgerRedoStack);
    $("dga_forger_btn_redo").onclick=()=>restoreHistory(forgerRedoStack,forgerHistory);
    //=========This code for "Clear stale selections after history restore"=========
    //=========This code for "Track the loaded template identity"=========
    $("dga_forger_tpl_new").onclick=()=>{ state.loadedTemplateId=null;state.template=blankTemplate();state.face="front";clearHistory();renderTemplate();renderLists(); };
    const duplicateBtn=$("dga_forger_tpl_duplicate");
    if(duplicateBtn){
      duplicateBtn.onclick=()=>{
        const templates=Array.isArray(state.templates)?state.templates:[];
        if(!templates.length){
          if(typeof forgerNotice==="function")forgerNotice({title:"No Templates",what:"There are no saved templates in this game to copy.",where:"2. Component Forger → Template Blueprint Forger"});
          else if(typeof notice==="function")notice("No templates available to copy.");
          return;
        }
        const sourceSelect=$("dga_forger_copy_tpl_source"),idInput=$("dga_forger_copy_tpl_id"),typeInput=$("dga_forger_copy_tpl_type"),statusEl=$("dga_forger_copy_tpl_status");
        if(statusEl)statusEl.textContent="";
        sourceSelect.replaceChildren();
        templates.forEach(t=>{const opt=document.createElement("option");opt.value=t.template_id;opt.textContent=`${t.template_id} (${t.card_type_name || "standard"})`;sourceSelect.appendChild(opt);});
        const currentId=state.loadedTemplateId || state.template?.template_id;
        if(currentId && templates.some(t=>t.template_id===currentId))sourceSelect.value=currentId;
        else sourceSelect.value=templates[0].template_id;
        const updateSuggestedId=()=>{
          const selId=sourceSelect.value,srcTpl=templates.find(t=>t.template_id===selId);
          let candidate=selId+"_copy",n=2;
          while(templates.some(t=>t.template_id===candidate)){candidate=selId+"_copy_"+n++;}
          if(idInput)idInput.value=candidate;
          if(typeInput)typeInput.value=srcTpl?.card_type_name?srcTpl.card_type_name+" copy":"";
          if(statusEl)statusEl.textContent="";
        };
        sourceSelect.onchange=updateSuggestedId;updateSuggestedId();
        const cancelBtn=$("dga_forger_copy_tpl_cancel");if(cancelBtn)cancelBtn.onclick=()=>closeDialog("dga_forger_copy_template_modal");
        const applyBtn=$("dga_forger_copy_tpl_apply");
        if(applyBtn){
          applyBtn.onclick=()=>{
            const newId=(idInput?.value || "").trim(),newType=(typeInput?.value || "").trim();
            if(!newId){if(statusEl)statusEl.textContent="Please enter a valid Template ID.";return;}
            if(templates.some(t=>t.template_id===newId)){if(statusEl)statusEl.textContent="A template with this ID already exists. Choose a unique ID.";return;}
            const selId=sourceSelect.value,srcTpl=templates.find(t=>t.template_id===selId);
            if(!srcTpl){if(statusEl)statusEl.textContent="Source template not found.";return;}
            const newTpl=clone(srcTpl);
            newTpl.template_id=newId;newTpl.card_type_name=newType || newId;delete newTpl.id;
            state.loadedTemplateId=null;state.template=newTpl;state.face="front";clearHistory();
            closeDialog("dga_forger_copy_template_modal");renderTemplate();renderLists();
            const saveStatus=$("dga_forger_save_status");if(saveStatus){saveStatus.textContent="Unsaved copy (draft)";saveStatus.style.color="#fbbf24";}
            if(typeof notice==="function")notice("✓ Duplicated from "+selId+" as '"+newId+"'. Make your edits and click 'Save Template'.");
          };
        }
        showDialog("dga_forger_copy_template_modal");
      };
    }
    $("dga_forger_tpl_existing").onchange=()=>{ const t=state.templates.find((x)=>x.template_id===value("dga_forger_tpl_existing")); if(t){state.loadedTemplateId=t.template_id;state.template=normalizeTemplate(t);state.face="front";clearHistory();renderTemplate();} };
    //=========This code for "Track the loaded template identity"=========
    //=========This code for "Subtab selection and template history controls"=========
    $("dga_forger_tpl_delete").onclick=()=>deleteRow("dga_card_templates","template_id",state.template.template_id);
    //=========This code for "Non-null template back image save"=========
    //=========This code for "Save or rename a template while retaining editor state"=========
    $("dga_forger_tpl_save").onclick=saveTemplate;
    //=========This code for "Save or rename a template while retaining editor state"=========
    //=========This code for "Non-null template back image save"=========
    //=========This code for "Reset history on template JSON replacement"=========
    $("dga_forger_tpl_fill").onclick=()=>{try{const t=JSON.parse(value("dga_forger_tpl_json"));if(!t || Array.isArray(t) || typeof t!=="object")throw new Error("Expected a template JSON object.");if(t.game_id && t.game_id!==state.game)throw new Error("Template belongs to a different game.");state.loadedTemplateId=null;state.template=normalizeTemplate(t);state.template.game_id=state.game;state.face="front";clearHistory();renderTemplate();}catch(e){handleError(e);}};
    //=========This code for "Reset history on template JSON replacement"=========
    //=========This code for "Copy live template JSON and update the editor"=========
    $("dga_forger_tpl_copy").onclick=async()=>{try{syncTemplate();const json=JSON.stringify(state.template,null,2);$("dga_forger_tpl_json").value=json;await navigator.clipboard.writeText(json);}catch(e){handleError(e);}};
    //=========This code for "Copy dynamic card skeleton"=========
    $("dga_forger_skeleton_copy").onclick=async()=>{try{syncTemplate();await navigator.clipboard.writeText(JSON.stringify(cardSkeleton(),null,2));$("dga_forger_skeleton_status").textContent="Card skeleton copied.";}catch(e){handleError(e);}};
    //=========This code for "Copy dynamic card skeleton"=========
    //=========This code for "Copy live template JSON and update the editor"=========
    $("dga_forger_size").onchange=()=>{if(value("dga_forger_size")!=="custom"){[$("dga_forger_width").value,$("dga_forger_height").value]=value("dga_forger_size").split(",");syncTemplate();drawPreview();}};
    //=========This code for "Resolve selected blueprint font URL"=========
    $("dga_forger_font_family").addEventListener("input",()=>{const selected=$("dga_forger_font_family").selectedOptions[0];$("dga_forger_font_url").value=selected?.dataset.url || "";});
    $("dga_forger_family_pick").onclick=()=>openFontPicker("blueprint");
    //=========This code for "Resolve selected blueprint font URL"=========
    //=========This code for "Bind existing blueprint fields"=========
    //=========This code for "Coalesce rapid Forger preview draws"=========
    ["tpl_id","tpl_card_type","width","height","shape","sides","angle","radius","base","snap","font_family","font_url","back_url"].forEach((id)=>{const input=$("dga_forger_"+id);if(!input)return;input.addEventListener("input",()=>{syncTemplate();$("dga_forger_polygon_fields").hidden=value("dga_forger_shape")!=="polygon";$("dga_forger_radius_field").hidden=value("dga_forger_shape")!=="rounded_rect";state.schedulePreviewDraw?state.schedulePreviewDraw():drawPreview();});input.addEventListener("change",()=>{syncTemplate();drawPreview();});});
    //=========This code for "Coalesce rapid Forger preview draws"=========
    //=========This code for "Bind existing blueprint fields"=========
    //=========This code for "Change base pattern and repaint swatch"=========
    $("dga_forger_base_pattern").onchange=()=>{const stack=currentStack(),next=value("dga_forger_base_pattern"),before=clone(state.template);if(stack.base_pattern!==next){const def=window.DGA_FXEngine?.getPatternDefinition?.(next);stack.base_pattern=next;stack.base_pattern_config=def?{...def.defaults}:{};}syncTemplate();recordHistory(before);paintPatternSwatch();drawPreview();};
    $("dga_forger_base").addEventListener("input",paintPatternSwatch);$("dga_forger_pattern_config").onclick=openPatternStudio;
    //=========This code for "Open and quickly add card border layers"=========
    $("dga_forger_border_studio_btn").onclick=()=>{syncTemplate();openBordersStudio(false);};$("dga_forger_border_quick_add").onclick=()=>{syncTemplate();openBordersStudio(true);};
    //=========This code for "Open and quickly add card border layers"=========
    //=========This code for "Change base pattern and repaint swatch"=========
    //=========This code for "Keep selection scoped to the edited face"=========
    //=========This code for "Quick fix templated back editing"=========
    $("dga_forger_edit_face").onchange=()=>switchActiveFace(value("dga_forger_edit_face"));
    //=========This code for "Quick fix templated back editing"=========
    //=========This code for "Keep selection scoped to the edited face"=========
    //=========This code for "Visible templated back initialization and auto-focus"=========
    $("dga_forger_back_mode").onchange=()=>{syncTemplate();const mode=value("dga_forger_back_mode"),front=state.template.layer_stack_config,transparent=v=>{const c=String(v||"").trim().toLowerCase();return !c || c==="transparent" || /^#([0-9a-f]{3}0|[0-9a-f]{6}00)$/i.test(c) || /^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*0(?:\.0+)?\s*\)$/.test(c);};if(mode==="mirror_front")front.back_template={mirror_front:true};else if(mode==="static_url")delete front.back_template;else if(!front.back_template || front.back_template.mirror_front){front.back_template=defaultStack();["shape","sides","shape_angle","border_radius"].forEach(k=>{if(front[k]!==undefined)front.back_template[k]=front[k];});if(!transparent(front.base_color))front.back_template.base_color=front.base_color;}state.face=mode==="templated"?"back":"front";if($("dga_forger_edit_face"))$("dga_forger_edit_face").value=state.face;if($("dga_forger_preview_face"))$("dga_forger_preview_face").value=state.face;state.selectedIndices=[];state.primeIndex=null;state.selectedOverlay=null;clearInspector(true);renderTemplate();};
    const copyFrontToBackBtn=$("dga_forger_copy_front_to_back");
    if(copyFrontToBackBtn){
      copyFrontToBackBtn.onclick=()=>{
        if(!state.template)return;
        syncTemplate();
        const before=clone(state.template),front=state.template.layer_stack_config;
        if(!front)return;
        const back=clone(front);
        delete back.back_template;
        delete back.mirror_front;
        if(Array.isArray(back.layers)){
          back.layers.forEach(l=>{
            if(l && typeof l==="object"){
              l.locked=false;
              delete l.layout_locked;
            }
          });
        }
        front.back_template=back;
        syncStackZones(back);
        if($("dga_forger_back_mode"))$("dga_forger_back_mode").value="templated";
        state.face="back";
        if($("dga_forger_edit_face"))$("dga_forger_edit_face").value="back";
        if($("dga_forger_preview_face"))$("dga_forger_preview_face").value="back";
        state.selectedIndices=[];
        state.primeIndex=null;
        state.selectedOverlay=null;
        clearInspector(true);
        recordHistory(before);
        renderTemplate();
        if(typeof notice==="function")notice("✓ Front face copied to Back face (templated). All elements and layers are editable on the Back face.");
      };
    }
    //=========This code for "Visible templated back initialization and auto-focus"=========
    //=========This code for "Record new layer and zone history"=========
    $("dga_forger_add_layer").onclick=()=>{syncTemplate();const before=clone(state.template);currentStack().layers.push({x:0,y:0,width:state.template.canvas_width,height:state.template.canvas_height,opacity:1,blend_mode:"source-over",url:""});recordHistory(before);renderTemplate();};
    $("dga_forger_add_zone").onclick=()=>{syncTemplate();const before=clone(state.template);let i=1;while(zones()["zone_"+i])i++;currentStack().layers.push({type:"text",zone_key:"zone_"+i,source:"title",x:20,y:40,width:200,font_size:20,color:"#ffffff"});syncStackZones(currentStack());recordHistory(before);renderTemplate();};
    //=========This code for "Record new layer and zone history"=========
    $("dga_forger_preview_face").onchange=()=>switchActiveFace(value("dga_forger_preview_face")); $("dga_forger_preview_lang").onchange=drawPreview;
    //=========This code for "Use fallback emblem in HD preview"=========
    //=========This code for "Preview icon arrays in HD inspection"=========
    $("dga_forger_hd").onclick=()=>{syncTemplate();window.DGA_CardRenderer?.openCardInspectModal(previewCard(),previewTemplate(false),null,{face:value("dga_forger_preview_face"),isPreview:true,previewIconUrl:DGA_STANDARD_TEST_EMBLEM_URL});};
    //=========This code for "Preview icon arrays in HD inspection"=========
    //=========This code for "Use fallback emblem in HD preview"=========
    //=========This code for "Background image picker and preview refresh"=========
    $("dga_forger_base_image_pick").onclick=()=>openPicker("dga_forger_base_image_url");
    //=========This code for "Static back image storage picker"=========
    $("dga_forger_back_pick").onclick=()=>openPicker("dga_forger_back_url");
    //=========This code for "Static back image storage picker"=========
    $("dga_forger_base_image_url").addEventListener("input",()=>{syncTemplate();drawPreview();});
    //=========This code for "Background image picker and preview refresh"=========
    $("dga_forger_font_pick").onclick=()=>openPicker("dga_forger_font_url"); $("dga_forger_primary_pick").onclick=()=>openPicker("dga_forger_el_primary"); $("dga_forger_secondary_pick").onclick=()=>openPicker("dga_forger_el_secondary");
    $("dga_forger_el_new").onclick=resetElement; $("dga_forger_el_search").oninput=renderElementList;
    $("dga_forger_el_save").onclick=async()=>{try{await upsertRows("dga_game_elements","element_id",[elementPayload()]);}catch(e){handleError(e);}};
    //=========This code for "Batch import elements with storage art matching"=========
    $("dga_forger_el_fill").onclick=async()=>{
      const report=$("dga_forger_el_import_status");
      try{
        const parsed=JSON.parse(value("dga_forger_el_json")), records=Array.isArray(parsed)?parsed:[parsed];
        if(!records.length || records.some((r)=>!r || Array.isArray(r) || typeof r!=="object"))throw new Error("Enter an element object or a non-empty array of objects.");
        if(!validContext() || !state.loaded)throw new Error("Select a saved game and connect to Supabase first.");
        //=========This code for "Count dynamic artwork matches"=========
        const game=state.game,version=state.version,storage=client().storage.from("dga_assets"),folders=new Map(),unmatched=[],warnings=[];let dynamicMatched=0,dynamicUnmatched=0;
        //=========This code for "Count dynamic artwork matches"=========
        report.textContent="Resolving artwork and saving…";
        async function fileNames(folder){
          if(folders.has(folder))return folders.get(folder);
          const promise=(async()=>{const all=[];for(let offset=0;;offset+=1000){const {data,error}=await storage.list("dga_games/"+game+"/"+folder,{limit:1000,offset,sortBy:{column:"name",order:"asc"}});if(error)throw error;all.push(...(data || []).filter((f)=>f.id).map((f)=>f.name));if(!data || data.length<1000)break;}return new Set(all);})();
          folders.set(folder,promise);return promise;
        }
        const rows=[];
        for(const record of records){
          if(record.game_id && record.game_id!==game)throw new Error("An element belongs to a different game.");
          const existing=state.elements.find((item)=>item.element_id===record.element_id) || {};
          const row={};const fields=["element_id","element_category","element_subtype","template_id","expansion_id","quantity_in_box","primary_art_url","secondary_art_url","payload_data","version_hash"];
          fields.forEach((key)=>{if(record[key]!==undefined)row[key]=record[key];else if(existing[key]!==undefined)row[key]=existing[key];});
          row.game_id=game;
          const folder=record.art_subfolder || "card_art";
          for(const [fileKey,urlKey] of [["art_file","primary_art_url"],["secondary_art_file","secondary_art_url"]]){
            const file=record[fileKey];if(!file || record[urlKey])continue;
            if(typeof file==="string" && /^https?:\/\//i.test(file.trim())){row[urlKey]=file.trim();continue;}
            if(typeof file!=="string" || typeof folder!=="string" || /[\\/]/.test(file) || !/^[a-zA-Z0-9_-]+$/.test(folder)){unmatched.push(String(file));continue;}
            try{const names=await fileNames(folder),name=names.has(file)?file:(names.has(game+"_"+file)?game+"_"+file:null);if(name)row[urlKey]=storage.getPublicUrl("dga_games/"+game+"/"+folder+"/"+name).data.publicUrl;else unmatched.push(file);}
            catch(error){unmatched.push(file);warnings.push(folder+": "+(error.message || String(error)));}
          }
          //=========This code for "Resolve multiple dynamic art slots"=========
          if(record.dynamic_art && typeof record.dynamic_art==="object" && !Array.isArray(record.dynamic_art)){
            const resolved={...(row.payload_data?.resolved_dynamic_art || {})};
            for(const [slot,file] of Object.entries(record.dynamic_art)){
              if(!file)continue;let url="";
              if(typeof file==="string" && /^https?:\/\//i.test(file))url=file;
              else if(typeof file==="string" && !/[\\/]/.test(file)){
                for(const folderName of ["card_art","icons","tokens","maps_and_tiles"]){try{const names=await fileNames(folderName),name=names.has(file)?file:(names.has(game+"_"+file)?game+"_"+file:null);if(name){url=storage.getPublicUrl("dga_games/"+game+"/"+folderName+"/"+name).data.publicUrl;break;}}catch(error){warnings.push(folderName+": "+(error.message || String(error)));}}
              }
              if(url){resolved[slot]=url;dynamicMatched++;if(!row.primary_art_url)row.primary_art_url=url;}else{delete resolved[slot];unmatched.push(String(file));dynamicUnmatched++;}
            }
            row.payload_data={...(row.payload_data || {}),resolved_dynamic_art:resolved};
          }
          //=========This code for "Resolve multiple dynamic art slots"=========
          //=========This code for "Resolve icon array slugs during batch import"=========
          {const tpl=state.templates.find(t=>t.template_id===row.template_id) || (state.template?.template_id===row.template_id?state.template:null),st=tpl?.layer_stack_config || {},layers=[...(st.layers || []),...(st.back_template?.layers || [])].filter(l=>l?.type==="icon_array"),resolved={...(row.payload_data?.resolved_dynamic_icons || {})};
          for(const layer of layers){const raw=row.payload_data?.[layer.element_id],slugs=Array.isArray(raw)?raw:typeof raw==="number" && raw>0?[layer.default_icon || "icon"]:[];for(const slug of new Set(slugs)){if(typeof slug!=="string" || !/^[a-z0-9_-]+$/i.test(slug))continue;if(resolved[slug])continue;const file=slug+".png";let url="";for(const folderName of ["icons","card_art"]){try{const names=await fileNames(folderName),name=names.has(file)?file:(names.has(game+"_"+file)?game+"_"+file:null);if(name){url=storage.getPublicUrl("dga_games/"+game+"/"+folderName+"/"+name).data.publicUrl;break;}}catch(error){warnings.push(folderName+": "+(error.message || String(error)));}}if(url)resolved[slug]=url;else unmatched.push(slug);}}
          if(layers.length)row.payload_data={...(row.payload_data || {}),resolved_dynamic_icons:resolved};}
          //=========This code for "Resolve icon array slugs during batch import"=========
          rows.push(row);
        }
        if(version!==state.version)throw new Error("Game context changed; no records were saved.");
        await upsertRows("dga_game_elements","element_id",rows);
        if(version!==state.version && game!==state.game)return;
        //=========This code for "Report dynamic artwork resolution"=========
        report.textContent="Saved "+rows.length+" record(s). Dynamic art: "+dynamicMatched+" matched, "+dynamicUnmatched+" unmatched."+(unmatched.length?" Unmatched artwork: "+[...new Set(unmatched)].join(", ")+".":" All referenced artwork matched.")+(warnings.length?" Storage lookup errors: "+[...new Set(warnings)].join("; "):"");
        //=========This code for "Report dynamic artwork resolution"=========
      }catch(error){report.textContent="Import failed: "+(error.message || String(error));}
    };
    //=========This code for "Batch import elements with storage art matching"=========
  }

  //=========This code for "Build reusable card skeleton"=========
  return { bindControls };
};
