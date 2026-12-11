//=========This code for "Canonical table seat anchors"=========
window.DGA_TableSeatAnchors = (function () {
  "use strict";
  const edges=["bottom","top","right","left"];
  //=========This code for "Dynamic outer-border perimeter seat anchor coordinates"=========
  function getSeatAnchorCoords(seatIndex,maxSeats) {
    const bounds = window.DGA_TableViewport?.getTableBounds?.() || { width: 2400, height: 1600 };
    const w = bounds.width, h = bounds.height;
    const count=Math.max(1,Math.min(20,Math.floor(Number(maxSeats)||4))), index=Math.max(1,Math.min(count,Math.floor(Number(seatIndex)||1)));
    if(count<=2)return index===1?{x:w/2,y:h+25,edge:"bottom"}:{x:w/2,y:-25,edge:"top"};
    const edge=edges[(index-1)%4];if(count<=4)return [{x:w/2,y:h+25,edge:"bottom"},{x:w/2,y:-25,edge:"top"},{x:w+78,y:h/2,edge:"right"},{x:-78,y:h/2,edge:"left"}][index-1];
    const lane=Math.floor((index-1)/4), total=Math.floor((count-1-(index-1)%4)/4)+1, fraction=(lane+1)/(total+1);
    if(edge==="bottom" || edge==="top")return {x:130+(w-260)*fraction,y:edge==="bottom"?h+25:-25,edge};
    return {x:edge==="right"?w+78:-78,y:130+(h-260)*fraction,edge};
  }
  //=========This code for "Dynamic outer-border perimeter seat anchor coordinates"=========
  //=========This code for "Perimeter seat badge visibility toggle (default OFF) and shared interactive slot seat badge builder"=========
  let showPerimeterBadges = false;
  let lastRenderedArgs = null;

  function clearSeatAnchors() {
    document.getElementById("dga_table_seat_anchors_layer")?.replaceChildren();
  }

  function setPerimeterSeatBadgesVisible(visible) {
    showPerimeterBadges = Boolean(visible);
    if (!showPerimeterBadges) {
      clearSeatAnchors();
    } else if (lastRenderedArgs) {
      renderSeatAnchors(lastRenderedArgs.maxSeats, lastRenderedArgs.seatsConfig);
    }
  }

  function getPerimeterSeatBadgesVisible() {
    return showPerimeterBadges;
  }

  function getSeatStatusLabel(seat, mine, lang) {
    const isAr = lang === "ar";
    if (mine) {
      return seat.is_host
        ? (isAr ? "المضيف · أنت" : "Host · You")
        : (isAr ? "أنت" : "You");
    }
    if (seat.is_host) return isAr ? "المضيف" : "Host";
    if (seat.seat_type === "bot" || seat.is_bot) return isAr ? "روبوت ذكي" : "AI Bot";
    if (seat.seat_type === "waiting_friend" || !seat.user_id) return isAr ? "في الانتظار" : "Waiting";
    return isAr ? "لاعب" : "Player";
  }

  function buildInteractiveSeatBadge(seatIndex, opts = {}) {
    const seatNum = Math.max(1, Math.floor(Number(seatIndex) || 1));
    const lang = opts.lang || window.DGA_I18n?.getLanguage?.() || "en";
    const profile = window.DGA_Supabase?.getCurrentProfile?.();
    const room = window.DGA_Loader?.getCurrentRoom?.();
    const seats = Array.isArray(opts.seats)
      ? opts.seats
      : (Array.isArray(room?.seats_config) ? room.seats_config : []);

    const defaultSeatName = lang === "ar" ? `مقعد ${seatNum}` : `Seat ${seatNum}`;
    const seat = seats.find((item) => Number(item?.seat_index) === seatNum) || {
      seat_index: seatNum,
      seat_type: "waiting_friend",
      display_name: defaultSeatName
    };

    const mine = Boolean(profile?.id && seat.user_id === profile.id);
    const isBot = Boolean(seat.is_bot || seat.seat_type === "bot");
    const occupied = Boolean(seat.user_id || isBot);
    const rawName = (seat.display_name || seat.username || defaultSeatName).trim();
    const displayName = (isBot ? "🤖 " : "") + rawName;
    const statusText = getSeatStatusLabel(seat, mine, lang);
    const seatPrefix = lang === "ar" ? `مقعد ${seatNum}` : `Seat ${seatNum}`;

    const format = opts.format || "seat_name_status";
    let mainText = `${seatPrefix}: ${displayName}`;
    if (format === "name_status" || format === "name_only") {
      mainText = displayName;
    }

    const isActiveTurn = opts.isActiveTurn !== undefined
      ? Boolean(opts.isActiveTurn)
      : (Number(room?.current_turn_seat_index) === seatNum || seat.is_active_turn === true);

    const shape = opts.shape || "rounded";
    const radiusCss = shape === "pill" ? "999px" : shape === "square" ? "2px" : "8px";
    const bgColor = opts.bgColor || "rgba(15, 23, 42, 0.95)";
    const borderColor = isActiveTurn
      ? "#38bdf8"
      : (opts.borderColor || (mine ? "#f59e0b" : "#d97706"));
    const textColor = opts.textColor || "#f8fafc";
    const statusColor = isActiveTurn ? "#38bdf8" : (opts.statusColor || "#fbbf24");
    const glowCss = isActiveTurn ? "box-shadow:0 0 12px rgba(56, 189, 248, 0.55);" : "box-shadow:0 3px 10px rgba(0, 0, 0, 0.55);";

    //=========This code for "Enforce single-line horizontal layout on slot-attached seat badges"=========
    const badge = document.createElement("button");
    badge.type = "button";
    badge.className = "dga_table_seat_anchor dga_slot_attached_seat_badge" + (isActiveTurn ? " dga_seat_active_turn" : "");
    badge.dataset.seatIndex = String(seatNum);
    badge.style.cssText =
      `display:inline-flex;flex-direction:row;align-items:center;justify-content:center;gap:6px;white-space:nowrap;width:max-content;` +
      `background:${bgColor};border:1.5px solid ${borderColor};border-radius:${radiusCss};` +
      `color:${textColor};padding:4px 11px;font-size:12px;font-weight:700;line-height:1.2;` +
      `opacity:${occupied ? "1" : "0.85"};cursor:pointer;pointer-events:auto;${glowCss}`;
    //=========This code for "Enforce single-line horizontal layout on slot-attached seat badges"=========

    const nameSpan = document.createElement("span");
    nameSpan.textContent = mainText;
    badge.appendChild(nameSpan);

    if (format !== "name_only") {
      const statusSpan = document.createElement("span");
      statusSpan.style.cssText = `color:${statusColor};font-weight:700;font-size:11.5px;`;
      statusSpan.textContent = `(${statusText})`;
      badge.appendChild(statusSpan);
    }

    badge.addEventListener("pointerdown", (e) => {
      if (!window.DGA_LayoutCAD?.isCADActive?.()) e.stopPropagation();
    });
    badge.addEventListener("click", (e) => {
      if (window.DGA_LayoutCAD?.isCADActive?.()) return;
      e.stopPropagation();
      window.DGA_Rooms?.handleSeatBadgeClick?.(seat);
    });

    return badge;
  }

  function renderSeatAnchors(maxSeats, seatsConfig) {
    lastRenderedArgs = { maxSeats, seatsConfig };
    const layer = document.getElementById("dga_table_seat_anchors_layer");
    if (!layer) return;
    layer.replaceChildren();
    if (!showPerimeterBadges) return;

    layer.style.cssText = "position:absolute;inset:0;pointer-events:none";
    const profile = window.DGA_Supabase?.getCurrentProfile?.();
    const room = window.DGA_Loader?.getCurrentRoom?.();
    const seats = Array.isArray(seatsConfig) ? seatsConfig : [];
    const count = Math.max(1, Math.min(20, Math.floor(Number(maxSeats) || 4)));

    for (let i = 1; i <= count; i++) {
      const seat = seats.find((item) => Number(item.seat_index) === i) || {
        seat_index: i,
        seat_type: "waiting_friend",
        display_name: "Seat " + i
      };
      const pos = getSeatAnchorCoords(i, count);
      const badge = document.createElement("button");
      const name = document.createElement("span");
      const role = document.createElement("span");
      badge.type = "button";
      badge.className = "dga_table_seat_anchor";
      badge.dataset.seatIndex = String(i);
      badge.style.cssText = `position:absolute;left:${pos.x}px;top:${pos.y}px;transform:translate(-50%,-50%) rotate(var(--dga-seat-counter-rot, 0deg))`;
      const mine = !!profile?.id && seat.user_id === profile.id;
      name.textContent = `Seat ${i}: ${seat.display_name || "Seat " + i}`;
      role.textContent = mine ? (seat.is_host ? "Host · You" : "You") : seat.is_host ? "Host" : seat.seat_type === "bot" ? "AI Bot" : seat.seat_type === "waiting_friend" ? "Waiting" : "Player";
      if (Number(room?.current_turn_seat_index) === i || seat.is_active_turn === true) badge.classList.add("dga_seat_active_turn");
      badge.append(name, role);
      badge.addEventListener("click", () => window.DGA_Rooms?.handleSeatBadgeClick?.(seat));
      layer.appendChild(badge);
    }
  }

  return {
    getSeatAnchorCoords,
    renderSeatAnchors,
    clearSeatAnchors,
    setPerimeterSeatBadgesVisible,
    getPerimeterSeatBadgesVisible,
    buildInteractiveSeatBadge
  };
  //=========This code for "Perimeter seat badge visibility toggle (default OFF) and shared interactive slot seat badge builder"=========
})();
//=========This code for "Canonical table seat anchors"=========
