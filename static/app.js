const chat = document.getElementById("chat");
const promptInput = document.getElementById("prompt");
const sendBtn = document.getElementById("sendBtn");
const autoVoiceBtn = document.getElementById("autoVoiceBtn");
const micBtn = document.getElementById("micBtn");
const voiceBar = document.getElementById("voiceBar");
const voiceStatus = document.getElementById("voiceStatus");

let autoSpeak = true;
let currentAudio = null;
let ttsController = null;
let recognition = null;
let isListening = false;
let activeSpeakBtn = null;

function toggleAutoVoice() {
  autoSpeak = !autoSpeak;
  autoVoiceBtn.textContent = autoSpeak ? "🔊 ON" : "🔇 OFF";
  autoVoiceBtn.classList.toggle("on", autoSpeak);
  if (!autoSpeak) stopAudio();
}

function stopAudio() {
  if (ttsController) ttsController.abort();
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (activeSpeakBtn) {
    activeSpeakBtn.textContent = "🔊 Suno";
    activeSpeakBtn = null;
  }
}

async function speakText(text, btnEl = null) {
  if (btnEl && btnEl === activeSpeakBtn) {
    stopAudio();
    return;
  }

  stopAudio();
  ttsController = new AbortController();
  if (btnEl) {
    activeSpeakBtn = btnEl;
    btnEl.textContent = "⏹️ Roko";
  }

  try {
    const res = await fetch("/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: ttsController.signal
    });
    if (!res.ok) throw new Error("Voice HTTP " + res.status);

    const blob = await res.blob();
    const audioUrl = URL.createObjectURL(blob);
    currentAudio = new Audio(audioUrl);
    currentAudio.onended = () => stopAudio();
    await currentAudio.play();
  } catch (err) {
    if (err.name !== "AbortError") console.error(err);
    stopAudio();
  }
}

function stopMic() {
  if (recognition && isListening) {
    recognition.stop();
  }
  isListening = false;
  micBtn.classList.remove("listening");
  voiceBar.classList.add("hidden");
}

function toggleMic() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert("Tumhare browser mein Voice Input support nahi hai.");
    return;
  }

  if (isListening) {
    stopMic();
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = "hi-IN";
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let finalTranscript = "";

  recognition.onstart = () => {
    isListening = true;
    micBtn.classList.add("listening");
    voiceBar.classList.remove("hidden");
    voiceStatus.textContent = "Sun raha hoon... boliye";
    stopAudio();
  };

  recognition.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const t = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += t;
      } else {
        interim += t;
      }
    }
    voiceStatus.textContent = finalTranscript || interim || "Sun raha hoon...";
    if (finalTranscript.trim()) {
      promptInput.value = finalTranscript.trim();
      stopMic();
      sendMessage();
    }
  };

  recognition.onerror = (event) => {
    console.error("Mic error:", event.error);
    stopMic();
    if (event.error === "not-allowed") {
      alert("Mic permission blocked hai. HTTPS link (trycloudflare.com) se kholo.");
    }
  };

  recognition.onend = () => {
    stopMic();
  };

  recognition.start();
}

function addMsg(text, cls, showSpeak = false) {
  const div = document.createElement("div");
  div.className = "msg " + cls;
  const span = document.createElement("div");
  span.textContent = text;
  div.appendChild(span);

  let btn = null;
  if (showSpeak) {
    btn = document.createElement("button");
    btn.className = "speak-btn";
    btn.textContent = "🔊 Suno";
    btn.onclick = () => speakText(span.textContent, btn);
    div.appendChild(btn);
  }

  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
  return { span, btn };
}

async function sendMessage() {
  const text = promptInput.value.trim();
  if (!text) return;

  addMsg(text, "user");
  promptInput.value = "";
  sendBtn.disabled = true;

  const { span: aiBox, btn: speakBtn } = addMsg("Thinking...", "ai", true);
  try {
    const res = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Server error");

    aiBox.textContent = data.reply;
    chat.scrollTop = chat.scrollHeight;

    if (autoSpeak) speakText(data.reply, speakBtn);
  } catch (err) {
    aiBox.textContent = "Error: " + err.message;
  }

  sendBtn.disabled = false;
}
