import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'

import type { AuthSession, AuthUser, LoginResponse } from '@/services/api/auth/types'

import * as AuthApi from '@/services/api/auth'

/**
 * 登录态
 *
 * 访问令牌只放内存，不落 localStorage：刷新页面后令牌丢失是**预期的**，
 * 由路由守卫拿 HttpOnly 的 `brainrot_refresh` cookie 调 `/v1/auth/refresh` 续上，
 * 这样令牌永远不会暴露给脚本读取。
 */
export const useAuthStore = defineStore('auth', () => {
  const accessToken = shallowRef('')
  const session = shallowRef<AuthSession | null>(null)
  const user = shallowRef<AuthUser | null>(null)

  const isLogin = computed(() => accessToken.value.length > 0)

  /** 写入登录响应里的会话信息 */
  function setSession(response: LoginResponse) {
    accessToken.value = response.access_token
    session.value = response.session
    user.value = response.user
  }

  /** 清空登录态。刷新令牌靠服务端 cookie，这里只清内存 */
  function clear() {
    accessToken.value = ''
    session.value = null
    user.value = null
  }

  /**
   * 用刷新 cookie 换新令牌
   *
   * 冷启动时由守卫调用；失败会抛错，调用方负责决定是回登录页还是放行。
   */
  async function refresh() {
    const response = await AuthApi.refresh()
    setSession(response)
  }

  return { accessToken, session, user, isLogin, setSession, clear, refresh }
})
