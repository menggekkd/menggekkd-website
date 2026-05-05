import '../style.css'

import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountMasonryGallery } from '../components/MasonryGallery.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { artworks } from '../data/artworks.ts'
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
title.textContent = lang === 'zh' ? '插画作品' : 'Illustrations'

const desc = document.createElement('p')
desc.className = 'works-desc'
desc.textContent = lang === 'zh'
  ? '这是我的 2D 插画和角色设计作品，探索不同的风格与故事。'
  : 'A collection of my 2D illustrations and character designs, exploring various styles and stories.'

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

const illuWorks = artworks.filter(a => a.category === 'illustrations')

mountMasonryGallery(contentModule, illuWorks, {
  title: '' // Skip component title since page header acts as title
})

wrapper.appendChild(contentModule)
app.appendChild(wrapper)
