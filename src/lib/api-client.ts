/**
 * ofetch: https://github.com/unjs/ofetch
 */
import type { FetchOptions } from 'ofetch'

import { ofetch } from 'ofetch'
import { toast } from 'vue-sonner'

import type { IResponse } from '@/services/types/response.type'

import { API_BASE_URL, API_TIMEOUT } from '@/constants/app-config'

/**
 * 业务失败（HTTP 2xx 但 code !== 0）。
 *
 * 提示已经在 apiFetch 里弹过，全局查询错误处理器要跳过它，否则同一个错误会弹两次。
 */
export class ApiBusinessError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ApiBusinessError'
  }
}

/**
 * 以下两个模块用惰性 import：router 与 store 都会反向依赖 services，
 * 直接写在文件顶部会形成循环依赖。
 */
async function getAuthContext() {
  const [{ useAuthStore }, { default: pinia }] = await Promise.all([
    import('@/stores/auth'),
    import('@/plugins/pinia/setup'),
  ])
  return useAuthStore(pinia)
}

/**
 * Clear the session and send the user back to sign-in when the API returns 401.
 */
async function handleUnauthorized() {
  const [{ default: router }, authStore] = await Promise.all([
    import('@/router'),
    getAuthContext(),
  ])

  if (!authStore.isLogin)
    return

  authStore.clear()
  toast.error('登录已过期，请重新登录。')
  await router.push({ path: '/auth/sign-in' })
}

const client = ofetch.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT ?? 5000,
  // 刷新令牌是 HttpOnly cookie，不带上就没法续期
  credentials: 'include',

  onRequest: async ({ options }) => {
    const authStore = await getAuthContext()
    if (!authStore.accessToken)
      return

    const headers = new Headers(options.headers as HeadersInit | undefined)
    headers.set('Authorization', `Bearer ${authStore.accessToken}`)
    options.headers = headers
  },

  onResponseError: async ({ response }) => {
    if (response.status === 401)
      await handleUnauthorized()
  },
})

/**
 * 发起请求并剥掉 `{ code, message, data }` 外壳。
 *
 * - 2xx 且 `code === 0`：返回 `data`
 * - 2xx 但 `code !== 0`：提示 `message` 后抛 `ApiBusinessError`
 * - 非 2xx：抛 `FetchError`，提示交给全局查询错误处理器
 */
export async function apiFetch<T>(url: string, options?: FetchOptions<'json'>): Promise<T> {
  const body = await client<IResponse<T> | null>(url, options)

  // 204 之类的空响应没有外壳，原样返回
  if (body === null || typeof body !== 'object' || !('code' in body))
    return body as T

  if (body.code !== 0) {
    const message = body.message || '请求失败'
    toast.error(message)
    throw new ApiBusinessError(message)
  }

  return body.data as T
}
