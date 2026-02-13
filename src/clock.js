import { dom } from "./dom.js";
import { TIME_FORMAT_24H, TIME_FORMAT_12H } from "./constants.js";
import { loadStoredTimeFormatPreference } from "./preferences.js";
import { t } from "./i18n.js";

let timeFormatPreference = TIME_FORMAT_24H;

function getBrowserLocales() {
  return Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? navigator.languages
    : [navigator.language];
}

function pad2(value) {
  return String(value).padStart(2, "0");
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
  timeFormatPreference = loadStoredTimeFormatPreference(guessInitialTimeFormat());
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
  if (!dom.clockElement) {
    return;
  }

  dom.clockElement.textContent = formatTime(new Date());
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

function setTimeFormatPreference(value) {
  if (value !== TIME_FORMAT_24H && value !== TIME_FORMAT_12H) {
    return false;
  }
  timeFormatPreference = value;
  return true;
}

function getTimeFormatPreference() {
  return timeFormatPreference;
}

function updateTimeFormatControlState() {
  if (dom.timeFormat24hInput) {
    dom.timeFormat24hInput.checked = timeFormatPreference === TIME_FORMAT_24H;
  }
  if (dom.timeFormat12hInput) {
    dom.timeFormat12hInput.checked = timeFormatPreference === TIME_FORMAT_12H;
  }
}

export {
  initializeTimeFormatPreference,
  renderClock,
  startClock,
  setTimeFormatPreference,
  getTimeFormatPreference,
  updateTimeFormatControlState
};
