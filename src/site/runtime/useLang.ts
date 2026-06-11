import { useEffect, useState } from 'react'
import { getLang, type Lang } from '../../data/i18n.ts'

interface LanguageChangedDetail {
  lang?: Lang
}

export function useLang(): Lang {
  const [lang, setLang] = useState<Lang>(() => getLang())

  useEffect(() => {
    const handleLanguageChanged = (event: Event) => {
      const nextLang = (event as CustomEvent<LanguageChangedDetail>).detail?.lang ?? getLang()
      setLang(nextLang)
    }

    window.addEventListener('language-changed', handleLanguageChanged)

    return () => {
      window.removeEventListener('language-changed', handleLanguageChanged)
    }
  }, [])

  return lang
}
