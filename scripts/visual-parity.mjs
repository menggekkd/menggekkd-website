#!/usr/bin/env node
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFile, mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { PNG } from 'pngjs'

const mode = process.argv[2]
const allowedModes = new Set(['baseline', 'compare'])
if (!allowedModes.has(mode)) {
  console.error('Usage: npm run visual:baseline | npm run visual:compare')
  process.exit(1)
}

const root = resolve(new URL('..', import.meta.url).pathname)
const artifactRoot = join(root, 'test-artifacts', 'visual')
const baselineDir = join(artifactRoot, 'baseline')
const currentDir = join(artifactRoot, 'current')
const diffDir = join(artifactRoot, 'diff')
const reportPath = join(artifactRoot, 'report.json')
const maxMismatchedPixels = 100

const viewports = [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'mobile', width: 390, height: 844 },
]

const documents = [
  makeDoc('welcome-guide', 'docs', 'Welcome Guide', '入門指南', ['root-guides'], '2026-06-08T00:00:00.000Z'),
  makeDoc('release-notes', 'docs', 'Release Notes', '版本記錄', ['root-guides'], '2026-06-07T00:00:00.000Z'),
  makeDoc('visual-lab', 'lab', 'Visual Lab', '視覺實驗室', [], '2026-06-06T00:00:00.000Z'),
  makeDoc('private-draft', 'docs', 'Private Draft', '私密草稿', [], '2026-06-05T00:00:00.000Z', 'private'),
]

const docFolders = [
  { id: 'root-guides', section: 'docs', name: 'Guides', parentId: null, createdAt: '2026-06-08T00:00:00.000Z' },
  { id: 'root-reference', section: 'docs', name: 'Reference', parentId: null, createdAt: '2026-06-08T00:00:00.000Z' },
]

const imageFolders = [
  { id: 'folder-illustrations', name: 'Illustrations', parentId: null, createdAt: '2026-06-08T00:00:00.000Z' },
  { id: 'folder-models', name: '3D Models', parentId: null, createdAt: '2026-06-08T00:00:00.000Z' },
]

const images = [
  {
    id: 'img-warmth',
    filename: 'WarmthFromMiku.webp',
    url: '/artworks/illustrations/WarmthFromMiku.webp',
    size: 198000,
    width: 1200,
    height: 1697,
    aspectRatio: 0.707,
    folders: ['Illustrations'],
    tags: ['baseline', 'illustration'],
    altEn: 'Warmth From Miku',
    altZh: '來自 Miku 的溫暖',
    descEn: '',
    descZh: '',
    uploadedAt: '2026-06-08T00:00:00.000Z',
    updatedAt: '2026-06-08T00:00:00.000Z',
  },
  {
    id: 'img-robot',
    filename: 'Robot.webp',
    url: '/artworks/3dworks/Robot.webp',
    size: 240000,
    width: 1600,
    height: 900,
    aspectRatio: 1.778,
    folders: ['3D Models'],
    tags: ['baseline', '3d'],
    altEn: 'Robot',
    altZh: '機器人',
    descEn: '',
    descZh: '',
    uploadedAt: '2026-06-07T00:00:00.000Z',
    updatedAt: '2026-06-07T00:00:00.000Z',
  },
]

const artworks = [
  {
    id: 'aw-baseline-1',
    url: '/artworks/illustrations/WarmthFromMiku.webp',
    thumbnail: '/artworks/illustrations/WarmthFromMiku.webp',
    title: { en: 'Warmth From Miku', zh: '來自 Miku 的溫暖' },
    description: { en: 'Baseline artwork item.', zh: '基線作品。' },
    date: '2026-06-08',
    category: 'illustrations',
    aspectRatio: 0.707,
    featured: true,
    tags: ['baseline'],
  },
]

const embeds = [
  {
    id: 'em-baseline-1',
    type: 'youtube',
    iframeUrl: 'https://www.youtube.com/embed/aQeS11u-OvQ',
    title: { en: 'Baseline Embed', zh: '基線嵌入' },
    description: { en: 'Stable visual mock.', zh: '穩定視覺資料。' },
    aspectRatio: 16 / 9,
  },
]

const workProcesses = [
  {
    id: 'wp-baseline-1',
    title: { en: 'Baseline Process', zh: '基線流程' },
    description: { en: 'Stable work process mock.', zh: '穩定流程資料。' },
    date: '2026-06-08',
    category: '3d',
    tags: ['baseline'],
    layers: [
      { imageUrl: '/artworks/3dworks/before-and-after_rendering/solid/BMO_Solid.webp', label: { en: 'Solid', zh: '實體' }, zIndex: 1 },
      { imageUrl: '/artworks/3dworks/before-and-after_rendering/rendered/BMO_Rendered.webp', label: { en: 'Rendered', zh: '渲染' }, zIndex: 2 },
    ],
  },
]

const targets = [
  {
    id: 'public-home',
    app: 'public',
    path: '/',
    fullPage: false,
    waitFor: '.home-hero',
  },
  {
    id: 'public-portfolio',
    app: 'public',
    path: '/portfolio.html',
    fullPage: false,
    waitFor: '.portfolio-container .masonry-grid',
  },
  {
    id: 'public-illustrations',
    app: 'public',
    path: '/works/illustrations.html',
    fullPage: false,
    waitFor: '.works-container .masonry-grid',
  },
  {
    id: 'public-3d',
    app: 'public',
    path: '/works/3d.html',
    fullPage: false,
    waitFor: '.works-process-grid',
  },
  {
    id: 'public-videos',
    app: 'public',
    path: '/works/videos.html',
    fullPage: false,
    waitFor: '.embeds-grid',
  },
  {
    id: 'admin-login',
    app: 'admin',
    path: '/',
    state: 'logged-out',
    waitFor: '.admin-login-card',
  },
  {
    id: 'admin-dashboard',
    app: 'admin',
    path: '/',
    state: 'logged-in',
    waitFor: '.admin-content',
  },
  {
    id: 'admin-documents',
    app: 'admin',
    path: '/',
    state: 'logged-in',
    action: async page => navigateAdmin(page, 'documents'),
    waitFor: '#dm-list-container',
  },
  {
    id: 'admin-images',
    app: 'admin',
    path: '/',
    state: 'logged-in',
    action: async page => navigateAdmin(page, 'images'),
    waitFor: '#im-grid-container',
  },
  {
    id: 'docs-home',
    app: 'docs',
    path: '/',
    waitFor: '.dp-portal-grid',
  },
  {
    id: 'docs-section',
    app: 'docs',
    path: '/docs',
    waitFor: '.dp-docs-layout',
  },
  {
    id: 'docs-article',
    app: 'docs',
    path: '/docs/welcome-guide',
    waitFor: '#app.doc-page .doc-main',
  },
]

const mimeTypes = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.ico', 'image/x-icon'],
  ['.woff', 'font/woff'],
  ['.woff2', 'font/woff2'],
  ['.ttf', 'font/ttf'],
])

async function main() {
  await buildApps()

  const publicServer = await serve(join(root, 'dist'), 4629)
  const adminServer = await serve(join(root, 'dist-admin'), 4630)
  const docsServer = await serve(join(root, 'dist-docs'), 4631)
  const browser = await chromium.launch({ headless: true })

  try {
    const outputDir = mode === 'baseline' ? baselineDir : currentDir
    await rm(outputDir, { recursive: true, force: true })
    await mkdir(outputDir, { recursive: true })
    if (mode === 'compare') await rm(diffDir, { recursive: true, force: true })

    const results = []
    for (const target of targets) {
      for (const viewport of viewports) {
        const result = await captureTarget(browser, target, viewport, outputDir)
        results.push(result)
      }
    }

    if (mode === 'compare') {
      const report = await compareResults(results)
      await writeFile(reportPath, JSON.stringify(report, null, 2))
      printCompareSummary(report)
    } else {
      await writeFile(reportPath, JSON.stringify({ mode, createdAt: new Date().toISOString(), results }, null, 2))
      console.log(`Visual baseline captured: ${baselineDir}`)
    }
  } finally {
    await browser.close()
    await publicServer.close()
    await adminServer.close()
    await docsServer.close()
  }
}

async function buildApps() {
  await run('npx', ['tsc', '--noEmit'])
  await run('npx', ['vite', 'build', '--base', '/'])
  await run('npx', ['vite', 'build', '--config', 'vite.admin.config.ts', '--base', '/'])
  await rename(join(root, 'dist-admin', 'admin.html'), join(root, 'dist-admin', 'index.html'))
  await run('npm', ['run', 'build:docs'])
}

function run(command, args) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { cwd: root, stdio: 'inherit' })
    child.on('error', reject)
    child.on('exit', code => {
      if (code === 0) resolvePromise()
      else reject(new Error(`${command} ${args.join(' ')} exited with ${code}`))
    })
  })
}

async function serve(directory, port) {
  const server = createServer(async (req, res) => {
    try {
      const requestUrl = new URL(req.url || '/', `http://127.0.0.1:${port}`)
      const filePath = await resolveStaticPath(directory, requestUrl.pathname)
      const ext = extname(filePath)
      res.setHeader('Content-Type', mimeTypes.get(ext) || 'application/octet-stream')
      res.setHeader('Cache-Control', 'no-store')
      if (ext === '.html') {
        const html = await readFile(filePath, 'utf8')
        res.end(html.replace(/<base href="[^"]*" \/>/, '<base href="/" />'))
        return
      }
      createReadStream(filePath).pipe(res)
    } catch {
      res.statusCode = 404
      res.end('Not found')
    }
  })
  await new Promise(resolvePromise => server.listen(port, '127.0.0.1', resolvePromise))
  return {
    close: () => new Promise(resolvePromise => server.close(resolvePromise)),
  }
}

async function resolveStaticPath(directory, pathname) {
  const cleanPath = decodeURIComponent(pathname).replace(/^\/+/, '')
  const direct = join(directory, cleanPath || 'index.html')
  if (await exists(direct)) return direct
  const nestedIndex = join(directory, cleanPath, 'index.html')
  if (await exists(nestedIndex)) return nestedIndex
  return join(directory, 'index.html')
}

async function exists(path) {
  try {
    await readFile(path)
    return true
  } catch {
    return false
  }
}

async function captureTarget(browser, target, viewport, outputDir) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    locale: 'en-US',
  })
  const page = await context.newPage()
  await installMockApi(page)
  await prepareState(page, target)

  const baseUrl = {
    admin: 'http://127.0.0.1:4630',
    docs: 'http://127.0.0.1:4631',
    public: 'http://127.0.0.1:4629',
  }[target.app]
  const url = `${baseUrl}${target.path}`
  const filename = `${target.id}-${viewport.name}.png`
  const outputPath = join(outputDir, filename)

  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await freezeVisualMotion(page)
  if (target.action) await target.action(page)
  await page.waitForSelector(target.waitFor, { state: 'visible', timeout: 10000 })
  await settlePage(page)
  await page.screenshot({ path: outputPath, fullPage: target.fullPage !== false, animations: 'disabled' })
  await context.close()

  return {
    id: target.id,
    viewport: viewport.name,
    path: outputPath,
    hash: await sha256(outputPath),
  }
}

async function installMockApi(page) {
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (isEmbedFrameUrl(url)) {
      return route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
        body: '<!doctype html><html><body style="margin:0;background:#111;color:#fff;font:16px sans-serif;display:grid;place-items:center;height:100vh">Visual fixture</body></html>',
      })
    }
    if (!isApiUrl(url)) return route.continue()
    const response = apiResponse(url, route.request().method())
    const origin = route.request().headers().origin || ''
    return route.fulfill({
      status: response.status || 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      },
      body: JSON.stringify(response.body),
    })
  })
}

function isEmbedFrameUrl(url) {
  return (
    url.hostname.includes('youtube.com') ||
    url.hostname.includes('youtube-nocookie.com') ||
    url.hostname.includes('player.bilibili.com') ||
    url.hostname.includes('sketchfab.com')
  )
}

function isApiUrl(url) {
  return (
    (url.hostname === 'api.menggekkd.me' || url.hostname === 'localhost' || url.hostname === '127.0.0.1') &&
    url.pathname.startsWith('/api/')
  )
}

function apiResponse(url, method) {
  if (method === 'OPTIONS') return { body: {} }
  if (url.pathname === '/api/artworks') return { body: artworks }
  if (url.pathname === '/api/embeds') return { body: embeds }
  if (url.pathname === '/api/work-processes') return { body: workProcesses }
  if (url.pathname === '/api/documents') {
    const visibility = url.searchParams.get('visibility')
    const section = url.searchParams.get('section')
    let rows = visibility ? documents.filter(doc => doc.visibility === visibility) : documents
    if (section) rows = rows.filter(doc => doc.section === section)
    return { body: rows }
  }
  if (url.pathname.startsWith('/api/documents/')) {
    const parts = url.pathname.split('/').filter(Boolean)
    const slug = parts[2]
    const doc = documents.find(item => item.slug === slug)
    return doc ? { body: doc } : { status: 404, body: { error: 'Document not found' } }
  }
  if (url.pathname === '/api/doc-folders') {
    const section = url.searchParams.get('section')
    return { body: section ? docFolders.filter(folder => folder.section === section) : docFolders }
  }
  if (url.pathname === '/api/images') return { body: images }
  if (url.pathname === '/api/image-folders') return { body: imageFolders }
  if (url.pathname === '/api/stats') {
    return {
      body: {
        imageCount: images.length,
        contentCount: documents.length,
        assetCount: 0,
        totalStorageBytes: images.reduce((total, image) => total + image.size, 0),
      },
    }
  }
  return { body: [] }
}

async function prepareState(page, target) {
  if (target.app !== 'admin') return
  await page.addInitScript(state => {
    window.localStorage.clear()
    if (state === 'logged-in') {
      window.localStorage.setItem('admin_auth_token', 'visual-baseline-token')
    }
  }, target.state)
}

async function navigateAdmin(page, id) {
  await page.waitForSelector('.admin-nav-item', { state: 'attached', timeout: 10000 })
  await page.evaluate(navId => {
    const labels = {
      documents: 'Document Pages',
      images: 'Image Hosting',
    }
    const label = labels[navId] || navId
    const navItems = [...document.querySelectorAll('.admin-nav-item')]
    const button = navItems.find(item => item.textContent?.includes(label))
    if (!button) throw new Error(`Admin nav not found: ${label}`)
    button.click()
  }, id)
}

async function settlePage(page) {
  await page.evaluate(() => document.fonts?.ready)
  await waitForImages(page)
  await page.waitForTimeout(250)
}

async function freezeVisualMotion(page) {
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
        caret-color: transparent !important;
        scroll-behavior: auto !important;
      }
    `,
  })
}

async function waitForImages(page) {
  await page.evaluate(async () => {
    const images = Array.from(document.images)
    images.forEach(image => {
      image.loading = 'eager'
    })

    await Promise.all(images.map(image => new Promise(resolve => {
      if (image.complete) {
        resolve()
        return
      }

      const timeout = window.setTimeout(resolve, 5000)
      const done = () => {
        window.clearTimeout(timeout)
        resolve()
      }
      image.addEventListener('load', done, { once: true })
      image.addEventListener('error', done, { once: true })
    }).then(async () => {
      if (image.decode) await image.decode().catch(() => undefined)
    })))

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
  })
  await page.mouse.move(0, 0)
}

async function compareResults(results) {
  await mkdir(diffDir, { recursive: true })
  const report = {
    mode,
    createdAt: new Date().toISOString(),
    threshold: { mismatchedPixels: maxMismatchedPixels },
    results: [],
  }

  for (const result of results) {
    const name = `${result.id}-${result.viewport}.png`
    const baselinePath = join(baselineDir, name)
    const currentPath = join(currentDir, name)
    const baselineHash = await sha256(baselinePath).catch(() => null)
    const currentHash = await sha256(currentPath).catch(() => null)
    const entry = {
      id: result.id,
      viewport: result.viewport,
      baseline: baselinePath,
      current: currentPath,
      diff: null,
      passed: baselineHash === currentHash,
      baselineHash,
      currentHash,
      note: baselineHash ? '' : 'Missing baseline image',
    }

    if (!entry.passed && baselineHash && currentHash) {
      const diffPath = join(diffDir, name)
      entry.diff = diffPath
      const diff = await writePixelDiff(baselinePath, currentPath, diffPath)
      entry.mismatchedPixels = diff.mismatchedPixels
      entry.totalPixels = diff.totalPixels
      entry.passed = diff.sameDimensions && diff.mismatchedPixels <= maxMismatchedPixels
      entry.note = diff.sameDimensions
        ? `${diff.mismatchedPixels}/${diff.totalPixels} pixels changed`
        : `Image dimensions changed from ${diff.baselineWidth}x${diff.baselineHeight} to ${diff.currentWidth}x${diff.currentHeight}`
    }

    report.results.push(entry)
  }

  report.passed = report.results.every(item => item.passed)
  return report
}

async function writePixelDiff(baselinePath, currentPath, diffPath) {
  const baseline = PNG.sync.read(await readFile(baselinePath))
  const current = PNG.sync.read(await readFile(currentPath))
  const width = Math.max(baseline.width, current.width)
  const height = Math.max(baseline.height, current.height)
  const diff = new PNG({ width, height })
  let mismatchedPixels = 0

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const out = (width * y + x) << 2
      const b = readPixel(baseline, x, y)
      const c = readPixel(current, x, y)
      const changed = b.r !== c.r || b.g !== c.g || b.b !== c.b || b.a !== c.a
      if (changed) mismatchedPixels++
      diff.data[out] = changed ? 255 : Math.round(c.r * 0.25)
      diff.data[out + 1] = changed ? 0 : Math.round(c.g * 0.25)
      diff.data[out + 2] = changed ? 128 : Math.round(c.b * 0.25)
      diff.data[out + 3] = 255
    }
  }

  await writeFile(diffPath, PNG.sync.write(diff))
  return {
    mismatchedPixels,
    totalPixels: width * height,
    sameDimensions: baseline.width === current.width && baseline.height === current.height,
    baselineWidth: baseline.width,
    baselineHeight: baseline.height,
    currentWidth: current.width,
    currentHeight: current.height,
  }
}

function readPixel(image, x, y) {
  if (x >= image.width || y >= image.height) return { r: 255, g: 255, b: 255, a: 0 }
  const index = (image.width * y + x) << 2
  return {
    r: image.data[index],
    g: image.data[index + 1],
    b: image.data[index + 2],
    a: image.data[index + 3],
  }
}

function printCompareSummary(report) {
  const failed = report.results.filter(item => !item.passed)
  if (failed.length === 0) {
    console.log(`Visual parity passed: ${report.results.length} screenshots match.`)
    return
  }
  console.error(`Visual parity failed: ${failed.length}/${report.results.length} screenshots changed.`)
  console.error(`Report: ${reportPath}`)
  for (const item of failed) {
    console.error(`- ${item.id} (${item.viewport}): ${item.note}`)
  }
  process.exit(1)
}

async function sha256(path) {
  const data = await readFile(path)
  return createHash('sha256').update(data).digest('hex')
}

function makeDoc(slug, section, titleEn, titleZh, folders, updatedAt, visibility = 'public') {
  return {
    slug,
    meta: {
      title: { en: titleEn, zh: titleZh },
      summary: {
        en: 'Stable mock content for React migration visual parity.',
        zh: '用於 React 遷移視覺比對的穩定資料。',
      },
      date: updatedAt.slice(0, 10),
      dateLabel: { en: 'Updated', zh: '更新' },
      dateDisplay: { en: updatedAt.slice(0, 10), zh: updatedAt.slice(0, 10) },
      eyebrow: { en: 'Baseline', zh: '基線' },
      badges: ['Baseline'],
      items: [],
    },
    rawContent: {
      en: `# ${titleEn}\n\nThis page is part of the stable visual baseline.\n\n## Details\n\n- Route: ${section}/${slug}\n- Purpose: React migration parity`,
      zh: `# ${titleZh}\n\n這一頁是穩定視覺基線的一部分。\n\n## 詳情\n\n- 路由：${section}/${slug}\n- 用途：React migration parity`,
    },
    section,
    visibility,
    folders,
    seo: {
      enabled: true,
      title: { en: titleEn, zh: titleZh },
      description: {
        en: 'Stable mock content for React migration visual parity.',
        zh: '用於 React 遷移視覺比對的穩定資料。',
      },
    },
    createdAt: updatedAt,
    updatedAt,
  }
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
