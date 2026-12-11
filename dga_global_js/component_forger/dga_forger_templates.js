"use strict";
window.DGA_ForgerTemplates = function ({ state, clone, defaultStack }) {
  //=========This code for "Migrate legacy zones into the ordered stack"=========
  function migrateStack(stack,legacy){
    //=========This code for "Normalize sockets during stack migration"=========
    if(!stack)return;
    syncStackSockets(stack);
    if(stack.mirror_front)return;
    //=========This code for "Normalize sockets during stack migration"=========
    if(!Array.isArray(stack.layers))stack.layers=[];
    //=========This code for "Recognize existing text zones during migration"=========
    const existing=new Set(stack.layers.filter(layer=>layer?.type==="text").map(layer=>String(layer.zone_key)));
    //=========This code for "Recognize existing text zones during migration"=========
    const source=stack.text_zones && Object.keys(stack.text_zones).length?stack.text_zones:(legacy || {});
    const entries=Array.isArray(source)?source.map((zone,i)=>[zone?.zone_key || String(i),zone]):Object.entries(source);
    entries.forEach(([key,zone])=>{if(zone && typeof zone==="object" && !existing.has(String(key))){stack.layers.push({...clone(zone),type:"text",zone_key:String(key)});existing.add(String(key));}});
    //=========This code for "Migrate existing sockets to guide layers"=========
    const layerIds=new Set(stack.layers.filter(layer=>layer?.type==="socket").map(layer=>layer.element_id));
    //=========This code for "Preserve Action Button socket kind and styling"=========
    //=========This code for "Preserve card_slot layout_mode and tuck_step during socket migration"=========
    for(const socket of stack.sockets){if(layerIds.has(socket.socket_id))continue;stack.layers.push({type:"socket",element_id:socket.socket_id,socket_kind:socket.kind || "card_slot",accepts:socket.accepts || "card",match_template_id:socket.match_template_id || "",x:socket.x ?? 20,y:socket.y ?? 20,width:socket.width ?? 120,height:socket.height ?? 168,label_en:socket.label_en || "",label_ar:socket.label_ar || "",...(typeof socket.ai_description==="string" && socket.ai_description.trim()?{ai_description:socket.ai_description.trim()}:{}),...((socket.kind || "card_slot")==="card_slot"?{layout_mode:socket.layout_mode || "top_card",tuck_step:Number.isFinite(Number(socket.tuck_step)) && Number(socket.tuck_step)>0?Number(socket.tuck_step):24}:{}),...(socket.kind==="button"?Object.fromEntries(["bg_color","text_color","border_color","border_radius","font_size"].filter(key=>Object.prototype.hasOwnProperty.call(socket,key)).map(key=>[key,socket[key]])):{}),opacity:1,visible:true});layerIds.add(socket.socket_id);}
    //=========This code for "Preserve card_slot layout_mode and tuck_step during socket migration"=========
    //=========This code for "Preserve Action Button socket kind and styling"=========
    //=========This code for "Migrate existing sockets to guide layers"=========
    syncStackZones(stack);
  }
  //=========This code for "Assign unique layer element IDs"=========
  function cleanLayerId(value){return String(value || "").trim().toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"");}
  function syncStackZones(stack){
    const used=new Set();
    //=========This code for "Assign unique IDs to flat layers"=========
    const zones=[];for(const layer of stack.layers || []){if(!layer)continue;const prefix=layer.type==="socket"?"slot":layer.type==="text"?"text":layer.type==="weather"?"weather":layer.type==="light"?"light":layer.type==="icon_array"?"icon_array":layer.type==="pattern"?"pattern":"img";const base=cleanLayerId(layer.element_id || (layer.type==="text" && layer.zone_key)) || prefix;let id=base,n=1;while(used.has(id))id=base+"_"+(++n);if(id===prefix){n=1;while(used.has(prefix+"_"+n))n++;id=prefix+"_"+n;}used.add(id);layer.element_id=id;if(layer.type==="text"){layer.zone_key=id;zones.push([id,layer]);}}
    //=========This code for "Derive sockets from normalized guide layers"=========
    //=========This code for "Preserve Action Button socket kind and styling"=========
    //=========This code for "Preserve card_slot layout_mode and tuck_step in syncStackZones"=========
    stack.sockets=(stack.layers || []).filter(layer=>layer?.type==="socket").map(layer=>({socket_id:layer.element_id,kind:layer.socket_kind || "card_slot",accepts:layer.accepts || (layer.socket_kind==="button"?"none":"card"),match_template_id:layer.match_template_id || null,x:Number(layer.x)||0,y:Number(layer.y)||0,width:Math.max(1,Number(layer.width)||120),height:Math.max(1,Number(layer.height)||168),label_en:layer.label_en || "",label_ar:layer.label_ar || "",...(typeof layer.ai_description==="string" && layer.ai_description.trim()?{ai_description:layer.ai_description.trim()}:{}),...((layer.socket_kind || "card_slot")==="card_slot"?{layout_mode:layer.layout_mode || "top_card",tuck_step:Number.isFinite(Number(layer.tuck_step)) && Number(layer.tuck_step)>0?Number(layer.tuck_step):24}:{}),...(layer.socket_kind==="button"?{bg_color:layer.bg_color || "",text_color:layer.text_color || "",border_color:layer.border_color || "",border_radius:Number.isFinite(Number(layer.border_radius))?Number(layer.border_radius):8,font_size:Number.isFinite(Number(layer.font_size))?Number(layer.font_size):14}:{})}));
    //=========This code for "Preserve card_slot layout_mode and tuck_step in syncStackZones"=========
    //=========This code for "Preserve Action Button socket kind and styling"=========
    syncStackSockets(stack);
    //=========This code for "Derive sockets from normalized guide layers"=========
    stack.text_zones=Object.fromEntries(zones);return stack.text_zones;
    //=========This code for "Assign unique IDs to flat layers"=========
  }
  //=========This code for "Assign unique layer element IDs"=========
  //=========This code for "Migrate legacy zones into the ordered stack"=========
  //=========This code for "Normalize interactive stack sockets"=========
  function syncStackSockets(stack) {
    if (!Array.isArray(stack.sockets)) stack.sockets = [];
    const used = new Set();
    //=========This code for "Preserve Action Button socket kind and styling"=========
    const kinds = new Set(["card_slot", "token_station", "snap_connector", "deck_zone", "draw_bag_zone", "button"]);
    const acceptsValues = new Set(["card", "token", "tile", "any", "none"]);
    //=========This code for "Preserve Action Button socket kind and styling"=========
    const finite = (value, fallback) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
    stack.sockets = stack.sockets.map((entry) => {
      const socket = entry && typeof entry === "object" && !Array.isArray(entry) ? entry : {};
      const base = cleanLayerId(socket.socket_id) || "slot";
      let socketId = base, suffix = 2;
      while (used.has(socketId)) socketId = base + "_" + suffix++;
      used.add(socketId);
      const kind = kinds.has(socket.kind) ? socket.kind : "card_slot";
      //=========This code for "Preserve Action Button socket kind and styling"=========
      const fallbackAccepts = kind === "button" ? "none" : kind === "token_station" ? "token" : kind === "snap_connector" ? "tile" : "card";
      //=========This code for "Preserve Action Button socket kind and styling"=========
      const width = finite(socket.width, 120), height = finite(socket.height, 168);
      const normalized = { ...socket, socket_id: socketId, kind, x: finite(socket.x, 20), y: finite(socket.y, 20),
        width: width > 0 ? width : 120, height: height > 0 ? height : 168,
        accepts: acceptsValues.has(socket.accepts) ? socket.accepts : fallbackAccepts,
        label_en: typeof socket.label_en === "string" ? socket.label_en : "",
        label_ar: typeof socket.label_ar === "string" ? socket.label_ar : "" };
      if (typeof socket.ai_description === "string" && socket.ai_description.trim()) normalized.ai_description = socket.ai_description.trim();
      else delete normalized.ai_description;
      //=========This code for "Preserve card_slot layout_mode and tuck_step in syncStackSockets"=========
      if (kind === "card_slot") {
        normalized.layout_mode = ["top_card", "row", "cascade", "tucked_stack"].includes(socket.layout_mode) ? socket.layout_mode : "top_card";
        const stepNum = finite(Number(socket.tuck_step), 24);
        normalized.tuck_step = stepNum > 0 ? stepNum : 24;
      }
      //=========This code for "Preserve card_slot layout_mode and tuck_step in syncStackSockets"=========
      return normalized;
    });
    return stack.sockets;
  }
  //=========This code for "Normalize interactive stack sockets"=========
  //=========This code for "Template ID as the display name"=========
  //=========This code for "Initialize blank template sockets"=========
  function blankTemplate() { const stack = defaultStack(); syncStackSockets(stack); return { template_id: "", game_id: state.game, card_type_name: "", canvas_width: 750, canvas_height: 1050, back_image_url: "", layer_stack_config: stack, text_zones_config: {} }; }
  //=========This code for "Initialize blank template sockets"=========
  //=========This code for "Template ID as the display name"=========
  function normalizeTemplate(row) {
    const tpl = { ...blankTemplate(), ...clone(row) };
    const stack = tpl.layer_stack_config && !Array.isArray(tpl.layer_stack_config) ? tpl.layer_stack_config : { layers: Array.isArray(tpl.layer_stack_config) ? tpl.layer_stack_config : [] };
    tpl.layer_stack_config = { ...defaultStack(), ...stack };
    tpl.layer_stack_config.layers = Array.isArray(tpl.layer_stack_config.layers) ? tpl.layer_stack_config.layers : [];
    tpl.layer_stack_config.text_zones = stack.text_zones || tpl.text_zones_config || {};
    tpl.text_zones_config = tpl.text_zones_config || {};
    //=========This code for "Migrate both template faces to unified layers"=========
    migrateStack(tpl.layer_stack_config,tpl.text_zones_config);
    migrateStack(tpl.layer_stack_config.back_template);
    //=========This code for "Migrate both template faces to unified layers"=========
    //=========This code for "Normalize template face sockets"=========
    syncStackSockets(tpl.layer_stack_config);
    if (tpl.layer_stack_config.back_template && typeof tpl.layer_stack_config.back_template === "object") syncStackSockets(tpl.layer_stack_config.back_template);
    //=========This code for "Normalize template face sockets"=========
    return tpl;
  }
  //=========This code for "Export template socket normalization"=========
  return { cleanLayerId, syncStackZones, syncStackSockets, blankTemplate, normalizeTemplate };
  //=========This code for "Export template socket normalization"=========
};
