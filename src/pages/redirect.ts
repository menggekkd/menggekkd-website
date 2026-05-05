import '../style.css'
import '../styles/standalone.css'

import { currentLang } from '../data/i18n.ts'
import thinkingIcon from '../assets/icons/ui/Icon_mengmoji-thinking.webp'

const lang = currentLang
const app = document.getElementById('app')!

// Extract target URL
const urlParams = new URLSearchParams(window.location.search)
const targetURL = urlParams.get('target')

const card = document.createElement('div')
card.className = 'standalone-card'

const icon = document.createElement('img')
icon.className = 'standalone-icon'
icon.src = thinkingIcon
icon.alt = 'Warning'

const title = document.createElement('h1')
title.className = 'standalone-title'
title.textContent = 'WARNING'

const desc = document.createElement('p')
desc.className = 'standalone-desc'

if (targetURL) {
  desc.innerHTML = lang === 'zh'
    ? `您即将离开本站，前往：<br><br><strong style="word-break: break-all; color: var(--color-text-primary);">${targetURL}</strong><br><br>该链接由第三方提供，请注意账号与财产安全。是否继续？`
    : `You are about to leave this site and visit:<br><br><strong style="word-break: break-all; color: var(--color-text-primary);">${targetURL}</strong><br><br>This is an external link. Are you sure you want to continue?`
} else {
  desc.textContent = lang === 'zh'
    ? '未提供目标链接。'
    : 'No target URL provided.'
}

const actions = document.createElement('div')
actions.className = 'standalone-actions'

const btnYes = document.createElement('button')
btnYes.className = 'standalone-btn standalone-btn-primary'
btnYes.innerHTML = `<i class="fa-solid fa-check"></i> ${lang === 'zh' ? '是的，继续' : 'Yes, continue'}`
btnYes.addEventListener('click', () => {
  if (targetURL) {
    window.location.href = targetURL
  } else {
    window.location.href = '/'
  }
})

const btnNo = document.createElement('button')
btnNo.className = 'standalone-btn standalone-btn-secondary'
btnNo.innerHTML = `<i class="fa-solid fa-xmark"></i> ${lang === 'zh' ? '否，返回' : 'No, go back'}`
btnNo.addEventListener('click', () => {
  window.location.href = '/'
})

if (targetURL) {
  actions.append(btnNo, btnYes)
} else {
  actions.appendChild(btnNo)
}

card.append(icon, title, desc, actions)
app.appendChild(card)
