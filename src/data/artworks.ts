/**
 * artworks.ts — Image gallery data source
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for all artwork images.
 * UI components must not hard-code any image data — read from here only.
 *
 * aspectRatio: width / height  (e.g. 16/9 = 1.777, 1/1 = 1, 4/5 = 0.8)
 */

import type { LocalizedString } from './i18n.ts'

export interface Artwork {
  id: string
  url: string           // full-resolution image URL
  thumbnail: string     // smaller thumbnail for grid view
  title: LocalizedString
  description: LocalizedString
  date: string          // ISO 8601 date string, e.g. "2025-08-15"
  category: 'illustrations' | '3d' | 'videos'
  aspectRatio: number   // width ÷ height
  featured: boolean     // shown in the hero Carousel
  tags?: string[]
  externalUrl?: string | string[]
}

export const artworks: Artwork[] = [
  {
    id: 'aw-20260414-001',
    url: '/artworks/illustrations/MikuWishedMeAHappyBirthday.webp',
    thumbnail: '/artworks/illustrations/MikuWishedMeAHappyBirthday.webp',
    title: {
      en: '2026 - Happy Birthday to Me',
      zh: '2026 - 祝我生日快乐'
    },
    description: {
      en: 'Cian\'s style of Miku, Happy birthday to me.',
      zh: '萌汐风格的Miku，祝我生日快乐。'
    },
    date: '2026-04-14',
    category: 'illustrations',
    aspectRatio: 1 / 1.414,
    featured: true,
    tags: ['illustration', '2d', 'hatsune-miku'],
    externalUrl: [
      'https://www.pixiv.net/artworks/143526293',
      'https://www.artstation.com/artwork/eRAZg6'
    ]
  },
  {
    id: 'aw-20260218-001',
    url: '/artworks/illustrations/WarmthFromMiku.webp',
    thumbnail: '/artworks/illustrations/WarmthFromMiku.webp',
    title: {
      en: 'Warmth From Miku',
      zh: 'Warmth From Miku'
    },
    description: {
      en: 'Miku~ Miku~',
      zh: 'Miku~ Miku~'
    },
    date: '2026-02-18',
    category: 'illustrations',
    aspectRatio: 1 / 1.414,
    featured: true,
    tags: ['illustration', '2d', 'hatsune-miku'],
    externalUrl: [
      'https://www.pixiv.net/artworks/141324131',
      'https://www.artstation.com/artwork/8BJ5NO'
    ]
  },
  {
    id: 'aw-20251030-001',
    url: '/artworks/illustrations/ZenlessZoneZero_Lum.webp',
    thumbnail: '/artworks/illustrations/ZenlessZoneZero_Lum.webp',
    title: {
      en: 'ZenlessZoneZero Lum',
      zh: 'ZenlessZoneZero Lum'
    },
    description: {
      en: 'For my friend Lum.',
      zh: 'For my friend Lum.'
    },
    date: '2025-10-30',
    category: 'illustrations',
    aspectRatio: 1 / 1,
    featured: true,
    tags: ['illustration', '2d', 'lum'],
    externalUrl: [
      'https://www.pixiv.net/artworks/136852953',
      'https://www.artstation.com/artwork/QK3vk3'
    ]
  },
  {
    id: 'aw-20250911-001',
    url: '/artworks/illustrations/bf6miku.webp',
    thumbnail: '/artworks/illustrations/bf6miku.webp',
    title: {
      en: 'BF6 MIKU',
      zh: 'BF6 MIKU'
    },
    description: {
      en: 'Just drawing for fun, trying to get my hand back in shape. (AND, I WANT PLAY BF6!!!)',
      zh: 'Just drawing for fun, trying to get my hand back in shape. (AND, I WANT PLAY BF6!!!)'
    },
    date: '2025-09-11',
    category: 'illustrations',
    aspectRatio: 16 / 9,
    featured: true,
    tags: ['illustration', '2d', 'hatsune-miku'],
    externalUrl: [
      'https://www.pixiv.net/artworks/134979355',
      'https://www.artstation.com/artwork/eR6Gkb'
    ]
  },
  {
    id: 'aw-20250829-001',
    url: '/artworks/3dworks/SilencerInternalComponents.webp',
    thumbnail: '/artworks/3dworks/SilencerInternalComponents.webp',
    title: {
      en: 'Silencer Internal Components',
      zh: 'Silencer Internal Components'
    },
    description: {
      en: 'Internal components of a silencer.',
      zh: 'Internal components of a silencer.'
    },
    date: '2025-08-29',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['3d', 'blender', 'cycles', 'pbr', 'weapons', 'hard-surface'],
    externalUrl: [
      'https://www.artstation.com/artwork/8BGrE6',
      'https://skfb.ly/pACTx'
    ]
  },
  {
    id: 'aw-20250804-001',
    url: '/artworks/illustrations/bite-1.webp',
    thumbnail: '/artworks/illustrations/bite-1.webp',
    title: {
      en: 'Miku biting Ame',
      zh: 'Miku biting Ame'
    },
    description: {
      en: 'yummy~',
      zh: 'yummy~'
    },
    date: '2025-08-04',
    category: 'illustrations',
    aspectRatio: 1.414 / 1,
    featured: false,
    tags: ['illustration', '2d', 'hatsune-miku', 'ame-chan'],
    externalUrl: [
      'https://www.pixiv.net/artworks/133480720',
      'https://www.artstation.com/artwork/1NgvQo'
    ]
  },
  {
    id: 'aw-20250504-001',
    url: '/artworks/illustrations/DeathStrandingMiku.webp',
    thumbnail: '/artworks/illustrations/DeathStrandingMiku.webp',
    title: {
      en: 'Death Stranding Miku',
      zh: 'Death Stranding Miku'
    },
    description: {
      en: 'I love Death Stranding.',
      zh: 'I love Death Stranding.'
    },
    date: '2025-05-04',
    category: 'illustrations',
    aspectRatio: 16 / 9,
    featured: true,
    tags: ['illustration', '2d', 'hatsune-miku'],
    externalUrl: [
      'https://www.pixiv.net/artworks/130031009',
      'https://www.artstation.com/artwork/XJ2L6Y'
    ]
  },
  {
    id: 'aw-20250414-001',
    url: '/artworks/illustrations/2025_HappyBirthdayToMe.webp',
    thumbnail: '/artworks/illustrations/2025_HappyBirthdayToMe.webp',
    title: {
      en: '2025 - Happy Birthday to Me',
      zh: '2025 - Happy Birthday to Me'
    },
    description: {
      en: 'Happy birthday to me.',
      zh: 'Happy birthday to me.'
    },
    date: '2025-04-14',
    category: 'illustrations',
    aspectRatio: 4 / 3,
    featured: false,
    tags: ['illustration', '2d', 'oc', 'cian'],
    externalUrl: [
      'https://www.pixiv.net/artworks/129285321',
      'https://www.artstation.com/artwork/x3KNKX'
    ]
  },
  {
    id: 'aw-20250215-001',
    url: '/artworks/animations/Cappie_RabbitHole.webp',
    thumbnail: '/artworks/animations/Cappie_RabbitHole.webp',
    title: {
      en: 'Cappie 🐇 🕳',
      zh: 'Cappie 🐇 🕳'
    },
    description: {
      en: 'Love Blah Blah Blah Blah Blah Blah Blah~',
      zh: 'Love Blah Blah Blah Blah Blah Blah Blah~'
    },
    date: '2025-02-15',
    category: 'videos',
    aspectRatio: 16 / 9,
    featured: true,
    tags: ['viedo', 'animation', 'after-effects', 'illustration'],
    externalUrl: [
      'https://bilibili.com/video/BV1LCAweAEap',
      'https://youtube.com/shorts/aQeS11u-OvQ?si=aXjEa42suW2_Z1NA',
      'https://steamcommunity.com/sharedfiles/filedetails/?id=3427647252',
      'https://www.pixiv.net/artworks/127276077',
      'https://www.artstation.com/artwork/GvdvdW'
    ]
  },
  {
    id: 'aw-20241225-001',
    url: '/artworks/illustrations/2024_Christmas.webp',
    thumbnail: '/artworks/illustrations/2024_Christmas.webp',
    title: {
      en: '2024 - Christmas',
      zh: '2024 - Christmas'
    },
    description: {
      en: '2024 Merry Christmas!',
      zh: '2024 Merry Christmas!'
    },
    date: '2024-12-25',
    category: 'illustrations',
    aspectRatio: 2 / 3,
    featured: false,
    tags: ['illustration', '2d', 'hatsune-miku', 'ame-chan'],
    externalUrl: [
      'https://www.pixiv.net/artworks/125512454',
      'https://www.artstation.com/artwork/V2N9lN'
    ]
  },
  {
    id: 'aw-20241212-001',
    url: '/artworks/illustrations/Glutina.webp',
    thumbnail: '/artworks/illustrations/Glutina.webp',
    title: {
      en: 'Glutina',
      zh: 'Glutina'
    },
    description: {
      en: 'Glutina, BK\'s Slime Girl OC.',
      zh: 'Glutina, BK\'s Slime Girl OC.'
    },
    date: '2024-12-12',
    category: 'illustrations',
    aspectRatio: 3 / 5,
    featured: true,
    tags: ['illustration', '2d', 'bk'],
    externalUrl: [
      'https://www.pixiv.net/artworks/125111825',
      'https://www.artstation.com/artwork/8B1XaO'
    ]
  },
  {
    id: 'aw-20241107-003',
    url: '/artworks/3dworks/Ame-Chan.webp',
    thumbnail: '/artworks/3dworks/Ame-Chan.webp',
    title: {
      en: 'Ame-Chan',
      zh: 'Ame-Chan'
    },
    description: {
      en: 'suki~',
      zh: 'suki~'
    },
    date: '2024-11-07',
    category: '3d',
    aspectRatio: 4 / 3,
    featured: false,
    tags: ['3d', 'blender', 'cycles', 'pbr', 'ame-chan'],
  },
  {
    id: 'aw-20241107-002',
    url: '/artworks/animations/Ame.webp',
    thumbnail: '/artworks/animations/Ame.webp',
    title: {
      en: 'Ame',
      zh: 'Ame'
    },
    description: {
      en: 'Ame - Doodle Dance',
      zh: 'Ame - Doodle Dance'
    },
    date: '2024-11-07',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: true,
    tags: ['3d', 'animation', 'blender', 'eevee', 'npr', 'ame-chan'],
    externalUrl: [
      'https://www.bilibili.com/video/BV1SVD2Y7Ey3',
      'https://youtu.be/4iPXvY0JHWs',
      'https://steamcommunity.com/sharedfiles/filedetails/?id=3368794255',
      'https://www.pixiv.net/artworks/124069022',
      'https://www.artstation.com/artwork/5WdOgJ'
    ]
  },
  {
    id: 'aw-20241107-001',
    url: '/artworks/animations/KAngel.webp',
    thumbnail: '/artworks/animations/KAngel.webp',
    title: {
      en: 'KAngel',
      zh: 'KAngel'
    },
    description: {
      en: 'KAngel - Doodle Dance',
      zh: 'KAngel - Doodle Dance'
    },
    date: '2024-11-07',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: true,
    tags: ['3d', 'animation', 'blender', 'eevee', 'npr', 'ame-chan'],
    externalUrl: [
      'https://www.bilibili.com/video/BV1SVD2Y7Ey3',
      'https://youtu.be/4iPXvY0JHWs',
      'https://steamcommunity.com/sharedfiles/filedetails/?id=3368794255',
      'https://www.pixiv.net/artworks/124069022',
      'https://www.artstation.com/artwork/5WdOgJ'
    ]
  },
  {
    id: 'aw-20241030-001',
    url: '/artworks/illustrations/Lum.webp',
    thumbnail: '/artworks/illustrations/Lum.webp',
    title: {
      en: '2024 - LUM',
      zh: '2024 - LUM'
    },
    description: {
      en: '10.30 is LUM\'s birthday.',
      zh: '10.30 is LUM\'s birthday.'
    },
    date: '2024-10-30',
    category: 'illustrations',
    aspectRatio: 3 / 4,
    featured: false,
    tags: ['illustration', '2d', 'lum'],
    externalUrl: [
      'https://www.pixiv.net/artworks/123802053',
      'https://www.artstation.com/artwork/Gv1o3d'
    ]
  },
  {
    id: 'aw-20241019-001',
    url: '/artworks/illustrations/Mesmerizer_Xia-and-Cian.webp',
    thumbnail: '/artworks/illustrations/Mesmerizer_Xia-and-Cian.webp',
    title: {
      en: 'Mesmerizer (Xia&Cian)',
      zh: 'Mesmerizer (Xia&Cian)'
    },
    description: {
      en: 'I\'m just drawing for fun, I really love channel\'s art style!',
      zh: 'I\'m just drawing for fun, I really love channel\'s art style!'
    },
    date: '2024-10-19',
    category: 'illustrations',
    aspectRatio: 16 / 9,
    featured: true,
    tags: ['illustration', '2d', 'oc', 'psbastards', 'cian'],
    externalUrl: [
      'https://www.pixiv.net/artworks/123169451',
      'https://www.artstation.com/artwork/wrrn4Y'
    ]
  },
  {
    id: 'aw-20241005-001',
    url: '/artworks/3dworks/before-and-after_rendering/rendered/Pancake_Rendered.webp',
    thumbnail: '/artworks/3dworks/before-and-after_rendering/rendered/Pancake_Rendered.webp',
    title: {
      en: 'Pancake',
      zh: 'Pancake'
    },
    description: {
      en: 'Do you like pancake?',
      zh: 'Do you like pancake?'
    },
    date: '2024-10-05',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['3d', 'blender', 'cycles', 'pbr'],
    externalUrl: [
      'https://www.pixiv.net/artworks/123049944',
      'https://www.artstation.com/artwork/0llonw',
    ]
  },
  {
    id: 'aw-20240911-001',
    url: '/artworks/illustrations/NikoAndTheSun.webp',
    thumbnail: '/artworks/illustrations/NikoAndTheSun.webp',
    title: {
      en: 'Niko & The sun',
      zh: 'Niko & The sun'
    },
    description: {
      en: 'I love OneShot!',
      zh: 'I love OneShot!'
    },
    date: '2024-09-11',
    category: 'illustrations',
    aspectRatio: 16 / 9,
    featured: true,
    tags: ['illustration', '2d'],
    externalUrl: [
      'https://www.pixiv.net/artworks/122326671',
      'https://www.artstation.com/artwork/Jre5qD'
    ]
  },
  {
    id: 'aw-20240827-001',
    url: '/artworks/illustrations/Uzi.webp',
    thumbnail: '/artworks/illustrations/Uzi.webp',
    title: {
      en: 'Uzi~',
      zh: 'Uzi~'
    },
    description: {
      en: 'I love Murder Drones!',
      zh: 'I love Murder Drones!'
    },
    date: '2024-08-27',
    category: 'illustrations',
    aspectRatio: 1 / 1,
    featured: true,
    tags: ['illustration', '2d'],
    externalUrl: [
      'https://www.pixiv.net/artworks/121878135',
      'https://www.artstation.com/artwork/vb2rnD'
    ]
  },
  {
    id: 'aw-20240703-002',
    url: '/artworks/3dworks/Pomni_Demo.webp',
    thumbnail: '/artworks/3dworks/Pomni_Demo.webp',
    title: {
      en: 'Pomni (Demo)',
      zh: 'Pomni (Demo)'
    },
    description: {
      en: 'O∧O',
      zh: 'O∧O'
    },
    date: '2024-07-03',
    category: '3d',
    aspectRatio: 9 / 16,
    featured: false,
    tags: ['3d', 'blender', 'eevee', 'cycles', 'pbr'],
  },
  {
    id: 'aw-20240703-001',
    url: '/artworks/3dworks/Pomni_3DModel.webp',
    thumbnail: '/artworks/3dworks/Pomni_3DModel.webp',
    title: {
      en: 'Pomni',
      zh: 'Pomni'
    },
    description: {
      en: 'Blender 3D｜Pomni 3D Model',
      zh: 'Blender 3D｜Pomni 3D Model'
    },
    date: '2024-07-03',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: true,
    tags: ['3d', 'blender', 'eevee', 'cycles', 'pbr', 'assets', 'character'],
    externalUrl: [
      'https://menggekkd.itch.io/pomni-3d-model',
      'https://fab.com/s/e47155f2260a',
      'https://menggekkd.gumroad.com/l/pomni-3d-model',
      'https://www.artstation.com/artwork/oJQQaz'
    ]
  },
  {
    id: 'aw-20240625-001',
    url: '/artworks/illustrations/Mesmerizer.webp',
    thumbnail: '/artworks/illustrations/Mesmerizer.webp',
    title: {
      en: 'Mesmerizer',
      zh: 'Mesmerizer'
    },
    description: {
      en: 'Hey...',
      zh: 'Hey...'
    },
    date: '2024-06-25',
    category: 'illustrations',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['illustration', '2d', 'hatsune-miku'],
    externalUrl: [
      'https://www.pixiv.net/artworks/119965119',
      'https://www.artstation.com/artwork/LRLzDk'
    ]
  },
  {
    id: 'aw-20240617-001',
    url: '/artworks/3dworks/ProsecutorGodot.webp',
    thumbnail: '/artworks/3dworks/ProsecutorGodot.webp',
    title: {
      en: 'Prosecutor Godot',
      zh: 'Prosecutor Godot'
    },
    description: {
      en: 'Godot Plush 3D Model By @FR3NKD',
      zh: 'Godot Plush 3D Model By @FR3NKD'
    },
    date: '2024-06-17',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['3d', 'blender', 'eevee', 'cycles', 'pbr'],
    externalUrl: [
      'https://x.com/MengGekkd/status/1806287707859284217?s=20'
    ]
  },
  {
    id: 'aw-20240614-001',
    url: '/artworks/illustrations/CatPaw.webp',
    thumbnail: '/artworks/illustrations/CatPaw.webp',
    title: {
      en: 'Cat\'s Paw',
      zh: 'Cat\'s Paw'
    },
    description: {
      en: 'rkgk',
      zh: 'rkgk'
    },
    date: '2024-06-14',
    category: 'illustrations',
    aspectRatio: 1 / 1.414,
    featured: false,
    tags: ['illustration', '2d'],
    externalUrl: [
      'https://www.pixiv.net/artworks/119636482',
      'https://www.artstation.com/artwork/04yN0y'
    ]
  },
  {
    id: 'aw-20240503-001',
    url: '/artworks/illustrations/Splatoon_JoinFalloutShelter.webp',
    thumbnail: '/artworks/illustrations/Splatoon_JoinFalloutShelter.webp',
    title: {
      en: 'Join Fallout Shelter',
      zh: 'Join Fallout Shelter'
    },
    description: {
      en: '2024/05/03, Splatfest reminds me of Fallout, so I drew this.',
      zh: '2024/05/03, Splatfest reminds me of Fallout, so I drew this.'
    },
    date: '2024-05-03',
    category: 'illustrations',
    aspectRatio: 1 / 1,
    featured: false,
    tags: ['illustration', '2d'],
    externalUrl: [
      'https://www.pixiv.net/artworks/118377721',
      'https://www.artstation.com/artwork/LR1VwP'
    ]
  },
  {
    id: 'aw-20240414-001',
    url: '/artworks/3dworks/before-and-after_rendering/rendered/Cake_Rendered.webp',
    thumbnail: '/artworks/3dworks/before-and-after_rendering/rendered/Cake_Rendered.webp',
    title: {
      en: '2024 - Happy birthday to me',
      zh: '2024 - Happy birthday to me'
    },
    description: {
      en: 'Cake model by MengGe_KKD, Inkling boy model by Nintendo, John Sandwich',
      zh: 'Cake model by MengGe_KKD, Inkling boy model by Nintendo, John Sandwich'
    },
    date: '2024-04-14',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['3d', 'blender', 'cycles', 'pbr'],
    externalUrl: [
      'https://www.pixiv.net/artworks/117815777',
      'https://www.artstation.com/artwork/6Nramw'
    ]
  },
  {
    id: 'aw-20240314-002',
    url: '/artworks/illustrations/YouLookLonely_2.webp',
    thumbnail: '/artworks/illustrations/YouLookLonely_2.webp',
    title: {
      en: 'You look lonely',
      zh: 'You look lonely'
    },
    description: {
      en: 'I referenced a scene from "Blade Runner 2049".',
      zh: 'I referenced a scene from "Blade Runner 2049".'
    },
    date: '2024-03-14',
    category: 'illustrations',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['illustration', '2d', 'oc', 'cian', 'psblastards'],
    externalUrl: [
      'https://www.pixiv.net/artworks/116913662',
      'https://www.artstation.com/artwork/lDkenJ'
    ]
  },
  {
    id: 'aw-20240314-001',
    url: '/artworks/illustrations/YouLookLonely_1.webp',
    thumbnail: '/artworks/illustrations/YouLookLonely_1.webp',
    title: {
      en: 'I can fix that',
      zh: 'I can fix that'
    },
    description: {
      en: 'I referenced a scene from "Blade Runner 2049".',
      zh: 'I referenced a scene from "Blade Runner 2049".'
    },
    date: '2024-03-14',
    category: 'illustrations',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['illustration', '2d', 'oc', 'cian', 'psblastards'],
    externalUrl: [
      'https://www.pixiv.net/artworks/116913662',
      'https://www.artstation.com/artwork/lDkenJ'
    ]
  },
  {
    id: 'aw-20240311-001',
    url: '/artworks/3dworks/BMO.webp',
    thumbnail: '/artworks/3dworks/BMO.webp',
    title: {
      en: 'BMO',
      zh: 'BMO'
    },
    description: {
      en: 'First time using the "Shader ---> RGB" node.',
      zh: 'First time using the "Shader ---> RGB" node.'
    },
    date: '2024-03-11',
    category: '3d',
    aspectRatio: 9 / 10,
    featured: false,
    tags: ['3d', 'blender', 'eevee', 'npr'],
    externalUrl: [
      'https://www.pixiv.net/artworks/116825038',
      'https://www.artstation.com/artwork/XgkzAn'
    ]
  },
  {
    id: 'aw-20240208-001',
    url: '/artworks/3dworks/Unity3D_TheRoom.webp',
    thumbnail: '/artworks/3dworks/Unity3D_TheRoom.webp',
    title: {
      en: 'Unity 3D｜The room',
      zh: 'Unity 3D｜The room'
    },
    description: {
      en: 'Unity3D The Room is a 3D visualization project created using the Unity engine based on MengGe_KKD\'s previous Blender project The Room.',
      zh: 'Unity3D The Room is a 3D visualization project created using the Unity engine based on MengGe_KKD\'s previous Blender project The Room.'
    },
    date: '2024-02-08',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: true,
    tags: ['3d', 'unity3d', 'blender','substance-painter', 'pbr'],
    externalUrl: [
      'https://www.artstation.com/artwork/kQ6dJz',
      'https://menggekkd.itch.io/unity3d-the-room',
      'https://menggekkd.gumroad.com/l/unity3d-the-room'
    ]
  },
  {
    id: 'aw-20240104-001',
    url: '/artworks/3dworks/JustADormitory.webp',
    thumbnail: '/artworks/3dworks/JustADormitory.webp',
    title: {
      en: 'Just A Dormitory',
      zh: 'Just A Dormitory'
    },
    description: {
      en: 'School assignment. Inkling Girl, Octoling Girl by Nintendo, John Sandwich.',
      zh: 'School assignment. Inkling Girl, Octoling Girl by Nintendo, John Sandwich.'
    },
    date: '2024-01-04',
    category: '3d',
    aspectRatio: 3 / 4,
    featured: false,
    tags: ['3d', 'blender', 'cycles', 'pbr'],
  },
  {
    id: 'aw-20231225-001',
    url: '/artworks/illustrations/2023_Christmas.webp',
    thumbnail: '/artworks/illustrations/2023_Christmas.webp',
    title: {
      en: '2023 - Christmas',
      zh: '2023 - Christmas'
    },
    description: {
      en: '2023 Merry Christmas!',
      zh: '2023 Merry Christmas!'
    },
    date: '2023-12-25',
    category: 'illustrations',
    aspectRatio: 576 / 419,
    featured: false,
    tags: ['illustration', '2d', 'oc'],
    externalUrl: [
      'https://www.pixiv.net/artworks/114537263',
      'https://www.artstation.com/artwork/OG4qa8'
    ]
  },
  {
    id: 'aw-20231222-002',
    url: '/artworks/3dworks/JustABuilding.webp',
    thumbnail: '/artworks/3dworks/JustABuilding.webp',
    title: {
      en: 'Just A Building',
      zh: 'Just A Building'
    },
    description: {
      en: 'School assignment.',
      zh: 'School assignment.'
    },
    date: '2023-12-22',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['3d', 'blender', 'cycles', 'pbr'],
  },
  {
    id: 'aw-20231222-001',
    url: '/artworks/3dworks/JustAMouse.webp',
    thumbnail: '/artworks/3dworks/JustAMouse.webp',
    title: {
      en: 'Just A Mouse',
      zh: 'Just A Mouse'
    },
    description: {
      en: 'School assignment.',
      zh: 'School assignment.'
    },
    date: '2023-12-22',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['3d', 'blender', 'cycles', 'pbr'],
  },
  {
    id: 'aw-20231221-002',
    url: '/artworks/3dworks/SomeItems_2.webp',
    thumbnail: '/artworks/3dworks/SomeItems_2.webp',
    title: {
      en: 'Some Items',
      zh: 'Some Items'
    },
    description: {
      en: 'School assignment.',
      zh: 'School assignment.'
    },
    date: '2023-12-21',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['3d', 'blender', 'cycles', 'pbr'],
  },
  {
    id: 'aw-20231221-001',
    url: '/artworks/3dworks/OctolingGirl.webp',
    thumbnail: '/artworks/3dworks/OctolingGirl.webp',
    title: {
      en: 'Octoling Girl',
      zh: 'Octoling Girl'
    },
    description: {
      en: 'School assignment. Octoling girl model by Nintendo, John Sandwich.',
      zh: 'School assignment. Octoling girl model by Nintendo, John Sandwich.'
    },
    date: '2023-12-21',
    category: '3d',
    aspectRatio: 9 / 16,
    featured: false,
    tags: ['3d', 'blender', 'cycles', 'pbr'],
  },
  {
    id: 'aw-20231206-001',
    url: '/artworks/3dworks/JustABeachChair.webp',
    thumbnail: '/artworks/3dworks/JustABeachChair.webp',
    title: {
      en: 'Just A Beach Chair',
      zh: 'Just A Beach Chair'
    },
    description: {
      en: 'School assignment.',
      zh: 'School assignment.'
    },
    date: '2023-12-06',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['3d', 'blender', 'cycles', 'pbr'],
  },
  {
    id: 'aw-20231204-001',
    url: '/artworks/3dworks/JustSomeParticle.webp',
    thumbnail: '/artworks/3dworks/JustSomeParticle.webp',
    title: {
      en: 'Just Some Particles',
      zh: 'Just Some Particles'
    },
    description: {
      en: 'School assignment.',
      zh: 'School assignment.'
    },
    date: '2023-12-04',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['3d', 'blender', 'cycles', 'pbr'],
  },
  {
    id: 'aw-20231201-001',
    url: '/artworks/3dworks/JustAGuiter.webp',
    thumbnail: '/artworks/3dworks/JustAGuiter.webp',
    title: {
      en: 'Just A Guitar',
      zh: 'Just A Guitar'
    },
    description: {
      en: 'School assignment.',
      zh: 'School assignment.'
    },
    date: '2023-12-01',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['3d', 'blender', 'cycles', 'pbr'],
  },
  {
    id: 'aw-20231129-001',
    url: '/artworks/3dworks/JustASuitcase.webp',
    thumbnail: '/artworks/3dworks/JustASuitcase.webp',
    title: {
      en: 'Just A Suitcase',
      zh: 'Just A Suitcase'
    },
    description: {
      en: 'School assignment.',
      zh: 'School assignment.'
    },
    date: '2023-11-29',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['3d', 'blender', 'cycles', 'pbr'],
  },
  {
    id: 'aw-20231121-001',
    url: '/artworks/3dworks/JustATortoise.webp',
    thumbnail: '/artworks/3dworks/JustATortoise.webp',
    title: {
      en: 'Just A Tortoise',
      zh: 'Just A Tortoise'
    },
    description: {
      en: 'School assignment.',
      zh: 'School assignment.'
    },
    date: '2023-11-21',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['3d', 'blender', 'cycles', 'pbr'],
  },
  {
    id: 'aw-20231116-001',
    url: '/artworks/3dworks/SomeItems_1.webp',
    thumbnail: '/artworks/3dworks/SomeItems_1.webp',
    title: {
      en: 'Some Items',
      zh: 'Some Items'
    },
    description: {
      en: 'School assignment.',
      zh: 'School assignment.'
    },
    date: '2023-11-16',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['3d', 'blender', 'cycles', 'pbr'],
  },
  {
    id: 'aw-20231110-001',
    url: '/artworks/3dworks/JustAMagicBook.webp',
    thumbnail: '/artworks/3dworks/JustAMagicBook.webp',
    title: {
      en: 'Just A Magic Book',
      zh: 'Just A Magic Book'
    },
    description: {
      en: 'School assignment. The reference image my school gave us at the time may have come from a piece on ArtStation.',
      zh: 'School assignment. The reference image my school gave us at the time may have come from a piece on ArtStation.'
    },
    date: '2023-11-10',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['3d', 'blender', 'cycles', 'pbr'],
  },
  {
    id: 'aw-20231104-002',
    url: '/artworks/3dworks/Robot_2.webp',
    thumbnail: '/artworks/3dworks/Robot_2.webp',
    title: {
      en: 'Happy Robot',
      zh: 'Happy Robot'
    },
    description: {
      en: 'Just a Robot OvO',
      zh: 'Just a Robot OvO'
    },
    date: '2023-11-04',
    category: '3d',
    aspectRatio: 5 / 8,
    featured: false,
    tags: ['3d', 'blender', 'cycles', 'pbr'],
    externalUrl: [
      'https://www.pixiv.net/artworks/113132349',
      'https://www.artstation.com/artwork/9ELeXO',
      'https://skfb.ly/oNpCN'
    ]
  },
  {
    id: 'aw-20231104-001',
    url: '/artworks/3dworks/Robot.webp',
    thumbnail: '/artworks/3dworks/Robot.webp',
    title: {
      en: 'Robot',
      zh: 'Robot'
    },
    description: {
      en: 'Just a Robot..',
      zh: 'Just a Robot..'
    },
    date: '2023-11-04',
    category: '3d',
    aspectRatio: 5 / 8,
    featured: false,
    tags: ['3d', 'blender', 'cycles', 'pbr'],
    externalUrl: [
      'https://www.pixiv.net/artworks/113132349',
      'https://www.artstation.com/artwork/9ELeXO'
    ]
  },
  {
    id: 'aw-20231029-001',
    url: '/artworks/3dworks/TheRoom.webp',
    thumbnail: '/artworks/3dworks/TheRoom.webp',
    title: {
      en: 'The room',
      zh: 'The room'
    },
    description: {
      en: 'A small portion of 3D models are sourced from Nintendo and Poly Haven, while the rest are personally created by MengGe_KKD.',
      zh: 'A small portion of 3D models are sourced from Nintendo and Poly Haven, while the rest are personally created by MengGe_KKD.'
    },
    date: '2023-10-29',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['3d', 'blender', 'substance-painter', 'cycles', 'pbr'],
    externalUrl: [
      'https://www.pixiv.net/artworks/112938280',
      'https://www.artstation.com/artwork/492Bzl',
      'https://skfb.ly/oMQ9Q'
    ]
  },
  {
    id: 'aw-20230713-001',
    url: '/artworks/3dworks/House.webp',
    thumbnail: '/artworks/3dworks/House.webp',
    title: {
      en: 'House',
      zh: 'House'
    },
    description: {
      en: 'Try it out 3D modeling, 3D sculpting, 3D Texture Baking, 3D texture mapping. By the way, this isn’t a toilet!',
      zh: 'Try it out 3D modeling, 3D sculpting, 3D Texture Baking, 3D texture mapping. By the way, this isn’t a toilet!'
    },
    date: '2023-07-13',
    category: '3d',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['3d', 'blender', 'zbrush', 'substance-painter', 'pbr'],
    externalUrl: [
      'https://www.pixiv.net/artworks/109868455',
      'https://www.artstation.com/artwork/lD5BVV',
      'https://skfb.ly/oMEwM'
    ]
  },
]
