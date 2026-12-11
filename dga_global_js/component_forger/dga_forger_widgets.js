//=========This code for "Interactive Widgets Forger Studio and Trigger Integration"=========
window.DGA_ForgerWidgets = function ({ state, $, value, number, clone, currentStack, recordHistory, drawPreview, renderTemplate, openPicker }) {

  function getDefaultWidgetConfig(widgetType) {
    switch (widgetType) {
      case "button":
        return { label_en: "", label_ar: "" };
      case "dropdown":
        return {
          placeholder_en: "Select option...",
          placeholder_ar: "اختر خياراً...",
          default_value: "opt_1",
          options: [
            { value: "opt_1", label_en: "Option 1", label_ar: "الخيار ١" },
            { value: "opt_2", label_en: "Option 2", label_ar: "الخيار ٢" }
          ]
        };
      case "toggle":
        return {
          default_checked: false,
          label_en: "",
          label_ar: "",
          on_label_en: "ON",
          on_label_ar: "تشغيل",
          off_label_en: "OFF",
          off_label_ar: "إيقاف",
          active_color: "#10b981"
        };
      case "counter":
        return {
          default_value: 0,
          min: 0,
          max: 99,
          step: 1,
          prefix_en: "",
          prefix_ar: "",
          suffix_en: "",
          suffix_ar: ""
        };
      default:
        return {};
    }
  }

  //=========This code for "Derive live preview colors and borders from layered borders"=========
  function derivePreviewOptions(template) {
    const stack = template?.layer_stack_config || {};
    const firstTextLayer = (stack.layers || []).find(l => l?.type === "text" && (l.text_en || l.label_en));
    const outerBorder = Array.isArray(stack.borders) && stack.borders.length ? stack.borders[0] : null;
    return {
      labelEn: stack.widget_config?.label_en || firstTextLayer?.text_en || template?.template_id || "Control",
      bgColor: stack.base_color || "#1e293b",
      borderColor: outerBorder?.color || stack.border_color || "#38bdf8",
      textColor: stack.text_color || "#f8fafc",
      borderRadius: stack.border_radius ?? 8,
      previewImageUrl: stack.base_image_url || ""
    };
  }

  //=========This code for "Derive live preview colors and borders from layered borders"=========
  function renderWidgetConfigFields(hostEl, widgetType, config, onConfigChange) {
    if (!hostEl) return;
    hostEl.replaceChildren();

    const grid = document.createElement("div");
    grid.style.cssText = "display: grid; grid-template-columns: 1fr 1fr; gap: 8px; width: 100%; box-sizing: border-box;";

    const makeTextInput = (labelStr, key, placeholderStr = "", spanFull = false) => {
      const wrap = document.createElement("label");
      wrap.style.cssText = "display: flex; flex-direction: column; gap: 3px; font-size: 11px; color: #94a3b8;" + (spanFull ? " grid-column: 1 / -1;" : "");
      wrap.textContent = labelStr;
      const input = document.createElement("input");
      input.type = "text";
      input.placeholder = placeholderStr;
      input.value = config[key] || "";
      input.style.cssText = "height: 32px; background: #0f172a; border: 1px solid #334155; border-radius: 4px; padding: 0 8px; font-size: 12px; color: #f8fafc; box-sizing: border-box; width: 100%;";
      input.addEventListener("input", () => {
        config[key] = input.value;
        onConfigChange();
      });
      wrap.appendChild(input);
      return wrap;
    };

    const makeNumberInput = (labelStr, key, minVal, maxVal, stepVal, defVal = 0) => {
      const wrap = document.createElement("label");
      wrap.style.cssText = "display: flex; flex-direction: column; gap: 3px; font-size: 11px; color: #94a3b8;";
      wrap.textContent = labelStr;
      const input = document.createElement("input");
      input.type = "number";
      if (minVal != null) input.min = String(minVal);
      if (maxVal != null) input.max = String(maxVal);
      if (stepVal != null) input.step = String(stepVal);
      input.value = config[key] != null ? String(config[key]) : String(defVal);
      input.style.cssText = "height: 32px; background: #0f172a; border: 1px solid #334155; border-radius: 4px; padding: 0 8px; font-size: 12px; color: #f8fafc; box-sizing: border-box; width: 100%;";
      input.addEventListener("input", () => {
        config[key] = input.value !== "" ? Number(input.value) : defVal;
        onConfigChange();
      });
      wrap.appendChild(input);
      return wrap;
    };

    if (widgetType === "button") {
      const lEn = makeTextInput("Button Label (English)", "label_en", "e.g. End Turn");
      const lAr = makeTextInput("Button Label (Arabic)", "label_ar", "مثال: إنهاء الدور");
      const tip = document.createElement("small");
      tip.style.cssText = "grid-column: 1 / -1; color: #64748b; font-size: 11px; margin-top: -2px;";
      tip.textContent = "💡 Tip: Leaving both labels empty lets custom text or artwork layers on the template show through cleanly.";
      grid.append(lEn, lAr, tip);
    } else if (widgetType === "dropdown") {
      const pEn = makeTextInput("Placeholder (English)", "placeholder_en", "Select option...");
      const pAr = makeTextInput("Placeholder (Arabic)", "placeholder_ar", "اختر خياراً...");

      const defValWrap = document.createElement("label");
      defValWrap.style.cssText = "grid-column: 1 / -1; display: flex; flex-direction: column; gap: 3px; font-size: 11px; color: #94a3b8;";
      defValWrap.textContent = "Default Selected Value";
      const defSelect = document.createElement("select");
      defSelect.className = "dga_select_input";
      defSelect.style.cssText = "height: 32px; background: #0f172a; border: 1px solid #334155; border-radius: 4px; padding: 0 8px; font-size: 12px; color: #f8fafc; width: 100%; box-sizing: border-box;";

      const refreshDefSelect = () => {
        defSelect.replaceChildren();
        (config.options || []).forEach(o => {
          const opt = document.createElement("option");
          opt.value = o.value;
          opt.textContent = `${o.value} — ${o.label_en || o.label_ar || o.value}`;
          defSelect.appendChild(opt);
        });
        defSelect.value = config.default_value || config.options?.[0]?.value || "";
      };
      refreshDefSelect();

      defSelect.addEventListener("change", () => {
        config.default_value = defSelect.value;
        onConfigChange();
      });
      defValWrap.appendChild(defSelect);

      const choicesWrap = document.createElement("div");
      choicesWrap.style.cssText = "grid-column: 1 / -1; display: flex; flex-direction: column; gap: 6px; margin-top: 4px;";

      const choicesHead = document.createElement("div");
      choicesHead.style.cssText = "display: flex; justify-content: space-between; align-items: center;";
      choicesHead.innerHTML = '<strong style="font-size: 11px; color: #cbd5e1;">📋 Dropdown Choices</strong>';

      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "dga_btn dga_btn_secondary";
      addBtn.textContent = "+ Add Option";
      addBtn.style.cssText = "font-size: 11px; padding: 3px 8px; height: 26px;";

      choicesHead.appendChild(addBtn);
      choicesWrap.appendChild(choicesHead);

      const listContainer = document.createElement("div");
      listContainer.style.cssText = "display: flex; flex-direction: column; gap: 6px;";

      const renderList = () => {
        listContainer.replaceChildren();
        (config.options || []).forEach((opt, idx) => {
          const row = document.createElement("div");
          row.style.cssText = "display: flex; align-items: center; gap: 6px;";

          const idInp = document.createElement("input");
          idInp.type = "text";
          idInp.placeholder = "ID";
          idInp.value = opt.value || "";
          idInp.style.cssText = "width: 80px; height: 30px; background: #0f172a; border: 1px solid #334155; border-radius: 4px; padding: 0 6px; font-size: 11px; color: #f8fafc;";
          idInp.addEventListener("input", () => {
            opt.value = idInp.value.trim();
            refreshDefSelect();
            onConfigChange();
          });

          const enInp = document.createElement("input");
          enInp.type = "text";
          enInp.placeholder = "Label (EN)";
          enInp.value = opt.label_en || "";
          enInp.style.cssText = "flex: 1; min-width: 0; height: 30px; background: #0f172a; border: 1px solid #334155; border-radius: 4px; padding: 0 6px; font-size: 11px; color: #f8fafc;";
          enInp.addEventListener("input", () => {
            opt.label_en = enInp.value;
            refreshDefSelect();
            onConfigChange();
          });

          const arInp = document.createElement("input");
          arInp.type = "text";
          arInp.placeholder = "Label (AR)";
          arInp.value = opt.label_ar || "";
          arInp.style.cssText = "flex: 1; min-width: 0; height: 30px; background: #0f172a; border: 1px solid #334155; border-radius: 4px; padding: 0 6px; font-size: 11px; color: #f8fafc;";
          arInp.addEventListener("input", () => {
            opt.label_ar = arInp.value;
            refreshDefSelect();
            onConfigChange();
          });

          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "dga_btn dga_btn_secondary";
          delBtn.textContent = "🗑️";
          delBtn.style.cssText = "height: 30px; padding: 0 8px; font-size: 11px;";
          delBtn.addEventListener("click", () => {
            config.options.splice(idx, 1);
            renderList();
            refreshDefSelect();
            onConfigChange();
          });

          row.append(idInp, enInp, arInp, delBtn);
          listContainer.appendChild(row);
        });
      };
      renderList();

      addBtn.addEventListener("click", () => {
        config.options = config.options || [];
        const nextIdx = config.options.length + 1;
        config.options.push({
          value: "opt_" + nextIdx,
          label_en: "Option " + nextIdx,
          label_ar: "خيار " + nextIdx
        });
        renderList();
        refreshDefSelect();
        onConfigChange();
      });

      choicesWrap.appendChild(listContainer);
      grid.append(pEn, pAr, defValWrap, choicesWrap);
    } else if (widgetType === "toggle") {
      const stateWrap = document.createElement("label");
      stateWrap.style.cssText = "display: flex; flex-direction: column; gap: 3px; font-size: 11px; color: #94a3b8;";
      stateWrap.textContent = "Default State";
      const stateSelect = document.createElement("select");
      stateSelect.className = "dga_select_input";
      stateSelect.style.cssText = "height: 32px; background: #0f172a; border: 1px solid #334155; border-radius: 4px; padding: 0 8px; font-size: 12px; color: #f8fafc;";
      stateSelect.innerHTML = '<option value="false">Off (Unchecked)</option><option value="true">On (Checked)</option>';
      stateSelect.value = config.default_checked ? "true" : "false";
      stateSelect.addEventListener("change", () => {
        config.default_checked = stateSelect.value === "true";
        onConfigChange();
      });
      stateWrap.appendChild(stateSelect);

      const colorWrap = document.createElement("label");
      colorWrap.style.cssText = "display: flex; flex-direction: column; gap: 3px; font-size: 11px; color: #94a3b8;";
      colorWrap.textContent = "Active Track Color";
      const colorRow = document.createElement("div");
      colorRow.style.cssText = "display: flex; align-items: center; gap: 4px;";
      const colText = document.createElement("input");
      colText.type = "text";
      colText.value = config.active_color || "#10b981";
      colText.style.cssText = "flex: 1; min-width: 0; height: 32px; background: #0f172a; border: 1px solid #334155; border-radius: 4px; padding: 0 8px; font-size: 11px; color: #f8fafc;";
      const colSwatch = document.createElement("input");
      colSwatch.type = "color";
      colSwatch.value = (/^#[0-9a-fA-F]{6}$/.test(config.active_color)) ? config.active_color : "#10b981";
      colSwatch.style.cssText = "width: 32px; height: 32px; padding: 1px; border: 1px solid #334155; border-radius: 4px; background: #0f172a; cursor: pointer;";
      colSwatch.addEventListener("input", () => {
        colText.value = colSwatch.value;
        config.active_color = colSwatch.value;
        onConfigChange();
      });
      colText.addEventListener("input", () => {
        config.active_color = colText.value.trim();
        if (/^#[0-9a-fA-F]{6}$/.test(config.active_color)) colSwatch.value = config.active_color;
        onConfigChange();
      });
      colorRow.append(colText, colSwatch);
      colorWrap.appendChild(colorRow);

      const onEn = makeTextInput("On Label (EN)", "on_label_en", "ON");
      const onAr = makeTextInput("On Label (AR)", "on_label_ar", "تشغيل");
      const offEn = makeTextInput("Off Label (EN)", "off_label_en", "OFF");
      const offAr = makeTextInput("Off Label (AR)", "off_label_ar", "إيقاف");
      const capEn = makeTextInput("Caption (EN)", "label_en", "Optional caption");
      const capAr = makeTextInput("Caption (AR)", "label_ar", "نص توضيحي اختياري");

      grid.append(stateWrap, colorWrap, onEn, onAr, offEn, offAr, capEn, capAr);
    } else if (widgetType === "counter") {
      const sVal = makeNumberInput("Starting Value", "default_value", null, null, null, 0);
      const sMin = makeNumberInput("Minimum Limit", "min", null, null, null, 0);
      const sMax = makeNumberInput("Maximum Limit", "max", null, null, null, 99);
      const sStep = makeNumberInput("Step Increment", "step", 1, null, null, 1);
      const pEn = makeTextInput("Prefix (EN)", "prefix_en", "e.g. + or $");
      const pAr = makeTextInput("Prefix (AR)", "prefix_ar", "مثال: + أو $");
      const sfxEn = makeTextInput("Suffix (EN)", "suffix_en", "e.g. HP or pts");
      const sfxAr = makeTextInput("Suffix (AR)", "suffix_ar", "مثال: نقطة");

      grid.append(sVal, sStep, sMin, sMax, pEn, pAr, sfxEn, sfxAr);
    }

    hostEl.appendChild(grid);
  }

  function mountTemplateWidgetPanel(anchorEl) {
    let panel = document.getElementById("dga_forger_widget_studio_panel");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "dga_forger_widget_studio_panel";
      panel.className = "dga_forger_blueprint_single";
      panel.style.cssText = "margin-top: 12px; border: 1px solid #1e293b; border-radius: 8px; padding: 10px 12px; background: #0b0f19; width: 100%; box-sizing: border-box;";

      const targetAnchor = anchorEl || document.getElementById("dga_forger_tpl_ai_desc_wrap") || document.getElementById("dga_forger_tpl_animate_wrap")?.parentElement || document.getElementById("dga_forger_blueprint_fields");
      if (targetAnchor && targetAnchor.parentNode) {
        targetAnchor.after(panel);
      } else {
        const dockBody = document.querySelector("#dga_forger_blueprint_dock .dga_forger_dock_body");
        if (dockBody) dockBody.appendChild(panel);
      }
    }

    const stack = state.template?.layer_stack_config || {};
    const currentWidgetType = stack.widget_type || "";

    panel.replaceChildren();

    const titleRow = document.createElement("div");
    titleRow.style.cssText = "display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;";
    titleRow.innerHTML = '<strong style="font-size: 12px; color: #e2e8f0;">🎮 Interactive Control & Trigger Studio</strong><small style="color: #64748b; font-size: 11px;">Template Behavior</small>';
    panel.appendChild(titleRow);

    const typeWrap = document.createElement("label");
    typeWrap.style.cssText = "display: flex; flex-direction: column; gap: 4px; font-size: 11px; color: #94a3b8; margin-bottom: 10px;";
    typeWrap.textContent = "Interactive Control Type";

    const typeSelect = document.createElement("select");
    typeSelect.id = "dga_forger_tpl_widget_type";
    typeSelect.className = "dga_select_input";
    typeSelect.style.cssText = "height: 32px; background: #0f172a; border: 1px solid #334155; border-radius: 4px; padding: 0 8px; font-size: 12px; color: #f8fafc; width: 100%; box-sizing: border-box;";
    typeSelect.innerHTML = `
      <option value="">Standard Component (Card / Token / Board / HUD)</option>
      <option value="button">🔘 Action Button (Interactive Template)</option>
      <option value="dropdown">▾ Dropdown Selector (Interactive Template)</option>
      <option value="toggle">🎚️ Toggle Switch (Interactive Template)</option>
      <option value="counter">🔢 Number Counter (− / 0 / +)</option>
    `;
    typeSelect.value = currentWidgetType;
    typeWrap.appendChild(typeSelect);
    panel.appendChild(typeWrap);

    const contentArea = document.createElement("div");
    contentArea.id = "dga_forger_widget_content_area";
    panel.appendChild(contentArea);

    const renderSections = () => {
      contentArea.replaceChildren();
      const selectedType = typeSelect.value;
      if (!selectedType) {
        delete stack.widget_type;
        delete stack.widget_config;
        drawPreview?.();
        return;
      }

      stack.widget_type = selectedType;
      if (!stack.widget_config || typeof stack.widget_config !== "object") {
        stack.widget_config = getDefaultWidgetConfig(selectedType);
      }

      const fieldsContainer = document.createElement("div");
      fieldsContainer.id = "dga_forger_widget_config_fields";
      fieldsContainer.style.cssText = "margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid #1e293b;";
      renderWidgetConfigFields(fieldsContainer, selectedType, stack.widget_config, () => {
        recordHistory?.();
        drawPreview?.();
      });
      contentArea.appendChild(fieldsContainer);

      //=========This code for "Collapsible 6-state trigger panel so Blueprint tabs stay visible"=========
      const triggerDetails = document.createElement("details");
      triggerDetails.open = false;
      triggerDetails.style.cssText = "margin-top: 8px; border: 1px solid #1e293b; border-radius: 6px; padding: 6px 8px; background: #090d15;";

      const triggerSummary = document.createElement("summary");
      triggerSummary.style.cssText = "cursor: pointer; font-size: 12px; font-weight: 600; color: #38bdf8; user-select: none; padding: 2px 0;";
      triggerSummary.textContent = "⚡ 6-State Trigger Animations & Visual Look (Click to expand)";
      //=========This code for "Collapsible 6-state trigger panel so Blueprint tabs stay visible"=========
      triggerDetails.appendChild(triggerSummary);

      const triggerContainer = document.createElement("div");
      triggerContainer.style.cssText = "margin-top: 8px;";
      triggerDetails.appendChild(triggerContainer);

      if (window.DGA_ForgerTriggers?.renderTriggerEditor) {
        window.DGA_ForgerTriggers.renderTriggerEditor(triggerContainer, {
          widgetType: selectedType,
          triggers: stack.triggers,
          previewOptions: derivePreviewOptions(state.template),
          openAssetPicker: openPicker,
          onChange: (newTriggers) => {
            stack.triggers = newTriggers;
            drawPreview?.();
          }
        });
      }
      contentArea.appendChild(triggerDetails);
    };

    typeSelect.addEventListener("change", () => {
      renderSections();
      recordHistory?.();
      drawPreview?.();
    });

    if (currentWidgetType) {
      renderSections();
    }
  }

  function syncTemplateWidgetConfig(stack) {
    if (!stack) return;
    const typeSelect = document.getElementById("dga_forger_tpl_widget_type");
    const val = typeSelect ? typeSelect.value : (stack.widget_type || "");
    if (!val) {
      delete stack.widget_type;
      delete stack.widget_config;
    } else {
      stack.widget_type = val;
      if (!stack.widget_config) stack.widget_config = getDefaultWidgetConfig(val);
      if (!stack.triggers) stack.triggers = window.DGA_AnimPresets?.getDefaultTriggers(val);
    }
  }

  function renderElementWidgetEditor(containerEl, templateRow, payloadData, onPayloadChange) {
    if (!containerEl || !payloadData) return;
    containerEl.replaceChildren();

    const widgetType = payloadData.widget_type || templateRow?.layer_stack_config?.widget_type || "";
    if (!widgetType) return;

    const box = document.createElement("div");
    box.style.cssText = "display: flex; flex-direction: column; gap: 10px; padding: 10px; background: #0b0f19; border: 1px solid #1e293b; border-radius: 8px; width: 100%; box-sizing: border-box;";

    const head = document.createElement("div");
    head.style.cssText = "display: flex; align-items: center; justify-content: space-between;";
    head.innerHTML = `<strong style="font-size: 12px; color: #38bdf8;">🎮 Widget Overrides (${widgetType})</strong>`;
    box.appendChild(head);

    const disLabel = document.createElement("label");
    disLabel.className = "dga_forger_inline_chk";
    disLabel.style.cssText = "display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: #cbd5e1; cursor: pointer;";
    const disInput = document.createElement("input");
    disInput.type = "checkbox";
    disInput.checked = Boolean(payloadData.disabled);
    disInput.addEventListener("change", () => {
      if (disInput.checked) {
        payloadData.disabled = true;
      } else {
        delete payloadData.disabled;
      }
      onPayloadChange?.();
    });
    disLabel.append(disInput, document.createTextNode(" 🔒 Initially Locked / Disabled in Gameplay"));
    box.appendChild(disLabel);

    const config = payloadData.widget_config || (payloadData.widget_config = clone(templateRow?.layer_stack_config?.widget_config || getDefaultWidgetConfig(widgetType)));
    const fieldsHost = document.createElement("div");
    renderWidgetConfigFields(fieldsHost, widgetType, config, () => {
      onPayloadChange?.();
    });
    box.appendChild(fieldsHost);

    containerEl.appendChild(box);
  }

  return {
    getDefaultWidgetConfig,
    mountTemplateWidgetPanel,
    syncTemplateWidgetConfig,
    renderElementWidgetEditor
  };
};
//=========This code for "Interactive Widgets Forger Studio and Trigger Integration"=========
