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
const waveformBars = [];
let waveformFrame = 0;
let waveformPhase = 0;
let shouldSaveHistory = false;

function buildWaveform() {
  if (!wave) {
    return;
  }

  wave.innerHTML = "";
  waveformBars.length = 0;

  const barCount = 24;

  for (let index = 0; index < barCount; index += 1) {
    const bar = document.createElement("span");
    bar.className = "wave-bar";
    bar.style.setProperty("--bar-seed", (index / barCount).toFixed(3));
    wave.appendChild(bar);
    waveformBars.push(bar);
  }
}

function stopWaveform() {
  if (waveformFrame) {
    cancelAnimationFrame(waveformFrame);
    waveformFrame = 0;
  }

  if (!wave) {
    return;
  }

  wave.classList.remove("active", "paused");

  waveformBars.forEach((bar, index) => {
    bar.style.transform = "scaleY(0.25)";
    bar.style.opacity = index % 3 === 0 ? "0.55" : "0.85";
  });
}

function animateWaveform(isPaused = false) {
  if (!waveformBars.length) {
    return;
  }

  const tick = () => {
    const speechRate = Number(rate.value);
    const speechPitch = Number(pitch.value);
    const speedFactor = isPaused ? 0.03 : 0.08 + speechRate * 0.08 + speechPitch * 0.015;
    const amplitudeFactor = isPaused ? 0.24 : 0.35 + speechRate * 0.18 + speechPitch * 0.12;

    waveformPhase += speedFactor;

    waveformBars.forEach((bar, index) => {
      const seed = Number(bar.style.getPropertyValue("--bar-seed")) || 0;
      const travel = waveformPhase * (1 + speechRate * 0.35);
      const wavePulse = Math.sin(travel + seed * Math.PI * 3) * 0.5 + 0.5;
      const shimmer = Math.cos(travel * (1.2 + speechPitch * 0.15) + index * 0.45) * 0.5 + 0.5;
      const centerBias = 1 - Math.abs(index / Math.max(1, waveformBars.length - 1) - 0.5) * 1.3;
      const height = isPaused
        ? 0.28
        : 0.2 + wavePulse * amplitudeFactor * (0.5 + shimmer * 0.35 + centerBias * 0.2);

      bar.style.transform = `scaleY(${height.toFixed(3)})`;
      bar.style.opacity = `${0.38 + wavePulse * (0.42 + speechPitch * 0.08)}`;
    });

    waveformFrame = requestAnimationFrame(tick);
  };

  stopWaveform();
  wave.classList.add(isPaused ? "paused" : "active");
  waveformFrame = requestAnimationFrame(tick);
}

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

    const textElement = document.createElement("p");
    textElement.className = "history-text";
    textElement.textContent = item.text;

    const timeElement = document.createElement("time");
    timeElement.className = "history-time";
    timeElement.textContent = item.time;

    entry.append(textElement, timeElement);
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
  buildWaveform();
  stopWaveform();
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
    shouldSaveHistory = true;
    animateWaveform(false);
    setControlState("speaking");
  };

  speech.onend = () => {
    status.textContent = "✅ Finished";
    container.classList.remove("speaking");
    stopWaveform();
    setControlState("idle");
    if (shouldSaveHistory) {
      saveToHistory(text);
    }
    shouldSaveHistory = false;
  };

  speech.onerror = () => {
    status.textContent = "❌ Error";
    container.classList.remove("speaking");
    stopWaveform();
    shouldSaveHistory = false;
    setControlState("idle");
  };

  setControlState("speaking");
  speechSynthesis.speak(speech);
}

// Stop
function stopText() {
  shouldSaveHistory = false;
  speechSynthesis.cancel();
  status.textContent = "⏹️ Stopped";
  container.classList.remove("speaking");
  stopWaveform();
  setControlState("idle");
}

// Pause
function pauseText() {
  if (speechSynthesis.speaking) {
    speechSynthesis.pause();
    status.textContent = "⏸️ Paused";
    animateWaveform(true);
    setControlState("paused");
  }
}

// Resume
function resumeText() {
  if (speechSynthesis.paused) {
    speechSynthesis.resume();
    status.textContent = "▶️ Resumed";
    animateWaveform(false);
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
