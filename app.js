const clockElement = document.getElementById("clock");
const fullscreenButton = document.getElementById("fullscreen-toggle");
const fullscreenEnterIcon = document.getElementById("fullscreen-icon-enter");
const fullscreenExitIcon = document.getElementById("fullscreen-icon-exit");
const settingsButton = document.getElementById("settings-toggle");
const settingsDialog = document.getElementById("settings-dialog");
const keepAwakeToggle = document.getElementById("keep-awake-toggle");
const keepAwakeNote = document.getElementById("keep-awake-note");
let wakeLockSentinel = null;
const KEEP_AWAKE_STORAGE_KEY = "keepAwakeEnabled";
let keepAwakeEnabled = true;

function formatTime(date) {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

function renderClock() {
  if (!clockElement) {
    return;
  }

  clockElement.textContent = formatTime(new Date());
}

function startClock() {
  renderClock();
  window.setInterval(renderClock, 1000);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      renderClock();
    }
  });
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  try {
    await navigator.serviceWorker.register("./sw.js");
  } catch (error) {
    console.error("Service worker registration failed:", error);
  }
}

function isFullscreen() {
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

function supportsFullscreen() {
  const root = document.documentElement;
  return Boolean(root.requestFullscreen || root.webkitRequestFullscreen);
}

async function enterFullscreen() {
  const root = document.documentElement;
  if (root.requestFullscreen) {
    await root.requestFullscreen();
    return;
  }
  if (root.webkitRequestFullscreen) {
    root.webkitRequestFullscreen();
  }
}

async function exitFullscreen() {
  if (document.exitFullscreen) {
    await document.exitFullscreen();
    return;
  }
  if (document.webkitExitFullscreen) {
    document.webkitExitFullscreen();
  }
}

function supportsWakeLock() {
  return Boolean(navigator.wakeLock?.request);
}

function loadKeepAwakePreference() {
  const storedValue = window.localStorage.getItem(KEEP_AWAKE_STORAGE_KEY);
  if (storedValue === null) {
    return;
  }
  keepAwakeEnabled = storedValue === "true";
}

function saveKeepAwakePreference() {
  window.localStorage.setItem(KEEP_AWAKE_STORAGE_KEY, String(keepAwakeEnabled));
}

async function acquireWakeLock() {
  if (!keepAwakeEnabled || !supportsWakeLock() || wakeLockSentinel || document.hidden || !isFullscreen()) {
    return;
  }

  try {
    wakeLockSentinel = await navigator.wakeLock.request("screen");
    wakeLockSentinel.addEventListener("release", () => {
      wakeLockSentinel = null;
    });
  } catch (error) {
    console.error("Wake Lock request failed:", error);
    wakeLockSentinel = null;
  }
}

async function releaseWakeLock() {
  if (!wakeLockSentinel) {
    return;
  }

  const lock = wakeLockSentinel;
  wakeLockSentinel = null;
  try {
    await lock.release();
  } catch (error) {
    console.error("Wake Lock release failed:", error);
  }
}

async function syncWakeLockWithFullscreen() {
  if (keepAwakeEnabled && isFullscreen() && !document.hidden) {
    await acquireWakeLock();
  } else {
    await releaseWakeLock();
  }
}

function updateFullscreenButton() {
  if (!fullscreenButton) {
    return;
  }

  if (!supportsFullscreen()) {
    fullscreenButton.hidden = true;
    return;
  }

  fullscreenButton.hidden = false;
  const fullscreenActive = isFullscreen();
  fullscreenButton.setAttribute("aria-label", fullscreenActive ? "Exit fullscreen" : "Enter fullscreen");
  fullscreenButton.title = fullscreenActive ? "Exit fullscreen" : "Enter fullscreen";
  if (fullscreenEnterIcon) {
    fullscreenEnterIcon.hidden = fullscreenActive;
  }
  if (fullscreenExitIcon) {
    fullscreenExitIcon.hidden = !fullscreenActive;
  }
}

function updateKeepAwakeControlState() {
  if (!keepAwakeToggle) {
    return;
  }

  keepAwakeToggle.checked = keepAwakeEnabled;
  const wakeLockAvailable = supportsWakeLock();
  keepAwakeToggle.disabled = !wakeLockAvailable;
  if (keepAwakeNote) {
    keepAwakeNote.hidden = wakeLockAvailable;
  }
}

function setupSettingsDialog() {
  if (!settingsButton || !settingsDialog || !keepAwakeToggle) {
    return;
  }

  loadKeepAwakePreference();
  updateKeepAwakeControlState();

  settingsButton.addEventListener("click", () => {
    if (typeof settingsDialog.showModal === "function") {
      settingsDialog.showModal();
      return;
    }
    settingsDialog.setAttribute("open", "open");
  });

  keepAwakeToggle.addEventListener("change", async (event) => {
    const target = event.currentTarget;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    keepAwakeEnabled = target.checked;
    saveKeepAwakePreference();
    await syncWakeLockWithFullscreen();
  });
}

function setupFullscreenToggle() {
  if (!fullscreenButton) {
    return;
  }

  updateFullscreenButton();

  fullscreenButton.addEventListener("click", async () => {
    try {
      if (isFullscreen()) {
        await exitFullscreen();
      } else {
        await enterFullscreen();
      }
    } catch (error) {
      console.error("Fullscreen toggle failed:", error);
    } finally {
      updateFullscreenButton();
      await syncWakeLockWithFullscreen();
    }
  });

  const onFullscreenChange = async () => {
    updateFullscreenButton();
    await syncWakeLockWithFullscreen();
  };

  document.addEventListener("fullscreenchange", onFullscreenChange);
  document.addEventListener("webkitfullscreenchange", onFullscreenChange);
  document.addEventListener("visibilitychange", () => {
    void syncWakeLockWithFullscreen();
  });
  window.addEventListener("pagehide", () => {
    void releaseWakeLock();
  });
}

startClock();
setupSettingsDialog();
setupFullscreenToggle();
registerServiceWorker();
