import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import pesosPhosphor from './scripts/pesos-phosphor.js'

export default defineConfig({
  // Ícones só com os pesos usados (ver scripts/pesos-phosphor.js).
  plugins: [react(), pesosPhosphor()],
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
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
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
