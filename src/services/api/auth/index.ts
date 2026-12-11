/**
 * 登录与会话接口
 */

import { apiFetch } from '@/lib/api-client'

import type * as Types from './types'

/** 用用户名或邮箱登录，成功后下发访问令牌与刷新 cookie */
export function login(data: Types.LoginRequest) {
  return apiFetch<Types.LoginResponse>('/v1/auth/login', { method: 'post', body: data })
}

/** 用刷新 cookie 换新的访问令牌。冷启动与令牌过期时调用，不需要请求体 */
export function refresh() {
  return apiFetch<Types.LoginResponse>('/v1/auth/refresh', { method: 'post' })
}

/** 退出登录，吊销当前会话并清空刷新 cookie */
export function logout() {
  return apiFetch<Types.LogoutResponse>('/v1/auth/logout', { method: 'post' })
}

/** 提交两步验证码完成登录 */
export function verify2fa(data: Types.TwoFactorVerifyRequest) {
  return apiFetch<Types.LoginResponse>('/v1/auth/2fa', { method: 'post', body: data })
}
