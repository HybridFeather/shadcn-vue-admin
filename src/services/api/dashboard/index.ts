/**
 * 概览页接口
 */

import { apiFetch } from '@/lib/api-client'

import type * as Types from './types'

/**
 * 查询概览页全部数据
 *
 * 指标卡、近七天趋势、模型占比、最近请求一次返回，避免首屏发四五个请求。
 */
export function overview() {
  return apiFetch<Types.IOverviewResponse>('/v1/user/overview', { method: 'get' })
}
