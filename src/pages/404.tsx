/**
 * 404 Not Found page.
 */
import '../style.css'
import '../styles/standalone.css'

import { useEffect, useState, type ReactElement } from 'react'
import sorryIcon from '../assets/icons/ui/Icon_mengmoji-sorry.webp'
import { mountPublicPage } from '../site/runtime/mountPublicPage.tsx'
import { SeoEffect } from '../site/runtime/seo.tsx'
import { useLang } from '../site/runtime/useLang.ts'

function NotFoundPage(): ReactElement {
  const lang = useLang()
  const [seconds, setSeconds] = useState(5)

  useEffect(() => {
    setSeconds(5)
    const interval = window.setInterval(() => {
      setSeconds(current => {
        if (current <= 1) {
          window.clearInterval(interval)
          window.location.href = '/'
          return 0
        }

        return current - 1
      })
    }, 1000)

    return () => window.clearInterval(interval)
  }, [lang])

  return (
    <div className="standalone-page">
      <SeoEffect
        title="404 Not Found"
        description={lang === 'zh' ? '页面未找到。' : 'Page not found.'}
        canonicalPath="/404"
      />
      <div className="standalone-card">
        <img className="standalone-icon" src={sorryIcon} alt="404" />
        <h1 className="standalone-title">404 Not Found</h1>
        <p className="standalone-desc">
          {lang === 'zh'
            ? '抱歉，您访问的页面不存在或已被移除。'
            : 'Sorry, the page you are looking for does not exist or has been moved.'}
        </p>
        <div className="standalone-countdown">
          {lang === 'zh' ? `${seconds} 秒后自动返回主页` : `Redirecting in ${seconds}s`}
        </div>
        <div className="standalone-actions">
          <a className="standalone-btn standalone-btn-primary" href="/">
            <i className="fa-solid fa-house" aria-hidden="true" /> {lang === 'zh' ? '返回主页' : 'Return Home'}
          </a>
        </div>
      </div>
    </div>
  )
}

mountPublicPage(<NotFoundPage />)
