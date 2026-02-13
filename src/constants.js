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
    appTitle: "Rel\u00f3gio em Tela Cheia",
    currentTime: "Hora atual",
    clockControls: "Controles do rel\u00f3gio",
    openSettings: "Abrir configura\u00e7\u00f5es",
    openLanguage: "Abrir seletor de idioma",
    settings: "Configura\u00e7\u00f5es",
    language: "Idioma",
    languageSelection: "Idioma",
    languageChanged: "Idioma atualizado",
    keepAwakeInFullscreen: "Manter a tela ativa em tela cheia",
    autoHideButtons: "Ocultar bot\u00f5es automaticamente ap\u00f3s inatividade",
    timeFormat: "Formato de hora",
    timeFormat24h: "24 horas",
    timeFormat12h: "12 horas (AM/PM)",
    wakeLockUnsupported: "O Wake Lock n\u00e3o \u00e9 compat\u00edvel com este navegador.",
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
    autoHideButtons: "Ocultar botones autom\u00e1ticamente tras inactividad",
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

const KEEP_AWAKE_STORAGE_KEY = "keepAwakeEnabled";
const AUTO_HIDE_CONTROLS_STORAGE_KEY = "autoHideControlsEnabled";
const DISPLAY_LANGUAGE_STORAGE_KEY = "displayLanguagePreference";
const TIME_FORMAT_STORAGE_KEY = "timeFormatPreference";

const CONTROLS_AUTO_HIDE_DELAY_MS = 4000;
const TOAST_VISIBLE_DURATION_MS = 2600;
const TOAST_EXIT_DURATION_MS = 520;

const TIME_FORMAT_24H = "24h";
const TIME_FORMAT_12H = "12h";
const SUPPORTED_LOCALES = ["en", "pt-BR", "es-419"];

export {
  TRANSLATIONS,
  KEEP_AWAKE_STORAGE_KEY,
  AUTO_HIDE_CONTROLS_STORAGE_KEY,
  DISPLAY_LANGUAGE_STORAGE_KEY,
  TIME_FORMAT_STORAGE_KEY,
  CONTROLS_AUTO_HIDE_DELAY_MS,
  TOAST_VISIBLE_DURATION_MS,
  TOAST_EXIT_DURATION_MS,
  TIME_FORMAT_24H,
  TIME_FORMAT_12H,
  SUPPORTED_LOCALES
};
