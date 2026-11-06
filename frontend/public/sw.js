/*
 * Service worker da loja — de propósito, faz pouco.
 *
 * - Navegação: sempre pela rede. Sem rede, mostra /offline.html. O
 *   index.html NUNCA vem do cache: um HTML velho apontaria para bundles que
 *   o deploy seguinte apagou, e a loja abriria em branco.
 * - /assets/*: arquivos com hash no nome (imutáveis), servidos do cache
 *   depois da primeira vez — abre mais rápido e funciona com rede ruim.
 * - /api e qualquer outra coisa: o service worker não toca.
 *
 * Nenhum dado pessoal vai para o cache: só arquivos do site.
 */
const VERSAO = 'v1';
const CACHE_PAGINAS = `paginas-${VERSAO}`;
const CACHE_ASSETS = `assets-${VERSAO}`;
const MAX_ASSETS = 80;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_PAGINAS).then((c) => c.add('/offline.html')).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => ![CACHE_PAGINAS, CACHE_ASSETS].includes(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

// Cada deploy gera bundles novos; sem limite o cache só cresceria.
async function aparar(cache) {
  const chaves = await cache.keys();
  await Promise.all(chaves.slice(0, Math.max(0, chaves.length - MAX_ASSETS)).map((k) => cache.delete(k)));
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match('/offline.html')));
    return;
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.open(CACHE_ASSETS).then(async (cache) => {
        const salvo = await cache.match(req);
        if (salvo) return salvo;
        const resp = await fetch(req);
        if (resp.ok) {
          await cache.put(req, resp.clone());
          aparar(cache);
        }
        return resp;
      }),
    );
  }
});
