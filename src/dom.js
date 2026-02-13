const dom = {
  clockElement: document.getElementById("clock"),
  controlsElement: document.getElementById("controls"),
  fullscreenButton: document.getElementById("fullscreen-toggle"),
  fullscreenEnterIcon: document.getElementById("fullscreen-icon-enter"),
  fullscreenExitIcon: document.getElementById("fullscreen-icon-exit"),
  settingsButton: document.getElementById("settings-toggle"),
  languageButton: document.getElementById("language-toggle"),
  settingsDialog: document.getElementById("settings-dialog"),
  languageDialog: document.getElementById("language-dialog"),
  keepAwakeToggle: document.getElementById("keep-awake-toggle"),
  autoHideControlsToggle: document.getElementById("auto-hide-controls-toggle"),
  displayLanguageInputs: document.querySelectorAll('input[name="display-language"]'),
  timeFormat24hInput: document.getElementById("time-format-24h"),
  timeFormat12hInput: document.getElementById("time-format-12h"),
  keepAwakeNote: document.getElementById("keep-awake-note"),
  toastElement: document.getElementById("toast")
};

export { dom };
