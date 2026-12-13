const CACHE_NAME = "vendix-client-v0.1.2";

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(["/", "/index.html", "/favicon.svg"]))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === "basic") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match("/index.html")))
  );
});

// Réception des notifications Web Push (même quand l'application est fermée)
self.addEventListener("push", (event) => {
  let payload = {
    title: "Vendix",
    body: "Vous avez une nouvelle notification.",
    url: "/app/dashboard",
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = {
        title: parsed.title || payload.title,
        body: parsed.body || parsed.message || payload.body,
        url: parsed.url || payload.url,
      };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        let hasVisibleWindow = false;
        for (const client of clientList) {
          if (client.visibilityState === "visible") {
            hasVisibleWindow = true;
          }
          client.postMessage({ type: "VENDIX_PUSH_RECEIVED", payload });
        }
        if (hasVisibleWindow) return undefined;
        return self.registration.showNotification(payload.title, {
          body: payload.body,
          icon: "/favicon.svg",
          badge: "/favicon.svg",
          data: { url: payload.url },
        });
      })
  );
});

// Ouverture ou focus de l'application au clic sur la notification
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || "/app/dashboard";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.navigate?.(targetUrl);
          return client.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
