// Keep the downloadable sheet usable directly from disk.
if (["https:", "http:"].includes(location.protocol)) {
  if (document.head && !document.querySelector('link[rel="manifest"]')) {
    const manifestLink = document.createElement("link");
    manifestLink.rel = "manifest";
    manifestLink.href = "./manifest.webmanifest";
    document.head.appendChild(manifestLink);
  }
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" })
        .catch(error => console.warn("Offline setup failed.", error));
    });
  }
}
