// Logster PWA Service Worker for Background Web Push Notifications

// 1. Push Event Listener (Runs in background even when browser is closed)
self.addEventListener("push", (event) => {
  let title = "Logster Alert! 🔔";
  let options = {
    body: "Time for your scheduled routine!",
    icon: "manifest.json",
    badge: "manifest.json",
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
      if (data.icon) options.icon = data.icon;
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
