/**
 * Skills & Software Data Source
 * ─────────────────────────────────────────────────────────────────────────────
 * Central registry for skill tags, software tools, and platform links.
 * Moved from about.ts to serve as a single source of truth.
 *
 * Software icons are explicitly imported so Vite hashes them for production
 * (including Cloudflare Pages deployment).
 */

import type { LocalizedString } from './i18n.ts'

// ── Explicit software icon imports (Vite hashes these at build time) ─────────
import icon3dsMax             from '../assets/icons/software/Icon-software_3dsMax.webp'
import iconAffinity           from '../assets/icons/software/Icon-software_Affinity.webp'
import iconAfterEffects       from '../assets/icons/software/Icon-software_AfterEffects.webp'
import iconBlender            from '../assets/icons/software/Icon-software_Blender.webp'
import iconClipStudioPaint    from '../assets/icons/software/Icon-software_ClipStudioPaint.webp'
import iconDaVinciResolve     from '../assets/icons/software/Icon-software_DaVinciResolve.webp'
import iconFigma              from '../assets/icons/software/Icon-software_Figma.webp'
import iconIllustrator        from '../assets/icons/software/Icon-software_Illustrator.webp'
import iconPhotoshop          from '../assets/icons/software/Icon-software_Photoshop.webp'
import iconProcreate          from '../assets/icons/software/Icon-software_Procreate.webp'
import iconSubstance3DPainter from '../assets/icons/software/Icon-software_Substance3DPainter.webp'
import iconUnityEngine        from '../assets/icons/software/Icon-software_UnityEngine.webp'
import iconUnrealEngine       from '../assets/icons/software/Icon-software_UnrealEngine.webp'
import iconZBrush             from '../assets/icons/software/Icon-software_ZBrush.webp'

// ══════════════════════════════════════════════════════════════════════════════
// Types
// ══════════════════════════════════════════════════════════════════════════════

export interface TagItem {
  /** FontAwesome icon class (e.g. 'fa-solid fa-paintbrush') */
  icon?: string
  /** Image URL for software logos */
  image?: string
  /** Display label */
  label: string
  /** Optional link — can be bilingual */
  href?: LocalizedString
  /** Category for styling */
  category: 'skill' | 'software' | 'platform'
}

export interface TagGroup {
  /** Group label (already localized by caller) */
  label: string
  /** CSS modifier: 'skill' | 'software' */
  modifier: 'skill' | 'software'
  tags: TagItem[]
}

// ══════════════════════════════════════════════════════════════════════════════
// Skill Tags
// ══════════════════════════════════════════════════════════════════════════════

export const skillTags: Record<'zh' | 'en', TagItem[]> = {
  zh: [
    { icon: 'fa-solid fa-paintbrush',    label: '插画',         href: '/works/illustrations', category: 'skill' },
    { icon: 'fa-solid fa-cube',          label: '3D 建模',      href: '/works/3d',            category: 'skill' },
    { icon: 'fa-solid fa-bezier-curve',  label: '数字绘画',     category: 'skill' },
    { icon: 'fa-solid fa-palette',       label: '绘画',         href: '/works/illustrations', category: 'skill' },
    { icon: 'fa-solid fa-film',          label: '动画',         href: '/works/videos',        category: 'skill' },
    { icon: 'fa-solid fa-gamepad',       label: '游戏',         href: 'https://steamcommunity.com/id/MengGe_KKD/', category: 'skill' },
  ],
  en: [
    { icon: 'fa-solid fa-paintbrush',    label: 'Illustration',    href: '/works/illustrations', category: 'skill' },
    { icon: 'fa-solid fa-cube',          label: '3D Modeling',     href: '/works/3d',            category: 'skill' },
    { icon: 'fa-solid fa-bezier-curve',  label: 'Digital Painting', category: 'skill' },
    { icon: 'fa-solid fa-palette',       label: 'Drawing',         href: '/works/illustrations', category: 'skill' },
    { icon: 'fa-solid fa-film',          label: 'Animation',       href: '/works/videos',        category: 'skill' },
    { icon: 'fa-solid fa-gamepad',       label: 'Gaming',          href: 'https://steamcommunity.com/id/MengGe_KKD/', category: 'skill' },
  ],
}

// ══════════════════════════════════════════════════════════════════════════════
// Software Tools
// ══════════════════════════════════════════════════════════════════════════════

export const software2D: TagItem[] = [
  { image: iconClipStudioPaint,    label: 'Clip Studio Paint',  href: { en: 'https://www.clipstudio.net/en/', zh: 'https://www.clipstudio.net/sc/' },  category: 'software' },
  { image: iconProcreate,          label: 'Procreate',          href: { en: 'https://procreate.com/',       zh: 'https://procreate.com/cn' },          category: 'software' },
  { image: iconAffinity,           label: 'Affinity',           href: { en: 'https://www.affinity.studio/', zh: 'https://www.canva.cn/affinity' },     category: 'software' },
  { image: iconPhotoshop,          label: 'Photoshop',          href: 'https://www.adobe.com/products/photoshop.html',                              category: 'software' },
  { image: iconIllustrator,        label: 'Illustrator',        href: 'https://www.adobe.com/products/illustrator.html',                            category: 'software' },
  { image: iconFigma,              label: 'Figma',              href: 'https://www.figma.com/',                                                     category: 'software' },
]

export const software3D: TagItem[] = [
  { image: iconBlender,             label: 'Blender',            href: 'https://www.blender.org/',                                                                                 category: 'software' },
  { image: iconZBrush,              label: 'ZBrush',             href: { en: 'https://www.maxon.net/en/zbrush', zh: 'https://www.maxon.net/zh/zbrush' },                          category: 'software' },
  { image: iconSubstance3DPainter,  label: 'Substance Painter',  href: 'https://www.adobe.com/products/substance3d/apps/painter.html',                                            category: 'software' },
  { image: iconUnrealEngine,        label: 'Unreal Engine',      href: { en: 'https://www.unrealengine.com/?lang=en', zh: 'https://www.unrealengine.com/?lang=zh-CN' },           category: 'software' },
  { image: iconUnityEngine,         label: 'Unity',              href: { en: 'https://unity.com/',                zh: 'https://unity.com/cn' },                         category: 'software' },
  { image: icon3dsMax,              label: '3ds Max',            href: { en: 'https://www.autodesk.com/products/3ds-max/overview', zh: 'https://www.autodesk.com.cn/products/3ds-max/overview' }, category: 'software' },
]

export const softwareOther: TagItem[] = [
  { image: iconDaVinciResolve,  label: 'DaVinci Resolve', href: { en: 'https://www.blackmagicdesign.com/products/davinciresolve', zh: 'https://www.blackmagicdesign.com/cn/products/davinciresolve' }, category: 'software' },
  { image: iconAfterEffects,    label: 'After Effects',   href: 'https://www.adobe.com/products/aftereffects.html',                                                                        category: 'software' },
]

// ══════════════════════════════════════════════════════════════════════════════
// Platform / Social Links (for about page hero section)
// ══════════════════════════════════════════════════════════════════════════════

export interface SocialPlatform {
  label: string
  href: string
}

export const heroSocialLinks: SocialPlatform[] = [
  { label: 'Bilibili',    href: 'https://space.bilibili.com/110871903' },
  { label: 'Pixiv',       href: 'https://www.pixiv.net/users/70363431' },
  { label: 'Artstation',  href: 'https://www.artstation.com/mengge_kkd' },
  { label: 'Youtube',     href: 'https://youtube.com/@menggekkd' },
  { label: 'X / Twitter', href: 'https://x.com/MengGekkd' },
  { label: 'GitHub',      href: 'https://github.com/menggekkd' },
]

// ══════════════════════════════════════════════════════════════════════════════
// Platform Links (for about page "Where do I post" section)
// ══════════════════════════════════════════════════════════════════════════════

export const publishingPlatforms: Record<'zh' | 'en', SocialPlatform[]> = {
  zh: [
    { label: '哔哩哔哩', href: 'https://space.bilibili.com/110871903' },
    { label: '油管',     href: 'https://youtube.com/@MengGe_KKD' },
    { label: 'P站',      href: 'https://www.pixiv.net/users/70363431' },
    { label: 'A站',      href: 'https://www.artstation.com/mengge_kkd' },
  ],
  en: [
    { label: 'Bilibili',   href: 'https://space.bilibili.com/110871903' },
    { label: 'YouTube',    href: 'https://youtube.com/@MengGe_KKD' },
    { label: 'Pixiv',      href: 'https://www.pixiv.net/users/70363431' },
    { label: 'Artstation', href: 'https://www.artstation.com/mengge_kkd' },
  ],
}
