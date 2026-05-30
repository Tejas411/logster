const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Parse JSON request bodies
app.use(bodyParser.json());

// Serve static assets in the root project folder
app.use(express.static(path.join(__dirname)));

// Import Vercel API functions as standard Express route handlers
const subscribeHandler = require('./api/subscribe');
const triggerPushHandler = require('./api/trigger-push');

// Bind API routes
app.all('/api/subscribe', (req, res) => {
  subscribeHandler(req, res);
});

app.all('/api/trigger-push', (req, res) => {
  triggerPushHandler(req, res);
});

// Start the server
app.listen(PORT, () => {
  console.log('====================================================');
  console.log(`🚀 Logster Push Server running locally on: http://localhost:${PORT}`);
  console.log('====================================================');
  console.log('Features active:');
  console.log(' - PWA Client Service Worker Registration');
  console.log(' - Dynamic VAPID Key Generation & Public Keys Endpoint');
  console.log(' - Local Subscriptions DB Sync (subscriptions.json)');
  console.log(' - Serverless-ready Web Push Notifications Service');
  console.log('====================================================');
});
