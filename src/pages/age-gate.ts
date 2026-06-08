/**
 * Age Gate page – reactive language handling.
 */
import '../style.css'
import '../styles/standalone.css'

import { getLang } from '../data/i18n.ts'
import { registerPageRerender } from '../utils/language.ts'
import thinkingIcon from '../assets/icons/ui/Icon_mengmoji-thinking.webp'
import susIcon from '../assets/icons/ui/Icon-mengmoji-sus.webp'
import { updateSEO } from '../utils/seo.ts'
import { getSafeNavigationUrl, isSameSiteNavigationUrl } from '../utils/safeUrl.ts'

function renderPage(): void {
  const lang = getLang()
  const app = document.getElementById('app')!
  app.innerHTML = ''
  app.className = 'standalone-page'

  // Extract target URL
  const urlParams = new URLSearchParams(window.location.search)
  const targetURL = urlParams.get('target') || '/'
  const safeTargetURL = isSameSiteNavigationUrl(targetURL)
    ? getSafeNavigationUrl(targetURL) || '/'
    : '/'

  // Check if already verified
  if (sessionStorage.getItem('ageVerified') === 'true') {
    window.location.href = safeTargetURL
    return
  }

  const card = document.createElement('div')
  card.className = 'standalone-card'

  const icon = document.createElement('img') as HTMLImageElement
  icon.className = 'standalone-icon'
  icon.src = thinkingIcon
  icon.alt = 'Age Verification'

  const title = document.createElement('h1')
  title.className = 'standalone-title'
  title.textContent = lang === 'zh' ? '年龄验证' : 'Age Verification'

  const desc = document.createElement('p')
  desc.className = 'standalone-desc'
  desc.textContent = lang === 'zh'
    ? '此页面包含限制级内容。请确认您已满 18 周岁。'
    : 'This page contains mature content. Please confirm you are 18 or older.'

  const form = document.createElement('form')
  form.className = 'age-gate-form'

  const inputsWrapper = document.createElement('div')
  inputsWrapper.className = 'age-gate-inputs'

  const yearSelect = document.createElement('select')
  yearSelect.className = 'age-gate-select'
  const currentYear = new Date().getFullYear()
  for (let i = currentYear; i >= currentYear - 100; i--) {
    const opt = document.createElement('option')
    opt.value = String(i)
    opt.textContent = String(i)
    yearSelect.appendChild(opt)
  }
  yearSelect.value = String(currentYear)

  const monthSelect = document.createElement('select')
  monthSelect.className = 'age-gate-select'
  for (let i = 1; i <= 12; i++) {
    const opt = document.createElement('option')
    opt.value = String(i)
    opt.textContent = String(i).padStart(2, '0')
    monthSelect.appendChild(opt)
  }

  const daySelect = document.createElement('select')
  daySelect.className = 'age-gate-select'
  for (let i = 1; i <= 31; i++) {
    const opt = document.createElement('option')
    opt.value = String(i)
    opt.textContent = String(i).padStart(2, '0')
    daySelect.appendChild(opt)
  }

  inputsWrapper.append(yearSelect, monthSelect, daySelect)

  const actions = document.createElement('div')
  actions.className = 'standalone-actions'

  const btnSubmit = document.createElement('button')
  btnSubmit.type = 'submit'
  btnSubmit.className = 'standalone-btn standalone-btn-primary'
  btnSubmit.textContent = lang === 'zh' ? '确认进入' : 'Enter'

  actions.appendChild(btnSubmit)
  form.append(inputsWrapper, actions)

  card.append(icon, title, desc, form)
  app.appendChild(card)

  // Submit logic
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const year = parseInt(yearSelect.value, 10)
    const month = parseInt(monthSelect.value, 10) - 1
    const day = parseInt(daySelect.value, 10)
    const birthDate = new Date(year, month, day)
    const today = new Date()
    let age = today.getFullYear() - birthDate.getFullYear()
    const m = today.getMonth() - birthDate.getMonth()
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }
    if (age >= 18) {
      sessionStorage.setItem('ageVerified', 'true')
      window.location.href = safeTargetURL
    } else {
      showDenial()
    }
  })

  // Denial UI (replaces form)
  function showDenial() {
    form.style.display = 'none'
    document.body.classList.add('standalone-theme-danger')
    ;(icon as HTMLImageElement).src = susIcon
    ;(icon as HTMLImageElement).alt = 'Access Denied'
    title.textContent = lang === 'zh' ? '访问受限' : 'Access Denied'
    desc.textContent = lang === 'zh'
      ? '抱歉，您未达到访问此内容所需的年龄要求。'
      : 'Sorry, you do not meet the age requirement to access this content.'
    const countdownEl = document.createElement('div')
    countdownEl.className = 'standalone-countdown'
    const denialActions = document.createElement('div')
    denialActions.className = 'standalone-actions'
    const btnHome = document.createElement('a')
    btnHome.className = 'standalone-btn standalone-btn-secondary'
    btnHome.href = '/'
    btnHome.innerHTML = `<i class="fa-solid fa-house" aria-hidden="true"></i> ${lang === 'zh' ? '返回主页' : 'Return Home'}`
    denialActions.appendChild(btnHome)
    card.append(countdownEl, denialActions)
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
  }

  updateSEO({
    title: lang === 'zh' ? '年龄验证' : 'Age Verification',
    description: lang === 'zh' ? '年龄验证页面。' : 'Age verification required.',
    canonicalPath: '/age-gate.html'
  })
}

renderPage()
registerPageRerender(renderPage)
