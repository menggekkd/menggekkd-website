import type { Env } from './types.ts'

export type Handler = (request: Request, env: Env, params: Record<string, string>) => Promise<Response>

interface Route {
  method: string
  pattern: URLPattern
  handler: Handler
}

export interface Router {
  addRoute(method: string, path: string, handler: Handler): void
  match(request: Request, env: Env): Promise<Response | null>
}

export function createRouter(): Router {
  const routes: Route[] = []

  return {
    addRoute(method, path, handler) {
      routes.push({
        method,
        pattern: new URLPattern({ pathname: path }),
        handler,
      })
    },

    async match(request, env) {
      const url = new URL(request.url)
      const method = request.method

      for (const route of routes) {
        if (route.method !== method) continue
        const match = route.pattern.exec(url)
        if (match) {
          const params: Record<string, string> = {}
          for (const [key, value] of Object.entries(match.pathname.groups)) {
            if (value) params[key] = value
          }
          return route.handler(request, env, params)
        }
      }

      return null
    },
  }
}
