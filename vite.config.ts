import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

function fileFriendlyHtml(): Plugin {
  return {
    name: 'file-friendly-html',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml(html) {
      return html
        .replace(/<script type="module" crossorigin /g, '<script defer ')
        .replace(/<link rel="stylesheet" crossorigin /g, '<link rel="stylesheet" ')
    },
  }
}

export default defineConfig({
  base: './',
  // Windows editors can truncate a module before writing its replacement.
  server: {
    watch: { awaitWriteFinish: { stabilityThreshold: 250, pollInterval: 50 } },
  },
  build: {
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
      },
    },
  },
  plugins: [react(), tailwind(), fileFriendlyHtml()],
})
