window.DGA_ForgerNumeric = (function () {
  "use strict";
  function evalNumericExpr(raw,fallback){const text=String(raw ?? "").replace(/\s+/g,"");if(!text || text.length>256)return fallback;let i=0;function atom(){if(text[i]==="+" || text[i]==="-"){const op=text[i++],v=atom();return op==="-"?-v:v;}if(text[i]==="("){i++;const v=sum();if(text[i++]!==")")throw Error();return v;}const m=text.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)/);if(!m)throw Error();i+=m[0].length;return Number(m[0]);}function product(){let v=atom();while(/[*/%]/.test(text[i] || " ")){const op=text[i++],n=atom();v=op==="*"?v*n:op==="/"?v/n:v%n;}return v;}function sum(){let v=product();while(text[i]==="+" || text[i]==="-"){const op=text[i++],n=product();v=op==="+"?v+n:v-n;}return v;}try{const n=sum();return i===text.length && Number.isFinite(n)?n:fallback;}catch{return fallback;}}
  function installNumericExpressions(){
    const scope=element=>!!element.closest?.("#dga_forger_root,.dga_forger_modal,#dga_forger_radial_menu");
    //=========This code for "Preserve native framing number steppers"=========
    const convert=input=>{if(input?.tagName!=="INPUT" || input.type!=="number" || input.dataset.nativeNumeric==="true" || !scope(input))return;["min","max","step"].forEach(k=>{if(input.hasAttribute(k))input.dataset[k]=input.getAttribute(k);});input.type="text";input.inputMode="decimal";input.classList.add("dga_forger_num_expr");};
    //=========This code for "Preserve native framing number steppers"=========
    const scan=node=>{if(node.nodeType!==1)return;convert(node);node.querySelectorAll?.('input[type="number"]').forEach(convert);};scan(document.getElementById("dga_forger_root"));document.querySelectorAll(".dga_forger_modal").forEach(scan);new MutationObserver(records=>records.forEach(record=>{if(record.type==="attributes")convert(record.target);else record.addedNodes.forEach(scan);})).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["type"]});
    const decimalPlaces = raw => { const match=String(raw).match(/\.(\d+)/);return match?match[1].length:0; };
    const resolve=(input,stepDirection=0,shift=false)=>{
      let n=evalNumericExpr(input.value,NaN);if(!Number.isFinite(n))return;
      const explicit=Number(input.dataset.step),precision=decimalPlaces(input.value);
      const step=Number.isFinite(explicit) && explicit>0?explicit:(precision?Math.pow(10,-precision):1);
      if(stepDirection)n+=stepDirection*step*(shift?10:1);
      if(input.dataset.min!==undefined && input.dataset.min!=="")n=Math.max(Number(input.dataset.min),n);
      if(input.dataset.max!==undefined && input.dataset.max!=="")n=Math.min(Number(input.dataset.max),n);
      n=Number(n.toFixed(Math.min(10,Math.max(precision,decimalPlaces(step)))));
      input.value=String(n);input.dispatchEvent(new Event("input",{bubbles:true}));
    };
    document.addEventListener("wheel",event=>{
      const input=event.target;if(!input || !scope(input) || input.disabled || input.readOnly || !event.deltaY)return;
      //=========This code for "Require focus for numeric wheel changes"=========
      if(document.activeElement!==input)return;
      //=========This code for "Require focus for numeric wheel changes"=========
      if(input.classList?.contains("dga_forger_num_expr")){event.preventDefault();resolve(input,event.deltaY<0?1:-1,event.shiftKey);}
      else if(input.tagName==="INPUT" && input.type==="range"){event.preventDefault();const step=Number(input.step)>0?Number(input.step):1;const n=Number(input.value)+(event.deltaY<0?1:-1)*step*(event.shiftKey?10:1);input.value=String(Math.max(Number(input.min || 0),Math.min(Number(input.max || 100),n)));input.dispatchEvent(new Event("input",{bubbles:true}));}
    },{passive:false});
    document.addEventListener("keydown",event=>{const el=event.target;if(!el?.classList?.contains("dga_forger_num_expr") || !scope(el))return;if(event.key==="Enter" || event.key==="ArrowUp" || event.key==="ArrowDown"){event.preventDefault();resolve(el,event.key==="ArrowUp"?1:event.key==="ArrowDown"?-1:0,event.shiftKey);}});
    document.addEventListener("change",event=>{const el=event.target;if(el?.classList?.contains("dga_forger_num_expr") && scope(el))resolve(el);},true);
    document.addEventListener("focusout",event=>{const el=event.target;if(el?.classList?.contains("dga_forger_num_expr") && scope(el))resolve(el);},true);
  }
  //=========This code for "Shared horizontal numeric scrubbing"=========
  function installNumericScrubber(){
    if(document.getElementById("dga_numeric_scrub_grip"))return;const grip=document.createElement("button");grip.type="button";grip.id="dga_numeric_scrub_grip";grip.className="dga_numeric_scrub_grip";grip.textContent="↔";grip.title="Drag horizontally to adjust";grip.hidden=true;document.body.appendChild(grip);let active=null,dragging=false;
    function eligible(input){return input?.tagName==="INPUT" && !input.disabled && !input.readOnly && (input.classList.contains("dga_forger_num_expr") || input.type==="number" && !!input.closest("#dga_forger_root,.dga_forger_modal") || input.classList.contains("dga_cad_prop_input") && input.type==="text");}
    function place(input){if(!eligible(input) || dragging)return;active=input;const r=input.getBoundingClientRect();grip.style.left=(r.right-17)+"px";grip.style.top=(r.top+(r.height-16)/2)+"px";grip.hidden=false;}
    document.addEventListener("pointerover",event=>{if(eligible(event.target))place(event.target);});document.addEventListener("focusin",event=>{if(eligible(event.target))place(event.target);});document.addEventListener("pointerdown",event=>{if(!dragging && event.target!==grip && event.target!==active)grip.hidden=true;},true);window.addEventListener("scroll",()=>{if(!dragging)grip.hidden=true;},true);
    //=========This code for "Configurable framing scrub sensitivity"=========
    grip.addEventListener("pointerdown",event=>{if(event.button!==0 || !eligible(active))return;event.preventDefault();const input=active,startX=event.clientX,start=evalNumericExpr(input.value,evalNumericExpr(input.placeholder,NaN));if(!Number.isFinite(start))return;const step=Number(input.dataset.step || input.getAttribute("step")) || 1,min=Number(input.dataset.min ?? input.getAttribute("min") ?? -Infinity),max=Number(input.dataset.max ?? input.getAttribute("max") ?? Infinity);dragging=true;grip.setPointerCapture(event.pointerId);let changed=false;const move=e=>{const sensitivity=Number(input.dataset.scrubSensitivity),delta=(e.clientX-startX)*(Number.isFinite(sensitivity) && sensitivity>0?sensitivity:step/4)*(e.shiftKey?10:1)*(e.altKey ? 0.1 : 1),n=Math.max(min,Math.min(max,start+delta));if(!Number.isFinite(n))return;input.value=String(Number(n.toFixed(6)));const update=new Event("input",{bubbles:true});update.dgaScrub=true;input.dispatchEvent(update);changed=true;};const stop=()=>{grip.removeEventListener("pointermove",move);grip.removeEventListener("pointerup",stop);grip.removeEventListener("pointercancel",stop);dragging=false;if(changed){const commit=new Event("change",{bubbles:true});commit.dgaScrub=true;input.dispatchEvent(commit);}if(input.isConnected)place(input);else grip.hidden=true;};grip.addEventListener("pointermove",move);grip.addEventListener("pointerup",stop);grip.addEventListener("pointercancel",stop);});
    //=========This code for "Configurable framing scrub sensitivity"=========
  }
  if(document.body)installNumericScrubber();else document.addEventListener("DOMContentLoaded",installNumericScrubber,{once:true});
  //=========This code for "Shared horizontal numeric scrubbing"=========
  return { evalNumericExpr, installNumericExpressions, installNumericScrubber };
})();
