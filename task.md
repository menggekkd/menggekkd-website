# 个人网站开发任务看板 (Project: Personal Website)

## 📌 项目概述

- **部署环境**：Cloudflare (Pages/Workers)
- **技术栈**：HTML, CSS, JavaScript (推荐 TypeScript 增强数据结构的类型检查)
- **核心风格**：极简主义、深色模式为主、**全局无线条**（除明确分割线外，任何地方不出现 border）、毛玻璃（Glassmorphism）与半/全透明色块。
- **主题色**：`#266980`（深青蓝 Deep Teal），hover 态 `#31849f`。
- **设计原则**：高度解耦，数据（JSON/TS对象）与 UI 渲染分离；所有视觉层次通过 `backdrop-filter`、`box-shadow`（inset）、透明度实现，严禁用 `border` 制造视觉分割。

---

## 🛠 Phase 1: 基础设施与全局配置 (Infrastructure & Global Config)

- [x] **Task 1.1: 基础工程搭建**
  - 初始化项目结构，分离 `assets`, `components`, `data`, `styles`, `utils` 目录（`utils` 替代 `scripts`，语义更清晰）。
  - 配置全局多语言状态管理（默认 English，支持中英双语切换，所有页面文本从 i18n 数据源读取）。
- [x] **Task 1.2: 字体与图标引入**
  - 引入 `MiSans`（作为主要正文排版字体，可变字体 `font-weight: 100 900`）。
  - 引入 `JetBrains Mono`（用于代码块、数字或特殊元数据展示，可变字体）。
  - 配置 `Font Awesome 6.7.2` 图标库（CDN 引入 `index.html`）。
- [x] **Task 1.3: SEO 与爬虫管理**
  - 创建 `public/sitemap.xml`（仅含主页 URL，域名按实际替换）。
  - `robots.txt` 由 Cloudflare 边缘节点全权托管，本地不生成。
- [x] **Task 1.4: 响应式全局 CSS 系统**
  - 定义 CSS 变量（色彩主题、毛玻璃背景参数 `backdrop-filter`、间距比例、圆角、z-index 层级、断点）。
  - 确立 PC Web 与移动端 Web 的流式布局基准（断点：576 / 768 / 1024 / 1280px）。

---

## 🧩 Phase 2: 核心组件开发 (Core UI Components)

- [x] **Task 2.1: 导航系统 (Navigation Overlay)**
  - 数据源 `src/data/navigation.ts`：中英双语、无限嵌套 `NavItem` 结构，与 UI 彻底解耦。
  - 组件 `src/components/Navigation.ts`：单例，递归渲染手风琴树，毛玻璃全屏左侧滑入面板。
  - 暴露 `toggleNavigation()` / `openNavigation()` / `closeNavigation()` 三个模块 API。
  - 样式 `src/styles/navigation.css`：chevron 旋转 + 子列表淡入动画，Escape 键关闭。
- [x] **Task 2.2: 模块化页眉 (Header)**
  - 数据源 `src/data/i18n.ts`：中英双语词典（Header/Footer/Home 全部文案+社交链接）。
  - 组件 `src/components/Header.ts`：头像、桌面导航链接、社交图标、支持按钮；≤ 1024px 自动折叠为汉堡按钮。
  - 样式 `src/styles/header.css`：固定顶部毛玻璃，无 border，响应式断点。
  - 暴露 `mountHeader()` / `hideHeader()` / `showHeader()` API。
- [x] **Task 2.3: 模块化页脚 (Footer)**
  - 组件 `src/components/Footer.ts`：导航开关按钮、社交图标、版权文本、快捷文本链接。
  - 样式 `src/styles/footer.css`：毛玻璃底栏，三列布局，移动端垂直堆叠。
  - 暴露 `mountFooter()` / `hideFooter()` / `showFooter()` API。
- [x] **Task 2.4: 动态图片灯箱 (Lightbox)**
  - 全屏毛玻璃遮罩覆盖。
  - 功能：支持左右切换、图片缩放。
  - 布局：左下方设计可折叠的详情面板（标题、描述、日期等）。

---

## 📄 Phase 3: 核心页面开发 (Pages)

- [x] **Task 3.1: 主页 (Home Page)**
  - 内容：渐变大标题、副标题、主色 CTA 按钮 + Ghost 按钮，全部中对齐。
  - 视觉：背景渐变占位符，可替换为图片（`body.has-bg` + CSS 变量），支持 `background-attachment: fixed`。
  - 样式 `src/styles/home.css`：顶部距离开 Header 高度，统一居中对齐。
- [x] **Task 3.2: 独立文档页模板 (Document / README Style)**
  - 整体布局：上下双模块，由横向分割线隔开。
  - 上部模块：自定义大标题、摘要正文、Last Updated 日期。
  - 下部模块：Markdown 格式内容渲染区。
  - 侧边栏：右侧固定（Sticky）渲染目录结构（TOC），支持点击平滑滚动。
- [x] **Task 3.3: 自我介绍页 (About Page)**
  - 个人简介内容排版，包含跨页面跳转的超链接与按钮封装。
- [x] **Task 3.4: 联系页面 (Contact Page)**
  - 实现邮箱地址与 `mailto:` 的防爬虫机制（如使用 JS Base64 动态解码渲染，或要求用户交互后才生成 href）。

---

## 🎨 Phase 4: 作品集系统 (Portfolio Page & CMS)

- [x] **Task 4.1: 图床与数据模块 (Data Layer)**
  - 建立统一的图片数据结构（JSON）：包含 Image URL, 缩略图 URL, 标题, 描述, 比例, 日期等。
  - 建立嵌入式媒体数据结构（YouTube/Sketchfab iFrame 代码，长宽比等）。
- [x] **Task 4.2: 幻灯片箱模块 (Carousel)**
  - 实现横向滑动的精选作品模块，支持触屏滑动与按钮切换。
- [x] **Task 4.3: 瀑布流图片墙 (Pinterest-style Masonry)**
  - 根据图片比例自动排列。
  - 响应式列数逻辑：最大 3 列 -> 视口缩小至阈值变为 2 列 -> 若仅剩 2 列时继续缩小视口，则触发整体容器宽度等比缩放。
  - CLS 优化策略：基于数据源中的长宽比，渲染图片前先使用占位符（Skeleton/透明块）撑开高度，防止加载导致的布局偏移重叠。
- [x] **Task 4.4: 嵌入式内容区 (Embeds Grid)**
  - 设计类似图床的独立数据源与渲染区域。
  - 响应式列数逻辑：最大 2 列 -> 视口缩小变为 1 列 -> 继续缩小则自适应容器宽度。

---

## 🚧 Phase 5: 实用工具页与网关 (Utility & Gateway Pages)

- [ ] **Task 5.1: 404 Not Found 页面**
  - 隐藏 Header & Footer。
  - 居中展示：自定义配图、404 标题、简短说明。
  - 功能：5秒倒计时文本提示并自动 Redirect 至主页；提供手动“返回主页”按钮。
- [ ] **Task 5.2: 外部链接跳转确认页 (External Redirect Warning)**
  - 隐藏标准 Header/Footer，替换为矮尺寸红色背景、深色块区块，白字显示 `WARNING`。
  - 居中展示：自定义配图、跳转警告标题与正文（提示即将离开本站）。
  - 功能：提供“是”（执行跳转）与“否”（执行 `history.back()`）的按钮。
- [ ] **Task 5.3: 限制级内容网关 (NSFW Age Gate)**
  - 界面输入：出生日期表单选择（仅客户端 JS 验证，绝对不提交或存储）。
  - 逻辑：
    - 计算满 18 岁 -> 允许放行跳转目标页面（可写入 Session Storage 避免重复验证）。
    - 未满 18 岁 -> 渲染类似 404 页面的 UI（提示“你无法访问该页面”），包含倒计时自动返回主页及手动跳转主页按钮。

---

## 🔌 Phase 6: 预留接口 (Reserved Interfaces)

- [ ] **Task 6.1: 原创角色展示接口 (OC Page)**
  - 为原创角色（如 Cian、Vera 等）预留数据流向与路由入口，方便后续接入图文/设定集展示模块。
- [ ] **Task 6.2: 委托页面接口 (Commission Page)**
  - 预留包含约稿状态、价格表、排期的 UI 组件接口。
- [ ] **Task 6.3: 资产页面接口 (Assets Page)**
  - 预留 3D 模型、笔刷、UI 素材等资源的展示及下载链接位。
