import { initializeLocalization } from "./i18n.js";
import { initializeTimeFormatPreference, startClock } from "./clock.js";
import { setupSettingsDialog, setupLanguageDialog, setupControlsAutoHide } from "./ui.js";
import { setupFullscreenToggle } from "./fullscreen-wakelock.js";
import { registerServiceWorker } from "./service-worker.js";

function bootstrap() {
  initializeLocalization();
  initializeTimeFormatPreference();
  startClock();
  setupSettingsDialog();
  setupLanguageDialog();
  setupControlsAutoHide();
  setupFullscreenToggle();
  registerServiceWorker();
}

export default bootstrap;
