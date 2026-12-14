/* DB 상담관리 — 서비스워커 (앱 설치 + 새 고객 알림) */
const FB_CONFIG = /*FBCFG*/{apiKey:"AIzaSyDwzeWDWOVjtqCHYiUAA25Rfki-j4xzDfA",authDomain:"db-sangdam.firebaseapp.com",projectId:"db-sangdam",storageBucket:"db-sangdam.firebasestorage.app",messagingSenderId:"347171448420",appId:"1:347171448420:web:4a3cb28b4514f095b3e171"}/*FBCFG*/;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// 갤럭시 녹음 앱 "공유 → DB 상담관리"로 받은 녹음 파일을 잠시 보관했다가 앱 화면으로 넘김
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method === 'POST' && u.pathname.endsWith('/share')) {
    e.respondWith((async () => {
      try {
        const fd = await e.request.formData();
        const f = fd.getAll('audio').find(x => x && x.size) || null;
        if (f) {
          const c = await caches.open('share');
          await c.put('shared-audio', new Response(f, { headers: { 'content-type': f.type || 'audio/mp4', 'x-name': encodeURIComponent(f.name || 'recording.m4a') } }));
        }
      } catch (err) {}
      return Response.redirect(new URL('./?share=1', self.registration.scope).href, 303);
    })());
  }
  // 그 밖의 요청은 그대로 네트워크로 (캐시하지 않음: 항상 최신 화면)
});

if (FB_CONFIG) {
  importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
  importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
  firebase.initializeApp(FB_CONFIG);
  firebase.messaging();
}

// 알림을 누르면 앱을 열고 해당 고객 화면으로 이동
self.addEventListener('notificationclick', e => {
  const n = e.notification.data || {};
  const d = n.FCM_MSG ? (n.FCM_MSG.data || {}) : n;
  const url = d.link || self.registration.scope;
  e.notification.close();
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if (c.url.startsWith(self.registration.scope) && 'navigate' in c) { await c.focus(); return c.navigate(url); } }
    return self.clients.openWindow(url);
  })());
});
