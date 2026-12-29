// Minimal service worker so Buildpadi can be installed as an app.
// Pages always come from the network, so content is never stale.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
