import * as v from 'valibot'
import { parseResponse } from './common.ts'

export const loginPayloadSchema = v.strictObject({
  password: v.string(),
})

export const loginResponseSchema = v.looseObject({
  token: v.string(),
})

export const logoutResponseSchema = v.looseObject({
  ok: v.boolean(),
})

export type LoginPayload = v.InferOutput<typeof loginPayloadSchema>
export type LoginResponse = v.InferOutput<typeof loginResponseSchema>
export type LogoutResponse = v.InferOutput<typeof logoutResponseSchema>

export function parseLoginPayload(input: unknown): LoginPayload {
  return parseResponse(loginPayloadSchema, input)
}

export function parseLoginResponse(input: unknown): LoginResponse {
  return parseResponse(loginResponseSchema, input)
}

export function parseLogoutResponse(input: unknown): LogoutResponse {
  return parseResponse(logoutResponseSchema, input)
}
