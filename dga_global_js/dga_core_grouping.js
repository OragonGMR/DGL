//=========This code for "Reusable single-level grouping engine"=========
"use strict";
window.DGA_Grouping = (()=>{
  const items=c=>c.layers || c.items || [];
  const members=(c,id)=>items(c).filter(item=>item?.group_id===id);
  const expand=(c,indices)=>{const list=items(c),ids=new Set(indices.map(i=>list[i]?.group_id).filter(Boolean));return list.map((item,i)=>indices.includes(i) || ids.has(item?.group_id)?i:-1).filter(i=>i>=0);};
  function create(c,indices){const list=items(c),chosen=expand(c,indices);if(chosen.length<2)return null;c.groups=Array.isArray(c.groups)?c.groups:[];const selected=chosen.map(i=>list[i]),old=new Set(selected.map(x=>x.group_id).filter(Boolean));let n=1;while(c.groups.some(g=>g.group_id==="group_"+n))n++;const id="group_"+n,at=chosen[0];for(let i=chosen.length-1;i>=0;i--)list.splice(chosen[i],1);selected.forEach(item=>{item.group_id=id;});list.splice(at,0,...selected);list.forEach(item=>{if(item?.repeat_mode==="group" && old.has(item.source_group_id))item.source_group_id=id;});c.groups=c.groups.filter(g=>!old.has(g.group_id));const group={group_id:id,name:id,collapsed:false};c.groups.push(group);return group;}
  function ungroup(c,id){const group=(c.groups || []).find(g=>g.group_id===id);if(!group)return false;members(c,id).forEach(x=>delete x.group_id);c.groups=c.groups.filter(g=>g.group_id!==id);return true;}
  function move(c,id,direction){const list=items(c),first=list.findIndex(x=>x?.group_id===id);if(first<0)return false;let end=first;while(end+1<list.length && list[end+1]?.group_id===id)end++;const neighbor=direction<0?first-1:end+1;if(neighbor<0 || neighbor>=list.length)return false;let start2=neighbor,end2=neighbor,other=list[neighbor]?.group_id;if(other){while(start2>0 && list[start2-1]?.group_id===other)start2--;while(end2+1<list.length && list[end2+1]?.group_id===other)end2++;}if(direction<0){const block=list.splice(first,end-first+1);list.splice(start2,0,...block);}else{const block=list.splice(first,end-first+1);list.splice(end2-(end-first+1)+1,0,...block);}return true;}
  const bounds=(c,id,getBounds)=>{const b=members(c,id).map(getBounds);if(!b.length)return null;const x=Math.min(...b.map(v=>v.x)),y=Math.min(...b.map(v=>v.y));return {x,y,w:Math.max(...b.map(v=>v.x+v.w))-x,h:Math.max(...b.map(v=>v.y+v.h))-y};};
  const collapse=(c,id,value)=>{const group=(c.groups || []).find(g=>g.group_id===id);if(group)group.collapsed=value ?? !group.collapsed;return group;};
  const visibility=(c,id,value)=>members(c,id).forEach(item=>{item.visible=value;});
  return {items,members,expand,create,ungroup,move,bounds,collapse,visibility};
})();
//=========This code for "Reusable single-level grouping engine"=========
