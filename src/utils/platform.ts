export function getPlatformIcon(url: string | undefined): string {
  if (!url) return 'fa-solid fa-arrow-up-right-from-square'

  const u = url.toLowerCase()
  if (u.includes('pixiv.net')) return 'fa-brands fa-pixiv' // Pixiv or FANBOX
  if (u.includes('artstation.com')) return 'fa-brands fa-artstation' // Artstation
  if (u.includes('bilibili.com')) return 'fa-brands fa-bilibili' // Bilibili
  if (u.includes('youtube.com') || u.includes('youtu.be')) return 'fa-brands fa-youtube' // YouTube
  if (u.includes('sketchfab.com') || u.includes('skfb.ly')) return 'fa-solid fa-cube' // FontAwesome may not have sketchfab natively
  if (u.includes('fab.com')) return 'fa-solid fa-f' // Epic Fab
  if (u.includes('itch.io')) return 'fa-brands fa-itch-io' // Itch.io
  if (u.includes('gumroad.com')) return 'fa-solid fa-g' // Gumroad
  if (u.includes('steampowered.com') || u.includes('steamcommunity.com') || u.includes('steamgames.com')) return 'fa-brands fa-steam' // Steam
  if (u.includes('twitter.com') || u.includes('x.com')) return 'fa-brands fa-x-twitter' // X (Twitter)
  if (u.includes('github.com')) return 'fa-brands fa-github' // Github
  if (u.includes('patreon.com')) return 'fa-brands fa-patreon' // Patreon
  if (u.includes('vgen.co')) return 'fa-solid fa-v' // VGen
  if (u.includes('discord.com') || u.includes('discord.gg')) return 'fa-brands fa-discord' // Discord
  if (u.includes('qq.com')) return 'fa-brands fa-qq' // Tencent QQ
  
  // Generic fallback
  return 'fa-solid fa-link'
}
