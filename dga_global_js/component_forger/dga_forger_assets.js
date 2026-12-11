"use strict";
window.DGA_ForgerAssets = function ({ state, $, value, client, validContext, drawPreview, forgerValidation, showDialog, closeDialog }) {
  const dgaStorageFontCache=new Map();
  const dgaBuiltInFonts=["Segoe UI","Arial","Georgia","Times New Roman","Courier New","Impact","Trebuchet MS","Verdana","Tahoma","Cairo","Tajawal","Amiri","Cinzel","Orbitron"];
  function familyFromFontFile(filename){return String(filename || "").replace(/\.(ttf|otf|woff2?)$/i,"").trim();}
  //=========This code for "Live bilingual font previews"=========
  const previewFonts=new Map();
  function previewFont(box,family,url){
    const token=String(Number(box.dataset.previewToken || 0)+1);box.dataset.previewToken=token;box.style.fontFamily=JSON.stringify(family || "Segoe UI")+", sans-serif";
    if(!url || typeof FontFace==="undefined")return;
    let entry=previewFonts.get(url);
    if(!entry){const alias="dga_preview_"+previewFonts.size,face=new FontFace(alias,"url("+JSON.stringify(url)+")");entry={alias,loading:face.load().then(loaded=>{document.fonts.add(loaded);return loaded;})};previewFonts.set(url,entry);}
    entry.loading.then(()=>{if(box.dataset.previewToken===token)box.style.fontFamily=JSON.stringify(entry.alias)+", sans-serif";}).catch(()=>{});
  }
  function makeFontPreview(){const box=document.createElement("div");box.textContent="Rock Paper Scissors — حجرة ورقة مقص";box.dir="auto";box.style.cssText="padding:8px;margin-top:5px;border:1px solid #475569;border-radius:5px;background:#111827;color:#f8fafc;font-size:16px;grid-column:1/-1";return box;}
  //=========This code for "Live bilingual font previews"=========
  function updateFontSelect(id,family,url){
    const selectEl=$(id);if(!selectEl)return;const selected=family || selectEl.value || "Segoe UI",fonts=dgaStorageFontCache.get(state.game) || [];
    selectEl.replaceChildren();dgaBuiltInFonts.forEach((name)=>{const opt=document.createElement("option");opt.value=name;opt.textContent=name;selectEl.appendChild(opt);});
    const group=document.createElement("optgroup");group.label="Game Storage Fonts (/fonts/)";
    fonts.forEach((font)=>{const opt=document.createElement("option");opt.value=font.family;opt.textContent=font.family;opt.dataset.url=font.url;group.appendChild(opt);});
    if(selected && !dgaBuiltInFonts.includes(selected) && !fonts.some((font)=>font.family===selected)){const opt=document.createElement("option");opt.value=selected;opt.textContent=selected;opt.dataset.url=url || "";group.appendChild(opt);}
    selectEl.appendChild(group);selectEl.value=selected;
    //=========This code for "Disambiguate a game font from a matching built-in family"=========
    if(url){const found=Array.from(selectEl.options).find((option)=>option.value===selected && option.dataset.url===url);if(found)found.selected=true;}
    //=========This code for "Disambiguate a game font from a matching built-in family"=========
    //=========This code for "Dropdown font preview"=========
    let box=$(id+"_preview");if(!box){box=makeFontPreview();box.id=id+"_preview";(selectEl.closest("label") || selectEl.parentElement).appendChild(box);selectEl.addEventListener("input",()=>previewFont(box,selectEl.value,selectEl.selectedOptions[0]?.dataset.url));selectEl.addEventListener("change",()=>previewFont(box,selectEl.value,selectEl.selectedOptions[0]?.dataset.url));}
    previewFont(box,selected,selectEl.selectedOptions[0]?.dataset.url || "");
    //=========This code for "Dropdown font preview"=========
  }
  function installFontRules(gameId){
    let style=$("dga_forger_dynamic_fonts");if(!style){style=document.createElement("style");style.id="dga_forger_dynamic_fonts";document.head.appendChild(style);}
    style.textContent=(dgaStorageFontCache.get(gameId) || []).map((font)=>"@font-face{font-family:"+JSON.stringify(font.family)+";src:url("+JSON.stringify(font.url)+");font-display:swap;}").join("\n");
    const fonts=dgaStorageFontCache.get(gameId) || [];
    Promise.all(fonts.map((font)=>document.fonts.load("16px "+JSON.stringify(font.family)).catch(()=>[]))).then(()=>document.fonts.ready).then(()=>{if(state.game===gameId)drawPreview();});
  }
  async function loadGameStorageFonts(gameId,refresh=false){
    if(!gameId || gameId==="global" || !client()){if(gameId===state.game)installFontRules(gameId);return [];}
    if(!refresh && dgaStorageFontCache.has(gameId)){if(state.game===gameId)installFontRules(gameId);return dgaStorageFontCache.get(gameId);}
    const storage=client().storage.from("dga_assets"),path="dga_games/"+gameId+"/fonts",files=[];
    try{
      for(let offset=0;;offset+=1000){const {data,error}=await storage.list(path,{limit:1000,offset,sortBy:{column:"name",order:"asc"}});if(error)throw error;files.push(...(data || []).filter((file)=>file.id && /\.(ttf|otf|woff2?)$/i.test(file.name)));if(!data || data.length<1000)break;}
      const fonts=files.map((file)=>({family:familyFromFontFile(file.name),url:storage.getPublicUrl(path+"/"+file.name).data.publicUrl})).filter((font)=>font.family && font.url);
      dgaStorageFontCache.set(gameId,fonts);
      if(state.game===gameId){installFontRules(gameId);const current=value("dga_forger_font_family"),url=value("dga_forger_font_url");updateFontSelect("dga_forger_font_family",current,url);if(state.inspector?.type==="zone")updateFontSelect("dga_fi_family",value("dga_fi_family"),state.inspector.draft.font_url);}
      return fonts;
    }catch(error){console.warn("[DGA_ComponentForger] Font discovery failed:",error);return dgaStorageFontCache.get(gameId) || [];}
  }
  function rememberTemplateFont(family,url,primary=false){
    if(!family || (!url && !primary) || !state.template)return;
    const stack=state.template.layer_stack_config,faces=Array.isArray(stack.font_faces)?stack.font_faces:[];
    const other=faces.filter((font)=>font.family!==family);stack.font_faces=primary?[{family,url},...other]:[...other,{family,url}];
  }
  function openFontPicker(scope){
    openPicker(null,"fonts",(url,name)=>{
      //=========This code for "Structured validation guidance"=========
      if(!/\.(ttf|otf|woff2?)$/i.test(name)){forgerValidation("The selected file is not a supported font.","2. Component Forger → Font Family → 🔤 Pick → /fonts/: select a .ttf, .otf, .woff, or .woff2 file.");return false;}
      //=========This code for "Structured validation guidance"=========
      const family=familyFromFontFile(name),fonts=dgaStorageFontCache.get(state.game) || [];
      dgaStorageFontCache.set(state.game,[...fonts.filter((font)=>font.family!==family),{family,url}]);installFontRules(state.game);
      if(scope==="zone"){
        if(!state.inspector || state.inspector.type!=="zone")return false;
        state.inspector.draft.font_url=url;rememberTemplateFont(family,url);updateFontSelect("dga_fi_family",family,url);$("dga_fi_family").dispatchEvent(new Event("input",{bubbles:true}));
      }else{
        $("dga_forger_font_url").value=url;updateFontSelect("dga_forger_font_family",family,url);$("dga_forger_font_family").dispatchEvent(new Event("input",{bubbles:true}));
      }
      return true;
    },true);
  }
  //=========This code for "Storage font picker"=========
  function openPicker(target, folder, callback, fontPreview=false) {
    //=========This code for "Structured validation guidance"=========
    if(!validContext() || !state.loaded){forgerValidation("Select a saved game and connect to Supabase first.","Developer Mode Studio → Target Game: select an existing game and check the Supabase connection, then open the Storage Asset Picker.");return;}
    //=========This code for "Structured validation guidance"=========
    //=========This code for "Show asset picker above the add-layer dialog"=========
    $("dga_forger_asset_picker_modal").style.zIndex="13000";
    //=========This code for "Show asset picker above the add-layer dialog"=========
    //=========This code for "Targeted storage picker folder and callback"=========
    //=========This code for "Font picker preview banner"=========
    const status=$("dga_forger_asset_status");let banner=$("dga_forger_font_picker_preview");if(!banner){banner=makeFontPreview();banner.id="dga_forger_font_picker_preview";status.before(banner);}banner.hidden=!fontPreview;if(fontPreview)previewFont(banner,"Segoe UI","");
    //=========This code for "Font picker preview banner"=========
    state.pickerTarget=target;state.pickerCallback=callback || null;if(folder)$("dga_forger_asset_folder").value=folder;showDialog("dga_forger_asset_picker_modal");loadPicker();
    //=========This code for "Targeted storage picker folder and callback"=========
  }
  async function loadPicker() {
    const game=state.game,version=state.version,folder=value("dga_forger_asset_folder"),list=$("dga_forger_asset_list"),status=$("dga_forger_asset_status");list.replaceChildren();status.textContent="Loading…";
    try{
      const storage=client()?.storage.from("dga_assets");if(!storage)throw new Error("Supabase is not connected.");
      const path="dga_games/"+game+"/"+folder;const result=await storage.list(path,{limit:1000,sortBy:{column:"name",order:"asc"}});
      if(version!==state.version || folder!==value("dga_forger_asset_folder"))return;if(result.error)throw result.error;
      const files=(result.data || []).filter((item)=>item.id);status.textContent=files.length?"Choose an asset:":"No files found in this folder.";
      //=========This code for "Return selected storage font or asset"=========
      files.forEach((file)=>{const url=storage.getPublicUrl(path+"/"+file.name).data.publicUrl;const btn=document.createElement("button");btn.type="button";btn.className="dga_btn dga_btn_secondary";if(/\.(png|jpe?g|webp|gif|svg)$/i.test(file.name)){const img=document.createElement("img");img.src=url;img.alt="";btn.appendChild(img);}const name=document.createElement("span");name.textContent=file.name;btn.appendChild(name);
      //=========This code for "Preview storage fonts on hover and focus"=========
      const banner=$("dga_forger_font_picker_preview");if(banner && !banner.hidden && /\.(ttf|otf|woff2?)$/i.test(file.name)){const show=()=>previewFont(banner,familyFromFontFile(file.name),url);btn.addEventListener("mouseenter",show);btn.addEventListener("focus",show);}
      //=========This code for "Preview storage fonts on hover and focus"=========
      btn.onclick=()=>{if(state.pickerCallback){if(state.pickerCallback(url,file.name)===false)return;}else{const input=$(state.pickerTarget);if(input){input.value=url;input.dispatchEvent(new Event("input",{bubbles:true}));}}closeDialog("dga_forger_asset_picker_modal");};list.appendChild(btn);});
      //=========This code for "Return selected storage font or asset"=========
    }catch(error){if(version===state.version)status.textContent="Could not load assets: "+(error.message || String(error));}
  }
  return { dgaBuiltInFonts, updateFontSelect, rememberTemplateFont, loadGameStorageFonts, openFontPicker, openPicker, loadPicker };
};
