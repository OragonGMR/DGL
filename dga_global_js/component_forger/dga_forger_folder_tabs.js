//=========This code for "Reusable collapsed folder tabs"=========
"use strict";
window.DGA_ForgerFolderTabs = function(container,sections){
  const root=document.createElement("div"),bar=document.createElement("div"),panes=document.createElement("div");root.className="dga_forger_folder_tabs";bar.className="dga_forger_folder_bar";bar.setAttribute("role","tablist");panes.className="dga_forger_folder_panes";root.append(bar,panes);container.appendChild(root);let active=null;
  sections.forEach(({title,nodes})=>{const tab=document.createElement("button"),pane=document.createElement("div");tab.type="button";tab.className="dga_forger_folder_tab";tab.textContent=title;tab.setAttribute("aria-expanded","false");pane.className="dga_forger_folder_pane dga_forger_props_compact";pane.hidden=true;(nodes || []).filter(Boolean).forEach(node=>pane.appendChild(node));tab.onclick=()=>{const next=active===tab?null:tab;bar.querySelectorAll("button").forEach(button=>{const on=button===next;button.classList.toggle("active",on);button.setAttribute("aria-expanded",String(on));});Array.from(panes.children).forEach((item,index)=>{item.hidden=bar.children[index]!==next;});active=next;};bar.appendChild(tab);panes.appendChild(pane);});return root;
};
//=========This code for "Reusable collapsed folder tabs"=========
