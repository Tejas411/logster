const fs = require('fs');
const path = require('path');
const webpush = require('web-push');

// Helper to load VAPID keys
function getVapidKeys() {
  const keysPath = path.join(process.cwd(), 'vapid.json');
  if (fs.existsSync(keysPath)) {
    try {
      return JSON.parse(fs.readFileSync(keysPath, 'utf8'));
    } catch (e) {}
  }
  // Hardcoded fallback keys
  return {
    publicKey: "BEl3zgvYA0A5Q-H3RPhhD_2N5gD4xG-tM8JcO4qF-i_9tE5fG6fG7gH_i0jK1lM2nO3pQ4rS5tU6vW7xY8z0A1B",
    privateKey: "some_default_private_key"
  };
}

module.exports = (req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { username, title, body, data } = req.body;
  const user = username || 'guest';

  // Load subscriptions
  let subscription = null;
  const localDb = path.join(process.cwd(), 'subscriptions.json');
  const tmpDb = path.join('/tmp', 'subscriptions.json');

  try {
    let db = {};
    if (fs.existsSync(localDb)) {
      db = JSON.parse(fs.readFileSync(localDb, 'utf8'));
    } else if (fs.existsSync(tmpDb)) {
      db = JSON.parse(fs.readFileSync(tmpDb, 'utf8'));
    }
    subscription = db[user];
  } catch (e) {
    console.error('Error reading subscriptions database:', e);
  }

  if (!subscription) {
    res.status(404).json({ error: `No active push subscription found for user: ${user}` });
    return;
  }

  const keys = getVapidKeys();

  try {
    // Configure Web Push VAPID authentication
    webpush.setVapidDetails(
      'mailto:support@logster-tracker.com',
      keys.publicKey,
      keys.privateKey
    );

    // Create push notification payload structure
    const payload = JSON.stringify({
      title: title || 'Logster Alert! 🔔',
      body: body || 'Time to complete your scheduled habit or take medicine!',
      icon: 'https://img.icons8.com/color/192/000000/apple.png',
      data: data || { url: '/' }
    });

    // Send push notification
    webpush.sendNotification(subscription, payload)
      .then(() => {
        res.status(200).json({ success: true, message: `Push notification sent successfully to: ${user}` });
      })
      .catch(err => {
        console.error('Web Push delivery failed:', err);
        res.status(500).json({ error: 'Failed to deliver push notification', details: err.message });
      });

  } catch (err) {
    console.error('Error sending push notification:', err);
    res.status(500).json({ error: 'Internal server error triggering push', details: err.message });
  }
};
