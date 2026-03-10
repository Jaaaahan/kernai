import { config } from "../../package.json";
import {
  addModelConfig,
  deleteModelConfig,
  getModelConfigs,
  setDefaultModelConfig,
  updateModelConfig,
  validateModelConfig,
} from "./chat/modelConfig";
import { AIModelConfig } from "./chat/types";

let selectedConfigId: string | null = null;
const HTML_NS = "http://www.w3.org/1999/xhtml";

function getCssVar(name: string): string {
  const win = addon.data.prefs!.window;
  const doc = win.document;
  const rootElement = doc.documentElement;
  if (!rootElement) return "";
  const styles = win.getComputedStyle(rootElement);
  if (!styles) return "";
  return styles.getPropertyValue(name).trim() || "";
}

export async function registerPrefsScripts(_window: Window) {
  if (!addon.data.prefs) {
    addon.data.prefs = {
      window: _window,
      columns: [],
      rows: [],
    };
  } else {
    addon.data.prefs.window = _window;
  }
  initModelConfigUI();
}

function initModelConfigUI() {
  const doc = addon.data.prefs!.window.document;

  renderModelList();

  const addBtn = doc?.querySelector(
    `#zotero-prefpane-${config.addonRef}-models-add`,
  );
  const editBtn = doc?.querySelector(
    `#zotero-prefpane-${config.addonRef}-models-edit`,
  );
  const deleteBtn = doc?.querySelector(
    `#zotero-prefpane-${config.addonRef}-models-delete`,
  );
  const defaultBtn = doc?.querySelector(
    `#zotero-prefpane-${config.addonRef}-models-default`,
  );

  addBtn?.addEventListener("command", () => {
    showModelConfigDialog();
  });

  editBtn?.addEventListener("command", () => {
    if (selectedConfigId) {
      const cfg = getModelConfigs().find((c) => c.id === selectedConfigId);
      if (cfg) showModelConfigDialog(cfg);
    }
  });

  deleteBtn?.addEventListener("command", () => {
    if (selectedConfigId) {
      const configs = getModelConfigs();
      const cfg = configs.find((c) => c.id === selectedConfigId);
      if (cfg && addon.data.prefs!.window.confirm(`Delete "${cfg.name}"?`)) {
        deleteModelConfig(selectedConfigId);
        selectedConfigId = null;
        renderModelList();
        updateButtonStates();
      }
    }
  });

  defaultBtn?.addEventListener("command", () => {
    if (selectedConfigId) {
      setDefaultModelConfig(selectedConfigId);
      renderModelList();
    }
  });
}

function renderModelList() {
  const doc = addon.data.prefs!.window.document;
  const listContainer = doc?.querySelector(`#${config.addonRef}-models-list`);
  const emptyMsg = doc?.querySelector(`#${config.addonRef}-models-empty`);

  if (!listContainer) return;

  const existingItems = listContainer.querySelectorAll(".model-config-item");
  existingItems.forEach((item: Element) => item.remove());

  const configs = getModelConfigs();

  if (configs.length === 0) {
    if (emptyMsg) (emptyMsg as HTMLElement).style.display = "block";
    return;
  }

  if (emptyMsg) (emptyMsg as HTMLElement).style.display = "none";

  configs.forEach((cfg) => {
    const item = doc.createElementNS(HTML_NS, "div") as HTMLElement;
    item.className = "model-config-item";
    item.setAttribute("data-id", cfg.id);

    const itemBg = cfg.isDefault
      ? getCssVar("--model-item-bg-default")
      : getCssVar("--model-item-bg");
    const itemBorder =
      selectedConfigId === cfg.id
        ? getCssVar("--model-item-border-selected")
        : cfg.isDefault
          ? getCssVar("--model-item-border-default")
          : getCssVar("--model-item-border");
    const accentColor = getCssVar("--model-item-accent");
    const secondaryTextColor = getCssVar("--model-item-text-secondary");

    item.style.cssText = `
      padding: 8px 12px;
      margin: 4px 0;
      border-radius: 4px;
      cursor: pointer;
      background: ${itemBg};
      border: 1px solid ${itemBorder};
      display: flex;
      justify-content: space-between;
      align-items: center;
    `;

    const info = doc.createElementNS(HTML_NS, "div") as HTMLElement;
    info.innerHTML = `
      <strong style="font-size: 13px;">${escapeHtml(cfg.name)}</strong>
      ${cfg.isDefault ? `<span style="color: ${accentColor}; font-size: 11px; margin-left: 8px;">★ Default</span>` : ""}
      <div style="font-size: 11px; color: ${secondaryTextColor}; margin-top: 2px;">
        ${escapeHtml(cfg.model)} • ${escapeHtml(new URL(cfg.apiURL).hostname)}
      </div>
    `;

    item.appendChild(info);
    item.addEventListener("click", () => {
      selectedConfigId = cfg.id;
      renderModelList();
      updateButtonStates();
    });

    listContainer.appendChild(item);
  });
}

function updateButtonStates() {
  const doc = addon.data.prefs!.window.document;
  const editBtn = doc?.querySelector(
    `#zotero-prefpane-${config.addonRef}-models-edit`,
  ) as HTMLButtonElement;
  const deleteBtn = doc?.querySelector(
    `#zotero-prefpane-${config.addonRef}-models-delete`,
  ) as HTMLButtonElement;
  const defaultBtn = doc?.querySelector(
    `#zotero-prefpane-${config.addonRef}-models-default`,
  ) as HTMLButtonElement;

  const hasSelection = selectedConfigId !== null;
  if (editBtn) editBtn.disabled = !hasSelection;
  if (deleteBtn) deleteBtn.disabled = !hasSelection;
  if (defaultBtn) defaultBtn.disabled = !hasSelection;
}

function showModelConfigDialog(existingConfig?: AIModelConfig) {
  const isEdit = !!existingConfig;
  const title = isEdit ? "Edit Model Configuration" : "Add Model Configuration";
  const doc = addon.data.prefs!.window.document;
  const win = addon.data.prefs!.window;

  const existingModal = doc.getElementById("model-config-modal-overlay");
  if (existingModal) existingModal.remove();

  const modalBg = getCssVar("--modal-bg");
  const modalTitleColor = getCssVar("--modal-title-color");
  const modalShadow = getCssVar("--modal-shadow");
  const modalOverlay = getCssVar("--modal-overlay");
  const accentColor = getCssVar("--model-item-accent");
  const isDark = !!win?.matchMedia?.("(prefers-color-scheme: dark)")?.matches;
  const defaultBg = isDark ? "#1e1e1e" : "#ffffff";
  const defaultTitleColor = isDark ? "#eeeeee" : "#111111";

  const overlay = doc.createElementNS(HTML_NS, "div") as HTMLElement;
  overlay.id = "model-config-modal-overlay";
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: ${modalOverlay || "rgba(0, 0, 0, 0.42)"};
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10000;
  `;

  const modal = doc.createElementNS(HTML_NS, "div") as HTMLElement;
  modal.style.cssText = `
    background: ${modalBg || defaultBg};
    color: ${modalTitleColor || defaultTitleColor};
    border-radius: 12px;
    padding: 0;
    min-width: 440px;
    max-width: 520px;
    max-height: 85vh;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    box-shadow: ${modalShadow || "0 24px 48px rgba(0, 0, 0, 0.12), 0 2px 4px rgba(0, 0, 0, 0.06)"};
    border: 1px solid ${getCssVar("--modal-input-border") || (isDark ? "#444" : "#e0e0e0")};
    border-top: 3px solid ${accentColor || "#1976d2"};
  `;

  const titleWrap = doc.createElementNS(HTML_NS, "div") as HTMLElement;
  titleWrap.style.cssText = `
    padding: 18px 24px 14px;
    border-bottom: 1px solid ${getCssVar("--divider-bg") || "#eee"};
  `;
  const titleEl = doc.createElementNS(HTML_NS, "h3") as HTMLElement;
  titleEl.textContent = title;
  titleEl.style.cssText = `
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    letter-spacing: -0.02em;
    color: ${modalTitleColor || defaultTitleColor};
  `;
  titleWrap.appendChild(titleEl);
  modal.appendChild(titleWrap);

  const contentWrap = doc.createElementNS(HTML_NS, "div") as HTMLElement;
  contentWrap.style.cssText = `
    padding: 16px 24px 18px;
    flex: 1;
    min-height: 0;
    overflow: auto;
  `;

  const providerPresets = [
    { name: "— Select a preset —", apiURL: "", model: "", placeholder: "" },
    { name: "OpenAI", apiURL: "https://api.openai.com/v1/", model: "gpt-5-mini", placeholder: "sk-..." },
    { name: "Anthropic", apiURL: "https://api.anthropic.com/v1/", model: "claude-sonnet-4.5", placeholder: "sk-ant-..." },
    { name: "Google AI (Gemini)", apiURL: "https://generativelanguage.googleapis.com/v1beta/openai/", model: "gemini-2.5-flash", placeholder: "AIza..." },
    { name: "Mistral AI", apiURL: "https://api.mistral.ai/v1/", model: "mistral-large-latest", placeholder: "" },
    { name: "OpenRouter", apiURL: "https://openrouter.ai/api/v1/", model: "openai/gpt-5-mini", placeholder: "sk-or-..." },
    { name: "Groq", apiURL: "https://api.groq.com/openai/v1/", model: "openai/gpt-oss-120b", placeholder: "gsk_..." },
    { name: "DeepSeek", apiURL: "https://api.deepseek.com/v1/", model: "deepseek-chat", placeholder: "sk-..." },
    { name: "xAI (Grok)", apiURL: "https://api.x.ai/v1/", model: "grok-4.1-fast", placeholder: "xai-..." },
    { name: "Together AI", apiURL: "https://api.together.xyz/v1/", model: "openai/gpt-oss-120b", placeholder: "" },
    { name: "Ollama (Local)", apiURL: "http://localhost:11434/v1/", model: "qwen3-vl:8b-thinking-q8_0", placeholder: "(optional)" },
    { name: "OpenAI Compatible", apiURL: "http://seerai.com:1234/v1/", model: "local-model", placeholder: "(optional)" },
  ];

  const labelColor = getCssVar("--modal-label-color");
  const inputBg = getCssVar("--modal-input-bg");
  const inputBorder = getCssVar("--modal-input-border");
  const inputFocusBorder = getCssVar("--modal-input-focus-border");
  const inputText = getCssVar("--modal-input-text");
  const sectionLabelColor = getCssVar("--modal-section-label");
  const addSectionLabel = (text: string, first = false) => {
    const el = doc.createElementNS(HTML_NS, "div") as HTMLElement;
    el.textContent = text;
    el.style.cssText = `
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: ${sectionLabelColor || "#888"};
      margin-top: ${first ? "0" : "14px"};
      margin-bottom: 6px;
    `;
    contentWrap.appendChild(el);
  };
  const labelStyle = `
    display: block;
    font-size: 13px;
    font-weight: 500;
    color: ${labelColor || defaultTitleColor};
    margin-bottom: 4px;
  `;
  const inputStyle = `
    width: 100%;
    padding: 10px 12px;
    border: 1px solid ${inputBorder || (isDark ? "#444" : "#ddd")};
    border-radius: 7px;
    font-size: 14px;
    margin-bottom: 12px;
    box-sizing: border-box;
    transition: border-color 0.2s, box-shadow 0.2s;
    background: ${inputBg || (isDark ? "#2d2d2d" : "#ffffff")};
    color: ${inputText || defaultTitleColor};
  `;
  const selectStyle = `
    width: 100%;
    padding: 10px 12px;
    border: 1px solid ${inputBorder || (isDark ? "#444" : "#ddd")};
    border-radius: 7px;
    font-size: 14px;
    margin-bottom: 12px;
    box-sizing: border-box;
    background: ${inputBg || (isDark ? "#2d2d2d" : "#ffffff")};
    color: ${inputText || defaultTitleColor};
    cursor: pointer;
    transition: border-color 0.2s, box-shadow 0.2s;
  `;

  const inputs: Record<string, HTMLInputElement> = {};

  if (!isEdit) {
    addSectionLabel("Preset", true);
    const presetLabel = doc.createElementNS(HTML_NS, "label") as HTMLElement;
    presetLabel.textContent = "Provider Preset";
    presetLabel.style.cssText = labelStyle;
    contentWrap.appendChild(presetLabel);

    const presetSelect = doc.createElementNS(HTML_NS, "select") as HTMLSelectElement;
    presetSelect.style.cssText = selectStyle;

    providerPresets.forEach((preset, idx) => {
      const option = doc.createElementNS(HTML_NS, "option") as HTMLOptionElement;
      option.value = String(idx);
      option.textContent = preset.name;
      presetSelect.appendChild(option);
    });

    presetSelect.addEventListener("change", () => {
      const idx = parseInt(presetSelect.value);
      const preset = providerPresets[idx];
      if (preset && idx > 0) {
        if (inputs.name && !inputs.name.value) inputs.name.value = preset.name;
        if (inputs.apiURL) inputs.apiURL.value = preset.apiURL;
        if (inputs.model) inputs.model.value = preset.model;
        if (inputs.apiKey) inputs.apiKey.placeholder = preset.placeholder || "API Key";
      }
    });

    contentWrap.appendChild(presetSelect);

    const dividerBg = getCssVar("--divider-bg");
    const dividerTextBg = getCssVar("--divider-text-bg");
    const dividerTextColor = getCssVar("--divider-text-color");
    const divider = doc.createElementNS(HTML_NS, "div") as HTMLElement;
    divider.style.cssText = `
      border-top: 1px dashed ${dividerBg};
      margin: 6px 0 14px 0;
      position: relative;
    `;
    const dividerText = doc.createElementNS(HTML_NS, "span") as HTMLElement;
    dividerText.textContent = "or fill manually";
    dividerText.style.cssText = `
      position: absolute;
      top: -9px;
      left: 50%;
      transform: translateX(-50%);
      background: ${dividerTextBg};
      padding: 0 14px;
      font-size: 11px;
      font-weight: 500;
      color: ${dividerTextColor};
      letter-spacing: 0.02em;
    `;
    divider.appendChild(dividerText);
    contentWrap.appendChild(divider);
  }

  addSectionLabel("Connection", isEdit);

  const fields = [
    { id: "name", label: "Name", placeholder: "My OpenAI Config", value: existingConfig?.name || "", type: "text" },
    { id: "apiURL", label: "API URL", placeholder: "https://api.openai.com/v1/", value: existingConfig?.apiURL || "https://api.openai.com/v1/", type: "text" },
    { id: "apiKey", label: "API Key", placeholder: "sk-...", value: existingConfig?.apiKey || "", type: "password" },
    { id: "model", label: "Model", placeholder: "gpt-4o-mini", value: existingConfig?.model || "gpt-4o-mini", type: "text" },
  ];

  fields.forEach((field) => {
    if (field.id === "model") {
      addSectionLabel("Model", false);
    }
    const label = doc.createElementNS(HTML_NS, "label") as HTMLElement;
    label.textContent = field.label;
    label.style.cssText = labelStyle;
    contentWrap.appendChild(label);

    const input = doc.createElementNS(HTML_NS, "input") as HTMLInputElement;
    input.type = field.type;
    input.placeholder = field.placeholder;
    input.value = field.value;
    input.style.cssText = inputStyle;
    input.id = `model-config-${field.id}`;
    inputs[field.id] = input;
    contentWrap.appendChild(input);

    const focusBorder = inputFocusBorder || (isDark ? "#64b5f6" : "#1976d2");
    input.addEventListener("focus", () => {
      input.style.borderColor = focusBorder;
      input.style.boxShadow = `0 0 0 2px ${focusBorder}40`;
      input.style.outline = "none";
    });
    input.addEventListener("blur", () => {
      input.style.borderColor = inputBorder;
      input.style.boxShadow = "none";
    });
  });

  addSectionLabel("Limits", false);
  const rlLabel = doc.createElementNS(HTML_NS, "label") as HTMLElement;
  rlLabel.textContent = "Rate Limit";
  rlLabel.style.cssText = labelStyle;
  contentWrap.appendChild(rlLabel);

  const rlContainer = doc.createElementNS(HTML_NS, "div") as HTMLElement;
  rlContainer.style.cssText = `
    display: flex;
    gap: 12px;
    margin-bottom: 16px;
  `;

  const rlTypeSelect = doc.createElementNS(HTML_NS, "select") as HTMLSelectElement;
  rlTypeSelect.style.cssText = selectStyle;
  rlTypeSelect.style.marginBottom = "0";
  rlTypeSelect.style.flex = "1";
  const rlTypes = [
    { value: "concurrency", label: "Concurrency (Simultaneous)" },
    { value: "rpm", label: "RPM (Requests / Minute)" },
    { value: "tpm", label: "TPM (Tokens / Minute)" },
  ];
  rlTypes.forEach((t) => {
    const opt = doc.createElementNS(HTML_NS, "option") as HTMLOptionElement;
    opt.value = t.value;
    opt.textContent = t.label;
    if (existingConfig?.rateLimit?.type === t.value) opt.selected = true;
    rlTypeSelect.appendChild(opt);
  });
  rlContainer.appendChild(rlTypeSelect);

  const rlValueInput = doc.createElementNS(HTML_NS, "input") as HTMLInputElement;
  rlValueInput.type = "number";
  rlValueInput.min = "1";
  rlValueInput.placeholder = "Limit";
  rlValueInput.value = existingConfig?.rateLimit?.value
    ? String(existingConfig.rateLimit.value)
    : "5";
  rlValueInput.style.cssText = inputStyle;
  rlValueInput.style.marginBottom = "0";
  rlValueInput.style.flex = "1";
  rlValueInput.addEventListener("focus", () => {
    rlValueInput.style.borderColor = inputFocusBorder;
    rlValueInput.style.outline = "none";
  });
  rlValueInput.addEventListener("blur", () => {
    rlValueInput.style.borderColor = inputBorder;
  });
  rlContainer.appendChild(rlValueInput);
  contentWrap.appendChild(rlContainer);

  const reLabel = doc.createElementNS(HTML_NS, "label") as HTMLElement;
  reLabel.textContent = "Reasoning Effort (for o1/o3/reasoning models)";
  reLabel.style.cssText = labelStyle;
  contentWrap.appendChild(reLabel);

  const reSelect = doc.createElementNS(HTML_NS, "select") as HTMLSelectElement;
  reSelect.style.cssText = selectStyle;
  reSelect.style.marginBottom = "0";
  const reOptions = [
    { value: "", label: "Disabled (Use Provider Default)" },
    { value: "low", label: "Low" },
    { value: "medium", label: "Medium" },
    { value: "high", label: "High" },
  ];
  reOptions.forEach((opt) => {
    const option = doc.createElementNS(HTML_NS, "option") as HTMLOptionElement;
    option.value = opt.value;
    option.textContent = opt.label;
    if (
      existingConfig?.reasoningEffort === opt.value ||
      (!existingConfig?.reasoningEffort && opt.value === "")
    ) {
      option.selected = true;
    }
    reSelect.appendChild(option);
  });
  contentWrap.appendChild(reSelect);

  const errorBg = getCssVar("--modal-error-bg");
  const errorText = getCssVar("--modal-error-text");
  const errorContainer = doc.createElementNS(HTML_NS, "div") as HTMLElement;
  errorContainer.style.cssText = `
    color: ${errorText};
    font-size: 12px;
    margin-top: 16px;
    margin-bottom: 4px;
    display: none;
    padding: 10px 14px;
    background: ${errorBg};
    border-radius: 8px;
    border-left: 4px solid ${errorText};
  `;
  contentWrap.appendChild(errorContainer);

  const buttonContainer = doc.createElementNS(HTML_NS, "div") as HTMLElement;
  buttonContainer.style.cssText = `
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 12px;
    margin-top: 16px;
    padding-top: 14px;
    border-top: 1px solid ${getCssVar("--divider-bg") || "#eee"};
  `;

  const btnBg = getCssVar("--modal-btn-bg");
  const btnHoverBg = getCssVar("--modal-btn-hover-bg");
  const btnText = getCssVar("--modal-btn-text");
  const btnPrimaryBg = getCssVar("--modal-btn-primary-bg");
  const btnPrimaryHoverBg = getCssVar("--modal-btn-primary-hover-bg");
  const btnPrimaryText = getCssVar("--modal-btn-primary-text");
  const btnBorder = getCssVar("--modal-input-border");

  const cancelBtn = doc.createElementNS(HTML_NS, "button") as HTMLButtonElement;
  cancelBtn.textContent = "Cancel";
  cancelBtn.style.cssText = `
    appearance: none;
    -moz-appearance: none;
    -webkit-appearance: none;
    box-sizing: border-box;
    margin: 0;
    height: 36px;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 10px 18px;
    border: 1px solid ${btnBorder};
    border-radius: 7px;
    background: ${btnBg};
    color: ${btnText};
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: background 0.2s, border-color 0.2s;
  `;
  cancelBtn.addEventListener("mouseenter", () => {
    cancelBtn.style.background = btnHoverBg;
  });
  cancelBtn.addEventListener("mouseleave", () => {
    cancelBtn.style.background = btnBg;
  });
  cancelBtn.addEventListener("click", () => {
    overlay.remove();
  });

  const saveBtn = doc.createElementNS(HTML_NS, "button") as HTMLButtonElement;
  saveBtn.textContent = isEdit ? "Save Changes" : "Add Configuration";
  saveBtn.style.cssText = `
    appearance: none;
    -moz-appearance: none;
    -webkit-appearance: none;
    box-sizing: border-box;
    margin: 0;
    height: 36px;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 10px 18px;
    border: none;
    border-radius: 7px;
    background: ${btnPrimaryBg};
    color: ${btnPrimaryText};
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s, transform 0.1s;
  `;
  saveBtn.addEventListener("mouseenter", () => {
    saveBtn.style.background = btnPrimaryHoverBg;
  });
  saveBtn.addEventListener("mouseleave", () => {
    saveBtn.style.background = btnPrimaryBg;
  });
  saveBtn.addEventListener("click", () => {
    const newConfig = {
      name: inputs.name.value.trim(),
      apiURL: inputs.apiURL.value.trim(),
      apiKey: inputs.apiKey.value.trim(),
      model: inputs.model.value.trim(),
      rateLimit: {
        type: rlTypeSelect.value as "tpm" | "rpm" | "concurrency",
        value: parseInt(rlValueInput.value) || 5,
      },
      ...(reSelect.value && {
        reasoningEffort: reSelect.value as "low" | "medium" | "high",
      }),
    };

    const errors = validateModelConfig(newConfig);
    if (errors.length > 0) {
      errorContainer.textContent = errors.join("\n");
      errorContainer.style.display = "block";
      return;
    }

    if (isEdit && existingConfig) {
      updateModelConfig(existingConfig.id, newConfig);
    } else {
      addModelConfig(newConfig);
    }

    overlay.remove();
    renderModelList();
    updateButtonStates();
  });

  buttonContainer.appendChild(cancelBtn);
  buttonContainer.appendChild(saveBtn);
  contentWrap.appendChild(buttonContainer);
  modal.appendChild(contentWrap);

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove();
  });

  const handleEscape = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      overlay.remove();
      win.removeEventListener("keydown", handleEscape);
    }
  };
  win.addEventListener("keydown", handleEscape);

  overlay.appendChild(modal);
  const container = doc.body || doc.documentElement;
  if (container) container.appendChild(overlay);

  inputs.name.focus();
}

function escapeHtml(text: string): string {
  const div = addon.data.prefs!.window.document.createElementNS(
    HTML_NS,
    "div",
  ) as HTMLElement;
  div.textContent = text;
  return div.innerHTML as string;
}
