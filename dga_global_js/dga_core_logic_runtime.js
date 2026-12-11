//=========This code for "DGA Shared Data-Driven Game Logic Runtime Facade"=========
window.DGA_LogicRuntime = (function () {
  "use strict";

  const stateApi = () => window.DGA_RuntimeState;
  const actionsApi = () => window.DGA_RuntimeActions;
  const syncApi = () => window.DGA_RuntimeSync;
  const rendererApi = () => window.DGA_RuntimeRenderer;

  async function initRuntime(gameMeta, roomObj) {
    teardownRuntime();
    if (!stateApi()?.hasActiveLogic?.(gameMeta)) return false;

    const st = stateApi().getContext();
    const version = ++st.bootVersion;
    st.activeGameMeta = gameMeta;
    st.activeRoom = roomObj || null;
    st.logicConfig = stateApi().parseJsonSafe(gameMeta.logic_config, {});
    st.layoutConfig = stateApi().parseJsonSafe(gameMeta.table_layout_config, {});

    //=========This code for "Request host sync immediately on non-host runtime init and retry until synced"=========
    if (!stateApi().isAuthority()) {
      syncApi()?.requestHostSync?.();
    }
    await stateApi().preloadGameElements(gameMeta.game_id);
    if (version !== st.bootVersion) return false;
    //=========This code for "Request host sync immediately on non-host runtime init and retry until synced"=========

    if (stateApi().isAuthority()) {
      st.masterState = stateApi().buildInitialMasterState();
      actionsApi()?.runTriggers?.("on_game_start", {});
      st.clientView = stateApi().buildViewForSeat(stateApi().getMySeat()?.seat_index ?? null);
      rendererApi()?.renderClientView?.();
      syncApi()?.broadcastStateSync?.([]);
    } else {
      syncApi()?.requestHostSync?.();
      st.syncRetryTimer = setInterval(() => {
        if (!st.clientView && st.activeGameMeta === gameMeta) syncApi()?.requestHostSync?.();
        else { clearInterval(st.syncRetryTimer); st.syncRetryTimer = null; }
      }, 900);
    }
    return true;
  }

  //=========This code for "Teardown Runtime Overlays and Active Cinematics"=========
  function teardownRuntime() {
    window.DGA_RuntimeCinematics?.clearCinematics?.();
    rendererApi()?.clearRuntimeOverlays?.();
    stateApi()?.resetContext?.();
  }
  //=========This code for "Teardown Runtime Overlays and Active Cinematics"=========

  //=========This code for "Host-Authoritative Match Reset Preserving Current Seated Players"=========
  function resetRuntime() {
    const st = stateApi()?.getContext();
    if (!st?.logicConfig || !stateApi()?.isAuthority()) return false;
    st.activeRoom = window.DGA_Loader?.getCurrentRoom?.() || st.activeRoom;
    window.DGA_RuntimeCinematics?.clearCinematics?.();
    rendererApi()?.clearRuntimeOverlays?.();
    window.DGA_CardRenderer?.closeInspectCard?.();
    stateApi()?.clearAllTimers?.();
    document.querySelectorAll("[data-dga-single-used]").forEach((el) => {
      delete el.dataset.dgaSingleUsed;
    });

    st.masterState = stateApi().buildInitialMasterState();
    actionsApi()?.runTriggers?.("on_game_start", {});
    st.clientView = stateApi().buildViewForSeat(stateApi().getMySeat()?.seat_index ?? null);
    rendererApi()?.renderClientView?.([]);
    syncApi()?.broadcastStateSync?.([]);
    return true;
  }
  //=========This code for "Host-Authoritative Match Reset Preserving Current Seated Players"=========

  //=========This code for "Support Extra Context and Radial Actions in Logic Runtime Facade"=========
  function handleContainerClick(containerId, domEl, extraCtx) {
    const st = stateApi()?.getContext();
    if (!st?.logicConfig || !st?.clientView || st.clientView.inputLocked) return false;
    return syncApi()?.sendOrExecuteAction?.("on_container_click", { ...(extraCtx || {}), targetId: containerId }) || false;
  }

  function triggerRadialAction(detail) {
    const st = stateApi()?.getContext();
    if (!st?.logicConfig || !st?.clientView) return false;
    return syncApi()?.sendOrExecuteAction?.("on_radial_action", detail || {}) || false;
  }
  //=========This code for "Support Extra Context and Radial Actions in Logic Runtime Facade"=========

  function handleButtonClick(buttonId, elementRow) {
    const st = stateApi()?.getContext();
    if (!st?.logicConfig || !st?.clientView) return false;
    return syncApi()?.sendOrExecuteAction?.("on_button_click", {
      targetId: buttonId,
      elementId: elementRow?.element_id || null
    }) || false;
  }

  function handleWidgetChange(detail) {
    const st = stateApi()?.getContext();
    if (!st?.logicConfig || !st?.clientView) return false;
    return syncApi()?.sendOrExecuteAction?.("on_widget_change", {
      targetId: detail?.widgetId || detail?.domId,
      value: detail?.value
    }) || false;
  }

  function exportRuntimeSnapshot() {
    const master = stateApi()?.getContext()?.masterState;
    return master ? structuredClone(master) : null;
  }

  function importRuntimeSnapshot(saved) {
    const st = stateApi()?.getContext();
    if (!saved || !st?.logicConfig || !stateApi()?.isAuthority()) return false;
    st.masterState = structuredClone(saved);
    //=========This code for "Ensure pawnZones Map Exists on Snapshot Restore"=========
    if (!st.masterState.pawnZones || typeof st.masterState.pawnZones !== "object") st.masterState.pawnZones = {};
    //=========This code for "Ensure pawnZones Map Exists on Snapshot Restore"=========
    st.clientView = stateApi().buildViewForSeat(stateApi().getMySeat()?.seat_index ?? null);
    rendererApi()?.renderClientView?.([]);
    syncApi()?.broadcastStateSync?.([]);
    return true;
  }

  return {
    hasActiveLogic: (meta) => stateApi()?.hasActiveLogic?.(meta) || false,
    initRuntime,
    resetRuntime,
    teardownRuntime,
    //=========This code for "Expose requestHostSync on DGA_LogicRuntime facade"=========
    requestHostSync: () => syncApi()?.requestHostSync?.(),
    //=========This code for "Expose requestHostSync on DGA_LogicRuntime facade"=========
    receiveBoardUpdate: (payload) => syncApi()?.receiveBoardUpdate?.(payload) || false,
    handleContainerClick,
    handleButtonClick,
    handleWidgetChange,
    triggerRadialAction,
    exportRuntimeSnapshot,
    importRuntimeSnapshot,
    registerAction: (type, handler) => actionsApi()?.registerAction?.(type, handler),
    getMasterState: () => (stateApi()?.isAuthority() && stateApi()?.getContext()?.masterState ? structuredClone(stateApi().getContext().masterState) : null),
    getClientView: () => (stateApi()?.getContext()?.clientView ? structuredClone(stateApi().getContext().clientView) : null)
  };
})();
