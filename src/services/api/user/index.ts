/**
 * 用户接口
 *
 * 这些接口都没有查询参数，因此用 GET；一旦需要传条件，改回 POST + body。
 */

import { apiFetch } from '@/lib/api-client'

import type * as Types from './types'

/** 查询会话状态，刷新页面时调用一次 */
export function status() {
  return apiFetch<Types.StatusResponse>('/v1/user/status', { method: 'get' })
}

/** 查询当前用户可用的分组 */
export function groups() {
  return apiFetch<Types.GroupsResponse>('/v1/user/groups', { method: 'get' })
}

/** 查询钱包余额与累计用量 */
export function wallet() {
  return apiFetch<Types.WalletResponse>('/v1/user/wallet', { method: 'get' })
}
