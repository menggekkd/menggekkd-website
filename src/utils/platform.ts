export function getPlatformIcon(url: string | undefined): string {
  if (!url) return 'fa-solid fa-arrow-up-right-from-square'

  // Normalize URL
  const u = url.toLowerCase()

  // Set MengGe's icon

  if (u.includes('menggekkd.me')) return 'icon-menggekkd-logo'          // MengGe's Icon

  // Set social media icons
  if (u.includes('pixiv.net')) return 'fa-brands fa-pixiv'              // Pixiv or FANBOX
  if (u.includes('artstation.com')) return 'fa-brands fa-artstation'    // Artstation
  if (u.includes('bilibili.com')) return 'fa-brands fa-bilibili'        // Bilibili
  if (u.includes('youtube.com') || u.includes('youtu.be')) return 'fa-brands fa-youtube'   // YouTube
  if (u.includes('sketchfab.com') || u.includes('skfb.ly')) return 'fa-solid fa-cube'      // FontAwesome may not have sketchfab natively
  if (u.includes('fab.com')) return 'fa-solid fa-f'                     // Epic Fab
  if (u.includes('itch.io')) return 'fa-brands fa-itch-io'              // Itch.io
  if (u.includes('gumroad.com')) return 'fa-solid fa-g'                 // Gumroad
  if (u.includes('steampowered.com') || u.includes('steamcommunity.com') || u.includes('steamgames.com')) return 'fa-brands fa-steam' // Steam
  if (u.includes('xbox.com')) return 'fa-brands fa-xbox'                // Xbox
  if (u.includes('playstation.com')) return 'fa-brands fa-playstation'  // Playstation
  if (u.includes('twitter.com') || u.includes('x.com')) return 'fa-brands fa-x-twitter'    // X (Twitter)
  if (u.includes('bsky.app') || u.includes('bluesky.com')) return 'fa-brands fa-bluesky'   // Bluesky
  if (u.includes('instagram.com')) return 'fa-brands fa-instagram'      // Instagram
  if (u.includes('facebook.com')) return 'fa-brands fa-facebook'        // Facebook
  if (u.includes('pinterest.com')) return 'fa-brands fa-pinterest'      // Pinterest
  if (u.includes('reddit.com')) return 'fa-brands fa-reddit'            // Reddit
  if (u.includes('tiktok.com')) return 'fa-brands fa-tiktok'            // TikTok
  if (u.includes('weibo.com')) return 'fa-brands fa-weibo'              // Weibo
  if (u.includes('github.com')) return 'fa-brands fa-github'            // Github
  if (u.includes('patreon.com')) return 'fa-brands fa-patreon'          // Patreon
  if (u.includes('ko-fi.com')) return 'fa-brands fa-ko-fi'              // Ko-fi
  if (u.includes('vgen.co')) return 'fa-solid fa-v'                     // VGen
  if (u.includes('discord.com') || u.includes('discord.gg')) return 'fa-brands fa-discord' // Discord
  if (u.includes('qq.com')) return 'fa-brands fa-qq'                    // Tencent QQ
  if (u.includes('weixin.com')) return 'fa-brands fa-weixin'            // WeChat
  if (u.includes('blender.org')) return 'fa-brands fa-blender'          // Blender
  if (u.includes('notion.so')) return 'fa-brands fa-notion'             // Notion
  if (u.includes('figma.com')) return 'fa-brands fa-figma'              // Figma
  if (u.includes('unrealengine.com')) return 'fa-brands fa-unreal-engine'                  // Unreal Engine
  if (u.includes('unity.com')) return 'fa-brands fa-unity'              // Unity
  if (u.includes('cloudflare.com')) return 'fa-brands fa-cloudflare'    // Cloudflare
  if (u.includes('fontawesome.com')) return 'fa-brands fa-font-awesome' // Font Awesome

  // Generic fallback
  return 'fa-solid fa-link'
}
