//=========This code for "Local table camera movement and seat perspective"=========
window.DGA_TableCamera = (function () {
  "use strict";
  const state = { x:0, y:0, scale:1, rotation:0, isPanning:false, startX:0, startY:0 };
  let targetScale=1, targetRotation=0, frame=null, lastTime=null, mode="anchor", anchor={x:0,y:0};
  const normalize = angle => ((angle % 360) + 360) % 360;
  const delta = (from,to) => ((to - from + 540) % 360) - 180;
  //=========This code for "Dynamic minimum zoom with 10% bleed area for large tables"=========
  function getMinScale(){const viewport=document.getElementById("dga_table_viewport"),bounds=window.DGA_TableViewport?.getTableBounds?.() || {width:2400,height:1600};if(!viewport?.clientWidth || !viewport.clientHeight)return .2;const fitWithBleed=Math.min(viewport.clientWidth/(bounds.width*1.2),viewport.clientHeight/(bounds.height*1.2));return Math.max(.08,Math.min(.45,fitWithBleed));}
  function getFitScale(){const viewport=document.getElementById("dga_table_viewport"),bounds=window.DGA_TableViewport?.getTableBounds?.() || {width:2400,height:1600};if(!viewport?.clientWidth || !viewport.clientHeight)return 1;const fit=Math.min(viewport.clientWidth/(bounds.width*1.08),viewport.clientHeight/(bounds.height*1.08));return Math.max(getMinScale(),Math.min(1,fit));}
  //=========This code for "Dynamic minimum zoom with 10% bleed area for large tables"=========
  function apply() {
    const world=document.getElementById("dga_table_canvas_world"); if (!world) return;
    world.style.transform=`translate(${state.x}px, ${state.y}px) scale(${state.scale}) rotate(${state.rotation}deg)`;
    world.style.setProperty("--dga-seat-counter-rot",`${-state.rotation}deg`);
    //=========This code for "Live camera zoom percentage indicator"=========
    const pctEl=document.getElementById("dga_viewport_zoom_pct");if(pctEl)pctEl.textContent=Math.round(state.scale*100)+"%";
    window.DGA_LayoutCAD?.refreshGridOverlay?.();
    //=========This code for "Live camera zoom percentage indicator"=========
  }
  function stopCameraAnimation() { if(frame!==null) cancelAnimationFrame(frame);frame=null;lastTime=null;targetScale=state.scale;targetRotation=state.rotation; }
  function step(blend) {
    const nextScale=state.scale+(targetScale-state.scale)*blend;
    if(mode==="reset") { state.x*=1-blend;state.y*=1-blend; }
    else { const ratio=nextScale/state.scale;state.x=anchor.x-(anchor.x-state.x)*ratio;state.y=anchor.y-(anchor.y-state.y)*ratio; }
    state.scale=nextScale;state.rotation=normalize(state.rotation+delta(state.rotation,targetRotation)*blend);apply();
  }
  function tick(time) {
    frame=null;const dt=lastTime===null?0:Math.min(.1,Math.max(0,(time-lastTime)/1000));lastTime=time;
    const done=Math.abs(targetScale-state.scale)<.001 && Math.abs(delta(state.rotation,targetRotation))<.05 && (mode!=="reset" || (Math.abs(state.x)<.1 && Math.abs(state.y)<.1));
    if(done){step(1);lastTime=null;return;}step(1-Math.exp(-12*dt));frame=requestAnimationFrame(tick);
  }
  function start() {
    if(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches){if(frame!==null)cancelAnimationFrame(frame);frame=null;lastTime=null;step(1);return;}
    if(frame===null){lastTime=null;frame=requestAnimationFrame(tick);}
  }
  function getSeatFacingAngle(seatIndex,maxSeats) { const seat=Math.max(1,Math.floor(Number(seatIndex)||1));return Number(maxSeats)<=2 ? (seat===1?0:180) : [0,180,90,270][(seat-1)%4]; }
  //=========This code for "Keep canonical 0° table orientation unless game enables autoRotateSeats"=========
  function seatAngle(room) {
    let layoutCfg = window.DGA_Loader?.getCurrentGame?.()?.table_layout_config || {};
    if (typeof layoutCfg === "string") { try { layoutCfg = JSON.parse(layoutCfg); } catch (_) { layoutCfg = {}; } }
    if (layoutCfg?.autoRotateSeats !== true) return 0;
    const profile=window.DGA_Supabase?.getCurrentProfile?.(),seats=Array.isArray(room?.seats_config)?room.seats_config:[];
    const seat=profile?.id ? seats.find(item=>item.user_id===profile.id) : null;
    if(seat)return getSeatFacingAngle(seat.seat_index,room.max_seats);
    if(profile?.id && room?.host_user_id===profile.id && !seats.some(item=>item.user_id===profile.id))return getSeatFacingAngle(1,room.max_seats);
    return 0;
  }
  //=========This code for "Keep canonical 0° table orientation unless game enables autoRotateSeats"=========
  function setCameraRotation(deg, immediate=false) {if(!Number.isFinite(deg))return;targetRotation=normalize(deg);if(immediate){state.rotation=targetRotation;apply();}else start();}
  function rotateCameraBy(deg) {if(Number.isFinite(deg))setCameraRotation(targetRotation+deg);}
  function alignCameraToMySeat(room, immediate=false){setCameraRotation(seatAngle(room),immediate);}
  function setCameraZoom(scale, clientX, clientY) {
    const viewport=document.getElementById("dga_table_viewport");if(!viewport || !Number.isFinite(scale))return;
    const rect=viewport.getBoundingClientRect();anchor={x:Number.isFinite(clientX)?clientX-(rect.left+rect.width/2):0,y:Number.isFinite(clientY)?clientY-(rect.top+rect.height/2):0};
    //=========This code for "Dynamic minimum zoom with 10% bleed area for large tables"=========
    targetScale=Math.max(getMinScale(),Math.min(2.2,scale));mode="anchor";start();
    //=========This code for "Dynamic minimum zoom with 10% bleed area for large tables"=========
  }
  function resetCameraSmoothly(room){targetScale=getFitScale();targetRotation=seatAngle(room);mode="reset";start();}
  function fitTableToViewport(room, immediate=true){
    const fit=getFitScale(), angle=seatAngle(room);
    targetScale=fit; targetRotation=angle;
    if(immediate){stopCameraAnimation();state.x=0;state.y=0;state.scale=fit;state.rotation=angle;targetScale=fit;targetRotation=angle;apply();}
    else{mode="reset";start();}
  }
  function screenDeltaToWorldDelta(dx,dy){const rad=state.rotation*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);return {x:(dx*c+dy*s)/state.scale,y:(-dx*s+dy*c)/state.scale};}
  function setPan(x,y){if(!Number.isFinite(x)||!Number.isFinite(y))return;state.x=x;state.y=y;apply();}
  return {getSeatFacingAngle,alignCameraToMySeat,rotateCameraBy,setCameraRotation,setCameraZoom,resetCameraSmoothly,fitTableToViewport,stopCameraAnimation,getCameraState:()=>({...state,targetScale,targetRotation}),getTableCanvasScale:()=>state.scale,screenDeltaToWorldDelta,setPan};
})();
//=========This code for "Local table camera movement and seat perspective"=========
