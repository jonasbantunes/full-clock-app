import { dom } from "./dom.js";
import {
  KEEP_AWAKE_STORAGE_KEY,
  AUTO_HIDE_CONTROLS_STORAGE_KEY,
  CONTROLS_AUTO_HIDE_DELAY_MS,
  TOAST_VISIBLE_DURATION_MS,
  TOAST_EXIT_DURATION_MS,
  TIME_FORMAT_24H,
  TIME_FORMAT_12H
} from "./constants.js";
import {
  loadStoredBoolean,
  saveStoredBoolean,
  saveStoredDisplayLanguagePreference,
  saveStoredTimeFormatPreference
} from "./preferences.js";
import { setLocale, t, isSupportedLocale, updateLanguageControlState } from "./i18n.js";
import {
  renderClock,
  setTimeFormatPreference,
  getTimeFormatPreference,
  updateTimeFormatControlState
} from "./clock.js";
import {
  syncWakeLockWithFullscreen,
  setKeepAwakeEnabled,
  getKeepAwakeEnabled,
  updateKeepAwakeControlState,
  updateFullscreenButton
} from "./fullscreen-wakelock.js";

let autoHideControlsEnabled = false;
let controlsHideTimeoutId = null;
let toastHideTimeoutId = null;
let toastFinalizeTimeoutId = null;

function setAutoHideControlsEnabled(value) {
  autoHideControlsEnabled = Boolean(value);
}

function getAutoHideControlsEnabled() {
  return autoHideControlsEnabled;
}

function showControls() {
  if (!dom.controlsElement) {
    return;
  }
  dom.controlsElement.classList.remove("is-hidden");
}

function hideControls() {
  if (!dom.controlsElement) {
    return;
  }
  dom.controlsElement.classList.add("is-hidden");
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
  if (!autoHideControlsEnabled || document.hidden || dom.settingsDialog?.open || dom.languageDialog?.open) {
    return;
  }
  controlsHideTimeoutId = window.setTimeout(() => {
    if (dom.settingsDialog?.open || dom.languageDialog?.open) {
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

function updateAutoHideControlsState() {
  if (!dom.autoHideControlsToggle) {
    return;
  }
  dom.autoHideControlsToggle.checked = autoHideControlsEnabled;
}

function showToast(message) {
  if (!dom.toastElement || !message) {
    return;
  }

  if (toastHideTimeoutId !== null) {
    window.clearTimeout(toastHideTimeoutId);
    toastHideTimeoutId = null;
  }
  if (toastFinalizeTimeoutId !== null) {
    window.clearTimeout(toastFinalizeTimeoutId);
    toastFinalizeTimeoutId = null;
  }

  dom.toastElement.textContent = message;
  dom.toastElement.hidden = false;
  dom.toastElement.classList.remove("is-hiding");
  dom.toastElement.classList.remove("is-visible");
  void dom.toastElement.offsetWidth;
  dom.toastElement.classList.add("is-visible");

  toastHideTimeoutId = window.setTimeout(() => {
    dom.toastElement.classList.remove("is-visible");
    dom.toastElement.classList.add("is-hiding");
    toastFinalizeTimeoutId = window.setTimeout(() => {
      dom.toastElement.classList.remove("is-hiding");
      dom.toastElement.hidden = true;
      toastFinalizeTimeoutId = null;
    }, TOAST_EXIT_DURATION_MS);
    toastHideTimeoutId = null;
  }, TOAST_VISIBLE_DURATION_MS);
}

function setupControlsAutoHide() {
  if (!dom.controlsElement) {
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
  if (
    !dom.settingsButton ||
    !dom.settingsDialog ||
    !dom.keepAwakeToggle ||
    !dom.autoHideControlsToggle ||
    !dom.timeFormat24hInput ||
    !dom.timeFormat12hInput
  ) {
    return;
  }

  setKeepAwakeEnabled(loadStoredBoolean(KEEP_AWAKE_STORAGE_KEY, getKeepAwakeEnabled()));
  setAutoHideControlsEnabled(loadStoredBoolean(AUTO_HIDE_CONTROLS_STORAGE_KEY, getAutoHideControlsEnabled()));
  updateKeepAwakeControlState();
  updateAutoHideControlsState();
  updateTimeFormatControlState();

  dom.settingsButton.addEventListener("click", () => {
    clearControlsHideTimer();
    showControls();
    if (typeof dom.settingsDialog.showModal === "function") {
      dom.settingsDialog.showModal();
      return;
    }
    dom.settingsDialog.setAttribute("open", "open");
  });

  dom.keepAwakeToggle.addEventListener("change", async (event) => {
    const target = event.currentTarget;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    setKeepAwakeEnabled(target.checked);
    saveStoredBoolean(KEEP_AWAKE_STORAGE_KEY, target.checked);
    await syncWakeLockWithFullscreen();
  });

  dom.autoHideControlsToggle.addEventListener("change", (event) => {
    const target = event.currentTarget;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    setAutoHideControlsEnabled(target.checked);
    saveStoredBoolean(AUTO_HIDE_CONTROLS_STORAGE_KEY, target.checked);
    revealControlsTemporarily();
    if (!autoHideControlsEnabled) {
      clearControlsHideTimer();
      showControls();
    }
  });

  const timeFormatInputs = [dom.timeFormat24hInput, dom.timeFormat12hInput];
  for (const input of timeFormatInputs) {
    input.addEventListener("change", (event) => {
      const target = event.currentTarget;
      if (!(target instanceof HTMLInputElement)) {
        return;
      }
      if (target.value !== TIME_FORMAT_24H && target.value !== TIME_FORMAT_12H) {
        return;
      }

      setTimeFormatPreference(target.value);
      saveStoredTimeFormatPreference(getTimeFormatPreference());
      updateTimeFormatControlState();
      renderClock();
    });
  }

  dom.settingsDialog.addEventListener("close", () => {
    if (autoHideControlsEnabled) {
      scheduleControlsHide();
    }
  });
}

function setupLanguageDialog() {
  if (!dom.languageButton || !dom.languageDialog || !dom.displayLanguageInputs.length) {
    return;
  }

  updateLanguageControlState();

  dom.languageButton.addEventListener("click", () => {
    clearControlsHideTimer();
    showControls();
    if (typeof dom.languageDialog.showModal === "function") {
      dom.languageDialog.showModal();
      return;
    }
    dom.languageDialog.setAttribute("open", "open");
  });

  for (const input of dom.displayLanguageInputs) {
    if (!(input instanceof HTMLInputElement)) {
      continue;
    }

    input.addEventListener("change", (event) => {
      const target = event.currentTarget;
      if (!(target instanceof HTMLInputElement) || !isSupportedLocale(target.value)) {
        return;
      }

      setLocale(target.value);
      saveStoredDisplayLanguagePreference(target.value, isSupportedLocale);
      renderClock();
      updateFullscreenButton();
      showToast(t("languageChanged"));
      if (typeof dom.languageDialog.close === "function") {
        dom.languageDialog.close();
      } else {
        dom.languageDialog.removeAttribute("open");
        if (autoHideControlsEnabled) {
          scheduleControlsHide();
        }
      }
    });
  }

  dom.languageDialog.addEventListener("close", () => {
    if (autoHideControlsEnabled) {
      scheduleControlsHide();
    }
  });
}

export {
  setupSettingsDialog,
  setupLanguageDialog,
  setupControlsAutoHide,
  showToast,
  setAutoHideControlsEnabled,
  getAutoHideControlsEnabled,
  updateAutoHideControlsState
};
