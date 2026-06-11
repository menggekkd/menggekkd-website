---
{
  "eyebrow": {
    "en": "Internal Template",
    "zh": "内部模板"
  },
  "title": {
    "en": "Document Engine Guide",
    "zh": "文档引擎使用说明"
  },
  "summary": {
    "en": "A complete usage guide for Markdown documents, editable meta data, bilingual content, TOC generation, and new HTML document pages.",
    "zh": "一份完整说明：如何编写 Markdown 文档、编辑 meta、处理双语正文、生成目录，以及创建新的 HTML 文档页面。"
  },
  "date": "2026-05-15",
  "dateLabel": {
    "en": "Last updated",
    "zh": "最后更新"
  },
  "dateDisplay": {
    "en": "May 15, 2026",
    "zh": "2026 年 5 月 15 日"
  },
  "badges": [
    {
      "en": "Markdown Engine",
      "zh": "Markdown 引擎"
    },
    {
      "en": "TOC Ready",
      "zh": "目录兼容"
    },
    {
      "en": "Editable Meta",
      "zh": "可编辑 Meta"
    },
    {
      "en": "Bilingual Content",
      "zh": "双语正文"
    }
  ],
  "items": [
    {
      "label": {
        "en": "Status",
        "zh": "状态"
      },
      "value": {
        "en": "Internal guide",
        "zh": "内部使用说明"
      }
    },
    {
      "label": {
        "en": "Source",
        "zh": "来源"
      },
      "value": "src/content/documents/document-template.md"
    }
  ],
  "canonicalPath": "/document",
  "type": "article"
}
---

:::lang en

# Overview

This document explains how to use the current document system. The system has three separate layers:

- `src/data/document.ts`: parses Markdown files and normalizes document data.
- `src/site/components/DocumentPage.ts`: renders parsed document data into the website layout.
- `src/site/pages/*.ts`: page entry files that import one Markdown file and initialize one HTML page.

This separation matters because the Markdown engine can later be reused by image hosting notes, artwork pages, private docs, or an admin editor without being tied to `document.html`.

## File Structure

Recommended organization:

```txt label="Project structure"
src/
  content/
    documents/
      document-template.md
      my-new-document.md
  data/
    document.ts
  components/
    DocumentPage.ts
    DocumentTOC.ts
  pages/
    document.ts
    my-new-document.ts
document.html
my-new-document.html
vite.config.ts
```

Markdown source files should live under `src/content/documents/`. Page entry files live under `src/site/pages/`. HTML files stay at the project root or inside the current MPA structure, then get registered in `vite.config.ts`.

## Markdown File Shape

Each document Markdown file has two parts:

```md label="Markdown shape"
---
{
  "title": {
    "en": "Document Title",
    "zh": "文档标题"
  }
}
---

:::lang en

# English Content

:::

:::lang zh

# 中文正文

:::
```

The block between `---` markers is frontmatter. It controls meta data and SEO. Everything after it is content body. Content can be shared by both languages, or split with `:::lang en` and `:::lang zh`.

## Meta Frontmatter

The recommended frontmatter format is JSON, because it is predictable and maps cleanly to future editor forms:

```json label="Frontmatter"
{
  "title": {
    "en": "Document Template",
    "zh": "文档模板"
  },
  "summary": {
    "en": "Short description for the page.",
    "zh": "页面的简短描述。"
  },
  "date": "2026-05-15",
  "dateLabel": {
    "en": "Last updated",
    "zh": "最后更新"
  },
  "dateDisplay": {
    "en": "May 15, 2026",
    "zh": "2026 年 5 月 15 日"
  },
  "eyebrow": {
    "en": "Internal Guide",
    "zh": "内部说明"
  },
  "badges": [
    {
      "en": "Markdown",
      "zh": "Markdown"
    }
  ],
  "items": [
    {
      "label": {
        "en": "Status",
        "zh": "状态"
      },
      "value": {
        "en": "Draft",
        "zh": "草稿"
      }
    }
  ],
  "canonicalPath": "/my-new-document",
  "type": "article",
  "image": "/social-preview.webp"
}
```

Supported meta fields:

| Field | Required | Purpose |
| --- | --- | --- |
| `title` | Yes | Main page title and SEO title |
| `summary` | No | Intro text and SEO description |
| `date` | No | Machine-readable date, usually ISO format |
| `dateLabel` | No | Label before the date |
| `dateDisplay` | No | Custom visible date text |
| `eyebrow` | No | Small label above the title |
| `badges` | No | Small chips under the date |
| `items` | No | Custom label/value rows in the meta section |
| `canonicalPath` | No | Canonical URL path for SEO |
| `type` | No | SEO type: `website`, `profile`, or `article` |
| `image` | No | Social sharing image path |

Any visible text field can be a plain string or a bilingual object:

```json
"title": "Plain title"
```

```json
"title": {
  "en": "English title",
  "zh": "中文标题"
}
```

## Content Body

The content body supports normal Markdown:

- Headings from `#` to `####`
- Paragraphs
- Ordered and unordered lists
- Blockquotes
- Fenced code blocks
- Inline code
- Bold and italic text
- Links
- Images
- Horizontal rules
- Simple pipe tables
- Code block headers and copy buttons

Headings `h1`, `h2`, and `h3` are scanned by `DocumentTOC`, so the right-side table of contents is generated from the rendered content.

## Code Blocks

Code blocks automatically get a top header and a copy button. The simplest form uses the fence language as the visible type text: write a fence like inline ` ```ts ` and the header will show `ts`.

If the visible label should be more readable, add `label` or `title` after the language:

Use inline form like ` ```ts label="Page entry" ` at the opening fence.

The code language is still `ts`, but the visible code type text becomes `Page entry`. This is useful when the same language appears in different contexts, such as page entry, Vite config, or Markdown source.

## Bilingual Content

Use language blocks when English and Chinese content should be different:

```md
:::lang en

# English Heading

English body.

:::

:::lang zh

# 中文标题

中文正文。

:::
```

Content outside language blocks is shared by both languages:

```md
![Shared image](/assets/example.webp)

:::lang en

English explanation.

:::

:::lang zh

中文说明。

:::
```

This is useful for shared images, code snippets, tables, or separators.

## Parsing A Document

Import a Markdown file as raw text and parse it:

```ts label="Parse document"
import rawDocument from '../content/documents/my-new-document.md?raw'
import { parseMarkdownDocument } from '../data/document.ts'

const documentData = parseMarkdownDocument(rawDocument)
```

`parseMarkdownDocument()` returns:

| Property | Meaning |
| --- | --- |
| `meta` | Normalized meta data from frontmatter |
| `content` | Rendered HTML, string or `{ en, zh }` |
| `rawContent` | Raw Markdown body, string or `{ en, zh }` |
| `seo` | Normalized SEO config |

## Rendering A Document Page

Use `initDocumentPage()` from the decoupled page renderer:

```ts label="Page entry"
import '../style.css'
import '../styles/document.css'

import { initDocumentPage } from '../components/DocumentPage.ts'
import rawDocument from '../content/documents/my-new-document.md?raw'
import { parseMarkdownDocument } from '../data/document.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { registerPageRerender } from '../utils/language.ts'

setupExternalLinkInterceptor()

const documentData = parseMarkdownDocument(rawDocument, {
  seo: {
    canonicalPath: '/my-new-document',
    type: 'article',
  },
})

initDocumentPage(documentData)
registerPageRerender(() => initDocumentPage(documentData))
```

`registerPageRerender()` is important for bilingual documents. It rebuilds the page when the footer language toggle changes, so meta, content, SEO, and TOC all update together.

## Creating A New HTML Document Page

Create a new Markdown file:

```txt label="Markdown file"
src/content/documents/my-new-document.md
```

Create a new page entry:

```txt label="Page entry file"
src/site/pages/my-new-document.ts
```

Use this entry file:

```ts label="Page entry"
import '../style.css'
import '../styles/document.css'

import { initDocumentPage } from '../components/DocumentPage.ts'
import rawDocument from '../content/documents/my-new-document.md?raw'
import { parseMarkdownDocument } from '../data/document.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { registerPageRerender } from '../utils/language.ts'

setupExternalLinkInterceptor()

const documentData = parseMarkdownDocument(rawDocument)

initDocumentPage(documentData)
registerPageRerender(() => initDocumentPage(documentData))
```

Create a matching HTML file:

```html label="HTML shell"
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>My New Document - MengGe_KKD</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/site/pages/my-new-document.ts"></script>
  </body>
</html>
```

Then register the HTML file in `vite.config.ts` under `build.rollupOptions.input`:

```ts label="Vite input"
myNewDocument: resolve(__dirname, 'my-new-document.html')
```

If the page should be included in the sitemap, also add its public route to the sitemap dynamic routes list.

## Custom Meta Rendering

The default meta renderer is enough for most document pages. If a special page needs a custom title area, pass `metaRenderer`:

```ts label="Custom meta renderer"
initDocumentPage(documentData, {
  metaRenderer(meta, data) {
    const section = document.createElement('header')
    section.className = 'doc-meta-section'

    const title = document.createElement('h1')
    title.className = 'doc-title'
    title.textContent = typeof meta.title === 'string' ? meta.title : meta.title.en

    section.appendChild(title)
    return section
  },
})
```

For long-term maintainability, only use custom meta rendering when the page really needs a different layout. Simple title, summary, badges, and custom fields should stay in frontmatter.

## Best Practices

- Keep one document per Markdown file.
- Put document Markdown under `src/content/documents/`.
- Prefer JSON frontmatter for anything bilingual or editor-facing.
- Use `date` for machine-readable values and `dateDisplay` when you need exact visible text.
- Keep headings meaningful, because they become TOC labels.
- Use shared content outside language blocks only when both languages should see the same thing.
- Import `initDocumentPage()` from `src/site/components/DocumentPage.ts`, not from a page entry file.
- Keep page entries small: import Markdown, parse it, render it, register language rerender.

:::

:::lang zh

# 总览

这份文档说明当前文档系统的完整用法。系统现在分成三层：

- `src/data/document.ts`：解析 Markdown 文件，并归一化文档数据。
- `src/site/components/DocumentPage.ts`：把解析后的文档数据渲染成站点页面。
- `src/site/pages/*.ts`：页面入口文件，负责导入某一份 Markdown，并初始化某一个 HTML 页面。

这样拆分的意义是：Markdown 引擎之后可以继续被图床说明、作品说明、私有文档、管理员编辑器复用，而不会和 `document.html` 绑死。

## 文件结构

推荐组织方式：

```txt label="项目结构"
src/
  content/
    documents/
      document-template.md
      my-new-document.md
  data/
    document.ts
  components/
    DocumentPage.ts
    DocumentTOC.ts
  pages/
    document.ts
    my-new-document.ts
document.html
my-new-document.html
vite.config.ts
```

Markdown 源文件放在 `src/content/documents/`。页面入口文件放在 `src/site/pages/`。HTML 文件放在项目根目录或当前多页面结构里，然后在 `vite.config.ts` 注册。

## Markdown 文件结构

每一份文档 Markdown 分成两部分：

```md label="Markdown 结构"
---
{
  "title": {
    "en": "Document Title",
    "zh": "文档标题"
  }
}
---

:::lang en

# English Content

:::

:::lang zh

# 中文正文

:::
```

`---` 之间是 frontmatter，用于控制 meta 信息和 SEO。后面的部分是正文。正文可以是中英文共享内容，也可以通过 `:::lang en` 和 `:::lang zh` 拆成双语内容块。

## Meta Frontmatter

推荐使用 JSON frontmatter，因为它更可预测，也更容易映射到未来的编辑器表单：

```json label="Frontmatter"
{
  "title": {
    "en": "Document Template",
    "zh": "文档模板"
  },
  "summary": {
    "en": "Short description for the page.",
    "zh": "页面的简短描述。"
  },
  "date": "2026-05-15",
  "dateLabel": {
    "en": "Last updated",
    "zh": "最后更新"
  },
  "dateDisplay": {
    "en": "May 15, 2026",
    "zh": "2026 年 5 月 15 日"
  },
  "eyebrow": {
    "en": "Internal Guide",
    "zh": "内部说明"
  },
  "badges": [
    {
      "en": "Markdown",
      "zh": "Markdown"
    }
  ],
  "items": [
    {
      "label": {
        "en": "Status",
        "zh": "状态"
      },
      "value": {
        "en": "Draft",
        "zh": "草稿"
      }
    }
  ],
  "canonicalPath": "/my-new-document",
  "type": "article",
  "image": "/social-preview.webp"
}
```

支持的 meta 字段：

| 字段 | 必填 | 用途 |
| --- | --- | --- |
| `title` | 是 | 页面主标题和 SEO 标题 |
| `summary` | 否 | 简介文案和 SEO 描述 |
| `date` | 否 | 机器可读日期，通常用 ISO 格式 |
| `dateLabel` | 否 | 日期前的标签 |
| `dateDisplay` | 否 | 自定义显示日期文本 |
| `eyebrow` | 否 | 标题上方的小标签 |
| `badges` | 否 | 日期下方的小标签组 |
| `items` | 否 | meta 区域的自定义键值信息 |
| `canonicalPath` | 否 | SEO canonical 路径 |
| `type` | 否 | SEO 类型：`website`、`profile` 或 `article` |
| `image` | 否 | 社交分享图路径 |

所有可见文本都可以是普通字符串，也可以是双语对象：

```json
"title": "Plain title"
```

```json
"title": {
  "en": "English title",
  "zh": "中文标题"
}
```

## Content 正文

正文支持常见 Markdown：

- `#` 到 `####` 标题
- 段落
- 有序和无序列表
- 引用块
- 围栏代码块
- 行内代码
- 加粗和斜体
- 链接
- 图片
- 分割线
- 简单 pipe 表格
- 代码块顶部栏和复制按钮

`h1`、`h2`、`h3` 会被 `DocumentTOC` 扫描，所以右侧目录会根据渲染后的正文自动生成。

## 代码块

代码块会自动获得顶部栏和复制按钮。最简单的写法是直接使用围栏语言作为可见类型文本：例如用行内形式写 ` ```ts `，顶部栏会显示 `ts`。

如果希望显示更易读的文本，可以在语言后面添加 `label` 或 `title`：

可以在开头围栏处使用类似 ` ```ts label="页面入口" ` 的写法。

此时代码语言仍然是 `ts`，但可见的代码类型文本会变成 `页面入口`。这适合区分同一种语言在不同上下文里的用途，比如页面入口、Vite 配置、Markdown 源文件等。

## 双语正文

当中英文正文不同时，使用语言块：

```md
:::lang en

# English Heading

English body.

:::

:::lang zh

# 中文标题

中文正文。

:::
```

语言块外的内容会被中英文共享：

```md
![Shared image](/assets/example.webp)

:::lang en

English explanation.

:::

:::lang zh

中文说明。

:::
```

这适合放共享图片、代码示例、表格或分割线。

## 解析文档

把 Markdown 作为 raw text 导入并解析：

```ts label="解析文档"
import rawDocument from '../content/documents/my-new-document.md?raw'
import { parseMarkdownDocument } from '../data/document.ts'

const documentData = parseMarkdownDocument(rawDocument)
```

`parseMarkdownDocument()` 会返回：

| 属性 | 含义 |
| --- | --- |
| `meta` | 从 frontmatter 归一化后的 meta 数据 |
| `content` | 渲染后的 HTML，可能是字符串或 `{ en, zh }` |
| `rawContent` | 原始 Markdown 正文，可能是字符串或 `{ en, zh }` |
| `seo` | 归一化后的 SEO 配置 |

## 渲染文档页面

使用独立页面渲染器里的 `initDocumentPage()`：

```ts label="页面入口"
import '../style.css'
import '../styles/document.css'

import { initDocumentPage } from '../components/DocumentPage.ts'
import rawDocument from '../content/documents/my-new-document.md?raw'
import { parseMarkdownDocument } from '../data/document.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { registerPageRerender } from '../utils/language.ts'

setupExternalLinkInterceptor()

const documentData = parseMarkdownDocument(rawDocument, {
  seo: {
    canonicalPath: '/my-new-document',
    type: 'article',
  },
})

initDocumentPage(documentData)
registerPageRerender(() => initDocumentPage(documentData))
```

`registerPageRerender()` 对双语文档很重要。它会在页脚语言按钮切换时重建页面，让 meta、正文、SEO 和目录一起更新。

## 创建新的 HTML 文档页面

创建新的 Markdown 文件：

```txt label="Markdown 文件"
src/content/documents/my-new-document.md
```

创建新的页面入口：

```txt label="页面入口文件"
src/site/pages/my-new-document.ts
```

入口文件可以这样写：

```ts label="页面入口"
import '../style.css'
import '../styles/document.css'

import { initDocumentPage } from '../components/DocumentPage.ts'
import rawDocument from '../content/documents/my-new-document.md?raw'
import { parseMarkdownDocument } from '../data/document.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { registerPageRerender } from '../utils/language.ts'

setupExternalLinkInterceptor()

const documentData = parseMarkdownDocument(rawDocument)

initDocumentPage(documentData)
registerPageRerender(() => initDocumentPage(documentData))
```

创建对应 HTML 文件：

```html label="HTML 外壳"
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>My New Document - MengGe_KKD</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/site/pages/my-new-document.ts"></script>
  </body>
</html>
```

然后在 `vite.config.ts` 的 `build.rollupOptions.input` 中注册：

```ts label="Vite input"
myNewDocument: resolve(__dirname, 'my-new-document.html')
```

如果这个页面需要进入 sitemap，也要把公开路由加入 sitemap 的 dynamic routes 列表。

## 自定义 Meta 渲染

默认 meta 渲染器已经能覆盖大多数文档页。如果某个页面需要特殊标题区域，可以传入 `metaRenderer`：

```ts label="自定义 Meta 渲染器"
initDocumentPage(documentData, {
  metaRenderer(meta, data) {
    const section = document.createElement('header')
    section.className = 'doc-meta-section'

    const title = document.createElement('h1')
    title.className = 'doc-title'
    title.textContent = typeof meta.title === 'string' ? meta.title : meta.title.zh

    section.appendChild(title)
    return section
  },
})
```

从长期维护角度看，只有页面真的需要不同布局时才建议自定义 meta 渲染。普通标题、摘要、标签和自定义字段尽量继续放在 frontmatter 里。

## 最佳实践

- 一份 Markdown 对应一份文档。
- 文档 Markdown 放在 `src/content/documents/`。
- 需要双语或未来编辑器表单时，优先使用 JSON frontmatter。
- `date` 用作机器可读值，`dateDisplay` 用作精确显示文本。
- 标题要写清楚，因为它们会变成目录标签。
- 语言块外只放确实需要中英文共享的内容。
- 从 `src/site/components/DocumentPage.ts` 引入 `initDocumentPage()`，不要从页面入口文件引入。
- 页面入口保持小而清晰：导入 Markdown、解析、渲染、注册语言重渲染。

:::
