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
const TRANSLATIONS = {
  en: {
    appTitle: "Fullscreen Clock",
    currentTime: "Current time",
    clockControls: "Clock controls",
    openSettings: "Open settings",
    settings: "Settings",
    keepAwakeInFullscreen: "Keep screen awake in fullscreen",
    autoHideButtons: "Auto-hide buttons after inactivity",
    wakeLockUnsupported: "Wake Lock is not supported in this browser.",
    close: "Close",
    enterFullscreen: "Enter fullscreen",
    exitFullscreen: "Exit fullscreen"
  },
  "pt-BR": {
    appTitle: "Relógio em Tela Cheia",
    currentTime: "Hora atual",
    clockControls: "Controles do relógio",
    openSettings: "Abrir configurações",
    settings: "Configurações",
    keepAwakeInFullscreen: "Manter a tela ativa em tela cheia",
    autoHideButtons: "Ocultar botões automaticamente após inatividade",
    wakeLockUnsupported: "O Wake Lock não é compatível com este navegador.",
    close: "Fechar",
    enterFullscreen: "Entrar em tela cheia",
    exitFullscreen: "Sair da tela cheia"
  },
  "es-419": {
    appTitle: "Reloj de Pantalla Completa",
    currentTime: "Hora actual",
    clockControls: "Controles del reloj",
    openSettings: "Abrir ajustes",
    settings: "Ajustes",
    keepAwakeInFullscreen: "Mantener la pantalla activa en pantalla completa",
    autoHideButtons: "Ocultar botones automáticamente tras inactividad",
    wakeLockUnsupported: "Wake Lock no es compatible con este navegador.",
    close: "Cerrar",
    enterFullscreen: "Entrar en pantalla completa",
    exitFullscreen: "Salir de pantalla completa"
  }
};
let wakeLockSentinel = null;
const wakeLockSentinels = new Set();
let wakeLockSyncQueue = Promise.resolve();
let controlsHideTimeoutId = null;
const KEEP_AWAKE_STORAGE_KEY = "keepAwakeEnabled";
const AUTO_HIDE_CONTROLS_STORAGE_KEY = "autoHideControlsEnabled";
const CONTROLS_AUTO_HIDE_DELAY_MS = 4000;
let currentLocale = "en";
let timeFormatter = createTimeFormatter(currentLocale);
let keepAwakeEnabled = false;
let autoHideControlsEnabled = false;

function createTimeFormatter(locale) {
  return new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });
}

function normalizeLocale(locale) {
  if (!locale) {
    return null;
  }

  const normalized = locale.toLowerCase();
  if (normalized === "pt-br" || normalized.startsWith("pt-br-")) {
    return "pt-BR";
  }
  if (normalized.startsWith("pt")) {
    return "pt-BR";
  }
  if (normalized === "es-419" || normalized.startsWith("es-419-")) {
    return "es-419";
  }
  if (normalized.startsWith("es")) {
    return "es-419";
  }
  if (normalized.startsWith("en")) {
    return "en";
  }
  return null;
}

function detectLocale() {
  const browserLocales = Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? navigator.languages
    : [navigator.language];
  for (const locale of browserLocales) {
    const supportedLocale = normalizeLocale(locale);
    if (supportedLocale && TRANSLATIONS[supportedLocale]) {
      return supportedLocale;
    }
  }
  return "en";
}

function t(key) {
  return TRANSLATIONS[currentLocale][key] || TRANSLATIONS.en[key] || key;
}

function applyLocalization() {
  document.documentElement.lang = currentLocale;
  timeFormatter = createTimeFormatter(currentLocale);

  const textElements = document.querySelectorAll("[data-i18n]");
  for (const element of textElements) {
    const key = element.getAttribute("data-i18n");
    if (!key) {
      continue;
    }
    element.textContent = t(key);
  }

  const ariaLabelElements = document.querySelectorAll("[data-i18n-aria-label]");
  for (const element of ariaLabelElements) {
    const key = element.getAttribute("data-i18n-aria-label");
    if (!key) {
      continue;
    }
    element.setAttribute("aria-label", t(key));
  }

  const titleElements = document.querySelectorAll("[data-i18n-title]");
  for (const element of titleElements) {
    const key = element.getAttribute("data-i18n-title");
    if (!key) {
      continue;
    }
    element.setAttribute("title", t(key));
  }

  updateFullscreenButton();
}

function initializeLocalization() {
  currentLocale = detectLocale();
  applyLocalization();
}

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
  return timeFormatter.format(date);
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
  fullscreenButton.setAttribute("aria-label", fullscreenActive ? t("exitFullscreen") : t("enterFullscreen"));
  fullscreenButton.title = fullscreenActive ? t("exitFullscreen") : t("enterFullscreen");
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

initializeLocalization();
startClock();
setupSettingsDialog();
setupControlsAutoHide();
setupFullscreenToggle();
registerServiceWorker();
