/**
 * 密钥管理 API
 */

import { apiFetch } from '@/lib/api-client'

import type * as Types from './types'

/** 查询密钥列表，条件可能很多，统一走请求体 */
export function list(data: Types.SearchKeyRequest) {
  return apiFetch<Types.SearchKeyResponse>('/v1/key/list', { method: 'post', body: data })
}

/** 查询密钥详情 */
export function info(data: Types.InfoKeyRequest) {
  return apiFetch<Types.InfoKeyResponse>('/v1/key/info', { method: 'post', body: data })
}

/** 新建密钥，响应里带一次性明文 */
export function add(data: Types.AddKeyRequest) {
  return apiFetch<Types.AddKeyResponse>('/v1/key/add', { method: 'post', body: data })
}

/** 修改密钥 */
export function modify(data: Types.ModifyKeyRequest) {
  return apiFetch('/v1/key/modify', { method: 'post', body: data })
}

/** 把密钥改成指定状态 */
export function status(data: Types.StatusKeyRequest) {
  return apiFetch('/v1/key/status', { method: 'post', body: data })
}

/** 删除密钥 */
export function del(data: Types.DeleteKeyRequest) {
  return apiFetch('/v1/key/delete', { method: 'post', body: data })
}

/** 查询网关地址列表，无参数所以用 GET */
export function urls() {
  return apiFetch<Types.UrlsResponse>('/v1/key/urls', { method: 'get' })
}
