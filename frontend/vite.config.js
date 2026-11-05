import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import pesosPhosphor from './scripts/pesos-phosphor.js'

export default defineConfig({
  // Ícones só com os pesos usados (ver scripts/pesos-phosphor.js).
  // O Tailwind só processa o tema do shadcn, importado pelo admin.
  plugins: [react(), pesosPhosphor(), tailwindcss()],
  // Os componentes do shadcn importam entre si por este apelido.
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    cssMinify: 'esbuild',
    // Imagens/fontes menores que 4KB são inlined como base64 (evita requests extra)
    assetsInlineLimit: 4096,
    rollupOptions: {
      output: {
        // Separa vendor (react, react-dom, etc.) em chunk próprio para melhor cache
        // Os icones NAO vao num chunk proprio: cada icone do Phosphor traz os
        // seis pesos (thin a duotone), e o chunk unico com todos os icones
        // usados no site chegou a 193 kB, baixado em toda pagina. Sem a
        // regra, cada icone vai junto da pagina que o usa.
        //
        // Por caminho, e não pela lista de pacotes: a lista puxa junto as
        // dependências de cada pacote. O jsx-runtime iria para o admin-ui, e a
        // entrada da loja passaria a baixar o chunk inteiro. O `npm run size`
        // acusa se isso voltar.
        manualChunks(id) {
          if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler|cookie|set-cookie-parser)\//.test(id)) return 'vendor';
          // Só as telas de admin pedem este chunk.
          if (/node_modules\/(radix-ui|@radix-ui|@floating-ui|class-variance-authority|clsx|react-remove-scroll|react-remove-scroll-bar|react-style-singleton|use-callback-ref|use-sidecar|aria-hidden|get-nonce|detect-node-es|tslib)\//.test(id)) return 'admin-ui';
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    // Os testes ficam ao lado do codigo, em arquivos *.test.js(x).
    include: ['src/**/*.test.{js,jsx}'],
    css: false,
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path,
        ws: true,
        timeout: 30000,
      },
      '/images': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
