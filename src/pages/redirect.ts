/**
 * Redirect page – reactive language handling.
 */
import '../style.css'
import '../styles/standalone.css'

import { getLang } from '../data/i18n.ts'
import { registerPageRerender } from '../utils/language.ts'
import thinkingIcon from '../assets/icons/ui/Icon_mengmoji-thinking.webp'
import { updateSEO } from '../utils/seo.ts'
import { getSafeNavigationUrl } from '../utils/safeUrl.ts'

function renderPage(): void {
  const lang = getLang()
  const app = document.getElementById('app')!
  app.innerHTML = ''
  app.className = 'standalone-page'

  const urlParams = new URLSearchParams(window.location.search)
  const targetURL = urlParams.get('target') || ''
  const safeTargetURL = getSafeNavigationUrl(targetURL)

  const card = document.createElement('div')
  card.className = 'standalone-card'

  const icon = document.createElement('img')
  icon.className = 'standalone-icon'
  icon.src = thinkingIcon
  icon.alt = 'Warning'

  const title = document.createElement('h1')
  title.className = 'standalone-title'
  title.textContent = lang === 'zh' ? '注意' : 'WARNING'

  const desc = document.createElement('p')
  desc.className = 'standalone-desc'
  if (targetURL) {
    desc.append(
      lang === 'zh'
        ? '您正要离开萌哥的网站！该链接由第三方提供：'
        : 'You are about to leave MengGe\'s website! This link is provided by a third party:',
      document.createElement('br'),
      document.createElement('br'),
    )
    const targetText = document.createElement('strong')
    targetText.style.wordBreak = 'break-all'
    targetText.style.color = 'var(--color-text-primary)'
    targetText.textContent = safeTargetURL || targetURL
    desc.append(
      targetText,
      document.createElement('br'),
      document.createElement('br'),
      lang === 'zh'
        ? '切勿在不受信任的网站上输入任何您的个人敏感信息！'
        : 'Never enter any sensitive personal information on untrusted websites!',
    )
  } else {
    desc.textContent = lang === 'zh' ? '未提供目标链接。' : 'No target URL provided.'
  }

  const actions = document.createElement('div')
  actions.className = 'standalone-actions'

  const btnYes = document.createElement('button')
  btnYes.className = 'standalone-btn standalone-btn-primary'
  btnYes.innerHTML = `<i class="fa-solid fa-check" aria-hidden="true"></i> ${lang === 'zh' ? '让我访问！' : 'Continue!'}`
  btnYes.addEventListener('click', () => {
    window.location.href = safeTargetURL || '/'
  })

  const btnNo = document.createElement('button')
  btnNo.className = 'standalone-btn standalone-btn-secondary'
  btnNo.innerHTML = `<i class="fa-solid fa-xmark" aria-hidden="true"></i> ${lang === 'zh' ? '算了，返回' : 'Nah, go back'}`
  btnNo.addEventListener('click', () => {
    window.location.href = '/'
  })

  if (safeTargetURL) {
    actions.append(btnNo, btnYes)
  } else {
    actions.appendChild(btnNo)
  }

  card.append(icon, title, desc, actions)
  app.appendChild(card)

  updateSEO({
    title: lang === 'zh' ? '页面重定向' : 'Redirect',
    description: lang === 'zh' ? '正在前往外部链接...' : 'Redirecting to external link...',
    canonicalPath: '/redirect.html'
  })
}

renderPage()
registerPageRerender(renderPage)
