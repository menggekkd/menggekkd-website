/**
 * Redirect page.
 */
import '../style.css'
import '../styles/standalone.css'

import type { ReactElement } from 'react'
import thinkingIcon from '../assets/icons/ui/Icon_mengmoji-thinking.webp'
import { mountPublicPage } from '../site/runtime/mountPublicPage.tsx'
import { SeoEffect } from '../site/runtime/seo.tsx'
import { useLang } from '../site/runtime/useLang.ts'
import { getSafeNavigationUrl } from '../utils/safeUrl.ts'

function RedirectPage(): ReactElement {
  const lang = useLang()
  const urlParams = new URLSearchParams(window.location.search)
  const targetURL = urlParams.get('target') || ''
  const safeTargetURL = getSafeNavigationUrl(targetURL)

  function continueToTarget(): void {
    window.location.href = safeTargetURL || '/'
  }

  function returnHome(): void {
    window.location.href = '/'
  }

  return (
    <div className="standalone-page">
      <SeoEffect
        title={lang === 'zh' ? '页面重定向' : 'Redirect'}
        description={lang === 'zh' ? '正在前往外部链接...' : 'Redirecting to external link...'}
        canonicalPath="/redirect"
      />
      <div className="standalone-card">
        <img className="standalone-icon" src={thinkingIcon} alt="Warning" />
        <h1 className="standalone-title">{lang === 'zh' ? '注意' : 'WARNING'}</h1>
        <p className="standalone-desc">
          {targetURL ? (
            <>
              {lang === 'zh'
                ? '您正要离开萌哥的网站！该链接由第三方提供：'
                : 'You are about to leave MengGe\'s website! This link is provided by a third party:'}
              <br />
              <br />
              <strong style={{ wordBreak: 'break-all', color: 'var(--color-text-primary)' }}>
                {safeTargetURL || targetURL}
              </strong>
              <br />
              <br />
              {lang === 'zh'
                ? '切勿在不受信任的网站上输入任何您的个人敏感信息！'
                : 'Never enter any sensitive personal information on untrusted websites!'}
            </>
          ) : (
            lang === 'zh' ? '未提供目标链接。' : 'No target URL provided.'
          )}
        </p>
        <div className="standalone-actions">
          {safeTargetURL ? (
            <>
              <button className="standalone-btn standalone-btn-secondary" type="button" onClick={returnHome}>
                <i className="fa-solid fa-xmark" aria-hidden="true" /> {lang === 'zh' ? '算了，返回' : 'Nah, go back'}
              </button>
              <button className="standalone-btn standalone-btn-primary" type="button" onClick={continueToTarget}>
                <i className="fa-solid fa-check" aria-hidden="true" /> {lang === 'zh' ? '让我访问！' : 'Continue!'}
              </button>
            </>
          ) : (
            <button className="standalone-btn standalone-btn-secondary" type="button" onClick={returnHome}>
              <i className="fa-solid fa-xmark" aria-hidden="true" /> {lang === 'zh' ? '算了，返回' : 'Nah, go back'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

mountPublicPage(<RedirectPage />)
