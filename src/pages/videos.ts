import '../style.css'

import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountEmbedsGrid } from '../components/EmbedsGrid.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { embeds } from '../data/embeds.ts'
import { currentLang } from '../data/i18n.ts'

setupExternalLinkInterceptor()

mountHeader()
mountFooter()

const app = document.getElementById('app')!
app.className = 'works-page'

const wrapper = document.createElement('div')
wrapper.className = 'works-container'

// ── Page Header ───────────────────────────────────────────────────────
const headerSection = document.createElement('section')
headerSection.className = 'works-header'

const lang = currentLang
const title = document.createElement('h1')
title.className = 'works-title'
title.textContent = lang === 'zh' ? '视频内容' : 'Videos'

const desc = document.createElement('p')
desc.className = 'works-desc'
desc.textContent = lang === 'zh'
  ? '这是我的动画与视频剪辑作品，包含创作过程与故事短片。'
  : 'A collection of my animations and video edits, featuring creative processes and short stories.'

const btn = document.createElement('a')
btn.className = 'works-action-btn'
btn.href = '/portfolio.html'
btn.innerHTML = `<i class="fa-solid fa-arrow-left"></i><span>${lang === 'zh' ? '返回作品集' : 'Back to Works'}</span>`

headerSection.append(title, desc, btn)
wrapper.appendChild(headerSection)

// ── Divider ───────────────────────────────────────────────────────────
const div1 = document.createElement('hr')
div1.className = 'works-divider'
wrapper.appendChild(div1)

// ── Content Module ────────────────────────────────────────────────────
const contentModule = document.createElement('div')
contentModule.className = 'works-content'

// Video Embeds
const videoEmbeds = embeds.filter(e => e.type === 'youtube' || e.type === 'bilibili')
if (videoEmbeds.length > 0) {
  mountEmbedsGrid(contentModule, videoEmbeds, {
    title: '' // Handled by page header
  })
}

wrapper.appendChild(contentModule)
app.appendChild(wrapper)
