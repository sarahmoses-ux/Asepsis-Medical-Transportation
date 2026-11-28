import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

export default defineConfig({
  plugins:[react(),tailwind()],
  server:{proxy:{'/api':'http://localhost:3001','/sitemap.xml':'http://localhost:3001','/robots.txt':'http://localhost:3001'}}
})
