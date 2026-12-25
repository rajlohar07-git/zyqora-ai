document.addEventListener("DOMContentLoaded", () => {
  // Yahan apni API key daalo (GitHub Pages par blank hi rakhein taaki key leak na ho)
  const GEMINI_API_KEY = "";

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

  let currentTool = "chat";
  const historyItems = [];

  const toolCards = document.querySelectorAll("[data-tool]");
  const activeToolTitle = document.getElementById("activeToolTitle");
  const activeToolDesc = document.getElementById("activeToolDesc");
  const promptInput = document.getElementById("promptInput");
  const quickChipsContainer = document.getElementById("quickChips");
  const generateBtn = document.getElementById("generateBtn");
  const clearBtn = document.getElementById("clearBtn");
  const outputBox = document.getElementById("outputBox") || document.getElementById("outputPreview");
  const copyBtn = document.getElementById("copyBtn");
  const recentOutputsList = document.getElementById("recentOutputs");

  function getSelectedTool() {
    if (toolData[currentTool]) return currentTool;
    const activeCard = document.querySelector("[data-tool].active, [data-tool][aria-pressed='true']");
    if (activeCard && toolData[activeCard.dataset.tool]) {
      return activeCard.dataset.tool;
    }
    return "chat";
  }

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
      `Yeh ZYQORA AI ka demo output hai kyunki abhi API key blank rakhi gayi hai. ` +
      `Aapke prompt "${cleanPrompt}" ke mutabik structured response yahan dikh raha hai.`
    );
  }

  async function fetchGeminiResponse(toolKey, promptText) {
    const config = toolData[toolKey] || toolData.chat;
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `${config.systemHint}\n\nUser Prompt: ${promptText}`
              }
            ]
          }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`API Error (${response.status})`);
    }

    const data = await response.json();
    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((part) => part.text || "")
        .join("")
        .trim() || "";

    if (!text) {
      throw new Error("Empty response from API");
    }

    return text;
  }

  function renderChips(toolKey) {
    if (!quickChipsContainer) return;
    const config = toolData[toolKey] || toolData.chat;
    quickChipsContainer.innerHTML = "";

    config.chips.forEach((chipText) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn";
      btn.textContent = chipText;
      btn.addEventListener("click", () => {
        if (promptInput) {
          promptInput.value = chipText;
          promptInput.focus();
        }
      });
      quickChipsContainer.appendChild(btn);
    });
  }

  function setActiveTool(toolKey) {
    currentTool = toolData[toolKey] ? toolKey : "chat";
    const config = toolData[currentTool];

    toolCards.forEach((card) => {
      const isMatch = card.dataset.tool === currentTool;
      card.classList.toggle("active", isMatch);
      card.setAttribute("aria-pressed", String(isMatch));
    });

    if (activeToolTitle) activeToolTitle.textContent = config.title;
    if (activeToolDesc) activeToolDesc.textContent = config.desc;
    renderChips(currentTool);
  }

  function setOutputText(text) {
    if (!outputBox) return;
    if ("value" in outputBox && outputBox.tagName === "TEXTAREA") {
      outputBox.value = text;
    } else {
      outputBox.textContent = text;
    }
  }

  function getOutputText() {
    if (!outputBox) return "";
    if ("value" in outputBox && outputBox.tagName === "TEXTAREA") {
      return outputBox.value;
    }
    return outputBox.textContent || "";
  }

  function renderRecentOutputs() {
    if (!recentOutputsList) return;
    recentOutputsList.innerHTML = "";

    historyItems.forEach((item) => {
      const card = document.createElement("div");
      card.className = "recent-item";

      const meta = document.createElement("div");
      meta.className = "recent-meta";
      meta.textContent = `${item.toolLabel} • ${item.time}`;

      const promptEl = document.createElement("p");
      promptEl.className = "recent-prompt";
      promptEl.textContent = `Prompt: ${item.prompt}`;

      const outEl = document.createElement("p");
      outEl.className = "recent-output";
      outEl.textContent = item.output;

      card.appendChild(meta);
      card.appendChild(promptEl);
      card.appendChild(outEl);
      recentOutputsList.appendChild(card);
    });
  }

  function addToRecentOutputs(toolKey, promptText, outputText) {
    const config = toolData[toolKey] || toolData.chat;
    const nowTime = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });

    historyItems.unshift({
      toolLabel: config.title,
      prompt: promptText,
      output: outputText,
      time: nowTime
    });

    if (historyItems.length > 10) {
      historyItems.pop();
    }

    renderRecentOutputs();
  }

  async function handleGenerate() {
    const toolKey = getSelectedTool();
    const promptText = promptInput ? promptInput.value.trim() : "";

    if (!promptText) {
      setOutputText("Pehle upar koi prompt ya sawal likhein.");
      return;
    }

    if (generateBtn) {
      generateBtn.disabled = true;
      generateBtn.textContent = "Generating...";
    }
    setOutputText("Generating output...");

    let finalOutput = "";

    try {
      if (!GEMINI_API_KEY.trim()) {
        finalOutput = buildDemoResponse(toolKey, promptText);
      } else {
        finalOutput = await fetchGeminiResponse(toolKey, promptText);
      }
    } catch (err) {
      finalOutput = buildDemoResponse(toolKey, promptText);
    } finally {
      setOutputText(finalOutput);
      addToRecentOutputs(toolKey, promptText, finalOutput);
      if (generateBtn) {
        generateBtn.disabled = false;
        generateBtn.textContent = "Generate";
      }
    }
  }

  toolCards.forEach((card) => {
    card.addEventListener("click", () => {
      setActiveTool(card.dataset.tool);
    });
  });

  if (generateBtn) {
    generateBtn.addEventListener("click", handleGenerate);
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (promptInput) promptInput.value = "";
      setOutputText("");
      if (promptInput) promptInput.focus();
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const textToCopy = getOutputText().trim();
      if (!textToCopy) return;

      try {
        await navigator.clipboard.writeText(textToCopy);
        const oldLabel = copyBtn.textContent;
        copyBtn.textContent = "Copied";
        setTimeout(() => {
          copyBtn.textContent = oldLabel || "Copy";
        }, 1500);
      } catch (_) {
        // Fallback if clipboard permission is blocked
      }
    });
  }

  setActiveTool(currentTool);
});
