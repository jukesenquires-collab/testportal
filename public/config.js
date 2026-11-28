// Where the Putney RPC bot's web API lives.
//   ''                           -> same site (Vercel/Cloudflare proxy /api to the bot for you)
//   'https://bot.example.com'    -> call the bot directly (IONOS / plain static hosting).
//                                   The bot must then have WEB_ORIGIN set to this site's address.
// You can edit this file after building. No rebuild is needed.
window.PUTNEY_API = ''
