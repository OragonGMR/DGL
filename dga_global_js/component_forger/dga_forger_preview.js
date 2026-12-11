"use strict";
//=========This code for "Reusable preview grid and snapping helpers"=========
window.DGA_ForgerGridHelper = (()=>{
  let nextPattern=0;
  // renderGridOverlay(svg, width, height, grid) operates on an SVG owned by the caller.
  function renderGridOverlay(svg,width,height,grid){if(!svg)return;svg.style.display=grid?.enabled?"":"none";if(!grid?.enabled)return;const ns="http://www.w3.org/2000/svg",size=Number(grid.size)||20,w=Math.max(1,Number(width)||1),h=Math.max(1,Number(height)||1),id=svg.getAttribute("data-dga-grid-pattern") || "dga_forger_grid_pattern_"+(++nextPattern);svg.setAttribute("data-dga-grid-pattern",id);svg.setAttribute("viewBox",`0 0 ${w} ${h}`);svg.replaceChildren();const defs=document.createElementNS(ns,"defs"),pattern=document.createElementNS(ns,"pattern"),path=document.createElementNS(ns,"path"),rect=document.createElementNS(ns,"rect");pattern.id=id;pattern.setAttribute("patternUnits","userSpaceOnUse");pattern.setAttribute("width",size);pattern.setAttribute("height",size);path.setAttribute("d",`M ${size} 0 L 0 0 0 ${size}`);path.setAttribute("fill","none");path.setAttribute("stroke","rgba(56,189,248,0.25)");path.setAttribute("stroke-width","1");path.setAttribute("vector-effect","non-scaling-stroke");pattern.appendChild(path);defs.appendChild(pattern);rect.setAttribute("width",w);rect.setAttribute("height",h);rect.setAttribute("fill",`url(#${id})`);svg.append(defs,rect);}
  // snapPoint(point, grid) snaps grid lines; snapRect(rect, grid, direction) snaps edges or the selected anchor.
  function snapPoint(point,grid){const size=Number(grid?.size);if(!grid?.snap || !(size>0))return {...point};return {...point,x:Math.round(point.x/size)*size,y:Math.round(point.y/size)*size};}
  function snapRect(rect,grid,direction){const size=Number(grid?.size);if(!grid?.snap || !(size>0))return {...rect};let {x,y,w,h}=rect;if(!direction){const center=grid.anchor==="center",anchor=snapPoint({x:x+(center?w/2:0),y:y+(center?h/2:0)},grid);return {...rect,x:anchor.x-(center?w/2:0),y:anchor.y-(center?h/2:0)};}let l=x,r=x+w,top=y,bottom=y+h;const snap=n=>Math.round(n/size)*size;if(direction.includes("w"))l=Math.min(r-1,snap(l));if(direction.includes("e"))r=Math.max(l+1,snap(r));if(direction.includes("n"))top=Math.min(bottom-1,snap(top));if(direction.includes("s"))bottom=Math.max(top+1,snap(bottom));return {...rect,x:l,y:top,w:r-l,h:bottom-top};}
  return {renderGridOverlay,snapPoint,snapRect};
})();
//=========This code for "Reusable preview grid and snapping helpers"=========
window.DGA_ForgerPreview = function ({ state, $, value, previewCard, previewTemplate, DGA_STANDARD_TEST_EMBLEM_URL, layerBounds, selectLayer, renderLayerLists, updateLayerSelection, duplicateSelection, selectedItems, clone, recordHistory, syncProperties, refreshSelectionOutlines, openInspector, openRadialMenu, unionBounds, applyBounds, refreshSelectedInspector }) {
  //=========This code for "Share socket edit history with the dock"=========
  state.dgaSocketHistory = { clone, recordHistory };
  //=========This code for "Share socket edit history with the dock"=========
  //=========This code for "Preview grid rendering and gesture snapping"=========
  //=========This code for "Use shared grid overlay"=========
  function drawGrid(t){window.DGA_ForgerGridHelper.renderGridOverlay($("dga_forger_grid_overlay"),t.canvas_width,t.canvas_height,state.previewGrid);}
  //=========This code for "Use shared grid overlay"=========
  function snapDrag(box,dx,dy,shift){
    //=========This code for "Use shared point snapping during drag"=========
    const grid=state.previewGrid;if(!grid?.snap || !box)return {dx,dy};const center=grid.anchor==="center",x=box.x+(center?box.w/2:0),y=box.y+(center?box.h/2:0),point=window.DGA_ForgerGridHelper.snapPoint({x:x+dx,y:y+dy},grid);
    const horizontal=shift && dy===0;if(!shift || horizontal)dx=point.x-x;if(!shift || !horizontal)dy=point.y-y;return {dx,dy};
    //=========This code for "Use shared point snapping during drag"=========
  }
  function dragBounds(items){return items.length===1 && items[0].layer.type==="light"?layerBounds(items[0].layer):unionBounds(items);}
  function snapEdges(l,r,top,bottom,direction){
    //=========This code for "Use shared edge snapping during resize"=========
    const rect=window.DGA_ForgerGridHelper.snapRect({x:l,y:top,w:r-l,h:bottom-top},state.previewGrid,direction);return {l:rect.x,r:rect.x+rect.w,top:rect.y,bottom:rect.y+rect.h};
    //=========This code for "Use shared edge snapping during resize"=========
  }
  //=========This code for "Preview grid rendering and gesture snapping"=========
  //=========This code for "Selection-only preview overlay refresh"=========
  function drawPreview(selectionOnly=false) {
    const canvas=$("dga_forger_canvas"), wrap=$("dga_forger_preview"), renderer=window.DGA_CardRenderer; if (!canvas || !renderer || !state.template) return;
    const t=state.template, face=value("dga_forger_preview_face") || "front", lang=value("dga_forger_preview_lang") || "en";
    //=========This code for "Live Z-ordered effects in the forger preview"=========
    if(!selectionOnly)cancelAnimationFrame(state.fxPreviewFrame);
    const faceStack=face==="back" && t.layer_stack_config.back_template && !t.layer_stack_config.back_template.mirror_front?t.layer_stack_config.back_template:t.layer_stack_config;
    const live=!!$("dga_forger_live_fx")?.checked && (face!=="back" || !!t.layer_stack_config.back_template) && (faceStack.layers || []).some((layer)=>layer.type==="weather" || layer.type==="light");
    const started=performance.now();let liveTime=0;
    //=========This code for "Live Z-ordered effects in the forger preview"=========
    //=========This code for "Subtle dashed boundary guide for transparent card faces"=========
    if(!selectionOnly){canvas.width=t.canvas_width; canvas.height=t.canvas_height;canvas.style.outline="1px dashed rgba(148, 163, 184, 0.45)";canvas.style.outlineOffset="-1px";}
    //=========This code for "Subtle dashed boundary guide for transparent card faces"=========
    //=========This code for "Refresh non-destructive preview grid"=========
    if(!selectionOnly)drawGrid(t);
    //=========This code for "Refresh non-destructive preview grid"=========
    //=========This code for "Render current preview without interrupting gestures"=========
    //=========This code for "Render icon arrays in template preview"=========
    //=========This code for "Refresh preview and reveal selected properties"=========
    //=========This code for "Direct canvas preview rendering without PNG round-trip lag"=========
    const paint=()=>{renderer.renderCardToDataURL(previewCard(),previewTemplate(),{resolution:"hd",lang,forceRefresh:true,isPreview:true,previewIconUrl:DGA_STANDARD_TEST_EMBLEM_URL,targetCanvas:canvas,fxTime:live?liveTime:undefined,onImageLoad:()=>{if(!state.gestureActive)schedulePreviewDraw();}},face);};
    //=========This code for "Direct canvas preview rendering without PNG round-trip lag"=========
    //=========This code for "Refresh preview and reveal selected properties"=========
    //=========This code for "Render icon arrays in template preview"=========
    if(!selectionOnly)paint();
    //=========This code for "Animate live preview only while visible"=========
    if(live && !selectionOnly){const tick=(now)=>{if(!canvas.isConnected || $("dga_dev_studio_modal")?.classList.contains("dga_hidden") || $("dga_dev_tab_card_creator")?.classList.contains("dga_hidden") || $("dga_forger_template_view")?.classList.contains("dga_hidden"))return;liveTime=(now-started)/1000;paint();state.fxPreviewFrame=requestAnimationFrame(tick);};state.fxPreviewFrame=requestAnimationFrame(tick);}
    //=========This code for "Animate live preview only while visible"=========
    //=========This code for "Render current preview without interrupting gestures"=========
    //=========This code for "Replace prior preview selection handles"=========
    //=========This code for "Clear socket and widget preview overlays"=========
    wrap.querySelectorAll(".dga_forger_hit, .dga_forger_reticle, .dga_forger_group, .dga_forger_socket_hit, .dga_forger_widget_preview_overlay").forEach((el)=>el.remove());
    //=========This code for "Clear socket and widget preview overlays"=========
    //=========This code for "Replace prior preview selection handles"=========
    const activeStack=face === "back" && t.layer_stack_config.back_template && !t.layer_stack_config.back_template.mirror_front ? t.layer_stack_config.back_template : t.layer_stack_config;
    if (face!==state.face || (face==="back" && !t.layer_stack_config.back_template)) return;
    //=========This code for "Render interactive widget preview overlay on Blueprint canvas"=========
    const widgetType = t.layer_stack_config?.widget_type;
    if (face === "front" && widgetType && ["button", "dropdown", "toggle", "counter"].includes(widgetType)) {
      const cfg = t.layer_stack_config.widget_config || {};
      const wOverlay = document.createElement("div");
      wOverlay.className = "dga_forger_widget_preview_overlay";
      wOverlay.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:1;display:flex;align-items:center;justify-content:center;padding:6px 10px;box-sizing:border-box;color:#f8fafc;font-weight:700;font-size:13px;text-shadow:0 1px 2px rgba(0,0,0,0.65);";
      if (widgetType === "button") {
        const lbl = lang === "ar" ? (cfg.label_ar || cfg.label_en) : (cfg.label_en || cfg.label_ar);
        if (lbl) wOverlay.textContent = lbl;
      } else if (widgetType === "dropdown") {
        const opts = Array.isArray(cfg.options) ? cfg.options : [];
        const active = opts.find(o => o.value === cfg.default_value) || opts[0];
        const lbl = active ? (lang === "ar" ? (active.label_ar || active.label_en) : (active.label_en || active.label_ar)) : (lang === "ar" ? (cfg.placeholder_ar || "اختر...") : (cfg.placeholder_en || "Select..."));
        wOverlay.style.justifyContent = "space-between";
        wOverlay.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${lbl}</span><span style="opacity:0.85;margin-inline-start:6px;">▾</span>`;
      } else if (widgetType === "toggle") {
        const on = Boolean(cfg.default_checked);
        const badge = on ? (lang === "ar" ? (cfg.on_label_ar || "تشغيل") : (cfg.on_label_en || "ON")) : (lang === "ar" ? (cfg.off_label_ar || "إيقاف") : (cfg.off_label_en || "OFF"));
        const trackBg = on ? (cfg.active_color || "#10b981") : "#334155";
        wOverlay.style.gap = "8px";
        wOverlay.innerHTML = `<span style="display:inline-flex;align-items:center;width:36px;height:20px;border-radius:999px;background:${trackBg};padding:2px;box-sizing:border-box;"><span style="width:16px;height:16px;border-radius:50%;background:#fff;transform:${on ? "translateX(16px)" : "translateX(0)"};"></span></span><span>${badge}</span>`;
      } else if (widgetType === "counter") {
        const val = cfg.default_value ?? 0;
        const pre = lang === "ar" ? (cfg.prefix_ar || cfg.prefix_en || "") : (cfg.prefix_en || cfg.prefix_ar || "");
        const suf = lang === "ar" ? (cfg.suffix_ar || cfg.suffix_en || "") : (cfg.suffix_en || cfg.suffix_ar || "");
        wOverlay.style.justifyContent = "space-between";
        wOverlay.innerHTML = `<span style="width:24px;height:24px;border-radius:4px;background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.25);display:inline-flex;align-items:center;justify-content:center;">−</span><span>${pre}${val}${suf}</span><span style="width:24px;height:24px;border-radius:4px;background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.25);display:inline-flex;align-items:center;justify-content:center;">+</span>`;
      }
      wrap.appendChild(wOverlay);
    }
    //=========This code for "Render interactive widget preview overlay on Blueprint canvas"=========
    //=========This code for "Synchronize socket geometry after layer gestures"=========
    if(!state.gestureActive && activeStack.layers?.some(layer=>layer?.type==="socket")) window.DGA_ForgerTemplates({state,clone,defaultStack:()=>({})}).syncStackZones(activeStack);
    //=========This code for "Synchronize socket geometry after layer gestures"=========
    const makeHit=(item,type,key)=>{
      const el=document.createElement("div"); el.className="dga_forger_hit"; el.tabIndex=0; el.title="Drag or double-click to inspect";
      //=========This code for "Render socket and styled action button guides in preview"=========
      const showIds=Boolean(state.showElementIds);
      if(type==="layer" && item.type==="socket"){
        const badge=document.createElement("span");badge.style.cssText="position:absolute;top:0;left:0;background:#0f172a;color:#fff;font:11px sans-serif;padding:2px 4px;white-space:nowrap;pointer-events:none";
        if(item.socket_kind==="button"){el.style.background=item.bg_color || "#1e3a8a";el.style.border="2px solid "+(item.border_color || "#38bdf8");el.style.borderRadius=(Number.isFinite(Number(item.border_radius))?Number(item.border_radius):8)+"px";el.style.display="flex";el.style.alignItems="center";el.style.justifyContent="center";const label=document.createElement("span");label.textContent=lang==="ar"?(item.label_ar || item.label_en || "Button"):(item.label_en || item.label_ar || "Button");label.style.color=item.text_color || "#ffffff";label.style.fontWeight="600";label.style.fontSize=Math.max(10,Math.round((Number(item.font_size)||14)*((wrap.clientWidth || 380)/Math.max(1,t.canvas_width))))+"px";label.style.pointerEvents="none";el.appendChild(label);badge.textContent="🔘 "+(item.element_id || "button");}
        else{const color=item.socket_kind==="token_station"?"#f59e0b":item.socket_kind==="snap_connector"?"#a855f7":"#38bdf8";el.style.border="2px dashed "+color;el.style.background="rgba(56,189,248,0.10)";badge.textContent="🔌 "+(item.element_id || "slot")+" ("+(item.accepts || "card")+")";}
        if(showIds)el.appendChild(badge);
      }else if(showIds){
        const badge=document.createElement("span");
        badge.style.cssText="position:absolute;top:0;left:0;background:rgba(15,23,42,0.9);color:#e2e8f0;border:1px solid rgba(56,189,248,0.55);border-radius:0 0 4px 0;font:10px sans-serif;padding:1px 4px;white-space:nowrap;pointer-events:none;z-index:2";
        const icon=type==="zone"?"🔤":item.type==="pattern"?"🎨":item.type==="icon_array"?"🔢":"🖼️";
        const idLabel=type==="zone"?(item.element_id || item.zone_key || "text"):(item.element_id || item.type || "layer");
        badge.textContent=icon+" "+idLabel;
        el.appendChild(badge);
      }
      //=========This code for "Render socket and styled action button guides in preview"=========
      //=========This code for "Aligned rotated drag outlines and axis-constrained history"=========
      //=========This code for "Position icon array selection outline"=========
      const pos=()=>{if(type==="zone"){const b=layerBounds(item);el.style.left=b.x/t.canvas_width*100+"%";el.style.top=b.y/t.canvas_height*100+"%";el.style.width=b.w/t.canvas_width*100+"%";el.style.height=b.h/t.canvas_height*100+"%";el.style.transform="rotate("+(Number(item.rotation)||0)+"deg)";el.style.transformOrigin=((Number(item.x)||0)-b.x)/b.w*100+"% "+((Number(item.y)||0)-b.y)/b.h*100+"%";return;}if((!item.type || item.type==="image") && (item.bg_color || Number(item.border_width)>0 && item.border_color)){const b=layerBounds(item);el.style.left=b.x/t.canvas_width*100+"%";el.style.top=b.y/t.canvas_height*100+"%";el.style.width=b.w/t.canvas_width*100+"%";el.style.height=b.h/t.canvas_height*100+"%";el.style.transform="rotate("+(Number(item.rotation)||0)+"deg)";el.style.transformOrigin="center";return;}if(item.type==="icon_array"){const b=layerBounds(item);el.style.left=b.x/t.canvas_width*100+"%";el.style.top=b.y/t.canvas_height*100+"%";el.style.width=b.w/t.canvas_width*100+"%";el.style.height=b.h/t.canvas_height*100+"%";el.style.transform="";return;}const width=(type==="zone" && item.box_width) || item.width || (type==="layer"?t.canvas_width:120),size=item.font_size || 15,align=item.align || item.text_align || "left";const left=(Number(item.x)||0)-(type==="zone"?(align==="center"?width/2:align==="right"?width:0):0);const top=(Number(item.y)||0)-(type==="zone"?size:0);const height=type==="zone"?Math.max(size*1.45,item.box_height || 0):(item.height || t.canvas_height);el.style.left=(left/t.canvas_width*100)+"%";el.style.top=(top/t.canvas_height*100)+"%";el.style.width=(width/t.canvas_width*100)+"%";el.style.height=(height/t.canvas_height*100)+"%";el.style.transform="rotate("+(Number(item.rotation)||0)+"deg)";el.style.transformOrigin=type==="zone"?((align==="center"?50:align==="right"?100:0)+"% "+(size/height*100)+"%"):"center";}; pos();
      //=========This code for "Position icon array selection outline"=========
      //=========This code for "Select and drag preview overlay"=========
      //=========This code for "Refresh individual outlines during group gestures"=========
      el.dgaPos=pos;
      //=========This code for "Refresh individual outlines during group gestures"=========
      //=========This code for "Prime selection with shift toggle"=========
      //=========This code for "Refresh preview and reveal selected properties"=========
      const select=(event)=>{const index=type==="zone"?activeStack.layers.findIndex((entry)=>entry.type==="text" && entry.zone_key===key):key;selectLayer(index,!!event?.shiftKey);refreshSelectedInspector(true);wrap.querySelectorAll(".dga_forger_hit").forEach((hit)=>{const selected=state.selectedIndices.includes(Number(hit.dataset.layerIndex));hit.classList.toggle("dga_forger_selected",selected);hit.classList.toggle("dga_forger_prime",Number(hit.dataset.layerIndex)===state.primeIndex);hit.querySelectorAll(".dga_forger_handle,.dga_forger_rotate_handle").forEach((handle)=>handle.remove());});if(state.primeIndex===index && state.selectedIndices.length===1)addHandles();updateLayerSelection();};
      //=========This code for "Refresh preview and reveal selected properties"=========
      //=========This code for "Mark grouped preview outlines"=========
      if(item.group_id)el.classList.add("dga_forger_grouped");el.dataset.layerIndex=String(type==="zone"?activeStack.layers.findIndex((entry)=>entry.type==="text" && entry.zone_key===key):key);
      //=========This code for "Mark grouped preview outlines"=========
      //=========This code for "Prime selection with shift toggle"=========
      //=========This code for "Alt-drag duplicate and live property synchronization"=========
      el.addEventListener("pointerdown",(e)=>{
        if(e.target.closest(".dga_forger_handle,.dga_forger_rotate_handle"))return;const before=clone(state.template);select(e);
        if(e.altKey && state.selectedIndices.length){duplicateSelection();item=activeStack.layers[state.primeIndex];key=item.type==="text"?item.zone_key:state.primeIndex;el.dataset.layerIndex=String(state.primeIndex);refreshSelectedInspector();renderLayerLists();}
        //=========This code for "Grid snapping during preview gestures"=========
        const dragBox=dragBounds(selectedItems()),originals=selectedItems().map(({index,layer})=>({index,layer,x:layer.type==="light"?(layer.pos_x ?? 50)*t.canvas_width/100:(Number(layer.x)||0),y:layer.type==="light"?(layer.pos_y ?? 30)*t.canvas_height/100:(Number(layer.y)||0)}));el.setPointerCapture(e.pointerId);state.gestureActive=true;const startX=e.clientX,startY=e.clientY;
        //=========This code for "Grid snapping during preview gestures"=========
        //=========This code for "Grid snapping during preview gestures"=========
        const move=(ev)=>{if(Math.hypot(ev.clientX-startX,ev.clientY-startY)<1)return;const rect=wrap.getBoundingClientRect();let dx=(ev.clientX-startX)*t.canvas_width/rect.width,dy=(ev.clientY-startY)*t.canvas_height/rect.height;if(ev.shiftKey){if(Math.abs(dx)>=Math.abs(dy))dy=0;else dx=0;}({dx,dy}=snapDrag(dragBox,dx,dy,ev.shiftKey));originals.forEach(({index,layer,x,y})=>{if(layer.type==="light"){layer.pos_x=Math.max(0,Math.min(100,(x+dx)/t.canvas_width*100));layer.pos_y=Math.max(0,Math.min(100,(y+dy)/t.canvas_height*100));}else{layer.x=Math.round(x+dx);layer.y=Math.round(y+dy);}syncProperties(layer.type==="text"?"zone":"layer",layer.type==="text"?layer.zone_key:index,layer);});refreshSelectionOutlines(wrap);paint();};
        //=========This code for "Grid snapping during preview gestures"=========
        //=========This code for "Preserve double-click radial targets"=========
        const finish=(event)=>{el.removeEventListener("pointermove",move);el.removeEventListener("pointerup",finish);el.removeEventListener("pointercancel",finish);state.gestureActive=false;const changed=JSON.stringify(before)!==JSON.stringify(state.template);recordHistory(before);if(changed)drawPreview();else{const last=state.lastSelectionClick,now=Date.now(),index=state.primeIndex;drawPreview(true);if(!event.shiftKey && last && last.index===index && now-last.time<400){state.lastSelectionClick=null;openRadialMenu(event);}else state.lastSelectionClick={index,time:now};}};el.addEventListener("pointermove",move);el.addEventListener("pointerup",finish);el.addEventListener("pointercancel",finish);
        //=========This code for "Preserve double-click radial targets"=========
      });
      //=========This code for "Alt-drag duplicate and live property synchronization"=========
      //=========This code for "Select and drag preview overlay"=========
      //=========This code for "Eight resize handles for selected preview overlay"=========
      function addHandles(){
        //=========This code for "Use properties to resize icon array items"=========
        if(item.type==="icon_array")return;
        //=========This code for "Use properties to resize icon array items"=========
        const handles={nw:[0,0,"nwse-resize"],n:[50,0,"ns-resize"],ne:[100,0,"nesw-resize"],e:[100,50,"ew-resize"],se:[100,100,"nwse-resize"],s:[50,100,"ns-resize"],sw:[0,100,"nesw-resize"],w:[0,50,"ew-resize"]};
        Object.entries(handles).forEach(([direction,info])=>{
          const handle=document.createElement("span");handle.className="dga_forger_handle";handle.dataset.direction=direction;handle.style.left=info[0]+"%";handle.style.top=info[1]+"%";handle.style.cursor=info[2];handle.title="Resize "+direction;
          handle.addEventListener("pointerdown",(event)=>{
            event.preventDefault();event.stopPropagation();handle.setPointerCapture(event.pointerId);state.gestureActive=true;
            const before=clone(state.template),startX=event.clientX,startY=event.clientY,size=Number(item.font_size)||15,align=item.align || item.text_align || "left",factor=type==="zone"?(align==="center"?.5:align==="right"?1:0):0;
            const initialW=(type==="zone" && item.box_width) || item.width || (type==="layer"?t.canvas_width:120),initialH=type==="zone"?Math.max(size*1.45,item.box_height || 0):(item.height || t.canvas_height);
            const ox=Number(item.x)||0,oy=Number(item.y)||0,left=ox-factor*initialW,top=oy-(type==="zone"?size:0),rotation=(Number(item.rotation)||0)*Math.PI/180,cos=Math.cos(rotation),sin=Math.sin(rotation);
            const move=(ev)=>{const rect=wrap.getBoundingClientRect(),worldX=(ev.clientX-startX)*t.canvas_width/rect.width,worldY=(ev.clientY-startY)*t.canvas_height/rect.height;const dx=worldX*cos+worldY*sin,dy=-worldX*sin+worldY*cos;let l=left,r=left+initialW,u=top,b=top+initialH;
              if(direction.includes("w"))l=Math.min(r-1,left+dx);if(direction.includes("e"))r=Math.max(l+1,left+initialW+dx);if(direction.includes("n"))u=Math.min(b-1,top+dy);if(direction.includes("s"))b=Math.max(u+1,top+initialH+dy);
              //=========This code for "Grid snapping during preview gestures"=========
              ({l,r,top:u,bottom:b}=snapEdges(l,r,u,b,direction));
              //=========This code for "Grid snapping during preview gestures"=========
              //=========This code for "Symmetric single-layer resize with Alt"=========
              if(ev.altKey){if(direction.includes("w"))r=2*left+initialW-l;if(direction.includes("e"))l=2*left+initialW-r;if(direction.includes("n"))b=2*top+initialH-u;if(direction.includes("s"))u=2*top+initialH-b;}
              //=========This code for "Symmetric single-layer resize with Alt"=========
              const minH=type==="zone"?size*1.45:1;
              if(ev.shiftKey){const aspect=initialW/initialH;let newW=r-l,newH=b-u;if(direction==="n" || direction==="s")newW=newH*aspect;else if(direction==="e" || direction==="w")newH=newW/aspect;else if(Math.abs(newW/initialW-1)>=Math.abs(newH/initialH-1))newH=newW/aspect;else newW=newH*aspect;if(newH<minH){newH=minH;newW=newH*aspect;}if(direction.includes("w"))l=r-newW;else if(direction.includes("e"))r=l+newW;else{l=left+(initialW-newW)/2;r=l+newW;}if(direction.includes("n"))u=b-newH;else if(direction.includes("s"))b=u+newH;else{u=top+(initialH-newH)/2;b=u+newH;}}
              else if(b-u<minH){if(direction.includes("n"))u=b-minH;else b=u+minH;}
              //=========This code for "Keep the resize center fixed"=========
              if(ev.altKey){const width=Math.max(1,r-l),height=Math.max(minH,b-u);l=left+(initialW-width)/2;r=l+width;u=top+(initialH-height)/2;b=u+height;}
              //=========This code for "Keep the resize center fixed"=========
              const newW=Math.max(1,r-l),newH=Math.max(minH,b-u),pivotX=type==="zone"?ox:ox+initialW/2,pivotY=type==="zone"?oy:oy+initialH/2,anchorX=type==="zone"?l+factor*newW:l+newW/2,anchorY=type==="zone"?u+size:u+newH/2,ax=anchorX-pivotX,ay=anchorY-pivotY;
              item.x=Math.round(pivotX+ax*cos-ay*sin-(type==="zone"?0:newW/2));item.y=Math.round(pivotY+ax*sin+ay*cos-(type==="zone"?0:newH/2));item.width=Math.round(newW);if(type==="zone"){item.box_width=Math.round(newW);item.box_height=Math.round(newH);}else item.height=Math.round(newH);syncProperties(type,key,item);pos();paint();};
            const finish=()=>{handle.removeEventListener("pointermove",move);handle.removeEventListener("pointerup",finish);handle.removeEventListener("pointercancel",finish);state.gestureActive=false;recordHistory(before);drawPreview();};handle.addEventListener("pointermove",move);handle.addEventListener("pointerup",finish);handle.addEventListener("pointercancel",finish);
          });el.appendChild(handle);
        });
        //=========This code for "Prime layer drag rotation handle"=========
        const rotate=document.createElement("button");rotate.type="button";rotate.className="dga_forger_rotate_handle";rotate.textContent="↻";rotate.title="Drag to rotate; hold Shift for 15°";
        rotate.addEventListener("pointerdown",(event)=>{event.preventDefault();event.stopPropagation();const before=clone(state.template),bounds=el.getBoundingClientRect(),cx=bounds.left+bounds.width/2,cy=bounds.top+bounds.height/2,start=Math.atan2(event.clientY-cy,event.clientX-cx),initial=Number(item.rotation)||0;rotate.setPointerCapture(event.pointerId);state.gestureActive=true;const move=(ev)=>{let degrees=initial+(Math.atan2(ev.clientY-cy,ev.clientX-cx)-start)*180/Math.PI;if(ev.shiftKey)degrees=Math.round(degrees/15)*15;item.rotation=Math.round((degrees%360+360)%360);syncProperties(type,key,item);pos();paint();};const finish=()=>{rotate.removeEventListener("pointermove",move);rotate.removeEventListener("pointerup",finish);rotate.removeEventListener("pointercancel",finish);state.gestureActive=false;recordHistory(before);drawPreview();};rotate.addEventListener("pointermove",move);rotate.addEventListener("pointerup",finish);rotate.addEventListener("pointercancel",finish);});el.appendChild(rotate);
        //=========This code for "Prime layer drag rotation handle"=========
      }
      //=========This code for "Render prime and secondary preview outlines"=========
      const layerIndex=Number(el.dataset.layerIndex);if(state.selectedIndices.includes(layerIndex)){el.classList.add("dga_forger_selected");if(layerIndex===state.primeIndex){el.classList.add("dga_forger_prime");if(state.selectedIndices.length>1){const badge=document.createElement("span");badge.className="dga_forger_prime_badge";badge.textContent="PRIME";el.appendChild(badge);}else addHandles();}}
      //=========This code for "Render prime and secondary preview outlines"=========
      //=========This code for "Eight resize handles for selected preview overlay"=========
      //=========This code for "Aligned rotated drag outlines and axis-constrained history"=========
      //=========This code for "Double-click element radial launcher"=========
      //=========This code for "Preserve double-click radial targets"=========
      el.addEventListener("dblclick",(event)=>{event.stopPropagation();clearTimeout(state.selectionRedrawTimer);openRadialMenu(event);}); wrap.appendChild(el);
      //=========This code for "Preserve double-click radial targets"=========
      //=========This code for "Double-click element radial launcher"=========
    };
    //=========This code for "Visible ordered preview overlays and draggable light reticles"=========
    //=========This code for "Hide source group preview hitboxes"=========
    const repeatedGroups=new Set((activeStack.layers || []).filter(layer=>layer?.type==="icon_array" && layer.visible!==false && layer.repeat_mode==="group" && layer.source_group_id).map(layer=>layer.source_group_id));
    (activeStack.layers || []).forEach((layer,i)=>{
      if(!layer || layer.visible===false)return;
      if(layer.group_id && repeatedGroups.has(layer.group_id))return;
    //=========This code for "Hide source group preview hitboxes"=========
      const kind=layer.type==="text"?"text":layer.type==="weather"?"weather":layer.type==="light"?"light":"image";
      if($("dga_forger_filter_"+kind)?.checked===false)return;
      if(kind==="text"){makeHit(layer,"zone",layer.zone_key);return;}
      if(kind==="weather")return;
      if(kind!=="light"){makeHit(layer,"layer",i);return;}
      const reticle=document.createElement("div");reticle.className="dga_forger_reticle";reticle.dataset.layerIndex=String(i);reticle.textContent="⊕";reticle.title="Drag light position; double-click to inspect";
      //=========This code for "Selected light and prime indicators"=========
      if(state.selectedIndices.includes(i)){reticle.style.color=i===state.primeIndex?"#f59e0b":"#38bdf8";reticle.style.outline="2px dashed "+(i===state.primeIndex?"#f59e0b":"#38bdf8");if(i===state.primeIndex && state.selectedIndices.length>1){const badge=document.createElement("span");badge.className="dga_forger_prime_badge";badge.textContent="PRIME";reticle.appendChild(badge);}}
      //=========This code for "Highlight grouped light selections"=========
      if(layer.group_id && state.selectedIndices.includes(i)){reticle.style.color="#22c55e";reticle.style.outline="2px dashed #22c55e";reticle.style.background="rgba(34,197,94,.14)";}
      //=========This code for "Highlight grouped light selections"=========
      //=========This code for "Selected light and prime indicators"=========
      //=========This code for "Light reticle Element ID badge"=========
      if(state.showElementIds){
        const idBadge=document.createElement("span");
        idBadge.style.cssText="position:absolute;left:0;top:100%;margin-top:2px;background:rgba(15,23,42,0.9);color:#e2e8f0;border:1px solid rgba(56,189,248,0.55);border-radius:3px;font:10px sans-serif;padding:1px 4px;white-space:nowrap;pointer-events:none;z-index:2";
        idBadge.textContent="⚡ "+(layer.element_id || "light");
        reticle.appendChild(idBadge);
      }
      //=========This code for "Light reticle Element ID badge"=========
      const position=()=>{reticle.style.left=(layer.pos_x ?? 50)+"%";reticle.style.top=(layer.pos_y ?? 30)+"%";};position();
      //=========This code for "Refresh light reticles during group transforms"=========
      reticle.dgaPos=position;
      //=========This code for "Refresh light reticles during group transforms"=========
      //=========This code for "Double-click light radial launcher"=========
      //=========This code for "Preserve double-click radial targets"=========
      reticle.addEventListener("dblclick",(event)=>{event.stopPropagation();clearTimeout(state.selectionRedrawTimer);openRadialMenu(event);});
      //=========This code for "Preserve double-click radial targets"=========
      //=========This code for "Double-click light radial launcher"=========
      //=========This code for "Grid snapping during preview gestures"=========
      //=========This code for "Refresh preview and reveal selected properties"=========
      //=========This code for "Preserve double-click radial targets"=========
      reticle.addEventListener("pointerdown",(event)=>{const before=clone(state.template);selectLayer(i,event.shiftKey);refreshSelectedInspector(true);if(event.altKey && state.selectedIndices.length){duplicateSelection();refreshSelectedInspector();renderLayerLists();}else updateLayerSelection();const dragBox=dragBounds(selectedItems()),originals=selectedItems().map(({index,layer})=>({index,layer,x:layer.type==="light"?(layer.pos_x ?? 50)*t.canvas_width/100:(Number(layer.x)||0),y:layer.type==="light"?(layer.pos_y ?? 30)*t.canvas_height/100:(Number(layer.y)||0)}));state.gestureActive=true;reticle.setPointerCapture(event.pointerId);const sx=event.clientX,sy=event.clientY;const move=(e)=>{if(Math.hypot(e.clientX-sx,e.clientY-sy)<1)return;const rect=wrap.getBoundingClientRect();let dx=(e.clientX-sx)*t.canvas_width/rect.width,dy=(e.clientY-sy)*t.canvas_height/rect.height;if(e.shiftKey){if(Math.abs(dx)>=Math.abs(dy))dy=0;else dx=0;}({dx,dy}=snapDrag(dragBox,dx,dy,e.shiftKey));originals.forEach(({index,layer,x,y})=>{if(layer.type==="light"){layer.pos_x=Math.max(0,Math.min(100,(x+dx)/t.canvas_width*100));layer.pos_y=Math.max(0,Math.min(100,(y+dy)/t.canvas_height*100));}else{layer.x=Math.round(x+dx);layer.y=Math.round(y+dy);}syncProperties(layer.type==="text"?"zone":"layer",layer.type==="text"?layer.zone_key:index,layer);});refreshSelectionOutlines(wrap);paint();};const finish=(event)=>{reticle.removeEventListener("pointermove",move);reticle.removeEventListener("pointerup",finish);reticle.removeEventListener("pointercancel",finish);state.gestureActive=false;const changed=JSON.stringify(before)!==JSON.stringify(state.template);recordHistory(before);if(changed)drawPreview();else{const last=state.lastSelectionClick,now=Date.now(),index=state.primeIndex;drawPreview(true);if(!event.shiftKey && last && last.index===index && now-last.time<400){state.lastSelectionClick=null;openRadialMenu(event);}else state.lastSelectionClick={index,time:now};}};reticle.addEventListener("pointermove",move);reticle.addEventListener("pointerup",finish);reticle.addEventListener("pointercancel",finish);});wrap.appendChild(reticle);
      //=========This code for "Preserve double-click radial targets"=========
      //=========This code for "Refresh preview and reveal selected properties"=========
      //=========This code for "Grid snapping during preview gestures"=========
    });
    //=========This code for "Collective selection resize and rotation handles"=========
    if(state.selectedIndices.length>1){
      const items=selectedItems(),box=unionBounds(items);
      //=========This code for "Highlight selected group bounds"=========
      if(box){const group=document.createElement("div");group.className="dga_forger_group";group.style.cssText="position:absolute;border:1px dashed #f59e0b;pointer-events:none;z-index:12;";if(items.length && items.every(({layer})=>layer.group_id && layer.group_id===items[0].layer.group_id)){group.style.borderColor="#22c55e";group.style.background="rgba(34,197,94,.14)";}
      //=========This code for "Highlight selected group bounds"=========
        const place=(b)=>{group.style.left=(b.x/t.canvas_width*100)+"%";group.style.top=(b.y/t.canvas_height*100)+"%";group.style.width=(b.w/t.canvas_width*100)+"%";group.style.height=(b.h/t.canvas_height*100)+"%";};group.dgaPos=()=>{const b=unionBounds(selectedItems());if(b)place(b);};place(box);wrap.appendChild(group);
        const specs={nw:[0,0,"nwse-resize"],n:[50,0,"ns-resize"],ne:[100,0,"nesw-resize"],e:[100,50,"ew-resize"],se:[100,100,"nwse-resize"],s:[50,100,"ns-resize"],sw:[0,100,"nesw-resize"],w:[0,50,"ew-resize"]};
        Object.entries(specs).forEach(([direction,spec])=>{const handle=document.createElement("span");handle.className="dga_forger_handle";handle.style.cssText=`left:${spec[0]}%;top:${spec[1]}%;cursor:${spec[2]};pointer-events:auto`;group.appendChild(handle);handle.onpointerdown=(event)=>{event.preventDefault();event.stopPropagation();handle.setPointerCapture(event.pointerId);state.gestureActive=true;const before=clone(state.template),startX=event.clientX,startY=event.clientY,originals=items.map(({index,layer})=>({index,layer,b:layerBounds(layer)}));
          //=========This code for "Grid snapping during preview gestures"=========
          const move=(ev)=>{const rect=wrap.getBoundingClientRect(),dx=(ev.clientX-startX)*t.canvas_width/rect.width,dy=(ev.clientY-startY)*t.canvas_height/rect.height;let l=box.x,r=box.x+box.w,top=box.y,bottom=box.y+box.h;if(direction.includes("w"))l=Math.min(r-1,l+dx);if(direction.includes("e"))r=Math.max(l+1,r+dx);if(direction.includes("n"))top=Math.min(bottom-1,top+dy);if(direction.includes("s"))bottom=Math.max(top+1,bottom+dy);({l,r,top,bottom}=snapEdges(l,r,top,bottom,direction));if(ev.altKey){if(direction.includes("w"))r=2*box.x+box.w-l;if(direction.includes("e"))l=2*box.x+box.w-r;if(direction.includes("n"))bottom=2*box.y+box.h-top;if(direction.includes("s"))top=2*box.y+box.h-bottom;}let nw=Math.max(1,r-l),nh=Math.max(1,bottom-top);if(ev.shiftKey){const sx=nw/box.w,sy=nh/box.h,factor=(direction==="n" || direction==="s")?sy:(direction==="e" || direction==="w")?sx:Math.abs(sx-1)>=Math.abs(sy-1)?sx:sy;nw=box.w*factor;nh=box.h*factor;if(direction.includes("w"))l=r-nw;else if(!direction.includes("e"))l=box.x+(box.w-nw)/2;if(direction.includes("n"))top=bottom-nh;else if(!direction.includes("s"))top=box.y+(box.h-nh)/2;}if(ev.altKey){l=box.x+(box.w-nw)/2;top=box.y+(box.h-nh)/2;}const sx=nw/box.w,sy=nh/box.h;originals.forEach(({index,layer,b})=>{applyBounds(layer,{x:l+(b.x-box.x)*sx,y:top+(b.y-box.y)*sy,w:b.w*sx,h:b.h*sy});syncProperties(layer.type==="text"?"zone":"layer",layer.type==="text"?layer.zone_key:index,layer);});place({x:l,y:top,w:nw,h:nh});refreshSelectionOutlines(wrap);paint();};
          //=========This code for "Grid snapping during preview gestures"=========
          const finish=()=>{handle.removeEventListener("pointermove",move);handle.removeEventListener("pointerup",finish);handle.removeEventListener("pointercancel",finish);state.gestureActive=false;recordHistory(before);drawPreview();};handle.addEventListener("pointermove",move);handle.addEventListener("pointerup",finish);handle.addEventListener("pointercancel",finish);};});
        const rotate=document.createElement("button");rotate.type="button";rotate.className="dga_forger_rotate_handle";rotate.style.pointerEvents="auto";rotate.textContent="↻";group.appendChild(rotate);rotate.onpointerdown=(event)=>{event.preventDefault();event.stopPropagation();rotate.setPointerCapture(event.pointerId);state.gestureActive=true;const before=clone(state.template),rect=wrap.getBoundingClientRect(),cx=box.x+box.w/2,cy=box.y+box.h/2,start=Math.atan2((event.clientY-rect.top)*t.canvas_height/rect.height-cy,(event.clientX-rect.left)*t.canvas_width/rect.width-cx),originals=items.map(({index,layer})=>({index,layer,b:layerBounds(layer),rotation:Number(layer.rotation)||0}));
          const move=(ev)=>{let angle=Math.atan2((ev.clientY-rect.top)*t.canvas_height/rect.height-cy,(ev.clientX-rect.left)*t.canvas_width/rect.width-cx)-start;if(ev.shiftKey)angle=Math.round(angle/(Math.PI/12))*Math.PI/12;const cos=Math.cos(angle),sin=Math.sin(angle);originals.forEach(({index,layer,b,rotation})=>{const x=b.x+b.w/2-cx,y=b.y+b.h/2-cy;applyBounds(layer,{...b,x:cx+x*cos-y*sin-b.w/2,y:cy+x*sin+y*cos-b.h/2});if(layer.type!=="light")layer.rotation=(rotation+angle*180/Math.PI+360)%360;syncProperties(layer.type==="text"?"zone":"layer",layer.type==="text"?layer.zone_key:index,layer);});refreshSelectionOutlines(wrap);paint();};const finish=()=>{rotate.removeEventListener("pointermove",move);rotate.removeEventListener("pointerup",finish);rotate.removeEventListener("pointercancel",finish);state.gestureActive=false;recordHistory(before);drawPreview();};rotate.addEventListener("pointermove",move);rotate.addEventListener("pointerup",finish);rotate.addEventListener("pointercancel",finish);};
      }
    }
    //=========This code for "Collective selection resize and rotation handles"=========
    //=========This code for "Visible ordered preview overlays and draggable light reticles"=========
  }
  //=========This code for "Coalesce rapid Forger preview draws"=========
  let previewDrawFrame=null;
  function schedulePreviewDraw(){if(previewDrawFrame!==null)return;previewDrawFrame=requestAnimationFrame(()=>{previewDrawFrame=null;drawPreview();});}
  state.schedulePreviewDraw=schedulePreviewDraw;
  //=========This code for "Coalesce rapid Forger preview draws"=========
  return { drawPreview, schedulePreviewDraw };
};
