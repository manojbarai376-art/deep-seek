const chatBox = document.getElementById("chatBox");
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const micBtn = document.getElementById("micBtn");
const voiceToggle = document.getElementById("voiceToggle");
const clearBtn = document.getElementById("clearBtn");
const welcomeCard = document.getElementById("welcomeCard");

const plusBtn = document.getElementById("plusBtn");
const attachMenu = document.getElementById("attachMenu");
const openCameraBtn = document.getElementById("openCameraBtn");
const openGalleryBtn = document.getElementById("openGalleryBtn");
const cameraInput = document.getElementById("cameraInput");
const galleryInput = document.getElementById("galleryInput");
const imagePreviewWrap = document.getElementById("imagePreviewWrap");
const imagePreview = document.getElementById("imagePreview");
const removeImgBtn = document.getElementById("removeImgBtn");

let autoVoice = true;
let chatHistory = [];
let recognition = null;
let isListening = false;
let selectedImageDataUrl = null;

plusBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  const isOpen = attachMenu.style.display === "flex";
  attachMenu.style.display = isOpen ? "none" : "flex";
});

document.addEventListener("click", () => {
  attachMenu.style.display = "none";
});

openCameraBtn.addEventListener("click", () => {
  attachMenu.style.display = "none";
  cameraInput.click();
});

openGalleryBtn.addEventListener("click", () => {
  attachMenu.style.display = "none";
  galleryInput.click();
});

function handleImageSelect(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    selectedImageDataUrl = e.target.result;
    imagePreview.src = selectedImageDataUrl;
    imagePreviewWrap.style.display = "block";
  };
  reader.readAsDataURL(file);
}

cameraInput.addEventListener("change", (e) => handleImageSelect(e.target.files[0]));
galleryInput.addEventListener("change", (e) => handleImageSelect(e.target.files[0]));

removeImgBtn.addEventListener("click", () => {
  selectedImageDataUrl = null;
  imagePreview.src = "";
  imagePreviewWrap.style.display = "none";
  cameraInput.value = "";
  galleryInput.value = "";
});

userInput.addEventListener("input", () => {
  userInput.style.height = "auto";
  userInput.style.height = Math.min(userInput.scrollHeight, 140) + "px";
});

userInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

sendBtn.addEventListener("click", sendMessage);

voiceToggle.addEventListener("click", () => {
  autoVoice = !autoVoice;
  voiceToggle.classList.toggle("active", autoVoice);
  voiceToggle.querySelector(".label").textContent = autoVoice ? "ON" : "OFF";
  if (!autoVoice && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
});

clearBtn.addEventListener("click", () => {
  chatHistory = [];
  chatBox.innerHTML = "";
  if (welcomeCard) {
    chatBox.appendChild(welcomeCard);
    welcomeCard.style.display = "flex";
  }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
});

function sendSuggestion(text) {
  userInput.value = text;
  sendMessage();
}

function appendMessage(role, text, imgUrl = null) {
  if (welcomeCard) welcomeCard.style.display = "none";

  const row = document.createElement("div");
  row.className = `msg-row ${role}`;

  if (role === "ai") {
    const avatar = document.createElement("div");
    avatar.className = "ai-avatar";
    avatar.textContent = "DS";
    row.appendChild(avatar);
  }

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  if (imgUrl) {
    const img = document.createElement("img");
    img.src = imgUrl;
    img.className = "chat-img";
    bubble.appendChild(img);
  }

  if (text) {
    const textNode = document.createElement("div");
    textNode.textContent = text;
    bubble.appendChild(textNode);
  }

  if (role === "ai") {
    const actions = document.createElement("div");
    actions.className = "msg-actions";

    const speakBtn = document.createElement("button");
    speakBtn.className = "mini-btn";
    speakBtn.textContent = "🔊 Suno";
    speakBtn.onclick = () => speakText(text);

    const copyBtn = document.createElement("button");
    copyBtn.className = "mini-btn";
    copyBtn.textContent = "Copy";
    copyBtn.onclick = () => {
      navigator.clipboard.writeText(text);
      copyBtn.textContent = "Copied ✓";
      setTimeout(() => (copyBtn.textContent = "Copy"), 1500);
    };

    actions.appendChild(speakBtn);
    actions.appendChild(copyBtn);
    bubble.appendChild(actions);
  }

  row.appendChild(bubble);
  chatBox.appendChild(row);
  chatBox.scrollTop = chatBox.scrollHeight;
  return row;
}

function showTyping() {
  if (welcomeCard) welcomeCard.style.display = "none";
  const row = document.createElement("div");
  row.className = "msg-row ai";
  row.innerHTML = `
    <div class="ai-avatar">DS</div>
    <div class="bubble"><div class="typing"><span></span><span></span><span></span></div></div>
  `;
  chatBox.appendChild(row);
  chatBox.scrollTop = chatBox.scrollHeight;
  return row;
}

function speakText(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "en-IN";
  utter.rate = 1.02;
  window.speechSynthesis.speak(utter);
}

async function sendMessage() {
  const text = userInput.value.trim();
  const imgToSend = selectedImageDataUrl;
  if (!text && !imgToSend) return;

  userInput.value = "";
  userInput.style.height = "auto";
  removeImgBtn.click();

  appendMessage("user", text || "Is photo ko dekho aur batao kya hai.", imgToSend);
  chatHistory.push({ role: "user", content: text || "Is photo ko dekho." });

  const typingRow = showTyping();

  try {
    const res = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: text || "Is photo mein kya hai? Simple Hinglish mein batao.",
        image: imgToSend,
        history: chatHistory,
      }),
    });
    const data = await res.json();
    typingRow.remove();

    const reply = data.reply || data.response || data.error || "Kuch gadbad ho gayi, dobara try karo.";
    appendMessage("ai", reply);
    chatHistory.push({ role: "assistant", content: reply });

    if (autoVoice) speakText(reply);
  } catch (err) {
    typingRow.remove();
    appendMessage("ai", "Network error: Server se connect nahi ho paya.");
  }
}

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = "hi-IN";
  recognition.interimResults = false;

  recognition.onstart = () => {
    isListening = true;
    micBtn.classList.add("listening");
  };

  recognition.onend = () => {
    isListening = false;
    micBtn.classList.remove("listening");
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    userInput.value = transcript;
    sendMessage();
  };

  recognition.onerror = (event) => {
    isListening = false;
    micBtn.classList.remove("listening");
    if (event.error === "not-allowed") {
      alert("Mic permission blocked hai. Browser ke address bar icon se Microphone ko Allow kar do.");
    }
  };
}

micBtn.addEventListener("click", () => {
  if (!recognition) {
    alert("Is browser mein voice input supported nahi hai. Chrome try karo.");
    return;
  }
  if (isListening) {
    recognition.stop();
  } else {
    recognition.start();
  }
});

// Mobile Keyboard Viewport Fix
if (window.visualViewport) {
  const appContainer = document.querySelector(".app-container");
  const adjustViewport = () => {
    appContainer.style.height = `${window.visualViewport.height}px`;
    window.scrollTo(0, 0);
    chatBox.scrollTop = chatBox.scrollHeight;
  };
  window.visualViewport.addEventListener("resize", adjustViewport);
  window.visualViewport.addEventListener("scroll", adjustViewport);
  adjustViewport();
}
