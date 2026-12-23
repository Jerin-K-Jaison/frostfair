// Network first, so updates show at once; the cache is only for poor connections
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.url.includes('/api/')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open('frostfair-v3').then(c => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request)));
});
