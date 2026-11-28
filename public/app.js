const DUREE = 10;
const $ = id => document.getElementById(id);
const btn = $('go'), timeEl = $('time'), bar = $('bar'), msg = $('msg');
const CIRC = 2 * Math.PI * 54;

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.error);

function b64ToUint8(b64) {
  const pad = '='.repeat((4 - b64.length % 4) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}

function afficher(restant) {
  timeEl.textContent = Math.ceil(restant);
  bar.style.strokeDashoffset = CIRC * (1 - restant / DUREE);
}

async function lancer() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    msg.textContent = "Push indisponible ici. Sur iPhone, installe d'abord l'appli sur l'écran d'accueil.";
    return;
  }
  btn.disabled = true;
  try {
    if (await Notification.requestPermission() !== 'granted') {
      msg.textContent = 'Notifications refusées : autorise-les dans les réglages.';
      btn.disabled = false; return;
    }
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const { key } = await (await fetch('/api/key')).json();
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(key) });
    }
    const r = await fetch('/api/schedule', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: sub })
    });
    if (!r.ok) throw new Error('Serveur : ' + r.status);
  } catch (e) {
    console.error(e);
    msg.textContent = 'Erreur : ' + e.message;
    btn.disabled = false; return;
  }
  msg.textContent = "C'est parti ! Tu peux fermer l'appli, la notif arrive.";
  const fin = Date.now() + DUREE * 1000;
  afficher(DUREE);
  const t = setInterval(() => {
    const rest = Math.max(0, (fin - Date.now()) / 1000);
    afficher(rest);
    if (rest <= 0) { clearInterval(t); btn.disabled = false; btn.textContent = 'Relancer'; msg.textContent = 'Terminé.'; }
  }, 200);
}
btn.addEventListener('click', lancer);
