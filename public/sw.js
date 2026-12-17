// Cache only the static shell and its hashed build assets.
const key = 'grove-2'
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(key)
      const response = await fetch('/')
      const html = await response.clone().text()
      const files = Array.from(
        html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g),
        (m) => m[1],
      )
      await cache.addAll([
        '/icon.svg',
        '/grove.png',
        '/manifest.webmanifest',
        ...files,
      ])
      for (const file of files.filter((p) => p.endsWith('.css'))) {
        const css = await (await cache.match(file, { ignoreVary: true })).text()
        await cache.addAll([
          ...new Set(
            Array.from(css.matchAll(/\/assets\/[\w-]+\.woff2/g), (m) => m[0]),
          ),
        ])
      }
      await cache.put('/', response)
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(self.clients.claim()),
)
self.addEventListener('fetch', (event) => {
  const request = event.request,
    url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin) return
  if (
    !['/', '/icon.svg', '/grove.png', '/manifest.webmanifest'].includes(
      url.pathname,
    ) &&
    !url.pathname.startsWith('/assets/')
  )
    return
  event.respondWith(
    (async () => {
      const cache = await caches.open(key)
      const cached = await cache.match(request, { ignoreVary: true })
      if (cached && url.pathname.startsWith('/assets/')) return cached
      try {
        const response = await fetch(request)
        if (response.ok) await cache.put(request, response.clone())
        return response
      } catch {
        return cached || Response.error()
      }
    })(),
  )
})
