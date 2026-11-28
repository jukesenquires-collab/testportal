import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// For `npm run dev`, set BOT_URL to forward /api to your bot, e.g.
//   BOT_URL=https://your-bot.example.com npm run dev
const bot = process.env.BOT_URL

export default defineConfig({
  plugins: [react()],
  server: bot ? { proxy: { '/api': { target: bot, changeOrigin: true } } } : {},
})
