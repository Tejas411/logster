// Logster PWA Service Worker for Background Web Push Notifications

// Install Event: Skip waiting to activate immediately
self.addEventListener("install", (event) => {
  self.skipWaiting();
});

// Activate Event: Claim control of all active clients immediately
self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// 1. Push Event Listener (Runs in background even when browser is closed)
self.addEventListener("push", (event) => {
  let title = "Logster Alert! 🔔";
  const defaultIcon = "https://img.icons8.com/color/192/000000/apple.png";
  let options = {
    body: "Time for your scheduled routine!",
    icon: defaultIcon,
    badge: defaultIcon,
    vibrate: [200, 100, 200],
    data: {
      url: "/"
    }
  };

  if (event.data) {
    try {
      // Try parsing payload as JSON
      const data = event.data.json();
      title = data.title || title;
      options.body = data.body || options.body;
      if (data.icon && data.icon !== "manifest.json") {
        options.icon = data.icon;
      }
      if (data.badge && data.badge !== "manifest.json") {
        options.badge = data.badge;
      }
      if (data.data) options.data = data.data;
    } catch (e) {
      // Fallback to raw text payload if not JSON
      options.body = event.data.text();
    }
  }

  // Keep the service worker alive until the notification is displayed
  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// 2. Notification Click Handler (Brings user back to the application)
self.addEventListener("notificationclick", (event) => {
  event.notification.close(); // Close notification banner

  const targetUrl = (event.notification.data && event.notification.data.url) 
    ? event.notification.data.url 
    : "/";

  // Focus existing open window or open a new one
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      // If a window is already open, focus it
      for (const client of clientList) {
        if (client.url.indexOf(targetUrl) !== -1 && "focus" in client) {
          return client.focus();
        }
      }
      // Otherwise, open a new window
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
