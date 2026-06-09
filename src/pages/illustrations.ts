/**
 * Illustrations page – reactive language handling.
 * Refactored to use reusable component factories.
 */
import '../style.css'

import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountMasonryGallery } from '../components/MasonryGallery.ts'
import { createButton } from '../components/Button.ts'
import { createDivider } from '../components/Divider.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import { artworks as builtInArtworks } from '../data/artworks.ts'
import { getMergedArtworks, initPublicContent } from '../shared/content/publicContent.ts'
import { getLang } from '../data/i18n.ts'
import { registerPageRerender } from '../utils/language.ts'
import { updateSEO } from '../utils/seo.ts'

setupExternalLinkInterceptor()

mountHeader()
mountFooter()

async function renderPage(): Promise<void> {
  await initPublicContent()
  const artworks = getMergedArtworks(builtInArtworks)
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

  actions.appendChild(createButton({
    variant: 'icon-label',
    label: lang === 'zh' ? '返回主页' : 'Back to Home',
    iconClass: 'fa-solid fa-house',
    href: '/',
    className: 'works-action-btn',
  }))
  actions.appendChild(createButton({
    variant: 'icon-label',
    label: lang === 'zh' ? '返回作品集' : 'Back to Portfolio',
    iconClass: 'fa-solid fa-photo-film',
    href: '/portfolio.html',
    className: 'works-action-btn',
  }))
  headerSection.append(title, desc, actions)
  wrapper.appendChild(headerSection)

  // ── Divider ───────────────────────────────────────────────────────────
  wrapper.appendChild(createDivider('works-divider'))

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

async function init() {
  await initPublicContent()
  renderPage()
  registerPageRerender(renderPage)
  window.addEventListener('admin-data-changed', () => renderPage())
}
init()
