const voiceSelect = document.getElementById("voiceSelect");
const rate = document.getElementById("rate");
const pitch = document.getElementById("pitch");
const status = document.getElementById("status");
const container = document.querySelector(".container");
const textInput = document.getElementById("text");
const wave = document.getElementById("wave");
const speakBtn = document.getElementById("speakBtn");
const stopBtn = document.getElementById("stopBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resumeBtn = document.getElementById("resumeBtn");
const toggleBtn = document.getElementById("themeToggle");
const rateValue = document.getElementById("rateValue");
const pitchValue = document.getElementById("pitchValue");
const historyList = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

function getHistory() {
  return JSON.parse(localStorage.getItem("ttsHistory")) || [];
}

function renderHistory() {
  const history = getHistory();

  historyList.innerHTML = "";

  if (!history.length) {
    historyList.innerHTML = '<p class="history-empty">No previous texts yet.</p>';
    return;
  }

  history.forEach((item) => {
    const entry = document.createElement("article");
    entry.className = "history-item";
    entry.innerHTML = `
      <p class="history-text">${item.text}</p>
      <time class="history-time">${item.time}</time>
    `;
    historyList.appendChild(entry);
  });
}

function saveToHistory(text) {
  const history = getHistory();

  history.unshift({
    text,
    time: new Date().toLocaleString()
  });

  localStorage.setItem("ttsHistory", JSON.stringify(history));
  renderHistory();
}

function clearHistory() {
  localStorage.removeItem("ttsHistory");
  renderHistory();
}

function setControlState(mode) {
  if (mode === "speaking") {
    speakBtn.disabled = true;
    stopBtn.disabled = false;
    pauseBtn.disabled = false;
    resumeBtn.disabled = true;
    return;
  }

  if (mode === "paused") {
    speakBtn.disabled = true;
    stopBtn.disabled = false;
    pauseBtn.disabled = true;
    resumeBtn.disabled = false;
    return;
  }

  // idle
  speakBtn.disabled = false;
  stopBtn.disabled = true;
  pauseBtn.disabled = true;
  resumeBtn.disabled = true;
}

// Populate voices
function populateVoices() {
  const voices = speechSynthesis.getVoices();
  voiceSelect.innerHTML = "";

  voices.forEach((voice, index) => {
    const option = document.createElement("option");
    option.value = index;
    option.textContent = `${voice.name} (${voice.lang})`;
    voiceSelect.appendChild(option);
  });
}

if ("speechSynthesis" in window) {
  populateVoices();
  speechSynthesis.onvoiceschanged = populateVoices;
  setControlState("idle");
} else {
  status.textContent = "TTS is not supported in this browser.";
  [speakBtn, stopBtn, pauseBtn, resumeBtn].forEach((button) => {
    button.disabled = true;
  });
}

// Update rate and pitch display
if (rateValue) {
  rateValue.textContent = Number(rate.value).toFixed(1);
}
if (pitchValue) {
  pitchValue.textContent = Number(pitch.value).toFixed(1);
}

rate.addEventListener("input", () => {
  if (rateValue) {
    rateValue.textContent = Number(rate.value).toFixed(1);
  }
});

pitch.addEventListener("input", () => {
  if (pitchValue) {
    pitchValue.textContent = Number(pitch.value).toFixed(1);
  }
});

// Speak
function speakText() {
  const text = textInput.value;

  if (!text.trim()) {
    status.textContent = "⚠️ Enter text first!";
    return;
  }

  speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(text);

  // 🎯 Apply settings
  const voices = speechSynthesis.getVoices();
  speech.voice = voices[Number(voiceSelect.value)] || null;
  speech.rate = Number(rate.value);
  speech.pitch = Number(pitch.value);

  // 🎧 Events
  speech.onstart = () => {
    status.textContent = "🔊 Speaking...";
    container.classList.add("speaking");
    wave.classList.add("active");
    setControlState("speaking");
  };

  speech.onend = () => {
    status.textContent = "✅ Finished";
    container.classList.remove("speaking");
    wave.classList.remove("active");
    setControlState("idle");
    saveToHistory(text);
  };

  speech.onerror = () => {
    status.textContent = "❌ Error";
    container.classList.remove("speaking");
    wave.classList.remove("active");
    setControlState("idle");
  };

  setControlState("speaking");
  speechSynthesis.speak(speech);
}

// Stop
function stopText() {
  speechSynthesis.cancel();
  status.textContent = "⏹️ Stopped";
  container.classList.remove("speaking");
  wave.classList.remove("active");
  setControlState("idle");
}

// Pause
function pauseText() {
  if (speechSynthesis.speaking) {
    speechSynthesis.pause();
    status.textContent = "⏸️ Paused";
    setControlState("paused");
  }
}

// Resume
function resumeText() {
  if (speechSynthesis.paused) {
    speechSynthesis.resume();
    status.textContent = "▶️ Resumed";
    setControlState("speaking");
  }
}

// Theme Toggle
window.addEventListener("load", () => {
  const savedTheme = localStorage.getItem("theme");

  if (savedTheme === "light") {
    document.body.classList.add("light");
    toggleBtn.textContent = "☀️";
  }

  renderHistory();
});

speakBtn.addEventListener("click", speakText);
stopBtn.addEventListener("click", stopText);
pauseBtn.addEventListener("click", pauseText);
resumeBtn.addEventListener("click", resumeText);
clearHistoryBtn.addEventListener("click", clearHistory);

toggleBtn.onclick = () => {
  document.body.classList.toggle("light");

  const isLight = document.body.classList.contains("light");

  localStorage.setItem("theme", isLight ? "light" : "dark");
  toggleBtn.textContent = isLight ? "☀️" : "🌙";
};
