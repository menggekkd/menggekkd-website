/**
 * embeds.ts — Embedded media data source (YouTube / Sketchfab / generic iFrame)
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for all embedded media.
 * UI components must not hard-code any embed data — read from here only.
 *
 * aspectRatio: width / height of the iframe (16/9 for most video content)
 */

import type { LocalizedString } from './i18n.ts'

export type EmbedType = 'youtube' | 'bilibili' | 'sketchfab' | 'generic'

export interface EmbedItem {
  id: string
  type: EmbedType
  iframeUrl: string     // the src URL passed directly to <iframe>
  externalUrl?: string  // optional canonical page URL for the bottom-right link
  title: LocalizedString
  description?: LocalizedString
  aspectRatio: number   // width ÷ height
  hidden?: boolean      // admin tombstone for suppressing built-in fallback items
}

export const embeds: EmbedItem[] = [

// YouTube
  {
    id: 'em-yt-20250215-001',
    type: 'youtube',
    // Replace VIDEO_ID with your actual YouTube video ID
    iframeUrl: 'https://www.youtube.com/embed/aQeS11u-OvQ?rel=0&modestbranding=1',
    title: {
      en: 'Cappie Rabbit hole',
      zh: '帽子米塔兔子洞'
    },
    description: {
      en: 'Love Blah Blah Blah Blah Blah Blah Blah～',
      zh: 'Love Blah Blah Blah Blah Blah Blah Blah～'
    },
    aspectRatio: 16 / 9,
  },
  {
    id: 'em-yt-20241107-001',
    type: 'youtube',
    iframeUrl: 'https://www.youtube.com/embed/4iPXvY0JHWs?rel=0&modestbranding=1',
    title: {
      en: 'KAngel dances to Doodle Dance',
      zh: '超天酱跳 Doodle Dance'
    },
    description: {
      en: '🙏BLESS🙏',
      zh: '小天使请安，†升天†'
    },
    aspectRatio: 16 / 9,
  },
  {
    id: 'em-yt-20231009-001',
    type: 'youtube',
    iframeUrl: 'https://www.youtube.com/embed/XF9mg__p-9w?rel=0&modestbranding=1',
    title: {
      en: 'Da Da Da Da Shiver',
      zh: 'ダダダダ莎莎'
    },
    description: {
      en: 'ダダダダ フウカ～',
      zh: '笨蛋美章莎莎～'
    },
    aspectRatio: 16 / 9,
  },
  {
    id: 'em-yt-20220711-001',
    type: 'youtube',
    iframeUrl: 'https://www.youtube.com/embed/agU9Cp1wqNU?rel=0&modestbranding=1',
    title: {
      en: 'Anya is coming!!!',
      zh: '阿尼亚来了哦！！！'
    },
    description: {
      en: 'Waku Waku~',
      zh: '哇酷哇酷～'
    },
    aspectRatio: 16 / 9,
  },
  {
    id: 'em-yt-20220225-001',
    type: 'youtube',
    iframeUrl: 'https://www.youtube.com/embed/eL2ze0lSxfY?rel=0&modestbranding=1',
    title: {
      en: 'GOODUPLOADR (Uploader)',
      zh: 'GOODUPLOADR 良鸽（UP主）'
    },
    description: {
      en: 'I intentionally misspelled it because I thought it was too long then deleted an "E"（',
      zh: '拼错是故意的，当时嫌太长就删了个“E”（'
    },
    aspectRatio: 16 / 9,
  },

// Sketchfab
  {
    id: 'em-skfb-20250829-001',
    type: 'sketchfab',
    // Replace MODEL_ID with your actual Sketchfab model ID
    iframeUrl: 'https://sketchfab.com/models/9dd7a6a89e444f1baf5aeb25c68db488/embed?autospin=0&autostart=0',
    title: {
      en: 'Silencer Internal Components',
      zh: '消音器内部构造'
    },
    description: {
      en: 'Internal components of a silencer.',
      zh: '枪械消音器的内部构造。'
    },
    aspectRatio: 16 / 9,
  },
  {
    id: 'em-skfb-20231029-001',
    type: 'sketchfab',
    iframeUrl: 'https://sketchfab.com/models/7552a2481a8b4c00a433d0101878c1ed/embed?autospin=0&autostart=0',
    title: {
      en: 'The room',
      zh: '房间'
    },
    description: {
      en: 'A small portion of 3D models are sourced from Nintendo and Poly Haven, while the rest are personally created by MengGe_KKD.',
      zh: '少部分3D模型来源于Nintendo和Poly Haven，其他3D模型为萌哥个人自制。'
    },
    aspectRatio: 16 / 9,
  },
  {
    id: 'em-skfb-20231124-001',
    type: 'sketchfab',
    iframeUrl: 'https://sketchfab.com/models/1072254a3fb1468788f9d175cb5deae4/embed?autospin=0&autostart=0',
    title: {
      en: 'Clock',
      zh: '时钟'
    },
    description: {
      en: 'Uhh, it\'s just a clock..',
      zh: '送钟了（bushi'
    },
    aspectRatio: 16 / 9,
  },
  {
    id: 'em-skfb-20231104-001',
    type: 'sketchfab',
    iframeUrl: 'https://sketchfab.com/models/db618b3bfa70492aa019df9615a8b3bc/embed?autospin=0&autostart=0',
    title: {
      en: 'Robot',
      zh: '机器人'
    },
    description: {
      en: 'Just a Robot..',
      zh: '简单的机器人'
    },
    aspectRatio: 16 / 9,
  },
  {
    id: 'em-skfb-20230713-001',
    type: 'sketchfab',
    iframeUrl: 'https://sketchfab.com/models/a86f18335331494e8eec3395849d5687/embed?autospin=0&autostart=0',
    title: {
      en: 'This isn\'t a toilet',
      zh: '这不是茅厕'
    },
    description: {
      en: 'Try it out 3D modeling, 3D sculpting, 3D Texture Baking, 3D texture mapping. By the way, this isn’t a toilet!',
      zh: '试着玩玩三维建模、三维雕刻、烘焙材质、纹理贴图。还有就是这不是茅厕！'
    },
    aspectRatio: 16 / 9,
  },

// Bilibili
  {
    id: 'em-bili-20250215-002',
    type: 'bilibili',
    iframeUrl: '//player.bilibili.com/player.html?bvid=BV1LCAweAE9U&page=1&high_quality=1&danmaku=0&autoplay=0&t=58',
    title: {
      en: 'Cappie Rabbit hole (Not really)',
      zh: '帽子米塔兔子洞（bushi'
    },
    description: {
      en: 'Variant version',
      zh: '差分版'
    },
    aspectRatio: 16 / 9,
  },
  {
    id: 'em-bili-20250215-001',
    type: 'bilibili',
    iframeUrl: '//player.bilibili.com/player.html?bvid=BV1LCAweAEap&page=1&high_quality=1&danmaku=0&autoplay=0&t=33',
    title: {
      en: 'Cappie Rabbit hole',
      zh: '帽子米塔兔子洞'
    },
    description: {
      en: 'Love Blah Blah Blah Blah Blah Blah Blah~',
      zh: 'Love Blah Blah Blah Blah Blah Blah Blah~'
    },
    aspectRatio: 16 / 9,
  },
  {
    id: 'em-bili-20241107-001',
    type: 'bilibili',
    iframeUrl: '//player.bilibili.com/player.html?bvid=BV1SVD2Y7Ey3&page=1&high_quality=1&danmaku=0&autoplay=0&t=161',
    title: {
      en: 'KAngel dances to Doodle Dance',
      zh: '超天酱跳 Doodle Dance'
    },
    description: {
      en: '🙏BLESS🙏',
      zh: '小天使请安，†升天†'
    }, 
    aspectRatio: 16 / 9,
  },
  {
    id: 'em-bili-20221009-001',
    type: 'bilibili',
    iframeUrl: '//player.bilibili.com/player.html?bvid=BV1Ue411G7iS&page=1&high_quality=1&danmaku=0&autoplay=0&t=96',
    title: {
      en: 'Da Da Da Da Shiver',
      zh: 'ダダダダ莎莎'
    },
    description: {
      en: 'ダダダダ フウカ～',
      zh: '笨蛋美章莎莎～'
    },
    aspectRatio: 16 / 9,
  },
  {
    id: 'em-bili-20220711-001',
    type: 'bilibili',
    iframeUrl: '//player.bilibili.com/player.html?bvid=BV1cY4y177fo&page=1&high_quality=1&danmaku=0&autoplay=0&t=36',
    title: {
      en: 'Anya is coming!!!',
      zh: '阿尼亚来了哦！！！'
    },
    description: {
      en: 'Waku Waku～',
      zh: '哇酷哇酷～'
    },
    aspectRatio: 16 / 9,
  },
  {
    id: 'em-bili-20220406-001',
    type: 'bilibili',
    iframeUrl: '//player.bilibili.com/player.html?bvid=BV1Eu411e7Df&page=1&high_quality=1&danmaku=0&autoplay=0&t=34',
    title: {
      en: 'MAXUPLOADR (Uploader)',
      zh: 'MAXUPLOADR 极鸽（UP主）'
    },
    description: {
      en: 'An upgraded version of GOODUPLOADR. And I haven\'t played Lobotomy Corporation.',
      zh: '良鸽升级版，另外我没有玩过《脑叶公司》。'
    },
    aspectRatio: 16 / 9,
  },
  {
    id: 'em-bili-20240317-001',
    type: 'bilibili',
    iframeUrl: '//player.bilibili.com/player.html?bvid=BV1pr4y1i7RH&page=1&high_quality=1&danmaku=0&autoplay=0&t=118',
    title: {
      en: 'Power Attack Penguin',
      zh: 'Power Attack Penguin 力量攻击企鹅'
    },
    description: {
      en: 'Nothing~',
      zh: '我可没说啥噢，别乱说哦。'
    },
    aspectRatio: 16 / 9,
  },
  {
    id: 'em-bili-20220225-001',
    type: 'bilibili',
    iframeUrl: '//player.bilibili.com/player.html?bvid=BV1fZ4y1k7SB&page=1&high_quality=1&danmaku=0&autoplay=0&t=34.5',
    title: {
      en: 'GOODUPLOADR (Uploader)',
      zh: 'GOODUPLOADR 良鸽（UP主）'
    },
    description: {
      en: 'I intentionally misspelled it because I thought it was too long then deleted an "E"（',
      zh: '拼错是故意的，当时嫌太长就删了个“E”（'
    },
    aspectRatio: 16 / 9,
  },
]
