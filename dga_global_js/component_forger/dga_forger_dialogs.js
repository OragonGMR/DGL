"use strict";
window.DGA_ForgerDialogs = function ({ state, $, value, button, field, select, syncTemplate, cardSkeleton, handleError, applyInspector, applyAnimation, updateMiniPreview, loadPicker }) {
  function createDialogs() {
    const create=(id,title,body)=>{
      const modal=document.createElement("div");modal.id=id;modal.className="dga_forger_modal dga_hidden";modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");
      modal.innerHTML=`<div class="dga_forger_dialog"><div class="dga_forger_row"><strong>${title}</strong><button type="button" class="dga_btn dga_btn_danger dga_forger_close" aria-label="Close">X</button></div>${body}</div>`;
      modal.querySelector(".dga_forger_close").onclick=()=>closeDialog(id);modal.onpointerdown=(e)=>{if(e.target===modal)closeDialog(id);};document.body.appendChild(modal);
    };
    //=========This code for "Base pattern configuration modal"=========
    create("dga_forger_pattern_modal","Configure Base Pattern",`<strong id="dga_pattern_name"></strong><div class="dga_forger_grid"><div id="dga_pattern_fields" class="dga_forger_col"></div><div style="display:flex;justify-content:center;align-items:start"><canvas id="dga_pattern_preview" width="220" height="220" style="width:220px;height:220px;max-width:100%;border:1px solid #475569"></canvas></div></div><div class="dga_forger_row">${button("dga_pattern_reset","↺ Reset Defaults")}${button("dga_pattern_apply","✅ Apply Pattern","dga_btn_primary")}${button("dga_pattern_cancel","Cancel")}</div>`);$("dga_forger_pattern_modal").style.zIndex="13200";
    //=========This code for "Card borders studio dialog"=========
    create("dga_forger_borders_modal","Card Borders Studio",`<div class="dga_forger_grid"><div><div class="dga_forger_row"><strong>Border Layers (Outer → Inner)</strong>${button("dga_borders_add","+ Add Border Layer")}</div><div id="dga_borders_list" style="max-height:56vh;overflow:auto;display:grid;gap:7px"></div></div><div><strong>Live Preview</strong><canvas id="dga_borders_preview" style="display:block;width:min(100%,300px);height:auto;margin:8px auto"></canvas></div></div><div class="dga_forger_row">${button("dga_borders_apply","✅ Apply Borders","dga_btn_primary")}${button("dga_borders_cancel","Cancel")}</div>`);$("dga_forger_borders_modal").style.zIndex="13100";
    //=========This code for "Card borders studio dialog"=========
    //=========This code for "Base pattern configuration modal"=========
    //=========This code for "Searchable component forger and AI workflow guide"=========
    create("dga_forger_help_modal","Component Forger & AI Batch Workflow",`<input id="dga_forger_help_search" class="dga_text_input" placeholder="Search guide..." style="width:100%;box-sizing:border-box"><div id="dga_forger_help_content"><section><h3>Studio Docks &amp; Shortcuts</h3><p>Pin docks with 📌. Drag Z-stack rows to reorder from Z1 (Front) to the back. Shift+Click or drag a marquee to select multiple layers. The gold prime layer is the alignment anchor. Double-click for the radial Alignment and Transform menu. Alt+Drag clones; Ctrl+Z/Y undo and redo; Delete removes selected layers.</p></section><section><h3>Layer Types &amp; Dynamic IDs</h3><p>Image layers use a fixed Static URL or a Dynamic Slot keyed by Element ID. Text zones use their Zone Key and data field, including bilingual _en/_ar values and inline [icon:slug] icons. Custom fonts are discovered in the game's /fonts/ folder, including .ttf files.</p><p>Icon Arrays arrange dynamic icons in a Linear Stack or Curved Arc, anchored at Start or Center. An optional socket sits behind each icon. Supply an array of slugs or a numeric count using the default icon.</p><p>Weather provides 24 presets. Light provides 32 presets with Continuous, Periodic, or Random timers.</p></section><section><h3>Working with AI to Generate Hundreds of Cards</h3><p>1. Create and save a template and its layer IDs. 2. Upload named artwork and icons to the game Storage folders. 3. Copy the AI prompt and ask for a JSON array of cards. 4. Review IDs and filenames, then import the array in Component Elements Forger. Review unmatched assets and save again after uploading them.</p></section></div>${button("dga_forger_help_copy_prompt","📋 Copy AI Batch-Card Prompt")}<span id="dga_forger_help_status" role="status"></span>`);
    $("dga_forger_btn_help").setAttribute("aria-label","Open Component Forger guide");$("dga_forger_btn_help").style.cssText="border-radius:50%;width:32px;height:32px;padding:0";$("dga_forger_btn_help").onclick=()=>showDialog("dga_forger_help_modal");$("dga_forger_help_search").oninput=()=>{const q=value("dga_forger_help_search").trim().toLowerCase();$("dga_forger_help_content").querySelectorAll("section").forEach(s=>s.hidden=!!q && !s.textContent.toLowerCase().includes(q));};
    $("dga_forger_help_copy_prompt").onclick=async()=>{try{syncTemplate();const prompt="Generate a JSON array of cards for this template. Give each card a unique element_id, preserve template_id, element_category, element_subtype and quantity_in_box. Fill dynamic_art slots with exact filenames and payload_data with the required bilingual keys and icon arrays or counts. For dynamic_art filenames use card_art, icons, tokens, or maps_and_tiles. Icon array slugs resolve as <slug>.png in icons or card_art; exact filename or game_id_ prefixed filename is accepted. Do not invent database columns or include markdown.\n\nACTIVE TEMPLATE:\n"+JSON.stringify(state.template,null,2)+"\n\nCARD SKELETON:\n"+JSON.stringify(cardSkeleton(),null,2);await navigator.clipboard.writeText(prompt);$("dga_forger_help_status").textContent=" AI prompt copied.";}catch(e){handleError(e);}};
    //=========This code for "Tabbed searchable Component Forger reference"=========
    {const modal=$("dga_forger_help_modal"),dialog=modal.querySelector(".dga_forger_dialog"),header=dialog.firstElementChild,search=$("dga_forger_help_search"),content=$("dga_forger_help_content");dialog.style.cssText="width:min(880px,95vw);max-height:90vh;display:flex;flex-direction:column;gap:10px;overflow:hidden";header.style.cssText="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #1e293b;padding-bottom:8px";search.placeholder="Search features, shortcuts, layer types, or JSON keys...";
      const filterBar=document.createElement("div");filterBar.style.cssText="display:grid;gap:8px;flex:0 0 auto;background:#0b0f19";search.before(filterBar);filterBar.appendChild(search);const tabs=document.createElement("div");tabs.className="dga_forger_row";filterBar.appendChild(tabs);const topics=[["all","All"],["blueprint","1. Blueprint & Faces"],["layers","2. Layers & Sockets"],["elements","3. Elements & Draw Bags"],["canvas","4. Canvas & Shortcuts"],["fx","5. Effects & Animation"],["ai","6. AI & Table Contract"]];let active="all";topics.forEach(([id,label])=>{const b=document.createElement("button");b.type="button";b.className="dga_btn dga_btn_secondary dga_forger_help_tab";b.textContent=label;b.dataset.topic=id;b.onclick=()=>{active=id;filter();};tabs.appendChild(b);});
      content.style.cssText="overflow-y:auto;display:grid;gap:10px;padding-right:4px;min-height:0";content.innerHTML=`
<section data-topic="blueprint"><h3>1. 🎴 Card Blueprint &amp; Faces</h3>
<div class="dga_help_subcard"><h4>Identity and geometry</h4><ul><li>Give the template a unique <code class="dga_kw_key">template_id</code>. Quick Size Presets: <code class="dga_kw_val">750x1050</code> Card, <code class="dga_kw_val">256x256</code> Token, <code class="dga_kw_val">400x400</code> Tile, <code class="dga_kw_val">1200x1200</code> Board.</li><li>Shapes: <code class="dga_kw_val">rect</code>, <code class="dga_kw_val">rounded_rect</code>, <code class="dga_kw_val">circle</code>, <code class="dga_kw_val">hex</code>, <code class="dga_kw_val">polygon</code>. Tile snap metadata: <code class="dga_kw_val">none</code>, <code class="dga_kw_val">fixed_board</code>, <code class="dga_kw_val">square_grid</code>, <code class="dga_kw_val">hex_grid</code>.</li></ul></div>
<div class="dga_help_subcard"><h4>Four folder tabs</h4><ul><li><code class="dga_kw_asset">Background &amp; Borders</code>: base color, 14 procedural patterns, base image URL and layered borders.</li><li><code class="dga_kw_asset">Typography</code>: font family and <code class="dga_kw_asset">/fonts/</code> discovery for <code class="dga_kw_val">.ttf/.otf/.woff/.woff2</code>.</li><li><code class="dga_kw_asset">Back</code>: editing face and back modes <code class="dga_kw_val">templated</code>, <code class="dga_kw_val">mirror_front</code>, <code class="dga_kw_val">static_url</code>. Templated mode opens the back face and uses an opaque fallback for supported transparent front colors.</li><li><code class="dga_kw_asset">Shadows</code>: outer and inner shadows.</li></ul><p>After <code class="dga_kw_asset">Save Template</code>, reload an open game room to fetch the updated <code class="dga_kw_key">dga_card_templates</code> record.</p></div></section>
<section data-topic="layers"><h3>2. 📚 Ordered Z-Stack, Layers &amp; Template-Linked Interactive Sockets</h3><p><code class="dga_kw_val">Z1</code> is frontmost; drag rows to reorder and use visibility checkboxes and preview category toggles.</p><div class="dga_help_subcard"><h4>Layer types</h4><ol>
<li><strong>Image:</strong> <code class="dga_kw_val">static_url</code> or <code class="dga_kw_key">dynamic_art</code>, <code class="dga_kw_key">primary_art_url</code>, <code class="dga_kw_key">secondary_art_url</code>; non-destructive crop and <code class="dga_kw_val">contain</code>, <code class="dga_kw_val">cover</code>, or <code class="dga_kw_val">stretch</code> framing.</li>
<li><strong>Text Zone:</strong> bilingual <code class="dga_kw_key">&lt;id&gt;_en</code> / <code class="dga_kw_key">&lt;id&gt;_ar</code> or <code class="dga_kw_val">static</code> text, <code class="dga_kw_key">[icon:slug]</code> tokens, box fill/border and shadows.</li>
<li><strong>Pattern / Shape:</strong> movable, resizable procedural shapes powered by <code class="dga_kw_fn">DGA_FXEngine</code>.</li>
<li><strong>Icon Array &amp; Group Repeater:</strong> <code class="dga_kw_val">linear</code> or <code class="dga_kw_val">arc</code> layout with optional socket art; repeat a group with <code class="dga_kw_key">repeat_mode: "group"</code> and <code class="dga_kw_key">source_group_id</code>.</li>
<li><strong>Interactive Socket:</strong> <code class="dga_kw_key">type: "socket"</code> layers are synchronized to socket records with a <code class="dga_kw_key">socket_id</code>. Kinds: <code class="dga_kw_val">card_slot</code>, <code class="dga_kw_val">token_station</code>, <code class="dga_kw_val">snap_connector</code>, <code class="dga_kw_val">deck_zone</code>. Choose <code class="dga_kw_key">match_template_id</code> to match a template’s proportions, or leave the socket freeform. Width and height can be linked in the template inspector; Element Studio can snap a custom socket to a template ratio. Sockets are omitted from card art and mounted as DOM zones on forged components; game logic must handle interactions.</li>
<li><strong>Weather &amp; Light:</strong> schema-driven effects; see Section 5.</li></ol></div></section>
<section data-topic="elements"><h3>3. 🃏 Component Elements Forger, Draw Bags &amp; Asset Storage</h3><div class="dga_help_subcard"><h4>Elements and overrides</h4><ul><li><code class="dga_kw_key">dga_game_elements</code> records such as <code class="dga_kw_val">card</code>, <code class="dga_kw_val">token</code>, <code class="dga_kw_val">draw_bag</code>, <code class="dga_kw_val">tile</code>, <code class="dga_kw_val">playmat</code>, <code class="dga_kw_val">board</code>, <code class="dga_kw_val">dice</code> and <code class="dga_kw_val">marker</code> reference a shared <code class="dga_kw_key">template_id</code>, with <code class="dga_kw_key">primary_art_url</code>, <code class="dga_kw_key">secondary_art_url</code>, <code class="dga_kw_key">quantity_in_box</code> and <code class="dga_kw_key">payload_data</code>.</li><li>Element Studio stores supported visual adjustments in <code class="dga_kw_key">layer_overrides</code> (opacity, animation, shadows and framing without changing shared geometry) and element-only <code class="dga_kw_key">custom_layers</code> placed with <code class="dga_kw_key">insert_after_template_index</code>.</li></ul></div><div class="dga_help_subcard"><h4>Draw Bags</h4><p>Draw Bags save with category <code class="dga_kw_val">draw_bag</code>, a subtype (defaulting to <code class="dga_kw_val">draw_bag</code>) and <code class="dga_kw_key">component_kind</code> set to <code class="dga_kw_val">draw_bag</code>. Element Studio stores <code class="dga_kw_key">bag_items</code>, <code class="dga_kw_key">draw_mode</code> (<code class="dga_kw_val">random_without_replacement</code> or <code class="dga_kw_val">random_with_replacement</code>) and <code class="dga_kw_key">auto_refill_on_empty</code>. These fields describe a bag; game logic must implement and validate drawing, depletion and refilling.</p></div><div class="dga_help_subcard"><h4>Asset storage</h4><p>Under <code class="dga_kw_asset">dga_assets/dga_games/&lt;game_id&gt;/</code>, folders include <code class="dga_kw_asset">card_art</code>, <code class="dga_kw_asset">icons</code>, <code class="dga_kw_asset">tokens</code>, <code class="dga_kw_asset">maps_and_tiles</code>, <code class="dga_kw_asset">covers</code>, <code class="dga_kw_asset">wireframes</code> and <code class="dga_kw_asset">fonts</code>. Asset pickers and importers use specific folder lists.</p></div></section>
<section data-topic="canvas"><h3>4. 🎛️ Canvas, Grouping, Grid &amp; Shortcuts</h3><div class="dga_help_subcard"><ul><li>Marquee or <code class="dga_kw_asset">Shift+Click</code> selects multiple layers; gold <code class="dga_kw_val">PRIME</code> is the alignment anchor and cyan marks secondary selections. <code class="dga_kw_fn">DGA_Grouping</code> supports single-level groups.</li><li>Use eight resize handles and rotation: <code class="dga_kw_asset">Shift</code> locks drag axis or snaps rotation to 15°, <code class="dga_kw_asset">Alt+Drag</code> clones, and <code class="dga_kw_asset">Alt+Resize</code> scales from center.</li><li>Grid and snap use <code class="dga_kw_fn">DGA_ForgerGridHelper</code>; double-click opens the radial wheel. <code class="dga_kw_asset">Ctrl+Z</code> / <code class="dga_kw_asset">Ctrl+Y</code> undo/redo; <code class="dga_kw_asset">Delete</code> removes selection.</li></ul></div></section>
<section data-topic="fx"><h3>5. ✨ Schema-Driven Weather, Lighting &amp; CSS Animation Engine</h3><div class="dga_help_subcard"><h4>A. Dynamic Weather (24 Presets)</h4><ul><li>Each weather, lighting and pattern preset defines its own <code class="dga_kw_key">schema</code> and <code class="dga_kw_key">defaults</code>; available controls vary by preset.</li><li>Inspect <code class="dga_kw_fn">DGA_FXEngine.getFxDefinition()</code> and extend via <code class="dga_kw_fn">registerCustomFX()</code>.</li></ul></div><div class="dga_help_subcard"><h4>B. Dynamic Lighting (32 Presets)</h4><ul><li>Lighting schemas expose controls for effects such as fire, rays, portals, lightning and aurora.</li><li>Use <code class="dga_kw_fn">DGA_FXEngine.registerCustomFX()</code> for custom presets.</li></ul></div><div class="dga_help_subcard"><h4>C. Schema-Driven CSS Animations (22 Built-In + Custom @keyframes)</h4><ul><li>Layer settings use <code class="dga_kw_key">anim_params</code> and <code class="dga_kw_val">--dga-anim-&lt;key&gt;</code> variables.</li><li>Inspect <code class="dga_kw_fn">DGA_CardRenderer.getAnimationDefinition()</code>; extend with <code class="dga_kw_fn">registerCustomAnimation()</code>. Live effects appear in previews and inspection; ordinary rendered cards can be static snapshots.</li></ul></div></section>
<section data-topic="ai"><h3>6. 🤖 AI Card &amp; Component Contract Pipeline</h3><div class="dga_help_subcard"><h4>1. Batch Card Generation</h4><ol><li>Save the template and dynamic art and bilingual slots.</li><li>Use <code class="dga_kw_asset">Copy AI Batch-Card Prompt</code> and <code class="dga_kw_asset">Copy Card Skeleton</code> to prepare an AI request.</li><li>Review generated JSON and use <code class="dga_kw_asset">📥 Import &amp; Save Batch JSON</code>.</li></ol></div>
<div class="dga_help_subcard"><h4>2. Game Logic &amp; Table Mounting</h4><ol><li>Save components and use <code class="dga_kw_asset">📋 Copy AI Contract</code> to describe the game's saved templates and components.</li><li>Use each <code class="dga_kw_key">element_id</code> and socket DOM ID <code class="dga_kw_key">&lt;domId&gt;__&lt;socket_id&gt;</code>. Kinds include <code class="dga_kw_val">card_slot</code>, <code class="dga_kw_val">token_station</code>, <code class="dga_kw_val">snap_connector</code> and <code class="dga_kw_val">deck_zone</code>.</li><li>Bind game logic to components mounted with <code class="dga_kw_fn">DGA_TableViewport.mountForgedComponent()</code>; mounting zones alone does not implement rules. For <code class="dga_kw_val">draw_bag</code> components, use the exported <code class="dga_kw_key">draw_bag_config</code> and implement the draw and refill rules in game code.</li></ol></div>
<div class="dga_help_subcard"><h4>3. Visual Fidelity &amp; Table Rendering Rules (Cards, Playmats, Tokens, Tiles &amp; Maps)</h4><ul><li><strong>Render Forger designs 1:1:</strong> PNGs include template <code class="dga_kw_key">shape</code>, <code class="dga_kw_key">borders</code>, <code class="dga_kw_key">border_radius</code> and transparent corners. After applying art, remove placeholder <code class="dga_kw_val">border</code>, hardcoded <code class="dga_kw_val">border-radius</code> and fallback colors or stripes; avoid clipping.</li><li><strong>Preserve aspect ratio:</strong> match slot dimensions to <code class="dga_kw_key">canvas_width</code> / <code class="dga_kw_key">canvas_height</code>; use <code class="dga_kw_val">background-size: 100% 100%</code> for matching slots instead of cropping with <code class="dga_kw_val">cover</code>.</li><li><strong>Hidden card stubs:</strong> pass both <code class="dga_kw_key">template_id</code> and <code class="dga_kw_key">game_id</code> (e.g. <code class="dga_kw_key">{ template_id, game_id }</code>) to <code class="dga_kw_fn">DGA_CardRenderer.renderCardBackToDataURL()</code> so template and game context can be resolved.</li><li><strong>Use forged sockets:</strong> <code class="dga_kw_fn">DGA_TableViewport.mountForgedComponent()</code> creates zones at percentage coordinates with IDs <code class="dga_kw_key">&lt;domId&gt;__&lt;socket_id&gt;</code>; wire their interactions in game code.</li></ul></div>
<pre id="dga_forger_help_skeleton_preview" tabindex="0" style="overflow:auto;max-height:260px;background:#06090e;padding:10px;border:1px solid #1e293b;border-radius:6px;white-space:pre-wrap"></pre></section>`;
      content.querySelectorAll("section").forEach(s=>s.style.cssText="background:#111827;border:1px solid #1e293b;border-radius:8px;padding:12px 14px;display:grid;gap:8px");const copy=document.createElement("button");copy.type="button";copy.className="dga_btn dga_btn_secondary";copy.textContent="📋 Copy Card Skeleton";$("dga_forger_help_copy_prompt").after(copy);copy.onclick=async()=>{try{syncTemplate();await navigator.clipboard.writeText(JSON.stringify(cardSkeleton(),null,2));$("dga_forger_help_status").textContent=" Card skeleton copied.";}catch(e){handleError(e);}};
      function filter(){const q=search.value.trim().toLowerCase();content.querySelectorAll("section").forEach(s=>{const visible=(active==="all" || s.dataset.topic===active) && (!q || s.textContent.toLowerCase().includes(q));s.hidden=!visible;s.style.display=visible?"grid":"none";});tabs.querySelectorAll("button").forEach(b=>b.classList.toggle("dga_tab_active",b.dataset.topic===active));}search.oninput=filter;$("dga_forger_btn_help").onclick=()=>{syncTemplate();$("dga_forger_help_skeleton_preview").textContent=JSON.stringify(cardSkeleton(),null,2);search.value="";active="all";filter();showDialog("dga_forger_help_modal");};}
    document.addEventListener("keydown",event=>{if(event.key==="Escape" && !$("dga_forger_help_modal").classList.contains("dga_hidden"))closeDialog("dga_forger_help_modal");});
    create("dga_forger_element_inspector_modal","Element Inspector",`<div id="dga_forger_inspector_fields" class="dga_forger_grid"></div><div class="dga_forger_row">${button("dga_forger_inspector_apply","Apply", "dga_btn_primary")}${button("dga_forger_inspector_cancel","Cancel")}</div>`);
    create("dga_forger_copy_template_modal","📋 Copy / Duplicate Template",`<div class="dga_forger_grid" style="display:grid;gap:10px;min-width:320px;max-width:460px;box-sizing:border-box"><label style="display:grid;gap:4px"><strong>Source Template</strong><select id="dga_forger_copy_tpl_source" class="dga_select_input" style="width:100%"></select></label><label style="display:grid;gap:4px"><strong>New Template ID</strong><input id="dga_forger_copy_tpl_id" class="dga_text_input" style="width:100%" placeholder="e.g. dga_my_game_tpl_copy"><small style="color:#94a3b8">Unique identifier (snake_case)</small></label><label style="display:grid;gap:4px"><strong>New Card Type (Subtype)</strong><input id="dga_forger_copy_tpl_type" class="dga_text_input" style="width:100%" placeholder="e.g. standard_cards"></label><span id="dga_forger_copy_tpl_status" role="status" style="font-size:12px;color:#f87171"></span></div><div class="dga_forger_row" style="margin-top:8px">${button("dga_forger_copy_tpl_apply","📋 Duplicate & Edit","dga_btn_primary")}${button("dga_forger_copy_tpl_cancel","Cancel")}</div>`);$("dga_forger_copy_template_modal").style.zIndex="13300";
    
    //=========This code for "Modular compact animation studio dialog"=========
    create("dga_forger_animation_modal","🎬 Animation Studio",`
<div class="dga_anim_studio_container">
  <div class="dga_anim_studio_body">
    <!-- LEFT COLUMN: Large Live Preview Stage & Info Card -->
    <div class="dga_anim_left_column">
      <div class="dga_anim_stage_box">
        <div id="dga_forger_anim_envelope"></div>
      </div>
      <div class="dga_anim_stage_card">
        <div class="dga_anim_stage_info">
          <div><strong id="dga_forger_anim_badge" class="dga_anim_badge">Active: None</strong></div>
          <p id="dga_forger_anim_description" class="dga_anim_desc">No animation is applied.</p>
        </div>
        <div class="dga_anim_stage_meta">
          <span>✨ Large real-time preview with compound stacking</span>
        </div>
      </div>
    </div>

    <!-- RIGHT COLUMN: Controls, Tabs, Tracks, Presets, Scrubber -->
    <div class="dga_anim_right_column">
      <div class="dga_anim_tab_bar">
        <button type="button" class="dga_btn dga_anim_tab_btn dga_tab_active" id="dga_anim_tab_btn_presets">✨ Presets Studio</button>
        <button type="button" class="dga_btn dga_btn_secondary dga_anim_tab_btn" id="dga_anim_tab_btn_timeline">⏱️ Keyframe Timeline</button>
      </div>
      <div class="dga_anim_panes_body">
        <!-- TAB 1: PRESETS STUDIO -->
        <div id="dga_anim_pane_presets" class="dga_anim_pane">
          <!-- Track Manager for Multi-Track Preset Stacking -->
          <div class="dga_anim_tracks_manager" id="dga_anim_tracks_manager">
            <div class="dga_anim_tracks_header">
              <span class="dga_anim_tracks_title">
                <span>📚 Stacked Animation Tracks</span>
                <span class="dga_anim_tracks_count" id="dga_anim_tracks_count">1</span>
              </span>
              <button type="button" class="dga_anim_btn_add_track" id="dga_anim_btn_add_track">
                <span>+ Add Track</span>
              </button>
            </div>
            <div class="dga_anim_tracks_pills_list" id="dga_anim_tracks_pills_list"></div>
          </div>
          <div class="dga_anim_category_bar">
            <span class="dga_anim_cat_label">Category:</span>
            <button type="button" class="dga_anim_cat_pill dga_anim_cat_active" data-cat="all">All</button>
            <button type="button" class="dga_anim_cat_pill" data-cat="movement">Movement 🏃</button>
            <button type="button" class="dga_anim_cat_pill" data-cat="light">Light &amp; Glow ✨</button>
            <button type="button" class="dga_anim_cat_pill" data-cat="scale">Scale &amp; Breathe 💫</button>
          </div>
          <div class="dga_anim_row_preset">
            ${select("Animation Preset","dga_forger_anim_preset",[["","none"]])}
          </div>
          <div class="dga_forger_grid dga_anim_timing_grid">
            ${field("Duration (s)","dga_forger_anim_duration","number",'min="0.01" step="0.1"')}
            ${field("Delay (s)","dga_forger_anim_delay","number",'step="0.1"')}
            ${select("Speed Curve / Easing","dga_forger_anim_ease_preset",[["cubic-bezier(0.42, 0, 0.58, 1)","Slow → Fast → Slow (ease-in-out)"],["cubic-bezier(0.42, 0, 1, 1)","Slow Start (ease-in)"],["cubic-bezier(0, 0, 0.58, 1)","Gentle Settle (ease-out)"],["linear","Linear"],["cubic-bezier(0.34, 1.56, 0.64, 1)","Spring Overshoot"]])}
            ${field("Intensity / Motion Scale (%)","dga_forger_anim_amp","number",'min="50" max="250" step="5" value="100"')}
            ${select("Direction","dga_forger_anim_dir",[["alternate","alternate"],["normal","normal"],["reverse","reverse"]])}
            ${select("Repeat","dga_forger_anim_iter",[["infinite","infinite"],["1","1"]])}
          </div>
          <div id="dga_anim_dynamic_section" class="dga_anim_dynamic_section" style="display:none">
            <div class="dga_anim_section_heading">🎛️ Preset Parameters</div>
            <div id="dga_forger_anim_dynamic_params" class="dga_forger_grid"></div>
          </div>
          
          <!-- Collapsible Speed Curve & Opacity Envelope with Bezier Inputs -->
          <details id="dga_anim_curve_details" class="dga_anim_advanced_details">
            <summary>📈 Speed Curve &amp; Opacity Envelope (Interactive Scrubber)</summary>
            <div class="dga_anim_curve_container">
              <div class="dga_anim_timeline_card">
                <div class="dga_anim_timeline_header">
                  <strong>Interactive Speed &amp; Opacity Curve</strong>
                  <span class="dga_anim_timeline_sub">Click or drag canvas to scrub timeline playhead</span>
                </div>
                <canvas id="dga_forger_anim_timeline" width="600" height="130" style="width:100%;height:120px;background:#0d131f;touch-action:none;border-radius:6px;border:1px solid #1e293b"></canvas>
                <div class="dga_anim_timeline_legend">
                  <span>🔵 Blue: Speed Curve (Easing)</span>
                  <span>🟠 Amber: Opacity Fade</span>
                </div>
              </div>
              
              <div class="dga_anim_bezier_grid">
                <input type="hidden" id="dga_forger_anim_ease">
                ${field("X1 (Start Time)","dga_forger_bezier_x1","number",'min="0" max="1" step="0.01"')}
                ${field("Y1 (Start Slope)","dga_forger_bezier_y1","number",'step="0.05"')}
                ${field("X2 (End Time)","dga_forger_bezier_x2","number",'min="0" max="1" step="0.01"')}
                ${field("Y2 (End Slope)","dga_forger_bezier_y2","number",'step="0.05"')}
              </div>
              
              <div class="dga_anim_fades_grid">
                ${field("Fade-In (%)","dga_forger_anim_fade_in","range",'min="0" max="50"')}
                ${field("Fade-Out (%)","dga_forger_anim_fade_out","range",'min="0" max="50"')}
              </div>
            </div>
          </details>
        </div>

        <!-- TAB 2: KEYFRAME TIMELINE -->
        <div id="dga_anim_pane_timeline" class="dga_anim_pane" style="display:none">
          <div class="dga_timeline_container">
            <!-- Transport & Global Timeline Settings -->
            <div class="dga_timeline_transport_card">
              <div class="dga_timeline_transport_top">
                <label class="dga_timeline_enable_label">
                  <input type="checkbox" id="dga_timeline_enabled">
                  <strong>⏱️ Enable Keyframe Timeline</strong>
                </label>
                <div class="dga_timeline_play_controls">
                  ${button("dga_timeline_btn_play","▶ Play","dga_btn_primary dga_timeline_btn_play")}
                  <span class="dga_timeline_time_display" id="dga_timeline_time_display">0.0s / 4.0s (0%)</span>
                </div>
              </div>
              <div class="dga_forger_grid dga_timeline_timing_grid">
                ${field("Duration (s)","dga_timeline_duration","number",'min="0.1" step="0.1" value="4.0"')}
                ${select("Speed Curve / Easing","dga_timeline_easing",[["ease-in-out","Slow → Fast → Slow (ease-in-out)"],["ease-in","Slow Start (ease-in)"],["ease-out","Gentle Settle (ease-out)"],["linear","Linear (steady)"],["cubic-bezier(0.34, 1.56, 0.64, 1)","Spring Overshoot"]])}
                ${select("Direction","dga_timeline_direction",[["alternate","alternate"],["normal","normal"],["reverse","reverse"]])}
                ${select("Repeat","dga_timeline_repeat",[["infinite","infinite"],["1","1 (Once)"]])}
              </div>
            </div>

            <!-- Interactive Visual Timeline Scrubber & Track -->
            <div class="dga_timeline_track_card">
              <div class="dga_timeline_track_header">
                <span class="dga_timeline_track_title">🎬 Timeline Track (<span id="dga_timeline_kf_count">3</span> Keyframes)</span>
                <span class="dga_timeline_track_sub">Click or drag needle to scrub • Click ◆ diamond to inspect</span>
              </div>
              <div class="dga_timeline_ruler">
                <span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span>
              </div>
              <div class="dga_timeline_track_bar" id="dga_timeline_track_bar">
                <div class="dga_timeline_track_progress" id="dga_timeline_track_progress"></div>
                <div class="dga_timeline_pins_layer" id="dga_timeline_pins_layer"></div>
                <div class="dga_timeline_playhead" id="dga_timeline_playhead">
                  <div class="dga_timeline_playhead_head"></div>
                  <div class="dga_timeline_playhead_line"></div>
                </div>
              </div>
            </div>

            <!-- Keyframe Actions Toolbar -->
            <div class="dga_timeline_actions_bar">
              <div class="dga_timeline_actions_left">
                ${button("dga_timeline_btn_prev_kf","◀ Prev","dga_btn_secondary dga_timeline_btn_action")}
                ${button("dga_timeline_btn_next_kf","Next ▶","dga_btn_secondary dga_timeline_btn_action")}
                ${button("dga_timeline_btn_add_kf","+ 🔷 Add Keyframe","dga_timeline_btn_add_kf")}
              </div>
              <div class="dga_timeline_actions_right">
                ${button("dga_timeline_btn_del_kf","🗑️ Delete Keyframe","dga_btn_danger dga_timeline_btn_del_kf")}
              </div>
            </div>

            <!-- Selected Keyframe Property Inspector Card -->
            <div class="dga_timeline_kf_card" id="dga_timeline_kf_card">
              <div class="dga_timeline_kf_card_header">
                <strong id="dga_timeline_selected_kf_title">Selected Keyframe: #1 (at 0%)</strong>
                <span class="dga_timeline_kf_tag">Active Milestone</span>
              </div>
              <div class="dga_forger_grid dga_timeline_props_grid">
                ${field("Time (%)","dga_kf_time","number",'min="0" max="100" step="1"')}
                ${field("Position X (px)","dga_kf_x","number",'step="1"')}
                ${field("Position Y (px)","dga_kf_y","number",'step="1"')}
                ${field("Rotation (°)","dga_kf_rotate","number",'min="-360" max="360" step="1"')}
                ${field("Width (px)","dga_kf_width","number",'min="1" step="1"')}
                ${field("Height (px)","dga_kf_height","number",'min="1" step="1"')}
                ${field("Opacity (%)","dga_kf_opacity","number",'min="0" max="100" step="1" value="100"')}
                ${field("Glow Bloom (%)","dga_kf_glow","number",'min="0" max="100" step="1" value="0"')}
              </div>
              <div class="dga_timeline_glow_color_row">
                <label>Glow Color: <input type="color" id="dga_kf_glow_color" value="#38bdf8"></label>
                <span class="dga_timeline_hint">✨ Stacks simultaneously with Presets Studio tracks</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="dga_forger_row dga_anim_footer">
        ${button("dga_forger_anim_cancel","Cancel")}
        ${button("dga_forger_anim_apply","Apply Animation","dga_btn_primary")}
      </div>
    </div>
  </div>
</div>`);

    // Make Animation Studio draggable across the screen
    const animModal = $("dga_forger_animation_modal");
    if (animModal) {
      animModal.onpointerdown = null; // Do not close on outside clicks
      const animDialog = animModal.querySelector(".dga_forger_dialog");
      const animHeader = animDialog?.querySelector(".dga_forger_row:first-child");
      if (animHeader && animDialog) {
        animHeader.title = "Drag to reposition window";
        let isDragging = false, startX = 0, startY = 0, initLeft = 0, initTop = 0;
        animHeader.addEventListener("pointerdown", (e) => {
          if (e.target.closest("button, input, select")) return;
          isDragging = true;
          animHeader.style.cursor = "grabbing";
          try { animHeader.setPointerCapture(e.pointerId); } catch (_) {}
          const rect = animDialog.getBoundingClientRect();
          animDialog.style.transform = "none";
          animDialog.style.left = rect.left + "px";
          animDialog.style.top = rect.top + "px";
          startX = e.clientX;
          startY = e.clientY;
          initLeft = rect.left;
          initTop = rect.top;
          e.preventDefault();
        });
        animHeader.addEventListener("pointermove", (e) => {
          if (!isDragging) return;
          const dx = e.clientX - startX, dy = e.clientY - startY;
          const maxLeft = Math.max(10, window.innerWidth - animDialog.offsetWidth - 10);
          const maxTop = Math.max(10, window.innerHeight - animDialog.offsetHeight - 10);
          animDialog.style.left = Math.max(10, Math.min(maxLeft, initLeft + dx)) + "px";
          animDialog.style.top = Math.max(10, Math.min(maxTop, initTop + dy)) + "px";
        });
        const stopDrag = (e) => {
          if (!isDragging) return;
          isDragging = false;
          animHeader.style.cursor = "grab";
          try { animHeader.releasePointerCapture(e.pointerId); } catch (_) {}
        };
        animHeader.addEventListener("pointerup", stopDrag);
        animHeader.addEventListener("pointercancel", stopDrag);
      }
    }
    //=========This code for "Normalize and clamp Bezier settings"=========
    const bezierNames=["x1","y1","x2","y2"], bezierDefault=[.42,0,.58,1];
    function clampBezier(index,raw){const n=Number(raw);return Number.isFinite(n) && raw!==""?(index%2===0?Math.max(0,Math.min(1,n)):n):bezierDefault[index];}
    const loadBezier=(raw,preset=false)=>{const m=String(raw || "").match(/^cubic-bezier\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/i);const vals=m && m.slice(1).every((part)=>Number.isFinite(Number(part)))?m.slice(1).map(Number):(preset && raw==="linear"?[0,0,1,1]:bezierDefault);bezierNames.forEach((n,i)=>{const el=$("dga_forger_bezier_"+n);if(el)el.value=clampBezier(i,String(vals[i]));});updateBezier();};
    function updateBezier(commit=false){const easingInput=$("dga_forger_anim_ease");if(!easingInput)return;const vals=bezierNames.map((n,i)=>{const input=$("dga_forger_bezier_"+n),v=clampBezier(i,input?input.value:bezierDefault[i]);if(commit && input)input.value=v;return v;});easingInput.value="cubic-bezier("+vals.join(", ")+")";}
    state.updateBezier=()=>updateBezier(true);
    state.loadBezier=loadBezier;
    ["x1","y1","x2","y2"].forEach((n)=>$("dga_forger_bezier_"+n)?.addEventListener("input",()=>{updateBezier();updateMiniPreview();}));
    //=========This code for "Normalize and clamp Bezier settings"=========

    //=========This code for "Modular Animation Studio Sub-Tabs"=========
    const btnPresets=$("dga_anim_tab_btn_presets"), btnTimeline=$("dga_anim_tab_btn_timeline"), panePresets=$("dga_anim_pane_presets"), paneTimeline=$("dga_anim_pane_timeline");
    function switchAnimTab(tab){
      state.currentAnimTab = tab;
      if(tab==="presets"){
        btnPresets?.classList.add("dga_tab_active");btnPresets?.classList.remove("dga_btn_secondary");
        btnTimeline?.classList.remove("dga_tab_active");btnTimeline?.classList.add("dga_btn_secondary");
        if(panePresets)panePresets.style.display="block";if(paneTimeline)paneTimeline.style.display="none";
        updateMiniPreview();
      }else{
        btnTimeline?.classList.add("dga_tab_active");btnTimeline?.classList.remove("dga_btn_secondary");
        btnPresets?.classList.remove("dga_tab_active");btnPresets?.classList.add("dga_btn_secondary");
        if(panePresets)panePresets.style.display="none";if(paneTimeline)paneTimeline.style.display="block";
        updateMiniPreview();
      }
    }
    btnPresets?.addEventListener("click",()=>switchAnimTab("presets"));
    btnTimeline?.addEventListener("click",()=>switchAnimTab("timeline"));
    state.switchAnimTab=switchAnimTab;

    // Toggle listener for curve details so canvas refreshes immediately when opened
    $("dga_anim_curve_details")?.addEventListener("toggle",(e)=>{if(e.target.open)updateMiniPreview();});
    //=========This code for "Modular Animation Studio Sub-Tabs"=========

    //=========This code for "Font folder in asset picker"=========
    create("dga_forger_asset_picker_modal","Storage Asset Picker",`${select("Subfolder","dga_forger_asset_folder",["card_art","icons","templates","tokens","maps_and_tiles","covers","wireframes","fonts"].map((x)=>[x,x]))}<div id="dga_forger_asset_status"></div><div class="dga_forger_assets" id="dga_forger_asset_list"></div>`);
    //=========This code for "Font folder in asset picker"=========
    //=========This code for "Close unpinned properties dock"=========
    $("dga_forger_inspector_cancel").onclick=()=>{const dock=$("dga_forger_properties_dock");if(dock && dock.dataset.pinned!=="true"){dock.dataset.open="false";dock.dgaDisplay();}};
    //=========This code for "Close unpinned properties dock"=========
    $("dga_forger_inspector_apply").onclick=()=>applyInspector(true);
    $("dga_forger_anim_cancel").onclick=()=>closeDialog("dga_forger_animation_modal");
    $("dga_forger_anim_apply").onclick=applyAnimation;
    //=========This code for "Preview animation easing and intensity changes"=========
    $("dga_forger_anim_ease_preset").onchange=()=>{ state.loadBezier(value("dga_forger_anim_ease_preset"),true); updateMiniPreview(); };
    ["preset","duration","delay","dir","iter","fade_in","fade_out","amp"].forEach((key)=>$("dga_forger_anim_"+key)?.addEventListener("input",updateMiniPreview));
    //=========This code for "Preview animation easing and intensity changes"=========
    $("dga_forger_asset_folder").onchange=loadPicker;
  }
  //=========This code for "Stop live FX when closing its studio"=========
  function closeDialog(id) { $(id)?.classList.add("dga_hidden"); if(id==="dga_forger_animation_modal")cancelAnimationFrame(state.animationFrame);if(id==="dga_forger_fx_modal")$(id)?.querySelectorAll("canvas").forEach((canvas)=>canvas.dgaStopFX?.()); }
  //=========This code for "Stop live FX when closing its studio"=========
  function showDialog(id) { $(id).classList.remove("dga_hidden"); }
  return { createDialogs, closeDialog, showDialog };
};
