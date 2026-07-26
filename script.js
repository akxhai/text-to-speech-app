const textInput = document.getElementById("text");
const voiceSelect = document.getElementById("voiceSelect");
const rate = document.getElementById("rate");
const pitch = document.getElementById("pitch");
const status = document.getElementById("status");
const wave = document.getElementById("wave");
const speakBtn = document.getElementById("speakBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resumeBtn = document.getElementById("resumeBtn");
const stopBtn = document.getElementById("stopBtn");
const themeToggle = document.getElementById("themeToggle");
const rateValue = document.getElementById("rateValue");
const pitchValue = document.getElementById("pitchValue");
const historyList = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const container = document.querySelector(".container");

const waveformBars = [];
let waveformFrame = 0;
let waveformPhase = 0;

let shouldSaveHistory = false;

function buildWaveform() {
  if (!wave) return;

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

  waveformPhase = 0;

  if (!wave) return;

  wave.classList.remove("active", "paused");
  waveformBars.forEach((bar, index) => {
    bar.style.transform = "scaleY(0.25)";
    bar.style.opacity = index % 3 === 0 ? "0.55" : "0.85";
  });
}

function animateWaveform(isPaused = false) {
  if (!waveformBars.length) return;

  const tick = () => {
    const speechRate = Number(rate?.value || 1);
    const speechPitch = Number(pitch?.value || 1);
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

    waveformFrame = window.requestAnimationFrame(tick);
  };

  stopWaveform();
  wave.classList.add(isPaused ? "paused" : "active");
  waveformFrame = window.requestAnimationFrame(tick);
}

function setControlState(mode) {
  if (!speakBtn || !pauseBtn || !resumeBtn || !stopBtn) return;

  if (mode === "speaking") {
    speakBtn.disabled = true;
    pauseBtn.disabled = false;
    resumeBtn.disabled = true;
    stopBtn.disabled = false;
    return;
  }

  if (mode === "paused") {
    speakBtn.disabled = true;
    pauseBtn.disabled = true;
    resumeBtn.disabled = false;
    stopBtn.disabled = false;
    return;
  }

  speakBtn.disabled = false;
  pauseBtn.disabled = true;
  resumeBtn.disabled = true;
  stopBtn.disabled = true;
}

function populateVoices() {
  if (!voiceSelect || !window.speechSynthesis) return;

  const voices = window.speechSynthesis.getVoices();
  voiceSelect.innerHTML = "";

  voices.forEach((voice, index) => {
    const option = document.createElement("option");
    option.value = index;
    option.textContent = `${voice.name} (${voice.lang})`;
    if (voice.default) option.selected = true;
    voiceSelect.appendChild(option);
  });
}

function getHistory() {
  try {
    return JSON.parse(localStorage.getItem("ttsHistory")) || [];
  } catch (error) {
    return [];
  }
}

function renderHistory() {
  if (!historyList) return;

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
  history.unshift({ text, time: new Date().toLocaleString() });
  localStorage.setItem("ttsHistory", JSON.stringify(history));
  renderHistory();
}

function clearHistory() {
  localStorage.removeItem("ttsHistory");
  renderHistory();
}

function updateDisplayValues() {
  if (rateValue && rate) {
    rateValue.textContent = Number(rate.value).toFixed(1);
  }
  if (pitchValue && pitch) {
    pitchValue.textContent = Number(pitch.value).toFixed(1);
  }
}

function applyTheme(isLight) {
  document.body.classList.toggle("light", isLight);
  if (themeToggle) {
    themeToggle.textContent = isLight ? "☀️" : "🌙";
  }
  localStorage.setItem("theme", isLight ? "light" : "dark");
}

function speakText() {
  if (!textInput) return;

  const text = textInput.value.trim();
  if (!text) {
    if (status) status.textContent = "⚠️ Enter text first!";
    return;
  }

  if (!window.speechSynthesis) {
    if (status) status.textContent = "❌ Speech synthesis is not supported.";
    return;
  }

  window.speechSynthesis.cancel();
  shouldSaveHistory = true;

  const speech = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  speech.voice = voices[Number(voiceSelect?.value || 0)] || null;
  speech.rate = Number(rate?.value || 1);
  speech.pitch = Number(pitch?.value || 1);

  speech.onstart = () => {
    if (status) status.textContent = "🔊 Speaking...";
    container?.classList.add("speaking");
    setControlState("speaking");
    animateWaveform(false);
  };

  speech.onend = () => {
    if (status) status.textContent = "✅ Finished";
    container?.classList.remove("speaking");
    stopWaveform();
    setControlState("idle");
    if (shouldSaveHistory) {
      saveToHistory(text);
    }
    shouldSaveHistory = false;
  };

  speech.onerror = (event) => {
    const expected = ["interrupted", "canceled"];
    if (expected.includes(event.error)) return;
    if (status) status.textContent = `❌ Error: ${event.error}`;
    container?.classList.remove("speaking");
    stopWaveform();
    setControlState("idle");
    shouldSaveHistory = false;
  };

  window.speechSynthesis.speak(speech);
}

function stopText() {
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
  shouldSaveHistory = false;
  if (status) status.textContent = "⏹️ Stopped";
  container?.classList.remove("speaking");
  stopWaveform();
  setControlState("idle");
}

function pauseText() {
  if (!window.speechSynthesis || !window.speechSynthesis.speaking) return;

  window.speechSynthesis.pause();
  if (status) status.textContent = "⏸️ Paused";
  animateWaveform(true);
  setControlState("paused");
}

function resumeText() {
  if (!window.speechSynthesis || !window.speechSynthesis.paused) return;

  window.speechSynthesis.resume();
  if (status) status.textContent = "▶️ Resumed";
  animateWaveform(false);
  setControlState("speaking");
}

function init() {
  updateDisplayValues();
  buildWaveform();
  stopWaveform();
  setControlState("idle");
  renderHistory();

  if (window.speechSynthesis) {
    populateVoices();
    window.speechSynthesis.onvoiceschanged = populateVoices;
  } else {
    if (status) status.textContent = "❌ Speech synthesis is not supported in this browser.";
    [speakBtn, pauseBtn, resumeBtn, stopBtn].forEach((button) => {
      if (button) button.disabled = true;
    });
  }

  const savedTheme = localStorage.getItem("theme");
  applyTheme(savedTheme === "light");

  if (rate) {
    rate.addEventListener("input", updateDisplayValues);
  }

  if (pitch) {
    pitch.addEventListener("input", updateDisplayValues);
  }

  if (speakBtn) speakBtn.addEventListener("click", speakText);
  if (pauseBtn) pauseBtn.addEventListener("click", pauseText);
  if (resumeBtn) resumeBtn.addEventListener("click", resumeText);
  if (stopBtn) stopBtn.addEventListener("click", stopText);
  if (clearHistoryBtn) clearHistoryBtn.addEventListener("click", clearHistory);
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      applyTheme(!document.body.classList.contains("light"));
    });
  }
}

init();
