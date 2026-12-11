/**
 * 账户设置接口
 */

import { apiFetch } from '@/lib/api-client'

import type * as Types from './types'

/** 查询个人资料 */
export function profile() {
  return apiFetch<Types.ProfileInfo>('/v1/account/info', { method: 'get' })
}

/** 重命名，只改昵称 */
export function updateProfile(data: Types.UpdateProfileRequest) {
  return apiFetch<void>('/v1/account/rename', { method: 'post', body: data })
}

/** 修改密码 */
export function changePassword(data: Types.ChangePasswordRequest) {
  return apiFetch<void>('/v1/account/password/modify', { method: 'post', body: data })
}
