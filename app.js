const clockElement = document.getElementById("clock");
const fullscreenButton = document.getElementById("fullscreen-toggle");

function formatTime(date) {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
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

function updateFullscreenButton() {
  if (!fullscreenButton) {
    return;
  }

  if (!supportsFullscreen()) {
    fullscreenButton.hidden = true;
    return;
  }

  fullscreenButton.hidden = false;
  fullscreenButton.textContent = isFullscreen() ? "Exit fullscreen" : "Enter fullscreen";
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
    }
  });

  document.addEventListener("fullscreenchange", updateFullscreenButton);
  document.addEventListener("webkitfullscreenchange", updateFullscreenButton);
}

startClock();
setupFullscreenToggle();
registerServiceWorker();
