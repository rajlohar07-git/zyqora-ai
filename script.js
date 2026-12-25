document.addEventListener("DOMContentLoaded", () => {
  // 👇 Yahan apni API key daalo
  const GEMINI_API_KEY = "";

  /**
   * @typedef {"chat" | "image" | "video" | "voice"} ToolKey
   * @typedef {{ title: string, desc: string, systemHint: string, chips: string[] }} ToolConfig
   * @typedef {{ tool: string, prompt: string, output: string, time: string }} HistoryItem
   */

  /** @type {Record<ToolKey, ToolConfig>} */
  const toolData = {
        chat: {
      title: "AI Chat",
      desc: "Ask anything and get smart, structured responses.",
      systemHint:
        "You are ZYQORA AI, created by Raj Lohar. If asked who made or created you, clearly say you were created by Raj Lohar. Answer clearly and helpfully in the same language the user asked.",
      chips: [
        "Explain how AI works in simple Hindi",
        "Write a professional email for a job application",
        "Give me 5 productivity tips for daily study"
      ]
    },

    image: {
      title: "AI Image",
      desc: "Generate detailed image prompts ready for AI art tools.",
      systemHint: "Write a highly detailed, ready-to-use AI image generation prompt including style, lighting, camera angle, and quality.",
      chips: [
        "Cyberpunk Surat city at night, neon lights, 8k",
        "Cinematic portrait of an Indian gamer in dark room",
        "Minimalist futuristic logo for ZYQORA AI"
      ]
    },
    video: {
      title: "AI Video",
      desc: "Create cinematic video scripts, scenes, and reel ideas.",
      systemHint: "Create a short, engaging video script or reel storyboard with hook, scenes, and outro.",
      chips: [
        "Write a short cinematic YouTube intro script",
        "Give me 5 viral reel ideas for mobile gaming",
        "Create a 30-second song edit storyboard"
      ]
    },
    voice: {
      title: "AI Voice",
      desc: "Write natural voiceover scripts and audio hooks fast.",
      systemHint: "Write a natural, spoken-style voiceover script with tone and pacing notes.",
      chips: [
        "Motivational Hindi voiceover script for reels",
        "Tech news anchor intro script in Hinglish",
        "Calm storytelling opening line for YouTube"
      ]
    }
  };

  /** @type {ToolKey} */
  let currentTool = "chat";

  const tabBtns = /** @type {NodeListOf<HTMLButtonElement>} */ (document.querySelectorAll(".tab-btn"));
  const titleEl = document.getElementById("activeToolTitle");
  const descEl = document.getElementById("activeToolDesc");
  const chipsContainer = document.getElementById("quickPrompts");
  const promptInput = /** @type {HTMLTextAreaElement | null} */ (document.getElementById("promptInput"));
  const generateBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById("generateBtn"));
  const clearBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById("clearBtn"));
  const copyBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById("copyBtn"));
  const outputText = document.getElementById("outputText");
  const historyList = document.getElementById("historyList");

  if (!generateBtn || !titleEl || !descEl || !chipsContainer || !promptInput || !clearBtn || !copyBtn || !outputText || !historyList) {
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const rawTool = params.get("tool");
  if (rawTool === "chat" || rawTool === "image" || rawTool === "video" || rawTool === "voice") {
    currentTool = rawTool;
  }

  /**
   * @param {ToolKey} tool
   */
  function loadTool(tool) {
    currentTool = tool;
    const info = toolData[tool];
    titleEl.textContent = info.title;
    descEl.textContent = info.desc;

    tabBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tool === tool);
    });

    chipsContainer.innerHTML = "";
    info.chips.forEach((/** @type {string} */ text) => {
      const chip = document.createElement("button");
      chip.className = "chip";
      chip.type = "button";
      chip.textContent = text.length > 26 ? text.slice(0, 26) + "..." : text;
      chip.addEventListener("click", () => {
        promptInput.value = text;
        promptInput.focus();
      });
      chipsContainer.appendChild(chip);
    });
  }

  // 👇 Yahan se fetchAiReply shuru hota hai (loadTool ke neeche)
  /**
   * @param {ToolKey} tool
   * @param {string} prompt
   * @returns {Promise<string>}
   */
  async function fetchAiReply(tool, prompt) {
    if (!GEMINI_API_KEY || GEMINI_API_KEY === "YOUR_GEMINI_API_KEY") {
      return "⚠️ Pehle script.js mein apni API key lagao.";
    }

    const fullPrompt = `${toolData[tool].systemHint}\n\nUser Prompt: ${prompt}`;
    const apiKey = GEMINI_API_KEY.trim();
    const headers = {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    };
    const body = JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: fullPrompt }]
        }
      ]
    });

    async function callModel(/** @type {string} */ rawName) {
      const cleanName = rawName.replace(/^models\//, "");
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${cleanName}:generateContent`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers,
        body
      });
      const json = await res.json().catch(() => ({}));
      return { res, json };
    }

    // 1. Pehle recommended model gemini-3.5-flash-lite try karo
    const firstTry = await callModel("gemini-3.5-flash-lite");
    if (firstTry.res.ok) {
      const reply = firstTry.json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (reply) return reply;
    }

    // 2. Agar zaroorat pade toh models list se text model uthao
    const listRes = await fetch("https://generativelanguage.googleapis.com/v1beta/models", {
      method: "GET",
      headers: { "x-goog-api-key": apiKey }
    });

    if (!listRes.ok) {
      const msg = firstTry.json?.error?.message || `API Error: ${firstTry.res.status}`;
      throw new Error(msg);
    }

    const listData = await listRes.json();
    const models = Array.isArray(listData.models) ? listData.models : [];

    const isTextModel = (/** @type {any} */ m) => {
      const name = typeof m?.name === "string" ? m.name.toLowerCase() : "";
      const methods = Array.isArray(m?.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
      const blocked = ["tts", "audio", "image", "imagen", "veo", "embedding", "aqa", "live"];
      return (
        methods.includes("generateContent") &&
        name.length > 0 &&
        !blocked.some((word) => name.includes(word))
      );
    };

    const picked =
      models.find((/** @type {any} */ m) => isTextModel(m) && String(m.name).includes("3.5")) ||
      models.find((/** @type {any} */ m) => isTextModel(m) && String(m.name).includes("flash-lite")) ||
      models.find((/** @type {any} */ m) => isTextModel(m) && String(m.name).includes("flash")) ||
      models.find((/** @type {any} */ m) => isTextModel(m));

    if (!picked || typeof picked.name !== "string") {
      const msg = firstTry.json?.error?.message || "Koi text-capable model nahi mila";
      throw new Error(msg);
    }

    const fallbackTry = await callModel(picked.name);
    if (!fallbackTry.res.ok) {
      const apiMsg = fallbackTry.json?.error?.message || `API Error: ${fallbackTry.res.status}`;
      throw new Error(apiMsg);
    }

    const reply = fallbackTry.json?.candidates?.[0]?.content?.parts?.[0]?.text;
    return reply || "Koi jawab nahi mila, dobara try karo.";
  }




  /**
   * @returns {HistoryItem[]}
   */
  function getHistory() {
    try {
      return JSON.parse(localStorage.getItem("zyqora_history") || "[]");
    } catch {
      return [];
    }
  }

  /**
   * @param {HistoryItem} item
   */
  function saveHistory(item) {
    const history = getHistory();
    history.unshift(item);
    localStorage.setItem("zyqora_history", JSON.stringify(history.slice(0, 8)));
    renderHistory();
  }

  function renderHistory() {
    const history = getHistory();
    if (!history.length) {
      historyList.innerHTML = `<p class="empty-msg">No outputs yet. Generate something above!</p>`;
      return;
    }

    historyList.innerHTML = "";
    history.forEach((/** @type {HistoryItem} */ item) => {
      const card = document.createElement("div");
      card.className = "history-item";
      card.innerHTML = `
        <div class="history-meta">
          <span>${item.tool}</span>
          <span>${item.time}</span>
        </div>
        <div class="history-prompt"><strong>Prompt:</strong> ${item.prompt}</div>
        <div class="history-output">${item.output}</div>
      `;
      historyList.appendChild(card);
    });
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextTool = btn.dataset.tool;
      if (nextTool === "chat" || nextTool === "image" || nextTool === "video" || nextTool === "voice") {
        loadTool(nextTool);
      }
    });
  });

  generateBtn.addEventListener("click", async () => {
    const prompt = promptInput.value.trim();
    if (!prompt) {
      outputText.textContent = "Pehle upar kuch prompt likho ya kisi chip par tap karo!";
      return;
    }

    generateBtn.disabled = true;
    generateBtn.textContent = "Thinking...";
    outputText.textContent = "ZYQORA AI soch raha hai...";

    try {
      const result = await fetchAiReply(currentTool, prompt);
      outputText.textContent = result;

      saveHistory({
        tool: toolData[currentTool].title,
        prompt: prompt,
        output: result,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      });
    } catch (/** @type {any} */ err) {
      outputText.textContent = `❌ Error: ${err?.message || "Unknown error"}. Internet ya API Key check karo.`;
    } finally {
      generateBtn.disabled = false;
      generateBtn.textContent = "Generate";
    }
  });

  clearBtn.addEventListener("click", () => {
    promptInput.value = "";
    outputText.textContent = "Your AI output will appear here...";
  });

  copyBtn.addEventListener("click", () => {
    const text = outputText.textContent;
    if (!text || text === "Your AI output will appear here...") return;
    navigator.clipboard.writeText(text).then(() => {
      copyBtn.textContent = "Copied!";
      setTimeout(() => {
        copyBtn.textContent = "Copy";
      }, 1500);
    });
  });

  loadTool(currentTool);
  renderHistory();
});

