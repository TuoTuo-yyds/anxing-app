/* 安星 PWA Service Worker：仅提供“添加到主屏幕”所需的注册入口。
   页面资源仍按 index.html 的版本号与 no-cache 策略加载，避免旧缓存干扰。 */
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request));
});
