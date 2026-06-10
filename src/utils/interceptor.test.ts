// @vitest-environment jsdom

import { describe, expect, it } from 'vitest'
import interceptorSource from './interceptor.ts?raw'

describe('external link interceptor', () => {
  it('uses the shared same-site navigation helper instead of duplicating host rules', () => {
    expect(interceptorSource).toContain('isSameSiteNavigationUrl')
    expect(interceptorSource).not.toContain("host === 'menggekkd.me'")
  })
})
