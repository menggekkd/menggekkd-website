# 🧱 通用组件使用指南 (Reusable Components Guide)

本文档介绍了 `src/components/` 中所有可复用的通用 UI 搭建模块及其使用方法。

---

## 📦 导入方式

所有组件均可通过统一入口导入：

```typescript
import {
  createButton,
  createHeroSection,
  createSocialLinks,
  createTagGroup,
  createContactMethod,
  createDivider,
  createPageShell,
  createCoverBackground,
  createLangToggleButtons,
} from '../components'
```

类型定义也可一并导入：

```typescript
import type {
  ButtonConfig,
  HeroConfig,
  SocialLinksConfig,
  TagGroupConfig,
  ContactMethodConfig,
  PageShellConfig,
  CoverBackgroundConfig,
} from '../components'
```

---

## 🔘 按钮 (Button)

最基础的交互元素，通过 `variant` 切换不同视觉风格。

### 类型定义

```typescript
type ButtonVariant = 'primary' | 'ghost' | 'icon-only' | 'icon-label' | 'lang-toggle'

interface ButtonConfig {
  variant: ButtonVariant       // 视觉变体
  label?: string               // 文本标签（icon-only 忽略）
  iconClass?: string           // FontAwesome 图标类名
  href?: string                // 提供则渲染 <a>，否则 <button>
  external?: boolean           // 新标签页打开
  className?: string           // 追加 CSS 类名
  onClick?: (e: Event) => void // 点击回调
  ariaLabel?: string           // 无障碍标签
  dataAttrs?: Record<string, string>  // data-* 属性
  active?: boolean             // lang-toggle 是否激活
}
```

### 使用示例

```typescript
// 主色 CTA 按钮
const primaryBtn = createButton({
  variant: 'primary',
  label: '看看我的作品',
  iconClass: 'fa-solid fa-photo-film',
  href: '/portfolio',
})

// Ghost（次要）按钮
const ghostBtn = createButton({
  variant: 'ghost',
  label: '关于我',
  iconClass: 'icon-menggekkd-logo',
  href: '/about',
})

// 纯图标按钮（社交链接）
const iconBtn = createButton({
  variant: 'icon-only',
  iconClass: 'fa-brands fa-github',
  href: 'https://github.com/menggekkd',
  external: true,
  ariaLabel: 'GitHub',
})

// 图标+文字按钮（平台链接）
const platformBtn = createButton({
  variant: 'icon-label',
  label: 'Bilibili',
  iconClass: 'fa-brands fa-bilibili',
  href: 'https://space.bilibili.com/...',
  external: true,
})

// 语言切换按钮
const [enBtn, zhBtn] = createLangToggleButtons('en', (lang) => {
  setLang(lang)
})
```

### 便捷方法

```typescript
// 快速创建社交图标按钮（自动调用 getPlatformIcon 匹配图标）
import { createSocialButton } from '../components/Button.ts'
const btn = createSocialButton('https://x.com/...', iconClass, 'Twitter')

// 创建语言切换按钮对
import { createLangToggleButtons } from '../components/Button.ts'
const [enBtn, zhBtn] = createLangToggleButtons(currentLang, onToggle)
```

---

## 🎯 页面标题区 (HeroSection)

渲染页面的标题区域，支持眉题、标题、副标题、操作按钮、头像、社交图标行。

### 类型定义

```typescript
interface HeroConfig {
  eyebrow?: string            // 小号眉题（如 "ABOUT"）
  title: string               // 主标题（支持 HTML）
  subtitle?: string           // 副标题
  actions?: ButtonConfig[]    // CTA 按钮组
  className?: string          // CSS 类名
  backgroundImage?: string    // 背景图片 URL
  backgroundOverlay?: string  // 背景遮罩颜色
  backgroundFixed?: boolean   // 固定背景（视差效果）
  headingLevel?: 'h1' | 'h2' // 标题级别（默认 h1）
  avatarSrc?: string          // 头像图片
  avatarAlt?: string          // 头像替代文本
  socialButtons?: HTMLAnchorElement[]  // 社交按钮行
  extra?: HTMLElement         // 额外内容
}
```

### 使用示例

```typescript
// 基础用法
const hero = createHeroSection({
  eyebrow: '关于萌哥',
  title: '嗨，我是 萌哥坑坑哒！<span>(・ω・)ノ</span>',
})

// 完整用法（带 CTA + 社交图标 + 头像）
import { createSocialButton } from '../components/Button.ts'
import { getPlatformIcon } from '../utils/platform.ts'

const socialBtns = [
  { label: 'Bilibili', href: 'https://...' },
  { label: 'GitHub', href: 'https://...' },
].map(({ label, href }) => createSocialButton(href, getPlatformIcon(href), label))

const hero = createHeroSection({
  eyebrow: 'About MengGe',
  title: "Hi, I'm MengGe_KKD! (・ω・)ノ",
  subtitle: 'Illustrator, 3D Modeler & Video Creator.',
  avatarSrc: avatarUrl,
  avatarAlt: 'MengGeKKD avatar',
  actions: [
    { variant: 'primary', label: 'View Works', iconClass: 'fa-solid fa-photo-film', href: '/portfolio' },
    { variant: 'ghost',   label: 'Contact Me', iconClass: 'fa-solid fa-envelope', href: '/contact' },
  ],
  socialButtons: socialBtns,
})

parent.appendChild(hero)
```

---

## 🔗 社交图标行 (SocialLinks)

渲染一行社交图标按钮，自动匹配平台图标。

### 类型定义

```typescript
interface SocialLinkItem {
  href: string
  label: string
  iconClass?: string  // 不提供则自动根据 href 匹配
}

interface SocialLinksConfig {
  links: SocialLinkItem[]
  className?: string  // 默认 'social-links-row'
}
```

### 使用示例

```typescript
const socialRow = createSocialLinks({
  links: [
    { href: 'https://x.com/MengGekkd', label: 'X / Twitter' },
    { href: 'https://github.com/menggekkd', label: 'GitHub' },
    { href: 'https://space.bilibili.com/110871903', label: 'Bilibili' },
  ],
  className: 'header-socials',  // 复用 Header 的样式
})

headerRight.appendChild(socialRow)
```

---

## 🏷️ 标签组 (TagGroup)

渲染一组带标签的技能/软件标签（Pill 形状，支持图标或图片）。

### 类型定义

```typescript
interface TagGroupConfig {
  label: string        // 组标题（如 "SKILLS"）
  modifier: 'skill' | 'software'  // CSS 修饰符
  tags: TagItem[]       // 标签数据
  resolveHref: (href: LocalizedString) => string  // href 解析函数
}
```

### 使用示例

```typescript
import { createTagGroup } from '../components/TagGroup.ts'
import { skillTags } from '../data/skills.ts'
import { getLocalized } from '../data/i18n.ts'

// 技能标签
const skillGroup = createTagGroup({
  label: lang === 'zh' ? '技能' : 'SKILLS',
  modifier: 'skill',
  tags: skillTags[lang],
  resolveHref: (href) => getLocalized(href, lang),
})

// 软件标签
const swGroup = createTagGroup({
  label: '2D SOFTWARE',
  modifier: 'software',
  tags: software2D,
  resolveHref: (href) => getLocalized(href, lang),
})
```

---

## 📧 联系人条目 (ContactMethod)

渲染单个联系人方式行：图标 | 标签+值 | 操作按钮。支持整行可点击。

### 类型定义

```typescript
interface ContactMethodConfig {
  iconClass: string    // FontAwesome 图标
  label: string        // 标签（如 "邮箱"）
  value: string        // 值文本
  action?: HTMLElement // 可选的操作按钮（如显示邮箱按钮）
  onClick?: () => void // 整行点击
  href?: string        // 整行跳转
  className?: string   // 额外类名
}
```

### 使用示例

```typescript
// 静态联系人条目
const bilibiliRow = createContactMethod({
  iconClass: getPlatformIcon('https://space.bilibili.com/...'),
  label: 'Bilibili',
  value: '@MengGe_KKD',
  href: 'https://space.bilibili.com/110871903',  // 整行可点击
})

// 带操作按钮的联系人条目（如邮箱反爬）
const revealBtn = document.createElement('button')
revealBtn.textContent = '显示邮箱'
// ... 绑定反爬逻辑

const emailRow = createContactMethod({
  iconClass: 'fa-solid fa-envelope',
  label: '邮箱',
  value: '按下按钮显示',
  action: revealBtn,
})
```

---

## ➖ 分割线 (Divider)

项目中唯一允许使用可见线条的地方。

```typescript
import { createDivider } from '../components/Divider.ts'

parent.appendChild(createDivider())              // 默认宽度
parent.appendChild(createDivider('my-class'))    // 带自定义类名
```

---

## 📐 页面外壳 (PageShell)

创建内容页面的外层容器，支持自定义最大宽度和间距。

```typescript
import { createPageShell } from '../components/PageShell.ts'

// 窄文栏（适合文章/联系页）
const shell = createPageShell({ maxWidth: 760 })
shell.appendChild(heroSection)
shell.appendChild(createDivider())
shell.appendChild(contentArea)

// 全宽容器（适合画廊）
const wideShell = createPageShell({ maxWidth: 1200, gap: 'var(--space-8)' })
```

---

## 🖼️ 封面背景区 (CoverBackground)

全宽背景图片 + 暗色遮罩 + 居中内容。适合"平台链接"、"精选作品"等区域。

### 类型定义

```typescript
interface CoverBackgroundConfig {
  backgroundImage: string
  content: HTMLElement       // 内部内容
  overlay?: string           // 遮罩颜色（默认深色半透明）
  className?: string
  innerClassName?: string
}
```

### 使用示例

```typescript
import { createCoverBackground } from '../components/CoverBackground.ts'
import { createButton } from '../components/Button.ts'

// 构建内部内容
const inner = document.createElement('div')
inner.innerHTML = `
  <h2>Where do I post my work?</h2>
  <p>My work is spread across multiple platforms.</p>
`
const linksRow = document.createElement('div')
// ... 添加平台按钮
inner.appendChild(linksRow)

const section = createCoverBackground({
  backgroundImage: bgUrl,
  content: inner,
  innerClassName: 'about-platforms-inner',  // 复用已有样式
})

app.appendChild(section)
```

---

## 🎨 设计原则

| 原则         | 说明                                            |
| ------------ | ----------------------------------------------- |
| **数据驱动** | 所有文本从 `i18n.ts` 读取，所有配置从数据源读取 |
| **无硬编码** | 不在组件内部写死文案、链接、样式值              |
| **CSS 解耦** | 组件生成语义化类名，样式集中在 CSS 文件中       |
| **类型安全** | 每个组件导出完整的 TypeScript 接口              |
| **可组合**   | 小组件可嵌套组合成大模块                        |

---

## 📂 相关文件

| 文件                                | 说明                 |
| ----------------------------------- | -------------------- |
| `src/components/Button.ts`          | 通用按钮组件         |
| `src/components/HeroSection.ts`     | 页面标题区组件       |
| `src/components/SocialLinks.ts`     | 社交图标行组件       |
| `src/components/TagGroup.ts`        | 标签组组件           |
| `src/components/ContactMethod.ts`   | 联系人条目组件       |
| `src/components/Divider.ts`         | 分割线组件           |
| `src/components/PageShell.ts`       | 页面外壳组件         |
| `src/components/CoverBackground.ts` | 封面背景区组件       |
| `src/components/index.ts`           | 统一导出入口         |
| `src/data/skills.ts`                | 技能/软件/平台数据源 |
| `src/data/i18n.ts`                  | 双语词典数据源       |
| `src/styles/pages.css`              | 通用组件 CSS 样式    |
