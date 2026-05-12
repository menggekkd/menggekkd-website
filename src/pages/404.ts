/**
 * 404 Not Found page – reactive language handling.
 */
import '../style.css'
import '../styles/standalone.css'

import { getLang } from '../data/i18n.ts'
import { registerPageRerender } from '../utils/language.ts'
import sorryIcon from '../assets/icons/ui/Icon_mengmoji-sorry.webp'
import { updateSEO } from '../utils/seo.ts'

function renderPage(): void {
  const lang = getLang()
  const app = document.getElementById('app')!
  app.innerHTML = ''
  app.className = 'standalone-page'

  const card = document.createElement('div')
  card.className = 'standalone-card'

  const icon = document.createElement('img')
  icon.className = 'standalone-icon'
  icon.src = sorryIcon
  icon.alt = '404'

  const title = document.createElement('h1')
  title.className = 'standalone-title'
  title.textContent = '404 Not Found'

  const desc = document.createElement('p')
  desc.className = 'standalone-desc'
  desc.textContent = lang === 'zh'
    ? '抱歉，您访问的页面不存在或已被移除。'
    : 'Sorry, the page you are looking for does not exist or has been moved.'

  const countdownEl = document.createElement('div')
  countdownEl.className = 'standalone-countdown'

  const actions = document.createElement('div')
  actions.className = 'standalone-actions'

  const btnHome = document.createElement('a')
  btnHome.className = 'standalone-btn standalone-btn-primary'
  btnHome.href = '/'
  btnHome.innerHTML = `<i class="fa-solid fa-house" aria-hidden="true"></i> ${lang === 'zh' ? '返回主页' : 'Return Home'}`

  actions.appendChild(btnHome)
  card.append(icon, title, desc, countdownEl, actions)
  app.appendChild(card)

  // Countdown logic
  let seconds = 5
  const updateCountdown = () => {
    countdownEl.textContent = lang === 'zh'
      ? `${seconds} 秒后自动返回主页`
      : `Redirecting in ${seconds}s`
  }
  updateCountdown()
  const interval = setInterval(() => {
    seconds--
    if (seconds <= 0) {
      clearInterval(interval)
      window.location.href = '/'
    } else {
      updateCountdown()
    }
  }, 1000)

  updateSEO({
    title: '404 Not Found',
    description: lang === 'zh' ? '页面未找到。' : 'Page not found.',
    canonicalPath: '/404.html'
  })
}

renderPage()
registerPageRerender(renderPage)
