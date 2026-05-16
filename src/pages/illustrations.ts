/**
 * Illustrations page – reactive language handling.
 */
import '../style.css'

import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountMasonryGallery } from '../components/MasonryGallery.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { artworks } from '../data/artworks.ts'
import { getLang } from '../data/i18n.ts'
import { registerPageRerender } from '../utils/language.ts'
import { updateSEO } from '../utils/seo.ts'

setupExternalLinkInterceptor()

mountHeader()
mountFooter()

function renderPage(): void {
  const lang = getLang()
  const app = document.getElementById('app')!
  app.innerHTML = ''
  app.className = 'works-page'

  const wrapper = document.createElement('div')
  wrapper.className = 'works-container'

  // ── Page Header ───────────────────────────────────────────────────────
  const headerSection = document.createElement('section')
  headerSection.className = 'works-header'

  const title = document.createElement('h1')
  title.className = 'works-title'
  title.textContent = lang === 'zh' ? '插画作品' : 'Illustrations'

  const desc = document.createElement('p')
  desc.className = 'works-desc'
  desc.textContent = lang === 'zh'
    ? '这里是萌哥的插画作品。'
    : 'Here are MengGe’s illustrations.'

  const actions = document.createElement('div')
  actions.className = 'works-actions'

  const homeBtn = document.createElement('a')
  homeBtn.className = 'works-action-btn'
  homeBtn.href = '/'
  homeBtn.innerHTML = `<i class="fa-solid fa-house" aria-hidden="true"></i><span>${lang === 'zh' ? '返回主页' : 'Back to Home'}</span>`

  const portfolioBtn = document.createElement('a')
  portfolioBtn.className = 'works-action-btn'
  portfolioBtn.href = '/portfolio.html'
  portfolioBtn.innerHTML = `<i class="fa-solid fa-photo-film" aria-hidden="true"></i><span>${lang === 'zh' ? '返回作品集' : 'Back to Portfolio'}</span>`

  actions.append(homeBtn, portfolioBtn)
  headerSection.append(title, desc, actions)
  wrapper.appendChild(headerSection)

  // ── Divider ───────────────────────────────────────────────────────────
  const div1 = document.createElement('hr')
  div1.className = 'works-divider'
  wrapper.appendChild(div1)

  // ── Creative Statement ────────────────────────────────────────────────
  const creativeStatement = document.createElement('p')
  creativeStatement.className = 'works-creative-statement'
  creativeStatement.innerHTML = lang === 'zh'
    ? '所有作品均属于萌哥坑坑哒所有。' + '<br>' +
      '严禁转载至其他平台或用于NFT、AI训练等任何侵权用途！'
    : 'All works are copyrighted by 萌哥坑坑哒（MengGe_KKD）.' + '<br>' +
      'Reposting to other platforms or using them for NFTs, AI training, or any other infringing purposes is strictly prohibited!'

  wrapper.appendChild(creativeStatement)

  // ── Content Module ────────────────────────────────────────────────────
  const contentModule = document.createElement('div')
  contentModule.className = 'works-content'

  const illuWorks = artworks.filter(a => a.category === 'illustrations')
  mountMasonryGallery(contentModule, illuWorks, { title: '' })

  wrapper.appendChild(contentModule)
  app.appendChild(wrapper)

  updateSEO({
    title: lang === 'zh' ? '插画作品' : 'Illustrations',
    description: lang === 'zh' ? '萌哥的插画作品。' : 'MengGe\'s illustrations.',
    canonicalPath: '/illustrations.html'
  })
}

renderPage()
registerPageRerender(renderPage)
