/**
 * Age Gate page.
 */
import '../styles/global.css'
import '../styles/standalone.css'

import { useEffect, useMemo, useState, type FormEvent, type ReactElement } from 'react'
import thinkingIcon from '../../assets/icons/ui/Icon_mengmoji-thinking.webp'
import susIcon from '../../assets/icons/ui/Icon-mengmoji-sus.webp'
import { mountPublicPage } from '../runtime/mountPublicPage.tsx'
import { SeoEffect } from '../runtime/seo.tsx'
import { useLang } from '../runtime/useLang.ts'
import { getSafeNavigationUrl, isSameSiteNavigationUrl } from '../../utils/safeUrl.ts'
import { calculateAge, createBirthDate, getDayOptions } from './ageGateDate.ts'

const currentYear = new Date().getFullYear()
const years = Array.from({ length: 101 }, (_, index) => currentYear - index)
const months = Array.from({ length: 12 }, (_, index) => index + 1)

function AgeGatePage(): ReactElement | null {
  const lang = useLang()
  const safeTargetURL = useMemo(() => {
    const params = new URLSearchParams(window.location.search)
    const targetURL = params.get('target') || '/'

    return isSameSiteNavigationUrl(targetURL)
      ? getSafeNavigationUrl(targetURL) || '/'
      : '/'
  }, [])

  const [year, setYear] = useState(String(currentYear))
  const [month, setMonth] = useState('1')
  const [day, setDay] = useState('1')
  const [denied, setDenied] = useState(false)
  const [seconds, setSeconds] = useState(5)
  const days = useMemo(() => getDayOptions(Number(year), Number(month)), [month, year])

  useEffect(() => {
    if (sessionStorage.getItem('ageVerified') === 'true') {
      window.location.href = safeTargetURL
    }
  }, [safeTargetURL])

  useEffect(() => {
    document.body.classList.toggle('standalone-theme-danger', denied)

    return () => document.body.classList.remove('standalone-theme-danger')
  }, [denied])

  useEffect(() => {
    if (!denied) return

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
  }, [denied, lang])

  useEffect(() => {
    const maxDay = days.at(-1) ?? 31
    if (Number(day) > maxDay) {
      setDay(String(maxDay))
    }
  }, [day, days])

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()

    const birthDate = createBirthDate(Number(year), Number(month), Number(day))
    if (!birthDate) {
      setDenied(true)
      return
    }

    if (calculateAge(birthDate) >= 18) {
      sessionStorage.setItem('ageVerified', 'true')
      window.location.href = safeTargetURL
      return
    }

    setDenied(true)
  }

  return (
    <div className="standalone-page">
      <SeoEffect
        title={lang === 'zh' ? '年龄验证' : 'Age Verification'}
        description={lang === 'zh' ? '年龄验证页面。' : 'Age verification required.'}
        canonicalPath="/age-gate"
      />
      <div className="standalone-card">
        <img
          className="standalone-icon"
          src={denied ? susIcon : thinkingIcon}
          alt={denied ? 'Access Denied' : 'Age Verification'}
        />
        <h1 className="standalone-title">{denied ? (lang === 'zh' ? '访问受限' : 'Access Denied') : (lang === 'zh' ? '年龄验证' : 'Age Verification')}</h1>
        <p className="standalone-desc">
          {denied
            ? (lang === 'zh'
                ? '抱歉，您未达到访问此内容所需的年龄要求。'
                : 'Sorry, you do not meet the age requirement to access this content.')
            : (lang === 'zh'
                ? '此页面包含限制级内容。请确认您已满 18 周岁。'
                : 'This page contains mature content. Please confirm you are 18 or older.')}
        </p>
        {denied ? (
          <>
            <div className="standalone-countdown">
              {lang === 'zh' ? `${seconds} 秒后自动返回主页` : `Redirecting in ${seconds}s`}
            </div>
            <div className="standalone-actions">
              <a className="standalone-btn standalone-btn-secondary" href="/">
                <i className="fa-solid fa-house" aria-hidden="true" /> {lang === 'zh' ? '返回主页' : 'Return Home'}
              </a>
            </div>
          </>
        ) : (
          <form className="age-gate-form" onSubmit={submit}>
            <div className="age-gate-inputs">
              <select className="age-gate-select" value={year} onChange={event => setYear(event.currentTarget.value)}>
                {years.map(item => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
              <select className="age-gate-select" value={month} onChange={event => setMonth(event.currentTarget.value)}>
                {months.map(item => (
                  <option key={item} value={item}>{String(item).padStart(2, '0')}</option>
                ))}
              </select>
              <select className="age-gate-select" value={day} onChange={event => setDay(event.currentTarget.value)}>
                {days.map(item => (
                  <option key={item} value={item}>{String(item).padStart(2, '0')}</option>
                ))}
              </select>
            </div>
            <div className="standalone-actions">
              <button className="standalone-btn standalone-btn-primary" type="submit">
                {lang === 'zh' ? '确认进入' : 'Enter'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

mountPublicPage(<AgeGatePage />)
