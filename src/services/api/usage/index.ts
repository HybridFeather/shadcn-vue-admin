/**
 * 使用记录接口
 */

import { apiFetch } from '@/lib/api-client'

import type * as Types from './types'

/** 按条件分页查询消费记录 */
export function list(data: Types.SearchUsageRequest) {
  return apiFetch<Types.SearchUsageResponse>('/v1/log/list', { method: 'post', body: data })
}
