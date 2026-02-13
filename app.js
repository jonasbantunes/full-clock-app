const clockElement = document.getElementById("clock");
const controlsElement = document.getElementById("controls");
const fullscreenButton = document.getElementById("fullscreen-toggle");
const fullscreenEnterIcon = document.getElementById("fullscreen-icon-enter");
const fullscreenExitIcon = document.getElementById("fullscreen-icon-exit");
const settingsButton = document.getElementById("settings-toggle");
const languageButton = document.getElementById("language-toggle");
const settingsDialog = document.getElementById("settings-dialog");
const languageDialog = document.getElementById("language-dialog");
const keepAwakeToggle = document.getElementById("keep-awake-toggle");
const autoHideControlsToggle = document.getElementById("auto-hide-controls-toggle");
const displayLanguageInputs = document.querySelectorAll('input[name="display-language"]');
const timeFormat24hInput = document.getElementById("time-format-24h");
const timeFormat12hInput = document.getElementById("time-format-12h");
const keepAwakeNote = document.getElementById("keep-awake-note");
const toastElement = document.getElementById("toast");
const TRANSLATIONS = {
  en: {
    appTitle: "Fullscreen Clock",
    currentTime: "Current time",
    clockControls: "Clock controls",
    openSettings: "Open settings",
    openLanguage: "Open language selector",
    settings: "Settings",
    language: "Language",
    languageSelection: "Language",
    languageChanged: "Language updated",
    keepAwakeInFullscreen: "Keep screen awake in fullscreen",
    autoHideButtons: "Auto-hide buttons after inactivity",
    timeFormat: "Time format",
    timeFormat24h: "24-hour",
    timeFormat12h: "12-hour (AM/PM)",
    wakeLockUnsupported: "Wake Lock is not supported in this browser.",
    amLabel: "AM",
    pmLabel: "PM",
    close: "Close",
    enterFullscreen: "Enter fullscreen",
    exitFullscreen: "Exit fullscreen"
  },
  "pt-BR": {
    appTitle: "Relógio em Tela Cheia",
    currentTime: "Hora atual",
    clockControls: "Controles do relógio",
    openSettings: "Abrir configurações",
    openLanguage: "Abrir seletor de idioma",
    settings: "Configurações",
    language: "Idioma",
    languageSelection: "Idioma",
    languageChanged: "Idioma atualizado",
    keepAwakeInFullscreen: "Manter a tela ativa em tela cheia",
    autoHideButtons: "Ocultar botões automaticamente após inatividade",
    timeFormat: "Formato de hora",
    timeFormat24h: "24 horas",
    timeFormat12h: "12 horas (AM/PM)",
    wakeLockUnsupported: "O Wake Lock não é compatível com este navegador.",
    amLabel: "AM",
    pmLabel: "PM",
    close: "Fechar",
    enterFullscreen: "Entrar em tela cheia",
    exitFullscreen: "Sair da tela cheia"
  },
  "es-419": {
    appTitle: "Reloj de Pantalla Completa",
    currentTime: "Hora actual",
    clockControls: "Controles del reloj",
    openSettings: "Abrir ajustes",
    openLanguage: "Abrir selector de idioma",
    settings: "Ajustes",
    language: "Idioma",
    languageSelection: "Idioma",
    languageChanged: "Idioma actualizado",
    keepAwakeInFullscreen: "Mantener la pantalla activa en pantalla completa",
    autoHideButtons: "Ocultar botones automáticamente tras inactividad",
    timeFormat: "Formato de hora",
    timeFormat24h: "24 horas",
    timeFormat12h: "12 horas (AM/PM)",
    wakeLockUnsupported: "Wake Lock no es compatible con este navegador.",
    amLabel: "AM",
    pmLabel: "PM",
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
const DISPLAY_LANGUAGE_STORAGE_KEY = "displayLanguagePreference";
const TIME_FORMAT_STORAGE_KEY = "timeFormatPreference";
const CONTROLS_AUTO_HIDE_DELAY_MS = 4000;
const TIME_FORMAT_24H = "24h";
const TIME_FORMAT_12H = "12h";
const SUPPORTED_LOCALES = ["en", "pt-BR", "es-419"];
let currentLocale = "en";
let keepAwakeEnabled = false;
let autoHideControlsEnabled = false;
let timeFormatPreference = TIME_FORMAT_24H;
let toastHideTimeoutId = null;
let toastFinalizeTimeoutId = null;
const TOAST_VISIBLE_DURATION_MS = 2600;
const TOAST_EXIT_DURATION_MS = 520;

function getBrowserLocales() {
  return Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? navigator.languages
    : [navigator.language];
}

function pad2(value) {
  return String(value).padStart(2, "0");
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
  const browserLocales = getBrowserLocales();
  for (const locale of browserLocales) {
    const supportedLocale = normalizeLocale(locale);
    if (supportedLocale && TRANSLATIONS[supportedLocale]) {
      return supportedLocale;
    }
  }
  return "en";
}

function isSupportedLocale(locale) {
  return SUPPORTED_LOCALES.includes(locale);
}

function t(key) {
  return TRANSLATIONS[currentLocale][key] || TRANSLATIONS.en[key] || key;
}

function applyLocalization() {
  document.documentElement.lang = currentLocale;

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
  updateLanguageControlState();
}

function initializeLocalization() {
  const storedPreference = loadStoredDisplayLanguagePreference();
  currentLocale = storedPreference && isSupportedLocale(storedPreference) ? storedPreference : detectLocale();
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

function loadStoredDisplayLanguagePreference() {
  try {
    const storedValue = window.localStorage.getItem(DISPLAY_LANGUAGE_STORAGE_KEY);
    if (isSupportedLocale(storedValue)) {
      return storedValue;
    }
    return null;
  } catch (error) {
    console.warn(`Unable to read setting "${DISPLAY_LANGUAGE_STORAGE_KEY}" from localStorage:`, error);
    return null;
  }
}

function saveStoredDisplayLanguagePreference(locale) {
  if (!isSupportedLocale(locale)) {
    return;
  }

  try {
    window.localStorage.setItem(DISPLAY_LANGUAGE_STORAGE_KEY, locale);
  } catch (error) {
    console.warn(`Unable to save setting "${DISPLAY_LANGUAGE_STORAGE_KEY}" to localStorage:`, error);
  }
}

function loadStoredTimeFormatPreference() {
  const fallback = guessInitialTimeFormat();
  try {
    const storedValue = window.localStorage.getItem(TIME_FORMAT_STORAGE_KEY);
    if (storedValue === TIME_FORMAT_24H || storedValue === TIME_FORMAT_12H) {
      return storedValue;
    }
    return fallback;
  } catch (error) {
    console.warn(`Unable to read setting "${TIME_FORMAT_STORAGE_KEY}" from localStorage:`, error);
    return fallback;
  }
}

function saveStoredTimeFormatPreference() {
  try {
    window.localStorage.setItem(TIME_FORMAT_STORAGE_KEY, timeFormatPreference);
  } catch (error) {
    console.warn(`Unable to save setting "${TIME_FORMAT_STORAGE_KEY}" to localStorage:`, error);
  }
}

function guessTimeFormatFromIntlLocale(locale) {
  try {
    const resolved = new Intl.DateTimeFormat(locale).resolvedOptions();
    if (resolved.hour12 === true || resolved.hourCycle === "h11" || resolved.hourCycle === "h12") {
      return TIME_FORMAT_12H;
    }
    if (resolved.hour12 === false || resolved.hourCycle === "h23" || resolved.hourCycle === "h24") {
      return TIME_FORMAT_24H;
    }
  } catch (error) {
    console.warn("Unable to infer hour cycle from Intl for locale:", locale, error);
  }
  return null;
}

function guessTimeFormatFromLocaleFallback(locale) {
  if (!locale) {
    return null;
  }

  const normalized = locale.toLowerCase();
  if (normalized === "pt-br" || normalized.startsWith("pt-br-") || normalized.startsWith("pt")) {
    return TIME_FORMAT_24H;
  }
  if (normalized === "es-419" || normalized.startsWith("es-419-") || normalized.startsWith("es")) {
    return TIME_FORMAT_24H;
  }
  if (
    normalized === "en-us" ||
    normalized.startsWith("en-us-") ||
    normalized === "en-ph" ||
    normalized.startsWith("en-ph-") ||
    normalized === "en-ca" ||
    normalized.startsWith("en-ca-") ||
    normalized === "en-au" ||
    normalized.startsWith("en-au-") ||
    normalized === "en-nz" ||
    normalized.startsWith("en-nz-") ||
    normalized.startsWith("en")
  ) {
    return TIME_FORMAT_12H;
  }
  return null;
}

function guessInitialTimeFormat() {
  for (const locale of getBrowserLocales()) {
    const intlGuess = guessTimeFormatFromIntlLocale(locale);
    if (intlGuess) {
      return intlGuess;
    }
  }
  for (const locale of getBrowserLocales()) {
    const fallbackGuess = guessTimeFormatFromLocaleFallback(locale);
    if (fallbackGuess) {
      return fallbackGuess;
    }
  }
  return TIME_FORMAT_24H;
}

function initializeTimeFormatPreference() {
  timeFormatPreference = loadStoredTimeFormatPreference();
}

function getMeridiemLabel(hours) {
  return hours >= 12 ? t("pmLabel") : t("amLabel");
}

function formatTime(date) {
  const hours = date.getHours();
  const minutes = pad2(date.getMinutes());
  const seconds = pad2(date.getSeconds());

  if (timeFormatPreference === TIME_FORMAT_12H) {
    const hour12 = hours % 12 || 12;
    return `${String(hour12)}:${minutes}:${seconds} ${getMeridiemLabel(hours)}`;
  }

  return `${pad2(hours)}:${minutes}:${seconds}`;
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
  if (!autoHideControlsEnabled || document.hidden || settingsDialog?.open || languageDialog?.open) {
    return;
  }
  controlsHideTimeoutId = window.setTimeout(() => {
    if (settingsDialog?.open || languageDialog?.open) {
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

function updateLanguageControlState() {
  if (!isSupportedLocale(currentLocale) || !displayLanguageInputs.length) {
    return;
  }

  for (const input of displayLanguageInputs) {
    if (!(input instanceof HTMLInputElement)) {
      continue;
    }
    input.checked = input.value === currentLocale;
  }
}

function updateTimeFormatControlState() {
  if (timeFormat24hInput) {
    timeFormat24hInput.checked = timeFormatPreference === TIME_FORMAT_24H;
  }
  if (timeFormat12hInput) {
    timeFormat12hInput.checked = timeFormatPreference === TIME_FORMAT_12H;
  }
}

function showToast(message) {
  if (!toastElement || !message) {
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

  toastElement.textContent = message;
  toastElement.hidden = false;
  toastElement.classList.remove("is-hiding");
  toastElement.classList.remove("is-visible");
  void toastElement.offsetWidth;
  toastElement.classList.add("is-visible");

  toastHideTimeoutId = window.setTimeout(() => {
    toastElement.classList.remove("is-visible");
    toastElement.classList.add("is-hiding");
    toastFinalizeTimeoutId = window.setTimeout(() => {
      toastElement.classList.remove("is-hiding");
      toastElement.hidden = true;
      toastFinalizeTimeoutId = null;
    }, TOAST_EXIT_DURATION_MS);
    toastHideTimeoutId = null;
  }, TOAST_VISIBLE_DURATION_MS);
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
  if (
    !settingsButton ||
    !settingsDialog ||
    !keepAwakeToggle ||
    !autoHideControlsToggle ||
    !timeFormat24hInput ||
    !timeFormat12hInput
  ) {
    return;
  }

  loadKeepAwakePreference();
  loadAutoHideControlsPreference();
  updateKeepAwakeControlState();
  updateAutoHideControlsState();
  updateTimeFormatControlState();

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

  const timeFormatInputs = [timeFormat24hInput, timeFormat12hInput];
  for (const input of timeFormatInputs) {
    input.addEventListener("change", (event) => {
      const target = event.currentTarget;
      if (!(target instanceof HTMLInputElement)) {
        return;
      }
      if (target.value !== TIME_FORMAT_24H && target.value !== TIME_FORMAT_12H) {
        return;
      }

      timeFormatPreference = target.value;
      saveStoredTimeFormatPreference();
      updateTimeFormatControlState();
      renderClock();
    });
  }

  settingsDialog.addEventListener("close", () => {
    if (autoHideControlsEnabled) {
      scheduleControlsHide();
    }
  });
}

function setupLanguageDialog() {
  if (!languageButton || !languageDialog || !displayLanguageInputs.length) {
    return;
  }

  updateLanguageControlState();

  languageButton.addEventListener("click", () => {
    clearControlsHideTimer();
    showControls();
    if (typeof languageDialog.showModal === "function") {
      languageDialog.showModal();
      return;
    }
    languageDialog.setAttribute("open", "open");
  });

  for (const input of displayLanguageInputs) {
    if (!(input instanceof HTMLInputElement)) {
      continue;
    }

    input.addEventListener("change", (event) => {
      const target = event.currentTarget;
      if (!(target instanceof HTMLInputElement) || !isSupportedLocale(target.value)) {
        return;
      }

      currentLocale = target.value;
      saveStoredDisplayLanguagePreference(currentLocale);
      applyLocalization();
      renderClock();
      showToast(t("languageChanged"));
      if (typeof languageDialog.close === "function") {
        languageDialog.close();
      } else {
        languageDialog.removeAttribute("open");
        if (autoHideControlsEnabled) {
          scheduleControlsHide();
        }
      }
    });
  }

  languageDialog.addEventListener("close", () => {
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
initializeTimeFormatPreference();
startClock();
setupSettingsDialog();
setupLanguageDialog();
setupControlsAutoHide();
setupFullscreenToggle();
registerServiceWorker();
