//=========This code for "Element scoped component studio"=========
"use strict";
window.DGA_ForgerElementStudio = function(getContext){
  let root, browser, canvas, stage, stackList, editor, status, selectedLayer=null, savedSnapshot="", face="front", lang="en", frame=0, frameStart=0, redrawQueued=false;
  //=========This code for "Element template selection and preview grid state"=========
  let selectedTemplateId=null,selectedTemplateLayer=null,gridOverlay=null,renderedGridKey="";const grid={enabled:false,snap:false,size:20,anchor:"corner"};
  //=========This code for "Multi-select element checkboxes for batch delete in Element Studio"=========
  const selectedElementIds=new Set();
  //=========This code for "Multi-select element checkboxes for batch delete in Element Studio"=========
  //=========This code for "Single element PNG and batch ZIP image export helpers"=========
  let isExportingZip=false;
  const crc32Table=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);t[i]=c>>>0;}return t;})();
  function computeCrc32(bytes){let crc=0xffffffff;for(let i=0;i<bytes.length;i++)crc=crc32Table[(crc^bytes[i])&0xff]^(crc>>>8);return (crc^0xffffffff)>>>0;}
  function buildZipBlob(entries){
    const enc=new TextEncoder(),now=new Date();
    const dosTime=((now.getHours()&0x1f)<<11)|((now.getMinutes()&0x3f)<<5)|((now.getSeconds()>>1)&0x1f);
    const dosDate=(((Math.max(1980,now.getFullYear())-1980)&0x7f)<<9)|(((now.getMonth()+1)&0x0f)<<5)|(now.getDate()&0x1f);
    const localParts=[],centralParts=[];let offset=0,cdSize=0;
    for(const entry of entries){
      const nameBytes=enc.encode(entry.name),data=entry.data,crc=computeCrc32(data);
      const lfh=new Uint8Array(30+nameBytes.length),lv=new DataView(lfh.buffer);
      lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x0800,true);lv.setUint16(8,0,true);
      lv.setUint16(10,dosTime,true);lv.setUint16(12,dosDate,true);lv.setUint32(14,crc,true);
      lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,nameBytes.length,true);lv.setUint16(28,0,true);
      lfh.set(nameBytes,30);localParts.push(lfh,data);
      const cdfh=new Uint8Array(46+nameBytes.length),cv=new DataView(cdfh.buffer);
      cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x0800,true);cv.setUint16(10,0,true);
      cv.setUint16(12,dosTime,true);cv.setUint16(14,dosDate,true);cv.setUint32(16,crc,true);
      cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,nameBytes.length,true);
      cv.setUint16(30,0,true);cv.setUint16(32,0,true);cv.setUint16(34,0,true);cv.setUint16(36,0,true);cv.setUint32(38,0,true);cv.setUint32(42,offset,true);
      cdfh.set(nameBytes,46);centralParts.push(cdfh);
      offset+=lfh.length+data.length;cdSize+=cdfh.length;
    }
    const eocd=new Uint8Array(22),ev=new DataView(eocd.buffer);
    ev.setUint32(0,0x06054b50,true);ev.setUint16(4,0,true);ev.setUint16(6,0,true);
    ev.setUint16(8,entries.length,true);ev.setUint16(10,entries.length,true);
    ev.setUint32(12,cdSize,true);ev.setUint32(16,offset,true);ev.setUint16(20,0,true);
    return new Blob([...localParts,...centralParts,eocd],{type:"application/zip"});
  }
  function sanitizeFilePart(value,fallback="element"){
    const cleaned=String(value || "").replace(/[^a-zA-Z0-9._-]+/g,"_").replace(/^_+|_+$/g,"");
    return cleaned || fallback;
  }
  function dataUrlToBytes(dataUrl){
    const comma=typeof dataUrl==="string"?dataUrl.indexOf(","):-1;
    if(comma<0)throw new Error("Invalid rendered PNG output.");
    const bin=atob(dataUrl.slice(comma+1)),bytes=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    return bytes;
  }
  function triggerBlobDownload(blob,filename){
    const url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download=filename;a.style.display="none";
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
  }
  async function renderElementPngBytes(row,targetFace,targetLang){
    const renderer=window.DGA_CardRenderer;
    if(!renderer?.renderCardToDataURL)throw new Error("Card renderer is unavailable.");
    const tplRow=template(row);
    if(typeof renderer.prepareCardAssets==="function")await renderer.prepareCardAssets(row,tplRow,targetFace);
    const dataUrl=renderer.renderCardToDataURL(row,tplRow,{resolution:"hd",lang:targetLang,forceRefresh:true},targetFace);
    return dataUrlToBytes(dataUrl);
  }
  async function downloadSingleElement(){
    const el=current();
    if(!el){if(status){status.textContent="Select an element first";status.style.color="#fbbf24";}return;}
    const dlBtn=$("dga_element_download"),targetFace=face || "front",targetLang=lang || "en";
    if(dlBtn){dlBtn.disabled=true;dlBtn.dataset.exporting="1";}
    if(status){status.textContent="⏳ Rendering PNG...";status.style.color="#38bdf8";}
    try{
      const bytes=await renderElementPngBytes(el,targetFace,targetLang);
      const filename=`${sanitizeFilePart(el.element_id)}_${targetFace}_${targetLang}.png`;
      triggerBlobDownload(new Blob([bytes],{type:"image/png"}),filename);
      if(status){status.textContent="✓ Downloaded "+filename;status.style.color="#86efac";}
    }catch(error){
      if(status){status.textContent="Download failed: "+(error?.message || String(error));status.style.color="#fca5a5";}
    }finally{
      if(dlBtn){delete dlBtn.dataset.exporting;dlBtn.disabled=!current();}
    }
  }
  async function downloadElementsZip(){
    if(isExportingZip)return;
    const {state}=ctx(),visibleRows=getVisibleFilteredRows();
    const targetRows=selectedElementIds.size>0?(state.elements || []).filter(r=>selectedElementIds.has(r.element_id)):visibleRows;
    const zipBtn=$("dga_element_download_zip"),expStatus=$("dga_element_export_status"),includeBacks=Boolean($("dga_element_download_backs")?.checked);
    const showExportStatus=(msg,color="#94a3b8")=>{if(!expStatus)return;expStatus.style.display=msg?"block":"none";expStatus.textContent=msg;expStatus.style.color=color;};
    if(!targetRows.length){showExportStatus("No elements match the current selection or filter.","#fbbf24");return;}
    isExportingZip=true;
    if(zipBtn)zipBtn.disabled=true;
    const targetLang=lang || "en",faces=includeBacks?["front","back"]:["front"],total=targetRows.length*faces.length;
    const entries=[],usedNames=new Set(),failed=[];let step=0;
    try{
      for(const row of targetRows){
        const renderRow=current()?.element_id===row.element_id?current():row;
        const safeId=sanitizeFilePart(renderRow.element_id,"element");
        for(const targetFace of faces){
          step++;
          if(zipBtn)zipBtn.textContent=`⏳ Exporting ${step}/${total}...`;
          showExportStatus(`Rendering ${renderRow.element_id} (${targetFace}) — ${step} of ${total}...`,"#38bdf8");
          await new Promise(resolve=>setTimeout(resolve,0));
          try{
            const bytes=await renderElementPngBytes(renderRow,targetFace,targetLang);
            const base=`${safeId}_${targetFace}_${targetLang}`;
            let entryName=`${base}.png`,suffix=2;
            while(usedNames.has(entryName))entryName=`${base}_${suffix++}.png`;
            usedNames.add(entryName);
            entries.push({name:entryName,data:bytes});
          }catch(err){
            failed.push(`${renderRow.element_id} (${targetFace}): ${err?.message || "CORS/render error"}`);
          }
        }
      }
      if(!entries.length){
        showExportStatus("Export failed: "+(failed[0] || "No images could be rendered."), "#fca5a5");
        return;
      }
      const zipName=`${sanitizeFilePart(state.game || "dga_game","dga_game")}_elements_${targetLang}.zip`;
      triggerBlobDownload(buildZipBlob(entries),zipName);
      const summary=`✓ Downloaded ${zipName} (${entries.length} image${entries.length===1?"":"s"})`+(failed.length?` · ${failed.length} skipped (CORS/error)`: "");
      showExportStatus(summary,failed.length?"#fbbf24":"#86efac");
    }finally{
      isExportingZip=false;
      renderBrowser();
    }
  }
  //=========This code for "Single element PNG and batch ZIP image export helpers"=========
  //=========This code for "Element template selection and preview grid state"=========
  const ctx=()=>getContext(), $=id=>document.getElementById(id), copy=value=>JSON.parse(JSON.stringify(value));
  //=========This code for "Recognize Draw Bag subtype and component kind"=========
  const isDrawBagRow=row=>row?.element_category==="draw_bag" || row?.element_subtype==="draw_bag" || row?.payload_data?.component_kind==="draw_bag";
  const getVisibleFilteredRows=()=>{
    const {state}=ctx(),filter=$("dga_element_filter")?.value || "all",term=($("dga_element_search")?.value || "").toLowerCase(),subtypeFilter=$("dga_element_subtype_filter")?.value || "all";
    return (state.elements||[]).filter(row=>{
      const tplRow=template(row),wCat=row.payload_data?.widget_type || tplRow?.layer_stack_config?.widget_type || "";
      const category=isDrawBagRow(row)?"draw_bag":(["button","dropdown","toggle","counter"].includes(wCat)?wCat:(row.element_category || "other"));
      const catMatches=(filter==="all" || filter==="other" && !["card","token","draw_bag","tile","playmat","board","hud_panel","button","dropdown","toggle","counter"].includes(category) || filter===category);
      const subMatches=(subtypeFilter==="all" || row.element_subtype===subtypeFilter || tplRow?.card_type_name===subtypeFilter);
      const termMatches=[row.element_id,row.payload_data?.title_en,row.payload_data?.title_ar].some(value=>String(value || "").toLowerCase().includes(term));
      return catMatches && subMatches && termMatches;
    });
  };
  //=========This code for "Recognize Draw Bag subtype and component kind"=========
  const current=()=>ctx().state.element;
  const template=element=>ctx().state.templates.find(row=>row.template_id===element?.template_id) || null;
  const baseStack=(element,side)=>{const front=template(element)?.layer_stack_config || {};return side==="back"?(front.back_template?.mirror_front?front:front.back_template || {}):front;};
  function custom(side=face){const raw=current()?.payload_data?.custom_layers;return Array.isArray(raw)?raw.filter(layer=>(layer?.face || "front")===side):Array.isArray(raw?.[side])?raw[side]:[];}
  function setCustom(side,layers){const element=current(),raw=element.payload_data?.custom_layers,front=custom("front"),back=custom("back");element.payload_data={...(element.payload_data || {}),custom_layers:{front:side==="front"?layers:front,back:side==="back"?layers:back}};if(raw && !Array.isArray(raw) && typeof raw==="object")Object.keys(raw).filter(key=>key!=="front" && key!=="back").forEach(key=>element.payload_data.custom_layers[key]=raw[key]);syncExtra();}
  //=========This code for "Persist element layers and visual overrides together"=========
  function syncExtra(){const input=$("dga_forger_el_extra"),payload=current()?.payload_data;if(!input || !payload)return;try{const extra=JSON.parse(input.value || "{}");if(!extra || Array.isArray(extra) || typeof extra!=="object")throw Error();for(const key of ["custom_layers","layer_overrides","custom_sockets","bag_items","draw_mode","auto_refill_on_empty","widget_type","widget_config","triggers","disabled"]){if(Object.prototype.hasOwnProperty.call(payload,key))extra[key]=payload[key];else delete extra[key];}input.value=JSON.stringify(extra,null,2);}catch(_){status.textContent="Fix Extra Payload JSON before saving";}}
  //=========This code for "Persist element layers and visual overrides together"=========
  //=========This code for "Element socket data and editor"=========
  function customSockets(){return Array.isArray(current()?.payload_data?.custom_sockets)?current().payload_data.custom_sockets:[];}
  function setCustomSockets(sockets){const e=current();if(!e)return;e.payload_data={...(e.payload_data || {}),custom_sockets:sockets};syncExtra();}
  function templateSockets(){const sockets=template(current())?.layer_stack_config?.sockets;return Array.isArray(sockets)?sockets:[];}
  function setupSocketUI(){
    //=========This code for "Segmented AI Contract Exporter controls"=========
    const contractBar=document.createElement("div");
    contractBar.id="dga_element_contract_bar";
    contractBar.className="dga_element_toolbar";
    const scopeSelect=document.createElement("select");
    scopeSelect.id="dga_element_contract_scope";
    scopeSelect.className="dga_select_input";
    scopeSelect.setAttribute("aria-label","AI Contract Scope");
    [["all","Full Game Contract"],["hud","HUD Panels & Buttons"],["boards","Boards, Playmats & Map Nodes"],["tokens","Tokens & Draw Bags"],["cards","Cards & Decks (Compacted)"]].forEach(([val,label])=>{const opt=document.createElement("option");opt.value=val;opt.textContent=label;scopeSelect.appendChild(opt);});
    const expSelect=document.createElement("select");
    expSelect.id="dga_element_contract_expansion";
    expSelect.className="dga_select_input";
    expSelect.setAttribute("aria-label","AI Contract Expansion");
    expSelect.innerHTML='<option value="">All Expansions</option><option value="__base__">Base Game Only</option>';
    const copyButton=button("📋 Copy AI Contract",async()=>{
      const scope=scopeSelect.value || "all";
      const expansionId=expSelect.value || "";
      const contract=ctx().buildGameComponentContract?.({scope,expansionId});
      if(!contract){status.textContent="AI Component Contract unavailable";return;}
      const json=JSON.stringify(contract,null,2);
      const cardCount=(contract.card_decks_by_template || []).reduce((sum,grp)=>sum+(grp.unique_cards || 0),0);
      const itemCount=(contract.components?.length || 0)+cardCount;
      const summary=`✓ Copied (${scopeSelect.selectedOptions[0]?.textContent || scope}: ${contract.templates?.length || 0} tpl, ${itemCount} items)`;
      try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(json);status.textContent=summary;}catch(_){window.prompt("Copy AI Component Contract:",json);}
    });
    copyButton.id="dga_element_copy_contract";
    const copyFilteredButton=button("🔍 Copy Filtered Contract",async()=>{
      const visibleRows=getVisibleFilteredRows();
      if(!visibleRows || !visibleRows.length){status.textContent="No visible elements match current filter/search";return;}
      const filterVal=$("dga_element_filter")?.value || "all";
      const subVal=$("dga_element_subtype_filter")?.value || "all";
      const searchVal=($("dga_element_search")?.value || "").trim();
      const contract=ctx().buildGameComponentContract?.({filteredElementIds:new Set(visibleRows.map(r=>r.element_id)),filterCriteria:{category:filterVal,subtype:subVal,search:searchVal}});
      if(!contract){status.textContent="Filtered Component Contract unavailable";return;}
      const json=JSON.stringify(contract,null,2);
      const cardCount=(contract.card_decks_by_template || []).reduce((sum,grp)=>sum+(grp.unique_cards || 0),0);
      const itemCount=(contract.components?.length || 0)+cardCount;
      const filterDesc=subVal!=="all"?`Subtype: ${subVal}`:filterVal!=="all"?`Category: ${filterVal}`:searchVal?`Search: "${searchVal}"`:"Visible";
      const summary=`✓ Copied Filtered (${filterDesc}: ${contract.templates?.length || 0} tpl, ${itemCount} items)`;
      try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(json);status.textContent=summary;}catch(_){window.prompt("Copy Filtered Component Contract:",json);}
    });
    copyFilteredButton.id="dga_element_copy_filtered_contract";
    //=========This code for "Batch delete selected elements button in Element Studio"=========
    const deleteSelectedButton=button("🗑️ Delete (0)",async()=>{
      const ids=Array.from(selectedElementIds);
      if(!ids.length || !ctx().deleteRows)return;
      const ok=await ctx().deleteRows("dga_game_elements","element_id",ids);
      if(ok){
        ids.forEach(id=>selectedElementIds.delete(id));
        renderAll();
      }
    });
    deleteSelectedButton.id="dga_element_delete_selected";
    deleteSelectedButton.className="dga_btn dga_btn_danger";
    deleteSelectedButton.disabled=true;
    const btnRow=document.createElement("div");btnRow.style.cssText="display:flex;gap:5px;width:100%;flex-wrap:wrap";copyButton.style.flex="1 1 auto";copyFilteredButton.style.flex="1 1 auto";deleteSelectedButton.style.flex="0 0 auto";btnRow.append(copyButton,copyFilteredButton,deleteSelectedButton);
    //=========This code for "Batch delete selected elements button in Element Studio"=========
    //=========This code for "Batch ZIP download button and Include Backs checkbox in Element Studio"=========
    const downloadZipButton=button("📦 Download ZIP (0)",downloadElementsZip);
    downloadZipButton.id="dga_element_download_zip";
    downloadZipButton.className="dga_btn dga_btn_primary";
    downloadZipButton.style.flex="1 1 auto";
    downloadZipButton.title="Download HD PNG images as a .zip for checked elements, or for the currently filtered list if none are checked";
    downloadZipButton.disabled=true;
    const backsLabel=document.createElement("label");
    backsLabel.style.cssText="display:inline-flex;align-items:center;gap:5px;margin:0;white-space:nowrap;font-size:11.5px;color:#cbd5e1;cursor:pointer;flex:0 0 auto";
    backsLabel.title="Include each element's back face image in the downloaded ZIP";
    const backsChk=document.createElement("input");
    backsChk.type="checkbox";
    backsChk.id="dga_element_download_backs";
    backsLabel.append(backsChk,document.createTextNode("Include Backs"));
    const exportRow=document.createElement("div");
    exportRow.style.cssText="display:flex;gap:8px;width:100%;align-items:center;flex-wrap:wrap";
    exportRow.append(downloadZipButton,backsLabel);
    const exportStatus=document.createElement("div");
    exportStatus.id="dga_element_export_status";
    exportStatus.setAttribute("role","status");
    exportStatus.style.cssText="width:100%;font-size:11px;color:#94a3b8;display:none";
    contractBar.append(scopeSelect,expSelect,btnRow,exportRow,exportStatus);
    //=========This code for "Batch ZIP download button and Include Backs checkbox in Element Studio"=========
    root.querySelector(".dga_element_browser > strong").after(contractBar);
    //=========This code for "Segmented AI Contract Exporter controls"=========
    const title=document.createElement("strong"),bar=document.createElement("div"),list=document.createElement("div");title.textContent="🔌 Element Sockets / Stations";bar.id="dga_element_sockets_bar";bar.className="dga_element_toolbar";list.id="dga_element_sockets_list";editor.after(title,bar,list);
    //=========This code for "Draw Bag contents and draw mode editor in Element Studio"=========
    //=========This code for "Per-element interactive widget settings panel in Element Studio"=========
    const widgetPanel=document.createElement("div");
    widgetPanel.id="dga_element_widget_panel";
    widgetPanel.className="dga_hidden";
    list.after(widgetPanel);
    //=========This code for "Per-element interactive widget settings panel in Element Studio"=========
    const bag=document.createElement("div");bag.id="dga_element_draw_bag_panel";bag.className="dga_hidden";bag.innerHTML='<strong>🎒 Draw Bag</strong><label>Bag Contents (comma-separated IDs)<input id="dga_element_bag_items" type="text"></label><label>Draw Mode<select id="dga_element_bag_mode"><option value="random_without_replacement">Random without replacement</option><option value="random_with_replacement">Random with replacement</option></select></label><label><input id="dga_element_bag_refill" type="checkbox"> Auto-Refill When Empty</label>';list.after(bag);
    const syncBag=()=>{const el=current();if(!el || !isDrawBagRow(el))return;el.payload_data={...(el.payload_data||{}),bag_items:$("dga_element_bag_items").value.split(",").map(x=>x.trim()).filter(Boolean),draw_mode:$("dga_element_bag_mode").value,auto_refill_on_empty:$("dga_element_bag_refill").checked};syncExtra();refreshStatus();};["dga_element_bag_items","dga_element_bag_mode","dga_element_bag_refill"].forEach(id=>$(id).addEventListener("input",syncBag));
    //=========This code for "Draw Bag contents and draw mode editor in Element Studio"=========
    //=========This code for "HUD Panel filter and Action Button sockets in Element Studio"=========
    [["+ 🃏 Card Slot","card_slot","card",120,168,"slot"],["+ 🪙 Token Station","token_station","token",64,64,"token_station"],["+ 🧩 Snap Socket","snap_connector","tile",48,48,"snap_connector"],["+ 📚 Deck Zone","deck_zone","card",120,168,"deck_zone"],["+ 🔘 Action Button","button","none",140,48,"btn"]].forEach(([label,kind,accepts,w,h,prefix])=>bar.appendChild(button(label,()=>{if(!current())return;const sockets=customSockets().slice(),used=new Set([...templateSockets(),...sockets].map(s=>s?.socket_id)),tpl=template(current());let n=1;while(used.has(prefix+"_"+n))n++;sockets.push({socket_id:prefix+"_"+n,kind,accepts,x:Math.round(((tpl?.canvas_width || 300)-w)/2),y:Math.round(((tpl?.canvas_height || 420)-h)/2),width:w,height:h,label_en:"",label_ar:"",...(kind==="button"?{label_en:"Button",label_ar:"زر",bg_color:"#1e3a8a",text_color:"#ffffff",border_color:"#38bdf8",border_radius:8,font_size:14}:{})});setCustomSockets(sockets);renderAll();})));
    //=========This code for "HUD Panel filter and Action Button sockets in Element Studio"=========
  }
  function renderSocketsList(){const list=$("dga_element_sockets_list");if(!list)return;list.replaceChildren();if(!current())return;templateSockets().forEach(s=>{if(!s)return;const row=document.createElement("div");row.textContent="🔒 Template Socket — "+s.socket_id+" ("+s.kind+" → "+s.accepts+")";list.appendChild(row);});customSockets().forEach((socket,index)=>{if(!socket || typeof socket!=="object")return;const row=document.createElement("div"),title=document.createElement("strong");row.style.cssText="display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin:6px 0";title.textContent="✨ Custom Socket";row.appendChild(title);const commit=()=>{setCustomSockets(customSockets());renderSocketsList();renderHits();refreshStatus();};
      //=========This code for "HUD Panel filter and Action Button sockets in Element Studio"=========
      //=========This code for "Custom socket AI Role input"=========
      const input=(key,label,type="text")=>{const wrap=document.createElement("label"),el=document.createElement("input");wrap.textContent=label+" ";wrap.style.cssText="display:inline-flex;align-items:center;gap:3px;font-size:11px";el.type=type;el.value=socket[key] ?? "";el.style.width=type==="number"?"58px":key==="ai_description"?"200px":"110px";if(key==="ai_description")el.placeholder="Plain-English role when clicked/used...";wrap.appendChild(el);row.appendChild(wrap);el.onchange=()=>{if(key==="socket_id"){const base=el.value.toLowerCase().replace(/[^a-z0-9_]+/g,"_").replace(/^_+|_+$/g,"") || "slot",used=new Set(customSockets().filter((_,i)=>i!==index).map(s=>s?.socket_id));let id=base,n=2;while(used.has(id))id=base+"_"+n++;socket[key]=id;}else if(type==="text"){const v=key==="ai_description"?el.value.trim():el.value;if(key==="ai_description" && !v)delete socket[key];else socket[key]=v;}else{const n=Number(el.value);if(el.value!=="" && Number.isFinite(n))socket[key]=(key==="width" || key==="height")?Math.max(1,n):n;}commit();};};
      //=========This code for "Custom socket AI Role input"=========
      const select=(key,choices)=>{const el=document.createElement("select");el.className="dga_select_input";el.title=key;choices.forEach(value=>{const o=document.createElement("option");o.value=value;o.textContent=value;el.appendChild(o);});el.value=socket[key];el.onchange=()=>{socket[key]=el.value;commit();};row.appendChild(el);};input("socket_id","ID");select("kind",["card_slot","token_station","snap_connector","deck_zone","draw_bag_zone","button"]);select("accepts",["card","token","tile","any","none"]);input("label_en","Label EN");input("label_ar","Label AR");if(socket.kind==="button"){input("bg_color","Fill");input("text_color","Text");input("border_color","Border");input("font_size","Size","number");input("border_radius","Radius","number");}
      //=========This code for "HUD Panel filter and Action Button sockets in Element Studio"=========
      //=========This code for "Template-linked custom socket proportions"=========
      const match=document.createElement("select"),blank=document.createElement("option");match.className="dga_select_input";match.title="Match Template";blank.value="";blank.textContent="Custom / Freeform";match.appendChild(blank);(ctx().state.templates||[]).forEach(t=>{const option=document.createElement("option");option.value=t.template_id;option.textContent=t.template_id+" ("+t.canvas_width+"×"+t.canvas_height+")";match.appendChild(option);});match.value=socket.match_template_id || "";match.onchange=()=>{socket.match_template_id=match.value || null;const tpl=(ctx().state.templates||[]).find(t=>t.template_id===match.value);if(tpl && Number(tpl.canvas_width)>0 && Number(tpl.canvas_height)>0)socket.height=Math.max(1,Math.round((Number(socket.width)||120)*Number(tpl.canvas_height)/Number(tpl.canvas_width)));commit();};row.appendChild(match);
      //=========This code for "Template-linked custom socket proportions"=========
      [["x","X"],["y","Y"],["width","W"],["height","H"]].forEach(([key,label])=>input(key,label,"number"));input("ai_description","AI Role");row.appendChild(button("🗑️",()=>{setCustomSockets(customSockets().filter((_,i)=>i!==index));renderAll();}));list.appendChild(row);});}
  //=========This code for "Element socket data and editor"=========
  //=========This code for "Element template visual overrides"=========
  function overrideFor(id){const all=current()?.payload_data?.layer_overrides;return all && typeof all==="object" && !Array.isArray(all) && Object.prototype.hasOwnProperty.call(all,id) && all[id] && typeof all[id]==="object" && !Array.isArray(all[id])?all[id]:{};}
  function setOverride(id,patch,reset=false){const element=current();if(!element || !id)return;const payload=element.payload_data || {},raw=payload.layer_overrides,all=raw && typeof raw==="object" && !Array.isArray(raw)?{...raw}:{};if(reset)delete all[id];else{const next={...overrideFor(id),...patch};for(const key of Object.keys(next))if(next[key]===undefined)delete next[key];if(Object.keys(next).length)Object.defineProperty(all,id,{value:next,enumerable:true,configurable:true,writable:true});else delete all[id];}element.payload_data={...payload};if(Object.keys(all).length)element.payload_data.layer_overrides=all;else delete element.payload_data.layer_overrides;syncExtra();}
  function renderTemplateEditor(id){const element=current(),side=face,original=(baseStack(element,side).layers || []).find(layer=>layer?.element_id===id);if(!original){editor.textContent="This template layer has no stable Element ID for overrides.";return;}const override=overrideFor(id),heading=document.createElement("strong");heading.textContent="🔒 Layout Locked — Per-Element Visual & Animation Overrides";heading.style.gridColumn="1/-1";editor.appendChild(heading);const opacityLabel=document.createElement("label"),opacity=document.createElement("input");opacityLabel.textContent="Opacity (blank = template)";opacity.type="number";opacity.min="0";opacity.max="1";opacity.step="0.05";opacity.value=override.opacity ?? "";opacity.placeholder=String(original.opacity ?? 1);opacity.oninput=()=>{if(opacity.value===""){setOverride(id,{opacity:undefined});}else{const n=Number(opacity.value);if(!Number.isFinite(n))return;setOverride(id,{opacity:Math.max(0,Math.min(1,n))});}renderCanvas();renderStack();refreshStatus();};opacityLabel.appendChild(opacity);const blendLabel=document.createElement("label"),blend=document.createElement("select");blendLabel.textContent="Blend Mode";[["","Template default"],["source-over","Normal"],["multiply","Multiply"],["screen","Screen"],["overlay","Overlay"],["lighter","Lighter"],["color-dodge","Color dodge"],["soft-light","Soft light"]].forEach(([value,title])=>{const option=document.createElement("option");option.value=value;option.textContent=title;blend.appendChild(option);});if(override.blend_mode && !Array.from(blend.options).some(option=>option.value===override.blend_mode)){const option=document.createElement("option");option.value=override.blend_mode;option.textContent=override.blend_mode;blend.appendChild(option);}blend.value=override.blend_mode ?? "";blend.onchange=()=>{setOverride(id,{blend_mode:blend.value || undefined});renderCanvas();renderStack();refreshStatus();};blendLabel.appendChild(blend);editor.append(opacityLabel,blendLabel,button("🎬 Animation Studio",()=>{const target={...original,...overrideFor(id)},opened=window.DGA_ForgerSharedDialogs?.openAnimationStudio({layer:target,titleSuffix:id,onUpdate:result=>{if(current()!==element || face!==side || !(baseStack(element,side).layers || []).some(item=>item?.element_id===id))return;const patch={};for(const key of ["animation","anim_ease","anim_duration","anim_delay","anim_dir","anim_iter","anim_amp","anim_fade_in","anim_fade_out","anim_params"])if(Object.prototype.hasOwnProperty.call(result,key))patch[key]=result[key];else if(key==="anim_params")patch[key]=undefined;setOverride(id,patch);renderCanvas();renderStack();refreshStatus();}});if(!opened)status.textContent="Animation Studio is unavailable";}));appendImageFraming(id,original,element,side);appendTextOverrides(id,original,element,side);}
  //=========This code for "Per-card image framing controls"=========
  function buildOverrideNumberField(id,original,title,key,step,min,max,defaultVal){
    const settings=overrideFor(id),label=document.createElement("label"),input=document.createElement("input");
    label.textContent=title;
    input.dataset.nativeNumeric="true";
    input.dataset.scrubSensitivity=key==="scale"?"0.01":"1";
    input.type="number";input.step=step;
    if(min!==undefined)input.min=String(min);
    if(max!==undefined)input.max=String(max);
    input.style.width="100%";input.style.minWidth="0";input.style.boxSizing="border-box";
    input.value=settings[key] ?? "";
    input.placeholder=String(original[key] ?? defaultVal);
    input.oninput=()=>{
      if(input.value==="")setOverride(id,{[key]:undefined});
      else{const n=Number(input.value);if(!Number.isFinite(n))return;const clamped=(min!==undefined && max!==undefined)?Math.max(min,Math.min(max,n)):n;setOverride(id,{[key]:clamped});}
      renderCanvas();refreshStatus();
    };
    input.onchange=()=>{
      if(min!==undefined && max!==undefined && input.value!=="" && Number.isFinite(Number(input.value)))input.value=String(Math.max(min,Math.min(max,Number(input.value))));
      renderStack();
    };
    label.appendChild(input);
    return label;
  }
  function appendOffsetPairRow(id,original){
    const row=document.createElement("div");
    row.style.cssText="grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px";
    row.append(buildOverrideNumberField(id,original,"Offset X","offset_x","1",undefined,undefined,0),buildOverrideNumberField(id,original,"Offset Y","offset_y","1",undefined,undefined,0));
    editor.appendChild(row);
  }
  function appendImageFraming(id,original,element,side){if(original.type && original.type!=="image")return;const settings=overrideFor(id),refresh=()=>{renderCanvas();refreshStatus();};appendOffsetPairRow(id,original);editor.append(buildOverrideNumberField(id,original,"Scale (blank = template)","scale","0.05",0.05,5,1),buildOverrideNumberField(id,original,"Rotation (°) (blank = template)","rotation","1",undefined,undefined,0));const label=document.createElement("label"),select=document.createElement("select");label.textContent="Image Fit";for(const [value,title] of [["","Template default"],["contain","Contain (Keep Ratio)"],["stretch","Stretch to Box"],["cover","Cover (Crop)"]]){const option=document.createElement("option");option.value=value;option.textContent=title;select.appendChild(option);}select.value=settings.image_fit || "";select.onchange=()=>{setOverride(id,{image_fit:select.value || undefined});refresh();renderStack();};label.appendChild(select);editor.appendChild(label);editor.appendChild(button("⊡ Fit Image Ratio",()=>{const renderer=window.DGA_CardRenderer,url=renderer.resolveLayerImageUrl({...original,...overrideFor(id)},element);if(!url){status.textContent="No artwork available for this image layer";return;}const apply=()=>{const image=renderer.getArtwork(url);if(!image || !(image.naturalWidth>0 && image.naturalHeight>0) || current()!==element || face!==side)return;setOverride(id,{image_fit:"contain",offset_x:0,offset_y:0,scale:1});renderEditor();refresh();renderStack();};if(renderer.getArtwork(url,apply))apply();else status.textContent="Loading artwork…";}));}
  function appendTextOverrides(id,original,element,side){if(original.type!=="text")return;editor.appendChild(buildOverrideNumberField(id,original,"Font Size (blank = template)","font_size","1",4,300,15));editor.appendChild(buildOverrideNumberField(id,original,"Line Spacing (px) (blank = template)","line_height","1",1,undefined,Math.round((original.font_size || 15)*1.25)));appendOffsetPairRow(id,original);editor.append(buildOverrideNumberField(id,original,"Scale (blank = template)","scale","0.05",0.1,5,1),buildOverrideNumberField(id,original,"Rotation (°) (blank = template)","rotation","1",undefined,undefined,0),button("↺ Reset Text Overrides",()=>{setOverride(id,{font_size:undefined,line_height:undefined,offset_x:undefined,offset_y:undefined,scale:undefined,rotation:undefined});renderEditor();renderCanvas();renderStack();refreshStatus();}));}
  //=========This code for "Per-card image framing controls"=========
  function openCustomDialog(kind,layer){const element=current(),side=face,dialogs=window.DGA_ForgerSharedDialogs,callback=result=>{if(current()!==element || face!==side || !custom().includes(layer))return;Object.assign(layer,result);setCustom(side,custom(side));renderAll();},target={layer:copy(layer),onUpdate:callback,titleSuffix:layer.element_id || layer.type},opened=kind==="fx"?dialogs?.openFxStudio(target):dialogs?.openAnimationStudio(target);if(!opened)status.textContent=(kind==="fx"?"Live FX":"Animation")+" Studio is unavailable";}
  //=========This code for "Element template visual overrides"=========
  //=========This code for "Shared element preview grid"=========
  function renderGrid(){if(!gridOverlay || !canvas || !window.DGA_ForgerGridHelper)return;const key=[canvas.width,canvas.height,grid.enabled,grid.size].join(":");if(key===renderedGridKey)return;window.DGA_ForgerGridHelper.renderGridOverlay(gridOverlay,canvas.width,canvas.height,grid);renderedGridKey=key;}
  function setupGrid(){const toolbar=$("dga_element_hd").parentElement,controls=document.createElement("span");controls.className="dga_element_grid_controls";controls.innerHTML='<div class="dga_element_grid_toggle_row"><label><input id="dga_element_grid_visible" type="checkbox"> Grid</label><label><input id="dga_element_grid_snap" type="checkbox"> Snap</label></div><label class="dga_element_grid_setting">Size <input id="dga_element_grid_size" type="number" min="2" step="1" value="20"></label><label class="dga_element_grid_setting">Snap <select id="dga_element_grid_anchor"><option value="corner">Corner</option><option value="center">Center</option></select></label>';toolbar.appendChild(controls);gridOverlay=document.createElementNS("http://www.w3.org/2000/svg","svg");gridOverlay.id="dga_element_grid_overlay";gridOverlay.setAttribute("aria-hidden","true");gridOverlay.setAttribute("preserveAspectRatio","none");stage.appendChild(gridOverlay);$("dga_element_grid_visible").onchange=e=>{grid.enabled=e.target.checked;renderGrid();};$("dga_element_grid_snap").onchange=e=>{grid.snap=e.target.checked;};$("dga_element_grid_anchor").onchange=e=>{grid.anchor=e.target.value;};const size=$("dga_element_grid_size"),update=()=>{const n=Number(size.value);if(size.value!=="" && Number.isFinite(n) && n>=2){grid.size=Math.max(2,Math.round(n));renderGrid();}};size.addEventListener("input",update);size.addEventListener("change",()=>{update();size.value=grid.size;});renderGrid();}
  //=========This code for "Shared element preview grid"=========
  //=========This code for "Compact two-row element grid controls"=========
  function compactGridControls(){const controls=document.querySelector(".dga_element_grid_controls"),toggles=controls.querySelector(".dga_element_grid_toggle_row"),settings=controls.querySelectorAll(".dga_element_grid_setting"),size=controls.querySelector("#dga_element_grid_size"),anchor=controls.querySelector("#dga_element_grid_anchor"),row=document.createElement("div");toggles.style.cssText="display:flex;align-items:center;gap:14px";toggles.querySelectorAll("label").forEach(label=>{label.style.cssText="display:inline-flex;align-items:center;gap:5px;margin:0;white-space:nowrap;width:auto";});row.style.cssText="display:flex;align-items:center;gap:6px";settings.forEach(label=>{label.style.cssText="display:inline-flex;align-items:center;gap:4px;min-width:0;margin:0;white-space:nowrap";row.appendChild(label);});size.style.cssText="width:50px;min-width:0";anchor.className="dga_select_input";anchor.style.cssText="min-width:0;width:auto";controls.appendChild(row);}
  //=========This code for "Compact two-row element grid controls"=========
  //=========This code for "Vertical element preview controls"=========
  //=========This code for "Visible Animate-on-Table toggle in Element Studio viewer"=========
  function syncElementAnimateToggle(){const toggle=$("dga_element_animate_on_table");if(!toggle)return;toggle.disabled=!current();toggle.checked=Boolean(current()?.payload_data?.animate_on_table);}
  function setupElementAnimateToggle(){const live=$("dga_element_live")?.closest("label");if(!live)return;const label=document.createElement("label");label.style.cssText="display:inline-flex;align-items:center;gap:6px;margin:0;white-space:nowrap";const toggle=document.createElement("input");toggle.id="dga_element_animate_on_table";toggle.type="checkbox";label.append(toggle,document.createTextNode(" ⚡ Animate on Table"));live.after(label);toggle.addEventListener("change",()=>{const element=current();if(!element)return;element.payload_data=element.payload_data || {};if(toggle.checked)element.payload_data.animate_on_table=true;else delete element.payload_data.animate_on_table;const manual=$("dga_forger_el_animate_on_table");if(manual)manual.checked=toggle.checked;syncExtra();refreshStatus();});$("dga_forger_el_animate_on_table")?.addEventListener("change",event=>{const element=current();if(!element)return;element.payload_data=element.payload_data || {};if(event.target.checked)element.payload_data.animate_on_table=true;else delete element.payload_data.animate_on_table;toggle.checked=event.target.checked;syncExtra();refreshStatus();});syncElementAnimateToggle();}
  //=========This code for "Visible Animate-on-Table toggle in Element Studio viewer"=========
  function arrangeViewer(){const toolbar=$("dga_element_hd").parentElement,layout=document.createElement("div"),controls=document.createElement("div"),actions=document.createElement("div"),dock=document.createElement("details"),summary=document.createElement("summary");layout.className="dga_element_preview_layout";layout.style.cssText="display:flex;flex-direction:row;align-items:flex-start;gap:14px;width:100%;min-width:0";controls.className="dga_element_preview_controls";controls.style.cssText="width:185px;flex-shrink:0;display:flex;flex-direction:column;gap:10px";stage.style.cssText="width:min(100%,380px);margin:0";actions.className="dga_element_actions";actions.style.cssText="display:flex;flex-direction:column;gap:8px;width:100%;margin-top:2px";status.style.cssText="font-size:12px;text-align:center";dock.className="dga_element_grid_dock";dock.style.cssText="border:1px solid #263042;border-radius:6px;padding:6px 8px;background:#0d121b;width:100%;box-sizing:border-box";summary.style.cssText="cursor:pointer;font-size:12px;font-weight:600;color:#e2e8f0;user-select:none";summary.textContent="Grid & Snap";dock.append(summary,toolbar.querySelector(".dga_element_grid_controls"));$("dga_element_face").closest("label").firstChild.textContent="Preview Face: ";$("dga_element_lang").closest("label").firstChild.textContent="Language: ";["dga_element_face","dga_element_lang"].forEach(id=>($(id).classList.add("dga_select_input"),$(id).style.width="100%",$(id).closest("label").style.cssText="display:flex;flex-direction:column;gap:4px;margin:0;width:100%;font-size:12px;color:#cbd5e1"));$("dga_element_live").closest("label").style.cssText="display:inline-flex;align-items:center;gap:6px;margin:0;white-space:nowrap";controls.append($("dga_element_face").closest("label"),$("dga_element_lang").closest("label"),$("dga_element_live").closest("label"),dock);$("dga_element_hd").className="dga_btn dga_btn_secondary";$("dga_element_download").className="dga_btn dga_btn_secondary";$("dga_element_save").className="dga_btn dga_btn_primary";$("dga_element_hd").style.cssText="width:100%;justify-content:center;padding:7px 10px;font-size:12px";$("dga_element_download").style.cssText="width:100%;justify-content:center;padding:7px 10px;font-size:12px";$("dga_element_save").style.cssText="width:100%;justify-content:center;padding:8px 10px;font-size:12px;font-weight:600";actions.append($("dga_element_hd"),$("dga_element_download"),$("dga_element_save"),status);controls.appendChild(actions);const right=document.createElement("div");right.style.cssText="flex:1;min-width:0;display:flex;justify-content:center";toolbar.replaceWith(layout);right.appendChild(stage);layout.append(controls,right);}
  //=========This code for "Vertical element preview controls"=========
  function snapshot(){try{return JSON.stringify(ctx().elementPayload());}catch(_){return "";}}
  //=========This code for "Selected element name and save status"=========
  function refreshStatus(){if(!status)return;const element=current(),name=$("dga_element_current_name"),value=snapshot();if(name)name.textContent=element?(element.payload_data?.["title_"+lang] || element.payload_data?.title_en || element.element_id):"Select an element";status.textContent=!element?"Select an element":value && value===savedSnapshot?"✓ Saved":"Unsaved changes";status.style.color=value && value===savedSnapshot?"#86efac":"#fbbf24";}
  //=========This code for "Selected element name and save status"=========
  function button(label,action){const b=document.createElement("button");b.type="button";b.className="dga_btn dga_btn_secondary";b.textContent=label;b.onclick=action;return b;}
  function queueBrowser(){if(redrawQueued)return;redrawQueued=true;requestAnimationFrame(()=>{redrawQueued=false;renderBrowser();});}
  //=========This code for "HUD Panel filter and Action Button sockets in Element Studio"=========
  //=========This code for "Clear stale template selection"=========
  //=========This code for "HUD Panel filter and Action Button sockets in Element Studio"=========
  function renderBrowser(){if(!browser)return;
    //=========This code for "Sync AI Contract expansion dropdown"=========
    const expSelect=$("dga_element_contract_expansion");
    if(expSelect){const prev=expSelect.value,exps=Array.isArray(ctx().state.expansions)?ctx().state.expansions:[];expSelect.replaceChildren();[["","All Expansions"],["__base__","Base Game Only"],...exps.map(e=>[e.expansion_id,e.title_en || e.expansion_id])].forEach(([val,label])=>{const opt=document.createElement("option");opt.value=val;opt.textContent=label;expSelect.appendChild(opt);});if(Array.from(expSelect.options).some(o=>o.value===prev))expSelect.value=prev;}
    //=========This code for "Sync AI Contract expansion dropdown"=========
    if(!current() && canvas){selectedLayer=null;selectedTemplateId=null;selectedTemplateLayer=null;canvas.getContext("2d").clearRect(0,0,canvas.width,canvas.height);stage.querySelectorAll(".dga_element_custom_hit,.dga_element_template_hit,.dga_element_socket_hit").forEach(node=>node.remove());stackList.replaceChildren();$("dga_element_sockets_list")?.replaceChildren();renderBagPanel();
//=========This code for "Sync Animate-on-Table toggle on element selection changes"=========
syncElementAnimateToggle();
//=========This code for "Sync Animate-on-Table toggle on element selection changes"=========
editor.textContent="Select an element to begin.";refreshStatus();}const {state}=ctx(),filter=$("dga_element_filter").value,term=$("dga_element_search").value.toLowerCase(),thumb=$("dga_element_view_mode").value==="thumb";
    const subSelect=$("dga_element_subtype_filter");
    if(subSelect){
      const prevSub=subSelect.value || "all",subtypes=new Set();
      (state.elements||[]).forEach(el=>{const s=(el.element_subtype||"").trim();if(s)subtypes.add(s);});
      (state.templates||[]).forEach(tpl=>{const s=(tpl.card_type_name||"").trim();if(s)subtypes.add(s);});
      subSelect.replaceChildren();
      const allOpt=document.createElement("option");allOpt.value="all";allOpt.textContent="All Subtypes";subSelect.appendChild(allOpt);
      Array.from(subtypes).sort().forEach(s=>{const opt=document.createElement("option");opt.value=s;opt.textContent=s;subSelect.appendChild(opt);});
      if(subtypes.has(prevSub))subSelect.value=prevSub;else subSelect.value="all";
    }
    const subtypeFilter=subSelect?.value || "all";
    const rows=getVisibleFilteredRows();
    //=========This code for "Render element selection checkboxes and sync Select All / Delete buttons"=========
    const existingIds=new Set((state.elements||[]).map(el=>el.element_id));
    Array.from(selectedElementIds).forEach(id=>{if(!existingIds.has(id))selectedElementIds.delete(id);});
    const syncSelectionControls=()=>{
      const delBtn=$("dga_element_delete_selected");
      if(delBtn){
        delBtn.textContent=`🗑️ Delete (${selectedElementIds.size})`;
        delBtn.disabled=selectedElementIds.size===0;
      }
      const zipBtn=$("dga_element_download_zip");
      if(zipBtn && !isExportingZip){
        const exportCount=selectedElementIds.size>0?(state.elements || []).filter(r=>selectedElementIds.has(r.element_id)).length:rows.length;
        zipBtn.textContent=selectedElementIds.size>0?`📦 Download ZIP (${exportCount} selected)`:`📦 Download ZIP (${exportCount})`;
        zipBtn.disabled=exportCount===0;
      }
      const dlBtn=$("dga_element_download");
      if(dlBtn && !dlBtn.dataset.exporting)dlBtn.disabled=!current();
      const selectAll=$("dga_element_select_all");
      if(selectAll){
        const visIds=rows.map(r=>r.element_id);
        const checkedCount=visIds.filter(id=>selectedElementIds.has(id)).length;
        selectAll.disabled=visIds.length===0;
        selectAll.checked=visIds.length>0 && checkedCount===visIds.length;
        selectAll.indeterminate=checkedCount>0 && checkedCount<visIds.length;
      }
    };
    browser.classList.toggle("thumbnails",thumb);browser.replaceChildren();for(const row of rows){const tplRow=template(row);const item=document.createElement("button");item.type="button";item.className="dga_element_browser_item";item.classList.toggle("active",current()?.element_id===row.element_id);if(thumb){const img=document.createElement("img");img.alt="";try{img.src=window.DGA_CardRenderer.renderCardToDataURL(row,tplRow,{resolution:"thumb",lang,onImageLoad:queueBrowser},"front");}catch(_){img.alt="Preview unavailable";}item.appendChild(img);}const headRow=document.createElement("div");headRow.style.cssText="display:flex;align-items:center;gap:6px;width:100%";const chk=document.createElement("input");chk.type="checkbox";chk.checked=selectedElementIds.has(row.element_id);chk.setAttribute("aria-label","Select "+row.element_id);chk.style.cssText="margin:0;flex:0 0 auto;cursor:pointer";chk.addEventListener("pointerdown",e=>e.stopPropagation());chk.addEventListener("click",e=>e.stopPropagation());chk.addEventListener("change",()=>{if(chk.checked)selectedElementIds.add(row.element_id);else selectedElementIds.delete(row.element_id);syncSelectionControls();});const title=document.createElement("strong");title.style.cssText="flex:1;min-width:0";title.textContent=row.element_id+" — "+(row.payload_data?.["title_"+lang] || row.payload_data?.title_en || "");headRow.append(chk,title);const badge=document.createElement("span"),raw=row.payload_data?.custom_layers,count=Array.isArray(raw)?raw.length:(raw?.front?.length || 0)+(raw?.back?.length || 0);badge.className="dga_element_badge";const itemSub=row.element_subtype || tplRow?.card_type_name || "";badge.textContent=(isDrawBagRow(row)?"draw_bag":row.element_category || "other")+(itemSub?" · "+itemSub:"")+" · "+count+" custom layer(s)";item.append(headRow,badge);item.onclick=()=>selectElement(row);browser.appendChild(item);}
    syncSelectionControls();
    //=========This code for "Render element selection checkboxes and sync Select All / Delete buttons"=========
  }
  //=========This code for "HUD Panel filter and Action Button sockets in Element Studio"=========
  //=========This code for "Clear stale template selection"=========
  //=========This code for "Protect unsaved element edits when switching"=========
  //=========This code for "Reset template selection on element change"=========
  function selectElement(row,afterSave=false){if(!afterSave && current() && current().element_id!==row.element_id && (!snapshot() || snapshot()!==savedSnapshot) && !window.confirm("Discard unsaved changes to the current element?"))return;ctx().fillElement(row,true);selectedTemplateId=null;selectedTemplateLayer=null;savedSnapshot=snapshot();renderBrowser();renderAll();}
  //=========This code for "Reset template selection on element change"=========
  //=========This code for "Protect unsaved element edits when switching"=========
  function layerRect(layer,w,h){if(layer.type==="weather")return {x:0,y:0,w,h};if(layer.type==="light")return {x:(layer.pos_x ?? 50)*w/100-12,y:(layer.pos_y ?? 30)*h/100-12,w:24,h:24};const width=Number(layer.width)||100,height=layer.type==="text"?Math.max(Number(layer.box_height)||0,(Number(layer.font_size)||20)*1.45):Number(layer.height)||100,align=layer.align || "left",ox=layer.type==="text"?(Number(layer.offset_x)||0):0,oy=layer.type==="text"?(Number(layer.offset_y)||0):0;return {x:(Number(layer.x)||0)+ox-(layer.type==="text"?(align==="center"?width/2:align==="right"?width:0):0),y:(Number(layer.y)||0)+oy-(layer.type==="text"?(Number(layer.font_size)||20):0),w:width,h:height};}
  //=========This code for "Refresh grid with element canvas"=========
  function renderCanvas(){const element=current();if(!element || !canvas)return;const tpl=template(element),renderer=window.DGA_CardRenderer,opts={resolution:"hd",lang,forceRefresh:true,targetCanvas:canvas,fxTime:$("dga_element_live").checked?(performance.now()-frameStart)/1000:undefined,onImageLoad:()=>{if(current()===element && canvas?.isConnected)renderCanvas();}};try{renderer.renderCardToDataURL(element,tpl,opts,face);renderGrid();}catch(error){status.textContent="Preview: "+error.message;}}
  //=========This code for "Refresh grid with element canvas"=========
  //=========This code for "Snap custom layer drag and resize with shared grid"=========
  function renderHits(){stage.querySelectorAll(".dga_element_custom_hit,.dga_element_template_hit,.dga_element_socket_hit,.dga_element_widget_preview_overlay").forEach(node=>node.remove());const element=current();if(!element)return;const tpl=template(element),w=tpl?.canvas_width || 300,h=tpl?.canvas_height || 420;if(selectedTemplateLayer){const layer={...selectedTemplateLayer,...overrideFor(selectedTemplateId)};if(layer && layer.visible!==false){const b=layerRect(layer,w,h),outline=document.createElement("div");outline.className="dga_element_template_hit";outline.style.left=b.x/w*100+"%";outline.style.top=b.y/h*100+"%";outline.style.width=b.w/w*100+"%";outline.style.height=b.h/h*100+"%";outline.style.transform="rotate("+(Number(layer.rotation)||0)+"deg)";stage.appendChild(outline);}}custom().forEach(layer=>{if(!layer || layer.visible===false)return;if(layer.type==="weather"){if(layer===selectedLayer){const outline=document.createElement("div");outline.className="dga_element_custom_hit selected";outline.style.cssText="inset:0;pointer-events:none";stage.appendChild(outline);}return;}const hit=document.createElement("div"),position=()=>{const b=layerRect(layer,w,h);hit.style.left=b.x/w*100+"%";hit.style.top=b.y/h*100+"%";hit.style.width=b.w/w*100+"%";hit.style.height=b.h/h*100+"%";hit.style.transform="rotate("+(Number(layer.rotation)||0)+"deg)";};hit.className="dga_element_custom_hit";hit.classList.toggle("selected",layer===selectedLayer);position();const resize=document.createElement("span");resize.className="dga_element_resize";hit.appendChild(resize);hit.onpointerdown=event=>{if(event.button!==0)return;event.preventDefault();event.stopPropagation();selectedTemplateId=null;selectedTemplateLayer=null;selectedLayer=layer;stage.querySelector(".dga_element_template_hit")?.remove();stage.querySelectorAll(".dga_element_custom_hit").forEach(node=>node.classList.toggle("selected",node===hit));renderStack();renderEditor();const target=event.target===resize?resize:hit,isResize=target===resize,startX=event.clientX,startY=event.clientY,x=Number(layer.x)||0,y=Number(layer.y)||0,iw=Number(layer.width)||100,ih=Number(layer.height)||100,startBox=layerRect(layer,w,h),initialBoxHeight=Number(layer.box_height)||(layer.type==="text"?startBox.h:ih),px=Number(layer.pos_x ?? 50),py=Number(layer.pos_y ?? 30);target.setPointerCapture(event.pointerId);const move=e=>{const r=stage.getBoundingClientRect();let dx=(e.clientX-startX)*w/r.width,dy=(e.clientY-startY)*h/r.height;const helper=window.DGA_ForgerGridHelper,precise=n=>grid.snap?Math.round(n*1000)/1000:Math.round(n);if(grid.snap && helper && !isResize){const bounds=layer.type==="light"?{x:px*w/100,y:py*h/100,w:0,h:0}:startBox,snapped=helper.snapRect({x:bounds.x+dx,y:bounds.y+dy,w:bounds.w,h:bounds.h},grid);dx=snapped.x-bounds.x;dy=snapped.y-bounds.y;}if(isResize){let nextWidth=Math.max(1,startBox.w+dx),nextHeight=Math.max(1,startBox.h+dy);if(grid.snap && helper){const rect={x:startBox.x,y:startBox.y,w:nextWidth,h:nextHeight};if(grid.anchor==="center"){const snapped=helper.snapRect(rect,grid);nextWidth=Math.max(1,2*(snapped.x+snapped.w/2-startBox.x));nextHeight=Math.max(1,2*(snapped.y+snapped.h/2-startBox.y));}else{const snapped=helper.snapRect(rect,grid,"se");nextWidth=snapped.w;nextHeight=snapped.h;}}layer.width=Math.max(1,precise(iw+nextWidth-startBox.w));if(layer.type==="text")layer.box_height=Math.max(1,precise(initialBoxHeight+nextHeight-startBox.h));else layer.height=Math.max(1,precise(ih+nextHeight-startBox.h));}else if(layer.type==="light"){layer.pos_x=Math.max(0,Math.min(100,px+dx/w*100));layer.pos_y=Math.max(0,Math.min(100,py+dy/h*100));}else{layer.x=precise(x+dx);layer.y=precise(y+dy);}setCustom(face,custom());position();renderCanvas();refreshStatus();};const stop=()=>{target.removeEventListener("pointermove",move);target.removeEventListener("pointerup",stop);target.removeEventListener("pointercancel",stop);renderAll();};target.addEventListener("pointermove",move);target.addEventListener("pointerup",stop);target.addEventListener("pointercancel",stop);};stage.appendChild(hit);});renderSocketHits();renderWidgetPreviewOverlay(element,tpl);}
  //=========This code for "Render interactive widget preview overlay in Element Studio"=========
  function renderWidgetPreviewOverlay(element,tpl){
    if(face!=="front" || !element)return;
    const payload=element.payload_data || {};
    const wType=payload.widget_type || (["button","dropdown","toggle","counter"].includes(element.element_category)?element.element_category:"") || tpl?.layer_stack_config?.widget_type || "";
    if(!["button","dropdown","toggle","counter"].includes(wType))return;
    const cfg={...(tpl?.layer_stack_config?.widget_config || {}),...(payload.widget_config || {})};
    const overlay=document.createElement("div");
    overlay.className="dga_element_widget_preview_overlay";
    overlay.style.cssText="position:absolute;inset:0;pointer-events:none;z-index:4;display:flex;align-items:center;justify-content:center;padding:6px 10px;box-sizing:border-box;color:#f8fafc;font-weight:700;font-size:13px;text-shadow:0 1px 2px rgba(0,0,0,0.65);";
    if(wType==="button"){
      const lbl=lang==="ar"?(cfg.label_ar || payload.title_ar || cfg.label_en || payload.title_en || ""):(cfg.label_en || payload.title_en || cfg.label_ar || payload.title_ar || "");
      if(lbl)overlay.textContent=lbl;
    }else if(wType==="dropdown"){
      const opts=Array.isArray(cfg.options)?cfg.options:[];
      const active=opts.find(o=>o.value===cfg.default_value) || opts[0];
      const lbl=active?(lang==="ar"?(active.label_ar || active.label_en):(active.label_en || active.label_ar)):(lang==="ar"?(cfg.placeholder_ar || "اختر..."):(cfg.placeholder_en || "Select..."));
      overlay.style.justifyContent="space-between";
      overlay.innerHTML=`<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${lbl}</span><span style="opacity:0.85;margin-inline-start:6px;">▾</span>`;
    }else if(wType==="toggle"){
      const on=Boolean(cfg.default_checked);
      const badge=on?(lang==="ar"?(cfg.on_label_ar || "تشغيل"):(cfg.on_label_en || "ON")):(lang==="ar"?(cfg.off_label_ar || "إيقاف"):(cfg.off_label_en || "OFF"));
      const trackBg=on?(cfg.active_color || "#10b981"):"#334155";
      overlay.style.gap="8px";
      overlay.innerHTML=`<span style="display:inline-flex;align-items:center;width:36px;height:20px;border-radius:999px;background:${trackBg};padding:2px;box-sizing:border-box;"><span style="width:16px;height:16px;border-radius:50%;background:#fff;transform:${on?"translateX(16px)":"translateX(0)"};"></span></span><span>${badge}</span>`;
    }else if(wType==="counter"){
      const val=cfg.default_value ?? 0;
      const pre=lang==="ar"?(cfg.prefix_ar || cfg.prefix_en || ""):(cfg.prefix_en || cfg.prefix_ar || "");
      const suf=lang==="ar"?(cfg.suffix_ar || cfg.suffix_en || ""):(cfg.suffix_en || cfg.suffix_ar || "");
      overlay.style.justifyContent="space-between";
      overlay.innerHTML=`<span style="width:24px;height:24px;border-radius:4px;background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.25);display:inline-flex;align-items:center;justify-content:center;">−</span><span>${pre}${val}${suf}</span><span style="width:24px;height:24px;border-radius:4px;background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.25);display:inline-flex;align-items:center;justify-content:center;">+</span>`;
    }
    stage.appendChild(overlay);
  }
  //=========This code for "Render interactive widget preview overlay in Element Studio"=========
  //=========This code for "Snap custom layer drag and resize with shared grid"=========
  //=========This code for "Element socket preview interactions"=========
  //=========This code for "HUD Panel filter and Action Button sockets in Element Studio"=========
  function renderSocketHits(){if(face!=="front" || !current())return;const tpl=template(current()),w=tpl?.canvas_width || 300,h=tpl?.canvas_height || 420;const draw=(socket,editable)=>{if(!socket || typeof socket!=="object")return;const hit=document.createElement("div"),color=socket.kind==="token_station"?"#f59e0b":socket.kind==="snap_connector"?"#a855f7":"#38bdf8";hit.className="dga_element_socket_hit";hit.style.cssText="position:absolute;box-sizing:border-box;border:2px dashed "+color+";background:rgba(56,189,248,.10);z-index:"+(editable?16:15)+";pointer-events:"+(editable?"auto":"none")+";cursor:move;touch-action:none";const badge=document.createElement("span");badge.textContent="🔌 "+(socket.socket_id || "slot")+" ("+(socket.accepts || "card")+")";badge.style.cssText="position:absolute;top:0;left:0;color:white;background:#0f172a;font:10px sans-serif;white-space:nowrap;pointer-events:none";
//=========This code for "Clean Action Button preview without overlapping socket badge"=========
if(socket.kind!=="button")hit.appendChild(badge);else if(editable){badge.textContent="🔘 "+(socket.socket_id || "btn");badge.style.font="9px sans-serif";badge.style.padding="1px 4px";badge.style.opacity="0.85";hit.appendChild(badge);}if(socket.kind==="button"){hit.style.background=socket.bg_color || "#1e3a8a";hit.style.border="2px solid "+(socket.border_color || "#38bdf8");hit.style.borderRadius=(socket.border_radius ?? 8)+"px";hit.style.display="flex";hit.style.alignItems="center";hit.style.justifyContent="center";const label=document.createElement("span");label.textContent=lang==="ar"?(socket.label_ar || socket.label_en || "Button"):(socket.label_en || socket.label_ar || "Button");label.style.color=socket.text_color || "#ffffff";label.style.pointerEvents="none";hit.appendChild(label);}
//=========This code for "Clean Action Button preview without overlapping socket badge"=========
const position=()=>{hit.style.left=(Number(socket.x)||0)/w*100+"%";hit.style.top=(Number(socket.y)||0)/h*100+"%";hit.style.width=(Number(socket.width)||1)/w*100+"%";hit.style.height=(Number(socket.height)||1)/h*100+"%";};position();
      if(editable){const resize=document.createElement("span");resize.className="dga_element_resize";hit.appendChild(resize);hit.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();const target=e.target===resize?resize:hit,isResize=target===resize,sx=e.clientX,sy=e.clientY,box={x:Number(socket.x)||0,y:Number(socket.y)||0,w:Number(socket.width)||1,h:Number(socket.height)||1};target.setPointerCapture(e.pointerId);const move=ev=>{const r=stage.getBoundingClientRect();if(!r.width || !r.height)return;const dx=(ev.clientX-sx)*w/r.width,dy=(ev.clientY-sy)*h/r.height,helper=window.DGA_ForgerGridHelper;if(isResize){let next={x:box.x,y:box.y,w:Math.max(1,box.w+dx),h:Math.max(1,box.h+dy)};if(grid.snap && helper)next=helper.snapRect(next,grid,"se");socket.width=Math.max(1,Math.round(next.w));socket.height=Math.max(1,Math.round(next.h));}else{let next={x:box.x+dx,y:box.y+dy,w:box.w,h:box.h};if(grid.snap && helper)next=helper.snapRect(next,grid);socket.x=Math.round(next.x);socket.y=Math.round(next.y);}setCustomSockets(customSockets());position();renderSocketsList();refreshStatus();};const stop=()=>{target.removeEventListener("pointermove",move);target.removeEventListener("pointerup",stop);target.removeEventListener("pointercancel",stop);renderAll();};target.addEventListener("pointermove",move);target.addEventListener("pointerup",stop);target.addEventListener("pointercancel",stop);};}stage.appendChild(hit);};templateSockets().forEach(s=>draw(s,false));customSockets().forEach(s=>draw(s,true));}
  //=========This code for "Element socket preview interactions"=========
  //=========This code for "HUD Panel filter and Action Button sockets in Element Studio"=========
  //=========This code for "Template layer override rows"=========
  function renderStack(){stackList.replaceChildren();const element=current();if(!element)return;const base=baseStack(element,face),own=custom(),merged=window.DGA_CardRenderer.getMergedStackLayers(base,element,face);let baseIndex=(base.layers || []).length-1;[...merged].reverse().forEach(layer=>{const source=own.includes(layer)?null:base.layers[baseIndex--];const row=document.createElement("div"),label=document.createElement("span"),isCustom=own.includes(layer);row.className="dga_element_stack_row "+(isCustom?"custom":"base");row.classList.toggle("active",isCustom?layer===selectedLayer:source===selectedTemplateLayer);label.textContent=(isCustom?"✨ Element Layer ":"🔒 Layout Locked ")+"["+(layer.type || "image")+"] "+(layer.element_id || layer.zone_key || "");row.appendChild(label);if(!isCustom){const id=layer.element_id,active=!!id && Object.keys(overrideFor(id)).length>0;row.classList.toggle("has_override",active);if(active){const badge=document.createElement("small");badge.className="dga_element_override_badge";badge.textContent="🎬 Card Override";row.append(badge,button("↺ Reset Override",event=>{event.stopPropagation();setOverride(id,null,true);renderCanvas();renderStack();if(selectedTemplateId===id)renderEditor();refreshStatus();}));}row.addEventListener("click",event=>{if(event.target.closest("button,input"))return;selectedLayer=null;selectedTemplateId=id || null;selectedTemplateLayer=source;renderEditor();if(!id)editor.textContent="This template layer has no stable Element ID for overrides.";renderHits();renderStack();});}if(isCustom){row.addEventListener("click",event=>{if(event.target.closest("button,input"))return;selectedTemplateId=null;selectedTemplateLayer=null;selectedLayer=layer;renderEditor();renderHits();renderStack();});const visible=document.createElement("input");visible.type="checkbox";visible.checked=layer.visible!==false;visible.title="Show layer";visible.onchange=()=>{layer.visible=visible.checked;setCustom(face,own);renderAll();};row.append(visible,button("▼ Back",()=>moveLayer(layer,-1)),button("▲ Front",()=>moveLayer(layer,1)),button("⚙️ Edit",()=>{selectedTemplateId=null;selectedTemplateLayer=null;selectedLayer=layer;renderEditor();renderHits();renderStack();}),button("🗑️",()=>{setCustom(face,own.filter(item=>item!==layer));if(selectedLayer===layer)selectedLayer=null;renderAll();}));}stackList.appendChild(row);});}
  //=========This code for "HUD Panel filter and Action Button sockets in Element Studio"=========
  //=========This code for "Template layer override rows"=========
  function moveLayer(layer,direction){const element=current(),base=baseStack(element,face),own=custom(),merged=window.DGA_CardRenderer.getMergedStackLayers(base,element,face),from=merged.indexOf(layer),to=from+direction;if(from<0 || to<0 || to>=merged.length)return;[merged[from],merged[to]]=[merged[to],merged[from]];let templateIndex=-1;const reordered=[];for(const item of merged){if(own.includes(item)){item.insert_after_template_index=templateIndex;reordered.push(item);}else templateIndex++;}setCustom(face,reordered);renderAll();}
  //=========This code for "Shared dialogs for custom element layers"=========
  function renderEditor(){editor.replaceChildren();editor.classList.toggle("dga_element_custom_properties",!selectedTemplateId && !!selectedLayer);if(selectedTemplateId){renderTemplateEditor(selectedTemplateId);return;}const layer=selectedLayer;if(!layer){editor.textContent="Select an element-only layer to edit it.";return;}const fields=[["Element ID","element_id","text"],["X","x","number"],["Y","y","number"],["Width","width","number"],["Height","height","number"],["Rotation","rotation","number"],["Opacity","opacity","number"]];if(layer.type==="text")fields.push(["Text EN","text_en","text"],["Text AR","text_ar","text"],["Font Size","font_size","number"],["Line Spacing (px)","line_height","number"],["Font Family","font_family","text"],["Color","color","text"]);if(!layer.type || layer.type==="image")fields.push(["Image URL","url","text"],["Background","bg_color","text"],["Border Width","border_width","number"],["Border Color","border_color","text"],["Padding","bg_padding","number"],["Radius","bg_radius","number"]);if(layer.type==="icon_array")fields.push(["Default Icon","default_icon","text"],["Spacing X","spacing_x","number"],["Spacing Y","spacing_y","number"],["Preview Count","preview_count","number"],["Arc Radius","arc_radius","number"],["Start Angle","start_angle","number"],["Step Angle","step_angle","number"]);if(layer.type==="pattern")fields.push(["Fill Color","fill_color","text"],["Pattern","pattern","text"]);if(layer.type==="light" || layer.type==="weather")fields.push(["Position X %","pos_x","number"],["Position Y %","pos_y","number"]);for(const [title,key,type] of fields){const label=document.createElement("label"),input=document.createElement("input");label.textContent=title;input.type=type;input.value=layer[key] ?? "";input.oninput=()=>{layer[key]=type==="number"?(Number(input.value)||0):input.value;if(key==="element_id" && layer.type==="text")layer.zone_key=layer.element_id;setCustom(face,custom());renderCanvas();renderHits();refreshStatus();};label.appendChild(input);editor.appendChild(label);}if(!layer.type || layer.type==="image"){const label=document.createElement("label"),select=document.createElement("select");label.textContent="Image Fit";for(const [value,title] of [["contain","Contain (Keep Ratio)"],["stretch","Stretch to Box"],["cover","Cover (Crop)"]]){const option=document.createElement("option");option.value=value;option.textContent=title;select.appendChild(option);}select.value=layer.image_fit || "contain";select.onchange=()=>{layer.image_fit=select.value;setCustom(face,custom());renderCanvas();refreshStatus();};label.appendChild(select);editor.appendChild(label);}if(layer.type==="text"){const pickFont=button("🔤 Pick Font",()=>ctx().openPicker(null,"fonts",(url,name)=>{layer.font_family=String(name).replace(/\.(ttf|otf|woff2?)$/i,"");layer.font_url=url;setCustom(face,custom());renderAll();}));editor.appendChild(pickFont);}if(layer.type==="icon_array"){const label=document.createElement("label"),select=document.createElement("select");label.textContent="Arrangement";[["linear","Linear"],["arc","Arc"]].forEach(([value,title])=>{const option=document.createElement("option");option.value=value;option.textContent=title;select.appendChild(option);});select.value=layer.arrangement || "linear";select.onchange=()=>{layer.arrangement=select.value;setCustom(face,custom());renderAll();};label.appendChild(select);editor.appendChild(label);}if(layer.type==="icon_array"){const groups=baseStack(current(),face).groups || [],makeSelect=(title,key,choices)=>{const label=document.createElement("label"),input=document.createElement("select");label.textContent=title;choices.forEach(([value,text])=>{const option=document.createElement("option");option.value=value;option.textContent=text;input.appendChild(option);});input.value=layer[key] || choices[0][0];input.onchange=()=>{layer[key]=input.value;setCustom(face,custom());renderAll();};label.appendChild(input);editor.appendChild(label);};makeSelect("Repeat Mode","repeat_mode",[["single_icon","Single Icon"],["group","Group"]]);if(layer.repeat_mode==="group")makeSelect("Source Group","source_group_id",[["","Choose group"],...groups.map(group=>[group.group_id,group.name || group.group_id])]);makeSelect("Anchor","anchor_align",[["start","Start"],["center","Center"]]);}editor.append(button("▼ Back",()=>moveLayer(layer,-1)),button("▲ Front",()=>moveLayer(layer,1)));if(layer.type==="weather" || layer.type==="light")editor.appendChild(button("🎬 Open Live FX Studio",()=>openCustomDialog("fx",layer)));else editor.appendChild(button("🎬 Animation Studio",()=>openCustomDialog("animation",layer)));if(!layer.type || layer.type==="image"){const pick=button("🖼️ Pick Image",()=>ctx().openPicker("dga_element_layer_url"));const url=Array.from(editor.querySelectorAll("input")).find(input=>input.parentElement.textContent==="Image URL");if(url){url.id="dga_element_layer_url";editor.appendChild(pick);}}if(layer.type==="pattern" || layer.type==="icon_array"){const details=document.createElement("details"),summary=document.createElement("summary"),fields=document.createElement("div");summary.textContent=layer.type==="pattern"?"Pattern controls":"Array controls";fields.className="dga_element_properties";details.append(summary,fields);editor.appendChild(details);const draft=copy(layer);let ready=false;const commit=()=>{if(!ready)return;Object.assign(layer,draft);setCustom(face,custom());renderCanvas();renderHits();refreshStatus();};if(layer.type==="pattern")ctx().buildPatternShapeFields(fields,draft,"dga_element_pattern",false,commit);else if(layer.type==="icon_array"){const stack=baseStack(current(),face),tpl=template(current()),w=tpl?.canvas_width || 300,h=tpl?.canvas_height || 420;ctx().buildIconArrayFields(fields,draft,"dga_element_array",()=>{if(!ready)return;ctx().readIconArrayFields(draft,"dga_element_array");commit();},{stack,groupBounds:members=>{if(!members.length)return null;const boxes=members.map(({layer})=>layerRect(layer,w,h)),x=Math.min(...boxes.map(b=>b.x)),y=Math.min(...boxes.map(b=>b.y));return {x,y,w:Math.max(...boxes.map(b=>b.x+b.w))-x,h:Math.max(...boxes.map(b=>b.y+b.h))-y};}});}ready=true;}    //=========This code for "Plain-English AI Role field on custom element layers"=========
    const aiWrap=document.createElement("label");
    aiWrap.style.gridColumn="1/-1";
    aiWrap.textContent="AI Role / Behavior (Plain English)";
    const aiInput=document.createElement("textarea");
    aiInput.id="dga_element_layer_ai_description";
    aiInput.rows=2;
    aiInput.style.cssText="min-height:46px;resize:vertical";
    aiInput.placeholder="Describe what this element-specific layer does in gameplay...";
    aiInput.value=layer.ai_description || "";
    aiInput.oninput=()=>{const desc=aiInput.value.trim();if(desc)layer.ai_description=desc;else delete layer.ai_description;setCustom(face,custom());refreshStatus();};
    aiWrap.appendChild(aiInput);
    editor.appendChild(aiWrap);
    //=========This code for "Plain-English AI Role field on custom element layers"=========
    const advanced=document.createElement("textarea"),apply=button("Apply layer JSON",()=>{try{const parsed=JSON.parse(advanced.value);if(!parsed || Array.isArray(parsed) || typeof parsed!=="object")throw Error("Expected an object");Object.keys(layer).forEach(key=>delete layer[key]);Object.assign(layer,parsed);setCustom(face,custom());renderAll();}catch(error){status.textContent="Layer JSON: "+error.message;}});advanced.value=JSON.stringify(layer,null,2);editor.append(advanced,apply);}
  //=========This code for "Shared dialogs for custom element layers"=========
  //=========This code for "Select new custom layers"=========
  function addLayer(type){const element=current();if(!element)return;const own=custom().slice(),base=baseStack(element,face),used=new Set([...own,...(base.layers || [])].map(layer=>layer.element_id)),prefix=type==="image"?"image":type;let n=1;while(used.has(prefix+"_"+n))n++;const layer={type,element_id:prefix+"_"+n,x:20,y:20,width:100,height:100,opacity:1,insert_after_template_index:(base.layers || []).length-1};if(type==="image"){layer.source="static_url";layer.url="";}if(type==="text"){layer.zone_key=layer.element_id;layer.source="static_text";layer.y=50;layer.font_size=24;layer.color="#ffffff";layer.text_en="Text";layer.text_ar="نص";}if(type==="icon_array"){Object.assign(layer,{arrangement:"linear",anchor_align:"start",width:44,height:44,spacing_x:46,spacing_y:0,default_icon:"icon",preview_count:3});element.payload_data=element.payload_data || {};if(element.payload_data[layer.element_id]===undefined){element.payload_data[layer.element_id]=3;try{const extra=JSON.parse($("dga_forger_el_extra").value || "{}");extra[layer.element_id]=3;$("dga_forger_el_extra").value=JSON.stringify(extra,null,2);}catch(_){}}}if(type==="pattern")Object.assign(layer,{shape:"rounded_rect",fill_color:"#1e293b",border_radius:12});if(type==="light" || type==="weather"){const list=type==="light"?window.DGA_FXEngine?.getLightPresets?.():window.DGA_FXEngine?.getWeatherPresets?.();layer.preset=list?.[0]?.id || "";}own.push(layer);selectedTemplateId=null;selectedTemplateLayer=null;selectedLayer=layer;setCustom(face,own);renderAll();}
  //=========This code for "Select new custom layers"=========
  //=========This code for "Refresh element socket list"=========
  //=========This code for "Render per-element interactive widget panel"=========
  function renderWidgetPanel(){
    const panel=$("dga_element_widget_panel"),el=current();
    if(!panel)return;
    const tpl=template(el);
    const wType=el?.payload_data?.widget_type || (["button","dropdown","toggle","counter"].includes(el?.element_category)?el.element_category:"") || tpl?.layer_stack_config?.widget_type || "";
    const visible=Boolean(el && wType && ctx().forgerWidgets?.renderElementWidgetEditor);
    panel.classList.toggle("dga_hidden",!visible);
    if(!visible){panel.replaceChildren();return;}
    el.payload_data=el.payload_data || {};
    if(!el.payload_data.widget_type)el.payload_data.widget_type=wType;
    ctx().forgerWidgets.renderElementWidgetEditor(panel,tpl,el.payload_data,()=>{
      syncExtra();
      renderCanvas();
      refreshStatus();
    });
  }
  //=========This code for "Render per-element interactive widget panel"=========
  //=========This code for "Draw Bag contents and draw mode editor in Element Studio"=========
  function renderBagPanel(){const panel=$("dga_element_draw_bag_panel"),el=current();if(!panel)return;const visible=isDrawBagRow(el);panel.classList.toggle("dga_hidden",!visible);if(!visible)return;const payload=el.payload_data||{};$("dga_element_bag_items").value=Array.isArray(payload.bag_items)?payload.bag_items.join(", "):"";$("dga_element_bag_mode").value=payload.draw_mode || "random_without_replacement";$("dga_element_bag_refill").checked=!!payload.auto_refill_on_empty;}
  //=========This code for "Draw Bag contents and draw mode editor in Element Studio"=========
  function renderAll(){renderWidgetPanel();renderBagPanel();
//=========This code for "Sync Animate-on-Table toggle on element selection changes"=========
syncElementAnimateToggle();
//=========This code for "Sync Animate-on-Table toggle on element selection changes"=========
renderCanvas();renderHits();renderStack();renderEditor();renderSocketsList();renderBrowser();refreshStatus();}
  //=========This code for "Refresh element socket list"=========
  //=========This code for "Restore selected element after saving"=========
  async function save(){if(!current())return;const id=current().element_id,game=ctx().state.game,scrollTop=browser.scrollTop;try{syncExtra();const row=ctx().elementPayload();if(current().version_hash!==undefined)row.version_hash=current().version_hash;if(row.element_id!==id)throw new Error("Element identity changed; select the element again.");const saveButton=$("dga_element_save");saveButton.disabled=true;const scope=$("dga_forger_element_view");scope.inert=true;try{await ctx().upsertRows("dga_game_elements","element_id",[row],true);window.DGA_CardRenderer.clearCache();if(ctx().state.game===game){const refreshed=ctx().state.elements.find(item=>item.element_id===id);if(refreshed)selectElement(refreshed,true);browser.scrollTop=scrollTop;}}finally{scope.inert=false;saveButton.disabled=false;}}catch(error){ctx().handleError(error);refreshStatus();}}
  //=========This code for "Restore selected element after saving"=========
  function dock(title,nodes){const box=document.createElement("section"),head=document.createElement("div"),toggle=button("▸",()=>{}),name=document.createElement("strong"),pin=button("📌",()=>{}),body=document.createElement("div");box.className="dga_forger_dock";box.dataset.open="false";box.dataset.pinned="false";head.className="dga_forger_dock_head";body.className="dga_forger_dock_body";name.textContent=title;head.append(toggle,name,pin);body.append(...nodes);box.append(head,body);let timer;const show=()=>{const open=box.dataset.open==="true";body.inert=!open;body.setAttribute("aria-hidden",String(!open));toggle.textContent=open?"▾":"▸";toggle.setAttribute("aria-expanded",String(open));pin.classList.toggle("dga_forger_pin_active",box.dataset.pinned==="true");};head.addEventListener("click",e=>{if(e.target===pin)return;clearTimeout(timer);if(e.detail>1)return;timer=setTimeout(()=>{if(box.dataset.open==="true"){box.dataset.open="false";box.dataset.pinned="false";}else box.dataset.open="true";show();},220);});head.addEventListener("dblclick",e=>{if(e.target===pin)return;clearTimeout(timer);box.dataset.open="true";box.dataset.pinned="true";show();});pin.onclick=()=>{box.dataset.pinned=String(box.dataset.pinned!=="true");if(box.dataset.pinned==="true")box.dataset.open="true";show();};show();return box;}
  //=========This code for "Initialize element grid controls"=========
  //=========This code for "HUD Panel filter and Action Button sockets in Element Studio"=========
  function init(){const view=$("dga_forger_element_view");if(!view || $("dga_element_studio"))return;const importer=$("dga_forger_el_json").closest("label"),importActions=$("dga_forger_el_fill").parentElement,report=$("dga_forger_el_import_status"),manual=$("dga_forger_el_id").closest(".dga_forger_grid"),manualActions=$("dga_forger_el_save").parentElement,search=$("dga_forger_el_search").closest("label"),list=$("dga_forger_element_list"),docks=document.createElement("div");docks.className="dga_element_studio_docks";docks.append(dock("📥 Batch JSON Importer",[importer,importActions,report]),dock("✍️ Manual Component Editor",[manual,manualActions]),dock("📚 Saved Elements List",[search,list]));view.prepend(docks);root=document.createElement("section");root.id="dga_element_studio";root.className="dga_element_studio";root.innerHTML='<div class="dga_element_browser"><strong>Game Elements</strong><div class="dga_element_toolbar"><label>Category <select id="dga_element_filter"><option value="all">All</option><option value="card">Cards</option><option value="token">Tokens</option><option value="draw_bag">Draw Bags</option><option value="tile">Tiles</option><option value="playmat">Playmats</option><option value="board">Boards</option><option value="hud_panel">HUD Panels</option><option value="button">Action Buttons</option><option value="dropdown">Dropdowns</option><option value="toggle">Toggles</option><option value="counter">Counters</option><option value="other">Other</option></select></label><label>Subtype <select id="dga_element_subtype_filter"><option value="all">All</option></select></label><label>View <select id="dga_element_view_mode"><option value="list">Text List</option><option value="thumb">Thumbnails</option></select></label></div><div style="display:flex;align-items:center;gap:6px;width:100%;"><label style="display:inline-flex;align-items:center;gap:4px;margin:0;white-space:nowrap;font-size:11.5px;color:#cbd5e1;cursor:pointer;" title="Select or deselect all currently visible/filtered elements"><input id="dga_element_select_all" type="checkbox"> All</label><input id="dga_element_search" placeholder="Search elements" aria-label="Search elements" style="flex:1;min-width:0;"></div><div id="dga_element_browser_list" class="dga_element_browser_list"></div></div><div class="dga_element_splitter" role="separator" aria-orientation="vertical" tabindex="0"></div><div class="dga_element_viewer"><div class="dga_element_toolbar"><label>Face <select id="dga_element_face"><option value="front">Front</option><option value="back">Back</option></select></label><label>Language <select id="dga_element_lang"><option value="en">EN</option><option value="ar">AR</option></select></label><label><input id="dga_element_live" type="checkbox"> Live FX</label><button type="button" id="dga_element_hd">✨ Test HD Inspect</button><button type="button" id="dga_element_download" disabled>📥 Download PNG</button><button type="button" id="dga_element_save">💾 Save Element Edits</button><span id="dga_element_status" role="status"></span></div><div id="dga_element_canvas_wrap" class="dga_element_canvas_wrap"><canvas id="dga_element_canvas" width="300" height="420"></canvas></div><div id="dga_element_add" class="dga_element_toolbar"></div><strong>Ordered Layers</strong><div id="dga_element_stack"></div><strong>Element Properties</strong><div id="dga_element_properties" class="dga_element_properties"></div></div>';view.appendChild(root);browser=$("dga_element_browser_list");canvas=$("dga_element_canvas");stage=$("dga_element_canvas_wrap");stackList=$("dga_element_stack");editor=$("dga_element_properties");status=$("dga_element_status");setupSocketUI();setupGrid();compactGridControls();arrangeViewer();
//=========This code for "Place layer properties beneath element save status"=========
const controls=root.querySelector(".dga_element_preview_controls"),layout=root.querySelector(".dga_element_preview_layout"),propertyHeading=editor.previousElementSibling;propertyHeading.textContent="Layer Properties";propertyHeading.className="dga_element_properties_heading";controls.append(propertyHeading,editor);controls.style.cssText="flex:1 1 215px;min-width:0;max-width:260px;display:flex;flex-direction:column;gap:10px";layout.style.flexWrap="wrap";stage.parentElement.style.flex="1 1 200px";
//=========This code for "Place layer properties beneath element save status"=========
//=========This code for "Initialize Element Studio Animate-on-Table toggle and browser filters"=========
setupElementAnimateToggle();["dga_element_filter","dga_element_subtype_filter","dga_element_view_mode","dga_element_search"].forEach(id=>$(id)?.addEventListener("input",renderBrowser));
//=========This code for "Selected element name and filtered keyboard navigation"=========
const currentName=document.createElement("strong");currentName.id="dga_element_current_name";currentName.style.cssText="overflow-wrap:anywhere;color:#e2e8f0;font-size:13px";$("dga_element_face").closest("label").before(currentName);
browser.addEventListener("click",event=>{if(event.target.closest("input"))return;if(event.target.closest(".dga_element_browser_item"))browser.querySelector(".dga_element_browser_item.active")?.focus({preventScroll:true});});
browser.addEventListener("keydown",event=>{if(!["ArrowUp","ArrowDown"].includes(event.key) || !event.target.closest(".dga_element_browser_item") || event.target.closest("input"))return;const rows=getVisibleFilteredRows(),index=rows.findIndex(row=>row.element_id===current()?.element_id),next=index+(event.key==="ArrowDown"?1:-1);if(index<0 || next<0 || next>=rows.length)return;event.preventDefault();selectElement(rows[next]);const active=browser.querySelector(".dga_element_browser_item.active");active?.focus({preventScroll:true});active?.scrollIntoView({block:"nearest"});});
//=========This code for "Selected element name and filtered keyboard navigation"=========
//=========This code for "Select All visible/filtered elements checkbox handler"=========
$("dga_element_select_all")?.addEventListener("change",e=>{
  const checked=Boolean(e.target.checked);
  getVisibleFilteredRows().forEach(row=>{
    if(checked)selectedElementIds.add(row.element_id);
    else selectedElementIds.delete(row.element_id);
  });
  renderBrowser();
});
//=========This code for "Select All visible/filtered elements checkbox handler"=========
//=========This code for "Initialize Element Studio Animate-on-Table toggle and browser filters"=========
$("dga_element_face").onchange=e=>{face=e.target.value;selectedLayer=null;selectedTemplateId=null;selectedTemplateLayer=null;renderAll();};$("dga_element_lang").onchange=e=>{lang=e.target.value;renderAll();};$("dga_element_hd").onclick=()=>{if(current())window.DGA_CardRenderer.openCardInspectModal(current(),template(current()),null,{face,lang});};$("dga_element_download").onclick=downloadSingleElement;$("dga_element_save").onclick=save;const add=$("dga_element_add");[["+ 🖼️ Image","image"],["+ 🔤 Text Zone","text"],["+ 🔢 Icon Array","icon_array"],["+ 🎨 Pattern / Shape","pattern"]].forEach(([label,type])=>add.appendChild(button(label,()=>addLayer(type))));const fx=document.createElement("details"),summary=document.createElement("summary");summary.textContent="+ ✨ Animation";fx.append(summary,button("🌦️ Weather",()=>{fx.open=false;addLayer("weather");}),button("⚡ Light",()=>{fx.open=false;addLayer("light");}));add.appendChild(fx);const splitter=root.querySelector(".dga_element_splitter");splitter.onpointerdown=e=>{if(e.button!==0)return;splitter.setPointerCapture(e.pointerId);const move=event=>{const r=root.getBoundingClientRect();root.style.setProperty("--element-browser",Math.max(25,Math.min(65,(event.clientX-r.left)/r.width*100))+"%");};const stop=()=>{splitter.removeEventListener("pointermove",move);splitter.removeEventListener("pointerup",stop);};splitter.addEventListener("pointermove",move);splitter.addEventListener("pointerup",stop);};$("dga_element_live").onchange=()=>{cancelAnimationFrame(frame);if(!$("dga_element_live").checked){renderCanvas();return;}frameStart=performance.now();const tick=()=>{if(!$("dga_element_live")?.checked || !root.isConnected)return;if(!view.classList.contains("dga_hidden") && current())renderCanvas();frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);};//=========This code for "Auto-sync element category when selecting a widget or component template"=========
$("dga_forger_el_template")?.addEventListener("change",()=>{
  const tplId=$("dga_forger_el_template")?.value;
  const tpl=(ctx().state.templates || []).find(t=>t.template_id===tplId);
  if(!tpl)return;
  const wType=tpl.layer_stack_config?.widget_type || "";
  const hint=(tpl.template_id || "")+" "+(tpl.card_type_name || "");
  const inferred=wType || (/hud/i.test(hint)?"hud_panel":/draw[_\s-]?bag/i.test(hint)?"draw_bag":/token/i.test(hint)?"token":/tile/i.test(hint)?"tile":/playmat/i.test(hint)?"playmat":/board/i.test(hint)?"board":"");
  const catEl=$("dga_forger_el_category"),subEl=$("dga_forger_el_subtype");
  if(inferred && catEl && (catEl.value==="card" || catEl.dataset.dgaAutoCat==="1")){
    catEl.value=inferred;
    catEl.dataset.dgaAutoCat="1";
    if(subEl && (!subEl.value || subEl.value==="card" || subEl.dataset.dgaAutoSub==="1")){
      subEl.value=inferred;
      subEl.dataset.dgaAutoSub="1";
    }
  }
  if(current()){
    current().template_id=tplId || null;
    if(inferred)current().element_category=inferred;
    if(wType){
      current().payload_data=current().payload_data || {};
      current().payload_data.widget_type=wType;
      if(!current().payload_data.widget_config)current().payload_data.widget_config=copy(tpl.layer_stack_config?.widget_config || {});
      syncExtra();
    }
    renderAll();
  }
});
$("dga_forger_el_category")?.addEventListener("change",()=>{delete $("dga_forger_el_category").dataset.dgaAutoCat;renderWidgetPanel();renderHits();});
view.addEventListener("input",event=>{if(!manual.contains(event.target) || !current())return;try{const row=ctx().elementPayload(),prior=current().payload_data?.custom_layers;if(event.target.id!=="dga_forger_el_extra" && prior!==undefined)row.payload_data.custom_layers=prior;else if(event.target.id==="dga_forger_el_extra"){selectedLayer=null;selectedTemplateId=null;selectedTemplateLayer=null;}Object.assign(current(),row);renderCanvas();renderHits();renderStack();renderSocketsList();renderWidgetPanel();renderBagPanel();if(!selectedLayer)renderEditor();}catch(_){}refreshStatus();});renderBrowser();refreshStatus();}
//=========This code for "Auto-sync element category when selecting a widget or component template"=========
  //=========This code for "Initialize element grid controls"=========
  //=========This code for "HUD Panel filter and Action Button sockets in Element Studio"=========
  return {init,renderBrowser,selectElement};
};
//=========This code for "Element scoped component studio"=========
