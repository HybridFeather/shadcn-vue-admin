/**
 * 模型字典接口
 *
 * 返回的是当前用户按分组授权后真正能调到的模型，不是全站模型表。
 */

import { apiFetch } from '@/lib/api-client'

import type * as Types from './types'

/** 查询用户可用模型 */
export function list() {
  return apiFetch<Types.ModelListResponse>('/v1/user/models', { method: 'get' })
}
