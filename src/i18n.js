import { dom } from "./dom.js";
import { SUPPORTED_LOCALES, TRANSLATIONS } from "./constants.js";
import { loadStoredDisplayLanguagePreference } from "./preferences.js";

let currentLocale = "en";

function getBrowserLocales() {
  return Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? navigator.languages
    : [navigator.language];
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

function updateLanguageControlState() {
  if (!isSupportedLocale(currentLocale) || !dom.displayLanguageInputs.length) {
    return;
  }

  for (const input of dom.displayLanguageInputs) {
    if (!(input instanceof HTMLInputElement)) {
      continue;
    }
    input.checked = input.value === currentLocale;
  }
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

  updateLanguageControlState();
}

function initializeLocalization() {
  const storedPreference = loadStoredDisplayLanguagePreference(isSupportedLocale);
  currentLocale = storedPreference && isSupportedLocale(storedPreference) ? storedPreference : detectLocale();
  applyLocalization();
}

function setLocale(locale) {
  if (!isSupportedLocale(locale)) {
    return false;
  }
  currentLocale = locale;
  applyLocalization();
  return true;
}

function getCurrentLocale() {
  return currentLocale;
}

export {
  initializeLocalization,
  applyLocalization,
  setLocale,
  getCurrentLocale,
  t,
  isSupportedLocale,
  updateLanguageControlState
};
