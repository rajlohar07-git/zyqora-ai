const BACKEND_URL = "";

const TOOL_CONFIG = {
  chat: {
    label: "AI Chat",
    instruction: "Give a clear, helpful, well-structured answer in simple language matching the user's language.",
    chips: [
      "Explain how AI works in simple words",
      "Write a polite reply message",
      "Give me 5 daily study tips"
    ]
  },
  video: {
    label: "AI Video",
    instruction: "Create a short video plan with an opening hook, 3-4 clear scenes, visuals, and voiceover notes.",
    chips: [
      "Create a 60-second story video plan",
      "Give a mystery video concept with scenes",
      "Plan a motivational short video"
    ]
  },
  reel: {
    label: "Reel Script",
    instruction: "Write a punchy short-form Reel/Shorts script with Hook (0-3s), Body lines, and Call to Action.",
    chips: [
      "Write a 20-second reel script on productivity",
      "Create a relatable creator reel script",
      "Write a fast-paced tip reel script"
    ]
  }
};

let activeTool = "chat";
/** @type {Array<{toolLabel: string, time: string, prompt: string, text: string}>} */
let historyItems = [];

const toolButtons = document.querySelectorAll("[data-tool]");
const chipsBox = document.getElementById("chipsBox");
const promptInput = /** @type {HTMLTextAreaElement | HTMLInputElement | null} */ (document.getElementById("promptInput"));
const generateBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById("generateBtn"));
const clearBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById("clearBtn"));
const outputBox = document.getElementById("outputBox");
const copyBtn = document.getElementById("copyBtn");
const historyList = document.getElementById("historyList");

function renderChips() {
  if (!chipsBox || !promptInput) return;
  const cfg = TOOL_CONFIG[activeTool] || TOOL_CONFIG.chat;
  chipsBox.innerHTML = "";
  cfg.chips.forEach((/** @type {string} */ text) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip-btn";
    btn.textContent = text;
    btn.addEventListener("click", () => {
      promptInput.value = text;
      promptInput.focus();
    });
    chipsBox.appendChild(btn);
  });
}

/**
 * @param {string} toolName
 */
function setActiveTool(toolName) {
  activeTool = toolName === "chat" || toolName === "video" || toolName === "reel" ? toolName : "chat";
  toolButtons.forEach((btn) => {
    const el = /** @type {HTMLElement} */ (btn);
    el.classList.toggle("active", el.dataset.tool === activeTool);
  });
  renderChips();
}

/**
 * @param {string} tool
 * @param {string} prompt
 * @returns {string}
 */
function buildFallbackOutput(tool, prompt) {
  if (tool === "video") {
    return `[AI Video — Starter Draft]\nTopic: ${prompt}\n\n• Hook (0–5s): Ek strong sawal ya chaukane wali line se shuru karo.\n• Scene 1: Main idea ka simple visual aur short voiceover.\n• Scene 2: Ek real example ya twist dikhao.\n• Ending: Clear takeaway ke saath video close karo.`;
  }
  if (tool === "reel") {
    return `[Reel Script — Starter Draft]\nTopic: ${prompt}\n\n• Hook (0–3s): "Ek minute ruk kar yeh suno..."\n• Main Lines: 2-3 tez, seedhi aur relatable lines jo topic samjhayein.\n• Ending / CTA: "Aise hi aur tips ke liye follow/save kar lo."`;
  }
  return `[AI Chat — Starter Draft]\nPrompt: ${prompt}\n\n• Main Point: Is vishay ko aasan bhasha mein step-by-step samjho.\n• Action Step: Pehle sabse zaroori 1 kaam se shuru karo aur regular rakho.\n• Tip: Chhote target banaoge toh kaam aasan lagega.`;
}

/**
 * @param {string} tool
 * @param {string} prompt
 * @returns {Promise<string>}
 */
async function fetchRealAiOutput(tool, prompt) {
  const cfg =
    tool === "chat" || tool === "video" || tool === "reel"
      ? TOOL_CONFIG[tool]
      : TOOL_CONFIG.chat;

  if (!BACKEND_URL) {
    return buildFallbackOutput(tool, prompt);
  }

  const response = await fetch(BACKEND_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      tool,
      instruction: cfg.instruction,
      prompt
    })
  });

  if (!response.ok) {
    throw new Error("Backend request failed");
  }

  const data = await response.json();
  if (!data || typeof data.reply !== "string" || !data.reply) {
    throw new Error("Empty reply from backend");
  }
  return data.reply;
}

/**
 * @param {string} tool
 * @param {string} prompt
 * @param {string} text
 */
function saveToHistory(tool, prompt, text) {
  const cfg =
    tool === "chat" || tool === "video" || tool === "reel"
      ? TOOL_CONFIG[tool]
      : TOOL_CONFIG.chat;
  const timeNow = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  historyItems.unshift({
    toolLabel: cfg.label,
    time: timeNow,
    prompt,
    text
  });
  historyItems = historyItems.slice(0, 10);
  renderHistory();
}

function renderHistory() {
  if (!historyList) return;
  historyList.innerHTML = "";
  historyItems.forEach((item) => {
    const div = document.createElement("div");
    div.className = "history-item";
    div.innerHTML = `<strong>${item.toolLabel} • ${item.time}</strong><p>${item.prompt}</p>`;
    div.addEventListener("click", () => {
      if (outputBox) outputBox.textContent = item.text;
    });
    historyList.appendChild(div);
  });
}

if (toolButtons.length) {
  toolButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const el = /** @type {HTMLElement} */ (btn);
      setActiveTool(el.dataset.tool || "chat");
    });
  });
}

if (generateBtn && promptInput && outputBox) {
  generateBtn.addEventListener("click", async () => {
    const prompt = promptInput.value.trim();
    if (!prompt) {
      outputBox.textContent = "Pehle koi prompt ya topic likho.";
      return;
    }

    generateBtn.disabled = true;
    outputBox.textContent = "Generating...";

    try {
      const result = await fetchRealAiOutput(activeTool, prompt);
      outputBox.textContent = result;
      saveToHistory(activeTool, prompt, result);
    } catch (err) {
      const fallback = buildFallbackOutput(activeTool, prompt);
      outputBox.textContent = fallback;
      saveToHistory(activeTool, prompt, fallback);
    } finally {
      generateBtn.disabled = false;
    }
  });
}

if (clearBtn && promptInput && outputBox) {
  clearBtn.addEventListener("click", () => {
    promptInput.value = "";
    outputBox.textContent = "";
  });
}

if (copyBtn && outputBox) {
  copyBtn.addEventListener("click", () => {
    const text = (outputBox.textContent || "").trim();
    if (!text || !navigator.clipboard || !navigator.clipboard.writeText) return;
    navigator.clipboard.writeText(text).then(() => {
      const oldText = copyBtn.textContent;
      copyBtn.textContent = "Copied";
      setTimeout(() => {
        copyBtn.textContent = oldText;
      }, 1200);
    }).catch(() => {});
  });
}

setActiveTool("chat");

    