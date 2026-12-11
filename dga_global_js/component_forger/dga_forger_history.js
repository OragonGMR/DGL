"use strict";
window.DGA_ForgerHistory = function ({ state, $, forgerHistory, forgerRedoStack }) {
  function clearInspector(closeDock=true){state.inspector=null;const fields=$("dga_forger_inspector_fields"),apply=$("dga_forger_inspector_apply"),dock=$("dga_forger_properties_dock");if(fields){fields.oninput=null;fields.innerHTML='<p style="color:#94a3b8;margin:4px 0;">Select a layer on the card or Z-stack to edit its properties.</p>';}if(apply)apply.hidden=true;if(closeDock && dock && dock.dataset.pinned!=="true"){dock.dataset.open="false";dock.dgaDisplay?.();}}
  function clearSavedStatus(){state.savedTemplateSnapshot=null;const el=$("dga_forger_save_status");if(el)el.textContent="";}
  function checkSavedStatus(){if(state.savedTemplateSnapshot && JSON.stringify(state.template)!==state.savedTemplateSnapshot)clearSavedStatus();}
  function clearHistory() { clearSavedStatus(); forgerHistory.length=0; forgerRedoStack.length=0; state.selectedOverlay=null;state.selectedIndices=[];state.primeIndex=null;state.previewSamples={};clearInspector(true); updateHistoryButtons(); }
  //=========This code for "Clear stale layer property controls"=========
  //=========This code for "Reset overlay selection with template history"=========
  function updateHistoryButtons() { if ($("dga_forger_btn_undo")) $("dga_forger_btn_undo").disabled=!forgerHistory.length; if ($("dga_forger_btn_redo")) $("dga_forger_btn_redo").disabled=!forgerRedoStack.length; }
  function recordHistory(before) { if (!before || JSON.stringify(before)===JSON.stringify(state.template)) return; checkSavedStatus(); forgerHistory.push(before); if(forgerHistory.length>100)forgerHistory.shift();forgerRedoStack.length=0;updateHistoryButtons(); }
  return { clearInspector, clearSavedStatus, checkSavedStatus, clearHistory, updateHistoryButtons, recordHistory };
};
