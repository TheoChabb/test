const express = require('express');
const webpush = require('web-push');
const path = require('path');

const PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY;
const PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;
if (!PUBLIC_KEY || !PRIVATE_KEY) {
  console.error('Variables VAPID_PUBLIC_KEY et VAPID_PRIVATE_KEY manquantes. Lance "npm run keys".');
  process.exit(1);
}
webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:toi@example.com', PUBLIC_KEY, PRIVATE_KEY);

const DELAI_MS = 10 * 1000; // 10 secondes
// On n'accepte que les vrais services push des navigateurs
const PUSH_HOSTS = /(^|\.)(googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;

const app = express();
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/key', (req, res) => res.json({ key: PUBLIC_KEY }));

app.post('/api/schedule', (req, res) => {
  const sub = req.body && req.body.subscription;
  let host = '';
  try { host = new URL(sub.endpoint).hostname; } catch {}
  if (!host || !PUSH_HOSTS.test(host)) return res.status(400).json({ error: 'Abonnement invalide' });

  setTimeout(() => {
    const payload = JSON.stringify({ title: '⏱️ Terminé !', body: 'Les 10 secondes sont écoulées.' });
    webpush.sendNotification(sub, payload, { TTL: 60, urgency: 'high' })
      .catch(err => console.error('Échec push :', err.statusCode || err.message));
  }, DELAI_MS);

  res.json({ ok: true, delai: DELAI_MS });
});

app.listen(process.env.PORT || 3000, () => console.log('Serveur prêt'));
