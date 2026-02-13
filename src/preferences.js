import {
  DISPLAY_LANGUAGE_STORAGE_KEY,
  TIME_FORMAT_STORAGE_KEY,
  TIME_FORMAT_24H,
  TIME_FORMAT_12H
} from "./constants.js";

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

function loadStoredDisplayLanguagePreference(isSupportedLocale) {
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

function saveStoredDisplayLanguagePreference(locale, isSupportedLocale) {
  if (!isSupportedLocale(locale)) {
    return;
  }

  try {
    window.localStorage.setItem(DISPLAY_LANGUAGE_STORAGE_KEY, locale);
  } catch (error) {
    console.warn(`Unable to save setting "${DISPLAY_LANGUAGE_STORAGE_KEY}" to localStorage:`, error);
  }
}

function loadStoredTimeFormatPreference(fallback) {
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

function saveStoredTimeFormatPreference(timeFormatPreference) {
  try {
    window.localStorage.setItem(TIME_FORMAT_STORAGE_KEY, timeFormatPreference);
  } catch (error) {
    console.warn(`Unable to save setting "${TIME_FORMAT_STORAGE_KEY}" to localStorage:`, error);
  }
}

export {
  loadStoredBoolean,
  saveStoredBoolean,
  loadStoredDisplayLanguagePreference,
  saveStoredDisplayLanguagePreference,
  loadStoredTimeFormatPreference,
  saveStoredTimeFormatPreference
};
