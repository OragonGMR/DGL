//=========This code for "DGA Logic Runtime: Host Authority & Per-Seat Sync Bridge"=========
window.DGA_RuntimeSync = (function () {
  "use strict";

  const stateApi = () => window.DGA_RuntimeState;
  const ctxState = () => stateApi().getContext();

  //=========This code for "Compact state_sync broadcast with shared publicView and per-seat handsBySeat"=========
  function broadcastStateSync(animEvents) {
    const st = ctxState();
    if (!stateApi().isAuthority() || !st.masterState || !st.activeRoom?.room_id) return;
    if (!st.masterState.epoch) st.masterState.epoch = Date.now();
    st.masterState.version++;
    st.clientView = stateApi().buildViewForSeat(stateApi().getMySeat()?.seat_index ?? null);

    const publicView = stateApi().buildViewForSeat(null);
    const handsBySeat = {};
    stateApi().activeSeats().forEach((s) => {
      const seatView = stateApi().buildViewForSeat(s.seat_index);
      handsBySeat[s.seat_index] = seatView?.myHand || [];
    });

    window.DGA_Supabase?.broadcastRoomEvent?.("dga_board_update", {
      isLogicRuntimeSync: true,
      kind: "state_sync",
      roomId: st.activeRoom.room_id,
      hostId: stateApi().myProfile().id,
      epoch: st.masterState.epoch,
      version: st.masterState.version,
      publicView,
      handsBySeat,
      animEvents: animEvents || []
    });
  }
  //=========This code for "Compact state_sync broadcast with shared publicView and per-seat handsBySeat"=========

  function requestHostSync() {
    const st = ctxState();
    if (stateApi().isAuthority() || !st.activeRoom?.room_id) return;
    window.DGA_Supabase?.broadcastRoomEvent?.("dga_board_update", {
      isLogicRuntimeSync: true,
      kind: "sync_request",
      roomId: st.activeRoom.room_id,
      senderId: stateApi().myProfile().id,
      seatIndex: stateApi().getMySeat()?.seat_index ?? null
    });
  }

  //=========This code for "Enrich Event Context with Dynamic Card Instance Properties"=========
  function buildEnrichedEventContext(rawCtx, seatIndex, userId) {
    const st = ctxState();
    const base = { ...(rawCtx || {}) };
    const instId = base.instanceId;
    const masterInst = instId ? st.masterState?.instances?.[instId] : null;
    //=========This code for "Search Table Containers When Enriching Client Event Context"=========
    let viewInst = null;
    if (!masterInst && instId) {
      viewInst = (st.clientView?.myHand || []).find((item) => item.instanceId === instId) || null;
      if (!viewInst && st.clientView?.containers) {
        for (const c of Object.values(st.clientView.containers)) {
          const hit = Array.isArray(c?.items) ? c.items.find((item) => item.instanceId === instId) : null;
          if (hit) { viewInst = hit; break; }
        }
      }
    }
    //=========This code for "Search Table Containers When Enriching Client Event Context"=========
    const inst = masterInst || viewInst;
    const props = (inst?.props && typeof inst.props === "object") ? inst.props : {};

    return {
      ...props,
      ...base,
      ...(inst ? {
        elementId: inst.elementId || base.elementId || null,
        subtype: inst.subtype || base.subtype || "",
        templateId: inst.templateId || base.templateId || null
      } : {}),
      actorSeat: seatIndex,
      actorUserId: userId
    };
  }

  function sendOrExecuteAction(triggerName, eventCtx) {
    const st = ctxState();
    if (!st.logicConfig) return false;
    const mySeat = stateApi().getMySeat();
    const enrichedCtx = buildEnrichedEventContext(eventCtx, mySeat ? mySeat.seat_index : null, stateApi().myProfile().id);

    //=========This code for "Run Client-Local UI Triggers Locally Before Host Authority Routing"=========
    if (window.DGA_RuntimeActions?.runClientLocalTriggers?.(triggerName, enrichedCtx)) {
      return true;
    }
    //=========This code for "Run Client-Local UI Triggers Locally Before Host Authority Routing"=========

    if (stateApi().isAuthority()) {
      const animEvents = [];
      const matched = window.DGA_RuntimeActions?.runTriggers?.(triggerName, enrichedCtx, animEvents);
      if (matched) {
        st.clientView = stateApi().buildViewForSeat(mySeat?.seat_index ?? null);
        window.DGA_RuntimeRenderer?.renderClientView?.(animEvents);
        broadcastStateSync(animEvents);
      }
      return Boolean(matched);
    }

    if (!mySeat) return false;
    window.DGA_Supabase?.broadcastRoomEvent?.("dga_board_update", {
      isLogicRuntimeSync: true,
      kind: "action_request",
      roomId: st.activeRoom.room_id,
      senderId: stateApi().myProfile().id,
      seatIndex: mySeat.seat_index,
      triggerName,
      eventCtx: enrichedCtx
    });
    return true;
  }

  function receiveBoardUpdate(payload) {
    const st = ctxState();
    //=========This code for "Dispatch Synchronized Stage Cinematics and Interactive Prompts"=========
    if (payload?.isLogicRuntimeCinematic && window.DGA_RuntimeCinematics?.receiveCinematicEvent) {
      return window.DGA_RuntimeCinematics.receiveCinematicEvent(payload);
    }
    //=========This code for "Dispatch Synchronized Stage Cinematics and Interactive Prompts"=========
    if (!payload || !payload.isLogicRuntimeSync || !st.activeRoom || payload.roomId !== st.activeRoom.room_id) return false;

    if (payload.kind === "sync_request" && stateApi().isAuthority() && st.masterState) {
      broadcastStateSync([]);
      return true;
    }

    if (payload.kind === "action_request" && stateApi().isAuthority() && st.masterState) {
      const seat = stateApi().seats().find((s) => s.seat_type === "human" && s.seat_index === payload.seatIndex && s.user_id === payload.senderId);
      if (!seat) return true;
      const animEvents = [];
      const verifiedCtx = buildEnrichedEventContext(payload.eventCtx, seat.seat_index, seat.user_id);
      const matched = window.DGA_RuntimeActions?.runTriggers?.(
        payload.triggerName,
        verifiedCtx,
        animEvents
      );
  //=========This code for "Enrich Event Context with Dynamic Card Instance Properties"=========
      if (matched) {
        st.clientView = stateApi().buildViewForSeat(stateApi().getMySeat()?.seat_index ?? null);
        window.DGA_RuntimeRenderer?.renderClientView?.(animEvents);
        broadcastStateSync(animEvents);
      }
      return true;
    }

    //=========This code for "Reconstruct per-seat view from compact publicView and handsBySeat"=========
    if (payload.kind === "state_sync" && !stateApi().isAuthority()) {
      if (payload.hostId !== st.activeRoom.host_user_id) return true;
      const sameEpoch = !st.clientView?.epoch || !payload.epoch || st.clientView.epoch === payload.epoch;
      if (st.clientView && sameEpoch && payload.version <= st.clientView.version) return true;
      if (!sameEpoch) {
        window.DGA_RuntimeCinematics?.clearCinematics?.();
        window.DGA_CardRenderer?.closeInspectCard?.();
        window.DGA_RuntimeRenderer?.clearRuntimeOverlays?.();
        document.querySelectorAll("[data-dga-single-used]").forEach((el) => {
          delete el.dataset.dgaSingleUsed;
        });
      }
      const baseView = payload.publicView || payload.spectatorView || Object.values(payload.viewsBySeat || {})[0] || null;
      if (Array.isArray(baseView?.seats) && st.activeRoom) {
        st.activeRoom.seats_config = structuredClone(baseView.seats);
      }
      const uid = stateApi().myProfile().id;
      const liveSeat = (Array.isArray(baseView?.seats) ? baseView.seats.find((s) => s.seat_type === "human" && s.user_id === uid) : null) || stateApi().getMySeat();
      const nextView = baseView
        ? {
            ...baseView,
            mySeatIndex: liveSeat ? liveSeat.seat_index : null,
            myHand: liveSeat ? (payload.handsBySeat?.[liveSeat.seat_index] || payload.viewsBySeat?.[liveSeat.seat_index]?.myHand || []) : []
          }
        : null;
      if (nextView) {
        if (payload.epoch) nextView.epoch = payload.epoch;
        st.clientView = nextView;
        window.DGA_RuntimeRenderer?.renderClientView?.(payload.animEvents || []);
      }
      return true;
    }
    //=========This code for "Reconstruct per-seat view from compact publicView and handsBySeat"=========
    return false;
  }

  return {
    broadcastStateSync,
    requestHostSync,
    sendOrExecuteAction,
    receiveBoardUpdate
  };
})();
