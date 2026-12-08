const CACHE_NAME = 'elite-coach-cache-v5';
const ASSETS_TO_CACHE = [
  '/manifest.json',
  '/logo.png',
  '/icon-192.png',
  '/icon-512.png',
  '/favicon.png',
  '/gym-bg.png'
];

// 1. Instalação: Pré-carregar recursos estáticos essenciais
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

// 2. Ativação: Limpar caches antigos imediatamente e assumir controle das abas/PWA
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      )
    ).then(() => self.clients.claim())
  );
});

// 3. Interceptação de Requisições (Fetch)
self.addEventListener('fetch', (event) => {
  const request = event.request;

  if (!request.url.startsWith('http:') && !request.url.startsWith('https:')) {
    return;
  }

  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);

  // Nunca interceptar APIs ou Supabase em tempo real
  if (
    url.pathname.startsWith('/api/') ||
    request.url.includes('supabase.co') ||
    request.url.includes('realtime')
  ) {
    return;
  }

  // Navegações de página (HTML): Network-First para sempre receber novas versões do app/PWA
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        })
        .catch(() => caches.match(request, { ignoreSearch: true }).then((cached) => cached || caches.match('/')))
    );
    return;
  }

  // Chunks do Next.js (/_next/): sempre priorizar rede para evitar mismatch entre versões
  if (url.pathname.startsWith('/_next/')) {
    event.respondWith(
      fetch(request).catch(() => caches.match(request))
    );
    return;
  }

  // Demais ativos estáticos (imagens, ícones): Stale-While-Revalidate
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cachedResponse) => {
      const fetchPromise = fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    })
  );
});
