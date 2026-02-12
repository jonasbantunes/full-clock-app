const clockElement = document.getElementById("clock");
const controlsElement = document.getElementById("controls");
const fullscreenButton = document.getElementById("fullscreen-toggle");
const fullscreenEnterIcon = document.getElementById("fullscreen-icon-enter");
const fullscreenExitIcon = document.getElementById("fullscreen-icon-exit");
const settingsButton = document.getElementById("settings-toggle");
const settingsDialog = document.getElementById("settings-dialog");
const keepAwakeToggle = document.getElementById("keep-awake-toggle");
const autoHideControlsToggle = document.getElementById("auto-hide-controls-toggle");
const keepAwakeNote = document.getElementById("keep-awake-note");
let wakeLockSentinel = null;
const wakeLockSentinels = new Set();
let wakeLockSyncQueue = Promise.resolve();
let controlsHideTimeoutId = null;
const KEEP_AWAKE_STORAGE_KEY = "keepAwakeEnabled";
const AUTO_HIDE_CONTROLS_STORAGE_KEY = "autoHideControlsEnabled";
const CONTROLS_AUTO_HIDE_DELAY_MS = 4000;
let keepAwakeEnabled = false;
let autoHideControlsEnabled = false;

function loadStoredBoolean(key, fallback) {
  try {
    const storedValue = window.localStorage.getItem(key);
    if (storedValue === null) {
      return fallback;
    }
    return storedValue === "true";
  } catch (error) {
    console.warn(`Unable to read setting "${key}" from localStorage:`, error);
    return fallback;
  }
}

function saveStoredBoolean(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch (error) {
    console.warn(`Unable to save setting "${key}" to localStorage:`, error);
  }
}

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
  keepAwakeEnabled = loadStoredBoolean(KEEP_AWAKE_STORAGE_KEY, keepAwakeEnabled);
}

function saveKeepAwakePreference() {
  saveStoredBoolean(KEEP_AWAKE_STORAGE_KEY, keepAwakeEnabled);
}

function loadAutoHideControlsPreference() {
  autoHideControlsEnabled = loadStoredBoolean(AUTO_HIDE_CONTROLS_STORAGE_KEY, autoHideControlsEnabled);
}

function saveAutoHideControlsPreference() {
  saveStoredBoolean(AUTO_HIDE_CONTROLS_STORAGE_KEY, autoHideControlsEnabled);
}

function showControls() {
  if (!controlsElement) {
    return;
  }
  controlsElement.classList.remove("is-hidden");
}

function hideControls() {
  if (!controlsElement) {
    return;
  }
  controlsElement.classList.add("is-hidden");
}

function clearControlsHideTimer() {
  if (controlsHideTimeoutId === null) {
    return;
  }
  window.clearTimeout(controlsHideTimeoutId);
  controlsHideTimeoutId = null;
}

function scheduleControlsHide() {
  clearControlsHideTimer();
  if (!autoHideControlsEnabled || document.hidden || settingsDialog?.open) {
    return;
  }
  controlsHideTimeoutId = window.setTimeout(() => {
    if (settingsDialog?.open) {
      scheduleControlsHide();
      return;
    }
    hideControls();
    controlsHideTimeoutId = null;
  }, CONTROLS_AUTO_HIDE_DELAY_MS);
}

function revealControlsTemporarily() {
  showControls();
  scheduleControlsHide();
}

async function acquireWakeLock() {
  if (!keepAwakeEnabled || !supportsWakeLock() || wakeLockSentinel || document.hidden || !isFullscreen()) {
    return;
  }

  try {
    wakeLockSentinel = await navigator.wakeLock.request("screen");
    const acquiredLock = wakeLockSentinel;
    wakeLockSentinels.add(acquiredLock);
    acquiredLock.addEventListener("release", () => {
      wakeLockSentinels.delete(acquiredLock);
      if (wakeLockSentinel === acquiredLock) {
        wakeLockSentinel = null;
      }
    });
  } catch (error) {
    console.error("Wake Lock request failed:", error);
    wakeLockSentinel = null;
  }
}

async function releaseWakeLock() {
  if (!wakeLockSentinel && wakeLockSentinels.size === 0) {
    return;
  }

  const locksToRelease = wakeLockSentinels.size > 0 ? Array.from(wakeLockSentinels) : [wakeLockSentinel];
  wakeLockSentinels.clear();
  wakeLockSentinel = null;
  for (const lock of locksToRelease) {
    if (!lock) {
      continue;
    }
    try {
      await lock.release();
    } catch (error) {
      console.error("Wake Lock release failed:", error);
    }
  }
}

function syncWakeLockWithFullscreen() {
  wakeLockSyncQueue = wakeLockSyncQueue
    .catch(() => {})
    .then(async () => {
      if (keepAwakeEnabled && isFullscreen() && !document.hidden) {
        await acquireWakeLock();
      } else {
        await releaseWakeLock();
      }
    });
  return wakeLockSyncQueue;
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

function updateAutoHideControlsState() {
  if (!autoHideControlsToggle) {
    return;
  }
  autoHideControlsToggle.checked = autoHideControlsEnabled;
}

function setupControlsAutoHide() {
  if (!controlsElement) {
    return;
  }

  const onUserInteraction = () => {
    if (!autoHideControlsEnabled) {
      return;
    }
    revealControlsTemporarily();
  };

  const interactionEvents = ["keydown", "mousemove", "touchstart", "pointerdown"];
  for (const eventName of interactionEvents) {
    document.addEventListener(eventName, onUserInteraction, { passive: true });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearControlsHideTimer();
      showControls();
      return;
    }
    revealControlsTemporarily();
  });

  if (autoHideControlsEnabled) {
    revealControlsTemporarily();
  } else {
    showControls();
  }
}

function setupSettingsDialog() {
  if (!settingsButton || !settingsDialog || !keepAwakeToggle || !autoHideControlsToggle) {
    return;
  }

  loadKeepAwakePreference();
  loadAutoHideControlsPreference();
  updateKeepAwakeControlState();
  updateAutoHideControlsState();

  settingsButton.addEventListener("click", () => {
    clearControlsHideTimer();
    showControls();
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

  autoHideControlsToggle.addEventListener("change", (event) => {
    const target = event.currentTarget;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    autoHideControlsEnabled = target.checked;
    saveAutoHideControlsPreference();
    revealControlsTemporarily();
    if (!autoHideControlsEnabled) {
      clearControlsHideTimer();
      showControls();
    }
  });

  settingsDialog.addEventListener("close", () => {
    if (autoHideControlsEnabled) {
      scheduleControlsHide();
    }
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
setupControlsAutoHide();
setupFullscreenToggle();
registerServiceWorker();
