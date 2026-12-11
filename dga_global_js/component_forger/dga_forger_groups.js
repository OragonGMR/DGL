//=========This code for "Forger grouping history and selection bridge"=========
"use strict";
window.DGA_ForgerGroups = ({state,currentStack,clone,recordHistory,syncStackZones,renderTemplate})=>{
  function mutate(fn){const stack=currentStack(),before=clone(state.template),selected=state.selectedIndices.map(i=>stack.layers[i]),prime=stack.layers[state.primeIndex];if(!fn(stack))return;state.selectedIndices=selected.map(item=>stack.layers.indexOf(item)).filter(i=>i>=0);state.primeIndex=prime?stack.layers.indexOf(prime):null;state.selectedOverlay=prime?{kind:prime.type==="text"?"zone":"layer",keyOrIndex:prime.type==="text"?prime.zone_key:state.primeIndex,face:state.face}:null;syncStackZones(stack);recordHistory(before);renderTemplate();}
  const group=()=>mutate(stack=>window.DGA_Grouping.create(stack,state.selectedIndices));
  const ungroup=id=>mutate(stack=>window.DGA_Grouping.ungroup(stack,id || stack.layers[state.primeIndex]?.group_id));
  const move=(id,direction)=>mutate(stack=>window.DGA_Grouping.move(stack,id,direction));
  const toggle=id=>mutate(stack=>window.DGA_Grouping.collapse(stack,id));
  const visibility=(id,value)=>mutate(stack=>{window.DGA_Grouping.visibility(stack,id,value);return true;});
  return {group,ungroup,move,toggle,visibility};
};
//=========This code for "Forger grouping history and selection bridge"=========
