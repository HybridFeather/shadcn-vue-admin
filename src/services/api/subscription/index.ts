/**
 * 我的订阅接口
 */

import { apiFetch } from '@/lib/api-client'

import type * as Types from './types'

/** 分页查询当前用户的订阅，暂不支持筛选 */
export function list(data: Types.SearchSubscriptionRequest) {
  return apiFetch<Types.SearchSubscriptionResponse>('/v1/subscription/list', {
    method: 'post',
    body: data,
  })
}
