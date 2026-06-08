// @vitest-environment node

import { describe, expect, it } from 'vitest'
import worker from './index.ts'

function createEnv() {
  return {
    ADMIN_KV: {
      async get() { return null },
      async put() {},
    },
    ADMIN_R2: {
      async put() {},
      async delete() {},
    },
  }
}

describe('legacy admin Worker auth', () => {
  it('rejects forged admin-looking bearer tokens', async () => {
    const response = await worker.fetch(new Request('https://api.example.test/content', {
      headers: { Authorization: 'Bearer admin_00000000-0000-4000-8000-000000000000' },
    }), createEnv() as never)

    expect(response.status).toBe(401)
  })
})
