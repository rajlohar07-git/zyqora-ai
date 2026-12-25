document.addEventListener("DOMContentLoaded", () => {
  // GitHub Pages par key blank hi rakhein taaki secret leak na ho
  const GEMINI_API_KEY = "";

  /** @typedef {"chat" | "image" | "video" | "voice"} ToolKey */
  /** @typedef {{ title: string, desc: string, systemHint: string, chips: string[] }} ToolConfig */
  /** @typedef {{ toolLabel: string, prompt: string, output: string, time: string }} HistoryEntry */

  /** @type {Record<ToolKey, ToolConfig>} */
  const toolData = {
    chat: {
      title: "AI Chat",
      desc: "Ask anything and get smart, structured responses.",
      systemHint:
        "You are ZYQORA AI, created by Raj Lohar. Give helpful, clear, and structured answers.",
      chips: [
        "Explain how AI works in simple Hindi",
        "Write a professional email for a job application",
        "Give me 5 productivity tips for daily study"
      ]
    },
    image: {
      title: "AI Image",
      desc: "Generate detailed image prompts ready for image generators.",
      systemHint:
        "Write a highly detailed, ready-to-use image prompt with lighting, composition, and style.",
      chips: [
        "Cyberpunk Surat city at night, neon lights, 8k cinematic",
        "Cinematic portrait of an Indian gamer in dark moody lighting",
        "Minimalist futuristic logo for ZYQORA AI"
      ]
    },
    video: {
      title: "AI Video",
      desc: "Create cinematic video scripts, scenes, and hooks.",
      systemHint:
        "Create a short, engaging video script with hook, scenes, and voiceover.",
      chips: [
        "Write a short cinematic YouTube intro script",
        "Give me 5 viral reel ideas for mobile gaming",
        "Create a 30-second song edit storyboard"
      ]
    },
    voice: {
      title: "AI Voice",
      desc: "Write clean, expressive voiceover and narration scripts.",
      systemHint:
        "Write a natural voiceover script with pacing and tone cues.",
      chips: [
        "Write a calm motivational voiceover in Hindi",
        "Create a tech product launch narration script",
        "Write a dramatic story intro voiceover"
      ]
    }
  };

  /** @type {ToolKey} */
  let currentTool = "chat";

  /** @type {HistoryEntry[]} */
  const historyItems = [];

  // Exact IDs matching your dashboard.html
  /** @type {NodeListOf<HTMLElement>} */
  const toolCards = document.querySelectorAll(".tab-btn[data-tool]");
  const activeToolTitle = document.getElementById("activeToolTitle");
  const activeToolDesc = document.getElementById("activeToolDesc");
  const quickPrompts = document.getElementById("quickPrompts");
  /** @type {HTMLTextAreaElement | null} */
  const promptInput = /** @type {HTMLTextAreaElement | null} */ (
    document.getElementById("promptInput")
  );
  /** @type {HTMLButtonElement | null} */
  const generateBtn = /** @type {HTMLButtonElement | null} */ (
    document.getElementById("generateBtn")
  );
  /** @type {HTMLButtonElement | null} */
  const clearBtn = /** @type {HTMLButtonElement | null} */ (
    document.getElementById("clearBtn")
  );
  const outputText = document.getElementById("outputText");
  /** @type {HTMLButtonElement | null} */
  const copyBtn = /** @type {HTMLButtonElement | null} */ (
    document.getElementById("copyBtn")
  );
  const historyList = document.getElementById("historyList");

  /**
   * @param {string} value
   * @returns {value is ToolKey}
   */
  function isToolKey(value) {
    return value === "chat" || value === "image" || value === "video" || value === "voice";
  }

  /**
   * @param {ToolKey} toolKey
   * @param {string} promptText
   * @returns {string}
   */
  function buildDemoResponse(toolKey, promptText) {
    const cleanPrompt = promptText.trim();
    const config = toolData[toolKey] || toolData.chat;

    if (toolKey === "image") {
      return (
        `[${config.title} — Demo Preview]\n` +
        `Prompt: ${cleanPrompt}\n\n` +
        `Enhanced Image Prompt:\n` +
        `${cleanPrompt}, ultra-detailed composition, dramatic rim lighting, depth of field, high clarity, clean framing.`
      );
    }

    if (toolKey === "video") {
      return (
        `[${config.title} — Demo Preview]\n` +
        `Topic: ${cleanPrompt}\n\n` +
        `1. Hook (0–3s): Attention-grabbing opening visual for "${cleanPrompt}".\n` +
        `2. Main Scene (3–20s): Smooth transitions, clear pacing, and key highlights.\n` +
        `3. Outro (20–30s): Strong closing line and call to action.`
      );
    }

    if (toolKey === "voice") {
      return (
        `[${config.title} — Demo Preview]\n` +
        `Topic: ${cleanPrompt}\n\n` +
        `Voiceover Script (Calm & Clear Tone):\n` +
        `"Aaj hum baat karenge ${cleanPrompt} ke baare mein. Shuruat ek saaf aur seedhe vichar se karte hain taaki har baat aasani se samajh aaye."`
      );
    }

    return (
      `[${config.title} — Demo Preview]\n` +
      `Prompt: ${cleanPrompt}\n\n` +
      `Yeh ZYQORA AI ka demo output hai kyunki abhi API key safe rakhne ke liye blank rakhi gayi hai. ` +
      `Aapke prompt "${cleanPrompt}" ke mutabik structured response yahan bilkul sahi dikh raha hai!`
    );
  }

  /**
   * @param {ToolKey} toolKey
   * @param {string} promptText
   * @returns {Promise<string>}
   */
  async function fetchGeminiResponse(toolKey, promptText) {
    const config = toolData[toolKey] || toolData.chat;
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      GEMINI_API_KEY
    )}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: `${config.systemHint}\n\nUser Prompt: ${promptText}` }]
          }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`API Error (${response.status})`);
    }

    const data = await response.json();
    /** @type {Array<{ text?: string }>} */
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const text = parts
      .map((/** @type {{ text?: string }} */ part) => part.text || "")
      .join("")
      .trim();

    if (!text) {
      throw new Error("Empty response from API");
    }

    return text;
  }

  /**
   * @param {ToolKey} toolKey
   */
  function renderChips(toolKey) {
    if (!quickPrompts) return;
    const config = toolData[toolKey] || toolData.chat;
    quickPrompts.innerHTML = "";

    config.chips.forEach((/** @type {string} */ chipText) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip";
      btn.dataset.prompt = chipText;
      btn.textContent = chipText.length > 26 ? chipText.slice(0, 26) + "..." : chipText;
      btn.addEventListener("click", () => {
        if (promptInput) {
          promptInput.value = chipText;
          promptInput.focus();
        }
      });
      quickPrompts.appendChild(btn);
    });
  }

  /**
   * @param {string} toolKey
   */
  function setActiveTool(toolKey) {
    currentTool = isToolKey(toolKey) ? toolKey : "chat";
    const config = toolData[currentTool];

    toolCards.forEach((card) => {
      const isMatch = card.dataset.tool === currentTool;
      card.classList.toggle("active", isMatch);
    });

    if (activeToolTitle) activeToolTitle.textContent = config.title;
    if (activeToolDesc) activeToolDesc.textContent = config.desc;
    renderChips(currentTool);
  }

  function renderHistory() {
    if (!historyList) return;
    historyList.innerHTML = "";

    if (historyItems.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-msg";
      empty.textContent = "No outputs yet. Generate something above!";
      historyList.appendChild(empty);
      return;
    }

    historyItems.forEach((item) => {
      const card = document.createElement("div");
      card.className = "history-item";

      const meta = document.createElement("div");
      meta.className = "history-meta";
      meta.textContent = `${item.toolLabel} • ${item.time}`;

      const promptEl = document.createElement("p");
      promptEl.className = "history-prompt";
      promptEl.textContent = `Prompt: ${item.prompt}`;

      const outEl = document.createElement("p");
      outEl.className = "history-output";
      outEl.textContent = item.output;

      card.appendChild(meta);
      card.appendChild(promptEl);
      card.appendChild(outEl);
      historyList.appendChild(card);
    });
  }

  /**
   * @param {ToolKey} toolKey
   * @param {string} promptText
   * @param {string} resultText
   */
  function addToHistory(toolKey, promptText, resultText) {
    const config = toolData[toolKey] || toolData.chat;
    const nowTime = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });

    historyItems.unshift({
      toolLabel: config.title,
      prompt: promptText,
      output: resultText,
      time: nowTime
    });

    if (historyItems.length > 10) {
      historyItems.pop();
    }

    renderHistory();
  }

  async function handleGenerate() {
    const promptVal = promptInput ? promptInput.value.trim() : "";

    if (!promptVal) {
      if (outputText) outputText.textContent = "⚠️ Pehle upar koi prompt ya sawal likhein.";
      return;
    }

    if (generateBtn) {
      generateBtn.disabled = true;
      generateBtn.textContent = "Generating...";
    }
    if (outputText) outputText.textContent = "Generating output...";

    let finalOutput = "";

    try {
      if (!GEMINI_API_KEY.trim()) {
        finalOutput = buildDemoResponse(currentTool, promptVal);
      } else {
        finalOutput = await fetchGeminiResponse(currentTool, promptVal);
      }
    } catch (_) {
      finalOutput = buildDemoResponse(currentTool, promptVal);
    } finally {
      if (outputText) outputText.textContent = finalOutput;
      addToHistory(currentTool, promptVal, finalOutput);
      if (generateBtn) {
        generateBtn.disabled = false;
        generateBtn.textContent = "Generate";
      }
    }
  }

  // Tool tab switching
  toolCards.forEach((card) => {
    card.addEventListener("click", () => {
      if (card.dataset.tool) {
        setActiveTool(card.dataset.tool);
      }
    });
  });

  // Generate button
  if (generateBtn) {
    generateBtn.addEventListener("click", handleGenerate);
  }

  // Clear button
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (promptInput) promptInput.value = "";
      if (outputText) outputText.textContent = "Your AI output will appear here...";
      if (promptInput) promptInput.focus();
    });
  }

  // Copy button
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const textToCopy = outputText ? (outputText.textContent || "").trim() : "";
      if (!textToCopy || textToCopy === "Your AI output will appear here...") return;

      try {
        await navigator.clipboard.writeText(textToCopy);
        copyBtn.textContent = "Copied!";
        setTimeout(() => {
          copyBtn.textContent = "Copy";
        }, 1500);
      } catch (_) {
        // Clipboard fallback
      }
    });
  }

  setActiveTool(currentTool);
});
