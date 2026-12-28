
(() => {
  let deferredPrompt = null;

  const installSection = document.getElementById(
    "pwa-install-section"
  );

  const installButton = document.getElementById(
    "pwa-install-button"
  );

  const installMessage = document.getElementById(
    "pwa-install-message"
  );

  const standalone = window.matchMedia(
    "(display-mode: standalone)"
  );

  const isIOS =
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" &&
      navigator.maxTouchPoints > 1);

  function isInstalled() {
    return standalone.matches ||
      navigator.standalone === true;
  }

  function updateInstallSection() {
    installSection.hidden = isInstalled();
  }

  window.addEventListener(
    "beforeinstallprompt",
    (event) => {
      event.preventDefault();
      deferredPrompt = event;
      updateInstallSection();
    }
  );

  installButton.addEventListener("click", async () => {
    if (deferredPrompt) {
      const prompt = deferredPrompt;
      deferredPrompt = null;

      try {
        await prompt.prompt();
        const result = await prompt.userChoice;

        if (result.outcome === "accepted") {
          installMessage.textContent =
            "Installation requested.";
        }
      } catch (error) {
        installMessage.textContent =
          "Please use your browser's installation menu.";
      }

      return;
    }

    if (isIOS) {
      installMessage.textContent =
        "Open this website in Safari, tap Share, " +
        "then select Add to Home Screen.";
    } else {
      installMessage.textContent =
        "Open your browser menu and select Install App " +
        "or Add to Home Screen, if available.";
    }
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installSection.hidden = true;
  });

  standalone.addEventListener("change", updateInstallSection);

  updateInstallSection();
})();
