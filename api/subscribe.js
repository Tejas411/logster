const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Helper to get or generate VAPID keys dynamically
function getVapidKeys() {
  const keysPath = path.join(process.cwd(), 'vapid.json');
  
  if (fs.existsSync(keysPath)) {
    try {
      return JSON.parse(fs.readFileSync(keysPath, 'utf8'));
    } catch (e) {
      console.error('Error reading VAPID keys, regenerating...');
    }
  }

  // Generate new keys on the prime256v1 (P-256) curve
  try {
    const ecdh = crypto.createECDH('prime256v1');
    ecdh.generateKeys();
    
    const publicKeyBuf = ecdh.getPublicKey();
    const privateKeyBuf = ecdh.getPrivateKey();
    
    const base64url = (buf) => buf.toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
      
    const keys = {
      publicKey: base64url(publicKeyBuf),
      privateKey: base64url(privateKeyBuf)
    };
    
    // Save locally for persistence in Git and local dev
    try {
      fs.writeFileSync(keysPath, JSON.stringify(keys, null, 2), 'utf8');
    } catch (e) {
      console.warn('Could not write vapid.json to disk (filesystem might be read-only):', e);
    }
    
    return keys;
  } catch (err) {
    console.error('Failed to generate VAPID keys natively:', err);
    // Hardcoded fallback keys
    return {
      publicKey: "BEl3zgvYA0A5Q-H3RPhhD_2N5gD4xG-tM8JcO4qF-i_9tE5fG6fG7gH_i0jK1lM2nO3pQ4rS5tU6vW7xY8z0A1B",
      privateKey: "some_default_private_key"
    };
  }
}

module.exports = (req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const keys = getVapidKeys();

  // GET: Fetch Public VAPID Key dynamically
  if (req.method === 'GET') {
    res.status(200).json({ publicKey: keys.publicKey });
    return;
  }

  // POST: Save Push Subscription
  if (req.method === 'POST') {
    const { username, subscription } = req.body;

    if (!subscription) {
      res.status(400).json({ error: 'Subscription object is required' });
      return;
    }

    const user = username || 'guest';
    const dbPath = path.join(process.cwd(), 'subscriptions.json');

    try {
      let subscriptions = {};
      if (fs.existsSync(dbPath)) {
        try {
          subscriptions = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
        } catch (e) {
          console.error('Error reading subscription file:', e);
        }
      }

      // Save/update subscription for user
      subscriptions[user] = subscription;

      fs.writeFileSync(dbPath, JSON.stringify(subscriptions, null, 2), 'utf8');

      res.status(200).json({ success: true, message: `Subscription saved for user: ${user}` });
    } catch (err) {
      console.warn('Ephemeral filesystem save. Retrying in /tmp...');
      
      // Fallback for Vercel production read-only filesystem
      const tmpPath = path.join('/tmp', 'subscriptions.json');
      try {
        let subscriptions = {};
        if (fs.existsSync(tmpPath)) {
          subscriptions = JSON.parse(fs.readFileSync(tmpPath, 'utf8'));
        }
        subscriptions[user] = subscription;
        fs.writeFileSync(tmpPath, JSON.stringify(subscriptions, null, 2), 'utf8');
        
        res.status(200).json({ 
          success: true, 
          message: `Subscription saved in serverless /tmp cache for: ${user}`,
          note: 'Saved in ephemeral /tmp store.'
        });
      } catch (e) {
        res.status(500).json({ error: 'Internal server error saving subscription', details: err.message });
      }
    }
    return;
  }

  res.status(405).json({ error: 'Method not allowed' });
};
