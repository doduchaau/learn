/*
 * Service worker viết tay, không thêm thư viện.
 * Laravel dựng HTML cho từng đường dẫn, nên vỏ app không còn là một file index.html:
 * - Điều hướng: thử mạng trước, hỏng thì trả lại đúng trang đó trong cache,
 *   không có thì trả trang "Hôm nay" đã lưu, cuối cùng mới tới trang báo mất mạng.
 * - File build có vân tay (/build/...): lấy cache trước.
 * Đổi SHELL_VERSION khi muốn ép mọi máy tải lại vỏ app.
 */
const SHELL_VERSION = 'v4';
const PAGE_CACHE = `pages-${SHELL_VERSION}`;
const ASSET_CACHE = `assets-${SHELL_VERSION}`;

const STATIC_FILES = ['/manifest.webmanifest', '/icon.svg', '/icon-maskable.svg', '/icon-192.png', '/icon-512.png'];
const FALLBACK_PAGES = ['/zh/today', '/en/today'];

const OFFLINE_HTML = `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Đang ngoại tuyến</title>
<style>body{font-family:system-ui,sans-serif;margin:0;display:grid;place-items:center;height:100vh;background:#f7f6f2;color:#18181b}
main{max-width:28rem;padding:2rem;text-align:center}a{color:#dc2626}</style>
</head><body><main>
<h1>Đang ngoại tuyến</h1>
<p>Trang này chưa được tải về máy nên chưa mở được khi mất mạng.</p>
<p><a href="/zh/today">Thử mở trang Hôm nay</a></p>
</main></body></html>`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(ASSET_CACHE)
      .then((cache) => cache.addAll(STATIC_FILES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== PAGE_CACHE && k !== ASSET_CACHE).map((k) => caches.delete(k)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

async function fallbackPage(request) {
  const cached = await caches.match(request, { ignoreSearch: true });
  if (cached) return cached;

  for (const url of FALLBACK_PAGES) {
    const hit = await caches.match(url);
    if (hit) return hit;
  }
  return new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(PAGE_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => fallbackPage(request)),
    );
    return;
  }

  const cacheable = url.pathname.startsWith('/build/') || STATIC_FILES.includes(url.pathname);
  if (!cacheable) return;

  event.respondWith(
    caches.match(request).then((hit) => hit ?? fetch(request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(ASSET_CACHE).then((cache) => cache.put(request, copy));
      }
      return response;
    })),
  );
});
