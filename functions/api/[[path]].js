// Cloudflare Pages Function: forwards /api/* to your bot so the site and the bot look like one site.
// In Cloudflare Pages -> Settings -> Variables, set BOT_URL to e.g. https://bot.example.com
export async function onRequest({ request, env }) {
  const target = (env.BOT_URL || '').replace(/\/$/, '')
  if (!target) return new Response('BOT_URL is not set for this Cloudflare Pages project.', { status: 500 })
  const url = new URL(request.url)
  const init = { method: request.method, headers: request.headers, redirect: 'manual' }
  if (!['GET', 'HEAD'].includes(request.method)) init.body = request.body
  return fetch(target + url.pathname + url.search, init)
}
