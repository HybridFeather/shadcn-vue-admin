import type { Ref } from 'vue'

import { storeToRefs } from 'pinia'
import { shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import type { LoginRequest } from '@/services/api/auth/types'

import { HOME_PATH, LOGIN_PATH } from '@/constants/app'
import * as AuthApi from '@/services/api/auth'
import { useAuthStore } from '@/stores/auth'
import { useMenuStore } from '@/stores/menu'

/** 两步验证流程令牌的暂存键，登录页写、验证页读 */
export const FLOW_TOKEN_KEY = 'brainrot_flow_token'

/**
 * 登录相关操作
 *
 * 真正调接口的地方：登录、两步验证、退出。守卫里的冷启动续期走 `useAuthStore().refresh()`。
 */
export function useAuth() {
  const router = useRouter()

  const authStore = useAuthStore()
  const menuStore = useMenuStore()
  const { isLogin } = storeToRefs(authStore)
  const loading = shallowRef(false)

  /** 登录成功后的落地页：优先回跳原地址，否则回首页 */
  function redirectAfterLogin() {
    const redirect = router.currentRoute.value.query.redirect
    if (typeof redirect !== 'string' || !redirect.startsWith('/') || redirect.startsWith('//')) {
      router.push({ path: HOME_PATH })
      return
    }
    router.push(redirect)
  }

  async function login(credentials: LoginRequest) {
    loading.value = true
    try {
      const response = await AuthApi.login(credentials)

      // 开了两步验证：这次不下发会话，带上流程令牌去验证页
      if (response.requires_2fa) {
        sessionStorage.setItem(FLOW_TOKEN_KEY, response.flow_token)
        await router.push({ path: '/auth/otp' })
        return
      }

      authStore.setSession(response)
      // 换了账号，菜单必须重新取
      menuStore.reset()
      redirectAfterLogin()
    }
    finally {
      loading.value = false
    }
  }

  /** 提交两步验证码 */
  async function verify2fa(code: string) {
    const flowToken = sessionStorage.getItem(FLOW_TOKEN_KEY)
    if (!flowToken) {
      toast.error('登录流程已失效，请重新登录')
      await router.push({ path: LOGIN_PATH })
      return
    }

    loading.value = true
    try {
      const response = await AuthApi.verify2fa({ flow_token: flowToken, code })
      sessionStorage.removeItem(FLOW_TOKEN_KEY)
      authStore.setSession(response)
      menuStore.reset()
      redirectAfterLogin()
    }
    finally {
      loading.value = false
    }
  }

  async function logout() {
    try {
      await AuthApi.logout()
    }
    catch {
      // 服务端会话可能已经失效，退出流程不因此中断
    }
    finally {
      authStore.clear()
      menuStore.reset()
      await router.push({ path: LOGIN_PATH })
    }
  }

  return {
    loading,
    isLogin: isLogin as Ref<boolean>,
    login,
    verify2fa,
    logout,
  }
}
