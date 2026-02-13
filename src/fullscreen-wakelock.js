import { dom } from "./dom.js";
import { t } from "./i18n.js";

let wakeLockSentinel = null;
const wakeLockSentinels = new Set();
let wakeLockSyncQueue = Promise.resolve();
let keepAwakeEnabled = false;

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

function setKeepAwakeEnabled(value) {
  keepAwakeEnabled = Boolean(value);
}

function getKeepAwakeEnabled() {
  return keepAwakeEnabled;
}

function updateFullscreenButton() {
  if (!dom.fullscreenButton) {
    return;
  }

  if (!supportsFullscreen()) {
    dom.fullscreenButton.hidden = true;
    return;
  }

  dom.fullscreenButton.hidden = false;
  const fullscreenActive = isFullscreen();
  dom.fullscreenButton.setAttribute("aria-label", fullscreenActive ? t("exitFullscreen") : t("enterFullscreen"));
  dom.fullscreenButton.title = fullscreenActive ? t("exitFullscreen") : t("enterFullscreen");
  if (dom.fullscreenEnterIcon) {
    dom.fullscreenEnterIcon.hidden = fullscreenActive;
  }
  if (dom.fullscreenExitIcon) {
    dom.fullscreenExitIcon.hidden = !fullscreenActive;
  }
}

function updateKeepAwakeControlState() {
  if (!dom.keepAwakeToggle) {
    return;
  }

  dom.keepAwakeToggle.checked = keepAwakeEnabled;
  const wakeLockAvailable = supportsWakeLock();
  dom.keepAwakeToggle.disabled = !wakeLockAvailable;
  if (dom.keepAwakeNote) {
    dom.keepAwakeNote.hidden = wakeLockAvailable;
  }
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

function setupFullscreenToggle() {
  if (!dom.fullscreenButton) {
    return;
  }

  updateFullscreenButton();

  dom.fullscreenButton.addEventListener("click", async () => {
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

export {
  setupFullscreenToggle,
  updateFullscreenButton,
  syncWakeLockWithFullscreen,
  setKeepAwakeEnabled,
  getKeepAwakeEnabled,
  updateKeepAwakeControlState,
  releaseWakeLock
};
