import { chromium } from 'playwright'

const SITE_URL = normalizeBaseUrl(process.env.SITE_URL || 'http://127.0.0.1:5174')
const WORKER_URL = normalizeBaseUrl(process.env.WORKER_URL || 'http://127.0.0.1:8787')

const siteChecks = [
  { label: 'home page', path: '/' },
  { label: 'portfolio page', path: '/portfolio' },
  { label: 'illustrations page', path: '/works/illustrations' },
  { label: 'docs route', path: '/docs/' },
]

let browser

try {
  browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()

  for (const check of siteChecks) {
    await checkSitePage(page, check)
  }

  await checkAdminLogin(page)
  await checkWorkerApi()

  console.log('Local smoke passed')
} catch (error) {
  const message = error instanceof Error ? error.message : String(error)
  console.error(`Local smoke failed: ${message}`)
  process.exitCode = 1
} finally {
  await browser?.close()
}

function normalizeBaseUrl(value) {
  return value.endsWith('/') ? value.slice(0, -1) : value
}

function siteUrl(path) {
  return new URL(path, `${SITE_URL}/`).href
}

function workerUrl(path) {
  return new URL(path, `${WORKER_URL}/`).href
}

async function checkSitePage(page, { label, path }) {
  const url = siteUrl(path)
  console.log(`Checking ${label}: ${url}`)

  let response
  try {
    response = await page.goto(url, { waitUntil: 'domcontentloaded' })
  } catch (error) {
    throw new Error(`${label} could not load at ${url}. Start the site with npm run live:site. ${formatCause(error)}`)
  }

  assertResponseOk(response, label, url)
}

async function checkAdminLogin(page) {
  const url = siteUrl('/admin/')
  console.log(`Checking admin login: ${url}`)

  let response
  try {
    response = await page.goto(url, { waitUntil: 'domcontentloaded' })
  } catch (error) {
    throw new Error(`admin login could not load at ${url}. Start the site with npm run live:site. ${formatCause(error)}`)
  }

  assertResponseOk(response, 'admin login', url)

  await page.waitForFunction(
    () => /Local Dev Access|Sign In|Password|Admin|Dashboard/.test(document.body.innerText),
    undefined,
    { timeout: 5000 },
  ).catch(error => {
    throw new Error(`admin login loaded, but expected login text did not appear before timeout. ${formatCause(error)}`)
  })

  const bodyText = await page.locator('body').innerText()
  if (!/Local Dev Access|Sign In|Password|Admin|Dashboard/.test(bodyText)) {
    throw new Error('admin login loaded, but expected login text was not found')
  }

  const devButton = page.getByRole('button', { name: /Local Dev Access/ })
  if (await devButton.count() === 0) {
    throw new Error('admin login loaded, but Local Dev Access was not available on the local site')
  }

  await devButton.click()
  await page.waitForFunction(
    () => /Dashboard|Admin Panel/.test(document.body.innerText),
    undefined,
    { timeout: 5000 },
  ).catch(error => {
    throw new Error(`Local Dev Access was clicked, but dashboard text did not appear before timeout. ${formatCause(error)}`)
  })
}

async function checkWorkerApi() {
  const url = workerUrl('/api/content')
  console.log(`Checking Worker API: ${url}`)

  let response
  try {
    response = await fetch(url, {
      headers: {
        Origin: SITE_URL,
      },
    })
  } catch (error) {
    throw new Error(`Worker API could not load at ${url}. Start the Worker with npm run live:worker. ${formatCause(error)}`)
  }

  if (response.status >= 500) {
    throw new Error(`Worker API returned ${response.status} at ${url}`)
  }

  if (response.status === 404) {
    throw new Error(`Worker API route was not found at ${url}`)
  }

  const data = await response.json().catch(error => {
    throw new Error(`Worker API did not return JSON at ${url}. ${formatCause(error)}`)
  })

  if (!Array.isArray(data)) {
    throw new Error('Worker API /api/content returned JSON, but it was not the expected array')
  }
}

function assertResponseOk(response, label, url) {
  if (!response) {
    throw new Error(`${label} did not return a browser response at ${url}`)
  }

  if (response.status() >= 400) {
    throw new Error(`${label} returned ${response.status()} at ${url}`)
  }
}

function formatCause(error) {
  return error instanceof Error ? error.message : String(error)
}
